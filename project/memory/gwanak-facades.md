---
name: gwanak-facades
description: 동별 실제 외벽 텍스처(tex/facades/) — 형식(facades.json), 생성기(tools/facades/gen.py), 외벽 텍스처 표(동·재료·출처·상태), 자료원 한계, 다음 후보
metadata:
  type: project
  modified: 2026-11-29
---
외벽 텍스처 스레드 메모. 건물 형태·적용은 건물 그래픽 스레드(buildings.js, [[gwanak-buildings]]) 담당. 기존 공용 외벽은 [[gwanak-higgsfield]].
(원래 gwanak-buildings.md 에 절로 넣으라는 요청이었으나, 그 파일이 아직 건물 스레드의 커밋 전 파일이라 겹치지 않게 따로 둠. 건물 스레드가 커밋한 뒤 합쳐도 됨.)

## 형식
- `tex/facades/<키>.jpg` 알베도(AO·빗물 자국·얼룩 구움) + `<키>_n.jpg` 노멀맵(OpenGL +Y, 절반 해상도). 랜드마크 1024x649, 나머지 512x324, JPEG 78.
- 한 장 = 가로 12m(6m 칸 2개) x 2개 층(층고 3.8m) — buildings.js 의 BAY=6, FLOOR=3.8, FACADE 타일(12m x 7.6m)과 같음. 가로·세로 이음매 없음(FFT 주기 노이즈·주기 블러).
- `tex/facades/facades.json`: { "<동>": {file, normal, floorsPerTile:2, tileWidthM:12, floorM:3.8, px, wallColor, roof, glass, floors?(확인된 것만), windows:[[x0,y0,x1,y1] 타일 비율, 왼쪽 위 원점], status, note, src, license, shared?} }. 비슷한 외벽은 같은 file 공유(관악사 900·901·905 → gwanaksa.jpg).
- 다시 만들기: `python3 tools/facades/gen.py OUT PHOTODIR [키,키]` → `python3 tools/facades/build_json.py tex/facades`. PHOTODIR 에 memorial84.jpg·museum70.jpg(아래 CC0 사진 1280px 썸네일) 필요. `sheet.py` = 2x2 반복 확인 시트.
- 용량: 2026-11-29 1차 11동(파일 9쌍) 약 0.7MB. 예산 4MB.

## 외벽 텍스처 표 (점점 업데이트)
| 동 | 이름 | 재료·패턴 | 상태 | 출처 |
| --- | --- | --- | --- | --- |
| 60 | 행정관 | 흰 노출콘크리트 격자 차양(층 슬래브 + 1.5m 세로 핀), 칸 안 짙은 유리 | 확인 | 공용 학생회 기자회견 사진(1) 고려 CC BY 4.0 + 참고만: 서울대 'SNU History in Photos 2018' 2015 항공사진 |
| 62 | 중앙도서관 본관 | 회베이지 노출콘크리트, 층마다 수평 스팬드럴 띠 + 1.5m 기둥 사이 네모 창 | 확인(참고 사진) | 공용 'SNU library night.jpg'(PD, 1층) + 위 항공사진(참고만) |
| 62-1 | 관정관 | 샴페인색 아노다이징 패널(16도 사다리꼴 모듈), 엇갈린 세로 슬롯 창, 지상 8층 | 확인 | 공용 Tchaikovsky3719 CC BY-SA 4.0 사진 + 포스코 뉴스룸 기사 |
| 103 | 규장각 | 회색 노출콘크리트, 위층 가로 띠창(1m 멀리언), 흰 스팬드럴, 전통 모임지붕 | 확인 | 공용 'Kyujanggak Institute for Korean Studies 2019.jpg' Ismoon CC BY-SA 4.0 |
| 54 | 음악대학 | 진갈색 벽돌, 3m 간격 작은 세로 창, 회색 창틀 | 확인 | 공용 Maru4u CC BY-SA 4.0 |
| 70 | 박물관 | 베이지 석재 패널(1.2x0.55m), 창 없음 | 확인 | 공용 EllalineSeoul CC0 (사진 결 사용) |
| 84 | 근대법학교육100주년기념관 | 베이지 화강석 판 격자(0.6x0.37m), 창 없음 | 확인 | 공용 EllalineSeoul CC0 (사진 결 사용) |
| 151 | 미술관 MoA | 반투명 U자 채널 유리(LINIT) + 비치는 철골 트러스, 지상 3층 | 확인(문헌) | lamberts.info 프로젝트 페이지, 영문 위키백과 |
| 900·901·905 | 관악사 | 황갈색 벽돌 + 흰 창틀 작은 창, 일부 갈색 패널 | 확인 | 공용 '관악사 전경.jpg' Snudormcomp CC BY-SA 3.0 |
절차 생성 텍스처는 사진 픽셀을 쓰지 않아(색·패턴만 판독) BY-SA 상속 없음. 70·84만 CC0 사진의 고운 결을 섞음.

## 자료원 한계 (2026-11-29)
- 위키미디어 공용: 관악캠퍼스 건물 사진이 매우 적음(위 표가 거의 전부). API·업로드 서버 429 잦음 → 요청 사이 3~10초.
- Openverse(플리커 CC 묶음): 공유 IP의 하루 익명 한도가 이미 0이라 못 씀(다른 날 재시도 가치 있음).
- 서울대 'SNU History in Photos 2018' PDF(newen.snu.ac.kr): 저작권 서울대, 무단 게재 금지 → 형태·색 판독 참고만. 2015 항공사진에 행정관·중앙도서관·관정관이 잘 보임. 1975년 원래 건물들은 회베이지 노출콘크리트+가로 띠창+옥상 초록 방수, 일부 끝벽 적갈색 벽돌로 보이나 동별로 확정 못 해서 넣지 않음.
- 법대: 공용 CC0 사진에 우천법학관(흰 화강석 열주)과 적벽돌 연구동이 보이지만 동 번호 연결을 확인 못 해 보류.
- 대학신문 75동 사진('SNU 75.jpg', PD)은 2~3층 작은 건물이라 campus.json 75(복지관 6층)와 맞는지 불확실 → 보류.

## 다음 후보
- 1975년 계열(인문대 1~8, 사회대 16, 자연대 24~27, 사범대 9~13) 공통 텍스처: 동별 재사용 가능 사진이나 문헌 확인이 생기면 같은 file 로 묶어 등록.
- 공대 301·302, 학생회관 63, 경영대 58·59: 사진 없음. 사용자가 직접 찍은 사진을 주면 가장 확실.
- Openverse 한도 회복 뒤 플리커 CC BY 사진 검색(관악캠퍼스 건물명 영문).
