// 서버 로직 테스트 (ws 없이 가짜 연결). 실행: node tests/servertest.mjs
import { World, _test } from "../server/world.js";
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("✗", msg); } };
const db = {};
const store = { async get(k) { return db[k]; }, async put(k, v) { db[k] = v; }, async list(p) { return Object.entries(db).filter(([k, v]) => k.startsWith(p) && v != null); }, async del(k) { delete db[k]; } };
const w = new World(store, { adminKey: "secret-key", presidentKey: "test-pres-key" });
function conn() { const c = { inbox: [], send: s => c.inbox.push(JSON.parse(s)), close: () => { c.closed = true; w.close(c); } }; w.open(c); return c; }
const last = (c, t) => [...c.inbox].reverse().find(m => m.t === t);
const msg = (c, o) => w.message(c, JSON.stringify(o));
const wait = ms => new Promise(r => setTimeout(r, ms));

// 학번 검증
ok(_test.validOwnSid("2023-12345")[0] === "2023-12345", "own sid ok");
ok(_test.validOwnSid("202312345")[0] === "2023-12345", "own sid no dash");
ok(!_test.validOwnSid("1900-12345")[0], "year range");
ok(!_test.validOwnSid("2023-11111")[0], "repeated digits");
ok(_test.maskSid("2023-12345") === "2023-1****", "mask");

// 입학: 서버 학번 / 내 학번
const a = conn(); await msg(a, { t: "hello" }); ok(last(a, "welcome").you === null, "guest welcome");
await msg(a, { t: "create", name: "자하연오리", pin: "2580", role: "student" });
const ac = last(a, "created"); ok(ac && /^\d{4}-1\d{4}$/.test(ac.you.sid), "server sid " + (ac && ac.you.sid));
const b = conn(); await msg(b, { t: "hello" });
await msg(b, { t: "sidCheck", sid: "2023-12345" }); ok(last(b, "sidCheck").ok, "sidCheck free");
await msg(b, { t: "create", name: "버들골곰", pin: "7391", role: "student", sid: "2023-12345" });
const bc = last(b, "created"); ok(bc && bc.you.sid === "2023-12345" && bc.you.sidOwn, "own sid create");
const bPubSeenByA = last(a, "join"); ok(bPubSeenByA && bPubSeenByA.char.sid === "2023-1****", "masked to others " + (bPubSeenByA && bPubSeenByA.char.sid));
const c3 = conn(); await msg(c3, { t: "hello" }); await wait(3100);
await msg(c3, { t: "create", name: "중복학번", pin: "7391", sid: "2023-12345" }); ok(last(c3, "err").code === "sid_taken", "own sid taken");
// 같은 이름도 입학 가능(학번, 꼬리표로 구분)
const dd = conn(); await msg(dd, { t: "hello" }); await msg(dd, { t: "names", name: "자하연오리" }); ok(last(dd, "names").ok && last(dd, "names").dup === 1, "names dup ok");
await msg(dd, { t: "create", name: "자하연오리", pin: "8642" }); const ddc = last(dd, "created");
ok(ddc && ddc.you.sid !== ac.you.sid && w.byName.get("자하연오리").size === 2 && ddc.you.dup && ddc.you.tag, "duplicate name allowed");
ok(_test.tagOf(w.chars.get(ddc.you.id)) !== _test.tagOf(w.chars.get(ac.you.id)), "tags differ");
dd.close();
// 학번으로 로그인
const d = conn(); await msg(d, { t: "login", sid: "2023-12345", pin: "7391" }); ok(last(d, "login") && last(d, "login").tok, "login own sid");

// 채널: 두 사람 같은 채널, 채팅
ok(a.st.ch === b.st.ch, "same channel auto");
await msg(a, { t: "chat", m: "안녕하세요" }); ok(last(b, "chat") && last(b, "chat").m === "안녕하세요", "chat delivered");
// 차단
await msg(b, { t: "block", id: a.st.id }); ok(last(b, "blocks").blocks.includes(a.st.id), "block saved");
b.inbox.length = 0; await wait(1300); await msg(a, { t: "chat", m: "또 안녕" }); ok(!last(b, "chat"), "blocked chat hidden");
await msg(b, { t: "block", id: a.st.id, on: false }); ok(!last(b, "blocks").blocks.includes(a.st.id), "unblock");
// 다른 채널로 가면 채팅이 안 감
const e = conn(); await msg(e, { t: "hello", tok: ac.tok, ch: 5 }); ok(e.st.ch === a.st.ch, "same char other tab follows channel");
const f = conn(); await msg(f, { t: "hello" }); await msg(f, { t: "create", name: "다른채널", pin: "8462" });
const g = conn(); await msg(g, { t: "hello", tok: last(f, "created").tok, ch: 3 }); ok(g.st.ch === f.st.ch, "follow other tab");
f.close(); g.close(); await wait(10);
const h = conn(); await msg(h, { t: "hello", tok: last(f, "created").tok, ch: 3 }); ok(h.st.ch === 3, "chosen channel 3");
b.inbox.length = 0; await wait(1300); await msg(h, { t: "chat", m: "3채널 사람" }); ok(!last(b, "chat"), "chat stays in channel");
await msg(h, { t: "chans" }); ok(last(h, "chans").list.length >= 2, "two channels listed");

