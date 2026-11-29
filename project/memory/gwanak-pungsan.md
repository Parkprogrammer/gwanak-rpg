---
name: gwanak-pungsan
description: 버들골 풍산마당 원형극장 에셋(pungsan.js) — 배치, 방향 근거, 지형 처리, 충돌 외곽, 그리기 호출, real-details.js 와의 경계
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 Youngjae "버들골 풍산마당도 에셋으로 만들어서 넣어." + 실제 사진(참고만, 텍스처로 안 씀). 풍산마당 에셋 스레드. [[gwanak-buildings]] [[gwanak-landmarks]] [[gwanak-placement]]

- pungsan.js(index.html 에서 placement-fix.js 바로 앞, ?pungsan=0 끔, window.Pungsan). 절차 지오메트리만(Higgsfield 0).
- campus.json b "버들골 풍산마당"(OSM 외곽 약 56×45m, 중심 (393.6,402.2))은 그대로 두고: buildings.js 가 이름으로 건너뜀(한 줄), b.mesh 는 금속 셸 지오메트리로 바꿔 재사용(클릭, 건물 카드, 부수기, 이름표 유지), b.p 는 셸 바닥 띠(서쪽 낮은 벽 + 무대 뒤 유리벽 공간)로 바꿈 → 객석, 광장은 걸어 들어감. b.p 교체는 Landmarks.ready 뒤(버들골 나무, 벤치가 객석 위에 생기지 않게 옛 외곽으로 피하게 둠).
- 배치: 무대 광장 중심 O=(395.5,393), θ=0 이 남쪽(+z). 객석 13단(R0 12.6m, 단 깊이 0.95, 높이 0.42, ±105°) → 맨 위 산책 단(r 27.2) → 잔디 둔덕(r 34까지 지면으로). 셸은 서쪽 객석 뒤 낮은 벽(θ -58°)에서 북쪽 무대 위 날개(θ 180°, 높이 9.6m, 8.2m 내밂)를 거쳐 북동쪽 다리(θ 121°)로. 북쪽이 도로, 회전 교차로 (366,354) 쪽이라 셸이 도로 쪽, 객석이 버들골 잔디 쪽.
- 지형: 격자를 건드리지 않음(본문 뒤 로드라 sports-pad 식 불가). 광장 Y0 = 광장 안 지면 최고점+6cm, 둘레 치마벽, 객석은 Y0 위 덩어리 + 둔덕. 걷는 높이는 Roads.lift 를 감싸 Pungsan.surf(x,z) 로.
- 그리기 호출: 셸(b.mesh) 1 + 석재, 잔디, 가로등 기둥 1 + 등 머리 1 + 무대 빛줄기(가산, 켜질 때만) 1 = 3~4. 450m(휴대폰 300m) 밖은 셸만. 텍스처는 256px 캔버스 2장(패널 격자, 화강석 이음줄).
- 무대 조명: 매일 18:30~22:30, 봄 축제(Mind.eventToday().id==="fest") 17시~01시. Pungsan.show(true/false/null) 로 강제.
- 객석 E: 앉아 쉬기(15분, 체력+15), 조명 켜졌으면 공연 보기(30분). RPGX.interact/hint 합성, 동아리 할 일(Clubs.hereTasks)이 있으면 양보.
- clubs.js place 에 "pungsan" 추가 → clubs-data.js 의 C2 '버들골 축제 무대 합주', C4 '버들골 무대 설치와 리허설' 단계가 at:"pungsan"(무대 중심, 반경 32m).
- **경계**: /tmp/det-wt 의 real-details.js(버들골 실제 디테일)는 Pungsan.zone {x:395.5,z:393,r:36} 안에 물건을 두지 않는다. 풍산마당 구조물(객석, 셸, 광장, 가로등, 무대 조명)은 pungsan.js 담당.
- 스크린샷: `NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/pungsanshot.js OUT` → ps_seats.png(객석 동쪽 끝에서, 사진 각도), ps_stage.png(무대 정면). PS_NIGHT=1 이면 21시.
