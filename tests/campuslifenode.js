// 관악 생활(campus-life.js) + 전설 특별판 빠른 검사 (node만): JSON, 장소가 실제 캠퍼스 자료에 있는지, 이스터에그 연결, 영어 사전 빠짐, 가운뎃점.
// 실행: node tests/campuslifenode.js   (브라우저 검사는 tests/campuslifetest.js)
const fs=require('fs'),path=require('path');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>res.push([c?'PASS':'FAIL',n,i]);
const D=JSON.parse(fs.readFileSync(R+'/campus-life.json','utf8'));const P=JSON.parse(fs.readFileSync(R+'/legends/clife-campus-ghosts.json','utf8'));
const idx=JSON.parse(fs.readFileSync(R+'/legends/index.json','utf8'));ok('index.json에 괴담 팩',idx.packs.includes('clife-campus-ghosts.json'));
ok('index.html에 campus-life.js',fs.readFileSync(R+'/index.html','utf8').includes('<script src="campus-life.js">'));
const C=JSON.parse(fs.readFileSync(R+'/campus.json','utf8'));const dongs=new Set(C.b.map(b=>b.d).filter(Boolean)),areas=new Set(C.a.map(a=>a.n));
const HIKE=['entry','dulle','yaksu','jaun','pagoda','camp','top'],KEYS=['LIB','SU','ADMIN','GATE','BUDLE','JAHA'];
const good=a=>!!a&&(a.dong?dongs.has(a.dong):a.area?areas.has(a.area):a.hike?HIKE.includes(a.hike):a.key?KEYS.includes(a.key):false);
const bad=[];
for(const d of D.incidents){if(!good(d.at))bad.push('inc '+d.id);if(!d.ch||d.ch.length<2)bad.push('ch '+d.id);}
for(const n of D.npcs){for(const e of n.sched){if(!good(e[2]))bad.push('sched '+n.id);if(!(e[0]<e[1]&&e[0]>=0&&e[1]<=24))bad.push('hour '+n.id);}
  for(const s of n.quest.steps)if(!s.talk&&!good(s.at))bad.push('qstep '+n.id);if(!n.quest.steps[n.quest.steps.length-1].talk)bad.push('qlast '+n.id);}
for(const a of P.apparitions)if(!good(a.at))bad.push('ap '+a.id);
for(const l of P.legends)for(const s of l.steps)if(!good(s.at))bad.push('lg '+l.id);
for(const g of P.eggs)if(g.at&&!good(g.at))bad.push('egg '+g.id);
const eggIds=new Set(P.eggs.map(g=>g.id));for(const r of D.rooms){if(!dongs.has(r.dong))bad.push('room '+r.dong);if(!eggIds.has(r.egg))bad.push('roomegg '+r.egg);}
for(const m of D.emotes){if(!good(m.at))bad.push('emo '+m.egg);if(!eggIds.has(m.egg))bad.push('emoegg '+m.egg);}
for(const d of D.kindness||[]){if(!good(d.at))bad.push('kind '+d.id);if(!D.npcs.some(n=>n.id===d.npc))bad.push('kindnpc '+d.id);}
for(const b of D.bosses||[]){if(!D.npcs.some(n=>n.id===b.npc))bad.push('bossnpc '+b.id);if(!(b.mv.length===3&&b.hp>0&&b.atk.length===2&&['INT','CHA','STA'].includes(b.weak)&&b.item&&b.item.id))bad.push('boss '+b.id);}
ok('보스 3~4명, 미담 8개 이상',(D.bosses||[]).length>=3&&(D.kindness||[]).length>=8);
ok('장소, 연결이 모두 실제로 있음',bad.length===0,bad.join(','));
const ids=[...D.incidents.map(d=>d.id),...(D.kindness||[]).map(d=>d.id),...(D.bosses||[]).map(b=>b.id),...D.npcs.map(n=>n.id),...P.apparitions.map(a=>a.id),...P.legends.map(l=>l.id),...P.eggs.map(g=>g.id)];ok('id 겹침 없음',new Set(ids).size===ids.length);
// 다른 팩과 id 겹침
const other=new Set();for(const f of idx.packs.filter(f=>f!=='clife-campus-ghosts.json')){const p=JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8'));for(const k of ['legends','apparitions','eggs'])for(const x of p[k]||[])other.add(x.id);}
ok('다른 팩과 id 겹침 없음',ids.every(i=>!other.has(i)));
ok('개수: 괴담 15+, 사건 20+, NPC 10+, 이스터에그 10+, 희귀 3+',P.apparitions.length>=15&&D.incidents.filter(d=>d.cat==='사건').length>=20&&D.npcs.length>=10&&P.eggs.length>=10&&D.incidents.filter(d=>d.cat==='희귀').length>=3);
ok('희귀는 하루 1%',D.incidents.filter(d=>d.cat==='희귀').every(d=>d.when.chance===0.01));
const txt=JSON.stringify(D)+JSON.stringify(P)+fs.readFileSync(R+'/campus-life.js','utf8');ok('가운뎃점 없음',txt.indexOf('·')<0);
global.window={};eval(fs.readFileSync(R+'/i18n-en.js','utf8'));const EN=window.I18N_EN;const miss=[];
const SKIP=new Set(['at','when','sched','look','placeNames','note','id','kind','extra','top','emoji','cat_','egg','dong','npc']);
const walk=(o,k)=>{if(typeof o==='string'){if(/[가-힣]/.test(o)&&!SKIP.has(k)&&!EN[o])miss.push(k+':'+o.slice(0,30));}else if(Array.isArray(o))o.forEach(x=>walk(x,k));else if(o&&typeof o==='object')for(const kk in o)if(!SKIP.has(kk))walk(o[kk],kk);};
walk(D,'');walk(P,'');ok('영어 번역 빠짐 없음',miss.length===0,miss.slice(0,6).join(' | '));
for(const f of ['campus-life.js','i18n-en.js']){let e='';try{new Function(fs.readFileSync(R+'/'+f,'utf8'));}catch(x){e=x.message;}ok('문법 '+f,!e,e);}
for(const r of res)console.log(r.join('  '));const f=res.filter(r=>r[0]==='FAIL').length;console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);
