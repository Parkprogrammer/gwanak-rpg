/* 관악 오늘의 챌린지 보드 & 1교시 셔틀 테트리스 대시 (campus-daily.js) — window.CampusDaily
   직업 심화(JobDepth), 동아리 스킬(ClubSkills), 몬스터 수색(Wild/CodexPlus), 캠퍼스 미니게임을
   하나의 일일 순환 루프로 묶어 주는 오늘의 캠퍼스 보드 + 4계절 훈풍 오라 + 신규 아케이드 '셔틀 테트리스 대시'.
   - 오늘의 관악 챌린지 4종(현장 시프트 / 동아리 스킬 / 몬스터 수색 / 셔틀 대시 또는 놀이):
     개별 스탬프 보상 + 3개 이상 달성 시 '오늘의 관악 황금 보물상자'(직업 특성 포인트 +1, 10분 올스탯 버프!)
   - 계절별 캠퍼스 훈풍 오라 (봄 벚꽃 / 여름 녹음 / 가을 은행바람 / 겨울 붕어빵 온기) 1일 1회 10분 버프
   - 신규 3레인 아케이드 '1교시 셔틀 테트리스 대시': 지각 학생 픽업, 킥보드/공사콘 회피, 자하연 오리 가족 정지 양보 보너스(+45)!
   저장: localStorage gwanak-campusdaily-v1 + RPGSave.register("campusdaily"). ?campusdaily=0 끄기.
   API: window.CampusDaily = { ready, off, SEASONS, openHub, claimStamp, claimGrand, claimSeason, startShuttleDash, getProgress, S } */
(function(){
"use strict";
if(window.CampusDaily)return;
const API=window.CampusDaily={ready:false};
if(typeof document==="undefined"||/[?&]campusdaily=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("campus-daily.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("campusdaily",()=>({
  v:1,
  day:-1,
  base:{shifts:0,clubUses:0,wildWin:0,searches:0,mini:0},
  claimed:{},
  grandDay:-1,
  seasonDay:-1,
  boardDays:0,
  dashBest:0,
  dashPlays:0,
  dashDay:-1
}));
const S=()=>ST.S;API.S=S;
K.cap("campusdaily",{label:L("오늘의 관악 & 셔틀 대시","Campus Daily & Shuttle Dash"),xp:260,money:35000,rep:10,free:8});

/* ───────── 4계절 캠퍼스 훈풍 축복 ───────── */
const SEASONS={
  spring:{
    i:"🌸",col:"#ff9ebb",
    n:L("벚꽃길 새 학기 훈풍","Cherry Blossom Breeze"),
    d:L("사교 +22%, 이동속도 +18%, 행운 +4% (10분) + 체력 +20","Social +22%, Speed +18%, Luck +4% (10m) + ST +20"),
    b:{k_social:0.22,spd:0.18,luck:0.04}
  },
  summer:{
    i:"🌿",col:"#52c788",
    n:L("관악산 푸른 녹음 바람","Lush Gwanaksan Summer Breeze"),
    d:L("오르막 +35%, 체력 절약 +18%, 탐험 +22% (10분) + 체력 +20","Uphill +35%, Stamina Save +18%, Explore +22% (10m) + ST +20"),
    b:{slope:0.35,sta:0.18,k_explore:0.22}
  },
  autumn:{
    i:"🍂",col:"#f4a261",
    n:L("황금 은행잎 공부 축복","Golden Ginkgo Focus"),
    d:L("공부 +24%, 논문 +20%, 경험치 +4% (10분) + 체력 +20","Study +24%, Paper +20%, XP +4% (10m) + ST +20"),
    b:{study:0.24,paper:0.2,xp:0.04}
  },
  winter:{
    i:"❄️",col:"#74c0fc",
    n:L("정문 붕어빵 설경 온기","Snowy Warmth & Bungeoppang"),
    d:L("식사 효과 +30%, 알바 수입 +15%, 아이템 운 +22% (10분) + 체력 +20","Food +30%, Gig Pay +15%, Item Luck +22% (10m) + ST +20"),
    b:{food:0.3,gig:0.15,i_luck:0.22}
  }
};
API.SEASONS=SEASONS;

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

function addStamina(n){
  const G=K.G();if(!G||!G.P)return;
  const mx=T(()=>window.Vitals.stMax,100)||100;
  G.P.st=Math.min(mx,Math.max(0,(G.P.st||0)+n));
}

/* ───────── 3D 파동 링 연출 (메시 1개 재사용) ───────── */
let ring=null,ringRaf=0,ringT0=0;
function pulseRing(hex){
  const G=K.G();if(!G||!G.scene||!window.THREE||!G.P||document.hidden)return;
  try{
    if(!ring){
      ring=new THREE.Mesh(
        new THREE.RingGeometry(0.6,1.1,36),
        new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.82,depthWrite:false,side:THREE.DoubleSide})
      );
      ring.rotation.x=-Math.PI/2;ring.renderOrder=7;G.scene.add(ring);
    }
    ring.material.color.set(hex||"#ffd166");ring.visible=true;ringT0=performance.now();
    const step=t=>{
      ringRaf=0;
      if(!ring||!ring.visible||!G||!G.P||document.hidden){if(ring)ring.visible=false;return;}
      const dt=(t-ringT0)/1000;if(dt>1.1){ring.visible=false;return;}
      const sc=0.9+dt*4.0;
      ring.position.set(G.P.x,T(()=>G.hAt(G.P.x,G.P.z),0)+0.09,G.P.z);
      ring.scale.set(sc,sc,sc);ring.material.opacity=0.82*(1-dt/1.1);
      ringRaf=requestAnimationFrame(step);
    };
    if(!ringRaf)ringRaf=requestAnimationFrame(step);
  }catch(_){}
}

