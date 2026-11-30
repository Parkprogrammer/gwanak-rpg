/* 관악 동아리 특수 스킬 & 겸업 시너지 필살기 (club-skills.js) — window.ClubSkills
   동아리에 가입하자마자 35개 전 동아리마다 고유한 현장 특수 스킬이 열리고, 2~3개 겸업 시 시너지 필살기(8종)가 해금된다.
   - 35개 전 동아리 고유 현장 스킬(CLUB_SK): 단축키 6~8 또는 화면 오른쪽 아래 #cs-bar 클릭, 28~42초 실시간 쿨타임.
     동아리 직급(신입 Lv.1 -> 부원 Lv.2 -> 임원 Lv.3 -> 회장 Lv.4)에 따라 효과가 강해지며 20% 확률로 유쾌한 대성공 해프닝 발동!
   - 8종 겸업 시너지 필살기(SYNERGIES): 동아리 조합에 따라 자동 해금, 단축키 9로 발동(쿨타임 70초).
   - 3D 오라 링 + 상승 스파크 연출, 상단 콤보 배너, 근처 NPC 즉석 반응, Skills.addBuff 연동, SkillsFun 연쇄 공명 연동.
   - 동아리 UX 개선: 가입 즉시 스킬/시너지 알림, clubCard에 특수 스킬 박스 + 시너지 미리보기 + 죽은 안내 버튼을 '동방 길 안내'로 교체,
     필드 스킬 사용 시 동아리 활동 점수(+3, 하루 3회) 적립 및 자동 승급 축하, 35개 스킬 & 8종 시너지 도감.
   저장: localStorage gwanak-clubskills-v1 + RPGSave.register("clubskills"). ?clubskills=0 끄기.
   API: window.ClubSkills = { ready, off, CLUB_SK, SYNERGIES, cast, castSynergy, activeSynergies, cdLeft, openGuide, paintBar, S } */
