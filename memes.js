/* 관악 밈 대잔치 (memes.js): 최신(2024~2026) 한국 인터넷·방송·드라마 유행어와 검증된 고전 밈, 서울대 캠퍼스 아재개그를 게임 곳곳에 뿌린다.
   다른 모듈 파일은 고치지 않고 공개 API로만 넣는다.
   · NPC 잡담: window.RPG 고리(chatter)를 한 겹 감싸, 지금 있는 장소(자하연·중도·학관·셔틀·공대 언덕·버들골·정문 '샤')에 맞는 밈 한 줄을 가끔 말한다.
   · NPC 대화: npc-mind 대화 카드에 "🤣 요즘 유행어 뭐예요?" 버튼(RPG.talk 고리) → 밈 한 줄 + 해설.
   · 로딩 화면: window.LoadingLines.GAGS/TIPS에 문구 추가.
   · 관악당 베스트: window.MIND_BOARD에 글·댓글 추가.
   · 사건·이스터에그·전설 1개: Legends.add(팩 "memes")로 넣는다(번호 팩이 아니라 legends/index.json 번호와 겹치지 않는다). 사건은 RPG._.EVENTS에 lg_mm_* 로 합류.
   · 아재 교수(가상 인물, 실명 아님): 시간대별로 정문 셔틀 정류장(8~11시) → 학생회관 앞(11~14시) → 자하연(14~17시) → 중앙도서관 앞(17~21시)에 서 있다.
     E로 말 걸기. 하루 한 번 아재개그 퀴즈: 맞히면 '바둠츠' 효과음 + 경험치·관악페이, 틀리면 귀뚜라미·찬바람 효과음과 화면 서리('썰렁~').
   · 밈 사전: 들은 밈이 모인다(아재 교수 카드·NPC 밈 카드에서 열기). 밈을 모르는 사람도 웃을 수 있게 모든 밈에 한 줄 해설.
   빈도: 같은 밈은 잡담에서 게임 하루 한 번, 같은 대사 줄도 하루 한 번, 잡담 밈은 실제 40초에 많아야 한 번. 사건은 Legends 하루 굴림(chance)으로 하루에 몇 개만.
   규칙: 노래 가사·대본은 옮기지 않고 짧은 유행어·패턴만. 실존 인물 실명·얼굴 금지, 특정인 조롱·혐오·차별·성적·정치적 밈 금지, 사건·사고·비극에서 나온 밈 금지.
   영어판(?lang=en)에서는 말장난이 번역되지 않으므로 잡담·로딩 문구·관악당 글은 넣지 않는다(사건·이스터에그·아재 교수는 한국어 그대로).
   진행 저장: localStorage "gwanak-memes-v1" (gwanak* 라서 멀티플레이 서버 저장에 같이 실린다).
   외부 API: window.Memes = {S, M, LINES, JOKES, prof, dict(), quiz(), placeNow(), say(npc), reset()}
   출처(밈 검증, 2026-11-29 조사):
   - 2024 밈 결산(뉴시스): https://www.newsis.com/view/NISX20241205_0002985899  (꽁꽁 얼어붙은 한강 고양이, 럭키비키, 흑백요리사 '이븐하게'·'나야 들기름', ~핑, 삐끼삐끼)
   - 2024 Z세대 유행어 추구미·도달가능미(다음): https://v.daum.net/v/PRy0ZcbYWv
   - 2025 밈 총정리(고구마팜): https://gogumafarm.kr/2025년엔-아주-많은-밈이-잇엇슨-올해를-뒤흔든-밈-총/  (칠 가이, 퉁퉁퉁 사후르, 괜찮아 딩딩딩, 허거덩거덩스, 알고리즘에 나타나기로 마음먹음, 매끈매끈하다)
   - 월별 2025 밈(프롬피): https://academy.prompie.com/communities/posts/%EC%9B%94%EB%B3%84-%EB%B0%88%EC%9C%BC%EB%A1%9C-2025%EB%85%84-%EC%99%84%EB%B2%BD%EC%A0%95%EB%A6%AC-9qxD9CCf/  (폭싹 속았수다, 지브리풍 그림, 케데헌, 오징어 게임, 67, 도파민)
   - 폭싹 속았수다 = 제주어 '수고 많으셨습니다'(서울신문 2025.3): https://m.seoul.co.kr/news/2025/03/11/20250311500064
   - 테토·에겐(다음 2025.3): https://v.daum.net/v/20250324104352907
   - 두쫀쿠 열풍(뉴시스 2026.2): https://www.newsis.com/view/NISX20260213_0003515572
   - 난리자베스 2026 유행어(위픽): https://letter.wepick.kr/post/24063
   - 67(식스세븐), 2026 트렌드어워드 신조어(트렌드어워드): https://maily.so/trendaword/posts/1gz2w6q4z3q
   - 맥싱·언크(=아재) 2026 올해의 단어(하퍼스 바자): https://www.harpersbazaar.co.kr/article/1913205
   - 선재 업고 튀어(경향 2024.5): https://www.khan.co.kr/article/202405161600011
   - 흑백요리사2 열풍(머니투데이 2025.12): https://www.mt.co.kr/entertainment/2025/12/18/2025121810097221935
   - '자하연엔 슬픈 전설이 있어 / 난 전설 따윈 믿지 않아': 2009년 드라마 '아이리스' 서울대 촬영 장면 대사로 회자(사용자 제공 고전, 배우 이름은 쓰지 않음)
   - 그 밖의 고전(중꺾마 2022, 어이가 없네, 묻고 더블로 가, 니가 가라 하와이, 궁금하면 500원, 가즈아, 레게노, 대충 살자, 뭣이 중헌디, 너 T야? 등)은 여러 해 널리 쓰인 것만 골랐다.
   아재개그는 이 파일에서 새로 지었다(캠퍼스·학식·셔틀·시험 말장난). */
