/* 실제 웹소켓으로 서버 점검(로컬 node.js, wrangler dev, 배포된 서버 모두 가능)
   node wstest.mjs ws://127.0.0.1:8788/ws [잠들기를 기다릴 초=25] */
import WebSocket from "ws";
import assert from "node:assert/strict";
const URL = process.argv[2] || "ws://127.0.0.1:8788/ws", IDLE = +(process.argv[3] || 25);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function cli(origin) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(URL, origin ? { origin } : {}), c = { ws, out: [], raw: [] };
    ws.on("message", (d, bin) => { const s = d.toString(); if (s === "pong") c.raw.push(s); else c.out.push(JSON.parse(s)); });
    ws.on("open", () => res(c)); ws.on("error", rej); ws.on("unexpected-response", (rq, rs) => rej(new Error("HTTP " + rs.statusCode)));
    ws.on("close", code => { c.closed = code; });
    c.say = o => ws.send(JSON.stringify(o)); c.last = t => c.out.filter(m => m.t === t).pop();
    c.wait = async (t, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = c.last(t); if (m) return m; await sleep(30); } throw new Error("기다렸지만 오지 않음: " + t + " / 받은 것: " + c.out.map(m => m.t + (m.code ? ":" + m.code : "")).join(",")); };
  });
}
const tag = Date.now() % 1e6;
const a = await cli("http://localhost:8787"), b = await cli();
a.say({ t: "hello", v: 3 }); b.say({ t: "hello", v: 4 });          // a는 옛 클라이언트(위치를 "p"로), b는 새 클라이언트(묶음 "ps")
assert.ok((await a.wait("welcome")).v >= 3);
a.say({ t: "create", name: "가" + tag, pin: "2468", x: 10, z: 10 }); b.say({ t: "create", name: "나" + tag, pin: "2468", x: 20, z: 20 });
const tokA = (await a.wait("created")).tok, ya = a.last("created").you, yb = (await b.wait("created")).you;
console.log("ok   입학", ya.sid, yb.sid);
a.ws.send("ping"); await sleep(500); assert.deepEqual(a.raw, ["pong"]); console.log("ok   ping → pong");
a.say({ t: "p", x: 12, z: 12, y: 1, mv: 1 }); const w4 = (await b.wait("welcome")).v >= 4; { const m = await b.wait(w4 ? "ps" : "p"); assert.equal(w4 ? m.a[0][0] : m.id, ya.id); console.log("ok   위치 전달" + (w4 ? " (묶음 ps)" : "")); }
await sleep(8100); a.say({ t: "save", blob: JSON.stringify({ hello: 1 }), base: 0, pub: { level: 2 } }); const at = (await a.wait("saved")).at; assert.ok(at);
console.log("ok   저장");
// 랭킹: 점수 보고와 순위(서버가 lb를 알릴 때만)
if (a.last("welcome").lb) { a.say({ t: "score", s: { "mg.seat": 12 } }); await a.wait("scored"); a.say({ t: "rank", k: "mg.seat", s: "all" }); const rk = await a.wait("rank"); assert.ok(rk.me && rk.me.v === 12); console.log("ok   랭킹 점수, 순위"); }
// 다른 사이트에서는 붙지 못한다(Cloudflare 워커에서만 검사)
const evil = await cli("https://evil.example").then(c => { c.ws.close(); return "열림"; }, e => e.message);
console.log(evil === "HTTP 403" ? "ok   다른 사이트 차단 (403)" : "주의 다른 사이트 차단 안 됨: " + evil + " (node.js 로컬 서버는 검사하지 않음)");
// 조용히 기다려 서버가 잠들게 한 뒤(Cloudflare), 이어서 되는지 본다
console.log(`…  ${IDLE}초 동안 아무것도 보내지 않음`); b.out.length = 0; a.out.length = 0; await sleep(IDLE * 1000);
assert.equal(a.closed, undefined); assert.equal(b.closed, undefined);
b.say({ t: "p", x: 15, z: 15, y: 2, mv: 1 });
const p = await a.wait("p"); assert.equal(p.id, yb.id);
const back = w4 ? (await b.wait("ps")).a.map(q => ({ id: q[0], x: q[1] })).find(q => q.id === ya.id) : await b.wait("p"); assert.ok(back && back.id === ya.id && back.x === 12, "가만히 있던 a의 위치를 서버가 기억");
b.say({ t: "chat", m: "깼니?" }); assert.equal((await a.wait("chat")).name, "나" + tag);
console.log("ok   조용한 뒤에도 연결, 신원, 위치가 이어진다");
// 같은 캐릭터로 다시 접속 → 앞 연결은 나간다, 세이브가 온다
const a2 = await cli(); a2.say({ t: "hello", v: 3, tok: tokA });
const w = await a2.wait("welcome"); assert.equal(w.you.id, ya.id); assert.equal(JSON.parse(w.you.save).hello, 1); assert.equal(w.you.saveAt, at);
await a.wait("kicked"); await sleep(300); assert.equal(a.closed, 4001);
assert.ok(w.chat.some(m => m.m === "깼니?"));
console.log("ok   다시 접속: 세이브 받음, 앞 연결 정리, 최근 채팅");
const h = await (await fetch(URL.replace(/^ws/, "http").replace(/\/ws$/, "/health"))).json(); console.log("health", h); assert.equal(h.online, 2);
a2.ws.close(); b.ws.close(); await sleep(500);
const h2 = await (await fetch(URL.replace(/^ws/, "http").replace(/\/ws$/, "/health"))).json(); assert.equal(h2.online, 0);
console.log("ok   나가면 접속자 0\n모두 통과"); process.exit(0);
