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
- 2026-11-29 에셋 2차(에셋 제작 스레드, Higgsfield 0크레딧 — 전부 코드·SVG):
  - **icons.js** `window.Icons`: 손으로 그린 64×64 SVG 100종(외곽선 #2b2633 3px·평면색·아래 그림자로 통일). id는 RPG ITEMS(rpg-world)·LIFE_ITEMS·ITEMS_ADD·GIFTS(npc-mind, 초코우유는 `chocomilk`)·MATS(rpg-deep)와 같고 UI용(coin, bag, shop, quest, board, dex, idcard, ticket, tray, xp, stamp …)·생물(cat, magpie, bluemagpie, squirrel, carp, robocarp, gorani)도 있음. get(id,{size,title})→HTML(모르는 id는 이모지), el, url(data URI, 캔버스용), svg, forName(게임 아이템 이름→id), decorate(root). #cbody가 바뀌면 `button > b:first-child`·`.row > span:last-child`의 아이템 이름 앞에 아이콘을 자동으로 붙임(가방·상점). ?icons=0 이면 자동 장식만 끔. 새 아이콘은 D에 한 줄 + META[이름, 이모지]. `node tools/icons/export.js` → icons/*.svg + icons/sheet.svg, 견본 docs/icons-sheet.png(rsvg-convert).
  - **npc-looks.js** `window.NPCLooks`: assets.js가 입힌 NPC(userData.kind 있는 것만; snupi 교수 등 제외)를 사람마다 다른 차림으로 다시 입힘. 학생: 과잠(단과대 색 10)·후드·가디건, 백팩/에코백/크로스백, 이어폰·헤드폰, 커피·아이스 아메리카노·휴대폰·책·노트북·텀블러, 자전거 끌기(8%), 모자·안경·머리 모양·치마. 대학원생 실험 가운·삼선 슬리퍼, 교수 블레이저·서류·트렌치, 교직원 명찰·조끼, 관광객 모자·카메라·깃발. 계절(body.dataset.season→게임 날짜): 겨울 롱패딩(검정 많이)·패딩·목도리·비니·마스크, 여름 반팔·반바지·버킷햇, 가을 트렌치. 비("gwanak:weather")면 74% 펼친 우산(rainumb), 일부 우비·후드. 고정 난수(id·계절·비)라 모든 화면에서 같음. 식당 직원·등산객·기사는 제복이라 그대로. ?looks=0.
  - assets.js buildPerson 새 extra: longpad, cardigan(accc), trench, earbud, bike(bikec), rainumb(accc=우산색), shortsl(반팔), phone, iced. opt.sleeve로 소매색 직접 지정 가능.
  - **critters.js** `window.Critters` + `window.Props`: 까치(잔디·건물 앞, 콩콩·쪼기, 5.5m 안이면 날아가 다른 자리), 물까치 무리(관악사 앞 나무 위 맴돌기, Critters.raid(true)면 플레이어 머리 위 급강하 — 전설 '물까치 공습경보'용), 청설모(숲 가장자리·강의동 옆, 달리다 앉아 꼬리 세움, 도망), 자하연 잉어 12(수면 바로 아래, 겨울엔 얼음 밑이라 숨김. 밤 21:30~5시 초록 눈 깜박·6m 안이면 꺼짐, 2~4시엔 물가에 줄 서서 '충전 중' 표지 — 전설 '자하연 잉어 Mk.II'. Critters.carpCharge(true|false|null)), 관악산 고라니 3(산 쪽 숲 가장자리, 35m 안이면 달아나 40~80초 사라짐). 종마다 InstancedMesh 1개, assets MAT 공유, 카메라 170m 밖이면 갱신 멈춤, 휴대폰·코어 4 이하면 절반. 수면 높이는 landmarks.js 자하연(hAt(중심)-0.03)과 같은 기준.
  - Props(동아리·식당 스레드용): booth({title,sub,color,items:[flyer,cup,snack,box,plant]}), banner(text,{color,bg,w}), tray({gold}), counter({menus,title})(스테인리스 배식대·반찬통 4·밥솥·식판 더미·메뉴판), menuBoard(lines,{title})(A자 입간판), place(obj,x,z,rotY), fair(x,z,list,{dir,gap}), remove. 이벤트 "props:ready". 식당(G.FOODS) 문 앞에 '오늘의 학식' 입간판을 저절로 세우고 날마다 메뉴를 바꿈(Critters.menuBoards).
  - 스샷: `NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/assetshots2.js OUT` (ONLY=icons,npc,carp…). a2_icons/shop/npc_summer/npc_winter/npc_autumn/rain/magpie/squirrel/carp/carp_charge/gorani/booth/counter/menu.
