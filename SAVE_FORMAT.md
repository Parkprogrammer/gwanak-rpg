# 관악 RPG 저장 형식 v2 (window.RPGSave, rpg-deep.js)

localStorage 키: `gwanak.rpg.v2.<slot>`, 슬롯 `auto`, `1`, `2`, `3`. 자동 저장은 rpg-more.js가 20초마다, 창을 닫을 때 `RPGSave.save("auto",true)`로 합니다. 예전 `gwanak.rpg.v1`은 `load("auto")`/`list()`에서 v2로 바꿔 읽습니다.

```
{ format:"gwanak-rpg-save", version:2, savedAt:ISO, game:{day, minute, t},
  character:{ role, roleName, rank, level, xp, title, titles[], achievements[], perks[], stats{STA,INT,CHA,LUK},
              skills{id:rank}, sp, spGot, st, gpa, rep, money, major, dept, club, pos{x,z}, look, timetable[code], lab, office },
  inventory:{ bag[itemId], equipped{head,body,feet,acc}, materials{paper,bean,wire,yarn,herb,fur,chip}, customItems{id:item} },
  progress:{ counters, roleStats, stamps[], climb, events[], bosses[], story{done,active,step,shinyFound}, more{...},
             badges[], dex{buildings,foods,cats}, quests[{rpg,kind,type,title,done,from{npc|name},target{b|c|cat},reward}],
             dungeonDay, battles, wins },
  party:[{id,name,arch,bond}],
  ext:{ life:{...} } }   // 5차부터, 선택 항목
```

### ext (확장 상태, 2026-11-29 5차)

`RPGSave.register(key,{collect,apply})`로 붙인 모듈의 상태가 `ext[key]`에 들어갑니다. 버전은 2 그대로이며 `ext`가 없는 옛 세이브도 그대로 읽힙니다(그때 각 모듈의 `apply(undefined)`가 기본값으로 초기화). 모듈이 세이브를 적용한 뒤에 늦게 등록되면 마지막으로 적용한 `ext`를 바로 넘겨받습니다.

`ext.life` (rpg-life.js, `v:1`):
```
{ v:1,
  cook:{serve,ok,tot,rush,perfect,menus[],prep,regs{"npcId:이름":{name,arch}},seen{"npcId:이름":n},special,rushDone["day:끼니"],lastRush},
  sem:{cur(체인 id|null),step,base,occ:"id:주차",done{id:횟수}},
  board:{day,week,offers[],weekly[],active[{uid,tpl,kind,weekly,client,title,ask,b,bl,key,n,base,area,arch,phase,done,rw{xp,money,mats,items,rep,coin}}],doneN,coin,streak,lastDay,seq},
  fr{"npcId:이름":{p(우정 0~1000, 100=♥1),g(선물한 날),t(대화한 날),ev[본 하트 이야기]}}, links{id:횟수}, facts[사실 카드 id], dish[학식 도감 이름], bundles[꾸러미 id],
  quizOk, gifts, cnt:{talk,walk,catpet,mats,rides,visits,talkA{arch:n}},
  day:{oh,vip,doc,greet,cookcat,lost,errand}, ohReq:{id,b}|null, errand, lostId, absent[npcId], waitedSeen }
```
NPC 키는 `id:이름`이라 이름이 달라진 NPC의 기록은 무시됩니다. 조리사 역할은 `character.role:"cook"`, `presence().look:"staff"`(식당 직원 외형). 기사 답례용으로 `progress.more.waited/waitDay`가 추가됐습니다(숫자, 자동 포함).

API: `register(key,{collect,apply})`, `ext`(등록된 모듈), `collect()`, `validate(o)`(문제 없으면 null), `apply(o,{keepTime})`, `save(slot,silent)`, `load(slot)`, `read(slot)`, `list()`, `del(slot)`, `exportFile(slot|null)`, `importFile(File,slot?)`, `presence()`, `grant({xp,money,items[],materials{},note,title,silent})`, `schedToday()`, `saveCard()`.

`presence()` = `{role, roleName, rank, level, title, look, pos{x,z}, yaw, inside, party[], sched:[{h,m,b,what}] (최대 8개)}`.

형식을 바꾸면 version을 올리고 이 문서와 validate/마이그레이션을 같이 고칩니다.

## 신분 시스템 확장 (rpg-ids.js, 버전은 2 그대로)

`rpg-ids.js`가 `RPGSave.collect/apply/presence`를 감싸 `progress.jobs`를 덧붙입니다. 없는 저장도 그대로 읽습니다(지갑이 빈 상태로 시작).

```
progress.jobs = { v:1,
  wallet:{ <role>:{lv,xp,perks[],s{},cnt{},stamps[],climb,dept,lab,office,major,tt[code],club,stats{STA,INT,CHA,LUK},skills{},sp,spGot,step} },  // 신분증마다 따로 크는 것
  unlocked:[role], rings:[role],            // 열린 신분, 봉인의 고리(Lv 3 이상)
  meta:{rides,meals,study,tourTalk,nightBudle,jaha,switches,maxLv,grad1,grad2,path},  // 해금 판정용 평생 집계
  sub:{staff|hiker:key}, subDone:{role:1}, s:{ <role>:{...신분별 진행} }, gigDay }
```

`character.role`에 올 수 있는 값이 늘었습니다: `cook, exchange, gosi, alum, visitor, resident, pungsu` (기존 `student, grad, prof, staff, hiker, driver, cat, rider, guard, duck`). 라이더, 지킴이, 오리의 집계는 rpg-jobs.js가 `gwanak.jobs.v1`에 따로 둔다. 관악페이, 가방, 장비, 칭호, 도감, 배지, 부탁은 신분을 바꿔도 함께 씁니다.

## 목표 수첩 (rpg-goals.js)

`progress.goals = { v:1, stars:{role:{goalId:0~3}}, peak:{"role:key":최고값}, t:{role:{walk,talks,night,earn,days,ride,lastDay}}, daily:{day,role,items:[{g,need,base,done}],all}, streak, streakDay, dailyDone, tier:{role:n}, combos:["a+b"], ranks:{role:0~3} }`

없는 저장은 빈 수첩으로 시작합니다. 이미 쌓인 집계가 있으면 불러온 직후 별이 한꺼번에 들어옵니다.

`ext.items` (items.js, `v:1`): `{day, drop(오늘 드랍 수), known{레시피:1}, seen{재료:누적}, made{레시피:수}, gat{채집지점:재생성 시각 ms}, auto(자동 줍기), cheatMats, tot{drop,craft,gather}, best(걸작 수)}`. 재료 개수 자체는 `inventory.materials`.
`ext.shops` (shops.js, `v:1`): `{day, n(오늘 판 횟수), money(오늘 판 돈), tot}`.
