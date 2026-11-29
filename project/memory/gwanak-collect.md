---
name: gwanak-collect
description: 빛알 수집 collect.js 구조, 배치 규칙, 보상, 성능 주의점, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "수집 요소도 많이 넣어. 로스트아크 모코코 수집처럼." → collect.js (explore.js 다음 로드, Explore의 구역을 쓴다).

- 형식만 빌렸다: 곳곳에 숨은 작은 수집품, 구역별 n/m 집계, 누적 단계 보상. 이름·모양·문구는 전부 자체 제작(빛알 = 교훈 '진리는 나의 빛'의 빛). 원작 명칭·캐릭터는 게임 안에 쓰지 않는다.
- 빛알 250개: 구역 8곳 × 28 + 바깥 길 26. rng(9100+구역×131)로 길 노드 둘레 5~22m(20%는 22~45m)에 놓는다. 건물 밖, 서로 26m 이상(자리가 모자라면 14m). k%7==3 밤빛알, k%9==5 잠든 빛알.
- 캠퍼스 데이터(campus.json)가 바뀌면 자리가 바뀐다. 저장은 "구역:순번" id라 개수는 유지된다.
- 골프공 18개: rng(1975), 모든 길 노드에서 30m 이상, 서로 160m 이상, 캠퍼스 구역 안. 나침반에 안 잡힌다. 스코어카드 문구는 지어낸 농담이라고 카드에 밝힌다.
- 단계 보상(정문 95m 안에서만 수령): 10 칭호, 25 체력 환급 +0.05, 50 나침반(60m 근접 알림), 80 돈, 120 방향 화살표(300m), 160 xp ×1.05, 200·250 칭호와 돈.
- 성능: InstancedMesh 3개(빛알, 빛기둥, 골프공). 프레임마다 플레이어 둘레 60m 칸의 빛알만 행렬 갱신, 나머지는 y=-999에 숨김. frustumCulled=false. frame 한 번 0.3ms 미만(테스트에 포함).
- window.Collect {S, book, claim, SEEDS, BALLS, got, golfGot, zoneGot, zoneTot, frame, pick, awake, chip, LADDER, mesh}. 저장 gwanak-collect-v1.
- 테스트: NO_ASSETS=1 node tests/run.js tests/collecttest.js /tmp/out (10/10).
- 다음 후보: 계절 한정 빛알, 건물 안(로비) 빛알, 멀티에서 수집 순위, 250개 보상으로 발자국 빛 효과, 큰 지도 표시.
Related: [[gwanak-explore]]
