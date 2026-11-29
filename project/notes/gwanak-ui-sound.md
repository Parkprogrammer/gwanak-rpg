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
