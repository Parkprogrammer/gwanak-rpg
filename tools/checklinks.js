#!/usr/bin/env node
// 수업 '더 알아보기' 링크 다시 확인 (tools/checklinks.js)
// 사용:
//   node tools/checklinks.js                 lecture-links.json 의 모든 링크를 받아 보고(GET, 리다이렉트 따라감, 20초 제한)
//                                            상태가 200이 아니거나 페이지 제목이 기대 낱말(m)과 안 맞는 것만 출력. 하나라도 있으면 exit 1
//   node tools/checklinks.js --head          제목은 안 보고 HEAD 로 빠르게 상태만(HEAD 를 막는 곳은 GET 으로 한 번 더)
//   node tools/checklinks.js --all           통과한 것도 제목과 함께 모두 출력
//   node tools/checklinks.js --file x.json   다른 파일(같은 꼴)을 검사
// 바깥 요청은 curl 로 한다(프록시 설정을 그대로 따름). 동시에 8개, 실패한 것은 하나씩 3초 쉬고 한 번 더.
// 한국 공공기관 사이트 일부(law.go.kr, easylaw 등)는 이 환경에서 접속이 막혀 처음부터 넣지 않았다(검증할 수 없는 링크는 안 넣는다).
// 깨진 링크가 나오면: 같은 출처에서 새 주소를 찾아(WebSearch) 바꾸고, 못 찾으면 그 항목을 지운다. 과목마다 3개 이상은 남겨야 한다(tests/lecturelinkscheck.js).
"use strict";
const fs = require("fs"), path = require("path"), { execFile } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2), flag = n => args.includes("--" + n), opt = n => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : null; };
const FILE = opt("file") || path.join(ROOT, "lecture-links.json");
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

function decode(s) {
  return String(s || "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ").trim();
}
function titleOf(html) {
  const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html), o = /<meta[^>]+property=["']og:title["'][^>]*content=["']([^"']*)["']/i.exec(html) || /<meta[^>]+content=["']([^"']*)["'][^>]*property=["']og:title["']/i.exec(html);
  const h = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  return [t && decode(t[1]), o && decode(o[1]), h && decode(h[1].replace(/<[^>]+>/g, " "))].filter(Boolean).join(" | ").slice(0, 240);
}
function curl(u, head) {
  return new Promise(res => {
    const a = ["-sL", "-m", "20", "--compressed", "-A", UA, "-H", "Accept-Language: ko,en;q=0.8", "-w", "\n@@%{http_code} %{url_effective}"];
    if (head) a.push("-I", "-o", "/dev/null"); else a.push("-o", "-");
    a.push(u);
    execFile("curl", a, { maxBuffer: 32 << 20, encoding: "latin1" }, (err, out) => {
      out = String(out || ""); const i = out.lastIndexOf("\n@@"); const tail = i >= 0 ? out.slice(i + 3) : "000 " + u;
      const [code, eff] = tail.split(" ");
      res({ code: +code || 0, eff, html: Buffer.from(i >= 0 ? out.slice(0, i) : out, "latin1").toString("utf8") });
    });
  });
}
async function check(it) {
  if (!/^https:\/\//.test(it.u)) return Object.assign(it, { ok: false, why: "https 아님" });
  let r = await curl(it.u, flag("head"));
  if (flag("head") && r.code !== 200) r = await curl(it.u, false);
  const title = r.html ? titleOf(r.html) : "";
  let ok = r.code === 200, why = ok ? "" : "상태 " + r.code;
  if (ok && !flag("head") && it.m && !new RegExp(it.m, "i").test(title)) { ok = false; why = "제목 불일치(" + it.m + ")"; }
  return Object.assign(it, { ok, why, code: r.code, eff: r.eff, title });
}
function collect(D) {
  const out = [];
  for (const [cid, arr] of Object.entries(D.courses || {})) for (const l of arr) out.push({ where: cid, u: l.u, m: l.m });
  for (const [lid, l] of Object.entries(D.cards || {})) out.push({ where: lid, u: l.u, m: l.m });
  return out;
}
async function main() {
  const D = JSON.parse(fs.readFileSync(FILE, "utf8"));
  const items = collect(D); let i = 0; const done = [];
  async function worker() { while (i < items.length) { const it = items[i++]; done.push(await check(it)); } }
  await Promise.all(Array.from({ length: 8 }, worker));
  // 연결 끊김, 봇 확인(403, 429), 일시 장애(5xx)는 동시 요청 탓일 수 있어 하나씩 3초 쉬고 한 번 더
  for (const x of done) if (!x.ok && (x.code === 0 || x.code === 403 || x.code === 429 || x.code >= 500)) { await new Promise(r => setTimeout(r, 3000)); Object.assign(x, await check({ where: x.where, u: x.u, m: x.m })); }
  const bad = done.filter(x => !x.ok);
  for (const x of flag("all") ? done : bad) console.log(`${x.ok ? "OK  " : "BAD "} ${x.where}\t${x.u}\t${x.why || x.code}\t${x.title}`);
  console.log(`링크 ${done.length}, 깨짐 ${bad.length} (확인 ${new Date().toISOString().slice(0, 10)}, 자료 기준일 ${D.checked || "?"})`);
  process.exit(bad.length ? 1 : 0);
}
if (require.main === module) main();
module.exports = { titleOf, decode, curl, check };
