/* 관악 RPG 직업 몸짓 줄 (job-acts.js) — window.JobActs
   사용자 2026-11-30 "캐릭터들의 스킬같은게 대화창 근처에 있으면 좋겠는데, 풍수사나 오리나 암튼 직업들의 특별한 스킬이 모션이나 대화방 스킬 형태로 있으면 좋을듯".
   - 대화창(#net-box) 바로 위에 작은 버튼 줄. 휴대폰은 채팅 시트(#ph-chat) 입력칸 위.
     1) 직업 행동(jobquests.js rp.act, JobQuests.doAct) 2) 이 파일의 직업 몸짓 2~3개(신분마다 고유 자세 + 바닥 무늬) 3) 열린 직업 고유 기술(skills-ext.js, Skills.use, 남은 대기 초).
   - 몸짓은 꾸밈이라 MP, 대기 없음(같은 몸짓 6초 쉼). 풍수사 나침반은 이 자리 기운 점수와 오르막 쪽을 알려 주고, 오리의 자하연 안부는
     로봇 쀽이 뺙이(robo-duck.js)가 떠 있으면 둘을 불러 준다. 근처 NPC가 그 직업에 맞는 말로 대답(jobquests.json rp.npc).
   - 대화방 기술: 채팅 입력칸에 / 를 치면 몸짓과 기술 목록이 뜨고, "/나침반" 처럼 이름 일부로 쓰면 몸짓 + 근처 채팅에 행동 한 줄(💬 단추를 켜면 버튼으로 써도 채팅에 올림).
     함께하기 접속 중에는 다른 사람 화면에 내 머리 위 이모지(__net.emote)가 뜬다. 서버는 이모트를 4글자로 자르고 ZWJ를 지우니 아이콘은 ZWJ 없는 이모지만.
   - 보상: 하루 3번까지 근처 NPC가 대답하면 사회 경험치 4(Balance.grant). 칭호 하나(몸짓 30번).
   가볍게: 자세는 쓰는 동안만 rAF 하나, 바닥 무늬는 메시 하나를 다시 쓴다(모양별 지오메트리 4개를 처음 쓸 때 만든다). 버튼 줄은 1초마다 바뀐 게 있을 때만 다시 그린다.
   저장: localStorage "gwanak-jobacts-v1" {v,uses,day,dn,chat}. ?jobacts=0 끄기.
   API: window.JobActs = {SIG, list(role), play(id,{chat}), slash(text), render(), S} */
