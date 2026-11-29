// 건물 카드 버튼 중복 점검: 63동 학생회관 카드를 여러 시간대(12시, 21시, 8시)에 열어 버튼 글자가 겹치지 않는지 본다
// 실행: node tests/run.js tests/carddeduptest.js <출력폴더>
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/index.html',OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];
p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('console: '+m.text());if(m.type()==='warning'&&/RPG|bcard|Legends|\[/.test(m.text()))errs.push('warn: '+m.text().slice(0,200));});
await p.goto(URL+'?server=off',{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.Legends&&Legends.loaded&&document.getElementById('loading').hidden,null,{timeout:240000});await p.waitForTimeout(3000);
let fail=0;
for(const hr of [12,21,8]){
  const r=await p.evaluate(hr=>{const g=__g;const d=Math.floor(g.t/1440);g.t=d*1440+hr*60;const b=g.SU||g.BYDONG.get('63');g.P.inside=b;g.renderBuildingCard(b);
    const L=[...document.querySelectorAll('#cacts button')].map(x=>x.textContent.trim());const seen={},dup=[];for(const t of L){if(seen[t])dup.push(t);seen[t]=1;}return {L,dup};},hr);
  console.log(hr+'시 버튼 '+r.L.length+'개: '+r.L.join(' | '));console.log('  중복: '+(r.dup.length?r.dup.join(', '):'없음'));if(r.dup.length)fail++;
  // 다시 그려도 같은 수인지
  const n2=await p.evaluate(()=>{const b=__g.SU||__g.BYDONG.get('63');__g.renderBuildingCard(b);__g.renderBuildingCard(b);return document.querySelectorAll('#cacts button').length;});
  if(n2!==r.L.length){console.log('  다시 그리니 '+n2+'개로 바뀜');fail++;}
}
await p.screenshot({path:OUT+'/card63.png'});
// 사람과 대화 카드도 같은 고리를 거친다(유행어, 직업 대화 등)
const t=await p.evaluate(()=>{const g=__g;g.P.inside=null;const n=g.npcs.find(x=>!x.isCat&&x.name);if(!n)return null;g.openTalk(n);const L=[...document.querySelectorAll('#cacts button')].map(x=>x.textContent.trim());const seen={},dup=[];for(const t of L){if(seen[t])dup.push(t);seen[t]=1;}return {L,dup};});
if(t){console.log('대화 버튼: '+t.L.join(' | '));console.log('  중복: '+(t.dup.length?t.dup.join(', '):'없음'));if(t.dup.length)fail++;}
const raw=await p.evaluate(()=>!!(window.RPG.__raw&&window.RPG.__raw!==window.RPG));console.log('RPG.__raw '+raw);
console.log(errs.length?'ERRORS\n'+[...new Set(errs)].slice(0,30).join('\n'):'no errors');
console.log(fail?'FAIL':'PASS');await b.close();})();
