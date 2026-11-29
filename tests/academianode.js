// 학사 상호작용(academia.js) Node 테스트: 브라우저 없이 엔진과 자료만 본다.
// 사용: node tests/academianode.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const res = []; const ok = (n, c, i = "") => { res.push(!!c); console.log(c ? "PASS" : "FAIL", n, c ? "" : (typeof i === "string" ? i : JSON.stringify(i))); };
const ctx = { console, Math, JSON, Set, Map, Object, Array, String, Number, setTimeout: () => 0 };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "academia.js"), "utf8"), ctx, { filename: "academia.js" });
const AC = ctx.Academia;
const J = JSON.parse(fs.readFileSync(path.join(ROOT, "academia.json"), "utf8"));
AC._setData(J);
// 고정 난수
let seed = 7; AC._rng(() => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; });

/* 1. 자료 */
const roles = new Set(["student", "exchange", "grad", "prof", "staff"]);
const ats = new Set(["lect", "work", "lab", "admin", "study", "eng", "phone"]);
let bad = [];
for (const sc of J.scenes) {
  if (!sc.en || !sc.en.n) bad.push(sc.id + ": en 없음");
  if (!ats.has(sc.at)) bad.push(sc.id + ": at " + sc.at);
  for (const r of sc.roles) if (!roles.has(r)) bad.push(sc.id + ": role " + r);
  if (sc.prompts.length < 5) bad.push(sc.id + ": 프롬프트 5개 미만");
  if (sc.prompts.filter(p => p.pos === "first").length !== 1 || sc.prompts.filter(p => p.pos === "last").length !== 1) bad.push(sc.id + ": first/last");
  for (const p of sc.prompts) {
    if (!p.en) bad.push(sc.id + ": 프롬프트 en");
    if (p.o.length !== 3) bad.push(sc.id + ": 답 3개 아님");
    if (!p.o.some(o => o.v === 2) || (!p.o.some(o => o.v === 2 && !o.need) && !p.o.some(o => o.need))) bad.push(sc.id + ": 준비 없이 고를 좋은 답 없음 " + p.n);
    for (const o of p.o) { if (!o.en) bad.push(sc.id + ": 답 en " + o.n); if (o.need && o.need.prep && !(sc.prep || []).some(x => x.id === o.need.prep)) bad.push(sc.id + ": 없는 준비 " + o.need.prep); }
    if ((p.w || 0) >= sc.foes.length) bad.push(sc.id + ": w 범위");
  }
  if (sc.ends.length !== 3 || sc.ends[2].min !== 0) bad.push(sc.id + ": ends");
}
ok("장면 자료 형식 (17개 이상, 역할, 장소, 답 3개, 영어)", J.scenes.length >= 17 && !bad.length, bad.slice(0, 8));
const txt = fs.readFileSync(path.join(ROOT, "academia.json"), "utf8") + fs.readFileSync(path.join(ROOT, "academia.js"), "utf8");
ok("가운뎃점 없음", !txt.includes("·"));
const all = AC.scenes();
const byRole = r => all.filter(s => s.roles.includes(r)).map(s => s.id);
ok("역할별 장면: 새내기 9+, 대학원생 6+, 교수 6+, 교직원 1+", byRole("student").length >= 9 && byRole("grad").length >= 6 && byRole("prof").length >= 6 && byRole("staff").length >= 1, { s: byRole("student"), g: byRole("grad"), p: byRole("prof"), st: byRole("staff") });

/* 2. 학사 일정 */
ok("성적 발표 주: 기말 주 금요일 열림, 화요일 닫힘", AC.gradeOk({ sem: "exam2", wd: 4 }) && !AC.gradeOk({ sem: "exam2", wd: 1 }) && AC.gradeOk({ sem: "vac", wd: 0 }) && !AC.gradeOk({ sem: "open", wd: 5 }));
ok("시간 조건: 평일 13~18시", AC.whenOk({ wd: [0, 4], h: [13, 18] }, { sem: "open", wd: 2, h: 14 }) && !AC.whenOk({ wd: [0, 4], h: [13, 18] }, { sem: "open", wd: 5, h: 14 }) && !AC.whenOk({ wd: [0, 4], h: [13, 18] }, { sem: "open", wd: 2, h: 18 }));

