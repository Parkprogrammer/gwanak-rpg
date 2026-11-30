/* 관악 카페 바리스타 & 학식 미식 투어 (cafe-barista.js) — window.CafeBarista
   학생회관, 중앙도서관, 자하연 일대의 캠퍼스 카페와 천원의 아침밥 문화를 놀이로 담은 쉬는 틈 모듈.
   - 3D 캠퍼스 커피 카트: 학생회관(63동) 앞 광장 부근에 배치. 가까이에서 E로 카페 허브 열기.
   - 미니게임 1: 관악 라떼 아트 그리기 (하트, 튤립, 자하연 오리, 삼색 고양이, 관악 샤 라떼 5종, 정밀도 채점, 체력 +25)
   - 미니게임 2: 천원의 아침밥 & 학식 러시 (30초 동안 손님 식판 3품목 조합 맞추기, 콤보 보상)
   - 관악 미식 도장판: 캠퍼스 6곳(63동, 62동, 75동, 301동, 920동, 자하연) 방문 도장 수집.
   저장: localStorage gwanak-cafebarista-v1 + RPGSave.register("cafebarista"). ?cafe=0 끄기.
   API: window.CafeBarista = { ready, off, S, cart, PATTERNS, SPOTS, openHub, startLatteArt, startTrayRush, openStampBook } */
