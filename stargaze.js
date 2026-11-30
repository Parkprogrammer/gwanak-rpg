/* 관악 천문대 별자리 관측소 (stargaze.js) — window.Stargaze
   46동 천문대 앞 3D 황동 망원경과 밤하늘 미니게임 2종, 별자리 관측 도감을 제공하는 쉬는 틈 모듈.
   - 3D 황동 망원경 + 등불: 46동 천문대 앞 언덕에 배치. 가까이에서 E로 관측소 열기.
   - 미니게임 1: 별자리 잇기 관측 (8개 별자리: 오리온, 카시오페이아, 북두칠성, 백조, 거문고, 사자, 전갈, 관악 샤자리)
   - 미니게임 2: 유성우 소원 캐치 (20초 밤하늘 아케이드, 황금 별똥별 +30, 청색 유성 +15, 인공위성 주의)
   - 별자리 관측 도감: 발견한 별자리 0/8 기록, 최고 유성 점수 랭킹, 칭호 2종.
   저장: localStorage gwanak-stargaze-v1 + RPGSave.register("stargaze"). ?stargaze=0 끄기.
   API: window.Stargaze = { ready, off, S, scope, CONSTS, openHub, startConstellation, startMeteor, openCodex } */
(function(){
"use strict";
if(window.Stargaze)return;
const API=window.Stargaze={ready:false,scope:null};
if(typeof document==="undefined"||/[?&]stargaze=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("stargaze.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("stargaze",()=>({v:1,found:{},constDay:-1,meteorDay:-1,meteorBest:0,meteorPlays:0,totalObs:0}));
const S=()=>ST.S;API.S=S;
K.cap("stargaze",{label:L("관악 천문대 관측","Gwanak Observatory"),xp:100,money:8000,rep:4,free:3});

const CONSTS=[
 {id:"orion",
  n:L("오리온자리","Orion"),
  s:L("겨울 밤하늘","Winter Sky"),
  d:L("나란히 빛나는 허리띠 세 별이 인상적인 겨울의 사냥꾼. 46동 언덕에서 제일 먼저 눈에 띈다.","The winter hunter famed for its three aligned belt stars, gleaming brightly above Bldg 46."),
  pts:[[0.26,0.22],[0.70,0.25],[0.42,0.50],[0.50,0.52],[0.58,0.54],[0.30,0.82],[0.72,0.79]],
  edges:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1],[5,6]]},
 {id:"cassio",
  n:L("카시오페이아자리","Cassiopeia"),
  s:L("사계절 북쪽 하늘","Northern Sky"),
  d:L("선명한 W 모양으로 관악산 북쪽 하늘에서 길잡이 역할을 해 주는 별자리.","The crisp W-shaped constellation guiding stargazers across the northern ridge of Gwanaksan."),
  pts:[[0.16,0.34],[0.33,0.64],[0.50,0.44],[0.68,0.70],[0.84,0.36]],
  edges:[[0,1],[1,2],[2,3],[3,4]]},
 {id:"dipper",
  n:L("북두칠성","Big Dipper"),
  s:L("봄 밤하늘","Spring Sky"),
  d:L("국자 모양 일곱 별. 끝 두 별을 이으면 북극성을 찾을 수 있어 천문 입문자들이 가장 먼저 익힌다.","Seven iconic ladle stars whose rim points straight to Polaris, loved by every astronomy beginner."),
  pts:[[0.14,0.38],[0.30,0.35],[0.44,0.44],[0.56,0.55],[0.59,0.75],[0.82,0.74],[0.80,0.52]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]},
 {id:"cygnus",
  n:L("백조자리","Cygnus"),
  s:L("여름 은하수","Summer Milky Way"),
  d:L("여름 은하수 한가운데로 날개를 활짝 펼치고 날아가는 백조. 데네브가 꼬리에서 밝게 빛난다.","A swan soaring along the summer Milky Way with radiant Deneb shining at its tail."),
  pts:[[0.50,0.16],[0.50,0.48],[0.20,0.46],[0.80,0.50],[0.50,0.84]],
  edges:[[0,1],[1,4],[2,1],[1,3]]},
 {id:"lyra",
  n:L("거문고자리","Lyra"),
  s:L("여름 밤하늘","Summer Sky"),
  d:L("푸른 일등성 직녀성(베가) 아래 작은 평행사변형이 매달린 우아한 악기 별자리.","An elegant harp constellation anchored by brilliant blue Vega above a tiny parallelogram."),
  pts:[[0.40,0.20],[0.46,0.44],[0.64,0.48],[0.58,0.76],[0.38,0.72]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,1]]},
 {id:"leo",
  n:L("사자자리","Leo"),
  s:L("봄 밤하늘","Spring Sky"),
  d:L("물음표 모양 갈기와 당당한 꼬리를 가진 봄철 대표 별자리. 레굴루스가 가슴에서 반짝인다.","Spring's proud lion with its famous sickle mane and bright star Regulus at its heart."),
  pts:[[0.26,0.28],[0.38,0.22],[0.34,0.40],[0.24,0.56],[0.62,0.56],[0.82,0.44]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,2]]},
 {id:"scorpius",
  n:L("전갈자리","Scorpius"),
  s:L("여름 남쪽 하늘","Summer South Sky"),
  d:L("붉은 초거성 안타레스와 S자로 휘어진 꼬리가 관악산 남쪽 능선 위로 장엄하게 떠오른다.","Red supergiant Antares and its curving tail rising majestically over the southern Gwanak ridge."),
  pts:[[0.24,0.24],[0.34,0.36],[0.44,0.48],[0.52,0.62],[0.64,0.76],[0.78,0.72],[0.76,0.56]],
  edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]},
 {id:"sha",
  n:L("관악 샤자리 (숨은 별자리)","Gwanak Sha (Secret Constellation)"),
  s:L("관악산 특별 관측","Gwanak Special"),
  d:L("46동 천문대 동아리 전설로만 전해지는 여덟 번째 별자리! 별빛을 이으면 정문 '샤' 모양이 떠오른다.","The legendary eighth constellation whispered of at Bldg 46, tracing the iconic Main Gate silhouette in starlight!"),
  pts:[[0.22,0.78],[0.38,0.24],[0.56,0.78],[0.62,0.24],[0.62,0.78],[0.62,0.50],[0.82,0.50]],
  edges:[[0,1],[1,2],[3,4],[5,6]]}
];
API.CONSTS=CONSTS;

