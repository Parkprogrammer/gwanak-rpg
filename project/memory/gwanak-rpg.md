---
name: gwanak-rpg
description: 관악 RPG 모듈(rpg.js, rpg-world/story/more/deep.js) 구조, 훅, 테스트 방법과 다른 스레드와의 분담
metadata:
  type: project
  modified: 2026-11-29T12:00:00.000Z
---
Youngjae가 2026-11-28~29 요청: 3D 캠퍼스를 "관악 RPG"로. 학생·교수·교직원·등산객 등 역할 빙의, 레벨·명물·RPG 요소, "실제 플레이하고 싶게" 재미 요소 많이. 승인 묻지 말고 진행.

- 파일(/mnt/project-files/prototype3d/): rpg.js(역할 5종 student/grad/prof/staff/hiker, 레벨·특성, 사건 카드 EVENTS, 교직원 민원 창구, 하루·주간 정산), rpg-world.js(window.RPGX: 능력치, 장비·아이템·상점, 보스전 6종, tour.js 스탬프→기념품), rpg-story.js(역할별 이야기 5개, 칭호, 관악 운세, 반짝이 보물).
- index.html 연결: HK(name,...) 고리(init, bcard, talk, talkOpen, interact, hint, minute, frame, classVerb, chatter, witness). window.RPG는 npc-mind.js가 Proxy로 합성. rpg.js가 X(k)로 window.RPGX를 부르고 rpg-story가 RPGX를 체인.
- URL: ?role=skip(역할 카드 없이), ?role=hiker 등 바로 시작, ?rpg=1(웹드라이버에서도 무작위 카드 켬).
- 테스트: 클라우드에서 python http.server가 자동 모드에 막힘 → node tests/run.js tests/<test>.js 출력폴더 (page.route로 http://game.local 응답, NO_RPG=1로 기준선). rpgtest 38/38, playtest 29/29 (2026-11-29).
- 공개는 셔틀·게임플레이 스레드(cmsg_01SEqdfyqfTAZuUBV2eWZWGKW8yW9RodjNRU4ycooC8V3E)만. 명소 스탬프는 여행 스레드 tour.js 담당(중복 금지). 도시전설 스레드에 RPG._.EVENTS·R.queue 쓰라고 안내함.
- 3차(2026-11-29): rpg-more.js = 셔틀 기사·고양이 역할, 레벨별 신분(RANKS), 업적 칭호 32개+칭호 고르기, 천원의 아침·생협 조합원·동 번호/역사 퀴즈·토요일 잔디광장 축제, 저장·이어하기(localStorage gwanak.rpg.v1). 사실 출처: 머니투데이 2024-09-14 1000원 학식, snu.ac.kr 역사 사진관, oga.snu.ac.kr 식당 안내, 2026 연합축제 공지. Youngjae: 테스트는 최소로, 최종 때 열심히.
- 4차(2026-11-29): rpg-deep.js = 스킬 트리(공통 몸/두뇌/사교 + 역할 고유), 전투 2.0(집중력·기절/약화/흔들림, 동료 행동), 동료 최대 2~3명(친밀도 2+), 재료 채집·제작 8종, 던전 301동 지하 실험실(5층, AI 조교 보스, 하루 1번), window.RPGSave v2(SAVE_FORMAT.md, presence().sched, grant()). 메뉴는 menus.js가 window.GameMenu.open(bag|char|skills|quests|ach|party|craft|save)로 열고 Tab/I/K/Q/Esc 키를 가짐. 멀티는 net.js(window.__net)가 RPGSave.collect/apply 사용. 테스트 tests/deeptest.js 12/12.
- 5차(2026-11-29): rpg-life.js 새로 만듦(index.html 태그 없으면 rpg-deep.js가 DOMContentLoaded 뒤 동적 로드; 권장 태그는 rpg-deep.js 다음 줄). 식당 조리사 cook 역할(정의·RANKS는 rpg-more.js, 스킬 가지 ladle/bowl/kitchen·일정은 rpg-deep.js, 기본 능력치 rpg-world.js, 일과는 rpg-life): 배식 러시(메뉴·밥 양·추가 맞추기, 실시간 제한 시간, 팁·콤보, 같은 손님 2번→단골, '늘 먹던 걸로'), 재료 손질, 신메뉴 개발(재료 2개 조합 16종→특식), 남은 반찬 처리, 조리사 사건 8개. 인연(역할 간 사건) 14종: 출석 부르기·결석 사유·면담 시간·학생 연구실 면담·특별 민원·서류 떼기·교수님 심부름·배식 줄·교수님도 줄을 선다·뒷문의 생선·고양이 급식소·산에서 주운 학생증·기사님 인사·캔커피 답례. 학기 이벤트 주간 6개(개강·박람회·중간·축제·기말·방학) 체인 4~5단계+칭호(Mind.eventToday 있으면 따르고 없으면 7일마다 다음 주간). 의뢰 게시판 템플릿 37종(일일 3·주간 2, 관악 코인 상점, 연속 보너스). 관계·선물(arch별 선호, ♥ 하트, 생일 2배, 하트 3·6 이야기, 8에서 우정 배지). 도감(학식·사실 카드 23개·인연·관계·주간), 공동체 꾸러미 6개, 업적 칭호 14개 추가. 저장: RPGSave.register(key,{collect,apply}) → ext.life (SAVE_FORMAT.md). rpg.js에 X("sideHTML")·X("weekStory")·X("minute") 고리, 새 역할 하루 정산 머리기사 버그(heads[driver] 없음) 고침. HUD '생활' 버튼, 허브에 의뢰/달력/도감/꾸러미. API window.RPGLife(open(board|calendar|dex|bundles|regs|hub) 등). 사실 출처: snu.ac.kr/about/symbol/ui, snu.ac.kr/about/history/timeline, oga.snu.ac.kr 식당 안내. 테스트 /tmp 스모크(조리사·러시·의뢰·체인·선물·저장 왕복·교수 출석). 이 머신은 CPU 2개: 브라우저 테스트는 `flock /tmp/pw.lock`로 하나씩.
- 역할 등록 API(5차, 총장 디버그 역할용): `window.RPGRoles.register(id,def)` = `RPG._.addRole(id,def)`, get/list/visible. def.hidden이면 ?debug=1 또는 ?role=<id>일 때만 역할 카드에 보임. ?role=<id>가 등록 전이면 R.pendingRole로 기다렸다 등록 즉시 시작. def 선택 키: look, stats, main, ranks, sig, sigName, sched, start, goalVal, tip, statRows, intro, weekStory.
- 다음 후보: menus.js에 의뢰·도감 탭 붙이기(UI 스레드), 조리사 전용 3D 소품(배식대), 의뢰를 서버 공동 의뢰로, 하트 이야기 확장(♥9~10), 가을 학기 달력, tests/rpgtest.js의 '역할 5개' 기대값 갱신(지금 8개).
Related: [[gwanak-prototype-loop]] [[snu-openworld-game]]
