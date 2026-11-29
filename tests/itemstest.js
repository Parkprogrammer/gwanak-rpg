// 아이템 드랍, 채집, 제작, 상점(items.js, shops.js) 스모크: 재료 추가, 몬스터 드랍 줍기, 채집 지점, 제작 카드와 품질, 상점 사기/팔기, 가방 재료 주머니
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/itemstest.js /tmp/items   (빠른 검증은 node tests/itemscheck.js)
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const ok=(n,c,i='')=>{console.log(c?'PASS':'FAIL',n,i);if(!c)process.exitCode=1;};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Items&&window.Shops&&window.RPG&&RPG._&&RPG._.R.started&&window.RPGX&&RPGX._deep,null,{timeout:500000});await p.waitForTimeout(2500);
await p.evaluate(()=>{try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;});
const r=await p.evaluate(()=>{const I=Items,P=__g.P;const o={};I.give("m_blueprint");o.give=I.count("m_blueprint");
  const d=I.dropAt(P.x+.5,P.z+.5,"meteor");o.drop=!!d;o.gp=I.GP.length;
  const g=I.GP[0];if(g){P.x=g.x;P.z=g.z;o.gat=Array.isArray(I.gather(g.d.id));}
  for(const [k,n] of Object.entries(I.D.RECIPES.find(x=>x.id==="herbtea").need))I.add(k,n);I.unlockCheck();o.make=I.craft("herbtea",2);
  P.pay=100000;o.buy=Shops.buy("coop","m:bean");o.sell=Shops.sell("coop","m:bean")>0;
  RPGX._.bagCard();o.bag=!!document.querySelector(".it-bag");I.craftCard("dorm");o.card=document.getElementById("it-craft").children.length;Shops.open("stationery");o.shop=document.querySelectorAll("[data-shb]").length;return o;});
ok('Items.give 재료',r.give>=1,JSON.stringify(r));ok('월드 드랍',r.drop);ok('채집 지점',r.gp>=15&&r.gat);ok('제작',r.make==="cr_herbtea");ok('상점 사기, 팔기',r.buy&&r.sell);ok('가방 재료 주머니',r.bag);ok('제작대 카드',r.card>=5);ok('상점 카드',r.shop>=3);
await p.screenshot({path:OUT+'/items.png'});ok('페이지 오류 없음',!errs.length,errs.slice(0,3).join(' | '));
}finally{await b.close();}})();
