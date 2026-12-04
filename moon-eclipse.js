/* moon-eclipse.js: 실제 월식 시각(게임 시계 기준)에 하늘의 달이 가려진다. 부분식이면 어두워지고, 개기식이면 붉은 달.
   시각표는 NASA GSFC 월식 표(eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html)의 최대식 시각과 부분식, 개기식 길이. 반영식은 뺐다.
   render.js가 달 색(uMoonCol)을 정할 때 window.MoonEcl.at(dayIdx, hour)를 불러 곱한다(moonAt과 같은 날 셈: 2461101.5 + d + (h-9)/24).
   공용 엔진 campus-eclipse.js와 같은 표. 시험: ?eclipse=on 이면 늘 개기식, ?eclipse=off. API: window.MoonEcl {at(d,h), e} */
(function(){
  "use strict";
  const QS=new URLSearchParams(location.search),MODE=QS.get("eclipse");if(MODE==="off")return;
  const L=(a,b)=>window.I18N&&I18N.L?I18N.L(a,b):a;
  const U=(y,mo,d,h,mi)=>Date.UTC(y,mo-1,d,h,mi);
  // [UT 최대식, 부분식 분, 개기식 분, 본그림자 식분]
  const E=[[U(2026,3,3,11,34),207,58,1.151],[U(2026,8,28,4,14),198,0,.93],[U(2028,1,12,4,14),56,0,.066],[U(2028,7,6,18,21),141,0,.389],
    [U(2028,12,31,16,53),209,71,1.246],[U(2029,6,26,3,23),220,102,1.844],[U(2029,12,20,22,43),213,54,1.117],[U(2030,6,15,18,34),144,0,.502]];
  let said=0;
  function at(d,h){
    if(MODE==="on")return 1;
    const t=(2461101.5+d+(h-9)/24-2440587.5)*864e5;
    for(const [t0,P,T,mag] of E){const dm=Math.abs(t-t0)/6e4;if(dm>P/2)continue;
      const e=dm<=T/2?1:Math.min(.92,Math.min(1,mag)*(1-(dm-T/2)/(P/2-T/2)));
      if(e>.05&&said!==t0){said=t0;setTimeout(()=>{try{window.__g&&__g.toast&&__g.toast(e>=1?L("🌕 붉은 달이 떴어요. 개기월식이에요","🌕 A blood moon is up. Total lunar eclipse"):L("🌘 월식이 시작됐어요. 달을 올려다봐요","🌘 The lunar eclipse has begun. Look up at the moon"));}catch(_){}} ,0);}
      return e;}
    return 0;
  }
  const api=window.MoonEcl={e:0,at:(d,h)=>(api.e=at(d,h))};
})();
