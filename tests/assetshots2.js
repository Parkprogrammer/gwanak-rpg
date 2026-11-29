// 에셋 2차 미리보기(아이콘, NPC 차림, 생물, 소품): node tests/run.js tests/assetshots2.js 출력폴더
// a2_icons.png, a2_shop.png, a2_npc_<계절>.png, a2_rain.png, a2_magpie.png, a2_squirrel.png, a2_carp.png, a2_carp_charge.png, a2_gorani.png, a2_booth.png, a2_counter.png, a2_menu.png
// ONLY=icons,npc 처럼 일부만
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);const want=n=>!ONLY.length||ONLY.some(o=>n.startsWith(o));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/CRITTERS|NPCLooks|Icons|Error/.test(t))errs.push(t.slice(0,300));});
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&window.Critters&&Critters.stats&&Critters.stats.menuBoard!=null&&window.NPCLooks&&NPCLooks.stats&&NPCLooks.stats.npcs!=null,null,{timeout:240000});
await p.keyboard.press('Escape');await p.waitForTimeout(600);
console.log('stats',await p.evaluate(()=>JSON.stringify({critters:Critters.stats,looks:{n:NPCLooks.stats.npcs,ms:NPCLooks.stats.ms,season:NPCLooks.stats.season},icons:Icons.list().length})));
await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+12*60;
  const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
const shot=async(n,fn,arg,wait=1800)=>{if(!want(n))return;try{const r=await p.evaluate(fn,arg);if(r)console.log(n,JSON.stringify(r));}catch(e){console.log(n,'ERR',String(e).slice(0,200));}await p.waitForTimeout(wait);await p.screenshot({path:`${OUT}/a2_${n}.png`});};
// 1) 아이콘 전부 (DOM)
await shot('icons',()=>{const d=document.createElement('div');d.id='icprev';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#f6f1e4;display:flex;flex-wrap:wrap;gap:6px;padding:10px;align-content:flex-start;overflow:hidden';
  for(const id of Icons.list())d.insertAdjacentHTML('beforeend',`<div style="width:76px;text-align:center;font:10px sans-serif;color:#555">${Icons.get(id,{size:44})}<br>${id}</div>`);
  d.insertAdjacentHTML('beforeend',`<div style="width:76px;text-align:center;font:10px sans-serif">${Icons.get('nope',{size:44})}<br>(없음)</div>`);document.body.appendChild(d);return {n:Icons.list().length,forName:Icons.forName('아이스 아메리카노')};},null,600);
await p.evaluate(()=>{const d=document.getElementById('icprev');if(d)d.remove();});
// 2) 상점 카드 자동 장식
await shot('shop',()=>{try{RPGX._.shopCard('생협');}catch(e){return {err:String(e)};}const c=document.getElementById('card');if(c)c.style.display='';return {icons:document.querySelectorAll('#cbody .gw-ic').length};},null,800);
await p.evaluate(()=>{try{__g.closeCard();}catch(e){}});
// 3) NPC 차림: 실제 NPC 18명의 차림을 줄 세워 보기 (계절, 비)
const lineup=async(n,season,rain)=>shot(n,([season,rain])=>{const g=__g,A=ASSETS;window.__lu&&window.__lu.forEach(m=>{g.scene.remove(m);A.forget(m);});window.__lu=[];
  NPCLooks.season=season;NPCLooks.rain=rain;const x0=-226,z0=-470;const npcs=g.npcs.filter(n=>n.obj&&n.obj.userData.kind&&/fresh|senior|club|grad|prof|tour/.test(n.obj.userData.kind));const cnt={};
  for(let i=0;i<18&&i<npcs.length;i++){const n=npcs[(i*7)%npcs.length];const o=NPCLooks.lookOf(n);if(!o)continue;A._lib.setSeed(1000+n.id*7919);const m=A.makePerson(n.obj.userData.kind,o);A.forget(m);
    const col=i%9,row=Math.floor(i/9);const x=x0+(col-4)*1.15,z=z0+row*1.6;m.position.set(x,g.hAt(x,z),z);m.rotation.y=Math.PI*0.08*(col%2?1:-1);g.scene.add(m);window.__lu.push(m);for(const e of o.extra)cnt[e]=(cnt[e]||0)+1;}
  const y=g.hAt(x0,z0);g.P.x=x0;g.P.z=z0-30;window.__cam=[x0,y+3.2,z0+9.5,x0,y+1.1,z0+0.8];return cnt;},[season,rain]);
