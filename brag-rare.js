/* 극악 수집 (brag-rare.js) — brag.js 위에 얹는다. window.BragRare
   - 극악 변종 몬스터 6종: 야생의 관악(wild.js)에서 몬스터가 나타날 때 한 번 굴린다. 모두 0.1% 이하(오로라는 0.05%).
     계절 한정(벚꽃 4월, 단풍 10~11월, 첫눈 눈 오는 날), 보름달 밤 한정, 전설 등급 몬스터만(황금). 고양이 같은 겨룰 수 없는 상대는 빼고 굴린다.
     wild.js는 고치지 않는다: 새로 나타난 몬스터 객체(Wild.mons)를 0.25초마다 보고, 변종이면 빛을 바꾸고 머리 위 표를 단다. 도감 등록은 m.result==="reg".
   - 때와 곳 조합 12개: 비 오는 보름달 밤 자하연, 13일의 금요일 밤 중도 같은 것. 셋 중 둘이 맞으면 '뭔가 아쉽다' 힌트가 열린다.
     둘째 힌트는 명예의 전당 단서 글(brag-read.js)을 읽으면 열린다.
   - 옥상 탐방: 동 번호가 있는 2층 이상 건물마다 옥상 문이 열리는 한 시간이 다르다(동 번호 해시). 건물 카드의 '🪜 옥상 문'.
     처음 두드리면 잠겨 있고 관리 시간이 적힌 쪽지가 보인다. 그 시각에 다시 오면 옥상 풍경 한 줄.
   - 24절기 수첩(그날 300m 이상 걷기)과 열두 달 자하연: 게임 속 일 년이 걸린다(게임은 3월 2일에 시작).
   - 모든 진행은 처음엔 ???이고 진행률과 힌트 단계가 보인다. */
