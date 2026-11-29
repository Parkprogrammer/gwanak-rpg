// 관악 캠퍼스 라디오(radio.js) Node 검증: 시간대, 멘트(게임 상태 반영), 사연 보내기와 방송, 하루 제한, 객원 DJ 정산, 저장, 점수
// 실행: node tests/radiotest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","fishing.js","radio.js"]);
const R=W.window.Radio;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!R);
ok("시간대",R.seg(8).id==="morning"&&R.seg(12).id==="lunch"&&R.seg(23).id==="night"&&R.seg(1).id==="night"&&R.seg(4).id==="dawn");
const dl=R.dynLines();ok("멘트에 월척 대상 반영",dl.some(t=>t.includes("월척")),dl.length);
W.g.RAIN.visible=true;ok("비 오면 비 멘트",R.dynLines().some(t=>t.includes("비가")));W.g.RAIN.visible=false;
ok("멘트 한 줄",typeof R.line()==="string"&&R.line().length>3);
ok("사연 보내기",R.send("thanks",0,1)&&R.send("brag",2,0));ok("하루 두 통",!R.send("worry",0,0));
const t=R.air(true);ok("사연 방송",t&&t.includes("우산")&&R.S.aired.length===1,t);ok("인맥 지급",W.P.rep>0,W.P.rep);
W.setT(1440+12*60);ok("다음 날 다시 보낼 수 있음",R.send("lost",1,2));
ok("학생회관 밖이면 생방송 막힘",R.live("lunch")===false);
const f=R.finishLive("lunch",13);ok("생방송 만점 청취율",f.rating>=11.5,f.rating);ok("점수 radio_rating",W.events.some(e=>e.kind==="radio_rating"));
ok("켜기 끄기",R.toggle(true)===true&&R.toggle(false)===false);
ok("저장 ext.radio",W.window.RPGSave.ext.radio.collect().aired.length===1);
R.open("send");ok("사연 카드",W.els.cbody.innerHTML.includes("data-send"));R.open("dj");R.open("listen");
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../radio.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
