// 캠퍼스 인파(crowd.js) 빠른 검증(브라우저 없이 vm + 진짜 three.min.js): node tests/crowdnode.js
// 시간대 밀도(새벽 < 점심), 행인 생성과 길 따라 걷기, 그리는 수, 분신 원경, 배율(?crowd), 설정 단계, 대사
"use strict";
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=path.resolve(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else console.log('ok  ',m);};
function boot(search,width){
  const store={};let rafs=[];
  const win={innerWidth:width||1280,innerHeight:760,navigator:{userAgent:'node',webdriver:true},location:{search:search||''},
    localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},
    document:{getElementById:()=>null,createElement:()=>({}),hidden:false,addEventListener(){}},
    addEventListener(){},dispatchEvent(){},requestAnimationFrame:f=>{rafs.push(f);return 1;},performance:{now:()=>Date.now()},console,setTimeout:(f)=>{f();return 0;},setInterval:()=>0,
    URLSearchParams,Math,Date,JSON,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,Array,Object,Map,Set,WeakMap,isFinite,parseFloat,parseInt,String,Number,Symbol,Error,Promise};
  win.window=win;win.self=win;win.globalThis=win;
  const ctx=vm.createContext(win);
  vm.runInContext(fs.readFileSync(path.join(ROOT,'three.min.js'),'utf8'),ctx,{filename:'three.min.js'});
  const T=win.THREE;
  // 격자 길 그래프 600m x 600m, 20m 간격
  const NODES=[],ADJ=[],N=31;for(let i=0;i<N;i++)for(let j=0;j<N;j++){NODES.push([i*20-300,j*20-300,0]);ADJ.push([]);}
  const id=(i,j)=>i*N+j;for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(i+1<N){ADJ[id(i,j)].push([id(i+1,j),20]);ADJ[id(i+1,j)].push([id(i,j),20]);}if(j+1<N){ADJ[id(i,j)].push([id(i,j+1),20]);ADJ[id(i,j+1)].push([id(i,j),20]);}}
  const nearestNode=(x,z)=>{const i=Math.max(0,Math.min(N-1,Math.round((x+300)/20))),j=Math.max(0,Math.min(N-1,Math.round((z+300)/20)));return id(i,j);};
  let astarN=0;const astar=(a,b)=>{astarN++;const [ai,aj]=[Math.floor(a/N),a%N],[bi,bj]=[Math.floor(b/N),b%N];const p=[];let i=ai,j=aj;p.push(id(i,j));while(i!==bi){i+=Math.sign(bi-i);p.push(id(i,j));}while(j!==bj){j+=Math.sign(bj-j);p.push(id(i,j));}return p;};
  const mk=(label,x,z)=>({label,c:[x,z],door:nearestNode(x,z)});
  let tmin=12*60;
  const scene=new T.Scene();const camera=new T.PerspectiveCamera(60,1280/760,0.5,3000);camera.position.set(0,60,120);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const G={NODES,ADJ,astar,nearestNode,scene,camera,P:{x:0,z:0},npcs:new Array(72).fill(0).map((_,i)=>({id:i})),hAt:()=>0,buildingAt:()=>false,
    FOODS:[mk('학식A',-100,0),mk('학식B',100,40)],LECTS:[mk('강의1',0,-150),mk('강의2',150,-100),mk('강의3',-150,-120)],LIBS:[mk('도서관',0,100)],LIB:mk('중앙도서관',0,110),LABS:[mk('301동',250,250)],
    DORMS:[mk('기숙사',-250,250)],CLUBS:[mk('동아리',60,160)],SU:mk('학생회관',-60,40),ADMIN:mk('행정관',40,-40),GATE:[-250,-280],JAHA:{p:[[0,0],[20,0],[20,20]]},BUDLE:{p:[[200,-200],[220,-200],[220,-180]]},
    hourOf:()=>(tmin%1440)/60,wday:()=>0,get speed(){return 1;}};
  win.__g=G;win.ASSETS={ready:true,looks:null,spots:{trail:[[280,-250]]}};
  vm.runInContext(fs.readFileSync(path.join(ROOT,'crowd.js'),'utf8'),ctx,{filename:'crowd.js'});
  const C=win.Crowd;let now=Date.now();
  const step=(n,dtms)=>{for(let k=0;k<n;k++){now+=dtms||33;const fs_=rafs;rafs=[];win.performance.now=()=>now;for(const f of fs_)f(now);}};
  return {win,C,G,T,step,setT:v=>{tmin=v;},astarN:()=>astarN,store};
}
// 1) 점심 데스크톱
{const {C,G,step,astarN}=boot('',1280);
  ok(C&&C.ready,'Crowd 준비');const s0=C.stats();ok(s0.pool===200,'데스크톱 보통 풀 200 (한낮 최대 160): '+s0.pool);ok(s0.hotspots>=10,'핫스팟 '+s0.hotspots);
  ok(s0.active>=100&&s0.active<=160,'점심 활동 인원 '+s0.active+' (목표 '+s0.target+')');ok(s0.total===72+s0.active,'이야기 NPC 72 + 인파 = '+s0.total);
  step(400,33);const s1=C.stats();ok(astarN()>0,'길찾기 사용 '+astarN()+'회, 캐시 '+s1.paths);ok(s1.drawn[0]+s1.drawn[1]>0,'그리는 사람 '+s1.drawn.join('+'));
  const im=G.scene.children.filter(o=>o.isInstancedMesh&&o.name==='crowd');ok(im.length===2,'인스턴스 메시 2개(가까운 상세, 먼 저폴리)');
  // 이동 확인: 행인 위치가 바뀐다
  const pos0=JSON.stringify(im[0].instanceMatrix.array.slice(12,15));step(60,33);ok(JSON.stringify(im[0].instanceMatrix.array.slice(12,15))!==pos0||im[1].count>0,'행인이 걷는다');
  // 분신 원경
  C.setGhosts([{id:'g1',x:5,z:10,yaw:0,mv:true,c:{id:'g1',role:'student',look:{kind:'c',top:'#ff0000',bot:'#00ff00',skin:'#f1d2b3',hair:'#111111',hat:'cap',back:'ecobag'}}}]);step(2,33);
  ok(C.stats().ghosts===1,'분신 원경 1명 받음');
  const caps=C.ghostCaps();ok(caps.full>=6&&caps.lod>=100,'데스크톱 분신: 전체 모습 '+caps.full+'명, 원경 '+caps.lod+'명');
  ok(C.ghostLine({id:'x',role:'grad'}).length>8,'대사: '+C.ghostLine({id:'x',role:'grad'}));
  C.set('high');ok(C.stats().pool===320,'많음 단계 풀 320: '+C.stats().pool);C.set('low');ok(C.stats().pool===100,'낮음 단계 풀 100');}
// 2) 새벽은 적게
{const b=boot('',1280);b.setT(3*60);b.step(40,33);const night=b.C.stats();ok(night.target<40,'새벽 목표 '+night.target+'명 (점심보다 적게)');}
// 3) 휴대폰
{const {C}=boot('',390);const s=C.stats();ok(s.mobile&&s.pool===33,'휴대폰 풀 33 (한낮 최대 26): '+s.pool);ok(s.total<=100&&s.total>=60+20,'휴대폰 합계 '+s.total);const caps=C.ghostCaps();ok(caps.full<=8&&caps.lod<=40,'휴대폰 분신 '+caps.full+'+'+caps.lod);}
// 4) 배율, 끄기
{const {C}=boot('?crowd=0.5',1280);ok(C.stats().pool===100,'?crowd=0.5 풀 100');}
{const {C,G}=boot('?crowd=0',1280);ok(C.off&&C.ready&&C.ghostCaps().lod===0,'?crowd=0 끔(분신은 예전처럼 40명 전체 모습)');ok(!G.scene.children.some(o=>o.name==='crowd'),'끄면 메시 없음');}
console.log(fails?`\n${fails}개 실패`:'\n모두 통과');process.exit(fails?1:0);
