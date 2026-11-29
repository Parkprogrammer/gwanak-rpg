/* 아이템 자료, 드랍, 제작, 상점 Node 검증: node tests/itemscheck.js  (브라우저 없이) */
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log("FAIL",m);}};
const D=require(path.join(root,"items-data.js"));
ok(D.MATS.length>=30,"재료 30종 이상: "+D.MATS.length);ok(D.RECIPES.length>=40,"레시피 40개 이상: "+D.RECIPES.length);
const ids=new Set();for(const m of D.MATS){ok(!ids.has(m.id),"재료 id 중복 "+m.id);ids.add(m.id);ok(m.rar>=0&&m.rar<=4,"등급 "+m.id);}
for(const r of D.RECIPES){ok(D.STATIONS[r.st],"제작대 "+r.id);for(const k in r.need)ok(D.MAT[k],`레시피 ${r.id} 재료 ${k}`);ok(r.out&&r.out.d,"결과 "+r.id);}
ok(new Set(D.RECIPES.map(r=>r.id)).size===D.RECIPES.length,"레시피 id 중복");
// 몬스터 드랍 표: wild.js에 있는 id인지, 재료가 있는지
const wild=rd("wild.js");const wids=new Set([...wild.matchAll(/^ \{id:"(\w+)"/gm)].map(m=>m[1]));
for(const [k,v] of Object.entries(D.WILD_DROP)){ok(wids.has(k),"몬스터 id "+k);for(const m of v)ok(D.MAT[m],"드랍 재료 "+m);}
const covered=[...wids].filter(w=>D.WILD_DROP[w]).length;console.log(`몬스터 ${wids.size}종 중 전용 드랍 ${covered}종`);
for(const g of D.GATHER)for(const [m] of g.mats)ok(D.MAT[m],"채집 재료 "+m);
for(const v of Object.values(D.GIG_DROP))for(const m of v)ok(D.MAT[m],"알바 재료 "+m);
for(const s of Object.values(D.SOURCES))for(const [m] of s.pool||[])ok(D.MAT[m],"원천 재료 "+m);
for(const d of D.DEPTS)for(const m of d.mats)ok(D.MAT[m],"학과 재료 "+m);
// 동 번호가 campus.json에 있는지
const C=JSON.parse(rd("campus.json"));const dongs=new Set();for(const b of C.b){if(b.d)dongs.add(b.d);for(const a of b.al||[])dongs.add(a);}
for(const s of Object.values(D.STATIONS))for(const d of s.dong)ok(dongs.has(d),"제작대 동 "+d);
for(const s of D.SHOPS)if(s.at.dong)ok(dongs.has(s.at.dong),"상점 동 "+s.at.dong);
for(const g of D.GATHER)if(g.at.dong)ok(dongs.has(g.at.dong),"채집 동 "+g.at.dong);
// 퀘스트 팩 학과 재료(m_)가 정식 재료인지
for(const f of fs.readdirSync(path.join(root,"legends")).filter(f=>/\.json$/.test(f))){const p=JSON.parse(rd("legends/"+f));for(const [k,v] of Object.entries(p.items||{}))if(v.material){ok(D.MAT[v.material],`${f} 학과 재료 ${v.material}`);const dep=(D.DEPT_ALIAS[v.dept]||v.dept);ok(D.DEPTS.some(d=>d.id===dep&&d.mats.includes(v.material)),`학과 태그 ${v.dept} → ${v.material}`);}}
// 가운뎃점, 상표
for(const f of ["items-data.js","items.js","shops.js"].filter(f=>fs.existsSync(path.join(root,f)))){const s=rd(f);ok(!s.includes("\u00b7"),f+" 가운뎃점");ok(!/(GS25|CU |세븐일레븐|스타벅스)/.test(s),f+" 상표");}

/* items.js를 가짜 창에서 실행: 재료 추가, 제작, 드랍 표 */
const store={};const win={ItemsData:D,navigator:{webdriver:true},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}},
  document:{getElementById:()=>null,createElement:()=>({style:{},classList:{add(){}},appendChild(){},remove(){}}),head:{appendChild(){}},body:{appendChild(){}}},
  setTimeout:()=>0,clearTimeout:()=>0,setInterval:()=>0,performance:{now:()=>Date.now()},console};
