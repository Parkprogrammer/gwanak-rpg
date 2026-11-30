// 수업 '더 알아보기' 링크 자료 검사 (Node만, 네트워크 없음): node tests/lecturelinkscheck.js
// lecture-links.json: 과목마다 링크 3개 이상(6개 이하), 모두 https, 제목 한국어와 영어, 출처(S)에 이름 둘, 언어 ko/en, 제목 확인 낱말 m, 카드 id가 lectures.json에 있는지, 확인 날짜, 가운뎃점 금지.
// 실제로 열리는지는 node tools/checklinks.js (네트워크, 가끔 돌린다).
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const K = JSON.parse(fs.readFileSync(path.join(ROOT, "lecture-links.json"), "utf8"));
const L = JSON.parse(fs.readFileSync(path.join(ROOT, "lectures.json"), "utf8"));
const err = [], str = v => typeof v === "string" && v.trim().length > 0;
const DOT = s => /·/.test(String(s).replace(/3·1|4·19|5·18|6·25|8·15|6·15/g, ""));
const cards = new Set(L.courses.flatMap(c => c.L.map(l => l.id)));
if (!/^\d{4}-\d{2}-\d{2}$/.test(K.checked || "")) err.push("checked 날짜 없음");
function one(where, o) {
  if (!/^https:\/\/[^\s"<>]+$/.test(o.u || "")) err.push(where + " https 아님 " + o.u);
  if (!str(o.t) || !str(o.en) || /[가-힣]/.test(o.en)) err.push(where + " 제목 " + o.u);
  if (!K.S[o.s] || K.S[o.s].length !== 2 || !K.S[o.s].every(str) || /[가-힣]/.test(K.S[o.s][1])) err.push(where + " 출처 " + o.s);
  if (o.l !== "ko" && o.l !== "en") err.push(where + " 언어 " + o.l);
  if (!str(o.m)) err.push(where + " 제목 확인 낱말 m 없음");
  else try { new RegExp(o.m, "i"); } catch (e) { err.push(where + " m 정규식 " + e.message); }
  if (DOT(o.t) || DOT(o.en)) err.push(where + " 가운뎃점");
}
let n = 0;
for (const c of L.courses) {
  const a = K.courses[c.id] || [];
  if (a.length < 3 || a.length > 6) err.push(c.id + " 링크 수 " + a.length);
  if (new Set(a.map(o => o.u)).size !== a.length) err.push(c.id + " 같은 링크 두 번");
  a.forEach((o, i) => { one(c.id + "[" + i + "]", o); n++; });
}
for (const k of Object.keys(K.courses)) if (!L.courses.some(c => c.id === k)) err.push("없는 과목 " + k);
for (const [id, o] of Object.entries(K.cards || {})) { if (!cards.has(id)) err.push("없는 카드 " + id); one(id, o); n++; }
console.log(`과목 ${Object.keys(K.courses).length}, 과목 링크 ${n - Object.keys(K.cards || {}).length}, 카드 링크 ${Object.keys(K.cards || {}).length}, 확인 ${K.checked}`);
if (err.length) { console.log(err.slice(0, 40).join("\n")); console.log("실패 " + err.length); process.exit(1); }
console.log("통과");
