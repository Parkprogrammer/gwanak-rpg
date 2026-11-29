// 인문대, 사회대, 경영대, 법대 구역 건물(zone-humsoc.js) 스크린샷 + 상태: node tests/run.js tests/humsocshot.js 출력폴더
// hs_jaha.png 자하연 남서쪽 물가에서 1, 2동(사진 001 각도), hs_hum.png 인문대 위 중간 거리, hs_soc.png 16동, 법대 쪽, hs_biz.png 58, 59동, hs_night.png 인문대 밤
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/HUMSOC/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ZoneHumSoc&&(ZoneHumSoc.ready||ZoneHumSoc.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  return JSON.stringify({error:ZoneHumSoc.error,stats:ZoneHumSoc.stats});}));
const H=(x,z)=>`__g.hAt(${x},${z})`;
const S0=JSON.parse(await p.evaluate(()=>JSON.stringify(ZoneHumSoc.stats)));const hb=S0.haebang||{x:200,z:220},ab=S0.abang||{x:130,z:160},dr=S0.drum||[20,-190];
const SHOTS=[["hs_jaha",[88,4,140,125,10,195],[95,150]],["hs_media",[105,14,-150,60,10,-160],[85,-150]],["hs_bizw",[220,40,-300,150,10,-360],[180,-320]],["hs_haebang",[hb.x-35,14,hb.z-30,hb.x,1,hb.z],[hb.x,hb.z]],["hs_abang",[ab.x-14,4,ab.z+12,ab.x,2,ab.z],[ab.x,ab.z]],["hs_14",[320,20,60,359,10,123],[340,90]],["hs_drum",[dr[0]+45,12,dr[1]+30,dr[0],10,dr[1]],[dr[0]+20,dr[1]]],["hs_hum",[150,70,60,250,10,170],[200,120]],["hs_soc",[-60,45,-60,30,5,-130],[0,-120]],["hs_biz",[60,45,-250,110,10,-360],[90,-300]],["hs_law",[0,30,30,70,8,-40],[30,0]]];
for(const [n,c,pp] of SHOTS){await p.evaluate(([c,pp])=>{const g=__g;g.P.x=pp[0];g.P.z=pp[1];window.__cam=[c[0],g.hAt(c[0],c[2])+c[1],c[2],c[3],g.hAt(c[3],c[5])+c[4],c[5]];},[c,pp]);
  await p.waitForTimeout(3500);await p.screenshot({path:OUT+'/'+n+'.png',timeout:180000});}
await p.evaluate(()=>{const g=__g;g.t=g.dayIdx()*1440+20.5*60;window.__cam=[150,g.hAt(150,60)+70,60,250,g.hAt(250,170)+10,170];});await p.waitForTimeout(4000);await p.screenshot({path:OUT+'/hs_night.png',timeout:180000});
console.log(await p.evaluate(()=>JSON.stringify({draws:ZoneHumSoc.stats.draws,calls:__g.renderer.info.render.calls})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
