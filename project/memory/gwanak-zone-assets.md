---
name: gwanak-zone-assets
description: 구역별 장소 소품 zone-assets.js — 구역(동 번호)·소품 목록·배치 규칙·성능·계절·Higgsfield 로봇 조형물·API·테스트
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "공대 로봇이나 인문대쪽 꽃 많은거나 암튼 여러가지 에셋도 무리 없을 정도면 다 추가해" → 구역 에셋 스레드가 zone-assets.js(새 파일, index.html 끝 critters.js 다음)를 만듦. [[gwanak-3d-assets]] [[gwanak-landmarks]] [[gwanak-roads]]

- 범위: 구역 소품만. 체육시설(농구·풋살·테니스·운동장)과 랜드마크·표지물(광장·시계탑·게양대·안내도·동 번호 표지석)은 다른 스레드(sport-wt) 몫 → 놓지 않음(운동장 면은 배치 금지 면).
- 구역(ZDEF, 동 번호 → __g.BYDONG): eng 301·302·303 일대, eng2 31~44동, hum 1~14동, sci 자연대, agr 농생대, art 음대·미대, biz 경영·사회대, wx 47동. 구역마다 items:[[종류,개수,"wall|path|open|door"]], lamp(led/classic/globe), banner/board 문구 키. anchor:{종류:동}이면 그 동 입구 가까이 먼저(공대 로봇 조형물=301).
- 소품(ITEM): 자판기(커피·캔), 분리수거 정류장, 자전거·거치대(6대), 우산 꽂이(입구), 게시판·현수막(가상 문구), 가로등 3종(밤 불빛 InstancedMesh 1개), 벤치, 시 게시판(창작 시 5편), 로봇 조형물, 로봇 팔 셀, 배달 로봇, 드론·착륙장, 장비 상자, 태양광, 포뮬러·태양광차, 동아리 부스, 가스통 보관함, 공사장(펜스·굴착기), 화단·둥근 화단, 철쭉, 개나리, 벚나무, 등나무 퍼걸러, 비닐하우스, 실험 텃밭, 기상 관측 장비, 조각 4종, 이젤·그림, 악기 케이스·보면대, 거리 피아노, 카페 테라스.
- 배치: 1m 격자(1 보행로 D.r, 2 금지 면 water/pitch/parking/track…, 4 씬에 이미 있는 소품·나무(한 번 훑음), 8 이 모듈, 16 랜드마크·정류장·POI, 32 출입구 앞) + Roads.isRoad/isCrosswalk/isSidewalk + buildingAt(둘레 반경+0.9) + 경사. 높이는 땅 삼각형 보간(Roads.lift 있으면 인도 면). root.userData.__pfDone=1 로 placement-fix.js 일괄 이동 대상에서 뺌.
- 성능: 구역마다 정적 병합(st)·작은 소품(sm)·계절 식물(fl)·비닐(gl)·글씨판(sg, 1024² 캔버스 아틀라스 한 장) = 최대 5 그리기 호출, 공대·공학관만 로봇·드론·팔 2개 InstancedMesh 추가. 구역 가장자리 거리로 숨김(VIS 430/낮음 260, 작은 소품 175/110). 저사양 개수 55%, 그림자 끔.
- 계절: body.dataset.season → 없으면 게임 날짜. 3초마다 확인해 식물 메시만 다시 굽는다(ZoneAssets.rebuild(s)).
- Higgsfield: 로봇 조형물 1개만(GPT Image 2.6 low 0.75 + Meshy 7 image-to-3D 38크레딧). models/hf/eng-robot.glb(텍스처 512 JPEG, 0.67MB, ~8k tris), 목록 models/hf/props.json. 공대 구역 260m 안에 오면 그때 받음, 실패하면 코드 조형물. ?zglb=0.
- API window.ZoneAssets {ready, stats(counts, drawCallsPerZone, verts, ms), zones[{id,c,R,n,want}], hero, spots, season(), rebuild(s)}. ?zassets=0 끔. 이벤트 zoneassets:ready.
- 테스트: `NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/zoneshots.js OUT` (ONLY=eng,hum,armcell…, SEASON, LOW=1). 구역별 got/want 출력.
