// 거점 쟁탈전 서버(server/siege.js)와 퍼즐(siege-puzzles.js) 테스트. 실행: node tests/siegetest.mjs
import fs from "node:fs";
import { World } from "../server/world.js";
import { SG_TRIES } from "../server/siege.js";
const SP = globalThis.SiegePuzzles;
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log("✗", msg); } };
// 두 퍼즐 파일은 같아야 한다
ok(fs.readFileSync(new URL("../siege-puzzles.js", import.meta.url), "utf8") === fs.readFileSync(new URL("../server/siege-puzzles.js", import.meta.url), "utf8"), "puzzle files identical");
// 퍼즐: 같은 시드 같은 문제, 최적해 1000, 틀린 답 0
for (const t of Object.keys(SP.TYPES)) ok(JSON.stringify(SP.make(t, 42)) === JSON.stringify(SP.make(t, 42)), "deterministic " + t);
{ // stock 최적해 찾기(완전 탐색) → 1000
  const p = SP.make("stock", 7); let best = 0, bm = 0; for (let m = 0; m < 1 << 12; m++) { let w = 0, v = 0; for (let i = 0; i < 12; i++) if (m >> i & 1) { w += p.items[i][0]; v += p.items[i][1]; } if (w <= p.cap && v > best) { best = v; bm = m; } }
  const ans = [...Array(12).keys()].filter(i => bm >> i & 1); ok(SP.score("stock", 7, ans) === 1000, "stock optimum 1000");
  ok(SP.score("stock", 7, [...Array(12).keys()]) === 0, "stock over capacity 0");
}
{ // route: 모든 순열 중 최단 → 1000, 아무 순열 ≤ 1000
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  let best = 0; for (const p of perms([1, 2, 3, 4, 5, 6, 7, 8])) best = Math.max(best, SP.score("route", 9, p)); ok(best === 1000, "route optimum " + best);
  ok(SP.score("route", 9, [1, 1, 2, 3, 4, 5, 6, 7]) === 0, "route invalid perm 0");
}
{ // seat: 붙은 자리 0점
  ok(SP.score("seat", 3, [0, 1]) === 0, "seat adjacent 0");
}
{ // sudoku: 정답(만든 해) 1000, 주어진 칸 바꾸면 0
  const p = SP.make("sudoku", 5); // 해를 백트래킹으로
  const g = p.giv.slice(); const can = (i, v) => { const y = (i / 6) | 0, x = i % 6; for (let k = 0; k < 6; k++) { if (g[y * 6 + k] === v || g[k * 6 + x] === v) return false; } const by = y - y % 2, bx = x - x % 3; for (let yy = by; yy < by + 2; yy++) for (let xx = bx; xx < bx + 3; xx++) if (g[yy * 6 + xx] === v) return false; return true; };
  const solve = (i = 0) => { if (i === 36) return true; if (g[i]) return solve(i + 1); for (let v = 1; v <= 6; v++) if (can(i, v)) { g[i] = v; if (solve(i + 1)) return true; g[i] = 0; } return false; };
  ok(solve() && SP.score("sudoku", 5, g) === 1000, "sudoku solved 1000");
  const bad = g.slice(); const gi = p.giv.findIndex(x => x); bad[gi] = bad[gi] % 6 + 1; ok(SP.score("sudoku", 5, bad) === 0, "sudoku given changed 0");
}
{ const p = SP._lock(11); ok(SP.score("lock", 11, p._s) === 1000 && p.n === 1, "lock answer 1000"); ok(SP.score("lock", 11, [0, 0, 1, 2]) === 0, "lock invalid 0"); ok(!("_s" in SP.make("lock", 11)), "lock secret hidden"); }
{ const p = SP.make("quiz", 4); ok(SP.score("quiz", 4, p.qs.map(q => q.a)) === 1000, "quiz all right 1000"); }
ok(SP.beats({ s: 900, ms: 50 }, { s: 800, ms: 1 }) && SP.beats({ s: 900, ms: 50 }, { s: 900, ms: 60 }) && !SP.beats({ s: 900, ms: 70 }, { s: 900, ms: 60 }), "beats");
ok(SP.baseline("stock", true).s > SP.baseline("stock", false).s && SP.baseline("lock", true).ms < SP.baseline("lock", false).ms, "defense baseline");

