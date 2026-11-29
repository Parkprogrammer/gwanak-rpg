---
name: gwanak-tour-module
description: 관악 3D 게임의 '여행' 재미 모듈 tour.js (스탬프·코스·관악 게서·사진 모드·구간 고스트·하루 미션·계절) 구조와 연결 방식
metadata:
  type: project
  modified: 2026-11-29T00:23:43.897Z
---

Youngjae 요청(2026-11-29): 인기 웹게임 요소를 지시 없이도 조합하고 새 아이디어를 적극 넣어, 실제 서울대를 여행하는 느낌이면서 재미있게.
구현: /mnt/project-files/prototype3d/tour.js (index.html에는 npc-mind.js 다음 `<script src="tour.js">` 한 줄만). 테스트: tests/tourtest.js (node tests/run.js tests/tourtest.js 출력폴더).

- 연결: npc-mind.js처럼 window.RPG 프록시를 한 겹 더 감싸 init/frame/hint 훅만 씀. 렌더러는 THREE.WebGLRenderer를 감싼 하위 클래스로 window.__renderer에 붙잡음(본체가 안 내보냄).
- 진행은 localStorage "gwanak-tour-v1"에 남아 판을 넘어 이어짐(메타 진행). 게임 한 판(1주) 상태와 별개.
- 명소 29곳(LM), 코스 6개(ROUTES), 구간 4개(SEGS), 사진 미션 12개(SNAPS). 퀴즈·설명은 널리 알려진 사실만(정문 ㄱㅅㄷ, 서울대입구역은 멂, MoA=OMA, 규장각 승정원일기·일성록, 낙성대 뜻, 1975 이전). 새 사실 넣을 땐 출처 확인.
- 키: J 수첩, P(또는 O) 사진 모드(Enter/C 찍기). 게임플레이 스레드가 정지를 0으로 옮겨 P를 비워 줌. T는 시간표, M은 지도.
- 2차(2026-11-29): 여행자 등급 7단계(여행 포인트 S.tp), 업적 15개 탭, 깜짝 시간 제한 미션+행운 쪽지, 첫 판 '처음 온 관악' 코스 자동 안내, 길에 떨어진 쪽지 25장(관악 잡학, 매일 위치 바뀜), 오작교 터 명소. 웹 출처: snu.ac.kr 교통 안내(5511/5513, 정류장 번호), 머니투데이 2014(463만㎡, 와플, 벚꽃 명당), SNU 뉴스 2026 예술주간(오작교).
- Youngjae(2026-11-29): 테스트는 최소로, 최종 때 열심히. 재미 요소·서울대 깨알 디테일 우선.
- 겹침 주의: rpg-world.js(RPG 스레드)가 같은 장소 15곳으로 '명물 도감'(아이템 보상)을 따로 만듦. 중복 팝업을 피하려고 Tour.on("stamp",fn)·Tour.note(html) API를 열어 둠. [[gwanak-prototype-loop]]
