// 도로 노면 요철 재기 + 301, 303동 사이 도로 사진: node tests/run.js tests/roadsmooth.js 출력폴더
// 재는 것: 301, 303동 구역 차도(OSM 길 211, 213, 222, 223, 225, 251)와 캠퍼스 전체 차도의 중심선을 1m 간격으로 따라가며
//   차가 밟는 높이(Roads.vehH)에서 ±12m 이동 평균을 뺀 요철(bump), 2m 간격 2차 차분(kink)의 최댓값과 95% 값
//   도로 메시 아래로 땅이 뚫고 올라오는 표본 수(pen)와 로딩 시간(Roads.stats.ms)
// 찍는 것: road303.png(301과 303 사이 길을 낮게 내려다봄), road303b.png(303 주차장 진입로 쪽)
const assert=require('node:assert/strict');const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const PRE=process.env.PREFIX||'';
(async()=>{const args=process.env.CHROME_ANGLE?['--use-angle='+process.env.CHROME_ANGLE]:
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const b=await chromium.launch({args});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/ROADS|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&gfx='+(process.env.GFX||'high'),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Roads&&(Roads.ready||Roads.off)&&window.B303&&(B303.ready||B303.off),null,{timeout:300000});
await p.keyboard.press('Escape');await p.waitForTimeout(3000);
await p.evaluate(()=>{
  const patch=Roads.terrain,{attributes,index}=patch.geometry;
  const ground=__g.scene.children.find(m=>m.geometry?.type==='PlaneGeometry'&&m.geometry.parameters.width>800&&m.geometry.parameters.height>800);
  const tiles=[];patch.traverse(m=>{if(m.isMesh)tiles.push(m.geometry);});
  if(tiles.length<2)throw Error('Road grading has no independently culled tiles');
  tiles.sort((a,b)=>a.drawRange.start-b.drawRange.start);
  let end=0;
  for(const tile of tiles){
    const {start,count}=tile.drawRange;
    if(start!==end||count<=0||count%3!==0)throw Error('Gap, overlap or incomplete triangle in road grading tiles');
    end+=count;
    if(tile.index!==index||['position','normal','uv'].some(name=>tile.attributes[name]!==attributes[name]))
      throw Error('Road grading tiles must share geometry buffers');
    // 타일 첫 삼각형의 무게중심은 변이나 꼭짓점을 공유하는 인접 면에 걸치지 않는다.
    const face=[index.getX(start),index.getX(start+1),index.getX(start+2)];
    const center=new THREE.Vector3(),v=new THREE.Vector3();
    for(const i of face)center.add(v.fromBufferAttribute(attributes.position,i));
    center.multiplyScalar(1/3);
    const ray=new THREE.Raycaster(center.clone().add(new THREE.Vector3(0,1000,0)),new THREE.Vector3(0,-1,0));
    let faceIndex;
    for(const [target,recursive] of [[patch,false],[patch,true],[ground,false]]){
      const hits=ray.intersectObject(target,recursive),hit=hits[0];
      if(hits.length!==1||hit.object!==target||hit.point.distanceTo(center)>1e-5||
        hit.face.a!==face[0]||hit.face.b!==face[1]||hit.face.c!==face[2]||
        (faceIndex!==undefined&&faceIndex!==hit.faceIndex))throw Error('Inconsistent road grading pick at index '+start);
      faceIndex=hit.faceIndex;
    }
  }
  if(end!==index.count)throw Error('Road grading tile ranges do not cover the full surface');
});
const st=await p.evaluate(()=>{const g=__g,R=Roads,D=g.D;const CAR=/trunk|primary|secondary|tertiary|residential|living|unclassified|service/;
  const prof=(r)=>{const out=[];const P=r.p;for(let k=1;k<P.length;k++){const L=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);const n=Math.max(1,Math.round(L));for(let j=0;j<n;j++){const f=j/n,x=P[k-1][0]+(P[k][0]-P[k-1][0])*f,z=P[k-1][1]+(P[k][1]-P[k-1][1])*f;out.push(R.isRoad(x,z)?R.vehH(x,z):null);}}return out;};
  const measure=(h)=>{const bump=[],kink=[];for(let i=12;i<h.length-12;i++){if(h[i]==null)continue;let s=0,n=0,ok=true;for(let j=-12;j<=12;j++){if(h[i+j]==null){ok=false;break;}s+=h[i+j];n++;}if(!ok)continue;bump.push(Math.abs(h[i]-s/n));
      if(h[i-2]!=null&&h[i+2]!=null)kink.push(Math.abs(h[i+2]-2*h[i]+h[i-2]));}return {bump,kink};};
  const agg=(ids)=>{let B=[],K=[];for(const i of ids){const r=D.r[i];if(!r||!CAR.test(r.t)||r.tu)continue;const m=measure(prof(r));B=B.concat(m.bump);K=K.concat(m.kink);}
    const q=(a,f)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return +s[Math.min(s.length-1,Math.floor(s.length*f))].toFixed(3);};
    return {n:B.length,bumpMax:q(B,1),bump95:q(B,0.95),kinkMax:q(K,1),kink95:q(K,0.95)};};
  const zone=[211,213,222,223,225,251];const all=[];D.r.forEach((r,i)=>{if(CAR.test(r.t)&&!r.tu)all.push(i);});
  // 301과 303 사이 길(225) 높이 줄: 4m 간격
  const r=D.r[225],h=prof(r);const line=[];for(let i=0;i<h.length;i+=4)line.push(h[i]==null?null:+h[i].toFixed(2));
  // Across the two parallel approaches below 301, use the OSM centreline
  // normals at their mapped vertices. Measure grade beneath the raised curb.
  function section(way,x,z,offsets){
    const q=R.chains().flatMap(c=>c.S).find(q=>q.a.i===way&&q.x===x&&q.z===z);
    const n=Math.hypot(q.nx,q.nz);
    return offsets.map(o=>R.vehH(x+q.nx*o/n,z+q.nz*o/n));
  }
  const upper=section(225,115,1220.2,[-9,-7,0]),lower=section(251,99.2,1217.9,[-2,0,2]);
  return {zone:agg(zone),campus:agg(all),line225:line,upper,lower,roads:{ms:R.stats.ms,fitMs:R.stats.fitMs,smooth:R.stats.smooth},b303Y0:B303.Y0};});