/* 3. talk */
const run = (st, pick, maxSteps = 4000) => { for (let k = 0; k < maxSteps && !st.over; k++) { if (st.fbT <= 0 && pick) pick(st); AC.step(st, 0.05); } return st; };
const best = st => { const i = st.opts.findIndex(o => o.v === 2 && !o.locked); AC.choose(st, i); };
const worst = st => { let i = -1; st.opts.forEach((o, k) => { if (!o.locked && (i < 0 || o.v < st.opts[i].v)) i = k; }); AC.choose(st, i); };
let tb = [], tw = [];
for (const sc of J.scenes) {
  const sb = run(AC.mkTalk(AC.scenes().find(s => s.id === sc.id), { prep: (sc.prep || []).map(p => p.id) }), best);
  if (!(sb.over && sb.result.k === 0)) tb.push(sc.id + ":" + (sb.result && sb.result.pct));
  const sw = run(AC.mkTalk(AC.scenes().find(s => s.id === sc.id), {}), worst);
  if (!(sw.over && sw.result.k === 2)) tw.push(sc.id + ":" + (sw.result && sw.result.pct));
}
ok("대화: 좋은 답만 빨리 고르면 모든 장면 최고 결과", !tb.length, tb);
ok("대화: 무례한 답만 고르면 가장 낮은 결과", !tw.length, tw);
{ const sc = AC.scenes().find(s => s.id === "claim"); const st = AC.mkTalk(sc, {}); const lockedAny = sc.prompts.some(p => p.o.some(o => o.need)); run(st, best);
  const st2 = AC.mkTalk(sc, { prep: ["exam", "rubric", "attend"] }); ok("이의 신청: 준비 없으면 잠긴 답이 있다", lockedAny && st2.opts.every(o => !o.locked)); }
{ const st = run(AC.mkTalk(AC.scenes().find(s => s.id === "office"), {}), null); ok("대화: 아무것도 안 고르면 시간 초과로 끝난다", st.over && st.result.k === 2 && st.log.every(x => x === "t"), st.log); }

/* 4. defense */
const defBest = st => { const q = st.q[st.i]; let i = st.hand.findIndex(c => c.t === q.t); if (i < 0) i = st.hand.findIndex(c => c.t === "any"); if (i < 0) i = st.hand.findIndex(c => c.t !== "bad"); AC.choose(st, i); };
const defMiss = st => { const q = st.q[st.i]; let i = st.hand.findIndex(c => c.t !== q.t && c.t !== "any" && c.t !== "bad"); if (i < 0) i = st.hand.findIndex(c => c.t === "bad"); if (i < 0) i = 0; AC.choose(st, i); };
let passN = 0, redoN = 0, condOrPass = 0;
for (let k = 0; k < 20; k++) {
  const a = run(AC.mkDefense({ study: 3, paper: 80, talk: 2, prep: ["expect", "rehearse", "peer", "reread"] }), defBest); if (a.result.v === "pass") passN++;
  const b = run(AC.mkDefense({ study: 0, paper: 10 }), defMiss); if (b.result.v === "redo") redoN++;
  const c = run(AC.mkDefense({ study: 1, paper: 40, prep: ["expect"] }), defBest); if (c.result.v !== "redo") condOrPass++;
}
ok("디펜스: 준비하고 맞는 카드를 빨리 내면 거의 통과", passN >= 17, passN);
ok("디펜스: 엇나간 카드만 내면 재심사", redoN >= 18, redoN);
ok("디펜스: 준비 조금, 맞는 카드면 조건부 이상", condOrPass >= 15, condOrPass);
{ const st = AC.mkDefense({ phd: true }); ok("박사 디펜스는 심사위원 5명, 석사 3명, 재심 3명", st.js.length === 5 && AC.mkDefense({}).js.length === 3 && AC.mkDefense({ phd: true, retake: true }).js.length === 3);
  ok("마지막 질문은 위원장의 '그래서 기여가 뭔가요?'", st.q[st.q.length - 1].final && st.q[st.q.length - 1].t === "contrib" && /기여가 뭔가요/.test(st.q[st.q.length - 1].txt.n));
  ok("질문 종류 다섯 가지가 섞여 나온다", new Set(Array.from({ length: 6 }, () => AC.mkDefense({ phd: true }).q.map(x => x.t)).flat()).size === 5); }
{ const st = run(AC.mkDefense({}), null); ok("디펜스: 답하지 않으면 확신이 바닥나 재심사", st.over && st.result.v === "redo" && st.conf <= 0, { v: st.result.v, conf: st.conf }); }
{ const st = AC.mkDefense({ dejawa: 1 }); st.conf = 40; const u = AC.useDejawa(st); ok("데자와 한 모금: 확신 +25, 한 번만", u && st.conf === 65 && !AC.useDejawa(st)); }
{ const st = AC.mkDefense({ prep: ["expect", "peer"] }); ok("준비: 백업 슬라이드와 동료 메모 카드가 생긴다", st.spec.c_backup === 2 && st.spec.c_peer === 2 && st.confMax === 105); }

