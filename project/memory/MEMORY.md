# 서울대 시뮬레이션 (관악 RPG)
- Game: prototype3d/ (three.js). Goal: realistic SNU campus + fun RPG (play as student/professor/staff/hiker), feels like touring SNU.
- User wants: proceed without asking approvals; many parallel agents; use MCP tools (Meshy, Figma etc.); proactively add ideas and popular web/Steam game mechanics; keep improving continuously; endless fun content, level-up/titles, SNU fun facts from the web.
- Testing: minimal for now (smoke check), thorough only at the final stage (user, 11/29).
- Publishing: gameplay/shuttle thread is the only publisher of the shared artifact (https://claude.ai/artifact/8cZktL13WtqLtb2FZ1bzns); artifact can't serve .glb (use embedded glTF .json).
- Meshy direct: free plan can't generate. Higgsfield (paid, 2026-11-29) now provides Meshy 7 + image models via MCP; see gwanak-higgsfield.
- Content rule: don't scrape login-gated boards (Everytime); paraphrase public posts, no personal info, no professor names.
- Shuttle must be ~4x faster / finer speed control (user feedback).
- [npc-mind-module](npc-mind-module.md) — living NPC system files, hooks, Claude key, community-post content rule- [gwanak-multiplayer](gwanak-multiplayer.md) — 공개 배포(GitHub Pages+Cloudflare), 상주 월드 서버·net.js
- [gwanak-higgsfield](gwanak-higgsfield.md) — Higgsfield 텍스처·3D 모델(정문·버스·고양이), 크레딧, 허용 호스트

- [gwanak-jobs](gwanak-jobs.md) — 직업(신분) 시스템 rpg-jobs.js: 정문 검문, 신분증 지갑, 신분 16종, 해금, 테스트
