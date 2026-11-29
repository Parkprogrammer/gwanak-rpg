// jaunam.js 자리 검사 (Node만): node tests/jaunamnode.js
// 자운암 터가 실제 POI 둘레에 있고, POI(퀘스트 자리)와 스님 시작 자리가 막혀 있지 않으며, 돌계단이 능선길에 닿는지 본다.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
const ctx={console,URLSearchParams,location:{search:""}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"jaunam.js"),"utf8"),ctx);
const J=ctx.Jaunam;let bad=0;const fail=m=>{bad++;console.log("FAIL",m);};
const D=JSON.parse(fs.readFileSync(path.join(ROOT,"campus.json"),"utf8"));
const P=J.plan(D);const O=P.O;
if(Math.hypot(O[0]-278.1,O[1]-1451.8)>1)fail("POI 자리 "+O);
const [fx0,fz0,fx1,fz1]=P.flat;if(!(O[0]>fx0+3&&O[0]<fx1-3&&O[1]>fz0+3&&O[1]<fz1-3))fail("POI 가 고른 마당 밖");
const S=(x,z)=>J._solidAt(P,x,z);
if(S(O[0],O[1]))fail("POI 가 막힘");if(S(P.spawn[0],P.spawn[1]))fail("시작 자리가 막힘");
if(Math.hypot(P.spawn[0]-O[0],P.spawn[1]-O[1])>8)fail("시작 자리가 POI 에서 멂");
// POI 둘레 10m 안 절반 이상은 걸을 수 있어야(퀘스트 반경 22~32m)
{let ok=0,n=0;for(let a=0;a<24;a++)for(const r of [3,6,10]){n++;if(!S(O[0]+Math.cos(a/24*6.283)*r,O[1]+Math.sin(a/24*6.283)*r))ok++;}if(ok/n<0.6)fail("POI 둘레가 너무 막힘 "+ok+"/"+n);}
// 법당, 절벽은 막혀야
const H=P.hall;if(!S((H.x0+H.x1)/2,(H.z0+H.z1)/2))fail("법당이 안 막힘");if(!S(P.cliff.fx+3,P.cliff.cz))fail("절벽이 안 막힘");
// 계단: 마당 끝에서 능선길 쪽(서쪽)으로 8~40m
const st=P.steps,len=Math.hypot(st.b[0]-st.a[0],st.b[1]-st.a[1]);if(!(len>8&&len<40))fail("계단 길이 "+len.toFixed(1));if(st.b[0]>st.a[0])fail("계단 방향");
// 계단 띠는 막히지 않음
for(let t=0.5;t<len;t+=1){const x=st.a[0]+(st.b[0]-st.a[0])*t/len,z=st.a[1]+(st.b[1]-st.a[1])*t/len;if(S(x,z)){fail("계단 위가 막힘 t="+t.toFixed(1));break;}}
// 마당에서 계단 머리로 나가는 길(석축 틈)
if(S(P.wallW.x,P.stepZ))fail("석축 틈 막힘");
// 고르기
const before=J.triH(D,O[0],O[1]);const r=J.flat(D);if(!r||r.verts!==9)fail("고르기");if(J.flat(D))fail("두 번 고름");
const after=J.triH(D,O[0],O[1]);if(Math.abs(after-r.level)>0.01)fail("고른 높이 "+after+" "+r.level);if(r.maxChange>12)fail("너무 많이 바뀜 "+r.maxChange);
const src=fs.readFileSync(path.join(ROOT,"jaunam.js"),"utf8");if(/·/.test(src))fail("가운뎃점");
if(!fs.readFileSync(path.join(ROOT,"index.html"),"utf8").includes('src="jaunam.js"'))fail("index.html 스크립트 없음");
console.log(bad?`실패 ${bad}`:`OK: 자운암 터 (마당 ${before.toFixed(1)}→${after.toFixed(1)}m, 계단 ${len.toFixed(1)}m, 고른 꼭짓점 ${r.verts}개, 최대 ${r.maxChange}m)`);process.exit(bad?1:0);