(function(){
"use strict";
if(window.ClubSkills)return;
const API=window.ClubSkills={ready:false};
if(typeof document==="undefined"||/[?&]clubskills=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("club-skills.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);
const now=()=>performance.now();

const ST=K.store("clubskills",()=>({v:1,uses:0,synUses:0,jackpots:0,byClub:{},seenSyn:{},ptsDay:-1,ptsToday:{},dailyDay:-1,dailyCasts:0,dailyDone:-1}));
const S=()=>ST.S;API.S=S;
K.cap("clubskills",{label:L("동아리 특수 스킬","Club Special Skills"),xp:120,money:9000,rep:5,free:4});

/* ───────── 35개 전 동아리 고유 현장 특수 스킬 ─────────
   필드: i 아이콘, n 이름, cd(초), col(3D 오라 색), d 설명,
   say(발동 대사), jack(대성공 반전 대사), npc(근처 NPC 반응),
   fx:{st, hp, mp, xp, pay, rep, roman, buff:{k,v,dur}, sp:"path"|"forage"|"radar"|"shuttle"|"cat"|"cheer"} */
const MK=(i,n,cd,col,d,say,jack,npc,fx)=>({i,n,cd,col,d,say,jack,npc,fx});
const CLUB_SK={
 rugby:MK("🏉",L("관악 언덕 스크럼 돌파","Gwanak Hill Scrum Charge"),32,"#e85d5d",
  L("12초간 이동 속도 +35%와 오르막 돌파, 체력 +18 회복","Speed +35% & uphill charge for 12s, +18 Stamina"),
  L("어깨를 낮추고 301동 경사를 그대로 밀고 올라간다!","Lowering your shoulder, you charge straight up the Bldg 301 hill!"),
  L("✨ 대성공! 관악산 바람까지 뒤에서 밀어 줘 최고 속도를 찍었다!","✨ JACKPOT! Even the mountain wind pushes behind you for top speed!"),
  L("우와, 저 가파른 언덕을 전력 질주로 올라가네?!","Whoa, they're sprinting straight up that steep hill?!"),
  {st:18,roman:2,buff:{spd:0.35,slope:0.55},dur:12}),

 taekwondo:MK("🥋",L("관악산 울리는 기합 일격","Echoing Taekwondo Kiai"),30,"#f2994a",
  L("우렁찬 기합으로 기력 +20 회복, 20초간 이동 및 공부 효율 상승","Loud kiai restores +20 ST and boosts speed & study for 20s"),
  L("하압!! 기합 소리가 체육관 너머 버들골까지 메아리친다!","HIYAH!! Your kiai echoes past the gym all the way to Beodeulgol!"),
  L("✨ 대성공! 완벽한 송판 격파 포즈에 지나가던 학생들이 박수갈채!","✨ JACKPOT! Flawless board-breaking stance draws cheers from passersby!"),
  L("방금 기합 소리에 졸음이 한 방에 달아났어요!","That kiai cured my afternoon sleepiness instantly!"),
  {st:20,xp:12,roman:2,buff:{spd:0.2,study:0.2},dur:20}),

 kendo:MK("🗡️",L("초집중 머리치기 일섬","Hyperfocus Men-Strike"),34,"#4f8fe8",
  L("호흡을 가다듬어 MP +15 회복, 25초간 행운 +5% 및 집중력 상승","Calms breath for +15 MP, +5% Luck & study focus for 25s"),
  L("머리—!! 허공을 가른 죽도 소리에 주변 잡념이 말끔히 베였다.","Men—!! One crisp bamboo-sword swing slices every distraction cleanly away."),
  L("✨ 대성공! 명경지수(明鏡止水) 경지 도달! 오늘 운이 심상치 않다!","✨ JACKPOT! Clear-mirror focus achieved! Today's luck feels unstoppable!"),
  L("눈빛이 장난 아닌데요? 시험도 한 방에 베어 버릴 기세!","That focus is intense—looks ready to slice straight through midterms!"),
  {mp:15,xp:10,roman:2,buff:{luck:0.05,study:0.25},dur:25}),

 rowing:MK("🚣",L("한 박자 노 젓기 가속","Synchronized Oar Surge"),30,"#38bdf8",
  L("체력과 기력을 함께 +16 회복, 15초간 평지와 오르막 가속","Restores +16 HP & ST, flat & uphill speed boost for 15s"),
  L("하나, 둘! 캠퍼스 아스팔트 위에서 리듬감 있게 노를 젓는다.","Stroke, stroke! Catching an effortless rowing rhythm across campus."),
  L("✨ 대성공! 8인승 에이트 완전체 호흡! 발걸음이 물 위를 미끄러진다!","✨ JACKPOT! Full 8-oar harmony! Your footsteps glide like water!"),
  L("와 보폭이 딱딱 맞아서 보기만 해도 시원하네요!","Such crisp rhythm—just watching feels refreshing!"),
  {hp:16,st:16,roman:2,buff:{spd:0.28,slope:0.35},dur:15}),

 baseball:MK("⚾",L("9회말 끝내기 만루포","9th-Inning Walk-Off Homer"),36,"#ef4444",
  L("인맥 +1, 낭만 +3, 25초간 행운 상승! 대성공 시 전설의 끝내기 홈런!","+1 Rep, +3 Romance, Luck buff! Jackpot triggers a legendary walk-off!"),
  L("딱—!! 타구가 대운동장 담장을 넘어 관악산 구름 속으로 뻗어 나간다!","CRACK—!! The ball rockets over the stadium fence into Gwanaksan clouds!"),
  L("✨ 대성공! 20년 만의 만루 끝내기 홈런! 동문 단톡방이 난리가 났다!","✨ JACKPOT! Walk-off grand slam! Alumni group chats explode with cheers!"),
  L("이번엔 진짜 이겼다!! 역시 야구부 끈기 최고!!","They actually won this time!! Baseball club grit is legendary!!"),
  {rep:1,xp:14,roman:3,buff:{luck:0.05,k_social:0.2},dur:25}),

 calli:MK("🖌️",L("일필휘지 먹향 결계","One-Stroke Ink Sanctuary"),34,"#94a3b8",
  L("MP +18과 멘탈 안정, 30초간 공부 경험치 +25% 버프","+18 MP & calm mind, +25% study XP buff for 30s"),
  L("허공에 힘찬 한 획을 긋자 은은한 먹향이 번지며 마음이 고요해진다.","One bold stroke in the air spreads calm ink fragrance around you."),
  L("✨ 대성공! '관악제일명필' 소리가 절로 나오는 신들린 필치!","✨ JACKPOT! Brushwork so sublime it belongs in a museum gallery!"),
  L("우와, 붓끝 움직임만 봐도 마음이 차분해져요.","Whoa, just watching that brushstroke calms my mind."),
  {mp:18,xp:12,roman:2,buff:{study:0.25,k_study:0.25},dur:30}),

 hwahyeon:MK("🎸",L("자하연 클래식 기타 세레나데","Jahayeon Classical Serenade"),32,"#f59e0b",
  L("따뜻한 6줄 선율로 체력 +14, 기력 +14, 낭만 +3 회복 및 버스킹 팁 상승","Warm 6-string chords restore +14 HP/ST, +3 Romance & busking luck"),
  L("딩가링— 맑은 아르페지오가 퍼지자 자하연 오리들도 고개를 갸웃거린다.","Pling-plong— Clear arpeggios make even the Jahayeon ducks tilt their heads."),
  L("✨ 대성공! 지나가던 관객들이 발걸음을 멈추고 즉석 앙코르 요청!","✨ JACKPOT! Passersby stop in awe and shout for an instant encore!"),
  L("어머, 캠퍼스에서 듣는 클래식 기타 소리 너무 낭만적이에요!","Oh my, classical guitar live on campus is pure romance!"),
  {hp:14,st:14,roman:3,buff:{i_busk:0.3,k_social:0.2},dur:25}),

 sandpebbles:MK("🥁",L("물려받은 드럼 스틱 솔로","Heirloom Drumstick Solo"),34,"#f97316",
  L("폭발적인 드럼 비트로 낭만 +4, 주변 사기 충전 및 25초 이동 가속","Explosive drum solo grants +4 Romance, morale cheer & speed boost"),
  L("두구두구 탕!! 몇 대째 물려받은 스틱이 관악의 심장 박동을 깨운다!","Ba-dum-tss!! Heirloom drumsticks wake the heartbeat of Gwanak!"),
  L("✨ 대성공! 어디선가 '나 어떡해~' 떼창이 터져 나왔다!","✨ JACKPOT! A spontaneous campus sing-along erupts out of nowhere!"),
  L("와 심장 울리는 비트! 축제 무대 벌써 기대돼요!!","Whoa, that beat shakes the chest! Can't wait for the festival stage!!"),
  {st:16,xp:12,roman:4,sp:"cheer",buff:{spd:0.22,k_social:0.25},dur:25}),

 choir:MK("🎼",L("복도 아카펠라 황금 화음","Hallway A Cappella Harmony"),32,"#ec4899",
  L("아름다운 화음으로 인맥 +1, 낭만 +3, 체력 +15 회복","Radiant harmony grants +1 Rep, +3 Romance & +15 HP"),
  L("아—아—♪ 한 소절 화음이 울리자 캠퍼스 복도가 순식간에 콘서트홀!","Ah-ah-♪ One crisp chord turns the walkway into a concert hall!"),
  L("✨ 대성공! 완벽한 4성부 울림에 지나가던 비둘기까지 박자를 맞췄다!","✨ JACKPOT! Four-part resonance so pure even pigeons bob in rhythm!"),
  L("소름 돋았어요!! 혹시 음대 콘서트 리허설 중이신가요?!","Goosebumps!! Are you rehearsing for a grand concert?!"),
  {hp:15,rep:1,roman:3,buff:{k_social:0.25,k_talk:0.2},dur:25}),

 goenari:MK("🎒",L("선배의 샛길 축지법","Senior's Shortcut Stride"),30,"#22c55e",
  L("가까운 미방문 명소에 3D 빛기둥 표시 + 18초간 이동/오르막 대폭 가속","Marks nearest new landmark with a 3D beam + 18s trail speed boost"),
  L("봇짐을 척 메고 전설의 캠퍼스 지름길 레이더를 가동했다!","Hoisting your pack, you activate the legendary campus shortcut radar!"),
  L("✨ 대성공! 지도에도 없는 비밀 그늘 산책로를 찾아내 기력이 꽉 찼다!","✨ JACKPOT! Found an uncharted shady trail—stamina overflows!"),
  L("오 그쪽으로 가면 301동까지 5분 단축된다면서요?!","Ooh, heard that shortcut trims 5 minutes off the Bldg 301 climb?!"),
  {st:16,roman:2,sp:"path",buff:{spd:0.32,slope:0.5},dur:18}),

 meari:MK("📣",L("관악산 메아리 합창","Gwanaksan Echo Chorus"),32,"#fb7185",
  L("힘찬 합창으로 낭만 +4, 기력 +18 회복, 주변 응원 버프","Rousing chorus grants +4 Romance, +18 ST & group cheer buff"),
  L("야호—♪ 함께 부르는 노래가 관악산 바위에 부딪혀 두 배로 돌아온다!","Echo—♪ Singing together bounces off Gwanaksan twice as strong!"),
  L("✨ 대성공! 저 멀리 버들골에서도 누군가 화답으로 노래를 불렀다!","✨ JACKPOT! Someone all the way over at Beodeulgol sings right back!"),
  L("목소리가 모이니까 진짜 힘이 불끈 나네요!","Hearing everyone sing together really lifts the spirit!"),
  {st:18,roman:4,sp:"cheer",buff:{k_social:0.25},dur:25}),

 yalla:MK("🎬",L("36프레임 원테이크 슬레이트","36-Frame One-Take Slate"),34,"#a855f7",
  L("딱! 슬레이트 연출로 낭만 +3, 경험치 +15, 25초간 탐험/놀이 보너스","Snap! Slate grants +3 Romance, +15 XP & 25s explore/mini bonus"),
  L("레디, 액션! 찰칵— 오늘 걷는 이 골목이 바로 영화 한 장면이다.","Ready, action! Snap—This exact campus walkway is pure cinema."),
  L("✨ 대성공! 황금빛 노을 조명이 완벽히 맞아떨어져 칸 영화제 각!","✨ JACKPOT! Golden-hour lighting aligns for an award-winning shot!"),
  L("어, 저 지금 엑스트라로 지나가도 되나요?! 브이!","Ooh, can I walk past as an extra?! Peace sign!"),
  {xp:15,roman:3,buff:{k_explore:0.25,k_mini:0.25},dur:25}),

 yeominrak:MK("🪕",L("가야금 풍류 힐링 음파","Gayageum Pungryu Wave"),32,"#14b8a6",
  L("우리 가락으로 체력 +22, 기력 +16, 낭만 +3 회복","Traditional strings restore +22 HP, +16 ST & +3 Romance"),
  L("둥— 기둥— 맑은 가야금 한 음에 바쁘던 발걸음이 느긋하게 풀린다.","Pluck— One resonant gayageum note unwinds every knot of tension."),
  L("✨ 대성공! 대금 소리까지 바람에 실려 캠퍼스가 한 폭의 산수화가 됐다!","✨ JACKPOT! Flute breezes join in, turning campus into a living ink painting!"),
  L("크으, 국악 선율이 관악산 풍경이랑 너무 잘 어울려요!","Ahh, Korean strings match the Gwanaksan scenery so beautifully!"),
  {hp:22,st:16,roman:3,buff:{sta:0.15},dur:25}),

 aaa:MK("🔭",L("관악산 별빛 나침반","Gwanaksan Starlight Compass"),34,"#6366f1",
  L("미탐험 명소 빛기둥 표시 + MP +18, 낭만 +3, 25초간 행운 +5%","Reveals landmark beam + +18 MP, +3 Romance & +5% Luck for 25s"),
  L("북두칠성 끝 두 별을 이어 보니 가야 할 길이 별빛처럼 반짝인다!","Tracing the Big Dipper's edge lights up your path in starlight!"),
  L("✨ 대성공! 대낮에도 숨은 관악 샤자리 기운이 쏟아져 행운 폭증!","✨ JACKPOT! Even in daylight, Gwanak Sha starlight showers luck on you!"),
  L("오늘 밤에 46동 천문대에서 같이 별 볼래요?!","Want to stargaze together at Bldg 46 Observatory tonight?!"),
  {mp:18,roman:3,sp:"path",buff:{luck:0.05,k_explore:0.2},dur:25}),

 scsc:MK("💻",L("기적의 1트 컴파일 (0 Warning)","Miracle First-Try Compile"),32,"#06b6d4",
  L("경험치 +18, MP +14, 30초간 공부/작업 효율 +25% 버프","+18 XP, +14 MP, +25% study & work efficiency for 30s"),
  L("엔터! 0 Errors, 0 Warnings! 전설로만 듣던 1트 컴파일에 성공했다!","Enter! 0 Errors, 0 Warnings! The mythical first-try build succeeded!"),
  L("✨ 대성공! 테스트 케이스 100/100 올그린 통과! 서버가 기립박수!","✨ JACKPOT! 100/100 tests all-green! Even the server applauds!"),
  L("헐, 한 번에 컴파일됐다고요?! 복권 사셔야겠는데요!!","Wait, compiled cleanly on try one?! Go buy a lottery ticket!!"),
  {xp:18,mp:14,roman:2,buff:{study:0.25,k_work:0.25},dur:30}),

 hobas:MK("🌀",L("동방 미스터리 야식 소환","Mystery Clubroom Snack Drop"),34,"#8b5cf6",
  L("가까운 식당 빛기둥 표시 + 체력 +22, 기력 +22 즉시 회복","Highlights nearest eatery + instant +22 HP & +22 ST recovery"),
  L("누가 시킨 건지 아무도 모르지만 딱 지금 필요한 따뜻한 간식이 도착했다!","Nobody knows who ordered it, yet the exact snack you craved arrived!"),
  L("✨ 대성공! 서비스 군만두까지 덤으로 붙어 체력과 기력이 대폭 충전!","✨ JACKPOT! Bonus crispy dumplings included—HP and ST skyrocket!"),
  L("어? 여기 동방 이름 뜻이 대체 뭐예요? 아 일단 한 입만요!","Wait, what does your club name stand for? Never mind, pass a bite!"),
  {hp:22,st:22,roman:2,sp:"radar",buff:{food:0.25},dur:25}),

 snupo:MK("🎻",L("오케스트라 A음 튜닝 파동","Orchestra Concert-A Tuning"),32,"#eab308",
  L("440Hz 공명 파동으로 기력 +20, MP +15, 25초간 체력 소모 경감","440Hz resonance restores +20 ST, +15 MP & cuts stamina drain"),
  L("라——♪ 오보에의 맑은 A음 하나에 캠퍼스 전체의 박자가 딱 맞았다.","A440——♪ One pure oboe note brings the entire campus into tune."),
  L("✨ 대성공! 관악산 새들까지 같은 음정으로 화답하는 완벽한 조율!","✨ JACKPOT! Even Gwanaksan songbirds chirp back in perfect pitch!"),
  L("오, 방학이 곧 개강이라는 그 전설의 오케스트라시군요!","Oh, the legendary orchestra where vacation is semester!"),
  {st:20,mp:15,roman:3,buff:{sta:0.25,k_study:0.15},dur:25}),

 hanaro:MK("🚀",L("관악 로켓 3-2-하나-점화!","Gwanak Rocket 3-2-Hana-Ignition!"),34,"#f43f5e",
  L("12초간 초가속(+40%) & 오르막 완전 돌파! 경험치 +14","12s rocket burst (+40% speed, ignores hill drag!) & +14 XP"),
  L("3, 2, 하나... (잠깐 멈춤) ...발사!! 발끝에서 추진 불꽃이 솟는다!","3, 2, Hana... (dramatic pause) ...LIFTOFF!! Rocket thrust engaged!"),
  L("✨ 대성공! '하나'에서 안 멈추고 1단 분리까지 완벽 성공! 초광속 돌파!","✨ JACKPOT! Flawless stage separation without stalling—warp velocity!"),
  L("우와 방금 로켓처럼 지나갔어요!! 공대 최고 속도 갱신?!","Whoa, they shot past like a rocket!! New engineering speed record?!"),
  {xp:14,st:14,roman:2,buff:{spd:0.4,slope:0.75},dur:12}),

 rocketdan:MK("🎭",L("즉흥 일본어 연극 한 장면","Impromptu Stage Monologue"),32,"#f472b6",
  L("화려한 무대 연기로 인맥 +1, 낭만 +4, 경험치 +14 획득","Dramatic stage skit grants +1 Rep, +4 Romance & +14 XP"),
  L("스포트라이트 온! \"스미마셍! 택배가 또 로켓 동아리랑 바뀌었어요!\"","Spotlight on! \"Sumimasen! Our parcel got swapped with the rocket club again!\""),
  L("✨ 대성공! 지나가던 행인 전원이 관객이 되어 기립 박수!!","✨ JACKPOT! Every passerby becomes an audience giving a standing ovation!!"),
  L("하하하 연기력 미쳤다!! 다음 정기 공연 꼭 보러 갈게요!","Hahaha awesome acting!! Definitely coming to your next show!"),
  {rep:1,xp:14,roman:4,buff:{k_talk:0.25,k_social:0.25},dur:25}),

 jive:MK("🎷",L("스윙 엇박 댄스 스텝","Swing-Beat Syncopation Step"),30,"#fb923c",
  L("신나는 스윙 리듬으로 16초간 이동 속도 +30%, 행운 +4%, 기력 +15","Bouncy swing rhythm grants +30% speed, +4% Luck & +15 ST"),
  L("원, 투, 스윙 아웃! 엇박 스텝을 밟자 발이 땅에서 붕 뜨는 기분이다!","One, two, swing out! Syncopated steps make your feet float!"),
  L("✨ 대성공! 박자를 살짝 놓쳤는데 오히려 더 멋진 새 안무가 탄생했다!","✨ JACKPOT! Missed a beat and accidentally invented an even cooler move!"),
  L("어우, 어깨가 저절로 들썩거리네요!! 스윙 최고!!","Ooh, my shoulders are grooving on their own!! Swing rocks!!"),
  {st:15,roman:3,buff:{spd:0.3,luck:0.04},dur:16}),

 his:MK("🏯",L("1975년 관악 타임슬립 답사","1975 Gwanak Time-Slip Walk"),34,"#d97706",
  L("미방문 명소 빛기둥 표시 + 경험치 +18, 25초간 탐험 경험치 +30%","Marks unvisited landmark + +18 XP & +30% explore XP for 25s"),
  L("캠퍼스 표지석에 손을 대자 1975년 관악 캠퍼스의 옛 이야기가 떠오른다.","Touching a stone marker brings stories of 1975 Gwanak rushing alive."),
  L("✨ 대성공! 숨은 역사 비화를 발견해 답사 노트가 황금빛으로 채워졌다!","✨ JACKPOT! Uncovered a hidden historic anecdote—field notes gleam gold!"),
  L("우와, 이 건물에 그런 옛날 이야기가 있었어요?! 신기하다!","Whoa, this building has that kind of history?! Fascinating!"),
  {xp:18,roman:2,sp:"path",buff:{k_explore:0.3,luck:0.03},dur:25}),

 noita:MK("📺",L("엔딩곡 정주행 각성","Anime Ending-Song Awakening"),32,"#c084fc",
  L("명장면 오프닝 기운으로 낭만 +4, MP +16, 체력 +12 회복","Opening-theme hype restores +4 Romance, +16 MP & +12 HP"),
  L("엔딩 크레디트까지 다 보고 일어서는 자만이 얻는 뜨거운 주인공 버프!","Only those who stay past the ending credits earn protagonist energy!"),
  L("✨ 대성공! 머릿속에 전설의 오프닝 OST가 울려 퍼지며 모든 능력치 업!","✨ JACKPOT! Epic opening OST blasts in your head—full protagonist mode!"),
  L("크으, 이번 분기 최애 작품 추천 하나만 해 주세요!!","Ooh, drop your top recommendation for this season!!"),
  {hp:12,mp:16,roman:4,buff:{k_mini:0.25},dur:25}),

 caffe:MK("☕",L("30초 뜸 들이기 핸드드립","30-Second Pour-Over Bloom"),30,"#a16207",
  L("진한 원두 향으로 기력 +26, MP +16 즉시 충전 + 25초 공부 보너스","Rich pour-over refills +26 ST, +16 MP & +20% study bonus"),
  L("30초 고요히 뜸을 들인 뒤 붓는 황금빛 커피! 온몸의 회로가 깨어난다!","After a quiet 30-second bloom, golden coffee wakes every neuron!"),
  L("✨ 대성공! 스페셜티 게이샤 원두 완벽 추출! 기력이 넘쳐흐른다!","✨ JACKPOT! Specialty Geisha extraction nailed—energy overflows!"),
  L("와, 이 주변에 엄청 좋은 원두 향기 나는데요?! 한 잔만요!","Whoa, amazing roasted bean aroma around here! Pour me a cup!"),
  {st:26,mp:16,roman:2,buff:{study:0.2,food:0.2},dur:25}),

 dalisha:MK("💃",L("거울 앞 칼군무 피버","Mirror-Studio Knife-Sync Fever"),32,"#e11d48",
  L("칼각 댄스로 인맥 +1, 낭만 +3, 16초간 이동 속도 +30% 버프","Razor-sharp dance grants +1 Rep, +3 Romance & +30% speed for 16s"),
  L("원 투 쓰리 포! 동선 칼같이 맞추며 캠퍼스 런웨이를 접수한다!","5-6-7-8! Locking sharp choreography across the campus walkway!"),
  L("✨ 대성공! 원테이크 챌린지 대박 각! 주변에서 환호성이 터진다!","✨ JACKPOT! Viral dance challenge moment! Cheers erupt all around!"),
  L("와 춤선 미쳤다!! 진짜 아이돌인 줄 알았어요!!","Whoa, insane dance lines!! Thought an idol just walked by!!"),
  {rep:1,st:12,roman:3,buff:{spd:0.3,k_social:0.25},dur:16}),

 hexapoda:MK("🪲",L("풀숲 희귀 곤충 탐지 레이더","Grassland Rare-Bug Radar"),32,"#65a30d",
  L("가까운 채집 지점에 3D 빛기둥 표시 + 25초간 채집/행운 대폭 상승","Highlights nearest gathering spot + +30% gather & +5% Luck for 25s"),
  L("돋보기를 꺼내 들자 관악산 풀숲 속 작은 생명들의 움직임이 한눈에!","Pulling out your magnifier reveals every tiny wonder in the grass!"),
  L("✨ 대성공! 관악산 희귀 장수풍뎅이를 포착해 생태 도감이 반짝인다!","✨ JACKPOT! Spotted a rare Gwanak beetle—field atlas sparkles!"),
  L("오, 관악산에 그렇게 신기한 곤충도 살아요?! 같이 봐요!","Oh, such cool insects live on Gwanaksan?! Let me see!"),
  {xp:15,roman:2,sp:"forage",buff:{i_gather:0.3,luck:0.05},dur:25}),

 budeul:MK("🌿",L("0.3초 빛의 돗자리 펼치기","0.3-Second Picnic Mat Unfurl"),30,"#10b981",
  L("어디서든 즉석 피크닉! 체력 +22, 기력 +22, 낭만 +3 회복","Instant picnic anywhere! Restores +22 HP, +22 ST & +3 Romance"),
  L("착—! 학내 최고 속도로 돗자리를 펴고 햇살 한 줌을 들이마신다.","Fwoosh—! Record-speed picnic mat unfurl to soak in fresh sunshine."),
  L("✨ 대성공! 지나가던 캠퍼스 고양이까지 돗자리 귀퉁이에 자리를 잡았다!","✨ JACKPOT! Even a friendly campus cat curls up on the mat corner!"),
  L("와 저 돗자리 펴는 솜씨 보세요, 완전 버들골 프로네!!","Look at that picnic-mat snap—certified Beodeulgol pro!!"),
  {hp:22,st:22,roman:3,sp:"cat",buff:{sta:0.15},dur:20}),

 photo:MK("📷",L("암실 필름 감성 셔터","Darkroom Film Shutter"),32,"#e2e8f0",
  L("찰칵! 경험치 +16, 낭만 +3, 25초간 탐험 및 행운 보너스","Click! Grants +16 XP, +3 Romance & 25s explore/luck bonus"),
  L("찰칵— 35mm 필름 한 컷에 지금 관악의 빛과 바람을 고이 담았다.","Click— Capturing Gwanak's light and breeze on a crisp 35mm frame."),
  L("✨ 대성공! 보정 0% 인생샷 탄생! 전시회 메인 포스터 예약!","✨ JACKPOT! Zero-edit masterpiece captured—poster-worthy frame!"),
  L("오, 필름 카메라 소리 너무 좋아요! 저도 한 장 찍어 주실 수 있어요?","Ooh, love that film shutter click! Could you snap one of me too?"),
  {xp:16,roman:3,buff:{k_explore:0.25,luck:0.04},dur:25}),

 midong:MK("🎨",L("분필 바닥 명화 스케치","Chalk Sidewalk Masterpiece"),32,"#f472b6",
  L("지워지는 분필로 즉석 작품 완성! 인맥 +1, 낭만 +4, 경험치 +14","Washable chalk art grants +1 Rep, +4 Romance & +14 XP"),
  L("쓱쓱— 비 오면 지워지는 분필로 바닥에 관악산과 오리를 뚝딱 그렸다!","Sketch-sketch— Drawing Gwanak peaks & ducks in washable chalk!"),
  L("✨ 대성공! 학생들이 인증샷 줄을 서는 캠퍼스 포토존이 탄생했다!","✨ JACKPOT! Students line up for photos at your instant chalk photo-zone!"),
  L("우와!! 이거 진짜 방금 그리신 거예요?! 사진 찍어도 돼요?!","Whoa!! Did you just draw that?! Can I take a photo?!"),
  {rep:1,xp:14,roman:4,buff:{k_mini:0.25,k_social:0.2},dur:25}),

 mong:MK("🎩",L("학관 앞 비둘기 마술 쇼","Student Center Dove Magic Show"),38,"#a855f7",
  L("공중에서 반짝이는 관악페이(+800~1,800원)와 행운 +5% 소환!","Conjures +800-1,800 won out of thin air & +5% Luck for 25s!"),
  L("짜잔—! 빈 모자를 두 번 두드리자 동전과 반짝이는 카드가 쏟아진다!","Ta-da—! Two taps on an empty hat shower glittering coins and cards!"),
  L("✨ 대성공! 지폐와 함께 진짜 흰 비둘기가 우아하게 날아올랐다!","✨ JACKPOT! Crisp bills and a graceful white dove burst from the hat!"),
  L("헐?! 방금 동전 어디서 나온 거예요?! 한 번만 더 보여 주세요!!","Wait?! Where did that coin come from?! Do it one more time!!"),
  {pay:1000,roman:3,buff:{luck:0.05,i_luck:0.25},dur:25}),

 baduk:MK("⚫",L("세 수 앞을 보는 신의 한 수","Three-Moves-Ahead Divine Play"),34,"#64748b",
  L("명석한 수읽기로 MP +18, 경험치 +14, 30초간 공부 효율 +30%","Deep reading grants +18 MP, +14 XP & +30% study efficiency for 30s"),
  L("탁— 바둑돌 놓는 맑은 소리처럼 오늘 하루의 최선 수가 한눈에 보인다.","Clack— Like a crisp stone on the board, today's winning move appears."),
  L("✨ 대성공! 완벽한 묘수 발견! 시험 문제까지 미리 다 읽히는 기분이다!","✨ JACKPOT! Brilliant tesuji found—feels like reading the exam ahead!"),
  L("와, 포스가 완전 국수(國手)신데요? 한 수 배우고 싶어요!","Whoa, total Grandmaster aura! Teach me a move sometime!"),
  {mp:18,xp:14,roman:2,buff:{study:0.3,k_study:0.25},dur:30}),

 chuimsae:MK("🪘",L("얼쑤! 관악 사기 충전","Eolssu! Gwanak Spirit Boost"),30,"#ea580c",
  L("신명 나는 장단으로 체력 +18, 기력 +18, 인맥 +1, 주변 응원 효과","Rousing rhythm restores +18 HP/ST, +1 Rep & group cheer buff"),
  L("얼쑤! 좋다! 덩기덕 쿵더러러— 흥겨운 북소리에 온 캠퍼스가 들썩!","Eolssu! Jota! Thrilling drumbeats lift every footstep around!"),
  L("✨ 대성공! 지나가던 모두가 한목소리로 '얼쑤!' 화답하며 낭만 대폭발!","✨ JACKPOT! Everyone nearby shouts 'Eolssu!' back in unison!"),
  L("얼쑤!! 듣기만 해도 어깨춤이 절로 나네요!!","Eolssu!! My shoulders are dancing on their own!!"),
  {hp:18,st:18,rep:1,roman:3,sp:"cheer",buff:{k_social:0.25},dur:25}),

 dadam:MK("🍵",L("따뜻한 첫물차 한 잔","Warm First-Flush Tea Pour"),32,"#84cc16",
  L("은은한 차향으로 체력 +20, 기력 +20, MP +14 동시 회복","Delicate tea restores +20 HP, +20 ST & +14 MP together"),
  L("쫄쫄쫄— 찻잔을 데우고 첫물차를 따르자 마음이 봄눈 녹듯 풀린다.","Pour— Warming the teacup melts away every ounce of tension."),
  L("✨ 대성공! 차 마스터가 인정한 황금 수색! 체력과 정신이 완벽 회복!","✨ JACKPOT! Golden brew approved by tea masters—full calm restored!"),
  L("차 향기가 너무 좋아요. 잠깐 같이 앉아 쉬고 싶어지네요.","What a soothing tea scent—makes me want to sit and rest a while."),
  {hp:20,st:20,mp:14,roman:3,buff:{study:0.15,sta:0.15},dur:25}),

 sub:MK("🎛️",L("정체불명 장비 풀세팅 녹음","Mystery Gear Full-Rack Session"),34,"#3b82f6",
  L("화려한 믹서 불빛과 함께 경험치 +16, MP +14, 25초간 놀이/작업 보너스","Blinking mixer LEDs grant +16 XP, +14 MP & 25s work/mini boost"),
  L("녹음 버튼 ON! 빨간 LED가 켜지자 주변 소음이 완벽한 비트로 변했다!","REC ON! Red LEDs blink and campus ambience turns into crisp audio!"),
  L("✨ 대성공! 노이즈 0% 원테이크 마스터링 완료! 장비빨이 터졌다!","✨ JACKPOT! Zero-noise one-take master complete! Peak gear magic!"),
  L("우와 그 장비 진짜 멋지네요! 무슨 동아리예요? (매번 뜻이 다르대요)","Whoa, awesome gear! What's your club stand for? (Changes every time!)"),
  {xp:16,mp:14,roman:2,buff:{k_mini:0.25,k_work:0.25},dur:25}),

 geurimteo:MK("✏️",L("30초 크로키 광속 연필","30-Second Hyper-Croquis Pencil"),32,"#f59e0b",
  L("광속 스케치로 경험치 +16, 낭만 +3, 25초간 공부/놀이 효율 상승","Lightning sketch grants +16 XP, +3 Romance & study/mini boost"),
  L("사각사각사각! 30초 만에 캠퍼스 풍경 10컷이 스케치북에 쏟아졌다!","Scratch-scratch! Ten crisp campus panels fill your sketchbook in 30s!"),
  L("✨ 대성공! 편집자도 감탄할 신들린 펜선! 인맥과 낭만이 함께 올랐다!","✨ JACKPOT! God-tier ink lines worthy of serialization!"),
  L("헐 30초 만에 저렇게 그리신 거예요?! 금손이시다!!","Wait, you drew that in 30 seconds?! Pure golden hands!!"),
  {xp:16,roman:3,buff:{k_mini:0.25,k_study:0.2},dur:25}),

 deepest:MK("🧠",L("A100 풀로드 추론 (Loss 0.01)","A100 Full-Load Inference (Loss 0.01)"),32,"#00e5ff",
  L("301동 무료 A100 가동! MP +18, 경험치 +18, 30초간 공부 +30% & 행운 +4%","Fires Bldg 301 free A100s! +18 MP, +18 XP, +30% study & +4% Luck"),
  L("A100 8장 풀로드 가동! 손실 곡선이 301동 언덕처럼 시원하게 수렴한다!","8x A100 full load! The loss curve drops faster than Bldg 301 hill!"),
  L("✨ 대성공! Loss 0.001 SOTA 달성! 리뷰어 2번이 감동해 Strong Accept!!","✨ JACKPOT! Loss 0.001 SOTA! Reviewer #2 cries tears of joy: Strong Accept!!"),
  L("어?! 방금 301동에서 A100 팬 도는 소리 들린 것 같은데요?!","Wait?! Did I just hear Bldg 301's A100 fans spin up from here?!"),
  {mp:18,xp:18,roman:3,buff:{study:0.3,luck:0.04,k_study:0.25},dur:30})
};
API.CLUB_SK=CLUB_SK;

/* ───────── 8종 겸업 동아리 시너지 필살기 (2~3개 동아리 가입 시 자동 해금!) ───────── */
const SYNERGIES=[
 {id:"syn_ai_startup",i:"🚀🧠",col:"#00e5ff",
  n:L("관악 AI 스타트업 시드 펀딩","Gwanak AI Startup Seed Funding"),
  reqTxt:L("Deepest + (SCSC 또는 하나로)","Deepest + (SCSC or Hanaro)"),
  match:(j)=>j.includes("deepest")&&(j.includes("scsc")||j.includes("hanaro")),
  say:L("무료 A100 + 코드 자동화 조합 폭발! 즉석 피치덱에 시드 투자금이 꽂혔다!","Free A100s + code magic collide! Instant pitch deck lands seed funding!"),
  fx:{pay:2500,xp:30,mp:22,roman:7,buff:{study:0.35,spd:0.25},dur:30}},

 {id:"syn_rocket_mixup",i:"🚀🎭",col:"#f43f5e",
  n:L("로켓 오배송 전설의 합동 무대","Legendary Rocket-Parcel Joint Show"),
  reqTxt:L("하나로 + 관악로켓단","Hanaro + Gwanak Rocketdan"),
  match:(j)=>j.includes("hanaro")&&j.includes("rocketdan"),
  say:L("로켓 노즐과 일본어 대본이 한 무대에! 3, 2, 하나... 스미마셍 발사!!","Rocket nozzle meets Japanese script on one stage! 3, 2, Hana... Liftoff!!"),
  fx:{xp:28,rep:2,st:24,roman:8,buff:{spd:0.4,slope:0.7},dur:20}},

 {id:"syn_guerrilla_live",i:"🎸🥁",col:"#f97316",
  n:L("아크로폴리스 게릴라 합동 콘서트","Acropolis Guerrilla Joint Concert"),
  reqTxt:L("공연/음악 동아리 2곳 이상","Any 2+ Stage/Music clubs"),
  match:(j,by)=>j.filter(id=>by[id]&&by[id].cat==="stage").length>=2,
  say:L("두 공연 동아리가 즉석 합주 개시! 아크로폴리스가 순식간에 축제 무대로!","Two music clubs jam live! Acropolis transforms into a festival stage!"),
  fx:{hp:25,st:30,rep:2,roman:10,sp:"cheer",buff:{i_busk:0.45,k_social:0.35},dur:30}},

 {id:"syn_iron_athlete",i:"🏆🔥",col:"#ef4444",
  n:L("관악 체육부 철인 3종 돌파","Gwanak Varsity Triathlon Surge"),
  reqTxt:L("운동 동아리 2곳 이상","Any 2+ Sports clubs"),
  match:(j,by)=>j.filter(id=>by[id]&&by[id].cat==="sport").length>=2,
  say:L("운동부 겸업의 위엄! 20초간 관악산 어떤 경사도 평지처럼 날아오른다!","Dual-athlete power! Every Gwanaksan slope feels flat for 20 seconds!"),
  fx:{hp:32,st:35,xp:24,roman:6,buff:{spd:0.45,slope:0.85},dur:20}},

 {id:"syn_art_exhibit",i:"🎨🎬",col:"#ec4899",
  n:L("관악 야외 팝업 전시 & 상영회","Campus Pop-Up Exhibit & Screening"),
  reqTxt:L("예술/창작 동아리 2곳 이상","Any 2+ Art/Creation clubs"),
  match:(j,by)=>j.filter(id=>by[id]&&by[id].cat==="art").length>=2,
  say:L("붓, 필름, 펜이 만나 즉석 캠퍼스 전시회 개막! 관람객 팁이 쏟아진다!","Brush, film, and pen open an instant campus exhibit—tips pour in!"),
  fx:{pay:2000,rep:2,xp:26,roman:8,buff:{k_explore:0.3,k_mini:0.3},dur:30}},

 {id:"syn_healing_picnic",i:"☕🌿",col:"#10b981",
  n:L("버들골 감성 티파티 소풍","Beodeulgol Cozy Tea-Party Picnic"),
  reqTxt:L("취미/교양 동아리 2곳 이상","Any 2+ Hobby/Culture clubs"),
  match:(j,by)=>j.filter(id=>by[id]&&by[id].cat==="life").length>=2,
  say:L("돗자리 위 핸드드립 커피와 따뜻한 차! 체력, 기력, MP가 동시에 풀충전!","Pour-over coffee and warm tea on a sunlit mat—HP, ST & MP surge!"),
  fx:{hp:35,st:35,mp:25,roman:7,buff:{sta:0.25,food:0.3},dur:30}},

 {id:"syn_star_poetry",i:"🔭✨",col:"#8b5cf6",
  n:L("별빛과 예술의 융합 세미나","Starlight & Arts Fusion Salon"),
  reqTxt:L("학술/기술 1곳 + 예술/공연 1곳","1 Study/Tech + 1 Art/Stage club"),
  match:(j,by)=>j.some(id=>by[id]&&by[id].cat==="study")&&j.some(id=>by[id]&&(by[id].cat==="art"||by[id].cat==="stage")),
  say:L("이성과 감성이 공명했다! 관악산 밤하늘 아래 완벽한 융합 영감이 떠오른다!","Science meets art! Pure interdisciplinary inspiration sparks across campus!"),
  fx:{xp:32,mp:26,roman:7,buff:{study:0.3,luck:0.06},dur:30}},

 {id:"syn_triple_crown",i:"👑🎪",col:"#ffd166",
  n:L("겸업 3관왕 전설의 멀티태스커","Triple-Crown Club Multitasker"),
  reqTxt:L("아무 동아리 3곳 동시 가입","Join any 3 clubs at once"),
  match:(j)=>j.length>=3,
  say:L("세 동방의 기운이 하나로 합쳐졌다!! 모든 기술 쿨타임 -8초 & 전 능력치 폭발!","All three clubrooms resonate as one!! -8s all cooldowns & full surge!"),
  fx:{hp:28,st:28,mp:24,xp:30,roman:8,trimCd:8,buff:{spd:0.3,study:0.25,luck:0.06},dur:25}}
];
API.SYNERGIES=SYNERGIES;

/* ───────── 도우미 ───────── */
const cdUntil={};
const cdLeft=key=>Math.max(0,(cdUntil[key]||0)-now())/1000;
API.cdLeft=cdLeft;

function joined(){return T(()=>window.Clubs&&Clubs.C&&Clubs.C.joined||[],[]);}
function activeSynergies(){
  const j=joined(),by=T(()=>window.Clubs&&Clubs.BY||{},{});
  if(j.length<2)return [];
  return SYNERGIES.filter(sy=>sy.match(j,by));
}
API.activeSynergies=activeSynergies;

function rankLv(id){return T(()=>window.Clubs&&Clubs.rankIdx?Clubs.rankIdx(id)+1:1,1);}
function clubNm(id){return T(()=>window.Clubs&&Clubs.nm?Clubs.nm(id):id,id);}

function addHp(v){T(()=>window.Vitals&&Vitals.heal(v,L("동아리 특수 스킬","Club Special Skill")));}
function addMp(v){T(()=>window.Vitals&&Vitals.restoreMP(v,L("동아리 특수 스킬","Club Special Skill")));}
function addSt(v){const G=K.G();if(!G||!G.P)return;const mx=T(()=>window.Vitals&&Vitals.stMax,100)||100;G.P.st=Math.min(mx,Math.max(0,(G.P.st||0)+v));}

function nearNpc(G,rad){
  if(!G||!G.P)return null;let best=null,bd=(rad||24)**2;
  for(const n of (G.npcs||[])){if(!n||n.inside||n.vis===false)continue;
    const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}
  return best;
}

function giveTitle(id,name,cond,how){
  try{
    const X=K.X();
    if(X&&X._more&&X._more.TITLES&&!X._more.TITLES.some(t=>t[0]===id)){
      X._more.TITLES.push([id,name,cond,how]);
    }
    if(cond()){
      const St=X&&X._story;
      if(St&&St.S&&Array.isArray(St.S.titles)&&!St.S.titles.includes(name)){
        St.S.titles.push(name);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",name));K.snd("badge");
      }
    }
  }catch(_){}
}

function checkTitles(){
  const st=S();
  giveTitle("cs_use5",L("동아리 스킬 입문자","Club Skill Rookie"),()=>(S().uses||0)>=5,L("동아리 특수 스킬 5회 사용","Use club special skills 5 times"));
  giveTitle("cs_syn5",L("겸업 시너지 마스터","Club Synergy Master"),()=>(S().synUses||0)>=5,L("겸업 시너지 필살기 5회 발동","Trigger club synergy ultimates 5 times"));
  giveTitle("cs_use30",L("관악 동아리 레전드","Gwanak Club Legend"),()=>(S().uses||0)>=30,L("동아리 특수 스킬 30회 사용","Use club special skills 30 times"));
  return st;
}

/* ───────── 3D 오라 링 + 상승 스파크 (풀링 1그룹, 연출 중에만 rAF) ───────── */
let fxGrp=null,fxRing=null,fxSparks=[],fxRaf=0,fxT0=0;
function burst3D(hex,big){
  const G=K.G(),TH=window.THREE;if(!G||!G.scene||!TH||!G.P)return;
  try{
    if(!fxGrp){
      fxGrp=new TH.Group();fxGrp.name="club-skill-fx";
      fxRing=new TH.Mesh(
        new TH.RingGeometry(0.55,1.05,32),
        new TH.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.85,depthWrite:false,side:TH.DoubleSide})
      );
      fxRing.rotation.x=-Math.PI/2;fxRing.renderOrder=6;fxGrp.add(fxRing);
      const sg=new TH.BoxGeometry(0.18,0.18,0.18);
      for(let i=0;i<5;i++){
        const m=new TH.Mesh(sg,new TH.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,depthWrite:false}));
        m.renderOrder=7;fxGrp.add(m);fxSparks.push(m);
      }
      G.scene.add(fxGrp);
    }
    fxRing.material.color.set(hex||"#ffd166");
    fxSparks.forEach(m=>m.material.color.set(hex||"#ffd166"));
    fxGrp.visible=true;fxT0=now();
    const dur=big?1.45:1.1;
    const step=()=>{
      fxRaf=0;
      if(!fxGrp||!fxGrp.visible||!G.P)return;
      if(document.hidden){fxGrp.visible=false;return;}
      const dt=(now()-fxT0)/1000;
      if(dt>=dur){fxGrp.visible=false;return;}
      const p=dt/dur;
      const py=T(()=>G.hAt(G.P.x,G.P.z),0)+0.1;
      fxGrp.position.set(G.P.x,py,G.P.z);
      const sc=0.8+p*(big?5.2:3.6);
      fxRing.scale.set(sc,sc,sc);
      fxRing.material.opacity=0.85*(1-p);
      fxSparks.forEach((m,i)=>{
        const a=i*Math.PI*2/5+p*4.5;
        const r=0.5+p*(big?2.4:1.6);
        m.position.set(Math.cos(a)*r,0.4+p*(big?3.0:2.2),Math.sin(a)*r);
        m.rotation.y=p*8;m.rotation.x=p*6;
        m.material.opacity=0.95*(1-p);
      });
      if(typeof requestAnimationFrame==="function")fxRaf=requestAnimationFrame(step);
    };
    if(!fxRaf&&typeof requestAnimationFrame==="function")fxRaf=requestAnimationFrame(step);
  }catch(_){}
}