const ITEMS={americano:{n:"아이스 아메리카노",slot:"use",st:20,d:"체력 +20"}},bag=[];
win.RPGX={_:{ITEMS,W:{bag,eq:{},stats:{}},give:id=>bag.push(id),stat:()=>3},_deep:{D:{mat:{}},MATS:{paper:"과제 종이"}}};
win.window=win;win.__rpg={role:"student",started:true};
vm.createContext(win);vm.runInContext(rd("items.js"),win);const hasShops=fs.existsSync(path.join(root,"shops.js"));if(hasShops)vm.runInContext(rd("shops.js"),win);
const It=win.Items;ok(It&&typeof It.give==="function","window.Items.give");
// legends.js giveMat → Items 재료 증가
const lg=rd("legends.js");const gm=/function giveMat\(def\)\{[^\n]*\}/.exec(lg);ok(gm,"legends.js giveMat 찾음");
if(gm){vm.runInContext(gm[0]+";giveMat({material:'m_blueprint',dept:'eng'});giveMat({material:'m_survey',dept:'soc'});",win);
  ok(It.count("m_blueprint")===1&&It.count("m_survey")===1,"legends 보상 → Items 재료 증가 ("+It.count("m_blueprint")+","+It.count("m_survey")+")");}
ok(win.RPGX._deep.MATS.m_blueprint==="마감 전날 설계 도면","재료 이름이 재료 주머니에 등록");
// 제작: 재료 채우고 걸작
const r=D.RECIPES.find(x=>x.id==="eng_helmet");for(const [k,n] of Object.entries(r.need))It.add(k,n);
ok(It.canMake("eng_helmet"),"재료 있으면 제작 가능");const made=It.craft("eng_helmet",3);ok(made==="cr_eng_helmet_q3"&&bag.includes(made),"걸작 장비가 가방에");
ok(!It.canMake("eng_helmet"),"재료 소모");const q3=ITEMS.cr_eng_helmet_q3,q1=ITEMS.cr_eng_helmet;ok(q3.fx.INT+q3.fx.STA>q1.fx.INT+q1.fx.STA,"걸작이 더 강함");
ok(It.S.known.eng_helmet,"재료를 다 모으면 레시피 해금");
// 드랍 표
for(const w of [{id:"nine",tier:1},{id:"f_star",tier:2,fairy:1},{id:"aplus",tier:3}]){const pool=It.poolFor("wild",{w});ok(pool.length&&pool.every(([m])=>D.MAT[m]),"드랍 표 "+w.id);}
const cnt={};for(let i=0;i<3000;i++){const m=It.pickPool([["paper",6],["aplus_shard",1],["meteor",.1]]);cnt[m]=(cnt[m]||0)+1;}ok(cnt.paper>cnt.aplus_shard&&cnt.aplus_shard>(cnt.meteor||0),"등급 확률 순서 "+JSON.stringify(cnt));
// 돈 복사 방지: 모든 재료와 제작품의 판매가 < 가장 싼 구매가
const Sh=win.Shops||{sellPrice:k=>0};let worst=0;for(const m of D.MATS){const sp=Sh.sellPrice("m:"+m.id),bp=Math.round(m.v*2.2*0.6);worst=Math.max(worst,sp/bp);ok(sp<bp,"재료 판매가 < 구매가 "+m.id);}
for(const r2 of D.RECIPES){const mv=Object.entries(r2.need).reduce((a,[k,n])=>a+Math.round(D.MAT[k].v*2.2*0.6)*n,0);const id=It.itemId(r2.id,r2.cat==="gear"?3:1);ok(Sh.sellPrice(id)<mv,"제작품 판매가 < 재료 구매가 "+r2.id);}
console.log(`재료 ${D.MATS.length}종, 레시피 ${D.RECIPES.length}개, 채집 지점 ${D.GATHER.length}곳, 상점 ${D.SHOPS.length}곳, 판매가/최저 구매가 최대 ${worst.toFixed(2)}`);
console.log(bad?`실패 ${bad}개`:"모두 통과");process.exit(bad?1:0);
