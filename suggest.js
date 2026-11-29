/* 관악 건의함 (suggest.js): 플레이어가 더 웃긴 개그, 요즘 밈, 캠퍼스 제보, 불편한 점을 게임 안에서 바로 적어 보낸다.
   흐름: 게임 건의 창 → 서버 POST /suggest (로그인 없이) → 하루 한 번 GitHub Actions가 공개 저장소 suggestions/inbox/ 로 옮김
        → 주기적으로 건의를 읽어 밈, 개그로 다듬어 게임에 반영(절차는 저장소 suggestions/README.md) → 채택된 건의는 suggest-hall.json 에 실려 이 창에 보인다.
   여는 곳: HUD '💡건의' 버튼, 게임 메뉴(Tab) 캐릭터 쪽 '💡 건의함', 아재 교수, 밈 대화 카드의 건의 버튼(memes.js가 Suggest.open을 부른다).
   서버에 못 닿으면(혼자 하기 ?server=off, 오프라인) 브라우저에 적어 두었다가 다음에 열 때 다시 보낸다(최대 10건).
   주의: 건의는 닉네임과 함께 공개 저장소에 저장된다. 창에 그 사실을 적고, 서버가 연락처, 학번, 링크처럼 보이는 것을 가린다.
   저장: localStorage "gwanak-suggest-v1" {nick, sent, outbox[], last}
   외부 API: window.Suggest = {open(kind, ref), send(o), flush(), base(), KINDS, get S()} */
