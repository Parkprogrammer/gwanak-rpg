/* 내 기숙사 방 꾸미기 (dorm-room.js) — window.DormRoom
   빌린 패턴: 라이프심의 하우징(가구를 모아 배치하고, 평가를 받고, 남에게 보여 주는 고리). 이름, 그림, 문구는 새로 만들었다.
- 방은 2D 캔버스 등각 그림(8×7칸 + 벽 두 면). 3D 장면에는 아무것도 더하지 않는다(그리기 호출 0, 평소 비용 0).
     창을 열었을 때만 그리고, 바뀔 때만 다시 그린다.
- 여는 곳: 기숙사 건물 카드의 '🏠 내 방' 버튼(RPGX.bcard), U 키(어디서나), 🎐 놀거리. 택배 받기는 기숙사 안, 근처(40m)에서만.
- 가구 얻기: 기본 가구 4개(처음), 매일 택배함 선물 1개(실제 날짜, 기숙사 근처), 생협 주문(돈, 오늘의 진열 5개, 15분 뒤 택배함 도착),
     축제 기념품, 시 액자(다른 모듈이 DormRoom.give), 사감 표창(점검 S 처음).
- 사감 점검: 세트(3개↑), 벽지/바닥 어울림, 필수품(침대, 책상, 조명), 화분, 기념품, 문에서 침대까지 통로로 0~100점, S/A/B/C.
     실제 한 주에 한 번 보상 Balance.grant("daily","dorm:inspect",{xp,money}) — 하루 상한을 함께 지킨다.
- 방문: '방 코드'를 복사해 친구에게 보내면 친구가 붙여 넣어 구경(읽기 전용). '방 사진 저장'은 PNG 내려받기.
- 저장: localStorage gwanak-dorm-v1(멀티 서버 저장에도 실림) + RPGSave.register("dorm").
   외부 API: window.DormRoom = {open(), close(), give(id,why), has(id), score(), code(), view(code), S, CAT} */
