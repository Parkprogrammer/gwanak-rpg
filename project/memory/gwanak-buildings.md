---
name: gwanak-buildings
description: 관악 RPG 건물 그래픽(buildings.js) — 자료원별 합법성·비용·키, 적용한 개선, 랜드마크 근거 표(확인/추정/미확인), 다음 후보
metadata:
  type: project
  modified: 2026-11-29
---
건물 그래픽 스레드 메모. 게임 [[gwanak-prototype-loop]], 텍스처 [[gwanak-higgsfield]], 데이터 [[gwanak-real-data-sources]].

## 1. 자료원 조사 (2026-11-29)
| 자료원 | 게임에 쓸 수 있나 | 비용·키 | 근거 |
| --- | --- | --- | --- |
| 네이버·카카오·구글 거리뷰/항공/3D 화면을 보고 본뜨기, 잘라 텍스처, 타일 저장 | **불가** (각 사 약관. 사용자 허락으로 풀리지 않음) | - | 아래 각 약관 |
| Google Photorealistic 3D Tiles (Map Tiles API) | 공식 API로 **실시간 스트리밍 표시만** 가능. 추출·저장·캐시(Cache-Control 따름)·본뜬 모델 금지, 오프라인 금지, Google Maps 로고+데이터 출처 한 줄 표시, 우리 3D와 섞으면 어느 것이 구글 것인지 구분 표시 | Enterprise SKU. 월 1,000 과금 이벤트 무료, 이후 1,000건당 $6(0~10만) → $5.1 → $4.2 → $3.3 → $2.4. 과금 = 루트 타일셋 요청(세션 토큰 1개로 3시간 렌더 요청). 하루 루트 1만 건 한도. API 키+결제 계정 필요 | developers.google.com/maps/documentation/tile/policies , /usage_limits , /maps/billing-and-pricing/pricing |
| → 렌더러 | 3d-tiles-renderer(NASA-AMMOS, Apache-2.0) + GoogleCloudAuthPlugin. npm/ES 모듈이라 빌드 없는 이 게임엔 esbuild로 IIFE 번들(unminified) 필요 | - | github.com/NASA-AMMOS/3DTilesRendererJS |
| 네이버 지도 API v3 파노라마(naver.maps.Panorama) | 공식 API로 **웹 페이지 안에 거리뷰 창을 띄우는 것** 가능(streetview.js). 이미지를 저장·텍스처·모델링에 쓰면 안 됨. 3D 건물/항공 3D API는 없음(파노라마의 항공뷰만) | NCP Maps: Web Dynamic Map 월 600만 건 무료(대표 계정 1개만), Client ID(ncpKeyId)+Web 서비스 URL 등록 | navermaps.github.io/maps.js.en/docs/tutorial-Panorama.html , guide.ncloud-docs.com/docs/en/maps-app , ncloud.com/product/applicationService/maps |
| VWorld(국토부 공간정보 오픈플랫폼) | 배경지도·항공(WMTS) 표시: 공공누리 1유형(출처 표시), 무료. 3D 건물 모델 데이터: 웹 3D 지도 API로 표시는 되나 내려받아 게임 에셋화는 근거 못 찾음(포럼에서 운영자는 '표출만' 문제없다고 함, 공간정보산업진흥법상 복제·국외반출 논란) | 회원가입+인증키(자동 승인, 도메인 등록). 이 환경 셸에서 vworld.kr 차단 | data.go.kr/data/15059358 , community.openstreetmap.org/t/vworld-kr-usage-in-osm/133041 |
| 건축물대장 표제부(건축HUB, data.go.kr 15134735) | 층수·높이 '사실' 데이터라 게임 높이 보정에 사용 가능 | 무료, 인증키(활용신청 자동 승인), 개발 1만 건. apis.data.go.kr는 셸에서 접속됨(www.data.go.kr는 차단) → tools/fetch_bldreg.py | data.go.kr/en/data/15134735/openapi.do |
| OSM building:levels/height/roof:shape | 사용 중(ODbL). 2026-11-29 재조회: 건물 406개 중 levels 52, height 12, roof:shape 1 → campus.json에 이미 반영된 것 외 새 정보 없음 | 무료 | api.openstreetmap.org |
| 서울대 캠퍼스맵(map.snu.ac.kr) | 층수는 '시설이 있는 층'만 나와 하한값일 뿐(재조회 결과). 동 번호·이름에만 사용 | - | tools/mapsearch.js |
| 위키미디어 공용 | CC0/PD/CC BY/CC BY-SA 사진은 출처 표시하고 텍스처·참고에 사용 가능(BY-SA는 파생 텍스처도 BY-SA). API·썸네일이 429 잦음(몇 초 간격) | 무료 | commons.wikimedia.org |
| Mapillary | CC BY-SA 4.0. 출처(제목·링크·사용자·라이선스) 표시, 파생물 BY-SA. graph.mapillary.com은 토큰 필요 | 무료(토큰) | help.mapillary.com/hc/en-us/articles/115001770409 |
| 서울대 사진 아카이브 photosnu.snu.ac.kr | **참고만**. 비영리 사용 지원이지만 '사진의 2차 제공 금지' → 텍스처로 잘라 쓰거나 힉스필드 업로드 금지 | - | photosnu.snu.ac.kr/campus/view/25 (2005 항공사진, 223개 동) |
| 핀터레스트 | **참고만**(핀마다 저작권자 다름). robots로 자동 열람 불가 | - | - |

