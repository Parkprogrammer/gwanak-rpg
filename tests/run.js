// 서버 없이 테스트 돌리기: http://game.local/ 요청을 이 폴더의 파일로 바로 답한다.
// 사용: node tests/run.js tests/playtest.js [출력폴더]   (테스트에는 URL로 http://game.local/index.html 이 넘어간다)
const path=require('path'),fs=require('fs');const pw=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.svg':'image/svg+xml','.wasm':'application/wasm','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
async function serve(target){await target.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await target.route('http://game.local/**',route=>{const u=new URL(route.request().url());let f=path.join(ROOT,decodeURIComponent(u.pathname));if(process.env.NO_ASSETS&&u.pathname==='/assets.js')return route.fulfill({status:200,contentType:'text/javascript',body:''});if(process.env.NO_RPG&&u.pathname==='/rpg.js')return route.fulfill({status:200,contentType:'text/javascript',body:''});
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return route.fulfill({status:404,body:'not found'});
  route.fulfill({status:200,contentType:TYPES[path.extname(f).toLowerCase()]||'application/octet-stream',body:fs.readFileSync(f)});});}
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async o=>{const b=await launch(o);const nc=b.newContext.bind(b),np=b.newPage.bind(b);
  b.newContext=async(...a)=>{const c=await nc(...a);await serve(c);return c;};
  b.newPage=async(...a)=>{const p=await np(...a);await serve(p);return p;};return b;};
const test=path.resolve(process.argv[2]);const out=process.argv[3]||'.';
process.argv=[process.argv[0],test,'http://game.local/index.html',out];
require(test);
