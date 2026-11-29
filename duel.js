/* 도전장, 비동기 대결 (duel.js) — window.Duel
   마리오카트의 타임어택 고스트, 리얼 레이싱 3의 '친구 기록과 겨루기'처럼, 동시에 접속하지 않아도 겨루는 대결. 서버 없이 동작한다.
   - 도전장 코드: 내 기록을 짧은 글자(GWD1.…)로 만들어 메신저로 보낸다. 받은 사람은 붙여 넣고 같은 조건으로 겨룬다.
       🧠 관악 상식 퀴즈: 같은 씨앗(seed)이라 같은 문제, 같은 보기 순서. 맞힌 수, 같으면 시간.
       🏁 레이싱: 내 최고 기록 고스트(vehicles.js)를 코드에 담는다. 받은 사람의 레이스에 그 고스트가 달린다(Vehicles.setGhost).
   - 라이벌 선배 셋: 혼자 해도 늘 겨룰 상대(코드 없이 바로). 이기면 다음 단계가 세진다.
   - 이기면: 경험치(Balance "duel", 하루 5번까지 온전히), 단과대 대항전 +15(Cup.add), 랭킹 window.Scores.report("duel", 승리 수).
     같은 도전장은 한 번만 승리로 친다. 내 이름으로 만든 코드는 연습으로만(승리 수 안 셈). 치트를 쓴 판은 랭킹에 안 올린다.
   - 코드에는 이름(12자), 단과대 약칭, 점수, 시간, 고스트만 담는다(학번, 위치, 서버 id 없음). 끝의 검사 글자는 실수로 깨진 코드를 걸러 낼 뿐 보안 장치는 아니다.
   저장: localStorage gwanak-duel-v1 + RPGSave.register("duel"). 테스트: node tests/compnode.js */
