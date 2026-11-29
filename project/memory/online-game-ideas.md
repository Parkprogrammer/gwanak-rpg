---
name: online-game-ideas
description: 성공한 온라인 게임의 경쟁, 소셜, 리텐션 장치 조사(출처 URL)와 관악 RPG 대학판으로 옮긴 것(cup.js, semester-pass.js, club-league.js, duel.js, world-events.js), 다음 후보
metadata:
  type: project
  modified: 2026-11-29
---
사용자 2026-11-29: "경쟁 요소도 넣고, 재미있는 것을 넣자. 기존 게임을 뛰어넘는 아이디어가 있으면 또 알려줘" / "기존 온라인 게임들 중에 재미 요소를 여기에 대학교 버전으로 더 적용해 보자. 검색 많이 하고, 요소로 넣자".
겹치지 않게 나눈 것: 랭킹, 리더보드(rank 스레드, window.Scores, server/rank.js), 낚시 사진 보물찾기 체육대회 텃밭(fun4), 아이템 드랍 제작 상점(craft, items.js, shops.js), 업적 자랑(brag), 폰 UI(mob), 영어(i18n). 출석과 학기 여정(실제 날짜)은 이미 core-loop.js에 있다.

## 조사 요약 (장치, 왜 재미있나, 출처)
- **팀(진영) 대항, 주 단위 판**: 길드워2 WvW는 서버(지금은 팀)끼리 주 단위 판을 벌이고 점수로 순위가 바뀐다. 개인이 혼자 해도 '우리 편'에 보탠다는 감각이 핵심. 팀 크기 불균형이 큰 문제라 재편성까지 했다. https://wiki.guildwars2.com/wiki/WvW , https://www.guildwars2.com/news/studio-update-world-restructuring-and-the-future-of-world-vs-world
  → 대학판: 단과대 대항전. 단과대 크기 차이가 크므로 **1인당 평균과 참여 인원을 섞어** 점수를 낸다(공대가 늘 이기지 않게).
- **편 고르기 축제(인기+승률 합산)**: 스플래툰 페스는 두 편 중 하나를 고르고, 결과를 득표율과 승률을 가중 합산해 발표한다(예: 득표 + 승률 x6). 작은 편도 이길 수 있게 만든 규칙. https://splatoonwiki.org/wiki/Callie_vs._Marie
  → 대학판: 대항전 점수 = 참여율 점수 + 1인당 활동 점수 가중 합.
- **팀 레이드와 지역 공동체**: 포켓몬 GO 레이드는 낯선 사람을 한자리에 모으고(설문 75%가 낯선 사람과 레이드), 리더가 생기고 외부 채팅으로 약속을 잡는다. https://faculty.washington.edu/aragon/pubs/PoGoRaids_CHI2019.pdf , https://pokemongo.com/news/communityday
  → 대학판: 정해진 시각의 캠퍼스 월드 이벤트(중간고사 폭풍, 수강신청 대란), 단과대별 기여 합산.
- **고정 시간표 월드 보스**: 길드워2는 월드 보스를 모든 맵에서 같은 시각에 시작해 누구나 언제 어디로 갈지 안다(정시, 30분, 15분 단위의 단계별 시간표). https://www.guildwars2.com/en/news/the-megaserver-system-world-bosses-and-events/ , https://wiki.guildwars2.com/wiki/Event_timers
  → 대학판: 공동 보스(:20, :50), 번개 모임(:00, :30)과 겹치지 않게 :10, :40에 월드 이벤트. 한국 시간 기준이라 혼자 하기에서도 같은 시각.
- **배틀패스(무료 트랙)**: 단계마다 작은 보상, 띄엄띄엄 큰 보상, 마지막에 큰 보상. 시즌은 모바일 기준 약 한 달. 일일 과제는 매일 돌아오게, 주간 과제는 늦게 온 사람이 따라잡게. https://www.deconstructoroffun.com/blog/2022/6/4/battle-passes-analysis , https://en.wikipedia.org/wiki/Battle_pass , https://pmplayground.substack.com/p/the-science-behind-battle-passes
  → 대학판: 학기 패스(게임 학기 28일, 50단계, 무료만, 돈 결제 없음). 학기마다 주제.
