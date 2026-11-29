// 특수 인물 스모크 테스트: 출몰, E로 말 걸기, 카드 버튼, 수첩, 부탁 하나씩 빠르게
// 사용: NO_ASSETS=1 flock /tmp/pw.lock node tests/run.js tests/snpctest.js [출력폴더]
const {chromium}=require('playwright');
const URL=process.argv[2]+'?rpg=1&server=off&role=student',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push(c);console.log(c?'PASS':'FAIL',n,c?'':(typeof i==='string'?i:JSON.stringify(i)));};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1100,height:760}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='warning'&&/SNPC/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.addInitScript(()=>{try{localStorage.removeItem('gwanak-snpc-v1');}catch(_){}});
await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.SpecialNPC&&SpecialNPC.D&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(800);
await p.evaluate(()=>{try{window.GameMenu&&GameMenu.hideTitle();}catch(_){}RPG._.R.queue.length=0;document.getElementById('card').hidden=true;});
const ids=await p.evaluate(()=>SpecialNPC.list());
for(const id of ids){
  const r=await p.evaluate(async id=>{const g=__g,K=SpecialNPC,n=K.D.npcs.find(x=>x.id===id);const h=n.haunts[0];
    const d0=Math.floor(g.t/1440)*1440;let day=Math.floor(g.t/1440);if(h.days){while(!h.days.includes(day%7))day++;}g.t=day*1440+((h.h?h.h[0]:12)+0.5)*60;
    if(h.wx==="rain")dispatchEvent(new CustomEvent("gwanak:weather",{detail:{rain:true}}));
    const pl=K.place(h.at);if(!pl)return {id,err:'no place'};g.P.x=pl.c[0];g.P.z=pl.c[1];g.P.inside=null;
    for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,550));K.frame();}
    const rt=K.RT[id];if(!rt||!rt.c)return {id,err:'no body'};g.P.x=rt.c[0]+1.5;g.P.z=rt.c[1]+1.5;await new Promise(r=>setTimeout(r,550));K.frame();
    document.getElementById('card').hidden=true;const vis=rt.obj.visible;const hint=RPGX.hint('');RPGX.interact();
    const t=document.getElementById('cwho').innerText,btns=[...document.querySelectorAll('#cacts button')].map(x=>x.textContent);
    document.getElementById('card').hidden=true;if(h.wx==="rain")dispatchEvent(new CustomEvent("gwanak:weather",{detail:{rain:false}}));
    return {id,vis,hint:/⭐/.test(hint),t,btns};},id);
  ok('특수 인물 '+id+': 출몰, E로 말 걸기',r.vis&&r.hint&&r.btns&&r.btns.length>=2,r);
}
const nb=await p.evaluate(()=>{SpecialNPC.open();const t=document.getElementById('cbody').innerText;return {t:t.slice(0,80),n:document.querySelectorAll('#cbody .doc').length};});
ok('수첩: 모든 인물 칸',nb.n===ids.length,nb);
await p.screenshot({path:OUT+'/특수인물.png'});
ok('오류 없음',errs.length===0,errs.slice(0,5).join(' | '));
}catch(e){ok('예외',false,String(e&&e.stack||e).slice(0,600));}finally{await b.close();console.log(results.filter(Boolean).length+'/'+results.length+' 통과');}})();