(function(){
"use strict";
if(window.Duel)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-duel-v1",PFX="GWD1.";
/* 관악 상식(사실만): [질문, 정답, 오답 셋] */
const QZ=[
 ["관악캠퍼스로 옮겨 온 해는?","1975년",["1968년","1982년","1990년"],"What year did SNU move to the Gwanak campus?",["1975","1968","1982","1990"]],/*i18n-skip*/
 ["서울대학교가 개교한 해는?","1946년",["1950년","1924년","1960년"],"What year was Seoul National University founded?",["1946","1950","1924","1960"]],/*i18n-skip*/
 ["중앙도서관 신관의 이름은?","관정관",["규장각","두레문예관","신양관"],"Name of the Central Library's new wing?",["Gwanjeong Building","Kyujanggak","Dure Hall","Sinyang Hall"]],/*i18n-skip*/
 ["규장각의 동 번호는?","103동",["63동","301동","151동"],"Kyujanggak's building number?",["Bldg 103","Bldg 63","Bldg 301","Bldg 151"]],/*i18n-skip*/
 ["학생회관의 동 번호는?","63동",["60동","75동","500동"],"Student Center's building number?",["Bldg 63","Bldg 60","Bldg 75","Bldg 500"]],/*i18n-skip*/
 ["행정관의 동 번호는?","60동",["63동","1동","220동"],"Administration Building's number?",["Bldg 60","Bldg 63","Bldg 1","Bldg 220"]],/*i18n-skip*/
 ["미술관 MoA의 동 번호는?","151동",["103동","73동","302동"],"Museum of Art (MoA) building number?",["Bldg 151","Bldg 103","Bldg 73","Bldg 302"]],/*i18n-skip*/
 ["인문대 앞 연못의 이름은?","자하연",["버들골","풍산마당","아크로"],"Name of the pond in front of Humanities?",["Jahayeon","Beodeulgol","Pungsan Madang","Acro"]],/*i18n-skip*/
 ["버들골에 있는 원형극장은?","풍산마당",["아크로폴리스","자하연","총장잔디"],"The amphitheater in Beodeulgol?",["Pungsan Madang","Acropolis","Jahayeon","President's Lawn"]],/*i18n-skip*/
 ["서울대의 상징 나무는?","느티나무",["소나무","은행나무","벚나무"],"SNU's symbol tree?",["Zelkova","Pine","Ginkgo","Cherry"]],/*i18n-skip*/
 ["관악산의 높이에 가장 가까운 것은?","632m",["836m","412m","1,050m"],"Closest to the height of Gwanaksan?",["632 m","836 m","412 m","1,050 m"]],/*i18n-skip*/
 ["정문 조형물의 모양은 무엇의 첫 글자들에서 왔다고 할까?","국립서울대학교",["관악산","서울특별시","자하연"],"The main gate sculpture is said to come from the initials of?",["National Seoul University","Gwanaksan","Seoul City","Jahayeon"]],/*i18n-skip*/
 ["천원의 아침밥, 아침 학식 값은?","1,000원",["3,000원","500원","5,000원"],"Price of the 1,000-won breakfast?",["1,000 won","3,000 won","500 won","5,000 won"]],/*i18n-skip*/
 ["공대의 상징처럼 불리는 두 고층 건물은?","301동, 302동",["500동, 501동","63동, 64동","200동, 203동"],"The two tall buildings that stand for Engineering?",["Bldgs 301, 302","Bldgs 500, 501","Bldgs 63, 64","Bldgs 200, 203"]]];/*i18n-skip*/
QZ.forEach(q=>{L(q[0],q[3]);L(q[1],q[4][0]);q[2].forEach((w,i)=>L(w,q[4][i+1]));});
L("도전장","Duels");L("🧠 관악 상식 퀴즈","🧠 Gwanak Trivia");L("🏁 레이싱","🏁 Racing");L("라이벌 선배","Rival seniors");
L("도전장 만들기","Make a challenge");L("도전장 받기","Accept a challenge");L("코드를 붙여 넣어요","Paste a code");L("확인","Check");L("겨루기","Duel!");
L("코드를 복사했어요. 친구에게 보내요!","Code copied. Send it to a friend!");L("복사","Copy");L("공유","Share");L("코드가 맞지 않아요","That code doesn't look right");
L("{s}의 도전장","{s}'s challenge");L("맞힌 수 {s}/{s}","{s}/{s} correct");L("{s}초","{s} s");L("이겼다!","You win!");L("졌다","You lose");L("비겼다","Draw");
L("레이싱 기록이 있는 코스가 없어요. 탈것 상회에서 레이싱부터!","No race records yet. Try a race at the vehicle shop first!");
L("탈것을 타고 있어야 레이스를 시작할 수 있어요","You need to be on a vehicle to start a race");L("고스트를 태웠어요. 출발선으로!","Ghost loaded. To the start line!");
L("내가 만든 도전장은 연습으로만 쳐요","Your own challenge counts as practice only");L("이미 이긴 도전장이에요","You already beat this challenge");
L("승리","Wins");L("전적","Record");L("최근 대결","Recent duels");L("닫기","Close");L("다음","Next");L("연습","practice");L("랭킹 보기","View rankings");
L("자하연 선배","Senior Jahayeon");L("공대 오르막 선배","Senior Uphill");L("중도 터줏대감","Library Old-timer");L("{s}단계","Stage {s}");
L("도전장을 만들 기록부터 세워요","Set a record to challenge with");L("퀴즈를 풀면 도전장 코드가 나와요","Finish the quiz to get a challenge code");
const RIVALS=[{id:"jh",n:"자하연 선배",ic:"🦆"},{id:"up",n:"공대 오르막 선배",ic:"⛰️"},{id:"lib",n:"중도 터줏대감",ic:"📚"}];
let S={v:1,wins:0,losses:0,beat:{},hist:[],rival:{},day:-1,dayWins:0,made:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null,pend=null;
const myName=()=>T(()=>(__net.me()&&__net.me().name)||G.P.name||R.name,"")||L("관악인","Gwanaker");
const myCol=()=>T(()=>Cup.shortName(Cup.college()),"");
function toast(t){try{G.toast(t);}catch(_){}}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0||1;return ()=>{a^=a<<13;a>>>=0;a^=a>>17;a^=a<<5;a>>>=0;return a/4294967296;};}
/* 코드 */
const b64e=s=>{const b=new TextEncoder().encode(s);let x="";for(const c of b)x+=String.fromCharCode(c);return btoa(x).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");};
const b64d=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";const x=atob(s);const b=new Uint8Array(x.length);for(let i=0;i<x.length;i++)b[i]=x.charCodeAt(i);return new TextDecoder().decode(b);};
function packP(p){const out=[];let a=0,b=0,c=0;for(let i=0;i+2<p.length;i+=3){out.push((p[i]-a).toString(36),(p[i+1]-b).toString(36),(p[i+2]-c).toString(36));a=p[i];b=p[i+1];c=p[i+2];}return out.join(",");}
function unpackP(s){const v=String(s||"").split(",").map(x=>parseInt(x,36));const p=[];let a=0,b=0,c=0;for(let i=0;i+2<v.length;i+=3){a+=v[i];b+=v[i+1];c+=v[i+2];if(![a,b,c].every(Number.isFinite))return null;p.push(a,b,c);}return p;}
function encode(o){const j=JSON.stringify(o);return PFX+b64e(j)+"."+(hash(j+"gw").toString(36));}
function decode(code){try{code=String(code||"").trim().replace(/\s+/g,"");const m=/GWD1\.([A-Za-z0-9_-]+)\.([0-9a-z]+)/.exec(code);if(!m)return null;const j=b64d(m[1]);if(hash(j+"gw").toString(36)!==m[2])return null;const o=JSON.parse(j);
  if(!o||(o.k!=="quiz"&&o.k!=="race"))return null;o.n=String(o.n||"").slice(0,12);o.c=String(o.c||"").slice(0,8);o.id=m[2];
  if(o.k==="quiz"){if(!Number.isFinite(o.s)||!Number.isFinite(o.v)||!Number.isFinite(o.t))return null;o.v=Math.max(0,Math.min(6,o.v|0));}
  if(o.k==="race"){if(typeof o.cid!=="string"||!Number.isFinite(o.t))return null;const p=unpackP(o.p);if(!p||p.length<6||p.length>30000)return null;o.g={veh:String(o.veh||"scooter"),dt:0.5,p};}
  return o;}catch(_){return null;}}
/* 퀴즈 */
function questions(seed){const r=rng(seed);const idx=QZ.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
  return idx.slice(0,6).map(i=>{const q=QZ[i];const opts=[q[1],...q[2]];for(let k=opts.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[opts[k],opts[j]]=[opts[j],opts[k]];}return {q:q[0],a:q[1],o:opts};});}
let game=null;const endGame=()=>{if(game)clearTimeout(game.t);game=null;};
function quiz(seed,vs,done){G=window.__g||G;const Q=questions(seed);let i=0,ok=0;const t0=performance.now();endGame();
  G.cardOpen(L("🧠 관악 상식 퀴즈","🧠 Gwanak Trivia"),vs?L("{s}의 도전장","{s}'s challenge").replace("{s}",vs.n):"","<div id='duQ'></div>");G.act(L("닫기","Close"),()=>{endGame();G.closeCard();});game={};
  const ask=()=>{const el=$("duQ");if(!el||!game)return;if(i>=Q.length){const t=Math.round(performance.now()-t0);endGame();done(ok,t);return;}const q=Q[i];
    el.innerHTML=`<p class="note">${i+1}/${Q.length}${vs?`, ${E(vs.n)}: ${L("맞힌 수 {s}/{s}","{s}/{s} correct").replace("{s}",vs.v).replace("{s}",6)}`:""}</p><p style="font-size:16px"><b>${E(q.q)}</b></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${q.o.map((o,k)=>`<button type="button" data-k="${k}" style="padding:8px">${E(o)}</button>`).join("")}</div>`;
    el.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(!game)return;const right=q.o[+b.dataset.k]===q.a;if(right)ok++;snd(right?"click":"error");b.style.background=right?"#2e7d4f":"#8a2f2f";i++;game.t=setTimeout(ask,450);});};ask();}
function quizChallenge(){const seed=(Math.random()*2147483647)|0;quiz(seed,null,(v,t)=>{S.made++;save();const code=encode({k:"quiz",s:seed,v,t,n:myName(),c:myCol()});showCode(code,`${L("🧠 관악 상식 퀴즈","🧠 Gwanak Trivia")}: ${L("맞힌 수 {s}/{s}","{s}/{s} correct").replace("{s}",v).replace("{s}",6)}, ${L("{s}초","{s} s").replace("{s}",(t/1000).toFixed(1))}`);});}
function raceChallenge(){const cs=T(()=>Vehicles.courses(),[]).filter(c=>c.best&&c.ghost);if(!cs.length){toast(L("레이싱 기록이 있는 코스가 없어요. 탈것 상회에서 레이싱부터!","No race records yet. Try a race at the vehicle shop first!"));return;}
  G.cardOpen(L("🏁 레이싱","🏁 Racing"),L("도전장 만들기","Make a challenge"),cs.map(c=>`<button type="button" data-c="${E(c.id)}" style="display:block;width:100%;margin:4px 0;text-align:left">${E(c.name)} <small>${c.best.best.toFixed(2)}s</small></button>`).join(""));
  $("cbody").querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{const c=cs.find(x=>x.id===b.dataset.c);const g=T(()=>Vehicles.ghostOf(c.id),null);if(!g)return;S.made++;save();showCode(encode({k:"race",cid:c.id,t:c.best.best,veh:g.veh,p:packP(g.p),n:myName(),c:myCol()}),`${c.name}: ${c.best.best.toFixed(2)}s`);});G.act(L("닫기","Close"),()=>G.closeCard());}
