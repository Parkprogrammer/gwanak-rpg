/* 캠퍼스 소식 (campus-news.js) — window.CampusNews
   온라인 게임 기믹 두 가지를 대학판으로.
   1) 캠퍼스 최초 달성 공지: 접속 중이면 10분마다 서버에 {t:"first"}만 보낸다. 서버(server/firsts.js)가 랭킹 기록으로 문턱
      (레벨 20/40/60/100, 관악 심연 10/25/50/100층, 명성, 도감, 전설, 백과, 주간 도전, 대항전 기여, 도전장 승리)을 처음 넘은
      사람인지 판단해 모든 채널에 알린다. 받으면 알림 센터에 "🥇 ○○님이 캠퍼스 최초로 …!".
   2) 어제 캠퍼스 소식: 실제 날짜(한국 시간)마다 처음 들어올 때 한 장. 거점이 바뀐 곳, 거점 신기록, 최초 달성, 우리 단과대 순위,
      학기 패스 오늘의 과제, 다음 월드 이벤트를 모아 보여 준다. '다음부터 안 보기'로 끌 수 있다(🏆 경쟁 창에서 다시 켬).
   저장: localStorage gwanak-news-v1(기기 설정이라 세이브에 넣지 않음). 테스트: node tests/siegenode.js 일부 */
