// 화면 점검(QA) 한 번 부팅으로 여러 장: flock /tmp/pw.lock node tests/run.js tests/qasweep.js 출력폴더
// 낮 13시 맑음 주요 위치 + 밤 22시 3곳. 장마다 콘솔 에러 수(누적 차이), 그 위치 건물 b.mesh 표시 여부, 그리기 호출 수.
// GFX=low|mid|high (기본 mid), ONLY=gate,lib,... 로 일부만, 출력: qa_<이름>.png + qa_report.json
const {chromium}=require('playwright');const URL=process.argv[2],OUT=process.argv[3]||'.';const fs=require('fs');
const GFX=process.env.GFX||'mid';
// [이름, 바라볼 곳(동 번호 또는 [x,z]), 카메라 방향(도, 0=남쪽(-z)에서 북쪽 보기), 거리, 높이, 시각, 확인할 동들]
// 항목: [이름, 바라볼 곳(동 번호 또는 [x,z]), 카메라 방위(도, 0=남쪽에서 북쪽을 봄), 수평 거리, 지면 위 높이, 시각, 확인할 동들]
// 또는 [이름, {cam:[x,dy,z], at:[x,dy,z]}, 시각, 동들] (dy 는 그 자리 지면 위 높이)
const L=[
 ['gate',{cam:[-265,9,-575],at:[-215,10,-470]},13,[]],
 ['gateplaza',{cam:[-196,5,-425],at:[-228,1,-468]},13,[]],
 ['garden',[-265,60],180,70,30,13,[]],
 ['lakepark',[-325,470],200,90,40,13,[]],
 ['valley','STREAM',180,70,30,13,[]],
 ['lib',{cam:[30,8,250],at:[100,14,320]},13,['62']],
 ['libstairs',{cam:[20,10,300],at:[45,12,345]},13,['62']],
 ['jaha',{cam:[30,30,95],at:[100,0,160]},13,[]],
 ['hum',{cam:[150,6,230],at:[200,9,160]},13,['1','2','3','4','5','8']],
 ['b64_67',[-137,-188],135,130,60,13,['64','67']],
 ['b75',[-190,630],200,140,70,13,['75','75-1']],
 ['nat18_19',[155,614],270,140,70,13,['18','19']],
 ['b102',[-120,300],180,150,70,13,['102','500']],
 ['redsq',[5,680],180,110,70,13,['33','34','36','37']],
 ['eng301',{cam:[175,30,1225],at:[120,40,1400]},13,['301','302']],
 ['b303',[51,1281.7],270,110,40,13,['303']],
 ['b138','138',90,110,45,13,['138']],
 ['b200','200',180,130,60,13,['200']],
 ['b500','500',270,130,70,13,['500']],
 ['dorm',[620,40],270,170,90,13,['900','901','902','903']],
 ['budle',[446,380],210,110,40,13,[]],
 ['n_gate',{cam:[-265,9,-575],at:[-215,10,-470]},22,[]],
 ['n_lib',{cam:[30,8,250],at:[100,14,320]},22,['62']],
 ['n_eng301',{cam:[175,30,1225],at:[120,40,1400]},22,['301','302']]].map(r=>typeof r[1]==='object'&&!Array.isArray(r[1])?[r[0],r[1],0,0,0,r[2],r[3]]:r);