/* ───────── 일일 진행 스냅샷 ───────── */
function snapNow(){
  const mini=(S().dashPlays||0)+
    T(()=>window.Stargaze.S().totalObs,0)+
    T(()=>window.CafeBarista.S().totalCups,0)+
    T(()=>window.Chuno.S().runPlays,0)+
    T(()=>window.Chuno.S().soupPlays,0)+
    T(()=>window.GwanakBrew.S().total,0);
  return {
    shifts:T(()=>window.JobDepth.S().shifts,0),
    clubUses:T(()=>window.ClubSkills.S().uses,0)+T(()=>window.ClubSkills.S().synUses,0),
    wildWin:T(()=>window.Wild.S.win,0)+T(()=>window.MonsterArena.S().wins,0),
    searches:T(()=>window.CodexPlus.S().searches,0),
    mini
  };
}

function ensureDay(){
  const st=S(),d=K.day();
  if(st.day!==d){
    st.day=d;
    st.base=snapNow();
    st.claimed={};
    ST.save();
  }
}

function getProgress(){
  ensureDay();
  const st=S(),b=st.base||{},cur=snapNow(),d=K.day();
  const tasks=[
    {
      id:"shift",i:"💼",
      n:L("본업 현장 시프트 1회 완수","Complete 1 Job Field Shift"),
      done:cur.shifts>(b.shifts||0)||T(()=>window.JobDepth.S().day===d&&window.JobDepth.S().dayShifts>=1,false),
      claimed:!!st.claimed.shift
    },
    {
      id:"club",i:"⚡",
      n:L("동아리 특수 스킬 1회 시전","Cast 1 Club Special Skill"),
      done:cur.clubUses>(b.clubUses||0)||T(()=>window.ClubSkills.S().dailyDay===d&&window.ClubSkills.S().dailyCasts>=1,false),
      claimed:!!st.claimed.club
    },
    {
      id:"wild",i:"🐾",
      n:L("몬스터 수색 또는 겨루기 1회","Search or Battle 1 Monster"),
      done:cur.wildWin>(b.wildWin||0)||cur.searches>(b.searches||0),
      claimed:!!st.claimed.wild
    },
    {
      id:"play",i:"🚌",
      n:L("셔틀 대시 또는 캠퍼스 놀이 1판","Play 1 Shuttle Dash or Campus Minigame"),
      done:cur.mini>(b.mini||0)||(st.dashDay===d),
      claimed:!!st.claimed.play
    }
  ];
  const doneN=tasks.filter(x=>x.done).length;
  const claimable=tasks.filter(x=>x.done&&!x.claimed).length+(doneN>=3&&st.grandDay!==d?1:0);
  return {tasks,doneN,grandReady:doneN>=3&&st.grandDay!==d,grandDone:st.grandDay===d,seasonDone:st.seasonDay===d,claimable};
}
API.getProgress=getProgress;

