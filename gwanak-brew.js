/* 관악산 약수 다실 & 캠퍼스 특제 음료 조합실 (gwanak-brew.js) — window.GwanakBrew
   자하연 연못가 3D 원목 다실 테이블에서 8종의 관악 캠퍼스 특제 차와 토닉을 직접 우려내고,
   휴대용 '관악 보온병'에 담아 캠퍼스 어디서나 마실 수 있는 쉬는 틈(idle-mods.js) 생활/버프 모듈.
   1) 8종 관악 특제 음료 레시피 (RECIPES): 7종 기본 + 4종 우려내기 완료 시 해금되는 '관악 38신분 황금 블렌드'
   2) 인터랙티브 온도 조절 우려내기 미니게임 (startBrew):
      - Space/버튼을 누르면 온도가 오르고 떼면 식는 촉감형 온도계 캔버스(6초 동안 황금 우려내기 구간 유지!)
      - 명품(S) / 특상(A) / 담백(B) 등급 산출, cook/menuchef/yaksuman/monk/gardener 신분은 황금 구간 확대 + 보너스 1잔
   3) 휴대용 관악 보온병 (drinkThermos): 우려낸 음료를 최대 6잔 보관해 언제든 마시고 실전 10~12분 월드 버프(Skills.addBuff)와 체력/기력/MP 회복!
   4) 5잔 제조 시 기숙사 '원목 좌탁(wood_table)' 증정(DormRoom.give), 8종 전 레시피 마스터 시 칭호 '관악 최고의 티 소믈리에'.
   저장: localStorage gwanak-brew-v1 + RPGSave.register("gwanakbrew"). ?gwanakbrew=0 끄기.
   API: window.GwanakBrew = { ready, off, RECIPES, openHub, startBrew, drinkThermos, getStats, S } */
