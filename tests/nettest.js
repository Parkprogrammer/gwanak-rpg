// 멀티플레이 클라이언트(net.js) 끝까지 점검: 페이지 안의 가짜 WebSocket이 진짜 server/world.js를 돌린다(서버, ws 패키지 없이).
// 사용: node tests/run.js tests/nettest.js /tmp/net
const { chromium } = require('playwright'); const URL0 = process.argv[2]; const OUT = process.argv[3] || '.';
const INIT = `(() => {
  // http://game.local 은 보안 컨텍스트가 아니라 crypto.subtle이 없다: 테스트용 대체(실서버는 진짜 SHA-256)
  if (!crypto.subtle) Object.defineProperty(crypto, 'subtle', { value: { digest: async (a, d) => { const b = new Uint8Array(d); const o = new Uint8Array(32); let h = 2166136261; for (let r = 0; r < 32; r++) { for (const x of b) { h ^= x + r; h = Math.imul(h, 16777619); } o[r] = h & 255; } return o.buffer; } } });
  let W = null; const ready = import('/server/world.js').then(m => { W = new m.World({ db: {}, async get(k) { return this.db[k]; }, async put(k, v) { this.db[k] = v; }, async list(p) { return Object.entries(this.db).filter(([k, v]) => k.startsWith(p) && v != null); }, async del(k) { delete this.db[k]; } }, { adminKey: 'k' }); window.__W = W; return W; });
  class FakeWS { constructor(url) { this.url = url; this.readyState = 0; ready.then(w => { this.conn = { send: s => { (window.__recv=window.__recv||[]).push(s.slice(0,160)); setTimeout(() => this.onmessage && this.onmessage({ data: s }), 0); }, close: () => this.close() }; w.open(this.conn); this.readyState = 1; this.onopen && this.onopen(); }); }
    send(s) { (window.__sent=window.__sent||[]).push(s.slice(0,120)); W.message(this.conn, s).catch(e=>console.error('world',e)); } close() { if (this.readyState === 3) return; this.readyState = 3; W.close(this.conn); setTimeout(() => this.onclose && this.onclose({}), 0); } }
  window.WebSocket = FakeWS;
  // 다른 플레이어(봇): 같은 월드에 직접 붙는다
  window.__bot = async (name, opts = {}) => { const w = await ready; const inbox = []; const c = { send: s => inbox.push(JSON.parse(s)), close() {} }; w.open(c); await w.message(c, JSON.stringify({ t: 'hello', ch: opts.ch || 0 })); await w.message(c, JSON.stringify({ t: 'create', name, pin: '7391', x: opts.x || 0, z: opts.z || 0 })); return { c, inbox, say: async (m) => { c.st.last = {}; await w.message(c, JSON.stringify({ t: 'chat', m })); }, raw: o => w.message(c, JSON.stringify(o)), id: c.st.id }; };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 720 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|fonts/.test(m.text())) errs.push('console ' + m.text()); });
  await p.addInitScript(INIT);
  await p.goto(URL0 + '?role=skip&server=ws://fake', { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__net && window.__W, null, { timeout: 180000 });
  const res = []; const ok = (c, m) => { res.push((c ? '✓ ' : '✗ ') + m); };
  await p.waitForFunction(() => __net.status() === 'guest', null, { timeout: 60000 }); ok(true, 'guest status');
  // 로비 열기 → 내 학번으로 입학
  await p.evaluate(() => { __net.openLobby(); });
  await p.waitForSelector('#net-name', { timeout: 20000 });
  await p.fill('#net-name', '관악테스터'); await p.fill('#net-pin', '2580');
  await p.check('#net-ownchk'); await p.fill('#net-ownsid', '202312345');
  await p.waitForTimeout(1500);
  const hint = await p.textContent('#net-sidhint'); ok(/쓸 수 있는/.test(hint), 'sid check hint: ' + hint);
  await p.screenshot({ path: OUT + '/net-lobby-new.png' });
  await p.click('#net-make');
  await p.waitForFunction(() => __net.status() === 'online', null, { timeout: 20000 }); ok(true, 'online after create');
  const me = await p.evaluate(() => __net.me()); ok(me.sid === '2023-12345' && me.sidOwn, 'own sid ' + me.sid);
  await p.screenshot({ path: OUT + '/net-welcome-card.png' });
  await p.evaluate(() => { const c = document.getElementById('card'); if (c) c.hidden = true; });
  // 봇이 근처에서 말하기 → 채팅 표시, 공개 학번은 가려짐
  await p.evaluate(async () => { const P = __g.P; window.B1 = await __bot('옆자리봇', { x: P.x + 2, z: P.z + 1 }); });
  await p.waitForTimeout(800);
  const botSeen = await p.evaluate(() => __net.players().find(x => x.name === '옆자리봇')); ok(botSeen && botSeen.online, 'bot online in list');
  const masked = await p.evaluate(() => __W.pub(__W.chars.get(__net.me().id), true).sid); ok(masked === '2023-1****', 'masked to others ' + masked);
  await p.evaluate(() => B1.say('안녕 관악!')); await p.waitForTimeout(600);
  ok(/안녕 관악/.test(await p.textContent('#net-chat')), 'chat shown');
  // 차단 → 채팅 안 보임
  await p.evaluate(() => __net.block(B1.id, true)); await p.waitForTimeout(500);
  await p.evaluate(() => B1.say('차단 뒤 말')); await p.waitForTimeout(600);
  ok(!/차단 뒤 말/.test(await p.textContent('#net-chat')), 'blocked chat hidden');
  await p.evaluate(() => __net.block(B1.id, false)); await p.waitForTimeout(300);
  // 신고
  await p.evaluate(() => __net.report(B1.id, 'spam', '테스트')); await p.waitForTimeout(300);
  ok(await p.evaluate(() => __W.reports.length === 1), 'report stored');
  // 공지
  await p.evaluate(() => __W.admin('k', { op: 'notice', m: '오늘 밤 점검 있어요', mins: 10 })); await p.waitForTimeout(500);
  ok(/점검/.test(await p.textContent('#net-notice')), 'notice banner');
  // 공동 보스(실제 시간과 무관하게 강제로 열기) + 연출 대체 모형
  await p.evaluate(() => { const W = __W, ch = __net.channel(); W.bosses.set(ch, { id: 'bT', k: 'queue', name: '학식 줄 드래곤', spot: '학생회관', hp: 300, max: 300, until: Date.now() + 6e5, hit: {}, ch }); __net._handle({ t: 'boss', boss: W.bossPub(ch) }); });
  ok(await p.evaluate(() => !!__net.boss && __net.boss.k === 'queue'), 'boss state');   // (실제 보스 시간이 아니면 다음 메시지 때 서버가 닫는다)
  // 번개 모임 표시
  await p.evaluate(() => __net._handle({ t: 'meetup', meetup: { id: 'mT', spot: '자하연', until: Date.now() + 6e5 } })); await p.waitForTimeout(800);
  ok(/번개 모임/.test(await p.textContent('#net-event')), 'meetup in event bar');
  // 내 캐릭터 관리 화면 + 채널
  await p.evaluate(() => __net.openLobby()); await p.waitForSelector('#net-lobby .chans button', { timeout: 10000 });
  await p.evaluate(() => { const d = document.querySelector('#net-lobby details'); if (d) d.open = true; });
  await p.screenshot({ path: OUT + '/net-lobby-me.png' });
  ok(await p.evaluate(() => document.querySelectorAll('#net-lobby .chans button').length >= 2), 'channel buttons');
  // 이름 바꾸기
  await p.fill('#net-newname', '관악테스터2'); await p.fill('#net-mepin', '2580'); await p.click('#net-dorename'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => __net.me().name === '관악테스터2'), 'rename via UI');
  // 채널 바꾸기 → 봇과 다른 채널
  await p.evaluate(() => { __net.closeLobby(); __net.switchChannel(4); });
  await p.waitForFunction(() => __net.status() === 'online' && __net.channel() === 4, null, { timeout: 20000 }); ok(true, 'switched to ch4');
  const sameCh = await p.evaluate(() => (__net.players().find(x => x.name === '옆자리봇') || {}).sameCh); ok(sameCh === false, 'bot now other channel');
  await p.evaluate(() => B1.say('1채널 말')); await p.waitForTimeout(600);
  ok(!/1채널 말/.test(await p.textContent('#net-chat')), 'other channel chat not shown');
  await p.screenshot({ path: OUT + '/net-ch4.png' });
  // 캐릭터 삭제(두 번 누르기)
  await p.evaluate(() => __net.openLobby()); await p.waitForSelector('#net-dodel', { state: 'attached' }); await p.evaluate(() => { document.querySelector('#net-lobby details').open = true; });
  await p.fill('#net-mepin', '2580'); await p.click('#net-dodel'); await p.click('#net-dodel'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !__W.bySid.has('2023-12345')), 'self delete');
  console.log(res.join('\n')); console.log(errs.length ? 'ERRORS ' + errs.slice(0, 8).join(' | ') : 'no errors');
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