/* ───────── 보상 수령 ───────── */
function claimStamp(id){
  const p=getProgress(),t=p.tasks.find(x=>x.id===id);
  if(!t||!t.done||t.claimed)return false;
  S().claimed[id]=1;ST.save();
  const got=K.grant("campusdaily","stamp_"+K.day()+"_"+id,{xp:35,money:3000,rep:1,why:t.n});
  K.snd("badge");
  K.toast(`✅ ${tr(t.n)} (${K.gotTxt(got)})`);
  return true;
}
API.claimStamp=claimStamp;

function claimGrand(){
  const p=getProgress(),st=S(),d=K.day();
  if(!p.grandReady)return false;
  st.grandDay=d;st.boardDays=(st.boardDays||0)+1;ST.save();
  const got=K.grant("campusdaily","grand_"+d,{xp:120,money:15000,rep:2,why:L("오늘의 관악 황금 보물상자","Daily Gwanak Grand Chest")});
  if(window.JobDepth&&JobDepth.S){
    try{JobDepth.S().pts=(JobDepth.S().pts||0)+1;}catch(_){}
  }
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("campusdaily:grand",{spd:0.2,study:0.2,luck:0.05,xp:0.04},600,1,"🏆",L("오늘의 관악 황금 버프","Daily Gwanak Gold Buff")));
  }
  if(st.boardDays>=3)giveTitle(L("성실한 관악 개근왕","Diligent Gwanak Regular"));
  pulseRing("#ffd166");
  K.snd("levelup");
  K.toast(`🏆 ${L("오늘의 관악 황금 상자 개봉! 특성 +1pt, 10분 올스탯 버프!","Daily Grand Chest Opened! +1 Perk Pt & 10m All-Stat Buff!")} (${K.gotTxt(got)})`);
  return true;
}
API.claimGrand=claimGrand;

function claimSeason(){
  const st=S(),d=K.day();
  if(st.seasonDay===d){K.toast(L("오늘의 계절 축복은 이미 받았어요","Already claimed today's seasonal blessing"));return false;}
  const sk=SEASONS[K.season()]||SEASONS.spring;
  st.seasonDay=d;ST.save();
  addStamina(20);
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("campusdaily:season",sk.b,600,1,sk.i,tr(sk.n)));
  }
  pulseRing(sk.col);
  K.snd("good");
  K.toast(`${sk.i} ${L("{s} 발동! (10분 지속, 체력 +20)","{s} active! (10 min, ST +20)",tr(sk.n))}`);
  return true;
}
API.claimSeason=claimSeason;

/* ───────── CSS ───────── */
function css(){
  if($("cd-css"))return;
  const s=document.createElement("style");s.id="cd-css";
  s.textContent=`
.cd-box{padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);margin:6px 0}
.cd-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.03);margin:5px 0}
.cd-row.done{border-color:#52c788;background:rgba(82,199,136,.08)}
.cd-row button{white-space:nowrap;font-size:12px;padding:4px 9px}
.cd-cv{display:block;max-width:100%;margin:7px auto;border-radius:10px;border:1.5px solid #425a70;background:#162230;cursor:pointer}
.cd-lanes{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:6px 0}
.cd-lanes button{padding:8px 3px;font-size:12px;border-radius:8px}`;
  document.head.appendChild(s);
}

