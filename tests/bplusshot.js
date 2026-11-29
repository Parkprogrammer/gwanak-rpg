// 남은 일반 상자 전용 모델(bld-plus.js) 상태 + 전후 스크린샷: node tests/run.js tests/bplusshot.js 출력폴더
// BP_BEFORE=1 이면 ?bplus=0 으로도 같은 자리를 찍는다(before_*.png)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const SHOTS=[['dorm902',[530,22,0],[575,14,60]],['dorm905',[700,30,40],[655,20,95]],['global',[520,30,-310],[565,20,-370]],['family',[640,25,-500],[690,10,-540]],
  ['b201',[-205,22,520],[-228,8,565]],['b149',[-75,22,-300],[-29,8,-270]],['town',[-700,60,-560],[-820,10,-650]],['kberi',[-10,25,-140],[-34,8,-180]]];
async function run(b,q,pre){const p=await b.newPage({viewport:{width:900,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  p.on('console',m=>{if(/BPLUS/.test(m.text()))console.log(m.text().slice(0,400));});
  await p.goto(URL+'?server=off'+q,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.BldPlus&&(BldPlus.ready||BldPlus.off||BldPlus.error)&&window.ZoneSouth&&ZoneSouth.ready,null,{timeout:240000}).catch(()=>{});
  await p.keyboard.press('Escape');await p.waitForTimeout(1500);
  console.log(pre,await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
    // 떠 있는지: 맡은 건물마다 지오메트리 최저 y 와 외곽선 둘레 최저 지면 비교
    let fl=0,worst=0;const gh=(window.Roads&&Roads.groundHeight)||g.hAt;for(const b of g.B){if(!b._bplus||!b.mesh.geometry)continue;const pa=b.mesh.geometry.attributes.position.array;let mn=1e9;for(let i=1;i<pa.length;i+=3)mn=Math.min(mn,pa[i]);
      let gm=1e9;for(const q of b.p)gm=Math.min(gm,gh(q[0],q[1]));if(mn>gm+0.05){fl++;worst=Math.max(worst,mn-gm);}}
    return JSON.stringify({err:BldPlus.error,stats:BldPlus.off?'off':{n:BldPlus.stats.n,groups:BldPlus.stats.groups,tris:BldPlus.stats.tris,err:BldPlus.stats.err},floating:fl,worst:+worst.toFixed(2)});}));
  for(const [n,c,t] of SHOTS){await p.evaluate(([c,t])=>{const y=__g.hAt(c[0],c[2]);window.__cam=[c[0],Math.max(c[1],y+c[1]*0.6),c[2],t[0],__g.hAt(t[0],t[2])+t[1],t[2]];},[c,t]);await p.waitForTimeout(3500);
    await p.screenshot({path:OUT+'/'+pre+n+'.png'});}
  console.log(pre,'calls',await p.evaluate(()=>__g.renderer.info.render.calls));
  console.log(pre,errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await p.close();}
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  if(process.env.BP_BEFORE)await run(b,'&bplus=0','before_');await run(b,'','after_');await b.close();})();
