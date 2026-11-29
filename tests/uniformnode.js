// 직업 복장 고정(custom.js uniform, cosmetics.js 승복, 칼라 셔츠 메시) 검사 (브라우저 없이 vm): node tests/uniformnode.js
// 스님, 목사일 때 상의, 하의, 신발(스님은 머리도)이 직업 복장으로 잠기고, 작은 꾸미기는 열려 있고, 남에게 보내는 look 에 실리는지 본다.
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');const rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,c?'':String(i).slice(0,300)]);};
const store={};
const el=()=>({style:{setProperty(){}},remove(){},setAttribute(){},appendChild(){},addEventListener(){},querySelector:()=>null,getContext:()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):()=>{}}),classList:{toggle(){}}});
const toasts=[];
const P={x:0,z:0,yaw:0,inside:null,riding:null,pay:20000,gpa:3,rep:0,st:100,dexB:new Set(),dexF:new Set(),dexC:new Set(),badges:new Set(),obj:null};
const R={role:"student",lv:1,started:true,cnt:{meals:0,study:0,attend:0,guide:0,desk:0,club:0,summit:0}};
const story={S:{titles:[],title:null},setTag(){}};
let hour=12;
const win={};
Object.assign(win,{window:win,navigator:{webdriver:true},location:{search:""},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
  document:{createElement:el,getElementById:()=>null,head:el(),body:el(),addEventListener(){},querySelector:()=>null,documentElement:{}},
  addEventListener(){},removeEventListener(){},dispatchEvent(){},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,requestAnimationFrame:()=>0,performance:{now:()=>Date.now()},
  fetch:()=>Promise.reject(new Error('no')),console,Math,JSON,Date,Promise,Object,Array,Set,Map,String,Number,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,Int8Array,Int16Array,Uint8ClampedArray,Float64Array,ArrayBuffer,DataView,WeakMap,Symbol,Proxy,Reflect,Error,TypeError,RangeError,isFinite,isNaN,parseFloat,parseInt,Boolean,Function,RegExp,devicePixelRatio:1,innerWidth:1280,innerHeight:800,
  __rpg:R,__rpgs:story.S,RPGX:{_story:story,_:{ITEMS:{},W:{bag:[],eq:{}}},_more:{M:{quizOk:0,snack:0}}},RPG:{_:{xp(){},roleOf:()=>({tag:"새내기"})}}});
win.self=win;win.globalThis=win;
const ctx=vm.createContext(win);
const run=f=>vm.runInContext(rd(f),ctx,{filename:f});
run('three.min.js');run('assets.js');run('custom.js');run('items-data.js');run('cosmetics.js');run('titles.js');
const C=win.Custom,CO=win.Cosmetics,TT=win.Titles,A=win.ASSETS,T=win.THREE;
const G={P,npcs:[],buses:[],GATE:[0,0],BUDLE:{p:[[500,500],[510,500],[510,510]]},JAHA:{p:[[-300,0],[-290,0],[-290,10]]},LIB:null,hAt:()=>10,hourOf:()=>hour,dayIdx:()=>1,nearStop:()=>null,
  toast:m=>toasts.push(m),cardOpen(){},act(){return {};},makeLabel:()=>new T.Sprite(new T.SpriteMaterial()),scene:new T.Scene()};
P.obj=new T.Group();win.__g=G;
let stage=0;win.JobsExt={stageOf:()=>stage};
const tri=m=>{let n=0;m.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count/3;});return n;};
const SRV=/^[a-z0-9]{1,12}$/;
ok('직업이 아니면 복장 없음',C.uniform()===null);
C.set('fit','hood');C.set('top','#ff6b6b');ok('학생은 상의를 바꿀 수 있음',C.S.fit==='hood');
R.role='monk';
let u=C.uniform();ok('스님 복장',!!u&&u.fit==='monkrobe'&&u.bt==='monkpants'&&u.foot==='gomusin'&&u.hs==='bald',JSON.stringify(u));
C.set('fit','tee');ok('스님은 상의가 잠김(원래 고른 값은 그대로)',C.S.fit==='hood');
C.set('hat','beanie');ok('모자는 그대로 고를 수 있음',C.S.hat==='beanie');
C.set('hs','long');ok('삭발이면 머리 모양 잠김',C.S.hs!=='long');
let o=C.toOpt(true);ok('몸에 입히는 값에 승복, 행전, 고무신, 삭발, 단주',['monkrobe','monkpants','gomusin','bald','beadhand','beanie'].every(x=>o.extra.includes(x)),o.extra.join(','));
ok('색도 승복 회색',o.top===u.top&&o.shoe===u.shoe,o.top);
let pb=C.pub();ok('남에게 보내는 look 에 복장 id',pb&&pb.fit==='monkrobe'&&pb.bt==='monkpants'&&pb.foot==='gomusin'&&pb.hs==='bald'&&pb.hand==='beadhand',JSON.stringify(pb));
ok('서버가 받는 id 꼴',['fit','bt','foot','hs','hand'].every(k=>SRV.test(pb[k])));
const plain=C.avatar({kind:'c'}),mk=C.avatar(pb);ok('다른 사람 화면에서도 승복 메시',tri(mk)>tri(plain),tri(mk)+' vs '+tri(plain));
stage=2;u=C.uniform();ok('2단계부터 가사',u.fit==='monkrobe2');pb=C.pub();ok('가사도 실림',pb.fit==='monkrobe2');
const m2=C.avatar(pb);ok('가사 메시가 더 있음',tri(m2)>tri(mk));
C.setMeta('jbald',false);u=C.uniform();ok('삭발 끄면 머리는 풀림',!u.hs&&!C.uniLocked('hs'));C.set('hs','bun');ok('머리 모양 고르기',C.S.hs==='bun');C.setMeta('jbald',true);
C.set('hand','coffee');o=C.toOpt(true);ok('손을 고르면 단주 대신 그 소품',o.extra.includes('coffee')&&!o.extra.includes('beadhand'));C.set('hand','none');
R.role='pastor';stage=0;u=C.uniform();ok('목사 복장',u.fit==='clerical'&&u.bt==='pants'&&u.foot==='loafer'&&!u.hs,JSON.stringify(u));
pb=C.pub();ok('목사 look: 칼라 셔츠, 작은 책',pb.fit==='clerical'&&pb.hand==='book'&&pb.foot==='loafer'&&pb.hs!=='bald',JSON.stringify(pb));
stage=3;ok('목사 2단계부터 영대',C.uniform().fit==='clerical2');
const pm=C.avatar(C.pub());ok('목사 메시',tri(pm)>tri(plain));
R.role='student';ok('직업을 바꾸면 풀림',C.uniform()===null&&C.toOpt(true).extra.includes('hood'));
R.started=false;R.role='monk';ok('입학 전에는 복장 없음',C.uniform()===null);
const src=rd('custom.js');ok('잠금 안내 문구',src.includes('직업 복장 (직업을 바꾸면 풀려요)'));
let fails=results.filter(r=>r[0]==='FAIL');for(const r of results)if(r[0]==='FAIL'||process.argv.includes('-v'))console.log(r.join('  '));
console.log(fails.length?fails.length+' FAIL':'ALL PASS ('+results.length+')');process.exit(fails.length?1:0);
