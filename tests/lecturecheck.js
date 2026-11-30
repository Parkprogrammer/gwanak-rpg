// 수업 카드 자료 검사 (Node만): node tests/lecturecheck.js
// lectures.json: 과목마다 강의동 동 번호(campus.json에 있는지), 정규식, 카드 8장 이상, 한국어와 영어 필드, 보기 셋, 정답 번호, 필기 낱말이 제목이나 설명에 있는지, 가운뎃점 금지.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const D = JSON.parse(fs.readFileSync(path.join(ROOT, "lectures.json"), "utf8"));
const C = JSON.parse(fs.readFileSync(path.join(ROOT, "campus.json"), "utf8"));
const dongs = new Set(); for (const b of C.b) { if (b.d) dongs.add(String(b.d)); for (const a of b.al || []) dongs.add(String(a)); }
const err = []; const ids = new Set(); let n = 0;
const DOT = s => /·/.test(String(s).replace(/3·1|4·19|5·18|6·25|8·15|6·15/g, ""));
const str = v => typeof v === "string" && v.trim().length > 0;
for (const c of D.courses) {
  if (ids.has(c.id)) err.push("중복 id " + c.id); ids.add(c.id);
  if (!str(c.n) || !c.en || !str(c.en.n) || !str(c.col) || !str(c.en.col)) err.push(c.id + " 이름/단과대 누락");
  if (!Array.isArray(c.b) || !c.b.length) err.push(c.id + " 건물 없음");
  for (const d of c.b || []) if (!dongs.has(d)) err.push(c.id + " 없는 동 " + d);
  try { new RegExp(c.m); } catch (e) { err.push(c.id + " 정규식 " + e.message); }
  if (!Array.isArray(c.L) || c.L.length < 8 || c.L.length > 15) err.push(c.id + " 카드 수 " + (c.L || []).length);
  for (const l of c.L || []) { n++;
    if (ids.has(l.id)) err.push("중복 카드 id " + l.id); ids.add(l.id);
    for (const f of ["t", "b", "h", "q"]) { if (!str(l[f])) err.push(l.id + " ko " + f); if (!l.en || !str(l.en[f])) err.push(l.id + " en " + f); if (l.en && /[가-힣]/.test(l.en[f] || "")) err.push(l.id + " en에 한글 " + f); }
    if (!Array.isArray(l.o) || l.o.length !== 3 || !l.o.every(str)) err.push(l.id + " 보기");
    if (!l.en || !Array.isArray(l.en.o) || l.en.o.length !== 3 || !l.en.o.every(str)) err.push(l.id + " en 보기");
    if (!Number.isInteger(l.a) || l.a < 0 || l.a > 2) err.push(l.id + " 정답 번호 " + l.a);
    if (!Array.isArray(l.k) || l.k.length < 2 || !l.en || !Array.isArray(l.en.k) || l.en.k.length < 2) err.push(l.id + " 필기 낱말");
    else { for (const w of l.k) if (!(l.t + " " + l.b).includes(w)) err.push(l.id + " 낱말이 본문에 없음 " + w);
      for (const w of l.en.k) if (!(l.en.t + " " + l.en.b).toLowerCase().includes(w.toLowerCase())) err.push(l.id + " en 낱말이 본문에 없음 " + w); }
    if (new Set(l.o).size !== 3) err.push(l.id + " 보기 중복");
    for (const v of [l.t, l.b, l.h, l.q, ...(l.o || [])]) if (DOT(v)) err.push(l.id + " 가운뎃점");
  }
}
console.log(`과목 ${D.courses.length}, 카드 ${n}`);
if (err.length) { console.log(err.slice(0, 40).join("\n")); console.log("실패 " + err.length); process.exit(1); }
console.log("통과");
