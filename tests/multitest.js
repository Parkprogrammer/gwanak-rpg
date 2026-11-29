// 멀티플레이 점검: 브라우저 세 개(기기 A, B, 그리고 A의 "다른 기기" C)로 실제 서버에 붙어 본다.
// 준비: cd server && npm i && STATIC=.. DATA=/tmp/gw.json node node.js   (또는 npx wrangler dev --port 8787)
// 실행: node tests/multitest.js [http://localhost:8787/index.html] [ws://localhost:8787]
const { chromium } = require('playwright');
const URL0 = process.argv[2] || 'http://localhost:8787/index.html', WS = process.argv[3] || 'ws://localhost:8787';
const URL = URL0 + '?server=' + encodeURIComponent(WS);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : '  → ' + JSON.stringify(x))); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  async function device(name) {
    const ctx = await b.newContext({ viewport: { width: 900, height: 600 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    if (!process.env.FULL) await ctx.route(/\/(assets|textures)\.js(\?|$)/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));   // 무거운 3D 에셋 없이 빨리 띄운다(FULL=1이면 전부)
    await ctx.addInitScript(() => { window.__sent = {}; const s = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { let t = d === 'ping' ? 'ping' : '?'; try { t = JSON.parse(d).t; } catch (e) {} window.__sent[t] = (window.__sent[t] || 0) + 1; return s.call(this, d); }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message));
    p.name = name; await open(p); return p;
  }
  async function open(p) { await p.goto(URL, { waitUntil: 'commit' }); await ready(p); }
  async function ready(p) { await p.waitForFunction(() => window.__g && window.__net && window.RPGSave, null, { timeout: 180000 }); await p.waitForFunction(() => ['guest', 'online'].includes(__net.status()), null, { timeout: 150000 });   // CPU가 모자라면 접속까지 오래 걸린다 }
  const start = p => p.evaluate(() => { const bt = [...document.querySelectorAll('#card button')].find(x => /새내기로 바로 시작/.test(x.textContent)); if (bt) bt.click(); document.getElementById('card').hidden = true; return __rpg.started; });
  async function enroll(p, name) {
    await p.evaluate(() => __net.openLobby()); await p.waitForSelector('#net-name');
    await p.fill('#net-name', name); await p.fill('#net-pin', '2468'); await p.click('#net-make');
    await p.waitForFunction(() => __net.status() === 'online' && __net.me(), null, { timeout: 15000 });
    await p.evaluate(() => { document.getElementById('card').hidden = true; });
    return p.evaluate(() => __net.me());
  }
  const st = p => p.evaluate(() => ({ status: __net.status(), me: __net.me() && __net.me().name, players: __net.players().map(x => ({ name: x.name, on: x.online, x: Math.round(x.x), z: Math.round(x.z) })), sent: { ...window.__sent }, lv: __rpg.lv, started: __rpg.started }));

  const A = await device('A'), B = await device('B');
  ok(await A.evaluate(() => document.getElementById('net-lobby').hidden), '역할 고르기 화면에서는 입학 창이 뜨지 않는다');
  await start(A); await start(B);
  await A.waitForFunction(() => !document.getElementById('net-lobby').hidden, null, { timeout: 15000 }).then(() => ok(true, '게임을 시작하면 입학 안내가 뜬다'), () => ok(false, '게임을 시작하면 입학 안내가 뜬다'));
  const nA = '오리' + (Date.now() % 100000), nB = '버들' + (Date.now() % 100000);
  const meA = await enroll(A, nA); ok(/^\d{4}-1\d{4}$/.test(meA.sid), 'A 입학, 학번 발급 ' + meA.sid, meA);
  const meB = await enroll(B, nB);
  await sleep(1500);
  let a = await st(A), bb = await st(B);
  ok(a.players.some(x => x.name === nB && x.on), 'A 화면에 B가 접속 중으로 보인다', a.players);
  ok(bb.players.some(x => x.name === nA && x.on), 'B 화면에 A가 접속 중으로 보인다', bb.players);

  // 위치: A를 옮기면 B 화면에서 따라온다
  await A.evaluate(() => { const P = __g.P; window.__mv = setInterval(() => { P.x += 0.6; }, 50); });
  await sleep(3000); await A.evaluate(() => clearInterval(window.__mv));
  await sleep(2500);
  const ax = await A.evaluate(() => Math.round(__g.P.x)); bb = await st(B);
  const seen = bb.players.find(x => x.name === nA);
  ok(seen && Math.abs(seen.x - ax) <= 3, `B가 본 A의 위치(${seen && seen.x})가 실제(${ax})와 같다`, seen);
  // 멈춰 있으면 아무것도 보내지 않는다
  const s0 = (await st(A)).sent; await sleep(8000); const s1 = (await st(A)).sent;
  ok((s1.p || 0) - (s0.p || 0) <= 1, `가만히 8초: 위치 메시지 ${(s1.p || 0) - (s0.p || 0)}개`, [s0, s1]);
  // 늦게 온 사람도 멈춰 있는 사람의 지금 위치를 본다
  await open(B); await sleep(2500); bb = await st(B);
  const seen2 = bb.players.find(x => x.name === nA);
  ok(bb.status === 'online' && seen2 && seen2.on && Math.abs(seen2.x - ax) <= 3, '새로 고침한 B가 멈춰 있는 A의 지금 위치를 본다', [bb.status, seen2, ax]);

  // 채팅
  await A.evaluate(() => __net.say('안녕 <관악>')); await sleep(800);
  ok(await B.evaluate(() => __net.chat().some(m => m.m === '안녕 <관악>') && !document.querySelector('#net-chat 관악')), 'B가 채팅을 받는다(태그는 글자로)');

  // 세이브 → 다른 기기(C)에서 학번으로 불러오기
  await A.evaluate(() => { RPG._.xp(400, '테스트'); document.getElementById('card').hidden = true; }); await sleep(300);
  const lvA = (await st(A)).lv; await sleep(8500);
  await A.evaluate(() => __net.saveNow(true)); await sleep(1200);
  const C = await device('C');
  await C.evaluate(() => __net.openLobby());
  await C.waitForSelector('#net-lobby .tabs'); await C.click('#net-lobby .tabs button[data-t=login]');
  await C.fill('#net-sid', meA.sid.replace('-', '')); await C.fill('#net-pin', '2468'); await C.click('#net-login', { noWaitAfter: true });   // 누르면 곧 새로 고침된다: 그걸 기다리다 시간 초과되지 않게
  await C.waitForFunction(() => window.__net && __net.status() === 'online' && window.__rpg && __rpg.started, null, { timeout: 600000 }).catch(() => {});   // 새로 고침이 두 번 낀다(로그인 → 세이브 적용)
  await sleep(3000);
  const c = await st(C); a = await st(A);
  ok(c.status === 'online' && c.me === nA && c.started && c.lv === lvA, `새 기기 C가 학번으로 불러온다 (Lv ${c.lv} = ${lvA})`, c);
  ok(a.status === 'kicked', 'A는 내보내지고 다시 붙지 않는다', a.status);
  await sleep(4000); ok((await st(C)).status === 'online' && (await st(A)).status === 'kicked', '서로 다시 붙으며 싸우지 않는다');
  bb = await st(B); ok(bb.players.filter(x => x.name === nA && x.on).length === 1, 'B 화면에서 A는 한 명으로 보인다', bb.players);

  // B가 나가면 부재중 캐릭터가 되고, 쪽지를 남기면 돌아왔을 때 일기로 받는다
  await B.evaluate(() => { __g.P.x += 2; }); await sleep(600);
  await B.goto('about:blank'); await sleep(1500);
  let cc = await st(C); ok(cc.players.some(x => x.name === nB && !x.on), 'B가 나가면 부재중 캐릭터로 남는다', cc.players);
  await C.evaluate(id => { __net._send({ t: 'note', id, m: '밥 먹자', where: '학생회관' }); }, meB.id); await sleep(800);
  const cont = p => p.evaluate(() => { const bt = [...document.querySelectorAll('#cacts button')].find(x => /이어하기/.test(x.textContent)); if (bt) bt.click(); return !!bt; });
  await open(B); ok(await cont(B), '돌아온 B의 시작 화면에 이어하기가 있다'); await sleep(6000);
  const diary = await B.evaluate(() => document.getElementById('card').innerText);
  ok(/밥 먹자/.test(diary), 'B가 돌아오면 부재중 일기에 쪽지가 있다', diary.slice(0, 200));
  await B.evaluate(() => { document.getElementById('card').hidden = true; }); await open(B); await cont(B); await sleep(6000);
  ok(!/밥 먹자/.test(await B.evaluate(() => document.getElementById('card').hidden ? '' : document.getElementById('card').innerText)), '일기는 한 번만 온다');

  // 자동 저장: 바뀐 게 없으면 보내지 않는다
  const sv0 = (await st(C)).sent.save || 0; await C.evaluate(() => { __net.saveNow(); }); await sleep(300); await C.evaluate(() => { __net.saveNow(); });
  const sv1 = (await st(C)).sent.save || 0; ok(sv1 - sv0 <= 1, `바뀐 게 없으면 다시 저장하지 않는다 (${sv1 - sv0})`);
  console.log('보낸 메시지 A', (await st(A)).sent, 'B', (await st(B)).sent, 'C', (await st(C)).sent);
  ok(!errs.length, '페이지 오류 없음', errs.slice(0, 5));
  await b.close(); console.log(fails ? `\n${fails}개 실패` : '\n모두 통과'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