## 2. 적용한 것 (buildings.js, ?bld=0 으로 끔)
- 외벽 UV를 벽마다 둘레 거리 기준으로 다시 계산: 대각선 벽도 창 폭 일정, 벽마다 창 칸 수를 정수로(모서리에서 창 안 잘림), 세로는 실제 층 높이((h-1.1)/층수)로 늘려 텍스처 층 수 = 건물 층수, 층은 높은 쪽 지면부터 셈(경사지 낮은 쪽은 지하층 노출). 벽·건물마다 반복 시작점을 칸 단위로 흩어 밤 창문 무늬 반복이 덜 보임.
- 형태: 파라펫(바깥+안쪽 면)과 0.95m 아래 옥상, 1층 화강석 띠, 출입구(유리문·캐노피·기둥·디딤판, 길 노드에서 가장 가까운 6m 이상 벽), 옥상 설비(계단실·실외기 무리·물탱크+받침), 공대 301·302 안테나.
- 재질: 벽 얼룩·빗물 자국 셰이더(텍스처 1장), 정점색 AO(지면 근처 어둡게)·벽면별 밝기 차, 창 유리만 하늘 반사(등장방형 캔버스 envMap + 창 위치 specularMap, 밤엔 줄임), 밤 창문 밝기 용도별(도서관·기숙사·연구동↑, 행정↓, 정점 속성 blit).
- LOD: 건물마다 가까이용(파라펫·화강석 띠·회랑, 그룹 4~6)/멀리용(벽+지붕 2그룹, 예전과 같은 호출 수) 지오메트리를 카메라 300m(휴대폰 170m)에서 교체. 출입구·옥상 설비·기둥·루버는 종류별 InstancedMesh 1개(호출 약 10), 가까운 건물 것만 행렬 채움, 그림자는 큰 소품만. 휴대폰은 실외기 수도 줄임. 성능 측정: tests/bldperf.js(390x844 ?gfx=low / 1100x700, bld on/off).
- 실사 외벽 로더: tex/facades/facades.json(형식은 buildings.js 맨 위 주석) 있으면 동별 텍스처를 층 높이·창 칸에 맞춰 입힘, 밤 불빛·반사 마스크는 win 비율이나 이미지의 어둡고 푸른 부분에서 자동. floors 는 status 확인됨일 때만 높이 반영. 지금은 빈 {}.
- 랜드마크 외관(사진 기반 절차 텍스처 FACADE + 형태): 아래 표.
- streetview.js: config.js에 window.NAVER_MAP_CLIENT_ID 가 있으면 '🛣 실제 거리뷰' 버튼 → 네이버 파노라마 창(플레이어 위치·카메라 방향). 없으면 숨김.
- tools/fetch_bldreg.py: 건축물대장 키가 생기면 관악캠퍼스(신림동 산56-1) 동별 층수·높이를 받아 FLOORS 표에 옮김.
- tests/bldshots.js: 같은 카메라로 on/off 비교 샷(BLD_MODE=on|off|both, BLD_SHOTS=admin,gwanjeong,...).

