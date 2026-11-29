// 자랑거리(brag*.js) 빠른 검증, 브라우저 없이 vm: node tests/bragtest.js
// 업적 수와 점수, 숨은 업적 힌트, 극악 수집(변종 확률, 조합, 옥상, 절기), 읽을거리 분량과 해금, 단서, 주간호 1면, 진열장 코드, 글 규칙(가운뎃점)을 본다.
const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.join(__dirname,'..');
const ok=(n,c,i)=>{console.log((c?"PASS":"FAIL")+" | "+n+(c?"":" | "+JSON.stringify(i)));if(!c)process.exitCode=1;};
let t=8*60;const toasts=[],posts=[];let cardT="",acts=[];
const B=[];const mk=(label,dong,c,k,fl)=>{const b={label,dong,c,k,fl:fl||4,i:B.length,inCampus:true};B.push(b);return b;};
const LIB=mk("중앙도서관","62",[0,0],"library"),SU=mk("학생회관","63",[100,0],"su"),ADMIN=mk("행정관","60",[200,0],"admin");
const E301=mk("301동","301",[300,500],"lab",9),K103=mk("규장각","103",[50,50],"x",3);for(let i=0;i<20;i++)mk("동"+i,String(400+i),[i*10,900],"lect",3);
const P={x:0,z:0,inside:null,st:80,pay:500000,rep:0,gpa:3,riding:false,dexB:new Set(),dexC:new Set(),dexF:new Set(),badges:new Set(),obj:{userData:{},position:{x:0,z:0}}};
const G={P,B,LIB,SU,ADMIN,BYDONG:new Map(B.map(b=>[b.dong,b])),GATE:[-200,-400],JAHA:{c:[40,40]},BUDLE:{c:[-100,200]},hAt:()=>50,npcs:[],
  dayIdx:()=>Math.floor(t/1440),hourOf:()=>(t%1440)/60,get t(){return t},dateOf:d=>"d"+d,toast:m=>toasts.push(m),post:(a,b)=>posts.push(b),
  cardOpen:(a,b,c)=>{cardT=a+" | "+b+" | "+c;acts=[];},act:(l,f)=>{acts.push([l,f]);},closeCard:()=>{},exitBuilding:()=>{}};
const store={};const timers=[];
const win={__g:G,__rpg:{lv:3,role:"student"},RPG:{_:{ROLES:{student:{name:"새내기",icon:"🎒"}},xp:()=>{}}},RPGX:{_more:{TITLES:[],M:{titles:new Set()}},bcard:null,frame:null},
  RPGSave:{register:()=>{}},THREE:null};
win.window=win;
const doc={getElementById:()=>null,createElement:()=>({style:{},appendChild(){},setAttribute(){},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[]}),head:{appendChild(){}},body:{appendChild(){}},visibilityState:"visible",addEventListener(){}};
const DATA=JSON.parse(fs.readFileSync(path.join(ROOT,'brag-read.json'),'utf8'));
const ctx=vm.createContext({window:win,document:doc,navigator:{webdriver:true},location:{search:""},performance:{now:()=>Date.now()},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}},
  setTimeout:(f,ms)=>{timers.push(f);return 0;},setInterval:()=>0,addEventListener(){},console,Math,JSON,Object,Array,Set,Map,WeakMap,String,Number,Date,isFinite,Promise,
  fetch:()=>Promise.resolve({json:()=>Promise.resolve(JSON.parse(JSON.stringify(DATA)))}),btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),escape,unescape,encodeURIComponent,decodeURIComponent,Float32Array});
