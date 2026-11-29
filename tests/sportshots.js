// 체육시설, 표지물 스크린샷 + 그리기 호출 비교: node tests/run.js tests/sportshots.js 출력폴더
// sp_<이름>.png = sports.js, landmarks2.js 켬. NOOFF=1 이면 끈 화면(?sports=0&lm2=0)의 그리기 호출 측정을 건너뜀. ONLY=bball,futsal 처럼 일부만.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
// [이름, 대상(사이트 id, 고정 좌표, 함수 이름), 카메라 오프셋 dx,dy,dz, 시각]
const VIEWS=[["bball","bbE",-26,14,-22,17.5],["futsal","dorm",-55,26,40,19.6],["stadium","stadium",-120,70,-95,15],["tennis","t1",-50,28,40,11],
  ["baseball","baseball",-70,34,50,10],["backgate","backgate",-14,6,-12,12],["stone","stone",4,2.2,5,12],["mapboard","mapboard",4,2.4,5,12],["shoot","shoot",0,0,0,16]];
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function open(url){const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/SPORTS|LANDMARKS2|Error|error/.test(t))errs.push(t.slice(0,300));});
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.Sports&&(Sports.ready||Sports.off)&&window.Landmarks2&&(Landmarks2.ready||Landmarks2.off),null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(800);
  await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);window.__calls=r.info.render.calls;window.__tris=r.info.render.triangles;};});
  return {p,errs};}
async function aim(p,v){return p.evaluate(v=>{const g=__g;const [n,t,dx,dy,dz,h]=v;let x,z;
  const site=window.Sports&&Sports.sites?Sports.sites.find(s=>s.id===t||s.pads.some(q=>q.id===t)):null;
  if(t==="backgate"){const bg=window.Landmarks2&&Landmarks2.backGate;x=bg?bg.x:608;z=bg?bg.z:-318;}
  else if(t==="stone"){const s=Landmarks2.stones.find(s=>s.dong==="301")||Landmarks2.stones.find(s=>s.dong==="62")||Landmarks2.stones[0];x=s.x;z=s.z;const r=s.ry;window.__a=[x+Math.sin(r)*3.2,z+Math.cos(r)*3.2];}
  else if(t==="mapboard"){const m=Landmarks2.maps[0];x=m.x;z=m.z;window.__a=[x+Math.sin(m.ry)*4,z+Math.cos(m.ry)*4];}
  else if(t==="shoot"){const hp=Sports.hoops[0];x=hp.x;z=hp.z;}
  else if(site){if(t==="stadium"||!site.pads.find(q=>q.id===t)){x=site.c[0];z=site.c[1];}else{const pd=site.pads.find(q=>q.id===t);let sx=0,sz=0;for(const q of pd.P){sx+=q[0];sz+=q[1];}x=sx/pd.P.length;z=sz/pd.P.length;}}
  else{x=0;z=0;}
  g.t=g.dayIdx()*1440+h*60;const y=g.hAt(x,z);
  if(window.__a&&(t==="stone"||t==="mapboard")){const [ax,az]=window.__a;window.__a=null;g.P.x=ax;g.P.z=az;window.__cam=[ax+(ax-x)*0.6,y+dy,az+(az-z)*0.6,x,y+0.8,z];return [x,z];}
  if(t==="shoot"){const hp=Sports.hoops[0];const px=hp.x+hp.fx*5,pz=hp.z+hp.fz*5;g.P.x=px;g.P.z=pz;const ok=Sports.startShoot();window.__cam=[px+hp.fx*5+hp.fz*2,g.hAt(px,pz)+3.2,pz+hp.fz*5-hp.fx*2,hp.x,hp.y-0.6,hp.z];return [x,z,ok];}
  g.P.x=x+dx*0.25;g.P.z=z+dz*0.25;window.__cam=[x+dx,y+dy,z+dz,x,y+1,z];return [x,z];},v);}
const pick=a=>ONLY.length?a.filter(v=>ONLY.includes(v[0])):a;
const calls={};
{const {p,errs}=await open(URL);
  console.log('sports',await p.evaluate(()=>JSON.stringify(Sports.stats)));console.log('pads',await p.evaluate(()=>JSON.stringify(SportsPads.stats)));console.log('lm2',await p.evaluate(()=>JSON.stringify(Landmarks2.stats)));
  console.log('sites',await p.evaluate(()=>JSON.stringify(Sports.list())));
  for(const v of pick(VIEWS)){const r=await aim(p,v);await p.waitForTimeout(v[0]==="shoot"?1200:2600);if(v[0]==="shoot"){await p.evaluate(()=>{Sports.mg.ph=Math.asin(2*Sports.mg.zc-1);});await p.keyboard.press('e');await p.waitForTimeout(450);}
    await p.screenshot({path:`${OUT}/sp_${v[0]}.png`});calls[v[0]]=await p.evaluate(()=>[window.__calls,window.__tris]);console.log(v[0],JSON.stringify(r),'calls',calls[v[0]],'sim',await p.evaluate(()=>{const s=Sports._dbg.SIM;return s?s.pl.kind+":"+s.ps.length:"-";}));}
  await p.waitForTimeout(1200);console.log('shoot result',await p.evaluate(()=>JSON.stringify({shots:Sports.mg.shots,made:Sports.mg.made,hud:(document.querySelector('#smg-s')||{}).textContent})));
  if(errs.length)console.log('errors',errs.slice(0,10));await p.close();}
if(!process.env.NOOFF){const {p,errs}=await open(URL+'?sports=0&lm2=0');const off={};
  for(const v of pick(VIEWS)){if(v[0]==="shoot"||v[0]==="stone"||v[0]==="mapboard"||v[0]==="backgate")continue;await p.evaluate(v=>{const g=__g;const C={bbE:[432,110],dorm:[709,2],stadium:[-84,-308],t1:[298,-406],baseball:[-9,-585]};const [x,z]=C[v[1]];g.t=g.dayIdx()*1440+v[5]*60;const y=g.hAt(x,z);g.P.x=x+v[2]*0.25;g.P.z=z+v[4]*0.25;window.__cam=[x+v[2],y+v[3],z+v[4],x,y+1,z];},v);
    await p.waitForTimeout(2600);off[v[0]]=await p.evaluate(()=>[window.__calls,window.__tris]);if(v[0]==="stadium")await p.screenshot({path:`${OUT}/off_${v[0]}.png`});}
  console.log('calls on/off',JSON.stringify(Object.keys(off).map(k=>[k,calls[k],off[k]])));if(errs.length)console.log('off errors',errs.slice(0,6));await p.close();}
await b.close();})();
