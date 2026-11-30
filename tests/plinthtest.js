// 뜬 건물 기단 치마(plinth-fix.js) 확인: node tests/run.js tests/plinthtest.js 출력폴더
// 찍는 것 없음. PlinthFix.stats(치마 붙은 건물, 최대 뜬 높이, 걸린 시간)와 확인 목록 건물의 결과를 출력
const {chromium}=require('playwright');const URL=process.argv[2];
const assert=require('node:assert/strict');
const gl=process.platform==='darwin'?['--use-angle=metal']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle',...gl]});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/plinth|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.PlinthFix&&PlinthFix.ready,null,{timeout:400000});
const st=await p.evaluate(()=>{const W=["314","316","44-1","31","40","43-2","32","20","29","142","139","139-1","15","16-1","54","71-2","137","946","223","300","935","916","917"];
  const s=PlinthFix.stats,m=new Map(s.list.map(e=>{const i=e.lastIndexOf(":");return [e.slice(0,i),e.slice(i+1)];}));
  return {buildings:s.buildings,segments:s.segments,worstM:s.worstM,ms:s.ms,meshes:s.meshes,verts:s.verts,lowered:window.BUILDINGS&&BUILDINGS.stats.lowered,check:W.map(d=>d+":"+(m.get(d)||"-")).join(" "),list:s.list};});
console.log('plinth',JSON.stringify(st));if(errs.length)console.log('errors',errs.slice(0,8));
assert.ok(!st.list.some(line=>line.startsWith('71-2:')), 'The inset sports centre podium already reaches grade.');
const corridor=await p.evaluate(()=>{
  const g=window.__g,b=g.B.find(b=>g.D.b[b.i].osmWay===436516329);
  return {collision:g.buildingAt(...b.c)?.i,clear:ZoneNatsci.stats.rotcPassage.underside-Roads.groundHeight(...b.c)};
});
assert.ok(corridor.collision==null&&corridor.clear>2.7,'The ROTC walkway must clear the pedestrian path.');
// Two solid bays and a raised passage share one mapped outline. An unrelated
// mesh has a low vertex near the back edge, just as a road prop might.
await p.goto('about:blank');
await p.addScriptTag({url:new global.URL('three.min.js',URL).href});
await p.evaluate(()=>{
  const T=THREE,scene=new T.Scene(),positions=[];
  function wall(x0,x1,y,z){
    positions.push(x0,y,z,x1,y,z,x1,y+3,z,x0,y,z,x1,y+3,z,x0,y+3,z);
  }
  wall(0,4.5,1.25,0);wall(4.5,7.5,4.25,0);wall(7.5,12,1.25,0);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial());scene.add(mesh);
  const prop=new T.Mesh(new T.BoxGeometry(12,.4,.2),mesh.material);
  prop.position.set(6,1.45,8);scene.add(prop);
  window.__g={B:[{p:[[0,0],[12,0],[12,8],[0,8]],mesh,ground:1.25,dong:'fixture'}],scene,hAt:()=>0};
});
await p.addScriptTag({url:new global.URL('plinth-fix.js',URL).href});
const sections=await p.evaluate(()=>{
  const a=PlinthFix.mesh.geometry.attributes.position.array,sections=[];
  for(let i=0;i<a.length;i+=18)sections.push([Math.min(a[i],a[i+3]),Math.max(a[i],a[i+3]),a[i+2],a[i+7]]);
  return sections;
});
assert.ok(sections.some(([x])=>x===0)&&sections.some(([,x])=>x===12));
for(const [x0,x1,z,height] of sections){
  assert.ok(x1<=4.5||x0>=7.5,'The passage must stay clear.');
  assert.ok(Math.abs(z)<.03&&Math.abs(height-1.25)<.03,'Every repair must attach to the visible wall foot.');
}
await b.close();})();
