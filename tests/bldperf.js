// 건물 그래픽 성능 전후 비교: node tests/run.js tests/bldperf.js 출력폴더
// 390x844(휴대폰) + ?gfx=low, 데스크톱 1100x700 에서 buildings.js 켬/끔(?bld=0)의 그리기 호출, 삼각형 수를 같은 카메라로 잰다.
const {chromium}=require('playwright');const URL=process.argv[2];
const CASES=[['phone','gfx=low',390,844],['desk','',1100,700]].filter(c=>!process.env.BLD_CASES||process.env.BLD_CASES.split(',').includes(c[0]));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,q,w,h] of CASES)for(const bld of ['on','off']){
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:name==='phone',hasTouch:name==='phone'});p.on('pageerror',e=>console.log('ERR',e.message));
  const qs=[q,bld==='off'?'bld=0':''].filter(Boolean).join('&');
  await p.goto(URL+(qs?'?'+qs:''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off),null,{timeout:240000});await p.waitForTimeout(3000);
  const r=await p.evaluate(async()=>{const g=__g;g.setSpeed(0);const bd=g.BYDONG.get('60');const out={};
    // 두 지점: 행정관 앞(가까운 건물 많음), 공대 언덕 위에서 캠퍼스 내려다보기
    const spots={admin:[bd.c[0]-60,bd.c[1]+60,25],overview:[300,-300,140]};
    const R=g.renderer,orig=R.render.bind(R);
    for(const k in spots){const [x,z,hh]=spots[k];g.P.x=x;g.P.z=z;
      R.render=(s,c)=>{c.position.set(x,g.hAt(x,z)+hh,z);c.lookAt(bd.c[0],g.hAt(bd.c[0],bd.c[1])+10,bd.c[1]);c.updateMatrixWorld();orig(s,c);};
      await new Promise(r=>setTimeout(r,2500));await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
      const i=R.info.render;out[k]={calls:i.calls,tris:i.triangles};}
    out.geo=R.info.memory.geometries;out.tex=R.info.memory.textures;R.render=orig;return out;});
  console.log(name,bld,JSON.stringify(r));await p.close();}
await b.close();})();
