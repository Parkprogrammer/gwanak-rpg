// node mkbatch.js <name> <file1,file2,...>  -> <name>.json + <name>.txt (untranslated keys whose first file is in the list)
// 먼저: node tools/i18n/extract.js . tools/i18n/strings.json
const fs=require("fs");global.window={};require(require("path").join(__dirname,"../../i18n-en.js"));const D=window.I18N_EN;
const [name,files]=process.argv.slice(2);const set=new Set(files.split(","));
const a=JSON.parse(fs.readFileSync(require("path").join(__dirname,"strings.json"),"utf8"));const done=new Set();
for(const f of fs.readdirSync(__dirname).filter(f=>/^tier\d+\.json$/.test(f)))JSON.parse(fs.readFileSync(require("path").join(__dirname,f))).forEach(k=>done.add(k));
const keys=a.filter(e=>!(e.k in D)&&!done.has(e.k)&&set.has(e.files[0])).map(e=>e.k);
fs.writeFileSync(require("path").join(__dirname,name)+".json",JSON.stringify(keys));
fs.writeFileSync(require("path").join(__dirname,name)+".txt",keys.map((k,i)=>i+"\t"+k.replace(/\t/g," ")).join("\n"));
console.log(keys.length,keys.reduce((s,k)=>s+k.length,0));
