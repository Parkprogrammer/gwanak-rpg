// icons.js 의 그림을 icons/<id>.svg 와 한 장짜리 견본 icons/sheet.svg 로 뽑는다.
// 사용: node tools/icons/export.js   (견본 PNG: rsvg-convert -w 1200 icons/sheet.svg -o docs/icons-sheet.png)
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../..');
const ctx={window:{},location:{search:'?icons=0'},document:{readyState:'complete',createElement:()=>({}),head:{appendChild(){}},getElementById:()=>null},setTimeout(){},addEventListener(){},console};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(ROOT,'icons.js'),'utf8'),ctx);
const I=ctx.Icons,out=path.join(ROOT,'icons');fs.mkdirSync(out,{recursive:true});
const ids=I.list();for(const id of ids)fs.writeFileSync(path.join(out,id+'.svg'),I.svg(id)+'\n');
const COLS=12,CELL=96;const rows=Math.ceil(ids.length/COLS);
let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${COLS*CELL}" height="${rows*CELL}" viewBox="0 0 ${COLS*CELL} ${rows*CELL}"><rect width="100%" height="100%" fill="#f6f1e4"/>`;
ids.forEach((id,i)=>{const x=(i%COLS)*CELL,y=Math.floor(i/COLS)*CELL;const inner=I.svg(id).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  s+=`<g transform="translate(${x+16} ${y+4})"><svg width="64" height="64" viewBox="0 0 64 64">${inner}</svg></g><text x="${x+CELL/2}" y="${y+86}" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#555">${id}</text>`;});
fs.writeFileSync(path.join(out,'sheet.svg'),s+'</svg>\n');console.log('icons:',ids.length);
