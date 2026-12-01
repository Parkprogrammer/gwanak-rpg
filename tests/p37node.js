// p37 전설 팩(관악의 38가지 하루 & 버들골 가을 앙코르) 및 신규 일러스트 2종 검증: node tests/p37node.js
"use strict";
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
const ex=f=>fs.existsSync(path.join(root,f));
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const idx=JSON.parse(rd("legends/index.json"));
const p37=JSON.parse(rd("legends/p37-career-legends.json"));
const camp=JSON.parse(rd("campus.json"));
const dongs=new Set((camp.b||[]).map(b=>String(b.d||"")));
const areas=new Set((camp.a||[]).map(a=>String(a.n||"")));

ok("legends/index.json에 p37-career-legends.json 등록",idx.packs.includes("p37-career-legends.json"));
ok("p37 전설 2편(각 3단계), 사건 3종, 에그 3종, 아이템 2종, 잡담 5줄",
  p37.legends.length===2&&p37.legends.every(l=>l.steps.length===3)&&
  p37.events.length===3&&p37.eggs.length===3&&
  Object.keys(p37.items).length===2&&p37.chatter[0].lines.length===5);

const enOk=p37.en&&p37.en.name&&
  Object.values(p37.items).every(it=>it.en&&it.en.n&&it.en.d)&&
  p37.legends.every(l=>l.en&&l.en.name&&l.reward.en&&l.reward.en.title&&l.recall.en&&l.recall.en.txt&&
    l.steps.every(s=>s.en&&s.en.title&&s.en.txt&&s.choices.every(c=>c.en&&c.en.label&&c.en.txt)))&&
  p37.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
  p37.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
  p37.chatter.every(c=>c.en&&Array.isArray(c.en.lines)&&c.en.lines.length===c.lines.length);
ok("p37 영어(en) 필드 100% 완비",enOk);

const imgs=[];
for(const l of p37.legends){
  for(const s of l.steps)if(s.img)imgs.push(s.img);
  if(l.recall&&l.recall.img)imgs.push(l.recall.img);
}
ok("p37 모든 일러스트 경로 실존(art/)",imgs.length>=8&&imgs.every(ex),imgs.filter(x=>!ex(x)));

const badLoc=[];
const chkAt=(at,ctx)=>{
  if(!at)return;
  if(at.dong&&!dongs.has(String(at.dong)))badLoc.push(ctx+":dong:"+at.dong);
  if(at.area&&!areas.has(String(at.area)))badLoc.push(ctx+":area:"+at.area);
};
for(const l of p37.legends)l.steps.forEach((s,i)=>chkAt(s.at,l.id+":"+i));
for(const e of p37.eggs)chkAt(e.at,e.id);
ok("p37 모든 장소(dong/area)가 campus.json에 실존",badLoc.length===0,badLoc);

const raw=rd("legends/p37-career-legends.json");
ok("가운뎃점(·) 없음",!raw.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(raw));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
