/* 현장 모드 (field.js + field.html): 실제 관악캠퍼스에서 휴대폰 GPS로 하는 별도 시작 모드.
   - 3D 본체를 싣지 않는다. field-map.json(가벼운 지도 + 명소 41곳, tools/build_field.js가 만든다)과 2D 캔버스 한 장.
   - 실제로 명소 반경 안에 들어가면 저절로 '현장 도장'이 찍힌다(진동 + 카드). 폰을 주머니에 넣고 걷다가 진동이 오면 꺼내면 된다.
   - 실제로 밟은 60m 칸이 '발자국'으로 지도에 남는다.
   - 위치 좌표는 서버로 보내지 않는다. 이 브라우저(localStorage "gwanak-field-v1")에 결과만 남고, 본체는 field-link.js로 그 결과를 읽어 칭호를 준다.
   - 보상은 칭호·기록뿐이다(레벨·능력치 없음). 캠퍼스에 못 오는 사람이 불리하지 않고, 위치를 속여도 얻을 게 없다.
   - 안전: 정확도 50m보다 나쁘면 인증하지 않는다, 시속 15km보다 빠르면(셔틀·차) 인증하지 않는다, 캠퍼스 밖 산자락 명소는 밤(19~06시)에 쉰다.
   - ?sim=1 또는 '연습으로 둘러보기': 지도를 눌러 걸어 보는 연습. 기록에 남지 않는다.
   2단계(2026-11-29): 공개된 위치 기반 게임들의 동작 방식을 참고했다(코드는 비공개라 공식 안내·도움말·커뮤니티 조사로 알려진 방식만. 이름·그림·문구는 쓰지 않는다).
   - 넉넉한 상호작용 반경: 포켓몬GO가 40m를 80m로 넓혀 굳힌 것처럼, 반경을 35m → 50m로(캠퍼스는 명소가 촘촘해 80m는 과하다).
   - 거리 재기: 매 GPS 값을 더하지 않고, 기준점에서 충분히 벗어났을 때만 직선 거리를 더한다(가만히 서 있을 때 GPS가 떠도는 만큼 거리가 불어나는 것을 막는다). 속도 상한을 넘는 구간은 버린다.
   - 꽃길: 걸은 자리(12m마다)에 꽃이 심긴다. 꽃은 120m 안의 가장 가까운 명소 하나를 키우고, 30송이가 모이면 그 명소의 '큰 꽃'이 핀다.
   - 오늘의 씨앗: 날짜로 정해지는 자리 12곳(칸마다 하나, 누구에게나 같은 자리). 주우면 300m를 걷는 동안 자라 '현장 빛알'로 핀다. 한 번에 3개까지 기른다.
   - 하루 돌아보기: 그날 걸은 길·꽃·도장을 한 장으로. 한 줄 일기, 엽서 그림으로 저장·공유.
   외부 API(테스트용): window.Field = {ready, S, me, M, feed(fix), toXZ, toLL, start, startSim, pick, state} */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const Q=new URLSearchParams(location.search);
const KEY="gwanak-field-v1",CELL=60,ACC_OK=50,SPEED_MAX=4.2/* m/s ≈ 시속 15km */,NEAR=70;
const STEP=12/* 꽃 한 송이 간격 m */,SEED_R=30,SEED_NEED=300,SEED_SLOTS=3,SEEDS_DAY=12,BIG_R=120,BIG_NEED=30,LOG_KEEP=14;
const CATC={"역사·문화":"#e9776b","공부":"#7f9cff","자연":"#5ec2b0","학식":"#f0b33a","생활":"#c9b6a0","숨은 명소":"#b48cff"};
const CATI={"역사·문화":"🏛","공부":"📚","자연":"🌿","학식":"🍚","생활":"🎒","숨은 명소":"✨"};
const TITLES=[[1,"현장 답사 첫걸음"],[5,"발로 뛰는 관악인"],[15,"관악 실답사가"],[30,"걸어서 관악 한 바퀴"],[0,"진짜로 다 가 본 사람"]];// 0 = 전부
const TITLES2=[["lights",5,"씨앗 지기"],["lights",30,"관악의 정원사"],["bloom",5,"큰 꽃 지킴이"],["bloom",20,"관악에 꽃을 피운 사람"],["flowers",1000,"꽃길만 걷는 사람"]];
const FCOL=["#ff9db5","#ffe08a","#fff6e6","#b8a4ff"];
const hashS=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const ARROWS=["↑","↗","→","↘","↓","↙","←","↖"],DIRS=["북","북동","동","남동","남","남서","서","북서"];

/* ── 저장 ── */
const S0=()=>({v:1,stamps:{},cells:{},m:0,days:[],titles:[],set:{wake:true,vib:true,snd:true},started:false,
  flowers:0,lights:0,grow:[]/* 자라는 씨앗: 남은 m */,picked:{date:"",ids:[]},big:{}/* 명소별 심은 꽃 */,bloomed:{},log:{}/* 날짜별 {m,p:[x,z,…],st:[id],sd,bl,memo} */});
let S=S0(),sim=false;
function load(){try{const j=JSON.parse(localStorage.getItem(KEY)||"null");if(j&&j.v===1)S=Object.assign(S0(),j,{set:Object.assign(S0().set,j.set||{})});}catch(_){}}
let saveT=0;
function save(now){if(sim)return;const go=()=>{saveT=0;try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};if(now){clearTimeout(saveT);go();}else if(!saveT)saveT=setTimeout(go,10000);}
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
function dayLog(){const d=today();if(!S.log[d]){S.log[d]={m:0,p:[],st:[],sd:0,bl:0,memo:""};const ks=Object.keys(S.log).sort();while(ks.length>LOG_KEEP)delete S.log[ks.shift()];}return S.log[d];}
const nowHour=()=>(Field._hour!=null?Field._hour:new Date().getHours());
const isNight=()=>{const h=nowHour();return h>=19||h<6;};

