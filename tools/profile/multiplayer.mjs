// node tools/profile/multiplayer.mjs OUTPUT_DIR [BASE_SERVER_DIR CANDIDATE_SERVER_DIR]
// --soak runs 150 seconds of mixed movement, saves, chat, roster and reconnects.
// --view advertises AOI exit support and repeats the spread40 and channels96 comparisons twice.
// Install server dependencies in the server directories before running (npm ci --omit=dev).
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const script = fileURLToPath(import.meta.url);
const currentServer = fileURLToPath(new URL('../../server/', import.meta.url));
const epoch = Date.UTC(2026, 10, 30, 3, 21); // Keep every run in the same active boss window (12:21 KST).
const scenarios = [
  { name: 'dense40', players: 40, channelSize: 40 },
  { name: 'spread40', players: 40, channelSize: 40, spread: true },
  { name: 'channels96', players: 96, channelSize: 32 },
  { name: 'idle96', players: 96, channelSize: 32, idle: true },
];

async function runServer(serverDir) {
  const clockStart = performance.now();
  Date.now = () => epoch + Math.floor(performance.now() - clockStart);
  // Exercise the real adapter, but make its test listener loopback-only and let the OS allocate the port.
  const listen = http.Server.prototype.listen;
  http.Server.prototype.listen = function (_port, ready) {
    return listen.call(this, { host: '127.0.0.1', port: 0 }, () => {
      if (typeof ready === 'function') ready();
      process.send({ port: this.address().port });
    });
  };
  // Isolate synchronous JS work in the two real-time handlers; flushP includes socket submissions.
  const { World } = await import(pathToFileURL(path.join(serverDir, 'world.js')));
  let spans;
  let snapshotRenames = 0, sampler;
  const usageSamples = [];
  if (process.argv[4] === 'mixed') {
    const sync = fs.renameSync, asyncRename = fs.promises.rename;
    fs.renameSync = function (from, to) {
      const result = sync.call(this, from, to);
      if (spans && to === process.env.DATA) snapshotRenames++;
      return result;
    };
    fs.promises.rename = async function (from, to) {
      const result = await asyncRename.call(this, from, to);
      if (spans && to === process.env.DATA) snapshotRenames++;
      return result;
    };
  }
  for (const name of ['tick', 'flushP']) {
    const original = World.prototype[name];
    World.prototype[name] = function (...args) {
      if (!spans) return original.apply(this, args);
      const at = performance.now();
      try { return original.apply(this, args); }
      finally { spans[name].calls++; spans[name].ms += performance.now() - at; }
    };
  }
  const delay = monitorEventLoopDelay({ resolution: 10 });
  let cpu, start, elu;
  process.on('message', command => {
    if (command === 'start') {
      delay.enable(); delay.reset();
      spans = { tick: { calls: 0, ms: 0 }, flushP: { calls: 0, ms: 0 } };
      cpu = process.cpuUsage(); elu = performance.eventLoopUtilization(); start = performance.now();
      if (process.argv[4] === 'mixed') {
        const sample = () => {
          const used = process.cpuUsage(cpu);
          usageSamples.push({ seconds: (performance.now() - start) / 1000, rssMiB: process.memoryUsage.rss() / 1048576,
            cumulativeCpuMs: (used.user + used.system) / 1000, snapshotRenames });
        };
        sample(); sampler = setInterval(sample, 15000);
      }
      process.send('started');
    } else if (command === 'stop') {
      const measured = performance.now() - start;
      const consumed = process.cpuUsage(cpu);
      delay.disable(); clearInterval(sampler);
      process.send({ spans, snapshotRenames, usageSamples, seconds: measured / 1000, cpuMs: (consumed.user + consumed.system) / 1000,
        elu: performance.eventLoopUtilization(elu).utilization, loopP99Ms: delay.percentile(99) / 1e6, loopMaxMs: delay.max / 1e6,
        rssMiB: process.memoryUsage().rss / 1048576 });
      spans = null;
    }
  });
  await import(pathToFileURL(path.join(serverDir, 'node.js')));
}