/* 5. judge */
let jb = 0, jw = 0;
for (let k = 0; k < 10; k++) {
  const st = run(AC.mkJudge({ quality: ["strong", "ok", "shaky"][k % 3] }), s => { if (s.stage === "ask") AC.choose(s, s.opts.findIndex(o => o.k === "grow")); else AC.choose(s, s.opts.findIndex(o => o.k === s.quality)); });
  if (st.result.k === 0) jb++;
  const sw = run(AC.mkJudge({ quality: "strong" }), s => { if (s.stage === "ask") AC.choose(s, s.opts.findIndex(o => o.k === "harsh")); else AC.choose(s, s.opts.findIndex(o => o.k === "shaky")); });
  if (sw.result.k === 2) jw++;
}
ok("심사위원: 키우는 질문 + 공정한 결과면 최고", jb === 10, jb);
ok("심사위원: 날 선 질문 + 엇나간 결과면 아쉬운 심사", jw === 10, jw);

/* 6. race */
{ let wins = 0; for (let k = 0; k < 10; k++) { const st = AC.mkRace({ names: ["미적분학 1", "물리학 1", "일반화학"] });
    for (let n = 0; n < 2000 && !st.over; n++) { const i = st.tiles.findIndex(x => x.wish && x.open > 0 && !x.got); if (i >= 0 && st.lag <= 0) AC.choose(st, i); AC.step(st, 0.05); }
    if (st.result.best) wins++; }
  ok("수강신청 정정: 원하는 과목이 열릴 때마다 누르면 셋 다 담는다", wins >= 9, wins); }
{ const st = AC.mkRace({}); for (let n = 0; n < 1000 && !st.over; n++) AC.step(st, 0.05); ok("수강신청 정정: 가만히 있으면 30초 뒤 실패", st.over && st.result.k === 2 && st.tiles.length === 12 && st.tiles.filter(x => x.wish).length === 3); }


