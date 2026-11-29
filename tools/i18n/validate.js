// node validate.js 25 26 ... : 키와 값의 {#}/{s} 개수 비교
const fs=require("fs");
for(const t of process.argv.slice(2)){const K=JSON.parse(fs.readFileSync("tier"+t+".json"));const L=fs.readFileSync("en-tier"+t+".tsv","utf8").split("\n").filter(Boolean);
const seen=new Set();for(const l of L){const i=l.indexOf("\t");const id=+l.slice(0,i),v=l.slice(i+1);seen.add(id);const k=K[id];if(k==null){console.log(t,id,"no key");continue;}
const c=(s,r)=>(s.match(r)||[]).length;if(/\{\d\}/.test(v))continue;
const kn=c(k,/\{#\}/g),ks=c(k,/\{s\}/g),vn=c(v,/\{#\}/g),vs=c(v,/\{s\}/g);if(kn!==vn||ks!==vs)console.log(t,id,`#${kn}/${vn} s${ks}/${vs}`,k.slice(0,50),"|",v.slice(0,50));}
const miss=K.map((_,i)=>i).filter(i=>!seen.has(i));if(miss.length)console.log(t,"untranslated ids",miss.join(","));}
