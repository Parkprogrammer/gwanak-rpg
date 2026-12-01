/* 위치 메시지 부하 시뮬레이션: 가짜 클라이언트 N명이 1분 동안 걷는다(가짜 시계, 네트워크 없이 World만 돌린다).
   실행: node tests/loadsim.mjs [옛 world.js 경로]
   옛 경로를 주면(예: git show HEAD~1:server/world.js > /tmp/world_old.mjs) "전(옛 서버 + 옛 클라이언트)"과 "후"를 나란히 보여 준다.
   클라이언트 보내기 규칙은 net.js의 sendPos(새)와 예전 loop 안의 규칙(옛)을 그대로 옮겼다. net.js를 바꾸면 여기도 같이.
   센 것: 서버가 받은 메시지(요금: 20개 = 요청 1건), 서버가 보낸 메시지(무료지만 CPU), 서버 처리 시간,
          받는 쪽 화면 오차(100m 안의 상대를 0.5초마다 재서, 그려지는 자리와 실제 자리의 평균 거리). */
import { World as NewWorld } from "../server/world.js";

let T = Date.UTC(2026, 10, 29, 3, 2, 0);
const realNow = Date.now; Date.now = () => T;
const store = () => { const db = new Map(); return { async get(k) { return db.get(k); }, async put(k, v) { db.set(k, v); }, async list(p) { return [...db].filter(([k]) => k.startsWith(p)); }, async del(k) { db.delete(k); } }; };
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const hr = () => Number(process.hrtime.bigint()) / 1e6;

const SEND = { beat: 600, fix: 200, err: 1.2, alone: 2500, turn: 1000, near: 350, stopMs: 120 };

