/* 관악 보물찾기 (cluehunt.js) — window.ClueHunt
   주마다 새로 짜이는 쪽지 다섯 장 코스. play-kit.js 다음에 붙는다(장소는 tour.js 명소 위치를 쓴다). tour.js의 '오늘의 보물 탐지기'와는 다른 주간 코스다.
   - 첫 쪽지는 수수께끼. 그곳에 가면 땅에 꽂힌 쪽지를 찾고, 쪽지의 암호(초성, 거꾸로 읽기, 그림 글자, 건물 번호 셈)를 풀면 다음 장소가 나온다.
   - 틀리면 게임 시간 10분을 헤매고 보기가 섞인다. 다섯 번째 장소에는 보물 상자: 희귀 재료, 주마다 다른 꾸미기 장신구 8종 중 하나, 돈.
   - 기록: 끝낸 주 수, 가장 빠른 완주(게임 시간 분), 실수 수. 모은 장신구 수첩.
   - 하루 상한: Balance "hunt"(XP 220, 돈 30,000). 저장 gwanak-cluehunt-v1 + RPGSave ext.cluehunt. 점수 hunt_time(분, 낮을수록), hunt_count(완주 주 수).
   - 현재 목표에만 쪽지 모형 하나(메시 3개, 90m 밖 숨김), 암호를 푼 뒤에는 퀘스트 추적기에 다음 장소.
   API: window.ClueHunt = {open, PLACES, course(w), puzzle(step), answer(i), find(), S, posOf(id)} */
