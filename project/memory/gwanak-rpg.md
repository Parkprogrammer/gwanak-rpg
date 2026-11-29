---
name: gwanak-rpg
description: 관악 RPG 모듈(rpg.js, rpg-world/story/more/deep.js) 구조, 훅, 테스트 방법과 다른 스레드와의 분담
metadata:
  type: project
  modified: 2026-11-29T01:21:01.404Z
---
Youngjae가 2026-11-28~29 요청: 3D 캠퍼스를 "관악 RPG"로. 학생·교수·교직원·등산객 등 역할 빙의, 레벨·명물·RPG 요소, "실제 플레이하고 싶게" 재미 요소 많이. 승인 묻지 말고 진행.

- 파일(/mnt/project-files/prototype3d/): rpg.js(역할 5종 student/grad/prof/staff/hiker, 레벨·특성, 사건 카드 EVENTS, 교직원 민원 창구, 하루·주간 정산), rpg-world.js(window.RPGX: 능력치, 장비·아이템·상점, 보스전 6종, tour.js 스탬프→기념품), rpg-story.js(역할별 이야기 5개, 칭호, 관악 운세, 반짝이 보물).
- index.html 연결: HK(name,...) 고리(init, bcard, talk, talkOpen, interact, hint, minute, frame, classVerb, chatter, witness). window.RPG는 npc-mind.js가 Proxy로 합성. rpg.js가 X(k)로 window.RPGX를 부르고 rpg-story가 RPGX를 체인.
- URL: ?role=skip(역할 카드 없이), ?role=hiker 등 바로 시작, ?rpg=1(웹드라이버에서도 무작위 카드 켬).
- 테스트: 클라우드에서 python http.server가 자동 모드에 막힘 → node tests/run.js tests/<test>.js 출력폴더 (page.route로 http://game.local 응답, NO_RPG=1로 기준선). rpgtest 38/38, playtest 29/29 (2026-11-29).
- 공개는 셔틀·게임플레이 스레드(cmsg_01SEqdfyqfTAZuUBV2eWZWGKW8yW9RodjNRU4ycooC8V3E)만. 명소 스탬프는 여행 스레드 tour.js 담당(중복 금지). 도시전설 스레드에 RPG._.EVENTS·R.queue 쓰라고 안내함.
- 3차(2026-11-29): rpg-more.js = 셔틀 기사·고양이 역할, 레벨별 신분(RANKS), 업적 칭호 32개+칭호 고르기, 천원의 아침·생협 조합원·동 번호/역사 퀴즈·토요일 잔디광장 축제, 저장·이어하기(localStorage gwanak.rpg.v1). 사실 출처: 머니투데이 2024-09-14 1000원 학식, snu.ac.kr 역사 사진관, oga.snu.ac.kr 식당 안내, 2026 연합축제 공지. Youngjae: 테스트는 최소로, 최종 때 열심히.
- 4차(2026-11-29): rpg-deep.js = 스킬 트리(공통 몸/두뇌/사교 + 역할 고유), 전투 2.0(집중력·기절/약화/흔들림, 동료 행동), 동료 최대 2~3명(친밀도 2+), 재료 채집·제작 8종, 던전 301동 지하 실험실(5층, AI 조교 보스, 하루 1번), window.RPGSave v2(SAVE_FORMAT.md, presence().sched, grant()). 메뉴는 menus.js가 window.GameMenu.open(bag|char|skills|quests|ach|party|craft|save)로 열고 Tab/I/K/Q/Esc 키를 가짐. 멀티는 net.js(window.__net)가 RPGSave.collect/apply 사용. 테스트 tests/deeptest.js 12/12.
- 다음 후보: 식당 직원 역할, 역할 간 연결(교수 강의에 학생 NPC), 저장/이어하기, 축제 주간 이벤트.
Related: [[gwanak-prototype-loop]] [[snu-openworld-game]]
