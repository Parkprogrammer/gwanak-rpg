// 초록 덩어리 감사: 정문 둘레(또는 캠퍼스 전체)의 초록색 둔덕, 덤불, 화단 메시를 출처 파일, 색, 크기, 도로/인도 여부와 함께 뽑고 스크린샷.
// 사용: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/greenaudit.js 출력폴더
//   Q='&beds=0' 처럼 주소 덧붙이기, PRE=이름 스크린샷 앞머리(기본 ga), ALL=1 이면 캠퍼스 전체 집계, SEASON=spring 등 계절 강제.
const {chromium}=require('playwright');const fs=require('fs');const URL=process.argv[2],OUT=process.argv[3]||'.';
const VIEWS={gatetop:[-230,-470,-10,120,-60],gatemid:[-228,-478,-30,45,-40],bed:[-215,-492,9,4.5,7]};
const INIT=()=>{let T0,done=false;const patch=v=>{if(done||!v||!v.Object3D)return;done=true;try{const P=v.Object3D.prototype,add=P.add;
  P.add=function(...objs){let src=this.userData&&this.userData.__src;if(!src){const st=(new Error().stack||'').split('\n');for(const l of st){const m=l.match(/\/([\w.-]+\.(?:js|html))(?:\?[^:]*)?:\d+/);if(m&&m[1]!=='three.min.js'){src=m[1];break;}}}
    for(const o of objs)if(o&&o.userData&&!o.userData.__src)o.userData.__src=src||'?';return add.apply(this,objs);};}catch(e){}};
  Object.defineProperty(window,'THREE',{configurable:true,get(){patch(T0);return T0;},set(v){T0=v;patch(v);}});};
