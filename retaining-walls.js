/* 석축 자리 지형 고르기 (부팅 때). 메시, 충돌과 자세한 근거는 retaining-walls-build.js. ?rwall=0 끄기. window.RetainingWalls */
(function(){
"use strict";
const API=window.RetainingWalls={ready:false,stats:{sites:0,wallM:0,maxH:0,ms:0},sites:[]};
if(new URLSearchParams(location.search).get("rwall")==="0"){API.off=true;API.ready=true;return;}

// wall: 도로 가장자리 석축 선, close: 평지를 닫는 건물 쪽 꼭짓점, level: 위 평지 높이(x0에서), slope: 동쪽(+x)으로 1m당 오르는 높이.
// 동쪽 진입로 도로가 갈림길보다 1.7m 높아 주차면을 진입로 쪽으로 완만히 올린다. 한 평면이라 삼각형 보간과 어긋나지 않는다.
const SITES=[{id:"142-parking",dong:"142",level:109.47,x0:216,slope:.03,
  wall:[[211.45,598.6],[211.45,597],[210.45,592.4],[210.6,590],[212.45,588.15],[216,586.45],[220,585.45],[224,584.4],[226.3,583.35],[228.3,580.35],[230.4,577.2]],
  close:[[233.5,577.8],[230.1,599],[216.7,596.8],[216.45,598.6]],
  stallRun:[4,7]}];// 주차칸을 그리는 석축 마디 범위(갈림길 동쪽 진입로 쪽)

const PAD_IN=3.4,FACE_T=0.5,RAIL_IN=0.28;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=v=>Math.hypot(v[0],v[1]);
function sideOf(poly,pt){let o=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>pt[1])!==(b[1]>pt[1])&&pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
// 선을 한쪽으로 d만큼 민다(꺾이는 점은 두 마디 법선의 평균, 길이 보정).
function offsetLine(L,d,sgn){const out=[];for(let i=0;i<L.length;i++){const p=L[i],a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)];
    let n0=null,n1=null;if(i>0){const t=sub(p,a),l=len(t);n0=[-t[1]/l*sgn,t[0]/l*sgn];}if(i<L.length-1){const t=sub(b,p),l=len(t);n1=[-t[1]/l*sgn,t[0]/l*sgn];}
    let n=n0&&n1?[n0[0]+n1[0],n0[1]+n1[1]]:(n0||n1);const nl=len(n)||1;n=[n[0]/nl,n[1]/nl];const k=n0&&n1?1/Math.max(.5,n[0]*n0[0]+n[1]*n0[1]):1;
    out.push([p[0]+n[0]*d*k,p[1]+n[1]*d*k]);}return out;}
// 석축 안쪽이 어느 쪽인지 평지 다각형 안을 보고 정한다.
function innerSign(S){const W=S.wall,poly=W.concat(S.close),m=Math.floor(W.length/2),a=W[m-1],b=W[m],t=sub(b,a),l=len(t),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return sideOf(poly,[c[0]-t[1]/l*1.5,c[1]+t[0]/l*1.5])?1:-1;}
// 지형 칸이 굵어 석축 발치 바깥에 흙 쐐기가 남는다. 바깥 면을 도로 가장자리 쪽으로 0.45m 내밀어 덮는다(안쪽 선과 평지는 그대로).
for(const S of SITES){S.lv=(x)=>S.level+(x-S.x0)*S.slope;S.sgn=innerSign(S);const at=S.wall;S.innerLine=offsetLine(at,FACE_T,S.sgn);S.padLine=offsetLine(at,PAD_IN,S.sgn);S.wall=offsetLine(at,.45,-S.sgn);}
for(const S of SITES){
  (window.RoadSmoothPads=window.RoadSmoothPads||[]).push({name:"rwall-"+S.id,poly:S.padLine.concat(S.close.map(p=>p)),edge:.4,level:S.level,levelFn:x=>S.lv(x)});}
API.SITES=SITES;API.C={PAD_IN,FACE_T,RAIL_IN};API.sub=sub;API.len=len;
})();
