// 메뉴 입구 점검: 데스크톱, 휴대폰에서 더보기 항목과 HUD 버튼을 덤프. 실행: node tests/run.js tests/hudmenutest.js <출력폴더>
const {chromium}=require('playwright');const fs=require('fs');
const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const res={};let fail=0;
for(const [name,vp,mob] of [['desk',{width:1280,height:780},false],['phone',{width:390,height:780},true]]){
  const ctx=await b.newContext({viewport:vp,isMobile:mob,hasTouch:mob});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'?server=off',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__g&&__g.P&&document.getElementById('hx-bar'),null,{timeout:900000});
  await p.waitForTimeout(6000);
  const d=await p.evaluate(()=>{const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.visibility!=='hidden';};
    const lab=e=>(e.innerText||e.textContent||e.title||'').replace(/\s+/g,' ').trim().slice(0,40);
    const all=[...document.querySelectorAll('#hud button[id], body > button[id], body > div > button[id]')].map(e=>({id:e.id,t:lab(e),vis:vis(e)}));
    const bar=[...document.querySelectorAll('#hx-bar>button')].filter(vis).map(lab);
    window.HUD.more();const more=[...document.querySelectorAll('#hx-more .hx-grid button')].map(lab);
    return {all,bar,more};});
  console.log(name,'more:',d.more.join(' | '));await p.screenshot({path:`${OUT}/hudmenu_${name}.png`,timeout:240000}).catch(e=>console.log('shot skip',e.message.split('\n')[0]));
  const hv=await p.evaluate(()=>{const f=document.querySelector('#hx-more .hx-grid button');const m=document.getElementById('hx-vh');const r=m&&m.getBoundingClientRect();
    return !!(f&&/탈것/.test(f.innerText)&&r&&r.width>0&&r.right<=innerWidth&&r.bottom<=innerHeight);});
  d.vehicleEntry=hv;d.errs=errs;res[name]=d;console.log(name,'bar:',d.bar.join(' | '));console.log(name,'more:',d.more.join(' | '));console.log(name,'탈것 입구(더보기 맨 앞, 오른쪽 아래 🚗):',hv?'PASS':'FAIL');if(!hv)fail++;
  await ctx.close();}
fs.writeFileSync(OUT+'/hudmenu.json',JSON.stringify(res,null,1));await b.close();process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(2);});
