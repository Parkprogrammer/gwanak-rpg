// 밸런스, 부정 보상 막기 확인 (balance.js)
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/balancetest.js /tmp/bal
// 1) balance.js 없이 구멍 재현(소품 E 연타, 저장 되돌려 다시 굴리기, E 누르고 있기)
// 2) balance.js 주입(page.addScriptTag) 뒤 같은 연타 → 보상이 상한 안에 머무는지
// 3) 정상 플레이 1게임일(수업, 학식, 대화, 사건, 소품, 스탬프, 도서관) → 보상이 크게 줄지 않는지(반복 감소, 상한만, 곡선 제외)
// 4) 배속 ×60 + 잠자기 반복 → 하루 보상 한도가 실제 시간만큼만 회복
// 5) 같은 NPC 반복(고양이 역할 애교) → 반복 감소
// 6) 서버(server/world.js) 공동 보스: 지금 코드 vs 제안 패치(임시 사본)로 피해 조작, 탭 여러 개 연타 비교
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const URL=process.argv[2],OUT=process.argv[3]||'/tmp/bal';fs.mkdirSync(OUT,{recursive:true});
const res={},checks=[];const ok=(c,m)=>{checks.push([!!c,m]);console.log((c?'✓ ':'✗ ')+m);};
const W=ms=>new Promise(r=>setTimeout(r,ms));
if(process.env.SERVER_ONLY){(async()=>{const r=await serverBoss(process.env.SPOTS?JSON.parse(process.env.SPOTS):{});console.log('SERVER',JSON.stringify(r));})().catch(e=>{console.error(e);process.exit(1);});}
else (async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+'?server=off&role=student',{waitUntil:'commit'});
await p.waitForFunction(()=>window.FUN&&FUN.ready&&window.__rpg&&window.RPGSave&&window.__g&&window.RPG&&RPG._,null,{timeout:300000});
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle&&GameMenu.hideTitle();}catch(_){}});
await p.waitForTimeout(1500);
await p.evaluate(()=>{if(__rpg.started&&__rpg.role==='student')return;try{if(window.RPGJobs&&RPGJobs.begin)RPGJobs.begin('student',{quiet:true});else RPG._.startRole('student');}catch(e){RPG._.startRole('student');}});
await p.waitForFunction(()=>__rpg.started,null,{timeout:30000});
await p.waitForTimeout(1500);
await p.evaluate(()=>{__g.setSpeed(1);window.T={
  tot(){const R=__rpg;let t=R.xp;for(let l=1;l<R.lv;l++)t+=60+40*l;return t;},
  snap(){return {xp:T.tot(),pay:__g.P.pay,rep:__g.P.rep,st:Math.round(__g.P.st),lv:__rpg.lv,t:__g.t};},
  click(re){const bs=[...document.querySelectorAll('#cacts button')];const x=bs.find(x=>new RegExp(re).test(x.textContent));if(!x)return false;x.click();return x.textContent;},
  close(){__g.closeCard();if(__rpg.queue)__rpg.queue.length=0;try{window.Custom&&Custom.close&&Custom.close();}catch(_){}},
  at(spot,dx=0.8){__g.P.inside&&__g.exitBuilding();__g.P.x=spot[0]+dx;__g.P.z=spot[1]+dx;},
  lastToast(){const t=document.getElementById('toasts');return t&&t.lastElementChild?t.lastElementChild.textContent:'';}};
  T.close();});
const snap=()=>p.evaluate(()=>T.snap());
const settle=ms=>p.waitForTimeout(ms||250);

/* ── 1. 구멍 재현 (balance.js 없음) ── */
async function trailSpam(n,gap){await p.evaluate(()=>{T.close();T.at(ASSETS.spots.trail[0],1.5);});await settle(400);
  const s0=await snap(),t0=Date.now();let clicks=0;
  for(let i=0;i<n;i++){await p.evaluate(()=>T.close());await p.keyboard.press('e');if(await p.evaluate(()=>T.click('입구에서 사진만')))clicks++;if(gap)await W(gap);}
  const s1=await snap();await p.evaluate(()=>T.close());return {n,clicks,xp:s1.xp-s0.xp,st:s1.st-s0.st,sec:(Date.now()-t0)/1000};}
