/* 학기 패스 (semester-pass.js) — window.SemPass
   배틀패스의 무료 트랙만 대학판으로. 돈 결제 없음, 게임 돈으로 사는 '프리미엄'도 없음. 놓쳐도 영구 손해 없음(받은 보상은 남고 다음 학기 패스가 또 있다).
   - 학기 = 게임 28일(rpg-peak의 새 학기와 같은 단위, G.dayIdx()/28). 학기마다 주제 6가지가 돌아간다.
   - 50단계, 단계마다 100점. 점수는 과제로: 오늘의 과제 3개(게임 하루, 하나 80점, 주제 과제는 120점), 이번 주 과제 3개(게임 7일, 하나 250점).
     과제는 하던 일의 값이 '받은 뒤로' 늘어난 만큼 센다(걷기, 학식, 공부, 대화, 알바, 야생 승리, 빛알, 의뢰, 대항전, 월드 이벤트, 동아리).
   - 따라잡기: 학기 날짜에 비해 단계가 뒤처지면 과제 점수 1.25배(늦게 시작해도 끝까지 갈 수 있게).
   - 보상(단계에 오르면 바로 받음): 보통 단계는 경험치나 돈 조금, 5단계마다 재료(items.js가 있으면) 또는 돈, 10단계마다 칭호,
     20, 30, 40, 50단계는 꾸미기 해금(Custom.UNLOCK에 '또는 학기 패스 n단계'를 덧붙여 더 여는 쪽만).
     모든 지급은 Balance.grant("pass").
   - 랭킹: window.Scores.report("pass", 지금까지 오른 단계 합). 단계가 오를 때 단과대 대항전에도 5점(Cup.add).
   저장: localStorage gwanak-pass-v1 + RPGSave.register("pass"). 테스트: node tests/compnode.js */