(function(){
"use strict";
if(window.JobActs)return;
const API=window.JobActs={off:false};
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);

/* ───────── 몸짓 자료: [id, 아이콘, 이름, 자세, 무늬, 행동 한 줄, 특수] ─────────
   자세: spin waddle flap salute point pointup hop stretch bow think type stir gaze crouch cheer drive strum shh sweep lift march stamp twist
   무늬: "모양:색" 모양 ring(원) octa(팔각) hex(육각) sq(네모) */
const S_=(id,i,n,p,fx,a,sp)=>({id,i,n,p,fx,a,sp:sp||null});
const SIG={
 student:[S_("st_hl","✏️",L("형광펜 긋기","Highlighter Stroke"),"type","ring:ffe066",L("(형광펜으로 허공에 밑줄을 긋는다) 여기, 시험에 나온다.","(Draws a highlighter line in the air) This part will be on the exam.")),
  S_("st_jk","🧥",L("과잠 휘날리기","Varsity Jacket Swirl"),"spin","ring:6cc8ff",L("(과잠을 휙 걸친다) 오늘도 관악으로 출근.","(Swings on the varsity jacket) Off to Gwanak again today."))],
 grad:[S_("gr_pp","🧪",L("피펫 들기","Raise the Pipette"),"lift","hex:9be27a",L("(피펫 눈금을 확인한다) 10마이크로리터, 정확해.","(Checks the pipette) Ten microliters, exactly.")),
  S_("gr_rv","📄",L("리뷰 털어내기","Shake Off the Review"),"stretch","ring:c3a6ff",L("(어깨를 털고 일어선다) 리뷰어 2번님, 다음엔 꼭 설득해 볼게요.","(Shakes out the shoulders) Reviewer 2, I'll win you over next time."))],
 prof:[S_("pf_bd","📐",L("판서","Chalkboard Writing"),"point","sq:f3ecd9",L("(허공에 식을 적는다) 여기까지가 오늘 진도입니다.","(Writes an equation in the air) That's where we stop today.")),
  S_("pf_at","📋",L("출석 부르기","Roll Call"),"think","ring:ffd166",L("(출석부를 넘긴다) 오늘은 모두 왔네요. 좋습니다.","(Flips the attendance sheet) Everyone's here today. Good."))],
 staff:[S_("sf_st","🔖",L("도장 쾅","Stamp!"),"stamp","sq:ff8a65",L("(서류에 도장을 쾅) 접수 완료입니다.","(Stamps the form) Your application is received.")),
  S_("sf_no","🔔",L("번호표 호출","Calling the Number"),"point","ring:ffd166",L("(호출 벨을 누른다) 37번 손님, 이쪽 창구로 오세요.","(Presses the bell) Number 37, this window please."))],
 hiker:[S_("hk_ya","🙌",L("야호","Yo-ho!"),"stretch","ring:9be27a",L("(두 팔을 번쩍) 야호! 메아리가 연주대까지 간다.","(Throws both arms up) Yo-ho! The echo reaches Yeonjudae.")),
  S_("hk_pole","🥾",L("스틱 짚기","Trekking Poles"),"march","ring:a8d08d",L("(등산 스틱을 짚는다) 천천히 가도 정상은 안 도망가요.","(Plants the poles) Go slow, the summit isn't going anywhere."))],
 rider:[S_("rd_hm","⛑️",L("헬멧 딸깍","Helmet Click"),"lift","ring:ffb74d",L("(헬멧 끈을 딸깍) 안전이 제일 빠른 길.","(Clicks the helmet strap) Safety is the fastest route.")),
  S_("rd_ok","📦",L("배달 완료","Delivered"),"point","sq:ffd166",L("(문 앞 사진을 찰칵) 배달 완료, 맛있게 드세요!","(Snaps a doorstep photo) Delivered, enjoy your meal!"))],
 guard:[S_("gd_sl","🫡",L("경례","Salute"),"salute","ring:6cc8ff",L("(반듯하게 경례) 오늘 밤도 이상 없습니다.","(Salutes crisply) All clear again tonight.")),
  S_("gd_fl","🔦",L("손전등 순찰","Flashlight Patrol"),"sweep","ring:fff3b0",L("(손전등을 좌우로 비춘다) 거기 누구... 아, 고양이구나.","(Sweeps the flashlight) Who's there... oh, a cat."))],
 duck:[S_("dk_wd","🦆",L("뒤뚱 걸음","Waddle"),"waddle","ring:8fd3ff",L("(뒤뚱뒤뚱) 꽥, 꽥. 길 비켜 주셔서 고마워요.","(Waddle waddle) Quack, quack. Thanks for making way.")),
  S_("dk_fl","💦",L("날개 털기","Wing Shake"),"flap","ring:8fd3ff",L("(파르르 날개를 턴다) 물방울이 반짝 흩어진다.","(Shakes the wings) Droplets sparkle and scatter.")),
  S_("dk_hi","🪷",L("자하연 안부","Hello to Jahayeon"),"bow","octa:f7a8c4",L("(자하연 쪽으로 고개를 숙인다) 쀽이, 뺙이, 잘 지내지?","(Bows toward Jahayeon) Ppyuki, Byaki, doing well?"),"robo")],
 driver:[S_("dv_wh","🚌",L("핸들 돌리기","Turn the Wheel"),"drive","ring:7bd389",L("(핸들을 크게 돌린다) 이번 정류장은 공대입니다.","(Turns the big wheel) Next stop, College of Engineering.")),
  S_("dv_hn","📯",L("출발 안내","Departure Call"),"point","ring:ffd166",L("(빵빵) 뛰지 마세요, 다음 차 금방 와요.","(Beep beep) No need to run, the next bus is coming soon."))],
 cat:[S_("ct_st","🐈",L("기지개","Big Stretch"),"crouch","ring:ffcc80",L("(앞발을 쭉 뻗고 기지개) 으냐아앙.","(Stretches the front paws) Nyaaawn.")),
  S_("ct_kk","🐾",L("꾹꾹이","Kneading"),"type","ring:ffcc80",L("(꾹꾹, 꾹꾹) 여기 자리 따뜻하다.","(Knead, knead) This spot is warm.")),
  S_("ct_br","🍞",L("식빵 굽기","Loaf Mode"),"crouch","sq:e0b07a",L("(앞발을 접고 식빵 자세) 움직이지 않겠다.","(Tucks the paws into a loaf) Not moving."))],
 cook:[S_("ck_st","🥄",L("솥 젓기","Stir the Pot"),"stir","ring:ffab76",L("(큰 솥을 휘휘 젓는다) 오늘 국은 간이 딱이야.","(Stirs the big pot) Today's soup is seasoned just right.")),
  S_("ck_sv","🍚",L("배식 인사","Serving Greeting"),"bow","ring:fff3b0",L("(식판에 밥을 퍼 준다) 많이 드세요, 더 있어요!","(Scoops rice onto a tray) Eat up, there's more!"))],
 exchange:[S_("ex_ht","🫶",L("손 하트","Hand Heart"),"lift","ring:ff8fb1",L("(조금 서툴게 손 하트) 이거 맞아요? 한국식 인사?","(A slightly clumsy hand heart) Is this right? The Korean way?")),
  S_("ex_tr","📱",L("번역기 켜기","Translator App"),"type","sq:6cc8ff",L("(휴대폰을 내민다) '학식은 어디예요?' 번역기가 크게 읽었다.","(Holds out the phone) \"Where is the cafeteria?\" the app reads aloud."))],
 gosi:[S_("gs_ep","🎧",L("귀마개 꾹","Earplugs In"),"lift","ring:b0bec5",L("(귀마개를 꾹) 지금부터 아무것도 안 들린다.","(Presses in earplugs) From now on, I hear nothing.")),
  S_("gs_rd","📚",L("기출 회독","Past Exam Review"),"think","sq:c3a6ff",L("(기출 문제집을 넘긴다) 이 문제, 세 번째 만남이다.","(Flips the past exams) Meeting this problem for the third time."))],
 alum:[S_("al_lt","☕",L("우리 때는","Back in My Day"),"gaze","ring:d7a86e",L("(먼 산을 본다) 우리 때는 셔틀이 이렇게 자주 안 왔어.","(Gazes at the mountain) The shuttle didn't come this often in my day.")),
  S_("al_ph","📸",L("모교 인증샷","Alma Mater Photo"),"salute","ring:ffd166",L("(정문 앞에서 찰칵) 십 년 만에 같은 자리, 같은 브이.","(Snaps a photo at the Main Gate) Ten years later, same spot, same V."))],
 visitor:[S_("vs_mp","🗺️",L("지도 펼치기","Unfold the Map"),"lift","sq:ffe066",L("(지도를 돌려 본다) 여기가... 아, 거꾸로였다.","(Turns the map around) This is... oh, it was upside down.")),
  S_("vs_wow","🤩",L("감탄","Wow"),"gaze","ring:ffd166",L("(건물을 올려다본다) 우와, 캠퍼스가 산이네요!","(Looks up at the buildings) Wow, the campus is a mountain!"))],
 resident:[S_("rs_dg","🐕",L("강아지 산책","Dog Walk"),"march","ring:a8d08d",L("(목줄을 살짝 당긴다) 천천히, 냄새는 다 맡고 가자.","(Tugs the leash gently) Slowly, sniff everything first.")),
  S_("rs_hi","🙋",L("이웃 인사","Neighborly Hello"),"cheer","ring:ffd166",L("(손을 흔든다) 오늘 날씨 좋네요, 산책하기 딱이에요.","(Waves) Nice weather today, perfect for a walk."))],
 pungsu:[S_("ps_cp","🧭",L("나침반 돌리기","Spin the Compass"),"spin","octa:ffd166",L("(패철을 돌린다) 음, 바늘이 멈추길 기다린다.","(Turns the geomancer's compass) Hmm, waiting for the needle to settle."),"myeongdang"),
  S_("ps_qi","🌀",L("기운 모으기","Gather the Energy"),"stir","octa:c3a6ff",L("(두 손으로 기운을 모은다) 관악산 불기운, 오늘은 조금만 빌려 갈게요.","(Gathers energy with both hands) Gwanaksan's fire energy, I'll borrow just a little today.")),
  S_("ps_sn","🏞️",L("배산임수 보기","Mountain Behind, Water Ahead"),"gaze","hex:9be27a",L("(뒤를 돌아 산을, 앞을 보며 물을 찾는다) 등은 산에 기대고, 앞은 트였다.","(Looks back at the mountain, then ahead for water) Back to the mountain, open in front."))],
 monk:[S_("mk_hj","🙏",L("합장","Palms Together"),"bow","ring:ffe0b2",L("(조용히 합장) 오늘도 평안하시길.","(Presses palms together quietly) May your day be peaceful.")),
  S_("mk_mt","🪵",L("목탁","Moktak"),"stamp","ring:d7a86e",L("(톡, 톡, 톡) 목탁 소리에 발걸음이 느려진다.","(Tok, tok, tok) Footsteps slow at the sound of the moktak."))],
 pastor:[S_("pt_bl","🕊️",L("축복 인사","Blessing"),"lift","ring:fff3b0",L("(두 손을 펼친다) 오늘 하루도 잘 해낼 거예요.","(Opens both hands) You'll do just fine today.")),
  S_("pt_ls","👂",L("끄덕끄덕","Nodding Along"),"think","ring:b3e5fc",L("(고개를 끄덕이며 듣는다) 그랬구나. 더 말해도 돼요.","(Nods while listening) I see. Feel free to say more."))],
 rotc:[S_("rc_sl","🫡",L("경례","Salute"),"salute","sq:7bd389",L("(절도 있게 경례) 충성!","(Salutes sharply) Loyalty!")),
  S_("rc_mr","🏃",L("제자리 구보","Running in Place"),"march","ring:7bd389",L("(하나, 둘, 셋, 넷) 제자리 구보 시작!","(One, two, three, four) Running in place, go!"))],
 butler:[S_("bt_ch","🥫",L("간식 흔들기","Shake the Treat"),"sweep","ring:ffcc80",L("(간식 봉지를 살랑살랑) 나와도 돼, 무서운 사람 아니야.","(Shakes the treat pouch) You can come out, I'm not scary.")),
  S_("bt_bl","😌",L("느린 눈 깜빡","Slow Blink"),"crouch","ring:ffe0b2",L("(쪼그려 앉아 천천히 눈을 깜빡인다) 고양이 말로 '좋아해'.","(Crouches and blinks slowly) Cat for \"I like you\"."))],
 librarian:[S_("lb_sh","🤫",L("쉿","Shh"),"shh","ring:b0bec5",L("(검지를 입에 댄다) 쉿, 여기는 열람실이에요.","(Finger to lips) Shh, this is the reading room.")),
  S_("lb_sv","📚",L("책 꽂기","Shelving"),"lift","sq:d7a86e",L("(책을 가지런히 꽂는다) 청구기호 순서대로, 완벽해.","(Shelves the books neatly) Call number order, perfect."))],
 squirrel:[S_("sq_ac","🌰",L("도토리 묻기","Bury an Acorn"),"crouch","ring:c69c6d",L("(땅을 파고 도토리를 묻는다) 어디 묻었는지는... 나중에 생각하자.","(Digs and buries an acorn) Where I buried it... I'll think about that later.")),
  S_("sq_tl","🐿️",L("꼬리 흔들기","Tail Flick"),"hop","ring:e0b07a",L("(통통 뛰며 꼬리를 흔든다) 찍찍!","(Hops and flicks the tail) Squeak!")),
  S_("sq_ck","😤",L("볼 빵빵","Puffed Cheeks"),"think","ring:c69c6d",L("(양 볼에 도토리를 가득) 우물우물.","(Cheeks full of acorns) Munch munch."))],
 creator:[S_("cr_op","🎬",L("오프닝 인사","Opening Greeting"),"cheer","ring:ff6b6b",L("(카메라를 보며) 안녕하세요, 오늘은 관악 캠퍼스 브이로그!","(To the camera) Hi everyone, today's a Gwanak campus vlog!")),
  S_("cr_sb","👍",L("구독 좋아요","Like and Subscribe"),"point","ring:ff6b6b",L("(손가락으로 아래를 가리킨다) 구독, 좋아요, 알림 설정!","(Points down) Like, subscribe, and hit the bell!"))],
 clicker:[S_("cl_fg","🖐️",L("손가락 풀기","Finger Warm-up"),"type","sq:6cc8ff",L("(손가락을 하나씩 푼다) 59초... 60초... 지금!","(Loosens each finger) 59... 60... now!")),
  S_("cl_f5","🔄",L("새로고침 연타","Refresh Spam"),"type","ring:6cc8ff",L("(새로고침, 새로고침) 자리 났다!","(Refresh, refresh) A seat opened up!"))],
 clubpres:[S_("cp_pr","📢",L("부원 모집","Recruiting"),"cheer","ring:ffd166",L("(전단을 흔든다) 신입 부원 모집! 간식 있어요!","(Waves flyers) New members wanted! There are snacks!")),
  S_("cp_mt","🔔",L("회의 시작","Meeting Start"),"stamp","ring:ffab76",L("(박수 두 번) 자, 회의 시작할게요. 오늘 안건은 엠티 장소!","(Two claps) Okay, let's start. Today's agenda: the retreat venue!"))],
 gardener:[S_("gn_wt","💧",L("물뿌리개","Watering Can"),"sweep","ring:9be27a",L("(물뿌리개를 기울인다) 쑥쑥 자라라.","(Tilts the watering can) Grow, grow.")),
  S_("gn_sl","🌱",L("흙 고르기","Tending the Soil"),"crouch","hex:a8d08d",L("(쪼그려 앉아 흙을 고른다) 이 꽃은 봄에 필 거예요.","(Crouches and tends the soil) This one will bloom in spring."))],
 catphoto:[S_("cf_sh","📷",L("셔터","Shutter"),"lift","sq:f3ecd9",L("(찰칵, 찰칵) 고양이가 하품하는 순간을 잡았다.","(Click, click) Caught the cat mid-yawn.")),
  S_("cf_lo","🐈",L("고양이 눈높이","Cat's-eye Angle"),"crouch","ring:ffcc80",L("(바닥에 바짝 엎드린다) 고양이 눈높이에서 보면 세상이 다르다.","(Lies flat on the ground) The world looks different at cat height."))],
 stargazer:[S_("sg_sk","🔭",L("하늘 보기","Skywatch"),"gaze","ring:b3c7ff",L("(밤하늘을 올려다본다) 저기, 오리온자리 허리띠.","(Looks up at the night sky) There, Orion's belt.")),
  S_("sg_pt","⭐",L("별 잇기","Connect the Stars"),"pointup","hex:fff3b0",L("(손끝으로 이어 본다) 하나, 둘, 셋. 저게 북두칠성.","(Traces with a fingertip) One, two, three. That's the Big Dipper."))],
 menuchef:[S_("mc_ts","🧂",L("간 보기","Taste Test"),"stir","ring:ffab76",L("(작은 숟가락으로 맛을 본다) 음, 소금 한 꼬집.","(Tastes with a small spoon) Hmm, a pinch of salt.")),
  S_("mc_pl","🍽️",L("플레이팅","Plating"),"lift","ring:f3ecd9",L("(접시에 소스를 휙) 학식에도 예쁨이 필요하다.","(Swooshes sauce on the plate) Cafeteria food deserves to look pretty too."))],
 tourguide:[S_("tg_fl","🚩",L("깃발 들기","Raise the Flag"),"pointup","ring:ff6b6b",L("(깃발을 높이 든다) 여러분, 저를 따라오세요!","(Raises the flag high) Everyone, follow me!")),
  S_("tg_in","🎙️",L("명소 소개","Introducing the Sight"),"point","ring:ffd166",L("(손을 펼친다) 이쪽이 바로 자하연입니다. 사진 찍기 좋은 곳이에요.","(Opens a hand) This is Jahayeon. A great photo spot."))],
 tutor:[S_("tt_rd","✏️",L("핵심 짚기","Key Point"),"point","ring:ff6b6b",L("(빨간 펜으로 동그라미) 여기, 시험에 꼭 나와.","(Circles in red pen) This one is definitely on the test.")),
  S_("tt_st","💯",L("칭찬 도장","Praise Stamp"),"stamp","sq:ffd166",L("(참 잘했어요 도장을 쾅) 오늘 숙제 완벽!","(Stamps \"Well done\") Today's homework, perfect!"))],
 reporter:[S_("rp_mm","🗒️",L("받아 적기","Taking Notes"),"type","sq:f3ecd9",L("(수첩에 빠르게 적는다) 방금 그 말씀, 인용해도 될까요?","(Scribbles fast) May I quote what you just said?")),
  S_("rp_mc","🎤",L("마이크 내밀기","Hold Out the Mic"),"point","ring:ffd166",L("(마이크를 내민다) 한 말씀 부탁드립니다!","(Holds out the mic) A few words, please!"))],
 cheer:[S_("ch_go","📣",L("응원 동작","Cheer Move"),"cheer","ring:ff6b6b",L("(팔을 크게 뻗는다) 관악! 관악! 힘내라!","(Thrusts both arms) Gwanak! Gwanak! Go!")),
  S_("ch_wv","🌊",L("파도타기","The Wave"),"stretch","ring:6cc8ff",L("(두 팔을 위로 쭉) 파도 받아 주세요!","(Arms straight up) Pass the wave along!"))],
 lostfound:[S_("lf_gl","🧤",L("주인 찾습니다","Looking for the Owner"),"lift","ring:ffd166",L("(장갑 한 짝을 든다) 이거 잃어버리신 분!","(Holds up one glove) Did anyone lose this?")),
  S_("lf_lp","🔎",L("돋보기","Magnifying Glass"),"crouch","ring:b0bec5",L("(돋보기로 벤치 밑을 살핀다) 오늘도 우산 하나 발견.","(Checks under the bench) Found another umbrella today."))],
 busker:[S_("bk_st","🎸",L("스트럼","Strum"),"strum","ring:ffab76",L("(줄을 한 번 쓸어내린다) 첫 곡 들어갑니다.","(Strums once) Here's the first song.")),
  S_("bk_bw","🙇",L("공연 인사","Curtain Bow"),"bow","ring:ffd166",L("(모자를 벗고 인사) 들어 주셔서 고마워요!","(Tips the hat and bows) Thanks for listening!"))],
 yaksuman:[S_("ys_dr","🫗",L("약수 한 모금","A Sip of Spring Water"),"lift","ring:8fd3ff",L("(바가지를 기울인다) 캬, 이 맛에 아침마다 올라오지.","(Tilts the dipper) Ahh, this is why I climb up every morning.")),
  S_("ys_tw","🤸",L("허리 돌리기","Waist Twists"),"twist","ring:a8d08d",L("(허리를 휘휘) 하나 둘, 하나 둘!","(Twists the waist) One two, one two!"))]};
const GEN=[S_("gen_wv","👋",L("손 흔들기","Wave"),"cheer","ring:ffd166",L("(크게 손을 흔든다) 안녕하세요!","(Waves big) Hello!"))];
L("이 자리 기운 {#}점, {s}쪽이 든든하다.","Energy here: {#} points. The {s} side feels solid.");L("이 자리 기운 {#}점, 사방이 고르다.","Energy here: {#} points. Even on all sides.");
L("쀽이와 뺙이가 안테나를 깜빡였다.","Ppyuki and Byaki blinked their antennas.");

/* ───────── 상태 ───────── */
const KEY="gwanak-jobacts-v1";
let S={v:1,uses:0,day:"",dn:0,chat:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S,o);}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const dayKey=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
let G=null,R=null;
const role=()=>T(()=>R.started?R.role:null,null);
const list=r=>SIG[r||role()]||GEN;
const online=()=>T(()=>__net.status()==="online"&&!!__net.me(),false);

