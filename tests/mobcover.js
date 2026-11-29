// 휴대폰 화면에서 UI가 3D 화면을 얼마나 가리는지 잰다(세로 390x844, 가로 844x390).
// NODE_PATH=/opt/node22/lib/node_modules flock -n /tmp/pw.lock timeout 600 node tests/run.js tests/mobcover.js 출력폴더   PREFIX=before
// 가리는 넓이 = 글자나 배경, 그림이 있는 보이는 요소들의 겹친 사각형 합(6px 칸). 전체 화면 대비 %.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const PRE=process.env.PREFIX||'mob';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+(URL.includes('?')?'&':'?')+'server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g,null,{timeout:400000});await p.waitForTimeout(1500);
for(let i=0;i<5;i++){const ok=await p.evaluate(()=>{const t=document.getElementById('gm-title');if(t){const b=t.querySelector('button');if(b){b.click();return true;}}const c=document.getElementById('card');if(!c||c.hidden)return false;const btn=c.querySelector('#cacts button, button');if(btn){btn.click();return true;}return false;});if(!ok)break;await p.waitForTimeout(900);}
await p.evaluate(()=>{try{window.Tutorial&&Tutorial.skip&&Tutorial.skip();}catch(_){}try{Notify.push({type:'quest',title:'알림 시험: 새 퀘스트가 생겼어요',text:'자세한 글'});Notify.push({type:'reward',title:'보상 시험 +20 XP'});Notify.push({type:'social',title:'세 번째 알림'});}catch(_){}});
await p.waitForTimeout(5000);
const measure=()=>p.evaluate(()=>{const W=innerWidth,H=innerHeight,C=6,nx=Math.ceil(W/C),ny=Math.ceil(H/C);const g=new Uint8Array(nx*ny);const per={};
  const paints=(e,s)=>{if(/^(IMG|SVG|BUTTON|INPUT|TEXTAREA|SELECT|VIDEO)$/i.test(e.tagName))return true;if(e.tagName==='CANVAS')return e.id!=='c'&&!e.closest('#c');
    const bg=s.backgroundColor;if(bg&&!/rgba\(.*,\s*0\)$/.test(bg)&&bg!=='transparent')return true;if(s.backgroundImage&&s.backgroundImage!=='none')return true;
    for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim())return true;return false;};
  const visible=e=>{let x=e;while(x&&x!==document.body){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<0.05)return false;x=x.parentElement;}return true;};
  document.querySelectorAll('body *').forEach(e=>{if(e.tagName==='SCRIPT'||e.tagName==='STYLE')return;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return;
    const r=e.getBoundingClientRect();if(r.width<2||r.height<2||r.right<=0||r.bottom<=0||r.left>=W||r.top>=H)return;if(r.width>=W*0.98&&r.height>=H*0.98)return;
    if(!paints(e,s)||!visible(e))return;let top=e;while(top.parentElement&&top.parentElement!==document.body)top=top.parentElement;const k=top.id?'#'+top.id:top.tagName.toLowerCase()+'.'+[...top.classList].slice(0,2).join('.');
    const x0=Math.max(0,Math.floor(r.left/C)),x1=Math.min(nx,Math.ceil(r.right/C)),y0=Math.max(0,Math.floor(r.top/C)),y1=Math.min(ny,Math.ceil(r.bottom/C));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*nx+x;if(!g[i]){g[i]=1;per[k]=(per[k]||0)+1;}}});
  let n=0;for(const v of g)n+=v;const tot=nx*ny;const top=Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+(v/tot*100).toFixed(1)+'%');
  const R=window.Render||{};const fs=[...document.querySelectorAll('#hx-line,#hud,body')].map(e=>getComputedStyle(e).fontSize);
  return {W,H,cover:(n/tot*100).toFixed(1),top,tier:R.tier,pr:__g.renderer&&__g.renderer.getPixelRatio(),body:document.body.className.slice(0,200),fs};});
const fpsOf=()=>p.evaluate(()=>new Promise(res=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else res((n/((performance.now()-t0)/1000)).toFixed(1));};requestAnimationFrame(f);}));
const shot=async(name)=>{await p.screenshot({path:`${OUT}/${PRE}_${name}.png`});const m=await measure();console.log(`== ${name} ${m.W}x${m.H} cover=${m.cover}% tier=${m.tier} pr=${m.pr} fs=${m.fs}`);console.log('  '+m.top.join(' | '));console.log('  body='+m.body);};
await shot('portrait');console.log('fps(portrait)',await fpsOf());
await p.evaluate(()=>{try{__g.cardOpen('시험 카드','부제','<p>카드 내용 시험 줄입니다. 건물 설명이 이 정도 길이로 들어갑니다.</p><p>둘째 줄</p><p>셋째 줄</p>');__g.act('닫기',__g.closeCard);__g.act('둘러보기',()=>{});}catch(_){}});await p.waitForTimeout(700);
await shot('portrait_card');await p.evaluate(()=>{try{__g.closeCard();}catch(_){}});
await p.setViewportSize({width:844,height:390});await p.waitForTimeout(2500);
await shot('landscape');console.log('fps(landscape)',await fpsOf());
const small=await p.evaluate(()=>{const out=[];document.querySelectorAll('button').forEach(b=>{let e=b;while(e&&e!==document.body){const t=getComputedStyle(e);if(t.display==='none'||t.visibility==='hidden')return;e=e.parentElement;}const r=b.getBoundingClientRect();if(!r.width||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return;if(r.width<32||r.height<32)out.push((b.id||b.className||b.textContent.trim().slice(0,6))+':'+Math.round(r.width)+'x'+Math.round(r.height));});return out.slice(0,30);});console.log('small(<32)',small.join(', '));
const rects=await p.evaluate(()=>['hud','ob-panel','qn-tracker','hx-now','pn-mini','nt-stack','hx-bar','hx-main','ph-ride','hx-auto','hx-wheelb','joy','ph-chatbtn','hx-sug','who-btn','hx-immx'].map(id=>{const e=document.getElementById(id);if(!e)return id+':-';const r=e.getBoundingClientRect();return id+':'+[r.left,r.top,r.width,r.height].map(Math.round).join(',');}).join(' '));console.log('rects',rects);
const gov=await p.evaluate(()=>{try{const a=GFX.gov.feed([20,20,20,20,20]);const b=GFX.gov.feed([60,60,60,60,60,60,60,60]);const c=GFX.gov.feed([20,20,20,20,20]);const d=GFX.gov.feed([60,60,60,60,60,60,60,60]);const r=JSON.stringify({down:[a.i,a.sub],up:[b.i,b.sub],flap:[c.i,c.blockedFor],blocked:[d.i],stats:GFX.stats().pr+' dv='+DistVis.scale});GFX.gov.set(2,'test');return r;}catch(e){return 'gov err '+e.message;}});console.log('gov',gov);
const st=await p.evaluate(()=>{const o={};try{o.gfx=window.GFX&&GFX.stats?GFX.stats():null;}catch(_){}try{o.perf=window.Perf&&Perf.stats?Perf.stats():null;}catch(_){}try{o.shadow=__g.renderer.shadowMap.enabled;o.far=__g.camera.far;o.fog=__g.scene.fog&&[__g.scene.fog.near,__g.scene.fog.far];o.calls=__g.renderer.info.render.calls;o.tris=__g.renderer.info.render.triangles;}catch(_){}return JSON.stringify(o).slice(0,900);});console.log('stats',st);
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
