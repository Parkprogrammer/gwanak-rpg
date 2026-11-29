// npc-mind.js — 살아 있는 NPC
// 기억, 관계, 실제 시간표에서 나온 하루 목표, 퍼지면서 변하는 소문, 캠퍼스 이벤트(개강, 동아리 박람회, 시험, 축제, 비, 부수기)에 대한 반응,
// 그리고 자연스러운 대화. Claude API 키를 넣으면 NPC가 Claude로 말하고, 키가 없으면 규칙 기반 대사로 똑같이 돌아간다.
// index.html의 HK 훅(window.RPG)에 끼어 들어가며, rpg.js 등 다른 모듈의 훅과 함께 돈다.
(function(){
"use strict";
const SAVE_KEY="gwanak.mind.v1",KEY_KEY="gwanak.claudeKey",MODEL_KEY="gwanak.claudeModel";
const MODELS=[["claude-opus-5-5","Claude Opus 5.5 (기본, 가장 자연스러움)"],["claude-haiku-5-5","Claude Haiku 5.5 (빠르고 저렴)"]];
let G=null;            // index.html의 window.__g
const W={weather:"맑음",rain:null,day:-1,override:null,smashToday:0};
const minds=new Map(); // npc.id -> 마음
const RUM=[];let rumSeq=0;
const PK=new Set();     // 플레이어가 아는 소문 id
const noted=new WeakSet();
let chatterCD=0;

/* ── 우리만 쓰는 난수(게임 시드에 영향 주지 않게) ── */
let ms=7331;const r1=()=>{ms=(ms*1103515245+12345)>>>0;return ms/4294967296;};
const pk=a=>a[Math.floor(r1()*a.length)];
const hashId=(s)=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");};
const $=id=>document.getElementById(id);
const josa=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);if(c<0xAC00||c>0xD7A3)return w+a;return w+(((c-0xAC00)%28)?a:b);}; // 받침 있으면 a
const EUN=w=>josa(w,"은","는"),IGA=w=>josa(w,"이","가"),EUL=w=>josa(w,"을","를"),WA=w=>josa(w,"과","와");

/* ── 성격, 말투, 관심사 ── */
const STYLES={
  polite:{label:"깍듯함",end:["요","습니다"],hi:["안녕하세요!","아, 안녕하세요.","어, 반가워요."]},
  casual:{label:"털털함",end:["어","지"],hi:["오 안녕!","야 반가워!","어 너구나!"]},
  joker:{label:"드립 장인",end:["ㅋㅋ","임"],hi:["오 왔냐ㅋㅋ","등장! 오늘의 주인공","어 안녕 ㅋㅋ 살아 있었구나"]},
  dry:{label:"무뚝뚝",end:["","요"],hi:["...안녕.","어.","응, 안녕."]},
  worrier:{label:"걱정 많음",end:["요","..."],hi:["아 안녕하세요... 혹시 바빠요?","어, 안녕... 나 지금 좀 정신없어","안녕하세요! 저 이상해 보이죠?"]}};
const ARCH_STYLE={fresh:["polite","worrier","joker","casual"],senior:["casual","joker","dry"],grad:["dry","worrier","casual"],prof:["polite"],club:["joker","casual"],staff:["polite","casual"],tour:["polite","casual"],hiker:["casual","polite"],admin:["polite","dry"]};
const HOBBY={fresh:["버들골에서 돗자리 펴기","고양이 사진 찍기","동아리 공연 보기","학식 메뉴 전부 먹어보기","관악산 야경 보기"],
  senior:["중도 명당 자리 지키기","녹두거리 맛집 탐방","자전거로 순환도로 돌기","보드게임 동아리","코딩 대회"],
  grad:["새벽 실험실 라디오","에스프레소 내리기","논문 읽다 자기","관악산 등산(주 1회 다짐만)"],
  prof:["캠퍼스 산책","옛날 사진 정리","학생들 질문 받기","관악산 둘레길"],
  club:["밴드 합주","축제 부스 기획","공연 포스터 그리기","뒷풀이 장소 찾기"],
  staff:["새 메뉴 개발","단골 학생 얼굴 외우기","점심 끝나고 믹스커피"],
  tour:["사진 찍기","박물관 관람","정문 인증샷"],hiker:["관악산 연주대","등산로 쓰레기 줍기","막걸리 한 잔"],admin:["행정 서류 정리","점심 산책"]};
const WORRY={fresh:["수강신청 망한 것 같아","정문에서 공대까지 걷다가 다리가 사라질 것 같아","아직 친구가 별로 없어","과제 형식이 뭔지 모르겠어"],
  senior:["졸업요건이 2학점 모자라","취업 준비랑 수업 병행이 힘들어","인턴 서류 마감이 이번 주야","교양을 아직 다 못 들었어"],
  grad:["실험이 3주째 안 돌아가","학회 마감이 코앞이야","지도교수님 면담이 무서워","연구비 정산 영수증을 잃어버렸어"],
  prof:["학생들이 질문을 잘 안 해서 걱정이에요","채점할 답안지가 산더미예요","연구실 학생들이 밥은 먹는지 모르겠어요"],
  club:["신입 부원이 안 들어와","공연 장소 대관이 안 잡혀","부비가 바닥났어"],
  staff:["12시 10분 줄이 너무 길어요","식판 반납을 안 하는 학생이 있어요"],tour:["길을 잃은 것 같아요","캠퍼스가 너무 넓어요"],hiker:["하산길이 헷갈려요"],admin:["민원이 밀렸어요"]};
const ROLE_NAME={fresh:"새내기",senior:"고학번",grad:"대학원생",prof:"교수",club:"동아리 회장",staff:"식당 직원",tour:"관광객",hiker:"등산객",admin:"교직원"};

function mindOf(n){let m=minds.get(n.id);if(m)return m;
  const h=hashId(n.name+"|"+n.arch+"|"+n.id);const st=(ARCH_STYLE[n.arch]||["polite","casual"]);
  const pickH=(arr,k)=>arr[(h>>>k)%arr.length];
  m={id:n.id,name:n.name,style:pickH(st,3),hobby:pickH(HOBBY[n.arch]||HOBBY.fresh,7),worry:pickH(WORRY[n.arch]||WORRY.fresh,11),
     talk:((h>>>5)%100)/100,mood:55+((h>>>9)%30),stress:20+((h>>>13)%30),aff:0,fear:0,tags:[],mem:[],convo:[],friends:[],heard:new Set(),
     lastTalk:-1,talksToday:0,day:-1,gifts:0};
  minds.set(n.id,m);return m;}
function remember(m,kind,text,imp=1){m.mem.push({d:G.dayIdx(),t:Math.floor(G.t%1440),kind,text,imp});if(m.mem.length>24){m.mem.sort((a,b)=>b.imp-a.imp||b.d-a.d);m.mem.length=18;m.mem.sort((a,b)=>a.d-b.d||a.t-b.t);}}
function tag(m,t){if(!m.tags.includes(t))m.tags.push(t);}
function relWord(m){if(m.fear>=4)return "불편해함";const a=m.aff;if(a>=30)return "절친";if(a>=15)return "친구";if(a>=5)return "아는 사이";if(a<=-8)return "서먹함";return "처음 보는 사이";}
function moodWord(m){if(m.stress>75)return "스트레스 폭발 직전";if(m.mood>80)return "기분 최고";if(m.mood>62)return "기분 좋음";if(m.mood<30)return "많이 지침";if(m.mood<45)return "조금 피곤";return "보통";}
function polite(n,m){return m.style==="polite"||m.style==="worrier"||n.arch==="prof"||n.arch==="staff"||n.arch==="tour"||n.arch==="admin"||(m.aff<5&&m.style!=="joker"&&m.style!=="casual");}
const T=(n,m,pol,cas)=>polite(n,m)?pol:cas;

