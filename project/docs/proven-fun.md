# 호평받은 재미 장치 조사와 적용 (proven-fun)

> 2026-11-29, 요청(사용자): "이런 류의 게임에 들어가는 재미 요소가 있고, 굉장히 호평의 적용하기 좋은 요소가 있다면 적용해줄래?"
> 구현 파일: `fun-hub.js`, `emote-wheel.js`, `bench-poem.js`, `dorm-room.js`, `festival-days.js`, 위키 `wiki/pages/proven-fun.md`, 테스트 `tests/provenfun.js`

다른 게임의 이름, 그림, 문구는 게임 안에 쓰지 않았다. **패턴만** 빌리고 이름, 문장, 연출은 서울대 맥락으로 새로 만들었다.

## 1. 조사: 무엇이, 왜 호평받았나

| 장치 | 대표 게임 | 호평 이유(리뷰, 인터뷰) | 출처 |
| --- | --- | --- | --- |
| 조용한 명소 활동(하이쿠) | 고스트 오브 쓰시마 | 진행에 필요 없고 보상이 작아서 '의무'가 아니라 '하고 싶어서' 한다. 개발자: 하이쿠 15개를 해야 레벨이 오르는 식이 아니라 "자기 방식으로 즐기는 맞춤형 순간"이라 다행. 지도 표식 쫓기식 잡일에 대한 반작용 | [GamesRadar](https://www.gamesradar.com/uk/ghost-of-tsushima-succeeds-by-finding-space-for-quiet-reflection-in-a-world-scarred-by-violence/), [Goomba Stomp](https://goombastomp.com/ghost-of-tsushimas-haiku-help-an-already-great-game-stand-out/), [Kotaku](https://kotaku.com/i-asked-an-expert-to-read-my-ghost-of-tsushima-haiku-h-1844458633) |
| 날짜 고정 계절 축제 | 스타듀 밸리 | 일상 고리에 변화를 주되 압도하지 않는다. 경쟁형 축제는 공략 이야기를 만들고, 사람들이 서로 경험을 비교한다. 실제 축제철의 즐거움을 닮았다 | [The Boar](https://theboar.org/2025/03/celebrating-the-seasons-a-look-at-festivals-in-farm-life-sims), [GameRant](https://gamerant.com/stardew-valley-seasonal-festivals-spring-summer-fall-winter-minigames/), [Stardew 위키](https://stardewvalleywiki.com/Festivals) |
| 하우징 + 평가 | 동물의 숲 | 공간을 마음대로 바꾸는 자유와 자기 취향 표현. 평가는 색 맞춤, 가구 세트, 벽/바닥까지 본다 → '조금만 더' 고치게 만드는 기준 | [Real Homes](https://www.realhomes.com/features/how-to-design-the-perfect-home-in-animal-crossing-new-horizons), [Destructoid](https://www.destructoid.com/reviews/review-animal-crossing-happy-home-designer/) |
| 단계별 인연(컨피던트) | 페르소나 5 | 관계가 게임 보상(특전)으로 이어지고, 이미 있는 캐릭터를 깊게 만들며, 쌓기 쉽고 잃기 어렵다 | [Game Developer](https://www.gamedeveloper.com/design/s-links-to-confidants-an-evolution-of-character-interaction-) |
| 말 없는 사회적 몸짓 | Sky, 저니 | 손잡기, 선물 같은 비언어 상호작용이 공감을 만들고, 관계가 깊어질수록 할 수 있는 게 늘어 둘 다 이득 | [Game Developer](https://gamedeveloper.com/design/using-emotion-to-drive-social-play-in-i-sky-children-of-the-light-i-), [PC Gamer](https://pcgamer.com/games/mmo/nobody-is-born-toxic-says-journeys-creative-director-while-preparing-to-launch-the-kindest-mmo-on-pc) |
| 의자, 앉아 놀기 | 메이플스토리 | 의자 수집과 마을에 앉아 수다 떠는 문화(전투 없는 사교 공간) | [TheSmartLocal](https://thesmartlocal.com/read/maplestory-memories/), [Kotaku](https://kotaku.com/theres-an-official-maplestory-gaming-chair-and-its-prec-1842393708) |
| 서버 전체 공동 목표 | 포켓몬 GO | 전 세계가 같이 채우면 모두가 보상(예: 선물 보내기 챌린지 → 모두에게 특별 연구) | [Pokémon GO 공지](https://pokemongo.com/news/strength-in-numbers-global-challenge-2025) |
| 작은 상호작용의 매력 | A Short Hike | 짧고 친절한 상호작용과 탐험 그 자체의 기분 | [GameSpot](https://Gamespot.com/reviews/a-short-hike-review/1900-6417553/), [Nintendo Life](https://nintendolife.com/reviews/switch-eshop/a_short_hike) |

## 2. 이미 있는 것과의 겹침 확인

| 후보 | 이미 있는 것 | 판단 |
| --- | --- | --- |
| 인연 랭크 | npc-mind.js 관계 단계(낯선→아는→친구→단짝), 선물, 생일, rpg-life.js 하트, 우정 | **보류**. 단계, 선물은 이미 있다. 남은 차이는 '단계별 이야기 장'인데 콘텐츠량이 커서 1~2일에 질이 안 나온다 |
| 공동 목표 | 공동 보스, 번개 모임(net.js) | **보류**. 누적 카운터를 서버(world.js, 다른 스레드)에 둬야 한다. 아래 '다음 일'에 설계만 |
| 줍는 손맛(낙엽, 반딧불) | collect.js 빛알 250개(밤 빛알 포함), tour.js 계절 한정 | **축제 미니게임으로 흡수**(단풍 줍기, 꽃잎 담기 '받기' 게임) |
| 사진 도전 과제 | tour.js 사진 미션 12개 | 제외 |
| 축제 | rpg-more.js 매주 토요일 잔디광장 축제(게임 시각), rpg-life.js 학기 주간 체인, tour.js 10/15 스탬프 | **다르게**: 실제 날짜 달력, 하루 첫 판 보상, 그해 한정 기념품. 기존 것과 이름, 장소 안 겹치게 |
| 방 꾸미기 | clubs.js 동방 꾸미기(DECO 9종, 동아리 공용) | **개인 방은 없음** → 구현 |
| 이모트 | net.js 이모지 버튼(멀티 전용, 몸 움직임 없음) | **몸짓, NPC 반응은 없음** → 구현, 접속 중이면 net.js 이모지도 같이 |

## 3. 순위 (가치 ÷ 노력)

| 순위 | 장치 | 가치 | 노력 | 고른 이유 |
| --- | --- | --- | --- | --- |
| 1 | 몸짓 휠 + 앉기 + NPC 반응 | 중상 | 하 | 처음 하는 사람도 바로 웃는다. 혼자서도, 멀티에서도 의미. 다른 장치(벤치)의 기반 |
| 2 | 시 한 줄 벤치 | 상 | 하 | 캠퍼스의 실제 명소를 '머무는 곳'으로 만든다. 보상이 작아야 호평이라는 근거가 분명. 콘텐츠는 문장 몇십 줄 |
| 3 | 계절 축제 달력 | 상 | 중 | 실제 학사 분위기와 딱 맞고 '다시 올 날'을 만든다. 미니게임 3종을 10개 축제가 돌려 쓴다 |
| 4 | 기숙사 방 꾸미기 | 상 | 중 | 다른 모든 장치의 보상이 모이는 곳(기념품, 시 액자, 표창). 3D 비용 0인 2D 캔버스 |
| 5 | 공동 목표 | 중상 | 중(서버) | 서버 손대야 해서 보류 |
| 6 | 인연 이야기 장 | 상 | 상(콘텐츠) | 기존 관계 단계 위에 나중에 |

## 4. 구현 요약

- **fun-hub.js** — 입구 하나(🎐 놀거리). `window.Panels.register`가 있으면 그쪽으로 옮겨 붙고 HUD 버튼을 치운다. 알림은 `window.Notify`(push 또는 함수) → 없으면 `__g.toast`.
- **emote-wheel.js** — Z/😀. 몸짓 8개, 자세는 assets.js 리그(팔, 다리 피벗)를 몸짓 중에만 rAF 하나로 덮어쓴다(assets의 걷기 애니메이션 다음에 돌아 다음 렌더에 반영). 움직이면 끝. NPC 7m 안이면 말풍선 대답. 보상은 NPC마다 실제 하루 한 번 `Balance.grant("social","emote:<id>",{xp:4})`.
- **bench-poem.js** — 명소 9곳 벤치(InstancedMesh 1개). 앉으면 레터박스와 함께 세 줄을 3개 중 하나씩. 줄 후보는 날짜, 계절, 시각 시드. 자리마다 처음 xp 40, 그 뒤 하루 한 번 xp 10(`explore`), 체력 +8(하루 3번). 전부 모으면 '시 액자'.
- **dorm-room.js** — 2D 등각 캔버스 방(8×7 + 벽 15칸). 기본 가구, 매일 택배 선물, 생협 주문(돈, 15분 뒤 도착 — 기다림), 축제, 벤치 기념품. 사감 점검 점수(세트, 어울림, 필수품, 화분, 기념품, 통로)와 주 1회 보상 `Balance.grant("daily","dorm:inspect")`. 방 코드(GR1.…)로 구경, PNG 저장.
- **festival-days.js** — 실제 날짜 연 10회. 축제 기간에만 깃발 표식(메시 3)과 길찾기 목표. 미니게임 받기, 박자, 기억. 하루 첫 판만 `Balance.grant("event","fest:<id>")` + 토큰, 토큰으로 그해 한정 기념품(방 가구).

## 4-1. 키와 UI 스레드
- 새 키는 `Z`(몸짓 휠)와 `U`(내 방) 둘. 2026-11-29 main에는 이 키를 쓰는 곳이 없다. 설정 창 조작 목록(ui.js)에 적었다.
- UI 스레드의 휠 메뉴와 겹칠 수 있어 `window.KeyOwners` 약속을 둔다. 비어 있을 때만 `z:"emote"`, `u:"dorm"`을 차지하고, 키를 누를 때마다 주인인지 확인한다. 휠 메뉴가 `KeyOwners.z`를 자기 이름으로 덮으면 몸짓 휠은 Z에서 손 떼고 😀 버튼과 놀거리로만 열린다. 몸짓 휠이 열려 있을 때만 숫자 1~8을 가로챈다.
- 알림은 `window.Notify`(push 또는 함수), 묶음은 `window.Panels.register`가 생기면 그쪽으로. 아직 main에는 둘 다 없어 기존 토스트와 🎐 버튼으로 동작한다.

## 5. 보상, 부정 방지 원칙
- 모든 경험치, 돈은 `Balance.grant`(하루 상한, 반복 감소, 연타 막기). 체력은 `Balance.gate(...,"st")` 뒤 `Balance.pass`.
- 보상 자격 자체를 실제 날짜(하루, 주)로 묶어 반복 파밍은 시도해도 0이다(연습 판, 감상만 허용).
- 꾸미기, 시첩, 기념품처럼 **숫자가 아닌 보상**을 중심에 둔다(core-loop 원칙과 같음).

## 6. 성능
- 평상시 프레임 비용: 몸짓, 축제 미니게임 rAF는 그때만. 상시 타이머는 축제 2초, 택배 20초 간격 한 번씩.
- 그리기 호출: 벤치 +1(InstancedMesh), 축제 기간에만 표식 +3(600m 밖이면 숨김). 방은 2D 캔버스라 3D 장면과 무관.
- 새 텍스처, 모델 내려받기 없음.

## 7. 다음 일
- **공동 목표**(서버): `world.js`에 `ev:goal` 저장 키(주간 목표 id, 누적 n, 목표치), 클라이언트는 축제 하루 첫 판, 시 한 편, 사감 점검 때 `{t:"goal",k}`를 보내고(캐릭터당 하루 상한), 달성하면 접속 중인 모두에게 `event{t:"goalDone"}` → 축제 토큰 +1. 다른 스레드(멀티) 승인 필요.
- 인연 이야기 장: npc-mind 단짝 단계 NPC에게 3~5장짜리 짧은 이야기, 장마다 특전.
- 방 코드 대신 멀티에서 '이웃 방 놀러 가기'(서버 세이브 묶음의 `gwanak-dorm-v1` 공개 일부).
- i18n 사전에 새 문구 넣기.
