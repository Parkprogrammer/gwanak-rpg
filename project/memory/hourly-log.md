# 매시간 개선 기록 (편의성, 그래픽, 성능)

매시간 도는 예약 작업이 회차마다 몇 줄 덧붙인다. 같은 일을 반복하지 않도록 먼저 읽을 것.
측정 도구: `tests/bldgshots.js`(swiftshader 1100×700, 기본 `?gfx=low`, 장면별 renderer.info.render.calls, 삼각형, `Q=bld=0`, `HOUR=21`, `VIEWS=gate,lib,...`, `MOBILE=1`).

## 2026-11-30 18:10 KST, 33회차
- 한 일:
  - **38개 전 신분 고유 1~3차 전직 트랙 76종 완비 및 전설, 학기 사건, 단계 시험, 주간 챌린지 소프트락 전면 수정**(`job-specs.js`, `legends.js`, `rpg-life.js`, `rpg-peak.js`, `jobs-ext.js`, `index.html`, `tests/jobspecstest.js`):
    1. `job-specs.js` & `index.html`: 초기 부팅 예산(3385K)을 늘리지 않는 `data-idle` 모듈로 `job-specs.js`를 추가해, 기존 공통 트랙(`SPECS._`)만 쓰던 나머지 29개 신분에 고유 2갈래 1~3차 전직 트랙 58종(38개 전 신분 총 76트랙)을 등록. `cat`, `duck`, `squirrel`, `driver`는 모든 단계를 100% 야외에서 완료 가능하도록 구성.
    2. `legends.js`: 폴리곤 구역(`BUDLE`, `JAHA`)에 `.c`가 없어 7개 전설/이스터에그/환영이 깨지던 `place(a)` 버그와 `a.rpg`(`lab`/`office`) 폴백, `curStep` null 가드를 수정. 전설 도감(`tab==="legend"`, `tab==="today"`)에 `🧭 길 안내` 단추와 건물 카드 내 시간대 대기(`waitForWhen`) 단추를 추가.
    3. `rpg-life.js`: `roleActs()`를 38개 전 신분 활동 합산으로 고쳐 30개 신분의 `개강 주간` 4단계 진행 불가를 해결. `adapt(sp)`에서 `driver` 시험 퀴즈 소프트락, `duck`/`squirrel` 동물 치환 누락, `hiker`/`rider`/`visitor`의 `do:"study"` 소프트락을 수정하고 `sp.talk` 건물 카드 폴백 추가.
    4. `rpg-peak.js`: 기존 `field`/`people` 세이브 호환을 위해 `findSpec(role, id)`를 도입하고, 주간 챌린지(`CH`)에 `NONHUM`(`cat`/`duck`/`squirrel`)과 `NOSTUDY` 필터를 추가. 비인간 신분의 `k==="do"` 전직 단계에 야외 `E` 폴백 제공.
    5. `jobs-ext.js`: `DAWN`/`NIGHT` 시간대 조건 단계 시험에 `waitTrial` 대기 단추와 야외 `<kbd>E</kbd>` 힌트/실행 추가.
    6. `tests/jobspecstest.js`: 29개 신분 58개 트랙 무결성, 동물/기사 야외 전용, `legends.js` 폴리곤 중심 및 `lab` 폴백 회귀 테스트 추가.
  - 검증: `tests/jobspecstest.js` 통과, `tests/jobquestscheck.js`(38신분 158걸음 114할 일) 통과, `tests/jobsext-node.js` 통과, `tests/jobcooptest.js` 통과, `tests/jobdepthnode.js` 통과, `tests/skillsfuntest.js` 통과, `tests/servertest.mjs` 113/113 통과, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3371K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 17:40 KST, 32회차
- 한 일:
  - **38개 전 신분 역할 이야기(📖), 직업 수첩 이야기(📒), 진로 전직(🛤️) 완비 및 퀘스트 중단/대기 병목 전면 수정**(`rpg-story.js`, `job-coop.js`, `jobquests.js`, `jobquests.json`, `rpg-peak.js`, `tests/jobquestscheck.js`, `tests/jobcooptest.js`):
    1. `rpg-story.js` & `job-coop.js`: 기존 17종 신분 외에 `jobs-ext.js` 확장 신분 20종(`monk`, `pastor`, `rotc`, `butler`, `librarian`, `squirrel`, `creator`, `clicker`, `clubpres`, `gardener`, `catphoto`, `stargazer`, `menuchef`, `tourguide`, `tutor`, `reporter`, `cheer`, `lostfound`, `busker`, `yaksuman`)과 `president`까지 38개 모든 신분에 3단계 캠퍼스 역할 이야기(`STORIES`), 칭호, 전용 장신구 21종(`ITEMS_ADD`), 연계 공명(`STORY_CHAIN`)과 후속 전설(`Legends`) 해금을 완비(초기 부팅 예산 3385K를 지키기 위해 `idle-mods.js`로 읽히는 `job-coop.js`의 `regExtStories()`에서 등록하고 현재 신분 이야기가 미진행 상태면 자동 시작).
    2. `rpg-story.js`: `grad`/`prof` 이야기에서 신분 전환이나 세이브 로드 시 `window.__rpg.lab` / `window.__rpg.office`가 비어 있으면 목표가 `null`이 되어 막히던 문제를 `G.LABS[0]` / `G.LECTS[0]` 폴백으로 해결하고, `sp.talk` 단계에서 해당 유형 NPC가 모두 건물 안에 있을 때 좌표가 `[P.x, P.z]`로 빠지던 문제를 해당 NPC가 있는 건물 좌표 안내 및 건물 카드 내 `📖` 대화 단추 추가로 해결. 또한 버튼 없는 건물 목표(`!sp.btn`)도 건물 반경 28m 안에서 완료되도록 완화.
    3. `jobquests.js` & `jobquests.json`: 이야기 카드를 닫은 뒤 걸리던 45초 대기(`cool = Date.now() + 45000`)를 1.5초(`1500ms`)로 단축하고, 목표 장소에서 `<kbd>E</kbd>` 힌트/상호작용, 건물 카드 단추, 수첩 내 즉시 진행 및 시간대 조건(`WIN`) 미충족 시 `⏰ 기다려서 진행`(`waitToWin`) 단추를 추가. `president`(총장)의 직업 수첩 이야기(「총장의 하루 순시」)와 기념품(`👑 총장실 만년필`), 일일/주간 과제를 추가해 38개 전 신분 직업 수첩 완비.
    4. `rpg-peak.js` & `job-coop.js`: `atTg(tg)`에서 `tg.pred`(`lect`, `food`, `any`) 조건형 건물 목표가 건물 밖 30m 이내에서도 판정되도록 개선하고, `Peak.CAREER` 진로 전직 경로를 기존 6개에서 27개로 확장.
  - 검증: `tests/jobquestscheck.js`(38신분 158걸음 114할 일) 통과, `tests/jobsext-node.js`(38신분 단계) 통과, `tests/jobcooptest.js` 통과, `tests/skillsfuntest.js` 통과, `tests/servertest.mjs` 113/113 통과, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3369K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 17:15 KST, 31회차
- 한 일:
  - **원경 나무 임포스터 셰이더 햇빛 품질 개선, 모바일 미니맵 선명도 보호, 미니맵 `Path2D` 베이킹, 상태 바 강제 리플로우 제거, 메인/보조 프레임 루프 추가 최적화**(`render.js`, `index.html`, `vitals.js`, `brag-show.js`, `asset-lib.js`, `details.js`, `cosmetics.js`, `boss-skills.js`, `cup.js`, `pets.js`, `roe-jump.js`, `robo-duck.js`, `car-lights.js`, `audio.js`, `core-loop.js`, `brag.js`, `brag-rare.js`, `gfx-plus.js`, `crowd.js`):
    1. `render.js`: 원경 나무 빌보드 임포스터 셰이더(`impInit`, `gwImp2`)에 나무별 해시(`vGwH`)와 수관 상단 햇빛 틴트(`mix(vec3(0.90,0.96,0.99), vec3(1.10,1.06,0.88), gwTop*(0.55+0.45*vGwH))`)를 넣어 추가 드로우콜 없이 근경 3D 나무와 원경 숲의 색감 일체감을 높이고, `grassMask()`의 `1024×H` 임시 2D 캔버스를 `getImageData` 직후 해제(`c.width = c.height = 0`).
    2. `index.html`:
       - `groundTex` 생성 즉시 `groundTex.userData.keep = 1`을 지정해 휴대폰에서 미니맵을 열기 전에 `perf.js`가 바닥 지도 캔버스(`1024px`)를 `1×1`로 비워 미니맵이 흐려지던 현상 방지.
       - `drawMini()`에서 매번 `getComputedStyle(mini)`를 부르고 건물 250여 동 꼭짓점을 루프 돌며 `beginPath/lineTo/fill`하던 것을 `mini.offsetParent` 확인과 사전 베이킹된 단일 `Path2D`(`_miniBldPath`, `_miniCampusPath`) + `mc.setTransform` 단일 `fill/stroke`로 최적화.
       - 가시 상태 NPC와 고양이의 `standingHeight(x, z)`를 좌표(`_hx`, `_hz`)가 실제로 바뀌었을 때만 재계산하도록 캐시하고 `frame(now)`에도 `document.hidden` 가드 추가.
       - `GFX`(`render.js`)가 활성화된 상태에서는 `index.html` `lighting()`의 중복 하늘 유니폼(`skyU`), 반구광(`hemi`), 태양 위치(`hAt` 2회), 안개(`scene.fog`) 연산을 건너뛰도록 정리.
       - `flushHud()`에 DOM 더티 체킹(`_hudPrev`, `setTxt`)을 도입해 매 프레임 `#clock`, `#day`, `#stv`, `#stb`, `#gpa`, `#rep`, `#pay`, `#where`, `#hint`의 텍스트나 스타일이 실제로 바뀌었을 때만 DOM을 건드리고, 230여 동 `NAMED`를 도는 `#where` 판정도 2.5m 이상 이동했을 때만 재계산.
    3. `vitals.js`: `setBar()`에서 0.15초마다 HP, MP, 기력이 그대로거나 조금씩 회복 중일 때도 `void gh.offsetWidth`로 초당 20회 강제 동기 레이아웃 리플로우를 발생시키던 것을 제거하고, 값과 비율이 같으면 DOM 접근 자체를 생략하도록 더티 체킹 적용.
    4. `details.js`, `asset-lib.js`, `brag-show.js`, `gfx-plus.js`, `crowd.js`:
       - `details.js` 비둘기(`birds`, `160m`)와 자하연 오리(`ducks`, `180m`) 카메라 거리 컬링(`bim.visible`, `dim.visible`, GPU 버퍼 업로드 생략) 및 셔틀 대기줄 40여 명 가시성 검사 250ms 스로틀링.
       - `asset-lib.js` 강아지 산책 주민 원거리(`160m` 밖) 250ms 스로틀링 및 앉아 있는 새 무리 지형 높이(`b.gy`) 캐시.
       - `brag-show.js` 활성 오라/발자국이 없을 때(`!live.size && !FP.im`) 매 프레임 64개 발자국 순회 생략, `gfx-plus.js` 하늘 새 떼가 없을 때(`!BD.flocks.length`) `birdStep` 즉시 반환.
    5. `cosmetics.js`, `boss-skills.js`, `cup.js`, `pets.js`, `roe-jump.js`, `robo-duck.js`, `car-lights.js`, `audio.js`, `core-loop.js`, `brag.js`, `brag-rare.js`: `document.hidden` 가드와 유휴/원거리 빠른 종료 적용.
  - 검증: `tests/servertest.mjs` 113/113 통과, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3367K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 16:40 KST, 30회차
