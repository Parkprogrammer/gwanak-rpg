---
name: gwanak-render
description: 관악 RPG 렌더 품질(render.js): 하늘·안개·조명·그림자·후처리·나무 바람·날씨 시각 효과·그래픽 품질 단계 구조와 성능, 다음 후보
metadata:
  type: project
---

2026-11-29 렌더 품질 스레드. 사용자 요청 "그래픽 개선을 해야돼". 원칙은 [[gwanak-prototype-loop]].

## 구조 (render.js 한 파일, window.GFX)
- index.html 에는 `<script src="render.js">` 한 줄을 **three.min.js 바로 다음**에 넣음(맨 끝이 아님). 이유: 안개 셰이더 조각(ShaderChunk.fog_*)과 ShaderLib uniform 을 재질이 처음 컴파일되기 전에 바꿔야 한다. 나머지는 `__g` 가 생기면 install.
- index 본체는 그대로. renderer.render 를 감싸서 index 의 lighting() 다음(렌더 직전)에 하늘·안개·해·하늘광·노출·그림자 값을 덮어쓴다. G.scene+G.camera+렌더타깃 없음일 때만 개입(tour.js 사진 렌더, 테스트 래퍼와 공존).
- 안개: fog_vertex 가 vFogW(카메라 기준 월드 오프셋, viewMatrix 전치로 계산)를 넘기고 fog_fragment 가 높이 지수 안개 + 해 쪽 따뜻한 산란. uniform gwFogA/B, gwHaze, gwSunHaze 는 **일반 객체({x,y,z})** 라서 cloneUniforms 가 복제하지 않고 모든 재질이 공유(GFX.fogUniforms). 선형 Fog(near/far)는 비 올 때 짙게 하는 용도로 남김. 선언만 되고 값이 없는 커스텀 ShaderMaterial(landmarks 물 등)은 gwFogA.x=0 이라 기존 선형 안개 그대로.
- 하늘: skyDome 재질을 교체(uniform 객체 top/hor/sunDir/sunCol 유지 — tour.js 낮 사진이 씀). 해 고도별 색 표 KEYS(천정·지평선 해 반대/해 쪽·햇빛·하늘광·노출), 절차 구름 fbm(품질별 2~4 옥타브, 날마다 덮임 다름, 비 → 0.97 흐림), 별(3D 칸 해시, 반짝임), 실제 달(저정밀 천체력 moonAt, 위상은 셰이더가 해 방향으로 계산; 게임 시작 2026-03-02 은 보름 직전), 서울 밤 지평선 주황빛. 하늘은 tonemapping/colorspace 조각을 넣어 안개 색과 지평선이 일치(예전엔 하늘만 톤매핑 안 돼 산이 하얗게 떴음).
- 빛: 밤(해 -3.5° 아래)에는 DirectionalLight 를 달빛(푸른색, 0.32×)으로 돌려 달 그림자. 노출 낮 1.0 → 밤 1.65.
- 그림자: 플레이어 앞(카메라 시선 방향 0.35R)으로 중심, 반경 = max(품질 R, camDist×1.9), 빛 공간 텍셀 단위로 붙여 흔들림 방지, normalBias. 낮음은 1024·PCF·2프레임마다 갱신.
- 후처리(높음만, WebGL2+half float): MSAA 4 HalfFloat RT → 밝은 부분 1/4 → 블러 → 1/8 블러 → 합성(ACES 직접, 시간대 스플릿 토닝 GRADE 표, 채도·대비, 비네팅, 디더, 번개 섬광). toneMapped:false 재질도 합성에서 톤매핑됨(퀘스트 빔이 조금 덜 튐).
- 나무: details.js 처럼 instanceColor 있는 큰 InstancedMesh 둘을 찾아 재질에 onBeforeCompile(바람 흔들림 + 나무마다 기울기·수관 폭·키 다양화), customDepthMaterial 도 같은 변형이라 그림자도 흔들림. Kenney 교체로 재질이 바뀌면 0.5초 tick 이 다시 붙임. 보통·높음은 나무 receiveShadow.
- 풀(높음): campus.json 면(grass/park/garden/meadow, 숲은 반)에서 도로·건물·주차장·운동장 뺀 마스크 → 플레이어 주변 42m(휴대폰 26m) 6m 칸마다 결정적 배치, 9잎 다발 InstancedMesh(최대 7000), 바람, 계절 색.
- 날씨: "gwanak:weather"(rain/heavy)를 읽어 하늘 회색·구름 흐림·안개 짙게·채도 낮춤. 계절이 겨울(body.dataset.season 또는 ASSETS.season.cur)이면 index 빗줄기를 숨기고 눈송이 Points(품질별 700/1600/3000). 폭우엔 번개(흔들림 줄이기 __uiPrefs.calm 이면 끔).
- 하늘 환경맵: 하늘 돔만 넣은 작은 장면을 PMREMGenerator.fromScene 으로 구워 scene.environment 에 둠(해 고도 2°·비·품질이 바뀔 때만, 최소 4초 간격). **공개 API window.Render.envMap**(+ 이벤트 "gwanak:env" {envMap}, Render.sky(), Render.tier). MeshStandard/Physical 재질만 반사(본체는 Lambert). 건물·물·차 스레드는 PBR 재질에서 그대로 쓰면 됨.
- 입자 크기 제한: 씬 최상위 Points(NormalBlending, sizeAttenuation, frustumCulled=false: tour.js 계절 꽃잎·눈, 이 모듈 눈)에 onBeforeCompile 로 카메라 3~14m 안은 줄이고 화면 크기 최대 7px — 하늘에 큰 분홍 동그라미가 뜨던 문제.
- 한낮 색: 안개 밀도 0.00036, 노출 0.95, 높음 채도 1.15·대비 1.08('한낮 뿌옇다' 지적 반영).
- 가로등 빛 웅덩이: ASSETS.lampGlow 인스턴스 위치에서 지면에 가산 원판(13m), 밤에만.