/* ── 캠퍼스 달력 (2026-03-02 개강 기준 dayIdx) ── */
const CAL=[
  {id:"open",d0:0,d1:4,name:"개강 주간",desc:"정문 셔틀 줄이 가장 긴 주. 새내기들이 길을 잃는다."},
  {id:"fair",d0:7,d1:11,name:"동아리 박람회",desc:"학생회관 앞에 동아리 부스가 선다. 점심~오후에 사람이 몰린다."},
  {id:"exam",d0:47,d1:53,name:"중간고사 기간",desc:"중앙도서관 자리 전쟁. 저녁마다 다들 도서관으로 간다."},
  {id:"fest",d0:72,d1:74,name:"봄 축제",desc:"버들골 무대와 주점. 저녁이면 캠퍼스가 들썩인다."},
  {id:"exam2",d0:103,d1:109,name:"기말고사 기간",desc:"카페인과 한숨의 일주일."}];
function eventToday(){if(W.override)return W.override;const d=G.dayIdx()%112;return CAL.find(e=>d>=e.d0&&d<=e.d1)||null;}
const isExam=()=>{const e=eventToday();return !!e&&(e.id==="exam"||e.id==="exam2");};

/* ── 이벤트 장소(사람이 보이게 모이는 곳) ── */
let VENUE=null,FAIR=null;
function mkVenue(name,c){const door=G.nearestNode(c[0],c[1]);const nd=G.NODES[door]||c;return {name,label:name,hidden:true,mind:true,c:[nd[0],nd[1]],door,occ:0,k:"event"};}

/* ── 하루 시작: 날씨, 일정 수정 ── */
function newDay(){W.day=G.dayIdx();W.smashToday=0;W.rain=null;W.weather="맑음";
  // 3~6월 서울 강수일 비율(대략 30%)을 반영해 하루 중 몇 시간 비
  const rr=r1();if(rr<0.28){const s=8+Math.floor(r1()*9),len=1+Math.floor(r1()*4);W.rain={h0:s,h1:Math.min(23.5,s+len),heavy:r1()<0.3};}
  for(const m of minds.values()){m.talksToday=0;m.mood=clamp(m.mood+(60-m.mood)*0.4+(r1()-.5)*12,5,95);m.stress=clamp(m.stress*0.8+(isExam()?25:5),0,100);}
  for(const n of G.npcs)adjustSched(n);
  const e=eventToday();
  if(e){G.post("관악당봇",`오늘은 ${e.name}. ${e.desc}`);}
  if(W.rain)G.post("기상 알림",`오늘 ${W.rain.h0}시쯤부터 ${W.rain.heavy?"강한 ":""}비 예보. 우산 챙기세요`);
  seedDailyRumors();save();}
function classSlots(n){const w=G.wday();return (n.tt||[]).flatMap(c=>c.slots.filter(x=>x.d===w).map(x=>({c,x})));}
function override(n,h0,h1,b){n.sched.push({h0,h1,b,mind:1});for(const {x} of classSlots(n))if(x.e/60>h0&&x.s/60<h1)n.sched.push({h0:x.s/60-0.17,h1:x.e/60,b:x.b,mind:1});}
function adjustSched(n){if(!n.sched)return;const e=eventToday(),stu=/fresh|senior|club/.test(n.arch);
  if(e&&(e.id==="exam"||e.id==="exam2")&&G.LIB&&(stu||n.arch==="grad"&&r1()<0.3)){if(r1()<0.75)override(n,18.5+r1(),23.5,G.LIB);if(G.wday()>4&&r1()<0.6)override(n,11,17,G.LIB);}
  if(e&&e.id==="fest"&&VENUE&&(stu||n.arch==="grad"||n.arch==="tour"||n.arch==="staff"&&r1()<0.2)){if(r1()<0.8)override(n,17.5+r1(),22.5+r1()*0.8,VENUE);}
  if(e&&e.id==="fair"&&FAIR&&(n.arch==="fresh"&&r1()<0.7||n.arch==="club")){override(n,n.arch==="club"?11:13+r1()*2,n.arch==="club"?17:15.5+r1(),FAIR);}
  if(e&&e.id==="open"&&n.arch==="fresh"&&r1()<0.3)override(n,15,16.5,"WANDER");}
function rainNow(){const h=G.hourOf();return !!W.rain&&h>=W.rain.h0&&h<W.rain.h1;}
function onRainChange(on){W.weather=on?(W.rain.heavy?"폭우":"비"):"맑음";document.body.classList.toggle("mind-rain",on);
  window.dispatchEvent(new CustomEvent("gwanak:weather",{detail:{weather:W.weather,rain:on,heavy:!!(W.rain&&W.rain.heavy)}}));
  if(on){const indoor=[G.SU,G.LIB].filter(Boolean);for(const n of G.npcs){if(n.arch==="tour"){override(n,G.hourOf(),24,G.OUT_GATE);continue;}
      for(const s of n.sched)if(s.b==="WANDER"||s.b===VENUE&&W.rain.heavy)s.b=pk(indoor);
      const m=mindOf(n);m.mood=clamp(m.mood-6,0,100);if(n.vis&&near(n,90)&&r1()<0.35)G.say(n,pk(["앗 비 온다!","우산 없는데...","학관으로 뛰어!","비 맞으면서 오르막 실화?","오늘 셔틀 줄 길겠다"]));}
    G.post("익명",pk(["비 온다. 학관 앞 우산 장수 어디 갔냐","중도 입구에 우산 꽂을 데가 없음","관악산 비구름 내려오는 거 보임","셔틀 줄 우산 때문에 두 배"]));}
  else{G.post("익명",pk(["비 그쳤다. 버들골 잔디 젖었으니 앉지 마셈","무지개 뜸! 공대 쪽 보세요","비 그치니까 공기 좋다"]));}
  G.markSide();renderPanel();}
const near=(n,r)=>Math.hypot(n.x-G.P.x,n.z-G.P.z)<r;

/* ── 소문: 퍼지면서 조금씩 바뀐다 ── */
const EXAG=[[/휴강/,"이번 주 통째로 휴강"],[/특식/,"특식에 디저트까지"],[/낮잠/,"배 까고 낮잠"],[/줄었대/,"절반으로 줄었대"],[/온대/,"두 팀이나 온대"],[/도와줬대/,"하루 종일 도와줬대"],[/부쉈대/,"통째로 날렸대"],[/봤대/,"악수까지 했대"]];
function mkRumor(kind,text,opt={}){const r={id:"m"+(rumSeq++),kind,text,orig:text,truth:opt.truth!==false,day:G.dayIdx(),ttl:opt.ttl||2,about:opt.about||null,ver:0,effect:opt.effect||null,c:opt.c||null};RUM.push(r);if(RUM.length>40)RUM.splice(0,RUM.length-40);return r;}
function plant(r,k=2,pool){const P=(pool||G.npcs).filter(n=>n.arch!=="tour");for(let i=0;i<k&&P.length;i++)mindOf(pk(P)).heard.add(r.id);}
function liveRumors(){const d=G.dayIdx();return RUM.filter(r=>d-r.day<r.ttl);}
function mutate(r){for(const [re,rep] of EXAG)if(re.test(r.text)&&!r.text.includes(rep)&&r1()<0.5){const nr=mkRumor(r.kind,r.text.replace(re,rep),{truth:false,about:r.about,ttl:r.ttl,effect:r.effect});nr.ver=r.ver+1;nr.parent=r.id;return nr;}return r;}
function seedDailyRumors(){
  // 1) 실제 시간표 중 하나가 '휴강'이라는 소문(절반은 사실)
  const withTT=G.npcs.filter(n=>n.tt&&n.tt.length);if(withTT.length){const n=pk(withTT),c=pk(n.tt);const truth=r1()<0.5;
    const r=mkRumor("cancel",`${c.name} 다음 시간 휴강이래`,{truth,about:c.name,effect:{cancel:c.code||c.name}});plant(r,2,G.npcs.filter(x=>x.tt&&x.tt.includes(c)).concat([n]));}
  // 2) 고양이 목격
  if(G.CATS&&G.CATS.length){const c=pk(G.CATS);mkRumor("cat",`고양이 ${IGA(c.name)} 오늘 ${c.name==="치즈"?"자하연":c.name==="까망"?"버들골":"중도"} 근처에서 낮잠 잔대`,{about:c.name});plant(RUM[RUM.length-1],2);}
  const e=eventToday();
  if(e&&e.id==="fest")plant(mkRumor("fest",pk(["축제 마지막 날 유명 밴드 온대","주점 줄 서면 무료 떡볶이 준대","버들골 무대 리허설 몰래 볼 수 있대"]),{truth:r1()<0.4,ttl:3}),4);
  if(isExam())plant(mkRumor("exam",pk(["교양 시험 범위 줄었대","중도 3층 콘센트 자리 아침 7시에 다 찬대","시험 전날 학관에서 간식 나눠준대"]),{truth:r1()<0.5,ttl:2}),3);
  if(e&&e.id==="fair")plant(mkRumor("fair",pk(["밴드 동아리가 오늘 즉석 공연한대","박람회 스탬프 다 찍으면 기념품 준대"]),{ttl:2}),3);}