(function(){
"use strict";
const KEY="gwanak-memes-v1";
const EN=!!(window.I18N&&I18N.lang==="en");
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const hashS=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const S0=()=>({v:1,heard:{},day:-1,usedL:{},usedM:{},quiz:{},qok:0,qn:0,streak:0,jokeN:0,jokeDay:-1,seenJ:{},talkN:0});
let S=S0();
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
let G=null,X=null;
const DAY=()=>{try{return G.dayIdx();}catch(e){return 0;}};
function dayCheck(){const d=DAY();if(S.day!==d){S.day=d;S.usedL={};S.usedM={};save();}}

/* ───────── 밈 사전: id → 이름·연도·해설 (밈을 모르는 사람용 한 줄) ───────── */
const M={
 iris:{n:"~엔 슬픈 전설이 있어",y:"2009 고전",w:"드라마 '아이리스'의 서울대 캠퍼스 장면 대사로 회자. '자하연엔 슬픈 전설이 있어.' '난 전설 따윈 믿지 않아.' 아무 장소에 붙여 쓴다."},
 kkong:{n:"꽁꽁 얼어붙은 한강 위로 고양이가 걸어다닙니다",y:"2024",w:"한파 뉴스 멘트가 노래·챌린지(꽁냥이 챌린지)가 됐다. 뭐든 얼어붙으면 고양이가 걸어간다."},
 even:{n:"이븐하게 익지 않았어요",y:"2024",w:"요리 서바이벌 '흑백요리사'의 심사평. 무엇이든 진지하게 평가할 때 '이븐하게', '익힘 정도'를 붙인다."},
 deul:{n:"나야, ○○",y:"2024",w:"'흑백요리사'에서 '나야, 들기름'처럼 짧게 자기를 소개하던 말투. 아무 물건이 자기소개를 한다."},
 heukbaek:{n:"흑수저·백수저",y:"2024~2025",w:"'흑백요리사'에서 무명 요리사(흑수저)와 유명 요리사(백수저)를 나눈 말. 2025년 시즌2로 다시 유행."},
 lucky:{n:"완전 럭키비키잖아",y:"2024",w:"안 좋은 일도 '오히려 행운'으로 뒤집어 생각하는 초긍정 말투."},
 ping:{n:"○○핑",y:"2024",w:"애니메이션 '티니핑' 열풍에서 나온 놀이. 파산핑·거지핑·우울핑처럼 아무 말에 '핑'을 붙인다."},
 chugu:{n:"추구미·도달가능미",y:"2024",w:"내가 추구하는 이미지(추구미)와 현실에서 닿을 수 있는 이미지(도달가능미)."},
 chill:{n:"칠 가이",y:"2024~2025",w:"무슨 일이 있어도 태평한 표정의 강아지 캐릭터. 답답한 현실을 무심하게 넘기는 태도."},
 tung:{n:"퉁퉁퉁 사후르(이탈리안 브레인롯)",y:"2025",w:"AI로 만든 엉뚱한 캐릭터와 이상한 이름들. 야구방망이 든 나무 괴물 '퉁퉁퉁 사후르'가 대표."},
 ding:{n:"괜찮아 딩딩딩",y:"2025",w:"힘든 일이 있어도 '괜찮아'로 넘기는 밈. 해외 방송 멘트가 노래·챌린지로 번졌다."},
 heo:{n:"허거덩거덩스",y:"2025",w:"황당하거나 놀랄 때 쓰는 과장된 감탄사."},
 algo:{n:"알고리즘에 나타나기로 마음먹음",y:"2025",w:"알고리즘에 뜨고 싶은 간절함을 춤으로 표현한 숏폼 밈."},
 maek:{n:"매끈매끈하다 매끈매끈한",y:"2025",w:"한국어 단어를 외우려고 만든 즉흥 암기송. 머리에서 안 나가서 '수능 금지곡' 별명이 붙었다."},
 teto:{n:"테토·에겐",y:"2025",w:"성격 유형 놀이. 직진형은 테스토스테론의 '테토', 섬세형은 에스트로겐의 '에겐'. MBTI 다음 유행."},
 poksak:{n:"폭싹 속았수다",y:"2025",w:"제주어로 '수고 많으셨습니다'. 같은 제목 드라마가 히트하며 인사말처럼 쓰였다."},
 ghibli:{n:"지브리풍 프사",y:"2025",w:"AI로 사진을 지브리 애니메이션풍 그림으로 바꾸는 게 크게 유행했다."},
 kdh:{n:"케데헌",y:"2025",w:"애니메이션 영화 '케이팝 데몬 헌터스'의 줄임말. 2025년 여름을 휩쓸었다."},
 squid:{n:"깐부·무궁화 꽃이 피었습니다",y:"2021~2025",w:"드라마 '오징어 게임'에서 퍼진 말. 깐부는 '무엇이든 나누는 단짝'."},
 dopa:{n:"도파민",y:"2024~2025",w:"짧고 센 자극(쇼츠 등)에 빠지는 걸 '도파민 중독', 끊는 걸 '도파민 디톡스'라고 한다."},
 dujjon:{n:"두쫀쿠",y:"2025~2026",w:"'두바이 쫀득 쿠키'의 줄임말. 품절 대란·오픈런이 벌어져 '제2의 탕후루'로 불렸다."},
 nanri:{n:"난리자베스",y:"2026",w:"'난리'에 '엘리자베스'를 붙여 호들갑을 우아하게 떠는 2026년 유행어. 배고파자베스·집가자베스처럼 응용."},
 six7:{n:"67(식스세븐)",y:"2025~2026",w:"두 손을 저울처럼 위아래로 흔드는 동작 밈. 뜻이 없는 게 포인트."},
 maxx:{n:"○○맥싱",y:"2026",w:"무엇이든 끝까지 최대로 밀어붙인다는 말(maximize). 수면맥싱·공부맥싱처럼 붙인다. 2026 올해의 단어."},
 unc:{n:"언크(Unc)",y:"2026",w:"삼촌(uncle)의 줄임말로 유행에 뒤처진 사람을 놀리는 말. 우리말의 '아재'와 비슷하다."},
 seonup:{n:"○○ 업고 튀어",y:"2024",w:"드라마 '선재 업고 튀어' 제목에서 나온 패턴. 급하면 아무거나 업고 뛴다."},
 jkm:{n:"중꺾마",y:"2022 고전",w:"'중요한 건 꺾이지 않는 마음'의 줄임말. 포기하지 않는 마음의 대명사."},
 tya:{n:"너 T야?",y:"2023 고전",w:"위로 대신 사실만 말하는 사람에게 'MBTI가 T(사고형)냐'고 묻는 말."},
 pom:{n:"폼 미쳤다",y:"2023 고전",w:"실력·상태(폼)가 최고일 때 쓰는 감탄."},
 gaboja:{n:"가보자고",y:"고전",w:"망설이지 말고 해 보자는 기합."},
 king:{n:"킹받네",y:"고전",w:"'열받네'에 킹(king)을 붙여 아주 약 오를 때."},
 algal:{n:"알잘딱깔센",y:"2021 고전",w:"'알아서 잘 딱 깔끔하고 센스 있게'의 줄임말."},
 legeno:{n:"레게노",y:"2020 고전",w:"'레전드'를 잘못 쓴 글씨에서 시작된 말. 전설적인 순간에 쓴다."},
 gajua:{n:"가즈아!",y:"2017 고전",w:"'가자!'를 길게 외치는 응원. 원하는 결과를 향해 달릴 때."},
 muyaho:{n:"무야호~",y:"2021 고전",w:"예능 방송에서 '야호'를 신나게 외친 장면이 다시 뜬 밈. 기쁠 때 외친다."},
 double:{n:"묻고 더블로 가!",y:"고전",w:"영화 '타짜'의 대사. 판을 두 배로 키울 때."},
 eoi:{n:"어이가 없네",y:"고전",w:"영화 '베테랑' 대사로 유명. '어이'는 원래 맷돌 손잡이라는 말장난도 함께 퍼졌다."},
 hawaii:{n:"니가 가라, 하와이",y:"고전",w:"영화 '친구' 대사. 가기 싫은 곳을 서로 미룰 때 '니가 가라 ○○'."},
 gungeum:{n:"궁금하면 500원",y:"고전",w:"개그 프로그램 유행어. 궁금해하면 돈을 내라는 농담."},
 daechung:{n:"대충 살자, ○○처럼",y:"고전",w:"대충 사는 것처럼 보이는 사진에 붙이는 밈 시리즈."},
 mwot:{n:"뭣이 중헌디",y:"고전",w:"영화 '곡성' 대사. 정말 중요한 게 뭔지 되묻는 말."},
 teacher:{n:"선생님… ○○가 하고 싶어요",y:"고전",w:"만화 '슬램덩크'의 명장면 대사 패턴."},
 amu:{n:"아무것도 안 하고 싶다",y:"고전",w:"'이미 아무것도 안 하고 있지만 더 격렬하게 아무것도 안 하고 싶다'는 광고 문구에서 나온 밈."},
 meoseon:{n:"머선129",y:"2020 고전",w:"'무슨 일이고'를 사투리 발음 그대로 숫자로 쓴 말."},
 gyeol:{n:"○○할 결심",y:"2022 고전",w:"영화 '헤어질 결심' 제목에서 나온 패턴."}
};

/* ───────── 장소별 밈 대사 (말풍선용 짧은 한 줄) [밈id, 대사, 조건?]  조건: "cold"(겨울·11~2월) "spring" ───────── */
const LINES={
 jaha:[["iris","자하연엔 슬픈 전설이 있어."],["iris","난 전설 따윈 믿지 않아. 학점은 믿고."],["kkong","꽁꽁 얼어붙은 자하연 위로 고양이가…","cold"],
  ["kkong","자하연 얼면 고양이 산책로 개장","cold"],["lucky","오리가 내 빵 뺏어 감. 다이어트니까 럭키비키"],["chill","자하연 벤치에 앉으면 다들 칠가이 됨"],
  ["poksak","오리들아, 오늘도 폭싹 속았수다"],["chugu","추구미는 백조, 도달가능미는 자하연 오리"],["ping","오리 구경하다 시간순삭핑"],["heo","잉어가 점프했어! 허거덩거덩스"],
  ["algo","자하연 오리, 알고리즘에 나타나기로 마음먹음"],["even","벚꽃이 이븐하게 안 피었네요","spring"],["daechung","대충 살자, 자하연 오리처럼 둥둥"],["mwot","시험이 중헌디 오리가 중헌디"]],
 lib:[["jkm","중요한 건 꺾이지 않는 마음과 콘센트 자리"],["lucky","자리 없어서 바닥 앉음. 오히려 럭키비키"],["chill","시험 내일인데 칠가이 모드"],["teto","3열은 테토, 노트북열은 에겐이래"],
  ["maxx","요즘 다들 공부맥싱 중"],["dopa","쇼츠 하나만 보고… 도파민 디톡스 실패"],["tya","시험 망했다니까 '몇 점인데?' 너 T야?"],["squid","우리 깐부잖아. 내 자리도 맡아 줘"],
  ["gyeol","오늘은 진짜 공부할 결심"],["amu","아무것도 안 하고 싶다. 이미 안 하는 중"],["teacher","교수님… 졸업이 하고 싶어요"],["nanri","3층 자리 났다! 난리자베스!"],
  ["six7","퀴즈 몇 점? 67점. 식스세븐~"],["maek","외울 게 매끈매끈하다 매끈매끈한…"]],
 su:[["even","오늘 돈가스, 이븐하게 익었네요"],["even","저는 밥의 익힘 정도를 중요시 여기거든요"],["deul","나야, 천원 학식"],["dujjon","학관에도 두쫀쿠 들어오면 오픈런 각"],
  ["heukbaek","조리원님 백수저 아니냐는 소문"],["lucky","메뉴 품절! 새 메뉴 도전이니 럭키비키"],["ping","월말이라 지갑이 거지핑"],["muyaho","오늘 특식이다! 무야호~"],
  ["double","제육 묻고 더블로 가!"],["legeno","이 줄 길이는 레게노"],["gungeum","오늘 메뉴? 궁금하면 천 원"],["algal","알잘딱깔센하게 11시 50분 도착"]],
 stop:[["lucky","셔틀 놓침. 걸으면 운동이니 럭키비키"],["gaboja","공대까지 셔틀 가보자고!"],["hawaii","니가 가라, 302동"],["seonup","만차 셔틀, 친구 업고 튀어"],
  ["ding","셔틀 만차여도 괜찮아 딩딩딩"],["squid","줄 서기: 무궁화 꽃이 피었습니다(정지)"],["king","눈앞에서 문 닫힘. 킹받네"],["gajua","다음 셔틀 2분 뒤! 가즈아!"],
  ["legeno","기사님 커브 솜씨 레게노"],["meoseon","이 줄 머선129?"],["heo","셔틀이 정시에 왔어. 허거덩거덩스"],["tung","셔틀레로 셔틀랄라… 브레인롯 걸림"]],
 eng:[["jkm","중요한 건 꺾이지 않는 종아리"],["poksak","언덕 다 올라왔다. 폭싹 속았수다"],["hawaii","니가 가라, 공대 언덕"],["tung","퉁퉁퉁 공대생(방망이 대신 노트북)"],
  ["maxx","공대 언덕 = 종아리맥싱"],["teto","언덕 오를 때마다 테토력 상승"],["gyeol","내일은 셔틀 탈 결심"],["chill","밤샘하고도 칠가이인 척"],
  ["pom","오늘 코드 폼 미쳤다"],["eoi","원인이 세미콜론 하나… 어이가 없네"],["mwot","학점이 중헌디 서버가 중헌디"],["six7","실험 성공률 67%… 식스세븐"]],
 budle:[["chill","버들골 잔디에 누우면 누구나 칠가이"],["algo","버들골 숏폼 촬영 중, 알고리즘 기다리는 중"],["ghibli","버들골 풍경 그냥 지브리 프사"],["dujjon","돗자리 위 두쫀쿠는 진리"],
  ["kdh","케데헌 보고 다들 호랑이 굿즈 들고 옴"],["muyaho","버들골 피크닉이다 무야호!"],["gaboja","오늘 버들골 가보자고"],["daechung","대충 살자, 버들골 고양이처럼"],
  ["ding","잔디 젖었어도 괜찮아 딩딩딩"],["nanri","버들골 노을 미쳤다. 난리자베스"],["heo","짜장면이 버들골까지 왔어. 허거덩거덩스"],["ping","햇살 받으니까 행복핑"]],
 gate:[["iris","정문 '샤'엔 슬픈 전설이 있어."],["nanri","샤 앞 인증샷, 난리자베스"],["chugu","추구미는 샤 앞 졸업사진"],["ghibli","샤 앞 사진 지브리풍으로 바꿨어"],
  ["legeno","ㄱㅅㄷ가 '샤'로 보이는 순간 레게노"],["gungeum","샤가 무슨 뜻이냐고? 궁금하면 500원"],["lucky","공대까지 걸으면 만 보! 럭키비키"],["dopa","샤 앞에서 사진 100장, 도파민 폭발"],
  ["jkm","정문에서 302동까지, 중꺾마"]],
 any:[["tya","\"우울해서 학식 먹었어\" \"뭐 먹었는데?\" 너 T야?"],["teto","너 테토야 에겐이야?"],["ping","과제 세 개라 우울핑"],["nanri","휴강 공지 떴다! 난리자베스"],
  ["lucky","지각했는데 교수님도 늦으심. 럭키비키"],["poksak","이번 주도 폭싹 속았수다"],["dopa","쇼츠 보다 보니 새벽 3시"],["ghibli","단톡방 프사가 전부 지브리풍이야"],
  ["maek","수능 금지곡이 안 나가… 매끈매끈"],["six7","식스세븐! (의미 없음)"],["algal","조별과제는 알잘딱깔센으로"],["king","출석 부를 때만 결석함. 킹받네"],
  ["gajua","종강까지 가즈아"],["chugu","추구미는 갓생, 도달가능미는 늦잠"],["maxx","요즘 수면맥싱 중"],["heukbaek","흑백요리사 보고 자취 요리 시작함"],["kdh","케데헌 OST 아직도 무한 반복"],["unc","이 밈 모르면 언크(아재) 소리 들음"]]
};
let nLines=0;for(const k in LINES)nLines+=LINES[k].length;

/* ───────── 아재개그 [질문, 정답, 오답1, 오답2] — 이 파일에서 새로 지음 ───────── */
const JOKES=[
 ["정문 '샤'가 씻을 때 하는 것은?","샤워","세수","목욕"],
 ["정문 '샤'가 노래방에 가면 하는 것은?","샤우팅","발라드","탬버린"],
 ["정문 '샤'가 미안할 때 하는 말은?","샤과드립니다","죄송합니다","ㄱㅅㄷ"],
 ["정문 '샤'가 필기할 때 쓰는 것은?","샤프","만년필","태블릿"],
 ["정문 '샤'가 좋아하는 과일은?","샤인머스캣","사과","관악산딸기"],
 ["관악산에서 들려오는 악기 소리는?","관악기","현악기","타악기"],
 ["'관악'을 영어로 하면?","Brass(금관악기)","Gwanak","Mountain"],
 ["관악산 꼭대기에서 하는 공부는?","산수(山水)","등산학","천문학"],
 ["관악산이 퇴근하는 것을 두 글자로?","하산","귀가","퇴산"],
 ["중앙도서관 책이 유난히 무거운 이유는?","중(重)도라서","양장본이라서","먼지가 쌓여서"],
 ["중간고사를 망치면 성적은 어떻게 될까?","중간에 고사(枯死)한다","중간은 간다","재시험 본다"],
 ["재수강하는 학생이 좋아하는 음식은?","다시마","재첩국","미역국"],
 ["수강신청에 실패한 학생이 좋아하는 꽃은?","개망초","장미","해바라기"],
 ["학생증을 잃어버린 학생은?","학생증발","분실물","무적자"],
 ["학관 밥이 너무 맛있어서 깜짝 놀라면?","학을 뗀다","밥을 뗀다","숟가락을 뗀다"],
 ["학식을 친구와 똑같이 반반 나눠 먹으면?","이븐(even)하게 먹었다","하프하게 먹었다","나눔했다"],
 ["시험지 받자마자 머리가 하얘진 학생을 흑백요리사식으로 부르면?","백지수저","흑수저","금수저"],
 ["공대 언덕을 오르면 생기는 차(車)는?","숨이 차","경차","공차"],
 ["공대생이 언덕 다 오르고 사 먹는 음료는?","공차","식혜","보리차"],
 ["셔틀을 놓친 학생이 하는 하체 운동은?","런(run)지","스쿼트","플랭크"],
 ["셔틀 기사님이 쉬는 날 하는 음악 활동은?","버스킹","합창","밴드"],
 ["배드민턴부가 정문 정류장에서 기다리는 것은?","셔틀(콕)","라켓","네트"],
 ["버스가 웃으면?","버스스","부릉부릉","빵빵"],
 ["셔틀이 정시에 오면 학생들이 하는 말은?","허거덩거덩스","당연하지","감사합니다"],
 ["302동에 가기 싫은 친구가 하는 말은?","니가 가라 302동","잘 다녀와","같이 가자"],
 ["버들골 잔디에서 겨울에 낮잠 자면?","버들버들 떤다","잔디잔디 잔다","골골댄다"],
 ["대학원생이 좋아하는 음악 장르는?","랩(Lab)","발라드","트로트"],
 ["교수님 연구실 문 앞에서 망설이는 학생은?","문과생","이과생","예체능생"],
 ["교수님이 '간단한 수정'이라고 하시면 학생은?","간단(肝斷): 간이 끊어진다","간단히 끝낸다","간식을 산다"],
 ["농대생이 제일 좋아하는 이야기는?","농담(農談)","옛날이야기","괴담"],
 ["컴퓨터공학과 학생이 좋아하는 과자는?","쿠키","새우깡","약과"],
 ["컴공과 학생은 엘리베이터 층수를 몇 층부터 셀까?","0층","1층","지하 1층"],
 ["수학과 학생이 좋아하는 나무 부위는?","루트(root)","가지","잎"],
 ["화학과 학생이 화나면 일어나는 일은?","화학 반응","침전","증발"],
 ["천문학과 학생이 제일 싫어하는 날은?","별 볼 일 없는 날","월요일","방학"],
 ["언어학과 학생이 좋아하는 생선은?","연어(언어)","고등어","참치"],
 ["경제학과 학생이 좋아하는 곤충은?","개미","베짱이","나비"],
 ["물리학과 학생이 피곤할 때 받는 것은?","물리치료","장학금","택배"],
 ["철학과 학생은 언제 철이 들까?","철학과 들어올 때 이미","졸업할 때","군대 갈 때"],
 ["법대생이 좋아하는 볶음 요리는?","볶음법","볶음밥","제육볶음"],
 ["의대생 말버릇의 첫마디는?","의외로…","진짜로…","사실…"],
 ["미대생이 좋아하는 채소는?","미(美)나리","당근","파프리카"],
 ["약대생이 좋아하는 계절은?","약간 가을","봄","한겨울"],
 ["수의대생이 좋아하는 커피는?","캣푸치노","아메리카노","녹차라떼"],
 ["자하연 잉어가 졸업을 못 하는 이유는?","잉여라서","수영만 해서","학점 미달"],
 ["자하연 오리가 좋아하는 시험 유형은?","꽥관식","서술형","논술"],
 ["자하연 오리가 꽁꽁 얼면?","언덕(언 duck)","냉동오리","빙판오리"],
 ["자하연 오리가 길을 잃으면?","오리무중","오리지널","오리발"],
 ["자하연 고양이가 제일 싫어하는 과목은?","개론","냥문학","수학"],
 ["자하연 고양이 성적표에 적힌 말은?","냥호(양호)","수","미"],
 ["개가 제일 좋아하는 학사 일정은?","개강","종강","축제"],
 ["카페인 없이 밤새 공부하는 사람은?","디카페인재(人材)","올빼미","좀비"],
 ["낙성대에 별이 떨어진 이유는?","별 이유 없음","중력","소원 빌려고"],
 ["녹두거리에서 제일 힘센 사람은?","녹두장군","녹두전 사장님","배달 라이더"],
 ["시험 전날 하는 구기 종목은?","벼락치기","배구","족구"],
 ["조별과제 무임승차자가 좋아하는 채소는?","무","배추","당근"],
 ["맷돌 손잡이를 뭐라고 할까?","어이(그래서 어이가 없네)","손잡이","핸들"],
 ["두바이 쫀득 쿠키를 줄이면?","두쫀쿠","두바쿠","쫀쿠"],
 ["아재 교수 개그를 들은 강의실이 조용한 이유는?","썰렁해서 얼어붙어서","감동해서","졸아서"]
];

/* ───────── 아재 교수 대사 ───────── */
const PROF_NAME="아재 교수";
const PROF_HI=["어이, 학생! 오늘도 개그 한 사발 하고 가게.","자네, 요즘 애들은 나 같은 사람을 '언크'라고 한다며? 2026년 올해의 단어라더군. 허허.",
 "썰렁학과 아재 교수일세. 전공은 말장난, 부전공은 박수 유도.","오늘 개그는 이븐하게 익혔네. 익힘 정도를 중요시 여기거든.",
 "난 전설 따윈 믿지 않아. 하지만 내 개그가 전설이라는 건 믿지.","럭키비키? 내 개그를 듣는 자네가 럭키비키지!"];
const PROF_BUB=["오늘의 개그 받아 가게!","썰렁해도 박수!","퀴즈 맞히면 학관 쿠폰!","내 개그는 이븐하게 익었다네","나야, 아재개그","중꺾마: 중요한 건 꺾이지 않는 개그"];
const OK_LINE=["정답! 자네 아재력이 폼 미쳤구먼.","허허, 맞혔군! 이 정도면 레게노.","정답일세! 학관 쿠폰은 이븐하게 반으로… 아니, 다 가지게.","맞았어! 난리자베스!"];
const NO_LINE=["땡! …(귀뚜라미 소리)","틀렸네. 그래도 괜찮아 딩딩딩.","아이고, 강의실이 썰렁해졌구먼.","오답! 하지만 중꺾마, 내일 또 오게."];

/* ───────── 관악당 베스트 글 ───────── */
const BOARD=[
 {t:"자하연엔 슬픈 전설이 있어. 난 전설 따윈 믿지 않아. …그런데 오늘 중간고사 성적 나옴",tags:["exam","mid"],c:["그게 바로 슬픈 전설이다","전설은 매 학기 갱신됩니다","'아이리스' 대사를 이렇게 쓰다니"]},
 {t:"학식 심사평: 돈가스는 이븐하게 익었고 밥은 익힘 정도가 아쉽네요. 생존입니다",tags:["food","lunch"],c:["천 원에 이 정도면 백수저","조리원님 합격이요 합격","심사위원님 식판 반납하세요"]},
 {t:"꽁꽁 얼어붙은 자하연 위로 고양이가 걸어다닙니다 (실제 상황)",tags:["cold","cat"],c:["치즈였다고 합니다","기자님 현장 연결 부탁드려요","살얼음이라 위험해 ㅠ 내려와"]},
 {t:"셔틀 눈앞에서 놓쳤는데 덕분에 만 보 걸음. 완전 럭키비키잖아",tags:["shuttle","morning","hill"],c:["그 정신으로 학점도 럭키비키","초긍정 사고 배우고 갑니다","종아리는 안 럭키함"]},
 {t:"두쫀쿠 사려고 녹두 줄 섰다가 1교시 놓침. 쿠키는 쫀득했고 출석은 날아감",tags:["food","morning"],c:["탕후루 때도 이랬지","줄 선 사람 반이 우리 과","이번 학기 출결은 두쫀쿠가 가져감"]},
 {t:"시험 전날 버들골에 누워 있는 선배 봤는데 진짜 칠가이였음",tags:["exam","senior"],c:["그 선배 학점 4.0이래","칠가이 아니고 해탈가이","나도 내일부터 칠가이"]},
 {t:"조별과제 조원 넷 테토·에겐 검사함. 결과: 전원 에겐. 아무도 조장 안 함",tags:["fresh","club"],c:["테토 한 명 영입이 시급","결국 가위바위보","서로 배려하다 마감 지남"]},
 {t:"과 단톡방 프사가 전부 지브리풍이라 누가 누군지 모르겠음",tags:["fresh","open"],c:["교수님 프사도 바뀜","조교님만 실사 유지 중","출석 사진도 지브리로 내고 싶다"]},
 {t:"중간고사 끝. 한 학기 절반, 다들 폭싹 속았수다",tags:["exam","mid"],c:["제주어로 '수고 많으셨습니다'래요","아직 기말이 남았수다","눈물 버튼 누르지 마세요"]},
 {t:"동아리 홍보 숏폼 조회수 12. 알고리즘에 나타나기로 마음먹었는데 알고리즘이 마음을 안 먹음",tags:["club","fair"],c:["12명 중 11명이 부원","세 번 더 찍으면 뜸","춤이 아니라 배경음이 문제"]},
 {t:"수강신청 성공한 친구가 '난리자베스!' 외치고 기절함",tags:["reg"],c:["저는 실패자베스","장바구니자베스","정정 기간에 만나요"]},
 {t:"공대 언덕 오르는 사람들 보니 다 퉁퉁퉁 사후르 같음 (노트북 가방 들고)",tags:["hill","morning"],c:["가방이 방망이보다 무거움","사후르 시간이 1교시","브레인롯 학회 생기면 가입함"]},
 {t:"관악산 브레인롯 이름 짓기 1등: '셔틀레로 셔틀랄라'",tags:["shuttle"],c:["2등 퉁퉁퉁 공대생","3등 자하연 오리리노","교수님이 우리를 걱정하심"]},
 {t:"추구미: 중도에서 우아하게 원서 읽기. 도달가능미: 중도에서 엎드려 침 흘리기",tags:["lib","exam"],c:["도달가능미도 추구할 가치가 있다","저는 도달불가미","침 닦고 다시 추구"]},
 {t:"아재 교수님 오늘 개그: '중도 책이 무거운 이유? 중(重)도니까.' 강의실 체감온도 −5도",tags:["prof","cold"],c:["퀴즈 맞히면 학관 쿠폰 주심","박수 쳐 드렸더니 하나 더 하심","에어컨 필요 없음"]},
 {t:"오늘 학관 메뉴판에 누가 '나야, 들기름'이라고 써 놓음",tags:["food","lunch"],c:["들기름 막국수였음","메뉴판이 자기소개함","조리원님 센스 백수저"]},
 {t:"퀴즈 67점 받았는데 친구들이 다 손을 위아래로 흔듦. 이게 위로야?",tags:["exam"],c:["식스세븐은 위로가 아니라 밈","의미 없는 게 의미","68점이라 소외감 느낌"]},
 {t:"종강하면 할 것: 아무것도 안 하기. 이미 안 하고 있지만 더 격렬하게",tags:["end"],c:["격렬하게 누워 있기 대회","방학 계획 완벽","개강하면 또 격렬하게 후회"]},
 {t:"중꺾마 아니고 중꺾종: 중요한 건 꺾이지 않는 종아리 (공대 언덕 3년 차)",tags:["hill","senior"],c:["종아리 단단핑","셔틀 타면 꺾여도 됨","졸업하면 마라톤 나가세요"]},
 {t:"한 주 동안 폭싹 속았수다. 금요일 저녁 녹두는 이미 난리자베스",tags:["weekend","night"],c:["집가자베스","저는 중도가자베스","월요일이 벌써 킹받네"]}
];

/* ───────── 로딩 문구 ───────── */
const GAGS=[
 "자하연의 슬픈 전설 불러오는 중... 난 전설 따윈 믿지 않아",
 "학식 익힘 정도 이븐하게 맞추는 중...",
 "꽁꽁 얼어붙은 자하연 위로 고양이 걸려 보내는 중...",
 "셔틀 놓친 상황을 럭키비키로 해석하는 중...",
 "두쫀쿠 오픈런 대기 순번 받는 중... 앞에 {n}명",
 "칠가이 표정으로 시험 범위 외면하는 중...",
 "퉁퉁퉁 공대생 언덕에 소환 중...",
 "알고리즘에 나타나기로 마음먹는 중...",
 "과 단톡방 프사 지브리풍으로 바꾸는 중...",
 "테토·에겐 검사로 조장 정하는 중...",
 "정문 '샤' 앞에서 난리자베스 포즈 연습 중...",
 "아재 교수님 오늘의 개그 데우는 중... (썰렁 주의)",
 "중꺾마 충전 중... 중요한 건 꺾이지 않는 와이파이",
 "추구미와 도달가능미 사이 거리 계산 중... {d}km",
 "캠퍼스 텍스처 매끈매끈하게 다듬는 중...",
 "공대 언덕 종아리맥싱 적용 중...",
 "'셔틀레로 셔틀랄라' 렌더링 중...",
 "퀴즈 67점... 식스세븐 손동작 준비 중",
 "이번 주도 폭싹 속았수다 인사 녹음 중...",
 "허거덩거덩스 감탄사 볼륨 조절 중...",
 "우울핑·거지핑·행복핑 중 오늘의 핑 고르는 중...",
 "괜찮아 딩딩딩... 로딩이 느려도 괜찮아",
 "'니가 가라 302동' 셔틀 노선 협상 중...",
 "제육 묻고 더블로 가는 중...",
 "맷돌 손잡이(어이) 찾는 중... 어이가 없네",
 "아무것도 안 하고 싶은 마음 격렬하게 불러오는 중...",
 "흑수저·백수저 식판 나눠 담는 중..."
];
const TIPS=[
 "아재 교수님은 시간대별로 정문 셔틀 정류장 → 학생회관 앞 → 자하연 → 중앙도서관 앞을 돌아요. E로 말 걸면 하루 한 번 아재개그 퀴즈!",
 "NPC에게 '🤣 요즘 유행어 뭐예요?'를 물으면 밈과 해설을 들려줘요. 들은 밈은 밈 사전에 모여요.",
 "어떤 장소에서는 숫자 암호를 치면 밈 이스터에그가 열려요. 힌트는 전설 도감(L) 이스터에그 탭에."
];

/* ───────── 전설 팩: 사건·이스터에그·전설 (legends.js 형식) ───────── */
const X_=s=>"\n📖 밈 해설: "+s;
const COLD={"any":[{"season":"winter"},{"real":{"m":[11,2]}}]};
const STOPP={"poi":"^(서울대정문|공대입구|농생대|신소재)$","r":25};
const PACK={id:"memes",name:"관악 밈 대잔치 (특별판)",about:"2024~2026 한국 유행어와 검증된 고전 밈, 캠퍼스 아재개그를 서울대 장소에 맞게 각색한 특별판. 사건마다 밈 해설이 붙어 있어 밈을 몰라도 웃을 수 있다. 실존 인물 이름·노래 가사·사건 사고 밈은 쓰지 않는다.",
 items:{
  mm_dujjon:{n:"두쫀쿠",slot:"use",st:30,d:"두바이 쫀득 쿠키. 오픈런 끝에 손에 넣은 전리품. 체력 +30"},
  mm_trophy:{n:"아재개그 트로피",slot:"acc",fx:{CHA:1,LUK:2},d:"아재 교수 퀴즈를 일곱 번 맞힌 증표. 들고 있으면 주변이 살짝 썰렁해진다. 매력 +1, 운 +2"},
  mm_fan:{n:"럭키비키 부채",slot:"acc",fx:{LUK:3},d:"안 좋은 일도 부치면 행운이 된다는 부채. 운 +3"}
 },
 legends:[
  {id:"mm_iris",name:"자하연의 슬픈 전설",cat:"밈",emoji:"🦆",
   teaser:"밤에 자하연 벤치에 앉아 있으면 코트 깃을 세운 누군가가 '자하연엔 슬픈 전설이 있어'라고 말한대.",
   lore:"2009년 드라마 '아이리스'가 서울대 캠퍼스에서 촬영되면서 '자하연엔 슬픈 전설이 있어.' '난 전설 따윈 믿지 않아.'라는 대사가 학생들 사이에 오래 회자됐다. 지금은 아무 장소에 '~엔 슬픈 전설이 있어'를 붙이는 밈이다. 이 게임의 결론: 자하연의 진짜 슬픈 전설은 매 학기 발표되는 성적이다.",
   src:"2009년 드라마 '아이리스' 서울대 촬영 장면 대사(사용자 제공 고전 밈), 게임용 각색",
   steps:[
    {at:{area:"자하연",r:40},when:{night:true},title:"자하연의 낯선 사람",txt:"벤치에 코트 깃을 세운 사람이 물을 바라보며 혼잣말처럼 말한다. \"자하연엔… 슬픈 전설이 있어.\"",
     choices:[{label:"\"난 전설 따윈 믿지 않아.\"",txt:"그 사람이 피식 웃는다. \"다들 여기 오면 그 대사를 한 번씩 따라 하더군.\""+X_("드라마 '아이리스'의 서울대 장면 대사로 회자되는 고전 밈. 아무 장소에나 '~엔 슬픈 전설이 있어'를 붙인다."),fx:{xp:10}},
      {label:"\"어떤 전설인데요?\"",txt:"\"중도에 가 보면 알 거야.\" 그는 그렇게 말하고 막차 셔틀 쪽으로 사라졌다.",fx:{xp:10}}]},
    {at:{key:"LIB"},title:"중도에서 전설 찾기",txt:"사서 선생님께 '자하연 슬픈 전설' 자료를 묻자 서가 한 칸을 가리킨다. 거기엔 '역대 시험 기간 열람실 이용 통계'만 꽂혀 있다. 통계표 맨 아래 누군가 연필로 적어 놓았다: '슬픈 전설은 매 학기 새로 쓰인다.'"},
    {at:{area:"자하연",r:40},when:{night:false},title:"낮의 자하연",txt:"낮의 자하연. 오리 한 마리가 성적표처럼 생긴 낙엽을 물고 유유히 지나간다. 휴대폰에 알림이 뜬다. '성적이 공개되었습니다.' …아, 이게 그 슬픈 전설이었구나.",
     choices:[{label:"\"난 전설 따윈 믿지 않아.\" (알림을 넘긴다)",txt:"전설을 믿지 않기로 했다. 마음이 편해졌다. 성적은 그대로다.",fx:{st:10}},
      {label:"전설을 받아들인다",txt:"성적을 확인했다. 생각보다… 럭키비키? 아니, 그냥 전설이었다.",fx:{xp:15}}]}],
   reward:{xp:60,title:"전설 따윈 믿지 않는 사람",badge:["meme_iris","슬픈 전설 감별사"],item:"mm_fan"}}
 ],
 events:[
  {id:"mm_even",t:"학식 심사위원 등장",b:"학관 줄 앞에서 누가 식판을 들고 진지하게 말한다. \"저는 밥의 익힘 정도를 굉장히 중요시 여기거든요.\""+X_("2024년 요리 서바이벌 '흑백요리사'의 심사평 '이븐하게 익지 않았어요'가 밈이 됐다. 뭐든 진지하게 평가할 때 쓴다."),
   at:{key:"SU"},when:{h:[11,14],chance:0.5},
   ch:[{label:"\"돈가스가 이븐하게 익었네요. 생존입니다.\"",out:[{p:0.6,txt:"뒤에 선 사람들이 박수를 친다. 조리원님이 국자를 들어 답례했다.",fx:{xp:12,rep:1}},{txt:"\"그럼 직접 만들어 보시든가요.\" 조용히 식판을 들고 자리로 갔다.",fx:{xp:5}}]},
    {label:"조용히 먹는다",out:[{txt:"익힘 정도는 몰라도 배는 이븐하게 찼다.",fx:{st:15}}]}]},
  {id:"mm_kkong",t:"속보: 자하연 결빙",b:"\"꽁꽁 얼어붙은 자하연 위로 고양이가 걸어다닙니다.\" 누군가 휴대폰을 들고 뉴스 앵커처럼 중계한다."+X_("2024년 한파 뉴스 멘트 '꽁꽁 얼어붙은 한강 위로 고양이가 걸어다닙니다'가 노래·챌린지로 퍼진 밈."),
   at:{area:"자하연",r:45},when:Object.assign({chance:0.6},COLD),
   ch:[{label:"기자처럼 받는다: \"현장에서 전해 드렸습니다\"",out:[{txt:"구경꾼 셋이 웃었다. 고양이는 무심하게 지나갔다.",fx:{xp:10,rep:1}}]},
    {label:"고양이에게 뭍으로 오라고 손짓한다",out:[{txt:"고양이가 뭍으로 돌아왔다. 사실 살얼음이었다. 잘했다.",fx:{xp:15}}]}]},
  {id:"mm_lucky",t:"눈앞에서 떠난 셔틀",b:"셔틀 문이 코앞에서 닫혔다. 옆 사람이 해맑게 말한다. \"걸으면 만 보 채우니까 완전 럭키비키잖아!\""+X_("2024년 유행어 '럭키비키': 안 좋은 일도 행운으로 뒤집어 생각하는 초긍정 말투."),
   at:STOPP,when:{h:[8,12],wd:[0,1,2,3,4],chance:0.6},
   ch:[{label:"\"럭키비키!\" 외치고 걸어간다",out:[{txt:"오르막이 조금 덜 미웠다.",fx:{st:-8,xp:15}}]},
    {label:"다음 셔틀을 기다린다 (중꺾마)",out:[{txt:"중요한 건 꺾이지 않는 마음. 다음 셔틀은 텅 비어 있었다.",fx:{xp:8}}]}]},
  {id:"mm_dujjon",t:"두쫀쿠 오픈런",b:"학관 앞에 줄이 길다. \"두쫀쿠 들어왔대!\""+X_("두쫀쿠 = 두바이 쫀득 쿠키. 2025년 말~2026년 초 품절 대란이 났던 디저트로 '제2의 탕후루'라 불렸다."),
   at:{key:"SU"},when:{h:[9,18],chance:0.4},
   ch:[{label:"줄 선다 (−4,000원)",out:[{p:0.55,txt:"마지막 하나를 샀다! 쫀득하다. 공부 의욕이 0.3 올랐다.",fx:{pay:-4000,xp:8,item:"mm_dujjon"}},{txt:"바로 앞사람에서 품절. 줄 선 시간만 남았다.",fx:{st:-3,xp:3}}]},
    {label:"탕후루 시절을 추억하며 지나간다",out:[{txt:"유행은 돌고 돈다. 지갑은 지켰다.",fx:{xp:5}}]}]},
  {id:"mm_chill",t:"버들골의 칠가이 선배",b:"시험 전날인데 선배 하나가 버들골 잔디에 누워 하늘을 본다. \"괜찮아. 난 그냥 칠가이야.\""+X_("'칠 가이': 무슨 일이 있어도 태평한 강아지 캐릭터 밈. 2024년 말~2025년 초 한국에서도 유행."),
   at:{area:"버들골",r:55},when:{chance:0.5},
   ch:[{label:"옆에 같이 눕는다",out:[{p:0.5,txt:"구름이 지나간다. 마음이 편해졌다. 시험 범위는 그대로다.",fx:{st:20}},{txt:"30분 뒤 선배가 벌떡 일어나 중도로 뛰어갔다. 칠가이도 시험은 본다.",fx:{st:10,xp:5}}]},
    {label:"\"선배, 그거 칠가이 아니고 해탈가이예요\"",out:[{txt:"선배가 엄지를 들었다. 인정.",fx:{xp:10,rep:1}}]}]},
  {id:"mm_teto",t:"조별과제 성향 검사",b:"조원 넷이 모이자마자 누가 말한다. \"우리 테토·에겐부터 정하자.\""+X_("테토·에겐: 2025년 유행한 성격 유형 놀이. 직진형은 '테토', 섬세형은 '에겐'."),
   when:{wd:[0,1,2,3,4],h:[10,19],chance:0.4},
   ch:[{label:"\"제가 테토 할게요. 조장 맡을게요.\"",out:[{txt:"박수와 함께 조장이 됐다. 조원들의 안도의 한숨이 들린다.",fx:{xp:15,rep:2,st:-5}}]},
    {label:"\"저는 에겐이라 자료 조사 할게요\"",out:[{txt:"자료 조사가 제일 많았다. 대신 발표 자료가 예뻐졌다.",fx:{xp:10}}]},
    {label:"\"MBTI로 하면 안 돼요?\"",out:[{txt:"\"그건 재작년 거잖아요.\" 유행은 빠르다.",fx:{xp:5}}]}]},
  {id:"mm_poksak",t:"폭싹 속았수다",b:"금요일 저녁, 조교님이 강의실 불을 끄며 말한다. \"이번 주도 폭싹 속았수다.\""+X_("'폭싹 속았수다'는 제주어로 '수고 많으셨습니다'. 2025년 같은 제목 드라마가 히트하며 인사말처럼 쓰였다."),
   when:{wd:[4],h:[16,22],chance:0.6},
   ch:[{label:"\"조교님도 폭싹 속았수다!\"",out:[{txt:"조교님이 웃었다. 다음 주 마감이 하루 늘었다는 소문이 돌았다(사실 아님).",fx:{xp:10,rep:1}}]},
    {label:"한 주를 돌아보며 눈물을 참는다",out:[{txt:"한 주가 이렇게 길 줄이야. 휴지가 필요했다.",fx:{st:10}}]}]},
  {id:"mm_ghibli",t:"단톡방 지브리 대란",b:"과 단톡방 프사가 하룻밤 사이에 전부 지브리풍 그림이 됐다. 누가 누군지 모르겠다."+X_("2025년 봄, AI로 사진을 지브리 애니메이션풍으로 바꾸는 게 크게 유행했다."),
   when:{chance:0.35},
   ch:[{label:"나도 바꾼다",out:[{txt:"수채화 속 내가 정문 앞에서 웃고 있다. 동기들이 하트를 눌렀다.",fx:{xp:8,rep:1}}]},
    {label:"실사 프사를 지킨다",out:[{txt:"단톡방 유일한 실사가 되자 오히려 눈에 띄었다. 역발상 승리.",fx:{xp:10}}]}]},
  {id:"mm_algo",t:"알고리즘에 나타나기로 마음먹음",b:"동아리 부원들이 휴대폰을 세워 놓고 춤 연습 중이다. \"같이 찍어요! 알고리즘에 나타나기로 마음먹었거든요.\""+X_("2025년 유행한 숏폼 춤 밈. 알고리즘에 뜨고 싶은 간절함을 춤으로 표현한다."),
   at:{key:"SU",r:45},when:{h:[12,19],chance:0.4},
   ch:[{label:"같이 춘다",out:[{p:0.4,txt:"조회수 3만! 동아리 단톡방이 난리자베스.",fx:{xp:20,rep:3,post:["관악당봇","학관 앞 동아리 숏폼 조회수 3만 돌파. 알고리즘이 마음을 먹었다"]}},{txt:"조회수 41. 그중 20은 우리가 눌렀다. 그래도 재밌었다.",fx:{xp:8,st:-5}}]},
    {label:"카메라 밖으로 피한다",out:[{txt:"화면 구석에 뒷모습이 찍혔다. 댓글: '뒤에 지나가는 사람 칠가이네'.",fx:{xp:5}}]}]},
  {id:"mm_nanri",t:"난리자베스",b:"친구가 휴대폰을 보다가 소리친다. \"휴강이래! 난리자베스!\""+X_("'난리자베스': 2026년 초 퍼진 유행어. '난리'에 '엘리자베스'를 붙여 호들갑을 우아하게 떤다. '배고파자베스', '집가자베스'처럼 응용."),
   when:{wd:[0,1,2,3,4],h:[9,17],chance:0.4},
   ch:[{label:"\"집가자베스!\"",out:[{txt:"둘이서 우아하게 정문으로 걸어갔다. 사실 휴강은 다음 주였다.",fx:{xp:8,st:10}}]},
    {label:"\"그럼 중도가자베스\"",out:[{txt:"친구 표정이 굳었다. 그래도 같이 갔다. 갓생.",fx:{xp:15,st:-5}}]}]},
  {id:"mm_tung",t:"관악산 브레인롯 작명소",b:"301동 앞 벤치에서 공대생들이 이상한 이름을 짓고 있다. '퉁퉁퉁 공대생', '셔틀레로 셔틀랄라'…"+X_("이탈리안 브레인롯: 2025년 10대 사이에서 유행한 AI 생성 엉뚱 캐릭터들. '퉁퉁퉁 사후르'가 대표."),
   at:{dong:"301",r:80},when:{chance:0.45},
   ch:[{label:"\"자하연 오리리노 꽥꽥리나\" 제안",out:[{txt:"만장일치 채택. 오늘의 작명왕이 됐다.",fx:{xp:12,rep:1}}]},
    {label:"\"이러다 뇌가 녹아요(brain rot)\"",out:[{txt:"\"이미 늦었어.\" 다들 행복해 보였다.",fx:{xp:6}}]}]},
  {id:"mm_chugu",t:"추구미 vs 도달가능미",b:"정문 '샤' 앞에서 친구가 졸업 사진 포즈를 연습한다. \"내 추구미는 이거야.\" 찍힌 사진은… 신입생 같다."+X_("'추구미'는 내가 추구하는 이미지, '도달가능미'는 현실에서 닿을 수 있는 이미지. 2024년 유행어."),
   at:{poi:"^(서울대정문|서울대학교 정문)$",r:35},when:{chance:0.45},
   ch:[{label:"\"도달가능미도 귀여워\"",out:[{txt:"친구가 그 사진을 프사로 걸었다. 우정 +1.",fx:{xp:8,rep:1}}]},
    {label:"추구미 사진을 다시 찍어 준다",out:[{p:0.5,txt:"10번째 컷에서 인생 사진이 나왔다!",fx:{xp:15,rep:2}},{txt:"30장 찍었는데 1번 컷이 제일 나았다. 국룰.",fx:{xp:6,st:-4}}]}]},
  {id:"mm_jkm",t:"중꺾마",b:"새벽 중도. 옆자리 사람이 포스트잇에 '중꺾마'라고 써서 모니터에 붙인다."+X_("'중요한 건 꺾이지 않는 마음'. 2022년 e스포츠 대회에서 시작돼 포기하지 않는 마음의 대명사가 된 고전 밈."),
   at:{key:"LIB"},when:{"any":[{"exam":true},{"h":[20,24]}],chance:0.6},
   ch:[{label:"나도 한 장 붙인다",out:[{txt:"집중력이 올라갔다. 새벽까지 버텼다.",fx:{xp:18,st:-10}}]},
    {label:"\"중꺾잠: 중요한 건 꺾이지 않는 잠\"",out:[{txt:"엎드려 잤다. 깨 보니 포스트잇이 이마에 붙어 있었다.",fx:{st:25}}]}]},
  {id:"mm_ping",t:"오늘의 핑",b:"동기가 묻는다. \"너 오늘 무슨 핑이야? 나는 과제 세 개라 우울핑.\""+X_("2024년 애니메이션 '티니핑' 열풍에서 나온 놀이. '파산핑', '거지핑'처럼 아무 말에 '핑'을 붙인다."),
   when:{chance:0.3},
   ch:[{label:"\"나는 학식 먹어서 행복핑\"",out:[{txt:"동기도 학관에 가자고 했다. 행복이 옮았다.",fx:{st:8,rep:1}}]},
    {label:"\"월말이라 거지핑…\"",out:[{txt:"동기가 커피를 사 줬다. 감동핑.",fx:{st:12}}]}]},
  {id:"mm_six7",t:"67점",b:"퀴즈 점수가 나왔다. 67점. 옆 사람이 갑자기 두 손을 위아래로 흔들며 \"식스세븐!\"을 외친다."+X_("'67(식스세븐)': 손바닥을 저울처럼 위아래로 흔드는 동작 밈. 뜻이 없는 게 포인트로 2025~2026년 10대 사이에서 유행."),
   when:{chance:0.3},
   ch:[{label:"같이 손을 흔든다",out:[{txt:"의미는 없지만 기분은 나아졌다.",fx:{xp:6,st:6}}]},
    {label:"\"그게 무슨 뜻이에요?\"",out:[{txt:"\"뜻 없어요.\" 그게 뜻이었다.",fx:{xp:8}}]}]},
  {id:"mm_seonup",t:"과제 업고 튀어",b:"마감 5분 전, 와이파이가 끊겼다. 친구가 외친다. \"노트북 업고 튀어!\""+X_("2024년 드라마 '선재 업고 튀어' 제목에서 나온 패턴. 급할 땐 '○○ 업고 튀어'."),
   when:{h:[18,23],chance:0.35},
   ch:[{label:"노트북 업고 학관까지 튄다",out:[{p:0.6,txt:"58초 남기고 제출 성공!",fx:{xp:20,st:-12}},{txt:"도착하니 마감은 자정 정각이었다. 1초 지각… 조교님의 자비를 빈다.",fx:{xp:5,st:-12}}]},
    {label:"핫스팟을 켠다",out:[{txt:"데이터가 녹았다. 제출은 됐다.",fx:{pay:-2000,xp:10}}]}]}
 ],
 eggs:[
  {id:"mm_egg_sad",name:"슬픈 전설 감지기",hint:"자하연에서 '슬프다'를 영어 세 글자로 쳐 보자.",at:{area:"자하연",r:40},code:"sad",
   txt:"물가 벤치에서 누가 속삭인다. \"자하연엔 슬픈 전설이 있어.\" 반대편 벤치에서 누가 받아친다. \"난 전설 따윈 믿지 않아.\" 둘은 처음 보는 사이였다. 이 대사는 서울대생의 공용 암호다."+X_("2009년 드라마 '아이리스' 서울대 장면 대사에서 나온 고전 밈."),fx:{xp:20}},
  {id:"mm_egg_kkong",name:"꽁꽁 얼어붙은 자하연",hint:"추운 계절, 자하연 물가에서 가만히 8초.",at:{area:"자하연",r:40},when:COLD,stay:8,
   txt:"살얼음 낀 자하연 위로 고양이 한 마리가 사뿐사뿐 걸어간다. 어디선가 앵커 목소리가 들리는 것 같다. \"꽁꽁 얼어붙은 자하연 위로 고양이가 걸어다닙니다.\""+X_("2024년 한파 뉴스 멘트가 노래·챌린지가 된 밈."),fx:{xp:20,post:["관악당봇","꽁꽁 얼어붙은 자하연 위로 고양이가 걸어다닙니다 (목격담)"]}},
  {id:"mm_egg_even",name:"이븐한 식판",hint:"학생회관에서 '반반'을 숫자 두 글자로.",at:{key:"SU"},code:"55",
   txt:"식판의 밥과 반찬이 정확히 50:50으로 담겼다. 조리원님이 엄지를 든다. \"오늘은 이븐하게 담았어요.\""+X_("'흑백요리사' 심사평 '이븐하게 익지 않았어요'에서 나온 2024년 밈."),fx:{xp:20,st:10}},
  {id:"mm_egg_777",name:"럭키비키 좌석",hint:"중앙도서관에서 행운의 숫자를 세 번.",at:{key:"LIB"},code:"777",
   txt:"빈자리가 하나도 없다. 그런데 창가 콘센트 자리에서 누가 막 일어난다! 완전 럭키비키잖아."+X_("안 좋은 상황도 행운으로 뒤집는 2024년 초긍정 말투 '럭키비키'."),fx:{xp:20,item:"mm_fan"}},
  {id:"mm_egg_26",name:"난리자베스 인증샷",hint:"정문 '샤' 앞에서 올해(20○○) 뒷자리 두 숫자.",at:{poi:"^(서울대정문|서울대학교 정문)$",r:35},code:"26",
   txt:"'샤' 앞에서 인증샷을 찍자 지나가던 새내기들이 우아하게 손을 모으며 외친다. \"난리자베스!\""+X_("'난리'+'엘리자베스'. 2026년 초 유행어."),fx:{xp:20,rep:1}},
  {id:"mm_egg_67",name:"식스세븐 엘리베이터",hint:"301동에서 두 숫자를 위아래로.",at:{dong:"301",r:60},code:"67",
   txt:"301동 엘리베이터 6층과 7층 버튼이 번갈아 깜빡인다. 안에 있던 학생 둘이 손을 위아래로 흔든다. \"식스세븐~\" 의미는 없다."+X_("손바닥을 위아래로 흔드는 뜻 없는 동작 밈 '67'."),fx:{xp:20}},
  {id:"mm_egg_gg",name:"셔틀 가보자고",hint:"셔틀에 탄 채로 'go go'를 줄여서.",when:{riding:true},code:"gg",
   txt:"셔틀이 언덕을 오르기 시작하자 승객들이 한목소리로 외친다. \"공대까지 가보자고!\" 기사님이 엄지를 들어 보였다."+X_("망설이지 말고 해 보자는 기합 '가보자고'."),fx:{xp:20}},
  {id:"mm_egg_333",name:"퉁퉁퉁 공대생",hint:"공대폭포 앞에서 같은 숫자를 세 번(퉁퉁퉁).",at:{area:"공대폭포",r:50},code:"333",
   txt:"폭포 옆 바위 위에 노트북 가방을 방망이처럼 든 그림자가 선다. \"퉁퉁퉁 공대생!\" …그냥 과제 끝난 선배였다."+X_("2025년 '이탈리안 브레인롯' 밈의 대표 캐릭터 '퉁퉁퉁 사후르' 패러디."),fx:{xp:20}},
  {id:"mm_egg_dujjon",name:"두쫀쿠 오픈런",hint:"학생회관 앞에서 15초 동안 줄 서 보자.",at:{key:"SU"},when:{h:[8,20]},stay:15,
   txt:"가만히 서 있었더니 뒤로 줄이 생겼다. 다들 \"두쫀쿠 여기서 파는 거 맞죠?\"라고 묻는다. 아니다. 그냥 서 있었을 뿐이다. 줄은 이미 열 명이 넘는다."+X_("두쫀쿠(두바이 쫀득 쿠키), 2025~2026년 오픈런 대란 디저트."),fx:{xp:20,item:"mm_dujjon"}},
  {id:"mm_egg_chill",name:"버들골 칠가이",hint:"버들골 잔디에서 아무것도 안 하고 20초.",at:{area:"버들골",r:55},stay:20,
   txt:"아무것도 안 하고 잔디에 앉아 있었다. 구름, 바람, 멀리서 들리는 공연 소리. 지금 이 순간 당신은 관악 최고의 칠가이다."+X_("무슨 일이 있어도 태평한 강아지 캐릭터 밈 '칠 가이'."),fx:{xp:20,st:15,title:"버들골 칠가이"}},
  {id:"mm_egg_poksak",name:"정상에서 폭싹 속았수다",hint:"관악산 정상에서 숨을 고르며 6초.",at:{hike:"top"},stay:6,
   txt:"정상석 옆에서 숨을 고르자 옆 등산객이 물병을 건네며 말한다. \"폭싹 속았수다.\" 서울이 발아래 펼쳐진다."+X_("제주어로 '수고 많으셨습니다'. 2025년 같은 제목 드라마로 유행."),fx:{xp:20,st:20}}
 ]
};
// 사건·에그가 어떤 밈인지 (밈 사전 기록용)
const EVM={mm_even:"even",mm_kkong:"kkong",mm_lucky:"lucky",mm_dujjon:"dujjon",mm_chill:"chill",mm_teto:"teto",mm_poksak:"poksak",mm_ghibli:"ghibli",mm_algo:"algo",mm_nanri:"nanri",mm_tung:"tung",mm_chugu:"chugu",mm_jkm:"jkm",mm_ping:"ping",mm_six7:"six7",mm_seonup:"seonup",
 mm_egg_sad:"iris",mm_egg_kkong:"kkong",mm_egg_even:"even",mm_egg_777:"lucky",mm_egg_26:"nanri",mm_egg_67:"six7",mm_egg_gg:"gaboja",mm_egg_333:"tung",mm_egg_dujjon:"dujjon",mm_egg_chill:"chill",mm_egg_poksak:"poksak",mm_iris:"iris"};

/* ── 바로 넣을 수 있는 것: 로딩 문구, 관악당 글, 전설 팩 ── */
if(!EN){
  try{const LL=window.LoadingLines;if(LL&&LL.GAGS){LL.GAGS.push(...GAGS);LL.TIPS.push(...TIPS);}}catch(e){}
  try{if(Array.isArray(window.MIND_BOARD))window.MIND_BOARD.push(...BOARD);}catch(e){}
}
if(window.Legends&&Legends.add)Legends.add(PACK);else (window.LEGEND_PACKS=window.LEGEND_PACKS||[]).push(PACK);

/* ───────── 효과음: 바둠츠(정답) · 귀뚜라미+찬바람(오답) — __audio의 AudioContext·볼륨을 따른다 ───────── */
function actx(){const A=window.__audio;if(!A||!A.S||A.S.mute)return null;try{A.unlock&&A.unlock();}catch(e){}const c=A.ctx;if(!c)return null;
  return {c,vol:Math.max(0,Math.min(1,(A.S.master==null?0.8:A.S.master)*(A.S.sfx==null?0.8:A.S.sfx)))};}
function noiseBuf(c,sec){const b=c.createBuffer(1,Math.floor(c.sampleRate*sec),c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
function rimshot(){const a=actx();if(!a)return;const {c,vol}=a,t0=c.currentTime+0.02;
  const drum=(t,f0)=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(55,t+0.18);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.55*vol+0.0002,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.25);o.connect(g).connect(c.destination);o.start(t);o.stop(t+0.3);};
  drum(t0,180);drum(t0+0.17,150);
  const s=c.createBufferSource();s.buffer=noiseBuf(c,0.6);const hp=c.createBiquadFilter();hp.type="highpass";hp.frequency.value=6000;const g=c.createGain();const t=t0+0.38;
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.35*vol+0.0002,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+0.5);s.connect(hp).connect(g).connect(c.destination);s.start(t);s.stop(t+0.6);}
function chillSnd(){const a=actx();if(!a)return;const {c,vol}=a,t0=c.currentTime+0.02;
  // 찬바람: 대역 필터가 내려가는 소음
  const s=c.createBufferSource();s.buffer=noiseBuf(c,2.2);const bp=c.createBiquadFilter();bp.type="bandpass";bp.Q.value=6;bp.frequency.setValueAtTime(1400,t0);bp.frequency.exponentialRampToValueAtTime(260,t0+2);
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(0.4*vol+0.0002,t0+0.4);g.gain.exponentialRampToValueAtTime(0.0001,t0+2.1);s.connect(bp).connect(g).connect(c.destination);s.start(t0);s.stop(t0+2.2);
  // 귀뚜라미: 짧은 고음 펄스 세 묶음
  for(let k=0;k<3;k++)for(let i=0;i<3;i++){const t=t0+0.5+k*0.45+i*0.045;const o=c.createOscillator(),gg=c.createGain();o.type="square";o.frequency.value=4300;
    gg.gain.setValueAtTime(0.0001,t);gg.gain.exponentialRampToValueAtTime(0.06*vol+0.0002,t+0.004);gg.gain.exponentialRampToValueAtTime(0.0001,t+0.03);o.connect(gg).connect(c.destination);o.start(t);o.stop(t+0.04);}}

/* ───────── 화면 효과: 썰렁 서리 · 정답 반짝 ───────── */
function css(){if(document.getElementById("mm-css"))return;const s=document.createElement("style");s.id="mm-css";s.textContent=`
#mm-frost{position:fixed;inset:0;z-index:30;pointer-events:none;background:radial-gradient(ellipse at center,#bfe6ff00 35%,#bfe6ff88 100%);animation:mmFrost 2.2s ease-out forwards;overflow:hidden}
#mm-frost b{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:700 clamp(36px,8vw,72px)/1 var(--display,system-ui);color:#e8f6ff;text-shadow:0 0 18px #7cc8ff,0 3px 0 #2d6f9e;letter-spacing:.05em}
#mm-frost i{position:absolute;top:-5%;color:#fff;font-style:normal;opacity:.85;animation:mmSnow 2.2s linear forwards}
@keyframes mmFrost{0%{opacity:0}12%{opacity:1}75%{opacity:1}100%{opacity:0}}
@keyframes mmSnow{to{transform:translateY(110vh) rotate(200deg)}}
#mm-clap{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);z-index:30;pointer-events:none;font:700 clamp(30px,6vw,56px)/1 var(--display,system-ui);color:#ffd36b;text-shadow:0 0 14px #f0b33a,0 3px 0 #8f6414;animation:mmClap 1.6s ease-out forwards}
@keyframes mmClap{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%)}}
.mm-card .mm-q{font-size:16px;line-height:1.55;margin:4px 0 8px}
.mm-card details{margin:6px 0;padding:6px 10px;border-radius:8px;background:#ffffff10}
.mm-card .mm-ex{border-left:3px solid #f0b33a;padding:6px 10px;margin:8px 0;background:#f0b33a14;border-radius:6px;font-size:13px;line-height:1.5}
.mm-card .mm-dict{display:grid;gap:6px;max-height:48vh;overflow:auto;margin-top:6px}
.mm-card .mm-dict div{border:1px solid var(--line,#3a4b5c);border-radius:8px;padding:6px 9px;font-size:13px;line-height:1.45}
.mm-card .mm-dict div.no{opacity:.5}
@media (prefers-reduced-motion:reduce){#mm-frost,#mm-frost i,#mm-clap{animation-duration:.01s}}`;document.head.appendChild(s);}
function frost(){css();const old=document.getElementById("mm-frost");if(old)old.remove();const d=document.createElement("div");d.id="mm-frost";d.setAttribute("aria-hidden","true");
  d.innerHTML="<b>썰렁~</b>"+Array.from({length:22},()=>`<i style="left:${(rr()*100).toFixed(1)}%;animation-delay:${(rr()*0.8).toFixed(2)}s;font-size:${12+Math.floor(rr()*16)}px">❄</i>`).join("");
  document.body.appendChild(d);setTimeout(()=>d.remove(),2400);}
function clap(txt){css();const old=document.getElementById("mm-clap");if(old)old.remove();const d=document.createElement("div");d.id="mm-clap";d.setAttribute("aria-hidden","true");d.textContent=txt||"👏 바둠츠!";document.body.appendChild(d);setTimeout(()=>d.remove(),1700);}

/* ───────── 장소 판정 ───────── */
const PL={jaha:{area:"자하연",r:42},lib:{key:"LIB"},su:{key:"SU",r:35},budle:{area:"버들골",r:55},gate:{poi:"^(서울대정문|서울대학교 정문)$",r:35},
  e301:{dong:"301",r:90},e302:{dong:"302",r:90},fall:{area:"공대폭포",r:50}};
function at(k){try{const L=window.Legends;if(!L||!L.place)return false;const p=L.place(PL[k]);return !!p&&L.atPlace(p);}catch(e){return false;}}
function placeNow(){if(!G)return "any";const P=G.P;if(P.riding)return "stop";
  if(!P.inside)for(const s of (G.STOPS||[]))if(Math.hypot(P.x-s.c[0],P.z-s.c[1])<14)return "stop";
  if(at("jaha"))return "jaha";if(at("lib"))return "lib";if(at("su"))return "su";if(at("budle"))return "budle";if(at("gate"))return "gate";
  if(at("e301")||at("e302")||at("fall"))return "eng";return "any";}
function season(){try{return Legends.season();}catch(e){return "autumn";}}
function lineOk(l){if(!l[2])return true;const m=new Date().getMonth()+1;if(l[2]==="cold")return season()==="winter"||m>=11||m<=2;if(l[2]==="spring")return season()==="spring";return true;}
function heard(id){if(!M[id])return;if(!S.heard[id]){S.heard[id]=DAY()+1;save();const n=Object.keys(S.heard).length;
  if(G){if(n===10)G.badge("meme10","밈 사전 10쪽");if(n===25)G.badge("meme25","밈 사전 25쪽");if(n===Object.keys(M).length){G.badge("memeall","밈 사전 완성");title("밈 박사");}}}}
/* 지금 장소에 맞는 밈 한 줄: forTalk=false면 잡담 규칙(같은 밈·같은 줄 하루 한 번) */
function pickLine(forTalk){dayCheck();const pl=placeNow();const pools=pl==="any"?[LINES.any]:[LINES[pl],LINES[pl],LINES.any];
  const cand=[];for(const pool of pools)for(const l of pool){const lk=l[0]+"|"+l[1];if(S.usedL[lk]||!lineOk(l))continue;if(!forTalk&&S.usedM[l[0]])continue;cand.push(l);}
  if(!cand.length)return null;const l=pk(cand);S.usedL[l[0]+"|"+l[1]]=1;S.usedM[l[0]]=1;save();heard(l[0]);return l;}

/* ───────── NPC 잡담 (RPG.chatter 고리 한 겹) ───────── */
let lastChat=0;
function chatter(near){if(EN||!G||!near||!near.length)return false;const now=performance.now();if(now-lastChat<40000||rr()>0.3)return false;
  const P=G.P;const n=near.filter(x=>x.vis&&!x.isCat&&x.obj).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];if(!n||Math.hypot(n.x-P.x,n.z-P.z)>40)return false;
  const l=pickLine(false);if(!l)return false;lastChat=now;try{G.say(n,l[1]);}catch(e){return false;}return true;}
