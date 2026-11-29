/* 이모트 휠, 앉기, NPC 반응 (emote-wheel.js) — window.Emote
   빌린 패턴: 코지 MMO, 라이프심에서 호평받는 '말 없이 통하는 몸짓'(손 흔들기, 앉기, 춤)과, 누가 해도 바로 반응이 돌아오는 상호작용.
   이름, 그림, 문구는 모두 새로 만들었다. 설계, 조사: project/docs/proven-fun.md, 위키 wiki/pages/proven-fun.md

- Z 키(또는 휴대폰 빠른 줄 😀)로 휠을 연다. 1~8 숫자나 클릭으로 고른다. Esc로 닫는다.
- 몸짓 8개: 👋 손 흔들기, 🙇 꾸벅, 💃 춤, 🪑 앉기(움직이면 일어남), 👏 박수, ✌️ 브이, 😴 꾸벅꾸벅, ❤️ 하트
- 가까운 NPC(7m)가 몸짓에 맞춰 대답한다(말풍선). 처음 보는 사람도 바로 웃는 짧은 반응 위주.
- 보상: NPC마다 하루 한 번만 Balance.grant("social","emote:<id>",{xp:4}). 같은 NPC 연타, 반복은 아예 부르지 않는다.
     인사 나눈 사람 수(누적)로 칭호 3개(X._more.TITLES에 한 줄씩).
- 멀티: 접속 중이면 __net.emote(이모지)로 주변 사람에게 이모지 말풍선이 간다(서버는 그대로, 0.7초 제한 위에 1.2초 쿨다운).
     앉아 있을 때 같은 채널 접속자가 3m 안에 있으면 '같이 앉기' 기록(하루 한 번 작은 보상).
- 성능: 몸짓 중에만 rAF 하나가 돈다(평소 0). 새 메시는 없다(말풍선 스프라이트 1개를 잠깐).
   외부 API: window.Emote = {open(), close(), play(id), pose(id,{hold,dur}), stop(), sitting(), S, LIST} */
(function(){
"use strict";
if(window.Emote)return;
const KEY="gwanak-emote-v1";
const $=id=>document.getElementById(id);
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const dayKey=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const notify=(t,o)=>{try{if(window.Notify&&typeof Notify.push==="function"){Notify.push(Object.assign({text:t,src:"emote"},o||{}));return;}if(typeof window.Notify==="function"){window.Notify(t,o);return;}}catch(_){}try{__g.toast(t);}catch(_){}};

let S={v:1,day:null,met:{},greeted:0,uniq:{},sitWith:0,sitDay:null,uses:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},500);};

/* id, 이모지, 이름, 자세, 길이(초), NPC 대답 */
const LIST=[
  ["wave","👋","손 흔들기","wave",2.4,["👋 안녕하세요!","👋 오, 안녕!","(같이 손을 흔든다)","👋 어디 가요?"]],
  ["bow","🙇","꾸벅","bow",1.8,["🙇 아, 안녕하세요!","(얼떨결에 같이 꾸벅)","🙇 수고 많으세요~","어… 저 아세요? 🙇"]],
  ["dance","💃","춤","dance",3.2,["🎶 오 리듬 좋다","(어깨를 들썩인다)","👏 축제 연습해요?","ㅋㅋㅋ 뭐야 귀여워"]],
  ["sit","🪑","앉기","sit",0,["여기 자리 좋죠","☀️ 오늘 앉아 있기 좋은 날","(옆에서 잠깐 쉰다)","다리 아프죠, 관악은 언덕이라"]],
  ["clap","👏","박수","clap",2.2,["👏 뭔데뭔데, 축하해요!","(덩달아 박수)","오늘 좋은 일 있어요?","👏👏"]],
  ["vee","✌️","브이","vee",2.0,["📸 찍어 드려요?","✌️ (같이 브이)","사진 잘 나오겠다","정문 앞에서 찍어야죠 그건"]],
  ["doze","😴","꾸벅꾸벅","doze",3.0,["어제 밤샜어요? 😅","☕ 커피 한 잔 해요","(조용히 지나간다)","도서관 가서 자요…"]],
  ["heart","❤️","하트","heart",2.2,["❤️ 어머","(쑥스러워한다)","❤️ 고마워요!","오늘 기분 좋아 보여요"]]];
