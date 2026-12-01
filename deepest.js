/* Deepest 딥러닝 연구 학회 (deepest.js) — window.Deepest
   서울대 컴퓨터공학부 기반 딥러닝 연구 학회 Deepest(https://deepest.ai/)를 캠퍼스에 넣는 모듈.
   - 301동 외벽 두 곳(정면 아트리움 유리벽 입구 옆 + 서쪽 탑 출입구 옆)에 NeurIPS 논문 양식을 꼭 닮은
     3D 리크루팅 공고 페이퍼를 마스킹 테이프로 붙여 둔다(CanvasTexture 768x1024 1장 공유, 220m 밖 숨김).
   - 공고 가까이에서 E를 누르거나 301동 건물 카드에서 열면 LaTeX/NeurIPS 스타일 공고 카드가 뜨고,
     바로 Deepest 가입, 부록(Appendix A) 이스터에그, 학회 이벤트로 이어진다.
   - 이벤트 3종:
     1) Deepest 주간 세미나 Q&A 디펜스 (Navier-Stokes, 분산 GPU 통신, VLM 환각, SoundFX, Physics AI)
     2) 관악 몬스터 스피드런 AI 챌린지 (RL 하이퍼파라미터 튜닝 & 6x6 캔버스 라이브 시뮬레이션, 16스텝 컷 심사위원 특별상)
     3) Deepest AI Day 공개 행사 운영 (Robotics, RecSys, Drug Discovery 트랙)
   저장: localStorage gwanak-deepest-v1 + RPGSave.register("deepest"). ?deepest=0 끄기.
   API: window.Deepest = { ready, off, S, posters, openPaper, openAppendix, openHub, startSeminar, startSpeedrun, startAIDay } */
