---
name: gwanak-vitals
description: HP, MP, 쓰러짐과 랜덤 리스폰, 상태판 세 줄 바, 캐릭터 정보 창 vitals.js(window.Vitals) 수치와 고리
metadata:
  type: project
  modified: 2026-11-29
---
사용자 2026-11-29: "HP가 있고, 죽으면 랜덤 리스폰 된다거나 그런 시스템도 넣어" → "HP랑 MP, Stamina 바를 넣자. RPG 컨셉도 좀 더 강화하도록 하자."

## 수치
- HP 최대 = 100 + 3×(Lv−1, 120까지) + 3×체력 능력치(장비, 스킬트리 포함) + 4×몸 솜씨. MP 최대 = 40 + 4×지능 + 3×공부 솜씨 + (Lv−1, 120까지). 기력은 기존 P.st 그대로.
- 자연 회복: HP는 마지막 피해 8초 뒤 2분 반에 가득(버들골 3배, 건물 안 1.5배, 녹초 0, 피곤 0.5, 상쾌 1.5, 카페인 과다 0). MP는 4분에 가득(도서관 4배, 명상 3배, 전투 중 0.3).
- 피해: 겨루기 빨간 원 = 기세 피해의 절반, 기세 0이면 HP −8. 공동 보스 fx.dmg 그대로(0이면 KO 횟수에 넣어 보상 감소). 카드 전투(rpg-deep, rpg-world)는 상대 피해의 40%, 1에서 멈춤(soft). 탈것 벽 충돌 시속 12km(10m/s) 넘으면 (v−8)×1.5, 최대 30(레이싱 45). 낙차 4.5m 넘게 한 프레임 = (낙차−4)×7, 최대 60. 해발 230m 위 기력 0 오르막 1초에 2. 녹초면 15초에 1, 절반까지.
- 피해 없음: 역할 시작 전, 건물 안, 셔틀, 택시, 튜토리얼 on, 총장 무적, 깨어난 뒤 15초.
- 쓰러짐: 3초 연출 뒤 리스폰 후보(정류장 전부, 도서관, 기숙사 입구, 학생회관 보건진료소, 강의동 14곳쯤, 버들골)에서 거리 exp(−d/450), 저레벨(Lv 6 미만)은 학생회관 가까울수록, 40m 안 제외로 뽑는다. HP 50%(보건진료소 100%), 기력 30 이상. 관악페이 3%(최대 3,000원), 치트면 없음.
- MP 쓰기: 겨루기 필살기 15(쿨다운 12초, 판당 한 번 제한 없앰), 스킬트리 전투 기술 노드 비용(겨루기 쿨다운 6초, 카드 전투에서는 한 번 제한 대신 MP), 전직 전문 기술 20.
- 보건진료소: 학생회관(63동) 3층이 실제 위치(학과 공지 "63동 학생회관 3층 보건진료소"). 2,000원, 20분.

## 고리
- 다른 파일은 한 줄씩만: wild.js foeHit/signature/treeUse, boss-skills.js apply, rpg-deep/rpg-world 상대 차례, rpg-world useItem(Vitals.item), vehicles.js 벽 충돌(Vitals.crash), rpg-tree.js Tree.acts(), rpg-peak.js useAct, ui-polish.js #hx-line(Vitals.lineHTML).
- 아이템 hp, mp 값: rpg-world ITEMS(아메리카노, 삼각김밥, 초코파이, 에너지 드링크), legends/p20 명물(데자와 등). 없으면 st의 절반이 HP.
- 식사는 P.ateMeal 개수, 잠과 공부는 같은 건물 안에서 게임 시간이 30분 넘게 뛴 것으로 알아챈다.
- 함께하기: 쓰러지면 기존 emote 메시지로 😵만. 서버 프로토콜은 그대로.
- 저장 RPGSave ext.vitals {hp,mp,faints,caf,lastWake}. 테스트 tests/vitalstest.js(Playwright, 아직 안 돌림).

## 구슬 (orbs.js, 2026-11-30)
- 사용자 "그리고 HP, MP, Stamina 구슬을 만들어서 RPG 요소 넣어".
- 구슬 게이지: 캔버스 2D, 초당 30번(낮음, 움직임 줄이기면 12번). 데스크톱은 #hx-bar(겨루기 중 #wl-bar) 왼쪽에 기력+HP, 오른쪽에 MP, 대화 카드와 겹치면 숨김, 폭 560px 미만이면 숨김.
  휴대폰은 #hx-line 안 작은 구슬 셋(Vitals.lineHTML이 .vt-orbslot을 내주고 lineKey는 "orb"로 고정). 설정 '화면'의 「체력 표시」 구슬/바, localStorage "gwanak.orbs.v1".
- 월드 구슬: 겨루기 승리 2~3, 카드 전투 승리 2, 공동 보스(내가 참여한 bossDown) 4, 사건 35%, 빛알 25%. 빨강 HP 10%, 파랑 MP 12%, 초록 기력 15. 7m 안이면 빨려 옴, 90초, 동시 24개.
- 회복 샘: 약수정, 파고다쉼터, 정자(campus.json poi), 학식 건물 앞 6, 도서관 입구 3, 버들골, 자하연. 게임 시간이 다음 시로 넘어가면 다시 참, 작은 구슬의 2.5배.
- 하루 상한: balance.js CAPS.orb {st:400}. Balance.gate("orb",kind,%, "st"). 저장 RPGSave ext.orbs {spr}.
