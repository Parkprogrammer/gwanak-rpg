// Build gwanak-rpg/i18n-en.js from tierN.json key lists + en-tierN.tsv translations.
// TSV lines: "id\tEnglish" | "id\t@koreanKey\tEnglish" (replace key) | "+\tkoreanKey\tEnglish" (extra)
const fs = require("fs"), path = require("path");
const dir = __dirname, out = process.argv[2];
const dict = {};
let total = 0, skipped = 0;
function clean(s) { s = s.replace(/^">/, ""); const i = s.search(/<|"\s*(?:placeholder|aria-label|alt|title|autocomplete)=/); if (i >= 0) s = s.slice(0, i); return s.trim(); }
const SLOT = s => s.replace(/\{(b|spot|boss|mvp|name|place|act|title|bld|food|who|item|club|bday|o[^}]{0,1})\}/g, "{s}").replace(/\{(lv|likes|n)\}/g, "{#}");
function put(k, v) {
  if (!k || !v) return;
  k = SLOT(k); v = SLOT(v);
  // attribute pairs inside template fragments
  const ak = [...k.matchAll(/(placeholder|aria-label|alt|title)="([^"]*)"/g)], av = [...v.matchAll(/(placeholder|aria-label|alt|title)="([^"]*)"/g)];
  ak.forEach((m, i) => { if (av[i] && /[가-힣]/.test(m[2])) dict[m[2].trim()] = av[i][2].trim(); });
  const ck = clean(k), cv = clean(v);
  if (ck && /[가-힣]/.test(ck) && cv) { dict[ck] = cv; total++; } else skipped++;
}
for (const f of fs.readdirSync(dir).filter(f => /^en-tier\d+\.tsv$/.test(f)).sort()) {
  const keys = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/^en-/, "").replace(/\.tsv$/, ".json")), "utf8"));
  for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const p = line.split("\t");
    if (p[0] === "+") { put(p[1], p[2]); continue; }
    const id = +p[0]; if (isNaN(id)) continue;
    if (p.length >= 3 && p[1].startsWith("@")) put(p[1].slice(1), p[2]);
    else put(keys[id], p[1]);
  }
}
// generated NPC names: surname + given name
const FAM = "김이박최정강조윤장임한오서신권황안송류홍".split("");
const FAMR = "Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Ryu Hong".split(" ");
const GIV = ["하늘", "도윤", "서연", "지호", "민준", "예린", "유나", "시우", "하린", "준서", "다은", "현우", "소율", "태오", "가온", "나래", "은호", "라온", "보미", "건우", "채아", "지안", "로운", "세빈"];
GIV.forEach(g => { const gr = dict[g]; if (!gr) return; FAM.forEach((s, i) => { dict[s + g] = gr + " " + FAMR[i]; }); });
const body = "/* 영어 사전 (i18n-en.js): i18n.js가 ?lang=en일 때만 읽는다. 키는 화면에 나오는 한국어, 숫자는 {#}, 아무 글자는 {s}.\n   이 파일은 생성물이다. 손으로 고친 뒤에는 키 순서를 바꾸지 않아도 된다. */\nwindow.I18N_EN=" + JSON.stringify(dict, null, 0).replace(/","/g, '",\n"') + ";\nwindow.I18N&&I18N._install&&I18N._install();\n";
fs.writeFileSync(out, body);
console.log("entries:", Object.keys(dict).length, "from tsv:", total, "skipped:", skipped);
