// Run: node tests/vehicle-wreck-cleanup.mjs
import assert from "node:assert/strict";
import { SharedVehicles } from "../server/vehicles.js";

const clone = v => JSON.parse(JSON.stringify(v));
const db = new Map();
const world = {
  store: {
    async get(k) { return db.has(k) ? clone(db.get(k)) : []; },
    async put(k, v) { db.set(k, clone(v)); }
  },
  byId: new Map(),
  members: new Map(),
  conns: new Set(),
  rate: () => true,
  blocked: () => false,
  queueP() {},
  keep() {},
  log() {},
  defer() {},
  bcastCh(ch, m, except, filter) {
    for (const k of this.members.get(ch) || []) {
      if (k !== except && (!filter || filter(k))) k.send(JSON.stringify(m));
    }
  }
};

function connect(id, ch = 1) {
  const k = { st: { id, ch, x: 0, z: 0, cars: true }, out: [], send(s) { this.out.push(JSON.parse(s)); } };
  world.byId.set(id, k);
  world.conns.add(k);
  if (!world.members.has(ch)) world.members.set(ch, new Set());
  world.members.get(ch).add(k);
  return k;
}

const driver = connect("u1", 1);
const observer = connect("u2", 1);
const cars = new SharedVehicles(world, { wreckTtl: 1000 });
const room = cars.room(1);

const wreckId = "own:u1:ray";
const healthyId = "own:u1:sl63";
const repairId = "own:u1:rover";

await cars.handle(driver, { op: "drive", id: wreckId, source: "owned", model: "ray", kind: "car", x: 1, z: 1, yaw: 0, hp: 100 });
await cars.handle(driver, { op: "pose", id: wreckId, x: 1.5, z: 1.5, yaw: 0, v: 0, hp: 0 });
await room.write;

const wrecked = room.cars.get(wreckId);
assert.ok(wrecked && wrecked.hp === 0 && Number.isFinite(wrecked.wreckAt), "wrecked car records wreckAt");

await cars.handle(driver, { op: "drive", id: healthyId, source: "owned", model: "sl63", kind: "car", x: 2, z: 2, yaw: 0, hp: 100 });
await cars.handle(driver, { op: "leave", id: healthyId, voluntary: true });
await cars.handle(driver, { op: "drive", id: repairId, source: "owned", model: "rover", kind: "car", x: 3, z: 3, yaw: 0, hp: 100 });
await cars.handle(driver, { op: "pose", id: repairId, x: 3.1, z: 3.1, yaw: 0, v: 0, hp: 0 });
await cars.handle(driver, { op: "repair", id: repairId });
await room.write;

assert.equal(room.cars.get(repairId)?.wreckAt, undefined, "repaired car clears wreckAt");

// Before TTL: wrecked car remains
observer.out.length = 0;
cars.tick(wrecked.wreckAt + 500);
assert.ok(room.cars.has(wreckId), "wrecked car stays before TTL");

// After TTL: expired wrecked car is deleted, broadcast as gone, and removed from storage
cars.tick(wrecked.wreckAt + 1500);
await room.write;
assert.ok(!room.cars.has(wreckId), "expired wrecked car deleted");
assert.ok(room.cars.has(healthyId), "healthy car preserved");
assert.ok(room.cars.has(repairId), "repaired car preserved");
assert.ok(observer.out.some(m => m.t === "car" && m.op === "gone" && m.id === wreckId), "gone broadcast sent");
const persisted = db.get("cars:1") || [];
assert.ok(!persisted.some(r => r.id === wreckId) && persisted.some(r => r.id === healthyId), "storage pruned");

// Hibernation reload: stale wreck in storage is pruned on load()
const staleAt = Date.now() - 5000;
db.set("cars:2", [
  { id: "own:ghost:ray", source: "owned", model: "ray", kind: "car", x: 0, z: 0, yaw: 0, v: 0, hp: 0, alt: 0, roof: false, thrust: 0, boost: false, driver: null, passengers: [], rev: staleAt, wreckAt: staleAt },
  { id: "own:ghost:sl63", source: "owned", model: "sl63", kind: "car", x: 4, z: 4, yaw: 0, v: 0, hp: 100, alt: 0, roof: false, thrust: 0, boost: false, driver: null, passengers: [], rev: staleAt }
]);
const room2 = cars.room(2);
await cars.load(room2);
await room2.write;
assert.ok(!room2.cars.has("own:ghost:ray"), "stale wrecked car pruned on load");
assert.ok(room2.cars.has("own:ghost:sl63"), "healthy car preserved on load");

console.log("PASS: 11 online wrecked vehicle cleanup checks");
