// 패러디 극장 빠른 검사 (브라우저 없이 node): node tests/parodynode.js
// parody.js 로드, 퀘스트 id가 팩에 있는지, 반응 줄, 칭호, 꾸미기 quest 조건, 가운뎃점.
const fs=require('fs'),vm=require('vm'),path=require('path');const R=path.resolve(__dirname,'..');
const res=[];const ok=(n,c,i='')=>res.push([c?'PASS':'FAIL',n,i]);
const store={};const ctx={console,performance:{now:()=>Date.now()},setInterval:()=>0,setTimeout:()=>0,navigator:{webdriver:true},location:{search:''},
  localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R+'/parody.js','utf8'),ctx,{filename:'parody.js'});
const P=ctx.Parody;ok('Parody 로드',!!P);const st=P.stats();
const packs=['p27-parody-tropes.json','p28-campus-parody.json','p29-genre-parody.json'].map(f=>JSON.parse(fs.readFileSync(R+'/legends/'+f,'utf8')));
const idx=JSON.parse(fs.readFileSync(R+'/legends/index.json','utf8'));ok('index.json에 세 팩',packs.every(p=>true)&&['p27-parody-tropes.json','p28-campus-parody.json','p29-genre-parody.json'].every(f=>idx.packs.includes(f)));
const ids=new Set([].concat(...packs.map(p=>p.legends.map(l=>l.id))));
ok('퀘스트 26개가 모두 팩에 있음',P.PD.length===26&&P.PD.every(i=>ids.has(i))&&ids.size===26,[...ids].filter(i=>!P.PD.includes(i)).join(','));
ok('모든 퀘스트에 NPC 반응',P.PD.every(i=>P.REACT[i]&&P.REACT[i].length));
const chat=packs.reduce((n,p)=>n+p.chatter.reduce((m,c)=>m+c.lines.length,0),0);ok('잡담 60줄 이상 ('+chat+')',chat>=60);
ok('로딩 문구, 칭호, 내레이션',st.gags>=15&&st.tips>=5&&st.titles===3&&st.narration>=10,JSON.stringify(st));
const cos=fs.readFileSync(R+'/cosmetics.js','utf8');const q=(cos.match(/quest:"(pd_[a-z0-9]+)"/g)||[]).map(x=>x.slice(7,-1));
ok('꾸미기 4가지가 패러디 퀘스트로 열림',q.length===4&&q.every(i=>ids.has(i)),q.join(','));
const all=JSON.stringify(packs)+fs.readFileSync(R+'/parody.js','utf8');ok('가운뎃점 없음',all.indexOf('·')<0);
for(const r of res)console.log(r.join('  '));const f=res.filter(r=>r[0]==='FAIL').length;console.log(f?f+' FAIL':'ALL PASS');process.exit(f?1:0);
