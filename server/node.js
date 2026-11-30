/* 로컬, VPS용 실행: node node.js  (PORT=8787, DATA=./data.json, STATIC=.., ADMIN_KEY=운영 키)
   ws 패키지 필요: npm i ws */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { WebSocketServer } from "ws";
import { World } from "./world.js";
import { ADMIN_HTML } from "./admin.js";

const PORT = +(process.env.PORT || 8787);
const DATA = process.env.DATA || "./data.json";
const STATIC = process.env.STATIC ? path.resolve(process.env.STATIC) : "";

// 변경을 2초간 모아 기존 JSON 형식으로 저장한다. 디스크 I/O 중에도 위치 메시지를 처리한다.
let db = {}; try { db = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch (e) {}
let dirty = false, timer = null, writing = null, stopping = false;
function markDirty() {
  dirty = true;
  if (!timer && !writing && !stopping) timer = setTimeout(flush, 2000);
}
function flush() {
  timer = null;
  dirty = false;
  writing = (async () => {
    try {
      await fs.promises.writeFile(DATA + ".tmp", JSON.stringify(db));
      await fs.promises.rename(DATA + ".tmp", DATA);
    } catch (e) { dirty = true; console.warn("save failed", e.message); }
  })().finally(() => {
    writing = null;
    if (dirty) markDirty();
  });
}
async function shutdown() {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  // 이전 스냅샷의 rename이 끝나야 종료 직전의 최신 상태를 덮어쓸 수 있다.
  await writing;
  if (dirty) {
    try { fs.writeFileSync(DATA + ".tmp", JSON.stringify(db)); fs.renameSync(DATA + ".tmp", DATA); }
    catch (e) { console.warn("save failed on shutdown", e.message); process.exit(1); }
  }
  process.exit(0);
}
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, shutdown);
const store = {
  async get(k) { return db[k]; },
  async put(k, v) { db[k] = v; markDirty(); },
  async list(p) { return Object.entries(db).filter(([k, v]) => k.startsWith(p) && v != null); },
  async del(k) { delete db[k]; markDirty(); },
};
const world = new World(store, { log: console.log, adminKey: process.env.ADMIN_KEY || "", presidentKey: process.env.PRESIDENT_KEY || "" });
setInterval(() => { try { world.tick(); } catch (e) { console.warn(e); } }, 5000);

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".md": "text/plain; charset=utf-8" };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/health") { res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" }); return res.end(JSON.stringify({ ok: true, v: 4, pstat: world.pstat, usage: world.usagePub(), online: world.onlineCount(), total: world.chars.size, channels: world.channels().length })); }
  if (u.pathname === "/channels") { res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" }); return res.end(JSON.stringify({ ok: true, channels: world.channels() })); }
  const J = (status, o) => { res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*" }); res.end(JSON.stringify(o)); };
  if (u.pathname === "/suggest") {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" }); return res.end(); }
    if (req.method !== "POST") return J(405, { ok: false, msg: "POST" });
    let b = ""; req.on("data", d => { b += d; if (b.length > 4000) req.destroy(); });
    req.on("end", async () => { let body = {}; try { body = JSON.parse(b); } catch (e) {} const r = await world.suggest(req.socket.remoteAddress || "?", body); J(r.status, r.body); });
    return;
  }
  if (u.pathname === "/rate") {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" }); return res.end(); }
    if (req.method !== "POST") return J(405, { ok: false, msg: "POST" });
    let b = ""; req.on("data", d => { b += d; if (b.length > 500) req.destroy(); });
    req.on("end", async () => { let body = {}; try { body = JSON.parse(b); } catch (e) {} const r = await world.vote(req.socket.remoteAddress || "?", body); J(r.status, r.body); });
    return;
  }
  if (u.pathname === "/rates") { world.rates().then(r => J(200, r)); return; }
  if (u.pathname === "/suggestions") { world.suggestions(u.searchParams.get("since"), u.searchParams.get("n") || 500).then(r => J(200, r)); return; }
  if (u.pathname === "/admin") {
    if (req.method === "GET") { res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); return res.end(ADMIN_HTML); }
    let b = ""; req.on("data", d => { b += d; if (b.length > 1e5) req.destroy(); });
    req.on("end", async () => { let body = {}; try { body = JSON.parse(b); } catch (e) {} const r = await world.admin(req.headers["x-admin-key"], body); res.writeHead(r.status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(r.body)); });
    return;
  }
  if (!STATIC) { res.writeHead(404); return res.end(); }
  let f = path.join(STATIC, decodeURIComponent(u.pathname)); if (f !== STATIC && !f.startsWith(STATIC + path.sep)) { res.writeHead(403); return res.end(); }
  if (f.endsWith(path.sep) || f === STATIC) f = path.join(f, "index.html");
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(b); });
});
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 128 * 1024 });
wss.on("connection", ws => {
  const conn = { send: s => { if (ws.readyState === 1) ws.send(s); }, close: code => { try { ws.close(code || 1000); } catch (e) {} } };
  ws.alive = true; ws.on("pong", () => { ws.alive = true; });
  if (!world.open(conn)) return;
  ws.on("message", (d, bin) => {
    if (bin) return; const s = d.toString();
    if (s === "ping") return conn.send("pong");          // Cloudflare에서는 자동 응답이 맡는 부분(worker.js)
    world.message(conn, s).catch(e => console.warn(e));
  });
  ws.on("close", () => world.close(conn).catch(e => console.warn(e)));
  ws.on("error", () => {});
});
setInterval(() => world.maintain().catch(e => console.warn(e)), 600e3);
// 끊긴 연결 정리(30초마다 확인)
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) {} } }, 30000);
world.init().then(() => server.listen(PORT, () => console.log(`gwanak world on :${server.address().port} (ws /ws)`)));
