// 야생의 관악(wild.js) 스모크 테스트: 조우 판정, 3D 대결 한 판(공격, 살펴보기, 등록, 도망), 레벨 차 난이도, 역할별 기술, 도감, 빈도 끄기, 고양이(겨루기 없음)
// 실행: NO_ASSETS=1 node tests/run.js tests/wildtest.js <출력폴더>  (에셋까지 보려면 NO_ASSETS 없이)
const {chromium}=require('playwright');
const URL=(process.argv[2]||'http://localhost:8765/index.html')+'?rpg=1&server=off&role=student&wild=on',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);};
(async()=>{let b;try{b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if((m.type()==='error'&&!/Failed to load resource/.test(m.text()))||/\[wild\]/.test(m.text()))errs.push('console: '+m.text())});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-wild-v1');}catch(e){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__wild&&window.__rpg&&__rpg.started&&window.RPGX&&RPGX._story,null,{timeout:+process.env.BOOT_TIMEOUT||300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(e){}});
const quiet=()=>p.evaluate(()=>{const n=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='나중에'&&x.offsetParent);n&&n.click();if(RPG._.R.queue)RPG._.R.queue.length=0;RPG._.R.nextEvt=1e12;__g.closeCard();});
await p.evaluate(()=>{RPG._.startRole('student');__g.closeCard();__wild.reset();});await p.waitForTimeout(300);await quiet();
const btns=()=>p.evaluate(()=>[...document.querySelectorAll('#wild .wl-menu button')].map(x=>x.textContent));
const click=re=>p.evaluate(re=>{const b=[...document.querySelectorAll('#wild .wl-menu button')].find(x=>new RegExp(re).test(x.textContent));if(!b)return false;b.click();return true;},re);
const idle=()=>p.waitForFunction(()=>!__wild.B||!__wild.B.busy,null,{timeout:20000});
ok('명단, 조건',await p.evaluate(()=>__wild.WILD.length>=55&&new Set(__wild.WILD.map(w=>w.id)).size===__wild.WILD.length&&__wild.WILD.every(w=>__wild.QUIP[w.id]&&__wild.MODEL[w.id])&&__wild.WILD.every(w=>w.id&&w.n&&w.e&&w.mv.length>=3&&typeof w.when==='function')&&!__wild.WILD.some(w=>/들개|개$/.test(w.n))));
ok('뽑기는 조건을 지킨다',await p.evaluate(()=>{const d=Math.floor(__g.t/1440);__g.t=d*1440+13*60;const c={h:13};for(let i=0;i<300;i++){const w=__wild.pickWild();if(w.id==='nine'||w.id==='reject'||w.id==='retake')return false;}return true;}));
ok('첫 만남 전에는 HUD 버튼 없음',await p.evaluate(()=>!document.getElementById('wl-btn')));
// 연출 포함 한 판(화면 확인용)
await p.evaluate(()=>{__wild.force('hill',{shiny:false});});await p.waitForTimeout(2600);await idle();
await p.screenshot({path:OUT+'/wild-battle.png'});
ok('대결 화면',await p.evaluate(()=>!document.getElementById('wild').hidden&&/공대 오르막/.test(document.querySelector('.wl-info.foe').textContent)));
ok('대결 중 시간 정지',await p.evaluate(()=>__g.speed===0));
ok('3D: 상대 모델이 월드에 선다',await p.evaluate(()=>{const B=__wild.B;return B.three&&B.foe.g.parent===__g.scene&&Math.abs(Math.hypot(B.fp.x-__g.P.x,B.fp.z-__g.P.z)-7.5)<0.1;}));
ok('3D: 카메라가 대결을 잡는다',await p.evaluate(()=>{const c=__g.camera.position,P=__g.P;return Math.hypot(c.x-P.x,c.z-P.z)<25&&document.body.classList.contains('wl-on');}),await p.evaluate(()=>JSON.stringify(__g.camera.position)));
ok('3D: 내 아바타가 상대를 본다',await p.evaluate(()=>{const B=__wild.B,o=__g.P.obj;return o.visible&&Math.abs(Math.sin(o.rotation.y)-B.f.x)<0.05&&Math.abs(Math.cos(o.rotation.y)-B.f.z)<0.05;}));
ok('상대 레벨 표시',await p.evaluate(()=>{const B=__wild.B;return B.flv>=2&&B.flv<=5&&/Lv \d/.test(document.querySelector('.wl-info.foe').textContent);}));
ok('메뉴 4개',(await btns()).length===4,(await btns()).join('|'));
await p.evaluate(()=>{__wild.fast=true;});
await click('살펴본다');await idle();
ok('살펴보기는 턴을 쓰지 않는다',await p.evaluate(()=>__wild.B.known&&__wild.B.turn===0&&__wild.B.php===__wild.B.pmax));
await click('겨룬다');const mv=await btns();ok('기술 4개, 약점 표시',mv.length===4&&mv.some(t=>/약점!/.test(t))&&mv.some(t=>/벼락치기/.test(t))&&mv.some(t=>/질문 있습니다/.test(t)),mv.join('|'));
await p.screenshot({path:OUT+'/wild-moves.png'});
await p.keyboard.press('Escape');ok('Esc로 뒤로',(await btns()).some(t=>/도망친다/.test(t)));
await click('겨룬다');await click('근성');await idle();
ok('약점 공격이 먹힌다',await p.evaluate(()=>__wild.B&&__wild.B.hp<__wild.B.max&&__wild.B.turn===1));
await p.evaluate(()=>{__wild.B.hp=1;__wild.B.forceReg=true;});await click('도감 등록');await idle();
ok('도감 등록',await p.evaluate(()=>!!__wild.S.reg.hill&&__wild.B.done==='reg'));
await p.screenshot({path:OUT+'/wild-reg.png'});
await click('가던 길');ok('닫으면 시간 재개',await p.evaluate(()=>!__wild.B&&document.getElementById('wild').hidden&&__g.speed>0));
ok('3D 정리',await p.evaluate(()=>!document.body.classList.contains('wl-on')&&__wild.fxCount===0&&!__g.scene.children.some(o=>o.userData&&o.userData.inner)));
ok('역할 전체(18종) 기술 4개씩',await p.evaluate(()=>Object.keys(RPG._.ROLES).every(r=>__wild.SK[r]&&__wild.SK[r].length===4&&__wild.SK[r][3].sig&&__wild.SK[r].every(k=>k.n&&k.e&&k.fx))&&Object.keys(__wild.SK).length>=18),await p.evaluate(()=>Object.keys(RPG._.ROLES).filter(r=>!__wild.SK[r]).join(',')));
ok('모델 55종 생성',await p.evaluate(()=>__wild.WILD.every(w=>{const g=__wild.buildFoe(w,false);const b=new THREE.Box3().setFromObject(g);const h=b.max.y-b.min.y;return __wild.MODEL[w.id]&&h>1.2&&h<5.5;})),await p.evaluate(()=>__wild.WILD.map(w=>{const b=new THREE.Box3().setFromObject(__wild.buildFoe(w,false));return w.id+':'+(b.max.y-b.min.y).toFixed(1);}).join(' ')));
// 레벨 차: 레벨이 낮으면 덜 때리고 더 맞는다
const duel=lvF=>p.evaluate(async lvF=>{const or=Math.random;Math.random=()=>0.5;try{__wild.force('work',{shiny:false,lv:lvF});const B=__wild.B;for(let i=0;i<200&&B.busy;i++)await new Promise(r=>setTimeout(r,5));const h0=B.hp,p0=B.php;[...document.querySelectorAll('#wild .wl-menu button')][0].click();[...document.querySelectorAll('#wild .wl-menu button')][1].click();
  await new Promise(r=>setTimeout(r,5));for(let i=0;i<400&&__wild.B.busy;i++)await new Promise(r=>setTimeout(r,5));const r=[h0-B.hp,p0-B.php];__wild.close();return r;}finally{Math.random=or;}},lvF);
