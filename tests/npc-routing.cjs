// node tests/npc-routing.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
function section(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  assert(a >= 0 && b > a, "Missing inline game code: " + start);
  return html.slice(a, b);
}

// Two equally short walks, one vehicle route, and one disconnected entrance.
const nodes = [[0,0], [1,1], [1,-1], [2,0], [8,8]];
const edges = [[[1,2,false], [2,2,true]], [[3,2,true]], [[3,2,true]], [], []];
const astar = new Function("NODES", "ADJ",
  section("let routeCost=", "for(const b of B)b.door") + ";return astar;"
)(nodes, edges);
const first = astar(0, 3);
assert.deepEqual(first, [0,1,3]);
assert.deepEqual(astar(0, 3, true), [0,2,3]);
assert.deepEqual(astar(1, 1), [1]);
assert.equal(astar(0, 4), null);
assert.equal(astar(-1, 0), null);

// Roads adds walking penalties and new road nodes after the initial graph is built.
edges[0][0][3] = 10;
assert.deepEqual(astar(0, 3), [0,2,3]);
nodes.push([1,0]);
edges.push([[3,1,true]]);
edges[0].push([5,1,true]);
assert.deepEqual(astar(0, 3), [0,5,3]);
assert.deepEqual(first, [0,1,3]);

const building = {door:3, c:[2,1]};
let searches = 0, randomCalls = 0;
const go = new Function("NODES", "nearestNode", "astar", "rnd", "pick", "NAMED",
  section("function npcGo(", "function npcMinute(") + ";return npcGo;"
)(nodes, x => x, (...args) => { searches++; return astar(...args); },
  () => (++randomCalls % 13) / 13, arr => arr[0], [building]);
const a = {x:0,z:0}, b = {x:0,z:0}, minute = new Map();
go(a, building, minute);
go(b, building, minute);
assert.equal(searches, 1);
assert.equal(randomCalls, 12);
assert.equal(a.dest, building);
assert.deepEqual(a.path.at(-1), building.c);
assert.notDeepEqual(a.path[0], b.path[0]);
a.path.shift();
assert.equal(b.path.length, 4);
go(a, "WANDER");
assert.equal(a.dest, "WANDER");
assert.equal(a.path.length, 3);
assert.equal(searches, 2);
edges[0].pop();
go(a, building, new Map());
assert.equal(searches, 3);
assert.equal(randomCalls, 24);
console.log("Verified shared NPC routes, per-NPC waypoints, vehicle routes and live graph updates.");
