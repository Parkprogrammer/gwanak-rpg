/* 하늘 놀이 window.AirRides: 관악 열기구와 능선 패러글라이딩.
   - 열기구: 버들골 풀밭에 매어 둔 열기구. 버너(Space)로 데우고 밸브(C/Ctrl)로 식힌다. 방향키로는 못 돈다.
     높이마다 바람 방향이 달라서, 고도를 골라 바람을 갈아타는 것이 조종이다. 과녁(자하연, 정문 등)에
     마커 주머니(F)를 떨어뜨려 거리 기록을 낸다(실제 열기구 대회의 마커 던지기를 빌린 놀이).
   - 패러글라이딩: 캠퍼스 둘레 가장 높은 능선의 가상 활공장에서 이륙. A/D 선회, W 가속, S 브레이크.
     새가 맴도는 상승기류 기둥에 들어가면 뜬다. 내려앉으면 끝.
   혼자 하는 탈것이다(멀티플레이 동기화 없음). 물리는 그리기 직전 고리에서 실제 시간으로 돌고, 일시정지면 멈춘다.
   테스트: tests/airridestest.js. 끄기: ?air=0 */
(function(){
"use strict";
if(new URLSearchParams(location.search).get("air")==="0")return;
const L=(k,e)=>window.I18N?I18N.L(k,e):k;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const TAU=Math.PI*2;
const SAVE="gwanak-air-v1";
let G=null,T=null;
const REC=(()=>{try{return Object.assign({flights:0,glides:0,bestMark:null,bestGlide:0,bestGlideT:0,thermals:0},JSON.parse(localStorage.getItem(SAVE)||"{}"));}catch(_){return {flights:0,glides:0,bestMark:null,bestGlide:0,bestGlideT:0,thermals:0};}})();
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(REC));}catch(_){}};
const xp=(n,why)=>{try{window.RPG._.xp(n,why);}catch(_){}};
const toast=m=>{try{G.toast(m);}catch(_){}};

// ───────── 상태 ─────────
const A={mode:null,x:0,y:0,z:0,yaw:0,vx:0,vy:0,vz:0,v:0,roll:0,heat:.45,burn:0,landed:true,onRoof:false,t:0,markers:3,dist:0,thermalIn:false,thermals:0,endT:0,camYaw:0,startX:0,startZ:0};
const IN={burn:false,vent:false,left:false,right:false,up:false,down:false};
const SITE={balloon:null,glide:null,center:[100,0],targets:[]};
let M=null; // 메시 모음
let target=null,marks=[];

// ───────── 지형 도우미 ─────────
const ground=(x,z)=>{try{return G.hAt(x,z);}catch(_){return 0;}};
function roofAt(x,z){try{const b=G.buildingAt(x,z);return b&&Number.isFinite(b.top)?b.top:null;}catch(_){return null;}}
function floorAt(x,z){const g=ground(x,z),r=roofAt(x,z);return r!=null&&r>g?r:g;}
function centroid(p){let x=0,z=0;for(const q of p){x+=q[0];z+=q[1];}return [x/p.length,z/p.length];}
function posOf(o){if(!o)return null;if(Array.isArray(o)&&o.length>=2&&typeof o[0]==="number")return [o[0],o[1]];
  if(Array.isArray(o.c))return [o.c[0],o.c[1]];if(Number.isFinite(o.x)&&Number.isFinite(o.z))return [o.x,o.z];if(Array.isArray(o.p)&&o.p.length)return centroid(o.p);return null;}
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

function pickSites(){
  const D=G.D,[x0,z0,x1,z1]=D.bounds;
  const bud=G.BUDLE&&G.BUDLE.p?centroid(G.BUDLE.p):[440,420];
  // 버들골 가운데에서 가장 가까운 건물 없는 평지
  let best=null;for(let r=0;r<=60&&!best;r+=6)for(let i=0;i<Math.max(1,r);i++){const a=i/Math.max(1,r)*TAU,x=bud[0]+Math.cos(a)*r,z=bud[1]+Math.sin(a)*r;
    if(roofAt(x,z)!=null)continue;const g=ground(x,z);if(Math.abs(ground(x+6,z)-g)<1.2&&Math.abs(ground(x,z+6)-g)<1.2){best=[x,z];break;}}
  SITE.balloon=best||bud;
  const gate=G.GATE||[-238,-398];SITE.center=[(gate[0]+bud[0])/2,(gate[1]+bud[1])/2];
  // 활공장: 캠퍼스 가운데에서 1.3km 안 가장 높은 곳(건물 없는 곳)
  let hi=null;for(let x=Math.max(x0+40,SITE.center[0]-1300);x<Math.min(x1-40,SITE.center[0]+1300);x+=25)for(let z=Math.max(z0+40,SITE.center[1]-1300);z<Math.min(z1-40,SITE.center[1]+1300);z+=25){
    if(Math.hypot(x-SITE.center[0],z-SITE.center[1])>1300||roofAt(x,z)!=null)continue;const h=ground(x,z);if(!hi||h>hi[2])hi=[x,z,h];}
  SITE.glide=hi?[hi[0],hi[1]]:[SITE.center[0]+600,SITE.center[1]+600];
  // 과녁 후보
  const T0=[[L("자하연","Jahayeon Pond"),G.JAHA&&G.JAHA.p?centroid(G.JAHA.p):null],[L("정문","Main Gate"),gate],[L("중앙도서관","Central Library"),posOf(G.LIB)],[L("학생회관","Student Center"),posOf(G.SU)],[L("행정관","Administration Bldg"),posOf(G.ADMIN)]];
  SITE.targets=T0.filter(t=>t[1]&&Number.isFinite(t[1][0])&&Math.hypot(t[1][0]-SITE.balloon[0],t[1][1]-SITE.balloon[1])>60).map(([n,p])=>({n,p}));
  // 상승기류: 건물 없는 열린 곳 6군데(날마다 같은 자리)
  const R=rng(9137);SITE.thermals=[];let guard=0;
  while(SITE.thermals.length<6&&guard++<400){const a=R()*TAU,r=200+R()*900,x=SITE.glide[0]+(SITE.center[0]-SITE.glide[0])*R()*.9+Math.cos(a)*r*.35,z=SITE.glide[1]+(SITE.center[1]-SITE.glide[1])*R()*.9+Math.sin(a)*r*.35;
    if(x<x0+50||x>x1-50||z<z0+50||z>z1-50||roofAt(x,z)!=null)continue;if(SITE.thermals.some(t=>Math.hypot(t.x-x,t.z-z)<160))continue;
    SITE.thermals.push({x,z,r:24+R()*10,lift:2.6+R()*1.2,ph:R()*TAU});}
}

