/* 관악 RPG 직업 즉발 고유기 & 연쇄 공명 (skills-fun.js) — window.SkillsFun
   사용자 요청: "계속 확장하고, 스킬들도 재밌는거 고민해서 넣고, 썰렁하면 절대 안돼"
   1) 단계 0 즉발 고유기(38개 신분 모두):
      - 기존에는 단계 0이 상시(패시브)만 있어서 첫 액티브 직업 기술이 직업 단계 2(Lv 25 + 1차 전직 + 시험)까지 안 열렸다.
      - 이제 신분을 고르자마자 바로 빠른 칸(1~5)과 대화창 위 몸짓/기술 줄(.ja-bar)에 꽂혀서 즉시 쓸 수 있는
        '단계 0 현장 고유기'를 38개 신분 모두에 Skills.register(role, def)로 등록한다.
      - 단순 % 버프가 아니라 실제로 주변 교수님 거리 탐지, 셔틀 테트리스 탑승, 학식 소세지 투척, 라떼 발언 참으며 법카 긁기,
        수강신청 스나이핑, 자하연 오리 행진 차량 정지, 도토리 비상금 발굴 등 캠퍼스 현장에서 즉각 상호작용하고 보상을 준다.
   2) ⚡ 관악 연쇄 공명 (Skill Resonance Combo):
      - 25초 안에 서로 다른 기술(또는 몸짓 뒤 기술)을 이어 쓰거나, 명소/NPC 곁에서 기술을 쓰면
        7가지 '관악 연쇄 공명'이 터지며 3D 황금 파동 링 + 위트 있는 공명 자막 + 남은 기술 대기 시간 단축 + 보너스 경험치/기력을 준다.
   3) 저장: localStorage "gwanak-skillsfun-v1" {v, uses, combos, seen:{}, day, dn}. ?skillsfun=0 끄기.
   API: window.SkillsFun = {SIG0, COMBOS, cast(role,lv), triggerCombo(key), openCard(), S} */
(function(){
"use strict";
if(window.SkillsFun)return;
const API=window.SkillsFun={off:false};
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);

/* ───────── 상태 ───────── */
const KEY="gwanak-skillsfun-v1";
let S={v:1,uses:0,combos:0,seen:{},day:"",dn:0,lastKey:"",lastAt:0};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const dayKey=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
let G=null,R=null,A=null;

/* ───────── 도우미: 주변 탐색 & 즉발 보상 ───────── */
function nearNpc(rad,filter){if(!G||!G.P)return null;let best=null,bd=(rad||35)**2;
  for(const n of (G.npcs||[])){if(!n||n.inside||n.vis===false)continue;if(filter&&!filter(n))continue;
    const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}
  return best?{npc:best,dist:Math.round(Math.sqrt(bd))}:null;}
function npcSay(n,line){if(!n||!G)return;const txt=tr(line);setTimeout(()=>T(()=>G.say(n,txt)),350);}
function addSt(v){if(!G||!G.P)return;const mx=T(()=>window.Vitals.stMax,100)||100;G.P.st=Math.min(mx,Math.max(0,(G.P.st||0)+v));}
function addMp(v){T(()=>window.Vitals&&window.Vitals.restoreMP(v,L("현장 기술","Field Skill")));}
function addHp(v){T(()=>window.Vitals&&window.Vitals.heal(v,L("현장 기술","Field Skill")));}
function grantXp(kind,id,xp,money,why){
  const d=dayKey();if(S.day!==d){S.day=d;S.dn=0;}
  const cap=S.dn<18;if(cap)S.dn++;
  const x=cap?xp:Math.max(1,Math.round(xp*0.25));
  const m=cap?(money||0):0;
  T(()=>window.Balance&&Balance.grant(kind,"skfun:"+id,{xp:x,money:m,why:tr(why)}));
  if(!window.Balance&&R){R.xp=(R.xp||0)+x;if(m&&G&&G.P)G.P.money=(G.P.money||0)+m;}}
function bumpJob(role,k,v){try{const st=window.JobsExt&&JobsExt.Z&&JobsExt.Z.st&&JobsExt.Z.st[role];if(st){st[k]=Math.max(0,(st[k]||0)+v);}}catch(_){}}

/* ───────── 3D 파동 링 연출 ───────── */
let ring=null,ringRaf=0,ringT0=0;
function pulseRing(hex){if(!G||!G.scene||!window.THREE||!G.P)return;
  try{if(!ring){ring=new THREE.Mesh(new THREE.RingGeometry(0.6,1.05,36),new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.8,depthWrite:false,side:THREE.DoubleSide}));
      ring.rotation.x=-Math.PI/2;ring.renderOrder=6;G.scene.add(ring);}
    ring.material.color.set(hex||"#ffd166");ring.visible=true;ringT0=performance.now();
    const step=t=>{ringRaf=0;if(!ring||!ring.visible||!G||!G.P)return;const dt=(t-ringT0)/1000;if(dt>1.1){ring.visible=false;return;}
      const sc=0.9+dt*3.8;ring.position.set(G.P.x,T(()=>G.hAt(G.P.x,G.P.z),0)+0.08,G.P.z);ring.scale.set(sc,sc,sc);ring.material.opacity=0.82*(1-dt/1.1);
      ringRaf=requestAnimationFrame(step);};
    if(!ringRaf)ringRaf=requestAnimationFrame(step);}catch(_){}}

