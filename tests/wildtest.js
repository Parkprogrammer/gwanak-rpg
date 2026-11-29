// 야생의 관악 스모크 테스트: 명단, 조우 굴림과 쿨다운, 기싸움, 필살기, 도감 등록, 고양이, 도망, 패배, 저장, 화면
// 사용: NO_ASSETS=1 node tests/run.js tests/wildtest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const BOOT=+process.env.BOOT_TIMEOUT||300000;
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/Wild/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-wild-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.Wild&&window.__rpg&&__rpg.started,null,{timeout:BOOT});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}__g.closeCard();RPG._.R.queue.length=0;});
const calm=()=>p.evaluate(()=>{RPG._.R.queue.length=0;Wild.close();__g.P.inside&&__g.exitBuilding();document.getElementById('card').hidden=true;if(__g.speed===0)__g.setSpeed(1);});

// 1. 명단
const def=await p.evaluate(()=>{const W=Wild.WILD;const K=['logic','charm','grit'];return {n:W.length,ids:new Set(W.map(w=>w.id)).size,tiers:[0,1,2].map(t=>W.filter(w=>w.tier===t).length),
  shape:W.every(w=>w.n&&w.e&&w.hint&&w.d&&typeof w.when==='function'&&(w.cat||(K.includes(w.weak)&&K.includes(w.res)&&w.weak!==w.res&&w.mv.length>=2&&w.hp>20))),
  noDog:!W.some(w=>/들개|개$/.test(w.n)),sp:Object.keys(RPG._.ROLES).filter(r=>!Wild.SP[r])};});
ok('명단 21종(흔함 11, 드묾 7, 전설 3), 약점, 내성, 들개 없음',def.n===21&&def.ids===21&&def.tiers.join()==='11,7,3'&&def.shape&&def.noDog,def);
ok('모든 역할에 필살기가 있다',def.sp.length===0,def.sp);

// 2. 자동 테스트에서는 무작위 조우가 꺼져 있다
const off=await p.evaluate(()=>{const g=__g;Wild.rnd=()=>0;Wild.walked=0;const x0=g.P.x;for(let i=0;i<40;i++){g.P.x+=5;Wild.frame();}g.P.x=x0;Wild.rnd=null;return {b:!!Wild.battle,blocked:Wild.blocked};});
ok('webdriver에서는 저절로 나오지 않는다',!off.b&&off.blocked,off);

// 3. 굴림: 100m 걸으면 굴리고, 쿨다운과 끔 설정을 지킨다
await calm();
const rl=await p.evaluate(()=>{const g=__g;Wild.force=true;Wild.rnd=()=>0.01;Wild.cool=0;Wild.walked=0;const x0=g.P.x;Wild.frame();let steps=0;for(let i=0;i<30&&!Wild.battle;i++){g.P.x+=5;Wild.frame();steps++;}
  const first=!!Wild.battle,sp=g.speed,box=!document.getElementById('wildBox').hidden,msg=document.getElementById('wbMsg').innerText;Wild.flee();Wild.close();const sp2=g.speed;
  let again=false;for(let i=0;i<30;i++){g.P.x+=5;Wild.frame();if(Wild.battle)again=true;}
  Wild.cool=0;Wild.setRate('off');let offB=false;for(let i=0;i<30;i++){g.P.x+=5;Wild.frame();if(Wild.battle)offB=true;}Wild.setRate('rare');
  Wild.cool=0;Wild.walked=0;g.P.x+=500;Wild.frame();const tele=!!Wild.battle; // 순간 이동은 걸은 거리로 치지 않는다
  g.P.x=x0;Wild.force=false;Wild.rnd=null;return {first,steps,sp,sp2,box,msg,again,offB,tele,met:Wild.S.met,runs:Wild.S.runs};});
ok('100m쯤 걸으면 튀어나오고 게임 시간이 멈춘다',rl.first&&rl.steps>=19&&rl.steps<=22&&rl.sp===0&&rl.box&&/야생의/.test(rl.msg),rl);
ok('끝나면 속도가 돌아오고, 쿨다운, 끔, 순간 이동에는 안 나온다',rl.sp2>0&&!rl.again&&!rl.offB&&!rl.tele&&rl.met&&rl.runs===1,rl);