/* ───────── 상단 스페셜 배너 ───────── */
let ban=null,banT=0;
function showBanner(icon,title,line,col){
  if(typeof document==="undefined"||!document.body)return;
  try{
    if(!ban){
      ban=document.createElement("div");ban.id="cs-ban";
      ban.style.cssText="position:fixed;left:50%;top:106px;transform:translateX(-50%);z-index:46;max-width:min(92vw,540px);padding:8px 15px;border-radius:999px;background:rgba(16,24,36,.93);border:1.5px solid #ffd166;color:#fff6cc;font:600 13px/1.35 'IBM Plex Sans KR',system-ui,sans-serif;pointer-events:none;box-shadow:0 6px 22px rgba(0,0,0,.4);transition:opacity .25s;text-align:center";
      document.body.appendChild(ban);
    }
    ban.style.borderColor=col||"#ffd166";
    ban.innerHTML=`${icon} <b>${E(tr(title))}</b> <span style="color:#e9e3d5;font-weight:400">${E(tr(line))}</span>`;
    ban.style.opacity="1";ban.hidden=false;
    clearTimeout(banT);
    banT=setTimeout(()=>{if(ban){ban.style.opacity="0";setTimeout(()=>{if(ban)ban.hidden=true;},260);}},3400);
  }catch(_){}
}