// Same shape as the client save envelope (localStorage keys and string values), with synthetic history.
const history = Array.from({ length: 400 }, (_, i) => ({ area: i % 48, task: 'visit' + i }));
function saveBlob(peer, sequence) {
  return JSON.stringify({ 'gwanak.rpg.v1': JSON.stringify({ id: peer.id, xp: sequence, history }) });
}

function fixtures(scenario) {
  const db = {}, peers = [];
  for (let i = 0; i < scenario.players; i++) {
    const id = 'c' + i.toString(16).padStart(12, '0');
    const lane = i % scenario.channelSize, group = scenario.spread ? Math.floor(lane / 4) : 0;
    const ch = 1 + Math.floor(i / scenario.channelSize);
    const x = -230 + 3 * (lane % 4) + 600 * (group % 4);
    const z = -410 + lane % 13 + 600 * Math.floor(group / 4);
    const secret = randomBytes(16).toString('hex');
    const p = { id, ch, group, x, z, token: id + '.' + secret, index: i, sent: new Map() };
    if (scenario.mixed) {
      p.lastBlob = saveBlob(p, 0);
      db['s:' + id] = { at: epoch - 1, s: p.lastBlob };
    }
    peers.push(p);
    db['c:' + id] = { id, name: '산책' + i, role: 'student', roleName: '학부생',
      sid: '2026-' + String(10000 + i), lv: 1, pos: { x, z }, created: epoch, lastSeen: epoch,
      meets: [], notes: [], blocks: [], toks: [createHash('sha256').update(secret).digest('hex')] };
  }
  return { db, peers };
}

function percentile(values, q) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  return values[Math.ceil(q * values.length) - 1];
}

async function bounded(promise, description) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Timed out: ' + description)), 10000);
    })]);
  } finally { clearTimeout(timer); }
}

async function exchange(child, command) {
  const reply = once(child, 'message');
  child.send(command);
  return (await bounded(reply, 'server IPC ' + command))[0];
}

