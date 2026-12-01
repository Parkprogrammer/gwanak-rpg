// Regenerate the lossless textures with: node tools/bake_humsoc_atlases.cjs
// Baked with Chrome 158.0.8127.88, Playwright 1.62.1 and sharp 0.35.5.
// Set CHROME to use an installed Chrome in place of Playwright Chromium.
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');
const sharp = require('sharp');

const textureDir = path.resolve(__dirname, '../tex');

// Canvas2D recipe for the UV layout in zone-humsoc.js. Render at both native
// sizes: mortar widths, speckle and antialiasing depend on pixel dimensions.
async function drawAtlas({width:S, emblem}) {
  const TL={HUM:0,HUMG:1,MOS:2,TAN:3,WOOD:4,PUNCH:5,RIB:6,RED:7,PANEL:8,DARK:9,BEIGE:10,GREEN:11,FIN:12,STONE:13,GLASS:14,TRIM:15,METAL:16,STRIPE:17,ORANGE:18,JAHA:19,BROWN:20,CLAY:21,RUST:22,CLAD:23,LITES:24,MEMBERS:25,SAND:26,ENTRY:27};
  const NR=7;// Two additional rows store material finishes and plain glass for the recessed facade.
  const TR={WHITE:0,ROOF:1,METAL:2,ORANGE:3,BOARD:4,WOOD:5,PAVR:6,PAVG:7,BRICK:8};
  const BAY=3.6,FHT=3.8;
  let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  function cv(w,h){const c=document.createElement("canvas");c.translate=false;c.width=w;c.height=h||w;return [c,c.getContext("2d")];}
  const SH=S*NR/4,[c,g]=cv(S,SH),[ce,ge]=cv(S/2,SH/2),[cr,gr]=cv(S/4,SH/4);
  ge.fillStyle="#000";ge.fillRect(0,0,S/2,SH/2);gr.fillStyle="rgb(0,235,0)";gr.fillRect(0,0,S/4,SH/4);
  const TW=S/4,TH=S/4,mx=TW/BAY,my=TH/FHT;
  let x0=0,y0=0;
  const at=t=>{x0=(t&3)*TW;y0=(t>>2)*TH;};
  const Y=m=>y0+TH-m*my;
  // 미터 단위 사각형(x: 칸 왼쪽부터, y: 바닥부터)
  const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);};
  const RM=(x,y,w,h,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect((x0+x*mx)/4,Y(y+h)/4,w*mx/4+0.5,h*my/4+0.5);};
  const EM=(x,y,w,h,col)=>{ge.fillStyle=col;ge.fillRect((x0+x*mx)/2,Y(y+h)/2,w*mx/2,h*my/2);};
  const noise=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:240;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd()*0.6)})`;g.fillRect(x0+rnd()*TW,y0+rnd()*TH,1+rnd()*2,1+rnd()*2);}};
  const grad=(x,y,w,h,c0,c1,c2)=>{const gd=g.createLinearGradient(0,Y(y+h),0,Y(y));gd.addColorStop(0,c0);gd.addColorStop(0.5,c1);gd.addColorStop(1,c2);g.fillStyle=gd;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);};
  // 창: 들인 그늘, 유리, 블라인드, 틀, 밤 불빛
  const win=(x,y,w,h,o)=>{o=o||{};R(x,y,w,h,o.frame||"#2f3134");const f=o.f==null?0.06:o.f;
    grad(x+f,y+f,w-2*f,h-2*f,o.g0||"#8fa6b2",o.g1||"#4a5f6b",o.g2||"#26343c");
    if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${222+rnd()*30|0},${215+rnd()*25|0},${198+rnd()*20|0},0.75)`;g.fillRect(x0+(x+f)*mx,Y(y+h-f),(w-2*f)*mx,h*my*(0.1+rnd()*0.4));}
    g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(x0+(x+f+w*0.1)*mx,Y(y+h-f),w*0.15*mx,(h-2*f)*my*0.7);
    if(o.mull)for(let k=1;k<o.mull;k++)R(x+w*k/o.mull-0.025,y,0.05,h,o.frame||"#2f3134");
    if(o.tr)R(x,y+o.tr,w,0.05,o.frame||"#2f3134");
    g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(x0+x*mx,Y(y+h),w*mx,0.1*my);g.fillRect(x0+x*mx,Y(y+h),0.08*mx,h*my);
    RM(x+f,y+f,w-2*f,h-2*f,34,110);if(o.lit!==false)EM(x+f,y+f,w-2*f,h-2*f,o.em||"#ffd9a0");};
  const brick=(x,y,w,h,pal,ch,cw,mort)=>{g.fillStyle=mort;g.fillRect(x0+x*mx,Y(y+h),w*mx,h*my);const chp=ch*my,cwp=cw*mx;
    for(let r=0,yy=Y(y)-chp;yy>Y(y+h)-chp;r++,yy-=chp)for(let xx=x0+x*mx-(r%2)*cwp/2;xx<x0+(x+w)*mx;xx+=cwp){const q=rnd(),k=0.85+rnd()*0.28,col=pal[q<0.12?0:q<0.3?1:2];
      g.fillStyle=`rgb(${col[0]*k|0},${col[1]*k|0},${col[2]*k|0})`;const xa=Math.max(xx,x0+x*mx),xb=Math.min(xx+cwp-1,x0+(x+w)*mx);const ya=Math.max(yy+0.6,Y(y+h));if(xb>xa)g.fillRect(xa+0.4,ya,xb-xa-0.4,Math.min(chp-1,yy+chp-ya-0.5));}};
  const lineJ=(xs,ys,col)=>{g.fillStyle=col;for(const x of xs)g.fillRect(x0+x*mx-0.5,y0,1.2,TH);for(const y of ys)g.fillRect(x0,Y(y)-0.5,TW,1.2);};
  // 0 인문 벽돌 띠: 짙은 갈색 벽돌, 바닥 흰 슬래브 띠 0.5m, 창 1.8 × 1.45
  const BR_HUM=[[70,46,36],[112,74,56],[92,60,46]];
  sd=11;at(TL.HUM);brick(0,0,BAY,FHT,BR_HUM,0.075,0.23,"#9a8a7c");R(0,0,BAY,0.62,"#eceae4");R(0,0.62,BAY,0.04,"rgba(40,30,25,0.35)");RM(0,0,BAY,0.62,215,0);
  R(0.85,1.0,1.9,0.08,"#e3ded4");win(0.9,1.08,1.8,1.45,{mull:2,tr:1.0});noise(250,0.06);
  // 1 인문 1층 유리: 흰 슬래브 위 유리문 칸
  sd=12;at(TL.HUMG);R(0,0,BAY,FHT,"#e7e3dc");win(0.15,0.2,3.3,2.9,{mull:3,tr:2.3,g0:"#a8bcc4",g1:"#5e7580",g2:"#34434b",blind:false});R(0,3.2,BAY,0.6,"#ebe8e1");RM(0,3.2,BAY,0.6,215,0);
  // 신양인문학술정보관. 서울대 백서 사진의 큰 반투명 판과 작은 투명 창, 얇은 금속 이음.
  sd=13;at(TL.MOS);
  const glazing=["#8baba8","#aebbb5","#819c94","#598a8c","#b2c3be","#6a817d","#a1b0a5","#487b87"];
  for(let row=0;row<3;row++){
    const cuts=row===1?[0,0.85,1.8,3.6]:[0,1.8,2.7,3.6];
    const y=row*FHT/3,h=FHT/3;
    for(let k=0;k<cuts.length-1;k++){
      const x=cuts[k],w=cuts[k+1]-x;
      grad(x,y,w,h,glazing[(k+row*3)%8],glazing[(k+row*3)%8],glazing[(k+row*3+1)%8]);
      RM(x,y,w,h,68,70);
      if((k+row)%3===0)EM(x+0.04,y+0.03,w-0.08,h-0.06,"#d9d7b4");
      R(x,y,0.024,h,"#495654");R(x,y,w,0.024,"#596360");
    }
  }
  // 두산인문관. 어두운 세로 창 안에 든 짙은 회갈색 벽돌 패널.
  sd=14;at(TL.TAN);brick(0,0,BAY,FHT,[[118,103,91],[157,138,121],[144,126,110]],0.068,0.22,"#aaa092");
  win(0.05,0.11,1.16,3.58,{frame:"#282a2a",f:0.06,tr:1.30,g0:"#859297",g1:"#525e63",g2:"#373e40",blind:false});
  win(3.10,0.11,0.44,3.58,{frame:"#252628",g0:"#596467",g1:"#373e41",g2:"#26292a",blind:false});
  R(0,0,BAY,0.09,"#353536");noise(240,0.05);
  // 4 나무 루버: 유리 위 0.45m 간격 나무색 세로 루버, 바닥 슬래브 띠
  sd=15;at(TL.WOOD);grad(0,0,BAY,FHT,"#6f8792","#33444d","#1e2a31");for(let k=0;k<8;k++)EM(k*0.45+0.12,0.7,0.24,2.8,"#ffe0b0");RM(0,0,BAY,FHT,30,110);
  for(let k=0;k<8;k++){const x=k*0.45+0.02;R(x,0.55,0.2,3.25,"#b8743f");R(x,0.55,0.06,3.25,"#d79560");R(x+0.16,0.55,0.04,3.25,"#7a4628");RM(x,0.55,0.2,3.25,190,0);}
  R(0,0,BAY,0.55,"#d9d6cf");R(0,0.55,BAY,0.04,"rgba(0,0,0,0.3)");RM(0,0,BAY,0.55,210,0);
  // 16동 개축 구역의 밝은 회색 패널과 가로로 긴 창.
  sd=16;at(TL.PUNCH);R(0,0,BAY,FHT,"#d9dae0");noise(260,0.05);
  lineJ([0,1.8],[0.02,0.82,2.80],"rgba(104,109,119,0.34)");
  R(0.35,0.96,2.90,0.12,"#a4a7ab");
  win(0.39,1.08,2.82,1.36,{mull:2,blind:false,g0:"#6c7985",g1:"#46545e",g2:"#303b41"});
  // 6 흰 띠창
  sd=17;at(TL.RIB);R(0,0,BAY,FHT,"#ebe9e4");noise(200,0.04);win(0,1.0,BAY,1.95,{mull:4,f:0.04,g0:"#93a9b5",g1:"#4b6270",g2:"#2b3a43"});R(0,2.95,BAY,0.08,"#cfcbc4");
  // 7 붉은 벽돌 창
  sd=18;at(TL.RED);brick(0,0,BAY,FHT,[[120,52,38],[160,78,56],[142,64,46]],0.075,0.23,"#b7a596");R(0.9,2.62,1.8,0.18,"#cfc8bd");R(0.9,0.85,1.8,0.08,"#cfc8bd");win(1.0,0.93,1.6,1.68,{mull:2,tr:1.2});noise(200,0.05);
  // 8 연분홍 회색 석재 패널, 세로창
  sd=19;at(TL.PANEL);R(0,0,BAY,FHT,"#cdbfb5");for(let i=0;i<3;i++)for(let j=0;j<2;j++){const k=0.94+rnd()*0.1;g.fillStyle=`rgba(${205*k|0},${190*k|0},${180*k|0},1)`;g.fillRect(x0+i*1.2*mx+1,Y(j*1.9+1.9)+1,1.2*mx-2,1.9*my-2);}
  lineJ([0,1.2,2.4],[0,1.9],"#9c8f87");RM(0,0,BAY,FHT,175,10);win(1.35,0.45,0.55,2.9,{frame:"#3a3b3d",tr:2.1,blind:false});
  // 9 짙은 반사 유리
  sd=20;at(TL.DARK);grad(0,0,BAY,FHT,"#5d7487","#26323d","#141b22");for(let k=0;k<4;k++){g.fillStyle=`rgba(190,215,235,${0.05+rnd()*0.1})`;g.fillRect(x0+rnd()*TW,y0,4+rnd()*14,TH);}
  RM(0,0,BAY,FHT,18,160);for(let k=0;k<3;k++)EM(k*1.2+0.06,0.95,1.08,2.7,"#ffe7c4");lineJ([0,1.2,2.4],[0.9,0.02],"#202830");
  // 10 베이지 석재 격자 + 창
  sd=21;at(TL.BEIGE);R(0,0,BAY,FHT,"#dccfb6");for(let i=0;i<4;i++)for(let j=0;j<5;j++){const k=0.95+rnd()*0.08;g.fillStyle=`rgb(${220*k|0},${207*k|0},${182*k|0})`;g.fillRect(x0+i*0.9*mx+1,Y(j*0.76+0.76)+1,0.9*mx-2,0.76*my-2);}
  RM(0,0,BAY,FHT,190,0);win(0.9,1.0,1.8,1.55,{mull:2,frame:"#3d4a48",g0:"#88a8a4",g1:"#3f6461",g2:"#22383a"});
  // 11 청록 유리
  sd=22;at(TL.GREEN);grad(0,0,BAY,FHT,"#86b7ae","#3f7a72","#244a46");RM(0,0,BAY,FHT,22,130);for(let k=0;k<3;k++)EM(k*1.2+0.06,0.95,1.08,2.75,"#f4f0dc");
  R(0,0,BAY,0.85,"#3b5f5a");lineJ([0,1.2,2.4],[0.85,3.75],"#c9d6d2");
  // 12 회색 핀 + 유리
  sd=23;at(TL.FIN);R(0,0,BAY,FHT,"#c8c9c5");win(0.35,0.6,2.9,2.9,{mull:2,tr:2.2,frame:"#5a5e60",g0:"#9db1ba",g1:"#577080",g2:"#2f3e47"});R(0,0,0.3,FHT,"#dedfdb");R(3.3,0,0.3,FHT,"#dedfdb");R(0.3,0,0.06,FHT,"rgba(0,0,0,0.25)");noise(150,0.04);
  // 13 석재 패널(창 없음)
  sd=24;at(TL.STONE);for(let i=0;i<3;i++)for(let j=0;j<4;j++){const k=0.93+rnd()*0.1;g.fillStyle=`rgb(${200*k|0},${192*k|0},${176*k|0})`;g.fillRect(x0+i*1.2*mx,Y(j*0.95+0.95),1.2*mx,0.95*my);}lineJ([0,1.2,2.4],[0,0.95,1.9,2.85],"#8f877a");RM(0,0,BAY,FHT,200,0);noise(300,0.05);
  // 14 1층 유리(밝은 상점 유리, 짙은 틀)
  sd=25;at(TL.GLASS);R(0,0,BAY,FHT,"#d8d6d0");win(0.1,0.15,3.4,3.2,{mull:3,tr:2.6,frame:"#33373a",g0:"#b9ccd2",g1:"#6c8790",g2:"#3a4c54",blind:false,em:"#fff0d2"});R(0,3.35,BAY,0.45,"#dcd9d2");
  // 15 마감 3×3
  {at(TL.TRIM);const sw=TW/3,shh=TH/3;const sub=(r,fn)=>{const sx=x0+(r%3)*sw,sy=y0+((r/3)|0)*shh;g.save();g.beginPath();g.rect(sx,sy,sw,shh);g.clip();fn(sx,sy,sw,shh);g.restore();};
    const RMs=(r,rough,metal)=>{gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect((x0+(r%3)*sw)/4,(y0+((r/3)|0)*shh)/4,sw/4+0.5,shh/4+0.5);};
    sd=40;sub(TR.WHITE,(x,y,w,h)=>{g.fillStyle="#ecebe6";g.fillRect(x,y,w,h);for(let i=0;i<120;i++){g.fillStyle=`rgba(90,90,85,${0.03+rnd()*0.05})`;g.fillRect(x+rnd()*w,y+rnd()*h,1+rnd()*2,1+rnd()*2);}});RMs(TR.WHITE,215,0);
    sub(TR.ROOF,(x,y,w,h)=>{g.fillStyle="#8d8f8b";g.fillRect(x,y,w,h);for(let i=0;i<300;i++){const v=110+rnd()*80|0;g.fillStyle=`rgb(${v},${v},${v-4})`;g.fillRect(x+rnd()*w,y+rnd()*h,1.5,1.5);}});RMs(TR.ROOF,240,0);
    sub(TR.METAL,(x,y,w,h)=>{g.fillStyle="#404347";g.fillRect(x,y,w,h);g.fillStyle="rgba(255,255,255,0.08)";g.fillRect(x,y,w,h*0.3);});RMs(TR.METAL,110,150);
    sub(TR.ORANGE,(x,y,w,h)=>{g.fillStyle="#cf6e3c";g.fillRect(x,y,w,h);g.fillStyle="rgba(0,0,0,0.12)";for(let k=0;k<6;k++)g.fillRect(x+k*w/6,y,1,h);});RMs(TR.ORANGE,150,40);
    sub(TR.BOARD,(x,y,w,h)=>{g.fillStyle="#3f6a52";g.fillRect(x,y,w,h);for(let i=0;i<9;i++){const C=["#f4efe0","#f6d36b","#e9a0a0","#a7cbe8","#ffffff","#c9e3b0"];g.fillStyle=C[(rnd()*C.length)|0];g.fillRect(x+4+rnd()*(w-26),y+4+rnd()*(h-30),12+rnd()*12,16+rnd()*12);}});RMs(TR.BOARD,200,0);
    sub(TR.WOOD,(x,y,w,h)=>{g.fillStyle="#8a5a36";g.fillRect(x,y,w,h);for(let k=0;k<8;k++){g.fillStyle=k%2?"#7a4d2e":"#94633e";g.fillRect(x,y+k*h/8,w,h/8-1);}});RMs(TR.WOOD,210,0);
    sub(TR.PAVR,(x,y,w,h)=>{g.fillStyle="#7a4a3c";g.fillRect(x,y,w,h);const n=6;for(let i=0;i<n;i++)for(let j=0;j<n*2;j++){const k=0.85+rnd()*0.25;g.fillStyle=`rgb(${168*k|0},${90*k|0},${70*k|0})`;g.fillRect(x+i*w/n+((j%2)*w/n/2)%w+1,y+j*h/(n*2)+1,w/n-2,h/(n*2)-2);}});RMs(TR.PAVR,225,0);
    sub(TR.PAVG,(x,y,w,h)=>{g.fillStyle="#9b9a95";g.fillRect(x,y,w,h);const n=4;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=0.92+rnd()*0.12;g.fillStyle=`rgb(${196*k|0},${194*k|0},${188*k|0})`;g.fillRect(x+i*w/n+1,y+j*h/n+1,w/n-2,h/n-2);}});RMs(TR.PAVG,225,0);
    sub(TR.BRICK,(x,y,w,h)=>{g.fillStyle="#b9a796";g.fillRect(x,y,w,h);for(let j=0;j<12;j++)for(let i=-1;i<4;i++){const k=0.85+rnd()*0.25;g.fillStyle=`rgb(${150*k|0},${66*k|0},${46*k|0})`;g.fillRect(x+i*w/3+(j%2)*w/6+1,y+j*h/12+1,w/3-2,h/12-2);}});RMs(TR.BRICK,220,0);}
  // 16 회색 금속 가로 패널 + 작은 네모창(83동 곡면)
  sd=26;at(TL.METAL);for(let j=0;j<5;j++){const k=0.94+rnd()*0.08;R(0,j*0.76,BAY,0.76,`rgb(${150*k|0},${156*k|0},${162*k|0})`);R(0,j*0.76,BAY,0.03,"#6f757b");}RM(0,0,BAY,FHT,90,170);
  win(1.4,1.3,0.8,0.8,{frame:"#55595d",blind:false});
  // 17 연회색 금속 패널 + 파란 띠 + 둥근 창(57동)
  sd=27;at(TL.STRIPE);R(0,0,BAY,FHT,"#d3d6d8");lineJ([0,1.2,2.4],[1.27,2.54],"#a9aeb2");R(0,0.35,BAY,0.16,"#3d6fb0");RM(0,0,BAY,FHT,120,120);RM(0,0.35,BAY,0.16,150,60);
  win(0.25,1.0,1.9,1.7,{mull:2,frame:"#4c5257"});g.fillStyle="#3a4a52";g.beginPath();g.arc(x0+3.0*mx,Y(1.9),0.36*mx,0,7);g.fill();g.fillStyle="#7aa0b4";g.beginPath();g.arc(x0+3.0*mx,Y(1.9),0.28*mx,0,7);g.fill();
  // 18 주황 패널 + 네모창(57-1동)
  sd=28;at(TL.ORANGE);R(0,0,BAY,FHT,"#d88e52");for(let i=0;i<3;i++){const k=0.94+rnd()*0.1;R(i*1.2,0,1.2,FHT,`rgba(${226*k|0},${150*k|0},${92*k|0},0.6)`);}lineJ([0,1.2,2.4],[0.02],"#a8683a");RM(0,0,BAY,FHT,160,30);
  win(0.5,1.0,1.1,1.55,{frame:"#3c3e40"});win(2.0,1.0,1.1,1.55,{frame:"#3c3e40"});
  // 19 흰 격자 틀 + 파란 유리(자하연식당 위층)
  sd=29;at(TL.JAHA);grad(0,0,BAY,FHT,"#5a93d0","#2f6aa8","#1f4a7c");RM(0,0,BAY,FHT,22,130);EM(0.3,0.5,3.0,2.9,"#fff0d0");
  for(let k=0;k<4;k++)R(0.15+k*0.75*1.25,0.4,0.05,3.1,"#cfd8e0");R(0,0,BAY,0.45,"#eeeeea");R(0,3.45,BAY,0.35,"#eeeeea");R(0,0,0.3,FHT,"#f1f1ed");R(3.3,0,0.3,FHT,"#f1f1ed");RM(0,0,BAY,0.45,215,0);
  // Close views use surfaces, not pictures of windows. Each pane, reveal and rail has its own UVs.
  for(const [t,pal,mortar] of [
    [TL.BROWN,[[74,57,55],[102,78,68],[92,67,59]],"#a39986"],
    [TL.CLAY,[[141,107,78],[159,126,93],[151,116,86]],"#b5a18c"],
    [TL.RUST,[[133,64,44],[157,83,60],[152,71,50]],"#b39c86"]]){
    at(t);brick(0,0,BAY,FHT,pal,.075,.226,mortar);RM(0,0,BAY,FHT,224,0);
  }
  at(TL.CLAD);R(0,0,BAY,FHT,"#d6d2c8");noise(430,.065);
  lineJ([0,1.8],[0,1.28,2.54],"#a7a59f");RM(0,0,BAY,FHT,202,0);
  at(TL.SAND);R(0,0,BAY,FHT,"#bba99a");noise(390,.07);
  lineJ([0,1.8],[0,.95,1.90,2.85],"#978c82");RM(0,0,BAY,FHT,213,0);
  at(TL.LITES);
  const glassColors=[["#89999c","#425655","#2f3936"],["#7396a3","#43717c","#254451"],
    ["#485761","#343e49","#202832"],["#9fbac1","#78979b","#5d7178"]];
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const x=i*BAY/4,y=j*FHT/2,w=BAY/4,h=FHT/2,colors=glassColors[i];
    grad(x,y,w,h,...colors);RM(x,y,w,h,i===2?34:68,i===2?166:96);
    if(j){const blind=h*(.20+.065*i);R(x,y+h-blind,w,blind,i===2?"#798184":"#b7b8aa");
      for(let row=.04;row<blind;row+=.078)R(x,y+h-row,w,.011,"rgba(69,66,58,0.42)");
      EM(x,y,w,h-blind,"#e8ca9a");
    }else EM(x,y,w,h,"#edd8ba");
  }
  at(TL.MEMBERS);
  const coatings=["#404344","#a3a5a2","#d7d7cd","#875c3c","#645649","#94b5ae","#587f80","#adc0b7"];
  for(let i=0;i<coatings.length;i++){const x=(i%4)*BAY/4,y=(i>>2)*FHT/2;
    R(x,y,BAY/4,FHT/2,coatings[i]);RM(x,y,BAY/4,FHT/2,i>4?88:155,i>4?65:35);}
  at(TL.ENTRY);
  grad(0,0,BAY*.5,FHT,"#45645f","#304a42","#243831");
  grad(BAY*.5,0,BAY*.25,FHT,"#718e86","#497e77","#345a52");
  R(BAY*.75,0,BAY*.25,FHT,"#e6b544");
  for(let row=0;row<6;row++)for(let col=0;col<6;col++)
    R(BAY*(.766+col*.038),FHT*(.052+row*.161),BAY*.014,FHT*.082,"#f9cd60");
  RM(0,0,BAY*.75,FHT,68,88);RM(BAY*.75,0,BAY*.25,FHT,215,0);
  const crest = new Image();
  await new Promise((resolve, reject) => {
    crest.onload = () => {
      g.drawImage(crest, x0+TW*.19, y0+TH*.425, TW*.12, TH*.15);
      resolve();
    };
    crest.onerror = reject;
    crest.src = emblem;
  });
  const suffix = S === 512 ? '-small' : '';
  const maps = {
    ['color' + suffix]: c.toDataURL(),
    ['emissive' + suffix]: ce.toDataURL(),
    ['roughness-metalness' + suffix]: cr.toDataURL()
  };
  if (S === 512) {
    // Match the longest-edge cap and Canvas2D resampling in perf.js's mobile guard.
    const cap = 512;
    const scale = cap / Math.max(c.width, c.height);
    const [capped, ctx] = cv(Math.round(c.width * scale), Math.round(c.height * scale));
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, 0, 0, capped.width, capped.height);
    maps['color-capped'] = capped.toDataURL();
  }
  return maps;
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROME});
  try {
    const png = await fs.readFile(path.join(textureDir, 'snu-emblem-96.png'));
    const emblem = 'data:image/png;base64,' + png.toString('base64');
    const fallbackAtlasImages = [];
    const previewWidths = {'color-small':64, 'emissive-small':32, 'roughness-metalness-small':16};
    for (const width of [1024, 512]) {
      // Use a fresh page per size. Chromium can reuse a downsampled emblem
      // from an earlier draw and produce a different crest on the smaller atlas.
      const page = await browser.newPage();
      const maps = await page.evaluate(drawAtlas, {width, emblem});
      await page.close();
      for (const [channel, url] of Object.entries(maps)) {
        const file = path.join(textureDir, `humsoc-${channel}.webp`);
        const pixels = Buffer.from(url.slice(url.indexOf(',')+1), 'base64');
        await sharp(pixels).webp({lossless:true, effort:6}).toFile(file);
        const previewWidth = previewWidths[channel];
        if (previewWidth) {
          const options = channel === 'color-small' ? {quality:90, effort:6} : {lossless:true, effort:6};
          const preview = await sharp(pixels).resize({width:previewWidth}).webp(options).toBuffer();
          fallbackAtlasImages.push('data:image/webp;base64,' + preview.toString('base64'));
        }
      }
    }
    const zone = path.resolve(__dirname, '../zone-humsoc.js');
    const source = await fs.readFile(zone, 'utf8');
    const block = /^const fallbackAtlasImages=\[[^\n]*\];$/m;
    if (!block.test(source)) throw new Error('Missing fallbackAtlasImages declaration in ' + zone);
    const updated = source.replace(block, 'const fallbackAtlasImages=' + JSON.stringify(fallbackAtlasImages) + ';');
    if (source !== updated) await fs.writeFile(zone, updated);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode=1; });