(function(){
"use strict";
if(window.CampusNews)return;
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const KEY="gwanak-news-v1",KST=9*3600e3;
const FK={lv:["레벨 {s}","Level {s}"],abyss:["관악 심연 {s}층","Gwanak Abyss floor {s}"],fame:["명성 {s}등급","Fame rank {s}"],dex:["몬스터 도감 {s}종","{s} monsters in the dex"],/*i18n-skip*/
 legend:["전설 {s}개 완료","{s} legends completed"],codex:["관악 백과 {s}%","Gwanak codex {s}%"],wkch:["주간 도전 {s}번","{s} weekly challenges"],cup:["대항전 기여 {s}점","{s} Cup points"],duel:["도전장 {s}승","{s} duel wins"]};/*i18n-skip*/
for(const k in FK)L(FK[k][0],FK[k][1]);
L("🥇 {s}님이 캠퍼스 최초로 {s} 달성!","🥇 {s} is the first on campus to reach {s}!");L("어제 캠퍼스 소식","Yesterday on campus");L("다음부터 안 보기","Don't show again");L("닫기","Close");
L("거점이 바뀐 곳","Outposts that changed hands");L("거점 신기록","Outpost records");L("캠퍼스 최초","Campus firsts");L("우리 단과대","Our college");L("오늘 해 볼 만한 것","Worth doing today");
L("조용한 하루였어요. 오늘 첫 소식의 주인공이 되어 봐요!","A quiet day. Be today's first headline!");L("다음 월드 이벤트","Next world event");L("오늘의 과제 {s}개 남음","{s} tasks left today");
L("이번 주 {s}위","#{s} this week");L("어제 소식 다시 켜기","Turn daily news back on");L("캠퍼스 소식","Campus news");L("{s}분 뒤","in {s} min");L("우리 단과대 거점 {s}곳","Our college holds {s}");
let S={v:1,day:-1,off:false,log:[]};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
let G=null,R=null;
const dayNo=()=>Math.floor((Date.now()+KST)/864e5);
const online=()=>T(()=>__net.status()==="online",false);
const fl=(k,v)=>FK[k]?L(FK[k][0],FK[k][1]).replace("{s}",v):k+" "+v;
function notify(t){if(navigator.webdriver)return;try{if(window.Notify&&Notify.push){Notify.push({title:t,type:"event",priority:2});return;}}catch(_){}try{G.toast(t);}catch(_){}}
function onMsg(m){if(!m)return;if(m.t==="firstnews"){const t=L("🥇 {s}님이 캠퍼스 최초로 {s} 달성!","🥇 {s} is the first on campus to reach {s}!").replace("{s}",m.n).replace("{s}",fl(m.k,m.v));S.log.unshift({at:Date.now(),k:m.k,v:m.v,n:m.n});S.log=S.log.slice(0,30);save();notify(t);}}
let lastFirst=0;function ping(){if(!online())return;const t=Date.now();if(t-lastFirst<10*60e3)return;lastFirst=t;T(()=>__net._send({t:"first"}));}
function digest(){const since=Date.now()-36*3600e3;const out={moves:[],recs:[],firsts:[]};
  const sn=T(()=>Siege.S.news,[])||[];for(const n of sn){if(n.at<since)continue;if(n.t==="round")for(const c of n.ch||[])out.moves.push(c);else if(n.t==="sg")out.recs.push(n);}
  for(const f of S.log)if(f.at>=since)out.firsts.push(f);return out;}
function open(force){G=window.__g||G;if(!G)return;const d=digest();const short=c=>T(()=>Cup.shortName(c),c||"-");const nm=id=>T(()=>Siege.nm(id),id);
  const rank=T(()=>Cup.myRank(),null),col=T(()=>Cup.college(),null);const own=T(()=>{const v=Siege.view();return Siege.SITES.filter(s=>v.sites[s.id]&&v.sites[s.id].own===col).length;},0);
  const pass=T(()=>SemPass.S.daily.filter(m=>!m.done).length,null);const ev=T(()=>WorldEv.state(),null);
  const sec=(h,arr)=>arr.length?`<h4 style="margin:8px 0 2px">${h}</h4>${arr.join("")}`:"";
  const body=sec("🏰 "+L("거점이 바뀐 곳","Outposts that changed hands"),d.moves.slice(0,6).map(([id,from,to,by])=>`<div>${E(nm(id))}: ${E(short(from))} → <b>${E(short(to))}</b>${by?" ("+E(by)+")":""}</div>`))
   +sec("📢 "+L("거점 신기록","Outpost records"),d.recs.slice(0,5).map(n=>`<div>${E(nm(n.id))}: ${n.s} ${E(n.n)} (${E(short(n.c))})</div>`))
   +sec("🥇 "+L("캠퍼스 최초","Campus firsts"),d.firsts.slice(0,5).map(f=>`<div>${E(f.n)}: ${E(fl(f.k,f.v))}</div>`));
  G.cardOpen("🗞️ "+L("어제 캠퍼스 소식","Yesterday on campus"),"",`${body||`<p>${L("조용한 하루였어요. 오늘 첫 소식의 주인공이 되어 봐요!","A quiet day. Be today's first headline!")}</p>`}
    ${col?`<h4 style="margin:8px 0 2px">🏆 ${L("우리 단과대","Our college")}</h4><div>${E(short(col))}: ${rank?L("이번 주 {s}위","#{s} this week").replace("{s}",rank):""}, ${L("우리 단과대 거점 {s}곳","Our college holds {s}").replace("{s}",own)}</div>`:""}
    <h4 style="margin:8px 0 2px">✨ ${L("오늘 해 볼 만한 것","Worth doing today")}</h4>${pass!=null?`<div>🎟️ ${L("오늘의 과제 {s}개 남음","{s} tasks left today").replace("{s}",pass)}</div>`:""}${ev?`<div>⚡ ${L("다음 월드 이벤트","Next world event")}: ${E(ev.kind.ic+" "+ev.kind.n)} ${ev.live?"":L("{s}분 뒤","in {s} min").replace("{s}",Math.ceil(ev.left/60000))}</div>`:""}`);
  if(!force)G.act(L("다음부터 안 보기","Don't show again"),()=>{S.off=true;save();G.closeCard();});G.act(L("닫기","Close"),()=>G.closeCard(),true);}
function boot(){G=window.__g;R=window.__rpg;if(!G||!G.P||!R){setTimeout(boot,900);return;}
  try{window.__net&&__net.on&&__net.on("msg",onMsg);}catch(_){}
  const reg=()=>{if(!window.CompHub){setTimeout(reg,900);return;}CompHub.add("news",{icon:"🗞️",name:L("캠퍼스 소식","Campus news"),open:()=>{if(S.off){S.off=false;save();}open(true);},sub:()=>S.off?L("어제 소식 다시 켜기","Turn daily news back on"):L("어제 캠퍼스 소식","Yesterday on campus")});};reg();
  let shownAt=0;if(S.day<0){S.day=dayNo();save();}/* 처음 온 날은 소식 없이 */
  setInterval(()=>{if(!T(()=>R.started,false))return;ping();const d=dayNo();
    if(S.day!==d&&!S.off&&!navigator.webdriver&&$("card")&&$("card").hidden){if(!shownAt)shownAt=Date.now();if(Date.now()-shownAt>9000){S.day=d;save();open(false);}}},3000);}
boot();
window.CampusNews={open,digest,onMsg,get S(){return S;},FK};
})();
