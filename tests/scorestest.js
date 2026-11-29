// 랭킹(scores.js) Node 검증: 기록 모으기, report와 'gwanak:score', 최고값만, 서버 보내기 묶음, 순위 답 처리, 화면, 결과 한 줄
// 실행: node tests/scorestest.js
"use strict";
const W=require("./_playstub")(["play-kit.js","scores.js"]);
const w=W.window,S=w.Scores;let bad=0;const ok=(n,c,i="")=>{console.log(c?"PASS":"FAIL",n,i);if(!c){bad++;process.exitCode=1;}};
ok("모듈 로드",!!S&&typeof S.report==="function");
W.store["gwanak-wild-v1"]=JSON.stringify({v:1,reg:{a:1,b:2,c:3}});W.store["gwanak-legends-v1"]=JSON.stringify({v:1,done:{q1:1,q2:1}});
W.store["gwanak-minigames3-v1"]=JSON.stringify({run:{best:52.3},hoop:{best:12}});W.store["gwanak-parking-v1"]=JSON.stringify({done:{a0:3,a1:2}});
w.__rpg.lv=7;
const h=S.harvest();
ok("도감, 전설, 레벨",h.dex===3&&h.legend===2&&h.lv===7,JSON.stringify(h));
ok("미니게임 최고점, 달리기 시간, 퍼즐 별",h["mg.hoop"]===12&&h["mg.run400"]===52.3&&h["mg.parking"]===5);
ok("새 기록이면 true",S.report("fish_biggest",40,{better:"high",unit:"cm"})===true);
ok("낮은 값은 무시",S.report("fish_biggest",30)===false&&S._.S.best["mg.fish_biggest"]===40);
ok("시간은 짧을수록",S.report("duel",9.5,{better:"low"})&&S.report("duel",8)&&!S.report("duel",12)&&S._.S.best["mg.duel"]===8);
ok("PlayKit.score도 받는다",(w.PlayKit.score("farm_orders",5,{better:"high"}),S._.S.best["mg.farm_orders"]===5||W.events.some(e=>e.kind==="farm_orders")));
ok("맨 위 종류는 그대로(codex), 점 있는 것도 그대로",S.report("codex",12)&&S._.S.best.codex===12&&S.report("exp.night",40,{better:"low"})&&S._.S.best["exp.night"]===40);
ok("표시 형식",S.fmt("race.hill",65.5)==="1:05.50"&&S.fmt("lv",9)==="Lv 9");
ok("모르는 종류 이름은 meta에서",S.meta("mg.fish_biggest").u==="cm");
// 서버 보내기: 함께하기 + 연결 + 캐릭터
w.navigator.webdriver=false;const sent=[];w.GwanakMode={isMulti:()=>true};w.__net={status:()=>"online",me:()=>({id:"c1",name:"테스트"}),_send:o=>{sent.push(o);return true;},now:()=>Date.now(),on(){}};
S._.onMsg({t:"welcome",lb:1,you:{}});S.flush();
ok("바뀐 것 묶어서 score 한 통",sent.length===1&&sent[0].t==="score"&&sent[0].s.dex===3&&sent[0].s["mg.duel"]===8&&!("lv" in sent[0].s),JSON.stringify(sent[0]));
S.flush();ok("40초 안에는 다시 안 보냄",sent.length===1);
w.Cheat={on:true};ok("치트면 기록 안 함",S.report("duel",3)===false);w.Cheat={on:false};
// 순위 답
S._.onMsg({t:"rank",k:"dex",s:"all",top:[{r:1,id:"c1",name:"테스트",v:3,lv:7}],me:{r:1,v:3,up:null},n:1,wk:100,end:Date.now()+3600e3,aw:[{k:"dex",r:1}]});
ok("gwanak:rank 이벤트",W.events.some(e=>e&&e.k==="dex"&&e.top[0].n==="테스트"&&e.me.r===1));
ok("지난주 1위 보상 알림",W.toasts.some(t=>/1/.test(t)));
S.open("dex");ok("랭킹 카드",/sc-root/.test(W.els.cbody.innerHTML));
ok("결과 한 줄",/data-sc-open="mg.hoop"/.test(S.lineHTML("hoop")));
W.store["gwanak-wild-v1"]=JSON.stringify({v:1,reg:{a:1},shiny:{a:1,b:1}});
ok("수집별 종류(빛나는 변종)",S.harvest().shiny===2);
S._.onMsg({t:"rank",k:"dex",s:"all",top:[{r:1,id:"c1",name:"테스트",v:3,lv:7},{r:2,id:"c2",name:"둘",v:2,lv:1},{r:3,id:"c3",name:"셋",v:1,lv:1}],me:{r:1,v:3,up:null},n:3,wk:100,end:Date.now()+3600e3,aw:[]});
S.open("dex");
{const src=require("fs").readFileSync(__dirname+"/../scores.js","utf8");ok("보상 미리보기 목록은 격자 밖(세로 깨짐 방지)",!/#sc-root li\{/.test(src)&&/#sc-root ol li\{display:grid/.test(src)&&/ul\.rw li\{display:block/.test(src));}
ok("가운뎃점 없음",!require("fs").readFileSync(__dirname+"/../scores.js","utf8").includes("·"));
console.log(bad?"FAILED "+bad:"ALL OK");