## 2-1. 2차 (2026-11-29)
- 옥상: 동 해시로 green(채도 낮춤) 26% · grey 28% · gravel 16% · tile 18% · dark 12%(유리·어두운 건물은 dark/grey/gravel, 기숙사는 tile/grey/green), 관정관 garden(랜드마크 '관정관 옥상정원'), 규장각은 기와. 겨울엔 emissive 로 눈.
- 유리: style glass 와 recess glass 는 MeshStandard(roughness/metalness 맵 = 창 위치), 환경맵 = window.Render.envMap(gwanak:env 로 바뀌면 tick 이 따라감), 없으면 하늘 그림.
- 창 안쪽 방 흉내: patchWall 셰이더, blit 부호로 가까이(+)/멀리(-) 지오메트리 구분 → 가까운 건물만. 창 사각형은 textures.js WIN 또는 facades.json windows 에서.
- facades.json(외벽 텍스처 스레드 형식) 지원: file/normal 경로 그대로, windows 목록 → 한 칸 win·baysPerTile 자동, roof "hip" → 기와 모임지붕(처마 1m, 2.2m마다 1.2m 오르는 고리), floors 는 status 확인일 때.
- 관정관: 포스코 뉴스룸(newsroom.posco.com '스틸로 만들어낸 반짝이는 도서관': 길이 165m·폭 30m·지상 8층·기존 도서관 우측면과 상부를 ㄱ자로 덮음, 연면적 약 27,246㎡)에 따라 위층 상자만 폭 30m(중앙도서관 쪽)로. 길이는 OSM 127m 유지(165m는 ㄱ자 전체로 보임, 미확인). 충돌용 b.p 는 그대로.

## 2-2. 공대 301, 302동 (eng-towers.js, 2026-11-29)
- 동 번호 판정: 사용자 항공 사진은 산(관악산)이 오른쪽과 뒤, 시내가 왼쪽 멀리 → 지형 격자(동쪽, 남쪽으로 오름)상 서북서에서 동쪽을 본 것. 그러면 왼쪽 = 북쪽.
  가운데 높은 검푸른 유리 탑 = 301동 남쪽 덩어리(외곽선 z 1361~1408, 41×47m), 탑 왼쪽 뒤 낮은 회색 동(초록 긴 지붕) = 301동 북쪽 날개, 오른쪽 두 덩어리 = 302동(북쪽 밝은 패널 띠 본체 41×62m + 남쪽 짙은 유리 머리 40×28m, 가운데 들어간 연결부). 외곽선 모양, 탑 북쪽 면이 보이는 것, 게임 전설(lexicon/legends p06: 302동 엑박)과 모두 맞음.