## 품질 단계 (localStorage gwanak.gfx.v1 {mode}, ui.js 설정 '화면 > 그래픽 품질')
- low: pixelRatio ≤1, 그림자 1024 PCF 반경 80, 2프레임마다, 후처리·풀 없음, 구름 2옥타브
- mid: ≤1.5, 2048 PCFSoft 반경 115, 구름 3
- high: ≤2, 2048 PCFSoft 반경 150, 블룸·색보정, 풀, 구름 4
- auto(기본): 데스크톱 mid·휴대폰 low 에서 시작, 4초 창 FPS <26 이면 내리고 >52 면 올림(휴대폰 최대 mid), 32초 뒤엔 17 미만이 12초 이어질 때만 내림. 예전 휴대폰은 pixelRatio 2 였으므로 low 시작이 기존보다 가볍다.
- ?gfx=low|mid|high 강제(저장 안 함), ?gfx=0 모듈 전체 끔(전후 비교). 이벤트 "gwanak:gfx" {tier,mode}.

## 성능 (swiftshader 960×600, CPU 렌더라 참고용)
- 후처리 GPU 시간 측정치 postMs ≈ 13ms(swiftshader). 실제 GPU에선 1ms 안팎 예상. 풀 300~1150 다발, 가로등 웅덩이 92.

## 테스트
- `cd 저장소 && NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/gfxshots.js /tmp/gfx` — GFXS=0,high VIEWS=south,lawn,gate TIMES=morning,noon,dusk,night EXTRA=1(근접·비·눈). 파일 <gfx>_<view>_<time>.png. 한 페이지 로드 ~100초, 장면당 ~3.5초+렌더.
- 화면의 큰 분홍/흰 점은 tour.js 계절 입자(이 모듈 아님).