// 신고 3명 → 자동 채팅 금지
const reporters = [b, h];
for (const r of reporters) await msg(r, { t: "report", id: a.st.id, why: "spam" });
const i = conn(); await msg(i, { t: "hello" }); await msg(i, { t: "create", name: "세번째신고", pin: "1593" }); await msg(i, { t: "report", id: a.st.id, why: "abuse" });
ok(w.chars.get(a.st.id).mutedUntil > Date.now(), "auto mute after 3 reports");
await wait(1300); await msg(a, { t: "chat", m: "말해도 될까" }); ok(last(a, "err").code === "muted", "muted chat refused");

// 이름 바꾸기
await msg(b, { t: "rename", name: "버들골호랑이", pin: "0000" }); ok(last(b, "err").code === "bad_pin", "rename bad pin");
await wait(3100); await msg(b, { t: "rename", name: "버들골호랑이", pin: "7391" }); ok(last(b, "renamed") && w.byName.has("버들골호랑이") && !w.byName.has("버들골곰"), "rename ok");
await wait(3100); await msg(b, { t: "rename", name: "또바꿈", pin: "7391" }); ok(last(b, "err").code === "rename_wait", "rename cooldown");
// 학번 바꾸기(서버 학번 → 내 학번)
await msg(a, { t: "setSid", sid: "2021-54321", pin: "2580" }); ok(last(a, "sidSet") && w.bySid.get("2021-54321") === a.st.id, "setSid own");

// 관리자
let r = await w.admin("wrong", { op: "stats" }); ok(r.status === 401, "admin bad key");
r = await w.admin("secret-key", { op: "stats" }); ok(r.status === 200 && r.body.total >= 4, "admin stats");
r = await w.admin("secret-key", { op: "notice", m: "서버 점검 안내", mins: 30 }); ok(r.body.notice && last(b, "notice"), "notice broadcast");
const j = conn(); await msg(j, { t: "hello" }); ok(last(j, "welcome").notice && last(j, "welcome").notice.m === "서버 점검 안내", "notice in welcome");
r = await w.admin("secret-key", { op: "reports" }); ok(r.body.reports.length === 3, "reports listed");
r = await w.admin("secret-key", { op: "ban", id: "2021-54321", why: "테스트" }); ok(r.body.char.banned && a.closed, "ban kicks");
const k = conn(); await msg(k, { t: "hello", tok: ac.tok }); ok(last(k, "err").code === "banned" && !k.st.id, "banned hello refused");
r = await w.admin("secret-key", { op: "ban", id: "2021-54321", on: false }); ok(!r.body.char.banned, "unban");
r = await w.admin("secret-key", { op: "find", q: "버들골" }); ok(r.body.chars.length === 1, "find");

// 본인 삭제
await msg(i, { t: "delete", pin: "9999" }); ok(last(i, "err").code === "bad_pin", "delete bad pin");
await wait(3100); const iid = i.st.id; await msg(i, { t: "delete", pin: "1593" }); ok(last(i, "deleted") && !w.chars.has(iid) && !db["c:" + iid] && last(b, "gone"), "self delete");

// 총장: 비밀번호 없이는 못 만듦
const pz = conn(); await msg(pz, { t: "hello" }); await msg(pz, { t: "create", name: "총괄", pin: "9517", role: "president" }); ok(last(pz, "err").code === "need_pres", "president needs key");
await msg(pz, { t: "presKey", key: "wrong" }); ok(last(pz, "presKey").ok === false, "pres wrong key");
await wait(1600); await msg(pz, { t: "presKey", key: "test-pres-key" }); ok(last(pz, "presKey").ok === true, "pres key ok (secret)");
ok((await _test.pbkdf2("not-it", _test.PRES_HASH.salt, _test.PRES_HASH.it)) !== _test.PRES_HASH.h, "default hash rejects wrong key");
await wait(3100); await msg(pz, { t: "create", name: "총괄", pin: "9517", role: "president" }); const pzc = last(pz, "created"); ok(pzc && pzc.you.role === "president" && /^\d{4}-0\d{4}$/.test(pzc.you.sid), "president created " + (pzc && pzc.you.sid));
ok(!w.board().some(x => x.id === pzc.you.id), "president not on board");
// 보통 캐릭터가 세이브로 총장 되기 → 거절
w.chars.get(b.st.id).role = "student"; b.st.last = {}; await msg(b, { t: "save", pub: { role: "president" } }); ok(w.chars.get(b.st.id).role !== "president", "save cannot escalate to president");

