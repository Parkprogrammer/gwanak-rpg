/* 예술, 사범, 생활과학 구역 건물 (zone-arts.js), 2026-11-29 구역 건물 에셋 스레드
   나무위키 '서울대학교/관악캠퍼스/시설 목록' 사진(참고만, 픽셀은 쓰지 않음)을 보고 일반 상자로 있던 동을 절차 모델로 다시 짓는다.
   담당 동과 사진에서 본 특징
   - 미대 50, 51: 적갈색 벽돌 3~4층, 흰 틀 쌍창과 벽돌 기둥, 1층 아치 회랑(51). 52: 위층 벽돌 세로창, 아래 2개 층 크림색 미장, 흰 '52'.
     52-1: 벽돌에 깊이 들인 네모 창, '52-1'. 49 예술관연구동: 밝은 회색 석재 판, 네모 창, 꼭대기 유리 띠.
   - 음대 53: 짙은 갈색 벽돌과 세로 틈창, 유리 격자 한 칸. 54: 짙은 벽돌 덩어리, 위층 주황 세로 루버 띠, 1층 유리. 55: 창이 거의 없는 짙은 벽돌 상자, 흰 '55'.
   - 74 예술복합연구동: 노출 콘크리트(폼타이 점)와 깊은 세로창, 옥상 접힌 유리 지붕(프리즘), 옥상 난간.
   - 사범대 9, 10, 11: 흰 콘크리트 격자(층마다 내민 슬래브, 세로 핀) 안에 갈색 벽돌 허리벽과 창, 열린 계단실 칸, 'COLLEGE OF EDUCATION 11'.
     10-1 교육정보관: 흰 석재 판과 청록 유리 띠창, 필로티 입구. 12 사범교육협력센터: 흰 세로 핀과 유리, 1층 둥근 기둥 필로티.
     10, 12 옥상 정원(잔디, 나무 데크 길, 목재 정자). 13 과학교육관: 회색 판과 흰 슬래브, 녹색 유리 계단실.
     76 제4식당: 황갈색 벽돌, 2층 짙은 유리 띠창, 나무 띠, 1층 유리 상가. 76-1 주차건물: 흰 가로 철제 난간 층, 초록 철망 펜스(외곽선이 없어 76동 옆 빈 땅에 놓음).
     카페(111동 자리, 외곽선 'Caffè Pascucci'): 2층 유리와 세로 나무 루버, 벽돌 벽 한쪽, 짙은 처마. 간판은 '카페'(실존 상표 글자 안 씀).
   - 생활과학 222: 주황 벽돌과 흰 틀 띠창 7개 층, 한쪽은 회색 패널 띠창, 파란 '222'. 220: 2개 층 필로티 위 유리 커튼월, 회색 패널 끝벽, '220'.
     221: 주황 벽돌 띠창, 가운데 유리 계단실, 옥상 흰 틀 차양.
   - 박물관 70: 베이지 석재 판, 창 없는 벽, 1층 짙은 유리 입구와 캐노피, 꼭대기 짙은 띠, 세로 기획전 현수막(지어낸 문구).
   - 체육관 71: 큰 베이지 판 벽과 아래 띠, 입구 철골 트러스 캐노피. 인공암벽: 노란 홀드 벽과 회색 지붕(체육관 옆 빈 땅).
   - 학생회관 63(student-hall.js 를 대신함): 흰 패널과 흰 틀 띠창, 튀어나온 창 상자, 나무 판 입구 탑, 1층 상가.
   추정: 층수와 재료 배치는 사진 한 장씩만 보고 정했고, 사진에 안 보이는 면은 보이는 면의 규칙을 이어 붙였다. 외곽선은 campus.json(OSM) 그대로.
   방식: 텍스처는 캔버스 아틀라스 한 장(8 x 8 칸, 칸 = 한 칸 한 층, 표지 글자 포함, 내려받는 파일 0). 재질 하나(MeshStandard, 유리 칸만 반사).
     구역 묶음마다 메시 하나(미대 음대, 사범대, 생활과학 박물관, 체육관, 학생회관 = 그리기 호출 5). 각 동의 b.mesh 는 보이지 않는 재질로 두어
     클릭, 카드, 실내 진입, 이름표, 충돌(b.p)은 그대로. 부서지면(b.mesh.visible=false, b.collapsed) 그 동 정점만 접어 숨긴다.
     밤 창은 window.NightLights.patch(cells 8 x 8). 시야 안에서 숨기는 부품 없음.
   ?zarts=0 이면 끔(buildings.js 일반 상자, student-hall.js 로 돌아감).
   API: window.ZoneArts = { ready, off, owns(b), stats, meshes } */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const OWN=new Set(["49","50","51","52","52-1","53","54","55","74","9","10","10-1","11","12","13","76","222","220","221","70","71","63","71-2"]);// 140 은 zone-south.js 몫// 65 교수회관은 zone-natsci.js 몫
const PASC="Caffè Pascucci";
const NAMES=new Set([PASC,"체육문화교육연구동","미술대학"]);// 동 번호 없는 외곽선(이름으로)
const API=window.ZoneArts={ready:false,off:QS.get("zarts")==="0",stats:{},owns:b=>!API.off&&!!b&&!(b.dong==="70"&&window.Museum70&&!Museum70.off)&&(OWN.has(b.dong)||(!b.dong&&NAMES.has(b.name)))};
if(API.off)return;
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const LOW=MOBILE||(window.GFX&&GFX.tier==="low")||/[?&]gfx=low/.test(location.search);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=74;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const hash=(a,b,c)=>{let h=(a*73856093)^(b*19349663)^(c*83492791);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};
const hs=s=>{let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);};

/* ═════════ 아틀라스 칸 ═════════ */
const K={BRK_WIN:0,BRK:1,BRK_ARCH:2,BRK_SQ:3,BRK_SLIT:4,CREAM_WIN:5,DBRK:6,DBRK_SLIT:7,
  DBRK_SQ:8,LOUVER:9,STONE_W:10,STONE:11,GLASS:12,TEAL:13,SHOP:14,CONC:15,
  CONC_WIN:16,EDU:17,EDU_BRK:18,EDU_STAIR:19,GREY_WIN:20,OR_BAND:21,OR:22,GP_BAND:23,
  BEIGE:24,BEIGE_BAND:25,DGLASS:26,OCHRE:27,OCHRE_BAND:28,WOOD:29,PARK:30,YELLOW:31,
  WP_WIN:32,WP:33,FIN:34,METAL:35,SGRID:36,GSIS:37,PASC:38,GGLASS:39,
  T_WHITE:40,T_GREY:41,T_DARK:42,ROOF:43,GARDEN:44,PAVE:45,STEEL:46,SKY:47};
const SIGN0=48;// 48~63: 칸마다 위, 아래 두 표지 → 표지 번호 0~31
const SIGNS=[// [글자, 바탕, 글자색, 굵기, 세로?, 가로세로비(기본 2), 영어(?lang=en)]
 ["49","#d9d6cf","#5a5f66"],["50","#93604b","#f4efe6"],["51","#93604b","#f4efe6"],["52","#93604b","#f6f2ea"],["52-1","#6e4a3c","#f6f2ea",700,false,2.6],
 ["53","#5a4237","#f2ede4"],["54","#5a4237","#f2ede4"],["55","#4c382f","#f6f2ea"],["74","#b9b6ae","#3b3f44"],["9","#eeece6","#2e3238"],
 ["10","#eeece6","#2e3238"],["COLLEGE OF EDUCATION 11","#eeece6","#2a4a9a",700,false,12],["12","#eeece6","#2e3238"],["13","#e9e7e1","#2a4a9a"],["222","#c98a5e","#2a4fa8"],
 ["221","#eceae4","#2a4fa8"],["220","#d9dadb","#2a4fa8"],["10-1  사범대학 교육정보관","#eceae5","#33475f",700,false,9,"10-1  Education Information Hall"],["76","#a8774f","#f4efe6"],["학생회관","#eeeeea","#3a4450",700,false,3.5,"Student Union"],
 ["교수회관","#3d3a36","#e8e2d6",700,false,3.5,"Faculty Club"],["서울대학교박물관","#3a3632","#e9e1cf",700,false,14,"SNU Museum"],["체육관","#d8cbb5","#4a4038",700,false,3,"Gymnasium"],["카페","#2e2b28","#f0e6d0",700,false,2.2,"Cafe"],
 ["관악의 옛 그릇","#2a5aa8","#ffffff",700,true,5.3,"OLD BOWLS"],["SNU","#2a5aa8","#ffffff"],["140","#eeede8","#5d6670"],["63","#eeeeea","#3a4450"]];

const aspect=i=>SIGNS[i][5]||2;
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
function tileUV(t,fu,fv){const col=t&7,row=t>>3,e=0.012;return [(col+e+fu*(1-2*e))/8,1-(row+1)/8+(e+fv*(1-2*e))/8];}
function signUV(i,fu,fv){const t=SIGN0+(i>>1),top=!(i&1);return tileUV(t,fu,top?0.5+fv*0.5:fv*0.5);}

