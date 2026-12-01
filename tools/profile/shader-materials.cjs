// Optional browser-side diagnostic for the motion and route profiles.
function observeShaderMaterials(trackEffects = false) {
  const probe = window.__motion || window.__routeProbe;
  const renderer = __g.renderer, gl = renderer.getContext();
  const linkedAt = new WeakMap(), lastKind = new WeakMap();
  const logs = probe.shaderMaterials = [];
  if (trackEffects) probe.effectDraws = [];
  let currentMesh = null, currentMaterial = null;

  // Facade builders often replace geometry and material on the existing, unnamed
  // building mesh. Resolve the actual draw object (or its building ancestor).
  const buildings = new WeakMap();
  for (const b of __g.B) if (b.mesh) buildings.set(b.mesh, b);
  function buildingFor(mesh) {
    for (let obj = mesh; obj; obj = obj.parent) {
      const b = buildings.get(obj);
      if (b?.mesh === obj) return {dong:b.dong, name:b.name, index:b.i};
    }
    return null;
  }

  function meshName(mesh) {
    const names = [];
    for (let obj = mesh; obj && names.length < 5; obj = obj.parent)
      if (obj.name) names.push(obj.name);
    return names.join('/');
  }

  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function(camera, scene, geometry, material, mesh) {
    const previousMesh = currentMesh, previousMaterial = currentMaterial;
    currentMesh = mesh;
    currentMaterial = material;
    try {
      const result = draw.apply(this, arguments);
      if (trackEffects) {
        const kind = material.userData.gpKind || 0, previous = lastKind.get(material);
        if (kind !== previous) {
          lastKind.set(material, kind);
          if (kind) probe.effectDraws.push({
            atMs: performance.now(), stage: probe.stage, id: material.id, previousKind: previous ?? null,
            kind, mesh: meshName(mesh), materialKey: material.customProgramCacheKey(),
          });
        }
      }
      return result;
    } finally {
      currentMesh = previousMesh;
      currentMaterial = previousMaterial;
    }
  };
  const link = gl.linkProgram, info = gl.getProgramInfoLog;
  gl.linkProgram = function(program) {
    linkedAt.set(program, performance.now());
    return link.apply(this, arguments);
  };
  gl.getProgramInfoLog = function(program) {
    const atMs = performance.now(), result = info.apply(this, arguments);
    const elapsed = performance.now() - atMs;
    if (elapsed >= 0.2) {
      const linked = linkedAt.get(program);
      logs.push({
        atMs, stage: probe.stage, id: currentMaterial?.id ?? null, mesh: meshName(currentMesh),
        building: buildingFor(currentMesh), objectId: currentMesh?.id ?? null,
        material: currentMaterial?.type ?? null, materialKey: currentMaterial?.customProgramCacheKey() ?? null,
        sinceLinkMs: linked === undefined ? null : +(atMs - linked).toFixed(2), logMs: +elapsed.toFixed(2),
      });
    }
    return result;
  };
}
module.exports = { observeShaderMaterials };
