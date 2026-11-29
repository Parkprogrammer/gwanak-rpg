---
name: snu-openworld-game
description: SNU Gwanak campus open-world game with LLM-agent NPCs — design doc, OSM data location, key decisions
metadata:
  type: project
  modified: 2026-11-28T23:31:07.938Z
---

Youngjae wants an online open-world game set on the SNU Gwanak campus, built from real map/building data, with LLM-agent NPCs and campus-culture humor. Write in Korean. Youngjae said "모든걸 승인" (2026-11-28): proceed without asking for approvals on this work.

- Design doc (Claude Doc, 2026-11-28): https://claude.ai/artifact/91jA1m2Q1tADRaDCjNfyrb. A separate thread improves it every 30 min; a separate thread owns the 3D prototype (/mnt/project-files/prototype/).
- OSM data: /mnt/project-files/data/osm/ (bbox 126.940,37.444,126.962,37.472; campus = OSM relation 11917142). Includes heightmap.json (AWS terrarium DEM) and official building numbers (snu_no) matched from SNU's campus map PDF (eng.snu.ac.kr Gwanak_Campusmap_kor.pdf, 184/199 matched). Scripts that rebuild it: /mnt/project-files/data/pipeline/. Remaining gap: real building heights (most are defaults).
- Network: the Default cloud environment allows api.openstreetmap.org (works) and overpass-api.de / overpass mirrors (they reset connections). Fetch with OSM API /map in tiles instead.
- Data rules: public sources only. No scraping of Everytime or login-only SNULife; namu.wiki gives topics only, no copied text (CC BY-NC-SA); no real people's names on NPCs; use a placeholder school name until SNU agrees to name/logo use.