async function measure(serverDir, scenario, capabilities) {
  const WebSocket = createRequire(path.join(serverDir, 'package.json'))('ws');
  const { db, peers } = fixtures(scenario);
  const byId = new Map(peers.map(p => [p.id, p]));
  const dir = await mkdtemp(path.join(tmpdir(), 'gwanak-world-'));
  const dataPath = path.join(dir, 'world.json');
  await writeFile(dataPath, JSON.stringify(db));
  const child = fork(script, ['--child', serverDir, scenario.mixed ? 'mixed' : 'walk'], {
    cwd: dir, env: { ...process.env, PORT: '0', DATA: dataPath, STATIC: '', ADMIN_KEY: '', PRESIDENT_KEY: '' },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  });
  const exited = once(child, 'exit');
  let completed = false;
  let measuring = false, rxBytes = 0, rxFrames = 0, positionsIn = 0, delivered = 0;
  let pingCount = 0;
  let viewWelcomes = 0, syncPackets = 0, syncRows = 0, exitRows = 0;
  const receiveMs = [], serviceRtt = [], helloMs = [], errors = [];
  const sendsByPeer = p => peers.filter(q => p !== q && p.ch === q.ch && p.group === q.group).length;
  const moves = p => !scenario.idle && (!scenario.mixed || p.index % 2 === 0);
  const eligible = peers.filter(moves).reduce((sum, p) => sum + sendsByPeer(p), 0);
  const cycles = scenario.mixed ? 250 : 16;
  const lifecycle = { saveSent: 0, saved: 0, saveMinBytes: Infinity, saveMaxBytes: 0, restored: 0,
    rosterRequests: 0, rosterReplies: 0, chats: 0, chatReceipts: 0 };
  try {
    const [{ port }] = await bounded(once(child, 'message'), 'server startup');
    const endpoint = 'ws://127.0.0.1:' + port + '/ws';
    const health = () => fetch('http://127.0.0.1:' + port + '/health').then(res => res.json());
    async function connect(p) {
      const start = performance.now(), socket = new WebSocket(endpoint);
      p.socket = socket;
      await bounded(new Promise((resolve, reject) => {
        let welcomeReceived = false, needsSync = false, synchronized = false;
        const ready = () => { if (welcomeReceived && (!needsSync || synchronized)) resolve(); };
        socket.once('open', () => socket.send(JSON.stringify({ t: 'hello', v: 4, tok: p.token, ch: p.ch, ...capabilities })));
        socket.on('error', error => { errors.push(error.message); reject(error); });
        socket.on('message', buffer => {
          const now = performance.now();
          if (measuring) { rxFrames++; rxBytes += buffer.length; }
          if (buffer.length === 4 && buffer.toString() === 'pong') {
            if (measuring) serviceRtt.push(now - p.pingAt);
            return;
          }
          const m = JSON.parse(buffer);
          if (m.t === 'ps' && m.sync) {
            syncPackets++; syncRows += m.a?.length || 0;
            for (const [id] of m.a || []) {
              const peer = byId.get(id);
              if (!peer || peer === p || peer.ch !== p.ch || peer.group !== p.group) errors.push('Out-of-scope sync');
            }
            synchronized = true; ready(); return;
          }
          if (m.t === 'ps' && m.out) exitRows += m.out.length;
          if (m.t === 'welcome') {
            if (m.view === 1) viewWelcomes++;
            if (m.you?.id !== p.id || m.ch !== p.ch) reject(new Error('Unexpected identity or channel'));
            else if (scenario.mixed && m.you.save !== p.lastBlob) reject(new Error('Saved data mismatch at login'));
            else { p.saveAt = m.you.saveAt; welcomeReceived = true; needsSync = m.view === 1; ready(); }
          } else if (m.t === 'err' || m.t === 'kicked') {
            const error = new Error(m.code || m.t); errors.push(error.message); reject(error);
          } else if (m.t === 'pong' && measuring) {
            serviceRtt.push(now - m.c);
          } else if (m.t === 'saved') {
            p.saveAt = m.at; lifecycle.saved++;
          } else if (m.t === 'roster' && measuring) {
            if (m.ch !== p.ch || m.a.length !== scenario.channelSize - 1) errors.push('Incomplete channel roster');
            lifecycle.rosterReplies++;
          } else if (m.t === 'chat' && measuring) {
            if (m.ch !== p.ch || byId.get(m.id)?.ch !== p.ch) errors.push('Cross-channel chat');
            lifecycle.chatReceipts++;
          } else if (m.t === 'ps' && measuring) {
            for (const [id, x, , , moving] of m.a || []) {
              const sender = byId.get(id);
              if (!sender || sender === p || sender.ch !== p.ch || sender.group !== p.group) {
                errors.push('Out-of-scope update'); continue;
              }
              const sent = sender.sent.get(x);
              if (!sent || !!moving !== sent.moving) continue; // Includes reciprocal stationary snapshots.
              if (sent.seen.has(p.index)) continue;
              sent.seen.add(p.index);
              receiveMs.push(now - sent.at);
              delivered++;
            }
          }
        });
      }), 'welcome ' + p.index);
      return performance.now() - start;
    }
    for (let i = 0; i < peers.length; i += 8) {
      helloMs.push(...await Promise.all(peers.slice(i, i + 8).map(connect)));
    }
    const healthBefore = await health();
    assert.equal(healthBefore.online, peers.length);
    function move(p, step, moving) {
      // 6 metres/second with the game's ~600 ms moving heartbeat. Stagger senders across six phases.
      const x = Math.round((p.x + (step + 1) * (scenario.mixed ? .1 : 3.6)) * 10) / 10;
      // Move back and forth on a short lane during the longer run; everyone stays in their intended AOI.
      const lane = step % 24;
      const z = scenario.mixed ? Math.round((p.z + Math.min(lane, 24 - lane) * 3.6) * 10) / 10 : p.z;
      const vx = scenario.mixed ? .2 : 6, vz = scenario.mixed ? (lane < 12 ? 6 : -6) : 0;
      if (measuring) { positionsIn++; p.sent.set(x, { at: performance.now(), moving, seen: new Set() }); }
      p.socket.send(JSON.stringify({ t: 'p', x, z, y: Math.round(Math.atan2(vx, vz) * 100) / 100, mv: +moving, r: 0, vx: moving ? vx : 0, vz: moving ? vz : 0 }));
    }
    async function walk(startStep, count, measured) {
      const start = performance.now();
      for (let phase = 0; phase < count * 6; phase++) {
        const next = start + phase * 100;
        if (next > performance.now()) await sleep(next - performance.now());
        const step = startStep + Math.floor(phase / 6);
        for (let i = phase % 6; i < peers.length; i += 6) {
          if (moves(peers[i])) move(peers[i], step, step !== cycles + 3);
        }
        const tick = (startStep - 4) * 6 + phase;
        if (measured && scenario.mixed) {
          for (const p of peers) {
            if (tick % 900 === Math.floor(p.index * 900 / peers.length)) {
              p.lastBlob = saveBlob(p, tick + 1);
              const length = Buffer.byteLength(p.lastBlob);
              lifecycle.saveMinBytes = Math.min(lifecycle.saveMinBytes, length);
              lifecycle.saveMaxBytes = Math.max(lifecycle.saveMaxBytes, length);
              lifecycle.saveSent++;
              p.socket.send(JSON.stringify({ t: 'save', full: 1, blob: p.lastBlob, base: p.saveAt, pub: { level: 1 } }));
            }
            if (p.index % scenario.channelSize === 0 && tick % 120 === 6) {
              lifecycle.rosterRequests++;
              p.socket.send(JSON.stringify({ t: 'pal', k: 'roster' }));
            }
            if (p.index % scenario.channelSize === 1 && tick % 300 === 7) {
              lifecycle.chats++;
              p.socket.send(JSON.stringify({ t: 'chat', scope: 'all', m: '산책모임 ' + tick }));
            }
          }
        }
        // Probe a normal application round trip on four sockets, outside the raw heartbeat fast path.
        if (measured && (scenario.idle || scenario.mixed)) {
          // An idle game sends the raw application heartbeat every 30 seconds per connection.
          for (const p of peers) if (Math.floor(p.index * 300 / peers.length) === tick % 300) {
            p.pingAt = performance.now();
            p.socket.send('ping');
            pingCount++;
          }
        } else if (measured && phase % 6 === 0) for (const p of peers.slice(0, 4)) {
          p.socket.send(JSON.stringify({ t: 'ping', c: performance.now() }));
          pingCount++;
        }
      }
      await sleep(Math.max(0, start + count * 600 + 190 - performance.now()));
    }
    const reconnectMs = [];
    async function reconnectGroup() {
      for (const p of peers.filter((_, i) => i % 16 === 0)) {
        const closed = once(p.socket, 'close'); p.socket.close(); await bounded(closed, 'disconnect');
        reconnectMs.push(await connect(p));
        if (scenario.mixed) lifecycle.restored++;
      }
    }
    await walk(0, 4, false);
    const before = await health();
    await exchange(child, 'start');
    const driver = process.cpuUsage();
    measuring = true;
    if (scenario.mixed) {
      await walk(4, cycles / 2, true);
      await reconnectGroup();
      await walk(4 + cycles / 2, cycles / 2, true);
    } else await walk(4, cycles, true);
    measuring = false;
    const driverCpu = process.cpuUsage(driver);
    const metrics = await exchange(child, 'stop');
    const after = await health();
    assert.equal(after.pstat.in - before.pstat.in, positionsIn, 'server accepted every movement and stop');
    const expected = eligible * cycles;
    assert.equal(delivered, expected, 'expected same-channel, nearby recipients of every movement and stop');
    assert.equal(serviceRtt.length, pingCount, 'application pongs');
    await reconnectGroup();
    if (scenario.mixed) {
      assert.equal(lifecycle.saved, lifecycle.saveSent, 'save acknowledgements');
      assert.equal(lifecycle.rosterReplies, lifecycle.rosterRequests, 'roster replies');
      assert.equal(lifecycle.chatReceipts, lifecycle.chats * scenario.channelSize, 'channel chat audience');
    }
    assert.equal((await health()).online, peers.length);
    if (viewWelcomes) {
      assert.equal(viewWelcomes, peers.length + reconnectMs.length, 'view capability retained after reconnect');
      assert.equal(syncPackets, viewWelcomes, 'one authoritative initial sync per authenticated session');
    }
    assert.deepEqual(errors, []);
    if (scenario.mixed) lifecycle.diskSnapshots = metrics.snapshotRenames;
    completed = true;
    return { scenario: scenario.name, players: peers.length, seconds: metrics.seconds,
      serverCpuMs: metrics.cpuMs, serverCpuMsPerSecond: metrics.cpuMs / metrics.seconds,
      driverCpuMs: (driverCpu.user + driverCpu.system) / 1000, eventLoopP99Ms: metrics.loopP99Ms, eventLoopMaxMs: metrics.loopMaxMs,
      eventLoopUtilization: metrics.elu, serverRssMiB: metrics.rssMiB, positionsIn,
      rxBytes, rxFrames, expected, delivered, pingCount, viewWelcomes, syncPackets, syncRows, exitRows, spans: metrics.spans, receiveP95Ms: percentile(receiveMs, .95),
      pingP95Ms: percentile(serviceRtt, .95), helloP95Ms: percentile(helloMs, .95),
      ...(scenario.mixed ? { lifecycle, usageSamples: metrics.usageSamples } : {}), reconnects: reconnectMs.length, reconnectP95Ms: percentile(reconnectMs, .95) };
  } finally {
    for (const p of peers) p.socket?.terminate();
    child.kill('SIGTERM');
    try {
      const [code] = await bounded(exited, 'server shutdown');
      if (completed && scenario.mixed) {
        assert.equal(code, 0, 'graceful server exit');
        const bytes = await readFile(dataPath), stored = JSON.parse(bytes);
        for (const p of peers) assert.equal(stored['s:' + p.id]?.s, p.lastBlob, 'latest save on disk');
        assert.ok(lifecycle.diskSnapshots > 0, 'database snapshots committed while serving sockets');
        lifecycle.persisted = peers.length;
        lifecycle.databaseBytes = bytes.length;
      }
    } finally { await rm(dir, { recursive: true, force: true }); }
  }
}

