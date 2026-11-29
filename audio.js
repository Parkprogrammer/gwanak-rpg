/* 관악 오픈월드 사운드 (audio.js)
   모든 소리는 Web Audio로 즉석 합성합니다. 외부 음원 파일이 없어 저작권 문제도 없습니다.
   게임 본체(index.html)는 건드리지 않고 window.__g 상태를 매 프레임 읽어서 반응합니다.
   - 버스: master → (music, sfx, amb) 각각 볼륨
   - 음악: 시간대(아침/낮/저녁/밤)와 부수기 모드에 따라 바뀌는 생성 음악(직접 작곡한 진행 + 무작위 선율)
   - 환경음: 바람(고도), 새(낮), 풀벌레(밤), 사람 웅성거림(주변 NPC 수), 셔틀 엔진, 문 소리
   - 효과음: 발소리, 버튼, 카드 열고 닫기, 알림 종류별 소리, 부수기 타격
   - 함께하기(__net): 공동 보스 근처면 전투 음악(boss, 체력 35% 아래면 더 빠르고 높게)으로 크로스페이드,
     보스 출현 뿔나팔, 격파 팡파레, 사라짐, 번개 모임 알림음, 채팅 알림음(S.chatSnd로 끔)
   - 음악은 분위기마다 따로 재생기(player)를 두고, 바뀔 때 옛 재생기를 줄이며 새 것을 키운다(크로스페이드)
   외부에서 쓰는 API: window.__audio = {S, set(key,value), play(name), smash(w), unlock(), mood, net} */
(()=>{
const LS="gwanak.audio.v1";
const S=Object.assign({master:0.8,music:0.45,sfx:0.8,amb:0.7,mute:false,chatSnd:true},(()=>{try{return JSON.parse(localStorage.getItem(LS)||"{}")}catch(e){return {}}})());
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}};
let ctx=null,out,bus={},noiseBuf,muffle,lastT=0;
const R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mtof=m=>440*Math.pow(2,(m-69)/12);

function init(){
  if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{ctx=new AC();}catch(e){return;}
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
  out=ctx.createGain();out.connect(comp);
  muffle=ctx.createBiquadFilter();muffle.type="lowpass";muffle.frequency.value=18000;muffle.connect(out);// 건물 안에 들어가면 바깥 소리가 먹먹해진다
  for(const k of ["music","sfx","amb"]){bus[k]=ctx.createGain();bus[k].connect(k==="sfx"?out:muffle);}
  // 2초 분량 흰 소음과 분홍 소음
  const n=ctx.sampleRate*2;noiseBuf=ctx.createBuffer(1,n,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=R()*2-1;
  applyVol();startAmbient();startMusic();requestAnimationFrame(tick);
}
function applyVol(){if(!ctx)return;const t=ctx.currentTime;out.gain.setTargetAtTime(S.mute?0:S.master,t,0.05);for(const k in bus)bus[k].gain.setTargetAtTime(S[k],t,0.05);}
function unlock(){init();if(ctx&&ctx.state!=="running")ctx.resume().catch(()=>{});}
addEventListener("pointerdown",unlock,{capture:true});addEventListener("keydown",unlock,{capture:true});
document.addEventListener("visibilitychange",()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume();});

/* ───── 기본 소리 재료 ───── */
function env(g,t,a,peak,dec,sus=0.0001){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002),t+a);g.gain.exponentialRampToValueAtTime(sus,t+a+dec);}
function tone(f,dur,o={}){if(!ctx)return;const t=o.t||ctx.currentTime;const osc=ctx.createOscillator();osc.type=o.type||"sine";osc.frequency.setValueAtTime(f,t);
  if(o.slide)osc.frequency.exponentialRampToValueAtTime(o.slide,t+dur);if(o.detune)osc.detune.value=o.detune;
  const g=ctx.createGain();env(g,t,o.a||0.005,o.v||0.2,dur);let last=g;osc.connect(g);
  if(o.lp){const f2=ctx.createBiquadFilter();f2.type="lowpass";f2.frequency.value=o.lp;g.connect(f2);last=f2;}
  if(o.pan!==undefined&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=o.pan;last.connect(p);last=p;}
  last.connect(o.bus||bus.sfx);osc.start(t);osc.stop(t+(o.a||0.005)+dur+0.05);return osc;}
