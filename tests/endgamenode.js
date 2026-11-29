// 엔드게임 2차 빠른 검증(브라우저 없이 vm): node tests/endgamenode.js
const fs=require('fs'),vm=require('vm');
const toasts=[];let cardT="",acts=[];
const B=[];const mk=(label,c)=>{const b={label,c,i:B.length};B.push(b);return b;};
const LIB=mk("중앙도서관",[0,0]),SU=mk("학생회관",[100,0]),ADMIN=mk("행정관",[200,0]),LAB=mk("301동",[300,500]),K=mk("규장각",[50,50]),DORM=mk("기숙사",[400,400]),LECT=mk("강의동",[10,300]);
let t=8*60;
const P={x:0,z:0,inside:null,st:80,pay:500000,rep:0,gpa:3,quests:[],riding:false,dexB:new Set()};
const G={P,B,LIB,SU,ADMIN,LABS:[LAB],LECTS:[LECT],LIBS:[LIB],DORMS:[DORM],FOODS:[SU],GATE:[-200,-400],BUDLE:{p:[[0,0],[10,0],[10,10]]},STOPS:[],BYDONG:new Map([["301",LAB],["103",K]]),
  D:{bounds:[0,0,200,200]},BASE:0,hAt:()=>10,poiBy:()=>({c:[5,5]}),npcs:Array.from({length:30},(_,i)=>({id:i,name:"n"+i,met:false})),
  dayIdx:()=>Math.floor(t/1440),hourOf:()=>(t%1440)/60,wday:()=>Math.floor(t/1440)%7,get t(){return t},set t(v){t=v},skipMinutes:m=>{t+=m},
  toast:m=>toasts.push(m),cardOpen:(a,b,c)=>{cardT=a+" | "+b;acts=[];},act:(l,f)=>{acts.push([l,f]);return {};},closeCard:()=>{},renderBuildingCard:()=>{},post:()=>{},badge:()=>{}};
const R={role:"student",lv:12,xp:0,xpDay:0,started:true,cnt:{study:0,lect:0,desk:0,fix:0,guide:0,meet:0},s:{paper:0},climb:0,log:[],queue:[],evDone:new Set(),lab:LAB};
const xp=(n)=>{R.xp+=n;R.xpDay+=n;};
const EVENTS=[];
const ROLES={student:{name:"새내기",icon:"🎒"},grad:{name:"대학원생",icon:"🧪"},prof:{name:"교수",icon:"📚"}};
const story={S:{titles:[],title:null},giveTitle(t){story.S.titles.push(t);story.S.title=t;}};
const RPGX={_deep:{D:{wins:0,battles:0,skills:{}},SKILLS:[],skillCard:()=>{},battle:(f,o)=>o.onEnd(true,false,{turn:2}),BOSS:{hp:180,atk:[10,17],moves:["x"]}},_grow:{},_:{stat:k=>5,BOSSES:[]},_story:story};
const custom={S:{hat:"none",hand:"none",fit:"tee",neck:"none"},set(k,v){custom.S[k]=v;},UNLOCK:{}};
const regs={};
const win={RPGX,RPG:{_:{xp,st:n=>{P.st+=n},stat:(k,n,lo,hi)=>{R.s[k]=Math.min(hi,(R.s[k]||0)+n)},mental:()=>{},EVENTS,ROLES,roleOf:()=>ROLES[R.role],good:()=>true}},
  __g:G,__rpg:R,RPGSave:{register:(k,o)=>regs[k]=o},Custom:custom,__rpgid:{unlocked:new Set(),wallet:{},meta:{maxLv:12}},Balance:{state:()=>({salt:"s"}),grant:(k,tg,o)=>{if(o.xp)xp(o.xp);if(o.money)P.pay+=o.money;if(o.rep)P.rep+=o.rep;return o;}}};
win.window=win;
const ctx=vm.createContext({window:win,navigator:{webdriver:true},location:{search:""},document:{addEventListener(){},getElementById:()=>({hidden:true})},performance:{now:()=>Date.now()},
  setTimeout:(f)=>0,console,RPGSave:win.RPGSave,QuestNav:undefined,localStorage:{getItem:()=>null,setItem(){}},Math,JSON,Object,Array,Set,Map,String,Number,Date,isFinite});
win.Grow={Z:{sk:{study:{l:3},body:{l:2}}},SK:{study:{e:'📖',n:'공부'},body:{e:'💪',n:'몸'}}};
const WILDL=[{id:'a',c:'daily'},{id:'b',c:'daily'},{id:'c',c:'animal'}];
const Wild={WILD:WILDL,S:{reg:{},shiny:{},win:0},catOf:w=>w.c};const ItemsData={MATS:[{id:'m1',rar:0},{id:'m2',rar:3}],MAT:{m1:{},m2:{}}};
const Items={S:{seen:{},tot:{gather:0,craft:0,drop:0}},add(id){Items.S.seen[id]=1;},name:id=>id};const Fishing={CATCH:[{id:'f1',k:'fish'}],S:{dex:{},casts:0}};
const Legends={S:{done:{}},L:{legends:new Array(10).fill(0)}};const Explore={totalPct:()=>0};const reported=[];const PlayKit={score:(k,v,o)=>reported.push([k,v])};
Object.assign(win,{Wild,ItemsData,Items,Fishing,Legends,Explore,PlayKit});Object.assign(ctx,{Wild,ItemsData,Items,Fishing,Legends,Explore,PlayKit,addEventListener(){},Date});
G.NAMED=[1,2,3,4];G.P.dexB=new Set();
for(const f of ['rpg-peak.js','rpg-tree.js','rpg-endgame.js'])vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..',f),'utf8'),ctx);


