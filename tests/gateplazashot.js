// 정문 광장(gate-plaza.js) 확인: 사진과 같은 각도(정문 북쪽 위에서 캠퍼스, 관악산 쪽을 내려다봄) 스크린샷 1장 + 통계.
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gateplazashot.js 출력폴더
//   Q='&gfx=low' 처럼 주소 덧붙이기, PRE=스크린샷 앞머리(기본 gp)
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle='+(process.env.CHROME_ANGLE||'swiftshader'),'--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1200,height:800}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  p.on('console',m=>{const t=m.text();if(/GATE-PLAZA/.test(t))console.log('console:',t.slice(0,600));});
  await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.GatePlaza&&(GatePlaza.ready||GatePlaza.error),null,{timeout:300000});
  await p.waitForTimeout(+(process.env.WAIT||25000));// 숨김 정리(3초, 10초)까지
  await p.keyboard.press('Escape');
  const markings=await p.evaluate(()=>{
    const geo=GatePlaza.root.getObjectByName('gplaza-decal').geometry,{position,uv}=geo.attributes;
    // Measure both strips against the same stop line, perpendicular to the angled carriageway.
    const dx=20.8,dz=49,length=Math.hypot(dx,dz);
    const stopZ=-427.8,stopX=-251+(stopZ+472.9)*dx/dz;
    return [3,4].map(swatch=>{
      const u=(512+swatch*64+32)/2048,v=1-(1536+32)/2048;
      let north=Infinity,atStop=-Infinity;
      for(let i=0;i<position.count;i++)if(Math.abs(uv.getX(i)-u)<1e-5&&Math.abs(uv.getY(i)-v)<1e-5){
        const x=position.getX(i),z=position.getZ(i);
        north=Math.min(north,z);atStop=Math.max(atStop,((x-stopX)*dx+(z-stopZ)*dz)/length);
      }
      return {north,atStop};
    });
  });
  for(const {north,atStop} of markings)require('node:assert/strict').ok(north < -483 && Math.abs(atStop)<.25, `Gate lane guide from z=${north} ends ${atStop} m from the crossing`);
  const st=await p.evaluate(()=>({stats:GatePlaza.stats,error:GatePlaza.error||null,hidden:GatePlaza.hidden.slice(0,40),level:GatePlaza.level,children:GatePlaza.root.children.map(m=>m.name)}));
  st.near=await p.evaluate(()=>{const T=THREE,bx=new T.Box3(),out=[];const A=window.ASSETS;
    for(const o of __g.scene.children){bx.setFromObject(o);if(bx.isEmpty())continue;const cx=(bx.min.x+bx.max.x)/2,cz=(bx.min.z+bx.max.z)/2,h=bx.max.y-bx.min.y;
      if(Math.hypot(cx+230,cz+484)<40&&h>6)out.push({name:o.name,type:o.type,vis:o.visible,h:+h.toFixed(1),w:+(bx.max.x-bx.min.x).toFixed(1),c:[+cx.toFixed(1),+cz.toFixed(1)],isAssetsGate:!!(A&&A.gate===o),kids:o.children.length});}
    return {list:out,assetsGate:!!(A&&A.gate)};});
  if(process.env.PROBE)st.probe=await p.evaluate(pts=>{const T=THREE,bx=new T.Box3(),out=[];const D=Math.atan2(2.1,18),EX=Math.cos(D),EZ=-Math.sin(D),NX=Math.sin(D),NZ=Math.cos(D);
    const w=(lx,lz)=>[-230.2+lx*EX+lz*NX,-484.6+lx*EZ+lz*NZ];const P=pts.map(q=>w(q[0],q[1]));__g.scene.updateMatrixWorld(true);
    __g.scene.traverse(o=>{if(!o.isMesh)return;bx.setFromObject(o);if(bx.isEmpty())return;const sz=[bx.max.x-bx.min.x,bx.max.y-bx.min.y,bx.max.z-bx.min.z];if(sz[0]>80||sz[2]>80)return;
      for(const [i,q] of P.entries()){if(q[0]>bx.min.x-1&&q[0]<bx.max.x+1&&q[1]>bx.min.z-1&&q[1]<bx.max.z+1){const anc=[];let a=o;while(a&&a!==__g.scene){anc.push((a.name||a.type)+(a.visible?'':'(h)'));a=a.parent;}
        out.push({pt:i,anc:anc.join('<'),geo:o.geometry.type,sz:sz.map(v=>+v.toFixed(1)),inst:o.isInstancedMesh?o.count:0,src:o.userData.__src||''});break;}}});return out.slice(0,80);},[[6,12],[8,-8],[10,-4],[4,-12],[12,-10]]);
  console.log(JSON.stringify(st,null,1));fs.writeFileSync(`${OUT}/gateplaza.json`,JSON.stringify(st,null,1));
  await p.evaluate(()=>{for(const e of document.body.querySelectorAll('*')){if(e.tagName==='CANVAS'||e.querySelector('canvas'))continue;const cs=getComputedStyle(e);if(cs.position==='fixed'||cs.position==='absolute')e.style.display='none';}try{__g.scene.traverse(o=>{if(o.isSprite)o.visible=false;});}catch(_){}
    const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+15*60;const D=Math.atan2(2.1,18),NX=Math.sin(D),NZ=Math.cos(D),y0=GatePlaza.level;
    window.__gpCam=null;const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,cam)=>{const k=window.__gpCam;if(k&&cam.isPerspectiveCamera){cam.fov=k[6];cam.updateProjectionMatrix();cam.position.set(k[0],k[1],k[2]);cam.lookAt(k[3],k[4],k[5]);cam.updateMatrixWorld();}o(s,cam);};});
  // 시점: [카메라 X, Z(조형물 좌표), 높이, 볼 곳 X, Z, 높이, fov]
  const VIEWS={photoangle:[0,-43,18,0,60,10.3,47],front:[5,-17,1.6,-2,2,6.5,62],userangle:[22,-26,32,-2,6,0,50]};
  const only=(process.env.VIEWS||'').split(',').filter(Boolean);
  for(const [n,v] of Object.entries(VIEWS)){if(only.length&&!only.includes(n))continue;
    await p.evaluate(v=>{const D=Math.atan2(2.1,18),EX=Math.cos(D),EZ=-Math.sin(D),NX=Math.sin(D),NZ=Math.cos(D),y0=GatePlaza.level;const w=(lx,lz)=>[-230.2+lx*EX+lz*NX,-484.6+lx*EZ+lz*NZ];
      const c=w(v[0],v[1]),t=w(v[3],v[4]);__g.P.x=c[0];__g.P.z=c[1];window.__gpCam=[c[0],y0+v[2],c[1],t[0],y0+v[5],t[1],v[6]];},v);
    await p.waitForTimeout(3000);await p.screenshot({path:`${OUT}/${process.env.PRE||'gp'}_${n}.png`});}
  {const url=await p.evaluate(()=>GatePlaza._atlas&&GatePlaza._atlas.toDataURL?GatePlaza._atlas.toDataURL('image/png'):null);if(url)fs.writeFileSync(`${OUT}/gp_atlas.png`,Buffer.from(url.split(',')[1],'base64'));}
  if(errs.length)console.log('errors',errs.slice(0,5));await b.close();})();
