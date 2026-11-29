/* render.js — 화면 전체의 빛과 공기 (렌더 품질 스레드, 2026-11-29)
   index.html 본체는 그대로 두고, 매 프레임 index 의 lighting() 다음(= renderer.render 직전)에 값을 덮어쓴다.
   - 하늘: 해 고도별 색 표(아침·한낮·노을·푸른 시간·밤), 해 둘레 빛무리, 절차 구름(비 오면 흐림), 별, 실제 달 위치·위상(달빛이 그림자를 만든다)
   - 대기: 안개 셰이더 조각(ShaderChunk fog_*)을 바꿔 높이 안개 + 대기 원근(멀수록 푸르게, 해 쪽은 따뜻하게). 하늘 지평선과 같은 색이라 관악산이 하늘로 녹아든다
   - 빛: 해·하늘광 색과 세기, 노출(밤에 눈이 적응하듯), 밤에는 달빛, 가로등 아래 빛 웅덩이
   - 그림자: 카메라가 보는 쪽으로 범위를 옮기고 확대 정도에 맞춰 크기 조절, 텍셀 단위로 붙여 흔들림 방지, 품질별 해상도
   - 후처리(높음만): HDR 렌더타깃(MSAA) → 블룸 2단 → ACES → 시간대 색보정(스플릿 토닝·채도·대비) → 비네팅·디더
   - 나무: 바람 흔들림 + 나무마다 기울기·수관 폭 다양화(정점 셰이더, 그림자도 같이), 근거리 풀(높음)
   - 날씨: "gwanak:weather" 비 → 하늘 흐림·안개 짙게, 겨울이면 비 대신 눈, 폭우에 번개(흔들림 줄이기 설정이면 끔)
   - 품질: 자동/낮음/보통/높음(localStorage gwanak.gfx.v1), 자동은 첫 몇 초 FPS로 단계 조절. ?gfx=low|mid|high 강제, ?gfx=0 이 모듈 끔
   API: window.GFX {mode, tier, set(mode), stats(), sunAt, moonAt, fogUniforms, wind}
   다른 스레드 주의: 물(자하연) 반사는 랜드마크 스레드 몫. GFX.sky() 로 현재 하늘·안개 색을 줄 수 있다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);const QG=(QS.get("gfx")||"").toLowerCase();
const MOBILE=innerWidth<760||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||"");
const LS="gwanak.gfx.v1";
const API=window.GFX={off:QG==="0"||QG==="off",ready:false,mode:"auto",tier:null,stats:()=>({off:true})};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

/* ───────── 해·달 위치 (서울 37.46N 126.95E, 게임 날짜 0 = 2026-03-02, 한국 표준시) ───────── */
function sunAt(d,h){const doy=61+d,dec=23.44*Math.sin(2*Math.PI*(284+doy)/365)*Math.PI/180,B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const st=h+(4*(126.95-135)+eot)/60,H=(st-12)*15*Math.PI/180,lat=37.46*Math.PI/180;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))+Math.PI;
  return {el,az,x:Math.sin(az)*Math.cos(el),y:Math.sin(el),z:-Math.cos(az)*Math.cos(el)};}
// 달: 저정밀 천체력(황경 주항 하나). 위상은 셰이더가 해·달 방향으로 직접 계산하므로 따로 필요 없다
function moonAt(d,h){const R=Math.PI/180,n=2461101.5+d+(h-9)/24-2451545.0;
  const L=218.316+13.176396*n,M=134.963+13.064993*n,F=93.272+13.22935*n;
  const lam=(L+6.289*Math.sin(M*R))*R,bet=5.128*Math.sin(F*R)*R,eps=23.439*R;
  const dec=Math.asin(Math.sin(bet)*Math.cos(eps)+Math.cos(bet)*Math.sin(eps)*Math.sin(lam));
  const ra=Math.atan2(Math.sin(lam)*Math.cos(eps)-Math.tan(bet)*Math.sin(eps),Math.cos(lam));
  const H=(280.46061837+360.98564736629*n+126.95)*R-ra,lat=37.46*R;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))+Math.PI;
  return {el,x:Math.sin(az)*Math.cos(el),y:Math.sin(el),z:-Math.cos(az)*Math.cos(el)};}
API.sunAt=sunAt;API.moonAt=moonAt;
if(API.off)return;

/* ───────── 1) 안개 셰이더 조각: 높이 안개 + 대기 원근 (모든 내장 재질에 적용, 재질이 컴파일되기 전에 붙어야 한다) ─────────
   uniform 값은 일반 객체({x,y,z})로 두어 재질마다 복제되지 않고 하나를 공유한다(three 의 cloneUniforms 는 Vector 만 복제). */
const FA={x:0,y:0.00028,z:1/170,w:0},FB={x:0,y:1,z:0,w:0},FH={x:0.7,y:0.8,z:0.9},FS={x:1,y:0.8,z:0.6};
API.fogUniforms={gwFogA:FA,gwFogB:FB,gwHaze:FH,gwSunHaze:FS};
{const C=T.ShaderChunk;
  C.fog_pars_vertex="#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n#endif";
  C.fog_vertex="#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogW = vec3( dot( viewMatrix[0].xyz, mvPosition.xyz ), dot( viewMatrix[1].xyz, mvPosition.xyz ), dot( viewMatrix[2].xyz, mvPosition.xyz ) );\n#endif";
  C.fog_pars_fragment="#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n\tuniform vec4 gwFogA;\n\tuniform vec4 gwFogB;\n\tuniform vec3 gwHaze;\n\tuniform vec3 gwSunHaze;\n\t#ifdef FOG_EXP2\n\t\tuniform float fogDensity;\n\t#else\n\t\tuniform float fogNear;\n\t\tuniform float fogFar;\n\t#endif\n#endif";
  C.fog_fragment=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 gwFC = fogColor;
	if ( gwFogA.x > 0.5 ) {
		float gwD = length( vFogW );
		vec3 gwDir = vFogW / max( gwD, 0.001 );
		float gwB = gwFogA.z;
		float gwDy = gwDir.y * gwD * gwB;
		float gwHf = exp( - max( cameraPosition.y - gwFogA.w, 0.0 ) * gwB ) * ( abs( gwDy ) > 0.0001 ? ( 1.0 - exp( - gwDy ) ) / gwDy : 1.0 );
		float gwEf = 1.0 - exp( - gwFogA.y * gwD * gwHf );
		float gwS = max( dot( gwDir, gwFogB.xyz ), 0.0 );
		gwFC = mix( gwHaze, gwSunHaze, gwFogB.w * pow( gwS, 6.0 ) );
		fogFactor = max( fogFactor, gwEf );
	}
	gl_FragColor.rgb = mix( gl_FragColor.rgb, gwFC, fogFactor );
#endif`;
  const add=u=>{u.gwFogA={value:FA};u.gwFogB={value:FB};u.gwHaze={value:FH};u.gwSunHaze={value:FS};};
  add(T.UniformsLib.fog);for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(u&&u.fogColor)add(u);}}