- 한 일:
  - **런타임 프레임 루프(CPU, GPU, 2D 캔버스) 최적화 및 시점 회전 관성 개선**(`tour.js`, `critters.js`, `assets.js`, `orbs.js`, `quest-nav.js`, `collect.js`, `explore.js`, `net.js`, `landmarks.js`, `zone-assets.js`, `zone-match.js`, `sports.js`, `index.html`):
    1. `tour.js`: 비컨 고리(`ring`) 재질을 카테고리 색상별(`RING_MATS`)로 공유하고, 부팅 시 42개 명소 전체에 대해 즉시 생성하던 3D 이름표(`G.makeLabel`)를 플레이어가 반경(180m, 다음 코스는 400m) 안에 다가갔을 때만 지연 생성(`ensureBeacLab`)하도록 변경해 초기 캔버스/텍스처 42개 할당 제거. 매 프레임 돌던 42개 명소 스탬프 판정과 먼 비컨/쪽지 거리 검사를 120~140ms 주기로 스로틀링하고 쪽지 높이(`gy`) 캐시.
    2. `critters.js`: 까치(`magIM`), 물까치(`blueIM`), 청설모(`sqIM`), 잉어(`carpIM`, `eyeIM`), 고라니(`gorIM`)가 반경 밖에 있을 때도 매 프레임 `instanceMatrix.needsUpdate = true`로 GPU 버퍼를 업로드하던 것을, 반경 내 개체가 없으면 `im.visible = false`로 숨기고 GPU 버퍼 업로드를 생략하도록 개선.
    3. `assets.js`: 모바일/저사양(`GFX.tier === "low"`)에서 NPC 팔다리 표시 거리(`140m → 85m`)와 그림자 거리(`90m → 45m`)를 단축하고, 정지 상태(`amp < 0.005`)인 NPC의 관절 회전 계산 생략.
    4. `quest-nav.js`: 3D 목표 마커 바닥 고리(`u.ring`)의 정점 33개에 대해 매 프레임 `G.standingHeight`를 호출해 정점 버퍼를 재업로드하던 것을 목표 좌표별 캐시(`u.ringKey`)로 바꿔 프레임당 34회 지형 높이 계산 제거.
    5. `orbs.js`: HP, MP, 기력과 잔상 값이 변하지 않았을 때 2D 캔버스 재드로잉을 건너뛰고(`lastSig`), 먼 회복 샘 거리 검사를 160ms 주기로 스로틀링.
    6. `collect.js`, `explore.js`: 빛알 250개와 시간의 조각 14개의 지형 높이(`gy`)를 배치 시 캐시해 매 프레임 반복되던 `G.hAt` 및 `FR.find` 호출 제거.
    7. 탭이 숨겨졌을 때(`document.hidden`)나 오프라인 솔로 유휴 상태(`net.js`)일 때 보조 `requestAnimationFrame` 루프들이 즉시 쉬도록 가드 추가.
    8. `index.html`: 시점 드래그 회전 뒤 손을 떼면 부드럽게 감속(`camVelY`, `camVelP`)하는 카메라 관성을 추가하고, 부수기 모드 `smashRay`도 광선 주변 건물만 교차 검사하도록 최적화.
  - 검증: `tests/servertest.mjs` 113/113 통과, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3354K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 16:00 KST, 29회차
- 한 일:
  - **휴대폰 환경 쾌적성(프레임 유지, 탭 반응성, 초기 부팅 속도) 및 가로 모드 안정성 전면 강화**(`perf.js`, `index.html`, `render.js`, `gfx-plus.js`, 외 32개 건물/조경 모듈):
    1. `perf.js`에서 `window.__isMobile`을 노출하고, `index.html`(`TEXM`, `MAXT`, `RAIN`, `camDist`, `side`) 및 30여 개 건물/그래픽 모듈(`woosuk.js`, `student-hall.js`, `sk-hall.js`, `pungsan.js`, `museum.js`, `moa.js`, `lib-stairs.js`, `law-library.js`, `sangsan.js`, `buildings.js`, `b500.js`, `b300.js`, `admin-hall.js`, `dure.js`, `munhwa.js`, `b75.js`, `b303.js`, `b200.js`, `kyujanggak.js`, `ibk-center.js`, `eng-towers.js`, `central-library.js`, `crowd.js`, `bld-plus.js`, `zone-match.js`, `zone-assets.js`, `flowerbeds.js`, `fill.js`, `car-lights.js`, `sports.js`, `render.js`, `gfx-plus.js`)의 `MOBILE` 판정을 `Math.min(innerWidth, innerHeight) < 760`과 `iPhone|iPad|iPod|Android|Mobi` 포함 조건으로 통일. 아이폰이나 안드로이드 가로 모드에서 데스크톱용 `4096px` 바닥 캔버스와 8,000그루 나무가 생성되던 문제 해결.
    2. `index.html`에서 휴대폰 바닥 캔버스(`TEXM`)를 처음부터 `1024`로 그려 부팅 중 2D 캔버스 드로잉 시간과 메모리를 75% 절감하고, `loadLandCover`, `sm`, `soil`, `rc`(도로 마스크) 임시 캔버스를 사용 즉시 `width = height = 0`으로 해제.
    3. 휴대폰에서 `THREE.WebGLRenderer` 생성 시 `antialias: !MOBILE, powerPreference: "high-performance"` 및 초기 `PCFShadowMap`, `render.js` `low` 단계 모바일 그림자 해상도 `512px`(`shadowEvery: 3`)를 적용해 모바일 GPU 타일 메모리와 초기 부팅 스터터링 제거.
    4. `index.html` `pointerup`(탭하여 이동)에서 250여 개 전체 건물 메시를 매번 광선 검사(`ray.intersectObjects`)하던 것을 광선 주변 반경 안 건물만 검사하도록 최적화하고, 매 프레임 돌던 `NAMED`(230여 동) 이름표 거리 계산도 휴대폰에서는 `hudT`(0.15초) 주기로 스로틀링.
    5. 아직 `BuildQueue` 바깥에서 큰 동기 빌드를 돌리던 조경/소품 모듈 10개(`landmarks2.js`, `real-details.js`, `zone-match.js`, `sports.js`, `garden.js`, `trails.js`, `pavilion.js`, `gate-plaza.js`, `gate-fence.js`, `flowerbeds.js`)를 모두 `BuildQueue.add`로 감싸 첫 화면 뒤 프레임 멈춤을 없애고, `gfx-plus.js`(모바일 `low` 비겨울 시 `collect()` 생략), `render.js`(`refTick` 모바일 주기 45초), `flowerbeds.js`, `placement-fix.js`의 반복 전체 씬 순회 횟수를 줄임.
  - 검증: `tests/servertest.mjs` 113/113 통과, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3353K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 15:35 KST, 28회차
- 한 일:
  - **온라인 함께하기(멀티플레이) 불안정, 세이브 충돌, 재접속 먹통, 확장 직업 20종 서버 동기화 버그 전면 수정**(`server/world.js`, `server/worker.js`, `net.js`, `net-who.js`, `tests/servertest.mjs`):
    1. `jobs-ext.js`의 확장 직업 20종(`monk`, `pastor`, `rotc`, `butler`, `librarian`, `squirrel`, `creator`, `clicker`, `clubpres`, `gardener`, `catphoto`, `stargazer`, `menuchef`, `tourguide`, `tutor`, `reporter`, `cheer`, `lostfound`, `busker`, `yaksuman`)을 `server/world.js`의 `ROLES`(총 38종), `SID_HEAD`, `SID_LABEL`과 `net.js`의 `ROLE_NAME`, `defaultSched`, `sidLabel`, `idCard`, `net-who.js`의 `ROLE_I`에 모두 추가해 온라인 모드에서 역할이 `student`로 풀리거나 학생증, 분신 일정이 깨지던 버그 해결.
    2. `net.js` `saveNow()`에서 세이브 전송 즉시 `ST.lastUp = srvNow(); ST.cur = me.id;`를 기록하고 `afterLogin()`에서 `ours`(`sb.dev === ST.dev`) 판정을 보강해, 탭을 닫거나 새로고침할 때 서버 `"saved"` 응답 전에 창이 닫혀 같은 기기에서 가짜 세이브 충돌 모달이 뜨던 현상 제거.
    3. `applyBlob()`에서 `RPGSave.apply(b.rpg, { keepTime: true })`가 성공하면 `location.reload()` 없이 즉시 인플레이스로 세이브를 반영하고, `login` 응답과 로비 캐릭터 빠른 전환(`button[data-q]`)도 페이지 새로고침 대신 열린 소켓으로 `{t: "hello", v: 4, tok}`를 보내 매끄럽게 전환되도록 개선(`server/world.js` `hello()`도 다른 토큰 재인증 허용).
    4. `net.js` `connect()`에 10초 핸드셰이크 타임아웃(`connT`)을 추가하고, `visibilitychange`, `pageshow`, `online` 복귀 시 `wakeCheck()`로 10초 이상 무소식인 좀비 소켓에 즉시 `"ping"`을 보내 3.5초 안에 응답이 없으면 재연결하도록 수정. 서버가 `code: "no_char"`를 반환하면 자동으로 `hello` 재인증을 보내 세션 복구.
    5. `net.js` `place()`에서 공백 무시 매칭과 `"공대 폭포"`, `"관악산"`, `"자운암"`, `"약수정"`, `"학군단"`, `"규장각"` 좌표를 보장하고 `null`을 캐시하지 않게 고쳐 공동 보스와 번개 모임이 누락되지 않게 수정.
    6. `server/world.js` `clampStr`에서 서로게이트 쌍(이모지) 끝이 잘려 깨진 문자가 남지 않게 방어하고 `emote` 길이를 8로 확대.

