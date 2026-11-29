// BUG-020 재현: '말 걸기' 이야기 목표(📖 숨은 인재 1/4 등)를 추적한 채 움직이면
// "✔ 목표 완료 → 다음 목표"와 "📍 도착"이 같은 목표로 계속 반복되던 문제. 교수·학부생·대학원생 이야기 세 가지로 확인한다.
// 실행: NODE_PATH=/opt/node22/lib/node_modules flock /tmp/pw.lock node tests/run.js tests/questlooptest.js /tmp/ql
const {chromium}=require('playwright');const fs=require('fs');
const URL=(process.argv[2]||'http://game.local/index.html')+'?role=prof&server=off',OUT=process.argv[3]||'.';
const results=[];const ok=(n,c,i='')=>{results.push([c?'PASS':'FAIL',n,i]);console.log(c?'PASS':'FAIL',n,typeof i==='string'?i:JSON.stringify(i));};
(async()=>{fs.mkdirSync(OUT,{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL,{waitUntil:'commit'});
await p.waitForFunction(()=>window.__g&&window.QuestNav&&window.RPGX&&RPGX._story&&window.__rpg&&__rpg.started,null,{timeout:300000});await p.waitForTimeout(2000);
await p.evaluate(()=>{window.__toasts=[];const g=__g,t0=g.toast;g.toast=m=>{__toasts.push(String(m));return t0(m);};
  try{GameMenu.hideTitle&&GameMenu.hideTitle();}catch(e){}try{GameMenu.close();}catch(e){}document.getElementById('card').hidden=true;});
// role: 이야기 주인, step: 말 걸기 단계, arch: 그 NPC 유형
for(const [role,step,arch] of [['prof',0,'fresh'],['student',3,'senior'],['grad',2,'grad']]){
  const r=await p.evaluate(async([role,step,arch])=>{const g=__g,X=RPGX._story,S=X.S;S.done.clear();S.story={role};S.step=step;
    // 그 유형의 NPC가 모두 건물 안에 있는 상황(아침 8시대 새내기처럼)
    const hid=g.npcs.filter(n=>n.arch===arch&&n.vis);for(const n of hid)n.vis=false;
    g.P.inside&&g.exitBuilding();g.P.x=g.GATE[0]+14;g.P.z=g.GATE[1]-10;X.syncQuest();
    const q=QuestNav.list().find(i=>/📖/.test(i.title));if(!q)return {err:'이야기 목표 없음',list:QuestNav.list().map(i=>i.title)};QuestNav.track(q.id);
    __toasts.length=0;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    for(let i=0;i<10;i++){g.P.x+=6;g.P.z+=3;await sleep(1100);}
    const loop=__toasts.filter(t=>/목표 완료|도착:/.test(t));
    const cur=QuestNav.current();const tr=document.getElementById('qn-tracker');
    // NPC가 다시 나와 곁에 오면 도착 알림은 한 번만
    for(const n of hid)n.vis=true;const n=hid[0]||g.npcs.find(n=>n.arch===arch);let near=null;
    if(n){n.vis=true;__toasts.length=0;for(let i=0;i<5;i++){n.x=g.P.x+2;n.z=g.P.z+1;await sleep(1100);}near=__toasts.filter(t=>/도착:/.test(t)).length;}
    return {title:q.title,loop,cur:cur&&cur.title,arrivedShown:!!(tr&&/도착!/.test(tr.textContent)),near,errs:0};},[role,step,arch]);
  ok(`${role}: 움직여도 목표 완료/도착 알림이 반복되지 않음`,r&&!r.err&&r.loop.length===0,r);
  ok(`${role}: NPC가 없을 때 추적기에 '도착!'이 뜨지 않음`,r&&!r.err&&!r.arrivedShown&&r.cur===r.title,r);
  ok(`${role}: NPC 곁에 가면 도착 알림은 한 번`,r&&!r.err&&(r.near===1||r.near===null),r);}
await p.screenshot({path:OUT+'/questloop.png'});
ok('페이지 오류 없음',errs.length===0,errs.slice(0,4).join(' | '));
}catch(e){ok('실행',false,String(e&&e.stack||e));}
await b.close();const f=results.filter(r=>r[0]==='FAIL').length;console.log(`\n${results.length-f}/${results.length} PASS`);process.exit(f?1:0);})();