/* ───────── 2) 품질 단계 ───────── */
const DPR=window.devicePixelRatio||1;
const TIERS={
  low: {pr:Math.min(DPR,1),   shadow:1024,soft:false,shadowR:80, shadowEvery:2,post:false,grass:0,  oct:2,snow:700, treeRecv:false},
  mid: {pr:Math.min(DPR,1.5), shadow:2048,soft:true, shadowR:115,shadowEvery:1,post:false,grass:0,  oct:3,snow:1600,treeRecv:true},
  high:{pr:Math.min(DPR,2),   shadow:2048,soft:true, shadowR:150,shadowEvery:1,post:true, grass:1,  oct:4,snow:3000,treeRecv:true}};
const ORDER=["low","mid","high"];
let saved={};try{saved=JSON.parse(localStorage.getItem(LS)||"{}")||{};}catch(e){}
API.mode=TIERS[QG]?QG:(saved.mode&&(saved.mode==="auto"||TIERS[saved.mode])?saved.mode:"auto");
const forced=!!TIERS[QG];

let G=null,R=null,PREV=null,SUN=null,HEMI=null,SKY=null,SKYU=null;
let tier=null,P=TIERS.mid;
const ST={fps:0,frames:0,auto:[],postMs:0,errors:0};

/* ───────── 3) 하늘 셰이더 (index 의 skyDome 재질 교체; uniform 이름 top/hor/sunDir/sunCol 은 tour.js 사진 모드가 쓰므로 유지) ───────── */
const SKY_VS="varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p;}";
const SKY_FS=`uniform vec3 top,hor,sunDir,sunCol,uSunHaze,uMoonDir,uCloudLit,uCloudDark,uMoonCol;
uniform vec4 uCloud;uniform float uScat,uNight,uTime,uOct,uSunSize;
varying vec3 vD;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<5;i++){if(float(i)>=uOct)break;s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s;}
void main(){
  vec3 d=normalize(vD);float h=max(d.y,0.0);
  float s=max(dot(d,sunDir),0.0);
  vec3 hz=mix(hor,uSunHaze,uScat*pow(s,6.0));
  vec3 c=mix(hz,top,pow(h,0.48));
  c+=uSunHaze*uScat*pow(s,3.0)*0.18*(1.0-h);
  // 별: 3차원 칸마다 하나, 지평선 근처와 구름 뒤는 가림
  if(uNight>0.01){vec3 q=d*140.0;vec3 cell=floor(q);float r=h31(cell);
    if(r>0.972){vec3 sp=cell+0.5+(vec3(h31(cell+7.1),h31(cell+3.3),h31(cell+1.7))-0.5)*0.6;float dd=length(q-sp);
      float tw=0.65+0.35*sin(uTime*(2.0+r*3.0)+r*60.0);c+=vec3(0.85,0.9,1.0)*smoothstep(0.32,0.0,dd)*uNight*tw*(r-0.972)*60.0*smoothstep(0.02,0.25,d.y);}}
  // 달: 해 방향으로 위상이 저절로 생긴다
  float md=dot(d,uMoonDir);float mR=0.0105;
  if(md>0.999&&uMoonDir.y>-0.05){vec3 up=abs(uMoonDir.y)<0.99?vec3(0,1,0):vec3(1,0,0);vec3 rt=normalize(cross(up,uMoonDir));vec3 u2=cross(uMoonDir,rt);
    vec3 o=d-uMoonDir;vec2 l=vec2(dot(o,rt),dot(o,u2))/mR;float rr=dot(l,l);
    if(rr<1.0){vec3 n=normalize(l.x*rt+l.y*u2-sqrt(1.0-rr)*uMoonDir);float lit=smoothstep(-0.05,0.12,dot(n,sunDir));
      float mare=0.82+0.18*vn(l*3.0+4.0);c=mix(c,c*0.6+uMoonCol*(0.04+lit*mare*1.6),smoothstep(1.0,0.86,rr));}
    c+=uMoonCol*0.10*pow(max(md,0.0),2000.0)*uNight;}
  c+=uMoonCol*0.05*pow(max(md,0.0),60.0)*uNight;
  // 구름: 높이 평면에 투영한 fbm, 해 쪽 가장자리는 밝게
  if(uCloud.x>0.01&&d.y>0.0){vec2 uv=d.xz/(d.y+0.12)*2.4+uCloud.yz;float n=fbm(uv);float cov=uCloud.x;
    float den=smoothstep(1.0-cov-0.12,1.0-cov+0.28,n)*smoothstep(0.0,0.12,d.y);
    float thick=smoothstep(0.35,1.0,n);vec3 cc=mix(uCloudLit,uCloudDark,thick*uCloud.w);cc+=sunCol*0.25*pow(s,8.0)*(1.0-thick);
    c=mix(c,cc,den*0.92);}
  // 해
  c+=sunCol*(smoothstep(1.0-uSunSize,1.0-uSunSize*0.6,s)*14.0+pow(s,1400.0)*3.0+pow(s,90.0)*0.35);
  if(d.y<0.0)c=mix(hz,hz*0.85,clamp(-d.y*4.0,0.0,1.0));
  gl_FragColor=vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SU={uSunHaze:{value:new T.Color()},uMoonDir:{value:new T.Vector3(0,-1,0)},uCloudLit:{value:new T.Color()},uCloudDark:{value:new T.Color()},uMoonCol:{value:new T.Color("#dfe6ff")},
  uCloud:{value:new T.Vector4(0.3,0,0,0.6)},uScat:{value:0.5},uNight:{value:0},uTime:{value:0},uOct:{value:3},uSunSize:{value:0.00008}};

/* ───────── 4) 시간대 색 표 (해 고도 °). 색은 sRGB 16진수 → 선형으로 보간 ───────── */
// [고도, 천정, 지평선(해 반대), 지평선(해 쪽), 햇빛색, 햇빛세기, 하늘광 위, 하늘광 아래, 하늘광 세기, 노출, 해쪽 산란]
const KEYS=[
  [-18,"#02050d","#0c1326","#0d1428","#9fb6ff",0.0,"#4a5f94","#16181e",0.55,1.65,0.0],
  [-9, "#071331","#1c2850","#2a2a4c","#9fb6ff",0.0,"#5a6ea6","#1c1e26",0.62,1.55,0.2],
  [-3.5,"#1a2c5e","#4b5684","#c8735a","#ff7a40",0.0,"#7484b6","#34302c",0.62,1.35,0.8],
  [0.5,"#2f4f8c","#a993a6","#ff9150","#ff8a45",0.55,"#9fb0da","#574636",0.72,1.2,1.0],
  [5,  "#4570b2","#c7bcc2","#ffb57a","#ffb978",1.6,"#bccbea","#6a5f4a",0.82,1.1,0.9],
  [14, "#3d78c4","#b2c9e2","#f2dcc0","#ffe4c4",2.35,"#d2e2f8","#6f7056",0.88,1.0,0.55],
  [32, "#3473c8","#a3c2e4","#dfe8ee","#fff3e4",2.8,"#dbe9ff","#6f7a58",0.9,0.95,0.3],
  [70, "#2f6cc4","#a0c0e4","#e2eaf2","#fff8ee",2.95,"#dbe9ff","#707b58",0.9,0.95,0.25]];
const KC=KEYS.map(k=>k.map(v=>typeof v==="string"?new T.Color(v):v));
// 색보정(높음 후처리): [고도, 그림자 색조, 밝은 곳 색조, 채도, 대비, 블룸]
const GRADE=[[-18,"#c4d0ff","#d8dcff",0.78,1.02,0.55],[-4,"#c8c4ff","#ffd2b4",0.92,1.03,0.4],[1,"#c9c8ff","#ffd6a8",1.08,1.05,0.3],[6,"#dcdcf6","#ffe6c4",1.1,1.05,0.2],[20,"#f2f6ff","#fffaf0",1.16,1.08,0.1],[70,"#f4f8ff","#fffcf6",1.15,1.08,0.1]];
const GC=GRADE.map(k=>k.map(v=>typeof v==="string"?new T.Color(v):v));
const tc=[new T.Color(),new T.Color(),new T.Color(),new T.Color(),new T.Color(),new T.Color()];
function sample(tab,deg,i,out){let a=tab[0],b=tab[tab.length-1];if(deg<=a[0])a=b=tab[0];else if(deg>=b[0])a=b;else for(let j=1;j<tab.length;j++){if(deg<=tab[j][0]){a=tab[j-1];b=tab[j];break;}}
  const t=a===b?0:(deg-a[0])/(b[0]-a[0]);if(out)return out.copy(a[i]).lerp(b[i],t);return lerp(a[i],b[i],t);}

/* ───────── 5) 날씨 상태 ───────── */
const WX={rain:false,heavy:false,k:0,snowK:0,flash:0,nextFlash:6};
addEventListener("gwanak:weather",e=>{const d=e.detail||{};WX.rain=!!d.rain;WX.heavy=!!d.heavy;});
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}
const calm=()=>!!(window.__uiPrefs&&__uiPrefs.calm);

/* ───────── 6) 후처리 (높음) ───────── */
const PP={rt:null,b1:null,b2:null,b3:null,b4:null,w:0,h:0,ok:null};
const FSQ=(()=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute("uv",new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));return g;})();
const QV="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}";
const mkPass=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:QV,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false});
const M_BRIGHT=mkPass(`uniform sampler2D tSrc;uniform vec2 uTx;uniform float uThr,uExp;varying vec2 vUv;
  void main(){vec3 c=(texture2D(tSrc,vUv+uTx*vec2(-1,-1)).rgb+texture2D(tSrc,vUv+uTx*vec2(1,-1)).rgb+texture2D(tSrc,vUv+uTx*vec2(-1,1)).rgb+texture2D(tSrc,vUv+uTx*vec2(1,1)).rgb)*0.25*uExp;
  float l=dot(c,vec3(0.2126,0.7152,0.0722));gl_FragColor=vec4(min(c*(max(l-uThr,0.0)/max(l,0.0001)),vec3(16.0)),1.0);}`,{tSrc:{value:null},uTx:{value:new T.Vector2()},uThr:{value:1},uExp:{value:1}});
const M_BLUR=mkPass(`uniform sampler2D tSrc;uniform vec2 uDir;varying vec2 vUv;
  void main(){vec3 c=texture2D(tSrc,vUv).rgb*0.227027;c+=(texture2D(tSrc,vUv+uDir*1.384615).rgb+texture2D(tSrc,vUv-uDir*1.384615).rgb)*0.316216;
  c+=(texture2D(tSrc,vUv+uDir*3.230769).rgb+texture2D(tSrc,vUv-uDir*3.230769).rgb)*0.070270;gl_FragColor=vec4(c,1.0);}`,{tSrc:{value:null},uDir:{value:new T.Vector2()}});
const M_COPY=mkPass(`uniform sampler2D tSrc;uniform vec2 uTx;varying vec2 vUv;void main(){gl_FragColor=vec4((texture2D(tSrc,vUv+uTx).rgb+texture2D(tSrc,vUv-uTx).rgb+texture2D(tSrc,vUv+vec2(uTx.x,-uTx.y)).rgb+texture2D(tSrc,vUv-vec2(uTx.x,-uTx.y)).rgb)*0.25,1.0);}`,{tSrc:{value:null},uTx:{value:new T.Vector2()}});
const M_COMP=mkPass(`uniform sampler2D tScene,tB1,tB2;uniform float uExp,uBloom,uVig,uSat,uCon,uFlash;uniform vec3 uShTint,uHiTint;
  varying vec2 vUv;
  vec3 RRT(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}
  vec3 aces(vec3 c){const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
    const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));c*=uExp/0.6;c=I*c;c=RRT(c);c=O*c;return clamp(c,0.0,1.0);}
  vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}
  void main(){vec3 c=texture2D(tScene,vUv).rgb;vec3 b=texture2D(tB1,vUv).rgb*0.55+texture2D(tB2,vUv).rgb*0.45;c+=b*uBloom;c*=1.0+uFlash;
    c=aces(c);float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,uSat);c*=mix(uShTint,uHiTint,smoothstep(0.04,0.55,l));
    c=srgb(clamp(c,0.0,1.0));c=clamp((c-0.5)*uCon+0.5,0.0,1.0);vec2 q=vUv-0.5;c*=1.0-uVig*dot(q,q)*2.0;
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;gl_FragColor=vec4(c,1.0);}`,
  {tScene:{value:null},tB1:{value:null},tB2:{value:null},uExp:{value:1},uBloom:{value:0.2},uVig:{value:0.28},uSat:{value:1},uCon:{value:1},uFlash:{value:0},uShTint:{value:new T.Color(1,1,1)},uHiTint:{value:new T.Color(1,1,1)}});
const QS_=new T.Scene(),QM=new T.Mesh(FSQ,M_COPY),QC=new T.OrthographicCamera(-1,1,1,-1,0,1);QM.frustumCulled=false;QS_.add(QM);
function postSupported(){if(PP.ok!==null)return PP.ok;const c=R.capabilities;PP.ok=!!(c.isWebGL2&&(R.extensions.has("EXT_color_buffer_float")||R.extensions.has("EXT_color_buffer_half_float")));return PP.ok;}
function ensureRT(){const v=R.getDrawingBufferSize(new T.Vector2());const w=Math.max(2,v.x|0),h=Math.max(2,v.y|0);if(PP.rt&&PP.w===w&&PP.h===h)return;
  for(const k of ["rt","b1","b2","b3","b4"])if(PP[k])PP[k].dispose();
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
  PP.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4});
  const w4=Math.max(2,w>>2),h4=Math.max(2,h>>2),w8=Math.max(2,w>>3),h8=Math.max(2,h>>3);
  PP.b1=new T.WebGLRenderTarget(w4,h4,o);PP.b2=new T.WebGLRenderTarget(w4,h4,o);PP.b3=new T.WebGLRenderTarget(w8,h8,o);PP.b4=new T.WebGLRenderTarget(w8,h8,o);PP.w=w;PP.h=h;}
function pass(mat,target){QM.material=mat;R.setRenderTarget(target);PREV(QS_,QC);}
function blur(a,b){const w=a.width,h=a.height;M_BLUR.uniforms.tSrc.value=a.texture;M_BLUR.uniforms.uDir.value.set(1/w,0);pass(M_BLUR,b);M_BLUR.uniforms.tSrc.value=b.texture;M_BLUR.uniforms.uDir.value.set(0,1/h);pass(M_BLUR,a);}
function renderPost(scene,cam){ensureRT();const ac=R.autoClear;
  R.setRenderTarget(PP.rt);PREV(scene,cam);
  const U=M_BRIGHT.uniforms;U.tSrc.value=PP.rt.texture;U.uTx.value.set(1/PP.w,1/PP.h);U.uExp.value=M_COMP.uniforms.uExp.value;U.uThr.value=0.95;pass(M_BRIGHT,PP.b1);
  blur(PP.b1,PP.b2);
  M_COPY.uniforms.tSrc.value=PP.b1.texture;M_COPY.uniforms.uTx.value.set(1/PP.b1.width,1/PP.b1.height);pass(M_COPY,PP.b3);blur(PP.b3,PP.b4);
  const C=M_COMP.uniforms;C.tScene.value=PP.rt.texture;C.tB1.value=PP.b1.texture;C.tB2.value=PP.b3.texture;pass(M_COMP,null);R.autoClear=ac;}

/* ───────── 7) 나무 바람·모양 다양화 (onBeforeCompile 로 덧씌움, assets/details/index 의 나무 코드는 그대로) ───────── */
const WIND={gwTime:{value:0},gwWind:{value:new T.Vector4(0.8,0.6,0.35,0)}};API.wind=WIND;
const TREE_INJ=`#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 gwIP = instanceMatrix[3].xyz; float gwH1 = fract( sin( dot( gwIP.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); float gwH2 = fract( gwH1 * 17.13 + 0.31 );
  float gwY = max( transformed.y, 0.0 );
  float gwCrown = smoothstep( 1.5, 4.5, gwY );
  transformed.xz *= 1.0 + ( gwH2 - 0.5 ) * 0.45 * gwCrown;
  transformed.y *= 0.9 + gwH1 * 0.22;
  vec2 gwLean = vec2( gwH2 - 0.5, gwH1 - 0.5 ) * 0.07;
  mat3 gwM = mat3( instanceMatrix ); float gwS2 = max( dot( gwM[0], gwM[0] ), 0.0001 );
  vec3 gwWW = vec3( gwWind.x, 0.0, gwWind.y );
  vec3 gwWL = vec3( dot( gwM[0], gwWW ), dot( gwM[1], gwWW ), dot( gwM[2], gwWW ) ) / gwS2;
  float gwPh = gwTime * 1.3 + gwIP.x * 0.045 + gwIP.z * 0.037;
  float gwSw = ( 0.55 + 0.45 * sin( gwPh * 0.37 ) ) * ( sin( gwPh ) * 0.7 + sin( gwPh * 2.7 + gwH1 * 6.0 ) * 0.3 ) + gwWind.w;
  float gwK = gwY * gwY * 0.0045 * gwWind.z;
  transformed.xz += gwLean * gwY + gwWL.xz * gwSw * gwK + vec2( sin( gwPh * 3.1 + gwY ), cos( gwPh * 2.9 + gwY ) ) * gwK * 0.18 * gwCrown; }
