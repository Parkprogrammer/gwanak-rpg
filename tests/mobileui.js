// 휴대폰 화면 가림 점검: 시작 → 첫 역할 고르기 → 몇 초 뒤 화면을 찍고, 3D 화면을 가리는 UI 넓이를 잰다.
// flock /tmp/pw.lock node tests/run.js tests/mobileui.js 출력폴더   (주소에 ?server=off 는 run.js 가 붙임)
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+(URL.includes('?')?'&':'?')+'gfx=low',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g,null,{timeout:+(process.env.BOOT_TIMEOUT||240000)});await p.waitForTimeout(1500);
// 시작 카드의 첫 버튼들을 차례로 눌러 게임 안으로
for(let i=0;i<4;i++){const ok=await p.evaluate(()=>{const c=document.getElementById('card');if(!c||c.hidden)return false;const btn=c.querySelector('#cacts button, button');if(btn){btn.click();return true;}return false;});if(!ok)break;await p.waitForTimeout(900);}
await p.waitForTimeout(6000);
await p.screenshot({path:OUT+'/mui_play.png'});
// 화면 가운데 띠(위 15%~아래 25% 사이)를 가리는 보이는 요소들
const cover=await p.evaluate(()=>{const W=innerWidth,H=innerHeight,y0=H*0.15,y1=H*0.75;const out=[];
  document.querySelectorAll('body *').forEach(e=>{if(e.id==='c'||e.tagName==='CANVAS')return;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<0.05)return;
    if(!(s.position==='fixed'||s.position==='absolute'))return;const r=e.getBoundingClientRect();if(r.width<40||r.height<30)return;
    const a=Math.max(0,Math.min(r.bottom,y1)-Math.max(r.top,y0))*Math.max(0,Math.min(r.right,W)-Math.max(r.left,0));if(a>W*(y1-y0)*0.03)out.push([(e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].join('.')),Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),Math.round(a/(W*(y1-y0))*100)+'%']);});
  return out.slice(0,25);});
console.log(cover.map(r=>r.join(' ')).join('\n'));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
