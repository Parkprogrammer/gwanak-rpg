---
name: gwanak-balance
description: 관악 RPG 부정 보상 막기·난이도·경제(balance.js, window.Balance) — 구멍 표, 규칙·수치, API, 서버 보스 패치, 테스트
metadata:
  type: project
  modified: 2026-11-29T15:30:00.000Z
---
Youngjae 2026-11-29: "연타 하는 식으로 게임 보상을 쉽게 해킹할 수 있는데, 혹은 게임이 너무 쉬워. 그런걸 잘 막는 시스템도 고민하자. 게임 설계를 좀 더 심화하는 쓰레드." 설계 문서 전문: project/docs/game-design-balance.md.

## 구조 (balance.js, index.html에서 menus.js 다음 줄)
- 게임 파일을 안 고치고 **상태 값 접근자**로 막는다: `__rpg.xp`(모든 경험치 경로), `__g.P.pay`(돈, 직접 더하기 포함), `P.rep`, `P.st`(소품·대화 맥락일 때만). 늘 때만 gate, 줄 때(지출·레벨업 차감) 통과. `__rpg.xpDay`도 깎인 양으로.
- 건너뜀: RPGSave.apply/load/importFile 감싸기 + 호출 스택에 apply|restore|startRole|begin|reset|v1toV2|importFile, 총장(role president), Balance.pass(fn).
- 맥락: window 캡처 단계에서 `#cacts button`·`#hint` 클릭, E/Space keydown → 토큰(키 = 카드 제목|버튼 문구(숫자 지움)@12m 칸, NPC면 @npc). 버블 단계·setTimeout 0에서 끝. RPG._.xp를 감싸 why를 잠깐 남김. 종류: 카드 머리말 '사건 ·'→event, NPC 대화→talk(퀘스트·공부 등 큰 종류만 예외), 그 밖에 정규식 KIND_RE. 토큰 없는 보상(출석·도감·스탬프 등 자동)은 반복 감소 없이 하루 상한만.
- 저장: ext.balance(RPGSave.register) = {salt, day, used, dr, seedN, spent, living}. 기기 localStorage `gwanak.balance.v1` = {play(실제 플레이 초), lastReset, hud}.
- 영어판(i18n)에서는 문구 정규식이 안 맞아 종류가 talk/misc로 몰릴 수 있음(반복 감소·상한 자체는 키 기준이라 동작).

## 규칙·수치 (Balance.cfg / Balance.caps)
- 반복 감소: (종류,대상) 하루 free번 100%(prop·talk·event 2, study·quest·battle·social·misc 3, work·explore 4, daily 6), 그 뒤 ½씩.
- 하루 소프트 상한 XP: prop 60, talk 140, event 160, quest 420, study 320, work 380, explore 520, battle 300, social 200, daily 300, misc 260(돈·인맥 별도). 넘으면 20%, 2배 넘으면 5%. 80%·100%에서 토스트.
- 연타: 같은 키 0.9초 미만 0, 8초에 보상 10번 → 4초 0 + "🐢 천천히". E/Space/F keydown.repeat 무시.
- 배속·잠자기: 하루 바뀔 때 회복 비율 = 지난 회복 뒤 실제 초/480(최대 1).
- 시드: 토큰 동안 Math.random = 시드(소금|날짜|키|오늘 n번째) → 저장 되돌려 다시 굴리기 무력화.
- 곡선: 첫 60분·Lv≤4 ×1, 그 뒤 ×1/(1+k(Lv−4)), Lv 30에서 멈춤. k는 0.1→0.03(11-29)→0.02(11-30, balance-audit.md).
- 피로: 체력<10이면 study·work·prop·explore ×0.6. 첫 60분: 상한 ×1.5, free+1.
- 생활비: 게임 이틀째(dayIdx≥1)부터 아침마다 학부 6,000·대학원 5,000·고시 7,000·라이더 4,000·교직원/기사/조리/지킴이 3,000·등산객 2,000·교수/고양이/오리/동문/견학/주민 0. 모자라면 0원+체력 −10.
- HUD `#bal-chip`(오른쪽 아래, 휴대폰은 오른쪽 위) "🎯 오늘 보상 n%", 누르면 종류별 막대. ui-clean·pr-open·smash에서 숨김.

## API
`Balance.gate(kind,target,amount,cur)`, `grant(kind,target,{xp,money,rep,why})`(깎고 지급, 이중 차감 없음 — 새 모듈은 이걸로), `today()`, `caps`, `cfg`, `seed(key)`, `pass(fn)`, `stats()`{req,got,spent}, `log`, `_reset({play,lastReset})`(테스트).

## 구멍 상위 (자세한 표는 설계 문서 1절)
fun 등산로 '입구에서 사진만' 무비용 무한 XP / index E·Space 자동 반복 / npc-mind 손편지 0원·교수 선물 환불로 무한 호감 / npc-mind 대화 "고마워"·AI affinity 메시지마다 / rpg-more 고양이 애교 같은 NPC 무한 / snupi 텔레오퍼레이션 '한 번 더' / 서버 보스 피해 클라이언트 계산·연결별 간격 / 서버 save 레벨 그대로 신뢰 / fun 파라솔·자하연 공짜 체력+XP / Math.random 저장 되돌리기.

## 서버 보스 패치 (tests/balance-server-patch.js, 코디네이터 적용)
피해 서버 계산 4+min(Lv,30)/3+hash%5, 캐릭터별 450ms, BOSS_XZ 60m, 여럿이면 1인 몫 25%, save 레벨 은행(4분에 1, 최대 5). 시뮬레이션 조작자 몫 95%→50%. net.js 클라이언트 간격도 300→450.
Related: [[gwanak-rpg]] [[gwanak-multiplayer]] [[gwanak-3d-assets]] [[npc-mind-module]]

## 테스트 (2026-11-29)
- 빠른 스모크(main 워크트리, 사용자 "테스트 아주 간단하게"): 등산로 '입구에서 사진만' E+클릭 40연타 → 3 XP(전에는 120), 서로 다른 정상 보상 35/35 그대로, 세이브 ext.balance 왕복·불러오기 때 XP·돈 안 깎임, HUD "🎯 오늘 보상 n%", 페이지 오류 없음. 첫 판에 칭호 보상이 같이 붙어 XP 합계가 흔들릴 수 있으니 Balance.log로 확인할 것.
- node: 서버 보스 시뮬레이션 `SERVER_ONLY=1 NODE_PATH=/opt/node22/lib/node_modules node tests/balancetest.js` → 지금 조작자 몫 95%, 패치 50%, Lv999→4.
- 전체 시나리오(정상 1게임일·잠자기 반복·고양이 애교·시드 고정·E 누르고 있기)는 tests/balancetest.js에 있으나 아직 한 번도 끝까지 안 돌림: `cd /home/claude/gwanak-rpg && NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/balancetest.js /tmp/bal`. 상한 수치(CAPS)는 이 측정으로 다시 맞출 것.