(function(){
"use strict";
if(window.GwanakBrew)return;
const API=window.GwanakBrew={ready:false};
if(typeof document==="undefined"||/[?&]gwanakbrew=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("gwanak-brew.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("gwanakbrew",()=>({
  v:1,
  total:0,
  masterpieces:0,
  made:{},
  thermos:[],
  brewDay:-1
}));
const S=()=>ST.S;API.S=S;
K.cap("gwanakbrew",{label:L("관악 약수 다실","Gwanak Spring Tea House"),xp:220,money:26000,rep:8,free:6});

/* ───────── 8종 관악 특제 음료 레시피 ───────── */
const RECIPES=[
  {
    id:"yaksu_yuja",i:"🍋",col:"#fbbf24",
    n:L("관악산 약수 유자차","Gwanaksan Spring Citron Tea"),
    ing:L("약수정 생수 + 고흥 유자청 + 솔잎 향","Yaksujeong water + Citron preserve + Pine note"),
    d:L("체력 +42, 10분 오르막 +35% 및 이동속도 +20%","ST +42, 10m Uphill +35% & Speed +20%"),
    zone:[58,78],st:42,hp:12,mp:8,dur:600,
    b:{slope:0.35,spd:0.2}
  },
  {
    id:"jaha_matcha",i:"🍵",col:"#34d399",
    n:L("자하연 연잎 말차 라떼","Jahayeon Lotus Matcha Latte"),
    ing:L("고운 말차 + 연잎 추출 + 따뜻한 우유 거품","Fine matcha + Lotus infusion + Steamed milk"),
    d:L("MP +35, 10분 공부 +25% 및 논문 +22%","MP +35, 10m Study +25% & Paper +22%"),
    zone:[50,70],st:18,hp:10,mp:35,dur:600,
    b:{study:0.25,paper:0.22}
  },
  {
    id:"budle_ginger",i:"🫚",col:"#fb923c",
    n:L("버들골 가을 대추 생강차","Budeulgol Jujube Ginger Tea"),
    ing:L("말린 대추 + 햇생강 편 + 아카시아 꿀","Dried jujube + Fresh ginger + Acacia honey"),
    d:L("HP +38, 체력 +30, 10분 체력 절약 +20% 및 식사 +30%","HP +38, ST +30, 10m Stamina Save +20% & Food +30%"),
    zone:[64,84],st:30,hp:38,mp:10,dur:600,
    b:{sta:0.2,food:0.3}
  },
  {
    id:"eng_tonic",i:"⚡",col:"#60a5fa",
    n:L("301동 에스프레소 스파클링","Bldg 301 Espresso Sparkling"),
    ing:L("진한 더블샷 + 탄산수 + 레몬 제스트","Double espresso + Sparkling water + Lemon zest"),
    d:L("MP +42, 10분 일 경험치 +28% 및 학습 +22%","MP +42, 10m Work XP +28% & Study XP +22%"),
    zone:[34,54],st:22,hp:8,mp:42,dur:600,
    b:{k_work:0.28,k_study:0.22}
  },
  {
    id:"blossom_ade",i:"🌸",col:"#f472b6",
    n:L("벚꽃길 복숭아 스파클링 에이드","Blossom-Path Peach Ade"),
    ing:L("백도 시럽 + 식용 벚꽃 얼음 + 민트 잎","White peach syrup + Blossom ice + Mint leaf"),
    d:L("체력 +26, 10분 사교 +28% 및 말솜씨 +22%","ST +26, 10m Social +28% & Talk +22%"),
    zone:[22,42],st:26,hp:15,mp:15,dur:600,
    b:{k_social:0.28,k_talk:0.22}
  },
  {
    id:"star_berry",i:"🫐",col:"#a78bfa",
    n:L("46동 은하수 블루베리 허브티","Bldg 46 Milky-Way Berry Tea"),
    ing:L("블루베리 + 버터플라이피 + 캐모마일","Blueberry + Butterfly pea + Chamomile"),
    d:L("MP +32, 10분 행운 +6% 및 탐험 +28%","MP +32, 10m Luck +6% & Explore +28%"),
    zone:[54,74],st:20,hp:16,mp:32,dur:600,
    b:{luck:0.06,k_explore:0.28}
  },
  {
    id:"kyu_plum",i:"🌺",col:"#f87171",
    n:L("규장각 매화 감잎차","Kyujanggak Plum Persimmon Tea"),
    ing:L("청매실 향 + 햇감잎 + 맑은 샘물","Green plum + Young persimmon leaf + Spring water"),
    d:L("체력 +34, 10분 경험치 +5% 및 아이템 운 +25%","ST +34, 10m XP +5% & Item Luck +25%"),
    zone:[60,78],st:34,hp:20,mp:20,dur:600,
    b:{xp:0.05,i_luck:0.25}
  },
  {
    id:"gwanak_gold",i:"🏆",col:"#ffd166",secret:true,
    n:L("관악 38신분 황금 블렌드","Gwanak 38-Role Golden Blend"),
    ing:L("관악 약수 + 사계절 꽃차 + 황금 꿀 한 방울","Gwanak spring + Four-season petals + Golden honey"),
    d:L("HP/체력/MP 대폭 회복 + 12분 올스탯 하모니 오라 (4종 제조 시 해금)","Big HP/ST/MP refill + 12m All-Stat Harmony Aura (unlock at 4 brews)"),
    zone:[62,76],st:50,hp:45,mp:45,dur:720,
    b:{spd:0.22,study:0.22,luck:0.05,k_social:0.22,xp:0.05}
  }
];
API.RECIPES=RECIPES;

const BREW_ROLES=new Set(["cook","menuchef","yaksuman","monk","gardener","butler"]);
const MAX_THERMOS=6;

function curRole(){return T(()=>window.__rpg.role,"student")||"student";}
function isCraftRole(){return BREW_ROLES.has(curRole());}
function unlocked(rec){
  if(!rec.secret)return true;
  return Object.keys(S().made||{}).filter(k=>k!=="gwanak_gold").length>=4;
}

function getStats(){
  const st=S();
  const unique=RECIPES.filter(r=>st.made&&st.made[r.id]).length;
  return {
    total:st.total||0,
    masterpieces:st.masterpieces||0,
    unique,
    maxUnique:RECIPES.length,
    thermosCount:(st.thermos||[]).length,
    maxThermos:MAX_THERMOS
  };
}
API.getStats=getStats;

function giveTitle(t){
  try{
    const St=window.RPGX&&RPGX._story;
    if(St&&St.S&&Array.isArray(St.S.titles)){
      if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}
      return;
    }
  }catch(_){}
  K.toast("🏅 "+t);
}

