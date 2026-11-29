// net-who.js(👥 접속자 탭, 같이 놀기, 파티) 점검: 서버 없이 가짜 메시지를 넣어 버튼, 목록, 초대 카드, 파티 점이 그려지는지. 사용: node tests/run.js tests/netwhotest.js
// 빠른 검사는 node tests/netwhonode.js (브라우저 없음)
const {chromium}=require('playwright');const URL=process.argv[2]+'?server=off';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1000,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__net&&window.NetWho,null,{timeout:180000});await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const P=__g.P;
  __net._handle({t:'welcome',v:4,pal:1,now:Date.now(),chars:[{id:'c-a',name:'가나',online:true,ch:1,role:'student',lv:4,pos:{x:P.x+30,z:P.z}}],chat:[],top:[],total:2,online:2,ch:1,chans:[{ch:1,n:2,cap:40},{ch:2,n:3,cap:40}],you:{id:'cme',name:'나',role:'student',sid:'2026-10001',saveAt:0,blocks:[]}});
  NetWho._onMsg({t:'welcome',pal:1,you:{id:'cme'}});
  NetWho._onMsg({t:'roster',ch:1,a:[['c-a',Math.round(P.x+30),Math.round(P.z),null,'battle',0]]});
  NetWho.open();await new Promise(r=>setTimeout(r,300));
  const box=document.getElementById('who');const row=box.querySelector('.pr');
  NetWho._onMsg({t:'pal',k:'inv',by:'가나',byId:'c-a',where:'버들골'});const inv=document.getElementById('who-inv');
  NetWho._onMsg({t:'pal',k:'pinv',by:'가나',byId:'c-a',p:['c-a']});document.querySelector('#who-inv [data-k=yes]').click();
  await new Promise(r=>setTimeout(r,400));
  return {btn:!!document.getElementById('who-btn'),open:!box.hidden,row:!!row&&/가나/.test(row.textContent),inv:!!inv,party:!!NetWho.party(),dots:!!document.getElementById('who-miniov')};});
const ok=r.btn&&r.open&&r.row&&r.inv&&r.party&&!errs.length;console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close();process.exit(ok?0:1);})();
