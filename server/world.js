/* 관악 상주 월드 (Gwanak persistent world) — 서버 핵심 로직.
   실행 환경과 무관한 순수 JS. node.js(ws)와 worker.js(Cloudflare Durable Object)가 이 파일을 감싼다.

   생각:
   - 캐릭터는 이름으로 서버에 저장된다. 비밀 토큰(브라우저에 보관)으로 다시 접속한다.
   - 접속하지 않은 캐릭터도 월드에 남아, 자기 역할 일정(sched)대로 캠퍼스를 오간다.
     위치 계산은 일정과 시각만으로 정해지는 결정적 계산이라 서버는 일정만 저장하고,
     각 브라우저가 같은 규칙으로 걸어 다니게 그린다(net.js offlinePos).
   - 다른 플레이어가 부재중 캐릭터를 만나면(인사·쪽지) 그 캐릭터의 일기에 쌓이고,
     주인이 돌아오면 "부재중 일기"와 보상으로 받는다.
   - 공동 이벤트는 한국 시간 기준 일정으로 모두에게 같다: 매시 :20/:50 공동 보스, :00/:30 번개 모임.

   store 인터페이스: async get(k), async put(k,v), async list(prefix) -> [[k,v],...]
   conn 인터페이스: send(obj), close(), 그리고 서버가 붙이는 conn.st 상태.
*/
const VERSION = 1;
const MAX_SAVE = 96 * 1024;           // 세이브 JSON 최대 크기
const AOI = 260;                      // 위치를 전달할 반경(m)
const NEAR_CHAT = 70;                 // 근처 채팅 반경(m)
const MAX_LIST = 240;                 // 접속 때 내려주는 캐릭터 수
const ROLES = ["student", "grad", "prof", "staff", "hiker", "driver", "cat", "cook", "rider", "guard", "duck"];

const BAD = ["시발", "씨발", "씨바", "병신", "좆", "존나", "개새", "미친놈", "니미", "엠창", "느금", "fuck", "shit", "bitch", "썅", "지랄"];
const RESERVED = ["관리자", "운영자", "admin", "gm", "운영", "system", "시스템", "총장"];
const BOSSES = [
  { k: "midterm", name: "중간고사 괴물", hp: 400 },
  { k: "deadline", name: "마감 리퍼", hp: 380 },
  { k: "queue", name: "학식 줄 드래곤", hp: 420 },
  { k: "shuttle", name: "셔틀 대기열 히드라", hp: 450 },
  { k: "storm", name: "과제 폭풍", hp: 360 },
  { k: "wifi", name: "와이파이 끊김 유령", hp: 340 },
];
// 장소 이름만 서버가 정하고 좌표는 클라이언트가 지도에서 찾는다(net.js PLACES)
const SPOTS = ["중앙도서관", "학생회관", "자하연", "버들골", "정문", "잔디광장", "공대 폭포", "관악사"];

const now = () => Date.now();
const KST = 9 * 3600e3;
const kst = (t = now()) => { const d = new Date(t + KST); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), m: d.getUTCMinutes(), wd: d.getUTCDay() }; };
const pad = n => String(n).padStart(2, "0");
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const clampStr = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "").trim().slice(0, n);
const num = (v, lo, hi, d = 0) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const clean = s => { let o = s; for (const w of BAD) o = o.split(w).join("♡".repeat(Math.min(3, w.length))); return o; };

function hex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join(""); }
function randHex(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); }
async function sha(s) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }

function validName(n) {
  n = clampStr(n, 12).replace(/\s+/g, " ");
  if (n.length < 2) return [null, "이름은 2~12자로 지어 주세요."];
  if (!/^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9_ .-]+$/.test(n)) return [null, "이름에는 한글·영문·숫자·_ . - 만 쓸 수 있어요."];
  const low = n.toLowerCase().replace(/\s/g, "");
  if (BAD.some(w => low.includes(w)) || RESERVED.some(w => low.includes(w))) return [null, "그 이름은 쓸 수 없어요."];
  return [n, null];
}

