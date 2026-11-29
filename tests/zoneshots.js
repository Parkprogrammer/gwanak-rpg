// 구역 소품 스크린샷: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/zoneshots.js 출력폴더
// za_<구역>.png (구역의 대표 소품 쪽), ONLY=eng,hum 처럼 일부만. SEASON=spring 이면 계절 고정(기본 spring). LOW=1 이면 ?gfx=low.
// 콘솔에 ZoneAssets.stats(구역별 그리기 호출, 개수, 정점 수)와 오류를 찍는다.
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';
const ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1000,height:640}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/ZONE-ASSETS|Error/.test(t))errs.push(t.slice(0,400));});
  await p.goto(URL+'?server=off'+(process.env.LOW?'&gfx=low':''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.ZoneAssets&&ZoneAssets.ready,null,{timeout:240000});
  await p.keyboard.press('Escape');await p.waitForTimeout(800);
  const st=await p.evaluate(s=>{document.body.dataset.season=s;for(const q of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap'])document.querySelectorAll(q).forEach(e=>e.style.display='none');
    const g=__g;g.setSpeed(1);g.t=g.dayIdx()*1440+13*60;const r=g.renderer,o=r.render.bind(r);r.render=(sc,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(sc,c);};
    return {stats:ZoneAssets.stats,zones:ZoneAssets.zones,hero:ZoneAssets.hero,err:ZoneAssets.error||null};},process.env.SEASON||'spring');
  console.log('stats',JSON.stringify(st.stats));for(const z of st.zones)console.log(z.id,'meshes',z.meshes,'got/want',Object.keys(z.want).map(k=>k+':'+(z.n[k]||0)+'/'+z.want[k]).join(' '),'lamp',z.n.lamp,'robot',z.n.robot||0,'drone',z.n.drone||0);
  // 보기: 구역 대표 + 종류별 첫 자리 몇 개 (kind@zone 이 아니라 spots 에서 고른다)
  const sp=await p.evaluate(()=>ZoneAssets.spots);
  const V=[];for(const id of Object.keys(st.hero))V.push([id,st.hero[id],13,5]);
  const pickS=(k,i)=>sp[k]&&sp[k][i]?{x:sp[k][i][0],z:sp[k][i][1],yaw:sp[k][i][2]}:null;
  for(const [n,k,i,d,hh] of [['armcell','armCell',0,9,4],['booth','booth',0,10,4],['bed','bed',8,8,3],['cherry','cherry',3,14,5],['sculpt','sculpt',0,7,3],['easel','easel',0,6,2.5],['plot','plot',0,10,5],['rack','rack6',0,8,3]]){const s=pickS(k,i);if(s)V.push([n,s,d,hh]);}
  for(const [id,h,dist,hh] of V){if(ONLY.length&&!ONLY.includes(id))continue;
    await p.evaluate(([h,dist,hh])=>{const g=__g;const y=g.hAt(h.x,h.z);const dx=Math.sin(h.yaw||0),dz=Math.cos(h.yaw||0);const cx=h.x+dx*dist-dz*dist*0.45,cz=h.z+dz*dist+dx*dist*0.45;g.P.x=cx+dx*30;g.P.z=cz+dz*30;window.__cam=[cx,y+hh,cz,h.x,y+1.0,h.z];},[h,dist,hh]);
    await p.waitForTimeout(2600);await p.screenshot({path:`${OUT}/za_${id}.png`});}
  console.log('statueGLB',await p.evaluate(()=>ZoneAssets.stats.statueGLB));
  console.log('render',await p.evaluate(()=>{const i=__g.renderer.info.render;return {calls:i.calls,tris:i.triangles};}));
  if(errs.length)console.log('errors',errs.slice(0,10));await b.close();})();
