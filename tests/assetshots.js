// 에셋 미리보기 스크린샷: node tests/run.js tests/assetshots.js 출력폴더
const {chromium}=require('playwright');const URL=(process.argv[2]||'').replace('index.html','assets-preview.html'),OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:900,height:560}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
for(const v of ['people','gate','bus','all','extra','kenney']){await p.goto(URL+'?v='+v);await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/prev_'+v+'.png'});}
console.log('errors:',errs.length?errs.join(' | '):'none');await b.close();})();
