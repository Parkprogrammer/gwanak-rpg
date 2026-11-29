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
