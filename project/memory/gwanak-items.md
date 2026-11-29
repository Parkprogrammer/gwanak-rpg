# 아이템 드랍, 채집, 제작, 상점 (items-data.js, items.js, shops.js)

사용자 요청(2026-11-29): "아이템 드랍이나 아이템 제조 등 컨셉도 넣자", "장비도 학과나 다양한 곳의 재료를 모아야 할 수 있고, 그 내용이 각 학과의 특성에 있으면 좋을 것 같아. 상점 개념도 넣고".

- 자료는 items-data.js 하나(재료, 학과, 채집 지점, 드랍 원천, 제작대, 레시피, 상점). 검증 `node tests/itemscheck.js`.
- 재료 개수는 rpg-deep.js 재료 주머니(X._deep.D.mat)를 같이 쓴다. 저장 inventory.materials. 새 재료 이름은 X._deep.MATS에 넣어 기존 꾸러미, 선물 화면에도 보인다.
- 전설 23, 24집의 학과 퀘스트 재료(m_ id 17종)는 같은 id로 정식 재료. legends.js giveMat이 Items.give(id,1)을 부른다. 퀘스트 dept 태그와 학과 id가 다른 것은 DEPT_ALIAS(natsci→sci, arts→art, life→home).
- 드랍 원천은 다른 모듈을 고치지 않고 상태 값을 지켜본다(poll 0.5초): Wild.mons st "down", RPGX._.W.boss, CampusLife.S.boss, X._deep.D.wins, Peak.Z.deep.boss+raid.clears, CampusLife.S.inc+Legends.S.events+R.evDone, Gigs.S.n. 저장을 불러오면 기준값을 다시 잡는다(rebase).
- 하루 상한: Balance.caps에 loot(item 45), trade(money 40000)를 런타임에 넣는다(balance.js는 안 고침).
- 장비 품질은 별도 아이템 id(cr_x, cr_x_q2, cr_x_q3). 장비 특성 pk(craft, luck, gather, sell, buy, gig, busk, talk, study)는 Items.perk(k). talk, study는 아직 표시만(솜씨 경험치에 곱하지 않음).
- 소모품의 hp, mp 값은 vitals.js(Vitals.item, rpg-world useItem 경유)가 HP, MP 회복으로 읽는다. st는 기력(체력).
- 장비 표시 UI는 다른 작업(캐릭터 정보 창) 몫. 연결은 Items.equipInfo() → {slot:{id,n,rar,color,fx,pk,q}}.
- rpg-world.js에는 세 군데만 손댔다: bagCard 버튼 data-id와 보관 슬롯(deco, quest), 끝에서 Items.bagExtra(), shopCard 첫 줄에서 Shops.legacy.
- 전설 팩 가게(Legends.L.shops)는 shops.js absorb()가 같은 동 상점에 합치고 L.shops에서 뺀다.
- 상점(shops.js): 재료를 상점에서 사는 값은 기준 값 2.2배(드랍, 채집이 주 공급), 할인 합쳐도 60% 아래로 안 내려감. 판매가는 35%(장비 sell 최대 +25%). itemscheck가 모든 재료, 제작품에 대해 판매가 < 최저 구매가를 확인.