// 4. 때와 장소
const cx=await p.evaluate(()=>{const ids=c=>Wild.candidates(Object.assign({h:12,wd:2,mon:()=>false,rain:false,role:'student',at:()=>false},c)).map(q=>q[0].id);
  const noon=ids({}),mon=ids({wd:0}),dawn=ids({h:3,role:'grad'}),rain=ids({rain:true}),lib=ids({at:k=>k==='lib'}),dec=ids({mon:m=>m.includes(12)}),
  gw=Wild.candidates({h:3,wd:2,mon:()=>false,rain:false,role:'grad',at:()=>false}).find(q=>q[0].id==='reject')[1],sw=Wild.candidates({h:3,wd:2,mon:()=>false,rain:false,role:'student',at:()=>false}).find(q=>q[0].id==='reject')[1];
  return {noon,mon:mon.includes('monday')&&!noon.includes('monday'),dawn:dawn.includes('reject')&&!noon.includes('reject'),rain:rain.includes('umb')&&!noon.includes('umb'),lib:lib.includes('aplus')&&!noon.includes('aplus'),dec:dec.includes('snow')&&!noon.includes('snow'),gw,sw,live:!!Wild.pick()};});
ok('때와 장소에 따라 나오는 상대가 다르다',cx.mon&&cx.dawn&&cx.rain&&cx.lib&&cx.dec&&cx.gw===cx.sw*3&&cx.live&&cx.noon.includes('kick')&&cx.noon.includes('jong'),cx);

// 5. 기싸움: 약점 1.6배, 내성 0.6배, 근성은 다음 피해 절반
await calm();
const fight=await p.evaluate(()=>{Wild.rnd=()=>0.5;Wild.start('kick',{shiny:false});const B=()=>Wild.battle;const h0=B().hp;Wild.choose(0);const moves=document.querySelectorAll('#wbMenu button').length;
  Wild.choose(0);const weak=h0-B().hp;const my1=B().myMax-B().my;const h1=B().hp;Wild.choose(0);Wild.choose(2);const res=h1-B().hp;const my2=B().myMax-B().my-my1;
  const r={moves,weak,res,my1,my2,ratio:weak/res,turn:B().turn,known:B().known};Wild.flee();Wild.close();Wild.rnd=null;return r;});
ok('겨룬다 → 기술 4개, 약점은 크게, 내성은 작게, 버티면 피해 절반',fight.moves===5&&fight.weak>20&&fight.res<10&&fight.my2<fight.my1&&fight.my2===Math.ceil(fight.my1/2)&&fight.turn===2&&fight.known,fight);

// 6. 승리 → 도감 등록, 경험치, 첫 등록
await calm();
const win=await p.evaluate(()=>{Wild.rnd=()=>0.5;const xp0=__rpg.xp+__rpg.lv*1e6;Wild.start('kick',{shiny:true});let n=0;while(Wild.battle.mode!=='down'&&!Wild.battle.over&&n<12){Wild.choose(0);Wild.choose(0);n++;}
  const mode=Wild.battle.mode,ch=Wild.chance();Wild.rnd=()=>0.01;Wild.choose(0);const res=Wild.battle.result,end=Wild.battle.mode,msg=document.getElementById('wbMsg').innerText;Wild.choose(0);
  const d=Wild.S.dex.kick;Wild.rnd=null;return {n,mode,ch,res,end,msg,closed:!Wild.battle&&document.getElementById('wildBox').hidden,d,wins:Wild.S.wins,shiny:Wild.S.shiny,xp:(__rpg.xp+__rpg.lv*1e6)>xp0,sp:__g.speed};});
ok('3~5턴에 기세를 꺾고 📸로 등록한다',win.n>=2&&win.n<=5&&win.mode==='down'&&win.ch>0.85&&win.res==='caught'&&win.end==='end'&&/도감에 실렸다/.test(win.msg)&&win.closed&&win.sp>0,win);
ok('도감, 승리, 색 다른 개체, 경험치가 기록된다',win.d.caught===1&&win.d.shiny===1&&win.wins===1&&win.shiny===1&&win.xp,win);

// 7. 등록 확률: 기세를 깎을수록, 전설은 낮게
await calm();
const ch=await p.evaluate(()=>{Wild.start('team',{shiny:false});const a=Wild.chance();Wild.battle.hp=Wild.battle.max/2;const b=Wild.chance();Wild.flee();Wild.close();Wild.start('aplus',{shiny:false});Wild.battle.hp=Wild.battle.max/2;const c=Wild.chance();Wild.flee();Wild.close();return {a,b,c};});
ok('등록 확률 = 18% + 68%×꺾은 비율 + 운, 전설 0.65배',ch.a>0.18&&ch.a<0.35&&ch.b>ch.a+0.3&&Math.abs(ch.c-ch.b*0.65)<0.01,ch);

