---
name: gwanak-peak
description: 고레벨 성장과 엔드게임 rpg-peak.js(window.Peak) 구조, 레벨 곡선 진단과 조정 수치, 다른 모듈과 잇는 곳, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "레벨링 시스템도 좀 더 고레벨을 위한 것도 만들고, 컨텐츠를 보강하자"(퀘스트 팩은 legends 스레드, 돈벌이는 gigs.js).

## 진단 (바꾸기 전)
- need(lv)=60+40lv, balance 곡선 ×1/(1+0.1(Lv−4)), 레벨 상한 없음. 하루(게임일) 성실 플레이 약 700 XP(곡선 전) 가정 시 Lv 10 5일, Lv 20 24일, Lv 30 70일(10주). 500/일이면 Lv 30 97일.
- 특성(PERKS)은 공통 7 + 역할 2라 Lv 10 무렵 바닥나서 레벨업 카드가 버튼 없이 빈 채로 떴다(고침: 안내와 '계속').
- 신분 등급(RANKS)은 Lv 13에서 끝, 꾸미기 해금 Lv 20이 마지막. Lv 20부터 새로 열리는 것 없음.
- 게임 1분 = 실제 10초(×1)라 게임 하루 깨어 있는 시간은 실제 2시간 남짓. '2주'는 게임 14일로 본다.

## 곡선 (2차 조정: 상한 제거)
- need(): Lv≤10 60+40lv, Lv≤40 460+20(lv−10), 그 뒤 1060+6(lv−40). LVCAP=Infinity. balance 곡선 배율은 Lv 30에서 멈춤(CURVE_TO 30). 명성은 Lv 20부터 늘 30%(상한 100% 규칙 없앰). 기존 Lv 40 세이브는 xp 0에서 그대로 이어짐.
- 700 XP/일: Lv 20 14일, 30 32일, 40 56일, 50 84일, 60 113일, 75 159일, 100 245일. 1000/일: 40 39일, 50 59일, 100 171일.
- 레벨 구간 BANDS: 40 3차 전직 + 정상 야간 지역, 50 지하 서고 + 연쇄 보스 전설(4번째 보스 무한 결재 서류 탑) + 고레벨 주간(어려움 2 + 보통 1), 60 옛 시설 유적, 75 지역 전설 모드(층 2배, 적 1.5배), 100 기념 카드와 금빛 도장. 구간 칭호.
- 3차 전직 JOBX[id].n3/t3/p3/o3/q3, Z.adv3[role], 능력치 +2 더. 고난도 지역 RG(summit, tunnel, ruins) deep(id): 하루 한 번, 층마다 문 셋, 마지막 층 지역 보스, X._deep.battle 사용, Z.deep.

## 곡선 (1차 조정)
- rpg.js need(): Lv≤10 60+40lv, 그 뒤 460+20(lv−10). LVCAP=40(RPG._.LVCAP), xp() 루프가 상한에서 멈추고 HUD 'Lv 40 최고'.
- balance.js CURVE_K 0.1 → 0.03.
- 700 XP/일: Lv 10 4일, Lv 20 14일, Lv 30 32일, Lv 40 58일. 500/일: 20 → 20일, 30 → 44일. 1000/일: 20 → 10일, 30 → 22일. (시뮬레이션 /tmp/curve.py 방식: 하루 XP에 곡선 배율을 곱해 누적)

