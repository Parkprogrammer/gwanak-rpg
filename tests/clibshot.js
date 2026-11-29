// 중앙도서관 본관, 관정관(central-library.js) 스크린샷 + 상태: node tests/run.js tests/clibshot.js 출력폴더
// clib_photo.png: 서쪽 위에서 본관(왼쪽)과 관정관 포털 면(오른쪽), 사용자 사진과 비슷한 각도. CLIB_LOW=1 이면 ?gfx=low
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:720}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
p.on('console',m=>{const t=m.text();if(/CLIB|ERROR|Shader|shader/.test(t))console.log(t.slice(0,600));});
await p.goto(URL+'?server=off'+(process.env.CLIB_LOW?'&gfx=low':''),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.CentralLib&&CentralLib.ready,null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+13*60;const F=CentralLib.frame;if(!F)return JSON.stringify({err:CentralLib.error});
  const P=(u,v)=>{if(F.flip)u=F.bl-u;return [F.O[0]+F.ax[0]*u+F.nn[0]*v,F.O[1]+F.ax[1]*u+F.nn[1]*v];};
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const c=P(-70,-85),t=P(15,-10);window.__cam=[c[0],g.hAt(c[0],c[1])+30,c[1],t[0],F.yB-4,t[1]];
  // 포털 아래(터널 계단 가운데)는 지나갈 수 있고, 코어와 띠 북동쪽은 막히는지
  const mid=P((F.PU0+F.PU1)/2,5),core=P(-12,0),strip=P(60,6);const b62=g.B.find(b=>b.dong==="62"),b621=g.B.find(b=>b.dong==="62-1");
  g.P.x=c[0];g.P.z=c[1];
  return JSON.stringify({stats:CentralLib.stats,frame:{yB:F.yB,yT:F.yT,PU0:F.PU0,PU1:F.PU1,flip:F.flip},main:CentralLib.main,portalFree:!g.buildingAt(mid[0],mid[1]),coreBlocked:!!g.buildingAt(core[0],core[1]),stripBlocked:!!g.buildingAt(strip[0],strip[1]),
    top62:b62.top,top621:b621.top,label:b621.labelS&&b621.labelS.position.y,blds:window.BUILDINGS&&BUILDINGS.stats&&BUILDINGS.stats.fail});});
console.log(info);await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>JSON.stringify({calls:__g.renderer.info.render.calls,clib:CentralLib.stats.draws})));
await p.screenshot({path:OUT+'/clib_photo.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
