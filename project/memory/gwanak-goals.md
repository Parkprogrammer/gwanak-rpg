---
name: gwanak-goals
description: 목표 수첩 rpg-goals.js 구조, 과제 정의 형식, 집계 출처, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "직업별 재미있게 목표도 많이 만들고 시스템도 심화." → rpg-goals.js (rpg-ids.js 다음 로드).

- window.RPGGoals {book(role), overview(), stars(role), rank(role), state}, RPGX._goals, window.__rpgz = Z(저장 상태, RPGSave progress.goals).
- GOALS[role] = C(id, 이름, 설명, 값 함수, [동,은,금], 단위, 하루치) 8개씩. 하루치가 0보다 크면 오늘의 의뢰 후보.
- 값 출처: rpg.js R.cnt/R.s/R.stamps/R.climb(신분증마다 따로), rpg-more __rpgm(기사·고양이), rpg-jobs __rpgj(라이더·지킴이·오리), rpg-ids __rpgid.s[role](새 신분 7종), 여기서 세는 tr(role) {walk,talks,night,earn,days,ride}.
- 오르내리는 값(학점·멘탈·강의평가·정확도 등)은 peak()로 최고값을 기억해서 별이 사라지지 않는다.
- 숙련도: ★6 숙련(그 신분 xp +5%), ★12 달인(체력 환급 +0.1, 날마다 3,000원), ★18 명인(칭호, 모든 신분 xp +2%). 겸직 콤보(둘 다 숙련 이상)마다 xp +2%.
- 주간 목표 다음 단계는 R.weekDone(첫 주 결산) 뒤에만 오른다. 결산 등급이 goalsDone으로 계산돼서 그 전에 목표치를 올리면 등급이 깎인다.
- 걸음은 한 번에 30m 넘게 움직이면 세지 않는다(건물 출입·불러오기). 수입은 start/apply 직후 1.5초 동안 세지 않는다.
- 테스트: NO_ASSETS=1 node tests/run.js tests/goalstest.js /tmp/out (10/10).
- 다음 후보: 과제 달성 연출(카드·사운드), 신분별 고유 숙련 특전, 멀티 순위표에 ★ 표시, 영어 번역.
Related: [[gwanak-jobs]] [[gwanak-rpg]]
