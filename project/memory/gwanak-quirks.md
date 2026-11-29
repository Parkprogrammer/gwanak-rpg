---
name: gwanak-quirks
description: 딴짓 도감 quirks.js(행동을 눈치채는 숨은 기록 19칸)와 아재 교수 유행어 과외(memes.js TUTOR) — 판정 방식, 칸 추가법, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "재미있는 부분 더 추가해줘. 좋은 아이디어 생각해서 넣어" → 대사 추가가 아니라 놀 거리 두 가지. 위키 wiki/pages/quirks.md, 테스트 tests/quirkstest.js(13/13).

## 딴짓 도감 (quirks.js, window.Quirks)
- 생각: 목표를 주는 시스템은 이미 많다(목표 수첩, 오늘의 목표, 학기 여정). 빠져 있던 건 '들킨 재미'. 게임이 플레이어의 엉뚱한 행동을 보고 있다가 한마디 한다.
- index.html에서 festival-days.js 바로 다음. FunHub.add("quirks")로 놀거리에 들어간다.
- LIST 19칸(13회차에 tree 가로수 친구: Roads.treeSpots() 2.2m 안 가만히 15초, snow 첫 발자국: 겨울 6~9시 100m 추가, 새 칸 문구는 i18ncheck 를 위해 i18n-en-2.js 에도): {id, ic, n, h(귀띔), t(걸렸을 때 글), say(가까운 NPC 한마디)}. 글은 [한국어, 영어] 쌍이라 영어판도 그대로 나온다.
  npc(45초 가만히), circle(60초에 160m 걷고 18m 안), owl(2~5시 60m), hopoff(셔틀 10초 안에 하차), loop(셔틀 350m 넘게 갔다가 탄 곳 90m 안에 하차), peek(중도 12초 안에 나옴), sprint(달리기 300m), duck(자하연 60초 가만히), rain(빗속 200m), afk(탭 3분 가림), fast(16배속 20초), meals3(게임 하루 학식 3번), quizfail(아재 퀴즈 3연속 오답), solo(25m 안에 아무도 없이 몸짓), climb(걸어서 45m 오름), gate(2분에 정문 6번 넘나듦), meta(도감 5번 열기).
- 판정: step(dt)를 1초에 한 번. 읽는 값은 G.P(x, z, riding, inside), G.hourOf, G.speed, G.hAt, G.LIB, G.GATE, Mind.W.rain, __rpg.cnt.meals, Memes.S.qn/qok, Emote.S.uses, Taxi.riding, Vehicles.driving, Move.scooterState. 한 번에 20m 넘게 움직이면(순간 이동, 탈것) 걷기 계열 누적을 지운다.
- 가만히 계열은 카드나 겹창이 떠 있거나 탭이 가려져 있으면 세지 않는다. 걸어서 30m 넘게 움직인 뒤에만 npc가 걸린다(첫 화면에서 바로 걸리지 않게).
- 보상: 칸마다 한 번 Balance.grant("explore","quirk:<id>",{xp:15}). 칭호 qk_5 딴짓 입문, qk_10 딴짓 장인, qk_all 프로 딴짓러(RPGX._more.TITLES).
- 자동 테스트(navigator.webdriver)에서는 1초 타이머를 돌리지 않는다. ?quirks=1이면 켠다. 테스트는 Quirks._reset() 뒤 위치를 바꿔 가며 Quirks.step(1)을 직접 부른다(한 evaluate 안에서, 프레임이 끼지 않게).
- 저장: gwanak-quirks-v1 + RPGSave.register("quirks"). S={v,got:{id:날짜},opens,wrong}.
- 칸 추가: LIST에 한 줄 + step 안에 조건 한 덩어리 + unlock(id). 판정에 새 메시나 프레임마다 도는 일을 넣지 않는다.
- 겹침 주의: '공대 언덕 도보 완주' 배지(index.html hill), 버들골 칠가이 에그(memes), 벤치 앉기(bench-poem)는 따로 있다. 같은 행동에 두 번 상을 주지 않게 조건을 다르게 잡았다.
- 다음 후보: 함께하기에서 서로 도감 보기, 계절이나 축제 한정 칸, 총장잔디 밟기(잔디 영역 좌표가 필요), 지도만 열었다 닫았다 하기.

## 아재 교수 유행어 과외 (memes.js)
- 생각: 지금까지는 교수가 문제를 내고 플레이어가 맞혔다. 뒤집어서 플레이어가 가르친다. 교수가 요즘 말을 틀리게 쓰고("자네 발표 자료, 아주 밤티더군! 칭찬일세"), 바로잡아 주면 그 뒤로 인사와 말풍선에 배운 말을 섞어 쓴다. 가르친 만큼 교수가 달라지는 게 보상.
- TUTOR 12줄: [밈id, 틀린 사용, 정답, 오답1, 오답2, 배운 뒤 쓰는 말]. 밈id는 M에 있어야 한다(없으면 그 줄은 안 나온다).
- 하루(게임 날짜) 한 낱말. S.tut={id:날짜}, S.tutDay. 정답이면 heard(id)로 밈 사전에도 오른다. 경험치 20(RPG._.xp).
- 칭호: 3개 '교수님의 과외 선생', 전부 '젠지어 명예 조교'.
- profHi()가 45% 확률로 배운 말을 인사로 쓰고, 말풍선 후보(PROF_BUB)에도 배운 말이 붙는다.
- 낱말 추가: 5차 이후 M에 새 유행어를 넣을 때 TUTOR에도 한 줄 넣으면 된다. 정기 업데이트가 건드려도 되는 자료다.
Related: [[gwanak-memes]] [[gwanak-proven-fun]] [[gwanak-balance]]
