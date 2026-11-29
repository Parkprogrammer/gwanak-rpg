// 차 빼기 퍼즐(parking.js) 문제 만들기. 무작위 배치에서 닿을 수 있는 모든 상태를 훑고, 출구에서 가장 먼 상태를 문제로 뽑는다.
// 사용: node tools/gen_parking.js [씨앗]  → 쉬움, 보통, 어려움 8개씩을 JSON으로 출력(최소 이동 수 포함)
// 격자 6x6, 내 차 A는 셋째 줄 가로 2칸, 오른쪽 끝(5열)에 닿으면 탈출. 한 번에 한 대를 몇 칸이든 미는 것이 1수.
let seed=+process.argv[2]||20261129;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const N=6;
function randomCars(n){const g=Array(36).fill(0);const cars=[{h:1,len:2,fix:2,pos:Math.floor(rnd()*2)}];g[2*6+cars[0].pos]=g[2*6+cars[0].pos+1]=1;
  let tries=0;while(cars.length<n&&tries++<400){const h=rnd()<.5?1:0,len=rnd()<.28?3:2,fix=Math.floor(rnd()*6),pos=Math.floor(rnd()*(7-len));if(h&&fix===2)continue;
    const cells=[];for(let i=0;i<len;i++)cells.push(h?fix*6+pos+i:(pos+i)*6+fix);if(cells.some(c=>g[c]))continue;cells.forEach(c=>g[c]=1);cars.push({h,len,fix,pos});}
  return cars;}
const key=p=>p.join("");
function grid(cars,p){const g=new Int8Array(36).fill(-1);for(let i=0;i<cars.length;i++){const c=cars[i];for(let k=0;k<c.len;k++)g[c.h?c.fix*6+p[i]+k:(p[i]+k)*6+c.fix]=i;}return g;}
function nexts(cars,p){const g=grid(cars,p),out=[];for(let i=0;i<cars.length;i++){const c=cars[i];const at=q=>c.h?g[c.fix*6+q]:g[q*6+c.fix];
    for(let q=p[i]-1;q>=0&&at(q)<0;q--){const n=p.slice();n[i]=q;out.push(n);}
    for(let q=p[i]+1;q+c.len-1<6&&at(q+c.len-1)<0;q++){const n=p.slice();n[i]=q;out.push(n);}}return out;}
function hardest(cars){const start=cars.map(c=>c.pos),seen=new Map([[key(start),start]]),q=[start];for(let i=0;i<q.length&&q.length<80000;i++)for(const n of nexts(cars,q[i])){const k=key(n);if(!seen.has(k)){seen.set(k,n);q.push(n);}}
  if(q.length>=80000)return null;const dist=new Map(),bq=[];for(const s of q)if(s[0]===4){dist.set(key(s),0);bq.push(s);}if(!bq.length)return null;
  for(let i=0;i<bq.length;i++){const d=dist.get(key(bq[i]));for(const n of nexts(cars,bq[i])){const k=key(n);if(!dist.has(k)){dist.set(k,d+1);bq.push(n);}}}
  return {states:bq,dist};}
const toStr=(cars,p)=>{const g=grid(cars,p);let s="";for(let i=0;i<36;i++)s+=g[i]<0?".":String.fromCharCode(65+g[i]);return s;};
const want={easy:[5,8],mid:[10,15],hard:[18,34]},out={easy:[],mid:[],hard:[]},used=new Set();
let guard=0;while((out.easy.length<8||out.mid.length<8||out.hard.length<8)&&guard++<6000){const cars=randomCars(7+Math.floor(rnd()*6));const r=hardest(cars);if(!r)continue;
  for(const t of ["hard","mid","easy"]){if(out[t].length>=8)continue;const [lo,hi]=want[t];const c=r.states.filter(s=>{const d=r.dist.get(key(s));return d>=lo&&d<=hi&&s[0]<=1;});if(!c.length)continue;
    c.sort((a,b)=>r.dist.get(key(b))-r.dist.get(key(a)));const s=c[Math.floor(rnd()*Math.min(3,c.length))],str=toStr(cars,s);if(used.has(str))continue;used.add(str);out[t].push([str,r.dist.get(key(s))]);break;}}
for(const t in out)out[t].sort((a,b)=>a[1]-b[1]);
console.log(JSON.stringify(out));
