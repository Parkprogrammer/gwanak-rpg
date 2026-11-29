# 영어판 (English)

> 마지막 갱신: 2026-11-29, 관련 파일: `i18n.js`(window.I18N, 전환, 끼워 넣기), `i18n-en.js`(사전, 생성물), `tools/i18n/`(extract.js, build.js, mkbatch.js, `tierN.json`, `en-tierN.tsv`)

## 플레이 방법

- 화면 **오른쪽 아래 언어 버튼**으로 한국어 ↔ English를 바꿉니다. 바꾸면 페이지가 새로 고쳐집니다.
- 바로 영어로 열기: https://yj-yu.github.io/gwanak-rpg/?lang=en (한 번 고르면 브라우저가 기억합니다, `?lang=ko`로 되돌림).
- 아직 번역이 없는 글자는 한국어 그대로 나옵니다.

## 시스템 규칙

- 게임 코드는 그대로 두고, **화면에 나오는 글자를 사전으로 바꿔 끼웁니다**.
  - DOM 글자와 `title`, `aria-label`, `placeholder`: 생길 때마다 번역(MutationObserver).
  - 캔버스 글자(이름표, 지도 라벨): `fillText`, `strokeText`, `measureText`를 감싸 번역.
  - `alert`, `confirm`, `prompt`, 문서 제목.
- 사전 찾는 순서: 통째로 → 숫자를 `{#}`로 바꾼 틀 → `, `, ` | `, ` / `, 줄바꿈으로 나눈 조각별.
- 언어 저장: localStorage `gwanak-lang`.

### 지금 번역된 범위 (2026-11-29 커밋 기준)

| 범위 | 상태 |
| --- | --- |
| 첫 화면(본체, UI, 메뉴, 로딩, 로그인, 역할, 직업, 건물 이름) | 번역됨 |
| 꾸미기, 멀티플레이, 공동 보스, 스킬, 여행 수첩 | 번역됨(2단계 일부) |
| NPC 대사, 관악당 글, SNUPI 이스터에그 | 번역됨(2단계 일부) |
| 전설 팩 1~11집 | 번역됨 |
| 수강편람 강좌명, 학과명 | 번역됨(약 3,500개) |
| 정문 검문, 신분증 지갑, 새 신분 7종(`rpg-ids.js`), 목표 수첩(`rpg-goals.js`), 생활(`rpg-life.js`) | 확인 필요/일부 남음 |
| `rpg-world/story/more/deep.js`, `fun.js` 등 나머지 문구 | 일부 남음 |

정확한 남은 목록은 `?lang=en&i18ndebug=1`로 플레이한 뒤 브라우저 콘솔의 `I18N.misses`로 확인합니다.

## 번역 추가하는 법 (기여자용)

1. 한국어 문구 뽑기: `node tools/i18n/extract.js <저장소> <out.json>` (acorn 필요). 묶음은 `tierN.json`.
2. 번역 쓰기: 같은 번호의 `en-tierN.tsv`에 `번호<TAB>English` 한 줄씩. 키를 바꿔 넣을 땐 `번호<TAB>@한국어<TAB>English`, 목록에 없는 문구는 `+<TAB>한국어<TAB>English`.
3. 사전 만들기: `node tools/i18n/build.js i18n-en.js` (`i18n-en.js`는 생성물이니 직접 고치지 말 것).
4. 고유명사는 공식 영문 이름을 우선합니다(예: Seoul National University, Kyujanggak, Gwanak).

## 기획 의도

- 교환학생, 외국인 방문객도 캠퍼스를 둘러볼 수 있게. 코드에 번역 호출을 심지 않고 화면을 바꿔 끼우는 방식이라, 여러 세션이 한국어 코드를 계속 고쳐도 번역 작업과 충돌이 적습니다.

## 남은 일

- `rpg-ids.js`(정문 검문, 지갑, 새 신분 7종) 문구를 번역 목록에 넣기(HANDOFF).
- 남은 모듈 문구 번역(위 표), 이 위키의 영어판(**예정**).