/* ── 지도 데이터 ── */
let M=null,SPOTS=[],cellTotal=0;const roadPts={};
const pip=(x,z,p)=>{let s=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))s=!s;}return s;};
const bbOf=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const q of p){if(q[0]<a)a=q[0];if(q[1]<b)b=q[1];if(q[0]>c)c=q[0];if(q[1]>d)d=q[1];}return [a,b,c,d];};
const toXZ=(lat,lon)=>[(lon-M.origin[0])*M.k[0],-(lat-M.origin[1])*M.k[1]];
const toLL=(x,z)=>[M.origin[1]-z/M.k[1],M.origin[0]+x/M.k[0]];
const inCampus=(x,z)=>pip(x,z,M.campus);
function distCampus(x,z){if(inCampus(x,z))return 0;let m=1e12;const p=M.campus;for(let i=0,j=p.length-1;i<p.length;j=i++){const ax=p[j][0],az=p[j][1],bx=p[i][0],bz=p[i][1],dx=bx-ax,dz=bz-az;const L=dx*dx+dz*dz;let t=L?((x-ax)*dx+(z-az)*dz)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-ax-t*dx,z-az-t*dz);if(d<m)m=d;}return m;}
const cellKey=(x,z)=>Math.floor(x/CELL)+","+Math.floor(z/CELL);
function prep(){for(const k of ["b","r","a"])for(const o of M[k])o.bb=bbOf(o.p);
  SPOTS=M.spots;const cb=bbOf(M.campus);M.cbb=cb;
  for(const r of M.r)for(const q of r.p){if(!inCampus(q[0],q[1])||M.b.some(b=>q[0]>b.bb[0]&&q[0]<b.bb[2]&&q[1]>b.bb[1]&&q[1]<b.bb[3]&&pip(q[0],q[1],b.p)))continue;const k=cellKey(q[0],q[1]);(roadPts[k]||(roadPts[k]=[])).push(q);}
  for(let x=Math.floor(cb[0]/CELL);x<=Math.floor(cb[2]/CELL);x++)for(let z=Math.floor(cb[1]/CELL);z<=Math.floor(cb[3]/CELL);z++)if(inCampus((x+.5)*CELL,(z+.5)*CELL))cellTotal++;}

/* 오늘의 씨앗: 날짜와 칸으로 정해지는 자리. 서버 없이도 누구에게나 같은 곳에 난다(칸마다 하나) */
let seedCache={d:"",L:[]};
function seedsToday(){const d=today();if(seedCache.d===d)return seedCache.L;
  const ks=Object.keys(roadPts).map(k=>[hashS(d+"|"+k),k]).sort((a,b)=>a[0]-b[0]).slice(0,SEEDS_DAY);
  seedCache={d,L:ks.map(([h,k])=>{const pts=roadPts[k],q=pts[h%pts.length];return {id:k,x:q[0],z:q[1]};})};return seedCache.L;}
const seedLeft=()=>{if(S.picked.date!==today())S.picked={date:today(),ids:[]};return seedsToday().filter(q=>!S.picked.ids.includes(q.id));};

/* ── 상태 ── */
let me=null,tracking=false,watchId=null,follow=true,target=null,filter="todo",firstFix=true;
const V={cx:0,cz:300,s:0.3};// 화면 가운데가 보는 곳(m), 1m가 몇 CSS px인지
const said={near:{},night:{},full:0};
const nGot=()=>Object.keys(S.stamps).length;
const dist=s=>me?Math.hypot(me.x-s.c[0],me.z-s.c[1]):Infinity;
const inSpot=s=>me&&(dist(s)<=s.r||(s.poly&&pip(me.x,me.z,s.poly)));
const fmtD=d=>d===Infinity?"":d<950?Math.round(d/10)*10+"m":(d/1000).toFixed(1)+"km";
const walkMin=d=>Math.max(1,Math.ceil(d/72));// 분속 72m, 오르막은 감안하지 않는다
const bearing=s=>{const a=Math.atan2(s.c[0]-me.x,-(s.c[1]-me.z));return ((Math.round(a/(Math.PI/4))%8)+8)%8;};
const vib=p=>{if(S.set.vib&&navigator.vibrate){try{navigator.vibrate(p);}catch(_){}}};
/* 소리 알림: iPhone Safari처럼 진동이 안 되는 기기를 위해. 「위치 켜고 시작」을 누를 때 소리를 연다 */
let AC=null;function unlockAudio(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume();}catch(_){}}
function beep(f,n){if(!S.set.snd||!AC||sim)return;try{for(let i=0;i<n;i++){const o=AC.createOscillator(),v=AC.createGain(),t=AC.currentTime+i*0.16;o.type="sine";o.frequency.value=f*(1+i*0.12);v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(0.25,t+0.02);v.gain.exponentialRampToValueAtTime(0.0001,t+0.14);o.connect(v).connect(AC.destination);o.start(t);o.stop(t+0.15);}}catch(_){}}

