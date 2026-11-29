# 관악 RPG, 관악 상주 월드

서울대학교 관악캠퍼스를 실제 지도 데이터로 옮긴 3D 캠퍼스 RPG입니다. 정문 앞에서 "뭐 하러 관악에 왔나?"라는 물음에 손에 든 물건을 내밀면 그게 신분이 됩니다. 새내기, 대학원생, 교수, 교직원, 등산객, 배달 라이더로 시작하고, 지내다 보면 지킴이, 셔틀 기사, 조리원, 교환학생, 고시생, 동문, 견학생, 동네 주민과 숨은 신분(고양이, 오리, 풍수사)이 열립니다. 신분증은 지갑에 모아 두고 정문에서 갈아 끼웁니다.

- **바로 하기**: https://yj-yu.github.io/gwanak-rpg/ (영어: `?lang=en`)
- **위키(플레이 매뉴얼, 기획서)**: https://yj-yu.github.io/gwanak-rpg/wiki/ — 조작법, 신분, 직업, RPG 시스템, 멀티플레이, 여행, 전설, 운영자 매뉴얼, 개발자 가이드. 원본은 `wiki/pages/*.md`

## 함께하기 (멀티플레이)
- 이름과 비밀번호로 입학하면 겹치지 않는 **학번**(예: 2026-12345)이 나옵니다. 다른 기기에서는 학번+비밀번호로 불러옵니다.
- 접속하지 않은 동안에도 내 캐릭터는 자기 역할 일정대로 캠퍼스를 다닙니다. 다른 학생이 인사, 쪽지, 하트를 남기면, 돌아왔을 때 **부재중 일기**와 보상으로 받습니다.
- 채팅(전체/근처), 이모트, 하이파이브, 접속자 목록과 순위. 채널(최대 40명)마다 위치, 채팅, 공동 보스가 따로입니다.
- 불편한 사람은 차단, 신고할 수 있고, 여러 신고가 모이면 그 사람의 채팅이 잠시 막힙니다.
- 공동 이벤트(한국 시간): 매시 :20/:50 **공동 보스**를 다 같이 때리고, :00/:30 **번개 모임** 장소에 모이면 인원수만큼 보상.
- 서버에 연결되지 않으면 혼자 하기로 그대로 진행됩니다.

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

## 출처
- 지도: © OpenStreetMap contributors (ODbL), 고도: AWS Terrain Tiles
- 사진: Wikimedia Commons (각 사진의 저작자, 라이선스는 `photos/photos.json`)
- 3D 모델: Kenney (CC0), Higgsfield 생성 모델(정문, 버스, 고양이, 공동 보스), 3D 엔진: three.js (MIT)
- 비공식 팬 프로젝트이며 서울대학교와 관계가 없습니다.
