// 301, 302 자리 지형 낮추기(eng-towers.js flat301) 높이 점검: 브라우저 없이 Node 로 campus.json 에 적용해 본다
// 사용: node tests/e301heights.js
const fs=require('fs'),path=require('path');const R=path.resolve(__dirname,'..');
const src=fs.readFileSync(R+'/eng-towers.js','utf8');
const py=src.match(/const PY=x=>[^;]+;/)[0];const a=src.indexOf('function flat301(');let b=src.indexOf('\nfunction tryFlat301');
const API={};const flat=new Function('API','clamp',py+'\n'+src.slice(a,b)+'\nreturn {flat301,PY};')(API,(v,l,h)=>Math.max(l,Math.min(h,v)));
const load=()=>JSON.parse(fs.readFileSync(R+'/campus.json','utf8'));
const mkH=D=>{const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v;return (x,z)=>{const u=Math.max(0,Math.min(1,(x-X0)/(X1-X0)))*(GN-1),v=Math.max(0,Math.min(1,(z-Z0)/(Z1-Z0)))*(GN-1);
  const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;return HV[r*GN+c]*(1-fu)*(1-fv)+HV[r*GN+c+1]*fu*(1-fv)+HV[(r+1)*GN+c]*(1-fu)*fv+HV[(r+1)*GN+c+1]*fu*fv-40;};};
const D0=load(),D1=load();const h0=mkH(D0);flat.flat301(D1);const h1=mkH(D1);
const poly={tower:[[107.3,1360.8],[147.45,1360.8],[146.4,1408.8],[106.4,1408.3]],b302:[[106.6,1434.2],[146.8,1434.5],[146.3,1495.9],[106.1,1495.7]],head302:[[109.4,1507.8],[149.4,1508.2],[149.1,1536.6],[109.0,1536.1]]};
const rng=(h,p)=>{let lo=1e9,hi=-1e9;for(const q of p){const v=h(q[0],q[1]);lo=Math.min(lo,v);hi=Math.max(hi,v);}const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;const v=h(cx,cz);return [Math.min(lo,v),Math.max(hi,v)].map(x=>+x.toFixed(1));};
console.log('flat',JSON.stringify(API.flat));
for(const k in poly)console.log(k,'before',rng(h0,poly[k]),'after',rng(h1,poly[k]));
const P=x=>flat.PY(x);console.log('plaza PY(126)',P(126).toFixed(1),'ground z1271',h1(126,1271).toFixed(1));
let prev=null,maxS=0;for(let z=1274;z<=1356;z+=4){const x=101.6+(103.8-101.6)*(z-1273.5)/82.9,v=h1(x,z);if(prev!=null)maxS=Math.max(maxS,(v-prev)/4);prev=v;}
console.log('west path climb',(h1(103.8,1356.4)-h1(101.6,1273.5)).toFixed(1),'m (before',(h0(103.8,1356.4)-h0(101.6,1273.5)).toFixed(1)+'), max slope',maxS.toFixed(2));
console.log('301-302 gap path z1409..1434 at x103',h1(103,1409.6).toFixed(1),h1(102.9,1429.8).toFixed(1),'(before',h0(103,1409.6).toFixed(1),h0(102.9,1429.8).toFixed(1)+')');
const ok=API.flat&&API.flat.lowered>5&&rng(h1,poly.tower)[1]<rng(h0,poly.tower)[1]-8;console.log(ok?'OK':'FAIL');process.exit(ok?0:1);
