---
name: gwanak-happen
description: campushappen.js, 대학교에서 생길 법한 일을 놀이로 만든 6가지와 붙인 자리
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "재미있는 것들을 더 넣어줘. 대학교에 일어날 법한 것들 중에서 컨텐츠로"

- campushappen.js (researchgames.js 다음). 놀이 omr, roll, photo, umbrella, parcel, recruit. 저장 gwanak-happen-v1.
- 자리: 강의동 카드에는 버튼 하나(🎒 강의실에서 생긴 일, 고르는 카드에서 OMR과 출석). 도서관 카드에 우산, 비가 오면(window "gwanak:weather" 이벤트 detail.rain) 모든 건물 카드에 우산. 기숙사 카드에 택배. 63동(또는 G.SU) 카드와 앞 NPC '동아리 홍보 부원' 11~18시에 리크루팅. 정문 앞 NPC '사진관 기사님' 9~17시에 단체 사진.
- 이미 있는 놀이와 겹치지 않게 골랐다(minigames 1~3집, 학과, 연구실, 에그 드랍, 차 빼기, 알바 gigs, 축제 festival-days 확인).
- 출석 놀이의 내 이름은 지어낸 '이관악'. 다른 이름도 모두 지어낸 것. 리크루팅의 수상한 권유(인생 상담, 좋은 말씀, 부업 모임)는 캠퍼스 안전 안내 겸 거절하면 점수.
- OMR: 모르는 문제를 칠하지 않고 '건너뛰기'로 비워야 한다. 칠해 버리면 뒤 답이 한 칸씩 밀려 '밀려썼다' 결과.
- 테스트 tests/happentest.js.

- 2026-11-30: 리크루팅은 게임 달력 3월과 9월에만(건물 놀이와 홍보 부원 NPC when). 단체 사진은 평소엔 과 단체 사진, 2월과 8월에만 졸업 사진. 강의동 "강의실에서 생긴 일" 카드는 없애고 OMR과 출석을 놀이 묶음에 따로 넣었다(lectureCard 함수는 남김).
