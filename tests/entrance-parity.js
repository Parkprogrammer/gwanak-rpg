// Serve both checkouts, then run: node tests/entrance-parity.js <main URL> <asset URL>
// CHROME can point to a system Chrome executable instead of Playwright Chromium.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function readArrivals(browser, url) {
  const page = await browser.newPage({ viewport: { width: 960, height: 700 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    const game = new URL(url);
    game.searchParams.set("server", "off");
    game.searchParams.set("tut", "0");
    await page.goto(game.href, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => window.__g && window.Roads?.ready && window.EngTowers?.ready &&
        window.B303?.ready && window.ZoneSouth?.ready && window.ZoneHumSoc?.ready &&
        window.RPG?._?.startRole,
      null, { timeout: 180000 }
    );
    await page.evaluate(() => RPG._.startRole("grad"));
    const snapshot = await page.evaluate(() => {
      const g = window.__g;
      if (Roads.error) throw Error(Roads.error);
      const doors = g.B.map(b => {
        const node = g.NODES[b.door];
        if (!node) throw Error("Missing arrival node for building " + b.i);
        return { id: b.i, dong: b.dong, node: b.door, x: node[0], z: node[1] };
      });
      const destinations = {};
      for (const key of ["NAMED", "FOODS", "LIBS", "LECTS", "LABS", "DORMS", "CLUBS"]) {
        destinations[key] = g[key].map(b => b.i);
      }
      return { doors, destinations, gate: g.GATE };
    });
    assert.deepEqual(errors, [], "Game errors at " + game.href);
    return snapshot;
  } finally {
    await page.close();
  }
}

async function main() {
  const [baseUrl, assetUrl] = process.argv.slice(2);
  if (!baseUrl || !assetUrl) throw Error("Usage: node tests/entrance-parity.js <main URL> <asset URL>");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.platform === "darwin" ? ["--use-angle=metal"] :
      ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  });
  try {
    const baseline = await readArrivals(browser, baseUrl);
    const assets = await readArrivals(browser, assetUrl);
    const current = new Map(assets.doors.map(b => [b.id, b]));
    for (const b of baseline.doors) {
      assert.deepEqual(current.get(b.id), b, "Arrival changed for building " + b.id + " (" + (b.dong || "unnumbered") + ")");
    }
    for (const [group, ids] of Object.entries(baseline.destinations)) {
      assert.deepEqual(assets.destinations[group], ids, group + " destinations differ");
    }
    assert.deepEqual(assets.gate, baseline.gate, "Campus gate moved");
    console.log("Matched " + baseline.doors.length + " arrival nodes, " +
      Object.keys(baseline.destinations).length + " destination lists, and the campus gate.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