// 공동 보스는 채널별
w.bosses.clear();
const realNow = Date.now; const base = realNow(); const kstNow = new Date(base + 9 * 3600e3); const mm = kstNow.getUTCMinutes();
Date.now = () => base + ((20 - mm + 60) % 60 + 1) * 60e3;   // 다음 :21
w.tick(); ok(w.bosses.size >= 2, "boss per channel " + w.bosses.size);
const bb = w.bossPub(b.st.ch); await msg(b, { t: "hit", id: bb.id, d: 10 }); ok(w.bosses.get(b.st.ch).hp < bb.max && w.bosses.get(b.st.ch).hp > bb.max - 40 && w.bosses.get(h.st.ch).hp === w.bosses.get(h.st.ch).max, "boss hp separate (server-computed damage)");
const hp1 = w.bosses.get(b.st.ch).hp; await msg(b, { t: "hit", id: bb.id, d: 40 }); ok(w.bosses.get(b.st.ch).hp === hp1, "hit within 450ms ignored");
{ // 접속자가 여럿이어도 혼자 때리면 끝까지 잡힌다(예전엔 25%에서 멈춤)
  const oc = w.onlineCount; w.onlineCount = () => 5; let t0 = Date.now(), n = 0;
  while (w.bosses.get(b.st.ch).hp > 0 && n++ < 600) { t0 += 500; Date.now = () => t0; await msg(b, { t: "hit", id: bb.id }); }
  ok(w.bosses.get(b.st.ch).hp === 0, "solo hitter can finish boss in busy channel (" + n + " hits)"); w.onlineCount = oc; }
Date.now = realNow;

// 건의함: 접수, 개인정보 가리기, 도배 제한, 내려받기, 운영 삭제
ok(_test.scrub("연락 010-1234-5678 / 2023-12345 / a@b.kr / https://x.y") === "연락 [번호] / [번호] / [메일] / [링크]", "suggest scrub");
let sg = await w.suggest("ip1", { kind: "joke", text: "공대생이 관악산보다 자주 오르는 산은? 계산", nick: "자하연오리", where: "자하연", role: "student", ref: "x" });
ok(sg.status === 200 && sg.body.seq === 1 && db["sg:00000001"].kind === "joke" && db["sg:00000001"].nick === "자하연오리" && !("ip" in db["sg:00000001"]), "suggest stored");
sg = await w.suggest("ip1", { text: "바로 또 보내기" }); ok(sg.status === 429, "suggest gap per sender");
sg = await w.suggest("ip2", { text: "짧" }); ok(sg.status === 400, "suggest too short");
sg = await w.suggest("ip2", { kind: "해킹", text: "제 번호는 010 1234 5678 이에요 시발", nick: "", role: "nope" });
ok(sg.status === 200 && db["sg:00000002"].kind === "etc" && /\[번호\]/.test(db["sg:00000002"].text) && !/시발/.test(db["sg:00000002"].text) && db["sg:00000002"].nick === "익명" && db["sg:00000002"].role === "", "suggest sanitized");
sg = await w.suggest("ip3", { text: "공대생이 관악산보다 자주 오르는 산은? 계산" }); ok(sg.status === 200 && sg.body.dup && !db["sg:00000003"], "suggest dup not stored");
sg = await w.suggestions(1, 500); ok(sg.ok && sg.seq === 2 && sg.items.length === 1 && sg.items[0].seq === 2, "suggestions since");
r = await w.admin("secret-key", { op: "suggests" }); ok(r.body.suggests.length === 2 && r.body.suggests[0].seq === 2, "admin suggests");
r = await w.admin("secret-key", { op: "delSuggest", seq: 2 }); ok((await w.suggestions(0)).items.length === 1, "admin delSuggest");
{ const w2 = new World(store, {}); const r2 = await w2.suggestions(0); ok(w2.sugSeq === 2 && r2.items.length === 1 && !w2.ready, "suggest seq survives restart, no full init"); }

