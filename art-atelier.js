/* 관악 미대 스케치북 & 규장각 복원실 (art-atelier.js) — window.ArtAtelier
   미술관(151동), 예술관(50동), 규장각(103동)의 예술과 인문 감성을 놀이로 담은 쉬는 틈 모듈.
   - 3D 야외 이젤: 미술관(151동) 앞 광장에 배치. 가까이에서 E로 작업실 열기.
   - 미니게임 1: 관악 8x8 도트 스케치북 (자유 그림 저장 최대 4작품 + 캠퍼스 명작 모작 챌린지 5종)
   - 미니게임 2: 규장각 고문서 복원 퍼즐 (3x3 회전 타일 복원, 고지도/실록/의궤 3권, 최소 회전 기록)
   저장: localStorage gwanak-artatelier-v1 + RPGSave.register("artatelier"). ?atelier=0 끄기.
   API: window.ArtAtelier = { ready, off, S, easel, TEMPLATES, SCROLLS, openHub, startPixelStudio, startScrollPuzzle, openMyWorks } */
(function(){
"use strict";
if(window.ArtAtelier)return;
const API=window.ArtAtelier={ready:false,easel:null};
if(typeof document==="undefined"||/[?&]atelier=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("art-atelier.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("artatelier",()=>({v:1,works:[],chalBest:{},chalDay:-1,scrollDone:{},scrollBest:{},scrollDay:-1}));
const S=()=>ST.S;API.S=S;
K.cap("artatelier",{label:L("미대와 규장각 작업실","Art Atelier & Archives"),xp:100,money:9000,rep:4,free:3});

// 12색 팔레트 (0=지우개/바탕)
const PAL=["#1b2430","#f8fafc","#e0483e","#f59e0b","#facc15","#22c55e","#38bdf8","#2563eb","#8b5cf6","#ec4899","#925932","#111827"];

// 8x8 캠퍼스 명작 도트 도안 5종 (문자 0~b -> PAL 인덱스)
const TEMPLATES=[
 {id:"sha",n:L("🏛️ 관악 샤 정문","🏛️ Gwanak Sha Gate"),
  g:"00000000"+"00600600"+"00600600"+"06060666"+"06060600"+"60060600"+"60060600"+"00000000"},
 {id:"duck",n:L("🦆 자하연 오리","🦆 Jahayeon Duck"),
  g:"00000000"+"00011000"+"0011b330"+"00011000"+"01111100"+"01111110"+"66666666"+"66666666"},
 {id:"sunset",n:L("🌄 관악산 노을","🌄 Gwanak Sunset"),
  g:"22233322"+"33344333"+"33444433"+"00500500"+"05555550"+"55555555"+"55555555"+"aaaaaaaa"},
 {id:"cat",n:L("🐱 삼색 고양이","🐱 Calico Cat"),
  g:"00000000"+"030000b0"+"03311bb0"+"031111b0"+"01b11b10"+"01199110"+"00111100"+"00000000"},
 {id:"scroll",n:L("📜 규장각 두루마리","📜 Kyujanggak Scroll"),
  g:"0a1111a0"+"0a1b11a0"+"0011b100"+"00155100"+"00155500"+"00111100"+"0a1111a0"+"0a1111a0"}
];
API.TEMPLATES=TEMPLATES;

const SCROLLS=[
 {id:"map",n:L("관악산 옛 산수 지도","Antique Gwanaksan Landscape Map"),
  d:L("먹빛 봉우리와 계곡 물줄기가 한지 위에 겹겹이 살아 있는 관악산 고지도.","Layered ink-wash peaks and valley streams painted across warm handmade hanji paper."),
  bg:"#e9dcc0",ink:"#2d2922",acc:"#a83a2c"},
 {id:"annals",n:L("조선왕조실록 한 장","Page from the Royal Annals"),
  d:L("세로 붉은 괘선 사이로 정갈한 먹글씨가 채워진 규장각 대표 보물.","Crisp vertical crimson margins framing neat scholarly brushwork from the royal archives."),
  bg:"#eee3ca",ink:"#1e1b18",acc:"#b53428"},
 {id:"uigwe",n:L("화성 의궤 채색 도판","Illustrated Royal Uigwe Plate"),
  d:L("청색과 주홍빛 안료로 행렬과 정자를 곱게 채색한 궁중 기록화.","Vivid mineral blues and cinnabar reds illustrating a historic royal pavilion procession."),
  bg:"#efe6d0",ink:"#22384c",acc:"#c44232"}
];
API.SCROLLS=SCROLLS;

function giveTitle(t){
  try{const St=window.RPGX&&RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}return;}}catch(_){}
  K.toast("🏅 "+t);
}

function css(){
  if($("aa-css"))return;
  const s=document.createElement("style");s.id="aa-css";
  s.textContent=`
.aa-art{margin:0 0 8px}.aa-art img{width:100%;border-radius:8px;display:block;box-shadow:0 3px 12px rgba(0,0,0,.32)}
.aa-pal{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:6px 0}
.aa-sw{width:24px;height:24px;border-radius:6px;border:2px solid rgba(255,255,255,.2);cursor:pointer;padding:0}
.aa-sw.on{border-color:#fff;transform:scale(1.12)}
.aa-px{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;width:232px;max-width:100%;margin:6px auto;padding:6px;border-radius:8px;background:#10161e;border:1px solid #354457}
.aa-cell{aspect-ratio:1;border:0;border-radius:3px;padding:0;cursor:pointer;position:relative}
.aa-cell i{position:absolute;inset:28%;border-radius:2px;opacity:.45;pointer-events:none}
.aa-puz{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:246px;max-width:100%;margin:8px auto;padding:6px;border-radius:8px;background:#2a2219;border:1px solid #6b563c}
.aa-tile{padding:0;border:1px solid rgba(255,230,180,.28);border-radius:4px;overflow:hidden;background:none;cursor:pointer;line-height:0}
.aa-tile canvas{width:100%;height:auto;display:block;transition:transform .16s ease}
.aa-works{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0}
.aa-wcard{padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);text-align:center}`;
  document.head.appendChild(s);
}

/* ───────── 3D 야외 이젤 (미술관 151동 앞) ───────── */
function buildEasel(G){
  const TH=window.THREE;if(!TH||!G||!G.scene)return null;
  const b151=G.BYDONG&&G.BYDONG.get("151");
  const bx=b151?b151.c[0]+18:-95,bz=b151?b151.c[1]+16:-474;
  const sp=T(()=>G.freeSpot(bx,bz,b151?b151.c[0]:-113,b151?b151.c[1]:-490),[bx,bz]);
  const x=sp[0],z=sp[1],y=T(()=>G.hAt(x,z),56);

  const grp=new TH.Group();grp.name="art-atelier-easel";
  const wood=new TH.MeshLambertMaterial({color:0x8a5b32});
  const leg1=new TH.Mesh(new TH.BoxGeometry(0.07,1.8,0.07),wood);leg1.position.set(-0.34,0.88,0.12);leg1.rotation.z=-0.12;
  const leg2=new TH.Mesh(new TH.BoxGeometry(0.07,1.8,0.07),wood);leg2.position.set(0.34,0.88,0.12);leg2.rotation.z=0.12;
  const leg3=new TH.Mesh(new TH.BoxGeometry(0.07,1.75,0.07),wood);leg3.position.set(0,0.85,-0.32);leg3.rotation.x=0.28;
  const tray=new TH.Mesh(new TH.BoxGeometry(0.95,0.06,0.16),wood);tray.position.set(0,0.92,0.18);
  // 미니 캠퍼스 풍경 캔버스 텍스처
  let cMat=new TH.MeshLambertMaterial({color:0xf7f2e7});
  try{
    const cv=document.createElement("canvas");cv.width=128;cv.height=96;const c=cv.getContext("2d");
    c.fillStyle="#7bc4f2";c.fillRect(0,0,128,96);
    c.fillStyle="#3d8a55";c.beginPath();c.moveTo(0,96);c.lineTo(36,42);c.lineTo(78,66);c.lineTo(110,36);c.lineTo(128,62);c.lineTo(128,96);c.closePath();c.fill();
    c.fillStyle="#ffe580";c.beginPath();c.arc(24,22,11,0,Math.PI*2);c.fill();
    const tex=new TH.CanvasTexture(cv);if(TH.SRGBColorSpace)tex.colorSpace=TH.SRGBColorSpace;
    cMat=new TH.MeshBasicMaterial({map:tex});
  }catch(_){}
  const board=new TH.Mesh(new TH.BoxGeometry(0.88,0.68,0.04),cMat);board.position.set(0,1.3,0.14);board.rotation.x=-0.1;
  grp.add(leg1,leg2,leg3,tray,board);
  grp.position.set(x,y,z);
  G.scene.add(grp);

  let lab=null;
  try{lab=G.makeLabel(tr(L("🎨 관악 미대 & 규장각 작업실","🎨 Art Atelier & Kyujanggak")),tr(L("도트 스케치북 & 고문서 복원","Pixel Studio & Scroll Puzzle")));lab.scale.multiplyScalar(0.45);lab.position.set(x,y+2.25,z);G.scene.add(lab);}catch(_){}
  const obj={grp,lab,x,y,z};
  API.easel=obj;
  return obj;
}

/* ───────── 허브 카드 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();
  const scDone=Object.keys(st.scrollDone||{}).length;
  const chDone=Object.keys(st.chalBest||{}).length;
  const isKyu=backBld&&String(backBld.dong)==="103";
  const img=isKyu?"art/gwanak-kyujanggak.jpg":"art/gwanak-moa-atelier.jpg";
  const html=`<figure class="aa-art"><img src="${img}" alt="" loading="lazy"></figure>
    <p>${E(L("미술관(151동)과 미대 야외 이젤에서 나만의 8x8 캠퍼스 도트를 그리거나, 규장각(103동) 서고에서 흩어진 조선 고문서를 복원해 보세요!","Sketch your own 8x8 campus pixel art by MoA (Bldg 151), or restore ancient Joseon scrolls inside Kyujanggak (Bldg 103)!"))}</p>
    <p class="note">${E(L("모작 도안 {#}/5 / 저장 작품 {#}/4 / 규장각 복원 {#}/3","Challenges {#}/5 / Saved Art {#}/4 / Scrolls Restored {#}/3",chDone,(st.works||[]).length,scDone))}</p>`;
  G.cardOpen("🎨 "+L("관악 미대 & 규장각 작업실","Gwanak Art Atelier & Archives"),L("미술관(151동) / 미대(50동) / 규장각(103동)","MoA (151) / Fine Arts (50) / Kyujanggak (103)"),html);
  G.act(L("🖌️ 캠퍼스 도트 명작 모작 챌린지","🖌️ Campus Pixel Art Challenge"),()=>startPixelStudio("challenge",0,backBld),!isKyu);
  G.act(L("📜 규장각 고문서 복원 퍼즐","📜 Kyujanggak Scroll Restoration"),()=>startScrollPuzzle(0,backBld),isKyu);
  G.act(L("✨ 자유 도트 스케치북 (저장 가능)","✨ Free Pixel Sketchbook (Saveable)"),()=>startPixelStudio("free",0,backBld));
  G.act(L("🖼️ 내 도트 작품 전시회 ({#}/4)","🖼️ My Pixel Gallery ({#}/4)",(st.works||[]).length),()=>openMyWorks(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

/* ───────── 미니게임 1: 8x8 도트 스케치북 & 모작 챌린지 ───────── */
function startPixelStudio(mode,tplIdx,backBld,initRaw){
  const G=K.G();if(!G)return;css();
  const isChal=mode==="challenge";
  const tIdx=((tplIdx|0)%TEMPLATES.length+TEMPLATES.length)%TEMPLATES.length;
  const tpl=TEMPLATES[tIdx];
  const grid=new Array(64).fill(0);
  if(!isChal&&typeof initRaw==="string"&&initRaw.length===64){
    for(let i=0;i<64;i++)grid[i]=parseInt(initRaw[i],16)||0;
  }
  const hist=[];
  let curCol=6,guide=isChal,down=false;

  const html=`<p class="note">${E(isChal?L("반투명 가이드를 따라 8x8 도트를 채우고 '✨ 작품 제출!'을 누르세요! (90% 이상 명작 인정)","Follow the faint color guide to paint the 8x8 canvas, then tap '✨ Submit!' (90%+ earns top award!)"):L("12가지 색으로 나만의 관악 8x8 도트 작품을 그려 저장해 보세요!","Paint your own 8x8 Gwanak pixel art with 12 colors and save it to your gallery!"))}</p>
    <div class="aa-pal" id="aaPal">${PAL.map((c,i)=>`<button type="button" class="aa-sw ${i===curCol?"on":""}" data-c="${i}" style="background:${c}" title="${i===0?"Erase":"Color"}"></button>`).join("")}</div>
    <div class="aa-px" id="aaPx">${grid.map((v,i)=>{
      const tc=isChal?parseInt(tpl.g[i],16):0;
      const hint=isChal&&tc>0?`<i style="background:${PAL[tc]}"></i>`:"";
      return `<button type="button" class="aa-cell" data-i="${i}" style="background:${PAL[v]}">${hint}</button>`;
    }).join("")}</div>
    <p class="note" id="aaMsg">${E(isChal?L("주제: {s} (가이드 색을 맞춰 칠하세요)","Theme: {s} (match the guide dots)",tpl.n):L("자유 스케치 모드 — 지우개는 맨 왼쪽 진회색 칸!","Free sketch mode — leftmost dark swatch erases!"))}</p>`;
  G.cardOpen(isChal?"🖌️ "+tpl.n:"✨ "+L("자유 도트 스케치북","Free Pixel Sketchbook"),L("관악 미대 8x8 작업실","Gwanak 8x8 Pixel Studio"),html);

  const repaint=()=>{
    const pxEl=$("aaPx");if(!pxEl)return;
    pxEl.querySelectorAll("[data-i]").forEach(el=>{
      const i=+el.dataset.i;el.style.background=PAL[grid[i]];
      const dot=el.querySelector("i");if(dot)dot.style.display=grid[i]===0&&guide?"block":"none";
    });
  };
  const pushUndo=()=>{hist.push(grid.slice());if(hist.length>20)hist.shift();};
  const undo=()=>{
    if(!hist.length){K.toast(L("되돌릴 기록이 없어요","Nothing to undo"));return;}
    const prev=hist.pop();for(let i=0;i<64;i++)grid[i]=prev[i];
    repaint();K.snd("click");
  };
  const paintCell=el=>{
    const i=+el.dataset.i;grid[i]=curCol;el.style.background=PAL[curCol];
    const dot=el.querySelector("i");if(dot)dot.style.display=curCol===0&&guide?"block":"none";
  };

  const palEl=$("aaPal"),pxEl=$("aaPx");
  if(palEl)palEl.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{
    curCol=+b.dataset.c;
    palEl.querySelectorAll("[data-c]").forEach(x=>x.classList.toggle("on",+x.dataset.c===curCol));
    K.snd("click");
  });
  if(pxEl){
    pxEl.onpointerdown=e=>{const b=e.target.closest&&e.target.closest("[data-i]");if(b){pushUndo();down=true;paintCell(b);K.snd("click");}};
    pxEl.onpointermove=e=>{if(!down)return;const b=e.target.closest&&e.target.closest("[data-i]");if(b)paintCell(b);};
    pxEl.onpointerup=()=>{down=false;};pxEl.onpointerleave=()=>{down=false;};
  }

  if(isChal){
    G.act(L("✨ 작품 제출!","✨ Submit Artwork!"),()=>{
      let hit=0;
      for(let i=0;i<64;i++)if(grid[i]===parseInt(tpl.g[i],16))hit++;
      const pct=Math.round(hit/64*100);
      const st=S();st.chalBest[tpl.id]=Math.max(st.chalBest[tpl.id]||0,pct);
      const firstToday=st.chalDay!==K.day();let bonus="";
      if(firstToday&&pct>=50){
        st.chalDay=K.day();
        const r=K.grant("artatelier","pixel",{xp:20+Math.round(pct/4),money:pct>=90?3500:1500,rep:pct>=90?2:1,why:L("캠퍼스 도트 스케치","Campus Pixel Art")});
        bonus=K.gotTxt(r);
      }
      ST.save();
      if(pct>=90)giveTitle(L("관악 도트 화가","Gwanak Pixel Artist"));
      K.snd(pct>=90?"levelup":"good");
      const m=$("aaMsg");
      if(m)m.textContent=pct>=90?L("🏆 완벽한 모작! 일치율 {#}%! {s}","🏆 Masterpiece! Match {#}%! {s}",pct,bonus||""):L("🎨 완성! 일치율 {#}% (90% 이상 명작 칭호) {s}","🎨 Done! Match {#}% (90%+ for title) {s}",pct,bonus||"");
      K.toast(L("도트 작품 일치율 {#}%!","Pixel match {#}%!",pct));
    },true);
    G.act(L("↩️ 되돌리기","↩️ Undo"),undo);
    G.act(L("👁️ 가이드 켜기/끄기","👁️ Toggle Guide"),()=>{guide=!guide;repaint();});
    G.act(L("🔁 다른 도안","🔁 Next Theme"),()=>startPixelStudio("challenge",tIdx+1,backBld));
  }else{
    G.act(L("💾 내 전시회에 저장","💾 Save to My Gallery"),()=>{
      const st=S();if(!Array.isArray(st.works))st.works=[];
      const raw=grid.map(v=>v.toString(16)).join("");
      if(!raw.replace(/0/g,"").length){K.toast(L("한 칸 이상 칠한 뒤 저장해 주세요!","Paint at least one pixel before saving!"));return;}
      st.works.unshift({t:L("나의 관악 스케치 #{#}","My Gwanak Sketch #{#}",st.works.length+1),g:raw});
      if(st.works.length>4)st.works.length=4;
      ST.save();K.snd("good");K.toast(L("🖼️ 내 도트 전시회에 작품이 걸렸습니다!","🖼️ Saved to your Pixel Gallery!"));
      openMyWorks(backBld);
    },true);
    G.act(L("↩️ 되돌리기","↩️ Undo"),undo);
    G.act(L("🧹 전부 지우기","🧹 Clear Canvas"),()=>startPixelStudio("free",0,backBld));
  }
  G.act(L("🎨 작업실 허브","🎨 Atelier Hub"),()=>openHub(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.startPixelStudio=startPixelStudio;

/* ───────── 내 도트 작품 전시회 ───────── */
function openMyWorks(backBld){
  const G=K.G();if(!G)return;css();
  const works=S().works||[];
  const renderThumb=raw=>`<div style="display:grid;grid-template-columns:repeat(8,1fr);gap:1px;width:96px;margin:0 auto 6px;background:#10161e;padding:3px;border-radius:4px">${raw.split("").map(ch=>`<span style="aspect-ratio:1;background:${PAL[parseInt(ch,16)||0]};display:block"></span>`).join("")}</div>`;
  const html=works.length?`<div class="aa-works">${works.map((w,i)=>`<div class="aa-wcard">${renderThumb(w.g)}<b>${E(w.t)}</b><br><button type="button" data-ed="${i}" style="margin-top:5px;padding:3px 8px;font-size:11px">${E(L("🖌️ 다시 편집","🖌️ Edit Again"))}</button></div>`).join("")}</div>`:`<p class="note">${E(L("아직 저장된 자유 도트 작품이 없어요. 자유 도트 스케치북에서 나만의 작품을 그려 걸어 보세요!","No saved pixel art yet. Open the Free Pixel Sketchbook to create and display your own work!"))}</p>`;
  G.cardOpen("🖼️ "+L("내 도트 작품 전시회","My Pixel Art Gallery"),L("저장 작품 {#}/4","Saved {#}/4",works.length),html);
  const cb=$("cbody");
  if(cb)cb.querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>{
    const w=works[+b.dataset.ed];if(w)startPixelStudio("free",0,backBld,w.g);
  });
  G.act(L("✨ 새 도트 그리기","✨ Paint New Art"),()=>startPixelStudio("free",0,backBld),true);
  G.act(L("🎨 작업실 허브","🎨 Atelier Hub"),()=>openHub(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openMyWorks=openMyWorks;

/* ───────── 미니게임 2: 규장각 고문서 복원 퍼즐 (3x3 타일 회전) ───────── */
function drawScrollMaster(sc){
  const cv=document.createElement("canvas");cv.width=240;cv.height=240;
  const c=cv.getContext("2d");
  c.fillStyle=sc.bg;c.fillRect(0,0,240,240);
  // 붉은 괘선 테두리
  c.strokeStyle=sc.acc;c.lineWidth=4;c.strokeRect(10,10,220,220);
  c.lineWidth=1.5;c.strokeRect(16,16,208,208);
  if(sc.id==="map"){
    // 관악산 수묵 산맥 & 계곡
    c.fillStyle="#8a8272";c.beginPath();c.moveTo(18,190);c.lineTo(66,76);c.lineTo(124,132);c.lineTo(176,62);c.lineTo(222,190);c.closePath();c.fill();
    c.fillStyle=sc.ink;c.beginPath();c.moveTo(18,215);c.lineTo(92,102);c.lineTo(148,158);c.lineTo(192,118);c.lineTo(222,215);c.closePath();c.fill();
    c.strokeStyle="#4d7894";c.lineWidth=6;c.beginPath();c.moveTo(120,130);c.quadraticCurveTo(100,175,134,218);c.stroke();
    c.fillStyle=sc.acc;c.beginPath();c.arc(54,54,16,0,Math.PI*2);c.fill();
  }else if(sc.id==="annals"){
    // 조선왕조실록 붉은 세로 괘선 & 먹붓 줄
    c.strokeStyle=sc.acc;c.lineWidth=1.4;
    for(let x=46;x<210;x+=30){c.beginPath();c.moveTo(x,18);c.lineTo(x,222);c.stroke();}
    c.fillStyle=sc.ink;
    for(let col=0;col<6;col++){
      const x=26+col*30;
      for(let row=0;row<7;row++)c.fillRect(x,32+row*25,14,13);
    }
    c.fillStyle=sc.acc;c.fillRect(184,178,28,28);
  }else{
    // 화성 의궤 채색 정자와 청색 지붕
    c.fillStyle="#456e94";c.beginPath();c.moveTo(42,106);c.lineTo(120,56);c.lineTo(198,106);c.closePath();c.fill();
    c.fillStyle=sc.acc;c.fillRect(62,106,16,74);c.fillRect(162,106,16,74);c.fillRect(54,176,132,16);
    c.fillStyle="#4a7d56";c.fillRect(18,192,204,28);
    c.fillStyle="#d4a038";c.beginPath();c.arc(120,86,12,0,Math.PI*2);c.fill();
  }
  return cv;
}

function startScrollPuzzle(scrollIdx,backBld){
  const G=K.G();if(!G)return;css();
  const sIdx=((scrollIdx|0)%SCROLLS.length+SCROLLS.length)%SCROLLS.length;
  const sc=SCROLLS[sIdx];
  const rots=Array.from({length:9},(_,i)=>((i*2+1+(sIdx%2))%3)+1); // 항상 90/180/270도 섞인 100% 풀 수 있는 배치
  let moves=0,done=false;

  const html=`<figure class="aa-art"><img src="art/gwanak-kyujanggak.jpg" alt="" loading="lazy"></figure>
    <p class="note">${E(L("9조각으로 돌아간 고문서 조각을 눌러 시계 방향으로 90도씩 돌려 바르게 맞춰 주세요!","Tap each rotated manuscript tile to turn it 90° clockwise until the entire archive scroll aligns!"))}</p>
    <div style="position:relative;width:246px;max-width:100%;margin:8px auto">
      <div class="aa-puz" id="aaPuz" style="margin:0">${rots.map((_,i)=>`<button type="button" class="aa-tile" data-ti="${i}"><canvas id="aaTc${i}" width="80" height="80"></canvas></button>`).join("")}</div>
      <div id="aaSeal" hidden style="position:absolute;right:12px;bottom:12px;padding:6px 10px;border:3px solid #c92a2a;border-radius:8px;background:rgba(255,244,214,.92);color:#b02020;font-weight:900;font-size:13px;letter-spacing:1px;transform:rotate(-8deg);box-shadow:0 3px 10px rgba(0,0,0,.35);pointer-events:none">奎章閣 復原</div>
    </div>
    <p class="note" id="aaPuzMsg">${E(L("복원 문서: {s} — 회전 {#}회","Restoring: {s} — {#} turns",sc.n,0))}</p>`;
  G.cardOpen("📜 "+sc.n,L("규장각(103동) 고문서 복원실","Kyujanggak (Bldg 103) Archive Lab"),html);

  const master=drawScrollMaster(sc);
  for(let i=0;i<9;i++){
    const tc=$("aaTc"+i);if(!tc)continue;
    const rx=(i%3)*80,ry=Math.floor(i/3)*80;
    try{tc.getContext("2d").drawImage(master,rx,ry,80,80,0,0,80,80);}catch(_){}
    tc.style.transform=`rotate(${rots[i]*90}deg)`;
  }

  const puzEl=$("aaPuz");
  if(puzEl)puzEl.querySelectorAll("[data-ti]").forEach(b=>b.onclick=()=>{
    if(done)return;
    const i=+b.dataset.ti;
    rots[i]=(rots[i]+1)%4;moves++;K.snd("click");
    const tc=$("aaTc"+i);if(tc)tc.style.transform=`rotate(${rots[i]*90}deg)`;
    const aligned=rots.filter(r=>r===0).length;
    const m=$("aaPuzMsg");
    if(aligned===9){
      done=true;
      const seal=$("aaSeal");if(seal)seal.hidden=false;
      const st=S();const isNew=!st.scrollDone[sc.id];
      st.scrollDone[sc.id]=1;
      if(!st.scrollBest[sc.id]||moves<st.scrollBest[sc.id])st.scrollBest[sc.id]=moves;
      const firstToday=st.scrollDay!==K.day();let bonus="";
      if(isNew||firstToday){
        st.scrollDay=K.day();
        const r=K.grant("artatelier","scroll_"+sc.id,{xp:isNew?42:22,money:isNew?3500:1500,rep:2,why:L("규장각 고문서 복원","Kyujanggak Scroll Restoration")});
        bonus=K.gotTxt(r);
      }
      ST.save();K.snd("levelup");
      const nDone=Object.keys(st.scrollDone).length;
      if(nDone>=SCROLLS.length)giveTitle(L("규장각 수석 학예사","Chief Kyujanggak Archivist"));
      if(m)m.textContent=L("🏆 복원 완료! ({#}회 회전, {#}/3권 완료) {s}","🏆 Scroll Restored! ({#} turns, {#}/3 complete) {s}",moves,nDone,bonus||"");
      K.toast(L("📜 {s} 복원 성공!","📜 Restored {s}!",sc.n));
      return;
    }
    if(m)m.textContent=L("복원 문서: {s} — 정렬 {#}/9 (회전 {#}회)","Restoring: {s} — {#}/9 aligned ({#} turns)",sc.n,aligned,moves);
  });

  G.act(L("📜 다음 고문서 복원","📜 Next Scroll"),()=>startScrollPuzzle(sIdx+1,backBld),true);
  G.act(L("🎨 작업실 허브","🎨 Atelier Hub"),()=>openHub(backBld));
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.startScrollPuzzle=startScrollPuzzle;

/* ───────── 부팅 & 3D 야외 이젤 연결 ───────── */
K.ready(G=>{
  try{buildEasel(G);}catch(e){console.warn("[artatelier] easel",e);}

  K.spot(()=>{
    const es=API.easel;if(!es||G.P.inside||G.P.riding)return false;
    return Math.hypot(G.P.x-es.x,G.P.z-es.z)<5.5;
  },()=>openHub(null),()=>L("🎨 관악 미대 스케치북 & 규장각 복원실","🎨 Open Art Atelier & Archive Lab"));

  K.entry("artatelier",{
    icon:"🎨",
    label:L("미대 & 규장각 작업실","Art Atelier & Archives"),
    sub:L("8x8 캠퍼스 도트 스케치북, 규장각 고문서 복원 퍼즐 3권","8x8 campus pixel studio & 3 Kyujanggak scroll puzzles"),
    fn:()=>openHub(null),
    badge:()=>`${Object.keys(S().scrollDone||{}).length}/3`
  });

  const X=K.X();
  if(X&&!X._artatelier){
    X._artatelier=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const r=bb?bb(b,...a):undefined;
      try{
        const d=b&&String(b.dong);
        if(d&&["151","50","103"].includes(d)){
          G.act(L("🎨 관악 스케치북 & 규장각 복원실","🎨 Art Atelier & Kyujanggak Lab"),()=>openHub(b));
        }
      }catch(_){}
      return r;
    };
  }

  setInterval(()=>{
    if(document.hidden)return;
    const es=API.easel;if(!es||!G.P)return;
    const d=Math.hypot(G.P.x-es.x,G.P.z-es.z);
    es.grp.visible=!G.P.inside&&d<150;
    if(es.lab)es.lab.visible=!G.P.inside&&d<26;
  },1200);

  API.ready=true;
  console.log("[ARTATELIER] ready");
});
})();