/* ── 그리기 ── */
const cv=$("map"),g=cv.getContext("2d");let DPR=1,W=0,H=0,raf=0;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);redraw();}
const redraw=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});};
const sx=x=>W/2+(x-V.cx)*V.s,sy=z=>H/2+(z-V.cz)*V.s;
function path(p,close){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);if(close)g.closePath();}
function draw(){if(!M)return;const s=V.s*DPR;g.setTransform(1,0,0,1,0,0);g.fillStyle="#16212b";g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(s,0,0,s,cv.width/2-V.cx*s,cv.height/2-V.cz*s);
  const hw=W/2/V.s,hh=H/2/V.s,x0=V.cx-hw,x1=V.cx+hw,z0=V.cz-hh,z1=V.cz+hh;const vis=o=>!(o.bb[2]<x0||o.bb[0]>x1||o.bb[3]<z0||o.bb[1]>z1);
  const px=n=>n/V.s;// 화면 px → m
  path(M.campus,true);g.fillStyle="#1e2c38";g.fill();
  const AC={w:"#2a5a78",g:"#24453a",p:"#2c5544",f:"#1b3530"};for(const a of M.a){if(!vis(a))continue;path(a.p,true);g.fillStyle=AC[a.t];g.fill();}
  // 밟은 칸(발자국)
  g.fillStyle="#f0b33a24";for(const k in S.cells){const i=k.indexOf(","),cx=+k.slice(0,i)*CELL,cz=+k.slice(i+1)*CELL;if(cx+CELL<x0||cx>x1||cz+CELL<z0||cz>z1)continue;g.fillRect(cx+1,cz+1,CELL-2,CELL-2);}
  g.lineCap="round";g.lineJoin="round";
  g.strokeStyle="#33434f";g.lineWidth=Math.max(2.2,px(1));for(const r of M.r){if(r.t||!vis(r))continue;path(r.p);g.stroke();}
  g.strokeStyle="#4a5d70";g.lineWidth=Math.max(7,px(1.6));for(const r of M.r){if(!r.t||!vis(r))continue;path(r.p);g.stroke();}
  path(M.campus,true);g.strokeStyle="#f0b33a66";g.lineWidth=px(1.5);g.setLineDash([px(6),px(5)]);g.stroke();g.setLineDash([]);
  g.fillStyle="#415366";g.strokeStyle="#5b7086";g.lineWidth=px(1);for(const b of M.b){if(!vis(b))continue;path(b.p,true);g.fill();if(V.s>0.6)g.stroke();}
  // 꽃길: 걸은 자리에 심긴 꽃. 오늘 것은 또렷하게, 지난 날은 흐리게
  if(V.s>=0.3){const td=today(),fr=Math.max(2.4,px(2.6));for(const d in S.log){const P=S.log[d].p,now=d===td;g.globalAlpha=now?1:0.4;for(let i=0;i<P.length;i+=2){const fx=P[i],fz=P[i+1];if(fx<x0||fx>x1||fz<z0||fz>z1)continue;g.beginPath();g.arc(fx,fz,fr,0,7);g.fillStyle=FCOL[(i>>1)%FCOL.length];g.fill();}}g.globalAlpha=1;}
  // 목적지 반경과 안내선
  const T=target&&SPOTS.find(q=>q.id===target);
  if(T){g.beginPath();g.arc(T.c[0],T.c[1],T.r,0,7);g.fillStyle="#e9776b22";g.fill();g.strokeStyle="#e9776b";g.lineWidth=px(1.5);g.stroke();
    if(me){g.beginPath();g.moveTo(me.x,me.z);g.lineTo(T.c[0],T.c[1]);g.setLineDash([px(8),px(7)]);g.strokeStyle="#e9776bcc";g.lineWidth=px(2.5);g.stroke();g.setLineDash([]);}}
  if(me){g.beginPath();g.arc(me.x,me.z,Math.max(me.acc,px(10)),0,7);g.fillStyle=me.acc>ACC_OK?"#f0b33a22":"#5ec2b022";g.fill();}
  // 여기부터 화면 좌표: 글자와 표식 크기가 확대와 무관하다
  g.setTransform(DPR,0,0,DPR,0,0);g.textAlign="center";g.textBaseline="middle";
  if(tracking)for(const q of seedLeft()){const X=sx(q.x),Y=sy(q.z);if(X<-20||X>W+20||Y<-20||Y>H+20)continue;g.beginPath();g.arc(X,Y,V.s<0.5?4:9,0,7);g.fillStyle="#fff3b0";g.fill();g.lineWidth=2;g.strokeStyle="#f0b33a";g.stroke();if(V.s>=0.5){g.font="12px system-ui,sans-serif";g.fillText("🌱",X,Y+1);}}
  if(V.s>=1.1){g.font="600 11px system-ui,sans-serif";g.fillStyle="#d7e0e8";for(const b of M.b){if(!b.d||!vis(b))continue;g.fillText(b.d,sx(b.c[0]),sy(b.c[1]));}}
  for(const q of SPOTS){const X=sx(q.c[0]),Y=sy(q.c[1]);if(X<-30||X>W+30||Y<-30||Y>H+30)continue;const got=!!S.stamps[q.id],isT=q.id===target,small=V.s<0.5&&!isT,R=isT?16:small?6:13;
    if(!small){const bl=S.bloomed[q.id],bn=S.big[q.id]||0;
      if(bl){for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.arc(X+Math.cos(a)*(R+4),Y+Math.sin(a)*(R+4),6,0,7);g.fillStyle=FCOL[i%2];g.fill();}}
      else if(bn>0){g.beginPath();g.arc(X,Y,R+5,-Math.PI/2,-Math.PI/2+2*Math.PI*Math.min(1,bn/BIG_NEED));g.lineWidth=3;g.strokeStyle="#ff9db5";g.stroke();}}
    g.beginPath();g.arc(X,Y,R,0,7);g.fillStyle=got?"#f0b33a":"#1b2733";g.fill();g.lineWidth=isT?3.5:2.5;g.strokeStyle=isT?"#e9776b":got?"#fff3d1":(CATC[q.cat]||"#888");g.stroke();
    if(!small){g.font=(got?"700 15px":"14px")+" system-ui,sans-serif";g.fillStyle=got?"#16212b":"#f3ecd9";g.fillText(got?"✓":(CATI[q.cat]||"•"),X,Y+1);}
    if(V.s>=0.75||isT||(got&&!small)){g.font="600 12px system-ui,sans-serif";const w=g.measureText(q.n).width+10;g.fillStyle="#16212bd9";g.fillRect(X-w/2,Y+R+3,w,17);g.fillStyle=got?"#f0b33a":"#f3ecd9";g.fillText(q.n,X,Y+R+12);}}
  if(me){const X=sx(me.x),Y=sy(me.z);
    if(me.head!=null){const a=me.head*Math.PI/180;g.beginPath();g.moveTo(X,Y);g.arc(X,Y,30,a-Math.PI/2-0.45,a-Math.PI/2+0.45);g.closePath();g.fillStyle="#5ec2b066";g.fill();}
    g.beginPath();g.arc(X,Y,9,0,7);g.fillStyle="#5ec2b0";g.fill();g.lineWidth=3;g.strokeStyle="#fff";g.stroke();}}

/* ── 지도 손짓: 끌기·두 손가락 확대·휠, 살짝 누르면 명소 고르기(연습 모드에선 그 자리로 걷기) ── */
const ptr=new Map();let gest=null;
const zoomAt=(X,Y,f)=>{const wx=V.cx+(X-W/2)/V.s,wz=V.cz+(Y-H/2)/V.s;V.s=Math.max(0.12,Math.min(6,V.s*f));V.cx=wx-(X-W/2)/V.s;V.cz=wz-(Y-H/2)/V.s;};
function setFollow(v){follow=v;$("meBtn").classList.toggle("on",v);if(v&&me){V.cx=me.x;V.cz=me.z;if(V.s<1)V.s=1.6;redraw();}}
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===1)gest={x:e.clientX,y:e.clientY,t:Date.now(),moved:false};
  else if(ptr.size===2){const a=[...ptr.values()];gest={pinch:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),moved:true};}});