// 서버
const db = {};
const store = { async get(k) { return db[k]; }, async put(k, v) { db[k] = v; }, async list(p) { return Object.entries(db).filter(([k, v]) => k.startsWith(p) && v != null); }, async del(k) { delete db[k]; } };
const w = new World(store, { adminKey: "k", presidentKey: "pk" });
function conn() { const c = { inbox: [], send: s => c.inbox.push(JSON.parse(s)), close: () => { c.closed = true; w.close(c); } }; w.open(c); return c; }
const last = (c, t) => [...c.inbox].reverse().find(m => m.t === t);
const msg = (c, o) => w.message(c, JSON.stringify(o));
const unrate = c => { for (const k of ["sgq", "sgs", "sgsub", "cup"]) c.st.last[k] = 0; };
const a = conn(); await msg(a, { t: "hello" }); await msg(a, { t: "create", name: "공략왕", pin: "2580", role: "student" });
const b = conn(); await msg(b, { t: "hello" }); await msg(b, { t: "create", name: "구경꾼", pin: "7391", role: "student" });
await msg(a, { t: "sgq" }); let q = last(a, "sg"); ok(q && q.rd > 0 && q.ends > Date.now() && q.mine, "query");
// 단과대 없이 시작하면 거절, c를 주면 시작
unrate(a); await msg(a, { t: "sgs", id: "su" }); ok(last(a, "sgs").err === "col", "need college");
unrate(a); await msg(a, { t: "sgs", id: "su", c: "공과대학" }); let s = last(a, "sgs"); ok(s.ok && s.type === "stock" && s.seed === SP.seedOf(q.rd, "su") && s.left === SG_TRIES - 1, "start");
// 너무 빠른 제출 거부
unrate(a); await msg(a, { t: "sgsub", id: "su", ans: [0] }); ok(last(a, "sgr").err === "fast", "too fast rejected");
// 시작 없이 제출 거부
unrate(a); await msg(a, { t: "sgsub", id: "su", ans: [0] }); ok(last(a, "sgr").err === "nostart", "no start rejected");
// 시작 시각을 과거로 돌려 정상 제출(최적해)
const p = SP.make("stock", s.seed); let best = 0, bm = 0; for (let m = 0; m < 1 << 12; m++) { let ww = 0, v = 0; for (let i = 0; i < 12; i++) if (m >> i & 1) { ww += p.items[i][0]; v += p.items[i][1]; } if (ww <= p.cap && v > best) { best = v; bm = m; } }
const opt = [...Array(12).keys()].filter(i => bm >> i & 1);
unrate(a); await msg(a, { t: "sgs", id: "su", c: "공과대학" }); const ch = [...w.chars.values()].find(c => c.name === "공략왕"); w.siege.q.get(ch.id).st.su.at -= 60e3;
await msg(a, { t: "sgsub", id: "su", ans: opt }); let r = last(a, "sgr"); ok(r.ok && r.s === 1000 && r.top && r.best.c === "공과대학", "submit optimum");
ok(last(b, "sgnews") && last(b, "sgnews").id === "su" && last(b, "sgnews").s === 1000, "news broadcast");
// 하루 3번
unrate(a); await msg(a, { t: "sgs", id: "su", c: "공과대학" }); unrate(a); await msg(a, { t: "sgs", id: "su", c: "공과대학" }); ok(last(a, "sgs").err === "tries", "3 tries a day");
// 다른 거점은 따로
unrate(a); await msg(a, { t: "sgs", id: "gate", c: "공과대학" }); ok(last(a, "sgs").ok, "other site separate");
// 라운드 정산: rd를 하나 앞당겨 놓고 조회 → 공대가 su를 차지, 대항전 점수
w.siege.st.rd -= 1; unrate(a); await msg(a, { t: "sgq" }); q = last(a, "sg");
ok(q.sites.su && q.sites.su.own === "공과대학" && q.sites.su.held === 1 && !q.best.su, "settle owns site");
ok(q.hist[0].ch.some(x => x[0] === "su" && x[2] === "공과대학"), "history change");
const cupDoc = Object.entries(db).find(([k]) => k.startsWith("cup:"))[1]; ok(cupDoc.col["공과대학"].p >= 120, "cup points for owner");
// 기준선을 못 넘으면 안 바뀜: 지키는 쪽이 있으면 기준선 + 방어
w.siege.st.best.su = { s: 960, ms: 30000, n: "구경꾼", c: "음악대학" }; w.siege.st.rd -= 1; unrate(a); await msg(a, { t: "sgq" }); q = last(a, "sg");
ok(q.sites.su.own === "공과대학" && q.sites.su.held === 2, "defense holds (960 < 975)");
w.siege.st.best.su = { s: 990, ms: 30000, n: "구경꾼", c: "음악대학" }; w.siege.st.rd -= 1; unrate(a); await msg(a, { t: "sgq" }); q = last(a, "sg");
ok(q.sites.su.own === "음악대학" && q.sites.su.held === 1, "captured over defense");
// 저장, 다시 읽기
const w2 = new World(store, {}); await w2.init(); const q2 = await w2.siege.query(ch); ok(q2.sites.su.own === "음악대학", "persisted");
// 랭킹 종류
const { kindOf } = await import("../server/rank.js"); ok(kindOf("siege.su") && kindOf("siege.su").t === "h", "rank kind siege.<id>");
// 캠퍼스 최초 달성 공지: 랭킹 기록으로 서버가 판단, 문턱마다 한 사람
{ const ca = [...w.chars.values()].find(c => c.name === "공략왕"); ca.lv = 25; unrate(a); a.st.last.first = 0; await msg(a, { t: "first" });
  let f = last(a, "first"); ok(f && f.got.some(x => x.k === "lv" && x.v === 20) && !f.got.some(x => x.v === 40), "first lv20");
  ok(last(b, "firstnews") && last(b, "firstnews").n === "공략왕", "first broadcast");
  const cb = [...w.chars.values()].find(c => c.name === "구경꾼"); cb.lv = 30; b.st.last.first = 0; await msg(b, { t: "first" }); ok(last(b, "first").got.length === 0, "first only once");
  await w.ranks.init(); w.ranks.recs.set(cb.id, { v: 1, a: { abyss: 12 }, sus: 0 }); b.st.last.first = 0; await msg(b, { t: "first" }); ok(last(b, "first").got.some(x => x.k === "abyss" && x.v === 10), "first from rank record");
  w.ranks.recs.set(cb.id, { v: 1, a: { abyss: 30 }, sus: 5 }); b.st.last.first = 0; await msg(b, { t: "first" }); ok(last(b, "first").got.length === 0, "suspicious skipped");
  a.st.last.first = Date.now(); const n0 = a.inbox.length; await msg(a, { t: "first" }); ok(a.inbox.length === n0, "first rate limited"); }
console.log(`siege: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
