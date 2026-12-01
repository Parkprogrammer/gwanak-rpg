// Run with Node: deterministic game clock, synthetic campus graph and in-memory WebSocket.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const THREE = require('../three.min.js');
const source = fs.readFileSync(require.resolve('../net.js'), 'utf8');

function client(view) {
  let frame, connect, socket, now = 0, nearest = 0, routes = 0;
  const positions = [];
  const nodes = Array.from({length: 48 * 40}, (_, i) => [500 + (i % 48) * 10, 500 + Math.floor(i / 48) * 10]);
  const buildings = [0, 33, 1200, 808, 1250, 1111].map((door, i) => ({
    name: '장소' + i, inCampus: true, door, c: nodes[door]
  }));
  const g = {
    GATE: nodes[0], B: buildings, NODES: nodes, D: { a: [] }, DORMS: buildings.slice(0, 1),
    P: { x: 0, z: 0, yaw: 0, obj: new THREE.Group() }, scene: new THREE.Scene(),
    nearestNode(x, z) { nearest++; return Math.max(0, Math.min(47, Math.round((x - 500) / 10))) +
      48 * Math.max(0, Math.min(39, Math.round((z - 500) / 10))); },
    astar(a, b) { routes++; return [a, b]; },
    hAt: () => 0, makeLabel: () => new THREE.Sprite(), person: () => new THREE.Group(), toast() {}
  };
  const el = { style: {}, classList: { add(){}, remove(){}, toggle(){} }, addEventListener(){}, appendChild(){}, remove(){},
    querySelector: () => el, querySelectorAll: () => [] };
  const ctx = { __g: g, THREE, console: { ...console, warn: (...message) => assert.fail(message.join(' ')) }, URLSearchParams, location: { search: '?server=ws://127.0.0.1:1' },
    navigator: {}, document: { getElementById: () => el, head:el, body:el, createElement: () => ({...el}) },
    localStorage: {getItem: () => null, setItem(){}}, addEventListener(){}, setInterval(){}, clearTimeout(){},
    setTimeout(fn) { if (fn.name === 'connect') connect = fn; },
    performance: { now: () => now }, requestAnimationFrame(fn) { frame = fn; },
    WebSocket: class { constructor() { socket = this; this.readyState=1; } send(data) {
      if (data !== 'ping') { const p=JSON.parse(data); if (p.t==='p') positions.push(p); }
    } }
  };
  ctx.window = ctx;
  vm.runInNewContext(source, ctx, {filename:'net.js'});
  connect(); socket.onopen();
  const receive = m => socket.onmessage({data:JSON.stringify(m)});
  receive({t:'welcome',v:4,view, ch:1, chars:[{id:'other',name:'이웃',role:'student',online:true,ch:1,pos:{x:220,z:0}}],
    you:{id:'me',name:'학생',sid:'2026-10001'},chat:[],top:[]});
  return {
    g, offline:ctx.__net.offlineState, counts:() => [nearest,routes], receive,
    walk(seconds, speed=2) {
      positions.length = 0;
      for (let i=0; i<seconds*20; i++) { now+=50; g.P.x+=speed*.05; frame(now); }
      return [...positions];
    }
  };
}

const test = client(1);
const schedule = [{h:0,m:15,b:'장소1',what:'출발'}, {h:8,m:15,b:'장소2',what:'강의'}, {h:18,m:15,b:'장소3',what:'귀가'}];
const roster = Array.from({length:96},(_,i)=>({id:'peer'+i,role:'student',sched:schedule}));
// Warm the current segment for each peer. The next twelve scheduled updates stay within that segment.
for (const c of roster) test.offline(c,720);
const before = test.counts();
for (let tick=1; tick<=12; tick++) for (const c of roster) test.offline(c,720+tick / 20);
const after = test.counts(), calls = after.map((n,i)=>n-before[i]);
console.log('96 offline characters over 12 updates (nearest-node, A* calls):', calls);
assert.deepEqual(calls,[0,0]);

// A warm client and a newly arrived observer must render the same walk, wait or sleep at every time.
const c = roster[0], fresh = () => ({id:c.id,role:c.role,sched:c.sched});
const times = [1438,0,2,74,1439.9,1440,1441,2879,721];
for (let i=0;i<1440;i+=.75) times.push(i);
const phases = new Set();
for (const t of times) {
  const position = test.offline(c,t);
  assert.deepEqual(position,test.offline(fresh(),t));
  phases.add(position.sleep ? 'sleep' : position.mv ? 'walk' : 'stand');
}
assert.deepEqual(phases,new Set(['walk','stand','sleep']));
for (const sched of [[{h:0,m:0,b:'장소5',what:'수업'}],undefined]) {
  c.sched=sched; c.role='staff';
  assert.deepEqual(test.offline(c,720),test.offline(fresh(),720));
}
test.g.NODES = test.g.NODES.map(([x,z])=>[x+10,z+15]);
const initial = test.counts();
assert.deepEqual(test.offline(c,720),test.offline(fresh(),720));
assert.ok(test.counts()[1]>initial[1]);

function cadence(view) {
  const app = client(view);
  const nearby = {t:'ps',a:[['other',220,0,0,0]]};
  app.receive({...nearby,sync:1});
  app.walk(3);
  const near = app.walk(12).length;
  app.receive({t:'ps',a:[],out:['other']});
  app.walk(2);
  const away = app.walk(12).length;
  app.receive(nearby);
  app.walk(2);
  const returned = app.walk(12).length;
  const stop = app.walk(3,0);
  assert.ok(stop.some(p=>p.mv===0));
  return {near,away,returned};
}
const modern = cadence(1), legacy = cadence(undefined);
console.log('Straight-line position messages in 12 seconds (negotiated, legacy):', modern, legacy);
assert.ok(modern.near>=18 && modern.returned>=18);
assert.ok(modern.away>=4 && modern.away<=5);
assert.ok(legacy.away>=18);
