---
name: gwanak-jobs
description: 신분 시스템 rpg-ids.js(정문 검문·지갑·해금·새 신분 7종) 구조, rpg-jobs.js와의 관계, 테스트 방법
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "입학하면 새내기만 된다. 직업 설정을 재미있게, 교수·교직원·등산객 등 여러 직업을 추가하고 고도화해서 구현." 설계는 claude.ai 프로젝트 문서 「직업-시스템-설계」.

- 원인: net.js 로비가 역할 카드 위에 떠서 역할을 못 고른 채 입학 → 카드가 닫히면 rpg.js가 자동으로 새내기를 시작. 고침: 입학 화면에 신분 칩(RPGJobs.list) 추가, 입학 때 RPGJobs.begin(role).
- rpg-ids.js (rpg-jobs.js 다음, npc-mind.js 앞에 로드): window.RPGJobs {list,current,started,begin,wallet,gate,rings,state}, RPGX._ids {J,CAT,JOB,...}, window.__rpgid = J(저장 상태). 다른 스레드의 rpg-jobs.js(라이더·지킴이·오리, RPGX._jobs, window.__rpgj)와 같은 날 따로 만들어져 합쳤다: 그 세 직업의 놀이는 rpg-jobs.js 것을 쓰고 rpg-ids.js는 정문 검문·지갑·해금·능력치·1면 문구만 얹는다. rpg-jobs.js는 __g를 기다렸다 붙어서 첫 화면은 라이더가 등록될 때까지 0.2초마다 다시 그린다.
- 첫 화면: RPGX.picker를 체인해 정문 검문 카드(#roleGrid, button[data-role] 열린 신분 / [data-lock] 잠긴 신분). RPG._.rolePicker도 gate로 바꿈.
- 신분 17종: 열린 6(student grad prof staff hiker rider) + 해금 8(guard driver cook exchange gosi alum visitor resident) + 히든 3(cat duck pungsu). president(총장)는 디버그 역할이라 목록에 없다. ?jobs=all 이면 전부 열림. ?role=x 바로 시작은 그대로.
- 해금: guard 밤 10시 버들골 / driver 셔틀 5번 / cook 학식 8번 / exchange 아는 사람 12명 / gosi 도서관 180분 / alum 어느 신분 Lv 4(또는 졸업 갈림길) / visitor 관광객 대화 3번 / resident 등산객 스탬프 3개 / cat 고양이 3마리 / duck 자하연 5번 들르기 / pungsu 봉인의 고리 5개.
- 지갑: begin(role)이 지금 신분을 snap()해 J.wallet에 넣고 startRole 뒤 대상 신분 스냅을 되돌린다. 신분별: lv·xp·perks·R.s·R.cnt·stamps·stats·skills. 공유: 돈·가방·칭호·도감·부탁.
- 새 신분 추가: NEWROLES(목표) + CAT(물건·해금) + JOB[id]{start,tick,bcard,talk,minute,newDay,tip,rows,goal,intro} + RANKS/BASE/HEADS/SIG/LOOK/SCHED/GREET, net.js ROLE_NAME·defaultSched, server/world.js ROLES·SID_HEAD.
- 다른 파일 손댄 곳: index.html(P.slopeMul 고리, script), rpg.js(heads 대체 문구, goalVal 내보내기, 주간 결산 버튼), rpg-deep.js(save/load가 window.RPGSave.collect/apply 사용), 겉모습은 ASSETS.ROLE_LOOK에 등록, menus.js(목표 값, 시작 화면 문구), net.js(입학 신분 칩), server/world.js(역할 목록).
- 주의: RPG.minute는 npc-mind가 Proxy로 합성하므로 감싸면 무한 재귀. 분 단위 일은 frame 체인에서 처리한다. 카드가 떠 있으면 도착 판정(idle)을 미룬다.
- 테스트: NO_ASSETS=1 node tests/run.js tests/jobstest.js /tmp/out (19/19), tests/jobtest.js(rpg-jobs.js 쪽, ?jobs=all과 2단계 고르기로 맞춤, 에셋 필요), tests/enrolltest.js(로컬 서버 STATIC은 절대 경로). 클라우드 소프트웨어 GL은 부팅만 1~2분이라 waitForFunction 제한을 300초로 늘렸다.
- 다음 후보: 플레이어 간 신분 상호작용(과제·배달·공문), 새 신분 전용 전설 팩, 풍수사 메인 퀘스트, 탈것·강아지 3D 모델.
Related: [[gwanak-rpg]] [[gwanak-multiplayer]]

## 직업 이야기와 직업 수첩 (jobquests.js, 2026-11-30)
사용자 "각 직업들이 퀘스트가 재밌게 잘 구성해보자", 이어서 "레벨업 하는 방식이 조금씩 다르게, 깨알같은 롤플레이도".
- 자료 jobquests.json(37신분, 게임이 뜬 뒤 쉬는 틈에 fetch). 신분마다 steps 4~5걸음(st=필요 단계, go/cnt, 선택지 c와 깃발 f, 교차 장면 x), daily 2~3(wk=주간), title, cos(옷장 id), end/ev, grow(how, src), rp(hi, act, npc, re, morn). 영어는 각 항목 en.
- 전직 연결: hookLadder가 JobsExt.LAD[role].s[N-1][1]에 "📒 이야기 k걸음"과 "🌱 직업 숙련 Lv JLV[N]"(2,4,7,10) 조건을 더한다.
- 직업 숙련: grow.src의 값이 늘어난 만큼(역할 바꾼 직후, 한 번에 400 넘게 뛴 값은 무시). still=밖에서 가만히 머문 분. 일반 경험치는 Balance.grant 그대로.
- 기념품: KEEP(jq_<role>, 장신구)을 RPGX._.ITEMS에 등록. 저장 RPGSave "jobquests".
- 검사: node tests/jobquestscheck.js(자료), tests/jobqueststest.js(브라우저). 새 신분을 넣으면 jobquests.json에 이야기와 KEEP 한 줄을 같이 넣어야 검사가 통과한다.
