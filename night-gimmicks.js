/* 관악의 밤 (night-gimmicks.js, window.NightGimmicks) — 게임 시각 22시~새벽 4시에만 화면에서 벌어지는 서울대다운 밤 연출.
   전설 팩 legends/p12-night-campus.json 과 짝을 이룬다(도감 이스터에그는 Legends.egg 로 연다).
   ── 기믹 목록 ─────────────────────────────────────────────
   1) 미대 앞 야외 졸업작품 5점(50, 51, 52동 사이 뜰): 낮엔 가만히 있다가, 밤에 플레이어가 안 볼 때(카메라 시야 밖, 등 돌림)
      자세, 방향, 위치가 조금씩 바뀐다. 다시 보면 "아까랑 다른데…?". E로 캡션(가상 작가, 제목, 작가노트, 모두 지어낸 것).
      다섯 점을 다 읽으면 칭호 「야간 도슨트」, 실제 날짜 11~12월(졸업전 시즌)엔 작품마다 시즌 한정 대사와 이스터에그.
   2) 작품 조명과 계절 입자: 밤에만 바닥 조명(빛기둥)이 켜지고, 그 빛 속에 계절 입자(봄 꽃잎, 여름 날벌레, 가을 은행잎, 겨울 눈)가 떠다닌다.
   3) 버들골 반딧불이와 별 이불: 잔디 위에 반딧불이(여름엔 많이, 다른 계절엔 철 모르는 몇 마리 — 지어낸 괴담).
      E로 잔디에 누워 별 보기(계절 별자리, 가끔 별똥별). 하루 한 번 작은 보상, 사흘 밤이면 칭호 「버들골 별지기」.
   4) 301동 소등 릴레이: 22시부터 창문이 하나씩 꺼지고 새벽 4시까지 버티는 '마지막 창문' 하나(지어낸 괴담).
      2~4시에 301동 앞에서 E로 손전등 인사 → 창문이 세 번 깜빡여 답한다. 처음엔 칭호 「새벽의 동지」.
   5) 자하연 새벽 물안개: 찬 공기가 덜 찬 수면 위를 지날 때 생기는 김안개. 자정 넘어 짙어지고 여름엔 옅다.
   6) 학관(63동) 지붕의 첫 김: 새벽 3시부터 아침밥 준비 김이 오른다(시각은 지어낸 연출, 천원의 아침밥은 실화).
   7) 공대폭포 밤 소리: 밤엔 주변이 조용해져 폭포 소리가 들린다(Web Audio 합성, 가까울수록 크게, 효과음 볼륨, 음소거 따름).
   ── 보상 규칙 ──
   보상은 모두 Balance.grant("explore", 대상, …)를 거친다(하루 상한, 반복 감소, 연타 막기). 같은 보상은 once(키, "day"|"ever")로 한 번만.
   캡션, 별, 창문은 몇 번이고 다시 볼 수 있지만 보상은 하루/평생 한 번. 칭호, 도감(Legends.egg)은 평생 한 번.
   ── 성능 ──
   미대: 작품, 좌대 전부가 메시 1개(정점색 재질 공유, 자세가 바뀔 때만 다시 합침) + 조명 1 + 입자 1 = 그리기 3번(밤), 낮엔 1번.
   반딧불이, 창문, 물안개, 김은 각각 1번이고 밤 + 가까울 때만 보인다(처음 밤이 될 때 만든다). 매 프레임 일은 입자 몇십 개 움직이기뿐,
   시야 판정은 0.25초마다. 휴대폰, 품질 '낮음'은 입자 수 절반.
   배치: 작품 자리는 campus.json(건물, OSM 길)으로 고른 빈 뜰이고, 실행할 때 buildingAt, Roads(blocked/isRoad/isSidewalk/isCrosswalk), Landmarks, Landmarks2, ZoneAssets.spots로 다시 검사해
   겹치면 나선으로 비켜 선다. 높이는 지형(hAt)에 붙인다. ?night=0 이면 아무것도 하지 않는다.
   저장: localStorage "gwanak-night-v1"(gwanak* 이라 서버 저장에 함께 실린다).
   API: window.NightGimmicks = {S, ready, isNight(), art (작품 상태), caption(i), stars(), windowWave(), stats(), _dbg} */
(function(){
"use strict";
if(/[?&]night=0/.test(location.search))return;
const KEY="gwanak-night-v1";
const S0=()=>({v:1,art:{},once:{},nights:0,starDays:[],moved:0,wave:0});
let S=S0();try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(_){}};
const MOBILE=Math.min(innerWidth,innerHeight)<760||/Android|iPhone|iPad/i.test(navigator.userAgent||"");
let G=null,T=null,X=null,ready=false;
const H=()=>G.hourOf(),DAY=()=>G.dayIdx();
const isNight=()=>{const h=H();return h>=22||h<4;};
const nightH=()=>{const h=H();return h<12?h+24:h;};          // 22→22, 1→25, 4→28
const lowQ=()=>MOBILE||(window.GFX&&GFX.tier==="low");
const month=()=>new Date().getMonth()+1;
const gradSeason=()=>{const m=month();return m===11||m===12;};
function season(){try{if(window.Legends&&Legends.season)return Legends.season();}catch(_){}const m=month();return m>=3&&m<=5?"spring":m>=6&&m<=8?"summer":m>=9&&m<=11?"autumn":"winter";}
/* once: 같은 키는 하루(게임 날짜) 또는 평생 한 번만 true */
function once(k,scope){const v=scope==="ever"?"ever":DAY();if(S.once[k]===v||S.once[k]==="ever")return false;S.once[k]=v;save();return true;}
function grant(target,o){try{if(window.Balance&&Balance.grant)return Balance.grant("explore","night:"+target,o);}catch(_){}
  try{if(o.xp)window.RPG._.xp(o.xp,o.why||"밤 탐험");}catch(_){}return o;}
function title(t){try{const s=X._story;if(s&&s.giveTitle){s.giveTitle(t);snd("badge");return;}}catch(_){}G.toast("칭호 획득: "+t);}
function egg(id){try{window.Legends&&Legends.egg&&Legends.egg(id);}catch(_){}}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;};
const segD=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1];const L=dx*dx+dz*dz;let t=L?((x-a[0])*dx+(z-a[1])*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);};
const polyD=(x,z,p)=>{let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++)d=Math.min(d,segD(x,z,p[j],p[i]));return d;};

