# HANDOFF 지난 절

지난 기록 보관(2026-12-06 정리). 다음 작업에 필요한 것만 본문 문서에 남겼다.

## 1-1. 2026-11-30에 바뀐 큰 것

- 공동 시계: 게임 하루 = 실제 2시간, 밤(22~6시) 세 배 빠르게, 혼자 접속 중일 때만 ×8 배속 (net.js)
- 체력 시험관 게이지(orbs.js), 현실적인 HP/MP/기력과 생활 사고(vitals.js, mishaps.js), 레벨 곡선과 재미 장치(balance.js, fun-boost.js, fun-more.js, fun-together.js)
- 스킬트리 192노드와 월드 기술, 직업 고유 기술(rpg-tree.js, skills-ext.js), 직업 이야기 37개와 직업 숙련, 롤플레이(jobquests.js/json)
- 수업 카드 45과목 360장과 학습 링크(lecture-fun.js, lectures.json, lecture-links.json, tools/checklinks.js)
- 특수 인물 12명(special-npcs.js/json), 버스킹(busker.js), 노루와 직역 시인 퀘스트(critters.js, roe-jump.js, legends/p30), 로봇 쀽이 뺙이 퀘스트(robo-duck.js, legends/p31), 대화창 위 직업 몸짓 줄과 채팅 / 명령(job-acts.js), 10분마다 단톡 퀴즈(chat-quiz.js), 지하벙커 26집, 패러디 27~29집
- 녹음 BGM 10곡 CC0(audio/bgm, SOURCES.md), 단과대 즉석 음악은 설정에서
- 그래픽 gfx-plus.js, 거리 소품 streetscape.js, 건물 bld-plus.js, 자운암 jaunam.js, 직업 복장(custom.js)
- 휴대폰 UI 축소와 적응형 품질, 첫 화면 용량 예산(tools/loadsize.js), 영어 사전은 English를 고른 사람만
- 잠수 캐릭터는 NPC처럼 근처를 돌아다니고 아크로폴리스에 모이지 않게(net.js offlineState)

## 5. 다른 스레드(작업 분담)였던 것

원래 프로젝트는 여러 스레드가 나눠 맡았다. 새 프로젝트에서도 같은 단위로 나누면 충돌이 적다.

- 게임플레이·셔틀·공개(아티팩트 공개와 tests 소유) — index.html 본체
- RPG(rpg*.js, SAVE_FORMAT.md)
- UI·사운드(ui.js, menus.js, audio.js, Figma UI 키트 https://www.figma.com/design/ieIAyBW23BVqieGVe8LgpR )
- 3D 에셋·텍스처(assets.js, textures.js, models/hf — Higgsfield 유료 플랜으로 생성)
- 여행(tour.js), 도시전설(legends.js), 살아 있는 NPC(npc-mind.js)
- 멀티플레이·공개 배포(net.js, server/)
- 기획서 개선 루프(30분), 구현 루프(1시간)
- **버그 수정** — `BUGS.md`가 할 일 목록. 재현 테스트 먼저, 한 버그 한 커밋 (2026-11-29 신설)
- **주기적 디버깅** — 정기 점검(날마다 도는 예약 작업으로 등록할 예정, 그 전에는 손으로)이 `node tests/sweep.js`로 전체를 점검하고, 실패를 `BUGS.md`에 적고 고친다. 절차와 점검 기록은 `BUGS.md` 「주기적 디버깅」 (2026-11-29 신설)
- 관악 몬스터(wild.js) — 월드 3D 몬스터, 실시간 기세 겨루기, 도감
- 새 직업 모듈(rpg-jobs.js: 배달 라이더·캠퍼스 지킴이·자하연 오리). 사람이 아닌 몸은 `assets.js`의 `ASSETS.NONHUMAN`, 사람 외형은 `ASSETS.ROLE_LOOK`에 등록하고, 서버 `server/world.js`의 `ROLES`에도 추가해야 저장된다

규칙: index.html은 통째로 덮어쓰지 말고 고정된 문자열 기준으로 고친다. 새 기능은 별도 파일 + `window.RPG` 훅/`window.__g`로 붙인다.

## 7-1. 새 프로젝트(claude.ai 'gwanak-rpg')의 문서

- `claude/프로젝트-컨텍스트-이어하기.md`: 이 문서와 `project/memory/`를 한 장으로 합친 요약. 새 세션은 이것부터.
- `claude/직업-시스템-설계.md`(직업 16종·신분증 지갑), `claude/학생플레이-동아리-확장-소스북.md`(학기 루프·동아리 길드), `claude/서울대-도시전설-퀘스트-소스북.md`, `claude/로딩-화면-문구.md`: 기획·소재 문서. 전설 5집·6집과 loading.js가 여기서 나왔다.

