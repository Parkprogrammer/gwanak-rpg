// 자연대, 약대 구역 건물(zone-natsci.js) 상태 + 스크린샷: node tests/run.js tests/natscitest.js 출력폴더
// 찍는 곳: 18동 서쪽 아래(나무위키 사진과 비슷한 각도), 19동 서쪽, 18, 19 중간 거리, 22~27 일대 위, 약대 20, 143 일대. NATSCI_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/NATSCI/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off'+(process.env.NATSCI_Q||''),{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ZoneNatsci&&(ZoneNatsci.ready||ZoneNatsci.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.NATSCI_NIGHT;
console.log(await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:14)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const b18=g.B.find(b=>b.dong==="18");return JSON.stringify({err:ZoneNatsci.error,stats:ZoneNatsci.stats,fl18:b18&&b18.fl,top18:b18&&b18.top});},night));
const H=(x,z)=>p.evaluate(([x,z])=>__g.hAt(x,z),[x,z]);
const shots=[
  ['n18',[112,8,602],[158,10,578],[150,585]],
  ['n19',[112,6,660],[156,10,640],[150,640]],
  ['n1819_mid',[40,45,560],[156,8,615],[100,600]],
  ['n22_27',[-170,70,520],[-40,5,380],[-60,420]],
  ['n25_1',[-150,20,420],[-140,6,345],[-150,400]],
  ['nphar',[235,40,335],[160,12,405],[200,360]],
  ['n46',[262,22,520],[295,4,544],[270,530]],
  ['n69',[105,28,495],[155,10,517],[120,500]],
  ['n65',[195,24,425],[239,6,454],[205,430]],
  ['n66',[245,14,575],[276,8,591],[250,580]],
  ['n139',[240,25,690],[275,8,725],[245,700]],
  ['n45',[120,18,850],[152,8,884],[125,860]],
  ['n47',[-110,15,990],[-75,8,1014],[-100,1000]],
  ['n48',[250,10,870],[279,4,892],[255,875]],
  ['n481',[340,12,800],[373,3,819],[345,805]],
  ['n61',[200,18,215],[240,8,246],[205,220]],
  ['nphar2',[190,40,560],[236,8,640],[200,600]]];
const only=process.env.NATSCI_SHOTS?process.env.NATSCI_SHOTS.split(','):null;
for(const [nm,c,t,pl] of shots){if(only&&!only.includes(nm))continue;const gy=await H(c[0],c[2]),ty=await H(t[0],t[2]);
  await p.evaluate(([c,t,pl,gy,ty])=>{__g.P.x=pl[0];__g.P.z=pl[1];window.__cam=[c[0],gy+c[1],c[2],t[0],ty+t[1],t[2]];},[c,t,pl,gy,ty]);
  await p.waitForTimeout(3500);await p.screenshot({path:OUT+'/'+nm+(night?'_night':'')+'.png'});}
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,tris:__g.renderer.info.render.triangles})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