(function(){
"use strict";
const KEY="gwanak-suggest-v1";
const KINDS=[
 ["joke","🤣 개그, 말장난","예) 공대생이 관악산보다 자주 오르는 산은? → 계산"],
 ["meme","🔥 요즘 밈","예) 요즘 과방에서 다들 '○○'라고 해요. 뜻은 … 이고 이럴 때 써요."],
 ["place","📍 캠퍼스 제보","예) ○○동 자판기는 꼭 두 번 눌러야 나와요. 게임에도 넣어 주세요."],
 ["bug","🐞 불편, 버그","예) 휴대폰에서 지도 창이 버튼을 가려요."],
 ["etc","✨ 기타","예) 이런 직업, 퀘스트가 있으면 좋겠어요."]
];
const S0=()=>({v:1,nick:"",sent:0,outbox:[],last:0});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const G=()=>window.__g;

/* 서버의 http 주소: net.js와 같은 순서(?server= → config.js). off면 보내지 않고 적어만 둔다 */
function base(){let u="";try{u=new URLSearchParams(location.search).get("server")||"";}catch(e){}
  if(u==="off")return "";
  if(!u){try{u=(JSON.parse(localStorage.getItem("gwanak.net.v1")||"{}").server)||"";}catch(e){}}
  u=u||window.GWANAK_SERVER||"";if(!/^wss?:\/\//.test(u))return "";
  return u.replace(/^ws/,"http").replace(/\/ws\/?(\?.*)?$/,"");}
async function post(o){const b=base();if(!b)return {ok:false,off:true};
  try{const r=await fetch(b+"/suggest",{method:"POST",headers:{"content-type":"text/plain;charset=UTF-8"},body:JSON.stringify(o)});
    let j={};try{j=await r.json();}catch(e){}return {ok:r.ok&&j.ok!==false,status:r.status,msg:j.msg||""};}
  catch(e){return {ok:false,off:true};}}
let flushing=false;
async function flush(){if(flushing||!S.outbox.length||!base())return 0;flushing=true;let n=0;
  try{while(S.outbox.length){const r=await post(S.outbox[0]);if(r.off)break;S.outbox.shift();save();if(r.ok)n++;await new Promise(f=>setTimeout(f,21000));}}finally{flushing=false;}
  return n;}
async function send(o){const now=Date.now();
  if(now-S.last<20000)return {ok:false,msg:"방금 보냈어요. 20초만 숨 고르고 다시 보내 주세요."};
  S.last=now;save();
  const r=await post(o);
  if(r.off){S.outbox.push(o);if(S.outbox.length>10)S.outbox=S.outbox.slice(-10);save();return {ok:true,kept:true,msg:"지금은 서버에 못 닿아서 수첩에 적어 뒀어요. 다음에 접속하면 보낼게요."};}
  if(!r.ok)return {ok:false,msg:r.msg||"건의를 보내지 못했어요. 잠시 뒤에 다시 해 주세요."};
  S.sent++;save();return {ok:true,msg:r.msg||"건의를 접수했어요. 고마워요!"};}

/* 채택된 건의 목록(같은 사이트의 suggest-hall.json). 없거나 비어 있으면 안 보인다 */
let hall=null;
function loadHall(){if(hall)return Promise.resolve(hall);return fetch("suggest-hall.json",{cache:"no-cache"}).then(r=>r.ok?r.json():[]).then(a=>hall=Array.isArray(a)?a:[],()=>hall=[]);}

function css(){if($("sg-css"))return;const s=document.createElement("style");s.id="sg-css";s.textContent=`
.sg-card{display:grid;gap:8px}
.sg-kinds{display:flex;flex-wrap:wrap;gap:6px}
.sg-kinds button{font:inherit;font-size:13px;padding:5px 10px;border-radius:999px;border:1px solid var(--line,#3a4b5c);background:none;color:var(--ink,#f3ecd9);cursor:pointer}
.sg-kinds button[aria-pressed=true]{background:var(--amber,#f0b33a);border-color:var(--amber,#f0b33a);color:#1b2733;font-weight:700}
.sg-card textarea,.sg-card input{font:inherit;font-size:14px;width:100%;box-sizing:border-box;border-radius:8px;border:1px solid var(--line,#3a4b5c);background:#0003;color:var(--ink,#f3ecd9);padding:8px 10px}
.sg-card textarea{min-height:84px;resize:vertical;line-height:1.5}
.sg-row{display:flex;gap:8px;align-items:center}
.sg-row label{white-space:nowrap;font-size:12.5px;color:var(--muted,#a7b3bd)}
.sg-row input{max-width:11em}
.sg-row span{margin-left:auto;font-size:12px;color:var(--muted,#a7b3bd);font-variant-numeric:tabular-nums}
.sg-ref{border-left:3px solid var(--amber,#f0b33a);padding:2px 0 2px 9px;font-size:13px;color:var(--muted,#a7b3bd)}
.sg-hall{border-top:1px solid var(--line,#3a4b5c);padding-top:6px;font-size:13px;line-height:1.5}
.sg-hall b{color:var(--amber,#f0b33a)}
.sg-hall ul{margin:4px 0 0;padding-left:18px}
#sugBtn{white-space:nowrap}
/* 글을 쓰는 창이라 목표 창, 길 안내 표시(z-index 2~3)보다 위에 둔다 */
#card:has(.sg-card){z-index:6;background:#1b2733fa}`;document.head.appendChild(s);}

function myNick(){let n=S.nick;try{const me=window.__net&&__net.me&&__net.me();if(!n&&me&&me.name)n=me.name;}catch(e){}return n||"";}
function whereNow(){try{return ($("where").textContent||"").trim().slice(0,24);}catch(e){return "";}}
function roleNow(){try{return (window.__rpg&&__rpg.role)||"";}catch(e){return "";}}

function open(kind,ref){const g=G();if(!g||!g.cardOpen)return false;css();
  let cur=KINDS.some(k=>k[0]===kind)?kind:"joke";ref=ref?String(ref).slice(0,120):"";
  g.cardOpen("💡 건의함","더 웃긴 개그, 요즘 밈, 캠퍼스 제보",`<div class="sg-card">
   <p>이 게임의 개그가 썰렁했다면, 직접 고쳐 주세요. 좋은 건의는 다듬어서 로딩 문구, NPC 대사, 아재 교수 퀴즈, 사건에 넣고, 닉네임을 함께 싣습니다.</p>
   ${ref?`<div class="sg-ref">📌 이 대사에 대한 건의: ${E(ref)}</div>`:""}
   <div class="sg-kinds" role="group" aria-label="건의 종류">${KINDS.map(k=>`<button type="button" data-k="${k[0]}" aria-pressed="${k[0]===cur}">${E(k[1])}</button>`).join("")}</div>
   <textarea id="sg-text" maxlength="300" aria-label="건의 내용"></textarea>
   <div class="sg-row"><label for="sg-nick">닉네임</label><input id="sg-nick" maxlength="12" placeholder="익명" value="${E(myNick())}"><span id="sg-n">0/300</span></div>
   <p class="note">건의는 닉네임과 함께 이 게임의 공개 저장소에 저장돼요. 실명, 학번, 연락처, 특정인을 놀리는 내용은 적지 말아 주세요. 번호, 메일, 링크는 자동으로 가려집니다.</p>
   <div class="sg-hall" id="sg-hall" hidden></div></div>`);
  const ta=$("sg-text"),nk=$("sg-nick");
  const ph=()=>{ta.placeholder=KINDS.find(k=>k[0]===cur)[2];};ph();
  document.querySelectorAll(".sg-kinds button").forEach(b=>b.onclick=()=>{cur=b.dataset.k;document.querySelectorAll(".sg-kinds button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));ph();ta.focus();});
  /* 글자를 치는 동안 이동, 상호작용 단축키가 먹지 않게 한다. Esc는 창 닫기 */
  for(const el of [ta,nk]){el.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){el.blur();g.closeCard();}});el.addEventListener("keyup",e=>e.stopPropagation());el.addEventListener("keypress",e=>e.stopPropagation());}
  ta.addEventListener("input",()=>{$("sg-n").textContent=[...ta.value].length+"/300";});
  let busy=false;
  const go=g.act("보내기",async()=>{if(busy)return;const text=ta.value.trim();
    if([...text].length<4){g.toast("조금만 더 길게 적어 주세요");ta.focus();return;}
    busy=true;go.disabled=true;S.nick=nk.value.trim().slice(0,12);save();
    const r=await send({kind:cur,text,nick:S.nick,where:whereNow(),role:roleNow(),ref});
    busy=false;go.disabled=false;
    if(!r.ok){g.toast(r.msg);return;}
    thanks(r);},true);
  g.act("닫기",g.closeCard);
  loadHall().then(a=>{const h=$("sg-hall");if(!h||!a.length)return;h.hidden=false;
    h.innerHTML=`<b>🏆 채택된 건의</b><ul>${a.slice(-5).reverse().map(x=>`<li>${E(x.text)} <small>— ${E(x.nick||"익명")}${x.into?", "+E(x.into):""}</small></li>`).join("")}</ul>`;});
  setTimeout(()=>{try{ta.focus();}catch(e){}},50);
  flush();
  return true;}
function thanks(r){const g=G();
  g.cardOpen("💡 건의함",r.kept?"수첩에 적어 뒀어요":"접수 완료",`<div class="sg-card"><p>${E(r.msg)}</p><p>건의는 주기적으로 읽고 다듬어서 게임에 넣어요. 채택되면 이 창의 '채택된 건의'에 닉네임과 함께 실립니다.</p><p class="note">지금까지 보낸 건의 ${S.sent+S.outbox.length}건</p></div>`);
  g.act("하나 더 쓰기",()=>open(),true);g.act("닫기",g.closeCard);
  try{if(S.sent+S.outbox.length===1)g.badge("suggest1","관악 개그 작가 지망생");else if(S.sent===10)g.badge("suggest10","건의함 단골");}catch(e){}
  try{window.__audio&&__audio.play("badge");}catch(e){}}

/* 여는 곳: HUD 버튼, 게임 메뉴 캐릭터 쪽 */
(function addBtn(){const btns=document.querySelector("#hud .btns");if(!btns||!G()){setTimeout(addBtn,400);return;}if($("sugBtn"))return;
  const b=document.createElement("button");b.type="button";b.id="sugBtn";b.textContent="💡건의";b.title="건의함: 더 웃긴 개그, 밈, 제보 보내기";b.onclick=()=>open();btns.appendChild(b);})();
(function hookMenu(){const GM=window.GameMenu;if(!GM||!GM.render||!GM.render.char){setTimeout(hookMenu,500);return;}if(GM._sug)return;GM._sug=true;const c0=GM.render.char;
  GM.render.char=body=>{c0(body);try{const d=document.createElement("div");d.className="gm-sec";d.innerHTML=`<h3>건의함</h3><p>개그가 썰렁했나요? 더 웃긴 걸 알려 주세요. 채택되면 닉네임과 함께 게임에 실립니다.</p>`;
    const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-suggest";b.innerHTML="💡 건의함 열기 <small>개그, 밈, 캠퍼스 제보</small>";b.onclick=()=>{try{GM.close();}catch(_){}open();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Suggest menu",e);}};})();
setTimeout(flush,15000);

window.Suggest={open,send,flush,base,KINDS,get S(){return S;},hall:loadHall};
})();