/* ───────── 동아리 활동 점수 적립 & 자동 승급 확인 ───────── */
function earnClubPts(id,pts){
  try{
    const CL=window.Clubs;if(!CL||!CL.C||!CL.C.joined.includes(id))return 0;
    const st=S(),d=K.day();
    if(st.ptsDay!==d){st.ptsDay=d;st.ptsToday={};}
    const used=st.ptsToday[id]||0;
    if(used>=3)return 0;
    st.ptsToday[id]=used+1;ST.save();
    const r0=CL.rankIdx(id);
    CL.C.pts[id]=(CL.C.pts[id]||0)+pts;
    const r1=CL.rankIdx(id);
    if(r1>r0){
      const rName=CL.rankName(id);
      K.toast("🎉 "+L("{s} {s} 승급! 동아리 특수 스킬이 Lv.{#}로 강해졌습니다!","Promoted to {s} in {s}! Club Special Skill upgraded to Lv.{#}!",clubNm(id),rName,r1+1));
      K.snd("levelup");
      if(r1===2)T(()=>K.X()._.give("cl_jacket",true));
      if(r1===3)T(()=>K.G().badge("clpres_"+id,clubNm(id)+" "+L("회장","President")));
    }
    return pts;
  }catch(_){return 0;}
}

function bumpDaily(){
  const st=S(),d=K.day();
  if(st.dailyDay!==d){st.dailyDay=d;st.dailyCasts=0;}
  st.dailyCasts++;
}
function claimDaily(){
  const st=S(),d=K.day(),CL=window.Clubs;
  if(st.dailyDay!==d)st.dailyCasts=0;
  if(st.dailyDone===d){K.toast(L("오늘의 동아리 보상은 이미 받았어요","Already claimed today's club challenge reward"));return false;}
  if((st.dailyCasts||0)<2){K.toast(L("오늘 동아리 특수 스킬을 2번 시전하면 받을 수 있어요","Cast club special skills twice today to claim"));return false;}
  st.dailyDone=d;ST.save();
  const got=K.grant("clubskills","daily_"+d,{xp:35,money:2500,rep:1,why:L("오늘의 동아리 활동 챌린지","Daily Club Skill Challenge")});
  if(CL&&CL.addRoman)T(()=>CL.addRoman(5,L("오늘의 동아리 활동","Daily Club Activity")));
  K.snd("levelup");
  K.toast(`🎁 ${L("오늘의 동아리 챌린지 완료!","Daily Club Challenge Complete!")} (${K.gotTxt(got)})`);
  return true;
}
API.claimDaily=claimDaily;

