// 음대 합주실(ensemble.js) Node 검증: 악보 생성(결정적, 해금 순 난이도), 판정, 등급, 정산, 동료 배율, 버스킹 보너스, 저장, 점수
// 실행: node tests/ensembletest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","ensemble.js"]);
const M=W.window.Ensemble;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!M&&M.SONGS.length===8);
const a=M.chart("jaha"),b=M.chart("jaha");ok("같은 곡 같은 악보",JSON.stringify(a)===JSON.stringify(b)&&a.length>20,a.length);
const nps=id=>{const s=M.SONGS.find(x=>x.id===id);const c=M.chart(id);return c.length/(s.beats*60/s.bpm);};
ok("어려운 곡일수록 촘촘",nps("gwanak")>nps("warmup")*1.8,nps("warmup").toFixed(2)+" "+nps("gwanak").toFixed(2));
ok("줄은 0~3",M.SONGS.every(s=>M.chart(s.id).every(n=>n.lane>=0&&n.lane<4)));
ok("판정",M.judge(0.03,"guitar")===2&&M.judge(0.1,"guitar")===1&&M.judge(0.15,"guitar")===0&&M.judge(0.13,"drum")===1);
ok("등급",M.grade(0.97)==="S"&&M.grade(0.9)==="A"&&M.grade(0.8)==="B"&&M.grade(0.5)==="C");
const n=M.chart("warmup").length;const r=M.finish("warmup",{p:n,g:0,m:0,combo:n,max:n,score:n*400},{});
ok("정산: S, 풀콤보, 최고 기록",r.gr==="S"&&r.fc&&M.S.best.warmup===r.score,JSON.stringify({gr:r.gr,s:r.score}));
ok("경험치 지급",W.xp>0,W.xp);ok("점수 이벤트 rhythm_warmup",W.events.some(e=>e.kind==="rhythm_warmup"&&e.better==="high"));
M.S.xp=5000;ok("레벨 오르면 동료, 버스킹 보너스",M.lv().lv>=7&&M.buskBonus()>=3,M.lv().lv+" "+M.buskBonus());
const r2=M.finish("jaha",{p:10,g:0,m:0,combo:10,max:10,score:1000},{});ok("동료 배율 적용",r2.score>1000,r2.score);
ok("연습실 밖이면 연주 막힘",M.play("jaha")===false);
W.setT(4*1440+19*60);ok("금요일 저녁 공연 가능",M.concertOpen());W.setT(2*1440+19*60);ok("수요일엔 공연 없음",!M.concertOpen());
ok("저장 ext.ensemble",W.window.RPGSave.ext.ensemble.collect().best.warmup>0);
M.open();ok("목록 카드",W.els.cbody.innerHTML.includes("data-i"));
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../ensemble.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
