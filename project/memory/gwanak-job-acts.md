---
name: gwanak-job-acts
description: 직업 몸짓 줄(job-acts.js): 대화창 위 직업 행동, 신분마다 고유 몸짓, 열린 직업 기술 버튼, 채팅 / 명령
---
# 직업 몸짓 줄 (2026-11-30)

사용자: "캐릭터들의 스킬같은게 대화창 근처에 있으면 좋겠는데, 풍수사나 오리나 암튼 직업들의 특별한 스킬이 모션이나 대화방 스킬 형태로 있으면 좋을듯".

- 자리: #net-box 안 #net-input 바로 위(.ja-bar.nb). 휴대폰(body.phone)은 #net-box 줄을 숨기고 채팅 시트 #ph-chat의 .in 위(.ja-bar.ph). body.ui-clean이면 숨김.
- 버튼 순서: 직업 행동(jobquests.json rp.act, JobQuests.doAct) | 이 파일 SIG[role]의 몸짓 2~3개 | 열린 직업 고유 기술(Skills.jobList, 상시는 뺌, Skills.use, 남은 초는 Skills.cdLeft) | 💬(몸짓을 근처 채팅에도 올리기, 저장).
- 몸짓: MP, 대기 없음(같은 몸짓 6초). 자세 23가지는 이 파일 pose()가 emote-wheel.js와 같은 rig(aL aR lL lR)로 직접 움직이고, 움직이면 멈춘다. 시작할 때 Emote.stop().
  바닥 무늬는 메시 하나(RingGeometry, 모양 ring/octa/hex/sq). 풍수사는 팔각.
- 특수: 풍수사 나침반(myeongdang) = 둘레 8방향 18m 높이로 오르막 쪽 + 자리마다 정해진 기운 점수(같은 자리는 같은 점수). 오리 자하연 안부(robo) = RoboDuck.state==="on"이면 RoboDuck.call("both").
- 채팅: 입력칸에 / 를 치면 목록(#ja-sug), Enter로 "/이름 일부" = 몸짓 + __net.say(행동 한 줄, "near"). net.js와 ui-phone.js의 Enter보다 먼저 받으려고 상자(#net-box, #ph-chat)에 capture 리스너.
  접속 중이면 __net.emote(아이콘). 서버가 이모트를 4글자로 자르고 ZWJ를 지우므로 아이콘은 ZWJ 없는 이모지만(테스트가 확인).
- 보상: 근처 NPC 대답(rp.npc) 하루 3번까지 social 4 XP. 칭호 ja_30 "몸으로 말하는 사람"(30번).
- 새 신분을 넣으면 SIG에 몸짓 2개 이상(L("한국어","English") 꼴), 테스트가 jobquests.json 신분 목록과 맞춰 본다.
- 저장 localStorage gwanak-jobacts-v1. ?jobacts=0 끄기. 테스트: node tests/jobactstest.js(가짜 화면에서 몸짓, / 명령, 나침반, 로봇 오리).
Related: [[gwanak-skills]] [[gwanak-jobs]] [[gwanak-robo-duck]]
