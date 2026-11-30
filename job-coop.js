/* 관악 직업 간 상생 의뢰판 & 1분 나침반 (job-coop.js, window.JobCoop). idle-mods.js가 게임이 뜬 뒤 쉬는 틈에 읽는다.
   HANDOFF 8장 남은 일("직업 시스템 후속: 신분끼리 실제 상호작용 — 교수가 낸 과제가 학생 퀘스트로, 라이더가 배달 등")과
   "지금 뭐 하지? 막막할 때 바로 다음 할 일을 짚어 주는 가이드"를 한 모듈로 묶었다.
   1) 🤝 상생 의뢰판 (직업 간 품앗이):
      - 현재 신분으로 작은 품앗이를 하나 올리면('발행', 하루 3건), 지갑의 다른 신분으로 갈아 끼웠을 때(또는 그날 캠퍼스 동료가) 받아 완수할 수 있다.
      - 함께하기(멀티) 중이고 '💬 근처 채팅 알림'이 켜져 있으면 의뢰 발행/완수 소식을 근처 채널에도 한 줄 공유한다.
      - 완수하면 발행한 신분(해당 신분 숙련 경험치 +60)과 수행한 신분(관악페이 +6,000원, 경험치 +45, 인맥 +1, 상생 인장 +1) 모두 보상을 받는다.
      - 모은 '🤝 상생 인장'이 3/10/25개가 되면 칭호와 모든 신분 경험치 보너스(최대 +6%)가 열린다.
   2) 🧭 지금 뭐 하지? (1분 나침반):
      - 현재 신분의 (1) 직업 이야기 현재 걸음, (2) 직업 단계 시험 과제, (3) 아직 안 한 오늘의 본업 일과/할 일, (4) 상생 의뢰판의 수행 가능 의뢰,
        (5) 가장 가까운 안 해 본 미니게임 중 지금 바로 할 수 있는 1순위를 콕 집어 보여 주고, 누르면 길 안내(QuestNav)와 자동 이동(G)을 바로 켠다.
   저장: localStorage "gwanak-jobcoop-v1" + RPGSave.register("jobcoop"). 비하 없는 웃음(CLAUDE.md) 기준 준수. 테스트: tests/jobcooptest.js */