- **길드(클랜) 전쟁, 공동 성장**: 클랜전 리그, 길드 레벨과 공동 목표 막대, 비동기 공동 레이드는 '각자 시간에 기여하지만 서로 기대는' 구조로 충성도를 만든다. https://www.gamerefinery.com/keep-players-engaged-with-communal-mechanics/ , https://naavik.co/f2p-mobile/building-clan-features/ , https://supercell.com/en/games/clashofclans/blog/news/fpo-clash-of-clans-design-values/
  → 대학판: 동아리 리그(주간), 동아리 레벨, 축제 부스 매출전과 풍산마당 공연전.
- **비동기 PvP, 고스트**: 마리오카트 타임어택 고스트, 리얼 레이싱 3은 친구 기록을 AI 상대로 바꿔 동시에 접속하지 않아도 맞붙는 느낌을 준다. https://www.mariowiki.com/Ghost_(Mario_Kart_series) , https://www.pocketgamer.com/real-racing-3/real-racing-3s-asynchronous-multiplayer-turns-ghosts-into-ai-competitors
  → 대학판: 도전장 코드(레이싱 고스트, 같은 문제 퀴즈, 숨은 탐험 기록)를 메신저로 보내 겨루기. 서버 없이 동작.
- **꾸준함 보상(최고 기록 대신 횟수)**: 스트라바 Local Legend는 90일 동안 그 구간을 가장 많이 달린 사람에게 월계관을 준다. 빠른 사람만 상위에 오르는 문제를 풀려고 만들었다. https://www.bikeradar.com/news/strava-local-legend/
  → 대학판: 대항전 개인 기여는 '하루 상한' 안에서 꾸준히 쌓는 쪽이 유리하게. 다음 후보: 장소 단골(현장 모드).
- **출석, 연속 보상**: 하루 보상은 습관을 만들지만 연속이 끊기면 이탈한다는 반론도 있다. 끊겨도 처음부터가 아니라 한 칸 뒤로가 무난. https://www.gamedeveloper.com/business/the-science-craft-of-designing-daily-rewards-and-why-ftp-games-need-them , https://medium.com/ironsource-levelup/keeping-players-engaged-common-strategies-for-daily-login-by-top-studios-b20d9b595035
  → 이미 core-loop.js 출석. 새로 만들지 않음.
- **실시간 시계와 지연된 만족**: 동물의 숲은 실제 시계로 돌아가 '내일 다시 올 이유'를 만든다. 시간 여행이 재미를 깎는다는 개발자 의견. https://uxdesign.cc/the-value-of-time-in-animal-crossing-14f80dfcde8d , https://www.gamesradar.com/animal-crossing-new-horizons-developers-think-playing-without-time-travels-best-in-the-long-run
- **공동 캔버스(r/place)**: 좁은 자원(몇 분에 한 칸)으로 공동체가 스스로 조직하고 경쟁, 협력한다. https://arxiv.org/abs/2408.13236 , https://theconversation.com/how-r-place-a-massive-and-chaotic-collaborative-art-project-on-reddit-showcased-the-best-and-worst-of-online-spaces-180662
- **기숙사(하우스) 점수**: 해리 포터 호그와트 미스터리의 하우스 점수처럼 개인 행동이 집단 순위로 모인다. https://gamerant.com/harry-potter-hogwarts-mystery-house-points/
- **펫, 동반자**: 펫 수집과 펫 대전(WoW 펫 배틀), 네코 아츠메처럼 돌봐 주면 찾아오는 고리. https://www.gamesradar.com/uk/blizzard-shares-details-pet-battle-system , https://yukaichou.com/gamification-examples/the-pet-companion-design-in-gamification/ , https://en.wikipedia.org/wiki/Neko_Atsume
  → 이번에는 안 만듦(다음 후보).

## 이번에 만든 것 (2026-11-29, comp 스레드)
- cup.js 단과대 대항전(+ server/cup.js), semester-pass.js 학기 패스, club-league.js 동아리 리그, duel.js 도전장, world-events.js 월드 이벤트 타임. 각각의 메모는 [[gwanak-competition]].

## 다음 후보 (구현 안 함)
- 펫(캠퍼스 고양이, 오리, 까치 길들이기): wild.js 도감과 겹치지 않게 '돌봄 + 찾아옴' 고리로.
- 장소 단골(Local Legend식): 현장 모드 도장을 90일 동안 가장 자주 찍은 사람.
- 실제 시간표 레이드: courses.json 실제 강의 시간에 그 건물에서 이벤트.
