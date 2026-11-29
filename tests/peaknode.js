// 고레벨/전직 빠른 검증(브라우저 없이 vm): node tests/peaknode.js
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
const RPGX={_deep:{D:{wins:0},battle:(f,o)=>o.onEnd(true,false,{turn:2}),BOSS:{hp:180,atk:[10,17],moves:["x"]}},_grow:{},_:{stat:k=>5,BOSSES:[]},_story:story};
const custom={S:{hat:"none",hand:"none",fit:"tee",neck:"none"},set(k,v){custom.S[k]=v;},UNLOCK:{}};
const regs={};
const win={RPGX,RPG:{_:{xp,st:n=>{P.st+=n},stat:(k,n,lo,hi)=>{R.s[k]=Math.min(hi,(R.s[k]||0)+n)},mental:()=>{},EVENTS,ROLES,roleOf:()=>ROLES[R.role],good:()=>true}},
  __g:G,__rpg:R,RPGSave:{register:(k,o)=>regs[k]=o},Custom:custom,__rpgid:{unlocked:new Set(),wallet:{},meta:{maxLv:12}},Balance:{state:()=>({salt:"s"}),grant:(k,tg,o)=>{if(o.xp)xp(o.xp);if(o.money)P.pay+=o.money;if(o.rep)P.rep+=o.rep;return o;}}};
win.window=win;
const ctx=vm.createContext({window:win,navigator:{webdriver:true},location:{search:""},document:{addEventListener(){},getElementById:()=>({hidden:true})},performance:{now:()=>Date.now()},
  setTimeout:(f)=>0,console,RPGSave:win.RPGSave,QuestNav:undefined,localStorage:{getItem:()=>null,setItem(){}},Math,JSON,Object,Array,Set,Map,String,Number,Date,isFinite});
vm.runInContext(fs.readFileSync(''+require('path').join(__dirname,'..','rpg-peak.js')+'','utf8'),ctx);
const Pk=win.Peak;const ok=(n,c,i)=>console.log((c?"PASS":"FAIL")+" | "+n+(c?"":" | "+JSON.stringify(i)));
Pk.tick();
// 1차 전직
ok("1차 시험 시작",Pk.pickSpec("ace")&&Pk.Z.jq.student&&Pk.Z.jq.student.i===0);
Pk.tick();R.cnt.study+=95;Pk.tick();ok("1단계(공부 90분) 통과",Pk.Z.jq.student.i===1,Pk.Z.jq.student);
const st=Pk.jqStep();ok("2단계 do",st.k==="do");st.fx();Pk.jqAdvance();ok("1차 전직 완료(QUIET 즉시 전직식)",Pk.Z.spec.student==="ace"&&Pk.jobName()==="수석 트랙"&&custom.S.hand==="book",[Pk.Z.spec,custom.S]);
ok("칭호",story.S.titles.includes("관악 수석"),story.S.titles);
// 상시 효과
const s0=R.cnt.study;Pk.tick();R.cnt.study+=10;Pk.tick();ok("공부 +15%",Math.abs(R.cnt.study-s0-11.5)<0.01,R.cnt.study-s0);
// 전문 기술
P.inside=LIB;ok("전문 기술",!!Pk.useAct(LIB)&&!Pk.useAct(LIB));P.inside=null;
// 2차 전직
R.lv=25;ok("2차 시험",Pk.jqStart(2,"ace"));Pk.tick();R.cnt.study+=301;Pk.tick();ok("2차 1단계",Pk.Z.jq.student.i===1);
P.inside=K;Pk.tick();ok("2차 2단계 go(규장각)",Pk.Z.jq.student.i===2,Pk.Z.jq.student);P.inside=null;Pk.jqAdvance();
ok("2차 전직 완료",Pk.Z.adv.student===1&&Pk.jobName()==="조기 졸업 후보"&&RPGX._.stat("INT")===8,[Pk.Z.adv,RPGX._.stat("INT")]);
// 진로 전직
R.lv=25;const c=Pk.CAREER[0];ok("진로 전직 가능",Pk.careerOk(c));Pk.career(c);ok("대학원생 신분증 열림",win.__rpgid.unlocked.has("grad")&&Pk.Z.career.grad&&!Pk.Z.career.grad.done);
R.role="grad";R.lv=1;Pk.tick();ok("새 신분 Lv 10에서 시작",R.lv===10&&Pk.Z.career.grad.done,R.lv);
// 명성
R.role="student";R.lv=21;Pk.tick();Pk.tick();const before=Pk.Z.rn.pts+Pk.Z.rn.rank*800;R.xpDay+=1000;Pk.tick();const g=Pk.Z.rn.pts+Pk.Z.rn.rank*800-before;ok("명성 30%",Math.abs(g-300)<1,g);
Pk.gain(3000);ok("명성 등급, 배분",Pk.Z.rn.rank>=1&&Pk.alloc("luck")&&Pk.bon("luck")>0);
R.lv=40;R.xp=500;R.xpDay+=500;const b2=Pk.Z.rn.pts+Pk.Z.rn.rank*800;Pk.tick();ok("상한 없음: Lv 40에서도 XP 유지, 명성 30%",R.xp===500&&Math.abs(Pk.Z.rn.pts+Pk.Z.rn.rank*800-b2-150)<1);
// 주간 도전
R.lv=22;const w=Pk.week();const id=w.ids.includes("study")?"study":w.ids[0];if(id==="study")R.cnt.study+=600;else w.base[id]-=1e6;const m0=Pk.Z.medals;Pk.claimCheck();ok("주간 도전 하나 완료 ("+w.ids.join(",")+")",Pk.Z.medals>m0&&Pk.Z.wk.done[id]);