#endif`;
function patchTreeMat(m){if(!m||m.userData.gwTree)return;m.userData.gwTree=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);sh.uniforms.gwTime=WIND.gwTime;sh.uniforms.gwWind=WIND.gwWind;
    sh.vertexShader="uniform float gwTime;\nuniform vec4 gwWind;\n"+sh.vertexShader.replace("#include <begin_vertex>",TREE_INJ);};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk?pk.call(this):"")+"|gwTree";};m.needsUpdate=true;}
let DEPTH_TREE=null;
function treeDepth(){if(DEPTH_TREE)return DEPTH_TREE;DEPTH_TREE=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});patchTreeMat(DEPTH_TREE);return DEPTH_TREE;}
const TREES={meshes:[],geo:""};
function findTrees(){const c=[];G.scene.traverse(o=>{if(o.isInstancedMesh&&o.instanceColor&&o.count>300&&o.castShadow&&!o.userData.gwGrass)c.push(o);});c.sort((a,b)=>b.count-a.count);return c.slice(0,2);}
function treeTick(){const t=findTrees();const key=t.map(m=>m.geometry.uuid+m.material.uuid).join();if(key===TREES.geo)return;TREES.geo=key;TREES.meshes=t;
  for(const m of t){patchTreeMat(m.material);m.customDepthMaterial=treeDepth();m.receiveShadow=P.treeRecv;}}