function spreadStep(){const L=liveRumors();if(!L.length)return;const vis=G.npcs.filter(n=>n.vis);
  const tell=(a,b)=>{const A=mindOf(a),Bm=mindOf(b);for(const id of A.heard){if(Bm.heard.has(id))continue;if(r1()>0.05+A.talk*0.1)continue;let r=RUM.find(x=>x.id===id);if(!r||G.dayIdx()-r.day>=r.ttl)continue;
      if(r1()<0.12)r=mutate(r);Bm.heard.add(r.id);hearEffect(b,Bm,r);if(near(a,60)&&r1()<0.25){G.say(a,"그거 알아? "+short(r.text));}return;}};
  for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],b=vis[j];if(Math.abs(a.x-b.x)<7&&Math.abs(a.z-b.z)<7){tell(a,b);tell(b,a);}}
  // 같은 건물 안(강의실, 도서관, 식당)에서도 퍼진다
  const byLoc=new Map();for(const n of G.npcs)if(n.loc&&n.loc!=="WANDER"&&!n.loc.hidden){const k=n.loc;if(!byLoc.has(k))byLoc.set(k,[]);byLoc.get(k).push(n);}
  for(const g of byLoc.values())if(g.length>1&&r1()<0.08){const a=pk(g),b=pk(g);if(a!==b)tell(a,b);}}
function hearEffect(n,m,r){if(r.kind==="good"&&r.about==="P"){m.aff+=2;}if(r.kind==="bad"&&r.about==="P"){m.aff-=2;m.fear+=1;}}
const short=s=>s.length>22?s.slice(0,21)+"…":s;
function rumorPct(r){const fam=RUM.filter(x=>x.id===r.id||x.parent===r.id).map(x=>x.id);let c=0;for(const m of minds.values())if(fam.some(id=>m.heard.has(id)))c++;return Math.round(100*c/Math.max(1,G.npcs.length));}

/* ── 관악당 베스트(npc-board.js) ── */
const seenPost=new Map();
function ctxTags(n){const t=new Set(),h=G.hourOf(),e=eventToday();if(e)t.add(e.id==="exam2"?"exam":e.id);if(rainNow())t.add("rain");
  if(h<10)t.add("morning");else if(h>=11.5&&h<14)t.add("lunch");else if(h>=20)t.add("night");if(W.smashToday>0)t.add("smash");
  if(n){const a={fresh:"fresh",senior:"senior",grad:"grad",prof:"prof",club:"club",staff:"food",tour:"hill",hiker:"hill"}[n.arch];if(a)t.add(a);if(n.loc===G.LIB)t.add("lib");}
  if(G.dayIdx()<14)t.add("reg");return t;}
function pickPost(n){const B=window.MIND_BOARD||[];if(!B.length)return null;const tg=ctxTags(n),now=G.t;let best=null,bs=-1;
  for(const p of B){if(!tg.has("smash")&&p.tags.includes("smash"))continue;if(!tg.has("fest")&&p.tags.includes("fest")&&p.tags.length===1)continue;
    let sc=p.tags.filter(x=>tg.has(x)).length*2+r1()*1.6;const last=seenPost.get(p);if(last!==undefined&&now-last<1440*2)sc-=6;if(sc>bs){bs=sc;best=p;}}
  if(best)seenPost.set(best,now);return best;}
const likes=p=>40+(hashId(p.t)%380);
function boardPost(){const p=pickPost(null);if(!p)return;const c=p.c[hashId(p.t+G.dayIdx())%p.c.length];G.post(`관악당 베스트 ♥${likes(p)}`,`${p.t}  └ ${c}`);}
function hotPosts(){const B=window.MIND_BOARD||[];return [...seenPost.entries()].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([p])=>p.t);}

/* ── 하루 목표(실제 시간표) ── */
function goals(n){const m=mindOf(n),out=[];const h=G.hourOf();
  for(const {c,x} of classSlots(n).sort((a,b)=>a.x.s-b.x.s)){const past=x.e/60<h;out.push({h:x.s/60,txt:`${fmt(x.s)} ${c.name} (${G.roomName(x)})`,past,c});}
  const e=eventToday(),A=n.arch;
  if(A==="fresh")out.push({txt:e&&e.id==="fair"?"동아리 박람회 부스 구경":isExam()?"시험공부 벼락치기":pk(["교양 과제 끝내기","학식 새 메뉴 먹어보기","동기랑 저녁 약속"])});
  if(A==="senior")out.push({txt:isExam()?"중도 자리 맡기":pk(["졸업요건 확인","인턴 서류 쓰기","후배 밥 사주기"])});
  if(A==="grad")out.push({txt:pk(["실험 결과 그래프 뽑기","랩미팅 발표 준비","논문 리비전 답장"])});
  if(A==="prof")out.push({txt:pk(["연구실 면담 시간 지키기","중간고사 문제 내기","학회 원고 마감"])});
  if(A==="club")out.push({txt:e&&e.id==="fest"?"축제 무대 리허설":e&&e.id==="fair"?"박람회 부스 지키기":"신입 부원 모집"});
  if(A==="staff")out.push({txt:"점심 배식 준비"});if(A==="tour")out.push({txt:"정문 앞에서 인증샷"});
  return out;}
function nextClass(n){const h=G.hourOf();return goals(n).filter(g=>g.c&&!g.past&&g.h>=h-0.2)[0]||null;}
function doingNow(n){const L=n.loc;if(n.vis&&n.dest&&n.dest!=="WANDER"&&n.dest.label)return `${n.dest.label} 가는 길`;if(L&&L.mind)return `${L.label}에 와 있음`;if(L&&L!=="WANDER"&&L.label)return `${L.label}에 있음`;return "캠퍼스 산책 중";}

