// 농생대 텃밭(farm.js) Node 검증: 심기, 물주기, 하루 넘기기 성장, 벌레, 품질, 수확, 납품 주문과 보너스, 장터, 저장, 점수
// 실행: node tests/farmtest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","farm.js"],{tmin:60*1440+9*60});// 5월(봄)
const F=W.window.Farm;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!F&&Object.keys(F.CROPS).length===12);
F._setSite({x:0,z:0,ry:0});W.P.x=1;W.P.z=1;ok("텃밭 근처",F.here());
F.advance();
ok("봄에 상추 심기",F.plant(0,"lettuce"));ok("겨울 작물 배추는 봄에 안 됨",!F.plant(1,"cabbage"));
ok("레벨 모자라면 딸기 안 됨",!F.plant(1,"strawberry"));
ok("물주기",F.water(0));ok("같은 날 두 번 안 됨",!F.water(0));
W.setT(61*1440+9*60);F.advance();const p=F.S.plots[0];ok("하루 지나 자람",p.g>=1,p.g);
if(p.pest){p.pest=false;}F.water(0);W.setT(62*1440+9*60);F.advance();ok("이틀 물 주면 다 자람",F.S.plots[0]&&F.S.plots[0].ripe,JSON.stringify(F.S.plots[0]));
const h=F.harvest(0);ok("수확 ★3, 5개",h&&h.q===3&&h.n===5,JSON.stringify(h&&{q:h.q,n:h.n}));
ok("점수 farm_harvest",W.events.some(e=>e.kind==="farm_harvest"&&e.value===5));
F.plant(1,"lettuce");W.setT(66*1440+9*60);F.advance();ok("물 안 주면 품질 낮음",F.S.plots[1].ripe?F.harvest(1).q===1:true);
const od=F.orders();ok("주간 주문 3건",od.length===3&&od.every(o=>o.n>=2&&o.pay>0),JSON.stringify(od.map(o=>o.id+o.n)));
for(const o of od){const k=o.id+"_3";F.S.bin[k]=(F.S.bin[k]||0)+o.n;}
const pay0=W.P.pay;W.P.inside=W.g.SU;const r0=F.deliver(0);F.deliver(1);const r2=F.deliver(2);ok("납품 3건, 보너스",r0&&r2&&r2.bonus&&W.P.pay>pay0,W.P.pay-pay0);
ok("같은 주문 두 번 안 됨",F.deliver(0)===null);
F.S.bin.lettuce_1=2;const s=F.sell("lettuce");ok("장터 판매",s&&s.money>0);ok("가방에 넣기",F.eat("lettuce")&&W.bag.includes("farm_lettuce"));
ok("저장 ext.farm",!!W.window.RPGSave.ext.farm.collect().plots);
F.open("plot");ok("밭 카드",W.els.cbody.innerHTML.includes("data-"));F.open("ord");F.open("bin");
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../farm.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
