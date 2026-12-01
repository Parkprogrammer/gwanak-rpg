// node tests/npc-routing.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const createNpcRouter = require("../npc-routing.js");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
function section(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  assert(a >= 0 && b > a, "Missing inline game code: " + start);
  return html.slice(a, b);
}

// The public A* entry point still serves click-to-walk and vehicle-only trips.
const nodes = [[0,0], [1,1], [1,-1], [2,0], [8,8]];
const edges = [[[1,2,false], [2,2,true]], [[3,2,true]], [[3,2,true]], [], []];
const astar = new Function("NODES", "ADJ",
  section("let routeCost=", "\n}\n") + "\n}\nreturn astar;"
)(nodes, edges);
const first = astar(0, 3);
assert.deepEqual(first, [0,1,3]);
assert.deepEqual(astar(0, 3, true), [0,2,3]);
assert.deepEqual(astar(1, 1), [1]);
assert.equal(astar(0, 4), null);
assert.equal(astar(-1, 0), null);
edges[0][0][3] = 10;
assert.deepEqual(astar(0, 3), [0,2,3]);
nodes.push([1,0]);
edges.push([[3,1,true]]);
edges[0].push([5,1,true]);
assert.deepEqual(astar(0, 3), [0,5,3]);
assert.deepEqual(first, [0,1,3]);

// Compare every directed trip with an independent all-pairs shortest-path oracle.
// Road penalties override base weights; uphill and downhill costs can differ.
const graph = [
  [[1,2,false], [2,2,true], [3,12,true,20]],
  [[0,4,false], [3,2,false], [3,3,true]],
  [[0,2,true], [3,2,true], [4,8,false]],
  [[1,5,false], [2,2,true,9], [5,1,false]],
  [[1,1.5,false], [2,5,false]],
  [],
  [[7,3,false]],
  [],
];
function checkAllRoutes(graph, router) {
  const distance = graph.map((outgoing, from) => {
    const row = new Array(graph.length).fill(Infinity);
    row[from] = 0;
    for (const [to, cost, , walking = cost] of outgoing) row[to] = Math.min(row[to], walking);
    return row;
  });
  for (let via = 0; via < graph.length; via++)
    for (let from = 0; from < graph.length; from++)
      for (let to = 0; to < graph.length; to++)
        distance[from][to] = Math.min(distance[from][to], distance[from][via] + distance[via][to]);

  for (let from = 0; from < graph.length; from++) {
    for (let to = 0; to < graph.length; to++) {
      const walk = router.route(from, to), msg = from + " -> " + to;
      if (distance[from][to] === Infinity) {
        assert.equal(walk, null, msg);
        continue;
      }
      assert.equal(walk[0], from, msg);
      assert.equal(walk.at(-1), to, msg);
      assert.equal(new Set(walk).size, walk.length, msg + " cycle");
      let cost = 0;
      for (let i = 1; i < walk.length; i++) {
        const links = graph[walk[i-1]].filter(e => e[0] === walk[i]);
        assert.ok(links.length, msg + " crossed unconnected nodes");
        cost += Math.min(...links.map(e => e[3] ?? e[1]));
      }
      assert.equal(cost, distance[from][to], msg + " did not take a shortest walk");
    }
  }
}
const router = createNpcRouter(graph);
assert.equal(router.route(-1, 0), null);
assert.equal(router.route(0, graph.length), null);
router.prepare(2);
router.warm(Infinity);
checkAllRoutes(graph, router);
router.route(3, 5).pop();
assert.deepEqual(router.route(3, 5), [3,5]);

// A first trip can end inside a corridor. A route discovered from one end
// may still be improved by approaching from the other end. All nodes in this
// ring have exactly two exits; it also exceeds the number of cached origins.
const ringSize = 67;
const ring = Array.from({length:ringSize}, (_,i) => [
  [(i + 1) % ringSize, 5, false],
  [(i + ringSize - 1) % ringSize, 1, false],
]);
const ringRouter = createNpcRouter(ring);
ringRouter.prepare(3);
assert.equal(ringRouter.warm(-Infinity), false);
const backwards = Array.from({length:44}, (_,i) => (ringSize - i) % ringSize);
assert.deepEqual(ringRouter.route(0, 24), backwards);
assert.deepEqual(ringRouter.route(0, 2), [0,1,2]);
ringRouter.warm(Infinity);
assert.equal(ringRouter.prepare(3), false);
checkAllRoutes(ring, ringRouter);
assert.deepEqual(ringRouter.route(0, 24), backwards);

// Mutate weights and topology without growing the graph. Even a formerly
// unreachable entrance must pick up a newly installed directed crossing.
graph[0][0][3] = 10;
graph[0][1][3] = 10;
graph[0][2][3] = 3;
graph[0].push([6,1,false]);
router.invalidate();
checkAllRoutes(graph, router);
graph.push([[5,1,false]]);
graph[0].push([8,1,false]);
router.invalidate();
checkAllRoutes(graph, router);

// NPCs can reuse node IDs, but each owns independently jittered coordinates.
// A visible building gets a final approach to its centre; wanderers and hidden
// entrances finish on the road node instead.
const building = {door:3, c:[2,1]};
let randomCalls = 0;
const go = new Function("NODES", "nearestNode", "npcRouter", "rnd", "pick", "NAMED",
  section("function npcGo(", "function npcMinute(") + ";return npcGo;"
)(nodes, x => x, createNpcRouter(edges), () => (++randomCalls % 13) / 13, places => places[0], [building]);
const a = {x:0,z:0}, b = {x:0,z:0};
go(a, building);
go(b, building);
assert.equal(randomCalls, 12);
assert.equal(a.dest, building);
assert.deepEqual(a.path.at(-1), building.c);
assert.notDeepEqual(a.path[0], b.path[0]);
a.path.shift();
assert.equal(b.path.length, 4);
go(a, "WANDER");
assert.equal(a.dest, "WANDER");
assert.equal(a.path.length, 3);
go(a, {...building, hidden:true});
assert.equal(a.path.length, 3);
assert.equal(randomCalls, 24);
go(a, {door:4, c:[8,8]});
assert.deepEqual(a.path, [[8,8]]);

console.log("Verified directed weighted NPC routes, cache invalidation, per-NPC waypoints, and player/vehicle A*.");
