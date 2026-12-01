// Bake the engineering finish swatches. Number signs use the device font at runtime.
// Run with Playwright, sharp, and Chromium (or set CHROME to an installed binary).
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");
const sharp = require("sharp");
const root = path.resolve(__dirname, "..");

function drawSwatches(S){
  const canvas=document.createElement("canvas");
  canvas.width=S;
  canvas.height=3*S/4;
  const g=canvas.getContext("2d"), C=S/4;
  let sd=77;
  const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  const TR={W:0,ROOF:1,GRASS:2,DARK:3,WOOD:4,RUBBLE:5,PAVE:6,GIWA:7,RED:8,SOLAR:9,SILVER:10,TEAL:11};
  const tiles=[],cell=(r,paint)=>tiles.push([r,paint]);
  const speck=(n,a)=>{for(let i=0;i<n;i++){const v=rnd()<0.5?40:250;g.fillStyle=`rgba(${v},${v},${v},${a*(0.4+rnd())})`;g.fillRect(rnd()*C,rnd()*C,1+rnd()*2,1+rnd()*2);}};
  cell(TR.W,()=>{g.fillStyle="#ecebe6";g.fillRect(0,0,C,C);speck(C*C/30,0.05);});
  cell(TR.ROOF,()=>{g.fillStyle="#9fa09b";g.fillRect(0,0,C,C);speck(C*C/8,0.09);g.fillStyle="rgba(0,0,0,0.08)";for(let i=0;i<C;i+=C/8)g.fillRect(0,i,C,1);});
  cell(TR.GRASS,()=>{g.fillStyle="#5c7a3e";g.fillRect(0,0,C,C);for(let i=0;i<C*C/12;i++){g.fillStyle=`rgba(${50+rnd()*60|0},${90+rnd()*70|0},${30+rnd()*30|0},0.6)`;g.fillRect(rnd()*C,rnd()*C,1+rnd()*2,2+rnd()*3);}});
  cell(TR.DARK,()=>{g.fillStyle="#2e3337";g.fillRect(0,0,C,C);speck(C*C/40,0.05);});
  cell(TR.WOOD,()=>{g.fillStyle="#a8784a";g.fillRect(0,0,C,C);for(let i=0;i<C;i+=2){g.fillStyle=`rgba(${70+rnd()*40|0},${40+rnd()*20|0},20,${0.1+rnd()*0.15})`;g.fillRect(0,i,C,1);}});
  cell(TR.RUBBLE,()=>{g.fillStyle="#4b4740";g.fillRect(0,0,C,C);// 막돌 쌓기: 불규칙한 다각형 돌
    for(let i=0;i<70;i++){const x=rnd()*C,y=rnd()*C,r=C*(0.05+rnd()*0.06);const k=0.75+rnd()*0.4;g.fillStyle=`rgb(${150*k|0},${142*k|0},${128*k|0})`;g.beginPath();const n=5+(rnd()*3|0);
      for(let j=0;j<n;j++){const a=j/n*6.283+rnd()*0.5,rr=r*(0.7+rnd()*0.5);g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.8);}g.closePath();g.fill();g.fillStyle="rgba(0,0,0,0.25)";g.fillRect(x-r*0.6,y+r*0.5,r*1.2,2);}
    for(let i=0;i<120;i++){g.fillStyle=`rgba(${60+rnd()*40|0},${90+rnd()*40|0},${40},0.35)`;g.fillRect(rnd()*C,rnd()*C,2+rnd()*4,1+rnd()*3);}});
  cell(TR.PAVE,()=>{// 2m 판: 0.5m 베이지 판석 4 x 4, 가장자리 적갈색 띠
    g.fillStyle="#8a5a46";g.fillRect(0,0,C,C);const s=C/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const k=0.9+rnd()*0.15;const edge=i===0||j===0;
      g.fillStyle=edge?`rgb(${150*k|0},${92*k|0},${72*k|0})`:`rgb(${206*k|0},${192*k|0},${168*k|0})`;g.fillRect(i*s+1.5,j*s+1.5,s-3,s-3);}speck(C*C/20,0.06);});
  cell(TR.GIWA,()=>{g.fillStyle="#3c3f42";g.fillRect(0,0,C,C);for(let x=0;x<C;x+=C/10){g.fillStyle="#55595d";g.fillRect(x,0,C/20,C);g.fillStyle="rgba(0,0,0,0.35)";g.fillRect(x+C/20,0,2,C);}
    for(let y=0;y<C;y+=C/8){g.fillStyle="rgba(0,0,0,0.2)";g.fillRect(0,y,C,2);}});
  cell(TR.RED,()=>{g.fillStyle="#8a3d2a";g.fillRect(0,0,C,C);for(let i=0;i<C;i+=3){g.fillStyle=`rgba(40,10,5,${rnd()*0.15})`;g.fillRect(i,0,1,C);}});
  cell(TR.SOLAR,()=>{g.fillStyle="#1d2a44";g.fillRect(0,0,C,C);g.fillStyle="#9aa6b8";for(let i=0;i<=6;i++){g.fillRect(i*C/6-1,0,2,C);g.fillRect(0,i*C/6-1,C,2);}
    const gd=g.createLinearGradient(0,0,C,C);gd.addColorStop(0,"rgba(255,255,255,0.18)");gd.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gd;g.fillRect(0,0,C,C);});
  cell(TR.SILVER,()=>{const gd=g.createLinearGradient(0,0,0,C);gd.addColorStop(0,"#f2f4f6");gd.addColorStop(1,"#b5bcc3");g.fillStyle=gd;g.fillRect(0,0,C,C);g.fillStyle="rgba(0,0,0,0.12)";for(let x=0;x<C;x+=C/12)g.fillRect(x,0,1.5,C);});
  cell(TR.TEAL,()=>{g.fillStyle="#3f8f86";g.fillRect(0,0,C,C);g.fillStyle="rgba(255,255,255,0.12)";for(let x=0;x<C;x+=C/10)g.fillRect(x,0,2,C);});
  for(const [r,paint] of tiles){
    const x=(r&3)*C,y=(r>>2)*C;
    g.save();g.beginPath();g.rect(x,y,C,C);g.clip();g.translate(x,y);paint();g.restore();
  }
  return canvas.toDataURL();
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await browser.newPage();
    for(const width of [1024,256]){
      const url=await page.evaluate(drawSwatches,width);
      const png=Buffer.from(url.split(",")[1],"base64");
      const suffix=width===256?"-small":"";
      await sharp(png).webp({lossless:true,effort:6}).toFile(path.join(root,"tex","engineering-finishes"+suffix+".webp"));
      if(width===256){
        const tiny=await sharp(png).resize({width:64}).webp({quality:90}).toBuffer();
        const zone=path.join(root,"zone-eng.js"),source=await fs.readFile(zone,"utf8");
        const pattern=/^const fallbackFinishes="[^"]*";$/m;
        if(!pattern.test(source))throw Error("Missing fallbackFinishes in zone-eng.js");
        const result=source.replace(pattern,'const fallbackFinishes="data:image/webp;base64,'+tiny.toString("base64")+'";');
        if(result!==source)await fs.writeFile(zone,result);
      }
    }
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