/* ───────── 8) 근거리 풀 (높음): 잔디·공원 면 위, 카메라 주변 칸마다 결정적으로 배치 ───────── */
const GR={mesh:null,mask:null,cell:"",n:0,cap:0,last:0,season:""};
function grassMask(){const D=G.D,bd=D.bounds||[-1150,-1110,975,1830];const RM=1024,k=RM/(bd[2]-bd[0]),H=Math.round((bd[3]-bd[1])*k);
  const c=document.createElement("canvas");c.width=RM;c.height=H;const g=c.getContext("2d");const X=x=>(x-bd[0])*k,Z=z=>(z-bd[1])*k;
  const poly=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();};
  g.fillStyle="#fff";for(const a of D.a)if(/^(grass|park|garden|meadow|village_green)$/.test(a.t))poly(a.p);
  g.fillStyle="#808080";for(const a of D.a)if(/^(wood|forest|scrub|shrubbery)$/.test(a.t))poly(a.p);
  g.fillStyle="#000";for(const a of D.a)if(/^(parking|parking_space|pitch|water|swimming_pool|construction|sand|track)$/.test(a.t))poly(a.p);
  for(const b of D.b)poly(b.p);
  const RW={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5,pedestrian:5,footway:2.6,path:2.2,track:3,cycleway:2.4,steps:3,construction:4};
  g.strokeStyle="#000";g.lineCap="round";for(const r of D.r){if(r.tu)continue;g.lineWidth=((RW[r.t]||3)+1.2)*k;g.beginPath();r.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();}
  const data=g.getImageData(0,0,RM,H).data;return (x,z)=>{const i=Math.floor(Z(z)),j=Math.floor(X(x));if(i<0||j<0||i>=H||j>=RM)return 0;return data[(i*RM+j)*4]/255;};}