(function(){
"use strict";
if(window.Deepest)return;
const API=window.Deepest={ready:false,posters:[]};
if(typeof document==="undefined"||/[?&]deepest=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("deepest.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("deepest",()=>({v:1,read:0,appendix:0,semDay:-1,semDone:0,semPerfect:0,spdDay:-1,spdBest:99,spdPlays:0,aiDay:-1,aiTracks:{},totalEvents:0}));
const S=()=>ST.S;API.S=S;
K.cap("deepest",{label:L("Deepest 학회 활동","Deepest society activities"),xp:90,money:12000,rep:4,free:3});

const FZ=x=>1273.7+(x-109)*(-0.5/35);
const PY=x=>151.0+0.08*(x-126);
const clubNm=()=>T(()=>window.Clubs&&Clubs.nm("deepest"),"Deepest");
const isJoined=()=>T(()=>window.Clubs&&Clubs.C&&Clubs.C.joined.includes("deepest"),false);
function addClubPts(pts,rom){
  try{if(window.Clubs&&Clubs.C){if(isJoined())Clubs.C.pts.deepest=(Clubs.C.pts.deepest||0)+pts;if(rom)Clubs.addRoman(rom,"Deepest");}}catch(_){}
}
function giveTitle(t){
  try{const St=window.RPGX&&RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}return;}}catch(_){}
  K.toast("🏅 "+t);
}
function egg(id){try{window.Legends&&Legends.egg(id);}catch(_){}}

/* ───────── 스타일 (NeurIPS LaTeX 공고 카드 + 미니게임 UI) ───────── */
function css(){
  if($("dp-css"))return;
  const s=document.createElement("style");s.id="dp-css";
  s.textContent=`
.dp-paper{background:#faf8f1;color:#181818;border:1px solid #d5cfc0;border-radius:6px;padding:14px 16px;font-family:Georgia,"Times New Roman","Noto Serif KR",serif;line-height:1.5;box-shadow:0 3px 12px rgba(0,0,0,.22);position:relative;margin:4px 0 8px}
.dp-rule-top{height:3px;background:#111;margin:0 0 8px}
.dp-rule-bot{height:1px;background:#111;margin:8px 0 6px}
.dp-title{text-align:center;font-size:16px;font-weight:700;line-height:1.28;color:#111}
.dp-authors{text-align:center;font-size:11.5px;color:#333;margin:5px 0 8px}
.dp-authors a{color:#1f4e99;text-decoration:none;font-weight:700}
.dp-abs-h{text-align:center;font-size:12px;font-weight:700;margin:4px 0 3px}
.dp-abs{font-size:11.5px;margin:0 10px 8px;color:#222;text-align:left}
.dp-sec{font-size:12.5px;font-weight:700;margin:8px 0 3px;color:#111}
.dp-p{font-size:11.5px;margin:0 0 5px;color:#242424}
.dp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;margin:6px 0}
@media (max-width:520px){.dp-grid{grid-template-columns:1fr}}
.dp-fig{background:#fff;border:1px solid #d8d4c8;border-radius:4px;padding:5px;text-align:center}
.dp-cap{font-size:10.5px;color:#444;margin-top:3px}
.dp-tbl{width:100%;border-collapse:collapse;font-size:11px;margin:2px 0;background:#fff}
.dp-tbl th,.dp-tbl td{padding:3px 4px;text-align:center}
.dp-tbl thead tr{border-top:2px solid #111;border-bottom:1px solid #333}
.dp-tbl tbody tr:last-child{border-bottom:2px solid #111;background:#eef4ff;font-weight:700}
.dp-foot{border-top:1px solid #999;margin-top:8px;padding-top:4px;font-size:10px;color:#555}
.dp-sticky{display:inline-block;background:#fff08a;color:#3a2d00;padding:5px 8px;margin-top:6px;border-radius:3px;font-family:"Malgun Gothic",sans-serif;font-size:11.5px;transform:rotate(-1.2deg);box-shadow:0 2px 5px rgba(0,0,0,.18)}
.dp-knobs{display:grid;gap:6px;margin:6px 0}
.dp-krow{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}
.dp-krow b{min-width:86px}
.dp-krow button{padding:4px 8px;border-radius:6px;border:1px solid rgba(150,150,150,.4);background:rgba(255,255,255,.06);color:inherit;cursor:pointer;font-size:11.5px}
.dp-krow button.on{background:#3b6ee8;color:#fff;border-color:#5f8eff;font-weight:700}
.dp-log{font-family:ui-monospace,Menlo,monospace;font-size:11.5px;background:#0e1722;color:#9de8ff;border:1px solid #2b4459;border-radius:6px;padding:7px 9px;min-height:42px;margin:6px 0;line-height:1.45}
.dp-cv{display:block;margin:6px auto;border-radius:6px;border:1px solid #384654;background:#131b24;max-width:100%}`;
  document.head.appendChild(s);
}

/* ───────── 3D NeurIPS 스타일 공고 텍스처 (768x1024, 1장 공유) ───────── */
function* makePosterTexture(){
  const TH=window.THREE;
  const c=document.createElement("canvas");c.width=768;c.height=1024;
  const g=c.getContext("2d");
  // 배경 (유리 위 종이 테두리 그림자 느낌)
  g.fillStyle="#222a33";g.fillRect(0,0,768,1024);
  g.fillStyle="rgba(0,0,0,0.38)";g.fillRect(26,26,724,980);
  // 종이 본체
  g.fillStyle="#faf8f1";g.fillRect(18,18,732,988);
  g.strokeStyle="#cfc7b4";g.lineWidth=2;g.strokeRect(18,18,732,988);
  // 미세한 종이 질감
  let sd=20161215;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  for(let i=0;i<1400;i++){
    if(i%128===0)yield;
    g.fillStyle=rn()<0.5?"rgba(120,105,80,0.035)":"rgba(255,255,255,0.05)";g.fillRect(20+rn()*728,20+rn()*984,2,2);}

  yield;
  // NeurIPS 상단 굵은 줄 & 제목 & 얇은 줄
  g.fillStyle="#111111";g.fillRect(62,64,644,6);
  g.textAlign="center";g.fillStyle="#111111";
  g.font="bold 37px Georgia,'Times New Roman',serif";
  g.fillText("Deepest Is All You Need:",384,114);
  g.font="bold 29px Georgia,'Times New Roman',serif";
  g.fillText("SNU CSE Deep Learning Society",384,152);
  g.fillRect(62,168,644,2);

  yield;
  // 저자 블록
  g.font="bold 21px Georgia,'Times New Roman',serif";g.fillStyle="#1a1a1a";
  g.fillText("Deepest Research Society",384,202);
  g.font="17px Georgia,'Times New Roman',serif";g.fillStyle="#333333";
  g.fillText("Dept. of Computer Science and Engineering, SNU",384,228);
  g.font="bold 16px Georgia,'Times New Roman',serif";g.fillStyle="#1c4d9c";
  g.fillText("Est. Dec 2016   |   120+ Alumni   |   https://deepest.ai",384,254);

  yield;
  // Abstract
  g.font="bold 19px Georgia,'Times New Roman',serif";g.fillStyle="#111";
  g.fillText("Abstract",384,292);
  g.textAlign="left";g.font="15.5px Georgia,'Times New Roman',serif";g.fillStyle="#222";
  const absLines=[
    "We explore the fundamentals of deep learning to make a real-world",
    "impact. Every week members run Deepest Seminars, build seasonal",
    "Projects, host Deepest AI Day, and train on free A100+ GPUs.",
    "Open to anyone with curiosity and passion for deep learning."
  ];
  absLines.forEach((ln,i)=>g.fillText(ln,102,318+i*22));

  yield;
  // Section 1
  g.font="bold 20px Georgia,'Times New Roman',serif";g.fillStyle="#111";
  g.fillText("1   Introduction",62,424);
  g.font="15.5px Georgia,'Times New Roman',serif";g.fillStyle="#222";
  g.fillText("Studying deep learning alone often hits local minima and CUDA OOM.",62,450);
  g.fillText("We propose Deepest: a collaborative CSE community at Bldg 301.",62,472);

  yield;
  // Figure 1 (왼쪽: 학습 곡선 플롯)
  g.fillStyle="#ffffff";g.fillRect(62,498,308,218);
  g.strokeStyle="#c9c4b8";g.lineWidth=1.5;g.strokeRect(62,498,308,218);
  // 축과 눈금
  g.strokeStyle="#333";g.lineWidth=2;
  g.beginPath();g.moveTo(96,522);g.lineTo(96,684);g.lineTo(352,684);g.stroke();
  g.strokeStyle="#e5e2d9";g.lineWidth=1;
  for(let k=1;k<=3;k++){const yy=684-k*48;g.beginPath();g.moveTo(97,yy);g.lineTo(350,yy);g.stroke();}
  // Solo 점선 (정체)
  g.strokeStyle="#8b929a";g.lineWidth=2.5;g.setLineDash([6,5]);
  g.beginPath();g.moveTo(98,662);g.bezierCurveTo(175,642,245,648,346,632);g.stroke();
  g.setLineDash([]);
  // Deepest (Ours) 파란 곡선 (임팩트 급상승)
  g.strokeStyle="#1f58c9";g.lineWidth=3.5;
  g.beginPath();g.moveTo(98,668);g.bezierCurveTo(160,625,220,552,346,530);g.stroke();
  // Loss 빨간 곡선 (매끈한 수렴)
  g.strokeStyle="#c9362b";g.lineWidth=2.5;
  g.beginPath();g.moveTo(98,538);g.bezierCurveTo(165,610,235,660,346,672);g.stroke();
  yield;
  // 범례
  g.font="bold 12px sans-serif";
  g.fillStyle="#1f58c9";g.fillText("— Impact (Ours)",236,544);
  g.fillStyle="#c9362b";g.fillText("— Loss (A100+)",236,562);
  g.fillStyle="#666";g.fillText("-- Solo Study",236,580);
  g.fillStyle="#333";g.font="12px Georgia,serif";g.textAlign="center";
  g.fillText("Weeks in Semester",224,704);
  g.font="italic 14px Georgia,serif";g.fillText("Figure 1: Real-world impact vs. loss.",216,736);

  yield;
  // Table 1 (오른쪽: LaTeX booktabs 표)
  g.textAlign="left";g.font="bold 14.5px Georgia,serif";g.fillStyle="#111";
  g.fillText("Table 1: Ablation study at Bldg 301.",392,512);
  const tx=390,tw=316;
  g.fillStyle="#ffffff";g.fillRect(tx,522,tw,146);
  g.fillStyle="#e9f1ff";g.fillRect(tx,628,tw,38);
  g.fillStyle="#111";g.fillRect(tx,522,tw,3);g.fillRect(tx,556,tw,1.5);g.fillRect(tx,666,tw,3);
  g.font="bold 14px Georgia,serif";g.fillStyle="#111";
  g.fillText("Method",tx+8,544);g.fillText("A100+",tx+138,544);g.fillText("Sem.",tx+208,544);g.fillText("AI Day",tx+258,544);
  g.font="14px Georgia,serif";g.fillStyle="#333";
  g.fillText("Solo Study",tx+8,582);g.fillText("-",tx+154,582);g.fillText("-",tx+218,582);g.fillText("-",tx+276,582);
  g.fillText("Random Blog",tx+8,612);g.fillText("-",tx+154,612);g.fillText("?",tx+218,612);g.fillText("-",tx+276,612);
  g.font="bold 14.5px Georgia,serif";g.fillStyle="#0d2c6b";
  g.fillText("Deepest (Ours)",tx+8,652);g.fillText("Free",tx+140,652);g.fillText("Yes",tx+208,652);g.fillText("Yes",tx+264,652);

  yield;
  // Section 2 (오른쪽 표 아래)
  g.font="bold 18px Georgia,serif";g.fillStyle="#111";
  g.fillText("2   How to Join",392,704);
  g.font="14.5px Georgia,serif";g.fillStyle="#222";
  g.fillText("Spring (Feb-Mar) / Fall (Aug-Sep)",392,728);
  g.fillStyle="#1c4d9c";g.fillText("Contact: team@deepest.ai",392,748);

  yield;
  // Section 3 (하단)
  g.font="bold 20px Georgia,serif";g.fillStyle="#111";
  g.fillText("3   Core Activities & Highlights",62,792);
  g.font="15.5px Georgia,serif";g.fillStyle="#222";
  g.fillText("• Deepest Seminar (Weekly)   • Deepest Project (Papers & OSS)",62,820);
  g.fillText("• Deepest AI Day (Robotics, RecSys, Drug Discovery) & Alumni",62,844);
  g.fillText("• Venues: ECCV, CVPRW, NeurIPS Speedrun Judge's Award",62,868);

  yield;
  // 하단 NeurIPS 각주 줄
  g.fillStyle="#444";g.fillRect(62,906,644,1.5);
  g.font="13.5px Georgia,serif";g.fillStyle="#444";
  g.fillText("39th Conference on Neural Information Processing Systems (NeurIPS 2026) — Bldg 301 Wall Track.",62,930);
  g.fillText("All majors, years, and researchers welcome. Free A100+ GPUs provided for members.",62,950);

  yield;
  // 오른쪽 아래 노란 포스트잇 (손글씨 느낌)
  g.save();g.translate(606,864);g.rotate(-0.07);
  g.fillStyle="rgba(0,0,0,0.16)";g.fillRect(-100,-34,206,78);
  g.fillStyle="#fff08a";g.fillRect(-104,-38,206,78);
  g.strokeStyle="#d9c452";g.lineWidth=1.5;g.strokeRect(-104,-38,206,78);
  g.textAlign="center";g.fillStyle="#b82323";g.font="bold 22px sans-serif";
  g.fillText(tr(L("Deepest 신입 모집!","Recruiting Now!")),0,-6);
  g.fillStyle="#2b2610";g.font="bold 17px sans-serif";
  g.fillText(tr(L("[E] 눌러서 공고 읽기","Press [E] to Read")),0,22);
  g.restore();

  yield;
  // 네 귀퉁이 마스킹 테이프
  const tape=(x,y,ang)=>{g.save();g.translate(x,y);g.rotate(ang);g.fillStyle="rgba(232,214,152,0.85)";g.fillRect(-48,-13,96,26);g.strokeStyle="rgba(180,160,105,0.45)";g.lineWidth=1;g.strokeRect(-48,-13,96,26);g.restore();};
  tape(52,44,-0.58);tape(716,44,0.58);tape(52,980,0.58);tape(716,980,-0.58);

  const tex=new TH.CanvasTexture(c);
  tex.colorSpace=TH.SRGBColorSpace||tex.colorSpace;
  tex.anisotropy=8;
  return tex;
}

/* ───────── 301동 외벽 3D 공고 배치 ───────── */
function placePosters(G){
  const TH=window.THREE;if(!TH||!G||!G.scene)return;
  const b301=(G.BYDONG&&G.BYDONG.get("301"))||G.B.find(b=>b.dong==="301");
  const spots=[];

  const engOn=window.EngTowers&&!window.EngTowers.off;
  if(engOn){
    // 1) 301동 정면 아트리움 입구 오른쪽 유리벽 (북쪽 광장 정면에서 보면 입구 바로 옆 유리칸 중앙)
    const fx=133.73,fz=FZ(fx)-0.11;
    const fSurf=T(()=>window.EngTowers&&EngTowers.surf301&&EngTowers.surf301(fx,FZ(fx)-0.5),null);
    const fy=(fSurf!=null?fSurf:PY(fx))+1.80;
    const Lf=Math.hypot(35,0.5);const nx=-0.5/Lf,nz=-35/Lf;
    spots.push({id:"front",x:fx,y:fy,z:fz,ry:Math.atan2(nx,nz),px:fx+nx*1.6,pz:fz+nz*1.6});
    // 2) 301동 서쪽 탑 출입구 옆 벽면 (b.door 계단길에서 올라와 서쪽 문 옆)
    const wx=106.76,wz=1375.0;
    const gh=(window.Roads&&Roads.groundHeight)?Roads.groundHeight(104.9,wz):G.hAt(104.9,wz);
    spots.push({id:"west",x:wx,y:gh+1.95,z:wz,ry:-Math.PI/2,px:wx-1.8,pz:wz});
  }else if(b301){
    const d=(b301.door!=null&&G.NODES&&G.NODES[b301.door])||b301.c;
    const sp=T(()=>G.freeSpot(d[0],d[1],b301.c[0],b301.c[1]),d);
    const gy=G.hAt(sp[0],sp[1]);
    spots.push({id:"board",x:sp[0],y:gy+1.65,z:sp[1],ry:0,px:sp[0],pz:sp[1],stand:true});
  }

  for(const sp of spots){
    const grp=new TH.Group();grp.name="deepest-neurips-poster-"+sp.id;
    grp.position.set(sp.x,sp.y,sp.z);grp.rotation.y=sp.ry;
    grp.visible=!G.P.inside&&Math.hypot(G.P.x-sp.x,G.P.z-sp.z)<220;
    G.scene.add(grp);
    API.posters.push({...sp,grp,lab:null});
  }
  if(!spots.length)return;
  function* makeDisplays(){
    const tex=yield* makePosterTexture();
    const matFront=new TH.MeshBasicMaterial({map:tex});
    const matBack=new TH.MeshLambertMaterial({color:0x3a4048});
    const PW=1.50,PH=2.00;
    const geoF=new TH.PlaneGeometry(PW,PH);
    const geoB=new TH.BoxGeometry(PW+0.04,PH+0.04,0.03);
    for(const sp of API.posters){
      yield;
      const back=new TH.Mesh(geoB,matBack);back.position.z=-0.02;sp.grp.add(back);
      const front=new TH.Mesh(geoF,matFront);front.position.z=0.002;sp.grp.add(front);
      sp.grp.visible=!G.P.inside&&Math.hypot(G.P.x-sp.x,G.P.z-sp.z)<220;
      if(sp.stand){
        const legG=new TH.BoxGeometry(0.08,1.5,0.08);
        for(const s of [-0.65,0.65]){const lg=new TH.Mesh(legG,matBack);lg.position.set(s,-1.1,-0.02);sp.grp.add(lg);}
      }
      yield;
      try{
        const lab=G.makeLabel(tr(L("📄 NeurIPS 공고?","📄 NeurIPS Paper?")),tr(L("301동 Deepest 모집","Bldg 301 Deepest")));
        lab.scale.multiplyScalar(0.46);lab.position.set(sp.x,sp.y+1.36,sp.z);
        lab.visible=!G.P.inside&&Math.hypot(G.P.x-sp.x,G.P.z-sp.z)<28;
        G.scene.add(lab);sp.lab=lab;
      }catch(_){}
    }
  }
  const display=makeDisplays();
  if(!window.BuildQueue?.slices){
    while(!display.next().done){}
    return;
  }
  // Interaction and walk-to coordinates are already live. Prepare the shared print
  // just outside the 220m visibility radius, even when entering via teleport.
  function distance(){
    if(!G.P||G.P.inside)return Infinity;
    let nearest=Infinity;
    for(const p of API.posters)nearest=Math.min(nearest,Math.hypot(G.P.x-p.x,G.P.z-p.z));
    return nearest<=260?nearest:Infinity;
  }
  BuildQueue.slices("DEEPEST.poster",deadline=>{
    let part;
    do{part=display.next();}while(!part.done&&performance.now()<deadline);
    return part.done;
  },distance);
}

/* ───────── 카드 1: NeurIPS 스타일 공고 페이퍼 뷰어 ───────── */
function svgFig1(){
  return `<svg viewBox="0 0 210 112" style="width:100%;max-width:210px;height:auto;display:block;margin:0 auto" aria-label="Deepest impact curve">
    <rect x="0" y="0" width="210" height="112" fill="#fff"/>
    <line x1="26" y1="12" x2="26" y2="92" stroke="#333" stroke-width="1.4"/>
    <line x1="26" y1="92" x2="198" y2="92" stroke="#333" stroke-width="1.4"/>
    <line x1="27" y1="66" x2="196" y2="66" stroke="#ece8df" stroke-width="1"/>
    <line x1="27" y1="40" x2="196" y2="40" stroke="#ece8df" stroke-width="1"/>
    <path d="M28,82 C75,72 125,75 194,68" fill="none" stroke="#8b929a" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="M28,85 C68,62 115,24 194,16" fill="none" stroke="#1f58c9" stroke-width="2.4"/>
    <path d="M28,22 C70,58 120,82 194,88" fill="none" stroke="#c9362b" stroke-width="1.8"/>
    <text x="128" y="25" font-size="8.5" font-weight="bold" fill="#1f58c9">— Impact (Ours)</text>
    <text x="128" y="36" font-size="8.5" font-weight="bold" fill="#c9362b">— Loss (A100+)</text>
    <text x="128" y="47" font-size="8.5" fill="#666">-- Solo Study</text>
    <text x="112" y="106" font-size="8.5" text-anchor="middle" fill="#444">Weeks in Semester</text>
  </svg>`;
}
function openPaper(backBld){
  const G=K.G();if(!G)return;css();
  S().read++;ST.save();K.snd("open");
  const joined=isJoined();
  const title=L("📄 301동 벽면 공고 (NeurIPS 스타일)","📄 Bldg 301 Wall Paper (NeurIPS Style)");
  const sub=L("컴퓨터공학부 딥러닝 연구 학회 Deepest","SNU CSE Deep Learning Research Society Deepest");
  const html=`<figure style="margin:0 0 8px"><img src="art/deepest-poster-wall.jpg" alt="" loading="lazy" style="width:100%;border-radius:8px;display:block;box-shadow:0 2px 10px rgba(0,0,0,.28)"></figure><div class="dp-paper">
    <div class="dp-rule-top"></div>
    <div class="dp-title">Deepest Is All You Need:<br>${E(L("서울대 컴퓨터공학부 딥러닝 연구 학회 신입 모집","Recruiting Curious Minds at SNU CSE"))}</div>
    <div class="dp-rule-bot"></div>
    <div class="dp-authors"><b>Deepest Research Society</b><br>${E(L("서울대학교 컴퓨터공학부 기반, 2016년 12월 창립, 알럼나이 120명 이상","Founded at SNU CSE in Dec 2016, 120+ Global Alumni"))}<br><a href="https://deepest.ai/" target="_blank" rel="noopener">https://deepest.ai/</a> &nbsp; team@deepest.ai</div>
    <div class="dp-abs-h">Abstract</div>
    <p class="dp-abs">${E(L("우리는 딥러닝의 본질적인 원리를 탐구하여 세상에 진짜 임팩트를 만들고자 한다. 매주 최신 주제를 토론하는 Deepest Seminar, 팀별 연구와 논문 및 오픈소스에 도전하는 Deepest Project, Robotics와 RecSys와 Drug Discovery 등 공개 특집 행사 Deepest AI Day를 운영하며, 모든 학회원에게 A100급 이상 GPU를 무료로 지원한다.","We explore the fundamentals of deep learning to make a real-world impact. Members run weekly Deepest Seminars, build seasonal Deepest Projects for papers and open source, host Deepest AI Day on tracks like Robotics, RecSys, and Drug Discovery, and receive free A100+ GPU access."))}</p>
    <div class="dp-sec">1 &nbsp; ${E(L("소개 및 활동","Introduction & Activities"))}</div>
    <p class="dp-p">${E(L("딥러닝에 호기심과 열정이 있다면 전공, 학년, 소속에 상관없이 누구나 지원할 수 있다. 전반기(2~3월)와 후반기(8~9월)마다 새 기수를 맞이한다.","Anyone with curiosity and passion for deep learning can apply regardless of major or year. Recruiting opens every Spring (Feb-Mar) and Fall (Aug-Sep)."))}</p>
    <div class="dp-grid">
      <div class="dp-fig">${svgFig1()}<div class="dp-cap">${E(L("Figure 1: 학기 중 연구 임팩트와 손실 곡선.","Figure 1: Semester impact vs. training loss."))}</div></div>
      <div>
        <table class="dp-tbl">
          <thead><tr><th>Method</th><th>A100+</th><th>Sem.</th><th>AI Day</th></tr></thead>
          <tbody>
            <tr><td>Solo Study</td><td>-</td><td>-</td><td>-</td></tr>
            <tr><td>Random Blog</td><td>-</td><td>?</td><td>-</td></tr>
            <tr><td>Deepest (Ours)</td><td>Free</td><td>✓</td><td>✓</td></tr>
          </tbody>
        </table>
        <div class="dp-cap">${E(L("Table 1: 301동 기준 환경 비교 (볼드체가 우리 학회).","Table 1: Ablation at Bldg 301 (bold = ours)."))}</div>
      </div>
    </div>
    <div class="dp-sec">2 &nbsp; ${E(L("주요 발자취","Selected Highlights"))}</div>
    <p class="dp-p">${E(L("ECCV, CVPRW 논문 발표, NeurIPS 포켓몬 스피드런 AI 챌린지 심사위원 특별상, Physics AI와 SoundFX 파운데이션 모델 등 AI 스타트업 창업, 그리고 세계 연구실과 기업을 잇는 Deepest Networking.","Publications at ECCV and CVPRW, a NeurIPS Pokémon Speedrunning Challenge Judge's Award, AI startups in Physics AI and SoundFX foundation models, and global Deepest Networking across leading labs."))}</p>
    <div class="dp-foot">39th Conference on Neural Information Processing Systems (NeurIPS 2026) — Bldg 301 Wall Track.</div>
    <div class="dp-sticky">${E(L("Reviewer #2 메모: \"Strong Accept. 잠깐, 이거 논문인 척하는 동아리 홍보지잖아? ...그래도 Strong Accept.\"","Reviewer #2 note: \"Strong Accept. Wait, is this a club recruitment flyer disguised as a NeurIPS paper? ...Still Strong Accept.\""))}</div>
  </div>`;
  G.cardOpen(title,sub,html);
  if(!joined&&window.Clubs&&Clubs.join&&Clubs.C.joined.length<Clubs.MAXJOIN){
    G.act(L("✍️ Deepest 가입하기","✍️ Join Deepest"),()=>{if(Clubs.join("deepest"))openPaper(backBld);},true);
  }else if(joined&&window.Clubs&&Clubs.clubCard){
    G.act(L("🚪 🧠 Deepest 학회방 열기","🚪 🧠 Open Deepest Club Room"),()=>Clubs.clubCard("deepest",backBld),true);
  }
  G.act(L("🎯 Deepest 이벤트 보기","🎯 Open Deepest Events"),()=>openHub(backBld),joined);
  G.act(L("📎 부록(Appendix A) 펼쳐 보기","📎 Read Appendix A"),()=>openAppendix(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openPaper=openPaper;

function openAppendix(backBld){
  const G=K.G();if(!G)return;css();
  S().appendix=1;ST.save();egg("dp_appendix");K.snd("good");
  const html=`<div class="dp-paper">
    <div class="dp-sec">Appendix A &nbsp; ${E(L("하이퍼파라미터 및 생활 수칙","Hyperparameters & Healthy Lab Guidelines"))}</div>
    <table class="dp-tbl">
      <thead><tr><th>${E(L("항목","Parameter"))}</th><th>${E(L("권장값","Value"))}</th></tr></thead>
      <tbody>
        <tr><td>GPU Resource</td><td>A100+ (Free for members)</td></tr>
        <tr><td>${E(L("권장 수면","Recommended Sleep"))}</td><td>${E(L("하루 7시간 이상 (건강 최우선)","7+ hours/day (rest first)"))}</td></tr>
        <tr><td>${E(L("세미나 질문","Seminar Questions"))}</td><td>${E(L("무제한 (엉뚱한 질문 환영)","Unlimited (curious ones encouraged)"))}</td></tr>
        <tr><td>${E(L("지원 자격","Prerequisites"))}</td><td>${E(L("호기심 + 열정 (전공 무관)","Curiosity + passion (any major)"))}</td></tr>
      </tbody>
    </table>
    <p class="dp-p" style="margin-top:8px">${E(L("부록 맨 끝의 작은 주석: \"301동 언덕을 걸어 올라오면 워밍업 에폭 1회 완료로 인정합니다.\"","Tiny footnote at the end: \"Walking up the hill to Bldg 301 counts as one warmup epoch.\""))}</p>
  </div>`;
  G.cardOpen(L("📎 Appendix A (숨은 부록)","📎 Appendix A (Hidden Supplement)"),"Deepest NeurIPS Paper",html);
  G.act(L("📄 본문으로","📄 Back to Paper"),()=>openPaper(backBld),true);
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openAppendix=openAppendix;

/* ───────── 카드 2: Deepest 이벤트 허브 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();
  const trackN=Object.keys(st.aiTracks||{}).length;
  const spdTxt=st.spdBest<99?L("최고 {#}스텝","Best {#} steps",st.spdBest):L("미도전","Not tried");
  const accTxt=st.bestAcc?L("최고 {#}%","Best {#}%",st.bestAcc):L("미도전","Not tried");
  const html=`<figure style="margin:0 0 8px"><img src="art/deepest-seminar.jpg" alt="" loading="lazy" style="width:100%;border-radius:8px;display:block;box-shadow:0 2px 10px rgba(0,0,0,.28)"></figure>
    <p>${E(L("서울대 컴퓨터공학부 기반 딥러닝 연구 학회 Deepest(deepest.ai)의 정기 활동과 특별 챌린지에 참여해 보세요.","Join weekly activities and special challenges hosted by Deepest (deepest.ai), the SNU CSE deep learning research society."))}</p>
    <p class="note">${E(L("소속: {s} / 세미나 {#}회 / 스피드런: {s} / 학습 관제: {s} / AI Day {#}/3","Status: {s} / Seminars: {#} / Speedrun: {s} / Loss Lab: {s} / AI Day {#}/3",isJoined()?L("Deepest 학회원","Deepest Member"):L("방문자(체험 가능)","Visitor (open to try)"),st.semDone,spdTxt,accTxt,trackN))}</p>`;
  G.cardOpen("🧠 "+clubNm()+" "+L("이벤트","Events"),L("301동 컴퓨터공학부 딥러닝 연구 학회","Bldg 301 SNU CSE Deep Learning Society"),html);
  G.act(L("📄 301동 NeurIPS 스타일 공고 읽기","📄 Read Bldg 301 NeurIPS Poster"),()=>openPaper(backBld),!st.read);
  G.act(L("🎤 Deepest 주간 세미나 Q&A","🎤 Weekly Deepest Seminar Q&A"),()=>startSeminar(backBld),!!st.read);
  G.act(L("📉 A100 실시간 학습 관제 (로스를 살려라!)","📉 A100 Live Loss Monitor"),()=>startLossLab(backBld));
  G.act(L("🎮 관악 몬스터 스피드런 AI 챌린지","🎮 Gwanak Monster Speedrun AI Challenge"),()=>startSpeedrun(backBld));
  G.act(L("🚀 Deepest AI Day 운영 이벤트","🚀 Host Deepest AI Day"),()=>startAIDay(backBld));
  if(isJoined()&&window.ClubSkills&&ClubSkills.cast){
    G.act(L("⚡ 🧠 A100 풀로드 추론 발동","⚡ 🧠 Cast A100 Full-Load Inference"),()=>{G.closeCard();ClubSkills.cast("deepest");});
  }
  if(window.Chuno&&Chuno.openGallery){
    G.act(L("🖼️ Deepest 명장면 일러스트 보기","🖼️ View Deepest Artworks"),()=>Chuno.openGallery(0,backBld));
  }
  if(!isJoined()&&window.Clubs&&Clubs.join&&Clubs.C.joined.length<Clubs.MAXJOIN){
    G.act(L("✍️ Deepest 바로 가입하기","✍️ Join Deepest Now"),()=>{if(Clubs.join("deepest"))openHub(backBld);});
  }
  if(!backBld&&!nearPoster()&&API.posters.length){
    G.act(L("🧭 301동 공고 앞으로 걸어가기","🧭 Walk to Bldg 301 Poster"),()=>{const p=API.posters[0];G.closeCard();try{G.walkTo(p.px,p.pz,null);}catch(_){}K.toast(L("301동 앞 NeurIPS 스타일 공고로 향합니다","Heading to the NeurIPS-style poster at Bldg 301"));});
  }
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

/* ───────── 이벤트 1: Deepest 주간 세미나 Q&A 디펜스 ───────── */
const SEMINARS=[
 {t:L("딥러닝으로 Navier-Stokes 방정식 풀기","Solving Navier-Stokes Equations with Deep Learning"),
  qs:[
   {q:L("학회원: \"그냥 데이터만 많이 넣으면 유체 방정식을 완벽히 외우지 않을까요?\"","Member: \"Can't we just throw more data at it and memorize fluid flow?\""),
    opts:[
     [L("물리 보존 법칙(PDE 잔차)을 손실 함수에 함께 넣어 외삽 안정성을 높인다","Include PDE physics residuals in the loss for better extrapolation"),1,L("\"맞아요! 데이터가 적은 영역에서도 물리 법칙이 길잡이가 돼 줍니다.\"","\"Right! Physics constraints guide the model even outside the training regime.\"")],
     [L("레이어를 1000층쯤 쌓고 GPU가 알아서 깨닫길 빈다","Stack 1000 layers and hope the GPU figures physics out"),0,L("화이트보드 앞에서 다들 웃는다. \"그건 학습보다 기도에 가까운데요!\"","Everyone chuckles. \"That sounds more like prayer than training!\"")],
     [L("유체가 복잡하니 물을 얼려서 고체로 가정한다","Fluids are hard so assume water is frozen solid"),0,L("\"고체역학 세미나는 옆 강의실이에요!\"","\"Solid mechanics seminar is down the hall!\"")]
    ]},
   {q:L("알럼나이(화상): \"해상도가 두 배 커져도 그대로 돌아가는 구조인가요?\"","Alumnus (video): \"Does your architecture generalize when grid resolution doubles?\""),
    opts:[
     [L("푸리에 신경 연산자(FNO)처럼 함수 공간에서 학습해 해상도 불변성을 노린다","Learn in function space like Fourier Neural Operators for resolution invariance"),1,L("\"정확합니다! 격자에 묶이지 않는 설계가 핵심이죠.\"","\"Spot on! Resolution-independent operators are the key.\"")],
     [L("해상도가 바뀌면 새 논문을 하나 더 쓰면 된다","If resolution changes, just write a new paper"),0,L("\"리뷰어 2가 당장 반박문을 쓸 답변이네요!\"","\"Reviewer #2 is already typing a rebuttal to that!\"")],
     [L("모니터 해상도를 낮춰서 눈대중으로 맞춘다","Lower the monitor resolution until it looks smooth"),0,L("\"그건 GPU가 아니라 시력 최적화잖아요!\"","\"That's optimizing eyesight, not the solver!\"")]
    ]},
   {q:L("학회원: \"기존 수치 해석기보다 진짜 빠른지 어떻게 검증하죠?\"","Member: \"How do we verify it actually beats classical numerical solvers?\""),
    opts:[
     [L("같은 정확도 기준에서 추론 시간, 에너지, 장기 롤아웃 오차를 공정하게 비교한다","Benchmark runtime, error, and long-horizon rollout at matched accuracy"),1,L("박수가 터진다. \"공정한 기준과 장기 안정성 비교, 완벽해요!\"","Applause breaks out. \"Matched-accuracy benchmarks and rollout stability, nailed it!\"")],
     [L("우리 모델이 잘 나온 한 장면만 슬라이드에 크게 넣는다","Show only the one cherry-picked frame that looked pretty"),0,L("\"체리피킹 경보! 실패 사례도 같이 보여 줘야 진짜 연구죠.\"","\"Cherry-picking alert! Showing failure cases is real science.\"")],
     [L("시계를 잠깐 멈추고 추론 속도를 잰다","Pause the stopwatch during inference"),0,L("\"그건 물리 법칙 위반입니다!\"","\"That violates the laws of physics!\"")]
    ]}
  ]},
 {t:L("분산 학습의 GPU 통신(All-Reduce) 최적화","Optimizing Distributed Training GPU Communication"),
  qs:[
   {q:L("학회원: \"A100 8장을 묶었는데 속도가 8배가 안 나오는 이유가 뭘까요?\"","Member: \"We linked 8 A100s, so why isn't training 8x faster?\""),
    opts:[
     [L("노드 간 그래디언트 동기화(All-Reduce) 통신 대기와 데이터 로딩 병목 때문이다","Gradient All-Reduce communication overhead and data-loader stalls"),1,L("\"빙고! 연산보다 통신이 발목을 잡는 순간이 꼭 오죠.\"","\"Bingo! Communication bottlenecks sneak up fast.\"")],
     [L("GPU 여덟 대가 서로 눈치를 보며 양보하고 있어서","The 8 GPUs are being too polite and letting each other go first"),0,L("\"귀여운 가설이지만 NVLink 프로파일러를 켜 봅시다!\"","\"Cute hypothesis, let's check the NVLink profiler instead!\"")],
     [L("전기가 301동 언덕을 올라오느라 지쳐서","Electricity got tired climbing the Bldg 301 hill"),0,L("\"언덕 탓은 사람만 합시다!\"","\"Only humans get to blame the hill!\"")]
    ]},
   {q:L("학회원: \"역전파가 다 끝날 때까지 통신을 기다리면 너무 아깝지 않나요?\"","Member: \"Isn't waiting for full backprop before syncing wasteful?\""),
    opts:[
     [L("뒤쪽 레이어 그래디언트부터 버킷으로 묶어 역전파와 통신을 중첩(Overlap)한다","Bucket gradients from later layers and overlap All-Reduce with backprop"),1,L("\"바로 DDP 핵심 원리죠! 유휴 시간이 확 줄어듭니다.\"","\"That's the core trick behind DDP! Idle bubbles vanish.\"")],
     [L("통신을 아예 끄고 각 GPU가 각자 믿는 모델을 학습한다","Disable sync and let every GPU follow its own heart"),0,L("\"그건 분산 학습이 아니라 독립 앙상블 8개예요!\"","\"That's 8 independent models, not distributed training!\"")],
     [L("케이블 길이를 가위로 잘라 짧게 만든다","Cut the network cable shorter with scissors"),0,L("\"서버실 출입 금지 1순위 답변입니다!\"","\"Fastest way to lose server room privileges!\"")]
    ]},
   {q:L("알럼나이(화상): \"메모리와 통신량을 동시에 줄이는 실전 팁 하나 꼽으면요?\"","Alumnus (video): \"One practical tip to shrink both memory and bandwidth?\""),
    opts:[
     [L("BF16 혼합 정밀도와 ZeRO 샤딩을 조합해 중복 상태를 나눈다","Combine BF16 mixed precision with ZeRO sharding to remove redundant state"),1,L("\"실무에서도 바로 쓰는 교과서적 해법입니다!\"","\"Textbook production solution right there!\"")],
     [L("가중치 절반을 무작위로 지우고 운에 맡긴다","Randomly delete half the weights and pray"),0,L("\"그건 프루닝이 아니라 모델 파괴예요!\"","\"That's model demolition, not pruning!\"")],
     [L("로그 출력을 끄면 메모리도 줄어들 것 같다","Turn off print logs to save VRAM"),0,L("\"터미널은 조용해지지만 OOM은 여전히 옵니다.\"","\"Quiet terminal, same OOM.\"")]
    ]}
  ]},
 {t:L("비전 언어 모델(VLM)의 환각 줄이기","Mitigating Hallucinations in Vision-Language Models"),
  qs:[
   {q:L("학회원: \"사진에 없는 고양이도 '고양이가 있다'고 우기는 이유가 뭘까요?\"","Member: \"Why does a VLM insist there's a cat in a photo with no cat?\""),
    opts:[
     [L("언어 사전 확률(Language Prior)이 실제 시각 단서보다 강하게 작동하기 때문이다","Strong language priors overriding the actual visual evidence"),1,L("\"정확해요! 자하연 사진만 보면 오리부터 떠올리는 것과 비슷하죠.\"","\"Exactly! Like guessing ducks exist in every Jahayeon photo.\"")],
     [L("모델이 관악 캠퍼스 고양이를 너무 보고 싶어서","Because the model misses campus cats too much"),0,L("\"마음은 이해하지만 지표에는 치명적이에요!\"","\"Relatable, yet terrible for precision!\"")],
     [L("이미지를 흑백으로 바꾸면 환각이 안 보일 것이다","Convert to grayscale so hallucinations blend in"),0,L("\"안 보이는 게 아니라 못 찾는 거잖아요!\"","\"Hiding the bug doesn't fix it!\"")]
    ]},
   {q:L("학회원: \"문장 전체가 아니라 세밀한 환각까지 잡으려면 어떤 보상 설계가 좋을까요?\"","Member: \"How do we catch fine-grained hallucinations instead of whole-caption scores?\""),
    opts:[
     [L("토큰과 영역 단위의 의미 복원 신호로 잘못된 개체나 속성을 정교하게 벌점 준다","Use fine-grained token and semantic reconstruction rewards to penalize false objects"),1,L("\"멋져요! ECCV 논문 흐름과도 딱 맞닿아 있네요.\"","\"Awesome! That aligns cleanly with modern semantic reconstruction approaches.\"")],
     [L("답변을 무조건 '잘 모르겠습니다' 한 문장으로 고정한다","Hardcode every answer to 'I am not sure'"),0,L("\"환각은 0%지만 유용성도 0%가 됩니다!\"","\"Zero hallucinations, zero usefulness!\"")],
     [L("모델에게 '거짓말하면 간식 없다'고 프롬프트에 쓴다","Prompt the model: 'No snacks if you lie'"),0,L("\"유쾌하지만 강화학습 보상이 더 확실하죠!\"","\"Funny, though proper RL rewards work better!\"")]
    ]},
   {q:L("알럼나이(화상): \"환각을 줄이다가 답변이 너무 짧아지면 어떻게 균형을 잡죠?\"","Alumnus (video): \"What if reducing hallucinations makes captions too brief?\""),
    opts:[
     [L("정밀도(Precision)와 재현율(Recall)을 함께 평가해 정보량 손실을 감시한다","Track both precision and recall together so informativeness doesn't collapse"),1,L("\"완벽한 균형 감각이에요! 오늘 세미나 최고 답변!\"","\"Balanced evaluation! Best answer of today's seminar!\"")],
     [L("문장 끝에 '정말입니다'를 열 번 붙여 길이를 늘린다","Pad the caption with 'truly' ten times"),0,L("\"글자 수 채우기 과제 느낌이 나는데요!\"","\"Feels like padding an essay word count!\"")],
     [L("짧으면 읽기 편하니까 그냥 장점이라고 적는다","Claim shorter captions are a UX feature"),0,L("\"리뷰어가 바로 재현율 표를 요구할 겁니다!\"","\"Reviewers will immediately ask for the recall table!\"")]
    ]}
  ]},
 {t:L("효과음(SoundFX) 파운데이션 모델 설계","Designing a SoundFX Foundation Model"),
  qs:[
   {q:L("학회원: \"파형(Waveform)을 그대로 생성하면 왜 계산량이 폭증할까요?\"","Member: \"Why does generating raw audio waveforms explode compute?\""),
    opts:[
     [L("초당 수만 샘플이라 시퀀스가 너무 길기 때문에 잠재 오디오 토큰으로 압축한다","Tens of thousands of samples per second, so compress into latent audio tokens"),1,L("\"정확합니다! 압축 잠재 공간 위에서 생성하는 게 핵심이죠.\"","\"Spot on! Generative modeling over compressed latents is the secret.\"")],
     [L("소리가 너무 커서 GPU 팬이 놀라기 때문에","Loud sounds startle the GPU fans"),0,L("\"무음 모드로 학습해도 FLOPs는 똑같아요!\"","\"Muting the speakers doesn't cut FLOPs!\"")],
     [L("스테레오 대신 무성 영화로 방향을 바꾼다","Pivot to silent films instead"),0,L("\"효과음 모델의 존재 이유가 사라졌어요!\"","\"There goes the entire product!\"")]
    ]},
   {q:L("학회원: \"크리에이터가 '빗속에서 문 닫히는 소리'처럼 세밀하게 제어하려면요?\"","Member: \"How do creators control nuanced prompts like 'door closing in rain'?\""),
    opts:[
     [L("텍스트 조건부 확산과 타임스탬프 제어 신호를 함께 학습한다","Train text-conditioned diffusion with fine-grained timing controls"),1,L("\"크리에이터 워크플로우에 딱 맞는 방향이에요!\"","\"Fits real creator workflows like a glove!\"")],
     [L("모든 효과음을 '뿅' 소리 하나로 통일한다","Replace every sound effect with one universal 'boing'"),0,L("\"코미디 영화 전용 모델이 되겠네요!\"","\"Great for cartoons, less so for cinema!\"")],
     [L("사용자가 직접 입으로 녹음하라고 안내한다","Tell users to make the sound with their mouth"),0,L("\"성대모사 앱이 아니라 AI 모델이잖아요!\"","\"We're building an AI model, not a voice-acting app!\"")]
    ]},
   {q:L("알럼나이(화상): \"생성된 오디오 품질을 평가할 때 객관 지표 외에 꼭 필요한 건요?\"","Alumnus (video): \"Beyond automated metrics, what else is vital for audio evaluation?\""),
    opts:[
     [L("실제 크리에이터와 청취자가 참여하는 블라인드 청음(A/B) 평가","Blind human listening A/B tests with real creators"),1,L("\"맞아요! 결국 귀로 들었을 때 자연스러운 임팩트가 중요하죠.\"","\"Exactly! Perceptual realism in blind tests is what counts.\"")],
     [L("스펙트로그램 색깔이 무지개처럼 예쁜지 본다","Check if the spectrogram rainbow looks pretty"),0,L("\"미술 전시회가 아니라 오디오 모델이에요!\"","\"That's an art show, not an audio benchmark!\"")],
     [L("파일 용량이 클수록 좋은 소리라고 가정한다","Assume bigger WAV files always sound better"),0,L("\"화이트 노이즈가 압축 안 돼서 제일 크답니다!\"","\"White noise is huge and sounds awful!\"")]
    ]}
  ]},
 {t:L("Physics AI로 공학 시뮬레이션 가속하기","Accelerating Engineering Simulation with Physics AI"),
  qs:[
   {q:L("학회원: \"전통 CAE 시뮬레이션은 정확한데 왜 Physics AI가 필요할까요?\"","Member: \"Classical CAE solvers are accurate, so why do we need Physics AI?\""),
    opts:[
     [L("설계안을 수천 번 바꿀 때 며칠 걸리던 해석을 초 단위로 줄여 탐색 폭을 넓힌다","Turn multi-day runs into seconds so engineers can explore thousands of designs"),1,L("\"정확해요! 설계 반복 속도가 차원이 달라집니다.\"","\"Exactly! Rapid design iteration unlocks totally new engineering spaces.\"")],
     [L("전통 해석기 아이콘이 90년대 느낌이라서","Because legacy solver icons look too retro"),0,L("\"UI 리디자인이 아니라 물리 가속이에요!\"","\"We're accelerating physics, not just icons!\"")],
     [L("계산이 귀찮으니 답을 반올림해서 10으로 고정한다","Round every answer to 10 to save time"),0,L("\"안전 계수가 울고 갈 답변이네요!\"","\"Structural safety margins just fainted!\"")]
    ]},
   {q:L("학회원: \"복잡한 3D 부품 형상(Mesh)을 딥러닝에 어떻게 넣는 게 좋을까요?\"","Member: \"How should we feed complex 3D engineering meshes into a neural network?\""),
    opts:[
     [L("그래프 신경망(GNN)이나 기하학적 포인트 연산자로 불규칙한 메쉬 구조를 그대로 다룬다","Use Graph Neural Networks or geometric point operators directly on irregular meshes"),1,L("\"깔끔해요! 3D 형상의 경계 조건까지 자연스럽게 반영됩니다.\"","\"Clean! Boundary geometry stays faithful without blocky voxelization.\"")],
     [L("부품을 전부 정육면체 상자로 뭉개서 넣는다","Squash every car part into a single cube"),0,L("\"공기역학이 상자역학이 돼 버렸어요!\"","\"Aerodynamics just became box-dynamics!\"")],
     [L("설계 도면을 스마트폰으로 찍어 OCR로 읽는다","Take a phone photo of the blueprint and run OCR"),0,L("\"메쉬 노드가 눈물을 흘리고 있어요!\"","\"The mesh nodes are weeping!\"")]
    ]},
   {q:L("알럼나이(화상): \"산업 현장에서 AI 예측을 믿고 쓰게 하려면 무엇이 중요할까요?\"","Alumnus (video): \"What earns real engineering trust in industry?\""),
    opts:[
     [L("불확실성 추정과 경계 조건 검증, 필요할 때 정밀 해석기로 재확인하는 하이브리드 흐름","Uncertainty estimates, boundary checks, and hybrid verification with exact solvers"),1,L("\"바로 실전 임팩트죠! 오늘 세미나 완벽하게 방어했습니다!\"","\"Real-world impact! You defended today's seminar flawlessly!\"")],
     [L("신뢰도 99.9%라는 글씨를 화면에 크게 고정해 둔다","Hardcode '99.9% Confidence' onto the dashboard"),0,L("\"엔지니어들이 제일 먼저 의심하는 문구입니다!\"","\"Engineers would audit that in two seconds!\"")],
     [L("오차가 나면 '원래 현실이 노이즈가 많다'고 설명한다","Blame errors on 'real-world noise'"),0,L("\"현실은 늘 정직하답니다!\"","\"Nature never accepts hand-waving!\"")]
    ]}
  ]}
];

function startSeminar(backBld){
  const G=K.G();if(!G)return;css();
  const topic=SEMINARS[(K.day()+S().semDone)%SEMINARS.length];
  let idx=0,score=0;
  function ask(){
    const q=topic.qs[idx];
    const shuffled=q.opts.map((o,i)=>({o,i})).sort(()=>Math.random()-0.5);
    G.cardOpen("🎤 "+L("Deepest 주간 세미나","Weekly Deepest Seminar"),`${topic.t} (${idx+1}/3)`,
      `<p><b>${E(q.q)}</b></p><p class="note">${E(L("지금까지 방어 성공: {#}/{#}","Questions defended so far: {#}/{#}",score,idx))}</p>`);
    shuffled.forEach(({o})=>{
      G.act(o[0],()=>{
        const ok=!!o[1];if(ok)score++;K.snd(ok?"good":"click");
        G.cardOpen("🎤 "+L("Deepest 주간 세미나","Weekly Deepest Seminar"),ok?L("날카로운 답변!","Sharp Answer!"):L("세미나실이 웃음바다!","Laughter in the Seminar Room!"),
          `<p>${E(o[2])}</p><p class="note">${E(L("현재 점수 {#}/{#}","Score {#}/{#}",score,idx+1))}</p>`);
        idx++;
        if(idx<topic.qs.length)G.act(L("다음 질문","Next Question"),ask,true);
        else G.act(L("세미나 마무리","Finish Seminar"),finish,true);
      });
    });
  }
  function finish(){
    const st=S();const firstToday=st.semDay!==K.day();st.semDay=K.day();st.semDone++;st.totalEvents++;
    if(score===3)st.semPerfect++;ST.save();
    let bonus="";
    if(firstToday){
      const r=K.grant("deepest","seminar",{xp:18+score*10,rep:score>=2?1:0,why:L("Deepest 세미나","Deepest Seminar")});
      bonus=K.gotTxt(r);addClubPts(6+score*3,score>=2?3:1);
    }
    if(score===3&&st.semPerfect===1)giveTitle(L("세미나 질문 방어자","Seminar Q&A Defender"));
    K.snd(score===3?"levelup":"good");
    G.cardOpen("🎤 "+L("세미나 종료!","Seminar Complete!"),`${topic.t}`,
      `<p>${E(score===3?L("화이트보드 앞에서 세 가지 질문을 모두 명쾌하게 풀어냈다! 학회원들이 고개를 끄덕이며 박수를 친다.","You answered all three questions clearly at the whiteboard! Members nod and applaud."):score>=2?L("탄탄한 토론이었다. 세미나 뒤 커피 한 잔하며 후속 아이디어까지 나왔다.","A solid discussion. Follow-up ideas popped up over coffee afterward."):L("웃음이 끊이지 않은 세미나였다. 다음 주엔 레퍼런스를 한 편 더 읽고 오자!","A lively, laugh-filled seminar. Next week you'll bring one more reference paper!"))}</p>`+
      `<p class="note">${E(L("방어 점수 {#}/3","Defended {#}/3",score))}${bonus?" ("+E(bonus)+")":""}</p>`);
    G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>openHub(backBld),true);
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  }
  ask();
}
API.startSeminar=startSeminar;

/* ───────── 이벤트 2: 관악 몬스터 스피드런 AI 챌린지 (RL 튜닝 미니게임) ───────── */
// NeurIPS 포켓몬 스피드런 챌린지 심사위원 특별상에서 영감을 받은 6x6 그리드 RL 에이전트 튜닝 놀이
const SPD_MAP=[
 "S..#..",
 ".#..W.",
 ".#..G.",
 "...G..",
 ".G#..#",
 "...#.B"
]; // S=(0,0) 시작, B=(5,5) 배지, #=바위, G=풀숲(리워드 해킹 함정), W=(4,1)->(4,4) 지름길 워프!
let spdTimer=null;
function stopSpd(){if(spdTimer){clearInterval(spdTimer);spdTimer=null;}}

function simulateSpeedrun(eps,rew,gpu){
  if(rew==="grass"){
    // 리워드 해킹! 풀숲(3,3)과 (4,2) 사이만 빙글빙글 돎
    const path=[[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[3,3],[3,2],[4,2],[3,2],[3,3],[3,2],[4,2],[3,2],[3,3],[3,2],[4,2],[3,2],[3,3]];
    return {path,win:false,steps:25,why:L("리워드 해킹 발생! 배지는 안 따고 풀숲 보너스만 무한 파밍 중이다.","Reward hacking detected! The agent is farming tall-grass points forever instead of getting the badge.")};
  }
  if(eps==="high"){
    const path=[[0,0],[1,0],[2,0],[1,0],[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,5],[1,5],[1,4],[1,3],[2,3],[2,2],[2,1],[2,2],[2,3]];
    return {path,win:false,steps:25,why:L("탐험률(ε)이 너무 높아 바위 옆에서 제자리 걸음만 했다! 조금 낮춰 보자.","Exploration (epsilon) was too high, so the agent wandered in circles! Try lowering it.")};
  }
  if(rew==="none"){
    const path=[[0,0],[1,0],[2,0],[2,1],[2,2],[2,3],[1,3],[0,3],[0,4],[0,5],[1,5],[2,5],[1,5],[0,5],[0,4],[0,3],[0,2],[0,1],[0,0]];
    return {path,win:false,steps:25,why:L("보상 신호가 너무 희박해서 던전을 산책하다가 시간 초과! 스텝 패널티를 넣어 보자.","Rewards were too sparse so the agent strolled around until timeout! Try adding step penalty shaping.")};
  }
  if(gpu==="cpu"&&eps==="low"){
    const path=[[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[3,3],[3,4],[3,3],[3,4],[3,3],[3,4],[3,3],[3,4],[3,3],[3,4]];
    return {path,win:false,steps:25,why:L("노트북 CPU와 낮은 탐험률 조합으로 지역 최솟값에 갇혔다! A100 GPU로 학습을 넓혀 보자.","Stuck in a local minimum on laptop CPU with low exploration! Use Deepest's free A100 GPUs.")};
  }
  // 최적 또는 준최적 경로!
  if(gpu==="a100x4"&&(eps==="mid"||eps==="low")){
    // 지름길 워프 W(4,1) -> (4,4) 발견!!
    const path=[[0,0],[1,0],[2,0],[2,1],[3,1],[4,1],[4,4],[4,5],[5,5]];
    const steps=eps==="mid"?12:14;
    return {path,win:true,steps,warp:true,why:L("A100 4대 분산 학습으로 지름길 워프(🌀)를 발견! {#}스텝 초고속 클리어!","4x A100 distributed training discovered the warp shortcut! Blazing {#}-step clear!",steps)};
  }
  if(gpu==="a100"&&eps==="mid"){
    const path=[[0,0],[1,0],[2,0],[2,1],[3,1],[4,1],[4,4],[4,5],[5,5]];
    return {path,win:true,steps:15,warp:true,why:L("단일 A100으로 지름길 경로 수렴! 15스텝 깔끔한 스피드런 달성!","Single A100 converged onto the shortcut! Clean 15-step speedrun!")};
  }
  // 우회 정상 클리어 (19스텝)
  const path=[[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[3,3],[4,3],[4,4],[4,5],[5,5]];
  return {path,win:true,steps:19,warp:false,why:L("배지 획득 성공(19스텝)! A100 4대 분산 학습과 균형 탐험을 쓰면 지름길로 16스텝 컷이 가능하다.","Badge cleared in 19 steps! Try 4x A100 + balanced exploration to find the sub-16 shortcut.")};
}
API._spdMap=SPD_MAP;API._sim=simulateSpeedrun;

function startSpeedrun(backBld){
  const G=K.G();if(!G)return;css();stopSpd();
  let cfg={eps:"mid",rew:"grass",gpu:"cpu"};
  let tries=0,running=false,bestThis=99;

  const drawGrid=(pos,trail,warpFlash)=>{
    const cv=$("dpSpdCv");if(!cv)return;const c=cv.getContext("2d");const sz=42,pad=8;
    c.fillStyle="#111923";c.fillRect(0,0,cv.width,cv.height);
    for(let y=0;y<6;y++)for(let x=0;x<6;x++){
      const ch=SPD_MAP[y][x],px=pad+x*sz,py=pad+y*sz;
      c.fillStyle=ch==="#"?"#3a434e":ch==="G"?"#1d4429":ch==="W"?"#34265c":ch==="B"?"#5c4714":"#1c2734";
      c.fillRect(px+1,py+1,sz-2,sz-2);
      c.font="20px sans-serif";c.textAlign="center";c.textBaseline="middle";
      const icon=ch==="#"?"🪨":ch==="G"?"🌿":ch==="W"?"🌀":ch==="B"?"🏅":ch==="S"?"🚪":"";
      if(icon)c.fillText(icon,px+sz/2,py+sz/2+1);
    }
    // 지나간 궤적
    if(trail&&trail.length>1){
      c.strokeStyle=warpFlash?"#ffda59":"#58b8ff";c.lineWidth=3;c.beginPath();
      trail.forEach(([x,y],i)=>{const px=pad+x*sz+sz/2,py=pad+y*sz+sz/2;if(i===0)c.moveTo(px,py);else c.lineTo(px,py);});
      c.stroke();
    }
    if(pos){
      const px=pad+pos[0]*sz+sz/2,py=pad+pos[1]*sz+sz/2;
      c.font="22px sans-serif";c.textAlign="center";c.textBaseline="middle";
      c.fillText("🤖",px,py+1);
    }
  };

  function renderUI(logTxt,endPos,endTrail,endWarp){
    const mkBtn=(k,v,lbl)=>`<button type="button" data-k="${k}" data-v="${v}" class="${cfg[k]===v?"on":""}">${E(lbl)}</button>`;
    const html=`<p class="note">${E(L("NeurIPS 포켓몬 스피드런 AI 챌린지 수상 정신을 담은 튜닝 놀이! 16스텝 안에 🏅 배지를 따면 심사위원 특별상을 받는다.","An RL tuning challenge inspired by Deepest's NeurIPS speedrunning Judge's Award! Reach the 🏅 badge in 16 steps or fewer to win the Judge's Award."))}</p>
      <canvas id="dpSpdCv" class="dp-cv" width="268" height="268"></canvas>
      <div class="dp-knobs">
        <div class="dp-krow"><b>${E(L("탐험률 (ε)","Explore (ε)"))}</b>${mkBtn("eps","low",L("낮음 0.05","Low 0.05"))}${mkBtn("eps","mid",L("균형 0.20","Balanced 0.20"))}${mkBtn("eps","high",L("폭주 0.70","Wild 0.70"))}</div>
        <div class="dp-krow"><b>${E(L("보상 설계","Reward"))}</b>${mkBtn("rew","grass",L("풀숲 보너스","Tall-Grass Bonus"))}${mkBtn("rew","step",L("스텝 패널티","Step Penalty"))}${mkBtn("rew","none",L("무보상","Sparse"))}</div>
        <div class="dp-krow"><b>${E(L("연산 GPU","Compute"))}</b>${mkBtn("gpu","cpu",L("노트북 CPU","Laptop CPU"))}${mkBtn("gpu","a100",L("무료 A100 1대","Free 1x A100"))}${mkBtn("gpu","a100x4",L("무료 A100 4대","Free 4x A100"))}</div>
      </div>
      <div class="dp-log" id="dpSpdLog">${E(logTxt||L("설정을 고르고 아래 '학습 및 실행'을 눌러 보자. (기회 3회)","Pick hyperparameters and press 'Train & Run' below. (3 attempts)"))}</div>`;
    G.cardOpen("🎮 "+L("관악 몬스터 스피드런 AI","Gwanak Monster Speedrun AI"),L("에피소드 {#}/3, 목표 16스텝 이하","Episode {#}/3, Goal <= 16 steps",tries),html);
    const body=$("cbody");
    if(body)body.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(running)return;cfg[b.dataset.k]=b.dataset.v;K.snd("click");renderUI();});
    drawGrid(endPos||[0,0],endTrail||[[0,0]],!!endWarp);
    if(tries<3)G.act(L("▶ 학습 및 스피드런 실행","▶ Train & Run Speedrun"),runEpisode,true);
    G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>{stopSpd();openHub(backBld);});
    G.act(L("닫기","Close"),()=>{stopSpd();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  }

  function runEpisode(){
    if(running||tries>=3)return;
    running=true;tries++;
    const sim=simulateSpeedrun(cfg.eps,cfg.rew,cfg.gpu);
    const logEl=$("dpSpdLog");if(logEl)logEl.textContent=L("에이전트 학습 중... 에피소드 실행 시작!","Training agent... launching speedrun episode!");
    K.snd("click");
    let step=0;const trail=[sim.path[0]];
    stopSpd();
    spdTimer=setInterval(()=>{
      if(!$("dpSpdCv")){stopSpd();running=false;return;}
      step++;
      if(step<sim.path.length){
        trail.push(sim.path[step]);
        drawGrid(sim.path[step],trail,sim.warp&&step>=6);
        if(sim.warp&&step===6&&logEl)logEl.textContent=L("🌀 지름길 워프 발견! 단숨에 체육관 앞으로!","🌀 Warp shortcut found! Jumping straight toward the badge!");
      }else{
        stopSpd();running=false;
        const st=S();st.spdPlays++;st.totalEvents++;
        if(sim.win&&sim.steps<bestThis)bestThis=sim.steps;
        if(sim.win&&sim.steps<st.spdBest){st.spdBest=sim.steps;K.score("dp_speedrun",sim.steps,{better:"low",unit:L("스텝","steps")});}
        const firstToday=st.spdDay!==K.day();
        let bonus="";
        if(sim.win&&firstToday){
          st.spdDay=K.day();
          const r=K.grant("deepest","speedrun",{xp:sim.steps<=16?45:25,rep:sim.steps<=16?2:1,why:L("스피드런 AI 챌린지","Speedrun AI Challenge")});
          bonus=K.gotTxt(r);addClubPts(sim.steps<=16?15:8,sim.steps<=16?4:2);
        }
        ST.save();
        if(sim.win&&sim.steps<=16){
          egg("dp_speedrun_judge");K.snd("levelup");
          K.toast("🏆 "+L("심사위원 특별상! {#}스텝 스피드런 성공!","Judge's Award! Cleared in {#} steps!",sim.steps));
        }else K.snd(sim.win?"good":"error");
        const summary=sim.why+(bonus?" ("+bonus+")":"");
        if(logEl)logEl.textContent=summary;
        const lastP=sim.path[sim.path.length-1];
        setTimeout(()=>{if(!$("dpSpdCv"))return;renderUI(summary,lastP,trail.slice(),sim.warp);},380);
      }
    },130);
  }
  renderUI();
}
API.startSpeedrun=startSpeedrun;

/* ───────── 이벤트 3: Deepest AI Day 공개 행사 운영 ───────── */
const AI_TRACKS=[
 {id:"robotics",e:"🤖",n:L("Robotics AI Day","Robotics AI Day"),d:L("로봇 제어와 월드 모델 공개 세미나","Open seminar on robot control and world models")},
 {id:"recsys",e:"🎯",n:L("RecSys AI Day","RecSys AI Day"),d:L("대규모 추천 시스템과 실시간 서빙 세미나","Open seminar on large-scale recommender systems")},
 {id:"drug",e:"🧬",n:L("Drug Discovery AI Day","Drug Discovery AI Day"),d:L("단백질 구조 예측과 AI 신약 설계 세미나","Open seminar on protein modeling and AI drug discovery")}
];

function startAIDay(backBld){
  const G=K.G();if(!G)return;css();
  const doneMap=S().aiTracks||{};
  G.cardOpen("🚀 "+L("Deepest AI Day 기획","Host Deepest AI Day"),L("301동 공개 특집 세미나","Open Special Seminar at Bldg 301"),
    `<p>${E(L("Deepest AI Day는 특정 딥러닝 분야의 최고 기업과 연구자를 301동으로 초청해 외부 청중과 함께 토론하는 공개 행사다. 오늘 열 트랙을 고르자!","Deepest AI Day invites leading researchers and companies to Bldg 301 for an open seminar with external guests. Pick today's track!"))}</p>`+
    `<p class="note">${E(L("완료한 트랙: {#}/3 (모두 열면 'Deepest AI Day 기획단' 칭호)","Completed tracks: {#}/3 (finish all 3 for 'Deepest AI Day Organizer' title)",Object.keys(doneMap).length))}</p>`);
  for(const trk of AI_TRACKS){
    G.act(`${trk.e} ${trk.n}${doneMap[trk.id]?" ✔":""}`,()=>runAIDayTrack(trk,backBld),!doneMap[trk.id]);
  }
  G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>openHub(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.startAIDay=startAIDay;

function runAIDayTrack(trk,backBld){
  const G=K.G();if(!G)return;
  let score=0;
  // Stage 1: 연사 및 알럼나이 연결
  G.cardOpen(`${trk.e} ${trk.n}`,L("1단계: 해외 알럼나이 화상 연결","Stage 1: Overseas Alumni Video Link"),
    `<p>${E(L("Bay Area에서 접속한 알럼나이 연사가 화면에 떴다! 그런데 발표 슬라이드 비율이 4:3으로 잘려 보이고 마이크가 살짝 울린다.","An alumnus speaker dialing in from the Bay Area appears on screen, but slides are cropped at 4:3 and the mic has an echo."))}</p>`);
  G.act(L("화면 16:9 전환 + 에코 캔슬링 켜기","Switch to 16:9 + enable echo cancellation"),()=>{score++;K.snd("good");stage2(L("화면도 또렷하고 목소리도 깔끔하다! 연사가 엄지를 치켜세운다.","Crisp slides and crystal-clear audio! The speaker gives a thumbs up."));},true);
  G.act(L("그냥 프로젝터를 조금 멀리 밀어 본다","Try pushing the projector slightly further back"),()=>{K.snd("click");stage2(L("화면은 커졌지만 에코는 조금 남았다. 그래도 시작은 무사히!","Bigger screen, slight echo, yet the talk still gets rolling!"));});

  function stage2(prevTxt){
    G.cardOpen(`${trk.e} ${trk.n}`,L("2단계: 라이브 데모 OOM 위기!","Stage 2: Live Demo OOM Crisis!"),
      `<p class="note">${E(prevTxt)}</p><p>${E(L("외부 청중 120명이 지켜보는 라이브 데모 직전! 발표 노트북에 'CUDA Out of Memory' 빨간 경고가 떴다!","Right before the live demo in front of 120 guests, 'CUDA Out of Memory' flashes red on the laptop!"))}</p>`);
    G.act(L("Deepest 무료 A100 클러스터 원격 노트북으로 즉시 전환","Switch instantly to Deepest's free A100 cluster notebook"),()=>{score++;K.snd("good");stage3(L("원격 A100에서 0.4초 만에 데모 성공! 청중석에서 탄성이 터진다.","Demo finishes in 0.4s on the remote A100! The audience erupts in cheers."));},true);
    G.act(L("FP16 추론 모드로 전환하고 캐시를 비운다","Switch to FP16 inference and empty CUDA cache"),()=>{score++;K.snd("good");stage3(L("VRAM이 절반으로 줄어들며 데모가 매끄럽게 돌아갔다!","VRAM drops by half and the demo runs like butter!"));});
    G.act(L("미리 찍어 둔 GIF를 '실시간입니다' 하고 튼다","Play a prerecorded GIF and hope nobody notices"),()=>{K.snd("click");stage3(L("청중석 누군가가 마우스 커서가 안 움직이는 걸 눈치챘지만 다들 유쾌하게 웃고 넘어갔다.","Someone spots the frozen cursor, and the room shares a warm laugh."));});
  }

  function stage3(prevTxt){
    const st=S();const firstToday=st.aiDay!==K.day();st.aiDay=K.day();
    st.aiTracks=st.aiTracks||{};st.aiTracks[trk.id]=1;st.totalEvents++;ST.save();
    const nDone=Object.keys(st.aiTracks).length;
    let bonus="";
    if(firstToday){
      const r=K.grant("deepest","aiday",{xp:25+score*12,money:3000+score*1000,rep:2,why:L("Deepest AI Day","Deepest AI Day")});
      bonus=K.gotTxt(r);addClubPts(12+score*3,4);
    }
    if(nDone>=3)giveTitle(L("Deepest AI Day 기획단","Deepest AI Day Organizer"));
    K.snd(score>=2?"levelup":"good");
    G.cardOpen(`${trk.e} ${trk.n} `+L("성황리 마무리!","Wrapped Up!"),L("트랙 완료 {#}/3","Tracks Completed {#}/3",nDone),
      `<p class="note">${E(prevTxt)}</p><p>${E(L("세미나 뒤 301동 로비에서 학부생, 대학원생, 현업 엔지니어들이 피자와 커피를 나누며 깊은 토론을 이어 갔다. 다음 AI Day도 기대된다!","After the talks, undergrads, grad students, and industry engineers keep debating over pizza and coffee in Bldg 301's lobby."))}</p>`+
      `${bonus?`<p class="note">${E(bonus)}</p>`:""}`);
    G.act(L("다른 트랙 보기","Pick Another Track"),()=>startAIDay(backBld),nDone<3);
    G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>openHub(backBld),nDone>=3);
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  }
}

/* ───────── 이벤트 4: A100 실시간 학습 관제 (로스를 살려라!) ───────── */
let lossIv=null,lossKeyOff=null;
function stopLoss(){if(lossIv){clearInterval(lossIv);lossIv=null;}if(lossKeyOff){lossKeyOff();lossKeyOff=null;}}
const LOSS_CRISES=[
 {id:"spike",msg:L("📈 기울기 폭발! Loss가 치솟는다!","📈 Gradient Exploding! Loss is spiking!"),fix:0},
 {id:"overfit",msg:L("🎢 과적합 경고! 검증 손실이 벌어졌다!","🎢 Overfitting Alert! Val loss is diverging!"),fix:1},
 {id:"plateau",msg:L("🐢 손실 정체! 학습률(LR)이 막혔다!","🐢 Loss Plateau! Learning rate stalled!"),fix:2},
 {id:"oom",msg:L("🔥 CUDA OOM 직전! VRAM이 99%!","🔥 CUDA OOM Imminent! VRAM at 99%!"),fix:3}
];
const LOSS_FIXES=[
 L("1 ✂️ Grad Clip","1 ✂️ Grad Clip"),
 L("2 💧 Dropout + 증강","2 💧 Dropout + Aug"),
 L("3 📉 LR 코사인 감쇠","3 📉 Cosine LR Decay"),
 L("4 📦 BF16 배치 축소","4 📦 BF16 Shrink Batch")
];

function startLossLab(backBld){
  const G=K.G();if(!G)return;css();stopLoss();
  const MAX_EP=60;
  let ep=0,trL=2.2,vaL=2.3,trHist=[2.2],vaHist=[2.3],crisis=null,cTick=0,fixed=0,missed=0,done=false;
  const html=`<p class="note">${E(L("A100 클러스터 60에폭 학습 중 돌발 이상이 뜨면 맞는 처방(1~4 키 또는 단추)을 바로 누르자! 검증 정확도 92% 이상이면 SOTA 달성!","Watch 60 epochs on the A100 cluster! When a training anomaly strikes, tap the matching fix (keys 1-4 or buttons). Hit 92%+ Val Acc for SOTA!"))}</p>
    <canvas id="dpLossCv" class="dp-cv" width="320" height="170"></canvas>
    <div class="dp-log" id="dpLossLog">${E(L("Epoch 0/60 — 워밍업 중... 순조롭게 내려간다.","Epoch 0/60 — Warming up... descending smoothly."))}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0" id="dpLossBtns">${LOSS_FIXES.map((lbl,i)=>`<button type="button" data-f="${i}" style="padding:7px 6px;border-radius:7px;font-size:12px">${E(lbl)}</button>`).join("")}</div>`;
  G.cardOpen("📉 "+L("A100 실시간 학습 관제","A100 Live Loss Monitor"),L("Deepest 무료 A100 클러스터","Deepest Free A100 Cluster"),html);
  G.act(L("🔁 다시 학습하기","🔁 Train Again"),()=>startLossLab(backBld));
  G.act(L("🧠 Deepest 허브","🧠 Deepest Hub"),()=>{stopLoss();openHub(backBld);});
  G.act(L("닫기","Close"),()=>{stopLoss();backBld?G.renderBuildingCard(backBld):G.closeCard();});

  const draw=()=>{
    const cv=$("dpLossCv");if(!cv)return;const c=cv.getContext("2d"),W=cv.width,H=cv.height;
    c.fillStyle="#0d1620";c.fillRect(0,0,W,H);
    c.strokeStyle="#203142";c.lineWidth=1;
    for(let k=1;k<4;k++){const y=18+k*(H-38)/4;c.beginPath();c.moveTo(28,y);c.lineTo(W-10,y);c.stroke();}
    c.strokeStyle="#546c85";c.beginPath();c.moveTo(28,14);c.lineTo(28,H-20);c.lineTo(W-10,H-20);c.stroke();
    const plot=(arr,col)=>{
      c.strokeStyle=col;c.lineWidth=2.3;c.beginPath();
      arr.forEach((v,i)=>{const x=28+(W-40)*(i/MAX_EP);const y=(H-20)-Math.min(2.6,Math.max(0,v))/2.6*(H-38);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);});
      c.stroke();
    };
    plot(trHist,"#58b8ff");plot(vaHist,"#ffb84d");
    c.font="11px monospace";c.fillStyle="#58b8ff";c.fillText("Train "+trL.toFixed(2),36,24);
    c.fillStyle="#ffb84d";c.fillText("Val "+vaL.toFixed(2),124,24);
    c.fillStyle="#d7e4f2";c.fillText("Ep "+ep+"/"+MAX_EP,W-82,24);
    if(crisis){c.fillStyle="rgba(235,68,68,0.18)";c.fillRect(0,0,W,H);}
  };

  const applyFix=i=>{
    if(done)return;const log=$("dpLossLog");
    if(!crisis){K.snd("click");if(log)log.textContent=L("지금은 안정적으로 학습 중! 경고가 뜰 때 누르자.","Training is stable right now! Wait for an anomaly alert.");return;}
    if(i===crisis.fix){
      fixed++;crisis=null;cTick=0;trL=Math.max(0.12,trL-0.22);vaL=Math.max(0.15,vaL-0.28);
      K.snd("good");if(log)log.textContent=L("✅ 처방 적중! 로스 곡선이 다시 매끈하게 수렴한다!","✅ Spot-on fix! The loss curve is converging cleanly again!");
    }else{
      missed++;vaL=Math.min(2.5,vaL+0.18);K.snd("error");
      if(log)log.textContent=L("❌ 엉뚱한 처방! 검증 손실이 살짝 튀었다. 다시 확인!","❌ Wrong fix! Val loss bumped up. Check the alert!");
    }
    draw();
  };

  const btns=$("dpLossBtns");
  if(btns)btns.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>applyFix(+b.dataset.f));
  lossKeyOff=K.keys(e=>{if(/^[1-4]$/.test(e.key)){applyFix(+e.key-1);return true;}});

  const finish=()=>{
    stopLoss();done=true;
    const acc=Math.max(55,Math.min(99,Math.round(97-vaL*18+fixed*1.5-missed*3)));
    const sota=acc>=92;
    const st=S();st.totalEvents++;st.bestAcc=Math.max(st.bestAcc||0,acc);
    const firstToday=st.lossDay!==K.day();let bonus="";
    if(firstToday){
      st.lossDay=K.day();
      const r=K.grant("deepest","losslab",{xp:sota?45:22,rep:sota?2:1,why:L("A100 학습 관제","A100 Loss Monitor")});
      bonus=K.gotTxt(r);addClubPts(sota?14:7,sota?4:2);
    }
    ST.save();
    K.score("dp_train",acc,{better:"high",unit:"%"});
    if(sota)giveTitle(L("로스 곡선의 마술사","Loss Curve Whisperer"));
    K.snd(sota?"levelup":"good");
    const msg=sota?L("🏆 SOTA 달성! 최종 검증 정확도 {#}% (처방 {#}회 적중)! '을마나 좋아~'","🏆 New SOTA! Final Val Acc {#}% ({#} fixes nailed)!",acc,fixed):L("학습 완료! 최종 검증 정확도 {#}% (처방 {#}회 적중, SOTA 기준 92%)","Training complete! Final Val Acc {#}% ({#} fixes nailed, SOTA goal 92%)",acc,fixed);
    const log=$("dpLossLog");if(log)log.textContent=msg+(bonus?" ("+bonus+")":"");
    K.toast(msg);
  };

  draw();
  lossIv=setInterval(()=>{
    if(!$("dpLossCv")||done){stopLoss();return;}
    ep++;
    if(!crisis&&ep%13===8&&ep<56){
      crisis=LOSS_CRISES[Math.floor(Math.random()*LOSS_CRISES.length)];cTick=0;K.snd("click");
      const log=$("dpLossLog");if(log)log.textContent=crisis.msg;
    }
    if(crisis){
      cTick++;
      if(crisis.id==="spike"){trL=Math.min(2.5,trL+0.14);vaL=Math.min(2.5,vaL+0.16);}
      else if(crisis.id==="overfit"){trL=Math.max(0.1,trL-0.02);vaL=Math.min(2.5,vaL+0.13);}
      else if(crisis.id==="plateau"){trL+=0.01;vaL+=0.02;}
      else{vaL=Math.min(2.5,vaL+0.11);}
      if(cTick>=8){missed++;crisis=null;const log=$("dpLossLog");if(log)log.textContent=L("⏱️ 대응이 늦어 손실이 흔들렸다! 다음 구간을 노리자.","⏱️ Too late! Loss wobbled. Watch the next epochs.");}
    }else{
      trL=Math.max(0.11,trL*0.955+(Math.random()-0.5)*0.02);
      vaL=Math.max(0.14,vaL*0.96+(Math.random()-0.5)*0.025);
    }
    trHist.push(trL);vaHist.push(vaL);
    draw();
    if(ep>=MAX_EP)finish();
  },260);
}
API.startLossLab=startLossLab;

/* ───────── 301동 건물 카드, E 상호작용, 놀거리 묶음 연결 ───────── */
function nearPoster(){
  const G=K.G();if(!G||!G.P||G.P.inside||G.P.riding)return null;
  for(const p of API.posters){
    if(Math.hypot(G.P.x-p.x,G.P.z-p.z)<6.5)return p;
  }
  return null;
}

K.ready(G=>{
  // EngTowers가 301동 모델을 세운 뒤 공고를 붙인다 (없으면 바로)
  let placed=false;
  const tryPlace=()=>{if(placed)return;placed=true;try{placePosters(G);}catch(e){console.warn("[deepest] poster",e);}};
  if(window.EngTowers&&!EngTowers.ready&&!EngTowers.off){
    let n=0;(function w(){if(EngTowers.ready||EngTowers.off||n++>80){tryPlace();return;}setTimeout(w,250);})();
  }else tryPlace();

  // E 상호작용: 301동 벽면 NeurIPS 스타일 공고
  K.spot(()=>!!nearPoster(),()=>openPaper(null),()=>L("📄 301동 NeurIPS 스타일 공고 읽기 (Deepest)","📄 Read Bldg 301 NeurIPS Paper (Deepest)"));

  // 301동 건물 카드에 공고와 이벤트 단추 붙이기
  const X=K.X();
  if(X&&!X._deepest){
    X._deepest=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const r=bb?bb(b,...a):undefined;
      try{
        if(b&&String(b.dong)==="301"){
          G.act(L("📄 벽면 NeurIPS 스타일 공고 (Deepest)","📄 Wall NeurIPS Poster (Deepest)"),()=>openPaper(b));
          G.act(L("🧠 Deepest 학회 이벤트 (컴퓨터공학부)","🧠 Deepest Society Events (CSE)"),()=>openHub(b));
        }
      }catch(e){console.warn("[deepest] bcard",e);}
      return r;
    };
  }

  // 놀거리 묶음(FunHub) 입구 등록
  K.entry("deepest",{
    icon:"🧠",
    label:L("Deepest (301동)","Deepest (Bldg 301)"),
    sub:L("컴퓨터공학부 딥러닝 학회 공고와 이벤트","SNU CSE deep learning society poster & events"),
    fn:()=>openHub(null),
    badge:()=>S().read?`${Object.keys(S().aiTracks||{}).length}/3`:L("공고","Paper")
  });

  // 거리별 가시성 조절 (매초 1회, 가볍게)
  setInterval(()=>{
    const g=K.G();if(!g||!g.P||!API.posters.length)return;
    const inside=!!g.P.inside;
    for(const p of API.posters){
      const d=Math.hypot(g.P.x-p.x,g.P.z-p.z);
      p.grp.visible=!inside&&d<220;
      if(p.lab)p.lab.visible=!inside&&d<28;
    }
  },800);

  API.ready=true;
  console.log("[DEEPEST] ready");
});
})();