- 공개 사진 확인 실패: 위키미디어 공용 API 429, 나무위키 열람 실패, 검색(서울공대 소개, 기사)에서 외관 설명 못 찾음 → 상태 '추정'. 다음에 공용 'Seoul National University' 범주에서 301/302 사진 찾으면 확인으로.
- 높이: 301 탑 15층(자료). 302동은 OSM 20층이지만 사진에서 301 탑보다 확실히 낮아 탑 지면 기준 13층(본체), 14층(머리)으로 맞춤(추정). b.fl, b.h 는 자료 그대로, b.top, b.H, 이름표만 모델 꼭대기로. 301 북쪽 날개는 경사(지면 35m 차)가 커서 두 단(각 5층).
- 빨간 X: 302 본체 서쪽 면, 북쪽 끝에서 26%, 맨 위층 바로 아래 3개 층(사진 위치). 기존 엑박은 전설 출몰(ap_xbox, 반경 45m)과 코드 이스터에그(egg_xbox)뿐이라 클릭 동작은 없음, 그대로 동작. EngTowers.xbox 에 위치 공개.
- 구조: b.mesh 를 재사용(클릭, 카드, 부수기 유지), 재질 2개 공유(외벽 아틀라스 MeshStandard: 유리 커튼월/패널 띠 8줄 × 8칸 절차 캔버스, 칸마다 줄 무작위 + 좌우 뒤집기로 밤 불빛 반복 숨김, Render.envMap 반사 / 단색 Lambert 아틀라스: 정점색으로 옥상, 초록 골강판, 격자 차양, X, 캐노피, 안테나). 그리기 호출 4(두 동 × 그룹 2), 380m(휴대폰 220m) 밖은 원경 LOD(벽 + 평지붕 + 납작한 X), 1700m 밖 숨김, 그림자는 가까울 때만. 삼각형 가까이 약 3200, 멀리 약 2000.
- buildings.js 는 ENG_OWN(301, 302)을 건너뜀(?eng=0 이면 평소대로). night-gimmicks.js 301동 소등 창문은 EngTowers.topAt 으로 낮은 날개 위에 뜨지 않게.
- 테스트: tests/engtowerstest.js(항공 한 장, ENG_NIGHT=1 이면 밤 한 장). Higgsfield 크레딧 0, 이미지 텍스처 0장(모두 절차).

## 3. 랜드마크 건물 근거 표 (점점 업데이트할 것)
상태: 확인 = 재사용 가능한 사진으로 확인, 추정 = 근거 약함, 미확인 = 손대지 않음.
| 동 | 이름 | 바꾼 것 | 상태 | 근거 |
| --- | --- | --- | --- | --- |
| 60 | 행정관 | 흰 콘크리트 격자 차양(층 슬래브+1.5m 세로 핀) 외벽, 1층 들인 유리벽+검은 화강석 사각 기둥 | 확인 | 공용 'The 61st Seoul National University student council "Neil" ... (1).jpg' (고려, CC BY 4.0) |
| 62 | 중앙도서관 본관 | 1층 깊은 열주 회랑(밝은 사각 기둥·천장) | 확인(1층만), 위층 외벽 미확인 | 공용 'SNU library night.jpg' (JeongAhn, PD) |
| 62-1 | 관정관 | 8층으로 보정, 샴페인색 패널+엇갈린 세로 창 외벽, 아래 2층 들인 유리층(3m)+어두운 석재 기둥, 옥상 설비 없음. OSM 외곽선이 약 127×13m 띠라 실제 상자보다 얇음(외곽선 보정은 다음 후보) | 확인(층수는 내부 사진 '관정도서관 8층 내부.JPG' 존재로 8층 이상) | 공용 'SNU library with Snow.jpg', '가을의 관정도서관.jpeg', '관정도서관 후문.jpeg' (Tchaikovsky3719, CC BY-SA 4.0) |
| 54 | 음악대학 | 진갈색 벽돌+작은 세로 창, 맨 위층 적갈색 세로 루버(가장 긴 벽 한 면) | 외벽 확인, 루버 위치 추정 | 공용 'College of Music, Seoul National University.jpeg' (Maru4u, CC BY-SA 4.0) |
| 70 | 박물관 | 베이지 석재 패널, 창 없음, 갈색 두겁 | 확인 | 공용 'Seoul National University Museum. Main entrance.jpg' (Ismoon, CC BY-SA 4.0) |
| 901 | 관악사 | 황갈색 벽돌+흰 창틀 작은 창 | 외벽 확인, 층수 미확인(사진상 8~9층으로 보이나 campus.json 6층 유지) | 공용 '관악사 전경.jpg' (Snudormcomp, CC BY-SA 3.0) |
| 301, 302 | 제1, 제2공학관 | eng-towers.js 로 따로 지음(아래 2-2) | 추정(사진 1장 + 지형 방위) | 사용자 항공 사진(참고만), campus.json 지형, OSM 외곽선 |
| 63, 58 등 | 학생회관·SK경영관 등 | 손대지 않음 | 미확인 | 재사용 가능한 공용 사진 못 찾음 |
공용에서 찾은 다른 사진(아직 안 씀): 'SNU 75.jpg'(대학신문 건물, PD), 'Newgwanaskacomplete.JPG'(관악사, PD), 'SNUGwanaksa070101.jpg'(옛 관악사, PD), 'SNU Ssanghak.JPG'(조형물, landmarks 담당).