function applyVitals(hp,st,mp){
  const G=K.G();if(!G||!G.P)return;
  const stMax=T(()=>window.Vitals.stMax,100)||100;
  G.P.st=Math.min(stMax,Math.max(0,(G.P.st||0)+(st||0)));
  if(window.Vitals&&Vitals.S){
    try{
      if(hp)Vitals.S.hp=Math.min(Vitals.hpMax||100,(Vitals.S.hp||0)+hp);
      if(mp)Vitals.S.mp=Math.min(Vitals.mpMax||100,(Vitals.S.mp||0)+mp);
    }catch(_){}
  }
}

/* ───────── 3D 파동 링 연출 (단일 메시 재사용) ───────── */
let ring=null,ringRaf=0,ringT0=0;
function pulseRing(hex){
  const G=K.G();if(!G||!G.scene||!window.THREE||!G.P||document.hidden)return;
  try{
    if(!ring){
      ring=new THREE.Mesh(
        new THREE.RingGeometry(0.55,1.1,36),
        new THREE.MeshBasicMaterial({color:0x34d399,transparent:true,opacity:0.84,depthWrite:false,side:THREE.DoubleSide})
      );
      ring.rotation.x=-Math.PI/2;ring.renderOrder=7;G.scene.add(ring);
    }
    ring.material.color.set(hex||"#34d399");ring.visible=true;ringT0=performance.now();
    const step=t=>{
      ringRaf=0;
      if(!ring||!ring.visible||!G||!G.P||document.hidden){if(ring)ring.visible=false;return;}
      const dt=(t-ringT0)/1000;if(dt>1.1){ring.visible=false;return;}
      const sc=0.85+dt*4.0;
      ring.position.set(G.P.x,T(()=>G.hAt(G.P.x,G.P.z),0)+0.09,G.P.z);
      ring.scale.set(sc,sc,sc);ring.material.opacity=0.84*(1-dt/1.1);
      ringRaf=requestAnimationFrame(step);
    };
    if(!ringRaf)ringRaf=requestAnimationFrame(step);
  }catch(_){}
}

/* ───────── 보온병 마시기 (언제 어디서나 즉시 버프 + 회복) ───────── */
function drinkThermos(idx){
  const st=S();
  if(!Array.isArray(st.thermos)||!st.thermos.length){
    K.toast(L("보온병이 비어 있어요! 먼저 특제 음료를 우려내 보세요.","Your thermos is empty! Brew a campus tonic first."));
    return false;
  }
  const i=typeof idx==="number"&&idx>=0&&idx<st.thermos.length?idx:0;
  const cup=st.thermos.splice(i,1)[0];
  ST.save();
  const rec=RECIPES.find(r=>r.id===cup.id)||RECIPES[0];
  const mul=cup.grade==="S"?1.3:cup.grade==="A"?1.12:1;
  const scaled={};
  for(const k in rec.b)scaled[k]=Number((rec.b[k]*mul).toFixed(3));
  applyVitals(Math.round(rec.hp*mul),Math.round(rec.st*mul),Math.round(rec.mp*mul));
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("gwanakbrew:cup",scaled,rec.dur,cup.grade==="S"?2:1,rec.i,tr(rec.n)));
  }
  pulseRing(rec.col);
  K.snd("good");
  K.toast(`${rec.i} ${L("{s} 한 모금! ({s} 등급, {#}분 오라 발동!)","Sipped {s}! (Grade {s}, {#}m Aura active!)",tr(rec.n),cup.grade,Math.round(rec.dur/60))}`);
  return true;
}
API.drinkThermos=drinkThermos;

