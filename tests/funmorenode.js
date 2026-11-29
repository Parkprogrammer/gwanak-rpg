// fun-more.js, fun-together.js 노드 검사(브라우저 없음): node tests/funmorenode.js
// 오늘의 변주(+30%), 장비 효과와 구매, 깜짝 상자(다섯 가지), 새 놀이 카드 표, 상성 표, 연승 콤보(천천히 식음), 주간 친구 과제, 선배 모드.
const fs=require("fs"),vm=require("vm"),path=require("path");
let fail=0;const ok=(c,m)=>{console.log((c?"PASS":"FAIL")+" | "+m);if(!c)fail++;};
const store={};const intervals=[];const notes=[];
const R={started:true,role:"student",lv:25,xp:0,xpDay:0};
const needAt=lv=>lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40);
const A={needAt,mulEff:()=>1,xp(n){R.xp+=n;}};
const LOG=[];
const G={P:{x:0,z:0,pay:1000000,st:50,rep:0},NAMED:[{name:"62동 중앙도서관",c:[30,40]},{name:"63동 학생회관",c:[-50,0]}],toast:t=>notes.push(t),dayIdx:()=>3,hourOf:()=>8,cardOpen(){},act(){},closeCard(){}};
let party=null,people=[];
const el=()=>({style:{},hidden:false,onclick:null,querySelector:()=>el(),appendChild(){},remove(){},classList:{add(){},contains:()=>false},getBoundingClientRect:()=>({top:500,bottom:520,height:20}),textContent:""});
const win={navigator:{webdriver:false},location:{search:""},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
  document:{hidden:false,addEventListener(){},getElementById:()=>null,createElement:el,body:{appendChild(){},classList:{contains:()=>false}},head:{appendChild(){}}},
  addEventListener(){},dispatchEvent(){},CustomEvent:function(t,o){this.type=t;this.detail=o&&o.detail;},matchMedia:()=>({matches:false}),innerHeight:800,
  setInterval:(f)=>{intervals.push(f);return 1;},setTimeout:()=>1,console:{log(){},warn:console.warn},
  __g:G,__rpg:R,RPG:{_:A},RPGX:{levelUp:null,bcard:null},RPGSave:{reg:{},register(n,o){this.reg[n]=o;}},Notify:{push:o=>notes.push(o.title+" "+o.text)},
  Balance:{log:LOG,pass:f=>f(),today:()=>({kinds:{study:{cap:320,left:300},explore:{cap:520,left:100},work:{cap:380,left:380}}})},
  Move:{VEH:{bike:{mult:2.8,up:5}},SHARE:{unlock:500,perMin:100}},
  Items:{D:{MATS:[{id:"paper",rar:0}]},add(id,n){this.got=(this.got||0)+n;},name:id=>id},
  NetWho:{party:()=>party,_people:()=>({list:people}),partyNear:()=>party?1:0},__net:{status:()=>"online",me:()=>({id:"me"})},
  Math,Date,JSON,Object,String,Number,Array,Set,WeakSet};