(function(){
"use strict";
if(window.DormRoom)return;
const KEY="gwanak-dorm-v1";
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const dayKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const weekKey=()=>{const d=new Date(Date.now()+9*3600e3);const day=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10);};
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const notify=(t,o)=>{try{if(window.FunHub)return FunHub.notify(t,Object.assign({src:"dorm"},o||{}));}catch(_){}try{__g.toast(t);}catch(_){}};
const W=8,D=7;

/* 가구: id → [이름, 아이콘, 종류(floor|wall|rug), 가로, 세로, 높이(px), 색, 세트, 값(0=비매품)] */
const CAT={
 bed_basic:["기숙사 기본 침대","🛏️","floor",2,3,14,"#9fb3c8","basic",0],desk_basic:["기본 책상","🗂️","floor",2,1,22,"#b7a58a","basic",0],
 chair_basic:["기본 의자","🪑","floor",1,1,16,"#8c8f96","basic",0],window_view:["관악산 창문","🏞️","wall",1,1,0,"#cfe3f0","basic",0],
 wood_bed:["원목 침대","🛏️","floor",2,3,16,"#b07a4a","wood",18000],wood_desk:["원목 책상","📖","floor",2,1,22,"#a8723f","wood",12000],
 wood_shelf:["원목 책장","📚","floor",1,1,48,"#9a6535","wood",9000],wood_table:["원목 좌탁","🍵","floor",1,1,10,"#b98551","wood",6000],
 snu_flag:["남색 깃발","🚩","wall",1,1,0,"#2a4a7a","snu",4000],snu_cushion:["과잠 쿠션","🧥","floor",1,1,8,"#2a4a7a","snu",3000],
 snu_lamp:["남색 스탠드","💡","floor",1,1,30,"#2a4a7a","snu",5000],snu_rug:["남색 러그","🟦","rug",2,2,2,"#355c8c","snu",7000],
 retro_radio:["레트로 라디오","📻","floor",1,1,14,"#d9822b","retro",8000],retro_fridge:["미니 냉장고","🧃","floor",1,1,30,"#e0b23a","retro",15000],
 retro_tv:["브라운관 TV","📺","floor",1,1,24,"#c96f2e","retro",11000],retro_poster:["공연 포스터","🎸","wall",1,1,0,"#d9822b","retro",3000],
 plant_big:["큰 잎 화분","🪴","floor",1,1,36,"#4f8f4e","green",6000],plant_cactus:["선인장","🌵","floor",1,1,18,"#6aa35a","green",2500],
 plant_hang:["걸이 화분","🌿","wall",1,1,0,"#6aa35a","green",4000],plant_rug:["잔디 러그","🟩","rug",2,2,2,"#6aa35a","green",6000],
 study_board:["화이트보드","📝","wall",1,1,0,"#eeeeee","study",5000],study_clock:["벽시계","🕰️","wall",1,1,0,"#c9b28a","study",3500],
 study_pile:["전공책 더미","📚","floor",1,1,16,"#c9b28a","study",2000],study_coffee:["커피 머신","☕","floor",1,1,20,"#4a4a4a","study",9000],
 /* 비매품 기념품 */
 poemframe:["시 액자","🖼️","wall",1,1,0,"#d8c9a0","keep",0],trophy:["사감 표창","🏆","floor",1,1,20,"#f0b33a","keep",0],
 k_balloon:["환영 풍선","🎈","floor",1,1,40,"#e9776b","keep",0],k_petal:["꽃잎 유리병","🌸","floor",1,1,14,"#f4b6c8","keep",0],
 k_fan:["응원 부채","🪭","wall",1,1,0,"#e45b3a","keep",0],k_melon:["수박 쿠션","🍉","floor",1,1,10,"#6aa35a","keep",0],
 k_light:["개교 기념 등","🏮","floor",1,1,28,"#e45b3a","keep",0],k_leaf:["단풍 표본","🍁","wall",1,1,0,"#c8553d","keep",0],
 k_snack:["야식 상자","🍙","floor",1,1,10,"#f2e2c4","keep",0],k_snow:["눈사람 인형","⛄","floor",1,1,20,"#f2f2f2","keep",0],
 k_cheer:["축제 손팻말","🪧","wall",1,1,0,"#5ec2b0","keep",0],k_knot:["소원 매듭","🎀","wall",1,1,0,"#e9776b","keep",0]};
const SETN={basic:"기본",wood:"원목",snu:"관악 남색",retro:"레트로",green:"초록",study:"공부",keep:"기념품"};
const WALLS={basic:["연회색 벽지","#d9d4c7",0],wood:["나뭇결 벽지","#c9a97c",3000],snu:["남색 벽지","#3d5a80",3000],green:["민트 벽지","#a8d5c2",3000],retro:["겨자색 벽지","#e8c27a",3000],study:["밤하늘 벽지","#2d3047",3000]};
const FLOORS={basic:["장판","#b9ad97",0],wood:["원목 마루","#a9744a",3000],snu:["남색 카펫","#46597a",3000],green:["잔디 매트","#7fa36a",3000],retro:["체크 타일","#c27c4a",3000],study:["회색 타일","#c8cdd2",3000]};

const S0=()=>({v:1,inv:{bed_basic:1,desk_basic:1,chair_basic:1,window_view:1},walls:{basic:1},floors:{basic:1},
  room:{wall:"basic",floor:"basic",it:[["bed_basic",0,1,0],["desk_basic",5,0,0],["chair_basic",5,1,0]],wl:[["window_view",2]]},
  gift:null,orders:[],week:null,best:0,trophy:false,visits:0,seen:{}});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};

/* ───────── 소유, 배치 셈 ───────── */
const placedN=id=>S.room.it.filter(x=>x[0]===id).length+S.room.wl.filter(x=>x[0]===id).length;
const freeN=id=>(S.inv[id]||0)-placedN(id);
const has=id=>(S.inv[id]||0)>0;
function give(id,why){if(!CAT[id])return false;S.inv[id]=(S.inv[id]||0)+1;save();notify(`📦 내 방 가구: ${CAT[id][1]} ${CAT[id][0]}${why?" ("+why+")":""}`);if(ov)panel();return true;}
const fp=(id,r)=>{const c=CAT[id];return r%2?[c[4],c[3]]:[c[3],c[4]];};
function occ(room,skip){const g={},rg={};room.it.forEach((x,i)=>{if(i===skip)return;const c=CAT[x[0]];if(!c)return;const [w,d]=fp(x[0],x[3]);for(let a=0;a<w;a++)for(let b=0;b<d;b++)(c[2]==="rug"?rg:g)[(x[1]+a)+","+(x[2]+b)]=i;});return {g,rg};}
function fits(room,id,x,z,r,skip){const [w,d]=fp(id,r);if(x<0||z<0||x+w>W||z+d>D)return false;const o=occ(room,skip);const m=CAT[id][2]==="rug"?o.rg:o.g;
  for(let a=0;a<w;a++)for(let b=0;b<d;b++)if(m[(x+a)+","+(z+b)]!=null)return false;
  if(CAT[id][2]!=="rug"&&x+w-1>=W-1&&z+d-1>=D-1)return false; // 문 칸(앞 모서리)은 비워 둔다
  return true;}