/* ───────── CSS ───────── */
function css(){
  if($("gb-css"))return;
  const s=document.createElement("style");s.id="gb-css";
  s.textContent=`
.gb-box{padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);margin:6px 0}
.gb-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin:7px 0}
@media (max-width:540px){.gb-grid{grid-template-columns:1fr}}
.gb-card{padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);display:flex;flex-direction:column;gap:3px}
.gb-card.done{border-color:#52c788;background:rgba(82,199,136,.07)}
.gb-card.gold{border-color:#ffd166;background:rgba(255,209,102,.08)}
.gb-hd{display:flex;justify-content:space-between;align-items:center;gap:6px}
.gb-tag{font-size:11px;font-weight:700;padding:2px 7px;border-radius:10px;background:rgba(255,255,255,.12)}
.gb-cv{display:block;max-width:100%;margin:8px auto;border-radius:10px;border:1.5px solid #486578;background:#131f2b;touch-action:none;cursor:pointer}
.gb-cups{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}`;
  document.head.appendChild(s);
}

/* ───────── 온도 조절 우려내기 미니게임 ───────── */
let brewTimer=0,offBrewKeys=null;
function stopBrew(){
  if(brewTimer){clearInterval(brewTimer);brewTimer=0;}
  if(offBrewKeys){offBrewKeys();offBrewKeys=null;}
}

