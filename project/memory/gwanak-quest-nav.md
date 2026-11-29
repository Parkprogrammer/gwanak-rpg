---
name: gwanak-quest-nav
description: 관악 RPG 퀘스트 길찾기 모듈 quest-nav.js (목표 수집기·추적기 HUD·바닥 경로·자동 이동·셔틀 제안·추천 목표) 구조, window.QuestNav API, 다른 스레드가 목표를 넣는 법
metadata:
  type: project
  modified: 2026-11-29T13:30:00.000Z
---
Youngjae 요청(2026-11-29): "퀘스트별 길 찾기도 잘 될 수 있게. 자동으로 목표로 가고, 제시할 수 있도록. 최신 온라인 게임 참고."
참고한 UX: WoW 퀘스트 추적기(오른쪽 목록)+슈퍼 추적 거리/도착 시간, 원신 웨이포인트(빛기둥, 화면 가장자리 화살표+거리), 검은사막·로스트아크·메이플 '자동 이동'(입력하면 취소, 바닥에 흐르는 길).

- 파일: quest-nav.js 하나(CSS도 안에서 주입). index.html에는 맨 끝 `<script src="quest-nav.js">` 한 줄만(menus.js 다음). 다른 파일은 안 고침, 전역은 읽기만.
- 시작: window.__g(P, scene, camera, astar)가 생기면 init. three.js 객체는 __g.scene에 직접 추가.
- 목표 수집(1초마다): 다음 수업(P.classes, 10분 전이면 priority 1000+ → 자동 추적+알림), P.quests 전부(기본 부탁 deliver/cat/food + rpg:true 퀘스트 kind story/legend/boss/sem/board/tour/hike/link/fix/meet → main/event/daily/tour/side/class로 분류), __net.boss/__net.meetup(place로 좌표), 점심(11:30~14 안 먹었으면 가까운 식당), 잠(21시~ 가까운 관악사), 진행 코스 없을 때 가까운 미방문 Tour 명소, trackPoint로 찍은 점, register된 provider.
- 점수 = priority − 거리/25 + reward×0.6 (+60 마감 15분 안). 추천은 곧 시작/시간 제한/추천/가까움/보상 큼 태그로 최대 3개.
- 경로: astar(nearestNode(P), nearestNode(목표 입구 b.door)) 폴리라인. 16m 벗어나면 재계산(0.7초 간격 제한), 고양이 같은 움직이는 목표는 10m 움직이면 재계산.
- 3D: InstancedMesh 화살표 40개(앞 110m만, 3.6m 간격으로 흐름, AdditiveBlending, renderOrder 3), 목표 빛기둥(70m 원통, 멀수록 굵게)+떠 있는 팔면체+바닥 고리(건물이면 입구). DOM #qn-pin = 목표 위 거리 / 화면 밖이면 가장자리 화살표.
- 미니맵: #qn-miniov 캔버스(ui.js #ui-miniov와 같은 방식, 1px≈2.2m). 큰 지도: ui.js에 훅이 없어서 #ui-mapc 2D 컨텍스트의 translate/fillRect를 인스턴스에서 감싸 축척 막대(높이 3, h−16) 그릴 때 '나' 위치(마지막 translate)와 축척(폭/100)을 알아내 경로선·목표 핀을 덧그림. ui.js가 지도 그리기 순서를 바꾸면 깨질 수 있음 → UI 스레드가 `__ui.onMapDraw(c,X,Z)` 같은 훅을 만들면 그쪽으로 옮길 것.
- 자동 이동: __g.walkTo(입구 좌표, 건물)로 본체 경로 걷기를 그대로 사용, 뛰기는 __g.keys.shift=true(끝나면 되돌림). 취소: WASD/방향키/조이스틱(__g.joy.on), 다른 곳 탭(P.route 배열이 바뀜). 막히면 3번 다시 걷기. 셔틀: 걷기 550m 넘고 (정류장까지+대기 busEta+탑승+내려서 걷기)가 2분 이상 빠르면 추적기에 제안, 고르면 정류장까지 걷기 → boardableBus() 오면 P.riding/P.busDest 직접 설정 → 내리면 마저 걷기. 건물 목표는 입구에서 'E로 들어가기' 안내(설정 autoEnter면 자동 입장). 도착: __audio.play("good")+토스트, 목표가 목록에서 사라지면(완료) 다음 목표 자동 추적.
- 길 고치기: OSM 길이 건물을 가로지르면(통로 등) 플레이어가 벽에 막혀서, 경로를 1.5m 간격으로 G.buildingAt 검사해 막힌 구간은 건물(들) 바깥 사각형(+2.5m)을 짧은 쪽으로 돌아가게 고친다(목표 건물은 제외). 자동 이동은 walkTo 대신 이 경로를 P.route에 직접 넣음. 2.5초 동안 2m도 못 줄면 다시 찾기(5번까지).
- 셔틀(2026-11-29 사용자 추가 요청 "가능하면 셔틀이나 가장 빠른 방법을 자동 선택"): 설정 bus 기본 켬 = 가장 빠른 방법 자동 선택. window.Shuttle(셔틀 스레드)이 있으면 plan(ax,az,bx,bz)→{best,walkMin,busMin,waitMin,board:{stop,x,z},alight:{stop,x,z}}로 고르고, 정류장까지 걸어가 nextBus(stopId)≤0.15분(또는 boardableBus)이면 board() → alightAt(alight.stop) → 내리면 마저 걷기. 없으면 __g.STOPS/busEta/boardableBus로 어림하고 P.riding·P.busDest 직접 설정. 추적기에 "🚌 셔틀 타면 n분 / 걸으면 m분".
- 총장(president.js): window.President.on이면 추적기 줄마다 ✨ 순간이동 단추(President.teleport 또는 tp(x,z,label,b)). QuestNav.teleport(id)도 있음.
- 이동 수단 비교(2026-11-29 사용자 "맵에서 바로 웨이포인트 찍고, 차·셔틀·걷기 옵션, 편의성"): modesFor(it) = 🚶 걷기 분 / 🚌 Shuttle.plan(busMin, 정류장) / 🚕 Taxi.plan(min, fare; Taxi.go(x,z,label)로 출발) / 👑 총장 순간이동. 추적기(.qmodes)와 지도 창에 버튼, go(id,mode) 한 번에 출발. 기본 자동 이동(G·▶)은 돈 안 드는 가장 빠른 쪽(걷기/셔틀). Taxi·President 없으면 버튼 숨김.
- 웨이포인트: 큰 지도 클릭 → movement.js Move.on('mappick',(x,z,#ui-pick))로 좌표 받음(movement.js가 이 창을 quest-nav 몫으로 넘김; 없으면 축척 막대 변환 mapXf로 직접). 핀은 wps 배열, 첫 핀만 provider로 목표(priority 500). 빈 곳이면 #ui-pick 내용을 우리 창으로 바꾸고, 건물이면 건물 카드 아래에 붙이고 '여기로 걷기'(#ui-go)는 숨김. Shift+클릭/'＋ 경유지 추가' = 뒤에 추가, 도착하면 다음 핀으로 같은 수단 계속. 오른쪽 클릭·길게 누르기(650ms) = 가까운 핀 지우기. 미니맵 클릭은 ui.js대로 큰 지도 열기(핀은 큰 지도에서).
- HUD: #qn-tracker(오른쪽, #side 아래에 붙고 공간 없으면 #side 왼쪽, 아래 170px은 채팅 자리로 비움). 휴대폰(<760)은 상태판 아래(--ui-top-c) 접힌 한 줄. body.ui-clean·body.smash에서 숨김. #qn-auto = 화면 아래 '자동 이동 중 · 멈춤'. 게임 메뉴 퀘스트 탭(.gm-q) 줄에 '📍 추적'·'▶' 단추를 덧붙임(menus.js 안 고침).
- 키: G 자동 이동/멈춤, N 다음 목표(메뉴·입력창 열려 있으면 무시). V는 custom.js 옷장이라 안 씀(경로 끄기는 추적기 ⚙).
- 설정 localStorage gwanak.nav.v1: trail, marker, edge, mini, run, autoNext, bus(가장 빠른 방법 자동 선택, 기본 켬), autoEnter, fold, track.
- API window.QuestNav: register(fn,name)→unregister, list(), current(), track(id), untrack()(90초 자동 추적 보류), autoTo(id?,{bus}), stop(), teleport(id), go(id,mode), modes(id?), waypoint(x,z,append?), waypoints(), clearWaypoints(), trackPoint(x,z,title,opts), recommend(), on('track'|'arrive'|'auto'|'cancel'|'done',fn), settings, set(k,v), refresh(), path(), auto.
- 다른 스레드가 목표를 넣는 법: P.quests에 {target:건물|{c:[x,z],top,label}, title, kind, rpg:true}를 넣으면 자동 인식. 따로 넣으려면
  `QuestNav.register(G=>list.map(q=>({id:"npc:"+q.id,title:q.title,sub:q.who,kind:"side",place:"301동"/*또는 b:건물, x,z*/,inside:true,priority:60,reward:20,until:ms})),"npc")`
  (QuestNav가 아직 없으면 `window.QuestNav?f():addEventListener("load",f)`처럼 늦게 등록).
- 테스트 tests/navtest.js (목표 목록·register 장소 해석·경로·바닥 화살표·자동 이동 접근/도착·방향키 취소·셔틀 제안·설정 저장·ui-clean·휴대폰 접힘, 스크린샷 nav_track/nav_auto/nav_mobile.png). 실행은 `flock /tmp/pw.lock`.
Related: [[gwanak-ui-sound]] [[gwanak-tour-module]] [[gwanak-rpg]]
