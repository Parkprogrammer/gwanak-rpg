/* campus-dining.js — 서울대 관악캠퍼스 교내 밥집(학식·식당) & 매점(생협·편의점) 시스템 (window.CampusDining)
   - 실제 서울대 관악캠퍼스 주요 식당 10곳(학생회관, 자하연, 감골, 동원관·두레미담, 3식당, 301/302 공대식당, 관악사, 예술계, 농생대·수의대, 경영대·관정관 카페테리아)과
     교내 매점·편의점 15곳(생협 매점, 중도/관정관, 공대 301/302/303, 3식당, 동원관, 인문/사회/자연/농생/경영/미대, 관악사)을 구현.
   - 해당 건물에 들어가면(E) 건물 카드에 🍱 식당 메뉴판 / 🏪 교내 매점 버튼이 뜨고, 원하는 메뉴를 직접 골라 먹거나 매점 간식을 바로 먹기/가방 담기할 수 있다.
   - 교내 밥집·매점 전체 안내(거리순 정렬 + 자동 이동 길찾기)도 제공. 추가 3D 드로우콜 0, 외부 에셋 0 KB. */
(function(){
"use strict";
if(window.CampusDining)return;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};

/* ───────── 1) 서울대 교내 밥집(식당) 10곳 ───────── */
const DINING=[
  {id:"hakgwan",name:"학생회관 식당",dongs:["63"],icon:"🍱",sub:"1층 학생식당, 천원의 아침밥",hours:[7.5,20],
   menus:[
     {id:"hg_1000",n:"천원의 아침밥",p:1000,st:48,mp:10,note:"아침 07:30~09:30 한정",only:[7.5,9.5]},
     {id:"hg_don",n:"학관 바삭 등심돈가스",p:4500,st:62,mp:8,note:"수요일엔 더 바삭하다는 전설"},
     {id:"hg_jeyuk",n:"직화 제육덮밥",p:4500,st:65,mp:6,note:"든든한 한 끼"},
     {id:"hg_sundubu",n:"해물 순두부찌개",p:4200,st:58,mp:12,note:"속이 확 풀리는 국물"},
     {id:"hg_ramen",n:"라면 + 김밥 세트",p:3800,st:52,mp:6,note:"상시 분식 코너"}
   ]},
  {id:"jahayeon",name:"자하연 식당, 느티나무",dongs:["109"],icon:"🍛",sub:"연못 앞 식당 & 1층 카페",hours:[8,20],
   menus:[
     {id:"jh_set",n:"자하연 오늘의 정식",p:5500,st:68,mp:12,note:"창가에서 연못 보며 식사"},
     {id:"jh_chz",n:"모짜렐라 치즈돈가스",p:6000,st:72,mp:10,note:"자하연 인기 메뉴"},
     {id:"jh_doen",n:"차돌 된장찌개",p:5200,st:64,mp:12,note:"구수한 집밥 느낌"},
     {id:"jh_ame",n:"느티나무 아이스 아메리카노",p:2500,st:24,mp:24,gpa:0.01,note:"공부 집중력 +"}
   ]},
  {id:"gamgol",name:"감골식당",dongs:["101"],icon:"🥗",sub:"채식 뷔페 & 건강한 한식",hours:[11,19.5],
   menus:[
     {id:"gg_bibim",n:"감골 산채비빔밥",p:5000,st:64,mp:14,note:"신선한 나물 듬뿍"},
     {id:"gg_veg",n:"감골 채식 뷔페 한 접시",p:6500,st:76,mp:18,note:"서울대 명물 채식 뷔페"},
     {id:"gg_soup",n:"들깨 버섯탕",p:5500,st:62,mp:16,note:"고소하고 담백"}
   ]},
  {id:"dongwon",name:"동원관 식당, 두레미담",dongs:["113"],icon:"🍲",sub:"2층 학생식당 & 5층 두레미담",hours:[11,20],
   menus:[
     {id:"dw_baek",n:"동원관 백반 정식",p:5000,st:66,mp:10,note:"푸짐한 반찬"},
     {id:"dw_ssam",n:"두레미담 쌈밥 정식",p:7000,st:82,mp:18,rep:1,note:"손님 모시고 오는 교내 맛집"},
     {id:"dw_galbi",n:"매운 갈비찜 덮밥",p:6500,st:75,mp:12,note:"스트레스 해소"}
   ]},
  {id:"third",name:"제3식당, 전망대 푸드코트",dongs:["75-1"],icon:"🍜",sub:"3층 제3식당, 4층 푸드코트",hours:[8,20.5],
   menus:[
     {id:"t3_guk",n:"3식당 돼지국밥",p:4800,st:66,mp:10,note:"진한 사골 육수"},
     {id:"t3_bul",n:"뚝배기 소불고기",p:6000,st:74,mp:12,note:"달짝지근한 밥도둑"},
     {id:"t3_mayo",n:"철판 치킨마요 덮밥",p:5500,st:68,mp:10,note:"4층 푸드코트 인기 메뉴"}
   ]},
  {id:"eng",name:"301, 302동 공대 식당",dongs:["301","302"],icon:"🍖",sub:"윗공대 든든한 한 끼 & 야식",hours:[8,21],
   menus:[
     {id:"eg_king",n:"공대 왕돈가스",p:5500,st:76,mp:8,note:"접시 밖으로 삐져나오는 크기"},
     {id:"eg_jeyuk",n:"김치제육볶음 정식",p:5000,st:70,mp:8,note:"공대생 소울푸드"},
     {id:"eg_ramen",n:"공대 라면 정식",p:4000,st:55,mp:10,note:"실험 전 빠른 충전"},
     {id:"eg_coffee",n:"밤샘 연구실 믹스커피",p:1500,st:20,mp:26,gpa:0.01,note:"새벽 코딩 필수템"}
   ]},
  {id:"dorm",name:"관악사 기숙사 식당",dongs:["901","919","920"],icon:"🍚",sub:"아침, 점심, 저녁 기숙사 밥집",hours:[7,22],
   menus:[
     {id:"dm_br",n:"기숙사 든든 조식",p:3500,st:58,mp:12,note:"아침 수업 전 필수"},
     {id:"dm_cur",n:"치킨까스 카레라이스",p:5000,st:70,mp:10,note:"바삭한 치킨까스"},
     {id:"dm_tteok",n:"야식 떡볶이, 순대 세트",p:4500,st:62,mp:16,note:"밤 출출할 때 최고"}
   ]},
  {id:"art",name:"예술계 식당",dongs:["74","50","52"],icon:"🍝",sub:"양식, 파스타 & 함박",hours:[11,19.5],
   menus:[
     {id:"ar_pasta",n:"토마토 해산물 파스타",p:6000,st:66,mp:16,note:"미대, 음대 앞 인기 메뉴"},
     {id:"ar_ham",n:"수제 함박스테이크",p:6500,st:74,mp:14,note:"반숙 계란프라이 포함"},
     {id:"ar_riso",n:"트러플 크림 리조또",p:6000,st:68,mp:16,note:"진한 크림 풍미"}
   ]},
  {id:"agri",name:"농생대, 수의대 식당",dongs:["200","85"],icon:"🥣",sub:"한우 사골 & 푸짐한 밥상",hours:[11,19.5],
   menus:[
     {id:"ag_gom",n:"한우 사골곰탕",p:6000,st:76,mp:14,note:"진하게 우려낸 보양식"},
     {id:"ag_kimchi",n:"삼겹살 김치볶음밥",p:5500,st:72,mp:10,note:"불향 가득"},
     {id:"ag_sal",n:"제철 신선 샐러드 볼",p:4800,st:54,mp:18,note:"가볍고 깔끔한 한 끼"}
   ]},
  {id:"bizlib",name:"관정관, 경영대 카페테리아",dongs:["62","62-1","58"],icon:"🥪",sub:"샌드위치, 베이글, 커피",hours:[7.5,23],
   menus:[
     {id:"bl_sand",n:"바질 치킨 샌드위치",p:4800,st:54,mp:18,gpa:0.01,note:"도서관 공부 중 한 손 식사"},
     {id:"bl_latte",n:"아이스 바닐라라떼",p:3200,st:28,mp:28,gpa:0.01,note:"당 충전 + 집중력"},
     {id:"bl_bagel",n:"크림치즈 구운 베이글",p:3500,st:44,mp:16,note:"갓 구운 고소함"}
   ]}
];

/* ───────── 2) 서울대 교내 매점·편의점 15곳 & 간식 품목 ───────── */
const STORES=[
  {id:"st_63",name:"학생회관 생협 매점",dongs:["63"],sub:"1층 생협 편의점, 간식과 음료"},
  {id:"st_62",name:"중도, 관정관 매점",dongs:["62","62-1"],sub:"열람실 야식, 커피, 샌드위치"},
  {id:"st_301",name:"301동 공대 매점",dongs:["301"],sub:"윗공대 에너지음료, 컵라면"},
  {id:"st_302",name:"302동 매점, 카페",dongs:["302"],sub:"윗공대 간식, 커피"},
  {id:"st_303",name:"303동 라운지 매점",dongs:["303"],sub:"해동첨단공학관 무인 매점"},
  {id:"st_109",name:"자하연 느티나무 매점",dongs:["109"],sub:"음료, 빵, 간단 스낵"},
  {id:"st_75",name:"제3식당 4층 편의점",dongs:["75-1"],sub:"24시 편의점, 도시락"},
  {id:"st_113",name:"동원관 생협 매점",dongs:["113"],sub:"생협 간식, 아이스크림"},
  {id:"st_200",name:"농생대 매점",dongs:["200"],sub:"우유, 삼각김밥, 과자"},
  {id:"st_58",name:"경영대 라운지 매점",dongs:["58"],sub:"커피, 샌드위치, 스낵"},
  {id:"st_1",name:"인문대 매점",dongs:["1","2","3"],sub:"인문대 휴게실 매점"},
  {id:"st_16",name:"사회대 매점",dongs:["16"],sub:"사회대 1층 생협 매점"},
  {id:"st_24",name:"자연대 매점",dongs:["24","25","28"],sub:"자연대 간식, 자판기"},
  {id:"st_50",name:"미대, 음대 매점",dongs:["50","52","54"],sub:"작업실 야식, 음료"},
  {id:"st_919",name:"관악사 24시 편의점",dongs:["901","919","920"],sub:"기숙사 야식, 생필품"}
];

const SNACKS=[
  {id:"sn_kimbap",n:"🍙 참치마요 삼각김밥",p:1300,st:24,mp:6,bag:"kimbap",d:"체력 +24, 가성비 간식"},
  {id:"sn_cup",n:"🍜 육개장 컵라면",p:1600,st:34,mp:8,d:"체력 +34, 뜨거운 국물"},
  {id:"sn_milk",n:"🥛 바나나맛 우유",p:1700,st:20,mp:14,d:"체력 +20, 기력 +14"},
  {id:"sn_sand",n:"🥪 에그마요 샌드위치",p:2800,st:38,mp:14,gpa:0.01,d:"체력 +38, 집중력 보너스"},
  {id:"sn_hotbar",n:"🌭 치즈 핫바",p:2000,st:28,mp:6,d:"체력 +28, 든든한 간식"},
  {id:"sn_energy",n:"⚡ 캔커피, 에너지드링크",p:2200,st:22,mp:26,gpa:0.01,bag:"energy",d:"기력 +26, 시험기간 필수"},
  {id:"sn_choco",n:"🍫 초코바, 젤리",p:1200,st:18,mp:10,bag:"choco",d:"체력 +18, 빠른 당 충전"}
];

let G=null;
function dongsOf(b){if(!b)return [];return [b.dong,...(b.al||[])].filter(Boolean).map(String);}
function diningAt(b){const ds=dongsOf(b);return DINING.find(d=>d.dongs.some(x=>ds.includes(x)))||null;}
function storeAt(b){const ds=dongsOf(b);return STORES.find(s=>s.dongs.some(x=>ds.includes(x)))||null;}
function stMax(){return T(()=>window.RPGX&&RPGX._.stMax?RPGX._.stMax():100,100);}
function addMp(v){if(!v)return;try{if(G.P.mp!=null)G.P.mp=Math.min(G.P.mpMax||60,G.P.mp+v);}catch(_){}}

function orderMeal(d,m,b){
  const P=G.P,h=G.hourOf();
  if(m.only&&(h<m.only[0]||h>m.only[1])){G.toast(`지금은 ${m.n} 판매 시간이 아니에요 (${m.note})`);return;}
  if(P.pay<m.p){G.toast("관악페이가 모자라요");return;}
  P.pay-=m.p;
  P.st=Math.min(stMax(),(P.st||0)+m.st);
  addMp(m.mp||0);
  if(m.gpa)P.gpa=Math.min(4.3,(P.gpa||3)+m.gpa);
  if(m.rep)P.rep=(P.rep||0)+m.rep;
  const meal=(h>=11&&h<15)?"점심":(h>=17&&h<21)?"저녁":(h>=6.5&&h<10.5)?"아침":null;
  if(meal&&P.ateMeal)P.ateMeal[meal]=true;
  if(P.dexF)P.dexF.add(d.name+" "+m.n);
  T(()=>G.badge("meal","첫 학식"));
  if(meal==="점심"&&b)T(()=>G.checkQuests("food",b));
  T(()=>window.__audio&&__audio.play("good"));
  G.toast(`${d.icon} ${m.n} 맛있게 먹었다! (−${m.p.toLocaleString()}원, 체력 +${m.st}${m.gpa?", 학점 +0.01":""})`);
  T(()=>G.markSide&&G.markSide());
  openDining(d,b);
}

function buySnack(st,sn,mode,b){
  const P=G.P;
  if(P.pay<sn.p){G.toast("관악페이가 모자라요");return;}
  P.pay-=sn.p;
  if(mode==="bag"&&sn.bag&&T(()=>window.RPGX&&RPGX._.give,false)){
    RPGX._.give(sn.bag,true);
    G.toast(`🎒 ${sn.n} 가방에 담았다 (−${sn.p.toLocaleString()}원)`);
  }else{
    P.st=Math.min(stMax(),(P.st||0)+sn.st);
    addMp(sn.mp||0);
    if(sn.gpa)P.gpa=Math.min(4.3,(P.gpa||3)+sn.gpa);
    G.toast(`${sn.n} 먹었다! (−${sn.p.toLocaleString()}원, 체력 +${sn.st})`);
  }
  T(()=>window.__audio&&__audio.play("coin"));
  T(()=>G.markSide&&G.markSide());
  openStore(st,b);
}

function openDining(d,b){
  const P=G.P,h=G.hourOf();
  const open=h>=d.hours[0]&&h<=d.hours[1];
  const hrs=`${Math.floor(d.hours[0])}:${d.hours[0]%1?"30":"00"}~${Math.floor(d.hours[1])}:${d.hours[1]%1?"30":"00"}`;
  let html=`<p class="note">${E(d.sub)}, 영업시간 ${hrs}, 보유 관악페이 <b>${(P.pay|0).toLocaleString()}원</b></p>`;
  if(!open)html+=`<p class="note" style="color:#f5c451">지금은 정규 배식 시간이 아니지만 간편 메뉴/카페 코너는 이용할 수 있어요.</p>`;
  html+=`<div class="perks">${d.menus.map(m=>{
    const locked=m.only&&(h<m.only[0]||h>m.only[1]);
    return `<button type="button" data-dm="${E(m.id)}" ${locked?'style="opacity:.55"':""}><b>${E(m.n)}</b>, ${m.p.toLocaleString()}원<br><small>체력 +${m.st}${m.mp?`, 기력 +${m.mp}`:""}${m.gpa?", 학점 +0.01":""}, ${E(m.note)}</small></button>`;
  }).join("")}</div>`;
  G.cardOpen(`${d.icon} ${d.name}`,"서울대 교내 식당",html);
  const cb=$("cbody");
  cb.onclick=e=>{const btn=e.target.closest("button[data-dm]");if(!btn)return;const m=d.menus.find(x=>x.id===btn.dataset.dm);if(m)orderMeal(d,m,b);};
  const st=b?storeAt(b):null;
  if(st)G.act(`🏪 ${st.name}`,()=>{cb.onclick=null;openStore(st,b);});
  G.act("🗺️ 다른 밥집과 매점 보기",()=>{cb.onclick=null;openDirectory(b);});
  G.act("돌아가기",()=>{cb.onclick=null;b?G.renderBuildingCard(b):G.closeCard();},true);
}

function openStore(st,b){
  const P=G.P;
  const hasBag=!!T(()=>window.RPGX&&RPGX._.give,false);
  let html=`<p class="note">${E(st.sub)}, 24시간/상시 이용 가능, 보유 관악페이 <b>${(P.pay|0).toLocaleString()}원</b></p>`;
  html+=`<div class="perks">${SNACKS.map(sn=>`<div style="display:flex;gap:6px;align-items:center;padding:6px 8px;border:1px solid rgba(255,255,255,.12);border-radius:8px;background:rgba(255,255,255,.04)">
    <div style="flex:1;min-width:0"><b>${E(sn.n)}</b>, ${sn.p.toLocaleString()}원<br><small style="color:var(--muted)">${E(sn.d)}</small></div>
    <button type="button" data-se="${E(sn.id)}" class="pri" style="flex:none;padding:4px 9px;font-size:12px">바로 먹기</button>
    ${hasBag&&sn.bag?`<button type="button" data-sb="${E(sn.id)}" style="flex:none;padding:4px 8px;font-size:12px">가방</button>`:""}
  </div>`).join("")}</div>`;
  G.cardOpen(`🏪 ${st.name}`,"서울대 교내 매점",html);
  const cb=$("cbody");
  cb.onclick=e=>{
    const be=e.target.closest("button[data-se]"),bb=e.target.closest("button[data-sb]");
    if(be){const sn=SNACKS.find(x=>x.id===be.dataset.se);if(sn)buySnack(st,sn,"eat",b);}
    else if(bb){const sn=SNACKS.find(x=>x.id===bb.dataset.sb);if(sn)buySnack(st,sn,"bag",b);}
  };
  const d=b?diningAt(b):null;
  if(d)G.act(`${d.icon} ${d.name}`,()=>{cb.onclick=null;openDining(d,b);});
  G.act("🗺️ 다른 밥집과 매점 보기",()=>{cb.onclick=null;openDirectory(b);});
  G.act("돌아가기",()=>{cb.onclick=null;b?G.renderBuildingCard(b):G.closeCard();},true);
}

function findBld(dongs){if(!G||!G.BYDONG)return null;for(const d of dongs){const b=G.BYDONG.get(String(d));if(b)return b;}return null;}
function openDirectory(backB){
  const P=G.P;
  const distOf=b=>b&&b.c?Math.round(Math.hypot(P.x-b.c[0],P.z-b.c[1])):9999;
  const dRows=DINING.map(d=>{const b=findBld(d.dongs);return {d,b,dist:distOf(b)};}).sort((a,b)=>a.dist-b.dist);
  const sRows=STORES.map(s=>{const b=findBld(s.dongs);return {s,b,dist:distOf(b)};}).sort((a,b)=>a.dist-b.dist);
  let html=`<h3 style="margin:4px 0 6px;color:var(--amber)">🍱 교내 밥집 (학식, 식당 ${dRows.length}곳)</h3><div class="perks">`;
  html+=dRows.map(r=>`<button type="button" data-go-d="${E(r.d.id)}"><b>${r.d.icon} ${E(r.d.name)}</b> (${r.d.dongs[0]}동, ${r.dist<9000?r.dist+"m":"캠퍼스"})<br><small>${E(r.d.sub)}, 대표: ${E(r.d.menus[0].n)} ${r.d.menus[0].p.toLocaleString()}원</small></button>`).join("");
  html+=`</div><h3 style="margin:12px 0 6px;color:var(--amber)">🏪 교내 매점, 편의점 (${sRows.length}곳)</h3><div class="perks">`;
  html+=sRows.map(r=>`<button type="button" data-go-s="${E(r.s.id)}"><b>🏪 ${E(r.s.name)}</b> (${r.s.dongs[0]}동, ${r.dist<9000?r.dist+"m":"캠퍼스"})<br><small>${E(r.s.sub)}</small></button>`).join("");
  html+=`</div>`;
  G.cardOpen("🍱 서울대 교내 밥집, 매점 안내","클릭하면 해당 건물로 자동 이동해요",html);
  const cb=$("cbody");
  cb.onclick=e=>{
    const bd=e.target.closest("button[data-go-d]"),bs=e.target.closest("button[data-go-s]");
    const item=bd?DINING.find(x=>x.id===bd.dataset.goD):bs?STORES.find(x=>x.id===bs.dataset.goS):null;
    if(!item)return;const b=findBld(item.dongs);
    if(!b){G.toast("건물 좌표를 찾지 못했어요");return;}
    cb.onclick=null;if(G.P.inside)G.exitBuilding();else G.closeCard();
    const pt=(b.door!=null&&G.NODES&&G.NODES[b.door])||b.c;
    G.walkTo(pt[0],pt[1],b);
    G.toast(`🚶 ${item.name}(${b.dong}동)으로 이동 중... 도착하면 E로 들어가세요!`);
  };
  G.act("닫기",()=>{cb.onclick=null;backB?G.renderBuildingCard(backB):G.closeCard();},true);
}

function install(g,x){
  G=g;
  // 건물 카드 훅(RPGX.bcard): 교내 밥집·매점이 있는 건물에 들어가면 바로 메뉴판/매점 버튼 표시
  const prev=x.bcard;
  x.bcard=b=>{
    const r=prev?prev(b):undefined;
    try{
      const d=diningAt(b),st=storeAt(b);
      if(d)G.act(`${d.icon} ${d.name} 메뉴판`,()=>openDining(d,b),true);
      if(st)G.act(`🏪 ${st.name} (간식과 음료)`,()=>openStore(st,b),!d);
    }catch(e){console.warn("[CampusDining]",e);}
    return r;
  };
  // HUD 더보기 메뉴에 '밥집, 매점 안내' 등록
  const regHud=()=>{if(window.HUD&&HUD.register)HUD.register("dining",{name:(window.I18N&&I18N.L?I18N.L("밥집, 매점","Food spots"):"밥집, 매점"),title:"교내 밥집과 매점",icon:"🍱",fn:()=>openDirectory(null)});};
  regHud();setTimeout(regHud,2500);
}

window.CampusDining={DINING,STORES,SNACKS,diningAt,storeAt,openDining,openStore,openDirectory};
(function wait(n){if(window.__g&&__g.BYDONG&&window.RPGX){install(window.__g,window.RPGX);}else if(n<300)setTimeout(()=>wait(n+1),150);})(0);
})();
