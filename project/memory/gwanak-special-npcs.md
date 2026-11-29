---
name: gwanak-special-npcs
description: 특수 인물 special-npcs.js/json 구조, 출몰 자리 표기, 부탁 종류, 인물 추가법
metadata:
  type: project
  modified: 2026-11-30
---
사용자 2026-11-30: "특수 NPC들 아이디어들도 내서 하나씩 추가해보자", "특수 NPC들 아주 웃기게 만들어줘".

- 파일: special-npcs.js(틀, window.SpecialNPC) + special-npcs.json(인물 자료). index.html에서 jobquests.js 다음 줄. ?snpc=0 끔.
- 인물마다 개그 콘셉트 하나, 친밀도 4단계(fp 0/2/5/9: 하루 첫 방문 +1, 선물 +2, 부탁 완료 +2)로 인사가 진화, react(rain, night, dawn, exam, weekend, role:<신분>) 상황 한마디, about(다른 특수 인물 뒷담, 못 만난 사람이면 수첩 힌트가 열림), 반전 결말(quest.end).
- 출몰 haunts.at: b:동 번호(G.BYDONG), poi:정규식, a:구역 이름, jq:직업 수첩 장소(JobQuests.place, kkal 깔딱고개 등), stop:셔틀 정류장 id, cat:고양이 이름(G.CATS, 따라 움직임). h:[시작,끝) 24 넘으면 새벽, days:[0..6 월~일], wx:"rain"|"dry".
- 부탁 quest.kind: visit(steps 차례로, npcGoes면 인물이 먼저 가서 기다림), pick(rounds 카드 고르기, pass), bet(학식 예언 내기, RPGLife.MENU 점심 (d*3)%len), react(수강신청 반응 속도, Scores.report "snpc.sugang"), ride(Shuttle.status()로 탑승 확인), story(SNUFacts.MORE에서 옛 이야기).
- 보상: 첫 완료 reward{xp,pay,title,cos(cosmetics id),keep(기념품)}, 그 뒤 daily(하루 한 번). Balance.grant("quest","snpc:<id>:…").
- 글자: 자료는 {n, en} 짝을 언어에 맞게 직접 고른다(tx). 코드는 L("한","영"), 숫자 끼우기는 F(L("{0}원 걸기","Bet {0} won"),n). i18ncheck가 special-npcs.json도 본다.
- 몸 개그: 머리 위 이모지(anim bob/spin/shake), 말 걸면 폴짝. 이름표 "⭐ 이름" + tag.
- 수첩: FunHub "⭐ 특수 인물 수첩". 저장 gwanak-snpc-v1 + RPGSave "snpc".
- 테스트: node tests/snpcnode.js(자리, 대사 4단계, 부탁 구조, 보상, 영어 짝, 가운뎃점), 브라우저 tests/snpctest.js.
- 인물 추가: json npcs에 항목 하나 + 필요하면 about을 서로 넣기. 새 부탁 종류만 js를 고친다.
