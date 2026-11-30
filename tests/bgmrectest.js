// 녹음 배경 음악 점검 (브라우저, 게임 본체 없이 audio.js만): 곡 파일 28개(.ogg, .mp3)가 200으로 오는지,
// 손짓(unlock) 뒤 낮 캠퍼스 분위기에서 곡이 실제로 재생되는지, 다음 곡, 즉석 음악 전환과 되돌리기, 보스 분위기 전환.
// 겹침 점검: 분위기 빠른 왕복, 다음 곡 연타, 엔진 전환, 탭 숨김 뒤에도 소리 나는 배경 음악이 하나뿐인지(재생 중인 오디오 요소 수, __audio._rec.live()),
// 덕킹(__audio.duck)이 음악 버스를 줄이고 되돌리는지.
// 사용: node tests/run.js tests/bgmrectest.js /tmp/out
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('console',m.text());});
  let bad=0;const ok=(c,msg)=>{console.log((c?'OK  ':'BAD ')+msg);if(!c)bad++;};
  await p.goto(URL.replace('index.html','privacy.html'));
  // 재생 중인 미디어 요소를 세는 훅(무음 blob 제외)
  await p.evaluate(()=>{window.__els=new Set();const pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){__els.add(this);return pl.apply(this,arguments);};
    window.__playing=()=>[...__els].filter(e=>!e.paused&&!/^blob:/.test(e.currentSrc)).length;});await p.addScriptTag({url:'http://game.local/i18n.js'}).catch(()=>{});await p.addScriptTag({url:'http://game.local/audio.js'});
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
  // 겹침: 부수기 켜고 끄기 빠르게 여러 번, 다음 곡 연타, 엔진 왕복, 탭 숨김 흉내
  const live=()=>p.evaluate(()=>Object.assign(__audio._rec.live(),{els:__playing(),mood:__audio.mood}));
  for(let i=0;i<6;i++){await p.evaluate(on=>{__g.SM.on=on;},i%2===0);await p.waitForTimeout(1100);}
  for(let i=0;i<5;i++){await p.evaluate(()=>__audio.next());await p.waitForTimeout(150);}
  await p.evaluate(()=>{__g.SM.on=false;__audio.set('engine','gen');});await p.waitForTimeout(400);await p.evaluate(()=>__audio.set('engine','rec'));
  await p.waitForTimeout(900);await p.evaluate(()=>__audio.unlock());await p.evaluate(()=>__audio.unlock());
  await p.waitForTimeout(4500);let L=await live();console.log(JSON.stringify(L));
  ok(L.decks.length===1&&L.els===1&&L.gen.length===0&&L.crk<0.01,'녹음 음악 모드 소리 나는 음악 1개 (덱 '+L.decks.length+', 재생 요소 '+L.els+', 즉석 '+L.gen.length+')');
  await p.evaluate(()=>__audio.set('engine','gen'));await p.waitForTimeout(4500);L=await live();
  ok(L.decks.length===0&&L.els===0&&L.gen.length===1,'즉석 음악 모드 소리 나는 음악 1개 (덱 '+L.decks.length+', 재생 요소 '+L.els+', 즉석 '+L.gen.length+'/'+L.genAll+')');
  await p.evaluate(()=>__audio.set('engine','rec'));await p.waitForTimeout(4000);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await p.waitForTimeout(1200);
  L=await live();ok(L.els===0,'탭 숨김: 재생 요소 '+L.els);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});await p.waitForTimeout(2000);
  L=await live();ok(L.els===1&&L.decks.length===1,'탭 복귀: 재생 요소 '+L.els);
  // 덕킹: 버스킹(busker), 합주(ensemble)가 쓰는 공용 API
  const m0=L.music;await p.evaluate(()=>__audio.duck('busker',true));await p.waitForTimeout(2000);L=await live();ok(L.music<m0*0.3&&L.duck===0.2,'덕킹 켬: 음악 버스 '+m0.toFixed(3)+' -> '+L.music.toFixed(3));
  await p.evaluate(()=>__audio.duck('busker',false));await p.waitForTimeout(2000);L=await live();ok(Math.abs(L.music-m0)<0.01&&L.els===1,'덕킹 끔: '+L.music.toFixed(3)+', 재생 요소 '+L.els);
  ok(!errs.length,errs.length?'ERRORS '+errs.join(' | '):'no errors');
  await b.close();console.log(bad?'FAIL '+bad:'PASS');process.exit(bad?1:0);})();
