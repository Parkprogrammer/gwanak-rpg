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
  party:[{id,name,arch,bond}] }
```

API: `collect()`, `validate(o)`(문제 없으면 null), `apply(o,{keepTime})`, `save(slot,silent)`, `load(slot)`, `read(slot)`, `list()`, `del(slot)`, `exportFile(slot|null)`, `importFile(File,slot?)`, `presence()`, `grant({xp,money,items[],materials{},note,title,silent})`, `schedToday()`, `saveCard()`.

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

`character.role`에 올 수 있는 값이 늘었습니다: `cook, exchange, gosi, alum, visitor, resident, pungsu` (기존 `student, grad, prof, staff, hiker, driver, cat, rider, guard, duck`). 라이더·지킴이·오리의 집계는 rpg-jobs.js가 `gwanak.jobs.v1`에 따로 둔다. 관악페이·가방·장비·칭호·도감·배지·부탁은 신분을 바꿔도 함께 씁니다.

## 목표 수첩 (rpg-goals.js)

`progress.goals = { v:1, stars:{role:{goalId:0~3}}, peak:{"role:key":최고값}, t:{role:{walk,talks,night,earn,days,ride,lastDay}}, daily:{day,role,items:[{g,need,base,done}],all}, streak, streakDay, dailyDone, tier:{role:n}, combos:["a+b"], ranks:{role:0~3} }`

없는 저장은 빈 수첩으로 시작합니다. 이미 쌓인 집계가 있으면 불러온 직후 별이 한꺼번에 들어옵니다.
