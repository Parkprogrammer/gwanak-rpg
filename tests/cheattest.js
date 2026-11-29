// 치트(cheat.js) 스모크: 혼자 하기에서 켜고 탈것을 사면 돈이 그대로이고 소유됨, 함께하기 흉내면 켜지지 않고 켠 채면 꺼짐, 설정 창에 칸
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/cheattest.js /tmp/cheat
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>console.log(c?'PASS':'FAIL',n,i);
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Vehicles&&window.Cheat&&window.RPG&&RPG._&&RPG._.R.started&&window.Balance,null,{timeout:300000});await p.waitForTimeout(2000);
const r=await p.evaluate(()=>{const g=__g,o={};o.single=GwanakMode.isSingle();Balance.pass(()=>{g.P.pay=1000;});
  o.offBuy=Vehicles.buy('sedan');o.on=Cheat.set(true);o.free=Cheat.free;
  const before=g.P.pay;o.buy=Vehicles.buy('sedan');o.payAfter=g.P.pay;o.before=before;o.own=Vehicles._S.own&&!!Vehicles._S.own.sedan;
  g.P.pay-=5000;o.payAfterMinus=g.P.pay;
  try{__ui.openSettings();}catch(e){}o.sec=!!document.getElementById('cheat-sec');o.cb=!!(document.getElementById('cheat-free')||{}).checked;
  o.badge=!(document.getElementById('cheat-badge')||{hidden:true}).hidden;try{__ui.closeSettings();}catch(e){}
  // 함께하기 흉내: 서버 상태 online
  const st=__net.status;__net.status=()=>'online';o.mFree=Cheat.free;Cheat.set(true);o.mOn=Cheat.on;__net.status=st;
  Cheat.set(true);const st2=__net.status;__net.status=()=>'online';o.mAuto=null;return new Promise(res=>setTimeout(()=>{o.mAuto=Cheat.on;__net.status=st2;Cheat.set(false);Balance.pass(()=>{g.P.pay=1000;});g.P.pay-=500;o.offMinus=g.P.pay;res(o);},2000));});
ok('혼자 하기 모드',r.single);
ok('치트 끔: 돈 모자라면 못 삼',!r.offBuy);
ok('치트 켬: 탈것 공짜 구매, 돈 그대로, 소유',r.on&&r.free&&r.buy&&r.payAfter===r.before&&r.own,JSON.stringify(r));
ok('치트 켬: 돈이 줄지 않음',r.payAfterMinus===r.before);
ok('설정 창 칸, 배지',r.sec&&r.cb&&r.badge);
ok('서버 접속 흉내: 켤 수 없음',!r.mFree&&!r.mOn);
ok('켠 채로 접속하면 자동 꺼짐',r.mAuto===false);
ok('치트 끄면 다시 돈이 줄어듦',r.offMinus===500,r.offMinus);
ok('페이지 오류 없음',!errs.length,errs.slice(0,3).join(' | '));
}catch(e){console.log('FAIL 예외',e.message);}finally{await b.close();}})();