function atlas(S){
  const [c,g]=cv(S),[ce,ge]=cv(S/2),[cr,gr]=cv(S/4);
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,S/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,S/4);
  const TS=S/8,BW=3.6,FH=3.8,MX=TS/BW,MY=TS/FH;let x0=0,y0=0;
  const px=(xm)=>x0+xm*MX,py=(ym)=>y0+TS-ym*MY;
  const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(px(x),py(y+h),w*MX,h*MY);};
  const E=(x,y,w,h,col)=>{ge.fillStyle=col||"#ffe2b0";ge.fillRect(px(x)/2,py(y+h)/2,w*MX/2,h*MY/2);};
  const M=(x,y,w,h,ro,me)=>{gr.fillStyle=`rgb(0,${ro},${me})`;gr.fillRect(px(x)/4,py(y+h)/4,w*MX/4,h*MY/4);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:245;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*2,1+rnd()*2);}};
  const grime=(k)=>{const gd=g.createLinearGradient(0,y0,0,y0+TS);gd.addColorStop(0,`rgba(40,36,30,${0.10*k})`);gd.addColorStop(0.25,"rgba(40,36,30,0)");gd.addColorStop(1,`rgba(40,36,30,${0.06*k})`);g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);
    for(let i=0;i<5*k;i++){g.fillStyle=`rgba(50,44,38,${0.04+rnd()*0.05})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS*0.3,1+rnd()*2,TS*(0.2+rnd()*0.5));}};
  const tile=(t,fn)=>{x0=(t&7)*TS;y0=(t>>3)*TS;sd=1000+t*37;g.save();g.beginPath();g.rect(x0,y0,TS,TS);g.clip();fn();g.restore();};
  // 벽돌: pal = [[r,g,b,비율]...], 줄눈색, 단 높이 0.075m, 길이 0.23m
  const brick=(pal,mort,x,y,w,h)=>{x=x||0;y=y||0;w=w||BW;h=h||FH;R(x,y,w,h,mort);const ch=0.075,cw=0.23;
    for(let r=0,yy=y;yy<y+h;r++,yy+=ch){for(let xx=x-(r%2)*cw/2;xx<x+w;xx+=cw){let q=rnd(),p=pal[0];for(const pp of pal){if(q<pp[3]){p=pp;break;}q-=pp[3];}
      const k=0.88+rnd()*0.24;g.fillStyle=`rgb(${p[0]*k|0},${p[1]*k|0},${p[2]*k|0})`;const a=Math.max(xx,x),b=Math.min(xx+cw-0.012,x+w);if(b>a)g.fillRect(px(a),py(Math.min(yy+ch-0.012,y+h)),(b-a)*MX,(Math.min(ch-0.012,y+h-yy))*MY);}}};
  const panels=(col,pw,ph,seam,vr,x,y,w,h)=>{x=x||0;y=y||0;w=w||BW;h=h||FH;R(x,y,w,h,seam);const c0=new T.Color(col);
    for(let yy=y,r=0;yy<y+h-0.01;yy+=ph,r++)for(let xx=x-((r%2)?pw/2*(vr>1?1:0):0);xx<x+w;xx+=pw){const k=1+(rnd()-0.5)*(vr>1?0.08:vr*0.08);g.fillStyle=`rgb(${Math.min(255,c0.r*255*k)|0},${Math.min(255,c0.g*255*k)|0},${Math.min(255,c0.b*255*k)|0})`;
      const a=Math.max(xx,x),b=Math.min(xx+pw-0.02,x+w);if(b>a)g.fillRect(px(a)+0.5,py(Math.min(yy+ph-0.02,y+h)),(b-a)*MX-0.5,(Math.min(ph-0.02,y+h-yy))*MY);}};
  const conc=(col,ties)=>{R(0,0,BW,FH,col);for(let i=0;i<TS*TS/30;i++){const v=rnd()<0.5?60:240;g.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.05})`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*3,1+rnd()*3);}
    g.fillStyle="rgba(60,60,60,0.25)";for(let xx=0;xx<=BW;xx+=1.8)g.fillRect(px(xx),y0,1,TS);for(let yy=0;yy<=FH;yy+=0.9)g.fillRect(x0,py(yy),TS,1);
    if(ties){g.fillStyle="rgba(70,70,70,0.55)";for(let xx=0.3;xx<BW;xx+=0.6)for(let yy=0.22;yy<FH;yy+=0.45){g.beginPath();g.arc(px(xx),py(yy),Math.max(1,TS/130),0,7);g.fill();}}};
  // 창: o = {frame, ft, mull(세로 칸 수), tr(가로대 높이 배열, 창 아래 기준 m), glass(색 3개), depth(그늘), sill, lit, blind}
  const win=(x,y,w,h,o)=>{o=o||{};const ft=o.ft==null?0.07:o.ft,dp=o.depth==null?0.14:o.depth;
    if(o.sill!==false)R(x-0.06,y-0.08,w+0.12,0.08,o.sillCol||"#e3e0d8");
    const gc=o.glass||["#9fb6c2","#4f6873","#26343c"];const gd=g.createLinearGradient(0,py(y+h),0,py(y));gd.addColorStop(0,gc[0]);gd.addColorStop(0.45,gc[1]);gd.addColorStop(1,gc[2]);g.fillStyle=gd;g.fillRect(px(x),py(y+h),w*MX,h*MY);
    M(x,y,w,h,28,120);
    if(o.blind!==false&&rnd()<0.55){g.fillStyle=`rgba(${222+rnd()*30|0},${216+rnd()*25|0},${200+rnd()*20|0},0.78)`;g.fillRect(px(x),py(y+h),w*MX,h*MY*(0.15+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.13)";g.fillRect(px(x+w*0.1),py(y+h)+2,w*MX*0.16,h*MY*0.6);
    if(dp>0){g.fillStyle=`rgba(0,0,0,${0.3+dp})`;g.fillRect(px(x),py(y+h),w*MX,dp*MY);g.fillRect(px(x),py(y+h),dp*MX*0.8,h*MY);}
    const fc=o.frame||"#e9e7e1";g.fillStyle=fc;const n=o.mull||1;
    for(let i=0;i<=n;i++){const xx=x+w*i/n;g.fillRect(px(xx)-ft*MX/2,py(y+h),ft*MX,h*MY);}
    g.fillRect(px(x),py(y+h),w*MX,ft*MY);g.fillRect(px(x),py(y)-ft*MY,w*MX,ft*MY);
    for(const t of (o.tr||[]))g.fillRect(px(x),py(y+t)-ft*MY/2,w*MX,ft*MY);
    if(o.lit!==false)E(x+ft,y+ft,w-2*ft,h-2*ft,o.ecol||"#ffe0ac");};
  /* ── 미대 벽돌(적갈색) ── */
  const PA=[[150,92,72,0.5],[132,80,62,0.3],[166,108,86,0.15],[112,66,52,0.05]],MA="#b7a597";
  const PD=[[92,66,54,0.5],[80,56,46,0.3],[106,78,64,0.15],[66,48,40,0.05]],MD="#7d6d62";
  tile(K.BRK_WIN,()=>{brick(PA,MA);win(0.55,1.0,2.5,1.75,{mull:2,tr:[1.25],frame:"#dfdcd4",ft:0.08});R(0.45,0.84,2.7,0.16,"#d8d2c6");grime(1);});
  tile(K.BRK,()=>{brick(PA,MA);grime(1);});
  tile(K.BRK_ARCH,()=>{brick(PA,MA);g.fillStyle="#2d2622";g.beginPath();const cx=px(1.8),r=1.15*MX;g.moveTo(px(0.65),py(0));g.lineTo(px(0.65),py(2.2));g.ellipse(cx,py(2.2),r,1.0*MY,0,Math.PI,0);g.lineTo(px(2.95),py(0));g.closePath();g.fill();
    g.fillStyle="rgba(255,240,210,0.08)";g.fillRect(px(0.9),py(1.6),2.0*MX,1.6*MY);win(1.15,0,1.3,2.0,{mull:2,frame:"#3b3a38",sill:false,depth:0.05,glass:["#5c6a70","#38454b","#222a2e"]});
    g.strokeStyle="#d8d2c6";g.lineWidth=Math.max(1,0.1*MX);g.beginPath();g.ellipse(cx,py(2.2),r+0.05*MX,1.05*MY,0,Math.PI,0);g.stroke();grime(1.2);});
  tile(K.BRK_SQ,()=>{brick(PA,MA);win(1.0,1.1,1.5,1.45,{mull:2,frame:"#3a3a3a",ft:0.06,depth:0.3,sill:false});grime(1);});
  tile(K.BRK_SLIT,()=>{brick(PA,MA);win(1.45,0.7,0.7,2.4,{mull:1,frame:"#3a3a3a",ft:0.05,depth:0.25,sill:false});grime(1);});
  tile(K.CREAM_WIN,()=>{R(0,0,BW,FH,"#e3d5ad");noise(TS*TS/40,0.05);win(0.75,1.0,2.1,1.5,{mull:2,frame:"#3a3d40",ft:0.06,sill:false,depth:0.2});R(0,FH-0.14,BW,0.14,"#d1c39b");grime(0.8);});
  /* ── 음대 짙은 벽돌 ── */
  tile(K.DBRK,()=>{brick(PD,MD);grime(0.6);});
  tile(K.DBRK_SLIT,()=>{brick(PD,MD);win(1.5,0.4,0.6,3.0,{mull:1,frame:"#2c2c2c",ft:0.05,depth:0.3,sill:false});grime(0.6);});
  tile(K.DBRK_SQ,()=>{brick(PD,MD);win(1.2,1.5,1.2,1.2,{mull:1,frame:"#2c2c2c",ft:0.05,depth:0.3,sill:false});grime(0.6);});
  tile(K.LOUVER,()=>{win(0,0.4,BW,3.1,{mull:1,frame:"#4a4a4a",sill:false,depth:0});R(0,0,BW,0.4,"#6d5a50");R(0,3.5,BW,0.3,"#6d5a50");
    for(let xx=0.1;xx<BW;xx+=0.45){R(xx,0.4,0.2,3.1,"#b34e2e");R(xx+0.15,0.4,0.05,3.1,"#7e3520");M(xx,0.4,0.2,3.1,150,40);}grime(0.5);});
  /* ── 석재, 유리 ── */
  tile(K.STONE_W,()=>{panels("#d9d6cf",1.2,0.95,"#b8b5ae",0.6);win(0.6,1.0,2.4,1.7,{mull:2,frame:"#7c8187",ft:0.06,sill:false,depth:0.18,glass:["#a9bfcb","#5b7482","#2c3a42"]});grime(0.7);});
  tile(K.STONE,()=>{panels("#d9d6cf",1.2,0.95,"#b8b5ae",0.6);grime(0.7);});
  tile(K.GLASS,()=>{win(0,0,BW,FH,{mull:3,frame:"#9aa3aa",ft:0.06,sill:false,depth:0,tr:[0.9],glass:["#b4cfdd","#6f8fa3","#3a5160"],blind:true});R(0,0,BW,0.9,"rgba(70,85,95,0.55)");M(0,0,BW,0.9,90,140);});
  tile(K.TEAL,()=>{panels("#e6e4de",1.8,0.95,"#c3c0b9",0.5);win(0.15,1.05,3.3,1.6,{mull:3,frame:"#cfd3d4",ft:0.06,sill:false,depth:0.1,glass:["#a6d6d2","#4f9a96","#2a5d5b"]});grime(0.5);});
  tile(K.SHOP,()=>{R(0,0,BW,FH,"#3d4144");win(0.08,0.1,BW-0.16,FH-0.5,{mull:2,frame:"#2f3236",ft:0.07,sill:false,depth:0,tr:[2.5],glass:["#8aa0a8","#4c5d64","#2a3337"],ecol:"#fff0d2"});
    g.fillStyle="rgba(255,236,200,0.10)";g.fillRect(px(0.2),py(2.3),(BW-0.4)*MX,2.1*MY);R(0,FH-0.4,BW,0.4,"#5a5f63");});
  tile(K.CONC,()=>{conc("#c4c1ba",true);grime(1.1);});
  tile(K.CONC_WIN,()=>{conc("#c4c1ba",true);win(1.3,0.6,1.0,2.8,{mull:1,frame:"#2a2a2a",ft:0.05,depth:0.4,sill:false});grime(1.1);});
  /* ── 사범대 격자 ── */
  const frameEdu=()=>{R(0,0,0.38,FH,"#efede7");R(BW-0.38,0,0.38,FH,"#efede7");R(0,FH-0.32,BW,0.32,"#f1efe9");g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(px(0.38),py(FH-0.32),3,(FH-0.32)*MY);g.fillRect(px(0.38),py(FH-0.32),(BW-0.76)*MX,3);};
  const PE=[[118,76,58,0.5],[104,66,50,0.3],[132,88,68,0.2]],ME="#a59486";
  tile(K.EDU,()=>{brick(PE,ME,0.38,0,BW-0.76,1.05);win(0.38,1.05,BW-0.76,2.35,{mull:2,frame:"#e9e7e1",ft:0.07,sill:true,depth:0.12});frameEdu();grime(1.2);});
  tile(K.EDU_BRK,()=>{brick(PE,ME);frameEdu();grime(1.2);});
  tile(K.EDU_STAIR,()=>{R(0,0,BW,FH,"#1f2224");g.fillStyle="#3b3f42";g.beginPath();g.moveTo(px(0.4),py(0));g.lineTo(px(3.2),py(1.9));g.lineTo(px(3.2),py(2.2));g.lineTo(px(0.4),py(0.3));g.fill();
    R(0.38,1.0,BW-0.76,0.06,"#efede7");R(0.38,0.0,BW-0.76,0.06,"#efede7");for(let xx=0.5;xx<BW-0.4;xx+=0.25)R(xx,0.06,0.03,0.94,"#d9d7d1");E(0.6,1.4,2.4,1.6,"#7d6a4a");frameEdu();grime(1);});
  tile(K.GREY_WIN,()=>{panels("#b9bcbd",0.6,0.3,"#a0a3a4",0.6);win(0.45,0.95,2.7,1.8,{mull:2,frame:"#e7e6e2",ft:0.08,depth:0.15});grime(1);});
  /* ── 생활과학 ── */
  const PO=[[201,138,94,0.5],[190,124,82,0.3],[214,152,108,0.2]],MO="#d8c7b4";
  tile(K.OR_BAND,()=>{brick(PO,MO);R(0,0.85,BW,1.9,"#f1efe9");win(0.12,0.95,BW-0.24,1.7,{mull:2,frame:"#f2f1ec",ft:0.08,sill:false,depth:0.08,glass:["#b6cbd8","#6886a0","#344a5c"]});grime(0.6);});
  tile(K.OR,()=>{brick(PO,MO);R(0,FH-0.18,BW,0.18,"#e9e4da");grime(0.6);});
  tile(K.GP_BAND,()=>{panels("#cdd0d2",1.2,0.6,"#b3b6b8",0.4);win(0.08,1.0,BW-0.16,1.6,{mull:3,frame:"#e8e9e8",ft:0.06,sill:false,depth:0.06,glass:["#b6cbd8","#6886a0","#344a5c"]});grime(0.5);});
  /* ── 박물관, 체육관 ── */
  tile(K.BEIGE,()=>{panels("#dccfb9",0.9,0.6,"#c2b49d",2);noise(TS*TS/30,0.04);grime(0.7);});
  tile(K.BEIGE_BAND,()=>{panels("#d4c6ae",0.9,0.6,"#bcae96",2);R(0,1.9,BW,0.35,"#a89a84");R(0,1.9,BW,0.08,"#8a7e6c");grime(0.9);});
  tile(K.DGLASS,()=>{win(0,0,BW,FH,{mull:2,frame:"#2c2e30",ft:0.08,sill:false,depth:0,tr:[2.7],glass:["#55646b","#2f3a40","#1b2226"]});});
  /* ── 제4식당, 주차, 암벽 ── */
  const PH=[[168,119,79,0.5],[150,104,68,0.3],[184,134,92,0.2]],MH="#c8b69c";
  tile(K.OCHRE,()=>{brick(PH,MH);grime(0.8);});
  tile(K.OCHRE_BAND,()=>{brick(PH,MH,0,0,BW,0.6);win(0,0.6,BW,2.6,{mull:3,frame:"#d9d6ce",ft:0.06,sill:false,depth:0.1,glass:["#6f7f86","#3a464c","#1f272b"]});brick(PH,MH,0,3.2,BW,0.6);grime(0.8);});
  tile(K.WOOD,()=>{R(0,0,BW,FH,"#8a5a36");for(let xx=0;xx<BW;xx+=0.16){const k=0.8+rnd()*0.4;g.fillStyle=`rgb(${150*k|0},${100*k|0},${62*k|0})`;g.fillRect(px(xx),y0,0.13*MX,TS);}M(0,0,BW,FH,200,0);grime(0.5);});
  tile(K.PARK,()=>{R(0,0,BW,FH,"#26292b");g.fillStyle="rgba(255,255,255,0.05)";g.fillRect(x0,py(FH),TS,1.2*MY);E(0.3,3.1,3.0,0.4,"#d8e2ea");
    R(0,0,BW,0.42,"#c9cac6");R(0,0.36,BW,0.06,"#a9aaa6");for(let yy=0.62;yy<2.85;yy+=0.3)R(0,yy,BW,0.09,"#f0f0ec");for(let xx=0.1;xx<BW;xx+=1.8)R(xx,0.42,0.09,2.5,"#e4e4e0");M(0,0.42,BW,2.5,120,160);}); // 열린 주차층: 아래 슬래브 끝, 흰 가로 철제 난간(사진 075)
  tile(K.YELLOW,()=>{R(0,0,BW,FH,"#f0c419");for(let i=0;i<70;i++){const c=["#2f2f2f","#3a6","#c33","#36c","#7a4a2a"][i%5];g.fillStyle=c;g.beginPath();g.arc(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*TS/70,0,7);g.fill();}
    g.fillStyle="rgba(140,100,0,0.25)";for(let xx=0.9;xx<BW;xx+=0.9)g.fillRect(px(xx),y0,1,TS);});
  /* ── 학생회관, 교수회관, 카페 ── */
  tile(K.WP_WIN,()=>{panels("#ecebe7",1.2,0.95,"#d0cfca",0.4);win(0.2,1.0,3.2,1.65,{mull:3,frame:"#f6f6f3",ft:0.09,sill:false,depth:0.1,glass:["#b0c6d2","#62818f","#2e3f48"]});grime(0.4);});
  tile(K.WP,()=>{panels("#ecebe7",1.2,0.95,"#d0cfca",0.4);grime(0.4);});
  tile(K.FIN,()=>{win(0,0,BW,FH,{mull:3,frame:"#d6d8d8",ft:0.05,sill:false,depth:0,tr:[1.0],glass:["#b2c7d2","#6a8796","#33454e"]});R(0,FH-0.35,BW,0.35,"#f0efea");});
  tile(K.METAL,()=>{const gd=g.createLinearGradient(x0,0,x0+TS,0);gd.addColorStop(0,"#c9ced3");gd.addColorStop(0.5,"#e9ecef");gd.addColorStop(1,"#bfc5cb");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);
    for(let xx=0;xx<BW;xx+=0.45){R(xx,0,0.04,FH,"#9aa2aa");R(xx+0.04,0,0.03,FH,"#f6f8fa");}M(0,0,BW,FH,120,110);grime(0.3);});// 은색 금속 지붕 줄눈(사진 108)
  tile(K.SGRID,()=>{panels("#c9c5bd",1.2,0.95,"#aaa69e",0.5);for(const xx of [0.35,1.55,2.75])win(xx,0.5,0.55,3.0,{mull:1,frame:"#3a3d40",ft:0.05,sill:false,depth:0.25,glass:["#8fa6b2","#4a5f6a","#26323a"]});grime(0.6);});// 71-1: 석재 격자와 세로 긴 창(사진 107)
  tile(K.GSIS,()=>{panels("#e9e8e3",1.8,1.27,"#cfcdc7",0.4);R(1.7,0,0.14,FH,"#2f5aa8");R(0,2.3,BW,0.12,"#2f5aa8");grime(0.5);});// 140-1: 흰 판에 파란 십자 띠(사진 097)
  tile(K.PASC,()=>{win(0,0,BW,FH,{mull:2,frame:"#9aa0a3",ft:0.05,sill:false,depth:0,glass:["#c3d2da","#87a0ac","#4f6570"]});for(let xx=0.05;xx<BW;xx+=0.32)R(xx,0.3,0.12,3.3,"#9a7650");R(0,FH-0.3,BW,0.3,"#8c9194");});
  tile(K.GGLASS,()=>{win(0,0,BW,FH,{mull:2,frame:"#e0e3e0",ft:0.07,sill:false,depth:0,tr:[1.9],glass:["#9fd0ad","#4f9c6a","#2a5e3d"]});});
  /* ── 마감, 지붕 ── */
  tile(K.T_WHITE,()=>{R(0,0,BW,FH,"#ecebe6");noise(TS*TS/30,0.05);M(0,0,BW,FH,225,0);});
  tile(K.T_GREY,()=>{R(0,0,BW,FH,"#a9aaa7");noise(TS*TS/30,0.06);M(0,0,BW,FH,225,0);});
  tile(K.T_DARK,()=>{R(0,0,BW,FH,"#47433f");noise(TS*TS/30,0.06);M(0,0,BW,FH,140,60);});
  tile(K.ROOF,()=>{R(0,0,BW,FH,"#8f908c");for(let xx=0;xx<BW;xx+=0.9)R(xx,0,0.03,FH,"#7b7c78");noise(TS*TS/10,0.08);});
  tile(K.GARDEN,()=>{R(0,0,BW,FH,"#6f8c45");for(let i=0;i<TS*TS/14;i++){g.fillStyle=`rgba(${70+rnd()*70|0},${110+rnd()*60|0},${40+rnd()*30|0},0.7)`;g.fillRect(x0+rnd()*TS,y0+rnd()*TS,1+rnd()*2,1+rnd()*3);}
    for(let i=0;i<6;i++){g.fillStyle=["#d6c25a","#c87fa0","#e9e4d0"][i%3];g.beginPath();g.arc(x0+rnd()*TS,y0+rnd()*TS,1.5+rnd()*2,0,7);g.fill();}});
  tile(K.PAVE,()=>{R(0,0,BW,FH,"#bdb9b1");for(let xx=0;xx<BW;xx+=0.6)R(xx,0,0.02,FH,"#a29e96");for(let yy=0;yy<FH;yy+=0.3)R(0,yy,BW,0.02,"#a29e96");noise(TS*TS/20,0.06);});
  tile(K.STEEL,()=>{const gd=g.createLinearGradient(x0,y0,x0+TS,y0+TS);gd.addColorStop(0,"#e8eaec");gd.addColorStop(0.5,"#b4b9be");gd.addColorStop(1,"#dde0e3");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);M(0,0,BW,FH,70,230);});
  tile(K.SKY,()=>{const gd=g.createLinearGradient(0,y0,0,y0+TS);gd.addColorStop(0,"#d4e6ee");gd.addColorStop(1,"#7ea1b2");g.fillStyle=gd;g.fillRect(x0,y0,TS,TS);g.fillStyle="#e6eaec";for(let xx=0;xx<=BW;xx+=1.2)g.fillRect(px(xx)-1,y0,2,TS);g.fillRect(x0,py(1.9)-1,TS,2);M(0,0,BW,FH,18,170);});
  /* ── 표지 ── */
  const EN=!!(window.I18N&&I18N.lang==="en");
  SIGNS.forEach((s0,i)=>{const s=EN&&s0[6]?[s0[6]].concat(s0.slice(1)):s0;const t=SIGN0+(i>>1),top=!(i&1);x0=(t&7)*TS;y0=(t>>3)*TS+(top?0:TS/2);const W=TS,H=TS/2;
    g.fillStyle=s[1];g.fillRect(x0,y0,W,H);g.fillStyle=s[2];g.textAlign="center";g.textBaseline="middle";
    const A2=s[5]||2,k=2/A2;
    if(s[4]){// 세로 현수막: 글자를 바로 세워 위에서 아래로(vSign 이 칸을 90도 돌려 붙임)
      const ch=[...s[0]].filter(q=>q!==" "),n=ch.length,fs=Math.min(H*0.72,(W/n)/k*0.86);g.font=`${s[3]||700} ${fs|0}px 'Noto Sans KR',sans-serif`;
      ch.forEach((q,j)=>{g.save();g.translate(x0+W-(j+0.5)*W/n,y0+H/2);g.rotate(Math.PI/2);g.scale(1,k);g.fillText(q,0,0);g.restore();});}
    else{g.font=`${s[3]||700} ${H*0.62|0}px 'Noto Sans KR',Arial,sans-serif`;const tw=g.measureText(s[0]).width;g.save();g.translate(x0+W/2,y0+H/2);g.scale(k*Math.min(1,W*0.92/(tw*k)),1);g.fillText(s[0],0,H*0.03);g.restore();}
    gr.fillStyle="rgb(0,200,0)";gr.fillRect(x0/4,y0/4,W/4,H/4);});
  const tx=(cnv,srgb)=>{const t=new T.CanvasTexture(cnv);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  return {map:tx(c,true),emi:tx(ce,true),rm:tx(cr,false)};}

