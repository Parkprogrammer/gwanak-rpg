// 규장각(103동) 절차 모델 스크린샷: node tests/run.js tests/kyushot.js 출력폴더
// kyu_air.png = 사진처럼 입구 쪽 위에서 내려다본 모습, kyu_gate.png = 입구 앞 표지석 쪽 눈높이
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off',OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(/kyujanggak/.test(m.text()))errs.push(m.text());});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.KYUJANGGAK&&KYUJANGGAK.ready&&window.BUILDINGS&&BUILDINGS.ready,null,{timeout:200000}).catch(()=>{});
await p.keyboard.press('Escape');await p.waitForTimeout(800);
const info=await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const b=g.B.find(b=>b.dong==="103");const st=KYUJANGGAK.stats;const [x,z]=st.center;const dn=g.NODES[b.door];let dx=dn[0]-x,dz=dn[1]-z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const y=st.yTerrace;const cx=x+dx*95-dz*40,cz=z+dz*95+dx*40;g.P.x=x+dx*60;g.P.z=z+dz*60;
  window.__cam=[cx,y+38,cz,x,y+6,z];window.__kyu=[x,z,dx,dz,y];return JSON.stringify({label:b.label,stats:st,mat:b.mesh.material.visible,hit:typeof b.mesh});});
console.log(info);await p.waitForTimeout(5000);await p.screenshot({path:OUT+'/kyu_air.png'});
await p.evaluate(()=>{const g=__g;const [x,z,dx,dz,y]=window.__kyu;const s=KYUJANGGAK.stats.stone;const cx=x+dx*70+dz*18,cz=z+dz*70-dx*18;window.__cam=[cx,g.hAt(cx,cz)+3,cz,x,y+4,z];});await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/kyu_gate.png'});
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
