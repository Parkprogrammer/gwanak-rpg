// 빈터 채우기(fill.js) 배치 계산만 Node 로 점검: node tests/fillplan.js [출력폴더]
// 채울 터 수, 나무 수, 102동 북쪽 공터에 나무가 들어갔는지, 나무가 건물, 차도, 주차장, 이름 있는 광장 안에 없는지 본다. 출력폴더에 fillplan.json(그림용)
const fs=require('fs'),path=require('path');const F=require('../fill.js');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'..','campus.json'),'utf8'));const OUT=process.argv[2]||'.';
const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=40,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const hAt=(x,z)=>{const u=cl((x-X0)/(X1-X0),0,1)*(GN-1),v=cl((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
  return HV[r*GN+c]*(1-fu)*(1-fv)+HV[r*GN+c+1]*fu*(1-fv)+HV[(r+1)*GN+c]*(1-fu)*fv+HV[(r+1)*GN+c+1]*fu*fv-BASE;};
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const R=F.plan(D,{hAt,BASE});const Rm=F.plan(D,{hAt,BASE,mobile:true});
let inB=0,inLot=0,inEx=0,onCar=0;
const segd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1e-9;let t=((x-a[0])*dx+(z-a[1])*dz)/l;t=Math.max(0,Math.min(1,t));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);};
const car=D.r.filter(r=>!r.tu&&/trunk|primary|secondary|tertiary|residential|service/.test(r.t));
for(const [x,z] of R.trees){if(D.b.some(b=>pip(x,z,b.p)))inB++;if(pip(x,z,F.lot.poly))inLot++;if(F.EXCL.some(e=>Math.hypot(x-e[0],z-e[1])<e[2]))inEx++;
  for(const r of car){let hit=false;for(let i=1;i<r.p.length;i++)if(segd(x,z,r.p[i-1],r.p[i])<4){hit=true;break;}if(hit){onCar++;break;}}}
const lotHit=D.b.some(b=>b.p.some(q=>pip(q[0],q[1],F.lot.poly))||F.lot.poly.some(q=>pip(q[0],q[1],b.p)));
const tgt=R.trees.filter(([x,z])=>x>-195&&x<-95&&z>150&&z<260).length;
const out={stats:R.stats,mobile:Rm.stats,top:R.regions.slice(0,12),target102:tgt,inBuilding:inB,inLot,inNamed:inEx,lotHitsBuilding:lotHit,nearCarRoad:onCar,lotStalls:F.lot.stalls.length,lotPoly:F.lot.poly.length};
console.log(JSON.stringify(out,null,1));fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(path.join(OUT,'fillplan.json'),JSON.stringify({trees:R.trees,lot:F.lot.poly,regions:R.regions}));
const ok=!lotHit&&R.trees.length>500&&tgt>60&&!inB&&!inLot&&!inEx&&!onCar&&Rm.stats.trees<R.stats.trees*0.6;console.log(ok?'PASS':'FAIL');process.exit(ok?0:1);
