---
name: gwanak-competition
description: 경쟁, 참여 고리 모듈 cup.js(단과대 대항전, CompHub 🏆 경쟁 입구, 우승 깃발, 결산 공유 카드, 휴식 안내), server/cup.js, world-events.js, semester-pass.js, club-league.js, duel.js 구조와 수치, 고리, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
사용자 2026-11-29: "경쟁 요소도 넣고 재미있는 것을", "기존 온라인 게임 재미 요소를 대학교 버전으로", 코디네이터 추가 방침 "랭킹을 올리면서 참여를 유도하며 중독적으로, 다만 돈 결제, 확률형 유료, 놓치면 영구 손해 같은 다크 패턴은 금지, 휴식 안내는 끌 수 있게". 조사와 출처는 [[online-game-ideas]]. 위키 wiki/pages/compete.md.

## 파일과 순서 (index.html, shops.js 다음 한 줄)
cup.js(먼저: window.Cup, window.CompHub) → world-events.js → semester-pass.js → club-league.js → duel.js. 모두 __g, __rpg를 기다렸다 부팅, 다른 모듈은 T()로 있으면 쓴다.
vehicles.js에 작은 고리 3개: 레이스 끝 `gwanak:race` 이벤트(detail {course,t,valid,veh,rec}), `Vehicles.setGhost(cid,g)`(다음 레이스에 남의 고스트), `Vehicles.ghostOf(cid)`.

## 랭킹 연결
모두 `Cup.report(kind,v)` → window.Scores.report(kind,v,{unit}) (없으면 'gwanak:score' CustomEvent). 치트(Cheat.used/free), 총장은 안 올림. server/rank.js KINDS에 cup(day 400), pass(day 10), clubp(day 400), duel(day 30), wev(day 600) 추가.