// ───────── 바람: 높이마다 다른 방향 ─────────
function dayKey(){try{return G.dayIdx?G.dayIdx():0;}catch(_){return 0;}}
const LAYERS=[{top:40,spd:1.6,off:0},{top:120,spd:3.4,off:2.1},{top:1e9,spd:5.2,off:4.1}];
function layerDir(i){const base=(dayKey()*2.399+.7)%TAU;return base+LAYERS[i].off+Math.sin(performance.now()/90000+i)*.25;}
function windAt(x,z,agl){
  // 층 사이 20m는 부드럽게 섞는다
  let w=[0,0,0];const b0=LAYERS[0].top,b1=LAYERS[1].top;
  if(agl<b0-10)w=[1,0,0];else if(agl<b0+10){const k=(agl-(b0-10))/20;w=[1-k,k,0];}
  else if(agl<b1-10)w=[0,1,0];else if(agl<b1+10){const k=(agl-(b1-10))/20;w=[0,1-k,k];}else w=[0,0,1];
  let wx=0,wz=0;for(let i=0;i<3;i++)if(w[i]){const a=layerDir(i);wx+=Math.sin(a)*LAYERS[i].spd*w[i];wz+=Math.cos(a)*LAYERS[i].spd*w[i];}
  // 캠퍼스 밖으로 멀리 가면 되돌림 바람
  const dx=SITE.center[0]-x,dz=SITE.center[1]-z,d=Math.hypot(dx,dz);
  if(d>1100){const k=Math.min(4,(d-1100)*.02);wx+=dx/d*k;wz+=dz/d*k;}
  return [wx,wz];
}

// ───────── 메시 ─────────
function stripeColors(geo,fn){const g=geo.index?geo.toNonIndexed():geo;const p=g.attributes.position,c=new Float32Array(p.count*3),col=new T.Color();
  for(let i=0;i<p.count;i+=3){const cx=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,cy=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,cz=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;col.set(fn(cx,cy,cz));for(let j=0;j<3;j++){c[(i+j)*3]=col.r;c[(i+j)*3+1]=col.g;c[(i+j)*3+2]=col.b;}}
  g.setAttribute("color",new T.BufferAttribute(c,3));g.computeVertexNormals();return g;}