## 2차 (2026-11-29, 코디네이터 요청: 실사 품질·성능 예산)
- 환경맵: 하늘 장면을 WebGLCubeRenderTarget(낮음 64·보통/높음 128, half float)에 CubeCamera 로 굽고 PMREM 은 fromCubemap 으로. **window.Render.envCube**(Lambert·Phong 용 — Lambert 는 큐브만 받음, PMREM CubeUV 를 주면 반사가 0) / **window.Render.envMap**(PMREM, Standard·Physical 용, scene.environment). 둘 다 해 고도 2°·비·품질 변화 때만, 최소 4초 간격.
- 환경 장면에는 하늘 돔 + 지평선 아래 땅색 원판(낮 밝기 따라). 없으면 수직 벽의 반사(대부분 아래를 향함)가 하늘색이 되어 벽돌 벽이 파랗게 뜬다(1회 확인).
- 반사 연결(refTick, 2초쯤마다 씬 훑기): buildings.js 의 고정 하늘 그림(CanvasTexture equirect) envMap → envCube 로 바꿔 유리가 실제 시간대 하늘(노을·밤)을 비춤. landmarks.js 물 셰이더(uDeep·uSky uniform 표식)는 onBeforeCompile 로 반사 방향의 하늘 그라데이션(top/hor/해 쪽 산란) 사용. 차(ASSETS.traffic[i].o)는 공유 재질 MAT 의 복제본에만 envCube 반사 0.2(벤치·가로등은 그대로), GLB(Standard) 차는 scene.environment.
- 젖은 길: roads.js 의 아스팔트·보도블록 Lambert 재질(map 이미지 경로로 식별)에 envCube + reflectivity=0.38/0.2×wet, 색 32% 어둡게. wet 은 비 오면 빨리 오르고 그친 뒤 천천히(약 1~2분) 마름.
- 구름 그림자(보통 0.5·높음 0.55): lights_fragment_begin 의 방향광에 gwCloudShadow(월드 위치) 곱. 위치 = 카메라+vFogW(안개 varying 재사용), 해 방향으로 고도 1200m 구름면에 투영, 하늘 구름과 같은 값 잡음 3옥타브·같은 덮임/흐름 → 구름이 땅 위로 천천히 흘러감. 낮음은 uniform 0 으로 바로 return.
- 접지 AO(보통·높음): 건물 외곽선 바깥 3.2m 띠(정점 알파 0.5→0) 메시 하나, 안개 대신 160~420m 에서 알파 사라짐, 부서진 건물 수가 바뀌면 다시 만듦. SSAO 는 깊이 패스가 그리기 호출을 두 배로 만들어 예산상 보류.
- 먼 나무 임포스터: 원래 나무 InstancedMesh 둘(Kenney 굽힌 것)은 숨기고, 반경(낮음 160·보통 240·높음 340m, 복사본 용량 넘으면 자동 축소) 안은 원래 모양 복사본(그림자·바람), 밖은 시작 때 두 모양을 아틀라스 한 장(128×256 칸 2개)에 구운 십자 판(정점 8개) — 두 종류 먼 나무를 InstancedMesh 하나로(그리기 호출 1). 경계는 uniform gwNear 하나로 두 쪽이 같게. 원본의 instanceMatrix/instanceColor version 이 바뀌면(roads 가 숨김, details 계절 색) 다시 복사. 정점 수가 수백만 → 수십만 수준으로 줄어 휴대폰에 특히 이득.
- 색보정: 노을은 그림자 푸른 보라·밝은 곳 주황, 밤은 푸른 그림자·따뜻한 창 불빛 쪽으로.
- 그리기 호출: 나무 원본 2 → 가까운 복사본 2 + 먼 판 1(+1, 대신 정점 수 크게 감소), 접지 AO +1(보통·높음만). 낮음은 +1 뿐.
- stats(): env, refl(반사 연결 재질 수), wet, ao, nearTrees, impostor.

## 다음 후보
- 중간 품질 가짜 AO: 지금은 index 의 지면 텍스처 접지 그림자 + buildings.js 정점 AO 뿐. 건물 바닥 어두운 데칼 링 추가 후보.
- SSAO(깊이 텍스처 재사용 방식이면 높음만), 물에 실제 주변 건물 반사(평면 반사는 비쌈 → 보류).
- 비 올 때 젖은 바닥 반사·물웅덩이, 비 튀김, 겨울 입김.
- 나무 종류 늘리기(Kenney tree_detailed/default 를 세 번째 InstancedMesh 로 — details.js 계절 findTrees 가 큰 둘만 보므로 같이 고쳐야 함).
- 해 질 녘 건물 실루엣 림라이트, 시간대 LUT 텍스처.