const BY=Object.fromEntries(LIST.map(e=>[e[0],e]));

/* ───────── 자세 엔진: 몸짓 중에만 rAF 한 개 ───────── */
let G=null,cur=null,raf=0,bub=null,bubT=0;
const rig=()=>T(()=>G.P.obj.userData.model.userData.rig,null);
const model=()=>T(()=>G.P.obj.userData.model,null)||T(()=>G.P.obj.children[0],null);
function reset(){const r=rig(),m=model();if(m){m.position.y=0;m.rotation.set(0,0,0);}if(r){r.aL.rotation.set(0,0,-0.08);r.aR.rotation.set(0,0,0.08);r.lL.rotation.set(0,0,0);r.lR.rotation.set(0,0,0);}}
function apply(p,t){const r=rig(),m=model();if(!m)return;const s=Math.sin(t*9),s2=Math.sin(t*5);
  m.position.y=0;m.rotation.set(0,0,0);
  if(r){r.aL.rotation.set(0,0,-0.08);r.aR.rotation.set(0,0,0.08);r.lL.rotation.set(0,0,0);r.lR.rotation.set(0,0,0);}
  switch(p){
    case "sit":case "doze":m.position.y=-0.4;if(r){r.lL.rotation.x=r.lR.rotation.x=-1.45;r.aL.rotation.x=r.aR.rotation.x=-0.5;}if(p==="doze")m.rotation.x=0.12+0.06*Math.max(0,Math.sin(t*1.6));break;
    case "wave":if(r){r.aR.rotation.x=-2.7;r.aR.rotation.z=0.35+0.35*s;}break;
    case "bow":m.rotation.x=Math.min(1,t*3)*0.45*(t<1.3?1:Math.max(0,(1.8-t)/0.5));break;
    case "dance":m.rotation.y=Math.sin(t*4)*0.6;m.position.y=Math.abs(Math.sin(t*8))*0.08;if(r){r.aL.rotation.x=-2.4+0.6*s;r.aR.rotation.x=-2.4-0.6*s;r.lL.rotation.x=0.3*s2;r.lR.rotation.x=-0.3*s2;}break;
    case "clap":if(r){r.aL.rotation.x=r.aR.rotation.x=-1.3;r.aL.rotation.z=-0.35-0.3*Math.abs(Math.sin(t*10));r.aR.rotation.z=0.35+0.3*Math.abs(Math.sin(t*10));}break;
    case "vee":if(r){r.aR.rotation.x=-2.2;r.aR.rotation.z=0.25;}m.rotation.z=-0.05;break;
    case "heart":if(r){r.aL.rotation.x=r.aR.rotation.x=-2.9;r.aL.rotation.z=0.5;r.aR.rotation.z=-0.5;}m.position.y=Math.abs(Math.sin(t*4))*0.04;break;}}
function loop(now){raf=0;if(!cur||!G)return;const t=(now-cur.t0)/1000,P=G.P;
  const moved=Math.hypot(P.x-cur.x,P.z-cur.z)>0.06;
  if(moved||P.inside||P.riding||(!cur.hold&&t>cur.dur)){stop();return;}
  apply(cur.p,t);
  if(cur.p==="sit"&&now-(cur.chk||0)>1000){cur.chk=now;sitWith();}
  if(bub&&now>bubT)dropBub();
  raf=requestAnimationFrame(loop);}
function pose(p,o){G=window.__g||G;if(!G||!G.P||G.P.inside||G.P.riding)return false;o=o||{};
  if(o.x!=null){G.P.x=o.x;G.P.z=o.z;}if(o.yaw!=null)G.P.yaw=o.yaw;
  cur={p,t0:performance.now(),x:G.P.x,z:G.P.z,hold:!!o.hold,dur:o.dur||2.4,onEnd:o.onEnd||null};
  if(!raf)raf=requestAnimationFrame(loop);return true;}