async function vendScum(k){await p.evaluate(()=>{T.close();__g.P.pay=Math.max(__g.P.pay,50000);T.at(ASSETS.spots.vend[0],1.0);});await settle(400);
  const save=await p.evaluate(()=>{window.__sv=RPGSave.collect();return true;});const outs=[];
  for(let i=0;i<k;i++){await p.evaluate(()=>{T.close();RPGSave.apply(window.__sv);T.at(ASSETS.spots.vend[0],1.0);});await settle(300);
    await p.keyboard.press('e');await settle(80);outs.push(await p.evaluate(()=>{const c=document.getElementById('card');return (!c.hidden?document.getElementById('cwho').textContent+': ':'')+T.lastToast();}));}
  await p.evaluate(()=>T.close());return {outs,distinct:new Set(outs).size};}
async function holdE(){await p.evaluate(()=>{T.close();T.at(ASSETS.spots.trail[0],1.5);window.__ic=0;if(!RPGX.__cnt){const f=RPGX.interact;RPGX.interact=(...a)=>{window.__ic++;return f(...a);};RPGX.__cnt=1;}});await settle(400);
  await p.keyboard.down('e');for(let i=0;i<20;i++){await p.keyboard.down('e');await W(30);}await p.keyboard.up('e');await settle(100);
  const n=await p.evaluate(()=>window.__ic);await p.evaluate(()=>T.close());return n;}
res.before={trail:await trailSpam(30,0),vend:await vendScum(6),holdE:await holdE()};
console.log('BEFORE',JSON.stringify(res.before));
ok(res.before.trail.xp>=60,`구멍 재현: 등산로 '입구에서 사진만' 30연타 → +${res.before.trail.xp} XP (${res.before.trail.sec.toFixed(1)}초)`);
ok(res.before.vend.distinct>1,`구멍 재현: 저장 되돌려 자판기 다시 굴리기 6번 → 결과 ${res.before.vend.distinct}가지`);
ok(res.before.holdE>=6,`구멍 재현: E 누르고 있기 → 상호작용 ${res.before.holdE}번`);

/* ── 2. balance.js 주입 ── */
await p.addScriptTag({url:'http://game.local/balance.js'});
await p.waitForFunction(()=>window.Balance&&Balance.ready,null,{timeout:20000});
await p.evaluate(()=>{Balance._reset({play:1e6});});   // 너그러운 첫 60분은 지난 것으로
res.after={trail:await trailSpam(100,0)};
await p.evaluate(()=>Balance._reset({play:1e6}));
res.after.trailSlow=await trailSpam(12,1000);           // 천천히 반복해도 같은 대상은 줄어든다
res.after.vend=await vendScum(6);res.after.holdE=await holdE();
console.log('AFTER',JSON.stringify(res.after));
ok(res.after.trail.xp<=12,`연타 100번 → +${res.after.trail.xp} XP (전 30번에 +${res.before.trail.xp})`);
ok(res.after.trailSlow.xp<=14&&res.after.trailSlow.xp>=4,`천천히 12번(1초 간격) → +${res.after.trailSlow.xp} XP (반복 감소, 원래 ${12*3})`);
ok(res.after.vend.distinct===1,`저장 되돌려 다시 굴리기 → 결과 ${res.after.vend.distinct}가지 (시드 고정)`);
ok(res.after.holdE<=2,`E 누르고 있기 → 상호작용 ${res.after.holdE}번`);

/* ── 3. 정상 플레이 1게임일 ── */
await p.evaluate(()=>{Balance.cfg.CURVE_FROM=999;Balance._reset({play:1e6});T.close();__g.P.pay=20000;__g.P.st=100;});
const day0=await snap();const steps=[];
const skipTo=async h=>p.evaluate(h=>{const m=Math.round(h*60-(__g.t%1440));if(m>0)__g.skipMinutes(m);T.close();},h);
async function prop(name,btn){const r=await p.evaluate(n=>{const s=ASSETS.spots[n];const sp=Array.isArray(s)?s[0]:(s&&s.list?s.list[0]:s);if(!sp)return false;T.close();T.at(sp,n==='trail'?1.5:0.9);return true;},name);if(!r)return;
  await settle(350);await p.keyboard.press('e');await settle(60);if(btn)await p.evaluate(b=>T.click(b),btn);await settle(60);await p.evaluate(()=>T.close());steps.push('prop:'+name);}
async function gateShot(){await p.evaluate(()=>{T.close();const g=ASSETS.gate.position;__g.P.x=g.x+5;__g.P.z=g.z+5;});await settle(350);await p.keyboard.press('e');await settle(60);await p.evaluate(()=>T.click('브이'));await p.evaluate(()=>T.close());steps.push('gate');}
async function talk(n){const r=await p.evaluate(n=>{const P=__g.P;const L=__g.npcs.filter(x=>!x.isCat&&x.vis!==false).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z)).slice(0,n);const out=[];
  for(const x of L){T.close();__g.openTalk(x);const bs=[...document.querySelectorAll('#cacts button')].filter(b=>!/닫기|뒤로|그만/.test(b.textContent));if(bs[0]){out.push(bs[0].textContent);bs[0].click();}
    const b2=[...document.querySelectorAll('#cacts button')].filter(b=>!/닫기|뒤로|그만/.test(b.textContent));if(b2[0]&&/요즘|어때|얘기/.test(b2[0].textContent))b2[0].click();T.close();}return out;},n);steps.push('talk:'+r.length);}
