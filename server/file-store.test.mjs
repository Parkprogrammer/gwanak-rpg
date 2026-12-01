// Real Node server, temporary legacy JSON database, deterministic disk failure and slow rename.
import assert from "node:assert/strict";
import { once } from "node:events";
import { fork } from "node:child_process";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const work = await mkdtemp(path.join(tmpdir(), "gwanak-store-"));
const data = path.join(work, "data.json");
const hook = path.join(work, "disk-test.mjs");
const legacySaves = Object.fromEntries(Array.from({length: 96}, (_, i) => [
  's:계정"' + i, { at: i + 1, s: JSON.stringify({ memo: '산길 🌳 "동행"\n'.repeat(300), xp: i }) },
]));
await writeFile(data, JSON.stringify({ ...legacySaves, "meta:rateIds": ["existing"], "rate:existing": { up: 3, down: 0 } }));
await writeFile(hook, `
import fs from "node:fs";
import http from "node:http";
import { once } from "node:events";
let running = false, oldSaveEncodes = 0;
const stringify = JSON.stringify;
JSON.stringify = (value, ...options) => {
  if (running && value && typeof value === "object") {
    for (const key of Object.keys(value)) if (key.startsWith('s:계정')) oldSaveEncodes++;
    if (typeof value.s === 'string' && value.s.includes('동행')) oldSaveEncodes++;
  }
  return stringify(value, ...options);
};
const listen = http.Server.prototype.listen;
http.Server.prototype.listen = function(port, callback) {
  running = true;
  return listen.call(this, port, "127.0.0.1", callback);
};
const rename = fs.promises.rename;
let tries = 0;
fs.promises.rename = async (from, to) => {
  if (!process.env.GWANAK_TEST_DISK_FAILURE) return rename(from, to);
  if (++tries === 1) throw Error("temporary test disk failure");
  if (tries === 2) { process.send({ phase: "retry", oldSaveEncodes }); await once(process, "message"); }
  return rename(from, to);
};
`);
let child;
async function start(injectFailure) {
  child = fork(fileURLToPath(new URL("./node.js", import.meta.url)), [], {
    env: { ...process.env, PORT: "0", DATA: data, GWANAK_TEST_DISK_FAILURE: injectFailure ? "1" : "" },
    stdio: ["ignore", "pipe", "pipe", "ipc"], execArgv: ["--import", hook],
  });
  let stdout = "";
  for await (const chunk of child.stdout) {
    stdout += chunk.toString();
    const match = /gwanak world on :(\d+)/.exec(stdout);
    if (match) return "http://127.0.0.1:" + match[1];
  }
  assert.fail("Server stopped before listening");
}
async function vote(origin, id) {
  const res = await fetch(origin + "/rate", { method: "POST", body: JSON.stringify({ id, v: 1 }) });
  assert.equal(res.status, 200);
}
try {
  const origin = await start(true);
  const retried = once(child, "message", { signal: AbortSignal.timeout(12000) });
  await vote(origin, "first");
  const [retry] = await retried;
  assert.equal(retry.phase, "retry");
  assert.equal(retry.oldSaveEncodes, 0, "unmodified saved games must not be re-encoded during either snapshot");
  // No new input was needed to retry. Accept a second mutation while the old rename is held.
  await vote(origin, "second");
  const exited = once(child, "exit", { signal: AbortSignal.timeout(5000) });
  child.kill("SIGTERM");
  await sleep(50);
  child.send("finish old rename");
  assert.deepEqual(await exited, [0, null]);
  const saved = JSON.parse(await readFile(data, "utf8"));
  assert.deepEqual(saved["meta:rateIds"], ["existing", "first", "second"]);
  for (const [key, value] of Object.entries(legacySaves)) assert.deepEqual(saved[key], value);
  const restarted = await start(false);
  const { rates } = await (await fetch(restarted + "/rates")).json();
  assert.deepEqual(rates, { existing: { up: 3, down: 0 }, first: { up: 1, down: 0 }, second: { up: 1, down: 0 } });
  const stopped = once(child, "exit");
  child.kill("SIGTERM");
  await stopped;
  console.log("96 legacy saves retained, zero unchanged save encodes, automatic retry, in-flight shutdown and restart passed");
} finally {
  if (child && child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  await rm(work, { recursive: true, force: true });
}
