// 상산수리과학관(sangsan.js) 스크린샷 1장 + 상태: node tests/run.js tests/sangsanshot.js 출력폴더
// ss_front.png: 입구 쪽 길에서 올려다본 원통 타워(사용자 사진과 비슷한 각도)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/SANGSAN/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Sangsan&&(Sangsan.ready||Sangsan.error),null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;const S=Sangsan;if(!S.ready)return JSON.stringify({err:S.error||'not ready'});
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const te=S.stats.entranceDeg*Math.PI/180+0.45,Y=S.stats.YT0;const cx=S.C[0]+Math.cos(te)*30,cz=S.C[1]+Math.sin(te)*30;
  g.P.x=cx;g.P.z=cz;window.__cam=[cx,Y+2.2,cz,S.C[0],Y+12,S.C[1]];
  const bb=g.BYDONG.get('129');return JSON.stringify({stats:S.stats,label:bb.label,bp:bb.p.length,bldGeo:!!bb.bldGeo,inTower:!!g.buildingAt(S.C[0],S.C[1])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({draws:Sangsan.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/ss_front.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
