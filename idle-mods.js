/* 쉬는 틈에 읽는 모듈 (idle-mods.js): 첫 화면에 필요 없는 큰 놀이 모듈을 게임이 뜬 뒤 requestIdleCallback 때 차례로 읽는다(부하 줄이기, tools/loadsize.js).
   목록은 index.html의 <script src="idle-mods.js" data-idle="a.js b.js"> 에 적힌 순서 그대로(앞 모듈을 빌려 쓰는 것은 뒤에).
   넣어도 되는 모듈: PlayKit.ready나 boot() 되풀이로 window.__g를 기다리는 것, 다른 모듈이 T(()=>X.f()) 처럼 없을 때를 견디며 부르는 것,
   RPG.init 고리에 기대지 않는 것. 저장은 RPGSave.register(나중에 등록해도 받아 둔 값을 넣어 줌)나 자기 localStorage.
   배포 때 붙는 ?v=<해시>를 이 파일 주소에서 읽어 같은 값으로 요청한다(서비스 워커 cache 경로, sw.js가 미리 받기에도 넣음).
   외부 API: window.IdleMods = {list, done[], ready(fn)} */
(function(){
"use strict";
var me=document.currentScript;
var list=((me&&me.getAttribute("data-idle"))||"").split(/\s+/).filter(Boolean);
var V=(function(){try{var m=me&&/[?&]v=([^&#]+)/.exec(me.src);return m?"?v="+m[1]:"";}catch(e){return "";}})();
var done=[],waiters=[],started=false,finished=false;
function idle(fn,t){if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:t||3000});else setTimeout(fn,200);}
function finish(){finished=true;var w=waiters;waiters=[];w.forEach(function(f){try{f();}catch(e){console.warn("IdleMods ready",e);}});}
/* 한 번에 모두 붙이면 휴대폰에서 BuildQueue 3D 빌드와 겹쳐 메모리가 급등하므로, 휴대폰에서는 하나씩 간격을 두고 순서대로 읽는다 */
var MOB=Math.min(window.innerWidth||9999,window.innerHeight||9999)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
function next(){if(!list.length){finish();return;}
  if(MOB){var idx=0;(function step(){if(idx>=list.length){finish();return;}
    var bq=window.BuildQueue;if(bq&&bq.pending>6&&idx===0){setTimeout(step,600);return;}
    var f=list[idx++],s=document.createElement("script");s.src=f+V;s.async=false;
    s.onload=function(){done.push(f);setTimeout(step,140);};
    s.onerror=function(){console.warn("IdleMods load fail",f);setTimeout(step,140);};
    document.head.appendChild(s);})();return;}
  var left=list.length;
  list.forEach(function(f){var s=document.createElement("script");s.src=f+V;s.async=false;
    s.onload=function(){done.push(f);if(--left===0)finish();};
    s.onerror=function(){console.warn("IdleMods load fail",f);if(--left===0)finish();};
    document.head.appendChild(s);});}
function start(){if(started)return;started=true;idle(next,4000);}
/* 게임이 뜨면 데스크톱은 1.5초, 휴대폰은 3.2초 뒤부터. 혹시 안 떠도 40초 뒤에는 읽는다 */
(function wait(n){if(window.__g){setTimeout(start,MOB?3200:1500);return;}if(n>80){start();return;}setTimeout(function(){wait(n+1);},500);})(0);
window.IdleMods={list:list.slice(),done:done,ready:function(fn){if(finished)fn();else waiters.push(fn);},start:start};
})();