/* ───────── 점 입자 재질(반딧불이, 계절 입자, 김 공용) ───────── */
function ptsMat(color,size,blink){const pr=Math.min(2,(G.renderer&&G.renderer.getPixelRatio())||1);
  return new T.ShaderMaterial({uniforms:{uT:{value:0},uC:{value:new T.Color(color)},uS:{value:size*pr},uO:{value:1}},
    vertexShader:`attribute float aA;uniform float uT;uniform float uS;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=uS*(300.0/max(1.0,-mv.z));vA=${blink?"0.15+0.85*pow(max(0.0,sin(uT*2.1+aA*6.283)),3.0)":"aA"};}`,
    fragmentShader:`uniform vec3 uC;uniform float uO;varying float vA;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d);if(r>0.5)discard;gl_FragColor=vec4(uC,smoothstep(0.5,0.0,r)*vA*uO);}`,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending});}
function mkPoints(n,color,size,blink){const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute("aA",new T.BufferAttribute(new Float32Array(n),1));
  const p=new T.Points(g,ptsMat(color,size,blink));p.frustumCulled=false;p.visible=false;p.renderOrder=3;return p;}

/* ───────── 정점색 메시 합치기 ───────── */
const GEO={};
function geo(k){if(GEO[k])return GEO[k];let g;
  if(k==="box")g=new T.BoxGeometry(1,1,1);else if(k==="sph")g=new T.SphereGeometry(1,12,8);else if(k==="cyl")g=new T.CylinderGeometry(1,1,1,10);
  else if(k==="cone")g=new T.ConeGeometry(1,1,10);else if(k==="knot")g=new T.TorusKnotGeometry(0.62,0.15,72,8,2,3);else if(k==="tor")g=new T.TorusGeometry(1,0.16,8,24);
  return GEO[k]=g.index?g.toNonIndexed():g;}
const _e=[0,0,0];
let Q=null,V3=null,EU=null;
function mtx(pos,rot,scl){EU.set(rot[0]||0,rot[1]||0,rot[2]||0);Q.setFromEuler(EU);return new T.Matrix4().compose(V3.set(pos[0],pos[1],pos[2]),Q,new T.Vector3(scl[0],scl[1],scl[2]));}
const part=(k,pos,rot,scl,col)=>({k,m:mtx(pos,rot||_e,scl),col});
/* 팔다리: 어깨(피벗)에서 아래로 len만큼 */
function limb(px,py,pz,rx,rz,len,w,col){const m=mtx([px,py,pz],[rx,0,rz],[1,1,1]).multiply(new T.Matrix4().makeTranslation(0,-len/2,0)).multiply(new T.Matrix4().makeScale(w,len,w));return {k:"box",m,col};}
function bake(parts,world){// → {p,n,c} 배열(세계 좌표)
  let N=0;for(const q of parts)N+=geo(q.k).attributes.position.count;const P=new Float32Array(N*3),Nn=new Float32Array(N*3),C=new Float32Array(N*3);let o=0;const c=new T.Color(),v=new T.Vector3(),nm=new T.Matrix3();
  for(const q of parts){const g=geo(q.k),gp=g.attributes.position.array,gn=g.attributes.normal.array;const m=world?world.clone().multiply(q.m):q.m;nm.getNormalMatrix(m);c.set(q.col);
    for(let i=0;i<gp.length;i+=3){v.set(gp[i],gp[i+1],gp[i+2]).applyMatrix4(m);P[o]=v.x;P[o+1]=v.y;P[o+2]=v.z;v.set(gn[i],gn[i+1],gn[i+2]).applyMatrix3(nm).normalize();Nn[o]=v.x;Nn[o+1]=v.y;Nn[o+2]=v.z;C[o]=c.r;C[o+1]=c.g;C[o+2]=c.b;o+=3;}}
  return {p:P,n:Nn,c:C};}
function toGeo(list){let N=0;for(const a of list)N+=a.p.length;const P=new Float32Array(N),Nn=new Float32Array(N),C=new Float32Array(N);let o=0;
  for(const a of list){P.set(a.p,o);Nn.set(a.n,o);C.set(a.c,o);o+=a.p.length;}const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(Nn,3));g.setAttribute("color",new T.BufferAttribute(C,3));g.computeBoundingSphere();return g;}

/* ═════════ 1) 미대 졸업작품 ═════════ */
// 좌표: campus.json 미터(x 동쪽, z 남쪽). 50동(북서), 미술대학(서), 51동(남서), 52동(남동), 53동(동) 사이 뜰, OSM 보도에서 5~7m 떨어진 빈자리
const ART=[
 {id:"self",x:142,z:-120,emoji:"🗿",title:"마감 세 시간 전의 자화상",author:"조소과 4학년 '석고 선배'(가명)",mat:"석고, 철사, 식은 커피",
  note:"처음엔 '생각하는 사람'을 만들려고 했는데 생각할 시간이 없었다. 그래서 '생각하려는 사람'이다. 밤마다 자세가 바뀐다는 소문이 있는데, 저도 밤마다 자세를 바꿉니다. 잠을 못 자서.",
  season:"(아주 작게) …전시 끝나면 나는 어디로 가? 작업실 구석은 싫어. 창가 자리면 좋겠어."},
 {id:"loop",x:156,z:-142,emoji:"➰",title:"수정본의 뫼비우스",author:"디자인과 4학년 '최종_진짜최종'(가명)",mat:"스테인리스라고 우기는 알루미늄, 도색",
  note:"고치고, 다시 내고, 다시 고치면 처음 파일로 돌아온다. 이 고리에는 안쪽과 바깥쪽이 없다. 파일 이름에도 끝이 없다: 최종, 최종2, 진짜최종, 이게진짜. 밤에 조금씩 돌아간다면 아마 버전 관리를 하는 중일 것이다.",
  season:"(고리가 살짝 기울며) 이번이 정말 마지막 수정이야. …라고 하면 믿어 줄 거야?"},
 {id:"queue",x:164,z:-132,emoji:"🚏",title:"302동행 셔틀을 기다리는 세 사람",author:"조소과 4학년 '줄 서기 연구회'(가명)",mat:"테라코타",
  note:"세 사람은 매일 밤 순서가 바뀐다. 줄 서기의 공정성에 대한 작품이다. 솔직히 말하면 가마에서 꺼낼 때 순서를 헷갈렸다. 셋 다 같은 얼굴이라 아무도 모른다.",
  season:"(맨 앞 사람이 뒤를 돌아본 것 같다) 졸업하면 이 줄에서 빠지는 거지? 그래도 가끔 와서 서 있어도 돼?"},
 {id:"stack",x:148,z:-152,emoji:"🧱",title:"학점의 무게",author:"서양화과 4학년 '중력 장학생'(가명)",mat:"합판, 아크릴 물감, 중력",
  note:"네 상자는 아래부터 전공, 교양, 졸업논문, 졸업전을 뜻한다. 맨 위 상자가 자꾸 떨어져 있는 건 의도한 연출입니다. 아마도요. 조교님, 밤에 제가 와서 내려놓는 거 아닙니다.",
  season:"(맨 위 상자가 제자리에 얌전히 올라가 있다) 졸업전 기간만큼은 안 떨어지기로 했대."},
 {id:"duck",x:174,z:-146,emoji:"🦆",title:"자하연에서 온 손님",author:"공예과 4학년 '꽥꽥 공방'(가명)",mat:"도자기, 유약",
  note:"자하연 오리를 1.6m로 키웠다. 관람객을 바라보게 만들지 않았는데 자꾸 관람객을 바라본다. 작가도 이유를 모른다. 먹이는 주지 마세요. 도자기입니다. 진짜 오리에게도 주지 마세요.",
  season:"(오리가 고개를 갸웃한다) 졸업 축하해. 자하연 친구들한테도 전해 줄게. 꽥."}];