/* 학번(신분 번호): 서울대 학번처럼 "입학연도-5자리". 첫 자리로 신분을 나눈다(게임 안의 약속).
   1 학부생, 2 대학원생, 5 교수, 6 교직원, 7 셔틀 기사·식당 조리사, 8 등산객(방문증), 9 고양이(명찰) */
const SID_HEAD = { student: 1, grad: 2, prof: 5, staff: 6, driver: 7, cook: 7, hiker: 8, cat: 9, rider: 7, guard: 6, duck: 9 };
const SID_LABEL = { student: "학번", grad: "학번", prof: "교번", staff: "사번", driver: "사번", cook: "사번", hiker: "방문증", cat: "명찰", rider: "사번", guard: "사번", duck: "명찰" };
const SID_RE = /^(19|20)\d{2}-\d{5}$/;
const validPin = p => typeof p === "string" && /^\d{4,6}$/.test(p) && !/^(\d)\1+$/.test(p) && !["1234", "12345", "123456", "4321", "0000"].includes(p);

// 공개용 캐릭터 정보(다른 사람에게 보이는 것)
function pub(c, online) {
  return { id: c.id, name: c.name, role: c.role, roleName: c.roleName, rank: c.rank, lv: c.lv, title: c.title, look: c.look, home: c.home,
    sched: c.sched, pos: c.pos, inside: c.inside || null, lastSeen: c.lastSeen, online: !!online, likes: c.likes || 0, sid: c.sid, sidLabel: SID_LABEL[c.role] || "학번", dept: c.dept || "", created: c.created };
}

function sanitizeSched(a) {
  if (!Array.isArray(a)) return [];
  return a.slice(0, 10).map(s => ({ h: num(s && s.h, 0, 23) | 0, m: num(s && s.m, 0, 59) | 0, b: clampStr(s && s.b, 30), what: clampStr(s && s.what, 16) }))
    .filter(s => s.b).sort((p, q) => p.h * 60 + p.m - (q.h * 60 + q.m));
}
function sanitizeLook(l) {
  l = l && typeof l === "object" ? l : {};
  const col = v => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v)) ? v : null;
  const o = { body: col(l.body) || "#3f6fb5", hair: col(l.hair) || "#2b2118", hat: clampStr(l.hat, 12), acc: clampStr(l.acc, 12) };
  // 꾸미기(custom.js): 색은 #rrggbb, 종류는 짧은 영문 id만 받는다
  for (const k of ["skin", "top", "bot", "shoe", "hatc", "packc", "accc"]) { const v = col(l[k]); if (v) o[k] = v; }
  for (const k of ["kind", "hs", "fit", "face", "back", "hand", "bt", "foot", "neck", "pet", "fx"]) { if (typeof l[k] === "string" && /^[a-z0-9]{1,12}$/.test(l[k])) o[k] = l[k]; }
  if (typeof l.h === "number" && l.h >= 0.85 && l.h <= 1.15) o.h = Math.round(l.h * 100) / 100;
  if (typeof l.w === "number" && l.w >= 0.85 && l.w <= 1.2) o.w = Math.round(l.w * 100) / 100;
  return o;
}

