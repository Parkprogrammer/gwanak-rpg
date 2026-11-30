/* 관악 RPG 스토리: 역할별 연속 퀘스트(이야기), 칭호, 아침 '관악 운세', 하루 한 번 나타나는 반짝이 보물.
   rpg-world.js가 만든 window.RPGX에 함수를 덧붙여(합성) 같이 돈다. 이야기와 인물은 모두 지어낸 것이고 장소는 실제 캠퍼스다. */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
let G=null,A=null,WX=null;
const S={story:null,step:0,done:new Set(),titles:[],title:null,fortune:null,fday:-1,shiny:null,shinyDay:-1,found:0};
window.__rpgs=S;
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);

/* ───────── 장소 찾기 ───────── */
const bld=re=>()=>G.NAMED.find(b=>re.test(b.name))||null;
const area=n=>()=>{const a=G.D.a.find(a=>a.n===n);if(!a)return null;const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];return {c,top:G.hAt(c[0],c[1])-6,label:n,point:true,r:40};};
const poi=(re,label,r)=>()=>{const p=G.poiBy(re);if(!p)return null;return {c:p.c,top:G.hAt(p.c[0],p.c[1])-6,label,point:true,r:r||20};};
const hike=id=>()=>{const c=(window.RPG._.HIKE||[]).find(c=>c.id===id);return c?{c:c.c,top:c.top,label:c.name,point:true,r:20}:null;};

/* ───────── 이야기 ─────────
   step: {at: 장소 함수 | talk: NPC 유형, title, txt: 도착했을 때 이야기, btn: 건물 안 버튼(없으면 들어가면 바로) } */