## 2026-11-30 15:10 KST, 27회차
- 한 일:
  - **휴대폰 플레이 중 강제 새로고침(OOM 탭 리로드) 및 진행 초기화 방지**(`perf.js`, `idle-mods.js`, `zone-eng.js`, `zone-south.js`, `zone-arts.js`, `zone-humsoc.js`, `zone-natsci.js`, `b138.js`, `forest.js`, `mountain-terrain.js`, 외 전용 건물 모듈 16개):
    1. 휴대폰 가로 모드(`innerWidth > 760`)에서 `MOBILE`이 `false`가 되어 데스크톱용 `2048×2048` 아틀라스를 할당하던 문제를 `Math.min(innerWidth, innerHeight) < 760`으로 수정하고, `zone-eng.js`, `b138.js` 모바일 아틀라스를 `512px`로 낮춤.
    2. `perf.js`에 `guardMobileTextures()` 추가: 휴대폰에서 `THREE.CanvasTexture` 생성 시 512px(바닥 캔버스는 1024px)을 넘는 캔버스를 축소 복사한 뒤 원본 2D 버퍼를 즉시 해제하고, GPU 업로드가 끝난 정적 캔버스의 2D 백킹 버퍼(`width=height=1`)를 주기적으로 비워 모바일 RAM 점유를 절반으로 절감.
    3. `Roads.whenReady` 때 한 프레임에 동시에 몰려 실행되던 16개 전용 건물 모듈(`admin-hall.js`, `b138.js`, `b200.js`, `b300.js`, `b500.js`, `dure.js`, `ibk-center.js`, `law-library.js`, `moa.js`, `munhwa.js`, `museum.js`, `pungsan.js`, `sangsan.js`, `sk-hall.js`, `student-hall.js`, `woosuk.js`, `campus-passages.js`)을 모두 `BuildQueue.wrap`으로 감싸고, 휴대폰에서는 스텝당 최대 1개(160ms 간격)로 페이싱.
    4. `idle-mods.js`에서 휴대폰일 때 17개 지연 스크립트를 한꺼번에 `<head>`에 붙이지 않고 `BuildQueue` 초기 빌드가 빠진 뒤 140ms 간격으로 하나씩 순차 로드하도록 변경.
    5. `perf.js`에 `webglcontextlost`(`e.preventDefault()`) 방어 및 `visibilitychange`, `pagehide`, 휴대폰 10초 주기 `RPGSave.save()` 비상 자동 저장을 추가해 진행도가 리셋되지 않게 보호.
    6. 외부 커밋(`campus-dining.js`)의 가운뎃점을 쉼표로 정리하고 영어 번역 149개를 `i18n-en-2.js`에 추가.

