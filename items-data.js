/* 관악 아이템 자료 (items-data.js) — window.ItemsData
   재료(몬스터 드랍, 채집, 학과, 희귀), 학과, 채집 지점, 드랍 원천, 제작대, 레시피, 상점을 한곳에 둔다. 코드는 items.js(드랍, 제작), shops.js(상점).
   - 재료 키는 rpg-deep.js의 재료 주머니(D.mat, 저장 inventory.materials)를 같이 쓴다. 기존 7종(paper, bean, wire, yarn, herb, fur, chip)도 여기서 등급과 값을 매긴다.
   - rar: 0 흔함, 1 보통, 2 드묾, 3 희귀, 4 전설. v: 기준 값(원). 상점 판매가는 v의 일부라 사고팔기로 돈이 불지 않는다.
   - 레시피 un: "auto"(재료를 모두 한 번씩 손에 넣으면 해금), "learn"(상점 레시피 쪽지, 보스 전리품), {tree:n}(스킬트리 손재주 갈래 n단계 이상).
   - 장비 품질: 보통(기본), 좋음(주 능력치 +1), 걸작(주 능력치 +1, 둘째 +1, 특성 1.5배). 아이템 id: cr_<레시피>, cr_<레시피>_q2, cr_<레시피>_q3.
   - 장비 특성 pk: craft(제작 품질 구간), luck(드랍 운), gather(채집 한 개 더), sell(판매가), buy(구매 할인), gig(알바 수입), busk(버스킹 수입), talk(말솜씨 솜씨), study(공부 솜씨).
   - 소모품: st(체력, 지금 게임의 스태미나), hp, mp(HP/MP 창이 생기면 읽는 값), cond, skill, rep, mental. rpg-world useItem이 st, cond, skill, rep, mental을 처리한다.
   Node에서 검증: tests/itemscheck.js */