function showCode(code,what){G.cardOpen("✉️ "+L("도전장","Duels"),what,`<textarea id="duCode" readonly style="width:100%;height:90px;font-size:11px;word-break:break-all">${E(code)}</textarea><p class="note">${L("코드를 복사했어요. 친구에게 보내요!","Code copied. Send it to a friend!")}</p>`);
  const copy=()=>{try{navigator.clipboard.writeText(code);}catch(_){const t=$("duCode");t.select();try{document.execCommand("copy");}catch(_){}}toast("📋 "+L("코드를 복사했어요. 친구에게 보내요!","Code copied. Send it to a friend!"));};copy();
  G.act("📋 "+L("복사","Copy"),copy,true);if(navigator.share)G.act(L("공유","Share"),()=>navigator.share({text:`${what}\n${code}`}).catch(()=>{}));G.act(L("닫기","Close"),()=>G.closeCard());}
/* 결과 */
function caps(){try{if(window.Balance&&Balance.caps&&!Balance.caps.duel)Balance.caps.duel={label:"도전장",xp:250,money:10000,rep:5,free:5};}catch(_){}}
function settle(o,mine,theirs,lowerBetter){const win=lowerBetter?mine<theirs:mine>theirs;const draw=mine===theirs;const self=o.n===myName()&&!o.rival;const again=!o.rival&&S.beat[o.id];
  const counted=win&&!self&&!again;const ent={k:o.k,n:o.n,r:win?"w":draw?"d":"l",at:Date.now(),me:mine,vs:theirs};S.hist.unshift(ent);S.hist=S.hist.slice(0,12);
  if(counted){S.wins++;if(!o.rival)S.beat[o.id]=1;const ks=Object.keys(S.beat);if(ks.length>300)delete S.beat[ks[0]];caps();try{Balance.grant("duel","duel:"+o.k,{xp:40,money:1500,why:"도전장 승리"});}catch(_){}/*i18n-skip*/
    try{window.Cup&&Cup.add(15,"duel");}catch(_){}try{window.Cup&&Cup.report("duel",S.wins,{unit:"승"});}catch(_){}}
  else if(!win&&!draw&&!self)S.losses++;save();snd(win?"levelup":draw?"click":"error");
  const msg=win?L("이겼다!","You win!"):draw?L("비겼다","Draw"):L("졌다","You lose");
  const note=self?L("내가 만든 도전장은 연습으로만 쳐요","Your own challenge counts as practice only"):again&&win?L("이미 이긴 도전장이에요","You already beat this challenge"):"";
  return {win,draw,msg,note,counted};}