(function(){const prev=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};const base=()=>prev&&prev.get?prev.get():baseVal;
  const MINE={chatter(near){return chatter(near)?true:undefined;}};
  const px=new Proxy({},{get(t,k){if(k in MINE)return (...a)=>{let r;try{r=MINE[k](...a);}catch(e){console.warn("[memes] "+k,e);}if(r===true)return true;const f=base()[k];return f?f(...a):undefined;};return base()[k];},
    set(t,k,v){base()[k]=v;return true;},has(t,k){return k in MINE||k in base();}});
  try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prev&&prev.set)prev.set(v);else baseVal=v||{};}});}catch(e){}})();

/* ───────── NPC 대화 카드: "요즘 유행어 뭐예요?" (RPG.talk 고리, npc-mind가 대화 카드를 만들 때 부른다) ───────── */
function exHTML(id){const m=M[id];return m?`<div class="mm-ex"><b>📖 ${E(m.n)}</b> (${E(m.y)})<br>${E(m.w)}</div>`:"";}
function memeTalk(n){css();const l=pickLine(true);const nm=n&&n.name||"학생";
  if(!l){G.cardOpen(nm,"요즘 밈 강의",`<div class="mm-card"><p class="mm-q">"오늘 아는 밈은 다 말했어요. 내일 또 물어봐요. 밈도 하루 숙성이 필요하거든요."</p></div>`);G.act("📖 밈 사전",dictCard);G.act("닫기",G.closeCard,true);return;}
  S.talkN++;save();if(S.talkN===10&&G)G.badge("meme_talk","밈 수집가");
  const tail=pk(["(뿌듯한 표정)","…모르면 언크(아재)래요.","이거 모르면 간첩.","요즘 다들 이거 써요.","(혼자 웃는다)"]);
  G.cardOpen(nm,"요즘 밈 강의",`<div class="mm-card"><p class="mm-q">"${E(l[1])}" ${E(tail)}</p>${exHTML(l[0])}</div>`);
  G.act("하나 더!",()=>memeTalk(n),true);G.act("📖 밈 사전",dictCard);G.act("닫기",G.closeCard);
  try{if(n&&n.vis)G.say(n,l[1]);}catch(e){}}
