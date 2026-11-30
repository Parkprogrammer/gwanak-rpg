// 단톡 퀴즈(chat-quiz.js) Node 검증: node tests/chatquiztest.js
// 시간표(:05부터 10분마다, 다른 정시 놀이와 시작 분이 안 겹침), 회차마다 같은 문제, 초성, 정답 고르기(한국어, 영어),
// 함께하기 채팅 판정(문제 시간 안 첫 정답, 옛 채팅 무시), 혼자 풀기, 보상, 가운뎃점.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};
const src=rd("chat-quiz.js");
ok("문법",(()=>{try{new Function(src);return true;}catch(e){return false;}})());
ok("가운뎃점 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야/.test(src));
ok("index.html 쉬는 틈 모듈 목록에 chat-quiz.js",/data-idle="[^"]*\bchat-quiz\.js\b/.test(rd("index.html")));

const mk=()=>{const e={children:[],style:{},classList:{contains:()=>false},className:"",setAttribute(){},addEventListener(){},querySelector:()=>null,insertBefore(c){this.children.push(c);return c;},appendChild(c){this.children.push(c);return c;},firstChild:null,innerHTML:""};return e;};
const els={"net-box":mk()};
let clock=0;const toasts=[],grants=[],said=[];let status="off",me={id:"u1"};const chatFns=[];
const ctx={console,Math,Date,JSON,String,Number,Object,Array,Set,Map,isNaN,setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},navigator:{webdriver:true},
  localStorage:{getItem:()=>null,setItem(){}},location:{search:""},
  document:{readyState:"complete",body:{classList:{contains:()=>false}},head:mk(),hidden:false,activeElement:null,createElement:mk,getElementById:id=>els[id]||null,addEventListener(){}},
  addEventListener(){},__g:{toast:t=>toasts.push(t)},Balance:{grant:(k,t,o)=>grants.push([k,t,o.xp])},
  __net:{now:()=>clock,status:()=>status,me:()=>status==="online"?me:null,on:(ev,f)=>{if(ev==="chat")chatFns.push(f);},say:(t,s)=>said.push([t,s])}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx,{filename:"chat-quiz.js"});
const Q=ctx.ChatQuiz;ok("API",!!(Q&&Q.state&&Q.answer));

/* 시간표 */
const KST=9*3600e3;const at=(h,m,s)=>Date.UTC(2026,10,30,h,m,s||0)-KST;   // 한국 시간 h:m:s
const s1=Q.state(at(14,5,0));ok("14:05:00 = 1번 문제 시작",s1.phase==="q"&&s1.qi===0&&s1.left===30,s1);
ok("14:05:15 힌트",Q.state(at(14,5,15)).hint===true);
ok("14:05:31 = 정답 공개(사이)",Q.state(at(14,5,31)).phase==="gap");
ok("14:05:40 = 2번 문제",Q.state(at(14,5,40)).qi===1);
ok("14:07:00 = 끝, 다음은 14:15",(()=>{const s=Q.state(at(14,7,0));return s.phase==="idle"&&s.next===at(14,15,0);})());
const starts=[];for(let m=0;m<60;m++){const s=Q.state(at(14,m,0));if(s.phase==="q"&&s.qi===0&&s.left===30)starts.push(m);}
ok("시작 분은 :05 :15 :25 :35 :45 :55",JSON.stringify(starts)==="[5,15,25,35,45,55]",starts);
ok("공동 보스, 번개 모임, 월드 이벤트 분과 안 겹침",starts.every(m=>![0,10,20,30,40,50].includes(m)));
ok("회차 하나는 3분 안에 끝(2분)",Q.state(at(14,7,0)).phase==="idle");
const a=Q.qsOf(Q.slotAt(at(14,5))).map(q=>q.a),b=Q.qsOf(Q.slotAt(at(14,5,59))).map(q=>q.a);ok("같은 회차는 같은 세 문제, 겹치지 않음",JSON.stringify(a)===JSON.stringify(b)&&new Set(a).size===3,a);
ok("다음 회차는 다른 문제 조합",JSON.stringify(a)!==JSON.stringify(Q.qsOf(Q.slotAt(at(14,15))).map(q=>q.a)));