cv.addEventListener("pointermove",e=>{if(!ptr.has(e.pointerId))return;const p=ptr.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);if(!gest)return;
  if(ptr.size===1){if(!gest.moved&&Math.hypot(e.clientX-gest.x,e.clientY-gest.y)<8)return;gest.moved=true;if(follow)setFollow(false);V.cx-=dx/V.s;V.cz-=dy/V.s;redraw();}
  else if(ptr.size===2){const a=[...ptr.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(gest.pinch>0){zoomAt((a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,d/gest.pinch);if(follow&&me){V.cx=me.x;V.cz=me.z;}}gest.pinch=d;redraw();}});
const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(gest&&!gest.moved&&ptr.size===0&&Date.now()-gest.t<450)tap(e.clientX,e.clientY);if(ptr.size===0)gest=null;};
cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",e=>{ptr.delete(e.pointerId);if(!ptr.size)gest=null;});
cv.addEventListener("wheel",e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.2:1/1.2);if(follow&&me){V.cx=me.x;V.cz=me.z;}redraw();},{passive:false});
function tap(X,Y){let best=null,bd=28;for(const q of SPOTS){const d=Math.hypot(sx(q.c[0])-X,sy(q.c[1])-Y);if(d<bd){bd=d;best=q;}}
  if(best)return openSpot(best.id);
  if(sim){const x=V.cx+(X-W/2)/V.s,z=V.cz+(Y-H/2)/V.s;simWalk(x,z);}}
/* 연습 모드: 누른 자리까지 걷는 속도로 간 것처럼 12m씩 나눠 넣는다 */
let simT=0;function simWalk(x,z){if(!me)return;const d=Math.hypot(x-me.x,z-me.z),n=Math.min(200,Math.max(1,Math.ceil(d/STEP))),x0=me.x,z0=me.z;simT=Math.max(simT,me.t);
  for(let i=1;i<=n;i++){const ll=toLL(x0+(x-x0)*i/n,z0+(z-z0)*i/n);simT+=d/n/1.3*1000;onFix({lat:ll[0],lon:ll[1],acc:6,speed:1.3,t:simT});}}

/* ── 위치 ── */
function onFix(f){if(!M)return;const p=toXZ(f.lat,f.lon),t=f.t||Date.now(),acc=f.acc==null?30:f.acc;let sp=f.speed,head=f.head;
  const d=me?Math.hypot(p[0]-me.x,p[1]-me.z):0;
  if(sp==null||isNaN(sp)){const dt=me?(t-me.t)/1000:0;sp=(me&&dt>0.5&&d>Math.max(acc,me.acc))?d/dt:0;}// 오차 범위 안의 흔들림은 움직임으로 치지 않는다
  if(head==null||isNaN(head)||sp<0.6)head=(me&&d>6)?(Math.atan2(p[0]-me.x,-(p[1]-me.z))*180/Math.PI+360)%360:(me?me.head:null);
  const good=acc<=ACC_OK&&sp<=SPEED_MAX;
  me={x:p[0],z:p[1],acc,speed:sp,head,t,in:inCampus(p[0],p[1]),good};tracking=true;
  if(!S.started){S.started=true;save(true);}
  const day=today();if(me.in&&!S.days.includes(day)){S.days.push(day);save();}
  if(good&&me.in){const k=cellKey(me.x,me.z);if(!S.cells[k]){S.cells[k]=1;save();}}
  walk(acc<=ACC_OK,t);
  if(firstFix){firstFix=false;if(me.in||distCampus(me.x,me.z)<600){V.s=Math.max(V.s,1.6);V.cx=me.x;V.cz=me.z;}else setFollow(false);}
  else if(follow){V.cx=me.x;V.cz=me.z;}
  check();ui();redraw();}
/* 거리 재기: 기준점에서 max(12m, 오차의 0.8배)보다 멀어졌을 때만 직선 거리를 더하고 기준점을 옮긴다.
   그 구간의 평균 속도가 상한을 넘으면(차·셔틀, 또는 GPS가 튄 것) 더하지 않고 기준점만 옮긴다. */
let anchor=null;
function walk(accOK,t){if(!accOK)return;if(!anchor){anchor={x:me.x,z:me.z,t};return;}
  const d=Math.hypot(me.x-anchor.x,me.z-anchor.z);if(d<Math.max(STEP,me.acc*0.8))return;
  const dt=Math.max(0.001,(t-anchor.t)/1000),ok=d/dt<=SPEED_MAX&&d<400&&dt<=90/* 화면이 꺼져 있던 긴 공백은 확인할 수 없어 더하지 않는다 */;anchor={x:me.x,z:me.z,t};if(!ok)return;
  const L=dayLog();S.m+=d;L.m+=d;
  // 꽃 심기: 12m마다 한 송이(캠퍼스 안에서만 지도에 남긴다)
  const n=Math.max(1,Math.round(d/STEP));
  if(me.in&&L.p.length<4000){const sx0=lastPlant.ok?lastPlant.x:me.x,sz0=lastPlant.ok?lastPlant.z:me.z;const k=Math.hypot(me.x-sx0,me.z-sz0)<400?n:1;
    for(let i=1;i<=k;i++){const fx=Math.round(sx0+(me.x-sx0)*i/k),fz=Math.round(sz0+(me.z-sz0)*i/k);L.p.push(fx,fz);S.flowers++;plantNear(fx,fz);}}
  lastPlant={x:me.x,z:me.z,ok:me.in};
  // 자라는 씨앗
  if(S.grow.length){let done=0;S.grow=S.grow.map(v=>v-d).filter(v=>{if(v<=0){done++;return false;}return true;});
    if(done){S.lights+=done;L.bl+=done;vib([60,50,60]);beep(880,2);toast("✨ 씨앗이 현장 빛알로 피었어요 · 모두 "+S.lights+"개");}}
  moreTitles();save();}
let lastPlant={x:0,z:0,ok:false};
/* 꽃 한 송이는 가장 가까운(아직 안 핀) 명소 하나의 큰 꽃만 키운다 */
function plantNear(fx,fz){let q=null,bd=BIG_R;for(const c of SPOTS){if(S.bloomed[c.id])continue;const d=Math.hypot(fx-c.c[0],fz-c.c[1]);if(d<=bd){bd=d;q=c;}}
  if(q){const n=S.big[q.id]=(S.big[q.id]||0)+1;
  if(n>=BIG_NEED){S.bloomed[q.id]=today();delete S.big[q.id];vib([60,50,120]);beep(660,2);toast("🌼 "+q.n+"의 큰 꽃이 피었어요 · "+Object.keys(S.bloomed).length+"/"+SPOTS.length);}}}
