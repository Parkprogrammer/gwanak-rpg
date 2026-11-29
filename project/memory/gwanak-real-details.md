---
name: gwanak-real-details
description: 실제 디테일 real-details.js — OSM 실제 소품을 그 자리에, 대표 장소 사진 기준 디테일, 가로등, 쉼터, 동 번호, 안내판 통일, 근거(사진, OSM) 표, 성능, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "에셋도 실제랑 같게 많이 추가하고, 디테일도 계속 넣자" + "에셋들은 다양하게 실제 물체/랜드마크들과 비슷한걸로" → 실제 디테일 스레드가 real-details.js(새 파일, index.html 의 placement-fix.js 줄 바로 앞)를 만듦. [[gwanak-landmarks]] [[gwanak-placement]] [[gwanak-zone-assets]] [[gwanak-roads]]

- 원칙: 공개 근거가 있는 것만, 근거 없는 곳은 비움. 전부 코드 도형(CC0 모델, Higgsfield 0, 내려받는 텍스처 0). 거리뷰는 보지도 본뜨지도 않음. 실명, 기업 로고 없음(ATM, 분전함, 충전기에 상표 없음, 건물 안내판은 기업 이름 뺀 일반 명칭).
- 부팅: __g, ASSETS, Roads, Landmarks, Landmarks2, BUILDINGS, ZoneAssets(최대 40초) 준비 뒤. zone-assets 는 큰 병합 메시를 못 보므로 이 모듈이 ZoneAssets.spots(여유 1.8m), ASSETS.spots 를 피한다. 버들골 풍산마당(393.6,402.2) 반경 32m는 pungsan.js 몫이라 비움.
- 배치: free() = 건물(buildingAt pad), 차도/횡단보도(5점), PlacementFix.okAt, 체육시설 면, 다른 모듈 자리, 이 모듈 자리. OSM 자리에서 안 되면 0.7m 간격 나선으로 최대 3.5m(종류별 max), 그 다음 PlacementFix.spot, 그래도 없으면 뺌(stats.skipped). 높이 = 땅 삼각형 보간 + Roads.lift. root.userData.__pfDone=1.
- OSM(api.openstreetmap.org /map 12타일, 2026-11-29, /tmp/osmdl → 파일 안 OSM/OSMW 배열): 벤치 22(backrest 태그로 등받이/평의자), 쓰레기통 6(관악구 회색 금속), 분리수거함 7(colour 회색/초록), 자전거 거치대 3(wall_loops/hoops, covered, capacity), 음수대 1, ATM 6(실내면 뺌), 우체통 1 + 서울둘레길 스탬프함 1, 제설함 3, 소화전 3(pillar/underground), 소화기함 1, 분전함 3(colour), 교통 CCTV 3, 국기봉 2(돌산, 자운암, 태극기), 공중전화 2, 정자, 쉼터 4(이름별로 모양 다름: 정자=사각 팔작, 파고다쉼터=육각 2층 지붕, 약수정=육각 정자, 경영대 옆 way=현대식 철골 퍼걸러), 흡연부스 1(사회대 앞, covered, AC), 도서 반납함 1(사회과학도서관), 게시판 23(pole/wall, lit 이면 등), 볼라드 2, 차단기 8(팔은 올림), 경비 초소 3(후문 것은 landmarks2), 철문 4 + way 2, 가로수 8(natural=tree, 공대폭포 동쪽, 종류 미기재 → 교목 느티나무), 이름 있는 바위 2(얼굴바위=세운 바위, 옆얼굴, 돼지바위=납작 둥근 몸, 귀), 약수터 1, 야외 운동기구 2, 피크닉 테이블 1, 흙먼지털이기 2, 물레방아 1, 인도, 광장 맨홀(차도 위는 roads 데칼이라 뺌), 전기버스 충전기 3, 통신 철탑 1, 이름 없는 등산 이정표 2, 지역 안내도 1, 도로 반사경 1(poi), 낙성대 기마상 1(tourism=artwork, 실제 상을 본뜨지 않은 말+사람 실루엣 암시), barrier=wall/fence 선(metal 이면 철망 텍스처, 아니면 담; 체육시설 면 안은 뺌).
  뺀 것: 분수, 4면 시계(landmarks), 캠퍼스 안 안내도, 둘레길 이정표(landmarks2), 대운동장 조명탑 man_made=mast lighting 4(sports 조명과 중복), 지하 1층 자판기(실내), highway=elevator(건물 안).