const PLASTER="#e9e4d8",TERRA="#c4775a",STEEL="#a9b2bb",CON="#b9b3a8",DARK="#3b3f44";
function figure(o,dx,dz,ry,col,sc){// o: {la:[rx,rz], ra:[rx,rz], hd:[rx,ry], cr:0..1}
  sc=sc||1;const cr=o.cr||0,ps=[],legH=0.9*(1-cr*0.45);
  ps.push(part("box",[-0.13,legH/2,0],[cr*0.5,0,0],[0.22,legH,0.24],col),part("box",[0.13,legH/2,0],[cr*0.5,0,0],[0.22,legH,0.24],col));
  const ty=legH+0.38;ps.push(part("box",[0,ty,cr*0.12],[cr*0.35,0,0],[0.56,0.76,0.3],col));
  const sy=ty+0.32;ps.push(part("sph",[0,sy+0.28,cr*0.2],[(o.hd||[0])[0],(o.hd||[0,0])[1],0],[0.21,0.24,0.22],col));
  ps.push(limb(-0.36,sy,cr*0.12,(o.la||[0])[0],(o.la||[0,0])[1],0.7,0.13,col),limb(0.36,sy,cr*0.12,(o.ra||[0])[0],(o.ra||[0,0])[1],0.7,0.13,col));
  const W=mtx([dx,0,dz],[0,ry,0],[sc,sc,sc]);return ps.map(q=>({k:q.k,m:W.clone().multiply(q.m),col:q.col}));}
const POSES={
 self:[{la:[0,0.08],ra:[0,-0.08]},{la:[0,0.08],ra:[-2.3,0.25],hd:[0.25,0]},{la:[0,2.8],ra:[0,-2.8],hd:[-0.3,0]},{la:[-1.2,0],ra:[-1.2,0],hd:[0.6,0],cr:1},{la:[0,0.08],ra:[0,-2.6],hd:[0,0.5]}]
   .map(o=>()=>figure(o,0,0,0,PLASTER)),
 loop:[0,1,2,3].map(i=>()=>[part("cyl",[0,0.45,0],0,[0.07,0.9,0.07],STEEL),part("knot",[0,1.55,0],[i*0.9,i*1.3,i*0.4],[1,1,1],STEEL)]),
 queue:[[[0,0,0],[0,0,0],[0,0,0]],[[0,0,0],[0,Math.PI,0],[0,0,0]],[[0,0,1],[0,0.6,0],[0,-0.7,0]],[[0,1.57,0],[0,1.57,0],[0,1.57,1]]]
   .map(cfg=>()=>{const o=[];cfg.forEach((c,i)=>o.push(...figure({la:[0,0.08],ra:[c[2]?-1:0,-0.08],cr:c[2]?0.9:0,hd:[0,c[1]?0.4:0]},(i-1)*0.7,0,c[1],TERRA,0.72)));return o;}),
 stack:[// 상자 넷(아래부터 전공, 교양, 졸업논문, 졸업전): 자세마다 [x, 위로 띄움, z, 돌림], 맨 위 상자는 가끔 바닥에 내려와 있다
   [[0,0,0,0],[0,0,0,0.1],[0,0,0,-0.1],[0,0,0,0]],
   [[0,0,0,0],[0,0,0,0.2],[0,0,0,-0.3],[0.95,-9,0.45,0.5]],
   [[0,0,0,0.25],[0,0,0,-0.3],[0,0,0,0.5],[0,0.35,0,0.8]],
   [[0,0,0,0],[0.1,0,0,0.4],[-0.08,0,0.05,0.9],[0,0,0,1.3]]].map(cfg=>()=>{const col=["#c8553d","#2f6690","#f2c14e","#3a7d44"],sz=[0.9,0.75,0.6,0.48],o=[];let y=0;
   cfg.forEach((c,i)=>{const s=sz[i];if(c[1]===-9){o.push(part("box",[c[0],s/2,c[2]],[0,c[3],0],[s,s,s],col[i]));return;}o.push(part("box",[c[0],y+c[1]+s/2,c[2]],[0,c[3],0],[s,s,s],col[i]));y+=s;});return o;}),
 duck:[0,1,2].map(i=>()=>{const Y="#f1d36b",O="#e8873a";return [part("sph",[0,0.62,0],0,[0.75,0.55,0.95],Y),part("sph",[0,1.35,0.55],[0,0,0],[0.36,0.38,0.36],Y),
   part("cone",[0,1.3,0.98],[Math.PI/2,0,0],[0.13,0.34,0.08],O),part("sph",[0.17,1.45,0.82],0,[0.05,0.05,0.05],DARK),part("sph",[-0.17,1.45,0.82],0,[0.05,0.05,0.05],DARK),
   part("cone",[0,0.8,-0.95],[-1.1-i*0.2,0,0],[0.22,0.45,0.22],Y)];})};