## rpg-peak.js (index.html에서 rpg-grow.js 다음)
- boot는 RPGX._deep, _grow(없으면 약 8초 뒤 포기) 뒤. X.xpMul, luck, staRefund, _.stat, statRows, sideHTML, statusHTML, bcard, levelUp, newDay, start, frame을 감싼다. 0.5초 tick.
- 전직(사용자 추가 '직업 전직 개념도'): 1차 Lv 10 = SPECS[role] 두 갈래(student 수석/마당발, grad 연구/산학, prof 연구중심/교육중심, staff 민원 달인/시설 장인, hiker 지킴이/바위 타기, rider 속도왕/단골왕, cook 손맛/배식 번개, 나머지 _ 현장파/사람파). 2차 Lv 25 = JOBX[id].n2 상위 직업. 갈래를 고르면 전직 시험 Z.jq[role]={stage,id,i,base}: JOBX[id].q1(2단계), q2(3단계), 단계 k go(tgP 장소 도착), do(그 건물 카드 '📜 전직 시험' 버튼), cnt(cV 값 증가). QuestNav '전직 시험'. 끝나면 R.queue로 전직식 카드(칭호 giveTitle, Custom.set으로 차림 o1/o2, '차림은 원래대로' 버튼, Balance quest 200/400xp, 2차는 명성 300). 1차: 상시 p(study, paper, prop, climb, gig, sta, luck, met, guide, lect, desk, fix: 값 증가분 감시로 덧붙임) + 하루 한 번 전문 기술 act. 2차: p2 추가 + cap 능력치 +3(Z.adv[role]). 갈래 바꾸기 200,000원(Cheat.need/cost), 2차는 다시. 진로 전직 CAREER(student→grad, grad→prof, hiker→guard, rider→driver, gosi→alum, exchange→grad): 1차 전직 뒤 Lv 20 또는 2차 전직이면 __rpgid.unlocked에 넣고 Z.career[to], 그 신분증을 처음 켜면 tick에서 Lv 10으로(이미 Lv 10 넘으면 명성 300).
- 명성 Lv 20: R.xpDay 증가분(Balance가 깎은 뒤 값)의 30%, Lv 40에서는 100%(그리고 R.xp=0). 학기마다 +10%(최대 30%). 800점마다 등급, 등급마다 점수 1 → RN 6갈래(sta 1%, luck 0.5%, gig 1%, study 1%, xp 0.5%, morn 아침 체력 2) 갈래마다 10점 상한. 등급 1, 10, 25, 50, 100 칭호. 명성은 캐릭터 전체(신분증 공통).
- 주간 도전: CH 14종, 주(day/7)마다 Balance salt 해시로 3개, 시작 값 base와의 차이. 신분증 갈아 끼우면 chRebase로 차이를 진행에서 뺀다. 하나마다 Balance.grant("quest") 220xp, 20,000원, 명성 150, 메달 1. 셋 다면 명성 300. 레벨 조건은 신분증 최고 Lv(__rpgid.meta.maxLv).
- 연쇄 보스: 중앙도서관 건물 카드, 게임 하루 1번. X._.BOSSES의 seatwar, 내 역할 보스(없으면 midterm), X._deep.BOSS를 X._deep.battle로 이어 싸움. hp×(1+0.1(lv−1))×[0.75,1.05,1.25]×학기, atk×(1+0.02lv)×[1,1.05,1.1]. 사이 '숨 고르기' 체력 +40. 난이도 열림: 보통 Lv 20, 어려움 Lv 28 또는 명성 5, 악몽 Lv 35 또는 명성 15 + 어려움 완주. 보상 battle 종류, 기말 주간(RPGLife.semNow exam2) 1.5배, 주마다 첫 완주 명성 200×난이도. 기록은 총 턴 수.
- 숨은 탐험 EXPS 4코스(night 20~2시 출발 산 쉼터 셋+최고점 150분, dawn 4~6.5시 정문→중도→301동→기숙사 80분, loop 정류장 6곳 100분, vista Explore.VISTA 4곳 7~18시 160분). 걸어서만(셔틀, 탈것, 택시 타면 실패), 게임 분으로 기록(배속과 무관). QuestNav에 다음 지점.
- 위신: Custom.UNLOCK의 crown, cape, medal, wings에 '또는' 조건을 덧붙임(잠그지 않고 더 여는 쪽만). 탈것 도장 SKINS 3종은 Vehicles._D.mesh 재질을 복제해 색과 emissive만 바꾼 재질로 갈아 끼움(도장마다 재질 1개 캐시, 내 화면만). 명예의 벽: Z.hall(치트, 함께하기 표시) + 기기 localStorage gwanak.peak.hall.v1(치트 판은 안 올림, 코스마다 상위 5).
- 새 학기: day ≥ 28×학기 그리고 Lv 10 이상이면 카드(R.queue). 레벨, 전문화, 명성 유지, LEGACY 5종 중 하나(작은 영구 보너스), SEMEV 8장(id pk_*, when 학기≥2)을 RPG._.EVENTS에 넣음.
- 저장 RPGSave.register("peak"). apply는 값 범위를 잘라 넣는다(rank, free, alloc ≤10).
- 테스트: node tests/peaknode.js(vm에 가짜 __g, 22항목: 1차, 2차 전직 시험과 전직식, 효과, 진로 전직, 명성, 상한, 주간 도전, 새 학기, 저장). 브라우저판 tests/peaktest.js는 만들어만 둠(부하 큰 환경에서 부팅이 15분 넘게 걸려 못 돌림).
## 통합 스킬트리 rpg-tree.js(window.Tree, index.html에서 rpg-peak.js 다음)
- 공통 5갈래 BR(study, body, hand, talk, nav) × 16노드 = 80. 틀 TPL: 1→2→3→3→3→2→1→1(마지막), 선행은 '이어진 것 중 하나', 줄마다 Lv 1, 4, 8, 12, 18, 24, 30, 40, 비용 줄 0~2 1점, 3~5 2점, 6~7 3점.
- 직업 트리 jobNodes(): 지금 신분증 전직 갈래에 1, 2, 3차마다 4노드(기본기 상시, 비기 전투, 요령 상시나 회복, 숙련 능력치) = 12, 전직해야 열림. id j_<갈래>_<차>_<a~d>, S.j[role].
- 효과: p → Peak.addBon(Peak.bon에 더함), st → RPGX._.stat, act → rpg-deep SKILLS에 t_<id> 기술 push, D.skills[t_id]에 getter(이번 전투에 썼으면 0: 한 전투에 한 번), ev → 사건 카드 ch getter에 선택지(EVX 5개).
- 점수 = (신분증 최고 Lv − 1) + Grow 솜씨 단계 합 + 명성 등급. 초기화 50,000 + 쓴 점수 × 3,000원. 저장 RPGSave "tree"(apply가 spent를 다시 계산).
- 화면: 카드 안 SVG(W 300, 줄 50), 노드 눌러 선택(document click 위임, 터치 됨), 탭 다섯 갈래/직업/특성(PERKS, 솜씨, 기존 rpg-deep 트리 버튼). HUD.register("tree"), 역할 카드 버튼.
- wild.js 겨루기에는 능력치 노드만 이어짐(그 파일은 안 고침).
- 테스트 node tests/treenode.js(20항목).