for(const k of Object.keys(win))if(!(k in ctx))ctx[k]=win[k];
for(const f of ['brag.js','brag-show.js','brag-rare.js','brag-read.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx,{filename:f});
const Br=win.Brag;
(async()=>{
await new Promise(r=>setTimeout(r,20));
for(let k=0;k<3;k++){const ts=timers.splice(0);ts.forEach(f=>{try{f();}catch(e){}});await new Promise(r=>setTimeout(r,10));}
const ids=Br.ACH.map(a=>a.id);ok("업적 100개 이상, id 겹침 없음",Br.ACH.length>=100&&new Set(ids).size===ids.length,Br.ACH.length);
ok("숨은 업적 10개 이상",Br.ACH.filter(a=>a.hide).length>=10,Br.ACH.filter(a=>a.hide).length);
ok("등급 다섯 가지가 다 있다",[1,2,3,4,5].every(k=>Br.ACH.some(a=>a.t===k)));
let bad=[];for(const a of Br.ACH){try{a.v();}catch(e){bad.push(a.id);}}ok("업적 값 함수가 던지지 않는다",!bad.length,bad);
win.__rpg.lv=10;Br.check(true);ok("레벨 10 업적 달성, 점수 계산",Br.got("lv5")&&Br.got("lv10")&&Br.points()===10,Br.points());
const h=Br.BY.h_still;ok("숨은 업적은 처음에 단계 0(???)",Br.stage(h)===0);Br.S.stillMax=7*60;ok("진행 2/3이면 둘째 힌트",Br.stage(h)===2,Br.stage(h));
// 극악 수집
const RR=win.BragRare;ok("변종 6종, 모두 0.1% 이하",Object.keys(RR.VAR).length===6&&Object.values(RR.VAR).every(v=>v[3]<=0.001));
ok("때와 곳 조합 12개",Object.keys(RR.COMBO).length===12);ok("24절기",RR.TERMS.length===24);
const m={w:{id:"kick",tier:1,n:"킥보드"},mats:[],g:{add(){}},H:1};RR.forceVar("aurora");win.THREE=null;RR.roll(m);ok("변종 굴림(강제)",m.brVar==="aurora");
win.Wild={mons:[m]};m.result="reg";await new Promise(r=>setTimeout(r,300));
// watchWild는 setInterval이라 직접 부른다
ok("옥상 대상 건물 수가 잡힌다",Br.TOT.roofs>=20,Br.TOT.roofs);
const hh=RR.roofHour("301");t=Math.floor(t/1440)*1440+(hh===8?9:8)*60;RR.roofTry(E301);ok("잠긴 옥상 문은 개방 시각을 알려 준다",/개방/.test(cardT)&&Br.S.roofTry["301"]===1,cardT);
t=Math.floor(t/1440)*1440+hh*60+10;RR.roofTry(E301);ok("개방 시각에는 올라간다",!!Br.S.roof["301"],cardT);
// 조합: 13일의 금요일 밤 중도
const d13=(()=>{for(let d=0;d<800;d++){const dt=new Date(2026,2,2+d);if(dt.getDate()===13&&d%7===4)return d;}return -1;})();t=d13*1440+21.5*60;P.x=0;P.z=0;RR.watchCombo();ok("13일의 금요일 밤 중앙도서관 조합",!!Br.S.combo.fri13,{d13});
// 절기
const dK=(()=>{for(let d=0;d<400;d++){const dt=new Date(2026,2,2+d);if(dt.getMonth()===2&&dt.getDate()===20)return d;}})();t=dK*1440+600;RR.watchTime();Br.S.walk+=400;RR.watchTime();ok("춘분에 300m 걸으면 절기 도장",Object.keys(Br.S.terms).length===1,Br.S.terms);
// 읽을거리
const RD=win.BragRead;ok("명예의 전당 글 60개 이상",RD.D&&RD.D.posts.length>=60,RD.D&&RD.D.posts.length);
ok("댓글 2~5개, 영어 짝",RD.D.posts.every(p=>p.c.length>=2&&p.c.length<=5&&p.en&&p.en.c.length===p.c.length));
ok("기사 20개 이상, 안내문, 책",RD.D.arts.length>=20&&RD.D.plaques.length>=15&&RD.D.books.length>=4);
ok("단서 글 12개가 조합과 짝",RD.D.posts.filter(p=>p.clue).every(p=>RR.COMBO[p.clue])&&RD.D.posts.filter(p=>p.clue).length===12);
t=2*1440+12*60;Br.S.unl={};RD.unlock(true);const n0=Object.keys(Br.S.unl).length;t=2*1440+22*60;RD.unlock(true);ok("시간대에 따라 새 글이 올라온다",Object.keys(Br.S.unl).length>n0,[n0,Object.keys(Br.S.unl).length]);
RD.readPost("q01");ok("단서 글을 읽으면 조합 힌트 단계 2",RR.comboStage("rainmoon")===2&&Br.S.clues.q01===1);
const iss=RD.takeIssue();ok("주간호 한 부를 집는다",iss&&iss.arts.length===3&&Br.S.issues[RD.week()]);
Br.S.wkBase={w:RD.week()-1,walk:0,ach:[],roof:0,vars:0,combo:0,t:0};Br.S.got.lv50={t:Date.now(),d:1};const f=RD.front();ok("지난주 영웅 업적이면 1면에 이름",f.me===1&&/최고 기록/.test(f.h),f.h);delete Br.S.got.lv50;
const pq=RD.plaqueOf("60");ok("행정관 안내문",pq&&/1975/.test(pq.b));
// 진열장, 코드
const S=win.BragShow;S.put("cup_l","test",true);const code=S.myCode();const o=S.dec(code);ok("진열장 코드 왕복",o&&o.c.includes("cup_l")&&o.lv===10,o);
ok("희귀 칭호 10개를 TITLES에 넣는다",win.RPGX._more.TITLES.filter(x=>/^br_t/.test(x[0])).length===10,win.RPGX._more.TITLES.length);
// 글 규칙
const txt=['brag.js','brag-show.js','brag-rare.js','brag-read.js','brag-read.json'].map(f=>fs.readFileSync(path.join(ROOT,f),'utf8')).join("\n");
ok("가운뎃점 없음(4·19 표기만 예외)",!txt.replace(/4·19/g,"").includes("·"));
console.log("업적",Br.ACH.length,"숨은",Br.ACH.filter(a=>a.hide).length,"글",RD.D.posts.length,"기사",RD.D.arts.length,"안내문",RD.D.plaques.length,"책",RD.D.books.length,"장",RD.D.books.reduce((a,b)=>a+b.ch.length,0));
})();
