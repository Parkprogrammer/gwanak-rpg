// 미술관 MoA(moa.js, 151동)와 행정관(admin-hall.js, 60동) 스크린샷 각 1장 + 상태: node tests/run.js tests/moashot.js 출력폴더
// moa.png: 낮은 쪽(북서) 비스듬히 아래에서 본 뜬 상자와 코어, 로비. admin.png: 총장잔디 쪽에서 본 정면(루버, 처마, 열주, 국기)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/\[MoA\]|\[AdminHall\]/.test(m.text()))console.log(m.text());});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.MoA&&(MoA.ready||MoA.error)&&window.AdminHall&&(AdminHall.ready||AdminHall.error),null,{timeout:240000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const out={moa:MoA.ready?MoA.stats:{err:MoA.error||'not ready'},admin:AdminHall.ready?AdminHall.stats:{err:AdminHall.error||'not ready'}};
  if(MoA.ready){const S=MoA.stats,[x,z]=S.center,u=S.axis,w=S.side;const cx=x-u[0]*55-w[0]*42,cz=z-u[1]*55-w[1]*42;g.P.x=cx;g.P.z=cz;window.__cam=[cx,S.gMin+5,cz,x,S.YD+3,z];}
  const b151=g.BYDONG.get('151'),b60=g.BYDONG.get('60');out.keep={moaP:b151.p.length,adminP:b60.p.length,moaGeo:!!b151.bldGeo,adminGeo:!!b60.bldGeo,hit151:!!g.buildingAt(b151.c[0],b151.c[1]),hit60:!!g.buildingAt(b60.c[0],b60.c[1])};
  return JSON.stringify(out);});
console.log(info);await p.waitForTimeout(5000);
console.log('moa calls',await p.evaluate(()=>JSON.stringify({draws:MoA.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/moa.png'});
await p.evaluate(()=>{const S=MoA.stats,[x,z]=S.center,u=S.axis,w=S.side;const cx=x-u[0]*150+w[0]*190,cz=z-u[1]*150+w[1]*190;window.__cam=[cx,S.gMin+40,cz,x,S.YD+4,z];});await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/moa_mid.png'});
await p.evaluate(()=>{const g=__g;if(!AdminHall.ready)return;const S=AdminHall.stats,[x,z]=S.center,f=S.front,u=S.axis;const cx=x+f[0]*72+u[0]*28,cz=z+f[1]*72+u[1]*28;g.P.x=cx;g.P.z=cz;window.__cam=[cx,S.Y0+6,cz,x,S.Y0+9,z];});
await p.waitForTimeout(4000);
console.log('admin calls',await p.evaluate(()=>JSON.stringify({draws:AdminHall.stats.draws,calls:__g.renderer.info.render.calls})));
await p.screenshot({path:OUT+'/admin.png'});
await p.evaluate(()=>{const S=AdminHall.stats,[x,z]=S.center,f=S.front,u=S.axis;const cx=x+f[0]*230-u[0]*120,cz=z+f[1]*230-u[1]*120;window.__cam=[cx,S.Y0+45,cz,x,S.Y0+8,z];});await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/admin_mid.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
