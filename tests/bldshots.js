// 건물 그래픽 전후 비교 스크린샷: node tests/run.js tests/bldshots.js 출력폴더 [on|off|both] [샷이름,...]
// 같은 카메라(건물 중심 기준 고정 위치)로 찍는다. off = ?bld=0 (buildings.js 끔). 파일: bld_<mode>_<shot>.png
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const MODES=(process.env.BLD_MODE||'both')==='both'?['on','off']:[process.env.BLD_MODE];
const ONLY=process.env.BLD_SHOTS?process.env.BLD_SHOTS.split(','):null;
// [이름, 동 번호, 방위각(도, 0=남쪽에서 북쪽을 봄), 거리 배수, 높이 배수, 시각]
const SHOTS=[
 ['admin','60',200,1.5,0.45,13.5],
 ['admin2','60','door',0.35,0.12,13.5],
 ['library','62',150,1.25,0.4,13.5],
 ['gwanjeong2','62-1','door',0.5,0.15,13.5],
 ['gwanjeong','62-1',200,1.25,0.35,13.5],
 ['eng','302',230,1.2,0.35,14],
 ['humanities','2',160,1.6,0.4,13.5],
 ['kyujanggak','103',200,1.0,0.3,14],
 ['music','54','door',0.5,0.3,14],
 ['museum','70','door',0.6,0.25,14],
 ['dorm','901',200,1.3,0.35,13.5],
 ['street','2','door',0.25,0.08,15],
 ['night','62',150,1.6,0.45,21],
];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const mode of MODES){const p=await b.newPage({viewport:{width:1100,height:700}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/buildings|bld|Shader|WebGL|THREE/.test(m.text()))console.log('console',m.text())});
await p.goto(URL+(mode==='off'?'?bld=0':''),{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.TEXTURES&&TEXTURES.ready&&window.BUILDINGS&&(BUILDINGS.ready||BUILDINGS.off),null,{timeout:240000});
await p.waitForTimeout(1500);
console.log(mode,JSON.stringify(await p.evaluate(()=>BUILDINGS.stats)));
await p.keyboard.press('Escape');await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(0);const r=g.renderer,orig=r.render.bind(r);r.render=(s,c)=>{if(window.__shotCam){c.position.copy(window.__shotCam.p);c.lookAt(window.__shotCam.t);c.updateMatrixWorld();}orig(s,c);};});
for(const [name,dong,az,dm,hm,hour] of SHOTS){if(ONLY&&!ONLY.includes(name))continue;
  const info=await p.evaluate(([dong,az,dm,hm,hour])=>{const g=__g;const bd=g.BYDONG.get(dong);if(!bd)return 'no '+dong;
    const [x0,z0,x1,z1]=bd.bb;const span=Math.max(x1-x0,z1-z0,30);const cx=bd.c[0],cz=bd.c[1];const D=span*dm+20;let px,pz;
    if(az==='door'){const d=g.NODES[bd.door];let dx=d[0]-cx,dz=d[1]-cz;const l=Math.hypot(dx,dz)||1;px=d[0]+dx/l*D*0.6;pz=d[1]+dz/l*D*0.6;}
    else{const a=az*Math.PI/180;px=cx-Math.sin(a)*D;pz=cz+Math.cos(a)*D;}
    for(const b of g.NAMED)if(b.labelS)b.labelS.material.opacity=0;const gy=g.hAt(px,pz);const ty=bd.ground+(bd.top-bd.ground)*0.45;
    window.__shotCam={p:new THREE.Vector3(px,Math.max(gy+1.7,ty+D*hm),pz),t:new THREE.Vector3(cx,ty,cz)};
    g.P.x=px;g.P.z=pz;g.t=Math.round(hour*60);return bd.label+' fl='+bd.fl+' h='+bd.h+' style='+bd.style;},[dong,az,dm,hm,hour]);
  await p.waitForTimeout(3500);await p.screenshot({path:OUT+'/bld_'+mode+'_'+name+'.png'});console.log(mode,name,info);}
await p.close();}
await b.close();})();