const easy=await duel(1),hard=await duel(12);
// 요정: 14종, 수수께끼, 전설 도감 연동, 설화
ok('요정 18종: 수수께끼, 설화, 전설 짝',await p.evaluate(()=>{const F=__wild.WILD.filter(w=>w.fairy);const ids=new Set(((Legends.L&&Legends.L.legends)||[]).map(l=>l.id));
  return F.length===18&&F.every(w=>w.tale&&w.tale.length>30&&w.quiz&&w.quiz[1].length===3&&w.quiz[2]>=0&&w.quiz[2]<3&&w.quiz[3]&&w.lr&&(!w.lg||ids.has(w.lg)));}),await p.evaluate(()=>{const ids=new Set(((Legends.L&&Legends.L.legends)||[]).map(l=>l.id));return __wild.WILD.filter(w=>w.fairy&&w.lg&&!ids.has(w.lg)).map(w=>w.id+':'+w.lg).join(',')+' n='+__wild.WILD.filter(w=>w.fairy).length;}));
const fq=await p.evaluate(async()=>{const idle=async()=>{await new Promise(r=>setTimeout(r,5));for(let i=0;i<400&&__wild.B&&__wild.B.busy;i++)await new Promise(r=>setTimeout(r,5));};const o={};const or=Math.random;Math.random=()=>0.5;try{
  const btn=()=>[...document.querySelectorAll('#wild .wl-menu button')];delete Legends.S.done.jaha;
  __wild.force('f_brush',{shiny:false,lv:3});await idle();let B=__wild.B;o.tag=/요정/.test(document.querySelector('.wl-info.foe').textContent);o.menu=btn().some(b=>/수수께끼/.test(b.textContent));o.stranger=!B.friend;
  btn().find(b=>/수수께끼/.test(b.textContent)).click();const h0=B.hp;btn().find(b=>/보랏빛 노을/.test(b.textContent)).click();await idle();o.right=B.hp<h0*0.7&&B.bonus>=.3;o.once=!btn().some(b=>/수수께끼/.test(b.textContent));
  B.forceReg=true;btn()[1].click();await idle();o.tale=/자하동/.test(document.querySelector('.wl-txt').textContent)&&/전설 도감/.test(document.querySelector('.wl-txt').textContent);__wild.close();
  Legends.S.done.jaha=1;__wild.force('f_brush',{shiny:false,lv:3});await idle();B=__wild.B;o.friend=!!B.friend&&B.bonus>=.2;btn().find(b=>/수수께끼/.test(b.textContent)).click();const p0=B.php;btn().find(b=>/푸른 연못/.test(b.textContent)).click();await idle();o.wrong=B.php<p0&&B.hp===B.max;__wild.close();delete Legends.S.done.jaha;
  }finally{Math.random=or;}return JSON.stringify(o);});
