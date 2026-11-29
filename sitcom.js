/* 관악 시트콤 (sitcom.js) window.Sitcom
   길을 걷다 보면 가상 고정 캐스트 여섯 명 사이에 벌어지는 짧은 코미디 장면을 우연히 목격한다. play-kit.js 다음에 붙는다.
   - 캐스트(가상 인물): 한결(공대 3학년 계획러), 도담(경영대 과대, 단톡방과 정산의 지배자), 나래(인문대 새내기, 뭐든 믿는다),
     준표(자연대 대학원생, 만성 피로), 소이(음대 2학년, 모든 일을 공연으로), 박 교수님(교양 교수, 의외로 허당).
   - 에피소드 42개: 연작 넷(알람 전쟁 3부, 4조 단톡방 3부, 소이의 장기자랑 3부, 박 교수님의 비밀 3부), 단편 29개, 시즌 피날레(연작 넷을 다 보면).
     장면마다 선택 2~3개, 고르는 대로 다른(대개 반전) 결말. 결말을 모으는 도감.
   - 만나는 법: 밖을 걷다가 가끔(실제 몇 분에 한 번, 하루 6편까지) 화면 위에 '저쪽이 시끌시끌하다'가 뜬다. E 또는 눌러서 구경.
     장소(학생회관, 중앙도서관, 기숙사, 자하연, 공대, 정류장, 어디서나)에 맞는 에피소드가 먼저 나온다. 도감에서 본 에피소드를 다시 보고 다른 결말을 찾을 수 있다.
   - 캐스트 호감: 결말마다 누군가의 호감이 오른다. 도감에 캐스트 소개와 호감.
   - 하루 상한: Balance "sitcom"(XP 140, 인맥 8). 새 결말마다 작은 보상. 저장 gwanak-sitcom-v1 + RPGSave ext.sitcom. 점수 sitcom_endings(모은 결말 수).
   - 자동 테스트(navigator.webdriver)에서는 저절로 뜨지 않는다.
   API: window.Sitcom = {open, play(id), choose(id,i), EPS, CAST, S, eligible(at), placeTag(), trigger(force)} */