## 숲 (forest.js, 2026-11-29 숲 스레드)
- 사용자: "메모리 덜 잡아먹는 방법으로 숲을 표현할수 있을까?" → 수정 지시 "산은 텍스쳐로 나무가 많은거처럼 하게 하고, 길에 있는 나무만 object로 넣어". index.html 에서 sports-pad.js 다음, 본문 앞에 `<script src="forest.js">`. ?forest=0 끄기(전후 비교).
- 마스크: campus.json 으로 CPU 4m 칸 세 장(Uint8): dens(숲 밀도: wood/forest 1, scrub 0.6, 해발 125m 위 비탈, 캠퍼스, 잔디, 운동장, 주차장, sports-pad, 건물 5m, 길 폭+여유를 뺌), edge(숲 가장자리 거리), road(차도, 인도, 계단까지 거리; 산속 path, track 은 빼서 산 안쪽에 나무 줄이 안 생기게). GPU 에는 8m 칸 RGBA8 텍스처 하나만(266×367, 약 390KB; R 지붕 색 무게, G 들어 올림 무게 = 밀도×가장자리 12~40m×(1−바위), B 곡률, A 바위).
- 산, 숲 = 지형 셰이더(주력): index 의 큰 PlaneGeometry 지형 재질에 onBeforeCompile 을 감싸 붙임(다른 모듈이 바꾸면 1초 tick 이 다시 감쌈). 정점은 숲 안쪽만 lift(낮음 6.5, 보통 7.5, 높음 8.5m, 겨울 0.7배), 카메라 22m 안은 0 → 95m 에서 다(플레이어가 지붕 밑에 묻히지 않게). 조각: 4.6m 보로노이 세포로 수관 돔(가짜 노멀), 틈 그늘, 세포마다 침엽/활엽/강조색, 원거리(500~1500m)는 평균색으로. 낮음(GW_FQ 0)은 값 잡음만. 계절 색 표 SEA_CAN(봄 연두+꽃, 여름 짙은 녹색, 가을 단풍, 겨울 회갈색+위 향한 면 눈). 지형 텍스처가 초록인 곳에서만 덮음(길, 바위 색 보존).
- 참고 사진(공대 뒤 관악산 비 오는 날, 윗공대 항공) 반영: 마스크 텍스처를 RGBA8 한 장으로(B 지형 곡률 28m 라플라시안 → 골짜기 어둡게, 능선 밝게, A 화강암 노출 = OSM bare_rock/rock 면 + 해발 250~380m 이상 가파른 곳 + 400m 위). 바위는 비탈 방향으로 길쭉한 이방성 잡음 패치, 회백색+결 줄무늬, 바위 자리는 들어 올림 줄임. 수관 색은 수십 m 큰 얼룩(연두↔짙은 녹색) + 세포 흔들림, 250~700m 밖은 세포 그늘을 평균(반짝임 방지), 900~2600m 는 평균색.
- 중턱 구름 띠: 세계 높이 190~430m 띠에서 흐르는 값 잡음, 카메라 180~700m 밖부터, 안개 색보다 조금 밝게 fog_fragment 뒤에 섞음. 세기 맑음 0.35, 비 0.85, 폭우 1("gwanak:weather", 천천히 따라감). 지형과 원경 능선 띠가 같은 함수(CLOUD_FN). 셰이더 이름은 render.js 와 겹치지 않게 gwFVN/gwFH2/gwFCam(render.js 안개 조각이 main 안에 vec3 gwFC 지역 변수, gwVN 함수를 이미 씀 → 같은 이름이면 컴파일 실패/엉뚱한 값).
- 원경 능선 띠: 360방향, 높은 능선(올려본각 0.06~0.14 이상)은 해시로 뾰족한 암봉, 안부 톱니, 꼭대기 줄 회백색 바위색.
- 3D 나무는 길가만(측정 환경 기준 8000 → 920그루, 숲 버퍼 2141KB → 약 280KB): Forest.thin 이 index 숲 나무(최대 8000)에서 공원, 잔디 드문 나무(밀도<0.5)는 두고 숲 나무는 길 12m 안 것만 길에서 가까운 순. 단 details.js 계절 색이 'instanceColor 있는 개수 상위 둘'을 고르므로 종마다 MINS(데스크톱 960, 휴대폰 460, roads.js 가로수 900/350 보다 크게)는 남긴다. index 난수 소비는 솎기 뒤 원래만큼 돌려 다른 배치가 바뀌지 않게 함. 안 보이는 줄기 InstancedMesh 는 버림.
- 길가 고리(보통, 높음): render.js impTick 이 원래 나무를 '가까운 복사본'에 넣은 뒤 남은 칸에 Forest.fillNear 가 격자(4.0~4.6m)+해시 위치의 나무를 채움. 플레이어 둘레 90/130m 안, 길에서 9~10m 띠, Roads.blocked(1.3m), buildingAt(2.5m), 마스크(체육시설, 잔디, 광장) 피함. CPU 목록, 추가 버퍼, 그리기 호출 없음. 복사본 용량 Forest.nearCap(데스크톱 900, 휴대폰 420, 예전 2600/900). 낮음은 고리 없이 셰이더만.
- 원경: 지도 밖 관악산, 삼성산, 호암산, 우면산, 청계산, 북한산 등 능선(위경도, 해발 손으로 정함)을 캠퍼스 가운데 눈높이에서 본 올려본각으로 200방향 띠 메시 1개(반지름 2700m, 카메라 반쯤 따라감, 안개 그대로 받음, 그리기 호출 +1).
- render.js 고리 3곳: nearCap, Forest.dirty(계절, 품질 바뀌면 다시 채움), Forest.fillNear. index.html: 솎기 한 줄 + 난수 맞추기 한 줄.
- 측정, 스크린샷: `GFXS=high FORESTS=0,1 NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/forestshots.js 출력` (VIEWS=mountain,edge,bldg,gongdae, MEASURE 줄에 calls, tris, geometries, textures, 숲 버퍼 KB). 점검 tests/foresttest.js.
- 주의: 헤드리스 테스트(화면 800×600)는 MOBILE 판정(min(screen)<760)이라 휴대폰 값(MINS 460, nearCap 420)으로 잰다.
