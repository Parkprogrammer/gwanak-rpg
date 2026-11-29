# 스킬 확장 (rpg-tree.js + skills-ext.js), 2026-11-30

- 스킬트리 8갈래(공부, 몸, 손재주, 말솜씨, 길눈, 요리, 예술, 리더십) 갈래마다 24노드. 0~15는 옛 저장 자리 그대로, 16~19 곁가지(칸 3), 20~23 궁극(Lv 50, 50, 100, 150).
  노드 id는 갈래+번호(food3 등). 줄마다 Lv: 1, 4, 8, 12, 18, 24, 30, 40, 50, 100, 150. 비용: 1,1,1,2,2,2,3,3,4,5,6.
- 효과 종류: p/pp(상시 키), st(능력치), act(전투, rpg-deep와 wild가 Tree.acts()로 씀), ev(사건 선택지), wa(월드 기술, skills-ext ACT id).
- 상시 키 소비처: 옛 키(study, sta, gig, luck, xp, paper, climb)는 Peak.bon. 새 키는 Skills.bon(k) = Tree.bon + 직업 상시 + 버프.
  spd/slope → P.spdMul/P.slopeMul에 곱해서 걸고 되돌림(boss-skills 방식), i_* → items.js perk()에 더함(shops 할인, 제작, 채집, 드랍, 판매, 버스킹),
  k_<종류> → Balance.grant를 런타임에 감싸 경험치 배율(CORE 밖 종류는 k_mini), party → NetWho.partyNear 수(3명까지), g_<솜씨> → rpg-grow fmul 한 줄(Skills.growMul),
  장비 pk.study/pk.talk도 growMul에서 실제로 먹음. food → 식사 수(P.ateMeal) 늘 때 HP, 기력 추가.
- 점수: (최고 Lv−1)+솜씨+명성+이정표(Lv 50 +3, 100 +5, 150 +8)+addSrc − (트리 spent + addSink). 직업 기술 단계(1단계 공짜, 2~5 점수, 단계 4 기술은 2점)는 sink.
  초기화(Tree.reset)는 onReset으로 직업 기술 단계도 지운다.
- 직업 고유 기술: Skills.JOB[role] 셋(직업 단계 0 상시, 2와 4 기술, JobsExt.stageOf). grad는 st:"prs"(전문연구요원 완료) 하나 더. 표에 없는 신분은 주 능력치 기본 셋.
  busker는 상시 하나만, busker.js가 Skills.register("busker",{id,n,i,st,mp,cd,dur,b,h,sp,say,run(lv)})로 넣는다.
- 빠른 칸: Skills.Z.bar 다섯 칸(트리 기술 id 또는 "j:역할:번호"), 키 1~5(카드, 미니게임, 겨루기 중 무시), #sk-bar 버튼. 저장 RPGSave "skills".
- 테스트: node tests/treenode.js (vm, 44항목), 브라우저 tests/skillstest.js.