/* ───────── 동아리 현장 특수 스킬 발동 ───────── */
function cast(id){
  const G=K.G(),CL=window.Clubs;
  if(!G||!CL||!CL.C)return false;
  if(!CL.C.joined.includes(id)){K.toast(L("먼저 이 동아리에 가입해 주세요!","Join this club first!"));return false;}
  const sk=CLUB_SK[id];if(!sk)return false;
  const key="club:"+id;
  const left=cdLeft(key);
  if(left>0){K.toast(L("아직 준비 중이에요 ({#}초 남음)","Recharging ({#}s left)",Math.ceil(left)));return false;}

  const lv=rankLv(id); // 1(신입)~4(회장)
  const scale=1+(lv-1)*0.2;
  const fast=!!(typeof navigator!=="undefined"&&navigator.webdriver&&/[?&]skillfast=1/.test(location.search));
  const cdSec=Math.max(12,Math.round(sk.cd*(1-(lv-1)*0.07)));
  cdUntil[key]=now()+cdSec*1000*(fast?0.01:1);

  const jackpot=Math.random()<0.2;
  const mul=scale*(jackpot?1.5:1);
  const f=sk.fx||{};
  if(f.hp)addHp(Math.round(f.hp*mul));
  if(f.st)addSt(Math.round(f.st*mul));
  if(f.mp)addMp(Math.round(f.mp*mul));
  if(f.rep&&G.P)G.P.rep=(G.P.rep||0)+f.rep;
  if(f.roman)T(()=>CL.addRoman(Math.round(f.roman*(jackpot?1.8:1)),sk.n));

  const xpAsk=Math.round((f.xp||10)*mul);
  const payAsk=f.pay?Math.round(f.pay*(jackpot?1.8:1)):(jackpot?600:0);
  const got=K.grant("clubskills","sk_"+id,{xp:xpAsk,money:payAsk,why:sk.n});
  const ptsGot=earnClubPts(id,jackpot?4:3);

  // Skills.addBuff 연동 (이동속도/오르막/공부/행운 등 충돌 없이 적용)
  if(f.buff&&window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff(key,f.buff,Math.round((f.dur||20)*(1+(lv-1)*0.12)),1,sk.i,sk.n));
  }
  // 월드 특수 효과(빛기둥/고양이/응원)
  let spNote="";
  if(f.sp&&window.Skills&&Skills._sp&&Skills._sp[f.sp]){
    spNote=T(()=>Skills._sp[f.sp](lv),"")||"";
  }

  // 상태 기록
  const st=S();st.uses++;st.byClub[id]=(st.byClub[id]||0)+1;
  if(jackpot)st.jackpots++;
  bumpDaily();
  ST.save();

  // 3D 연출 + 사운드 + 배너 + NPC 반응 + 연쇄 공명
  burst3D(sk.col,jackpot);
  K.snd(jackpot?"levelup":"good");
  const line=jackpot?sk.jack:sk.say;
  showBanner(sk.i,tr(sk.n)+" Lv."+lv,line,sk.col);
  const extras=[];
  const gt=K.gotTxt(got);if(gt)extras.push(gt);
  if(ptsGot)extras.push(L("동아리 점수 +{#}","Club pts +{#}",ptsGot));
  if(spNote)extras.push(spNote);
  K.toast(`${sk.i} ${tr(sk.n)}${extras.length?" ("+extras.join(", ")+")":""}`);

  const npc=nearNpc(G,28);
  if(npc&&sk.npc)setTimeout(()=>T(()=>G.say(npc,tr(sk.npc))),380);
  if(window.__net&&__net.me&&__net.me())T(()=>__net.emote(sk.i));
  T(()=>window.SkillsFun&&SkillsFun.triggerCombo(key));

  checkTitles();paintBar(true);
  return true;
}
API.cast=cast;

