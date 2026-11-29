// 공동 보스 6종 + 번개 모임 마커 스크린샷: node tests/run.js tests/bossshots.js /tmp/boss
//   BOSSGLB=0 이면 코드 모델만(models/hf/bosses.json 무시). 결과: <out>/boss_<kind>.png, boss_<kind>_hit.png(체력 30%+피격), boss_marker.png, boss_down.png, boss_all.png
const {chromium}=require('playwright');const fs=require('fs');const OUT=process.argv[3]||'/tmp/boss';fs.mkdirSync(OUT,{recursive:true});
const HTML=`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#bcd7ea}canvas{display:block}</style><body>
<script src="/three.min.js"></script><script src="/boss-fx.js${process.env.BOSSGLB==='0'?'':''}"></script><script>
const r=new THREE.WebGLRenderer({antialias:true});r.setPixelRatio(1);r.shadowMap.enabled=true;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;document.body.appendChild(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color("#bcd7ea");s.fog=new THREE.Fog("#bcd7ea",80,300);s.add(new THREE.HemisphereLight(0xdfeeff,0x6b7a55,0.9));const sun=new THREE.DirectionalLight(0xfff2dd,1.4);sun.position.set(18,30,22);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});sun.shadow.mapSize.set(1024,1024);s.add(sun);
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshLambertMaterial({color:"#9bb98a"}));gnd.rotation.x=-Math.PI/2;gnd.receiveShadow=true;s.add(gnd);
const cam=new THREE.PerspectiveCamera(40,1,0.1,800);function size(){r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}size();
let items=[],hp=1,last=performance.now();
function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;for(const it of items)GwanakBoss.update(it,dt,hp);r.render(s,cam);requestAnimationFrame(loop);}requestAnimationFrame(loop);
window.clear=()=>{for(const it of items)GwanakBoss.dispose(it);items=[];};
window.show=(kinds,h,camv)=>{clear();hp=h;kinds.forEach((k,i)=>{const g=k==="marker"?GwanakBoss.meetMarker("번개 모임","자하연 앞 · 3명"):GwanakBoss.make(k,GwanakBoss.names[k]);const n=kinds.length,cols=Math.min(3,n);g.position.set(((i%cols)-(cols-1)/2)*13,0,-Math.floor(i/cols)*16);g.rotation.y=n>1?0:-0.35;s.add(g);items.push(g);});
  const c=camv||[0,6,22,0,4.2,0];cam.position.set(c[0],c[1],c[2]);cam.lookAt(c[3],c[4],c[5]);return items.map(g=>g.userData.height);};
window.hitAll=d=>items.forEach(g=>GwanakBoss.hit(g,d));window.downAll=()=>Promise.all(items.map(g=>GwanakBoss.down(g)));
window.info=()=>{let calls=0,tris=0;s.traverse(o=>{if(o.isMesh&&o.visible){calls++;const gg=o.geometry;tris+=(gg.index?gg.index.count:gg.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});return {calls,tris:Math.round(tris),hf:items.map(g=>!!g.userData.hf)};};
</script>`;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:720,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/deprecated/.test(m.text()))errs.push(m.text());});
await p.route(/__boss\.html/,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:HTML}));
await p.goto('http://game.local/__boss.html'+(process.env.BOSSGLB==='0'?'?bossglb=0':''));await p.waitForFunction(()=>window.GwanakBoss&&window.show,null,{timeout:20000}).catch(e=>{console.log('boot fail',errs);process.exit(1);});
const K=['midterm','deadline','queue','shuttle','storm','wifi'];
for(const k of K){await p.evaluate(k=>show([k],1,[k==='queue'?9:0,6.5,k==='queue'?19:21,0,k==='storm'?4.8:4.2,k==='queue'?-2:0]),k);await p.waitForTimeout(process.env.BOSSGLB==='0'?1200:4500);await p.screenshot({path:`${OUT}/boss_${k}.png`});
  const inf=await p.evaluate(()=>info());console.log(k,JSON.stringify(inf));
  await p.evaluate(()=>{hp=0.3;});await p.waitForTimeout(500);await p.evaluate(()=>{hitAll(12);setTimeout(()=>hitAll(27),150);});await p.waitForTimeout(450);await p.screenshot({path:`${OUT}/boss_${k}_hit.png`});}
await p.evaluate(()=>show(['marker'],1,[6,7,16,0,3,0]));await p.waitForTimeout(800);await p.screenshot({path:`${OUT}/boss_marker.png`});
await p.evaluate(()=>show(['shuttle'],0.2,[0,8,26,0,6,0]));await p.waitForTimeout(800);await p.evaluate(()=>{downAll();});await p.waitForTimeout(1000);await p.screenshot({path:`${OUT}/boss_down.png`});await p.waitForTimeout(3500);
const left=await p.evaluate(()=>{let n=0;s.traverse(o=>n++);return n;});console.log('scene objects after down:',left);
await p.setViewportSize({width:1200,height:700});await p.evaluate(()=>{size();show(['midterm','deadline','queue','shuttle','storm','wifi'],1,[0,14,46,0,0,-8]);});await p.waitForTimeout(process.env.BOSSGLB==='0'?1200:6000);await p.screenshot({path:`${OUT}/boss_all.png`});
console.log('errors:',errs.length?errs.slice(0,8).join(' | '):'none');await b.close();})();