function moreTitles(){const v={lights:S.lights,bloom:Object.keys(S.bloomed).length,flowers:S.flowers};for(const [k,need,t] of TITLES2)if(v[k]>=need&&!S.titles.includes(t)){S.titles.push(t);toast("🎖 칭호 「"+t+"」 — 3D 게임에 들어가면 받아요");}}
function check(){if(!me)return;
  if(me.good&&me.in)for(const q of seedLeft()){if(Math.hypot(me.x-q.x,me.z-q.z)>SEED_R)continue;
    if(S.grow.length>=SEED_SLOTS){if(!said.full){said.full=1;toast("🌱 씨앗 자리가 가득해요("+SEED_SLOTS+"개). 걸어서 피운 뒤 다시 와요.");}continue;}
    S.picked.ids.push(q.id);S.grow.push(SEED_NEED);dayLog().sd++;said.full=0;vib(50);beep(520,1);save(true);toast("🌱 씨앗을 주웠어요 · "+SEED_NEED+"m 걸으면 피어요");}
  for(const q of SPOTS){if(S.stamps[q.id])continue;const d=dist(q);
    if(inSpot(q)){if(!me.good)continue;
      if(q.wild&&isNight()){if(!said.night[q.id]){said.night[q.id]=1;toast("🌙 "+q.n+"은(는) 산자락이라 밤에는 쉬어요. 낮에 다시 와요.");}continue;}
      stamp(q);return;}
    if(me.good&&d<=q.r+NEAR&&!said.near[q.id]){said.near[q.id]=1;vib(40);beep(600,1);toast("📍 "+q.n+" 근처예요 · "+fmtD(Math.max(0,d-q.r)));}}}
let fresh=[];
function stamp(q){const d=new Date();S.stamps[q.id]={date:today(),hm:String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"),acc:Math.round(me.acc)};
  const n=nGot();const won=[];for(const [need,t] of TITLES)if(n>=(need||SPOTS.length)&&!S.titles.includes(t)){S.titles.push(t);won.push(t);}
  if(target===q.id)target=null;dayLog().st.push(q.id);save(true);vib([90,70,180]);beep(740,3);
  if($("veil").hidden||!$("card").querySelector(".seal"))fresh=[];const also=fresh.slice();fresh.push(q.n);
  card(`<div class="seal"><span>현장<small>${E(S.stamps[q.id].date.slice(5).replace("-","."))}</small>인증</span></div>
    <h2>${E(q.n)}</h2><p class="note">${E(q.cat)}${q.dong?" · "+E(q.dong)+"동":""} · 현장 도장 ${n}/${SPOTS.length}${sim?" · 연습(기록에 남지 않아요)":""}</p>
    <p>${E(q.d)}</p>${also.length?`<p class="note">방금 함께 찍힌 곳: ${also.map(E).join(", ")} (이야기는 목록의 '찍은 도장'에서)</p>`:""}${won.map(t=>`<p>🎖 칭호 <b>「${E(t)}」</b> — 3D 게임에 들어가면 받아요.</p>`).join("")}
    <div class="acts"><button type="button" class="pri" data-x="close">${n<SPOTS.length?"다음 명소로":"닫기"}</button></div>`);}

function startGPS(){unlockAudio();if(sim){sim=false;load();me=null;anchor=null;lastPlant={x:0,z:0,ok:false};firstFix=true;}
  if(!("geolocation" in navigator)||!window.isSecureContext)return card(`<h2>이 브라우저에서는 위치를 쓸 수 없어요</h2><p>휴대폰의 Chrome이나 Safari에서 <b>https</b> 주소로 열어 주세요. 지도는 연습으로 둘러볼 수 있어요.</p><div class="acts"><button type="button" class="pri" data-x="sim">연습으로 둘러보기</button></div>`);
  closeCard();tracking=true;status("weak","위치 찾는 중…");setFollow(true);
  if(watchId!=null)navigator.geolocation.clearWatch(watchId);
  watchId=navigator.geolocation.watchPosition(p=>{const c=p.coords;onFix({lat:c.latitude,lon:c.longitude,acc:c.accuracy,speed:c.speed,head:c.heading,t:p.timestamp});},
    e=>{if(e.code===1){tracking=false;status("bad","위치 권한 꺼짐");card(`<h2>위치 권한이 꺼져 있어요</h2><p>주소창의 자물쇠(또는 '가' 버튼) → 위치 → 허용으로 바꾼 뒤 다시 눌러 주세요. iPhone은 설정 → 개인정보 보호 → 위치 서비스에서 브라우저가 켜져 있어야 해요.</p><div class="acts"><button type="button" class="pri" data-x="gps">다시 시도</button><button type="button" data-x="sim">연습으로 둘러보기</button></div>`);}
      else status("bad","위치를 못 잡았어요 · 하늘이 보이는 곳으로");},
    {enableHighAccuracy:true,maximumAge:5000,timeout:30000});
  wake();ui();
  {const ds=Object.keys(S.log).sort(),last=ds[ds.length-1];if(last&&last!==today()&&S.seenLog!==last)setTimeout(()=>toast("📖 지난 걸음이 정리돼 있어요. 오른쪽 📖을 눌러 보세요."),1500);}}
function startSim(){if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null;}sim=true;tracking=true;S=S0();me=null;anchor=null;lastPlant={x:0,z:0,ok:false};firstFix=true;closeCard();
  const ll=toLL(M.gate[0],M.gate[1]+120);/* 정문에서 조금 떨어진 곳에서 출발 */onFix({lat:ll[0],lon:ll[1],acc:6,speed:0,t:Date.now()});toast("연습 모드: 지도를 누르면 그 자리로 걸어가요. 기록에 남지 않아요.");}

/* 화면 켜 두기: 걷는 동안 화면이 꺼지면 위치도 멈춘다 */
let wl=null;
async function wake(){if(!S.set.wake||!navigator.wakeLock||sim||!tracking)return;try{wl=await navigator.wakeLock.request("screen");}catch(_){}}
document.addEventListener("visibilitychange",()=>{if(document.hidden)save(true);else wake();});
window.addEventListener("pagehide",()=>save(true));

/* ── 화면 글자 ── */
function status(cls,txt){const el=$("status");el.className="chip "+cls+(sim?" sim":"");$("statusT").textContent=txt;}
function nextSpot(){if(target){const t=SPOTS.find(q=>q.id===target);if(t&&!S.stamps[t.id])return t;target=null;}
  let best=null,bd=Infinity;const night=isNight();for(const q of SPOTS){if(S.stamps[q.id]||(q.wild&&night))continue;const d=dist(q);if(d<bd||!best){bd=d;best=q;}}return best;}