function noise(dur,o={}){if(!ctx)return;const t=o.t||ctx.currentTime;const s=ctx.createBufferSource();s.buffer=noiseBuf;s.playbackRate.value=o.rate||1;
  const f=ctx.createBiquadFilter();f.type=o.ft||"bandpass";f.frequency.setValueAtTime(o.f||1000,t);if(o.fs)f.frequency.exponentialRampToValueAtTime(o.fs,t+dur);f.Q.value=o.q||1;
  const g=ctx.createGain();env(g,t,o.a||0.003,o.v||0.2,dur);s.connect(f);f.connect(g);let last=g;
  if(o.pan!==undefined&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=o.pan;g.connect(p);last=p;}
  last.connect(o.bus||bus.sfx);s.start(t,R()*1.5);s.stop(t+(o.a||0.003)+dur+0.05);}

/* ───── 효과음 모음 ───── */
const SFX={
  click(){tone(1350,0.045,{type:"triangle",v:0.07});},
  open(){const t=ctx.currentTime;tone(660,0.12,{type:"triangle",v:0.09,t});tone(990,0.16,{type:"triangle",v:0.07,t:t+0.06});},
  close(){const t=ctx.currentTime;tone(880,0.09,{type:"triangle",v:0.06,t});tone(587,0.12,{type:"triangle",v:0.05,t:t+0.05});},
  toast(){const t=ctx.currentTime;tone(1318,0.18,{v:0.06,t});tone(1975,0.25,{v:0.04,t:t+0.07});},
  good(){const t=ctx.currentTime;[72,76,79,84].forEach((m,i)=>tone(mtof(m),0.35,{type:"triangle",v:0.08,t:t+i*0.07}));tone(mtof(91),0.6,{v:0.03,t:t+0.28});},
  badge(){const t=ctx.currentTime;[67,72,76,79,84,88].forEach((m,i)=>tone(mtof(m),0.5,{type:"square",v:0.035,lp:2600,t:t+i*0.06}));[84,88,91].forEach(m=>tone(mtof(m),1.1,{type:"triangle",v:0.04,t:t+0.38}));},
  bad(){const t=ctx.currentTime;tone(330,0.25,{type:"sawtooth",v:0.05,lp:900,t});tone(247,0.45,{type:"sawtooth",v:0.05,lp:700,t:t+0.16});},
  bell(){// 수업 종: 네 음 차임
    const t=ctx.currentTime;[76,72,74,67].forEach((m,i)=>{tone(mtof(m),1.4,{v:0.07,t:t+i*0.42});tone(mtof(m+12),0.7,{v:0.02,t:t+i*0.42});});},
  eat(){const t=ctx.currentTime;for(let i=0;i<3;i++)noise(0.07,{f:2400,q:2,v:0.12,t:t+i*0.13});tone(523,0.2,{type:"triangle",v:0.05,t:t+0.42});tone(784,0.3,{type:"triangle",v:0.05,t:t+0.5});},
  coin(){const t=ctx.currentTime;tone(1568,0.08,{type:"square",v:0.03,lp:3000,t});tone(2093,0.25,{type:"square",v:0.03,lp:3000,t:t+0.07});},
  rumor(){const t=ctx.currentTime;for(let i=0;i<4;i++)noise(0.06,{f:3500+i*300,q:6,v:0.04,t:t+i*0.05});},
  sleep(){const t=ctx.currentTime;[72,67,64,60].forEach((m,i)=>tone(mtof(m),0.8,{type:"sine",v:0.06,t:t+i*0.25}));},
  meow(){const t=ctx.currentTime;const o=tone(700,0.45,{type:"sawtooth",v:0.05,lp:1800,a:0.04,t});if(o){o.frequency.setValueAtTime(600,t);o.frequency.linearRampToValueAtTime(950,t+0.15);o.frequency.linearRampToValueAtTime(520,t+0.45);}},
  door(){noise(0.35,{ft:"lowpass",f:500,v:0.18});tone(90,0.2,{v:0.12});},
  busDoor(pan=0,v=1){const t=ctx.currentTime;noise(0.55,{ft:"highpass",f:2800,v:0.12*v,a:0.02,pan,bus:bus.amb,t});tone(mtof(81),0.6,{v:0.06*v,pan,t:t+0.5,bus:bus.amb});tone(mtof(77),0.9,{v:0.06*v,pan,t:t+0.85,bus:bus.amb});},
  stamp(){// 도장 쾅: 낮은 쿵 + 종이 소리 + 짧은 축하음
    const t=ctx.currentTime;tone(120,0.18,{v:0.3,slide:55,t});noise(0.12,{ft:"lowpass",f:700,v:0.35,t});noise(0.2,{f:2800,q:0.8,v:0.06,t:t+0.03});[79,84].forEach((m,i)=>tone(mtof(m),0.4,{type:"triangle",v:0.05,t:t+0.18+i*0.08}));},
  shutter(){// 카메라 셔터: 두 번 딸깍 + 짧은 바람
    const t=ctx.currentTime;noise(0.025,{ft:"highpass",f:3000,v:0.3,t});noise(0.06,{f:1200,q:2,v:0.12,t:t+0.01});noise(0.03,{ft:"highpass",f:2500,v:0.25,t:t+0.09});},
  smashMode(){const t=ctx.currentTime;tone(110,0.5,{type:"sawtooth",v:0.12,lp:600,slide:55,t});noise(0.6,{ft:"lowpass",f:900,fs:120,v:0.25,t});},
  /* ── 함께하기 ── */
  chat(){// 말풍선 톡: 짧고 부드러운 두 음 (자주 와도 거슬리지 않게 작게)
    const t=ctx.currentTime;tone(mtof(84),0.07,{v:0.035,t});tone(mtof(91),0.12,{v:0.03,t:t+0.06});},
  hit(){// 공동 보스 타격: 둔탁한 쿵 + 짧은 금속 딱 (음높이를 조금씩 바꿔 연타가 단조롭지 않게)
    const t=ctx.currentTime,j=0.9+R()*0.25;tone(170*j,0.16,{v:0.22,slide:55,t});noise(0.1,{ft:"lowpass",f:1100*j,v:0.3,t});noise(0.05,{f:3800*j,q:4,v:0.07,t:t+0.01});tone(1900*j,0.08,{type:"square",v:0.015,lp:3500,t:t+0.01});},
  bossAppear(){// 뿔나팔: 낮은 증4도 두 음 + 징
    const t=ctx.currentTime;[[38,0],[44,0.42],[38,0.84]].forEach(([m,d])=>{tone(mtof(m),0.7,{type:"sawtooth",v:0.09,lp:700,a:0.06,t:t+d});tone(mtof(m+12),0.6,{type:"sawtooth",v:0.04,lp:900,a:0.08,t:t+d});});
    noise(2.4,{ft:"lowpass",f:420,fs:120,v:0.22,a:0.02,t:t+0.02});tone(mtof(50),2.2,{v:0.05,t:t+0.02});tone(mtof(57)*1.01,2,{v:0.03,t:t+0.04});},
  fanfare(){// 공동 보스 격파 팡파레: 금관 상승 + 큰 화음 + 작은북 롤
    const t=ctx.currentTime;const br=(m,d,dur,v)=>{tone(mtof(m),dur,{type:"sawtooth",v,lp:2400,a:0.02,t:t+d});tone(mtof(m),dur,{type:"square",v:v*0.5,lp:1800,a:0.02,detune:8,t:t+d});};
    [[67,0,0.16],[67,0.17,0.16],[67,0.34,0.16],[72,0.52,0.5]].forEach(([m,d,l])=>br(m,d,l,0.05));[76,79].forEach((m,i)=>br(m,1.02+i*0.17,0.18,0.045));
    [72,76,79,84].forEach(m=>br(m,1.4,1.5,0.035));tone(mtof(48),1.6,{type:"triangle",v:0.14,t:t+1.4});
    for(let i=0;i<14;i++)noise(0.05,{f:2200,q:0.8,v:0.04+i*0.005,t:t+0.7+i*0.05});noise(0.5,{ft:"highpass",f:5000,v:0.08,t:t+1.4});},
  bossGone(){const t=ctx.currentTime;[69,65,62].forEach((m,i)=>tone(mtof(m),0.5,{type:"triangle",v:0.06,t:t+i*0.2}));noise(0.8,{ft:"lowpass",f:400,fs:100,v:0.08,t:t+0.4});},
  meetup(){// 번개 모임: 반짝이는 띠리링 + 번개 지직
    const t=ctx.currentTime;noise(0.18,{ft:"highpass",f:3500,v:0.12,t});noise(0.08,{ft:"highpass",f:6000,v:0.08,t:t+0.12});
    [76,81,85,88,93].forEach((m,i)=>tone(mtof(m),0.32,{type:"triangle",v:0.06,t:t+0.12+i*0.07}));tone(mtof(100),0.6,{v:0.02,t:t+0.5});},
  meetupWin(){const t=ctx.currentTime;SFX.good();for(let i=0;i<6;i++)noise(0.04,{f:1600+R()*800,q:1.2,v:0.12,t:t+0.35+i*0.11+R()*0.03});},
  highfive(){const t=ctx.currentTime;noise(0.06,{f:2600,q:0.9,v:0.35,t});noise(0.12,{f:1200,q:0.7,v:0.15,t:t+0.01});tone(mtof(88),0.25,{type:"triangle",v:0.05,t:t+0.08});},
};
const cnt={};let lastBig=0,lastChat=0;
const NETSND={chat:1,bossAppear:1,fanfare:1,bossGone:1,meetup:1,meetupWin:1,highfive:1};
function play(name,...a){if(!ctx||S.mute||!SFX[name])return;
  if(NETSND[name]&&S.chatSnd===false)return;
  const now=performance.now();if(name==="chat"){if(now-lastChat<600||now-lastBig<1500)return;lastChat=now;}else if(NETSND[name])lastBig=now;
  cnt[name]=(cnt[name]||0)+1;try{SFX[name](...a);}catch(e){}}