/* ═════════ 지오메트리 도우미 ═════════ */
function Acc(){return {p:[],n:[],u:[],c:[]};}
function vtx(A,q){A.p.push(q[0],q[1],q[2]);A.n.push(q[3],q[4],q[5]);A.u.push(q[6],q[7]);A.c.push(q[8],q[8],q[8]);}
function tri(A,a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*a[3]+ny*a[4]+nz*a[5]<0){vtx(A,a);vtx(A,c);vtx(A,b);}else{vtx(A,a);vtx(A,b);vtx(A,c);}}
function quad(A,a,b,c,d){tri(A,a,b,c);tri(A,a,c,d);}
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function segDist(px,pz,a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function area(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];s+=a[0]*c[1]-c[0]*a[1];}return s/2;}
function clean(p){const o=[];for(const q of p){const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>0.25)o.push([q[0],q[1]]);}
  if(o.length>2&&Math.hypot(o[0][0]-o[o.length-1][0],o[0][1]-o[o.length-1][1])<0.25)o.pop();
  // 거의 일직선인 점 빼기
  for(let k=0;k<3;k++)for(let i=o.length-1;i>=0&&o.length>3;i--){const a=o[(i-1+o.length)%o.length],b=o[i],c=o[(i+1)%o.length];const cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);const L=Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1])||1;if(Math.abs(cr/L)<0.02)o.splice(i,1);}
  return o;}
// 바깥 법선: area>0(x-z 평면 반시계)이면 진행 방향 오른쪽 (dz,-dx) 가 바깥
function edgeN(a,c,ccw){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;const n=[(c[1]-a[1])/L,-(c[0]-a[0])/L];return ccw?n:[-n[0],-n[1]];}
function offsetPoly(P,d){const ccw=area(P)>0,n=P.length,out=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];const n1=edgeN(a,b,ccw),n2=edgeN(b,c,ccw);let mx=n1[0]+n2[0],mz=n1[1]+n2[1];const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;
    const k=clamp(1/Math.max(0.3,mx*n1[0]+mz*n1[1]),1,3);out.push([b[0]+mx*d*k,b[1]+mz*d*k]);}return out;}

