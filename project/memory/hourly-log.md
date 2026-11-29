# 매시간 개선 기록 (편의성·그래픽·성능)

매시간 도는 예약 작업이 회차마다 몇 줄 덧붙인다. 같은 일을 반복하지 않도록 먼저 읽을 것.
측정 도구: `tests/bldgshots.js`(swiftshader 1100×700, 기본 `?gfx=low`, 장면별 renderer.info.render.calls·삼각형, `Q=bld=0`·`HOUR=21`·`VIEWS=gate,lib,...`·`MOBILE=1`).

## 2026-11-29 15:20 KST · 1회차
- 한 일: 건물 병합(240m 칸×외벽 종류) + 셰이더 외관(난간·갓돌·접지 AO·그늘 외벽 되튐빛·건물별 색·옥상 색 섞기·밤 창문 무늬 건물별) 시제품을 만들어 테스트까지 통과(호출 정문 771→557, 인문대 388→264, 공중 644→456). 그런데 push 직전 main에 건물 그래픽 스레드의 `buildings.js`(건물별 재질·facades.json·거리 LOD·파라펫·출입구)가 들어와 겹쳐서 **싣지 않음**. 코드는 `tools/proto/bldg-merge.js`(로드 안 함)에 보관.
- 남긴 것: 측정 도구 `tests/bldgshots.js`.
- 지금 main(buildings.js 포함) 기준 수치 `?gfx=low`: 정문 816호출/201만 삼각형, 도서관 350, 행정관 430, 인문대 444, 공중 694. buildings.js 전(771·289·354·388·644)보다 호출이 늘었다.
- 다음 후보(우선순위):
  1. **나무가 삼각형의 대부분**: Kenney 나무 InstancedMesh 2개가 지도 전체 8000그루(휴대폰 3500)를 한 메시로 그려 low에서도 장면 ~190만 삼각형(+그림자 패스, 20개 메시가 castShadow). 칸별 분할·먼 나무 저폴리 LOD. details.js(계절 instanceColor, geometry uuid 비교)·render.js(바람 onBeforeCompile, findTrees count>300·castShadow)·landmarks.js(행렬 0)가 큰 두 메시를 찾아 쓰니 함께 맞출 것.
  2. **건물 멀리용 병합**: buildings.js 멀리용(벽+지붕 2그룹) 건물 중 재질 배열이 같은 것끼리 칸별 병합(시제품 참고). 원래 b.mesh 는 visible=false 로 두면 레이캐스트·tour.js 겨울 옥상이 그대로 됨(three 레이캐스트는 visible 을 안 봄). 건물 스레드와 겹치지 않게 buildings.js 안에서 하거나 BUILDINGS API 고리 필요.
  3. **그늘진 외벽이 너무 어둡다**: hemi 0.9(r160 Lambert 는 /π)라 해 반대쪽 외벽이 거의 검게 나옴(행정관 흰 콘크리트도 짙은 회색). 시제품은 벽 재질에 되튐빛(해·하늘빛 비례 uniform ×0.075/0.05)을 더해 해결 → buildings.js 재질이나 render.js 쪽에 넣을 것.
  4. 휴대폰(390×844) UI가 3D 화면을 거의 다 가림: 상단 조작판+목표 추적기+스탬프 카드+정류장 안내+조이스틱이 한꺼번에. 추적기 접기 기본값·스탬프 카드 자동 닫기.
  5. 카메라가 플레이어에 가까울 때 내 이름표가 화면 가운데를 크게 가림.