assert.ok(Math.abs(st.upper[0]-st.upper[1])<.10,'301 western sidewalk must carry under 5% crossfall');
assert.ok(Math.abs(st.upper[0]-st.upper[2])<.24,'upper sidewalk and road must share a bench');
assert.ok(Math.max(...st.lower)-Math.min(...st.lower)<.15,'lower service lane must stay level across its width');
assert.ok(st.upper[2]-st.lower[1]>6&&st.upper[2]-st.lower[1]<9,'keep the two approach elevations');
console.log(PRE+'stats',JSON.stringify(st));
// 땅 뚫림(도로 메시 아래 땅이 위로)
const pen=await p.evaluate(()=>{const R=Roads,gH=R.groundHeight,[x0,z0,x1,z1]=__g.D.bounds;let n=0,under=0,worst=0;const W=[[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]];
  R.root.traverse(m=>{if(!m.isMesh||!/roads-(asphalt|sidewalk)/.test(m.name))return;const P=m.geometry.attributes.position,I=m.geometry.index;if(!I)return;
    for(let t=0;t<I.count;t+=3){const a=I.getX(t),bb=I.getX(t+1),c=I.getX(t+2);for(const w of W){const x=P.getX(a)*w[0]+P.getX(bb)*w[1]+P.getX(c)*w[2],y=P.getY(a)*w[0]+P.getY(bb)*w[1]+P.getY(c)*w[2],z=P.getZ(a)*w[0]+P.getZ(bb)*w[1]+P.getZ(c)*w[2];
      if(x<x0||x>x1||z<z0||z>z1)continue;const d=y-gH(x,z);n++;if(d<0){under++;worst=Math.min(worst,d);}}}});return {samples:n,groundAbove:under,worstM:+worst.toFixed(3)};});
console.log(PRE+'pen',JSON.stringify(pen));
assert.ok(pen.worstM>=-.01,'rendered pavement must clear the campus terrain');
// Cross the west landing at 301, including the former exposed seam between kerb and asphalt.
const landing=await p.evaluate(()=>{
  const pavement=[],ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  Roads.root.traverse(mesh=>{if(mesh.isMesh&&/^roads-(asphalt|sidewalk|plain)$/.test(mesh.name))pavement.push(mesh);});
  return [[77.13,1337.21],[77.70,1336.88],[78.22,1336.58]].map(([x,z])=>{
    const floor=Roads.groundHeight(x,z);
    ray.set(new THREE.Vector3(x,floor+2,z),down);
    const hit=ray.intersectObjects(pavement,false)[0];
    return hit&&hit.point.y>=floor ? hit.object.name : null;
  });
});
assert.deepEqual(landing,['roads-sidewalk','roads-sidewalk','roads-asphalt'],'continuous paving to the 301 crossing');
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g,r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&s===g.scene){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
const shot=async(name,cx,cz,ex,ez,dy)=>{await p.evaluate(([cx,cz,ex,ez,dy])=>{const g=__g;const y=Roads.vehH(cx,cz),ye=Roads.vehH(ex,ez);g.P.x=cx;g.P.z=cz;window.__cam=[cx,y+dy,cz,ex,ye,ez];},[cx,cz,ex,ez,dy]);
  await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/${PRE}${name}.png`});};
await shot('road303',88,1440,88,1290,3.2);
await shot('road303b',95,1200,87,1330,4.5);
if(errs.length)console.log('errors',errs.slice(0,8));await b.close();})();
