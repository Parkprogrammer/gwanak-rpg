// 로봇 쀽이 뺙이(robo-duck.js, legends/p31) Node 검증: node tests/roboducktest.js
// 전설 단계 장소가 지도에 있는지, 영어 짝, 실제 오리를 살아 있는 것처럼 쓰지 않았는지, 모듈 연결, 가운뎃점.
"use strict";
const fs=require("fs"),path=require("path");const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};
const D=JSON.parse(rd("campus.json"));
const pk=JSON.parse(rd("legends/p31-robot-ducks.json"));const lg=pk.legends.find(l=>l.id==="robo_duck");
ok("전설 robo_duck 다섯 단계",lg&&lg.steps.length===5,lg&&lg.steps.length);
ok("단계 장소: 302동, 자하연, 자하연식당이 지도에 있음",D.b.some(b=>String(b.d)==="302")&&(D.a||[]).some(a=>a.n==="자하연")&&D.b.some(b=>b.n==="자하연식당"));
ok("진수식은 4단계 자하연(코드 LAUNCH=4와 맞음)",lg.steps[4].at.area==="자하연"&&/const LAUNCH=4/.test(rd("robo-duck.js")));
ok("출처: 대학신문 두 기사, 지어낸 부분 표시",/대학신문/.test(lg.src)&&/2020\.10/.test(lg.src)&&/2022\.2/.test(lg.src)&&/지어낸/.test(lg.src)&&/지어낸/.test(lg.lore));
ok("실제 오리가 떠났다는 사실을 lore에 그대로",/쀽이는 2019년 여름/.test(lg.lore)&&/뺙이는 2022년 2월/.test(lg.lore));
ok("잉어는 쫓지 않는다",/잉어는 쫓지 않/.test(lg.lore)&&/잉어는 쫓지 않/.test(rd("robo-duck.js")));
const allSteps=lg.steps.flatMap(s=>[s].concat(s.choices||[]));
ok("영어(en) 필드: 전설, 단계, 선택지, 보상, 아이템, 에그, 잡담",!!(pk.en&&lg.en&&lg.en.lore&&lg.steps.every(s=>s.en&&s.en.txt&&s.en.title)&&lg.steps.every(s=>(s.choices||[]).every(c=>c.en&&c.en.label&&c.en.txt))&&lg.reward.en&&Object.values(pk.items).every(i=>i.en)&&pk.eggs.every(e=>e.en)&&pk.chatter.every(c=>c.en&&c.en.lines.length===c.lines.length)));
ok("보상 아이템 rd_chip 정의",!!pk.items.rd_chip&&allSteps.some(c=>c.fx&&c.fx.item==="rd_chip"));
ok("에그 rd_duet을 코드가 부름",pk.eggs.some(e=>e.id==="rd_duet")&&/egg\("rd_duet"\)/.test(rd("robo-duck.js")));
ok("팩 목록에 등록",JSON.parse(rd("legends/index.json")).packs.includes("p31-robot-ducks.json"));
ok("index.html 쉬는 틈 모듈 목록에 robo-duck.js",/data-idle="[^"]*\brobo-duck\.js\b/.test(rd("index.html")));
ok("문법",(()=>{try{new Function(rd("robo-duck.js"));return true;}catch(e){return false;}})());
ok("가운뎃점 없음",!["robo-duck.js","legends/p31-robot-ducks.json"].some(f=>rd(f).includes("·")));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(JSON.stringify(pk)+rd("robo-duck.js")));
console.log(fail?`\n${fail} FAIL`:"\nALL OK");process.exit(fail?1:0);