ok('요정 수수께끼, 전설 연동, 설화',fq==='{"tag":true,"menu":true,"stranger":true,"right":true,"once":true,"tale":true,"friend":true,"wrong":true}',fq);
// 자운암: 전설 팩 p13과 장소, 자운암에서만 나오는 상대
ok('자운암 전설 팩과 장소',await p.evaluate(()=>{const L=Legends.L.legends,a=L.find(l=>l.id==='jaunam'),m=L.find(l=>l.id==='jaunmother');return !!a&&!!m&&a.steps.concat(m.steps).every(s=>Legends.place(s.at))&&Legends.L.eggs.some(e=>e.id==='egg_jahadong')&&Legends.packs.some(x=>x.id==='p13');}));
ok('자운암에서만 나오는 상대',await p.evaluate(()=>{const P=__g.P,x0=P.x,z0=P.z,d=Math.floor(__g.t/1440);const ids=()=>{const s=new Set();for(let i=0;i<600;i++)s.add(__wild.pickWild().id);return s;};
  __g.t=d*1440+18*60;const far=ids();const h=RPG._.HIKE.find(x=>x.id==='jaun');P.x=h.c[0];P.z=h.c[1];const at=ids();__g.t=d*1440+6*60;const dawn=ids();P.x=x0;P.z=z0;__g.t=d*1440+13*60;
  return !['f_chime','f_cairn','f_lantern','jstairs','jsun'].some(k=>far.has(k))&&['f_cloud','f_chime','f_cairn','f_lantern','jstairs'].every(k=>at.has(k))&&dawn.has('jsun')&&!at.has('jsun');}));
