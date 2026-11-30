// 직업 몸짓 줄(job-acts.js) Node 검증: node tests/jobactstest.js
// 모든 신분에 몸짓이 있는지, 영어 짝, 아이콘이 서버 이모트(4글자, ZWJ 지움)를 통과하는지, 자세 이름이 엔진에 있는지,
// 가짜 화면에서 버튼 줄, 몸짓, / 명령, 풍수사 나침반, 오리의 로봇 오리 부르기가 도는지.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};
const src=rd("job-acts.js");
ok("문법",(()=>{try{new Function(src);return true;}catch(e){return false;}})());
ok("가운뎃점 없음",!src.includes("·"));
ok("밤샘 소재 없음",!/밤샘|철야/.test(src));
ok("index.html 쉬는 틈 모듈 목록에 job-acts.js",/data-idle="[^"]*\bjob-acts\.js\b/.test(rd("index.html")));
ok("Skills.cdLeft 내보냄",/cdLeft:k=>/.test(rd("skills-ext.js")));

/* ───── 가짜 브라우저 ───── */
const els={};const mkEl=(tag)=>{const e={tagName:(tag||"div").toUpperCase(),children:[],style:{},dataset:{},hidden:false,className:"",value:"",placeholder:"말하기 (Enter)",_ls:{},
  classList:{contains:()=>false,add(){},remove(){}},setAttribute(){},getBoundingClientRect:()=>({left:10,top:500,width:300}),
  addEventListener(t,f){(this._ls[t]=this._ls[t]||[]).push(f);},appendChild(c){this.children.push(c);c.parentNode=this;return c;},insertBefore(c){this.children.push(c);c.parentNode=this;return c;},
  querySelector(q){if(q===".ja-bar")return this.children.find(c=>/ja-bar/.test(c.className))||null;if(q==="#net-input")return els["net-input"]||null;if(q===".in")return null;if(q===".in input")return null;return null;},
  set innerHTML(v){this._h=v;},get innerHTML(){return this._h||"";}};return e;};
const doc={readyState:"complete",body:mkEl("body"),head:mkEl("head"),createElement:mkEl,getElementById:id=>els[id]||null,addEventListener(){}};
doc.body.classList={contains:()=>false};
els["net-box"]=mkEl();els["net-input"]=mkEl();els["net-msg"]=mkEl("input");
const toasts=[],says=[],emotes=[],chats=[],grants=[];
const npc={id:7,name:"학생",x:3,z:0,obj:{}};
const rigPart=()=>({rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;}}});
const model={position:{y:0},rotation:{x:0,y:0,z:0,set(a,b,c){this.x=a;this.y=b;this.z=c;}},userData:{rig:{aL:rigPart(),aR:rigPart(),lL:rigPart(),lR:rigPart()}}};
const G={P:{x:0,z:0,obj:{userData:{model},children:[model],add(){},remove(){}}},npcs:[npc],toast:t=>toasts.push(t),say:(n,t)=>says.push(t),makeLabel:()=>({scale:{multiplyScalar(){}},position:{},material:{dispose(){}}}),
  hAt:(x,z)=>z<-5?12:0,scene:{add(){}}};
let rafs=[];
const ctx={console,Math,Date,JSON,String,Number,Object,Array,Set,Map,isNaN,performance:{now:()=>Date.now()},setTimeout:(f)=>{try{f();}catch(_){}return 0;},clearTimeout(){},setInterval:()=>0,
  requestAnimationFrame:f=>{rafs.push(f);return rafs.length;},cancelAnimationFrame(){},innerHeight:800,
  localStorage:{getItem:()=>null,setItem(){}},location:{search:""},document:doc,addEventListener(){},
  __g:G,__rpg:{started:true,role:"pungsu"},
  Balance:{grant:(k,t,o)=>grants.push([k,t,o])},
  __net:{status:()=>"online",me:()=>({id:"me"}),emote:e=>emotes.push(e),say:(t,s)=>chats.push([t,s])},
  Skills:{jobList:()=>[{p:{luck:1},n:"명당 감각",i:"🧭"},{n:"지세 읽기",i:"🌀",mp:12}],jLevel:(r,i)=>i===1?1:0,cdLeft:()=>0,use:()=>true,resolve:()=>({i:"🌀",n:"지세 읽기",say:"나침반 바늘이 떨린다."})},
  JobQuests:{D:{jobs:{pungsu:{rp:{act:{e:"🧭",l:"나침반 보기",s:"(나침반을 펼친다)"},npc:["풍수 보시는 분이에요?"]}}}},doAct(){}},
  RoboDuck:{state:"on",call:w=>{ctx._called=w;return true;}}};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx,{filename:"job-acts.js"});
const J=ctx.JobActs;
ok("API",!!(J&&J.play&&J.slash&&J.SIG));

