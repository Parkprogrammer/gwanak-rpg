---
name: gwanak-minigames
description: 미니게임 모음 minigames.js 구조, 공통 작은 화면 틀, 새 미니게임 붙이는 법
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "다른 서울대를 대표하는 재미있는 위트 있는 미니게임도 추가해." (팩차기 pack.js 다음) → minigames.js.

- 게임 셋: 중도 자리 사수(중앙도서관 건물 카드 버튼, 30초 두더지 잡기, 가방 자리는 벌칙, 15초부터 시험기간), 공대 언덕 등교(언덕 아래 '공대 등산부원' 7~20시, 왼발·오른발 번갈아, 같은 발=비틀, 숨 게이지, 08:51→09:00, 아래 비·위 눈, 직통 302동 셔틀 지나감), ㄱㅅㄷ 삼행시(정문 옆 '풍수 할아버지' 6~22시, 카드 UI, 골라 짓기/직접 짓기/명예의 전당).
- 공통 틀 mgOpen(game): game = {title, w, h, buttons:[[이름, 함수, 강조, 즉시(pointerdown)]], start(), step(dt), draw(ctx), key(k,down,repeat)→쓰면 true, tap(x,y)}. 열면 G.setSpeed(0), 닫으면 되돌림. window capture 키 리스너로 본 게임에 키가 안 샌다. Esc로 닫힘.
- 느린 기기: loop가 실제 시간을 1/120초씩 나눠 step. 테스트는 MiniGames.cur.manual=true 후 MiniGames.sim(dt)를 직접 돌린다.
- 삼행시 직접 짓기: 한글 음절을 풀어 첫소리 확인(ㄱ/ㄲ, ㅅ/ㅆ, ㄷ/ㄸ 허용). 입력창은 keydown 등을 stopPropagation(본 게임이 window keydown에서 E·스페이스로 interact를 부르므로). 점수는 낱말 해시 + 같은 갈래 보너스 + 특별 조합 10개(99점). 90점 넘으면 관악당 피드(로컬)에 올린다.
- 역대 해석 '고스톱·소주·담배'는 소스북의 학생 구전. 정답 '국립·서울·대학교'와 함께 명예의 전당에만 보여 준다.
- 보상: 경험치는 하루 첫 판만(balance.js 취지). 칭호: 자리 사냥꾼(12)·중도 자리의 신(20)·남의 가방은 건드리지 않는다, 9시 출석 성공·08:57의 전설·공대 언덕이 평지로 보인다(5번), ㄱㅅㄷ 시인(90)·정문에 새길 시(99). 관악어 사전에 '삼행시', '정문엔 비, 301동엔 눈' 추가.
- 테스트: tests/minigamestest.js (5/5).
- 다음 후보: 천원의 아침 줄서기(새치기 막기), 자하연 오리 학번 맞히기, 동 번호 빨리 찾기 타임어택, 셔틀 기사 "중간엔 안 서요" 버티기, 축제 주점 타이쿤. 새 게임은 같은 틀에 game 객체 하나와 NPC 한 줄(mkNpc)이면 된다.
Related: [[gwanak-pack]] [[gwanak-lexicon]]
