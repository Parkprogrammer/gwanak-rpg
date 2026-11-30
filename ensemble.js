/* 음대 합주실 (ensemble.js) — window.Ensemble
   음악대학 연습실에서 하는 4줄 리듬 합주. play-kit.js 다음에 붙는다. 곡은 모두 즉석 생성(기존 곡 선율, 가사 없음), 소리는 Web Audio 합성.
   - 조작: D F J K(또는 ← ↓ ↑ →), 휴대폰은 줄을 손가락으로 톡. 판정 완벽 ±60ms, 좋음 ±120ms.
   - 곡 8개: 합주 레벨로 해금, 곡마다 최고 점수, 등급 S/A/B/C, 풀콤보 표시.
   - 악기 4가지(기타, 건반, 드럼, 해금): 음색과 작은 특기(드럼 판정 여유, 건반 콤보 보너스, 해금 완벽 점수, 기타 버스킹 구경꾼).
   - 밴드 동료: 레벨 2, 4, 7에 NPC 동료가 들어와 점수 배율이 오른다.
   - 정기 공연: 금, 토 18~22시에 세 곡 연속 공연, 합친 점수로 관객 수와 보상. 주에 한 번.
   - 버스킹 연결: 합주 레벨이 오르면 gigs.js 음대 앞 버스킹에 구경꾼이 더 모인다(Ensemble.buskBonus()).
   - 하루 상한: Balance "band"(XP 220, 돈 30,000, 인맥 6), 같은 곡 연습은 하루 3번까지 온전히. 저장 gwanak-ensemble-v1 + RPGSave ext.ensemble.
   - 점수: rhythm_<곡 id>(최고 점수), rhythm_concert(공연 합계).
   API: window.Ensemble = {open, play(id), SONGS, INST, S, chart(id), judge(dt), grade(acc), finish(id,stats), buskBonus(), concertOpen()} */