## 4. 사용자에게 필요한 것
- 네이버 거리뷰 창: NCP 콘솔 → AI·NAVER API(또는 Services > Application Services > Maps) → Application 등록 → Maps의 Web Dynamic Map 선택 → Web 서비스 URL에 https://yj-yu.github.io (로컬은 http://localhost) → Client ID를 config.js에 `window.NAVER_MAP_CLIENT_ID="..."`. 대표 계정에서만 무료, 콘솔에서 사용량 한도 설정 권장.
- 건축물대장 층수: data.go.kr 활용신청(15134735) → 인증키 → `DATA_GO_KR_KEY=... python3 tools/fetch_bldreg.py`.
- Google 3D Tiles(선택): Google Cloud 결제 계정 + Map Tiles API 키(HTTP referrer 제한). 아직 구현 안 함.
- VWorld(선택): vworld.kr 가입 → 인증키(서비스 URL 등록). 셸 허용 호스트에 vworld.kr, api.vworld.kr 추가 필요.

## 5. 다음 후보
- 사진 더 찾기(공용에 학생회관 63, 302동, 문화관 73, 경영대 58, 사범대 10~13, MoA 151 사진이 거의 없음) → 사용자가 직접 찍은 사진(본인 저작물)을 받으면 가장 확실.
- 건축물대장 키로 전체 층수 보정, 그 뒤 경사 건물 바닥 처리.
- 행정관 앞 넓은 계단·중앙도서관 회랑 천장 조명(밤), 관정관 상자 아래 내닫이(캔틸레버) 형태를 외곽선 분할로.
- Google 3D Tiles 옵션: ?g3d=1 + 키 있을 때만 3d-tiles-renderer 번들 로드, 원점 위경도에 ENU 변환, 화면 아래 'Google' 로고·출처 줄, 게임 건물은 숨기거나 반투명.