function ui(){const n=nGot(),tot=SPOTS.length;
  if(!tracking)status("","위치 꺼짐");
  else if(sim)status("ok","연습 모드");
  else if(!me)status("weak","위치 찾는 중…");
  else if(me.acc>ACC_OK)status("weak","신호 약함 ±"+Math.round(me.acc)+"m · 하늘이 보이는 곳으로");
  else if(me.speed>SPEED_MAX)status("weak","이동 중 · 내려서 걸으면 인증돼요");
  else if(!me.in){const d=distCampus(me.x,me.z);status(d<300?"ok":"","관악캠퍼스까지 "+fmtD(d));}
  else status("ok","캠퍼스 안 · ±"+Math.round(me.acc)+"m");
  const q=nextSpot();
  if(!q){$("nArrow").textContent="🎉";$("nName").textContent="현장 도장을 전부 찍었어요";$("nSub").textContent="걸은 거리 "+fmtD(S.m)+" · "+S.days.length+"일";}
  else if(!me){$("nArrow").textContent="📍";$("nName").textContent=tracking?"위치 찾는 중…":"현장 모드";$("nSub").textContent="위치를 켜면 가장 가까운 명소를 알려 드려요";}
  else{const d=dist(q),b=bearing(q);$("nArrow").textContent=d<=q.r?"●":ARROWS[b];$("nName").textContent=q.n;
    $("nSub").textContent=d<=q.r?"도착! 신호가 잡히면 곧 도장이 찍혀요":(q.id===target?"안내 중 · ":"가까운 곳 · ")+DIRS[b]+"쪽 "+fmtD(Math.max(10,d-q.r))+(d<3000?" · 걸어서 "+walkMin(d-q.r)+"분":"");}
  $("pTxt").textContent="현장 도장 "+n+"/"+tot;$("pBar").style.width=(tot?100*n/tot:0)+"%";
  $("pCell").textContent="🌸"+S.flowers+" · ✨"+S.lights+(S.grow.length?" · 🌱"+S.grow.map(v=>Math.ceil(v/10)*10+"m").join(" "):"");
  if(document.body.classList.contains("open"))rows();}
function rows(){const night=isNight();let L=SPOTS.filter(q=>filter==="all"||(filter==="got")===!!S.stamps[q.id]);
  L=L.map(q=>({q,d:dist(q)})).sort((a,b)=>a.d-b.d||a.q.n.localeCompare(b.q.n,"ko"));
  $("rows").innerHTML=L.length?L.map(({q,d})=>{const st=S.stamps[q.id];
    return `<button type="button" class="row${st?" got":""}${q.id===target?" tg":""}" data-id="${E(q.id)}" style="--c:${CATC[q.cat]||"#888"}"><span class="dot">${st?"✓":(CATI[q.cat]||"•")}</span>
      <span class="nm"><b>${E(q.n)}</b><small>${E(q.cat)}${"★".repeat(q.rare)}${st?" · "+E(st.date):q.wild&&night?" · 밤에는 쉬어요":q.out?" · 캠퍼스 밖":""}</small></span>
      <span class="ds">${me?ARROWS[bearing(q)]+" "+fmtD(d):""}</span></button>`;}).join(""):`<p class="note" style="padding:14px 10px;color:var(--muted)">${filter==="got"?"아직 찍은 도장이 없어요. 가까운 명소부터 걸어가 보세요.":"전부 다녀왔어요!"}</p>`;
  $("rows").querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>openSpot(b.dataset.id));}
function openSpot(id){const q=SPOTS.find(s=>s.id===id);if(!q)return;const st=S.stamps[id],d=dist(q);
  card(`<h2>${st?"✓ ":""}${E(q.n)}</h2><p class="note">${E(q.cat)} ${"★".repeat(q.rare)}${q.dong?" · "+E(q.dong)+"동":""}${me?" · "+fmtD(d):""}${st?" · "+E(st.date)+" "+E(st.hm)+" 현장 인증":""}</p>
    ${st?`<p>${E(q.d)}</p>`:`<p>반경 ${q.r}m 안에 들어가면 저절로 도장이 찍혀요. 건물 안까지 들어갈 필요는 없어요. 이야기는 도착하면 열립니다.</p>${q.wild?`<p class="note">산자락이라 밤(19~06시)에는 인증을 쉬어요. 등산로에서는 화면보다 발밑을 봐 주세요.</p>`:""}`}
    <div class="acts">${st?"":`<button type="button" class="pri" data-x="go" data-id="${E(id)}">여기로 안내</button>`}<button type="button" data-x="show" data-id="${E(id)}">지도에서 보기</button><button type="button" data-x="close">닫기</button></div>`);}
function showOn(q,withMe){setFollow(false);if(withMe&&me&&dist(q)<4000){V.cx=(me.x+q.c[0])/2;V.cz=(me.z+q.c[1])/2;const need=Math.max(Math.abs(me.x-q.c[0]),Math.abs(me.z-q.c[1]))+120;V.s=Math.max(0.12,Math.min(2.2,Math.min(W,H-260)/2/need*0.9));}else{V.cx=q.c[0];V.cz=q.c[1];V.s=Math.max(V.s,1.4);}redraw();}
function fitAll(){setFollow(false);const b=M.cbb;V.s=Math.max(0.12,Math.min(W/(b[2]-b[0]),(H-200)/(b[3]-b[1]))*0.92);V.cx=(b[0]+b[2])/2;V.cz=(b[1]+b[3])/2+50/V.s;redraw();}/* 아래 서랍만큼 위로 올려 맞춘다 */

/* ── 창 ── */
function card(html){$("card").innerHTML=html;$("veil").hidden=false;setOpen(false);const f=$("card").querySelector(".pri")||$("card").querySelector("button");f&&f.focus({preventScroll:true});}
function closeCard(){$("veil").hidden=true;}
let wipeArm=0;
$("veil").addEventListener("click",e=>{if(e.target===$("veil")&&tracking)return closeCard();const b=e.target.closest("[data-x]");if(!b)return;const x=b.dataset.x,q=SPOTS.find(s=>s.id===b.dataset.id);
  if(x==="close")closeCard();else if(x==="gps")startGPS();else if(x==="sim")startSim();
  else if(x==="go"){target=q.id;closeCard();showOn(q,true);ui();toast("안내 시작: "+q.n+" · 도착하면 진동");}
  else if(x==="show"){closeCard();showOn(q,false);}
  else if(x==="day"){if(b.dataset.d)lookback(b.dataset.d);}
  else if(x==="post")postcard(lbDay);
  else if(x==="wipe"){if(Date.now()-wipeArm<4000){S=S0();target=null;save(true);closeCard();ui();redraw();toast("현장 기록을 지웠어요.");}else{wipeArm=Date.now();b.textContent="한 번 더 누르면 지워져요";}}});