/* ───── 자료 ───── */
const roles=Object.keys(JSON.parse(rd("jobquests.json")).jobs);
const missing=roles.filter(r=>!J.SIG[r]||J.SIG[r].length<2);ok(`신분 ${roles.length}개 모두 몸짓 2개 이상`,!missing.length,missing);
const all=Object.values(J.SIG).flat().concat(J.GEN);
const ids=all.map(s=>s.id);ok("몸짓 id 겹치지 않음",new Set(ids).size===ids.length);
const POSES=[...src.matchAll(/case "(\w+)":/g)].map(m=>m[1]);ok("자세 이름이 모두 엔진에 있음",all.every(s=>POSES.includes(s.p)),all.filter(s=>!POSES.includes(s.p)).map(s=>s.id));
const clamp=s=>String(s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,"").trim().slice(0,4);
ok("아이콘이 서버 이모트를 그대로 통과(ZWJ 없음, 4글자 이하)",all.every(s=>clamp(s.i)===s.i),all.filter(s=>clamp(s.i)!==s.i).map(s=>s.id));
ok("무늬 모양이 알려진 것",all.every(s=>/^(ring|octa|hex|sq):[0-9a-f]{6}$/.test(s.fx)),all.filter(s=>!/^(ring|octa|hex|sq):[0-9a-f]{6}$/.test(s.fx)).map(s=>s.id));
// 영어 짝: 이름과 행동 한 줄이 L("한국어","English") 꼴로 소스에 있음
const pairs=new Set([...src.matchAll(/L\("((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"\)/g)].map(m=>m[1].replace(/\\"/g,'"')));
const noEn=all.filter(s=>!pairs.has(s.n)||!pairs.has(s.a)).map(s=>s.id);ok("모든 몸짓 이름과 행동 한 줄에 영어 짝",!noEn.length,noEn);
ok("풍수사, 오리 특수 몸짓",J.SIG.pungsu.some(s=>s.sp==="myeongdang")&&J.SIG.duck.some(s=>s.sp==="robo"));

/* ───── 돌려 보기 ───── */
J.render(true);
const bar=els["net-box"].children.find(c=>/ja-bar/.test(c.className));
ok("대화창 상자에 버튼 줄이 붙음",!!bar&&/data-k="act"/.test(bar.innerHTML)&&/data-k="sig:ps_cp"/.test(bar.innerHTML)&&/data-k="sk:j:pungsu:1"/.test(bar.innerHTML),bar&&bar.innerHTML.slice(0,200));
ok("상시 기술은 버튼에 없음",!/sk:j:pungsu:0/.test(bar.innerHTML));
ok("채팅 입력칸 안내에 / 명령",/\//.test(els["net-msg"].placeholder));
toasts.length=0;ok("나침반 몸짓",J.play("ps_cp"));
ok("나침반: 기운 점수와 오르막 쪽(북)",toasts.some(t=>/이 자리 기운 \d+점, 북쪽이 든든하다/.test(t)),toasts);
ok("자세 엔진이 rAF를 걸고 팔을 움직임",rafs.length>0&&(rafs.shift()(Date.now()+300),true)&&model.userData.rig.aL.rotation.x<-1);
ok("근처 NPC가 직업 말로 대답",says.includes("풍수 보시는 분이에요?"),says);
ok("경험치는 사회 4",grants.length===1&&grants[0][0]==="social"&&grants[0][2].xp===4,grants);
ok("접속 중이면 머리 위 이모트",emotes.includes("🧭"));
ok("💬 꺼져 있으면 버튼은 채팅에 안 올림",chats.length===0,chats);
ok("같은 몸짓 6초 쉼",!J.play("ps_cp"));
ok("/ 명령: 이름 일부로 몸짓 + 근처 채팅",J.slash("/기운")&&chats.length===1&&chats[0][1]==="near"&&/관악산 불기운/.test(chats[0][0]),chats);
ok("/ 명령: 직업 기술도",J.slash("/지세")&&chats.some(c=>/지세 읽기/.test(c[0])),chats);
toasts.length=0;ok("/ 명령: 없는 이름은 안내만",J.slash("/없는몸짓")&&toasts.some(t=>/없어요/.test(t)));
ok("/ 아닌 말은 건드리지 않음",J.slash("안녕")===false);
ctx.__rpg.role="duck";J.render(true);ok("오리: 자하연 안부가 로봇 쀽이 뺙이를 부름",J.play("dk_hi")&&ctx._called==="both");
ok("하루 3번까지만 경험치",(()=>{ctx.__rpg.role="hiker";J.play("hk_ya");J.play("hk_pole");ctx.__rpg.role="cat";J.play("ct_st");return grants.length===3;})(),grants.length);
ctx.__rpg.role="president";ok("표에 없는 신분은 기본 몸짓",J.list().length===1&&J.list()[0].id==="gen_wv");
console.log(fail?`\n${fail} FAIL`:"\nALL OK");process.exit(fail?1:0);
