// zone-south.js 상태 + 스크린샷: node tests/run.js tests/zonesouthtest.js 출력폴더 (ZS_NIGHT=1 이면 21시)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/ZoneSouth/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ZoneSouth&&(ZoneSouth.ready||ZoneSouth.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(3000);
const night=!!process.env.ZS_NIGHT;
console.log(await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:13)*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  return JSON.stringify({err:ZoneSouth.error,stats:ZoneSouth.stats,built:ZoneSouth.built.map(x=>x.key+':'+x.fl+'/'+x.low)});},night));
const shots=(process.env.ZS_SHOTS||'vet,park,dorm,hoam,lab,gate').split(',');
const CAM={vet:[150,-570,[232,-597]],park:[700,-500,[800,-430]],dorm:[640,-200,[715,-150]],hoam:[630,-560,[720,-620]],lab:[220,690,[280,760]],gate:[0,0,null],south:[-20,-430,[60,-490]],env:[220,-80,[273,-21]],kid:[600,-420,[655,-455]],apt:[480,-600,[550,-620]],dong113:[20,-300,[62,-334]]};
for(const s of shots){const c=CAM[s];if(!c)continue;
  await p.evaluate((c)=>{const g=__g;let tx,tz,x,z;if(!c[2]){const s=Landmarks2.guardSpot||{x:600,z:-330};tx=s.x;tz=s.z;x=tx-14;z=tz-10;}else{x=c[0];z=c[1];tx=c[2][0];tz=c[2][1];}
    const y=g.hAt(tx,tz);g.P.x=x;g.P.z=z;window.__cam=c[2]?[x,y+40,z,tx,y+8,tz]:[x,y+5,z,tx,y+2,tz];},c);
  await p.waitForTimeout(4500);await p.screenshot({path:OUT+'/zs_'+s+(night?'_night':'')+'.png'});}
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,guard:ZoneSouth.stats.guard,zm:window.ZoneMatch&&ZoneMatch.zones&&ZoneMatch.zones.filter(z=>/ws223|budle/.test(z.id)).map(z=>[z.id,z.info,z.err])})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