/* ───────── 사감 점검 ───────── */
function score(room){room=room||S.room;const notes=[];let s=0;
  const fl=room.it.filter(x=>CAT[x[0]]&&CAT[x[0]][2]!=="rug"),rugs=room.it.filter(x=>CAT[x[0]]&&CAT[x[0]][2]==="rug"),wl=room.wl.filter(x=>CAT[x[0]]);
  s+=Math.min(30,fl.length*3+wl.length*2+rugs.length*2);
  const sets={};for(const x of [...room.it,...room.wl]){const st=CAT[x[0]]&&CAT[x[0]][7];if(st&&st!=="basic"&&st!=="keep")sets[st]=(sets[st]||0)+1;}
  const good=Object.entries(sets).filter(([k,n])=>n>=3);s+=Math.min(24,good.length*8);good.forEach(([k])=>notes.push(`✔ '${SETN[k]}' 세트가 잘 어울린다`));
  const top=Object.entries(sets).sort((a,b)=>b[1]-a[1])[0];
  if(top&&top[1]>=2&&room.wall===top[0]){s+=6;notes.push("✔ 벽지가 가구와 맞는다");}
  if(top&&top[1]>=2&&room.floor===top[0]){s+=6;notes.push("✔ 바닥이 가구와 맞는다");}
  const ids=new Set([...room.it,...room.wl].map(x=>x[0]));
  if([...ids].some(i=>/bed/.test(i))){s+=5;}else notes.push("✘ 침대가 없다! 어디서 자나");
  if([...ids].some(i=>/desk/.test(i))){s+=5;}else notes.push("✘ 책상이 없다. 학생 방 맞나요?");
  if([...ids].some(i=>/lamp|k_light/.test(i))){s+=4;notes.push("✔ 밤 공부용 조명");}
  const pl=[...room.it,...room.wl].filter(x=>CAT[x[0]]&&CAT[x[0]][7]==="green").length;if(pl>=1)s+=4;if(pl>=3){s+=4;notes.push("✔ 초록이 많아 공기가 좋다");}
  if([...ids].some(i=>CAT[i]&&CAT[i][7]==="keep")){s+=4;notes.push("✔ 추억이 담긴 물건");}
  // 문(앞 모서리)에서 침대까지 길
  const o=occ(room);const bed=room.it.find(x=>/bed/.test(x[0]));
  if(bed){const [bw,bd]=fp(bed[0],bed[3]);const goal=new Set();for(let a=-1;a<=bw;a++)for(let b=-1;b<=bd;b++){const k=(bed[1]+a)+","+(bed[2]+b);if(o.g[k]==null)goal.add(k);}
    const q=[[W-1,D-1]],seen=new Set([(W-1)+","+(D-1)]);let ok=false;while(q.length){const [x,z]=q.shift();if(goal.has(x+","+z)){ok=true;break;}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,k=nx+","+nz;if(nx<0||nz<0||nx>=W||nz>=D||seen.has(k)||o.g[k]!=null)continue;seen.add(k);q.push([nx,nz]);}}
    if(ok){s+=8;notes.push("✔ 문에서 침대까지 길이 났다");}else{s-=10;notes.push("✘ 통로가 막혔다. 침대까지 못 간다");}}
  s=Math.max(0,Math.min(100,Math.round(s)));const g=s>=85?"S":s>=70?"A":s>=50?"B":"C";return {s,g,notes};}

/* ───────── 그리기 (등각) ───────── */
const TW=56,TH=28,WH=118;let OX=280,OY=150;
const P=(x,z,h)=>[OX+(x-z)*TW/2,OY+(x+z)*TH/2-(h||0)];
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;r=Math.min(255,Math.round(r*f));g=Math.min(255,Math.round(g*f));b=Math.min(255,Math.round(b*f));return `rgb(${r},${g},${b})`;};
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function box(c,x,z,w,d,h,col,ghost){c.globalAlpha=ghost?0.55:1;
  poly(c,[P(x,z+d,0),P(x+w,z+d,0),P(x+w,z+d,h),P(x,z+d,h)],shade(col,0.78),"rgba(0,0,0,.25)");
  poly(c,[P(x+w,z,0),P(x+w,z+d,0),P(x+w,z+d,h),P(x+w,z,h)],shade(col,0.62),"rgba(0,0,0,.25)");
  poly(c,[P(x,z,h),P(x+w,z,h),P(x+w,z+d,h),P(x,z+d,h)],shade(col,1.08),"rgba(0,0,0,.25)");c.globalAlpha=1;}
