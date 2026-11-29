// 관악 낚시(fishing.js) Node 검증: 장소 판정, 조건별 어종, 낚은 뒤 정산과 도감, 주간 대회, 저장, 점수 이벤트
// 실행: node tests/fishingtest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","fishing.js"]);
const F=W.window.Fishing;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!F&&F.CATCH.length>=30,F&&F.CATCH.length);
ok("ID 겹침 없음",new Set(F.CATCH.map(c=>c.id)).size===F.CATCH.length);
W.P.x=80;W.P.z=140;ok("자하연 안이면 jaha",F.spotHere()==="jaha");
W.P.x=95;W.P.z=140;ok("자하연 물가 5m면 jaha",F.spotHere()==="jaha");
W.P.x=500;ok("멀면 null",F.spotHere()===null);
const night=F.pool("jaha",{hour:2,season:"autumn",rod:3}).map(c=>c.id);const day=F.pool("jaha",{hour:13,season:"spring",rod:0}).map(c=>c.id);
ok("새벽 가을 명인대: 대왕 잉어, 메기",night.includes("jaha_king")&&night.includes("catfish"),night.join());
ok("낮 봄 기본대: 대왕 잉어, 메기 없음",!day.includes("jaha_king")&&!day.includes("catfish"));
ok("계곡엔 버들치, 잉어 없음",F.pool("valley",{hour:12,season:"summer"}).some(c=>c.id==="dace")&&!F.pool("valley",{hour:12}).some(c=>c.id==="carp"));
const cnt={};for(let i=0;i<3000;i++){const c=F.roll("jaha",{hour:13,season:"spring",bait:false});cnt[c.r]=(cnt[c.r]||0)+1;}
ok("흔한 것이 많이 나옴",(cnt[1]||0)>(cnt[3]||0)*3,JSON.stringify(cnt));
W.P.x=80;W.P.z=140;const pay0=W.P.pay;const r=F.land("crucian",22.5);
ok("낚으면 도감에 기록",F.S.dex.crucian&&F.S.dex.crucian.max===22.5);
W.click("기증");ok("기증하면 돈",W.P.pay>pay0,W.P.pay-pay0);
F.land("carp",50);ok("잉어는 기증 버튼 없음",!W.acts.some(a=>a.l.includes("기증")));W.click("놓아주기");ok("방생 수첩",F.S.rel===1);
F.land("card",0);W.click("분실물");ok("분실물 반환",F.S.lost===1);
F.land("feather",0);W.click("가방");ok("깃털 가방",W.bag.includes("fish_feather"));
ok("점수 이벤트 fish_biggest",W.events.some(e=>e.kind==="fish_biggest"&&e.value===50&&e.better==="high"));
const wk=F.weekly(0);F.land(wk.t.id,wk.t.sz[1]);ok("주간 대상 기록",F.S.wk.best===wk.t.sz[1]);
W.setT(7*1440+12*60);const rank=F.payWeek();ok("주간 정산 1위",rank===1,rank);ok("두 번 정산 안 됨",F.payWeek()===null);
ok("RPGSave ext.fishing",!!W.window.RPGSave.ext.fishing&&W.window.RPGSave.ext.fishing.collect().dex.carp.n===1);
F.open("dex");ok("도감 카드",/Dex|도감/.test(W.els.cbody.innerHTML));F.open("shop");ok("가게 카드",W.els.cbody.innerHTML.includes("data-rod"));
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../fishing.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
