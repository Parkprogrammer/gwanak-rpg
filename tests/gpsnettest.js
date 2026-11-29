// 함께하기 + 실제 위치 연동: 연동 중에는 위치를 서버로 보내지 않고, 세이브에도 진짜 좌표가 들어가지 않는지.
// 준비: cd server && STATIC=.. DATA=/tmp/gw.json node node.js   실행: node tests/gpsnettest.js [http://localhost:8787/index.html] [ws://localhost:8787]
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const URL=(process.argv[2]||'http://localhost:8787/index.html')+'?server='+encodeURIComponent(process.argv[3]||'ws://localhost:8787');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:900,height:600}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await ctx.route(/\/(assets|textures)\.js(\?|$)/,r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
await ctx.addInitScript(()=>{window.__sentP=[];window.__sentSave=[];const s=WebSocket.prototype.send;WebSocket.prototype.send=function(d){try{const m=JSON.parse(d);if(m.t==='p')window.__sentP.push([m.x,m.z,m.mv]);if(m.t==='save'&&m.blob)window.__sentSave.push({pub:m.pub.pos,blob:JSON.parse(m.blob).rpg.character.pos,field:Object.keys(JSON.parse(m.blob).ls).filter(k=>/field-v/.test(k))});}catch(e){}return s.call(this,d);};});
await ctx.grantPermissions(['geolocation']);await ctx.setGeolocation({latitude:37.4601,longitude:126.9520,accuracy:8});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__net&&window.RPGSave&&window.FieldLink&&__net.status()==='guest',null,{timeout:240000});
await p.evaluate(()=>{[...document.querySelectorAll('#card button')].find(x=>/바로 시작/.test(x.textContent)).click();document.getElementById('card').hidden=true;localStorage.setItem('gwanak-field-v1','{"v":1,"log":{"x":{"p":[1,2]}}}');});
await p.evaluate(()=>__net.openLobby());await p.fill('#net-name','현장'+Date.now()%100000);await p.fill('#net-pin','2468');await p.click('#net-make');
await p.waitForFunction(()=>__net.status()==='online'&&__net.me(),null,{timeout:60000});await p.evaluate(()=>{document.getElementById('card').hidden=true;});await sleep(3000);
const before=await p.evaluate(()=>({x:Math.round(__g.P.x),z:Math.round(__g.P.z),n:__sentP.length}));
// 실제 위치 연동 켜고, 지도 안의 다른 곳(300m 떨어진 자리)으로 가짜 GPS
const real=await p.evaluate(()=>{const g=__g,o=g.D.origin,x=g.P.x+300,z=g.P.z+200;FieldLink.gps.start(true);const lon=o[0]+x/(111320*Math.cos(o[1]*Math.PI/180)),lat=o[1]-z/110574;const ok=FieldLink.gps.feed({lat,lon,acc:8});return {ok,x:Math.round(x),z:Math.round(z)};});
await sleep(9500);await p.evaluate(()=>{RPG._.xp(50,'t');document.getElementById('card').hidden=true;__net.saveNow(true);});await sleep(2000);
const r=await p.evaluate(()=>({px:Math.round(__g.P.x),pz:Math.round(__g.P.z),sentP:__sentP.slice(),saves:__sentSave.slice(-1)[0]}));
const near=(a,b)=>Math.abs(a-b)<40;const out=[];const ok=(c,m,x)=>out.push((c?'PASS ':'FAIL ')+m+(c?'':' '+JSON.stringify(x)));
ok(real.ok&&Math.hypot(r.px-before.x,r.pz-before.z)>150,'가짜 GPS로 아바타가 실제 위치 쪽으로 옮겨 갔다',{before,real,r:[r.px,r.pz]});
ok(r.sentP.slice(before.n).every(q=>near(q[0],before.x)&&near(q[1],before.z)),'연동 중에는 진짜 위치를 서버로 보내지 않는다',r.sentP.slice(before.n));
ok(r.saves&&near(r.saves.pub.x,before.x)&&near(r.saves.blob.x,before.x)&&near(r.saves.blob.z,before.z),'세이브의 위치도 연동 전 자리',r.saves);
// 연동이 꺼지면(여기서는 권한 오류로 저절로 꺼진다) 연동 전 자리로 돌아오고, 진짜 위치는 끝까지 나가지 않는다
await p.evaluate(()=>FieldLink.gps.stop());await sleep(3000);
const r2=await p.evaluate(()=>({px:Math.round(__g.P.x),pz:Math.round(__g.P.z),sentP:__sentP.slice()}));
ok(near(r2.px,before.x)&&near(r2.pz,before.z)&&r2.sentP.slice(before.n).every(q=>near(q[0],before.x)&&near(q[1],before.z)),'연동이 꺼지면 연동 전 자리로 돌아오고 진짜 위치는 나가지 않는다',r2);
ok(r.saves&&r.saves.field.length===0,'현장(GPS) 기록은 서버 세이브에 들어가지 않는다',r.saves);
ok(!errs.length,'페이지 오류 없음',errs.slice(0,3));console.log(out.join('\n'),JSON.stringify({before,real,r:[r.px,r.pz]}));await b.close();process.exit(out.some(x=>x.startsWith('FAIL'))?1:0);})().catch(e=>{console.error(e);process.exit(2);});