function icon(c,ic,x,y,sz){c.font=`${sz}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(ic,x,y);}
let slots=[];
function wallSlot(s){return s<W?{a:P(s,0,0),b:P(s+1,0,0),side:0}:{a:P(0,s-W,0),b:P(0,s-W+1,0),side:1};}
function draw(cv,room,ghost){const c=cv.getContext("2d");c.clearRect(0,0,cv.width,cv.height);
  const wc=(WALLS[room.wall]||WALLS.basic)[1],fc=(FLOORS[room.floor]||FLOORS.basic)[1];
  // 벽 두 면
  poly(c,[P(0,0,0),P(W,0,0),P(W,0,WH),P(0,0,WH)],shade(wc,0.92),"rgba(0,0,0,.2)");
  poly(c,[P(0,0,0),P(0,D,0),P(0,D,WH),P(0,0,WH)],shade(wc,0.8),"rgba(0,0,0,.2)");
  // 바닥
  for(let x=0;x<W;x++)for(let z=0;z<D;z++)poly(c,[P(x,z),P(x+1,z),P(x+1,z+1),P(x,z+1)],shade(fc,(x+z)%2?1:0.94),"rgba(0,0,0,.08)");
  // 문 표시
  poly(c,[P(W-1,D-1),P(W,D-1),P(W,D),P(W-1,D)],"rgba(240,179,58,.35)");
  // 벽 칸
  slots=[];for(let s=0;s<W+D;s++){const {a,b,side}=wallSlot(s);const top=WH-28,bot=WH-78;const q=[[a[0],a[1]-bot],[b[0],b[1]-bot],[b[0],b[1]-top],[a[0],a[1]-top]];slots.push({s,q});
    const it=room.wl.find(w=>w[1]===s);if(it&&CAT[it[0]]){poly(c,q,shade(CAT[it[0]][6],side?0.85:1),"rgba(0,0,0,.3)");icon(c,CAT[it[0]][1],(a[0]+b[0])/2,(a[1]+b[1])/2-(top+bot)/2,22);}
    else if(ghost&&ghost.wall)poly(c,q,"rgba(255,255,255,.08)","rgba(255,255,255,.25)");}
  if(ghost&&ghost.wall&&ghost.s!=null){const q=slots[ghost.s].q;poly(c,q,ghost.ok?"rgba(126,217,87,.45)":"rgba(233,119,107,.45)");}
  // 러그 → 가구(뒤에서 앞으로)
  const list=room.it.map((x,i)=>({x,i})).filter(o=>CAT[o.x[0]]);
  const draw1=(id,x,z,r,gh)=>{const c0=CAT[id];const [w,d]=fp(id,r);box(c,x,z,w,d,c0[5],c0[6],gh);const t=P(x+w/2,z+d/2,c0[5]);icon(c,c0[1],t[0],t[1]-8,c0[5]>30?26:22);};
  list.filter(o=>CAT[o.x[0]][2]==="rug").forEach(o=>draw1(o.x[0],o.x[1],o.x[2],o.x[3]));
  const fl=list.filter(o=>CAT[o.x[0]][2]!=="rug");
  if(ghost&&!ghost.wall&&ghost.x!=null&&CAT[ghost.id][2]!=="rug")fl.push({x:[ghost.id,ghost.x,ghost.z,ghost.r],g:1});
  else if(ghost&&!ghost.wall&&ghost.x!=null){const [w,d]=fp(ghost.id,ghost.r);box(c,ghost.x,ghost.z,w,d,2,ghost.ok?"#7ed957":"#e9776b",1);}
  fl.sort((a,b)=>{const fa=fp(a.x[0],a.x[3]),fb=fp(b.x[0],b.x[3]);return (a.x[1]+a.x[2]+fa[0]+fa[1])-(b.x[1]+b.x[2]+fb[0]+fb[1]);});
  for(const o of fl){if(o.g){const [w,d]=fp(o.x[0],o.x[3]);box(c,o.x[1],o.x[2],w,d,CAT[o.x[0]][5],ghost.ok?"#7ed957":"#e9776b",1);const t=P(o.x[1]+w/2,o.x[2]+d/2,CAT[o.x[0]][5]);icon(c,CAT[o.x[0]][1],t[0],t[1]-8,22);}else draw1(o.x[0],o.x[1],o.x[2],o.x[3]);}}
function toGrid(mx,my){const a=(mx-OX)/(TW/2),b=(my-OY)/(TH/2);return [Math.floor((a+b)/2),Math.floor((b-a)/2)];}
function inPoly(px,py,q){let ins=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [xi,yi]=q[i],[xj,yj]=q[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)ins=!ins;}return ins;}

/* ───────── 창 ───────── */
let ov=null,cv=null,hold=null,tab="inv",viewRoom=null,viewName="";
function css(){if($("dr-css"))return;const s=document.createElement("style");s.id="dr-css";s.textContent=`
#dr-ov{position:fixed;inset:0;z-index:87;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.35)}
#dr-ov .box{width:min(900px,96vw);max-height:92vh;display:flex;flex-direction:column;background:rgba(20,24,30,.97);color:#f3efe6;border:1px solid #ffffff22;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.5);font-size:13px}
#dr-ov .hd{display:flex;align-items:center;gap:8px;padding:9px 12px}#dr-ov .hd h2{flex:1;margin:0;font-size:16px}#dr-ov .hd button{background:none;border:0;color:#aaa;font-size:18px;cursor:pointer}
#dr-ov .main{display:flex;gap:10px;padding:0 12px 12px;min-height:0;overflow:auto}#dr-ov canvas{width:min(560px,60vw);height:auto;background:linear-gradient(#2a2f3a,#1b1f27);border-radius:10px;touch-action:none;cursor:pointer;flex:none}
#dr-ov .side{flex:1;min-width:220px;display:flex;flex-direction:column;gap:6px;min-height:0}#dr-ov .tabs{display:flex;gap:4px;flex-wrap:wrap}
#dr-ov button.t,#dr-ov .side button{border-radius:8px;border:1px solid #4a505a;background:#2a2f37;color:#fff;padding:4px 9px;cursor:pointer;font:inherit;font-size:12px}#dr-ov button.t.on,#dr-ov .side button.pri{background:#f0b33a;color:#1b1b1b;border-color:#f0b33a}
#dr-ov .list{overflow:auto;max-height:52vh;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:5px}#dr-ov .it{background:#232830;border:1px solid #333a44;border-radius:9px;padding:5px;text-align:center;cursor:pointer;font-size:12px;color:#fff}
#dr-ov .it b{display:block;font-size:22px;font-weight:400}#dr-ov .it small{color:#a9a395;display:block}#dr-ov .it.on{outline:2px solid #f0b33a}#dr-ov .it:disabled{opacity:.45;cursor:default}
#dr-ov .st{color:#c9c3b6;margin:2px 0}#dr-ov .grade{font-size:30px;font-weight:700;color:#f0b33a}#dr-ov ul{margin:4px 0;padding-left:16px}#dr-ov textarea{width:100%;height:70px;background:#15181e;color:#eee;border:1px solid #444;border-radius:8px;font-size:11px}
@media (max-width:760px){#dr-ov{align-items:flex-end}#dr-ov .box{width:100vw;border-radius:14px 14px 0 0}#dr-ov .main{flex-direction:column}#dr-ov canvas{width:100%}#dr-ov .list{max-height:30vh}}`;document.head.appendChild(s);}
const nearDorm=()=>{const G=window.__g;if(!G||!G.P)return null;if(G.P.inside)return G.P.inside.k==="dorm"?G.P.inside:null;let best=null,bd=40;for(const b of (G.DORMS||[])){const n=b.door!=null&&G.NODES[b.door];const p=n?n:b.c;if(!p)continue;const d=Math.hypot(p[0]-G.P.x,p[1]-G.P.z);if(d<bd){bd=d;best=b;}}return best;};
function deliver(){const now=Date.now();let n=0;S.orders=S.orders.filter(o=>{if(o.at<=now){S.inv[o.id]=(S.inv[o.id]||0)+1;n++;return false;}return true;});if(n){save();notify(`📦 택배함에서 가구 ${n}개를 꺼냈다`);}return n;}
function dailyGift(){const d=dayKey();if(S.gift===d)return null;const pool=Object.keys(CAT).filter(k=>CAT[k][8]>0&&CAT[k][8]<=6000);const id=pool[hs(d+"|gift")%pool.length];S.gift=d;S.inv[id]=(S.inv[id]||0)+1;save();notify(`🎁 오늘의 택배함 선물: ${CAT[id][1]} ${CAT[id][0]}`);return id;}
function stock(){const d=dayKey();const pool=Object.keys(CAT).filter(k=>CAT[k][8]>0);const out=[];let h=hs(d+"|shop");while(out.length<5&&pool.length){h=Math.imul(h^h>>>13,0x5bd1e995)>>>0;out.push(pool.splice(h%pool.length,1)[0]);}return out;}
function open(o){o=o||{};css();if(ov)close();viewRoom=o.room||null;viewName=o.name||"";hold=null;tab=viewRoom?"score":"inv";
  if(!viewRoom&&nearDorm()){deliver();dailyGift();}
  ov=document.createElement("div");ov.id="dr-ov";
  ov.innerHTML=`<div class="box" role="dialog" aria-label="내 방"><div class="hd"><h2>${viewRoom?"🏠 "+E(viewName||"친구")+"의 방 (구경)":"🏠 내 기숙사 방"}</h2><button type="button" data-x aria-label="닫기">✕</button></div><div class="main"><canvas width="560" height="400"></canvas><div class="side"></div></div></div>`;
  document.body.appendChild(ov);cv=ov.querySelector("canvas");
  ov.querySelector("[data-x]").onclick=close;ov.onclick=e=>{if(e.target===ov)close();};
  cv.addEventListener("pointermove",onMove);cv.addEventListener("pointerdown",onDown);
  redraw();panel();snd("click");}
function close(){if(ov){ov.remove();ov=null;cv=null;hold=null;viewRoom=null;}}
const room=()=>viewRoom||S.room;
let ghost=null;function redraw(){if(cv)draw(cv,room(),ghost);}
function mpos(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];}
function onMove(e){if(!hold||viewRoom)return;const [mx,my]=mpos(e);const c=CAT[hold.id];
  if(c[2]==="wall"){const sl=slots.find(s=>inPoly(mx,my,s.q));ghost={wall:1,id:hold.id,s:sl?sl.s:null,ok:sl?!S.room.wl.some(w=>w[1]===sl.s):false};}
  else{const [gx,gz]=toGrid(mx,my);const [w,d]=fp(hold.id,hold.r);const x=gx-Math.floor((w-1)/2),z=gz-Math.floor((d-1)/2);ghost={id:hold.id,x,z,r:hold.r,ok:fits(S.room,hold.id,x,z,hold.r)};}
  redraw();}
function onDown(e){if(viewRoom)return;onMove(e);const [mx,my]=mpos(e);
  if(hold){if(ghost&&ghost.ok){if(ghost.wall)S.room.wl.push([hold.id,ghost.s]);else S.room.it.push([hold.id,ghost.x,ghost.z,hold.r]);snd("click");save();
      const again=freeN(hold.id)>0&&!e.shiftKey?hold:null;hold=again;ghost=null;redraw();panel();}return;}
  // 놓인 것 집기: 벽 → 앞쪽 가구 → 러그
  const sl=slots.find(s=>inPoly(mx,my,s.q));if(sl){const i=S.room.wl.findIndex(w=>w[1]===sl.s);if(i>=0){const it=S.room.wl.splice(i,1)[0];hold={id:it[0],r:0};save();onMove(e);panel();return;}}
  const [gx,gz]=toGrid(mx,my);const o=occ(S.room);let i=o.g[gx+","+gz];if(i==null){for(let k=1;k<=2&&i==null;k++)i=o.g[(gx-k)+","+(gz-k)];}if(i==null)i=o.rg[gx+","+gz];
  if(i!=null){const it=S.room.it.splice(i,1)[0];hold={id:it[0],r:it[3]};save();onMove(e);panel();}}
function rotate(){if(!hold)return;hold.r=(hold.r+1)%2;ghost=null;redraw();panel();}
addEventListener("keydown",e=>{if(!ov)return;if(e.key==="Escape"){if(hold){hold=null;ghost=null;redraw();panel();}else close();e.stopPropagation();e.preventDefault();return;}
  if((e.key==="r"||e.key==="R")&&hold){rotate();e.stopPropagation();e.preventDefault();}
  if(/^(w|a|s|d|arrow)/i.test(e.key))e.stopPropagation();},true);
function code(r){r=r||S.room;const keys=Object.keys(CAT);const o={w:r.wall,f:r.floor,i:r.it.map(x=>[keys.indexOf(x[0]),x[1],x[2],x[3]]),l:r.wl.map(x=>[keys.indexOf(x[0]),x[1]])};
  return "GR1."+btoa(unescape(encodeURIComponent(JSON.stringify(o))));}
function parse(s){try{s=String(s).trim();if(!s.startsWith("GR1."))return null;const o=JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))));const keys=Object.keys(CAT);
  const r={wall:WALLS[o.w]?o.w:"basic",floor:FLOORS[o.f]?o.f:"basic",it:[],wl:[]};
  for(const x of (o.i||[]).slice(0,60)){const id=keys[x[0]];if(id&&fits(r,id,x[1]|0,x[2]|0,(x[3]|0)%2))r.it.push([id,x[1]|0,x[2]|0,(x[3]|0)%2]);}
  for(const x of (o.l||[]).slice(0,W+D)){const id=keys[x[0]];const s2=x[1]|0;if(id&&CAT[id][2]==="wall"&&s2>=0&&s2<W+D&&!r.wl.some(w=>w[1]===s2))r.wl.push([id,s2]);}return r;}catch(_){return null;}}
