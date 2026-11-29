// 단과대 대항전 서버(server/cup.js) 테스트. ws 없이 가짜 연결. 실행: node tests/cuptest.mjs
import { World } from "../server/world.js";
import { CUP_DAY, teamScore, slotNo } from "../server/cup.js";
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("✗", msg); } };
const db = {};
const store = { async get(k) { return db[k]; }, async put(k, v) { db[k] = v; }, async list(p) { return Object.entries(db).filter(([k, v]) => k.startsWith(p) && v != null); }, async del(k) { delete db[k]; } };
const w = new World(store, { adminKey: "k", presidentKey: "pk" });
function conn() { const c = { inbox: [], send: s => c.inbox.push(JSON.parse(s)), close: () => { c.closed = true; w.close(c); } }; w.open(c); return c; }
const last = (c, t) => [...c.inbox].reverse().find(m => m.t === t);
const msg = (c, o) => w.message(c, JSON.stringify(o));
const wait = ms => new Promise(r => setTimeout(r, ms));
const unrate = c => { c.st.last.cup = 0; c.st.last.cupq = 0; };

const a = conn(); await msg(a, { t: "hello" }); await msg(a, { t: "create", name: "공대생하나", pin: "2580", role: "student" });
ok(last(a, "created"), "create a");
// 캐릭터 없이 보내면 거절
const g = conn(); await msg(g, { t: "hello" }); await msg(g, { t: "cup", c: "공과대학", p: 10 }); ok(last(g, "err") && last(g, "err").code === "no_char", "guest rejected");
// 조회
await msg(a, { t: "cupq" }); let r = last(a, "cup"); ok(r && r.wk > 0 && r.cap === CUP_DAY && r.mine && r.mine.col === null, "query empty");
// 보고
unrate(a); await msg(a, { t: "cup", c: "공과대학", p: 50, k: ["sori", "BAD!", "hanaro"] });
r = last(a, "cup"); ok(r.got === 50 && r.col["공과대학"][0] === 50 && r.col["공과대학"][1] === 1, "add col");
ok(r.club.some(x => x[0] === "sori" && x[1] === 50) && !r.club.some(x => x[0] === "BAD!"), "club ids validated");
// 속도 제한
await msg(a, { t: "cup", c: "공과대학", p: 50 }); ok(last(a, "cup").slow === 1, "rate limited");
// 한 번 상한(80), 편 바꾸기 막기
unrate(a); await msg(a, { t: "cup", c: "인문대학", p: 999 }); r = last(a, "cup"); ok(r.got === 80 && r.mine.col === "공과대학" && !r.col["인문대학"], "msg cap + college locked");
// 하루 상한
for (let i = 0; i < 10; i++) { unrate(a); await msg(a, { t: "cup", c: "공과대학", p: 80 }); }
r = last(a, "cup"); ok(r.mine.used === CUP_DAY && r.col["공과대학"][0] === CUP_DAY, "day cap " + r.mine.used);
// 잘못된 값
const b = conn(); await msg(b, { t: "hello" }); await msg(b, { t: "create", name: "음대생둘", pin: "7391", role: "student" });
await msg(b, { t: "cup", c: "없는대학", p: 30 }); ok(last(b, "cup").got === 0, "bad college no points");
unrate(b); await msg(b, { t: "cup", c: "음악대학", p: "30" }); ok(last(b, "cup").got === 0, "string p ignored");
unrate(b); await msg(b, { t: "cup", c: "음악대학", p: 30, ev: slotNo() }); r = last(b, "cup"); ok(r.got === 30 && r.ev && r.ev.col["음악대학"] === 30, "event slot");
unrate(b); await msg(b, { t: "cup", c: "음악대학", p: 5, ev: slotNo() + 9 }); r = last(b, "cup"); ok(r.got === 5 && r.ev.col["음악대학"] === 30, "far slot ignored");
// 저장소에 남고, 새 World가 읽는다
const w2 = new World(store, {}); await w2.init(); const c2 = w2.chars.get(r.mine && [...w2.chars.values()].find(c => c.name === "음대생둘").id);
const q2 = await w2.cup.query(c2); ok(q2.col["음악대학"][0] === 35 && q2.mine.used === 35, "persisted");
// 팀 점수
ok(teamScore(400, 4) === 200 && teamScore(100, 0) === 100, "team score");
// 지난주 결과
const wk = r.wk; db["cup:" + (wk - 1)] = { wk: wk - 1, col: { "미술대학": { p: 90, n: 1 } }, club: {}, ev: null };
const w3 = new World(store, {}); await w3.init(); const q3 = await w3.cup.query(c2); ok(q3.prev && q3.prev.col["미술대학"][0] === 90, "prev week");
// 캐릭터 삭제 때 cq 지움
await w.removeChar(w.chars.get([...w.chars.values()].find(c => c.name === "음대생둘").id), "t"); ok(!db["cq:" + c2.id], "drop cq");
console.log(`cup: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