// 특수기 4종과 첫 등록 선물
const spec=await p.evaluate(async()=>{const or=Math.random;const idle=async()=>{await new Promise(r=>setTimeout(r,5));for(let i=0;i<400&&__wild.B&&__wild.B.busy;i++)await new Promise(r=>setTimeout(r,5));};const o={};
  try{__wild.force('vend',{shiny:false,lv:3});await idle();let B=__wild.B;B.hp=10;await __wild.special(['동전 삼키기','heal']);o.heal=B.hp>10;
   await __wild.special(['x','shell']);await __wild.special(['x','weak']);o.flags=B.shell===1&&B.weakMe===1;
   Math.random=()=>0.5;[...document.querySelectorAll('#wild .wl-menu button')][0].click();[...document.querySelectorAll('#wild .wl-menu button')][0].click();await idle();o.quarter=B.shell===0&&B.weakMe===0;
   await __wild.special(['x','sleep']);o.sleep=B.drowsy===0;Math.random=or;
   const pay0=__g.P.pay;await idle();B.hp=1;B.forceReg=true;delete __wild.S.reg.vend;[...document.querySelectorAll('#wild .wl-menu button')][1].click();await idle();o.gift=__g.P.pay>=pay0+500;__wild.close();}finally{Math.random=or;}return JSON.stringify(o);});