/* ───────── 허브 카드: 오늘의 관악 챌린지 보드 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  const p=getProgress(),st=S(),sea=SEASONS[K.season()]||SEASONS.spring;

  const rowsHtml=p.tasks.map(t=>{
    let actBtn="";
    if(t.claimed)actBtn=`<span class="note">✅ ${E(L("완료","Done"))}</span>`;
    else if(t.done)actBtn=`<button type="button" class="pri" data-cl="${t.id}">🎁 ${E(L("보상 받기","Claim"))}</button>`;
    else actBtn=`<button type="button" data-go="${t.id}">🚀 ${E(L("바로 가기","Go Now"))}</button>`;
    return `<div class="cd-row ${t.done?"done":""}">
      <div><b>${t.i} ${E(t.n)}</b><br><small class="note">${E(L("스탬프 보상: +35 XP, +3,000원, 인맥 +1","Stamp reward: +35 XP, +3,000 won, +1 Rep"))}</small></div>
      ${actBtn}
    </div>`;
  }).join("");

  const grandHtml=`<div class="cd-box" style="border-color:${p.grandReady?"#ffd166":"rgba(255,255,255,.16)"}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><b>🏆 ${E(L("오늘의 관악 황금 보물상자 ({#}/3 스탬프)","Daily Gwanak Grand Chest ({#}/3 stamps)",Math.min(3,p.doneN)))}</b><br>
      <small class="note">${E(L("+120 XP, +15,000원, 직업 특성 +1pt, 10분 올스탯 버프","Reward: +120 XP, +15,000 won, +1 Job Perk Pt, 10m Buff"))}</small></div>
      ${p.grandDone?`<span class="note">✅ ${E(L("개봉 완료","Claimed"))}</span>`:p.grandReady?`<button type="button" class="pri" id="cdGrand">🎁 ${E(L("황금 상자 열기!","Open Grand Chest!"))}</button>`:`<span class="note">🔒 ${Math.min(3,p.doneN)}/3</span>`}
    </div>
  </div>`;

  const seaHtml=`<div class="cd-box" style="border-color:${sea.col}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <div><b>${sea.i} ${E(L("오늘의 계절 훈풍: {s}","Seasonal Blessing: {s}",sea.n))}</b><br><small class="note">${E(sea.d)}</small></div>
      ${p.seasonDone?`<span class="note">✅ ${E(L("축복 적용됨","Active Today"))}</span>`:`<button type="button" class="pri" id="cdSea">✨ ${E(L("계절 축복 받기","Claim Blessing"))}</button>`}
    </div>
  </div>`;

  const html=`${seaHtml}${rowsHtml}${grandHtml}
    <p class="note">${E(L("누적 보드 완주 {#}일 / 셔틀 대시 최고 {#}점","Total Boards Cleared: {#}d / Shuttle Dash Best: {#} pts",st.boardDays||0,st.dashBest||0))}</p>`;

  G.cardOpen("📋 "+L("오늘의 관악 챌린지 & 셔틀 대시","Gwanak Daily Board & Shuttle Dash"),L("스탬프 {#}/4 | 4계절 훈풍","Stamps {#}/4 | Seasonal Aura",p.doneN),html);

  const cb=$("cbody");
  if(cb){
    cb.querySelectorAll("[data-cl]").forEach(b=>b.onclick=()=>{if(claimStamp(b.dataset.cl))openHub(backBld);});
    cb.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{
      const id=b.dataset.go;G.closeCard();
      if(id==="shift"&&window.JobDepth)JobDepth.startShift(null,()=>openHub(backBld));
      else if(id==="club"&&window.ClubSkills)ClubSkills.openGuide("mine",()=>openHub(backBld));
      else if(id==="wild"&&window.Wild)Wild.searchHere();
      else if(id==="play")startShuttleDash(backBld);
    });
    const gb=$("cdGrand");if(gb)gb.onclick=()=>{if(claimGrand())openHub(backBld);};
    const sb=$("cdSea");if(sb)sb.onclick=()=>{if(claimSeason())openHub(backBld);};
  }

  G.act("🚌 "+L("1교시 셔틀 테트리스 대시!","1st-Period Shuttle Dash!"),()=>startShuttleDash(backBld),true);
  if(window.JobDepth&&JobDepth.openHub)G.act("💼 "+L("직업 심화 허브","Job Depth Hub"),()=>JobDepth.openHub());
  if(window.CodexPlus&&CodexPlus.openHub)G.act("📚 "+L("통합 도감","Master Codex"),()=>CodexPlus.openHub());
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

/* ───────── 신규 아케이드: 1교시 셔틀 테트리스 대시 (22초 3레인) ───────── */
let dashIv=null,dashKeyOff=null;
function stopDash(){if(dashIv){clearInterval(dashIv);dashIv=null;}if(dashKeyOff){dashKeyOff();dashKeyOff=null;}}