function view(c,name){const r=parse(c);if(!r){notify("방 코드를 읽지 못했어요");return false;}S.visits++;save();open({room:r,name});return true;}
function photo(){if(!cv)return;try{const a=document.createElement("a");a.download="gwanak-room.png";a.href=cv.toDataURL("image/png");a.click();}catch(_){notify("사진 저장에 실패했어요");}}
function inspect(){const w=weekKey();if(S.week===w){notify("이번 주 점검은 이미 받았어요 (월요일에 새로)");return;}const r=score();S.week=w;S.best=Math.max(S.best,r.s);
  const money={S:3000,A:2000,B:1000,C:0}[r.g];let got={};try{got=Balance.grant("daily","dorm:inspect",{xp:10+Math.round(r.s/4),money,why:"사감 점검"})||{};}catch(_){}
  if(r.g==="S"&&!S.trophy){S.trophy=true;S.inv.trophy=(S.inv.trophy||0)+1;}
  save();notify(`🧹 사감 점검 ${r.g} (${r.s}점)${got.xp?`, +${got.xp} XP`:""}${got.money?`, +${got.money.toLocaleString()}원`:""}${r.g==="S"&&S.inv.trophy===1?", 🏆 사감 표창":""}`);panel();}
function panel(){if(!ov)return;const sd=ov.querySelector(".side");const r=room();const sc=score(r);const G=window.__g;
  const TABS=viewRoom?[["score","점검표"]]:[["inv","보관함"],["shop","생협 주문"],["deco","벽지, 바닥"],["score","사감 점검"],["visit","방문, 사진"]];
  let h=`<div class="tabs">${TABS.map(([k,n])=>`<button type="button" class="t ${tab===k?"on":""}" data-tab="${k}">${n}</button>`).join("")}</div>`;
  if(hold&&!viewRoom)h+=`<p class="st">손에 든 것: <b>${CAT[hold.id][1]} ${E(CAT[hold.id][0])}</b> — 칸을 눌러 놓기${CAT[hold.id][2]!=="wall"?", <button type=button data-a=rot>↻ 돌리기 (R)</button>":""} <button type="button" data-a="put">보관함에 넣기</button></p>`;
  if(tab==="inv"){const ks=Object.keys(S.inv).filter(k=>CAT[k]&&S.inv[k]>0);
    h+=`<p class="st">가구를 고르고 방의 칸을 누르세요. 놓인 가구를 누르면 다시 집습니다.</p><div class="list">${ks.map(k=>`<button type="button" class="it ${hold&&hold.id===k?"on":""}" data-pick="${k}" ${freeN(k)>0?"":"disabled"}><b>${CAT[k][1]}</b>${E(CAT[k][0])}<small>${SETN[CAT[k][7]]}, 남은 ${freeN(k)}/${S.inv[k]}</small></button>`).join("")}</div>`;
    const near=nearDorm();h+=`<p class="st">${near?"📦 기숙사 택배함 옆이에요.":"📦 택배함은 기숙사 근처에서 열 수 있어요."} ${S.orders.length?`도착 예정 ${S.orders.length}개`:""} ${S.gift===dayKey()?", 오늘 선물 받음":", 오늘 선물이 기다려요"}</p>`;}
  if(tab==="shop"){const pay=T(()=>G.P.pay,0);h+=`<p class="st">오늘의 진열(매일 바뀜). 주문하면 15분 뒤 기숙사 택배함에 도착해요. 지갑 ${pay.toLocaleString()}원</p><div class="list">${stock().map(k=>`<button type="button" class="it" data-buy="${k}" ${pay>=Cheat.need(CAT[k][8])?"":"disabled"}><b>${CAT[k][1]}</b>${E(CAT[k][0])}<small>${SETN[CAT[k][7]]}, ${CAT[k][8].toLocaleString()}원</small></button>`).join("")}</div>`;}
  if(tab==="deco"){const pay=T(()=>G.P.pay,0);const row=(M,own,key,cur)=>Object.entries(M).map(([k,v])=>`<button type="button" class="it ${cur===k?"on":""}" data-${key}="${k}" ${own[k]||pay>=Cheat.need(v[2])?"":"disabled"}><b style="display:block;height:20px;border-radius:5px;background:${v[1]}"></b>${E(v[0])}<small>${own[k]?(cur===k?"사용 중":"가진 것"):v[2].toLocaleString()+"원"}</small></button>`).join("");
    h+=`<p class="st">벽지</p><div class="list">${row(WALLS,S.walls,"wall",S.room.wall)}</div><p class="st">바닥</p><div class="list">${row(FLOORS,S.floors,"floor",S.room.floor)}</div>`;}
  if(tab==="score"){h+=`<p><span class="grade">${sc.g}</span> ${sc.s}점 ${viewRoom?"":`, 최고 ${S.best}점`}</p><ul>${sc.notes.map(n=>`<li>${E(n)}</li>`).join("")}</ul>`;
    if(!viewRoom)h+=`<p class="st">세트(같은 계열 3개↑), 벽지, 바닥 어울림, 침대, 책상, 조명, 화분, 기념품, 문에서 침대까지 길을 봅니다. 보상은 한 주에 한 번.</p><button type="button" class="pri" data-a="insp" ${S.week===weekKey()?"disabled":""}>🧹 사감 점검 받기${S.week===weekKey()?" (이번 주 받음)":""}</button>`;}
  if(tab==="visit"){h+=`<p class="st">내 방 코드 — 복사해서 친구에게 보내면 구경할 수 있어요.</p><textarea readonly data-code>${E(code())}</textarea><button type="button" data-a="copy">코드 복사</button> <button type="button" data-a="photo">📷 방 사진 저장</button>
    <p class="st">친구 방 코드 붙여 넣기</p><textarea data-in placeholder="GR1.…"></textarea><button type="button" class="pri" data-a="view">구경 가기</button>`;}
  sd.innerHTML=h;
  sd.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;panel();});
  sd.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{hold={id:b.dataset.pick,r:0};ghost=null;panel();});
  sd.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{const k=b.dataset.buy;if(G.P.pay<Cheat.need(CAT[k][8]))return;G.P.pay-=CAT[k][8];S.orders.push({id:k,at:Date.now()+15*60e3});save();snd("click");notify(`🛒 ${CAT[k][0]} 주문 완료. 15분 뒤 기숙사 택배함에 도착해요`);panel();});
  sd.querySelectorAll("[data-wall]").forEach(b=>b.onclick=()=>{const k=b.dataset.wall;if(!S.walls[k]){if(G.P.pay<Cheat.need(WALLS[k][2]))return;G.P.pay-=WALLS[k][2];S.walls[k]=1;}S.room.wall=k;save();redraw();panel();});
  sd.querySelectorAll("[data-floor]").forEach(b=>b.onclick=()=>{const k=b.dataset.floor;if(!S.floors[k]){if(G.P.pay<Cheat.need(FLOORS[k][2]))return;G.P.pay-=FLOORS[k][2];S.floors[k]=1;}S.room.floor=k;save();redraw();panel();});
  const A=(a,f)=>{const b=sd.querySelector(`[data-a=${a}]`);if(b)b.onclick=f;};
  A("rot",rotate);A("put",()=>{hold=null;ghost=null;redraw();panel();});A("insp",inspect);A("photo",photo);
  A("copy",()=>{const t=sd.querySelector("[data-code]");try{navigator.clipboard.writeText(t.value);notify("방 코드를 복사했어요");}catch(_){t.select();document.execCommand&&document.execCommand("copy");}});
  A("view",()=>{const v=sd.querySelector("[data-in]").value;view(v,"친구");});}

