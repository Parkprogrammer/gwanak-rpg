/* 공대 테니스장 사이 고가 차도 (engineering-overpass.js, 2026-12-04)
   공대 테니스장 A와 B&C, 6·15 남북공동선언 기념공원 사이 차도는 곧은 한 경사로 오른다.
   roads.js가 노면을 두 끝 사이 직선 경사로 펴고(sports-pad.js의 SportsPads.overpass 선), 코트 바닥 고르기는 길 폭 안으로 번지지 않는다.
   그래서 길이 코트보다 최대 5m 높게 지나간다. 이 파일은 그 둑을 고가처럼 보이게 감싼다.
   - 길 양옆 곧은 선(포장 끝 바깥)에 콘크리트 옹벽, 9m마다 교각처럼 내민 기둥, 위에 콘크리트 난간과 쇠 손잡이.
   - 포장 끝과 옹벽 사이 빈 땅은 노면 높이 콘크리트 턱으로 덮는다(인도보다 살짝 낮아 겹치는 곳은 인도가 보인다).
   - 그리기 호출 1(정점색 한 묶음). 땅이 노면보다 0.5m 이상 낮은 곳에만 세운다.
   쉬는 틈에 읽는다(idle-mods.js). ?overpass=0 끄기. window.EngineeringOverpass.stats */
