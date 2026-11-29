// 식물원(garden.js), 등산로(trails.js) 스크린샷 3장(식물원, 연못 정자, 계곡 길) + 통계. 나중에 여유 있을 때:
// NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gardentest.js 출력폴더
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.Trails&&(Trails.ready||Trails.error||Trails.off),null,{timeout:+(process.env.BOOT||900000)});
  await p.waitForTimeout(6000);await p.keyboard.press('Escape');
  const st=await p.evaluate(()=>({garden:Garden.stats,gErr:Garden.error||null,trails:Trails.stats,tErr:Trails.error||null,calls:__g.renderer.info.render.calls}));
  fs.writeFileSync(`${OUT}/garden.json`,JSON.stringify(st,null,1));console.log(JSON.stringify({g:!!st.garden.ready,gErr:st.gErr,tErr:st.tErr,calls:st.calls}));
  await p.evaluate(()=>{for(const e of document.body.querySelectorAll('*')){if(e.tagName==='CANVAS'||e.querySelector('canvas'))continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.display='none';}
    const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+14*60;window.__C=null;const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,cam)=>{const k=window.__C;if(k&&cam.isPerspectiveCamera){cam.fov=k[6];cam.updateProjectionMatrix();cam.position.set(k[0],k[1],k[2]);cam.lookAt(k[3],k[4],k[5]);cam.updateMatrixWorld();}o(s,cam);};});
  // [카메라 x, 높이(땅 위), z, 볼 곳 x, 높이, z, fov]
  const V={garden:[-235,9,-160,-262,1,-100,60],pond:[-296,6,388,-316,2,404,58],valley:null};
  V.valley=await p.evaluate(()=>{const s=Trails.stats.pools[2]||Trails.stats.pools[0];return [s[0]+14,7,s[1]-10,s[0],0,s[1],60];});
  for(const [n,v] of Object.entries(V)){await p.evaluate(v=>{const h=__g.hAt(v[3],v[5]);__g.P.x=v[3];__g.P.z=v[5];window.__C=[v[0],h+v[1],v[2],v[3],h+v[4],v[5],v[6]];},v);await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/garden_${n}.png`});}
  if(errs.length)console.log('errors',errs.slice(0,5));await b.close();})();
