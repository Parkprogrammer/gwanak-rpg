# 개발, 운영 안내 (README에서 옮김)

공개 README에는 플레이 안내만 둔다. 서버 구조, 배포, 운영, 테스트는 여기와 `HANDOFF.md`, `docs/dev-guide.md`, `docs/ops-admin.md`, `docs/wiki-dev/`에 둔다. 이 폴더는 GitHub Pages에 배포되지 않는다(pages.yml에서 제외). 단, 저장소가 공개라 GitHub에서는 보이므로 비밀번호, 키, 관리자 주소의 실제 값은 어디에도 적지 않는다.

## 구조
- 게임(정적 사이트): 저장소 루트. GitHub Pages로 배포(`.github/workflows/pages.yml`).
- 인수인계 문서: `HANDOFF.md` (구조, 배포, 규칙, 남은 일)
- 위키: `wiki/` (`index.html` 뷰어 + `pages/*.md`, Pages에서 `/wiki/`로 공개)
- 서버: `server/` — `world.js`(핵심), `worker.js`(Cloudflare Worker + Durable Object), `node.js`(로컬/VPS 실행).
- 서버 주소는 `config.js`의 `window.GWANAK_SERVER` 또는 주소창 `?server=wss://…`.

### 로컬에서 실행
```
cd server && npm i && STATIC=.. node node.js
# http://localhost:8787/index.html?server=ws://localhost:8787
```

### 서버 테스트
```
node tests/servertest.mjs && node tests/sleeptest.mjs   # 서버 로직
cd server && npx wrangler dev --port 8788               # Cloudflare 로컬 실행기
node wstest.mjs ws://127.0.0.1:8788/ws                  # 실제 웹소켓으로 점검
```
서버는 Cloudflare 요금이 적게 나오도록 짜여 있습니다(조용할 때 잠드는 휴면 방식, 움직일 때만 위치 전송). 자세한 내용은 `HANDOFF.md` 3-1장.

### Cloudflare 배포
Cloudflare 대시보드 → Workers & Pages → Create → Import a repository → 이 저장소, Root directory `server`. 이후 `main`에 push하면 자동 배포됩니다.

### 운영(관리자)
Worker 설정 → Variables and Secrets에 `ADMIN_KEY`(Secret)를 넣고 `https://<서버>/admin` 을 열면 공지, 신고 목록, 채팅 금지, 정지, 이름 바꾸기, 삭제를 할 수 있습니다. 로컬은 `ADMIN_KEY=... node node.js`.

### 테스트
`node tests/servertest.mjs`(서버 로직), `node tests/run.js tests/nettest.js /tmp/net`(멀티 화면, Playwright).


### 홈 화면 앱(PWA)과 스토어 앱
- PWA: `manifest.webmanifest`, `sw.js`(배포 때 pages.yml이 `BUILD`를 커밋 해시로 바꿈, 캐시 이름이 따라 바뀜), `pwa.js`(등록, 휴대폰 설치 안내, 네이티브 앱 연결). 주소창 `?sw=0`이면 서비스 워커를 지운다. 아이콘은 `python3 tools/make_app_icons.py`.
- 점검: `node tests/pwatest.js`(Node), 오프라인 브라우저 점검은 `(cd app && node scripts/build-www.mjs) && flock /tmp/pw.lock node tests/pwaoffline.js`.
- 안드로이드, 아이폰 앱: `app/README.md`(Capacitor). 스토어 제출: `docs/app-release.md`. 온라인 출시 체크리스트: `project/memory/online-launch-plan.md`.