## 6. 추가한 신축 건물 (신축·누락 건물 스레드, 2026-11-29)
OSM에 아직 없는 건물은 `tools/extra_buildings.json`(출처·추정 범위 포함)에 적고 `tools/add_extra_buildings.py`로 campus.json b 배열에 덧붙인다. `tools/build_campus.py`도 끝에서 같은 merge를 부르므로 campus.json을 다시 만들어도 사라지지 않는다(같은 동번호가 OSM 매칭으로 생기면 OSM 쪽이 이김).
| 동 | 이름 | 준공 | 출처 | 상태 |
|---|---|---|---|---|
| 303 | 해동첨단공학관 (Haedong Advanced Engineering Center) | 2022-03-21 착공, 2024-04-25 준공식, 2024-12-03 개관식 | 위치: map.snu.ac.kr 검색 '303동'(37.450376N 126.951799E, 1층 엘리베이터 점). 규모: 뉴데일리 2024-04-29(7층, 높이 30m, 연면적 1만㎡, 중정 7층 글루램 목구조), 아시아경제 2024-04-25, 2024-04-29(지상 7층, 중정 목구조, 한미글로벌 PM), Canada Wood(설계 IDS 건축사사무소, IARC 공동, 9,997.2㎡, 대지 12,881㎡, 국산 낙엽송 글루램, 중앙 아트리움과 스킵 플로어, 창과 마감과 단열을 붙인 모듈 외벽 유닛), 서울공대 해동첨단공학센터 소개(일정). 형태: 사용자 밤 항공 사진 /tmp/303-ref.png(참고만, 텍스처로 쓰지 않음) | 2026-11-29 다시 지음(b303.js, 절차 모델). 외곽은 `tools/extra_buildings.json` 의 두 날개 + 아트리움 합친 윤곽(hs=`news+photo+추정`): 동쪽 날개 x66~80 z1270~1312(높은 직사각형, 사진 왼쪽), 아트리움 x53~66 z1272~1306, 서쪽 날개 x30~53(앞면이 꺾이고 북서 모서리가 둥근 사다리꼴, 사진 오른쪽). 광장은 북쪽(312동 사이 OSM park 면) x42~84 z1253~1271, 높이 Y0 = 지면(62,1268)+0.15, 지면이 더 높은 곳은 지면을 따라 오름, 가장자리 옹벽과 조명 난간. 도로 쪽 계단 x84~88 z1257~1266(발치가 차도면 짧게). 보행 브리지는 (84,1254.5)→(112,1246.5) 후보로, 도로 위 4.7m 상판과 기둥, 착지가 도로 밖일 때만(B303.bridgeWhy 에 이유). 배치 판단: 사진에서 도로(x86~95)가 왼쪽으로 휘어 올라가고 왼쪽 끝이 301동, 오른쪽 아래 유리 구름다리가 312동 쪽이라 카메라는 북동쪽 위, 정면은 북쪽 광장. 위치, 크기는 여전히 추정(공개 도면 없음) |
- 조사 방법: 새 OSM(2026-11-29 API) 건물과 campus.json을 비교 → 캠퍼스 안에 빠진 OSM 건물 없음. 캠퍼스맵에서 1~159·200~231·303~334·500~504·900~960 중 campus.json에 없는 번호 136개 검색 → 완공 건물 중 빠진 것은 303뿐(나머지는 수위실·창고 등 이미 이름 없는 윤곽이 있거나 별칭).
- 넣지 않음(미준공): 73동 문화관 = 2025-07-03 해체·새문화관(뉴하우스, 900석 콘서트홀·300석 블랙박스) 착공, OSM은 construction 면(문화예술원 뉴스레터). 31~32동 증개축+간호대학 이전 = 2025-10 기공, 2030-09 준공 예정(대학저널). 로보틱스 연구동 = 303동 뒤 주차장, 2027 착공 예정(한국경제).
- 확인용 스크린샷: `node tests/run.js tests/newbldgshot.js 출력폴더` → b303.png(남서쪽 주차장에서), b303b.png(북동쪽 길에서).

