/* lens-drops.js: 비 오는 날(gwanak:weather 이벤트의 rain) 화면에 빗방울이 맺혔다가 몇 개는 주르륵 흘러내린다. 센 비(heavy)면 더 자주.
   겨울(document.body.dataset.season winter)에는 눈이라 맺히지 않는다. HTML 방울 몇 개(휴대폰 8, 그 밖 14)를 돌려 쓰고 움직임은 CSS 전환에 맡긴다.
   그리기 호출 0. 공용 엔진 campus-lensdrops.js와 같은 방법. 끄기: ?lensdrops=off, 시험: ?lensdrops=on. API: window.LensDrops {n, made, ready} */
(function(){
  "use strict";
  const QS=new URLSearchParams(location.search),force=QS.get("lensdrops")==="on";
  const api=window.LensDrops={n:0,made:0,ready:false};
  if(QS.get("lensdrops")==="off"){api.ready=true;return;}
  // This idle module can load after the current weather was announced.
  let rain=document.body.classList.contains("mind-rain"),heavy=rain&&!!window.Mind?.W?.rain?.heavy;
  addEventListener("gwanak:weather",e=>{const d=e.detail||{};rain=!!d.rain;heavy=!!d.heavy;});
  const mobile=matchMedia("(pointer:coarse)").matches,MAX=mobile?8:14;
  const box=document.createElement("div");box.style.cssText="position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden";
  document.body.appendChild(box);
  const pool=[];
  for(let i=0;i<MAX;i++){const e=document.createElement("div");e.style.cssText="position:absolute;border-radius:50% 50% 48% 52%;opacity:0;will-change:transform,opacity;"+
    "background:radial-gradient(circle at 38% 34%, rgba(255,255,255,.85) 0 10%, rgba(255,255,255,0) 20%), radial-gradient(circle at 50% 58%, rgba(210,228,245,.12) 0 48%, rgba(240,248,255,.5) 64%, rgba(15,25,40,.38) 76%, rgba(0,0,0,0) 80%)";
    e.busy=false;box.appendChild(e);pool.push(e);}
  function drop(){
    const e=pool.find(p=>!p.busy);if(!e)return;e.busy=true;api.n++;api.made++;
    const w=innerWidth,h=innerHeight,sz=(10+Math.random()*16)*Math.max(.8,Math.min(1.4,h/700));
    Object.assign(e.style,{width:sz+"px",height:sz*(1.05+Math.random()*.15)+"px",left:Math.random()*w+"px",top:Math.random()*h*.85+"px",transition:"opacity .15s, transform .15s",transform:"scale(.4)",opacity:"0"});
    requestAnimationFrame(()=>{e.style.opacity=".9";e.style.transform="scale(1)";});
    const done=()=>{e.busy=false;api.n--;};
    setTimeout(()=>{
      if(Math.random()<.45){const dy=60+Math.random()*160,tt=1.2+Math.random();e.style.transition=`transform ${tt}s ease-in, opacity ${tt}s ease-in`;e.style.transform=`translate(${(Math.random()-.5)*14}px,${dy}px) scale(.75,1.25)`;e.style.opacity="0";setTimeout(done,tt*1000+50);}
      else{e.style.transition="opacity 1.2s";e.style.opacity="0";setTimeout(done,1250);}
    },900+Math.random()*2400);
  }
  let acc=0,last=performance.now();
  (function tick(){
    const now=performance.now(),wd=Math.min(.25,(now-last)/1000);last=now;
    const on=force||(rain&&document.body.dataset.season!=="winter"&&!document.hidden);
    if(on){acc+=wd*(force?4:heavy?3:1.6);while(acc>=1){acc-=1;drop();}}
    setTimeout(tick,100);
  })();
  api.ready=true;
})();