async function run(World, policy, N, spread, label, ver) {
  seed = 777 + N + spread; T = Date.UTC(2026, 10, 29, 3, 2, 0);
  const timers = [];
  const w = new World(store(), { defer: (f, ms) => timers.push([T + ms, f]) });
  let cpu = 0, inN = 0, outN = 0, pIn = 0, rcpu = 0, outB = 0;   // rcpu: 가짜 클라이언트가 받아 읽는 시간(서버 처리 시간에서 뺀다)
  const cl = [];
  for (let i = 0; i < N; i++) {
    const c = { i, out: 0, know: new Map(), send(s) { outN++; outB += s.length; const t0 = hr(); c.recv(JSON.parse(s)); rcpu += hr() - t0; }, close() {}, keep() {} };
    c.recv = m => {
      const t = T;
      const one = (id, x, z, mv, vx, vz) => { const k = c.know.get(id) || {}; let v = [0, 0];
        if (mv && typeof vx === "number") v = [vx, vz || 0]; else if (mv && k.mv && k.t) { const dt = (t - k.t) / 1000; if (dt > 0.08 && dt < 3) v = [(x - k.x) / dt, (z - k.z) / dt]; }
        c.know.set(id, { x, z, mv: !!mv, vx: v[0], vz: v[1], t }); };
      if (m.t === "welcome") c.view = m.view === 1;
      if (m.t === "p") one(m.id, m.x, m.z, m.mv, m.vx, m.vz);
      else if (m.t === "ps") {
        if (c.view && m.sync) c.know.clear();
        if (c.view && m.out) for (const id of m.out) c.know.delete(id);
        for (const q of m.a) one(q[0], q[1], q[2], q[4], q[7], q[8]);
      }
    };
    w.open(c);
    c.x = (rnd() - 0.5) * spread; c.z = (rnd() - 0.5) * spread; c.yaw = rnd() * 6.28; c.walk = rnd() < 0.7; c.seg = 1 + rnd() * 6; c.spd = 8; c.turn = 0;
    c.say = async o => { inN++; if (o.t === "p") pIn++; const t0 = hr(); await w.message(c, JSON.stringify(o)); cpu += hr() - t0; };
    await c.say({ t: "hello", v: ver, view: ver >= 4 ? 1 : undefined });
    T += 50; await c.say({ t: "create", name: "걷기" + i, pin: "2468", x: c.x, z: c.z });
    c.id = c.st.id; cl.push(c);
  }
  for (const c of cl) if (!c.view) for (const o of cl) if (o !== c) c.know.set(o.id, { x: o.x, z: o.z, mv: false, vx: 0, vz: 0, t: T });
  T += 4000; inN = 0; outN = 0; pIn = 0; cpu = 0; rcpu = 0; outB = 0; w.pstat && Object.assign(w.pstat, { in: 0, out: 0, fl: 0, ms: 0 });
  const DT = 1000 / 30, END = T + 60000; let errSum = 0, errN = 0, nextErr = T + 500;
  for (const c of cl) { c.last = null; c.lastSendP = -1e9; c.sentMv = 0; c.sv = { vx: 0, vz: 0, px: c.x, pz: c.z, still: 0 }; c.aloneAt = -1e9; }
  while (T < END) {
    T += DT;
    timers.sort((p, q) => p[0] - q[0]);
    while (timers.length && timers[0][0] <= T) { const f = timers.shift()[1]; const t0 = hr(); f(); cpu += hr() - t0; }
    for (const c of cl) {
      // 움직임: 곧게 걷다가 가끔 방향을 틀고, 가끔 서 있는다
      c.seg -= DT / 1000;
      if (c.seg <= 0) { if (c.walk && rnd() < 0.3) { c.walk = false; c.seg = 1 + rnd() * 5; } else { c.walk = true; c.seg = 2 + rnd() * 8; c.yaw += (rnd() - 0.5) * 2.5; c.turn = rnd() < 0.3 ? (rnd() - 0.5) * 0.6 : 0; c.spd = rnd() < 0.2 ? 14 : 8; } }
      if (c.walk) { c.yaw += c.turn * DT / 1000; c.x += Math.sin(c.yaw) * c.spd * DT / 1000; c.z += Math.cos(c.yaw) * c.spd * DT / 1000; if (Math.abs(c.x) > spread / 2 + 50 || Math.abs(c.z) > spread / 2 + 50) c.yaw += Math.PI; }
      const now = T, gap = now - c.lastSendP, P = c;
      let send = null;
      if (policy === "old") {
        const lastP = c.last, walked = !lastP || Math.abs(lastP.x - P.x) + Math.abs(lastP.z - P.z) > 0.15, turned = !!lastP && Math.abs(lastP.yaw - P.yaw) > 0.2;
        const settle = !walked && c.sentMv > 0 && gap > (c.sentMv === 2 ? 300 : 1500);
        if (((walked || turned) && gap > 300) || settle) { c.last = { x: P.x, z: P.z, yaw: P.yaw }; c.sentMv = walked ? 2 : Math.max(0, c.sentMv - 1); send = { t: "p", x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.yaw * 100) / 100, mv: walked ? 1 : 0, r: 0 }; }
      } else {
        const sv = c.sv, dt = DT / 1000;
        const ix = (P.x - sv.px) / dt, iz = (P.z - sv.pz) / dt, k = Math.min(1, dt * 8); sv.vx += (ix - sv.vx) * k; sv.vz += (iz - sv.vz) * k;
        sv.still = Math.hypot(P.x - sv.px, P.z - sv.pz) < 0.3 * dt ? sv.still + dt * 1000 : 0; sv.px = P.x; sv.pz = P.z;
        const moving = sv.still < SEND.stopMs && Math.hypot(sv.vx, sv.vz) > 0.3;
        if (now - c.aloneAt > 1000) { c.aloneAt = now; c.alone = true; for (const [, o] of c.know) if (Math.hypot(o.x - P.x, o.z - P.z) < SEND.near) { c.alone = false; break; } }
        const lastP = c.last; let go = false;
        if (!lastP) go = true;
        else if (moving) { const age = (now - lastP.t) / 1000, ex = lastP.x + lastP.vx * Math.min(age, 1), ez = lastP.z + lastP.vz * Math.min(age, 1), err = Math.hypot(ex - P.x, ez - P.z);
          if (!lastP.mv) go = gap > 100; else if (c.alone) go = gap > SEND.alone || err > 40; else go = (err > SEND.err && gap > SEND.fix) || gap > SEND.beat; }
        else if (lastP.mv) go = true;
        else go = gap > (c.alone ? SEND.alone : SEND.turn) && (Math.hypot(lastP.x - P.x, lastP.z - P.z) > 0.3 || Math.abs(lastP.yaw - P.yaw) > 0.5);
        if (go) { const vx = moving ? Math.round(sv.vx * 10) / 10 : 0, vz = moving ? Math.round(sv.vz * 10) / 10 : 0;
          c.last = { x: P.x, z: P.z, yaw: P.yaw, mv: moving ? 1 : 0, vx, vz, t: now };
          send = { t: "p", x: Math.round(P.x * 10) / 10, z: Math.round(P.z * 10) / 10, y: Math.round(P.yaw * 100) / 100, mv: moving ? 1 : 0, r: 0 }; if (moving) { send.vx = vx; send.vz = vz; } }
      }
      if (send) { c.lastSendP = now; await c.say(send); }
    }
    if (T >= nextErr) { nextErr += 500;
      for (const c of cl) for (const o of cl) { if (o === c || Math.hypot(o.x - c.x, o.z - c.z) > 100) continue; const k = c.know.get(o.id); if (!k) continue;
        const age = Math.min(1, (T - k.t) / 1000), dx = policy === "old" ? k.x : k.x + (k.mv ? k.vx * age : 0), dz = policy === "old" ? k.z : k.z + (k.mv ? k.vz * age : 0);
        errSum += Math.hypot(dx - o.x, dz - o.z); errN++; } }
  }
  return { label, N, spread, inN, pIn, outN, outB, cpu: cpu - rcpu, err: errN ? errSum / errN : 0 };
}

const oldPath = process.argv[2];
const OldWorld = oldPath ? (await import(oldPath)).World : null;
const scen = [[10, 120, "10명, 한데 모임(120m)"], [40, 120, "40명, 한데 모임(120m)"], [40, 500, "40명, 캠퍼스에 흩어짐(500m)"], [10, 2000, "10명, 멀리 흩어짐(2km)"]];
const rows = [];
// 처리 시간은 JIT 때문에 들쭉날쭉해서 다섯 번 돌려 가장 작은 값을 쓴다(메시지 수는 같은 씨앗이라 매번 같다)
const best = async (...a) => { let r = null; for (let i = 0; i < 5; i++) { const x = await run(...a); if (!r || x.cpu < r.cpu) r = x; } return r; };
for (const [N, sp, name] of scen) {
  if (OldWorld) rows.push({ name, ...(await best(OldWorld, "old", N, sp, "전", 3)) });
  rows.push({ name, ...(await best(NewWorld, "old", N, sp, "후, 옛 클라", 3)) });
  rows.push({ name, ...(await best(NewWorld, "new", N, sp, "후, 새 클라", 4)) });
}
console.log("상황 | 경우 | 받은 위치 메시지/분 | 1인당 초당 | 보낸 메시지/분 | 보낸 KB/분 | 서버 JS 처리 ms/분(소켓 비용 뺌) | 화면 오차 m");
for (const r of rows) console.log([r.name, r.label, r.pIn, (r.pIn / r.N / 60).toFixed(2), r.outN, Math.round(r.outB / 1024), r.cpu.toFixed(1), r.err.toFixed(2)].join(" | "));
Date.now = realNow;