function makeBalloon(){
  const root=new T.Group();root.name="air-balloon";
  const prof=[[1.1,0],[2.4,1.8],[4.8,4.6],[6.6,8],[7.1,10.6],[6.6,13.2],[5.1,15.3],[2.8,16.7],[.01,17.2]].map(p=>new T.Vector2(p[0],p[1]));
  const COLS=[0xe8553f,0xf3c447,0x2f7dc4,0xf4efe6];
  const env=new T.Mesh(stripeColors(new T.LatheGeometry(prof,16),(x,y,z)=>{const gore=Math.floor(((Math.atan2(z,x)+TAU)%TAU)/(TAU/16));return y>15.2?0xf4efe6:COLS[gore%4];}),
    new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  env.position.y=3.3;env.castShadow=true;root.add(env);
  const wicker=new T.MeshLambertMaterial({color:0x8a5a32});
  const basket=new T.Mesh(new T.BoxGeometry(1.7,1.1,1.7),wicker);basket.position.y=.55;basket.castShadow=true;root.add(basket);
  const frame=new T.Mesh(new T.BoxGeometry(1.1,.18,1.1),new T.MeshLambertMaterial({color:0x3a3f46}));frame.position.y=2.55;root.add(frame);
  const flame=new T.Mesh(new T.ConeGeometry(.32,1.3,8),new T.MeshBasicMaterial({color:0xffa630,transparent:true,opacity:.85,depthWrite:false}));flame.position.y=3.2;flame.visible=false;root.add(flame);
  const lp=[];for(const sx of [-1,1])for(const sz of [-1,1]){lp.push(sx*.8,1.1,sz*.8,sx*.5,2.55,sz*.5,sx*.5,2.55,sz*.5,sx*1.15,3.35,sz*1.15);}
  const lg=new T.BufferGeometry();lg.setAttribute("position",new T.Float32BufferAttribute(lp,3));
  root.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x2a2a2a})));
  return {root,flame,env};
}
function makeGlider(){
  const root=new T.Group();root.name="air-glider";
  const R0=6.2,cyl=new T.CylinderGeometry(R0,R0,2.4,14,1,true,-1.05,2.1);cyl.rotateX(-Math.PI/2);
  const wing=new T.Mesh(stripeColors(cyl,(x)=>{const k=Math.floor((x+R0)/1.3);return k%2?0x18a5a0:0xf6f1e4;}),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  wing.position.y=.4;root.add(wing);
  const lp=[];for(let i=0;i<=6;i++){const th=-1.05+2.1*i/6,x=R0*Math.sin(th),y=R0*Math.cos(th)+.4;lp.push(0,.2,0,x,y,.8,0,.2,0,x,y,-.8);}
  const lg=new T.BufferGeometry();lg.setAttribute("position",new T.Float32BufferAttribute(lp,3));
  root.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x444444,transparent:true,opacity:.7})));
  return {root,wing};
}
function makeTarget(){
  const g=new T.Group();g.name="air-target";
  const mat=new T.MeshBasicMaterial({color:0xff3b3b,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide});
  const ring=new T.Mesh(new T.RingGeometry(7,9,40),mat);ring.rotation.x=-Math.PI/2;g.add(ring);
  const bar=new T.BoxGeometry(14,.1,1.6);const c1=new T.Mesh(bar,mat);c1.rotation.y=Math.PI/4;const c2=new T.Mesh(bar,mat);c2.rotation.y=-Math.PI/4;g.add(c1,c2);
  const beam=new T.Mesh(new T.CylinderGeometry(.7,.7,90,8,1,true),new T.MeshBasicMaterial({color:0xff5a4a,transparent:true,opacity:.28,depthWrite:false}));beam.position.y=45;g.add(beam);
  g.visible=false;return g;
}
function makeThermals(){
  const g=new T.Group();g.name="air-thermals";g.visible=false;
  const colMat=new T.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:.07,depthWrite:false,side:T.DoubleSide});
  const birdGeo=(()=>{const a=new T.BoxGeometry(1.8,.08,.35);a.translate(.8,0,0);a.rotateZ(.25);const b=new T.BoxGeometry(1.8,.08,.35);b.translate(-.8,0,0);b.rotateZ(-.25);
    const pos=[...a.toNonIndexed().attributes.position.array,...b.toNonIndexed().attributes.position.array];const q=new T.BufferGeometry();q.setAttribute("position",new T.Float32BufferAttribute(pos,3));q.computeVertexNormals();return q;})();
  const birdMat=new T.MeshBasicMaterial({color:0x2b2622});
  for(const t of SITE.thermals){const gy=ground(t.x,t.z);
    const col=new T.Mesh(new T.CylinderGeometry(t.r*.7,t.r,220,12,1,true),colMat);col.position.set(t.x,gy+110,t.z);g.add(col);
    const birds=new T.Group();for(let i=0;i<2;i++){const b=new T.Mesh(birdGeo,birdMat);b.userData.i=i;birds.add(b);}birds.position.set(t.x,gy+70,t.z);t.birds=birds;g.add(birds);}
  return g;
}
function makeGlideSign(){
  const g=new T.Group();g.name="air-glide-site";
  const pole=new T.Mesh(new T.CylinderGeometry(.06,.06,4,6),new T.MeshLambertMaterial({color:0x777777}));pole.position.y=2;g.add(pole);
  const sock=new T.Mesh(new T.ConeGeometry(.35,1.6,8,1,true),new T.MeshLambertMaterial({color:0xff7a1a,side:T.DoubleSide}));sock.rotation.z=-Math.PI/2;sock.position.set(.8,3.7,0);g.add(sock);
  g.userData.sock=sock;return g;
}
function build(){
  M={balloon:makeBalloon(),glider:makeGlider(),target:makeTarget(),thermals:makeThermals(),site:makeGlideSign(),
    bag:new T.Mesh(new T.BoxGeometry(.4,.4,.4),new T.MeshLambertMaterial({color:0xffd23a}))};
  M.glider.root.visible=false;M.bag.visible=false;
  G.scene.add(M.balloon.root,M.glider.root,M.target,M.thermals,M.site,M.bag);
  parkBalloon();
  const gs=SITE.glide;M.site.position.set(gs[0]+3,ground(gs[0]+3,gs[1]),gs[1]);
}
function parkBalloon(){const [x,z]=SITE.balloon;A.parkY=ground(x,z);M.balloon.root.position.set(x,A.parkY,z);M.balloon.root.rotation.set(0,0,0);M.balloon.flame.visible=false;}