async function main() {
  const [output, ...args] = process.argv.slice(2);
  const soak = args.includes('--soak'), view = args.includes('--view');
  const inputDirs = args.filter(arg => arg !== '--soak' && arg !== '--view');
  if (!output || inputDirs.length > 2 || inputDirs.some(a => a.startsWith('--'))) {
    throw new Error('Usage: multiplayer.mjs OUTPUT_DIR [--soak] [--view] [BASE_SERVER_DIR CANDIDATE_SERVER_DIR]');
  }
  const capabilities = view ? { view: 1 } : {};
  const dirs = inputDirs.length ? inputDirs.map(d => path.resolve(d)) : [currentServer];
  const variants = await Promise.all(dirs.map(async dir => ({
    ws: createRequire(path.join(dir, 'package.json'))('ws/package.json').version,
    files: Object.fromEntries(await Promise.all(['node.js', 'world.js'].map(async name => [
      name, createHash('sha256').update(await readFile(path.join(dir, name))).digest('hex')
    ]))),
  })));
  const workloads = soak ? [{ name: 'mixed96', players: 96, channelSize: 32, mixed: true }] :
    view ? scenarios.filter(s => s.name === 'spread40' || s.name === 'channels96') : scenarios;
  const rounds = soak ? 1 : view ? 2 : 3;
  const results = [];
  await mkdir(output, { recursive: true });
  for (let round = 0; round < rounds; round++) {
    for (const scenario of workloads) {
      const order = dirs.map((_, i) => i);
      if ((round + workloads.indexOf(scenario)) % 2) order.reverse();
      for (const variant of order) {
        const row = { round: round + 1, variant, ...await measure(dirs[variant], scenario, capabilities) };
        results.push(row);
        await writeFile(path.join(output, soak ? 'multiplayer-soak.json' : view ? 'multiplayer-view.json' : 'multiplayer.json'), JSON.stringify({ node: process.version, capabilities, variants, results }, null, 2));
        console.log(row.round, variant, row.scenario, row.serverCpuMsPerSecond.toFixed(1), row.delivered, row.pingP95Ms.toFixed(1));
      }
    }
  }
}

if (process.argv[2] === '--child' && process.send) await runServer(process.argv[3]);
else await main();
