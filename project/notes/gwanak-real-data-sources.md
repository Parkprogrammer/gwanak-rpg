---
name: gwanak-real-data-sources
description: Where the 3D campus game gets real SNU building numbers/floors and real course timetables, and how to refresh them
metadata:
  type: reference
---
- Course timetable: sugang.snu.ac.kr course search works without login. Load via Playwright (needs host nf4.snu.ac.kr for the NetFunnel queue), call fnTotalSearch(), then submit form HD102 with srchOpenSchyy=2026, srchOpenShtm=U000200001U000300001 (1학기; 2학기 = U000200002U000300001), workType=EX, action /sugang/cc/cc100InterfaceExcel.action → .xls. Drop the 주담당교수 column (no real names in game).
- Building numbers/names/floors: map.snu.ac.kr. Drive its own search box in Playwright (search "동", "관악", each number+"동") and capture /api/search.action responses. Do not call the API directly with a hand-set token (auto mode blocks it).
- Scripts: /mnt/project-files/prototype3d/tools/ (fetch_osm.py, build_campus.py, build_courses.py, mapsearch.js). Bounds now W126.938 S37.4455 E126.962 N37.472.
- Allowed hosts added to the env: sugang.snu.ac.kr, nf4.snu.ac.kr, map.snu.ac.kr, snu.ac.kr, www.snu.ac.kr, ko/en.wikipedia.org.
Related: [[gwanak-prototype-loop]]