## cup.js 단과대 대항전
- 팀: Persona.me().major.college 또는 G.P.major, 없으면 고르기. COLS 14개(간호, 의대 제외, 자유전공은 학부대학). 주 = 한국 시간 월요일(weekNo, rank.js와 같은 식). 점수가 생긴 주에는 바꾸기 막음(서버도 첫 단과대로 고정).
- 점수: 2초마다 counters() 증가분(xpDay/15, Gigs.S.cnt×4, RPGLife board doneN×6, Legends done×10, Wild.S.win×3, Clubs.C.actN×3, Collect.got×1, 한 번에 크게 뛰면 무시) + Cup.add(pts,src,{ev,quiet}). 하루 CAP 400.
- 서버: __net.on("msg") + __net._send. 30초마다 {t:"cup",c,p≤80,k:가입 동아리,ev}, 2분마다 {t:"cupq"}. 응답 S.srv(15분 안이면 실시간 리그). 서버 없으면 simBoard(재학생 비율 인원, 주마다 hash 기세 0.55~1.45, 1인 하루 150점 기준).
- 팀 점수 = 합계/√인원. 결산: 주가 바뀌면 S.hist[주]={col,pts,src,sim}, 서버 prev가 오면 srv로 덮음. 보상 1위 300xp/3만, 2위 220/2만, 3위 160/1.5만, 그 외 100/8천 × min(1,0.4+기여/1000), Balance.grant("cup"). 1위+기여 200 이상 칭호 '우승 단과대의 기둥', 결산 4번 '대항전 단골'. 칭호는 RPGX._story.S.titles에 넣기만(지금 칭호를 바꾸지 않음).
- 결산 카드: 막대 차오르는 연출, '🖼 그림으로 저장'(600x340 캔버스 → navigator.share 파일 또는 다운로드). 새 주 첫 접속 4초 뒤 자동(웹드라이버 제외). 받지 않은 결산은 계속 남음(손해 없음).
- 깃발: 지난주 우승(서버 prev 또는 로컬 결과), 없으면 지금 선두. BLD 정규식으로 건물, 문 앞 5m. 메시 3개, 천 흔들림(정점 14개), 600m 밖 숨김, 바뀌면 dispose.
- CompHub.add(id,{icon,name,sub,open,badge}): 🏆 경쟁 버튼(#compBtn, #hud .btns라 더보기에 저절로), Panels 있으면 등록. 아래에 휴식 안내 켜기/끄기(S.rest, 실제 플레이 60분마다 Notify).
- 응원하기: 하루 한 번 +10점과 📣 이모트.

## server/cup.js
메시지 cup(연결 20초 간격), cupq(3초). 키 cup:<주> {wk,col:{c:{p,n}},club:{id:{p,n}},ev:{id,col}}, cq:<캐릭터> {wk,d,used,tot,col,clubs,counted}. CUP_DAY 400, CUP_MSG 80, 동아리 id /^[a-z0-9_]{1,16}$/ 최대 300개, ev 회차는 지금 ±1만. 캐릭터 삭제 때 cq 지움. 테스트 tests/cuptest.mjs(16).

## world-events.js
slot = floor((t+KST)/30분), 시작 :10/:40, 6분. 시각은 __net.now()(서버 시계) 있으면 그것. 종류 storm(주변 40~150m 스프라이트 6개, 4.2m 안에 들면 걷음, 12점씩 +28 보너스), reg(수강신청 그리드, 담은 과목 3개), seat(24칸 깜박임 8번). reward(slot,kind,score) 회차당 한 번: Balance "wev" xp 20+1.2점, Cup.add(점수,"event",{ev:slot}), report wev. 2분 전, 시작 때 Notify, 위 가운데 #wev-band(참여 버튼). QuestNav 'wev:storm'.

## semester-pass.js
학기 = floor(dayIdx/28). THEMES 6(fav 과제 종류). 50단계 × 100점. 오늘 3개(주제 120, 나머지 80), 주 3개(250). 과제는 값의 '만든 뒤 증가분'(base). 뒤처지면(단계 < 학기 날짜×1.4) ×1.25. 보상 rewardOf: 20/30/40 꾸미기(megaphone, guitar, jersey, 50 halo도 wrapUnlock으로 열림), 10단계마다 칭호, 50 주제 칭호, 5단계마다 Items 흔한 재료 ×2(없으면 8천 원), 그 밖 xp/돈. Balance "pass". 단계마다 Cup +5, report pass(누계 단계).

## club-league.js
대표 동아리(가입 중 하나). actN 증가 ×15, boothN ×10, 하루 한 번씩 공연전(Pungsan.zone 36m, 박자 8) 부스 매출전(학생회관 30m, 25초 주문). 점수 20+2×결과. 500점마다 레벨(최대 10, Balance "league", 5레벨 칭호). 순위: 서버 Cup.S.srv.club(동아리원 대항전 기여 합) 또는 가상 상대. 점수 절반을 Cup.add("league"), report clubp.

## duel.js
코드 GWD1.<base64url JSON>.<hash36>(실수 걸러 내기용). quiz(seed로 같은 6문제와 보기 순서, QZ 14문항 사실만), race(고스트 p를 차분+36진수로 압축). 받기: 퀴즈는 바로, 레이싱은 탈것 탄 채로 Vehicles.setGhost + startRace, `gwanak:race`로 판정. 승리: Balance "duel" 40xp, Cup +15, report duel. 같은 코드 한 번, 내 이름 코드는 연습. 라이벌 선배 3(quiz 둘, race 하나), 이기면 단계 +1.

## 테스트
node tests/compnode.js(37, vm 가짜 전역), node tests/cuptest.mjs, 브라우저 tests/comptest.js(만들어 둠).

## 남은 일
펫, 장소 단골(Local Legend), 실제 시간표 레이드, 서버 도전장 게시판(코드 대신), 같은 단과대 사람 비교(서버가 단과대별 개인 순위를 주면).

## 거점 쟁탈전 (2026-11-29 2차, 사용자: "과별 공성전, 매점이나 공공 기관 소유권, 참여율이 적으니 맞는 시스템, 아주 어려운 퍼즐로 최고 점수 학과가 차지")
- siege-puzzles.js(globalThis.SiegePuzzles, import/export 없음): **루트와 server/siege-puzzles.js 두 벌, 똑같아야 함**(siegetest가 비교). Pages 배포가 server/를 빼서 둘을 둔다. 고칠 땐 루트를 고치고 `cp siege-puzzles.js server/`.
  종류 seat(7x7 독립 집합, 비트마스크 DP 최적), route(9곳 TSP, Held-Karp), stock(배낭 DP), sudoku(6x6, 12칸 주어짐, 18 제약 비율), lock(4자리 서로 다름, 단서로 유일해까지), quiz(QB 16문항 8개 연쇄 50×연속). 점수 0~1000, 최소 시간 TYPES[].min, 기준선 base(완전 점수 종류는 baseMs), 방어 +25점 또는 시간 ×0.8.
  SITES 16: gate lock, su stock, lib seat, admin sudoku, jaha quiz, budle seat, field route, stop route, dorm stock, jahasik sudoku, eng route, kyu quiz, moa seat, dure lock, gym sudoku, third stock. 혜택 perk money/meal/study/stamina/shuttle.
  라운드 = floor(한국 날짜/3), 시드 = hash("siege:"+rd+":"+id).
- server/siege.js: sg:st {rd, sites:{id:{own,held,by}}, best:{id:{s,ms,n,c}}, hist}, sgc:<id> {d, n:{site:횟수}, st:{site:{at,rd,col}}}. sgs(하루 3번, 단과대는 cup 고정값 우선), sgsub(서버 시각으로 ms, 너무 빠르면 fast, 15분 넘으면 nostart, 점수 재계산), 새 최고면 bcast sgnews. 정산은 다음 메시지 때: 기준선(방어 포함) 넘고 다른 단과대면 소유 이전, held, 소유 거점마다 cup 주간 문서에 120점.
- server/firsts.js: {t:"first"} 인자 없음, 1분 간격. FIRSTS 문턱을 rank recs.a(또는 c.lv)로 판단, sus≥3과 총장 제외, 키 fst, bcast firstnews.
- siege.js(window.Siege): 함께하기면 서버 현황(sg 받은 지 10분 안), 혼자면 로컬 연습 리그(가상 라이벌 rival(rd,id): 기준선보다 조금 낮은 점수, 25% 확률로 빼앗기도 함, 첫 라운드 55% 거점에 무작위 주인). 공략 하루 3번, 연습은 무작위 시드(기록 없음). 퍼즐 UI 6종 카드 안. 보급: 20m 안 E, 게임 하루 한 번, 연속 보유 +20%씩 최대 2배, Balance "siege". 점수/50을 Cup.add, Scores.report("siege.<id>"). 깃발 InstancedMesh 둘(siegePoles, siegeFlags, instanceColor). 지도 SVG, 라운드 결과 카드(공유 그림), 새 라운드 5초 뒤 자동(웹드라이버 제외).
- campus-news.js(window.CampusNews): 10분마다 first, firstnews 알림, 실제 날마다 '어제 캠퍼스 소식' 카드(첫날은 건너뜀, 끌 수 있음, CompHub 🗞️에서 다시 켬). 출처 Siege.S.news(라운드 변화, sgnews), 최초 달성 로그, Cup 순위, SemPass 남은 과제, WorldEv 다음 이벤트.
- 테스트: node tests/siegetest.mjs(42, 서버+퍼즐+최초), node tests/siegenode.js(17), 브라우저 tests/siegetest.js.
