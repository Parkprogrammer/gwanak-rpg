// 빈터 채우기(fill.js) 브라우저 점검 + 스크린샷: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/filltest.js 출력폴더
// 채우기 통계, 표시 칸이 숨었는지, 채우기 나무가 차도, 인도, 건물 위에 없는지, 주차장 메시, 그리기 호출(?fill=0 과 비교, FILLCMP=1). 사진: 102동 위, 캠퍼스 넓게
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={lot:[[-95,70,120],[-150,0,225]],wide:[[-420,330,-150],[60,0,500]]};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const runs=process.env.FILLCMP?['1','0']:['1'];let fail=false;
for(const f of runs){const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/\[FILL\]/.test(t))errs.push(t.slice(0,300));});
  await p.goto(URL+'?server=off&wild=off&gfx=mid&fill='+f,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.Roads&&Roads.ready&&window.ASSETS&&ASSETS.ready,null,{timeout:300000});
  await p.keyboard.press('Escape');await p.waitForTimeout(5000);
  await p.evaluate(()=>{const g=__g;document.body.classList.add('ui-clean');for(const s of ['#side','#hud','.panel','#toasts','#minimap','#mini','#card','#net-box','#qn-tracker'])document.querySelectorAll(s).forEach(e=>e.style.display='none');
    g.setSpeed(1);const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  for(const v of Object.keys(VIEWS)){await p.evaluate(([c,l])=>{const g=__g;g.P.x=l[0];g.P.z=l[2];window.__cam=[c[0],g.hAt(c[0],c[2])+c[1],c[2],l[0],g.hAt(l[0],l[2])+l[1],l[2]];g.t=g.dayIdx()*1440+13*60;},VIEWS[v]);
    await p.waitForTimeout(8000);
    const r=await p.evaluate(async()=>{const g=__g,R=g.renderer;R.info.autoReset=false;await new Promise(res=>requestAnimationFrame(()=>{R.info.reset();requestAnimationFrame(()=>setTimeout(res,0));}));const calls=R.info.render.calls,tris=R.info.render.triangles;R.info.autoReset=true;
      const F=window.CampusFill;if(!F||F.off)return {calls,tris,off:true};let bad=0,sent=0;const m=new THREE.Matrix4();const keys=new Set((F.trees||[]).map(t=>Math.round(t[0]*4)+','+Math.round(t[1]*4)));
      g.scene.traverse(o=>{if(!o.isInstancedMesh||o.count<300)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const e=m.elements;if(!e[0]&&!e[5])continue;if(e[12]<-9000)sent++;
        if(keys.has(Math.round(e[12]*4)+','+Math.round(e[14]*4))&&(Roads.blocked(e[12],e[14],0)||g.buildingAt(e[12],e[14],0)))bad++;}});
      return {calls,tris,stats:F.stats,bad,sent,lot:!!F.lotMesh};});
    console.log('fill='+f,v,JSON.stringify(r));if(f==='1'&&(r.bad||r.sent||!r.lot))fail=true;
    await p.screenshot({path:OUT+'/fill'+f+'_'+v+'.png'});}
  if(errs.length){console.log('errors',errs.slice(0,8));if(errs.some(e=>!/^\[FILL\] *\{/.test(e)&&!/\[FILL\] \{/.test(e)))fail=true;}
  await p.close();}
console.log(fail?'FAIL':'PASS');await b.close();process.exit(fail?1:0);})();
