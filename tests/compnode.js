// 경쟁 모듈(cup.js, world-events.js, semester-pass.js, club-league.js, duel.js) Node 테스트. 브라우저 없음.
// 실행: node tests/compnode.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("✗", m); } };
const store = {};
const el = () => ({ style: {}, classList: { contains: () => false, add() {}, remove() {} }, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, remove() {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h || ""; }, hidden: true, children: [] });
const toasts = [];
let dayIdx = 0;
const G = { P: { x: 0, z: 0, pay: 100000, st: 80, major: "공과대학", inside: null }, scene: { add() {}, remove() {} }, NAMED: [], NODES: [], dayIdx: () => dayIdx, hourOf: () => 12, toast: t => toasts.push(t), cardOpen() {}, act() {}, closeCard() {}, hAt: () => 0, SU: { c: [0, 0], door: null } };
const R = { started: true, role: "student", lv: 5, xpDay: 0, cnt: { meals: 0, study: 0 } };
const granted = [];
const ctx = {
  console, Math, Date, JSON, Object, Array, Number, String, Set, Map, Promise, TextEncoder, TextDecoder, URL, isFinite, parseInt, encodeURIComponent,
  btoa: s => Buffer.from(s, "binary").toString("base64"), atob: s => Buffer.from(s, "base64").toString("binary"),
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  performance: { now: () => Date.now() }, navigator: { webdriver: true }, addEventListener() {}, dispatchEvent() {}, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  document: { getElementById: () => null, createElement: el, body: el(), head: el(), querySelector: () => null, querySelectorAll: () => [], hidden: false, addEventListener() {} },
  __g: G, __rpg: R, __rpgz: { t: { student: { walk: 0, talks: 0 } } },
  Balance: { caps: {}, grant: (k, t, o) => { granted.push([k, t, o]); return o; } },
  RPG: { _: { xp() {} } }, RPGX: { _story: { S: { titles: [] } } },
  RPGSave: { reg: {}, register(k, o) { this.reg[k] = o; } },
  Persona: { me: () => ({ major: { college: "공과대학" } }) },
  Clubs: { C: { joined: ["rugby"], actN: 0, boothN: 0 }, nm: id => id },
  CLUB_DATA: { CLUBS: [{ id: "rugby", n: "럭비부", e: "🏉" }, { id: "kendo", n: "검도부", e: "🗡️" }] },
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["cup.js", "world-events.js", "semester-pass.js", "club-league.js", "duel.js"]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
const { Cup, WorldEv, SemPass, ClubLeague, Duel, CompHub } = ctx;
ok(Cup && WorldEv && SemPass && ClubLeague && Duel && CompHub, "modules loaded");
// boot은 setTimeout으로 다시 부르는데 막혀 있으니, 한 번 직접 부른 것처럼: 단과대
ok(Cup.college() === "공과대학", "college from persona");
// 점수와 하루 상한
let got = Cup.add(50, "gig"); ok(got === 50 && Cup.S.used === 50 && Cup.S.wkPts === 50, "cup add");
for (let i = 0; i < 20; i++) Cup.add(80, "xp", { quiet: true });
ok(Cup.S.used === 400 && Cup.add(10, "xp") === 0, "cup day cap");
// 편 바꾸기 막기
ok(Cup.pick("인문대학") === false && Cup.college() === "공과대학", "college locked after points");
// 순위표: 14개, 정렬, 내 단과대 포함
const b = Cup.board(); ok(b.rows.length === 14 && b.rows.every((r, i) => i === 0 || b.rows[i - 1].s >= r.s) && !b.live, "board sorted solo");
ok(Cup.teamScore(400, 4) === 200, "team score");
// 서버 메시지를 받으면 실시간
Cup.onMsg({ t: "cup", wk: Cup.weekNo(), col: { "공과대학": [900, 3], "음악대학": [500, 1] }, club: [["rugby", 300, 2]] });
const b2 = Cup.board(); ok(b2.live && b2.rows[0].c === "공과대학" && b2.rows[0].s === 520 && b2.rows[1].c === "음악대학", "board live from server");
// 주간 결산: 지난주 기록을 만들고 받기
Cup.S.hist[Cup.weekNo() - 1] = { col: "공과대학", pts: 800, src: {}, sim: null };
const r = Cup.resultOf(Cup.weekNo() - 1); ok(r && r.rows.length === 14 && r.rank >= 1, "result of last week");
const c = Cup.claim(Cup.weekNo() - 1); ok(c && c.xp > 0 && granted.some(g => g[0] === "cup"), "claim reward via Balance");
ok(Cup.claim(Cup.weekNo() - 1) === null && !Cup.pendingResult(), "claim once");
// 치트: 서버로 보낼 몫(pend)이 쌓이지 않는다
const p0 = Cup.S.pend; ctx.Cheat = { used: true }; Cup.S.used = 0; Cup.add(30, "gig"); ok(Cup.S.pend === p0 && !Cup.clean(), "cheat not sent"); delete ctx.Cheat;
// 저장 고리
ok(ctx.RPGSave.reg && typeof Cup.S === "object", "cup state");

// 월드 이벤트 시간표: :10, :40에 6분
const KST = 9 * 3600e3;
const at = (h, m) => Date.UTC(2026, 10, 30, h, m) - KST;   // 한국 시간 h:m
let st = WorldEv.state(at(12, 11)); ok(st.live && st.left > 0 && st.left <= 5 * 60e3, "live at :11");
st = WorldEv.state(at(12, 20)); ok(!st.live && Math.round(st.left / 60e3) === 20, "next at :40 from :20");
st = WorldEv.state(at(12, 45)); ok(st.live && st.slot === WorldEv.slotNo(at(12, 45)), "live at :45");
st = WorldEv.state(at(12, 50)); ok(!st.live && Math.round(st.left / 60e3) === 20, "next at :10 from :50");
ok(WorldEv.kindOf(1) !== WorldEv.kindOf(2), "kinds rotate");
Cup.S.used = 0;
const rw = WorldEv.reward(12345, "reg", 70); ok(rw && rw.score === 70 && rw.cup === 70 && WorldEv.S.tot === 70, "event reward + cup");
ok(WorldEv.reward(12345, "reg", 70) === null, "event once per slot");
ok(Cup.S.pendEv === 12345 || Cup.S.pendEv == null, "event slot queued");

// 학기 패스
SemPass.roll(); ok(SemPass.S.daily.length >= 1 && SemPass.S.weekly.length >= 1, "pass missions made " + SemPass.S.daily.length);
const t = SemPass.addPts(250, "test"); ok(SemPass.S.tier === 2 && t.length === 2, "pass tiers");
ok(SemPass.rewardOf(10).type === "title" && SemPass.rewardOf(50).type === "title" && SemPass.rewardOf(20).type === "look", "pass rewards");
// 과제 진행: 학식 값이 늘면 완료
const meal = SemPass.S.daily.concat(SemPass.S.weekly).find(m => m.k === "meal");
if (meal) { R.cnt.meals += meal.n; const tier0 = SemPass.S.tier; SemPass.check(); ok(meal.done && SemPass.S.pts > 0, "mission completes"); } else ok(true, "no meal mission today");
// 새 학기: 단계 초기화, 지난 학기 기록
const before = SemPass.S.tier; dayIdx = 28; SemPass.roll(); ok(SemPass.S.tier === 0 && SemPass.S.past[0] === before, "new semester resets");

// 동아리 리그
ok(ClubLeague.main() === "rugby", "main club");
ClubLeague.add(600, "test"); ok(ClubLeague.lvOf("rugby") === 2 && granted.some(g => g[0] === "league"), "club level up");
const sd = ClubLeague.standings(); ok(sd.rows.length >= 1 && sd.rows.some(r => r.id === "rugby"), "club standings");

// 도전장
const code = Duel.encode({ k: "quiz", s: 777, v: 5, t: 21000, n: "관악오리", c: "공대" });
const d = Duel.decode(code); ok(d && d.k === "quiz" && d.v === 5 && d.n === "관악오리", "duel code roundtrip");
ok(Duel.decode(code.slice(0, -2) + "zz") === null && Duel.decode("hello") === null, "bad code rejected");
ok(JSON.stringify(Duel.questions(777)) === JSON.stringify(Duel.questions(777)) && Duel.questions(777).length === 6, "same seed same quiz");
const P = [1000, -500, 314, 1010, -490, 320, 1030, -470, 330];
ok(JSON.stringify(Duel.unpackP(Duel.packP(P))) === JSON.stringify(P), "ghost pack");
const rc = Duel.decode(Duel.encode({ k: "race", cid: "hill", t: 95.5, veh: "scooter", p: Duel.packP(P), n: "x" })); ok(rc && rc.g && rc.g.p.length === 9, "race code");
Cup.S.used = 0;
const s1 = Duel.settle({ k: "quiz", n: "남", id: "abc" }, 5, 3, false); ok(s1.win && s1.counted && Duel.S.wins === 1, "duel win counted");
const s2 = Duel.settle({ k: "quiz", n: "남", id: "abc" }, 5, 3, false); ok(s2.win && !s2.counted && Duel.S.wins === 1, "same code once");
// 경쟁 입구
ok(["cup", "wev"].every(k => CompHub.items[k]), "hub items");

console.log(`comp: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
