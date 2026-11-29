// 거점 쟁탈전 클라이언트(siege.js) Node 테스트. 실행: node tests/siegenode.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("✗", m); } };
const store = {};
const el = () => ({ style: {}, classList: { contains: () => false }, appendChild() {}, querySelector: () => ({ onclick: null }), querySelectorAll: () => [], addEventListener() {}, remove() {}, innerHTML: "", textContent: "", hidden: true });
const els = {};
const toasts = [];
let day = 0, perfNow = 0;
const G = { P: { x: 0, z: 0, pay: 0, st: 50, name: "나" }, scene: { add() {} }, NAMED: [{ name: "학생회관", c: [100, 100] }], NODES: [], GATE: [0, 0], SU: { c: [100, 100] }, LIB: { c: [200, 0] }, ADMIN: { c: [0, 200] }, dayIdx: () => day, toast: t => toasts.push(t), cardOpen() { els.sgP = el(); els.sgT = el(); }, act() {}, closeCard() {}, hAt: () => 0, poiBy: () => null };
const granted = [], cupAdds = [];
const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Set, Map, Promise, isFinite, Float64Array, Uint8Array,
  setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, performance: { now: () => perfNow }, navigator: { webdriver: true },
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
  document: { getElementById: id => els[id] || null, createElement: el, body: el() },
  __g: G, __rpg: { started: true, role: "student" }, RPG: { _: { st() {}, xp() {} } },
  Balance: { caps: {}, grant: (k, t, o) => { granted.push([k, t, o]); return o; } },
  Cup: { COLS: ["공과대학", "인문대학", "음악대학"], COLOR: {}, college: () => "공과대학", clean: () => true, shortName: c => c, add: (p, s) => { cupAdds.push([p, s]); return p; }, report() {} } };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "siege-puzzles.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "siege.js"), "utf8"), ctx);
const { Siege, SiegePuzzles: SP } = ctx;
ok(Siege && SP && Siege.SITES.length === 16, "loaded, 16 sites");
let v = Siege.view(); ok(!v.live && Object.keys(v.sites).length === 16 && Object.values(v.best).every(b => b && b.v), "local view with rivals");
// 혼자 하기 공략: 하루 3번, 최적해(stock)면 1000
Siege.attack("su"); let c = Siege._cur(); ok(c && c.type === "stock" && c.opt.ranked && !c.opt.live, "local attack starts");
const p = c.p; let best = 0, bm = 0; for (let m = 0; m < 1 << 12; m++) { let w = 0, val = 0; for (let i = 0; i < 12; i++) if (m >> i & 1) { w += p.items[i][0]; val += p.items[i][1]; } if (w <= p.cap && val > best) { best = val; bm = m; } }
c.get = () => [...Array(12).keys()].filter(i => bm >> i & 1);
perfNow += 5000; Siege._submit(); ok(Siege.S.best.su === undefined && toasts.some(t => /빨라|fast/i.test(t)), "too fast locally");
Siege.attack("su"); c = Siege._cur(); c.get = () => [...Array(12).keys()].filter(i => bm >> i & 1); perfNow += 30000; Siege._submit();
ok(Siege.S.best.su && Siege.S.best.su.s === 1000 && Siege.view().best.su.s === 1000, "local best 1000");
Siege.attack("su"); ok(Siege.S.tries.n.su === 3, "third try");
Siege.attack("su"); ok(Siege.S.tries.n.su === 3 && toasts.some(t => /3\/3/.test(t)), "no 4th try");
// 연습은 기록 안 함
Siege.practice("gate"); c = Siege._cur(); ok(c && !c.opt.ranked, "practice"); c.get = () => [0, 1, 2, 3]; Siege._submit(); ok(!Siege.S.best.gate, "practice not recorded");
// 라운드 정산(로컬): rd를 하나 앞당김 → 공대가 su 소유, 대항전 점수
Siege.S.rd -= 1; Siege.localState(); v = Siege.view();
ok(v.sites.su.own === "공과대학" && v.hist[0].ch.some(x => x[0] === "su" && x[2] === "공과대학"), "local settle captures");
ok(cupAdds.some(x => x[1] === "siege"), "cup points for owned sites");
// 보급: 가까이, 하루 한 번
G.P.x = 100; G.P.z = 100; const g1 = Siege.supply("su"); ok(g1 && g1.xp > 0 && granted.some(x => x[0] === "siege"), "supply");
ok(Siege.supply("su") === null, "supply once a day");
day = 1; ok(Siege.supply("su"), "supply next day");
ok(Siege.supply("gate") === null || Siege.view().sites.gate.own === "공과대학", "supply only own sites");
// 서버 현황을 받으면 서버 쪽을 보여 줌(접속 중일 때)
ctx.__net = { status: () => "online", now: () => Date.now(), _send() {} };
Siege.onMsg({ t: "sg", rd: 5, ends: Date.now() + 1e6, sites: { su: { own: "음악대학", held: 2 } }, best: {}, hist: [], mine: { n: { su: 1 } } });
v = Siege.view(); ok(v.live && v.sites.su.own === "음악대학" && v.tries.su === 1, "live view");
Siege.onMsg({ t: "sgnews", id: "gate", n: "누구", c: "인문대학", s: 1000, ms: 50000 }); ok(Siege.S.news[0].id === "gate" && Siege.view().best.gate.s === 1000, "news stored");
console.log(`siege client: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
