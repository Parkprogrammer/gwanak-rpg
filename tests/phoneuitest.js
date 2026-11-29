// 휴대폰 HUD 겹침 점검: 세로 390x844, 가로 844x390, 작은 폰 360x740 에서 화면을 찍고 HUD 요소끼리 겹침, 44px 미만 버튼을 센다.
// flock -n /tmp/pw.lock timeout 300 node tests/run.js tests/phoneuitest.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VPS=(process.env.VPS||'390x844,844x390,360x740').split(',').map(s=>s.split('x').map(Number));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [w0,h0]=VPS[0];const ctx=await b.newContext({viewport:{width:w0,height:h0},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+(URL.includes('?')?'&':'?')+'gfx=low&server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g,null,{timeout:240000});await p.waitForTimeout(1500);
for(let i=0;i<5;i++){const ok=await p.evaluate(()=>{const t=document.getElementById('gm-title');if(t){const b=t.querySelector('button');if(b){b.click();return true;}}const c=document.getElementById('card');if(!c||c.hidden)return false;const btn=c.querySelector('#cacts button, button');if(btn){btn.click();return true;}return false;});if(!ok)break;await p.waitForTimeout(900);}
await p.evaluate(()=>{try{window.Tutorial&&Tutorial.skip&&Tutorial.skip();}catch(_){}try{Notify.push({type:'quest',title:'알림 시험: 새 퀘스트가 생겼어요',text:'자세한 글'});Notify.push({type:'reward',title:'보상 시험 +20 XP'});}catch(_){}});
await p.waitForTimeout(4000);
for(const [w,h] of VPS){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(1500);await p.evaluate(()=>{try{Notify.push({type:'quest',title:'알림 시험: 새 퀘스트'});}catch(_){}});await p.waitForTimeout(500);
  await p.screenshot({path:`${OUT}/phone_${w}x${h}.png`});
  const r=await p.evaluate(()=>{const W=innerWidth,H=innerHeight;const vis=e=>{if(!e)return null;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<0.05)return null;const r=e.getBoundingClientRect();if(r.width<4||r.height<4)return null;if(r.right<0||r.bottom<0||r.left>W||r.top>H)return null;return r;};
    const ids=['hud','pn-mini','hx-now','qn-tracker','nt-stack','nt-banner','hx-bar','hx-main','hx-ctx','hx-sug','joy','net-box','ph-chat','ph-chatbtn','net-event','net-notice','side','exChip','coChip','exDet','wd-bar','vh-btn','vh-hud','tut-box','core-pill','hx-scoot','hx-taxi','hx-vh','hx-auto','hx-wheelb','qn-auto','tx-hud','bal-chip','em-qbtn'];
    const extra=[...document.querySelectorAll('body > *')].filter(e=>e.id&&!ids.includes(e.id)&&e.tagName!=='CANVAS'&&e.tagName!=='SCRIPT'&&e.tagName!=='STYLE').filter(e=>{const s=getComputedStyle(e);return s.position==='fixed'&&vis(e);}).map(e=>e.id);
    const R={};for(const id of ids.concat(extra)){const e=document.getElementById(id);const q=vis(e);if(q)R[id]=[Math.round(q.left),Math.round(q.top),Math.round(q.right),Math.round(q.bottom)];}
    const ov=[];const ks=Object.keys(R);for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=R[ks[i]],c=R[ks[j]];const x=Math.min(a[2],c[2])-Math.max(a[0],c[0]),y=Math.min(a[3],c[3])-Math.max(a[1],c[1]);if(x>4&&y>4)ov.push(ks[i]+' x '+ks[j]+' ('+x+'x'+y+')');}
    const small=[];document.querySelectorAll('button').forEach(bn=>{const q=vis(bn);if(!q)return;const s=getComputedStyle(bn);let e=bn;while(e&&e!==document.body){const t=getComputedStyle(e);if(t.display==='none'||t.visibility==='hidden')return;e=e.parentElement;}if(q.width<40||q.height<40)small.push((bn.id||bn.className||bn.textContent.trim().slice(0,8))+':'+Math.round(q.width)+'x'+Math.round(q.height));});
    return {body:document.body.className,R,ov,small:small.slice(0,40)};});
  console.log(`== ${w}x${h} body=${r.body}`);console.log('rects',JSON.stringify(r.R));console.log('OVERLAP\n '+r.ov.join('\n '));console.log('SMALL',r.small.join(', '));}
// 채팅, 건의함 시트(있으면)
await p.setViewportSize({width:VPS[0][0],height:VPS[0][1]});await p.waitForTimeout(800);
const opened=await p.evaluate(()=>{const b=document.getElementById('ph-chatbtn');if(b){b.click();return 'chat';}return 'nochat';});await p.waitForTimeout(800);
await p.screenshot({path:`${OUT}/phone_chat.png`});
await p.evaluate(()=>{const b=document.getElementById('ph-chatbtn');if(b&&document.body.classList.contains('ph-chat-open'))b.click();try{Suggest.open();}catch(_){}});await p.waitForTimeout(900);
await p.screenshot({path:`${OUT}/phone_suggest.png`});
console.log('chat:',opened);
// 몬스터 겨루기 줄(세로)
await p.evaluate(()=>{try{__g.closeCard();}catch(_){}try{Wild.force();}catch(e){console.log(e.message)}});await p.waitForTimeout(5000);
const wl=await p.evaluate(()=>{const b=document.getElementById('wl-bar');const r=b&&!b.hidden&&b.getBoundingClientRect();const j=document.getElementById('joy').getBoundingClientRect();return r?{wl:[r.top,r.bottom],joy:[j.top,j.bottom]}:null;});console.log('battle',JSON.stringify(wl));
await p.screenshot({path:`${OUT}/phone_battle.png`});
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