const STORIES={
 student:{id:"cheese",name:"사라진 치즈",title:"고양이 탐정",item:"cheesefur",xp:160,
  intro:"관악당에 글이 올라왔다. '자하연 치즈 이틀째 안 보임... 누구 본 사람?' 캠퍼스 고양이 지킴이로서 그냥 지나칠 수 없다.",
  steps:[
   {at:area("자하연"),title:"자하연에서 단서 찾기",txt:"벤치 밑에 작은 발자국이 학생회관 쪽으로 이어져 있다. 생선 냄새가 희미하다."},
   {at:()=>G.SU,title:"학생회관 식당 직원에게 묻기",btn:"식당 직원에게 묻기",txt:"\"노란 고양이? 아침에 생선 손질할 때 기웃거리더니 도서관 쪽으로 가던데요.\""},
   {at:()=>G.LIB,title:"중앙도서관 창가 살피기",btn:"열람실 창가 살피기",txt:"창틀에 노란 털 몇 가닥과 접힌 쪽지. '해 질 무렵 버들골에서. -C' 고양이가 쪽지를 썼을 리는 없는데..."},
   {talk:"senior",title:"고학번에게 쪽지 보여주기",txt:"\"아 이거? 고양이 급식 동아리 암호야. 'C'는 치즈 담당이라는 뜻. 버들골에 가 봐.\""},
   {at:area("버들골"),title:"버들골에서 기다리기",txt:"잔디 언덕 끝, 치즈와 까망, 삼색이가 동그랗게 모여 있다. 급식 동아리 학생이 새 겨울집을 놓고 있었다. 치즈는 이사 중이었을 뿐!"}]},
 grad:{id:"ghost",name:"새벽 4시의 유령 데이터",title:"버그 사냥꾼",item:"oscillo",xp:180,
  intro:"매일 새벽 4시마다 실험 데이터에 이상한 봉우리가 찍힌다. 선배들은 '공대 유령'이라고 부른다.",
  steps:[
   {at:()=>window.__rpg.lab,title:"연구실에서 로그 확인",btn:"실험 로그 열어 보기",txt:"봉우리는 정확히 매일 03:58에 시작해 12분 동안 이어진다. 장비 문제일까?"},
   {at:bld(/^공동기기원/),title:"공동기기원 장비 점검",btn:"장비 담당자에게 묻기",txt:"\"우리 장비는 멀쩡해요. 근데 그 시간에 건물 전체 전압이 살짝 흔들린다는 얘기는 있던데.\""},
   {talk:"grad",title:"다른 연구실 대학원생에게 묻기",txt:"\"우리도 4시에 튀어! 난방이 그 시간에 켜지나? 기상관측소에 기온 기록 있을 거야.\""},
   {at:bld(/^기상관측소$/),title:"기상관측소 기온 기록 보기",btn:"관측 기록 대조",txt:"새벽 4시 무렵 바깥 기온이 가장 낮을 때 건물 난방 순환 펌프가 돈다. 봉우리 모양과 똑같다!"},
   {at:()=>window.__rpg.lab,title:"연구실에서 보정 코드 넣기",btn:"보정 코드 커밋",txt:"온도 보정을 넣자 봉우리가 사라졌다. 이 발견만으로 논문의 '한계' 절 하나가 '기여'로 바뀌었다. 논문 +20%"}]},
 prof:{id:"talent",name:"숨은 인재",title:"참스승",item:"chalk",xp:170,
  intro:"과제 더미 속에 눈에 띄는 답안이 하나 있다. 이름 칸은 비어 있고, 규장각 자료를 인용한 각주가 달려 있다.",
  steps:[
   {talk:"fresh",title:"새내기에게 답안 주인 수소문",txt:"\"아, 그거 우리 과 조용한 친구일 거예요. 맨날 규장각 열람실에 있어요.\""},
   {at:bld(/^규장각/),title:"규장각 열람실 찾아가기",btn:"열람실 둘러보기",txt:"자리는 비어 있고 메모만 남아 있다. '박물관 전시 해설 봉사, 오후 2시.'"},
   {at:bld(/^박물관$/),title:"박물관에서 만나기",btn:"전시 해설 듣기",txt:"학생의 해설은 강의보다 나았다. 대학원 이야기를 꺼내자 학생은 '집안 사정 때문에...'라며 말끝을 흐린다."},
   {at:()=>window.__rpg.office,title:"연구실에서 장학금 추천서 쓰기",btn:"추천서 쓰기 (1시간)",txt:"밤늦게까지 쓴 추천서. 다음 주, 학생에게서 '합격했습니다'라는 짧은 메일이 왔다."}]},
 staff:{id:"stamp",name:"사라진 개교 기념 직인",title:"전설의 주무관",item:"sealbox",xp:170,
  intro:"개교 기념식 공문에 찍을 기념 직인이 보관함에서 사라졌다. 기념식은 이번 주. 과장님 얼굴이 하얗다.",
  steps:[
   {at:()=>G.ADMIN,title:"행정관 보관함 조사",btn:"보관함 대장 확인",txt:"대장 마지막 줄: '학생회관 행사 지원, 반납 예정'. 반납 서명이 없다."},
   {at:()=>G.SU,title:"학생회관 행사 담당 찾기",btn:"행사 창고 열기",txt:"창고엔 현수막뿐. 벽의 메모: '기념품 상자 → 박물관 수장고로 이관'."},
   {at:bld(/^박물관$/),title:"박물관 수장고 확인",btn:"이관 목록 대조",txt:"이관 목록에 '기념 직인 1점'. 그런데 상자에 붙은 스티커는 '규장각 전시 대여'."},
   {at:bld(/^규장각/),title:"규장각 전시실 확인",btn:"전시 대여품 확인",txt:"찾았다! 학교 역사 전시에 '옛 행정 도장'으로 진열돼 있었다. 사정을 설명하고 기념식 하루만 빌리기로 했다."},
   {at:()=>G.ADMIN,title:"행정관에 직인 반납",btn:"과장님께 보고",txt:"과장님이 처음으로 웃었다. \"이번 기념식은 당신 덕분이에요.\""}]},
 hiker:{id:"map",name:"관악산 옛 지도",title:"관악산 보물꾼",item:"oldmap",xp:170,
  intro:"CU 관악산점 계산대 옆 게시판에 누렇게 바랜 손그림 지도가 꽂혀 있다. 'X 표시까지 가 본 사람, 연락 주세요.'",
  steps:[
   {at:poi(/^CU 관악산점$/,"CU 관악산점",16),title:"편의점 게시판의 지도 보기",txt:"지도 첫 표시는 '물 마시는 정자'. 약수정을 말하는 것 같다."},
   {at:hike("yaksu"),title:"약수정에서 다음 표시 찾기",txt:"정자 기둥에 작은 화살표가 새겨져 있다. 방향은 동쪽, 절이 있는 쪽."},
   {at:hike("jaun"),title:"자운암 근처 살피기",txt:"암자 아래 바위에 '하늘과 가장 가까운 곳'이라는 글씨. 능선 꼭대기다."},
   {at:hike("top"),title:"능선 최고 지점에서 X 찾기",txt:"바위 틈의 녹슨 깡통. 안에는 수십 년 전 산악부원들이 남긴 쪽지들. '다음 사람에게: 이 경치를 지켜 주세요.' 당신도 한 줄 적어 넣었다."}]}
};
const ITEMS_ADD={cheesefur:{n:"치즈 털 뭉치",slot:"acc",fx:{LUK:3,CHA:1},d:"고양이 탐정의 증표. 운 +3, 매력 +1"},
 oscillo:{n:"휴대용 오실로스코프",slot:"acc",fx:{INT:4},d:"유령을 잡은 장비. 지능 +4"},
 chalk:{n:"황금 분필",slot:"acc",fx:{CHA:4},d:"참스승의 분필. 매력 +4"},
 sealbox:{n:"직인 보관함 열쇠",slot:"acc",fx:{CHA:2,LUK:2},d:"전설의 주무관. 매력, 운 +2"},
 oldmap:{n:"산악부 옛 지도",slot:"acc",fx:{STA:3,LUK:2},d:"관악산 보물꾼. 체력 +3, 운 +2"},
 goldtray:{n:"황금 식판",slot:"acc",fx:{STA:2,CHA:2,LUK:2},d:"반짝이 보물에서 나온 전설의 식판. 체력, 매력, 운 +2"},
 coupon:{n:"학식 무료 쿠폰",slot:"use",st:50,d:"체력 +50"}};

