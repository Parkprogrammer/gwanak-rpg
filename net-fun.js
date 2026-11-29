/* 함께하기 재미 요소 (window.__netfun) — net.js 위에 얹는다. 서버에 추가로 묻는 메시지 없이, 오가는 메시지에 실려 온 것만 쓴다.
   1) 오늘의 공동 목표: 모두의 걸음·인사·보스 격파를 서버가 합친다. 채우면 기여한 사람 모두 보상(하루 한 번).
   2) 캠퍼스 포스트잇: 서 있는 자리에 50자 글을 붙인다. 지나가는 사람이 읽고 ♥를 준다. 7일 뒤 사라진다.
   성능: 포스트잇은 가까운 것 12장만 그리고, 0.6초에 한 번만 고른다. */
(function boot(n) {
"use strict";
if (!window.__net || !window.__g || !window.THREE) { if ((n || 0) < 800) setTimeout(() => boot((n || 0) + 1), 300); return; }
const N = window.__net, G = window.__g, $ = id => document.getElementById(id);
const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = "gwanak.netfun.v1"; let ST = {}; try { ST = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) {}
const saveST = () => { try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) {} };
const send = o => N._send(o), grant = g => { try { if (window.RPGSave && RPGSave.grant) return RPGSave.grant(g); } catch (e) {} };

const css = document.createElement("style");
css.textContent = `
#nf-goal{margin-bottom:4px;background:rgba(27,39,51,.72);border-radius:10px;padding:4px 8px;font-size:12px;display:flex;gap:6px;align-items:center;backdrop-filter:blur(4px)}
#nf-goal[hidden]{display:none}#nf-goal .bar{flex:1;min-width:40px;height:6px;border-radius:4px;background:#ffffff22;overflow:hidden}#nf-goal .bar i{display:block;height:100%;background:#f0b33a}
#nf-goal.done .bar i{background:#5ed37a}
#nf-mark{margin-top:6px;background:#f7e9a0;color:#2b2a1f;border-radius:4px 12px 12px 12px;padding:8px 10px;box-shadow:0 2px 8px #0005;font-size:13px}#nf-mark[hidden]{display:none}
#nf-mark .by{font-size:11px;color:#6b6648;margin-top:3px}#nf-mark .row{display:flex;gap:4px;margin-top:5px}#nf-mark button{border-radius:8px;border:1px solid #0002;background:#fff8;padding:3px 8px;font:inherit;cursor:pointer;color:inherit}
#nf-write{display:flex;gap:4px;margin-top:4px}#nf-write[hidden]{display:none}#nf-write input{flex:1;min-width:0;border-radius:9px;border:1px solid #0003;background:#f7e9a0;color:#2b2a1f;padding:6px 8px;font:inherit}
#nf-write button{border-radius:9px;border:1px solid #ffffff2a;background:rgba(27,39,51,.85);color:#f3ecd9;padding:5px 8px;font:inherit;cursor:pointer}`;
document.head.appendChild(css);
const box = $("net-box"); if (!box) return;
const goalEl = document.createElement("div"); goalEl.id = "nf-goal"; goalEl.hidden = true; box.insertBefore(goalEl, box.firstChild);
const markEl = document.createElement("div"); markEl.id = "nf-mark"; markEl.hidden = true; box.appendChild(markEl);
const writeEl = document.createElement("div"); writeEl.id = "nf-write"; writeEl.hidden = true;
writeEl.innerHTML = `<input id="nf-text" maxlength="50" placeholder="이 자리에 남길 말 (50자)" autocomplete="off"><button type="button" id="nf-post">붙이기</button>`; box.appendChild(writeEl);
for (const t of ["keydown", "keyup", "keypress"]) writeEl.addEventListener(t, e => e.stopPropagation());

/* ── 오늘의 공동 목표 ── */
let goal = null;
const fmt = (v, u) => u === "m" ? (v >= 1000 ? (v / 1000).toFixed(1) + "km" : Math.round(v) + "m") : v + (u || "");
function renderGoal() {
  if (!goal || N.status() !== "online") { goalEl.hidden = true; return; }
  goalEl.hidden = false; goalEl.classList.toggle("done", !!goal.done);
  goalEl.title = `오늘의 공동 목표: ${goal.name}. 내 기여 ${fmt(goal.mine, goal.unit)}, 함께한 사람 ${goal.n}명. 채우면 기여한 사람 모두 보상을 받아요.`;
  goalEl.innerHTML = `<span>🎯 ${E(goal.name)}</span><span class="bar"><i style="width:${Math.min(100, Math.round(100 * goal.val / goal.target))}%"></i></span><span>${goal.done ? "달성!" : E(fmt(goal.val, goal.unit)) + (goal.mine ? ` · 나 ${E(fmt(goal.mine, goal.unit))}` : "")}</span>`;
}
function setGoal(g) {
  if (!g) return; goal = g; renderGoal();
  const me = N.me(); if (!me || !g.done || !(g.mine > 0)) return;
  const key = me.id + ":" + g.day; if (ST.goalGot === key) return;        // 하루 한 번, 기여한 사람만
  ST.goalGot = key; saveST();
  const share = Math.min(1, g.mine / g.target), xp = 40 + Math.round(60 * share), money = 2000 + Math.round(3000 * share / 100) * 100;
  G.toast(`🎯 공동 목표 달성! "${g.name}" · ${g.n}명이 함께했어요`);
  grant({ xp, money, silent: true, note: "공동 목표 달성" });
}

/* ── 캠퍼스 포스트잇 ── */
const marks = new Map();   // id -> {m: 글 정보, sp: 그려진 표식 또는 null}
let near = null, nearKey = "";
function addMark(x) { if (!x || !x.id) return; const o = marks.get(x.id); if (o) o.m = x; else marks.set(x.id, { m: x, sp: null }); }
function dropSprite(o) { if (!o.sp) return; G.scene.remove(o.sp); try { o.sp.material.map.dispose(); o.sp.material.dispose(); } catch (e) {} o.sp = null; }
function delMark(id) { const o = marks.get(id); if (!o) return; dropSprite(o); marks.delete(id); nearKey = ""; }
function pick() {
  if (N.status() !== "online") { for (const o of marks.values()) dropSprite(o); markEl.hidden = true; near = null; nearKey = ""; return; }
  const P = G.P, list = [];
  for (const o of marks.values()) { if (N.blocked && N.blocked(o.m.byId)) { dropSprite(o); continue; } o.d = Math.hypot(o.m.x - P.x, o.m.z - P.z); if (o.d < 140) list.push(o); else dropSprite(o); }
  list.sort((a, b) => a.d - b.d);
  list.forEach((o, i) => {
    if (i >= 12) return dropSprite(o);
    if (!o.sp) { const s = G.makeLabel("📝", o.m.likes ? "♥ " + o.m.likes : ""); s.scale.multiplyScalar(0.36); s.position.set(o.m.x, G.hAt(o.m.x, o.m.z) + 1.5, o.m.z); o.sp = s; o.likes = o.m.likes; G.scene.add(s); }
    else if (o.likes !== o.m.likes) { dropSprite(o); }       // 하트 수가 바뀌면 다음 번에 다시 그린다
  });
  const n = list[0] && list[0].d < 4 && !P.inside ? list[0] : null, key = n ? n.m.id + ":" + n.m.likes : "";
  if (key === nearKey) return; nearKey = key; near = n;
  if (!n) { markEl.hidden = true; return; }
  const me = N.me(), mine = me && n.m.byId === me.id, days = Math.max(0, Math.floor((Date.now() - n.m.at) / 864e5));
  markEl.innerHTML = `<div>${E(n.m.m)}</div><div class="by">— ${E(n.m.by)} · ${days ? days + "일 전" : "오늘"}${n.m.likes ? " · ♥ " + E(n.m.likes) : ""}</div><div class="row">${mine ? `<button type="button" data-k="del">떼기</button>` : `<button type="button" data-k="like">♥ 좋아요</button>`}</div>`;
  markEl.hidden = false;
}
markEl.onclick = e => { const b = e.target.closest("button[data-k]"); if (!b || !near) return; send({ t: b.dataset.k === "del" ? "markDel" : "markLike", id: near.m.id }); };
// 쓰기 버튼: 이모트 줄 끝에 📝
const row = box.querySelector(".net-emote");
if (row) { const b = document.createElement("button"); b.type = "button"; b.id = "nf-open"; b.textContent = "📝"; b.title = "이 자리에 포스트잇 붙이기"; b.setAttribute("aria-label", "이 자리에 포스트잇 붙이기"); row.appendChild(b);
  b.addEventListener("click", e => { e.stopPropagation(); if (G.P.inside) return G.toast("포스트잇은 건물 밖에서 붙일 수 있어요"); writeEl.hidden = !writeEl.hidden; if (!writeEl.hidden) $("nf-text").focus(); }); }
const post = () => { const i = $("nf-text"), v = i.value.trim(); if (!v) return; send({ t: "mark", m: v }); i.value = ""; writeEl.hidden = true; i.blur(); };
$("nf-post").onclick = post; $("nf-text").addEventListener("keydown", e => { if (e.key === "Enter") post(); else if (e.key === "Escape") { writeEl.hidden = true; e.target.blur(); } });

N.on("msg", m => {
  switch (m.t) {
    case "welcome": if (m.marks) { const keep = new Set(m.marks.map(x => x.id)); for (const id of [...marks.keys()]) if (!keep.has(id)) delMark(id); m.marks.forEach(addMark); } setGoal(m.goal); break;
    case "saved": case "goalDone": setGoal(m.goal); break;
    case "mark": addMark(m.mark); break;
    case "markGone": delMark(m.id); break;
    case "markLike": { const o = marks.get(m.id); if (o) { o.m.likes = m.likes; const me = N.me(); if (me && o.m.byId === me.id) G.toast(`♥ 내 포스트잇에 하트가 달렸어요 (${m.likes})`); } break; }
  }
});
N.on("status", () => { renderGoal(); if (N.status() !== "online") writeEl.hidden = true; });
setInterval(pick, 600);
window.__netfun = { goal: () => goal, marks: () => [...marks.values()].map(o => o.m), _pick: pick };
})(0);
