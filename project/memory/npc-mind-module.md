---
name: npc-mind-module
description: Where the 3D campus game's living-NPC system lives (npc-mind.js, npc-board.js), how it hooks in, and its content rules
metadata:
  type: project
  modified: 2026-11-29T00:39:44.420Z
---

Living NPCs for the 3D campus RPG (/mnt/project-files/prototype3d/), added 2026-11-29:
- npc-mind.js: per-NPC memory, affinity/fear, style, daily goals from real timetable, rumors that spread and mutate, campus calendar (개강 day0-4, 동아리 박람회 7-11, 중간 47-53, 봄 축제 72-74, 기말 103-109 from 2026-03-02), rain (~28%/day, emits window "gwanak:weather"), smash witnesses, localStorage save (gwanak.mind.v1). Hooks via window.RPG Proxy (talkOpen/minute/chatter/witness/init) — same composition pattern as tour.js.
- Optional Claude dialogue: user pastes their own API key in "AI 대화 설정" (localStorage gwanak.claudeKey); SDK bundled at vendor/anthropic-sdk.js (@anthropic-ai/sdk 1.7.0, esbuild IIFE). Default model claude-opus-5-5, effort low, structured JSON output, fallbacks "default". Without a key, scripted replies.
- npc-board.js: "관악당 베스트" posts/comments, original writing in the style of SNU community best posts (user asked 2026-11-28). Rule: topics only, never copied text, no real/identifiable people.
- Tests: tests/mindtest.js takes the folder path (no server). The gameplay thread owns publishing and tests; message it after changes. [[snu-openworld-game]]

2026-11-29 update (living-NPC thread, files: npc-mind.js, npc-board.js only):
- stage(m) = max(aff stage, RPGLife.hearts(n): ♥2→아는 사이, ♥5→친구, ♥8→단짝) so rpg-life gifts/talks also raise NPC-mind stages.
- Relationship stages 낯선 사람(aff<5)→아는 사이(5)→친구(15)→단짝(30): stage-up line+toast (friend reveals birthday), stage-specific greetings, 단짝 occasionally gives 1,000원. `relWord` still says "처음 보는 사이" on the very first talk (mindtest relies on it). Saved per NPC: talks, stageSeen.
- Gifts replace "커피 사주기": "선물하기" menu (shown ONLY when rpg-life.js's window.RPGLife.giftCard is absent; otherwise the RPG thread's "🎁 선물" (bag items, hearts) is the one gift UI) (커피·초코우유·떡볶이·고양이 간식·형광펜·화분·에너지바·손편지[아는 사이 이상, 무료]). Per-NPC love/hate by hash+arch, one gift/day, birthday ×2, professors politely decline anything but 손편지/화분.
- Birthdays use the same formula as rpg-life.js: (n.id*7+3)%28, 28-day cycle, so both modules agree on "오늘 생일". Morning feed post, "🎂 생일 축하해요!" action, rumor the day before, chatter.
- NPC ties (deterministic, not saved): roommates (same dorm home), advisor/student (grad→prof by hash), lab 선배/후배 (same advisor), clubs (8 fictional club names; club-arch NPCs are 회장, 1/3 of fresh/senior join). Used in "요즘 어때요?", typed questions (룸메/선배/친구…), paired chatter, Claude context.
- Dialogue pools FL (time of day, weather, after-rain, weekday, season ids from SEASON: cold/drop/cherry/mid/green/child/teacher/hot/lastclass/end, plus calendar events) and ARCH_TALK. SEASON is flavor only (does not change schedules; CAL still drives schedules).
- npc-board.js: MIND_BOARD 43→115 posts (new tags cold, cherry, mid, green, hot, weekend, holiday, end, bday) + window.MIND_BOARD_LIVE templates (bossUp/bossDown/bossGone/meetupUp/meetupEnd/join/rank/likes/title/offline).
- Multiplayer link (read-only, lazy; nothing happens if window.__net is missing or players() is empty). __net API used: players() → {id,name,role,roleName,lv,title,online,x,z,what,likes}, me(), board() (top by level), on('chat') (sys messages parsed by text: "공동 보스 '…' 출현! …로 모여라", "'…' 격파! (N명 참가) MVP …", "'…'이(가) 사라졌다", "번개 모임: …에서", "…님이 처음 접속했어요"; messages older than 2 min ignored), on('players') (debounced re-seed), boss/meetup getters (detect end of a boss fight I joined, which has no sys message; meetup end → head-count near place(spot)), place(name).
  - Player rumors (kind "player", about "U:<id>"): what-based harmless deeds ("어제 ○○님이 중앙도서관에서 밤늦게까지 공부하더라"), most hearts, level #1, title, who is online, newcomer welcome. Nearby (30 m) offline/online character → NPC aside in greet; chatter mentions; "관악 사람들 소식" action; typing a player's name gets an answer.
  - Live posts "관악당 실시간 ♥n" in the feed and in pickPost (+bonus, 2 game days).
  - Claude context adds [관계], [NPC의 인연], [학기], [관악 월드 사람들], [근처], [오늘 관악 월드 소식]; SYSTEM says player names are game nicknames, only kind/harmless mentions. Model strings unchanged.
- Window.Mind exports added: stage, relWord, flavor, others, seedPlayerRumors, playerNews, aboutPlayerByName, pollNet, onNetChat, LIVE, giftMenu, giveGift, GIFTS, isBday, seasonIds, mpSummary.
- Channels (net.js, same day): players() items have ch/sameCh; blocked people are already excluded by net.js. nearPlayer() and "지금 와 있대" lists skip online players with sameCh===false (they aren't on screen). Rumors may still mention any non-blocked character.
- Tests: tests/mindtest.js (owned by gameplay thread) + an ad-hoc fake-__net check. Machine has 2 CPUs: run Playwright only via `flock /tmp/pw.lock node tests/run.js ...`, one at a time.
- Later same day: net.js added __net.on('event') {t:bossUp|bossDown|bossEnd|meetup|meetupEnd|join, name,k,spot,n,mvp,mine,joined,fresh,sameCh,at}. npc-mind uses it when __net.channels exists (new net.js) via onNetEvent; the chat-text regexes (onNetChat) and boss/meetup state polling are only the fallback for old net.js.