/* ───────── 자세 엔진 (emote-wheel.js와 같은 뼈대: model.userData.rig 의 aL aR lL lR) ───────── */
let cur=null,raf=0;
const rig=()=>T(()=>G.P.obj.userData.model.userData.rig,null);
const model=()=>T(()=>G.P.obj.userData.model,null)||T(()=>G.P.obj.children[0],null);
function reset(){const r=rig(),m=model();if(m){m.position.y=0;m.rotation.set(0,0,0);}if(r){r.aL.rotation.set(0,0,-0.08);r.aR.rotation.set(0,0,0.08);r.lL.rotation.set(0,0,0);r.lR.rotation.set(0,0,0);}}
function pose(p,t){const r=rig(),m=model();if(!m)return;const s=Math.sin(t*9),s2=Math.sin(t*5),ab=Math.abs;m.position.y=0;m.rotation.set(0,0,0);
  if(r){r.aL.rotation.set(0,0,-0.08);r.aR.rotation.set(0,0,0.08);r.lL.rotation.set(0,0,0);r.lR.rotation.set(0,0,0);}
  const A=(a,x,z)=>{if(r){r[a].rotation.x=x;r[a].rotation.z=z||0;}};
  switch(p){
  case "spin":m.rotation.y=t*Math.PI*1.2;A("aL",-1.3,0.2);A("aR",-1.3,-0.2);break;
  case "waddle":m.rotation.z=Math.sin(t*8)*0.2;A("aL",0,-0.5-0.25*ab(Math.sin(t*8)));A("aR",0,0.5+0.25*ab(Math.sin(t*8)));if(r){r.lL.rotation.x=0.3*Math.sin(t*8);r.lR.rotation.x=-0.3*Math.sin(t*8);}break;
  case "flap":A("aL",0,-0.4-0.9*ab(Math.sin(t*14)));A("aR",0,0.4+0.9*ab(Math.sin(t*14)));m.position.y=ab(Math.sin(t*7))*0.12;break;
  case "salute":A("aR",-2.5,-0.6);m.rotation.x=-0.04;break;
  case "point":A("aR",-1.55,0.1);m.rotation.y=Math.sin(t*1.5)*0.25;break;
  case "pointup":A("aR",-2.9,0.15);m.position.y=ab(Math.sin(t*3))*0.03;break;
  case "hop":m.position.y=ab(Math.sin(t*7))*0.28;A("aL",-0.6,-0.2);A("aR",-0.6,0.2);break;
  case "stretch":A("aL",-2.9-0.1*s2,0.25);A("aR",-2.9+0.1*s2,-0.25);m.position.y=Math.min(1,t*2)*0.06;break;
  case "bow":m.rotation.x=Math.min(1,t*2.5)*0.55*(t<1.6?1:Math.max(0,(2.3-t)/0.7));A("aL",-0.5,0.4);A("aR",-0.5,-0.4);break;
  case "think":A("aR",-2.2,-0.9);A("aL",-0.9,0.7);m.rotation.z=Math.sin(t*1.6)*0.06;break;
  case "type":A("aL",-1.2+0.18*s,0.15);A("aR",-1.2-0.18*s,-0.15);m.rotation.x=0.08;break;
  case "stir":A("aR",-1.2+0.35*Math.sin(t*6),-0.3+0.35*Math.cos(t*6));A("aL",-1.0,0.2);m.rotation.x=0.1;break;
  case "gaze":m.rotation.x=-0.22;A("aR",-2.4,-0.3);break;
  case "crouch":m.position.y=-0.32*Math.min(1,t*3);m.rotation.x=0.35*Math.min(1,t*3);A("aL",-1.1,0.1);A("aR",-1.1,-0.1);if(r){r.lL.rotation.x=-0.9*Math.min(1,t*3);r.lR.rotation.x=-0.9*Math.min(1,t*3);}break;
  case "cheer":A("aL",-2.6+0.5*s,0.3);A("aR",-2.6-0.5*s,-0.3);m.position.y=ab(s2)*0.06;break;
  case "drive":A("aL",-1.3+0.3*Math.sin(t*3),0.2);A("aR",-1.3-0.3*Math.sin(t*3),-0.2);m.rotation.z=Math.sin(t*3)*0.06;break;
  case "strum":A("aL",-1.3,0.6);A("aR",-0.7+0.3*ab(Math.sin(t*8)),-0.5);m.rotation.y=0.2;break;
  case "shh":A("aR",-2.4,-1.2);m.rotation.x=0.05;break;
  case "sweep":A("aR",-1.4,-0.3+0.8*Math.sin(t*3));m.rotation.y=Math.sin(t*3)*0.35;break;
  case "lift":A("aL",-1.6-0.1*s2,0.25);A("aR",-1.6+0.1*s2,-0.25);break;
  case "march":if(r){r.lL.rotation.x=0.55*Math.sin(t*9);r.lR.rotation.x=-0.55*Math.sin(t*9);}A("aL",-0.5*Math.sin(t*9),0);A("aR",0.5*Math.sin(t*9),0);m.position.y=ab(Math.sin(t*9))*0.06;break;
  case "stamp":{const k=ab(Math.sin(t*4));A("aR",-1.6+1.0*k,-0.1);m.rotation.x=0.12*k;break;}
  case "twist":m.rotation.y=Math.sin(t*4)*0.7;A("aL",-1.5,0.3);A("aR",-1.5,-0.3);break;}}
