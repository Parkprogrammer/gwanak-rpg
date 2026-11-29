# core-loop.md 에서 옮긴 개발, 운영 메모 (공개 위키에서 뺌)

## 개발자 메모
- `CoreLoop.open('today'|'pass'|'story'|'album'|'rec')`, `CoreLoop.addPts(n, why)`, `CoreLoop.counters()`, `CoreLoop.reset()`
- 오늘의 목표를 늘리려면 `core-loop.js`의 `DG`에 한 줄, `counters()`에 값 읽기 한 줄.
- 자동 테스트(webdriver)에서는 첫걸음, 자동 카드, 숫자가 꺼집니다. 켜려면 주소에 `?core=1`.
