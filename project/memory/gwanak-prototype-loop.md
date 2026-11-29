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
- 2026-11-29 셔틀 개편(사용자: "302동까지 한 바퀴 순환, 자주, 오래 안 멈추게, 배속과 어울리게, 실제 시간표대로 정시 도착", 길찾기에서 자동 탑승). index.html 셔틀 블록을 시간표 방식으로 교체 + shuttle.js(window.Shuttle) 새로 만듦.
  - 노선(snu.ac.kr 셔틀 정류장 안내·건축학과 공지 시간표 PDF 2025-2): 교내순환(반시계) 정문→법과대→자연대→농생대→38동→신소재→제2파워플랜트→302동→301동→유전공학연구소→교수회관→기숙사삼거리→국제대학원→수의대→경영대→정문(5.1km). 호암경유 역방향(시계, 25인승, 버스 약간 작게) 302동→301동→에너지자원연→38동→농생대→자연대→문화관→법과대→정문→경영대→수의대→국제대학원→기숙사→BK국제관→가족생활동→호암교수회관→교수아파트→가족생활동→외국인기숙사→연구공원→기숙사→기숙사삼거리→공동기기원→유전공학연구소→에너지자원연→신소재→302동(7.2km). 정류장 25곳(STOPS[0]=정문, 마지막=302동), 표지는 차도 노드에서 정류장 쪽 5m.
  - 실제 시간표: 교내순환 평일 08:00~19:00 5~6분(3~4대), 19:00~21:00 20분(막차 정문 20:50·302동 21:00). 역방향 302동 출발 09:50~17:10 20분(3대). 주말·공휴일 실제 운행 없음. 추정: 한 바퀴 교내순환 20분(정문→302동 9.3분), 역방향 30분, 구간 시간은 거리 비례(달릴 때 평균 약 330m/게임분, 걷기 80의 4배), 정차 0.3분.
  - 운행: 버스 7대(교내순환 4대 5분 간격, 역방향 3대 10분 간격)가 24시간 연속 순환. 실제 시간표에 없는 회차(밤·주말·역방향 20분 사이)는 '증편'(SH.isRealTrip, 버스 머리 위 표지·HUD에 표시). 위치 = 게임 시각만의 함수(busS=tmin-off-delay) → 배속과 무관하게 정시, 도착/출발은 시각 구간 검사라 60×·저fps에서도 내릴 곳을 건너뛰지 않음. 정류장 옆(2~30m)에 사람이 있거나 막 탄 사람이 내릴 곳을 고르는 중이면 출발을 붙잡음(최대 게임 1~6분 = 실제 약 3초), 늦은 만큼 30% 빨리 달려 따라잡음. 다른 모듈이 b.wait를 늘리면 그만큼 더 섬(기사 역할).
  - 내부: __g.SH={LINES,STOPS,buses,stopById,nextBusAt(st,lineId?,after?),busNextAt,rideMin(L,i,st),busInfo(b),boardBus(b,dest,card),alight(b,msg,st),isRealTrip,D}. 버스 객체 {line,v,x,z,wait,stop,atIdx,next,extra,delay,mesh,label}. busPts=교내순환 경로(assets.js 가로등·정문 배치용). busEta(stop)·boardableBus()·nearStop() 호환 유지.
  - window.Shuttle: plan(ax,az,bx,bz,{walkV}) → {best:'walk'|'bus',walkMin,busMin,board:{stop,name,x,z,line},alight:{stop,name,x,z},waitMin,rideMin,line,lineName,extra,legs,busLegs}(걷기=실제 보행길+오르막×4, 80m/분; 셔틀이 1분 넘게 빠를 때 bus), stops(), lines(), nextBus(stopId,lineId?)→{min,line,lineName,extra,at}, board(destStopId?,{line,any})(카드 없이 탐, 더 빨리 가는 노선만; 인자 없으면 마지막 plan의 노선·하차 정류장), alightAt(stopId?), status(), timetable(lineId). quest-nav.js가 board()/alightAt()/nextBus()를 씀.
  - HUD: 정류장 근처 "농생대 정류장 · 교내순환 약 2분 · 호암경유 역방향 약 7분(증편) · E 기다리기", 탑승 중 "🚌 교내순환 · 다음 법과대 약 1분 후 · 302동에서 자동 하차 (약 9분 후)". 탑승 카드는 노선 순서대로 정류장·소요 분.
  - 테스트 tests/shuttletest.js(노선·순환·정시 출발·연속 이동·평균 대기·1×/10×/60×/60×저fps 하차·정차 붙잡기·증편 구분·plan/board/alightAt·HUD). 빠른 확인은 index.html의 '보행 그래프'~'소문, 피드' 사이(그래프+셔틀 블록)를 잘라 THREE·scene 스텁과 함께 Node에서 eval하면 브라우저 없이 돈다.
