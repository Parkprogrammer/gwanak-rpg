// 길거리 배치 전후 비교(streetscape.js): overlapaudit.js 를 바탕으로 길거리 4곳 스크린샷 + 그리기 호출 수 + 감사 요약.
// 사용: NODE_PATH=/opt/node22/lib/node_modules node tests/run.js tests/streetshots.js 출력폴더 (BEFORE=1 이면 ?street=0 도, 파일 앞머리 st0_)
// 겹침 감사: 씬의 정적 물체(Mesh, InstancedMesh 인스턴스)가 차도, 횡단보도, 건물 안에 있거나 큰 물체끼리 겹치는지 JSON으로.
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/overlapaudit.js 출력폴더
//   BEFORE=1 이면 ?pfix=0(placement-fix.js 끔) 결과도 함께(before.json). 결과: after.json, 요약은 콘솔.
//   SHOTS=1 이면 정문 진입로, 정문 광장, 교차로 스크린샷(pf_<이름>.png, BEFORE면 pf0_<이름>.png).
// 출처 모듈: Object3D.add 를 가로채 스택에서 처음 나오는 .js 파일 이름을 userData.__src 에 남긴다(부모에서 물려받음).
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={gateroad:[-245,-470,-14,8,-40],su:[-82,295,25,9,-25],eng:[86,1330,-25,10,-25],dorm:[626,21,25,9,25]};
const INIT=()=>{let T0,done=false;const patch=v=>{if(done||!v||!v.Object3D)return;done=true;try{const P=v.Object3D.prototype,add=P.add;
  P.add=function(...objs){let src=this.userData&&this.userData.__src;if(!src){const st=(new Error().stack||'').split('\n');for(const l of st){const m=l.match(/\/([\w.-]+\.(?:js|html))(?:\?[^:]*)?:\d+/);if(m&&m[1]!=='three.min.js'){src=m[1];break;}}}
    for(const o of objs)if(o&&o.userData&&!o.userData.__src)o.userData.__src=src||'?';return add.apply(this,objs);};}catch(e){}};
  Object.defineProperty(window,'THREE',{configurable:true,get(){patch(T0);return T0;},set(v){T0=v;patch(v);}});};
