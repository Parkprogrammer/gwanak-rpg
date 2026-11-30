// Two real game pages and twelve ordinary WebSocket sessions on a disposable local world.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { launchBrowser } = require('../tools/profile/common.cjs');
const root = path.resolve(__dirname, '..');
const serverDir = process.env.TEST_SERVER_DIR || path.join(root, 'server');
const WS = require(require.resolve('ws', { paths: [serverDir] }));

function next(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off('message', handler); reject(Error('Timeout waiting for ' + type)); }, 10000);
    function handler(bytes) {
      const msg = JSON.parse(bytes);
      if (msg.t !== type && msg.t !== 'err') return;
      clearTimeout(timer);
      socket.off('message', handler);
      if (msg.t === 'err') reject(Error(msg.code)); else resolve(msg);
    }
    socket.on('message', handler);
  });
}
async function openWorld(dir) {
  // Use the real Node adapter and have the OS assign a local-only port.
  const entry = `const http=require('node:http'), listen=http.Server.prototype.listen;
    http.Server.prototype.listen=function(port, ...args) {
      this.once('listening', () => process.send(this.address().port));
      return listen.call(this, 0, '127.0.0.1', ...args.filter(a=>typeof a==='function'));
    }; import('./node.js').catch(e=>{console.error(e);process.exit(1)});`;
  const child = spawn(process.execPath, ['-e', entry], { cwd: serverDir,
    env: { ...process.env, DATA: path.join(dir, 'world.json'), STATIC: root },
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  const port = await new Promise((resolve, reject) => {
    child.once('message', resolve);
    child.once('exit', code => reject(Error('Server exited ' + code)));
    child.once('error', reject);
  });
  return { child, url: 'http://127.0.0.1:' + port, ws: 'ws://127.0.0.1:' + port + '/ws' };
}
async function openGame(browser, world, name, channel, errors) {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  if (process.env.TEST_NET_JS) await context.route('**/net.js*', route => route.fulfill({ path: process.env.TEST_NET_JS, contentType: 'text/javascript' }));
  const p = await context.newPage();
  p.on('pageerror', e => errors.push(name + ': ' + e.message));
  await p.addInitScript(ch => localStorage.setItem('gwanak.net.v1', JSON.stringify({ ch, dismissed: 1 })), channel);
  await p.goto(world.url + '/?mode=multi&gfx=low&tut=0&server=' + encodeURIComponent(world.ws), { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__net?.status() === 'guest' && window.RPG?._ && window.Custom);
  await p.evaluate(n => {
    RPG._.startRole('student'); __g.closeCard();
    const { x,z } = __g.P;
    __net._send({ t:'create', name:n, pin:'2468', x, z });
  }, name);
  await p.waitForFunction(() => __net.status() === 'online' && !!__net.me());
  assert.equal(await p.evaluate(() => __net.channel()), channel);
  return p;
}
async function geometry(p) {
  return p.evaluate(() => {
    const roots = __g.scene.children.filter(o => o.children.some(c => c.userData.lk !== undefined && c.userData.role));
    return { roots: roots.length, visible: roots.filter(o => o.visible).length,
      farInRoster: __net.players().filter(o => o.name.startsWith('거리테스트')).length };
  });
}
async function checkIdentityChange(page, world, sockets) {
  const peer = new WS(world.ws);
  sockets.push(peer);
  await once(peer, 'open');
  async function exchange(request, reply) {
    const received = next(peer, reply);
    peer.send(JSON.stringify(request));
    return received;
  }
  await exchange({ t: 'hello', v: 4, ch: 2 }, 'welcome');
  const other = await exchange({ t: 'create', name: '다른캐릭터', pin: '2468' }, 'created');
  const bundle = await page.evaluate(() => ({
    kind: 'bundle', v: 1, dev: JSON.parse(localStorage.getItem('gwanak.net.v1')).dev,
    ls: { 'gwanak.test.restore': 'saved' }, lsFull: false, rpg: RPGSave.collect()
  }));
  await exchange({ t: 'save', blob: JSON.stringify(bundle), force: 1 }, 'saved');
  await page.evaluate(() => __net.say('첫 채널 대화'));
  await page.waitForFunction(() => __net.chat().some(m => m.m === '첫 채널 대화'));
  await page.evaluate(({ sid }) => __net._send({ t:'login', sid, pin:'2468' }), { sid:other.you.sid });
  await page.waitForFunction(id => __net.me()?.id === id, other.you.id);
  assert.ok(await page.evaluate(() => __net.players().some(p => p.name==='브라우저하나' && !p.online)));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('gwanak.net.v1')).tok.split('.')[0]), other.you.id);
  // Each save is limited to one per eight seconds. A stale base must offer the server copy.
  await page.waitForTimeout(9000);
  await page.evaluate(() => { __g.closeCard(); __net._send({t:'save',base:0,blob:'{}'}); });
  const useServer = page.getByRole('button', {name:'서버 것 불러오기', exact:true});
  await useServer.click();
  await page.waitForFunction(() => localStorage.getItem('gwanak.test.restore') === 'saved');

}
async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'gw-peers-'));
  const local = await openWorld(dir);
  const sockets = [], errors = [];
  let browser;
  try {
    browser = await launchBrowser({ runtime:true });
    const a = await openGame(browser, local, '브라우저하나', 1, errors);
    if (process.argv.includes('--switch')) {
      await checkIdentityChange(a, local, sockets);
      assert.deepEqual(errors, []);
      console.log('Same-socket login retained the former character in the roster and restored the chosen server save.');
      return;
    }
    const b = await openGame(browser, local, '브라우저둘', 1, errors);
    const [x,z] = await a.evaluate(() => [__g.P.x,__g.P.z]);
    await b.evaluate(([x,z]) => { __g.P.x=x+2; __g.P.z=z; }, [x,z]);
    await a.waitForFunction(() => __net.players().some(p=>p.name==='브라우저둘' && p.online && p.sameCh));
    await b.evaluate(() => __net.say('멀티 화면 확인'));
    await a.waitForFunction(() => __net.chat().some(m => m.m === '멀티 화면 확인'));
    const cdp = await a.context().newCDPSession(a);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate:4 });
    for (let i=0;i<12;i++) {
      const peer = new WS(local.ws); sockets.push(peer);
      await once(peer,'open');
      const welcome=next(peer,'welcome'); peer.send(JSON.stringify({t:'hello',v:4,ch:i<6?1:2})); await welcome;
      const created=next(peer,'created'); peer.send(JSON.stringify({t:'create',name:'거리테스트'+i,role:i===0?'duck':'student',pin:'2468',x:x+900,z:z+900})); await created;
    }
    await a.waitForFunction(() => __net.players().filter(p=>p.name.startsWith('거리테스트')).length===12);
    await a.waitForTimeout(1300);
    const far=await geometry(a);
    const movePeer=(xx,zz,r=0)=>sockets[0].send(JSON.stringify({t:'p',x:xx,z:zz,y:0,mv:0,r}));
    movePeer(x+5,z,4);
    await a.waitForTimeout(1700);
    const near=await geometry(a);
    const crossed=await a.evaluate(([x,z])=>__net.players().some(p=>p.name==='거리테스트0' && p.online && p.sameCh && Math.hypot(p.x-x,p.z-z)<12),[x,z]);
    if (!process.env.PROFILE_ONLY) {
      await a.waitForFunction(() => __g.scene.children.some(o => o.children.some(m => m.userData.vid==='kei') && o.children.some(m => m.userData.role==='duck')));
      await a.evaluate(() => {
        const root=__g.scene.children.find(o => o.children.some(m => m.userData.vid==='kei') && o.children.some(m => m.userData.role==='duck'));
        window.peerWatch={ root, body:root.children.find(m=>m.userData.role==='duck'), car:root.children.find(m=>m.userData.vid), label:root.children.find(m=>m.isSprite) };
      });
      assert.ok(await a.evaluate(()=>!peerWatch.body.visible && !!peerWatch.label), 'mounted body is replaced by the vehicle');
    }
    movePeer(x+240,z+240,4);
    await a.waitForTimeout(1800);
    const away=await geometry(a);
    console.log(JSON.stringify({ far, near, away, crossed, clients:14, observerCPUSlowdown:4 }));
    if (!process.env.PROFILE_ONLY) {
      assert.equal(far.roots,1,'Only the nearby browser needs a full scene avatar');
      assert.equal(near.visible,2,'A previously distant peer becomes visible');
      assert.ok(crossed,'Peer position converged');
      assert.equal(away.roots,1,'Out-of-range avatar leaves the scene graph');
      await a.waitForFunction(()=>!peerWatch.root.parent && !peerWatch.car.parent && peerWatch.body.visible);
      movePeer(x+5,z);
      await a.waitForFunction(()=>peerWatch.root.parent===__g.scene && peerWatch.body.visible && !peerWatch.root.children.some(m=>m.userData.vid));
      assert.ok(await a.evaluate(()=>peerWatch.label.parent===peerWatch.root),'cached label rejoins with the walking peer');
      sockets[0].send(JSON.stringify({t:'chat', scope:'all', m:'잠시 자리 비워요'}));
      await a.waitForFunction(()=>peerWatch.root.children.some(o=>o.isSprite && o.position.y===4.4));
      await a.evaluate(()=>{
        peerWatch.bubble=peerWatch.root.children.find(o=>o.isSprite && o.position.y===4.4);
        peerWatch.bubble.material.addEventListener('dispose',()=>{peerWatch.bubbleReleased=true;});
      });
      // The last in-range stop still draws. The next step crosses the server boundary on one axis.
      movePeer(x+200,z);
      await a.waitForFunction(([x,z]) => __net.players().some(p => p.name==='거리테스트0' && Math.abs(p.x-x)<2 && Math.abs(p.z-z)<2),[x+200,z]);
      assert.ok(await a.evaluate(()=>peerWatch.root.parent===__g.scene));
      movePeer(x+600,z);
      await a.waitForFunction(()=>!peerWatch.root.parent);
      assert.ok(await a.evaluate(()=>__net.players().some(p=>p.online && p.name==='거리테스트0' && p.sameCh)), 'leaving view preserves presence');
      await a.waitForFunction(()=>peerWatch.bubbleReleased && !peerWatch.bubble.parent);
      await a.waitForFunction(()=>!peerWatch.body.parent && !peerWatch.label.parent,null,{timeout:50000});
      movePeer(x+5,z);
      await a.waitForFunction(()=>peerWatch.root.parent===__g.scene && peerWatch.root.children.some(m=>m!==peerWatch.body && m.userData.role==='duck' && m.visible) && peerWatch.root.children.some(m=>m.isSprite && m!==peerWatch.label));
      assert.ok(await a.evaluate(()=>__net.players().some(p=>p.online && p.name==='거리테스트0' && p.sameCh)));
      await a.waitForFunction(()=>ASSETS?.NONHUMAN?.squirrel && ASSETS._lib);
      const released=await a.evaluate(()=>{
        const results={};
        for(const kind of ['duck','cat','squirrel']){
          const def=ASSETS.NONHUMAN[kind], model=def.build(), geometries=new Set(), materials=new Set();
          model.traverse(m=>{if(m.isMesh){geometries.add(m.geometry);materials.add(m.material);}});
          let geometryEvents=0,materialEvents=0;
          for(const g of geometries)g.addEventListener('dispose',()=>geometryEvents++);
          const materialEvent=()=>materialEvents++;
          for(const m of materials)m.addEventListener('dispose',materialEvent);
          def.dispose(model);
          for(const m of materials)m.removeEventListener('dispose',materialEvent);
          results[kind]=[geometryEvents===geometries.size,materialEvents===materials.size-Number(materials.has(ASSETS._lib.MAT))];
        }
        return results;
      });
      assert.deepEqual(released,{duck:[true,true],cat:[true,true],squirrel:[true,true]});
      // An actual disconnect turns this character into a scheduled offline ghost.
      await a.waitForFunction(()=>window.Crowd?.ready && Crowd.ghostCaps().lod > 0);
      sockets[1].close();
      await a.waitForFunction(()=>__net.players().some(p=>p.name==='거리테스트1' && !p.online && p.what));
      await a.evaluate(()=>{
        const p = __net.players().find(p=>p.name==='거리테스트1'), cap=Crowd.ghostCaps();
        const setGhosts=Crowd.setGhosts;
        Crowd.setGhosts=list=>{
          const ghost=list.find(a=>a.id===p.id);
          if (ghost) window.trackedGhost=ghost;
          setGhosts(list);
        };
        __g.P.x=p.x+(cap.fullR+cap.r)/2; __g.P.z=p.z;
      });
      await a.waitForFunction(()=>window.trackedGhost?.lod && !trackedGhost.root.visible);
      await a.evaluate(()=>{__g.P.x=trackedGhost.tx; __g.P.z=trackedGhost.tz;});
      await a.waitForFunction(()=>!trackedGhost.lod && trackedGhost.root.parent===__g.scene && trackedGhost.body.visible);
      assert.deepEqual(errors, [], 'no uncaught game errors on either page');
    }
  } finally {
    for (const socket of sockets) socket.terminate();
    await browser?.close();
    const closed=once(local.child,'exit'); local.child.kill(); await closed;
    await fs.rm(dir,{recursive:true,force:true});
  }
}
main().catch(error=>{ console.error(error); process.exitCode=1; });
