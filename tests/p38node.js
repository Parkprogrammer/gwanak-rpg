// p38 전설 팩(관악의 설경과 벚꽃) 및 신규 일러스트 2종 검증: node tests/p38node.js
"use strict";
const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
const ex=f=>fs.existsSync(path.join(root,f))&&fs.statSync(path.join(root,f)).size>1024;
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const idx=JSON.parse(rd("legends/index.json"));
const p38=JSON.parse(rd("legends/p38-gwanak-seasons-and-arena.json"));
const camp=JSON.parse(rd("campus.json"));
const dongs=new Set((camp.b||[]).map(b=>String(b.d||"")));
const areas=new Set((camp.a||[]).map(a=>String(a.n||"")));
const pois=(camp.poi||[]).map(p=>String(p.n||""));

ok("legends/index.json에 p38-gwanak-seasons-and-arena.json 등록",idx.packs.includes("p38-gwanak-seasons-and-arena.json"));
ok("p38 전설 2편(각 3단계), 사건 3종, 에그 3종, 아이템 2종, 잡담 5줄",
  p38.legends.length===2&&p38.legends.every(l=>l.steps.length===3)&&
  p38.events.length===3&&p38.eggs.length===3&&
  Object.keys(p38.items).length===2&&p38.chatter[0].lines.length===5);

const enOk=p38.en&&p38.en.name&&
  Object.values(p38.items).every(it=>it.en&&it.en.n&&it.en.d)&&
  p38.legends.every(l=>l.en&&l.en.name&&l.reward.en&&l.reward.en.title&&l.recall.en&&l.recall.en.txt&&
    l.steps.every(s=>s.en&&s.en.title&&s.en.txt&&s.choices.every(c=>c.en&&c.en.label&&c.en.txt&&c.en.memo)))&&
  p38.events.every(e=>e.en&&e.en.t&&e.en.b&&e.ch.every(c=>c.en&&c.en.label&&c.out.every(o=>o.en&&o.en.txt)))&&
  p38.eggs.every(e=>e.en&&e.en.name&&e.en.hint&&e.en.txt)&&
  p38.chatter.every(c=>c.en&&Array.isArray(c.en.lines)&&c.en.lines.length===c.lines.length);
ok("p38 영어(en, en.memo 포함) 필드 100% 완비",enOk);

const imgs=[];
for(const l of p38.legends){
  for(const s of l.steps)if(s.img)imgs.push(s.img);
  if(l.recall&&l.recall.img)imgs.push(l.recall.img);
}
ok("p38 모든 일러스트 경로 실존(art/)",imgs.length>=8&&imgs.every(ex),imgs.filter(x=>!ex(x)));

const badLoc=[];
const chkAt=(at,ctx)=>{
  if(!at)return;
  if(at.dong&&!dongs.has(String(at.dong)))badLoc.push(ctx+":dong:"+at.dong);
  if(at.area&&!areas.has(String(at.area)))badLoc.push(ctx+":area:"+at.area);
  if(at.poi){
    const re=new RegExp(at.poi);
    if(!pois.some(n=>re.test(n)))badLoc.push(ctx+":poi:"+at.poi);
  }
};
for(const l of p38.legends)l.steps.forEach((s,i)=>chkAt(s.at,l.id+":"+i));
for(const e of p38.eggs)chkAt(e.at,e.id);
ok("p38 모든 장소(dong/area/poi)가 campus.json에 실존",badLoc.length===0,badLoc);

const raw=rd("legends/p38-gwanak-seasons-and-arena.json");
ok("가운뎃점(·) 없음",!raw.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야|새벽까지/.test(raw));

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
