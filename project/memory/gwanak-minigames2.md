---
name: gwanak-minigames2
description: 미니게임 2집 minigames2.js, 좋아요·싫어요 수집(서버 /rate /rates), 미니게임 모음 카드
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "미니게임 많이 넣어. 좋아요 싫어요도 받아서 나중에 피드백에 적용하자. 아주 재밌는 것만."

- minigames2.js (minigames.js 다음): 학식 식판 받기(식당·학생회관 카드, 좌우 받기, 한 상=밥1·국1·반찬3 +5, 미역국은 3초 좌우 반전), 조별과제 단톡방(강의동 카드, 핑계 말풍선만 지목, 성실한 말 누르면 감점, 학점), 로봇 몰래 퇴근(옛 이름 대학원생 칼퇴 작전. 2026-11-29부터 붙잡는 쪽은 교수가 아니라 놀아 달라는 연구실 로봇)(연구동 카드, 누르고 있으면 전진, 교수님이 볼 때 0.18초 넘게 움직이면 들킴, 삐걱 신호 중 30%는 가짜), 상스 지키기(74동 앞 '고양이 돌봄이' 8~21시, 사람 음식 손은 눌러 막고 사료·물은 둔다).
- 공통 틀은 MiniGames.open(game). minigames.js에 더한 것: 버튼 누르고 있기([이름, fn(true/false), 강조, 즉시, hold]), game.drag/release, 판 끝나면(state.over) 자동으로 좋아요 줄, 노출 API(mkNpc, nodeNear, register, rateRow, hub, xp, title, tip, sub, banner).
- 좋아요·싫어요: rateRow(id, 이름, 상자). 표는 D.fb[id](이 기기)와 서버 POST /rate {id, v:1|-1}. 서버(world.js rate/rates)는 놀이마다 {up,down} 합계만 store "rate:<id>"에, 목록은 "meta:rateIds". 같은 IP는 놀이마다 하루 한 표(메모리), 바꾸면 덮어씀. GET /rates로 읽는다. 💬 한마디는 Suggest.open("etc", ...)로 건의함.
- 미니게임 모음 카드: MiniGames.hub(), 게임 메뉴 캐릭터 쪽 '🎮 미니게임 모음'. 등록은 MiniGames.register({id, icon, name, where, best}). 지금 8가지(pack, seat, hill, poem, tray, chat, escape, cat).
- id 규칙: 소문자·숫자·-·_ 2~24자(서버가 검사).
- 테스트: tests/minigames2test.js (7/7). 자동 플레이로 만점이 나오므로 점수 구간은 사람 기준으로 따로 봐야 한다.
- 다음 후보: 천원의 아침 줄서기, 자하연 오리 학번 맞히기, 동 번호 타임어택, 축제 주점 타이쿤, 수강신청 대기번호 운. /rates 결과로 싫어요 많은 놀이부터 손보기.
Related: [[gwanak-minigames]] [[gwanak-pack]]
