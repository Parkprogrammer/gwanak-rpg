// 로딩, 런타임 성능 측정: node tests/run.js tests/perfprof.js <출력폴더>
// 스크립트별 내려받은 크기와 평가 시간, 부팅 단계(__g, 모듈 ready), CPU 프로파일(파일별 self time), 첫 화면 draw call/삼각형/텍스처 메모리, 프레임 시간.
// PERF_Q="gfx=low" 처럼 주소 뒤 쿼리를 더할 수 있다. 결과는 <출력폴더>/perfprof.json 에도 쓴다.
const {chromium}=require('playwright');const fs=require('fs');const LOG=process.env.PERF_LOG;if(LOG){const ol=console.log;console.log=(...a)=>{fs.appendFileSync(LOG,a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')+'\n');ol(...a);};}const URL=process.argv[2];const OUT=process.argv[3]||'.';
const Q=['server=off','prof=1',process.env.PERF_Q||''].filter(Boolean).join('&');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const mobile=/gfx=low/.test(Q);
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:700},isMobile:mobile,hasTouch:mobile});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const T0=performance.now();window.__pp={scripts:[],ready:{},lt:[]};
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.tagName==='SCRIPT'&&n.src){const s={src:n.src.replace(/^.*\//,'')};__pp.scripts.push(s);n.addEventListener('load',()=>{s.load=performance.now();});}}).observe(document,{childList:true,subtree:true});
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())__pp.lt.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({entryTypes:['longtask']});}catch(e){}
  const poll=()=>{for(const k of Object.keys(window)){let v;try{v=window[k];}catch(e){continue;}if(v&&typeof v==='object'&&v.ready===true&&!(k in __pp.ready))__pp.ready[k]=Math.round(performance.now());}
    if(window.__g&&!__pp.g)__pp.g=Math.round(performance.now());setTimeout(poll,200);};poll();});