function hookTalk(){const R=window.RPG;if(!R)return false;const prevTalk=R.talk;
  R.talk=function(n,...a){let r;if(prevTalk){try{r=prevTalk.call(this,n,...a);}catch(e){console.warn("RPG talk",e);}}
    try{if(G&&n&&!n.isCat&&n!==PROF&&n.name)G.act("🤣 요즘 유행어 뭐예요?",()=>memeTalk(n));}catch(e){}return r;};return true;}

/* ───────── 밈 사전 ───────── */
function dictCard(){css();const ids=Object.keys(M);const got=ids.filter(k=>S.heard[k]);
  const yr=k=>parseInt(M[k].y,10)||0;const sorted=ids.slice().sort((a,b)=>(!!S.heard[b]-!!S.heard[a])||yr(b)-yr(a));
  G.cardOpen("📖 관악 밈 사전",`${got.length}/${ids.length}개 수집`,`<div class="mm-card"><p class="note">NPC 잡담, '요즘 유행어' 대화, 밈 사건과 이스터에그에서 들은 밈이 모여요.</p><div class="mm-dict">${sorted.map(k=>S.heard[k]?`<div><b>${E(M[k].n)}</b> <small>(${E(M[k].y)})</small><br>${E(M[k].w)}</div>`:`<div class="no">??? <small>(${E(M[k].y)})</small></div>`).join("")}</div></div>`);
  G.act("닫기",G.closeCard,true);}
