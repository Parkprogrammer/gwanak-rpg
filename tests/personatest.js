// 페르소나(persona.js) 테스트
// node만: node tests/personatest.js --node   (학과 배정 분포, 특성 상반 규칙, 궁합, pub 파싱)
// 브라우저: node tests/run.js tests/personatest.js /tmp/ps   (위 검사 + 게임 안에서 배정, 상반 규칙, 저장 왕복, 대화 카드, 캐릭터 메뉴)
const fs=require('fs'),path=require('path'),vm=require('vm');
const results=[];const ok=(n,c,i='')=>results.push([c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i).slice(0,300)]);
function nodePart(){const win={};const ctx={window:win,console,setTimeout,Math,JSON,Date};vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','persona.js'),'utf8'),ctx);const Pz=win.Persona;
  ok('node: Persona 로드',!!(Pz&&Pz._&&Pz.MAJOR_TABLE));
  const T=Pz.MAJOR_TABLE;const all=T.reduce((a,x)=>a+x.n,0),gw=T.filter(x=>!/Y/.test(x.f)).reduce((a,x)=>a+x.n,0);
  ok('node: 표 합계 = 통계연보(17,279 / 관악 16,484)',all===17279&&gw===16484,{all,gw});
  let seed=12345;const rng=()=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return seed/4294967296;};
  const exp=Pz._.collegeShares();const draw=N=>{const c={};for(let i=0;i<N;i++){const e=Pz._.pickMajor(rng);c[e.c]=(c[e.c]||0)+1;if(/Y/.test(e.f))c.__Y=1;}return c;};
  const c1=draw(1000),c2=draw(50000);let d1=0,d2=0,worst='';for(const k in exp){const a=Math.abs((c1[k]||0)/1000-exp[k]),b=Math.abs((c2[k]||0)/50000-exp[k]);if(a>d1){d1=a;worst=k;}d2=Math.max(d2,b);}
  ok('node: 1000번 뽑기 단과대 비율 오차 3.5%p 이내',d1<0.035,{maxDiff:+(d1*100).toFixed(2),worst,eng:[(c1['공과대학']||0)/10,(exp['공과대학']*100).toFixed(1)]});
  ok('node: 50000번 뽑기 오차 0.6%p 이내',d2<0.006,+(d2*100).toFixed(3));
  ok('node: 연건(간호, 의학과)은 안 뽑힘',!c2.__Y);
  const onlyEng=Pz._.pickMajor(rng,x=>x.c==='공과대학');ok('node: 단과대 안에서 뽑기',onlyEng&&onlyEng.c==='공과대학');
  const TR=Pz.traits;let bad=0,cnt=new Set();for(let i=0;i<5000;i++){const r=Pz._.rollTraits(rng);cnt.add(r.length);if(!Pz._.valid(r)||Pz._.conflicts(r))bad++;}
  ok('node: 무작위 특성 5000번 모두 상반 없음, 2~3개',bad===0&&[...cnt].every(n=>n===2||n===3),{bad,cnt:[...cnt]});
  const pt=Object.keys(TR).filter(k=>TR[k].k==='p'||TR[k].k==='t');ok('node: 성격, 취향 특성 20~30개',pt.length>=20&&pt.length<=30,pt.length);
  const pairs=Object.keys(TR).filter(k=>TR[k].opp);ok('node: 상반 관계가 양방향',pairs.every(k=>TR[TR[k].opp]&&TR[TR[k].opp].opp===k));
  ok('node: 상반 짝은 거부',!Pz._.valid(['shy','social'])&&!Pz._.valid(['lazy','diligent','caffeine'])&&Pz._.valid(['shy','studious','caffeine']));
  const cs=Pz.compat(['shy','caffeine'],['shy','caffeine']),co=Pz.compat(['shy'],['social']);ok('node: 궁합 같은 특성 + / 상반 −',cs.score===20&&co.score===-10,{cs:cs.score,co:co.score});
  const pub=['ambitious','blunt','caffeine'].map(k=>TR[k].e).join('');const back=Pz.fromPub(pub).map(x=>x.id).join(',');ok('node: pub 이모지 → 특성 되읽기',back==='ambitious,blunt,caffeine',back);}
