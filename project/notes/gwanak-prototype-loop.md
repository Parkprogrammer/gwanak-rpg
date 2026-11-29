---
name: gwanak-prototype-loop
description: 관악 오픈월드 3D 프로토타입(실제 OSM·고도·위키미디어 사진) 위치, 데이터 파이프라인, 매시간 구현 루프 운영 방식
metadata:
  type: project
---

Youngjae가 2026-11-28 요청: 한 시간마다, 작업중이 아니면 프로젝트를 개선해 구현할 프롬프트를 쓰고 실행.
같은 날 "실제 서울대 자료와 사진으로 3D", "대학교 부수기 프로젝트처럼 실제 지도정보 활용" 요청 → 3D로 전환. ("대학교 부수기"가 무엇인지는 아직 못 찾음, 링크 요청함.)
기획서 문서 개선은 별도 루프 [[gwanak-openworld-plan]], 이 루프는 구현 담당. 전체 원칙은 [[snu-openworld-game]].

- 현재 버전(3D): 원본 /mnt/project-files/prototype3d/ (index.html, three.min.js r160 UMD, campus.json, photos/) → Artifact https://claude.ai/artifact/8cZktL13WtqLtb2FZ1bzns
  재공개: 원본을 스크래치패드 pub/ 폴더에 복사 후 root=pub, files 맵으로 publish (artifact files는 작업 폴더나 스크래치패드 아래만 허용).
- 옛 2D 버전: /mnt/project-files/prototype/gwanak-proto.html → https://claude.ai/artifact/XCQPysNrZACj9AuyBTKkc6
- 데이터: 기획서 스레드가 OSM GeoJSON을 /mnt/project-files/data/osm/ 에 저장. campus.json은 이를 원점(126.951E,37.462N) 기준 미터 좌표(x 동쪽, z 남쪽)로 변환 + AWS terrarium 고도 타일 z15(161x161 격자).
- 사진: 위키미디어 공용 7장(CC0/PD/CC BY-SA), 출처는 photos/photos.json. 위키미디어는 429가 잦음: API는 몇 초 간격, 이미지는 표준 썸네일(500px/960px)만 받을 것.
- 네트워크 허용 호스트(Default 환경): overpass-api.de, api.openstreetmap.org, commons.wikimedia.org, upload.wikimedia.org, s3.amazonaws.com. overpass는 연결 끊김 잦고 api.openstreetmap.org가 됨.
- 회차별 프롬프트와 다음 후보: /mnt/project-files/prototype/prompts.md. "작업중" 판정은 prototype/LOCK 파일(2시간 이내면 건너뜀).
- 테스트: 스크래치패드에서 python http.server + Playwright(chromium, --use-angle=swiftshader)로 렌더 확인.

- Tests live in /mnt/project-files/prototype3d/tests (playtest.js desktop, mobiletest.js touch). Run with Playwright chromium + swiftshader flags against `python3 -m http.server` serving a copy of prototype3d. Re-run both after every change before republishing.
- 3D artifact URL: https://claude.ai/artifact/8cZktL13WtqLtb2FZ1bzns (publish from scratchpad/pub with root=pub + files map).

- Graphics realism (2026-11-28): Naver/Kakao/Google street & 3D imagery may not be traced into models (terms). Plan doc: https://claude.ai/artifact/TMRPqJBshTzFnYpHvASuCW. Order: procedural details (parapets, entrances, street furniture, SSAO desktop) → VWorld key (aerial ground, heights, textured 3D) → per-building facades from user photos/Commons → landmarks hand-modeled. Applied: real Seoul sun position, sky dome, ACES, per-dong facade styles (GLASS_D/STONE_D/BRICK_D sets in index.html), roof texture, ground contact shadows, sparse night windows.
- Playwright tests must use goto(...,{waitUntil:'commit'}) (Google Fonts host hangs 'load').
- Another thread maintains /mnt/project-files/data/osm/ (now bbox to 37.444, heightmap.json 256², snu_no tags from the official campus map PDF). Could cross-check our map.snu.ac.kr matching with it.
- Since 2026-11-29: only the gameplay/shuttle thread (cmsg_01SEqdfyqfTAZuUBV2eWZWGKW8yW9RodjNRU4ycooC8V3E) publishes the 3D artifact and owns tests/. Other threads edit files, then message that thread instead of publishing. Several threads now add files (rpg.js, tour.js, assets.js, ui.js, audio.js, npc-mind.js) — never overwrite whole index.html; patch with anchored replacements.
- Run tests with `node tests/run.js tests/playtest.js <out>` (serves the folder itself, no http.server). Tests close popup cards (RPG role picker, tour discovery) before E presses and stand so the target building is in front of the camera. Swiftshader runs ~2 fps, so time-based waits must be generous.
- Artifact publish: .glb is NOT a served type. Publish with models/manifest.json = {} and no .glb files (assets.js falls back to code models). Publish set: index.html + all top-level .js/.css, campus.json, courses.json, photos/, vendor/, models/manifest.json. v5 published 2026-11-29.
- Shuttle (2026-11-29, user asked 4x faster): BUS_V=150 m/game-min, dwell 2 min, 0.4 min when riding through, hold up to 12 min for a nearby player. Gate→신소재 ride ≈11 game min (was ~43). Speed control ¼~16× via ◀ ▶ buttons, [ ] keys, 0 pause (P is tour photo mode). E at a stop fast-forwards until a bus comes.
- 2026-11-29 user: keep tests minimal until the final stage (quick boot check `node tests/run.js tests/boot.js` before each publish), publish often. Gameplay thread rebuilds scratchpad/pub with build_pub.sh (copies prototype3d minus tests/tools/docs/*.glb) and publishes every file as a path list. Player walking now scales with game speed (substeps ≤1m).
- 2026-11-29 user: game time must match real walking. TSCALE=10 (×1: 1 game min = 10 real s), player walk 8 / run 14 m/s → ~80 m per game min; NPC 80/90 m per game min, shuttle 300 m/min, speeds ¼~60×.
- Public sharing review rejects minified bundles: gltf-loader.js rebuilt unminified with esbuild from three@0.160.0 (scratchpad/gl). vendor/anthropic-sdk.js removed from the artifact (AI dialogue falls back to default lines there).
- Public site: https://yj-yu.github.io/gwanak-rpg/ (repo yj-yu/gwanak-rpg). Keep in sync with the artifact: after each artifact publish, the gameplay thread messages the web/multiplayer thread (cmsg_01SEqdfyqfTAZuUBV2eWZWGKN891toJ7JTodTWKSPRPqfN) with version + changed files; that thread pushes via server/sync_repo.py.
