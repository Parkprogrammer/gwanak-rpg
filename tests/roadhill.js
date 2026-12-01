// 도로 위 잔디, 식생 정리 + 언덕 차량 자세 확인: node tests/run.js tests/roadhill.js 출력폴더
// 찍는 것: hill.png(가장 가파른 셔틀 노선 지점 옆에서, 셔틀, 배경 차량이 그 자리에 오게 맞춤), gate.png(정문 앞 도로)
// 재는 것: 도로 메시 아래로 땅이 뚫고 올라오는 표본 수(pen), 도로, 인도 위 식생 인스턴스 수(veg), 차량 기울기(pose)
// GFX=high|mid|low (기본 high: 풀이 보이는 단계), PREFIX=파일 앞머리
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const PRE=process.env.PREFIX||'';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/ROADS|Error|VehPose/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&gfx='+(process.env.GFX||'high'),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&ASSETS.traffic&&(!window.Roads||Roads.ready||Roads.off),null,{timeout:300000});
await p.keyboard.press('Escape');await p.waitForTimeout(4000);
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
  const g=__g,r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&s===g.scene){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
// 1) 측정
const st=await p.evaluate(()=>{const g=__g,R=window.Roads,out={};const gH=R&&R.groundHeight||g.hAt;
  // 도로 메시 표본: 삼각형 안 7점에서 (도로 높이 - 땅 높이)
  if(R&&R.root){let n=0,under=0,close=0,worst=0;const W=[[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5],[2/3,1/6,1/6],[1/6,2/3,1/6],[1/6,1/6,2/3]];
    R.root.traverse(m=>{if(!m.isMesh||!/roads-(asphalt|sidewalk)/.test(m.name))return;const P=m.geometry.attributes.position,I=m.geometry.index;if(!I)return;
      for(let t=0;t<I.count;t+=3){const a=I.getX(t),bb=I.getX(t+1),c=I.getX(t+2);for(const w of W){const x=P.getX(a)*w[0]+P.getX(bb)*w[1]+P.getX(c)*w[2],y=P.getY(a)*w[0]+P.getY(bb)*w[1]+P.getY(c)*w[2],z=P.getZ(a)*w[0]+P.getZ(bb)*w[1]+P.getZ(c)*w[2];
        const d=y-gH(x,z);n++;if(d<0){under++;worst=Math.min(worst,d);}else if(d<0.02)close++;}}});
    out.pen={samples:n,groundAbove:under,within2cm:close,worstM:+worst.toFixed(3)};}
  // 도로, 인도, 횡단보도 위 식생(나무, 풀, 덤불, 꽃): 0 크기가 아닌 인스턴스
  if(R&&R.isRoad){const on=(x,z)=>R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z);const M=new THREE.Matrix4(),v=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Quaternion();const veg={};
    g.scene.traverse(o=>{if(!o.isInstancedMesh||(R.root&&o.parent===R.root))return;const nm=o.userData.gwGrass?'grass':o.userData.veg?('veg:'+(o.name||o.geometry.type)):(o.count>300&&o.castShadow&&o.instanceColor)?'forest':null;if(!nm)return;
      let k=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.decompose(v,q,s);if(s.x<1e-3)continue;if(on(v.x,v.z))k++;}veg[nm]=(veg[nm]||0)+k;});out.veg=veg;}
  // 가장 가파른 셔틀 노선 지점(20m 기준)
  const pts=g.busPts;let best=null;let acc=0;const cum=[0];for(let i=1;i<pts.length;i++){acc+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(acc);}
  for(let i=0;i<pts.length;i++){let j=i;while(j<pts.length-1&&cum[j]-cum[i]<20)j++;if(cum[j]-cum[i]<15)continue;const s=Math.abs(g.hAt(pts[j][0],pts[j][1])-g.hAt(pts[i][0],pts[i][1]))/(cum[j]-cum[i]);
    if(!best||s>best.s)best={s,i,j,x:(pts[i][0]+pts[j][0])/2,z:(pts[i][1]+pts[j][1])/2,dx:(pts[j][0]-pts[i][0])/(cum[j]-cum[i]),dz:(pts[j][1]-pts[i][1])/(cum[j]-cum[i]),d:(cum[i]+cum[j])/2};}
  out.hill=best&&{slope:+best.s.toFixed(3),x:Math.round(best.x),z:Math.round(best.z),d:Math.round(best.d)};window.__hill=best;return out;});