// 부수기 타격음: 0 뿅망치, 1 폭죽, 2 식판, 3 지진
function smash(w){if(!ctx||S.mute)return;const t=ctx.currentTime;
  if(w===0){tone(900,0.08,{type:"square",v:0.08,lp:3000,slide:300,t});noise(0.12,{f:1800,q:1.5,v:0.2,t});}
  else if(w===1){noise(0.05,{ft:"highpass",f:4000,v:0.25,t});noise(0.45,{f:1400,fs:400,q:0.8,v:0.35,t:t+0.02});for(let i=0;i<6;i++)noise(0.04,{ft:"highpass",f:5000,v:0.08,t:t+0.12+R()*0.5});}
  else if(w===2){tone(1600,0.12,{type:"triangle",v:0.08,slide:2600,t});noise(0.35,{ft:"lowpass",f:1600,fs:300,v:0.4,t:t+0.03});tone(2400,0.4,{type:"triangle",v:0.05,t:t+0.05});}
  else{tone(45,1.6,{v:0.45,a:0.05,t});noise(1.5,{ft:"lowpass",f:260,fs:60,v:0.6,a:0.06,t});for(let i=0;i<10;i++)noise(0.15,{f:600+R()*900,q:2,v:0.12,t:t+0.2+R()*1.2});}
  // 공통: 잔해가 떨어지는 소리
  for(let i=0;i<3+w;i++)noise(0.08,{f:900+R()*2500,q:3,v:0.06,t:t+0.15+R()*0.6});}

