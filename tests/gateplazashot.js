// 정문 광장(gate-plaza.js) 확인: 사진과 같은 각도(정문 북쪽 위에서 캠퍼스, 관악산 쪽을 내려다봄) 스크린샷 1장 + 통계.
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gateplazashot.js 출력폴더
//   Q='&gfx=low' 처럼 주소 덧붙이기, PRE=스크린샷 앞머리(기본 gp)
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  p.on('console',m=>{const t=m.text();if(/GATE-PLAZA/.test(t))console.log('console:',t.slice(0,600));});
  await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.GatePlaza&&(GatePlaza.ready||GatePlaza.error),null,{timeout:300000});
  await p.waitForTimeout(12000);// 숨김 정리(3초, 10초)까지
  await p.keyboard.press('Escape');
  const st=await p.evaluate(()=>({stats:GatePlaza.stats,error:GatePlaza.error||null,hidden:GatePlaza.hidden.slice(0,40),level:GatePlaza.level,children:GatePlaza.root.children.map(m=>m.name)}));
  st.near=await p.evaluate(()=>{const T=THREE,bx=new T.Box3(),out=[];const A=window.ASSETS;
    for(const o of __g.scene.children){bx.setFromObject(o);if(bx.isEmpty())continue;const cx=(bx.min.x+bx.max.x)/2,cz=(bx.min.z+bx.max.z)/2,h=bx.max.y-bx.min.y;
      if(Math.hypot(cx+230,cz+484)<40&&h>6)out.push({name:o.name,type:o.type,vis:o.visible,h:+h.toFixed(1),w:+(bx.max.x-bx.min.x).toFixed(1),c:[+cx.toFixed(1),+cz.toFixed(1)],isAssetsGate:!!(A&&A.gate===o),kids:o.children.length});}
    return {list:out,assetsGate:!!(A&&A.gate)};});
  console.log(JSON.stringify(st,null,1));fs.writeFileSync(`${OUT}/gateplaza.json`,JSON.stringify(st,null,1));
  await p.evaluate(()=>{for(const e of document.body.querySelectorAll('*')){if(e.tagName==='CANVAS'||e.querySelector('canvas'))continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.display='none';}try{__g.scene.traverse(o=>{if(o.isSprite)o.visible=false;});}catch(_){}
    const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+15*60;const D=Math.atan2(2.1,18),NX=Math.sin(D),NZ=Math.cos(D),y0=GatePlaza.level;
    const at=lz=>[-230.2+lz*NX,-484.6+lz*NZ];const c=at(-43),t=at(60);g.P.x=c[0];g.P.z=c[1]+6;
    const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,cam)=>{if(cam.isPerspectiveCamera){cam.fov=47;cam.updateProjectionMatrix();cam.position.set(c[0],y0+18,c[1]);cam.lookAt(t[0],y0+10.3,t[1]);cam.updateMatrixWorld();}o(s,cam);};});
  await p.waitForTimeout(4000);await p.screenshot({path:`${OUT}/${process.env.PRE||'gp'}_photoangle.png`});
  if(errs.length)console.log('errors',errs.slice(0,5));await b.close();})();