// 3차 전직, 레벨 구간, 고난도 지역, 전설 보스, 고레벨 주간
R.role="student";R.lv=40;Pk.tick();ok("3차 시험",Pk.jqStart(3,"ace"));R.cnt.study+=601;Pk.tick();P.inside=K;Pk.tick();P.inside=null;Pk.jqAdvance();
ok("3차 전직 완료",Pk.Z.adv3.student===1&&Pk.jobName()==="관악 최우등 졸업생"&&RPGX._.stat("INT")===10,[Pk.jobName(),RPGX._.stat("INT")]);
R.lv=60;Pk.bandCheck();ok("구간 칭호",story.S.titles.includes("관악의 고수")&&story.S.titles.includes("관악 육십 계단"));
const run=lbl=>{const a=acts.find(x=>x[0].includes(lbl));if(!a)throw new Error("no act "+lbl+" in "+acts.map(x=>x[0]).join("/"));a[1]();};
P.st=100;ok("지하 서고 시작",Pk.deep("tunnel",true));run("내려간다");let guard=0;while(!/완주|탐사 끝/.test(cardT)&&guard++<60){const a=acts.find(x=>/맞서|맞선다|다음 층|더 깊이/.test(x[0]))||acts[0];a[1]();}
ok("지하 서고 완주",Pk.Z.deep.clears.tunnel===1&&Pk.Z.deep.boss===1,[cardT,Pk.Z.deep]);
Pk.Z.raid.tier=3;R.lv=50;ok("전설 난이도 열림, 보스 넷",Pk.tierOpen(4)&&Pk.raidFoes(4).length===4);
Pk.Z.wk.w=-1;win.__rpgid.meta.maxLv=50;const w2=Pk.week();ok("고레벨 주간 도전(어려움 2개)",w2.ids.filter(id=>Pk.CH[id].h).length===2,w2.ids);
// 새 학기, 저장
t=28*1440+600;ok("새 학기",Pk.nextSem("notes")&&Pk.Z.sem.n===2&&EVENTS.filter(e=>e.when()).length===8);
const sv=regs.peak.collect();regs.peak.apply({});ok("초기화",!Pk.Z.spec.student);regs.peak.apply(sv);ok("저장 왕복",Pk.Z.spec.student==="ace"&&Pk.Z.adv.student===1&&Pk.Z.sem.n===2);
Pk.card();ok("수첩 카드",/고학년 수첩/.test(cardT)&&acts.length>0,cardT);
console.log(acts.map(a=>a[0]).join(" / "));
