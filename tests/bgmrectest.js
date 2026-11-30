// 녹음 배경 음악 점검 (브라우저, 게임 본체 없이 audio.js만): 곡 파일 28개(.ogg, .mp3)가 200으로 오는지,
// 손짓(unlock) 뒤 낮 캠퍼스 분위기에서 곡이 실제로 재생되는지, 다음 곡, 즉석 음악 전환과 되돌리기, 보스 분위기 전환.
// 사용: node tests/run.js tests/bgmrectest.js /tmp/out
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('console',m.text());});
  let bad=0;const ok=(c,msg)=>{console.log((c?'OK  ':'BAD ')+msg);if(!c)bad++;};
  await p.goto(URL.replace('index.html','privacy.html'));await p.addScriptTag({url:'http://game.local/i18n.js'}).catch(()=>{});await p.addScriptTag({url:'http://game.local/audio.js'});
  const files=await p.evaluate(()=>__audio.tracks.map(t=>t.file));ok(files.length>=10,'곡 '+files.length+'개');
  for(const f of files)for(const e of ['ogg','mp3']){const st=await p.evaluate(async u=>{const r=await fetch(u);const n=(await r.arrayBuffer()).byteLength;return r.status+' '+n;},f+'.'+e);ok(st.startsWith('200 ')&&+st.split(' ')[1]>100000,f+'.'+e+' '+st);}
  await p.evaluate(()=>{window.__g={P:{x:0,z:0},t:12*60,NAMED:[],npcs:[],buses:[]};});
  await p.mouse.click(5,5);await p.waitForTimeout(4000);
  let r=await p.evaluate(()=>({mood:__audio.mood,tr:__audio.track,eng:__audio.engine,ext:__audio._rec.ext,d:__audio._rec.decks}));console.log(JSON.stringify(r));
  ok(r.mood==='campus'&&r.tr&&r.eng==='rec','낮 캠퍼스 녹음 곡: '+(r.tr&&r.tr.t));
  const cur=r.d.find(d=>d.on);ok(cur&&!cur.paused&&cur.t>0.5,'재생 중 '+(cur&&cur.t.toFixed(1))+'초');
  const id0=r.tr&&r.tr.id;await p.evaluate(()=>__audio.next());await p.waitForTimeout(3500);
  r=await p.evaluate(()=>({tr:__audio.track,d:__audio._rec.decks}));ok(r.tr&&r.tr.id!==id0,'다음 곡: '+id0+' -> '+(r.tr&&r.tr.id));
  await p.evaluate(()=>__audio.set('engine','gen'));await p.waitForTimeout(3500);
  r=await p.evaluate(()=>({eng:__audio.engine,song:__audio.song,d:__audio._rec.decks}));ok(r.eng==='gen'&&r.song&&r.d.every(d=>!d.on),'즉석 음악으로 전환 '+JSON.stringify(r.song));
  await p.evaluate(()=>__audio.set('engine','rec'));await p.waitForTimeout(3000);
  r=await p.evaluate(()=>({eng:__audio.engine,tr:__audio.track}));ok(r.eng==='rec'&&r.tr,'녹음 음악으로 되돌리기 '+(r.tr&&r.tr.t));
  await p.evaluate(()=>__audio.set('engine',undefined));
  await p.evaluate(()=>{__g.SM={on:true};});await p.waitForTimeout(2500);
  r=await p.evaluate(()=>({mood:__audio.mood,tr:__audio.track}));ok(r.mood==='smash'&&r.tr&&/awake|battle/.test(r.tr.id),'부수기 곡 '+(r.tr&&r.tr.id));
  ok(!errs.length,errs.length?'ERRORS '+errs.join(' | '):'no errors');
  await b.close();console.log(bad?'FAIL '+bad:'PASS');process.exit(bad?1:0);})();