(function(){
"use strict";
if(window.CafeBarista)return;
const API=window.CafeBarista={ready:false,cart:null};
if(typeof document==="undefined"||/[?&]cafe=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("cafe-barista.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("cafebarista",()=>({v:1,latteBest:{},latteDay:-1,rushBest:0,rushDay:-1,stamps:{},stampRewarded:0,totalCups:0}));
const S=()=>ST.S;API.S=S;
K.cap("cafebarista",{label:L("관악 카페와 학식","Gwanak Cafe & Dining"),xp:100,money:10000,rep:4,free:3});

const PATTERNS=[
 {id:"heart",n:L("❤️ 따뜻한 하트","❤️ Warm Heart"),
  pts:[[0.50,0.68],[0.34,0.48],[0.38,0.34],[0.50,0.42],[0.62,0.34],[0.66,0.48],[0.50,0.68]]},
 {id:"tulip",n:L("🌷 자하연 튤립","🌷 Jahayeon Tulip"),
  pts:[[0.50,0.72],[0.50,0.52],[0.36,0.40],[0.50,0.48],[0.50,0.30],[0.64,0.40],[0.50,0.52]]},
 {id:"duck",n:L("🦆 자하연 오리","🦆 Jahayeon Duck"),
  pts:[[0.34,0.58],[0.46,0.66],[0.64,0.60],[0.58,0.44],[0.48,0.34],[0.38,0.38],[0.32,0.42]]},
 {id:"cat",n:L("🐱 관악 삼색냥","🐱 Gwanak Calico"),
  pts:[[0.34,0.58],[0.36,0.34],[0.44,0.42],[0.56,0.42],[0.64,0.34],[0.66,0.58],[0.50,0.68]]},
 {id:"sha",n:L("🏛️ 관악 샤 시그니처","🏛️ Gwanak Sha Signature"),
  pts:[[0.32,0.66],[0.44,0.32],[0.52,0.66],[0.60,0.32],[0.60,0.66],[0.60,0.50],[0.72,0.50]]}
];
API.PATTERNS=PATTERNS;

const SPOTS=[
 {id:"63",dong:"63",n:L("학생회관(63동) 천원의 아침밥","Student Center (Bldg 63) 1000-Won Breakfast"),d:L("따끈한 국과 밥으로 관악의 아침을 여는 곳","Warm breakfast kicking off every Gwanak morning")},
 {id:"62",dong:"62",n:L("중앙도서관(62동) 카페","Main Library (Bldg 62) Cafe"),d:L("책장 사이로 퍼지는 진한 에스프레소 향","Rich espresso aroma drifting past library shelves")},
 {id:"75",dong:"75",n:L("복지관(75동) 와플과 커피","Welfare Hall (Bldg 75) Waffle & Coffee"),d:L("공강 시간 줄 서서 먹는 바삭한 생크림 와플","Crispy cream waffles worth lining up for between classes")},
 {id:"301",dong:"301",n:L("301동 공대 카페","Bldg 301 Engineering Cafe"),d:L("언덕을 올라온 이들에게 주는 달콤한 보상","A sweet reward after climbing the Bldg 301 hill")},
 {id:"920",dong:"920",n:L("관악사 후생관(920동) 식당","Dormitory Dining (Bldg 920)"),d:L("기숙사생들의 든든한 저녁 한 끼","Hearty homestyle dinners for dorm residents")},
 {id:"jaha",area:"자하연",n:L("자하연 느티나무 카페","Jahayeon Zelkova Cafe"),d:L("연못 오리들을 바라보며 마시는 오후 라떼","Afternoon latte overlooking the ducks of Jahayeon")}
];
API.SPOTS=SPOTS;

const MENU=[
 {id:"rice",ic:"🍚",n:L("흑미밥","Rice")},
 {id:"soup",ic:"🍲",n:L("된장국","Soup")},
 {id:"katsu",ic:"🍗",n:L("왕돈까스","Katsu")},
 {id:"dumpling",ic:"🥟",n:L("군만두","Dumpling")},
 {id:"waffle",ic:"🧇",n:L("와플","Waffle")},
 {id:"coffee",ic:"☕",n:L("아아","Iced Coffee")}
];

const GUESTS=[
 {ic:"🎓",n:L("새내기 손님","Freshman")},
 {ic:"🧣",n:L("대학원생 손님","Grad Student")},
 {ic:"👨‍🏫",n:L("교수님 손님","Professor")},
 {ic:"🦆",n:L("자하연 오리 손님","Jahayeon Duck")},
 {ic:"📚",n:L("중도 열람실 손님","Library Studier")}
];

function giveTitle(t){
  try{const St=window.RPGX&&RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}return;}}catch(_){}
  K.toast("🏅 "+t);
}
function addStamina(n){try{window.RPG&&RPG._&&RPG._.st(n);}catch(_){}}

function css(){
  if($("cb-css"))return;
  const s=document.createElement("style");s.id="cb-css";
  s.textContent=`
.cb-art{margin:0 0 8px}.cb-art img{width:100%;border-radius:8px;display:block;box-shadow:0 3px 12px rgba(0,0,0,.3)}
.cb-cv{display:block;margin:6px auto;border-radius:10px;border:1px solid #6b4e38;background:#2b1c14;max-width:100%;touch-action:none;cursor:pointer}
.cb-menu{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.cb-menu button{padding:9px 4px;border-radius:8px;font-size:12.5px}
.cb-order{padding:10px;border-radius:9px;background:rgba(255,232,190,.09);border:1px solid rgba(255,210,140,.25);text-align:center;margin:6px 0}
.cb-stamps{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:6px 0}
@media (max-width:480px){.cb-stamps{grid-template-columns:1fr}}
.cb-st{padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);text-align:left}
.cb-st.got{border-color:#f0b65a99;background:rgba(240,182,90,.12)}`;
  document.head.appendChild(s);
}

/* ───────── 3D 캠퍼스 커피 카트 (학생회관 63동 앞) ───────── */
function buildCart(G){
  const TH=window.THREE;if(!TH||!G||!G.scene)return null;
  const b63=G.BYDONG&&G.BYDONG.get("63");
  const bx=b63?b63.c[0]+22:-18,bz=b63?b63.c[1]-18:284;
  const sp=T(()=>G.freeSpot(bx,bz,b63?b63.c[0]:-40,b63?b63.c[1]:302),[bx,bz]);
  const x=sp[0],z=sp[1],y=T(()=>G.hAt(x,z),72);

  const grp=new TH.Group();grp.name="cafe-barista-cart";
  const wood=new TH.MeshLambertMaterial({color:0x7d4f2d});
  const cream=new TH.MeshLambertMaterial({color:0xf3e8d2});
  const roofMat=new TH.MeshLambertMaterial({color:0x2b5d44});
  const metal=new TH.MeshLambertMaterial({color:0xb8c0c8});

  const body=new TH.Mesh(new TH.BoxGeometry(1.7,0.95,0.95),wood);body.position.set(0,0.48,0);
  const top=new TH.Mesh(new TH.BoxGeometry(1.82,0.08,1.06),cream);top.position.set(0,0.98,0);
  const mach=new TH.Mesh(new TH.BoxGeometry(0.55,0.42,0.42),metal);mach.position.set(-0.35,1.22,0);
  const p1=new TH.Mesh(new TH.BoxGeometry(0.07,1.25,0.07),wood);p1.position.set(-0.78,1.58,-0.42);
  const p2=new TH.Mesh(new TH.BoxGeometry(0.07,1.25,0.07),wood);p2.position.set(0.78,1.58,-0.42);
  const p3=new TH.Mesh(new TH.BoxGeometry(0.07,1.25,0.07),wood);p3.position.set(-0.78,1.58,0.42);
  const p4=new TH.Mesh(new TH.BoxGeometry(0.07,1.25,0.07),wood);p4.position.set(0.78,1.58,0.42);
  const roof=new TH.Mesh(new TH.BoxGeometry(2.05,0.16,1.28),roofMat);roof.position.set(0,2.22,0);
  grp.add(body,top,mach,p1,p2,p3,p4,roof);
  grp.position.set(x,y,z);
  G.scene.add(grp);

  let lab=null;
  try{lab=G.makeLabel(tr(L("☕ 관악 카페 & 학식 투어","☕ Gwanak Cafe & Dining")),tr(L("라떼 아트 & 천원의 아침밥","Latte Art & Tray Rush")));lab.scale.multiplyScalar(0.45);lab.position.set(x,y+2.75,z);G.scene.add(lab);}catch(_){}
  const obj={grp,lab,x,y,z};
  API.cart=obj;
  return obj;
}

function stampSpot(id){
  const st=S();
  if(st.stamps[id])return false;
  st.stamps[id]=1;ST.save();
  const sp=SPOTS.find(s=>s.id===id);
  const n=Object.keys(st.stamps).length;
  K.toast("☕ "+L("미식 도장 획득: {s} ({#}/6)","Gourmet stamp: {s} ({#}/6)",sp?sp.n:id,n));
  K.snd("coin");
  if(n>=SPOTS.length&&!st.stampRewarded){
    st.stampRewarded=1;ST.save();
    K.grant("cafebarista","stamp_all",{xp:60,money:6000,rep:3,why:L("관악 미식 투어 완주","Gwanak Gourmet Tour Complete")});
    giveTitle(L("관악 미식 정복자","Gwanak Gourmet Explorer"));
  }
  return true;
}

function spotCoord(G,sp){
  if(sp.dong&&G.BYDONG){const b=G.BYDONG.get(sp.dong);if(b)return {x:b.c[0],z:b.c[1]};}
  if(sp.area==="자하연"){
    const pts=G.JAHA&&G.JAHA.p;
    if(pts&&pts.length)return {x:pts.reduce((a,p)=>a+p[0],0)/pts.length,z:pts.reduce((a,p)=>a+p[1],0)/pts.length};
    return {x:76,z:150};
  }
  return null;
}

/* ───────── 허브 카드 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  if(backBld&&SPOTS.some(s=>s.dong===String(backBld.dong)))stampSpot(String(backBld.dong));
  const st=S();
  const stampN=Object.keys(st.stamps||{}).length;
  const bestL=Math.max(0,...Object.values(st.latteBest||{}));
  const html=`<figure class="cb-art"><img src="art/gwanak-cafe-latte.jpg" alt="" loading="lazy"></figure>
    <p>${E(L("따끈한 라떼 거품과 바삭한 와플, 그리고 관악의 자랑 '천원의 아침밥'까지! 오늘도 든든한 캠퍼스 미식 한 판 어때요?","Silky latte foam, crisp waffles, and Gwanak's famous 1000-won breakfast! Ready for a delicious campus break?"))}</p>
    <p class="note">${E(L("라떼 아트 최고 {#}% / 학식 러시 최고 {#}점 / 미식 도장 {#}/6","Best Latte Art {#}% / Tray Rush Best {#} pts / Gourmet Stamps {#}/6",bestL,st.rushBest,stampN))}</p>`;
  G.cardOpen("☕ "+L("관악 카페 바리스타 & 학식 투어","Gwanak Cafe Barista & Dining Tour"),L("학생회관 앞 커피 카트","Student Center Coffee Cart"),html);
  G.act(L("🎨 관악 라떼 아트 그리기","🎨 Pour Gwanak Latte Art"),()=>startLatteArt(0,backBld),true);
  G.act(L("🍽️ 천원의 아침밥 & 학식 러시 (30초)","🍽️ Cafeteria Tray Rush (30s)"),()=>startTrayRush(backBld));
  G.act(L("🗺️ 관악 미식 도장판 ({#}/6)","🗺️ Campus Gourmet Stamp Book ({#}/6)",stampN),()=>openStampBook(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

/* ───────── 미니게임 1: 관악 라떼 아트 그리기 ───────── */
let cbKeyOff=null,cbIv=null;
function stopCB(){if(cbIv){clearInterval(cbIv);cbIv=null;}if(cbKeyOff){cbKeyOff();cbKeyOff=null;}}

function startLatteArt(patIdx,backBld){
  const G=K.G();if(!G)return;css();stopCB();
  const idx=((patIdx|0)%PATTERNS.length+PATTERNS.length)%PATTERNS.length;
  const pat=PATTERNS[idx];
  let step=0,errs=[],done=false,dragging=false,steamT=0;

  const html=`<p class="note">${E(L("황금 크레마 위의 반짝이는 우유 거품 점을 순서대로(1→{#}) 탭하거나 드래그해 라떼 아트를 완성하세요! (스페이스 가능)","Tap or drag across the glowing foam waypoints in order (1->{#}) to pour latte art! (Space works)",pat.pts.length))}</p>
    <canvas id="cbLatCv" class="cb-cv" width="280" height="230" style="touch-action:none"></canvas>
    <p class="note" id="cbLatMsg">${E(L("도안: {s} — {#}/{#} 붓기","Pattern: {s} — {#}/{#} poured",pat.n,0,pat.pts.length))}</p>`;
  G.cardOpen("🎨 "+L("관악 라떼 아트","Gwanak Latte Art"),pat.n,html);

  const draw=()=>{
    const cv=$("cbLatCv");if(!cv)return;
    const ctx=cv.getContext("2d"),W=cv.width,H=cv.height,cx=W/2,cy=H/2+4,R=88;
    ctx.fillStyle="#241710";ctx.fillRect(0,0,W,H);
    // 머그 손잡이 & 컵 테두리
    ctx.strokeStyle="#e5dcc8";ctx.lineWidth=14;ctx.beginPath();ctx.arc(cx+R+4,cy,22,-Math.PI/2,Math.PI/2);ctx.stroke();
    ctx.fillStyle="#efe6d3";ctx.beginPath();ctx.arc(cx,cy,R+10,0,Math.PI*2);ctx.fill();
    // 에스프레소 크레마
    const g=ctx.createRadialGradient(cx-15,cy-15,10,cx,cy,R);g.addColorStop(0,"#b97c46");g.addColorStop(1,"#6c3f1d");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
    // 은은한 따뜻한 김
    ctx.strokeStyle="rgba(255,248,236,0.16)";ctx.lineWidth=2;
    for(let k=0;k<3;k++){
      const sx=cx-28+k*28,sy=cy-R+8;
      ctx.beginPath();
      ctx.moveTo(sx,sy);
      ctx.quadraticCurveTo(sx+Math.sin(steamT*0.2+k)*7,sy-12,sx-Math.sin(steamT*0.2+k)*5,sy-24);
      ctx.stroke();
    }
    // 가이드 점선
    ctx.strokeStyle="rgba(255,244,225,0.28)";ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.beginPath();
    pat.pts.forEach(([nx,ny],i)=>{const x=nx*W,y=ny*H;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
    ctx.stroke();ctx.setLineDash([]);
    // 부은 우유 거품 선
    if(step>0){
      ctx.strokeStyle="#fff7e8";ctx.lineWidth=11;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
      for(let i=0;i<step;i++){const x=pat.pts[i][0]*W,y=pat.pts[i][1]*H;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
      for(let i=0;i<step;i++){const x=pat.pts[i][0]*W,y=pat.pts[i][1]*H;ctx.fillStyle="#fffdf7";ctx.beginPath();ctx.arc(x,y,7.5,0,Math.PI*2);ctx.fill();}
    }
    // 다음 붓기 목표점
    if(!done&&pat.pts[step]){
      const [nx,ny]=pat.pts[step];const x=nx*W,y=ny*H;
      const pr=13+Math.sin(steamT*0.35)*2.2;
      ctx.strokeStyle="#ffe082";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,pr,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#fff7e8";ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#2b180e";ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillText(String(step+1),x,y+3.5);
    }
  };

  const pour=(dist)=>{
    if(done)return;
    errs.push(dist);step++;K.snd("click");
    if(step>=pat.pts.length){
      done=true;dragging=false;stopCB();
      const avg=errs.reduce((a,b)=>a+b,0)/Math.max(1,errs.length);
      const pct=Math.max(60,Math.min(100,Math.round(100-avg*1.2)));
      const st=S();st.totalCups++;st.latteBest[pat.id]=Math.max(st.latteBest[pat.id]||0,pct);
      const firstToday=st.latteDay!==K.day();let bonus="";
      if(firstToday){
        st.latteDay=K.day();
        const r=K.grant("cafebarista","latte",{xp:25+Math.round(pct/5),money:pct>=90?3000:1500,rep:pct>=90?2:1,why:L("관악 라떼 아트","Gwanak Latte Art")});
        bonus=K.gotTxt(r);
      }
      addStamina(25);ST.save();
      if(pct>=95)giveTitle(L("관악 라떼 아트 마스터","Gwanak Latte Art Master"));
      K.snd(pct>=90?"levelup":"good");
      draw();
      G.cardOpen("☕ "+L("향긋한 라떼 완성! ({#}%)","Latte Art Complete! ({#}%)",pct),pat.n,
        `<figure class="cb-art"><img src="art/gwanak-cafe-latte.jpg" alt="" loading="lazy"></figure>
        <p>${E(pct>=90?L("완벽한 미세 거품! 바리스타 선배가 엄지를 치켜세운다. \"당장 느티나무 카페에 스카우트하고 싶은 실력인데요!\"","Silky microfoam perfection! The senior barista gives a huge thumbs up: \"We'd hire you at Zelkova Cafe on the spot!\""):L("고소한 우유 거품이 몽글몽글 피어올랐다. 한 모금 마시니 오후 기운이 솟는다!","Creamy foam blossoms across the crema. One warm sip restores your afternoon energy!"))}</p>
        <p class="note">${E(L("체력 +25 회복","Stamina +25 restored"))}${bonus?" ("+E(bonus)+")":""}</p>`);
      G.act(L("🎨 다음 도안 도전","🎨 Try Next Pattern"),()=>startLatteArt(idx+1,backBld),true);
      G.act(L("☕ 카페 허브","☕ Cafe Hub"),()=>openHub(backBld));
      G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
      return;
    }
    const m=$("cbLatMsg");
    if(m)m.textContent=L("도안: {s} — {#}/{#} 붓기","Pattern: {s} — {#}/{#} poured",pat.n,step,pat.pts.length);
    draw();
  };

  const cv=$("cbLatCv");
  if(cv){
    const tryHit=(ev,isDrag)=>{
      if(done||!pat.pts[step])return;
      const rc=cv.getBoundingClientRect();
      const px=(ev.clientX-rc.left)*(cv.width/Math.max(1,rc.width));
      const py=(ev.clientY-rc.top)*(cv.height/Math.max(1,rc.height));
      const [nx,ny]=pat.pts[step];
      const d=Math.hypot(px-nx*cv.width,py-ny*cv.height);
      if(d<=(isDrag?26:36))pour(Math.max(0,d-6));
      else if(!isDrag)K.snd("error");
    };
    cv.onpointerdown=ev=>{dragging=true;tryHit(ev,false);};
    cv.onpointermove=ev=>{if(dragging)tryHit(ev,true);};
    cv.onpointerup=()=>{dragging=false;};
    cv.onpointerleave=()=>{dragging=false;};
  }
  G.act(L("🥛 한 점 붓기 (스페이스)","🥛 Pour Next Point (Space)"),()=>pour(3),true);
  G.act(L("🔁 도안 바꾸기","🔁 Switch Pattern"),()=>startLatteArt(idx+1,backBld));
  G.act(L("닫기","Close"),()=>{stopCB();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  cbKeyOff=K.keys(e=>{if(e.key===" "||e.key==="Enter"){pour(3);return true;}});
  draw();
  cbIv=setInterval(()=>{if(document.hidden)return;if(!$("cbLatCv")||done){stopCB();return;}steamT++;draw();},110);
}
API.startLatteArt=startLatteArt;

/* ───────── 미니게임 2: 천원의 아침밥 & 학식 러시 ───────── */
function startTrayRush(backBld){
  const G=K.G();if(!G)return;css();stopCB();
  let left=30,score=0,served=0,combo=0,done=false;
  let guest=GUESTS[0],want=[],tray=[];

  const nextOrder=()=>{
    guest=GUESTS[Math.floor(Math.random()*GUESTS.length)];
    want=[];
    const pool=[...MENU];
    for(let i=0;i<3;i++){const k=Math.floor(Math.random()*pool.length);want.push(pool.splice(k,1)[0]);}
    tray=[];
  };
  nextOrder();

  const html=`<p class="note">${E(L("30초 동안 손님이 주문한 메뉴 3가지를 순서대로 담아 주세요! (버튼 또는 1~6 키)","Fill each guest's 3-item meal tray in order for 30 seconds! (Tap buttons or keys 1-6)"))}</p>
    <div class="cb-order" id="cbOrder"></div>
    <div class="cb-menu" id="cbMenu">${MENU.map((m,i)=>`<button type="button" data-mi="${i}">${i+1} ${m.ic} ${E(m.n)}</button>`).join("")}</div>
    <p class="note" id="cbRushMsg"></p>`;
  G.cardOpen("🍽️ "+L("천원의 아침밥 & 학식 러시","1000-Won Breakfast Tray Rush"),L("학생회관 식당 배식대","Student Center Serving Line"),html);

  const render=()=>{
    const ob=$("cbOrder"),ms=$("cbRushMsg");if(!ob){stopCB();return;}
    const wTxt=want.map((m,i)=>i<tray.length?`✅ ${m.ic}`:`<b>${m.ic} ${E(m.n)}</b>`).join(" → ");
    const fever=combo>=3;
    ob.style.borderColor=fever?"#ffd166":"";
    ob.style.boxShadow=fever?"0 0 12px rgba(255,209,102,.35)":"";
    ob.innerHTML=`<div>${guest.ic} <b>${E(guest.n)}</b> (${left}s)${fever?` <span style="color:#ffd166;font-weight:700">🔥 FEVER x${combo}</span>`:""}</div><div style="margin-top:6px;font-size:14px">${wTxt}</div>`;
    if(ms)ms.textContent=L("점수 {#}점 / 배식 {#}명 / 연속 {#}콤보","Score {#} pts / Served {#} / Combo {#}",score,served,combo);
  };

  const pick=i=>{
    if(done)return;
    const item=MENU[i];if(!item)return;
    const need=want[tray.length];
    if(item.id===need.id){
      tray.push(item);K.snd("click");
      if(tray.length>=want.length){
        served++;combo++;score+=20+Math.min(20,(combo-1)*4);
        K.snd("good");nextOrder();
      }
    }else{
      combo=0;K.snd("error");
    }
    render();
  };

  const mb=$("cbMenu");if(mb)mb.querySelectorAll("[data-mi]").forEach(b=>b.onclick=()=>pick(+b.dataset.mi));
  G.act(L("☕ 카페 허브","☕ Cafe Hub"),()=>{stopCB();openHub(backBld);});
  G.act(L("닫기","Close"),()=>{stopCB();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  cbKeyOff=K.keys(e=>{if(/^[1-6]$/.test(e.key)){pick(+e.key-1);return true;}});

  const finish=()=>{
    stopCB();done=true;
    const st=S();if(score>st.rushBest)st.rushBest=score;
    const firstToday=st.rushDay!==K.day();let bonus="";
    if(firstToday){
      st.rushDay=K.day();
      const r=K.grant("cafebarista","rush",{xp:20+Math.min(35,Math.round(score/6)),money:1500+Math.min(4500,served*500),rep:score>=140?2:1,why:L("천원의 아침밥 러시","1000-Won Breakfast Rush")});
      bonus=K.gotTxt(r);
    }
    addStamina(20);ST.save();K.score("cafe_rush",score,{better:"high",unit:L("점","pts")});
    if(score>=180)giveTitle(L("천원의 아침밥 수호자","Guardian of 1000-Won Breakfast"));
    K.snd(score>=140?"levelup":"good");
    G.cardOpen("🍽️ "+L("든든한 배식 마감!","Serving Line Complete!"),L("최고 기록 {#}점","Best {#} pts",st.rushBest),
      `<figure class="cb-art"><img src="art/gwanak-cafe-latte.jpg" alt="" loading="lazy"></figure>
      <p>${E(L("총 {#}명의 관악인에게 따뜻한 식판을 건넸습니다! (최종 {#}점)","Served warm trays to {#} happy campus guests! (Score: {#} pts)",served,score))}</p>
      <p class="note">${E(L("체력 +20 회복","Stamina +20 restored"))}${bonus?" ("+E(bonus)+")":""}</p>`);
    G.act(L("🔁 한 번 더 배식","🔁 Play Again"),()=>startTrayRush(backBld),true);
    G.act(L("☕ 카페 허브","☕ Cafe Hub"),()=>openHub(backBld));
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  };

  render();
  cbIv=setInterval(()=>{
    if(document.hidden)return;
    if(!$("cbOrder")||done){stopCB();return;}
    left--;render();
    if(left<=0)finish();
  },1000);
}
API.startTrayRush=startTrayRush;

/* ───────── 관악 미식 도장판 ───────── */
function openStampBook(backBld){
  const G=K.G();if(!G)return;css();
  // 근처 명소 자동 도장 체크
  for(const sp of SPOTS){
    const pt=spotCoord(G,sp);
    if(pt&&G.P&&Math.hypot(G.P.x-pt.x,G.P.z-pt.z)<55)stampSpot(sp.id);
  }
  const st=S();
  const n=Object.keys(st.stamps||{}).length;
  const rows=SPOTS.map((sp,i)=>{
    const got=!!st.stamps[sp.id];
    return `<div class="cb-st ${got?"got":""}"><b>${got?"🏅 ":"📍 "}${E(sp.n)}</b><small style="display:block;opacity:.8;margin-top:2px">${E(sp.d)}</small>${got?"":`<button type="button" data-go="${i}" style="margin-top:5px;padding:3px 7px;font-size:11px">${E(L("🧭 길 안내","🧭 Walk Here"))}</button>`}</div>`;
  }).join("");
  G.cardOpen("🗺️ "+L("관악 캠퍼스 미식 도장판","Gwanak Gourmet Stamp Book"),L("도장 {#}/6","Stamps {#}/6",n),
    `<p class="note">${E(L("관악의 대표 식당과 카페 6곳을 방문해 도장을 모두 모으면 특별 칭호와 보너스를 받아요!","Visit all 6 iconic campus eateries and cafes to collect stamps for a special title and bonus!"))}</p><div class="cb-stamps">${rows}</div>`);
  const cb=$("cbody");
  if(cb)cb.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{
    const sp=SPOTS[+b.dataset.go];const pt=spotCoord(G,sp);
    if(pt){G.closeCard();try{G.walkTo(pt.x,pt.z,null);}catch(_){}K.toast(L("{s} 쪽으로 향합니다","Heading toward {s}",sp.n));}
  });
  G.act(L("☕ 카페 허브","☕ Cafe Hub"),()=>openHub(backBld),true);
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openStampBook=openStampBook;

/* ───────── 부팅 & 3D 커피 카트 연결 ───────── */
K.ready(G=>{
  try{buildCart(G);}catch(e){console.warn("[cafebarista] cart",e);}

  K.spot(()=>{
    const c=API.cart;if(!c||G.P.inside||G.P.riding)return false;
    return Math.hypot(G.P.x-c.x,G.P.z-c.z)<5.5;
  },()=>openHub(null),()=>L("☕ 관악 카페 바리스타 & 학식 투어","☕ Gwanak Cafe Barista & Dining"));

  K.entry("cafebarista",{
    icon:"☕",
    label:L("관악 카페 & 학식","Gwanak Cafe & Dining"),
    sub:L("라떼 아트 5종, 천원의 아침밥 러시, 미식 도장판 6곳","5 latte arts, 1000-won breakfast rush & gourmet stamps"),
    fn:()=>openHub(null),
    badge:()=>`${Object.keys(S().stamps||{}).length}/6`
  });

  const X=K.X();
  if(X&&!X._cafebarista){
    X._cafebarista=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const r=bb?bb(b,...a):undefined;
      try{
        const d=b&&String(b.dong);
        if(d&&["63","62","75","920"].includes(d)){
          stampSpot(d);
          G.act(L("☕ 관악 라떼 아트 & 미식 투어","☕ Gwanak Latte Art & Gourmet Tour"),()=>openHub(b));
        }
      }catch(_){}
      return r;
    };
  }

  setInterval(()=>{
    if(document.hidden)return;
    const c=API.cart;if(!c||!G.P)return;
    const d=Math.hypot(G.P.x-c.x,G.P.z-c.z);
    c.grp.visible=!G.P.inside&&d<150;
    if(c.lab)c.lab.visible=!G.P.inside&&d<26;
  },1200);

  API.ready=true;
  console.log("[CAFEBARISTA] ready");
});
})();