(function(){
"use strict";
if(window.JobCoop)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const pk=a=>a[Math.floor(Math.random()*a.length)];
const $=id=>document.getElementById(id);
const KEY="gwanak-jobcoop-v1";
let G=null,A=null,R=null,X=null,ready=false;
const fresh=()=>({v:1,seals:0,posted:0,done:0,day:-1,dayPost:0,board:[],active:null,log:[]});
let S=Object.assign(fresh(),(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
if(!Array.isArray(S.board))S.board=[];if(!Array.isArray(S.log))S.log=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const day=()=>T(()=>G.dayIdx(),0),H=()=>T(()=>G.hourOf(),12),role=()=>R&&R.started?R.role:null;
const roleName=r=>T(()=>A.ROLES[r].name,r),roleIcon=r=>T(()=>A.ROLES[r].icon,"🪪");

/* ───────── 직업별 품앗이 템플릿 (누가 올리고 → 누가 어디서 푸는가) ───────── */
const COOP=[
  {id:"prof_quiz",from:["prof"],to:["student","exchange","gosi","rotc","tutor"],at:"lib",
   t:L("교수님의 참고 문헌 확인 과제","Professor's reference check assignment"),
   ask:L("이번 주 강의 자료에 인용할 도서 청구기호를 중앙도서관에서 확인해 주세요.","Please check the call number for this week's lecture reading at the Central Library."),
   act:L("📚 참고 문헌 청구기호 확인하기 (20분)","📚 Check reference call number (20 min)"),
   res:L("서가에서 판본과 쪽수를 정확히 찾아 교수님 메일로 보냈다.","Found the exact edition and page in the stacks and emailed the professor.")},
  {id:"grad_form",from:["grad","prof"],to:["staff","lostfound","librarian"],at:"admin",
   t:L("연구실 시약 구매 결재 서류 접수","Lab reagent purchase paperwork"),
   ask:L("실험이 급해서 자리를 못 비워요. 행정관 창구에서 연구비 서류 접수 확인을 부탁드려요.","Can't leave the experiment! Please confirm receipt of our grant paperwork at the Admin Building."),
   act:L("📎 연구비 서류 결재 도장 찍기 (20분)","📎 Stamp grant paperwork approval (20 min)"),
   res:L("빠진 첨부 서류까지 챙겨 한 번에 결재를 올렸다. 연구실에 완료 알림이 갔다.","Checked the attachments and filed the approval in one go. The lab got the confirmation.")},
  {id:"stu_snack",from:["student","gosi","grad","clicker","creator"],to:["rider","driver","runner"],at:"dorm",
   t:L("야간 스터디 간식 관악사 배달","Late-night study snack delivery to Dorms"),
   ask:L("스터디원들이 배고파해요. 관악사 앞으로 따뜻한 간식 꾸러미를 전해 주세요.","Our study group is starving. Please bring a warm snack pack to the Gwanaksa Dorms."),
   act:L("🛵 스터디 간식 꾸러미 전달하기 (15분)","🛵 Deliver study snack pack (15 min)"),
   res:L("식이 전에 관악사 입구에서 전달 완료! 스터디원들이 감격했다.","Delivered warm at the dorm entrance! The study group cheered.")},
  {id:"cook_menu",from:["cook","menuchef"],to:["student","exchange","clubpres","reporter","cheer"],at:"su",
   t:L("내일 학식 신메뉴 시식단 모집","Tasters wanted for tomorrow's new cafeteria menu"),
   ask:L("새로 만든 특식 간이 맞는지 학생회관 식당에서 솔직한 시식 평을 남겨 주세요.","Please taste our new special at the Student Center cafeteria and leave honest feedback."),
   act:L("🍱 신메뉴 시식하고 별점 남기기 (20분)","🍱 Taste new menu and leave a review (20 min)"),
   res:L("\"국물이 진하고 밥이랑 잘 어울려요!\" 시식 노트에 별 다섯 개를 남겼다.","\"Rich broth, goes great with rice!\" Left five stars in the tasting notebook.")},
  {id:"hike_trail",from:["hiker","yaksuman","monk"],to:["guard","rotc","gardener","resident"],at:"yaksu",
   t:L("약수정 등산로 나뭇가지 정리 품앗이","Trail branch clearing at Yaksujeong"),
   ask:L("바람에 떨어진 잔가지가 약수정 쉼터 길목을 막고 있어요. 함께 치워 주실 분!","Fallen branches are blocking the path near Yaksujeong Shelter. Looking for a hand to clear them!"),
   act:L("🧹 약수정 길목 잔가지 정리하기 (20분)","🧹 Clear fallen branches at Yaksujeong (20 min)"),
   res:L("길목이 환해졌다. 오르내리는 등산객들이 고개를 숙여 인사한다.","The trail is clear again. Hikers passing by bow in thanks.")},
  {id:"cat_bowl",from:["cat","duck","squirrel","butler","catphoto"],to:["butler","student","resident","gardener","pastor"],at:"jaha",
   t:L("자하연 돌담 옆 깨끗한 물그릇 채우기","Fresh water bowl by Jahayeon stone wall"),
   ask:L("산책길에 목마른 동물 친구들을 위해 자하연 급식소 물그릇을 맑은 물로 갈아 주세요.","Please refill the Jahayeon water bowl with fresh water for thirsty campus animals."),
   act:L("🥣 자하연 물그릇 맑은 물로 갈기 (15분)","🥣 Refill Jahayeon water bowl (15 min)"),
   res:L("시원한 물을 채워 두자 수풀 너머에서 작은 발소리가 들린다.","Filled the bowl with cool water; tiny footsteps rustle in the bushes.")},
  {id:"tour_photo",from:["visitor","tourguide","alum","exchange"],to:["catphoto","creator","reporter","busker","stargazer"],at:"gate",
   t:L("정문 '샤' 아래 기념 촬영과 한 줄 인터뷰","Commemorative photo & mini-interview at the Main Gate"),
   ask:L("관악에 온 기념으로 정문 앞에서 구도 좋은 사진 한 장과 오늘의 한마디를 남겨 주세요.","Please take a well-framed photo and a short quote at the Main Gate to remember today."),
   act:L("📸 정문 기념 촬영해 주기 (15분)","📸 Take commemorative photo at Main Gate (15 min)"),
   res:L("햇살 각도를 맞춰 세 장을 찍어 주었다. 오래 남을 한 장이 나왔다.","Matched the sunlight angle and took three shots. One for the album!")},
  {id:"club_stage",from:["clubpres","busker","cheer","pastor"],to:["staff","student","tutor","lostfound","alum"],at:"budle",
   t:L("버들골 작은 무대 의자와 안내판 놓기","Set up chairs & signs at Budeulgol stage"),
   ask:L("버들골 잔디 모임 전에 접이식 의자 열 개와 길 안내 표지판을 같이 세워 주세요.","Help set up ten folding chairs and direction signs before the Budeulgol lawn gathering."),
   act:L("🎪 버들골 모임 자리 정돈하기 (20분)","🎪 Set up Budeulgol gathering spot (20 min)"),
   res:L("의자를 반듯하게 맞추고 안내판을 세웠다. 모임 준비 끝!","Lined up the chairs and planted the sign. Ready for the gathering!")}];

const placeOf=at=>{const PX=window.Peak&&Peak._ext;if(!PX||!G)return null;return T(()=>PX.tgP[at](),null);};
const placeLabel=at=>{const tg=placeOf(at);return tg?tr(tg.label||tg.name||""):"";};
const atPlace=at=>{const PX=window.Peak&&Peak._ext,tg=placeOf(at);return !!(PX&&tg&&T(()=>PX.atTg(tg),false));};

function ensureBoard(){const d=day();if(S.day!==d){S.day=d;S.dayPost=0;
    // 날마다 기본 상생 의뢰 3건을 다른 신분 이름으로 채워 둔다(내가 올린 것은 유지)
    const mine=S.board.filter(x=>x.mine&&!x.done).slice(0,3);
    const pool=COOP.slice().sort(()=>Math.random()-0.5).slice(0,3).map((c,k)=>({
      uid:"npc:"+d+":"+c.id,id:c.id,fromRole:c.from[k%c.from.length],mine:false,done:false}));
    S.board=[...mine,...pool];save();}}

function defOf(id){return COOP.find(c=>c.id===id)||COOP[0];}
function canDo(it,r){r=r||role();if(!r||!it||it.done)return false;const c=defOf(it.id);
  // 내가 방금 같은 신분으로 올린 건 다른 신분으로 갈아타야 수행 가능(상생 취지)
  if(it.mine&&it.fromRole===r)return false;
  return c.to.includes(r)||!c.from.includes(r);}

/* ───────── 1) 의뢰 발행, 수락, 완수 ───────── */
function postMyRole(){ensureBoard();const r=role();if(!r)return false;
  if(S.dayPost>=3){G.toast(L("상생 의뢰 발행은 하루 세 번까지예요","You can post up to 3 co-op requests a day"));return false;}
  const c=COOP.find(x=>x.from.includes(r))||pk(COOP);
  const uid="my:"+day()+":"+(++S.posted)+":"+r;
  S.dayPost++;S.board.unshift({uid,id:c.id,fromRole:r,mine:true,done:false});
  if(window.JobQuests&&JobQuests.jxAdd)T(()=>JobQuests.jxAdd(r,20));
  const rw=window.Balance&&Balance.grant?T(()=>Balance.grant("social","coop:post:"+uid,{xp:15,rep:1,why:L("상생 의뢰 발행","Post co-op request")}),{}):{xp:15};
  if(!window.Balance){T(()=>A.xp(15,L("상생 의뢰 발행","Post co-op request")));G.P.rep+=1;}
  if(T(()=>window.__net&&__net.say&&window.JobActs&&JobActs.S.chat,false)){
    T(()=>__net.say(`🤝 [${roleName(r)}] ${tr(c.t)} — ${placeLabel(c.at)}`, "near"));}
  save();G.toast(`🤝 ${L("상생 의뢰를 올렸어요! 다른 신분으로 갈아타거나 동료가 해결할 수 있어요","Posted a co-op request! Switch identities or let a peer complete it")} (+${rw.xp||15} XP)`);
  return uid;}

function accept(uid){ensureBoard();const it=S.board.find(x=>x.uid===uid);if(!it||it.done)return false;
  if(!canDo(it)){G.toast(L("다른 신분증으로 갈아 끼우면 이 의뢰를 수행할 수 있어요","Switch to another identity in your wallet to take this request"));return false;}
  S.active=uid;save();const c=defOf(it.id);
  G.toast(`🤝 ${L("상생 의뢰 수락","Accepted co-op request")}: ${tr(c.t)} (${placeLabel(c.at)})`);
  if(window.QuestNav&&QuestNav.track)setTimeout(()=>T(()=>QuestNav.track("coop:"+uid)),60);
  return true;}

function fulfill(uid){ensureBoard();const it=S.board.find(x=>x.uid===(uid||S.active));if(!it||it.done)return false;
  const r=role(),c=defOf(it.id);if(!canDo(it,r))return false;
  it.done=true;if(S.active===it.uid)S.active=null;S.done++;S.seals++;
  G.skipMinutes(20);
  const rw=window.Balance&&Balance.grant?T(()=>Balance.grant("quest","coop:done:"+it.uid,{xp:45,money:6000,rep:1,why:L("상생 의뢰 완수","Co-op request complete")}),{}):{xp:45,money:6000};
  if(!window.Balance){T(()=>A.xp(45,L("상생 의뢰 완수","Co-op request complete")));G.P.pay+=6000;G.P.rep+=1;}
  if(window.JobQuests&&JobQuests.jxAdd){T(()=>JobQuests.jxAdd(r,45));if(it.fromRole)T(()=>JobQuests.jxAdd(it.fromRole,60));}
  const line=`${roleIcon(it.fromRole)} ${roleName(it.fromRole)} → ${roleIcon(r)} ${roleName(r)}: ${tr(c.t)}`;
  S.log.unshift(line);if(S.log.length>8)S.log.pop();
  if(S.seals===3)T(()=>X._story.giveTitle(L("품앗이 동료","Co-op Peer")));
  if(S.seals===10)T(()=>X._story.giveTitle(L("관악 상생의 다리","Bridge of Gwanak")));
  if(S.seals===25)T(()=>X._story.giveTitle(L("모두의 관악인","Everyone's Gwanakian")));
  save();T(()=>window.__audio&&__audio.play("badge"));
  G.cardOpen("🤝 "+L("상생 의뢰 완수!","Co-op Request Complete!"),line,
    `<p>${E(tr(c.res))}</p><p class="note">🤝 ${E(L("상생 인장","Co-op Seals"))} <b>${S.seals}</b> (+1), ${E(L("경험치","XP"))} +${rw.xp||45}, +${(rw.money||6000).toLocaleString()}${E(L("원"," won"))}, ${E(L("인맥","Connections"))} +1`+
    `${it.fromRole?`<br>🌱 ${E(roleName(it.fromRole))} & ${E(roleName(r))} ${E(L("직업 숙련도 함께 상승!","job mastery rose for both!"))}`:""}</p>`);
  G.act(L("상생 의뢰판","Co-op Board"),openBoard,true);G.act(L("확인","OK"),G.closeCard);
  return true;}

/* ───────── 2) 🧭 지금 뭐 하지? (1분 나침반: 현재 신분에 맞는 1순위 추천 + 바로 안내) ───────── */
function suggestions(){const r=role();if(!r||!G)return [];const out=[];const P=G.P;
  // 1) 진행 중인 상생 의뢰
  ensureBoard();
  if(S.active){const it=S.board.find(x=>x.uid===S.active&&!x.done);if(it){const c=defOf(it.id),tg=placeOf(c.at);
    out.push({k:"coop",title:"🤝 "+tr(c.t),sub:`${placeLabel(c.at)} (${roleName(it.fromRole)} 부탁)`,navId:"coop:"+it.uid,tg,here:atPlace(c.at),runHere:()=>fulfill(it.uid)});}}
  // 2) 역할 이야기(RPGX._story) 현재 걸음
  const ST=T(()=>X._story,null);if(ST&&ST.S&&ST.S.story&&ST.S.story.role===r){const st=ST.STORIES[r],sp=ST.curStep();
    if(st&&sp){const tg=!sp.talk?ST.target(sp):null;
      out.push({k:"rstory",title:`📖 ${tr(st.name)} ${ST.S.step+1}/${st.steps.length}: ${tr(sp.title)}`,sub:L("역할 이야기 다음 걸음","Next step of your role story"),tg});}}
  // 3) 직업 이야기(JobQuests) 현재 걸음
  const JQ=window.JobQuests;if(JQ&&JQ.D&&JQ.D.jobs){const st=JQ.cur(r),j=JQ.D.jobs[r];
    if(st&&j){const stg=T(()=>JobsExt.stageOf(r),0),ok=stg>=(st.st||0);
      if(ok&&st.k!=="cnt"){const tg0=JQ.place(st.at),tg=window.Peak&&Peak._ext&&Peak._ext.pickTg?Peak._ext.pickTg(tg0):tg0;
        out.push({k:"story",title:`📒 ${tr(j.n)}: ${tr(st.d)}`,sub:L("직업 이야기 다음 걸음","Next step of your job story"),navId:"jq:"+r+":"+(JQ.Z.r[r]?JQ.Z.r[r].i:0),tg});}
      else if(ok&&st.k==="cnt"){out.push({k:"story_cnt",title:`📒 ${tr(j.n)}: ${tr(st.d)}`,sub:L("직업 수첩에서 진행도 확인","Check progress in the Job Notebook"),fn:()=>JQ.open()});}}}
  // 4) 직업 단계 시험(JobsExt) 또는 시험 시작 가능
  const JX=window.JobsExt;if(JX){const trl=JX.Z.trial[r],s=JX.tStep();
    if(trl&&s){const tg0=s.k!=="cnt"&&window.Peak&&Peak._ext?T(()=>Peak._ext.tgP[s.at](),null):null;
      const tg=window.Peak&&Peak._ext&&Peak._ext.pickTg?Peak._ext.pickTg(tg0):tg0;
      out.push({k:"trial",title:`🪜 ${JX.name(r,trl.st)}: ${s.d}`,sub:L("진행 중인 단계 시험 과제","Active stage trial task"),navId:"jx:"+r+":"+trl.st+":"+trl.i,tg,fn:()=>JX.card()});}
    else{const curSt=JX.stageOf(r);if(curSt<4&&JX.can(curSt+1)){
      out.push({k:"trial_ready",title:`🪜 ${JX.name(r,curSt+1)} ${L("승급 시험 시작 가능!","Stage trial ready to start!")}`,sub:L("조건을 모두 채웠어요. 시험을 시작하세요","All conditions met! Start your trial"),fn:()=>{JX.start(curSt+1);JX.card();}});}}}
  // 5) 오늘의 직업 일과(아직 안 한 것)
  if(JX&&JX.JOB[r]&&JX.JOB[r].day){const rows=T(()=>JX.JOB[r].day(),[])||[];const todo=rows.find(x=>x[1]===false);
    if(todo){const spotAct=JX.JOB[r].act&&!P.inside?T(()=>JX.JOB[r].act(),null):null;
      out.push({k:"routine",title:`📿 ${todo[0]}`,sub:L("오늘의 직업 일과","Today's job routine"),fn:spotAct?spotAct[1]:()=>JX.day()});}}
  // 6) 진행 중인 캠퍼스 전설(Legends)
  const LG=window.Legends;if(LG&&LG.loaded&&LG.L&&LG.S){const actL=(LG.L.legends||[]).find(l=>LG.S.step[l.id]!=null&&!LG.S.done[l.id]);
    if(actL){const idx=LG.S.step[actL.id],sp=actL.steps[idx],pl=sp&&T(()=>LG.place(sp.at),null);
      if(sp)out.push({k:"legend",title:`${actL.emoji||"🌙"} ${tr(actL.name)}: ${tr(sp.title)}`,sub:L("진행 중인 캠퍼스 전설","Active campus legend"),tg:pl&&(pl.b||{c:pl.c,point:true,r:pl.r||24}),fn:()=>LG.open()});}}
  // 7) 상생 의뢰판에서 지금 신분으로 바로 할 수 있는 의뢰
  const availCoop=S.board.find(x=>!x.done&&canDo(x,r));
  if(availCoop&&!S.active){const c=defOf(availCoop.id);
    out.push({k:"coop_avail",title:`🤝 ${tr(c.t)}`,sub:`${roleIcon(availCoop.fromRole)} ${roleName(availCoop.fromRole)}의 품앗이 (${placeLabel(c.at)})`,fn:()=>{accept(availCoop.uid);}});}
  // 6) 아직 안 해 본 미니게임 추천
  const MG=window.MiniGames;if(MG&&MG.REG&&MG.REG.length){
    const unplayed=MG.REG.find(o=>!T(()=>o.best(),false));const pick=unplayed||pk(MG.REG);
    if(pick)out.push({k:"mg",title:`🎮 ${pick.icon} ${tr(pick.name)}`,sub:`${tr(pick.where)}${unplayed?" — "+L("아직 안 해 본 놀이!","New minigame to try!"):""}`,fn:()=>MG.hub()});}
  return out;}

function compass(){if(!G||!R||!R.started)return;const list=suggestions();const ro=A.roleOf();
  const rows=list.map((it,i)=>`<div class="doc" style="margin:5px 0;padding:7px 9px;border:1px solid ${i===0?"var(--amber)":"var(--line)"};border-radius:10px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
      <div><b>${i===0?"⭐ ":""}${E(it.title)}</b><br><small class="note">${E(it.sub)}</small></div>
      <button type="button" class="${i===0?"pri":""}" data-cp="${i}">${E(it.here?L("바로 수행","Do here"):it.navId||it.tg?L("🧭 안내","🧭 Guide"):L("열기","Open"))}</button>
    </div></div>`).join("");
  G.cardOpen(L("🧭 지금 뭐 하지? (1분 나침반)","🧭 What Now? (1-Min Compass)"),`${ro.icon} ${ro.name} Lv ${R.lv}, 🤝 ${L("상생 인장","Co-op Seals")} ${S.seals}`,
    `<p class="note">${E(L("지금 내 신분과 위치에서 바로 할 수 있는 가장 재밌는 일들이에요. 1순위를 누르면 바로 길 안내와 자동 이동을 켜 줍니다.","Here are the best things to do right now for your identity and location. Pick #1 to start guidance and auto-walk immediately."))}</p>${rows||`<p>${E(L("오늘 할 일을 거의 다 마쳤어요! 자유롭게 캠퍼스를 산책해 보세요.","You've finished almost everything for today! Enjoy a free walk around campus."))}</p>`}`);
  const goItem=it=>{if(!it)return;if(it.here&&it.runHere){G.closeCard();it.runHere();return;}
    if(it.fn&&!it.navId&&!it.tg){G.closeCard();it.fn();return;}
    const Q=window.QuestNav;G.closeCard();
    if(Q){if(it.navId)T(()=>Q.track(it.navId));else if(it.tg){const c=it.tg.c||(it.tg.door&&G.NODES[it.tg.door]);if(c)T(()=>Q.trackPoint(c[0],c[1],it.title,{inside:it.tg.point?undefined:it.tg}));}
      setTimeout(()=>T(()=>Q.autoTo()),80);}};
  document.querySelectorAll("#cbody [data-cp]").forEach(b=>b.onclick=()=>goItem(list[+b.dataset.cp]));
  if(list[0])G.act("⭐ "+L("1순위 바로 출발!","Go to #1 now!"),()=>goItem(list[0]),true);
  G.act("🤝 "+L("상생 의뢰판","Co-op Board"),openBoard);
  if(window.SkillsFun)G.act("⚡ "+L("고유기 & 공명","Skills & Resonance"),()=>SkillsFun.openCard(compass));
  if(window.JobQuests)G.act("📒 "+L("직업 수첩","Job Notebook"),()=>JobQuests.open());
  G.act(L("닫기","Close"),G.closeCard);}

/* ───────── 상생 의뢰판 카드 ───────── */
function openBoard(){if(!G||!R||!R.started)return;ensureBoard();const r=role(),ro=A.roleOf();
  const bonus=Math.min(6,Math.floor(S.seals/2));
  const cards=S.board.map(it=>{const c=defOf(it.id),ok=canDo(it,r),act=S.active===it.uid,here=ok&&atPlace(c.at);
    return `<div class="doc" style="margin:5px 0;padding:7px 9px;border:1px solid ${act?"var(--amber)":"var(--line)"};border-radius:10px;opacity:${it.done?0.55:1}">
      <div><b>${roleIcon(it.fromRole)} ${E(roleName(it.fromRole))}</b>${it.mine?` <small class="note">(${E(L("내가 올림","Posted by me"))})</small>`:""} — <b>${E(tr(c.t))}</b></div>
      <small>${E(tr(c.ask))}</small><br>
      <small class="note">📍 ${E(placeLabel(c.at))} | ${E(L("수행 추천","Recommended"))}: ${c.to.slice(0,4).map(roleName).map(E).join(", ")}</small>
      <div style="margin-top:4px">${it.done?`<small>✅ ${E(L("완수됨","Completed"))}</small>`:here?`<button type="button" class="pri" data-do="${E(it.uid)}">✨ ${E(tr(c.act))}</button>`:ok?`<button type="button" class="${act?"":"pri"}" data-acc="${E(it.uid)}">${act?"🧭 "+E(L("길 안내로 이동","Guide me")):"🤝 "+E(L("수락하고 안내","Accept & Guide"))}</button>`:`<small class="note">🪪 ${E(L("지갑에서 다른 신분으로 갈아 끼우면 수행 가능","Switch identity in wallet to take this"))}</small>`}</div>
    </div>`;}).join("");
  const hist=S.log.length?`<h4 style="margin:8px 0 2px">${E(L("최근 상생 기록","Recent Co-op Log"))}</h4><ul class="note" style="margin:0;padding-left:18px">${S.log.slice(0,4).map(l=>`<li>${E(l)}</li>`).join("")}</ul>`:"";
  G.cardOpen(L("🤝 직업 상생 의뢰판","🤝 Job Co-op Board"),`🤝 ${L("상생 인장","Co-op Seals")} ${S.seals} (${L("모든 신분 경험치","All-role XP")} +${bonus}%), ${L("오늘 발행","Posted today")} ${S.dayPost}/3`,
    `<p class="note">${E(L("지금 신분으로 필요한 품앗이를 올려 두고 지갑의 다른 신분으로 갈아 끼워 직접 해결하거나, 캠퍼스 동료들의 의뢰를 해결해 보세요. 두 신분 모두 직업 숙련이 오릅니다!","Post a request from your current identity and switch to another identity in your wallet to fulfill it, or help campus peers. Both identities gain job mastery!"))}</p>${cards}${hist}`);
  document.querySelectorAll("#cbody [data-acc]").forEach(b=>b.onclick=()=>{const u=b.dataset.acc;accept(u);G.closeCard();T(()=>QuestNav.autoTo());});
  document.querySelectorAll("#cbody [data-do]").forEach(b=>b.onclick=()=>fulfill(b.dataset.do));
  if(S.dayPost<3)G.act(`📮 ${ro.icon} ${ro.name} ${L("품앗이 의뢰 올리기","Post Co-op Request")} (${3-S.dayPost})`,()=>{postMyRole();openBoard();},true);
  if(window.SkillsFun)G.act("⚡ "+L("고유기 & 공명","Skills & Resonance"),()=>SkillsFun.openCard(openBoard));
  G.act("🪪 "+L("신분증 지갑","ID Wallet"),()=>T(()=>RPGJobs.wallet()));
  G.act("🧭 "+L("지금 뭐 하지?","What Now?"),compass);
  G.act(L("닫기","Close"),G.closeCard,true);}

/* ───────── 현장 상호작용(건물 카드 & 바깥 E) + QuestNav ───────── */
function activeItem(){ensureBoard();if(!S.active)return null;const it=S.board.find(x=>x.uid===S.active&&!x.done);return it&&canDo(it)?it:null;}
function collect(){return JSON.parse(JSON.stringify(S));}
function apply(o){if(o&&o.v===1){S=Object.assign(fresh(),o);if(!Array.isArray(S.board))S.board=[];if(!Array.isArray(S.log))S.log=[];save();}}

function boot(){X=window.RPGX;G=window.__g;R=window.__rpg;A=window.RPG&&window.RPG._;
  if(!X||!G||!R||!A||!G.P||!window.Peak||!window.Peak._ext){setTimeout(boot,350);return;}
  ensureBoard();
  try{window.RPGSave&&RPGSave.register("jobcoop",{collect,apply});}catch(_){}
  const bx=X.xpMul;X.xpMul=(...a)=>((bx?bx(...a):1)||1)*(1+0.01*Math.min(6,Math.floor((S.seals||0)/2)));
  const bb=X.bcard,bi=X.interact,bh=X.hint;
  X.bcard=(b,...a)=>{const res=bb?bb(b,...a):undefined;try{if(R.started&&b){
      if(b===G.SU||b===G.ADMIN)G.act("🤝 "+L("직업 상생 의뢰판","Job Co-op Board"),openBoard);
      for(const it of S.board){if(it.done||!canDo(it))continue;const c=defOf(it.id),tg=placeOf(c.at);
        if(tg&&(tg.pred?tg.pred(b):tg===b)){G.act("🤝 "+tr(c.act),()=>fulfill(it.uid),true);break;}}}}catch(_){}return res;};
  X.interact=(...a)=>{try{if(R.started&&!G.P.inside&&!G.P.riding&&$("card").hidden){
      const it=activeItem()||S.board.find(x=>!x.done&&canDo(x)&&atPlace(defOf(x.id).at));
      if(it&&atPlace(defOf(it.id).at)){fulfill(it.uid);return true;}}}catch(_){}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{try{if(R.started&&!G.P.inside&&!G.P.riding&&!h){
      const it=activeItem()||S.board.find(x=>!x.done&&canDo(x)&&atPlace(defOf(x.id).at));
      if(it&&atPlace(defOf(it.id).at))return `<kbd>E</kbd> 🤝 ${E(tr(defOf(it.id).act))}`;}}catch(_){}return bh?bh(h,...a):undefined;};
  try{window.QuestNav&&QuestNav.register(()=>{const it=activeItem();if(!it)return [];const c=defOf(it.id),tg0=placeOf(c.at),tg=window.Peak._ext.pickTg?window.Peak._ext.pickTg(tg0):tg0;
    if(!tg)return [];const o={id:"coop:"+it.uid,title:"🤝 "+tr(c.t),sub:tr(c.act),kind:"side",reward:55};
    if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||24;}else{o.b=tg;o.inside=true;}return [o];},L("상생 의뢰","Co-op request"));}catch(_){}
  try{window.HUD&&HUD.register("compass",{icon:"🧭",name:L("지금 뭐 하지?","What now?"),fn:compass,title:L("1분 나침반: 지금 바로 할 일 추천과 길 안내","1-Min Compass: instant next-step guide"),top:true});
    window.HUD&&HUD.register("jobcoop",{icon:"🤝",name:L("상생 의뢰판","Co-op Board"),fn:openBoard,title:L("직업 간 품앗이 의뢰판","Cross-role co-op request board"),top:true});}catch(_){}
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+(R.started?`<p><button type="button" class="jc-comp">🧭 ${E(L("지금 뭐 하지?","What now?"))}</button> <button type="button" class="jc-open">🤝 ${E(L("상생 의뢰판","Co-op Board"))} (${S.seals})</button></p>`:"");
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest;if(!t)return;if(e.target.closest(".jc-comp")){e.preventDefault();compass();}else if(e.target.closest(".jc-open")){e.preventDefault();openBoard();}});
  try{X._more&&X._more.TITLES&&X._more.TITLES.push(["jc_3",L("품앗이 동료","Co-op Peer"),()=>S.seals>=3,L("상생 의뢰 3건 완수","Complete 3 co-op requests")],["jc_10",L("관악 상생의 다리","Bridge of Gwanak"),()=>S.seals>=10,L("상생 의뢰 10건 완수","Complete 10 co-op requests")],["jc_25",L("모두의 관악인","Everyone's Gwanakian"),()=>S.seals>=25,L("상생 의뢰 25건 완수","Complete 25 co-op requests")]);}catch(_){}
  ready=true;console.log("[JobCoop] ready");}
window.JobCoop={get S(){return S;},COOP,open:openBoard,openBoard,compass,suggestions,postMyRole,accept,fulfill,canDo,ensureBoard,collect,apply,get ready(){return ready;}};
boot();
})();