async function attend(c){await skipTo(c.h-0.15);await p.evaluate(i=>{const c=__g.P.classes[i];const b=c.b;const d=__g.NODES[b.door]||b.c;T.close();__g.P.inside&&__g.exitBuilding();__g.P.x=d[0];__g.P.z=d[1];__g.enterBuilding(b);__g.attendCheck();T.close();},c.i);
  await settle(300);await p.evaluate(()=>{__g.skipMinutes(4);});await settle(300);await p.evaluate(()=>{T.close();__g.exitBuilding();T.close();});steps.push('class');}
async function building(sel,btns){await p.evaluate(s=>{T.close();__g.P.inside&&__g.exitBuilding();const b=eval(s);const d=__g.NODES[b.door]||b.c;__g.P.x=d[0];__g.P.z=d[1];__g.enterBuilding(b);__g.renderBuildingCard(b);},sel);await settle(200);
  for(const x of btns){await p.evaluate(x=>{T.click(x);},x);await settle(150);await p.evaluate(s=>{const b=eval(s);if(document.getElementById('card').hidden||!document.querySelector('#cacts button'))__g.renderBuildingCard(b);},sel);}
  await settle(300);await p.evaluate(()=>{T.close();__g.exitBuilding();T.close();});steps.push('bld:'+btns.join('+'));}
async function events(k){const r=await p.evaluate(k=>{const A=RPG._;const L=A.EVENTS.filter(e=>(!e.roles||e.roles.includes(__rpg.role))&&!__rpg.evDone.has(e.id)&&(()=>{try{return e.when();}catch(_){return false;}})()).slice(0,k);
  for(const e of L){T.close();A.runEvent(e);const bs=[...document.querySelectorAll('#cacts button')];const pick=bs.find(b=>!/−|원\)/.test(b.textContent))||bs[0];pick&&pick.click();T.close();}return L.length;},k);steps.push('events:'+r);}
const classes=await p.evaluate(()=>__g.P.classes.map((c,i)=>({i,h:c.h,name:c.name,st:c.st})).filter(c=>c.st==='todo').sort((a,b)=>a.h-b.h));
await gateShot();await prop('board','포스터');
const morning=classes.filter(c=>c.h<12),after=classes.filter(c=>c.h>=13);
for(const c of morning)await attend(c);
await talk(3);await skipTo(12.1);await building('__g.FOODS[0]',['점심']);
await events(2);await prop('parasol','15분');
await p.evaluate(()=>{const P=__g.P;const s=ASSETS.spots.jaha;if(s){T.close();P.x=s[0]+3;P.z=s[1]+3;}});await settle(350);await p.keyboard.press('e');await settle(60);await p.evaluate(()=>{T.click('멍 때리기');T.close();});steps.push('duck');
for(const c of after)await attend(c);
await talk(3);await p.evaluate(()=>{const ids=Tour.LM.filter(L=>!Tour.S.stamps[L.id]).slice(0,4).map(L=>L.id);ids.forEach(id=>Tour.stampNow(id,true));});steps.push('stamps:4');
await skipTo(Math.max(16,await p.evaluate(()=>__g.hourOf())));await building('__g.LIB',['한 시간 공부','한 시간 공부']);
await events(2);await skipTo(17.8);await building('__g.FOODS[0]',['저녁']);await prop('vend');
await skipTo(21.2);await p.evaluate(()=>{T.close();__g.sleep();});await settle(1500);await p.evaluate(()=>T.close());
const day1=await snap();const st3=await p.evaluate(()=>Balance.stats());
const sum=(o,c)=>Object.values(o).reduce((a,x)=>a+((x||{})[c]||0),0);
res.normal={steps,day0,day1,req:st3.req,got:st3.got,spent:st3.spent,xpReq:sum(st3.req,'xp'),xpGot:sum(st3.got,'xp'),payReq:sum(st3.req,'money'),payGot:sum(st3.got,'money')};
console.log('NORMAL',JSON.stringify(res.normal));
ok(res.normal.xpReq>0&&res.normal.xpGot>=0.85*res.normal.xpReq,`정상 1게임일: 경험치 ${res.normal.xpGot}/${res.normal.xpReq} (${Math.round(100*res.normal.xpGot/Math.max(1,res.normal.xpReq))}%, 반복 감소, 상한만)`);
ok(res.normal.payGot>=0.85*res.normal.payReq,`정상 1게임일: 수입 ${res.normal.payGot}/${res.normal.payReq}원`);
await p.evaluate(()=>{Balance.cfg.CURVE_FROM=4;});