- 사진 근거(저장소 photos/): main-gate.jpg(CC0, H. Y. Shin 2017) 정문 앞 주황 차선규제봉, A형 바리케이드, 뒤쪽 회색 지붕 쉼터, 가을 붉은 단풍 / museum.jpg(CC0, EllalineSeoul) 벽 위 모서리 남색 동 번호 '70', 둥근 회양목, 적송 / gwanjeong-snow.jpg(CC BY-SA 4.0, Tchaikovsky3719) 계단 옆 적송, 짙은 회색 손잡이 / kyujanggak.jpg(CC BY-SA 4.0, Ismoon) 파란 바탕 흰 글씨 안내판, 나무 사각 화분(국화), 스테인리스 난간.
  위키미디어 공용 Category:Seoul_National_University 파일 목록, 설명은 HTML로 읽힘(정문광장.jpg 서어현 2022 CC BY-SA 4.0 '3D letter place name signs' 분류, SNU_Ssanghak.JPG '쌍학 조형물' 등). 그러나 upload.wikimedia.org 이미지는 이 환경 IP가 로봇 정책 429로 막혀 못 봄 → 내용을 모르는 것(정문 입체 글자 간판, 쌍학 조형물 위치)은 넣지 않음. 공용 API도 429.
- 대표 장소: 정문 광장(차도와 맞닿은 광장 가장자리에 차선규제봉 2.2m 간격, 광장 안 쪽, A형 바리케이드 3, 동쪽 벚나무 5), 자하연(인문관 쪽 물가 22m 물 위 나무 데크, 물 쪽 난간, 데크 벤치 2; 수면 높이 Landmarks._dbg 자하연 level), 계단 손잡이(캠퍼스 모든 OSM 계단 2.4m↑, landmarks 계단 빌더와 같은 stairPlan으로 디딤판 높이, 폭 10m=양옆 짙은 회색+가운데 스테인리스, 5m=양옆, 2.8m=한쪽), 중앙도서관 계단 둘레 적송 ≤8, 학생회관 앞 나무 화분 4(계절 꽃), 지붕 자전거 거치대, 버들골 나무 말뚝 밧줄 울타리(길 쪽 가장자리), 피크닉 테이블 4, 쓰레기통, 공대폭포 서쪽 물가 관람 데크, 난간, 벤치 2, 관악사 삼거리 반사경, 파란 방향 표지 2, 느티나무 3, 규장각 앞 나무 화분 5, 주요 건물 출입구 둥근 회양목. 총장잔디는 landmarks 가 이미 촘촘해 행정관 파란 안내판만.
- 공통 통일: 셔틀 노선 가로등(assets.js InstancedMesh, count=ASSETS.stats.lamps, 높이 4.8 bbox로 찾음)의 지오메트리를 짙은 회색 LED 등으로 교체(불빛 자리 그대로), 정류장 쉼터(ASSETS.shelters) 지오메트리를 짙은 회색 틀, 유리, 회색 지붕, 파란 노선판 하나로 공유, 건물 벽 남색 동 번호(InstancedMesh 1, 1024² 알파 아틀라스 12×32칸, 출입구에 가장 가까운 벽 모서리 지붕 아래 1.7m), 주요 건물 14곳 파란 안내판(동 번호 + 일반 명칭), 횡단보도 양끝 노란 점자블록(Roads.crossings, 인도 위만).
- 계절 나무: 느티, 벚, 적송, 꽃(화분) 수관을 덩어리별 메시 하나로, body.dataset.season → 없으면 게임 날짜(landmarks 와 같은 monthSeason). 겨울 낙엽수는 수관을 줄기 끝으로 접음, 적송은 눈 색. 은행나무는 위치 근거가 없어 안 넣음.
- 성능: 300m 덩어리마다 정적 병합(MAT 공유) 1 + 글씨(1024² 아틀라스) 1 + 수관 1 + 철망 1(있는 곳만), 그림자 드리우지 않음, 카메라, 플레이어에서 280m(낮음 190), 글씨 170(110), 수관 330(230) 밖 숨김, 동 번호는 하늘 높이에서 숨김. 가로등, 쉼터 교체는 그리기 호출 0 증가. 저사양(Render.tier low, ?gfx=low, 터치, 코어≤4)은 손잡이 기둥 4m, 차선규제봉 4.4m, 말뚝 4.5m 간격, 점자블록 홈 생략, 화분 꽃 줄임.
- API window.RealDetails {ready, stats{counts, skipped, items, trees, chunks, meshes, ms, low, season}, list(), spots{종류:[[x,z]]}, season(s), chunks}. ?rd=0 끔. 이벤트 realdetails:ready.
- 테스트: `NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/realdetailshots.js OUT` (rd_*/off_* 전후, 뷰마다 그리기 호출 출력, ONLY=gate,jaha,libsteps,bizsoc,dorm3,fall, NOOFF=1).
- 다음 후보: 공용 사진을 볼 수 있게 되면 정문 입체 글자 간판, 쌍학 조형물 위치 확인, roads.js 가로수 종류(treeSpots)를 구간별 실제 수종으로, 밤 데크 발밑등.
