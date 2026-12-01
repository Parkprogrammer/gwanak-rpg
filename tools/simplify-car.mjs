// Build-time filter shared by the CC0 parking and Kenney traffic model exporters.
// npm install --prefix /tmp/gwanak-car-tools meshoptimizer@1.0.1
// export NODE_PATH=/tmp/gwanak-car-tools/node_modules
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { MeshoptSimplifier } = await import(pathToFileURL(require.resolve('meshoptimizer')));
await MeshoptSimplifier.ready;

const { positions, normals, indices, uv, colors } = JSON.parse(readFileSync(0, 'utf8'));
const paint = uv || colors;
const weights = uv ? [.13, .13, .13, 2, 2] : [.05, .05, .05, 1, 1, 1];
const attributes = new Float32Array(positions.length * weights.length);
for (let i = 0; i < positions.length; i++) {
  const offset = i * weights.length;
  attributes.set(normals[i], offset);
  attributes.set(uv ? paint[i] : paint[i].map(x => x / 255), offset + 3);
}

// Kenney encodes each paint or glass finish in one tile of an 8 × 4 palette.
// KayKit has baked colors. Keep dark trim and neutral paint separated from tinted panels.
function panel(vertex) {
  if (uv) return Math.floor(uv[vertex][0] * 8) + 8 * Math.floor(uv[vertex][1] * 4);
  const rgb = colors[vertex];
  const max = Math.max(...rgb);
  if (max < 40) return 'dark';
  if (max - Math.min(...rgb) < 21) return 'neutral';
  return rgb.map(c => Math.round(c / max * 4)).join(',');
}
const groups = new Map();
for (let i = 0; i < indices.length; i += 3) {
  const key = panel(indices[i]);
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(indices[i], indices[i + 1], indices[i + 2]);
}

let locks = null;
if (uv) {
  // Preserve the traffic model's dimensions and tire contact used by the pose and lamp code.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]);
    max[k] = Math.max(max[k], p[k]);
  }
  locks = Uint8Array.from(positions, p => Number(p.some((x, k) => x === min[k] || x === max[k])));
}
const vertices = Float32Array.from(positions.flat());
const reduced = [];
for (const faces of groups.values()) {
  const [mesh] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(faces), vertices, 3, attributes, weights.length, weights,
    locks, 3, uv ? .016 : .012, ['Permissive']
  );
  reduced.push(...mesh);
}
process.stdout.write(JSON.stringify(reduced));
