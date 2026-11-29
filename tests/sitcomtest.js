// 관악 시트콤(sitcom.js) Node 검증: 에피소드 수, 고정 캐스트, 연작 해금 순서, 피날레 조건, 선택과 결말 기록, 호감, 장소별 고르기, 저장, 점수
// 실행: node tests/sitcomtest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","sitcom.js"]);
const C=W.window.Sitcom;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("에피소드 40개 이상",C.EPS.length>=40,C.EPS.length);ok("ID 겹침 없음",new Set(C.EPS.map(e=>e.id)).size===C.EPS.length);
ok("모든 에피소드 선택 2~3개, 결말 글 있음",C.EPS.every(e=>e.c.length>=2&&e.c.length<=3&&e.c.every(c=>c[0]&&c[1]&&c[1].length>20)));
ok("대사의 화자는 캐스트",C.EPS.every(e=>e.lines.every(([k])=>k===null||C.CAST[k])));ok("호감 대상은 캐스트",C.EPS.every(e=>e.c.every(c=>!c[2]||C.CAST[c[2]])));
ok("캐스트 6명",Object.keys(C.CAST).length===6);
const a2=C.EPS.find(e=>e.id==="a2");ok("연작 2부는 1부 전엔 잠김",!C.unlocked(a2));
const fin=C.EPS.find(e=>e.id==="fin");ok("피날레 잠김",!C.unlocked(fin));
const r=C.choose("a1",0);ok("선택: 새 결말, 보상",r.isNew&&r.first&&W.xp>0);ok("2부 해금",C.unlocked(a2));
ok("같은 결말 다시는 보상 없음",C.choose("a1",0).isNew===false);ok("다른 결말 수집",C.choose("a1",1).isNew&&C.S.end.a1.length===2);
ok("호감 오름",C.S.aff.jp===1&&C.S.aff.hg===1);
for(const id of ["a2","a3","b1","b2","b3","c1","c2","c3","d1","d2","d3"])C.choose(id,0);ok("연작 다 보면 피날레",C.unlocked(fin));
ok("점수 sitcom_endings",W.events.some(e=>e.kind==="sitcom_endings"));
const el=C.eligible("su");ok("장소별 고르기(학생회관)",el.length>0&&el.every(e=>e.at==="su"),el.map(e=>e.id).join());
ok("강제 발생",typeof C.trigger(true)==="string");
ok("저장 ext.sitcom",Object.keys(W.window.RPGSave.ext.sitcom.collect().seen).length===12);
C.play("s01");ok("에피소드 카드",W.els.cbody.innerHTML.includes("data-sc"));C.open();C.open("cast");
const src=require("fs").readFileSync(__dirname+"/../sitcom.js","utf8");ok("가운뎃점, 줄표 없음",!src.includes("·")&&!src.includes("—"));
console.log(bad?"FAILED "+bad:"ALL OK");