/* ── 4. 배속 ×60 + 잠자기 반복 ── */
await p.evaluate(()=>{Balance._reset({play:1e6,lastReset:Date.now()-480e3});T.close();__g.setSpeed(60);});
const sl0=await snap();const refills=[];
for(let i=0;i<5;i++){await p.evaluate(()=>{T.close();const h=__g.hourOf();if(h<21)__g.skipMinutes(Math.round((21.2-h)*60));__g.sleep();});await settle(1200);
  // 하루 보상 한도를 채우는 행동(같은 날 의뢰형 보상) 흉내: 퀘스트 상한까지 받아 본다
  refills.push(await p.evaluate(()=>{const r=Balance.today().refill;let got=0;for(let k=0;k<12;k++)got+=Balance.gate('quest','sleep-loop-'+k,60);return {refill:Math.round(r*100)/100,got};}));await p.evaluate(()=>T.close());}
await p.evaluate(()=>__g.setSpeed(1));
res.sleep={refills,spent:(await p.evaluate(()=>Balance.stats())).spent};console.log('SLEEP',JSON.stringify(res.sleep));
ok(refills[0].got>=refills[refills.length-1].got*2,`잠자기 반복(실제 몇 초): 하루 한도 회복 ${refills.map(r=>r.refill).join('→')}, 의뢰 보상 ${refills.map(r=>r.got).join('→')}`);
ok((res.sleep.spent.living||0)>0,`생활비 소모처 작동: −${res.sleep.spent.living||0}원`);

/* ── 5. 같은 NPC 반복 (고양이 역할 애교) ── */
const cat=await p.evaluate(async()=>{Balance._reset({play:1e6});RPG._.startRole('cat');await new Promise(r=>setTimeout(r,800));T.close();
  const P=__g.P;const n=__g.npcs.filter(x=>!x.isCat&&x.vis&&/fresh|senior|club/.test(x.arch)).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];window.__catT=n;P.x=n.x+1.5;P.z=n.z+1.5;return n.name;});
const c0=await snap();let catClicks=0;
for(let i=0;i<14;i++){await p.evaluate(()=>{T.close();const n=window.__catT;__g.P.x=n.x+1.2;__g.P.z=n.z+1.2;});await p.keyboard.press('e');await settle(60);if(await p.evaluate(()=>T.click('애교')))catClicks++;await W(950);}
const c1=await snap();const cst=await p.evaluate(()=>Balance.stats());
res.cat={npc:cat,clicks:catClicks,xp:c1.xp-c0.xp,req:sum(cst.req,'xp')};console.log('CAT',JSON.stringify(res.cat));
ok(catClicks>=10&&res.cat.xp<=0.45*res.cat.req,`같은 NPC 애교 ${catClicks}번(1초 간격) → +${res.cat.xp} XP (원래 ${res.cat.req})`);
await p.evaluate(()=>T.close());

/* ── HUD, 총장 ── */
res.hud=await p.evaluate(()=>{const e=document.getElementById('bal-chip');return e&&!e.hidden?e.textContent:'';});
await p.evaluate(()=>{document.getElementById('bal-chip').click();});await settle(500);
await p.screenshot({path:path.join(OUT,'bal_hud.png')});
res.cleanHidden=await p.evaluate(()=>{document.body.classList.add('ui-clean');const h=getComputedStyle(document.getElementById('bal-chip')).display==='none';document.body.classList.remove('ui-clean');return h;});
ok(/오늘 보상/.test(res.hud)&&res.cleanHidden,`'오늘 남은 보상' 표시: "${res.hud.slice(0,40)}", ui-clean에서 숨김`);
res.pres=await p.evaluate(()=>{const r=__rpg.role;__rpg.role='president';Balance._reset({play:1e6});let g=0;for(let i=0;i<10;i++)g+=Balance.gate('prop','same',50);__rpg.role=r;return g;});
ok(res.pres===500,`총장은 제한 없음 (${res.pres}/500)`);
res.spots=await p.evaluate(()=>{const o={};for(const s of ["중앙도서관","학생회관","자하연","버들골","정문","잔디광장","공대 폭포","관악사"]){try{const q=window.__net&&__net.place(s);if(q)o[s]=[Math.round(q[0]),Math.round(q[1])];}catch(_){}}return o;});
console.log('SPOTS',JSON.stringify(res.spots));
ok(!errs.length,'페이지 오류 없음 '+errs.slice(0,3).join(' | '));
await b.close();