/* ═════════ 지을 것 ═════════ */
let G=null,gh=null;
function shadeK(n){return 0.84+0.16*Math.abs(n[0]);}// 동서 면 조금 밝게(굽는 빛)
// 칸 하나: 벽 면 사각(a→c 가로, y0~y1), 칸 t 의 fu 범위
function wallQ(A,a,c,n,ya0,yc0,y1,t,fu0,fu1,fv0,k){const V=(p,y,fu,fv)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],n[0],0,n[1],uv[0],uv[1],k];};
  quad(A,V(a,ya0,fu0,fv0),V(c,yc0,fu1,fv0),V(c,y1,fu1,1),V(a,y1,fu0,1));}
// 상자: 바닥 중심 q, y0, 크기 w(가로, ry 방향) h d, 면마다 칸 t
function box(A,q,y0,w,h,d,ry,t,k,tTop){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(lx,ly,lz)=>[q[0]+lx*cs-lz*sn,y0+ly,q[1]+lx*sn+lz*cs];
  const F=[[[1,0,0],[[w/2,0,-d/2],[w/2,0,d/2],[w/2,h,d/2],[w/2,h,-d/2]],d],[[-1,0,0],[[-w/2,0,d/2],[-w/2,0,-d/2],[-w/2,h,-d/2],[-w/2,h,d/2]],d],
    [[0,0,1],[[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,d/2],[w/2,h,d/2]],w],[[0,0,-1],[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,h,-d/2],[-w/2,h,-d/2]],w],
    [[0,1,0],[[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]],w],[[0,-1,0],[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]],w]];
  const UVQ=[[0,0],[1,0],[1,1],[0,1]];
  for(const [n,vs] of F){const nw=[n[0]*cs-n[2]*sn,n[1],n[0]*sn+n[2]*cs];const tt=n[1]>0&&tTop!=null?tTop:t;
    const L=vs.map((v,i)=>{const p=P(v[0],v[1],v[2]);const uv=tileUV(tt,UVQ[i][0],UVQ[i][1]);return [p[0],p[1],p[2],nw[0],nw[1],nw[2],uv[0],uv[1],(k||1)*(n[1]>0?1:n[1]<0?0.55:shadeK(nw))];});quad(A,L[0],L[1],L[2],L[3]);}}
// 두 점 사이 상자(보, 난간)
function beam(A,a,c,y0,h,d,t,k){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)return;box(A,[(a[0]+c[0])/2,(a[1]+c[1])/2],y0,L,h,d,Math.atan2(c[1]-a[1],c[0]-a[0]),t,k);}
function cyl(A,x,z,y0,y1,r,seg,t,k){for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;const p0=[x+Math.cos(a0)*r,z+Math.sin(a0)*r],p1=[x+Math.cos(a1)*r,z+Math.sin(a1)*r];
    const n=[Math.cos((a0+a1)/2),Math.sin((a0+a1)/2)];wallQ(A,p0,p1,n,y0,y0,y1,t,i/seg,(i+1)/seg,0,(k||1)*shadeK(n));}}
// 다각형 바닥, 지붕(위를 보는 면). 칸 t 를 2.5m 마다 되풀이하지 않고 세계 좌표로 칸 안에 접어 넣음
function flat(A,P,y,t,k,down){let ix;try{ix=T.ShapeUtils.triangulateShape(P.map(v=>new T.Vector2(v[0],v[1])),[]);}catch(e){return;}
  for(const [i,j,l] of ix){const V=v=>{const uv=tileUV(t,((v[0]/7)%1+1)%1,((v[1]/7)%1+1)%1);return [v[0],y,v[1],0,down?-1:1,0,uv[0],uv[1],k||0.9];};tri(A,V(P[i]),V(P[j]),V(P[l]));}}
// 테두리 띠(파라펫, 슬래브): 다각형 바깥으로 d, y0~y1. 위면은 안쪽 in 까지, 안쪽 면(파라펫이면 yr 부터)
function ring(A,P,d,y0,y1,t,yr,inner){const Q=offsetPoly(P,d),I=offsetPoly(P,-(inner||0.3)),ccw=area(P)>0,n=P.length;
  for(let i=0;i<n;i++){const j=(i+1)%n;const no=edgeN(P[i],P[j],ccw);const L=Math.hypot(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1]);const fu1=clamp(L/3.6,0.2,1);
    const V=(p,y,nx,ny,nz,fu,fv,k)=>{const uv=tileUV(t,fu,fv);return [p[0],y,p[1],nx,ny,nz,uv[0],uv[1],k];};const sk=shadeK(no);
    quad(A,V(Q[i],y0,no[0],0,no[1],0,0,sk),V(Q[j],y0,no[0],0,no[1],fu1,0,sk),V(Q[j],y1,no[0],0,no[1],fu1,1,sk),V(Q[i],y1,no[0],0,no[1],0,1,sk));
    if(yr!=null){quad(A,V(I[i],y1,0,1,0,0,0,1),V(I[j],y1,0,1,0,fu1,0,1),V(Q[j],y1,0,1,0,fu1,1,1),V(Q[i],y1,0,1,0,0,1,1));
      quad(A,V(I[i],yr,-no[0],0,-no[1],0,0,0.75),V(I[j],yr,-no[0],0,-no[1],fu1,0,0.75),V(I[j],y1,-no[0],0,-no[1],fu1,1,0.75),V(I[i],y1,-no[0],0,-no[1],0,1,0.75));}
    else{quad(A,V(P[i],y1,0,1,0,0,0,1),V(P[j],y1,0,1,0,fu1,0,1),V(Q[j],y1,0,1,0,fu1,1,1),V(Q[i],y1,0,1,0,0,1,1));}
    if(d>0.02)quad(A,V(P[i],y0,0,-1,0,0,0,0.5),V(Q[i],y0,0,-1,0,0,1,0.5),V(Q[j],y0,0,-1,0,fu1,1,0.5),V(P[j],y0,0,-1,0,fu1,0,0.5));}}
// 표지 판: 면 위 c, 바깥 n, 아래 y, 폭 w 높이 h, 표지 번호 i(두께 0.08)
function sign(A,c,n,y,w,h,i){if(h==null)h=w/aspect(i);const r=[n[1],-n[0]],o=0.12;
  const Q=(dx,dy,fu,fv)=>{const uv=signUV(i,fu,fv);return [c[0]+r[0]*dx+n[0]*o,y+dy,c[1]+r[1]*dx+n[1]*o,n[0],0,n[1],uv[0],uv[1],1];};
  // 밖에서 볼 때 오른쪽 = r 이라 fu 0 을 왼쪽(-r)에
  quad(A,Q(-w/2,0,0,0),Q(w/2,0,1,0),Q(w/2,h,1,1),Q(-w/2,h,0,1));}
function vSign(A,c,n,y,w,h,i){const r=[n[1],-n[0]],o=0.25;// 세로 현수막: 표지 칸을 90도 돌려 붙임
  const Q=(dx,dy,fu,fv)=>{const uv=signUV(i,fu,fv);return [c[0]+r[0]*dx+n[0]*o,y+dy,c[1]+r[1]*dx+n[1]*o,n[0],0,n[1],uv[0],uv[1],1];};
  quad(A,Q(w/2,0,0,0),Q(-w/2,0,0,1),Q(-w/2,h,1,1),Q(w/2,h,1,0));}// 화면 위 = 칸 +x, 화면 오른쪽 = 칸 아래

/* ── 동 하나 짓기 ──
   s = { nf, fh, bay, tile(ctx)->칸, lower(ctx)->칸, par:{h,d,t}, slab:{d,t,h}, fin:{d,w,t,every}, pil:{f,inset,r,t,every,wall}, roof, extra(ctx) }
   ctx = { e:{a,c,L,n,i,front}, k, nb, f, md, h(난수), nf } */
function buildOne(A,b,s){
  const P0=clean(b.p);if(P0.length<3)return null;const P=P0,ccw=area(P)>0;
  const nf=s.nf,FH=s.fh||3.9,BAYW=s.bay||3.6;
  let gmin=1e9,gmax=-1e9;for(const v of P){const h=gh(v[0],v[1]);gmin=Math.min(gmin,h);gmax=Math.max(gmax,h);}
  const door=b.door!=null&&G.NODES&&G.NODES[b.door]?G.NODES[b.door]:null;
  let Y0=gmax+0.1;if(door&&!s.useMax){const gd=gh(door[0],door[1]);Y0=clamp(gd+0.15,gmin+0.1,gmax+0.1);}
  if(s.y0off)Y0+=s.y0off;
  const FMIN=-Math.max(0,Math.ceil((Y0-(gmin-0.6))/FH-0.02));
  // 앞 변: 문에 가장 가까운 긴 변
  let front=0,bd=1e9;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<6)continue;const d=door?segDist(door[0],door[1],a,c):-L;if(d<bd){bd=d;front=i;}}
  const ctx0={P,Y0,FH,nf,front,b,door};
  const pil=s.pil;let PI=null;if(pil){PI=offsetPoly(P,-pil.inset);if(Math.abs(area(PI))<Math.abs(area(P))*0.45)PI=null;}
  const yPil=PI?Y0+pil.f*FH:Y0;
  let nq=0;
  const drawWalls=(Pw,fa,fb,inner)=>{const cc=area(Pw)>0;
    for(let i=0;i<Pw.length;i++){const a=Pw[i],c=Pw[(i+1)%Pw.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.2)continue;const n=edgeN(a,c,cc);
      const nb=Math.max(1,Math.round(L/BAYW));const e={a,c,L,n,i,front:i===front,inner};const sk=shadeK(n)*(s.k||1);
      for(let k=0;k<nb;k++){const t0=k/nb,t1=(k+1)/nb;const pa=[a[0]+(c[0]-a[0])*t0,a[1]+(c[1]-a[1])*t0],pc=[a[0]+(c[0]-a[0])*t1,a[1]+(c[1]-a[1])*t1];
        const md=[(pa[0]+pc[0])/2,(pa[1]+pc[1])/2];const ga=gh(pa[0]+n[0]*0.6,pa[1]+n[1]*0.6),gc=gh(pc[0]+n[0]*0.6,pc[1]+n[1]*0.6);
        for(let f=fa;f<fb;f++){const y0=Y0+f*FH,y1=y0+FH;const ba=Math.max(y0,ga-0.6),bc=Math.max(y0,gc-0.6);if(ba>=y1-0.02&&bc>=y1-0.02)continue;
          const cx=Object.assign({e,k,nb,f,md,h:hash(hs(b.dong||b.name)+i,k,f+9),hb:hash(hs(b.dong||b.name)+i,k,3)},ctx0);
          let t=f<0?(s.lower?s.lower(cx):K.T_GREY):s.tile(cx);if(t<0)continue;
          wallQ(A,pa,pc,n,Math.min(ba,y1),Math.min(bc,y1),y1,t,0,1,0,sk*(f<=0?0.93:1));
          // 땅에 걸친 칸: 칸 무늬가 잘려 보이지 않게 아래 끝까지 이어 붙이기는 생략(지면 0.6m 아래까지 묻힘)
          nq++;}}}};
  if(PI){drawWalls(P,FMIN,0,false);drawWalls(PI,0,pil.f,true);drawWalls(P,pil.f,nf,false);
    // 필로티 천장
    const Q=PI,n=P.length;for(let i=0;i<n;i++){const j=(i+1)%n;const V=(p,fu,fv)=>{const uv=tileUV(K.T_WHITE,fu,fv);return [p[0],yPil,p[1],0,-1,0,uv[0],uv[1],0.62];};quad(A,V(P[i],0,0),V(Q[i],0,1),V(Q[j],1,1),V(P[j],1,0));}
    // 기둥: 바깥 변 칸 경계마다(every 칸)
    for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nb=Math.max(1,Math.round(L/BAYW));const ne=edgeN(a,c,ccw);
      for(let k=0;k<nb;k+=(pil.every||2)){const t0=k/nb;const p=[a[0]+(c[0]-a[0])*t0-ne[0]*0.5,a[1]+(c[1]-a[1])*t0-ne[1]*0.5];const g0=gh(p[0],p[1]);if(g0>yPil-0.5)continue;
        if(pil.round)cyl(A,p[0],p[1],g0-0.4,yPil,pil.r||0.4,10,pil.t||K.T_WHITE,1);else box(A,p,g0-0.4,(pil.r||0.4)*2,yPil-g0+0.4,(pil.r||0.4)*2,Math.atan2(c[1]-a[1],c[0]-a[0]),pil.t||K.T_WHITE,1);}}}
  else drawWalls(P,FMIN,nf,false);
  const YT=Y0+nf*FH;
  // 층 슬래브 띠
  if(s.slab){for(let f=1;f<nf;f++)ring(A,P,s.slab.d,Y0+f*FH-s.slab.h,Y0+f*FH,s.slab.t,null,0.01);}
  // 세로 핀
  if(s.fin){const fn=s.fin;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<(fn.minL||6))continue;const nb=Math.max(1,Math.round(L/BAYW));const n=edgeN(a,c,ccw);const ry=Math.atan2(c[1]-a[1],c[0]-a[0]);
      for(let k=1;k<nb;k+=(fn.every||1)){const t0=k/nb;const p=[a[0]+(c[0]-a[0])*t0+n[0]*fn.d/2,a[1]+(c[1]-a[1])*t0+n[1]*fn.d/2];const yb=Math.max(Y0+(fn.f0||0)*FH,gh(p[0],p[1])-0.3);box(A,p,yb,fn.w,YT-yb+(fn.up||0),fn.d,ry,fn.t,1);}}}
  // 파라펫, 지붕
  const par=s.par||{h:0.9,d:0.15,t:K.T_WHITE};
  ring(A,P,par.d,YT,YT+par.h,par.t,YT+0.15,0.3);
  flat(A,offsetPoly(P,-0.3),YT+0.15,s.roof!=null?s.roof:K.ROOF,0.92);
  const cx={P,Y0,YT,FH,nf,front,b,door,PI,ccw,gmin,gmax,FMIN,parH:par.h};
  if(s.extra)s.extra(A,cx);
  b.fl=nf;b.h=nf*FH+par.h;b.top=YT+par.h+(s.topExtra||0);b.H=b.top-b.ground;if(b.labelS)b.labelS.position.y=b.top+5;
  return {Y0,YT,FMIN,quads:nq,front};}