(function(){
"use strict";
if(window.SemPass)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const KEY="gwanak-pass-v1",TIERS=50,PER=100,SEM=28;
const THEMES=[
 {id:"spring",ic:"🌸",n:L("새내기의 봄","Freshman Spring"),fav:["talk","walk","orb"],title:L("봄을 걸은 새내기","Freshman Who Walked the Spring")},
 {id:"fest",ic:"🎪",n:L("축제의 계절","Festival Season"),fav:["club","wev","cup"],title:L("축제의 주인공","Star of the Festival")},
 {id:"exam",ic:"📚",n:L("시험의 늪","Swamp of Exams"),fav:["study","meal","quest"],title:L("늪을 건넌 사람","Swamp Crosser")},
 {id:"mount",ic:"⛰️",n:L("관악산 정복","Conquer Gwanaksan"),fav:["walk","wild","orb"],title:L("관악산 단골","Gwanaksan Regular")},
 {id:"work",ic:"💼",n:L("알바 천국","Part-time Paradise"),fav:["gig","quest","meal"],title:L("관악 알바왕","Gwanak Gig King")},
 {id:"wild",ic:"🌿",n:L("야생의 학기","Wild Semester"),fav:["wild","walk","wev"],title:L("야생의 학기 완주","Wild Semester Finisher")}];
const KINDS={
 walk:{ic:"👟",g:()=>sumT("walk"),d:[600,4000],t:"{s}m 걷기",en:"Walk {s} m"},
 meal:{ic:"🍚",g:()=>R.cnt.meals,d:[1,6],t:"학식 {s}번 먹기",en:"Eat {s} cafeteria meals"},/*i18n-skip*/
 study:{ic:"📖",g:()=>R.cnt.study,d:[1,6],t:"공부 {s}번",en:"Study {s} times"},/*i18n-skip*/
 talk:{ic:"💬",g:()=>sumT("talks"),d:[3,15],t:"사람과 {s}번 이야기하기",en:"Talk with people {s} times"},/*i18n-skip*/
 gig:{ic:"💰",g:()=>Gigs.S.cnt,d:[1,6],t:"알바 {s}번",en:"Do {s} gigs"},/*i18n-skip*/
 wild:{ic:"🌿",g:()=>Wild.S.win,d:[1,6],t:"야생 몬스터 {s}번 이기기",en:"Win {s} wild encounters"},/*i18n-skip*/
 orb:{ic:"✨",g:()=>Collect.got.size,d:[2,12],t:"빛알 {s}개 줍기",en:"Collect {s} light orbs"},/*i18n-skip*/
 quest:{ic:"📋",g:()=>RPGLife.L().board.doneN,d:[1,5],t:"의뢰 {s}개 끝내기",en:"Finish {s} requests"},/*i18n-skip*/
 cup:{ic:"🏆",g:()=>Cup.S.tot,d:[60,600],t:"대항전 {s}점 보태기",en:"Add {s} Cup points"},/*i18n-skip*/
 wev:{ic:"⚡",g:()=>WorldEv.S.n,d:[1,4],t:"월드 이벤트 {s}번 참여",en:"Join {s} world events"},/*i18n-skip*/
 club:{ic:"🎸",g:()=>Clubs.C.actN,d:[1,4],t:"동아리 활동 {s}번",en:"Do {s} club activities"},/*i18n-skip*/
 cquiz:{ic:"💬",g:()=>ChatQuiz.S.win,d:[1,5],t:"단톡 퀴즈 {s}문제 맞히기",en:"Answer {s} chat quiz questions"}};/*i18n-skip*/
for(const k in KINDS)L(KINDS[k].t,KINDS[k].en);
L("학기 패스","Semester pass");L("오늘의 과제","Today's tasks");L("이번 주 과제","This week's tasks");L("다음 보상","Next reward");L("받은 보상","Rewards earned");
L("{s}단계","Tier {s}");L("{s}학기","Semester {s}");L("이번 학기 주제","This semester's theme");L("주제 과제","Theme task");L("따라잡기 보너스 ×1.25","Catch-up bonus x1.25");
L("돈 결제 없음, 무료 트랙만. 받은 보상은 학기가 바뀌어도 남아요.","No payments, free track only. Rewards stay after the semester ends.");
L("학기 패스 {s}단계!","Semester pass tier {s}!");L("과제 완료: {s}","Task done: {s}");L("새 학기 패스: {s}","New semester pass: {s}");
L("{s} 또는 학기 패스 {s}단계","{s} or semester pass tier {s}");L("학기 패스 {s}단계","Semester pass tier {s}");L("재료","material");L("꾸미기 해금","Outfit unlock");L("칭호","Title");
L("완료","Done");L("닫기","Close");L("랭킹 보기","View rankings");L("지난 학기","Past semesters");L("칭호 획득","Title earned");
const sumT=k=>T(()=>Object.values(__rpgz.t).reduce((a,t)=>a+(+t[k]||0),0),undefined);
let S={v:1,sem:-1,pts:0,tier:0,day:-1,daily:[],wk:-1,weekly:[],past:{},sumTiers:0,got:[]};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const day=()=>T(()=>G.dayIdx(),0);
const semNo=()=>Math.floor(day()/SEM);
const theme=(s=S.sem)=>THEMES[((s%THEMES.length)+THEMES.length)%THEMES.length];
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function val(k){const f=KINDS[k];if(!f)return null;const v=T(f.g,null);return typeof v==="number"&&isFinite(v)?v:null;}
function avail(){return Object.keys(KINDS).filter(k=>val(k)!=null);}
function mk(k,lvl,pts,seed,fav){const f=KINDS[k];const [a,b]=f.d;const n=Math.max(a,Math.round(a+(b-a)*lvl*(0.7+((seed>>>3)%7)/20)));const nn=k==="walk"?Math.round(n/100)*100:k==="cup"?Math.round(n/10)*10:n;
  return {k,n:nn,base:val(k),pts,done:false,fav:!!fav};}
function makeDaily(d){const pool=avail();const th=theme();const fav=th.fav.filter(k=>pool.includes(k));const out=[];let h=hash("d"+d+":"+S.sem);
  if(fav.length){out.push(mk(fav[h%fav.length],0.15,120,h,true));}
  const rest=pool.filter(k=>!out.some(o=>o.k===k));while(out.length<3&&rest.length){h=hash(h+":"+out.length);const k=rest.splice(h%rest.length,1)[0];out.push(mk(k,0.12,80,h));}return out;}
function makeWeekly(w){const pool=avail();const out=[];let h=hash("w"+w+":"+S.sem);const rest=pool.slice();while(out.length<3&&rest.length){h=hash(h+":"+out.length);const k=rest.splice(h%rest.length,1)[0];out.push(mk(k,0.75,250,h));}return out;}
function rewardOf(t){if(UNL[t]&&t!==TIERS)return {type:"look",v:UNL[t]};if(t===TIERS)return {type:"title",v:theme().title};if(t%10===0)return {type:"title",v:L("학기 패스 {s}단계","Semester pass tier {s}").replace("{s}",t)};
  if(UNL[t])return {type:"look",v:UNL[t]};if(t%5===0)return {type:"mat"};return t%2?{type:"xp",v:30+t*2}:{type:"money",v:2000+t*100};}
const UNL={20:"megaphone",30:"guitar",40:"jersey",50:"halo"};
function giveTitle(t){try{const St=RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);toast("🏅 "+L("칭호 획득","Title earned")+": "+t);}return;}}catch(_){}toast("🏅 "+t);}
function toast(t){try{G.toast(t);}catch(_){}}
function caps(){try{if(window.Balance&&Balance.caps&&!Balance.caps.pass)Balance.caps.pass={label:"학기 패스",xp:300,money:30000,rep:5,free:6};}catch(_){}}
function grant(o,why){caps();try{if(window.Balance&&Balance.grant)return Balance.grant("pass","pass:"+why,Object.assign({why:"학기 패스"},o))||o;}catch(_){}try{if(o.money)G.P.pay+=o.money;if(o.xp)RPG._.xp(o.xp,"학기 패스");}catch(_){}return o;}
function give(t){const r=rewardOf(t);let txt="";
  if(r.type==="xp"){const g=grant({xp:r.v},t);txt=`+${g.xp||0} XP`;}
  else if(r.type==="money"){const g=grant({money:r.v},t);txt=`+${(g.money||0).toLocaleString()}원`;}
  else if(r.type==="title"){giveTitle(r.v);txt="🏅 "+r.v;}
  else if(r.type==="look"){wrapUnlock();txt="👕 "+L("꾸미기 해금","Outfit unlock");}
  else if(r.type==="mat"){let ok=false;try{if(window.Items&&Items.add&&Items.D){const ids=Object.values(Items.D.MAT||{}).filter(m=>m.rar<=1&&m.tag!=="dept").map(m=>m.id);if(ids.length){const id=ids[hash("m"+t+S.sem)%ids.length];Items.add(id,2);txt=`🧪 ${T(()=>Items.name(id),id)} ×2`;ok=true;}}}catch(_){}
    if(!ok){const g=grant({money:8000},t);txt=`+${(g.money||0).toLocaleString()}원`;}}
  S.got.push(t);if(S.got.length>60)S.got.shift();return txt;}
