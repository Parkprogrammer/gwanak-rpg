/* 자연과학대학, 약학대학 구역 건물 (zone-natsci.js), 2026-11-29 구역 건물 에셋 작업
   나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진(참고만, 텍스처로 쓰지 않음)을 보고 일반 상자로 지어지던 동을 절차 모델로 다시 짓는다.
   맡은 동: 18, 19(첨단융합학부, 가장 공들임), 22, 23, 24, 25, 25-1, 26, 27, 28, 56(자연대), 20, 21, 29, 141, 142, 143(약대).
   - 외벽: 캔버스 아틀라스 1장(6 x 6 칸, 한 칸 = 3.6m 한 칸 x 한 층). 붉은 벽돌 펀칭 창, 흰 띠 창, 짙은 갈색 벽돌 + 흰 콘크리트 격자,
     회색 벽돌 격자, 주황 벽돌 띠창, 구리색 금속 패널, 짙은 금속 + 유리 띠, 갈색 세로 핀, 흰 석재 세로 틈창, 베이지 타일,
     유리 커튼월 여러 가지, 흰 콘크리트, 화강석 기단, 태양광, 동 번호 사인. 모두 절차 생성(내려받는 파일 0).
   - 재질 1개(MeshStandard, 거칠기와 금속 맵, Render.envMap 반사) → 건물마다 그리기 호출 1(b.mesh 하나에 외벽, 처마, 난간, 계단탑, 캐노피, 사인 모두).
     예전 일반 상자(벽 + 지붕 그룹 2~6)보다 줄어든다. 일반 시야(700m, 휴대폰 450m) 안에서 숨기는 부품 없음.
   - 밤 창: 발광 마스크(칸 종류별 창 위치)를 uv1 채널에 따로 깔고 window.NightLights.patch(cells [36,1]) 로 칸마다 켜고 끈다.
   - 충돌, 길찾기 외곽(b.p), 문(b.door), 건물 카드, 실내 진입, 이름표는 그대로. b.fl, b.top, b.H, 이름표 높이만 모델에 맞춘다.
   - 지형: Roads.groundHeight(없으면 G.hAt). 1층 바닥 = 외곽선에서 가장 낮은 지면 + 0.12m, 비탈 위쪽 벽은 땅속 부분을 그리지 않는다.
   - ?natsci=0 이면 아무것도 안 한다(buildings.js 가 일반 상자로 짓는다). ?natsci=18,19 처럼 동 목록을 주면 그 동만.
   API: window.ZoneNatsci = { ready, off, owns(dong), stats, list } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const DONGS=["18","19","22","23","24","25","25-1","26","27","28","56","20","21","29","141","142","143","46","65","66","69","139","139-1","45","47","48","48-1","61"];
const q=QS.get("natsci");
const ONLY=q&&q!=="0"&&q!=="1"?new Set(q.split(",")):null;
const API=window.ZoneNatsci={ready:false,off:q==="0",stats:{},list:DONGS.filter(d=>!ONLY||ONLY.has(d))};
API.owns=d=>!API.off&&API.list.includes(String(d));
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=18;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};

/* ───────── 아틀라스 칸 ───────── */
const NC=7,NT=49,BAYM=3.6,FHM=3.6;
const TL={RB:0,RBW:1,RBX:2,DG:3,BR:4,BRX:5,GR:6,GRX:7,WBAND:8,RB2:9,RB2X:10,CU:11,CUX:12,DM:13,FINB:14,SLIT:15,GLASS:16,TILE:17,TILEX:18,
  OB:19,OBX:20,WHITE:21,ROOF:22,STONE:23,GLC:24,FINW:25,STONEW:26,DARK:27,SOLAR:28,SIGN0:29,RED:34,BEIGE:35,DOME:36,SIGN5:37,CPW:38,CPX:39,TERRA:40,TERRAX:41,BRG:42,CONC:43,CONCW:44,STUC:45,STUCX:46,SIGN6:47};
const SIGNT=[29,30,31,32,33,37,47];
// 칸 안 창 위치(m, 왼쪽 아래 기준 [x0,y0,x1,y1]). 낮 그림과 밤 발광 마스크가 같은 값을 쓴다
const FULL=[[0.05,0.05,3.55,3.55]];
const WINR={
  [TL.RB]:[[0.95,1.0,2.65,2.6]],[TL.RBW]:[[0.45,1.0,3.15,2.55]],[TL.DG]:FULL,[TL.BR]:[[0.5,1.1,3.1,2.9]],[TL.GR]:[[0.5,1.1,3.1,2.9]],
  [TL.WBAND]:[[0.0,1.0,3.6,2.7]],[TL.RB2]:[[0.3,1.05,3.3,2.55]],[TL.CU]:[[0.35,1.0,1.7,2.7],[1.9,1.0,3.25,2.7]],[TL.DM]:[[0,1.15,3.6,2.85]],
  [TL.FINB]:[[0,0.45,3.6,3.5]],[TL.SLIT]:[[0.55,0.5,1.05,3.3],[2.15,0.5,2.65,3.3]],[TL.GLASS]:FULL,[TL.TILE]:[[0.6,1.0,3.0,2.65]],
  [TL.OB]:[[0.5,0.95,3.1,2.65]],[TL.GLC]:FULL,[TL.FINW]:[[0,0.4,3.6,3.5]],[TL.STONEW]:[[0.35,0.7,3.25,3.05]],[TL.CPW]:[[1.0,1.2,2.6,2.5]],[TL.TERRA]:[[0,1.1,3.6,2.4]],[TL.BRG]:[[0,1.0,3.6,2.8]],[TL.CONCW]:[[0.6,1.0,3.0,2.5]],[TL.STUC]:[[1.1,1.0,2.5,2.6]]};
const SIGNS=["18","19","20","21","22","23","24","25","25-1","26","27","28","29","56","141","142","143","46","65","66","69","139","139-1","45","47","48","48-1","61"];
function tileUV(t,fu,fv){const col=t%NC,row=(t/NC)|0;return [(col+0.008+clamp(fu,0,1)*0.984)/NC,1-(row+1)/NC+(0.008+clamp(fv,0,1)*0.984)/NC];}
function signUV(name,fu,fv){const i=Math.max(0,SIGNS.indexOf(name)),t=SIGNT[i>>2],sc=i&3;return tileUV(t,((sc&1)+fu)/2,((sc>>1)+fv)/2);}