function grassGeo(){const pos=[],col=[],nrm=[];const base=new T.Color("#3d5a22"),tip=new T.Color("#9fbf5a");let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<9;i++){const a=r()*Math.PI*2,rad=r()*0.32,h=0.28+r()*0.42,w=0.045+r()*0.03,lean=(r()-0.5)*0.25;const cx=Math.cos(a)*rad,cz=Math.sin(a)*rad,ra=r()*Math.PI;const dx=Math.cos(ra)*w,dz=Math.sin(ra)*w;
    pos.push(cx-dx,0,cz-dz, cx+dx,0,cz+dz, cx+Math.cos(a)*lean,h,cz+Math.sin(a)*lean);for(let j=0;j<3;j++){nrm.push(0,1,0);}const b=base,t=tip;col.push(b.r,b.g,b.b,b.r,b.g,b.b,t.r,t.g,t.b);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nrm,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));return g;}
const GRASS_INJ=`#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 gwIP = instanceMatrix[3].xyz; float gwPh = gwTime * 2.1 + gwIP.x * 0.21 + gwIP.z * 0.17;
  float gwK = transformed.y * transformed.y * ( 0.9 + 0.6 * gwWind.z );
  transformed.x += ( sin( gwPh ) * 0.6 + sin( gwPh * 2.3 ) * 0.3 + gwWind.x * 0.8 ) * gwK * 0.5;
  transformed.z += ( cos( gwPh * 1.1 ) * 0.5 + gwWind.y * 0.8 ) * gwK * 0.5; }
#endif`;
function grassInit(){if(GR.mesh||!G.D)return;try{GR.mask=grassMask();}catch(e){console.warn("[render] grass mask",e);GR.mask=()=>0;}
  GR.cap=MOBILE?2500:7000;const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.gwTime=WIND.gwTime;sh.uniforms.gwWind=WIND.gwWind;sh.vertexShader="uniform float gwTime;\nuniform vec4 gwWind;\n"+sh.vertexShader.replace("#include <begin_vertex>",GRASS_INJ);};
  m.customProgramCacheKey=()=>"gwGrass";
  GR.mesh=new T.InstancedMesh(grassGeo(),m,GR.cap);GR.mesh.count=0;GR.mesh.receiveShadow=true;GR.mesh.castShadow=false;GR.mesh.frustumCulled=false;GR.mesh.userData.gwGrass=1;
  GR.mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(GR.cap*3),3);G.scene.add(GR.mesh);}
const SEA_GRASS={spring:["#e6f2cf",0.12],summer:["#d6ecc0",0.1],autumn:["#efe0b0",0.16],winter:["#d8cfae",0.12]};
function grassTick(force){if(!P.grass){if(GR.mesh)GR.mesh.visible=false;return;}grassInit();if(!GR.mesh)return;GR.mesh.visible=true;
  const p=G.P,cs=6,cx=Math.floor(p.x/cs),cz=Math.floor(p.z/cs),sea=season();const key=cx+","+cz+","+sea;if(key===GR.cell&&!force)return;GR.cell=key;
  const RAD=MOBILE?26:42,rc=Math.ceil(RAD/cs),PER=MOBILE?10:16;const o3=new T.Object3D(),col=new T.Color(),tint=new T.Color(SEA_GRASS[sea]?SEA_GRASS[sea][0]:"#ffffff");let n=0;
  for(let gx=cx-rc;gx<=cx+rc&&n<GR.cap;gx++)for(let gz=cz-rc;gz<=cz+rc&&n<GR.cap;gz++){let s=((gx*73856093)^(gz*19349663))>>>0;const r=()=>{s=(s*1103515245+12345)>>>0;return (s>>>8)/16777216;};
    for(let i=0;i<PER&&n<GR.cap;i++){const x=(gx+r())*cs,z=(gz+r())*cs,a=r(),hs=r(),cr=r();const d=Math.hypot(x-p.x,z-p.z);if(d>RAD)continue;const m=GR.mask(x,z);if(m<0.3||a>m)continue;
      const fade=sstep(RAD,RAD*0.6,d);const sc=(0.7+hs*0.6)*fade;if(sc<0.08)continue;
      o3.position.set(x,G.hAt(x,z)-0.03,z);o3.rotation.set(0,a*6.28,0);o3.scale.set(sc,sc*(m<0.9?1.4:1),sc);o3.updateMatrix();GR.mesh.setMatrixAt(n,o3.matrix);
      col.setHSL(0.24+cr*0.05,0.55,0.75+cr*0.25).multiply(tint);GR.mesh.setColorAt(n,col);n++;}}
  GR.mesh.count=n;GR.n=n;GR.mesh.instanceMatrix.needsUpdate=true;if(GR.mesh.instanceColor)GR.mesh.instanceColor.needsUpdate=true;}

/* ───────── 9) 눈(겨울 비) · 가로등 빛 웅덩이 ───────── */
let SNOW=null;
function dotTex(){const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.5,"rgba(255,255,255,0.7)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,32,32);const t=new T.CanvasTexture(c);return t;}
function snowInit(n){if(SNOW&&SNOW.n===n)return;if(SNOW){G.scene.remove(SNOW.pts);SNOW.pts.geometry.dispose();}
  const pos=new Float32Array(n*3),ph=new Float32Array(n);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*80;pos[i*3+1]=Math.random()*34-4;pos[i*3+2]=(Math.random()-.5)*80;ph[i]=Math.random()*6.28;}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  const m=new T.PointsMaterial({color:0xffffff,size:0.22,map:dotTex(),transparent:true,depthWrite:false,opacity:0});const pts=new T.Points(g,m);pts.frustumCulled=false;pts.visible=false;G.scene.add(pts);SNOW={pts,ph,n};}
function snowStep(dt,k,camPos){if(!SNOW)return;const vis=k>0.03;SNOW.pts.visible=vis;if(!vis)return;SNOW.pts.material.opacity=Math.min(1,k*1.2);
  const a=SNOW.pts.geometry.attributes.position,arr=a.array,ph=SNOW.ph,t=WIND.gwTime.value,wx=WIND.gwWind.value.x,wz=WIND.gwWind.value.y;
  for(let i=0,j=0;i<arr.length;i+=3,j++){arr[i+1]-=dt*(1.1+0.5*Math.sin(ph[j]));arr[i]+=dt*(Math.sin(t*0.9+ph[j])*0.6+wx*0.8);arr[i+2]+=dt*(Math.cos(t*0.7+ph[j])*0.5+wz*0.8);
    if(arr[i+1]<-4){arr[i+1]=28+Math.random()*3;arr[i]=(Math.random()-.5)*80;arr[i+2]=(Math.random()-.5)*80;}
    if(arr[i]>40)arr[i]-=80;else if(arr[i]<-40)arr[i]+=80;if(arr[i+2]>40)arr[i+2]-=80;else if(arr[i+2]<-40)arr[i+2]+=80;}
  a.needsUpdate=true;SNOW.pts.position.set(camPos.x,G.hAt(camPos.x,camPos.z),camPos.z);}