ok('특수기(회복, 방어, 의욕 저하, 졸음)와 선물',spec==='{"heal":true,"flags":true,"quarter":true,"sleep":true,"gift":true}',spec);
ok('레벨이 낮으면 이기기 어렵다',hard[0]<easy[0]*0.6&&hard[1]>easy[1]*1.5,JSON.stringify({easy,hard}));
ok('첫 만남 뒤 HUD 버튼',await p.evaluate(()=>!!document.getElementById('wl-btn')));
// 이기기
await p.evaluate(()=>{__wild.force('kick',{shiny:false});});await idle();await p.evaluate(()=>{__wild.B.hp=1;});await click('겨룬다');await click('논리');await idle();
ok('승리 뒤 마지막 한 장 제안',await p.evaluate(()=>__wild.S.win===1&&!__wild.B.done)&&(await btns()).some(t=>/마지막으로 한 장/.test(t)),(await btns()).join('|'));await p.evaluate(()=>{__wild.B.forceReg=true;});await click('마지막으로');await idle();
ok('마지막 한 장으로 등록',await p.evaluate(()=>__wild.B.done==='reg'&&!!__wild.S.reg.kick));await p.keyboard.press('Escape');
// 지기: 체력 -5뿐
const st0=await p.evaluate(()=>__g.P.st);
await p.evaluate(()=>{__wild.force('vend',{shiny:false});});await idle();await p.evaluate(()=>{__wild.B.php=1;__wild.B.forceReg=false;window.__or=Math.random;Math.random=()=>0.5;});await click('도감 등록');await idle();await p.evaluate(()=>{Math.random=window.__or;});
ok('패배는 체력 -5뿐',await p.evaluate(s=>__wild.B.done==='lose'&&__g.P.st>=s-5.01&&__g.P.st<s,st0),String(st0));await p.keyboard.press('Escape');
// 도망: Esc 한 번
await p.evaluate(()=>{__wild.force('team');});await idle();await p.keyboard.press('Escape');await idle();
ok('Esc로 도망',await p.evaluate(()=>__wild.B.done==='flee'&&__wild.S.flee===1));await p.keyboard.press('Escape');
// 고양이: 겨루기 없음, 공격받지 않음
await p.evaluate(()=>{__wild.force('cat',{shiny:false,reg:true});});await idle();const cb=await btns();
ok('고양이는 겨룰 수 없다',!cb.some(t=>/겨룬다|먹이|간식/.test(t))&&cb.some(t=>/깜빡/.test(t)),cb.join('|'));
await click('깜빡');await idle();ok('고양이 인사로 등록',await p.evaluate(()=>!!__wild.S.reg.cat&&__wild.B.php===__wild.B.pmax));await p.keyboard.press('Escape');
// 대결 중 E, 이동 키가 본체로 새지 않는다
await quiet();await p.evaluate(()=>{__wild.force('work');});await idle();const pos=await p.evaluate(()=>{const c=document.getElementById('card');return [__g.P.x,__g.P.z,c.hidden,document.getElementById('cwho').textContent];});await p.keyboard.press('e');await p.keyboard.down('w');await p.waitForTimeout(400);await p.keyboard.up('w');
ok('대결 중 입력 차단',await p.evaluate(q=>{const c=document.getElementById('card');return c.hidden===q[2]&&document.getElementById('cwho').textContent===q[3]&&Math.hypot(__g.P.x-q[0],__g.P.z-q[1])<0.01;},pos));await p.keyboard.press('Escape');await idle();await p.keyboard.press('Escape');
// 도감
await p.keyboard.press('y');await p.waitForTimeout(100);
ok('Y로 도감',await p.evaluate(()=>!document.getElementById('wl-dex').hidden&&/등록 5 \//.test(document.querySelector('.wl-book .sub').textContent)&&document.querySelectorAll('.wl-ent.no').length>10));
await p.screenshot({path:OUT+'/wild-dex.png'});
await p.evaluate(()=>document.querySelector('#wl-dex [data-f="0"]').click());ok('빈도 끔 저장',await p.evaluate(()=>__wild.S.freq===0&&JSON.parse(localStorage.getItem('gwanak-wild-v1')).freq===0));
await p.keyboard.press('y');ok('Y로 닫기',await p.evaluate(()=>document.getElementById('wl-dex').hidden));
// 조우 판정: 끔이면 절대 안 나온다 / 켜면 걷다가 나온다 / 건물 안, 카드 열림이면 안 나온다
const walkN=n=>p.evaluate(async n=>{const P=__g.P;__g.P.inside=null;const or=Math.random;Math.random=()=>0.001;try{for(let i=0;i<n;i++){P.x+=30;RPGX.frame(0.016);if(__wild.B)break;await new Promise(r=>setTimeout(r,0));}}finally{Math.random=or;}return !!__wild.B;},n);
await quiet();await p.evaluate(()=>{__wild.cooldown=0;});
ok('끔이면 조우 없음',!(await walkN(30)));
await p.evaluate(()=>{__wild.S.freq=1;__wild.cooldown=600000;});ok('쿨다운 중 조우 없음',!(await walkN(30)));
await p.evaluate(()=>{__wild.cooldown=0;__g.cardOpen('테스트','','<p>카드</p>');});ok('카드가 열려 있으면 조우 없음',!(await walkN(30)));
await quiet();await p.evaluate(()=>{__wild.cooldown=0;if(__g.speed<=0)__g.setSpeed(1);});ok('걷다 보면 조우',await walkN(40));await idle();await p.keyboard.press('Escape');await idle();await p.keyboard.press('Escape');
ok('도망 뒤 쿨다운',!(await walkN(30)));
ok('window.Wild 이름 유지',await p.evaluate(()=>typeof Wild==='object'&&Wild===__wild));
{const mg=await p.evaluate(()=>{const S=__wild.migrate({rate:'some',met:true,dex:{duck:{seen:3,caught:1,shiny:0},kick:{seen:1,caught:0,shiny:0}},wins:2,runs:1,shiny:0});return JSON.stringify({f:S.freq,d:!!S.reg.duck,k:S.seen.kick===1&&!S.reg.kick,w:S.win,r:S.flee,n:S.n});});ok('옛 2D판 저장 옮기기',mg==='{"f":2,"d":true,"k":true,"w":2,"r":1,"n":4}',mg);}
ok('에러 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('실행',false,e.message);}finally{b&&await b.close();}
for(const r of results)console.log(r.join('  '));const f=results.filter(r=>r[0]==='FAIL').length;console.log(f?`${f} FAIL`:'ALL PASS');process.exit(f?1:0);})();