function startShuttleDash(backBld){
  const G=K.G();if(!G)return;css();stopDash();
  const DUR=275; // 275 * 80ms = 22s
  let lane=1,tick=0,score=0,hp=3,riders=0,ducksSaved=0,combo=0,over=false,braking=0,hitFlash=0;
  let objs=[],pops=[];

  const html=`<p class="note">${E(L("정문에서 301동까지 1교시 셔틀 운행! 🙋 학생(+20)과 ☕ 보온병(+15)을 태우고 🚧/🛴을 피하세요. 🦆 오리 가족이 나오면 스페이스(🛑 양보)로 +45 매너 보너스!","Drive the 1st-period shuttle from Main Gate to Bldg 301! Pick up 🙋 students (+20) & ☕ tea (+15), dodge 🚧/🛴. Press Space (🛑 Yield) for 🦆 duck crossings for +45!"))}</p>
    <canvas id="cdShutCv" class="cd-cv" width="340" height="186"></canvas>
    <p class="note" id="cdShutMsg">${E(L("출발! 지각 위기 학생들을 모두 태워 301동으로!","All aboard! Rescue late students on the way to Bldg 301!"))}</p>
    <div class="cd-lanes" id="cdLanes">
      <button type="button" data-l="0">⬆️ ${E(L("1차선","Lane 1"))}</button>
      <button type="button" data-l="1">➡️ ${E(L("2차선","Lane 2"))}</button>
      <button type="button" data-l="2">⬇️ ${E(L("3차선","Lane 3"))}</button>
      <button type="button" class="pri" id="cdBrake">🛑 ${E(L("양보","Yield"))}</button>
    </div>`;

  G.cardOpen("🚌 "+L("1교시 셔틀 테트리스 대시","1st-Period Shuttle Dash"),L("정문 -> 자하연 -> 행정관 -> 301동","Main Gate -> Jahayeon -> Admin -> Bldg 301"),html);
  G.act("📋 "+L("오늘의 보드로","Back to Daily Board"),()=>{stopDash();openHub(backBld);});
  G.act(L("닫기","Close"),()=>{stopDash();backBld?G.renderBuildingCard(backBld):G.closeCard();});

  const laneY=l=>52+l*46;
  const setLane=l=>{if(over)return;lane=Math.max(0,Math.min(2,l));K.snd("click");draw();};
  const doBrake=()=>{
    if(over)return;
    braking=6;
    // 앞쪽 오리 가족이 있으면 즉시 양보 성공!
    let yielded=false;
    objs=objs.filter(o=>{
      if(o.k==="duck"&&o.x>50&&o.x<220){
        yielded=true;ducksSaved++;combo++;
        const pts=45+Math.min(15,(combo-1)*3);score+=pts;
        pops.push({t:`🦆+${pts}`,x:o.x,y:laneY(o.l)-14,col:"#7ef29d",ttl:14});
        return false;
      }
      return true;
    });
    const m=$("cdShutMsg");
    if(yielded){
      K.snd("levelup");
      if(m)m.textContent=L("🦆 자하연 오리 가족 안전 횡단! 매너 드라이버 보너스!","🦆 Jahayeon duck family crossed safely! Courtesy bonus!");
    }else K.snd("click");
    draw();
  };

  const lb=$("cdLanes");if(lb)lb.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>setLane(+b.dataset.l));
  const br=$("cdBrake");if(br)br.onclick=doBrake;
  const cvClick=$("cdShutCv");
  if(cvClick)cvClick.onclick=ev=>{
    if(over)return;
    const rc=cvClick.getBoundingClientRect();
    const ry=(ev.clientY-rc.top)/Math.max(1,rc.height);
    setLane(ry<0.4?0:ry<0.68?1:2);
  };
  dashKeyOff=K.keys(e=>{
    if(e.key==="ArrowUp"||e.key==="w"||e.key==="W"){setLane(lane-1);return true;}
    if(e.key==="ArrowDown"||e.key==="s"||e.key==="S"){setLane(lane+1);return true;}
    if(e.key===" "||e.code==="Space"){doBrake();return true;}
  });

  const draw=()=>{
    const cv=$("cdShutCv");if(!cv)return;
    const c=cv.getContext("2d"),W=cv.width,H=cv.height;
    const pct=Math.min(100,Math.round(tick/DUR*100));
    // 아스팔트 도로
    c.fillStyle="#242e3b";c.fillRect(0,0,W,H);
    c.strokeStyle="rgba(255,220,120,0.28)";c.setLineDash([12,10]);c.lineWidth=2;
    const off=(tick*10)%22;
    for(const yy of [75,121]){c.beginPath();c.moveTo(-off,yy);c.lineTo(W,yy);c.stroke();}
    c.setLineDash([]);
    // 상단 HUD
    c.fillStyle="rgba(0,0,0,0.52)";c.fillRect(0,0,W,26);
    c.fillStyle="#52c788";c.fillRect(0,24,W*(pct/100),2);
    c.fillStyle="#fff";c.font="bold 11.5px sans-serif";c.textAlign="left";
    c.fillText(`${"❤️".repeat(Math.max(0,hp))}  ${score}  🙋${riders}`,8,17);
    c.textAlign="right";
    const stop=pct<30?tr(L("정문","Gate")):pct<62?tr(L("자하연","Jahayeon")):pct<88?tr(L("행정관","Admin")):tr(L("301동","Bldg 301"));
    c.fillText(`${stop} ${pct}%`,W-8,17);
    // 셔틀 버스 (플레이어)
    const px=68,py=laneY(lane);
    if(braking>0){
      c.fillStyle="rgba(255,95,95,0.45)";c.fillRect(px-26,py-13,12,26);
    }
    c.font="26px sans-serif";c.textAlign="center";c.textBaseline="middle";
    c.fillText("🚌",px,py);
    // 오브젝트
    for(const o of objs){
      c.font="22px sans-serif";
      c.fillText(o.ic,o.x,laneY(o.l));
      if(o.k==="duck"){
        c.fillStyle="#ffd166";c.font="bold 10px sans-serif";
        c.fillText("STOP!",o.x,laneY(o.l)-16);
      }
    }
    // 점수 팝업
    for(const p of pops){
      c.fillStyle=p.col;c.font="bold 13px sans-serif";
      c.fillText(p.t,p.x,p.y);
    }
    if(hitFlash>0){
      c.fillStyle=`rgba(235,64,52,${(hitFlash*0.09).toFixed(2)})`;
      c.fillRect(0,0,W,H);
    }
  };

  const finish=(won)=>{
    stopDash();over=true;
    const finalScore=score+(won?50+hp*15:0);
    const st=S();st.dashPlays++;if(finalScore>st.dashBest)st.dashBest=finalScore;
    const first=st.dashDay!==K.day();let bonus="";
    if(first){
      st.dashDay=K.day();
      const r=K.grant("campusdaily","dash",{xp:won?42:20,money:won?4000:1500,rep:won?2:1,why:L("1교시 셔틀 대시","1st-Period Shuttle Dash")});
      bonus=K.gotTxt(r);
    }
    ST.save();
    K.score("shuttle_dash",finalScore,{better:"high",unit:L("점","pts")});
    if(won&&finalScore>=220)giveTitle(L("관악 셔틀 베스트 드라이버","Gwanak Shuttle Ace Driver"));
    K.snd(won?"levelup":"good");
    G.cardOpen(
      won?"🏆 "+L("301동 정시 도착! 1교시 전원 세이프!","Arrived at Bldg 301 On Time!"):L("🚌 셔틀 안전 정차 휴식","🚌 Shuttle Safety Breather"),
      L("최고 기록 {#}점","Best {#} pts",st.dashBest),
      `<figure style="margin:0 0 8px"><img src="art/gwanak-career-harmony.jpg" alt="" loading="lazy" style="width:100%;border-radius:8px;display:block"></figure>
      <p>${E(won?L("학생 {#}명 전원 지각 위기 탈출! 자하연 오리 가족 {#}번 양보! 최종 점수 {#}점!","Rescued {#} students from being late and yielded for {#} duck crossings! Score: {#} pts!",riders,ducksSaved,finalScore):L("잠시 비상등을 켜고 정차했다! 탑승 학생 {#}명, 오리 양보 {#}회, 점수 {#}점.","Pulled over safely! Picked up {#} students, {#} duck yields, score {#} pts.",riders,ducksSaved,finalScore))}</p>
      <p class="note">${bonus?E(bonus):E(L("오늘의 관악 챌린지 '놀이' 스탬프가 채워졌어요!","Today's Daily Board play stamp is now checked!"))}</p>`
    );
    G.act("🔁 "+L("한 번 더 운행","Drive Again"),()=>startShuttleDash(backBld),true);
    G.act("📋 "+L("오늘의 관악 보드","Gwanak Daily Board"),()=>openHub(backBld));
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  };

  draw();
  dashIv=setInterval(()=>{
    if(document.hidden)return;
    if(!$("cdShutCv")||over){stopDash();return;}
    tick++;
    if(braking>0)braking--;
    if(hitFlash>0)hitFlash--;
    pops=pops.filter(p=>{p.y-=2.4;p.ttl--;return p.ttl>0;});
    if(tick%11===0&&tick<DUR-14){
      const r=Math.random(),l=Math.floor(Math.random()*3);
      if(r<0.38)objs.push({x:352,l,k:"stu",ic:"🙋"});
      else if(r<0.54)objs.push({x:352,l,k:"tea",ic:"☕"});
      else if(r<0.68)objs.push({x:352,l,k:"duck",ic:"🦆"});
      else objs.push({x:352,l,k:"bad",ic:r<0.84?"🚧":"🛴"});
    }
    const spd=(braking>0?3.6:7.6)+tick*0.012;
    for(const o of objs)o.x-=spd;
    const next=[];
    for(const o of objs){
      if(Math.abs(o.x-68)<22&&o.l===lane){
        if(o.k==="stu"){
          riders++;combo++;const pts=20+Math.min(12,(combo-1)*2);score+=pts;
          pops.push({t:`+${pts}`,x:78,y:laneY(lane)-12,col:"#ffd166",ttl:11});K.snd("coin");
        }else if(o.k==="tea"){
          score+=15;pops.push({t:"+15",x:78,y:laneY(lane)-12,col:"#74c0fc",ttl:10});K.snd("good");
        }else if(o.k==="duck"){
          combo=0;pops.push({t:"🦆!",x:78,y:laneY(lane)-12,col:"#ffd166",ttl:12});K.snd("click");
          const m=$("cdShutMsg");if(m)m.textContent=L("급브레이크! 오리 가족이 나올 땐 미리 🛑 양보(스페이스)를 눌러 주세요!","Hard brake! Press 🛑 Yield (Space) ahead of duck crossings!");
        }else{
          hp--;combo=0;hitFlash=4;pops.push({t:"-1❤️",x:78,y:laneY(lane)-12,col:"#ff6b6b",ttl:11});K.snd("error");
          if(hp<=0){draw();finish(false);return;}
        }
        continue;
      }
      if(o.x>-24)next.push(o);
    }
    objs=next;
    draw();
    if(tick>=DUR)finish(true);
  },80);
}
API.startShuttleDash=startShuttleDash;