/* ───── 환경음 ───── */
let amb={};
function loopNoise(ft,f,q){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=ft;fl.frequency.value=f;fl.Q.value=q||0.7;const g=ctx.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(bus.amb);s.start();return {s,fl,g};}
function startAmbient(){
  amb.wind=loopNoise("lowpass",380,0.6);
  amb.crowd=loopNoise("bandpass",650,0.9);
  // 셔틀 엔진: 낮은 톱니파 두 개를 저역 통과
  const e=ctx.createGain();e.gain.value=0;const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=260;
  const pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
  const o1=ctx.createOscillator(),o2=ctx.createOscillator();o1.type="sawtooth";o2.type="sawtooth";o1.frequency.value=48;o2.frequency.value=72.5;
  o1.connect(lp);o2.connect(lp);lp.connect(e);if(pan){e.connect(pan);pan.connect(bus.amb);}else e.connect(bus.amb);o1.start();o2.start();
  amb.engine={g:e,o1,o2,lp,pan};
}
let birdT=0,crT=0,voiceT=0,stepAcc=0,lastPos=null,stepFoot=0,prevWait=new Map(),prev={};
function chirp(pan,v){const t=ctx.currentTime;const n=2+Math.floor(R()*5),base=2600+R()*2200;
  for(let i=0;i<n;i++){const t0=t+i*(0.08+R()*0.06);const o=ctx.createOscillator();o.type="sine";const f0=base*(0.85+R()*0.3);o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f0*(R()<0.5?1.35:0.7),t0+0.06);
    const g=ctx.createGain();env(g,t0,0.004,v,0.07);o.connect(g);let l=g;if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);l=p;}l.connect(bus.amb);o.start(t0);o.stop(t0+0.1);}}
