// 관악 보물찾기(cluehunt.js) Node 검증: 주간 코스, 암호 생성(정답 포함), 오답 벌칙, 진행, 보물 상자, 기록, 저장
// 실행: node tests/cluehunttest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","cluehunt.js"]);
const H=W.window.ClueHunt;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!H&&H.PLACES.length>=16);
const c0=H.course(0),c1=H.course(1);ok("코스 5곳, 겹침 없음",c0.length===5&&new Set(c0).size===5,c0.join());ok("주마다 다른 코스",c0.join()!==c1.join());
ok("초성",H.initials("자하연")==="ㅈㅎㅇ");
let allOk=true;for(let w=0;w<20;w++){W.setT(w*7*1440+600);H.S.w=-1;H.open();for(let s=0;s<4;s++){H.S.step=s;const p=H.puzzle(s);if(!p||!p.opts.some(o=>o.id===p.ans.id)||p.opts.length!==4||new Set(p.opts.map(o=>o.id)).size!==4)allOk=false;}}
ok("암호 보기 4개, 정답 포함(20주)",allOk);
W.setT(600);H.S.w=-1;H.open();
ok("장소 밖이면 줍기 실패",H.find()===null);
ok("첫 장소 쪽지",H.find({force:true})==="note");
const pz=H.puzzle(0);const wrong=pz.opts.findIndex(o=>o.id!==pz.ans.id);const t0=W.g.t;ok("오답: 실수, 10분",H.answer(wrong)===false&&H.S.miss===1&&W.g.t-t0===10);
for(let s=0;s<4;s++){const p=H.puzzle(H.S.step);ok("정답 "+(s+1),H.answer(p.opts.findIndex(o=>o.id===p.ans.id),{noTime:true})===true);}
const r=H.find({force:true});ok("보물 상자: 장신구와 재료",r&&r.pr&&W.bag.includes(r.pr.id)&&W.bag.some(b=>b.startsWith("hunt_mat_")),r&&r.pr.id);
ok("기록과 점수",H.S.done===1&&H.S.solved&&W.events.some(e=>e.kind==="hunt_time"&&e.better==="low"));ok("두 번 안 열림",H.find({force:true})===null);
ok("저장 ext.cluehunt",W.window.RPGSave.ext.cluehunt.collect().done===1);
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../cluehunt.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
