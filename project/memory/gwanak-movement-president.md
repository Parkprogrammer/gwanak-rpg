---
name: gwanak-movement-president
description: 관악 RPG 이동 편의(movement.js, window.Move), 택시(taxi.js, window.Taxi), 총장 디버그 역할(president.js, window.President) — 조작키, API, 총장 권능, 비밀번호 흐름, 테스트
metadata:
  type: project
  modified: 2026-11-29T00:00:00.000Z
---
Youngjae 2026-11-29 요청: "이동 좀더 편하게… 순간이동도 잘 될 수 있는 직업… 총장으로. 총장은 많은 권능이 있는 디버그 캐릭터로." 코디네이터 결정: 총장은 **비밀번호를 넣어야만** 된다(원문은 저장소 어디에도 쓰지 않음).

## movement.js (window.Move) — 본체 수정 없음
- 방식: HK "frame"(window.RPG 프록시, tour.js 방식)에서 본체 playerStep이 움직인 거리(delta)를 재고 배율만큼 더 민다(충돌은 __g.buildingAt으로 0.8m씩). 그래서 게임 배속(TSCALE=10, 걷기 8·달리기 14 m/s × speed) 규칙을 그대로 따른다. 키는 __g.keys(w, shift)를 다음 프레임용으로 써 넣는다.
- 키: B 공유 킥보드, CapsLock 또는 Shift 두 번 = 달리기 고정(고정 중 Shift는 걷기), W 두 번 톡톡 누르고 있기 = 달리기, R = 자동 달리기(카메라 방향, S·W·조이스틱·탭으로 멈춤, QuestNav 자동 이동 시작하면 꺼짐).
- 공유 킥보드(사용자 추가 요청 "빨리 갈 수 있는 공유킥보드… toggle… 쿨타임·돈"): B / 휴대폰 🛴로 바로 타고 반납. 걷기의 약 3배(오르막 up 3, 내리막 최대 +60%). 잠금 해제 500원 + 게임 1분당 100원(밤 22~04시 ×1.2), RPG._.pay(-n). 배터리 게임 15분 → 자동 반납 + 10분 충전(쿨타임). 건물 안·셔틀·택시면 자동 반납, 계단(OSM steps 2.4m)·잔디(grass|meadow|pitch|garden, 길 2.5m 안은 예외)는 내려서 끌고 감. 사람 NPC 2.4m 앞이면 ×0.3 + 말풍선. 첫 탑승 '🪖 헬멧 착용!' 카드(S.helmet). 총장 무료·무제한. window.Balance.gate('scooter',{unlock,perMin,battery,pay})가 false/{ok:false}면 못 탐. 칩에 🔋%·요금·충전 남은 분. 설정에서 '내 자전거'(무료 ×2.8)로 바꿀 수 있음. 체력 소모는 대부분 환불. 코드로 만든 킥보드(연두)/자전거 모형을 P.obj에 붙임.
- 경사 보정(오르막·계단 덜 느려짐), 벽 미끄러지기(가장 가까운 외곽선 접선으로), 목적지 링, 땅 더블클릭·길게 누르기 = 그 지점까지 달려가기.
- 큰 지도: 빈 곳 웨이포인트·이동 수단(걷기/셔틀/차) 창은 quest-nav.js 몫(코디네이터 경계). movement.js는 __g.buildingAt을 감싸 ui.js가 부르는 (x,z,pad=2)를 Move.lastPick·'mappick' 이벤트로만 남기고, Move.walkTo(x,z,{run,label,b,door}) API를 준다. __g.walkTo도 감싸 interceptNextWalk(fn)로 한 번 가로채기(총장 '✨ 순간이동', 택시 '🚕 택시로' 버튼이 ui-go를 대신 눌러 좌표를 얻음).
- 휴대폰: 🛴·⇡ 둥근 버튼(#mv-btns, body.touch), 조이스틱 크기·데드존·끝까지 밀면 달리기. 상태 칩 #mv-chip(왼쪽 아래 미니맵 위, ui-clean·smash에서 숨김).
- 설정: 상태판 '이동' 버튼 → 카드. localStorage gwanak.move.v1 {vehicle, slope, slide, dblRun, tapRun, marker, joySize, joyDead, joyRun, debug}.
- API: Move.scooter(on?)→성공 여부, Move.scooterState()→{on,riding,battery,minsLeft,fare,cooldown,cost:{unlock,perMin},mult,president}, Move.walkTo(x,z,opt), Move.S/set, ride(on?), autorun(on?), runLock(on?), tp(x,z,{label,b,noHist,toast}), back(), hist, free{noclip,fly,alt,mult}, setFree(o), mult(벽 통과 아닐 때 배율), interceptNextWalk(fn), on('tp'|'ride'|'autorun'|'mappick'|'free'|'set'), onSteps(x,z), state(), openSettings().
- 비행: renderer.render를 감싸 그리기 직전에 P.obj·camera y만 올린다(로직 좌표는 땅 그대로). free.on이면 움직임 키를 window capture 단계에서 가로채 이 파일이 직접 이동(벽 통과).

## taxi.js (window.Taxi) — 사용자 추가 요청 "택시 타고 원하는 곳으로 바로 운전해 주는 기능"
- X 키(다른 모듈과 안 겹침) / 휴대폰 🚕(#tx-btn) / 상태판 '🚕 택시'. 가까운 차도 꼭짓점(OSM CAR 정규식: trunk|primary|secondary|tertiary|residential|living|unclassified|service)에서 120~260m 떨어진 곳부터 G.astar(a,b,true) 차도 간선으로 달려와 섬. 모형은 models/kenney/cars/taxi.json(GLTFLoader, 길이 4.4m로 맞춤), 실패하면 코드 상자 택시.
- 목적지 카드: 검색(President.search 재사용), 🧭 QuestNav.current(), ⭐ 총장 즐겨찾기(gwanak.president.v1), 🕘 최근(gwanak.taxi.v1), 📍 주요 장소, 🗺️ 지도(ui-pick에 '🚕 택시로'). 택시 7m 안에 가면 자동 탑승(또는 HUD '바로 타기'/X, 45m 안).
- 탑승: P.riding = {x,z,wait:0,stop:null,taxi:true} → 본체가 플레이어 숨기고 카메라가 따라감. 우측 통행 1.8m 오프셋, 경사 따라 기울기, 30 m/s × 게임 배속, 도착 25m 전부터 감속. #where '셔틀 안'→'🚕 택시 안'(MutationObserver), HK hint 문구. 탑승 중 방향키·WASD·E·Space·힌트·조이스틱 = 여기서 내리기(window capture). HUD #tx-hud: 남은 거리·요금·⏩ 빨리 감기(남은 거리/300 게임 분 skipMinutes)·내리기.
- 요금: 4,800원(1.6km) + 131m당 100원, 22~04시 심야 할증 20%, RPG._.pay(-fare)(없으면 P.pay). 모자라면 탑승 전 안내. 총장 무료(👑 의전 차량). 기사 한마디(지어낸 대사) 인사·운행·밤·총장·하차. 내린 뒤 목적지까지 walkTo. RPG R.cnt.taxi 카운트.
- API: Taxi.call(), go(x,z,label), plan(ax,az,bx,bz)→{ok,dist,min(게임 분, 대기 1.2분+운행+걷기),fare,walk}, cancel(), pickDest(), fastForward(), exit(), state(), fareOf(d).

## president.js (window.President) — 역할 id "president", 이름 "총장", tag "👑 총장", 라벨 임명번호
- 노출: ?role=president, ?debug=1, 또는 '이동' 설정의 디버그 모드일 때 역할 카드에 '👑 총장 (디버그)' 버튼(MutationObserver로 #roleGrid에 추가).
- 비밀번호: president.js는 rpg-deep.js 바로 뒤에 로드되어 즉시 RPGRoles.register("president", def{hidden:true})(저장 불러오기 validate용). def.start 고리가 인증(PS.authed 또는 __net.presidentOk())을 확인하고, 아니면 다음 틱에 새내기로 되돌린 뒤 비밀번호 카드를 연다 → ?role=president·역할 카드·저장 불러오기(restore→startRole) 모두 같은 관문. 카드: await __net.presidentAuth(key)({ok,msg}; 멀티면 서버, 혼자면 config.js GWANAK_PRESIDENT PBKDF2 해시 — http에선 crypto.subtle이 없어 https 필요). ok면 A.startRole("president"). 역할 카드의 총장 버튼(rpg.js가 ?debug=1/?role=president에서 그림, 이동 설정 디버그 모드면 president.js가 추가)은 클릭을 비밀번호 창으로 바꿔 둔다. 입력값은 저장 안 함.
- 패널 F10 / 👑(떠 있는 버튼 #pr-crown + 상태판 버튼). 열려 있으면 body.pr-open(미니맵 가림). 탭: 이동(검색: 건물·동 번호·명소·장소·POI·__net.place, 지도에서 고르기, 되돌리기 F9, 즐겨찾기 1~5 Alt+숫자/Alt+Shift+숫자 저장(gwanak.president.v1), 주요 장소·명소(Tour.LM/POS)·전설 장소(Legends.place) 칩, 캠퍼스 순시, 비행 F7·고도 PageUp/Down·벽 통과 F6·속도 ×1~10) / 시간·날씨(시각·요일 앞으로만 skipMinutes 분할, 게임 속도, 맑음·비·폭우 = Mind.W.rain + gwanak:weather 이벤트, Mind.trigger 학기 행사, 계절 Tour.setSeason + ASSETS.season) / 시험(GwanakBoss.make 미리보기 소환·때리기 F·치명타·쓰러뜨리기, RPGSave.grant 경험치·돈·아이템, 체력, 여행 수첩·도시전설·메뉴 열기) / 사람(가까운 NPC 정보 카드·부르기·찾아가기, 아무나·고양이 부르기) / 보기(F8 오버레이 FPS·좌표·해발·건물·배속, 스크린샷 모드 = __uiLayout.setClean(true), 권한·단축키·통계).
- 공개 API: President.teleport(x,z,label)(총장일 때만), tp(이름|x,z), search(q), open(tab), auth(), patrol(), skipTo, setWeather, setSeason, bossSpawn/bossHit, summon.
- 덤: 칭호 관악의 총장 / 순시의 달인 / 순간이동의 달인(RPGX._story.giveTitle, 이름표는 '나 · 👑 총장 · 칭호'). 다른 사람 화면의 👑는 net.js 몫(ROLE_NAME president에 👑 붙이면 됨), NPC가 근처에서 "총장님!" 말풍선, 대화 카드 맨 위에 총장 인사(HK talk). 목표 prTp/prPatrol/prGreet/prLm, RPGSave.register("president").
- 멀티: 권능은 내 화면만. 위치는 net.js가 평소처럼 좌표 전송. 공동 보스 실제 피해는 net.js 그대로(미리보기 보스는 별개). 실존 총장 이름 없음.

## 테스트
- tests/movetest.js (?role=president&server=off): 무작위 테스트 키로 __net.presidentAuth를 가짜로 바꿔 틀림/맞음 확인 → 순간이동·되돌리기·검색·walkTo 가로채기, 택시(plan·부르기·도착·탑승·운행·빨리 감기 하차·총장 무료), 탈것 vs 걷기 거리, 공유 킥보드 요금(500원+분당)·배터리 바닥→반납·쿨타임, R 자동 달리기·S 멈춤, CapsLock, 비행 고도, 벽 통과, +90분, 비, 보스 미리보기, 패널. 스크린샷 mv_ride.png, mv_fly.png, mv_taxi.png, mv_panel.png.
- `cd /home/claude/gwanak-rpg && NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/movetest.js /tmp/mv` (락 대기 길 수 있음)
Related: [[gwanak-rpg]] [[gwanak-prototype-loop]] [[gwanak-ui-sound]] [[gwanak-multiplayer]]