// ───────── 타기, 내리기 ─────────
function busy(){const P=G.P;return !!(P.inside||P.riding||window.Vehicles?.riding?.()||window.Taxi?.riding?.()||G.SM?.on);}
function begin(mode){
  if(!G||!M||A.mode)return false;
  if(busy()){toast(L("걸어서 온 뒤에 탈 수 있어요","Come here on foot to ride"));return false;}
  const P=G.P;P.mt=null;P.route=[];P.mtB=null;P.walkFlag=false;try{window.Move?.autorun?.(false);}catch(_){}
  for(const k in IN)IN[k]=false;
  Object.assign(A,{mode,t:0,vx:0,vy:0,vz:0,roll:0,landed:mode==="balloon",onRoof:false,markers:3,dist:0,thermalIn:false,thermals:0,endT:0});
  if(mode==="balloon"){const [x,z]=SITE.balloon;Object.assign(A,{x,z,y:ground(x,z),yaw:P.yaw||0,heat:.45});A.camYaw=A.yaw;pickTarget();REC.flights++;}
  else{const [x,z]=SITE.glide;const c=SITE.center;const yaw=Math.atan2(c[0]-x,c[1]-z);Object.assign(A,{x,z,y:ground(x,z)+2.2,yaw,v:9});A.camYaw=yaw;M.glider.root.visible=true;M.thermals.visible=true;REC.glides++;}
  A.startX=A.x;A.startZ=A.z;A.camInit=false;save();ui();
  document.body.classList.add("air-riding");
  return true;
}
function end(msg){
  if(!A.mode)return;const P=G.P,mode=A.mode;
  // 탄 자리 바로 옆 땅에 내려 준다
  let ex=A.x,ez=A.z;if(mode==="balloon"){const a=A.camYaw+Math.PI/2;for(const r of [2.6,4,6,9]){const x=A.x+Math.sin(a)*r,z=A.z+Math.cos(a)*r;if(roofAt(x,z)==null){ex=x;ez=z;break;}}}
  P.x=ex;P.z=ez;P.mt=null;P.route=[];
  A.mode=null;M.glider.root.visible=false;M.thermals.visible=false;M.target.visible=false;
  if(mode==="balloon")parkBalloon();
  document.body.classList.remove("air-riding");ui();if(msg)toast(msg);
}
function canLeave(){return A.mode==="balloon"&&A.landed&&!A.onRoof&&Math.abs(A.vy)<.6;}

function pickTarget(){
  const list=SITE.targets;if(!list.length){target=null;return;}
  target=list[Math.floor(Math.random()*list.length)];
  const [x,z]=target.p;M.target.position.set(x,ground(x,z)+.3,z);M.target.visible=true;
}
function dropMarker(){
  if(A.mode!=="balloon"||A.landed||A.markers<=0||!target)return;
  A.markers--;marks.push({x:A.x,y:A.y+.6,z:A.z,vx:A.vx,vy:Math.min(0,A.vy),vz:A.vz,t:0});
  M.bag.visible=true;ui();
}
function stepMarks(dt){
  for(const m of marks){if(m.done){m.t+=dt;continue;}
    m.vy-=9.8*dt;m.vx*=1-.2*dt;m.vz*=1-.2*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;
    const f=floorAt(m.x,m.z);if(m.y<=f){m.y=f+.2;m.done=true;m.t=0;scoreMark(m);}}
  const live=marks.filter(m=>!m.done||m.t<8);marks.length=0;marks.push(...live);
  const last=marks[marks.length-1];if(last){M.bag.visible=true;M.bag.position.set(last.x,last.y,last.z);}else M.bag.visible=false;
}
function scoreMark(m){
  if(!target)return;const d=Math.hypot(m.x-target.p[0],m.z-target.p[1]);const dm=Math.round(d*10)/10;
  let line;if(d<9){line=L("🎯 과녁 한가운데! {#}m","🎯 Bullseye! {#}m");xp(60,L("열기구 마커 명중","Balloon marker bullseye"));}
  else if(d<35){line=L("👏 가까워요 {#}m","👏 Close, {#}m");xp(25,L("열기구 마커","Balloon marker"));}
  else if(d<120)line=L("마커가 {#}m 떨어진 곳에 떨어졌어요","Marker landed {#}m away");
  else line=L("마커가 과녁에서 {#}m나 빗나갔어요. 바람 층을 먼저 골라 보세요","Marker missed by {#}m. Pick the right wind layer first");
  toast(line.replace("{#}",dm));
  if(REC.bestMark==null||d<REC.bestMark){REC.bestMark=dm;save();if(d<120)toast(L("🏅 마커 최고 기록 {#}m","🏅 New best marker {#}m").replace("{#}",dm));}
  if(A.markers<=0&&A.mode==="balloon")setTimeout(()=>{if(A.mode==="balloon"&&A.markers<=0)toast(L("마커를 다 던졌어요. 풀밭에 천천히 내려앉아 E로 내리세요","Out of markers. Settle on open ground and press E to step out"));},1500);
}

