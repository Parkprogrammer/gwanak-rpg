---
name: gwanak-core-loop
description: 핵심 재미 고리 core-loop.js — 첫걸음·출석·오늘의 관악·오늘의 목표·학기 여정·해태의 부탁·졸업 앨범·손맛, 다른 모듈을 읽는 위치
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "재미 요소를 더 넣자. 왜 이 게임을 하는지, 그리고 하면서 재미있도록 개선해보자" → core-loop.js(index.html 맨 끝 critters.js 다음), 설계 문서 project/docs/core-loop.md, 위키 core-loop.md, 테스트 tests/coretest.js(?core=1).

- 원칙: 새 시스템 대신 기존 시스템을 하루·주·학기 고리로 엮는다. 보상은 수집·꾸미기·칭호·이야기. 경험치는 출석 때 Balance.grant("daily","core:attend") 한 번뿐, 떠오르는 숫자는 다른 모듈이 준 값(__rpg.xp, __g.P.pay 증가)을 보여 주기만.
- 날짜는 **실제 한국 날짜**(dayKey). 게임 하루(실제 4시간)는 '매일 올 이유'가 못 된다. 학기 = 실제 3~8월 봄 / 9~2월 가을. 주간 도전만 게임 속 학기 주간(floor(G.dayIdx()/7), RPGLife.semNow).
- 오늘의 목표: DG 배열(빛알·안개 칸·스탬프·전설·대화·학식·출석·공부·동아리·의뢰·셔틀·걸음·조각·아재 개그). counters()가 각 모듈 값을 읽고, track()이 늘어난 만큼만(한 번에 상한, 신분 바꾼 틱은 무시) 더한다. 새 목표는 DG에 한 줄 + counters()에 put 한 줄.
- 읽는 곳: Collect.got.size, Explore.cells.size, __explore.frag/hae, Tour.S.stamps, Legends.S.done/step/eggs, __rpgz.t[*].talks/walk, __rpg.cnt.meals/attend/study, Clubs.C.actN/joined, RPGLife.L().board.doneN/dish/facts/links/fr, __rpgid.meta.rides/rings, Memes.S, Mind.W.weather, Mind.eventToday(), RPGLife.todayMenu("점심"), __net.players()/status()/worldMin().
- 학기 여정: TIERS(30단계, 6★마다). 꾸미기는 Custom.UNLOCK[id][1]을 '원래 조건 || 여정 단계'로 감싼다(_core 표시, 기존 해금을 빼앗지 않음). 킥보드 색은 scene의 "mvVehicle" 몸체 재질(원래 #7ed957/#e9776b)만 바꾼다.
- 이야기 '해태의 부탁' CH 10장: 여정 단계로 열리고 기존 진행(해태·조각·전설 fire·동아리·봉인의 고리·스탬프)으로 끝난다. 3장 열릴 때 Legends.start("fire").
- 첫걸음: fresh(저장 없음) + Lv1 + 진행 거의 없음일 때만. webdriver면 건너뜀(?core=1이면 켬). 위쪽 가운데 띠(#core-pill), QuestNav 목표 id core:intro / core:story / core:lucky.
- 화면: 상태판 #cl-btn(📅 오늘), 휴대폰 .ui-quick #cl-qbtn, 겹창 #core-ov(Esc 닫힘), 게임 메뉴 'journey' 탭(menus.js TABS+R.journey → CoreLoop.render). body.ui-clean이면 띠·숫자·콤보 숨김, __uiPrefs.calm이면 움직임 없음.
- 저장: localStorage gwanak-core-v1 + RPGSave.register("core").
- 남은 일: 서버 친구 목록이 생기면 친구 소식·비교, 서버 공통 시드 목표, 이야기 장 연출, 동방 꾸미기 보상, i18n 사전(새 문구 미번역).