## 7. 규장각 103동 전용 모델 kyujanggak.js (2026-11-29)
- buildings.js 루프에서 103동을 건너뛰고(`?kyu=0`이면 예전 기와 모임지붕으로 돌아감) kyujanggak.js가 campus.json 외곽선으로 따로 짓는다. b.mesh는 안 보이는 재질로 바꿔 클릭, 카드, 내부 진입, 부수기 판정용으로만 남김. b.p(충돌, 길찾기)는 그대로. 이름표는 용마루 위로 올림.
- 형태: 외곽선 압출 전돌 기단(땅 아래 0.7m까지), 판석 테라스, 입구 쪽 변은 기와 얹은 담, 나머지는 흰 금속 난간, 기단 작은 창 띠, 앞 단과 천창, 설비 상자, 경사 화단. 가운데(입구 반대로 조금 물림) 위층 40x24m: 원기둥 18개(InstancedMesh), 들인 벽과 격자 유리, 짙은 난간 패널 띠, 띠창, 팔작지붕(처마 5m, 양끝 1.35m 들림, 평면 모서리 1m 나옴, 오목 처짐, 합각면, 용마루, 추녀마루, 박공 테두리), 굴뚝형 돌탑과 기와 갓. 입구 벽(길 노드에 가장 가까운 8m 이상 변): 평지붕 캐노피, 유리문, 현판 奎章閣, 표지석 閣章奎(캔버스 글자), 향나무, 둘레 소나무 12그루(길, 다른 건물 피함).
- 그리기 호출: 가까이 5(기와, 벽, 유리, 글자, 기둥), 멀리 3, 1500m 밖 숨김. 텍스처는 모두 캔버스 절차 생성(내려받는 파일 없음). Higgsfield 안 씀.
- 근거: 사용자 사진 5장(참고만), 한국민족문화대백과 '규장각'(encykorea.aks.ac.kr/Article/E0007273: 1990년 독립 건물 완공). 층수, 연면적, 설계자는 공개 자료에서 못 찾음.
- 확인: `node tests/run.js tests/kyushot.js 출력폴더` → kyu_air.png(입구 쪽 위), kyu_gate.png(입구 앞 눈높이). window.KYUJANGGAK.stats.
- 다음 후보: 기단 높이가 경사 낮은 쪽에서 8m 넘게 드러남(땅 38~46m). 실제처럼 낮은 쪽에 층을 더 보이게 하거나 기단을 계단식 두 단으로 나누기.
## 7. 중앙도서관 본관(62), 관정관(62-1) 절차 모델 (central-library.js, 2026-11-29)
- buildings.js 는 두 동을 건너뛴다(`?clib=0` 이면 예전처럼 buildings.js 가 짓고 LANDMARK 62, 62-1 항목이 다시 쓰임). index.html 은 placement-fix.js 바로 앞 한 줄.
- 그리기 호출 5: 관정관(b.mesh) 1 + 본관(b.mesh) 1(재질 1개 공유, MeshStandard + onBeforeCompile 셰이더 무늬, 텍스처 0장) + 기둥, 포털 보 InstancedMesh 1 + 옥상 설비, 안테나 InstancedMesh 1 + 계단 메시 1. 뒤의 셋은 430m(휴대폰 240m) 밖에서 숨김. 삼각형 약 800개. 저사양(Render.tier low, 휴대폰)은 `CL_LOW` 정의로 창 깊이 시차와 패널 기울기 빛을 끄고 실외기를 줄인다.
- 관정관: OSM 띠(127×13m)의 긴 변이 u 축, 본관 반대쪽이 +v. 상자 u -24~127(띠를 남서쪽으로 24m 늘임, 약 151m, 165m는 ㄱ자 전체로 보고 미확인), 폭 30m(본관 쪽으로 17m, 본관 위를 덮음). 상자 밑 yB = 포털 안 지면 최고점 + 4.6m, 위 = 띠 최저 지면 + 8층×4.5m + 1.2m. 외벽은 1.25m 세로 패널(16도 기울기를 셰이더 노멀로), 2.25m 줄, 파란 유리 칸은 위로 갈수록, 대각선 띠로 많아짐(유리만 매끈해 Render.envMap/scene.environment 반사). 띠를 가로지르는 OSM 터널 계단(highway=steps, tunnel) 자리에 포털(u -0.5~16), 그 북동쪽은 띠 안 짙은 유리층, 남서쪽은 짙은 유리 코어. 옥상 u 48~118 은 정원(투어 '관정관 옥상정원'), 남서쪽에 큰 설비 박스(사진).
- 충돌: 관정관 b.p 를 포털 북동쪽 띠로 줄여 포털 아래를 걸어서 지나갈 수 있다(원래 외곽선은 b._clibP). 남서쪽 코어는 __g.buildingAt 감싸기로 막는다(움직임, placement-fix 소품 정리가 이걸 씀). 길찾기(NODES)는 그대로.
- 본관: 높이 = 꼭짓점 지면 25% 값 + 6개 층(3.8m) + 1.2m(사용자 사진, 공용 'SNU library night.jpg' 판독: 필로티 + 5개 층, 추정). b.fl(8, OSM)은 그대로 두고 b.h, b.top, 이름표만 맞춤. 층마다 0.6m 내민 차양 띠(실제 압출), 깊은 창(셰이더 시차 0.6m, 짙은 청록 창틀), 북서쪽 면과 10.5m 미만 꺾인 면은 세로 루버, 1층은 3.2m 들인 필로티 회랑(유리벽, 천장 조명, 6.5m 간격 기둥), 옥상 설비와 앞 날개 쪽 안테나 2개.
- 계단: 포털 아래 터널 계단(폭 6m, 디딤 0.4m, 단 0.16m, 지면을 계단화해 뜨지 않게)과 본관 문 앞 디딤 3단만 여기서 만든다. 아크로폴리스 쪽 넓은 계단 광장, 화단, 느티나무, 단풍은 landmarks.js(OSM 계단)와 real-details.js 몫.
- Higgsfield 0 크레딧. 사용자 사진(/tmp/lib-ref.png, tong 출처 워터마크)은 모양, 색 참고만, 텍스처로 쓰지 않음.
- 출처: 포스코 뉴스룸 '스틸로 만들어낸 반짝이는 도서관, 서울대학교 관정도서관'(newsroom.posco.com/kr, 영문 'INNOVILT Fantasia 1: The New Library of SNU Kwanjeong is Shining with Steel', 2020-06-30): 지상 8층, 165m×30m, 연면적 27,245.96㎡, 층고 4.5m, 6~8층 112.5m 메가 트러스(양 끝 코어 메가 기둥), 이노빌트 스틸 커튼월과 아노다이징 패널 교차, 16도 기울인 사다리꼴 모듈, 본관(1975, 이승우)과 직결, ㄱ자로 본관 우측면과 상부를 덮고 일부를 본관 옥상 위로 띄움, 본관과 학생회관 사이 중앙계단과 동쪽 '걷고 싶은 길' 보존, 설계 테제건축, 시공 대우건설, 공사 2013-06-20 ~ 2014-12-30. Stylepark 'Pattern at the study garden'(2015 완공, 유태용/The Je Architects, 8층). 위키미디어 공용 사진은 이 스레드에서 새로 찾지 못함(API 응답 실패), 위 표 3의 기존 사진 그대로.
- 확인: `node tests/run.js tests/clibshot.js 출력폴더` → clib_photo.png(서쪽 위에서 본관 왼쪽, 관정관 오른쪽) + 포털 통과/코어 막힘 검사. 1차 실행: 오류 없음, 포털 통과 true, 코어, 띠 막힘 true. 그 뒤 유리, 패널 색을 밝게 하고 옥상 정원을 넣었으나 브라우저로 다시 보지 않음.
- 다음 후보: 포털 안 짙은 유리층 뒤 실내(로비 불빛), 본관 높이와 층수를 건축물대장으로 확정, 관정관 상자 아래 본관 옥상과의 띄운 틈, 루버 면 위치를 사진으로 다시 확인.
- 확인용 스크린샷: `node tests/run.js tests/b303test.js 출력폴더` → b303_night.png(북동쪽 위 밤 항공, 사진과 비슷한 각도, `B303_DAY=1` 이면 낮). 예전 `tests/newbldgshot.js` 도 남아 있음.
- 303 모델(b303.js): 그리기 호출 5(날개동 = b.mesh 재사용, 아트리움 유리, 목구조 InstancedMesh, 광장과 계단과 난간, 조명). 450m(휴대폰 300m) 밖이면 날개동만, 목구조는 260m(160m) 안에서만. 외벽은 절차 텍스처 1장(512px 낮 색 + 밤 불빛 캔버스, 12m x 4층 타일, 베이지 석재 패널, 3m 칸마다 1.4x2m 깊은 펀칭 창). 밤 기준은 buildings.js 와 같은 `G.MATS.brick[1].emissiveIntensity`. Roads.lift 를 감싸 광장, 계단, 화단 위를 딛는다(브리지 위는 안 걸음). buildings.js 는 303을 건너뜀(`?b303=0` 이면 예전 일반 생성). 예전 추정 외벽 `tex/facades/303.jpg`, `303_n.jpg`(은회색 금속 띠, 나무색 핀)는 실제와 달라 facades.json 항목을 지웠고 파일만 남김. 다른 스레드에 알릴 것: 광장 안(B303.zone, 중심 58,1280 반경 42m)에 나무, 벤치를 두면 광장, 건물과 겹칠 수 있음.
