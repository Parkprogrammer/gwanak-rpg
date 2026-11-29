---
name: gwanak-proven-fun
description: 호평 재미 장치 4종(몸짓 휠 emote-wheel.js, 시 한 줄 벤치 bench-poem.js, 기숙사 방 dorm-room.js, 축제 달력 festival-days.js)과 입구 fun-hub.js — 고른 이유, API, 보상 규칙, 겹침 경계
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "이런 류의 게임에 들어가는 재미 요소가 있고, 굉장히 호평의 적용하기 좋은 요소가 있다면 적용해줄래?" → 조사, 순위 project/docs/proven-fun.md(출처 링크), 위키 wiki/pages/proven-fun.md, 테스트 tests/provenfun.js(?fest=leaf, 스크린샷 pf-emote/bench/dorm/fest).

- index.html 맨 끝(core-loop.js 다음)에 5줄: fun-hub → emote-wheel → bench-poem → dorm-room → festival-days.
- 패턴만 빌림(쓰시마 하이쿠→시 한 줄 벤치, 스타듀 축제→축제 달력, 동숲 하우징, 평가→기숙사 방, 사감 점검, Sky/메이플 몸짓, 앉기→몸짓 휠). 다른 게임 이름, 문구는 게임 안에 없음.
- 보류: 인연 랭크(npc-mind 관계 단계, rpg-life 하트와 겹침, 이야기 장 콘텐츠가 큼), 서버 공동 목표(world.js 필요, 설계는 문서 7절), 줍기 수집(collect.js와 겹쳐 축제 '받기' 미니게임으로 흡수), 사진 과제(tour.js).
- fun-hub.js(window.FunHub {add(id,{label,sub,fn,badge}),open,notify}): HUD '🎐 놀거리' 버튼 하나. window.Panels.register가 생기면 2초마다(1분) 확인해 옮겨 붙고 버튼 제거. notify는 Notify.push / Notify() / __g.toast 순.
- emote-wheel.js(window.Emote {open,play,pose,stop,sitting,S,LIST}): Z 키, 😀. 자세는 assets.js 리그(userData.rig lL/lR/aL/aR)를 몸짓 중에만 rAF로 덮어씀(assets tick 다음 실행 → 다음 렌더에 반영). 끝나면 aL.z=-0.08/aR.z=0.08로 복원. 움직이면(6cm) 끝. NPC 7m 반응은 G.say. 보상 NPC당 실제 하루 1번 Balance.grant("social","emote:<id>",{xp:4}). 접속 중이면 __net.emote(이모지)(1.2초 쿨다운).
- bench-poem.js(window.BenchPoem {S,SPOTS,sit,book,near}): 9곳(자리 기준점 → nearestNode → 기준점 쪽 2m, 건물이면 노드). InstancedMesh 1개 'benchPoem'. RPGX.interact/hint 바깥 감싸기(explore와 같은 방식). 처음 xp40/그 뒤 하루 1번 xp10(explore), 체력 +8 하루 3번(Balance.gate st + pass). 전부면 DormRoom.give("poemframe"). Explore를 4초 기다린 뒤 만든다(전망 포인트).
- dorm-room.js(window.DormRoom {open,close,give,has,score,code,view,parse,CAT,inspect}): 2D 등각 캔버스(8×7, 벽 15칸: 0~7 왼벽, 8~14 오른벽). 앞 모서리(7,6)는 문 칸이라 가구 금지. 입구: U 키, 기숙사 건물 카드 버튼(RPGX.bcard 감싸기, E 키는 건물 들어가기 그대로), FunHub. 택배(일일 선물, 15분 주문 도착)는 기숙사 안이거나 문 40m 안. 사감 점검 주 1회 Balance.grant("daily","dorm:inspect"). 방 코드 "GR1."+base64(JSON; 가구는 CAT 키 순번 — **CAT 순서를 바꾸면 옛 코드가 틀어지니 새 가구는 맨 뒤에 추가**).
- festival-days.js(window.Festival {FEST,active,next,open,calendar,play,site}): 실제 KST 날짜 10회(1/1 새해 소원 매듭, 3/2 새내기, 4/6 벚꽃, 5/19 봄 축제, 7/20 수박 나눔, 9/22 가을 축제, 10/13 개교기념 등불(기념 톤), 10/30 단풍, 12/7 기말 야식, 12/22 눈사람). 기간에만 표식(메시 3), QuestNav 목표. 미니게임 catch/timing/memory는 카드 안, 게임 중 키(Space/화살표/A/D/E)를 캡처 단계에서 막음. 하루 첫 판만 Balance.grant("event","fest:<id>")+토큰, 기념품 그해 1번(토큰 2~3).
- 키 나눠 쓰기: window.KeyOwners={z:"emote",u:"dorm"}를 비어 있을 때만 차지하고, 누를 때마다 주인인지 본다. UI 스레드의 휠 메뉴가 Z나 U를 쓰려면 KeyOwners.z/u를 자기 이름으로 덮으면 우리 쪽은 손 뗀다(버튼과 놀거리로는 계속 열림). 2026-11-29 main 기준 Z, U를 쓰는 곳은 없었다. 숫자 1~8은 몸짓 휠이 열려 있을 때만 가로챈다.
- 저장: gwanak-emote-v1 / gwanak-poem-v1 / gwanak-dorm-v1 / gwanak-fest-v1 + RPGSave.register emote/poem/dorm/fest.
- 남은 일: 서버 공동 목표, 인연 이야기 장, 멀티 이웃 방, i18n 사전, menus.js 게임 메뉴 탭(지금은 FunHub만).
Related: [[gwanak-balance]] [[gwanak-core-loop]] [[gwanak-clubs]] [[gwanak-explore]]