function cricket(pan,v){const t=ctx.currentTime;const f=4200+R()*600;for(let i=0;i<3+Math.floor(R()*3);i++){tone(f,0.035,{v,t:t+i*0.06,pan,bus:bus.amb});}}
function step(run,surf,v){cnt.step=(cnt.step||0)+1;const t=ctx.currentTime;stepFoot^=1;const f=surf==="grass"?520:surf==="stairs"?1100:1500;
  noise(run?0.06:0.05,{f:f*(0.85+R()*0.3)*(stepFoot?1:0.92),q:surf==="grass"?0.7:1.6,v:(run?0.16:0.11)*v,t});
  if(surf!=="grass")tone(110+R()*30,0.04,{v:0.05*v,t});}

// 화면 오른쪽 방향(-1~1)
function panOf(g,x,z){const c=g.camera;if(!c)return 0;const e=c.matrixWorld.elements;const rx=e[0],rz=e[2];const dx=x-c.position.x,dz=z-c.position.z;const L=Math.hypot(dx,dz)||1;return clamp((dx*rx+dz*rz)/L,-1,1)*0.8;}

/* ───── 음악: 직접 만든 코드 진행 위에 선율을 즉석으로 붙인다 ───── */
const MOODS={
  morning:{bpm:84,prog:[[60,64,67,71],[57,60,64,67],[65,69,72,76],[67,71,74,77]],scale:[60,62,64,67,69,72,74,76,79],drums:0,mel:0.5,pad:"triangle"},
  day:{bpm:92,prog:[[65,69,72,76],[64,67,71,74],[62,65,69,72],[60,64,67,71]],scale:[60,62,64,67,69,72,74,76],drums:1,mel:0.42,pad:"triangle"},
  dusk:{bpm:78,prog:[[57,60,64,67],[53,57,60,64],[50,53,57,60],[52,56,59,62]],scale:[57,60,62,64,67,69,72,74],drums:1,mel:0.35,pad:"sine"},
  night:{bpm:66,prog:[[57,60,64,71],[53,57,64,67],[50,57,60,65],[52,59,62,68]],scale:[57,60,62,64,69,71,72,76],drums:0,mel:0.25,pad:"sine"},
  smash:{bpm:138,prog:[[52,55,59],[48,52,55],[50,53,57],[47,50,54]],scale:[64,67,69,71,74,76],drums:2,mel:0.55,pad:"sawtooth"},
  // 공동 보스: D 프리지안(반음 위 E♭이 긴장), 8분음 베이스 오스티나토, 3-3-2 북, 마디 첫 박 금관
  boss:{bpm:146,prog:[[50,53,57],[51,55,58],[50,53,57],[48,52,55],[50,53,57],[51,55,58],[46,50,53],[49,52,56]],scale:[62,63,65,67,69,70,72,74],drums:3,mel:0.6,pad:"sawtooth"},
};
const FADE={boss:2.2,smash:0.7};
let mood="day",musicGain=null,lpMusic=null,players=[],bossHot=false;
function mkPlayer(m,fade){const g=ctx.createGain();const t=ctx.currentTime;g.connect(musicGain);
  if(fade){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(1,t+fade);}else g.gain.value=1;
  return {mood:m,g,nextNote:t+0.1,stepN:0,motif:null,dying:0};}
function startMusic(){musicGain=ctx.createGain();musicGain.gain.value=1;lpMusic=ctx.createBiquadFilter();lpMusic.type="lowpass";lpMusic.frequency.value=9000;musicGain.connect(lpMusic);lpMusic.connect(bus.music);players=[mkPlayer(mood,0)];players[0].nextNote=ctx.currentTime+0.3;setInterval(schedule,40);}
function newMotif(M){const m=[];for(let i=0;i<8;i++)m.push(R()<M.mel?M.scale[Math.floor(R()*M.scale.length)]:null);return m;}
function schedule(){if(!ctx||ctx.state!=="running"||S.music<=0.001||S.mute)return;const now=ctx.currentTime;
  players=players.filter(p=>{if(p.dying&&now>p.dying){try{p.g.disconnect();}catch(_){}return false;}return true;});
  for(const p of players)if(!p.dying||now<p.dying-0.3)run(p);}
