// 관악 추노전: 을마나 좋아(legends/p33-chuno-grad.json, parody.js) Node 검증: node tests/chunonode.js
"use strict";
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const campus=JSON.parse(rd("campus.json"));
const pk=JSON.parse(rd("legends/p33-chuno-grad.json"));
const idx=JSON.parse(rd("legends/index.json"));
const parodySrc=rd("parody.js");

ok("legends/index.json에 p33-chuno-grad.json 등록",idx.packs.includes("p33-chuno-grad.json"));
const lg1=pk.legends.find(l=>l.id==="chuno_grad");
const lg2=pk.legends.find(l=>l.id==="chuno_usb");
ok("전설 2개: 관악 추노전(4단계)과 도망친 USB 추노단(3단계)",!!(lg1&&lg1.steps.length===4&&lg2&&lg2.steps.length===3));
ok("캠퍼스 랜덤 사건 3개, 이스터에그 3개, 잡담 6줄, 아이템 2개",pk.events.length===3&&pk.eggs.length===3&&pk.chatter[0].lines.length===6&&Object.keys(pk.items).length===2);

// 지도 장소 검증
ok("모든 단계와 이스터에그 장소가 campus.json에 존재",
  ["301","302","62","63"].every(d=>campus.b.some(b=>String(b.d)===d))&&
  ["자하연","버들골"].every(n=>(campus.a||[]).some(a=>a.n===n))&&
  (campus.poi||[]).some(p=>/^(서울대정문|서울대학교 정문)$/.test(p.n||""))
);

// 영어 필드 검증
const allLegs=pk.legends;
ok("영어(en) 필드 완비",!!(
  pk.en&&
  allLegs.every(lg=>lg.en&&lg.en.name&&lg.en.lore&&lg.reward.en&&lg.steps.every(s=>s.en&&s.en.title&&s.en.txt&&(s.choices||[]).every(c=>c.en&&c.en.label&&c.en.txt)))&&
  Object.values(pk.items).every(i=>i.en&&i.en.n&&i.en.d)&&
  pk.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
  pk.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
  pk.chatter.every(c=>c.en&&c.en.lines.length===c.lines.length)
));

// parody.js 연결 검증
ok("parody.js에 대길이/을마나 좋아 로딩 문구 및 NPC 반응 포함",/을마나 좋아/.test(parodySrc)&&/chuno_grad/.test(parodySrc)&&/chuno_usb/.test(parodySrc));

// 규칙 검증
const all=JSON.stringify(pk)+parodySrc;
ok("가운뎃점(·) 없음",!all.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(all));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