/* 다각형 안의 한 점(무게중심이 밖이면 가장 긴 변 안쪽) */
function inside(P){let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}x/=P.length;z/=P.length;if(pip(x,z,P))return [x,z];
  let best=null;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!best||L>best.L)best={a,c,L};}
  const n=edgeN(best.a,best.c,area(P)>0);return [(best.a[0]+best.c[0])/2-n[0]*4,(best.a[1]+best.c[1])/2-n[1]*4];}
function edgeAt(P,i){const a=P[i],c=P[(i+1)%P.length];return {a,c,L:Math.hypot(c[0]-a[0],c[1]-a[1]),n:edgeN(a,c,area(P)>0),ry:Math.atan2(c[1]-a[1],c[0]-a[0])};}
function along(e,t,o){return [e.a[0]+(e.c[0]-e.a[0])*t+e.n[0]*(o||0),e.a[1]+(e.c[1]-e.a[1])*t+e.n[1]*(o||0)];}
// 가장 긴 변(앞 변 우선 아님)
function longest(P){let bi=0,bl=0;for(let i=0;i<P.length;i++){const L=Math.hypot(P[(i+1)%P.length][0]-P[i][0],P[(i+1)%P.length][1]-P[i][1]);if(L>bl){bl=L;bi=i;}}return bi;}
// 옥상 상자(계단실, 설비): 안쪽 점 근처
function penthouse(A,cx,w,h,d,t){const c=inside(cx.P);const e=edgeAt(cx.P,longest(cx.P));box(A,c,cx.YT+0.15,w,h,d,e.ry,t||K.T_WHITE,1,K.ROOF);
  for(let i=0;i<4;i++){const q=[c[0]+Math.cos(e.ry)*(w/2+1.6+i*1.3),c[1]+Math.sin(e.ry)*(w/2+1.6+i*1.3)];if(pip(q[0],q[1],cx.P))box(A,q,cx.YT+0.15,1.0,0.9,0.8,e.ry,K.T_GREY,0.9);}}
// 옥상 정원: 데크 길, 정자, 난간(사진 077)
function roofGarden(A,cx){const P=offsetPoly(cx.P,-0.4);const e=edgeAt(cx.P,longest(cx.P));const c=inside(cx.P);const y=cx.YT+0.17;
  const L=e.L*0.7;const ux=Math.cos(e.ry),uz=Math.sin(e.ry);let prev=null;
  for(let s=-L/2;s<=L/2;s+=2.5){const w=Math.sin(s*0.12)*2.2;const p=[c[0]+ux*s-uz*w,c[1]+uz*s+ux*w];if(!pip(p[0],p[1],P)){prev=null;continue;}if(prev)beam(A,prev,p,y,0.06,1.4,K.WOOD,1);prev=p;}
  const pv=[c[0]+ux*L*0.3+uz*4,c[1]+uz*L*0.3-ux*4];if(pip(pv[0],pv[1],P)){box(A,pv,y,5,0.12,4,e.ry,K.WOOD,1);for(const [dx,dz] of [[-2.3,-1.8],[2.3,-1.8],[-2.3,1.8],[2.3,1.8]])box(A,[pv[0]+ux*dx-uz*dz,pv[1]+uz*dx+ux*dz],y,0.18,2.6,0.18,e.ry,K.WOOD,0.9);
    box(A,pv,y+2.6,5.4,0.18,4.4,e.ry,K.WOOD,1);box(A,[pv[0]-uz*2,pv[1]+ux*2],y+0.1,5,2.0,0.08,e.ry,K.WOOD,0.85);}
  const ccw=area(cx.P)>0,yr=cx.YT+(cx.parH||0.9);for(let i=0;i<cx.P.length;i++){const a=cx.P[i],b2=cx.P[(i+1)%cx.P.length];const n=edgeN(a,b2,ccw);const a2=[a[0]-n[0]*0.15,a[1]-n[1]*0.15],c2=[b2[0]-n[0]*0.15,b2[1]-n[1]*0.15];
    beam(A,a2,c2,yr+0.85,0.05,0.06,K.STEEL,1);const L=Math.hypot(c2[0]-a2[0],c2[1]-a2[1]);for(let t=0;t<L;t+=2){const q=[a2[0]+(c2[0]-a2[0])*t/L,a2[1]+(c2[1]-a2[1])*t/L];box(A,q,yr,0.05,0.85,0.05,0,K.STEEL,1);}}}

/* 71-2 포스코스포츠센터: 긴 축 따라 둥근 금속 지붕(사진 108). 단면은 원호, 양 끝 2.5m 내밂, 아래쪽 두 칸과 왼쪽 위 한 줄은 유리 띠, 끝면은 유리 부채꼴 */
function vault(A,c){const P=c.P,i=longest(P),e=edgeAt(P,i);const ux=Math.cos(e.ry),uz=Math.sin(e.ry);let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1];}cx/=P.length;cz/=P.length;
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of P){const u=(p[0]-cx)*ux+(p[1]-cz)*uz,v=-(p[0]-cx)*uz+(p[1]-cz)*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const W=(v1-v0)/2,vm=(v0+v1)/2,TH=1.15,R=W/Math.sin(TH),yc=c.YT+0.2-R*Math.cos(TH),N=14,OV=2.5;
  const Wp=(u,v,y)=>[cx+ux*u-uz*v,y,cz+uz*u+ux*v];
  const ang=k=>-TH+2*TH*k/N;const sec=k=>{const a=ang(k);return [vm+R*Math.sin(a),yc+R*Math.cos(a),Math.sin(a),Math.cos(a)];};
  for(let k=0;k<N;k++){const p=sec(k),q=sec(k+1);const t=(k<2||k>=N-2||k===4)?K.GLASS:K.METAL;const nb=Math.max(1,Math.round((u1-u0+2*OV)/4));
    for(let j=0;j<nb;j++){const ua=u0-OV+(u1-u0+2*OV)*j/nb,ub=u0-OV+(u1-u0+2*OV)*(j+1)/nb;
      const V=(u,s,fu,fv)=>{const w=Wp(u,s[0],s[1]);const nx=-uz*s[2],nz=ux*s[2];const uv=tileUV(t,fu,fv);return [w[0],w[1],w[2],nx,s[3],nz,uv[0],uv[1],0.8+0.2*s[3]];};
      quad(A,V(ua,p,0,0),V(ub,p,1,0),V(ub,q,1,1),V(ua,q,0,1));}}
  // 밑면(내민 처마 안쪽): 같은 원호 아래를 향해
  for(const [ua,ub] of [[u0-OV,u0],[u1,u1+OV]])for(let k=0;k<N;k++){const p=sec(k),q=sec(k+1);const V=(u,s,fu,fv)=>{const w=Wp(u,s[0],s[1]-0.05);const uv=tileUV(K.T_GREY,fu,fv);return [w[0],w[1],w[2],uz*s[2],-s[3],-ux*s[2],uv[0],uv[1],0.6];};
    quad(A,V(ua,p,0,0),V(ub,p,1,0),V(ub,q,1,1),V(ua,q,0,1));}
  // 끝면 유리 부채꼴(벽 꼭대기 선 위), 바깥 테두리 띠
  for(const [ue,sg] of [[u0,-1],[u1,1]]){const ctr=Wp(ue,vm,c.YT+0.2);const n=[ux*sg,0,uz*sg];
    for(let k=0;k<N;k++){const p=sec(k),q=sec(k+1);const a=Wp(ue,p[0],Math.max(p[1],c.YT+0.2)),b=Wp(ue,q[0],Math.max(q[1],c.YT+0.2));const U0=tileUV(K.GLASS,k/N,0),U1=tileUV(K.GLASS,(k+1)/N,1),U2=tileUV(K.GLASS,0.5,0);
      tri(A,[ctr[0],ctr[1],ctr[2],n[0],0,n[2],U2[0],U2[1],1],[a[0],a[1],a[2],n[0],0,n[2],U0[0],U0[1],1],[b[0],b[1],b[2],n[0],0,n[2],U1[0],U1[1],1]);}
    // 끝 테두리: 내민 끝에 두꺼운 띠
    for(let k=0;k<N;k++){const p=sec(k),q=sec(k+1);const uE=ue+sg*OV;const o=0.6;const pa=[p[0]+p[2]*o,p[1]+p[3]*o],qa=[q[0]+q[2]*o,q[1]+q[3]*o];
      const V=(s,fu,fv)=>{const w=Wp(uE,s[0],s[1]);const uv=tileUV(K.T_WHITE,fu,fv);return [w[0],w[1],w[2],ux*sg,0,uz*sg,uv[0],uv[1],1];};
      quad(A,V(p,0,0),V(q,1,0),V(qa,1,1),V(pa,0,1));}}
  return yc+R;}