(function(){
"use strict";
if(window.ClueHunt)return;
const K=window.PlayKit;if(!K){console.warn("cluehunt.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
const EN=()=>T(()=>I18N.lang==="en",false);
K.cap("hunt",{label:L("보물찾기","Treasure hunt"),xp:220,money:30000,rep:6,free:3});
/* id: tour.js 명소 id, num: 건물 번호, emo: 그림 글자 */
const PLACES=[
 {id:"gate",n:L("정문","Main Gate"),en:"Main Gate",emo:"🚪📸🗿",r:L("세 글자가 겹쳐 한 글자처럼 보이는 문. 다들 여기서 첫 사진을 찍는다.","A gate where three letters overlap into one. Everyone takes their first photo here.")},
 {id:"lib",n:L("중앙도서관","Central Library"),en:"Central Library",num:62,emo:"📚🪑🤫",r:L("책이 가장 많은 건물. 시험 기간엔 빈자리가 금보다 귀하다.","The building with the most books. In exam season an empty seat is worth more than gold.")},
 {id:"su",n:L("학생회관","Student Center"),en:"Student Center",num:63,emo:"🍚🎸🏠",r:L("밥 먹는 곳과 동아리방이 한 지붕 아래.","Lunch tables and club rooms under one roof.")},
 {id:"jaha",n:L("자하연","Jahayeon"),en:"Jahayeon",emo:"🦆🐟💧",r:L("오리와 잉어가 사는 캠퍼스 한가운데 연못.","The pond in the middle of campus where ducks and carp live.")},
 {id:"budle",n:L("버들골","Beodeulgol"),en:"Beodeulgol",emo:"🌳🛌☁️",r:L("버드나무 골짜기. 잔디에 누워 하늘 보기 좋은 곳.","A willow valley. Perfect for lying on the grass and watching clouds.")},
 {id:"nocheon",n:L("노천강당","Open-air Theater"),en:"Open-air Theater",emo:"🎤🪨🌙",r:L("지붕 없는 강당. 돌계단에 앉아 공연을 본다.","A theater with no roof. You watch shows sitting on stone steps.")},
 {id:"stadium",n:L("대운동장","Main Stadium"),en:"Main Stadium",emo:"🏃⭕🏟",r:L("400m를 달리면 제자리로 돌아오는 곳.","Run 400 m and you end up right where you started.")},
 {id:"kyu",n:L("규장각","Kyujanggak"),en:"Kyujanggak",num:103,emo:"👑📜🔒",r:L("왕실의 책과 기록이 잠든 곳.","Where royal books and records sleep.")},
 {id:"museum",n:L("박물관","Museum"),en:"Museum",num:70,emo:"🏺🗿🏛",r:L("모서리 석재 원통에 큰 숫자가 붙은 건물. 안에는 오래된 것들.","A building with a big number on its stone corner. Old things inside.")},
 {id:"b301",n:L("301동","Bldg 301"),en:"Bldg 301",num:301,emo:"⛰😮‍💨💻",r:L("숨이 차야 도착하는 공대 언덕 꼭대기, 밤에도 불이 켜진 건물.","Top of the engineering hill, only reached out of breath. Lights on all night.")},
 {id:"fall",n:L("공대폭포","Engineering Falls"),en:"Engineering Falls",emo:"💧⬇️🔧",r:L("공대 옆 어딘가에서 물 떨어지는 소리가 난다.","Somewhere by the engineering buildings you hear falling water.")},
 {id:"dorm",n:L("관악사","Gwanak Dorms"),en:"Gwanak Dorms",emo:"🛏⛰🌙",r:L("산자락에 기댄 학생들의 잠자리 마을.","A sleepy student village leaning on the mountainside.")},
 {id:"cals",n:L("농생대 200동","CALS Bldg 200"),en:"CALS Bldg 200",num:200,emo:"🌾🌙🧱",r:L("초승달 조형물과 붉은 벽돌, 흙을 연구하는 단과대.","A crescent sculpture, red brick, and a college that studies soil.")},
 {id:"moa",n:L("미술관 MoA","MoA"),en:"MoA",emo:"🖼🏛✨",r:L("건물 자체가 작품처럼 생긴 미술관.","A museum of art whose building looks like a work of art itself.")},
 {id:"acro",n:L("아크로폴리스 광장","Acropolis Plaza"),en:"Acropolis Plaza",emo:"🏛🗣🌞",r:L("이름은 고대 그리스 언덕에서 왔다. 학생들이 모여 목소리를 내던 광장.","Named after an ancient Greek hill. The plaza where students gathered to speak up.")},
 {id:"admin",n:L("행정관","Administration Bldg"),en:"Administration Bldg",num:60,emo:"🏢📝🔑",r:L("학교 살림을 꾸리는 본부 건물. 도서관 바로 이웃.","The headquarters that runs the school. Right next to the library.")}];
const PBY={};for(const p of PLACES)PBY[p.id]=p;
const PRIZES=[{id:"hunt_hat",n:L("보물 사냥꾼 모자","Treasure Hunter Hat"),slot:"head",fx:{LUK:2}},{id:"hunt_pin",n:L("황금 쪽지 핀","Golden Note Pin"),slot:"acc",fx:{LUK:1,CHA:1}},
 {id:"hunt_lens",n:L("돋보기 목걸이","Magnifier Necklace"),slot:"acc",fx:{INT:2}},{id:"hunt_map",n:L("손그림 캠퍼스 지도","Hand-drawn Campus Map"),slot:"acc",fx:{LUK:1,STA:1}},
 {id:"hunt_scarf",n:L("관악 단풍 스카프","Gwanak Maple Scarf"),slot:"body",fx:{CHA:2}},{id:"hunt_boots",n:L("흙 묻은 탐험 장화","Muddy Explorer Boots"),slot:"feet",fx:{STA:2}},
 {id:"hunt_compass",n:L("오래된 나침반","Old Compass"),slot:"acc",fx:{INT:1,LUK:1}},{id:"hunt_key",n:L("열쇠 모양 배지","Key-shaped Badge"),slot:"acc",fx:{CHA:1,LUK:1}}];
const MATS=[L("반짝이는 운석 조각","Shimmering meteorite shard"),L("오래된 은화","Old silver coin"),L("호박 속 나뭇잎","Leaf in amber"),L("자개 조각","Mother-of-pearl chip")];
const ST=K.store("cluehunt",()=>({v:1,w:-1,step:0,known:0,t0:-1,miss:0,solved:false,done:0,best:0,prizes:[],wrong:0,shuf:0}));
const S=()=>ST.S;const week=()=>Math.floor(K.day()/7);
const hr=(a,b)=>{const x=Math.sin(a*45.164+b*94.673)*24634.6345;return x-Math.floor(x);};
function course(w){w=w==null?week():w;const ids=PLACES.map(p=>p.id),out=[];let k=1;while(out.length<5&&k<200){const j=Math.floor(hr(w,k++)*ids.length);if(!out.includes(ids[j]))out.push(ids[j]);}return out;}
function rollWeek(){const s=S();if(s.w!==week()){s.w=week();s.step=0;s.known=0;s.t0=-1;s.miss=0;s.solved=false;s.wrong=0;ST.save();}}
function posOf(id){const q=T(()=>Tour.POS[id],null);if(q&&q.c)return {x:q.c[0],z:q.c[1]};const g=K.G();const p=PBY[id];if(g&&p){const b=(g.NAMED||[]).find(b=>b.name&&b.name.indexOf(p.n.replace(/ .*$/,""))===0);if(b){const d=b.door!=null&&g.NODES[b.door]?g.NODES[b.door]:b.c;return {x:d[0],z:d[1]};}}return null;}
const atStep=()=>{const s=S();const c=course();const p=posOf(c[s.step]);return !!p&&s.known>=s.step&&K.near(p.x,p.z,18);};

/* ── 암호 ── */
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const initials=s=>[...s].map(c=>{const k=c.charCodeAt(0)-0xAC00;return k>=0&&k<11172?CHO[Math.floor(k/588)]:c===" "?" ":c;}).join("");
function puzzle(step){const s=S(),c=course();if(step>=4)return null;const ans=PBY[c[step+1]];const w=week();const types=["cho","rev","emo","num"];let ty=types[Math.floor(hr(w,step+30)*4)];if(ty==="num"&&!ans.num)ty="emo";
  const name=EN()?ans.en:ans.n;let q,hint;
  if(ty==="cho"){q=EN()?name.split(" ").map(x=>x[0]+"_".repeat(x.length-1)).join(" "):initials(name);hint=L("첫소리만 남은 이름","Only the first sounds remain");}
  else if(ty==="rev"){q=[...name].reverse().join("");hint=L("거꾸로 읽어 보세요","Read it backwards");}
  else if(ty==="emo"){q=ans.emo;hint=L("그림 글자가 가리키는 곳","Where the emoji point");}
  else{const base=PLACES.filter(p=>p.num&&p.id!==ans.id);const b=base[Math.floor(hr(w,step+40)*base.length)];q=L("{s}의 건물 번호 + {#} = 다음 장소의 번호","{s}'s building number + {#} = the next place's number",b.n,ans.num-b.num);hint=L("건물 번호를 알면 쉽다","Easy if you know building numbers");}
  const others=PLACES.filter(p=>p.id!==ans.id);const opts=[ans];let k=0;while(opts.length<4&&k<50){const o=others[Math.floor(hr(w*7+s.shuf,step*13+k++)*others.length)];if(!opts.includes(o))opts.push(o);}
  opts.sort((a,b)=>hr(s.shuf+w,a.id.length*3+b.id.charCodeAt(0))-0.5);return {ty,q,hint,opts,ans};}
function answer(i,o){o=o||{};rollWeek();const s=S(),pz=puzzle(s.step);if(!pz)return null;const pick=pz.opts[i];if(!pick)return null;
  if(pick.id===pz.ans.id){s.step++;s.known=s.step;ST.save();K.snd("good");try{QuestNav.refresh&&QuestNav.refresh();}catch(_){}return true;}
  s.miss++;s.shuf++;ST.save();K.snd("error");if(!o.noTime)try{K.G().skipMinutes(10);}catch(_){}return false;}
function find(o){o=o||{};rollWeek();const s=S();if(!o.force&&!atStep()){K.toast(L("🗺 여기가 아닌가 봐요. 단서를 다시 읽어 보세요","🗺 Not here, it seems. Reread the clue"));return null;}
  if(s.t0<0){s.t0=T(()=>K.G().t,0);}ST.save();if(s.step>=4)return chest(o);return "note";}
function chest(o){const s=S();if(s.solved)return null;s.solved=true;s.done++;const mins=Math.max(1,Math.round(T(()=>K.G().t,0)-s.t0));if(!s.best||mins<s.best)s.best=mins;
  const pr=PRIZES[week()%PRIZES.length];const newP=!s.prizes.includes(pr.id);if(newP)s.prizes.push(pr.id);ST.save();
  K.item(pr.id,{n:pr.n,slot:pr.slot,fx:pr.fx,d:L("관악 보물찾기 {#}주차 보물 상자에서 나온 장신구.","From the week {#} Gwanak treasure chest.",week()+1)});
  const mat=MATS[week()%MATS.length];K.item("hunt_mat_"+(week()%MATS.length),{n:mat,slot:"acc",fx:{LUK:1},d:L("보물 상자 속 희귀 재료.","A rare material from the treasure chest."),material:"rare_hunt_"+(week()%MATS.length)});
  const r=K.grant("hunt","hunt:chest",{money:Math.max(8000,22000-s.miss*2500),xp:Math.max(60,140-s.miss*15),rep:2,why:L("보물찾기 완주","Treasure hunt complete")});
  K.score("hunt_time",mins,{better:"low",unit:L("분"," min")});K.score("hunt_count",s.done,{better:"high",unit:L("주"," weeks")});K.snd("levelup");
  return {pr,mat,mins,r,newP};}

/* ── 쪽지 모형 ── */
let mark=null;
function buildMark(){const TH=window.THREE,g=K.G();if(!TH||!g||!g.scene||mark)return;const grp=new TH.Group();
  const post=new TH.Mesh(new TH.CylinderGeometry(0.04,0.04,0.9,6),new TH.MeshLambertMaterial({color:0x6b4a2b}));post.position.y=0.45;
  const paper=new TH.Mesh(new TH.PlaneGeometry(0.42,0.3),new TH.MeshBasicMaterial({color:0xfff3c4,side:TH.DoubleSide}));paper.position.y=0.95;
  const glow=new TH.Mesh(new TH.RingGeometry(0.5,0.65,20),new TH.MeshBasicMaterial({color:0xffd54a,transparent:true,opacity:0.6,side:TH.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.position.y=0.05;
  grp.add(post,paper,glow);grp.name="clueNote";grp.visible=false;g.scene.add(grp);mark=grp;}
function tick(){const g=K.G();if(!g||!g.P)return;rollWeek();buildMark();if(!mark)return;const s=S();if(s.solved||s.known<s.step){mark.visible=false;return;}const p=posOf(course()[s.step]);if(!p){mark.visible=false;return;}
  if(mark.userData.k!==s.w+":"+s.step){let x=p.x+3,z=p.z+3;const f=T(()=>g.freeSpot(x,z,x+1,z),null);if(f){x=f[0];z=f[1];}mark.position.set(x,T(()=>g.hAt(x,z),0),z);mark.userData.k=s.w+":"+s.step;}
  mark.visible=Math.hypot(mark.position.x-g.P.x,mark.position.z-g.P.z)<90;if(mark.visible)mark.rotation.y+=0.08;}

/* ── 카드 ── */
function showPuzzle(){const s=S(),pz=puzzle(s.step);if(!pz)return open();
  K.card("📜 "+L("쪽지 {#}/5","Note {#}/5",s.step+1),L("암호를 풀면 다음 장소","Solve it to find the next place"),`<p style="text-align:center;font-size:${pz.ty==="emo"?34:22}px;margin:10px 0"><b>${E(pz.q)}</b></p><p class="note" style="text-align:center">${E(pz.hint)}</p>
    ${pz.opts.map((o,i)=>`<button type="button" data-ans="${i}" style="display:block;width:100%;margin:4px 0;padding:10px">${E(o.n)}</button>`).join("")}<p class="note">${E(L("틀리면 10분 동안 헤매요.","A wrong guess costs 10 minutes of wandering."))}</p>`);
  $("cbody").querySelectorAll("[data-ans]").forEach(b=>b.onclick=()=>{const ok=answer(+b.dataset.ans);if(ok){const nx=PBY[course()[S().step]];K.toast(L("📜 풀었다! 다음은 {s}","📜 Solved! Next: {s}",nx.n));open();}else{K.toast(L("📜 아닌가 봐요. 쪽지를 다시 봐요","📜 Doesn't seem right. Look again"));showPuzzle();}});
  K.act(L("닫기","Close"),()=>K.G().closeCard());}
function onFind(){const r=find();if(r==="note")showPuzzle();else if(r&&r.pr){K.card("🎁 "+L("보물 상자!","Treasure chest!"),L("{#}주차 코스 완주","Week {#} course complete",week()+1),`<div style="text-align:center"><div style="font-size:46px">🎁</div><p><b>${E(r.pr.n)}</b>${r.newP?" ✨"+E(L("새 장신구","New accessory")):""}</p><p>${E(r.mat)}</p><p>${E(K.gotTxt(r.r))}</p><p class="note">${E(L("게임 시간 {#}분, 실수 {#}번","{#} game minutes, {#} mistakes",r.mins,S().miss))}</p></div>`);K.act(L("닫기","Close"),()=>K.G().closeCard(),true);}}
function open(){const g=K.G();if(!g)return;rollWeek();const s=S(),c=course(),cur=PBY[c[s.step]];
  let body;if(s.solved)body=`<p>✅ ${E(L("이번 주 보물을 찾았어요. 다음 주에 새 코스가 열려요.","You found this week's treasure. A new course opens next week."))}</p>`;
  else if(s.step===0)body=`<p><b>${E(L("첫 번째 단서","First clue"))}</b></p><blockquote style="border-left:3px solid #f0b33a;padding:4px 8px;margin:6px 0">${E(cur.r)}</blockquote><p class="note">${E(L("그곳에 가면 노란 고리가 빛나는 쪽지가 꽂혀 있어요. 가까이에서 E.","At the spot, a note glows inside a yellow ring. Press E up close."))}</p>`;
  else body=`<p>${E(L("다음 장소: {s}","Next place: {s}",cur.n))}${s.step===4?" 🎁":""}</p><p class="note">${E(L("푼 쪽지 {#}/4, 실수 {#}","Notes solved {#}/4, mistakes {#}",s.step,s.miss))}</p>`;
  const coll=PRIZES.map(p=>s.prizes.includes(p.id)?"🏅":"▫️").join("");
  K.card("🗺 "+L("관악 보물찾기","Gwanak Treasure Hunt"),L("{#}주차 코스","Week {#} course",week()+1),body+`<p class="note">${E(L("완주 {#}주, 최고 기록 {s}","Completed {#} weeks, best {s}",s.done,s.best?L("{#}분","{#} min",s.best):"-"))}</p><p>${E(L("장신구 수첩","Accessory log"))} ${coll}</p>`);
  if(!s.solved&&atStep())K.act(s.step===4?L("상자 열기","Open the chest"):L("쪽지 줍기","Pick up the note"),onFind,true);K.act(L("닫기","Close"),()=>g.closeCard());}

K.ready(g=>{setInterval(tick,700);K.spot(()=>!S().solved&&atStep()&&$("card").hidden,onFind,()=>S().step===4?L("🎁 보물 상자","🎁 Treasure chest"):L("📜 쪽지 줍기","📜 Pick up the note"));
  try{if(window.QuestNav&&QuestNav.register)QuestNav.register(()=>{const s=S();if(s.solved||s.step===0||!T(()=>K.R().started,false))return [];const p=posOf(course()[s.step]);if(!p)return [];
    return [{id:"hunt:next",title:"🗺 "+L("보물찾기: {s}","Treasure hunt: {s}",PBY[course()[s.step]].n),sub:L("쪽지 {#}/5","Note {#}/5",s.step+1),kind:"side",x:p.x,z:p.z,priority:40,r:18,reward:30}];},L("보물찾기","Treasure hunt"));}catch(_){}
  K.entry("cluehunt",{icon:"🗺",label:L("보물찾기","Treasure Hunt"),sub:L("주간 쪽지 다섯 장, 암호, 보물 상자","Five weekly notes, ciphers, a treasure chest"),fn:()=>open(),badge:()=>S().solved?"✅":L("{#}/5","{#}/5",S().step+1)});});
window.ClueHunt={open,PLACES,PRIZES,course,puzzle,answer,find,initials,get S(){return S();},posOf};
})();