let art=[],artMesh=null,artMat=null,pools=null,poolMat=null,motes=null,artCache={};
function spotFree(x,z,r){if(G.buildingAt(x,z,r))return false;const R=window.Roads;
  for(let a=0;a<8;a++){const px=x+Math.cos(a*0.785)*r,pz=z+Math.sin(a*0.785)*r;if(G.buildingAt(px,pz,0))return false;
    if(R&&R.ready&&!R.off){try{if(R.isRoad(px,pz)||R.isSidewalk(px,pz)||R.isCrosswalk(px,pz))return false;}catch(_){}}}
  if(R&&R.ready&&!R.off){try{if(R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z))return false;}catch(_){}}
  if(R&&R.ready&&!R.off&&R.blocked){try{if(R.blocked(x,z,r))return false;}catch(_){}}// 차도, 보도, 건물 마스크(+여유)
  try{if(window.Landmarks&&Landmarks.list)for(const l of Landmarks.list())if(Math.hypot(l.x-x,l.z-z)<7)return false;}catch(_){}
  try{if(window.Landmarks2&&Landmarks2.list)for(const l of Landmarks2.list())if(Math.hypot(l.x-x,l.z-z)<4)return false;}catch(_){}
  try{const Z=window.ZoneAssets;if(Z&&Z.spots)for(const k in Z.spots)for(const q of Z.spots[k])if(Math.hypot(q[0]-x,q[1]-z)<r+1.6)return false;}catch(_){}// 구역 소품(미대 조각, 이젤, 벤치…)
  const h0=G.hAt(x,z);if(Math.abs(G.hAt(x+r,z)-h0)>1.2||Math.abs(G.hAt(x,z+r)-h0)>1.2)return false;
  for(const o of art)if(Math.hypot(o.x-x,o.z-z)<6)return false;return true;}
function placeArt(){art=[];for(const d of ART){let x=d.x,z=d.z,ok=spotFree(x,z,1.8);
    for(let k=1;k<40&&!ok;k++){const a=k*2.4,rr=0.8+k*0.35;const nx=d.x+Math.cos(a)*rr,nz=d.z+Math.sin(a)*rr;if(spotFree(nx,nz,1.8)){x=nx;z=nz;ok=true;}}
    let ry=0;try{const n=G.nearestNode(x,z);const p=Array.isArray(n)?n:(G.NODES[n]||null);if(p)ry=Math.atan2(p[0]-x,p[1]-z);}catch(_){}
    let lo=1e9,hi=-1e9;for(const [ox,oz] of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3],[0,0]]){const h=G.hAt(x+ox,z+oz);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    art.push({d,id:d.id,x,z,ok,ry,ry0:ry,lo,top:hi+0.25,pose:0,seenPose:null,ox:0,oz:0,dr:0,hidT:0,moved:false,vis:false,lastT:0});}}
function artParts(o){const k=o.id+":"+o.pose;let base=artCache[k];if(!base){base=POSES[o.id][o.pose]();artCache[k]=base;}
  const W=mtx([o.x+o.ox,o.top,o.z+o.oz],[0,o.ry+o.dr,0],[1,1,1]);return bake(base,W);}
function plinths(){const ps=[];for(const o of art){const h=o.top-o.lo+0.3,W=mtx([o.x,o.lo-0.3,o.z],[0,o.ry0,0],[1,1,1]);
    const loc=[part("box",[0,h/2,0],0,[2.6,h,2.6],CON),part("box",[0,h-0.02,1.32],[0.35,0,0],[0.7,0.32,0.05],DARK),
      part("box",[1.15,h+0.05,1.15],0,[0.18,0.1,0.18],DARK),part("box",[-1.15,h+0.05,-1.15],0,[0.18,0.1,0.18],DARK)];
    ps.push(bake(loc,W));}return ps;}
let plinthArr=null;
function rebuildArt(){const list=[...(plinthArr||(plinthArr=plinths()))];for(const o of art)list.push(artParts(o));
  const g=toGeo(list);if(artMesh){artMesh.geometry.dispose();artMesh.geometry=g;}else{artMat=new T.MeshLambertMaterial({vertexColors:true});artMesh=new T.Mesh(g,artMat);artMesh.castShadow=true;artMesh.receiveShadow=true;artMesh.frustumCulled=false;G.scene.add(artMesh);}}
function buildPools(){// 밤 바닥 조명: 빛기둥 + 바닥 빛 웅덩이, 정점색(가운데 밝게) 가산 혼합. 메시 1개
  const P=[],C=[];const push=(x,y,z,b)=>{P.push(x,y,z);C.push(b,b*0.92,b*0.78);};
  for(const o of art){const y0=o.top+0.02,cx=o.x,cz=o.z,N=18;
    for(let i=0;i<N;i++){const a0=i/N*6.283,a1=(i+1)/N*6.283;// 바닥 원판
      push(cx,y0,cz,0.55);push(cx+Math.cos(a1)*2.1,y0,cz+Math.sin(a1)*2.1,0);push(cx+Math.cos(a0)*2.1,y0,cz+Math.sin(a0)*2.1,0);
      const r0=0.5,r1=1.5,h=3.4;// 빛기둥(옆면)
      const b0=[cx+Math.cos(a0)*r0,y0,cz+Math.sin(a0)*r0],b1=[cx+Math.cos(a1)*r0,y0,cz+Math.sin(a1)*r0],t0=[cx+Math.cos(a0)*r1,y0+h,cz+Math.sin(a0)*r1],t1=[cx+Math.cos(a1)*r1,y0+h,cz+Math.sin(a1)*r1];
      push(...b0,0.22);push(...b1,0.22);push(...t1,0);push(...b0,0.22);push(...t1,0);push(...t0,0);}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(P),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array(C),3));
  poolMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  pools=new T.Mesh(g,poolMat);pools.frustumCulled=false;pools.visible=false;pools.renderOrder=2;G.scene.add(pools);
  const per=lowQ()?10:22;motes=mkPoints(art.length*per,"#ffffff",0.22,false);motes.userData.per=per;const a=motes.geometry.attributes,r=rng(52);
  art.forEach((o,i)=>{for(let k=0;k<per;k++){const j=i*per+k;a.position.setXYZ(j,o.x+(r()-0.5)*2.4,o.top+r()*3.4,o.z+(r()-0.5)*2.4);a.aA.setX(j,0.4+r()*0.6);}});G.scene.add(motes);}
const SEA={spring:["#ffc4dc",0.55,0.35],summer:["#fff2a6",0.0,0.6],autumn:["#f2b33d",0.7,0.5],winter:["#ffffff",0.45,0.15]};// 색, 낙하 속도, 흔들림
function motesStep(dt,t){if(!motes||!motes.visible)return;const s=SEA[season()]||SEA.autumn;motes.material.uniforms.uC.value.set(s[0]);motes.material.uniforms.uS.value=(season()==="summer"?0.12:0.22)*Math.min(2,G.renderer.getPixelRatio());
  const a=motes.geometry.attributes.position,per=motes.userData.per;
  for(let i=0;i<art.length;i++){const o=art[i];for(let k=0;k<per;k++){const j=i*per+k;let x=a.getX(j),y=a.getY(j),z=a.getZ(j);const ph=j*1.7;
    if(s[1]>0){y-=s[1]*dt*(0.7+(k%5)*0.12);x+=Math.sin(t*1.3+ph)*s[2]*dt;z+=Math.cos(t*1.1+ph)*s[2]*dt;if(y<o.top){y=o.top+3.4;x=o.x+Math.sin(ph*3.1)*1.1;z=o.z+Math.cos(ph*2.3)*1.1;}}
    else{x=o.x+Math.sin(t*0.9+ph)*0.9;z=o.z+Math.cos(t*1.2+ph*1.3)*0.9;y=o.top+2.6+Math.sin(t*2+ph)*0.5;}// 여름: 빛 둘레를 도는 날벌레
    a.setXYZ(j,x,y,z);}}a.needsUpdate=true;}

