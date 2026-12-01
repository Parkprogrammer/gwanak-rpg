// Run after npm ci in server/ with the Node version required by Wrangler.
import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import WebSocket from "ws";

// Only the test Worker exposes counters and a way to fire the ten-minute alarm early.
const eventKeys = ["ev:bosses", "ev:meetup", "meta:usage", "meta:pruneAt", "ev:goal", "ev:marks", "ev:chat"];
const fixture = `
import game, { Campus } from "./worker.js";
export class MeasuredCampus extends Campus {
  constructor(ctx, env) {
    super(ctx, env);
    this.reads = 0;
    this.eventGets = [];
    const get = ctx.storage.get.bind(ctx.storage);
    const tracked = new Set(${JSON.stringify(eventKeys)});
    ctx.storage.get = (key, ...rest) => {
      const keys = Array.isArray(key) ? key : [key];
      if (keys.some(k => tracked.has(k))) this.eventGets.push(keys);
      return get(key, ...rest);
    };
    this.fires = 0;
    this.boot = crypto.randomUUID();
    const getAlarm = ctx.storage.getAlarm.bind(ctx.storage);
    this.scheduledAt = getAlarm;
    ctx.storage.getAlarm = () => { this.reads++; return getAlarm(); };
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/counts") return Response.json({ reads: this.reads, fires: this.fires, boot: this.boot, eventGets: this.eventGets, at: await this.scheduledAt() });
    if (path === "/fire") { await this.ctx.storage.setAlarm(Date.now() + 250); return new Response("scheduled"); }
    return super.fetch(req);
  }
  async alarm() { this.fires++; return super.alarm(); }
}
export default { fetch(req, env) {
  if (["/counts", "/fire"].includes(new URL(req.url).pathname)) return env.CAMPUS.get(env.CAMPUS.idFromName("campus")).fetch(req);
  return game.fetch(req, env);
} };
`;
const { outputFiles } = await build({
  stdin: { contents: fixture, resolveDir: fileURLToPath(new URL(".", import.meta.url)) },
  bundle: true, format: "esm", write: false, external: ["cloudflare:workers"],
});
const mf = new Miniflare(convertV4MiniflareOptions({
  host: "127.0.0.1", port: 0, cf: false,
  workers: [{ name: "campus-test", script: outputFiles[0].text, modules: true, compatibilityDate: "2025-09-01",
    durableObjects: { CAMPUS: { className: "MeasuredCampus", useSQLite: true } } }],
}));
const sockets = [];
try {
  const origin = (await mf.ready).origin;
  const request = path => fetch(origin + path);
  const counts = async () => (await request("/counts")).json();
  const initial = await counts();
  async function connect() {
    const ws = new WebSocket(origin.replace("http:", "ws:") + "/ws");
    const c = { ws, inbox: [], send: msg => ws.send(JSON.stringify(msg)) };
    sockets.push(ws);
    ws.on("message", data => {
      const msg = String(data) === "pong" ? { t: "pong" } : JSON.parse(data);
      if (msg.t === "ps" && c.onPositions) c.onPositions(msg.a);
      else c.inbox.push(msg);
    });
    await once(ws, "open");
    return c;
  }
  async function receive(c, type, match = () => true) {
    const end = Date.now() + 5000;
    do {
      const i = c.inbox.findIndex(msg => msg.t === type && match(msg));
      if (i !== -1) return c.inbox.splice(i, 1)[0];
      await sleep(10);
    } while (Date.now() < end);
    assert.fail("Timed out waiting for " + type);
  }
  const clients = await Promise.all(Array.from({ length: 24 }, connect));
  for (const [i, c] of clients.entries()) c.send({ t: "hello", v: 4, view: 1, ch: i < 12 ? 1 : 2 });
  const welcomes = await Promise.all(clients.map(c => receive(c, "welcome")));
  assert.ok(welcomes.every(m => m.view === 1));
  const joined = await counts();
  console.log("24 concurrent upgrades, alarm storage reads:", joined.reads);
  assert.equal(joined.reads, 1);
  assert.deepEqual(joined.eventGets, [eventKeys], "Concurrent connections share one event metadata read");
  assert.equal(initial.boot, joined.boot);
  if (process.argv.includes("--movement")) {
    await measureMovement(clients, receive, request);
  } else {
    const [a, b] = clients;
    a.send({ t: "create", name: "정문오리", pin: "2468", x: 12, z: 13 });
    b.send({ t: "create", name: "산책오리", pin: "2468", x: 14, z: 13 });
    const [old, peer] = await Promise.all([receive(a, "created"), receive(b, "created")]);
    a.send({ t: "p", x: 13, z: 13, mv: 0 });
    await receive(b, "ps", msg => msg.a.some(p => p[0] === old.you.id && p[1] === 13));
    a.send({ t: "chat", m: "휴면 전 채널 대화" });
    await receive(b, "chat", m => m.id === old.you.id);
    await request("/fire");
    const until = Date.now() + 5000;
    let fired = await counts();
    while ((!fired.fires || !fired.at) && Date.now() < until) { await sleep(50); fired = await counts(); }
    assert.equal(fired.fires, 1);
    assert.equal(fired.reads, 1);
    assert.ok(fired.at > Date.now());
    for (const c of clients) c.ws.send("ping");
    await Promise.all(clients.map(c => receive(c, "pong")));
    await sleep(15000);
    b.send({ t: "p", x: 15, z: 13, mv: 1 });
    await receive(a, "ps", msg => msg.a.some(p => p[0] === peer.you.id && p[1] === 15));
    const resumed = await counts();
    const reconnect = await connect();
    reconnect.send({ t: "hello", v: 4, view: 1, tok: old.tok });
    const restored = await receive(reconnect, "welcome");
    assert.equal(restored.you.id, old.you.id);
    assert.ok(restored.chat.some(m => m.id === old.you.id && m.m === "휴면 전 채널 대화"));
    assert.deepEqual(resumed.eventGets, [eventKeys], "The resumed world reads all seven event keys in one call");
    await receive(a, "kicked");
    const afterReconnect = await counts();
    assert.equal(afterReconnect.reads, resumed.reads + (initial.boot === resumed.boot ? 0 : 1));
    const health = await (await request("/health")).json();
    assert.equal(health.online, 2);
    console.log("Alarm rearmed, heartbeat and positions delivered, reconnect OK. DO instance rebuilt during idle:", resumed.boot !== initial.boot);
  }
} finally {
  sockets.forEach(ws => ws.terminate());
  await mf.dispose();
}