nodePart();
if(process.argv[2]==='--node'){for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);process.exit(results.some(x=>x[0]==='FAIL')?1:0);}
const {chromium}=require('playwright');
const BASE=process.argv[2],URL=BASE+'?server=off&role=student&persona=1',OUT=process.argv[3]||'.';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1100,height:700}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/[Pp]ersona/.test(m.text()))errs.push(m.text().slice(0,160));});
try{await p.goto(URL,{waitUntil:'commit'});await p.waitForFunction(()=>window.__rpg&&__rpg.started&&window.__g&&window.RPGX&&window.RPGSave,null,{timeout:300000});
  if(!(await p.evaluate(()=>!!window.Persona)))await p.addScriptTag({url:BASE.replace(/index\.html.*$/,'')+'persona.js'});
  await p.waitForFunction(()=>window.Persona&&Persona.ready,null,{timeout:30000});await p.waitForTimeout(500);
  const r=await p.evaluate(async()=>{const g=__g,o={};g.closeCard();const T=Persona.MAJOR_TABLE;
    const me=Persona.me();o.me=me.ids;o.meOk=Persona._.valid(me.ids)&&me.ids.length>=2&&me.ids.length<=3;
    o.major=g.P.major;o.dept=__rpg.dept;o.tt=g.P.tt.length;o.inTable=T.some(x=>x.d===g.P.major);
    // 실제 게임 강좌로 거른 뒤 1000번 뽑기
    const ok=x=>g.COURSES.some(c=>c.college===x.c&&g.isUG(c)&&c.year<=2&&(c.cat==='전선'||c.cat==='전필'||c.cat==='교양'));
    const exp=Persona._.collegeShares(ok);const cnt={};for(let i=0;i<1000;i++){const e=Persona._.pickMajor(Math.random,ok);cnt[e.c]=(cnt[e.c]||0)+1;}
    o.maxDiff=Math.max(...Object.keys(exp).map(k=>Math.abs((cnt[k]||0)/1000-exp[k])));o.cols=Object.keys(exp).length;
    // 배정 10번: 모두 시간표가 생기고 표에 있는 학과
    o.assign=[];for(let i=0;i<10;i++){const a=Persona.assignMajor({quiet:true});o.assign.push(!!a&&g.P.tt.length>0&&T.some(x=>x.d===g.P.major));}
    // 상반 규칙
    o.setBad=Persona.set(['shy','social']);o.afterBad=Persona.me().ids.join(',');o.setGood=Persona.set(['shy','studious','caffeine']);o.afterGood=Persona.me().ids.join(',');
    o.addOpp=Persona.addTrait('social','테스트',true);o.swapped=Persona.me().ids.includes('social')&&!Persona.me().ids.includes('shy');Persona.set(['shy','studious','caffeine']);
    // 스트레스: 수줍은 사람은 대화하면 오른다, 카페에서 풀린다
    const s0=Persona.stress().v;Persona.stressEvent('talk',3,true);o.talkUp=Persona.stress().v-s0;const s1=Persona.stress().v;Persona.stressEvent('cafe',1,true);o.cafeDown=Persona.stress().v-s1;
    // 능력치 보정(숨은 장비 칸): 지능 +3(수줍은+학구적+카페인, 상한 3)
    const X=RPGX._;await new Promise(r=>setTimeout(r,1200));o.int=X.stat('INT')-__rpgw.stats.INT;o.keys=Object.keys(__rpgw.eq).includes('__persona');
    // 저장 왕복
    const saved=Persona.me().ids.join(',');const maj=g.P.major;o.save=RPGSave.save('3',true);o.extIn=!!(RPGSave.collect().ext||{}).persona;
    Persona.set(['social','partier']);o.changed=Persona.me().ids.join(',');o.load=RPGSave.load('3');o.loaded=Persona.me().ids.join(',');o.saved=saved;o.majorBack=g.P.major===maj;
    o.ls=!!localStorage.getItem('gwanak.persona.v1');o.pub=Persona.pub();o.pubOnlyEmoji=!/[가-힣a-zA-Z0-9]/.test(o.pub);
    // NPC
    const n=g.npcs.find(n=>n.arch==='fresh');const pn=Persona.of(n);o.npc=pn.traits;o.npcOk=Persona._.valid(pn.traits)&&pn.traits.length>=2;
    g.closeCard();g.openTalk(n);await new Promise(r=>setTimeout(r,200));const row=document.querySelector('#cbody .ps-npc');o.row=row?row.textContent:'';g.closeCard();
    // 캐릭터 메뉴
    if(window.GameMenu){GameMenu.open('char');await new Promise(r=>setTimeout(r,300));o.menu=!!document.querySelector('#gm-body .ps-sec');GameMenu.close();}else o.menu='no menu';
    o.chip=!!document.getElementById('psChip');Persona.card();o.card=document.getElementById('cwho').textContent;g.closeCard();
    // 수강신청 카드에 '아무거나'
    g.pickMajor(true);await new Promise(r=>setTimeout(r,100));const any=document.querySelector('#majors .ps-any');o.any=!!any;if(any)any.click();o.anyMajor=g.P.major;g.closeCard();
    return o;});
  ok('내 페르소나 2~3개, 상반 없음',r.meOk,r.me);ok('학과 미선택 → 비율 배정, 시간표',r.inTable&&r.tt>0&&r.dept===r.major,{m:r.major,tt:r.tt});
  ok('게임 강좌 기준 1000번 뽑기 오차 3.5%p 이내',r.maxDiff<0.035,{d:+(r.maxDiff*100).toFixed(2),cols:r.cols});ok('배정 10번 모두 시간표',r.assign.every(Boolean),r.assign);
  ok('상반 특성 set 거부',r.setBad===false&&r.setGood===true&&r.afterGood==='shy,studious,caffeine',r);ok('사건으로 상반 특성 교체',r.addOpp&&r.swapped);
  ok('스트레스: 🙈 대화↑ ☕ 카페↓',r.talkUp>0&&r.cafeDown<0,{up:r.talkUp,down:r.cafeDown});ok('능력치 보정(숨은 칸, 저장 키엔 없음)',r.int===3&&!r.keys,{int:r.int,keys:r.keys});
  ok('저장 왕복(ext.persona)',r.save&&r.extIn&&r.load&&r.loaded===r.saved&&r.changed!==r.saved,{saved:r.saved,loaded:r.loaded});ok('불러오기 뒤 학과 유지',r.majorBack);
  ok('localStorage 거울',r.ls);ok('pub()는 이모지만',r.pubOnlyEmoji&&r.pub.length>0,r.pub);ok('NPC 특성',r.npcOk,r.npc);ok('대화 카드 이모지 줄',r.row.length>0,r.row);
  ok('캐릭터 메뉴 섹션',r.menu===true,r.menu);ok('HUD 칩, 페르소나 카드',r.chip&&/페르소나/.test(r.card));ok("수강신청 '아무거나'",r.any&&!!r.anyMajor,r.anyMajor);
  await p.screenshot({path:OUT+'/persona.png'});ok('페이지 오류 없음',!errs.length,errs);}catch(e){ok('실행',false,e.message);}
for(const x of results)console.log(x.join(' | '));console.log(results.filter(x=>x[0]==='PASS').length+'/'+results.length);await b.close();})();
