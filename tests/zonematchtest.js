// node tests/run.js tests/zonematchtest.js
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
url.searchParams.set('server', 'off');
url.searchParams.set('traceBuilds', '1');
url.searchParams.set('role', 'student');
url.searchParams.set('tut', '0');

(async () => {
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:900,height:600}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await page.goto(url.href, {waitUntil:'commit'});
    await page.waitForFunction(() => window.ZoneMatch?.ready, null, {timeout:300000});
    const result = await page.evaluate(() => ({
      stats:ZoneMatch.stats,
      zones:ZoneMatch.zones.map(z => [z.id,z.info,z.err]),
      error:ZoneMatch.error || ZoneMatch._err,
      slices:Prof.spans.filter(([name]) => name === 'bq:ZONE-MATCH').map(([, , elapsed]) => elapsed),
    }));
    console.log(JSON.stringify(result, null, 1));
    assert.deepEqual(errors, []);
    assert.ok(!result.error && result.zones.every(z => !z[2]));
    assert.deepEqual(result.zones.map(z => z[0]), ['jaha','socbiz','ws223','budle','dorm','ds']);
    assert.ok(result.stats.counts.rock > 0 && result.stats.counts.trunk > 0);
    assert.ok(result.stats.drawCalls <= 16);
    assert.ok(result.slices.length > 1, 'Zone placement must yield to the game loop');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