/* 자료 */
ok("문제 40개 이상, 답 겹치지 않음",Q.BANK.length>=40&&new Set(Q.BANK.map(q=>q.a)).size===Q.BANK.length);
ok("모든 문제에 영어 뜻풀이와 영어 답",Q.BANK.every(q=>q.he&&/^[a-z ]+(\|[a-z ]+)*$/.test(q.ae)),Q.BANK.filter(q=>!/^[a-z ]+(\|[a-z ]+)*$/.test(q.ae)).map(q=>q.a));
ok("초성",Q.cho("자하연")==="ㅈㅎㅇ"&&Q.cho("깔딱고개")==="ㄲㄸㄱㄱ");
const zq=Q.BANK.find(q=>q.a==="자하연");
ok("문제 글: 초성 + 뜻풀이, 힌트면 첫 글자",Q.prompt(zq,false).startsWith("ㅈㅎㅇ:")&&Q.prompt(zq,true).startsWith("자ㅎㅇ:"));
ok("정답 고르기: 한국어, 띄어쓰기, 영어 대소문자",Q.judge("자하연",zq)&&Q.judge(" 자 하 연 ",zq)&&Q.judge("Jahayeon!",zq)&&!Q.judge("자하",zq));
ok("영어 답 여럿",Q.judge("library",Q.BANK.find(q=>q.a==="중앙도서관"))&&Q.judge("Central Library",Q.BANK.find(q=>q.a==="중앙도서관")));

/* 혼자 풀기 */
clock=at(14,5,3);const q0=Q.state().q;
ok("혼자: 틀린 답",Q.answer("아무말")===false&&toasts.some(t=>/아쉬워요/.test(t)));
ok("혼자: 맞힌 답 = 사회 15 XP",Q.answer(q0.a)===true&&grants.length===1&&grants[0][0]==="social"&&grants[0][2]===15,grants);
ok("같은 문제 두 번 보상 없음",Q.answer(q0.a)===false||grants.length===1);
clock=at(14,5,33);ok("문제 시간 밖이면 안내만",Q.answer("x")===false&&toasts.some(t=>/문제 시간이 아니/.test(t)));

/* 함께하기 */
status="online";clock=at(14,15,2);const st=Q.state(),qa=st.q.a;
ok("채팅 고리 걸림",chatFns.length===1);
ok("접속 중 퀴즈 칸 입력은 전체 채팅으로",Q.answer(qa)===true&&said.length===1&&said[0][1]==="all");
const fire=m=>chatFns.forEach(f=>f(m));
fire({id:"u9",name:"옛사람",m:qa,at:at(14,6,0)});ok("옛 채팅(다른 회차)은 무시",!Q._R().res[0]);
fire({id:"u2",name:"민트",m:"모르겠다",at:at(14,15,4)});ok("틀린 말은 무시",!Q._R().res[0]);
const g0=grants.length;fire({id:"u2",name:"민트",m:qa,at:at(14,15,5)});
ok("다른 사람이 먼저 맞힘: 기록, 나는 보상 없음",Q._R().res[0]&&Q._R().res[0].name==="민트"&&grants.length===g0&&toasts.some(t=>/민트님이 먼저/.test(t)));
fire({id:"u1",name:"나",m:qa,at:at(14,15,6)});ok("늦은 정답은 무시",Q._R().res[0].name==="민트"&&grants.length===g0);
clock=at(14,15,42);const q1=Q.state().q;fire({id:"u1",name:"나",m:q1.a,at:at(14,15,43)});ok("내가 먼저 = 보상",grants.length===g0+1);
clock=at(14,16,22);const q2=Q.state().q;fire({id:"u1",name:"나",m:q2.a,at:at(14,16,23)});ok("두 문제 맞힘(세 문제 보너스는 아직 없음)",grants.length===g0+2&&!grants.some(g=>/:all$/.test(g[1])));
clock=at(14,25,1);[0,1,2].forEach(i=>{clock=at(14,25,1+i*40);const q=Q.state().q;fire({id:"u1",name:"나",m:q.a,at:clock});});
ok("세 문제 모두 = +10 보너스",grants.some(g=>/:all$/.test(g[1])&&g[2]===10),grants.slice(-4));
ok("누적 정답 기록",Q.S.win>=6,Q.S.win);
console.log(fail?`\n${fail} FAIL`:"\nALL OK");process.exit(fail?1:0);