/* ───────── 겸업 시너지 필살기 발동 ───────── */
function castSynergy(synId){
  const G=K.G(),CL=window.Clubs;if(!G||!CL)return false;
  const act=activeSynergies();
  const sy=synId?act.find(s=>s.id===synId):act[0];
  if(!sy){K.toast(L("해금된 겸업 시너지 필살기가 없어요 (동아리 2곳 이상 가입)","No Synergy Ultimate unlocked yet (join 2+ clubs)"));return false;}
  const key="syn:"+sy.id;
  const left=cdLeft(key);
  if(left>0){K.toast(L("시너지 필살기 충전 중 ({#}초 남음)","Synergy Ultimate recharging ({#}s left)",Math.ceil(left)));return false;}

  const fast=!!(typeof navigator!=="undefined"&&navigator.webdriver&&/[?&]skillfast=1/.test(location.search));
  cdUntil[key]=now()+70*1000*(fast?0.01:1);

  const f=sy.fx||{};
  if(f.hp)addHp(f.hp);
  if(f.st)addSt(f.st);
  if(f.mp)addMp(f.mp);
  if(f.rep&&G.P)G.P.rep=(G.P.rep||0)+f.rep;
  if(f.roman)T(()=>CL.addRoman(f.roman,sy.n));
  if(f.trimCd)T(()=>window.Skills&&Skills.trimCd&&Skills.trimCd(f.trimCd));
  if(f.buff&&window.Skills&&Skills.addBuff)T(()=>Skills.addBuff(key,f.buff,f.dur||25,1,sy.i,sy.n));
  if(f.sp&&window.Skills&&Skills._sp&&Skills._sp[f.sp])T(()=>Skills._sp[f.sp](3));

  const got=K.grant("clubskills","syn_"+sy.id,{xp:f.xp||28,money:f.pay||0,rep:1,why:sy.n});
  for(const cid of joined())earnClubPts(cid,3);

  const st=S();st.synUses++;st.seenSyn[sy.id]=(st.seenSyn[sy.id]||0)+1;bumpDaily();ST.save();
  burst3D(sy.col,true);
  K.snd("levelup");
  showBanner(sy.i,L("⚡ 시너지 필살기: {s}","⚡ Synergy Ultimate: {s}",sy.n),sy.say,sy.col);
  const gt=K.gotTxt(got);
  K.toast(`${sy.i} ${tr(sy.n)}${gt?" ("+gt+")":""}`);

  const npc=nearNpc(G,32);
  if(npc)setTimeout(()=>T(()=>G.say(npc,tr(L("와아!! 동아리 연합 필살기 대박이다!!","Whoa!! That joint club ultimate is epic!!")))),380);
  T(()=>window.SkillsFun&&SkillsFun.triggerCombo(key));

  checkTitles();paintBar(true);
  return true;
}
API.castSynergy=castSynergy;

