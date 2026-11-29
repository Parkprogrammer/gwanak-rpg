---
name: gwanak-multiplayer
description: 관악 RPG 공개 배포(GitHub Pages + Cloudflare)와 상주 월드 멀티플레이 서버·net.js 구조, 사용자 결정
metadata:
  type: project
  modified: 2026-11-29T01:47:03.678Z
---
Youngjae 2026-11-29: 웹 공개로 많은 학생이 하게, 멀티플레이. "서버에 만든 캐릭터가 저장되고, 저장된 캐릭터가 자동으로 다니고(이름도), 실시간 월드가 돌아가게."
- 결정(카드, 2026-11-29): GitHub Pages(정적) + Cloudflare Workers/Durable Object(서버). 토큰 대신 Cloudflare 대시보드 "Import a repository"(루트 server/)로 자동 배포 요청. 저장소는 사용자가 직접 만든다(제안 이름 gwanak-rpg, 공개). 공개 직전 한 번 더 확인.
- 서버 코드: /mnt/project-files/server/ (world.js 핵심, node.js 로컬 실행, worker.js Cloudflare DO). 클라이언트: prototype3d/net.js (window.__net).
- 부재중 캐릭터는 서버가 일정(sched)만 저장, 각 브라우저가 같은 결정적 규칙으로 걷게 그림. 만남·쪽지·하트는 일기로 쌓여 복귀 시 보상.
- 세이브: RPG 스레드의 window.RPGSave(collect/apply/presence, SAVE_FORMAT.md) 사용.
- UI 스레드가 menus.js '함께하기' 탭, 큰 지도 점으로 __net.players()/openLobby() 사용. 입력칸 keydown stopPropagation 필요.
- 아티팩트 room은 조직 멤버·초대 손님만 접속 가능(공개 링크 방문자 불가) → 공개 멀티에는 못 씀.
Related: [[gwanak-rpg]] [[gwanak-ui-sound]]
- 2026-11-29 02:26 UTC: 사용자 "지금 공개(실제 이름)" 승인. yj-yu/gwanak-rpg main에 push 완료. 프록시가 Pages API를 막아 사용자가 Settings→Pages→GitHub Actions를 직접 켜야 함. 다시 올릴 때: python3 /mnt/project-files/server/sync_repo.py /home/user/gwanak-rpg 후 commit/push. 서버 주소는 저장소 config.js의 GWANAK_SERVER.
- 2026-11-29: 공개 주소 https://yj-yu.github.io/gwanak-rpg/ , 서버 wss://gwanak-world.youngjae4yu.workers.dev/ws (config.js에 넣음, Cloudflare가 저장소 server/를 자동 배포). 클라우드 세션 프록시는 github.io·workers.dev 접속을 막음(직접 확인 불가). 게임플레이 스레드가 아티팩트 새 버전마다 알려 주면 이 스레드가 sync_repo.py로 저장소 동기화.
- 2026-11-29 02:53 UTC: 학번 로그인(입학연도-5자리, 신분별 첫 자리, PIN 4~6, 5회 실패 10분 잠금) 추가. 사용자가 다른 계정으로 옮기려 해서 저장소에 전 자료+HANDOFF.md를 넣고 최종 push(83e503b). 새 프로젝트는 이 저장소를 원본으로 씀.
