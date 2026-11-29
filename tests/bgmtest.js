// 배경 음악 점검: 분위기마다 OfflineAudioContext로 렌더해 RMS, 피크(클리핑 없음)를 본다. WAV=1이면 15초 미리듣기 wav를 출력 폴더에 저장
// 사용: node tests/run.js tests/bgmtest.js /tmp/bgm-out
const pw=require('playwright'),fs=require('fs'),path=require('path');
const out=process.argv[3]||'/tmp/bgm-out';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage();
  p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('console',m.text());});
await p.setContent('<!doctype html><html><body></body></html>');
  await p.addScriptTag({url:'http://game.local/audio.js'});
  const moods=await p.evaluate(()=>__audio.moods);let bad=0;
  const sec=+(process.env.SEC||10),wav=!!process.env.WAV;
  for(const m of moods){const r=await p.evaluate(async([m,sec,wav])=>{const t0=performance.now();const r=await __audio.renderMood(m,sec,11,null,2);const ms=performance.now()-t0;let b64=null;
      if(wav){const B=r.buffer,n=B.length,ch=B.numberOfChannels,dv=new DataView(new ArrayBuffer(44+n*ch*2));const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i));};
        ws(0,'RIFF');dv.setUint32(4,36+n*ch*2,true);ws(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,ch,true);dv.setUint32(24,B.sampleRate,true);dv.setUint32(28,B.sampleRate*ch*2,true);dv.setUint16(32,ch*2,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*ch*2,true);
        const C=[...Array(ch)].map((_,c)=>B.getChannelData(c));let o=44;for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const v=Math.max(-1,Math.min(1,C[c][i]));dv.setInt16(o,v*32767,true);o+=2;}
        const u=new Uint8Array(dv.buffer);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));b64=btoa(s);}
      return {rms:r.rms,peak:r.peak,ms,b64};},[m,sec,wav]);
    const db=x=>(20*Math.log10(Math.max(1e-9,x))).toFixed(1);const ok=r.peak<0.99&&r.rms>0.01;if(!ok)bad++;
    console.log(`${ok?'OK ':'BAD'} ${m.padEnd(8)} rms ${db(r.rms)} dB  peak ${db(r.peak)} dB  render ${Math.round(r.ms)}ms`);
    if(r.b64)fs.writeFileSync(path.join(out,m+'.wav'),Buffer.from(r.b64,'base64'));}
  await b.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);})();
