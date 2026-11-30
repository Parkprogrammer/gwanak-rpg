# 여러 세션(병렬 작업)으로 개발하는 방법

다른 Claude 계정이나 새 세션이 이어받을 때 읽는 문서. 2026-11-30 기준.

## 역할
- 코디네이터 세션 하나가 사용자와 대화하고, 일을 나눠 서브 에이전트(각자 git worktree)에게 맡긴다.
- 에이전트는 자기 worktree에서 작업하고 커밋, `git pull --rebase origin main`, `git -c push.negotiate=true push origin HEAD:main`.
- 코디네이터는 보고를 받으면 반드시 `git merge-base --is-ancestor <해시> origin/main`으로 main에 들어갔는지 확인한 뒤 사용자에게 알린다(보고만 하고 안 올린 적이 있었다).

## worktree 만들기
```
git worktree add -b <브랜치> /tmp/<이름>-wt origin/main
```
`tools/merge.sh <worktree> <커밋메시지파일>`: 커밋, rebase, 비JS 충돌은 양쪽 살리기, JS/HTML 충돌이면 멈춤(직접 해결). push는 하지 않는다.

## 에이전트에게 주는 공통 규칙 (작업 지시에 붙인다)
- 먼저 CLAUDE.md와 project/memory/MEMORY.md를 읽는다.
- 한국어 화면 문구, 같은 커밋에 영어(I18N.L, i18n-en-2.js, 데이터 en 필드). `node tests/i18ncheck.js` 새 누락 0.
- 가운뎃점(·) 금지. 실명 금지(snupi.js 예외). 노래 가사(교가, 과가 포함) 금지. 로드뷰, 남의 3D 베끼기 금지. 은행, 기업 로고 금지.
- 비하 없는 웃음(CLAUDE.md '비하 없는 웃음'). 종교, 군 관련은 존중하는 톤.
- 테스트는 최소: 문법 검사와 Node 검사, 브라우저는 필요할 때 한 번(`flock -w 900 /tmp/pw.lock`, 동시에 여러 브라우저 금지).
- 첫 화면 용량: `node tools/loadsize.js` 통과 유지. 큰 데이터는 나중에 받기.
- server/는 옛 클라이언트와 저장을 깨지 않게, `node tests/servertest.mjs` 통과.
- 강제 push 금지. index.html script 줄 충돌은 양쪽 줄을 모두 살린다.
- Higgsfield(이미지 생성)는 최소로, 에이전트가 직접 부르지 않고 코디네이터가 모아서. 3D 생성 안 함.
- 커밋 메시지는 한국어, 끝에 그 세션의 Co-Authored-By / Claude-Session 줄.

## 정기 작업
원래 계정에는 예약 작업이 있었다: 매시간 자가 개선(버그 → QA → 개선 하나 → 작은 콘텐츠, project/memory의 hourly-log), 밈과 건의 정리(월, 목), 아침 브리핑, 서버 사용량 확인. 계정에 묶여 있어 따라오지 않았다.
2026-11-30 새 계정으로 옮김: 서버 사용량과 아침 브리핑은 GitHub Actions `ops.yml`(`tools/ops_check.mjs`, AI 없이 이슈로 알림), 자가 개선과 밈/건의 정리는 작업 문구만 두고 사람이 대화에서 돌린다. 자세한 것과 문구는 `project/memory/scheduled-tasks.md`.

## 사용자 결정 요약
CLAUDE.md의 각 절에 날짜와 원문이 있다. 최근 것: 하루 2시간 공동 시계와 혼자일 때 ×8 배속(net.js), 녹음 BGM은 CC0만(audio/bgm/SOURCES.md), 1981년 '노루 jumping' 일화는 인물 지칭 없이 선택지와 직역 시인 퀘스트로, 직업 복장 고정(스님, 목사), 시트콤 등장인물 탭 없음.
