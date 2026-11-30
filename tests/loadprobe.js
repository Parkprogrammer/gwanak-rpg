// 첫 화면 내려받기 점검 (tools/loadsize.js 짝): 한국어로 부팅해 요청 목록을 남기고, i18n-en*.js 를 받지 않는지 본다.
// 그다음 언어 버튼으로 English로 바꿔 사전을 받고 화면이 영어로 바뀌는지 본다. 결과: <출력>/loadprobe.json
const {chromium}=require('playwright');const fs=require('fs');const URL0=process.argv[2];const OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const res={};
async function run(name,url,after){const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[],reqs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/fonts/.test(r.url()))errs.push(r.status()+' '+r.url());});
  p.on('request',r=>{const u=new URL(r.url());if(u.host==='game.local')reqs.push(u.pathname.slice(1)+u.search);});
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g,null,{timeout:180000});const ready=reqs.slice();await p.waitForTimeout(8000);
  const info=await p.evaluate(()=>({idle:window.IdleMods?IdleMods.done.length+'/'+IdleMods.list.length:null,legends:!!(window.Legends&&Legends.loaded),busker:!!window.Busker,sitcom:!!window.Sitcom,lang:I18N.lang,hang:(document.body.innerText.match(/[가-힣]/g)||[]).length,len:document.body.innerText.length}));
  const boot=reqs.slice();let extra=null;if(after)extra=await after(p);
  res[name]={errs,ready,boot,info,extra,later:reqs.slice(boot.length)};
  console.log(name,info,'reqs at ready',ready.length,'after 8s',boot.length,'en dict',ready.concat(boot).filter(u=>/i18n-en/.test(u)).length,'en dict',boot.filter(u=>/i18n-en/.test(u)),errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');
  await p.close();}
await run('ko',URL0+'?server=off&lang=ko',async p=>{
  // 쉴 때 받는 것까지 기다린 뒤 English로 바꾸기
  for(let i=0;i<30;i++){await p.waitForTimeout(1000);const st=await p.evaluate(()=>({t:performance.now()|0,idle:window.IdleMods?IdleMods.done.length+'/'+IdleMods.list.length:null,legends:!!(window.Legends&&Legends.loaded),busker:!!window.Busker,sitcom:!!window.Sitcom,roe:!!window.RoeJump}));if(i%5==4||(st.legends&&st.idle==='4/4')){console.log('idle state',JSON.stringify(st));}if(st.legends&&st.idle==='4/4')break;}
  await p.evaluate(()=>{const b=document.getElementById('langToggle');if(b)b.click();else I18N.set('en');});
  for(let i=0;i<90;i++){await p.waitForTimeout(2000);const ok=await p.evaluate(()=>!!(window.__g&&window.I18N&&I18N.lang==='en'&&I18N.ready!==false)).catch(()=>false);if(ok)break;}
  await p.waitForTimeout(4000);
  return await p.evaluate(()=>({lang:I18N.lang,url:location.search,hang:(document.body.innerText.match(/[가-힣]/g)||[]).length,len:document.body.innerText.length,btn:(document.getElementById('langToggle')||{}).textContent}));});
await run('en',URL0+'?server=off&lang=en');
fs.writeFileSync(OUT+'/loadprobe.json',JSON.stringify(res,null,1));
console.log('ko->en',JSON.stringify(res.ko.extra));
await b.close();})();
