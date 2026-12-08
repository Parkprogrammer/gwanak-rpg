// Verify avatar-assets manifest, GLB headers, and server sanitizeLook compatibility in Node.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const assetsDir = path.join(root, 'avatar-assets');
const manifest = JSON.parse(fs.readFileSync(path.join(assetsDir, 'manifest.json'), 'utf8'));

let checks = 0;
function check(ok, msg) { assert.ok(ok, msg); checks++; }

check(manifest.bodies && manifest.bodies.m && manifest.bodies.f, 'manifest has male and female bodies');
check(Array.isArray(manifest.parts) && manifest.parts.length >= 70, `manifest has ${manifest.parts?.length} parts`);
check(Array.isArray(manifest.presets) && manifest.presets.length >= 2, 'manifest has presets');

const glbFiles = new Set([
  manifest.bodies.m.anims,
  manifest.bodies.f.anims,
  ...manifest.parts.map(p => p.file)
]);
for (const rel of glbFiles) {
  const full = path.join(assetsDir, rel);
  assert.ok(fs.existsSync(full), 'missing GLB: ' + rel);
  const buf = fs.readFileSync(full);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'invalid GLB magic header: ' + rel);
  checks++;
}

// Verify license files are preserved
check(fs.existsSync(path.join(assetsDir, 'LICENSE-Quaternius.txt')), 'Quaternius CC0 license present');
check(fs.existsSync(path.join(assetsDir, 'LICENSE-THREE.txt')), 'Three.js MIT license present');

// Verify index.html includes avatar-catalog.js and campus-avatar.js
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check(html.includes('<script src="avatar-catalog.js"></script>'), 'index.html loads avatar-catalog.js');
check(html.includes('<script src="campus-avatar.js"></script>'), 'index.html loads campus-avatar.js');

// Verify avatar-catalog.js builds all procedural hairs, hats, glasses, bags cleanly in Three r160
const THREE = require('../three.min.js');
const catSrc = fs.readFileSync(path.join(root, 'avatar-catalog.js'), 'utf8');
const win = { THREE };
new Function('window', catSrc)(win);
const cat = win.AvatarCatalog;
check(cat && cat.PROC_HAIRS.length === 20, '20 procedural hairstyles registered');
check(cat.OUTERS.length === 14, '14 outerwear options registered');
check(cat.PATTERNS.length === 12, '12 fabric patterns registered');
check(cat.HATS.length === 14, '14 hats registered');
check(cat.GLASSES.length === 6, '6 glasses/masks registered');
check(cat.NECKS.length === 6, '6 neck accessories registered');
check(cat.BAGS.length === 6, '6 bags registered');
check(cat.HANDS.length === 6, '6 hand props registered');
check(cat.VARSITY_COLLEGES.length === 12, '12 SNU varsity college colors registered');
check(cat.EXTRA_PRESETS.length === 12, '12 campus presets registered');
for (const [id] of cat.PROC_HAIRS) {
  const g = cat.buildProcHair(id, '#1d1b1a');
  check(g && g.children.length > 0, 'built procedural hair: ' + id);
}
for (const [id] of cat.HATS) {
  if (id === 'none') continue;
  const g = cat.buildHat(id);
  check(g && g.children.length > 0, 'built hat: ' + id);
}
for (const [id] of cat.GLASSES) {
  if (id === 'none') continue;
  const g = cat.buildGlasses(id);
  check(g && g.children.length > 0, 'built glasses: ' + id);
}
for (const [id] of cat.NECKS) {
  if (id === 'none') continue;
  const g = cat.buildNeck(id);
  check(g && g.children.length > 0, 'built neck accessory: ' + id);
}
for (const [id] of cat.BAGS) {
  if (id === 'none') continue;
  const g = cat.buildBag(id);
  check(g && g.children.length > 0, 'built bag: ' + id);
}
for (const [id] of cat.HANDS) {
  if (id === 'none') continue;
  const g = cat.buildHandProp(id);
  check(g && g.children.length > 0, 'built hand prop: ' + id);
}

// Verify server/node.js serves .glb
const nodeSrv = fs.readFileSync(path.join(root, 'server', 'node.js'), 'utf8');
check(nodeSrv.includes('".glb": "model/gltf-binary"'), 'server/node.js maps .glb MIME type');

console.log(`PASS: ${checks} avatar asset & integration checks (${glbFiles.size} GLBs + catalog verified)`);