await lineup('npc_summer','summer',false);await lineup('npc_winter','winter',false);await lineup('npc_autumn','autumn',false);await lineup('rain','spring',true);
await p.evaluate(()=>{const g=__g;(window.__lu||[]).forEach(m=>g.scene.remove(m));window.__lu=[];NPCLooks.rain=false;});
// 실제 NPC 적용(비 이벤트로 다시 입힘) 확인
if(want('apply'))console.log('apply',await p.evaluate(()=>{dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true}}));return new Promise(r=>setTimeout(()=>{const s=NPCLooks.stats;r({npcs:s.npcs,ms:s.ms,rain:s.rain,umb:s.count.rainumb||0});dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));},900));}));
// 4) 생물 근접
const near=async(n,fn,wait)=>shot(n,fn,null,wait);
await near('magpie',()=>{const g=__g,L=Critters._list.mags;const b=L[0];g.P.x=b.x+12;g.P.z=b.z+12;const y=g.hAt(b.x,b.z);window.__cam=[b.x+2.2,y+1.1,b.z+1.6,b.x,y+0.2,b.z];return {x:b.x,z:b.z,n:L.length};},1500);
await near('squirrel',()=>{const g=__g,q=Critters._list.sqs[0];if(!q)return {none:1};g.P.x=q.x+12;g.P.z=q.z+12;q.sit=30;q.run=0;const y=g.hAt(q.x,q.z);window.__cam=[q.x+1.8,y+0.9,q.z+1.3,q.x,y+0.25,q.z];return {x:q.x,z:q.z};},1200);
await near('carp',()=>{const g=__g,P=Critters.pond;g.t=g.dayIdx()*1440+13*60;Critters.carpCharge(false);g.P.x=P.c[0]+25;g.P.z=P.c[1]+25;const y=P.level;window.__cam=[P.c[0]+6,y+5,P.c[1]+6,P.c[0],y,P.c[1]];return {level:P.level,R:P.R};},2000);
await near('carp_charge',()=>{const g=__g,P=Critters.pond;g.t=g.dayIdx()*1440+2*60+30;Critters.carpCharge(null);const ex=P.c[0]+P.ux*P.edge,ez=P.c[1]+P.uz*P.edge;g.P.x=P.c[0]+30;g.P.z=P.c[1]+30;const y=P.level;
  window.__cam=[ex-P.ux*6+P.uz*2,y+3,ez-P.uz*6-P.ux*2,ex,y+0.3,ez];return {charging:true};},2500);
await near('gorani',()=>{const g=__g,G0=Critters._list.gors[0];if(!G0)return {none:1};g.t=g.dayIdx()*1440+17*60;G0.flee=0;G0.gone=0;G0.x=G0.hx;G0.z=G0.hz;g.P.x=G0.x+60;g.P.z=G0.z+60;const y=g.hAt(G0.x,G0.z);window.__cam=[G0.x+5,y+2.2,G0.z+4,G0.x,y+0.6,G0.z];return {x:G0.x,z:G0.z};},1500);
// 5) 소품
await near('booth',()=>{const g=__g;g.t=g.dayIdx()*1440+14*60;const x=-226,z=-462;window.__fair&&window.__fair.forEach(Props.remove);
  window.__fair=Props.fair(x,z,[{title:"밴드 동아리",sub:"신입 부원 모집",color:"#e9776b",items:["flyer","cup"]},{title:"천문 동아리",sub:"오늘 밤 관측회",color:"#3b5b8a",items:["flyer","box"]},{title:"요리 동아리",sub:"떡볶이 2,000원",color:"#f0b33a",items:["snack","cup","snack"]}],{gap:3.6});
  window.__fair.push(Props.place(Props.banner("2026 관악 동아리 소개제"),x,z-5));g.P.x=x;g.P.z=z+30;const y=g.hAt(x,z);window.__cam=[x+2,y+3.5,z+10,x,y+1.4,z];return {n:window.__fair.length};},1500);
await near('counter',()=>{const g=__g;const x=-226,z=-452;const c=Props.place(Props.counter({menus:["제육볶음","된장국","계란말이","김치"]}),x,z,0);const t1=Props.place(Props.tray(),x+2,z+0.6);t1.position.y+=0.75;const t2=Props.place(Props.tray({gold:true}),x+2.5,z+0.6);t2.position.y+=0.75;
  g.P.x=x;g.P.z=z+30;const y=g.hAt(x,z);window.__cam=[x+0.8,y+2.2,z+3.4,x+0.3,y+1.1,z];return {ok:1};},1500);
await near('menu',()=>{const g=__g,B=Critters.menuBoards[0];if(!B)return {none:1};g.P.x=B.x+10;g.P.z=B.z+10;const y=g.hAt(B.x,B.z);const s=Math.sin(B.rot),c=Math.cos(B.rot);window.__cam=[B.x+s*2.4+c*0.8,y+1.4,B.z+c*2.4-s*0.8,B.x,y+0.6,B.z];return {menu:B.menu};},1500);
console.log('errors:',errs.length?errs.slice(0,10).join(' | '):'none');await b.close();})();
