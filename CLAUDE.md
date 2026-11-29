# 관악 RPG 작업 규칙

## 커밋·배포는 묻지 않고 자동으로
- 작업이 끝나면 테스트(최소 스모크)를 돌리고 `main`에 바로 커밋·push한다. PR이나 "push할까요?" 같은 확인 질문은 필요 없다.
- `main`에 push하면 GitHub Pages가 자동 배포된다(`.github/workflows/pages.yml`). push 뒤 배포 워크플로 결과까지 확인하고 알려 준다.
- 커밋 메시지는 한국어로, 무엇을 왜 바꿨는지 짧게.
- 예외: force push, 히스토리 다시 쓰기, 브랜치 삭제는 하지 않는다.

## 먼저 읽을 것
- `HANDOFF.md`: 구조, 배포, 콘텐츠·데이터 규칙, 남은 일
- `project/memory/MEMORY.md`: 모듈별 결정과 주의점

## 작업 방식
- 승인 묻지 말고 진행한다. 아이디어를 먼저 내고 바로 구현한다.
- `index.html`은 통째로 덮어쓰지 말고 고정된 문자열 기준으로 고친다. 새 기능은 별도 파일 + `window.RPG`/`window.RPGX` 고리, `window.__g`로 붙인다.
- 테스트: `node tests/run.js tests/<name>.js <출력폴더>` (Playwright, 폴더를 직접 서빙).
- 한국어로 소통한다.
