// node mkbatch.js <name> <file1,file2,...>  -> <name>.json + <name>.txt (untranslated keys whose first file is in the list)
const fs=require("fs");global.window={};require("../gwanak-rpg/i18n-en.js");const D=window.I18N_EN;
const [name,files]=process.argv.slice(2);const set=new Set(files.split(","));
const a=require("./strings3.json");const done=new Set();
for(const f of fs.readdirSync(".").filter(f=>/^tier\d+\.json$/.test(f)))JSON.parse(fs.readFileSync(f)).forEach(k=>done.add(k));
const keys=a.filter(e=>!(e.k in D)&&!done.has(e.k)&&set.has(e.files[0])).map(e=>e.k);
fs.writeFileSync(name+".json",JSON.stringify(keys));
fs.writeFileSync(name+".txt",keys.map((k,i)=>i+"\t"+k.replace(/\t/g," ")).join("\n"));
console.log(keys.length,keys.reduce((s,k)=>s+k.length,0));
