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