win.window=win;
vm.createContext(win);
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","fun-more.js"),"utf8"),win);
vm.runInContext(fs.readFileSync(path.join(__dirname,"..","fun-together.js"),"utf8"),win);
const F=win.FunMore,C=win.FunCombo,FT=win.FunTogether;
ok(!!F&&!!C&&!!FT,"모듈 로드");
ok(!!win.RPGSave.reg.funmore&&!!win.RPGSave.reg.funtogether,"저장 등록");
// 오늘의 변주
const v=F.varKind();ok(F.VAR.includes(v)&&F.varKind()===v,"오늘의 변주는 날짜마다 하나로 정해짐 ("+v+")");
const days=new Set();for(let i=0;i<30;i++)days.add(F.varKind(Date.now()+i*864e5));ok(days.size>=4,"한 달이면 여러 종류가 돌아감 ("+days.size+")");
R.xp=0;F._kind(v,100);ok(R.xp===30,"변주 종류 100 XP에 +30 ("+R.xp+")");
const other=F.VAR.find(k=>k!==v&&k!=="study"&&k!=="explore"&&k!=="work"&&k!=="battle");R.xp=0;F._kind(other,100);ok(R.xp===0,"다른 종류는 보너스 없음");
// 장비
G.P.pay=1000000;ok(F.buyGear("gbike")&&win.Move.VEH.bike.mult===3.3,"기어 자전거 사면 자전거 ×3.3");
ok(!F.buyGear("gbike"),"같은 장비 두 번 못 삼");
F.buyGear("kick");ok(win.Move.SHARE.unlock===0&&win.Move.SHARE.perMin===50,"킥보드 정기권: 잠금 해제 무료, 분당 절반");
F.buyGear("anc");ok(Math.abs(F.bonusFor("study")-(v==="study"?0.38:0.08))<1e-9,"이어폰: 공부 +8%");
ok(G.P.pay===1000000-180000-100000-120000,"값만큼 관악페이 줄어듦 ("+G.P.pay+")");
ok(F.GEAR.every(g=>g.won>=100000&&g.won<=500000),"중간 목표는 모두 10~50만 원");
// 깜짝 상자
F._sess.clear();const pay0=G.P.pay;for(const k of ["prop","talk","event","quest"])F._kind(k,5);ok(G.P.pay===pay0,"네 가지로는 상자 없음");
F._kind("study",5);ok(G.P.pay===pay0+3000&&win.Items.got>0,"다섯 가지째에 깜짝 상자 (+3,000원, 재료)");
ok(F._sess.size===0,"상자 뒤 다시 처음부터 셈");
// 새 놀이 카드
ok(F.unlockAt(15)&&F.unlockAt(15)[2].includes("거점")&&!F.unlockAt(16),"Lv 15 거점 쟁탈전 카드, 16은 없음");
// 지금 하면 좋은 것
const h=F.hint();ok(h&&/지금/.test(h.text),"추천 한 줄: "+(h&&h.text));
// 상성
ok(C.affinity("INT",{fairy:1}).tag==="weak"&&C.affinity("CHA",{mon:1}).tag==="resist","상성: 논리→요정 약점, 친화→괴물 내성");
for(const k of Object.keys(C.AFF)){const vals=Object.values(C.AFF[k]);ok(vals.filter(x=>x>1).length===2&&vals.filter(x=>x<1).length===1,k+": 강한 상대 둘, 약한 상대 하나");}
// 콤보
for(let i=0;i<7;i++)C.win();ok(C.heat()===5&&Math.abs(C.mul()-1.25)<1e-9,"연승 콤보 최대 +25%");
C.lose();ok(C.heat()===4,"지면 한 칸만 식음");
const lsc=JSON.parse(store["gwanak.funcombo.v1"]);lsc.at=Date.now()-4*60000*2-1000;store["gwanak.funcombo.v1"]=JSON.stringify(lsc);
// 다시 읽게 하려고 내부 상태 대신 시간만 당김: 실제 at은 메모리에 있으므로 win/lose 없이 8분 지난 것처럼
const origNow=Date.now;win.Date={now:()=>origNow()+8*60000+1000};
ok(C.heat()<=2&&C.heat()>=1,"쉬면 4분마다 한 칸씩 천천히 식음 ("+C.heat()+")");win.Date=Date;
// 주간 친구 과제
const t=FT.duoTasks(100);ok(t.length===3&&new Set(t.map(x=>x.id)).size===3,"주간 과제 셋, 겹치지 않음");
ok(FT.duoTasks(100).map(x=>x.id).join()===t.map(x=>x.id).join(),"같은 주면 같은 과제(둘이 같은 화면)");
party={m:["me","p2"],names:{}};people=[{id:"p2",x:5,z:0,lv:3,role:"grad",label:"후배"}];
const cur=FT.duoTasks();const kt=cur.find(x=>x.k);
if(kt){const xp0=R.xp,pay1=G.P.pay;for(let i=0;i<kt.n;i++)FT._duoAdd(kt.id,1,people[0]);ok(FT.duo().find(x=>x.id===kt.id).done&&G.P.pay===pay1+12000,"과제 완료 보상, 신분이 달라 50% 더 ("+(G.P.pay-pay1)+"원)");}
// 선배 모드
const rep0=G.P.rep;FT._senior(10);for(let i=0;i<14;i++){people[0].x=i%2?25:15;FT._senior(10);}
ok(G.P.rep>rep0,"선배 모드: 움직이는 후배 곁에서 인맥 + ("+(G.P.rep-rep0)+")");
people[0].lv=20;const rep1=G.P.rep;for(let i=0;i<14;i++){people[0].x=i%2?25:15;FT._senior(10);}ok(G.P.rep===rep1,"레벨 차가 10 이하면 선배 모드 아님");
// 학기 회고
const r=FT.retro();ok(r&&r.lv===R.lv&&Array.isArray(r.top),"회고 묶음 만들어짐");
console.log(fail?`\n${fail} FAIL`:"\nALL PASS");process.exit(fail?1:0);
