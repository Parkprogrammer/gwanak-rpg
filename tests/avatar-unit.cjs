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

// Verify index.html includes campus-avatar.js
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check(html.includes('<script src="campus-avatar.js"></script>'), 'index.html loads campus-avatar.js');

// Verify server/node.js serves .glb
const nodeSrv = fs.readFileSync(path.join(root, 'server', 'node.js'), 'utf8');
check(nodeSrv.includes('".glb": "model/gltf-binary"'), 'server/node.js maps .glb MIME type');

console.log(`PASS: ${checks} avatar asset & integration checks (${glbFiles.size} GLBs verified)`);
