---
name: gwanak-wild
description: 야생의 관악 wild.js(조우·기싸움·도감) 구조, 규칙, 다른 모듈과의 경계, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: 깜짝 요소로 조우·턴제·도감. 조건은 "꼭 사람일 필요 없음, 귀찮지 않게, 레어한 재미". 처음 만든 세션은 push 권한이 없어 패치로만 남았고, 그 패치는 다음 세션에서 찾을 수 없었다. 그래서 설계 문서(프로젝트 `claude/야생의-관악-조우-시스템.md`)대로 최신 main 위에 다시 만들어 넣었다.

- **주의(2026-11-29)**: main의 wild.js는 2D 화면판(첫 설계 기준)이다. 다른 세션에 3D 대결·역할별 기술 4개·레벨 난이도·공동 보스 반격을 넣은 더 새 판이 패치 `gwanak-wild-3d.patch`(`21827e2` 기준, 테스트 37항목)로만 남아 있다(프로젝트 문서 `claude/야생의-관악-조우-시스템.md`가 그 판을 설명). 그 패치를 구하면 wild.js·tests/wildtest.js는 패치 것으로 바꾸고, index.html 스크립트 줄·위키·HANDOFF 줄은 이미 있으니 겹치는 부분만 건너뛴다. 저장 키와 도감 형식(`gwanak-wild-v1`)이 같은지 확인할 것.
- index.html에서 explore.js 다음 한 줄. `RPGX.frame`만 감싼다(interact·hint는 건드리지 않음). 화면은 자체 전체 화면 창 `#wildBox`(카드 `#card`를 쓰지 않는다), 도감만 `G.cardOpen`.
- window.Wild {S, WILD, SP, start(id,{shiny}), close, dex, setRate, pick, candidates, ctx, roll, frame, choose(i), chance, battle, blocked}. 테스트용: `Wild.rnd=fn`(난수 바꾸기), `Wild.force=true`(webdriver에서도 굴림), `Wild.cool`, `Wild.walked`.
- 굴림: 야외에서 걸은 100m마다 3%(rare)·7%(some), 쿨다운 240초·110초(performance.now 기준), 도망 뒤 1.5배, 첫 만남 전에는 20%. 한 프레임에 30m 넘게 움직인 것(순간 이동·해태 물길)은 걸은 거리로 치지 않는다.
- 안 나오는 때: 건물 안, 셔틀, 카드 열림, 속도 0, 부수기, GameMenu, QuestNav.auto, 옷장, 큰 지도, 화면 30% 넘게 가리는 고정 창. navigator.webdriver면 무작위 조우가 꺼진다(다른 테스트를 방해하지 않게). `?wild=on`으로 켜고 `?wild=off`로 끈다.
- 대결 중: `G.setSpeed(0)`으로 게임 시간을 세우고 끝나면 되돌린다. 키 입력은 capture 단계에서 먼저 받아 다른 단축키로 새지 않게 한다. 오른쪽 아래 언어 버튼은 잠깐 숨긴다.
- 수치: 내 기세 40+레벨×2(최대 70). 기술 세기 = 9+지능×1.3 / 9+매력×1.3 / 7+체력×0.9 (+0~4, 능력치는 15까지만 반영). 약점 1.6, 내성 0.6. 등록 확률 0.18+0.68×꺾은 비율+운×0.02(+필살기 보너스), 전설 ×0.65.
- 콘텐츠 규칙: 상대는 사람이 아니다. 들개 없음. 고양이는 `cat:true`라 겨루기 메뉴 자체가 없고 먹이 선택지도 없다. 작은 동물은 `animal:true`, 눈싸움으로만 쓴다. 깨알 사실(fact)은 소스북에서 확인된 것만.
- 월 조건(모기 6~9월, 첫눈 11~12월)은 게임 날짜와 실제 날짜 가운데 하나만 맞아도 된다(게임 달력이 3월에 시작해서).
- 테스트: `NO_ASSETS=1 node tests/run.js tests/wildtest.js /tmp/out` (20/20).
- 다음 후보: 등록한 상대를 동료로, 멀티 순위·전설 출현 공지, 한정 상대, 영어 번역.
Related: [[gwanak-explore]] [[gwanak-debug-sweep]]
