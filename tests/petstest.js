// 캠퍼스 동반자(pets.js) Node 검증: 만나는 곳, 먹이와 친밀도, 하루 제한, 데려오기, 함께 걷기 레벨과 채집, 돕기 수치, 펫 자랑 대회, 저장
// 실행: node tests/petstest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","pets.js"]);
const P=W.window.Pets;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!P&&Object.keys(P.SPECIES).length===4);
W.g.CATS=[{x:10,z:10}];W.P.x=11;W.P.z=10;ok("고양이 곁이면 cat",P.near()==="cat");W.P.x=80;W.P.z=140;ok("자하연이면 duck",P.near()==="duck");
W.P.x=11;W.P.z=10;ok("먹이 사기",P.buy("treat",6)&&P.S.food.treat===6);
const f1=P.feed("cat","treat");ok("좋아하는 먹이 +20",f1&&f1.fav&&f1.aff===20);ok("하루 한 번",P.feed("cat","treat")===null);
ok("쓰다듬기 +4",P.pet("cat")===24);
for(let d=1;d<5;d++){W.setT(d*1440+600);P.feed("cat","treat");}ok("친밀도 100",P.S.aff.cat===100,P.S.aff.cat);
ok("데려오기",P.adopt("cat","치즈")&&P.S.cur==="cat");ok("점수 pet_level",W.events.some(e=>e.kind==="pet_level"));
ok("고양이 몬스터 경고 거리",P.perk("warn")>=25&&P.perk("fish")===0);
P.walk(3000);ok("함께 걸으면 레벨",P.plv(P.cur())>=2,P.plv(P.cur()));
P.S.aff.squirrel=100;P.adopt("squirrel","도토리");let found=0;for(let i=0;i<40;i++){const r=P.walk(500);if(r)found++;}ok("다람쥐 채집",found>5&&W.bag.some(b=>b==="pet_acorn"||b==="pet_berry"),found);
P.S.aff.duck=100;P.adopt("duck","꽥꽥이");ok("오리는 낚시 입질 보너스",P.perk("fish")>0.1);
const sh=P.show(30);ok("펫 자랑 대회",sh&&sh.sc>20&&sh.rank>=1,JSON.stringify(sh&&{sc:sh.sc,rank:sh.rank}));ok("주에 한 번",P.show(30)===null);
ok("저장 ext.pets",Object.keys(W.window.RPGSave.ext.pets.collect().own).length===3);
P.open();ok("카드",W.els.cbody.innerHTML.includes("data-buy"));
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../pets.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