function fmt(o,v,t){return o.k==="quiz"?`${L("맞힌 수 {s}/{s}","{s}/{s} correct").replace("{s}",v).replace("{s}",6)} (${L("{s}초","{s} s").replace("{s}",(t/1000).toFixed(1))})`:`${(+v).toFixed(2)}s`;}
function accept(o){G=window.__g||G;if(o.k==="quiz"){quiz(o.s,o,(v,t)=>{const mine=v*1e6-t,theirs=o.v*1e6-o.t;const r=settle(o,mine,theirs,false);resultCard(o,r,fmt(o,v,t),fmt(o,o.v,o.t));if(o.rival&&r.win)rivalUp(o.rival);});return;}
  if(o.k==="race"){if(!T(()=>Vehicles.driving(),false)){toast(L("탈것을 타고 있어야 레이스를 시작할 수 있어요","You need to be on a vehicle to start a race"));return;}
    T(()=>Vehicles.setGhost(o.cid,o.g));pend=o;try{G.closeCard();}catch(_){}if(T(()=>Vehicles.startRace(o.cid),false))toast("👻 "+L("고스트를 태웠어요. 출발선으로!","Ghost loaded. To the start line!"));else{T(()=>Vehicles.setGhost(null));pend=null;}}}
addEventListener("gwanak:race",e=>{const d=e.detail||{};T(()=>Vehicles.setGhost(null));const o=pend;pend=null;if(!o||o.cid!==d.course||!d.valid)return;
  const r=settle(o,d.t,o.t,true);setTimeout(()=>resultCard(o,r,fmt(o,d.t),fmt(o,o.t)),1200);if(o.rival&&r.win)rivalUp(o.rival);});