function wrapUnlock(){try{const U=window.Custom&&Custom.UNLOCK;if(!U)return;for(const [t,id] of Object.entries(UNL)){const u=U[id];if(!u||u._pass)continue;const f=u[1];const n=+t;
  u[1]=()=>{try{if(f())return true;}catch(_){}return S.tier>=n||Object.values(S.past).some(v=>v>=n);};u[0]=L("{s} 또는 학기 패스 {s}단계","{s} or semester pass tier {s}").replace("{s}",u[0]).replace("{s}",n);u._pass=1;}}catch(_){}}
function behind(){const d=day()-S.sem*SEM;return S.tier<Math.floor(d*1.4);}
function addPts(p,why){p=Math.round(p*(behind()?1.25:1));const t0=S.tier;S.pts+=p;const tiers=[];while(S.tier<TIERS&&S.pts>=(S.tier+1)*PER){S.tier++;S.sumTiers++;tiers.push(S.tier);}
  const txts=tiers.map(t=>give(t));save();
  if(tiers.length){snd("levelup");toast(`🎟️ ${L("학기 패스 {s}단계!","Semester pass tier {s}!").replace("{s}",S.tier)} ${txts.join(", ")}`);try{window.Cup&&Cup.add(5*tiers.length,"pass");}catch(_){}try{window.Cup&&Cup.report("pass",S.sumTiers,{unit:"단계"});}catch(_){}}
  try{window.CompHub&&CompHub.refresh();}catch(_){}return tiers;}
function label(m){const f=KINDS[m.k];return f.ic+" "+L(f.t,f.en).replace("{s}",m.n.toLocaleString());}
function prog(m){const v=val(m.k);if(v==null||m.base==null)return 0;return Math.max(0,Math.min(m.n,v-m.base));}
function roll(){if(!G)return;const s=semNo();
  if(S.sem!==s){if(S.sem>=0)S.past[S.sem]=S.tier;const ks=Object.keys(S.past).map(Number).sort((a,b)=>a-b);while(ks.length>12)delete S.past[ks.shift()];
    const fresh=S.sem>=0;S.sem=s;S.pts=0;S.tier=0;S.day=-1;S.wk=-1;S.got=[];save();if(fresh)toast(`🎟️ ${L("새 학기 패스: {s}","New semester pass: {s}").replace("{s}",theme().ic+" "+theme().n)}`);}
  const d=day();if(S.day!==d){S.day=d;S.daily=makeDaily(d);save();}
  const w=Math.floor(d/7);if(S.wk!==w){S.wk=w;S.weekly=makeWeekly(w);save();}
  for(const m of S.daily.concat(S.weekly))if(m.base==null){m.base=val(m.k);}}
function check(){for(const m of S.daily.concat(S.weekly)){if(m.done||m.base==null)continue;const v=val(m.k);if(v==null)continue;if(v<m.base){m.base=v;continue;}
  if(v-m.base>=m.n){m.done=true;save();toast(`✅ ${L("과제 완료: {s}","Task done: {s}").replace("{s}",label(m))} +${m.pts}`);addPts(m.pts,m.k);}}}