function syncHeard(){try{const L=window.Legends;if(!L||!L.S)return;for(const id in EVM){const raw=id.replace(/^lg_/,"");if((L.S.events&&L.S.events[raw])||(L.S.eggs&&L.S.eggs[raw])||(L.S.done&&L.S.done[raw]))heard(EVM[id]);}}catch(e){}}

/* ───────── 아재 교수 ───────── */
let PROF=null;// {obj, x, z, slot, bub, bubT}
function title(t){try{const s=X&&X._story;if(s&&s.S){if(!s.S.titles.includes(t))s.S.titles.push(t);s.S.title=t;}}catch(e){}if(G)G.toast("칭호 획득: "+t);try{window.__audio&&__audio.play("badge");}catch(e){}}
function giveItem(id){try{const I=X._.ITEMS;if(!I[id])I[id]=PACK.items[id];X._.give(id);return true;}catch(e){return false;}}
const outward=(b,m)=>{const d=G.NODES&&b.door!=null?G.NODES[b.door]:null;if(!d)return [b.c[0]+m,b.c[1]+m];const vx=d[0]-b.c[0],vz=d[1]-b.c[1],L=Math.hypot(vx,vz)||1;return [d[0]+vx/L*m,d[1]+vz/L*m];};
function spot(slot){try{
  if(slot==="gate"){const s=(G.STOPS||[]).find(x=>/정문/.test(x.name))||{c:G.GATE};return [s.c[0]+4,s.c[1]+3];}
  if(slot==="su"&&G.SU)return outward(G.SU,5);
  if(slot==="jaha"&&G.JAHA&&G.JAHA.p){const p=G.JAHA.p;const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;const v=p[0],vx=v[0]-cx,vz=v[1]-cz,L=Math.hypot(vx,vz)||1;return [v[0]+vx/L*3,v[1]+vz/L*3];}
  if(slot==="lib"&&G.LIB)return outward(G.LIB,5);}catch(e){}return null;}
