// 노루와 점프 코스 화면 확인: node tests/run.js tests/roeshot.js 출력폴더
// roe_deer.png(수컷, 암컷, 흰 노루 가까이), roe_bound.png(껑충 뛰는 중), roe_course.png(통나무, 징검돌, 빛나는 발자국), roe_run.png(점프 중), roe_npc.png(노루 jumping 선배)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/roe|ROE|CRITTERS|Shader|WebGLProgram|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&wild=off&roe=white',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Critters&&Critters.roe&&window.RoeJump&&RoeJump.ready&&window.Legends&&Legends.loaded,null,{timeout:300000});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+17.6*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
const shot=async(n,fn,wait=1800)=>{try{const r=await p.evaluate(fn);if(r)console.log(n,JSON.stringify(r));}catch(e){console.log(n,'ERR',String(e).slice(0,300));}await p.waitForTimeout(wait);await p.screenshot({path:`${OUT}/${n}.png`});};
await shot('roe_deer',()=>{document.body.dataset.season='summer';const g=__g,C=Critters.roe,RJ=RoeJump;const c=RJ.at(24);const L=C.list.filter(d=>!d.guide);const nx=-c.dz,nz=c.dx;
  L.slice(0,3).forEach((d,i)=>{d.x=d.hx=c.x+nx*(-2.2+i*2.2)+c.dx*(i%2)*1.2;d.z=d.hz=c.z+nz*(-2.2+i*2.2)+c.dz*(i%2)*1.2;d.thr=0;d.flee=0;d.gone=0;d.mode=i===1?'alert':'graze';d.mt=60;d.zone='mt';d.male=i!==1;d.white=i===2;d.yaw=-Math.atan2(nz,nx)+(i-1)*0.6;});
  Critters.roe.white(true);L.forEach(d=>{if(L.indexOf(d)>2){d.gone=999;}});L[2].white=true;
  g.P.x=c.x+c.dx*30;g.P.z=c.z+c.dz*30;const y=g.hAt(c.x,c.z);window.__cam=[c.x-c.dx*5.5+nx*1,y+1.6,c.z-c.dz*5.5+nz*1,c.x,y+0.6,c.z];return {n:C.list.length,white:C.whiteToday,vis:C.visible().length};},2500);
await shot('roe_winter',()=>{document.body.dataset.season='winter';return {};},1500);
await shot('roe_bound',()=>{document.body.dataset.season='';const g=__g,C=Critters.roe,RJ=RoeJump;const a=RJ.at(20),b=RJ.at(60);C.list.forEach(d=>{if(!d.guide)d.gone=999;});C.guideOn(a.x,a.z);C.goTo(b.x,b.z,4);const y=g.hAt(a.x,a.z);
  const nx=-a.dz,nz=a.dx;window.__cam=[a.x+nx*6+a.dx*8,y+1.8,a.z+nz*6+a.dz*8,a.x+a.dx*6,y+0.7,a.z+a.dz*6];return {g:C.guide.active};},2200);
await shot('roe_course',()=>{const g=__g,RJ=RoeJump;Legends.S.step.roe_jump=4;Critters.roe.guideOff();const c=RJ.at(44);const nx=-c.dz,nz=c.dx;g.P.x=c.x;g.P.z=c.z;RJ.build();
  const y=g.hAt(c.x,c.z);window.__cam=[c.x-c.dx*14+nx*6,y+7,c.z-c.dz*14+nz*6,c.x+c.dx*2,y,c.z+c.dz*2];return {len:RJ.LEN};},3000);
await shot('roe_run',()=>{const g=__g,RJ=RoeJump;const s0=RJ.at(0.5);g.P.x=s0.x;g.P.z=s0.z;const ok=RJ.start();window.__cam=null;g.camDist=14;return {ok,state:RJ.state};},4200);
await shot('roe_jump',()=>{const g=__g,RJ=RoeJump;const c=RJ.at(15.2);g.P.x=c.x;g.P.z=c.z;RJ.R.prevS=15.1;RJ.J.t=-1;RJ.jump();const nx=-c.dz,nz=c.dx;const y=g.hAt(c.x,c.z);window.__cam=[c.x+nx*6,y+1.8,c.z+nz*6,c.x+c.dx*1,y+1,c.z+c.dz*1];return {state:RJ.state,J:RJ.J.h};},280);
await p.evaluate(()=>RoeJump.stop());
await p.evaluate(()=>{const g=__g,b=g.BYDONG.get('15');g.t=g.dayIdx()*1440+11*60;g.P.x=b.c[0]+20;g.P.z=b.c[1]-25;});await p.waitForTimeout(1500);
await shot('roe_npc',()=>{const g=__g,N=RoeJump.NPC;g.t=g.dayIdx()*1440+11*60;g.P.x=N.x+4;g.P.z=N.z+4;const y=g.hAt(N.x,N.z);window.__cam=[N.x+3.5,y+2.2,N.z+3.5,N.x,y+1.2,N.z];return {x:N.x,z:N.z,obj:!!N.obj};},2500);
console.log('errors',JSON.stringify(errs.slice(0,12)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
