---
name: gwanak-deptshow
description: 전공 산책(deptshow.js) 학과 소개 37장과 연구 이스터에그 22개, 그리고 2026-11-29 밤샘 얘기 줄이기 정리 목록
type: project
---
# 전공 산책과 연구 이스터에그 (deptshow.js)

사용자 요청(2026-11-29): "연구 관련 재미있는 이스터 에그도 넣어. 각 학과를 멋지게 알리는 내용도 넣으면 좋겠다."

- deptshow.js (quirks.js 다음에 로드), window.DeptShow = { LIST, EGGS, open, view, pick, at, seen, count, eggN, S, _reset }.
- LIST 37행: [id, 그림, 이름, 동 번호들, 한 줄 소개, 공부하는 것, 연구 한 스푼]. 글은 모두 [한국어, 영어] 쌍.
- 건물 카드(RPGX.bcard)에 "✨ 여기선 뭘 연구해요?" 단추. 건물에 전공이 여럿이면(301동 등) 고르는 목록이 뜬다.
- 처음 본 전공은 S.seen에 적고 Balance.grant("explore","dept:<id>",{xp:12}). 수첩은 FunHub "deptshow", 맨 위에 날짜로 뽑는 오늘의 전공.
- 칭호: ds_5 전공 기웃러, ds_15 남의 과 단골, ds_all 걸어 다니는 학과 안내서, rs_8 연구실 문 두드리는 사람, rs_all 모든 연구실의 손님.
- 연구 이스터에그 22개는 Legends.add 팩 "research"(id는 rs_*). 21개는 건물 앞 타자 암호(l과 m 없는 낱말), rs_think 하나는 138동 앞에 25초 서 있기.
  138동 것 다섯 개(think, cost, predict, kiki, wasd)는 5층 연구실의 공개된 연구 주제(움직이면서 생각하기, 로봇의 비용 계산, 세계 모델, 소리와 모양, 게임 기록으로 배우기)를 장면으로 바꾼 것.
- 저장 gwanak-deptshow-v1 + RPGSave "deptshow". 매 프레임 하는 일 없음.
- 테스트 tests/deptshowtest.js (9항목, 통과 확인 2026-11-29).

## 글 규칙
- 순위, 입시, 다른 학교와 비교, 실적 자랑은 쓰지 않는다. 그 분야가 무엇을 묻는지와 왜 멋진지만 쓴다.
- 연구 한 스푼은 널리 알려진 사실 하나에 반전 한 줄. 농담을 풀이하지 않는다.
- 실제 인물 이름, 특정 연구실 실적은 쓰지 않는다. 연구실 사람들은 밤새우지 않는다.
- 동 번호는 campus.json 건물 이름과 deptgames.js, 이스터에그 7집 배치를 따랐다. 에너지자원공학과(38, 135동)와 원자핵공학과(32, 31동)는 기억에 기대어 넣었으니 틀리면 LIST의 동 번호만 고치면 된다.
- 관악에 건물이 없는 의과대학, 간호대학은 넣지 않았다.

## 밤샘 줄이기 (같은 날, 사용자: "밤샘 얘기는 재미 없어 줄여")
- 고친 곳: 전설 팩 1(엘리베이터 괴담 범인은 배달 로봇, nightlab 사건은 퇴근 10분 전 17~19시), 2, 3(리젝 메일 단계 시간 8~10시와 11~14시, 화분 이름표 16~19시, 행정관 결재 유령), 4, 5, 7(egg_444), 9, 10, 12, 14(half_board_b 16~19시), 15(dawn_lab은 '저녁 6시의 두 창문', 18~21시와 8~11시), 20집.
  id, 보상, 배지 id는 그대로다. 단계 시간 조건이 바뀌었으니 예전 시간에 맞춘 안내가 있으면 같이 고친다.
- rpg.js(간단한 수정 사건, 장비 예약, 소문 머리기사), npc-board.js 게시글 4개, rpg-jobs.js 밤 배달, persona.js, clubs-data.js, wild.js, boss-skills.js(미루기 저주), rpg-deep.js(몰입), memes.js(밤티 농담 줄임, 대학원 권유 사건) 등.
- minigames2.js escapeGame: '로봇 몰래 퇴근'. 붙잡는 쪽은 놀아 달라는 연구실 로봇. 판정과 저장 키는 그대로.
- 남겨 둔 것: 밤을 새우면 경험치가 깎이는 성장 규칙(rpg-grow.js), 올빼미 특성 조건, 1994년 총야영 같은 실제 역사, 시험 기간 밤 도서관을 다루는 10집 전설의 뼈대.

Related: [[gwanak-snupi]] [[gwanak-memes]] [[gwanak-legends-module]] [[gwanak-quirks]]
