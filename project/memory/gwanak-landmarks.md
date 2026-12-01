---
name: gwanak-landmarks
description: 관악 3D 게임의 랜드마크·조형물·조경 모듈 landmarks.js (총장잔디·아크로·자하연·폭포·기념탑·OSM 계단), 출처, window.Landmarks API, 다음 후보
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 Youngjae 요청 "총장잔디나 건물들 디테일, 조형물들도 있으면 좋겠어. 랜드마크들이랑." → 랜드마크·조형물 스레드가 맡음.
역할: 건물 '밖'만(건물 외벽·형태는 건물 그래픽 스레드 buildings.js). [[gwanak-3d-assets]] [[gwanak-tour-module]]

- 파일: landmarks.js (index.html 끝 quest-nav.js 다음 `<script src="landmarks.js">` 한 줄). __g와 ASSETS.ready(최대 15초)를 기다렸다 만든다. ?lm=0 이면 끔.
- 전부 코드 도형(외부 모델 0, 힉스필드 0크레딧). 지형 높이는 바닥 PlaneGeometry와 같은 삼각형 보간 gH() → 깔개가 바닥에 딱 붙음.
- 랜드마크 14곳(id): chongjang 총장잔디, acro 아크로폴리스 광장, libsteps 중앙도서관 앞 계단, circle 원형 광장, jaha 자하연, ojak 오작교 터, gateplaza 정문 광장, artpark 정문 예술 공원(추상 조형 3), m419 4·19 학생혁명 기념탑, budle 버들골, fall 공대폭포(석축과 얕은 웅덩이), park615 6·15 기념공원, museumstone 박물관 표석, mtgate 관악산공원 입구 4면 시계·분수. + 캠퍼스 전체 OSM highway=steps 131줄(약 3,800단)을 실제 계단으로(200m 덩어리 LOD).
- 출처(코드 주석과 DEFS[].src에도): 총장잔디 크기 89×61m·맨홀=대학신문 2012(tour.js와 같은 기사), 모양=OSM 면 / 자하연 뜻·정문 ㄱㅅㄷ·2006 은회색·민주화의 길 1.2km=서울대 가이드북 2019 PDF(snu.ac.kr) / 4·19 탑 규장각 인근·민주화의 길 시작=주간경향 2009-11-04, 약 900평 공원·탑·추모비 3기=서울신문 1999-04-17 / 박물관 표석=위키미디어 공용 CC0 사진(EllalineSeoul) / 아크로폴리스 이름=서울신문 1997-04-26 / 나머지 위치=OSM 태그(amenity=fountain 자하연 2곳·관악산 입구, amenity=clock 4면 기둥, highway=pedestrian 정문 광장, leisure=park 이름들). OSM API(api.openstreetmap.org)는 열려 있고 overpass는 막힘.
- 기념탑·조형물은 복제 아님: 4·19 탑은 '두 화강석 기둥+3단 기단' 정도의 대략적 암시, 정문 예술 공원 3점은 게임용 창작 추상 조형(설명에 명시).
- API(다른 스레드는 읽기만): window.Landmarks = {list()→[{id,name,x,z,desc,src,tour}], get(id), focus(id,{walk,ms}) → 빛기둥 15초(+walk면 G.walkTo), ready, stats, off}. 이벤트 "landmarks:ready", "landmarks:focus". tour 필드는 tour.js LM id와 같은 곳.
- 성능: 랜드마크마다 정적 메시 1개(assets의 정점색 MAT 공유) + 소품 메시(110m 밖 숨김) + 나무 수관 InstancedMesh(종류별, CANOPY 재질, 300 미만이라 details.js 계절 틴트와 안 겹침). 그룹 전체는 vis(300~480m) 밖 숨김. 물=공유 ShaderMaterial 1개(잔물결·하늘색 반사·햇빛·얼음·빗방울 고리, fog·톤매핑 포함), 분수/물보라=점 셰이더(GPU 포물선), 폭포=흐르는 줄무늬 셰이더. 글씨 판은 1024² 아틀라스 1장(512×128 칸 16개).
- 계절: document.body.dataset.season(tour.js) → 없으면 게임 날짜(details.js와 같은 기준). 잔디·포장 텍스처 계절별 생성(가을 낙엽, 겨울 눈, 봄 민들레), 나무 색(벚꽃·단풍·겨울 낙엽수 수관 숨김), 겨울엔 물이 얼고 분수 멈춤. 비("gwanak:weather" 이벤트 읽기만)면 포장이 젖어 어두워지고 수면에 빗방울. 돗자리는 11~17시·비 안 옴·겨울 아님.
- 다른 스레드 나무(InstancedMesh, count≥200, 높이>2m)가 잔디 안쪽(3.5m)·광장·연못 안에 있으면 행렬을 0으로(화면만, 0·8·30초에 한 번씩).
- 계단: 광장 깔개(+0.05, polygonOffset -1/-2)에 묻히지 않게 계단은 STEP_LIFT 0.14 띄우고, 18m 넘는 긴 줄은 단 높이 최소 0.1·디딤판 앞 어두운 줄로 보이게. 아크로의 두 줄(약 40m)은 폭 10m.
- 정점색 주의: BufferAttribute 색은 선형값. 손으로 [r,g,b] 넣으면 허옇게 뜸 → Color.set(hex)로 변환하거나 재질 color로 곱하기(둑 BERMMAT은 계절색).
- 연못: 지형(30m DEM)이 기울어 있어 수면은 평평하게, 낮은 쪽엔 돌 갓돌+잔디 둑, 높은 쪽은 얕은 물가 깔개+갈대. 자하연 수면 = hAt(중심) (details.js 오리 높이와 맞춤). 공대폭포는 OSM 물가 윤곽에 하상을 맞추고 동쪽 석축에서 한 줄기로 낙수한다. 수심은 보행을 위해 추정했다. 석축과 데크는 [서울대 총동창신문 현장 사진](https://www.snua.or.kr/magazine?md=v&seqidx=7945), [공대상상 창간호 20쪽](https://eng.snu.ac.kr/sites/default/files/gongdaesangsang1ho-seouldaegongdae_iyagi-2012-9.pdf#page=20)을 참고했다.
- 테스트: tests/landmarkshots.js (`NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/landmarkshots.js OUT`), ONLY=chongjang,jaha,season 처럼 일부, NOOFF=1이면 ?lm=0 비교 생략. 카메라는 renderer.render를 감싸 window.__cam으로 고정.
- 다음 후보: 노천강당(OSM에선 '버들골 풍산마당' 둥근 건물로 잡혀 있어 건물 스레드와 상의), 대운동장 스탠드, 관정관 옥상정원 조경, 낙성대 강감찬 기마상(OSM tourism=artwork, 캠퍼스 밖, 암시 수준), 교목 느티나무·교조 백학 상징물, 민주화의 길 기념비 19기(실명이 들어가 신중히), 겨울 눈사람·벤치 눈, 밤 광장 바닥 조명.
