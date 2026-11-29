---
name: gwanak-clubs
description: 동아리 시스템 clubs.js·clubs-data.js 구조, API, 훅, 저장, 진행 상황(1차: 소개제 가입·겸업·동방·스킬·낭만·연감 1~2장·크로스오버 5개)
metadata:
  type: project
  modified: 2026-11-29T15:00:00.000Z
---
Youngjae 요청(2026-11-29): "동아리 내용이 잘 병합됐나 걱정이네, 컨텐츠를 점점 강화해나가자". 그전 main에는 전설 6집(legends/p06 동아리방과 캠퍼스 밈)만 있고 시스템은 없었다. 기획 원본은 claude.ai 프로젝트 문서 `claude/학생플레이-동아리-확장-소스북.md`.

- 파일: `clubs-data.js`(window.CLUB_DATA: CATS, RANKS, CLUBS 34곳{id,n 실명,a 가명,e,cat,at,legend,mg,q,pas{n,d,fx},act{n,d,fx}}, DECO 9종, ROOMLV, YEARBOOK 5장(1~2장 구현, 3~5장 soon), CROSS(C1·C3·C5·C6·C8), CROSS_SOON, WORDS, ITEMS) + `clubs.js`(window.Clubs). index.html에는 npc-board.js 바로 앞 한 줄.
- 연결: rpg-life.js와 같은 방식으로 window.RPGX 체인(boot에서 X._life를 최대 6초 기다림). 쓰는 고리: xpMul·staRefund·luck(패시브·버프), start, newDay(디버프·매일 패시브·소개제 알림·학기말 엔딩), bcard(학관: 부스·동연 사무실·동방, rpg.js 옛 '동아리 둘러보기'/'활동' 버튼 제거), hint/interact(E: 바깥 장소 퀘스트), storyTalk(arch club NPC → 동아리 이야기·가입), frame(버프 만료·소개제 천막 3D·퀘스트 재동기), sideHTML, statusHTML. 업적 칭호 5개를 X._more.TITLES에 추가. 아이템 5개 X._.ITEMS.
- 상태 C: joined(최대 3), pts(동아리별 점수 → 직급 신입/부원30/임원90/회장200), room{deco}, roman(0~100), stamps, boothN, actN, cool(스킬 하루 1번), buffs, day{d,act,hrs,booth}, debuff, yb{ch,done,pages}, cross{id:{s,t0,words,score,win}}, crossDone, crossWin, endSeen, fairSeen, log. 저장 `RPGSave.register("clubs")` → ext.clubs. 가명 모드는 localStorage `gwanak-clubs-alias`(세이브와 별개).
- 규칙: 소개제 = Mind.eventToday().id==="fair" 또는 dayIdx%112<=13(부스 무제한, 학관 앞 천막 6개), 그 밖엔 상설 부스 하루 2곳. 부스 미니게임 timing/memory/quiz(카드 안), `window.__clubAuto=true/false`면 즉시 결과(테스트용). 동방 활동은 학생회관 안에서 동아리당 하루 1번(1시간). 동방 상주: 전날 동방 3시간(게임기 있으면 2시간) 이상이면 학생 학점 −0.03(서예회·다담 패시브로 감면). 엔딩: 학점 3.3+·낭만 60+ 트루, 학점만 배드, 낭만만 낭만 엔딩(dayIdx%112===110에 카드).
- API: Clubs.open(list|yearbook|cross|fair|office|hub), join(id), leave(id), activity(id,b), useSkill(id), buyDeco(id,did), booth(id), fairOn(), addRoman(n), ending(), ybStep/ybDone/ybCheck, startCross(id)/crossRun(id)/crossStep(id), hereTasks(b), place(key), warp(key), setAlias(bool), nm(id), collect/apply.
- 콘텐츠 원칙: 사실로 쓴 건 야구부 1977 창단·199연패 끝 2004 첫 승·2024 두 번째 승뿐(끈기로, 조롱 금지). 뜻이 불확실한 동아리(HOBAS, SUB)는 "선배마다 다르게 설명한다"로 얼버무림. 가사·실존 인물·정치·사고 소재 없음. 가명은 legends/p06과 맞춤(하나로=발사대, 관악로켓단=관악로케트극단).
- 테스트: `tests/clubtest.js`(데이터, 겸업 제한, 활동, 연감 1장, 학관 버튼, 스킬, C5, 가명, 동방 상주, 저장 왕복).
- 남은 일(다음 차수): 연감 3장 뉴웨이브 5·4장 동방 대이동 퍼즐·5장 80주년 대축제 합동 무대, 크로스오버 C2·C4·C7·C9~C14, 동아리 주점 타이쿤(축제 주간), 동연 간사 실제 NPC(지금은 학관 카드 대화), 가등록→정동아리 승급(내 동아리 만들기), 동방 3D 내부, 메뉴(GameMenu) 탭, 영어 번역, 서버 공동 동아리(멀티 부원).
Related: [[gwanak-rpg]] [[gwanak-legends-module]]