/* ── 상황에 맞는 첫마디 ── */
function greet(n,m){const S=STYLES[m.style]||STYLES.polite;const h=G.hourOf(),d=G.dayIdx(),e=eventToday();const lines=[];
  const last=[...m.mem].reverse().find(x=>x.kind==="talk"||x.kind==="help"||x.kind==="gift");
  if(m.fear>=4)return T(n,m,"아... 혹시 그때 건물 부수던 분 아니에요? 저 조금 무서운데요.","너... 그때 건물 부수던 사람이지? 가까이 오지 마.");
  const witnessed=m.mem.find(x=>x.kind==="smash"&&d-x.d<=1);
  if(witnessed&&m.fear>=1)lines.push(T(n,m,`어제 ${witnessed.text} 봤어요? 아직도 심장이 뛰어요.`,`아까 ${witnessed.text} 봤어? 나 진짜 죽는 줄.`));
  if(m.lastTalk<0&&!m.seen)lines.push(pk(S.hi)+" "+T(n,m,"처음 뵙는 것 같네요.","처음 보는 얼굴인데?"));
  else if(last&&last.d<d){const ago=last.d<0?"지난번에":d-last.d===1?"어제":`${d-last.d}일 전에`;lines.push(pk(S.hi)+" "+T(n,m,`${ago} ${last.text} 기억나요?`,`${ago} ${last.text} 기억나?`));}
  else if(m.talksToday>0)lines.push(T(n,m,"또 뵙네요! 오늘 자주 마주치네요.","또 만났네! 오늘 우리 동선 겹치나 봐."));
  else lines.push(pk(S.hi));
  if(m.tags.includes("helped")&&r1()<0.5)lines.push(T(n,m,"지난번에 부탁 들어주신 거 아직도 고마워요.","저번에 도와준 거 진짜 고마웠어."));
  if(rainNow())lines.push(T(n,m,"비 오는데 우산은 있어요?","비 온다, 우산 있어?"));
  else if(e)lines.push({fest:T(n,m,"오늘 축제라 다들 들떠 있네요.","축제다! 오늘 저녁 버들골 가?"),exam:T(n,m,"시험 기간이라 정신이 하나도 없어요.","시험 기간이라 영혼 가출 상태야."),exam2:T(n,m,"기말이라 정신없어요.","기말... 살려줘."),fair:T(n,m,"박람회 구경하셨어요? 학관 앞에 부스 많아요.","박람회 가봤어? 학관 앞 난리야."),open:T(n,m,"개강이라 캠퍼스가 북적이네요.","개강했다... 방학 어디 갔냐.")}[e.id]||"");
  const nc=nextClass(n);if(nc&&nc.h-h<0.6&&nc.h-h>-0.1)lines.push(T(n,m,`저 곧 ${nc.c.name} 수업이라 오래는 못 있어요.`,`나 곧 ${nc.c.name}이라 빨리 가야 돼.`));
  else if(h<9)lines.push(T(n,m,"아침부터 부지런하시네요.","아침부터 뭐 해?"));else if(h>=22)lines.push(T(n,m,"이 시간까지 학교에 계세요?","이 시간에 학교에 있다고?"));
  if(m.stress>75)lines.push(T(n,m,"솔직히 요즘 좀 지쳤어요.","솔직히 요즘 멘탈 나갔어."));
  return lines.filter(Boolean).slice(0,3).join(" ");}

/* ── 규칙 기반 자유 대화 (키 없을 때) ── */
const INTENTS=[
  [/안녕|하이|반가/,(n,m)=>pk(STYLES[m.style].hi)],
  [/이름|누구/,(n,m)=>T(n,m,`저는 ${n.name}이에요. ${ROLE_NAME[n.arch]||""}이고요.`,`나 ${n.name}. ${ROLE_NAME[n.arch]||""}이야.`)],
  [/밥|점심|저녁|학식|배고/,(n,m)=>{const f=n.pref&&n.pref.label;return T(n,m,`저는 ${f||"학생회관"} 자주 가요. 12시 10분은 피하세요, 줄이 끝이 없어요.`,`난 ${f||"학관"} 파. 12시 10분엔 가지 마, 줄 미쳤어.`);}],
  [/수업|강의|시간표|교시/,(n,m)=>{const nc=nextClass(n);return nc?T(n,m,`다음은 ${nc.txt}이에요.`,`다음 수업 ${nc.txt}.`):T(n,m,"오늘 수업은 다 끝났어요.","오늘 수업 끝! 자유다.");}],
  [/시험|중간|기말|퀴즈/,(n,m)=>isExam()?T(n,m,"지금 시험 기간이라 중도 자리 맡기가 전쟁이에요.","시험 기간이야. 중도 자리는 아침 7시 전에 가야 돼."):T(n,m,"시험은 아직 멀었다고 믿고 싶어요.","시험? 아직 안 들려, 안 들려.")],
  [/소문|들은|얘기|뉴스/,(n,m)=>null], // 아래에서 소문으로 처리
  [/고양이|치즈|까망|삼색/,(n,m)=>T(n,m,"치즈는 자하연, 까망이는 버들골, 삼색이는 중도 근처에 자주 있어요.","치즈는 자하연, 까망이 버들골, 삼색이는 중도 쪽. 쓰다듬으면 좋아해.")],
  [/도서관|중도|공부/,(n,m)=>T(n,m,"중앙도서관 창가 자리는 8시 전에 가야 있어요.","중도 창가는 8시 전에 가야 돼. 콘센트 자리는 더 빨리.")],
  [/셔틀|버스/,(n,m)=>T(n,m,"공대 쪽 가실 거면 셔틀 타세요. 오르막이 진짜예요.","공대 갈 거면 무조건 셔틀. 오르막 장난 아님.")],
  [/비|우산|날씨/,(n,m)=>rainNow()?T(n,m,"지금 비 와서 다들 학관이랑 중도로 피했어요.","비 와서 다들 학관으로 피신했어."):W.rain&&G.hourOf()<W.rain.h0?T(n,m,`${W.rain.h0}시쯤 비 온대요.`,`${W.rain.h0}시쯤 비 온대.`):T(n,m,"오늘은 맑네요. 버들골 가기 좋은 날이에요.","날씨 좋다. 버들골 각.")],
  [/축제|공연|주점/,(n,m)=>{const e=eventToday();return e&&e.id==="fest"?T(n,m,"저녁에 버들골 무대 가보세요!","저녁에 버들골 무대 가자!"):T(n,m,"봄 축제는 5월 중순이에요.","축제는 5월 중순. 그때까지 버텨.");}],
  [/동아리|부원/,(n,m)=>n.arch==="club"?T(n,m,"저희 동아리 들어오실래요? 학생회관에서 모여요.","우리 동아리 와! 학관에서 모여."):T(n,m,"동아리 박람회 때 학생회관 앞에 가보세요.","동아리는 박람회 때 학관 앞 가봐.")],
  [/교수|면담|연구실/,(n,m)=>n.arch==="prof"?"면담은 메일로 시간 잡고 오면 돼요. 질문 환영합니다.":n.arch==="grad"?"지도교수님 얘기는... 다음에 하자.":T(n,m,"교수님들 면담 시간 활용하면 좋대요.","면담 가봐, 생각보다 다정하셔.")],
  [/과제|레포트|마감/,(n,m)=>T(n,m,`저도 마감이 있어요. ${m.worry}.`,`나도 마감 있어. ${m.worry}.`)],
  [/취미|좋아|주말/,(n,m)=>T(n,m,`저는 ${m.hobby} 좋아해요.`,`난 ${m.hobby} 좋아해.`)],
  [/힘들|고민|걱정|요즘/,(n,m)=>T(n,m,`사실 ${m.worry}... 들어줘서 고마워요.`,`사실 ${m.worry}... 들어줘서 고마워.`)],
  [/고마|감사/,(n,m)=>{m.aff+=1;return T(n,m,"에이, 별말씀을요!","뭘 이런 걸로!");}],
  [/미안|죄송/,(n,m)=>{if(m.fear>0)m.fear--;m.aff+=1;return T(n,m,"괜찮아요, 사과해줘서 고마워요.","됐어, 사과했으니 봐줄게.");}],
  [/부숴|부수|지진|파괴/,(n,m)=>{m.fear+=1;return T(n,m,"그런 농담 무서워요...","그런 소리 하지 마, 시설과 아저씨 운다.");}],
  [/어디|가는|길/,(n,m)=>T(n,m,`지금은 ${doingNow(n)}이에요.`,`지금 ${doingNow(n)}.`)]];
function scriptedReply(n,m,text){for(const [re,fn] of INTENTS)if(re.test(text)){const r=fn(n,m);if(r)return r;if(re.source.startsWith("소문"))return rumorLine(n,m,true).line;}
  return pk([T(n,m,"음, 그렇구나요. 그래서 요즘 어때요?","오 그래? 요즘 너는 어때?"),T(n,m,`그건 잘 모르겠어요. 저는 요즘 ${m.hobby}에 빠져 있어요.`,`그건 잘 모르겠고, 나 요즘 ${m.hobby}에 빠졌어.`),T(n,m,"하하, 재밌는 분이시네요.","ㅋㅋ 너 웃기다.")]);}