/* ───────── HUD 동아리 특수 스킬 바 (#cs-bar, 단축키 6~9) ───────── */
let bar=null,grip=null,box=null,lastSig="";
function css(){
  if($("cs-css"))return;
  const s=document.createElement("style");s.id="cs-css";
  s.textContent=`
#cs-bar{position:fixed;left:calc(50% + 296px);bottom:calc(8px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:4px;padding:4px 6px;border-radius:14px;background:rgba(24,20,38,.86);border:1px solid #6b5299;box-shadow:0 6px 20px #0007;z-index:7;pointer-events:auto}
@media (max-width:1220px){#cs-bar:not(.pn-moved){left:auto;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(var(--hud-bar-h,64px) + 12px + env(safe-area-inset-bottom,0px))}}
@media (max-width:760px),(max-height:500px) and (pointer:coarse){#cs-bar:not(.pn-moved){right:auto;left:50%;transform:translateX(-50%);bottom:calc(var(--hud-bar-h,62px) + 58px + env(safe-area-inset-bottom,0px))}#cs-bar button{width:36px;height:36px;font-size:16px}}
#cs-bar .pn-grip{cursor:grab;padding:0 3px;font-size:13px;opacity:.55;user-select:none;-webkit-user-select:none;touch-action:none}
#cs-bar .cs-slots{display:flex;align-items:center;gap:5px}
#cs-bar button{pointer-events:auto;position:relative;width:40px;height:40px;border-radius:11px;border:1px solid #7d62ad;background:rgba(32,26,50,.94);color:#fff;font-size:18px;padding:0;touch-action:manipulation;cursor:pointer}
#cs-bar button:hover,#cs-bar button:focus-visible{border-color:#ffd166}
#cs-bar button.syn{border-color:#ffd166;background:linear-gradient(135deg,#3b2554,#5a3b18)}
#cs-bar button.cd{opacity:.52}
#cs-bar button .k{position:absolute;left:3px;top:1px;font-size:9px;color:#cbbce6}
#cs-bar button .c{position:absolute;inset:auto 0 2px 0;font-size:10px;color:#ffd166;text-align:center}
body.ui-clean #cs-bar,body.smash #cs-bar,body.ph-sheet #cs-bar,body.hx-imm #cs-bar,body.ui-typing #cs-bar,body.tour-photo #cs-bar,body.wl-fight #cs-bar,body.minigame-open #cs-bar,body:has(#card:not([hidden])) #cs-bar,body:has(.ui-ov:not([hidden])) #cs-bar,body:has(#gm-menu:not([hidden])) #cs-bar{display:none!important}
.cs-box{padding:8px 10px;border-radius:10px;background:rgba(122,90,200,.14);border:1px solid rgba(180,150,255,.3);margin:8px 0}
.cs-syn{padding:7px 9px;border-radius:8px;background:rgba(255,209,102,.1);border:1px solid rgba(255,209,102,.32);margin:5px 0}
.cs-syn.off{opacity:.62;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.15)}`;
  document.head.appendChild(s);
}

function ensurePanel(){
  if(!bar||bar.dataset.pn||!window.Panels||!grip)return;
  try{window.Panels.make(bar,{id:"csbar",title:L("동아리 스킬","Club Skills"),icon:"🎪",handle:grip,min:true,close:true});}catch(_){}
}

function paintBar(force){
  const G=K.G(),R=K.R();if(!G||!R||!R.started)return;
  const j=joined();
  if(!j.length){if(bar)bar.style.display="none";lastSig="";return;}
  const syns=activeSynergies();
  const sig=j.map(id=>id+Math.ceil(cdLeft("club:"+id))).join("|")+"#"+(syns[0]?syns[0].id+Math.ceil(cdLeft("syn:"+syns[0].id)):"");
  if(!force&&sig===lastSig){ensurePanel();return;}
  lastSig=sig;
  if(!bar){
    css();
    bar=document.createElement("div");bar.id="cs-bar";
    grip=document.createElement("span");grip.className="pn-grip";grip.textContent="⠿";grip.title=tr(L("끌어서 옮기기","Drag to move"));
    box=document.createElement("div");box.className="cs-slots";
    bar.append(grip,box);document.body.appendChild(bar);
    bar.addEventListener("click",e=>{
      const b=e.target.closest("button[data-cs]");if(!b)return;
      e.preventDefault();const v=b.dataset.cs;
      if(v==="guide")openGuide(null);
      else if(v.startsWith("syn:"))castSynergy(v.slice(4));
      else cast(v);
    });
  }
  ensurePanel();
  if(!bar.classList.contains("pn-closed"))bar.style.display="flex";
  let html=j.map((id,idx)=>{
    const sk=CLUB_SK[id];if(!sk)return "";
    const c=Math.ceil(cdLeft("club:"+id));
    return `<button type="button" data-cs="${E(id)}" class="${c?"cd":""}" title="${E(tr(sk.n))} (Lv.${rankLv(id)})"><span class="k">${6+idx}</span>${sk.i}${c?`<span class="c">${c}</span>`:""}</button>`;
  }).join("");
  if(syns.length){
    const sy=syns[0],c=Math.ceil(cdLeft("syn:"+sy.id));
    html+=`<button type="button" data-cs="syn:${E(sy.id)}" class="syn ${c?"cd":""}" title="${E(tr(sy.n))}"><span class="k">9</span>⚡${c?`<span class="c">${c}</span>`:""}</button>`;
  }
  html+=`<button type="button" data-cs="guide" title="${E(tr(L("동아리 특수 스킬 & 시너지 도감","Club Special Skills & Synergy Guide")))}">📖</button>`;
  box.innerHTML=html;
}
API.paintBar=paintBar;

// 단축키 6, 7, 8 (동아리 스킬 1~3), 9 (시너지 필살기)
if(typeof addEventListener==="function"){
  addEventListener("keydown",e=>{
    if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!/^[6-9]$/.test(e.key))return;
    const G=K.G(),R=K.R();if(!G||!R||!R.started)return;
    const tg=e.target&&e.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tg||""))return;
    const card=$("card");if(card&&!card.hidden)return;
    if(G.SM&&G.SM.on)return;
    if(document.body&&(document.body.classList.contains("wl-fight")||document.body.classList.contains("minigame-open")))return;
    if(document.querySelector&&document.querySelector(".ui-ov:not([hidden]),#gm-menu:not([hidden]),#mg-ov:not([hidden])"))return;
    const j=joined();if(!j.length)return;
    const k=+e.key;
    if(k===9){if(activeSynergies().length){e.preventDefault();castSynergy();}}
    else{const cid=j[k-6];if(cid){e.preventDefault();cast(cid);}}
  });
}

/* ───────── 동아리 특수 스킬 & 시너지 도감 카드 ───────── */
function openGuide(tab,back){
  const G=K.G(),CL=window.Clubs;if(!G)return;css();
  tab=tab||"mine";
  const j=joined(),syns=activeSynergies(),st=S();
  let body="";
  if(tab==="mine"){
    const today=K.day(),dCasts=st.dailyDay===today?(st.dailyCasts||0):0,dDone=st.dailyDone===today;
    body+=`<p class="note">${E(L("동아리에 가입하면 즉시 고유 현장 특수 스킬(단축키 6~8, 채팅 /동아리)이 생기고, 2개 이상 겸업하면 시너지 필살기(단축키 9, 채팅 /시너지)가 열립니다! 동아리 직급이 오르면 스킬도 강해져요.","Join any club to unlock its instant field special skill (keys 6-8 or chat /club), and join 2+ clubs for Synergy Ultimates (key 9 or /synergy)! Skills level up as your club rank rises."))}</p>`;
    body+=`<div class="cs-box"><b>🎯 ${E(L("오늘의 동아리 활동 챌린지","Today's Club Skill Challenge"))}:</b> ${E(L("특수 스킬 2회 시전 ({#}/2)","Cast club skills twice ({#}/2)",Math.min(2,dCasts)))} ${dDone?"✅":dCasts>=2?"🎁":""}<br><small>${E(dDone?L("오늘의 챌린지 보상을 완료했어요!","Today's challenge reward claimed!"):L("완료 보상: +35 XP, +2,500원, 낭만 +5","Reward: +35 XP, +2,500 won, +5 Romance"))}</small></div>`;
    body+=`<p class="note">${E(L("누적 스킬 사용 {#}회 / 시너지 발동 {#}회 / 대성공 {#}회","Total Casts {#} / Synergies {#} / Jackpots {#}",st.uses,st.synUses,st.jackpots))}</p>`;
    if(j.length){
      body+=j.map((id,idx)=>{
        const sk=CLUB_SK[id];if(!sk)return "";
        const lv=rankLv(id),c=Math.ceil(cdLeft("club:"+id)),cnt=st.byClub[id]||0;
        return `<div class="cs-box"><b>[${6+idx}] ${sk.i} ${E(sk.n)}</b> <small>(${E(clubNm(id))} Lv.${lv}, ${E(L("사용 {#}회","used {#}x",cnt))}${c?", "+c+"s":""})</small><br><small>${E(sk.d)}</small></div>`;
      }).join("");
    }else{
      body+=`<div class="cs-box"><p>${E(L("아직 가입한 동아리가 없어요! 동아리에 가입하면 35개마다 제각각 재미있는 특수 스킬과 8종 겸업 시너지 필살기를 바로 쓸 수 있어요.","No club joined yet! Join any of the 35 clubs to unlock hilarious special skills and 8 Synergy Ultimates right away."))}</p></div>`;
    }
    if(syns.length){
      body+=syns.map(sy=>`<div class="cs-syn"><b>[9] ${sy.i} ${E(sy.n)}</b> <small>(${E(L("활성 시너지","Active Synergy"))})</small><br><small>${E(sy.say)}</small></div>`).join("");
    }
  }else if(tab==="synergy"){
    body+=`<p class="note">${E(L("동아리를 2~3곳 겸업하면 특별한 시너지 필살기가 자동으로 열립니다!","Combine 2-3 clubs to unlock these 8 powerful Synergy Ultimates automatically!"))}</p>`;
    body+=SYNERGIES.map(sy=>{
      const on=syns.some(x=>x.id===sy.id);
      return `<div class="cs-syn ${on?"":"off"}"><b>${on?"⚡ ":"🔒 "}${sy.i} ${E(sy.n)}</b> <small>(${E(sy.reqTxt)})</small><br><small>${E(sy.say)}</small></div>`;
    }).join("");
  }else{
    const list=T(()=>CL&&CL.DATA&&CL.DATA.CLUBS||[],[]);
    body+=`<p class="note">${E(L("35개 전 동아리 특수 스킬 목록입니다. 동아리에 가입하면 바로 쓸 수 있어요!","All 35 club special skills. Join any club to unlock its skill immediately!"))}</p><div style="max-height:280px;overflow:auto">`;
    body+=list.map(c=>{
      const sk=CLUB_SK[c.id];if(!sk)return "";
      const has=j.includes(c.id);
      return `<div class="cs-box" style="margin:4px 0;padding:6px 8px"><b>${sk.i} ${E(clubNm(c.id))} — ${E(sk.n)}</b>${has?" ✔":""}<br><small>${E(sk.d)}</small></div>`;
    }).join("")+"</div>";
  }

  G.cardOpen("🎪 "+L("동아리 특수 스킬 & 시너지","Club Special Skills & Synergies"),L("가입 동아리 {#}/3, 시너지 {#}개","Clubs {#}/3, Synergies {#}",j.length,syns.length),body);
  if(tab==="mine"){
    const today=K.day(),dCasts=st.dailyDay===today?(st.dailyCasts||0):0,dDone=st.dailyDone===today;
    if(dCasts>=2&&!dDone)G.act("🎁 "+L("오늘의 동아리 챌린지 보상 받기!","Claim Daily Club Reward!"),()=>{if(claimDaily())openGuide("mine",back);},true);
    for(const id of j){const sk=CLUB_SK[id];if(sk)G.act(`⚡ ${sk.i} ${sk.n}`,()=>{G.closeCard();cast(id);},true);}
    if(syns.length)G.act(`⚡ ${syns[0].i} ${syns[0].n}`,()=>{G.closeCard();castSynergy(syns[0].id);},true);
  }
  if(tab!=="mine")G.act(L("⭐ 내 동아리 스킬","⭐ My Club Skills"),()=>openGuide("mine",back));
  if(tab!=="synergy")G.act(L("⚡ 시너지 조합표 (8종)","⚡ Synergy Recipes (8)"),()=>openGuide("synergy",back));
  if(tab!=="all")G.act(L("📋 전체 35개 스킬 보기","📋 All 35 Club Skills"),()=>openGuide("all",back));
  if(CL&&CL.listCard&&j.length<3)G.act(L("✍️ 동아리 구경 및 가입","✍️ Browse & Join Clubs"),()=>CL.listCard());
  G.act(L("닫기","Close"),back||G.closeCard);
}
API.openGuide=openGuide;