// CUSTOM='이름:cx,dy,cz,ax,ay,az[,시각];이름2:...' 로 임시 시점 추가(dy, ay 는 지면 위 높이). 장마다 화면 가운데 광선이 맞은 물체 이름(hit)도 적는다
if(process.env.CUSTOM)for(const it of process.env.CUSTOM.split(';')){const [nm,v]=it.split(':');const a=v.split(',').map(Number);L.push([nm,{cam:a.slice(0,3),at:a.slice(3,6)},0,0,0,a[6]||13,[]]);}
const ONLY=process.env.ONLY?process.env.ONLY.split(',').concat(process.env.CUSTOM?process.env.CUSTOM.split(';').map(s=>s.split(':')[0]):[]):null;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1100,height:700}});const errs=[];
  p.on('pageerror',e=>errs.push('PAGE '+String(e).slice(0,300)));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,300));});
  p.on('response',r=>{if(r.status()>=400&&!/fonts/.test(r.url()))errs.push(r.status()+' '+r.url());});
  const t0=Date.now();await p.goto(URL+'?server=off&tut=0&gfx='+GFX,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.ASSETS&&ASSETS.ready&&(!window.GFX||GFX.ready||GFX.off),null,{timeout:400000});
  await p.waitForTimeout(8000);await p.keyboard.press('Escape');await p.waitForTimeout(1000);
  console.log('loaded',Math.round((Date.now()-t0)/1000)+'s','errors so far',errs.length);
  await p.evaluate(()=>{const g=__g;const st=document.createElement('style');st.textContent='body>*:not(canvas){visibility:hidden!important}';document.head.appendChild(st);
    g.setSpeed(0);try{dispatchEvent(new CustomEvent('gwanak:weather',{detail:{weather:'맑음',rain:false,heavy:false}}));}catch(_){}
    const r=g.renderer,o=r.render.bind(r);r.render=(s,c)=>{const k=window.__cam;if(k&&c===g.camera){c.position.set(k[0],k[1],k[2]);c.lookAt(k[3],k[4],k[5]);c.updateMatrixWorld();}o(s,c);
      if(c===g.camera&&!r.getRenderTarget())window.__info={calls:r.info.render.calls,tris:r.info.render.triangles};};
    for(const b of g.NAMED||[])if(b.labelS)b.labelS.material.opacity=0;});
  const rows=[];
  for(const [name,tgt,deg,dist,hh,hour,dongs] of L){if(ONLY&&!ONLY.includes(name))continue;const e0=errs.length;
    const info=await p.evaluate(([tgt,deg,dist,hh,hour,dongs])=>{const g=__g;let tx,tz;
      if(tgt&&tgt.cam){const c=tgt.cam,l=tgt.at;const gh0=(x,z)=>(window.Roads&&Roads.groundHeight)?Roads.groundHeight(x,z):g.hAt(x,z);tx=l[0];tz=l[2];window.__cam=[c[0],gh0(c[0],c[2])+c[1],c[2],l[0],gh0(l[0],l[2])+l[1],l[2]];}
      else if(tgt==='STREAM'){const s=window.Trails&&Trails.streams&&Trails.streams[0];if(s&&s.start&&s.end){tx=(s.start[0]+s.end[0])/2;tz=(s.start[s.start.length-1]+s.end[s.end.length-1])/2;}else{tx=-560;tz=200;}}
      else if(typeof tgt==='string'){const bb=g.BYDONG.get(tgt);tx=bb.c[0];tz=bb.c[1];}else{tx=tgt[0];tz=tgt[1];}
      const gh=(x,z)=>(window.Roads&&Roads.groundHeight)?Roads.groundHeight(x,z):g.hAt(x,z);
      if(!(tgt&&tgt.cam)){const a=deg*Math.PI/180,cx=tx-Math.sin(a)*dist,cz=tz-Math.cos(a)*dist;const yc=Math.max(gh(cx,cz)+hh,gh(tx,tz)+hh*0.5),yt=gh(tx,tz)+4;
      window.__cam=[cx,yc,cz,tx,yt,tz];}const K=window.__cam;g.P.x=K[3]+(K[0]-K[3])*0.3;g.P.z=K[5]+(K[2]-K[5])*0.3;g.t=g.dayIdx()*1440+hour*60;
      const bs=dongs.map(d=>{const bb=g.BYDONG.get(d);if(!bb)return d+':없음';const m=bb.mesh;let vis=!!(m&&m.visible);let o=m;while(vis&&o){if(!o.visible)vis=false;o=o.parent;}const inScene=!!(m&&(()=>{let q=m;while(q.parent)q=q.parent;return q===g.scene;})());
        return d+':'+(m?(vis&&inScene?'보임':'숨김'+(inScene?'':'(장면 밖)')):'mesh없음')+(bb.collapsed?'(무너짐)':'');});
      let hit=null;try{const T=THREE,K2=window.__cam,o=new T.Vector3(K2[0],K2[1],K2[2]),d=new T.Vector3(K2[3]-K2[0],K2[4]-K2[1],K2[5]-K2[2]).normalize();
        const rc=new T.Raycaster(o,d,0.5,2000);rc.camera=g.camera;const hs=rc.intersectObjects(g.scene.children,true).filter(h=>{let q=h.object;while(q){if(!q.visible)return false;q=q.parent;}return !(h.object.isSprite||h.object.isPoints||h.object.isLine);});
        if(hs[0]){const ch=[];let q=hs[0].object;while(q&&q!==g.scene&&ch.length<4){ch.push((q.name||q.type)+(q.userData&&q.userData.dong?'#'+q.userData.dong:''));q=q.parent;}
          const bb=(g.NAMED||[]).concat([...g.BYDONG.values()]).find(b=>b.mesh&&(b.mesh===hs[0].object||b.mesh===hs[0].object.parent));hit={d:Math.round(hs[0].distance),p:hs[0].point.toArray().map(Math.round),chain:ch.join('<'),bld:bb?(bb.dong+' '+(bb.name||'')):null};}}catch(e){hit=String(e).slice(0,80);}
      return {cam:window.__cam.map(v=>Math.round(v)),bs,hit};},[tgt,deg,dist,hh,hour,dongs]);
    await p.waitForTimeout(4500);await p.screenshot({path:`${OUT}/qa_${name}.png`});
    const ri=await p.evaluate(()=>window.__info);const row={name,hour,err:errs.length-e0,newErr:errs.slice(e0,e0+3),...info,calls:ri&&ri.calls,tris:ri&&ri.tris};rows.push(row);console.log(JSON.stringify(row));}
  fs.writeFileSync(OUT+'/qa_report.json',JSON.stringify({rows,errs:errs.slice(0,40),total:errs.length},null,1));
  console.log('total errors',errs.length);for(const e of errs.slice(0,15))console.log(' ',e);await b.close();})();
