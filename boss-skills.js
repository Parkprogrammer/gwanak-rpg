/* 공동 보스 스킬, 패널티 (boss-skills.js) — 2026-11-29, 공동 보스 전투 스레드
   - 공동 보스(net.js, server/world.js)가 종류별로 스킬 2~3개를 쓴다. 바닥에 빨간 예고(원, 부채꼴, 직선)가 1.2~1.8초 뜬 뒤 판정.
   - 서버 없이 결정적: 시각 슬롯 = floor(서버시각 / 주기), 주기는 남은 체력 비율로 8s → 6.5s → 5s.
     스킬 = hash(boss.id:slot) % 개수, 목표 = 보스 60m 안 접속자(나 포함) id 정렬 뒤 hash(boss.id:t:slot) % 인원,
     여러 원, 각도 등은 hash(boss.id:slot) 시드 난수. 모든 화면에서 같은 타이밍, 같은 스킬, 같은 목표.
   - 판정, 패널티는 내 화면에서 나에게만: 체력(P.st) 감소, 기절(위치 고정), 둔화(spdMul×0.5), 혼란(조작 반전 + 화면 지지직),
     끌어당김, 밀쳐내기. 체력 0 → 쓰러짐 5초(공격 불가), 일어나면 체력 20, 이번 보스 보상 −15%씩(최대 −40%).
   - 보스 60m 밖, 건물 안, 셔틀, 택시 안이면 영향 없음. 총장은 무적 토글. __uiPrefs.calm이면 흔들림, 번쩍임 약하게.
   - 예고를 보고 피하면 '회피 콤보'(3연속마다 +5 XP, 하루 6번까지, Balance 거침).
   - net.js가 이 파일을 붙이고, __net.bossXZ()로 보스 자리(건물, 랜드마크를 피한 자리)를 받는다.
   API: window.BossSkills = { active() → 지금 예고 중인 스킬 {id,n,k,at,warn,shape} | null, lastHit() → {n,at,fx} | null,
        immune(on?) → 무적 여부(총장만 켤 수 있음), state() → {stun,slow,confuse,down,combo}, blocked() → 공격 불가 여부,
        rewardMul(bossId) → 보상 배율(쓰러진 횟수만큼 감소), SKILLS } */