(function(){
"use strict";
if(window.BragRare)return;
let B=null,G=null;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const day=()=>{try{return G.dayIdx();}catch(_){return 0;}};

/* ───────── 변종 ───────── */
/* id: [이름, 아이콘, 색, 확률, 조건(m), 첫 힌트, 둘째 힌트] */
const VAR={
 aurora:[L("오로라 변종","Aurora variant"),"🌈","rainbow",1/2000,()=>true,L("하늘빛이 도는 몬스터가 있다는 소문","Rumor of a monster that shimmers like the sky"),L("언제 어디서나, 단 0.05%","Anytime, anywhere, just 0.05%")],
 sakura:[L("벚꽃 변종","Cherry blossom variant"),"🌸","#ff9cc8",1/1000,()=>B.month()===4,L("꽃잎이 붙어 다니는 몬스터","A monster trailing petals"),L("4월에만, 0.1%","April only, 0.1%")],
 maple:[L("단풍 변종","Autumn leaf variant"),"🍁","#ff7a2e",1/1000,()=>B.month()===10||B.month()===11,L("붉게 물든 몬스터","A monster dyed red"),L("10월, 11월에만, 0.1%","October and November only, 0.1%")],
 snow:[L("첫눈 변종","First snow variant"),"❄️","#dff4ff",1/1000,()=>B.snowing(),L("하얗게 언 몬스터","A frosted white monster"),L("눈 오는 날에만, 0.1%","Only while it snows, 0.1%")],
 moon:[L("보름달 변종","Full moon variant"),"🌕","#c9d8ff",1/1000,()=>B.fullMoon()&&(B.hour()>=20||B.hour()<4),L("달빛을 머금은 몬스터","A monster soaked in moonlight"),L("보름달 뜬 밤에만, 0.1%","Only on full moon nights, 0.1%")],
 gold:[L("황금 변종","Golden variant"),"👑","#ffd23a",1/1000,m=>m.w&&m.w.tier===3,L("전설 중의 전설","A legend among legends"),L("전설 등급 몬스터만, 0.1%","Legendary tier monsters only, 0.1%")]};
let force=null;
function roll(m){if(m.brRolled)return;m.brRolled=1;if(!m.w||m.w.peace)return;let id=null;
  if(force&&VAR[force]){id=force;force=null;}else for(const [k,v] of Object.entries(VAR)){let ok=false;try{ok=v[4](m);}catch(_){}if(ok&&Math.random()<v[3]){id=k;break;}}
  if(!id)return;m.brVar=id;m.shiny=true;/* wild.js는 반짝이가 아닌 몬스터의 빛을 매 프레임 끈다. 변종은 반짝이로 다뤄 빛을 지킨다 */const v=VAR[id];B.S.varSeen=B.S.varSeen||{};B.S.varSeen[id]=(B.S.varSeen[id]||0)+1;B.touch();B.save();
  try{const T=window.THREE;const col=v[2]==="rainbow"?new T.Color("#ff66cc"):new T.Color(v[2]);for(const mt of m.mats||[]){mt.emissive&&mt.emissive.copy(col);mt.emissiveIntensity=0.75;mt.userData.e0=0.75;}
    const c=document.createElement("canvas");c.width=256;c.height=64;const g=c.getContext("2d");g.font=`bold 34px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;g.textAlign="center";g.textBaseline="middle";
    g.fillStyle="rgba(20,20,30,.75)";g.fillRect(8,6,240,52);g.fillStyle="#fff";g.font=`bold 26px sans-serif`;g.fillText(v[1]+" "+(window.I18N&&I18N.lang==="en"?I18N.t(v[0]):v[0]),128,33);
    const tx=new T.CanvasTexture(c);const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false}));sp.renderOrder=19;sp.scale.set(2.6,0.65,1);sp.position.y=(m.H||1.6)+1.45;m.g.add(sp);m.brSp=sp;}catch(e){console.warn("BragRare var",e);}
  B.notify(B.F(L("{s} {s}이 나타났다! 천에 하나도 안 되는 확률이다. 📸로 꼭 남기자","{s} {s} appeared! Less than one in a thousand. Get it with 📸"),v[1],v[0]));try{window.__audio&&__audio.play("badge");}catch(_){}}
function watchWild(){const W=window.Wild;if(!W)return;let mons=[];try{mons=W.mons||[];}catch(_){}const t=performance.now()/1000;
  for(const m of mons){roll(m);if(!m.brVar)continue;if(VAR[m.brVar][2]==="rainbow"){try{const T=window.THREE,c=new T.Color().setHSL((t*0.3)%1,0.9,0.6);for(const mt of m.mats||[])mt.emissive&&mt.emissive.copy(c);}catch(_){}}
    if(m.result==="reg"&&!m.brDone){m.brDone=1;const id=m.brVar,first=!B.S.vars[id];B.S.vars[id]=B.S.vars[id]||{mon:m.w.id,d:day(),t:Date.now()};B.touch();B.save();
      B.notify(B.F(L("{s} {s} 도감 등록! 진열장에 유리 진열장이 들어간다","{s} {s} logged! A glass case goes into your trophy case"),VAR[id][1],VAR[id][0]));
      if(first&&window.BragShow)window.BragShow.put("var","v_"+id);try{G.post(L("관악당봇","Gwanakdang bot"),B.F(L("누군가 {s}을 사진에 담았다는 소식. 다들 눈을 의심하는 중","Someone photographed a {s}. Nobody believes it"),VAR[id][0]));}catch(_){}B.check();}}}

/* ───────── 때와 곳 조합 ───────── */
const dA=()=>{try{return G.dayIdx()%7;}catch(_){return 0;}};
const night=()=>{const h=B.hour();return h>=20||h<4;},midn=()=>{const h=B.hour();return h>=23.5||h<0.5;};
const md=(m,d)=>B.month()===m&&B.mday()===d;
/* id: [이름, 아이콘, [조건 함수들], 첫 힌트, 둘째 힌트(단서 글), 풀이] */
const COMBO={
 rainmoon:[L("비 오는 보름달 밤의 자하연","Jahayeon on a rainy full moon night"),"🌧️",[()=>B.raining(),()=>B.fullMoon(),night,()=>B.near("jaha",70)],L("달과 비가 함께 오는 밤이 있다","Some nights bring both moon and rain"),L("연못에 달이 두 개 뜬다는 글","A post about two moons in the pond"),L("비 오는 보름달 밤에 자하연","Jahayeon on a rainy full moon night")],
 snowmid:[L("눈 오는 자정의 정문","The main gate at midnight in snow"),"❄️",[()=>B.snowing(),midn,()=>B.near("gate",50)],L("하얀 밤, 하루가 바뀔 때","A white night, as the day turns"),L("정문 아래 발자국이 사라진다는 글","A post about vanishing footprints under the gate"),L("눈 오는 날 자정 무렵 정문","The main gate around midnight on a snowy day")],
 fri13:[L("13일의 금요일 밤 중앙도서관","Central Library on Friday the 13th"),"📚",[()=>B.mday()===13,()=>dA()===4,()=>B.hour()>=21,()=>B.near("lib",60)],L("달력에서 불길한 날을 찾아라","Find the unlucky date"),L("13번 서가 책이 거꾸로 꽂힌다는 글","A post about books on shelf 13 turning upside down"),L("13일이 금요일인 밤 9시 뒤 중앙도서관","Central Library after 21:00 on Friday the 13th")],
 dongji:[L("동짓날 아침의 관악산","Gwanaksan on the winter solstice morning"),"🌅",[()=>B.month()===12&&(B.mday()===21||B.mday()===22),()=>B.hour()>=6&&B.hour()<9,()=>B.alt()>350],L("밤이 가장 긴 날의 다음 아침","The morning after the longest night"),L("팥죽 냄새 나는 산 위 글","A post about red bean porridge up the mountain"),L("12월 21일이나 22일 아침 6~9시, 관악산 해발 350m 위","Dec 21 or 22, 06:00 to 09:00, above 350 m on Gwanaksan")],
 chilseok:[L("7월 7일 밤의 자하연","Jahayeon on the night of July 7"),"🌉",[()=>md(7,7),night,()=>B.near("jaha",70)],L("다리가 놓였던 곳, 만나는 날","Where a bridge once stood, on the day of meeting"),L("오작교가 하룻밤 돌아온다는 글","A post about the old bridge returning for one night"),L("7월 7일 밤 자하연","Jahayeon on the night of July 7")],
 storm:[L("폭우 속 공대폭포","Engineering falls in a downpour"),"🌊",[()=>B.raining(),()=>{try{return !!window.__brHeavy;}catch(_){return false;}},()=>B.near("eng",160)],L("물이 가장 많은 날의 폭포","The falls on their fullest day"),L("공대폭포 소리가 301동까지 들린다는 글","A post about the falls roaring up to Bldg 301"),L("폭우가 쏟아질 때 윗공대 폭포 근처","Near the upper engineering falls in heavy rain")],
 sakurarain:[L("벚꽃비 내리는 버들골","Beodeulgol in cherry blossom rain"),"🌸",[()=>B.month()===4,()=>B.raining(),()=>B.hour()>=9&&B.hour()<18,()=>B.near("budle",100)],L("꽃이 지는 낮, 빗속","Petals falling by day, in rain"),L("우산 위로 꽃잎이 쌓였다는 글","A post about petals piling on umbrellas"),L("4월 비 오는 낮 버들골","Beodeulgol on a rainy April day")],
 newyear:[L("새해 첫 해돋이","First sunrise of the year"),"🎍",[()=>md(1,1),()=>B.hour()>=6&&B.hour()<8.5,()=>B.alt()>250],L("한 해의 첫 아침, 높은 곳","The year's first morning, somewhere high"),L("산 위에서 새해 소원 비는 글","A post about New Year wishes up the mountain"),L("1월 1일 6~8시 반, 해발 250m 위","Jan 1, 06:00 to 08:30, above 250 m")],
 april1:[L("만우절 아침 행정관","Administration building on April Fools' morning"),"🃏",[()=>md(4,1),()=>B.hour()>=8&&B.hour()<10,()=>B.near("admin",60)],L("거짓말해도 되는 날 아침","The morning when lying is allowed"),L("총장잔디 이름이 바뀐다는 글","A post claiming the president's lawn got renamed"),L("4월 1일 오전 8~10시 행정관 앞","In front of the admin building, April 1, 08:00 to 10:00")],
 founding:[L("개교기념일의 정문","The main gate on Founding Day"),"🎉",[()=>md(10,15),()=>B.near("gate",60)],L("학교의 생일","The school's birthday"),L("10월에 정문 앞 케이크 이야기","A post about a cake at the gate in October"),L("10월 15일 정문","The main gate on October 15")],
 halloween:[L("시월의 마지막 밤 규장각","Kyujanggak on the last night of October"),"🎃",[()=>md(10,31),night,()=>B.near("103",70)],L("가을 마지막 날 밤, 옛 기록 곁","Last night of October, beside old records"),L("규장각 처마 밑 등불 글","A post about lanterns under the Kyujanggak eaves"),L("10월 31일 밤 규장각","Kyujanggak on the night of October 31")],
 moonbudle:[L("보름달 자정 버들골","Beodeulgol at midnight under a full moon"),"🌝",[()=>B.fullMoon(),midn,()=>B.near("budle",90)],L("달이 가장 둥근 밤 하루가 바뀔 때","The roundest moon, as the day turns"),L("버들골 잔디에 그림자가 둘이라는 글","A post about double shadows on the Beodeulgol lawn"),L("보름달 뜬 날 자정 무렵 버들골","Beodeulgol around midnight on a full moon")]};
addEventListener("gwanak:weather",e=>{window.__brHeavy=!!(e.detail&&e.detail.heavy);});
let missDay=-1;
function watchCombo(){const S=B.S;for(const [id,c] of Object.entries(COMBO)){if(S.combo[id])continue;let n=0;for(const f of c[2]){try{if(f())n++;}catch(_){}}
  if(n===c[2].length){S.combo[id]={d:day(),t:Date.now()};B.touch();B.save();B.notify(B.F(L("{s} 때와 곳이 맞았다: {s}","{s} Right place, right time: {s}"),c[1],c[0]));if(window.BragShow)window.BragShow.put("combo","c_"+id);try{window.__audio&&__audio.play("badge");}catch(_){}B.check();}
  else if(n>=Math.max(2,c[2].length-1)&&(S.hint["c_"+id]||0)<1){S.hint["c_"+id]=1;B.touch();if(missDay!==day()){missDay=day();B.notify(L("🌫️ 뭔가 아쉽다. 무언가 하나만 더 맞으면 될 것 같은 기분","🌫️ Something's almost there. One more piece and it would click"));}}}}
const comboStage=id=>B.S.combo[id]?3:Math.max(B.S.hint["c_"+id]||0,B.S.clues&&B.S.clueCombo&&B.S.clueCombo[id]?2:0);

/* ───────── 옥상 ───────── */
let ROOFS=[];
function roofsInit(){try{ROOFS=G.B.filter(b=>b&&b.dong&&!b.hidden&&(b.fl||0)>=2&&b.inCampus!==false);}catch(_){ROOFS=[];}const seen=new Set();ROOFS=ROOFS.filter(b=>{const k=String(b.dong);if(seen.has(k))return false;seen.add(k);return true;});if(ROOFS.length)B.TOT.roofs=ROOFS.length;}
const roofHour=dong=>7+hs("roof"+dong)%15;
const VIEW=[L("관악산 능선이 손에 닿을 듯 가깝다.","The Gwanaksan ridge looks close enough to touch."),L("셔틀이 장난감처럼 순환도로를 돈다.","Shuttles circle the ring road like toys."),L("옆 건물 옥상의 실외기들이 나란히 숨을 쉰다.","The rooftop units next door breathe in a row."),
 L("멀리 한강 쪽 빌딩들이 반짝인다.","Far off, towers by the Han River glint."),L("비둘기 한 마리가 먼저 와 있었다. 여기 단골인 듯하다.","A pigeon got here first. A regular, it seems."),L("바람이 세다. 모자를 꼭 잡았다.","Strong wind. You hold on to your hat."),
 L("아래에서 누가 동아리 홍보 구호를 외친다.","Someone below is shouting a club recruiting chant."),L("운동장에서 공 차는 소리가 올라온다.","The thud of a ball rises from the field.")];
const VIEWT=h=>h<7?L("동쪽 하늘이 막 밝아 온다.","The eastern sky is just turning pale."):h<11?L("아침 햇살에 캠퍼스 지붕들이 하얗게 빛난다.","Morning sun turns the campus roofs white."):h<16?L("한낮이라 그림자가 짧다.","Midday, the shadows are short."):h<19?L("노을이 관악산을 주황색으로 칠한다.","Sunset paints Gwanaksan orange."):L("가로등이 하나씩 켜지며 길을 그린다.","Streetlights flick on one by one, drawing the paths.");
function roofTry(b){const S=B.S,k=String(b.dong),hh=roofHour(k),h=B.hour();const E=B.E;
  if(S.roof[k]){G.cardOpen(L("🪜 옥상","🪜 Rooftop"),b.label||k,`<p>${E(L("이미 올라와 본 옥상이다. 바람은 그때와 같다.","You've been up here before. Same wind as last time."))}</p><p>${E(VIEWT(h))}</p>`);G.act(L("내려가기","Go down"),G.closeCard,true);return;}
  if(Math.floor(h)===hh){S.roof[k]={d:day(),h:Math.floor(h)};B.touch();B.save();const v=VIEW[hs(k+day())%VIEW.length];
    G.cardOpen(L("🪜 옥상에 올라왔다","🪜 Made it to the roof"),b.label||k,`<p>${E(VIEWT(h))} ${E(v)}</p><p class="note">${E(B.F(L("옥상 {#}/{#}곳","Rooftops {#}/{#}"),Object.keys(S.roof).length,B.TOT.roofs))}</p>`);
    try{if(window.Balance&&Balance.grant)Balance.grant("quest","brag:roof:"+k,{xp:24});else RPG._.xp(24,L("옥상","Rooftop"));}catch(_){}G.act(L("내려가기","Go down"),G.closeCard,true);B.check();return;}
  S.roofTry[k]=(S.roofTry[k]||0)+1;B.touch();B.save();
  G.cardOpen(L("🔒 옥상 문이 잠겨 있다","🔒 The roof door is locked"),b.label||k,`<p>${E(L("철문에 손글씨 쪽지가 붙어 있다.","A handwritten note is taped to the steel door."))}</p><p><b>${E(B.F(L("'옥상 개방: 매일 {#}시부터 한 시간. 관리실'","'Roof open daily for one hour from {#}:00. Facilities'"),hh))}</b></p>`);G.act(L("다음에 다시","Come back later"),G.closeCard,true);B.check();}
function hookCard(){const X=window.RPGX;if(!X||X.bcard&&X.bcard.__brRoof)return !!X;const b0=X.bcard;
  const f=(b,...a)=>{const r=b0?b0(b,...a):undefined;try{if(b&&b.dong&&ROOFS.some(x=>String(x.dong)===String(b.dong))&&G.act){const k=String(b.dong);const done=B.S.roof[k];
      G.act(done?L("🪜 옥상 (다녀옴)","🪜 Rooftop (visited)"):B.S.roofTry[k]?B.F(L("🪜 옥상 문 ({#}시 개방)","🪜 Roof door (opens {#}:00)"),roofHour(k)):L("🪜 옥상 문 열어 보기","🪜 Try the roof door"),()=>{try{G.exitBuilding&&G.exitBuilding();}catch(_){}roofTry(b);});}}catch(e){console.warn("BragRare bcard",e);}return r;};
  f.__brRoof=1;X.bcard=f;return true;}

/* ───────── 24절기, 열두 달 ───────── */
const TERMS=[[1,5,L("소한","Minor Cold")],[1,20,L("대한","Major Cold")],[2,4,L("입춘","Start of Spring")],[2,19,L("우수","Rain Water")],[3,5,L("경칩","Awakening of Insects")],[3,20,L("춘분","Spring Equinox")],
 [4,5,L("청명","Clear and Bright")],[4,20,L("곡우","Grain Rain")],[5,5,L("입하","Start of Summer")],[5,21,L("소만","Grain Buds")],[6,6,L("망종","Grain in Ear")],[6,21,L("하지","Summer Solstice")],
 [7,7,L("소서","Minor Heat")],[7,23,L("대서","Major Heat")],[8,7,L("입추","Start of Autumn")],[8,23,L("처서","End of Heat")],[9,7,L("백로","White Dew")],[9,23,L("추분","Autumn Equinox")],
 [10,8,L("한로","Cold Dew")],[10,23,L("상강","Frost Descent")],[11,7,L("입동","Start of Winter")],[11,22,L("소설","Minor Snow")],[12,7,L("대설","Major Snow")],[12,22,L("동지","Winter Solstice")]];
let dayWalk={d:-1,w0:0};
function watchTime(){const S=B.S,d=day();if(dayWalk.d!==d)dayWalk={d,w0:S.walk};
  const m=B.month(),dd=B.mday();const i=TERMS.findIndex(t=>t[0]===m&&t[1]===dd);
  if(i>=0&&!S.terms[i]&&S.walk-dayWalk.w0>=300){S.terms[i]={d};B.touch();B.save();B.notify(B.F(L("🎋 절기 수첩: 오늘은 {s}. {#}/24","🎋 Solar terms: today is {s}. {#}/24"),TERMS[i][2],Object.keys(S.terms).length));B.check();}
  if(B.near("jaha",70)&&!S.months[m]){S.months[m]={d};B.touch();B.save();B.notify(B.F(L("🦆 열두 달 자하연: {#}월 도장. {#}/12","🦆 Twelve months at Jahayeon: month {#} stamped. {#}/12"),m,Object.keys(S.months).length));B.check();}}

/* ───────── 화면 ───────── */
function rareTab(bd){const E=B.E,S=B.S;const sec=(t,n,tot)=>`<h3>${E(t)} <span class="note">${n}/${tot}</span></h3>`;
  let h=`<p class="note">${E(L("처음엔 모두 ???입니다. 가까이 가거나 단서를 찾으면 힌트가 한 단계씩 열려요.","Everything starts as ???. Get close or find clues to open hints one step at a time."))}</p>`;
  h+=sec(L("극악 변종 몬스터","Ultra rare variant monsters"),Object.keys(S.vars).length,Object.keys(VAR).length)+`<div class="grid">`;
  for(const [id,v] of Object.entries(VAR)){const got=S.vars[id],seen=S.varSeen&&S.varSeen[id];const st=got?3:seen?2:B.V.wild()>=10||B.V.days()>=7?1:0;
    h+=`<div class="ach${got?" got":""}" style="--tc:#ffcc4d"><div class="ic">${st>=2?v[1]:"❔"}</div><div style="flex:1"><b>${E(st>=2?v[0]:"???")}</b><small>${E(st===0?"???":st===1?v[5]:v[6])}</small><span class="tg">${got?E(B.F(L("등록: {s}","Logged: {s}"),(()=>{try{return Wild.BY[got.mon].n;}catch(_){return got.mon;}})())):seen?E(L("본 적 있음, 아직 못 찍음","Seen, not logged yet")):""}</span></div></div>`;}
  h+=`</div>`+sec(L("때와 곳 조합","Time and place combos"),Object.keys(S.combo).length,Object.keys(COMBO).length)+`<div class="grid">`;
  for(const [id,c] of Object.entries(COMBO)){const st=comboStage(id),got=st===3;const lvl=st===0&&B.V.days()>=14?1:st;
    h+=`<div class="ach${got?" got":""}" style="--tc:#bcd4ff"><div class="ic">${lvl>=2?c[1]:"❔"}</div><div style="flex:1"><b>${E(got?c[0]:lvl>=2?c[0]:"???")}</b><small>${E(got?c[5]:lvl===0?"???":lvl===1?c[3]:c[3]+" / "+c[4])}</small></div></div>`;}
  h+=`</div>`+sec(L("옥상 탐방","Rooftop tour"),Object.keys(S.roof).length,B.TOT.roofs);
  const known=Object.keys(S.roofTry).filter(k=>!S.roof[k]).slice(0,12);
  h+=`<div class="bar" style="--tc:#ff8a4a;height:8px"><i style="width:${Math.min(100,100*Object.keys(S.roof).length/Math.max(1,B.TOT.roofs))}%"></i></div><p class="note">${E(L("건물에 들어가면 '🪜 옥상 문'. 문마다 열리는 한 시간이 다르다.","Enter a building for the '🪜 Roof door'. Each door opens for its own single hour."))}</p>`;
  if(known.length)h+=`<p class="note">${E(L("알아 둔 개방 시각:","Opening times you know:"))} ${known.map(k=>E(k)+" "+roofHour(k)+":00").join(", ")}</p>`;
  h+=sec(L("24절기 수첩","Solar terms notebook"),Object.keys(S.terms).length,24)+`<div class="flt">${TERMS.map((t,i)=>`<button type="button" class="${S.terms[i]?"on":""}" title="${t[0]}/${t[1]}">${S.terms[i]?"✓ ":""}${E(t[2])} ${t[0]}/${t[1]}</button>`).join("")}</div><p class="note">${E(L("그날 캠퍼스에서 300m 이상 걸으면 도장. 게임 날짜 기준이라 일 년이 걸린다.","Walk 300 m on campus that day for a stamp. Uses game dates, so it takes a year."))}</p>`;
  h+=sec(L("열두 달 자하연","Twelve months at Jahayeon"),Object.keys(S.months).length,12)+`<div class="flt">${Array.from({length:12},(_,i)=>`<button type="button" class="${S.months[i+1]?"on":""}">${S.months[i+1]?"🦆 ":""}${E(B.F(L("{#}월","Month {#}"),i+1))}</button>`).join("")}</div>`;
  bd.innerHTML=h;}

function boot(){B=window.Brag;G=window.__g;if(!B||!G||!G.P||!G.B){setTimeout(boot,600);return;}
  B.TOT.vars=Object.keys(VAR).length;B.TOT.combos=Object.keys(COMBO).length;roofsInit();
  B.rareItems=()=>Object.keys(B.S.vars).map(id=>[VAR[id][1],VAR[id][0]]).concat(Object.keys(B.S.combo).length?[["🌕",B.F(L("때와 곳 {#}개","{#} combos"),Object.keys(B.S.combo).length)]]:[]);
  B.tab("rare",L("🌈 극악 수집","🌈 Extreme collecting"),rareTab,30);
  setInterval(()=>{if(document.hidden)return;try{watchWild();}catch(e){console.warn("BragRare wild",e);}},250);
  B.on("tick",()=>{try{watchCombo();watchTime();}catch(e){console.warn("BragRare tick",e);}});
  let n=0;(function wait(){if(!hookCard()&&n++<40)setTimeout(wait,1000);})();}
boot();
window.BragRare={VAR,COMBO,TERMS,roofHour,roofTry,get ROOFS(){return ROOFS;},forceVar:id=>{force=id;},comboStage,roll,watchCombo,watchTime};
})();