function startBrew(recipeId,backFn){
  const rec=RECIPES.find(r=>r.id===recipeId)||RECIPES[0];
  if(!unlocked(rec)){
    K.toast(L("다른 4종 음료를 먼저 우려내면 황금 블렌드가 열려요!","Brew 4 other recipes first to unlock the Golden Blend!"));
    return false;
  }
  css();stopBrew();
  const craftBonus=isCraftRole();
  const pad=craftBonus?5:0;
  const zMin=Math.max(10,rec.zone[0]-pad);
  const zMax=Math.min(92,rec.zone[1]+pad);
  const DUR=75; // 75 * 80ms = 6.0초

  K.card(
    `${rec.i} ${L("우려내기: {s}","Brewing: {s}",tr(rec.n))}`,
    `${tr(rec.ing)}${craftBonus?" | 💼 "+tr(L("본업 보너스!","Role Bonus!")):""}`,
    `<div class="gb-box">
      <p class="note" style="margin:0 0 6px">${E(L("🔥 불꽃 버튼(또는 Space)을 누르고 있으면 온도가 오르고, 떼면 천천히 식어요! 6초 동안 황금 온도 구간({#}%~{#}%)을 유지하세요.","Hold 🔥 Heat (or Space) to raise temperature, release to cool! Keep inside the Golden Zone ({#}%-{#}%) for 6 seconds.",zMin,zMax))}</p>
      <canvas id="gbCv" class="gb-cv" width="340" height="150"></canvas>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:6px">
        <button type="button" class="pri" id="gbHeat" style="flex:1;padding:10px">🔥 ${E(L("누르고 있으면 가열 (Space)","Hold to Heat (Space)"))}</button>
      </div>
    </div>`
  );
  K.act(L("다실로 돌아가기","Back to Tea House"),()=>{stopBrew();openHub(backFn);});

  const cv=$("gbCv"),ctx=cv&&cv.getContext?cv.getContext("2d"):null;
  const hBtn=$("gbHeat");
  let temp=Math.max(15,zMin-14);
  let vel=0,heating=false,ticks=0,inZone=0,done=false;

  const setH=v=>{heating=!!v;};
  if(hBtn){
    hBtn.onpointerdown=()=>setH(true);
    hBtn.onpointerup=()=>setH(false);
    hBtn.onpointerleave=()=>setH(false);
    hBtn.onpointercancel=()=>setH(false);
    hBtn.onclick=()=>{temp=Math.min(98,temp+6);};
  }
  if(cv){
    cv.onpointerdown=()=>setH(true);
    cv.onpointerup=()=>setH(false);
    cv.onpointerleave=()=>setH(false);
  }
  offBrewKeys=K.keys(e=>{
    if(done)return false;
    if(e.key===" "||e.key==="Enter"){temp=Math.min(98,temp+7);return true;}
    return false;
  });

  function draw(){
    if(!ctx)return;
    ctx.fillStyle="#131f2b";ctx.fillRect(0,0,340,150);
    // 온도 바 트랙
    const bx=24,by=56,bw=292,bh=28;
    ctx.fillStyle="#243447";ctx.fillRect(bx,by,bw,bh);
    // 황금 우려내기 구간
    const zx=bx+bw*(zMin/100),zw=bw*((zMax-zMin)/100);
    ctx.fillStyle="rgba(255,209,102,0.34)";ctx.fillRect(zx,by,zw,bh);
    ctx.strokeStyle="#ffd166";ctx.lineWidth=2;ctx.strokeRect(zx,by,zw,bh);
    // 현재 온도 바늘
    const nx=bx+bw*(temp/100);
    const ok=temp>=zMin&&temp<=zMax;
    ctx.fillStyle=ok?"#52c788":"#f87171";
    ctx.fillRect(nx-4,by-6,8,bh+12);
    // 스팀 & 상태 텍스트
    ctx.fillStyle="#f1f5f9";ctx.font="bold 13px sans-serif";
    ctx.fillText(`${rec.i} ${Math.round(temp)}°C`,24,34);
    const pct=Math.round((inZone/Math.max(1,ticks))*100);
    const left=Math.max(0,((DUR-ticks)*0.08)).toFixed(1);
    ctx.fillStyle=ok?"#7ef29d":"#fde68a";
    ctx.fillText(tr(L("황금 유지 {#}% | 남은 {#}초","Golden {#}% | {#}s left",pct,left)),136,34);
    ctx.fillStyle="#94a3b8";ctx.font="12px sans-serif";
    ctx.fillText(ok?tr(L("✨ 딱 알맞은 향기가 피어오르고 있어요!","✨ Perfect aroma rising!")):temp<zMin?tr(L("🔥 불을 조금 더 올려 주세요!","🔥 Add a little more heat!")):tr(L("❄️ 잠시 손을 떼고 살짝 식혀 주세요!","❄️ Release to cool slightly!")),24,116);
    // 진행 바
    ctx.fillStyle="rgba(255,255,255,0.12)";ctx.fillRect(bx,132,bw,7);
    ctx.fillStyle=rec.col;ctx.fillRect(bx,132,bw*(ticks/DUR),7);
  }

  function finish(){
    if(done)return;done=true;stopBrew();
    const ratio=inZone/DUR;
    const grade=ratio>=0.65?"S":ratio>=0.38?"A":"B";
    const gradeLbl=grade==="S"?L("명품 (S)","Masterpiece (S)"):grade==="A"?L("특상 (A)","Fine (A)"):L("담백 (B)","Cozy (B)");
    const st=S();
    st.total=(st.total||0)+1;
    st.brewDay=K.day();
    if(grade==="S")st.masterpieces=(st.masterpieces||0)+1;
    st.made[rec.id]=(st.made[rec.id]||0)+1;
    if(!Array.isArray(st.thermos))st.thermos=[];
    const cupsAdded=craftBonus?2:1;
    for(let k=0;k<cupsAdded;k++){
      if(st.thermos.length<MAX_THERMOS)st.thermos.push({id:rec.id,grade});
    }
    ST.save();

    const xp=grade==="S"?44:grade==="A"?32:22;
    const pay=grade==="S"?4200:grade==="A"?2800:1600;
    const got=K.grant("gwanakbrew","brew_"+rec.id+"_"+st.total,{xp,money:pay,rep:grade==="S"?2:1,why:rec.n});

    let bonusNote="";
    if(st.total>=5&&window.DormRoom&&DormRoom.give&&!DormRoom.has("wood_table")){
      T(()=>DormRoom.give("wood_table",tr(L("관악 약수 다실 5잔 제조","5 Brews at Gwanak Tea House"))));
      bonusNote=tr(L("📦 기숙사 기념품 '원목 좌탁' 획득!","📦 Dorm Keepsake 'Wood Tea Table' unlocked!"));
    }
    if(RECIPES.every(r=>st.made[r.id])){
      giveTitle(L("관악 최고의 티 소믈리에","Gwanak Master Tea Sommelier"));
    }

    pulseRing(rec.col);
    K.snd(grade==="S"?"levelup":"good");
    K.card(
      `${rec.i} ${tr(rec.n)} — ${tr(gradeLbl)}`,
      L("황금 유지율 {#}% | 보온병 {#}/{#}잔","Golden Match {#}% | Thermos {#}/{#}",Math.round(ratio*100),st.thermos.length,MAX_THERMOS),
      `<div class="gb-box" style="border-color:${rec.col}">
        <p style="margin:0 0 6px">${E(L("따뜻한 향기가 가득한 {s}을(를) 완성해 보온병에 담았어요!","Brewed an aromatic {s} and packed it into your thermos!",tr(rec.n)))}</p>
        <p class="note" style="margin:0">🎁 ${E(K.gotTxt(got))}${craftBonus?` | 💼 ${E(L("본업 보너스 +1잔","Role Bonus +1 Cup"))}`:""}</p>
        ${bonusNote?`<p style="margin:6px 0 0;color:#ffd166;font-weight:700">${E(bonusNote)}</p>`:""}
      </div>`
    );
    K.act("🍵 "+L("방금 만든 잔 바로 마시기!","Drink Fresh Cup Now!"),()=>{if(drinkThermos(st.thermos.length-1))openHub(backFn);},true);
    K.act("🫖 "+L("다실 메뉴판","Tea House Menu"),()=>openHub(backFn));
    K.act(L("닫기","Close"),()=>K.G().closeCard());
  }

  draw();
  brewTimer=setInterval(()=>{
    if(document.hidden)return;
    ticks++;
    vel+=heating?1.15:-0.78;
    vel*=0.82;
    temp=Math.max(8,Math.min(98,temp+vel+(Math.random()-0.5)*1.2));
    if(temp>=zMin&&temp<=zMax)inZone++;
    draw();
    if(ticks>=DUR)finish();
  },80);
  return true;
}
API.startBrew=startBrew;