$("veil").addEventListener("input",e=>{if(e.target.id!=="lbMemo")return;const L=S.log[lbDay]||(lbDay===today()?dayLog():null);if(L){L.memo=e.target.value.slice(0,40);save();}});
$("veil").addEventListener("change",e=>{const k=e.target.dataset.set;if(!k)return;S.set[k]=e.target.checked;save(true);if(k==="wake"){if(S.set.wake)wake();else if(wl){try{wl.release();}catch(_){}wl=null;}}});
function intro(){card(`<h1>현장 모드</h1><p>진짜 관악캠퍼스를 걸으며 하는 모드예요. 명소 ${SPOTS.length}곳 근처에 가면 <b>저절로 현장 도장</b>이 찍히고, 걸은 자리는 지도에 발자국으로 남아요.</p>
    <ul><li>폰은 주머니에 넣고 걸으세요. 도착하면 진동과 소리로 알려요.</li><li>걸은 자리에 꽃이 심기고, 길에서 주운 🌱 씨앗은 300m 걸으면 빛알로 피어요.</li><li>건물 안까지 들어갈 필요 없이 근처면 됩니다.</li><li>차도·계단에서는 화면 대신 앞을 봐 주세요.</li></ul>
    <p class="note">위치는 이 휴대폰 안에서만 쓰고 서버로 보내지 않아요. 보상은 칭호와 기록뿐이라, 캠퍼스에 못 와도 3D 게임에서 불리하지 않아요.</p>
    <div class="acts"><button type="button" class="pri" data-x="gps">📍 위치 켜고 시작</button><button type="button" data-x="sim">연습으로 둘러보기</button><a href="index.html">3D 게임으로</a></div>`);}
function settings(){card(`<h2>설정</h2>
    <label class="sw">화면 켜 두기<input type="checkbox" data-set="wake"${S.set.wake?" checked":""}></label>
    <label class="sw">진동 알림<input type="checkbox" data-set="vib"${S.set.vib?" checked":""}></label>
    <label class="sw">소리 알림<input type="checkbox" data-set="snd"${S.set.snd?" checked":""}></label>
    <p class="note">현장 도장 ${nGot()}/${SPOTS.length} · 큰 꽃 ${Object.keys(S.bloomed).length}/${SPOTS.length} · 현장 빛알 ${S.lights} · 꽃 ${S.flowers}송이 · 발자국 ${Object.keys(S.cells).length}/${cellTotal}칸 · 걸은 거리 ${fmtD(S.m)||"0m"} · ${S.days.length}일${S.titles.length?" · 칭호 "+S.titles.map(t=>"「"+E(t)+"」").join(" "):""}</p>
    <p class="note">브라우저 메뉴의 '홈 화면에 추가'를 누르면 앱처럼 바로 열 수 있어요. 화면을 끄면 위치가 멈추니, 걷는 동안은 켜 두기를 권해요.</p>
    <div class="acts">${tracking&&!sim?"":`<button type="button" class="pri" data-x="gps">📍 위치 켜고 시작</button>`}${sim?"":`<button type="button" data-x="sim">연습으로 둘러보기</button>`}<button type="button" data-x="wipe">현장 기록 지우기</button><button type="button" data-x="close">닫기</button></div>`);}
/* ── 하루 돌아보기: 그날 걸은 길과 꽃, 도장을 한 장으로. 한 줄 일기와 엽서 ── */
let lbDay="";
const WD=["일","월","화","수","목","금","토"];
const dayName=d=>{const a=d.split("-").map(Number),w=new Date(a[0],a[1]-1,a[2]).getDay();return a[0]+"."+String(a[1]).padStart(2,"0")+"."+String(a[2]).padStart(2,"0")+" ("+WD[w]+")";};
function miniMap(c,d){const L=S.log[d]||{p:[],st:[]},q=c.getContext("2d"),w=c.width,h=c.height,b=M.cbb.slice();
  for(let i=0;i<L.p.length;i+=2){b[0]=Math.min(b[0],L.p[i]);b[2]=Math.max(b[2],L.p[i]);b[1]=Math.min(b[1],L.p[i+1]);b[3]=Math.max(b[3],L.p[i+1]);}
  const k=Math.min(w/(b[2]-b[0]),h/(b[3]-b[1]))*0.92,ox=w/2-(b[0]+b[2])/2*k,oz=h/2-(b[1]+b[3])/2*k;
  q.setTransform(1,0,0,1,0,0);q.fillStyle="#16212b";q.fillRect(0,0,w,h);q.setTransform(k,0,0,k,ox,oz);
  const poly=(p,f)=>{q.beginPath();q.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)q.lineTo(p[i][0],p[i][1]);q.closePath();q.fillStyle=f;q.fill();};
  poly(M.campus,"#22323f");const AC={w:"#2a5a78",g:"#284c3f",p:"#2c5544",f:"#1e3a34"};for(const a of M.a)poly(a.p,AC[a.t]);for(const bd of M.b)poly(bd.p,"#3d4f61");
  const fr=Math.max(5,3/k);for(let i=0;i<L.p.length;i+=2){q.beginPath();q.arc(L.p[i],L.p[i+1],fr,0,7);q.fillStyle=FCOL[(i>>1)%FCOL.length];q.fill();}
  for(const id of L.st){const sp=SPOTS.find(x=>x.id===id);if(!sp)continue;q.beginPath();q.arc(sp.c[0],sp.c[1],9/k,0,7);q.fillStyle="#f0b33a";q.fill();q.lineWidth=2.5/k;q.strokeStyle="#fff3d1";q.stroke();}
  q.setTransform(1,0,0,1,0,0);}
