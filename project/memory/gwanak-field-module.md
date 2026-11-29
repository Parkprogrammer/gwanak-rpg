# 현장 모드 (field.html · field.js · field-link.js · field-map.json)

2026-11-29 1단계. 사용자 결정: "GPS 모드는 별도 시작 모드로", "편의성 고려해서".

## 무엇인가
- 실제 관악캠퍼스에서 휴대폰 GPS로 하는 **별도 시작 모드**. 3D 본체를 싣지 않는 2D 지도 한 장(`field.html`).
- 들어가는 길: 시작 화면 「현장 모드」, 휴대폰 로딩 화면 아래 지름길, `index.html?mode=field`, 또는 `field.html` 직접.
- 명소 41곳(tour.js의 LM) 반경에 들어가면 저절로 '현장 도장'. 밟은 60m 칸은 '발자국'.
- 보상은 칭호뿐(1·5·15·30·전부). 레벨·능력치·돈 없음 → 못 오는 사람이 불리하지 않고 위치를 속여도 얻을 게 없다. 서버 검증을 하지 않는 이유.
- 위치 좌표는 서버로 보내지 않는다. `localStorage["gwanak-field-v1"]`에 결과만: `{v,stamps:{id:{date,hm,acc}},cells:{"ix,iz":1},m,days,titles,set:{wake,vib},started}`.
- 본체는 `field-link.js`가 그 값을 읽어 `RPGX._story.giveTitle`로 칭호를 준다(달고 있던 칭호는 그대로, 준 목록은 `gwanak-field-link-v1`).

## 판정 규칙 (field.js 맨 위 상수)
- 좌표: `x=(lon-126.951)*111320*cos(37.462°)`, `z=-(lat-37.462)*110574` — tools/build_campus.py와 같은 식.
- 반경 = max(35m, 게임 반경). 건물 안까지 갈 필요 없다. 구역(자하연·버들골 등)은 다각형 안도 인정.
- 정확도 50m보다 나쁘면 인증 안 함. 속도 4.2m/s(시속 15km) 넘으면 인증 안 함(셔틀·차).
- 캠퍼스 밖 산자락 명소(`wild`)는 19~06시에 쉰다.
- 명소 100m쯤 앞에서 한 번 진동 + 알림, 도착하면 긴 진동 + 카드. 폰을 주머니에 넣고 걷게 하려는 것.
- 전에 위치를 허락한 사람은 안내 창 없이 바로 시작. 화면 켜 두기(Wake Lock) 기본 켬.
- `?sim=1`/「연습으로 둘러보기」: 지도를 누르면 그 자리로 이동, 저장 안 됨.

## 고칠 때
- `campus.json`이나 tour.js의 LM을 바꾸면 `node tools/build_field.js`로 `field-map.json`(약 200KB, gzip 73KB)을 다시 만든다.
- 테스트 `tests/fieldtest.js`(15항목, 3D를 안 띄워 몇 초). 가짜 위치는 `Field.feed({lat,lon,acc,speed,t})`, 밤낮은 `Field._hour`.
- 실제 GPS(오차·배터리·iOS 권한 창)는 자동 테스트로 못 본다. 사람이 캠퍼스에서 확인해야 한다.

## 아직 안 한 것 (2·3단계)
- 현장 전용 빛알, 현장 한정 조우, 실제 날씨·첫눈 연동, 주간 보물 쪽지(실제 건물 세 곳), 번개 모임·공동 보스 현장 참가.
- 여행 수첩 도감에 금테 표시, 본체 안개 지도에 실제 발자국 겹치기.
- 영어 번역, 홈 화면 아이콘(manifest), 오프라인 캐시.
