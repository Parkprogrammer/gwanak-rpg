// 도로, 보도, 횡단보도 스크린샷 (켜기/끄기 비교): node tests/run.js tests/roadshots.js 출력폴더
// rd_<이름>.png = roads.js 켬, off_<이름>.png = ?roads=0. ONLY=gate,su 처럼 일부만, NOOFF=1 이면 끈 화면 생략, NOON=1 이면 켠 화면 생략.
// 켠 화면에서는 NPC가 차도 위에 있는 비율도 잰다(Roads.isRoad, 횡단보도는 제외).
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={// [중심 x,z, 카메라 오프셋 dx,dy,dz]
  gate:[-205,-345,-10,9,-34],gatetop:[-210,-400,-20,70,-30],junction:[-150,12,30,30,-26],loop:[440,70,-34,22,30],
  su:[-82,300,-6,7,-30],crossing:[-120,-240,-12,5,-12],east:[700,300,-30,20,-30]};
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
const pick=a=>ONLY.length?a.filter(n=>ONLY.includes(n)):a;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function run(url,prefix,names,extra){const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/ROADS|Error/.test(t))errs.push(t.slice(0,300));});
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.Roads||Roads.ready||Roads.off),null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(800);
  await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+12*60;
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  if(prefix==='rd')console.log('stats',await p.evaluate(()=>JSON.stringify(window.Roads&&Roads.stats)));
  for(const n of names){const v=VIEWS[n];await p.evaluate(v=>{const g=__g;let [x,z,dx,dy,dz]=v;const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];},v);
    await p.evaluate(()=>{for(const s of ['#tour-stamp','#tour-note'])document.querySelectorAll(s).forEach(e=>e.style.display='none');});await p.waitForTimeout(2200);await p.screenshot({path:`${OUT}/${prefix}_${n}.png`});}
  if(extra)await extra(p);
  if(errs.length)console.log(prefix,'errors',errs.slice(0,8));await p.close();}
if(!process.env.NOON)await run(URL+(URL.includes('?')?'&':'?')+'server=off','rd',pick(Object.keys(VIEWS)),async p=>{
  // NPC 보행: 걷는 NPC 위치를 여러 번 표본으로 모아 차도 위(횡단보도 제외) 비율을 잰다
  const r=await p.evaluate(async()=>{const g=__g,R=window.Roads;if(!R||!R.isRoad)return null;g.setSpeed(4);let on=0,all=0,cw=0,sw=0;
    for(let k=0;k<12;k++){await new Promise(res=>setTimeout(res,1500));for(const n of g.npcs){if(!n.vis||n.loc||!n.path||!n.path.length)continue;all++;if(R.isCrosswalk(n.x,n.z))cw++;else if(R.isRoad(n.x,n.z,true))on++;if(R.isSidewalk(n.x,n.z))sw++;}}
    return {samples:all,onMajorRoad:on,onCrosswalk:cw,onSidewalk:sw,crossings:R.crossings().length};});
  console.log('npc',JSON.stringify(r));});
// PERF=1: 휴대폰 크기(390x844), ?gfx=low 에서 그리기 호출 수(renderer.info.render.calls) 켬/끔 비교
async function perf(q,label){const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto(URL+'?server=off&gfx=low'+q,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.Roads||Roads.ready||Roads.off),null,{timeout:240000});await p.keyboard.press('Escape');await p.waitForTimeout(3000);
  const r=await p.evaluate(async()=>{const g=__g,R=g.renderer,o=R.render.bind(R);const xs=[];R.render=(s,c)=>{o(s,c);xs.push(R.info.render.calls);};
    for(const [x,z] of [[-205,-345],[440,70],[-150,12]]){g.P.x=x;g.P.z=z;await new Promise(res=>setTimeout(res,2500));}R.render=o;xs.sort((a,b)=>a-b);return {median:xs[xs.length>>1],max:xs[xs.length-1],frames:xs.length,tris:R.info.render.triangles};});
  console.log('perf',label,JSON.stringify(r));await p.close();}
if(process.env.PERF){await perf('','roads-on');await perf('&roads=0','roads-off');}
if(!process.env.NOOFF)await run(URL+(URL.includes('?')?'&':'?')+'server=off&roads=0','off',pick(Object.keys(VIEWS)));
await b.close();})();