/* 시야 판정: 화면 안 + 90m 이내면 '보고 있다' */
let FR=null,PM=null,lastToast=-1e9,artTick=0;
function artStep(dt){if(!art.length)return;const P=G.P,cam=G.camera;const tnow=performance.now();if(!artTick)artTick=tnow;if(tnow-artTick<250)return;const step=Math.min(2,(tnow-artTick)/1000);artTick=tnow;// 실제 시간 기준(저fps에서도 같은 속도)
  cam.updateMatrixWorld();PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);FR.setFromProjectionMatrix(PM);
  const night=isNight(),sph=new T.Sphere();let dirty=false;const now=performance.now();
  artMesh.visible=Math.hypot(P.x-158,P.z+136)<260;
  for(const o of art){const d=Math.hypot(P.x-o.x,P.z-o.z);sph.center.set(o.x+o.ox,o.top+0.9,o.z+o.oz);sph.radius=1.1;
    const vis=!P.inside&&d<90&&FR.intersectsSphere(sph);
    if(vis){if(night&&o.seenPose!==null&&o.moved&&now-lastToast>6000){lastToast=now;G.toast(pickSay(o));S.moved=(S.moved||0)+1;if(S.moved%5===0)save();}
      o.seenPose=o.pose;o.moved=false;o.hidT=0;o.vis=true;continue;}
    o.vis=false;o.hidT+=step;
    if(night){if(d<130&&o.hidT>1.4&&!o.moved&&Math.random()<0.55){shiftPose(o);o.moved=o.seenPose!==null;dirty=true;}}
    else if(o.pose!==0||o.ox||o.oz||o.dr){o.pose=0;o.ox=o.oz=o.dr=0;o.ry=o.ry0;o.seenPose=null;o.moved=false;dirty=true;}}
  if(dirty)rebuildArt();}
const SAYS=["아까랑 다른데…?","…방금 자세가 이랬나?","저 작품, 아까는 저쪽을 보고 있지 않았어?","기분 탓이겠지. 기분 탓이야.","작품이… 한 걸음 옮겼다?"];
function pickSay(o){if(o.id==="duck")return "🦆 오리가… 나를 보고 있다. 아까는 분명 연못 쪽을 봤는데.";if(o.id==="stack")return "🧱 맨 위 상자가 또 내려와 있다. 아까랑 다른데…?";return "👀 "+SAYS[Math.floor(Math.random()*SAYS.length)];}
function shiftPose(o){const n=POSES[o.id].length;o.pose=(o.pose+1+Math.floor(Math.random()*(n-1)))%n;o.ox=(Math.random()-0.5)*1.1;o.oz=(Math.random()-0.5)*1.1;o.dr=(Math.random()-0.5)*1.0;
  if(o.id==="duck"){o.dr=0;o.ry=Math.atan2(G.P.x-o.x,G.P.z-o.z);}}
const nearArt=()=>{const P=G.P;if(P.inside||P.riding)return null;let b=null,bd=3.8;for(const o of art){const d=Math.hypot(P.x-o.x-o.ox,P.z-o.z-o.oz);if(d<bd){bd=d;b=o;}}return b;};
function caption(i){const o=typeof i==="number"?art[i]:i;if(!o)return;const d=o.d,first=!S.art[o.id];
  if(first){S.art[o.id]=Date.now();save();grant("art:"+o.id,{xp:15,why:"졸업작품 발견"});}
  const n=ART.filter(a=>S.art[a.id]).length,night=isNight(),sea=gradSeason();
  let html=`<div style="border:1px solid #888;border-radius:6px;padding:10px 12px;background:rgba(255,255,255,.04)"><p style="margin:0 0 4px"><b>「${E(d.title)}」</b></p><p class="note" style="margin:0 0 8px">${E(d.author)}, ${E(d.mat)}</p><p style="margin:0">${E(d.note)}</p></div>`;
  if(night&&o.pose!==0)html+=`<p class="note">캡션의 사진과 지금 자세가 다르다. 사진이 틀렸겠지. 아마.</p>`;
  if(sea&&n===ART.length)html+=`<p style="border-left:3px solid var(--amber,#f2b33d);padding-left:10px">🎓 졸업전 시즌 한정: ${E(d.season)}</p>`;
  else if(n===ART.length)html+=`<p class="note">11~12월 졸업전 시즌에 오면 작품들이 할 말이 있다는 소문이 있다.</p>`;
  html+=`<p class="note">발견한 작품 ${n}/${ART.length}${first?", 처음 본 작품 +경험치":""}, 작가, 작품, 작가노트는 모두 게임이 지어낸 것이에요.</p>`;
  G.cardOpen(`${d.emoji} 졸업작품 캡션`,night?"밤의 미대 앞":"미대 앞 야외 전시",html);G.act("닫기",G.closeCard,true);
  if(n===ART.length&&once("docent","ever")){title("야간 도슨트");egg("egg_docent");G.post("관악당봇","누군가 미대 앞 졸업작품 다섯 점의 캡션을 전부 읽었다는 소문. 작품들도 좀 뿌듯해 보였다고.");}
  if(n===ART.length&&sea&&night&&once("gradshow","ever"))setTimeout(()=>egg("egg_gradshow"),400);}

/* ═════════ 3) 버들골 반딧불이, 별 ═════════ */
const BUD={x:445,z:425,r:38};
let flies=null;
function buildFlies(){const n=season()==="summer"?(lowQ()?40:80):(lowQ()?8:14);flies=mkPoints(n,"#c8ff6a",0.32,true);const a=flies.geometry.attributes,r=rng(77);
  flies.userData.base=[];for(let i=0;i<n;i++){const ang=r()*6.283,rad=Math.sqrt(r())*BUD.r,x=BUD.x+Math.cos(ang)*rad,z=BUD.z+Math.sin(ang)*rad;flies.userData.base.push([x,z,r()*6.283,0.4+r()*1.4]);a.position.setXYZ(i,x,G.hAt(x,z)+0.6,z);a.aA.setX(i,r());}
  G.scene.add(flies);}