function osc(type,f,t,peak,a,dec,out,lp,stop){const o=ctx.createOscillator();o.type=type;o.frequency.value=f;const g=ctx.createGain();env(g,t,a,peak,dec);let last=o;
  if(lp){const fl=ctx.createBiquadFilter();fl.type="lowpass";fl.frequency.value=lp;o.connect(fl);last=fl;}last.connect(g);g.connect(out);o.start(t);o.stop(t+(stop||a+dec+0.05));return o;}
function run(p){const M=MOODS[p.mood];if(!M)return;const boss=p.mood==="boss",sm=p.mood==="smash",hard=boss||sm,hot=boss&&bossHot;const e8=60/(M.bpm*(hot?1.08:1))/2;const out=p.g;
  if(p.nextNote<ctx.currentTime-0.2)p.nextNote=ctx.currentTime+0.05;// 멈췄다 다시 켜면 밀린 음을 한꺼번에 내지 않는다
  while(p.nextNote<ctx.currentTime+0.15){const t=p.nextNote,bar=Math.floor(p.stepN/8),i=p.stepN%8,ch=M.prog[bar%M.prog.length];
    if(i===0){if(bar%2===0||!p.motif)p.motif=newMotif(M);
      // 패드
      for(const m of ch){const o=ctx.createOscillator();o.type=M.pad;o.frequency.value=mtof(m);o.detune.value=(R()-0.5)*10;const g=ctx.createGain();const L=e8*8;
        g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(hard?(boss?0.014:0.018):0.03,t+L*0.3);g.gain.linearRampToValueAtTime(0.0001,t+L*1.02);
        const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=hard?(boss?700:900):1400;o.connect(f);f.connect(g);g.connect(out);o.start(t);o.stop(t+L*1.05);}
      // 보스: 마디 첫 박 금관 찌르기(두 마디마다), 네 마디마다 낮은 징
      if(boss&&bar%2===0)for(const m of ch)osc("square",mtof(m+12),t,0.02,0.01,e8*1.3,out,1500);
      if(boss&&bar%4===0)noise(e8*7,{ft:"lowpass",f:300,fs:90,v:0.09,a:0.01,t,bus:out});
    }
    // 베이스
    if(boss){const b=ch[0]-12+(i%2?12:0);osc("sawtooth",mtof(b),t,i%4===0?0.07:0.05,0.005,e8*0.85,out,hot?750:520);}
    else if(i===0||i===4||(sm&&i%2===0)){const b=ch[0]-12;osc(sm?"square":"sine",mtof(b),t,sm?0.05:0.09,0.01,e8*(sm?1.6:3.5),out,400,e8*4);}
    // 선율: 두 마디짜리 동기를 반복하고 가끔 바꾼다
    const mn=p.motif[i];if(mn!==null&&!(bar%4===3&&i>5)){const pm=mn+(bar%4===2&&R()<0.3?(boss?1:2):0)+(hot?12:0);
      osc(hard?"square":"triangle",mtof(pm),t,hard?(boss?0.026:0.03):0.06,0.006,e8*(p.mood==="night"?3:boss?1.2:1.8),out,hard?2200:2800,e8*3.2);}
    // 드럼
    if(M.drums===3){// 보스: 3-3-2 북, 넷째 박 작은북, 네 마디 끝에 톰 굴리기
      if(i===0||i===3||i===6){const o=ctx.createOscillator();o.frequency.setValueAtTime(100,t);o.frequency.exponentialRampToValueAtTime(38,t+0.16);const g=ctx.createGain();env(g,t,0.003,i===0?0.32:0.24,0.24);o.connect(g);g.connect(out);o.start(t);o.stop(t+0.3);}
      if(i===4)noise(0.14,{f:1900,q:0.7,v:0.13,t,bus:out});
      if(hot||i%2===1)noise(0.025,{ft:"highpass",f:7500,v:hot?0.045:0.03,t,bus:out});
      if(bar%4===3&&i>=5)for(let k=0;k<2;k++)osc("sine",[200,170,150,130,115,100][(i-5)*2+k]||100,t+k*e8/2,0.1,0.003,0.12,out);}
    else if(M.drums){const four=M.drums===2;
      if(i===0||i===4||(four&&(i===2||i===6))){const o=ctx.createOscillator();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+0.12);const g=ctx.createGain();env(g,t,0.003,four?0.28:0.16,0.2);o.connect(g);g.connect(out);o.start(t);o.stop(t+0.25);}
      if(i===2||i===6){noise(0.12,{f:1800,q:0.7,v:four?0.12:0.05,t,bus:out});}
      if(four||i%2===1)noise(0.025,{ft:"highpass",f:7000,v:four?0.05:0.025,t,bus:out});}
    p.nextNote+=e8*(boss?1:(i%2===0?1.04:0.96));// 살짝 스윙(보스는 곧게)
    p.stepN++;}}
