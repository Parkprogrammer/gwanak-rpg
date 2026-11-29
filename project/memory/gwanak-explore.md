---
name: gwanak-explore
description: 탐험 모듈 explore.js 구조, 배치 규칙, 다른 모듈과의 경계, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "재미 요소를 많이 넣어. 탐험 요소랑." → explore.js (index.html에서 rpg-goals.js 다음 한 줄, __g를 기다렸다 붙음).

- 경계: 명소 스탬프·코스·사진·쪽지는 tour.js, 전설·이스터에그는 legends.js, 반짝이 보물은 rpg-story, 조우·도감은 wild.js(다른 스레드, 아직 main 밖). explore.js는 "어디를 밟았나"와 "숨긴 것 찾기"만 맡는다.
- window.Explore {S, book, chronicle, tower, clover, newHunt, huntCard, VISTA, FRAG, HAE, ZONES, reveal, totalPct, points, rank, find, frame, ...}. 저장 localStorage gwanak-explore-v1(판을 넘어 이어짐, 서버 저장에 실림).
- 안개 지도: 길 노드(G.NODES)가 있는 60m 칸만 센다. 구역은 기준점 8곳 중 가장 가까운 곳(520m 넘으면 '캠퍼스 바깥 길'). 전체 탐험률은 바깥 길을 빼고 계산.
- 전망 포인트: 자하연에서 1.7km 안의 길 노드 중 높은 순으로 380m 이상 떨어뜨려 6개. 이름은 가까운 건물에서 딴다. 데이터가 바뀌면 자리가 바뀔 수 있다.
- 숨기는 규칙 hideNear(기준점, id, lo, hi): 기준점 둘레 lo~hi m의 길 노드 하나를 id 해시로 고른다. 늘 같은 자리, 길에서 닿는 자리, 건물 밖.
- 시간의 조각 문장은 소스북·전설 팩에서 출처가 확인된 사실만. 새 조각을 넣을 땐 출처부터.
- 해태 물길은 설화 속 해태를 빌린 빠른 이동. 실제 맨홀·저류조 출입을 연상시키는 표현은 피했다(폐허 탐험 금지 원칙).
- 보물 쪽지는 화살표가 없다(큰 지도에서 동 번호를 찾게 하려는 것). 힌트를 쓰면 보상 절반.
- RPGX.interact/hint/frame을 fun.js처럼 바깥에서 감싼다. 카드가 열려 있으면 내 상호작용은 양보한다.
- 테스트: NO_ASSETS=1 node tests/run.js tests/exploretest.js /tmp/out (10/10). 전설 카드가 자리에 따라 먼저 뜨므로 테스트에서는 카드를 닫고 누른다.
- 다음 후보: 큰 지도(M)에 안개·표식 겹쳐 그리기, 멀티에서 남이 쌓은 돌탑 보이기, 계절 한정 숨김 장소, 영어 번역.
Related: [[gwanak-tour-module]] [[gwanak-legends-module]]