function giveTitle(t){
  try{const St=window.RPGX&&RPGX._story;if(St&&St.S&&Array.isArray(St.S.titles)){if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}return;}}catch(_){}
  K.toast("🏅 "+t);
}

function css(){
  if($("sg-css"))return;
  const s=document.createElement("style");s.id="sg-css";
  s.textContent=`
.sg-art{margin:0 0 8px}.sg-art img{width:100%;border-radius:8px;display:block;box-shadow:0 3px 12px rgba(0,0,0,.35)}
.sg-cv{display:block;margin:6px auto;border-radius:10px;border:1px solid #354b6e;background:#070e1d;max-width:100%;touch-action:none;cursor:crosshair}
.sg-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:6px 0}
@media (max-width:480px){.sg-grid{grid-template-columns:1fr}}
.sg-it{padding:8px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(16,28,50,.55);color:inherit;text-align:left;cursor:pointer}
.sg-it.done{border-color:#f2c96b88;background:rgba(48,40,18,.38)}
.sg-it b{display:block;font-size:13px}.sg-it small{display:block;opacity:.78;font-size:11.5px;margin-top:2px}`;
  document.head.appendChild(s);
}

/* ───────── 3D 황동 망원경 & 관측 등불 (46동 천문대 앞) ───────── */
function buildScope(G){
  const TH=window.THREE;if(!TH||!G||!G.scene)return null;
  const b46=G.BYDONG&&G.BYDONG.get("46");
  const bx=b46?b46.c[0]+14:309,bz=b46?b46.c[1]+10:554;
  const sp=T(()=>G.freeSpot(bx,bz,b46?b46.c[0]:295,b46?b46.c[1]:544),[bx,bz]);
  const x=sp[0],z=sp[1],y=T(()=>G.hAt(x,z),120);

  const grp=new TH.Group();grp.name="stargaze-telescope";
  const wood=new TH.MeshLambertMaterial({color:0x5b3c22});
  const brass=new TH.MeshLambertMaterial({color:0xd4a64a});
  const dark=new TH.MeshLambertMaterial({color:0x1b2434});
  const glow=new TH.MeshBasicMaterial({color:0xffd275});

  for(let i=0;i<3;i++){
    const ang=i*Math.PI*2/3;
    const leg=new TH.Mesh(new TH.BoxGeometry(0.08,1.35,0.08),wood);
    leg.position.set(Math.cos(ang)*0.34,0.62,Math.sin(ang)*0.34);
    leg.rotation.z=Math.cos(ang)*0.24;leg.rotation.x=-Math.sin(ang)*0.24;
    grp.add(leg);
  }
  const head=new TH.Group();head.position.set(0,1.28,0);
  const tube=new TH.Mesh(new TH.BoxGeometry(0.22,0.22,1.55),brass);tube.rotation.x=-0.52;
  const lens=new TH.Mesh(new TH.BoxGeometry(0.25,0.25,0.12),dark);lens.position.set(0,0.40,-0.66);lens.rotation.x=-0.52;
  head.add(tube,lens);
  const lantern=new TH.Mesh(new TH.BoxGeometry(0.20,0.28,0.20),glow);lantern.position.set(0.68,0.16,0.25);
  grp.add(head,lantern);
  grp.position.set(x,y,z);
  G.scene.add(grp);

  let lab=null;
  try{lab=G.makeLabel(tr(L("🔭 관악 천문대 망원경","🔭 Gwanak Observatory Scope")),tr(L("별자리 관측 & 유성우","Constellations & Meteors")));lab.scale.multiplyScalar(0.45);lab.position.set(x,y+2.2,z);G.scene.add(lab);}catch(_){}
  const obj={grp,head,lab,x,y,z};
  API.scope=obj;
  return obj;
}