function loop(now){raf=0;if(!cur||!G)return;const t=(now-cur.t0)/1000,P=G.P;
  if(Math.hypot(P.x-cur.x,P.z-cur.z)>0.06||P.inside||P.riding||t>cur.dur){stop();return;}
  pose(cur.p,t);fxStep(t);raf=requestAnimationFrame(loop);}
function stop(){cur=null;if(raf){cancelAnimationFrame(raf);raf=0;}T(()=>reset());fxHide();}

/* ───────── 바닥 무늬: 메시 하나, 모양별 지오메트리 ───────── */
let fx=null;const GEO={};
const SEG={ring:40,octa:8,hex:6,sq:4};
function fxShow(spec){if(!window.THREE||!G.scene)return;const [k,c]=String(spec||"ring:ffd166").split(":");const kind=SEG[k]?k:"ring";
  try{if(!GEO[kind])GEO[kind]=new THREE.RingGeometry(0.75,1,SEG[kind]);
    if(!fx){fx=new THREE.Mesh(GEO[kind],new THREE.MeshBasicMaterial({transparent:true,opacity:0.7,depthWrite:false,side:THREE.DoubleSide}));fx.rotation.x=-Math.PI/2;fx.renderOrder=4;G.scene.add(fx);}
    fx.geometry=GEO[kind];fx.material.color.set("#"+(c||"ffd166"));fx.visible=true;fx.userData.kind=kind;fxStep(0);}catch(_){fx=null;}}