// ───────── 물리 ─────────
function stepBalloon(dt){
  // 버너는 데우고, 밸브는 식히고, 가만히 두면 천천히 식는다
  if(IN.burn)A.heat+=.32*dt;if(IN.vent)A.heat-=.45*dt;A.heat-=.022*dt;A.heat=clamp(A.heat,0,1);
  A.burn=IN.burn?1:Math.max(0,A.burn-dt*4);
  const lift=(A.heat-.5)*5.5;A.vy+=(lift-A.vy*.55)*dt;A.vy=clamp(A.vy,-5.5,5);
  const gy=ground(A.x,A.z),agl=A.y-gy;
  const [wx,wz]=A.landed?[0,0]:windAt(A.x,A.z,agl);
  A.vx+=(wx-A.vx)*Math.min(1,dt*.5);A.vz+=(wz-A.vz)*Math.min(1,dt*.5);
  // 높이 한도(정문 높이 기준 300m)
  const ceil=(A.parkY||0)+300;if(A.y>ceil&&A.vy>0)A.vy*=.5;
  let ny=A.y+A.vy*dt,nx=A.x,nz=A.z;
  if(!A.landed||A.vy>.15){nx=A.x+A.vx*dt;nz=A.z+A.vz*dt;}
  // 바구니보다 높은 건물 벽에 닿으면 옆으로는 못 간다
  const r=roofAt(nx,nz);if(r!=null&&r>ny&&roofAt(A.x,A.z)==null){nx=A.x;nz=A.z;A.vx*=.3;A.vz*=.3;}
  const f=floorAt(nx,nz);
  if(ny<=f){const hit=A.vy;ny=f;A.vy=Math.max(0,A.vy);
    if(!A.landed){A.landed=true;A.vx*=.2;A.vz*=.2;A.onRoof=roofAt(nx,nz)!=null&&roofAt(nx,nz)>=ground(nx,nz)+1;
      if(A.t>3){if(hit<-2.6)toast(L("쿵! 바구니가 세게 닿았어요. 내려앉기 전에 버너를 살짝 켜 보세요","Thump! Hard landing. Give the burner a short puff before touchdown"));
        else toast(A.onRoof?L("옥상에 내려앉았어요. 여기서는 못 내려요","Settled on a roof. You can't step out here"):L("사뿐히 내려앉았어요. E로 내리기","Soft landing. Press E to step out"));}}
  }else if(ny>f+.25)A.landed=false;
  A.dist+=Math.hypot(nx-A.x,nz-A.z);A.x=nx;A.y=ny;A.z=nz;
  // 보는 방향: A/D로 바구니를 돌려 둘러보기
  const look=(IN.right?1:0)-(IN.left?1:0)+joyX();A.camYaw-=look*1.1*dt;A.yaw=A.camYaw;
}
function joyX(){const j=G.joy;return j&&j.on?clamp(j.x,-1,1):0;}
function joyY(){const j=G.joy;return j&&j.on?clamp(-j.y,-1,1):0;}
function stepGlide(dt){
  const steer=clamp((IN.right?1:0)-(IN.left?1:0)+joyX(),-1,1),pace=clamp((IN.up?1:0)-(IN.down?1:0)+joyY(),-1,1);
  A.roll+=(steer*.5-A.roll)*Math.min(1,dt*2.5);
  A.yaw-=A.roll*1.25*dt;
  const tv=10+pace*(pace>0?3.5:2.8);A.v+=(tv-A.v)*Math.min(1,dt*1.2);
  const sink=1.05+Math.pow(A.v-9.5,2)*.045+Math.abs(A.roll)*1.4;
  const gy=ground(A.x,A.z),agl=A.y-gy;
  let up=0,inside=false;
  for(const t of SITE.thermals){const d=Math.hypot(A.x-t.x,A.z-t.z);if(d<t.r*2.2){const k=Math.exp(-Math.pow(d/t.r,2));up+=t.lift*k*clamp(1-(agl-200)/120,0,1);if(d<t.r)inside=true;}}
  if(inside&&!A.thermalIn){A.thermals++;toast(L("🦅 상승기류! 원을 그리며 올라타세요","🦅 Thermal! Circle to climb"));}
  A.thermalIn=inside;
  A.vy=up-sink;
  const [wx,wz]=windAt(A.x,A.z,agl);
  A.vx=Math.sin(A.yaw)*A.v+wx*.6;A.vz=Math.cos(A.yaw)*A.v+wz*.6;
  const nx=A.x+A.vx*dt,nz=A.z+A.vz*dt,ny=A.y+A.vy*dt;
  const r=roofAt(nx,nz);
  if(r!=null&&ny-1.3<r){A.endT=1;finishGlide(L("건물에 닿기 전에 급히 내려앉았어요. 다친 데는 없어요","You set down hard just short of a building. No harm done"));return;}
  const g2=ground(nx,nz);
  A.dist+=Math.hypot(nx-A.x,nz-A.z);A.x=nx;A.z=nz;A.y=ny;
  if(A.y-1.3<=g2){A.y=g2+1.3;finishGlide(A.v<8.5?L("플레어! 사뿐히 착지했어요","Flare! Soft touchdown"):L("착지! 다음엔 땅 가까이에서 S로 속도를 줄여 보세요","Touchdown! Next time hold S near the ground to flare"));}
}
function finishGlide(msg){
  const d=Math.round(A.dist),s=Math.round(A.t);
  if(d>REC.bestGlide){REC.bestGlide=d;}if(s>REC.bestGlideT)REC.bestGlideT=s;REC.thermals+=A.thermals;save();
  xp(Math.min(80,10+Math.round(d/40)+A.thermals*8),L("패러글라이딩","Paragliding"));
  end(msg+" "+L("{#}m 활공","{#}m glide").replace("{#}",d)+(A.thermals?", "+L("상승기류 {#}번","{#} thermals").replace("{#}",A.thermals):""));
}
function step(dt){
  if(!A.mode)return;
  if(G.P.inside||window.Vehicles?.riding?.()||window.Taxi?.riding?.()){end();return;}
  A.t+=dt;
  if(A.mode==="balloon")stepBalloon(dt);else stepGlide(dt);
  stepMarks(dt);
}