export class World {
  constructor(store, opts = {}) {
    this.store = store;
    this.conns = new Set();
    this.chars = new Map();      // id -> record (메모리 캐시)
    this.byName = new Map();     // 소문자 이름 -> id
    this.bySid = new Map();      // 학번 -> id
    this.fails = new Map();      // 학번 -> {n, until} 비밀번호 틀린 횟수
    this.ready = null;
    this.boss = null;            // 현재 공동 보스
    this.meetup = null;          // 현재 번개 모임
    this.log = opts.log || (() => {});
    this.chatLog = [];           // 최근 전체 채팅 30개(새 접속자에게)
  }
  async init() {
    if (!this.ready) this.ready = (async () => {
      for (const [, c] of await this.store.list("c:")) { if (c && c.id) { this.chars.set(c.id, c); this.byName.set(c.name.toLowerCase(), c.id); if (c.sid) this.bySid.set(c.sid, c.id); } }
      // 학번이 없던 옛 캐릭터에게 학번을 준다
      for (const c of this.chars.values()) if (!c.sid) { c.sid = this.newSid(c.role, c.created); this.bySid.set(c.sid, c.id); await this.persist(c); }
      this.log(`world: ${this.chars.size} characters loaded`);
    })();
    return this.ready;
  }
  async persist(c) { await this.store.put("c:" + c.id, c); }
  newSid(role, at) {
    const y = new Date((at || now()) + KST).getUTCFullYear(), head = SID_HEAD[role] || 1;
    for (let i = 0; i < 2000; i++) { const n = head * 10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 10000); const s = `${y}-${String(n).padStart(5, "0")}`; if (!this.bySid.has(s)) return s; }
    for (let n = head * 10000; n < head * 10000 + 10000; n++) { const s = `${y}-${n}`; if (!this.bySid.has(s)) return s; }
    return `${y + 1}-${head}0000`;
  }
  tokOk(c, h) { return c && (c.tokH === h || (c.toks || []).includes(h)); }
  async issueTok(c) { const secret = randHex(16), h = await sha(secret); c.toks = [h, ...(c.toks || []).filter(x => x !== h)].slice(0, 6); return c.id + "." + secret; }

  /* ── 연결 ── */
  open(conn) { conn.st = { id: null, x: 0, z: 0, inside: null, last: {}, n: 0 }; this.conns.add(conn); }
  async close(conn) {
    this.conns.delete(conn);
    const id = conn.st && conn.st.id; if (!id) return;
    if ([...this.conns].some(k => k.st.id === id)) return;   // 같은 캐릭터의 다른 탭이 남음
    const c = this.chars.get(id); if (!c) return;
    c.lastSeen = now(); c.pos = { x: conn.st.x, z: conn.st.z }; c.inside = conn.st.inside; await this.persist(c);
    this.bcast({ t: "leave", id, char: pub(c, false) });
  }
  online(id) { for (const k of this.conns) if (k.st.id === id) return true; return false; }
  onlineCount() { return new Set([...this.conns].map(k => k.st.id).filter(Boolean)).size; }
  bcast(m, except, filter) { const s = JSON.stringify(m); for (const k of this.conns) if (k !== except && k.st.id && (!filter || filter(k))) try { k.send(s); } catch (e) {} }
  rate(conn, kind, ms) { const t = now(), l = conn.st.last[kind] || 0; if (t - l < ms) return false; conn.st.last[kind] = t; return true; }

  async message(conn, raw) {
    await this.init();
    let m; try { m = typeof raw === "string" ? JSON.parse(raw) : raw; } catch (e) { return; }
    if (!m || typeof m.t !== "string") return;
    if (++conn.st.n > 4000 && !conn.st.id) return conn.close();
    this.tick();
    const send = o => { try { conn.send(JSON.stringify(o)); } catch (e) {} };
    const me = conn.st.id ? this.chars.get(conn.st.id) : null;
    switch (m.t) {
      case "hello": return this.hello(conn, m, send);
      case "create": return this.create(conn, m, send);
      case "login": return this.login(conn, m, send);
      case "names": { // 이름 중복 확인
        const [n, err] = validName(m.name); return send({ t: "names", name: m.name, ok: !!n && !this.byName.has(n.toLowerCase()), err });
      }
    }
    if (!me) return send({ t: "err", code: "no_char", msg: "먼저 캐릭터를 만들어 주세요." });
    switch (m.t) {
      case "p": { // 위치(초당 최대 ~8)
        if (!this.rate(conn, "p", 110)) return;
        conn.st.x = num(m.x, -3000, 3000); conn.st.z = num(m.z, -3000, 3000); conn.st.inside = m.in ? clampStr(m.in, 30) : null;
        const o = { t: "p", id: me.id, x: Math.round(conn.st.x * 10) / 10, z: Math.round(conn.st.z * 10) / 10, y: Math.round(num(m.y, -10, 10) * 100) / 100, in: conn.st.inside, mv: m.mv ? 1 : 0, r: m.r ? 1 : 0 };
        const X = conn.st.x, Z = conn.st.z;
        return this.bcast(o, conn, k => Math.abs(k.st.x - X) < AOI && Math.abs(k.st.z - Z) < AOI);
      }
      case "chat": {
        if (!this.rate(conn, "chat", 1200)) return send({ t: "err", code: "slow", msg: "채팅이 너무 빨라요." });
        const txt = clean(clampStr(m.m, 90)); if (!txt) return;
        const scope = m.scope === "near" ? "near" : "all";
        const o = { t: "chat", id: me.id, name: me.name, title: me.title || "", m: txt, scope, x: conn.st.x, z: conn.st.z, at: now() };
        if (scope === "all") { this.chatLog.push(o); if (this.chatLog.length > 30) this.chatLog.shift(); return this.bcast(o); }
        const X = conn.st.x, Z = conn.st.z; return this.bcast(o, null, k => Math.hypot(k.st.x - X, k.st.z - Z) < NEAR_CHAT);
      }
      case "emote": {
        if (!this.rate(conn, "emote", 700)) return;
        const e = clampStr(m.e, 4); if (!e) return;
        const X = conn.st.x, Z = conn.st.z;
        return this.bcast({ t: "emote", id: me.id, e, to: m.to ? clampStr(m.to, 40) : null }, null, k => Math.hypot(k.st.x - X, k.st.z - Z) < AOI);
      }
      case "save": return this.save(conn, me, m, send);
      case "meet": case "note": case "like": return this.visit(conn, me, m, send);
      case "hit": return this.hit(conn, me, m, send);
      case "board": return send({ t: "board", top: this.board() });
      case "pin": { // 비밀번호 바꾸기
        if (!validPin(m.pin)) return send({ t: "err", code: "bad_pin", msg: "비밀번호는 숫자 4~6자리(같은 숫자 반복·1234 제외)로 정해 주세요." });
        me.pinSalt = randHex(8); me.pinH = await sha(me.pinSalt + ":" + m.pin); await this.persist(me); return send({ t: "ok", msg: "비밀번호를 바꿨어요." });
      }
      case "who": { const c = this.chars.get(clampStr(m.id, 40)); return c && send({ t: "char", char: pub(c, this.online(c.id)) }); }
      case "ping": return send({ t: "pong", at: now(), c: m.c });
    }
  }

  async hello(conn, m, send) {
    let c = null;
    if (m.tok && typeof m.tok === "string") {
      const [id, secret] = m.tok.split(".");
      const r = this.chars.get(id);
      if (r && this.tokOk(r, await sha(secret || ""))) c = r;
      else send({ t: "err", code: "bad_token", msg: "저장된 캐릭터를 찾지 못했어요. 새로 만들거나 복구 코드를 넣어 주세요." });
    }
    const list = [...this.chars.values()].filter(x => !c || x.id !== c.id).sort((a, b) => b.lastSeen - a.lastSeen).slice(0, MAX_LIST).map(x => pub(x, this.online(x.id)));
    const base = { t: "welcome", v: VERSION, now: now(), chars: list, online: this.onlineCount(), total: this.chars.size, boss: this.bossPub(), meetup: this.meetup && { ...this.meetup, at: undefined }, chat: this.chatLog.slice(-15), top: this.board() };
    if (!c) return send({ ...base, you: null });
    conn.st.id = c.id; conn.st.x = c.pos ? c.pos.x : 0; conn.st.z = c.pos ? c.pos.z : 0;
    const diary = this.diary(c);
    c.lastSeen = now(); c.meets = []; c.notes = []; await this.persist(c);
    send({ ...base, you: { ...pub(c, true), save: c.save || null, saveAt: c.saveAt || 0, hasPin: !!c.pinH }, diary });
    this.bcast({ t: "join", char: pub(c, true) }, conn);
  }

  /* 학번 + 비밀번호로 불러오기. 5번 틀리면 10분 잠금 */
  async login(conn, m, send) {
    if (!this.rate(conn, "login", 1500)) return send({ t: "err", code: "slow", msg: "잠시 후 다시 시도해 주세요." });
    const sid = clampStr(m.sid, 12).replace(/^(\d{4})(\d{5})$/, "$1-$2");
    if (!SID_RE.test(sid)) return send({ t: "err", code: "bad_login", msg: "학번은 2026-12345 모양으로 넣어 주세요." });
    const f = this.fails.get(sid) || { n: 0, until: 0 };
    if (f.until > now()) return send({ t: "err", code: "locked", msg: `비밀번호를 여러 번 틀려서 ${Math.ceil((f.until - now()) / 60000)}분 뒤에 다시 할 수 있어요.` });
    const c = this.chars.get(this.bySid.get(sid));
    if (!c || !c.pinH || c.pinH !== await sha(c.pinSalt + ":" + String(m.pin || ""))) {
      f.n++; if (f.n >= 5) { f.n = 0; f.until = now() + 10 * 60e3; } this.fails.set(sid, f);
      return send({ t: "err", code: "bad_login", msg: "학번이나 비밀번호가 맞지 않아요." });
    }
    this.fails.delete(sid);
    const tok = await this.issueTok(c); await this.persist(c);
    send({ t: "login", tok, name: c.name, sid: c.sid });
  }

  async create(conn, m, send) {
    if (!this.rate(conn, "create", 3000)) return send({ t: "err", code: "slow", msg: "잠시 후 다시 시도해 주세요." });
    const [name, err] = validName(m.name); if (!name) return send({ t: "err", code: "bad_name", msg: err });
    if (this.byName.has(name.toLowerCase())) return send({ t: "err", code: "taken", msg: "이미 있는 이름이에요." });
    if (!validPin(m.pin)) return send({ t: "err", code: "bad_pin", msg: "비밀번호는 숫자 4~6자리(같은 숫자 반복·1234 제외)로 정해 주세요." });
    const id = "c" + randHex(6);
    const role = ROLES.includes(m.role) ? m.role : "student";
    const sid = this.newSid(role), pinSalt = randHex(8);
    const c = { id, name, sid, pinSalt, pinH: await sha(pinSalt + ":" + m.pin), dept: clampStr(m.dept, 20), role, roleName: clampStr(m.roleName, 12), rank: clampStr(m.rank, 16), lv: 1, title: "", look: sanitizeLook(m.look),
      home: clampStr(m.home, 30), sched: sanitizeSched(m.sched), pos: { x: num(m.x, -3000, 3000), z: num(m.z, -3000, 3000) }, created: now(), lastSeen: now(),
      meets: [], notes: [], likes: 0, save: null, saveAt: 0 };
    const tok = await this.issueTok(c);
    this.chars.set(id, c); this.byName.set(name.toLowerCase(), id); this.bySid.set(sid, id); await this.persist(c);
    conn.st.id = id; conn.st.x = c.pos.x; conn.st.z = c.pos.z;
    send({ t: "created", tok, you: { ...pub(c, true), save: null, saveAt: 0, hasPin: true } });
    this.bcast({ t: "join", char: pub(c, true), fresh: true }, conn);
  }

  async save(conn, c, m, send) {
    if (!this.rate(conn, "save", 8000)) return;
    const p = m.pub || {};
    if (p.role && ROLES.includes(p.role)) c.role = p.role;
    c.roleName = clampStr(p.roleName, 12) || c.roleName; c.rank = clampStr(p.rank, 16) || c.rank;
    c.lv = num(p.level ?? p.lv, 1, 999, c.lv) | 0; c.title = clampStr(p.title, 20);
    if (p.look) c.look = sanitizeLook(p.look);
    if (p.home) c.home = clampStr(p.home, 30);
    if (p.dept) c.dept = clampStr(p.dept, 20);
    if (p.sched) c.sched = sanitizeSched(p.sched);
    if (p.pos) c.pos = { x: num(p.pos.x, -3000, 3000), z: num(p.pos.z, -3000, 3000) };
    c.xp = num(p.xp, 0, 1e9, c.xp || 0);
    if (m.blob != null) {
      const s = typeof m.blob === "string" ? m.blob : JSON.stringify(m.blob);
      if (s.length > MAX_SAVE) return send({ t: "err", code: "too_big", msg: "세이브가 너무 커요." });
      c.save = s; c.saveAt = now();
    }
    c.lastSeen = now(); await this.persist(c);
    send({ t: "saved", at: c.saveAt });
    this.bcast({ t: "char", char: pub(c, true) }, conn);
  }

  /* 부재중 캐릭터 만나기: 인사(meet), 쪽지(note), 좋아요(like) */
  async visit(conn, me, m, send) {
    const c = this.chars.get(clampStr(m.id, 40)); if (!c || c.id === me.id) return;
    const key = m.t + ":" + c.id; if (!this.rate(conn, key, m.t === "meet" ? 20 * 60e3 : 4000)) return;
    const where = clampStr(m.where, 24);
    if (m.t === "note") {
      const txt = clean(clampStr(m.m, 80)); if (!txt) return;
      c.notes = (c.notes || []).slice(-9); c.notes.push({ by: me.name, m: txt, where, at: now() });
      send({ t: "ok", msg: `${c.name}님에게 쪽지를 남겼어요.` });
    } else if (m.t === "like") {
      c.likes = (c.likes || 0) + 1; (c.meets = c.meets || []).push({ by: me.name, k: "like", where, at: now() });
      send({ t: "ok", msg: `${c.name}님에게 하트를 보냈어요.` });
    } else {
      (c.meets = c.meets || []).push({ by: me.name, k: "meet", where, at: now() });
    }
    if (c.meets && c.meets.length > 20) c.meets = c.meets.slice(-20);
    await this.persist(c);
    if (this.online(c.id)) this.bcast({ t: "visit", k: m.t, to: c.id, by: me.name, m: m.t === "note" ? c.notes[c.notes.length - 1].m : null }, null, k => k.st.id === c.id);
  }

  /* 부재중 일기: 비운 시간 동안 일정대로 지낸 일 + 만난 사람 + 쪽지 */
  diary(c) {
    const t0 = c.lastSeen || now(), t1 = now(), hrs = Math.min(72, (t1 - t0) / 3.6e6);
    if (hrs < 0.25 && !(c.notes && c.notes.length)) return null;
    const lines = [], rnd = (i) => hash(c.id + ":" + i + ":" + Math.floor(t0 / 3.6e6));
    const sched = c.sched && c.sched.length ? c.sched : [];
    // 비운 시간 동안 일정 구간을 훑어 기억에 남을 만한 일을 몇 개 고른다
    const evs = [];
    for (let t = t0; t < t1 && evs.length < 200; t += 3600e3) {
      const k = kst(t);
      for (const s of sched) if (s.h === k.h) evs.push({ at: t, s, k });
    }
    const pickN = Math.min(4, evs.length), seen = new Set();
    for (let i = 0; i < pickN; i++) { const e = evs[rnd(i) % evs.length]; if (seen.has(e)) continue; seen.add(e);
      lines.push({ at: e.at, k: "do", m: `${e.k.mo}/${e.k.d} ${pad(e.s.h)}:${pad(e.s.m)} · ${e.s.b}에서 ${e.s.what || "시간을 보냈다"}` }); }
    lines.sort((a, b) => a.at - b.at);
    const SMALL = ["자하연 오리에게 눈인사를 했다", "셔틀을 한 대 놓쳤다", "학식 메뉴를 보고 한숨을 쉬었다", "도서관 자리 맡기에 성공했다", "버들골에서 낮잠을 잤다", "고양이 한 마리가 따라왔다", "비가 와서 우산을 빌렸다", "중도 앞 계단에서 친구를 만났다"];
    if (hrs > 1) lines.push({ at: t1, k: "small", m: SMALL[rnd(99) % SMALL.length] });
    for (const x of (c.meets || [])) lines.push({ at: x.at, k: x.k, m: x.k === "like" ? `${x.by}님이 하트를 보냈다 ♥` : `${x.by}님이 ${x.where || "캠퍼스"}에서 인사했다` });
    for (const x of (c.notes || [])) lines.push({ at: x.at, k: "note", m: `${x.by}님의 쪽지: "${x.m}"` });
    const meets = (c.meets || []).length, notes = (c.notes || []).length;
    const reward = { xp: Math.round(hrs * 4 + meets * 6 + notes * 4), money: Math.round(hrs * 250 / 10) * 10, steps: Math.round(hrs * 900 + (rnd(7) % 500)), hours: Math.round(hrs * 10) / 10 };
    return { from: t0, to: t1, lines: lines.slice(-14), reward };
  }

  board() {
    return [...this.chars.values()].sort((a, b) => (b.lv - a.lv) || ((b.xp || 0) - (a.xp || 0)) || (b.likes || 0) - (a.likes || 0)).slice(0, 10)
      .map(c => ({ id: c.id, name: c.name, lv: c.lv, title: c.title, roleName: c.roleName, likes: c.likes || 0 }));
  }

  /* ── 공동 이벤트 (한국 시간 기준, 모두에게 같다) ── */
  tick() {
    const t = now(), k = kst(t), slot = Math.floor((t + KST) / 1800e3);   // 30분 칸
    // 공동 보스: 매시 20분, 50분에 10분간
    if ((k.m >= 20 && k.m < 30) || (k.m >= 50)) {
      const bid = "b" + slot;
      if (!this.boss || this.boss.id !== bid) {
        const b = BOSSES[hash(bid) % BOSSES.length], n = Math.max(1, this.onlineCount());
        const max = Math.round(b.hp * (0.6 + 0.4 * n));
        this.boss = { id: bid, k: b.k, name: b.name, spot: SPOTS[hash(bid + "s") % SPOTS.length], hp: max, max, until: t + ((k.m >= 50 ? 60 : 30) - k.m) * 60e3, hit: {} };
        this.bcast({ t: "boss", boss: this.bossPub() });
      }
    } else if (this.boss) {
      if (this.boss.hp > 0) this.bcast({ t: "bossEnd", id: this.boss.id, win: false });
      this.boss = null;
    }
    // 번개 모임: 매시 정각·30분에 열리고 10분 뒤 마감
    const mid = "m" + slot, open = k.m % 30 < 10;
    if (open && (!this.meetup || this.meetup.id !== mid)) {
      this.meetup = { id: mid, spot: SPOTS[hash(mid) % SPOTS.length], until: t + (10 - (k.m % 30)) * 60e3, at: t };
      this.bcast({ t: "meetup", meetup: this.meetup });
    } else if (!open && this.meetup && this.meetup.id === mid && !this.meetup.done) {
      this.meetup.done = true;
      this.bcast({ t: "meetupEnd", id: mid, spot: this.meetup.spot });   // 참석 판정은 각자 위치로(클라이언트), 보상은 인원수 비례
    }
  }
  bossPub() { const b = this.boss; return b && { id: b.id, k: b.k, name: b.name, spot: b.spot, hp: b.hp, max: b.max, until: b.until }; }
  hit(conn, me, m, send) {
    const b = this.boss; if (!b || b.id !== m.id || b.hp <= 0) return;
    if (!this.rate(conn, "hit", 280)) return;
    const d = num(m.d, 1, 40, 5) | 0;
    b.hp = Math.max(0, b.hp - d); b.hit[me.id] = (b.hit[me.id] || 0) + d;
    if (b.hp <= 0) {
      const rank = Object.entries(b.hit).sort((p, q) => q[1] - p[1]).map(([id, dmg]) => ({ id, name: (this.chars.get(id) || {}).name || "?", dmg }));
      this.bcast({ t: "bossDown", id: b.id, name: b.name, rank: rank.slice(0, 10), n: rank.length });
    } else {
      // 체력 갱신은 0.4초에 한 번만 모두에게
      const tt = now(); if (!b.lastB || tt - b.lastB > 400) { b.lastB = tt; this.bcast({ t: "bossHp", id: b.id, hp: b.hp, max: b.max }); }
    }
  }
}

export const _test = { validName, kst, clean, sanitizeSched, validPin, SID_RE };
