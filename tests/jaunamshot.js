// 자운암(jaunam.js) 스크린샷 + 상태: node tests/run.js tests/jaunamshot.js 출력폴더
// jaun_front.png: 능선길 쪽(서쪽) 위에서 법당과 마애불 절벽, jaun_buddha.png: 마당에서 마애불과 촛불 단, jaun_night.png: 밤 촛불과 문살 불빛
// SHOT_ROLES=1 이면 스님, 목사 차림(직업 복장 고정)도 찍는다(uni_monk.png, uni_pastor.png)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/JAUNAM|UNIFORM/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Jaunam&&(Jaunam.ready||Jaunam.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed&&g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  if(!Jaunam.ready||!Jaunam.P)return JSON.stringify({error:Jaunam.error});const P=Jaunam.P,F=P.FC,L=Jaunam.stats.level;
  g.P.x=P.spawn[0];g.P.z=P.spawn[1];window.__cam=[F[0]-30,L+9,F[1]+6,F[0]+9,L+3.5,F[1]-1];
  return JSON.stringify({stats:Jaunam.stats,flat:Jaunam.stats.flat,ground:g.hAt(P.O[0],P.O[1]),solidPOI:Jaunam.solidAt(P.O[0],P.O[1])});});
console.log(info);await p.waitForTimeout(5000);
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,tris:__g.renderer.info.render.triangles})));
await p.screenshot({path:OUT+'/jaun_front.png'});
await p.evaluate(()=>{const P=Jaunam.P,F=P.FC,L=Jaunam.stats.level,C=P.cliff;window.__cam=[C.fx-9,L+2.4,C.cz-3.5,C.fx,L+4.8,C.cz];});
await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/jaun_buddha.png'});
await p.evaluate(()=>{const g=__g;g.t=(g.dayIdx()+1)*1440+4*60+30;const P=Jaunam.P,F=P.FC,L=Jaunam.stats.level;window.__cam=[F[0]-14,L+4,F[1]+9,F[0]+10,L+2.5,F[1]];});
await p.waitForTimeout(3000);await p.screenshot({path:OUT+'/jaun_night.png'});
if(process.env.SHOT_ROLES){for(const role of ['monk','pastor']){const r=await p.evaluate(async role=>{const g=__g;g.t=(g.dayIdx()+1)*1440+13*60;
    try{__rpg.role=role;__rpg.started=true;}catch(e){}if(window.JobsExt&&JobsExt._test&&JobsExt._test.setStage)JobsExt._test.setStage(role,role==='monk'?2:2);
    if(window.Custom){Custom.S.on=true;Custom.S.fit='hood';Custom.S.top='#ff6b6b';Custom.apply();}
    await new Promise(r=>setTimeout(r,900));const P=g.P;const F=Jaunam.P.FC;P.x=Jaunam.P.spawn[0];P.z=Jaunam.P.spawn[1];P.yaw=-Math.PI/2;
    const y=g.hAt(P.x,P.z);window.__cam=[P.x-3.2,y+1.6,P.z+1.2,P.x,y+1.0,P.z];
    return JSON.stringify({role,uni:window.Custom&&Custom.uniform?Custom.uniform():null,pub:window.Custom?Custom.pub():null});},role);
  console.log(r);await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/uni_'+role+'.png'});}}
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