/* ───────── 허브 카드 ───────── */
function openHub(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();
  const foundN=Object.keys(st.found||{}).length;
  const featIdx=Math.abs(K.day())%CONSTS.length;
  const feat=CONSTS[featIdx];
  const isNight=K.hour()>=18||K.hour()<6;
  const skyNote=isNight?L("지금 관악산 밤하늘이 아주 맑다! 별빛이 손에 잡힐 듯하다.","The night sky over Gwanaksan is crystal clear! Every star shines vividly."):L("낮에는 천문대 플라네타리움 모드로 별자리를 연습할 수 있어요.","In daytime, try the observatory planetarium dome mode to practice constellations.");
  const html=`<figure class="sg-art"><img src="art/gwanak-stargaze.jpg" alt="" loading="lazy"></figure>
    <p>${E(skyNote)}</p>
    <p class="note">⭐ ${E(L("오늘의 추천 별자리: {s} (관측 시 추가 보너스!)","Today's Featured Constellation: {s} (extra bonus!)",feat.n))}<br>${E(L("발견한 별자리 {#}/8 / 유성우 최고 {#}점 / 총 관측 {#}회","Constellations {#}/8 / Meteor Best {#} pts / Total Sessions {#}",foundN,st.meteorBest,st.totalObs))}</p>`;
  G.cardOpen("🔭 "+L("관악 천문대 별자리 관측소","Gwanak Observatory Stargazing"),L("46동 천문대 언덕","Bldg 46 Observatory Hill"),html);
  const nextIdx=Math.max(0,CONSTS.findIndex(c=>!st.found[c.id]));
  G.act(L("✨ 별자리 잇기 관측","✨ Trace a Constellation"),()=>startConstellation(nextIdx,backBld),true);
  G.act(L("⭐ 오늘의 별자리: {s}","⭐ Today's Star: {s}",feat.n),()=>startConstellation(featIdx,backBld));
  G.act(L("☄️ 유성우 소원 캐치 (20초)","☄️ Meteor Shower Wish Catch (20s)"),()=>startMeteor(backBld));
  G.act(L("📖 별자리 관측 도감 ({#}/8)","📖 Star Atlas ({#}/8)",foundN),()=>openCodex(backBld));
  if(!backBld&&API.scope&&!K.near(API.scope.x,API.scope.z,12)){
    G.act(L("🧭 46동 천문대로 걸어가기","🧭 Walk to Bldg 46 Observatory"),()=>{G.closeCard();try{G.walkTo(API.scope.x,API.scope.z,null);}catch(_){}K.toast(L("46동 천문대 망원경으로 향합니다","Heading to Bldg 46 Observatory telescope"));});
  }
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openHub=openHub;

/* ───────── 미니게임 1: 별자리 잇기 관측 ───────── */
let sgKeyOff=null,sgIv=null;
function stopSG(){if(sgIv){clearInterval(sgIv);sgIv=null;}if(sgKeyOff){sgKeyOff();sgKeyOff=null;}}

function startConstellation(idx,backBld){
  const G=K.G();if(!G)return;css();stopSG();
  const cIdx=((idx|0)%CONSTS.length+CONSTS.length)%CONSTS.length;
  const con=CONSTS[cIdx];
  const isFeat=(Math.abs(K.day())%CONSTS.length)===cIdx;
  const bgStars=Array.from({length:48},(_,i)=>({x:((i*73+19)%100)/100,y:((i*41+7)%88)/100,r:0.6+((i*17)%12)/10,p:i*0.5}));
  let step=0,misses=0,t=0,done=false,sparks=[];

  const html=`<p class="note">${E(L("반짝이는 황금 테두리 별을 순서대로(1→{#}) 눌러 별자리를 이어 보세요! (클릭/터치 또는 스페이스 키)","Tap the glowing golden target stars in order (1->{#}) to trace the constellation! (Tap or Space key)",con.pts.length))}</p>
    <canvas id="sgCv" class="sg-cv" width="340" height="220"></canvas>
    <p class="note" id="sgMsg">${E(L("목표: {s} ({s}) — {#}/{#}별 연결","Target: {s} ({s}) — {#}/{#} stars linked",con.n,con.s,0,con.pts.length))}</p>`;
  G.cardOpen("✨ "+con.n,con.s,html);

  const draw=()=>{
    const cv=$("sgCv");if(!cv){stopSG();return;}
    const ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#050a18");g.addColorStop(1,"#13223e");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // 산 능선 실루엣
    ctx.fillStyle="#0a1220";ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,H-20);ctx.lineTo(75,H-36);ctx.lineTo(150,H-22);ctx.lineTo(245,H-42);ctx.lineTo(W,H-18);ctx.lineTo(W,H);ctx.closePath();ctx.fill();
    // 배경 별
    for(const bs of bgStars){
      const al=0.35+0.45*Math.sin(t*0.14+bs.p);
      ctx.fillStyle=`rgba(210,230,255,${al.toFixed(2)})`;
      ctx.beginPath();ctx.arc(bs.x*W,bs.y*H,bs.r,0,Math.PI*2);ctx.fill();
    }
    // 이어진 선
    ctx.strokeStyle=done?"#ffd86b":"rgba(130,208,255,0.85)";ctx.lineWidth=done?2.6:2;
    for(const [a,b] of con.edges){
      if(done||(a<step&&b<step)){
        ctx.beginPath();ctx.moveTo(con.pts[a][0]*W,con.pts[a][1]*H);ctx.lineTo(con.pts[b][0]*W,con.pts[b][1]*H);ctx.stroke();
      }
    }
    // 별자리 별
    con.pts.forEach(([nx,ny],i)=>{
      const sx=nx*W,sy=ny*H,lit=i<step,cur=!done&&i===step;
      if(cur){
        const r=12+Math.sin(t*0.3)*3;
        ctx.strokeStyle="#ffd26a";ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(sx,sy,r,0,Math.PI*2);ctx.stroke();
      }
      ctx.fillStyle=lit?"#ffe58f":cur?"#fff":"#99b6d8";
      ctx.beginPath();ctx.arc(sx,sy,lit?5.2:cur?6:3.6,0,Math.PI*2);ctx.fill();
      if(!done){
        ctx.fillStyle="#d7e8ff";ctx.font="bold 10px sans-serif";ctx.textAlign="center";
        ctx.fillText(String(i+1),sx,sy-10);
      }
    });
    // 별빛 파티클 스파크
    for(const sp of sparks){
      ctx.fillStyle=`rgba(255,229,143,${(sp.ttl/10).toFixed(2)})`;
      ctx.beginPath();ctx.arc(sp.x,sp.y,2.2,0,Math.PI*2);ctx.fill();
    }
    if(done){
      ctx.fillStyle="#ffe58f";ctx.font="bold 13px sans-serif";ctx.textAlign="center";
      ctx.fillText("✨ "+tr(con.n),W/2,22);
    }
  };

  const linkNext=()=>{
    if(done)return;
    const cv0=$("sgCv");
    if(cv0&&con.pts[step]){
      const sx=con.pts[step][0]*cv0.width,sy=con.pts[step][1]*cv0.height;
      for(let k=0;k<8;k++){const a=k*Math.PI/4;sparks.push({x:sx,y:sy,vx:Math.cos(a)*2.8,vy:Math.sin(a)*2.8,ttl:10});}
    }
    step++;K.snd("click");
    const m=$("sgMsg");
    if(step>=con.pts.length){
      done=true;stopSG();
      const st=S();const isNew=!st.found[con.id];
      st.found[con.id]=1;st.totalObs++;
      const firstToday=st.constDay!==K.day();let bonus="";
      if(isNew||firstToday||isFeat){
        st.constDay=K.day();
        const r=K.grant("stargaze","const_"+con.id+(isFeat?"_f":""),{xp:(isNew?38:20)+(isFeat?15:0),rep:isNew?2:1,why:L("별자리 관측","Constellation Stargazing")});
        bonus=K.gotTxt(r);
      }
      ST.save();K.snd("levelup");
      const foundN=Object.keys(st.found).length;
      if(foundN>=CONSTS.length)giveTitle(L("관악 밤하늘 관측가","Gwanak Night-Sky Astronomer"));
      draw();
      if(m)m.textContent=L("✨ {s} 완성! ({#}/8 발견) {s}","✨ {s} completed! ({#}/8 found) {s}",con.n,foundN,bonus||"");
      G.cardOpen("✨ "+con.n+" "+L("관측 성공!","Observed!"),L("발견 도감 {#}/8","Star Atlas {#}/8",foundN),
        `<figure class="sg-art"><img src="art/gwanak-stargaze.jpg" alt="" loading="lazy"></figure>
        <p>${E(con.d)}</p>
        <p class="note">${E(L("실수 {#}회","Misses: {#}",misses))}${bonus?" ("+E(bonus)+")":""}</p>`);
      G.act(L("🔭 다음 별자리 관측","🔭 Observe Next Constellation"),()=>startConstellation(cIdx+1,backBld),true);
      G.act(L("📖 별자리 도감","📖 Star Atlas"),()=>openCodex(backBld));
      G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
      return;
    }
    if(m)m.textContent=L("목표: {s} ({s}) — {#}/{#}별 연결","Target: {s} ({s}) — {#}/{#} stars linked",con.n,con.s,step,con.pts.length);
    draw();
  };

  const cv=$("sgCv");
  if(cv){
    cv.onclick=ev=>{
      if(done)return;
      const rc=cv.getBoundingClientRect();
      const px=(ev.clientX-rc.left)*(cv.width/Math.max(1,rc.width));
      const py=(ev.clientY-rc.top)*(cv.height/Math.max(1,rc.height));
      const [nx,ny]=con.pts[step];
      if(Math.hypot(px-nx*cv.width,py-ny*cv.height)<=28){linkNext();}
      else{misses++;K.snd("error");}
    };
  }
  G.act(L("⭐ 다음 별 맞추기 (스페이스)","⭐ Lock Next Star (Space)"),linkNext,true);
  G.act(L("🔭 다른 별자리 고르기","🔭 Pick Another"),()=>openCodex(backBld));
  G.act(L("닫기","Close"),()=>{stopSG();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  sgKeyOff=K.keys(e=>{if(e.key===" "||e.key==="Enter"){linkNext();return true;}});
  draw();
  sgIv=setInterval(()=>{if(document.hidden)return;if(!$("sgCv")||done){stopSG();return;}t++;sparks=sparks.filter(s=>{s.x+=s.vx;s.y+=s.vy;s.ttl--;return s.ttl>0;});draw();},90);
}
API.startConstellation=startConstellation;

/* ───────── 미니게임 2: 유성우 소원 캐치 ───────── */
function startMeteor(backBld){
  const G=K.G();if(!G)return;css();stopSG();
  const DUR=250; // 250 * 80ms = 20초
  let tick=0,score=0,wishes=0,combo=0,over=false,meteors=[],bursts=[];

  const html=`<p class="note">${E(L("20초 동안 떨어지는 별똥별을 클릭하거나 '🌠 소원 빌기'(스페이스)를 누르자! 황금 유성 +30, 청색 유성 +15, 인공위성(🛰️)은 패스!","Tap streaking meteors for 20s or press '🌠 Make a Wish' (Space)! Golden +30, Blue +15, skip satellites (🛰️)!"))}</p>
    <canvas id="sgMetCv" class="sg-cv" width="340" height="200"></canvas>
    <p class="note" id="sgMetMsg">${E(L("밤하늘을 지켜보는 중... 유성이 곧 떨어진다!","Watching the night sky... meteors incoming!"))}</p>`;
  G.cardOpen("☄️ "+L("관악산 유성우 소원 캐치","Gwanak Meteor Shower Catch"),L("20초 밤하늘 관측","20s Night Sky Watch"),html);

  const draw=()=>{
    const cv=$("sgMetCv");if(!cv)return;
    const ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#050916");g.addColorStop(1,"#182a46");
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // 중앙 소원 프레임
    ctx.strokeStyle="rgba(255,216,107,0.22)";ctx.setLineDash([5,5]);ctx.strokeRect(55,28,W-110,H-64);ctx.setLineDash([]);
    // 상단 상태바
    const left=Math.max(0,Math.ceil((DUR-tick)*0.08));
    ctx.fillStyle="rgba(0,0,0,0.45)";ctx.fillRect(0,0,W,22);
    ctx.fillStyle="#ffe58f";ctx.font="bold 11.5px sans-serif";ctx.textAlign="left";
    ctx.fillText(tr(L("점수 {#}  소원 {#}","Score {#}  Wishes {#}",score,wishes)),8,15);
    ctx.textAlign="right";ctx.fillStyle="#fff";
    ctx.fillText(left+"s",W-8,15);
    // 유성들
    for(const m of meteors){
      if(m.k==="sat"){
        ctx.font="18px sans-serif";ctx.textAlign="center";ctx.fillText("🛰️",m.x,m.y);
      }else{
        ctx.strokeStyle=m.k==="gold"?"#ffd55a":"#74d6ff";ctx.lineWidth=m.k==="gold"?3.2:2.2;
        ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.vx*5,m.y-m.vy*5);ctx.stroke();
        ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(m.x,m.y,m.k==="gold"?4.2:3,0,Math.PI*2);ctx.fill();
      }
    }
    // 캐치 스파크 버스트
    for(const b of bursts){
      ctx.fillStyle=b.col;ctx.globalAlpha=Math.max(0,b.ttl/10);
      ctx.beginPath();ctx.arc(b.x,b.y,2.4,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  };

  const catchAt=(px,py)=>{
    if(over)return;
    let best=-1,bd=999;
    meteors.forEach((m,i)=>{
      const d=px==null?(m.x>40&&m.x<300&&m.k!=="sat"?Math.abs(m.x-170):999):Math.hypot(px-m.x,py-m.y);
      if(d<bd){bd=d;best=i;}
    });
    const lim=px==null?140:38;
    const msg=$("sgMetMsg");
    if(best>=0&&bd<=lim){
      const m=meteors.splice(best,1)[0];
      if(m.k==="sat"){
        combo=0;score=Math.max(0,score-10);K.snd("error");
        if(msg)msg.textContent=L("🛰️ 어이쿠, 저건 인공위성이었다! (-10)","🛰️ Oops, that was a satellite! (-10)");
      }else{
        combo++;wishes++;
        const pts=(m.k==="gold"?30:15)+Math.min(15,(combo-1)*3);score+=pts;
        for(let k=0;k<10;k++){const a=k*Math.PI/5;bursts.push({x:m.x,y:m.y,vx:Math.cos(a)*3.4,vy:Math.sin(a)*3.4,col:m.k==="gold"?"#ffd55a":"#74d6ff",ttl:10});}
        K.snd(m.k==="gold"?"good":"coin");
        if(msg)msg.textContent=m.k==="gold"?L("🌠 황금 별똥별에 소원 성공! (+{#}, {#}연속)","🌠 Golden meteor wish! (+{#}, {#} streak)",pts,combo):L("☄️ 푸른 유성 캐치! (+{#})","☄️ Caught a blue meteor! (+{#})",pts);
      }
      draw();
    }else{
      K.snd("click");
      if(msg)msg.textContent=L("유성이 지나갈 때 딱 맞춰 눌러 보세요!","Tap right when a meteor streaks across!");
    }
  };

  const cv=$("sgMetCv");
  if(cv){
    cv.onclick=ev=>{
      const rc=cv.getBoundingClientRect();
      catchAt((ev.clientX-rc.left)*(cv.width/Math.max(1,rc.width)),(ev.clientY-rc.top)*(cv.height/Math.max(1,rc.height)));
    };
  }
  G.act(L("🌠 소원 빌기! (스페이스)","🌠 Make a Wish! (Space)"),()=>catchAt(null,null),true);
  G.act(L("🔭 관측소로","🔭 Observatory Hub"),()=>{stopSG();openHub(backBld);});
  G.act(L("닫기","Close"),()=>{stopSG();backBld?G.renderBuildingCard(backBld):G.closeCard();});
  sgKeyOff=K.keys(e=>{if(e.key===" "||e.key==="Enter"){catchAt(null,null);return true;}});

  const finish=()=>{
    stopSG();over=true;
    const st=S();st.meteorPlays++;st.totalObs++;if(score>st.meteorBest)st.meteorBest=score;
    const firstToday=st.meteorDay!==K.day();let bonus="";
    if(firstToday){
      st.meteorDay=K.day();
      const r=K.grant("stargaze","meteor",{xp:20+Math.min(35,Math.round(score/5)),money:score>=120?3000:1000,rep:score>=120?2:1,why:L("유성우 관측","Meteor Shower Watch")});
      bonus=K.gotTxt(r);
    }
    ST.save();K.score("stargaze_meteor",score,{better:"high",unit:L("점","pts")});
    if(score>=150)giveTitle(L("별똥별 소원 수집가","Shooting Star Wish Collector"));
    K.snd(score>=120?"levelup":"good");
    G.cardOpen("🌠 "+L("유성우 관측 완료!","Meteor Watch Complete!"),L("최고 기록 {#}점","Best {#} pts",st.meteorBest),
      `<figure class="sg-art"><img src="art/gwanak-stargaze.jpg" alt="" loading="lazy"></figure>
      <p>${E(L("관악산 밤하늘을 수놓은 유성 {#}개에 소원을 담았습니다! (최종 {#}점)","Made wishes on {#} shooting stars over Gwanaksan! (Score: {#} pts)",wishes,score))}</p>
      <p class="note">${bonus?E(bonus):E(L("별빛 아래서 마음이 한결 맑아졌다.","The starlight leaves your mind crisp and calm."))}</p>`);
    G.act(L("🔁 한 번 더 관측","🔁 Watch Again"),()=>startMeteor(backBld),true);
    G.act(L("🔭 관측소 허브","🔭 Observatory Hub"),()=>openHub(backBld));
    G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
  };

  draw();
  sgIv=setInterval(()=>{
    if(document.hidden)return;
    if(!$("sgMetCv")||over){stopSG();return;}
    tick++;
    bursts=bursts.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.ttl--;return b.ttl>0;});
    if(tick%13===4&&tick<DUR-10){
      const r=Math.random();
      const k=r<0.28?"gold":r<0.82?"blue":"sat";
      meteors.push({x:k==="sat"?-10:350,y:28+Math.random()*95,vx:k==="sat"?4.4:-(6.2+Math.random()*3.2),vy:k==="sat"?0.4:(1.6+Math.random()*1.4),k});
    }
    meteors=meteors.filter(m=>{m.x+=m.vx;m.y+=m.vy;return m.x>-40&&m.x<380&&m.y<210;});
    draw();
    if(tick>=DUR)finish();
  },80);
}
API.startMeteor=startMeteor;

/* ───────── 별자리 도감 ───────── */
function openCodex(backBld){
  const G=K.G();if(!G)return;css();
  const st=S();
  const foundN=Object.keys(st.found||{}).length;
  const items=CONSTS.map((c,i)=>{
    const f=!!st.found[c.id];
    return `<button type="button" class="sg-it ${f?"done":""}" data-ci="${i}"><b>${f?"⭐ ":"🔭 "}${E(c.n)}</b><small>${E(c.s)} / ${f?E(L("관측 완료","Observed")):E(L("눌러서 관측하기","Tap to observe"))}</small></button>`;
  }).join("");
  G.cardOpen("📖 "+L("관악 별자리 관측 도감","Gwanak Star Atlas"),L("{#}/8 발견","{#}/8 Discovered",foundN),
    `<p class="note">${E(L("46동 천문대에서 관측할 수 있는 8개의 별자리입니다. 아무 별자리나 눌러 바로 관측해 보세요.","Eight constellations visible from Bldg 46 Observatory. Tap any constellation to observe it now."))}</p><div class="sg-grid">${items}</div>`);
  const cb=$("cbody");if(cb)cb.querySelectorAll("[data-ci]").forEach(b=>b.onclick=()=>startConstellation(+b.dataset.ci,backBld));
  G.act(L("🔭 관측소 허브","🔭 Observatory Hub"),()=>openHub(backBld),true);
  G.act(L("닫기","Close"),backBld?()=>G.renderBuildingCard(backBld):G.closeCard);
}
API.openCodex=openCodex;

/* ───────── 부팅 & 3D 망원경 연결 ───────── */
K.ready(G=>{
  try{buildScope(G);}catch(e){console.warn("[stargaze] scope",e);}

  K.spot(()=>{
    const sc=API.scope;if(!sc||G.P.inside||G.P.riding)return false;
    return Math.hypot(G.P.x-sc.x,G.P.z-sc.z)<5.5;
  },()=>openHub(null),()=>L("🔭 관악 천문대 망원경으로 별자리 관측","🔭 Stargaze at Bldg 46 Telescope"));

  K.entry("stargaze",{
    icon:"🔭",
    label:L("관악 천문대","Gwanak Observatory"),
    sub:L("별자리 잇기 8종, 유성우 소원 캐치, 관측 도감","8 constellations, meteor wish catch & star atlas"),
    fn:()=>openHub(null),
    badge:()=>`${Object.keys(S().found||{}).length}/8`
  });

  const X=K.X();
  if(X&&!X._stargaze){
    X._stargaze=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const r=bb?bb(b,...a):undefined;
      try{if(b&&(String(b.dong)==="46"||String(b.dong)==="48-1"))G.act(L("🔭 관악 천문대 별자리 관측소","🔭 Gwanak Observatory Stargazing"),()=>openHub(b));}catch(_){}
      return r;
    };
  }

  let slow=9;
  function frame(now){
    if(document.hidden){if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);return;}
    try{
      const sc=API.scope;
      if(sc&&G.P){
        if((slow+=0.016)>1.2){
          slow=0;
          const d=Math.hypot(G.P.x-sc.x,G.P.z-sc.z);
          sc.grp.visible=!G.P.inside&&d<150;
          if(sc.lab)sc.lab.visible=!G.P.inside&&d<26;
        }
        if(sc.grp.visible&&sc.head)sc.head.rotation.y=Math.sin(now*0.0005)*0.45;
      }
    }catch(_){}
    if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);
  }
  if(typeof requestAnimationFrame==="function")requestAnimationFrame(frame);

  API.ready=true;
  console.log("[STARGAZE] ready");
});
})();