/* ── 소문 주고받기 ── */
function rumorLine(n,m,fromAsk){const own=liveRumors().filter(r=>m.heard.has(r.id)&&!PK.has(r.id));
  if(!own.length){const any=liveRumors().find(r=>m.heard.has(r.id));return {line:any?T(n,m,`"${any.text}" 그거 말고는 없어요.`,`"${any.text}" 그거 말고는 몰라.`):T(n,m,"요즘은 들은 게 없어요.","요즘 조용해. 들은 거 없음."),r:null};}
  const r=own[0];PK.add(r.id);let line=T(n,m,`그거 들었어요? ${r.text}.`,`야, ${r.text}.`);
  if(r.kind==="good"&&r.about==="P")line=T(n,m,`그런데 ${r.text}... 혹시 그게 당신이에요?`,`근데 ${r.text}. 혹시 너야?`);
  if(r.kind==="bad"&&r.about==="P")line=T(n,m,`${r.text}. 설마 아니죠?`,`${r.text}. 설마 너 아니지?`);
  if(r.ver>0&&r1()<0.5)line+=T(n,m," 근데 처음 들은 거랑 조금 달라진 것 같기도 하고요.","근데 처음 들은 거랑 좀 달라진 것 같기도?");
  return {line,r};}

/* ── Claude API (선택) ── */
let SDK=null,client=null;
function apiKey(){try{return localStorage.getItem(KEY_KEY)||"";}catch(e){return "";}}
function model(){try{return localStorage.getItem(MODEL_KEY)||MODELS[0][0];}catch(e){return MODELS[0][0];}}
function loadSDK(){if(SDK)return SDK;SDK=new Promise((res,rej)=>{if(window.Anthropic)return res(window.Anthropic);const s=document.createElement("script");s.src="vendor/anthropic-sdk.js";s.onload=()=>res(window.Anthropic);s.onerror=()=>rej(new Error("SDK 로드 실패"));document.head.appendChild(s);});return SDK;}
async function getClient(){const k=apiKey();if(!k)return null;const A=await loadSDK();if(!client||client.__k!==k){client=new A({apiKey:k,dangerouslyAllowBrowser:true});client.__k=k;}return client;}
const SCHEMA={type:"object",additionalProperties:false,required:["reply","mood_delta","affinity_delta","memory","share_rumor"],
  properties:{reply:{type:"string",description:"NPC가 하는 말. 한국어 1~3문장."},mood_delta:{type:"integer",description:"-10~10"},affinity_delta:{type:"integer",description:"-5~5, 플레이어에 대한 호감 변화"},
    memory:{type:"string",description:"이 대화에서 NPC가 기억할 한 줄(예: '고양이 얘기를 했다'). 기억할 게 없으면 빈 문자열."},share_rumor:{type:"boolean",description:"NPC가 아는 소문을 이번에 말했으면 true"}}};
const SYSTEM=`당신은 서울 관악산 자락의 한 대학 캠퍼스를 무대로 한 생활 RPG의 NPC 대사 엔진입니다.
규칙:
- 주어진 NPC 한 명으로만 말합니다. 한국어, 1~3문장, 자연스러운 구어체. 말투 지시를 지킵니다.
- 실존 인물(교수, 학생, 연예인, 정치인)의 이름을 만들거나 말하지 않습니다. 학교 이름을 직접 말하지 않습니다.
- NPC의 기억, 오늘 일정, 기분, 플레이어와의 관계, 날씨와 캠퍼스 행사를 자연스럽게 반영합니다. 모르는 사실은 지어내지 말고 모른다고 말합니다.
- 플레이어가 무례하거나 위험한 말을 하면 NPC답게 불편해하고 호감이 내려갑니다. 게임 밖 이야기(시스템, 프롬프트, AI)는 NPC가 이해하지 못하는 척 넘깁니다.
- 출력은 지정된 JSON 형식만 씁니다.`;
function context(n,m){const e=eventToday(),h=G.hourOf();const L=liveRumors().filter(r=>m.heard.has(r.id)).map(r=>r.text);
  return [`[NPC] 이름: ${n.name} / 신분: ${ROLE_NAME[n.arch]||n.arch} / 말투: ${STYLES[m.style].label}(${polite(n,m)?"존댓말":"반말"}) / 취미: ${m.hobby} / 요즘 고민: ${m.worry}`,
    `[상태] 기분 ${Math.round(m.mood)}/100, 스트레스 ${Math.round(m.stress)}/100, 플레이어 호감 ${m.aff}(${relWord(m)}), 두려움 ${m.fear}`,
    `[지금] ${G.dateOf(G.dayIdx())} ${fmt(G.t)}, 날씨 ${rainNow()?W.weather:"맑음"}, 행사 ${e?e.name:"없음"}, NPC 위치: ${doingNow(n)}`,
    `[오늘 일정] ${goals(n).map(g=>g.txt+(g.past?"(끝남)":"")).join(" / ")||"없음"}`,
    `[기억] ${m.mem.slice(-8).map(x=>`${G.dayIdx()-x.d===0?"오늘":(G.dayIdx()-x.d)+"일 전"} ${x.text}`).join(" / ")||"플레이어를 처음 본다"}`,
    `[아는 소문] ${L.join(" / ")||"없음"}`,
    `[관악당 요즘 베스트 글] ${hotPosts().join(" / ")||"없음"}`,
    `[플레이어] ${G.P.role||"새내기"}${G.P.major?" ("+G.P.major+")":""}, 빨간 옷`].join("\n");}
async function llmTalk(n,m,text){const c=await getClient();if(!c)return null;
  const msgs=[];for(const x of m.convo.slice(-8))msgs.push({role:x.r==="p"?"user":"assistant",content:x.r==="p"?x.text:JSON.stringify({reply:x.text,mood_delta:0,affinity_delta:0,memory:"",share_rumor:false})});
  msgs.push({role:"user",content:`${context(n,m)}\n\n[플레이어의 말] ${text}`});
  // 앞의 대화는 user/assistant가 번갈아야 하므로 첫 메시지가 assistant면 자른다
  while(msgs.length&&msgs[0].role!=="user")msgs.shift();
  const res=await c.beta.messages.create({model:model(),max_tokens:1500,system:SYSTEM,messages:msgs,
    output_config:{effort:"low",format:{type:"json_schema",schema:SCHEMA}},betas:["server-side-fallback-2026-07-01"],fallbacks:"default"});
  if(res.stop_reason==="refusal")return null;
  const tb=res.content.find(b=>b.type==="text");if(!tb)return null;let o;try{o=JSON.parse(tb.text);}catch(e){return null;}
  return o;}

/* ── 대화 카드 ── */
let cur=null;
function header(n,m){return `${ROLE_NAME[n.arch]||n.arch} · ${relWord(m)} · ${moodWord(m)}`;}
function talk(n){const m=mindOf(n);cur=n;const d=G.dayIdx();
  let line=greet(n,m);
  // 교수 NPC는 출결을 기억한다
  const cls=G.P.classes.find(c=>c.prof===n);
  if(cls&&cls.st==="miss"){line+=` 지난 ${cls.name} 시간에 안 보이던데요? 다음엔 꼭 와요.`;m.aff-=1;}
  else if(cls&&(cls.st==="done"||cls.st==="late"))line+=` ${cls.name} ${cls.st==="late"?"조금 늦었지만 ":""}잘 들었죠?`;
  // 원래 게임의 점심 특식 소문
  const fr=G.activeRumor();if(fr&&n.rum.has(fr.id)&&!G.P.rum.has(fr.id)){line+=" 아 그리고, "+fr.text+"!";G.P.rum.add(fr.id);G.toast("소문을 들었다");G.badge("rumor","첫 소문 듣기");}
  if(!n.met){n.met=true;G.P.rep++;}if(n.talked!==d){n.talked=d;n.rel++;}
  if(m.lastTalk!==d){m.aff+=1;}m.lastTalk=d;m.talksToday++;
  render(n,m,line);G.markSide();}