// ───────── 그리기 직전: 메시, 플레이어, 카메라 ─────────
const CAM={x:0,y:0,z:0,tx:0,ty:0,tz:0};
function pose(dt,cam){
  const P=G.P,o=P.obj,now=performance.now()/1000;
  // 둥둥 뜬 새 떼
  if(M.thermals.visible)for(const t of SITE.thermals){const a=now*.5+t.ph;t.birds.children.forEach((b,i)=>{const aa=a+i*Math.PI;b.position.set(Math.cos(aa)*t.r*.8,i*6,Math.sin(aa)*t.r*.8);b.rotation.y=-aa;b.rotation.z=Math.sin(now*6+i)*.25;});}
  if(M.site.userData.sock)M.site.userData.sock.rotation.y=Math.sin(now*.7)*.3;
  if(!A.mode){if(M.balloon.root.position.y===A.parkY){const flick=Math.sin(now*.9)>.985;M.balloon.flame.visible=flick;}return;}
  P.x=A.x;P.z=A.z;P.mt=null;P.route=[];
  if(A.mode==="balloon"){
    const b=M.balloon;b.root.position.set(A.x,A.y,A.z);b.root.rotation.set(Math.sin(now*.8)*.015,A.camYaw,Math.cos(now*.6)*.015);
    b.flame.visible=A.burn>.05;b.flame.scale.set(1,.6+A.burn*.8+Math.sin(now*40)*.1,1);
    if(o){o.visible=true;o.position.set(A.x,A.y+.15,A.z);o.rotation.set(0,A.camYaw,0);}
  }else{
    const g=M.glider;g.root.position.set(A.x,A.y,A.z);g.root.rotation.order="YXZ";g.root.rotation.set(.06,A.yaw,A.roll*.8);
    if(o){o.visible=true;o.position.set(A.x,A.y-1.4,A.z);o.rotation.set(0,A.yaw,0);}
  }
  // 따라가는 카메라
  const yaw=A.camYaw!=null&&A.mode==="balloon"?A.camYaw:A.yaw;
  const back=A.mode==="balloon"?26:13,hi=A.mode==="balloon"?9:4.5,fx=Math.sin(yaw),fz=Math.cos(yaw);
  let wx=A.x-fx*back,wz=A.z-fz*back,wy=A.y+hi;wy=Math.max(wy,ground(wx,wz)+2);
  const ty=A.mode==="balloon"?A.y+5:A.y+.5,tx=A.x+fx*6,tz=A.z+fz*6;
  if(!A.camInit){Object.assign(CAM,{x:wx,y:wy,z:wz,tx,ty,tz});A.camInit=true;}
  const k=Math.min(1,dt*4);CAM.x+=(wx-CAM.x)*k;CAM.y+=(wy-CAM.y)*k;CAM.z+=(wz-CAM.z)*k;CAM.tx+=(tx-CAM.tx)*k;CAM.ty+=(ty-CAM.ty)*k;CAM.tz+=(tz-CAM.tz)*k;
  cam.position.set(CAM.x,CAM.y,CAM.z);cam.lookAt(CAM.tx,CAM.ty,CAM.tz);
}

// ───────── 화면: HUD와 휴대폰 버튼 ─────────
function css(){const s=document.createElement("style");s.textContent=`
#air-hud{position:fixed;left:12px;bottom:calc(var(--hud-bar-h,62px) + 22px + env(safe-area-inset-bottom,0px));z-index:9;background:rgba(14,22,30,.78);color:#eef4f8;border-radius:12px;padding:8px 12px;font:13px/1.45 system-ui,sans-serif;min-width:220px;max-width:min(360px,70vw);pointer-events:none}
#air-hud b{color:#ffd27a}#air-hud .air-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
#air-hud .air-heat{display:inline-block;width:70px;height:7px;border-radius:4px;background:#33404c;vertical-align:middle;overflow:hidden}#air-hud .air-heat i{display:block;height:100%;background:linear-gradient(90deg,#f6b13a,#ff5a3a)}
#air-hud .air-w{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:8px;background:#26323d}#air-hud .air-w.on{background:#3d6b8c}
#air-hud .air-w span{display:inline-block;transition:transform .2s}
#air-btns{display:none;position:fixed;right:12px;bottom:calc(var(--hud-bar-h,62px) + 88px + env(safe-area-inset-bottom,0px));z-index:9;gap:6px;flex-direction:column}
body.touch.air-riding #air-btns{display:flex}#air-btns button{min-height:46px;min-width:76px;border-radius:12px;border:0;background:rgba(20,30,40,.82);color:#fff;font-size:15px;touch-action:none}
body.air-riding #vh-btn,body.air-riding #vh-special{display:none!important}`;document.head.appendChild(s);}
function buildUI(){css();
  const h=document.createElement("div");h.id="air-hud";h.hidden=true;document.body.appendChild(h);
  const b=document.createElement("div");b.id="air-btns";document.body.appendChild(b);
}
function hold(btn,key){btn.onpointerdown=e=>{e.preventDefault();try{btn.setPointerCapture(e.pointerId);}catch(_){}IN[key]=true;};btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>{IN[key]=false;};}
function ui(){
  const b=document.getElementById("air-btns");if(!b)return;b.innerHTML="";
  if(A.mode==="balloon"){
    for(const [k,t] of [["burn",L("🔥 버너","🔥 Burner")],["vent",L("💨 밸브","💨 Vent")]]){const x=document.createElement("button");x.type="button";x.textContent=t;hold(x,k);b.appendChild(x);}
    const m=document.createElement("button");m.type="button";m.textContent=L("🎯 마커","🎯 Marker");m.onclick=dropMarker;b.appendChild(m);
    const e=document.createElement("button");e.type="button";e.textContent=L("내리기","Step out");e.onclick=tryLeave;b.appendChild(e);
  }
  hud();
}
function arrow(dir){// 화면 기준(카메라가 바라보는 쪽이 위) 바람 화살표
  const rel=dir-(A.mode==="balloon"?A.camYaw:A.yaw);return `<span style="transform:rotate(${(-rel*180/Math.PI).toFixed(0)}deg)">⬆</span>`;}