(function boot(n) {
"use strict";
if (window.BossSkills) return;
if (!window.__g || !window.THREE || !window.__net || !window.__g.P || !window.__g.scene) { if ((n || 0) < 800) setTimeout(() => boot((n || 0) + 1), 300); return; }
const G = window.__g, T = window.THREE, N = window.__net;
const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const snd = k => { try { window.__audio && __audio.play && __audio.play(k); } catch (e) {} };
const calm = () => { try { return !!(window.__uiPrefs && __uiPrefs.calm) || document.body.classList.contains("ui-calm"); } catch (e) { return false; } };
// 실제 시간(서버와 맞춘 ms)으로 슬롯을 센다. 전에는 게임 시각(worldMin)에 60000을 곱해 썼는데, 게임 시계는 실제보다 빨리 가서
// 8초 주기가 1초 남짓으로 줄었고, 예고가 끝나기 전에 다음 스킬로 바뀌어 버렸다(2026-11-29 사용자 신고).
const srvNow = () => { try { if (N.now) { const t = N.now(); if (typeof t === "number" && isFinite(t)) return t; } } catch (e) {} return Date.now(); };
const RANGE = 60;

/* ───────── 스킬 표 ───────── shape: circle(at target|boss), multi(원 여러 개), cone(보스→목표 부채꼴), line(보스→목표 직선), fan(직선 여러 개) */
const SKILLS = {
  midterm: [
    { id: "quiz", n: "기습 쪽지시험", say: "책 덮어! 쪽지시험이다!", shape: "circle", at: "target", r: 7, warn: 1.5, fx: { stun: 1.5, dmg: 5 } },
    { id: "fbomb", n: "F 폭탄", say: "학점 F, 받아라!", shape: "multi", at: "target", r: 5, count: 3, spread: 9, warn: 1.6, fx: { dmg: 15 } },
    { id: "curve", n: "상대평가 파동", say: "평균 이하는 다 떨어진다", shape: "circle", at: "boss", r: 13, warn: 1.8, fx: { dmg: 6, slow: 2.5 } }],
  deadline: [
    { id: "scythe", n: "시계 낫", say: "23:59…", shape: "cone", ang: 75, len: 19, warn: 1.4, fx: { dmg: 12 } },
    { id: "due", n: "마감 임박", say: "제출까지 1분!", shape: "circle", at: "target", r: 9, warn: 1.5, fx: { slow: 3.5, dmg: 4 } },
    { id: "allnight", n: "미루기 저주", say: "내일의 나에게 맡기자", shape: "circle", at: "boss", r: 14, warn: 1.8, fx: { dmg: 10 } }],
  queue: [
    { id: "tray", n: "식판 날리기", say: "식판 반납은 저쪽!", shape: "line", w: 3.2, len: 34, warn: 1.3, fx: { dmg: 10 }, proj: true },
    { id: "lineup", n: "줄 서세요!", say: "새치기 금지! 줄 서세요!", shape: "circle", at: "boss", r: 17, warn: 1.7, fx: { pull: 9, stun: 0.7 } },
    { id: "soldout", n: "품절 브레스", say: "오늘 메뉴 품절~", shape: "cone", ang: 55, len: 23, warn: 1.6, fx: { dmg: 14 } }],
  shuttle: [
    { id: "rush", n: "만차 통과", say: "만차입니다, 통과~", shape: "line", w: 5, len: 42, warn: 1.6, fx: { dmg: 15, knock: 6 } },
    { id: "horn", n: "경적", say: "빵빵—!", shape: "circle", at: "boss", r: 12, warn: 1.4, fx: { stun: 1.5 } },
    { id: "reroute", n: "노선 변경", say: "이번 차는 회차합니다", shape: "fan", w: 3.4, len: 30, lines: 3, spreadA: 35, warn: 1.6, fx: { dmg: 9 } }],
  storm: [
    { id: "rain", n: "과제 폭우", say: "과제가 쏟아진다!", shape: "multi", at: "area", r: 4.2, count: 7, spread: 22, warn: 1.6, fx: { dmg: 8 } },
    { id: "bolt", n: "번개 체크", say: "출석 체크! 번쩍!", shape: "circle", at: "target", r: 3.2, warn: 1.2, fx: { dmg: 18, stun: 0.5 }, bolt: true },
    { id: "pile", n: "과제 더미", say: "이번 주 과제 다섯 개", shape: "circle", at: "target", r: 10, warn: 1.6, fx: { slow: 4 } }],
  wifi: [
    { id: "disc", n: "연결 끊김", say: "SNU-WiFi 연결 끊김", shape: "circle", at: "target", r: 9, warn: 1.5, fx: { confuse: 3.5 } },
    { id: "reconn", n: "재접속 중…", say: "재접속 중… 잠시만요", shape: "circle", at: "boss", r: 13, warn: 1.6, fx: { stun: 1.2 } },
    { id: "lag", n: "핑 폭주", say: "핑 999ms", shape: "multi", at: "area", r: 5, count: 5, spread: 18, warn: 1.5, fx: { dmg: 7 } }]
};
const KINDS = Object.keys(SKILLS);
const kindOf = b => KINDS.includes(b.k) ? b.k : KINDS[hash(b.name || b.id) % KINDS.length];
const period = f => f > 0.66 ? 8000 : f > 0.33 ? 6500 : 5000;

/* ───────── 저장(하루 콤보 보상 횟수, 무적 토글) ───────── */
const LS = "gwanak.bossskill.v1";
let S = {}; try { S = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
const isPres = () => { try { return (window.__rpg && __rpg.role) === "president"; } catch (e) { return false; } };

/* ───────── 화면 요소 ───────── */
const css = document.createElement("style");
css.textContent = `#bsk-warn{position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:60;pointer-events:none;padding:6px 16px;border-radius:12px;background:rgba(120,14,14,.86);color:#fff3e6;font:700 18px 'IBM Plex Sans KR',sans-serif;box-shadow:0 0 0 2px #ff6b5b88;letter-spacing:.02em;text-align:center}
#bsk-warn small{display:block;font-weight:500;font-size:12px;opacity:.85}
#bsk-hud{position:fixed;top:106px;left:50%;transform:translateX(-50%);z-index:59;display:flex;gap:6px;align-items:center;font:600 12px 'IBM Plex Sans KR',sans-serif;color:#f3ecd9}
#bsk-hud span,#bsk-hud button{background:rgba(16,25,33,.82);border:1px solid #ffffff2a;border-radius:9px;padding:3px 8px;color:inherit;font:inherit}
#bsk-hud button{cursor:pointer}
#bsk-edge{position:fixed;inset:0;z-index:58;pointer-events:none;opacity:0;box-shadow:inset 0 0 120px 40px rgba(220,20,20,.75);transition:opacity .45s}
#bsk-down{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;flex-direction:column;background:rgba(5,6,10,.72);color:#f3ecd9;font:700 24px 'IBM Plex Sans KR',sans-serif;pointer-events:auto}
#bsk-down small{font-size:14px;font-weight:500;margin-top:8px;opacity:.85}
#bsk-glitch{position:fixed;inset:0;z-index:57;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(120,255,240,.07) 0 2px,transparent 2px 5px);mix-blend-mode:screen;animation:bskg .18s steps(2) infinite}
@keyframes bskg{0%{transform:translateY(0);filter:hue-rotate(0)}50%{transform:translateY(-3px) translateX(2px);filter:hue-rotate(60deg)}100%{transform:translateY(2px)}}
body.ui-calm #bsk-glitch{animation:none;opacity:.6}
#bsk-hud[hidden],#bsk-down[hidden],#bsk-warn[hidden],#bsk-glitch[hidden]{display:none!important}`;
document.head.appendChild(css);
const mk = (id, html) => { const d = document.createElement("div"); d.id = id; d.hidden = true; if (html) d.innerHTML = html; document.body.appendChild(d); return d; };
const warnEl = mk("bsk-warn"), hudEl = mk("bsk-hud"), edgeEl = mk("bsk-edge"), downEl = mk("bsk-down"), glitchEl = mk("bsk-glitch");
edgeEl.hidden = false;
downEl.innerHTML = `😵 보건소로 실려 갈 뻔…<small>잠깐 쓰러졌다. 곧 정신이 든다</small>`;
hudEl.addEventListener("pointerdown", e => e.stopPropagation());

/* ───────── 예고 메시(재사용) ───────── */
const MAT = () => new T.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
const GEO = { disc: new T.CircleGeometry(1, 40), ring: new T.RingGeometry(0.93, 1, 48), plane: new T.PlaneGeometry(1, 1), cone: {} };
GEO.disc.rotateX(-Math.PI / 2); GEO.ring.rotateX(-Math.PI / 2); GEO.plane.rotateX(-Math.PI / 2); GEO.plane.translate(0, 0, 0.5);   // 직선: 원점에서 +z로 길이 1
const coneGeo = ang => { if (GEO.cone[ang]) return GEO.cone[ang]; const a = ang * Math.PI / 180; const g = new T.CircleGeometry(1, 24, Math.PI / 2 - a / 2, a); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return GEO.cone[ang] = g; };
const root = new T.Group(); root.name = "boss-skills"; G.scene.add(root);
const pool = [];   // {g, base, fill, edge}
function tele(i) {
  if (pool[i]) return pool[i];
  const g = new T.Group(), base = new T.Mesh(GEO.disc, MAT()), fill = new T.Mesh(GEO.disc, MAT()), edge = new T.Mesh(GEO.ring, MAT());
  fill.material.opacity = 0.32; edge.material.opacity = 0.85; base.renderOrder = fill.renderOrder = edge.renderOrder = 3;
  g.add(base, fill, edge); g.visible = false; root.add(g); return pool[i] = { g, base, fill, edge };
}
// 투사체(식판), 번개 기둥: 하나씩만
const proj = new T.Mesh(new T.BoxGeometry(1.6, 0.18, 1.1), new T.MeshLambertMaterial({ color: 0xe8ecef, emissive: 0x333333 })); proj.visible = false; root.add(proj);
const boltM = new T.Mesh(new T.CylinderGeometry(0.35, 0.12, 40, 6, 1, true), new T.MeshBasicMaterial({ color: 0xfff6a8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); boltM.visible = false; root.add(boltM);
const groundY = (x, z, r) => { let y = G.hAt(x, z); if (r > 1) for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; y = Math.max(y, G.hAt(x + Math.cos(q) * r, z + Math.sin(q) * r)); } return y + 0.12; };

/* ───────── 상태 ───────── */
let cur = null;             // 이번 슬롯 계획
let lastSlot = null, lastHitV = null, combo = 0, immuneOn = !!S.immune;
const st = { stun: 0, slow: 0, confuse: 0, down: 0, grace: 0 };   // 끝나는 시각(performance.now 기준 ms)
const KO = {};              // bossId → 쓰러진 횟수
let label = null, labelT = 0, edgeT = 0, shakeT = 0;

function bossInfo() {
  const b = N.boss; if (!b || !(b.hp > 0)) return null;
  let p = null; try { p = N.bossXZ ? N.bossXZ() : null; } catch (e) {}
  if (!p) { const a = N.place && N.place(b.spot); if (!a) return null; p = { x: a[0] + 6, z: a[1], h: 9 }; }
  return { b, x: p.x, z: p.z, h: p.h || 9, k: kindOf(b), f: b.max ? b.hp / b.max : 1 };
}
function myId() { try { const m = N.me && N.me(); return m && m.id ? m.id : "me"; } catch (e) { return "me"; } }
function candidates(bi) {
  const P = G.P, out = [];
  if (!P.inside && Math.hypot(P.x - bi.x, P.z - bi.z) <= RANGE) out.push({ id: myId(), x: P.x, z: P.z, me: true });
  try { for (const a of N.players()) if (a.online && a.sameCh && Math.hypot(a.x - bi.x, a.z - bi.z) <= RANGE) out.push({ id: a.id, x: a.x, z: a.z }); } catch (e) {}
  return out.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
function plan(bi, slot, t0) {
  const list = SKILLS[bi.k], key = bi.b.id + ":" + slot, sk = list[hash(key) % list.length], R = rng(hash(key + ":r"));
  const cs = candidates(bi); if (!cs.length) return null;
  const tg = cs[hash(bi.b.id + ":t:" + slot) % cs.length];
  let dir = Math.atan2(tg.x - bi.x, tg.z - bi.z); if (Math.hypot(tg.x - bi.x, tg.z - bi.z) < 1) dir = R() * Math.PI * 2;
  const p = { sk, slot, t0, tEnd: t0 + sk.warn * 1000, bx: bi.x, bz: bi.z, dir, tgt: tg, shapes: [], k: bi.k, bossId: bi.b.id, h: bi.h };
  const add = (type, o) => p.shapes.push(Object.assign({ type }, o));
  if (sk.shape === "circle") { const c = sk.at === "boss" ? [bi.x, bi.z] : [tg.x, tg.z]; add("circle", { x: c[0], z: c[1], r: sk.r }); }
  else if (sk.shape === "multi") {
    const cx = sk.at === "area" ? bi.x : tg.x, cz = sk.at === "area" ? bi.z : tg.z;
    for (let i = 0; i < sk.count; i++) { if (i === 0 && sk.at === "target") { add("circle", { x: cx, z: cz, r: sk.r }); continue; } const a = R() * Math.PI * 2, d = (sk.at === "area" ? 4 : sk.r) + R() * sk.spread; add("circle", { x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, r: sk.r }); }
  } else if (sk.shape === "cone") add("cone", { x: bi.x, z: bi.z, dir, ang: sk.ang, len: sk.len });
  else if (sk.shape === "line") add("line", { x: bi.x, z: bi.z, dir, w: sk.w, len: sk.len });
  else if (sk.shape === "fan") for (let i = 0; i < sk.lines; i++) add("line", { x: bi.x, z: bi.z, dir: dir + (i - (sk.lines - 1) / 2) * sk.spreadA * Math.PI / 180, w: sk.w, len: sk.len });
  return p;
}
function inShape(s, x, z) {
  const dx = x - s.x, dz = z - s.z;
  if (s.type === "circle") return Math.hypot(dx, dz) <= s.r;
  const fx = Math.sin(s.dir), fz = Math.cos(s.dir), along = dx * fx + dz * fz, side = -dx * fz + dz * fx;
  if (s.type === "line") return along >= -1 && along <= s.len && Math.abs(side) <= s.w / 2;
  if (s.type === "cone") { const d = Math.hypot(dx, dz); if (d > s.len) return false; if (d < 2) return true; return Math.abs(Math.atan2(side, along)) <= s.ang * Math.PI / 360; }
  return false;
}
const hitAny = (p, x, z) => p.shapes.some(s => inShape(s, x, z));

function showPlan(p) {
  let i = 0;
  for (const s of p.shapes) {
    const t = tele(i++), y = groundY(s.x, s.z, s.type === "circle" ? s.r : 0);
    t.g.visible = true; t.g.position.set(s.x, y, s.z); t.g.rotation.set(0, 0, 0); t.g.scale.set(1, 1, 1);
    for (const m of [t.base, t.fill, t.edge]) m.material.color.setHex(0xff2a1a);
    if (s.type === "circle") { t.base.geometry = t.fill.geometry = GEO.disc; t.edge.visible = true; t.base.scale.set(s.r, 1, s.r); t.edge.scale.set(s.r, 1, s.r); t.fill.scale.set(0.01, 1, 0.01); }
    else if (s.type === "cone") { const g = coneGeo(s.ang); t.base.geometry = t.fill.geometry = g; t.edge.visible = false; t.g.rotation.y = s.dir; t.base.scale.set(s.len, 1, s.len); t.fill.scale.set(0.01, 1, 0.01); t.g.position.y = groundY(s.x + Math.sin(s.dir) * s.len * 0.5, s.z + Math.cos(s.dir) * s.len * 0.5, s.len * 0.4); }
    else { t.base.geometry = t.fill.geometry = GEO.plane; t.edge.visible = false; t.g.rotation.y = s.dir; t.base.scale.set(s.w, 1, s.len); t.fill.scale.set(s.w, 1, 0.01); t.g.position.y = groundY(s.x + Math.sin(s.dir) * s.len * 0.5, s.z + Math.cos(s.dir) * s.len * 0.5, s.len * 0.4); }
    s.tele = t;
  }
  for (; i < pool.length; i++) pool[i].g.visible = false;
}
function stepPlan(p, now) {
  const k = Math.max(0, Math.min(1, (now - p.t0) / (p.tEnd - p.t0))), pulse = calm() ? 0.85 : 0.7 + Math.sin(now / 70) * 0.3;
  for (const s of p.shapes) { const t = s.tele; if (!t) continue; t.edge.material.opacity = pulse;
    if (s.type === "circle") t.fill.scale.set(s.r * k, 1, s.r * k); else if (s.type === "cone") t.fill.scale.set(s.len * k, 1, s.len * k); else t.fill.scale.set(s.w, 1, s.len * k); }
}
function hidePlan() { for (const t of pool) t.g.visible = false; }
function flashPlan(p) {   // 판정 순간: 잠깐 하얗게 → 사라짐
  for (const s of p.shapes) if (s.tele) { for (const m of [s.tele.base, s.tele.fill]) { m.material.color.setHex(0xffe0c0); } s.tele.fill.scale.copy(s.tele.base.scale); }
  setTimeout(() => { if (cur !== p) return; hidePlan(); }, calm() ? 120 : 220);
}
function bossLabel(text, bi) {
  if (label) { root.remove(label); try { label.material.map.dispose(); label.material.dispose(); } catch (e) {} label = null; }
  try { label = G.makeLabel(text); label.position.set(bi.x, G.hAt(bi.x, bi.z) + bi.h + 3.2, bi.z); label.renderOrder = 998; root.add(label); labelT = 2.2; } catch (e) { label = null; }
}

/* ───────── 패널티 ───────── */
function push(dx, dz, dist) {   // 건물 벽을 뚫지 않게 1m씩
  const P = G.P, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  for (let i = 0; i < dist; i++) {
    const nx = P.x + ux, nz = P.z + uz;
    if (G.buildingAt(nx, nz) || window.EngineeringFalls?.crossesFace?.(P.x, P.z, nx, nz)) break;
    P.x = nx; P.z = nz;
  }
  P.mt = null; if (P.route) P.route = [];
  if (lock) { lock.x = P.x; lock.z = P.z; }
}
function knockdown(p) {
  const now = performance.now(); st.down = now + 5000; st.stun = Math.max(st.stun, st.down); KO[p.bossId] = (KO[p.bossId] || 0) + 1;
  downEl.hidden = false; snd("bossGone"); G.P.mt = null;
  setTimeout(() => { downEl.hidden = true; const P = G.P; P.st = Math.max(P.st || 0, 20); st.grace = performance.now() + 2500;
    G.toast(`정신을 차렸다! 체력 20, 이번 보스 보상 −${Math.round((1 - rewardMul(p.bossId)) * 100)}%`); }, 5000);
}
function apply(p) {
  const fx = p.sk.fx, P = G.P, now = performance.now(), c = calm();
  lastHitV = { n: p.sk.n, id: p.sk.id, at: Date.now(), fx: Object.assign({}, fx) };
  const msg = [];
  let ko = false;
  if (fx.dmg) { if (window.Vitals) { const r = Vitals.hurt(fx.dmg, { src: "boss", why: p.sk.n }); ko = r.fainted; if (ko) KO[p.bossId] = (KO[p.bossId] || 0) + 1; msg.push(`HP −${r.dmg}`); }   // HP(vitals.js): 0이면 쓰러져 다른 곳에서 깨어난다
    else { P.st = Math.max(0, (P.st || 0) - fx.dmg); msg.push(`체력 −${fx.dmg}`); } }
  if (ko) return;
  if (fx.pull) { const dx = p.bx - P.x, dz = p.bz - P.z, d = Math.hypot(dx, dz); push(dx, dz, Math.max(0, Math.min(fx.pull, d - 5))); msg.push("끌려감"); }
  if (fx.knock) { const fx2 = Math.sin(p.dir), fz2 = Math.cos(p.dir), side = -(P.x - p.bx) * fz2 + (P.z - p.bz) * fx2, sg = side >= 0 ? 1 : -1; push(-fz2 * sg, fx2 * sg, fx.knock); msg.push("튕겨 나감"); }
  if (fx.stun) { st.stun = Math.max(st.stun, now + fx.stun * 1000); msg.push(`기절 ${fx.stun}초`); }
  if (fx.slow) { st.slow = Math.max(st.slow, now + fx.slow * 1000); msg.push("둔화"); }
  if (fx.confuse) { st.confuse = Math.max(st.confuse, now + fx.confuse * 1000); msg.push("조작 반전"); }
  G.toast(`💥 ${p.sk.n}! ${msg.join(", ")}`);
  snd(fx.dmg >= 14 ? "stamp" : "bad");
  edgeEl.style.transition = "none"; edgeEl.style.opacity = c ? 0.35 : 0.9; edgeT = 0.15;
  if (!c) shakeT = fx.dmg >= 12 || fx.stun ? 0.35 : 0.2;
  if (fx.dmg && !window.Vitals && P.st <= 0 && st.down < now) knockdown(p);
}
function resolve(p) {
  flashPlan(p);
  if (p.sk.proj) { proj.visible = true; proj.userData = { p, t: 0 }; }
  if (p.sk.bolt) { const s = p.shapes[0]; boltM.position.set(s.x, G.hAt(s.x, s.z) + 20, s.z); boltM.visible = true; boltM.userData.t = calm() ? 0.12 : 0.25; boltM.material.opacity = calm() ? 0.45 : 0.9; }
  const P = G.P, bi = bossInfo(), now = performance.now();
  if (!bi || P.inside || P.riding || Math.hypot(P.x - bi.x, P.z - bi.z) > RANGE) return;
  const hit = hitAny(p, P.x, P.z);
  if (hit && !immuneOn && st.down < now && st.grace < now) { combo = 0; apply(p); return; }
  if (!hit && p.danger) dodged();
}
function dodged() {
  combo++;
  if (combo % 3) { G.toast(`💨 피했다! 회피 콤보 ×${combo}`); return; }
  const d = today(); if (S.day !== d) { S.day = d; S.n = 0; }
  if ((S.n || 0) >= 6) { G.toast(`💨 회피 콤보 ×${combo}! (오늘 콤보 보상은 다 받았어요)`); return; }
  S.n = (S.n || 0) + 1; save();
  G.toast(`💨 회피 콤보 ×${combo}! +5 XP`); snd("good");
  try { if (window.RPG && RPG._ && RPG._.xp) RPG._.xp(5, "회피 콤보"); } catch (e) {}
}
function rewardMul(id) { const k = KO[id] || 0; return Math.max(0.6, 1 - 0.15 * k); }

/* 조작 반전: 키(W↔S, A↔D)와 조이스틱 방향을 뒤집는다. 본체 키 처리 뒤에 실행돼 keys 값을 바로잡는다 */
const phys = {}, SWAP = { w: "s", s: "w", a: "d", d: "a", arrowup: "arrowdown", arrowdown: "arrowup", arrowleft: "arrowright", arrowright: "arrowleft" };
const confused = () => st.confuse > performance.now();
function fixKeys() { const K = G.keys; if (!K) return; const on = confused(); for (const k in SWAP) K[k] = on ? !!phys[SWAP[k]] : !!phys[k]; }
addEventListener("keydown", e => { if (!e.key) return; const k = e.key.toLowerCase(); if (k in SWAP) { phys[k] = true; if (confused()) fixKeys(); } });
addEventListener("keyup", e => { if (!e.key) return; const k = e.key.toLowerCase(); if (k in SWAP) { phys[k] = false; if (confused()) fixKeys(); } });
addEventListener("blur", () => { for (const k in phys) phys[k] = false; });
const flipJoy = () => { const j = G.joy; if (j && j.on && confused()) { j.x = -j.x; j.y = -j.y; } };
document.addEventListener("pointermove", flipJoy); document.addEventListener("pointerdown", flipJoy);

/* 속도 배율: 다른 모듈(직업, 신분)이 P.spdMul을 바꿔도 안전하게 곱해서 걸고, 끝나면 되돌린다 */
let mulBase = null, mulSet = null;
function applyMul(f) {
  const P = G.P;
  if (f === 1) { if (mulSet !== null) { if (P.spdMul === mulSet) P.spdMul = mulBase; mulBase = mulSet = null; } return; }
  if (mulSet === null || P.spdMul !== mulSet) mulBase = P.spdMul || 1;
  P.spdMul = mulBase * f; mulSet = P.spdMul;
}
let lock = null, wasConf = false;

/* ───────── HUD ───────── */
let hudKey = "";
function healItem() { try { const X = window.RPGX && RPGX._; if (!X || !X.W || !X.ITEMS) return null; let best = null; for (const id of X.W.bag) { const it = X.ITEMS[id]; if (it && it.slot === "use" && it.st > 0 && (!best || it.st > X.ITEMS[best].st)) best = id; } return best; } catch (e) { return null; } }
function renderHud(near) {
  const now = performance.now(), parts = [];
  if (near) {
    if (st.stun > now && st.down < now) parts.push(`<span>💫 기절 ${((st.stun - now) / 1000).toFixed(1)}s</span>`);
    if (st.slow > now) parts.push(`<span>🐢 둔화</span>`);
    if (st.confuse > now) parts.push(`<span>📶 조작 반전</span>`);
    if (combo >= 2) parts.push(`<span>💨 회피 ×${combo}</span>`);
    const hi = healItem(), X = window.RPGX && RPGX._;
    if (hi && (window.Vitals ? Vitals.hp < Vitals.max * 0.7 : (G.P.st || 0) < 70)) parts.push(`<button type="button" data-k="heal">🍙 ${X.ITEMS[hi].n} (+${X.ITEMS[hi].st})</button>`);
    if (isPres()) parts.push(`<button type="button" data-k="imm">🛡 무적 ${immuneOn ? "켬" : "끔"}</button>`);
  }
  const key = parts.join("");
  if (key === hudKey) return; hudKey = key; hudEl.innerHTML = key; hudEl.hidden = !key;
  const h = hudEl.querySelector("[data-k=heal]"); if (h) h.onclick = () => { const id = healItem(); try { if (id && RPGX._.useItem(id)) snd("eat"); } catch (e) {} hudKey = ""; };
  const m = hudEl.querySelector("[data-k=imm]"); if (m) m.onclick = () => { immune(!immuneOn); hudKey = ""; };
}
function immune(on) {
  if (on === undefined) return immuneOn;
  if (on && !isPres()) { G.toast("무적은 총장만 켤 수 있어요"); return immuneOn; }
  immuneOn = !!on; S.immune = immuneOn; save(); G.toast(immuneOn ? "🛡 보스 스킬 무적 켬" : "🛡 보스 스킬 무적 끔"); return immuneOn;
}

/* ───────── 매 프레임 ───────── */
let lastT = performance.now(), hudT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (!document.hidden) { try { frame(now, dt); } catch (e) { console.warn("[boss-skills]", e); } }
  requestAnimationFrame(loop);
}
function frame(now, dt) {
  const P = G.P, bi = bossInfo();
  if (!bi && !cur && !proj.visible && !boltM.visible && !label && st.stun <= now && st.slow <= now && st.confuse <= now && st.down <= now && !wasConf && !lock && edgeT <= 0 && shakeT <= 0 && !hudKey) return;
  if (immuneOn && !isPres()) immuneOn = false;
  // 슬롯, 예고
  if (bi) {
    const t = srvNow(), per = period(bi.f), slot = Math.floor(t / per), t0 = slot * per, dist = Math.hypot(P.x - bi.x, P.z - bi.z);
    const sid = bi.b.id + ":" + per + ":" + slot;
    // 예고 중인 스킬이 끝나기 전에는 다음 스킬로 넘어가지 않는다(체력 구간이 바뀌어 주기가 달라져도 마찬가지)
    if (sid !== lastSlot && !(cur && !cur.done)) {
      lastSlot = sid;
      const p = (t - t0 < 1000 && dist < 220) ? plan(bi, per + ":" + slot, now - (t - t0)) : null;
      if (p) { cur = p; showPlan(p); p.danger = hitAny(p, P.x, P.z) && dist <= RANGE;
        bossLabel(`⚠ ${p.sk.n}`, bi);
        if (dist <= RANGE) { warnEl.innerHTML = `⚠ ${p.sk.n}!<small>${p.sk.say}${p.tgt && p.tgt.me && p.sk.at !== "boss" && p.sk.at !== "area" ? " — 나를 노린다! 빨간 곳에서 피하세요" : p.danger ? " — 빨간 곳에서 벗어나세요" : ""}</small>`; warnEl.hidden = false; snd("toast"); }
      }
    }
  } else if (cur) { cur = null; hidePlan(); warnEl.hidden = true; }
  if (cur) {
    if (!cur.done) { stepPlan(cur, now); if (now >= cur.tEnd) { cur.done = true; warnEl.hidden = true; resolve(cur); } }
  }
  // 투사체, 번개
  if (proj.visible) { const u = proj.userData, p = u.p; u.t += dt / 0.45; if (u.t >= 1) proj.visible = false; else { const d = u.t * p.sk.len, x = p.bx + Math.sin(p.dir) * d, z = p.bz + Math.cos(p.dir) * d; proj.position.set(x, G.hAt(x, z) + 1.4, z); proj.rotation.y += dt * 18; } }
  if (boltM.visible) { boltM.userData.t -= dt; if (boltM.userData.t <= 0) boltM.visible = false; }
  if (label) { labelT -= dt; if (labelT <= 0) { root.remove(label); try { label.material.map.dispose(); label.material.dispose(); } catch (e) {} label = null; } }
  // 상태 효과
  const t = performance.now(), stunned = st.stun > t;
  if (stunned) { if (!lock) lock = { x: P.x, z: P.z }; P.x = lock.x; P.z = lock.z; P.mt = null; if (P.route && P.route.length) P.route = []; }
  else lock = null;
  applyMul(stunned ? 0.001 : st.slow > t ? 0.5 : 1);
  const conf = confused(); if (conf !== wasConf) { wasConf = conf; fixKeys(); glitchEl.hidden = !conf; if (conf) snd("bad"); }
  if (edgeT > 0) { edgeT -= dt; if (edgeT <= 0) { edgeEl.style.transition = "opacity .45s"; edgeEl.style.opacity = 0; } }
  const cv = G.renderer && G.renderer.domElement;
  if (cv) { if (shakeT > 0) { shakeT -= dt; const a = shakeT > 0 ? 6 * shakeT : 0; cv.style.transform = a ? `translate(${(Math.random() - .5) * a}px,${(Math.random() - .5) * a}px)` : ""; } }
  hudT -= dt; if (hudT <= 0) { hudT = 0.2; renderHud(!!bi && Math.hypot(P.x - bi.x, P.z - bi.z) <= RANGE); }
}
requestAnimationFrame(loop);

window.BossSkills = {
  active: () => cur && !cur.done ? { id: cur.sk.id, n: cur.sk.n, k: cur.k, at: cur.t0, warn: cur.sk.warn, shape: cur.sk.shape, shapes: cur.shapes.map(s => { const o = Object.assign({}, s); delete o.tele; return o; }), target: cur.tgt && cur.tgt.id } : null,
  lastHit: () => lastHitV,
  immune,
  blocked: () => st.down > performance.now(),
  state: () => { const t = performance.now(); return { stun: st.stun > t, slow: st.slow > t, confuse: st.confuse > t, down: st.down > t, combo }; },
  rewardMul, SKILLS,
  _plan: (slot) => { const bi = bossInfo(); return bi ? plan(bi, String(slot), performance.now()) : null; }
};
})(0);
