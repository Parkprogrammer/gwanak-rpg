# 무료 3D 에셋 출처 조사 (2026-11-29, 에셋 라이브러리 스레드)

규칙: CC0만 쓴다. CC-BY는 출처 표기가 확실할 때만, 그 밖의 라이선스는 쓰지 않는다. 실명, 실제 기업 로고나 브랜드, 무기류는 넣지 않는다.
네트워크: GitHub(clone, raw)와 OpenGameArt는 받아지고 kenney.nl, poly.pizza는 막혀 있다. 그래서 Kenney 팩은 Kenney 본인이 OpenGameArt에 올린 것을 받았다.

## 조사한 곳과 라이선스

| 출처 | 형식 | 라이선스 확인 | 결과 |
| --- | --- | --- | --- |
| KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 (GitHub) | glTF+bin+팔레트 png | 저장소 LICENSE.txt: CC0 (Kay Lousberg) | 사용 |
| KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 (GitHub) | glTF | LICENSE.txt: CC0 | 사용 |
| KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0 (GitHub) | glTF | LICENSE.txt: CC0 | 조사만(이번엔 안 씀, 주방 소품 많음) |
| KayKit Halloween, Prototype, Space Base Bits (GitHub) | glTF | CC0 | 조사만(관악 분위기와 안 맞음) |
| opengameart.org/content/furniture-kit (Kenney) | OBJ+MTL | OGA CC0, 팩 License.txt CC0 | 사용 |
| opengameart.org/content/food-kit (Kenney) | GLB | CC0 | 사용 |
| opengameart.org/content/car-kit (Kenney 3.1) | GLB | CC0 | 사용(트럭 2) |
| opengameart.org/content/fantasy-town-kit (Kenney 2.0) | GLB | CC0 | 사용(노점) |
| opengameart.org/content/mini-shop (Kenney 2.1) | GLB | CC0 | 사용(꽃 진열대) |
| opengameart.org/content/city-kit-suburban (Kenney 2.0) | GLB | CC0 | 사용(화단 상자) |
| opengameart.org/content/holiday-kit (Kenney) | GLB | CC0 | 사용(나무 벤치) |
| opengameart.org/content/cube-pets (Kenney) | GLB | CC0 | 조사만(얼굴이 텍스처라 정점색으로 못 굽는다) |
| opengameart.org/content/animated-animales-low-poly (Quaternius Animal Pack Vol.2) | OBJ | CC0 | 사용(고양이, 강아지) |
| opengameart.org/content/5-low-poly-animals (Quaternius) | OBJ | CC0 | 사용(새 → 까치, 비둘기 색) |
| opengameart.org/content/lowpoly-public-transport (Quaternius) | OBJ | CC0 | 사용(자전거 2) |
| opengameart.org/content/fancy-motorcycle (Teh_Bucket) | OBJ | CC0 | 사용(오토바이) |
| opengameart.org/content/low-poly-camping-assets (Saraskau) | OBJ | CC0 | 사용(텐트) |
| opengameart.org/content/3d-vehicles-pack (mehrasaur) | OBJ | CC0 | 조사만(색 없는 흰 모델, 물체 구분 없음) |
| opengameart.org/content/32-low-poly-models (Drummyfish) | OBJ | CC0 | 조사만(총, 칼 섞임. 자전거, 머그만 후보) |
| opengameart.org/content/lamp-post-bench-trashcan, park-furniture (loafbrr_1) | glTF/GLB, 2K 텍스처 | CC0 | 조사만(PBR 텍스처가 커서 보류) |
| opengameart.org/content/park-props-lowpoly (Teh_Bucket) | FBX | CC-BY 3.0와 CC0 둘 다 표기 | 안 씀(FBX, 라이선스 표기 모호) |
| opengameart.org/content/fox-and-shiba (pixelmannen) | DAE | CC0 | 후보(시바견) |
| opengameart.org/content/low-poly-3d-pigeon-model... (mujtaba-io) | blend만 | CC0 | 안 씀(blender 없음) |
| chibifire-stages/quaternius-stage (GitHub) | USDA | CC0 | 안 씀(변환기 없음) |
| beep2bleep/FreeAssetsByKenneyNLandQuaternius (GitHub) | FBX, OBJ, blend | 저장소 라이선스 없음, 팩마다 CC0 파일 | 안 씀(재배포 미러라 원 출처 OGA를 씀) |

