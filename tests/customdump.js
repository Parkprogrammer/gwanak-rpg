// 전용 건물 모듈 상태 덤프: node tests/run.js tests/customdump.js 출력폴더 [shot]
// 각 전용 모듈 ready/error/stats, 64, 67동 등 b.mesh 재질, 보임, 지오메트리 꼭짓점 수
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='warning'||m.type()==='error')errs.push(t.slice(0,200));});
await p.goto(URL+'?server=off&gfx=low',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.BUILDINGS&&BUILDINGS.ready&&window.IBKCenter&&(IBKCenter.ready||IBKCenter.error)&&window.Dure&&(Dure.ready||Dure.error),null,{timeout:240000}).catch(()=>{});
console.log('waited');await p.waitForTimeout(3000);
const info=await p.evaluate(()=>{const g=__g;const mods=['BUILDINGS','IBKCenter','Dure','Kyujanggak','Sangsan','CentralLibrary','B303','EngTowers','B200','B500','B75','Munhwa','MoA','AdminHall','Pungsan','StudentHall','SKHall','Woosuk','B138','B300','ZoneEng','ZoneArts','ZoneHumSoc','ZoneSouth','ZoneNatsci'];
  const M={};for(const k of mods){const a=window[k];M[k]=a?{ready:!!a.ready,error:a.error||null,off:!!a.off}:'missing';}
  const mi=m=>(Array.isArray(m)?m:[m]).map(x=>x&&(x.type+(x.transparent?':T'+x.opacity:'')+(x.visible===false?':hid':'')+':'+(x.name||'')));
  const D={};for(const b of g.B){if(!['64','67','103','129','62','303','301','200','138','151','60','63','58','223','73','75','300'].includes(b.dong))continue;const m=b.mesh;
    D[b.dong+(D[b.dong]?'b':'')]={custom:!!b.custom,vis:m&&m.visible,inScene:!!(m&&m.parent),verts:m&&m.geometry&&m.geometry.attributes.position&&m.geometry.attributes.position.count,mat:m&&mi(m.material),y:m&&+m.position.y.toFixed(2),low:b.lowered||0};}
  return JSON.stringify({M,D,bstats:BUILDINGS.stats&&{ms:BUILDINGS.stats.ms,lowered:BUILDINGS.stats.lowered,fail:BUILDINGS.stats.fail},roads:window.Roads&&{ready:Roads.ready,off:Roads.off}},null,1);});
console.log(info);
if(SHOT){await p.keyboard.press('Escape');await p.evaluate(()=>{const st=document.createElement('style');st.textContent='body>*:not(canvas):not(:has(canvas)){visibility:hidden!important}';document.head.appendChild(st);
  const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+14*60;const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};
  const I=IBKCenter,F=I.frame;const c=I.P(F.L+70,F.Y0+48,F.D*0.55),t=I.P(F.L*0.45,F.Y0+6,F.D*0.5);g.P.x=c[0];g.P.z=c[2];window.__cam=[c[0],c[1],c[2],t[0],t[1],t[2]];});
  await p.waitForTimeout(4000);await p.screenshot({path:OUT+'/ibk64.png'});}
console.log(errs.length?'ERRORS '+errs.slice(0,15).join('\n'):'no errors');await b.close();})();
