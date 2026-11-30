// 배경 음악 분위기 판정 점검(게임 안): 시간대, 버들골, 공대, 도서관 안, 비, 레이싱 비슷한 상황에서 __audio.mood가 맞게 바뀌는지
// 사용: flock /tmp/pw.lock node tests/run.js tests/bgmzonetest.js /tmp/out   (판정은 같은 답 4초 + 마지막 전환 25초 뒤라 오래 걸린다)
const {chromium}=require('playwright');const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1000,height:650}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL+'?server=off',{waitUntil:'commit'});await p.waitForFunction(()=>window.__g&&window.__audio,null,{timeout:120000});await p.waitForTimeout(3000);
await p.evaluate(()=>{document.getElementById('card').hidden=true;__audio.unlock();__g.setSpeed&&__g.setSpeed(0);});
const step=async(name,fn,want,wait)=>{await p.evaluate(fn);await p.waitForTimeout(wait||31000);const r=await p.evaluate(()=>({mood:__audio.mood,song:__audio.song,v:__audio.voices,st:__audio.ctx&&__audio.ctx.state}));
  console.log((r.mood===want?'OK  ':'BAD ')+name+' -> '+r.mood+' (want '+want+') '+JSON.stringify(r.song)+' ctx '+r.st);};
await step('낮 12시 정문',()=>{const g=__g;g.t=Math.floor(g.t/1440)*1440+12*60;g.P.x=g.GATE[0];g.P.z=g.GATE[1];},'campus',6000);
await step('버들골',()=>{const g=__g,c=g.BUDLE.p.reduce((a,q)=>[a[0]+q[0]/g.BUDLE.p.length,a[1]+q[1]/g.BUDLE.p.length],[0,0]);g.P.x=c[0];g.P.z=c[1];},'park');
await step('공대 301동 근처',()=>{const g=__g,b=g.NAMED.find(b=>b.dong==='301');g.P.x=b.c[0]+30;g.P.z=b.c[1];},'eng');
await step('비',()=>{dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:true}}));const g=__g;g.P.x=g.GATE[0];g.P.z=g.GATE[1];},'rain');
await step('도서관 안',()=>{dispatchEvent(new CustomEvent('gwanak:weather',{detail:{rain:false}}));const g=__g;g.P.inside=g.LIB;},'study');
// 녹음 음악(기본)이면 곡 id, 즉석 음악이면 곡 번호가 바뀌어야 한다
await step('다음 곡',()=>{window.__cur=()=>__audio.track?__audio.track.id:__audio.song&&__audio.song.no;window.__s0=__cur();__audio.next();},'study',3500);
console.log(await p.evaluate(()=>__cur()!==window.__s0?'OK  다음 곡 '+__cur():'BAD 다음 곡'));
await step('부수기',()=>{__g.P.inside=null;__g.SM.on=true;},'smash',3000);
await p.evaluate(()=>{__g.SM.on=false;});
console.log(errs.length?'ERRORS '+errs.slice(0,6).join(' | '):'no errors');await b.close();})();
