// node tests/mountain-packing.cjs — compare the shipped terrain through both public loading paths.
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {gunzipSync} = require("node:zlib");
const THREE = require("../three.min.js");

const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "mountain-terrain.js"), "utf8");
const current = "terrain/gwanak-mountain-v3.bin.gz", previous = "terrain/gwanak-mountain.bin.gz";
const files = new Map([current, previous].map(url => [url, fs.readFileSync(path.join(root, url))]));

function session(reply) {
  const requests = [];
  const window = {THREE, Forest:{}, DecompressionStream};
  vm.runInNewContext(script, {
    window, Blob, Response, DecompressionStream, matchMedia:() => ({matches:false}),
    Image:class { async decode() { throw Error("No land-cover texture in the geometry test"); } },
    console:{warn() {}}, fetch:async url => { requests.push(url); return reply(url); }
  });
  return {terrain:window.MountainTerrain, requests};
}

function fingerprint(terrain) {
  const geometryWorld = {D:{bounds:[-1500,-1500,1500,1500]}, BASE:40, scene:new THREE.Scene()};
  const mesh = terrain.mount(geometryWorld);
  // A tile's center selects its LOD, while both surfaces stay in the terrain's world space.
  mesh.position.x=12;
  geometryWorld.scene.updateMatrixWorld(true);
  const tile=mesh.children[0], camera=new THREE.PerspectiveCamera();
  const center=new THREE.Vector3().setFromMatrixPosition(tile.matrixWorld);
  assert.ok(center.distanceTo(tile.position.clone().add(mesh.position))<1e-9);
  for(const {object} of tile.levels) assert.ok(object.matrixWorld.equals(mesh.matrixWorld));
  camera.position.copy(center);
  camera.updateMatrixWorld();
  tile.update(camera);
  assert.equal(tile.getCurrentLevel(),0);
  camera.position.x+=tile.levels[1].distance+1;
  camera.updateMatrixWorld();
  tile.update(camera);
  assert.equal(tile.getCurrentLevel(),1);
  const hash = createHash("sha256");
  function add(array) {
    hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  }
  add(mesh.geometry.attributes.position.array);
  add(mesh.geometry.index.array);
  for (const tile of mesh.children) for (const level of tile.levels) {
    const indices = level.object.geometry.index.array;
    add(Uint32Array.of(indices.length));
    add(indices);
  }
  const side = gunzipSync(files.get(previous)).readUInt32LE(20);
  const campus = {hm:{n:side,v:new Float64Array(side*side)}};
  terrain.applyCampus(campus);
  add(campus.hm.v);
  add(Float32Array.from(terrain.bounds));
  return hash.digest("hex");
}

(async () => {
  const fresh = session(url => new Response(files.get(url)));
  await Promise.all([fresh.terrain.load(), fresh.terrain.load()]);
  assert.deepEqual(fresh.requests, [current]);

  const offlineUpgrade = session(url => {
    if (url === current) throw Error("New terrain unavailable offline");
    return new Response(files.get(previous));
  });
  await offlineUpgrade.terrain.load();
  assert.deepEqual(offlineUpgrade.requests, [current, previous]);
  assert.equal(fingerprint(fresh.terrain), fingerprint(offlineUpgrade.terrain));

  // A corrupt, already HTTP-inflated v3 must recover even after reading its header.
  const truncated = gunzipSync(files.get(current)).subarray(0, -1);
  const recovery = session(url => new Response(url === current ? truncated : files.get(previous)));
  await recovery.terrain.load();
  assert.deepEqual(recovery.requests, [current, previous]);
  assert.deepEqual([...recovery.terrain.bounds], [...fresh.terrain.bounds]);

  const missing = session(url => url === current ? new Response(truncated) : new Response(null,{status:404}));
  await assert.rejects(missing.terrain.load());
  assert.equal(missing.terrain.contains(0,0), false);
  assert.equal(missing.terrain.mount({}), null);
  console.log("Mountain geometry, tile LODs, campus heights, offline upgrade and truncated response verified.");
})().catch(error => { console.error(error); process.exitCode = 1; });