function trackRow(t){const r=rewardOf(t);const ic=r.type==="title"?"🏅":r.type==="look"?"👕":r.type==="mat"?"🧪":r.type==="money"?"💰":"⭐";const got=t<=S.tier;
  return `<span title="${E(L("{s}단계","Tier {s}").replace("{s}",t))}" style="display:inline-flex;flex-direction:column;align-items:center;width:30px;margin:1px;padding:2px 0;border-radius:6px;font-size:13px;${got?"background:#2e7d4f":"background:#ffffff12"};${t%10===0?"outline:1px solid #f0b33a":""}">${ic}<small style="font-size:9px">${t}</small></span>`;}
function open(){G=window.__g||G;if(!G)return;roll();const th=theme();const into=S.pts-S.tier*PER;const nx=S.tier<TIERS?rewardOf(S.tier+1):null;
  const mrow=m=>`<div style="display:flex;gap:6px;align-items:center;margin:3px 0;${m.done?"opacity:.55":""}"><span style="flex:1">${E(label(m))}${m.fav?` <small style="color:#f0b33a">${L("주제 과제","Theme task")}</small>`:""}</span><small>${m.done?"✅ "+L("완료","Done"):prog(m).toLocaleString()+"/"+m.n.toLocaleString()}</small><b style="width:42px;text-align:right">+${m.pts}</b></div>`;
  const from=Math.max(1,Math.min(TIERS-9,S.tier-2));
  G.cardOpen("🎟️ "+L("학기 패스","Semester pass"),`${L("{s}학기","Semester {s}").replace("{s}",S.sem+1)}, ${th.ic} ${th.n}, ${L("{s}단계","Tier {s}").replace("{s}",S.tier)}/${TIERS}`,
   `<div style="height:10px;background:#333;border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:${S.tier>=TIERS?100:into}%;background:linear-gradient(90deg,#f0b33a,#ffd36b)"></i></div>
    <p class="note">${S.tier<TIERS?`${into}/${PER}, ${L("다음 보상","Next reward")}: ${E(nx.type==="title"?"🏅 "+nx.v:nx.type==="look"?"👕 "+L("꾸미기 해금","Outfit unlock"):nx.type==="mat"?"🧪 "+L("재료","material"):nx.type==="money"?"💰 "+nx.v.toLocaleString()+"원":"⭐ "+nx.v+" XP")}`:"🎉"}${behind()?`, ${L("따라잡기 보너스 ×1.25","Catch-up bonus x1.25")}`:""}</p>
    <div style="white-space:nowrap;overflow-x:auto;margin:4px 0">${Array.from({length:10},(_,i)=>trackRow(from+i)).join("")}</div>
    <h4 style="margin:8px 0 2px">${L("오늘의 과제","Today's tasks")}</h4>${S.daily.map(mrow).join("")}
    <h4 style="margin:8px 0 2px">${L("이번 주 과제","This week's tasks")}</h4>${S.weekly.map(mrow).join("")}
    ${Object.keys(S.past).length?`<p class="note">${L("지난 학기","Past semesters")}: ${Object.entries(S.past).map(([s,t])=>`${theme(+s).ic}${t}`).join(" ")}</p>`:""}
    <p class="note">${L("돈 결제 없음, 무료 트랙만. 받은 보상은 학기가 바뀌어도 남아요.","No payments, free track only. Rewards stay after the semester ends.")}</p>`);
  if(window.Scores&&Scores.open)G.act("📊 "+L("랭킹 보기","View rankings"),()=>Scores.open("pass"));G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!R||!G.dayIdx){setTimeout(boot,700);return;}
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("pass",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign({v:1,sem:-1,pts:0,tier:0,day:-1,daily:[],wk:-1,weekly:[],past:{},sumTiers:0,got:[]},o);S.tier=Math.max(0,Math.min(TIERS,S.tier|0));for(const m of S.daily.concat(S.weekly))m.base=null;save();}}});}catch(_){}
  const reg=()=>{if(!window.CompHub){setTimeout(reg,800);return;}CompHub.add("pass",{icon:"🎟️",name:L("학기 패스","Semester pass"),open,sub:()=>`${theme().ic} ${theme().n}, ${L("{s}단계","Tier {s}").replace("{s}",S.tier)}/${TIERS}`,badge:()=>{const n=S.daily.filter(m=>!m.done).length;return n?n+"":"";}});};reg();
  setInterval(()=>{if(!T(()=>R.started,false))return;roll();check();wrapUnlock();},2000);}
boot();
window.SemPass={THEMES,KINDS,TIERS,PER,get S(){return S;},open,roll,check,addPts,rewardOf,theme,behind,_val:val,label};
})();