## 2026-11-30 14:40 KST, 26회차
- 한 일:
  - **빠른 기술 줄(`#sk-bar`)과 떠 있는 HUD 버튼(`#bk-btn`, `#vh-btn`, `#pr-crown`) 겹침 해결 및 드래그 이동 지원**(`skills-ext.js`, `busker.js`, `ui-polish.js`, `ui-phone.js`, `ui-panels.js`):
    1. `#sk-bar`가 `left: 50%; bottom: calc(var(--hud-bar-h) + 14px); z-index: 30`에 고정돼 있어 `<kbd>E</kbd>` 행동 안내(`#hint`), 자동 이동(`#qn-auto`), 택시/탈것 계기판, 대화 카드(`#card`) 위에 둥둥 떠서 겹치던 문제를 수정.
    2. 넓은 화면에서는 아래 행동 줄(`#hx-bar`) 왼쪽 옆(`right: calc(50% + 296px)`), 중간 화면에서는 왼쪽 아래(`#net-box`가 저절로 위로 비켜 섬), 휴대폰(`ui-phone.js`)에서는 가운데 기둥(`STACK` 맨 첫 칸)에 넣어 조이스틱, 부채꼴, 행동 안내와 겹치지 않게 배치.
    3. `#sk-bar`에 손잡이(`⠿`)를 달고 `Panels.make(bar, {id:"skbar", title:"빠른 기술", icon:"⚡", min:true, close:true})`로 등록해 마우스 드래그(휴대폰은 길게 누르기)로 자유롭게 이동, 최소화, 접기가 되도록 개선.
    4. `#bk-btn`(🎸 버스킹), `#vh-btn`(🚗 내 탈것), `#pr-crown`(👑 총장), `#pr-panel`도 모두 `Panels.make`로 등록하고 `--ui-scale` 배율 적용 대상에 포함.
    5. 대화 카드(`#card`), 메뉴 오버레이(`.ui-ov`, `#gm-menu`), 휴대폰 시트(`body.ph-sheet`), 몬스터 겨루기(`body.wl-fight`)가 열릴 때 `#sk-bar`를 자동 숨김 처리하고, 신분 전환 시 빠른 칸의 이전 신분 기술(`j:이전신분:*`)을 비우고 새 신분 0단계 고유 기술이 즉시 바인딩되게 수정.
  - **공대폭포 평소 건천(물이 없는 바위) 설정**(`landmarks.js`, `zone-eng.js`, `night-gimmicks.js`, `tour.js`, `wild.js`, `legends/p01-gwanak-legends.json`, `i18n-en-2.js`):
    - 평소에는 폭포 물줄기(`fallSheet`, `zeng-fall`), 물보라(`fallSpray`), 연못 수면(`rainPools`), 밤 물소리를 숨기고 마른 바위 바닥과 암벽의 검은 물자국만 남김. 비가 오는 날(`WXrain` / `mind-rain`)에만 폭포수와 수면이 나타나게 변경.
  - 검증: `tests/i18ncheck.js` 새 누락 0, `tests/skillsfuntest.js` PASS, `tests/jobactstest.js` PASS, `tools/loadsize.js` 예산 통과(한국어 3104K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 14:15 KST, 25회차
- 한 일:
  - **38개 전 신분 0단계 현장 즉발 고유기와 관악 연쇄 공명**(`skills-fun.js`, `idle-mods.js`에 연결):
    1. 기존에는 0단계 기술이 상시(패시브)뿐이라 첫 액티브 직업 기술이 직업 단계 2(Lv 25 + 1차 전직)까지 열리지 않아 초반 빠른 칸(`#sk-bar`)과 대화창 위 기술 줄(`.ja-bar`)이 허전했던 문제를 해결.
    2. 38개 모든 신분에 `st: 0` 현장 즉발 고유기를 `Skills.register(role, def)`로 등록해 시작하자마자 빠른 칸(1~5)과 `.ja-bar`, `/명령`에서 바로 쓸 수 있게 함.
    3. 썰렁한 수치 버프가 아니라 현장 상호작용과 카운터가 즉시 터짐: 대학원생 「교수님 발소리 감지기 (Alt+Tab)」(주변 교수님 거리 m 측정 + 0.08초 논문 PDF 위장), 새내기 「선배님 밥 사주세요 레이더」, 교수 「질문 없죠? 진도 나갑니다」(칠판 3초 삭제 + 학생 NPC 반응), 셔틀 기사 「뒤로 한 걸음만 더 (테트리스 탑승)」(`passengers` 실적 즉시 증가), 지킴이 「거기 학생 막차 끊겼어!」(`guide` 실적 +1), 고시생 「3색 볼펜 무소음 결계」(`studyMin` 즉시 증가), 동문 「라떼는 입 닫고 법카만 긁기」(`latte` -15, `rep` +2), 견학생 「샤 정문 합격 기운 풀충전 셀카」(`giun` 즉시 증가), 오리 「자하연 일렬 횡단 (차량 정지권)」, 고양이 「발라당 배 보이기 (집사 간택)」, 다람쥐 「볼따구 도토리 비상금 발굴」, 광클 장인 「네이비즘 59.98초 스나이핑」 등 38종 전부 구현 및 한영 대사(`I18N.L`) 완비.
    4. **⚡ 관악 연쇄 공명 (Skill Resonance Combo)**: `skills-ext.js`에 `Skills.trimCd(sec)`를 추가하고, 25초 안에 몸짓이나 다른 기술을 이어 쓰면 7가지 테마 공명(시험기간 한계돌파, 관악산 축지법, 학관 만찬 인심, 자하연 힐링 생태계, 아크로폴리스 축제 열기, 관악 도사 기운 합일, 관악 연쇄 호흡)이 발동해 3D 황금 파동 링 + 상단 공명 배너 + 모든 기술 남은 대기 시간 6초 단축 + 기력/MP/경험치 보너스 지급. 공명 10회 칭호('관악 공명 마스터')와 도감 카드(`job-coop.js` 나침반과 상생 의뢰판에서도 바로 열람) 연결.
  - 검증: `tests/skillsfuntest.js` 19항목 전부 PASS, `tests/jobactstest.js` PASS, `tests/jobcooptest.js` PASS, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과(한국어 3089K/3385K), `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 13:45 KST, 24회차
- 한 일:
  - **직업 퀘스트와 단계 시험 막힘 버그 7건 수정**:
    1. `rpg-peak.js`, `jobs-ext.js`, `jobquests.js`의 QuestNav 등록에서 `tg.pred`(`lect`, `food`, `any`) 목표가 길 안내 좌표에서 빠져 추적기와 바닥 화살표가 안 뜨던 문제를 `Peak._ext.pickTg`로 가장 가까운 해당 건물(이미 그 안에 있으면 현재 건물)로 안내하게 수정.
    2. `jobs-ext.js` `PX.cV`에 `FUNKEYS`와 `meet`(`R.cnt.meet` 합산)를 등록해 교수 이야기(`cnt:"meet"`)와 13개 재밌는 직업 단계 시험 카운터가 막히지 않게 수정.
    3. `rpg-story.js`가 `WX.storyTalk`를 덮어쓰던 것을 `chain("storyTalk", ...)`로 고쳐 대화 시 역할 이야기 진행 단추가 사라지지 않게 보장.
    4. `rpg-ids.js` `begin()`에서 신분을 갈아 끼울 때 해당 신분의 미완료 `STORIES[role]`를 복원하고, 다른 신분 이야기가 퀘스트 목록에 남지 않게 정리.
    5. `rpg-life.js`에서 조리원 두 배식 시스템(`rpg-ids.js` 기본 배식과 `rpg-life.js` 배식 러시)의 `served`/`regular`/`perfect` 수치를 양쪽 모두 인정하고, 건물 출입 불가 동물 신분(`duck`, `squirrel`)과 도서관 공부 불가 신분(`hiker`, `rider`, `visitor`)에게 불가능한 게시판 의뢰가 뜨지 않게 `NOT` 필터 보강.
    6. `field-link.js`의 `const KEY` 이름을 정리해 `sweep.js --static` 정적 검사 8/8 전부 통과.
  - **직업 상생 의뢰판 & 1분 나침반**(`job-coop.js`, `idle-mods.js`에 연결): 현재 신분으로 품앗이 의뢰(8종)를 발행하고 지갑의 다른 신분으로 갈아 끼워 완수하면 양쪽 신분 모두 직업 숙련도 상승 + '🤝 상생 인장'(3/10/25개 칭호, 최대 +6% 전체 경험치). '🧭 지금 뭐 하지?' 나침반이 현재 신분의 이야기, 단계 시험, 오늘 일과, 상생 의뢰, 미경험 미니게임 중 1순위를 집어 바로 QuestNav 자동 이동 연결.
  - **목표 수첩(`rpg-goals.js`) 전 신분 확장**: `JobsExt.ROLES`의 새 신분 20종에도 도전 과제 8개씩(★ 24개)과 오늘의 의뢰 3개 자동 생성, 겸직 콤보 13개 추가. `jobquests.js` 직업 수첩 카드에 현장 일과/고유 능력 즉시 실행 버튼 추가.
  - 테스트: `tests/jobcooptest.js`(10항목 PASS), `tests/jobquestscheck.js` PASS, `tests/jobsext-node.js` PASS, `tests/i18ncheck.js` 새 누락 0, `tools/loadsize.js` 예산 통과, `tests/sweep.js --static` 8/8 통과.

## 2026-11-30 13:00 KST, 23회차
- 한 일:
  - **쉬는 시간 10분**(booth.js `breakGame`, 기획 문서에 이름만 있던 연강 이동 미니게임): 강의동 카드 놀이 목록. 35초 동안 3레인(←/→, A/D, 화면 좌우 탭)과 전력질주(↑/스페이스/단추 홀드, 숨 게이지 소모)로 인문대→자연대, 경영대→공대 등 5개 코스를 달린다. 장애물 4종(동아리 홍보, 오리 가족, 셔틀 줄, 계단)과 도움 3종(자판기 캔커피 숨 회복, 구름다리 지름길 32m, 열린 셔틀 2.8초 무적 질주). 칭호 둘('연강의 달인', '캠퍼스 지름길 박사'), 사전 한 줄('연강 10분 마라톤').
  - **축제 부스 타이쿤 개선 + 3D 부스 거리**: 판마다 한 품목 '오늘의 특선'(가격 1.5배, 주문 확률 증가), 중반 ★단골 손님(1.5배), 철판 지글지글 파티클과 천막 전구 줄. 축제 주간(RPGLife.semNow fest)에는 학생회관 앞에 정점색 한 메시 3D 부스 천막 3동(그리기 호출 1)과 '축제 부스 당번' NPC가 나와 바깥에서도 E로 바로 연다.
  - 영어 67개 추가(i18n-en-2.js), i18ncheck 새 누락 0, loadsize 예산 통과(한국어 첫 화면 3087K/3385K 그대로). tests/boothtest.js에 특선과 쉬는 시간 10분 항목 추가.

## 2026-11-30 12:30 KST, 22회차
- 한 일:
  - **축제 부스 타이쿤**(booth.js, 새 미니게임, HANDOFF 8장 '동아리 주점 타이쿤'을 술 없이 축제 먹거리 부스로): 학생회관 카드 놀이 목록. 90초, 철판 세 칸(파전은 반쯤에 뒤집기, 다 익고 3.2초 지나면 탐), 식혜는 바로 보온판(4칸), 보온판 음식은 먼저 온 손님 중 주문한 사람에게 자동. 손님 8종(고양이는 값 대신 나뭇잎), 판마다 사건 둘(공연 끝 인파, 소나기, 떼창, 선배 싹쓸이, 가스 불). 시간이 갈수록 손님 간격 25% 짧게, 인내 30% 짧게. 축제 주간(RPGLife.semNow fest) 매출 1.5배, 동아리면 그 동아리 부스와 첫 판 동아리 점수, 낭만. 칭호 셋, 사전 한 줄.
  - 첫 화면 용량을 늘리지 않게 idle-mods.js data-idle 목록에 넣음(loadsize 한국어 3087K/3385K 그대로). 영어 101개 i18n-en-2.js. i18ncheck 새 누락 0.
  - 밸런스는 Node 가짜 화면으로 봇을 돌려 봄(scratch boothsim): 0.4초에 한 번 움직이는 완벽한 봇이 평소 15만~19만 원, 축제 27만~38만 원. 사람은 이보다 낮을 것이라 기준을 5만/12만/20만, 매출왕 15만으로.
  - tests/boothtest.js(학생회관 카드로 열기, 뒤집기, 자동 서빙, 탄 것 버리기, 판 끝 기록, 축제 1.5배). 이 VM(CPU 2, swiftshader)에서는 깨끗한 main도 요청 190개 뒤 4분 넘게 부팅이 멈춰 브라우저 테스트는 못 돌림(다음 회차나 사용자 환경에서 돌릴 것). 정적 sweep 7/8(실패는 예전부터의 gwanak-field-v1 키 중복).
- 다음 후보:
  1. booth 👍/👎 표가 모이면(/rates) 난이도 조정. 휴대폰 세로 화면에서 재료 단추 크기 확인(mobileui).
  2. 축제 주간에 학생회관 앞 실제 3D 부스 천막(동아리 천막 한 메시 재활용)과 손님 NPC 줄.
  3. 건의함 seq 6 공대 노래패 '단풍': 실제 동아리인지 공개 자료로 확인한 뒤 clubs-data.js에.
  4. 영어판 memes.js 1351줄.

## 2026-11-30 12:00 KST, 21회차
- 한 일:
  - **BUG-025 순간이동 뒤 굼뜬 화면**(건의함 seq 3): index.html 카메라가 camTarget.lerp(rdt*8)로만 따라가서 수백 m 이동하면 옛 자리에서 미끄러져 오며 중간 칸까지 그렸다. 목표와 40m 넘게 떨어지면 바로 옮김(_camGoal 재사용 벡터, 매 프레임 new Vector3 도 없앰). 회전 자체는 포인터를 바로 따름.
  - tour.js 길 위 쪽지 30장: 늘 보이던 MeshBasic 평면을 120m 안에서만 보이고 움직이게(nt.got 플래그로 주운 것 구분, 매 프레임 hAt 30번도 가까운 것만). 20회차 후보 1의 '#fffaf0 평면 30개'가 이것.
  - explore.js 전망 깃발, 조각: 모양과 재질 공유(깃발 재질은 못 찾음/찾음 둘을 바꿔 끼움, 예전엔 매 프레임 color.setHex).
  - 영어 누락 1(058ff5f 잠수 캐릭터 "{s} 근처에서 {s}") 채움. i18ncheck 새 누락 0.
  - 겨울 아침 사건 frosty_saddle 서리 앉은 자전거 안장(p08, 영어 포함), 위키 changelog.
  - 화면 점검 qasweep(GFX=low) b75, nat18_19, b500, gate: 오류 0, 건물 보임, 깨짐 없음.
- 커밋: 482b88d(쪽지, 깃발, 영어), cc955a2(카메라, 사건), 이 기록.
- 다음 후보:
  1. tour.js 비컨(명소 고리, 빛기둥)이 명소마다 재질 2개 새로 만듦: 색(CATC)별로 재질 공유, 고리는 색별 InstancedMesh.
  2. 아바타(rig 모델) 메시가 사람마다 8~10개: 먼 NPC 는 한 메시 임포스터.
  3. 낮은 fps 에서 회전이 끊겨 보이는 것(건의함 seq 3 나머지): 포인터 이동을 프레임에 모아 한 번에 반영하는지, 휴대폰 터치 회전 감도 확인.
  4. 75동 옥상 세부(위에서 보면 넓은 민 판, b75 장면에서 그대로).

## 2026-11-30 11:10 KST, 20회차
- 한 일:
  - **탈것 빌려 타기**(건의함 seq 1 "차가 너무 비싸요, 렌트해서 타 보고 싶어요"): vehicles.js 상회 카드의 상점 탈것마다 '🔑 2시간 빌리기'(CAT.rent 3,000/7,000/15,000/39,000원). S.own[id].rent = 반납 시각(G.t, 게임 분). 한 번에 한 대, 보험, 감가 없음(upkeepTick, resale 에서 뺌), 팔기 대신 반납. rentTick: 10분 전 알림, 끝나면 운전 중이면 5분 유예(레이스 중엔 끝날 때까지) 뒤 반납. 저장에 rent 와 tried(넷 다 빌리면 배지 '시승 전문가'). vehicletest 에 빌리기 확인 추가(통과. 운전, 레이스 속도 항목은 이 환경 fps 1 이라 실패, 예전부터 같은 원인).
  - **밤 중앙도서관 창**(19회차 후보 1): library 는 NightLights.patch 가 아니라 central-library.js 자체 셰이더(uNight). GLSL 에 nlOcc(층 켜짐 배율 0.3~1.6), nlW(층 밝기 0.6~1.15, 층 주된 색 전구/주광/형광, 창 넷 중 하나 다른 색, 창별 ±20%)를 넣어 관정관 유리, 짙은 유리층, 본관 창 띠, 루버 네 곳에 씀. qasweep n_lib(22시) 셰이더 오류 0, 층마다 색과 밀도가 섞여 보임.
  - explore.js 해태 석상 5메시(재질 5개)를 정점색 메시 하나, 공유 재질로(6동 30호출 → 6, 19회차 후보 3).
  - 건의함 seq 3("회전, 장소 이동 때 딜레이")은 재현 정보가 없어 보류. seq 6, 7(동아리 단풍, 동아리 여러 개)은 주간 건의함 작업 몫.
- 커밋: 25dc9d3(빌리기, 도서관 창, 해태), 이 기록과 함께 시승 배지.
- 다음 후보:
  1. 버들골 먼 시야 MeshBasic 평면 30개(tourHide, #fffaf0)와 tourHide 원통/고리: 같은 색끼리 InstancedMesh 또는 거리 숨김.
  2. explore.js 전망 포인트 깃발(6곳 x 2메시, 재질 각각): 깃대는 공유 재질, 깃발은 색만 다르니 재질 둘(찾음/못 찾음)로 공유.
  3. 아바타(rig 모델) 메시가 사람마다 8~10개: 먼 NPC 는 한 메시 임포스터.
  4. 건의함 seq 3 딜레이: 순간이동 직후 첫 프레임 멈춤(건물 칸, 텍스처 지연 로드) 재기. tests/bldgshots 로 이동 직후 프레임 시간.
  5. 영어판 memes.js 1351줄.

## 2026-11-30 10:20 KST, 19회차
- 한 일:
  - **영어 누락 97개**(18회차 후보 0): 놀이 손질(c5f70fc)의 researchgames 57, deptgames 26, campushappen 9, minigames2 3, minigames 2를 i18n-en-2.js 묶음으로. 간식 메모 줄은 끝 {s}가 빈 경우를 위해 틀 셋("{s} {s}: {s} 좋아함", ", {s} 못 먹음" 붙은 것). i18ncheck 새 누락 0.
  - **BUG-023 공동 보스가 4분의 3에서 안 깎임**(건의함 버그 2건): server/world.js hit()의 한 사람 몫 25% 상한이 채널 접속자 2명 이상이면 늘 걸려서, 때리는 사람이 4명 미만이면 못 잡았다. 최근 30초 안에 때린 사람 수로 나눔. servertest 에 회귀 확인(옛 코드에서 실패 확인), sleeptest 통과.
  - **BUG-024 자동 이동이 뒤로 돌아감**(건의함): quest-nav.js route()가 가장 가까운 길목(내 뒤일 수 있음)부터 이어서 생긴 꺾임. trimBack(): 이미 다음 길 구간 위 12m 안이면 그 길목 건너뜀, 목표 쪽 끝도 같게.
  - 화면 점검 qasweep(GFX=low) gate, n_gate, n_lib, n_eng301: 오류 0, 건물 보임. 밤 중앙도서관은 전 층 창이 고르게 켜져 납작해 보임(후보).
  - **정류장 묶음**: 쉼터 37 + 정류장 기둥 25를 InstancedMesh 2개로(62 → 2호출, ?stopinst=0). 원래 메시는 숨기고 1초마다 행렬 복사. 찾다 보니 real-details 의 '회색 지붕 유리 쉼터' 교체가 쉼터가 늦게 생겨 0개였다. 생길 때까지 다시 보게 고쳐 이제 37개 교체. 바닥판 아래로 두껍게.
- 커밋: 6fe9035(보스, 영어), 367d82f(자동 이동), d29219d(정류장 묶음), 이 기록(통계 키 i18n-skip).
- 다음 후보:
  1. 밤 중앙도서관(62) 창: 층과 칸마다 켜짐 섞기(NightLights.patch 쪽인지 library 전용 에셋인지 먼저 확인).
  2. 버들골 먼 시야 MeshBasic 평면 30개(tourHide, #fffaf0)와 tourHide 원통/고리 묶음(색별 9개씩, 장소 표식): 같은 색끼리 InstancedMesh 또는 거리 숨김.
  3. explore.js 해태 6동이 각 6메시(36호출): 정점색 병합으로 6.
  4. 아바타(rig 모델) 메시가 사람마다 8~10개: 먼 NPC 는 한 메시 임포스터.
  5. 영어판 memes.js 1351줄.

## 2026-11-30 09:40 KST, 18회차
- 한 일:
  - 화면 점검 qasweep(GFX=low) garden, b64_67, dorm, valley, lakepark: 오류 0, 건물 모두 보임. 수목원 잔디는 이제 다른 곳과 같은 색(148,182,104)이라 17회차 후보 2는 끝. 휴대폰 UI(uishots phone, land)는 다른 세션이 손보는 중이라 건드리지 않음(세로 화면 접힌 '지금' 칩이 3D 이름표 위에 겹쳐 보이는 정도).
  - 그리기 호출 분해(renderBufferDirect 를 잠깐 감싸 물체별로 셈): 버들골 먼 시야 711호출 중 190이 bld-plus.js 건물(동마다 1), 24가 동아리 소개제 천막(6동 x 4메시, 재질도 각각).
  - **bld-plus 칸 묶음**: 250m 칸 x 재질별 메시 30개, b.mesh 는 본체만 남긴 보이지 않는 재질(클릭, 레이캐스트 그대로), 세부는 칸 테두리 상자가 NEAR 밖일 때 drawRange 로 뺌, 부서지면 정점 접기. 711 → 538(버들골), 621 → 453(관악사), 661 → 657(신림동 가까이). ?bpmerge=0 예전 방식.
  - clubs.js 소개제 천막 정점색 메시 하나(24 → 1). 학생회관 앞에서 찍어 모양 확인.
  - nature-kit.js 버드나무 봄, 여름 색을 카키에서 연두로(hsl 0.2/0.6/0.5 → 0.22/0.52/0.44, 여름 0.24/0.42/0.32).
  - 여름 사건 cicada_chorus 매미 합창 대회(p08, 영어 포함). 위키 changelog.
- 커밋: 7a4d3c6(칸 묶음, 천막), 이 기록과 함께 버드나무, 매미.
- 다음 후보:
  0. **영어 누락**: 다른 세션 커밋 c5f70fc(놀이 손질, 09:23)부터 `node tests/i18ncheck.js` 실패. researchgames.js 57, deptgames.js 26, campushappen.js 9, minigames2.js 3, minigames.js 2. 그 세션이 마무리 안 했으면 다음 회차에 I18N.L 로 채울 것.
  1. 남은 큰 몫: 버들골 시야 이름 없는 Lambert 396정점 21개 + 노란 원통(#f0b33a) 14개가 같은 자리에 짝으로 있음(-140,64,547 / -169,46,182 등). 어느 모듈인지 찾아 InstancedMesh 로(35호출).
  2. MeshBasic 평면 21개(userData.tourHide, 색 #fffaf0)와 장소 Sprite 20개(plOn). 같은 재질 묶기 또는 거리로 숨기기.
  3. 그림자 패스: 칸 메시가 통째로 그림자에 들어감. 신림동 가까이에서 호출이 조금 늘면 칸을 더 작게(150m).
  4. 영어판 memes.js 1366줄(말장난이라 의도적으로 뺀 것, 화면 노출 많은 것만 골라 의역할지).
  5. 75동 옥상 세부(위에서 보면 넓은 민 판).

## 2026-11-30 08:10 KST, 17회차
- 한 일:
  - 화면 점검 qasweep(GFX=low) lib, libstairs, b303, b200, gateplaza: 오류 0, 건물 모두 보임, 깨짐 없음.
  - qasweep.js 에 `CUSTOM='이름:cx,dy,cz,ax,ay,az[,시각];...'` 임시 시점과 화면 가운데 광선이 맞은 물체(hit: 거리, 점, 이름 사슬, 동)를 더함. 뭔지 모를 물체 찾을 때 씀.
  - 16회차 후보 3(자하연 장면 왼쪽 앞 베이지 큰 상자)은 박물관 70동(museum.js 석재 원통 + 창 없는 상자, 지붕 고창)이었다. 실제도 창 없는 석재라 그대로.
  - **넓은 잔디 형광 연두**(15, 16회차 후보 1): 원인은 땅 셰이더가 아니라 index.html 바닥 캔버스 ACOL 의 OSM 잔디밭 색(grass #a3c47f, park, garden)이 바탕 땅(158,176,130)보다 밝은 연두였던 것. #8fae72/#8cab70/#91b075 로. 정문 예술 공원 화소 164,196,118 → 143,179,98, 버들골 137,171,93.
  - 겨울 사건 두 개(p08, 영어 포함): foggy_glasses 김 서린 안경(중앙도서관 62 안, 겨울), hot_can 온장고의 빨간 불(겨울 바깥, 데자와 아이템). 위키 changelog.
- 커밋: 1fae076(잔디, qasweep), 00073b6(사건), 이 기록.
- 다음 후보:
  1. 버들골, 정문 예술 공원 잔디가 이제 진한 풀색(채도 조금 높음). 한낮 사진과 비교해 더 회녹색이 좋으면 ACOL 을 휘도 쪽으로 조금 더.
  2. 수목원(garden) 화소 161,182,127 로 다른 곳보다 밝음: garden.js 가 자기 잔디 재질을 쓰는지 확인(CUSTOM 시점 hit 로).
  3. 301 탑이 더 남색이어야 하면 GLASS 금속성을 탑 칸만 낮추기.
  4. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js). b200 장면 634호출.
  5. 영어판 memes.js 1366줄.
  6. 75동(b75.js) 옥상이 넓은 민 회색 판: 공조기, 배수 얼룩 같은 옥상 세부(위에서 내려다보는 언덕길에서 보임).

## 2026-11-30 07:00 KST, 16회차
- 한 일:
  - 화면 점검 qasweep(GFX=low) jaha, hum, redsq, eng301, budle: 오류 0, 건물 모두 보임. 눈에 띈 것은 301동 탑 유리가 코발트색으로 너무 새파란 것, 봄 버들골 잔디가 넓고 밝은 연두인 것(15회차 후보 2 그대로).
  - eng-towers.js 301 탑 유리 hsl 채도 46~58% → 24~34%, 명도 26~34 → 23~30, 302 큐브 40~54% → 26~36%. 한 장 더 찍으니 남청색으로 가라앉았지만 금속성 0.84 하늘 반사 때문에 여전히 파란 편(사진도 맑은 날엔 파래서 이 정도로 둠).
  - 계절 사건 두 개(p08, 영어 포함): lost_glove 난간 위 장갑 한 짝(겨울), sweet_potato 군고구마 냄새(가을, 겨울 16.5~20시). 위키 changelog.
  - suggestions/inbox 비어 있음. BUGS.md 열린 것은 재확인 필요인 테스트 4개(015~018)뿐.
- 커밋: 10fd89f(사건), d0eadd9(301 유리), 이 기록.
- 다음 후보:
  1. 봄, 여름 넓은 잔디(버들골, 수목원) 밝은 연두: 땅 셰이더 잔디 명도를 넓은 평지에서만 조금 낮출지(낮 13시 버들골 화소 재기).
  2. 301 탑이 더 남색이어야 하면 GLASS 금속성(B 215 → 180)을 탑 칸만 낮추기(RM(105,35) 줄이 칸별 값).
  3. 자하연 장면 왼쪽 앞 베이지 큰 상자(창 없는 벽, 옥상 태양광)가 어느 동인지 확인. 창 없는 면이 실제와 맞는지.
  4. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js). budle 634호출.
  5. 영어판 memes.js 1366줄.

## 2026-11-30 06:12 KST, 15회차
- 한 일:
  - **가을, 겨울 잔디 마름**(14회차 후보 1): textures.js 땅 셰이더에 uniform dDry(0~1). 잔디(green) 자리만 짚빛 황갈색으로 섞고 숲 바닥(dark)은 낙엽 갈색, 얼룩 n1 로 덜 마른 자리를 남김. tour.js applySeason 이 정함(가을 0.55, 겨울 0.7, 땅 셰이더가 늦게 만들어지면 TEXTURES.dry 를 읽음). 땅 전체를 곱하던 가을 tint #ffd9a8/발광 #3a1e00 은 #fbe9d2/#1c1000 으로 옅게(도로까지 주황이던 것).
  - forest.js 가을 숲 지붕(14회차 후보 2): #998052/#5d4a33, 강조 #b3603d 비율 0.32. 버들골, 호수공원 사진에서 갈색 숲에 초록과 붉은 점이 섞여 보임.
  - 계절 사건 두 개(p08 사계절 팩, 영어 포함): 가을 낙엽 더미(leaf_pile), 겨울 아침 계단 살얼음(stair_ice). 위키 changelog.
  - 화면 점검 qasweep(GFX=low) b75, nat18_19, b102, b138, b500: 오류 0, 건물 모두 보임, 눈에 띄는 깨짐 없음.
  - seasonshots.js: 계절 바꾼 뒤 4초(SEA_WAIT) 기다리고 찍음(14회차 후보 3).
- 커밋: f47a66e 앞 두 개(잔디 마름, 계절 사건), 이 기록.
- 다음 후보:
  1. 가을 잔디가 멀리서는 연한 레몬빛(버들골 넓은 잔디). 마른 색을 조금 더 갈색 쪽(vec3(1.22,1.02,0.6) → (1.18,0.95,0.6))으로 할지 한 장 더.
  2. 봄, 여름 넓은 잔디(b75 앞, 버들골)가 아직 밝은 연두. 해 높은 한낮에 더 밝아 보이는지 저녁 사진과 비교.
  3. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js). b75 정면 607호출, 160만 삼각형.
  4. 영어판 memes.js 1366줄.
  5. 수목원(garden) 잔디 색.

## 2026-11-30 05:10 KST, 14회차
- 한 일:
  - **겨울 가로수 잎 진 모양**(13회차 후보 1): roads.js 가로수 수관 InstancedMesh(cn)의 geometry 를 겨울에만 갈아 끼움(큰 가지 5개, 잔가지 15개, 삼각 기둥, 비색인 병합). 인스턴스 행렬과 그리기 호출은 그대로, 그림자도 앙상해짐. 겨울 색은 회갈색 #6b5d50 위주, 30%만 눈빛 #b4b2ad. Roads.streetTreeShape(s).
  - 딴짓 도감 20칸째 dusk 노을 맛집(17.5~19.3시, 정문보다 50m 높은 곳, 가만히 30초). 영어 quirks.js 쌍과 i18n-en-2.js, 위키 quirks.md, changelog.md, quirkstest.js 한 줄(브라우저 테스트는 안 돌림).
  - 가을 잔디(13회차 후보 2)는 tour.js 가을 tint(#ffd9a8, 발광 #3a1e00)를 낮춰 봤는데, 버들골 사진에서 연두 잔디 색이 그대로였다. 잔디는 tour.js findMats 가 잡는 큰 PlaneGeometry 가 아니라 다른 땅 셰이더(textures.js) 쪽인 듯해서 되돌림(커밋 안 함). 가까운 비탈의 주황 얼룩은 forest.js 숲 지붕(SEA_CAN autumn).
  - 계절 바꿈 직후 4.5초 안에 찍은 사진에 단풍 색이 남아 보였는데, 6초 뒤 인스턴스 색을 세어 보니 되돌아와 있었다(details.js 2초, landmarks 3초 주기와 swiftshader 느린 프레임 탓). 버그 아님. seasonshots 대기를 늘리거나 SEA.check() 를 직접 부르면 됨.
- 커밋: 6370cbd(겨울 가로수), bfeb4f2(노을 맛집), 이 기록.
- 다음 후보:
  1. 가을 잔디 연두: textures.js 땅 셰이더에 계절 uniform(가을 짚빛 섞기 0.3, 겨울은 눈 셰이더가 있는지 먼저 확인). tour.js groundM 이 실제로 어떤 메시인지 `__g.scene` 에서 확인할 것.
  2. 가을 숲 지붕(forest.js SEA_CAN autumn) 가까이서 아직 주황 얼룩이 강함(버들골 앞 비탈). 바닥 갈색 쪽 채도를 더.
  3. seasonshots.js 계절 바꾼 뒤 Forest/details/landmarks check 를 직접 불러 대기 줄이기.
  4. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js).
  5. 영어판 memes.js 1366줄.

## 2026-11-30 04:10 KST, 13회차
- 한 일:
  - 계절 화면 점검 도구 `tests/seasonshots.js`(SEASONS, VIEWS=edge,budle,garden,lake,mountain, ?gfx=low, 장마다 sea_<계절>_<시점>.png). 캔버스 화소는 preserveDrawingBuffer 가 꺼져 0 으로 읽히므로 PNG 를 PIL 로 잰다.
  - **가로수가 늘 초록**: roads.js 가로수 351그루(roads-tree, InstancedMesh)는 details.js 계절 색이 안 닿아 겨울 눈밭에서도 잎이 무성했다. 원래 색을 떠 두고 2초마다 계절이 바뀔 때만 다시 칠함(가을 적갈색, 은행 노랑 5색, 겨울 회갈색과 눈빛 86%, 봄 연두 22%). Roads.streetTreeTint(), Roads.streetTreeSeason.
  - forest.js 가을 수관(12회차 후보 1): 산 전체가 주황 융단(버들골 화소 148,117,60) → #ad7f45/#6f4a2b, 강조 붉은 #c4673a 비율 0.55→0.4. 신갈나무 적갈색과 소나무 초록이 섞여 보임.
  - 딴짓 도감 두 칸(19칸): tree 가로수 친구(Roads.treeSpots 2.2m 안 가만히 15초), snow 첫 발자국(겨울 6~9시 눈길 100m). 영어는 quirks.js 쌍과 i18n-en-2.js 둘 다. 위키 quirks.md, changelog.md 갱신.
- 커밋: 04f2a93(가로수 계절, 가을 숲), 딴짓 두 칸, 이 기록.
- 다음 후보:
  1. 겨울 가로수가 여전히 잎 덮인 공 모양(색만 회갈색). 겨울엔 수관 크기를 줄이거나 가지 모양 텍스처로 앙상하게(인스턴스 행렬 y 스케일 0.6 정도, 그림자도 줄어듦).
  2. 가을 잔디(tour.js applySeason autumn #ffd9a8 + emissive #3a1e00)가 겨자색. 실제 늦가을 잔디는 짚빛 황갈색이라 채도를 조금 낮출지 한 장 더 볼 것.
  3. 수목원(garden) 여름 잔디가 다른 곳보다 연두(화소 153,182,117). 땅 셰이더 green 판정 영역 차이인지.
  4. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js).
  5. 영어판 memes.js 1366줄: 화면에 자주 나오는 것부터 덩어리로.

## 2026-11-30 03:15 KST, 12회차
- 한 일:
  - **가까운 숲이 까맣던 원인**(11회차 후보 1): forest.js 계절 색 uniform 을 `Color.set('#..')`으로 넣었는데 three r160 은 이미 선형 값으로 바꿔 두고, 셰이더(FS_COLOR)는 이 값을 sRGB 로 보고 pow(2.2)를 또 걸었다. 그래서 산 숲 지붕 반사율이 1~3% 로 거의 검정(호수공원 서쪽 비탈 화소 8,19,6). `setStyle(c, LinearSRGBColorSpace)`로 sRGB 숫자 그대로 넣음. 그동안 메우던 캠퍼스 숲 밝히기 보정(×1.18~1.26, +0.03)은 ×1.04~1.07 로 줄임. 숲 바닥 색은 pow(gwCb) 로 예전 밝기 유지. `?fsrgb=0` 이면 예전 색(비교용).
  - 조명 실험 방법 메모: render.js 가 매 프레임 조명 값을 다시 쓰므로 `Object.defineProperty(light,'intensity',{get,set})`로 잠가야 실험이 된다(해를 끄면 숲 화소가 1/3 로, 그림자 끄기는 영향 없음 → 그림자가 아니라 반사율 문제였음).
  - 영어판 맞춤법 지키미(deptgames.js): 영어판에서는 SPELL_EN(your/you're, their/there 등 20문제)을 쓴다. 기준선 1416→1367, 남은 것은 memes.js 1366, ui-panels.js CSS 1.
- 커밋: f90e309(숲 색), 3b63c4e(영어판 맞춤법).
- 다른 셰이더에 같은 이중 선형화가 있는지 `vec3( 2.2 )` 로 찾아봤는데 forest.js 뿐이었다.
- 다음 후보:
  1. 가을, 겨울 숲 색을 한 장씩 볼 것(색이 제대로 밝아져서 가을 단풍 #c98a3a 가 너무 주황일 수 있음). 원경 능선 띠(ridge, 정점색)는 이번에 안 바꿨으니 가까운 숲과 색 이음이 맞는지도.
  2. qasweep 기본 GFX=mid 가 swiftshader 에서 멈춤: 정문 ?gfx=mid 그리기 호출, 삼각형 확인.
  3. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js).
  4. 영어판 memes.js 1366줄: 밈 사전이라 덩어리로 나눠 몇 회차에 걸쳐(화면에 자주 나오는 것부터).
  5. 수목원(garden) 잔디가 아직 밝은 연두(화소 157,179,122). 땅 셰이더 잔디 채도는 11회차에 낮췄으니 수목원은 다른 모듈 색인지 확인.

## 2026-11-30 02:00 KST, 11회차
- 한 일:
  - 화면 점검(qasweep gate, lakepark, b64_67, dorm, n_lib, ?gfx=low): 오류 0, 건물 모두 보임. ?gfx=mid 는 swiftshader 에서 정문 장면 스크린샷이 30초를 넘겨 멈춤(새 모듈 gfx-plus, streetscape 들어온 뒤). 점검은 GFX=low 로.
  - textures.js 땅 셰이더: 잔디 채도 낮추기(휘도 쪽 22%, 조금 따뜻하게). 형광 연두가 장난감처럼 보이던 것 → 회녹색(b64 앞 화소 평균 146,157,115). 숲 수관, 도로, 인조잔디 축구장은 그대로.
  - 영어판 기준선 1474→1416: 화면 문구(도라지 라운지 알림, 위치 권한 안내, 배달 로봇 대사, 축제 부스 안내판, 셔틀 증편, 샤 퀴즈 풀이) 영어 추가, 영어에 한글이 섞여 누락으로 잡히던 3개는 로마자로, 건물 근거와 OSM 출처, 통계 문구는 /*i18n-skip*/. 검사기가 index.html 안쪽 스크립트에서도 skip 을 따르게 고침. 남은 것은 memes.js 1366, deptgames.js 49(맞춤법 게임), ui-panels.js CSS 1(템플릿 첫 줄을 지우면 토크나이저가 꼬여 skip 불가).
- 커밋: b4621ac(잔디), 3658079(영어판).
- 숲이 까만 것 조사 이어서: 해 0, 반구광 3배를 render 감싸기 안에서 걸었는데 화소가 그대로였음. render.js 가 그 뒤에 조명을 다시 써서 실험이 무효. 다음엔 scene.onBeforeRender 나 render.js 의 값 쓰기 뒤에서 바꿀 것.
- 다음 후보:
  1. 가까운 숲 까만 것(호수공원 서쪽 비탈, 화소 17,41,8): 위 방식으로 빛 원인 가르기, `?forest=0` 한 장.
  2. qasweep 기본 GFX=mid 가 swiftshader 에서 멈춤: 장면이 무거워졌는지 ?gfx=mid 그리기 호출, 삼각형 확인(정문 low 596호출, 134만 삼각형).
  3. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js).
  4. 영어판 deptgames.js 맞춤법 퀴즈 49줄은 영어판용 다른 문제로.
  5. 잔디 색을 저녁, 가을, 흐린 날에 한 번 볼 것(너무 회색이면 0.78→0.85).

## 2026-11-29 15:20 KST · 1회차
- 한 일: 건물 병합(240m 칸×외벽 종류) + 셰이더 외관(난간·갓돌·접지 AO·그늘 외벽 되튐빛·건물별 색·옥상 색 섞기·밤 창문 무늬 건물별) 시제품을 만들어 테스트까지 통과(호출 정문 771→557, 인문대 388→264, 공중 644→456). 그런데 push 직전 main에 건물 그래픽 스레드의 `buildings.js`(건물별 재질·facades.json·거리 LOD·파라펫·출입구)가 들어와 겹쳐서 **싣지 않음**. 코드는 `tools/proto/bldg-merge.js`(로드 안 함)에 보관.
- 남긴 것: 측정 도구 `tests/bldgshots.js`.
- 지금 main(buildings.js 포함) 기준 수치 `?gfx=low`: 정문 816호출/201만 삼각형, 도서관 350, 행정관 430, 인문대 444, 공중 694. buildings.js 전(771·289·354·388·644)보다 호출이 늘었다.
- 다음 후보(우선순위):
  1. **나무가 삼각형의 대부분**: Kenney 나무 InstancedMesh 2개가 지도 전체 8000그루(휴대폰 3500)를 한 메시로 그려 low에서도 장면 ~190만 삼각형(+그림자 패스, 20개 메시가 castShadow). 칸별 분할·먼 나무 저폴리 LOD. details.js(계절 instanceColor, geometry uuid 비교)·render.js(바람 onBeforeCompile, findTrees count>300·castShadow)·landmarks.js(행렬 0)가 큰 두 메시를 찾아 쓰니 함께 맞출 것.
  2. **건물 멀리용 병합**: buildings.js 멀리용(벽+지붕 2그룹) 건물 중 재질 배열이 같은 것끼리 칸별 병합(시제품 참고). 원래 b.mesh 는 visible=false 로 두면 레이캐스트·tour.js 겨울 옥상이 그대로 됨(three 레이캐스트는 visible 을 안 봄). 건물 스레드와 겹치지 않게 buildings.js 안에서 하거나 BUILDINGS API 고리 필요.
  3. **그늘진 외벽이 너무 어둡다**: hemi 0.9(r160 Lambert 는 /π)라 해 반대쪽 외벽이 거의 검게 나옴(행정관 흰 콘크리트도 짙은 회색). 시제품은 벽 재질에 되튐빛(해·하늘빛 비례 uniform ×0.075/0.05)을 더해 해결 → buildings.js 재질이나 render.js 쪽에 넣을 것.
  4. 휴대폰(390×844) UI가 3D 화면을 거의 다 가림: 상단 조작판+목표 추적기+스탬프 카드+정류장 안내+조이스틱이 한꺼번에. 추적기 접기 기본값·스탬프 카드 자동 닫기.
  5. 카메라가 플레이어에 가까울 때 내 이름표가 화면 가운데를 크게 가림.

## 2026-11-29 16:30 KST · 2회차
- 한 일(새 파일 `polish.js`, `?polish=0` 끄기, window.Polish — 다음 회차의 작은 다듬기도 여기에 모을 것):
  - 머리 위 글씨판 크기 상한: onBeforeRender 에서 화면 높이 비율로 묶음(건물·말풍선·다른 사람 5%, 내 이름표 3.2%·폭 42%, 카메라가 아주 가까우면 흐리게). 그리기 호출·텍스처 증가 없음. G.makeLabel 을 감싸서 모듈이 만드는 글씨판에도 적용.
  - 건물 이름표 depthTest=true: 행정관 앞에서 중앙도서관·관정관 등 뒤 건물 이름이 벽 위에 겹쳐 보이던 것 사라짐.
  - 휴대폰: 접힌 목표 추적기는 목표 한 줄만(217→119px, 이동 수단·셔틀 안내는 펼치면), 스탬프 카드 설명 숨기고 도장 작게.
  - render.js: 땅 되튐빛(해빛×고도×0.14 를 반구광 아래색에 더함) — 그늘진 외벽이 덜 검게. 비 오면 sunI 가 줄어 자동으로 약해짐.
  - 측정 도구 `tests/mobileui.js`(390×844, 시작 후 화면 가운데 띠를 가리는 요소와 비율).
- 수치(?gfx=low, 나무 임포스터 들어온 뒤): 정문 822호출/74만 삼각형, 도서관 361, 행정관 446, 공중 697 — 삼각형은 200만→70만으로 줄었고 호출은 그대로.
- 다음 후보:
  1. 그리기 호출: 정문 822·공중 697. buildings.js 멀리용 병합(1회차 후보 2, tools/proto/bldg-merge.js 참고).
  2. 투어 '★ 행정관' 같은 명소 글씨판이 건물 이름표와 같은 높이에 겹침 → 명소 글씨판을 아래로 내리거나 가까울 때만.
  3. 휴대폰 상태판이 접혀도 버튼 3줄(199px). 세 번째 줄(소리·부수기·언어·여행·사진)을 ☰ 안으로.
  4. 휴대폰 스탬프 카드가 신호 칩(📡)·정류장 안내와 아래쪽에서 겹침.
  5. 행정관 외벽 텍스처가 창이 커서 멀리서 짙은 회색 — 실제는 흰 격자가 더 두드러짐(건물 스레드와 겹치지 않게 facades 쪽 의견만).
- 2회차 이어서(16:40): 휴대폰 접힌 상태판 빠른 버튼을 옆으로 넘기는 한 줄로(상태판 199→158px), 스탬프 카드를 신호 칩(📡) 위로, tour.js 명소 글씨판(★ 행정관)을 지붕+1.4m로 내려 건물 이름표와 안 겹치게. → 위 후보 2·3·4 처리. 남은 것: 1(그리기 호출), 5(행정관 외벽).

## 2026-11-29 17:30 KST, 3회차
- 한 일:
  - buildings.js 벽 셰이더(patchWall)에 **하늘과 땅 채움빛** `bFill`: 반구광 색(하늘 65%+땅 35%)×세기×`BUILDINGS.fillK`(기본 1.4, `?fill=`로 조정)를 해를 등진 면에 더 많이(해 쪽 면은 25%). 그늘진 흰 콘크리트(행정관, 중앙도서관)가 검회색(화소 ~65)→밝은 회색(~130). 밤이나 비엔 반구광을 따라 자동으로 약해짐. 호출, 텍스처 증가 없음(셰이더 몇 줄, 0.3초마다 uniform 하나).
  - landmarks.js OSM 계단 챌면 색 #6f695f→#a39b8e: 행정관 앞 넓은 계단이 그늘에서 거의 검게 보이던 것.
  - polish.js 3): 휴대폰 게임 중 '🎯 오늘 보상' 칩이 상태판 오른쪽 위(체력 숫자, 눈 버튼)를 덮던 것 → 상태판 아래 왼쪽, 오른쪽 아래 'English' 버튼이 정류장 안내와 행동 버튼을 덮던 것 → 그 아래 작은 'EN' 단추.
- 확인한 것: 301동 앞 시점의 '하늘을 가로지르는 회색 들보'는 카메라 바로 옆 신호등 팔(시험용 시점 탓), 버그 아님.
- 다음 후보:
  1. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  2. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼('타기')을 반쯤 가림 → 카드 폭을 줄이거나 버튼 위로.
  3. 중앙도서관 벽 위에 '★★ 관정관 옥상정원', '★★ 중앙도서관' 명소 글씨판이 벽 앞에 떠 보임(depthTest 없음) → 건물 이름표처럼 가림 처리.
  4. 채움빛 뒤 벽돌 건물(학생회관 등)이 너무 밝아졌는지 저녁(HOUR=17)이나 흐린 날에 한 번 볼 것.
- 글쓰기 규칙(가운뎃점 금지)이 이 회차 도중 생김. 3회차 첫 커밋 메시지에는 남아 있음(히스토리는 안 고침). 다음 회차부터 커밋, 로그, 주석 모두 쉼표로.

## 2026-11-29 18:15 KST, 4회차
- 한 일:
  - **학생회관(63동) 전용 에셋** `student-hall.js`(?shall=0): 1층 들인 유리 상가와 기둥 열, 2~5층 벽돌 허리벽과 띠창, 콘크리트 층 띠, 옥상 설비, 아크로폴리스 쪽 현수막. 그리기 호출 3, buildings.js 는 63동을 건너뜀. 근거와 한계는 building-assets.md.
  - tour.js: 건물 위 명소 글씨판(★★ 중앙도서관 등)도 depthTest 를 켜서 앞 건물 벽에 가려지게(3회차 후보 3).
  - `project/memory/building-assets.md` 새로 만듦(전용 에셋 목록, 근거, 다음 후보).
- 확인: 문법 검사, tests/shallshot.js 스크린샷 2장(오류 없음, 장면 호출 200).
- 다음 후보:
  1. 전용 에셋: 박물관(70동), SK경영관(58), 우석경제관(223), 220동. 학생회관은 실제 사진을 받으면 벽돌 색과 창 비율 보정.
  2. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  3. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼('타기')을 반쯤 가림.
  4. 채움빛 뒤 벽돌 건물이 저녁이나 흐린 날 너무 밝은지 확인.

## 2026-11-29 19:10 KST, 5회차
- 한 일: **SK경영관(58동) 전용 에셋** `sk-hall.js`(?skh=0): 붉은 갈색 벽돌 두 동이 T자로 만나는 외곽선 그대로, 세로로 긴 창, 긴 벽마다 삼각 돌출 유리창(2층~지붕 아래, 20개), 두 동 사이 틈에 납작한 반원 매스(돌 2개 층, 유리 1개 층, 처마, 둥근 천창)와 깊이 들인 입구, 벽돌 파라펫과 석재 갓돌, 옥상 설비. 그리기 호출 5, 삼각형 약 1500. 근거는 정림건축 프로젝트 페이지(building-assets.md).
- buildings.js 는 58동을 건너뛰는 한 줄, index.html 은 placement-fix.js 앞 한 줄.
- 확인: 문법 검사, tests/skhallshot.js 스크린샷 2장(오류 없음).
- 다음 후보:
  1. 전용 에셋: LG경영관(59, 같은 마당), 박물관(70, 외관 자료 더 찾기), 우석경제관(223), 220동, 음악대학(54, 55), 호암교수회관.
  2. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  3. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼을 반쯤 가림.
  4. SK경영관 사진을 구하면 벽돌 색, 창 비율, 반원 매스 크기 보정. 삼각 돌출창은 외곽선 밖으로 1m 나와 충돌과 살짝 안 맞음(지금은 2층부터라 걸어 다닐 때 문제없음).

## 2026-11-29 20:10 KST, 6회차
- 한 일: **우석경제관(223동) 전용 에셋** `woosuk.js`(?ws=0): 밝은 회색 석재 패널과 3m 간격 네모 창, 남동쪽 끝 짙은 유리 상자 동(세로 핀, 석재 동보다 높음), 서쪽 도로 쪽 유리 로비와 두꺼운 석재 캐노피(이름 글자), 앞마당 계단, 옥상 설비와 태양광. 그리기 호출 6, 삼각형 약 1,030. 근거는 building-assets.md.
- buildings.js 는 223동을 건너뛰는 한 줄, index.html 은 placement-fix.js 앞 한 줄.
- boot 한 번으로 아직 일반 상자로 남은 이름 있는 동 목록을 뽑아 building-assets.md '다음 후보'에 적음(구역 모듈 덕에 많이 줄었음).
- 확인: 문법 검사, tests/woosukshot.js 스크린샷 2장(오류 없음, 장면 호출 140~219).
- 다음 후보:
  1. 전용 에셋: 자하연식당(자하연 남쪽, 외관 자료 다시 찾기), 법학도서관(72), 국제대학원(140), 포스코 스포츠센터(71-2), 치의학대학원(86).
  2. (처리함) 우석경제관 입구 1층 유리가 검게 보이던 것: 로비 유리 정점색 1.75 배로 밝힘. 낮, 밤 사진으로 한 번 더 볼 것.
  3. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  4. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼을 반쯤 가림.

## 2026-11-29 21:10 KST, 7회차
- 한 일: **박물관(70동) 전용 에셋** `museum.js`(?museum=0): 베이지 석재 판 벽(창 거의 없음), 서쪽 모서리 석재 원통(외곽선 볼록에 원 맞춤, 꼭대기 '70'), 낮은 유리 입구동과 '박 물 관' 글자, 북쪽 낮은 날개, 높은 전시동, 모든 벽 위 짙은 갈색 두겁, 지붕 유리 고창, 입구 앞 포장. 그리기 호출 5, 삼각형 약 720. 근거는 CC0 사진(photos/museum.jpg)과 한국민족문화대백과(building-assets.md).
- buildings.js 는 70동 건너뛰는 한 줄, zone-arts.js 는 owns 에서 70동을 빼는 조건 하나, index.html 은 placement-fix.js 앞 한 줄.
- 조사만 하고 못 쓴 것: 아시아연구소(101동, 2013-02 준공, snuac-cas 연혁), 호암교수회관(공식 페이지가 다른 주소로 넘어가 못 읽음). 둘 다 지금은 zone-south.js 가 짓는다.
- 확인: 문법 검사, tests/museumshot.js 스크린샷(오류 없음, 장면 호출 186~362).
- 다음 후보:
  1. 박물관 표석 위치를 입구 앞으로(landmarks.js 는 b.door 기준이라 남서쪽에 섬). 실제 입구 방향 사진 확인.
  2. 전용 에셋: LG경영관(59), 두산인문관(8), 법학관(15, 17), 호암교수회관(125), 아시아연구소(101). 지금은 구역 모듈의 아틀라스 상자.
  3. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  4. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼을 반쯤 가림.


## 2026-11-29 23:00 KST, 8회차
- 한 일: **법학도서관(72동) 전용 에셋** `law-library.js`(?lawlib=0): 청록 유리 커튼월(1.5m 칸, 4m 층, 층마다 금속 띠 선반), 화강석 굽, 금속 파라펫, 입구 쪽 긴 변 가운데 폭 15m 깊이 10m 맑은 유리 아트리움.
  유리 너머로 옛 도서관 정면(마름돌 벽, 창 8개, 작은 박공 유리문), 화강석 기둥 4개, 붉은 현판, 돋을새김 박공, 천창 천장, 옆벽 금속 판과 발코니가 보임. 지붕 위 천창 상자, 앞 포장과 계단.
  그리기 호출 5(본체 3, 아트리움 2), 삼각형 약 980. 아트리움은 700m(휴대폰 450m) 밖에서만 숨기고 그때 앞 유리를 불투명하게.
- 다른 파일: buildings.js 72동 건너뛰는 한 줄, zone-humsoc.js owns 와 짓기 루프에서 72동 빼기(LawLib 이 켜져 있을 때만), index.html 한 줄, tests/lawlibshot.js.
- 확인: 문법 검사, i18ncheck(새 문구 없음, 기존 실패 개수 그대로), 스크린샷 2장(오류 없음, 장면 호출 256~337). 현판 글자가 눌려 보여 가로 비율을 맞춤(다시 찍지는 않음).
- 조사만 한 것: 두산인문관(8동)은 2010 협약 기사(연강기념관 재건축, 약 3,530㎡)뿐이라 보류. 호암교수회관 공식 페이지는 다른 주소로 넘어가 이번에도 못 읽음.
- 다음 후보:
  1. 법학도서관 현판 글자 다시 찍어 확인, 실제 바깥 사진을 구하면 아트리움 위치(지금은 b.door 쪽 긴 변)와 커튼월 색 맞추기.
  2. 전용 에셋: LG경영관(59, SK경영관 옆), 두산인문관(8), 호암교수회관(125), 아시아연구소(101). 지금은 구역 모듈의 아틀라스 상자.
  3. 그리기 호출(정문 811, 공중 697, ?gfx=low): buildings.js 멀리용 병합(tools/proto/bldg-merge.js).
  4. 휴대폰 아래쪽 정류장 안내 카드가 오른쪽 행동 버튼을 반쯤 가림.

## 2026-11-30 00:00 KST, 9회차
- 한 일:
  - 그리기 호출 조사: 장면을 훑어 보이는 메시를 출처별로 셈(정문 719, 버들골 875, 기숙사 728, ?gfx=low). 사람 리그는 보이는 것이 19명 안팎이라 문제 아님. 긴 꼬리는 여전히 건물 b.mesh(재질 3~4개짜리 수백 개).
  - 그중 한 번에 줄일 수 있던 것: details.js 5) 길가 파란 **방향 안내판** 6개가 판마다 BoxGeometry 6재질이라 표지 하나에 19호출(정문 시야에 6개 모두, 114호출). 판 몸통은 기둥과 한 메시, 글자 면은 판 세 장을 한 캔버스(가로 띠)에 모아 한 메시로 → 표지 하나 2호출, 장면에서 약 100호출 줄어듦. 모양, 색, 글자 그대로(tests/dirsignshot.js 로 가까이 찍어 확인).
  - BUGS.md: 이미 고친 BUG-019 가 열린 표에 남아 있던 것과 BUG-018 중복 줄 정리.
  - 확인: 휴대폰 정류장 안내 카드가 행동 버튼을 가리던 후보(1~8회차)는 ui-polish.js 가 휴대폰에서 #hint 를 숨기고 큰 상황 버튼으로 바꿔서 이제 해당 없음. 후보에서 뺌.
  - 화면 점검(qasweep jaha, hum, budle, dorm, redsq): 오류 0, 사라진 건물이나 깨진 면 없음.
- 다음 후보:
  1. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js). 다른 작은 묶음도 같은 방식으로 셀 것(roads 30, landmarks 14, sports 14, real-details 13, zone-assets 13).
  2. 전용 에셋: 자하연식당, 국제대학원(140), 치의학대학원(86)은 구역 모듈 상자. LG경영관(59)은 zone-humsoc 반사 유리 상자.
  3. 영어판: npc-mind.js 인연 대사(TIE_ABOUT, 41줄)에 영어가 없음. deptgames.js 맞춤법 퀴즈 49줄은 한국어 맞춤법 게임이라 번역 대신 영어판에서 다른 문제로 바꾸는 쪽을 검토.

## 2026-11-30 01:00 KST, 10회차
- 한 일:
  - 영어판 검사기(tests/i18ncheck.js): npc-mind.js 인연 대사의 `{o는}` `{o가}` `{o랑}` `{club}` 이름 자리를 자리로 보게 함. 사전엔 `{s}` 틀로 이미 영어가 있었는데 검사기가 몰라 누락 38줄로 셌다. LLM 프롬프트 줄(화면에 안 나옴)은 `/*i18n-skip*/`. 소문 덧붙임 '아 그리고, {s}!' 영어 추가. 기준선 1509→1474.
  - index.html: 캠퍼스 경계 주황 점선을 땅 텍스처에서 빼고 미니맵(drawMini)에만 그림. 3D 에선 잔디 위 누런 얼룩 줄(호수공원 옆, 200동 서쪽)로 보였다. qasweep lakepark 로 사라진 것 확인.
  - 화면 점검(qasweep b138, b200, b303, lakepark): 오류 0, 건물 모두 보임.
- 커밋: a6f9961(영어판 검사), 458dcbb(경계 점선).
- 조사만 한 것(고치지 못함): **호수공원 서쪽 산비탈 숲이 가까이서 새까맣다**(카메라 [-294,93,555]→[-325,57,470], 왼쪽 아래 화소 평균 (10,21,8), 5%는 2). 멀리 있는 산은 밝음. 레이캐스트는 지형 메시(법선 위쪽 0.97)라 비탈 탓이 아님. forest.js 수관색에 바닥값(평균색 40%)을 넣어 봤지만 화소가 그대로라 되돌림 → 색이 아니라 빛(가짜 노멀 gwCanN, 그림자, 또는 gwCanK 영역 밖의 다른 곱)에서 어두워지는 것으로 보임. 땅 메시 receiveShadow 끄기 시험도 같은 값(셰이더 캐시 탓일 수 있음).
- 다음 후보:
  1. 위 숲 까맣게 보임: `?forest=0` 과 비교 한 장, `renderer.shadowMap.enabled=false` 한 장으로 원인 가르기(숲 스레드 영역이라 작은 수정만).
  2. 잔디 채도가 높다(b138 앞 잔디 화소 (116,167,53), 채도 68%): textures.js 땅 셰이더 green 영역에서 휘도 쪽으로 20% 섞기 검토. 계절 색과 같이 볼 것.
  3. 그리기 호출: 건물 b.mesh 멀리용 병합(tools/proto/bldg-merge.js).
  4. 영어판: real-details.js 21줄은 내부 보고용 이름(item 출처)이라 화면에 나오는지 확인 뒤 skip 처리, deptgames.js 맞춤법 퀴즈 49줄은 영어판용 다른 문제.
