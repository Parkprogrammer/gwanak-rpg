const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.route(/kakao|daumcdn/,r=>r.abort());
await p.goto('https://map.snu.ac.kr/web/main.action',{timeout:60000}).catch(e=>console.log(e.message));
await p.waitForTimeout(2000);
const out={};
const words=process.argv.slice(2).length?process.argv.slice(2):JSON.parse(fs.readFileSync('snu/bldgs.json'));
for(const w of words){
  const resP=p.waitForResponse(r=>r.url().includes('/api/search.action'),{timeout:15000}).catch(()=>null);
  await p.fill('#search_word',(w.startsWith('=')?w.slice(1):w+'동')).catch(()=>{});
  await p.evaluate(()=>{try{searchWord()}catch(e){}});
  const r=await resP; if(r){try{out[w]=await r.json()}catch(e){out[w]={err:String(e)}}}
  await p.waitForTimeout(300);
}
fs.writeFileSync(''+(process.env.OUT||'snu/mapsearch.json')+'',JSON.stringify(out));
console.log(Object.keys(out).length);console.log(JSON.stringify(out[words[0]]).slice(0,1500));
await b.close();})();
