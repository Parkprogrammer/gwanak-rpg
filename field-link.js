/* 현장 모드 연결 (field-link.js): 3D 본체와 별도 시작 모드인 현장 모드(field.html)를 잇는다. 본체 코드는 바꾸지 않는다.
   - 시작 화면(#gm-title) 메뉴에 「현장 모드」를 넣는다.
   - 휴대폰에서는 로딩 화면 아래에 현장 모드로 바로 가는 줄을 띄운다(3D가 다 뜨기를 기다리지 않게).
   - 현장 모드가 이 브라우저에 남긴 결과("gwanak-field-v1")를 읽어 칭호를 준다. 보상은 칭호뿐이다(레벨·능력치 없음).
   - index.html?mode=field 는 맨 위 한 줄에서 field.html로 넘긴다.
   외부 API: window.FieldLink = {read(), sync(), addTitleButton()} · 테스트 tests/fieldtest.js */
(function(){
"use strict";
const KEY="gwanak-field-v1",SEEN="gwanak-field-link-v1";
const TEST=!!navigator.webdriver&&!/[?&]fieldlink=1/.test(location.search);
const read=()=>{try{const j=JSON.parse(localStorage.getItem(KEY)||"null");return j&&j.v===1?j:null;}catch(_){return null;}};
const seen=()=>{try{return JSON.parse(localStorage.getItem(SEEN)||"[]");}catch(_){return [];}};

function addTitleButton(){const nav=document.querySelector("#gm-title nav");if(!nav||nav.querySelector("[data-field]"))return false;
  const f=read(),n=f?Object.keys(f.stamps||{}).length:0;
  const a=document.createElement("a");a.className="gm-big";a.href="field.html";a.dataset.field="1";a.style.textDecoration="none";
  a.innerHTML=`현장 모드 <small>${n?"현장 도장 "+n+"개 · ":""}실제 캠퍼스에서 GPS로</small>`;
  const before=nav.querySelector('[data-a="settings"]');nav.insertBefore(a,before||null);return true;}
// #gm-title은 body에 붙는다. body가 아직 없을 때 불려도 되게 나중에 다시 건다
function watchBody(){if(!document.body)return setTimeout(watchBody,50);try{new MutationObserver(()=>addTitleButton()).observe(document.body,{childList:true});}catch(_){}addTitleButton();}
watchBody();

/* 로딩 화면 지름길: 손가락으로 쓰는 기기에서만 */
function loadingLink(){if(TEST||!document.body)return;if(!(window.matchMedia&&matchMedia("(pointer:coarse)").matches))return;
  const L=document.getElementById("loading");if(!L||L.hidden)return;
  const a=document.createElement("a");a.id="field-jump";a.href="field.html";a.textContent="📍 지금 캠퍼스에 있나요? 현장 모드로 바로 가기";
  a.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:60;background:#1b2733f2;border:1px solid #f0b33a;color:#f0b33a;border-radius:999px;padding:13px 18px;font:600 14px system-ui,sans-serif;text-decoration:none;white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis";
  document.body.appendChild(a);const t=setInterval(()=>{const l=document.getElementById("loading");if(!l||l.hidden||getComputedStyle(l).display==="none"){clearInterval(t);a.remove();}},400);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",loadingLink);else loadingLink();

/* 현장에서 얻은 칭호를 본체에 반영: 역할을 고르고 게임이 시작된 뒤 한 번 */
function sync(){const f=read();if(!f||!Array.isArray(f.titles)||!f.titles.length)return 0;
  const st=window.RPGX&&window.RPGX._story;if(!st||!st.giveTitle)return -1;
  const done=seen();const fresh=f.titles.filter(t=>!done.includes(t));if(!fresh.length)return 0;
  const keep=st.S&&st.S.title;// 지금 달고 있는 칭호는 그대로 둔다
  for(const t of fresh){try{st.giveTitle(t);}catch(_){}}
  if(keep&&st.S){st.S.title=keep;try{st.setTag&&st.setTag();}catch(_){}}
  try{localStorage.setItem(SEEN,JSON.stringify(done.concat(fresh)));}catch(_){}
  try{window.__g&&window.__g.toast("📍 현장 모드 기록 반영: 현장 도장 "+Object.keys(f.stamps||{}).length+"개");}catch(_){}
  return fresh.length;}
let tries=0;const wait=setInterval(()=>{if(++tries>600)return clearInterval(wait);const r=window.__rpg;if(!r||!r.started)return;if(sync()!==-1)clearInterval(wait);},1000);

window.FieldLink={read,sync,addTitleButton};
})();
