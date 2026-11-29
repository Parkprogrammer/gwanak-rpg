/* 관악 상주 월드 (Gwanak persistent world) — 서버 핵심 로직.
   실행 환경과 무관한 순수 JS. node.js(ws)와 worker.js(Cloudflare Durable Object)가 이 파일을 감싼다.

   생각:
   - 캐릭터는 이름으로 서버에 저장된다. 학번+비밀번호 또는 비밀 토큰(브라우저에 보관)으로 다시 접속한다.
   - 접속하지 않은 캐릭터도 월드에 남아, 자기 역할 일정(sched)대로 캠퍼스를 오간다.
     위치 계산은 일정과 시각만으로 정해지는 결정적 계산이라 서버는 일정만 저장하고,
     각 브라우저가 같은 규칙으로 걸어 다니게 그린다(net.js offlinePos).
   - 다른 플레이어가 부재중 캐릭터를 만나면(인사·쪽지) 그 캐릭터의 일기에 쌓이고,
     주인이 돌아오면 "부재중 일기"와 보상으로 받는다.
   - 공동 이벤트는 한국 시간 기준 일정으로 모두에게 같다: 매시 :20/:50 공동 보스, :00/:30 번개 모임.
   - 채널: 캐릭터 저장소는 하나, 실시간(위치·채팅·이모트·공동 보스)은 채널별로 나눈다.
     한 채널 최대 CH_CAP명, 자동 배정은 자리가 남은 가장 붐비는 채널(같이 노는 맛).
   - 운영: 신고(3명 이상이 24시간 안에 신고하면 1시간 채팅 금지)·개인 차단(서버에 저장, 기기 무관),
     관리자 공지·채팅 금지·정지·이름 바꾸기·삭제(ADMIN_KEY가 있을 때 /admin), 본인 이름 바꾸기(7일에 한 번)·캐릭터 삭제.
   - 학번: 서버가 겹치지 않게 발급하거나, 학생이 자기 학번을 직접 넣을 수 있다(sidOwn).
     직접 넣은 학번은 다른 사람에게 "2023-1****"처럼 가려서 보여 주고, 본인에게만 전체를 준다.

   store 인터페이스: async get(k), async put(k,v), async list(prefix) -> [[k,v],...], async del(k)(없으면 put(k,null))
   conn 인터페이스: send(str), close(), 그리고 서버가 붙이는 conn.st 상태.
*/
const VERSION = 2;
const MAX_SAVE = 96 * 1024;           // 세이브 JSON 최대 크기
const AOI = 260;                      // 위치를 전달할 반경(m)
const NEAR_CHAT = 70;                 // 근처 채팅 반경(m)
const MAX_LIST = 240;                 // 접속 때 내려주는 캐릭터 수
const CH_CAP = 40;                    // 채널 하나 최대 인원
const MAX_CH = 30;                    // 채널 번호 상한
const RENAME_EVERY = 7 * 864e5;       // 본인 이름 바꾸기 간격
const SID_EVERY = 30 * 864e5;         // 본인 학번 바꾸기 간격
const REPORT_N = 3, REPORT_WIN = 864e5, AUTO_MUTE = 60 * 60e3;
const ROLES = ["student", "grad", "prof", "staff", "hiker", "driver", "cat", "cook", "rider", "guard", "duck", "president", "exchange", "gosi", "alum", "visitor", "resident", "pungsu"];
// 총장(president)은 권능이 많은 디버그 캐릭터: 순위에서 빼고, 공동 보스 피해는 보통 사람 상한으로 둔다(권능은 각자 화면 안에서만)
const DEBUG_ROLES = new Set(["president"]);
// 총장 비밀번호 기본값: 원문 대신 PBKDF2-SHA256(10만 번) 해시만 둔다(공개 저장소). 서버 시크릿 PRESIDENT_KEY가 있으면 그것이 우선.
const PRES_HASH = { salt: "6284e567e0a0a1a9976a43a4", it: 100000, h: "ad8bf5ce30a29c431e771a040e0ed99613071423e8f86aac65e2deafcabbbaa2" };
async function pbkdf2(key, salt, it) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: it }, k, 256));
}

const BAD = ["시발", "씨발", "씨바", "병신", "좆", "존나", "개새", "미친놈", "니미", "엠창", "느금", "fuck", "shit", "bitch", "썅", "지랄"];
const RESERVED = ["관리자", "운영자", "admin", "gm", "운영", "system", "시스템", "총장"];
const REASONS = { abuse: "욕설·괴롭힘", spam: "도배", name: "불쾌한 이름", cheat: "부정행위", privacy: "개인정보 노출", etc: "기타" };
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

/* 학번(신분 번호): 서울대 학번처럼 "입학연도-5자리". 서버가 발급할 때는 첫 자리로 신분을 나눈다(게임 안의 약속).
   1 학부생, 2 대학원생, 3 교환학생, 4 동문, 5 교수, 6 교직원·지킴이, 7 셔틀 기사·조리원·라이더, 8 등산객·고시생·견학생·주민(방문증), 9 고양이·오리·풍수사
   학생이 직접 넣는 학번(sidOwn)은 이 약속을 따르지 않아도 된다. */
