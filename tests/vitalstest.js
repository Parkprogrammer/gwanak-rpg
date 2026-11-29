// HP, MP, 쓰러짐과 리스폰 스모크(vitals.js): 피해, 회복, 쓰러짐 → 다른 곳에서 깨어남, 페널티, MP 소모, 보건진료소, 화면 바, 저장
// 사용: node tests/run.js tests/vitalstest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&role=student&server=off&wild=on',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,300)]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/vitals/i.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.Vitals&&window.__rpg&&__rpg.started&&document.getElementById('vt-box'),null,{timeout:600000});await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const g=__g,V=Vitals,o={};g.closeCard();if(window.Tutorial)Tutorial.stop&&Tutorial.stop();g.P.inside=null;g.P.riding=null;V.grace=0;
  o.max=V.max;o.mpMax=V.mpMax;o.bars=document.querySelectorAll('#vt-box .vt-bar').length;
  const h0=V.hp;o.hit=V.hurt(10,{src:'wild'}).dmg;o.h1=V.hp;o.heal=V.heal(5);o.spend=V.spendMP(5);o.noMp=(V.mp=0,V.spendMP(50));
  g.P.inside=g.SU;o.safe=V.hurt(10,{src:'wild'}).dmg;g.P.inside=null;
  o.spots=V.spots().length;const x0=g.P.x,z0=g.P.z,pay0=g.P.pay=50000;V.hurt(9999,{src:'wild'});o.fainting=V.fainting();
  await new Promise(r=>setTimeout(r,3800));o.moved=Math.hypot(g.P.x-x0,g.P.z-z0);o.afterHp=V.hp;o.lost=pay0-g.P.pay;o.card=document.getElementById('cwho').innerText;g.closeCard();
  o.safeAfter=V.hurt(5,{src:'wild'}).dmg;V.grace=0;
  g.P.pay=10000;V.hp=10;V.clinic();o.clinic=[V.hp===V.max,10000-g.P.pay];g.closeCard();
  const sv=RPGSave.collect();o.saved=!!(sv.ext&&sv.ext.vitals&&sv.ext.vitals.hp>0);
  o.acts=!!(window.Tree&&Array.isArray(Tree.acts()));o.line=V.lineHTML().length>20;V.sheet();o.sheet=document.getElementById('cwho').innerText;g.closeCard();
  g.P.inside=null;V.grace=0;V.hp=V.max;o.stMax=V.stMax;o.mis=Mishaps.fire('stairs',true);o.misHit=V.hp<V.max;V.grace=0;V.hp=2;o.mis2=Mishaps.fire('bee',true);o.floor=V.hp;
  g.P.st=1;V._lvfx(__rpg.lv);o.lvSt=Math.round(g.P.st)===V.stMax;o.list=Mishaps.list().length;
  return o;});
ok('최대 HP, MP와 세 줄 바',r.max>=100&&r.mpMax>=40&&r.bars===3,r);ok('피해와 회복',r.hit===10&&r.heal===5,r);ok('MP 쓰기, 모자라면 거절',r.spend&&!r.noMp,r);
ok('건물 안은 피해 없음',r.safe===0,r);ok('리스폰 후보',r.spots>=10,r.spots);ok('쓰러짐 → 다른 곳에서 깨어남',r.fainting&&r.moved>=40&&r.afterHp>0&&/눈을 떴다/.test(r.card),r);
ok('페널티 3% 상한',r.lost===1500,r.lost);ok('깨어난 직후 보호',r.safeAfter===0,r);ok('보건진료소',r.clinic[0]&&r.clinic[1]===2000,r);ok('저장, 상태 줄, 정보 창, 스킬트리 기술 목록',r.saved&&r.acts&&r.line&&/캐릭터 정보/.test(r.sheet),r);
ok('기력 최대, 생활 사고, HP 1에서 멈춤, 레벨업 기력 채움',r.stMax>=100&&r.misHit&&r.floor>=1&&r.lvSt&&r.list>=12,{stMax:r.stMax,mis:r.mis,mis2:r.mis2,floor:r.floor,lvSt:r.lvSt});
await p.screenshot({path:OUT+'/vitals.png'});
ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();
