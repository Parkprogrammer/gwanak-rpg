---
name: gwanak-research
description: 연구실 놀이 researchgames.js, 연구 성과 도장 6개와 게임 속 석사, 박사 칭호
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "연구 관련해서도 재밌는 미니게임을 넣고, 여러 아이디어 적용해봐"

- researchgames.js (deptgames.js 다음). 연구동(b.k==="lab")과 500동 건물 카드에 "🧑‍🔬 연구실 놀이 (6가지)" 버튼 하나만 붙이고, 누르면 고르는 카드(chooser)가 뜬다. 카드가 버튼으로 넘치지 않게 하려는 것.
- 500동(없으면 301동) 앞 '박사과정 선배' NPC, 10~24시, look "grad". MG.mkNpc로 만든다.
- 놀이: honest(유혹은 눌러 거절, 좋은 습관은 떨어지게 둠, 목숨 3), page8(줄일 방법 고르기, 글자 크기와 여백 같은 형식 꼼수는 반려. CLAUDE.md의 쪽수 맞추기 원칙을 놀이로 만든 것), gpu(GPU 4대 칸에 작업 넣기, 급한 데모 두 배), fit(끌어서 직선, 최소제곱과 SSE 비 점수, 마지막 판은 이상치를 빼지 말라는 안내), coffee(커피는 늦게 듣고 손 떨림을 올림, 산책은 떨림을 내림, 띠 안에서만 글자 수), reviewer(심사평에 답, 성실 2점 미룸 1점 따짐 −1점, 시간 넘기면 0).
- 성과 기준 GOAL: honest 100, page8 200, gpu 40, fit 300, coffee 600, reviewer 10. 넘으면 D.stamp[id]. 3개 "게임 속 석사", 6개 "게임 속 박사"(TITLES res3, res6).
- 연구윤리를 비꼬지 않고 정직한 쪽이 이기게 만든다. 실제 학회나 실제 사람 이름은 쓰지 않는다.
- 테스트 tests/researchtest.js.