// 8. 필살기는 판당 한 번, 역할마다 다르다
await calm();
const sp=await p.evaluate(()=>{const out={};const role0=__rpg.role;Wild.rnd=()=>0.5;
  for(const r of ['student','prof','hiker','driver','staff','cook']){__rpg.role=r;Wild.start('works',{shiny:false});const B=Wild.battle;B.hp=B.max=500;const h0=B.hp,m0=B.my;Wild.choose(0);const label=document.querySelectorAll('#wbMenu button')[3].innerText;Wild.choose(3);
    const o={label,dmg:h0-B.hp,took:m0-B.my,bonus:B.bonus,used:B.used};if(!B.over){Wild.choose(0);o.dis=document.querySelectorAll('#wbMenu button')[3].disabled;const h1=B.hp;Wild.choose(3);o.again=h1-B.hp;}out[r]=o;Wild.flee();Wild.close();}
  __rpg.role=role0;Wild.rnd=null;return out;});
ok('필살기: 벼락치기는 두 번 맞고, 좋은 질문은 반격이 없고, 길 비켜 주기는 확률 +35%',/벼락치기/.test(sp.student.label)&&sp.student.dmg>25&&sp.student.took>sp.driver.took&&sp.prof.took===0&&sp.staff.took===0&&sp.staff.dmg>0&&sp.hiker.bonus===0.35&&sp.hiker.dmg===0&&sp.driver.dmg>=22&&sp.cook.dmg>0,sp);
ok('필살기는 판당 한 번',Object.values(sp).every(o=>o.used&&o.dis===true&&o.again===0),sp);

// 9. 고양이: 겨루기가 없고 먹이 선택지가 없다
await calm();
const cat=await p.evaluate(()=>{Wild.rnd=()=>0.9;Wild.start('cat',{shiny:false});const labels=[...document.querySelectorAll('#wbMenu button')].map(b=>b.innerText);const c0=Wild.chance();Wild.choose(0);const c1=Wild.chance();Wild.choose(2);const look=document.getElementById('wbMsg').innerText;
  Wild.rnd=()=>0.01;Wild.choose(1);const msg=document.getElementById('wbMsg').innerText;const res=Wild.battle.result;Wild.close();Wild.rnd=null;return {labels,c0,c1,look,msg,res,wins:Wild.S.wins,d:Wild.S.dex.cat};});
ok('고양이: 눈 깜빡이기와 사진만, 등록하면 "사람 음식 주지 않기"',cat.labels.length===4&&/깜빡/.test(cat.labels[0])&&!cat.labels.some(l=>/겨룬|먹이|간식|츄르/.test(l))&&cat.c1>cat.c0&&/겨루지 않는다/.test(cat.look)&&cat.res==='caught'&&/사람 음식은 주지 않는다/.test(cat.msg)&&cat.wins===1&&cat.d.caught===1,cat);

// 10. 패배는 체력 -5뿐, 종강은 달아난다
await calm();
const lose=await p.evaluate(()=>{const g=__g;g.P.st=80;Wild.rnd=()=>0.5;Wild.start('aplus',{shiny:false});Wild.battle.my=3;Wild.choose(0);Wild.choose(0);const r1=Wild.battle.result,st=g.P.st,pay=g.P.pay;Wild.close();
  Wild.start('jong',{shiny:false});Wild.rnd=()=>0.1;Wild.choose(0);Wild.choose(1);const r2=Wild.battle.result;Wild.close();Wild.rnd=null;return {r1,st,r2,sp:g.speed};});
ok('지면 체력 -5뿐, 종강은 턴마다 달아날 수 있다',lose.r1==='lost'&&lose.st===75&&lose.r2==='fled'&&lose.sp>0,lose);