(function(root){
"use strict";
const RAR=[{n:"흔함",c:"#b8c0c8"},{n:"보통",c:"#6fd36f"},{n:"드묾",c:"#4aa8ff"},{n:"희귀",c:"#c27bff"},{n:"전설",c:"#ffb340"}];
/* [id, 이름, 이모지, 등급, 값, 설명] */
const M=(id,n,e,rar,v,d,tag)=>({id,n,e,rar,v,d,tag:tag||"misc"});
const MATS=[
 // 기존 재료 주머니
 M("paper","과제 종이","📄",0,300,"제출하고 남은 과제 종이. 어디에나 쓴다.","base"),
 M("bean","커피콩","☕",0,400,"식당과 카페 근처에서 굴러다니는 커피콩.","base"),
 M("wire","전선 조각","🔌",0,500,"공대 쪽에서 주운 짧은 전선.","base"),
 M("yarn","실뭉치","🧶",0,500,"자하연 오작교 근처에서 주운 실.","base"),
 M("herb","관악산 약초","🌿",1,700,"산자락에서 뜯은 약초. 차로 끓이면 좋다.","base"),
 M("fur","고양이 털","🐈",1,600,"캠퍼스 고양이가 남기고 간 털 뭉치.","base"),
 M("chip","고장 난 칩","💾",1,900,"공대 폐부품 상자에서 나온 칩.","base"),
 // 몬스터 드랍
 M("alarm_spring","알람 태엽","⏰",1,800,"9시 수업이 떨어뜨린 태엽. 아직도 조금씩 째깍거린다.","drop"),
 M("freeride","무임승차 영수증","🧾",0,350,"조별과제가 흘린 영수증. 이름이 하나 빠져 있다.","drop"),
 M("signal","끊긴 신호 조각","📶",1,800,"와이파이 한 칸이 끊어질 때 떨어지는 조각. 들고 있으면 버퍼링이 덜하다는 소문.","drop"),
 M("sweat","오르막 땀방울","💧",0,300,"공대 오르막이 흘린 땀. 짭짤하다.","drop"),
 M("retake_stamp","재수강 도장","🔁",1,900,"두 번째는 다르다는 다짐이 새겨진 도장.","drop"),
 M("bolt","킥보드 나사","🔩",0,350,"방치된 킥보드와 공사장에서 빠진 나사.","drop"),
 M("feather","까치 깃털","🪶",0,300,"까치와 비둘기가 남기고 간 깃털.","drop"),
 M("acorn","도토리","🌰",0,300,"청설모가 묻어 두고 잊은 도토리.","drop"),
 M("reject_seal","리젝 봉인","📧",2,2200,"리젝 메일을 달래고 받은 봉인. 다음 투고에 행운을.","drop"),
 M("coin","자판기 동전","🪙",0,400,"자판기 밑에서 나온 동전. 쓸 수는 없고 녹여서 장식으로.","drop"),
 M("umb_rib","우산살","☂️",0,350,"뒤집힌 우산에서 빠진 살. 가볍고 튼튼하다.","drop"),
 M("aplus_shard","A+ 조각","💯",3,6000,"A+가 남긴 반짝이는 조각. 노트에 붙이면 필기가 정갈해진다.","drop"),
 M("confetti","종강 꽃가루","🎉",3,5000,"종강과 축제 풍선이 흩뿌린 꽃가루. 손에 쥐면 괜히 신난다.","drop"),
 M("snow_crystal","첫눈 결정","❄️",3,5500,"녹지 않는 첫눈 한 송이.","drop"),
 M("red_bean","붕어빵 팥","🐟",0,300,"붕어빵이 남긴 팥 한 줌.","drop"),
 M("petal","벚꽃잎","🌸",1,700,"4월 자하연의 벚꽃잎. 책갈피로 좋다.","drop"),
 M("yawn","하품 구름","😴",1,700,"식곤증과 졸음 도깨비가 내뱉은 작은 구름. 베개에 넣으면 푹신하다.","drop"),
 M("cell","방전된 건전지","🪫",0,350,"배터리 1%, 이어폰, 알림 더미에서 나온 건전지.","drop"),
 M("tape","택배 테이프","📦",0,350,"택배 산과 분실물 상자에서 뜯어낸 테이프.","drop"),
 M("dsand","마감 모래","⏳",2,2400,"마감 하루 전이 흘린 모래시계 모래. 시간이 천천히 가는 기분.","drop"),
 M("caf_gel","카페인 젤리","🟫",1,800,"카페인 슬라임과 불은 컵라면에서 떨어진 젤리. 먹지 마세요.","drop"),
 M("dust","먼지 뭉치","🐇",0,250,"침대 밑 먼지 토끼의 털. 의외로 보송하다.","drop"),
 M("buglog","버그 로그","🐞",1,900,"새벽 버그와 엑박이 남긴 로그 한 줄. 재현은 안 된다.","drop"),
 M("fairy_dust","요정 가루","✨",2,2600,"관악의 요정이 고맙다며 남긴 반짝이 가루.","drop"),
 M("sun_ember","해돋이 불씨","🌅",3,6500,"자운암 해돋이에서 받은 따뜻한 불씨.","drop"),
 M("eggshell","달걀 껍데기","🥚",0,250,"탈출한 달걀이 벗어 던진 껍데기. 뽁뽁이도 조금.","drop"),
 M("duck_down","선배 오리 솜털","🦆",1,900,"선배 오리가 허락한 솜털. 따뜻하다.","drop"),
 M("mold_spore","곰팡이 포자","🦠",1,700,"장마 곰팡이 대왕의 포자. 밀봉 필수.","drop"),
 M("golem_chip","골렘 돌조각","🪨",1,800,"돌멩이 골렘이 떨어뜨린 매끈한 돌.","drop"),
 // 채집
 M("wildflower","버들골 들꽃","🌼",0,300,"버들골 언덕의 이름 모를 들꽃.","gather"),
 M("pinecone","관악산 솔방울","🌲",0,300,"관악산 소나무 아래 솔방울.","gather"),
 M("spring","약수 한 병","🫗",0,400,"약수터에서 받은 시원한 물.","gather"),
 M("ginkgo","은행잎","🍂",0,300,"노랗게 물든 은행잎. 냄새 나는 열매는 두고 왔다.","gather"),
 M("waterweed","자하연 물풀","🌱",0,350,"자하연 가장자리의 물풀. 오리가 좋아한다.","gather"),
 M("waste_paper","도서관 폐지","📰",0,250,"도서관에서 나온 폐지. 다시 쓰면 공책이 된다.","gather"),
 M("leftover","학식 남은 재료","🥬",0,400,"학식 조리실에서 남은 재료. 버리기 아까운 것만.","gather"),
 // 학과 재료
 M("circuit","회로기판","🟩",1,1100,"공대 실습실 폐부품 상자의 회로기판.","dept"),
 M("weld_rod","용접봉","🔥",1,1000,"공대 공방에서 쓰다 남은 용접봉.","dept"),
 M("reagent","시약병","🧪",1,1100,"자연대 실험실의 빈 시약병. 잘 씻었다.","dept"),
 M("rock","암석 표본","🪨",1,1000,"자연대 지질 실습에서 남은 암석 표본.","dept"),
 M("seed","씨앗 봉투","🌾",0,500,"농생대 실습 농장의 씨앗 봉투.","dept"),
 M("soil","비옥한 흙","🟫",0,450,"농생대 온실의 비옥한 흙.","dept"),
 M("bandage","동물 붕대","🩹",1,900,"수의대에서 쓰는 알록달록한 붕대.","dept"),
 M("extract","약초 추출액","⚗️",1,1200,"약대 실습실에서 만든 약초 추출액.","dept"),
 M("canvas","캔버스 조각","🖼️",0,500,"미대 작업실에서 잘라낸 캔버스.","dept"),
 M("paint","물감 찌꺼기","🎨",0,450,"미대 팔레트에 남은 물감 찌꺼기.","dept"),
 M("string","끊어진 현","🎻",1,900,"음대 연습실에서 끊어진 현.","dept"),
 M("score","악보 한 장","🎼",0,500,"음대 복사실에서 남은 악보.","dept"),
 M("oldpage","고서 조각","📜",1,1200,"인문대 연구실에서 나온 옛 책 조각(복사본).","dept"),
 M("survey","설문지 묶음","📋",0,450,"사회대 앞에서 받은 설문지. 응답률이 낮다.","dept"),
 M("namecard","명함","💼",0,450,"경영대 네트워킹 행사에서 받은 명함.","dept"),
 M("ledger","장부 쪽","📒",1,900,"경영대 회계 실습 장부 한 쪽.","dept"),
 M("case_page","판례집 쪽","⚖️",1,1100,"법대 판례집에서 떨어진 한 쪽.","dept"),
 M("chalk","분필","🖍️",0,350,"사범대 모의 수업 교실의 분필.","dept"),
 M("fabric","천 조각","🧵",0,450,"생활대 의류 실습실의 천 조각.","dept"),
 M("first_aid","보건 키트 조각","🧰",1,1000,"보건대학원 건강 캠페인에서 남은 키트 조각.","dept"),

 // 전설 23, 24집 학과 퀘스트 재료(같은 id, legends.js가 Items.give로 넣는다). dept는 퀘스트 팩의 학과 태그
 M("m_blueprint","마감 전날 설계 도면","📐",2,2500,"공대 퀘스트에서 받은 도면. 치수 하나는 아직도 의심스럽다.","dept"),
 M("m_solder","납땜 자국 기판","🔋",2,2500,"첫 회로가 불을 켰던 날의 기판.","dept"),
 M("m_starlog","새벽 관측 일지","🔭",2,2500,"자연대 퀘스트의 관측 일지. 반은 구름.","dept"),
 M("m_reagent","라벨 붙은 시약병","🧴",2,2400,"라벨 글씨가 실험 노트보다 반듯하다.","dept"),
 M("m_seedling","텃밭 모종","🌱",2,2200,"농생대 텃밭 모종. 하루에 1mm씩 자란다.","dept"),
 M("m_rootveg","실습 농장 무","🥕",2,2200,"모양은 이상하지만 맛있을지도.","dept"),
 M("m_stetho","작은 청진기","🩺",2,2600,"수의대 퀘스트의 청진기.","dept"),
 M("m_charcoal","닳은 목탄","✏️",2,2300,"졸업전 크로키 300장의 흔적.","dept"),
 M("m_reed","다듬은 리드","🎷",2,2400,"열 개를 깎아 살아남은 하나.","dept"),
 M("m_rosin","반쯤 닳은 송진","🟠",2,2300,"연습실 쟁탈전의 전리품.","dept"),
 M("m_classic","밑줄 친 고전 문고본","📕",2,2400,"다섯 명이 돌려 읽은 문고본.","dept"),
 M("m_survey","설문지 300부 묶음","🗳️",2,2300,"응답률 41%. 사회과학에서는 기적.","dept"),
 M("m_pitch","창업 발표 자료","📊",2,2500,"슬라이드 12장, 중요한 건 마지막 한 장.","dept"),
 M("m_casefile","모의재판 사건 기록","🗂️",2,2500,"포스트잇이 기록보다 두껍다.","dept"),
 M("m_lessonplan","교생 수업 지도안","📝",2,2300,"빨간 펜 첨삭이 원본보다 많다.","dept"),
 M("m_fabric","실험용 원단 조각","🧶",2,2300,"세탁 50번을 견딘 천.","dept"),
 M("m_pillcase","캡슐 케이스","💊",2,2300,"캡슐 백 개를 손으로 채워 본 무게.","dept"),
 // 희귀, 보스
 M("meteor","유성 조각","☄️",4,15000,"맑은 밤 캠퍼스 어딘가에 떨어진 작은 유성 조각.","rare"),
 M("white_duck","흰 오리 깃털","🤍",4,14000,"자하연에 아주 가끔 온다는 흰 오리의 깃털.","rare"),
 M("gold_ginkgo","황금 은행잎","🌟",3,6000,"백 장 중 한 장 있다는 반짝이는 은행잎.","rare"),
 M("cloud_thread","자줏빛 구름 실","☁️",3,6000,"자운암 위 구름에서 풀려나온 실.","rare"),
 M("boss_seal","보스의 인장","🏅",3,7000,"보스를 이긴 사람만 받는 인장.","boss"),
 M("deep_crystal","서고 먼지 결정","🔮",2,3000,"고난도 지역 깊은 층의 먼지가 굳은 결정.","boss"),
 M("trophy","전리품 파편","🏆",2,2800,"연쇄 보스의 전리품 파편.","boss")
];
const MAT=Object.fromEntries(MATS.map(m=>[m.id,m]));

/* 학과: 건물 동 번호, 고유 재료, 장비 특성 */
/* 퀘스트 팩의 학과 태그 → 여기 학과 id */
const DEPT_ALIAS={natsci:"sci",arts:"art",life:"home"};
const DEPTS=[
 {id:"eng",n:"공과대학",dong:["301","302","33"],mats:["circuit","weld_rod","wire","chip","m_blueprint","m_solder"],trait:"손재주, 제작 품질"},
 {id:"sci",n:"자연과학대학",dong:["24","25","56"],mats:["reagent","rock","m_starlog","m_reagent"],trait:"지능, 드랍 운"},
 {id:"agri",n:"농업생명과학대학",dong:["200"],mats:["seed","soil","m_seedling","m_rootveg"],trait:"채집"},
 {id:"vet",n:"수의과대학",dong:["85"],mats:["bandage","fur","m_stetho"],trait:"체력, 동물"},
 {id:"pharm",n:"약학대학",dong:["21","20"],mats:["extract","herb","m_pillcase"],trait:"회복"},
 {id:"art",n:"미술대학",dong:["50","51"],mats:["canvas","paint","m_charcoal"],trait:"매력, 꾸미기"},
 {id:"music",n:"음악대학",dong:["54","53"],mats:["string","score","m_reed","m_rosin"],trait:"버스킹 수입"},
 {id:"hum",n:"인문대학",dong:["1","2","7"],mats:["oldpage","paper","m_classic"],trait:"말솜씨"},
 {id:"soc",n:"사회과학대학",dong:["16"],mats:["survey","m_survey"],trait:"매력, 사람"},
 {id:"biz",n:"경영대학",dong:["58"],mats:["namecard","ledger","m_pitch"],trait:"판매가, 구매 할인"},
 {id:"law",n:"법학전문대학원",dong:["15","17"],mats:["case_page","m_casefile"],trait:"지능, 협상"},
 {id:"edu",n:"사범대학",dong:["9","10","11"],mats:["chalk","m_lessonplan"],trait:"공부, 알바"},
 {id:"home",n:"생활과학대학",dong:["222"],mats:["fabric","yarn","m_fabric"],trait:"몸, 옷"},
 {id:"health",n:"보건대학원",dong:["221"],mats:["first_aid"],trait:"체력 회복"}
];

/* 채집 지점: at = {dong} | {area:"버들골"|"자하연"} | {hike:"yaksu"} | {anchor:"gate"|"admin"|"lib"|"su"}, kind(모양), mats [id, 가중치], re(재생성 실제 분) */
const GATHER=[
 {id:"g_budle1",n:"버들골 들꽃 무더기",kind:"flower",at:{area:"버들골",off:[-14,6]},mats:[["wildflower",6],["herb",1],["petal",.6]],re:4},
 {id:"g_budle2",n:"버들골 언덕 풀숲",kind:"flower",at:{area:"버들골",off:[16,-10]},mats:[["wildflower",5],["acorn",2],["seed",.6]],re:4},
 {id:"g_jaha1",n:"자하연 물가",kind:"water",at:{area:"자하연",off:[-10,0]},mats:[["waterweed",6],["yarn",1.5],["white_duck",.03]],re:5},
 {id:"g_jaha2",n:"자하연 벚나무 아래",kind:"tree",at:{area:"자하연",off:[12,8]},mats:[["petal",3],["feather",3],["waterweed",2]],re:5},
 {id:"g_yaksu",n:"약수정 약수터",kind:"water",at:{hike:"yaksu"},mats:[["spring",6],["herb",2]],re:5},
 {id:"g_jaun",n:"자운암 소나무",kind:"tree",at:{hike:"jaun"},mats:[["pinecone",5],["herb",2],["cloud_thread",.08]],re:6},
 {id:"g_entry",n:"관악산 입구 소나무",kind:"tree",at:{hike:"entry"},mats:[["pinecone",5],["acorn",2],["herb",1]],re:5},
 {id:"g_gate",n:"정문 은행나무",kind:"tree",at:{anchor:"gate",off:[18,10]},mats:[["ginkgo",6],["gold_ginkgo",.12]],re:5},
 {id:"g_admin",n:"행정관 앞 은행나무",kind:"tree",at:{anchor:"admin",off:[-16,14]},mats:[["ginkgo",6],["feather",1],["gold_ginkgo",.12]],re:5},
 {id:"g_lib",n:"도서관 폐지함",kind:"crate",at:{dong:"62"},mats:[["waste_paper",6],["paper",3]],re:4},
 {id:"g_su",n:"학관 조리실 뒷문",kind:"crate",at:{dong:"63"},mats:[["leftover",6],["bean",3]],re:4},
 {id:"g_eng1",n:"공대 실습실 폐부품 상자",kind:"crate",at:{dong:"301"},mats:[["circuit",3],["wire",4],["chip",2]],re:5},
 {id:"g_eng2",n:"공대 공방 자재 더미",kind:"crate",at:{dong:"302"},mats:[["weld_rod",3],["bolt",3],["wire",2]],re:5},
 {id:"g_sci",n:"자연대 실험 폐기함",kind:"crate",at:{dong:"24"},mats:[["reagent",4],["rock",3]],re:5},
 {id:"g_agri",n:"농생대 온실 화분대",kind:"flower",at:{dong:"200"},mats:[["seed",4],["soil",4],["herb",1]],re:5},
 {id:"g_vet",n:"수의대 보급함",kind:"crate",at:{dong:"85"},mats:[["bandage",4],["fur",3]],re:5},
 {id:"g_pharm",n:"약대 약초원",kind:"flower",at:{dong:"21"},mats:[["extract",3],["herb",4]],re:5},
 {id:"g_art",n:"미대 작업실 재활용함",kind:"crate",at:{dong:"50"},mats:[["canvas",4],["paint",4]],re:4},
 {id:"g_music",n:"음대 연습실 복도",kind:"crate",at:{dong:"54"},mats:[["string",3],["score",4]],re:5},
 {id:"g_hum",n:"인문대 연구실 앞 상자",kind:"crate",at:{dong:"1"},mats:[["oldpage",3],["paper",4]],re:5},
 {id:"g_soc",n:"사회대 설문 부스",kind:"crate",at:{dong:"16"},mats:[["survey",5],["freeride",2]],re:4},
 {id:"g_biz",n:"경영대 행사 테이블",kind:"crate",at:{dong:"58"},mats:[["namecard",4],["ledger",3]],re:5},
 {id:"g_law",n:"법대 복사실",kind:"crate",at:{dong:"15"},mats:[["case_page",4],["paper",3]],re:5},
 {id:"g_edu",n:"사범대 모의 교실",kind:"crate",at:{dong:"9"},mats:[["chalk",5],["paper",2]],re:4},
 {id:"g_home",n:"생활대 의류 실습실",kind:"crate",at:{dong:"222"},mats:[["fabric",5],["yarn",3]],re:4},
 {id:"g_health",n:"보건대학원 캠페인 부스",kind:"crate",at:{dong:"221"},mats:[["first_aid",4],["bandage",1]],re:5}
];

/* 몬스터별 드랍 (wild.js id → 재료). 없는 상대는 분류(요정, 괴물, 동물, 일상)의 기본 표 */
const WILD_DROP={nine:["alarm_spring"],monday:["alarm_spring"],cancel:["alarm_spring","confetti"],team:["freeride","survey"],hill:["sweat"],jstairs:["sweat","pinecone"],
 retake:["retake_stamp"],kick:["bolt"],work:["bolt","weld_rod"],bus:["bolt","tape"],jumper:["fabric","yarn"],magpie:["feather"],pigeon:["feather"],squirrel:["acorn"],leaves:["ginkgo","acorn"],
 mosq:["wildflower"],reject:["reject_seal"],duck:["duck_down","waterweed"],vend:["coin"],cutlet:["leftover","coin"],gimbap:["leftover"],xbox:["signal","buglog"],sugang:["signal"],wifi:["signal"],
 umb:["umb_rib"],snail:["umb_rib","waterweed"],aplus:["aplus_shard"],jong:["confetti"],balloon:["confetti"],snow:["snow_crystal"],bung:["red_bean"],blossom:["petal"],sleepy:["yawn"],
 printer:["paper","waste_paper"],batt:["cell"],pod:["cell"],noti:["cell","signal"],parcel:["tape"],idcard:["tape","namecard"],due:["dsand"],jsun:["sun_ember"],eggrun:["eggshell"],
 m_dokkaebi:["yawn"],m_bat:["reject_seal","oldpage"],m_slime:["caf_gel","bean"],m_mimic:["tape","coin"],m_octo:["cell","wire"],m_dust:["dust"],m_bug:["buglog","chip"],m_ramen:["caf_gel","leftover"],
 m_golem:["golem_chip","rock"],m_fan:["bolt","wire"],m_return:["waste_paper","paper"],m_mold:["mold_spore"],m_planes:["paper"],f_star:["fairy_dust","meteor"],f_cloud:["fairy_dust","cloud_thread"],f_carp:["fairy_dust","waterweed"]};
const WILD_CAT={fairy:["fairy_dust"],mon:["dust","caf_gel"],animal:["feather","acorn"],daily:["paper","bolt"],legend:["confetti"]};

/* 원천별 드랍 표: n=[최소,최대], p=드랍 확률, pool=[재료, 가중치] (가중치에 등급 운이 곱해진다) */
const SOURCES={
 wild:{n:"몬스터 기세 꺾기",p:.7,cnt:[1,1]},
 boss:{n:"보스 승리",p:1,cnt:[2,3],pool:[["boss_seal",2],["trophy",2],["aplus_shard",.6],["confetti",.6],["meteor",.12]]},
 floor:{n:"고난도 지역, 던전 층",p:.45,cnt:[1,1],pool:[["deep_crystal",2],["chip",3],["circuit",2],["oldpage",2],["waste_paper",3],["dsand",.8]]},
 deepboss:{n:"고난도 지역, 연쇄 보스 완주",p:1,cnt:[2,3],pool:[["deep_crystal",3],["trophy",3],["boss_seal",1.5],["meteor",.2],["white_duck",.12]]},
 event:{n:"사건 참여",p:.4,cnt:[1,1],pool:[["paper",3],["bean",3],["feather",2],["ginkgo",2],["coin",2],["confetti",.3],["meteor",.05],["white_duck",.05]]},
 gig:{n:"알바 완료",p:.6,cnt:[1,2]}
};
const GIG_DROP={serve:["leftover","bean"],shelf:["waste_paper","paper","oldpage"],tutor:["chalk","paper"],lab:["reagent","circuit","chip"],busk:["string","score"],deliv:["tape","bolt"],staff:["confetti","namecard"]};

/* 제작대: 건물 동 번호(기숙사 부엌은 G.DORMS도) */
const STATIONS={
 eng:{n:"공대 공방",e:"🔧",dong:["301","302"],d:"실습실 301, 302동 옆 공방. 장비와 탈것 부품"},
 art:{n:"미대 작업실",e:"🎨",dong:["50","51"],d:"꾸미기 소품, 도장, 장신구"},
 club:{n:"동아리방 작업대",e:"🎸",dong:["63"],d:"학생회관 동아리방. 퀘스트 물건과 잡화"},
 dorm:{n:"기숙사 부엌",e:"🍳",dong:["919","900"],dorms:true,d:"먹을 것과 마실 것"},
 coop:{n:"생협 공방",e:"🧵",dong:["920"],d:"관악사후생관 생협 공방. 옷, 가방, 신발"}
};

/* 레시피 [id, 이름, 제작대, 분류, 재료, 결과, 해금, 단계]
   분류 use 소모품, gear 장비, ride 탈것 부품, quest 퀘스트 물건, deco 꾸미기 */
const R=(id,n,st,cat,need,out,un,tier)=>({id,n,st,cat,need,out,un:un||"auto",tier:tier||1});
const RECIPES=[
 // 소모품: 기숙사 부엌
 R("herbtea","버들골 허브차","dorm","use",{wildflower:2,herb:1,spring:1},{slot:"use",st:30,mp:15,cond:1,d:"들꽃과 약초를 우린 차. 체력 +30, 컨디션 한 단계"}),
 R("bento","학식 도시락","dorm","use",{leftover:3,bean:1},{slot:"use",st:55,hp:20,d:"남은 재료로 꾹꾹 눌러 담은 도시락. 체력 +55"}),
 R("pine_tea","솔잎 약수차","dorm","use",{pinecone:2,spring:1},{slot:"use",st:25,mp:10,d:"관악산 향. 체력 +25"}),
 R("acorn_jelly","도토리묵","dorm","use",{acorn:3,spring:1},{slot:"use",st:40,d:"청설모에게는 비밀. 체력 +40"}),
 R("bung_toast","붕어빵 토스트","dorm","use",{red_bean:2,leftover:1},{slot:"use",st:35,cond:1,d:"팥이 흘러넘친다. 체력 +35, 컨디션 한 단계"}),
 R("medicine","관악 쌍화탕","dorm","use",{extract:1,herb:2,spring:1},{slot:"use",st:60,hp:40,mental:6,d:"약대 추출액을 넣은 진한 탕. 체력 +60, 멘탈 +6(대학원생)"},"auto",2),
 R("snow_shaved","첫눈 빙수","dorm","use",{snow_crystal:1,red_bean:2,spring:1},{slot:"use",st:90,hp:60,mp:40,cond:2,d:"녹지 않는 첫눈으로 만든 빙수. 체력 +90, 컨디션 두 단계"},"auto",3),
 // 소모품: 공대 공방, 동아리방
 R("energybar","공대 에너지바","eng","use",{bean:2,acorn:1,caf_gel:1},{slot:"use",st:45,skill:{hand:4},d:"301동 밤샘 대신 한 입. 체력 +45, 손재주 솜씨 조금"}),
 R("focus_drop","집중 물약","club","use",{caf_gel:1,spring:1,reagent:1},{slot:"use",st:20,mp:35,skill:{study:8},d:"시약병에 담은 수상한 음료(무해함). 체력 +20, 공부 솜씨"}),
 R("first_kit","응급 키트","club","use",{first_aid:1,bandage:1,herb:1},{slot:"use",st:50,hp:50,d:"보건대학원 키트와 수의대 붕대. 체력 +50"},"auto",2),
 R("cheer_card","응원 카드","club","use",{paper:2,paint:1},{slot:"use",rep:1,skill:{talk:6},d:"옆자리 사람에게 건네는 손그림 카드. 인맥 +1, 말솜씨"}),
 // 장비: 공대 공방
 R("eng_helmet","공학도의 안전모","eng","gear",{weld_rod:2,circuit:1,fabric:2},{slot:"head",fx:{INT:1,STA:1},pk:{craft:.04},d:"공대 재료에 생활대 천으로 안감을 댔다. 지능 +1, 체력 +1, 제작 품질"}),
 R("led_band","LED 머리띠","eng","gear",{circuit:1,cell:2,wire:2},{slot:"head",fx:{LUK:1,CHA:1},d:"밤길에 반짝. 운 +1, 매력 +1"}),
 R("tool_belt","만능 공구 벨트","eng","gear",{bolt:3,weld_rod:1,ledger:1},{slot:"acc",fx:{INT:2},pk:{craft:.06},d:"경영대 장부로 재고를 관리하는 공구 벨트. 지능 +2, 제작 품질"},"auto",2),
 R("signal_amp","신호 증폭기","eng","gear",{signal:3,circuit:1,chip:1},{slot:"acc",fx:{INT:1,LUK:2},pk:{luck:.08},d:"끊긴 신호 조각을 이어 붙였다. 지능 +1, 운 +2, 드랍 운"},"auto",2),
 R("alarm_watch","태엽 손목시계","eng","gear",{alarm_spring:2,coin:2,wire:1},{slot:"acc",fx:{INT:1,STA:1},pk:{study:.05},d:"9시 수업 태엽으로 맞춘 시계. 지능 +1, 체력 +1, 공부 솜씨"}),
 R("climb_boots","공대 언덕 등산화","eng","gear",{sweat:3,bolt:2,fabric:2},{slot:"feet",fx:{STA:3},d:"301동 오르막을 이긴 땀으로 만들었다. 체력 +3"},"auto",2),
 R("master_goggle","장인의 보안경","eng","gear",{aplus_shard:1,reagent:2,circuit:2,weld_rod:2},{slot:"head",fx:{INT:3,LUK:1},pk:{craft:.1},d:"공대와 자연대의 기술을 합쳤다. 지능 +3, 운 +1, 제작 품질 크게"},{tree:6},3),
 // 장비: 생협 공방(옷, 가방, 신발)
 R("field_pack","현장 탐사 배낭","coop","gear",{rock:2,seed:2,soil:1,fabric:2},{slot:"body",fx:{STA:2,LUK:1},pk:{gather:.15},d:"자연대와 농생대가 같이 쓰는 배낭. 체력 +2, 운 +1, 채집 한 개 더"}),
 R("eco_bag","관악 에코백","coop","gear",{fabric:2,canvas:1,yarn:1},{slot:"body",fx:{CHA:1,STA:1},pk:{gather:.06},d:"캔버스 천 에코백. 체력 +1, 매력 +1, 채집 조금"}),
 R("down_vest","오리 솜털 조끼","coop","gear",{duck_down:3,fabric:2,yarn:2},{slot:"body",fx:{STA:2,CHA:1},d:"선배 오리에게 허락받았다. 체력 +2, 매력 +1"},"auto",2),
 R("vet_jacket","수의대 실습복","coop","gear",{bandage:2,fur:2,fabric:2},{slot:"body",fx:{STA:2,CHA:1},d:"동물에게 인기 많은 실습복. 체력 +2, 매력 +1"}),
 R("walk_shoes","캠퍼스 순례 운동화","coop","gear",{umb_rib:2,fabric:2,tape:1},{slot:"feet",fx:{STA:1,LUK:1},d:"우산살로 밑창을 보강했다. 체력 +1, 운 +1"}),
 R("biz_suit","면접 정장","coop","gear",{namecard:3,ledger:1,fabric:3},{slot:"body",fx:{CHA:3},pk:{sell:.08,buy:.04},d:"경영대 명함과 생활대 천. 매력 +3, 판매가, 구매 할인"},"auto",2),
 R("snow_coat","첫눈 코트","coop","gear",{snow_crystal:1,duck_down:2,fabric:3},{slot:"body",fx:{STA:3,CHA:2},d:"첫눈 결정을 단추로 달았다. 체력 +3, 매력 +2"},"auto",3),
 R("meteor_shoes","유성 운동화","coop","gear",{meteor:1,sweat:2,fabric:2,bolt:2},{slot:"feet",fx:{STA:3,LUK:3},pk:{luck:.1},d:"발밑에서 별빛이 튄다. 체력 +3, 운 +3, 드랍 운"},{tree:8},3),
 // 장비: 미대 작업실, 동아리방(장신구, 학과 특성)
 R("art_beret","미대 베레모","art","gear",{canvas:1,paint:2,fabric:1},{slot:"head",fx:{CHA:2},d:"물감 자국이 멋이다. 매력 +2"}),
 R("petal_pin","벚꽃 브로치","art","gear",{petal:3,coin:1},{slot:"acc",fx:{CHA:1,LUK:1},d:"4월 자하연을 달고 다닌다. 매력 +1, 운 +1"}),
 R("feather_charm","깃털 부적","art","gear",{feather:3,yarn:1,fairy_dust:1},{slot:"acc",fx:{LUK:2},pk:{luck:.05},d:"요정 가루를 묻힌 깃털. 운 +2, 드랍 운"},"auto",2),
 R("music_pick","버스킹 피크 목걸이","club","gear",{string:2,score:1,coin:1},{slot:"acc",fx:{CHA:2},pk:{busk:.25},d:"음대 현으로 엮은 목걸이. 매력 +2, 버스킹 수입 +25%"}),
 R("quill","인문대 깃펜","club","gear",{oldpage:2,feather:2,paint:1},{slot:"acc",fx:{CHA:1,INT:1},pk:{talk:.1},d:"고서 조각에 끼워 두던 깃펜. 지능 +1, 매력 +1, 말솜씨 솜씨"}),
 R("law_tab","판례 인덱스 수첩","club","gear",{case_page:2,paper:2,survey:1},{slot:"acc",fx:{INT:2},pk:{buy:.05},d:"법대 판례와 사회대 설문으로 만든 수첩. 지능 +2, 흥정(구매 할인)"}),
 R("chalk_badge","분필 교생 배지","club","gear",{chalk:3,namecard:1},{slot:"acc",fx:{INT:1,CHA:1},pk:{gig:.05},d:"사범대 모의 수업의 배지. 지능 +1, 매력 +1, 알바 수입"}),
 R("seal_ring","보스 인장 반지","art","gear",{boss_seal:1,coin:3,trophy:1},{slot:"acc",fx:{STA:2,INT:2,CHA:2},d:"이긴 보스들의 이름을 새겼다. 체력, 지능, 매력 +2"},"learn",3),
 R("white_wing","흰 오리 날개 장식","art","gear",{white_duck:1,petal:2,fairy_dust:2},{slot:"acc",fx:{CHA:3,LUK:3},pk:{luck:.12},d:"자하연의 전설을 등에. 매력 +3, 운 +3, 드랍 운 크게"},"learn",3),

 // 학과 퀘스트 재료로 만드는 상위 장비(전설 23, 24집에서 받은 재료 + 다른 학과 재료)
 R("q_eng_visor","설계자의 고글","eng","gear",{m_blueprint:1,m_solder:1,reagent:1,fabric:1},{slot:"head",fx:{INT:2,LUK:1},pk:{craft:.08},d:"도면과 기판에 자연대 시약병 렌즈를 끼웠다. 지능 +2, 운 +1, 제작 품질"},"auto",2),
 R("q_star_cloak","관측자의 망토","coop","gear",{m_starlog:1,m_fabric:1,duck_down:1},{slot:"body",fx:{STA:1,LUK:2},pk:{luck:.08},d:"자연대 관측 일지와 생활대 원단. 체력 +1, 운 +2, 드랍 운"},"auto",2),
 R("q_farm_boots","텃밭 장화","coop","gear",{m_seedling:1,m_rootveg:1,soil:2,umb_rib:1},{slot:"feet",fx:{STA:2},pk:{gather:.2},d:"농생대 텃밭 장화. 체력 +2, 채집 한 개 더"},"auto",2),
 R("q_vet_charm","청진기 펜던트","art","gear",{m_stetho:1,bandage:1,m_pillcase:1},{slot:"acc",fx:{CHA:2,STA:1},d:"수의대 청진기에 약대 캡슐 케이스를 달았다. 매력 +2, 체력 +1"},"auto",2),
 R("q_busk_set","버스킹 리드 세트","club","gear",{m_reed:1,m_rosin:1,string:1,m_charcoal:1},{slot:"acc",fx:{CHA:2,LUK:1},pk:{busk:.4},d:"음대 리드와 송진, 미대 목탄으로 그린 악보집. 매력 +2, 운 +1, 버스킹 수입 +40%"},"auto",2),
 R("q_scholar_pen","고전 학자의 만년필","club","gear",{m_classic:1,m_casefile:1,oldpage:1},{slot:"acc",fx:{INT:2,CHA:1},pk:{talk:.12},d:"인문대 고전과 법대 사건 기록을 옮겨 적던 펜. 지능 +2, 매력 +1, 말솜씨 솜씨"},"auto",2),
 R("q_pitch_bag","창업가의 서류 가방","coop","gear",{m_pitch:1,m_survey:1,fabric:2},{slot:"body",fx:{CHA:2,INT:1},pk:{sell:.1},d:"경영대 발표 자료와 사회대 설문을 넣고 다니는 가방. 매력 +2, 지능 +1, 판매가"},"auto",2),
 R("q_teacher_badge","교단의 배지","club","gear",{m_lessonplan:1,chalk:2,m_classic:1},{slot:"acc",fx:{INT:1,CHA:2},pk:{gig:.08,study:.05},d:"사범대 지도안과 인문대 고전. 지능 +1, 매력 +2, 알바 수입, 공부 솜씨"},"auto",2),
 // 탈것 부품, 도장
 R("ride_bell","캠퍼스 자전거 종","eng","ride",{coin:2,bolt:2},{slot:"deco",ride:"bell",d:"탈것에 다는 종. 띵띵 소리가 귀엽다(탈것 꾸미기)"}),
 R("ride_light","LED 전조등","eng","ride",{circuit:1,cell:2,wire:1},{slot:"deco",ride:"light",d:"밤길 탈것 전조등(탈것 꾸미기)"}),
 R("ride_paint_jaha","자하연 물빛 도장","art","ride",{paint:3,waterweed:2},{slot:"deco",ride:"paint_jaha",d:"탈것 도장, 자하연 물빛 청록"}),
 R("ride_paint_ginkgo","은행잎 도장","art","ride",{paint:3,ginkgo:3},{slot:"deco",ride:"paint_ginkgo",d:"탈것 도장, 가을 은행잎 노랑"}),
 R("ride_seat","오리 솜털 안장","coop","ride",{duck_down:2,fabric:2},{slot:"deco",ride:"seat",d:"푹신한 탈것 안장(탈것 꾸미기)"},"auto",2),
 R("ride_paint_meteor","유성 도장","art","ride",{meteor:1,paint:3,fairy_dust:1},{slot:"deco",ride:"paint_meteor",d:"밤하늘처럼 반짝이는 탈것 도장"},"learn",3),
 // 퀘스트 물건
 R("lost_poster","분실물 안내 전단","club","quest",{paper:2,tape:1},{slot:"quest",d:"주인 찾는 학생증과 이어폰 주인에게 건네면 반가워한다(사건, 부탁에 쓰는 물건)"}),
 R("bird_feeder","까치 모이통","club","quest",{acorn:2,umb_rib:2,tape:1},{slot:"quest",d:"버들골 나무에 거는 모이통. 동물 부탁에 쓰인다"}),
 R("survey_report","설문 보고서","club","quest",{survey:3,ledger:1},{slot:"quest",d:"사회대 조별과제를 살리는 보고서. 조별과제 몬스터가 순해진다는 소문"}),
 R("fairy_lantern","요정 등불","art","quest",{fairy_dust:2,cell:1,paint:1},{slot:"quest",d:"요정 도감의 이야기를 비추는 등불"},"auto",2),
 // 꾸미기 소품
 R("ginkgo_mark","은행잎 책갈피","art","deco",{ginkgo:2,paper:1},{slot:"deco",d:"기숙사 방 책상 장식"}),
 R("flower_pot","들꽃 화분","coop","deco",{wildflower:3,soil:2},{slot:"deco",d:"버들골 들꽃 화분. 방 꾸미기 소품"}),
 R("rock_lamp","암석 무드등","eng","deco",{rock:2,cell:1,wire:1},{slot:"deco",d:"암석 표본 속에 작은 불빛"}),
 R("pine_wreath","솔방울 리스","art","deco",{pinecone:4,yarn:1},{slot:"deco",d:"관악산 솔방울 리스. 문에 걸면 산 냄새"}),
 R("duck_doll","선배 오리 인형","coop","deco",{duck_down:2,fabric:2,yarn:1},{slot:"deco",d:"선배 오리를 닮은 인형"}),
 R("star_mobile","유성 모빌","art","deco",{meteor:1,feather:3,wire:2},{slot:"deco",d:"방 천장에 매다는 유성 모빌"},"learn",3),
 R("gold_frame","황금 은행잎 액자","art","deco",{gold_ginkgo:1,canvas:2,paint:1},{slot:"deco",d:"백 장 중 한 장을 액자에"},"auto",2)
];

/* 상점. at: {dong} | {point:"gate"}. sell: 아이템 id 또는 "m:재료", "r:레시피"(레시피 쪽지). buy: 사들이는 분류(mat, craft, all) */
const SHOPS=[
 {id:"coop",n:"학생회관 생협 매점",e:"🛒",at:{dong:"63"},buy:"all",sell:["americano","kimbap","choco","energy","seat","hoodie","sneakers","boots","glasses","m:bean","m:paper"]},
 {id:"stationery",n:"학관 문구점",e:"✏️",at:{dong:"63"},buy:"mat",sell:["m:paper","m:tape","m:chalk","m:canvas","m:paint","m:yarn","r:cheer_card","r:lost_poster","r:ginkgo_mark"]},
 {id:"bookshop",n:"관악 서점",e:"📚",at:{dong:"75-1"},buy:"mat",sell:["glasses","oldbook","m:oldpage","m:case_page","r:quill","r:law_tab","r:survey_report"]},
 {id:"souvenir",n:"관악 기념품 샵",e:"🎁",at:{dong:"70"},buy:"craft",sell:["sha_key","postcard","starmap","pottery","r:seal_ring","r:white_wing","r:star_mobile"]},
 {id:"eng_store",n:"공대 매점",e:"🔧",at:{dong:"301"},buy:"mat",sell:["energy","m:wire","m:bolt","m:circuit","m:weld_rod","m:cell","r:ride_light","r:tool_belt"]},
 {id:"sci_vend",n:"자연대 자판기",e:"🧪",at:{dong:"24"},buy:"mat",sell:["americano","m:reagent","m:rock","r:focus_drop"]},
 {id:"agri_store",n:"농생대 매점",e:"🌾",at:{dong:"200"},buy:"mat",sell:["kimbap","m:seed","m:soil","m:herb","r:flower_pot"]},
 {id:"art_supply",n:"미대 화방",e:"🎨",at:{dong:"50"},buy:"mat",sell:["m:canvas","m:paint","m:fabric","r:art_beret","r:ride_paint_jaha","r:ride_paint_meteor"]},
 {id:"music_repair",n:"음대 악기 수리점",e:"🎻",at:{dong:"54"},buy:"mat",sell:["m:string","m:score","r:music_pick"]},
 {id:"biz_cafe",n:"경영대 라운지 매점",e:"💼",at:{dong:"58"},buy:"all",sell:["americano","m:namecard","m:ledger","r:biz_suit"]},
 {id:"vet_store",n:"수의대 보급실",e:"🩹",at:{dong:"85"},buy:"mat",sell:["m:bandage","m:fur","r:vet_jacket"]},
 {id:"pharm_store",n:"약대 약초 가게",e:"⚗️",at:{dong:"21"},buy:"mat",sell:["m:extract","m:herb","r:medicine"]},
 {id:"home_store",n:"생활대 원단 가게",e:"🧵",at:{dong:"222"},buy:"mat",sell:["m:fabric","m:yarn","r:down_vest","r:duck_doll"]},
 {id:"dorm_store",n:"관악사 매점",e:"🏠",at:{dong:"920"},buy:"all",sell:["kimbap","choco","m:spring","m:leftover","m:bean","r:bento","r:acorn_jelly"]},
 {id:"gate_stall",n:"정문 밖 노점",e:"🏮",at:{point:"gate",off:[-26,-14]},buy:"all",rotate:true,sell:["choco","kimbap","m:red_bean","m:ginkgo","m:feather","m:coin","m:fairy_dust","m:golem_chip","r:bung_toast","r:petal_pin"]}
];

const D={RAR,MATS,MAT,DEPTS,DEPT_ALIAS,GATHER,WILD_DROP,WILD_CAT,SOURCES,GIG_DROP,STATIONS,RECIPES,SHOPS};
root.ItemsData=D;
if(typeof module!=="undefined"&&module.exports)module.exports=D;
})(typeof window!=="undefined"?window:globalThis);
