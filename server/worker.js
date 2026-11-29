/* Cloudflare Worker + Durable Object. 캠퍼스 하나 = Durable Object 하나("campus").
   채널은 이 DO 안에서 나눈다(캐릭터 저장소를 함께 쓰기 위해).
   wss://<worker>/ws 로 접속(?ch=2 로 채널 지정 가능), /health 상태, /channels 채널 목록, /admin 운영(ADMIN_KEY 시크릿 필요). */
import { World } from "./world.js";
import { ADMIN_HTML } from "./admin.js";

export class Campus {
  constructor(state, env) {
    this.state = state;
    const st = state.storage;
    this.world = new World({
      get: k => st.get(k),
      put: (k, v) => st.put(k, v),
      del: k => st.delete(k),
      list: async p => [...(await st.list({ prefix: p })).entries()],
    }, { log: console.log, adminKey: env.ADMIN_KEY || "", presidentKey: env.PRESIDENT_KEY || "" });
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/health") { await this.world.init(); return json({ ok: true, online: this.world.onlineCount(), total: this.world.chars.size, channels: this.world.channels().length }); }
    if (u.pathname === "/channels") { await this.world.init(); return json({ ok: true, channels: this.world.channels() }); }
    if (u.pathname === "/admin") {
      if (req.method === "GET") return new Response(ADMIN_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY" } });
      if (req.method !== "POST") return new Response("method", { status: 405 });
      let body = {}; try { body = await req.json(); } catch (e) {}
      const r = await this.world.admin(req.headers.get("x-admin-key"), body);
      return json(r.body, r.status, true);
    }
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const conn = { send: s => { try { server.send(s); } catch (e) {} }, close: () => { try { server.close(1000); } catch (e) {} } };
    this.world.open(conn);
    server.addEventListener("message", ev => { if (typeof ev.data === "string" && ev.data.length < 131072) this.world.message(conn, ev.data).catch(e => console.warn(e)); });
    const bye = () => this.world.close(conn);
    server.addEventListener("close", bye); server.addEventListener("error", bye);
    // 접속자가 있는 동안 30초마다 이벤트 시계를 돌린다
    if (!this.timer) this.timer = setInterval(() => { this.world.tick(); if (!this.world.conns.size) { clearInterval(this.timer); this.timer = null; } }, 30000);
    return new Response(null, { status: 101, webSocket: client });
  }
}
const json = (o, status = 200, priv) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...(priv ? { "cache-control": "no-store" } : { "access-control-allow-origin": "*" }) } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (["/ws", "/health", "/channels", "/admin"].includes(u.pathname)) return env.CAMPUS.get(env.CAMPUS.idFromName("campus")).fetch(req);
    return new Response("관악 월드 서버입니다. 게임은 GitHub Pages 주소에서 열어 주세요.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
