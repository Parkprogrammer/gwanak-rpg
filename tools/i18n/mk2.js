// node mk2.js <startTier> <chunk> <file1,file2,...>  : 아직 번역 안 된 키를 파일 순서대로 묶어 tierN.json/txt 여러 개로
const fs=require("fs");global.window={};require(require("path").join(__dirname,"../../i18n-en.js"));const D=window.I18N_EN;
let [start,chunk,files]=process.argv.slice(2);start=+start;chunk=+chunk;const order=files.split(",");
const done=new Set();for(const f of fs.readdirSync(".").filter(f=>/^tier\d+\.json$/.test(f)&&+f.match(/\d+/)[0]<start))JSON.parse(fs.readFileSync(f)).forEach(k=>done.add(k));
const a=require(require("path").join(__dirname,"strings3.json"));
const ok=k=>{if(k.indexOf("{s}")<0)return true;const lit=k.replace(/\{s\}|\{#\}/g,"");return (lit.match(/[가-힣]/g)||[]).length>=3&&!/[{};=]|=>|\$\{/.test(lit);};
let keys=[];for(const f of order)keys=keys.concat(a.filter(e=>e.files[0]===f&&!(e.k in D)&&!done.has(e.k)&&ok(e.k)).map(e=>e.k));
let t=start;for(let i=0;i<keys.length;i+=chunk,t++){const k=keys.slice(i,i+chunk);fs.writeFileSync("tier"+t+".json",JSON.stringify(k));fs.writeFileSync("tier"+t+".txt",k.map((s,j)=>j+"\t"+s.replace(/\t/g," ").replace(/\n/g,"⏎")).join("\n"));console.log(t,k.length,k.reduce((s,x)=>s+x.length,0));}
