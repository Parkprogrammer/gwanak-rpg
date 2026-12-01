// Run with node tests/facade-shader-handoff.cjs.
const assert = require('node:assert/strict');
const THREE = require('../three.min.js');
global.window = global;
global.THREE = THREE;
require('../facade-instances.js');

const geometry = new THREE.BoxGeometry();
const original = new THREE.MeshLambertMaterial();
const replacement = new THREE.MeshStandardMaterial();
const shell = new THREE.Mesh(geometry, original);
const api = {stats:{}};
let advance, finish, submissions = 0;
global.BuildQueue = {slices(name, step) { advance = step; }};
global.Render = {
  prepareDetail(mesh, {keepVisible, onReady}) {
    submissions++;
    assert.notEqual(mesh, shell);
    assert.equal(mesh.geometry, geometry);
    assert.equal(mesh.material, replacement);
    assert.equal(mesh.receiveShadow, true);
    assert.equal(keepVisible, true);
    finish = onReady;
    return true;
  }
};

function* build(material) {
  yield* FacadeInstances.prepareSurface(geometry, material);
  shell.material = material;
  yield* FacadeInstances.prepareSurface(geometry, material);
}
FacadeInstances.buildZone('test', build(replacement), api);
assert.equal(advance(performance.now() + 5), false);
assert.equal(advance(performance.now() + 5), false);
assert.equal(shell.material, original);
finish();
assert.equal(advance(performance.now() + 5), true);
assert.equal(shell.material, replacement);
assert.equal(submissions, 1);

delete global.BuildQueue;
FacadeInstances.buildZone('immediate', build(original), api, true);
assert.equal(shell.material, original);
assert.equal(submissions, 1);