function resultCard(o,r,mine,theirs){G.cardOpen(r.win?"🏆 "+r.msg:r.msg,L("{s}의 도전장","{s}'s challenge").replace("{s}",o.n),`<p>${E(myName())}: <b>${E(mine)}</b><br>${E(o.n)}${o.c?" ("+E(o.c)+")":""}: <b>${E(theirs)}</b></p>${r.counted?`<p class="note">+40 XP, 🏆 +15</p>`:""}${r.note?`<p class="note">${E(r.note)}</p>`:""}<p class="note">${L("승리","Wins")} ${S.wins}</p>`);G.act(L("도전장","Duels"),open,true);G.act(L("닫기","Close"),()=>G.closeCard());}
/* 라이벌 선배: 단계마다 세진다 */
function rivalChallenge(id){const rv=RIVALS.find(x=>x.id===id);const st=S.rival[id]|0;const day=T(()=>G.dayIdx(),0);
  if(id==="up"){const cs=T(()=>Vehicles.courses(),[]).filter(c=>c.len);const c=cs[0];if(!c){toast(L("레이싱 기록이 있는 코스가 없어요. 탈것 상회에서 레이싱부터!","No race records yet. Try a race at the vehicle shop first!"));return;}
    const t=Math.round((c.best?c.best.best*(1.3-0.05*Math.min(6,st)):c.len/9*(1.6-0.08*Math.min(6,st)))*100)/100;
    return accept({k:"race",cid:c.id,t,veh:"scooter",g:null,n:rv.n,rival:id,id:"rv"+id+st});}
  const seed=hash(id+":"+st+":"+day);const v=Math.min(6,2+st);return accept({k:"quiz",s:seed,v,t:30000-st*2000,n:rv.n,rival:id,id:"rv"+id+st});}