let hudT=0;
function hud(){
  const h=document.getElementById("air-hud");if(!h)return;
  if(!A.mode){h.hidden=true;return;}h.hidden=false;
  const gy=ground(A.x,A.z),agl=Math.max(0,A.y-gy);
  if(A.mode==="balloon"){
    const li=agl<LAYERS[0].top?0:agl<LAYERS[1].top?1:2;
    const names=[L("낮은 바람","Low"),L("중간 바람","Mid"),L("높은 바람","High")];
    const ws=LAYERS.map((ly,i)=>`<span class="air-w${i===li?" on":""}">${arrow(layerDir(i))}${names[i]} ${ly.spd.toFixed(0)}m/s</span>`).join("");
    const td=target?Math.round(Math.hypot(target.p[0]-A.x,target.p[1]-A.z)):null;
    h.innerHTML=`<div class="air-row"><b>🎈 ${L("관악 열기구","Gwanak balloon")}</b> ${L("고도","Alt")} ${Math.round(agl)}m <span>${A.vy>=0?"▲":"▼"} ${Math.abs(A.vy).toFixed(1)}m/s</span> ${L("열","Heat")} <span class="air-heat"><i style="width:${Math.round(A.heat*100)}%"></i></span></div>`+
      `<div class="air-row">${ws}</div>`+
      (target?`<div class="air-row">🎯 ${target.n} ${td}m, ${L("마커","markers")} ${A.markers}/3</div>`:"")+
      `<div class="air-row" style="opacity:.8">${document.body.classList.contains("touch")?L("버너로 오르고 밸브로 내려요. 높이를 바꿔 바람을 고르세요","Burner up, vent down. Change height to pick a wind"):L("Space 버너, C 밸브, F 마커, A/D 둘러보기, E 내리기(땅에서)","Space burner, C vent, F marker, A/D look, E step out (on ground)")}</div>`;
  }else{
    h.innerHTML=`<div class="air-row"><b>🪂 ${L("능선 패러글라이딩","Ridge paragliding")}</b> ${L("고도","Alt")} ${Math.round(agl)}m ${L("속도","Speed")} ${Math.round(A.v*3.6)}km/h <span>${A.vy>=0?"▲":"▼"} ${Math.abs(A.vy).toFixed(1)}m/s</span></div>`+
      `<div class="air-row">${A.thermalIn?"🦅 "+L("상승기류 안","In a thermal"):L("새가 맴도는 곳이 상승기류예요","Birds circle where thermals rise")} , ${Math.round(A.dist)}m</div>`+
      `<div class="air-row" style="opacity:.8">${document.body.classList.contains("touch")?L("조이스틱 좌우 선회, 위 가속, 아래 브레이크","Stick left/right to turn, up speed, down brake"):L("A/D 선회, W 가속, S 브레이크(착지 직전 플레어)","A/D turn, W speed bar, S brake (flare before landing)")}</div>`;
  }
}
function tryLeave(){
  if(A.mode!=="balloon")return false;
  if(canLeave()){end(L("열기구에서 내렸어요. 풍선은 지상 팀이 버들골로 다시 가져가요","You step out. The ground crew takes the balloon back to Beodeulgol"));xp(15,L("열기구 비행","Balloon flight"));return true;}
  toast(A.onRoof?L("옥상에서는 못 내려요. 버너로 떠올라 풀밭으로 가 보세요","Not on a roof. Burn to lift off and find open ground"):L("땅에 완전히 내려앉은 뒤에 내릴 수 있어요","Settle on the ground first"));return false;
}

