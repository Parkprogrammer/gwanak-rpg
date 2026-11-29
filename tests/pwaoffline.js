// PWA 오프라인 브라우저 점검(가끔 손으로): 배포와 같은 스탬프 사본(app/www)을 localhost로 서빙하고
// 서비스 워커 등록 → 미리 받기 → 오프라인으로 바꿔 다시 불러오기가 되는지 본다.
//   (cd app && node scripts/build-www.mjs) && flock /tmp/pw.lock node tests/pwaoffline.js [출력폴더]
// http://game.local 은 보안 출처가 아니라 서비스 워커가 안 붙으므로 run.js 대신 진짜 localhost 서버를 쓴다.
const path = require("path"), fs = require("fs"), http = require("http"), pw = require("playwright");
const ROOT = path.resolve(__dirname, "..", "app", "www"), OUT = process.argv[2] || "/tmp/pwa";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".glb": "model/gltf-binary" };
if (!fs.existsSync(path.join(ROOT, "index.html"))) { console.log("app/www 가 없어요: (cd app && node scripts/build-www.mjs) 먼저"); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
const exe = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => fs.existsSync(p));
(async () => {
  await new Promise(r => srv.listen(8899, "127.0.0.1", r));
  const b = await pw.chromium.launch(exe ? { executablePath: exe, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] } : {});
  const ctx = await b.newContext({ viewport: { width: 900, height: 600 } });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|workers\.dev/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e)));
  const U = "http://localhost:8899/index.html?server=off&sw=1";
  await p.goto(U, { waitUntil: "load", timeout: 120000 });
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 90000 });
  const c1 = await p.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return o; });
  console.log("caches online:", JSON.stringify(c1));
  await ctx.setOffline(true);
  await p.reload({ waitUntil: "load", timeout: 120000 });
  const ok = await p.waitForFunction(() => !!window.__g, null, { timeout: 90000 }).then(() => true, () => false);
  const info = await p.evaluate(() => ({ title: document.title, g: !!window.__g, ctrl: !!navigator.serviceWorker.controller, manifest: !!document.querySelector('link[rel=manifest]') }));
  await p.screenshot({ path: path.join(OUT, "offline.png") });
  console.log("offline reload:", JSON.stringify(info), "boot", ok, "errors", errs.slice(0, 5));
  await b.close(); srv.close();
  process.exit(ok && info.ctrl ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
