// Extract Korean UI strings from the game repo, split into the pieces the DOM will show.
// usage: node extract.js <repoDir> <out.json>
const fs = require("fs"), path = require("path");
const acorn = require("acorn"), walk = require("acorn-walk");
const repo = process.argv[2], out = process.argv[3];
const HANGUL = /[가-힣]/;

function norm(s) {
  return s.replace(/\u0001/g, "{s}").replace(/\{[ndk]\}/g, "{#}").replace(/\d[\d,.]*/g, m => /\d$/.test(m) ? "{#}" : "{#}" + m.slice(m.search(/[^\d,.]*$/)));
}
function decode(s) {
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}
// split a string into display pieces: by HTML tags, newlines and common separators
function pieces(s) {
  const res = [];
  for (let part of s.split(/<[^>]*>|\n/)) {
    part = decode(part).trim();
    if (!part || !HANGUL.test(part)) continue;
    res.push(part);
    // also register sub-pieces split by joiners, so composed text still matches
    const subs = part.split(/\s+, \s+|\s*\|\s*|\s+\/\s+/);
    if (subs.length > 1) for (const p of subs) { const t = p.trim(); if (t && HANGUL.test(t)) res.push(t); }
  }
  return res;
}

const found = new Map(); // key -> {files:Set, count}
function add(str, file) {
  for (const p of pieces(str)) {
    const k = norm(p);
    if (!found.has(k)) found.set(k, { files: new Set(), n: 0 });
    const e = found.get(k); e.files.add(file); e.n++;
  }
}
function fromJS(code, file) {
  let ast;
  try { ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true }); }
  catch (e) { console.error("parse fail", file, e.message); return; }
  walk.full(ast, n => {
    if (n.type === "Literal" && typeof n.value === "string" && HANGUL.test(n.value)) add(n.value, file);
    if (n.type === "TemplateLiteral") {
      // 식이 든 템플릿은 통째로 하나의 틀로: `진도 +${g}% 연속 ${n}일째` -> "진도 +{s}% 연속 {s}일째"
      const q = n.quasis.map(x => x.value.cooked || "");
      if (q.some(x => HANGUL.test(x))) add(n.expressions.length ? q.join("\u0001") : q[0], file);
    }
  });
}
function fromJSON(v, file) {
  if (typeof v === "string") { if (HANGUL.test(v)) add(v, file); }
  else if (Array.isArray(v)) v.forEach(x => fromJSON(x, file));
  else if (v && typeof v === "object") Object.values(v).forEach(x => fromJSON(x, file));
}

const skip = new Set(["three.min.js", "gltf-loader.js"]);
for (const f of fs.readdirSync(repo)) {
  const p = path.join(repo, f);
  if (f.endsWith(".js") && !skip.has(f)) fromJS(fs.readFileSync(p, "utf8"), f);
  if (f === "index.html") {
    const html = fs.readFileSync(p, "utf8");
    const scripts = [...html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)];
    scripts.forEach(m => fromJS(m[1], f));
    let rest = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
    for (const m of rest.matchAll(/(?:title|aria-label|placeholder|content|alt)="([^"]*)"/g)) add(m[1], f);
    add(rest, f);
  }
}
for (const f of fs.readdirSync(path.join(repo, "legends"))) {
  if (f.endsWith(".json")) fromJSON(JSON.parse(fs.readFileSync(path.join(repo, "legends", f), "utf8")), "legends/" + f);
}
const arr = [...found.entries()].map(([k, v]) => ({ k, files: [...v.files], n: v.n }));
fs.writeFileSync(out, JSON.stringify(arr, null, 1));
const byFile = {};
arr.forEach(e => e.files.forEach(f => byFile[f] = (byFile[f] || 0) + 1));
console.log("unique pieces:", arr.length, "chars:", arr.reduce((a, e) => a + e.k.length, 0));
console.log(Object.entries(byFile).sort((a, b) => b[1] - a[1]).map(x => x.join(" ")).join("\n"));
