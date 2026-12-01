// node tests/audio-unlock.js — a trusted first click with Chrome's default autoplay policy.
const assert = require('node:assert/strict');
const path = require('node:path');
const {startServer, launchBrowser} = require('../tools/profile/common.cjs');

function observe(mode) {
  const Native = AudioContext;
  const probe = window.probe = {contexts:[], primes:[], clickSources:0, convolvers:0};
  if (mode === 'muted') localStorage.setItem('gwanak.audio.v1', JSON.stringify({mute:true, music:.38}));
  if (mode === 'noSink') Object.defineProperty(Native.prototype, 'setSinkId', {value:undefined});
  else if (mode === 'reject') Native.prototype.setSinkId = () => Promise.reject(new DOMException('Output denied', 'NotAllowedError'));
  else if (mode === 'pending') {
    const select = Native.prototype.setSinkId;
    Native.prototype.setSinkId = async function (id) {
      if (select) await select.call(this, id);
      await new Promise(resolve => { probe.release = resolve; });
    };
  }
  probe.supported = !!Native.prototype.setSinkId;
  window.AudioContext = class extends Native {
    constructor(...args) { super(...args); probe.contexts.push(this); }
  };
  const convolver = BaseAudioContext.prototype.createConvolver;
  BaseAudioContext.prototype.createConvolver = function () {
    probe.convolvers++;
    return convolver.call(this);
  };
  let clicking = false;
  window.addEventListener('click', () => {clicking = true;}, true);
  window.addEventListener('click', () => {clicking = false;});
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    if (clicking) probe.clickSources++;
    return start.apply(this, args);
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.src.startsWith('blob:')) probe.primes.push(navigator.userActivation.isActive);
    return play.call(this);
  };
}

async function main() {
  const server = await startServer(path.resolve(__dirname, '..'));
  let browser;
  try {
    browser = await launchBrowser();
    for (const mode of ['default','noSink','reject','pending','muted']) {
      const page = await browser.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(observe, mode);
      await page.route(server.origin+'/unlock-test', route => route.fulfill({contentType:'text/html', body:
        '<button id="sound">Sound</button><button id="unmute" onclick="__audio.set(\'mute\',false)">Unmute</button>'+
        '<script>window.__g={P:{x:0,z:0},t:720,NAMED:[],npcs:[],buses:[]}</script><script src="/audio.js"></script>'}));
      await page.goto(server.origin+'/unlock-test');
      if (mode==='default' && await page.evaluate(()=>probe.supported))
        await page.waitForFunction(()=>probe.contexts[0]?.state==='suspended' && probe.contexts[0].sinkId==='');
      if (mode==='pending') await page.waitForFunction(()=>probe.release);
      if (mode==='reject') await page.waitForFunction(()=>probe.contexts[0]?.state==='closed');
      assert.deepEqual(await page.evaluate(()=>[__audio.ctx,probe.primes.length,__audio.track]), [null,0,null]);
      await page.click('#sound');
      if (mode==='muted') {
        assert.deepEqual(await page.evaluate(()=>[probe.contexts.length,probe.clickSources]), [0,0]);
        await page.click('#unmute');
        assert.equal(await page.evaluate(()=>__audio.S.music), .38);
        await page.click('#sound');
      }
      if (mode==='pending') await page.evaluate(()=>probe.release());
      await page.waitForFunction(()=>__audio.ctx?.state==='running' && __audio._rec.decks.some(d=>d.on&&!d.paused&&d.t>.1));
      const result = await page.evaluate(()=>({states:probe.contexts.map(c=>c.state),
        prime:probe.primes,clickSources:probe.clickSources,convolvers:probe.convolvers}));
      assert.deepEqual(result.states, mode==='reject'||mode==='pending'?['closed','running']:['running']);
      assert.deepEqual(result.prime, [true,true], 'both decks unlock inside the trusted gesture');
      assert.ok(result.clickSources>0, 'the first audible click schedules its oscillator');
      assert.equal(result.convolvers, 0, 'recorded music should use its media decks directly');
      assert.deepEqual(errors, []);
      await page.close();
      console.log(mode, 'passed');
    }
  } finally {if (browser) await browser.close(); await server.close();}
}

main().catch(e=>{console.error(e);process.exitCode=1;});
