// 길거리 풍경(streetscape.js): 가로등, 횡단보도 볼라드, 표지, 출입구 소품, 주차장 차가 놓이는지, 차도 위에 선 것이 없는지
// NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/streetscapetest.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(URL+'?server=off&role=student&tut=0&traceBuilds=1',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Streetscape&&(Streetscape.ready||Streetscape.error),null,{timeout:600000});
const r=await p.evaluate(()=>{const S=Streetscape,R=Roads;let onRoad=0,n=0;const m=new THREE.Matrix4(),v=new THREE.Vector3();
  for(const L of Object.values(S.layers)){if(L.name==='glow'||/^rail|^car-/.test(L.name))continue;for(const it of L.items){n++;if(R.isRoad(it.x,it.z)&&!R.isSidewalk(it.x,it.z))onRoad++;}}
  const slices=Prof.spans.filter(([name])=>name==='bq:STREET.placement').length;
  return {stats:S.stats,error:S.error||null,n,onRoad,slices};});
await p.screenshot({path:OUT+'/streetscape.png'});
const s=r.stats||{};const ok=r.slices>1&&!r.error&&(s.lampTall||0)+(s.lampShort||0)>50&&(s.bollard||0)>20&&r.onRoad<=Math.max(2,r.n*0.01)&&!errs.length;
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,5));await b.close();process.exit(ok?0:1);})();
