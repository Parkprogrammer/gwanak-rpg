// 산속 정자(pavilion.js) 빠른 검사 (Node만, 브라우저 없음): 대상 고르기, 뺀 것, 배치(크기, 기둥 위치), 충돌 다각형, 가운뎃점.
// 실행: node tests/pavilionnode.js
"use strict";
const fs=require('fs'),path=require('path'),vm=require('vm');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>{res.push([c?'PASS':'FAIL',n,i]);};
const D=JSON.parse(fs.readFileSync(R+'/campus.json','utf8'));
// 1) pavilion.js 순수 함수(창 없이)
const c1={URLSearchParams,console,Math};c1.globalThis=c1;vm.createContext(c1);vm.runInContext(fs.readFileSync(R+'/pavilion.js','utf8'),c1,{filename:'pavilion.js'});
const PV=c1.Pavilion;ok('API 있음',!!(PV&&PV.pick&&PV.plan&&PV.opts&&PV.pillarPoly));
const sc=PV.scan(D),T=sc.targets;
console.log('대상:',JSON.stringify(T.map(t=>({i:t.i,c:t.c,area:t.area,el:t.el,L:t.L,W:t.W}))));
console.log('뺀 것:');for(const x of sc.excluded)console.log('  ',x.i,JSON.stringify(x.name),x.c.join(','),x.area+'㎡','el '+x.el,'→',x.why);
ok('대상은 관악산 서쪽 숲 비탈의 이름 없는 두 동(3, 4)',JSON.stringify(T.map(t=>t.i))==='[3,4]',T.map(t=>t.i).join(','));
const exIds=new Set(sc.excluded.map(x=>x.i));
ok('절(성주암, 보덕사) 건물은 뺌',[0,1,5].every(i=>exIds.has(i)));
ok('119구조대, 화장실, 관측소, 전파천문대는 뺌',[2,297,321].every(i=>exIds.has(i))&&!T.some(t=>[241,330,332].includes(t.i)));
ok('대상은 모두 캠퍼스 밖, 이름, 동 번호 없음',T.every(t=>!D.b[t.i].in&&!D.b[t.i].n&&!D.b[t.i].d));
// 2) 배치: nature-kit.js 의 실제 모델(K.pavilion)로 기둥을 만들어 본다
const ctx={console,Math,URLSearchParams,navigator:{userAgent:'node'},screen:{width:1920,height:1080},location:{search:''},document:{createElement:()=>({getContext:()=>null})}};ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R+'/three.min.js','utf8'),ctx,{filename:'three.min.js'});vm.runInContext(fs.readFileSync(R+'/nature-kit.js','utf8'),ctx,{filename:'nature-kit.js'});
const K=ctx.NatureKit;ok('K.pavilion 있음',!!(K&&K.pavilion));
for(const t of T){const pl=PV.plan(t,D),o=PV.opts(pl,100);const b=K.Buf();const pv=K.pavilion(b,o);const out=t.p;
  const kind=pl.kind==='poly'?(pl.n===8?'팔각정':'육각정'):'사각정';
  console.log(`  #${t.i} ${kind} ${pl.kind==='poly'?'지름 '+(pl.R*2).toFixed(1):'크기 '+(pl.hu*2).toFixed(1)+'x'+(pl.hv*2).toFixed(1)}m, 기둥 ${pv.pillars.length}, 높이 ${(pv.top-100).toFixed(1)}m, 정점 ${b.p.length/3}, 현판 ${pl.name?pl.name.join('/'):'없음'}, 앞 ${(pl.ry*180/Math.PI).toFixed(0)}도`);
  ok(`#${t.i} 기둥은 모두 원래 외곽선 안`,pv.pillars.every(p=>PV.pip(p[0],p[1],out)));
  const fx=Math.cos(pl.ry),fz=Math.sin(pl.ry),px=-fz,pz=fx,W=(u,v)=>[pl.cx+fx*u+px*v,pl.cz+fz*u+pz*v];
  ok(`#${t.i} 기단 모서리, 처마 끝이 외곽선 안`,pl.plinth.every(q=>PV.pip(...W(q[0],q[1]),out))&&(pl.kind==='rect'?[[1,1],[1,-1],[-1,1],[-1,-1]].every(([a,c])=>{const ov=1.55*pl.rs;return PV.pip(...W(a*(pl.hu+ov),c*(pl.hv+ov)),out);}):[0,1,2,3,4,5,6,7].every(k=>{const a=k*Math.PI/4;return PV.pip(...W(Math.cos(a)*pl.eave,Math.sin(a)*pl.eave),out);})));
  const poly=PV.pillarPoly(pv.pillars,0.3);
  ok(`#${t.i} 충돌: 기둥은 막고 마루 가운데, 기둥 사이는 열림`,pv.pillars.every(p=>PV.pip(p[0],p[1],poly))&&!PV.pip(pl.cx,pl.cz,poly)&&pv.pillars.every((p,k)=>{const q=pv.pillars[(k+1)%pv.pillars.length];return !PV.pip((p[0]+q[0])/2+0.01,(p[1]+q[1])/2+0.013,poly);}));
  ok(`#${t.i} 마루 안팎 판정, 계단`,pv.inFloor(pl.cx,pl.cz)&&!pv.inFloor(...W(pl.eave+3,0))&&!!pv.steps&&pv.steps.n>=2);
  ok(`#${t.i} 충돌 상자가 원래 상자 안(건물 격자 그대로)`,(()=>{const bx=a=>[Math.min(...a.map(q=>q[0])),Math.min(...a.map(q=>q[1])),Math.max(...a.map(q=>q[0])),Math.max(...a.map(q=>q[1]))];const A=bx(poly),B=bx(out);return A[0]>=B[0]&&A[1]>=B[1]&&A[2]<=B[2]&&A[3]<=B[3];})());}
// 자하정(garden.js)도 같은 모델로 그려진다
const g=fs.readFileSync(R+'/garden.js','utf8');ok('자하정이 공통 모델을 씀',/K\.pavilion\(P,\{x,z,y:FY,ry:ry0,n:6,R:R6/.test(g));
{const b=K.Buf();const pv=K.pavilion(b,{x:0,z:0,y:0,ry:0,n:6,R:2.9,floor:true});ok('자하정 크기 그대로(기둥 6, 꼭대기 5.55m)',pv.pillars.length===6&&Math.abs(pv.top-5.55)<0.01);}
// 끄기 스위치, 연결, 가운뎃점
const src=fs.readFileSync(R+'/pavilion.js','utf8');ok('?pavilion=0 스위치',/QS\.get\("pavilion"\)==="0"/.test(src));
{const c2={URLSearchParams,console,Math,location:{search:'?pavilion=0'}};c2.globalThis=c2;vm.createContext(c2);vm.runInContext(src,c2);ok('?pavilion=0 이면 off',c2.Pavilion.off===true);}
ok('buildings.js 건너뛰기 줄',/Pavilion\.owns\(b\)\)\{b\.custom=true;continue;\}/.test(fs.readFileSync(R+'/buildings.js','utf8')));
ok('index.html 에 pavilion.js',fs.readFileSync(R+'/index.html','utf8').includes('<script src="pavilion.js">'));
ok('가운뎃점 없음',!(src+fs.readFileSync(R+'/nature-kit.js','utf8')).includes('\u00b7'));
for(const r of res)console.log(r[0],r[1],r[2]?'('+r[2]+')':'');
const f=res.filter(r=>r[0]==='FAIL').length;console.log(f?`실패 ${f}`:`모두 통과 ${res.length}`);process.exit(f?1:0);
