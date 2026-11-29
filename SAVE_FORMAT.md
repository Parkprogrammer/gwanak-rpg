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
