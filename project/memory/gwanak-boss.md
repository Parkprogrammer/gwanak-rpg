---
name: gwanak-boss
description: 공동 보스 자리(건물·랜드마크 피하기)·보스 스킬·플레이어 패널티 boss-skills.js(window.BossSkills), 결정적 규칙, net.js 고리
metadata:
  type: project
  modified: 2026-11-29T12:00:00.000Z
---
Youngjae 2026-11-29: "보스들이 건물이나 랜드마크 그래픽이랑 겹치지 않도록 조절하자. 그리고 보스 캐릭터들의 스킬도 넣고, 학생들 체력이 막 줄어들거나 기절상태 되는 패널티 있도록".

## 보스 자리 (net.js bossSpot/bossSpotCalc, __net.bossXZ())
- 장소 좌표 place(spot) 둘레 r=8~45m(3.5m 간격) × 14방향을 hash(boss.id+":spot")로 정한 시작 각·방향으로 훑어 첫 통과 자리. Math.random 없음 → 모든 화면에서 같음.
- 피하는 것: 건물 bbox + 패딩 max(8, 보스반경+3.5)(무너짐 여부와 무관, 화면마다 같게), 랜드마크 중심(기본 13m, 폭포 20·산 입구 16·4·19탑 16·정문광장 15, 총장잔디·버들골은 서도 됨) + 보스 반경,
  자하연 물(JAHA 다각형), 횡단보도, 급경사(9점 높이차 > max(1.8, R×0.32)), 첫 바퀴는 큰길도 피함. 장소 좌표(번개 모임 깃발 자리)에서 최소 8m.
- 보스 반경: midterm/deadline/wifi 4.5, queue 7, shuttle 7.5, storm 6. Roads가 준비되기 전엔 1.5초마다 다시 계산, 준비되면 고정.
- ui.js 지도 표시·quest-nav.js·audio.js는 아직 place(spot)(최대 45m 차이) → __net.bossXZ()로 바꾸면 정확.

## 스킬 (boss-skills.js) — 예고 1.2~1.8초 뒤 판정
| 보스 | 스킬 | 모양 | 효과 |
|---|---|---|---|
| midterm 중간고사 괴물 | 기습 쪽지시험 / F 폭탄 / 상대평가 파동 | 목표 원 r7 / 원 3개 r5 / 보스 원 r13 | 기절1.5+체력−5 / −15 / −6+둔화2.5 |
| deadline 마감 리퍼 | 시계 낫 / 마감 임박 / 밤샘 저주 | 부채꼴 75° 19m / 목표 원 r9 / 보스 원 r14 | −12 / 둔화3.5+−4 / −10 |
| queue 학식 줄 드래곤 | 식판 날리기 / 줄 서세요! / 품절 브레스 | 직선 3.2×34(투사체) / 보스 원 r17 / 부채꼴 55° 23m | −10 / 끌어당김9m+기절0.7 / −14 |
| shuttle 셔틀 대기열 히드라 | 만차 통과 / 경적 / 노선 변경 | 직선 5×42 / 보스 원 r12 / 직선 3개 35° | −15+옆으로 6m / 기절1.5 / −9 |
| storm 과제 폭풍 | 과제 폭우 / 번개 체크 / 과제 더미 | 원 7개 r4.2 / 목표 원 r3.2(번개) / 목표 원 r10 | −8 / −18+기절0.5 / 둔화4 |
| wifi 와이파이 끊김 유령 | 연결 끊김 / 재접속 중… / 핑 폭주 | 목표 원 r9 / 보스 원 r13 / 원 5개 r5 | 혼란(조작 반전+지지직)3.5 / 기절1.2 / −7 |

## 결정적 규칙
- 서버 시각 = __net.worldMin()*60000 − 9h. 주기 = 체력비 >0.66 8s, >0.33 6.5s, 그 밖 5s. slot = floor(시각/주기), 예고 시작 = slot*주기.
- 스킬 = SKILLS[k][hash(boss.id:주기:slot) % n], 목표 = 보스 60m 안 접속자(나 포함, 같은 채널) id 정렬 후 hash(boss.id:t:주기:slot) % 인원, 여러 원 위치는 hash 시드 난수.
- 슬롯 시작 1초 안에 본 화면만 예고를 그림(늦게 온 화면은 다음 슬롯부터).

## 패널티 (내 화면에서 나에게만)
- 체력 P.st 감소, 기절 = 위치 고정(매 프레임 되돌림)+P.mt=null+spdMul×0.001(spdMul||1 때문에 0은 안 됨), 둔화 spdMul×0.5, 혼란 = W↔S·A↔D·조이스틱 반전 + 화면 지지직.
- spdMul은 걸 때의 값에 곱하고, 끝날 때 아직 그 값이면 원래 값으로 복원(직업이 바꾸면 그 값을 새 기준으로).
- 스킬 피해로 체력 0 → 쓰러짐 5초(어두운 화면 "보건소로 실려 갈 뻔…", 공격 불가 net.js hitBoss), 일어나면 체력 20, 2.5초 무적, 이번 보스 보상 −15%/회(최대 −40%, net.js onBossDown이 rewardMul 곱함).
- 영향 없음: 보스 60m 밖, 건물 안, 셔틀·택시 안, 총장 무적 토글(HUD 🛡 버튼). __uiPrefs.calm이면 흔들림 없음·붉은 가장자리·번쩍임 약하게.
- HUD(상단 가운데): 기절·둔화·혼란·회피 콤보, 가방에 회복 아이템(RPGX._ ITEMS slot:"use" st>0)이 있고 체력<70이면 🍙 회복 버튼.
- 회피 콤보: 예고 시작 때 범위 안이었는데 판정 때 벗어나면 +1, 3연속마다 +5 XP(RPG._.xp → Balance), 하루 6번(localStorage gwanak.bossskill.v1).

## API
window.BossSkills = { active(), lastHit(), immune(on?), blocked(), state(), rewardMul(bossId), SKILLS, _plan(slot) }. net.js가 boss-skills.js를 동적으로 붙임(index.html 태그 없음). 테스트 tests/bossskills.js.