// 11. 키보드: 숫자 1~4, Esc는 도망. 대결 중에는 다른 단축키가 먹지 않는다
await calm();
const kb=await (async()=>{await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();Wild.rnd=()=>0.5;Wild.start('team',{shiny:false});});
  await p.keyboard.press('1');const mode=await p.evaluate(()=>Wild.battle.mode);await p.keyboard.press('Escape');const back=await p.evaluate(()=>Wild.battle.mode);
  await p.keyboard.press('m');await p.keyboard.press('Tab');const leak=await p.evaluate(()=>!!(window.__ui&&__ui.mapOpen)||!!(window.GameMenu&&GameMenu.isOpen));
  await p.keyboard.press('3');const looked=await p.evaluate(()=>({t:Wild.battle.turn,msg:document.getElementById('wbMsg').innerText}));
  await p.keyboard.press('Escape');const res=await p.evaluate(()=>Wild.battle&&Wild.battle.result);await p.keyboard.press('Enter');const closed=await p.evaluate(()=>!Wild.battle);await p.evaluate(()=>{Wild.rnd=null;});
  return {mode,back,leak,looked,res,closed};})();
ok('숫자 키와 Esc로 조작, 살펴보기는 턴을 쓰지 않는다',kb.mode==='moves'&&kb.back==='menu'&&!kb.leak&&kb.looked.t===0&&kb.looked.msg.length>10&&kb.res==='ran'&&kb.closed,kb);

// 12. 도감(Y), HUD 버튼, 빈도 설정, 칭호, 저장
await calm();
const dx=await (async()=>{await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();});await p.keyboard.press('y');await p.waitForTimeout(200);
  return p.evaluate(()=>{const t=document.getElementById('cwho').innerText;const cells=document.querySelectorAll('.wdx>div').length,unk=[...document.querySelectorAll('.wdx>div')].filter(d=>/\?\?\?/.test(d.innerText)).length;
    const btn=!!document.getElementById('wildBtn');[...document.querySelectorAll('#wdRate button')].find(b=>b.textContent==='가끔').click();const rate=Wild.S.rate;Wild.setRate('rare');__g.closeCard();
    for(const w of Wild.WILD.slice(0,5)){Wild.rnd=()=>0.01;Wild.start(w.id,{shiny:false});Wild.battle.hp=1;Wild.choose(1);Wild.close();}Wild.rnd=null;
    window.dispatchEvent(new Event('beforeunload'));const sv=JSON.parse(localStorage.getItem('gwanak-wild-v1'));return {t,cells,unk,btn,rate,n:Wild.caughtN(),tt:sv.tt,svN:Object.keys(sv.dex).length,title:RPGX._story.S.titles.includes('관악 채집가')};});})();
ok('Y로 도감: 21칸, 못 만난 상대는 ???, 빈도 설정',/도감/.test(dx.t)&&dx.cells===21&&dx.unk>=10&&dx.unk<21&&dx.btn&&dx.rate==='some',dx);
ok('5종 등록 칭호 「관악 채집가」, 저장',dx.n>=5&&dx.tt.includes('c5')&&dx.title&&dx.svN>=5,dx);

// 13. 화면
await calm();
await p.evaluate(()=>{Wild.start('aplus',{shiny:false});Wild.choose(0);});await p.waitForTimeout(6000);await p.screenshot({path:OUT+'/야생-대결.png'});
const lay=await p.evaluate(()=>{const r=id=>document.getElementById(id).getBoundingClientRect();const f=r('wbFe'),m=r('wbMe'),menu=r('wbMenu'),msg=r('wbMsg');const o={foeRight:f.left>innerWidth/2,meLeft:m.right<innerWidth/2+60,foeAbove:f.top<m.top,bottom:menu.top>innerHeight/2&&msg.top>innerHeight/2,inView:menu.bottom<=innerHeight+1};Wild.flee();Wild.close();return o;});
ok('대결 화면: 상대 오른쪽 위, 나 왼쪽 아래, 아래에 글 상자와 메뉴',lay.foeRight&&lay.meLeft&&lay.foeAbove&&lay.bottom&&lay.inView,lay);
await p.setViewportSize({width:390,height:780});await p.evaluate(()=>{Wild.start('sduck',{shiny:true});});await p.waitForTimeout(5000);await p.screenshot({path:OUT+'/야생-대결-휴대폰.png'});
const mob=await p.evaluate(()=>{const menu=document.getElementById('wbMenu').getBoundingClientRect();const o={fit:menu.bottom<=innerHeight+1&&menu.right<=innerWidth+1};Wild.flee();Wild.close();return o;});
ok('휴대폰 화면에서도 메뉴가 화면 안에 있다',mob.fit,mob);
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