// 분위기 바꾸기: 옛 재생기는 줄이고 새 재생기를 키운다. 보스는 2.2초, 부수기 0.7초, 시간대는 4초
function setMood(m){if(m===mood||!MOODS[m])return;const old=mood;mood=m;if(!ctx||!musicGain)return;
  const f=FADE[m]||FADE[old]||4,t=ctx.currentTime;
  for(const p of players)if(!p.dying){p.dying=t+f;p.g.gain.cancelScheduledValues(t);p.g.gain.setValueAtTime(Math.max(0.0001,p.g.gain.value),t);p.g.gain.linearRampToValueAtTime(0.0001,t+f);}
  while(players.length>3){const p=players.shift();try{p.g.disconnect();}catch(_){}}
  const np=mkPlayer(m,f);// 새 분위기는 박자 처음부터
  players.push(np);}

/* ───── 함께하기 상태 읽기(__net.boss / __net.meetup) ───── */
let bossId=null,bossNear=false,meetKey=null,netT=0;
function watchNet(g){const N=window.__net;if(!N||!g.P)return;let Bo=null,Me=null;try{Bo=N.boss;Me=N.meetup;}catch(_){return;}const P=g.P;
  if(Bo&&Bo.hp>0){if(Bo.id!==bossId){bossId=Bo.id;play("bossAppear");}
    let near=false;try{const q=N.place&&N.place(Bo.spot);if(q){const d=Math.hypot(q[0]-P.x,q[1]-P.z);near=bossNear?d<170:d<140;}}catch(_){}
    bossNear=near&&!P.inside;bossHot=bossNear&&Bo.max>0&&Bo.hp/Bo.max<0.35;}
  else{if(bossId){let gone=false;try{const ch=N.chat();const lm=ch[ch.length-1];gone=!!(lm&&lm.sys&&/사라졌/.test(lm.m)&&Date.now()-(lm.at||0)<6000);}catch(_){}
      play(gone?"bossGone":"fanfare");bossId=null;}bossNear=false;bossHot=false;}
  const mk=Me&&!Me.done?(Me.id||Me.spot)+"|"+(Me.until||""):null;if(mk&&mk!==meetKey)play("meetup");meetKey=mk;}

/* ───── 게임 상태 읽기 ───── */
let mo=null;
function watchDom(){
  // 알림 종류별 소리
  const T=document.getElementById("toasts");if(T)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){const s=n.textContent||"";
    if(/번개 모임 성공/.test(s))play("meetupWin");else if(/하이파이브!/.test(s))play("highfive");else if(/업적 배지/.test(s))play("badge");else if(/퀘스트 완료/.test(s))play("good");else if(/결석|막혀/.test(s))play("bad");else if(/출석|지각/.test(s))play("bell");
    else if(/원$|−[\d,]+원/.test(s))play("eat");else if(/소문/.test(s))play("rumor");else if(/고양이/.test(s))play("meow");else if(/푹 잤다/.test(s))play("sleep");else if(/붕괴/.test(s)){}else if(/도감/.test(s))play("coin");else play("toast");}}).observe(T,{childList:true});
  const C=document.getElementById("card");if(C){let was=C.hidden;new MutationObserver(()=>{if(C.hidden!==was){was=C.hidden;play(was?"close":"open");}}).observe(C,{attributes:true,attributeFilter:["hidden"]});}
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(b)play("click");},true);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",watchDom);else watchDom();

