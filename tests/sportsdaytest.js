// 관악 체육대회(sportsday.js) Node 검증: 단과대 고르기, 달리기 모의 기록, 정산과 메달, 주간 순위와 상금, 저장, 점수
// 실행: node tests/sportsdaytest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","sportsday.js"]);
const D=W.window.SportsDay;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!D&&D.COLLEGES.length===14);
const alt=Array.from({length:200},(_,i)=>({t:i*0.12,side:i%2}));const same=Array.from({length:200},(_,i)=>({t:i*0.12,side:0}));
const ta=D.sprintSim(alt,0),ts=D.sprintSim(same,0),tf=D.sprintSim(alt,20);ok("번갈아 누르면 12~14초",ta>11&&ta<14.5,ta);ok("같은 쪽만 누르면 느림",ts>ta+3,ts);ok("운동 능력이 높으면 빠름",tf<ta,tf);
D.open();ok("처음엔 단과대 고르기",W.els.cbody.innerHTML.includes("data-team"));
D.S.team="eng";D.S.teamW=0;
const r=D.result("sprint",1,{time:12.4,noTime:true});ok("1등 정산: 메달, 점수 30, 보상",D.S.medals.sprint[0]===1&&r.pts===30&&W.P.pay>100000,JSON.stringify(r.r));
ok("개인 기록",D.S.pb.sprint===12.4);ok("점수 이벤트 sprint_100 low",W.events.some(e=>e.kind==="sprint_100"&&e.better==="low"&&e.value===12.4));
D.result("tug",1,{noTime:true});ok("줄다리기 승",D.S.tugW===1&&W.events.some(e=>e.kind==="tug_wins"));
D.result("relay",2,{time:49.8,noTime:true});ok("계주 기록",D.S.pb.relay===49.8);
const t=D.table();ok("순위표 14개, 내 단과대 표시",t.length===14&&t.some(x=>x.me&&x.p>=78),JSON.stringify(t.find(x=>x.me)));
for(let i=0;i<30;i++)D.result("sprint",1,{time:12.5,noTime:true});
W.setT(7*1440+12*60);const pay0=W.P.pay;const rank=D.payWeek();ok("주간 상금",rank>=1&&W.P.pay>pay0,rank+" "+(W.P.pay-pay0));ok("두 번 안 줌",D.payWeek()===null);
ok("새 주 점수 0",D.S.wk.pts===0);
ok("대운동장 밖이면 출전 막힘",D.start("sprint")===false);
ok("저장 ext.sportsday",W.window.RPGSave.ext.sportsday.collect().team==="eng");
D.open();ok("대회 카드",W.els.cbody.innerHTML.includes("data-ev"));
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../sportsday.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
