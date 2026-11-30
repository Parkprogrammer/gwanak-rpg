---
name: gwanak-robo-duck
description: 로봇 쀽이 뺙이(robo-duck.js, legends/p31): 공대 꽥꽥공작소가 로봇 오리를 만드는 전설과 자하연의 로봇 오리 둘
---
# 로봇 쀽이 뺙이 (2026-11-30)

사용자: "자하연 오리, 쀽이 뺙이 추가해줘", 이어서 "공대에서 로봇 쀽이 뺙이를 만들고 있다 퀘스트로".

- 실제 쀽이(2019년 여름 떠남), 뺙이(2022년 2월 떠남)는 대학신문 보도(legends/p08 `ducks` 전설, tour.js 상식). **실제 오리를 살아 있는 것처럼 그리지 않는다.** 그래서 오리들을 기억하는 공대 동아리 '꽥꽥공작소'(지어낸 이름)가 로봇 오리를 만드는 이야기로 했다. lore에 실화와 지어낸 부분을 나눠 적었다.
- 전설 `robo_duck`(legends/p31-robot-ducks.json, 분류 '마음에 남는 이야기'): 0 302동 포스터(잉어 팬클럽 메모) → 1 자하연 소리 채집(stay 4, 깃발 rd_vpy, rd_vbya) → 2 자하연식당 11~15시, 덱 때문에 관절이 아팠던 이야기로 '발은 말랑하게'(솜씨 hand 또는 study) → 3 302동 몸통(페트병, 3D 프린터, 손재주 2면 잉어 피하는 센서) → 4 자하연 진수식 9~19시 stay 5. 보상 칭호 '꽥꽥공작소 명예 부원', 배지 lg_roboduck, 회상 카드, 아이템 rd_chip(진수식 선택지). 에그 rd_duet, 잡담 4줄.
- robo-duck.js(window.RoboDuck, idle-mods 쉬는 틈 모듈, ?roboduck=0): 전설 4단계부터 자하연에 로봇 오리 둘. 하얀 몸, 주황 부리, 목 띠와 안테나 불이 쀽이 노랑, 뺙이 하늘색, 말랑 물갈퀴. 반경은 details.js 오리처럼 연못 꼭짓점 최소 거리 × 0.6. 물 위에서만, 잉어는 쫓지 않는다. 연못가 표지판 「로봇 쀽이 뺙이 / 쀽이, 뺙이를 기억하며」.
- E(연못 가까이): 카드에서 '쀽!', '뺙!', 둘 다 부르기 → 내 쪽 물가로 헤엄쳐 와 한 바퀴 돌고 말풍선. 게임 하루 첫 부르기에 Balance 'roboduck'(XP 25, 인맥 1). 둘 다 부르면 에그 rd_duet. 저장 `gwanak-roboduck-v1`(calls, py, bya, day).
- 그리기 호출: 몸 2, 안테나 불 2, 이름표 2(40m 안), 표지판 1. 연못에서 200m 밖, 건물 안이면 숨김.
- 테스트: `node tests/roboducktest.js`(Node), 화면 `node tests/run.js tests/roboduckshot.js <폴더>`.
- 같은 연못의 다른 오리: details.js 일반 오리 5(InstancedMesh), zone-match.js 흰 오리 1, pets.js 길들이는 오리. 로봇은 안테나와 이름표로 구분된다.