// ───────── 입력 ─────────
const KEYMAP={" ":"burn",c:"vent",control:"vent",a:"left",arrowleft:"left",d:"right",arrowright:"right",w:"up",arrowup:"up",s:"down",arrowdown:"down"};
function keyEv(e,down){
  if(!A.mode)return;const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.isContentEditable))return;
  const k=(e.key||"").toLowerCase();
  if(k in KEYMAP){IN[KEYMAP[k]]=down;e.stopImmediatePropagation();e.preventDefault();return;}
  if(!down)return;
  if(k==="f"){dropMarker();e.stopImmediatePropagation();e.preventDefault();return;}
  if(k==="e"||k==="v"){if(A.mode==="balloon")tryLeave();else toast(L("땅에 닿으면 저절로 내려요","You'll unclip once you touch down"));e.stopImmediatePropagation();e.preventDefault();}
}
addEventListener("keydown",e=>keyEv(e,true),true);addEventListener("keyup",e=>keyEv(e,false),true);
addEventListener("blur",()=>{for(const k in IN)IN[k]=false;});

// ───────── 타는 곳: E 고리와 안내 카드 ─────────
function nearSite(){
  if(!G||!M||A.mode||busy())return null;const P=G.P;
  if(Math.hypot(P.x-SITE.balloon[0],P.z-SITE.balloon[1])<13)return "balloon";
  if(Math.hypot(P.x-SITE.glide[0],P.z-SITE.glide[1])<14)return "glide";return null;
}
function openCard(where){
  const best=REC.bestMark!=null?`${REC.bestMark}m`:L("아직 없음","none yet");
  G.cardOpen("🎈 "+L("관악 하늘 놀이터","Gwanak sky rides"),where==="glide"?L("능선 활공장","Ridge launch"):L("버들골 열기구 계류장","Beodeulgol balloon field"),
    `<p>${L("열기구는 방향키가 없어요. 높이마다 바람 방향이 달라서, 버너와 밸브로 고도를 바꿔 원하는 바람을 갈아타는 것이 조종의 전부예요. 하늘에서 과녁을 찾아 마커 주머니를 떨어뜨려 보세요.","A balloon has no steering. Each height has its own wind, so you steer by changing altitude with the burner and vent. Find the target from the air and drop your marker bags.")}</p>`+
    `<p>${L("패러글라이더는 캠퍼스 둘레 가장 높은 능선에서 뛰어내려 천천히 미끄러져 내려와요. 새가 맴도는 상승기류를 타면 더 오래 날 수 있어요.","The paraglider launches from the highest ridge around campus and glides down. Ride the thermals where birds circle to stay up longer.")}</p>`+
    `<p style="opacity:.8">${L("비행 {#}번","{#} flights").replace("{#}",REC.flights)}, ${L("마커 최고","best marker")} ${best}, ${L("최장 활공","longest glide")} ${REC.bestGlide}m</p>`);
  G.act(L("🎈 열기구 타기","🎈 Ride the balloon"),()=>{G.closeCard();if(where!=="balloon"){warpTo(SITE.balloon);}begin("balloon");},true);
  G.act(L("🪂 패러글라이딩","🪂 Paraglide"),()=>{G.closeCard();if(where!=="glide"){warpTo(SITE.glide);toast(L("산악 셔틀을 타고 능선 활공장에 올라왔어요","The mountain shuttle drops you at the ridge launch"));}begin("glide");},true);
  G.act(L("닫기","Close"),()=>G.closeCard());
}
function warpTo(p){const P=G.P;P.x=p[0];P.z=p[1];P.mt=null;P.route=[];}
function wireHooks(){
  const WX=window.RPGX;if(!WX){setTimeout(wireHooks,300);return;}
  const bi=WX.interact,bh=WX.hint;
  WX.interact=(...a)=>{const w=nearSite();if(w){openCard(w);return true;}return bi?bi(...a):undefined;};
  WX.hint=(h,...a)=>{if(A.mode)return "";const w=nearSite();if(w)return `<kbd>E</kbd> ${w==="glide"?L("🪂 능선 활공장","🪂 Ridge launch"):L("🎈 열기구 타기","🎈 Balloon rides")}`;return bh?bh(h,...a):undefined;};
}

// ───────── 시작 ─────────
function init(g){
  G=g;T=window.THREE;pickSites();buildUI();build();wireHooks();
  const r=G.renderer;const orig=r.render.bind(r);let lt=performance.now();
  r.render=function(sc,cam){
    if(cam===G.camera){const now=performance.now(),rdt=Math.min(.1,(now-lt)/1000);lt=now;const dt=(G.speed||0)>0?rdt:0;
      try{step(dt);pose(rdt,cam);hudT+=rdt;if(A.mode&&hudT>.2){hudT=0;hud();}}catch(e){console.warn("AirRides",e);}}
    return orig(sc,cam);};
}
window.AirRides={riding:()=>!!A.mode,mode:()=>A.mode,begin,end,tryLeave,dropMarker,sites:()=>SITE,state:()=>({...A}),records:()=>({...REC}),input:IN,step,windAt,target:()=>target,
  _land(){A.vy=0;A.heat=.4;const f=floorAt(A.x,A.z);A.y=f;A.landed=true;A.onRoof=roofAt(A.x,A.z)!=null;}};
const wait=setInterval(()=>{const g=window.__g;if(g&&g.P&&g.D&&g.scene&&g.renderer&&g.hAt&&window.THREE&&window.Vehicles){clearInterval(wait);try{init(g);}catch(e){console.warn("AirRides init",e);}}},300);
})();