// Same coordinates on both channels exercise real isolation. Each client sends one position every 600ms.
async function measureMovement(clients, receive, request) {
  const groups = new Map();
  await Promise.all(clients.map(async (c, i) => {
    const group = i < 12 ? 1 : 2;
    c.send({ t: "create", channelAck: 1, name: "산책학생" + i, pin: "2468", x: 10, z: 10 });
    const user = await receive(c, "created");
    assert.equal(user.ch, group);
    c.id = user.you.id;
    groups.set(c.id, group);
  }));
  const health = async () => (await request("/health")).json();
  const before = await health();
  assert.equal(before.online, clients.length);
  const sent = new Map(), times = [], stops = new Map();
  let crossChannel = 0, sentToSelf = 0;
  const key = (id, x, moving) => id + "/" + x + "/" + Number(!!moving);
  for (const c of clients) {
    const seen = new Set();
    c.onPositions = rows => {
      for (const [id, x, , , moving] of rows) {
        if (groups.get(id) !== groups.get(c.id)) crossChannel++;
        if (id === c.id) sentToSelf++;
        const tag = key(id, x, moving);
        if (seen.has(tag) || !sent.has(tag)) continue;
        seen.add(tag);
        times.push(performance.now() - sent.get(tag));
        if (!moving) stops.set(id, (stops.get(id) || 0) + 1);
      }
    };
  }
  const steps = 20, started = performance.now();
  for (let i = 0; i <= steps; i++) {
    await Promise.all(clients.map(async (c, j) => {
      await sleep(Math.max(0, started + i * 600 + (j % 6) * 90 - performance.now()));
      const x = 20 + i * 3, mv = i < steps ? 1 : 0;
      sent.set(key(c.id, x, mv), performance.now());
      c.send({ t: "p", x, z: 10 + j % 6, y: 0, mv, vx: mv ? 5 : 0, vz: 0 });
    }));
  }
  for (const c of clients) c.ws.send("ping");
  await Promise.all(clients.map(c => receive(c, "pong")));
  const expected = sent.size * 11;
  const deadline = Date.now() + 3000;
  while (times.length < expected && Date.now() < deadline) await sleep(10);
  const after = await health();
  assert.equal(after.online, clients.length);
  assert.equal(after.pstat.in - before.pstat.in, sent.size);
  assert.equal(times.length, expected);
  assert.equal(crossChannel, 0);
  assert.equal(sentToSelf, 0);
  for (const c of clients) assert.equal(stops.get(c.id), 11);
  times.sort((a, b) => a - b);
  const percentile = q => Number(times[Math.ceil(times.length * q) - 1].toFixed(1));
  console.log(JSON.stringify({ connected: clients.length, channels: 2, stepMs: 600, movementSeconds: steps * .6,
    positionsIn: sent.size, receivedPoses: times.length, stopDeliveries: clients.length * 11,
    sameHostSendToReceiveMs: { p50: percentile(.50), p95: percentile(.95), p99: percentile(.99) }, crossChannel }));
}