/* ───────── 38개 신분 단계 0 즉발 고유기 ───────── */
const SIG0={
  student:{id:"sf_student",i:"🍱",n:L("선배님 밥 사주세요 레이더","Senior Meal-Treat Radar"),mp:6,cd:35,dur:25,b:{spd:0.2,k_social:0.15},
    desc:L("반경 40m 안 선배나 학식당을 포착하고 공강 밥약 기력을 채운다","Spots a senior or cafeteria within 40m and refills meal-appointment stamina"),
    say:L("'선배님 오늘 공강이시죠?' 도망갈 틈을 주지 않는 해맑은 눈빛!","\"Senior, you have a free period today, right?\" A bright gaze that leaves no room to escape!"),
    run(lv){const h=nearNpc(42);addSt(12+2*lv);grantXp("social","student",8+lv,0,L("밥약 레이더","Meal Radar"));
      if(h){npcSay(h.npc,L("어... 그래 학관 가자, 내가 쏜다!","Uh... okay, let's hit the cafeteria, my treat!"));
        return L("{s} 선배 포착({#}m)! 반강제 밥약 성사로 기력 충전 완료.","Spotted {s} ({#}m)! Semi-mandatory meal treat secured, stamina recharged.").replace("{s}",h.npc.name||L("지나가던","Passing")).replace("{#}",h.dist);}
      return L("주변에 선배가 없어 학관 메뉴판을 스캔했다. 공복 전투력 상승!","No senior nearby, so you scanned the cafeteria menu. Empty-stomach power up!");}},
  grad:{id:"sf_grad",i:"👣",n:L("교수님 발소리 감지기 (Alt+Tab)","Advisor Footstep Detector (Alt+Tab)"),mp:6,cd:30,dur:30,b:{paper:0.2,spd:0.15},
    desc:L("근처 교수님 거리를 정밀 탐지하고 0.1초 만에 논문 PDF 화면으로 전환한다","Detects distance to the nearest professor and switches to a thesis PDF in 0.1s"),
    say:L("복도 끝 발소리 주파수 분석 완료. 0.08초 만에 논문 창으로 Alt+Tab!","Hallway footstep frequency analyzed. Alt+Tab to thesis PDF in 0.08 seconds!"),
    run(lv){const pf=nearNpc(60,n=>/교수|박사|강사/.test(String(n.name||"")+String(n.role||"")))||nearNpc(30);
      addMp(10+2*lv);grantXp("study","grad",9+lv,0,L("발소리 감지","Footstep Detector"));
      if(pf&&pf.dist<=25){npcSay(pf.npc,L("오, 오늘도 논문 열심히 읽고 있네!","Oh, reading papers hard again today!"));
        return L("⚠️ 전방 {#}m 발소리 감지! 논문 PDF 47페이지로 위장 성공 (교수님 흐뭇).","⚠️ Footsteps {#}m ahead! Disguised with thesis PDF p.47 (Advisor pleased).").replace("{#}",pf.dist);}
      return L("반경 50m 내 교수님 발소리 없음! 안심하고 커피 한 모금에 멘탈 회복.","No advisor footsteps within 50m! Safe to sip coffee and restore mental energy.");}},
  prof:{id:"sf_prof",i:"🖍️",n:L("질문 없죠? 진도 나갑니다","No Questions? Moving On"),mp:8,cd:40,dur:30,b:{k_study:0.25,k_talk:0.2},
    desc:L("칠판을 광속으로 지우며 강의 진도와 학회 권위를 동시에 끌어올린다","Erases the board at light speed, boosting lecture progress and academic authority"),
    say:L("'자, 이 식은 자명하니까 넘어가고 다음 장 봅시다.' 강의실에 동공 지진이 일어났다.","\"Now, this equation is trivial, so let's move to the next chapter.\" Pupils quake across the room."),
    run(lv){const st=nearNpc(35);addMp(12+2*lv);grantXp("study","prof",10+lv,0,L("광속 진도","Light-speed Lecture"));
      if(st)npcSay(st.npc,L("잠깐만요 교수님 아직 오른쪽 끝은 필기 못 했어요!","Wait Professor, I haven't copied the right side of the board yet!"));
      return L("칠판 한 판을 3초 만에 지웠다! 주변 학생들의 필기 속도가 200% 빨라졌다.","Cleared a full chalkboard in 3 seconds! Nearby students' note-taking speed jumped 200%.");}},
  staff:{id:"sf_staff",i:"🔏",n:L("점심시간 10분 전 빛의 결재","10-Min-Before-Lunch Lightning Approval"),mp:6,cd:35,dur:25,b:{k_work:0.25,spd:0.2},
    desc:L("11시 50분 식당 줄을 사수하기 위해 밀린 서류를 광속 도장 연타로 처리한다","Blasts through pending forms with rapid stamps to beat the 11:50 lunch line"),
    say:L("쾅! 쾅! 쾅! 11시 50분 구내식당 1등 도착을 위한 영혼의 도장 연타!"," Thump! Thump! Thump! Rapid-fire stamping to reach the staff cafeteria first at 11:50!"),
    run(lv){addSt(14+2*lv);grantXp("work","staff",9+lv,500,L("빛의 결재","Lightning Approval"));
      const h=nearNpc(30);if(h)npcSay(h.npc,L("우와, 서류가 3초 만에 처리됐어요! 감사합니다!","Whoa, my form was processed in 3 seconds! Thank you!"));
      return L("서류 3건 원스톱 직인 완료! 오늘 구내식당 돈까스 줄 1등은 따 놓은 당상이다.","3 forms stamped nonstop! First place in today's pork cutlet line is guaranteed.");}},
  hiker:{id:"sf_hiker",i:"🥒",n:L("배낭 속 정상 오이 나눔","Summit Cucumber Share"),mp:5,cd:30,dur:30,b:{slope:0.35,sta:0.15},
    desc:L("등산 배낭에서 시원한 오이와 얼음물을 꺼내 체력과 오르막 탄력을 회복한다","Pulls chilled cucumber slices from the pack to restore stamina and uphill bounce"),
    say:L("'산에서는 오이 한 조각이 보약이지!' 등산 스틱 끝에 능선 바람이 실린다.","\"On the mountain, a slice of cucumber is the best medicine!\" Ridge wind rides your poles."),
    run(lv){addHp(15+3*lv);addSt(20+3*lv);grantXp("explore","hiker",8+lv,0,L("정상 오이 나눔","Summit Cucumber"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("크으~ 산에서 먹는 오이가 제일 시원하네요!","Ahh~ Nothing beats chilled cucumber on a trail!"));
      return L("아삭한 오이 한 조각에 갈증이 싹 사라졌다! 오르막 다리가 한결 가벼워진다.","Crisp cucumber wipes out your thirst! Your legs feel lighter on the climb.");}},
  rider:{id:"sf_rider",i:"🛵",n:L("동 번호 인간 내비 직통","Human Building-Number GPS"),mp:6,cd:28,dur:20,b:{spd:0.35,slope:0.3},
    desc:L("301동부터 900동까지 지름길을 꿰뚫어 폭발적인 가속과 배달 팁을 챙긴다","Threads shortcuts from Bldg 301 to 900 for an explosive speed burst and bonus tip"),
    say:L("'302동 뒤편 계단 옆 쪽문? 눈 감고도 갑니다!' 배달통의 탕수육 소스가 한 방울도 안 샜다.","\"The side door by the stairs behind 302? I could ride there blindfolded!\" Not a drop of sauce spilled."),
    run(lv){addSt(12+2*lv);grantXp("work","rider",8+lv,700+100*lv,L("직통 배달","Shortcut Delivery"));
      return L("관악 캠퍼스 동 번호 최단 루트 가동! 식기 전에 도착해 단골 팁까지 챙겼다.","Gwanak building shortcut engaged! Arrived piping hot and pocketed a regular's tip.");}},
  guard:{id:"sf_guard",i:"📯",n:L("거기 학생 막차 끊겼어!","Hey Student, Last Bus Left!"),mp:6,cd:35,dur:30,b:{k_battle:0.2,luck:0.03},
    desc:L("심야 손전등과 호루라기로 밤길 학생을 안내하고 지킴이 안내 실적을 올린다","Guides late-night students with a whistle and beam, increasing guard guide count"),
    say:L("삑—! '거기 학생, 지금 내려가야 신림선 막차 타!' 든든한 손전등 불빛이 밤길을 비춘다.","Tweet—! \"Hey student, head down now if you want the last Sillim Line train!\" Your beam lights the path."),
    run(lv){bumpJob("guard","guide",1);addSt(12+2*lv);grantXp("work","guard",10+lv,0,L("심야 귀가 안내","Late-night Guide"));
      const h=nearNpc(40);if(h)npcSay(h.npc,L("헉 벌써 11시 반이네요! 알려 주셔서 감사합니다!","Gasp, it's 11:30 already! Thanks for the heads-up!"));
      return L("밤길 학생 1명 안전 귀가 안내 완료! (지킴이 안내 실적 +1)","Safely guided 1 late-night student toward the gate! (Guard guide count +1)");}},
  duck:{id:"sf_duck",i:"🦆",n:L("자하연 일렬 횡단 (차량 정지권)","Jahayeon Single-File Crossing"),mp:5,cd:28,dur:25,b:{k_social:0.25,spd:0.15},
    desc:L("뒤뚱뒤뚱 도로를 건너며 주변 모든 사람의 발걸음을 멈추고 카메라 세례를 받는다","Waddles across the path, stopping all passersby for a flurry of cute photos"),
    say:L("뒤뚱, 뒤뚱, 꽥! 오리 가족이 길을 건너자 셔틀도 학생도 일제히 멈춰 휴대폰을 들었다.","Waddle, waddle, quack! As the duck crosses, shuttles and students freeze and raise their phones."),
    run(lv){addHp(12+2*lv);addSt(15+2*lv);grantXp("social","duck",9+lv,0,L("자하연 횡단","Jahayeon Crossing"));
      const h=nearNpc(38);if(h)npcSay(h.npc,L("어머 잠깐만 다들 멈춰 봐!! 오리 길 건넌다 귀여워!!","OMG everyone stop!! The duck is crossing the road, so cute!!"));
      return L("자하연 오리 절대 통행권 발동! 주변 사람들의 귀여움 수치와 기력이 가득 찼다.","Jahayeon Duck Right-of-Way activated! Nearby hearts and your stamina are full.");}},
  driver:{id:"sf_driver",i:"🚌",n:L("뒤로 한 걸음만 더 (테트리스 탑승)","One Step Back Please (Tetris Boarding)"),mp:6,cd:32,dur:25,b:{k_work:0.25,gig:0.1},
    desc:L("만원 셔틀에 기적의 공간 마법을 부려 지각 위기 학생들을 태우고 탑승 실적을 올린다","Packs miracle space into a full shuttle, rescuing late students and adding passenger count"),
    say:L("'자, 가방은 앞으로 메시고 뒤로 반 걸음만 더 들어가 주세요~' 기적처럼 문이 닫혔다!","\"Backpacks to the front and half a step back please~\" Miraculously, the doors slide shut!"),
    run(lv){const add=3+lv;bumpJob("driver","passengers",add);addSt(12+2*lv);grantXp("work","driver",10+lv,500,L("테트리스 탑승","Tetris Boarding"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("기사님 덕분에 1교시 지각 면했어요 감사합니다!!","Saved from being late to 1st period thanks to you, driver!!"));
      return L("기적의 테트리스 탑승 성공! 지각 위기 승객 {#}명을 더 태웠다 (승객 실적 +{#}).","Miracle Tetris boarding! Packed {#} more late students aboard (Passengers +{#}).").replace(/\{#\}/g,add);}},
  cat:{id:"sf_cat",i:"🐾",n:L("발라당 배 보이기 (집사 간택)","Belly-Up Flop (Servant Selection)"),mp:5,cd:25,dur:25,b:{luck:0.04,k_talk:0.2},
    desc:L("햇볕 좋은 길 한가운데 발라당 누워 지나가던 학생의 간식과 심장을 털어간다","Flops belly-up in a sunny spot, charming snacks and hearts out of passing students"),
    say:L("발라당— 솜방망이를 살짝 접고 올려다보자 지나가던 학생이 그 자리에서 돌이 되었다.","Flop— Paws curled, you look up and freeze a passing student in their tracks."),
    run(lv){addHp(14+2*lv);addSt(14+2*lv);grantXp("social","cat",9+lv,0,L("집사 간택","Servant Selection"));
      const h=nearNpc(36);if(h)npcSay(h.npc,L("심장 아파... 내 가방에 츄르 있던가 잠깐만 기다려!!","My heart... do I have a Churu in my bag? Wait right there!!"));
      return L("캠퍼스 길바닥 간택 성공! 쓰다듬을 허락하고 기분 좋게 기력을 채웠다.","Campus sidewalk selection complete! Allowed one head pat and recharged stamina.");}},
  cook:{id:"sf_cook",i:"🌭",n:L("단골 전용 소세지 한 개 더","One Extra Sausage for Regulars"),mp:6,cd:35,dur:30,b:{food:0.25,k_work:0.2},
    desc:L("이모님의 푸짐한 인심으로 식판에 반찬을 듬뿍 얹어 체력과 기력을 크게 채운다","Heaps an extra scoop of side dishes onto the tray, restoring big HP and stamina"),
    say:L("'학생, 시험 기간이지? 소세지 하나 더 먹어!' 국자 끝에 따뜻한 정이 넘친다.","\"Exam week, right kiddo? Have an extra sausage!\" Warm affection overflows the ladle."),
    run(lv){addHp(22+3*lv);addSt(22+3*lv);grantXp("work","cook",9+lv,400,L("이모님 인심","Extra Scoop"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("우와 소세지 두 개 더 주셨다!! 학관 최고!!","Whoa, two extra sausages!! Student Center cafeteria is the best!!"));
      return L("고봉밥에 소세지 서비스 투하! 든든한 학식 기운으로 체력과 기력이 꽉 찼다.","Extra sausage on a mountain of rice! Hearty cafeteria energy restores HP and ST.");}},
  exchange:{id:"sf_exchange",i:"🫶",n:L("과잠 입고 K-학식 완벽 주문","Varsity Jacket K-Cafeteria Order"),mp:6,cd:30,dur:25,b:{k_talk:0.25,k_explore:0.2},
    desc:L("유창한 캠퍼스 줄임말로 주변 학우들과 단숨에 친해지고 인맥과 활력을 얻는다","Charms nearby students with spot-on campus slang, gaining connections and energy"),
    say:L("'오늘 학관 가성비 미쳤다, 인정?' 주변 한국 학생들이 박수를 치며 감탄했다!","\"Today's Student Center meal value is crazy, right?\" Nearby students applaud in awe!"),
    run(lv){addSt(15+2*lv);if(G&&G.P)G.P.rep=(G.P.rep||0)+1;grantXp("talk","exchange",9+lv,0,L("완벽 한국어 패치","Fluent Slang"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("와 저보다 서울대 줄임말을 더 잘 아시는데요?!","Whoa, you know SNU slang better than I do?!"));
      return L("한국어 패치 200% 완료! 주변 학우들과 폭풍 수다를 떨며 인맥(+1)과 기력을 얻었다.","Korean patch 200%! Chatted up nearby students for +1 Connection and stamina.");}},
  gosi:{id:"sf_gosi",i:"🖊️",n:L("3색 볼펜 무소음 결계 (초집중)","Silent 3-Color Pen Barrier"),mp:7,cd:35,dur:35,b:{study:0.35,k_study:0.25},
    desc:L("딸깍 소리를 봉인한 절대 정적 결계로 도서관 공부 시간과 집중력을 즉시 끌어올린다","Seals pen-click noise in a silent barrier, adding instant study credit and focus"),
    say:L("스르륵— 스프링에 휴지를 끼워 딸깍 소리를 없앤 전설의 고시생 볼펜이 춤을 춘다.","Swish— The legendary exam-prepper pen with tissue-muffled spring dances across the page."),
    run(lv){bumpJob("gosi","studyMin",15+3*lv);addMp(14+2*lv);grantXp("study","gosi",11+lv,0,L("무소음 초집중","Silent Hyperfocus"));
      return L("절대 정적 결계 가동! 순식간에 기출 1회독 분량을 돌파했다 (공부 실적 +{#}분).","Silent barrier active! Blitzed through a past-exam set (Study credit +{#} min).").replace("{#}",15+3*lv);}},
  alum:{id:"sf_alum",i:"💳",n:L("라떼는 입 닫고 법카만 긁기","Shut the Latte, Swipe the Card"),mp:6,cd:40,dur:30,b:{party:0.05,k_social:0.25,luck:0.03},
    desc:L("'나 때는 말이야'를 꾹 참고 조용히 계산만 해 줘서 라떼 지수를 낮추고 인맥을 얻는다","Holds back 'Back in my day' and quietly pays the bill, lowering Latte gauge and boosting rep"),
    say:L("'나 때는...' 목구멍까지 올라온 말을 삼키고 조용히 카드를 내밀었다. 후배들의 눈에서 빛이 난다!","You swallow \"Back in my day...\" and quietly hand over your card. Juniors' eyes sparkle!"),
    run(lv){bumpJob("alum","latte",-15);if(G&&G.P)G.P.rep=(G.P.rep||0)+2;addSt(12+2*lv);grantXp("social","alum",10+lv,0,L("조용히 결제","Silent Treat"));
      const h=nearNpc(38);if(h)npcSay(h.npc,L("말씀은 줄이시고 지갑은 여시는... 참된 선배님이십니다!!","Few words, open wallet... you are the true ideal senior!!"));
      return L("라떼 발언 억제 대성공! (라떼 지수 -15, 인맥 +2) 후배들의 존경심이 폭발했다.","Latte remark suppressed! (Latte gauge -15, Connections +2) Juniors' respect skyrockets.");}},
  visitor:{id:"sf_visitor",i:"🤳",n:L("샤 정문 합격 기운 풀충전 셀카","Sha Gate Passing-Luck Selfie"),mp:5,cd:28,dur:25,b:{k_explore:0.3,spd:0.15},
    desc:L("정문 샤 조형물 각도로 셀카를 찍어 합격 기운(giun)과 탐험 활력을 단번에 채운다","Snaps a selfie angled toward the Sha gate, charging passing luck (giun) and wanderlust"),
    say:L("찰칵! '엄마 나 서울대 정문 기운 받아 왔어!' 사진 속 샤 조형물이 황금빛으로 반짝인다.","Click! \"Mom, I got the SNU Main Gate energy!\" The Sha sculpture gleams gold in your photo."),
    run(lv){const add=15+3*lv;bumpJob("visitor","giun",add);addSt(15+2*lv);grantXp("explore","visitor",9+lv,0,L("샤 기운 셀카","Sha Gate Selfie"));
      return L("샤 정문 구도 완벽 포착! 온몸에 합격 기운(+{#})과 발걸음 활력이 차오른다.","Perfect Sha Gate angle captured! Passing energy (+{#}) and fresh stamina fill you.").replace("{#}",add);}},
  resident:{id:"sf_resident",i:"🍊",n:L("벤치 귤 봉지 오픈 (동네 마실)","Tangerine Bag Bench Share"),mp:5,cd:30,dur:30,b:{sta:0.2,k_social:0.2},
    desc:L("산책길 주머니에서 달콤한 귤을 나눠 먹으며 체력과 동네 친밀도를 높인다","Shares sweet tangerines from a coat pocket on the walk, restoring HP and warmth"),
    say:L("'산책 나왔다가 귤이 달아서 하나 드려요~' 손끝에 상큼한 귤 향기가 퍼진다.","\"Out for a walk and these tangerines are sweet, have one~\" Citrus aroma fills the air."),
    run(lv){addHp(16+2*lv);addSt(16+2*lv);grantXp("social","resident",8+lv,0,L("동네 귤 나눔","Tangerine Share"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("어머 귤이 진짜 달고 맛있네요! 고맙습니다~","Oh my, this tangerine is so sweet! Thank you~"));
      return L("달콤한 귤 까먹기 완료! 산책길 발걸음이 가벼워지고 체력이 회복됐다.","Sweet tangerine snack enjoyed! Your stroll feels lighter and HP/ST are restored.");}},
  pungsu:{id:"sf_pungsu",i:"🧭",n:L("관악산 화기(火氣) 수맥 스캔","Gwanaksan Fire-Qi Vein Scan"),mp:6,cd:30,dur:30,b:{luck:0.05,i_luck:0.2},
    desc:L("이 자리의 산세와 수맥을 읽어 명당 기운 점수를 뽑아내고 행운과 MP를 채운다","Reads the terrain's fire-qi and water veins here, calculating auspicious score and luck"),
    say:L("패철 바늘이 드르륵 돌더니 딱 멈춘다. '관악산 화기를 자하연 수기가 감싸는 자리로군!'","The geomantic needle spins and locks. \"Gwanaksan's fire qi is embraced by Jahayeon's water qi here!\""),
    run(lv){addMp(15+2*lv);grantXp("explore","pungsu",9+lv,0,L("명당 수맥 스캔","Auspicious Scan"));
      const msg=T(()=>window.JobActs&&JobActs._sp&&JobActs._sp.myeongdang(),L("이 자리 기운 88점, 배산임수가 뚜렷하다.","Energy here: 88 pts, clear mountain-back water-front."));
      return msg+" "+L("명당 기운을 흡수해 행운과 MP가 차올랐다!","Absorbed auspicious energy to boost luck and MP!");}},
  monk:{id:"sf_monk",i:"🪵",n:L("번뇌 소멸 목탁 3연타","3-Beat Worry-Clearing Moktak"),mp:4,cd:28,dur:30,b:{mpc:0.25,study:0.2},
    desc:L("맑은 목탁 소리로 과제와 시험 번뇌를 씻어내고 MP와 평정심을 크게 회복한다","Clears assignment and exam worries with three crisp moktak beats, restoring MP and peace"),
    say:L("톡, 톡, 톡— 목탁 소리가 캠퍼스 숲길에 번지자 마감 스트레스가 구름처럼 흩어진다.","Tok, tok, tok— As the moktak echoes down the campus trail, deadline stress drifts away."),
    run(lv){addMp(22+3*lv);addHp(12+2*lv);T(()=>A&&A.mental&&A.mental(4));grantXp("talk","monk",8+lv,0,L("목탁 삼연타","Moktak Serenity"));
      return L("번뇌 소멸 완료! 마음이 고요해지며 MP와 멘탈이 맑게 차올랐다.","Worries cleared! Your mind settles and MP and mental clarity are restored.");}},
  pastor:{id:"sf_pastor",i:"☕",n:L("따뜻한 코코아와 경청의 의자","Warm Cocoa & Listening Chair"),mp:6,cd:32,dur:30,b:{k_talk:0.25,party:0.05},
    desc:L("지친 학우에게 따뜻한 음료를 건네고 이야기를 들어 주며 인맥과 활력을 회복한다","Offers warm cocoa and a listening ear to a weary student, restoring energy and connections"),
    say:L("'오늘 하루도 정말 애썼어요. 일단 따뜻한 거 한 모금 마셔요.' 어깨의 짐이 한결 가벼워진다.","\"You worked so hard today. Have a warm sip first.\" The weight on your shoulders eases."),
    run(lv){addHp(15+2*lv);addSt(15+2*lv);if(G&&G.P)G.P.rep=(G.P.rep||0)+1;grantXp("talk","pastor",9+lv,0,L("따뜻한 경청","Warm Listening"));
      const h=nearNpc(36);if(h)npcSay(h.npc,L("그 말씀 들으니까 갑자기 마음이 놓여요... 고맙습니다.","Hearing that suddenly puts my heart at ease... thank you."));
      return L("따뜻한 위로 한 잔으로 나와 주변의 기력이 회복되고 인맥(+1)이 깊어졌다.","A warm cup of comfort restores stamina and deepens connections (+1).");}},
  rotc:{id:"sf_rotc",i:"🫡",n:L("단결! 각 잡힌 워커 질주","Attention! Crisp Boot Sprint"),mp:6,cd:28,dur:25,b:{spd:0.3,slope:0.3,k_battle:0.2},
    desc:L("칼각 경례와 구보 박자로 언덕 감속을 무시하고 전투 및 이동 속도를 끌어올린다","Snaps a crisp salute and cadence run, ignoring hill drag and boosting speed"),
    say:L("'하나, 둘, 삼, 사!' 반짝이는 워커 앞코가 공대 언덕 경사를 평지처럼 밟고 올라간다.","\"One, two, three, four!\" Polished boots march up the engineering hill like flat ground."),
    run(lv){addSt(18+2*lv);grantXp("battle","rotc",9+lv,0,L("각 잡힌 구보","Cadence Sprint"));
      return L("구보 자세 정렬 완료! 기력이 충전되고 오르막 추진력이 크게 상승했다.","Cadence posture locked! Stamina recharged and uphill thrust boosted.");}},
  butler:{id:"sf_butler",i:"🥫",n:L("캔따개 딸깍 소환술","Can-Tab Click Summon"),mp:5,cd:28,dur:25,b:{i_luck:0.2,k_talk:0.2},
    desc:L("참치캔 따는 청아한 소리로 근처 캠퍼스 고양이를 부르고 집사 행복도를 채운다","Clicks open a treat can to summon the nearest campus cat and boost happiness"),
    say:L("딸깍, 치익— 반경 100m 안의 고양이 귀가 일제히 이쪽을 향해 회전했다!","Click, pop— Every cat ear within 100 meters swivels toward you in unison!"),
    run(lv){const m=T(()=>window.Skills&&Skills._sp&&Skills._sp.cat(lv,false),"");
      addSt(14+2*lv);grantXp("social","butler",9+lv,0,L("캔따개 소환","Can-Tab Summon"));
      return (m||L("수풀 속에서 노란 눈동자가 반짝인다","Golden eyes sparkle from the bushes"))+" — "+L("집사의 사명감으로 기력이 충전됐다!","Servant duty refills your stamina!");}},
  librarian:{id:"sf_librarian",i:"🔖",n:L("청구기호 1초 인간 검색기","1-Second Call-Number Finder"),mp:6,cd:30,dur:30,b:{study:0.25,k_study:0.25},
    desc:L("4층 서가 구석에 숨은 단 한 권의 대출 도서까지 즉시 찾아내 공부 효율을 높인다","Pinpoints even a single hidden volume on the 4th-floor stacks, boosting study efficiency"),
    say:L("'813.6-서울25관, 4층 동쪽 7번 서가 위에서 두 번째 칸입니다.' 바코드 스캐너보다 빠르다!","\"813.6-SNU25, 4th floor East Stack 7, second shelf from top.\" Faster than a barcode scanner!"),
    run(lv){addMp(15+2*lv);grantXp("study","librarian",9+lv,0,L("청구기호 검색","Call-Number Search"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("우와 30분 동안 못 찾던 책인데 1초 만에 알려 주셨어요!","Whoa, I searched 30 minutes for that book and you found it in 1 second!"));
      return L("서가 인덱스 완벽 정렬! MP가 회복되고 공부 및 자료 탐색 효율이 상승했다.","Stack index aligned! MP restored and study/research efficiency increased.");}},
  squirrel:{id:"sf_squirrel",i:"🌰",n:L("볼따구 도토리 비상금 발굴","Cheek-Pouch Acorn Stash Dig"),mp:4,cd:25,dur:25,b:{spd:0.25,slope:0.35,i_gather:0.25},
    desc:L("지난주에 묻어 둔 도토리 비상금을 파내어 볼을 빵빵하게 채우고 숲길 속도를 높인다","Digs up last week's buried acorn stash, puffing cheeks and boosting trail speed"),
    say:L("파바박! '맞아, 이 느티나무 뿌리 밑에 숨겨 뒀었지!' 양 볼이 도토리로 가득 찼다.","Scratch-scratch! \"Right, under this zelkova root!\" Both cheeks puff out with acorns."),
    run(lv){addHp(12+2*lv);addSt(18+2*lv);grantXp("explore","squirrel",8+lv,200,L("도토리 비상금","Acorn Stash"));
      return L("숨겨 둔 특등급 도토리 발굴 성공! 기력이 꽉 차고 나무 타기 속도가 빨라진다.","Unearthed a prime buried acorn! Stamina refilled and tree-climb speed boosted.");}},
  creator:{id:"sf_creator",i:"🎬",n:L("썸네일 각 나왔다! (30초 쇼츠)","Thumbnail Angle Locked! (30s Shorts)"),mp:6,cd:32,dur:30,b:{k_explore:0.25,k_mini:0.25,k_social:0.2},
    desc:L("지금 이 순간을 브이로그 명장면으로 편집해 조회수 보너스와 탐험 활력을 얻는다","Cuts the current moment into a viral campus Short for bonus views and explore energy"),
    say:L("'여러분 지금 제 뒤에 자하연 노을 보이시죠? 이거 무조건 떡상 각입니다!'","\"Everyone, see the Jahayeon sunset behind me? This clip is going viral for sure!\""),
    run(lv){addSt(14+2*lv);grantXp("social","creator",9+lv,600+100*lv,L("쇼츠 떡상","Viral Short"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("오 저 유튜브에서 그 관악 브이로그 본 적 있어요!","Oh, I've seen your Gwanak vlog on YouTube!"));
      return L("30초 캠퍼스 쇼츠 업로드 완료! 실시간 조회수와 광고 수익 보너스가 들어왔다.","30s campus Short uploaded! Real-time views and ad revenue bonus credited.");}},
  clicker:{id:"sf_clicker",i:"⌨️",n:L("네이비즘 59.98초 스나이핑","59.98s Server-Clock Snipe"),mp:5,cd:28,dur:25,b:{k_mini:0.4,mpc:0.2},
    desc:L("0.01초 단위 서버 시계 동기화로 수강신청과 미니게임 반응 속도를 극한으로 끌어올린다","Syncs to the server clock within 0.01s, maxing out registration and minigame reflexes"),
    say:L("59.97... 59.98... 딸깍! '신청되었습니다.' 교양 명강의 마지막 1자리를 낚아챘다!","59.97... 59.98... Click! \"Enrolled.\" Sniped the very last seat in the popular elective!"),
    run(lv){addMp(14+2*lv);grantXp("study","clicker",9+lv,0,L("59.98초 스나이핑","59.98s Snipe"));
      return L("핑 2ms 칼동기화 성공! 손가락 반응 속도와 놀이 경험치 효율이 대폭 올랐다.","2ms ping sync complete! Finger reflexes and minigame XP efficiency surged.");}},
  clubpres:{id:"sf_clubpres",i:"🍕",n:L("오늘 동방에 피자 쏜다 공지","Free Pizza in the Clubroom Ping"),mp:6,cd:35,dur:30,b:{party:0.06,k_social:0.3},
    desc:L("단톡방에 '간식 있음' 네 글자를 올려 잠수 타던 부원들의 사기와 인맥을 집결시킨다","Drops 'Free snacks' in the group chat to rally lurking members' morale and connections"),
    say:L("단톡방에 '지금 동방 오면 피자 있음'을 치자 1이 0.3초 만에 전부 사라졌다!","Typed \"Free pizza in the clubroom now\" and the unread '1's vanished in 0.3 seconds!"),
    run(lv){addSt(15+2*lv);if(G&&G.P)G.P.rep=(G.P.rep||0)+1;grantXp("social","clubpres",10+lv,0,L("동방 간식 소집","Clubroom Pizza Ping"));
      const h=nearNpc(38);if(h)npcSay(h.npc,L("회장님 피자 남았나요?! 지금 뛰어갑니다!!","President, any pizza left?! Sprinting over right now!!"));
      return L("부원 소집률 100% 달성! 동아리 활기와 인맥(+1), 기력이 단숨에 차올랐다.","100% member turnout! Club morale, Connections (+1), and stamina surged.");}},
  gardener:{id:"sf_gardener",i:"🌿",n:L("비 온 뒤 식물원 풀향기 샤워","After-Rain Arboretum Herb Mist"),mp:5,cd:30,dur:30,b:{i_gather:0.35,sta:0.15},
    desc:L("갓 물을 준 화단의 피톤치드를 깊게 들이마셔 체력과 채집 감각을 깨운다","Inhales fresh phytoncides from a watered flowerbed, awakening HP and foraging sense"),
    say:L("치이익— 분무기 물안개에 햇살이 부딪혀 작은 무지개가 피어오른다.","Psshh— Sunlight hits the sprayer mist and a tiny rainbow blooms over the flowerbed."),
    run(lv){addHp(18+2*lv);addSt(16+2*lv);grantXp("explore","gardener",8+lv,0,L("풀향기 샤워","Herb Mist"));
      return L("싱그러운 풀향기에 피로가 씻겨 내려갔다! 체력 회복 + 채집 행운 상승.","Fresh herb scent washes away fatigue! HP/ST restored and gathering luck boosted.");}},
  catphoto:{id:"sf_catphoto",i:"📸",n:L("무음 연사 24프레임 (하품 포착)","24fps Silent Burst (Yawn Catch)"),mp:5,cd:28,dur:25,b:{k_explore:0.3,i_luck:0.15},
    desc:L("고양이가 놀라지 않게 무음 셔터로 결정적 하품 순간을 찍고 가까운 고양이를 살핀다","Captures a decisive cat-yawn moment on silent shutter without startling nearby cats"),
    say:L("찰칵찰칵찰칵— 고양이 수염이 떨리는 0.04초의 순간이 뷰파인더에 완벽히 박혔다!","Click-click-click— The 0.04s whisker twitch is frozen cleanly in the viewfinder!"),
    run(lv){const m=T(()=>window.Skills&&Skills._sp&&Skills._sp.cat(lv,false),"");
      addSt(14+2*lv);grantXp("explore","catphoto",9+lv,300,L("결정적 하품 포착","Cat Yawn Shot"));
      return L("A컷 인생 냥이 사진 건졌다! ","Nailed an A-cut cat photo! ")+(m||L("관악당 사진첩에 올릴 특종 감이다.","Front-page material for the campus album."));}},
  stargazer:{id:"sf_stargazer",i:"🔭",n:L("관악산 능선 별빛 조준","Gwanaksan Ridge Starlight Lock"),mp:6,cd:32,dur:30,b:{luck:0.06,k_explore:0.25},
    desc:L("도심 불빛 너머 관악산 밤하늘의 일등성을 잡아내어 행운과 MP를 충전한다","Locks onto a first-magnitude star above the ridge lights, charging luck and MP"),
    say:L("초점 링을 반 바퀴 돌리자 뿌옇던 빛무리가 선명한 별빛으로 바뀐다.","Half a turn of the focus ring sharpens a hazy glow into a crystal-clear star."),
    run(lv){addMp(16+2*lv);grantXp("explore","stargazer",9+lv,0,L("별빛 조준","Starlight Lock"));
      return L("오늘의 행운성 관측 성공! 별빛 기운으로 MP와 행운 배율이 차올랐다.","Lucky star observed! Starlight energy refills MP and boosts your luck.");}},
  menuchef:{id:"sf_menuchef",i:"🍛",n:L("전설의 특식 시크릿 소스 한 스푼","Secret Special-Menu Sauce Spoon"),mp:6,cd:32,dur:30,b:{food:0.35,k_social:0.2},
    desc:L("학식 줄을 건물 밖까지 세우는 비법 소스를 완성해 체력과 기력을 대폭 채운다","Perfects the secret sauce that lines students out the door, restoring big HP and ST"),
    say:L("보글보글— 마늘 버터와 특제 간장 한 스푼을 넣자 식당 로비까지 고소한 냄새가 진동한다!","Bubble-bubble— A spoonful of garlic butter and special soy sauce fills the lobby with aroma!"),
    run(lv){addHp(20+3*lv);addSt(20+3*lv);grantXp("work","menuchef",9+lv,500,L("시크릿 소스","Secret Sauce"));
      const h=nearNpc(36);if(h)npcSay(h.npc,L("이 냄새 뭐예요?! 오늘 학식 특식 무조건 먹어야겠다!!","What is that aroma?! I'm definitely eating today's cafeteria special!!"));
      return L("신메뉴 시식 대성공! 풍미 폭발로 체력과 기력이 듬뿍 회복됐다.","New menu tasting triumph! Rich flavor restores a big chunk of HP and ST.");}},
  tourguide:{id:"sf_tourguide",i:"🚩",n:L("깃발 번쩍! 여기가 자하연 포토존","Flag Up! Prime Photo Spot Here"),mp:5,cd:28,dur:25,b:{spd:0.2,k_explore:0.25,party:0.04},
    desc:L("가이드 깃발을 높이 흔들어 아직 안 가 본 가까운 명소 방향을 빛기둥으로 띄운다","Waves the guide flag high, marking the nearest unvisited sight with a light pillar"),
    say:L("'자, 오른쪽을 보시면 서울대 3대 명소입니다! 사진 세 장씩 찍고 이동할게요~'","\"Now, look to your right for one of SNU's top 3 sights! Three photos each, then we move~\""),
    run(lv){const p=T(()=>window.Skills&&Skills._sp&&Skills._sp.path(lv),"");
      addSt(14+2*lv);grantXp("explore","tourguide",9+lv,0,L("포토존 해설","Photo-Spot Tour"));
      return L("투어 동선 안내 발동! ","Tour route guide active! ")+(p||L("발걸음이 빨라지고 주변 탐험 경험치가 오른다.","Walking speed and exploration XP increased."));}},
  tutor:{id:"sf_tutor",i:"💯",n:L("족보 1타 강사의 빨간펜 밑줄","Top Tutor's Red-Pen Exam Underline"),mp:6,cd:32,dur:30,b:{study:0.3,k_study:0.25,gig:0.1},
    desc:L("'이거 시험에 안 나오면 내 손에 장을 지진다' 필살 요약으로 공부 효율과 알바비를 챙긴다","Delivers a razor-sharp exam summary, boosting study efficiency and tutoring pay"),
    say:L("쫙, 별표 세 개! '이 공식 하나면 서술형 15점짜리 그대로 풀린다, 외워!'","Slash, triple star! \"This one formula solves the 15-point essay problem cold—memorize it!\""),
    run(lv){addMp(14+2*lv);grantXp("study","tutor",9+lv,600+100*lv,L("빨간펜 족보","Red-Pen Summary"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("헐 선생님 방금 설명해 주신 거 진짜 단번에 이해됐어요!!","Whoa, that explanation just clicked in one second!!"));
      return L("1타 과외 필살기 전수 완료! 공부 집중력과 과외 인센티브 보너스를 챙겼다.","Top-tutor secret passed on! Study focus and tutoring bonus pay secured.");}},
  reporter:{id:"sf_reporter",i:"🎤",n:L("관악당 1면 단독 속보 송고","Front-Page Exclusive Breaking Send"),mp:6,cd:30,dur:25,b:{spd:0.25,k_explore:0.25,k_talk:0.2},
    desc:L("현장 제보를 즉석에서 3줄 속보로 송고해 이동 속도와 취재 경험치를 얻는다","Files an on-the-spot 3-line breaking dispatch for movement speed and reporting XP"),
    say:L("타다다닥! '[단독] 학관 인기 메뉴 12시 14분 조기 품절...' 전송 버튼을 눌렀다!","Clack-clack-clack! \"[Exclusive] Student Center top menu sold out at 12:14...\" Hit send!"),
    run(lv){addSt(14+2*lv);grantXp("explore","reporter",9+lv,400,L("단독 속보 송고","Breaking Dispatch"));
      const h=nearNpc(35);if(h)npcSay(h.npc,L("방금 관악당 속보 떴던데 기자님이 쓰신 거였군요!","That breaking post on Gwanak-dang just now was yours!"));
      return L("현장 1보 송고 완료! 조회수가 치솟으며 취재 발걸음이 빨라진다.","On-scene dispatch filed! Views climb and your reporting stride speeds up.");}},
  cheer:{id:"sf_cheer",i:"📣",n:L("아크로폴리스 함성 점화","Acropolis Chant Ignition"),mp:6,cd:30,dur:30,b:{party:0.06,k_social:0.25,k_battle:0.2},
    desc:L("우렁찬 응원 구호로 나와 주변 사람들의 기력을 단번에 끌어올린다","Ignites a booming campus chant that surges stamina and morale for you and nearby allies"),
    say:L("둠칫, 두둠칫! '관악의 심장아 뛰어라!' 손끝에서 금빛 응원 파동이 터져 나간다!","Boom-clap! \"Beat loud, heart of Gwanak!\" A golden cheer wave bursts from your fingertips!"),
    run(lv){addSt(22+3*lv);addHp(12+2*lv);grantXp("social","cheer",9+lv,0,L("함성 점화","Chant Ignition"));
      const h=nearNpc(40);if(h)npcSay(h.npc,L("와 응원단 기합 소리 들으니까 갑자기 힘이 나는데요!!","Whoa, hearing the cheer squad fires me right up!!"));
      return L("응원 함성 점화! 온몸에 기력이 솟구치고 주변 사기가 크게 올랐다.","Cheer chant ignited! Stamina surges through you and nearby morale rises.");}},
  lostfound:{id:"sf_lostfound",i:"🔎",n:L("벤치 밑 에어팟 한 짝 레이더","Under-Bench Single-Earbud Radar"),mp:5,cd:28,dur:25,b:{i_luck:0.25,luck:0.04},
    desc:L("풀숲과 벤치 틈새에 떨어진 분실물과 채집 지점을 매의 눈으로 찾아낸다","Spots lost items and gathering nodes tucked under benches and grass with hawk eyes"),
    say:L("반짝! '여기 벤치 다리 옆에 학생증이랑 오른쪽 이어폰 한 짝이 숨어 있었네!'","Glint! \"Found a student ID and a right earbud hiding by this bench leg!\""),
    run(lv){const f=T(()=>window.Skills&&Skills._sp&&Skills._sp.forage(lv),"");
      addSt(14+2*lv);if(G&&G.P)G.P.rep=(G.P.rep||0)+1;grantXp("quest","lostfound",9+lv,300,L("분실물 레이더","Lost-Item Radar"));
      return L("분실물 회수 완료(인맥 +1)! ","Lost item recovered (+1 Connection)! ")+(f||L("주변 아이템 발견 확률이 올라갔다.","Nearby item discovery luck increased."));}},
  busker:{id:"sf_busker",i:"🎸",n:L("오픈 케이스 첫 코드 스트럼","Open-Case First Chord Strum"),mp:5,cd:28,dur:30,b:{i_busk:0.25,k_social:0.2},
    desc:L("기타 케이스를 열고 청량한 첫 화음을 울려 주변 시선과 버스킹 팁 운을 끌어모은다","Flips open the case and rings a bright opening chord, drawing eyes and busking tip luck"),
    say:L("촤르르륵— 맑은 G코드 화음이 바람을 타고 번지자 지나가던 발걸음들이 하나둘 멈춘다.","Strummm— A bright G-major chord rides the breeze and passing footsteps slow to listen."),
    run(lv){addSt(14+2*lv);addMp(10+2*lv);grantXp("social","busker",9+lv,500,L("첫 코드 스트럼","First Chord Strum"));
      const h=nearNpc(38);if(h)npcSay(h.npc,L("오 버스킹 시작하시나 봐요! 한 곡 듣고 가야지~","Oh, starting a busking set! I'll stay for a song~"));
      return L("청량한 오프닝 코드가 울려 퍼졌다! 버스킹 팁 배율과 기력이 충전됐다.","Crisp opening chord echoed out! Busking tip multiplier and stamina recharged.");}},
  yaksuman:{id:"sf_yaksuman",i:"🫗",n:L("박수 박자 약수 한 바가지","Hand-Clap Rhythm Spring Dipper"),mp:5,cd:28,dur:30,b:{sta:0.2,slope:0.35,food:0.2},
    desc:L("짝! 짝! 아침 약수터 박수 체조와 시원한 약수 한 모금으로 체력과 기력을 꽉 채운다","Clap! Clap! Morning spring-water calisthenics and a cool dipper refill HP and ST"),
    say:L("짝, 짝, 짝! 허리 두 번 돌리고 약수 한 바가지 들이켜니 관악산 정기가 단전까지 내려간다!","Clap, clap! Two waist twists and a dipper of spring water send Gwanak vigor to your core!"),
    run(lv){addHp(20+3*lv);addSt(22+3*lv);grantXp("explore","yaksuman",8+lv,0,L("약수터 박수 체조","Spring Calisthenics"));
      return L("캬~ 시원한 약수 한 바가지에 체력과 기력이 단숨에 회복됐다!","Ahh~ A cool dipper of spring water restores HP and stamina on the spot!");}},
  president:{id:"sf_president",i:"🏛️",n:L("총장실 직통 특별 격려","President's Direct Encouragement"),mp:0,cd:15,dur:60,b:{spd:0.4,xp:0.1,luck:0.08},
    desc:L("캠퍼스 전체에 특별 격려와 활력을 불어넣는다","Breathes special encouragement and vitality across the entire campus"),
    say:L("'오늘도 관악의 주인공은 여러분입니다!' 행정관 국기 게양대 위로 햇살이 비친다.","\"Today too, you are the heroes of Gwanak!\" Sunlight gleams over the Administration Hall flagpole."),
    run(lv){addHp(50);addSt(50);addMp(50);grantXp("social","president",15+lv,1000,L("총장 특별 격려","President's Encouragement"));
      return L("총장 특별 격려 발동! 체력, 기력, MP가 모두 크게 회복되었다.","President's encouragement activated! HP, ST, and MP restored.");}}
};

/* ───────── ⚡ 관악 연쇄 공명 (Skill Resonance Combos) ─────────
   25초 안에 두 번째 기술을 쓰거나, 상황(명소/NPC/몸짓 직후)이 맞으면 발동 */
const COMBOS=[
  {id:"cb_cram",i:"⚡📚",n:L("시험기간 한계돌파 공명","Exam-Week Limit-Break Resonance"),
    cond:(a,b)=>a!==b&&(/student|grad|gosi|librarian|tutor|clicker|focus|topmode/.test(a+b)),
    line:L("형광펜과 카페인이 공명했다! 모든 기술 대기 시간 6초 단축 + 공부/집중 보너스!","Highlighter and caffeine resonate! All skill cooldowns -6s + study focus bonus!"),
    col:"#6cc8ff",xpKind:"study"},
  {id:"cb_hill",i:"⚡⛰️",n:L("관악산 축지법 공명","Gwanaksan Ridge-Stride Resonance"),
    cond:(a,b)=>a!==b&&(/hiker|rider|rotc|squirrel|yaksuman|driver|sprint|ridge|shuttle/.test(a+b)),
    line:L("능선 바람과 발걸음이 맞물렸다! 기력 즉시 +20 & 대기 시간 6초 단축!","Ridge wind locks with your stride! Instant +20 Stamina & skill cooldowns -6s!"),
    col:"#9be27a",xpKind:"explore"},
  {id:"cb_feast",i:"⚡🍛",n:L("학관 만찬 인심 공명","Student-Center Feast Resonance"),
    cond:(a,b)=>a!==b&&(/cook|menuchef|alum|resident|lunchbox|coffee|feast|radar/.test(a+b)),
    line:L("고봉밥과 법카의 아름다운 조화! 체력/기력 회복 & 대기 시간 6초 단축!","Mountain of rice meets corporate card! HP/ST restored & cooldowns -6s!"),
    col:"#ffab76",xpKind:"work"},
  {id:"cb_cute",i:"⚡🐾",n:L("자하연 힐링 생태계 공명","Jahayeon Cute-Ecosystem Resonance"),
    cond:(a,b)=>a!==b&&(/duck|cat|butler|catphoto|gardener/.test(a+b)),
    line:L("오리와 고양이의 귀여움이 캠퍼스를 정복했다! 행운 상승 & 대기 시간 6초 단축!","Duck and cat cuteness conquers campus! Luck up & skill cooldowns -6s!"),
    col:"#ff8fb1",xpKind:"social"},
  {id:"cb_stage",i:"⚡🎆",n:L("아크로폴리스 축제 열기 공명","Acropolis Festival Fever Resonance"),
    cond:(a,b)=>a!==b&&(/busker|cheer|clubpres|creator|exchange|stage|encore|festival/.test(a+b)),
    line:L("함성과 선율이 아크로폴리스를 흔든다! 인맥 +1 & 대기 시간 6초 단축!","Chants and melodies shake Acropolis! Connections +1 & skill cooldowns -6s!"),
    col:"#ffd166",xpKind:"social"},
  {id:"cb_aura",i:"⚡🧭",n:L("관악 도사 기운 합일 공명","Gwanak Sage Qi-Harmony Resonance"),
    cond:(a,b)=>a!==b&&(/pungsu|monk|pastor|stargazer|visitor|tourguide|lostfound|reporter|guard|staff|prof/.test(a+b)),
    line:L("산세와 지혜가 하나로 모였다! MP +18 회복 & 대기 시간 6초 단축!","Terrain qi and wisdom align! +18 MP restored & skill cooldowns -6s!"),
    col:"#c3a6ff",xpKind:"explore"},
  {id:"cb_chain",i:"⚡✨",n:L("관악 연쇄 호흡 공명","Gwanak Chain-Breath Resonance"),
    cond:(a,b)=>a&&b&&a!==b,
    line:L("두 기술의 호흡이 완벽히 이어졌다! 기력 +15 & 보너스 경험치 획득!","Two skills chained seamlessly! +15 Stamina & bonus XP earned!"),
    col:"#ffd166",xpKind:"social"}
];

let lastComboAt=0;
function triggerCombo(curKey){
  const t=Date.now();
  const prevKey=S.lastKey,dt=(t-(S.lastAt||0))/1000;
  S.lastKey=curKey;S.lastAt=t;save();
  if(!prevKey||prevKey===curKey||dt>25||(t-lastComboAt)<6000)return null;
  const hit=COMBOS.find(c=>c.cond(prevKey,curKey))||COMBOS[COMBOS.length-1];
  lastComboAt=t;S.combos=(S.combos||0)+1;S.seen[hit.id]=(S.seen[hit.id]||0)+1;save();
  addSt(16);addMp(12);
  T(()=>window.Skills&&Skills.trimCd&&Skills.trimCd(6));
  if(hit.id==="cb_stage"&&G&&G.P)G.P.rep=(G.P.rep||0)+1;
  grantXp(hit.xpKind,"combo:"+hit.id,10,0,hit.n);
  pulseRing(hit.col);
  const msg=`${hit.i} [${tr(hit.n)}] ${tr(hit.line)}`;
  if(G&&G.toast)G.toast(msg);
  showBanner(hit);
  titles();
  return hit;}

/* ───────── 화면 위 작은 공명 배너 ───────── */
let ban=null,banT=0;
function showBanner(hit){if(typeof document==="undefined"||!document.body)return;
  try{if(!ban){ban=document.createElement("div");ban.id="sf-ban";
      ban.style.cssText="position:fixed;left:50%;top:68px;transform:translateX(-50%);z-index:45;padding:7px 14px;border-radius:999px;background:rgba(20,28,38,.92);border:1.5px solid #ffd166;color:#fff3b0;font:600 13px/1.35 'IBM Plex Sans KR',system-ui,sans-serif;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.35);transition:opacity .25s";
      document.body.appendChild(ban);}
    ban.style.borderColor=hit.col||"#ffd166";
    ban.innerHTML=`${hit.i} <b>${E(tr(hit.n))}</b> <span style="color:#e7dfd0;font-weight:400">${E(tr(hit.line))}</span>`;
    ban.style.opacity="1";ban.hidden=false;
    clearTimeout(banT);banT=setTimeout(()=>{if(ban){ban.style.opacity="0";setTimeout(()=>{if(ban)ban.hidden=true;},260);}},3400);}catch(_){}}

/* ───────── 등록 & 기술 사용 훅 ───────── */
function cast(role,lv){role=role||(R&&R.role)||"student";lv=lv||1;
  const d=SIG0[role]||SIG0.student;if(!d)return "";
  S.uses=(S.uses||0)+1;save();
  pulseRing("#ffd166");
  const out=T(()=>d.run(lv),"")||"";
  titles();
  return tr(out);}

let regDone=false;
function registerAll(){if(regDone||!window.Skills||!Skills.register)return false;
  regDone=true;
  for(const [role,d] of Object.entries(SIG0)){
    Skills.register(role,{
      id:d.id,st:0,i:d.i,n:d.n,mp:d.mp,cd:d.cd,dur:d.dur,b:d.b,say:d.say,
      run:lv=>cast(role,lv)
    });}
  /* 지금 골라 둔 신분의 0단계 즉발기가 빠른 칸에 바로 들어가게 한다 */
  try{if(R&&R.started&&R.role){const list=Skills.jobList(R.role);
    list.forEach((s,i)=>{if(s&&s.id&&s.id.startsWith("sf_"))Skills.autoBind(`j:${R.role}:${i}`);});}}catch(_){}
  return true;}

let wrapped=false;
function hookSkills(){if(wrapped||!window.Skills||!Skills.use)return false;
  wrapped=true;
  const u0=Skills.use;
  Skills.use=function(key){
    const ok=u0.apply(this,arguments);
    if(ok){try{triggerCombo(String(key||""));}catch(_){}}
    return ok;};
  /* 몸짓(JobActs.play)을 쓴 뒤 25초 안에 기술을 써도 연쇄 공명이 터지게 연결 */
  if(window.JobActs&&JobActs.play&&!JobActs.play.__sf){
    const p0=JobActs.play;
    const pf=function(id){const r=p0.apply(this,arguments);if(r){S.lastKey="sig:"+id;S.lastAt=Date.now();save();}return r;};
    pf.__sf=1;JobActs.play=pf;}
  return true;}

/* ───────── 공명 수첩 카드 (직업 상생 판이나 스킬 창에서 열람) ───────── */
L("⚡ 관악 고유기 & 연쇄 공명 도감","⚡ Signature Skills & Resonance Codex");
L("38개 모든 신분이 시작하자마자 바로 쓸 수 있는 단계 0 현장 고유기를 갖습니다. 25초 안에 몸짓이나 다른 기술을 이어 쓰면 연쇄 공명이 터집니다.","All 38 roles get a Stage-0 field signature skill usable right away. Chain a gesture or second skill within 25s to trigger Skill Resonance.");
L("현장 고유기 사용 {#}회 / 연쇄 공명 {#}회","Field skills used {#} / Resonance combos {#}");
L("⚡ 지금 내 신분 고유기 바로 쓰기","⚡ Cast My Role's Signature Skill Now");
L("닫기","Close");
function openCard(back){if(!G||!G.cardOpen)return;
  const r=(R&&R.role)||"student",d=SIG0[r]||SIG0.student;
  let h=`<p class="note">${E(tr(L("38개 모든 신분이 시작하자마자 바로 쓸 수 있는 단계 0 현장 고유기를 갖습니다. 25초 안에 몸짓이나 다른 기술을 이어 쓰면 연쇄 공명이 터집니다.","All 38 roles get a Stage-0 field signature skill usable right away. Chain a gesture or second skill within 25s to trigger Skill Resonance.")))}</p>`;
  h+=`<div style="padding:8px 10px;border-radius:10px;background:#ffffff0d;margin:6px 0"><b>${d.i} ${E(tr(d.n))}</b> <small>(MP ${d.mp}, ${d.cd}s)</small><br><span class="note">${E(tr(d.desc))}</span></div>`;
  h+=`<p class="note">${E(tr(L("현장 고유기 사용 {#}회 / 연쇄 공명 {#}회","Field skills used {#} / Resonance combos {#}")).replace("{#}",S.uses||0).replace("{#}",S.combos||0))}</p><ul class="note" style="padding-left:16px">`;
  for(const c of COMBOS){const cnt=S.seen[c.id]||0;
    h+=`<li style="margin:3px 0">${c.i} <b>${E(tr(c.n))}</b> ${cnt?`<small>(${cnt})</small>`:""}<br><small>${E(tr(c.line))}</small></li>`;}
  h+=`</ul>`;
  G.cardOpen(tr(L("⚡ 관악 고유기 & 연쇄 공명 도감","⚡ Signature Skills & Resonance Codex")),`${d.i} ${tr(d.n)}`,h);
  G.act(tr(L("⚡ 지금 내 신분 고유기 바로 쓰기","⚡ Cast My Role's Signature Skill Now")),()=>{
    G.closeCard();
    const list=T(()=>Skills.jobList(r),[]);const ix=list.findIndex(x=>x&&x.id===d.id);
    if(ix>=0&&window.Skills)Skills.use(`j:${r}:${ix}`);else{const m=cast(r,1);if(m&&G.toast)G.toast(`${d.i} ${m}`);}
  });
  G.act(tr(L("닫기","Close")),()=>back?back():G.closeCard(),true);}

/* ───────── 칭호 ───────── */
let titled=false;
function titles(){if(titled)return true;try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;titled=true;
  X._more.TITLES.push(["sf_combo10",L("관악 공명 마스터","Gwanak Resonance Master"),()=>(S.combos||0)>=10,L("스킬 연쇄 공명 10회 달성","Trigger 10 Skill Resonance combos")]);
  return true;}catch(_){return false;}}

/* ───────── 부팅 ───────── */
function boot(){if(typeof location!=="undefined"&&/[?&]skillsfun=0/.test(location.search)){API.off=true;return;}
  G=window.__g||G;R=window.__rpg||R;A=T(()=>window.RPG._,null)||A;
  if(!G||!R||!window.Skills){setTimeout(boot,250);return;}
  registerAll();hookSkills();titles();
  setInterval(()=>{if(window.JobActs&&JobActs.play&&!JobActs.play.__sf)hookSkills();},1500);
  console.log("[SkillsFun] ready");}

Object.assign(API,{SIG0,COMBOS,cast,triggerCombo,openCard,registerAll,hookSkills,get S(){return S;}});
if(typeof document!=="undefined"){if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();}
})();
