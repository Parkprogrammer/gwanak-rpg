#!/usr/bin/env node
// 정기 운영 알림 (GitHub Actions .github/workflows/ops.yml 이 부른다, AI 없이 도는 스크립트)
//   node tools/ops_check.mjs usage   서버 사용량 확인. 무료 한도 70% 넘거나 서버가 답이 없으면 이슈로 알림
//   node tools/ops_check.mjs brief   아침 브리핑. 지난 24시간 커밋, 배포, 서버, 버그, 건의함, 놀이 평가를 이슈 하나로
//   --dry 를 붙이면 이슈를 만들지 않고 화면에 찍기만 한다(로컬 확인용).
// 저장소가 공개라 이슈도 공개다: 건의 원문, 닉네임, 키, 관리자 정보는 넣지 않는다(개수만).
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const mode = process.argv[2];
const DRY = process.argv.includes("--dry") || !process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPOSITORY || "yj-yu/gwanak-rpg";
const TOKEN = process.env.GITHUB_TOKEN || "";
const THRESHOLD = Number(process.env.USAGE_ALERT_PCT || 70);

function serverBase() {
  if (process.env.GWANAK_HTTP) return process.env.GWANAK_HTTP.replace(/\/$/, "");
  const cfg = readFileSync("config.js", "utf8");
  const m = cfg.match(/GWANAK_SERVER\s*=[^\n]*?(wss?:\/\/[^"'`\s<>]+)/);
  if (!m) throw new Error("config.js 에서 서버 주소를 못 찾음");
  return m[1].replace(/^ws/, "http").replace(/\/ws$/, "");
}

async function getJSON(url, opt = {}) {
  const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}`);
  return r.json();
}

async function gh(path, method = "GET", body) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`GitHub ${method} ${path} HTTP ${r.status}: ${await r.text()}`);
  return r.json();
}

async function openBotIssues(prefix) {
  if (DRY) return [];
  const list = await gh(`/issues?state=open&creator=${encodeURIComponent("github-actions[bot]")}&per_page=100`);
  return list.filter((i) => !i.pull_request && i.title.startsWith(prefix));
}

async function post(title, body, { closePrefix, commentIfOpen } = {}) {
  if (DRY) {
    console.log(`# ${title}\n\n${body}`);
    return;
  }
  const same = (await openBotIssues(title)).find((i) => i.title === title);
  if (same && commentIfOpen) {
    await gh(`/issues/${same.number}/comments`, "POST", { body });
    console.log(`이슈 #${same.number}에 댓글`);
    return;
  }
  if (same) return console.log(`이미 있음 #${same.number}`);
  if (closePrefix) {
    for (const old of await openBotIssues(closePrefix)) {
      await gh(`/issues/${old.number}`, "PATCH", { state: "closed", state_reason: "completed" });
    }
  }
  const made = await gh(`/issues`, "POST", { title, body });
  console.log(`이슈 #${made.number} 만듦`);
}

const kst = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
const pctOf = (req, limit) => Math.round((req / limit) * 1000) / 10;

async function health() {
  try {
    return { ok: true, h: await getJSON(`${serverBase()}/health`) };
  } catch (e) {
    return { ok: false, err: String(e.message || e) };
  }
}

async function usage() {
  const r = await health();
  if (!r.ok) {
    // 한 번 실패는 흔들림일 수 있어 30초 뒤 한 번 더 본다
    await new Promise((s) => setTimeout(s, 30000));
    const again = await health();
    if (!again.ok) {
      return post(`서버 응답 없음 ${kst().slice(0, 10)}`, `${kst()} KST, \`/health\` 두 번 실패: ${again.err}\n\nCloudflare 대시보드에서 Worker 상태를 확인해 주세요. 그동안 게임은 혼자 하기로 돌아갑니다.`, { commentIfOpen: true });
    }
    r.h = again.h;
  }
  const u = r.h.usage || {};
  const limit = u.limit || 100000;
  const today = u.pct ?? pctOf(u.req || 0, limit);
  const prev = u.prev ? pctOf(u.prev.req || 0, limit) : 0;
  const line = `오늘(${u.day}, UTC) 요청 ${u.req ?? "?"}건 ${today}%, 어제(${u.prev?.day ?? "?"}) ${u.prev?.req ?? "?"}건 ${prev}%, 접속 ${r.h.online ?? "?"}명`;
  console.log(line);
  if (Math.max(today, prev) < THRESHOLD) return;
  const day = today >= THRESHOLD ? u.day : u.prev.day;
  await post(
    `서버 사용량 경고 ${day}`,
    `${kst()} KST 기준 무료 한도(하루 ${limit.toLocaleString()}건)의 ${THRESHOLD}%를 넘었습니다.\n\n- ${line}\n- 하루는 UTC 기준(한국 시간 09:00에 바뀜)\n\n할 수 있는 것(HANDOFF.md 3-1, 8절): 유료 요금제(월 5달러) 전환, 또는 \`net.js\`의 \`SEND_MS\`(위치 전송 간격) 늘리기.`,
    { commentIfOpen: true }
  );
}

function sh(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function openBugs() {
  if (!existsSync("BUGS.md")) return [];
  const t = readFileSync("BUGS.md", "utf8");
  const a = t.indexOf("## 열린 버그"), b = t.indexOf("## 지난 버그");
  if (a < 0) return [];
  return t
    .slice(a, b > a ? b : undefined)
    .split("\n")
    .filter((l) => /^\| BUG-\d+/.test(l))
    .map((l) => {
      const c = l.split("|").map((s) => s.trim());
      return { id: c[1], sev: c[2], what: c[3].replace(/`/g, "").slice(0, 60), state: c[6] || "" };
    });
}

function inbox() {
  const dir = "suggestions/inbox";
  if (!existsSync(dir)) return { files: 0, n: 0, kinds: {} };
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const kinds = {};
  let n = 0;
  for (const f of files) {
    try {
      for (const s of JSON.parse(readFileSync(`${dir}/${f}`, "utf8"))) {
        n++;
        kinds[s.kind || "etc"] = (kinds[s.kind || "etc"] || 0) + 1;
      }
    } catch {}
  }
  return { files: files.length, n, kinds };
}

function lastHourly() {
  const p = "project/memory/hourly-log.md";
  if (!existsSync(p)) return null;
  const t = readFileSync(p, "utf8");
  const m = t.match(/^## .+$/m);
  return m ? m[0].slice(3) : null;
}

async function lastRun(file) {
  if (DRY) return null;
  try {
    const r = await gh(`/actions/workflows/${file}/runs?branch=main&per_page=1`);
    const x = r.workflow_runs?.[0];
    return x ? `${x.conclusion || x.status} (${kst(new Date(x.updated_at))} KST)` : "기록 없음";
  } catch {
    return "확인 못 함";
  }
}

async function brief() {
  const date = kst().slice(0, 10);
  const out = [`${kst()} KST 기준. 자동 생성(tools/ops_check.mjs), AI 판단 없음.`, ""];

  const commits = sh(`git log origin/main --since="24 hours ago" --no-merges --pretty="%h %s"`) || sh(`git log --since="24 hours ago" --no-merges --pretty="%h %s"`);
  const cl = commits ? commits.split("\n") : [];
  out.push(`## 지난 24시간 커밋 ${cl.length}개`);
  out.push(...(cl.length ? cl.slice(0, 25).map((l) => `- ${l}`) : ["- 없음"]));
  if (cl.length > 25) out.push(`- 그 밖에 ${cl.length - 25}개`);
  out.push("");

  out.push("## 배포와 정기 Action");
  out.push(`- Pages 배포: ${(await lastRun("pages.yml")) ?? "(dry)"}`);
  out.push(`- 건의함 받아 오기: ${(await lastRun("suggestions.yml")) ?? "(dry)"}`);
  out.push("");

  const r = await health();
  out.push("## 서버");
  if (!r.ok) out.push(`- ⚠️ /health 실패: ${r.err}`);
  else {
    const h = r.h, u = h.usage || {};
    const limit = u.limit || 100000;
    out.push(`- 버전 v${h.v ?? "?"}, build ${h.build ?? "?"}, 지금 접속 ${h.online ?? "?"}명, 캐릭터 ${h.total ?? "?"}명, 채널 ${h.channels ?? "?"}`);
    out.push(`- 요청: 오늘(${u.day}) ${u.req ?? "?"}건 ${u.pct ?? "?"}%, 어제 ${u.prev?.req ?? "?"}건 ${u.prev ? pctOf(u.prev.req, limit) : "?"}% (무료 한도 하루 ${limit.toLocaleString()}건, 경고 ${THRESHOLD}%)`);
  }
  try {
    const rates = (await getJSON(`${serverBase()}/rates`)).rates || {};
    const bad = Object.entries(rates).filter(([, v]) => v.down > v.up).map(([k, v]) => `${k} 👍${v.up} 👎${v.down}`);
    out.push(`- 놀이 평가: ${Object.keys(rates).length}종에 표, 싫어요가 더 많은 것 ${bad.length ? bad.join(", ") : "없음"}`);
  } catch {
    out.push("- 놀이 평가: 확인 못 함");
  }
  out.push("");

  const bugs = openBugs();
  out.push(`## 열린 버그 ${bugs.length}개 (BUGS.md)`);
  out.push(...(bugs.length ? bugs.map((b) => `- ${b.id} ${b.sev} ${b.what}${b.state ? ` [${b.state}]` : ""}`) : ["- 없음"]));
  out.push("");

  const ib = inbox();
  const kinds = Object.entries(ib.kinds).map(([k, v]) => `${k} ${v}`).join(", ");
  out.push("## 건의함");
  out.push(`- 아직 안 읽은 inbox: 파일 ${ib.files}개, 건의 ${ib.n}건${kinds ? ` (${kinds})` : ""}. 다음 밈과 건의 정리(월, 목) 때 처리`);
  out.push("");

  const hl = lastHourly();
  out.push("## 자가 개선");
  out.push(`- 마지막 기록: ${hl || "없음"} (project/memory/hourly-log.md)`);
  out.push("- 작업 문구: project/memory/scheduled-tasks.md");

  await post(`아침 브리핑 ${date}`, out.join("\n"), { closePrefix: "아침 브리핑 " });
}

if (mode === "usage") await usage();
else if (mode === "brief") await brief();
else {
  console.error("쓰는 법: node tools/ops_check.mjs usage|brief [--dry]");
  process.exit(2);
}