/* ───────── 허브: 관악 약수 다실 & 보온병 ───────── */
function openHub(backFn){
  css();stopBrew();
  const st=S(),gs=getStats();
  const cupsHtml=(st.thermos||[]).length
    ?`<div class="gb-cups">${st.thermos.map((c,idx)=>{
        const r=RECIPES.find(x=>x.id===c.id)||RECIPES[0];
        return `<button type="button" class="pri" data-drink="${idx}">${r.i} ${E(tr(r.n))} (${c.grade})</button>`;
      }).join("")}</div>`
    :`<small class="note">${E(L("보온병이 비어 있어요. 아래 레시피를 골라 직접 우려내 담아 두면 캠퍼스 어디서든 마실 수 있어요!","Thermos is empty. Brew any recipe below to pack a cup and sip anywhere on campus!"))}</small>`;

  const recHtml=RECIPES.map(r=>{
    const ok=unlocked(r),cnt=(st.made&&st.made[r.id])||0;
    return `<div class="gb-card ${r.secret?"gold":cnt?"done":""}">
      <div class="gb-hd"><b>${r.i} ${E(tr(r.n))}</b><span class="gb-tag">${!ok?E(L("🔒 4종","🔒 4+")):cnt?"✅ "+E(L("{#}잔","{#}x",cnt)):E(L("신규","New"))}</span></div>
      <small class="note">${E(tr(r.d))}</small>
      <div style="margin-top:4px">${ok?`<button type="button" class="pri" data-brew="${r.id}">🫖 ${E(L("우려내기","Brew Now"))}</button>`:`<small class="note">🔒 ${E(L("4종 제조 후 해금","Unlock after 4 recipes"))}</small>`}</div>
    </div>`;
  }).join("");

  K.card(
    "🫖 "+L("관악산 약수 다실 & 특제 보온병","Gwanak Spring Tea House & Thermos"),
    L("도감 {#}/8 | 누적 {#}잔 | 보온병 {#}/{#}","Recipes {#}/8 | Brewed {#} | Thermos {#}/{#}",gs.unique,gs.total,gs.thermosCount,MAX_THERMOS),
    `<div class="gb-box" style="border-color:#52c788">
      <div class="gb-hd"><b>🧴 ${E(L("내 휴대용 관악 보온병 ({#}/{#})","Portable Gwanak Thermos ({#}/{#})",gs.thermosCount,MAX_THERMOS))}</b>${isCraftRole()?`<span class="gb-tag">💼 ${E(L("본업 보너스","Role Bonus"))}</span>`:""}</div>
      ${cupsHtml}
    </div>
    <div class="gb-grid">${recHtml}</div>`
  );

  document.querySelectorAll("#cbody [data-drink]").forEach(b=>b.onclick=()=>{if(drinkThermos(+b.dataset.drink))openHub(backFn);});
  document.querySelectorAll("#cbody [data-brew]").forEach(b=>b.onclick=()=>startBrew(b.dataset.brew,backFn));

  if((st.thermos||[]).length)K.act("🍵 "+L("보온병 한 잔 바로 마시기","Sip From Thermos Now"),()=>{if(drinkThermos(0))openHub(backFn);},true);
  K.act(L("닫기","Close"),()=>{if(typeof backFn==="function")backFn();else K.G().closeCard();});
}
API.openHub=openHub;