const SLOT_NAME={gate:"정문 셔틀 정류장",su:"학생회관 앞",jaha:"자하연",lib:"중앙도서관 앞"};
function slotNow(){const h=G.hourOf();return h>=8&&h<11?"gate":h>=11&&h<14?"su":h>=14&&h<17?"jaha":h>=17&&h<21?"lib":null;}
function mkProf(){const o=G.person("#b48a5a");
  try{const A=window.ASSETS;if(A&&A.ready&&A.makePerson){const old=o.children.filter(c=>c.isMesh&&c.position.y>0.3&&c.position.y<1.6);for(const c of old)o.remove(c);const m=A.makePerson("prof");m.scale.multiplyScalar(1/o.scale.x);o.add(m);}}catch(e){}
  // 학사모 대신 뿔테 안경 대용: 머리 위 작은 '개그 전구'
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.16,10,8),new THREE.MeshBasicMaterial({color:"#ffe27a"}));bulb.position.y=2.45/o.scale.y;o.add(bulb);
  if(G.makeLabel){const t=G.makeLabel("아재 교수 (E)");t.scale.multiplyScalar(0.32/o.scale.x);t.position.y=2.9/o.scale.y;o.add(t);}
  o.visible=false;G.scene.add(o);PROF={obj:o,bulb,x:0,z:0,slot:null,bub:null,bubT:0,nextBub:0};}
