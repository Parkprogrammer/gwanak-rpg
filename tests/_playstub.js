// 놀이 모듈(play-kit.js 위의 fishing, farm, ensemble, sportsday, radio) Node 검증용 가짜 브라우저. 브라우저 없이 로직만 본다.
// 쓰는 법: const W=require('./_playstub')(['play-kit.js','fishing.js']); W.tick(); W.window.Fishing...
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
module.exports=function(files,opt){opt=opt||{};
  const store={},events=[];
  const el=()=>{const e={hidden:true,innerHTML:"",textContent:"",style:{},dataset:{},children:[],isConnected:true,
    querySelector:()=>el(),querySelectorAll:()=>[],addEventListener(){},appendChild(c){e.children.push(c);return c;},append(c){e.children.push(c);},remove(){},onclick:null};return e;};
  const els={card:el(),cbody:el(),cacts:el(),cwho:el()};
  let tmin=opt.tmin!=null?opt.tmin:12*60;const toasts=[],acts=[];
  const P={x:0,z:0,inside:null,pay:100000,st:80,rep:0,gpa:3.5};
  const g={P,t:0,get t(){return tmin;},set t(v){tmin=v;},hourOf:()=>(tmin%1440)/60,dayIdx:()=>Math.floor(tmin/1440),wday:()=>Math.floor(tmin/1440)%7,
    NODES:[[0,0]],scene:{add(){}},hAt:()=>0,NAMED:[],B:[],JAHA:{p:[[70,130],[90,130],[90,150],[70,150]]},SU:{name:"학생회관",c:[200,0],door:null,k:"club"},LIB:{name:"중앙도서관",c:[0,300]},
    RAIN:{visible:false},toast:t=>toasts.push(t),cardOpen:(t,s,h)=>{els.card.hidden=false;els.cbody.innerHTML=h;acts.length=0;},act:(l,f)=>{acts.push({l,f});},closeCard:()=>{els.card.hidden=true;},
    skipMinutes:m=>{tmin+=m;},freeSpot:(x,z)=>[x,z],markSide(){},post(){},badge(){}};
  const bag=[];const ITEMS={};
  const X={_:{W:{bag},ITEMS,give:(id)=>bag.push(id)}};
  let xpGot=0;
  const ctx={console,Math,Date,JSON,setTimeout:(f,ms)=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},performance:{now:()=>Date.now()},
    navigator:{webdriver:true},location:{search:""},URLSearchParams,
    localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
    document:{getElementById:id=>els[id]||(els[id]=el()),createElement:()=>Object.assign(el(),{getContext:()=>({fillRect(){},fillText(){},beginPath(){},arc(){},fill(){},stroke(){}})}),head:el(),body:el(),querySelector:()=>null},
    addEventListener(){},removeEventListener(){},dispatchEvent:e=>{events.push(e.detail);},CustomEvent:function(t,o){this.type=t;this.detail=o&&o.detail;},
    __g:g,__rpg:{started:true,role:"student"},RPGX:X,RPG:{_:{xp:n=>{xpGot+=n;},st:n=>{P.st+=n;}}},
    RPGSave:{ext:{},register(k,h){this.ext[k]=h;}}};
  ctx.window=ctx;ctx.self=ctx;
  vm.createContext(ctx);
  for(const f of files)vm.runInContext(fs.readFileSync(path.join(ROOT,f),"utf8"),ctx,{filename:f});
  return {window:ctx,g,P,X,bag,toasts,acts,events,els,store,get xp(){return xpGot;},setT(m){tmin=m;},
    click(label){const a=acts.find(a=>a.l.includes(label));if(!a)throw new Error("no act "+label+" in "+acts.map(a=>a.l).join("|"));a.f();}};
};