/* 8. 화면 흐름 (가짜 DOM으로 시작, 준비, 판, 결과까지 오류 없이 도는지) */
{
  const mkEl = tag => { const el = { tag, children: [], style: {}, dataset: {}, classList: { _s: new Set(), add(c) { this._s.add(c); }, toggle(c, v) { v ? this._s.add(c) : this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    _html: "", set innerHTML(h) { this._html = h; this._btns = null; const fc = mkEl("div"); fc.parentEl = this; this.firstChild = fc; }, get innerHTML() { return this._html; },
    appendChild(c) { this.children.push(c); c.parentEl = this; return c; }, remove() { this.removed = true; },
    querySelectorAll(sel) { const m = sel.match(/data-ac(?:="([^"]+)")?/); if (!m) return []; if (!this._btns) { this._btns = []; for (const t of this._html.matchAll(/<button([^>]*)>/g)) { const a = t[1]; const ac = (a.match(/data-ac="([^"]+)"/) || [])[1]; if (!ac) continue; const b = mkEl("button"); b.dataset.ac = ac; const i = a.match(/data-i="([^"]+)"/); if (i) b.dataset.i = i[1]; const id = a.match(/data-id="([^"]+)"/); if (id) b.dataset.id = id[1]; const v = a.match(/data-v="([^"]+)"/); if (v) b.dataset.v = v[1]; b.disabled = /disabled/.test(a); b.click = () => b.onclick && b.onclick({ stopPropagation() {} }); this._btns.push(b); } }
      return this._btns.filter(b => !m[1] || b.dataset.ac === m[1]); },
    querySelector(sel) { return sel === "#acTm i" ? { style: {} } : null; } }; return el; };
  const body = mkEl("body"), head = mkEl("head"); let rafs = [], acts = [], toasts = [], now = 0;
  const store = {};
  const u = { console, Math, JSON, Set, Map, Object, Array, String, Number, Promise, setTimeout: () => 0, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    performance: { now: () => now }, requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, cancelAnimationFrame: () => {},
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, addEventListener() {}, removeEventListener() {}, dispatchEvent(e) { u.lastEv = e; },
    document: { createElement: mkEl, getElementById: id => (id === "acCss" ? null : null), head, body } };
  u.window = u; u.globalThis = u;
  const lab = { name: "302동", dong: "302", k: "lab" }, lect = { name: "83동", dong: "83", k: "lecture" }, admin = { name: "행정관", dong: "60" };
  const P = { gpa: 3.0, pay: 0, rep: 0, st: 80, tt: [{ name: "미적분학 1" }, { name: "물리학 1" }, { name: "일반화학" }] };
  let day = 30, wd = 4, hr = 14;
  u.__g = { P, LECTS: [lect], LABS: [lab], ADMIN: admin, LIB: { name: "중앙도서관", dong: "62" }, SU: { name: "학생회관", dong: "63" }, speed: 1, setSpeed() {}, skipMinutes() {}, wday: () => wd, hourOf: () => hr, dayIdx: () => day,
    cardOpen(t, s, h) { acts = []; u.lastCard = { t, s, h }; }, act(l, f) { acts.push([l, f]); }, closeCard() {}, toast(t) { toasts.push(t); } };
  const R = { started: true, role: "grad", s: { paper: 60, mental: 50 }, cnt: {}, lab };
  u.__rpg = R; u.RPG = { _: { xp() {}, st() {}, mental(n) { R.s.mental += n; }, stat(k, n) { R.s[k] = (R.s[k] || 0) + n; } } };
  const titles = [];
  u.RPGX = { bcard: null, _story: { giveTitle: t => titles.push(t) }, _: { W: { bag: ["dejawa"] } } };
  u.RPGLife = { semNow: () => ({ id: u._sem || "exam2" }) };
  const scores = []; u.Scores = { report: (k, v, o) => scores.push([k, v, o.better]) };
  u.Items = { give: () => 1, name: id => id };
  u.Legends = { S: { flags: {} } };
  vm.createContext(u);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "academia.js"), "utf8"), u, { filename: "academia.js" });
  const AU = u.Academia; AU._setData(J); let sd = 11; AU._rng(() => { sd = (sd * 1103515245 + 12345) % 2147483648; return sd / 2147483648; });
  const pump = (sec, pick) => { for (let k = 0; k < sec * 20; k++) { now += 50; const fs_ = rafs; rafs = []; for (const f of fs_) f(); const ov = AU._ov(); if (pick && ov && ov.mode === "play" && ov.st && ov.st.fbT <= 0 && !ov.st.over) { pick(ov.st); } if (!ov || ov.mode === "result") break; } };
  const btn = ac => (AU._ov().box.querySelectorAll(`[data-ac="${ac}"]`) || [])[0];
  let err = null;
  try {
    // 건물 카드 버튼
    const wrapped = u.RPGX.bcard; acts = []; wrapped(lab); const ab = acts.find(a => /학사 일/.test(a[0]));
    ok("화면: 연구동 카드에 🎓 학사 일 버튼", !!ab, acts.map(a => a[0]));
    ab[1](); ok("화면: 고르는 카드에 디펜스", acts.some(a => /디펜스/.test(a[0])), acts.map(a => a[0]));
    // 디펜스: 준비 2개, 시작, 데자와, 끝까지
    AU.open("defense", lab); const ov = AU._ov(); ok("화면: 디펜스 시작 화면", ov && ov.mode === "intro" && /진짜 심사 기간/.test(ov.box.innerHTML));
    btn("prep").click(); const pb = ov.box.querySelectorAll('[data-ac="prep"]'); pb[1].click();
    ok("화면: 준비 두 가지", ov.prep.size === 2, [...ov.prep]);
    btn("go").click(); ok("화면: 판 시작, 카드 4장", ov.mode === "play" && ov.box.querySelectorAll('[data-ac="c"]').length === 4);
    const dj = btn("dj"); if (dj) dj.click(); ok("화면: 데자와 버튼이 가방에서 하나 쓴다", ov.st.usedDejawa === 1 && u.RPGX._.W.bag.length === 0);
    pump(400, st => { const q = st.q[st.i]; let i = st.hand.findIndex(c => c.t === q.t || c.t === "any"); if (i < 0) i = st.hand.findIndex(c => c.t !== "bad"); const b = ov.box.querySelectorAll('[data-ac="c"]')[i]; b.click(); });
    ok("화면: 디펜스 결과 화면, 기록 보고", ov.mode === "result" && scores.some(s => s[0] === "defense_best"), { mode: ov.mode, scores });
    ok("화면: 석사 통과면 칭호, 전설 깃발", AU.D.def.ms === 1 && titles.includes("석사 학위 취득") && u.Legends.S.flags.acad_defense === true, { v: ov.st.result, titles });
    btn("x").click(); ok("화면: 닫기", !AU._ov());
    // 같은 날 다시 열면 모의 디펜스
    AU.open("defense", lab); ok("화면: 같은 날 다시 열면 모의 디펜스, 박사 고르기", /모의 디펜스/.test(AU._ov().box.innerHTML) && AU._ov().opt.practice && /박사 디펜스/.test(AU._ov().box.innerHTML)); AU._close();
    // 이의 신청(새내기, 성적 발표 주 금요일 강의동)
    R.role = "student"; u._sem = "exam2"; day = 31;
    AU.open("claim", lect); const o2 = AU._ov(); btn("prep").click(); btn("go").click();
    pump(200, st => { const i = st.opts.findIndex(o => o.v === 2 && !o.locked); o2.box.querySelectorAll('[data-ac="c"]')[i >= 0 ? i : st.opts.findIndex(o => !o.locked)].click(); });
    ok("화면: 이의 신청 끝까지, claim_best 보고, 학점 변화", o2.mode === "result" && scores.some(s => s[0] === "claim_best") && P.gpa >= 3.0, { mode: o2.mode, gpa: P.gpa });
    AU._close();
    // 시간이 안 맞으면 열리지 않는다
    wd = 1; ok("화면: 성적 발표 주가 아니면 이의 신청이 안 열린다", AU.open("claim", lect) === false && toasts.length > 0);
    // 수강신청 정정(휴대폰, 개강 주간)
    u._sem = "open"; wd = 2; AU.hub(); ok("화면: 학사 수첩에 수강신청 정정 버튼", acts.some(a => /수강신청/.test(a[0])), acts.map(a => a[0]));
    acts.find(a => /수강신청/.test(a[0]))[1](); btn("go").click(); const o3 = AU._ov();
    pump(60, st => { const i = st.tiles.findIndex(x => x.wish && x.open > 0 && !x.got); if (i >= 0 && st.lag <= 0) o3.box.querySelectorAll('[data-ac="c"]')[i].click(); });
    ok("화면: 정정 레이스 결과", o3.mode === "result" && scores.some(s => s[0] === "enroll_best"), { mode: o3.mode, got: o3.st && o3.st.got });
    AU._close();
    // 교수 심사위원, 교직원 창구
    R.role = "prof"; u._sem = "vac"; wd = 2; hr = 10; AU.open("judge", lab); btn("go").click(); const o4 = AU._ov();
    pump(200, st => { const i = st.stage === "ask" ? st.opts.findIndex(o => o.k === "grow") : st.opts.findIndex(o => o.k === st.quality); o4.box.querySelectorAll('[data-ac="c"]')[i].click(); });
    ok("화면: 심사위원 결과, judge_best", o4.mode === "result" && scores.some(s => s[0] === "judge_best") && titles.includes("학생을 키우는 심사위원"), { mode: o4.mode });
    AU._close();
    R.role = "staff"; AU.open("counter", admin); btn("go").click(); const o5 = AU._ov();
    pump(200, st => { const i = st.opts.findIndex(o => o.v === 2); o5.box.querySelectorAll('[data-ac="c"]')[i].click(); });
    ok("화면: 민원 창구 결과", o5.mode === "result" && titles.includes("행정관의 미소"), { mode: o5.mode }); AU._close();
  } catch (e) { err = e; }
  ok("화면 흐름 예외 없음", !err, err && String(err.stack).slice(0, 600));
}

/* 7. 진로 전직 고리 */
ok("진로 전직 고리: 처음엔 닫힘", !AC.careerPass("prof") && !AC.careerPass("grad"));
const peak = fs.readFileSync(path.join(ROOT, "rpg-peak.js"), "utf8");
ok("rpg-peak careerOk가 Academia.careerPass를 본다", /Academia\.careerPass\(c\.to\)/.test(peak));
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
ok("index.html에 academia.js", /<script src="academia\.js"><\/script>/.test(html));
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "legends/index.json"), "utf8"));
ok("전설 팩 p25-academia.json 연결", idx.packs.includes("p25-academia.json") && fs.existsSync(path.join(ROOT, "legends/p25-academia.json")));

console.log(res.filter(Boolean).length + "/" + res.length + " 통과");
process.exit(res.every(Boolean) ? 0 : 1);