/* ═════════ 동별 설정 ═════════ */
const SPEC={
 "49":{nf:5,fh:4.0,tile:c=>c.f===c.nf-1&&c.e.L>10?K.GLASS:c.e.L<5?K.STONE:(c.f===0&&c.e.front&&c.k%3!==1)?K.SHOP:K.STONE_W,lower:()=>K.STONE,par:{h:1.0,d:0.2,t:K.T_WHITE},cl:"art",sign:[0,"front",0.15],
   extra:(A,c)=>{penthouse(A,c,9,3.4,6);}},
 "50":{nf:4,fh:3.8,tile:c=>c.e.L<6?K.BRK:c.f===0&&c.e.front?(c.k%2?K.BRK_ARCH:K.BRK):(c.k%3===1?K.BRK:K.BRK_WIN),lower:()=>K.BRK,par:{h:0.7,d:0.08,t:K.T_WHITE},cl:"art",sign:[1,"front",0.85],extra:(A,c)=>penthouse(A,c,7,3,5)},
 "51":{nf:4,fh:3.8,tile:c=>c.e.L<6?K.BRK:c.f===0&&c.e.L>12?K.BRK_ARCH:(c.k%3===1?K.BRK:K.BRK_WIN),lower:()=>K.BRK,par:{h:0.7,d:0.08,t:K.T_WHITE},cl:"art",sign:[2,"front",0.85],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "52":{nf:4,fh:3.8,tile:c=>c.e.L<8?K.BRK:c.f<=1&&c.e.L>20?K.CREAM_WIN:c.f>=2?K.BRK_SLIT:K.BRK_SQ,lower:()=>K.BRK,par:{h:0.6,d:0.05,t:K.T_WHITE},cl:"art",sign:[3,"front",0.06,"top"],extra:(A,c)=>penthouse(A,c,7,3,5)},
 "52-1":{nf:4,fh:3.7,tile:c=>c.e.L<5?K.BRK:c.h<0.5?K.BRK_SQ:K.BRK,lower:()=>K.BRK,par:{h:0.6,d:0.05,t:K.BRK},cl:"art",sign:[4,"front",0.92,"top"]},
 "53":{nf:4,fh:4.0,tile:c=>{if(c.e.front&&c.f>=1&&Math.abs(c.k-c.nb/2)<1.6)return K.GLASS;if(c.f===0&&c.e.front&&c.k%2)return K.SHOP;return c.hb<0.45?K.DBRK_SLIT:K.DBRK;},lower:()=>K.DBRK,par:{h:0.6,d:0.05,t:K.T_DARK},cl:"art",sign:[5,"front",0.1,"top"]},
 "54":{nf:4,fh:4.0,tile:c=>{if(c.f===0&&(c.e.front||c.e.L>30)&&c.k%3!==0)return K.SHOP;if(c.f===c.nf-1&&c.e.L>18&&c.k>0&&c.k<c.nb-1)return K.LOUVER;return c.h<0.18?K.DBRK_SQ:K.DBRK;},lower:()=>K.DBRK,par:{h:0.6,d:0.05,t:K.T_DARK},cl:"art",sign:[6,"front",0.1,"top"],
   extra:(A,c)=>{const pc=inside(c.P);box(A,pc,c.YT+0.15,0.12,3.2,0.12,0,K.STEEL,1);}},
 "55":{nf:4,fh:4.0,tile:c=>c.hb<0.1&&c.f>0?K.DBRK_SQ:K.DBRK,lower:()=>K.T_GREY,par:{h:0.5,d:0.03,t:K.DBRK},cl:"art",sign:[7,"front",0.9,"top"]},
 "74":{nf:3,fh:4.2,tile:c=>c.e.L<5?K.CONC:(c.k%2===0?K.CONC_WIN:K.CONC),lower:()=>K.CONC,par:{h:1.1,d:0.05,t:K.CONC},cl:"art",sign:[8,"front",0.9,"top"],topExtra:6,
   extra:(A,c)=>{// 옥상 접힌 유리 지붕: 기운 삼각 면 여러 장(사진 067의 결정 같은 유리 덮개), 둘레 난간
     const e=edgeAt(c.P,longest(c.P)),p=inside(c.P),ux=Math.cos(e.ry),uz=Math.sin(e.ry),y=c.YT+0.15;const L=Math.min(22,e.L*0.45),W=9;
     const V=(lx,ly,lz)=>[p[0]+ux*lx-uz*lz,y+ly,p[1]+uz*lx+ux*lz];
     const pts=[V(-L/2,0,-W/2),V(L/2,0,-W/2),V(L/2,0,W/2),V(-L/2,0,W/2)],apex=[V(-L*0.18,6.2,-0.6),V(L*0.22,5.0,0.8)];
     const fq=(a,b2,cc,t)=>{const n=new T.Vector3().crossVectors(new T.Vector3(b2[0]-a[0],b2[1]-a[1],b2[2]-a[2]),new T.Vector3(cc[0]-a[0],cc[1]-a[1],cc[2]-a[2])).normalize();
       if(n.y<0)n.negate();
       const U=[tileUV(t,0,0),tileUV(t,1,0),tileUV(t,0.5,1)];const q=(v,u)=>[v[0],v[1],v[2],n.x,n.y,n.z,u[0],u[1],1];tri(A,q(a,U[0]),q(b2,U[1]),q(cc,U[2]));};
     fq(pts[0],pts[1],apex[1],K.SKY);fq(pts[0],apex[1],apex[0],K.SKY);fq(pts[1],pts[2],apex[1],K.SKY);fq(pts[2],pts[3],apex[0],K.SKY);fq(pts[2],apex[0],apex[1],K.SKY);fq(pts[3],pts[0],apex[0],K.SKY);
     const P2=offsetPoly(c.P,-0.25),cc=area(c.P)>0;for(let i=0;i<P2.length;i++){const a=P2[i],b2=P2[(i+1)%P2.length];beam(A,a,b2,c.YT+1.1+0.95,0.05,0.06,K.STEEL,1);
       const L2=Math.hypot(b2[0]-a[0],b2[1]-a[1]);for(let s=0;s<L2;s+=1.5){const q=[a[0]+(b2[0]-a[0])*s/L2,a[1]+(b2[1]-a[1])*s/L2];box(A,q,c.YT+1.1,0.04,0.95,0.04,0,K.STEEL,1);}}}},
 "9":{nf:4,fh:3.7,tile:c=>{if(c.e.front&&c.k===1)return K.EDU_STAIR;if(c.f===0&&c.e.front&&c.k>=2&&c.k<=4)return K.SHOP;if(c.e.L<14)return K.EDU_BRK;return c.k%4===3?K.EDU_BRK:K.EDU;},lower:()=>K.T_GREY,
   slab:{d:0.55,h:0.3,t:K.T_WHITE},fin:{d:0.5,w:0.3,t:K.T_WHITE,every:2},par:{h:1.0,d:0.6,t:K.T_WHITE},cl:"edu",sign:[9,"front",0.9,"par",1.6],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "10":{nf:4,fh:3.7,tile:c=>{if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;if(c.e.L<10)return K.EDU_BRK;return K.EDU;},lower:()=>K.T_GREY,slab:{d:0.55,h:0.3,t:K.T_WHITE},fin:{d:0.5,w:0.3,t:K.T_WHITE,every:1},
   par:{h:1.0,d:0.6,t:K.T_WHITE},roof:K.GARDEN,cl:"edu",sign:[10,"front",0.9,"par",1.6],extra:(A,c)=>roofGarden(A,c)},
 "11":{nf:4,fh:3.7,tile:c=>{if(c.e.front&&c.k===c.nb-2)return K.EDU_STAIR;if(c.f===0&&c.e.front&&c.k%4===2)return K.SHOP;if(c.e.L<14)return K.EDU_BRK;return K.EDU;},lower:()=>K.T_GREY,
   slab:{d:0.55,h:0.3,t:K.T_WHITE},fin:{d:0.5,w:0.3,t:K.T_WHITE,every:2},par:{h:1.1,d:0.65,t:K.T_WHITE},cl:"edu",sign:[11,"front",0.3,"par",11],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "10-1":{nf:5,fh:3.9,tile:c=>c.f===0?(c.k%2?K.SHOP:K.WP):c.e.L<6?K.WP:(c.k%3===2?K.WP:K.TEAL),lower:()=>K.WP,par:{h:0.9,d:0.1,t:K.T_WHITE},cl:"edu",sign:[17,"front",0.2,"top",9],
   pil:{f:1,inset:3,every:2,r:0.45,round:false,t:K.T_WHITE},extra:(A,c)=>penthouse(A,c,8,3.4,6)},
 "12":{nf:4,fh:4.0,tile:c=>c.f===c.nf-1&&c.k%3===0?K.WP:K.FIN,lower:()=>K.T_GREY,pil:{f:1,inset:2.6,every:2,r:0.45,round:true,t:K.T_WHITE},fin:{d:0.7,w:0.22,t:K.T_WHITE,every:1,f0:1,up:0.6,minL:3},
   par:{h:0.8,d:0.9,t:K.T_WHITE},roof:K.GARDEN,cl:"edu",sign:[12,"front",0.5,"par",1.4],extra:(A,c)=>roofGarden(A,c)},
 "13":{nf:5,fh:3.6,tile:c=>{if(c.e.L<12&&c.e.L>4&&c.i%2===0)return K.GGLASS;if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;return K.GREY_WIN;},lower:()=>K.T_GREY,slab:{d:0.45,h:0.28,t:K.T_WHITE},
   par:{h:1.2,d:0.5,t:K.T_WHITE},cl:"edu",sign:[13,"front",0.85,"par",1.8],extra:(A,c)=>penthouse(A,c,6,3,5)},
 "76":{nf:3,fh:4.2,tile:c=>{if(c.f===0)return c.e.front||c.k%2?K.SHOP:K.OCHRE;if(c.f===1&&(c.e.front||c.e.L>20))return K.OCHRE_BAND;return K.OCHRE;},lower:()=>K.T_GREY,
   slab:{d:0.25,h:0.9,t:K.WOOD},par:{h:0.8,d:0.05,t:K.OCHRE},cl:"edu",sign:[18,"front",0.88,"top"]},
 [PASC]:{nf:2,fh:4.2,tile:c=>c.f===0?(c.e.L<8&&c.i%2?K.OCHRE:K.SHOP):(c.e.L<8&&c.i%2?K.OCHRE:K.PASC),lower:()=>K.T_GREY,par:{h:0.5,d:1.2,t:K.T_DARK},cl:"edu",sign:[23,"front",0.35,"door"]},
 "71-2":{nf:1,fh:5.0,bay:4.0,tile:c=>c.e.front&&c.k%3!==0?K.SHOP:(c.k%2?K.GLASS:K.T_GREY),lower:()=>K.T_GREY,par:{h:0.4,d:0.05,t:K.T_GREY},cl:"gym",topExtra:12,roof:K.METAL,
   extra:(A,c)=>vault(A,c)},
 "체육문화교육연구동":{nf:6,fh:3.8,tile:c=>c.f===c.nf-1?K.GLASS:c.f===0&&c.e.front?K.SHOP:K.SGRID,lower:()=>K.SGRID,par:{h:0.9,d:0.1,t:K.T_GREY},cl:"gym",extra:(A,c)=>penthouse(A,c,6,3,5,K.T_GREY)},
 "미술대학":{nf:4,fh:3.8,tile:c=>c.e.L<6?K.BRK:(c.k%3===1?K.BRK:K.BRK_WIN),lower:()=>K.BRK,par:{h:0.7,d:0.08,t:K.T_WHITE},cl:"art"},
 "222":{nf:7,fh:3.7,tile:c=>{const ax=c.axis;const s=(c.md[0]-ax.c[0])*ax.u[0]+(c.md[1]-ax.c[1])*ax.u[1];if(s>ax.L*0.12)return c.f===0&&c.e.front?K.SHOP:K.GP_BAND;
     if(c.e.L<9)return K.OR;if(c.f===0&&c.e.front&&c.k%3===1)return K.SHOP;return K.OR_BAND;},lower:()=>K.T_GREY,par:{h:1.0,d:0.25,t:K.T_WHITE},cl:"eco",sign:[14,"front",0.15,"top"],extra:(A,c)=>penthouse(A,c,8,3.4,6)},
 "220":{nf:6,fh:4.0,tile:c=>{if(c.e.L<14)return K.GP_BAND;return K.GLASS;},lower:()=>K.T_GREY,pil:{f:2,inset:3.5,every:2,r:0.55,round:true,t:K.T_WHITE},par:{h:1.2,d:0.15,t:K.T_GREY},cl:"eco",sign:[16,"front",0.9,"top"],
   wallInner:K.SHOP,extra:(A,c)=>penthouse(A,c,10,3.6,8,K.T_GREY)},
 "221":{nf:6,fh:3.8,tile:c=>{if(c.e.front&&Math.abs(c.k+0.5-c.nb/2)<1.6)return K.GLASS;if(c.e.L<9)return K.OR;if(c.f===0&&c.k%3===1)return K.SHOP;return K.OR_BAND;},lower:()=>K.T_GREY,par:{h:0.9,d:0.2,t:K.T_WHITE},cl:"eco",sign:[15,"front",0.72,"top"],topExtra:3.5,
   extra:(A,c)=>{// 옥상 흰 틀 차양(사진 091): 기둥 넷과 보
     const p=inside(c.P),e=edgeAt(c.P,longest(c.P)),ux=Math.cos(e.ry),uz=Math.sin(e.ry),y=c.YT+0.15,L=Math.min(20,e.L*0.4),W=8;
     const Q=(lx,lz)=>[p[0]+ux*lx-uz*lz,p[1]+uz*lx+ux*lz];for(const [lx,lz] of [[-L/2,-W/2],[L/2,-W/2],[-L/2,W/2],[L/2,W/2],[0,-W/2],[0,W/2]])box(A,Q(lx,lz),y,0.35,3.4,0.35,e.ry,K.T_WHITE,1);
     beam(A,Q(-L/2,-W/2),Q(L/2,-W/2),y+3.2,0.4,0.45,K.T_WHITE,1);beam(A,Q(-L/2,W/2),Q(L/2,W/2),y+3.2,0.4,0.45,K.T_WHITE,1);box(A,Q(0,0),y+3.45,L,0.12,W,e.ry,K.T_GREY,1);
     box(A,Q(-L/2-3,0),y,4,3.0,5,e.ry,K.T_WHITE,1,K.ROOF);}},
 "70":{nf:3,fh:5.0,tile:c=>{if(c.f===0&&c.e.front&&c.k>0&&c.k<c.nb-1)return K.DGLASS;return K.BEIGE;},lower:()=>K.BEIGE,par:{h:1.6,d:0.12,t:K.T_DARK},cl:"eco",
   extra:(A,c)=>{const e=edgeAt(c.P,c.front);// 입구 캐노피(앞 변 가운데, 4.5m 내밂), 기둥, 표지, 세로 현수막
     const L=Math.min(e.L*0.7,30),m=along(e,0.5,2.4);box(A,m,c.Y0+4.6,L,0.5,4.6,e.ry,K.T_WHITE,1);
     for(const t of [-0.5,-0.17,0.17,0.5]){const q=along(e,0.5+t*L/e.L,4.3);const g0=gh(q[0],q[1]);box(A,q,g0-0.3,0.45,c.Y0+4.6-g0+0.3,0.45,e.ry,K.T_WHITE,1);}
     sign(A,along(e,0.5,4.62),e.n,c.Y0+4.64,6.0,0.42,21);
     vSign(A,along(e,0.9),e.n,c.Y0+3.5,1.8,9.5,24);}},
 "71":{nf:3,fh:5.4,tile:c=>{if(c.f===0&&c.e.front&&c.k>=Math.floor(c.nb/2)-2&&c.k<=Math.floor(c.nb/2)+1)return K.DGLASS;if(c.f===0)return K.BEIGE_BAND;return K.BEIGE;},lower:()=>K.BEIGE_BAND,par:{h:1.2,d:0.3,t:K.BEIGE},cl:"gym",bay:4.2,
   extra:(A,c)=>{const e=edgeAt(c.P,c.front);// 철골 트러스 캐노피(사진 106): 윗판, 아래 현재, V자 사재, 기둥
     const L=Math.min(e.L*0.5,40),y=c.Y0+5.2,D=6;box(A,along(e,0.5,D/2),y,L,0.35,D,e.ry,K.T_GREY,1);
     const ux=Math.cos(e.ry),uz=Math.sin(e.ry);for(let s=-L/2;s<=L/2+0.01;s+=L/12){const top=along(e,0.5+s/e.L,0.3),bot=along(e,0.5+s/e.L,D-0.3);beam(A,top,bot,y-0.8,0.12,0.12,K.STEEL,1);}
     for(const o of [0.4,D-0.4]){beam(A,along(e,0.5-L/2/e.L,o),along(e,0.5+L/2/e.L,o),y-0.8,0.14,0.14,K.STEEL,1);}
     for(let s=-L/2;s<L/2;s+=L/12){const a=along(e,0.5+s/e.L,D-0.4),b2=along(e,0.5+(s+L/24)/e.L,D-0.4);const yy=y-0.8;// V 사재 흉내: 짧은 기운 보 두 개
       box(A,[(a[0]+b2[0])/2,(a[1]+b2[1])/2],yy,0.1,0.8,0.1,e.ry,K.STEEL,1);}
     for(const t of [-0.5,0.5]){const q=along(e,0.5+t*L/e.L,D-0.6);const g0=gh(q[0],q[1]);box(A,q,g0-0.3,0.4,y-g0+0.3,0.4,e.ry,K.STEEL,1);}
     sign(A,along(e,0.5,D-0.6),e.n,y+0.36,3.6,1.2,22);
     // 지붕 낮은 경사(사진의 큰 박공 느낌): 가운데 둔덕
     const p=inside(c.P),le=edgeAt(c.P,longest(c.P));box(A,p,c.YT+0.15,le.L*0.8,1.6,Math.min(40,le.L*0.5),le.ry,K.T_GREY,1,K.ROOF);}},
 "63":{nf:5,fh:3.9,tile:c=>{if(c.e.front&&c.k>=c.nb-3&&c.k<c.nb-1&&c.f<c.nf)return K.WOOD;if(c.f===0)return c.k%3===2?K.WP:K.SHOP;if(c.e.L<6)return K.WP;if(c.e.front&&c.k<2)return K.GP_BAND;return c.k%4===3?K.WP:K.WP_WIN;},lower:()=>K.STONE,
   par:{h:1.0,d:0.2,t:K.T_WHITE},cl:"su",sign:[19,"front",0.4,"top",8],
   extra:(A,c)=>{// 튀어나온 창 상자(사진 162: 흰 틀 상자가 벽에서 0.6m), 1층 상가 차양
     const P=c.P,cc=area(P)>0;for(let i=0;i<P.length;i++){const e=edgeAt(P,i);if(e.L<14)continue;const nb=Math.round(e.L/3.6);
       for(let k=0;k<nb;k++){if(hash(i,k,63)>0.28)continue;const f=1+Math.floor(hash(i,k,64)*(c.nf-1));const q=along(e,(k+0.5)/nb,0.35);box(A,q,c.Y0+f*c.FH+0.75,3.3,2.2,0.7,e.ry,K.T_WHITE,1);}
       if(i===c.front||e.L>30)box(A,along(e,0.5,1.1),c.Y0+3.4,e.L*0.9,0.25,2.2,e.ry,K.T_DARK,1);}
     penthouse(A,c,9,3.4,7);
     const e=edgeAt(P,c.front);// 나무 판 탑 위 '63' 표지
     sign(A,along(e,(e.L-3.6*2)/e.L),e.n,c.YT-2.2,2.4,1.2,27);}},
};
// 222: 긴 변 축(왼쪽 벽돌 덩어리와 오른쪽 회색 패널 덩어리 나눔)
function axisOf(P){const i=longest(P),e=edgeAt(P,i);let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return {c:[x/P.length,z/P.length],u:[Math.cos(e.ry),Math.sin(e.ry)],L:e.L};}

/* ═════════ 76-1 주차건물, 인공암벽 (외곽선 없음: 빈 땅 찾아 놓기) ═════════ */
function findSpot(cx,cz,w,d,r0,r1,ry){const isRoad=(x,z)=>{try{return !!(window.Roads&&Roads.isRoad&&Roads.isRoad(x,z));}catch(e){return false;}};
  const ux=Math.cos(ry),uz=Math.sin(ry);
  for(let r=r0;r<=r1;r+=4)for(let k=0;k<24;k++){const a=k/24*Math.PI*2;const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;let ok=true;let gmn=1e9,gmx=-1e9;
    for(let i=-1;i<=1&&ok;i+=0.5)for(let j=-1;j<=1&&ok;j+=0.5){const px=x+ux*i*w/2-uz*j*d/2,pz=z+uz*i*w/2+ux*j*d/2;if(G.buildingAt(px,pz,2.5)||isRoad(px,pz))ok=false;const h=gh(px,pz);gmn=Math.min(gmn,h);gmx=Math.max(gmx,h);}
    if(ok&&gmx-gmn<Math.max(3,w*0.25))return {x,z,gmn,gmx};}
  return null;}

/* ═════════ 짓기 ═════════ */
function build(){
  gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight:G.hAt;
  const S=MOBILE?512:1024;const at=atlas(S);
  const env=()=>(window.Render&&Render.envMap)||G.scene.environment||null;
  const MAT=new T.MeshStandardMaterial({color:"#ffffff",map:at.map,vertexColors:true,roughness:1,metalness:1,roughnessMap:at.rm,metalnessMap:at.rm,emissive:0xffffff,emissiveMap:at.emi,emissiveIntensity:0,envMapIntensity:0.85});
  if(env())MAT.envMap=env();
  addEventListener("gwanak:env",e=>{const m=e&&e.detail&&e.detail.envMap;if(m){MAT.envMap=m;MAT.needsUpdate=true;}});
  try{window.NightLights&&NightLights.patch(MAT,{kind:"general",cells:[8,8],base:1,seed:74});}catch(e){}
  const HIDE=new T.MeshBasicMaterial({visible:false});
  const CL={};const per=[];const st={};
  const targets=G.B.filter(b=>API.owns(b));
  for(const b of targets){const key=b.dong&&SPEC[b.dong]?b.dong:b.name;const s=SPEC[key];if(!s)continue;
    const cl=CL[s.cl]||(CL[s.cl]={A:Acc(),members:[]});const A=cl.A;const v0=A.p.length/3;
    try{const P=clean(b.p);const ax=axisOf(P);const s2=Object.assign({},s);const t0=s.tile;s2.tile=c=>{c.axis=ax;c.i=c.e.i;if(c.e.inner&&s.wallInner!=null)return s.wallInner;return t0(c);};
      const r=buildOne(A,b,s2);if(!r)continue;
      // 표지: [번호, 변("front"), 변 위치 t, "top"|"par"|"door", 폭]
      if(s.sign){const [si,,t,where,wd]=s.sign;const e=edgeAt(P,r.front);const ph=s.par?s.par.h:0.9;let w=wd||2.6;let h=w/aspect(si);if(where==="par"&&h>ph-0.15){h=ph-0.15;w=h*aspect(si);}
        const y=where==="par"?r.YT+0.05:where==="door"?r.Y0+3.0:r.YT-h-0.6;const c0=along(e,clamp(t,0.08,0.92),where==="par"?(s.par?s.par.d:0):0);sign(A,c0,e.n,y,w,h,si);}
      b.mesh.material=HIDE;b.mesh.castShadow=false;b.mesh.receiveShadow=false;
      cl.members.push({b,v0,v1:A.p.length/3});{const fe=edgeAt(P,r.front),fm=along(fe,0.5);st[key]={Y0:+r.Y0.toFixed(1),top:+b.top.toFixed(1),q:r.quads,low:-r.FMIN,fm:[+fm[0].toFixed(1),+fm[1].toFixed(1)],fn:[+fe.n[0].toFixed(2),+fe.n[1].toFixed(2)]};}
    }catch(e){console.warn("[ZONE-ARTS]",key,e);st[key]={err:String(e)};}}
  // 76-1 주차건물: 76동 옆 빈 땅(34 x 18m, 3개 층 열린 데크)
  const b76=G.BYDONG&&G.BYDONG.get("76");
  if(b76&&CL.edu){const A=CL.edu.A;const P=clean(b76.p);const e=edgeAt(P,longest(P));const sp=findSpot(b76.c[0],b76.c[1],34,18,30,90,e.ry);
    if(sp){const ux=Math.cos(e.ry),uz=Math.sin(e.ry),W=34,D=18,NF=3,FH=3.0,y0=sp.gmn+0.05;const v0=A.p.length/3;
      const C=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2]].map(([a,b2])=>[sp.x+ux*a-uz*b2,sp.z+uz*a+ux*b2]);
      const cc=area(C)>0;
      for(let f=0;f<=NF;f++){const y=y0+f*FH;if(f>0){flat(A,C,y,K.T_GREY,0.9);flat(A,C,y-0.35,K.T_GREY,0.5,true);ring(A,C,0.05,y-0.35,y,K.T_WHITE,null,0.01);}
        const top=f===NF?y+1.3:y+FH-0.35;const fv1=f===NF?1.3/3.8:1;
        for(let i=0;i<4;i++){const a=C[i],c2=C[(i+1)%4];const n=edgeN(a,c2,cc);const L=Math.hypot(c2[0]-a[0],c2[1]-a[1]),nb=Math.round(L/3.6);
          for(let k=0;k<nb;k++){const pa=[a[0]+(c2[0]-a[0])*k/nb,a[1]+(c2[1]-a[1])*k/nb],pc=[a[0]+(c2[0]-a[0])*(k+1)/nb,a[1]+(c2[1]-a[1])*(k+1)/nb];
            const ga=Math.max(y,gh(pa[0],pa[1])-0.5),gc=Math.max(y,gh(pc[0],pc[1])-0.5);if(ga>=top-0.02&&gc>=top-0.02)continue;
            const V=(p,yy)=>{const uv=tileUV(K.PARK,p===pa?0:1,clamp((yy-y)/3.8,0,fv1));return [p[0],yy,p[1],n[0],0,n[1],uv[0],uv[1],shadeK(n)];};
            quad(A,V(pa,Math.min(ga,top)),V(pc,Math.min(gc,top)),V(pc,top),V(pa,top));}}}
      // 맨 위 난간, 기둥
      for(let i=0;i<=6;i++)for(let j=0;j<=2;j++){const lx=-W/2+i*W/6,lz=-D/2+j*D/2;const q=[sp.x+ux*lx-uz*lz,sp.z+uz*lx+ux*lz];const g0=gh(q[0],q[1]);box(A,q,g0-0.4,0.5,y0+NF*FH-0.35-g0+0.4,0.5,e.ry,K.T_WHITE,0.95);}
      // 아래 초록 철망 펜스(사진 075)
      for(let i=0;i<4;i++){const a=C[i],c2=C[(i+1)%4];const n=edgeN(a,c2,area(C)>0);const a2=[a[0]+n[0]*1.5,a[1]+n[1]*1.5],c3=[c2[0]+n[0]*1.5,c2[1]+n[1]*1.5];const L=Math.hypot(c3[0]-a2[0],c3[1]-a2[1]);
        for(let s2=0;s2<=L;s2+=2.5){const q=[a2[0]+(c3[0]-a2[0])*s2/L,a2[1]+(c3[1]-a2[1])*s2/L];box(A,q,gh(q[0],q[1])-0.2,0.07,1.9,0.07,0,K.GGLASS,0.7);}
        beam(A,a2,c3,gh((a2[0]+c3[0])/2,(a2[1]+c3[1])/2)+1.6,0.05,0.05,K.GGLASS,0.7);}
      CL.edu.members.push({b:b76,v0,v1:A.p.length/3,extra:true});
      const poly=C;API.park=poly.map(q=>[+q[0].toFixed(1),+q[1].toFixed(1)]);st["76-1"]={x:+sp.x.toFixed(1),z:+sp.z.toFixed(1)};
      if(!G.buildingAt._zarts76){const orig=G.buildingAt;const f=function(x,z,pad){const r=orig.apply(this,arguments);if(r)return r;if(Math.abs(x-sp.x)>30||Math.abs(z-sp.z)>30)return null;return pip(x,z,poly)?b76:null;};f._zarts76=1;G.buildingAt=f;}}
    else st["76-1"]={err:"자리 없음"};}
  // 인공암벽: 체육관 옆 빈 땅, 노란 판 두 장 꺾인 면 + 회색 지붕(사진 109)
  const b71=G.BYDONG&&G.BYDONG.get("71");
  if(b71&&CL.gym){const A=CL.gym.A;const P=clean(b71.p);const e=edgeAt(P,longest(P));const sp=findSpot(b71.c[0],b71.c[1],7,4,55,110,e.ry);
    if(sp){const ux=Math.cos(e.ry),uz=Math.sin(e.ry),y=sp.gmn-0.1,H=11;const Q=(lx,lz)=>[sp.x+ux*lx-uz*lz,sp.z+uz*lx+ux*lz];const v0=A.p.length/3;
      box(A,Q(0,0.6),y,6.6,H,2.6,e.ry,K.T_GREY,0.8);
      // 앞 노란 면: 가운데가 앞으로 꺾인 세 장
      const n0=[-Math.sin(e.ry)*-1,Math.cos(e.ry)*-1];const fz=-0.7;const pts=[[-3.3,fz],[-1.1,fz-0.9],[1.2,fz-0.5],[3.3,fz]];
      for(let i=0;i<3;i++){const a=Q(...pts[i]),c2=Q(...pts[i+1]);let n=edgeN(a,c2,false);if(n[0]*n0[0]+n[1]*n0[1]<0)n=[-n[0],-n[1]];wallQ(A,a,c2,n,y,y,y+H-0.3,K.YELLOW,i/3,(i+1)/3,0,shadeK(n));
        // 옆 막음
      }
      // 지붕 처마(꺾인 회색 판)
      box(A,Q(0,0.0),y+H-0.3,7.6,0.35,4.4,e.ry,K.T_GREY,1);box(A,Q(0,-0.6),y+H-0.5,7.8,0.2,3.6,e.ry,K.T_WHITE,1);
      CL.gym.members.push({b:b71,v0,v1:A.p.length/3,extra:true});st.wall={x:+sp.x.toFixed(1),z:+sp.z.toFixed(1)};
      const pw=[Q(-3.6,-1.8),Q(3.6,-1.8),Q(3.6,2.1),Q(-3.6,2.1)];
      if(!G.buildingAt._zartsW){const orig=G.buildingAt;const f=function(x,z,pad){const r=orig.apply(this,arguments);if(r)return r;if(Math.abs(x-sp.x)>8||Math.abs(z-sp.z)>8)return null;return pip(x,z,pw)?b71:null;};f._zartsW=1;G.buildingAt=f;}}
    else st.wall={err:"자리 없음"};}
  // 미대 야외조각실습장 '조각동산': 52동/52-1동 옆 잔디 중정에 석조/철재/테라코타 야외 조형물과 작업대 (추가 그리기 호출 0, 경사면 개별 접지)
  const b52=G.BYDONG&&G.BYDONG.get("52");
  if(b52&&CL.art){const A=CL.art.A;const P=clean(b52.p);const e=edgeAt(P,longest(P));const sp=findSpot(b52.c[0],b52.c[1],12,8,16,70,e.ry);
    if(sp){const ux=Math.cos(e.ry),uz=Math.sin(e.ry),v0=A.p.length/3;
      const Q=(lx,lz)=>[sp.x+ux*lx-uz*lz,sp.z+uz*lx+ux*lz];
      const plinth=(q,w,h,d,t)=>{const g0=gh(q[0],q[1]);box(A,q,g0-0.45,w,h+0.45,d,e.ry,t,0.95);return g0+h;};
      // 1) 철골 교차 프레임 조형물
      {const q=Q(-3.6,-1.2),yy=plinth(q,1.9,0.45,1.9,K.STONE);
        box(A,Q(-4.2,-1.2),yy,0.22,3.4,0.22,e.ry,K.STEEL,1);box(A,Q(-3.0,-1.2),yy,0.22,3.4,0.22,e.ry,K.STEEL,1);
        box(A,q,yy+3.2,1.45,0.24,0.24,e.ry,K.STEEL,1);box(A,q,yy+1.15,0.22,2.6,0.22,e.ry+0.6,K.STEEL,0.95);
        box(A,Q(-3.6,-0.7),yy+1.75,1.6,0.22,0.22,e.ry+0.55,K.STEEL,1);}
      // 2) 조각 석조 토르소/모노리스(계단식 화강석)
      {const q=Q(0.0,1.4),yy=plinth(q,1.8,0.52,1.8,K.T_GREY);
        box(A,q,yy,1.05,1.15,0.85,e.ry+0.15,K.STONE,1);box(A,Q(0.1,1.35),yy+1.15,0.78,1.2,0.72,e.ry-0.2,K.STONE,1.04);
        box(A,Q(-0.05,1.45),yy+2.35,0.52,0.65,0.52,e.ry+0.35,K.T_WHITE,1);}
      // 3) 적갈색 나선 토템(5단 회전 조형)
      {const q=Q(3.7,-1.0),yy=plinth(q,1.7,0.45,1.7,K.T_DARK);
        for(let i=0;i<5;i++)box(A,q,yy+i*0.58,1.1-i*0.12,0.54,0.46,e.ry+i*0.42,i%2?K.BRK:K.WOOD,1);}
      // 4) 유리+화이트 큐브 조형물
      {const q=Q(3.4,1.8),yy=plinth(q,1.5,0.4,1.5,K.T_WHITE);
        box(A,q,yy,1.05,1.05,1.05,e.ry+0.4,K.GLASS,1);box(A,q,yy+1.05,0.68,0.68,0.68,e.ry-0.3,K.T_WHITE,1);}
      // 5) 야외 석조 조각 작업대 + 원석 블록
      {const q=Q(-3.2,1.9),yy=plinth(q,2.2,0.75,1.1,K.WOOD);
        box(A,Q(-3.6,1.9),yy,0.65,0.7,0.6,e.ry+0.2,K.STONE,1);box(A,Q(-2.6,1.9),yy,0.48,0.45,0.48,e.ry-0.1,K.T_WHITE,0.98);}
      CL.art.members.push({b:b52,v0,v1:A.p.length/3,extra:true});st.sculpt={x:+sp.x.toFixed(1),z:+sp.z.toFixed(1)};}}

  /* 묶음마다 메시 하나 */
  const meshes={};let tris=0;
  for(const k in CL){const A=CL[k].A;if(!A.p.length)continue;const g=new T.BufferGeometry();
    const pos=new Float32Array(A.p);g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(A.n,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(A.u,2));g.setAttribute("color",new T.Float32BufferAttribute(A.c,3));g.computeBoundingSphere();g.computeBoundingBox();
    const m=new T.Mesh(g,MAT);m.name="zone-arts-"+k;m.castShadow=true;m.receiveShadow=true;m.userData.__pfDone=1;G.scene.add(m);
    meshes[k]={m,orig:pos.slice(),members:CL[k].members,hidden:new Set()};tris+=A.p.length/9;}
  /* 부서짐: 그 동 정점 접기 / 되살리기, 밤 창 */
  const tick=()=>{try{for(const k in meshes){const M=meshes[k];let dirty=false;const pa=M.m.geometry.attributes.position;
      for(const q of M.members){const gone=q.b.collapsed||q.b.mesh.visible===false;const was=M.hidden.has(q);if(gone===was)continue;
        if(gone){for(let i=q.v0;i<q.v1;i++){pa.array[i*3]=q.b.c[0];pa.array[i*3+1]=-500;pa.array[i*3+2]=q.b.c[1];}M.hidden.add(q);}
        else{pa.array.set(M.orig.subarray(q.v0*3,q.v1*3),q.v0*3);M.hidden.delete(q);}dirty=true;}
      if(dirty)pa.needsUpdate=true;}
    const e=G.MATS&&G.MATS.brick&&G.MATS.brick[1]?G.MATS.brick[1].emissiveIntensity:0;MAT.emissiveIntensity=e*1.1;MAT.envMapIntensity=0.25+0.65*clamp(1-e/0.8,0,1);
    const re=window.Render&&Render.envMap;if(re&&MAT.envMap!==re){MAT.envMap=re;MAT.needsUpdate=true;}}catch(err){if(!API._terr){API._terr=String(err);console.warn("[ZONE-ARTS] tick",err);}}};
  setInterval(tick,300);tick();
  API.meshes=meshes;API.stats={bld:st,draws:Object.keys(meshes).length,tris:Math.round(tris),tex:S,members:targets.length};
  API.ready=true;console.log("[ZONE-ARTS]",JSON.stringify({draws:API.stats.draws,tris:API.stats.tris,n:targets.length}));
}

(function wait(n){const g=window.__g;if(g&&g.B&&g.scene&&g.hAt&&g.camera&&g.buildingAt){G=g;
    const go=((f)=>window.BuildQueue?BuildQueue.wrap("ZONE-ARTS",f,{dong:"76"}):f)(()=>{try{build();}catch(e){console.warn("[ZONE-ARTS]",e);API.error=String(e&&e.stack||e);API.ready=true;}}); /* 첫 화면 뒤 가까운 것부터 짓기(perf.js BuildQueue) */
    if(window.Roads&&Roads.whenReady&&!Roads.off){let done=false;Roads.whenReady(()=>{if(!done){done=true;go();}});setTimeout(()=>{if(!done){done=true;go();}},12000);}else go();}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
