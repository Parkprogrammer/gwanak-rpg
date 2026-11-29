---
name: gwanak-3d-assets
description: 관악 3D 게임의 캐릭터·버스·정문·소품 에셋 모듈(assets.js), GLB 교체 경로, Meshy 사용 가능 여부
metadata:
  type: project
  modified: 2026-11-29T12:40:00.000Z
---

2026-11-29 기준. 게임 [[gwanak-prototype-loop]] 의 3D 에셋 담당.

- /mnt/project-files/prototype3d/assets.js: window.__g 가 생기면 NPC·플레이어 몸을 역할별 로우폴리 캐릭터(fresh, senior, grad, prof, club, staff=식당, admin=교직원, tour, hiker)로 교체, 걷기 애니메이션, 140m LOD. 셔틀버스, 정문 ㅅ자 아치+탑(사진 photos/main-gate.jpg 기준 근사), 정류장 쉼터, 가로등·벤치(InstancedMesh). API: window.ASSETS.setPlayerLook(kind), makePerson(kind). rpg.js가 setPlayerLook을 부름.
- index.html 수정은 끝에 `<script src="assets.js">` 한 줄뿐. 다른 스레드(그래픽, 게임플레이, RPG 역할)가 같은 파일을 동시에 고침.
- GLB 경로: models/manifest.json ({"bus":{"file":..,"height":3},"gate":..,"cat":..}) + gltf-loader.js(three r160 GLTFLoader를 esbuild로 IIFE 번들, THREE.GLTFLoader, 공개 검토 때문에 압축 없이 묶어야 함: --minify 금지). 비어 있으면 코드 모델 사용.
- 2차(2026-11-29): 고양이 모델, 차량 7대, 등산객 9명, 자판기·거치대·분리수거함. 공개는 게임플레이 스레드만 함(전달만).
- 테스트: node tests/run.js tests/assetshots.js OUT (미리보기 assets-preview.html 스크린샷), tests/glbtest.js (GLB=시험용.glb), tests/assettest.js. run.js에 NO_ASSETS=1 옵션.
- python http.server로 띄우면 charset이 없어 한글 정규식이 깨짐 → 꼭 tests/run.js로 돌릴 것.
- Meshy: 환경 허용 호스트에 api/www/assets.meshy.ai 추가됨, CLI는 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt 필요. Youngjae 계정 로그인됨(크레딧 100)이지만 무료 플랜은 생성 API가 402로 막힘. 유료 플랜이면 정문(image-to-3d, 30크레딧), 버스·고양이(text-to-3d 30크레딧) 순으로 만들 계획.
- 오픈 에셋(2026-11-29): Meshy 무료 플랜은 생성 불가. kenney.nl은 일반 curl에 403(UA 위장 금지), 같은 Kenney CC0 팩을 opengameart.org(허용 호스트 추가됨)에서 받음. Poly Haven API도 허용. 받은 것: Car Kit 7종, Nature Kit(바위·덤불·꽃·나무), City Kit Roads(신호등·공사 펜스). gltf-transform optimize --compress quantize 후 glTF JSON(base64 내장) .json으로 저장(아티팩트 호스트가 .glb 안 줌). Kenney nature 재질은 metalness 1(검게 나옴), 초록이 청록 → fit()에서 보정. 공개는 게임플레이 스레드가 함.
- details.js(2026-11-29): 깨알 소품 15종(킥보드, 소화전, 볼라드, 맨홀, 파라솔, 게시판, 방향 안내판, 현수막, 화분, 택배, 커피컵, 정문 안내도, 비둘기, 자하연 오리, 셔틀 줄). assets.js가 ready 후 동적으로 불러옴. 차·등산객은 게임 배속(G.speed) 반영. 근접 스샷: tests/detailshots.js
- fun.js(2026-11-29): 소품 14종 E 상호작용, RPGX.interact/hint 합성, RPG._.xp, 칭호는 RPGX._story.S.titles. tests/funtest.js. Youngjae: 테스트는 최소로, 최종 때 열심히(2026-11-29).
- 2026-11-29: 게임 시간 배율 TSCALE=10(×1에서 게임 1분=실제 10초). G.speed는 배속 값. 차·등산객은 실제초×G.speed로 움직여 시각 속도 유지.
- 2026-11-29 공동 보스·번개 모임·계절(3D 에셋 스레드): **boss-fx.js** 새로 만듦(`window.GwanakBoss`). make(kind,name)→Group(바닥 y=0, 정면 +z, userData.height/labelY), update(g,dt,hpFrac), hit(g,dmg,{crit,color,text}), down(g)→Promise(2.6초, 파편·폭죽은 씬 최상위에 따로 붙어 스스로 정리), dispose(g), meetMarker(label,sub,{radius=40})(바닥 링·화살표·펄럭이는 깃발·빛기둥·반경 40m 등불 기둥, __g.hAt로 땅에 맞춤, onBeforeRender로 혼자 움직임, userData.setLabel), updateMarker, preload. 코드 모델 6종은 Higgsfield 콘셉트 시트(/home/claude/hfwork/sheet.jpg)와 색·실루엣을 맞춤: midterm 시험지 괴물(빨간 연필, F 답안지, 시험지 날개 체력 따라 찢어짐), deadline 알람시계 얼굴 남색 망토 리퍼(금색 톱니 낫, 모래시계, 23:5x 전광판), queue 주황 용(식판 비늘이 체력 따라 떨어짐, 숟가락 뿔, 학생 다리, 밥그릇 꼬리), shuttle 정류장 몸통+초록 셔틀 머리 5개(체력 따라 머리 탈락), storm 소용돌이 구름(빨간 번개, 과제·포스트잇 종이), wifi 반투명 유령(빨간 와이파이 부채꼴+왕관, 스피너 눈, 공유기·랜선, 끊김 순간이동). 체력 50% 아래 불씨, 35% 아래 붉은 맥동·빨라짐.
  - GLB: models/hf/bosses.json(코디네이터가 Meshy 7로 만든 boss-*.glb, ~9.3k tris)을 첫 make 때만 lazy fetch → kind별 GLTF 캐시 → clone 해서 같은 그룹 안 코드 몸체를 숨기고 교체(재질 clone, emissive 번쩍임). 실패하면 코드 모델 유지. ?bossglb=0 이면 코드만. manifest.json에는 넣지 않음.
  - assets.js 가 boss-fx.js 를 자동으로 붙임(index.html 태그 불필요, 있어도 중복 안 됨). net.js(코디네이터)가 BFX().make/update/hit/down/dispose/meetMarker/updateMarker 를 부름.
  - 파티클은 RGBA 정점 알파 + NormalBlending(가산이면 밝은 하늘에서 하얗게 날아감). 보스당 불꽃 120 + 격파 220.
  - 스샷: `flock /tmp/pw.lock node tests/run.js tests/bossshots.js /tmp/boss` (BOSSGLB=0 이면 코드 모델). boss_<kind>.png, _hit, boss_marker, boss_down, boss_all.
  - details.js 12) 계절 디테일: tour.js 의 document.body.dataset.season(없으면 게임 날짜)에 맞춰 나무 InstancedMesh 수관 instanceColor 변경(봄 32% 벚꽃 분홍, 가을 단풍, 겨울 눈 덮임/침엽수 눈), 길가 더미(꽃잎·낙엽·눈), 겨울 눈사람. ASSETS.season.{cur,stats,apply(s),check()}. 나무는 __g 에 없어 씬에서 instanceColor 있는 큰 InstancedMesh 둘을 찾고, Kenney 교체로 geometry uuid가 바뀌면 원래 색을 다시 저장. fun.js 에 눈사람 꾸미기·낙엽 다이브/벚꽃 날리기 상호작용 추가.
  - 이 머신은 CPU 2개: 브라우저 테스트는 반드시 `flock /tmp/pw.lock` 으로 하나씩, 최소 횟수(2026-11-29 코디네이터).