/* ───────── 이야기 진행 ───────── */
const story=()=>S.story&&STORIES[S.story.role];
function curStep(){const st=story();return st?st.steps[S.step]:null;}
function target(step){if(!step||step.talk)return null;try{return step.at();}catch(_){return null;}}
function syncQuest(){const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="story"));const st=story(),sp=curStep();if(!st||!sp)return;
  const t=target(sp);const q={rpg:true,kind:"story",type:"rpg",target:t||{c:[P.x,P.z],top:-999,label:""},title:`📖 ${st.name} ${S.step+1}/${st.steps.length}: ${sp.title}`,from:{name:"이야기",rel:0},done:false};
  if(sp.talk)q.target={get c(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk);return n?[n.x,n.z]:[P.x,P.z];},get top(){const n=G.npcs.find(n=>n.vis&&n.arch===sp.talk);return n?G.hAt(n.x,n.z)-8:-999;},label:sp.talk};
  P.quests.unshift(q);G.markSide();}
function startStory(role){const st=STORIES[role];if(!st||S.done.has(st.id))return;S.story={role};S.step=0;syncQuest();
  const show=()=>{G.cardOpen("📖 이야기: "+st.name,"역할 이야기, "+st.steps.length+"단계",`<p>${E(st.intro)}</p><p class="note">끝까지 가면 칭호 「${E(st.title)}」와 특별한 장비를 받아요. 노란 화살표가 다음 장소예요.</p>`);G.act("따라가 보자",G.closeCard,true);};
  if(QUIET)return;A.R.queue.push(show);}
function advance(){const st=story(),sp=curStep();if(!st||!sp)return;S.step++;A.R.log.push(`이야기 ${st.name}: ${sp.title}`);
  window.RPG._.xp(25,"이야기");
  if(st.id==="ghost"&&S.step===st.steps.length)A.stat("paper",20,0,100);
  const last=S.step>=st.steps.length;
  const html=`<p>${E(sp.txt)}</p>`+(last?`<p><b>이야기 완료!</b> 칭호 「${E(st.title)}」, 장비 <b>${E(ITEMS_ADD[st.item].n)}</b></p>`:`<p class="note">다음: ${E(st.steps[S.step].title)}</p>`);
  if(last){S.done.add(st.id);S.story=null;giveTitle(st.title);WX._.give(st.item,true);window.RPG._.xp(st.xp,"이야기 완료");G.badge("story_"+st.id,st.name+" 완료");G.post("관악당봇",`'${st.name}' 이야기를 끝낸 사람이 나왔습니다`);}
  syncQuest();return html;}