function fxStep(t){if(!fx||!fx.visible)return;const P=G.P;const ph=(t%1.2)/1.2;const sc=0.8+ph*2.4;
  fx.position.set(P.x,T(()=>G.hAt(P.x,P.z),0)+0.06,P.z);fx.scale.set(sc,sc,sc);fx.rotation.z=fx.userData.kind==="ring"?0:t*0.8;fx.material.opacity=0.75*(1-ph);}
function fxHide(){if(fx)fx.visible=false;}

/* ───────── 머리 위 말풍선 ───────── */
let bub=null,bubT=0;
function meBubble(txt){try{dropBub();if(!G.makeLabel)return;bub=G.makeLabel(String(txt).slice(0,44));bub.scale.multiplyScalar(0.42);bub.position.y=2.9;G.P.obj.add(bub);clearTimeout(bubT);bubT=setTimeout(dropBub,3200);}catch(_){bub=null;}}
function dropBub(){if(!bub)return;try{G.P.obj.remove(bub);bub.material.map&&bub.material.map.dispose();bub.material.dispose();}catch(_){}bub=null;}

/* ───────── 특수 ───────── */
const DIRS=["북","북동","동","남동","남","남서","서","북서"];
function hash(a,b){let h=(a*73856093)^(b*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0);}
const SP={
 // 풍수사: 둘레 8방향 18m 높이를 재서 가장 높은 쪽(등 뒤의 산)과 기운 점수(높이 차 + 자리마다 정해진 값, 같은 자리는 늘 같은 점수)
 myeongdang(){const P=G.P;const h0=T(()=>G.hAt(P.x,P.z),0);let best=-1,bd=0;
   for(let i=0;i<8;i++){const a=i*Math.PI/4;const dx=Math.sin(a)*18,dz=-Math.cos(a)*18;const d=T(()=>G.hAt(P.x+dx,P.z+dz),h0)-h0;if(d>bd){bd=d;best=i;}}
   const score=Math.max(31,Math.min(99,48+(hash(Math.round(P.x/15),Math.round(P.z/15))%28)+Math.round(Math.min(20,bd*3))));
   return best>=0&&bd>0.8?`이 자리 기운 ${score}점, ${DIRS[best]}쪽이 든든하다.`:`이 자리 기운 ${score}점, 사방이 고르다.`;},
 // 오리: 로봇 쀽이 뺙이가 떠 있으면(자하연 200m 안) 둘을 부른다
 robo(){const RD=window.RoboDuck;if(!RD||RD.state!=="on")return "";return T(()=>RD.call("both"),false)?"쀽이와 뺙이가 안테나를 깜빡였다.":"";}};