/* ───────── 자하연 3D 원목 다실 테이블 & 부팅 ───────── */
function buildStand(G){
  if(!G||!G.scene||!window.THREE)return;
  const jaha=G.JAHA;
  const base=jaha&&jaha.c?jaha.c:(jaha&&jaha.p&&jaha.p[0]?jaha.p[0]:null);
  if(!base)return;
  const sp=T(()=>G.freeSpot(base[0]+22,base[1]-14,base[0],base[1]),[base[0]+22,base[1]-14]);
  const y=T(()=>G.hAt(sp[0],sp[1]),0);
  const g=new THREE.Group();
  const wood=new THREE.MeshLambertMaterial({color:0x8c5a32});
  const top=new THREE.Mesh(new THREE.BoxGeometry(2.1,0.16,1.15),wood);top.position.y=0.92;g.add(top);
  for(const [lx,lz] of [[-0.88,-0.45],[0.88,-0.45],[-0.88,0.45],[0.88,0.45]]){
    const leg=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.9,0.12),wood);leg.position.set(lx,0.45,lz);g.add(leg);
  }
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.28,0.32,10),new THREE.MeshLambertMaterial({color:0xd4a373}));
  pot.position.set(-0.3,1.16,0);g.add(pot);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.09,0.16,8),new THREE.MeshLambertMaterial({color:0x52c788}));
  cup.position.set(0.35,1.08,0.1);g.add(cup);
  g.position.set(sp[0],y,sp[1]);
  G.scene.add(g);
  API.stand={x:sp[0],y,z:sp[1],grp:g};
  K.sign(sp[0]+1.8,sp[1],[L("관악 약수 다실","Gwanak Tea House"),L("8종 특제 보온병","8 Campus Tonics")],{bg:"#1f4e3d",fg:"#fef08a"});
}

K.ready(G=>{
  try{buildStand(G);}catch(e){console.warn("[gwanakbrew] stand",e);}

  K.spot(()=>{
    const st=API.stand;if(!st||G.P.inside||G.P.riding)return false;
    return Math.hypot(G.P.x-st.x,G.P.z-st.z)<5.5;
  },()=>openHub(null),()=>L("🫖 관악산 약수 다실 & 특제 보온병","🫖 Gwanak Spring Tea House & Thermos"));

  K.entry("gwanakbrew",{
    icon:"🫖",
    label:L("관악 약수 다실 & 보온병","Gwanak Tea House & Thermos"),
    sub:L("8종 특제 차 온도 우려내기, 어디서나 마시는 휴대용 버프 보온병","Brew 8 signature campus tonics & sip anytime from your thermos"),
    fn:()=>openHub(null),
    badge:()=>{const gs=getStats();return gs.thermosCount?`🧴${gs.thermosCount}`:`${gs.unique}/8`;}
  });

  API.ready=true;
  console.log("[GWANAKBREW] ready");
});
})();