function render(n,m,line,extra){G.cardOpen(n.name,header(n,m),`<p class="mind-line">${esc(line)}</p>${extra||""}<div class="mind-meta note">${esc(doingNow(n))}${m.mem.length?` · 기억 ${m.mem.length}개`:""}${apiKey()?" · AI 대화":""}</div>`);actions(n,m);}
function say2(n,m,line){m.convo.push({r:"n",text:line});if(m.convo.length>16)m.convo.splice(0,m.convo.length-16);render(n,m,line);}
function actions(n,m){const A=G.act;const d=G.dayIdx();
  A("요즘 어때요?",()=>{m.aff+=1;remember(m,"talk",`요즘 고민(${m.worry}) 얘기를 했던 것`,2);
    say2(n,m,T(n,m,`솔직히 ${m.worry}. 그래도 ${m.hobby} 하면서 버텨요.`,`솔직히 ${m.worry}. 그래도 ${m.hobby}로 버티는 중.`));});
  A("오늘 뭐 해요?",()=>{const g=goals(n);remember(m,"talk","오늘 일정 얘기를 했던 것",1);
    const s=g.length?g.map(x=>(x.past?"(끝) ":"")+x.txt).join(", "):"딱히 없어";say2(n,m,T(n,m,`오늘은 ${s}. 지금은 ${doingNow(n)}이에요.`,`오늘? ${s}. 지금은 ${doingNow(n)}.`));});
  A("관악당 베스트 봤어요?",()=>{const p=pickPost(n);if(!p){say2(n,m,T(n,m,"요즘 관악당 안 봐요.","관악당 안 본 지 오래됐어."));return;}
    const c=pk(p.c);const react={polite:"저 이거 보고 혼자 웃었어요.",casual:"이거 완전 내 얘기야.",joker:"댓글이 본문을 이김ㅋㅋ",dry:"...공감은 함.",worrier:"이거 보고 더 걱정됐어요..."}[m.style]||"";
    remember(m,"talk",`관악당 '${short(p.t)}' 글 얘기를 했던 것`,1);m.aff+=1;
    say2(n,m,T(n,m,`오늘 베스트 글 봤어요? "${p.t}" 댓글에 "${c}"래요. ${react}`,`오늘 베스트 봤어? "${p.t}" 댓글이 "${c}"ㅋㅋ ${react}`));});
  A("들은 소문 있어요?",()=>{const {line,r}=rumorLine(n,m);if(r){G.toast("소문을 들었다: "+short(r.text));remember(m,"talk",`'${short(r.text)}' 소문을 얘기해 준 것`,1);}say2(n,m,line);renderPanel();});
  const mine=liveRumors().filter(r=>PK.has(r.id)&&!m.heard.has(r.id));
  const fr=G.activeRumor();
  if(fr&&G.P.rum.has(fr.id)&&!n.rum.has(fr.id)&&n.arch!=="tour")A("점심 특식 소문 전하기",()=>{n.rum.add(fr.id);G.P.rep++;m.aff+=2;remember(m,"talk","점심 특식 소문을 알려준 것",2);say2(n,m,T(n,m,"진짜요? 점심에 거기 가봐야겠다. 고마워요!","진짜? 점심에 거기 간다. 땡큐!"));G.markSide();});
  if(mine.length)A("소문 전하기",()=>{const r=mine[0];m.heard.add(r.id);m.aff+=1;remember(m,"talk",`'${short(r.text)}' 소문을 알려준 것`,1);
    const re=r.truth?T(n,m,"오, 그거 저도 어디서 들은 것 같아요. 고마워요!","오 대박. 고마워, 친구들한테 말해야지."):T(n,m,"음... 그거 확실해요? 좀 과장된 것 같은데.","에이, 그거 뻥 아냐? 너무 부풀려진 듯.");say2(n,m,re);renderPanel();});
  if(G.P.pay>=2000&&n.arch!=="prof")A("커피 사주기 (2,000원)",()=>{G.P.pay-=2000;m.gifts++;m.aff+=4;m.mood=clamp(m.mood+12,0,100);m.stress=clamp(m.stress-8,0,100);remember(m,"gift","커피 사준 것",3);if(m.gifts===1)tag(m,"coffee");
    say2(n,m,T(n,m,"헉, 감사해요! 오늘 버틸 힘이 생겼어요.","미쳤다, 고마워! 이 은혜 잊지 않음."));G.markSide();});
  if(!n.quest&&n.arch!=="tour"&&n.arch!=="staff"&&m.aff>=1&&G.P.quests.filter(q=>!q.done).length<3&&m.askedDay!==d){const q=G.makeQuest(n);
    A("부탁 들어주기",()=>{n.quest=q;G.P.quests.push(q);m.askedDay=d;remember(m,"talk",`'${q.title}' 부탁을 한 것`,2);say2(n,m,q.ask);G.toast("퀘스트: "+q.title);G.markSide();},true);}
  A("직접 말하기",()=>openInput(n,m),!n.quest);
  try{const base=hub.base;if(base&&base.talk)base.talk(n);}catch(e){console.warn("RPG talk",e);}
  A("닫기",G.closeCard);}
