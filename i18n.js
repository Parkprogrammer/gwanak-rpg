/* 언어 전환 (i18n.js): 화면 오른쪽 아래 버튼으로 한국어/English를 바꾼다.
   본체와 모듈 코드는 그대로 두고, 화면에 나오는 글자를 사전(i18n-en.js)으로 바꿔 끼운다.
   - DOM 글자와 title, aria-label, placeholder: MutationObserver로 생길 때마다 번역
   - 캔버스 글자(이름표, 지도 라벨): CanvasRenderingContext2D.fillText/strokeText/measureText 감싸기
   - alert/confirm/prompt, 문서 제목
   사전 찾는 순서: 통째로 → 숫자를 {#}로 바꾼 틀 → ", ", " | ", " / ", 줄바꿈으로 나눈 조각별. 사전에 없으면 한국어 그대로 둔다.
   언어는 ?lang=en|ko 또는 localStorage 'gwanak-lang'. 바꾸면 새로고침한다(모듈들이 처음에 글자를 만들어 두기 때문).
   외부 API: window.I18N = {lang, set(l), t(s), L(ko,en), data(obj), add(dict), pairsOf(obj)} (아래 「콘텐츠를 만들 때」 참고) */
(function(){
"use strict";
var KEY="gwanak-lang";
var qs=new URLSearchParams(location.search);var q=qs.get("lang");
var lang=q||(function(){try{return localStorage.getItem(KEY);}catch(e){return null;}})()||"ko";
if(lang!=="en")lang="ko";
if(q){try{localStorage.setItem(KEY,lang);}catch(e){}}
document.documentElement.lang=lang;

/* 영어 사전 파일(합 약 2.6MB, 압축 전송 약 1MB)은 English를 고른 사람만 받는다. 한국어판은 요청조차 하지 않는다(tools/loadsize.js가 검사).
   배포 때 index.html의 i18n.js?v=<해시>가 붙으므로 같은 ?v= 를 사전 주소에도 붙여 서비스 워커 'cache' 경로(버전별 캐시)로 받게 한다 */
var V=(function(){try{var s=document.currentScript&&document.currentScript.src,m=s&&/[?&]v=([^&#]+)/.exec(s);return m?"?v="+m[1]:"";}catch(e){return "";}})();
var FILES=["i18n-en.js","i18n-en-2.js"];
var I18N=window.I18N={lang:lang,t:function(s){return s;},files:FILES.map(function(f){return f+V;}),
  set:function(l){try{localStorage.setItem(KEY,l);}catch(e){}
    var go=function(){var u=new URL(location.href);u.searchParams.delete("lang");location.replace(u.toString());};
    /* 한국어판에서 English로 바꿀 때: 사전을 먼저 받아 두고(버튼에 진행 표시) 새로고침한다. 새로고침 뒤에는 캐시에서 바로 읽힌다 */
    if(l==="en"&&lang!=="en"&&window.fetch&&window.Promise){
      var b=document.getElementById("langToggle");if(b){b.disabled=true;b.textContent="Loading English…";b.style.opacity=".8";}
      var done=false,fin=function(){if(!done){done=true;go();}};setTimeout(fin,20000);
      Promise.all(I18N.files.map(function(f){return fetch(f).then(function(r){return r.ok?r.text():null;});})).then(fin,fin);return;}
    go();}};

/* 언어 버튼: 어느 화면에서든 오른쪽 아래 */
function addToggle(){
  if(document.getElementById("langToggle"))return;
  var b=document.createElement("button");b.type="button";b.id="langToggle";
  b.textContent=lang==="en"?"한국어":"English";
  b.setAttribute("aria-label",lang==="en"?"한국어로 보기":"Switch to English");
  b.setAttribute("data-i18n-skip","1");
  b.style.cssText="position:fixed;right:10px;bottom:10px;z-index:2147483000;font:600 13px/1 system-ui,sans-serif;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,35,.85);color:#fff;cursor:pointer";
  b.onclick=function(){I18N.set(lang==="en"?"ko":"en");};
  document.body.appendChild(b);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addToggle);else addToggle();

/* 콘텐츠를 만들 때 영어를 같이 적는 방법 (사전과 따로 동기화할 필요 없음, CLAUDE.md 「영어판」)
   1) 코드 안 문구: I18N.L("한국어","English")
      한국어를 그대로 돌려준다(저장, 비교, id로 써도 안전). 영어판이면 이 짝을 사전에 넣어 화면에서 English로 바뀐다.
   2) 데이터(legends/*.json, campus-life.json, 몬스터, 아이템, 가게, 안내판 객체): 항목에 en 을 같이 둔다.
        {"n":"데자와 한 캔","d":"밀크티...","en":{"n":"Can of Dejawa","d":"Milk tea..."}}
        배열 필드는 같은 순서로: {"lines":["가","나"],"en":{"lines":["A","B"]}}
        항목이 한 문구뿐이면 en 을 글자로: {"n":"제1공학관","en":"Engineering Bldg 1"}
      불러온 쪽에서 I18N.data(obj)를 한 번 부르면 안쪽 어디에 있든 en 짝을 모두 사전에 넣는다(영어판일 때만, 한국어판은 아무것도 안 함).
   3) 묶음 사전: I18N.add({"한국어":"English", "{s}에게 말 걸기":"Talk to {s}"}) (i18n-en-2.js 처럼 따로 파일)
   검사: node tests/i18ncheck.js (영어 없는 새 한글 문구가 있으면 실패하고 목록을 보여 준다) */
var H0=/[가-힣]/;
var SLOTW=/\{(?![#s]\})[A-Za-z_][\w]*\}/g; // {name} {place} 같은 이름 자리는 {s}로
var PEND={};
I18N.add=function(o){if(!o)return;for(var k in o){var v=o[k];if(typeof k!=="string"||typeof v!=="string"||!v||(!H0.test(k)&&k.indexOf("{s}")<0))continue;PEND[k.trim().replace(SLOTW,"{s}")]=v.trim().replace(SLOTW,"{s}");}};
I18N.L=function(ko,en){if(lang==="en"&&typeof ko==="string"&&typeof en==="string"){var o={};o[ko]=en;I18N.add(o);}return ko;};
function pairs(ko,en,out){
  if(typeof ko==="string"&&typeof en==="string"){out[ko]=en;return;}
  if(Array.isArray(ko)&&Array.isArray(en)){for(var i=0;i<ko.length&&i<en.length;i++)pairs(ko[i],en[i],out);return;}
  if(ko&&en&&typeof ko==="object"&&typeof en==="object")for(var k in en)pairs(ko[k],en[k],out);
}
function collect(o,out,depth){
  if(!o||typeof o!=="object"||depth>12)return;
  if(Array.isArray(o)){for(var i=0;i<o.length;i++)collect(o[i],out,depth+1);return;}
  var en=o.en;
  if(typeof en==="string"){var main=typeof o.n==="string"?o.n:typeof o.name==="string"?o.name:null;if(main)out[main]=en;}
  else if(en&&typeof en==="object"&&!Array.isArray(en))pairs(o,en,out);
  for(var k in o)if(k!=="en")collect(o[k],out,depth+1);
}
I18N.pairsOf=function(o){var out={};collect(o,out,0);return out;};
I18N.data=function(o){if(lang==="en")I18N.add(I18N.pairsOf(o));return o;};

if(lang!=="en")return;
/* 영어 사전은 이 다음에 바로 읽는다. 사전 파일 끝에서 I18N._install()을 부른다.
   i18n-en.js 는 tools/i18n/build.js 생성물(다른 작업이 계속 늘린다), 손으로 쓴 큰 묶음은 i18n-en-2.js (I18N.add) */
document.write(I18N.files.map(function(f){return '<script src="'+f+'"><\/script>';}).join(""));

var H=/[가-힣]/;
var NUM=/\d+(?:[.,]\d+)*/g;
var cache=new Map();
var D=null;

function fill(tpl,nums){
  if(/\{\d\}/.test(tpl))return tpl.replace(/\{(\d)\}/g,function(m,i){var v=nums[+i-1];return v==null?"":v;});
  var i=0;return tpl.replace(/\{#\}/g,function(){var v=nums[i++];return v==null?"":v;});
}
/* {s}가 든 틀: "{s}에게 말 걸기" → "Talk to {s}". 잡힌 조각도 다시 번역한다 */
var PATS=[];
function compile(){
  PATS=[];
  for(var k in D){if(k.indexOf("{s}")<0)continue;
    var kinds=[];var re=k.replace(/[.*+?^$()|[\]\\]/g,"\\$&").replace(/\{(#|s)\}/g,function(m,c){kinds.push(c);return c==="#"?"(\\d+(?:[.,]\\d+)*)":"(.+?)";});
    PATS.push({re:new RegExp("^"+re+"$"),kinds:kinds,v:D[k],lit:k.replace(/\{(#|s)\}/g,"").length});}
  PATS.sort(function(a,b){return b.lit-a.lit;});
}
function pat(s){
  for(var i=0;i<PATS.length;i++){var p=PATS[i];var m=p.re.exec(s);if(!m)continue;
    var caps=[],ns=[],ss=[];
    for(var j=0;j<p.kinds.length;j++){var c=m[j+1];if(p.kinds[j]==="s"){c=tr(c);ss.push(c);}else ns.push(c);caps.push(c);}
    var v=p.v,out;
    if(/\{\d\}/.test(v))out=v.replace(/\{(\d)\}/g,function(x,n){return caps[+n-1]==null?"":caps[+n-1];});
    else{var a=0,b=0;out=v.replace(/\{(#|s)\}/g,function(x,c){return c==="#"?(ns[a++]||""):(ss[b++]||"");});}
    /* 맞는 틀이 여럿이면 한글이 실제로 줄어드는 첫 틀을 쓴다 */
    if(hangulCount(out)<hangulCount(s))return out;}
  return null;
}
function one0(s){
  if(Object.prototype.hasOwnProperty.call(D,s))return D[s];
  var nums=s.match(NUM);
  if(nums){var k=s.replace(NUM,"{#}");if(Object.prototype.hasOwnProperty.call(D,k))return fill(D[k],nums);}
  return null;
}
function hangulCount(x){var n=0;for(var i=0;i<x.length;i++){var c=x.charCodeAt(i);if(c>=0xac00&&c<=0xd7a3)n++;}return n;}
/* 통째로/숫자 틀 → 앞뒤 기호(이모지 등) 떼고 → 구분자로 나눈 조각별 → {s} 틀. 한글이 가장 적게 남는 쪽을 쓴다 */
function core(c){
  var r=one0(c);if(r!=null)return r;
  var pm=c.match(/^([^가-힣A-Za-z0-9"'“‘(\[「]+)([\s\S]+)$/);
  var best=c,bh=hangulCount(c);
  if(pm&&H.test(pm[2])){var x=core(pm[2]);if(x!==pm[2]){if(!H.test(x))return pm[1]+x;best=pm[1]+x;bh=hangulCount(best);}}
  var parts=c.split(/(\n|\s+, \s+|\s*\|\s*|\s+\/\s+)/);
  if(parts.length>1){var pr=parts.map(function(p,i){if(i%2)return p;var t=p.trim();if(!t||!H.test(t))return p;return p.replace(t,core(t));}).join("");var ph=hangulCount(pr);if(ph<bh){best=pr;bh=ph;}}
  if(bh>0){var q=pat(c);if(q!=null){var qh=hangulCount(q);if(qh<bh){best=q;bh=qh;}}}
  // 조립된 문장 보조: 쉼표 목록, 앞쪽 시간, 숫자, 뒤쪽 괄호를 떼어 따로 번역 (강좌명 목록 등)
  if(bh>0&&c.length<600){
    var alt=[];
    var cs=c.split(/(,\s+)/);if(cs.length>1)alt.push(cs.map(function(p,i){return i%2?p:core(p);}).join(""));
    var nm=c.match(/^([\d][\d:~\-–.\/ ]*\s+)([\s\S]*[가-힣][\s\S]*)$/);if(nm)alt.push(nm[1]+core(nm[2]));
    var ds=c.split(/(\s+\d[\d.,\/]*(?:\s?k?m)?:?(?=\s|$))/);if(ds.length>1)alt.push(ds.map(function(p,i){if(i%2)return p.replace(/(\d)(k?m)$/,"$1 $2");var t=p.trim();return t&&H.test(t)?p.replace(t,core(t)):p;}).join(""));
    var bm=c.match(/^([\s\S]*?[가-힣][\s\S]*?)(\s*)\(([^()]*)\)([.,:;!?]?)$/);if(bm)alt.push(core(bm[1])+(bm[2]||" ")+"("+core(bm[3])+")"+bm[4]);
    for(var ai=0;ai<alt.length;ai++){var ah=hangulCount(alt[ai]);if(ah<bh){best=alt[ai];bh=ah;}}
  }
  return best;
}
function tr(s){
  if(typeof s!=="string"||!H.test(s)||!D)return s;
  var c=cache.get(s);if(c!==undefined)return c;
  var m=s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  var out=m[1]+core(m[2])+m[3];
  if(cache.size>20000)cache.clear();cache.set(s,out);return out;
}
I18N.t=tr;

var ATTRS=["title","aria-label","placeholder","alt"];
function skip(el){return !el||el.closest&&el.closest("script,style,textarea,[contenteditable],[data-i18n-skip]");}
function doText(n){var v=n.nodeValue;if(!H.test(v))return;var el=n.parentElement;if(skip(el))return;var t=tr(v);if(t!==v)n.nodeValue=t;}
function doAttrs(el){
  if(el.nodeType!==1||skip(el))return;
  for(var i=0;i<ATTRS.length;i++){var a=el.getAttribute(ATTRS[i]);if(a&&H.test(a)){var t=tr(a);if(t!==a)el.setAttribute(ATTRS[i],t);}}
  if(el.tagName==="INPUT"&&(el.type==="button"||el.type==="submit")&&H.test(el.value))el.value=tr(el.value);
}
function walkAll(root){
  if(root.nodeType===3){doText(root);return;}
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(root.nodeType===1)doAttrs(root);
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);var n;
  while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doAttrs(n);}
}

var installed=false;
function flush(){var any=false,pat0=false;for(var k in PEND){D[k]=PEND[k];any=true;if(k.indexOf("{s}")>=0)pat0=true;}PEND={};if(any){cache.clear();if(pat0)compile();}}
I18N._install=function(){
  if(installed){flush();return;}installed=true;
  D=window.I18N_EN||{};for(var pk in PEND)D[pk]=PEND[pk];PEND={};compile();
  var add0=I18N.add;I18N.add=function(o){add0(o);flush();};
  /* ?i18ndebug=1: 못 바꾼 글자를 I18N.misses에 모은다 */
  if(qs.get("i18ndebug")){I18N.misses=new Map();var tr0=tr;tr=function(s){var r=tr0(s);if(r===s&&typeof s==="string"&&H.test(s)){var k=s.trim();I18N.misses.set(k,(I18N.misses.get(k)||0)+1);}return r;};I18N.t=tr;}
  /* 캔버스 글자 */
  var P=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;
  if(P){["fillText","strokeText","measureText"].forEach(function(fn){var o=P[fn];if(!o)return;P[fn]=function(t){if(typeof t==="string"&&H.test(t)&&!(this.canvas.getAttribute&&this.canvas.getAttribute("translate")==="no")){var a=Array.prototype.slice.call(arguments);a[0]=tr(t);return o.apply(this,a);}return o.apply(this,arguments);};});}
  /* 대화상자 */
  ["alert","confirm","prompt"].forEach(function(fn){var o=window[fn];if(!o)return;window[fn]=function(msg){var a=Array.prototype.slice.call(arguments);if(typeof msg==="string")a[0]=tr(msg);return o.apply(window,a);};});
  /* DOM */
  var mo=new MutationObserver(function(list){
    for(var i=0;i<list.length;i++){var r=list[i];
      if(r.type==="characterData")doText(r.target);
      else if(r.type==="attributes")doAttrs(r.target);
      else for(var j=0;j<r.addedNodes.length;j++)walkAll(r.addedNodes[j]);}
  });
  mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS.concat(["value"])});
  walkAll(document.documentElement);
  document.addEventListener("DOMContentLoaded",function(){walkAll(document.documentElement);});
};
})();