// 페이지 안에서 도는 감사 함수
const AUDIT=async(GATE_R)=>{const g=__g,T=THREE,R=window.Roads,A=window.ASSETS||{};
  const skip=new Set();const mark=o=>{if(o)o.traverse(c=>skip.add(c));};
  for(const n of g.npcs||[])mark(n.obj);for(const b of g.buses||[])mark(b.mesh);for(const t of A.traffic||[])mark(t.o);for(const h of A.hikers||[])mark(h.o);for(const c of g.CATS||[])mark(c.obj);
  if(R&&R.root)mark(R.root);for(const b of g.B||[]){mark(b.mesh);if(b.ch)mark(b.ch.im);}if(window.Taxi&&Taxi._car)mark(Taxi._car);
  let player=null;try{player=g.P.obj||g.P.mesh;}catch(e){}mark(player);
  const items=[];const box=new T.Box3(),v=new T.Vector3(),m4=new T.Matrix4(),srcOf=o=>{let p=o;while(p){if(p.userData&&p.userData.__src)return p.userData.__src;p=p.parent;}return '?';};
  const nameOf=o=>{let p=o,s=[];while(p&&!p.isScene&&s.length<3){if(p.name)s.push(p.name);p=p.parent;}return s.join('<')||(o.geometry&&o.geometry.type)||o.type;};
  const visible=o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent;}return true;};
  const push=(o,bb,kind,idx)=>{if(!isFinite(bb.min.x)||!isFinite(bb.max.x))return;const w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z,h=bb.max.y-bb.min.y;if(w>60||d>60)return;
    items.push({src:srcOf(o),name:nameOf(o),kind,idx,x:+((bb.min.x+bb.max.x)/2).toFixed(1),z:+((bb.min.z+bb.max.z)/2).toFixed(1),w:+w.toFixed(1),d:+d.toFixed(1),h:+h.toFixed(2),r:+(Math.hypot(w,d)/2).toFixed(1),ref:o,y0:bb.min.y});};
  g.scene.updateMatrixWorld(true);
  // 물체 단위: 씬 자식부터, 30m 넘는 그룹은 한 단계씩 내려간다
  const visit=o=>{if(skip.has(o)||!o.visible)return;if(o.isInstancedMesh){if(o.count>=300&&o.castShadow&&!/roads/.test(o.name))return;// 숲 나무(크기 0 처리는 roads.js 몫)
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const gb=o.geometry.boundingBox;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6)continue;
        box.copy(gb).applyMatrix4(m4).applyMatrix4(o.matrixWorld);push(o,box.clone(),'inst',i);}return;}
    if(o.isSprite||o.isPoints||o.isLine||o.isLight||o.isCamera)return;
    box.setFromObject(o);if(o.isMesh&&!o.children.length){push(o,box.clone(),'mesh');return;}
    const w=box.max.x-box.min.x,d=box.max.z-box.min.z;if(o!==g.scene&&isFinite(w)&&w<=30&&d<=30&&!o.children.some(c=>c.isInstancedMesh)){if(o.children.length||o.isMesh)push(o,box.clone(),o.isMesh?'mesh':'group');return;}
    for(const c of o.children)visit(c);if(o.isMesh&&o.geometry){box.setFromObject(o);}};
  for(const c of g.scene.children)visit(c);
  // 움직이는 것 거르기: 1.5초 뒤 위치가 바뀐 물체는 뺀다
  const pos0=items.map(it=>it.kind==='inst'?null:it.ref.getWorldPosition(new T.Vector3()));await new Promise(r=>setTimeout(r,1500));
  const still=items.filter((it,i)=>!pos0[i]||it.ref.getWorldPosition(new T.Vector3()).distanceTo(pos0[i])<0.05);
  const gateObj=A.gate;const isGate=it=>{let p=it.ref;while(p){if(p===gateObj)return true;p=p.parent;}return false;};
  const GX=g.GATE[0],GZ=g.GATE[1];const OSMGATE=[-230.2,-484.6];
  const probes=it=>{const k=Math.min(it.w,it.d)<0.6?0:0.35;return [[it.x,it.z],[it.x-it.w*k,it.z],[it.x+it.w*k,it.z],[it.x,it.z-it.d*k],[it.x,it.z+it.d*k]];};
  const issues=[];const big=[];const vert={buried:0,floating:0,flatZ:0,ex:[]};
  const surf=(x,z)=>{const l=R&&R.lift?R.lift(x,z):0;if(l>0)return g.hAt(x,z)+l;return R&&R.groundHeight?R.groundHeight(x,z):g.hAt(x,z);};
  const dynIM=o=>o.isInstancedMesh&&o.instanceMatrix.usage===T.DynamicDrawUsage;
  for(const it of still){if(isGate(it))continue;if(it.h>25||it.src==='quest-nav.js'||dynIM(it.ref))continue;
    {const up=it.y0-surf(it.x,it.z);if(up<2.2&&it.r<6){let t=null;if(it.h<0.25){if(Math.abs(up)<0.006||(up<0&&up>-0.3))t='flatZ';}else if(up<-0.03&&up>-0.3&&R&&R.lift&&R.lift(it.x,it.z)>0)t='buried';else if(up>0.04&&up<0.25)t='floating';if(t){vert[t]++;(vert.by=vert.by||{})[t+' '+it.src]=((vert.by||{})[t+' '+it.src]||0)+1;if(vert.ex.length<60)vert.ex.push([t,it.src,it.name,it.x,it.z,+up.toFixed(3),it.h,it.kind==='inst'?JSON.stringify(it.ref.userData.__pf||null)+' n'+it.ref.count+' cs'+it.ref.castShadow:'obj',R.lift(it.x,it.z).toFixed(3)]);}}}// 길 안내, 스탬프 빛기둥
    if(it.y0-g.hAt(it.x,it.z)>2.2)continue;// 머리 위(가로등 갓, 불빛)
    const flat=it.h<0.25;it.near=Math.hypot(it.x-OSMGATE[0],it.z-OSMGATE[1])<GATE_R;
    const P=probes(it);let road=0,cw=0;if(R&&R.isRoad&&!flat){for(const [x,z] of P){if(R.isCrosswalk(x,z))cw++;else if(R.isRoad(x,z))road++;}}
    const inB=!flat&&it.src!=='buildings.js'&&g.buildingAt(it.x,it.z,-0.3);
    const tags=[];if(road>=2||(road&&it.r<0.8))tags.push('road');if(cw>=2||(cw&&it.r<0.8))tags.push('crosswalk');if(inB)tags.push('building');
    if(tags.length)issues.push({tags,src:it.src,name:it.name,kind:it.kind,idx:it.idx,x:it.x,z:it.z,r:it.r,h:it.h,near:it.near,bld:inB?(inB.label||inB.name||''):undefined,pf:it.kind==='inst'?(it.ref.userData.__pf||null):(it.ref.userData.__pfDone?'seen':null)});
    if(!flat&&it.r>=1.2&&it.h>=1.2&&it.r<20&&it.src!=='buildings.js')big.push(it);}
  // 큰 물체끼리 겹침(중심 거리 < 두 반경 합의 60%)
  const grid=new Map(),K=k=>k;const cell=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20);big.forEach((it,i)=>{const c=cell(it.x,it.z);(grid.get(c)||grid.set(c,[]).get(c)).push(i);});
  const pairs=[];big.forEach((a,i)=>{const cx=Math.floor(a.x/20),cz=Math.floor(a.z/20);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){for(const j of grid.get((cx+dx)+','+(cz+dz))||[]){if(j<=i)continue;const b=big[j];if(a.ref===b.ref&&a.idx===b.idx)continue;
    const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<(a.r+b.r)*0.6&&!(a.src===b.src&&a.ref===b.ref))pairs.push({a:[a.src,a.name,a.x,a.z,a.r],b:[b.src,b.name,b.x,b.z,b.r],d:+d.toFixed(1),near:a.near||b.near});}}});
  const by=(arr,f)=>arr.reduce((m,x)=>{const k=f(x);m[k]=(m[k]||0)+1;return m;},{});
  const gateInfo=gateObj?{x:+gateObj.position.x.toFixed(1),z:+gateObj.position.z.toFixed(1),rotY:+gateObj.rotation.y.toFixed(3),scale:gateObj.scale.toArray().map(v=>+v.toFixed(2)),distToOSM:+Math.hypot(gateObj.position.x-OSMGATE[0],gateObj.position.z-OSMGATE[1]).toFixed(1),bbox:(()=>{const b=new T.Box3().setFromObject(gateObj);return [b.min.x,b.min.z,b.max.x,b.max.z,b.max.y-b.min.y].map(v=>+v.toFixed(1));})()}:null;
  const stops=(g.STOPS||[]).slice(0,6).map(s=>({id:s.id,c:s.c.map(v=>+v.toFixed(1)),road:R&&R.isRoad?R.isRoad(s.c[0],s.c[1]):null}));
  const AREAS={gate:[-230,-485,150],su:[-40,302,80],lib:[93,303,80],eng:[-103,750,80]};const area={};for(const [k,[ax,az,ar]] of Object.entries(AREAS))area[k]=issues.filter(i=>Math.hypot(i.x-ax,i.z-az)<ar).length;
  const D=window.PlacementFix&&PlacementFix._dbg;if(D)for(const i of issues.slice(0,40))if(i.kind==='inst'){try{i.nf=D.needFix(i.x,i.z,i.r,i.r,i.h,0);i.ok=D.okAt(i.x,i.z,0.3);}catch(e){}}
  const SS=window.Streetscape;let ssRoad=0;if(SS&&SS.layers)for(const L of Object.values(SS.layers)){if(L.name==='glow'||/^rail|^car-/.test(L.name))continue;for(const q of L.items)if(R.isRoad(q.x,q.z)&&!R.isSidewalk(q.x,q.z))ssRoad++;}
  return {ssRoad,total:still.length,area,vert:{buried:vert.buried,floating:vert.floating,flatZ:vert.flatZ,by:vert.by},vertEx:vert.ex,issues:issues.length,nearGate:issues.filter(i=>i.near).length,overlaps:pairs.length,overlapsNearGate:pairs.filter(p=>p.near).length,
    bySrc:by(issues,i=>i.src),byTag:by(issues,i=>i.tags.join('+')),bySrcNear:by(issues.filter(i=>i.near),i=>i.src+':'+i.name),gate:gateInfo,GATE:[GX,GZ],stops,pfix:window.PlacementFix?PlacementFix.stats:null,pflog:window.PlacementFix?PlacementFix.log:null,
    list:issues.sort((a,b)=>(b.near-a.near)),pairs:pairs.sort((a,b)=>(b.near-a.near)).slice(0,300)};};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function run(q,file,prefix){const p=await b.newPage({viewport:{width:1000,height:640}});await p.addInitScript(INIT);const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto(URL+'?server=off'+q,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.Roads||Roads.ready||Roads.off)&&(!window.Landmarks||Landmarks.ready),null,{timeout:300000});
  await p.waitForFunction(()=>!window.PlacementFix||PlacementFix.off||(PlacementFix.done&&PlacementFix.stats.passes>=4),null,{timeout:150000}).catch(()=>{});
  await p.keyboard.press('Escape');await p.waitForTimeout(6000);
  const r=await p.evaluate(AUDIT,150);fs.writeFileSync(`${OUT}/${file}`,JSON.stringify(r,null,1));
  const {list,pairs,vertEx,pflog,...sum}=r;console.log(file,JSON.stringify(sum));console.log('near gate first 25:');for(const i of list.slice(0,25))console.log(' ',i.tags.join('+'),i.src,i.name,i.kind,i.x,i.z,'r',i.r,'h',i.h,i.bld||'');
  if(process.env.SHOTS){await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+13*60;
      const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
    for(const [n,v] of Object.entries(VIEWS)){await p.evaluate(v=>{const g=__g;let [x,z,dx,dy,dz]=v;const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+1.5,z];},v);await p.waitForTimeout(2500);await p.screenshot({path:`${OUT}/${prefix}_${n}.png`});const info=await p.evaluate(()=>{const r=__g.renderer.info.render;return {calls:r.calls,tris:r.triangles,street:window.Streetscape?Streetscape.stats:null};});console.log('view',prefix,n,JSON.stringify(info));}}
  if(errs.length)console.log('errors',errs.slice(0,5));await p.close();}
if(process.env.BEFORE)await run('&street=0','before.json','st0');
if(!process.env.ONLYBEFORE)await run('','after.json','st');
await b.close();})();