const logLine=L=>`${fmtD(L.m)||"0m"} 걷고 · 꽃 ${L.p.length/2}송이 · 도장 ${L.st.length} · 씨앗 ${L.sd} · 빛알 ${L.bl}`;
function lookback(d){const days=Object.keys(S.log).sort();d=d&&S.log[d]?d:(S.log[today()]?today():days[days.length-1]||today());lbDay=d;S.seenLog=days[days.length-1]||"";
  const L=S.log[d]||{m:0,p:[],st:[],sd:0,bl:0,memo:""},i=days.indexOf(d),names=L.st.map(id=>(SPOTS.find(x=>x.id===id)||{}).n).filter(Boolean);
  card(`<h2>${d===today()?"오늘 돌아보기":"돌아보기"}</h2><p class="note">${E(dayName(d))}${sim?" · 연습":""}</p>
    <canvas id="lbMap" width="720" height="480" style="width:100%;border-radius:12px;display:block" aria-label="그날 걸은 길"></canvas>
    <p>${L.m>0||L.st.length?E(logLine(L)):"아직 걸은 기록이 없어요. 캠퍼스를 걸으면 꽃길이 여기에 그려져요."}</p>
    ${names.length?`<p class="note">찍은 도장: ${names.map(E).join(", ")}</p>`:""}
    <input type="text" id="lbMemo" maxlength="40" placeholder="오늘 한 줄 (이 휴대폰에만 남아요)" value="${E(L.memo||"")}" aria-label="한 줄 일기">
    <div class="acts"><button type="button" class="pri" data-x="post">엽서로 저장·공유</button>
      <div style="display:flex;gap:8px"><button type="button" data-x="day" data-d="${i>0?days[i-1]:""}" style="flex:1"${i>0?"":" disabled"}>‹ 전날</button><button type="button" data-x="day" data-d="${i>=0&&i<days.length-1?days[i+1]:""}" style="flex:1"${i>=0&&i<days.length-1?"":" disabled"}>다음 날 ›</button></div>
      <button type="button" data-x="close">닫기</button></div>`);
  miniMap($("lbMap"),d);}
/* 엽서: 1080×1350 그림 한 장. 공유할 수 있으면 공유 창, 아니면 내려받기 */
function postcard(d){d=d||lbDay||today();const L=S.log[d]||{m:0,p:[],st:[],sd:0,bl:0,memo:""};const c=document.createElement("canvas");c.width=1080;c.height=1350;const q=c.getContext("2d");
  q.fillStyle="#16212b";q.fillRect(0,0,1080,1350);q.textBaseline="alphabetic";
  q.fillStyle="#f0b33a";q.font='84px "Do Hyeon",system-ui,sans-serif';q.fillText("관악 현장 일지",60,130);
  q.fillStyle="#a7b3bd";q.font='34px "IBM Plex Sans KR",system-ui,sans-serif';q.fillText(dayName(d),62,186);
  const m=document.createElement("canvas");m.width=960;m.height=800;miniMap(m,d);q.drawImage(m,60,226);q.strokeStyle="#3a4b5c";q.lineWidth=3;q.strokeRect(60,226,960,800);
  q.fillStyle="#f3ecd9";q.font='600 40px "IBM Plex Sans KR",system-ui,sans-serif';q.fillText(logLine(L),60,1102,960);
  const names=L.st.map(id=>(SPOTS.find(x=>x.id===id)||{}).n).filter(Boolean);if(names.length){q.fillStyle="#f0b33a";q.font='32px "IBM Plex Sans KR",system-ui,sans-serif';q.fillText("📍 "+names.join(" · "),60,1160,960);}
  if(L.memo){q.fillStyle="#f3ecd9";q.font='44px "Do Hyeon",system-ui,sans-serif';q.fillText("“"+L.memo+"”",60,1236,960);}
  q.fillStyle="#a7b3bd";q.font='24px system-ui,sans-serif';q.fillText("관악 RPG 현장 모드 · 지도 © OpenStreetMap 기여자",60,1306);
  return new Promise(res=>c.toBlob(async bl=>{if(!bl)return res(0);const name="gwanak-"+d+".png";
    try{const f=new File([bl],name,{type:"image/png"});if(!navigator.webdriver&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:"관악 현장 일지 "+d});return res(bl.size);}}catch(e){if(e&&e.name==="AbortError")return res(bl.size);}
    const a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download=name;document.body.appendChild(a);if(!navigator.webdriver)a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);toast("엽서를 저장했어요: "+name);res(bl.size);},"image/png"));}
let toastT=0;function toast(t){const el=$("toast");el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true;},4200);}
function setOpen(v){document.body.classList.toggle("open",v);$("grip").setAttribute("aria-expanded",v?"true":"false");if(v)rows();}
$("grip").onclick=()=>setOpen(!document.body.classList.contains("open"));
document.querySelectorAll(".tabs [data-f]").forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll(".tabs [data-f]").forEach(x=>x.classList.toggle("on",x===b));rows();});
$("meBtn").onclick=()=>{if(!tracking)return intro();if(!me)return toast("아직 위치를 찾는 중이에요.");setFollow(true);};
$("northBtn").onclick=fitAll;$("setBtn").onclick=settings;$("logBtn").onclick=()=>lookback();
window.addEventListener("resize",resize);

/* ── 시작 ── */
const Field=window.Field={get S(){return S;},get me(){return me;},get M(){return M;},get sim(){return sim;},get target(){return target;},feed:onFix,toXZ,toLL,start:startGPS,startSim,pick:openSpot,_hour:null,
  seedsToday,lookback,postcard,simWalk,
  state:()=>({n:nGot(),m:S.m,flowers:S.flowers,lights:S.lights,grow:S.grow.slice(),bloomed:Object.keys(S.bloomed).length,cells:Object.keys(S.cells).length,cellTotal,status:$("statusT").textContent,next:$("nName").textContent,sub:$("nSub").textContent,card:$("veil").hidden?null:$("card").textContent,tracking,sim})};
load();
Field.ready=fetch("field-map.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(async j=>{M=j;prep();resize();fitAll();ui();
  if(Q.get("sim")==="1")return startSim();
  // 전에 허락해 둔 사람은 안내 없이 바로 시작
  let granted=false;try{if(S.started&&navigator.permissions){const p=await navigator.permissions.query({name:"geolocation"});granted=p.state==="granted";}}catch(_){}
  if(granted&&!navigator.webdriver)startGPS();else intro();
}).catch(e=>{card(`<h2>지도를 불러오지 못했어요</h2><p>연결을 확인하고 새로 고쳐 주세요.</p><p class="note">${E(e.message||e)}</p><div class="acts"><a href="field.html" class="pri">새로 고침</a></div>`);});
})();