/* ───────── 근처 NPC 대답 ───────── */
function nearNpc(rad){let best=null,bd=rad*rad;for(const n of (G.npcs||[])){if(!n||n.inside||n.vis===false)continue;const d=(n.x-G.P.x)**2+(n.z-G.P.z)**2;if(d<bd){bd=d;best=n;}}return best;}
L("몸짓 인사","Gesture greeting");L("(따라 해 본다)","(Tries copying you)");L("오, 멋있다!","Oh, cool!");L("(웃으며 고개를 끄덕인다)","(Nods with a smile)");
const GENRE=["(따라 해 본다)","오, 멋있다!","(웃으며 고개를 끄덕인다)"];
function react(r){const n=nearNpc(8);if(!n)return false;const ls=T(()=>JobQuests.D.jobs[r].rp.npc,null)||GENRE;const line=ls[(Math.random()*ls.length)|0];
  setTimeout(()=>T(()=>G.say(n,tr(line))),700);
  const d=dayKey();if(S.day!==d){S.day=d;S.dn=0;}
  if(S.dn<3){S.dn++;T(()=>Balance.grant("social","jobact:"+r+":"+(n.id!=null?n.id:n.name||"npc"),{xp:4,why:L("몸짓 인사","Gesture greeting")}));}
  return true;}