(function(){
"use strict";
const API=window.EngineeringOverpass=Object.assign(window.EngineeringOverpass||{},{ready:false,stats:{}});
if(new URLSearchParams(location.search).get("overpass")==="0"){API.off=true;API.ready=true;return;}

function build(G){
  const T=THREE,R=Roads,ov=window.SportsPads?.overpass;if(!ov){API.skipped="no line";return;}
  const A=ov.A,B=ov.B,dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
  const at=(s,d)=>[A[0]+ux*s+nx*d,A[1]+uz*s+nz*d];
  const ground=(x,z)=>Math.min(G.hAt(x,z),R.groundHeight?.(x,z)??G.hAt(x,z));
  const deckY=s=>{const p=at(s,0);return R.groundHeight?.(p[0],p[1])??G.hAt(p[0],p[1]);};
  const paved=(x,z)=>R.isRoad(x,z)||R.isSidewalk(x,z);
  // 포장 바깥 끝: 역마다 양쪽으로 훑어 가장 바깥을 찾고, 옹벽은 그보다 조금 밖 곧은 선에 둔다
  const STEP=2,S0=8,S1=L-4,stations=[];
  for(let s=S0;s<=S1+1e-6;s+=STEP)stations.push(s);
  let west=6,east=6;
  for(const s of stations)for(const side of [1,-1]){let far=0;for(let d=3;d<=13;d+=.25){const p=at(s,side*d);if(paved(p[0],p[1]))far=d;}
    if(far<12){if(side>0)west=Math.max(west,far);else east=Math.max(east,far);}}
  west+=.35;east+=.35;
  const W=.32,PARA=.95,RAIL=1.2;
  const P=[],N=[],C=[],I=[];
  const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const cWall=col(0xa7a39a),cPier=col(0x96928a),cCap=col(0xc4c0b6),cTop=col(0x9d998f),cRail=col(0x6c7277),cBand=col(0x85827b);
  function quad(a,b,c,d,n,cl){const k=P.length/3;P.push(...a,...b,...c,...d);for(let i=0;i<4;i++){N.push(...n);C.push(...cl);}I.push(k,k+1,k+2,k,k+2,k+3);}
  // 세로 면: 선 위 두 점(p0,p1), 아래 y0/y1, 위 t0/t1, 바깥 법선 방향 sgn
  function face(p0,p1,b0,b1,t0,t1,sgn,cl){const n=[nx*sgn,0,nz*sgn];
    if(sgn>0)quad([p0[0],b0,p0[1]],[p1[0],b1,p1[1]],[p1[0],t1,p1[1]],[p0[0],t0,p0[1]],n,cl);
    else quad([p1[0],b1,p1[1]],[p0[0],b0,p0[1]],[p0[0],t0,p0[1]],[p1[0],t1,p1[1]],n,cl);}
  function top(a0,a1,b0,b1,y0,y1,yb0,yb1,cl){// a: 안쪽 선, b: 바깥 선(같은 높이 띠)
    const v=[[a0[0],y0,a0[1]],[a1[0],y1,a1[1]],[b1[0],yb1,b1[1]],[b0[0],yb0,b0[1]]];
    const e1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],e2=[v[3][0]-v[0][0],v[3][1]-v[0][1],v[3][2]-v[0][2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];if(n[1]<0){n=n.map(x=>-x);v.reverse();}
    const l=Math.hypot(...n)||1;quad(v[0],v[1],v[2],v[3],n.map(x=>x/l),cl);}
  function box(cx,cy,cz,hw,hh,hd,cl){// 길 방향 축 상자: hw 옆(법선), hd 길이
    const p=(a,b,c)=>[cx+nx*a+ux*c,cy+b,cz+nz*a+uz*c];
    const fs=[[[1,0,0],[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]]],[[-1,0,0],[[-1,-1,1],[-1,-1,-1],[-1,1,-1],[-1,1,1]]],
      [[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(q=>q).reverse()],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]].reverse()],
      [[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].reverse()]];
    for(const [n,q] of fs){const wn=[nx*n[0]+ux*n[2],n[1],nz*n[0]+uz*n[2]];quad(...q.map(([a,b,c])=>p(a*hw,b*hh,c*hd)),wn,cl);}}
  let wallM=0,maxH=0,piers=0;
  for(const [side,off] of [[1,west],[-1,east]]){
    const sgn=side;
    // 역마다 높이
    const H=stations.map(s=>{const y=deckY(s);let g=1e9;for(const d of [.2,1,2,3]){const p=at(s,side*(off+d));g=Math.min(g,ground(p[0],p[1]));}return {s,y,g};});
    const need=h=>h.y-h.g>.5;
    for(let i=0;i+1<H.length;i++){
      const h0=H[i],h1=H[i+1];if(!need(h0)&&!need(h1))continue;
      const o0=at(h0.s,side*off),o1=at(h1.s,side*off),i0=at(h0.s,side*(off-W)),i1=at(h1.s,side*(off-W));
      const in0=at(h0.s,side*5.6),in1=at(h1.s,side*5.6);
      const top0=h0.y+PARA,top1=h1.y+PARA,bot0=Math.min(h0.g,h0.y)-1.6,bot1=Math.min(h1.g,h1.y)-1.6;
      face(o0,o1,bot0,bot1,top0,top1,sgn,cWall);                     // 바깥 옹벽
      face(o0,o1,top0-.32,top1-.32,top0-.18,top1-.18,sgn,cBand);     // 난간 밑 띠(그림자 선)
      face(i0,i1,h0.y-.05,h1.y-.05,top0,top1,-sgn,cWall);            // 난간 안쪽 면
      top(i0,i1,o0,o1,top0,top1,top0,top1,cCap);                     // 난간 갓돌
      top(in0,in1,i0,i1,h0.y+.02,h1.y+.02,h0.y+.02,h1.y+.02,cTop);  // 포장 끝에서 난간까지 콘크리트 턱
      // 쇠 손잡이
      const r0=at(h0.s,side*(off-W/2)),r1=at(h1.s,side*(off-W/2));
      top([r0[0]-nx*.04,r0[1]-nz*.04],[r1[0]-nx*.04,r1[1]-nz*.04],[r0[0]+nx*.04,r0[1]+nz*.04],[r1[0]+nx*.04,r1[1]+nz*.04],h0.y+RAIL,h1.y+RAIL,h0.y+RAIL,h1.y+RAIL,cRail);
      face([r0[0]+nx*.04*sgn,r0[1]+nz*.04*sgn],[r1[0]+nx*.04*sgn,r1[1]+nz*.04*sgn],top0,top1,h0.y+RAIL,h1.y+RAIL,sgn,cRail);
      face([r0[0]-nx*.04*sgn,r0[1]-nz*.04*sgn],[r1[0]-nx*.04*sgn,r1[1]-nz*.04*sgn],top0,top1,h0.y+RAIL,h1.y+RAIL,-sgn,cRail);
      wallM+=STEP;maxH=Math.max(maxH,h0.y-h0.g);
    }
    // 교각 기둥: 9m마다 옹벽 밖으로 내민 기둥과 머리
    for(let s=S0+4;s<=S1-2;s+=9){const y=deckY(s);const p=at(s,side*(off+.22));let g=1e9;for(const d of [.2,1,2]){const q=at(s,side*(off+d));g=Math.min(g,ground(q[0],q[1]));}
      if(y-g<1)continue;const bot=g-1.6,topY=y+PARA-.05;
      box(p[0],(bot+topY)/2,p[1],.24,(topY-bot)/2,.45,cPier);
      box(p[0]+nx*side*.08,y-.25,p[1]+nz*side*.08,.34,.22,.62,cCap);piers++;}
  }
  if(!I.length){API.stats={wallM:0};return;}
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(P,3));geo.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(C,3));geo.setIndex(I);geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);mesh.name="engineering-overpass";mesh.castShadow=mesh.receiveShadow=true;
  G.scene.add(mesh);API.mesh=mesh;
  API.stats={wallM,maxH:+maxH.toFixed(2),piers,west:+west.toFixed(2),east:+east.toFixed(2),tris:I.length/3};
}

const t0=performance.now();
function boot(){const G=window.__g;
  if(!G||!G.scene||!G.hAt||!window.THREE)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&performance.now()-t0<60000)return setTimeout(boot,400);
  if(!window.Roads||Roads.off||!Roads.isRoad){API.ready=true;API.skipped="roads off";return;}
  try{build(G);}catch(e){console.warn("[OVERPASS]",e);API.error=String(e&&e.stack||e);}
  API.ready=true;}
boot();
})();
