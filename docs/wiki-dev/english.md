# english.md 에서 옮긴 개발, 운영 메모 (공개 위키에서 뺌)

## 번역 추가하는 법 (기여자용)

1. 한국어 문구 뽑기: `node tools/i18n/extract.js <저장소> <out.json>` (acorn 필요). 묶음은 `tierN.json`.
2. 번역 쓰기: 같은 번호의 `en-tierN.tsv`에 `번호<TAB>English` 한 줄씩. 키를 바꿔 넣을 땐 `번호<TAB>@한국어<TAB>English`, 목록에 없는 문구는 `+<TAB>한국어<TAB>English`.
3. 사전 만들기: `node tools/i18n/build.js i18n-en.js` (`i18n-en.js`는 생성물이니 직접 고치지 말 것).
4. 고유명사는 공식 영문 이름을 우선합니다(예: Seoul National University, Kyujanggak, Gwanak).