// 랭킹: 옛 클라이언트 흐름은 그대로, 새 메시지는 답한다
{ const rc = conn(); await msg(rc, { t: "hello" }); ok(last(rc, "welcome").lb === 1, "welcome lb flag");
  await msg(rc, { t: "rank", k: "dex" }); ok(last(rc, "err").code === "no_char", "rank needs char");
  await msg(rc, { t: "create", name: "랭킹손님", pin: "8642" }); await msg(rc, { t: "score", s: { "mg.pk": 7, "race.down": 5 } });
  ok(last(rc, "scored").n === 1 && db["r:" + rc.st.id].a["mg.pk"] === 7 && !db["r:" + rc.st.id].a["race.down"], "score stored with range check");
  await msg(rc, { t: "rank", k: "mg.pk", s: "all" }); const rr = last(rc, "rank"); ok(rr.me && rr.me.r === 1 && rr.top[0].name === "랭킹손님", "rank me");
  await msg(rc, { t: "rank", k: "mg.pk" }); ok(last(rc, "err").code === "slow", "rank rate limit");
  rc.st.last = {}; w.ranks.last.clear(); await msg(rc, { t: "score", s: { "mg.rhythm_song1": 900, "mg.sprint_100": 5, "mg.relay_4x100": 44.2, "mg.fish_week_rank": 2 } });
  const ra = db["r:" + rc.st.id].a; ok(ra["mg.rhythm_song1"] === 900 && !ra["mg.sprint_100"] && ra["mg.relay_4x100"] === 44.2 && ra["mg.fish_week_rank"] === 2, "play kinds whitelist"); }

// 같이 놀기(pal): 접속자 위치 요약(roster), 상태, 전달, 차단, GPS 숨김, 저장소에 쓰지 않음
{ const pa = conn(), pb = conn(), pc = conn();
  for (const [c, n] of [[pa, "같이놀기가"], [pb, "같이놀기나"], [pc, "같이놀기다"]]) { await msg(c, { t: "hello", ch: 7 }); await msg(c, { t: "create", name: n, pin: "8642" }); }
  ok(last(pa, "welcome").pal === 1, "welcome pal flag");
  pa.st.ch = pb.st.ch = pc.st.ch = 7;
  await msg(pa, { t: "p", x: 101.7, z: -42.2, y: 0, mv: 0, in: "301동" }); await msg(pb, { t: "p", x: 30, z: 30, y: 0, mv: 0 });
  await msg(pb, { t: "pal", k: "st", a: "battle" });
  const keys0 = Object.keys(db).length;
  await msg(pa, { t: "pal", k: "roster" }); let ro = last(pa, "roster");
  const rb = ro && ro.a.find(r => r[0] === pb.st.id); ok(ro && ro.ch === 7 && rb && rb[1] === 30 && rb[4] === "battle" && !ro.a.some(r => r[0] === pa.st.id), "roster lists others with status");
  await msg(pb, { t: "pal", k: "roster" }); const ra = last(pb, "roster").a.find(r => r[0] === pa.st.id); ok(ra && ra[1] === 100 && ra[2] === -40 && ra[3] === "301동", "roster coords rounded to 5m");
  const n0 = pa.inbox.length; await msg(pa, { t: "pal", k: "roster" }); ok(pa.inbox.length === n0, "roster rate limited");
  await wait(1600); await msg(pa, { t: "pal", k: "st", g: 1 }); pa.st.last.roster = 0; await msg(pb, { t: "pal", k: "st", a: "rest" }); pb.st.last.roster = 0; await msg(pb, { t: "pal", k: "roster" });
  const rg = last(pb, "roster").a.find(r => r[0] === pa.st.id); ok(rg && rg[1] === null && rg[2] === null && rg[3] === null && rg[5] === 1, "gps user location hidden in roster");
  await msg(pa, { t: "pal", k: "inv", to: pb.st.id, where: "버들골" }); const iv = last(pb, "pal"); ok(iv && iv.k === "inv" && iv.byId === pa.st.id && iv.where === "버들골", "invite relayed");
  await msg(pa, { t: "pal", k: "inv", to: pb.st.id }); ok(last(pb, "pal") === iv, "invite rate limited");
  await msg(pa, { t: "pal", k: "pchat", to: [pb.st.id, pc.st.id], m: "안녕 파티" }); ok(last(pb, "pal").m === "안녕 파티" && last(pc, "pal").k === "pchat", "party chat to many");
  await msg(pa, { t: "pal", k: "nope", to: pb.st.id }); ok(last(pb, "pal").k === "pchat", "unknown pal kind ignored");
  await msg(pc, { t: "block", id: pa.st.id }); await wait(1100); await msg(pa, { t: "pal", k: "pchat", to: [pc.st.id], m: "또 안녕" }); ok(last(pc, "pal").m === "안녕 파티", "blocked: not delivered");
  pc.st.last.roster = 0; await msg(pc, { t: "pal", k: "roster" }); ok(!last(pc, "roster").a.some(r => r[0] === pa.st.id), "blocked hidden from roster");
  await msg(pa, { t: "pal", k: "wave", to: "c-not-here" }); const ms = last(pa, "pal"); ok(ms && ms.k === "miss" && ms.was === "wave", "miss when target offline");
  pb.st.ch = 8; await msg(pa, { t: "pal", k: "acc", to: pb.st.id }); ok(last(pa, "pal").k === "miss", "other channel not relayed");
  ok(Object.keys(db).filter(k => !/^(c:|s:|ev:|meta:|goal|r:)/.test(k)).length <= keys0 && !Object.keys(db).some(k => /pal|roster/.test(k)), "pal writes nothing new to storage");
  const kept = {}; pa.keep = o => Object.assign(kept, o); w.keep(pa); ok(kept.g === 1, "gps flag kept for hibernation"); }