function rivalUp(id){S.rival[id]=Math.min(9,(S.rival[id]|0)+1);save();}
function open(){G=window.__g||G;if(!G)return;
  G.cardOpen("✉️ "+L("도전장","Duels"),`${L("승리","Wins")} ${S.wins}, ${L("전적","Record")} ${S.wins}-${S.losses}`,
   `<h4 style="margin:2px 0">${L("도전장 받기","Accept a challenge")}</h4><textarea id="duIn" placeholder="GWD1..." style="width:100%;height:56px;font-size:11px"></textarea><button type="button" id="duChk">${L("확인","Check")}</button><div id="duInfo"></div>
    <h4 style="margin:8px 0 2px">${L("도전장 만들기","Make a challenge")}</h4><button type="button" data-m="quiz">${L("🧠 관악 상식 퀴즈","🧠 Gwanak Trivia")}</button> <button type="button" data-m="race">${L("🏁 레이싱","🏁 Racing")}</button>
    <h4 style="margin:8px 0 2px">${L("라이벌 선배","Rival seniors")}</h4>${RIVALS.map(r=>`<button type="button" data-r="${r.id}" style="margin:2px">${r.ic} ${E(r.n)} <small>${L("{s}단계","Stage {s}").replace("{s}",(S.rival[r.id]|0)+1)}</small></button>`).join("")}
    ${S.hist.length?`<h4 style="margin:8px 0 2px">${L("최근 대결","Recent duels")}</h4>${S.hist.slice(0,6).map(h=>`<div><small>${h.r==="w"?"🏆":h.r==="d"?"🤝":"💧"} ${E(h.n)} (${h.k==="quiz"?"🧠":"🏁"})</small></div>`).join("")}`:""}`);
  const cb=$("cbody");const inp=$("duIn");inp.addEventListener("keydown",e=>e.stopPropagation());
  $("duChk").onclick=()=>{const o=decode(inp.value);const info=$("duInfo");if(!o){info.innerHTML=`<p class="note">${L("코드가 맞지 않아요","That code doesn't look right")}</p>`;return;}
    info.innerHTML=`<p>${L("{s}의 도전장","{s}'s challenge").replace("{s}",E(o.n))}${o.c?" ("+E(o.c)+")":""}: ${o.k==="quiz"?L("🧠 관악 상식 퀴즈","🧠 Gwanak Trivia")+", "+fmt(o,o.v,o.t):L("🏁 레이싱","🏁 Racing")+", "+fmt(o,o.t)}</p><button type="button" class="pri" id="duGo">⚔️ ${L("겨루기","Duel!")}</button>`;$("duGo").onclick=()=>accept(o);};
  cb.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>b.dataset.m==="quiz"?quizChallenge():raceChallenge());cb.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>rivalChallenge(b.dataset.r));
  if(window.Scores&&Scores.open)G.act("📊 "+L("랭킹 보기","View rankings"),()=>Scores.open("duel"));G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!R){setTimeout(boot,800);return;}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("duel",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,wins:0,losses:0,beat:{},hist:[],rival:{},day:-1,dayWins:0,made:0},o);save();}}});}catch(_){}
  const reg=()=>{if(!window.CompHub){setTimeout(reg,800);return;}CompHub.add("duel",{icon:"✉️",name:L("도전장","Duels"),open,sub:()=>`${L("승리","Wins")} ${S.wins}, ${L("라이벌 선배","Rival seniors")} ${RIVALS.map(r=>r.ic+((S.rival[r.id]|0)+1)).join(" ")}`});};reg();}
boot();
window.Duel={QZ,RIVALS,encode,decode,questions,packP,unpackP,settle,accept,open,get S(){return S;},_hash:hash};
})();