/* ───────── 부팅 & 학생회관 앞 3D 데일리 표지판 ───────── */
K.ready(G=>{
  try{
    const su=G.SU||(G.BYDONG&&G.BYDONG.get("63"));
    if(su&&su.c){
      const sp=T(()=>G.freeSpot(su.c[0]-20,su.c[1]-14,su.c[0],su.c[1]),[su.c[0]-20,su.c[1]-14]);
      API.signPos={x:sp[0],z:sp[1]};
      K.sign(sp[0],sp[1],[L("오늘의 관악","Gwanak Daily"),L("셔틀 대시 & 보드","Shuttle & Board")],{bg:"#1e3a5f",fg:"#ffe082"});
      K.spot(()=>{
        if(G.P.inside||G.P.riding)return false;
        return Math.hypot(G.P.x-sp[0],G.P.z-sp[1])<5.5;
      },()=>openHub(null),()=>L("📋 오늘의 관악 챌린지 & 셔틀 대시","📋 Gwanak Daily Board & Shuttle Dash"));
    }
  }catch(_){}

  K.entry("campusdaily",{
    icon:"📋",
    label:L("오늘의 관악 & 셔틀 대시","Gwanak Daily & Shuttle"),
    sub:L("일일 4종 스탬프 보물상자, 4계절 축복, 1교시 셔틀 테트리스 대시","4 daily stamps, seasonal blessing & Shuttle Tetris Dash"),
    fn:()=>openHub(null),
    badge:()=>{const p=getProgress();return p.claimable?`🎁${p.claimable}`:`${p.doneN}/4`;}
  });

  API.ready=true;
  console.log("[CAMPUSDAILY] ready");
});
})();