function stop(){const c=cur;cur=null;if(raf){cancelAnimationFrame(raf);raf=0;}reset();dropBub();if(c&&c.onEnd)try{c.onEnd();}catch(_){}}
function showBub(e){dropBub();try{if(!G.makeLabel)return;bub=G.makeLabel(e);bub.scale.multiplyScalar(0.42);bub.position.y=2.9;G.P.obj.add(bub);bubT=performance.now()+2600;}catch(_){bub=null;}}
function dropBub(){if(!bub)return;try{G.P.obj.remove(bub);bub.material.map&&bub.material.map.dispose();bub.material.dispose();}catch(_){}bub=null;}

/* ───────── 반응 ───────── */
function nearNpc(r){let best=null,bd=r*r;for(const n of (G.npcs||[])){if(!n||!n.vis||n.inside)continue;const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}return best;}
function react(e){const n=nearNpc(7);if(!n)return;
  const lines=e[5];const line=lines[(Math.random()*lines.length)|0];
  setTimeout(()=>{try{G.say(n,line);}catch(_){}},450);
  const day=dayKey();if(S.day!==day){S.day=day;S.met={};}
  const id=String(n.id!=null?n.id:n.name);
  if(S.met[id])return;S.met[id]=1;S.greeted++;if(!S.uniq[id]){S.uniq[id]=1;}
  try{if(window.Balance&&Balance.grant)Balance.grant("social","emote:"+id,{xp:4,why:"몸짓 인사"});}catch(_){}
  save();}
let lastNet=0;
function play(id){G=window.__g||G;const e=BY[id];if(!e||!G||!G.P)return false;
  if(G.P.inside||G.P.riding){notify("밖에서 할 수 있어요");return false;}
  close();S.uses++;save();snd("click");
  if(e[3]==="sit")pose("sit",{hold:true});else pose(e[3],{dur:e[4]});
  showBub(e[1]);react(e);
  if(Date.now()-lastNet>1200&&T(()=>__net.status()==="online",false)){lastNet=Date.now();try{__net.emote(e[1]);}catch(_){}}
  return true;}
function sitWith(){if(!T(()=>__net.status()==="online",false))return;const day=dayKey();if(S.sitDay===day)return;
  const ps=T(()=>__net.players(),[])||[];const p=ps.find(q=>q.online&&q.sameCh!==false&&q.x!=null&&Math.hypot(q.x-G.P.x,q.z-G.P.z)<3);
  if(!p)return;S.sitDay=day;S.sitWith++;save();notify(`🪑 ${p.name||"누군가"}님과 나란히 앉았다. 말 없이도 괜찮은 시간.`);
  try{Balance.grant("social","emote:sitwith",{xp:10,why:"같이 앉기"});}catch(_){}}

/* ───────── 휠 UI ───────── */
let wheel=null;
function css(){if($("em-css"))return;const s=document.createElement("style");s.id="em-css";s.textContent=`
#em-wheel{position:fixed;inset:0;z-index:88;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.18)}
#em-wheel .ring{position:relative;width:250px;height:250px;border-radius:50%;background:radial-gradient(circle,rgba(20,24,30,.55) 30%,rgba(20,24,30,.85) 31%,rgba(20,24,30,.85) 70%,transparent 71%)}
#em-wheel button{position:absolute;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;border:1px solid #ffffff33;background:#2a2f37;color:#fff;font-size:24px;cursor:pointer;line-height:1}
#em-wheel button small{display:block;font-size:9px;color:#d8d2c4;margin-top:1px}#em-wheel button:hover,#em-wheel button:focus{background:#f0b33a;color:#1b1b1b}
#em-wheel .mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#f3efe6;font-size:12px;text-align:center;pointer-events:none}
body.ui-clean #em-qbtn{display:none}`;document.head.appendChild(s);}
function open(){if(wheel){close();return;}G=window.__g||G;if(!G)return;css();
  wheel=document.createElement("div");wheel.id="em-wheel";wheel.setAttribute("role","dialog");wheel.setAttribute("aria-label","몸짓 고르기");
  const ring=document.createElement("div");ring.className="ring";
  LIST.forEach((e,i)=>{const a=-Math.PI/2+i*Math.PI*2/LIST.length;const b=document.createElement("button");b.type="button";b.style.left=(125+Math.cos(a)*92)+"px";b.style.top=(125+Math.sin(a)*92)+"px";b.innerHTML=`${e[1]}<small>${i+1} ${e[2]}</small>`;b.onclick=ev=>{ev.stopPropagation();play(e[0]);};ring.appendChild(b);});
  const m=document.createElement("div");m.className="mid";m.innerHTML="몸짓<br><small>Z, Esc 닫기</small>";ring.appendChild(m);
  wheel.appendChild(ring);wheel.onclick=e=>{if(e.target===wheel)close();};document.body.appendChild(wheel);
  try{ring.querySelector("button").focus({preventScroll:true});}catch(_){}}
