// 예술, 사범, 생활과학 구역 건물(zone-arts.js) 상태 + 스크린샷: node tests/run.js tests/zoneartstest.js 출력폴더
// ZA_SHOTS="art,edu" 처럼 고르면 그 장면만. ZA_NIGHT=1 이면 21시
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
// [이름, 플레이어 x,z, 카메라 x,높이,z, 볼 곳 x,높이,z] (높이는 지면 기준)
const SHOTS=[["art",180,-120,110,40,-40,215,8,-150],["art2",250,-200,300,30,-230,190,8,-150],["music",200,-40,140,26,10,205,8,-70],["edu",380,200,300,40,130,390,8,230],
  ["edu2",420,260,470,45,320,350,10,230],["eco",250,-280,170,45,-340,270,12,-270],["museum",98,-240,70,20,-200,100,6,-262],["gym",90,-560,60,30,-510,90,6,-590],
  ["su",-40,330,-10,22,370,-40,8,300],["fac",239,480,270,18,500,239,6,454]];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/ZONE-ARTS/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ZoneArts&&(ZoneArts.ready||ZoneArts.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const night=!!process.env.ZA_NIGHT;const pick=(process.env.ZA_SHOTS||'').split(',').filter(Boolean);
console.log(await p.evaluate((night)=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+(night?21:13)*60;const r=g.renderer,o=r.render.bind(r);
  r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  return JSON.stringify({err:ZoneArts.error,stats:ZoneArts.stats,sh:window.StudentHall&&StudentHall.off});},night));
// 앞면 장면: ZA_FRONT="63,70" 이면 그 동 앞 변 가운데에서 바깥 법선 쪽 d m, ZA_SPOT="76-1,wall" 이면 그 자리 대각선 위
const extra=await p.evaluate(([fr,spv])=>{const out=[],st=ZoneArts.stats.bld;
  for(const d of fr){const q=st[d];if(!q||!q.fm)continue;const D=d==="63"?55:45;const cx=q.fm[0]+q.fn[0]*D,cz=q.fm[1]+q.fn[1]*D;out.push(["front_"+d,cx,cz,cx,10,cz,q.fm[0],6,q.fm[1]]);}
  for(const k of spv){const q=st[k];if(!q||q.x==null)continue;const R=k==="wall"?16:45;out.push(["spot_"+k,q.x+R,q.z+R,q.x+R,R*0.45,q.z+R,q.x,k==="wall"?5:3,q.z]);}
  return out;},[(process.env.ZA_FRONT||'').split(',').filter(Boolean),(process.env.ZA_SPOT||'').split(',').filter(Boolean)]);
if(extra.length&&!pick.length)SHOTS.length=0;SHOTS.push(...extra);
for(const s of SHOTS){if(pick.length&&!pick.includes(s[0])&&!/^(front|spot)_/.test(s[0]))continue;
  await p.evaluate((s)=>{const g=__g;g.P.x=s[1];g.P.z=s[2];const h=(x,z)=>g.hAt(x,z);window.__cam=[s[3],h(s[3],s[5])+s[4],s[5],s[6],h(s[6],s[8])+s[7],s[8]];},s);
  await p.waitForTimeout(4500);await p.screenshot({path:OUT+'/za_'+s[0]+(night?'_night':'')+'.png'});}
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,draws:ZoneArts.stats.draws})));
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
