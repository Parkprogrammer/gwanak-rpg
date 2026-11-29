---
name: gwanak-ui-sound
description: 관악 오픈월드 3D의 UI·사운드 모듈(audio.js, ui.js, ui.css), Figma UI 키트, 테스트 실행 방법과 공개 규칙
metadata:
  type: project
  modified: 2026-11-29T00:36:15.377Z
---

2026-11-29 UI·사운드 스레드가 prototype3d에 추가 (원칙은 [[gwanak-prototype-loop]]):
- audio.js: Web Audio 즉석 합성만 사용(음원 파일 없음, 저작권 문제 없음). window.__audio {S, set, play(name), smash(w), cnt, mood}. 시간대별 음악(morning/day/dusk/night/smash), 바람·새·풀벌레·웅성거림, 발소리, 셔틀 엔진·문, 알림 문구별 효과음. 볼륨은 localStorage gwanak.audio.v1.
- ui.js / ui.css: 큰 지도(M, 캠퍼스 안내도 + 동 번호 배지, 검색, "여기로 걷기"), 설정(볼륨·조작법·출처), 다음 수업 줄, 시간표 과목 색, 알림 색, 휴대폰 접이식 상태판(.ui-keep만 보이고 ☰로 펼침; #zin #zout #smBtn은 휴대폰에서 .ui-quick로 이동). window.__ui.
- index.html에는 링크 몇 줄과 sound(w)의 __audio.smash 위임 한 줄만 넣음.
- Figma UI 키트: https://www.figma.com/design/ieIAyBW23BVqieGVe8LgpR (색 변수, 컴포넌트, 상태판·지도 카드 시안)
- 공개 규칙(코디네이터, 2026-11-29): 공유 아티팩트 공개와 테스트 소유는 게임플레이 스레드만. 다른 스레드는 그쪽에 알림.
- 클라우드에서 python http.server 백그라운드 실행이 자동 모드에 막힘. 대신 Playwright context.route로 로컬 폴더를 http://game.local/ 로 제공(스크래치 serve.js/run.js 방식), Google Fonts 요청은 abort.
- menus.js / menus.css: 시작 화면, 일시정지(Esc), 게임 메뉴(Tab; I 가방, K 스킬, Q 퀘스트) 9개 탭 char/bag/skills/quests/ach/party/craft/save/lobby. window.GameMenu.open(tab). 시스템은 RPG 스레드(rpg-deep.js, RPGSave), 화면은 UI 스레드. 테스트 tests/menutest.js.
- 화면 정리(사용자 피드백 2026-11-29 "UI창들 쉽게 끄고 켤수 있어야해 너무 가려"): H 또는 상태판 눈 버튼으로 전체 숨김(body.ui-clean), 상태판 기본 접힘(#hud.ui-folded), 수첩 칸 제목 눌러 접기. 상태 gwanak.uilayout.v1, API window.__uiLayout. 새 HUD 요소는 화면을 덜 가리게, ui-clean 규칙에 추가할 것.

2026-11-29 (오후) UI·사운드 스레드 — 함께하기 화면 정리·공동 이벤트 지도·보스 음악:
- 채팅창(#net-box, net.js 소유)은 ui.css에서 `html body #net-…` 선택자로 덮어씀(z 30→9: 지도·메뉴 창이 위). ui.js가 머리줄 💬 버튼(#ui-chatTog)을 넣어 접기/펼치기(body.ui-chat-min, gwanak.uilayout.v1의 chat.m/chat.d). 휴대폰 기본 접힘, 접힌 동안 새 말은 배지 수+5초 한 줄 미리보기(#ui-chatPeek). 입력창에 포커스하면 잠깐 펼치고 끝나면 다시 접음.
- 휴대폰(≤760px): 채팅은 오른쪽 아래 bottom 150px(조이스틱·달리기·행동 버튼 위), 이모트 한 줄 가로 스크롤. 키보드: visualViewport로 --ui-kb 계산, 입력 중 body.ui-typing이면 입력줄이 키보드 바로 위로. 수첩(#side) 펼치면 채팅은 머리줄만.
- CSS 변수: --ui-hud-b(상태판 아래 끝), --ui-top-b(+공동 이벤트 줄), --ui-top-c(+운영 공지 #net-notice). 휴대폰에서 #net-event → 공지 → #toasts 순으로 상태판 아래에 쌓임. #net-event의 "|" 구분선은 span.ui-evsep로 바꿔 휴대폰에서 두 줄.
- body.ui-clean(H)에 #net-box, #net-event, #net-notice, #ui-miniov 추가.
- 큰 지도(M): ⚔️ 공동 보스(__net.boss.spot→__net.place), ⚡ 번개 모임(__net.meetup.spot) 맥동 원+남은 시간, 화면 밖이면 가장자리 화살표. 왼쪽 위 이벤트 카드(#ui-mapev) 누르면 선택 → "여기로 걷기"(walkTo). 다른 접속자 점 유지. #net-event를 누르면 지도에서 해당 장소. __ui에 showEvent(k), focusAt(x,z,s), events() 추가.
- 미니맵 위 겹침 캔버스(#ui-miniov): 접속자 점, 보스·모임 아이콘(밖이면 가장자리+거리). 미니맵은 북쪽 위, 캔버스 1px≈2.2m.
- menus.js 함께하기 탭(__net 있을 때 lobbyNet): 운영 공지, 접속 상태, 공동 이벤트(지도에서 보기), 채널(channels()→{ch,n,cap}, channel(), switchChannel), 사람들(sameCh 다른 채널 표시, 지도/차단 block·blocked(id)/신고 report(id,why,m) why=abuse|spam|name|cheat|privacy|etc), 안전 안내. 각 API는 함수가 있을 때만 버튼을 보임. net.js 로비 .chans·근처 패널 ⋯ 차단/신고와 같은 API를 씀(중복 동작 없음).
- audio.js: 음악을 분위기별 재생기(player)로 바꿔 진짜 크로스페이드(보스 2.2초, 부수기 0.7초, 시간대 4초). 새 분위기 boss(D 프리지안, 8분음 베이스 오스티나토, 3-3-2 북, 금관 찌르기·징; 체력 35% 아래면 8% 빠르고 선율 한 옥타브 위). 0.5초마다 __net.boss를 보고 140m 안(나갈 땐 170m, 건물 안 제외)이면 boss. 효과음 chat(600ms 간격 제한), hit, bossAppear(뿔나팔+징), fanfare(격파), bossGone(시간 끝), meetup, meetupWin, highfive. 설정 S.chatSnd(false면 함께하기 소리·보스 음악 끔). __audio.net으로 상태 확인.
- 설정: 소리에 '채팅·함께하기 알림음', 새 '접근성' 칸(글자 크기 기본/크게/아주 크게 = body.ui-fs1/ui-fs2 zoom 1.12/1.25, 흔들림·움직임 줄이기 = body.ui-calm: 애니메이션 끔+부수기 화면 흔들림을 renderer.render 감싸 걸러 냄). window.__uiPrefs.calm/fs를 다른 모듈이 읽어 연출을 줄일 수 있음. __uiLayout에 setA11y, save 추가.
- 테스트 주의: config.js에 실서버 주소가 있어 테스트 중 실서버 로비(#net-lobby)가 뜨면 클릭을 막는다 → ?server=off로 돌릴 것(tests/run.js 복사본에서 URL만 바꿔 씀). CPU 2개라 브라우저 테스트는 `flock /tmp/pw.lock`으로 한 번에 하나씩.