function fliesStep(t){if(!flies||!flies.visible)return;const a=flies.geometry.attributes.position,B=flies.userData.base;flies.material.uniforms.uT.value=t;
  for(let i=0;i<B.length;i++){const [x,z,ph,hh]=B[i];const px=x+Math.sin(t*0.31+ph)*2.2,pz=z+Math.cos(t*0.27+ph*1.7)*2.2;a.setXYZ(i,px,G.hAt(px,pz)+hh+Math.sin(t*0.8+ph)*0.35,pz);}a.needsUpdate=true;}
const SKY={winter:["오리온자리","허리띠 별 셋이 나란히 떠 있다. 겨울 대삼각형(베텔게우스, 시리우스, 프로키온)도 찾았다."],
  spring:["사자자리","거꾸로 된 물음표 모양 머리. 북쪽 하늘엔 북두칠성이 높이 걸려 있다."],
  summer:["여름 대삼각형","직녀, 견우, 데네브. 그 사이로 은하수가… 서울이라 마음의 눈으로만 보인다."],
  autumn:["페가수스 사각형","커다란 네모 하나. 북쪽엔 W 모양 카시오페이아, 새벽이 가까우면 동쪽에서 오리온이 올라온다."]};
let meteor=null,meteorT=-1;
function stars(){const sea=season(),sk=SKY[sea]||SKY.autumn,first=once("stars","day");const lucky=(window.Balance&&Balance.seed?Balance.seed("night:meteor:"+DAY())():Math.random())<0.4;
  if(first){grant("stars",{xp:12,why:"별 보기 탐험"});if(!S.starDays.includes(DAY())){S.starDays.push(DAY());S.starDays=S.starDays.slice(-10);save();}}
  const html=`<p>잔디에 등을 대고 누웠다. 이슬이 조금 차갑다. 관악산 능선 위로 하늘이 열린다.</p><p><b>${E(sk[0])}</b> — ${E(sk[1])}</p>`+
    `<p class="note">서울 하늘이라 별은 열두 개쯤 보인다. 그중 셋은 움직인다. 비행기다.</p>`+
    (sea==="summer"?`<p>풀숲에서 반딧불이가 깜빡인다. 잡지 말고 보기만 하자. 빛은 짝을 찾는 신호라고 한다.</p>`:`<p>철 모르는 반딧불이 몇 마리가 아직도 깜빡인다. 버들골 반딧불이는 달력을 안 본다는 소문(지어낸 괴담)이 있다.</p>`)+
    (lucky?`<p>✨ 별똥별 하나가 능선 위로 그어졌다! 소원은… 학점? 취업? 일단 셔틀 막차.</p>`:"")+
    `<p class="note">${first?"오늘 밤 첫 별 보기 +경험치, ":"보상은 하루에 한 번, "}별 본 밤 ${S.starDays.length}/3</p>`;
  G.cardOpen("🌌 버들골 별 이불","잔디에 누워 별 보기",html);G.act("일어나기",()=>{G.closeCard();if(lucky)setTimeout(fireMeteor,300);},true);if(lucky&&once("meteor","ever"))setTimeout(()=>egg("egg_meteor"),600);
  if(S.starDays.length>=3&&once("stargazer","ever"))title("버들골 별지기");}
function fireMeteor(){if(!meteor){const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(6),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array([1,1,1,0,0,0]),3));
    meteor=new T.Line(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));meteor.frustumCulled=false;G.scene.add(meteor);}
  meteorT=0;meteor.visible=true;}
function meteorStep(dt){if(!meteor||meteorT<0)return;meteorT+=dt;const k=meteorT/1.3;if(k>1){meteor.visible=false;meteorT=-1;return;}
  const c=G.camera,f=c.getWorldDirection(new T.Vector3());f.y=0;if(f.lengthSq()<1e-4)f.set(0,0,-1);f.normalize();const sd=new T.Vector3(-f.z,0,f.x);// 화면 앞쪽 하늘을 가로지른다
  const o=c.position.clone().addScaledVector(f,220).addScaledVector(sd,-90+k*170);o.y+=110-k*35;const a=meteor.geometry.attributes.position;
  a.setXYZ(0,o.x,o.y,o.z);a.setXYZ(1,o.x-sd.x*45,o.y+14,o.z-sd.z*45);a.needsUpdate=true;meteor.material.opacity=Math.sin(k*Math.PI);}

/* ═════════ 4) 301동 소등 릴레이 ═════════ */
let win=null,winB=null,winList=[],winLit=-1,blinkT=-1;
function buildWindows(){winB=(G.B||[]).find(b=>b.dong==="301");if(!winB)return;const p=winB.p;let A=0;for(let i=0,j=p.length-1;i<p.length;j=i++)A+=(p[j][0]-p[i][0])*(p[j][1]+p[i][1]);
  const sgn=A>0?1:-1,fh=winB.h/Math.max(1,winB.fl),spots=[];// A>0: 시계 방향(x 동, z 남 기준) → 바깥 법선 부호
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<18)continue;
    let nx=-dz/L*sgn,nz=dx/L*sgn;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(pip(mx+nx*1.5,mz+nz*1.5,p)){nx=-nx;nz=-nz;}
    const cols=Math.floor(L/3.8);for(let c=0;c<cols;c++){const t=(c+0.5)/cols,x=a[0]+dx*t+nx*0.18,z=a[1]+dz*t+nz*0.18,g=G.hAt(x,z);
      const tp=window.EngTowers&&EngTowers.topAt?EngTowers.topAt(x,z):null;// eng-towers.js 의 낮은 날개 위로 창이 뜨지 않게
      for(let f=1;f<winB.fl;f++){const y=winB.ground+f*fh+fh*0.45;if(y<g+1.4||y>winB.top-1.2||(tp!=null&&y>tp-1.2))continue;spots.push({x,y,z,ry:Math.atan2(nx,nz)});}}}
  if(!spots.length)return;const r=rng(301);const n=spots.length;
  win=new T.InstancedMesh(new T.PlaneGeometry(1.9,1.25),new T.MeshBasicMaterial({color:0xffffff,fog:true}),n);win.frustumCulled=false;win.visible=false;win.renderOrder=1;
  const c=new T.Color(),d=new T.Object3D();winList=spots.map((s,i)=>{const lit22=r()<0.34;return Object.assign(s,{i,off:lit22?22.2+r()*5.6:0});});
  const st=winList.filter(w=>w.off>0&&w.y>winB.ground+fh*6);const stub=st.length?st[Math.floor(r()*st.length)]:winList[0];stub.off=28;stub.stub=true;winB.stub=stub;
  winList.forEach(w=>{d.position.set(w.x,w.y,w.z);d.rotation.set(0,w.ry,0);d.scale.setScalar(0.0001);d.updateMatrix();win.setMatrixAt(w.i,d.matrix);
    c.set(w.stub?"#fff3c4":r()<0.7?"#ffd98a":"#cfe6ff");if(window.NightLights&&!NightLights.off)c.multiplyScalar(w.stub?0.9:Math.min(1,NightLights.bright*1.15));win.setColorAt(w.i,c);});win.instanceMatrix.needsUpdate=true;if(win.instanceColor)win.instanceColor.needsUpdate=true;win.userData.d=d;G.scene.add(win);}