/* ── 6. 서버 공동 보스 ── */
try{res.server=await serverBoss(res.spots);console.log('SERVER',JSON.stringify(res.server));
  ok(res.server.orig.share>0.6,`서버(지금): 피해 조작+탭 3개 → 공격자 몫 ${Math.round(res.server.orig.share*100)}%`);
  ok(res.server.patched.share<=0.56&&res.server.patched.honestDps>0&&res.server.patched.attackerLvStored<10,`서버(패치): 공격자 몫 ${Math.round(res.server.patched.share*100)}% = 성실히 누른 사람과 같음 (정직한 사람 초당 ${res.server.patched.honestDps.toFixed(1)}, 조작 Lv999 → 저장 Lv ${res.server.patched.attackerLvStored})`);}
catch(e){ok(false,'서버 시뮬레이션 실패 '+e.message);}
fs.writeFileSync(path.join(OUT,'balance_result.json'),JSON.stringify(res,null,1));
const nf=checks.filter(c=>!c[0]).length;console.log(nf?`FAIL ${nf}/${checks.length}`:`PASS ${checks.length}/${checks.length}`,'BALANCE');
})().catch(e=>{console.error(e);process.exit(1);});

/* 서버: 같은 world.js를 두 벌(원본, 제안 패치 적용본) 임시 폴더에 두고 가짜 연결로 10초 싸움 */
async function serverBoss(spots){const dir='/tmp/balsrv';fs.mkdirSync(dir,{recursive:true});
  const src=fs.readFileSync(path.join(__dirname,'..','server','world.js'),'utf8');
  const P=require('./balance-server-patch.js');const patched=P.apply(src,spots);
  fs.writeFileSync(path.join(dir,'world_orig.mjs'),src);fs.writeFileSync(path.join(dir,'world_patched.mjs'),patched);
  const out={};for(const k of ['orig','patched'])out[k]=await fight(path.join(dir,'world_'+k+'.mjs'),spots);return out;}
async function fight(file,spots){const {World}=await import(file+'?v='+Date.now());const db={};
  const store={async get(k){return db[k];},async put(k,v){db[k]=v;},async list(p){return Object.entries(db).filter(([k,v])=>k.startsWith(p)&&v!=null);},async del(k){delete db[k];}};
  const w=new World(store,{});const conn=()=>{const c={inbox:[],send:s=>c.inbox.push(JSON.parse(s)),close:()=>w.close(c)};w.open(c);return c;};
  const msg=(c,o)=>w.message(c,JSON.stringify(o));const last=(c,t)=>[...c.inbox].reverse().find(m=>m.t===t);
  const real=Date.now;let T=real();Date.now=()=>T;
  try{const a=conn();await msg(a,{t:'hello'});await msg(a,{t:'create',name:'연타왕',pin:'2580',role:'student'});const at=last(a,'created').tok;
    T+=4000;const h=conn();await msg(h,{t:'hello'});await msg(h,{t:'create',name:'성실이',pin:'7391',role:'student'});const ht=last(h,'created').tok;
    const a2=conn(),a3=conn();await msg(a2,{t:'hello',tok:at});await msg(a3,{t:'hello',tok:at});
    T+=9000;await msg(a,{t:'save',pub:{level:999}});await msg(h,{t:'save',pub:{level:10}});
    const k=new Date(T+9*3600e3);T+=(((20-k.getUTCMinutes()+60)%60)+1)*60e3;w.bosses.clear();w.tick();
    const bs=w.bossPub(a.st.ch);if(!bs)throw new Error('no boss');const sp=spots[bs.spot]||[0,0];
    for(const c of [a,a2,a3,h])await msg(c,{t:'p',x:sp[0]+3,z:sp[1]+3});
    const B=w.bosses.get(a.st.ch);B.hp=B.max=100000;const t0=T;
    for(let ms=0;ms<10000;ms+=50){T=t0+ms;for(const c of [a,a2,a3])await msg(c,{t:'hit',id:bs.id,d:40});
      if(ms%450===0)await msg(h,{t:'hit',id:bs.id,d:Math.min(40,4+Math.floor(10/3)+Math.floor(Math.random()*5))});}
    const ha=B.hit[a.st.id]||0,hh=B.hit[h.st.id]||0;return {attacker:ha,honest:hh,share:ha/Math.max(1,ha+hh),honestDps:hh/10,attackerLvStored:w.chars.get(a.st.id).lv};}
  finally{Date.now=real;}}