function showStep(html,back){G.cardOpen("📖 "+(story()?story().name:"이야기"),"",html);G.act("계속",back||G.closeCard,true);}
function giveTitle(t){if(!S.titles.includes(t))S.titles.push(t);S.title=t;setTag();G.toast("칭호 획득: "+t);}
function setTag(){const P=G.P;for(const ch of [...P.obj.children])if(ch.isSprite)P.obj.remove(ch);const ro=A.roleOf();
  const cr=(()=>{try{return window.Scores&&Scores.crown&&Scores.crown()?"👑 ":"";}catch(_){return "";}})();const tag=G.makeLabel(cr+"나, "+ro.tag+(S.title&&!(window.UIOpt&&!UIOpt.titleOn())?", "+S.title:""));tag.scale.multiplyScalar(0.4);tag.position.y=3.0;P.obj.add(tag);window.Labels&&Labels.register("me",tag);}

/* ───────── 관악 운세 (하루 한 번, 오늘의 버프) ───────── */
const FORTUNES=[
 {g:"대길",t:"모든 일이 술술. 오늘 얻는 경험치 1.5배",xp:1.5},
 {g:"길",t:"관악의 기운이 함께한다. 경험치 1.2배",xp:1.2},
 {g:"학식운",t:"오늘 학식이 유난히 맛있다. 체력 +30",st:30},
 {g:"재물운",t:"코트 주머니에서 잊고 있던 돈을 찾았다. 관악페이 +5,000원",pay:5000},
 {g:"보물운",t:"오늘 반짝이 보물이 가까운 곳에 나타난다",near:true},
 {g:"인연운",t:"오늘 만나는 사람과 금방 친해진다. 인맥 +2",rep:2},
 {g:"평",t:"평범한 하루. 평범함이 최고다. 체력 +10",st:10},
 {g:"소길",t:"셔틀이 딱 맞춰 온다는 예감. 경험치 1.1배",xp:1.1},
 {g:"흉",t:"오르막에 주의. 대신 오늘 보스전에서 치명타가 잘 터진다",luck:0.1}];
function rollFortune(){const f=pk(FORTUNES);S.fortune=f;S.fday=G.dayIdx();const P=G.P;if(f.st)A.st(f.st);if(f.pay)P.pay+=f.pay;if(f.rep)P.rep+=f.rep;
  spawnShiny(f.near);
  if(QUIET)return;A.R.queue.push(()=>{G.cardOpen("🔮 오늘의 관악 운세",G.dateOf(G.dayIdx()),`<div style="font-family:var(--display);font-size:34px;color:var(--amber);text-align:center;margin:6px 0">${E(f.g)}</div><p style="text-align:center">${E(f.t)}</p><p class="note">하루에 한 번, 캠퍼스 어딘가에 반짝이 보물도 나타나요. 미니맵의 금색 점을 찾아보세요.</p>`);G.act("좋아!",G.closeCard,true);});}

/* ───────── 반짝이 보물 ───────── */
let shinyMesh=null;
function spawnShiny(near){const P=G.P;if(shinyMesh){G.scene.remove(shinyMesh);shinyMesh=null;}
  let x,z;if(near){const a=rr()*6.28,r=60+rr()*90;x=P.x+Math.cos(a)*r;z=P.z+Math.sin(a)*r;}else{const b=pk(G.NAMED);const d=G.NODES[b.door]||[b.c[0],b.c[1]];x=d[0]+(rr()-.5)*30;z=d[1]+(rr()-.5)*30;}
  if(G.buildingAt(x,z,2)){const f=G.freeSpot(x,z,x+1,z);x=f[0];z=f[1];}
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.OctahedronGeometry(0.7,0),new THREE.MeshBasicMaterial({color:"#ffd34d"}));m.position.y=1.4;g.add(m);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.08,6,24),new THREE.MeshBasicMaterial({color:"#fff1a8"}));ring.rotation.x=Math.PI/2;ring.position.y=0.1;g.add(ring);
  g.position.set(x,G.hAt(x,z),z);G.scene.add(g);shinyMesh=g;S.shiny=[x,z];S.shinyDay=G.dayIdx();}
