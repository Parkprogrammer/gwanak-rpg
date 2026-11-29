---
name: gwanak-debug-sweep
description: 주기적 디버깅(정기 점검) 구조. tests/sweep.js, BUGS.md 절차, 예약 작업, 가려내는 요령
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "주기적 디버깅도 하는 섹션을 하나 만들자." → 버그 수정 스레드 옆에 정기 점검을 두었다.

- 실행기 `tests/sweep.js [출력폴더] [--quick|--static|--only a,b|--part k/n|--timeout 초]`. 정적 검사 7가지 뒤에 `tests/*.js`(shots·enrolltest·run·sweep·_로 시작하는 것 제외)를 하나씩 `tests/run.js`로 돌린다. 테스트마다 출력 모양이 달라서 줄 맨 앞의 PASS/FAIL, `ERRORS`, `TEST ERROR`, 종료 코드, 시간 초과로 판정한다. 결과는 `sweep-report.md`·`.json`과 테스트별 `output.txt`.
- `tests/run.js`는 Playwright 브라우저가 없으면 시스템 Chrome(`/usr/bin/google-chrome`)을 쓴다. `CHROME=경로`로 지정 가능. `NODE_PATH`가 없으면 sweep이 `npm root -g`를 붙인다.
- 절차와 점검 기록은 `BUGS.md` 「주기적 디버깅」. 한 번에 고치는 것은 세 개까지, 큰 수정은 적어만 둔다. 기록 표는 `<!--SWEEP-LOG-->` 표시 바로 위에 새 줄을 넣는다(최근 30줄).
- 예약 작업 「관악 RPG 정기 점검」이 날마다 새 클라우드 세션에서 돈다. 세션은 저장소 `yj-yu/gwanak-rpg`를 붙이고 위 절차를 따른다. main 직접 push가 막히면 HANDOFF의 PR→바로 머지 방식.
- 가려내는 요령: 소프트웨어 렌더링에서는 첫 로딩이 1~2분이라 시간 초과가 흔하다. 한 번 더 돌려 통과하면 흔들림. NPC를 추가한 커밋 뒤의 실패는 시드 고정 난수(`rnd()`)가 밀린 것일 수 있다. 입학 창이 포커스를 잡아 키 입력이 안 먹는 경우도 있다(`document.activeElement.blur()`).
- 새 모듈은 테스트 파일을 같이 넣어야 점검 대상이 된다. 정적 검사 '연결 안 된 모듈'은 루트의 .js가 index.html이나 다른 모듈 어디에서도 불리지 않으면 잡는다.
Related: [[gwanak-prototype-loop]] [[gwanak-wild]]
