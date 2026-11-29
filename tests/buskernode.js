// 버스킹 순수 함수 검사 (Node): node tests/buskernode.js
"use strict";
const assert=require("assert"),path=require("path");
global.window={};global.document={};
const B=require(path.join(__dirname,"..","busker.js"));
const a=B.gen(17),b=B.gen(17),c=B.gen(18);
assert.deepStrictEqual(a,b,"같은 시드는 같은 곡");assert.notDeepStrictEqual(a.notes,c.notes);
for(const s of [0,3,58,127,999,2703]){const t=B.gen(s);assert(t.bpm>=84&&t.bpm<=132);assert(t.notes.length>=40,"음이 충분");
  for(const n of t.notes){assert(n.d>=0&&n.d<=7);assert(n.b>=0&&n.b<t.beats);assert(n.len>0);}
  const ch=B.chartOf(t);assert(ch.every(n=>n.lane>=0&&n.lane<=3&&n.t>=4*60/t.bpm));}
for(const inst of ["guitar","keys","uke","cajon","haegeum","harmonica"]){
  for(const seed of [0,51,52,2703]){const e=B.enc({k:"tune",inst,seed});assert(e.length<=4,"emote 4글자 안: "+e);assert.deepStrictEqual(B.dec(e),{k:"tune",inst,seed});}
  const j=B.enc({k:"jam",inst,n:[0,7]});assert(j.length<=4);assert.deepStrictEqual(B.dec(j).n,[0,7]);
  assert.deepStrictEqual(B.dec(B.enc({k:"end",inst})),{k:"end",inst});}
for(const f of ["h","c","f"])assert.strictEqual(B.dec(B.enc({k:"fx",fx:f})).fx,f);
assert.strictEqual(B.dec("👋"),null);assert.strictEqual(B.dec("🎸"),null);assert.strictEqual(B.dec("🎸!?"),null);
const lo=B.tipsFor({crowd:4,acc:0.7,busker:false}),hi=B.tipsFor({crowd:10,acc:0.97,busker:true,stage:3,mul:1.5});
assert(lo>0&&hi>lo*5,"팁은 실력, 관객, 신분 따라");assert(Math.abs(B.tipsFor({crowd:5,acc:0.9,busker:true,head:1})-B.tipsFor({crowd:5,acc:0.9,busker:true})*3)<=300);
console.log("buskernode ok",{lo,hi,notes:a.notes.length,bpm:a.bpm});
/* 게임 쪽(PlayKit 가짜 브라우저): 카드, 악기 사기, 버스커 기술 목록과 Skills 등록 */
const W=require("./_playstub")(["play-kit.js","busker.js"]);const M=W.window.Busker;
W.g.P.x=80;W.g.P.z=140;W.g.BUDLE={p:[[500,500],[510,500],[510,510]]};W.g.GATE=[0,-500];
M.open();assert(W.els.cbody.innerHTML.includes("data-b="),"버스커 아니면 악기 가게");assert(!M.canPlay());
W.P.pay=100000;W.window.__g.P.pay=100000;
W.window.RPGX._.ITEMS.bk_harmonica||(W.window.RPGX._.ITEMS.bk_harmonica={n:"x"});W.bag.push("bk_harmonica");assert(M.canPlay(),"악기 있으면 연주 가능");
assert(M.tunes().filter(t=>!t.lock).length===2,"비버스커는 기본 두 곡");assert(M.skills().every(k=>!k.open),"비버스커는 기술 없음");
W.window.__rpg.role="busker";W.window.JobsExt={stageOf:()=>2,name:()=>"x",Z:{r:{}}};
assert(M.tunes().filter(t=>!t.lock).length===6,"단계 2면 여섯 곡");assert(M.skills().filter(k=>k.open).map(k=>k.id).join()==="encore,string,ballad,sing,compose");
M.open();assert(W.els.cbody.innerHTML.includes("data-u=\"compose\"")&&W.els.cbody.innerHTML.includes("data-j=\"hype\""),"기술, 잼 버튼");
assert(!require("fs").readFileSync(path.join(__dirname,"..","busker.js"),"utf8").includes("·"),"가운뎃점 없음");
console.log("buskernode game ok");