/* ───────── 텍스처 ───────── */
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function texOf(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
function atlas(S){
  const [c,g]=cv(S,S),RS=S/4,[cr,gr]=cv(RS,RS);gr.fillStyle="rgb(0,236,0)";gr.fillRect(0,0,RS,RS);
  const TW=S/NC,mx=TW/BAYM;
  let X0=0,Y0=0;// 현재 칸의 왼쪽 위(px)
  const PX=x=>X0+x*mx,PY=y=>Y0+TW-y*mx;// 미터 → 칸 안 px(y 는 아래에서 위로)
  const rect=(x0,y0,x1,y1,col)=>{g.fillStyle=col;g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,(y1-y0)*mx);};
  const rm=(x0,y0,x1,y1,rough,metal)=>{const k=RS/S;gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect(PX(x0)*k,PY(y1)*k,(x1-x0)*mx*k+0.5,(y1-y0)*mx*k+0.5);};
  const grain=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:245;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(X0+rnd()*TW,Y0+rnd()*TW,1+rnd()*1.6,1+rnd()*1.6);}};
  const at=(t,fn)=>{X0=(t%NC)*TW;Y0=((t/NC)|0)*TW;sd=1000+t*37;g.save();g.beginPath();g.rect(X0,Y0,TW,TW);g.clip();fn();g.restore();};
  // 벽돌: 줄눈 색, 벽돌 색 목록(rgb), 높이 범위
  const bricks=(y0,y1,mort,cols,cw,ch)=>{rect(0,y0,BAYM,y1,mort);cw=cw||0.23;ch=ch||0.075;
    for(let r=0,y=y0;y<y1;r++,y+=ch){for(let x=-(r%2)*cw/2;x<BAYM;x+=cw){const k=0.88+rnd()*0.24,cc=cols[(rnd()*cols.length)|0];
        g.fillStyle=`rgb(${cc[0]*k|0},${cc[1]*k|0},${cc[2]*k|0})`;const xa=Math.max(x,0),xb=Math.min(x+cw-0.012,BAYM),yb=Math.min(y+ch-0.012,y1);if(xb>xa&&yb>y)g.fillRect(PX(xa),PY(yb),(xb-xa)*mx,(yb-y)*mx);}}};
  // 창: 들인 그늘, 유리 그라데이션, 블라인드, 창살
  const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#d8d8d2",depth=o.depth==null?0.1:o.depth;
    rect(x0-0.05,y0-0.08,x1+0.05,y0,o.sill||"#d9d6cf");
    rect(x0,y0,x1,y1,"#3a3a38");
    const gx0=x0+depth,gy1=y1-depth*1.3;const gd=g.createLinearGradient(0,PY(gy1),0,PY(y0));
    gd.addColorStop(0,o.g0||"#8fa3ad");gd.addColorStop(0.5,o.g1||"#4c5f69");gd.addColorStop(1,o.g2||"#26323a");g.fillStyle=gd;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx);
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${228+rnd()*20|0},${222+rnd()*20|0},${206+rnd()*20|0},0.78)`;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx*(0.15+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(PX(gx0+(x1-gx0)*0.1),PY(gy1),(x1-gx0)*mx*0.14,(gy1-y0)*mx*0.6);
    rm(gx0,y0,x1,gy1,34,120);
    const nm=o.mull==null?Math.max(1,Math.round((x1-x0)/1.0)):o.mull;g.fillStyle=fr;
    for(let k=0;k<=nm;k++){const x=x0+(x1-x0)*k/nm;g.fillRect(PX(x)-1.2,PY(y1),2.4,(y1-y0)*mx);}
    g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,2.2);g.fillRect(PX(x0),PY(y0)-2.2,(x1-x0)*mx,2.2);
    if(o.transom)g.fillRect(PX(x0),PY(y0+(y1-y0)*o.transom)-1,(x1-x0)*mx,2);
    g.fillStyle="rgba(0,0,0,0.42)";g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,depth*1.3*mx);g.fillRect(PX(x0),PY(y1),depth*mx,(y1-y0)*mx);};
  const curtain=(y0,y1,gc,mc,pitch,tr)=>{const gd=g.createLinearGradient(PX(0),PY(y1),PX(BAYM),PY(y0));gd.addColorStop(0,gc[0]);gd.addColorStop(0.55,gc[1]);gd.addColorStop(1,gc[2]);
    g.fillStyle=gd;g.fillRect(PX(0),PY(y1),TW,(y1-y0)*mx);for(let k=0;k<3;k++){g.fillStyle="rgba(235,245,250,0.12)";g.fillRect(PX(rnd()*BAYM),PY(y1),4+rnd()*8,(y1-y0)*mx);}
    for(let k=0;k<5;k++){g.fillStyle=`rgba(${220+rnd()*30|0},${215+rnd()*30|0},${190+rnd()*40|0},${0.06+rnd()*0.1})`;g.fillRect(PX(rnd()*BAYM),PY(y0+0.4+rnd()*(y1-y0-0.8)),6+rnd()*14,4+rnd()*10);}
    rm(0,y0,BAYM,y1,26,120);g.fillStyle=mc;
    for(let x=0;x<=BAYM+0.01;x+=pitch)g.fillRect(PX(x)-1.5,PY(y1),3,(y1-y0)*mx);for(const t of tr)g.fillRect(PX(0),PY(t)-1.5,TW,3);};
  const plain=(col,n,a)=>{rect(0,0,BAYM,BAYM,col);grain(n||600,a||0.05);};
  const slab=(y0,y1,col)=>{rect(0,y0,BAYM,y1,col);g.fillStyle="rgba(0,0,0,0.22)";g.fillRect(PX(0),PY(y0),TW,2);};
  const REDB=[[176,84,60],[166,74,52],[188,96,68],[150,66,48],[182,90,66]];
  const BROWN=[[96,64,50],[84,56,44],[106,72,56],[74,50,40],[100,70,58]];
  const GREYB=[[120,120,122],[108,108,112],[132,130,130],[98,98,102]];
  const ORB=[[190,96,62],[200,110,72],[178,86,56],[206,120,82]];
  const ORB2=[[206,122,82],[214,134,92],[196,112,74],[222,146,104]];
  // 0 붉은 벽돌 + 펀칭 창(18, 19 윗층)
  at(TL.RB,()=>{bricks(0,BAYM,"#b8a596",REDB);grain(300,0.05);rect(0.95,2.6,2.65,2.75,"#9c5442");win(0.95,1.0,2.65,2.6,{frame:"#cfd0cc",mull:2,transom:0.72});});
  // 1 붉은 벽돌 + 흰 패널 띠 창(18, 19 아래층)
  at(TL.RBW,()=>{bricks(0,BAYM,"#b8a596",REDB);rect(0,0.1,BAYM,1.0,"#e9e7e1");rect(0,2.55,BAYM,2.75,"#e9e7e1");rm(0,0.1,BAYM,1.0,200,0);
    g.fillStyle="rgba(0,0,0,0.15)";g.fillRect(PX(0),PY(0.1),TW,2);win(0.45,1.0,3.15,2.55,{frame:"#d8d8d2",mull:3,transom:0.7,depth:0.07});});
  at(TL.RBX,()=>{bricks(0,BAYM,"#b8a596",REDB);grain(300,0.05);});
  // 3 짙은 유리 커튼월(계단탑)
  at(TL.DG,()=>{curtain(0,BAYM,["#6d7880","#39434a","#22292e"],"#7c858a",1.2,[0.02,1.0,3.58]);});
  // 4, 5 짙은 갈색 벽돌 + 흰 콘크리트 격자(22~27)
  const gridBay=(cols,mort,w)=>{bricks(0,BAYM,mort,cols,0.21,0.068);grain(260,0.05);
    slab(0,0.38,"#e6e4de");rm(0,0,BAYM,0.38,210,0);
    if(w){rect(0,0.38,0.22,BAYM,"#e8e6e0");rect(BAYM-0.22,0.38,BAYM,BAYM,"#e8e6e0");rm(0,0,0.22,BAYM,210,0);rm(BAYM-0.22,0,BAYM,BAYM,210,0);
      g.fillStyle="rgba(0,0,0,0.18)";g.fillRect(PX(0.22),PY(BAYM),2,TW);g.fillRect(PX(BAYM-0.22)-2,PY(BAYM),2,TW);
      win(0.5,1.1,3.1,2.9,{frame:"#e2e2dc",mull:2,transom:0.74,sill:"#e6e4de"});}};
  at(TL.BR,()=>gridBay(BROWN,"#8a7a6c",true));at(TL.BRX,()=>gridBay(BROWN,"#8a7a6c",false));
  at(TL.GR,()=>gridBay(GREYB,"#a4a2a0",true));at(TL.GRX,()=>gridBay(GREYB,"#a4a2a0",false));
  // 8 흰 콘크리트 + 가로 띠창
  at(TL.WBAND,()=>{plain("#e6e4df",500,0.05);rm(0,0,BAYM,BAYM,215,0);win(0.0,1.0,3.6,2.7,{frame:"#c9cbc8",mull:3,transom:0.75,depth:0.06});});
  // 9, 10 주황 벽돌 + 흰 테 띠창(25-1)
  at(TL.RB2,()=>{bricks(0,BAYM,"#c9b3a0",ORB);grain(260,0.05);rect(0.2,0.92,3.4,1.05,"#ecebe6");rect(0.2,2.55,3.4,2.68,"#ecebe6");win(0.3,1.05,3.3,2.55,{frame:"#efefea",mull:3,depth:0.06});});
  at(TL.RB2X,()=>{bricks(0,BAYM,"#c9b3a0",ORB);grain(260,0.05);});
  // 11, 12 구리색 금속 패널(56)
  const copper=()=>{for(let r=0;r<3;r++)for(let k=0;k<3;k++){const v=0.9+rnd()*0.18;rect(k*1.2,r*1.2,k*1.2+1.2,r*1.2+1.2,`rgb(${168*v|0},${110*v|0},${74*v|0})`);}
    g.fillStyle="rgba(60,36,24,0.55)";for(let k=0;k<=3;k++){g.fillRect(PX(k*1.2)-1,PY(BAYM),2,TW);g.fillRect(PX(0),PY(k*1.2)-1,TW,2);}grain(400,0.05);rm(0,0,BAYM,BAYM,120,140);};
  at(TL.CU,()=>{copper();win(0.35,1.0,1.7,2.7,{frame:"#3b3a38",mull:1,depth:0.08,sill:"#5a4434"});win(1.9,1.0,3.25,2.7,{frame:"#3b3a38",mull:1,depth:0.08,sill:"#5a4434"});});
  at(TL.CUX,copper);
  // 13 짙은 금속 + 유리 띠(26 왼쪽 덩어리)
  at(TL.DM,()=>{plain("#4b4f54",400,0.05);rm(0,0,BAYM,BAYM,110,160);g.fillStyle="rgba(0,0,0,0.3)";for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1.5,TW);
    curtainBand(1.15,2.85);});
  function curtainBand(y0,y1){const gd=g.createLinearGradient(0,PY(y1),0,PY(y0));gd.addColorStop(0,"#9fb4bc");gd.addColorStop(0.5,"#557079");gd.addColorStop(1,"#2d3e45");g.fillStyle=gd;
    g.fillRect(PX(0),PY(y1),TW,(y1-y0)*mx);rm(0,y0,BAYM,y1,28,120);g.fillStyle="#8a9095";for(let x=0;x<=BAYM;x+=0.9)g.fillRect(PX(x)-1,PY(y1),2,(y1-y0)*mx);}
  // 14 갈색 세로 핀 + 유리(20 약학관3)
  at(TL.FINB,()=>{curtain(0.45,3.5,["#8aa0a8","#4a5e66","#2a363c"],"#55504a",1.2,[3.48]);slab(0,0.45,"#7c5040");rect(0,3.5,BAYM,BAYM,"#7c5040");
    for(let x=0.15;x<BAYM;x+=0.6){rect(x,0.45,x+0.16,3.5,"#8e5a44");g.fillStyle="rgba(0,0,0,0.3)";g.fillRect(PX(x+0.16),PY(3.5),2,3.05*mx);}});
  // 15 흰 석재 + 세로 틈창(26 흰 탑, 28)
  at(TL.SLIT,()=>{for(let r=0;r<4;r++)for(let k=0;k<2;k++){const v=0.93+rnd()*0.07;rect(k*1.8,r*0.9,k*1.8+1.8,r*0.9+0.9,`rgb(${226*v|0},${224*v|0},${218*v|0})`);}
    g.fillStyle="rgba(90,90,90,0.35)";for(let r=0;r<=4;r++)g.fillRect(PX(0),PY(r*0.9),TW,1.2);g.fillRect(PX(1.8),PY(BAYM),1.2,TW);grain(300,0.04);rm(0,0,BAYM,BAYM,200,0);
    win(0.55,0.5,1.05,3.3,{frame:"#56595c",mull:1,depth:0.12,blind:false});win(2.15,0.5,2.65,3.3,{frame:"#56595c",mull:1,depth:0.12,blind:false});});
  // 16 맑은 유리 상가층
  at(TL.GLASS,()=>{curtain(0,BAYM,["#b4c8cc","#6f8c92","#3c5258"],"#cfd3d4",1.2,[0.08,2.6,3.55]);});
  // 17, 18 베이지 타일(29, 141)
  const tiles=()=>{rect(0,0,BAYM,BAYM,"#cdb89a");for(let r=0;r<18;r++)for(let k=0;k<9;k++){const v=0.92+rnd()*0.1;rect(k*0.4+0.01,r*0.2+0.01,k*0.4+0.39,r*0.2+0.19,`rgb(${222*v|0},${204*v|0},${176*v|0})`);}rm(0,0,BAYM,BAYM,170,0);};
  at(TL.TILE,()=>{tiles();win(0.6,1.0,3.0,2.65,{frame:"#5d5a55",mull:2,sill:"#bfae94"});});
  at(TL.TILEX,tiles);
  // 19, 20 주황 벽돌 + 회색 테 창(142)
  at(TL.OB,()=>{bricks(0,BAYM,"#d8c3ae",ORB2);grain(260,0.04);rect(0.4,2.65,3.2,2.8,"#c7c8c6");win(0.5,0.95,3.1,2.65,{frame:"#8d9194",mull:2,transom:0.7,sill:"#c7c8c6"});});
  at(TL.OBX,()=>{bricks(0,BAYM,"#d8c3ae",ORB2);grain(260,0.04);});
  at(TL.WHITE,()=>{plain("#ebe9e4",700,0.05);rm(0,0,BAYM,BAYM,215,0);});
  at(TL.ROOF,()=>{plain("#9a9b97",900,0.06);rm(0,0,BAYM,BAYM,240,0);});
  at(TL.STONE,()=>{for(let r=0;r<6;r++)for(let k=0;k<3;k++){const v=0.88+rnd()*0.14;rect(k*1.2+(r%2)*0.6-0.6,r*0.6,k*1.2+(r%2)*0.6+0.6,r*0.6+0.6,`rgb(${150*v|0},${148*v|0},${144*v|0})`);}
    g.fillStyle="rgba(50,50,50,0.4)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1.2);grain(700,0.07);rm(0,0,BAYM,BAYM,180,0);});
  at(TL.GLC,()=>{curtain(0,BAYM,["#c6d8de","#7f9ea8","#476670"],"#e8ecec",1.2,[0.05,1.0,3.55]);});
  at(TL.FINW,()=>{curtain(0.4,3.5,["#aac0c6","#62808a","#35474e"],"#d7dadb",1.2,[]);slab(0,0.4,"#e2e1dc");rect(0,3.5,BAYM,BAYM,"#e2e1dc");
    for(let x=0.3;x<BAYM;x+=0.9){rect(x,0.4,x+0.2,3.5,"#8c9095");g.fillStyle="rgba(0,0,0,0.28)";g.fillRect(PX(x+0.2),PY(3.5),2,3.1*mx);}});
  at(TL.STONEW,()=>{for(let r=0;r<6;r++){const v=0.9+rnd()*0.1;rect(0,r*0.6,BAYM,r*0.6+0.6,`rgb(${160*v|0},${158*v|0},${152*v|0})`);}grain(600,0.06);rm(0,0,BAYM,BAYM,190,0);
    win(0.35,0.7,3.25,3.05,{frame:"#4f5356",mull:3,blind:false});});
  at(TL.DARK,()=>{plain("#4a4d50",300,0.05);rm(0,0,BAYM,BAYM,90,180);});
  at(TL.SOLAR,()=>{rect(0,0,BAYM,BAYM,"#c6c8ca");for(let r=0;r<6;r++)for(let k=0;k<3;k++){const gd=g.createLinearGradient(PX(k*1.2),PY(r*0.6+0.6),PX(k*1.2+1.2),PY(r*0.6));gd.addColorStop(0,"#3a5278");gd.addColorStop(1,"#1d2b44");
      g.fillStyle=gd;g.fillRect(PX(k*1.2+0.04),PY(r*0.6+0.57),1.12*mx,0.53*mx);}rm(0,0,BAYM,BAYM,30,170);});
  // 동 번호 사인: 칸마다 2 x 2(흰 판 짙은 글자)
  for(let t=0;t<SIGNT.length;t++)at(SIGNT[t],()=>{for(let s=0;s<4;s++){const i=t*4+s;if(i>=SIGNS.length)continue;const cx=(s&1)*1.8,cy=(s>>1)*1.8;rect(cx,cy,cx+1.8,cy+1.8,"#f3f2ee");
      g.fillStyle="#30343a";g.textAlign="center";g.textBaseline="middle";const nm=SIGNS[i];g.font=`700 ${(nm.length>2?0.62:0.95)*mx|0}px 'Noto Sans KR',Arial,sans-serif`;g.fillText(nm,PX(cx+0.9),PY(cy+0.88));}rm(0,0,BAYM,BAYM,160,0);});
  at(TL.RED,()=>{plain("#a5503b",400,0.05);});
  // 36 관측 돔: 은색 금속, 가로 이음 띠, 가운데 여닫이 슬릿 두 줄(fu 0.5 근처)
  at(TL.DOME,()=>{const gd=g.createLinearGradient(PX(0),0,PX(BAYM),0);gd.addColorStop(0,"#c9ced3");gd.addColorStop(0.5,"#eef1f3");gd.addColorStop(1,"#c3c8cd");g.fillStyle=gd;g.fillRect(X0,Y0,TW,TW);
    g.fillStyle="rgba(90,96,104,0.35)";for(let k=1;k<24;k++)g.fillRect(PX(k*BAYM/24),Y0,1,TW);for(let r=1;r<6;r++)g.fillRect(X0,PY(r*BAYM/6),TW,1.2);
    rect(BAYM*0.46,0,BAYM*0.475,BAYM,"#7d848c");rect(BAYM*0.525,0,BAYM*0.54,BAYM,"#7d848c");rect(BAYM*0.475,0,BAYM*0.525,BAYM,"#dfe3e6");rm(0,0,BAYM,BAYM,110,70);});
  // 38, 39 밝은 회색 큰 금속 패널(139, 139-1): 1.2 x 0.9m 판, 드문 창
  const cpanel=()=>{for(let r=0;r<4;r++)for(let k=0;k<3;k++){const v=0.93+rnd()*0.08;rect(k*1.2,r*0.9,k*1.2+1.2,r*0.9+0.9,`rgb(${206*v|0},${208*v|0},${210*v|0})`);}
    g.fillStyle="rgba(70,74,80,0.45)";for(let r=0;r<=4;r++)g.fillRect(PX(0),PY(r*0.9),TW,1.2);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1.2,TW);grain(300,0.04);rm(0,0,BAYM,BAYM,170,25);};
  at(TL.CPW,()=>{cpanel();win(1.0,1.2,2.6,2.5,{frame:"#8b9196",mull:1,depth:0.12,g0:"#a7c3cf",g1:"#5f8594",g2:"#36515c"});});
  at(TL.CPX,cpanel);
  // 40, 41 테라코타 판 + 흰 가로 띠(69)
  const terra=()=>{for(let r=0;r<3;r++){const v=0.92+rnd()*0.1;rect(0,r*1.2,BAYM,r*1.2+1.2,`rgb(${196*v|0},${120*v|0},${84*v|0})`);}
    rect(0,0,BAYM,0.3,"#ece6dc");rect(0,2.4,BAYM,2.6,"#ece6dc");g.fillStyle="rgba(80,40,20,0.35)";for(let k=0;k<=6;k++)g.fillRect(PX(k*0.6),PY(BAYM),1,TW);grain(300,0.05);rm(0,0,BAYM,BAYM,170,0);};
  at(TL.TERRA,()=>{terra();win(0,1.1,3.6,2.4,{frame:"#e6e3dc",mull:3,depth:0.06});});
  at(TL.TERRAX,terra);
  // 43, 44 베이지 노출 콘크리트(45동): 거푸집 판 줄, 쇠창살 창
  const conc=()=>{rect(0,0,BAYM,BAYM,"#cbbfa8");for(let r=0;r<6;r++){const v=0.94+rnd()*0.08;rect(0,r*0.6,BAYM,r*0.6+0.6,`rgb(${196*v|0},${178*v|0},${148*v|0})`);}
    g.fillStyle="rgba(90,80,64,0.3)";for(let r=0;r<=6;r++)g.fillRect(PX(0),PY(r*0.6),TW,1);for(let k=0;k<=3;k++)g.fillRect(PX(k*1.2),PY(BAYM),1,TW);
    for(let i=0;i<18;i++){g.fillStyle="rgba(70,64,52,0.12)";g.fillRect(PX(rnd()*BAYM),PY(BAYM),1.5,TW*rnd());}grain(400,0.06);rm(0,0,BAYM,BAYM,220,0);};
  at(TL.CONC,conc);
  at(TL.CONCW,()=>{conc();win(0.6,1.0,3.0,2.5,{frame:"#5a5a56",mull:2,depth:0.14});g.fillStyle="#4b4a46";for(let x=0.75;x<3.0;x+=0.16)g.fillRect(PX(x),PY(2.5),1.6,1.5*mx);});
  // 45, 46 크림 미장벽 + 붉은 창틀(48동)
  const stuc=()=>{plain("#e2d0aa",900,0.05);rm(0,0,BAYM,BAYM,225,0);for(let i=0;i<6;i++){g.fillStyle="rgba(140,120,90,0.08)";g.fillRect(PX(rnd()*BAYM),PY(rnd()*1.2+0.2),20+rnd()*30,6+rnd()*10);}};
  at(TL.STUC,()=>{stuc();rect(1.0,0.9,2.6,2.7,"#8e2f24");win(1.1,1.0,2.5,2.6,{frame:"#9a3326",mull:2,transom:0.7,sill:"#d8ccb4"});});
  at(TL.STUCX,stuc);
  // 42 갈색 벽돌 허리벽 + 짙은 유리 띠(65 교수회관 위층)
  at(TL.BRG,()=>{bricks(0,BAYM,"#9a8676",[[138,84,62],[124,74,56],[150,94,70]]);rect(0,2.8,BAYM,3.0,"#cfc8be");
    win(0,1.0,3.6,2.8,{frame:"#3e4246",mull:3,depth:0.05,g0:"#5d6d74",g1:"#2f3c42",g2:"#1c2428",blind:false});rect(0,1.5,BAYM,1.56,"#9aa0a4");});at(TL.BEIGE,()=>{plain("#d8c6aa",400,0.05);});
  return {map:texOf(c,true),rm:texOf(cr,false)};}
// 밤 발광 마스크: NT 칸 가로 한 줄, 칸 = 한 칸 한 층(uv1 로 반복)
function nightMask(){const CW=24,[c,g]=cv(CW*NT,CW);g.fillStyle="#000";g.fillRect(0,0,CW*NT,CW);const k=CW/BAYM;
  for(const t in WINR){for(const r of WINR[t]){g.fillStyle="#fff";g.fillRect(+t*CW+r[0]*k+0.5,CW-r[3]*k+0.5,(r[2]-r[0])*k-1,(r[3]-r[1])*k-1);}}
  const tx=texOf(c,true,true);tx.channel=1;tx.anisotropy=1;return tx;}

/* ───────── 지오메트리 누적기(위치, 법선, uv, uv1, 색) ───────── */
function Acc(){return {p:[],n:[],u:[],w:[],c:[]};}
let NID=0;
function vtx(A,v){A.p.push(v[0],v[1],v[2]);A.n.push(v[3],v[4],v[5]);A.u.push(v[6],v[7]);A.w.push(v[8],v[9]);A.c.push(v[10],v[11],v[12]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function toGeo(A){const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(A.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(A.n,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));g.setAttribute("uv1",new T.Float32BufferAttribute(A.w,2));g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));
  g.computeBoundingSphere();g.computeBoundingBox();return g;}
function pip(x,z,P){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],zi=P[i][1],xj=P[j][0],zj=P[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function area(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;}
function normRaw(a,c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [(c[1]-a[1])/L,-(c[0]-a[0])/L];}
function outN(a,c,P){const n=normRaw(a,c);const m=[(a[0]+c[0])/2+n[0]*0.15,(a[1]+c[1])/2+n[1]*0.15];return pip(m[0],m[1],P)?[-n[0],-n[1]]:n;}
function offsetPoly(P,d){const n=P.length,out=[];for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=outN(a,b,P),n2=outN(b,c,P);
    let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz);if(ml<1e-3){mx=n1[0];mz=n1[1];}else{mx/=ml;mz/=ml;}const k=clamp(1/Math.max(0.35,mx*n1[0]+mz*n1[1]),1,2.5);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}return out;}
// 거의 일직선인 꼭짓점과 아주 짧은 변을 정리(외곽선의 작은 꺾임 때문에 칸이 잘게 쪼개지지 않게)
function clean(P0,tol){let P=P0.map(p=>[p[0],p[1]]);tol=tol||0.04;
  for(let it=0;it<3;it++){const Q=[];for(let i=0;i<P.length;i++){const a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];
      const L1=Math.hypot(b[0]-a[0],b[1]-a[1]),L2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(L2<0.6)continue;
      const cr=Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/((L1*L2)||1);if(cr<tol&&L1>0.01)continue;Q.push(b);}if(Q.length>=3)P=Q;}
  return P;}

/* ───────── 짓기 도구 ───────── */
let G=null,gh=null;
const SH=(n)=>0.84+0.16*Math.abs(n[0])+(n[1]<0?0.02:0);// 면 방향 밝기(구운 그늘)
// 칸 하나: 벽 사각형 pa→pc, 높이 y0~y1, 아틀라스 칸 t, 밤 id
function cell(A,pa,pc,n,yb0,yb1,y0,FH,t,nid,f,tint,shade){const fv=y=>(y-y0)/FH;
  const V=(p,y,fu)=>{const uv=tileUV(t,fu,fv(y));const k=shade*clamp(0.74+0.26*(y-yb0+0.4)/2.5,0.74,1);
    return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],(nid*NT+t+clamp(fu,0.01,0.99))/NT,f+clamp(fv(y),0.002,0.998),tint[0]*k,tint[1]*k,tint[2]*k];};
  quad(A,V(pa,yb0,0),V(pc,yb0,1),V(pc,yb1,1),V(pa,yb1,0));}
/* 벽: 다각형 P 의 변마다 칸 × 층. o = {Y0, FH, f0(e), f1, tile(c), skip(e,md), tint, bay}
   tile 이 받는 c = {f, k, nb, e:{L,n,i,a,c}, md, s(긴 축 좌표), side(긴 축 수직 좌표 부호)} */
function walls(A,P,o,M){let n=0;const FH=o.FH||FHM,bay=o.bay||BAYM,tint=o.tint||[1,1,1];
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.3)continue;const nn=outN(a,c,P);
    const nb=Math.max(1,Math.round(L/bay));const e={a,c,L,n:nn,i};const f0=o.f0?o.f0(e):o.fmin;
    for(let k=0;k<nb;k++){const pa=[a[0]+(c[0]-a[0])*k/nb,a[1]+(c[1]-a[1])*k/nb],pc=[a[0]+(c[0]-a[0])*(k+1)/nb,a[1]+(c[1]-a[1])*(k+1)/nb];
      const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];if(o.skip&&o.skip(e,md))continue;
      const ga=gh(pa[0]+nn[0]*0.7,pa[1]+nn[1]*0.7),gc=gh(pc[0]+nn[0]*0.7,pc[1]+nn[1]*0.7),gmin=Math.min(ga,gc);
      const s=M?(md[0]-M.c[0])*M.ax[0]+(md[1]-M.c[1])*M.ax[1]:0,side=M?Math.sign((md[0]-M.c[0])*M.ay[0]+(md[1]-M.c[1])*M.ay[1]):0;
      const nid=(o.seed*131+i*17+k)%1800;
      for(let f=f0;f<o.f1;f++){const y0=o.Y0+f*FH,y1=y0+FH;const yb=Math.max(y0,gmin-0.6);if(yb>=y1-0.02)continue;
        const t=o.tile({f,k,nb,e,md,s,side,nn});if(t<0)continue;
        cell(A,pa,pc,nn,yb,y1,y0,FH,t,nid,f,tint,SH(nn)*(f<=0?0.93:1));n++;}}}
  return n;}
// 상자(마감 칸 t 하나로 덮음): 아래 중심 q, 바닥 y0, 크기 w(긴 축) × h × d, 회전 ry(라디안, x 축 기준)
function box(A,q,y0,w,h,d,ry,t,tint,lit){const cs=Math.cos(ry),sn=Math.sin(ry);tint=tint||[1,1,1];
  const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d,h],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d,h],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w,h],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w,h],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w,d],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w,d]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];const nid=lit?(NID++%1800):1799;
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const k=n[1]>0?1:n[1]<0?0.62:SH([nw[0],nw[2]]);
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const uv=tileUV(t,UVQ[i][0],UVQ[i][1]);
      return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],(nid*NT+t+0.5)/NT,0.5,tint[0]*k,tint[1]*k,tint[2]*k];});quad(A,L[0],L[1],L[2],L[3]);}}
// 두 점 사이 막대(가로 보, 난간): a, b(월드 xz), 높이 y, 단면 w × h
function bar(A,a,b,y,w,h,t,tint){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)return;box(A,[(a[0]+b[0])/2,(a[1]+b[1])/2],y,L,h,w,Math.atan2(b[1]-a[1],b[0]-a[0]),t,tint);}
// 처마, 파라펫 고리: 다각형 바깥으로 d 내민 띠(y0~y1), 윗면, 밑면, 안쪽 면(옥상 yr 까지)
function ring(A,P,d,y0,y1,yr,t,tint,inset){const Q=offsetPoly(P,d),I=offsetPoly(P,-(inset||0.3));tint=tint||[1,1,1];
  const V=(p,y,n,fu,fv,k)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],n[0],n[1],n[2],uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,tint[0]*k,tint[1]*k,tint[2]*k];};
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length;const no=outN(P[i],P[j],P);const N=[no[0],0,no[1]],NI=[-no[0],0,-no[1]],UP=[0,1,0],DN=[0,-1,0];const sh=SH(no);
    quad(A,V(Q[i],y0,N,0,0,sh),V(Q[j],y0,N,1,0,sh),V(Q[j],y1,N,1,1,sh),V(Q[i],y1,N,0,1,sh));
    quad(A,V(I[i],y1,UP,0,0,1),V(I[j],y1,UP,1,0,1),V(Q[j],y1,UP,1,1,1),V(Q[i],y1,UP,0,1,1));
    if(d>0.02)quad(A,V(P[i],y0,DN,0,0,0.6),V(Q[i],y0,DN,0,1,0.6),V(Q[j],y0,DN,1,1,0.6),V(P[j],y0,DN,1,0,0.6));
    if(yr<y1-0.02)quad(A,V(I[i],yr,NI,0,0,0.8),V(I[j],yr,NI,1,0,0.8),V(I[j],y1,NI,1,1,0.8),V(I[i],y1,NI,0,1,0.8));}}
function roof(A,P,y,t,tint){const ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);tint=tint||[0.95,0.95,0.95];
  for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(t,0.5+0.45*Math.sin(v[0]*0.37),0.5+0.45*Math.sin(v[1]*0.41));return [v[0],y,v[1],0,1,0,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,tint[0],tint[1],tint[2]];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 동 번호 사인: 벽 위 점 c, 바깥 법선 n, 아래 y, 크기 w × h
function sign(A,name,c,n,y,w){const r=[n[1],-n[0]];// 밖에서 볼 때 오른쪽
  const off=0.06;const V=(dx,dy,fu,fv)=>{const uv=signUV(name,fu,fv);return [c[0]+r[0]*dx+n[0]*off,y+dy,c[1]+r[1]*dx+n[1]*off,n[0],0,n[1],uv[0],uv[1],(1799*NT+TL.WHITE+0.5)/NT,0.5,1,1,1];};
  quad(A,V(-w/2,0,0,0),V(w/2,0,1,0),V(w/2,w,1,1),V(-w/2,w,0,1));}
// 긴 축 틀: 가장 긴 변 방향 ax, 수직 ay, 중심 c, 길이 범위
function frame(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={L,a,c};}
  const ax=[(best.c[0]-best.a[0])/best.L,(best.c[1]-best.a[1])/best.L];let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1];}cx/=P.length;cz/=P.length;
  const ay=[-ax[1],ax[0]];let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;for(const p of P){const s=(p[0]-cx)*ax[0]+(p[1]-cz)*ax[1],t=(p[0]-cx)*ay[0]+(p[1]-cz)*ay[1];s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t);}
  const sc=(s0+s1)/2,tc=(t0+t1)/2;const c=[cx+ax[0]*sc+ay[0]*tc,cz+ax[1]*sc+ay[1]*tc];
  return {ax,ay,c,len:s1-s0,wid:t1-t0,ry:Math.atan2(ax[1],ax[0]),at:(s,t)=>[c[0]+ax[0]*s+ay[0]*t,c[1]+ax[1]*s+ay[1]*t]};}
// 기준(지면 낮은 쪽 면) 찾기: 긴 축 양쪽 중 지면이 낮은 쪽 부호
function lowSide(M){const g1=gh(...M.at(0,M.wid/2+4)),g2=gh(...M.at(0,-M.wid/2-4));return g1<=g2?1:-1;}
function groundRange(P){let mn=1e9,mx=-1e9;for(const p of P){for(const d of [0,1.5]){const n=[0,0];const h=gh(p[0]+n[0]*d,p[1]+n[1]*d);mn=Math.min(mn,h);mx=Math.max(mx,h);}}
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];const h=gh(m[0],m[1]);mn=Math.min(mn,h);mx=Math.max(mx,h);}return [mn,mx];}
const fminOf=(Y,gmin,FH)=>-Math.max(0,Math.ceil((Y-(gmin-0.6))/FH-0.02));
// 옥상 난간(흰 기둥 + 위 손잡이): 다각형 바깥으로 d 띠 위
function rail(A,P,d,y,h,step,t,tint){const Q=offsetPoly(P,d);for(let i=0;i<Q.length;i++){const a=Q[i],c=Q[(i+1)%Q.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
    bar(A,a,c,y+h-0.1,0.12,0.1,t,tint);bar(A,a,c,y+h*0.45,0.05,0.05,t,tint);const n=Math.max(1,Math.round(L/step));
    for(let k=0;k<n;k++){const u=k/n;box(A,[a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u],y,0.1,h,0.1,Math.atan2(c[1]-a[1],c[0]-a[0]),t,tint);}}}
// 돌출 덩어리(계단탑, 끝 날개): 긴 축 좌표 s 중심, 폭 w, 외벽에서 out 만큼 나옴(side = +1/-1 면), 깊이 inD 만큼 안으로 겹침
function blockPoly(M,s,w,side,out,inD){const t0=side*(M.wid/2-inD),t1=side*(M.wid/2+out);return [M.at(s-w/2,t0),M.at(s+w/2,t0),M.at(s+w/2,t1),M.at(s-w/2,t1)];}

// 반구 돔: 중심 c, 밑 y, 반지름 R. 경도 fu, 위도 fv 로 돔 칸을 감는다
function dome(A,c,y,R,t,n,m){n=n||28;m=m||8;const V=(i,j)=>{const a=i/n*Math.PI*2,b=j/m*Math.PI/2;const nx=Math.cos(a)*Math.cos(b),ny=Math.sin(b),nz=Math.sin(a)*Math.cos(b);
    const uv=tileUV(t,i/n,j/m*0.98);return [c[0]+nx*R,y+ny*R,c[1]+nz*R,nx,ny,nz,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,1,1,1];};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(j===m-1)tri(A,V(i,j),V(i+1,j),V(i,m));else quad(A,V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1));}}
// 원통 벽(돔 받침): 바깥 면만, 위 테두리 판
function drum(A,c,y0,y1,R,t,n){n=n||28;const V=(i,y)=>{const a=i/n*Math.PI*2,nx=Math.cos(a),nz=Math.sin(a);const uv=tileUV(t,(i%7)/7,(y-y0)/(y1-y0));const k=0.85+0.15*Math.abs(nx);
    return [c[0]+nx*R,y,c[1]+nz*R,nx,0,nz,uv[0],uv[1],(1799*NT+t+0.5)/NT,0.5,k,k,k];};for(let i=0;i<n;i++)quad(A,V(i,y0),V(i+1,y0),V(i+1,y1),V(i,y1));}

/* ───────── 동별 설계 ───────── */
const W1=[1,1,1];
// 공통: 판상 동 하나(외벽 + 처마/파라펫 + 옥상)
function slab(A,P,o){const [gmin,gmax]=groundRange(P);const FH=o.FH||FHM;const Y=o.Y!=null?o.Y:gmin+0.12;const fmin=fminOf(Y,gmin,FH);
  const nW=walls(A,P,{Y0:Y,FH,fmin,f0:o.f0,f1:o.nf,tile:o.tile,skip:o.skip,tint:o.tint,seed:o.seed||1,bay:o.bay},o.M);
  const YT=Y+o.nf*FH;return {Y,YT,gmin,gmax,fmin,nW,FH};}
function capParapet(A,P,YT,h,wallT,tint,copeT){ring(A,P,0.04,YT,YT+h,YT+0.15,wallT,tint,0.28);ring(A,P,0.12,YT+h,YT+h+0.14,YT+h,copeT==null?TL.WHITE:copeT,W1,0.3);roof(A,offsetPoly(P,-0.2),YT+0.15,TL.ROOF);}
function capEave(A,P,YT,d,th){ring(A,P,d,YT,YT+th,YT+0.25,TL.WHITE,W1,0.3);roof(A,offsetPoly(P,-0.2),YT+0.25,TL.ROOF);}
function penthouse(A,M,s,t,y,w,h,d,tt){box(A,M.at(s,t),y,w,h,d,M.ry,tt==null?TL.WHITE:tt);box(A,M.at(s,t),y+h,w+0.3,0.2,d+0.3,M.ry,TL.WHITE);}
function acUnits(A,M,s0,s1,t,y,n){for(let k=0;k<n;k++){const s=s0+(s1-s0)*(k+0.5)/n;box(A,M.at(s,t),y,1.0,0.9,0.8,M.ry,TL.DARK,[1.5,1.5,1.5]);}}
function downspouts(A,M,P,side,list,Y0,YT){for(const s of list){const q=M.at(s,side*(M.wid/2+0.12));const g0=gh(q[0],q[1]);box(A,q,g0-0.2,0.14,YT-g0+0.2,0.14,M.ry,TL.DARK,[1.3,1.3,1.3]);}}
function canopy(A,M,s,side,y,w,d,cols){const q=M.at(s,side*(M.wid/2+d/2));box(A,q,y,w,0.35,d,M.ry,TL.WHITE);
  if(cols){for(const ds of [-w/2+0.3,w/2-0.3]){const p=M.at(s+ds,side*(M.wid/2+d-0.3));const g0=gh(p[0],p[1]);box(A,p,g0-0.2,0.28,y-g0+0.2,0.28,M.ry,TL.WHITE);}}}
function steps(A,M,s,side,w,yTop,n){const p0=M.at(s,side*(M.wid/2));const g0=gh(...M.at(s,side*(M.wid/2+n*0.35+0.6)));const dh=(yTop-g0)/n;if(dh<=0.02)return;
  for(let k=0;k<n;k++){const q=M.at(s,side*(M.wid/2+0.3+(n-k-0.5)*0.35));box(A,q,g0-0.3,w,dh*(k+1)+0.3,0.36,M.ry,TL.STONE,[1.15,1.15,1.15]);}}
// 흰 콘크리트 기둥 줄(필로티 앞)
function columns(A,M,s0,s1,step,side,y0,y1,size){for(let s=s0;s<=s1+0.01;s+=step){const q=M.at(s,side*(M.wid/2+size/2+0.35));box(A,q,Math.min(y0,gh(q[0],q[1]))-0.3,size,y1-Math.min(y0,gh(q[0],q[1]))+0.3,size,M.ry,TL.WHITE);}}

const SPEC={};
/* 18동 자연과학관1(첨단융합학부): 붉은 벽돌 5층(비탈 낮은 서쪽), 윗 3개 층 펀칭 창, 아래 2개 층 흰 패널 띠 창,
   서쪽 면 북쪽 1/3 지점 짙은 유리 계단탑(지붕 위로 조금 솟고 흰 테), 가는 세로 홈통, 벽돌 파라펫 + 얇은 흰 두겁, 남쪽 위 모서리 '18' */
SPEC["18"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);
  const o={nf:5,FH:3.55,seed:18,M,tile:c=>{const end=c.e.L<22;if(c.f<0)return TL.RBW;if(end)return c.f>=2?TL.RB:TL.RBW;return c.f>=2?TL.RB:TL.RBW;}};
  const r=slab(A,P,o);const YT=r.Y+o.nf*o.FH;
  capParapet(A,P,YT,0.9,TL.RBX,W1);
  // 계단탑: 긴 축 북쪽(긴 축 좌표가 북쪽으로 음수가 되게)
  const nS=M.ax[1]<0?1:-1;// ax 가 북(−z)을 향하면 북쪽 = +s
  const sT=nS*(M.len*0.2);
  const TP=blockPoly(M,sT,5.4,ls,1.3,0.5);const rT=walls(A,TP,{Y0:r.Y,FH:o.FH,fmin:r.fmin,f1:o.nf+1,tile:()=>TL.DG,seed:181},null);
  ring(A,TP,0.1,YT+o.FH,YT+o.FH+0.45,YT+o.FH,TL.WHITE,W1,0.2);roof(A,TP,YT+o.FH,TL.ROOF);
  // 계단탑 꼭대기 흰 액자(앞 테두리)
  for(const ds of [-2.75,2.75]){const q=M.at(sT+ds,ls*(M.wid/2+0.8));box(A,q,r.Y,0.22,YT+o.FH+0.45-r.Y,1.1,M.ry,TL.WHITE);}
  // 홈통(낮은 쪽 면), 숫자
  downspouts(A,M,P,ls,[-M.len*0.42,-M.len*0.05,M.len*0.18,M.len*0.42],r.Y,YT);
  sign(A,"18",M.at(-nS*(M.len/2-2.2),ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.9,1.5);
  // 낮은 쪽 입구: 남쪽 끝 계단
  const sE=-nS*(M.len*0.34);canopy(A,M,sE,ls,r.Y+3.1,4.2,2.2,false);steps(A,M,sE,ls,3.6,r.Y,5);
  // 옥상: 계단실, 실외기
  penthouse(A,M,-nS*M.len*0.25,0,YT+0.15,6,3,5);acUnits(A,M,-M.len*0.1,M.len*0.12,-ls*2,YT+0.15,5);
  return {top:YT+o.FH+0.45,fl:o.nf,r};};
/* 19동 자연과학관2: 같은 벽돌 + 흰 띠, 낮은 쪽 면 양 끝이 0.9m 앞으로 나온 날개(2칸 폭), 가운데 오른쪽 흰 캐노피 유리문 입구 */
SPEC["19"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const nS=M.ax[1]<0?1:-1;const FH=3.55,nf=5;
  const sDoor=-nS*(M.len*0.12);
  const tile=c=>{if(c.f<0)return TL.RBW;if(c.f===0&&c.side===ls&&Math.abs(c.s-sDoor)<3.4&&c.e.L>22)return TL.GLASS;return c.f>=2?TL.RB:TL.RBW;};
  const o={nf,FH,seed:19,M,tile};const r=slab(A,P,o);const YT=r.Y+nf*FH;capParapet(A,P,YT,0.9,TL.RBX,W1);
  // 양 끝 날개(앞으로 0.9m)
  for(const sg of [-1,1]){const s=sg*(M.len/2-3.9);const WP=blockPoly(M,s,7.6,ls,0.9,0.4);
    walls(A,WP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf,tile:c=>c.f>=2?TL.RB:TL.RBW,seed:190+sg},null);capParapet(A,WP,YT,1.1,TL.RBX,W1);}
  // 입구: 흰 캐노피 상자(두꺼운 판) + 기둥, 계단
  canopy(A,M,sDoor,ls,r.Y+3.2,6.6,3.0,true);box(A,M.at(sDoor,ls*(M.wid/2+1.5)),r.Y+3.55,6.6,0.5,3.0,M.ry,TL.WHITE);steps(A,M,sDoor,ls,5.4,r.Y,4);
  downspouts(A,M,P,ls,[-M.len*0.3,M.len*0.02,M.len*0.3],r.Y,YT);
  sign(A,"19",M.at(-nS*(M.len/2-2.4),ls*(M.wid/2+0.92)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.9,1.5);
  penthouse(A,M,nS*M.len*0.2,0,YT+0.15,6,3,5);acUnits(A,M,-M.len*0.25,0,-ls*2,YT+0.15,5);
  return {top:YT+1.1,fl:nf,r};};
/* 22~27동(1970년대 자연과학관): 짙은 갈색 벽돌 판 + 흰 콘크리트 격자, 위 두꺼운 흰 처마와 옥상 난간, 긴 면 한쪽 청록 유리 계단실,
   좁은 끝 벽은 벽돌 + 가운데 흰 발코니 단 */
function natsci70(id,nf,opt){return (A,b,P)=>{opt=opt||{};const M=frame(P);const ls=lowSide(M);const FH=3.75;
  const sGl=opt.glassAt!=null?opt.glassAt*M.len:M.len*0.28;
  const tile=c=>{const end=c.e.L<26&&Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;
    if(end)return opt.endWin&&c.f>=0&&(c.k%3===1)?TL.BR:TL.BRX;
    if(opt.glassAt!==false&&c.side===ls&&Math.abs(c.s-sGl)<2.6)return TL.DG;
    if(c.f<0)return opt.base||TL.STONEW;if(c.f===0&&opt.ground)return opt.ground;return TL.BR;};
  const r=slab(A,P,{nf,FH,seed:+id||25,M,tile});const YT=r.Y+nf*FH;
  capEave(A,P,YT,1.15,0.95);rail(A,P,0.95,YT+0.95,1.0,1.8,TL.WHITE);
  // 끝 벽 발코니(흰 판 + 난간), 층마다
  if(opt.balc!==false)for(const sg of [-1,1]){for(let f=1;f<nf;f++){const q=M.at(sg*(M.len/2+0.8),0);box(A,q,r.Y+f*FH-0.1,1.6,0.3,4.2,M.ry,TL.WHITE);
      for(const dt of [-2.0,2.0])box(A,M.at(sg*(M.len/2+1.5),dt),r.Y+f*FH+0.2,0.08,1.0,0.08,M.ry,TL.DARK);bar(A,M.at(sg*(M.len/2+1.52),-2.05),M.at(sg*(M.len/2+1.52),2.05),r.Y+f*FH+1.1,0.08,0.08,TL.DARK);}}
  if(opt.pilotis){columns(A,M,-M.len/2+3.75,M.len/2-3.75,7.5,ls,r.Y,r.Y+FH,0.6);}
  sign(A,id,M.at(M.len/2-2.6,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-2.1,1.6);
  penthouse(A,M,-M.len*0.2,0,YT+0.25,7,3,6);acUnits(A,M,0,M.len*0.3,-ls*2.5,YT+0.25,6);
  return {top:YT+1.95,fl:nf,r};};}
SPEC["22"]=natsci70("22",4,{});
SPEC["23"]=natsci70("23",5,{ground:TL.STONEW,base:TL.STONE,glassAt:0.4});
SPEC["24"]=natsci70("24",4,{glassAt:-0.3});
SPEC["25"]=natsci70("25",5,{ground:TL.GLASS,pilotis:true,glassAt:0.35});
SPEC["27"]=natsci70("27",4,{ground:TL.GLASS,pilotis:true,glassAt:false,endWin:false});
/* 25-1동 강의 및 실험연구동: 주황 붉은 벽돌 7층 판상 + 흰 테 띠창, 아래 필로티(흰 기둥, 유리 뒷벽), 동쪽 둥근 저층부(2층, 띠창) */
SPEC["25-1"]=(A,b,P)=>{const Mall=frame(P);
  // 판상 동 = 외곽선 서쪽 직사각형(가장 긴 변 두 개 사이). 외곽선 꼭짓점 0, 1 과 마지막 꼭짓점으로 만든다
  const p0=P[0],p1=P[1],pl=P[P.length-1];const v=[pl[0]-p0[0],pl[1]-p0[1]];const TW=[p0,p1,[p1[0]+v[0],p1[1]+v[1]],pl];
  const TWc=area(TW)<0?TW:TW;const M=frame(TWc);const FH=3.7,nf=7,ls=lowSide(M);const [gmin]=groundRange(P);const Y=gmin+0.12;
  const inTow=(md,n)=>pip(md[0]-n[0]*0.3,md[1]-n[1]*0.3,TWc);
  const pod=walls(A,P,{Y0:Y,FH,fmin:fminOf(Y,gmin,FH),f1:2,tile:c=>c.f<=0?TL.GLASS:TL.RB2,skip:(e,md)=>inTow(md,e.n),seed:251},null);
  ring(A,P,0.5,Y+2*FH,Y+2*FH+0.6,Y+2*FH+0.2,TL.WHITE,W1,0.3);roof(A,offsetPoly(P,-0.2),Y+2*FH+0.2,TL.ROOF);
  const tw=walls(A,TWc,{Y0:Y,FH,fmin:fminOf(Y,gmin,FH),f1:nf,f0:e=>{const m=[(e.a[0]+e.c[0])/2+e.n[0]*3,(e.a[1]+e.c[1])/2+e.n[1]*3];return pip(m[0],m[1],P)?2:fminOf(Y,gmin,FH);},
    tile:c=>{const end=c.e.L<24;if(c.f<=0)return TL.GLASS;if(end)return c.f%2?TL.RB2X:TL.RB2;return TL.RB2;},seed:252},M);
  const YT=Y+nf*FH;capParapet(A,TWc,YT,1.0,TL.RB2X,W1);
  columns(A,M,-M.len/2+2,M.len/2-2,6,ls,Y,Y+FH,0.7);
  penthouse(A,M,M.len*0.25,0,YT+0.15,8,3.6,6,TL.RB2X);
  sign(A,"25-1",M.at(M.len/2-3,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-2.2,1.8);
  return {top:YT+1.1,fl:nf,r:{Y,gmin,nW:pod+tw}};};
/* 26동 기초과학실험교육동(새 건물): 왼쪽 짙은 금속 + 유리 띠, 오른쪽 흰 석재 탑(세로 틈창, 회색 세로 루버), 옥상 태양광 차양 */
SPEC["26"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=6;
  const tile=c=>{if(c.f<=0)return TL.GLC;const right=c.s>M.len*0.1;if(right)return (c.e.L<24)?TL.SLIT:(c.k%2?TL.FINW:TL.SLIT);return TL.DM;};
  const r=slab(A,P,{nf,FH,seed:26,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.DARK,[1.2,1.2,1.2],TL.DARK);
  // 태양광 차양(기둥 위 비스듬한 판)
  for(let s=-M.len/2+4;s<M.len/2-3;s+=4.2){box(A,M.at(s,0),YT+2.6,4.0,0.12,M.wid-4,M.ry,TL.SOLAR,W1);for(const t of [-M.wid/2+3,M.wid/2-3])box(A,M.at(s,t),YT+0.15,0.15,2.5,0.15,M.ry,TL.DARK);}
  sign(A,"26",M.at(M.len/2-1.6,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-2.0,1.4);
  return {top:YT+2.75,fl:nf,r};};
/* 28동 자연대 대형 강의동(2022 재건축): 흰 석재 + 세로 틈창 위층, 가운데 유리 띠, 아래 들인 유리층, 관허 코스모스홀(직경 13m 천체투영관 돔) */
SPEC["28"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.2,nf=5;
  const tile=c=>{if(c.f<=0)return TL.GLC;if(c.f===2)return TL.GLC;if(c.f===3&&c.k%4===0)return TL.GLC;return TL.SLIT;};
  const r=slab(A,P,{nf,FH,seed:28,M,tile});const YT=r.Y+nf*FH;
  // 층 띠(흰 테)
  for(const f of [1,2,3])ring(A,P,0.25,r.Y+f*FH-0.15,r.Y+f*FH+0.15,r.Y+f*FH+0.15,TL.WHITE,W1,0.05);
  capParapet(A,P,YT,0.9,TL.WHITE,W1);
  // 관허 코스모스홀 13m 천체투영관 돔(옥상 드럼 + 은색 반구 돔)
  const Rd=clamp(Math.min(M.wid*0.34,6.4),4.2,6.4);
  const cd=M.at(M.len*0.14,ls*(M.wid*0.12));
  drum(A,cd,YT+0.15,YT+1.8,Rd+0.35,TL.DARK,28);
  ring(A,[...Array(24)].map((_,i)=>[cd[0]+Math.cos(i/24*6.283)*(Rd+0.35),cd[1]+Math.sin(i/24*6.283)*(Rd+0.35)]),0.22,YT+1.8,YT+2.15,YT+2.15,TL.WHITE,W1,0.1);
  dome(A,cd,YT+2.15,Rd,TL.DOME,28,9);
  for(let s=-M.len*0.36;s<=-M.len*0.08;s+=M.len*0.14)box(A,M.at(s,0),YT+0.5,M.len*0.12,0.12,M.wid*0.42,M.ry,TL.SOLAR);
  sign(A,"28",M.at(M.len/2-2,ls*(M.wid/2+0.3)),[M.ay[0]*ls,M.ay[1]*ls],YT-2.2,1.4);
  return {top:YT+2.15+Rd,fl:nf,r};};
/* 56동 자연과학관10: 구리색 금속 패널 4층, 띠창 묶음, 흰 원통 세로 기둥(홈통 덮개), 끝 면 유리 */
SPEC["56"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.8,nf=4;
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;if(end&&c.e.L>8)return TL.GLC;if(c.f<0)return TL.CUX;return (c.k%5===2)?TL.CUX:TL.CU;};
  const r=slab(A,P,{nf,FH,seed:56,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.CUX,W1);
  for(const sg of [-1,1])for(const s of [-M.len*0.36,M.len*0.38]){const q=M.at(s,sg*(M.wid/2+0.35));const g0=gh(q[0],q[1]);box(A,q,g0-0.2,0.7,YT+0.7-g0+0.2,0.7,M.ry,TL.WHITE);}
  penthouse(A,M,-M.len*0.35,0,YT+0.15,6,3.2,7,TL.WHITE);
  sign(A,"56",M.at(M.len/2-2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.8,1.4);
  return {top:YT+0.85,fl:nf,r};};
/* 20동 약학관3(새 건물): 갈색 세로 핀 + 유리 6층, 가운데 유리 아트리움, 아래 유리층 + 화강석 기단, 옥상 흰 퍼걸러 차양 */
SPEC["20"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=6;
  const tile=c=>{if(c.f<0)return TL.STONE;if(c.f===0)return TL.GLC;if(Math.abs(c.s)<4.5)return TL.GLC;return TL.FINB;};
  const r=slab(A,P,{nf,FH,seed:20,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.DARK,W1,TL.WHITE);
  // 옥상 퍼걸러(흰 보 격자)
  const pw=M.len*0.5,pd=M.wid*0.6;for(let s=-pw/2;s<=pw/2+0.01;s+=pw/6)bar(A,M.at(s,-pd/2),M.at(s,pd/2),YT+3.4,0.25,0.35,TL.WHITE);
  for(const t of [-pd/2,pd/2]){bar(A,M.at(-pw/2,t),M.at(pw/2,t),YT+3.4,0.3,0.4,TL.WHITE);for(let s=-pw/2;s<=pw/2+0.01;s+=pw/4)box(A,M.at(s,t),YT+0.15,0.3,3.3,0.3,M.ry,TL.WHITE);}
  box(A,M.at(0,0),YT+0.15,10,3.2,M.wid*0.4,M.ry,TL.GLC);
  sign(A,"20",M.at(M.len/2-2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-2,1.4);
  return {top:YT+3.8,fl:nf,r};};
/* 21동 약학관1: 회색 벽돌 판 + 흰 콘크리트 격자 5층, 입구 흰 캐노피 상자, 위 흰 처마 */
SPEC["21"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=5;
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>0.7;if(end)return TL.GRX;if(c.f<0)return TL.STONE;return TL.GR;};
  const r=slab(A,P,{nf,FH,seed:21,M,tile});const YT=r.Y+nf*FH;capEave(A,P,YT,0.9,0.8);
  const sD=M.len*0.3;canopy(A,M,sD,ls,r.Y+3.3,8,3.2,false);box(A,M.at(sD,ls*(M.wid/2+1.6)),r.Y+3.65,8,1.1,3.2,M.ry,TL.WHITE);steps(A,M,sD,ls,6,r.Y,4);
  for(const ds of [-4.2,4.2])box(A,M.at(sD+ds,ls*(M.wid/2+1.4)),gh(...M.at(sD+ds,ls*(M.wid/2+1.4)))-0.2,0.35,1.1,2.8,M.ry,TL.WHITE);
  sign(A,"21",M.at(sD,ls*(M.wid/2+3.25)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+3.95,0.75);
  penthouse(A,M,-M.len*0.3,0,YT+0.25,6,3,5);
  return {top:YT+0.8,fl:nf,r};};
/* 29동 약학관2: 베이지 타일 3층 긴 동, 가운데 4층 탑(큰 격자창), 가운데 유리문 입구 */
SPEC["29"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const tile=c=>{if(c.f===0&&c.side===ls&&Math.abs(c.s)<3)return TL.GLASS;return c.f<0?TL.TILEX:TL.TILE;};
  const r=slab(A,P,{nf,FH,seed:29,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.6,TL.TILEX,W1,TL.BEIGE);
  const TP=blockPoly(M,0,11,ls,0.6,M.wid-0.6);walls(A,TP,{Y0:r.Y,FH,fmin:0,f0:()=>nf,f1:nf+1,tile:c=>(c.e.L>8&&c.k%3===1)?TL.GLC:TL.TILEX,seed:291},null);
  capParapet(A,TP,YT+FH,0.5,TL.TILEX,W1,TL.BEIGE);
  // 앞 탑 가운데 큰 격자창(2개 층)
  box(A,M.at(0,ls*(M.wid/2+0.68)),r.Y+FH+0.4,3.4,2*FH-0.8,0.1,M.ry,TL.GLC,W1,true);
  canopy(A,M,0,ls,r.Y+3.0,6,1.8,false);steps(A,M,0,ls,6,r.Y,3);
  sign(A,"29",M.at(0,ls*(M.wid/2+0.65)),[M.ay[0]*ls,M.ay[1]*ls],YT+FH-1.4,1.1);
  return {top:YT+FH+0.65,fl:nf+1,r};};
/* 141동 약학관4: 베이지 타일 3층 작은 동, 둥근 지붕 박공(흰 아치 테) */
SPEC["141"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const r=slab(A,P,{nf,FH,seed:141,M,tile:c=>c.f<0?TL.TILEX:(c.k%2?TL.TILE:TL.TILEX)});const YT=r.Y+nf*FH;
  for(const f of [1,2])ring(A,P,0.1,r.Y+f*FH-0.12,r.Y+f*FH+0.06,r.Y+f*FH+0.06,TL.DARK,[0.9,1.1,1.5],0.05);
  capParapet(A,P,YT,1.2,TL.TILEX,W1,TL.BEIGE);box(A,M.at(0,0),YT+0.15,M.len*0.5,2.6,M.wid*0.5,M.ry,TL.TILEX);
  sign(A,"141",M.at(0,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT+0.1,0.9);
  return {top:YT+2.75,fl:nf,r};};
/* 142동 약학관5: 주황 벽돌 4층, 회색 테 창, 파란 번호판 대신 흰 사인 */
SPEC["142"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.5,nf=4;
  const r=slab(A,P,{nf,FH,seed:142,M,tile:c=>c.f<0?TL.OBX:(c.e.L<6?TL.OBX:TL.OB)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.OBX,W1,TL.WHITE);
  sign(A,"142",M.at(M.len*0.1,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+FH+1.0,1.0);canopy(A,M,M.len*0.2,ls,r.Y+2.7,3,1.4,false);
  penthouse(A,M,0,0,YT+0.15,5,2.6,4,TL.OBX);
  return {top:YT+0.85,fl:nf,r};};
/* 143동 신약개발연구센터: 유리 커튼월(흰 세로 멀리언) 5층, 끝 면 주황 벽돌, 아래 유리 로비, 2층 높이 흰 판 처마 */
SPEC["143"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=5;
  const tile=c=>{if(c.f<0)return TL.STONE;if(c.e.L<10)return TL.RB2X;if(c.f===0)return TL.GLASS;return c.k%3===0?TL.RB2:TL.GLC;};
  const r=slab(A,P,{nf,FH,seed:143,M,tile});const YT=r.Y+nf*FH;capEave(A,P,YT,0.9,0.7);
  ring(A,P,1.6,r.Y+FH,r.Y+FH+0.6,r.Y+FH+0.6,TL.WHITE,W1,0.05);
  sign(A,"143",M.at(M.len/2-3,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-2,1.3);
  return {top:YT+0.7,fl:nf,r};};

/* 46동 천문대(자연대 천문관측소): 숲 속 2층 흰 콘크리트 평지붕 건물, 옥상 큰 은색 관측 돔(받침 원통 위)과 작은 돔, 옥상 난간 */
SPEC["46"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=2;
  const r=slab(A,P,{nf,FH,seed:46,M,tile:c=>c.f<=0?TL.STONEW:TL.WBAND});const YT=r.Y+nf*FH;
  capEave(A,P,YT,0.35,0.55);rail(A,P,0.15,YT+0.55,1.0,1.6,TL.DARK,[1.4,1.4,1.4]);
  const Rb=Math.min(4.6,M.wid*0.42),Rs=Math.min(2.6,M.wid*0.26);
  const cb=M.at(M.len/2-Rb-0.8,0),cs=M.at(-M.len/2+Rs+1.2,ls*0.5);
  drum(A,cb,YT+0.2,YT+2.0,Rb+0.25,TL.WHITE);ring(A,[...Array(20)].map((_,i)=>[cb[0]+Math.cos(i/20*6.283)*(Rb+0.25),cb[1]+Math.sin(i/20*6.283)*(Rb+0.25)]),0.25,YT+2.0,YT+2.25,YT+2.25,TL.WHITE,W1,0.05);
  dome(A,cb,YT+2.25,Rb,TL.DOME);
  drum(A,cs,YT+0.2,YT+1.2,Rs+0.15,TL.WHITE,20);dome(A,cs,YT+1.2,Rs,TL.DOME,20,6);
  box(A,M.at(-M.len*0.05,-ls*1.5),YT+0.25,4,2.6,3,M.ry,TL.WHITE);
  sign(A,"46",M.at(-M.len/2+1.5,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.4,1.0);
  return {top:YT+2.25+Rb,fl:nf,r};};
/* 65동 교수회관: 아래층 거친 회색 석재 + 위 2개 층 갈색 벽돌 허리벽과 짙은 유리 띠, 위층 내민 처마 */
SPEC["65"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const r=slab(A,P,{nf,FH,seed:65,M,tile:c=>c.f<=0?TL.STONEW:TL.BRG});const YT=r.Y+nf*FH;
  ring(A,P,0.6,r.Y+FH-0.1,r.Y+FH+0.25,r.Y+FH+0.25,TL.DARK,[1.2,1.2,1.2],0.05);capEave(A,P,YT,0.8,0.7);
  sign(A,"65",M.at(M.len/2-2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+1.2,1.0);
  return {top:YT+0.7,fl:nf,r};};
/* 66동 학군단: 짙은 붉은 벽돌 3층 상자, 가운데 흰 판 캐노피 두 장(2층 발코니 난간)과 흰 기둥 두 개, 유리문 */
SPEC["66"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.7,nf=3;const tn=[0.86,0.82,0.8];
  const r=slab(A,P,{nf,FH,seed:66,M,tint:tn,tile:c=>{if(c.side===ls&&c.e.L>12&&Math.abs(c.s)<3.2)return c.f===0?TL.GLASS:TL.RBW;if(c.e.L>12&&c.k%3===1&&c.f>=0)return TL.RB;return TL.RBX;}});
  const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.RBX,tn,TL.WHITE);
  const o=ls*(M.wid/2+1.4);box(A,M.at(0,o),r.Y+FH-0.2,7.2,0.35,2.8,M.ry,TL.WHITE);box(A,M.at(0,o),r.Y+2*FH+0.2,7.6,0.45,2.8,M.ry,TL.WHITE);
  for(const ds of [-3.1,3.1]){const q=M.at(ds,ls*(M.wid/2+2.5));box(A,q,gh(q[0],q[1])-0.2,0.35,r.Y+FH-gh(q[0],q[1])+0.2,0.35,M.ry,TL.WHITE);}
  bar(A,M.at(-3.5,ls*(M.wid/2+2.7)),M.at(3.5,ls*(M.wid/2+2.7)),r.Y+FH+0.15,0.05,0.9,TL.DARK,[1.4,1.4,1.4]);
  steps(A,M,0,ls,5,r.Y,3);sign(A,"66",M.at(M.len/2-1.6,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.4,1.0);
  return {top:YT+0.95,fl:nf,r};};
/* 69동 실험동물자원관리원: 테라코타 판과 흰 가로 띠 6층, 긴 면 가운데 녹색 유리 계단실, 위 흰 처마 */
SPEC["69"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.7,nf=6;
  const r=slab(A,P,{nf,FH,seed:69,M,tile:c=>{if(c.e.L>14&&Math.abs(c.s-M.len*0.15)<2.4&&c.side===ls)return TL.GLC;if(c.e.L<10)return TL.TERRAX;return c.k%4===3?TL.TERRAX:TL.TERRA;}});
  const YT=r.Y+nf*FH;capEave(A,P,YT,0.7,0.7);
  sign(A,"69",M.at(M.len/2-1.8,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.5,1.1);penthouse(A,M,-M.len*0.2,0,YT+0.25,6,3,5,TL.TERRAX);
  return {top:YT+0.7,fl:nf,r};};
/* 139동 공동기기원: 밝은 회색 금속 패널 4층, 드문 창, 모서리 유리 계단탑(지붕 위로 솟음), 안테나 */
SPEC["139"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.8,nf=4;
  const r=slab(A,P,{nf,FH,seed:139,M,tile:c=>c.f<0?TL.CPX:(c.k%2?TL.CPW:TL.CPX)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.6,TL.CPX,W1,TL.CPX);
  const TP=blockPoly(M,-M.len/2+4,5,ls,1.2,1.5);walls(A,TP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf+1,tile:()=>TL.GLC,seed:1391},null);ring(A,TP,0.1,YT+FH,YT+FH+0.6,YT+FH,TL.CPX,W1,0.2);roof(A,TP,YT+FH,TL.ROOF);
  box(A,M.at(-M.len/2+4,ls*(M.wid/2+0.6)),YT+FH+0.6,0.12,5,0.12,M.ry,TL.DARK,[1.3,1.3,1.3]);
  sign(A,"139",M.at(-M.len/2+8,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.5,1.1);
  return {top:YT+FH+0.6,fl:nf,r};};
/* 139-1동 기초과학공동기기원: 밝은 회색 금속 패널 3층 상자, 한쪽 끝 유리 로비와 짙은 처마, 옥상 안테나 */
SPEC["139-1"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=3;
  const r=slab(A,P,{nf,FH,seed:1391,M,tile:c=>{if(c.f===0&&c.s>M.len*0.25)return TL.GLASS;return c.f<0?TL.CPX:(c.k%3===1?TL.CPW:TL.CPX);}});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.5,TL.CPX,W1,TL.CPX);
  const q=M.at(M.len*0.37,ls*(M.wid/2+1.3));box(A,q,r.Y+3.6,M.len*0.27,0.4,2.8,M.ry,TL.DARK,[1.2,1.2,1.2]);
  box(A,M.at(-M.len/2+2,0),YT+0.5,0.1,4,0.1,M.ry,TL.DARK);
  sign(A,"139-1",M.at(M.len/2-2.5,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.6,1.2);
  return {top:YT+0.65,fl:nf,r};};

/* 45동 천문대(옛 천문 교육 동): 베이지 노출 콘크리트 3층, 1층 쇠창살 창, 가운데 탑(좁은 세로 유리), 입구 위 두꺼운 콘크리트 차양과 계단 */
SPEC["45"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const r=slab(A,P,{nf,FH,seed:45,M,tile:c=>c.f<=0?(c.k%2?TL.CONCW:TL.CONC):(c.k%3===1?TL.CONCW:TL.CONC)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.8,TL.CONC,W1,TL.CONC);
  const TP=blockPoly(M,M.len*0.18,6,ls,1.6,2);walls(A,TP,{Y0:r.Y,FH,fmin:r.fmin,f1:nf+1,tile:c=>(c.e.L<7&&c.f>=1)?TL.DG:TL.CONC,seed:451},null);capParapet(A,TP,YT+FH,0.6,TL.CONC,W1,TL.CONC);
  const cq=M.at(-M.len*0.05,ls*(M.wid/2+1.6));box(A,cq,r.Y+3.3,6.5,0.9,3.2,M.ry,TL.CONC);steps(A,M,-M.len*0.05,ls,5.5,r.Y,4);
  sign(A,"45",M.at(M.len*0.18+2,ls*(M.wid/2+1.62)),[M.ay[0]*ls,M.ay[1]*ls],YT+FH-1.5,0.9);
  return {top:YT+FH+0.75,fl:nf,r};};
/* 47동 기상관측소: 흰 패널 4층, 위 3개 층 앞으로 내민 흰 띠창 상자, 1층 필로티(흰 기둥, 유리), 옆 흰 막벽, 옥상 관측 기둥 */
SPEC["47"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.5,nf=4;
  const r=slab(A,P,{nf,FH,seed:47,M,tile:c=>{if(c.e.L<15)return TL.WHITE;if(c.f<=0)return TL.GLASS;return TL.WBAND;}});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.WHITE,W1);
  const L0=M.len*0.7;for(let f=1;f<nf;f++){const yb=r.Y+f*FH;const q=M.at(0,ls*(M.wid/2+0.45));
    box(A,q,yb+0.85,L0,0.2,0.9,M.ry,TL.WHITE);box(A,q,yb+2.75,L0,0.3,0.9,M.ry,TL.WHITE);
    for(const sg of [-1,1])box(A,M.at(sg*L0/2,ls*(M.wid/2+0.45)),yb+0.85,0.2,2.2,0.9,M.ry,TL.WHITE);
    box(A,M.at(0,ls*(M.wid/2+0.85)),yb+1.05,L0-0.4,1.7,0.06,M.ry,TL.GLC,W1,true);}
  columns(A,M,-M.len/2+3,M.len/2-3,M.len/4-1.5,ls,r.Y,r.Y+FH,0.45);
  const tq=M.at(M.len*0.35,0);box(A,tq,YT+0.15,0.25,6,0.25,M.ry,TL.DARK,[1.3,1.3,1.3]);box(A,tq,YT+6,1.2,0.08,1.2,M.ry,TL.WHITE);
  sign(A,"47",M.at(M.len/2-1.2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.3,0.9);
  return {top:YT+0.85,fl:nf,r};};
/* 48동 지진관측소: 크림 미장 단층, 붉은 창틀, 얇은 처마 평지붕, 가운데 들인 입구 위 흰 판 차양과 넓은 계단 */
SPEC["48"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.0,nf=1;
  const r=slab(A,P,{nf,FH,seed:48,M,tile:c=>c.f<0?TL.STUCX:(c.k%2?TL.STUC:TL.STUCX)});const YT=r.Y+nf*FH;
  ring(A,P,0.25,YT,YT+0.55,YT+0.2,TL.STUCX,W1,0.25);ring(A,P,0.3,YT+0.55,YT+0.68,YT+0.55,TL.DARK,[1.2,1.2,1.2],0.25);roof(A,offsetPoly(P,-0.2),YT+0.2,TL.ROOF);
  box(A,M.at(0,ls*(M.wid/2+1.2)),r.Y+3.0,4.5,0.3,2.4,M.ry,TL.WHITE);steps(A,M,0,ls,4.5,r.Y,4);
  sign(A,"48",M.at(-2.2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+2.0,0.6);
  return {top:YT+0.68,fl:nf,r};};
/* 48-1동 전파천문대: 붉은 벽돌 단층, 창마다 콘크리트 액자, 흰 콘크리트 차양 입구, 앞 벽돌 화단 담 */
SPEC["48-1"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.2,nf=1;
  const r=slab(A,P,{nf,FH,seed:481,M,tile:c=>c.f<0?TL.RBX:(c.k%2?TL.RB:TL.RBX)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.5,TL.RBX,W1,TL.WHITE);
  // 창 액자(내민 콘크리트 테): 긴 면 홀수 칸
  for(const sg of [-1,1]){const nb=Math.max(1,Math.round(M.len/BAYM));for(let k=1;k<nb;k+=2){const s=-M.len/2+(k+0.5)*M.len/nb;const q=M.at(s,sg*(M.wid/2+0.12));
      box(A,q,r.Y+2.6,2.0,0.18,0.3,M.ry,TL.WHITE);box(A,q,r.Y+0.85,2.0,0.12,0.3,M.ry,TL.WHITE);for(const d of [-0.95,0.95])box(A,M.at(s+d,sg*(M.wid/2+0.12)),r.Y+0.85,0.12,1.9,0.3,M.ry,TL.WHITE);}}
  const sE=M.len*0.08;box(A,M.at(sE,ls*(M.wid/2+1.6)),r.Y+2.8,5,0.45,3.2,M.ry,TL.WHITE);box(A,M.at(sE+2.3,ls*(M.wid/2+3)),r.Y-0.3,0.35,3.4,0.35,M.ry,TL.WHITE);
  steps(A,M,sE,ls,4.4,r.Y,3);for(const d of [5,8.5])box(A,M.at(sE+d,ls*(M.wid/2+2.2)),gh(...M.at(sE+d,ls*(M.wid/2+2.2)))-0.1,3.2,0.9,2.2,M.ry,TL.RBX);
  sign(A,"48-1",M.at(-M.len/2+2.5,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+2.6,0.9);
  return {top:YT+0.65,fl:nf,r};};
/* 61동 기초교육원(학부대학): 연녹색 유리 커튼월 + 밝은 회색 석재 4층, 앞 2개 층 높이 회색 석재 문틀 매스와 유리 로비, 위 흰 퍼걸러 차양, 넓은 계단 */
SPEC["61"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.9,nf=4;
  const tile=c=>{if(c.f<0)return TL.STONE;if(c.e.L<12)return TL.SLIT;if(c.f===0)return TL.GLASS;return (c.k%4===0)?TL.SLIT:TL.GLC;};
  const r=slab(A,P,{nf,FH,seed:61,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.WHITE,W1);
  // 앞 석재 문틀 매스(2개 층), 안쪽 유리, 위 판
  const sF=-M.len*0.2,wF=14;const FP=blockPoly(M,sF,wF,ls,3.2,0.5);
  walls(A,FP,{Y0:r.Y,FH,fmin:r.fmin,f1:2,tile:c=>(c.e.L>10&&c.f>=0)?TL.GLASS:TL.STONEW,seed:611},null);capParapet(A,FP,r.Y+2*FH,0.6,TL.WHITE,W1);
  box(A,M.at(sF,ls*(M.wid/2+3.6)),r.Y+2*FH-0.6,wF+0.6,0.6,0.8,M.ry,TL.DARK,[0.55,0.75,1.4]);
  // 위 퍼걸러: 앞 쪽 흰 보 격자(지붕 위 기둥)
  const pl=M.len*0.55;for(let s=-pl/2;s<=pl/2+0.01;s+=1.6)bar(A,M.at(s,ls*(M.wid/2+2.5)),M.at(s,0),YT+3.2,0.22,0.35,TL.WHITE);
  bar(A,M.at(-pl/2,ls*(M.wid/2+2.5)),M.at(pl/2,ls*(M.wid/2+2.5)),YT+3.55,0.4,0.5,TL.WHITE);for(const s of [-pl/2,0,pl/2])box(A,M.at(s,ls*(M.wid/2-0.5)),YT+0.15,0.35,3.4,0.35,M.ry,TL.WHITE);
  steps(A,M,sF,ls,wF-2,r.Y,5);
  sign(A,"61",M.at(M.len/2-2,ls*(M.wid/2+0.02)),[M.ay[0]*ls,M.ay[1]*ls],YT-1.6,1.1);
  return {top:YT+4.05,fl:nf,r};};

/* ───────── b.mesh 바꿔 끼우기 ───────── */
function useMesh(b,geo,mat){if(b.bldGeo){try{b.bldGeo.near&&b.bldGeo.near.dispose();b.bldGeo.far&&b.bldGeo.far.dispose();}catch(e){}b.bldGeo=null;}
  const m=b.mesh;if(m.geometry&&m.geometry!==geo)m.geometry.dispose();m.geometry=geo;m.material=mat;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);
  m.castShadow=true;m.receiveShadow=true;m.userData.natsci=1;m.updateMatrixWorld(true);return m;}
function nightK(){return G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;}

function build(){
  gh=(window.Roads&&Roads.groundHeight&&!Roads.off)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=atlas(S);const mask=nightMask();
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,roughness:1,metalness:1,roughnessMap:at.rm,metalnessMap:at.rm,vertexColors:true,
    emissive:0xffe2b8,emissiveMap:mask,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MAT.envMap=env();
  addEventListener("gwanak:env",e=>{const em=e&&e.detail&&e.detail.envMap;if(em){MAT.envMap=em;MAT.needsUpdate=true;}});
  let patched=false;if(window.NightLights&&!NightLights.off){try{NightLights.patch(MAT,{kind:"lab",cells:[NT,1],base:1,seed:18});patched=!!MAT.userData.nlU;}catch(e){}}
  const meshes=[];let tris=0;
  for(const d of API.list){const b=G.BYDONG&&G.BYDONG.get(d)||G.B.find(o=>o.dong===d);if(!b||!b.mesh||!b.p||b.p.length<3){API.stats[d]="없음";continue;}
    try{const P=clean(b.p);const A=Acc();NID=hash(+d.replace("-","")||7,3,5)*1000|0;const res=SPEC[d](A,b,P);const geo=toGeo(A);useMesh(b,geo,MAT);meshes.push(b.mesh);
      b.fl=res.fl;b.ground=res.r.gmin;b.top=res.top;b.H=b.top-b.ground;b.h=b.top-res.r.Y;if(b.labelS)b.labelS.position.y=b.top+5;
      const n=geo.attributes.position.count/3;tris+=n;API.stats[d]={Y:+res.r.Y.toFixed(1),fl:res.fl,top:+res.top.toFixed(1),tris:n};}
    catch(e){console.warn("[NATSCI]",d,e);API.stats[d]="오류 "+String(e&&e.message||e);}}
  API.stats.tris=tris;API.stats.tex=S;API.stats.night=patched?"NightLights":"emissive";API.stats.draws=meshes.length;
  const tick=()=>{try{MAT.emissiveIntensity=nightK()*1.1;}catch(err){}};setInterval(tick,300);tick();
  API.material=MAT;API.ready=true;console.log("[NATSCI]",JSON.stringify(API.stats));}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&(window.BUILDINGS?BUILDINGS.ready||n>300:true)){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("NATSCI",f,{dong:"24"}):f)(()=>{try{build();}catch(e){console.warn("[NATSCI]",e);API.error=String(e&&e.stack||e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
