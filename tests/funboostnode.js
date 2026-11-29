// fun-boost.js 노드 검사(브라우저 없음): node tests/funboostnode.js
// 휴식 보너스가 쉰 시간만큼 모이고, 얻은 경험치에 50%가 붙어 바닥나는지, 5레벨 이정표 보상이 역할마다 한 번인지, 파티 따라잡기.
const fs=require("fs"),vm=require("vm"),path=require("path");
let fail=0;const ok=(c,m)=>{console.log((c?"PASS":"FAIL")+" | "+m);if(!c)fail++;};
const store={};const intervals=[];
const notes=[];
const R={started:true,role:"student",lv:12,xp:0,xpDay:0};
const needAt=lv=>lv<=10?60+40*lv:lv<=40?460+20*(lv-10):1060+12*(lv-40);
const A={needAt,mulEff:()=>1,xp(n){R.xp+=n;while(R.xp>=needAt(R.lv)){R.xp-=needAt(R.lv);R.lv++;}}};
const G={P:{x:0,z:0,pay:0},toast:t=>notes.push(t)};
let party=null,people=[];
const win={navigator:{webdriver:false},location:{search:""},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
  document:{hidden:false,addEventListener(){}},addEventListener(){},setInterval:(f)=>{intervals.push(f);return 1;},setTimeout:()=>1,console:{log(){},warn:console.warn},
  __g:G,__rpg:R,RPG:{_:A},RPGX:{levelUp:null},RPGSave:{reg:{},register(n,o){this.reg[n]=o;}},Notify:{push:o=>notes.push(o.title+" "+o.text)},
  NetWho:{party:()=>party,_people:()=>({list:people})},Math,Date,JSON,Object,String,Number};
win.window=win;
vm.createContext(win);vm.runInContext(fs.readFileSync(path.join(__dirname,"..","fun-boost.js"),"utf8"),win);
const F=win.FunBoost;ok(!!F,"FunBoost 로드");
ok(!!win.RPGSave.reg.funboost,"저장 등록");
// 휴식: 8시간 쉬면 최대(필요의 40%)
const n12=needAt(12);
F._away(8*3600);ok(Math.abs(F.S.pool-n12*0.4)<1,"8시간 쉬면 휴식 보너스 "+Math.round(F.S.pool)+" = 필요 "+n12+"의 40%");
F._away(300);ok(Math.abs(F.S.pool-n12*0.4)<1,"10분 안 된 자리 비움은 무시");
// 얻은 경험치에 50% 보너스
F._tick();const before=R.xp;A.xp(100);F._tick();ok(R.xp-before===150,"100 XP 얻으면 휴식 보너스 50 더 ("+(R.xp-before)+")");
// 바닥날 때까지
let guard=0;while(F.S.pool>0&&guard++<100){A.xp(100);F._tick();}
const b2=R.xp,l2=R.lv;A.xp(40);F._tick();ok(R.xp-b2===40||R.lv>l2,"보너스를 다 쓰면 그대로 ("+(R.xp-b2)+")");
ok(F.S.got.rest>=Math.round(n12*0.4)-2,"쓴 휴식 보너스 합계 "+F.S.got.rest);
// 큰 덩어리(불러오기)는 건너뜀
F._away(8*3600);const p0=F.S.pool;R.lv+=5;F._tick();ok(F.S.pool===p0,"레벨이 갑자기 뛰면(불러오기) 보너스 안 씀");
// 이정표
G.P.pay=0;win.RPGX.levelUp&&win.RPGX.levelUp(15);
ok(G.P.pay===30000,"Lv 15 이정표 30,000원 ("+G.P.pay+")");
win.RPGX.levelUp(15);ok(G.P.pay===30000,"같은 역할 같은 레벨은 한 번만");
R.role="grad";win.RPGX.levelUp(15);ok(G.P.pay===60000,"다른 신분증이면 다시");
win.RPGX.levelUp(16);ok(G.P.pay===60000,"5의 배수가 아니면 돈 없음");
ok(notes.some(t=>/다음 목표: Lv 18/.test(t)),"다음 목표 안내(Lv 16 → Lv 18 스킬트리)");
ok(F.nextGoal(41).lv===50,"Lv 40 뒤 목표는 10단위");
ok(F.msReward(80)===100000,"이정표 최대 10만 원");
// 파티 따라잡기
F.S.pool=0;party={m:["me","p2"]};people=[{id:"p2",x:10,z:0,lv:R.lv+20}];F._tick();
const b3=R.xp,l3=R.lv;A.xp(100);F._tick();ok(R.lv>l3||R.xp-b3===150,"20레벨 높은 파티원 곁: +50% ("+(R.xp-b3)+")");
people=[{id:"p2",x:500,z:0,lv:R.lv+20}];F._tick();const b4=R.xp,l4=R.lv;A.xp(100);F._tick();ok(R.lv>l4||R.xp-b4===100,"멀리 있으면 없음");
// 치트, 총장
R.role="president";F._away(8*3600);ok(F.chip()==="","총장은 꺼짐");
console.log(fail?`${fail} FAIL`:"ALL PASS");process.exit(fail?1:0);
