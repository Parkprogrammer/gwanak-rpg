/* 놀거리 묶음 (fun-hub.js) — window.FunHub
   호평 재미 장치 모듈(emote-wheel, bench-poem, dorm-room, festival-days)의 입구를 한곳에 모은다. HUD 버튼을 모듈마다 늘리지 않으려고.
- UI 정리 스레드의 window.Panels가 있으면 거기에 등록(Panels.register({id,title,sub,open,group})), 없으면 상태판에 '🎐 놀거리' 버튼 하나.
     Panels가 나중에 생겨도 2초마다 한 번(최대 1분) 확인해 옮겨 붙는다.
- 알림: FunHub.notify(text,{src}) → window.Notify가 있으면 그쪽, 없으면 기존 토스트(__g.toast).
   외부 API: window.FunHub = {add(id,{label,sub,fn,badge}), open(), close(), notify(t,o), items} */
(function(){
"use strict";
if(window.FunHub&&window.FunHub.ready)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const items={};let ov=null,panelsDone={};
function notify(t,o){try{if(window.Notify&&typeof Notify.push==="function"){Notify.push(Object.assign({text:t},o||{}));return;}if(typeof window.Notify==="function"){window.Notify(t,o);return;}}catch(_){}try{window.__g.toast(t);}catch(_){}}
function toPanels(){if(!(window.Panels&&typeof Panels.register==="function"))return false;
  for(const [id,o] of Object.entries(items)){if(panelsDone[id])continue;try{Panels.register({id:"fun-"+id,title:o.label,sub:o.sub,open:o.fn,group:"놀거리"});panelsDone[id]=1;}catch(_){}}return true;}
function add(id,o){items[id]=o;toPanels();btn();}
function css(){if($("fh-css"))return;const s=document.createElement("style");s.id="fh-css";s.textContent=`
#fh-ov{position:fixed;inset:0;z-index:89;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.25)}
#fh-ov .box{width:min(380px,92vw);background:rgba(20,24,30,.97);color:#f3efe6;border:1px solid #ffffff22;border-radius:14px;padding:10px 12px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#fh-ov h3{margin:2px 0 8px;font-size:16px;display:flex}#fh-ov h3 span{flex:1}#fh-ov h3 button{background:none;border:0;color:#aaa;font-size:16px;cursor:pointer}
#fh-ov .it{display:block;width:100%;text-align:left;margin:0 0 6px;padding:8px 10px;border-radius:10px;border:1px solid #4a505a;background:#2a2f37;color:#fff;font:inherit;font-size:14px;cursor:pointer}
#fh-ov .it small{display:block;color:#a9a395;font-size:12px;margin-top:2px}#fh-ov .it em{float:right;font-style:normal;color:#f0b33a;font-size:12px}
@media (max-width:720px){#fh-ov{align-items:flex-end}#fh-ov .box{width:100vw;border-radius:14px 14px 0 0}}`;document.head.appendChild(s);}
function open(){if(ov){close();return;}css();ov=document.createElement("div");ov.id="fh-ov";
  ov.innerHTML=`<div class="box" role="dialog" aria-label="놀거리"><h3><span>🎐 놀거리</span><button type="button" aria-label="닫기">✕</button></h3>${Object.entries(items).map(([id,o])=>`<button type="button" class="it" data-id="${E(id)}">${E(o.label)}${o.badge?`<em>${E(typeof o.badge==="function"?o.badge()||"":o.badge)}</em>`:""}<small>${E(o.sub||"")}</small></button>`).join("")}</div>`;
  ov.onclick=e=>{if(e.target===ov||e.target.closest("h3 button"))close();const b=e.target.closest(".it");if(b){const o=items[b.dataset.id];close();try{o&&o.fn();}catch(err){console.warn("FunHub",err);}}};
  document.body.appendChild(ov);}
function close(){if(ov){ov.remove();ov=null;}}
addEventListener("keydown",e=>{if(ov&&e.key==="Escape"){close();e.stopPropagation();}},true);
function btn(){if(window.Panels&&typeof Panels.register==="function"){const b=$("fh-btn");if(b)b.remove();return;}
  const btns=document.querySelector("#hud .btns");if(!btns||$("fh-btn"))return;const b=document.createElement("button");b.type="button";b.id="fh-btn";b.textContent="🎐 놀거리";b.title="몸짓, 시 한 줄 벤치, 내 방, 축제 달력";b.onclick=open;btns.appendChild(b);}
let n=0;(function wait(){btn();toPanels();if(n++<30)setTimeout(wait,2000);})();
window.FunHub={ready:true,items,add,open,close,notify};
})();