(function(){
"use strict";
if(window.Sitcom)return;
const K=window.PlayKit;if(!K){console.warn("sitcom.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver;
K.cap("sitcom",{label:L("시트콤","Sitcom"),xp:140,money:5000,rep:8,free:4});
const CAST={
 hg:{n:L("한결","Hangyeol"),ic:"📐",d:L("공대 3학년. 인생을 엑셀로 관리한다. 알람은 다섯 개.","Engineering junior. Runs his life on spreadsheets. Five alarms.")},
 dd:{n:L("도담","Dodam"),ic:"📣",d:L("경영대 2학년 과대. 단톡방을 만들고 정산을 끝낸다. 1원도 놓치지 않는다.","Business sophomore and class rep. Starts the group chats, settles the bills to the last won.")},
 nr:{n:L("나래","Narae"),ic:"🌱",d:L("인문대 새내기. 들은 건 다 믿고, 모르는 건 다 해 본다.","Humanities freshman. Believes everything she hears, tries everything she doesn't know.")},
 jp:{n:L("준표","Junpyo"),ic:"☕",d:L("자연대 대학원생. 새벽 다섯 시에 퇴근한다. 한 줄로 말한다.","Natural sciences grad student. Clocks out at 5 am. Speaks in one-liners.")},
 si:{n:L("소이","Soi"),ic:"🎭",d:L("음대 2학년. 모든 일을 공연으로 만든다. 인터미션은 필수.","Music sophomore. Turns everything into a performance. Intermission required.")},
 pf:{n:L("박 교수님","Prof. Park"),ic:"🎓",d:L("교양 '생활 속 과학' 담당. 강의는 명강, 일상은 허당.","Teaches the gen-ed 'Science in Everyday Life'. Brilliant lecturer, clumsy human.")}};
const ARCS={A:{n:L("알람 전쟁","The Alarm War")},B:{n:L("4조 단톡방","Group 4 Chat")},C:{n:L("소이의 장기자랑","Soi's Talent Show")},D:{n:L("박 교수님의 비밀","Prof. Park's Secret")}};
/* 에피소드: id, arc, part, at, title, lines [[누가|null, 대사]], q, choices [[고르기, 결말, 호감 오르는 캐스트]] */
const EPS=[];
const ep=(id,arc,part,at,t,lines,q,c)=>EPS.push({id,arc,part,at,t,lines,q,c});
/* ── 연작 A: 알람 전쟁 ── */
ep("a1","A",1,"dorm",L("알람 전쟁 1부: 선전포고","Alarm War, Part 1: Declaration"),[
 [null,L("새벽 6시, 기숙사. 한결의 알람이 울린다. 5분 뒤 또, 5분 뒤 또.","6 am in the dorm. Hangyeol's alarm rings. Again five minutes later. And again.")],
 ["jp",L("한결아. 나 다섯 시에 들어왔어. 알람이 다섯 개인 이유를 논문 초록으로 설명해 봐.","Hangyeol. I got in at five. Explain why you have five alarms, in abstract format.")],
 ["hg",L("첫 번째는 기상, 두 번째는 기상 확인, 세 번째는...","The first is to wake up, the second confirms I'm awake, the third...")],
 ["jp",L("세 번째에서 내가 깨.","The third is where I wake up.")]],
 L("두 룸메이트 사이에 끼었다.","You're stuck between two roommates."),[
 [L("'진동으로 바꾸면 되잖아'","'Just switch it to vibrate'"),L("다음 날 아침, 진동 알람이 책상 위에서 춤을 추다 떨어져 준표 이마에 정확히 착지했다. 전쟁은 커졌다.","Next morning the vibrating phone danced off the desk and landed squarely on Junpyo's forehead. The war escalated."),"jp"],
 [L("준표 편: '알람 하나로 줄여'","Side with Junpyo: 'Cut it to one alarm'"),L("한결은 알람을 하나로 줄였다. 대신 그 하나가 40분짜리 교향곡이었다.","Hangyeol cut it to one alarm. That one alarm was a 40-minute symphony."),"hg"],
 [L("조용히 방을 빠져나온다","Quietly slip out"),L("복도까지 세 번째 알람이 들린다. 옆방 문이 열리고, 옆방 사람과 같이 벽시계를 본다. 6시 10분.","You can hear the third alarm in the hallway. The neighbor's door opens and you both stare at the wall clock. 6:10."),"nr"]]);
ep("a2","A",2,"dorm",L("알람 전쟁 2부: 반격","Alarm War, Part 2: Counterattack"),[
 [null,L("새벽 3시. 준표의 휴대폰에서 '세포 배양 확인' 알림이 15분마다 울린다.","3 am. Junpyo's phone pings 'check cell culture' every fifteen minutes.")],
 ["hg",L("이건 반칙이야.","That's a foul.")],
 ["jp",L("세포는 주말이 없어. 이제 너도 없어.","Cells don't get weekends. Now neither do you.")]],
 L("평화를 위해 뭘 할까?","What do you do for peace?"),[
 [L("둘에게 귀마개를 선물한다","Gift them both earplugs"),L("둘 다 귀마개를 꼈다. 그날 아무도 알람을 못 들었고, 한결은 1교시에, 준표는 랩미팅에 늦었다. 처음으로 같은 편이 됐다.","They both wore earplugs. Nobody heard anything; Hangyeol missed first period and Junpyo missed lab meeting. For the first time, they were on the same side."),"jp"],
 [L("한결식으로 알람 시간표를 엑셀로","Make an alarm schedule spreadsheet, Hangyeol style"),L("한결은 감동해 시트를 세 개 더 만들었다. 준표는 '피벗 테이블'이라는 말을 듣는 순간 잠들었다. 효과는 있었다.","Hangyeol was moved and made three more sheets. Junpyo fell asleep the moment he heard 'pivot table'. It worked."),"hg"],
 [L("사감님께 이른다","Report it to the dorm supervisor"),L("사감님은 둘의 알람을 들어 보더니, 자기 알람이 더 시끄럽다며 들려주셨다. 소방 훈련 사이렌이었다. 셋 다 웃었다.","The supervisor listened to both alarms, then proudly played his own, louder one. It was a fire drill siren. All three of you laughed."),"pf"]]);
ep("a3","A",3,"dorm",L("알람 전쟁 3부: 다섯 번째 알람","Alarm War, Part 3: The Fifth Alarm"),[
 [null,L("한결이 MT를 간 날. 처음으로 조용한 아침. 준표는 랩미팅에 지각했다.","The day Hangyeol is away on a retreat. The first quiet morning. Junpyo is late for lab meeting.")],
 ["jp",L("...알람이 없으니까 못 일어났어.","...No alarms, so I didn't wake up.")],
 ["nr",L("어? 한결 선배 알람 다섯 개 중에 세 개가 준표 선배 랩미팅 시간이던데요? 메모에 '준표 깨우기'라고 써 있었어요.","Huh? Three of Hangyeol's five alarms were set for your lab meeting. The label said 'wake Junpyo'.")]],
 L("준표가 멍하니 서 있다.","Junpyo just stands there."),[
 [L("'고맙다고 해요'","'Tell him thanks'"),L("준표는 '고마워'를 쓰다 지우고 '알람 소리 좀 바꿔'라고 보냈다. 한결은 알아들었다. 다음 날 알람은 새소리였다.","Junpyo typed 'thank you', deleted it, and sent 'change your alarm sound'. Hangyeol understood. The next alarm was birdsong."),"jp"],
 [L("'이제 선배가 깨워 줘요'","'Now you wake him up'"),L("그날부터 준표는 새벽 다섯 시에 들어오며 한결의 알람을 대신 꺼 준다. 한결은 대학 와서 처음 늦잠을 잤고, 처음으로 행복해 보였다.","From then on Junpyo comes home at five and turns off Hangyeol's alarms for him. Hangyeol overslept for the first time in college, and looked happy for the first time too."),"hg"]]);
/* ── 연작 B: 4조 단톡방 ── */
ep("b1","B",1,"su",L("4조 단톡방 1부: 읽음","Group 4 Chat, Part 1: Read"),[
 ["dd",L("자, 4조 역할 정합시다! 의견 주세요!","Okay Group 4, let's split roles! Opinions please!")],
 [null,L("읽음 숫자가 하나 줄어든다. 답은 없다.","The unread count drops by one. No reply.")],
 ["hg",L("나래 씨가 읽었는데 답이 없네.","Narae read it but didn't answer.")],
 ["nr",L("(바로 옆자리에서) 아, 읽으면 동의한 걸로 되는 줄 알았어요!","(sitting right there) Oh, I thought reading it counted as agreeing!")]],
 L("단톡방이 술렁인다.","The chat stirs."),[
 [L("나래에게 단톡 예절을 알려 준다","Teach Narae chat manners"),L("나래는 그날 밤 모든 메시지에 '네!'를 달았다. 공지에도, 사진에도, 도담이 실수로 보낸 '자니?'에도.","That night Narae replied 'Yes!' to every message. The notice, the photos, and the 'u up?' Dodam sent by mistake."),"nr"],
 [L("투표 기능을 쓰자고 한다","Suggest using a poll"),L("투표 결과: 발표 한결 1표, 자료 조사 한결 1표, PPT 한결 1표. 투표한 사람이 한결뿐이었다.","Poll results: presenting, Hangyeol 1 vote. Research, Hangyeol 1 vote. Slides, Hangyeol 1 vote. Only Hangyeol voted."),"hg"],
 [L("만나서 정하자고 한다","Suggest meeting in person"),L("넷이 학생회관에 모였다. 역할 정하기 10분, 점심 메뉴 정하기 50분.","Four of them met at the Student Center. Ten minutes to split roles, fifty to pick lunch."),"dd"]]);
ep("b2","B",2,"lib",L("4조 단톡방 2부: 다섯 번째 조원","Group 4 Chat, Part 2: The Fifth Member"),[
 [null,L("마감 전날 밤, 중앙도서관 스터디룸.","The night before the deadline, a Central Library study room.")],
 ["dd",L("다섯 번째 조원 '수강생 J'는 끝까지 안 나오네.","Our fifth member, 'Student J', never showed up.")],
 [null,L("문이 열린다. 준표가 커피 다섯 잔을 들고 서 있다.","The door opens. Junpyo stands there holding five coffees.")],
 ["jp",L("...졸업 요건에 학부 교양이 하나 빠져 있었어.","...Turns out I was missing one undergrad gen-ed for graduation.")]],
 L("모두 준표를 쳐다본다.","Everyone stares at Junpyo."),[
 [L("'대학원생이 왜 여기 있어요?'","'Why is a grad student here?'"),L("준표는 대답 대신 통계 파트를 20분 만에 끝냈다. 4조는 그를 '수강생 J'가 아니라 '보물 J'라고 불렀다.","Instead of answering, Junpyo finished the stats section in twenty minutes. Group 4 renamed him from 'Student J' to 'Treasure J'."),"jp"],
 [L("커피부터 받는다","Take a coffee first"),L("다섯 잔 모두 샷이 네 개였다. 4조는 그날 밤 PPT를 끝냈고, 남은 힘으로 각자 방 청소까지 했다.","All five had four shots each. Group 4 finished the slides that night and used the leftover energy to clean their rooms."),"dd"]]);
ep("b3","B",3,"lib",L("4조 단톡방 3부: 응답 없음","Group 4 Chat, Part 3: Not Responding"),[
 [null,L("발표 3분째. 화면이 '응답 없음'에서 멈춘다. 한결의 손이 떨린다.","Three minutes into the presentation, the screen freezes on 'Not Responding'. Hangyeol's hands shake.")],
 ["nr",L("다음 슬라이드는 제가 몸으로 보여 드릴게요!","I'll act out the next slide!")]],
 L("강의실이 숨을 죽인다.","The lecture hall holds its breath."),[
 [L("박수로 나래의 박자를 맞춘다","Clap along to Narae's rhythm"),L("강의실 전체가 박자를 맞췄다. 교수님 평가: '청중 참여 만점.' 슬라이드는 끝까지 안 켜졌다.","The whole room clapped along. Professor's note: 'Audience engagement, full marks.' The slides never came back."),"nr"],
 [L("노트북을 다시 켠다","Reboot the laptop"),L("화면에 '업데이트 중 1/37'. 도담이 그 37분 동안 질의응답을 먼저 받았다. 질문이 정확히 37개 나왔다.","The screen said 'Updating 1/37'. Dodam ran Q and A for those 37 minutes. Exactly 37 questions came in."),"dd"],
 [L("한결에게 종이 출력본을 건넨다","Hand Hangyeol the printout"),L("출력본을 읽던 한결은 감정이 북받쳐 결론을 시처럼 낭독했다. 맨 뒷줄에서 소이가 기립 박수를 쳤다. 소이는 이 수업을 듣지 않는다.","Reading the printout, Hangyeol got emotional and recited the conclusion like poetry. Soi gave a standing ovation from the back row. Soi isn't in this class."),"hg"]]);
/* ── 연작 C: 소이의 장기자랑 ── */
ep("c1","C",1,"su",L("소이의 장기자랑 1부: 15분","Soi's Talent Show, Part 1: Fifteen Minutes"),[
 ["si",L("MT 장기자랑, 15분짜리 뮤지컬로 준비했어요. 1막, 2막, 인터미션.","For the retreat talent show I've prepared a fifteen-minute musical. Act one, act two, intermission.")],
 ["dd",L("팀당 3분이야.","Three minutes per team.")],
 ["si",L("그럼 인터미션을 빼죠.","Then we'll cut the intermission.")]],
 L("도담이 당신을 본다. 결정을 넘긴 눈빛이다.","Dodam looks at you, clearly passing the decision."),[
 [L("'3분 하이라이트로 줄이자'","'Cut it to a three-minute highlight'"),L("소이는 15분을 3분에 담았다. 대사는 다섯 배 빨라졌고, 나래 혼자 열두 역할을 맡았다.","Soi packed fifteen minutes into three. The lines went five times faster, and Narae played twelve roles alone."),"si"],
 [L("'15분 다 하자'","'Do all fifteen'"),L("도담이 다른 팀 시간을 1분씩 사서 '소이 특별 무대'를 만들었다. 대가로 도담은 모든 팀의 회식 정산을 맡았다. 표정이 밝았다.","Dodam bought a minute from every other team to make 'Soi's Special Stage'. In exchange he took over every team's dinner bill. He looked thrilled."),"dd"]]);
ep("c2","C",2,"su",L("소이의 장기자랑 2부: 나무 3","Soi's Talent Show, Part 2: Tree Number Three"),[
 [null,L("학생회관 동아리방 리허설. 나래는 '나무 3' 역이다.","Rehearsal in a Student Center club room. Narae is 'Tree #3'.")],
 ["nr",L("나무 3은 왜 흔들려요?","Why does Tree #3 sway?")],
 ["si",L("바람 때문이지.","Because of the wind.")],
 ["nr",L("그럼 바람 역은 누가 해요?","Then who plays the wind?")],
 [null,L("정적.","Silence.")]],
 L("모두가 당신을 본다.","Everyone looks at you."),[
 [L("바람 역을 맡는다","Play the wind"),L("당신은 3분 내내 무대 끝에서 끝으로 뛰었다. 박수는 나무 3이 받았다. 바람은 원래 보이지 않는다.","You ran from one end of the stage to the other for three straight minutes. Tree #3 got the applause. Wind is invisible, after all."),"nr"],
 [L("선풍기를 빌려 온다","Borrow an electric fan"),L("선풍기가 소이의 대본을 날려 버렸다. 즉흥으로 바뀐 2막이 원래보다 재밌었다는 평이 돌았다. 소이는 끝까지 인정하지 않았다.","The fan blew Soi's script away. Word was the improvised act two was better than the original. Soi never admitted it."),"si"]]);
ep("c3","C",3,"any",L("소이의 장기자랑 3부: 정전","Soi's Talent Show, Part 3: Blackout"),[
 [null,L("본 무대 직전, 수련원 전기가 나간다. 깜깜한 강당.","Right before the show, the retreat center loses power. A pitch-black hall.")],
 ["si",L("...이건 연출이 아닌데.","...This isn't part of the staging.")]],
 L("어둠 속에서 누군가 당신의 소매를 잡는다. 나래다.","In the dark, someone tugs your sleeve. It's Narae."),[
 [L("'다들 휴대폰 손전등 켜요!'","'Everyone, phone flashlights!'"),L("백 개의 손전등이 무대를 비췄다. 몰래 심사위원으로 온 박 교수님이 1등을 주며 물었다. '조명 감독이 누구죠?'","A hundred flashlights lit the stage. Prof. Park, secretly there as a judge, gave them first place and asked, 'Who's the lighting director?'"),"pf"],
 [L("라디오 드라마로 바꾸자고 한다","Turn it into a radio drama"),L("목소리만으로 15분. 나래의 나무 3은 소리만으로 바람에 흔들렸다. 그게 어떻게 가능했는지 아직 아무도 모른다.","Fifteen minutes, voices only. Narae's Tree #3 swayed in the wind using sound alone. Nobody knows how."),"si"]]);
/* ── 연작 D: 박 교수님의 비밀 ── */
ep("d1","D",1,"lib",L("박 교수님의 비밀 1부: 엘리베이터","Prof. Park's Secret, Part 1: The Elevator"),[
 [null,L("엘리베이터 문이 닫힌다. 안에는 당신과 박 교수님 단둘이.","The elevator doors close. Just you and Prof. Park.")],
 ["pf",L("...학생, 혹시 내 교양 수업 듣나?","...Student, are you in my gen-ed class, by any chance?")],
 [null,L("층수 표시가 유난히 느리다.","The floor display moves unusually slowly.")]],
 L("뭐라고 할까?","What do you say?"),[
 [L("'네! 정말 재밌어요!'","'Yes! It's really fun!'"),L("교수님이 반가워하며 '그럼 지난 시간 내용 요약해 볼까?' 7층에 닿기 전까지 당신은 그럴듯한 세 문장을 지어냈다. 교수님이 '정확해'라고 했다.","Delighted, the professor said, 'Then summarize last class for me?' Before the 7th floor you invented three plausible sentences. He said, 'Exactly right.'"),"pf"],
 [L("'아니요, 그냥 지나가요'","'No, just passing through'"),L("교수님: '다행이다. 나도 요즘 내 수업이 무슨 내용인지 헷갈려서.' 문이 열렸다. 그 말은 무슨 뜻이었을까.","Professor: 'Good. Lately even I'm not sure what my class is about.' The doors opened. What did that mean?"),"pf"],
 [L("조용히 층수만 본다","Silently watch the floor numbers"),L("교수님도 층수만 봤다. 둘 다 내릴 층을 지나쳤다. 1층으로 다시 내려가는 동안, 둘은 동시에 웃음이 터졌다.","He watched the numbers too. You both missed your floor. Riding back down to the lobby, you burst out laughing at the same time."),"pf"]]);
ep("d2","D",2,"any",L("박 교수님의 비밀 2부: 고등어","Prof. Park's Secret, Part 2: Mackerel"),[
 [null,L("밤 11시, 교양 수업 단톡방.","11 pm, the gen-ed class group chat.")],
 ["pf",L("오늘 저녁 고등어 괜찮아?","Mackerel for dinner tonight okay?")],
 [null,L("1분 뒤: (삭제된 메시지입니다)","One minute later: (This message was deleted)")],
 ["dd",L("다들 봤죠? 봤죠?","Everyone saw that, right? Right?")]],
 L("단톡방이 조용해진다. 다들 당신의 반응을 기다린다.","The chat goes quiet, waiting to see what you do."),[
 [L("모른 척 넘어간다","Pretend you didn't see"),L("다음 날 쪽지 시험 1번: '고등어가 등 푸른 생선인 이유를 쓰시오.' 모른 척한 사람만 못 썼다.","Next day's pop quiz, question 1: 'Explain why mackerel are blue-backed fish.' Only those who looked away couldn't answer."),"dd"],
 [L("'고등어 맛있죠!'라고 답장","Reply 'Mackerel is great!'"),L("교수님 답장: '학생도 고등어파군. 가산점 1점.' 그날 밤 단톡방에 고등어 사진이 140장 올라왔다.","Professor's reply: 'A fellow mackerel fan. One bonus point.' That night 140 mackerel photos flooded the chat."),"pf"]]);
ep("d3","D",3,"su",L("박 교수님의 비밀 3부: 별 다섯 개","Prof. Park's Secret, Part 3: Five Stars"),[
 ["nr",L("그 유명한 학식 리뷰 계정 '관악미식회' 주인이 누군지 아세요? 아무도 모른대요.","Do you know who runs that famous cafeteria review account, 'Gwanak Gourmet Club'? Nobody knows.")],
 [null,L("옆 테이블에서 박 교수님이 국을 한 숟갈 뜨더니, 수첩에 별 다섯 개를 조용히 그린다.","At the next table, Prof. Park takes a spoonful of soup and quietly draws five stars in a notebook.")]],
 L("나래는 아직 눈치채지 못했다.","Narae hasn't noticed yet."),[
 [L("교수님께 직접 묻는다","Ask the professor directly"),L("교수님은 수첩을 덮고 말했다. '학생, 내 수업 듣지?' 다음 날 계정에 새 글: '오늘 국물은 어느 학생의 질문만큼 날카로웠다. 별 다섯.'","He closed the notebook and said, 'You're in my class, aren't you?' Next day the account posted: 'Today's broth was as sharp as a certain student's question. Five stars.'"),"pf"],
 [L("비밀을 지켜 준다","Keep the secret"),L("학기 마지막 날 계정의 마지막 글: '이번 학기 가장 맛있던 밥은, 모른 척해 준 어느 학생 덕분에 편히 먹은 밥.'","On the last day of term, the account's final post: 'The best meal this semester was the one I ate in peace, thanks to a student who pretended not to notice.'"),"nr"]]);
/* ── 단편 ── */
ep("s01",null,0,"dorm",L("10시 00분 00초","10:00:00 Sharp"),[
 [null,L("수강신청 1분 전. 한결은 노트북 두 대, 휴대폰 한 대, 서버 시계 창까지 띄웠다.","One minute before course registration. Hangyeol has two laptops, a phone, and a server clock window open.")],
 ["jp",L("(눈을 반쯤 감고) 나도 교양 하나... 아무거나.","(eyes half shut) I need a gen-ed too... anything.")],
 [null,L("10시 00분 00초.","10:00:00.")]],
 L("누구를 도울까?","Who do you help?"),[
 [L("한결을 응원한다","Cheer Hangyeol on"),L("한결은 여섯 과목 중 다섯을 잡았다. 못 잡은 하나를, 반쯤 자던 준표가 클릭 한 번에 잡았다. 한결은 그날 엑셀에 '운'이라는 열을 추가했다.","Hangyeol got five of six classes. The one he missed, a half-asleep Junpyo grabbed in one click. Hangyeol added a column called 'luck' to his spreadsheet."),"hg"],
 [L("준표를 깨운다","Wake Junpyo up"),L("깨어난 준표가 한결의 노트북을 빌려 딱 한 번 클릭하고 다시 잤다. 둘은 그 인기 교양을 나란히 들었고, 준표는 매주 맨 앞에서 졸았다.","Junpyo borrowed a laptop, clicked once, and went back to sleep. They took that popular gen-ed side by side, and Junpyo dozed in the front row every week."),"jp"]]);
ep("s02",null,0,"dorm",L("시험 전날의 대청소","The Night-Before Deep Clean"),[
 [null,L("시험 전날 밤 11시, 나래의 기숙사 방. 책장은 색깔별로 정리돼 있고, 나래는 창틀을 면봉으로 닦고 있다.","11 pm the night before an exam. Narae's books are sorted by color, and she's cleaning the window frame with a cotton swab.")],
 ["nr",L("공부하려면 환경이 중요하잖아요.","Environment matters for studying, you know.")],
 [null,L("교과서는 아직 비닐 포장 그대로다.","Her textbook is still shrink-wrapped.")]],
 L("어떻게 할까?","What do you do?"),[
 [L("교과서 비닐을 뜯어 준다","Tear off the textbook's plastic"),L("비닐을 뜯자 나래가 말했다. '아, 이 비닐 버리려면 분리수거함부터 정리해야겠다.' 새벽 2시, 기숙사 분리수거장이 개관 이래 가장 깨끗해졌다.","Narae looked at the wrapper. 'Oh, I should organize the recycling bins first.' By 2 am the dorm recycling area was the cleanest it had ever been."),"nr"],
 [L("같이 청소한다","Clean with her"),L("둘이 다 치우니 새벽 1시. '이제 공부할 수 있겠다!' 그리고 깨끗한 침대가 너무 아늑해서 나래는 바로 잠들었다. 시험은 B+, 방은 A+.","Done by 1 am. 'Now I can study!' The freshly made bed was too cozy, and she fell asleep instantly. Exam: B+. Room: A+."),"nr"]]);
ep("s03",null,0,"su",L("특식의 배신","Special of the Day"),[
 [null,L("학생회관 식당 메뉴판: '특식: 수제 함박스테이크'.","Student Center menu board: 'Special: Handmade Hamburg Steak'.")],
 ["dd",L("오늘은 무조건 특식이지.","Today it's the special, no question.")],
 [null,L("20분 줄 선 끝에 받은 건 손바닥 반만 한 동그랑땡 하나.","After a twenty-minute line, he receives one meat patty half the size of his palm.")],
 ["dd",L("...수제는 맞네. 누군가의 손으로 동그랗게.","...Handmade, technically. Someone's hands made it round.")]],
 L("도담이 울 것 같다.","Dodam looks close to tears."),[
 [L("옆줄 일반식을 보여 준다","Point at the regular line"),L("일반식은 제육볶음이었다. 도담은 제육을 바라보며 동그랑땡을 아주 천천히 먹었다. 그날 과 단톡 공지: '특식이라는 이름을 믿지 말 것.'","The regular meal was spicy pork. Dodam ate his patty very slowly while staring at it. That night's class notice: 'Never trust the word special.'"),"dd"],
 [L("동그랑땡을 칭찬한다","Praise the patty"),L("한 입 먹은 도담: '어? 맛은 진짜 함박인데?' 다음 날 그는 친구 여섯을 데려왔다. 그날 특식은 미역국이었다.","Dodam took a bite. 'Wait, it actually tastes like steak.' Next day he brought six friends. The special that day was seaweed soup."),"dd"]]);
ep("s04",null,0,"stop",L("3cm","Three Centimeters"),[
 [null,L("정류장까지 30m. 한결이 전력 질주한다. 셔틀 문이 3cm를 남기고 닫힌다.","Thirty meters to the stop. Hangyeol sprints. The shuttle door shuts with three centimeters to spare.")],
 [null,L("기사님과 눈이 마주친다.","He locks eyes with the driver.")]],
 L("한결이 당신을 돌아본다.","Hangyeol turns to you."),[
 [L("같이 손을 흔들어 문을 열어 달라고","Wave together to get the door opened"),L("기사님이 문을 열어 주셨다. 한결이 타자 기사님이 말했다. '학생, 이거 반대 방향인데.'","The driver opened up. As Hangyeol stepped on, the driver said, 'You know this goes the other way, right?'"),"hg"],
 [L("다음 셔틀을 기다리자고","Suggest waiting for the next one"),L("다음 셔틀은 10초 뒤에 왔다. 텅 비어 있었다. 한결은 맨 앞자리에 앉아, 앞 셔틀을 추월하는 순간을 아주 진지하게 지켜봤다.","The next shuttle came ten seconds later, completely empty. Hangyeol sat up front and gravely watched it overtake the first one."),"hg"]]);
ep("s05",null,0,"any",L("투명한 우산들","Twenty Clear Umbrellas"),[
 [null,L("비 오는 날 인문대 앞 우산꽂이. 나래가 투명 비닐우산 하나를 집는다.","A rainy day at the humanities umbrella stand. Narae picks up a clear plastic umbrella.")],
 ["si",L("그거 내 거야.","That's mine.")],
 ["nr",L("이것도 투명하고 이것도 투명한데요?","This one's clear and that one's clear too, though?")],
 [null,L("우산꽂이에 투명 우산이 스무 개 꽂혀 있다.","There are twenty clear umbrellas in the stand.")]],
 L("판결을 내려 주세요.","Make a ruling."),[
 [L("손잡이에 이름 스티커를 붙이자고","Suggest name stickers on the handles"),L("다음 비 오는 날, 우산꽂이의 스무 개 우산에 전부 '나래' 스티커가 붙어 있었다. 나래가 친절하게 다 붙여 놓았다.","Next rainy day, all twenty umbrellas had 'Narae' stickers. She had kindly labeled them all."),"nr"],
 [L("아무거나 하나씩 쓰자고","Suggest everyone just takes one"),L("소이의 우산은 펴자마자 뒤집혔다. 나래의 우산 안쪽엔 '시험 범위 3~7장'이 적혀 있었다. 덕분에 나래는 시험 범위를 처음 알았다.","Soi's umbrella flipped inside out instantly. Inside Narae's was written 'Exam covers ch. 3 to 7'. That's how Narae first learned the exam scope."),"si"]]);
ep("s06",null,0,"lib",L("7년째 맡아 둔 자리","A Seat Saved for Seven Years"),[
 [null,L("시험 기간 중앙도서관. 책상 위에 가방 하나, 책 세 권, 담요 한 장. 주인은 이틀째 안 보인다.","Exam season at the Central Library. A bag, three books, and a blanket on a desk. The owner hasn't been seen in two days.")],
 ["jp",L("(옆에 앉으며) 이 자리... 내가 1학년 때 맡아 둔 건데.","(sitting down next to it) This seat... I saved it in my first year.")]],
 L("농담일까?","Is he joking?"),[
 [L("'농담이죠?'","'You're joking, right?'"),L("준표가 가방을 열자 7년 전 교재와 학생증이 나왔다. 사진 속 앳된 준표. 사서가 다가와 말했다. '드디어 찾으러 오셨네요.'","Junpyo opened the bag: a seven-year-old textbook and his old student ID with a baby-faced photo. A librarian walked over. 'You finally came back for it.'"),"jp"],
 [L("'잠시 자리 비움' 쪽지를 붙여 준다","Stick an 'away for a bit' note on it"),L("'잠시 자리 비움(7년)' 쪽지를 붙였다. 다음 날 근처 자리마다 '(8년)', '(10년)', '(졸업 후 복귀 예정)' 쪽지가 줄줄이 붙었다.","You posted 'Away for a bit (7 years)'. Next day, nearby desks sprouted notes: '(8 years)', '(10 years)', '(back after graduation)'."),"jp"]]);
ep("s07",null,0,"su",L("바뀐 과잠","Swapped Jackets"),[
 [null,L("학생회관 앞. 한결은 경영대 과잠을, 도담은 공대 과잠을 입고 있다. 어젯밤 동아리 뒤풀이에서 바뀐 모양이다.","Outside the Student Center, Hangyeol is wearing a business jacket and Dodam an engineering one. They got swapped at last night's club party.")],
 [null,L("지나가던 공대 선배가 도담을 붙잡는다: '마침 잘 만났다. 오늘 실험 보조 좀.'","A passing engineering senior grabs Dodam: 'Perfect timing. Help me in the lab today.'")]],
 L("도담이 당신에게 구조 신호를 보낸다.","Dodam signals you for rescue."),[
 [L("'그냥 따라가'","'Just go with it'"),L("도담은 실험실 장비 대여 일정을 단번에 정산해 줬다. 감동한 선배가 다음 학기 공대 MT에 그를 초대했다. 그는 갔다.","Dodam sorted out the lab's equipment booking in one go. The senior was so impressed he invited Dodam on the engineering retreat. He went."),"dd"],
 [L("그 자리에서 바꿔 입게 한다","Make them swap back on the spot"),L("둘이 학관 앞에서 과잠을 바꿔 입는 순간을 사진 동아리가 찍어 콘테스트에 냈다. 제목 '융합 교육'. 2등.","The photo club snapped them swapping jackets and entered it in a contest. Title: 'Interdisciplinary Education'. Second place."),"hg"]]);
ep("s08",null,0,"any",L("120명에게 보낸 하트","A Heart Sent to 120"),[
 ["nr",L("(동아리 공지방, 120명) 엄마 오늘 학식 진짜 맛있었어 ♡","(club notice chat, 120 members) Mom, lunch was sooo good today ♡")],
 [null,L("읽음 숫자가 무서운 속도로 줄어든다.","The unread count drops at terrifying speed.")],
 ["nr",L("삭제가 안 돼요! 시간이 지났대요!","I can't delete it! It says too much time passed!")]],
 L("나래가 당신 소매를 붙잡는다.","Narae clutches your sleeve."),[
 [L("다른 이야기로 덮자고 사진을 올린다","Post a photo to bury it"),L("당신이 학식 사진을 올리자 누군가 오늘 메뉴를, 또 누군가 저녁을 올렸다. 그날 밤 그 방은 120명의 학식 리뷰방이 되었다.","You posted a cafeteria photo. Someone posted today's menu, someone else their dinner. By night it had become a 120-person food review room."),"nr"],
 [L("'당당하게 가자'","'Own it'"),L("나래가 덧붙였다. '다들 엄마한테 오늘 뭐 먹었는지 말해요!' 40명이 엄마에게 문자를 보냈다. 동아리 회장 어머니가 단톡방 링크를 물어보셨다.","Narae added: 'Everyone, tell your mom what you ate today!' Forty people texted their moms. The club president's mother asked for the chat link."),"nr"]]);
ep("s09",null,0,"su",L("18,428.57원","18,428.57 Won"),[
 ["dd",L("총 38만 7천 원, 21명. 1인당 18,428.57원입니다.","Total 387,000 won, 21 people. That's 18,428.57 each.")],
 ["si",L("나 콜라만 마셨는데.","I only had a cola.")],
 ["jp",L("나 늦게 와서 감자튀김 세 개.","I came late and had three fries.")]],
 L("도담의 눈이 빛난다. 정산 본능이 깨어났다.","Dodam's eyes glint. His settlement instinct awakens."),[
 [L("'먹은 만큼 내자'","'Pay for what you ate'"),L("도담은 21명의 주문을 다 기억해 냈다. 정산표는 A4 세 장. 동아리방 컴퓨터 바탕화면이 한 학기 내내 그 정산표였다.","Dodam recalled all 21 orders. The breakdown ran three pages. It stayed the club room desktop wallpaper all semester."),"dd"],
 [L("'똑같이 나누고 남는 건 다음 회식비로'","'Split evenly, save the rest for next time'"),L("1원 단위로 모인 '다음 회식비' 통장은 4년 뒤 졸업 여행 경비가 되었다. 졸업식 날 도담은 통장을 꺼내며 울었다. 잔액 18,428원.","The 'next dinner' account, built a won at a time, paid for the graduation trip four years later. Dodam cried pulling it out. Remaining balance: 18,428 won."),"dd"]]);
ep("s10",null,0,"any",L("네여기요","Yes-Here"),[
 [null,L("첫 수업 출석 시간. 나래는 '네'와 '여기요' 중 뭐라고 대답할지 3분째 고민 중이다.","First-day roll call. Narae has spent three minutes deciding between 'yes' and 'here'.")],
 ["pf",L("나래 학생?","Narae?")],
 ["nr",L("네여기요!","Yes-here!")]],
 L("강의실에 정적이 흐른다.","Silence falls over the room."),[
 [L("작게 박수를 친다","Clap softly"),L("한 명이 따라 치더니 강의실 전체가 박수를 쳤다. 박 교수님이 말했다. '이렇게 열정적인 출석은 처음이군.' 그 뒤로 그 수업 출석 대답은 '네여기요'가 되었다.","One person joined, then the whole class applauded. Prof. Park said, 'Never had such a passionate attendance.' From then on, the class answered roll with 'yes-here'."),"nr"],
 [L("모른 척 고개를 숙인다","Duck your head and pretend nothing happened"),L("박 교수님이 출석부에 뭔가 적었다. 학기 말, 나래의 성적표 비고란: '대답이 두 배로 성실함.'","Prof. Park wrote something down. On Narae's final grade sheet, the remarks said: 'Answers twice as diligently.'"),"pf"]]);
ep("s11",null,0,"dorm",L("귤 20kg","Forty Pounds of Tangerines"),[
 [null,L("기숙사 택배실. 한결 앞으로 귤 20kg 상자가 왔다. 보낸 사람: 준표 어머니.","The dorm mailroom. A 20 kg box of tangerines addressed to Hangyeol. Sender: Junpyo's mother.")],
 ["hg",L("...왜 나한테?","...Why me?")],
 [null,L("상자에 쪽지: '준표가 연락이 안 돼서 룸메이트분께. 같이 드세요. 준표 밥 좀 챙겨 주세요.'","A note on the box: 'Junpyo won't answer, so this is for his roommate. Please share. And make sure he eats.'")]],
 L("한결이 진지하게 고민한다.","Hangyeol ponders seriously."),[
 [L("층 전체에 나눠 준다","Share with the whole floor"),L("층 사람들 모두가 귤을 받았다. 다음 주, 층 단톡방에 '준표 선배 밥 먹었나요' 확인 당번표가 생겼다. 준표는 이유를 모른다.","Everyone on the floor got tangerines. Next week a 'Did Junpyo eat?' duty roster appeared in the floor chat. Junpyo has no idea why."),"jp"],
 [L("준표 어머니께 감사 전화를 한다","Call Junpyo's mom to say thanks"),L("한결은 통화 끝에 준표의 식단표를 엑셀로 만들어 매주 어머니께 보내기로 약속했다. 준표는 갑자기 하루 세 끼를 먹게 됐다.","By the end of the call Hangyeol had promised to send Junpyo's mother a weekly meal spreadsheet. Junpyo suddenly started eating three meals a day."),"hg"]]);
ep("s12",null,0,"lib",L("배터리 3%","Battery at Three Percent"),[
 [null,L("과제 마감 7분 전. 준표의 노트북 배터리 3%. 충전기는 연구실에 있다.","Seven minutes to the deadline. Junpyo's laptop at 3%. The charger is back at the lab.")],
 ["jp",L("...괜찮아. 나는 3%로 학위도 버티고 있어.","...It's fine. I'm getting through grad school on 3%.")]],
 L("주변에 콘센트가 하나 보인다. 나래가 휴대폰을 충전 중이다.","There's one outlet nearby. Narae's phone is charging in it.")
 ,[
 [L("나래에게 콘센트를 양보해 달라고","Ask Narae to give up the outlet"),L("나래가 콘센트를 내줬고, 준표는 마감 1분 전 제출했다. 그런데 나래 휴대폰에 교수님 문자가 와 있었다. '마감 하루 연장합니다.'","Narae gave up the outlet and Junpyo submitted with a minute left. Then Narae's phone lit up with a message from the professor: 'Deadline extended by one day.'"),"nr"],
 [L("화면 밝기를 최저로 낮춰 준다","Turn the screen brightness all the way down"),L("깜깜한 화면에서 준표는 기억만으로 결론을 썼다. 제출 완료와 동시에 화면이 꺼졌다. 점수는 그 학기 최고점이었다.","Typing on a dark screen from memory, Junpyo wrote the conclusion. The laptop died the instant it submitted. Best grade of his semester."),"jp"]]);
ep("s13",null,0,"jaha",L("오리에게 하는 고백 연습","Practicing a Confession on a Duck"),[
 [null,L("자하연 물가. 소이가 오리 한 마리 앞에 무릎을 꿇고 있다.","Jahayeon's edge. Soi is kneeling before a duck.")],
 ["si",L("처음 본 순간부터... 아니, 너무 뻔해. 다시. 너는 나의 2막이야.","From the moment I saw you... no, too cliché. Again. You are my act two.")],
 [null,L("오리가 고개를 갸웃한다.","The duck tilts its head.")]],
 L("소이가 당신을 발견했다.","Soi spots you."),[
 [L("'누구한테 고백하려고?'","'Who are you confessing to?'"),L("'고백? 아니, 다음 주 오디션 독백이야.' 소이는 그 독백으로 주연을 땄다. 오리는 그 뒤로 소이만 보면 다가온다.","'Confession? No, it's my audition monologue.' Soi landed the lead with it. The duck now waddles over whenever Soi appears."),"si"],
 [L("오리 대신 대답해 준다: '꽥'","Answer for the duck: 'Quack'"),L("소이가 진지하게 말했다. '좋아, 그 꽥에 망설임이 있었어.' 둘은 해 질 때까지 연습했다. 오리는 중간에 퇴장했다.","Soi said seriously, 'Good, there was hesitation in that quack.' You rehearsed until sunset. The duck exited halfway through."),"si"]]);
ep("s14",null,0,"lib",L("빈 강의실의 두 사람","Two People in an Empty Room"),[
 [null,L("9시 수업. 한결이 강의실 문을 연다. 아무도 없다. 교탁 앞에 박 교수님 혼자 서 있다.","9 am class. Hangyeol opens the door. Nobody's there except Prof. Park, standing alone at the lectern.")],
 ["pf",L("...학생도 휴강 공지 못 봤나?","...You didn't see the cancellation notice either?")],
 ["hg",L("교수님이 휴강하신 거 아니에요?","Didn't you cancel it, professor?")],
 ["pf",L("조교가 했어. 나한테도 말을 안 했어.","My TA did. Didn't tell me either.")]],
 L("둘이 동시에 당신을 본다. 당신도 이 수업을 듣는다.","Both look at you. You're in this class too."),[
 [L("'그럼 셋이서 수업해요'","'Then let's have class with three'"),L("박 교수님은 셋을 위해 한 시간 동안 진심으로 강의했다. 기말고사에 그날 내용이 나왔다. 그날 온 셋만 만점을 받았다.","Prof. Park lectured his heart out for the three of you. That day's material showed up on the final. Only the three of you got full marks."),"pf"],
 [L("'학식 먹으러 가요'","'Let's go get breakfast'"),L("셋은 학생회관 아침밥을 먹었다. 교수님이 계산하며 말했다. '오늘 수업 주제는 탄수화물이었던 걸로.' 출석은 인정되었다.","The three of you had breakfast at the Student Center. Paying, the professor said, 'Today's topic was carbohydrates.' Attendance counted."),"hg"]]);
ep("s15",null,0,"lib",L("바스락 작전","Operation Rustle"),[
 [null,L("중앙도서관 무음 열람실. 한결이 감자칩 봉지를 무릎에 올려 두고 40분째 뜯을 타이밍을 재고 있다.","The Central Library silent room. Hangyeol has had a bag of chips on his lap for forty minutes, timing the perfect moment to open it.")],
 ["hg",L("(속삭임) 에어컨 바람 소리가 커지는 순간이 3분 47초마다 와.","(whispering) The AC gets loud every 3 minutes 47 seconds.")],
 [null,L("에어컨이 웅 하고 돌기 시작한다. 지금이다.","The AC hums to life. Now.")]],
 L("한결이 눈짓으로 신호를 보낸다.","Hangyeol signals you with his eyes."),[
 [L("같이 기침을 해서 소리를 덮는다","Fake a cough to cover the sound"),L("둘이 동시에 기침하자 열람실 사람 열 명이 같이 기침했다. 모두 과자를 뜯고 있었다. 그날 무음 열람실은 3분 47초마다 조용히 바삭거렸다.","You both coughed and ten other people coughed with you. They were all opening snacks. From then on the silent room crunched quietly every 3 minutes 47 seconds."),"hg"],
 [L("'밖에 나가서 먹어'","'Just go eat outside'"),L("한결은 계단참에서 봉지를 열었다. 아무 소리도 나지 않았다. 질소만 가득한 봉지였다. 한결은 그 봉지를 엑셀 '인생의 교훈' 시트에 적었다.","He opened it in the stairwell. Not a sound. The bag was nothing but air. Hangyeol logged it in his 'Life Lessons' sheet."),"hg"]]);
ep("s16",null,0,"any",L("마이크 켜짐","Mic Is On"),[
 [null,L("온라인 보충 수업. 도담의 마이크가 켜져 있다. 본인은 모른다.","An online makeup class. Dodam's mic is on. He doesn't know.")],
 ["dd",L("(흥얼흥얼) 정산 끝~ 오늘도 1원까지 맞췄다~","(humming) Bill's all settled~ matched it to the won today~")],
 [null,L("수강생 80명의 화면에 도담의 이름이 초록색으로 빛난다.","His name glows green on eighty screens.")]],
 L("채팅으로 알려 줄까?","Tell him in the chat?"),[
 [L("채팅으로 '마이크 켜져 있어요' 보내기","Message him 'your mic is on'"),L("도담은 메시지를 보고 당황해 마이크 대신 카메라를 켰다. 이제 80명이 그의 정산 노트를 함께 보고 있다.","Panicking, Dodam turned on his camera instead of muting. Now eighty people were looking at his settlement notebook."),"dd"],
 [L("끝까지 듣는다","Listen to the end"),L("노래가 끝나자 박 교수님이 말했다. '좋은 리듬이네요. 오늘 주제가 소리의 진동이었는데 마침 잘됐다.' 도담의 흥얼거림은 그날 실험 예시가 됐다.","When it ended, Prof. Park said, 'Nice rhythm. Today's topic is sound vibration, so this is perfect.' Dodam's humming became the day's demo."),"pf"]]);
ep("s17",null,0,"eng",L("302동 미궁","The Bldg 302 Labyrinth"),[
 [null,L("나래가 302동 계단에서 20분째 같은 층을 돌고 있다. 표지판에는 '이 층은 3층이면서 5층입니다'라고 적혀 있다.","Narae has been circling the same floor of Bldg 302 for twenty minutes. A sign says 'This floor is both the 3rd and the 5th.'")],
 ["nr",L("건물이 산에 붙어 있어서 그렇대요. 저는 지금 몇 층에 있는 걸까요?","They say it's because the building sits on a slope. So which floor am I on?")]],
 L("나래가 진지하게 묻는다.","Narae is asking in earnest."),[
 [L("'일단 밖으로 나가자'","'Let's just get outside first'"),L("문을 열고 나가니 산 중턱이었다. 나래가 감탄했다. '들어올 땐 1층이었는데!' 둘은 그날 관악산 등산을 조금 했다.","The door opened onto the mountainside. Narae marveled, 'It was the ground floor when I came in!' You ended up hiking a bit that day."),"nr"],
 [L("한결을 부른다","Call Hangyeol"),L("한결이 도착해 건물 단면도를 펼쳤다. 설명이 30분 이어졌다. 그 사이 나래는 혼자 출구를 찾았다. 한결은 아직 설명 중이다.","Hangyeol arrived with a cross-section diagram. His explanation ran thirty minutes. Narae found the exit on her own meanwhile. Hangyeol is still explaining."),"hg"]]);
ep("s18",null,0,"jaha",L("고양이의 간택","Chosen by a Cat"),[
 [null,L("자하연 벤치. 캠퍼스 고양이 한 마리가 도담의 무릎에 올라와 자리를 잡는다.","A Jahayeon bench. A campus cat climbs onto Dodam's lap and settles in.")],
 ["dd",L("나 10분 뒤에 회의인데.","I have a meeting in ten minutes.")],
 [null,L("고양이가 가르릉거린다.","The cat purrs.")]],
 L("도담이 움직이지 못한다.","Dodam can't move."),[
 [L("'회의를 여기서 하면 되잖아'","'Just hold the meeting here'"),L("과대 회의 다섯 명이 자하연 벤치로 왔다. 회의는 처음으로 아무도 언성을 높이지 않았다. 고양이가 회의록 위에서 잤다.","All five class reps came to the bench. For the first time, nobody raised their voice. The cat slept on the minutes."),"dd"],
 [L("간식으로 고양이를 옮긴다","Lure the cat away with a treat"),L("고양이는 간식을 먹고 다시 도담 무릎으로 돌아왔다. 도담은 회의에 고양이 사진 한 장을 보냈다. '불참 사유.' 만장일치로 인정됐다.","The cat ate the treat and came straight back. Dodam sent the meeting one photo: 'Reason for absence.' Unanimously accepted."),"dd"]]);
ep("s19",null,0,"any",L("헬스장 첫날","First Day at the Gym"),[
 [null,L("체육관 헬스장. 한결이 운동 계획표를 코팅해 왔다. 주 6일, 분 단위.","The campus gym. Hangyeol brought a laminated workout plan. Six days a week, minute by minute.")],
 ["hg",L("1분 차 0초. 스트레칭 시작.","Minute one, second zero. Begin stretching.")],
 [null,L("10분 뒤 한결은 러닝머신 위에서 숨을 몰아쉬고 있다. 계획표상 지금은 '가벼운 워밍업'이다.","Ten minutes later he's gasping on the treadmill. The plan says this is a 'light warm-up'.")]],
 L("어떻게 할까?","What do you do?"),[
 [L("계획표를 같이 고쳐 준다","Help him revise the plan"),L("둘은 계획표를 '주 3일, 기분 좋을 만큼'으로 고쳤다. 한결은 처음으로 계획표 없이 운동을 즐겼다. 그리고 그 경험을 계획표로 만들었다.","You revised it to 'three days a week, as much as feels good'. Hangyeol enjoyed a workout without a plan for the first time, then made a plan out of the experience."),"hg"],
 [L("옆 러닝머신에서 같이 뛴다","Run on the next treadmill"),L("옆에서 준표가 나타나 말없이 같이 뛰었다. 연구실에서 도망 나왔다고 했다. 셋은 매주 같은 시간에 만나는 사이가 되었다.","Junpyo appeared and silently joined in. He said he'd escaped from the lab. The three of you started meeting at the same time every week."),"jp"]]);
ep("s20",null,0,"any",L("자물쇠 비밀번호","The Bike Lock Code"),[
 [null,L("자전거 거치대. 준표가 자물쇠 앞에서 10분째 서 있다.","The bike rack. Junpyo has been standing at his lock for ten minutes.")],
 ["jp",L("비밀번호를 학번으로 했는데... 학부 학번이었나, 석사였나, 박사였나.","I set it to my student number... the undergrad one, the master's one, or the PhD one?")]],
 L("준표의 학번은 세 개다.","Junpyo has three student numbers."),[
 [L("셋 다 차례로 해 보자","Try all three in order"),L("셋 다 아니었다. 네 번째로 해 본 '연구실 방 번호'가 맞았다. 준표: '...내 정체성은 연구실이구나.'","None worked. The fourth try, his lab room number, did. Junpyo: '...So my identity is the lab.'"),"jp"],
 [L("'그냥 같이 걸어가요'","'Let's just walk'"),L("둘은 연구실까지 걸었다. 가는 길에 준표가 갑자기 멈췄다. '생각났다. 내 생일이었어.' 이미 연구실 앞이었다.","You walked to the lab together. Halfway there Junpyo stopped. 'Got it. It was my birthday.' You were already at the lab door."),"jp"]]);
ep("s21",null,0,"su",L("첫 MT 짐 싸기","Packing for the First Retreat"),[
 [null,L("MT 전날 학생회관 앞. 나래가 캐리어 두 개와 전기밥솥을 들고 왔다.","Day before the retreat, outside the Student Center. Narae shows up with two suitcases and a rice cooker.")],
 ["nr",L("MT 가면 밥을 해 먹는다고 해서요.","They said we'd cook our own meals at the retreat.")],
 ["dd",L("1박 2일이야.","It's one night.")]],
 L("밥솥이 반짝인다.","The rice cooker gleams."),[
 [L("'밥솥은 두고 가자'","'Leave the rice cooker'"),L("MT 첫날 밤, 수련원 밥솥이 고장 났다. 서른 명이 컵라면을 먹으며 나래의 밥솥을 그리워했다. 다음 MT 준비물 목록 1번: 나래의 밥솥.","First night, the retreat center's rice cooker broke. Thirty people ate cup noodles mourning Narae's cooker. Next retreat packing list item 1: Narae's rice cooker."),"nr"],
 [L("'가져가자, 내가 들게'","'Bring it, I'll carry it'"),L("나래의 밥솥은 그날 밤 서른 명을 먹였다. 도담이 밥솥 사용료 정산표를 만들려다 나래의 미소를 보고 그만뒀다.","Narae's cooker fed thirty people that night. Dodam started a usage-fee spreadsheet, then saw Narae's smile and stopped."),"dd"]]);
ep("s22",null,0,"any",L("졸업사진과 바람","Graduation Photo vs. the Wind"),[
 [null,L("졸업사진 촬영 날. 도담이 한 시간 걸려 세운 머리. 사진사가 '하나, 둘' 하는 순간 관악산 바람이 분다.","Graduation photo day. Dodam spent an hour on his hair. As the photographer counts 'one, two', the Gwanaksan wind hits.")],
 [null,L("찰칵.","Click.")]],
 L("사진사가 화면을 보여 준다. 머리가 하늘을 향해 있다.","The photographer shows the screen. His hair is pointing at the sky."),[
 [L("'다시 찍자'","'Retake it'"),L("다시 찍을 때마다 바람이 불었다. 열 번째, 도담은 바람을 향해 웃었다. 그 사진이 앨범에서 가장 멋진 사진이 됐다.","Every retake brought wind. On the tenth, Dodam laughed into it. That became the best photo in the yearbook."),"dd"],
 [L("'이게 관악이지'","'That's Gwanak for you'"),L("도담은 첫 사진을 골랐다. 앨범 아래 한 줄: '관악산 바람과 4년을 함께한 사람.' 동기들이 가장 많이 찾아본 페이지가 됐다.","Dodam chose the first shot. The caption: 'Spent four years with the Gwanaksan wind.' It became the most-viewed page among classmates."),"dd"]]);
ep("s23",null,0,"eng",L("실험복과 학식","Lab Coat at Lunch"),[
 [null,L("공대 식당. 준표가 실험복을 입은 채 줄을 서 있다. 주변 새내기들이 수군거린다.","The engineering cafeteria. Junpyo is in line wearing his lab coat. Freshmen whisper around him.")],
 ["nr",L("(작게) 저분 의사 선생님이에요?","(quietly) Is he a doctor?")],
 ["jp",L("(들었다) ...세포 의사 정도.","(overhearing) ...A cell doctor, sort of.")]],
 L("새내기들이 존경의 눈빛을 보낸다.","The freshmen gaze at him with respect."),[
 [L("'대학원생이야'라고 정정한다","Correct them: 'He's a grad student'"),L("새내기들의 눈빛이 존경에서 연민으로 바뀌었다. 그날 준표 식판에 계란 프라이가 세 개 올라왔다. 다들 하나씩 양보했다.","Their respect turned to pity. Three fried eggs appeared on Junpyo's tray that day. Everyone gave up theirs."),"jp"],
 [L("그냥 둔다","Let it be"),L("새내기 하나가 진지하게 상담을 청했다. '진로 고민이 있어요.' 준표는 한 줄로 답했다. '자라. 많이.' 새내기는 그날 열 시간 잤고 인생이 바뀌었다고 했다.","A freshman earnestly asked for advice. 'I'm worried about my future.' Junpyo answered in one line: 'Sleep. A lot.' The freshman slept ten hours and said it changed their life."),"jp"]]);
ep("s24",null,0,"any",L("첫눈 작전","Operation First Snow"),[
 [null,L("첫눈 예보. 소이가 나래에게 '첫눈 오는 날 고백 작전'을 설명하고 있다. 지도, 동선, 배경 음악까지.","First snow is forecast. Soi is briefing Narae on 'Operation First-Snow Confession'. Map, route, even background music.")],
 ["nr",L("근데 고백할 사람이 없어요.","But I don't have anyone to confess to.")],
 ["si",L("작전이 먼저야. 사람은 나중이고.","The operation comes first. The person comes later.")]],
 L("하늘에서 첫눈이 내리기 시작한다.","The first snow starts falling."),[
 [L("'일단 눈사람부터 만들자'","'Let's build a snowman first'"),L("셋이 만든 눈사람에 소이가 대사를 붙였다. 지나가던 사람들이 눈사람 앞에서 사진을 찍었다. 작전은 실패했지만 눈사람은 일주일 버텼다.","Soi wrote lines for the snowman you built. Passersby took photos with it. The operation failed, but the snowman lasted a week."),"si"],
 [L("나래가 작전을 실행해 본다","Narae runs the operation anyway"),L("나래는 작전대로 노천강당 계단에 섰다. 그리고 하늘을 향해 외쳤다. '관악아, 좋아해!' 메아리가 돌아왔다. 소이는 그걸 연극 엔딩으로 썼다.","Narae stood on the open-air theater steps as planned and shouted at the sky, 'Gwanak, I like you!' The echo answered. Soi used it as a play's ending."),"nr"]]);
ep("s25",null,0,"lib",L("학생증 없는 아침","A Morning Without an ID"),[
 [null,L("중앙도서관 출입구. 나래가 학생증 대신 도서관 카드를 대고, 교통카드를 대고, 마지막엔 손바닥을 댄다.","The Central Library gate. Narae taps her library card, then her transit card, and finally her palm.")],
 ["nr",L("요즘은 다 되는 줄 알았어요.","I thought everything works these days.")]],
 L("뒤에 줄이 생기기 시작한다.","A line forms behind her."),[
 [L("모바일 학생증 앱을 알려 준다","Show her the mobile ID app"),L("나래는 앱을 깔고 감격했다. 그리고 출입구에서 휴대폰을 대는 대신, 휴대폰 화면을 손바닥처럼 꾹 눌렀다. 문은 열렸다.","Narae installed it, overjoyed. Instead of tapping, she pressed her phone screen like a palm. The gate opened anyway."),"nr"],
 [L("내 학생증으로 같이 들어가자","Get her in with your ID"),L("사서님이 웃으며 말했다. '학생, 손바닥 인식은 다음 학기부터예요.' 나래는 다음 학기를 기다리고 있다. 그런 계획은 없다.","The librarian smiled. 'Palm scanning starts next semester.' Narae is waiting for next semester. There is no such plan."),"nr"]]);
ep("s26",null,0,"any",L("앞자리 사수","Front Row Defense"),[
 [null,L("축제 공연 세 시간 전. 소이가 돗자리를 펴고 앞자리를 지키고 있다. 손에는 응원봉, 머리엔 머리띠.","Three hours before the festival concert. Soi guards the front row on a picnic mat, glow stick in hand, headband on.")],
 ["si",L("오늘 나오는 밴드, 내가 고등학교 때부터 좋아했어.","The band tonight, I've loved them since high school.")],
 [null,L("무대 뒤에서 스태프가 소이를 부른다: '소이 씨, 코러스 리허설 안 와요?'","A staffer calls from backstage: 'Soi, aren't you coming to chorus rehearsal?'")]],
 L("소이는 그 밴드 코러스였다.","Soi is in that band's chorus."),[
 [L("'자리는 내가 지킬게, 가'","'I'll hold the spot, go'"),L("당신이 앞자리를 지키는 동안 소이는 무대에 올랐다. 소이는 공연 내내 당신 쪽을 보며 노래했다. 자리를 맡은 사람이 무대에 있는 묘한 밤.","You held the front row while Soi went on stage. Soi sang toward you the whole time. A strange night where the spot-holder was the performer."),"si"],
 [L("'둘 다 하면 되지'","'Why not both?'"),L("소이는 무대와 앞자리를 곡마다 오갔다. 관객들은 그게 연출인 줄 알았다. 다음 해 축제에서 그 연출을 다른 밴드가 따라 했다.","Soi ran between the stage and the front row every song. The crowd thought it was staging. The next year another band copied it."),"si"]]);
ep("s27",null,0,"stop",L("셔틀 합승 수학","Shuttle Seat Math"),[
 [null,L("만원 셔틀. 자리 하나가 비었다. 한결과 도담이 동시에 자리를 본다.","A packed shuttle. One empty seat. Hangyeol and Dodam both spot it.")],
 ["hg",L("내가 세 정거장 뒤에 내리니까 효율상 내가.","I get off three stops later, so for efficiency, me.")],
 ["dd",L("나는 가방이 무거우니 하중상 내가.","My bag is heavier, so for load-bearing reasons, me.")]],
 L("둘이 당신을 쳐다본다. 판정을 원한다.","They both look to you for a ruling."),[
 [L("둘 다 서고 나래를 앉힌다","Both stand; give it to Narae"),L("나래가 앉자마자 잠들었다. 한결과 도담은 나래 머리가 창문에 부딪히지 않게 셔틀이 흔들릴 때마다 번갈아 손을 댔다. 종점까지.","Narae fell asleep instantly. Hangyeol and Dodam took turns cushioning her head against the window at every bump. All the way to the last stop."),"nr"],
 [L("가위바위보","Rock paper scissors"),L("열한 번 연속 비겼다. 그 사이 셔틀이 종점에 도착했다. 둘은 다음 날도 같은 셔틀에서 이어서 했다.","Eleven ties in a row. The shuttle reached the last stop meanwhile. They resumed the next day on the same shuttle."),"hg"]]);
ep("s28",null,0,"jaha",L("비둘기 피크닉","Pigeon Picnic"),[
 [null,L("버들골 소풍. 소이가 샌드위치를 꺼내자 비둘기 열두 마리가 원을 그리며 앉는다.","A Beodeulgol picnic. Soi takes out a sandwich and twelve pigeons land in a circle.")],
 ["si",L("관객이 생겼어.","I have an audience.")],
 [null,L("비둘기들이 박자를 맞추듯 고개를 까딱인다.","The pigeons bob their heads as if keeping time.")]],
 L("소이가 일어설 기세다.","Soi looks ready to stand up."),[
 [L("'공연해'","'Perform'"),L("소이는 비둘기 열두 마리 앞에서 독창을 했다. 끝나자 비둘기들이 일제히 날아올랐다. 소이: '기립 박수야.'","Soi sang a solo for twelve pigeons. When it ended they all took off at once. Soi: 'Standing ovation.'"),"si"],
 [L("샌드위치를 지킨다","Protect the sandwich"),L("당신이 샌드위치를 감싸자 비둘기들이 당신을 둘러쌌다. 소이가 그 장면을 찍어 '포위'라는 제목으로 사진 콘테스트에 냈다. 1등.","You shielded the sandwich and the pigeons surrounded you instead. Soi photographed it, titled it 'Siege', and entered it in the photo contest. First place."),"si"]]);
ep("s29",null,0,"any",L("새벽 2시의 컵라면","Cup Noodles at 2 am"),[
 [null,L("새벽 2시, 기숙사 편의점. 한결, 준표, 나래가 각자 컵라면을 들고 마주친다.","2 am, the dorm convenience store. Hangyeol, Junpyo, and Narae run into each other, each holding cup noodles.")],
 ["hg",L("나는 계획된 야식이야. 화요일 2시.","Mine is a scheduled snack. Tuesdays, 2 am.")],
 ["jp",L("나는 저녁이야.","This is my dinner.")],
 ["nr",L("저는 아침이에요. 내일 1교시라서 미리요.","This is my breakfast. I have first period, so I'm eating ahead.")]],
 L("편의점 시계가 2시를 가리킨다.","The store clock reads 2:00."),[
 [L("셋이 같이 먹자고","Suggest they eat together"),L("셋은 편의점 앞 벤치에서 같이 먹었다. 각자 야식, 저녁, 아침이라고 우겼지만 맛은 똑같았다. 그날 이후 화요일 2시가 셋의 약속이 되었다.","They ate together on the bench outside, each insisting it was a snack, dinner, or breakfast. It all tasted the same. Tuesday 2 am became their standing date."),"hg"],
 [L("나래에게 '아침은 아침에 먹어'","Tell Narae 'eat breakfast in the morning'"),L("나래는 컵라면을 사서 냉장고에 넣었다. 다음 날 아침, 불어 버린 차가운 라면을 먹으며 말했다. '조언대로 아침에 먹었어요.'","Narae bought it and put it in the fridge. Next morning she ate it cold and soggy. 'I ate it in the morning, like you said.'"),"nr"]]);
/* ── 시즌 피날레 ── */
ep("fin","F",1,"any",L("시즌 피날레: 종강 파티","Season Finale: End-of-Term Party"),[
 [null,L("종강 날 저녁, 버들골 잔디.","End-of-term evening, the Beodeulgol lawn.")],
 [null,L("한결은 파티 순서를 엑셀로 짰고, 도담은 정산 링크를 미리 보냈고, 준표는 처음으로 연구실보다 먼저 이곳에 왔다.","Hangyeol planned the schedule in a spreadsheet, Dodam sent the payment link in advance, and Junpyo, for once, arrived before going to the lab.")],
 ["si",L("자, 건배사를 하겠습니다. 1막...","Alright, a toast. Act one...")],
 [null,L("그때 박 교수님이 고등어 통조림을 들고 나타난다.","Just then Prof. Park appears holding a can of mackerel.")],
 ["nr",L("다 같이 있으니까 좋아요!","I love that we're all here!")]],
 L("모두가 잔을 들고 당신을 본다. 마지막 건배사는 당신 몫이다.","Everyone raises a cup and looks at you. The final toast is yours."),[
 [L("'다음 학기에도 이대로!'","'Same again next semester!'"),L("다 같이 잔을 부딪쳤다. 그 순간 한결의 알람 다섯 개가 동시에 울렸다. 이름은 '종강 축하'. 아무도 끄지 않았다.","Cups clinked. At that moment all five of Hangyeol's alarms went off at once, labeled 'End of term!'. Nobody turned them off."),"hg"],
 [L("건배사를 소이에게 넘긴다","Hand the toast to Soi"),L("소이의 건배사는 15분이었다. 인터미션도 있었다. 아무도 지루해하지 않았다. 준표조차.","Soi's toast ran fifteen minutes, intermission included. Nobody was bored. Not even Junpyo."),"si"],
 [L("말없이 고등어 통조림을 딴다","Silently open the mackerel can"),L("모두가 웃음을 터뜨렸다. 박 교수님이 말했다. '학생, 내 수업 들었지?' 이번엔 다 같이 대답했다. '네여기요!'","Everyone burst out laughing. Prof. Park said, 'You were in my class, weren't you?' This time everyone answered together: 'Yes-here!'"),"pf"]]);
const EBY={};for(const e of EPS)EBY[e.id]=e;

const ST=K.store("sitcom",()=>({v:1,seen:{},end:{},aff:{hg:0,dd:0,nr:0,jp:0,si:0,pf:0},day:-1,dn:0,last:0}));
const S=()=>ST.S;
function rollDay(){const s=S();if(s.day!==K.day()){s.day=K.day();s.dn=0;ST.save();}}
const endCount=()=>Object.values(S().end).reduce((a,v)=>a+v.length,0);
const totalEnds=EPS.reduce((a,e)=>a+e.c.length,0);
function unlocked(e){const s=S();if(e.arc==="F")return ["a3","b3","c3","d3"].every(id=>s.seen[id]);if(e.arc&&e.part>1)return !!s.seen[e.arc.toLowerCase()+(e.part-1)];return true;}
function placeTag(){const g=K.G();if(!g||!g.P)return "any";const P=g.P,n=(b,r)=>{if(!b)return false;const d=b.door!=null&&g.NODES[b.door]?g.NODES[b.door]:b.c;return Math.hypot(P.x-d[0],P.z-d[1])<r;};
  if(n(g.SU,60))return "su";if(n(g.LIB,70))return "lib";if((g.DORMS||[]).some(b=>n(b,60)))return "dorm";
  const J=g.JAHA&&g.JAHA.p;if(J){let cx=0,cz=0;for(const p of J){cx+=p[0];cz+=p[1];}cx/=J.length;cz/=J.length;if(Math.hypot(P.x-cx,P.z-cz)<70)return "jaha";}
  const e=T(()=>Tour.POS.b301.c,null);if(e&&Math.hypot(P.x-e[0],P.z-e[1])<120)return "eng";
  if((g.STOPS||[]).some(s=>{const c=s.c||s;return Array.isArray(c)&&Math.hypot(P.x-c[0],P.z-c[1])<25;}))return "stop";return "any";}
function eligible(at){const s=S();const un=EPS.filter(e=>!s.seen[e.id]&&unlocked(e));const here=un.filter(e=>e.at===at);if(here.length)return here;const any=un.filter(e=>e.at==="any");return any.length?any:un.filter(e=>e.arc===null).slice(0,0);}

/* ── 보기 ── */
const who=k=>k?`<b>${CAST[k].ic} ${E(CAST[k].n)}</b> `:"";
function play(id,o){o=o||{};const e=EBY[id],g=K.G();if(!e||!g)return false;
  K.card("📺 "+e.t,e.arc&&ARCS[e.arc]?ARCS[e.arc].n:L("단편","Standalone"),`<div style="line-height:1.55">${e.lines.map(([k,t])=>`<p style="margin:4px 0">${who(k)}${k?E(t):`<i class="note">${E(t)}</i>`}</p>`).join("")}</div>
    <p style="margin-top:8px"><b>${E(e.q)}</b></p>${e.c.map((c,i)=>`<button type="button" data-sc="${i}" style="display:block;width:100%;text-align:left;margin:4px 0;padding:9px">${E(c[0])}${(S().end[id]||[]).includes(i)?" ✔":""}</button>`).join("")}`);
  $("cbody").querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>{const r=choose(id,+b.dataset.sc);if(r)showEnd(id,r);});
  K.act(L("나중에","Later"),()=>g.closeCard());return true;}
function choose(id,i){const e=EBY[id],s=S();if(!e||!e.c[i])return null;rollDay();const first=!s.seen[id];if(first)s.seen[id]=K.day()+1;const got=s.end[id]||(s.end[id]=[]);const isNew=!got.includes(i);if(isNew)got.push(i);
  const fav=e.c[i][2];if(fav&&isNew)s.aff[fav]=Math.min(10,(s.aff[fav]||0)+1);ST.save();
  let r=null;if(isNew){r=K.grant("sitcom","sitcom:"+id+":"+i,{xp:first?12:6,rep:first?1:0,why:L("시트콤 목격","Sitcom moment")});K.score("sitcom_endings",endCount(),{better:"high",unit:L("개"," endings")});}
  K.snd(isNew?"good":"click");return {i,isNew,first,r,fav};}
function showEnd(id,res){const e=EBY[id],c=e.c[res.i],s=S();const all=(s.end[id]||[]).length===e.c.length;
  K.card("📺 "+e.t,L("결말 {#}/{#}","Ending {#}/{#}",(s.end[id]||[]).length,e.c.length),`<p style="line-height:1.6">${E(c[1])}</p>${res.fav?`<p class="note">${CAST[res.fav].ic} ${E(L("{s}의 호감이 올랐다","{s} likes you more",CAST[res.fav].n))}</p>`:""}
    ${res.r&&K.gotTxt(res.r)?`<p class="note">${E(K.gotTxt(res.r))}</p>`:""}${all?`<p>✨ ${E(L("이 에피소드의 결말을 모두 모았어요!","You've collected every ending for this episode!"))}</p>`:`<p class="note">${E(L("도감에서 다시 보면 다른 결말을 고를 수 있어요.","Rewatch from the guide to try another ending."))}</p>`}
    ${e.arc&&e.arc!=="F"&&e.part<3&&EBY[e.arc.toLowerCase()+(e.part+1)]?`<p class="note">${E(L("다음 이야기는 또 어딘가에서...","To be continued, somewhere on campus..."))}</p>`:""}${id.endsWith("3")&&["a3","b3","c3","d3"].every(x=>s.seen[x])&&!s.seen.fin?`<p>🎬 ${E(L("연작을 모두 봤어요. 시즌 피날레가 열렸어요!","You've seen every arc. The season finale is unlocked!"))}</p>`:""}`);
  K.act(L("시트콤 도감","Sitcom guide"),()=>open(),true);K.act(L("닫기","Close"),()=>K.G().closeCard());}

/* ── 우연히 마주치기 ── */
let pill=null,pend=null,pendT=0;
function showPill(e){if(QUIET)return;if(!pill){pill=document.createElement("button");pill.type="button";pill.id="sitcomPill";pill.style.cssText="position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:45;background:rgba(30,24,40,.92);color:#fff;border:1px solid #f0b33a88;border-radius:18px;padding:7px 14px;font-size:14px;cursor:pointer";pill.onclick=()=>{if(pend){const id=pend;hidePill();play(id);}};document.body.appendChild(pill);}
  pill.textContent="📺 "+L("저쪽이 시끌시끌하다... (E 구경하기)","Something's going on over there... (E to watch)");pill.hidden=false;}
function hidePill(){pend=null;if(pill)pill.hidden=true;}
function trigger(force){const g=K.G();if(!g||!g.P)return null;rollDay();const s=S();if(!force){if(QUIET||g.P.inside||!$("card").hidden||!T(()=>K.R().started,false))return null;if(s.dn>=6||Date.now()-s.last<240000)return null;}
  const el=eligible(placeTag());if(!el.length)return null;const e=el[Math.floor(Math.random()*el.length)];pend=e.id;pendT=Date.now();s.dn++;s.last=Date.now();ST.save();showPill(e);return e.id;}
let warm=Date.now();
function tick(){if(pend&&Date.now()-pendT>25000)hidePill();const rate=window.UIOpt?UIOpt.sitcomRate():1;/* 설정 › 시트콤 자동 장면 빈도 */if(!pend&&rate>0&&Date.now()-warm>90000&&Math.random()<0.12*rate)trigger();}

/* ── 도감 ── */
function open(tab){const g=K.G();if(!g)return;tab=tab||"eps";const s=S();const seenN=Object.keys(s.seen).length;
  const tabs=[["eps",L("에피소드","Episodes")],["cast",L("등장인물","Cast")]];
  const nav=`<div style="display:flex;gap:4px;margin-bottom:6px">${tabs.map(([k,n])=>`<button type="button" data-st="${k}" ${k===tab?'class="pri"':""} style="flex:1">${E(n)}</button>`).join("")}</div>`;
  let body="";if(tab==="eps"){const grp=[["A",ARCS.A.n],["B",ARCS.B.n],["C",ARCS.C.n],["D",ARCS.D.n],[null,L("단편","Standalone")],["F",L("시즌 피날레","Season finale")]];
    body=`<p>${E(L("본 에피소드 {#}/{#}, 모은 결말 {#}/{#}","Episodes seen {#}/{#}, endings {#}/{#}",seenN,EPS.length,endCount(),totalEnds))}</p>`+grp.map(([a,n])=>`<p style="margin:8px 0 2px"><b>${E(n)}</b></p><div style="display:flex;flex-wrap:wrap;gap:4px">${EPS.filter(e=>e.arc===a).map(e=>{const sn=!!s.seen[e.id];const k=(s.end[e.id]||[]).length;
      return `<button type="button" data-ep="${e.id}" ${sn?"":"disabled"} style="font-size:12px;padding:4px 6px">${sn?E(e.t):"❔"}${sn?` ${"●".repeat(k)}${"○".repeat(e.c.length-k)}`:""}</button>`;}).join("")}</div>`).join("")+
      `<p class="note">${E(L("밖을 걷다 보면 하루 몇 번 '저쪽이 시끌시끌하다'가 떠요. 학생회관, 도서관, 기숙사, 자하연, 공대, 정류장마다 다른 이야기가 있어요.","A few times a day while walking outside you'll see 'Something's going on'. Different stories await at the Student Center, library, dorms, Jahayeon, engineering hill, and bus stops."))}</p>`;}
  else body=Object.entries(CAST).map(([k,c])=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${c.ic} ${E(c.n)}</b> <small class="note">${"♥".repeat(s.aff[k]||0)}${"♡".repeat(Math.max(0,10-(s.aff[k]||0)))}</small><br><small>${E(c.d)}</small></div>`).join("")+`<p class="note">${E(L("등장인물은 모두 가상 인물이에요.","All characters are fictional."))}</p>`;
  K.card("📺 "+L("관악 시트콤","Gwanak Sitcom"),L("도감","Guide"),nav+body);const cb=$("cbody");cb.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>open(b.dataset.st));cb.querySelectorAll("[data-ep]").forEach(b=>b.onclick=()=>play(b.dataset.ep));
  K.act(L("닫기","Close"),()=>g.closeCard());}

K.ready(()=>{setInterval(tick,2000);K.spot(()=>!!pend&&$("card").hidden,()=>{const id=pend;hidePill();play(id);},()=>L("📺 구경하기","📺 Watch"));
  K.entry("sitcom",{icon:"📺",label:L("관악 시트콤","Gwanak Sitcom"),sub:L("우연히 목격하는 캠퍼스 코미디, 결말 도감","Campus comedy you stumble upon, endings guide"),fn:()=>open(),badge:()=>L("{#}/{#}","{#}/{#}",Object.keys(S().seen).length,EPS.length)});});
window.Sitcom={open,play,choose,EPS,CAST,ARCS,get S(){return S();},eligible,placeTag,trigger,unlocked,endCount,totalEnds};
})();