function winStep(dt){if(!win)return;const P=G.P,near=Math.hypot(P.x-winB.c[0],P.z-winB.c[1])<750&&!P.inside;win.visible=isNight()&&near;if(!win.visible){winLit=-1;return;}
  const h=nightH(),d=win.userData.d;let lit=0,sig="";for(const w of winList)if(w.off>h)lit++;
  if(blinkT>=0){blinkT+=dt;if(blinkT>2.6)blinkT=-1;}
  const key=lit*10+(blinkT>=0?Math.floor(blinkT/0.42)%2+1:0);if(key===winLit)return;winLit=key;
  for(const w of winList){let on=w.off>h;if(w.stub&&blinkT>=0)on=Math.floor(blinkT/0.42)%2===0;d.position.set(w.x,w.y,w.z);d.rotation.set(0,w.ry,0);d.scale.setScalar(on?1:0.0001);d.updateMatrix();win.setMatrixAt(w.i,d.matrix);}
  win.instanceMatrix.needsUpdate=true;}
const litCount=()=>{const h=nightH();return winList.filter(w=>w.off>h).length;};
const near301=()=>{const P=G.P;if(!winB||P.inside||P.riding)return false;const h=H();return h>=2&&h<4&&polyD(P.x,P.z,winB.p)<28;};
function windowWave(){const n=litCount();const first=once("wave","day");if(first)grant("wave",{xp:10,why:"새벽 탐험 발견"});S.wave=(S.wave||0)+1;save();blinkT=0;
  G.cardOpen("🔦 마지막 창문에게 인사","301동 앞, 새벽",`<p>올려다보니 불 켜진 창문이 ${n}개 남았다. 그중 높은 층 하나는 22시부터 한 번도 꺼진 적이 없다.</p><p>휴대폰 손전등을 켜서 깜빡, 깜빡, 깜빡.</p><p>…창문이 <b>세 번 깜빡여 답했다.</b> 저 안의 누군가도 "너도 아직이야?"라고 말하는 것 같다.</p><p class="note">${first?"오늘의 새벽 인사 +경험치":"보상은 하루에 한 번"}, '마지막 창문'은 지어낸 괴담이에요. 실제 연구실에는 손전등을 비추지 말아 주세요.</p>`);
  G.act("서로 힘내기",G.closeCard,true);if(once("lastwindow","ever")){title("새벽의 동지");setTimeout(()=>egg("egg_lastwindow"),500);}}

/* ═════════ 5) 자하연 물안개 ═════════ */
const JA=[[76.3,144.6],[88.3,158.0],[109.2,165.5],[117.0,153.0],[86.4,131.4]];
let mist=null,mistTex=null,jaLevel=0;
function buildMist(){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d"),r=rng(1987);g.clearRect(0,0,128,128);
  for(let i=0;i<70;i++){const x=r()*128,y=r()*128,rad=10+r()*26;const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,"rgba(255,255,255,0.22)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;
    for(const ox of [-128,0,128])for(const oy of [-128,0,128]){g.beginPath();g.arc(x+ox,y+oy,rad,0,6.283);g.fill();}}
  mistTex=new T.CanvasTexture(c);mistTex.wrapS=mistTex.wrapT=T.RepeatWrapping;
  let cx=0,cz=0;for(const p of JA){cx+=p[0];cz+=p[1];}cx/=JA.length;cz/=JA.length;jaLevel=G.hAt(cx,cz)-0.03;
  const P=[],U=[],A=[];const layers=[[0.18,1.0,0.9],[0.55,1.08,0.65],[1.0,1.16,0.4]];
  for(const [dy,sc,al] of layers){const pts=JA.map(p=>[cx+(p[0]-cx)*sc,cz+(p[1]-cz)*sc]);
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];// 부채꼴 삼각형: 가운데(진하게) → 가장자리(투명)
      for(const q of [[cx,cz,al],[a[0],a[1],0],[b[0],b[1],0]]){P.push(q[0],jaLevel+dy,q[1]);U.push(q[0]/30+dy,q[1]/30);A.push(q[2]);}}}
  const g2=new T.BufferGeometry();g2.setAttribute("position",new T.BufferAttribute(new Float32Array(P),3));g2.setAttribute("uv",new T.BufferAttribute(new Float32Array(U),2));
  const col=new Float32Array(A.length*3);for(let i=0;i<A.length;i++)col[i*3]=col[i*3+1]=col[i*3+2]=A[i];g2.setAttribute("color",new T.BufferAttribute(col,3));
  mist=new T.Mesh(g2,new T.MeshBasicMaterial({map:mistTex,vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}));
  mist.frustumCulled=false;mist.visible=false;mist.renderOrder=2;G.scene.add(mist);}
function mistStep(t){if(!mist)return;const P=G.P;const on=isNight()&&!P.inside&&Math.hypot(P.x-95,P.z-150)<260;mist.visible=on;if(!on)return;
  const h=nightH(),k=Math.min(1,Math.max(0.15,(h-22.5)/4)),sea=season();mist.material.opacity=k*(sea==="summer"?0.35:sea==="winter"?0.9:0.75)*0.55;
  mistTex.offset.set(t*0.006,t*0.0035);}

/* ═════════ 6) 학관 지붕의 첫 김 ═════════ */
let steam=null,steamB=null;
function buildSteam(){steamB=(G.B||[]).find(b=>b.dong==="63");if(!steamB)return;const n=lowQ()?18:36;steam=mkPoints(n,"#dfe6ee",1.6,false);
  const vx=-40,vz=290;steam.userData.v=[vx,steamB.top+0.6,vz];const a=steam.geometry.attributes;for(let i=0;i<n;i++){a.position.setXYZ(i,vx,steamB.top,vz);a.aA.setX(i,0);}
  steam.material.blending=T.NormalBlending;G.scene.add(steam);}
