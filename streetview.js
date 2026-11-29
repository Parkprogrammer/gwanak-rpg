/* streetview.js — '실제 거리뷰 보기' (건물 그래픽 스레드, 2026-11-29)
   네이버 지도 API v3 공식 파노라마(naver.maps.Panorama)를 게임 위에 창으로 띄운다. 거리뷰 이미지를 게임 텍스처로 쓰거나
   저장, 본떠 모델링하지 않는다(약관). 네이버 화면 그대로, 네이버 로고, 저작권 표시를 가리지 않는다.
   켜는 법: config.js 에 window.NAVER_MAP_CLIENT_ID = "<네이버 클라우드 Maps Application 의 Client ID>";
     (콘솔에서 Web Dynamic Map 선택 + Web 서비스 URL 에 https://yj-yu.github.io 등록. 로컬 테스트는 http://localhost 도 등록)
   키가 없으면 아무것도 안 보인다. ?sv=0 으로 끔.
   좌표: campus.json 원점 126.951E 37.462N, x 동쪽, z 남쪽(m). 플레이어 위치 → 위경도, 카메라 방향 → pov.pan(북=0, 시계 방향). */
(function(){
"use strict";
const API=window.StreetView={enabled:false,open,close,toLatLng};
const ORIGIN=[126.951,37.462];
function toLatLng(x,z){const lat=ORIGIN[1]-z/111320;const lng=ORIGIN[0]+x/(111320*Math.cos(lat*Math.PI/180));return {lat,lng};}
const qs=new URLSearchParams(location.search);
let loading=null,box=null,pano=null;
function id(){return (window.NAVER_MAP_CLIENT_ID||"").trim();}
function loadSdk(){if(window.naver&&naver.maps&&naver.maps.Panorama)return Promise.resolve();if(loading)return loading;
  loading=new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId="+encodeURIComponent(id())+"&submodules=panorama";
    s.onload=()=>{const t0=Date.now();(function w(){if(window.naver&&naver.maps&&naver.maps.Panorama)res();else if(Date.now()-t0>8000)rej(new Error("panorama submodule"));else setTimeout(w,100);})();};
    s.onerror=()=>rej(new Error("sdk"));document.head.appendChild(s);});
  loading.catch(()=>{loading=null;});return loading;}
function heading(){const G=window.__g;if(!G||!G.camera)return 0;const v=new (window.THREE.Vector3)();G.camera.getWorldDirection(v);let a=Math.atan2(v.x,-v.z)*180/Math.PI;return (a+360)%360;}
function css(){if(document.getElementById("sv-css"))return;const st=document.createElement("style");st.id="sv-css";st.textContent=`
#sv-btn{position:fixed;left:12px;bottom:118px;z-index:30;font:600 13px 'IBM Plex Sans KR',sans-serif;background:rgba(27,39,51,.86);color:#f3ecd9;border:1px solid #f0b33a66;border-radius:10px;padding:7px 11px;cursor:pointer}
#sv-box{position:fixed;inset:6vh 6vw;z-index:60;background:#1b2733;border-radius:14px;box-shadow:0 10px 40px #0008;display:flex;flex-direction:column;overflow:hidden}
#sv-box header{display:flex;align-items:center;gap:8px;padding:8px 12px;color:#f3ecd9;font:600 14px 'IBM Plex Sans KR',sans-serif}
#sv-box header small{color:#c9c2b4;font-weight:400}#sv-box header button{margin-left:auto;background:#f0b33a;border:0;border-radius:8px;padding:5px 12px;font-weight:700;cursor:pointer}
#sv-pano{flex:1;background:#000}#sv-msg{color:#f3ecd9;padding:16px;font:14px 'IBM Plex Sans KR',sans-serif}
@media (max-width:760px){#sv-box{inset:0;border-radius:0}#sv-btn{bottom:170px}}`;document.head.appendChild(st);}
function open(){if(!API.enabled)return false;const G=window.__g;const x=G?G.P.x:0,z=G?G.P.z:0;const ll=toLatLng(x,z);css();
  if(!box){box=document.createElement("div");box.id="sv-box";box.innerHTML=`<header>🛣 실제 거리뷰 <small>네이버 지도 파노라마, 내 위치 근처의 실제 모습 (게임 화면과 별개)</small><button type="button">닫기</button></header><div id="sv-pano"></div>`;
    document.body.appendChild(box);box.querySelector("button").onclick=close;
    // 창이 열려 있는 동안 게임 키 입력이 새지 않게
    for(const ev of ["keydown","keyup"])box.addEventListener(ev,e=>{if(e.key==="Escape")close();e.stopPropagation();});}
  box.hidden=false;const el=box.querySelector("#sv-pano");
  loadSdk().then(()=>{const pos=new naver.maps.LatLng(ll.lat,ll.lng);const pov={pan:heading(),tilt:5,fov:100};
    if(!pano)pano=new naver.maps.Panorama(el,{position:pos,pov,aroundControl:true,zoomControl:true});else{pano.setPosition(pos);pano.setPov(pov);}
  }).catch(()=>{el.innerHTML=`<div id="sv-msg">네이버 지도 API를 불러오지 못했어요. Client ID와 Web 서비스 URL 등록(${location.origin})을 확인해 주세요.</div>`;});
  return true;}
function close(){if(box)box.hidden=true;}
function init(){if(!id()||qs.get("sv")==="0")return;API.enabled=true;css();
  const b=document.createElement("button");b.id="sv-btn";b.type="button";b.textContent="🛣 실제 거리뷰";b.title="네이버 지도 파노라마로 지금 위치의 실제 모습 보기";b.onclick=open;document.body.appendChild(b);}
// config.js 가 이 파일보다 늦게 읽혀도 되도록 __g 가 생긴 뒤에 확인
(function wait(n){if(window.__g)init();else if(n<400)setTimeout(()=>wait(n+1),100);})(0);
})();
