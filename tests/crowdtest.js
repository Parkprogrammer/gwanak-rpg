// 캠퍼스 인파(crowd.js)와 분신 점검: node tests/run.js tests/crowdtest.js /tmp/crowd
// - 행인이 생기고 그려지는지, 시간대 밀도(새벽 < 점심), ?crowd 배율, 분신 캐시(혼자 하기)가 부재중 캐릭터로 올라오는지, 그리기 호출과 프레임 시간
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errs=[];const res={};
  async function run(q,vp,tag,pre){const p=await b.newPage({viewport:vp});p.on('pageerror',e=>errs.push(tag+': '+e.message));
    if(pre)await p.addInitScript(pre);
    await p.goto(URL+'?server=off'+q,{waitUntil:'commit'});await p.waitForFunction(()=>window.Crowd&&Crowd.ready,null,{timeout:150000});await p.waitForTimeout(5000);
    const r=await p.evaluate(async()=>{const g=__g;document.getElementById('card').hidden=true;const s0=Crowd.stats();
      // 프레임 시간, 그리기 호출
      const ft=[];let lt=performance.now();await new Promise(ok=>{const f=()=>{const n=performance.now();ft.push(n-lt);lt=n;if(ft.length<90)requestAnimationFrame(f);else ok();};requestAnimationFrame(f);});
      ft.sort((a,b)=>a-b);const R=g.renderer.info.render;
      const net=window.__net?__net.players().filter(p=>!p.online).length:0;
      return {s0,p50:+ft[45].toFixed(1),p90:+ft[81].toFixed(1),calls:R.calls,tris:R.triangles,ghostsInNet:net};});
    await p.screenshot({path:OUT+'/crowd-'+tag+'.png'});await p.close();return r;}
  // 가짜 분신 캐시: 혼자 하기에서도 부재중 캐릭터로 걸어야 한다
  const cache=()=>{const list=[];for(let i=0;i<30;i++)list.push({id:'t'+i,name:'분신'+i,role:['student','grad','hiker','prof'][i%4],lv:3,look:{body:'#'+(0x3f6fb5+i*999).toString(16).slice(-6)}});
    localStorage.setItem('gwanak.net.ghosts',JSON.stringify({at:Date.now(),list}));};
  res.desk=await run('',{width:1280,height:760},'desk',cache);
  res.mobile=await run('',{width:390,height:780},'mobile');
  res.half=await run('&crowd=0.5',{width:1280,height:760},'half');
  res.off=await run('&crowd=0',{width:1280,height:760},'off');
  console.log(JSON.stringify(res,null,1));console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