const AUDIT=(all)=>{const g=__g,T=THREE,R=window.Roads;const C=[-230,-480],RAD=all?1e9:130;const out=[];const box=new T.Box3(),m4=new T.Matrix4(),c=new T.Color();
  const srcOf=o=>{let p=o;while(p){if(p.userData&&p.userData.__src)return p.userData.__src;p=p.parent;}return '?';};
  const vis=o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent;}return true;};
  const green=(r,gg,b)=>gg>r*1.08&&gg>b*1.15&&gg>0.12;
  const where=(x,z)=>!R?'?':R.isCrosswalk&&R.isCrosswalk(x,z)?'crosswalk':R.isRoad(x,z)?'road':R.isSidewalk&&R.isSidewalk(x,z)?'sidewalk':R.blocked&&R.blocked(x,z,0)?'blocked':'ground';
  const avgVC=geo=>{const a=geo.attributes.color;if(!a)return [1,1,1];let r=0,gg=0,b=0;const n=a.count,st=Math.max(1,Math.floor(n/200));let k=0;for(let i=0;i<n;i+=st){r+=a.getX(i);gg+=a.getY(i);b+=a.getZ(i);k++;}return [r/k,gg/k,b/k];};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(o=>{if(!(o.isMesh)||!vis(o))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||!mat.color)return;const mc=mat.color;const vc=mat.vertexColors?avgVC(o.geometry):[1,1,1];
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const gb=o.geometry.boundingBox;
    if(o.isInstancedMesh){let hit=0,ex=[],wh={};for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);const e=m4.elements;if(Math.abs(e[0])+Math.abs(e[5])+Math.abs(e[10])<1e-6)continue;box.copy(gb).applyMatrix4(m4).applyMatrix4(o.matrixWorld);const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2;if(Math.hypot(x-C[0],z-C[1])>RAD)continue;
        let r=mc.r*vc[0],gg=mc.g*vc[1],b=mc.b*vc[2];if(o.instanceColor){o.getColorAt(i,c);r*=c.r;gg*=c.g;b*=c.b;}if(!green(r,gg,b))continue;const w=box.max.x-box.min.x,h=box.max.y-box.min.y;if(w>40)continue;
        const wt=where(x,z);wh[wt]=(wh[wt]||0)+1;hit++;if(ex.length<4)ex.push([+x.toFixed(1),+z.toFixed(1),+w.toFixed(1),+h.toFixed(2),wt,+(box.min.y-g.hAt(x,z)).toFixed(2)]);}
      if(hit)out.push({src:srcOf(o),name:o.name||o.geometry.type,inst:o.count,hit,where:wh,col:'#'+c.setRGB(mc.r*vc[0],mc.g*vc[1],mc.b*vc[2]).getHexString(),ex});return;}
    box.setFromObject(o);const w=box.max.x-box.min.x,d=box.max.z-box.min.z,h=box.max.y-box.min.y;if(w>60||d>60)return;const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2;if(Math.hypot(x-C[0],z-C[1])>RAD)return;
    const r=mc.r*vc[0],gg=mc.g*vc[1],b=mc.b*vc[2];if(!green(r,gg,b))return;out.push({src:srcOf(o),name:(o.name||'')+'<'+((o.parent&&o.parent.name)||''),geo:o.geometry.type,col:'#'+c.setRGB(r,gg,b).getHexString(),x:+x.toFixed(1),z:+z.toFixed(1),w:+w.toFixed(1),d:+d.toFixed(1),h:+h.toFixed(2),where:where(x,z)});});
  return out;};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1000,height:640}});await p.addInitScript(INIT);const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await p.goto(URL+'?server=off'+(process.env.Q||''),{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.Roads||Roads.ready||Roads.off)&&(!window.Landmarks||Landmarks.ready),null,{timeout:300000});
  await p.waitForFunction(()=>!window.PlacementFix||PlacementFix.off||(PlacementFix.done&&PlacementFix.stats.passes>=4),null,{timeout:150000}).catch(()=>{});
  await p.keyboard.press('Escape');if(process.env.SEASON)await p.evaluate(s=>{document.body.dataset.season=s;},process.env.SEASON);await p.waitForTimeout(5000);
  const r=await p.evaluate(AUDIT,!!process.env.ALL);fs.writeFileSync(`${OUT}/green.json`,JSON.stringify(r,null,1));for(const i of r)console.log(JSON.stringify(i));
  {const st=await p.evaluate(()=>window.FlowerBeds?FlowerBeds.stats:null);console.log('FlowerBeds',JSON.stringify(st));}
  await p.evaluate(()=>{for(const s of ['#side','#hud','.panel','#toasts','#minimap','#net-chat','#tour-stamp','#tour-note','#mini','#minimap-wrap','#card'])document.querySelectorAll(s).forEach(e=>e.style.display='none');const g=__g;g.setSpeed(0);g.t=g.dayIdx()*1440+13*60;
    const rr=g.renderer,o=rr.render.bind(rr);rr.render=(s,c)=>{const k=window.__cam;if(k){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);};});
  const pre=process.env.PRE||'ga';
  {const st=await p.evaluate(()=>window.FlowerBeds?FlowerBeds.stats:null);// 게이트에서 가장 가까운 교통섬 화단을 근접 장면으로
    const a=st&&st.at&&st.at.slice().sort((u,v)=>Math.hypot(u[0]+230,u[1]+490)-Math.hypot(v[0]+230,v[1]+490))[0];if(a)VIEWS.island=[a[0],a[1],7,6,7];}
  for(const [n,v] of Object.entries(VIEWS)){await p.evaluate(v=>{const g=__g;let [x,z,dx,dy,dz]=v;const y=g.hAt(x,z);g.P.x=x+dx*0.3;g.P.z=z+dz*0.3;window.__cam=[x+dx,y+dy,z+dz,x,y+0.5,z];},v);await p.waitForTimeout(2500);await p.screenshot({path:`${OUT}/${pre}_${n}.png`});}
  if(errs.length)console.log('errors',errs.slice(0,5));await b.close();})();
