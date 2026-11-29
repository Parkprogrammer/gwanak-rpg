---
name: gwanak-zone-match
description: 구역 사진 대조 zone-match.js — 공개 사진(서울대 사진갤러리, 홈페이지)으로 구역별 차이를 찾아 조경 소품과 외벽(facades.json)을 맞춤, 사진 목록 project/docs/zone-photos.md
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "서울대 여기저기 전경 사진들을 인터넷에서 검색해. 그 위치를 정확히 아는 것들은 에셋으로 만들어서 넣어줘. 최대한 구역구역이 비슷하면 좋겠어" (+ "주요 구역들은 사진 좀 더 검색해서 공들여", "필요한 경우 사진들을 더 구해서, 에셋을 자세하게"). [[gwanak-real-details]] [[gwanak-zone-assets]] [[gwanak-facades]] [[gwanak-placement]]

- 자료: photosnu.snu.ac.kr 캠퍼스 앨범(제목 동 번호, #자하연 #버들골 태그)이 가장 쓸모 있음. 목록 /campus?page=1~6, 검색 /photo?sc=y&q=<낱말>, 앨범 /campus/view/<id>, 이미지 /webdata/photo/medium/.. (393px 남짓, 더 큰 판 없음). 2차 제공 금지라 참고만. 위키미디어 공용은 서울대 구역 사진이 거의 없고 API 429, 이미지는 Special:FilePath?width= 로는 받힘. 사범대는 edu.snu.ac.kr 대표 사진(10-1동), 관악사는 snu.ac.kr/campuslife/facilities/dorm. 농생대, 사범대 9~12동, 자연대 500동 외관 사진은 못 찾음.
- 사진 목록, 차이 표: project/docs/zone-photos.md. 비교 스크린샷 tests/zonematchshots.js(SHOTS 표에 카메라, ZM=0 이면 끔), 확인 tests/zonematchtest.js.
- zone-match.js(index.html placement-fix.js 바로 앞, ?zm=0, window.ZoneMatch): 자하연(호안석, 바위 비탈 개나리/철쭉/회양목, 벚나무 단풍나무, 보행로 쪽 말뚝+흰 밧줄, OSM 분수 두 점 잇는 일렬 물줄기, 흰 오리), 16, 83동 앞 둥근 관목과 벚나무, 223 앞 차선규제봉(Roads.crossings 근처, 처음 실행에선 0개), 버들골(흩어진 느티, 플라타너스, 길가 버들, 단풍 줄, 벤치, 볼라드 등, 풍산마당 38m 비움), 관악사 단지 길 가로수(은행, 느티)+회양목 띠, 942/943 앞 둥근 화단 소나무와 유리 피라미드.
  능수버들은 자하연에서 2024년 벌목(사진 3715, 3736)이라 자하연엔 안 넣음. 자하연 데크, 난간은 real-details.js 몫.
- 성능: 종류별 InstancedMesh 하나(전역, 실제 9~12 호출), 0.5초마다 카메라와 구역 거리(VIS 400/낮음 240)로 보이는 구역 인스턴스만 채움, 계절 색은 instanceColor(겨울 활엽수 수관 숨김). 첫 실행 ms 84(낮음).
- 외벽(facades.json, 텍스처는 tools/facades/zone_gen.py → tex/facades/zm-*.jpg 512px): 1, 2동 zm-hum(흰 회색 띠창), 16과 10-1 zm-soc16, 223 zm-ws223, 72 zm-law72(초록 유리), 74 zm-art74(주황 벽돌, 초록 옥상), 관악사 902, 903, 904, 906 은 기존 gwanaksa.jpg, 915~917 gwanaksa.jpg + 파란 지붕 + floors 10.
- 다른 스레드 담당이라 손대지 않은 건물: kyujanggak, central-library, ibk, sangsan, b303, eng-towers, pungsan, gate-plaza, moa, admin-hall, b200(200, 203), b75(75, 75-1), dure(67), munhwa(문화관), b500(500). forest.js, flowerbeds.js, real-details.js 도.
- 남은 일: 223 차선규제봉 0개, 자하연 울타리와 버들골 벤치 조건을 늦게 완화(브라우저 재확인 안 함), 캠퍼스 전반 붉은 벽돌 과다(항공 사진은 흰, 베이지 콘크리트가 많음), 16과 10-1 둥근 형태, 74 유리 다면체 아트리움, 223 유리 상자 동, 글로벌생활관 타원 잔디와 곡선 캐노피, 자하연 물빛과 반듯한 모양, 28동 새 건물.