const POOL={mesh:null,tried:0};
function poolInit(){if(POOL.mesh||POOL.tried>40)return;POOL.tried++;const A=window.ASSETS;if(!A||!A.lampGlow)return;let glow=null;G.scene.traverse(o=>{if(o.isInstancedMesh&&o.material===A.lampGlow)glow=o;});if(!glow)return;
  const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.35,"rgba(255,255,255,0.55)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,64,64);
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffc27a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const n=glow.count,im=new T.InstancedMesh(geo,mat,n),M=new T.Matrix4(),v=new T.Vector3(),o3=new T.Object3D();
  for(let i=0;i<n;i++){glow.getMatrixAt(i,M);v.setFromMatrixPosition(M);const y=G.hAt(v.x,v.z);const sx=G.hAt(v.x+1,v.z)-G.hAt(v.x-1,v.z),sz=G.hAt(v.x,v.z+1)-G.hAt(v.x,v.z-1);
    o3.position.set(v.x,y+0.12,v.z);o3.rotation.set(Math.atan2(sz,2),0,-Math.atan2(sx,2));o3.scale.set(13,1,13);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);}
  im.renderOrder=2;im.frustumCulled=false;im.visible=false;G.scene.add(im);POOL.mesh=im;}

/* 입자(tour.js 계절 꽃잎·눈, 이 모듈의 눈): 카메라 바로 앞 점은 줄이고 화면 크기 상한 → 하늘에 큰 동그라미가 뜨지 않게 */
const PT_INJ="#include <logdepthbuf_vertex>\n\tgl_PointSize *= smoothstep( 3.0, 14.0, - mvPosition.z ); gl_PointSize = min( gl_PointSize, 7.0 );";
function patchPoints(m){if(!m||m.userData.gwPts)return;m.userData.gwPts=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);sh.vertexShader=sh.vertexShader.replace("#include <logdepthbuf_vertex>",PT_INJ);};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk?pk.call(this):"")+"|gwPts";};m.needsUpdate=true;}
function pointsTick(){for(const o of G.scene.children)if(o.isPoints&&!o.frustumCulled&&o.material&&o.material.isPointsMaterial&&o.material.sizeAttenuation&&o.material.blending===T.NormalBlending)patchPoints(o.material);}

/* 하늘 환경맵: 하늘 돔만 있는 작은 장면을 PMREM 으로 구워 scene.environment 에 둔다(해 고도 2°·날씨가 바뀔 때만, 최소 4초 간격).
   MeshStandard/Physical 재질(건물 유리·물·차 등)이 하늘을 반사한다. 지금 본체 재질은 Lambert 라 영향 없음. 공개 API: window.Render.envMap */
const ENV={pm:null,rt:null,scene:null,key:"",t:0,n:0};
function envTick(now,deg,k){if(!R||!SKY)return;const key=Math.round(deg/2)+"|"+Math.round(k*5)+"|"+(tier||"");if(key===ENV.key||now-ENV.t<4000)return;ENV.key=key;ENV.t=now;
  try{if(!ENV.pm){ENV.pm=new T.PMREMGenerator(R);ENV.scene=new T.Scene();const m=new T.Mesh(new T.SphereGeometry(100,32,16),SKY);ENV.scene.add(m);}
    const old=ENV.rt;const ac=R.toneMapping;ENV.rt=ENV.pm.fromScene(ENV.scene,0,1,1000);
    G.scene.environment=ENV.rt.texture;RENDER.envMap=ENV.rt.texture;if(old)old.dispose();ENV.n++;
    try{dispatchEvent(new CustomEvent("gwanak:env",{detail:{envMap:ENV.rt.texture}}));}catch(e){}}catch(e){if(ST.errors++<3)console.warn("[render] env",e);ENV.t=now+60000;}}
const RENDER=window.Render={envMap:null,get tier(){return API.tier},sky:()=>API.sky&&API.sky()};