console.log(PRE+'stats',JSON.stringify(st));
// 2) 언덕: 셔틀 한 대가 그 자리에 오는 시각을 찾아 맞추고, 배경 차량 두 대도 옆에 둔다
const hp=await p.evaluate(async()=>{const g=__g,h=window.__hill;if(!h)return null;const SH=g.SH;
  // 시간표 위치 재현(index.html lineAt 과 같은 식)
  const lineAt=(L,tau)=>{const A=L.arr,N=A.length;let i=N-1;while(i>0&&A[i]>tau)i--;if(tau<=L.dep[i])return L.sd[i];const t1=i+1<N?A[i+1]:L.T,u=(tau-L.dep[i])/Math.max(1e-6,t1-L.dep[i]);const e=u-0.3*Math.sin(2*Math.PI*u)/(2*Math.PI);return L.sd[i]+e*(L.sd[i+1]-L.sd[i]);};
  g.setSpeed(0);g.P.x=h.x-h.dz*16;g.P.z=h.z+h.dx*16;g.t=g.dayIdx()*1440+11*60;g.simStep(0.01,true);let pick=null;const t0=g.t;for(const b of g.buses){const L=b.line;for(let dt=0;dt<L.T*1.2&&!pick;dt+=0.05){const s=t0+dt-b.off-b.delay,tau=((s%L.T)+L.T)%L.T;const q=SH.linePt(L,lineAt(L,tau));if(Math.hypot(q[0]-h.x,q[1]-h.z)<6)pick={b,dt};}if(pick)break;}
  // 시간을 건너뛰지 않고 simStep 으로 잘게 나아간다(플레이어는 정류장에서 멀리: 셔틀이 기다려 주지 않게)
  g.setSpeed(0);if(pick){const nx=-h.dz,nz=h.dx;g.P.x=h.x+nx*16;g.P.z=h.z+nz*16;let left=pick.dt;while(left>1e-6){const d=Math.min(0.2,left);g.simStep(d,true);left-=d;}
    for(let k=0;k<40&&Math.hypot(pick.b.x-h.x,pick.b.z-h.z)>6;k++)g.simStep(0.02,true);}
  const T=ASSETS.traffic;if(T&&T[0]){T[0].s=h.d+14;T[1].s=h.d-14;}
  return {bus:!!pick,bx:pick&&pick.b.x,bz:pick&&pick.b.z};});
console.log(PRE+'hill',JSON.stringify(hp));
await p.evaluate(()=>{const g=__g,h=window.__hill;if(!h)return;const nx=-h.dz,nz=h.dx,y=g.hAt(h.x,h.z);g.P.x=h.x+nx*16;g.P.z=h.z+nz*16;window.__cam=[h.x+nx*30-h.dx*4,y+7,h.z+nz*30-h.dz*4,h.x,y+1,h.z];});
await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/${PRE}hill.png`});
const pose=await p.evaluate(()=>{const out=[];const f=o=>({pitch:+(o.rotation.x*57.3).toFixed(1),roll:+(o.rotation.z*57.3).toFixed(1),order:o.rotation.order});
  for(const b of __g.buses)if(Math.hypot(b.x-window.__hill.x,b.z-window.__hill.z)<40)out.push({bus:1,...f(b.mesh)});for(const t of ASSETS.traffic.slice(0,2))out.push({car:1,x:Math.round(t.o.position.x),z:Math.round(t.o.position.z),...f(t.o)});out.push({roads:window.Roads&&{fitMs:Roads.stats.fitMs,painted:Roads.stats.paintedCells,ms:Roads.stats.ms,verts:Roads.stats.verts,veg:Roads.vegCleared,hiddenForest:Roads.stats.hiddenForestTrees}});return out;});
console.log(PRE+'pose',JSON.stringify(pose));
// 3) 정문 앞 도로
await p.evaluate(()=>{const g=__g;const [x,z,dx,dy,dz]=[-205,-345,-10,9,-34];const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];});
await p.waitForTimeout(3500);await p.screenshot({path:`${OUT}/${PRE}gate.png`});
if(errs.length)console.log('errors',errs.slice(0,8));await b.close();})();
