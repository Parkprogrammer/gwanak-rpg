// 밤 자동차 불빛(car-lights.js): 22시에 램프와 빛 웅덩이가 생기고, 13시에는 꺼지는지. 정문 앞 차도에서 한 장
// flock /tmp/pw.lock node tests/run.js tests/carlightstest.js 출력폴더
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:960,height:600}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(URL+'?server=off&gfx=mid',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.CarLights&&CarLights.ready,null,{timeout:600000});await p.keyboard.press('Escape');
const at=async h=>{await p.evaluate(h=>{const g=__g;g.t=g.dayIdx()*1440+h*60;},h);await p.waitForTimeout(4000);return p.evaluate(()=>CarLights.stats());};
const night=await at(22);await p.screenshot({path:OUT+'/carlights_22.png'});const day=await at(13);
const ok=night.lamps>0&&night.pools>0&&day.lamps===0&&!errs.length;
console.log(ok?'PASS':'FAIL','night',JSON.stringify(night),'day',JSON.stringify(day),errs.slice(0,5));await b.close();process.exit(ok?0:1);})();