(function(){
"use strict";
if(window.Ensemble)return;
const K=window.PlayKit;if(!K){console.warn("ensemble.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
const tr=t=>T(()=>I18N.t(t),t)||t;/* 캔버스 글자는 화면 번역기가 못 보므로 직접 번역 */
K.cap("band",{label:L("합주","Ensemble"),xp:220,money:30000,rep:6,free:3});
/* bpm, beats 길이(박), dens 밀도, eighth 8분음표 비율, chord 동시 누르기 비율, lv 해금, root 으뜸음(MIDI), mode 음계 */
const SONGS=[
 {id:"warmup",n:L("연습실 손풀기","Practice Room Warm-up"),bpm:92,beats:48,dens:0.55,eighth:0,chord:0,lv:1,root:60,mode:"maj",d:L("메트로놈에 맞춰 천천히.","Slow and steady with the metronome.")},
 {id:"jaha",n:L("자하연 산책","Jahayeon Stroll"),bpm:100,beats:64,dens:0.7,eighth:0.08,chord:0,lv:1,root:62,mode:"maj",d:L("오리 걸음 같은 느긋한 박자.","An easy beat, like a duck's waddle.")},
 {id:"shuttle",n:L("셔틀 놓친 아침","Missed the Shuttle"),bpm:128,beats:64,dens:0.75,eighth:0.18,chord:0.04,lv:2,root:64,mode:"min",d:L("허둥지둥, 그래도 박자는 지킨다.","Frantic, but on beat.")},
 {id:"library",n:L("중도 3층 오후","Library, 3rd Floor Afternoon"),bpm:84,beats:56,dens:0.8,eighth:0.22,chord:0.08,lv:3,root:57,mode:"min",d:L("조용하게, 그러나 손은 바쁘게.","Quiet, but busy hands.")},
 {id:"hill",n:L("301동 언덕 행진","Bldg 301 Hill March"),bpm:116,beats:72,dens:0.85,eighth:0.25,chord:0.1,lv:4,root:55,mode:"maj",d:L("숨이 차오르는 행진곡풍.","A breathless march.")},
 {id:"festival",n:L("축제의 밤","Festival Night"),bpm:140,beats:80,dens:0.85,eighth:0.3,chord:0.14,lv:5,root:65,mode:"maj",d:L("노천강당이 들썩이는 빠른 곡.","A fast one that shakes the open-air theater.")},
 {id:"finals",n:L("기말 주간","Finals Week"),bpm:152,beats:80,dens:0.9,eighth:0.34,chord:0.16,lv:7,root:58,mode:"min",d:L("밤샘의 박자. 손가락이 꼬이기 시작한다.","The all-nighter beat. Fingers start to tangle.")},
 {id:"gwanak",n:L("관악의 노을","Gwanak Sunset"),bpm:168,beats:96,dens:0.92,eighth:0.38,chord:0.2,lv:9,root:62,mode:"maj",d:L("합주실 졸업 시험 같은 곡.","Basically the practice room's final exam.")}];
const SBY={};for(const s of SONGS)SBY[s.id]=s;
const INST={guitar:{n:L("통기타","Acoustic guitar"),ic:"🎸",wave:"triangle",perk:L("버스킹 구경꾼 +1","+1 busking crowd"),lv:1},
 keys:{n:L("건반","Keyboard"),ic:"🎹",wave:"sine",perk:L("콤보 보너스 +20%","+20% combo bonus"),lv:2},
 drum:{n:L("드럼","Drums"),ic:"🥁",wave:"square",perk:L("판정 여유 +15ms","+15ms timing window"),lv:3},
 haegeum:{n:L("해금","Haegeum"),ic:"🎻",wave:"sawtooth",perk:L("완벽 점수 +15%","+15% perfect score"),lv:5}};
const MATES=[{lv:2,n:L("베이스 치는 성악과 동기","Voice major on bass"),mul:0.05},{lv:4,n:L("작곡과 선배","Composition senior"),mul:0.07},{lv:7,n:L("국악과 장구 고수","Korean music janggu master"),mul:0.1}];
const SCALE={maj:[0,2,4,7,9,12,14,16],min:[0,3,5,7,10,12,15,17]};
const ST=K.store("ensemble",()=>({v:1,xp:0,inst:"guitar",best:{},rank:{},fc:{},plays:0,day:-1,dp:{},concert:-1,cbest:0,log:[]}));
const S=()=>ST.S;
const lv=()=>{let x=S().xp,l=1,need=80;while(x>=need&&l<12){x-=need;l++;need=Math.round(need*1.33);}return {lv:l,cur:x,need};};
const mates=()=>MATES.filter(m=>lv().lv>=m.lv);
function rollDay(){const s=S(),d=K.day();if(s.day!==d){s.day=d;s.dp={};ST.save();}}

/* ── 악보 만들기(곡 id 시드, 같은 곡은 늘 같은 악보) ── */
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const hs=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
function chart(id){const s=SBY[id];if(!s)return [];const r=rng(hs(id)),beat=60/s.bpm,out=[];let lane=Math.floor(r()*4),lead=2;
  for(let b=4;b<s.beats+4;b++){const bar=(b-4)%16;const strong=b%2===0;
    if(r()<s.dens*(strong?1:0.85)){lane=(lane+[1,3,2,1,3][Math.floor(r()*5)])%4;out.push({t:b*beat,lane,deg:Math.floor(r()*6)});
      if(r()<s.chord){out.push({t:b*beat,lane:(lane+2)%4,deg:Math.floor(r()*6)});}}
    if(r()<s.eighth&&bar!==15){const l2=(lane+1+Math.floor(r()*3))%4;out.push({t:(b+0.5)*beat,lane:l2,deg:Math.floor(r()*6)});}}
  out.sort((a,b)=>a.t-b.t||a.lane-b.lane);return out;}
const WIN={perfect:0.06,good:0.12,miss:0.18};
function judge(dt,inst){const ex=(inst||S().inst)==="drum"?0.015:0;const a=Math.abs(dt);return a<=WIN.perfect+ex?2:a<=WIN.good+ex?1:0;}
const grade=acc=>acc>=0.95?"S":acc>=0.88?"A":acc>=0.75?"B":"C";

/* ── 소리 ── */
let AC=null;
function ac(){if(AC)return AC;try{const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A();}catch(_){}return AC;}
function vol(){return T(()=>{const s=__audio.S;return s.mute?0:s.master*s.sfx;},0.6);}
function tone(midi,t,dur,wave,g){const c=ac();if(!c)return;const v=vol()*(g||0.18);if(v<=0)return;const o=c.createOscillator(),a=c.createGain();o.type=wave;o.frequency.value=440*Math.pow(2,(midi-69)/12);
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+0.01);a.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(a);a.connect(c.destination);o.start(t);o.stop(t+dur+0.02);}
function click(t,hi){const c=ac();if(!c)return;tone(hi?96:84,t,0.05,"square",0.05);}
function bass(midi,t,dur){tone(midi-24,t,dur,"triangle",0.16);}

/* ── 연주 ── */
let game=null;
// 합주 중에는 배경 음악을 줄이고(audio.js 덕킹), 끝나거나 그만두면 되돌린다
const bgmDuck=on=>{try{window.__audio&&__audio.duck&&__audio.duck("ensemble",on);}catch(_){}};
function stop(){if(game){game.dead=true;if(game.raf)cancelAnimationFrame(game.raf);if(game.off)game.off();}game=null;bgmDuck(false);}
function play(id,o){o=o||{};const s=SBY[id],g=K.G();if(!s||!g)return false;if(lv().lv<s.lv){K.toast(L("🎼 합주 레벨 {#}에 열려요","🎼 Unlocks at ensemble level {#}",s.lv));return false;}
  if(!o.anywhere&&!atRoom()){K.toast(L("🎼 음악대학 연습실에서 할 수 있어요","🎼 Play in the College of Music practice rooms"));return false;}
  stop();const notes=chart(id).map(n=>Object.assign({},n,{hit:-1}));const beat=60/s.bpm,end=(s.beats+6)*beat,inst=INST[S().inst]||INST.guitar,sc=SCALE[s.mode];
  K.card("🎼 "+s.n,`${inst.ic} ${inst.n}, ${s.bpm} BPM`+(o.concert?", "+L("공연 {#}/3","Show {#}/3",o.concert):""),`<canvas id="ensC" width="320" height="380" style="width:100%;max-width:420px;display:block;margin:0 auto;background:#14171d;border-radius:10px;touch-action:none"></canvas>
    <p class="note" style="text-align:center">${E(L("D F J K 또는 화살표, 휴대폰은 줄을 톡","D F J K or arrow keys, tap lanes on phone"))}</p>`);
  K.act(L("그만두기","Quit"),()=>{stop();open();});
  const cv=$("cbody").querySelector("#ensC");const x=cv&&cv.getContext&&cv.getContext("2d");
  const c=ac();try{c&&c.resume&&c.resume();}catch(_){}
  const now=()=>c?c.currentTime:performance.now()/1000;const t0=now()+0.6;
  bgmDuck(true);game={id,notes,stats:{p:0,g:0,m:0,combo:0,max:0,score:0},flash:[0,0,0,0],fb:"",fbT:0,t0,end,inst,o};
  if(c){for(let b=0;b<s.beats+4;b++){const t=t0+b*beat;click(t,b%4===0);if(b>=4&&b%2===0)bass(s.root+[0,0,5,7][Math.floor((b-4)/8)%4],t,beat*1.8);}}
  const hitLane=lane=>{if(!game||game.dead)return;const t=now()-game.t0;game.flash[lane]=6;let best=null,bd=9;
    for(const n of game.notes){if(n.hit>=0||n.lane!==lane)continue;const d=t-n.t;if(Math.abs(d)<bd){bd=Math.abs(d);best=n;}if(n.t-t>0.3)break;}
    if(!best||bd>WIN.miss)return;const j=judge(t-best.t);const st=game.stats;best.hit=j;
    if(j){st[j===2?"p":"g"]++;st.combo++;st.max=Math.max(st.max,st.combo);const cb=1+Math.min(st.combo,50)/50*(S().inst==="keys"?0.6:0.5);
      st.score+=Math.round((j===2?300*(S().inst==="haegeum"?1.15:1):120)*cb);if(c)tone(s.root+12+sc[(best.deg+lane)%sc.length],c.currentTime,0.28,inst.wave,0.14);game.fb=j===2?L("완벽","Perfect"):L("좋음","Good");}
    else{st.m++;st.combo=0;game.fb=L("빗나감","Miss");}game.fbT=24;};
  const keyLane={d:0,f:1,j:2,k:3,arrowleft:0,arrowdown:1,arrowup:2,arrowright:3};
  game.off=K.keys(e=>{const k=(e.key||"").toLowerCase();if(k in keyLane){if(!e.repeat)hitLane(keyLane[k]);return true;}});
  if(cv)cv.addEventListener("pointerdown",e=>{const r=cv.getBoundingClientRect();hitLane(Math.max(0,Math.min(3,Math.floor((e.clientX-r.left)/r.width*4))));e.preventDefault();});
  game.hitLane=hitLane;
  const W=320,H=380,HY=H-60,SPD=300,LW=W/4,COL=["#e86a6a","#f0b33a","#5ec27a","#5aa9e6"];
  const draw=()=>{if(!game||game.dead)return;if(cv&&!cv.isConnected){stop();return;}const t=now()-game.t0,st=game.stats;
    for(const n of game.notes)if(n.hit<0&&t-n.t>WIN.miss){n.hit=0;st.m++;st.combo=0;game.fb=L("빗나감","Miss");game.fbT=20;}
    if(x){x.clearRect(0,0,W,H);for(let i=0;i<4;i++){x.fillStyle=game.flash[i]>0?"#2a3140":"#1a1e26";x.fillRect(i*LW+1,0,LW-2,H);if(game.flash[i]>0)game.flash[i]--;}
      x.fillStyle="#ffffff55";x.fillRect(0,HY,W,3);x.font="bold 14px sans-serif";x.textAlign="center";
      for(let i=0;i<4;i++){x.fillStyle="#ffffff66";x.fillText("DFJK"[i],i*LW+LW/2,H-24);}
      for(const n of game.notes){if(n.hit>=0&&n.hit!==0)continue;if(n.hit===0&&t-n.t>0.25)continue;const y=HY-(n.t-t)*SPD;if(y<-20)break;if(y>H)continue;
        x.fillStyle=n.hit===0?"#555":COL[n.lane];x.fillRect(n.lane*LW+8,y-8,LW-16,16);}
      x.fillStyle="#fff";x.textAlign="left";x.fillText(String(st.score),8,20);x.textAlign="right";x.fillText(st.combo>1?st.combo+" "+tr(L("콤보","combo")):"",W-8,20);
      if(game.fbT>0){x.textAlign="center";x.font="bold 22px sans-serif";x.fillStyle=game.fb===L("완벽","Perfect")?"#ffe27a":game.fb===L("좋음","Good")?"#9fe0a0":"#e08080";x.fillText(tr(game.fb),W/2,HY-40);game.fbT--;}
      x.fillStyle="#ffffff22";x.fillRect(0,H-6,W*Math.min(1,Math.max(0,t/game.end)),6);}
    if(t>=game.end){const sts=game.stats,oo=game.o;stop();finish(id,sts,oo);return;}
    game.raf=requestAnimationFrame(draw);};
  game.raf=requestAnimationFrame(draw);return true;}
function finish(id,st,o){o=o||{};rollDay();const s=SBY[id],me=S();const total=st.p+st.g+st.m||1,acc=(st.p+st.g*0.6)/total,gr=grade(acc),fc=st.m===0&&total>0;
  const mul=1+mates().reduce((a,m)=>a+m.mul,0);const score=Math.round(st.score*mul);const prev=me.best[id]||0,isBest=score>prev;
  if(isBest)me.best[id]=score;if(!me.rank[id]||"CBAS".indexOf(gr)>"CBAS".indexOf(me.rank[id]))me.rank[id]=gr;if(fc)me.fc[id]=1;
  const before=lv().lv;me.xp+=Math.round((10+s.lv*4)*({S:2,A:1.6,B:1.2,C:0.8}[gr]));me.plays++;me.dp[id]=(me.dp[id]||0)+1;me.log.unshift({id,score,gr,d:K.day()});if(me.log.length>8)me.log.pop();ST.save();
  K.score("rhythm_"+id,score,{better:"high",unit:L("점"," pts")});
  if(o.concert)return {score,gr,acc,fc};
  const r=K.grant("band","band:"+id,{xp:Math.round((8+s.lv*3)*({S:2,A:1.5,B:1.1,C:0.7}[gr])),why:L("합주 연습","Ensemble practice")});K.snd(gr==="S"?"levelup":"good");
  K.card("🎼 "+s.n,L("연주 끝","Done"),`<div style="text-align:center"><div style="font-size:46px;font-weight:bold">${gr}</div><p><b>${score.toLocaleString()}</b> ${isBest?"🏅 "+E(L("최고 기록!","New best!")):""}${fc?" ✨ "+E(L("풀콤보","Full combo")):""}</p>
    <p class="note">${E(L("완벽 {#}, 좋음 {#}, 빗나감 {#}, 최대 콤보 {#}","Perfect {#}, Good {#}, Miss {#}, Max combo {#}",st.p,st.g,st.m,st.max))}</p>
    ${mul>1?`<p class="note">${E(L("밴드 동료 배율 ×{s}","Bandmate bonus x{s}",mul.toFixed(2)))}</p>`:""}<p>${E(K.gotTxt(r))}</p>${lv().lv>before?`<p>🎉 ${E(L("합주 레벨 {#}!","Ensemble level {#}!",lv().lv))}</p>`:""}</div>`);
  K.act(L("다시","Again"),()=>play(id,{anywhere:o.anywhere}),true);K.act(L("곡 목록","Song list"),()=>open());
  return {score,gr,acc,fc,r};}

/* ── 정기 공연 ── */
const concertOpen=()=>{const w=K.G()?K.G().wday():0,h=K.hour();return (w===4||w===5)&&h>=18&&h<22;};
function concert(o){o=o||{};const me=S(),wk=Math.floor(K.day()/7);if(me.concert===wk&&!o.force){K.toast(L("🎤 이번 주 공연은 이미 했어요","🎤 You already performed this week"));return false;}
  if(!o.force&&!concertOpen()){K.toast(L("🎤 정기 공연은 금, 토 저녁 6시~10시예요","🎤 Concerts are Fri and Sat, 6 to 10 pm"));return false;}
  const pool=SONGS.filter(s=>lv().lv>=s.lv);if(pool.length<3){K.toast(L("🎤 곡을 세 개 이상 열어야 공연할 수 있어요","🎤 Unlock at least three songs to perform"));return false;}
  const set=pool.slice(-3).map(s=>s.id);let i=0,sum=0;const res=[];
  const next=()=>{if(i>=3)return done();const id=set[i];i++;
    play(id,{anywhere:true,concert:i});window.Ensemble._onFinish=r=>{res.push(r);sum+=r.score;setTimeout(next,600);};};
  const done=()=>{window.Ensemble._onFinish=null;me.concert=wk;me.cbest=Math.max(me.cbest,sum);ST.save();const aud=Math.round(20+sum/600);
    const r=K.grant("band","band:concert",{money:Math.min(30000,4000+aud*80),xp:60,rep:3,why:L("정기 공연","Concert")});K.score("rhythm_concert",sum,{better:"high",unit:L("점"," pts")});K.snd("levelup");
    K.card("🎤 "+L("정기 공연 끝","Concert finished"),L("관객 {#}명","Audience {#}",aud),`<p style="text-align:center;font-size:30px">👏👏👏</p><p style="text-align:center">${E(L("세 곡 합계 {#}점","Three-song total {#}",sum))}</p><p class="note">${res.map((r,k)=>E(SBY[set[k]].n)+" "+r.gr).join(", ")}</p><p style="text-align:center">${E(K.gotTxt(r))}</p>`);
    K.act(L("곡 목록","Song list"),()=>open(),true);};
  next();return true;}

/* ── 장소, 카드 ── */
function musicB(){const g=K.G();return g?(g.NAMED||[]).filter(b=>/^음악대학/.test(b.name)):[];}
function atRoom(){const g=K.G();if(!g)return false;const ms=musicB();if(g.P.inside&&ms.includes(g.P.inside))return true;return ms.some(b=>{const d=b.door!=null&&g.NODES[b.door]?g.NODES[b.door]:b.c;return K.near(d[0],d[1],14);});}
function buskBonus(){const l=lv().lv;return Math.min(4,Math.floor(l/3))+(S().inst==="guitar"?1:0);}
function open(){const g=K.G();if(!g)return;rollDay();const me=S(),l=lv(),here=atRoom();
  const rows=SONGS.map(s=>{const lock=l.lv<s.lv;return `<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0;${lock?"opacity:.55":""}"><b>${E(s.n)}</b> <small class="note">${s.bpm} BPM${me.rank[s.id]?", "+me.rank[s.id]:""}${me.fc[s.id]?" ✨":""}${me.best[s.id]?", "+E(L("최고 {#}","best {#}",me.best[s.id])):""}</small><br><small>${E(s.d)}</small><br>
    ${lock?`<small>🔒 ${E(L("합주 레벨 {#}","Ensemble level {#}",s.lv))}</small>`:`<button type="button" data-p="${s.id}" ${here?"":"disabled"}>${E(L("연주","Play"))}</button>`}</div>`;}).join("");
  const insts=Object.entries(INST).map(([k,v])=>`<button type="button" data-i="${k}" ${me.inst===k?'class="pri"':""} ${l.lv<v.lv?"disabled":""} title="${E(v.perk)}">${v.ic} ${E(v.n)}${l.lv<v.lv?" Lv"+v.lv:""}</button>`).join(" ");
  K.card("🎼 "+L("음대 합주실","Music College Practice Room"),L("합주 레벨 {#}, 연주 {#}번","Ensemble level {#}, {#} plays",l.lv,me.plays),`<p>${E(L("레벨 {#}","Level {#}",l.lv))} <small class="note">(${l.cur}/${l.need})</small></p>
    <p>${insts}</p><p class="note">${E((INST[me.inst]||INST.guitar).perk)}</p>
    <p class="note">${E(L("밴드 동료","Bandmates"))}: ${mates().length?mates().map(m=>E(m.n)).join(", "):E(L("아직 혼자","Solo for now"))}. ${E(L("버스킹 구경꾼 +{#}","Busking crowd +{#}",buskBonus()))}</p>
    ${here?"":`<p class="note">${E(L("음악대학 건물이나 입구 앞에서 연주할 수 있어요.","Play inside or at the entrance of the College of Music."))}</p>`}${rows}
    <p class="note">🎤 ${E(L("정기 공연: 금, 토 저녁 6시~10시, 열린 곡 중 마지막 세 곡을 연달아. 최고 {#}점","Concert: Fri and Sat 6 to 10 pm, your last three unlocked songs back to back. Best {#}",me.cbest))}</p>`);
  const cb=$("cbody");cb.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>play(b.dataset.p));
  cb.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{me.inst=b.dataset.i;ST.save();open();});
  if(here&&concertOpen())K.act("🎤 "+L("정기 공연","Concert"),()=>concert(),true);K.act(L("닫기","Close"),()=>g.closeCard());}

/* finish를 공연 흐름에 잇기 */
const finish0=finish;
function finishWrap(id,st,o){const r=finish0(id,st,o);if(o&&o.concert&&window.Ensemble._onFinish)window.Ensemble._onFinish(r);return r;}
finish=finishWrap;

K.ready(g=>{K.spot(()=>atRoom()&&!g.P.inside&&$("card").hidden,()=>open(),()=>L("🎼 합주실","🎼 Practice room"));
  const bb=K.X().bcard;K.X().bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(musicB().includes(b)&&T(()=>K.R().started,false))g.act("🎼 "+L("합주실 (리듬 합주)","Practice room (rhythm)"),open);}catch(_){}return r;};
  K.entry("ensemble",{icon:"🎼",label:L("음대 합주실","Practice Room"),sub:L("4줄 리듬 합주, 악기, 정기 공연","4-lane rhythm, instruments, concerts"),fn:()=>open()});});
window.Ensemble={open,play,SONGS,INST,MATES,get S(){return S();},chart,judge,grade,finish:(...a)=>finish(...a),buskBonus,concert,concertOpen,lv,atRoom,_game:()=>game,_onFinish:null};
})();