// 금칙어, 우회 이름(섹x, 초성 등) 차단 및 기존 불량 이름 캐릭터 자동 정리
{
  const badNames = ["섹x", "섹X", "섹스", "색x", "쎅x", "섻스", "s.e.x", "sex왕", "ㅅㅂ", "ㅂㅅ", "ㅅㅅ", "시발놈", "운영자", "ㅋㅋㅋ", "섹_x"];
  for (const bn of badNames) ok(!_test.validName(bn)[0], "bad name blocked: " + bn);
  const goodNames = ["자하연오리", "관악산호랑이", "공대생123", "SnuStudent", "색연필", "색소폰"];
  for (const gn of goodNames) ok(_test.validName(gn)[0] === gn, "good name allowed: " + gn);
  ok(!/섹x/i.test(_test.clean("안녕 섹x야")), "clean scrubs 섹x in chat");

  // 기존 DB에 저장되어 있던 '섹x' 등 불량 이름 캐릭터가 서버 로드(init) 또는 purgeBadNames 때 자동 삭제되는지 확인
  db["c:c_bad1"] = { id: "c_bad1", name: "섹x", sid: "2026-19991", role: "student" };
  db["s:c_bad1"] = { at: Date.now(), s: "{}" };
  db["c:c_bad2"] = { id: "c_bad2", name: "ㅅㅂ맨", sid: "2026-19992", role: "student" };
  const wClean = new World(store, { adminKey: "secret-key" });
  await wClean.init();
  ok(!wClean.chars.has("c_bad1") && !db["c:c_bad1"] && !db["s:c_bad1"] && !wClean.chars.has("c_bad2"), "existing bad-name characters auto-deleted on init");

  // 확장 직업(38종) 입학, 세이브 동기화, 학번 머리글자, 서로게이트 이모지 절단 방지, 재접속(hello) 확인
  ok(_test.ROLES.length === 38 && _test.ROLES.includes("monk") && _test.ROLES.includes("busker") && _test.ROLES.includes("yaksuman"), "all 38 roles registered on server");
  ok(_test.clampStr("가나다👋", 4) === "가나다", "clampStr removes trailing lone high surrogate");
  ok(_test.clampStr("👋🏼🎉", 8) === "👋🏼🎉", "clampStr preserves multi-codepoint emoji");
  const mConn = conn(); await msg(mConn, { t: "hello" });
  await msg(mConn, { t: "create", name: "자운암스님", pin: "2468", role: "monk" });
  const mc = last(mConn, "created");
  ok(mc && mc.you.role === "monk" && mc.you.sidLabel === "수행 번호" && /^\d{4}-8\d{4}$/.test(mc.you.sid), "monk role created with head 8 and label 수행 번호");
  mConn.st.last = {};
  await msg(mConn, { t: "save", pub: { role: "busker", roleName: "캠퍼스 버스커" } });
  ok(w.chars.get(mc.you.id).role === "busker" && w.chars.get(mc.you.id).roleName === "캠퍼스 버스커", "save updates to extended role busker");
  // 같은 소켓에서 다른 캐릭터 토큰으로 hello 재전송(새로 고침 없는 로그인/전환)
  await msg(mConn, { t: "hello", v: 4, tok: bc.tok, ch: 1 });
  ok(mConn.st.id === bc.you.id && last(mConn, "welcome").you.id === bc.you.id, "hello re-auth switches character without reload");
}

console.log(`server: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

