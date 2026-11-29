// 핵심 재미 고리(core-loop.js) 점검: 오늘 카드, 오늘의 목표, 여정 탭, 앨범, 이야기, 여정 단계 보상이 오류 없이 도는지
// 실행: node tests/run.js tests/coretest.js /tmp/core   (주소에 ?core=1 을 붙여 자동 테스트에서도 첫걸음, 손맛을 켠다)
const {chromium}=require('playwright');const URL=process.argv[2].replace(/\?.*$/,'')+'?server=off&core=1';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const results=[];const ok=(n,c,d)=>results.push([c?'PASS':'FAIL',n,d||'']);
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.CoreLoop,null,{timeout:120000});await p.waitForTimeout(3000);
await p.evaluate(()=>{try{GameMenu.hideTitle();}catch(_){}try{RPG._.start?RPG._.start('student'):null;}catch(_){}document.getElementById('card').hidden=true;});
await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const C=CoreLoop;C._.rollDay();C.today();const ov=document.getElementById('core-ov');const out={today:!!ov,goals:C.S.day.goals.length,btn:!!document.getElementById('cl-btn')};
  C.journey('pass');out.pass=document.querySelectorAll('#core-ov .cl-tiers li').length;C.journey('story');out.story=document.querySelectorAll('#core-ov .cl-ch li').length;
  C.journey('album');out.album=C.albumPct();out.alb=document.querySelectorAll('#core-ov .cl-alb li').length;C.journey('rec');out.rec=document.querySelector('#core-ov .cl-body').innerText.length;
  const t0=C.S.jp.tier;C.addPts(6,'테스트');out.tierUp=C.S.jp.tier===t0+1;document.getElementById('core-ov')&&document.getElementById('core-ov').remove();return out;});
ok('오늘 카드',r.today&&r.btn,JSON.stringify(r));ok('오늘의 목표 1~3개',r.goals>=1&&r.goals<=3,''+r.goals);ok('여정 30단계 표',r.pass===30,''+r.pass);ok('이야기 10장',r.story===10,''+r.story);
ok('졸업 앨범',r.alb>5,r.alb+'칸 '+r.album+'%');ok('여정 단계 오름',r.tierUp);
await p.evaluate(()=>GameMenu.open('journey'));await p.waitForTimeout(300);
const m=await p.evaluate(()=>({h:document.getElementById('gm-h').innerText,n:document.querySelectorAll('#gm-body .cl-tiers li').length}));ok('게임 메뉴 여정 탭',m.n===30,JSON.stringify(m));
ok('오류 없음',errs.length===0,errs.slice(0,4).join(' | '));
for(const x of results)console.log(x.join('  '));console.log(`${results.filter(x=>x[0]==='PASS').length}/${results.length} 통과`);await b.close();})();
