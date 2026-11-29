// 공대 구역(zone-eng.js) 상태 + 스크린샷: node tests/run.js tests/zengtest.js 출력폴더
// zeng_low.png 아랫공대(붉은광장 위), zeng_mid.png 30동 쪽 중간 거리, zeng_up.png 윗공대 310~316, zeng_fall.png 공대폭포 석축
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/ZoneEng/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ZoneEng&&(ZoneEng.ready||ZoneEng.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  return JSON.stringify({err:ZoneEng.error,stats:ZoneEng.stats});}));
const shots=(process.env.ZSHOTS||'low,street,up,fall,lab').split(',');
const CAM={low:[[10,676],[60,125,770,5,80,665]],mid:[[-20,560],[60,110,470,-40,75,575]],up:[[-40,1420],[-70,215,1400,30,180,1490]],fall:[[170,918],[168,121,936,205,114,912]],street:[[0,620],[30,82,615,-15,78,575]],lab:[[90,800],[200,140,700,110,95,790]]};
for(const s of shots){const c=CAM[s];if(!c)continue;await p.evaluate(c=>{__g.P.x=c[0][0];__g.P.z=c[0][1];window.__cam=c[1];},c);await p.waitForTimeout(5000);await p.screenshot({path:OUT+'/zeng_'+s+'.png'});}
console.log(await p.evaluate(()=>JSON.stringify({draws:ZoneEng.stats.draws,calls:__g.renderer.info.render.calls})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