/* ───────── 쓰기 ───────── */
L("밖에서 할 수 있어요","You can do this outside");L("잠깐 쉬었다 해요","Take a short break first");
const last={};
function find(id){const r=role();return list(r).find(s=>s.id===id)||null;}
function play(id,o){o=o||{};G=window.__g||G;const s=find(id);if(!s||!G||!G.P)return false;const P=G.P;
  if(P.inside||P.riding){T(()=>G.toast(L("밖에서 할 수 있어요","You can do this outside")));return false;}
  const t=performance.now();if(last[id]&&t-last[id]<6000&&!o.force){T(()=>G.toast(L("잠깐 쉬었다 해요","Take a short break first")));return false;}last[id]=t;
  T(()=>Emote.stop());stop();
  cur={p:s.p,t0:t,x:P.x,z:P.z,dur:s.p==="bow"?2.4:2.8};fxShow(s.fx);if(!raf)raf=requestAnimationFrame(loop);
  let line=tr(s.a);const extra=s.sp&&SP[s.sp]?SP[s.sp]():"";if(extra)line+=" "+tr(extra);
  meBubble(s.i+" "+tr(s.n));T(()=>G.toast(`${s.i} ${line}`));T(()=>__audio.play("click"));
  react(role()||"");
  if(online()){T(()=>__net.emote(s.i));if(o.chat||(S.chat&&!o.quiet))T(()=>__net.say(`${s.i} ${line}`,"near"));}
  S.uses++;save();titles();render(true);return true;}
function useSkill(key,o){o=o||{};const ok=T(()=>Skills.use(key),false);if(!ok)return false;const x=T(()=>Skills.resolve(key),null);G=window.__g||G;
  if(x&&G&&G.P&&!G.P.inside&&!G.P.riding){T(()=>Emote.stop());stop();cur={p:"lift",t0:performance.now(),x:G.P.x,z:G.P.z,dur:1.8};fxShow("octa:ffd166");if(!raf)raf=requestAnimationFrame(loop);
    if(online()){T(()=>__net.emote(x.i));if(o.chat||S.chat)T(()=>__net.say(`${x.i} ${tr(x.n)}${x.say?": "+tr(x.say):""}`,"near"));}}
  render(true);return true;}
function jobAct(){const r=role();const a=T(()=>JobQuests.D.jobs[r].rp.act,null);if(!a)return false;T(()=>JobQuests.doAct());if(online()){T(()=>__net.emote(a.e));if(S.chat)T(()=>__net.say(`${a.e} ${tr(a.s)}`,"near"));}return true;}

/* ───────── 버튼 목록: 직업 행동 + 몸짓 + 열린 직업 기술 ───────── */
L("직업 행동","Job action");L("직업 기술","Job skill");L("몸짓","Gesture");
function items(){const r=role();if(!r)return [];const out=[];
  const a=T(()=>JobQuests.D.jobs[r].rp.act,null);if(a)out.push({k:"act",i:a.e,n:tr(a.l),t:L("직업 행동","Job action")});
  for(const s of list(r))out.push({k:"sig:"+s.id,i:s.i,n:tr(s.n),t:L("몸짓","Gesture"),cmd:s.n});
  T(()=>Skills.jobList(r).forEach((s,i)=>{if(s.p)return;const key=`j:${r}:${i}`;if(!Skills.jLevel(r,i))return;
    out.push({k:"sk:"+key,i:s.i,n:tr(s.n),t:L("직업 기술","Job skill"),cd:Math.ceil(T(()=>Skills.cdLeft(key),0)),cmd:s.n});}));
  return out;}
function run(k,o){if(k==="act")return jobAct();if(k.startsWith("sig:"))return play(k.slice(4),o);if(k.startsWith("sk:"))return useSkill(k.slice(3),o);return false;}

/* ───────── 채팅 / 명령 ───────── */
L("/ 직업 몸짓과 기술","/ job gestures and skills");L("그런 몸짓이나 기술이 없어요","No gesture or skill by that name");
const norm=s=>String(s||"").toLowerCase().replace(/\s+/g,"");
function matches(q){q=norm(q);const it=items().filter(x=>x.k!=="act");if(!q)return it;return it.filter(x=>norm(x.n).includes(q)||norm(x.cmd).includes(q)||norm(x.k).includes(q));}
function slash(text){const m=/^\/(\S.*)?$/.exec(String(text||"").trim());if(!m)return false;const q=m[1]||"";const hit=matches(q)[0];
  if(!q||!hit){T(()=>G.toast(q?L("그런 몸짓이나 기술이 없어요","No gesture or skill by that name"):L("/ 직업 몸짓과 기술","/ job gestures and skills")));return true;}
  run(hit.k,{chat:true});return true;}
let sug=null,sugFor=null;
function showSug(inp){const v=inp.value;if(!/^\//.test(v)||!role()){hideSug();return;}const ms=matches(v.slice(1)).slice(0,8);if(!ms.length){hideSug();return;}
  css();if(!sug){sug=document.createElement("div");sug.id="ja-sug";sug.setAttribute("role","listbox");document.body.appendChild(sug);
    sug.addEventListener("pointerdown",e=>e.preventDefault());
    sug.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;const f=sugFor;run(b.dataset.k,{chat:true});if(f){f.value="";}hideSug();});}
  sugFor=inp;sug.innerHTML=ms.map(x=>`<button type="button" role="option" data-k="${E(x.k)}">${x.i} <b>/${E(x.n)}</b> <small>${E(tr(x.t))}${x.cd?` ${x.cd}s`:""}</small></button>`).join("");
  const rc=inp.getBoundingClientRect();sug.style.left=Math.max(6,rc.left)+"px";sug.style.bottom=(innerHeight-rc.top+6)+"px";sug.style.width=Math.max(220,rc.width)+"px";sug.hidden=false;}