function profBubble(txt){if(!PROF||!G.makeLabel)return;const o=PROF.obj;if(PROF.bub){o.remove(PROF.bub);try{PROF.bub.material.map.dispose();PROF.bub.material.dispose();}catch(e){}}
  const s=G.makeLabel(txt);s.scale.multiplyScalar(0.45/o.scale.x);s.position.y=3.5/o.scale.y;o.add(s);PROF.bub=s;PROF.bubT=5;}
function profFrame(rdt){if(!PROF){try{mkProf();}catch(e){console.warn("[memes] prof",e);return;}}
  const P=G.P,sl=slotNow();if(sl!==PROF.slot){PROF.slot=sl;if(sl){const sp=spot(sl);if(sp){let [x,z]=sp;try{if(G.buildingAt&&G.buildingAt(x,z,1)){const f=G.freeSpot(x,z,x+1,z);x=f[0];z=f[1];}}catch(e){}PROF.x=x;PROF.z=z;}else PROF.slot=null;}}
  const o=PROF.obj;const d=Math.hypot(P.x-PROF.x,P.z-PROF.z);o.visible=!!PROF.slot&&!P.inside&&d<220;if(!o.visible)return;
  const t=performance.now();o.position.set(PROF.x,G.hAt(PROF.x,PROF.z)+Math.abs(Math.sin(t/420))*0.05,PROF.z);o.rotation.y=Math.atan2(P.x-PROF.x,P.z-PROF.z);
  PROF.bulb.material.color.set((t%2400)<1200?"#ffe27a":"#fff6c9");
  if(PROF.bub){PROF.bubT-=rdt||0.016;if(PROF.bubT<=0){o.remove(PROF.bub);try{PROF.bub.material.map.dispose();PROF.bub.material.dispose();}catch(e){}PROF.bub=null;}}
  if(!EN&&d<22&&t>PROF.nextBub){PROF.nextBub=t+28000+rr()*12000;const day=DAY();const k=hashS("j"+day+":"+Math.floor(t/30000))%JOKES.length;profBubble(rr()<0.5?pk(PROF_BUB):JOKES[k][0]);}}