function tick(now){requestAnimationFrame(tick);const g=window.__g;if(!ctx||!g||!g.P)return;const dt=Math.min(0.1,(now-lastT)/1000||0);lastT=now;const t=ctx.currentTime;const P=g.P;
  const tmin=g.t,h=(tmin%1440)/60,hA=g.hAt?g.hAt(P.x,P.z):0,cd=g.camDist||60;
  // 음악 분위기
  netT-=dt;if(netT<=0){netT=0.5;watchNet(g);}
  setMood(g.SM&&g.SM.on?"smash":bossNear&&S.chatSnd!==false?"boss":h>=5.5&&h<10?"morning":h>=10&&h<17?"day":h>=17&&h<20?"dusk":"night");
  // 건물 안이면 바깥 소리를 먹먹하게
  const inside=!!P.inside;muffle.frequency.setTargetAtTime(inside?700:18000,t,0.2);lpMusic.frequency.setTargetAtTime(inside?2500:9000,t,0.3);
  if(inside!==prev.inside){if(prev.inside!==undefined)play("door");prev.inside=inside;}
  if(!!(g.SM&&g.SM.on)!==prev.smash){prev.smash=!!(g.SM&&g.SM.on);if(prev.smash)play("smashMode");}
  // 바람: 높을수록, 카메라가 멀수록
  const windV=clamp(0.05+(hA+40-40)/250+cd/600,0.04,0.45)*(0.75+0.25*Math.sin(now/2300)*Math.sin(now/970));amb.wind.g.gain.setTargetAtTime(windV,t,0.4);amb.wind.fl.frequency.setTargetAtTime(300+windV*500,t,0.5);
  // 사람 소리: 40m 안 NPC 수
  let near=0;if(g.npcs)for(const n of g.npcs){if(n.vis&&Math.abs(n.x-P.x)<40&&Math.abs(n.z-P.z)<40)near++;}
  const day=h>=7&&h<22;amb.crowd.g.gain.setTargetAtTime(clamp(near/14,0,1)*0.22*(inside?0.3:1)*(0.8+0.2*Math.sin(now/700)),t,0.6);
  // 새와 풀벌레
  birdT-=dt;if(birdT<=0){birdT=1.5+R()*5;if(h>=5.5&&h<18.5&&!inside)chirp((R()-0.5)*1.6,0.02+R()*0.03);}
  crT-=dt;if(crT<=0){crT=0.4+R()*1.2;if((h>=19.5||h<4.5)&&!inside)cricket((R()-0.5)*1.4,0.012+R()*0.012);}
  // 셔틀
  let bd=1e9,bb=null;if(g.buses)for(const b of g.buses){const d=Math.hypot(b.x-P.x,b.z-P.z);if(d<bd){bd=d;bb=b;}
    const w=b.wait>0,pw=prevWait.get(b);if(w&&!pw&&(d<90||P.riding===b))play("busDoor",P.riding===b?0:panOf(g,b.x,b.z),P.riding===b?1:clamp(1-d/90,0.2,1));prevWait.set(b,w);}
  const E=amb.engine;let ev=0;if(P.riding){ev=0.16;}else if(bb&&bd<130){ev=0.22*Math.pow(1-bd/130,2);}
  const moving=bb&&!(bb.wait>0);E.g.gain.setTargetAtTime(ev,t,0.3);E.o1.frequency.setTargetAtTime(moving?52:40,t,0.5);E.o2.frequency.setTargetAtTime(moving?78.5:60,t,0.5);E.lp.frequency.setTargetAtTime(moving?320:200,t,0.5);
  if(E.pan&&bb)E.pan.pan.setTargetAtTime(P.riding?0:panOf(g,bb.x,bb.z),t,0.2);
  // 발소리: 실제로 움직인 거리만큼
  if(!P.inside&&!P.riding&&lastPos){const d=Math.hypot(P.x-lastPos[0],P.z-lastPos[1]);if(d>0&&d<5){stepAcc+=d;const run=d/Math.max(dt,0.001)>8.5;const stride=run?2.6:1.7;
      if(stepAcc>=stride){stepAcc=0;const vol=clamp(1.2-cd/150,0.25,1);step(run,(P.st<=0)?"grass":surface(g,P),vol);}}}
  lastPos=[P.x,P.z];
}
// 바닥 재질: 경사가 크면 계단처럼, 버들골, 잔디는 풀
function surface(g,P){if(!g.hAt)return "road";const s=Math.abs(g.hAt(P.x+1,P.z)-g.hAt(P.x-1,P.z))+Math.abs(g.hAt(P.x,P.z+1)-g.hAt(P.x,P.z-1));if(s>0.9)return "stairs";
  const w=document.getElementById("where");if(w&&/버들골|잔디|숲/.test(w.textContent))return "grass";return "road";}

window.__audio={S,cnt,set(k,v){S[k]=v;save();applyVol();},play,smash,unlock,get ctx(){return ctx},get mood(){return mood},get net(){return {bossId,bossNear,bossHot,meetKey,players:players.length}}};
})();