파라솔, 축제 천막, 현수막 틀, 자전거 거치대는 맞는 CC0 glTF가 없어 tools/asset_lib_build.py 안에서 코드 도형으로 직접 만들었다(이 저장소 CC0).

## 받아서 넣은 것 (models/cc0/lib/*.glb, 43종, 합계 약 1.9MB)

변환: 원본 glTF/OBJ → 장면 계층을 펼쳐 메시 하나로 합치고, 팔레트 텍스처는 삼각형마다 색을 뽑아 정점색으로 구웠다(텍스처 0장).
크기를 미터로, 바닥 y=0, 앞 +Z로 맞췄다. 다시 만들기: `python3 -I tools/asset_lib_build.py <원본폴더> models/cc0`(원본은 저장소 밖에 둔다. 위 표의 주소에서 받는다).

## Quaternius Animal Pack Vol.2
  cat 50KB 807tri (Cat.obj)
  dog 38KB 602tri (Dog.obj)
## Quaternius Animals Pack
  magpie 12KB 158tri (bird.obj)
  pigeon 12KB 158tri (bird.obj)
## Quaternius LowPoly Public Transport
  bicycle 170KB 2976tri (Bicycle.obj)
  bicycle_b 77KB 1308tri (SquareFrameBicycle.obj)
## fancy motorcycle (Teh_Bucket)
  motorcycle 359KB 10110tri (moto.obj)
## KayKit City Builder Bits 1.0
  car_hatchback 91KB 1194tri (car_hatchback.gltf)
  car_sedan 93KB 1222tri (car_sedan.gltf)
  car_wagon 92KB 1234tri (car_stationwagon.gltf)
  bench_park 4KB 44tri (bench.gltf)
  bush 6KB 72tri (bush.gltf)
## Kenney Car Kit 3.1
  truck 135KB 2082tri (truck.glb)
  truck_flat 164KB 2488tri (truck-flat.glb)
## KayKit Furniture Bits 1.0
  bed_single 32KB 474tri (bed_single_A.gltf)
  chair_wood 19KB 308tri (chair_A_wood.gltf)
  lamp_desk 21KB 392tri (lamp_table.gltf)
  lamp_floor 18KB 320tri (lamp_standing.gltf)
  rug 5KB 68tri (rug_rectangle_stripes_A.gltf)
  books 15KB 196tri (book_set.gltf)
  cafe_table 12KB 168tri (table_small.gltf)
  cactus 16KB 252tri (cactus_small_A.gltf)
## Kenney Furniture Kit 1.0
  bed_bunk 28KB 580tri (bedBunk.obj)
  desk 11KB 198tri (desk.obj)
  chair_desk 25KB 588tri (chairDesk.obj)
  bookcase 14KB 320tri (bookcaseOpen.obj)
  laptop 4KB 68tri (laptop.obj)
  trash_bin 5KB 68tri (trashcan.obj)
  plant_pot 5KB 60tri (pottedPlant.obj)
  plant_small 6KB 102tri (plantSmall1.obj)
## Kenney Food Kit
  coffee_cup 8KB 108tri (cup-coffee.glb)
  iced_drink 18KB 320tri (frappe.glb)
  lunchbox 16KB 240tri (styrofoam-dinner.glb)
  rice_ball 8KB 104tri (rice-ball.glb)
## Kenney Fantasy Town Kit 2.0
  stall 31KB 540tri (stall-red.glb)
## 관악 RPG 직접 제작(코드 도형)
  canopy 11KB 168tri (gen:canopy)
  parasol 10KB 148tri (gen:parasol)
  banner_frame 6KB 84tri (gen:banner)
  bike_rack 31KB 492tri (gen:bikerack)
## Low Poly Camping Assets (Saraskau)
  tent 70KB 1544tri (tent.obj)
## Kenney Holiday Kit
  bench_wood 12KB 160tri (bench.glb)
## Kenney City Kit Suburban 2.0
  planter 11KB 204tri (planter.glb)
## Kenney Mini Shop 2.1
  flower_stand 112KB 1712tri (display-flowers.glb)
