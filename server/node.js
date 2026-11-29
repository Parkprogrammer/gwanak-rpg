/* 로컬·VPS용 실행: node node.js  (PORT=8787, DATA=./data.json, STATIC=.., ADMIN_KEY=운영 키)
   ws 패키지 필요: npm i ws */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { WebSocketServer } from "ws";
import { World } from "./world.js";
import { ADMIN_HTML } from "./admin.js";

const PORT = +(process.env.PORT || 8787);
const DATA = process.env.DATA || "./data.json";
const STATIC = process.env.STATIC || "";

// 아주 단순한 파일 저장소 (2초마다 모아 쓰기)
let db = {}; try { db = JSON.parse(fs.readFileSync(DATA, "utf8")); } catch (e) {}
let dirty = false;
setInterval(() => { if (dirty) { dirty = false; fs.writeFile(DATA + ".tmp", JSON.stringify(db), e => { if (!e) fs.rename(DATA + ".tmp", DATA, () => {}); }); } }, 2000);
const store = {
  async get(k) { return db[k]; },
  async put(k, v) { db[k] = v; dirty = true; },
  async list(p) { return Object.entries(db).filter(([k, v]) => k.startsWith(p) && v != null); },
  async del(k) { delete db[k]; dirty = true; },
};
const world = new World(store, { log: console.log, adminKey: process.env.ADMIN_KEY || "", presidentKey: process.env.PRESIDENT_KEY || "" });
setInterval(() => world.tick(), 5000);

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".md": "text/plain; charset=utf-8" };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/health") { res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" }); return res.end(JSON.stringify({ ok: true, online: world.onlineCount(), total: world.chars.size, channels: world.channels().length })); }
  if (u.pathname === "/channels") { res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" }); return res.end(JSON.stringify({ ok: true, channels: world.channels() })); }
  if (u.pathname === "/admin") {
    if (req.method === "GET") { res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); return res.end(ADMIN_HTML); }
    let b = ""; req.on("data", d => { b += d; if (b.length > 1e5) req.destroy(); });
    req.on("end", async () => { let body = {}; try { body = JSON.parse(b); } catch (e) {} const r = await world.admin(req.headers["x-admin-key"], body); res.writeHead(r.status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(r.body)); });
    return;
  }
  if (!STATIC) { res.writeHead(404); return res.end(); }
  let f = path.join(STATIC, decodeURIComponent(u.pathname)); if (!f.startsWith(path.resolve(STATIC))) { res.writeHead(403); return res.end(); }
  if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(b); });
});
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 128 * 1024 });
wss.on("connection", ws => {
  const conn = { send: s => ws.readyState === 1 && ws.send(s), close: () => ws.close() };
  world.open(conn);
  ws.on("message", d => world.message(conn, d.toString()).catch(e => console.warn(e)));
  ws.on("close", () => world.close(conn));
});
world.init().then(() => server.listen(PORT, () => console.log(`gwanak world on :${PORT} (ws /ws)`)));
