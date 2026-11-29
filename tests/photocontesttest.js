// 관악 사진 콘테스트(photocontest.js) Node 검증: 주간 주제, 점수(조건, 구도, 크기, 빛), 출품 기록, 주간 정산과 명예의 벽, 저장, 점수 이벤트
// 실행: node tests/photocontesttest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","photocontest.js"]);
const C=W.window.PhotoContest;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!C&&C.THEMES.length>=18);
const th=C.themes(5);ok("주제 셋, 겹침 없음",th.length===3&&new Set(th.map(t=>t.id)).size===3);
const T=id=>C.THEMES.find(t=>t.id===id);
const good=C.score(T("sunset_gate"),{hour:18,subj:{gate:{ndc:[0.33,0.32],d:45}},npcs:3});ok("노을 정문 잘 찍으면 90점 넘음",good.cond&&good.total>=90,good.total);
const center=C.score(T("sunset_gate"),{hour:18,subj:{gate:{ndc:[0.7,-0.8],d:45}},npcs:3});ok("구도가 나쁘면 낮음",center.total<good.total,center.total);
const noon=C.score(T("sunset_gate"),{hour:12,subj:{gate:{ndc:[0.33,0.33],d:45}}});ok("시간대 안 맞으면 조건 실패",!noon.cond&&noon.total<=15);
const cat=C.score(T("cat_selfie"),{hour:12,cats:[{ndc:[0.3,-0.3],d:2.5}]});ok("고양이 셀카",cat.cond&&cat.total>70,cat.total);
ok("비 주제는 비가 와야",!C.score(T("rain_jaha"),{hour:12,rain:false,subj:{jaha:{ndc:[0,0],d:30}}}).cond);
// 이번 주 첫 주제로 출품
const t0=C.themes()[0];const ctx={hour:t0.h?(t0.h[0]+0.2)%24:12,rain:true,season:t0.se||"spring",alt:300,subj:{},cats:[{ndc:[0.33,0.33],d:2},{ndc:[-0.3,0.3],d:3}],npcs:8,bus:{ndc:[0.33,0.33],d:25}};if(t0.lm)ctx.subj[t0.lm]={ndc:[0.33,0.33],d:45};
const r=C.submit(ctx,"data:x");ok("출품 기록",r&&r.r.cond&&C.S.wk.best[r.t.id]===r.r.total,r&&r.t.id+" "+r.r.total);
ok("점수 이벤트 photo_week",W.events.some(e=>e.kind==="photo_week")&&W.events.some(e=>e.kind==="photo_score"));
W.setT(7*1440+12*60);const pay0=W.P.pay;const rank=C.payWeek();ok("주간 정산",rank>=1&&W.P.pay>pay0,rank);ok("명예의 벽",C.S.hall.length===1&&C.S.hall[0].img==="data:x");ok("두 번 안 줌",C.payWeek()===null);
ok("저장 ext.photocontest",!!W.window.RPGSave.ext.photocontest.collect().hall);
C.open();ok("카드",W.els.cbody.innerHTML.includes("data-pc"));C.open("hall");
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../photocontest.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