function hideSug(){if(sug)sug.hidden=true;}
function hookInput(inp,host){if(!inp||inp._ja)return;inp._ja=1;
  // 넷 코드(net.js, ui-phone.js)의 Enter 처리보다 먼저: 감싸는 상자에서 capture로 받는다
  host.addEventListener("keydown",e=>{if(e.target!==inp||e.key!=="Enter"||e.isComposing)return;const v=inp.value.trim();if(!/^\//.test(v))return;
    e.preventDefault();e.stopImmediatePropagation();e.stopPropagation();slash(v);inp.value="";hideSug();},true);
  inp.addEventListener("input",()=>showSug(inp));inp.addEventListener("blur",()=>setTimeout(hideSug,150));
  try{if(!/\//.test(inp.placeholder))inp.placeholder=inp.placeholder+", "+tr(L("/ 직업 몸짓과 기술","/ job gestures and skills"));}catch(_){}}

/* ───────── 화면: 대화창 위 버튼 줄 ───────── */
function css(){if($("ja-css"))return;const s=document.createElement("style");s.id="ja-css";s.textContent=`
.ja-bar{display:flex;gap:3px;flex-wrap:wrap;align-items:center;margin:4px 0 0;pointer-events:auto}
.ja-bar button{position:relative;min-width:30px;height:30px;border-radius:9px;border:1px solid #ffffff2a;background:rgba(27,39,51,.85);color:#f3ecd9;font:15px/1 system-ui,sans-serif;padding:0 5px;cursor:pointer;touch-action:manipulation}
.ja-bar button:hover,.ja-bar button:focus-visible{background:#f0b33a;color:#1b1b1b}
.ja-bar button.sk{border-color:#ffd16677}.ja-bar button.cd{opacity:.5}.ja-bar button .c{position:absolute;right:1px;bottom:0;font-size:9px;color:#ffd166}
.ja-bar .sep{width:1px;height:20px;background:#ffffff26;margin:0 2px}.ja-bar button.ch{font-size:12px;opacity:.6}.ja-bar button.ch.on{opacity:1;border-color:#9fd3ff}
.ja-bar .lb{font-size:11px;color:#c8bfa8;margin-right:2px}
#ja-sug{position:fixed;z-index:70;display:flex;flex-direction:column;gap:2px;background:#17222cf2;border:1px solid #3a4b5c;border-radius:10px;padding:4px;max-height:50vh;overflow:auto}
#ja-sug button{text-align:left;border:0;background:transparent;color:#f3ecd9;font:13px/1.4 'IBM Plex Sans KR',system-ui,sans-serif;padding:4px 6px;border-radius:7px;cursor:pointer}
#ja-sug button:hover,#ja-sug button:focus{background:#2a3a4a}#ja-sug small{color:#aab}
body.ui-clean .ja-bar.nb{display:none}html body.phone .ja-bar.nb{display:none!important}
#ph-chat .ja-bar{padding:0 10px}#ph-chat .ja-bar button{height:34px;min-width:36px;font-size:17px}`;document.head.appendChild(s);}
L("💬 켜면 몸짓을 근처 채팅에도 올려요","When 💬 is on, gestures also post to nearby chat");L("직업 몸짓","Job gestures");
let lastSig="";
function barHTML(it){const parts=[];let prev="";
  for(const x of it){const g=x.k.split(":")[0];if(prev&&g!==prev)parts.push(`<span class="sep"></span>`);prev=g;
    parts.push(`<button type="button" data-k="${E(x.k)}" class="${g==="sk"?"sk":""}${x.cd?" cd":""}" title="${E(x.n)} (${E(tr(x.t))})" aria-label="${E(x.n)}">${x.i}${x.cd?`<span class="c">${x.cd}</span>`:""}</button>`);}
  parts.push(`<span class="sep"></span><button type="button" data-k="chat" class="ch${S.chat?" on":""}" title="${E(tr(L("💬 켜면 몸짓을 근처 채팅에도 올려요","When 💬 is on, gestures also post to nearby chat")))}" aria-pressed="${S.chat}">💬</button>`);
  return parts.join("");}
function mount(host,before,cls){if(!host)return null;let el=host.querySelector(".ja-bar");if(el)return el;css();el=document.createElement("div");el.className="ja-bar "+cls;el.setAttribute("role","toolbar");el.setAttribute("aria-label",tr(L("직업 몸짓","Job gestures")));
  const ref=before?host.querySelector(before):null;if(ref)host.insertBefore(el,ref);else host.appendChild(el);
  el.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;e.preventDefault();e.stopPropagation();
    if(b.dataset.k==="chat"){S.chat=!S.chat;save();render(true);return;}run(b.dataset.k);});
  for(const t of ["keydown","keyup"])el.addEventListener(t,e=>{if(e.key===" "||e.key==="Enter")e.stopPropagation();});
  return el;}
function render(force){if(API.off)return;const it=items();const sig=it.map(x=>x.k+(x.cd||0)).join("|")+S.chat+(document.body.classList.contains("phone")?"p":"")+(!!$("net-box"))+(!!$("ph-chat"));
  if(!force&&sig===lastSig)return;lastSig=sig;
  const nb=$("net-box"),ph=$("ph-chat");
  const a=mount(nb,"#net-input","nb"),b=mount(ph,".in","ph");
  const h=it.length?barHTML(it):"";for(const el of [a,b])if(el){el.innerHTML=h;el.hidden=!it.length;}
  T(()=>hookInput($("net-msg"),nb));T(()=>hookInput(ph&&ph.querySelector(".in input"),ph));}

/* ───────── 칭호 ───────── */
let titled=false;
function titles(){if(titled)return true;try{const X=window.RPGX;if(!X||!X._more||!X._more.TITLES)return false;titled=true;
  X._more.TITLES.push(["ja_30",L("몸으로 말하는 사람","Speaks with Gestures"),()=>S.uses>=30,L("직업 몸짓 30번","Use job gestures 30 times")]);return true;}catch(_){return false;}}

/* ───────── 붙이기 ───────── */
function boot(){if(typeof document==="undefined")return;if(/[?&]jobacts=0/.test(location.search)){API.off=true;return;}
  G=window.__g;R=window.__rpg;if(!G||!G.P||!R){setTimeout(boot,600);return;}
  setInterval(()=>{if(document.hidden)return;try{render(false);}catch(e){if(!API._err){API._err=1;console.warn("[JobActs]",e);}}},1000);
  let n=0;const tt=()=>{if(!titles()&&n++<30)setTimeout(tt,1000);};tt();
  render(true);console.log("[JobActs] ready");}
Object.assign(API,{SIG,GEN,list,play,slash,render,run,items,matches,_sp:SP,get S(){return S;}});
if(typeof document!=="undefined"){if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();}
})();
