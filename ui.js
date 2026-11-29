/* 관악 오픈월드 UI 보강 (ui.js)
   index.html 본체가 만든 window.__g를 기다렸다가 화면 요소를 덧붙인다. 본체 함수는 바꾸지 않는다.
   - 큰 지도(M): 캠퍼스 안내판처럼 동 번호 배지, 검색, 누르면 그 건물까지 걷기
   - 설정(⚙): 음악·효과음·환경음 볼륨, 음소거, 조작법, 출처
   - 상태판: 다음 수업 안내 줄, 학점·인맥·페이 칩, 지도·설정 버튼
   - 시간표 색 블록, 알림 종류별 색, 미니맵 눌러 큰 지도
   외부 API: window.__ui = {openMap, closeMap, openSettings, closeSettings} */
(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0")};
const ICON={map:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1.5 3.5l4-1.5 5 2 4-1.5v10l-4 1.5-5-2-4 1.5z"/><path d="M5.5 2v10M10.5 4v10"/></svg>',
  gear:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="2.3"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
  snd:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11.5 5.5a3.5 3.5 0 010 5"/></svg>',
  mute:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 6l4 4M15 6l-4 4"/></svg>'};
// 화면 크기 메타 (휴대폰에서 데스크톱 폭으로 그려지는 문제 방지)
if(!document.querySelector('meta[name=viewport]')){const m=document.createElement("meta");m.name="viewport";m.content="width=device-width,initial-scale=1,viewport-fit=cover";document.head.appendChild(m);}

let D=null;fetch("campus.json").then(r=>r.json()).then(j=>{D=j;}).catch(()=>{});
const wait=setInterval(()=>{if(window.__g&&window.__g.P&&$("hud")){clearInterval(wait);setup(window.__g);}},200);

const KCOL={lecture:"#d7c39b",lab:"#c3b19b",food:"#e7ae73",library:"#aeb8cc",admin:"#cdc6b4",dorm:"#a9c7b0",art:"#deadbf",club:"#bdd197",other:"#cdc8bd"};
const KNAME={lecture:"강의동",lab:"연구동",food:"식당",library:"도서관",admin:"행정",dorm:"기숙사",art:"예술",club:"학생 공간",other:"기타"};

function setup(g){
  /* ── 상태판 ── */
  const btns=document.querySelector("#hud .btns");
  const mk=(id,html,title,fn)=>{const b=document.createElement("button");b.type="button";b.id=id;b.className="ui-ico";b.innerHTML=html;b.title=title;b.setAttribute("aria-label",title);b.onclick=fn;btns&&btns.appendChild(b);return b;};
  mk("ui-mapBtn",ICON.map+"지도","캠퍼스 지도 (M)",()=>openMap());
  mk("ui-setBtn",ICON.gear+"설정","설정 (소리·조작법)",()=>openSettings());
  const muteB=mk("ui-muteBtn","","소리 켜기/끄기",()=>{const A=window.__audio;if(!A)return;A.unlock();A.set("mute",!A.S.mute);syncMute();});
  function syncMute(){const A=window.__audio;const m=!A||A.S.mute;muteB.innerHTML=m?ICON.mute:ICON.snd;muteB.classList.toggle("on",false);muteB.title=m?"소리 켜기":"소리 끄기";if(typeof qMute!=="undefined"&&qMute)qMute.innerHTML=m?ICON.mute:ICON.snd;const sm=$("smSound");if(sm&&window.__audio)sm.textContent=m?"소리 끔":"소리 켬";}
  const keys=document.querySelector("#hud .keys");if(keys)keys.hidden=true;
  // 다음 수업 줄: 위치 줄 바로 아래
  const nx=document.createElement("button");nx.type="button";nx.id="ui-next";nx.hidden=true;nx.onclick=()=>{const c=nextClass();if(c&&c.b){openMap();selectB(c.b,true);}else g.showTT&&g.showTT();};
  const whereRow=$("where")&&$("where").parentElement;if(whereRow)whereRow.after(nx);
  // 휴대폰: 상태판을 접어 시계·체력·칩·다음 수업과 빠른 버튼만 보인다. ☰로 펼침
  const hud=$("hud");const quick=document.createElement("div");quick.className="ui-quick ui-keep";
  const qb=(html,label,fn)=>{const b=document.createElement("button");b.type="button";b.className="ui-ico";b.innerHTML=html;b.setAttribute("aria-label",label);b.onclick=fn;quick.appendChild(b);return b;};
  const menuB=qb("☰ 메뉴","메뉴 펼치기",()=>{const o=document.body.classList.toggle("ui-menu");menuB.innerHTML=o?"✕ 접기":"☰ 메뉴";menuB.classList.toggle("on",o);});
  qb(ICON.map+"지도","캠퍼스 지도",()=>openMap()).id="ui-qMap";qb("수첩","학기 수첩",()=>{const t=$("sideToggle");t&&t.click();});
  const qMute=qb("","소리",()=>muteB.click());
  // 휴대폰에서는 ＋/－ 확대 버튼을 빠른 줄로 옮긴다(상태판을 접어도 보이게)
  const zin=$("zin"),zout=$("zout"),zHome=zin&&zin.parentElement,zNext=zout&&zout.nextSibling;const mq=matchMedia("(max-width:760px)");
  const smB=$("smBtn"),smHome=smB&&smB.parentElement,smNext=smB&&smB.nextSibling;
  const placeZoom=()=>{if(!zin||!zout||!zHome)return;if(mq.matches){quick.insertBefore(zout,qMute);quick.insertBefore(zin,zout);if(smB)quick.appendChild(smB);}else{zHome.insertBefore(zin,zNext);zHome.insertBefore(zout,zNext);if(smB&&smHome)smHome.insertBefore(smB,smNext&&smNext.parentElement===smHome?smNext:null);}};
  // 휴대폰: 게임 속도(정지·◀·×1·▶)를 접힌 상태판에서도 보이는 둘째 줄로
  const spIds=["sp0","spDn","spv","spUp"].map(id=>$(id)).filter(Boolean);const spRow=document.createElement("div");spRow.className="ui-keep ui-speed";spRow.setAttribute("aria-label","게임 속도");
  const spHome=spIds[0]&&spIds[0].parentElement,spNext=spIds.length&&spIds[spIds.length-1].nextSibling;
  const placeSpeed=()=>{if(!spIds.length||!spHome)return;if(mq.matches){for(const b of spIds)spRow.appendChild(b);}else{for(const b of spIds)spHome.insertBefore(b,spNext&&spNext.parentElement===spHome?spNext:null);}};
  syncMute();
  if(hud){hud.appendChild(spRow);placeSpeed();mq.addEventListener?mq.addEventListener("change",placeSpeed):mq.addListener(placeSpeed);hud.appendChild(quick);placeZoom();mq.addEventListener?mq.addEventListener("change",placeZoom):mq.addListener(placeZoom);const keep=[$("clock")&&$("clock").parentElement,$("stb")&&$("stb").closest("#hud>div"),document.querySelector("#hud .stats"),nx];keep.forEach(e=>e&&e.classList.add("ui-keep"));}
  // 미니맵 → 큰 지도
  const mini=$("mini");if(mini){mini.removeAttribute("aria-hidden");mini.setAttribute("role","button");mini.setAttribute("aria-label","큰 지도 열기");mini.addEventListener("click",()=>openMap());
    const cap=document.createElement("div");cap.id="ui-minicap";cap.textContent="지도 M";document.body.appendChild(cap);}
  // 소리 끄기 버튼(부수기 모드)이 설정과 같은 값을 쓰도록
  const sm=$("smSound");if(sm)sm.addEventListener("click",()=>{const A=window.__audio;if(A){A.set("mute",sm.textContent==="소리 끔");syncMute();}});

  /* ── 알림 색 ── */
  const T=$("toasts");if(T)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(!n.classList)continue;const s=n.textContent||"";
    n.classList.add(/업적 배지/.test(s)?"t-badge":/결석|막혀|붕괴/.test(s)?"t-bad":/완료|출석|도감|특식/.test(s)?"t-good":/^퀘스트:|정류장|내려요/.test(s)?"t-info":"t-x");}}).observe(T,{childList:true});

  /* ── 시간표 색 ── */
  const CB=$("cbody");if(CB)new MutationObserver(()=>colorTT()).observe(CB,{childList:true});
  function colorTT(){const t=CB.querySelector("table.tt");if(!t||t.dataset.ui)return;t.dataset.ui=1;const names=[];
    t.querySelectorAll("td").forEach(td=>{const b=td.querySelector("b");if(!b)return;const n=b.textContent.trim();let i=names.indexOf(n);if(i<0){names.push(n);i=names.length-1;}td.classList.add("ui-c");td.style.setProperty("--h",(i*67+25)%360);});
    const w=g.wday?g.wday():-1;const ths=[...t.querySelectorAll("thead th, tr:first-child th")];const DN=["월","화","수","목","금","토","일"];ths.forEach(th=>{if(th.textContent.trim()===DN[w])th.classList.add("ui-today");});}

  /* ── 키 ── */
  addEventListener("keydown",e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();
    if(k==="m"&&!(g.SM&&g.SM.on)){mapOpen?closeMap():openMap();}
    else if(e.key==="Escape"){if(mapOpen)closeMap();if(setOpen)closeSettings();}
    else if(k==="t"&&!mapOpen&&!setOpen&&g.showTT){if($("card").hidden)g.showTT();}});

  /* ── 다음 수업 ── */
  function nextClass(){const P=g.P;if(!P.classes)return null;const now=(g.t%1440)/60;let best=null;for(const c of P.classes){if(c.st!=="todo")continue;if(!best||c.h<best.h)best=c;}return best;}
  setInterval(()=>{const c=nextClass();const P=g.P;
    if(!c){nx.hidden=true;return;}const now=(g.t%1440);const start=c.h*60,mins=Math.round(start-now);
    let dist="";if(c.b&&c.b.c){const d=Math.hypot(c.b.c[0]-P.x,c.b.c[1]-P.z);dist=` · ${d<1000?Math.round(d/10)*10+"m":(d/1000).toFixed(1)+"km"}`;}
    nx.hidden=false;nx.classList.toggle("late",mins<10);
    nx.innerHTML=`<span><b>다음 수업 ${fmt(start)}</b> ${esc(c.name)}<br><span style="color:var(--muted)">${esc(c.room||c.b.label)}${dist}</span></span><span class="eta">${mins>0?mins+"분 후":"지금"}</span>`;},700);

  /* ── 큰 지도 ── */
  let mapOpen=false,view=null,sel=null,mapEl=null,mc=null,redraw=0;
  function buildMap(){mapEl=document.createElement("div");mapEl.id="ui-map";mapEl.className="ui-ov";mapEl.hidden=true;mapEl.setAttribute("role","dialog");mapEl.setAttribute("aria-label","캠퍼스 지도");
    mapEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>캠퍼스 안내도</h2><input id="ui-search" type="search" placeholder="동 번호나 이름 (예: 301, 중앙도서관, 학생회관)" autocomplete="off" aria-label="건물 찾기"><span class="sp"></span><button type="button" class="ui-x" id="ui-mapX" aria-label="지도 닫기">✕</button></div>
    <div class="ui-mapwrap"><canvas id="ui-mapc"></canvas><div id="ui-results" hidden></div>
    <div class="ui-zoom"><button type="button" id="ui-zi" aria-label="확대">＋</button><button type="button" id="ui-zo" aria-label="축소">－</button><button type="button" id="ui-me" aria-label="내 위치" style="font-size:13px">나</button></div>
    <div class="ui-legend">${["lecture","lab","library","food","dorm","art","club"].map(k=>`<span><i style="background:${KCOL[k]}"></i>${KNAME[k]}</span>`).join("")}<span><i style="background:#f0b33a;border-radius:50%"></i>셔틀 정류장</span><span><i style="background:#e9776b;border-radius:50%"></i>나 · 여행 명소(★ 도장 전, ✓ 받음)</span></div>
    <div id="ui-pick" hidden></div></div></div>`;
    document.body.appendChild(mapEl);mc=$("ui-mapc");
    mapEl.addEventListener("click",e=>{if(e.target===mapEl)closeMap();});
    $("ui-mapX").onclick=closeMap;$("ui-zi").onclick=()=>zoomAt(1.4);$("ui-zo").onclick=()=>zoomAt(1/1.4);$("ui-me").onclick=()=>{view.cx=g.P.x;view.cz=g.P.z;draw();};
    const S=$("ui-search");S.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){if(S.value){S.value="";search("");}else closeMap();}if(e.key==="Enter"){const f=$("ui-results").querySelector("button");f&&f.click();}});S.addEventListener("keyup",e=>e.stopPropagation());S.addEventListener("input",()=>search(S.value));
    // 끌어서 이동, 휠·두 손가락 확대, 눌러서 선택
    const pts=new Map();let pan=null,pin=null;
    mc.addEventListener("pointerdown",e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);try{mc.setPointerCapture(e.pointerId);}catch(_){}if(pts.size===1)pan={x:e.clientX,y:e.clientY,m:0};else if(pts.size===2){const [a,b]=[...pts.values()];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:view.s};pan&&(pan.m=99);}});
    mc.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pin&&pts.size>=2){const [a,b]=[...pts.values()];view.s=clamp(pin.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pin.d,0.12,6);draw();return;}
      if(pan){const dx=e.clientX-pan.x,dy=e.clientY-pan.y;pan.m+=Math.abs(dx)+Math.abs(dy);pan.x=e.clientX;pan.y=e.clientY;view.cx-=dx/view.s;view.cz-=dy/view.s;draw();}});
    const up=e=>{if(pan&&pan.m<8&&pts.size===1){const r=mc.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/view.s+view.cx,z=(e.clientY-r.top-r.height/2)/view.s+view.cz;const b=g.buildingAt?g.buildingAt(x,z,2):null;if(b)selectB(b,false);else{sel=null;$("ui-pick").hidden=true;draw();}}
      pts.delete(e.pointerId);if(pts.size<2)pin=null;if(!pts.size)pan=null;};
    mc.addEventListener("pointerup",up);mc.addEventListener("pointercancel",e=>{pts.delete(e.pointerId);pan=null;pin=null;});
    mc.addEventListener("wheel",e=>{e.preventDefault();const r=mc.getBoundingClientRect();zoomAt(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top);},{passive:false});
    new ResizeObserver(()=>{if(mapOpen)draw();}).observe(mc);
  }
  function zoomAt(f,px,py){const r=mc.getBoundingClientRect();if(px===undefined){px=r.width/2;py=r.height/2;}const wx=(px-r.width/2)/view.s+view.cx,wz=(py-r.height/2)/view.s+view.cz;view.s=clamp(view.s*f,0.12,6);view.cx=wx-(px-r.width/2)/view.s;view.cz=wz-(py-r.height/2)/view.s;draw();}
  function search(q){const R=$("ui-results");q=q.trim();if(!q){R.hidden=true;return;}const ql=q.toLowerCase();
    const hits=g.B.filter(b=>b.label&&(b.dong===q||(b.al||[]).includes(q)||b.label.toLowerCase().includes(ql)||(b.en||"").toLowerCase().includes(ql))).sort((a,b)=>(a.dong===q?-1:0)-(b.dong===q?-1:0)||a.label.length-b.label.length).slice(0,12);
    R.hidden=false;R.innerHTML=hits.length?hits.map((b,i)=>`<button type="button" data-i="${g.B.indexOf(b)}">${b.dong?`<span class="ui-no">${esc(b.dong)}</span>`:""}<span>${esc(b.label.replace(/^\S+동 /,""))}<br><span class="note">${KNAME[b.k]||""}</span></span></button>`).join(""):`<div class="note" style="padding:8px">‘${esc(q)}’에 맞는 건물이 없어요. 동 번호(예: 83)나 이름 일부로 찾아 보세요.</div>`;
    R.querySelectorAll("button").forEach(bt=>bt.onclick=()=>{R.hidden=true;selectB(g.B[+bt.dataset.i],true);});}
  function selectB(b,center){sel=b;if(center){view.cx=b.c[0];view.cz=b.c[1];view.s=Math.max(view.s,1.1);}
    const P=g.P,d=Math.hypot(b.c[0]-P.x,b.c[1]-P.z),min=Math.max(1,Math.round(d/6.5/60*1.25));// 걷는 속도 6.5m/s(게임 1분=실제 1초)를 분으로
    const lect=(g.LECT_AT&&g.LECT_AT.get&&g.LECT_AT.get(b))||null;const cls=(P.classes||[]).filter(c=>c.b===b&&c.st==="todo");
    const pk=$("ui-pick");pk.hidden=false;
    pk.innerHTML=`<h3>${b.dong?`<span class="ui-no">${esc(b.dong)}</span>`:""}${esc((b.label||"이름 없는 건물").replace(/^\S+동 /,""))}</h3><div class="note">${KNAME[b.k]||""}${b.fl?` · 지상 ${b.fl}층`:""} · 여기서 ${d<1000?Math.round(d)+"m":(d/1000).toFixed(1)+"km"}, 걸어서 약 ${Math.max(1,Math.round(d/80))}분</div>${cls.length?`<div style="margin-top:4px;color:var(--amber)">오늘 여기서 수업: ${cls.map(c=>fmt(c.h*60)+" "+esc(c.name)).join(", ")}</div>`:""}
    <div class="acts"><button type="button" class="pri" id="ui-go">여기로 걷기</button><button type="button" id="ui-close2">지도 닫기</button></div>`;
    $("ui-go").onclick=()=>{goTo(b);};$("ui-close2").onclick=closeMap;draw();}
  function goTo(b){const P=g.P;if(P.riding||P.inside){window.toastUI&&toastUI("셔틀이나 건물 안에서는 바로 걸을 수 없어요");}
    if(P.inside&&g.exitBuilding)g.exitBuilding();
    if(g.walkTo&&b.door!=null&&g.NODES[b.door]){g.walkTo(g.NODES[b.door][0],g.NODES[b.door][1],b);}else if(g.walkTo){g.walkTo(b.c[0],b.c[1],b);}
    closeMap();}
  function openMap(){if(!mapEl)buildMap();if(setOpen)closeSettings();mapOpen=true;mapEl.hidden=false;const P=g.P;view=view||{s:innerWidth<760?0.55:0.8};view.cx=P.x;view.cz=P.z;
    const sq=$("ui-search");sq.value="";$("ui-results").hidden=true;if(sel)selectB(sel,false);draw();clearInterval(redraw);redraw=setInterval(draw,400);if(innerWidth>760)setTimeout(()=>$("ui-search").focus(),30);window.__audio&&__audio.play("open");}
  function closeMap(){if(!mapEl)return;mapOpen=false;mapEl.hidden=true;clearInterval(redraw);$("ui-results").hidden=true;window.__audio&&__audio.play("close");}
  function draw(){if(!mapOpen||!mc)return;const r=mc.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(!W||!H)return;if(mc.width!==W||mc.height!==H){mc.width=W;mc.height=H;}
    const c=mc.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);const w=r.width,h=r.height,s=view.s;const X=x=>(x-view.cx)*s+w/2,Z=z=>(z-view.cz)*s+h/2;
    c.fillStyle="#e3e7da";c.fillRect(0,0,w,h);
    const path=pts=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));};
    const vis=pts=>{let a=1e9,b=-1e9,cc=1e9,d=-1e9;for(const p of pts){const x=X(p[0]),z=Z(p[1]);if(x<a)a=x;if(x>b)b=x;if(z<cc)cc=z;if(z>d)d=z;}return b>-20&&a<w+20&&d>-20&&cc<h+20;};
    if(D){// 녹지·물
      const AC={wood:"#bccca6",forest:"#bccca6",scrub:"#c6d3ad",park:"#c9dbb0",grass:"#cfe0b6",garden:"#cfe0b6",pitch:"#b6d29f",water:"#a9cde0",parking:"#d6d3cc",stadium:"#d8ccb0"};
      for(const a of D.a){const col=AC[a.t];if(!col||!vis(a.p))continue;c.fillStyle=col;path(a.p);c.closePath();c.fill();}
      if(D.campus&&D.campus[0]){c.strokeStyle="#8aa07a";c.setLineDash([6,4]);c.lineWidth=1.5;path(D.campus[0]);c.closePath();c.stroke();c.setLineDash([]);}
      // 길: 바깥선 → 안쪽
      const RW={trunk:12,primary:11,secondary:10,tertiary:9,residential:7,service:5,pedestrian:5,footway:2.6,path:2.2,steps:3,unclassified:6,living_street:6,track:3};
      for(const pass of [0,1])for(const rd of D.r){if(rd.tu)continue;const wd=(RW[rd.t]||3)*s;if(wd<0.6&&pass===0)continue;if(!vis(rd.p))continue;
        c.strokeStyle=pass?(/foot|path|steps|track/.test(rd.t)?"#f6f3ea":"#ffffff"):"#c9c3b5";c.lineWidth=Math.max(pass?0.8:1.6,wd+(pass?0:2));c.lineCap="round";c.lineJoin="round";path(rd.p);c.stroke();}}
    // 건물
    for(const b of g.B){if(!vis(b.p))continue;c.fillStyle=b.collapsed?"#b9a89a":(KCOL[b.k]||KCOL.other);path(b.p);c.closePath();c.fill();c.strokeStyle=b===sel?"#f0b33a":"#8f8676";c.lineWidth=b===sel?3:0.8;c.stroke();}
    // 수업 건물 강조
    const nc=nextClass();if(nc&&nc.b){const t=(performance.now()/600)%1;c.strokeStyle=`rgba(240,179,58,${1-t})`;c.lineWidth=3;c.beginPath();c.arc(X(nc.b.c[0]),Z(nc.b.c[1]),14+t*18,0,7);c.stroke();}
    // 동 번호 배지 (확대에 따라 이름도)
    c.textAlign="center";c.textBaseline="middle";const used=[];
    const free=(x,y,rw,rh)=>{for(const u of used)if(Math.abs(u[0]-x)<(u[2]+rw)/2&&Math.abs(u[1]-y)<(u[3]+rh)/2)return false;used.push([x,y,rw,rh]);return true;};
    const order=[...g.B].filter(b=>b.dong||b.label).sort((a,b)=>(b===sel)-(a===sel)||((b.k!=="other")-(a.k!=="other"))||(b.H||0)-(a.H||0));
    for(const b of order){const x=X(b.c[0]),y=Z(b.c[1]);if(x<-30||x>w+30||y<-20||y>h+20)continue;
      const name=(b.label||"").replace(/^\S+동 /,"").replace(/\s*\(.*\)$/,"");const showName=s>1.1&&name&&name!==b.dong;
      c.font="600 12px 'Do Hyeon','IBM Plex Sans KR',sans-serif";const nw=b.dong?Math.max(22,c.measureText(b.dong).width+10):0;c.font="500 11px 'IBM Plex Sans KR',sans-serif";const tw=showName?c.measureText(name).width:0;
      const totalW=nw+(showName?tw+6:0),hh=20;if(!b.dong&&!showName)continue;if(!free(x,y,totalW,hh)&&b!==sel)continue;
      let x0=x-totalW/2;if(b.dong){c.fillStyle=b===sel?"#f0b33a":"#1b2733";c.strokeStyle="#fff";c.lineWidth=1.5;const rr=9;c.beginPath();c.roundRect?c.roundRect(x0,y-rr,nw,rr*2,rr):c.rect(x0,y-rr,nw,rr*2);c.fill();c.stroke();
        c.fillStyle=b===sel?"#1b2733":"#fff";c.font="600 12px 'Do Hyeon','IBM Plex Sans KR',sans-serif";c.fillText(b.dong,x0+nw/2,y+0.5);x0+=nw+6;}
      if(showName){c.font="500 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#ffffffd8";c.strokeText(name,x0,y);c.fillStyle="#1b2733";c.fillText(name,x0,y);c.textAlign="center";}}
    // 여행 명소: 도장 받은 곳은 채운 원, 아직이면 빈 원
    const T=window.Tour;if(T&&T.LM&&T.POS){for(const L of T.LM){const q=T.POS[L.id];if(!q||!q.c)continue;const got=T.S&&T.S.stamps&&T.S.stamps[L.id];const x=X(q.c[0]),y=Z(q.c[1]);if(x<-20||x>w+20||y<-20||y>h+20)continue;
      c.beginPath();c.arc(x,y,7,0,7);c.fillStyle=got?"#e9776b":"#ffffffcc";c.fill();c.lineWidth=2;c.strokeStyle="#e9776b";c.stroke();c.fillStyle=got?"#fff":"#e9776b";c.font="700 9px 'IBM Plex Sans KR',sans-serif";c.fillText(got?"✓":"★",x,y+0.5);
      if(s>0.9&&L.name){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(L.name,x+10,y-8);c.fillStyle="#a8473d";c.fillText(L.name,x+10,y-8);c.textAlign="center";}}}
    // 함께하기: 다른 플레이어
    if(window.__net&&__net.players){let L=[];try{L=__net.players()||[];}catch(_){}for(const o of L){if(o.online===false||o.x==null)continue;const x=X(o.x),y=Z(o.z);if(x<-20||x>w+20||y<-20||y>h+20)continue;
      c.fillStyle="#6fd69a";c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();c.arc(x,y,5.5,0,7);c.fill();c.stroke();if(s>0.6&&o.name){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(o.name,x+8,y);c.fillStyle="#1d6b44";c.fillText(o.name,x+8,y);c.textAlign="center";}}}
    // 셔틀 정류장과 버스
    for(const st of g.STOPS||[]){const x=X(st.c[0]),y=Z(st.c[1]);c.fillStyle="#f0b33a";c.strokeStyle="#1b2733";c.lineWidth=2;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.stroke();if(s>0.4){c.font="600 11px 'IBM Plex Sans KR',sans-serif";c.textAlign="left";c.lineWidth=3;c.strokeStyle="#fff";c.strokeText(st.name,x+9,y);c.fillStyle="#7a5400";c.fillText(st.name,x+9,y);c.textAlign="center";}}
    for(const bu of g.buses||[]){const x=X(bu.x),y=Z(bu.z);c.fillStyle="#2e8b57";c.strokeStyle="#fff";c.lineWidth=1.5;c.beginPath();c.roundRect?c.roundRect(x-6,y-6,12,12,3):c.rect(x-6,y-6,12,12);c.fill();c.stroke();}
    // 고양이와 퀘스트
    for(const q of g.P.quests||[])if(!q.done){let x,z;if(q.type==="cat"){const ct=(g.CATS||[]).find(k=>k.name===q.target);if(!ct)continue;x=ct.x;z=ct.z;}else if(q.target&&q.target.c){x=q.target.c[0];z=q.target.c[1];}else continue;
      c.fillStyle="#f0b33a";c.strokeStyle="#1b2733";c.lineWidth=1.5;c.beginPath();const px=X(x),py=Z(z);c.moveTo(px,py-12);c.lineTo(px+6,py);c.lineTo(px-6,py);c.closePath();c.fill();c.stroke();}
    // 걷는 길
    const P=g.P;if(P.mt){c.strokeStyle="#e9776b";c.setLineDash([4,4]);c.lineWidth=2.5;c.beginPath();c.moveTo(X(P.x),Z(P.z));c.lineTo(X(P.mt[0]),Z(P.mt[1]));for(const q of P.route||[])c.lineTo(X(q[0]),Z(q[1]));c.stroke();c.setLineDash([]);}
    // 나
    const mx=X(P.x),my=Z(P.z);c.fillStyle="#e9776b33";c.beginPath();c.arc(mx,my,16,0,7);c.fill();c.save();c.translate(mx,my);c.rotate(-(P.yaw||0)+Math.PI);c.fillStyle="#e9776b";c.strokeStyle="#fff";c.lineWidth=2;c.beginPath();c.moveTo(0,-10);c.lineTo(7,7);c.lineTo(0,3);c.lineTo(-7,7);c.closePath();c.fill();c.stroke();c.restore();
    // 축척 막대
    const m100=100*s;c.fillStyle="#1b2733";c.fillRect(w-20-m100,h-16,m100,3);c.font="11px 'IBM Plex Sans KR',sans-serif";c.textAlign="right";c.fillText("100m",w-20,h-24);c.textAlign="center";
  }

  /* ── 설정 ── */
  let setOpen=false,setEl=null;
  function buildSettings(){setEl=document.createElement("div");setEl.id="ui-set";setEl.className="ui-ov";setEl.hidden=true;setEl.setAttribute("role","dialog");setEl.setAttribute("aria-label","설정");
    const A=window.__audio;const sl=(k,l)=>`<label class="ui-sl"><span>${l}</span><input type="range" min="0" max="100" step="1" data-k="${k}" value="${Math.round((A?A.S[k]:0.5)*100)}"><output>${Math.round((A?A.S[k]:0.5)*100)}</output></label>`;
    setEl.innerHTML=`<div class="ui-sheet"><div class="ui-head"><h2>설정</h2><span class="sp"></span><button type="button" class="ui-x" id="ui-setX" aria-label="설정 닫기">✕</button></div><div class="ui-body">
      <section><h3>소리</h3>${sl("master","전체")}${sl("music","음악")}${sl("sfx","효과음")}${sl("amb","환경음")}
        <div class="btns" style="margin-top:6px"><button type="button" id="ui-muteAll"></button><button type="button" id="ui-test">소리 들어 보기</button></div>
        <p class="note">음악과 소리는 모두 브라우저에서 즉석으로 합성합니다. 시간대(아침·낮·저녁·밤)와 부수기 모드에 따라 음악이 바뀌고, 건물에 들어가면 바깥 소리가 먹먹해집니다.</p></section>
      <section><h3>조작</h3><dl class="ui-keys"><dt><kbd>WASD</kbd> <kbd>←↑↓→</kbd></dt><dd>걷기 (<kbd>Shift</kbd> 달리기)</dd><dt><kbd>E</kbd> <kbd>Space</kbd></dt><dd>말 걸기, 들어가기, 셔틀 타고 내리기</dd><dt><kbd>[</kbd> <kbd>]</kbd></dt><dd>게임 속도 느리게·빠르게 (휴대폰은 상태판의 ◀ ▶)</dd><dt><kbd>0</kbd></dt><dd>정지·재생 (휴대폰은 상태판의 정지 버튼)</dd><dt><kbd>P</kbd></dt><dd>사진 모드 (Enter·C로 찍기)</dd><dt><kbd>J</kbd></dt><dd>여행 수첩</dd><dt><kbd>H</kbd></dt><dd>화면 UI 전부 숨기기·다시 보이기 (상태판 오른쪽 위 눈 버튼)</dd><dt><kbd>Tab</kbd> <kbd>I</kbd> <kbd>K</kbd> <kbd>Q</kbd></dt><dd>게임 메뉴, 가방, 스킬, 퀘스트</dd><dt><kbd>Esc</kbd></dt><dd>열린 창 닫기 · 일시정지</dd><dt><kbd>M</kbd></dt><dd>캠퍼스 지도 · 건물 찾아 걷기</dd><dt><kbd>T</kbd></dt><dd>내 시간표</dd><dt><kbd>Esc</kbd></dt><dd>창 닫기</dd><dt>드래그 · 휠</dt><dd>시점 돌리기 · 확대</dd><dt>휴대폰</dt><dd>왼쪽 아래 조이스틱으로 걷고, 건물이나 사람을 눌러 이동·대화. 두 손가락으로 확대</dd></dl></section>
      <section><h3>화면</h3><div class="btns"><button type="button" id="ui-fs">전체 화면</button></div></section>
      <section><h3>출처</h3><div id="ui-cred" class="note"></div></section></div></div>`;
    document.body.appendChild(setEl);setEl.addEventListener("click",e=>{if(e.target===setEl)closeSettings();});$("ui-setX").onclick=closeSettings;
    setEl.querySelectorAll("input[type=range]").forEach(inp=>{inp.addEventListener("input",()=>{const A=window.__audio;inp.nextElementSibling.textContent=inp.value;if(A){A.unlock();A.set(inp.dataset.k,inp.value/100);}});inp.addEventListener("keydown",e=>e.stopPropagation());});
    const mb=$("ui-muteAll");const sync=()=>{const A=window.__audio;mb.textContent=A&&A.S.mute?"소리 켜기":"모두 끄기";mb.classList.toggle("on",!!(A&&A.S.mute));syncMute();};sync();
    mb.onclick=()=>{const A=window.__audio;if(!A)return;A.unlock();A.set("mute",!A.S.mute);sync();};
    $("ui-test").onclick=()=>{const A=window.__audio;if(!A)return;A.unlock();setTimeout(()=>A.play("badge"),60);};
    $("ui-fs").onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();}catch(e){}};
    const cr=$("credits");if(cr){$("ui-cred").innerHTML=cr.innerHTML;}}
  function openSettings(){if(!setEl)buildSettings();if(mapOpen)closeMap();const cr=$("credits");if(cr&&cr.innerHTML)$("ui-cred").innerHTML=cr.innerHTML;setOpen=true;setEl.hidden=false;window.__audio&&__audio.play("open");}
  function closeSettings(){if(!setEl)return;setOpen=false;setEl.hidden=true;window.__audio&&__audio.play("close");}
  // 수첩 맨 아래의 긴 출처는 설정으로 옮기고 링크만 남긴다
  const cr=$("credits");if(cr){const mv=()=>{if(!cr.dataset.ui&&cr.innerHTML){cr.dataset.ui=1;cr.hidden=true;const a=document.createElement("button");a.type="button";a.textContent="지도·사진·강좌 자료 출처";a.style.cssText="align-self:flex-start;font-size:11px;color:var(--muted)";a.onclick=openSettings;cr.after(a);}};mv();setTimeout(mv,500);}

  window.__ui={openMap,closeMap,openSettings,closeSettings,selectB,get mapOpen(){return mapOpen}};
}
})();

/* 화면 정리: 창이 화면을 너무 가리지 않게. H로 전체 숨김, 상태판 접기, 수첩 칸 접기, Esc로 알림 닫기.
   상태는 gwanak.uilayout.v1 에 저장. 다른 스레드가 #hud·#side에 넣는 요소도 그대로 따른다. */
(()=>{const $=id=>document.getElementById(id);const KEY="gwanak.uilayout.v1";
let st={};try{st=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(_){}};
const SFOLD_DEFAULT=["캠퍼스 상황","소문 레이더","관악당 피드","도감"];
if(!st.sf)st.sf={};
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEOFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
let eyeFloat,foldBtn,eyeBtn;
function setClean(on){document.body.classList.toggle("ui-clean",!!on);st.clean=!!on;save();
  if(eyeFloat)eyeFloat.hidden=!on;const A=window.__audio;A&&A.play&&A.play(on?"close":"open");}
function setFold(on){const h=$("hud");if(!h)return;h.classList.toggle("ui-folded",!!on);st.fold=!!on;save();
  if(foldBtn){foldBtn.innerHTML=on?"▾":"▴";foldBtn.title=foldBtn.ariaLabel=on?"상태판 펼치기":"상태판 접기";foldBtn.setAttribute("aria-expanded",String(!on));}}
function secKey(sec){const h=sec.querySelector(":scope>h2");if(!h)return null;let t="";for(const n of h.childNodes)if(n.nodeType===3)t+=n.textContent;return t.trim()||null;}
function tagSections(){const side=$("side");if(!side)return;
  for(const sec of side.querySelectorAll(":scope>section")){const k=secKey(sec);if(!k)continue;
    if(!sec.dataset.uik){sec.dataset.uik=k;const h=sec.querySelector(":scope>h2");h.tabIndex=0;h.setAttribute("role","button");}
    const f=k in st.sf?st.sf[k]:SFOLD_DEFAULT.includes(k);sec.classList.toggle("ui-sfold",f);
    const h=sec.querySelector(":scope>h2");h.setAttribute("aria-expanded",String(!f));}}
function init(){const h=$("hud"),side=$("side");if(!h)return setTimeout(init,300);
  const box=document.createElement("div");box.className="ui-fold ui-keep";
  foldBtn=document.createElement("button");foldBtn.type="button";foldBtn.onclick=()=>setFold(!h.classList.contains("ui-folded"));
  eyeBtn=document.createElement("button");eyeBtn.type="button";eyeBtn.innerHTML=EYEOFF;eyeBtn.title=eyeBtn.ariaLabel="화면 UI 숨기기 (H)";eyeBtn.onclick=()=>setClean(true);
  box.append(foldBtn,eyeBtn);h.prepend(box);
  eyeFloat=document.createElement("button");eyeFloat.type="button";eyeFloat.id="ui-eye";eyeFloat.innerHTML=EYE+"<span>UI 보이기 <kbd>H</kbd></span>";eyeFloat.title="화면 UI 다시 보이기 (H)";eyeFloat.hidden=true;eyeFloat.onclick=()=>setClean(false);document.body.appendChild(eyeFloat);
  setFold(st.fold===undefined?true:st.fold);if(st.clean)setClean(true);
  if(side){/* 칸 제목을 누르면 접고 편다 */
    if(st.side===false&&innerWidth>=760)side.hidden=true;
    const tog=e=>{const h2=e.target.closest("#side>section>h2");if(!h2||e.target.closest("button,a,input,select"))return;const sec=h2.parentNode;const k=sec.dataset.uik||secKey(sec);if(!k)return;
      st.sf[k]=!sec.classList.contains("ui-sfold");save();tagSections();e.preventDefault();};
    side.addEventListener("click",tog);side.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")tog(e);});
    tagSections();new MutationObserver(tagSections).observe(side,{childList:true});
    new MutationObserver(()=>{if(innerWidth>=760){st.side=!side.hidden;save();}}).observe(side,{attributes:true,attributeFilter:["hidden"]});}
  addEventListener("keydown",e=>{const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
    if((e.key==="h"||e.key==="H")&&!e.ctrlKey&&!e.metaKey&&!e.altKey){setClean(!document.body.classList.contains("ui-clean"));}
    else if(e.key==="Escape"){const s=$("tour-stamp");if(s&&!s.hidden)s.hidden=true;}});}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",init);else init();
window.__uiLayout={setClean,setFold,get state(){return st}};
})();
