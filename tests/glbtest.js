// GLB 교체 경로 테스트: models/manifest.json 을 가짜로 주고 버스·고양이가 GLB로 바뀌는지 본다
// 사용: node tests/run.js tests/glbtest.js 출력폴더 (GLB=경로로 시험용 GLB 지정, 없으면 models/ 안의 첫 GLB)
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
// GLB를 따로 주지 않으면 저장소 models/ 안의 첫 GLB로 시험한다(BUG-019)
const pickGlb=()=>{const path=require('path');const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const q=path.join(d,f.name);if(f.isDirectory()){const r=walk(q);if(r)return r;}else if(/\.glb$/i.test(f.name))return q;}return null;};return walk(path.join(__dirname,'..','models'));};
const glbPath=process.env.GLB||pickGlb();if(!glbPath){console.log('FAIL GLB 교체','시험할 GLB가 없어요(GLB=경로 또는 models/*.glb)');process.exit(1);}
const glb=fs.readFileSync(glbPath);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/models/manifest.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({bus:{file:'t.glb',height:3},cat:{file:'t.glb',height:0.5}})}));
await p.route('**/models/t.glb',r=>r.fulfill({status:200,contentType:'model/gltf-binary',body:glb}));
await p.goto(URL);await p.waitForFunction(()=>window.ASSETS&&ASSETS.ready,null,{timeout:120000});
const st=await p.evaluate(()=>({glb:ASSETS.stats.glb,busKids:__g.buses[0].mesh.userData.model.children.length,loader:!!THREE.GLTFLoader}));
const pass=st.glb.includes('bus')&&st.glb.includes('cat')&&st.loader;
console.log(pass?'PASS':'FAIL','GLB 교체',JSON.stringify(st),errs.join('|'));await b.close();process.exit(pass?0:1);})();