/* ───────── Clubs UX 개선 훅 (join, leave, clubCard, hub) ───────── */
function hookClubs(){
  const CL=window.Clubs,G=K.G();
  if(!CL||CL._csHooked)return false;
  CL._csHooked=1;

  // 1) 가입 시 새로 열린 특수 스킬과 시너지 즉시 안내 + 바 갱신
  const origJoin=CL.join;
  CL.join=function(id,quiet){
    const prevSyn=activeSynergies().map(s=>s.id);
    const ok=origJoin.apply(this,arguments);
    if(ok){
      const sk=CLUB_SK[id];
      if(sk&&!quiet)K.toast(`⚡ ${L("새 동아리 특수 스킬 해금: {s} (단축키 6~8 또는 오른쪽 아래 바!)","New Club Skill unlocked: {s} (Keys 6-8 or bottom-right bar!)",sk.n)}`);
      const nowSyn=activeSynergies().filter(s=>!prevSyn.includes(s.id));
      if(nowSyn.length&&!quiet){
        const sy=nowSyn[0];
        setTimeout(()=>{showBanner(sy.i,L("⚡ 겸업 시너지 해금!","⚡ Club Synergy Unlocked!"),sy.n,sy.col);K.snd("badge");},500);
      }
      paintBar(true);
    }
    return ok;
  };

  // 2) 탈퇴 시 바 갱신
  const origLeave=CL.leave;
  CL.leave=function(){
    const ok=origLeave.apply(this,arguments);
    if(ok)paintBar(true);
    return ok;
  };

  // 3) 동아리 카드(clubCard)에 특수 스킬 박스, 시너지 미리보기, 길 안내, 즉시 스킬 시전 버튼 추가
  const origCard=CL.clubCard;
  CL.clubCard=function(id,b){
    const r=origCard.apply(this,arguments);
    try{
      css();
      const sk=CLUB_SK[id],j=joined(),isIn=j.includes(id),by=CL.BY||{};
      const cb=$("cbody");
      if(cb&&sk){
        // 이 동아리가 관여하는 시너지 찾기
        const hyp=isIn?j:[...j,id];
        const matchSyn=SYNERGIES.filter(sy=>sy.match(hyp,by)&&(!isIn||sy.match(j,by)));
        const synHtml=matchSyn.length?`<div style="margin-top:5px;font-size:12px;color:#ffd875">${L("⚡ 시너지 연결: {s}","⚡ Unlocks Synergy: {s}",matchSyn.map(s=>s.i+" "+s.n).join(", "))}</div>`:"";
        const boxEl=document.createElement("div");boxEl.className="cs-box";
        boxEl.innerHTML=`<b>⚡ ${E(L("현장 특수 스킬","Field Special Skill"))}: ${sk.i} ${E(sk.n)}</b> <small>(${isIn?"Lv."+rankLv(id):L("가입 즉시 해금","Instant on join")}, ${sk.cd}s)</small><br><small>${E(sk.d)}</small>${synHtml}`;
        cb.appendChild(boxEl);
      }
      // 죽은 안내 버튼("학생회관 동방에서 활동할 수 있어요", ()=>{})을 실제 길 안내 버튼으로 교체!
      const acts=$("cacts");
      if(acts&&isIn){
        const dead=[...acts.querySelectorAll("button")].find(x=>/활동할 수 있어요/.test(x.textContent||""));
        if(dead){
          const c=by[id];
          dead.textContent=tr(c&&c.at==="eng"?L("🧭 301동/학생회관 동방으로 걸어가기","🧭 Walk to Bldg 301 / Student Center Room"):L("🧭 학생회관 동방으로 걸어가기","🧭 Walk to Student Center Room"));
          dead.onclick=()=>{
            const tgt=CL.place(c&&c.at==="eng"?"eng":"SU");
            G.closeCard();
            if(tgt&&tgt.c){try{G.walkTo(tgt.c[0],tgt.c[1],tgt.point?null:tgt);}catch(_){}K.toast(L("{s} 동방으로 이동합니다","Walking to {s} clubroom",clubNm(id)));}
          };
        }
        if(sk)G.act(`⚡ ${sk.i} ${sk.n}`,()=>{G.closeCard();cast(id);},true);
      }
      G.act(L("📖 동아리 스킬 & 시너지 도감","📖 Club Skills & Synergies"),()=>openGuide("mine",()=>CL.clubCard(id,b)));
    }catch(e){console.warn("[clubskills] clubCard",e);}
    return r;
  };

  // 4) 동아리 허브(hub)에 활성 시너지 요약, 오늘의 동아리 챌린지, 도감 버튼 연결
  const origHub=CL.hub;
  CL.hub=function(){
    const r=origHub.apply(this,arguments);
    try{
      css();
      const syns=activeSynergies(),cb=$("cbody"),st=S(),today=K.day();
      const dCasts=st.dailyDay===today?(st.dailyCasts||0):0,dDone=st.dailyDone===today;
      if(cb){
        const dm=document.createElement("div");dm.className="cs-box";
        dm.innerHTML=`<b>🎯 ${E(L("오늘의 동아리 챌린지","Today's Club Challenge"))}:</b> ${E(L("특수 스킬 2회 시전 ({#}/2)","Cast skills twice ({#}/2)",Math.min(2,dCasts)))} ${dDone?"✅":dCasts>=2?"🎁":""}`;
        cb.appendChild(dm);
        if(syns.length){
          const d=document.createElement("div");d.className="cs-syn";
          d.innerHTML=`<b>⚡ ${E(L("활성 겸업 시너지 ({#}개)","Active Synergies ({#})",syns.length))}:</b> ${syns.map(s=>`${s.i} ${E(s.n)}`).join(", ")}`;
          cb.appendChild(d);
        }
      }
      if(dCasts>=2&&!dDone)G.act("🎁 "+L("오늘의 동아리 챌린지 보상 받기!","Claim Daily Club Reward!"),()=>{if(claimDaily())CL.hub();},true);
      G.act(L("⚡ 동아리 특수 스킬 & 시너지 ({#})","⚡ Club Special Skills & Synergies ({#})",syns.length),()=>openGuide("mine",()=>CL.hub()));
    }catch(e){console.warn("[clubskills] hub",e);}
    return r;
  };

  return true;
}

/* ───────── 채팅 /동아리, /시너지 슬래시 명령 연동 ───────── */
function hookSlash(){
  const JA=window.JobActs;if(!JA||!JA.slash||JA.slash._cs)return false;
  const orig=JA.slash;
  JA.slash=function(text){
    const t=String(text||"").trim();
    if(/^\/(동아리|club)(\s|$)/i.test(t)){
      const j=joined();
      if(!j.length){K.toast(L("가입한 동아리가 없어요","No club joined yet"));return true;}
      const ready=j.find(id=>cdLeft("club:"+id)<=0)||j[0];
      cast(ready);return true;
    }
    if(/^\/(시너지|synergy)(\s|$)/i.test(t)){
      castSynergy();return true;
    }
    return orig.apply(this,arguments);
  };
  JA.slash._cs=1;
  return true;
}

/* ───────── 부팅 ───────── */
K.ready(()=>{
  let tries=0;
  (function waitClubs(){
    hookSlash();
    if(hookClubs()||tries++>80){
      checkTitles();paintBar(true);
      return;
    }
    setTimeout(waitClubs,250);
  })();
  setTimeout(hookSlash,2000);

  K.entry("clubskills",{
    icon:"⚡",
    label:L("동아리 특수 스킬","Club Special Skills"),
    sub:L("35개 동아리 고유 현장 스킬과 8종 겸업 시너지 필살기","35 unique club skills & 8 multi-club Synergy Ultimates"),
    fn:()=>openGuide("mine",null),
    badge:()=>joined().length?`${joined().length}/3`:L("35종","35")
  });

  setInterval(()=>{if(!document.hidden)paintBar(false);},500);

  API.ready=true;
  console.log("[CLUBSKILLS] ready");
});
})();