const t0=Date.now();const PROF=!process.env.NOPROF;const cdp=await p.context().newCDPSession(p);if(PROF){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:2000});await cdp.send('Profiler.start');}
p.on('console',m=>{if(m.type()==='error')console.log('console.error',m.text().slice(0,200));});
const prog=setInterval(async()=>{try{console.log('..',Math.round((Date.now()-t0)/1000)+'s',await p.evaluate(()=>window.__pp?__pp.scripts.filter(s=>s.load).length+'/'+__pp.scripts.length+' msg '+((document.getElementById('loadmsg')||{}).textContent||'').slice(0,80):'-'),errs.slice(0,3));}catch(e){}},20000);
await p.goto(URL+'?'+Q,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g,null,{timeout:400000});
const tG=Date.now()-t0;console.log('__g at',tG);p.on('crash',()=>console.log('CRASH'));
// 모듈들이 다 지어질 때까지(새 ready가 4초 동안 안 생기면) 기다린다
let last=-1,stable=0;for(let i=0;i<240;i++){await p.waitForTimeout(500);const n=await p.evaluate(()=>Object.keys(__pp.ready).length);if(n===last){if(++stable>=8)break;}else{stable=0;last=n;}}
clearInterval(prog);const {profile}=PROF?await cdp.send('Profiler.stop'):{profile:{nodes:[],samples:[],timeDeltas:[]}};
// CPU 프로파일 집계: 파일별, 함수별 self time
const byId=new Map();for(const n of profile.nodes)byId.set(n.id,n);const self=new Map();
const dt=profile.timeDeltas;for(let i=0;i<profile.samples.length;i++){self.set(profile.samples[i],(self.get(profile.samples[i])||0)+(dt[i]||0));}
const byFile={},byFn={};for(const [id,us] of self){const n=byId.get(id);const cf=n.callFrame;const f=(cf.url||'('+cf.functionName+')').replace(/^.*\//,'').replace(/\?.*$/,'')||'(native)';byFile[f]=(byFile[f]||0)+us/1000;
  const k=f+':'+(cf.functionName||'(anon)')+':'+(cf.lineNumber+1);byFn[k]=(byFn[k]||0)+us/1000;}
const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,Math.round(v)]);
const res=await p.evaluate(async()=>{const g=__g;const R=g.renderer;
  const rt={};for(const e of performance.getEntriesByType('resource')){const f=e.name.replace(/^.*\//,'').replace(/\?.*$/,'');rt[f]={kb:Math.round((e.encodedBodySize||e.decodedBodySize||0)/1024),dl:Math.round(e.responseEnd-e.startTime),end:Math.round(e.responseEnd)};}
  // 스크립트 평가 시간 근사: load(i) - max(load(i-1), responseEnd(i))
  let prev=0;const sc=__pp.scripts.map(s=>{const r=rt[s.src.replace(/\?.*$/,'')]||{};const ev=s.load?Math.max(0,s.load-Math.max(prev,r.end||0)):null;if(s.load)prev=s.load;return {src:s.src,kb:r.kb,ev:ev==null?null:Math.round(ev),at:s.load?Math.round(s.load):null};});
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const info={calls:R.info.render.calls,tris:R.info.render.triangles,geo:R.info.memory.geometries,tex:R.info.memory.textures,prog:(R.info.programs||[]).length};
  // 텍스처 메모리 근사(이미지 w*h*4*mip 1.33)
  const seen=new Set();let texMB=0,texN=0;const big=[];g.scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)for(const k in m){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);const im=t.image;const w=im&&(im.width||im.videoWidth)||0,h=im&&(im.height||im.videoHeight)||0;const mb=w*h*4*(t.generateMipmaps!==false?1.33:1)/1048576;texMB+=mb;texN++;big.push([(t.name||k)+' '+w+'x'+h+' '+(o.name||o.type),+mb.toFixed(2)]);}}});
  big.sort((a,b)=>b[1]-a[1]);
  // 프레임 시간 5초
  const ft=[];let lt=performance.now();await new Promise(res=>{const end=lt+5000;const f=()=>{const n=performance.now();ft.push(n-lt);lt=n;if(n<end)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});
  ft.sort((a,b)=>a-b);const pct=q=>+ft[Math.min(ft.length-1,Math.floor(ft.length*q))].toFixed(1);
  const marks=performance.getEntriesByType('measure').map(m=>[m.name,Math.round(m.startTime),Math.round(m.duration)]);
  const bq=window.BuildQueue?BuildQueue.stats():null;
  const lt2=__pp.lt;const ltSum=lt2.reduce((s,x)=>s+x[1],0);
  return {g:__pp.g,ready:__pp.ready,scripts:sc,res:Object.entries(rt).filter(([k])=>/\.json$/.test(k)).map(([k,v])=>[k,v.kb,v.dl]),info,texMB:+texMB.toFixed(1),texN,bigTex:big.slice(0,10),frames:{n:ft.length,p50:pct(0.5),p90:pct(0.9),p99:pct(0.99)},marks,bq,longTasks:{n:lt2.length,sum:ltSum,max:lt2.reduce((m,x)=>Math.max(m,x[1]),0)},totalKB:Object.values(rt).reduce((s,v)=>s+v.kb,0)};});
const out={q:Q,tG,errs:errs.slice(0,8),...res,cpuFile:top(byFile,25),cpuFn:top(byFn,30)};
fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(OUT+'/perfprof.json',JSON.stringify(out,null,1));
const readyArr=Object.entries(out.ready).sort((a,b)=>a[1]-b[1]);
console.log('Q',Q,'| __g(wall)',tG,'ms | __g(perf)',out.g,'| last ready',readyArr.length?readyArr[readyArr.length-1]:null,'| totalKB',out.totalKB);
console.log('first frame info',JSON.stringify(out.info),'texMB',out.texMB,'n',out.texN);
console.log('frames',JSON.stringify(out.frames),'longTasks',JSON.stringify(out.longTasks));
console.log('json',JSON.stringify(out.res));
console.log('heaviest scripts (eval ms)',JSON.stringify(out.scripts.filter(s=>s.ev!=null).sort((a,b)=>b.ev-a.ev).slice(0,12).map(s=>[s.src,s.ev,s.kb])));
console.log('cpu by file',JSON.stringify(out.cpuFile.slice(0,15)));
console.log('cpu by fn',JSON.stringify(out.cpuFn.slice(0,15)));
console.log('ready',JSON.stringify(readyArr));
if(out.marks.length)console.log('marks',JSON.stringify(out.marks));
if(out.bq)console.log('BuildQueue',JSON.stringify(out.bq));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');
await b.close();})();
