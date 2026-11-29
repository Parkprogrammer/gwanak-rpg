---
name: gwanak-ibk-center
description: IBK커뮤니케이션센터(64동) 절차 모델 ibk-center.js — 근거, 배치 해석, 그리기 호출, buildings.js 건너뛰기
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "IBK 커뮤니케이션센터 야. 3d 조형 해서 넣어줘" + 사진 3장(참고만, 텍스처로 안 씀). [[gwanak-buildings]] [[gwanak-pungsan]]

- 파일: `ibk-center.js`(index.html 에서 placement-fix.js 바로 앞), `?ibk=0` 이면 끔. buildings.js 는 `b.dong==="64"` 이고 IBKCenter 가 켜져 있으면 건너뜀(한 줄).
- b.mesh 재사용(지오메트리, 재질만 교체): 클릭, 건물 카드, 이름표, 부수기 그대로. 충돌, 길찾기 외곽 b.p 는 그대로. b.top 을 지붕 높이로 맞추고 이름표도 옮김.
- 배치 해석(추정): OSM 외곽선을 약 23x27m 기울어진 직사각형으로 보고 북서쪽 변이 앞면. 왼쪽(북쪽 모서리)이 낮고 오른쪽(서쪽)이 높아 사진처럼 계단이 오른쪽으로 오르고 언덕이 오른쪽에 있다. 왼쪽 아래 들인 유리 로비와 문, 가운데 바깥 계단, 오른쪽 테라스(유리 난간), 남서쪽 끝은 위로 갈수록 바깥으로 2.4m 기운 흰 노출 콘크리트 측벽, 테라스 연장 기단 벽에 "IBK커뮤니케이션센터 / IBK Communication Center" 글자(로고 없음), 로비 위 띠에도 한글 이름.
- 그리기 호출 6: 본체(콘크리트 + 유리 블라인드 커튼월 그룹) 2, 나무 루버 InstancedMesh 1, 유리 난간 1, 글자 1, 광장 포장 1. 루버 700m(저사양 350m), 나머지 260m(160m) 밖에서 숨김. 저사양(휴대폰, ?gfx=low, GFX.tier low)은 루버 간격 1.65배, 토막 1~2개. 유리는 MeshStandard, Render.envMap 오면 반사(gwanak:env 따라감), 밤엔 블라인드 사이 불빛.
- 지형: 벽 아랫변은 꼭짓점마다 지면 0.6m 아래까지, 포장은 지면 +7cm(Roads.groundHeight), 다른 건물, 차도 위는 포장 안 함.
- 테스트: `tests/ibkshot.js` → ibk_front.png(앞 광장 왼쪽 아래에서, 사진 1과 비슷한 각도).
- 근거: 사용자 사진 3장. 설계 개요 c3globe.com/snu-ibk-communication-center-by-void-architects (VOID architects 이구상, 장기욱. 설계 2012.8~12, 공사 2013.4~2014.3, 지하1 지상4층, 높이 17.4m, 건축면적 775㎡, 연면적 2,659㎡, 레드시더 세로 루버, 서쪽 면 루버 각도를 바꿔 햇빛 거름, 노출 콘크리트, 경사지에 캠퍼스 길을 건물 안으로 잇는 콘크리트 단). 높이는 campus.json 20.2m 유지(경사 아래 지하층 노출로 봄).
- 다음 후보: 계단, 테라스 위를 걷는 높이(Roads.lift 감싸기, pungsan 처럼), 실제 앞면 방향 확인(사진만으로는 추정).
