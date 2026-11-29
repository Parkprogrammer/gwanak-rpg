---
name: gwanak-legends-module
description: 관악 3D 게임의 도시전설·밤 목격담·계절/랜덤 사건·이스터에그 엔진 legends.js와 JSON 팩 구조, 콘텐츠 규칙
metadata:
  type: project
  modified: 2026-11-29T02:48:41.343Z
---

Youngjae 요청(2026-11-29): "컨텐츠를 무한히 올려", 학교 도시전설·재미있는 이벤트를 유쾌하게. 이어서 "테스트는 최소로, 최종 때 열심히. 웹에서 서울대 재미 요소 찾아 깨알 디테일로".

- 엔진: /mnt/project-files/prototype3d/legends.js (index.html에서 tour.js 다음 한 줄). window.RPG 프록시를 한 겹 더 감쌈(init/frame/hint/minute/chatter/bcard). 사건은 RPG._.EVENTS에 "lg_" 접두어로 push. HUD '🌙 전설' 버튼, L 키 도감. 진행 localStorage "gwanak-legends-v1".
- 콘텐츠: prototype3d/legends/*.json 팩. 새 팩은 파일 추가 + legends/index.json의 packs 목록에 이름 추가. 형식은 legends.js 맨 위 주석(legends/events/apparitions/eggs/chatter/items, PLACE·COND·FX).
- 아티팩트 재게시 때 legends/*.json도 files에 넣어야 함(fetch로 읽음). 게시는 게임플레이 스레드만 함 [[gwanak-prototype-loop]].
- 규칙: 실화는 공개 기사 근거를 src에 한 줄로 적음. 지어낸 괴담은 cat에 "지어낸 괴담"으로 표시. 실존 인물 이름은 역사 인물만. namu.wiki는 WebFetch가 막힘. 대학신문(snunews.com)과 총동창신문(snua.or.kr)은 읽힘.
- p01에 쓴 소재(중복 피하기): 골프장 터, 불의 산/해태, 공대 폭포, 자하연 유래(신위), 들개, 2024 첫눈 대란, 302동 13층(지어냄), 중도 영원한 자리(지어냄), 버들골 짜장면, 낙성대 별, 녹두 메인길, 35동 옥상 텃밭.
- p02 소재: 천원 학식(머니투데이 2024), 교훈 VERITAS LUX MEA, 고양이 TNR 돌봄이(데일리벳 2017), 반려동물 한마당·연합축제 BLUEPRINT(2026), 개총·종총·과잠, 중도 계단/301 자판기/MoA/규장각 책벌레/919 라면(지어냄), 농활 수박, 샤로수길, 낙성대공원.
- p03 소재: 역할별(대학원 화분·리젝, 교수 출석부, 직원 무지개 결재판), 호암산 호랑이, 연주대. 장소 {"rpg":"lab|office"} 지원. 전설 등급 7단계(전설3·목격1·에그1점).
- p04 소재: 야간 도서관 셔틀 23:10 막차, 심야셔틀(에너지자원신기술연구소 출발 0~2시), 302동 호암경유 역방향 셔틀, 51동 석고상(지어냄), 2025 들개 대처법, 예술주간·가온홀(900동).
- 2026-11-29 02:45 UTC: 사용자가 프로젝트를 마무리하고 다른 곳에서 이어가기로 해 정기 추가를 멈춤. 최종 파일은 웹 스레드(cmsg_01SEqdfyqfTAZuUBV2eWZWGKN891toJ7JTodTWKSPRPqfN)가 푸시. 다음엔 p05부터.
- p05 소재(2026-11-29, 새 프로젝트 첫 추가, 소스북 '서울대-도시전설-퀘스트-소스북.md'=claude.ai 프로젝트 문서 기반): 버들골 술친구 귀신(1970·1976 진상조사), 폐수영장(지진관측소 옆, 2021 철거), 지하 벙커 소문→빗물저류조(위치 비공개 원칙, '저류조 입구' 건물·공대폭포), 자하연 옛 오작교(1998 사진, 2026 예술주간 실뭉치), 총장잔디→잔디광장, 르네상스 타워(74동, 고양이 르네), 정의의 종(84동 부근), 아크로 광장 1987(추모 톤, 농담 금지), 진리를 찾는 열쇠(정문 ㄱㅅㄷ, 지어낸 연결 퀘스트), 302동 직통 셔틀 함정, 포획틀 옆 들개, ㄱㅅㄷ 삼행시, 80주년 LUMINES. 다음엔 p06부터.
- 테스트: tests/legendtest.js, tests/p05test.js. legendtest의 '이스터에그 암호'·'L로 도감 열기' 실패는 p05 이전부터 있던 것(2026-11-29 확인). [[gwanak-tour-module]] [[npc-mind-module]]
