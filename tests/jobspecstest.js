// 38개 전 신분 전직 갈래(job-specs.js) + 전설 장소 해석(legends.js) + 학기 체인(rpg-life.js) 회귀 검증 (Node만)
// 사용: node tests/jobspecstest.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
let bad=0;
const ok=(n,c,i="")=>{if(!c)bad++;console.log(c?"PASS":"FAIL",n,c?"":i);};

const html=fs.readFileSync(path.join(ROOT,"index.html"),"utf8");
const src=fs.readFileSync(path.join(ROOT,"job-specs.js"),"utf8");
ok("index.html data-idle에 job-specs.js 등록",/data-idle="[^"]*\bjob-specs\.js\b/.test(html));
ok("job-specs.js 가운뎃점 없음",!src.includes("·"));

// 1) job-specs.js 실행 및 29개 신분 58개 트랙 검증
const validPlaces=new Set(["lib","su","admin","lab","office","lect","food","any","eng","kyu","dorm","gate","budle","yaksu","pagoda","camp","top","jaun","rotc","jaha"]);
const validCounters=new Set(["study","paper","prop","met","gig","lect","desk","fix","guide","climb","walk","serve","drill","meet","dawn","sweep","tea","calm","listen","counsel","feed","check","shelve","help","arch","stash","refuse","videos","subs","consent","pt","mil","lead"]);
const Peak={SPECS:{},JOBX:{},_ext:{
  tgP:Object.fromEntries([...validPlaces].map(k=>[k,()=>({c:[0,0],label:k})])),
  cV:Object.fromEntries([...validCounters].map(k=>[k,()=>0])),
  bld:()=>({c:[0,0]}),gr:()=>({})
}};
const ctx={
  console,setTimeout:()=>0,clearTimeout(){},
  __g:{P:{inside:null,riding:false,pay:0,rep:0},LIB:{},LIBS:[],FOODS:[],LECTS:[],SU:{},ADMIN:{},skipMinutes(){}},
  __rpg:{started:true,role:"guard",lv:10},
  RPG:{_:{st(){},xp(){}}},
  Peak
};
ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(src,ctx);

const roles29=["guard","driver","exchange","gosi","alum","visitor","resident","pungsu","cat","duck","rotc","butler","librarian","squirrel","creator","clicker","clubpres","gardener","catphoto","stargazer","menuchef","tourguide","tutor","reporter","cheer","lostfound","busker","yaksuman","president"];
ok("JobSpecs ready 및 29개 신분 전부 등록",ctx.JobSpecs&&ctx.JobSpecs.ready&&roles29.every(r=>Array.isArray(Peak.SPECS[r])&&Peak.SPECS[r].length===2));

let stepErrs=[];
for(const r of roles29){
  for(const sp of Peak.SPECS[r]){
    const jx=Peak.JOBX[sp.id];
    if(!jx){stepErrs.push(r+":"+sp.id+" missing JOBX");continue;}
    if(!jx.n2||!jx.n3||!jx.t2||!jx.t3||!jx.p2||!jx.p3)stepErrs.push(r+":"+sp.id+" incomplete 2nd/3rd");
    for(const qk of ["q1","q2","q3"]){
      const q=jx[qk];
      if(!Array.isArray(q)||q.length<2){stepErrs.push(r+":"+sp.id+":"+qk+" short");continue;}
      for(const st of q){
        if(st.k==="cnt"){if(!validCounters.has(st.c)||!(st.goal>0))stepErrs.push(r+":"+sp.id+":"+qk+" bad cnt "+st.c);}
        else if(st.k==="go"){if(!validPlaces.has(st.at))stepErrs.push(r+":"+sp.id+":"+qk+" bad go "+st.at);}
        else if(st.k==="do"){
          if(!validPlaces.has(st.at)||typeof st.fx!=="function")stepErrs.push(r+":"+sp.id+":"+qk+" bad do "+st.at);
          if(["cat","duck","squirrel","driver"].includes(r))stepErrs.push(r+":"+sp.id+":"+qk+" indoor do on outdoor-only role!");
          const out=st.fx();
          if(typeof out!=="string"||!out.length)stepErrs.push(r+":"+sp.id+":"+qk+" empty do output");
        }
      }
    }
    if(!sp.act||typeof sp.act.fx!=="function")stepErrs.push(r+":"+sp.id+" bad act");
    else{const out=sp.act.fx();if(typeof out!=="string"||!out.length)stepErrs.push(r+":"+sp.id+" empty act output");}
  }
}
ok("29개 신분 58개 트랙의 1/2/3차 시험 단계, 장소, 카운터, 동물/기사 야외 전용 및 전문 기술 정상",stepErrs.length===0,stepErrs.slice(0,5).join("; "));

// 2) legends.js place({key:"BUDLE"}) / place({key:"JAHA"}) / place({rpg:"lab"}) 회귀 검증
const lgCtx={
  console,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,addEventListener(){},
  navigator:{webdriver:true},location:{search:""},performance:{now:()=>1000},
  localStorage:{getItem:()=>null,setItem(){}},
  document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({style:{}}),head:{appendChild(){}},body:{appendChild(){}}},
  RPG:{init(){},frame(){},hint(){},bcard(){},minute(){},chatter(){}},
  __rpg:{lab:null,office:null}
};
lgCtx.window=lgCtx;vm.createContext(lgCtx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"legends.js"),"utf8"),lgCtx);
lgCtx.RPG.init({
  P:{x:0,z:0,inside:null,riding:false,quests:[]},
  BUDLE:{n:"버들골",p:[[100,200],[120,220]]},
  JAHA:{n:"자하연",p:[[70,140],[90,160]]},
  LABS:[{c:[300,400],door:0,label:"301동"}],
  LECTS:[{c:[10,20],door:0,label:"인문관"}],
  NODES:[[301,401]],BYDONG:new Map(),NAMED:[],B:[],D:{a:[]},
  hAt:()=>0,dayIdx:()=>1,hourOf:()=>12,wday:()=>1,markSide(){}
});
const pBudle=lgCtx.Legends.place({key:"BUDLE"});
const pJaha=lgCtx.Legends.place({key:"JAHA"});
const pLab=lgCtx.Legends.place({rpg:"lab"});
ok("회귀 확인: legends.js place({key:'BUDLE'})가 폴리곤 중심 좌표 반환",!!(pBudle&&Array.isArray(pBudle.c)&&pBudle.c[0]===110&&pBudle.c[1]===210),JSON.stringify(pBudle));
ok("회귀 확인: legends.js place({key:'JAHA'})가 폴리곤 중심 좌표 반환",!!(pJaha&&Array.isArray(pJaha.c)&&pJaha.c[0]===80&&pJaha.c[1]===150),JSON.stringify(pJaha));
ok("회귀 확인: legends.js place({rpg:'lab'})가 R.lab 미설정 시 G.LABS[0] 폴백 반환",!!(pLab&&pLab.b&&pLab.c[0]===300),JSON.stringify(pLab));

process.exit(bad?1:0);
