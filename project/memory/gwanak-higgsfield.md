---
name: gwanak-higgsfield
description: Higgsfield MCP로 만든 관악 게임 텍스처·3D 모델, 파일 위치, 네트워크 호스트, 크레딧 사용량
metadata:
  type: project
  modified: 2026-11-29T02:25:46.889Z
---
2026-11-29 Youngjae가 Higgsfield 유료(plus) 결제 후 MCP 연결. 시작 1,010 크레딧 → 1차 작업 후 826 (약 184 사용).
게임 [[gwanak-prototype-loop]], 에셋 [[gwanak-3d-assets]].

- 비용: GPT Image 2.6 high 1k 이미지 ≈ 1~4크레딧, Meshy 7 image-to-3D(텍스처) ≈ 38크레딧.
- 흐름: 위키미디어 사진 업로드(media_upload + curl PUT) → GPT Image 2.6으로 흰 배경 정리 렌더 → meshy_v7_image_to_3d(target_polycount 6k~12k) → gltf-transform(스크래치패드 cli/conv.mjs: 텍스처 1024 JPEG, quantize, base64 내장 glTF JSON).
- 네트워크: 환경 허용 호스트에 upload.higgsfield.ai, d2ol7oe51mr4n9.cloudfront.net, d8j0ntlcm91z4.cloudfront.net 추가(결과물 다운로드용).
- 게임 반영: textures.js(외벽 MATS[st][1].map의 image만 교체해 chunkMat도 같이 바뀜, flipY=false 필요; 밤 창문 emissive를 사진 창 위치에 맞춰 새로 그림; 옥상 초록 우레탄/회색; 바닥은 onBeforeCompile로 땅 캔버스 색(도로 #d8d3c6, 보도 #eee5cc, 초록) 판별 후 아스팔트·보도블록·잔디·숲 디테일). ?tex=0 으로 끔. tex/SOURCES.md 에 출처.
- models/hf/gate|bus|cat.json, manifest에 등록. assets.js 로더에 v.y(세로 오프셋) 지원 추가, 버스 y=-1.4 rotY=π/2.
- 확인: node tests/run.js tests/hfshots.js OUT (on/off 비교).
- 다음 후보: 행정관·중앙도서관 같은 랜드마크 건물 전용 외벽, 자하연·관악산 입구 표지석, 계절(눈) 텍스처.
- 2026-11-29 새 계정(같은 Higgsfield 계정, plus, 826 크레딧에서 시작): 커스텀 커넥터 https://mcp.higgsfield.ai/mcp. 다운로드 호스트(upload.higgsfield.ai, 두 cloudfront)는 claude.ai Settings→Capabilities 허용 도메인에 사용자가 추가함.
- 공동 보스 6종: GPT Image 2.6 콘셉트 6장(배치) → meshy_v7_image_to_3d(should_texture, target_polycount 9000, 38크레딧씩 = 228). 결과 models/hf/boss-<kind>.glb (텍스처 1024 JPEG로 줄임: shrink_glb.py), 목록 models/hf/bosses.json, boss-fx.js가 필요할 때만 불러옴.
- 사용자 방침(2026-11-29): "크레딧 아끼는 방향, 아예 없이는 말고. 저퀄리티여도 되는데 필요한 건 힉스필드를 써." → 먼저 코드·CC0·웹, 꼭 필요할 때만 생성. 3D는 낮은 폴리곤/싼 모델(get_cost로 비교), 이미지는 저해상도.