function steamStep(t){if(!steam)return;const P=G.P,h=H();const on=h>=3&&h<4&&!P.inside&&Math.hypot(P.x-steamB.c[0],P.z-steamB.c[1])<320;steam.visible=on;if(!on)return;
  const a=steam.geometry.attributes,[vx,vy,vz]=steam.userData.v,n=a.count;
  for(let i=0;i<n;i++){const life=((t*0.22+i/n)%1);const sp=life*2.4;a.position.setXYZ(i,vx+Math.sin(i*2.1+t*0.4)*sp+life*2.5,vy+life*7,vz+Math.cos(i*1.3)*sp);a.aA.setX(i,0.35*Math.sin(life*Math.PI));}
  a.position.needsUpdate=true;a.aA.needsUpdate=true;}

/* ═════════ 7) 공대폭포 밤 소리 (평소엔 물이 거의 없어 비 오는 밤에만 콸콸 들린다) ═════════ */
const FALL={x:172,z:918};let fs=null;
function fallStep(){const P=G.P,A=window.__audio;const d=Math.hypot(P.x-FALL.x,P.z-FALL.z);
  const rain=!!(document.body&&document.body.classList.contains("mind-rain"))||!!(window.Mind&&Mind.W&&Mind.W.rain);
  const want=isNight()&&rain&&d<130&&!P.inside&&A&&A.ctx&&!(A.S&&A.S.mute);
  if(!want){if(fs)fs.g.gain.setTargetAtTime(0,fs.ctx.currentTime,0.4);return;}
  const ctx=A.ctx;if(!fs){try{const n=ctx.sampleRate*2,buf=ctx.createBuffer(1,n,ctx.sampleRate),ch=buf.getChannelData(0);let b=0;for(let i=0;i<n;i++){b=0.97*b+0.03*(Math.random()*2-1);ch[i]=(Math.random()*2-1)*0.55+b*3;}
      const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;const bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=900;bp.Q.value=0.5;const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2600;
      const g=ctx.createGain();g.gain.value=0;src.connect(bp);bp.connect(lp);lp.connect(g);g.connect(ctx.destination);src.start();fs={ctx,src,g};}catch(_){return;}}
  const S2=A.S||{},vol=(S2.master==null?0.8:S2.master)*(S2.amb==null?0.7:S2.amb);const k=Math.pow(1-d/130,2);fs.g.gain.setTargetAtTime(0.32*vol*k,ctx.currentTime,0.5);}

/* ───────── 밤에 처음 들어설 때 만들기, 프레임 ───────── */
let built=false,wasNight=null,clock=0,slow=0;
function buildNight(){if(built)return;built=true;try{buildPools();}catch(e){console.warn("Night pools",e);}try{buildFlies();}catch(e){console.warn("Night flies",e);}
  try{buildWindows();}catch(e){console.warn("Night windows",e);}try{buildMist();}catch(e){console.warn("Night mist",e);}try{buildSteam();}catch(e){console.warn("Night steam",e);}}
function frame(rdt){if(!ready)return;const dt=Math.min(0.1,rdt||0.016);clock+=dt;const night=isNight();const P=G.P;
  if(night&&!built)buildNight();
  if(night!==wasNight){wasNight=night;if(night){S.nights=(S.nights||0)+1;save();}if(artMat)artMat.emissive.set(night?0x2a2622:0x000000);}
  try{artStep(dt);}catch(e){console.warn("Night art",e);}
  if(built){const nearArtArea=Math.hypot(P.x-158,P.z+136)<200&&!P.inside;if(pools)pools.visible=night&&nearArtArea;if(motes)motes.visible=night&&nearArtArea;motesStep(dt,clock);
    if(flies){flies.visible=night&&!P.inside&&Math.hypot(P.x-BUD.x,P.z-BUD.z)<220;fliesStep(clock);}
    winStep(dt);mistStep(clock);steamStep(clock);meteorStep(dt);}
  slow+=dt;if(slow>0.5){slow=0;try{fallStep();}catch(_){}}}
const nearBud=()=>{const P=G.P;return isNight()&&!P.inside&&!P.riding&&Math.hypot(P.x-BUD.x,P.z-BUD.z)<BUD.r;};
function boot(){G=window.__g;T=window.THREE;X=window.RPGX;
  if(!G||!T||!X||!G.scene||!G.P||!window.RPG||!window.RPG._){setTimeout(boot,200);return;}
  const R=window.Roads,Z=window.ZoneAssets;if(((R&&!R.ready&&!R.off)||(Z&&!Z.ready&&!Z.off))&&(boot.n=(boot.n||0)+1)<90){setTimeout(boot,200);return;}// 도로, 구역 소품 검사를 하려고 roads.js, zone-assets.js 준비를 조금 기다린다
  Q=new T.Quaternion();V3=new T.Vector3();EU=new T.Euler();FR=new T.Frustum();PM=new T.Matrix4();
  try{placeArt();rebuildArt();}catch(e){console.warn("Night art build",e);return;}
  const bf=X.frame,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame(a[0]);}catch(e){console.warn("Night frame",e);}return r;};
  X.interact=(...a)=>{const cardOff=!$("card")||$("card").hidden;if(cardOff){const o=nearArt();if(o){caption(o);return true;}if(nearBud()){stars();return true;}if(near301()){windowWave();return true;}}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{const o=nearArt();if(o)return `<kbd>E</kbd> 졸업작품 캡션 읽기, 「${E(o.d.title)}」`;if(nearBud())return "<kbd>E</kbd> 잔디에 누워 별 보기";if(near301())return `<kbd>E</kbd> 마지막 창문에 손전등으로 인사하기 (남은 창 ${litCount()}개)`;return bh?bh(h,...a):undefined;};
  addEventListener("beforeunload",save);ready=true;
  window.NightGimmicks={get S(){return S;},ready:true,isNight,art,caption,stars,windowWave,once,season,gradSeason,
    stats:()=>({art:art.map(o=>({id:o.id,x:+o.x.toFixed(1),z:+o.z.toFixed(1),ok:o.ok,pose:o.pose,vis:o.vis})),built,windows:winList.length,lit:winList.length?litCount():0,
      flies:flies?flies.geometry.attributes.position.count:0,meshes:{art:!!artMesh,pools:!!(pools&&pools.visible),motes:!!(motes&&motes.visible),flies:!!(flies&&flies.visible),win:!!(win&&win.visible),mist:!!(mist&&mist.visible),steam:!!(steam&&steam.visible)}}),
    _dbg:{shiftPose,rebuildArt,get artMesh(){return artMesh},get win(){return win},get winB(){return winB}}};}
boot();
})();