## 엔드게임 2차 rpg-endgame.js(window.Endgame, index.html에서 rpg-tree.js 다음)
- 관악 백과 완성도 CODEX 가중치: 몬스터 25, 빛나는 변종 5, 재료 20(Items.S.seen ∩ ItemsData.MAT), 낚시 10, 전설 15, 칭호 10(80 기준), 탐험 지도 10, 건물 도감 5. 없는 모듈은 빼고 평균.
  단계 TIERS 25/50/75/90/100: 칭호, Tree.addSrc 점수 2/3/4/5/6, Custom.UNLOCK medal/cape/crown/wings/halo '또는' 조건, 돈.
- 컬렉션 세트 SETS 9종(Wild.catOf 갈래 전부, 물고기 전부, 희귀 재료 전부, 전설 20, 변종 5): Peak.addBon과 X._.stat.
- 고레벨 의뢰 HQ 16종: Lv 20부터 하루 3(day 해시), 주 5(week 해시), band()=hiLv 40/60/80 경계로 목표 표 g[0..3], 주간은 ×3. 보상 quest 종류 xp 120/300×band, 명성 60/200(Peak.addRn).
- 관악 심연: 301동 건물 카드, Lv 30, 하루 한 번. 층마다 hp×(1+0.12층), 5층마다 보스(지역 보스, AI 조교, 서류 탑), 보스 층 재료(층에 따라 등급), 10층마다 기록 지점(cp). battle 종류 보상.
- 주간 보스: WBOSS 6종, salt|week 해시로 하나, 건물 카드에서 하루 한 번, 주 첫 처치 보상, 최소 턴은 Peak.record.
- 프레스티지: 그 신분증 3차 전직 뒤 spec/adv/adv3/jq를 지우고 Z.pres[role]+1(최대 5), 경험치 +2%/성, 모든 능력치 +1/성.
- 랭킹: send()가 PlayKit.score(없으면 Scores.report)로 바뀐 값만. codex, abyss, hq, wboss(server/rank.js KINDS에 추가함), fame, wkch, exp.*, raid.t*, deep.*, dboss.*. 치트 판은 안 보냄.
  'gwanak:rank' 이벤트 {k,s,top,me}를 받으면(랭킹 클라이언트가 보내야 함) 순위 하락 알림, 주간 3위 안 칭호와 진열장 트로피.
- 휴식 안내: 실제 플레이 90분(60/120/끔, localStorage gwanak.rest.v1)마다 Notify.
- 테스트 node tests/endgamenode.js(18항목).

Related: [[gwanak-grow]] [[gwanak-balance]] [[gwanak-rpg]] [[gwanak-jobs]]
