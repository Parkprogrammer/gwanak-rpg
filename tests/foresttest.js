// 숲(forest.js) 점검: node tests/run.js tests/foresttest.js 출력폴더
// 마스크, 나무 솎기(숲 안쪽 나무는 빼고 길가만), 길가 고리, 지붕 셰이더, 능선 띠가 붙었는지, 고리 나무가 차도, 인도, 건물 위에 없는지 본다.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:800,height:500}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[forest\]|THREE\.WebGLProgram/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off&wild=off&gfx=high',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Forest&&Forest.ready&&window.Roads&&Roads.ready&&window.GFX&&GFX.ready,null,{timeout:300000});
await p.evaluate(()=>{__g.P.x=-205;__g.P.z=330;});await p.waitForTimeout(6000);
const r=await p.evaluate(()=>{const s=Forest.stats();let bad=0,n=0;const m=new THREE.Matrix4(),v=new THREE.Vector3();
  __g.scene.traverse(o=>{if(!o.userData.gwImp||!o.isInstancedMesh||o.geometry.attributes.gwC)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);v.setFromMatrixPosition(m);n++;if(Roads.blocked(v.x,v.z,0)||__g.buildingAt(v.x,v.z,0))bad++;}});
  return {s,near:n,bad};});
console.log(JSON.stringify(r));const ok=r.s.canopy&&r.s.ridge&&r.s.thin&&r.s.thin.after<r.s.thin.before&&r.s.ring[0]+r.s.ring[1]>0&&r.bad===0&&!errs.length;
if(errs.length)console.log('errors',errs.slice(0,6));console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1);})();