const Eg=win.Endgame;const ok=(n,c,i)=>console.log((c?"PASS":"FAIL")+" | "+n+(c?"":" | "+JSON.stringify(i)));
ok("백과 0%",Eg.codex().pct===0,Eg.codex());
Wild.S.reg={a:1,b:1,c:1};Items.S.seen={m1:1,m2:1};Fishing.S.dex={f1:1};
const c=Eg.codex();ok("백과 일부",c.pct>25&&c.pct<100,c.pct);Eg.tierCheck(c.pct);ok("25% 단계: 칭호, 트리 점수",story.S.titles.includes("관악 백과 입문")&&Eg.treePts()>=2&&win.Tree.points().from.ex>=2,[story.S.titles,Eg.treePts()]);
Eg.setsCheck();ok("컬렉션 세트(일상, 동물, 물고기, 희귀)",Eg.setsDone().length>=4,Eg.Z.sets);ok("세트 효과가 bon에",win.Peak.bon("luck")>=0.04,win.Peak.bon("luck"));
R.role="student";R.lv=45;win.__rpgid.meta.maxLv=45;Eg.hqRoll();ok("고레벨 의뢰 하루 3 + 주 5",Eg.Z.hq.ids.length===3&&Eg.Z.hq.wids.length===5,Eg.Z.hq);
const k=Eg.Z.hq.ids[0];const g=Eg.hqGoal(k,0);ok("난이도 2단계 목표",g>0,g);
// 목표 채우기: 해당 값 직접 올림
const bump={study:()=>R.cnt.study+=g,walk:()=>win.Peak.Z.walk+=g,climb:()=>R.climb+=g,wildw:()=>Wild.S.win+=g,gather:()=>Items.S.tot.gather+=g,craft:()=>Items.S.tot.craft+=g,drop:()=>Items.S.tot.drop+=g,fish:()=>Fishing.S.casts+=g,deep:()=>win.Peak.Z.deep.boss+=g,abyss:()=>Eg.Z.ab.runs+=g,raid:()=>win.Peak.Z.raid.clears+=g,met:()=>{let n=0;for(const x of G.npcs)if(!x.met&&n<g){x.met=true;n++;}},events:()=>{for(let i=0;i<g;i++)R.log.push("x")},wins:()=>RPGX._deep.D.wins+=g};
(bump[k]||(()=>{Eg.Z.hq.base[k]-=g;}))();const n0=Eg.Z.hq.n;Eg.hqCheck();ok("고레벨 의뢰 하나 완료 ("+k+")",Eg.Z.hq.n>n0&&Eg.Z.hq.done[k]);
P.st=100;R.lv=45;RPGX._deep.FOES=[{n:"x",hp:10,atk:[1,2],moves:["a"]}];ok("관악 심연 입장",Eg.abyss(true));
const run=lbl=>{const a=acts.find(x=>x[0].includes(lbl));a[1]();};run("층부터");for(let i=0;i<12;i++){const a=acts.find(x=>/층으로/.test(x[0]));if(!a)break;a[1]();}run("돌아간다");
ok("심연 10층 넘게, 기록 지점 10층",Eg.Z.ab.best>=10&&Eg.Z.ab.cp===10,Eg.Z.ab);
ok("주간 보스 처치",Eg.wboss(true)&&Eg.Z.wb.kills===1);
win.Peak.Z.adv3.student=1;win.Peak.Z.spec.student="ace";ok("프레스티지",Eg.prestige()&&Eg.Z.pres.student===1&&!win.Peak.Z.spec.student&&Eg.statB("INT")>=1);
Eg.report();ok("랭킹 보고(codex, abyss, hq, wboss)",["codex","abyss","hq","wboss"].every(k=>reported.some(r=>r[0]===k)),reported.map(r=>r[0]));
Eg.onRank({k:"abyss",s:"week",me:{r:2},top:[{n:"가",v:20},{n:"나",v:12}]});ok("주간 3위 안: 칭호와 트로피",Eg.Z.trophies.length===1);
Eg.onRank({k:"abyss",s:"week",me:{r:3},top:[{n:"가"},{n:"다"}]});ok("순위 하락 기록",Eg.Z.ranks["abyss|week"]===3);
const bb=Eg.Z.ab.best;const sv=Eg.collect();Eg.apply({});ok("초기화",Eg.Z.ab.best===0);Eg.apply(sv);ok("저장 왕복",Eg.Z.ab.best===bb&&Eg.Z.pres.student===1);
Eg.card();ok("카드",/관악 백과/.test(cardT),cardT);
