---
name: gwanak-custom
description: 관악 RPG 캐릭터 꾸미기(custom.js) 구조, 항목 추가 방법, 멀티 연동, 해금 규칙
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "캐릭터 커스터마이징도 할 수 있게", 이어서 "여러 가지 꾸밀 수 있는 것들을 추가".

- custom.js (index.html에는 assets.js 다음 한 줄). V 키 또는 게임 메뉴 캐릭터 탭의 "👕 꾸미기" 버튼(menus.js char 끝에 한 줄). window.Custom = {S, open, close, set, preset, random, reset, keep, wear, count, pub, avatar, unlocked, OPTS, PRESETS, UNLOCK, unlockAll}.
- 분류 11개(OPTS): hs 머리 모양, fit 윗옷, bt 아래옷, foot 신발, hat, face, neck, back, hand, pet(어깨 위 친구), fx(머리 위 효과) + 색 8개(skin, hair, top, bot, shoe, hatc, packc, accc) + 키 h(0.85~1.15), 체형 w(0.85~1.2). 항목 108가지, 추천 차림 14벌, 옷장 칸 3개(S.slots).
- 모양은 assets.js buildPerson(kind,opt): opt.extra(이름 목록)·색·h·w를 받는다. 새 항목 = ① assets.js "꾸미기 전용 소품" 블록에 if(ex.has("id")) 도형 추가(손에 드는 것은 arm, 다리는 leg) ② custom.js OPTS에 [id, 이름] ③ 필요하면 UNLOCK에 [안내문, 조건 함수]. id는 영문 소문자·숫자 12자 이내(서버 정규식).
- 플레이어 적용: ASSETS.playerOpt 고리 → setPlayerLook이 부른다. S.on이 false면 역할 기본 차림. 미리 보기는 별도 WebGLRenderer, 미리 보기 모델은 ASSETS.forget으로 걷기·LOD 대상에서 뺀다(안 빼면 팔다리가 숨겨짐).
- 멀티: net.js myLook()이 Custom.pub()을 ST.look에 합쳐 저장 때 올림 → server/world.js sanitizeLook이 색(#rrggbb)·id·h·w만 통과 → 다른 화면은 mkBody()가 Custom.avatar(look)으로 그림(look.kind==="c"일 때). 서버는 main push 때 Cloudflare가 자동 배포.
- 해금: 레벨(학사모 10, 꽃다발 15, 날개·천사 고리 20), 전설(기타·방망이·유니폼·모형 로켓·확성기·잉어·해태·불기운·왕관 10개·망토 5개), 도감(고양이, 학식), 여행 스탬프 10(메달), 138동 숨은 것(배달 로봇), 역할, 계절(산타 12월, 붕어빵 11~2월, 아이스크림 6~8월). 시험은 ?custom=all 또는 Custom.unlockAll=true.
- 테스트: tests/customtest.js (21/21). tests/menutest.js의 시작 화면 '새로 시작' 클릭 실패는 이 작업 전부터 있던 것.
- 다음 후보: 걷기 말고 포즈·이모트, 과잠 등판 글자(단과대), 이름표 색, 꾸미기 아이템을 상점·제작과 연결, 사진 모드에서 옷장 열기.
- 처음에 꾸미기(2026-11-29, Youngjae "처음에 꾸밀 수 있게"): ① 역할 고르기 카드에 "👕 먼저 캐릭터 꾸미기" 버튼(#cz-first, custom.js가 #roleGrid를 보고 G.act로 붙임) ② 역할을 고르고 안내 카드·메뉴가 다 닫히면 옷장이 한 번 저절로 열림(S.asked로 한 번만, 추천 차림 탭부터). 사람이 아닌 역할(ASSETS.NONHUMAN)은 건너뜀. webdriver에서는 ②를 끄고 ?custom=first로 켠다(다른 테스트를 가리지 않게).
- 직업 복장 고정(2026-11-30, 사용자 "스님이나 목사 복장 에셋을 만들어줘. 직업이면 고정하게 해줘야지"): custom.js UNI 표. 신분이 monk, pastor 면 fit, bt, foot 과 top, bot, shoe 색(스님은 S.jbald 가 켜져 있으면 hs bald 도)을 직업 복장으로 덮어쓴다. S 값은 그대로라 직업을 바꾸면 원래 차림. 직업 단계 2부터 monkrobe2(가사), clerical2(영대). 손이 비면 단주(beadhand), 작은 책(book). 옷장 슬롯 칩에 🔒와 title "직업 복장 (직업을 바꾸면 풀려요)". pub()이 복장 id 를 실어 남에게도 보임. 메시는 cosmetics.js monkRobe, clerical, LEG monkpants, gomusin. 다른 직업으로 넓히려면 UNI 에 한 줄(메시가 있으면). 검사 tests/uniformnode.js.
