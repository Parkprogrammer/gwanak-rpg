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
- 2026-11-29 새 계정 세션(저장소가 원본): 서버 v2. 채널(한 DO 안에서 논리 채널, CH_CAP 40, 자동 배정은 자리 남은 가장 붐비는 채널, 같은 캐릭터 다른 탭은 같은 채널; 위치·채팅·이모트·공동 보스가 채널별, 번개 모임은 공통). 운영: 차단(서버 c.blocks, 채팅·이모트·쪽지·일기에서 숨김), 신고(24시간 안 3명 → 1시간 자동 채팅 금지, meta:reports), 도배 막기, 관리자 공지(meta:notice, welcome·notice 메시지), 본인 이름 바꾸기(7일)·학번 바꾸기(30일)·캐릭터 삭제(비밀번호). 관리자: GET/POST /admin (server/admin.js 페이지), ADMIN_KEY 시크릿, op stats|notice|reports|clearReports|find|mute|ban|kick|rename|freeSid|delete.
- 학번 직접 입력(사용자 요청 2026-11-29): 입학 때 '내 학번 직접 입력' → c.sidOwn, 다른 사람에게는 "2023-1****"로 가려 보임(pub), 본인(mine)만 전체. 중복이면 거절, 운영자가 freeSid로 풀어 줄 수 있음.
- 테스트: node tests/servertest.mjs (41개, ws 없이), tests/nettest.js (페이지 안 가짜 WebSocket이 진짜 world.js를 돌림; http://game.local은 보안 컨텍스트가 아니라 crypto.subtle 대체 필요). CPU 2개라 브라우저 테스트는 flock /tmp/pw.lock 으로 하나씩.
- 공동 보스 모델: Higgsfield GLB 6종 models/hf/boss-*.glb + bosses.json, boss-fx.js(window.GwanakBoss)가 지연 로드. net.js가 make/update/hit/down/dispose/meetMarker 호출, 없으면 빨간 사람 모형.
- 2026-11-29 서버 v3 (사용자: "멀티가 버그 없이 잘 돌고 Cloudflare 비용이 적게"): 휴면 방식(acceptWebSocket + 10분 알람), 움직일 때만 위치 전송, 바뀐 때만 저장, 세이브 묶음 분리(s:<id>), 한 캐릭터 한 곳 접속(kicked), 일기 확인(diaryAck), 세이브 충돌(conflict), ALLOWED_ORIGINS. 요지는 HANDOFF.md 3-1장. 꼭 기억: 서버에 setInterval 금지, 메모리에만 둔 상태는 잠들 때 사라짐(conn.st에 새 값을 두면 World.keep에도 넣을 것), 게임 주소를 바꾸면 wrangler.toml ALLOWED_ORIGINS에 추가.
- v2 작업(채널·운영)과 같은 시간에 따로 진행돼 나중에 합쳤다. 같은 파일을 두 세션이 동시에 고치면 이렇게 된다: 멀티 작업은 시작 전에 `git fetch`로 server/·net.js 변경부터 확인할 것.
- 이 세션에서는 workers.dev·github.io에 닿았다(배포 뒤 /health의 v 값으로 확인 가능).

- 2026-11-29 서버 v4 (사용자: "유료 5달러로 했는데 요청 수 줄어드는 방법으로 또 최적화"): 위치를 채널별 150ms 묶음으로(world.js queueP/flushP, hello v>=4면 `{t:"ps", a:[[id,x,z,y,mv,r,in,vx,vz],...]}` 한 통, 옛 클라이언트는 "p" 여러 통). 보낼 때가 아니면 150ms 이하 일회성 타이머 하나(opts.defer, 휴면 안 막음). 130m 넘게 먼 사람의 걷는 위치는 받는 사람마다 1초에 한 번. 클라이언트(net.js sendPos): 속도 vx, vz를 실어 보내고 받는 쪽이 최대 1초 이어 그림, 곧게 걸으면 0.6초, 어긋남 1.2m 넘으면 0.2초, 근처 350m에 아무도 없으면 2.5초. 측정 `node tests/loadsim.mjs <옛 world.js>`. /health에 v:4, build, pstat.
- 같은 날 찾은 버그: World에 `rate(conn, kind, ms)`(속도 제한)와 `async rate(who, a)`(놀이 좋아요)가 같은 이름이라 뒤의 것이 덮어써서 **모든 속도 제한이 꺼져 있었다**(Promise가 참이라 통과). 놀이 쪽을 `vote`로 바꿈(worker.js, node.js도). 클래스에 같은 이름 메서드를 두지 말 것.
- 채널별 DO 분할은 설계만: [[gwanak-do-split-plan]] (나누면 실행 시간 비용이 오히려 는다는 점 주의).

## 👥 접속자 탭, 같이 놀기, 파티 (net-who.js, window.NetWho, 2026-11-29)
- 버튼: 미니맵 머리(#pn-mini .mh) 🔔 앞 #who-btn, 배지 = 같은 채널 인원(나 포함). 패널 #who: 데스크톱 Panels id "who", 휴대폰은 하단 시트(ui-phone SHEETS에 #who).
- 서버 "pal"(world.js, 저장소 쓰기 없음, welcome에 pal:1): k:"st"(a 상태 코드, g 현장 GPS, g는 keep()에 남겨 휴면 뒤에도 유지), k:"roster"(같은 채널, 5m 단위, 차단 양방향 제외, g면 위치 null, 4초 간격),
  전달 PAL_RELAY inv/acc/no/wave/pinv/pset/pleave/pchat(to는 3명까지, 같은 채널 접속자에게만, 나를 차단한 사람에게는 조용히 안 보냄, 1명인데 없으면 {k:"miss"}).
- 파티는 클라이언트끼리 명단(pset)을 맞춘다(리더 없음, 4명). 파티 채팅은 N._handle로 채팅 창에 [파티]로 넣는다. localStorage "gwanak.net.party"(서버 세이브 제외, 15분).
- 친구: "gwanak.pals.v1" {f:{내id:{상대id:{n,at}}}, alert, sort} → 서버 세이브 묶음에 들어가 기기 간 이어짐.
- 보너스: 공동 보스는 net.js onBossDown에서 NetWho.partyMul(보스 자리, 60m 안 파티원) = 1.1, 몬스터 겨루기 승리, 등록은 파티원 40m 안이면 +6 XP(Wild.target.result 감시).
- 위치: 관심 반경 안에서 4초 안에 받은 아바타 자리, 아니면 roster(12초 안). 화면에는 '○○동 근처'와 10m 단위 거리만. players()에 inside, age 추가.
- 테스트: node tests/netwhonode.js(가짜 DOM), tests/netwhotest.js(Playwright, 나중에), 서버는 tests/servertest.mjs '같이 놀기'.