const SID_HEAD = { student: 1, grad: 2, prof: 5, staff: 6, driver: 7, cook: 7, hiker: 8, cat: 9, rider: 7, guard: 6, duck: 9, president: 0, exchange: 3, alum: 4, gosi: 8, visitor: 8, resident: 8, pungsu: 9 };
const SID_LABEL = { student: "학번", grad: "학번", prof: "교번", staff: "사번", driver: "사번", cook: "사번", hiker: "방문증", cat: "명찰", rider: "사번", guard: "사번", duck: "명찰", president: "임명번호", exchange: "학번", alum: "동문 번호", gosi: "방문증", visitor: "방문증", resident: "방문증", pungsu: "부적 번호" };
const SID_RE = /^(19|20)\d{2}-\d{5}$/;
const normSid = s => clampStr(s, 12).replace(/\s/g, "").replace(/^(\d{4})(\d{5})$/, "$1-$2");
function validOwnSid(s) {
  s = normSid(s);
  if (!SID_RE.test(s)) return [null, "학번은 2023-12345 모양(입학연도 4자리-숫자 5자리)으로 넣어 주세요."];
  const y = +s.slice(0, 4), cy = kst().y;
  if (y < 1946 || y > cy + 1) return [null, `입학연도는 1946~${cy + 1} 사이여야 해요.`];
  if (/^\d{4}-(\d)\1{4}$/.test(s)) return [null, "그 학번은 쓸 수 없어요."];
  return [s, null];
}
const maskSid = s => s ? s.slice(0, 6) + "****" : s;
// 같은 이름끼리 구분하는 짧은 꼬리표: 게임 학번이면 뒤 4자리, 직접 넣은 학번이면 id에서 만든 4글자(진짜 학번을 드러내지 않게)
const tagOf = c => c.sidOwn || !c.sid ? (hash(c.id).toString(36) + "0000").slice(0, 4) : c.sid.slice(-4);
const validPin = p => typeof p === "string" && /^\d{4,6}$/.test(p) && !/^(\d)\1+$/.test(p) && !["1234", "12345", "123456", "4321", "0000"].includes(p);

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
    this.byName = new Map();     // 소문자 이름 -> Set(id). 이름은 겹쳐도 된다(학번·꼬리표로 구분)
    this.bySid = new Map();      // 학번 -> id
    this.fails = new Map();      // 학번 -> {n, until} 비밀번호 틀린 횟수
    this.ready = null;
    this.bosses = new Map();     // 채널 -> 현재 공동 보스
    this.meetup = null;          // 현재 번개 모임(모든 채널 공통 장소·시간)
    this.log = opts.log || (() => {});
    this.adminKey = opts.adminKey || "";
    this.presKey = opts.presidentKey || "";   // 총장 비밀번호(PRESIDENT_KEY 시크릿). 없으면 PRES_HASH와 비교
    this.presFail = new Map();   // 연결별 실패 + 전체 실패
    this.presFailAll = { n: 0, until: 0 };
    this.adminFail = { n: 0, until: 0 };
    this.chatLogs = new Map();   // 채널 -> 최근 전체 채팅 30개(새 접속자에게)
    this.notice = null;          // 관리자 공지 {m, until, at}
    this.reports = [];           // 최근 신고 200개
  }
  async init() {
    if (!this.ready) this.ready = (async () => {
      for (const [, c] of await this.store.list("c:")) { if (c && c.id) { this.chars.set(c.id, c); this.nameAdd(c); if (c.sid) this.bySid.set(c.sid, c.id); } }
      // 학번이 없던 옛 캐릭터에게 학번을 준다
      for (const c of this.chars.values()) if (!c.sid) { c.sid = this.newSid(c.role, c.created); this.bySid.set(c.sid, c.id); await this.persist(c); }
      try { this.notice = (await this.store.get("meta:notice")) || null; } catch (e) {}
      try { this.reports = (await this.store.get("meta:reports")) || []; } catch (e) {}
      this.log(`world: ${this.chars.size} characters loaded`);
    })();
    return this.ready;
  }
  async persist(c) { await this.store.put("c:" + c.id, c); }
  nameAdd(c) { const k = c.name.toLowerCase(); if (!this.byName.has(k)) this.byName.set(k, new Set()); this.byName.get(k).add(c.id); }
  nameDel(c) { const k = c.name.toLowerCase(), s = this.byName.get(k); if (s) { s.delete(c.id); if (!s.size) this.byName.delete(k); } }
  nameCount(n) { const s = this.byName.get(String(n).toLowerCase()); return s ? s.size : 0; }
  async unstore(k) { if (this.store.del) await this.store.del(k); else await this.store.put(k, null); }
  newSid(role, at) {
    const y = new Date((at || now()) + KST).getUTCFullYear(), head = SID_HEAD[role] ?? 1;
    for (let i = 0; i < 2000; i++) { const n = head * 10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 10000); const s = `${y}-${String(n).padStart(5, "0")}`; if (!this.bySid.has(s)) return s; }
    for (let n = head * 10000; n < head * 10000 + 10000; n++) { const s = `${y}-${n}`; if (!this.bySid.has(s)) return s; }
    return `${y + 1}-${head}0000`;
  }
  tokOk(c, h) { return c && (c.tokH === h || (c.toks || []).includes(h)); }
  async issueTok(c) { const secret = randHex(16), h = await sha(secret); c.toks = [h, ...(c.toks || []).filter(x => x !== h)].slice(0, 6); return c.id + "." + secret; }
  async pinOk(c, pin) { return !!(c && c.pinH && c.pinH === await sha(c.pinSalt + ":" + String(pin || ""))); }

  /* 공개용 캐릭터 정보(다른 사람에게 보이는 것) */
  pub(c, online) {
    const ch = online ? this.chOf(c.id) : 0;
    return { id: c.id, name: c.name, role: c.role, roleName: c.roleName, rank: c.rank, lv: c.lv, title: c.title, look: c.look, home: c.home,
      sched: c.sched, pos: c.pos, inside: c.inside || null, lastSeen: c.lastSeen, online: !!online, ch: ch || 0, likes: c.likes || 0,
      debug: DEBUG_ROLES.has(c.role) || undefined, sid: c.sidOwn ? maskSid(c.sid) : c.sid, sidOwn: !!c.sidOwn, tag: tagOf(c), dup: this.nameCount(c.name) > 1, sidLabel: SID_LABEL[c.role] || "학번", dept: c.dept || "", created: c.created };
  }
  mine(c) { return { ...this.pub(c, true), presOk: !!c.presOk, sid: c.sid, save: c.save || null, saveAt: c.saveAt || 0, hasPin: !!c.pinH, blocks: c.blocks || [], renameAt: (c.renamedAt || 0) + RENAME_EVERY, sidAt: (c.sidAt || 0) + SID_EVERY, mutedUntil: c.mutedUntil || 0 }; }

  /* ── 연결 ── */
  open(conn) { conn.st = { id: null, ch: 1, x: 0, z: 0, inside: null, last: {}, n: 0 }; this.conns.add(conn); }
  async close(conn) {
    this.conns.delete(conn);
    const id = conn.st && conn.st.id; if (!id) return;
    if ([...this.conns].some(k => k.st.id === id)) return;   // 같은 캐릭터의 다른 탭이 남음
    const c = this.chars.get(id); if (!c) return;
    c.lastSeen = now(); c.pos = { x: conn.st.x, z: conn.st.z }; c.inside = conn.st.inside; await this.persist(c);
    this.bcast({ t: "leave", id, char: this.pub(c, false) });
  }
  chOf(id) { for (const k of this.conns) if (k.st.id === id) return k.st.ch; return 0; }
  online(id) { return this.chOf(id) > 0; }
  onlineCount(ch) { return new Set([...this.conns].filter(k => !ch || k.st.ch === ch).map(k => k.st.id).filter(Boolean)).size; }
  channels() {
    const m = new Map(); const seen = new Set();
    for (const k of this.conns) if (k.st.id && !seen.has(k.st.id)) { seen.add(k.st.id); m.set(k.st.ch, (m.get(k.st.ch) || 0) + 1); }
    if (!m.size) m.set(1, 0);
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([ch, n]) => ({ ch, n, cap: CH_CAP }));
  }
  pickCh(want, id) {
    const cur = id && this.chOf(id); if (cur) return cur;          // 같은 캐릭터의 다른 탭과 같은 채널
    const list = this.channels(), n = ch => (list.find(x => x.ch === ch) || { n: 0 }).n;
    want = num(want, 0, MAX_CH, 0) | 0;
    if (want && n(want) < CH_CAP) return want;
    const open = list.filter(x => x.n < CH_CAP).sort((a, b) => b.n - a.n || a.ch - b.ch);
    if (open.length) return open[0].ch;
    for (let ch = 1; ch <= MAX_CH; ch++) if (!list.some(x => x.ch === ch)) return ch;
    return list.sort((a, b) => a.n - b.n)[0].ch;
  }
  blocked(a, b) { const c = this.chars.get(a); return !!(c && c.blocks && c.blocks.includes(b)); }
  bcast(m, except, filter) { const s = JSON.stringify(m); for (const k of this.conns) if (k !== except && k.st.id && (!filter || filter(k))) try { k.send(s); } catch (e) {} }
  bcastCh(ch, m, except, filter) { return this.bcast(m, except, k => k.st.ch === ch && (!filter || filter(k))); }
  rate(conn, kind, ms) { const t = now(), l = conn.st.last[kind] || 0; if (t - l < ms) return false; conn.st.last[kind] = t; return true; }
  noticePub() { const n = this.notice; return n && (!n.until || n.until > now()) ? { m: n.m, until: n.until, at: n.at } : null; }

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
        const [n, err] = validName(m.name); const dup = n ? this.nameCount(n) : 0; return send({ t: "names", name: m.name, ok: !!n, dup, err });
      }
      case "sidCheck": { // 직접 넣을 학번 확인
        if (!this.rate(conn, "sidCheck", 400)) return;
        const [s, err] = validOwnSid(m.sid); return send({ t: "sidCheck", sid: m.sid, ok: !!s && !this.bySid.has(s), err: err || (s && this.bySid.has(s) ? "이미 등록된 학번이에요." : null) });
      }
      case "chans": return send({ t: "chans", list: this.channels(), ch: conn.st.ch });
      case "presKey": return this.presAuth(conn, m, send);
      case "ping": return send({ t: "pong", at: now(), c: m.c });
    }
    if (!me) return send({ t: "err", code: "no_char", msg: "먼저 캐릭터를 만들어 주세요." });
    const ch = conn.st.ch;
    switch (m.t) {
      case "p": { // 위치(초당 최대 ~8)
        if (!this.rate(conn, "p", 110)) return;
        conn.st.x = num(m.x, -3000, 3000); conn.st.z = num(m.z, -3000, 3000); conn.st.inside = m.in ? clampStr(m.in, 30) : null;
        const o = { t: "p", id: me.id, x: Math.round(conn.st.x * 10) / 10, z: Math.round(conn.st.z * 10) / 10, y: Math.round(num(m.y, -10, 10) * 100) / 100, in: conn.st.inside, mv: m.mv ? 1 : 0, r: m.r ? 1 : 0 };
        const X = conn.st.x, Z = conn.st.z;
        return this.bcastCh(ch, o, conn, k => Math.abs(k.st.x - X) < AOI && Math.abs(k.st.z - Z) < AOI);
      }
      case "chat": {
        if (me.mutedUntil > now()) return send({ t: "err", code: "muted", msg: `채팅이 ${Math.ceil((me.mutedUntil - now()) / 60000)}분 동안 막혀 있어요.` });
        if (!this.rate(conn, "chat", 1200)) return send({ t: "err", code: "slow", msg: "채팅이 너무 빨라요." });
        const txt = clean(clampStr(m.m, 90)); if (!txt) return;
        // 같은 말 반복(도배) 막기
        if (conn.st.lastMsg === txt && now() - (conn.st.lastMsgAt || 0) < 15000) return send({ t: "err", code: "slow", msg: "같은 말을 반복하고 있어요." });
        conn.st.lastMsg = txt; conn.st.lastMsgAt = now();
        const scope = m.scope === "near" ? "near" : "all";
        const o = { t: "chat", id: me.id, name: me.name, tag: tagOf(me), dup: this.nameCount(me.name) > 1, title: me.title || "", m: txt, scope, x: conn.st.x, z: conn.st.z, at: now(), ch };
        const ok = k => !this.blocked(k.st.id, me.id);
        if (scope === "all") { const log = this.chatLogs.get(ch) || []; log.push(o); if (log.length > 30) log.shift(); this.chatLogs.set(ch, log); return this.bcastCh(ch, o, null, ok); }
        const X = conn.st.x, Z = conn.st.z; return this.bcastCh(ch, o, null, k => ok(k) && Math.hypot(k.st.x - X, k.st.z - Z) < NEAR_CHAT);
      }
      case "emote": {
        if (!this.rate(conn, "emote", 700)) return;
        const e = clampStr(m.e, 4); if (!e) return;
        const X = conn.st.x, Z = conn.st.z;
        return this.bcastCh(ch, { t: "emote", id: me.id, e, to: m.to ? clampStr(m.to, 40) : null }, null, k => !this.blocked(k.st.id, me.id) && Math.hypot(k.st.x - X, k.st.z - Z) < AOI);
      }
      case "save": return this.save(conn, me, m, send);
      case "meet": case "note": case "like": return this.visit(conn, me, m, send);
      case "hit": return this.hit(conn, me, m, send);
      case "board": return send({ t: "board", top: this.board() });
      case "pin": { // 비밀번호 바꾸기(이미 있으면 지금 비밀번호 확인)
        if (me.pinH && m.old != null && !(await this.pinOk(me, m.old))) return send({ t: "err", code: "bad_pin", msg: "지금 비밀번호가 맞지 않아요." });
        if (!validPin(m.pin)) return send({ t: "err", code: "bad_pin", msg: "비밀번호는 숫자 4~6자리(같은 숫자 반복·1234 제외)로 정해 주세요." });
        me.pinSalt = randHex(8); me.pinH = await sha(me.pinSalt + ":" + m.pin); await this.persist(me); return send({ t: "ok", msg: "비밀번호를 바꿨어요." });
      }
      case "who": { const c = this.chars.get(clampStr(m.id, 40)); return c && send({ t: "char", char: this.pub(c, this.online(c.id)) }); }
      case "block": return this.block(conn, me, m, send);
      case "report": return this.report(conn, me, m, send);
      case "rename": return this.rename(conn, me, m, send);
      case "setSid": return this.setSid(conn, me, m, send);
      case "delete": return this.selfDelete(conn, me, m, send);
    }
  }

  async hello(conn, m, send) {
    let c = null;
    if (m.tok && typeof m.tok === "string") {
      const [id, secret] = m.tok.split(".");
      const r = this.chars.get(id);
      if (r && this.tokOk(r, await sha(secret || ""))) c = r;
      else send({ t: "err", code: "bad_token", msg: "저장된 캐릭터를 찾지 못했어요. 새로 만들거나 학번으로 불러와 주세요." });
    }
    if (c && c.banned) { send({ t: "err", code: "banned", msg: `이용이 정지된 캐릭터예요.${c.banWhy ? " (" + c.banWhy + ")" : ""}` }); c = null; }
    conn.st.ch = this.pickCh(m.ch, c && c.id);
    if (c) { conn.st.id = c.id; conn.st.x = c.pos ? c.pos.x : 0; conn.st.z = c.pos ? c.pos.z : 0; this.ensureBoss(conn.st.ch, true); }
    const ch = conn.st.ch;
    const list = [...this.chars.values()].filter(x => !x.banned && (!c || x.id !== c.id)).sort((a, b) => b.lastSeen - a.lastSeen).slice(0, MAX_LIST).map(x => this.pub(x, this.online(x.id)));
    const base = { t: "welcome", v: VERSION, now: now(), ch, chans: this.channels(), chars: list, online: this.onlineCount(), total: this.chars.size, boss: this.bossPub(ch),
      meetup: this.meetup && { ...this.meetup, at: undefined }, chat: (this.chatLogs.get(ch) || []).filter(x => !c || !this.blocked(c.id, x.id)).slice(-15), top: this.board(), notice: this.noticePub() };
    if (!c) return send({ ...base, you: null });
    const diary = this.diary(c);
    c.lastSeen = now(); c.meets = []; c.notes = []; await this.persist(c);
    send({ ...base, you: this.mine(c), diary });
    this.bcast({ t: "join", char: this.pub(c, true) }, conn);
  }

  /* 학번 + 비밀번호로 불러오기. 5번 틀리면 10분 잠금 */
  async login(conn, m, send) {
    if (!this.rate(conn, "login", 1500)) return send({ t: "err", code: "slow", msg: "잠시 후 다시 시도해 주세요." });
    const sid = normSid(m.sid);
    if (!SID_RE.test(sid)) return send({ t: "err", code: "bad_login", msg: "학번은 2026-12345 모양으로 넣어 주세요." });
    const f = this.fails.get(sid) || { n: 0, until: 0 };
    if (f.until > now()) return send({ t: "err", code: "locked", msg: `비밀번호를 여러 번 틀려서 ${Math.ceil((f.until - now()) / 60000)}분 뒤에 다시 할 수 있어요.` });
    const c = this.chars.get(this.bySid.get(sid));
    if (!c || !(await this.pinOk(c, m.pin))) {
      f.n++; if (f.n >= 5) { f.n = 0; f.until = now() + 10 * 60e3; } this.fails.set(sid, f);
      return send({ t: "err", code: "bad_login", msg: "학번이나 비밀번호가 맞지 않아요." });
    }
    if (c.banned) return send({ t: "err", code: "banned", msg: "이용이 정지된 캐릭터예요." });
    this.fails.delete(sid);
    const tok = await this.issueTok(c); await this.persist(c);
    send({ t: "login", tok, name: c.name, sid: c.sid });
  }

  async create(conn, m, send) {
    if (!this.rate(conn, "create", 3000)) return send({ t: "err", code: "slow", msg: "잠시 후 다시 시도해 주세요." });
    const [name, err] = validName(m.name); if (!name) return send({ t: "err", code: "bad_name", msg: err });
    if (!validPin(m.pin)) return send({ t: "err", code: "bad_pin", msg: "비밀번호는 숫자 4~6자리(같은 숫자 반복·1234 제외)로 정해 주세요." });
    let role = ROLES.includes(m.role) ? m.role : "student";
    if (DEBUG_ROLES.has(role) && !conn.st.pres) return send({ t: "err", code: "need_pres", msg: "총장은 총장 비밀번호를 먼저 넣어야 만들 수 있어요." });
    let sid, sidOwn = false;
    if (m.sid) {  // 학생이 자기 학번을 직접 넣음
      const [s, e] = validOwnSid(m.sid); if (!s) return send({ t: "err", code: "bad_sid", msg: e });
      if (this.bySid.has(s)) return send({ t: "err", code: "sid_taken", msg: "이미 등록된 학번이에요. 본인 학번인데 다른 캐릭터가 쓰고 있으면 신고해 주세요." });
      sid = s; sidOwn = true;
    } else sid = this.newSid(role);
    const id = "c" + randHex(6), pinSalt = randHex(8);
    const c = { id, name, sid, sidOwn, pinSalt, pinH: await sha(pinSalt + ":" + m.pin), dept: clampStr(m.dept, 20), role, roleName: clampStr(m.roleName, 12), rank: clampStr(m.rank, 16), lv: 1, title: "", look: sanitizeLook(m.look),
      home: clampStr(m.home, 30), sched: sanitizeSched(m.sched), pos: { x: num(m.x, -3000, 3000), z: num(m.z, -3000, 3000) }, created: now(), lastSeen: now(),
      meets: [], notes: [], likes: 0, save: null, saveAt: 0, blocks: [], presOk: DEBUG_ROLES.has(role) || undefined };
    const tok = await this.issueTok(c);
    this.chars.set(id, c); this.nameAdd(c); this.bySid.set(sid, id); await this.persist(c);
    conn.st.id = id; conn.st.x = c.pos.x; conn.st.z = c.pos.z;
    this.ensureBoss(conn.st.ch, true);
    send({ t: "created", tok, you: this.mine(c), boss: this.bossPub(conn.st.ch) });
    this.bcast({ t: "join", char: this.pub(c, true), fresh: true }, conn);
  }

  async save(conn, c, m, send) {
    if (!this.rate(conn, "save", 8000)) return;
    const p = m.pub || {};
    if (p.role && ROLES.includes(p.role) && (!DEBUG_ROLES.has(p.role) || c.presOk || conn.st.pres)) { c.role = p.role; if (DEBUG_ROLES.has(p.role)) c.presOk = true; }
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
    this.bcast({ t: "char", char: this.pub(c, true) }, conn);
  }

  /* 부재중 캐릭터 만나기: 인사(meet), 쪽지(note), 좋아요(like). 나를 차단한 사람에게는 조용히 무시 */
  async visit(conn, me, m, send) {
    const c = this.chars.get(clampStr(m.id, 40)); if (!c || c.id === me.id) return;
    const key = m.t + ":" + c.id; if (!this.rate(conn, key, m.t === "meet" ? 20 * 60e3 : 4000)) return;
    const where = clampStr(m.where, 24);
    if (this.blocked(c.id, me.id)) { if (m.t !== "meet") send({ t: "ok", msg: m.t === "note" ? `${c.name}님에게 쪽지를 남겼어요.` : `${c.name}님에게 하트를 보냈어요.` }); return; }
    if (m.t === "note") {
      if (me.mutedUntil > now()) return send({ t: "err", code: "muted", msg: "지금은 쪽지를 보낼 수 없어요." });
      const txt = clean(clampStr(m.m, 80)); if (!txt) return;
      c.notes = (c.notes || []).slice(-9); c.notes.push({ by: me.name, byId: me.id, m: txt, where, at: now() });
      send({ t: "ok", msg: `${c.name}님에게 쪽지를 남겼어요.` });
    } else if (m.t === "like") {
      c.likes = (c.likes || 0) + 1; (c.meets = c.meets || []).push({ by: me.name, byId: me.id, k: "like", where, at: now() });
      send({ t: "ok", msg: `${c.name}님에게 하트를 보냈어요.` });
    } else {
      (c.meets = c.meets || []).push({ by: me.name, byId: me.id, k: "meet", where, at: now() });
    }
    if (c.meets && c.meets.length > 20) c.meets = c.meets.slice(-20);
    await this.persist(c);
    if (this.online(c.id)) this.bcast({ t: "visit", k: m.t, to: c.id, by: me.name, byId: me.id, m: m.t === "note" ? c.notes[c.notes.length - 1].m : null }, null, k => k.st.id === c.id);
  }

  /* 부재중 일기: 비운 시간 동안 일정대로 지낸 일 + 만난 사람 + 쪽지 */
  diary(c) {
    const t0 = c.lastSeen || now(), t1 = now(), hrs = Math.min(72, (t1 - t0) / 3.6e6);
    if (hrs < 0.25 && !(c.notes && c.notes.length)) return null;
    const lines = [], rnd = (i) => hash(c.id + ":" + i + ":" + Math.floor(t0 / 3.6e6));
    const sched = c.sched && c.sched.length ? c.sched : [];
    const evs = [];
    for (let t = t0; t < t1 && evs.length < 200; t += 3600e3) {
      const k = kst(t);
      for (const s of sched) if (s.h === k.h) evs.push({ at: t, s, k });
    }
    const pickN = Math.min(4, evs.length), seen = new Set();
    for (let i = 0; i < pickN; i++) { const e = evs[rnd(i) % evs.length]; if (seen.has(e)) continue; seen.add(e);
      lines.push({ at: e.at, k: "do", m: `${e.k.mo}/${e.k.d} ${pad(e.s.h)}:${pad(e.s.m)} · ${e.s.b}에서 ${e.s.what || "시간을 보냈다"}` }); }
    lines.sort((a, b) => a.at - b.at);
    const SMALL = ["자하연 오리에게 눈인사를 했다", "셔틀을 한 대 놓쳤다", "학식 메뉴를 보고 한숨을 쉬었다", "도서관 자리 맡기에 성공했다", "버들골에서 낮잠을 잤다", "고양이 한 마리가 따라왔다", "비가 와서 우산을 빌렸다", "중도 앞 계단에서 친구를 만났다",
      "공대 폭포 앞에서 사진을 찍었다", "자판기에서 음료가 두 개 나왔다", "관악산 쪽에서 바람이 불어왔다", "길 잃은 신입생에게 길을 알려 줬다"];
    if (hrs > 1) lines.push({ at: t1, k: "small", m: SMALL[rnd(99) % SMALL.length] });
    const blk = id => id && (c.blocks || []).includes(id);
    for (const x of (c.meets || [])) if (!blk(x.byId)) lines.push({ at: x.at, k: x.k, m: x.k === "like" ? `${x.by}님이 하트를 보냈다 ♥` : `${x.by}님이 ${x.where || "캠퍼스"}에서 인사했다` });
    for (const x of (c.notes || [])) if (!blk(x.byId)) lines.push({ at: x.at, k: "note", m: `${x.by}님의 쪽지: "${x.m}"` });
    const meets = (c.meets || []).length, notes = (c.notes || []).length;
    const reward = { xp: Math.round(hrs * 4 + meets * 6 + notes * 4), money: Math.round(hrs * 250 / 10) * 10, steps: Math.round(hrs * 900 + (rnd(7) % 500)), hours: Math.round(hrs * 10) / 10 };
    return { from: t0, to: t1, lines: lines.slice(-14), reward };
  }

  board() {
    return [...this.chars.values()].filter(c => !c.banned && !DEBUG_ROLES.has(c.role)).sort((a, b) => (b.lv - a.lv) || ((b.xp || 0) - (a.xp || 0)) || (b.likes || 0) - (a.likes || 0)).slice(0, 10)
      .map(c => ({ id: c.id, name: c.name, tag: tagOf(c), dup: this.nameCount(c.name) > 1, lv: c.lv, title: c.title, roleName: c.roleName, likes: c.likes || 0 }));
  }

  /* 총장 비밀번호 확인: 맞으면 이 연결(과 로그인한 캐릭터)이 총장이 될 수 있다. 5번 틀리면 10분 잠금 */
  async presAuth(conn, m, send) {
    const f = this.presFail.get(conn) || { n: 0, until: 0 };
    if (f.until > now() || this.presFailAll.until > now()) return send({ t: "presKey", ok: false, msg: "여러 번 틀려서 잠시 뒤에 다시 할 수 있어요." });
    if (!this.rate(conn, "presKey", 1500)) return send({ t: "presKey", ok: false, msg: "잠시 후 다시 시도해 주세요." });
    const key = typeof m.key === "string" ? m.key.slice(0, 64) : "";
    const good = !!key && (this.presKey ? (await sha("p:" + key)) === (await sha("p:" + this.presKey)) : (await pbkdf2(key, PRES_HASH.salt, PRES_HASH.it)) === PRES_HASH.h);
    if (!good) {
      if (++f.n >= 5) { f.n = 0; f.until = now() + 10 * 60e3; } this.presFail.set(conn, f);
      if (++this.presFailAll.n >= 30) this.presFailAll = { n: 0, until: now() + 10 * 60e3 };
      return send({ t: "presKey", ok: false, msg: "총장 비밀번호가 맞지 않아요." });
    }
    this.presFail.delete(conn); conn.st.pres = true;
    const me = conn.st.id && this.chars.get(conn.st.id); if (me) { me.presOk = true; await this.persist(me); }
    this.log("president auth ok");
    send({ t: "presKey", ok: true, msg: "총장 권한이 확인됐어요." });
  }

  /* ── 운영: 차단·신고·이름·학번·삭제 ── */
  async block(conn, me, m, send) {
    const id = clampStr(m.id, 40), c = this.chars.get(id); if (!c || id === me.id) return;
    const set = new Set(me.blocks || []);
    if (m.on === false) set.delete(id); else set.add(id);
    me.blocks = [...set].slice(-200); await this.persist(me);
    send({ t: "blocks", blocks: me.blocks, msg: m.on === false ? `${c.name}님 차단을 풀었어요.` : `${c.name}님을 차단했어요. 채팅·이모트·쪽지가 보이지 않아요.` });
  }
  async report(conn, me, m, send) {
    if (!this.rate(conn, "report", 10000)) return send({ t: "err", code: "slow", msg: "신고는 잠시 후 다시 할 수 있어요." });
    const c = this.chars.get(clampStr(m.id, 40)); if (!c || c.id === me.id) return;
    const why = REASONS[m.why] ? m.why : "etc", txt = clampStr(m.m, 120);
    const r = { at: now(), by: me.id, byName: me.name, id: c.id, name: c.name, why, m: txt, ch: conn.st.ch };
    this.reports.push(r); if (this.reports.length > 200) this.reports = this.reports.slice(-200);
    await this.store.put("meta:reports", this.reports);
    c.rep = (c.rep || []).filter(x => now() - x.at < REPORT_WIN && x.by !== me.id); c.rep.push({ by: me.id, at: now(), why });
    let auto = false;
    if (new Set(c.rep.map(x => x.by)).size >= REPORT_N && !(c.mutedUntil > now())) {
      c.mutedUntil = now() + AUTO_MUTE; auto = true; c.rep = [];
      this.log(`auto-mute ${c.name} (${c.id})`);
      this.bcast({ t: "err", code: "muted", msg: "여러 사람의 신고로 1시간 동안 채팅이 막혔어요." }, null, k => k.st.id === c.id);
    }
    await this.persist(c);
    send({ t: "reported", id: c.id, msg: `신고를 접수했어요. (${REASONS[why]})${auto ? " 여러 신고가 모여 그 캐릭터의 채팅을 잠시 막았어요." : ""}` });
  }
  async renameChar(c, name) {
    this.nameDel(c);
    c.oldNames = [c.name, ...(c.oldNames || [])].slice(0, 5); c.name = name; c.renamedAt = now();
    this.nameAdd(c); await this.persist(c);
    this.bcast({ t: "char", char: this.pub(c, this.online(c.id)) });
  }
  async rename(conn, me, m, send) {
    if (!this.rate(conn, "rename", 3000)) return;
    if ((me.renamedAt || 0) + RENAME_EVERY > now()) return send({ t: "err", code: "rename_wait", msg: `이름은 7일에 한 번 바꿀 수 있어요. (${new Date(me.renamedAt + RENAME_EVERY + KST).toISOString().slice(5, 16).replace("T", " ")} 이후)` });
    const [name, err] = validName(m.name); if (!name) return send({ t: "err", code: "bad_name", msg: err });
    if (me.pinH && !(await this.pinOk(me, m.pin))) return send({ t: "err", code: "bad_pin", msg: "비밀번호가 맞지 않아요." });
    await this.renameChar(me, name);
    send({ t: "renamed", name, you: this.mine(me) });
  }
  async setSid(conn, me, m, send) {
    if (!this.rate(conn, "setSid", 3000)) return;
    if (me.sidOwn && (me.sidAt || 0) + SID_EVERY > now()) return send({ t: "err", code: "sid_wait", msg: "직접 넣은 학번은 30일에 한 번 바꿀 수 있어요." });
    if (me.pinH && !(await this.pinOk(me, m.pin))) return send({ t: "err", code: "bad_pin", msg: "비밀번호가 맞지 않아요." });
    let s;
    if (m.sid === "auto") s = this.newSid(me.role);   // 다시 서버가 정한 학번으로
    else { const [v, e] = validOwnSid(m.sid); if (!v) return send({ t: "err", code: "bad_sid", msg: e }); s = v;
      if (this.bySid.has(s) && this.bySid.get(s) !== me.id) return send({ t: "err", code: "sid_taken", msg: "이미 등록된 학번이에요. 본인 학번인데 다른 캐릭터가 쓰고 있으면 신고해 주세요." }); }
    this.bySid.delete(me.sid); me.sid = s; me.sidOwn = m.sid !== "auto"; me.sidAt = now(); this.bySid.set(s, me.id);
    await this.persist(me);
    send({ t: "sidSet", sid: s, sidOwn: me.sidOwn, you: this.mine(me) });
    this.bcast({ t: "char", char: this.pub(me, true) }, conn);
  }
  async removeChar(c, why) {
    this.chars.delete(c.id); this.nameDel(c); if (c.sid) this.bySid.delete(c.sid);
    await this.unstore("c:" + c.id);
    for (const k of this.conns) if (k.st.id === c.id) { try { k.send(JSON.stringify({ t: "deleted", msg: why || "캐릭터를 지웠어요." })); } catch (e) {} k.st.id = null; }
    this.bcast({ t: "gone", id: c.id });
  }
  async selfDelete(conn, me, m, send) {
    if (!this.rate(conn, "delete", 3000)) return;
    const ok = me.pinH ? await this.pinOk(me, m.pin) : clampStr(m.confirm, 12) === me.name;
    if (!ok) return send({ t: "err", code: "bad_pin", msg: me.pinH ? "비밀번호가 맞지 않아요." : "확인용으로 캐릭터 이름을 정확히 넣어 주세요." });
    this.log(`self-delete ${me.name} (${me.id})`);
    await this.removeChar(me, "캐릭터와 서버 세이브를 지웠어요. 그동안 고마웠어요!");
  }

  /* ── 관리자 (ADMIN_KEY 필요). worker/node의 POST /admin 이 부른다 ── */
  async admin(key, a) {
    await this.init();
    if (!this.adminKey) return { status: 503, body: { ok: false, msg: "ADMIN_KEY가 설정되지 않았어요." } };
    if (this.adminFail.until > now()) return { status: 429, body: { ok: false, msg: "잠시 후 다시 시도해 주세요." } };
    if (typeof key !== "string" || (await sha("k:" + key)) !== (await sha("k:" + this.adminKey))) {
      if (++this.adminFail.n >= 5) { this.adminFail = { n: 0, until: now() + 5 * 60e3 }; }
      return { status: 401, body: { ok: false, msg: "관리자 키가 맞지 않아요." } };
    }
    this.adminFail.n = 0;
    a = a && typeof a === "object" ? a : {};
    const find = q => { q = clampStr(q, 40); if (!q) return null; const byN = this.byName.get(q.toLowerCase()); return this.chars.get(q) || this.chars.get(this.bySid.get(normSid(q))) || (byN && byN.size === 1 ? this.chars.get([...byN][0]) : null); };
    const info = c => ({ ...this.pub(c, this.online(c.id)), sid: c.sid, banned: !!c.banned, banWhy: c.banWhy || "", mutedUntil: c.mutedUntil || 0, oldNames: c.oldNames || [], reports: this.reports.filter(r => r.id === c.id).length });
    const ok = (o = {}) => ({ status: 200, body: { ok: true, ...o } });
    const need = () => { const c = find(a.id || a.q); if (!c) throw { status: 404, body: { ok: false, msg: this.nameCount(a.id || a.q) > 1 ? "같은 이름이 여러 명이에요. id나 학번으로 지정해 주세요." : "캐릭터를 찾지 못했어요." } }; return c; };
    this.log(`admin op ${a.op}`);
    try {
      switch (a.op) {
        case "stats": return ok({ online: this.onlineCount(), total: this.chars.size, channels: this.channels(), notice: this.noticePub(), reports: this.reports.length, banned: [...this.chars.values()].filter(c => c.banned).length });
        case "notice": {
          const m = clampStr(a.m, 200);
          this.notice = m ? { m, at: now(), until: a.mins ? now() + num(a.mins, 1, 60 * 24 * 30) * 60e3 : 0 } : null;
          await this.store.put("meta:notice", this.notice);
          this.bcast({ t: "notice", notice: this.noticePub() });
          return ok({ notice: this.noticePub() });
        }
        case "reports": return ok({ reports: this.reports.slice(-num(a.n, 1, 200, 50)).reverse() });
        case "clearReports": this.reports = []; await this.store.put("meta:reports", []); return ok();
        case "find": { const q = clampStr(a.q, 40).toLowerCase(); const r = [...this.chars.values()].filter(c => c.id === a.q || c.sid === normSid(a.q) || c.name.toLowerCase().includes(q)).slice(0, 30).map(info); return ok({ chars: r }); }
        case "mute": { const c = need(); c.mutedUntil = num(a.mins, 0, 60 * 24 * 30, 60) ? now() + num(a.mins, 0, 60 * 24 * 30, 60) * 60e3 : 0; await this.persist(c);
          if (c.mutedUntil) this.bcast({ t: "err", code: "muted", msg: `운영자가 채팅을 ${Math.round((c.mutedUntil - now()) / 60000)}분 동안 막았어요.` }, null, k => k.st.id === c.id); return ok({ char: info(c) }); }
        case "ban": { const c = need(); c.banned = a.on !== false; c.banWhy = clampStr(a.why, 60); await this.persist(c);
          if (c.banned) for (const k of [...this.conns]) if (k.st.id === c.id) { try { k.send(JSON.stringify({ t: "err", code: "banned", msg: "이용이 정지됐어요." + (c.banWhy ? " (" + c.banWhy + ")" : "") })); } catch (e) {} k.close(); }
          return ok({ char: info(c) }); }
        case "kick": { const c = need(); for (const k of [...this.conns]) if (k.st.id === c.id) k.close(); return ok(); }
        case "rename": { const c = need(); const [name, err] = validName(a.name); if (!name) return { status: 400, body: { ok: false, msg: err } };
          await this.renameChar(c, name); c.renamedAt = 0; await this.persist(c); return ok({ char: info(c) }); }
        case "freeSid": { const c = need(); this.bySid.delete(c.sid); c.sid = this.newSid(c.role); c.sidOwn = false; this.bySid.set(c.sid, c.id); await this.persist(c); return ok({ char: info(c) }); }
        case "delete": { const c = need(); await this.removeChar(c, "운영자가 캐릭터를 지웠어요."); return ok(); }
        default: return { status: 400, body: { ok: false, msg: "op: stats|notice|reports|clearReports|find|mute|ban|kick|rename|freeSid|delete" } };
      }
    } catch (e) { if (e && e.status) return e; throw e; }
  }

  /* ── 공동 이벤트 (한국 시간 기준, 모두에게 같다) ── */
  bossWindow(k) { return (k.m >= 20 && k.m < 30) || k.m >= 50; }
  ensureBoss(ch, quiet) {
    const t = now(), k = kst(t); if (!this.bossWindow(k)) return;
    const slot = Math.floor((t + KST) / 1800e3), bid = "b" + slot, cur = this.bosses.get(ch);
    if (cur && cur.id === bid) return;
    const b = BOSSES[hash(bid) % BOSSES.length], n = Math.max(1, this.onlineCount(ch));
    const max = Math.round(b.hp * (0.6 + 0.4 * n));
    this.bosses.set(ch, { id: bid, k: b.k, name: b.name, spot: SPOTS[hash(bid + "s") % SPOTS.length], hp: max, max, until: t + ((k.m >= 50 ? 60 : 30) - k.m) * 60e3, hit: {}, ch });
    if (!quiet) this.bcastCh(ch, { t: "boss", boss: this.bossPub(ch) });
  }
  tick() {
    const t = now(), k = kst(t), slot = Math.floor((t + KST) / 1800e3);   // 30분 칸
    // 공동 보스: 매시 20분, 50분에 10분간. 사람이 있는 채널마다 하나씩
    if (this.bossWindow(k)) {
      const chs = new Set([...this.conns].filter(c => c.st.id).map(c => c.st.ch));
      for (const ch of chs) this.ensureBoss(ch);
    } else if (this.bosses.size) {
      for (const [ch, b] of this.bosses) if (b.hp > 0) this.bcastCh(ch, { t: "bossEnd", id: b.id, win: false });
      this.bosses.clear();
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
    if (this.notice && this.notice.until && this.notice.until < t) { this.notice = null; this.store.put("meta:notice", null); }
  }
  bossPub(ch) { const b = this.bosses.get(ch); return b && { id: b.id, k: b.k, name: b.name, spot: b.spot, hp: b.hp, max: b.max, until: b.until, ch }; }
  hit(conn, me, m, send) {
    const ch = conn.st.ch, b = this.bosses.get(ch); if (!b || b.id !== m.id || b.hp <= 0) return;
    if (!this.rate(conn, "hit", 280)) return;
    const d = num(m.d, 1, 40, 5) | 0;
    b.hp = Math.max(0, b.hp - d); b.hit[me.id] = (b.hit[me.id] || 0) + d;
    if (b.hp <= 0) {
      const rank = Object.entries(b.hit).sort((p, q) => q[1] - p[1]).map(([id, dmg]) => ({ id, name: (this.chars.get(id) || {}).name || "?", dmg }));
      this.bcastCh(ch, { t: "bossDown", id: b.id, name: b.name, k: b.k, rank: rank.slice(0, 10), n: rank.length });
    } else {
      // 체력 갱신은 0.4초에 한 번만 채널 모두에게
      const tt = now(); if (!b.lastB || tt - b.lastB > 400) { b.lastB = tt; this.bcastCh(ch, { t: "bossHp", id: b.id, hp: b.hp, max: b.max, by: me.name, d }); }
    }
  }
}

export const _test = { pbkdf2, PRES_HASH, tagOf, validName, kst, clean, sanitizeSched, validPin, SID_RE, validOwnSid, maskSid, CH_CAP };