/* ───────── 바깥 고리 ───────── */
/* 키 나눠 쓰기(emote-wheel.js와 같은 약속): 다른 모듈이 KeyOwners.u를 가져가면 U는 손 뗀다 */
const KO=window.KeyOwners=window.KeyOwners||{};if(!KO.u)KO.u="dorm";
const typing=e=>{const t=e.target;return t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable);};
addEventListener("keydown",e=>{if(ov||typing(e)||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;if((e.key==="u"||e.key==="U")&&(window.KeyOwners||{}).u==="dorm"){const c=$("card");if(c&&!c.hidden)return;open();e.preventDefault();}});
function boot(){const X=window.RPGX,G=window.__g;if(!X||!G||!G.P){setTimeout(boot,500);return;}
  // 기숙사 건물 카드(들어가면 뜨는 창)에 '내 방' 버튼을 붙인다. E 키는 건물 들어가기 그대로 둔다
  const b0=X.bcard;X.bcard=(b,...a)=>{const r=b0?b0(b,...a):undefined;try{if(b&&b.k==="dorm"&&G.act)G.act(S.gift===dayKey()?"🏠 내 방 꾸미기":"🏠 내 방 (택배 선물 도착)",()=>open());}catch(e){console.warn("DormRoom bcard",e);}return r;};
  setInterval(()=>{if(S.orders.length&&S.orders.some(o=>o.at<=Date.now())&&nearDorm())deliver();},20000);
  try{window.FunHub&&FunHub.add("dorm",{label:"🏠 내 방 (U)",sub:"기숙사 방 꾸미기, 사감 점검, 방 코드로 구경",fn:()=>open(),badge:()=>score().g+" "+score().s+"점"});}catch(_){}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("dorm",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S0(),o);save();}}});}catch(_){}}
boot();
window.DormRoom={open,close,give,has,score:()=>score(),code:()=>code(),view,parse,get S(){return S;},CAT,inspect,_draw:draw};
})();
