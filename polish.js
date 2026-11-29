/* polish.js — 매시간 다듬기 모음 (편의성, 화면 가림). window.Polish
   1) 이름표 크기: 머리 위 글씨판(건물 이름, 내 이름표, 다른 사람, 말풍선)이 가까이 가면 화면을 크게 가리던 것을
      화면 높이 비율 상한으로 묶는다. 렌더 직전(onBeforeRender)에만 계산 → 보이는 것만, 그리기 호출 증가 없음.
      - 건물 이름: 다른 건물 뒤에 있으면 가려지게(depthTest) — 행정관 앞에서 도서관, 관정관 이름이 벽 위에 겹치던 것.
      - 내 이름표: 화면 높이 3.2% 이하, 카메라가 아주 가까우면 흐리게.
   2) 휴대폰(≤760px): 접힌 목표 추적기는 목표 한 줄만(이동 수단 비교, 셔틀 안내는 펼치면), 스탬프 카드는 설명 없이 작게, 신호 칩 위로,
      접힌 상태판의 빠른 버튼은 두 줄 대신 옆으로 넘기는 한 줄.
   끄기: ?polish=0 */
(function(){"use strict";
if(/[?&]polish=0/.test(location.search))return;
const CAP={label:0.05,me:0.032,wMax:0.6,meW:0.42};
let G=null,T=null,V=null,WS=null;
function fit(s,cam,me){if(!cam||!cam.isPerspectiveCamera)return;const u=s.userData;
  // 다른 코드가 크기를 바꿨으면 그걸 새 기준으로
  if(!u.pl0||(u.plA&&(Math.abs(s.scale.x-u.plA[0])>1e-6||Math.abs(s.scale.y-u.plA[1])>1e-6)))u.pl0=[s.scale.x,s.scale.y];
  const b=u.pl0;s.getWorldPosition(V);const d=Math.max(0.5,V.distanceTo(cam.position));
  const vh=2*Math.tan(cam.fov*Math.PI/360)*d,vw=vh*cam.aspect;
  const ps=s.parent&&s.parent.isObject3D?s.parent.getWorldScale(WS).y:1;
  const h=b[1]*ps,w=b[0]*ps;let k=1;
  const hm=(me?CAP.me:CAP.label)*vh,wm=(me?CAP.meW:CAP.wMax)*vw;
  if(h>hm)k=hm/h;if(w*k>wm)k=wm/w;
  const x=b[0]*k,y=b[1]*k;s.scale.set(x,y,1);u.plA=[x,y];s.updateMatrixWorld();
  if(me){const m=s.material;if(u.plO==null)u.plO=m.opacity;const cd=G.camDist||20;m.opacity=u.plO*Math.min(1,Math.max(0.15,(cd-3)/6));}}
function attach(s,me){if(!s||!s.isSprite||s.userData.plOn)return s;s.userData.plOn=1;
  const prev=s.onBeforeRender;s.onBeforeRender=function(r,sc,cam,g,m,gr){try{fit(s,cam,me||(G&&s.parent===G.P.obj));}catch(e){}if(prev&&prev!==T.Object3D.prototype.onBeforeRender)prev.call(this,r,sc,cam,g,m,gr);};return s;}
function css(){const st=document.createElement("style");st.id="polish-css";st.textContent=`
@media (max-width:760px){
 #qn-tracker.fold .qx .qmodes,#qn-tracker.fold .qx .qbus{display:none}
 #tour-stamp{padding:6px 10px 6px 6px;gap:8px}
 #tour-stamp .ts-seal{width:54px;height:54px}
 #tour-stamp .ts-seal b{font-size:11px}#tour-stamp .ts-seal em{display:none}
 #tour-stamp .ts-txt>span{display:none}
 #tour-stamp .ts-txt b{font-size:15px}
 #tour-stamp{bottom:calc(200px + env(safe-area-inset-bottom,0px))}
 body:not(.ui-menu) #hud.ui-folded .ui-quick{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}
 body:not(.ui-menu) #hud.ui-folded .ui-quick::-webkit-scrollbar{display:none}
 body:not(.ui-menu) #hud.ui-folded .ui-quick button{flex:0 0 auto;white-space:nowrap}
}`;document.head.appendChild(st);}
function boot(){G=window.__g;T=window.THREE;if(!G||!T||!G.NAMED||!G.P||!G.P.obj)return setTimeout(boot,300);
  V=new T.Vector3();WS=new T.Vector3();
  // 건물 이름: 상한 + 다른 건물 뒤면 가림
  for(const b of G.NAMED){const s=b.labelS;if(!s)continue;attach(s,false);if(s.material){s.material.depthTest=true;}}
  for(const s of G.STOPS||[])if(s.label)attach(s.label,false);
  // 모듈들이 만드는 글씨판(G.makeLabel)
  if(G.makeLabel&&!G.makeLabel.plWrap){const mk=G.makeLabel;const w=function(){return attach(mk.apply(this,arguments),false);};w.plWrap=1;G.makeLabel=w;}
  // 내 이름표(역할, 칭호가 바뀌면 새로 만들어짐) — 가끔 훑기
  const scanMe=()=>{try{for(const c of G.P.obj.children)if(c.isSprite)attach(c,true);}catch(e){}};scanMe();setInterval(scanMe,1000);
  css();
  window.Polish={CAP,attach,on:true};}
boot();
})();