function close(){if(wheel){wheel.remove();wheel=null;}}
/* 키 나눠 쓰기: window.KeyOwners[키]=주인. UI 스레드의 휠 메뉴 등이 'z'를 가져가면(KeyOwners.z="다른 이름") Z는 손 떼고 😀 버튼과 놀거리로만 연다 */
const KO=window.KeyOwners=window.KeyOwners||{};if(!KO.z)KO.z="emote";
const ownKey=k=>(window.KeyOwners||{})[k]==="emote";
const typing=e=>{const t=e.target;return t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable);};
addEventListener("keydown",e=>{if(typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(wheel){if(e.key==="Escape"||e.key==="z"||e.key==="Z"){close();e.preventDefault();e.stopPropagation();return;}
    const n=+e.key;if(n>=1&&n<=LIST.length){play(LIST[n-1][0]);e.preventDefault();e.stopPropagation();}return;}
  if((e.key==="z"||e.key==="Z")&&!e.repeat&&ownKey("z")){const c=$("card");if(c&&!c.hidden)return;open();e.preventDefault();}},true);

function addUI(){const q=document.querySelector("#hud .ui-quick");if(q&&!$("em-qbtn")){css();const b=document.createElement("button");b.type="button";b.id="em-qbtn";b.className="ui-ico";b.textContent="😀";b.setAttribute("aria-label","몸짓");b.onclick=open;q.appendChild(b);}
  hubAdd("emote","😀 몸짓 (Z)","손 흔들기, 앉기, 춤. 가까운 사람이 대답해요",open);}
/* 공용 '놀거리' 묶음: 패널 정리 스레드의 window.Panels가 있으면 거기에, 없으면 작은 HUD 버튼 하나 */
function hubAdd(id,label,sub,fn){try{window.FunHub&&FunHub.add(id,{label,sub,fn});}catch(_){}}
function titles(){try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;if(X._em)return true;X._em=1;
  X._more.TITLES.push(["em_10","인사성 밝은 사람",()=>Object.keys(S.uniq).length>=10,"몸짓으로 10명과 인사"],["em_40","관악 반상회장",()=>Object.keys(S.uniq).length>=40,"몸짓으로 40명과 인사"],["em_sit","나란히 앉는 사이",()=>S.sitWith>=3,"다른 사람과 같이 앉기 3번"]);return true;}catch(_){return false;}}
function boot(){G=window.__g;if(!G||!G.P||!document.querySelector("#hud")){setTimeout(boot,500);return;}
  let n=0;const u=()=>{addUI();if(!$("em-qbtn")&&n++<20)setTimeout(u,600);};u();
  let m=0;const tt=()=>{if(!titles()&&m++<30)setTimeout(tt,1000);};tt();
  try{if(window.RPGSave&&RPGSave.register)RPGSave.register("emote",{collect:()=>JSON.parse(JSON.stringify(S)),apply:o=>{if(o&&o.v===1){S=Object.assign(S,o);save();}}});}catch(_){}}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
window.Emote={open,close,play,pose,stop,sitting:()=>!!(cur&&cur.p==="sit"),get S(){return S;},LIST};
})();