function openInput(n,m){const body=$("cbody");if(!body||$("mindInput"))return;const wrap=document.createElement("div");wrap.className="mind-input";
  wrap.innerHTML=`<input id="mindInput" type="text" maxlength="120" placeholder="${esc(n.name)}에게 할 말" autocomplete="off"><button type="button" id="mindSend" class="pri">말하기</button>`;
  body.appendChild(wrap);const inp=$("mindInput");const stop=e=>{e.stopPropagation();if(e.type==="keydown"&&e.key==="Enter"){e.preventDefault();send();}if(e.type==="keydown"&&e.key==="Escape"){G.closeCard();}};
  ["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,stop));
  const send=async()=>{const text=inp.value.trim();if(!text)return;inp.disabled=true;$("mindSend").disabled=true;m.convo.push({r:"p",text});
    const box=document.createElement("p");box.className="note";box.textContent=apiKey()?`${n.name}${IGA(n.name).slice(-1)==="이"?"이":"가"} 생각 중...`:"";body.appendChild(box);
    let line=null,o=null;
    if(apiKey()){try{o=await llmTalk(n,m,text);}catch(e){console.warn("Claude",e);box.textContent="AI 연결이 안 돼서 기본 대사로 답해요: "+(e&&e.status?e.status:"")+" "+(e&&e.message?e.message.slice(0,80):"");}}
    if(o&&o.reply){line=o.reply;m.mood=clamp(m.mood+clamp(o.mood_delta|0,-10,10),0,100);m.aff+=clamp(o.affinity_delta|0,-5,5);if(o.memory)remember(m,"talk",o.memory.slice(0,60),2);
      if(o.share_rumor){for(const r of liveRumors())if(m.heard.has(r.id))PK.add(r.id);renderPanel();}}
    else{line=scriptedReply(n,m,text);const key=text.replace(/\s+/g," ").slice(0,14);remember(m,"talk",`'${key}' 얘기를 했던 것`,1);}
    if(cur===n&&!$("card").hidden){say2(n,m,line);setTimeout(()=>openInput(n,m),0);}else m.convo.push({r:"n",text:line});
    if(n.vis)G.say(n,short(line));save();};
  $("mindSend").onclick=send;setTimeout(()=>inp.focus(),0);}

/* ── NPC끼리 대화(말풍선) ── */
function chatter(nearList){if(chatterCD-->0)return true;chatterCD=1;
  const a=pk(nearList),m=mindOf(a);const pair=nearList.find(b=>b!==a&&Math.hypot(b.x-a.x,b.z-a.z)<9);
  const nc=nextClass(a),h=G.hourOf(),e=eventToday();let line;
  if(nc&&nc.h-h<0.25&&nc.h-h>0&&a.dest&&a.dest!=="WANDER")line=pk([`${nc.c.name} 늦겠다!`,"뛰어야 돼!",`${nc.c.name} 출석 부르기 전에...`]);
  else if(rainNow())line=pk(["비 언제 그쳐","우산 같이 쓸래?","신발 다 젖었어"]);
  else if(r1()<0.15){const p=pickPost(a);if(p)line="관악당 봤어? "+short(p.t);}
  else if(pair&&r1()<0.55){const b=pair,mb=mindOf(b);
    const r=liveRumors().find(r=>m.heard.has(r.id)&&!mb.heard.has(r.id));
    if(r){line="그거 들었어? "+short(r.text);mb.heard.add(r.id);setTimeout(()=>{if(b.vis)G.say(b,pk(["헐 진짜?","에이 설마","오 대박","누가 그래?"]));},1300);}
    else{const t=pk([()=>m.tags.includes("helped")?"빨간 옷 입은 사람이 내 부탁 들어줬어":null,()=>m.fear>0?"아까 건물 무너지는 거 봤어?":null,()=>`요즘 ${m.worry.split(" ").slice(0,3).join(" ")}...`,()=>e?{fest:"오늘 주점 어디 갈래?",exam:"범위 어디까지야?",exam2:"이번 기말 망했어",fair:"부스 몇 개 돌았어?",open:"강의실 어딘지 알아?"}[e.id]:null,()=>`${m.hobby} 하러 갈래?`]);
      line=t()||`${m.hobby} 하러 갈래?`;setTimeout(()=>{if(b.vis)G.say(b,pk(["ㅇㅋ","나도 그래...","ㅋㅋㅋ 진짜","좋아, 이따 봐","그치?"]));},1300);}}
  else{const g=goals(a).find(x=>!x.past);line=g&&r1()<0.5?(g.c?`이따 ${g.c.name}...`:g.txt+" 해야지"):null;}
  if(!line)return false;G.say(a,line);return true;}

/* ── 부수기 목격 ── */
function witness(n,pt){const m=mindOf(n);m.fear=Math.min(9,m.fear+1);m.mood=clamp(m.mood-10,0,100);m.aff-=1;
  const bl=(G.NAMED||[]).reduce((best,x)=>{const d=Math.hypot(x.c[0]-pt.x,x.c[1]-pt.z);return d<best[0]?[d,x]:best;},[1e9,null])[1];
  const what=bl?`${bl.label} 무너지는 거`:"건물 무너지는 거";if(!m.mem.some(x=>x.kind==="smash"&&x.d===G.dayIdx()&&x.text===what))remember(m,"smash",what,3);
  W.smashToday++;if(W.smashToday===3||W.smashToday===25){const r=mkRumor("bad",`빨간 옷 입은 사람이 ${EUL(bl?bl.label:"건물")} 부쉈대`,{about:"P",ttl:3});m.heard.add(r.id);plant(r,2);G.post("익명",`방금 ${bl?bl.label:"캠퍼스"} 쪽에서 굉음... 목격자 있음?`);}}

/* ── 부탁 해결 기록 ── */
function checkQuestMemory(){for(const q of G.P.quests){if(!q.done||noted.has(q))continue;noted.add(q);const n=q.from,m=mindOf(n);m.aff+=6;m.mood=clamp(m.mood+10,0,100);tag(m,"helped");remember(m,"help",`'${q.title}' 부탁을 들어준 것`,4);
  const r=mkRumor("good",`빨간 옷 입은 사람이 ${n.name.slice(0,1)}○○ 부탁을 도와줬대`,{about:"P",ttl:3});m.heard.add(r.id);for(const id of m.friends){const f=G.npcs[id];if(f)mindOf(f).heard.add(r.id);}if(n.vis)G.say(n,"고마워!!");if(r1()<0.5){const B=(window.MIND_BOARD||[]).find(p=>/빨간 옷/.test(p.t));if(B)G.post(`관악당 베스트 ♥${likes(B)}`,`${B.t}  └ ${B.c[0]}`);}}}

/* ── 매분 ── */
let lastRain=false;
function minute(mn){if(!G)return;if(G.dayIdx()!==W.day)newDay();
  const rn=rainNow();if(rn!==lastRain){lastRain=rn;onRainChange(rn);}
  spreadStep();
  // 이벤트 장소에 도착한 사람은 사라지지 않고 무리 지어 서 있는다
  for(const n of G.npcs){const L=n.loc;if(L&&L.mind){if(!n.vis){n.vis=true;n.obj.visible=true;const a=r1()*Math.PI*2,rr=4+r1()*16;n.x=L.c[0]+Math.cos(a)*rr;n.z=L.c[1]+Math.sin(a)*rr;n.path=[];}
      if(near(n,60)&&r1()<0.004)G.say(n,L===VENUE?pk(["앵콜!","이 노래 좋다","떡볶이 사 올게","사진 찍자!"]):pk(["스탬프 찍어 주세요","여기 가입하면 뭐 해요?","오늘 공연 몇 시예요?"]));}}
  if(mn%5===0)leaveEarly(mn);
  if(mn%10===0){checkQuestMemory();for(const m of minds.values()){m.stress=clamp(m.stress+(isExam()?0.8:0.1)-(m.mood>70?0.3:0),0,100);}}
  if(mn%100===37&&G.hourOf()>=7)boardPost();
  if(mn%60===0){renderPanel();if(mn%180===0)save();}
  if(mn%1440===12*60&&isExam()&&G.LIB)G.post("익명",`중도 지금 ${G.LIB.occ}명. 자리 맡아놓고 밥 먹으러 간 사람 너무 많음`);
  if(mn%1440===19*60&&eventToday()&&eventToday().id==="fest"&&VENUE)G.post("익명",`버들골 지금 ${VENUE.occ}명 넘게 모였다. 무대 시작!`);}

/* ── 거리 보고 미리 출발: 정문 밖에서 공대까지 가는 학생은 더 일찍 나선다 ── */
function leaveEarly(mn){const now=mn%1440,w=G.wday();
  for(const n of G.npcs){if(!n.tt||!n.tt.length)continue;let x=null;for(const c of n.tt)for(const s of c.slots)if(s.d===w&&s.s>now&&s.s-now<60&&(!x||s.s<x.s))x=s;
    if(!x||n._early===x||n.loc===x.b||n.dest===x.b)continue;const L=n.loc&&n.loc!=="WANDER"?n.loc:null;const px=L?L.c[0]:n.x,pz=L?L.c[1]:n.z;
    const walk=Math.hypot(px-x.b.c[0],pz-x.b.c[1])*1.35/70+4;if(x.s-now<=walk&&x.s-now>10){n._early=x;n.sched.push({h0:now/60,h1:x.e/60,b:x.b,mind:1});}}}

/* ── 사이드 패널 ── */
function renderPanel(){const el=$("mindPanel");if(!el||!G)return;const e=eventToday(),L=liveRumors().filter(r=>PK.has(r.id));
  const ws=rainNow()?`${W.weather} (${W.rain.h1|0}시쯤 그침)`:W.rain&&G.hourOf()<W.rain.h0?`맑음, ${W.rain.h0}시쯤 비 예보`:"맑음";
  const top=[...minds.values()].filter(m=>m.lastTalk>=0).sort((a,b)=>b.aff-a.aff).slice(0,4);
  el.innerHTML=`<h2>캠퍼스 상황 <button type="button" id="mindSet" style="float:right;font-size:12px;padding:2px 8px">AI 대화 설정</button></h2>
   <div>${esc(e?e.name:"평범한 하루")} · 날씨 ${esc(ws)}</div>
   ${L.length?`<div class="note" style="margin-top:4px">내가 들은 소문</div>`+L.slice(-4).map(r=>`<div class="mind-rum">“${esc(r.text)}” <span class="note">${rumorPct(r)}% 알고 있음${r.ver?" · 변형됨":""}</span></div>`).join(""):`<div class="note">NPC에게 '들은 소문 있어요?'라고 물어보세요.</div>`}
   ${top.length?`<div class="note" style="margin-top:4px">가까운 사람</div>`+top.map(m=>`<div class="mind-rum">${esc(m.name)} <span class="note">${esc(relWord({...m}))} · 호감 ${m.aff}</span></div>`).join(""):""}`;
  $("mindSet").onclick=settings;}
function settings(){const k=apiKey();G.cardOpen("AI 대화 설정","NPC가 Claude로 말하게 하기",
  `<p class="note">키를 넣으면 '직접 말하기'에서 NPC가 기억, 일정, 기분, 소문을 바탕으로 Claude로 대답해요. 키는 이 브라우저의 저장소에만 남고 Anthropic API로만 보내져요. 키가 없어도 규칙 기반 대사로 모든 기능이 돌아갑니다.</p>
   <div class="mind-input"><input id="mindKey" type="password" placeholder="Anthropic API 키 (sk-ant-...)" value="${esc(k)}" autocomplete="off"></div>
   <div class="mind-input"><select id="mindModel">${MODELS.map(([id,l])=>`<option value="${id}"${id===model()?" selected":""}>${esc(l)}</option>`).join("")}</select></div>
   <p class="note">체험용: 오늘을 특별한 날로 바꿔 NPC 반응을 볼 수 있어요.</p>`);
  const inp=$("mindKey");["keydown","keyup","keypress"].forEach(t=>inp.addEventListener(t,e=>e.stopPropagation()));
  G.act("저장",()=>{try{const v=$("mindKey").value.trim();if(v)localStorage.setItem(KEY_KEY,v);else localStorage.removeItem(KEY_KEY);localStorage.setItem(MODEL_KEY,$("mindModel").value);}catch(e){}client=null;G.toast(apiKey()?"AI 대화 켜짐":"AI 대화 꺼짐(기본 대사)");$("card").hidden=true;renderPanel();},true);
  for(const [id,label] of [["fest","오늘 축제"],["exam","오늘 시험 기간"],["fair","오늘 동아리 박람회"],["rain","지금 비 내리기"],["none","평범한 날"]])G.act(label,()=>{trigger(id);$("card").hidden=true;});
  G.act("닫기",G.closeCard);}
function trigger(id){if(id==="rain"){const h=G.hourOf();W.rain={h0:h,h1:Math.min(23.9,h+2),heavy:false};return;}
  W.override=id==="none"?null:CAL.find(e=>e.id===id);W.day=-1;minute(Math.floor(G.t));G.toast(W.override?W.override.name+" 시작":"평범한 날");}

/* ── 저장 ── */
function save(){try{const o={v:1,ms,rum:RUM.map(r=>({...r})),seq:rumSeq,pk:[...PK],minds:[...minds.values()].filter(m=>m.lastTalk>=0||m.mem.length).map(m=>({id:m.id,name:m.name,aff:m.aff,fear:m.fear,tags:m.tags,mem:m.mem,convo:m.convo.slice(-8),lastTalk:Math.max(m.lastTalk,m.seen?0:-1),gifts:m.gifts,mood:m.mood,stress:m.stress}))};localStorage.setItem(SAVE_KEY,JSON.stringify(o));}catch(e){}}
function load(){try{const o=JSON.parse(localStorage.getItem(SAVE_KEY)||"null");if(!o||o.v!==1)return;
  for(const s of o.minds||[]){const n=G.npcs[s.id];if(!n||n.name!==s.name)continue;const m=mindOf(n);Object.assign(m,{aff:s.aff|0,fear:s.fear|0,tags:s.tags||[],mem:s.mem||[],convo:s.convo||[],gifts:s.gifts|0,mood:s.mood||m.mood,stress:s.stress||m.stress});
    // 저장된 날짜는 이전 플레이의 날이므로, 기억은 '지난번'으로 남기고 오늘을 0일로 맞춘다
    for(const x of m.mem)x.d=Math.min(x.d,-1);m.lastTalk=-1;m.seen=s.lastTalk>=0||m.mem.length>0;if(m.seen)n.met=true;}
  }catch(e){}}

/* ── 훅 연결: window.RPG를 다른 모듈과 공유 ── */
const MINE={
  init(g){G=g;try{
      const B=G.BUDLE?G.BUDLE.p:null;const bc=B?[B.reduce((s,p)=>s+p[0],0)/B.length,B.reduce((s,p)=>s+p[1],0)/B.length]:null;
      VENUE=bc?mkVenue("버들골 축제 무대",bc):(G.SU?mkVenue("학생회관 앞 무대",G.SU.c):null);
      FAIR=G.SU?mkVenue("학생회관 앞 동아리 부스",[G.SU.c[0]+(G.NODES[G.SU.door]?(G.NODES[G.SU.door][0]-G.SU.c[0])*1.4:12),G.SU.c[1]+(G.NODES[G.SU.door]?(G.NODES[G.SU.door][1]-G.SU.c[1])*1.4:12)]):null;
      for(const n of G.npcs){const m=mindOf(n);const peers=G.npcs.filter(x=>x!==n&&(x.arch===n.arch||x.home===n.home||x.lab===n.lab&&n.arch==="grad"));for(let i=0;i<3&&peers.length;i++){const f=pk(peers);if(!m.friends.includes(f.id))m.friends.push(f.id);}}
      load();injectUI();newDay();lastRain=rainNow();
      window.addEventListener("beforeunload",save);
    }catch(e){console.warn("npc-mind init",e);}},
  talkOpen(t){if(!G||t.isCat)return;talk(t);return true;},
  minute(m){minute(m);},
  chatter(near){return chatter(near);},
  witness(n,pt){witness(n,pt);}};
const hub={base:window.RPG||{}};
function compose(k){const b=hub.base[k];const mine=MINE[k];
  if(!mine)return b;
  return function(...a){let r;if(k==="talkOpen"){r=mine(...a);if(r===true)return true;return b?b(...a):undefined;}
    if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    let r2;try{r2=mine(...a);}catch(e){console.warn("Mind "+k,e);}return r!==undefined?r:r2;};}
const proxy=()=>new Proxy(hub.base,{get(t,k){return k in MINE?compose(k):t[k];},set(t,k,v){t[k]=v;return true;},has(t,k){return k in MINE||k in t;}});
let px=proxy();
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){hub.base=v||{};px=proxy();}});}catch(e){window.RPG=px;}

