---
name: gwanak-asset-lib
description: CC0 에셋 라이브러리 asset-lib.js(window.AssetLib), models/cc0/library.json 43종, 다른 스레드가 쓰는 법, 다시 만들기
metadata:
  type: project
  modified: 2026-11-29T00:00:00.000Z
---

2026-11-29 에셋 라이브러리 스레드. 출처 조사는 project/docs/asset-sources.md, 출처 표기는 models/cc0/CREDITS.txt.

## 형식
- models/cc0/library.json `items[id] = {file, name, cat, size[x,y,z], tris, verts, bytes, source, license, author, url, orig, note?}`.
- models/cc0/lib/<id>.glb: 메시 하나, 텍스처 없음(정점색 COLOR_0), 바닥 y=0, 가운데 x=z=0, 앞 +Z, 단위 m. 재질은 AssetLib이 assets.js의 정점색 Lambert MAT 하나를 같이 쓴다.
- models/manifest.json은 건드리지 않았다(assets.js가 처음에 전부 읽기 때문).
- 분류(cat): animal(cat, dog, magpie, pigeon), vehicle(bicycle, bicycle_b, motorcycle, car_hatchback, car_sedan, car_wagon, truck, truck_flat),
  furniture(bed_single, bed_bunk, desk, chair_desk, chair_wood, bookcase, lamp_desk, lamp_floor, rug), prop(coffee_cup, iced_drink, lunchbox, rice_ball, books, laptop),
  outdoor(stall, canopy, parasol, banner_frame, bike_rack, tent, trash_bin, bench_park, bench_wood, cafe_table), plant(plant_pot, plant_small, cactus, bush, planter, flower_stand).

## 쓰는 법 (vehicles.js, dorm-room.js 등)
- index.html에서 placement-fix.js 바로 앞에 로드. 처음 로딩에는 아무것도 받지 않는다.
- `AssetLib.get(id)` → Promise<{geometry, material, entry, make()}>. 처음 부를 때만 받고 캐시.
- `AssetLib.make(id,{tint:0xRRGGBB})` → Promise<Mesh>(기하 공유, tint는 색 곱. dog는 단색이라 털색 바꾸기 좋음).
- `AssetLib.instance(id,[{x,y?,z,ry,s,color}],{parent,far,shadow,dynamic})` → Promise<InstancedMesh>. y 비우면 __g.hAt. far(m) 밖이면 숨김. 반복 물체는 꼭 이걸로(모델당 그리기 호출 1).
- `AssetLib.setAt(im,i,t)` 움직이는 인스턴스, `AssetLib.near(x,z,r,fn)` 플레이어가 r 안에 처음 오면 fn(지연 배치), `AssetLib.remove(obj)`, `AssetLib.unload(id)`.
- 기숙사 방 예: `Promise.all(["bed_bunk","desk","chair_desk","bookcase","lamp_desk","laptop","plant_small","rug"].map(id=>AssetLib.make(id)))` 를 방 안에 놓는다. 방에 들어갈 때만 부를 것.
- 차: car_*는 길이 3.9~4.7m, 트럭 6m, 앞 +Z. vehicles.js에서 InstancedMesh로 쓰면 차종당 그리기 호출 1.
- 글씨가 필요한 것(banner_frame 앞면 z=+0.03, 천 3.86x0.96m 판 / canopy 둘레 가림막)은 쓰는 쪽에서 CanvasTexture 판을 붙인다.

## 캠퍼스 꾸미기 (asset-lib.js 아래쪽, ?alib=0 끄기)
- 중앙도서관, 학생회관 문 옆 자전거 거치대 + 자전거(zone-assets의 경영, 사회대 거치대와 다른 곳).
- 정문 광장 비둘기 10, 버들골 까치 6(details.js 비둘기가 있는 식당, 학생회관, 도서관 문 앞 40m 안은 피함). 5m 안이면 날아갔다 돌아옴, onBeforeRender라 보일 때만 계산.
- 아크로폴리스 광장 가장자리: 빈 축제 천막 3, 현수막 틀(문구 "관악 축제 부스 자리"), 파라솔과 탁자, 쓰레기통.
- 강아지 산책 주민 2(버들골, 정문 쪽 보행로, astar 경로 왕복, 목줄 Line). 사람은 ASSETS.makePerson("hiker"/"admin").
- 모두 근처 200m에서만 받고, 160~180m 밖이면 숨김. 자리는 __g.buildingAt, Roads.isRoad/isCrosswalk로 피하고 root.userData.__pfDone=1로 placement-fix 일괄 검사에서 뺐다.

## 다시 만들기
- 원본은 저장소 밖(/tmp/dl 등)에 받는다: KayKit 저장소 git clone(--filter=blob:none 후 필요한 파일만 checkout), OGA zip. 경로는 tools/asset_lib_build.py SPEC 위쪽 상수.
- `python3 -I tools/asset_lib_build.py /tmp/dl models/cc0` (ONLY=id1,id2 로 일부만). 새 항목은 SPEC에 한 줄(h 또는 len, ry, colors로 재질 색 덮어쓰기, ds=True면 양면).

## 주의, 남은 일
- 2026-11-29 브라우저 확인(tests/assetlibtest.js)은 이 환경에서 4분 안에 끝나지 않아 못 봤다. 모델 방향(특히 cat, dog, magpie, pigeon의 앞이 +Z인지), 꾸미기 자리, 그리기 호출은 다음에 `flock /tmp/pw.lock node tests/run.js tests/assetlibtest.js OUT`으로 확인할 것. 방향이 틀리면 SPEC의 ry만 고쳐 다시 만든다.
- motorcycle은 1만 삼각형(359KB)으로 가장 무겁다. 멀리선 숨기거나 다른 모델로 바꿀 후보.
- 정점색은 선형값 8비트라 아주 어두운 색은 계단이 질 수 있다.
