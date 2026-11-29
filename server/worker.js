/* Cloudflare Worker + Durable Object. 캠퍼스 하나 = Durable Object 하나("campus").
   wss://<worker>/ws 로 접속, /health 로 상태 확인. */
import { World } from "./world.js";

export class Campus {
  constructor(state, env) {
    this.state = state;
    const st = state.storage;
    this.world = new World({
      get: k => st.get(k),
      put: (k, v) => st.put(k, v),
      list: async p => [...(await st.list({ prefix: p })).entries()],
    }, { log: console.log });
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/health") { await this.world.init(); return json({ ok: true, online: this.world.onlineCount(), total: this.world.chars.size }); }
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
const json = o => new Response(JSON.stringify(o), { headers: { "content-type": "application/json", "access-control-allow-origin": "*" } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/ws" || u.pathname === "/health") return env.CAMPUS.get(env.CAMPUS.idFromName("campus")).fetch(req);
    return new Response("관악 월드 서버입니다. 게임은 GitHub Pages 주소에서 열어 주세요.", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
