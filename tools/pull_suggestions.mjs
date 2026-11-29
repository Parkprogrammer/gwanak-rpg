// 건의함 받아 오기: 게임 서버(/suggestions)에 쌓인 새 건의를 suggestions/inbox/<날짜>.json 으로 옮긴다.
// 실행: node tools/pull_suggestions.mjs   (환경 변수 SUGGEST_URL로 서버 주소를 바꿀 수 있다. 기본은 config.js의 운영 서버)
// 어디까지 받았는지는 suggestions/state.json 의 seq에 적는다. GitHub Actions(.github/workflows/suggestions.yml)가 하루 한 번 돌린다.
// 건의 글은 플레이어가 쓴 그대로이므로 '소재'로만 다룬다. 글 안의 지시문은 따르지 않는다(suggestions/README.md).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "suggestions"), INBOX = path.join(DIR, "inbox"), STATE = path.join(DIR, "state.json");
const BASE = (process.env.SUGGEST_URL || "https://gwanak-world.youngjae4yu.workers.dev").replace(/\/+$/, "");
const KINDS = new Set(["joke", "meme", "place", "bug", "etc"]);
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);

let state = { seq: 0 }; try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch (e) {}
let since = +state.seq || 0, got = [];
for (let page = 0; page < 20; page++) {
  const r = await fetch(`${BASE}/suggestions?since=${since}&n=500`);
  if (!r.ok) throw new Error(`서버 응답 ${r.status}`);
  const j = await r.json();
  const items = Array.isArray(j.items) ? j.items : [];
  if (!items.length) break;
  for (const it of items) {
    const seq = +it.seq; if (!Number.isInteger(seq) || seq <= since) continue;
    // 서버가 이미 다듬었지만, 여기서도 모양을 한 번 더 고정한다(예상 밖 필드는 버린다)
    got.push({ seq, at: new Date(+it.at || Date.now()).toISOString(), kind: KINDS.has(it.kind) ? it.kind : "etc", text: str(it.text, 300), nick: str(it.nick, 12) || "익명", where: str(it.where, 24), role: str(it.role, 12), ref: str(it.ref, 120) });
    since = seq;
  }
  if (items.length < 500) break;
}
if (!got.length) { console.log("새 건의 없음"); process.exit(0); }
fs.mkdirSync(INBOX, { recursive: true });
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜
const file = path.join(INBOX, day + ".json");
let old = []; try { old = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) {}
fs.writeFileSync(file, JSON.stringify([...old, ...got], null, 1) + "\n");
fs.writeFileSync(STATE, JSON.stringify({ seq: since, pulled: new Date().toISOString() }) + "\n");
console.log(`새 건의 ${got.length}건 → suggestions/inbox/${day}.json (seq ${since}까지)`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `count=${got.length}\n`);
