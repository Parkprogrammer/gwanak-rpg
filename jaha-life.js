/* jaha-life.js: 자하연 물낯에 물고기가 올라올 때 생기는 동그란 물결이 가끔 번지고,
   여름(게임 달력 6~9월) 낮에는 잠자리 몇 마리가 물 위를 오락가락한다. 내가 자하연 60m 안에 있을 때만.
   (대학 RPG 공용 엔진 univ-rpg-template의 campus-pondlife.js를 관악 엔진에 맞게 옮김, 2026-12-03)
   물결은 점 24개짜리 Points 하나(셰이더로 두 겹 고리), 잠자리는 점 6개짜리 Points 하나: 그리기 호출 많아야 2, 멀면 0.
   비 오는 날(gwanak:weather), 겨울(얼음), 건물 안이면 쉰다. 물높이는 pond-terrain.js의 Jahayeon.waterY.
   끄기: ?jahalife=off. API: window.JahaLife {near, rings, flies} */
(function () {
  "use strict";
  const QS = new URLSearchParams(location.search);
  const API = window.JahaLife = { near: false, rings: 0, flies: 0, ready: false };
  if (QS.get("jahalife") === "off") return;
  let rain = false;
  addEventListener("gwanak:weather", e => { rain = !!(e.detail && e.detail.rain); });
  const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function mount(G) {
    const T = window.THREE, ring = G.D.a.find(a => a.t === "water" && a.n === "자하연")?.p, lv = window.Jahayeon?.waterY;
    if (!T || !ring || !Number.isFinite(lv)) return false;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of ring) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    const N = 24, NF = 6;
    const pos = new Float32Array(N * 3), sz = new Float32Array(N), al = new Float32Array(N), age = new Float32Array(N).fill(9), geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("aSize", new T.BufferAttribute(sz, 1)); geo.setAttribute("aAlpha", new T.BufferAttribute(al, 1));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 600 }, uCol: { value: new T.Color("#e6eef5") } },
      vertexShader: "attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale;\n" +
        "void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / -mv.z; }",
      fragmentShader: "varying float vA; uniform vec3 uCol;\n" +
        "void main(){ vec2 p = (gl_PointCoord - 0.5) * 2.0; p.y *= 2.4; float d = length(p); float a = ((1.0 - smoothstep(0.0, 0.08, abs(d - 0.8))) + 0.6 * (1.0 - smoothstep(0.0, 0.07, abs(d - 0.5)))) * vA; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }"
    });
    const rings = new T.Points(geo, mat); rings.frustumCulled = false; rings.renderOrder = 2; rings.visible = false; rings.name = "jaha-rings"; G.scene.add(rings);
    const fpos = new Float32Array(NF * 3), fgeo = new T.BufferGeometry(); fgeo.setAttribute("position", new T.BufferAttribute(fpos, 3));
    const flies = new T.Points(fgeo, new T.PointsMaterial({ color: "#3c6e8f", size: 3, sizeAttenuation: false, depthWrite: false }));
    flies.frustumCulled = false; flies.visible = false; flies.name = "jaha-dragonflies"; G.scene.add(flies);
    const fl = Array.from({ length: NF }, () => ({ x: 0, z: 0, tx: 0, tz: 0, y: 0, wait: 0, init: false }));
    const P = G.P;
    function pickIn() {
      for (let k = 0; k < 16; k++) { const a = Math.random() * 6.283, r = 3 + Math.sqrt(Math.random()) * 42, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (inside(x, z, ring)) return [x, z]; }
      for (let k = 0; k < 12; k++) { const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0); if (inside(x, z, ring)) return [x, z]; }
      return null;
    }
    let slot = 0, nextRise = 0, t = 0, last = performance.now(), scan = 0, near = false;
    function frame() {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; t += dt;
      if ((scan -= dt) <= 0) {
        scan = 1; let d = inside(P.x, P.z, ring) ? 0 : 1e9;
        if (d && x0 - P.x < 60 && P.x - x1 < 60 && z0 - P.z < 60 && P.z - z1 < 60) for (const q of ring) d = Math.min(d, Math.hypot(q[0] - P.x, q[1] - P.z));
        near = API.near = d < 60;
      }
      const sea = document.body?.dataset.season || "", ok = near && !rain && sea !== "winter" && !P.inside;
      if (ok && t > nextRise) {
        nextRise = t + 1.2 + Math.random() * 3.5; const at = pickIn();
        if (at) { const i = slot; slot = (slot + 1) % N; pos[i * 3] = at[0]; pos[i * 3 + 1] = lv + .03; pos[i * 3 + 2] = at[1]; age[i] = 0; API.rings++; }
      }
      let live = 0;
      for (let i = 0; i < N; i++) {
        if (age[i] < 2.4) { age[i] += dt; const f = Math.min(1, age[i] / 2.4); sz[i] = .3 + f * 2.6; al[i] = (1 - f) * .55; live++; } else al[i] = 0;
      }
      rings.visible = live > 0;
      if (live) { geo.attributes.position.needsUpdate = geo.attributes.aSize.needsUpdate = geo.attributes.aAlpha.needsUpdate = true; mat.uniforms.uScale.value = G.renderer ? G.renderer.domElement.height * .9 : 600; }
      // 잠자리: 여름 낮, 물 위 낮게 머물다 휙 다른 자리로
      const mo = new Date(2026, 2, 2 + Math.floor((G.t || 0) / 1440)).getMonth() + 1, h = ((G.t || 0) % 1440) / 60;
      const fon = ok && (QS.get("jahalife") === "on" || mo >= 6 && mo <= 9 && h > 9 && h < 18);
      flies.visible = fon; API.flies = fon ? NF : 0;
      if (fon) {
        for (const f of fl) {
          if (!f.init) { const a = pickIn() || [x0, z0]; Object.assign(f, { x: a[0], z: a[1], tx: a[0], tz: a[1], init: true, wait: Math.random() }); }
          if ((f.wait -= dt) <= 0) { const a = pickIn(); if (a) { f.tx = a[0]; f.tz = a[1]; } f.wait = .6 + Math.random() * 2.2; }
          const k = Math.min(1, dt * 4); f.x += (f.tx - f.x) * k; f.z += (f.tz - f.z) * k; f.y = lv + .5 + Math.sin(t * 3 + f.tx) * .15;
        }
        fl.forEach((f, i) => { fpos[i * 3] = f.x; fpos[i * 3 + 1] = f.y; fpos[i * 3 + 2] = f.z; }); fgeo.attributes.position.needsUpdate = true;
      }
    }
    const prev = G.scene.onBeforeRender;
    G.scene.onBeforeRender = function (r, s, cam, rt) { if (prev) try { prev.call(this, r, s, cam, rt); } catch (e) {} if (cam !== G.camera) return; try { frame(); } catch (e) { console.warn("[jaha-life]", e); } };
    API.ready = true; return true;
  }
  const iv = setInterval(() => { const G = window.__g; if (G && G.scene && G.P && G.D && mount(G)) clearInterval(iv); }, 500);
  setTimeout(() => clearInterval(iv), 120000);
})();