const LOOT=[["coupon",3],["goldtray",1],["americano",3],["kimbap",3],["energy",2],["cash",3],["xp",3]];
function openShiny(){S.shiny=null;if(shinyMesh){G.scene.remove(shinyMesh);shinyMesh=null;}S.found++;
  const tot=LOOT.reduce((a,l)=>a+l[1],0);let r=rr()*tot,pick=LOOT[0][0];for(const [k,w] of LOOT){if((r-=w)<0){pick=k;break;}}
  if(pick==="goldtray"&&(WX._.W.bag.includes("goldtray")||Object.values(WX._.W.eq).includes("goldtray")))pick="cash";
  let msg;if(pick==="cash"){const n=pk([3000,5000,10000]);G.P.pay+=n;msg=`관악페이 ${n.toLocaleString()}원`;}else if(pick==="xp"){window.RPG._.xp(60,"보물");msg="경험치 60";}else{WX._.give(pick,true);msg=(WX._.ITEMS[pick]||ITEMS_ADD[pick]).n+(pick==="goldtray"?" ✨전설✨":"");}
  window.RPG._.xp(15);G.toast("반짝이 보물: "+msg);if(S.found===3)G.badge("shiny3","보물 사냥꾼");if(pick==="goldtray")G.post("관악당봇","누군가 전설의 황금 식판을 찾았습니다");}

/* ───────── RPGX에 덧붙이기 ───────── */
function wait(){WX=window.RPGX;if(!WX){setTimeout(wait,50);return;}
  Object.assign(WX._.ITEMS,ITEMS_ADD);
  const base={...WX};const chain=(k,fn)=>{WX[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",role=>{G=window.__g;A=window.RPG._;setTag();startStory(role);if(S.fday!==G.dayIdx())rollFortune();});
  chain("newDay",()=>{if(!A)return;rollFortune();});
  /* 운세 배율. 앞서 붙은 배율(base.xpMul)이 있으면 곱한다(전에는 덮어써서 먼저 붙은 배율이 사라질 수 있었다) */WX.xpMul=(...a)=>((base.xpMul?base.xpMul(...a):1)||1)*((S.fortune&&S.fortune.xp&&S.fday===(G&&G.dayIdx()))?S.fortune.xp:1);
  const bl=base.luck;WX.luck=()=>(bl?bl():0)+(S.fortune&&S.fortune.luck?S.fortune.luck:0);
  chain("bcard",b=>{const sp=curStep();if(!sp||!sp.btn)return;if(target(sp)!==b)return;G.act("📖 "+sp.btn,()=>{if(/1시간/.test(sp.btn))G.skipMinutes(60);const html=advance();showStep(html,()=>G.renderBuildingCard(b));},true);});
  chain("frame",()=>{if(!A||!G)return;const P=G.P;const sp=curStep();
    if(sp&&!sp.talk&&!sp.btn){const t=target(sp);if(t){const hit=t.point?Math.hypot(P.x-t.c[0],P.z-t.c[1])<(t.r||20)&&!P.inside:P.inside===t;if(hit){const html=advance();if(QUIET)G.toast("이야기 진행: "+sp.title);else A.R.queue.push(()=>showStep(html));}}}
    if(S.shiny&&!P.inside&&!P.riding&&Math.hypot(P.x-S.shiny[0],P.z-S.shiny[1])<4)openShiny();
    if(shinyMesh){shinyMesh.rotation.y+=0.03;shinyMesh.children[0].position.y=1.4+Math.sin(performance.now()/300)*0.2;}});
  chain("statusHTML",()=>`<h4 style="margin:6px 0 2px">이야기, 칭호</h4><p>${story()?`진행 중: ${E(story().name)} ${S.step}/${story().steps.length}`:"진행 중인 이야기 없음"}${S.titles.length?`, 칭호: ${S.titles.map(E).join(", ")}`:""}</p>${S.fortune?`<p class="note">오늘의 운세: ${E(S.fortune.g)}, ${E(S.fortune.t)}</p>`:""}`);
  const bs=base.statusHTML;WX.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">이야기, 칭호</h4><p>${story()?`진행 중: ${E(story().name)} ${S.step}/${story().steps.length}`:"진행 중인 이야기 없음"}${S.titles.length?`, 칭호: ${S.titles.map(E).join(", ")}`:""}</p>${S.fortune?`<p class="note">오늘의 운세: ${E(S.fortune.g)}, ${E(S.fortune.t)}, 찾은 보물 ${S.found}개</p>`:""}`;
  chain("storyTalk",t=>{const sp=curStep();if(!sp||!sp.talk||t.arch!==sp.talk)return;G.act("📖 "+sp.title,()=>{const html=advance();showStep(html);},true);});
  WX._story={S,STORIES,syncQuest,setTag,giveTitle,advance,startStory,spawnShiny,openShiny,rollFortune,curStep,target,FORTUNES};}
wait();
})();
