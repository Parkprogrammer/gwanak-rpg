// 아직 일반 상자로 남은 건물 목록(b.custom 아님): node tests/run.js tests/bld3survey.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:900,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&__g.B&&window.ZoneSouth&&ZoneSouth.ready&&window.ZoneEng&&ZoneEng.ready&&window.ZoneArts&&ZoneArts.ready,null,{timeout:240000}).catch(()=>{});
await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{const ar=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];s+=a[0]*c[1]-c[0]*a[1];}return Math.abs(s/2);};
  return __g.B.map(b=>({dong:b.dong||"",name:b.name||"",k:b.k,custom:!!b.custom,area:Math.round(ar(b.p||[])),fl:b.fl,h:+(b.h||0).toFixed(1),c:b.c&&b.c.map(v=>Math.round(v)),style:b.style,n:(b.p||[]).length}));});
fs.writeFileSync(OUT+'/survey.json',JSON.stringify(r));
const g=r.filter(x=>!x.custom).sort((a,b)=>b.area-a.area);console.log('total',r.length,'generic',g.length);
for(const x of g.slice(0,120))console.log(x.dong,'|',x.name,'|',x.k,x.area,'m2 fl',x.fl,x.style,x.c);
console.log(errs.length?'ERRORS '+errs.slice(0,5).join(' | '):'no errors');await b.close();})();