const nearProf=()=>!!(PROF&&PROF.obj.visible&&!G.P.inside&&!G.P.riding&&Math.hypot(G.P.x-PROF.x,G.P.z-PROF.z)<5);

function jokeOfDay(){const d=DAY();const used=S.seenJ[d]||[];const order=[];for(let i=0;i<JOKES.length;i++)order.push(i);
  order.sort((a,b)=>hashS(d+":"+a)-hashS(d+":"+b));const i=order.find(x=>!used.includes(x));return i==null?null:i;}
function markJoke(i){const d=DAY();for(const k in S.seenJ)if(+k<d-2)delete S.seenJ[k];(S.seenJ[d]=S.seenJ[d]||[]).push(i);save();}
function quizIdx(){const d=DAY();return hashS("quiz:"+d)%JOKES.length;}
function profCard(){css();dayCheck();const d=DAY();const q=S.quiz[d];
  const told=(S.seenJ[d]||[]).length;let jHtml="";
  if(told<3){const i=jokeOfDay();if(i!=null&&i!==quizIdx()){markJoke(i);const j=JOKES[i];jHtml=`<p class="mm-q">"자, 오늘의 개그. <b>${E(j[0])}</b>"</p><details><summary>정답 보기</summary><p><b>${E(j[1])}</b>! …허허.</p></details>`;}}
  else jHtml=`<p class="mm-q">"오늘 개그 재고는 다 떨어졌네. 내일 신선한 걸로 들여오지. 개그도 제철이 있거든."</p>`;
  const sub=`썰렁학과(가상) · ${SLOT_NAME[PROF&&PROF.slot]||"캠퍼스"} · 퀴즈 ${S.qok}/${S.qn} 정답`;
  G.cardOpen("🎓 "+PROF_NAME,sub,`<div class="mm-card"><p>"${E(pk(PROF_HI))}"</p>${jHtml}<p class="note">${q?(q.ok?"오늘 퀴즈: 정답! 내일 또 오게.":"오늘 퀴즈: 썰렁… 내일 설욕하게."):"하루 한 번 아재개그 퀴즈. 맞히면 소소한 상품!"}${S.streak>1?` · 연속 정답 ${S.streak}일`:""}</p></div>`);
  if(!q)G.act("🎯 오늘의 퀴즈",quizCard,true);
  if(told<3)G.act("😆 하나 더",profCard,!!q);
  G.act("📖 밈 사전",dictCard);G.act("닫기",G.closeCard);
  try{window.__audio&&__audio.play("open");}catch(e){}}
function quizCard(){css();const d=DAY();if(S.quiz[d]){profCard();return;}const j=JOKES[quizIdx()];
  const opts=[[j[1],true],[j[2],false],[j[3],false]].sort((a,b)=>hashS(d+a[0])-hashS(d+b[0]));
  G.cardOpen("🎯 아재 교수의 퀴즈","하루 한 번 · 맞히면 경험치·관악페이",`<div class="mm-card"><p class="mm-q"><b>Q.</b> ${E(j[0])}</p><p class="note">썰렁해도 웃어 주는 게 예의일세.</p></div>`);
  for(const [lbl,ok] of opts)G.act(lbl,()=>answer(ok,j));}
function answer(ok,j){const d=DAY();S.quiz[d]={ok};S.qn++;for(const k in S.quiz)if(+k<d-7)delete S.quiz[k];
  let extra="";
  if(ok){S.qok++;S.streak=(S.lastOk===d-1?S.streak:0)+1;S.lastOk=d;rimshot();clap("👏 바둠츠!");
    try{const R=window.RPG&&window.RPG._;R&&R.xp&&R.xp(25,"아재개그 퀴즈");}catch(e){}G.P.pay=(G.P.pay|0)+1000;
    if(S.qok===1)G.badge("ajae1","아재개그 첫 정답");if(S.qok===3)title("아재개그 청강생");if(S.qok===7){title("아재력 만렙");if(giveItem("mm_trophy"))extra="<p>🏆 아재개그 트로피를 받았다!</p>";}if(S.qok===15)title("썰렁학과 명예교수");
    if(S.streak===3)G.post("관악당봇","누군가 아재 교수 퀴즈 3일 연속 정답. 아재력 폼 미쳤다");
    profBubble("정답! 레게노!");}
  else{S.streak=0;chillSnd();frost();try{const R=window.RPG&&window.RPG._;R&&R.st&&R.st(-2);}catch(e){}profBubble("…(귀뚜라미)");}
  save();
  G.cardOpen(ok?"👏 정답!":"🥶 썰렁…","아재 교수의 퀴즈",`<div class="mm-card"><p class="mm-q"><b>Q.</b> ${E(j[0])}<br><b>A.</b> ${E(j[1])}</p><p>"${E(pk(ok?OK_LINE:NO_LINE))}"</p>${extra}<p class="note">${ok?"경험치 +25 · 관악페이 +1,000원":"체온(체력) −2 · 내일 또 도전!"}</p></div>`);
  G.act("계속",profCard,true);G.act("닫기",G.closeCard);}

/* ───────── 연결 ───────── */
let wired=false;
function wire(){X=window.RPGX;G=window.__g;
  if(!X||!X._||!G||!G.scene||!G.P||!G.cardOpen||!window.RPG||!window.RPG._||!window.THREE){setTimeout(wire,120);return;}
  if(wired)return;wired=true;
  for(const k in PACK.items)if(X._.ITEMS&&!X._.ITEMS[k])X._.ITEMS[k]=PACK.items[k];
  hookTalk();
  const bf=X.frame,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{profFrame(a[0]);}catch(e){}return r;};
  X.interact=(...a)=>{if(nearProf()){profCard();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(nearProf())return `<kbd>E</kbd> 아재 교수와 이야기${S.quiz[DAY()]?"":" · 오늘의 퀴즈!"}`;return bh?bh(h,...a):undefined;};
  setInterval(()=>{dayCheck();syncHeard();},5000);}
wire();

window.Memes={get S(){return S;},M,LINES,JOKES,BOARD,GAGS,PACK,get prof(){return PROF;},placeNow,pickLine,dict:dictCard,quiz:quizCard,profCard,memeTalk,
  say(n){const l=pickLine(false);if(l&&G&&n)G.say(n,l[1]);return l;},count:()=>({memes:Object.keys(M).length,lines:nLines,jokes:JOKES.length,events:PACK.events.length,eggs:PACK.eggs.length,board:BOARD.length,gags:GAGS.length}),
  reset(){S=S0();save();}};
})();