/* ───────── 10) 품질 적용 ───────── */
function eachMat(fn){G.scene.traverse(o=>{const m=o.material;if(!m)return;if(Array.isArray(m))m.forEach(fn);else fn(m);});}
function setTier(t,why){if(!TIERS[t]||t===tier)return;const old=tier?TIERS[tier]:null;tier=t;P=TIERS[t];API.tier=t;ST.why=why||"";
  R.setPixelRatio(P.pr);const sun=SUN;
  const type=P.soft?T.PCFSoftShadowMap:T.PCFShadowMap;if(R.shadowMap.type!==type){R.shadowMap.type=type;eachMat(m=>{m.needsUpdate=true;});}
  if(sun.shadow.mapSize.x!==P.shadow){sun.shadow.mapSize.set(P.shadow,P.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  R.shadowMap.autoUpdate=P.shadowEvery===1;R.shadowMap.needsUpdate=true;
  SU.uOct.value=P.oct;snowInit(P.snow);for(const m of TREES.meshes)m.receiveShadow=P.treeRecv;
  if(!P.post&&PP.rt){for(const k of ["rt","b1","b2","b3","b4"])if(PP[k]){PP[k].dispose();PP[k]=null;}PP.w=0;}
  grassTick(true);
  try{dispatchEvent(new CustomEvent("gwanak:gfx",{detail:{tier:t,mode:API.mode}}));}catch(e){}}
API.set=function(mode){if(mode!=="auto"&&!TIERS[mode])return;API.mode=mode;try{localStorage.setItem(LS,JSON.stringify({mode}));}catch(e){}
  if(!R)return;if(mode==="auto"){AUTO.t0=performance.now();AUTO.lock=false;AUTO.samples=[];setTier(MOBILE?"low":"mid","auto");}else setTier(mode,"user");};
// 자동: 처음 4초씩 재서 느리면 내리고 넉넉하면 올린다. 30초 뒤에는 아주 느릴 때만 내린다
const AUTO={t0:0,win:0,n:0,lock:false,samples:[],slowT:0,lastUp:null};
function autoStep(rdt,now){if(API.mode!=="auto"||document.hidden)return;AUTO.win+=rdt;AUTO.n++;if(AUTO.win<4)return;const fps=AUTO.n/AUTO.win;AUTO.win=0;AUTO.n=0;ST.fps=Math.round(fps*10)/10;
  const age=(now-AUTO.t0)/1000,i=ORDER.indexOf(tier),maxI=MOBILE?1:2;AUTO.samples.push([Math.round(age),tier,ST.fps]);if(AUTO.samples.length>12)AUTO.samples.shift();
  if(age<32&&!AUTO.lock){if(fps<26&&i>0){if(AUTO.lastUp===tier)AUTO.lock=true;setTier(ORDER[i-1],"auto-down "+fps.toFixed(0));}
    else if(fps>52&&i<maxI){AUTO.lastUp=ORDER[i+1];setTier(ORDER[i+1],"auto-up "+fps.toFixed(0));}}
  else if(fps<17&&i>0){AUTO.slowT+=4;if(AUTO.slowT>=12){AUTO.slowT=0;setTier(ORDER[i-1],"auto-slow "+fps.toFixed(0));}}else AUTO.slowT=0;}

/* ───────── 11) 매 프레임: index 의 lighting() 다음, 렌더 직전 ───────── */
const V1=new T.Vector3(),V2=new T.Vector3(),V3=new T.Vector3(),UP=new T.Vector3(0,1,0);
const C_RAIN=new T.Color("#7f8a93"),C_RAIN_N=new T.Color("#1e2329"),cA=new T.Color(),cB=new T.Color();
let lastT=performance.now(),frameN=0,cloudOff=[0,0],dayCover=-1,dayKey=-1;
function update(cam){const now=performance.now(),rdt=Math.min(0.1,(now-lastT)/1000);lastT=now;frameN++;
  const d=G.dayIdx(),h=G.hourOf();const S=sunAt(d,h),deg=S.el*180/Math.PI,Mo=moonAt(d,h),mdeg=Mo.el*180/Math.PI;
  // 날씨
  const tgt=WX.rain?(WX.heavy?1:0.65):0;WX.k+=(tgt-WX.k)*Math.min(1,rdt*0.9);const k=WX.k;const winter=season()==="winter";WX.snowK+=((winter?k:0)-WX.snowK)*Math.min(1,rdt*0.9);
  // 바람
  const gust=Math.sin(now/1000*0.23)*0.5+Math.sin(now/1000*0.61+1)*0.3;WIND.gwTime.value=now/1000;const ws=0.35+0.25*gust+k*0.9;WIND.gwWind.value.set(0.8,0.6,Math.max(0.1,ws),k*0.15);
  // 색 표
  const zen=sample(KC,deg,1,tc[0]),hzA=sample(KC,deg,2,tc[1]),hzS=sample(KC,deg,3,tc[2]),sunC=sample(KC,deg,4,tc[3]),hSky=sample(KC,deg,6,tc[4]),hGnd=sample(KC,deg,7,tc[5]);
  let sunI=sample(KC,deg,5),hemiI=sample(KC,deg,8),expo=sample(KC,deg,9),scat=sample(KC,deg,10);
  const day=clamp((deg+4)/14,0,1),night=1-clamp((deg+10)/8,0,1);
  // 밤 서울 하늘: 지평선이 도시 불빛으로 살짝 주황
  if(night>0){cA.set("#2a2530");hzA.lerp(cA,night*0.35);hzS.lerp(cA,night*0.35);}
  // 비: 회색으로
  if(k>0.01){const g=cA.copy(C_RAIN_N).lerp(C_RAIN,day);zen.lerp(g,k*0.85);hzA.lerp(g,k*0.85);hzS.lerp(g,k*0.9);sunI*=1-0.85*k;hemiI*=1-0.12*k;scat*=1-k;hSky.lerp(g,k*0.5);}
  // 하늘 셰이더
  const U=SKYU;U.top.value.copy(zen);U.hor.value.copy(hzA);U.sunDir.value.set(S.x,S.y,S.z);
  U.sunCol.value.copy(sunC).multiplyScalar(sstep(-2,1,deg)*(1-k*0.95)*1.2);SU.uSunHaze.value.copy(hzS);SU.uScat.value=scat;SU.uTime.value=now/1000;
  SU.uNight.value=night*(1-k)*(1-0.6*Math.max(0,Mo.y));SU.uMoonDir.value.set(Mo.x,Mo.y,Mo.z);SU.uMoonCol.value.set("#dfe6ff").multiplyScalar(0.9*(1-k)*(0.25+0.75*night));
  if(d!==dayKey){dayKey=d;const r=Math.sin(d*12.9898)*43758.5453;dayCover=0.18+0.4*(r-Math.floor(r));}
  cloudOff[0]+=rdt*0.004*(1+k*2);cloudOff[1]+=rdt*0.0025*(1+k*2);
  const cov=lerp(dayCover,0.97,k);SU.uCloud.value.set(cov,cloudOff[0],cloudOff[1],0.45+0.5*k);
  cB.copy(sunC).multiplyScalar(0.55*day+0.04).add(cA.copy(hSky).multiplyScalar(0.55));if(night>0)cB.lerp(cA.set("#2b3346"),night);SU.uCloudLit.value.copy(cB).lerp(cA.copy(C_RAIN).multiplyScalar(0.4+0.6*day),k*0.7);
  SU.uCloudDark.value.copy(SU.uCloudLit.value).multiplyScalar(0.55).lerp(zen,0.2);
  // 안개·대기 원근
  const fog=G.scene.fog;fog.color.copy(hzA);G.scene.background&&G.scene.background.copy&&G.scene.background.copy(hzA);
  fog.near=lerp(2600,90,k);fog.far=lerp(4200,650,k);
  FA.x=1;FA.y=0.00036+k*0.0011;FA.z=1/lerp(170,260,k);FA.w=0;FB.x=S.x;FB.y=S.y;FB.z=S.z;FB.w=scat;
  FH.x=hzA.r;FH.y=hzA.g;FH.z=hzA.b;FS.x=hzS.r;FS.y=hzS.g;FS.z=hzS.b;
  // 해·달빛
  const sun=SUN,hemi=HEMI;const camP=cam.position;
  let L=V1.set(S.x,Math.max(S.y,0.05),S.z).normalize();
  const moonUp=mdeg>-1,moonK=moonUp?sstep(-1,8,mdeg):0;
  if(deg<-3.5&&moonUp){L=V1.set(Mo.x,Math.max(Mo.y,0.08),Mo.z).normalize();sun.color.set("#a9bdf5");sun.intensity=0.32*moonK*sstep(-3.5,-9,deg)*(1-k*0.8);}
  else{sun.color.copy(sunC);sun.intensity=sunI;}
  hemi.color.copy(hSky);hemi.groundColor.copy(hGnd);hemi.intensity=hemiI*(1+0.15*night*moonK);
  // 그림자: 카메라가 보는 쪽 앞으로, 확대 정도에 맞춰 범위
  const p=G.P,cd=G.camDist||60;V2.set(p.x-camP.x,0,p.z-camP.z);if(V2.lengthSq()<1e-4)V2.set(0,0,1);V2.normalize();
  const Rr=clamp(Math.max(P.shadowR,cd*1.9),40,P.shadowR*1.8);const ctr=V3.set(p.x+V2.x*Rr*0.35,G.hAt(p.x,p.z),p.z+V2.z*Rr*0.35);
  // 빛 좌표계로 텍셀 단위에 붙이기
  const fw=L,rt=V2.crossVectors(UP,fw);if(rt.lengthSq()<1e-6)rt.set(1,0,0);rt.normalize();const up=new T.Vector3().crossVectors(fw,rt);const tx=2*Rr/P.shadow;
  const a=Math.round(ctr.dot(rt)/tx)*tx,b=Math.round(ctr.dot(up)/tx)*tx,c=ctr.dot(fw);ctr.copy(rt).multiplyScalar(a).addScaledVector(up,b).addScaledVector(fw,c);
  sun.target.position.copy(ctr);sun.position.copy(ctr).addScaledVector(fw,400);sun.target.updateMatrixWorld();
  const sc=sun.shadow.camera;if(sc.right!==Rr||sc.far!==900){sc.left=-Rr;sc.right=Rr;sc.top=Rr;sc.bottom=-Rr;sc.near=10;sc.far=900;sc.updateProjectionMatrix();}
  sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.025*Rr/100+0.01;
  if(P.shadowEvery>1&&frameN%P.shadowEvery===0)R.shadowMap.needsUpdate=true;
  // 번개 (폭우, 흔들림 줄이기면 끔)
  WX.flash=Math.max(0,WX.flash-rdt*5);if(WX.heavy&&k>0.8&&!winter&&!calm()){WX.nextFlash-=rdt;if(WX.nextFlash<=0){WX.flash=1;WX.nextFlash=7+Math.random()*14;}}
  const fl=WX.flash>0?(WX.flash>0.6||WX.flash<0.3?WX.flash:0.2):0;if(fl>0){hemi.intensity+=fl*1.6;U.top.value.lerp(cA.set("#c8d4ff"),fl*0.5);U.hor.value.lerp(cA,fl*0.4);}
  // 눈: 겨울에 비가 오면 빗줄기 대신 눈송이
  if(WX.snowK>0.03&&G.RAIN){G.RAIN.visible=false;}snowStep(rdt,WX.snowK,camP);
  // 가로등 빛 웅덩이
  poolInit();if(POOL.mesh){const lit=clamp(1-day*1.4,0,1);POOL.mesh.visible=lit>0.02;POOL.mesh.material.opacity=0.42*lit;}
  // 노출·색보정
  const ex=expo*(1+0.25*k*day);R.toneMappingExposure=ex;
  const C=M_COMP.uniforms;C.uExp.value=ex;sample(GC,deg,1,C.uShTint.value);sample(GC,deg,2,C.uHiTint.value);C.uSat.value=sample(GC,deg,3)*(1-0.22*k);C.uCon.value=sample(GC,deg,4);
  C.uBloom.value=sample(GC,deg,5)+0.15*k*night;C.uFlash.value=fl*0.8;C.uVig.value=0.3;
  if(k>0.01){C.uShTint.value.lerp(cA.set("#e4ecf4"),k*0.6);C.uHiTint.value.lerp(cA.set("#eef2f6"),k*0.6);}
  API._sky={deg,mdeg,k,day,night};envTick(now,deg,k);}

/* ───────── 12) 붙이기 ───────── */
function install(g){G=g;R=g.renderer;
  g.scene.traverse(o=>{if(o.isDirectionalLight&&!SUN)SUN=o;if(o.isHemisphereLight&&!HEMI)HEMI=o;});if(!SUN||!HEMI||!g.skyDome){console.warn("[render] 조명을 못 찾음");return;}
  // 하늘 재질 교체 (기존 uniform 객체 유지)
  SKYU=g.skyDome.material.uniforms;Object.assign(SKYU,SU);const old=g.skyDome.material;
  SKY=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:SKYU,vertexShader:SKY_VS,fragmentShader:SKY_FS});g.skyDome.material=SKY;old.dispose();
  // 안개를 지수로 바꾸지 않고 선형 Fog 를 '비·먼 끝' 용으로 남긴다
  if(!g.scene.fog)g.scene.fog=new T.Fog(0xcccccc,2600,4200);
  R.shadowMap.enabled=true;
  PREV=R.render.bind(R);const inner=R.render;
  R.render=function(scene,cam){
    if(scene!==G.scene||cam!==G.camera||R.getRenderTarget()!==null||R.xr&&R.xr.isPresenting)return inner.call(R,scene,cam);
    let t0=0;try{update(cam);}catch(e){if(ST.errors++<3)console.warn("[render] update",e);}
    autoStep(Math.min(0.25,(performance.now()-(R.__gwLast||performance.now()))/1000),performance.now());R.__gwLast=performance.now();
    if(P.post&&postSupported()){try{t0=performance.now();renderPost(scene,cam);ST.postMs=lerp(ST.postMs,performance.now()-t0,0.05);return;}catch(e){if(ST.errors++<3)console.warn("[render] post",e);PP.ok=false;R.setRenderTarget(null);}}
    return inner.call(R,scene,cam);};
  AUTO.t0=performance.now();
  const start=forced?QG:(API.mode==="auto"?(MOBILE?"low":"mid"):API.mode);setTier(start,forced?"url":API.mode==="auto"?"auto":"user");
  setInterval(()=>{try{treeTick();grassTick(false);pointsTick();}catch(e){if(ST.errors++<5)console.warn("[render] tick",e);}},500);treeTick();
  API.stats=()=>({mode:API.mode,tier,pr:R.getPixelRatio(),fps:ST.fps,shadow:P.shadow,post:!!(P.post&&PP.ok),postMs:Math.round(ST.postMs*10)/10,grass:GR.n,trees:TREES.meshes.length,lampPools:POOL.mesh?POOL.mesh.count:0,env:ENV.n,auto:AUTO.samples.slice(-5),why:ST.why,errors:ST.errors,sky:API._sky&&{deg:+API._sky.deg.toFixed(1),moon:+API._sky.mdeg.toFixed(1),rain:+API._sky.k.toFixed(2)}});
  API.sky=()=>({top:SKYU.top.value.clone(),horizon:SKYU.hor.value.clone(),sunHaze:SU.uSunHaze.value.clone(),sunDir:SKYU.sunDir.value.clone(),fog:FA});
  API.TIERS=TIERS;API.ready=true;}
(function wait(n){const g=window.__g;if(g&&g.renderer&&g.scene&&g.camera&&g.skyDome&&g.P&&g.hourOf){try{install(g);}catch(e){console.warn("[render] install",e);API.ready=true;API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),50);})(0);
})();