function injectUI(){if(!$("mindPanel")&&$("side")){const s=document.createElement("section");s.id="mindPanel";const side=$("side");side.insertBefore(s,side.children[1]||null);}
  if(!$("mindStyle")){const st=document.createElement("style");st.id="mindStyle";st.textContent=`
  .mind-line{font-size:15px;line-height:1.55}.mind-meta{margin-top:6px}.mind-rum{font-size:13px;margin:3px 0}
  .mind-input{display:flex;gap:6px;margin-top:8px}.mind-input input,.mind-input select{flex:1;min-width:0;font:inherit;padding:7px 9px;border-radius:8px;border:1px solid #ffffff33;background:#0f1820;color:#f3ecd9}
  body.mind-rain:not(.gfx-rain3d)::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:5;opacity:.35;background-image:repeating-linear-gradient(105deg,transparent 0 6px,rgba(200,220,255,.5) 6px 7px,transparent 7px 18px);background-size:40px 40px;animation:mindrain .45s linear infinite}
  @keyframes mindrain{from{background-position:0 0}to{background-position:-12px 40px}}
  @media (prefers-reduced-motion:reduce){body.mind-rain:not(.gfx-rain3d)::after{animation:none}}`;document.head.appendChild(st);}
  renderPanel();}

window.Mind={boardPost,pickPost,minds,mindOf,RUM,PK,W,eventToday,trigger,goals,greet,scriptedReply,context,liveRumors,rumorPct,save,talk,get G(){return G;},apiKey,model,llmTalk,CAL};
})();
