/* 캠퍼스 버스킹 (busker.js) — window.Busker
   사용자 "버스커는 노래 연주 가능하고, 각각 재밌는 스킬이 있음 좋겠네".
   - 바깥 어디서나 라이브 버스킹. 명당: 자하연, 학생회관 앞, 버들골(노을 16~20시 더), 음대 앞, 정문 광장, 축제 무대(축제 기간).
     캠퍼스 버스커 신분이면 온전히, 다른 신분은 가방에 악기(하모니카, 우쿨렐레, 통기타, 카혼)가 있으면 약하게(관객 절반, 팁 절반, 기술 없음).
   - 악기 여섯: 통기타, 건반, 우쿨렐레, 카혼, 해금, 하모니카. 소리는 모두 Web Audio 합성.
   - 곡: 전부 시드로 즉석 생성한 창작 선율(기존 곡, 가사 없음). 기본 곡 10개는 버스커 단계(JobsExt.stageOf)로 해금, 즉흥 작곡으로 만든 곡은 이름 붙여 저장.
     연주 = 4줄 리듬 판정(ensemble.js의 judge, grade를 빌림). 맞춘 음이 실제 선율로 울린다(틀리면 그 음이 빈다). 반주(베이스, 화음, 셰이커)는 미리보기 스케줄러로.
   - 자유 연주(잼): 숫자 1~8(또는 A S D F G H J K), 휴대폰은 큰 패드 8개로 5음 음계를 마음대로. 반주 그루브 세 가지. 박자와 화음에 맞을수록 관객이 모인다.
   - 관객: 둥글게 모여 박수, 모자에 동전, 신청곡, 장난스러운 야유. 드문 일: 비 오면 우산 쓴 관객, 고양이가 앉아서 들음, 지나가던 교수님 박수, 자하연 오리 화음.
     관객 메시: InstancedMesh(몸, 머리, 우산, 동전) + 모자, 고양이. 공연 중에만 보인다.
   - 기술(버스커, MP와 쿨다운): 🎶 앙코르(다음 곡 관객 2배), 💗 감성 발라드(주변 NPC 기분, 나와 근처 플레이어 HP 조금), 🙌 떼창 유도(근처 플레이어 기력, 점수 1.3배 잠깐),
     ✍️ 즉흥 작곡(새 곡 만들어 이름 붙여 저장), 🪢 줄 끊어짐 극복(끊어진 줄 복구, 다음 실수 4번 콤보 보호), 🎤 축제 헤드라이너(단계 3 또는 Lv 30, 하루 한 번, 관객 +10, 팁 3배).
   - 함께하기: 서버 변경 없이 기존 emote 메시지(4글자, 0.8초에 한 번)로 '악기 이모지 + 곡 시드 2글자'(곡 시작), '+ 음 두 개'(잼), '..'(끝),
     '🎶h/c/f'(기술)를 보낸다. 근처(45m) 플레이어는 같은 곡을 같은 음색으로 듣는다(거리만큼 작게). 말풍선은 '🎸🎶'처럼 보이게 바꾼다.
   - 보상: Balance 'busk'(하루 돈 40,000, XP 160, 인맥 6). 버스커면 직업 일과(자하연 버스킹, 버들골 노을 공연) 횟수에도 더한다.
   - 저장: gwanak-busker-v1 + RPGSave.register("busker") (PlayKit.store).
   API: window.Busker = {open(), start(seed,opt), jam(groove), stop(), use(id), skills(), tunes(), tune(seed), INST, SPOTS, S, isBusker(), canPlay(), stage(), playing(), crowd(),
     onEnd(fn), _:{gen, chartOf, enc, dec, tipsFor, grade}} */
(function(){
"use strict";
if(window.Busker)return;
const K=window.PlayKit;
/* Node 검사용: PlayKit이 없으면 순수 함수만 내보낸다 */
const L0=(ko,en,...a)=>{let i=0;return a.length?ko.replace(/\{[s#]\}/g,()=>String(a[i++])):ko;};
const L=K?K.L:L0,E=K?K.E:(s=>String(s)),T=K?K.T:((f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}});
const $=id=>document.getElementById(id);
const tr=t=>T(()=>I18N.t(t),t)||t;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ───────── 곡 만들기 (시드 → 늘 같은 곡) ───────── */
function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const SC={maj:[0,2,4,7,9,12,14,16],min:[0,3,5,7,10,12,15,17]};
const PROG={maj:[[0,9,5,7],[0,7,9,5],[0,5,7,5],[5,7,0,0],[0,4,9,7],[9,5,0,7]],min:[[0,8,3,10],[0,5,8,7],[0,10,8,7],[0,3,10,5]]};
const MINOR3={maj:{2:1,4:1,9:1},min:{0:1,5:1,7:1}};
const RH=[[0,1,2,3],[0,1,1.5,2,3],[0,0.5,1,2,3],[0,1,2,2.5,3],[0,1.5,2,3],[0,1,2],[0,2,3],[0,0.5,1,1.5,2,3],[0,1,2,3,3.5],[0,1.5,3]];
const STEP=[-2,-1,-1,0,1,1,2,3,-3,1];
function gen(seed){seed=seed|0;const r=rng(seed+101),pk=a=>a[Math.floor(r()*a.length)];
  const mode=r()<0.64?"maj":"min",bpm=84+Math.floor(r()*7)*8,root=60+Math.floor(r()*7);
  const prog=pk(PROG[mode]);
  const motif=st=>{const bars=[];let d=st;for(let b=0;b<2;b++){const ns=[];for(const o of pk(RH)){d=cl(d+pk(STEP),0,7);ns.push({o,d});}bars.push(ns);}return bars;};
  const A=motif(2+Math.floor(r()*3)),B=motif(3+Math.floor(r()*4));
  const end=bar=>bar.map((n,i)=>i===bar.length-1?{o:n.o,d:n.d>3?5:0}:n);
  const A2=[A[0],end(A[1])],B2=[B[0],B[1].map(n=>({o:n.o,d:cl(n.d+(r()<0.5?1:-1),0,7)}))];
  const form=[A,A2,B,A2,A,B2,B,A2];const notes=[];
  form.forEach((ph,pi)=>ph.forEach((bar,bi)=>{const b0=(pi*2+bi)*4;bar.forEach((n,i)=>{const nx=i+1<bar.length?bar[i+1].o:4;notes.push({b:b0+n.o,d:n.d,len:Math.min(2,nx-n.o)});});}));
  return {seed,mode,bpm,root,prog,notes,beats:form.length*8};}
/* 리듬 판정용 악보: 4박 준비 뒤, 줄 = 음 높이(낮은 음이 왼쪽) */
function chartOf(tn){const spb=60/tn.bpm;return tn.notes.map(n=>({t:(4+n.b)*spb,lane:Math.min(3,n.d>>1),deg:n.d,len:n.len*spb}));}
const pitch=(tn,d)=>tn.root+SC[tn.mode][cl(d,0,7)];
const grade=acc=>T(()=>Ensemble.grade(acc),null)||(acc>=0.95?"S":acc>=0.88?"A":acc>=0.75?"B":"C");
function judge(dt,inst){const w=T(()=>Ensemble.judge(dt,inst==="cajon"?"drum":"keys"),null);if(w!=null)return w;const ex=inst==="cajon"?0.015:0,a=Math.abs(dt);return a<=0.06+ex?2:a<=0.12+ex?1:0;}

/* 기본 곡 10개: [시드, 이름, 필요 단계] */
const BASE=[[3,L("첫 코드","First Chord"),0],[17,L("자하연 오리 걸음","Jahayeon Duck Walk"),0],[29,L("학관 점심 줄","Student Center Lunch Line"),1],[41,L("버들골 돗자리","Picnic Mat at Beodeulgol"),1],
 [58,L("셔틀 창가 자리","Window Seat on the Shuttle"),2],[66,L("중도 마감 10분 전","Library, 10 Minutes to Closing"),2],[83,L("공대 언덕 바람","Wind on the Engineering Hill"),3],[95,L("관악산 노을","Gwanaksan Sunset"),3],
 [112,L("축제 전야","Festival Eve"),4],[127,L("새벽 정문","Main Gate at Dawn"),4]];
/* 즉흥 작곡 이름 조각 (한국어, 영어 짝) */
const NA=[[L("자하연","Jahayeon"),"Jahayeon"],[L("버들골","Beodeulgol"),"Beodeulgol"],[L("셔틀","Shuttle"),"Shuttle"],[L("학관","Student Center"),"Student Center"],[L("중도","Library"),"Library"],[L("공대","Engineering"),"Engineering"],[L("기숙사","Dorm"),"Dorm"],[L("정문","Main Gate"),"Main Gate"]];
const NB=[[L("오후 세 시","3 PM"),"3 PM"],[L("비 오는 날","Rainy Day"),"Rainy Day"],[L("마지막 버스","Last Bus"),"Last Bus"],[L("첫눈","First Snow"),"First Snow"],[L("노을","Sunset"),"Sunset"],[L("새벽","Dawn"),"Dawn"],[L("벚꽃","Cherry Blossoms"),"Cherry Blossoms"],[L("월요일","Monday"),"Monday"]];

/* ───────── 함께하기 부호 (emote 4글자 안) ───────── */
const IE={guitar:"🎸",keys:"🎹",uke:"🪕",cajon:"🥁",haegeum:"🎻",harmonica:"🪗"};
const EI={};for(const k in IE)EI[IE[k]]=k;
const AZ="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function enc(o){const ie=IE[o.inst]||IE.guitar;
  if(o.k==="tune"){const s=cl(o.seed|0,0,AZ.length*AZ.length-1);return ie+AZ[Math.floor(s/AZ.length)]+AZ[s%AZ.length];}
  if(o.k==="jam")return ie+String(o.n[0]==null?0:o.n[0]+1)+String(o.n[1]==null?0:o.n[1]+1);
  if(o.k==="end")return ie+"..";
  if(o.k==="fx")return "🎶"+o.fx;return "";}
function dec(e){e=String(e||"");if(/^🎶[hcf]$/.test(e))return {k:"fx",fx:e.slice(2)};
  const ie=e.slice(0,2),inst=EI[ie],rest=e.slice(2);if(!inst||rest.length!==2)return null;
  if(rest==="..")return {k:"end",inst};
  if(/^[0-8]{2}$/.test(rest))return {k:"jam",inst,n:[+rest[0]-1,+rest[1]-1].filter(x=>x>=0)};
  const a=AZ.indexOf(rest[0]),b=AZ.indexOf(rest[1]);if(a<0||b<0)return null;return {k:"tune",inst,seed:a*AZ.length+b};}
const tipsFor=o=>{const am={S:1.6,A:1.3,B:1,C:0.55}[grade(o.acc||0)];let t=(o.crowd||0)*(o.busker?420:200)*(1+0.15*(o.stage||0))*am*(o.mul||1);
  if(o.head)t*=3;if(o.rain)t*=1.2;if(o.req)t*=1.5;if(o.inst==="uke")t*=1.1;t*=1+cl(+(o.bon||0),0,1);return Math.round(t/100)*100;};

const PURE={gen,chartOf,enc,dec,tipsFor,grade,BASE};
if(!K){window.Busker={_:PURE};if(typeof module!=="undefined")module.exports=PURE;return;}

/* ───────── 설정, 저장 ───────── */
K.cap("busk",{label:L("버스킹","Busking"),xp:160,money:40000,rep:6,free:4});
const INST={guitar:{n:L("통기타","Acoustic guitar"),ic:"🎸",st:0,perk:L("관객 +1","+1 audience"),item:"bk_guitar",price:69000},
 harmonica:{n:L("하모니카","Harmonica"),ic:"🪗",st:0,perk:L("주머니에 쏙, 값이 싸요","Fits in a pocket, cheap"),item:"bk_harmonica",price:9000},
 uke:{n:L("우쿨렐레","Ukulele"),ic:"🪕",st:1,perk:L("밝은 소리, 팁 +10%","Bright sound, +10% tips"),item:"bk_uke",price:39000},
 cajon:{n:L("카혼","Cajon"),ic:"🥁",st:1,perk:L("판정 여유 +15ms","+15ms timing window"),item:"bk_cajon",price:49000},
 keys:{n:L("건반","Keyboard"),ic:"🎹",st:2,perk:L("콤보 보너스 +20%","+20% combo bonus")},
 haegeum:{n:L("해금","Haegeum"),ic:"🎻",st:3,perk:L("완벽 점수 +15%","+15% perfect score")}};
const ITEMDEF={bk_guitar:{n:L("중고 통기타","Used acoustic guitar"),d:L("버스킹 악기. 줄은 하나 새것","Busking instrument. One string is new")},
 bk_harmonica:{n:L("하모니카","Harmonica"),d:L("버스킹 악기. 주머니에 들어간다","Busking instrument. Fits in a pocket")},
 bk_uke:{n:L("우쿨렐레","Ukulele"),d:L("버스킹 악기. 소리가 밝다","Busking instrument. A bright sound")},
 bk_cajon:{n:L("카혼","Cajon"),d:L("버스킹 악기. 앉아서 두드리는 나무 상자","Busking instrument. A wooden box you sit on and tap")}};
const ST=K.store("busker",()=>({v:1,inst:"guitar",mine:[],best:{},plays:0,tips:0,fans:0,req:null,hday:-1,listen:true,duck:null,jbest:0,cats:0,profs:0,spots:{}}));
const S=()=>{const s=ST.S;if(!s.spots||typeof s.spots!=="object")s.spots={};return s;};
const G=()=>K.G(),R=()=>K.R();
const isBusker=()=>T(()=>R().started&&R().role==="busker",false);
const stage=()=>isBusker()?cl(T(()=>JobsExt.stageOf("busker"),0)|0,0,4):0;
const hasInst=k=>{const it=INST[k];return !!(it&&it.item&&K.hasItem(it.item));};
const instOK=k=>{const it=INST[k];if(!it)return false;if(isBusker()&&stage()>=it.st)return true;return hasInst(k);};
const instList=()=>Object.keys(INST).filter(instOK);
const canPlay=()=>instList().length>0;
const tuneName=s=>{const b=BASE.find(x=>x[0]===s);if(b)return b[1];const m=S().mine.find(x=>x.seed===s);return m?m.name:L("이름 없는 곡 {#}","Untitled {#}",s);};
function tunes(){const st=stage(),bk=isBusker();const out=BASE.map(([seed,n,need])=>({seed,n,need,lock:bk?st<need:need>0,mine:false}));
  for(const m of S().mine)out.push({seed:m.seed,n:m.name,need:0,lock:!bk,mine:true});return out;}

/* ───────── 장소 & 오늘의 황금 버스킹 존 ───────── */
const cen=p=>p&&p.length?[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]:null;
const door=b=>{if(!b)return null;const g=G();const n=b.door!=null&&g.NODES[b.door];return n?[n[0],n[1]]:[b.c[0],b.c[1]];};
const SPOTS=[{id:"fest",n:L("축제 무대","Festival stage"),c:()=>{const s=Festival.site,a=Festival.active();return s&&a?[s.x,s.z]:null;},r:42,mul:2,cb:5},
 {id:"jaha",n:L("자하연","Jahayeon"),c:()=>cen(G().JAHA.p),r:40,mul:1.5,cb:3},
 {id:"su",n:L("학생회관 앞","Student Center front"),c:()=>door(G().SU),r:28,mul:1.4,cb:3},
 {id:"budle",n:L("버들골","Beodeulgol"),c:()=>cen(G().BUDLE.p),r:55,mul:1.3,cb:2,sunset:1},
 {id:"music",n:L("음대 앞","College of Music front"),c:()=>door(G().NAMED.find(b=>/^음악대학/.test(b.name))),r:28,mul:1.3,cb:2},
 {id:"gate",n:L("정문 광장","Main Gate Plaza"),c:()=>[G().GATE[0],G().GATE[1]],r:38,mul:1.2,cb:3}];
const ANY={id:"any",n:L("길가","Roadside"),mul:0.8,cb:0};
const TOUR_IDS=["jaha","su","budle","music","gate"];
function hotSpotId(){const d=T(()=>K.day(),0)|0,h=Math.floor((T(()=>K.hour(),12)|0)/4);return TOUR_IDS[(d*3+h)%TOUR_IDS.length];}
function isHotSpot(sp){return !!(sp&&sp.id&&sp.id===hotSpotId());}
function tourDoneCount(){const sp=S().spots||{};return TOUR_IDS.filter(id=>sp[id]>0).length;}
function tourMul(){return tourDoneCount()>=TOUR_IDS.length?1.15:1;}
function spotHere(){const g=G();if(!g||g.P.inside)return null;for(const s of SPOTS){const c=T(s.c,null);if(c&&Math.hypot(g.P.x-c[0],g.P.z-c[1])<s.r)return s;}return ANY;}
function crowdMax(sp,inst){let m=3+(sp?sp.cb:0)+stage()*2+T(()=>Ensemble.buskBonus(),0)+(inst==="guitar"?1:0)+(isHotSpot(sp)?3:0);const h=K.hour();
  if(h>=23||h<6)m-=3;else if((h>=11.5&&h<14)||(h>=17&&h<21))m+=2;if(sp&&sp.sunset&&h>=16&&h<20)m+=2;if(K.rain())m-=1;if(!isBusker())m=Math.ceil(m*0.5);return cl(m,2,14);}

/* ───────── 소리 ───────── */
let AC=null,NZ=null;
function ac(){if(AC)return AC;const a=T(()=>__audio.ctx,null);if(a){AC=a;return AC;}try{const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A();}catch(_){}return AC;}
const vol=()=>T(()=>{const s=__audio.S;return s.mute?0:s.master*s.sfx;},0.6);
const mf=m=>440*Math.pow(2,(m-69)/12);
function noise(c){if(NZ)return NZ;const b=c.createBuffer(1,(c.sampleRate*0.4)|0,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;NZ=b;return b;}
function bus(g){const c=ac();if(!c)return null;const n=c.createGain();n.gain.value=g;n.connect(c.destination);return n;}
function killBus(n){if(!n)return;const c=ac();try{n.gain.setTargetAtTime(0,c.currentTime,0.05);}catch(_){}setTimeout(()=>{try{n.disconnect();}catch(_){}},500);}
const VO={guitar:{w:"triangle",lp:2600,a:0.004,dec:0.9,g:0.9,h:0.35},keys:{w:"sine",lp:4000,a:0.008,dec:1.3,g:1,h:0.22},uke:{w:"triangle",oct:12,lp:3400,a:0.003,dec:0.45,g:0.8,h:0.25},
 harmonica:{w:"square",lp:1500,a:0.03,sus:1,rel:0.08,g:0.32},haegeum:{w:"sawtooth",lp:1900,a:0.06,sus:1,rel:0.15,g:0.36,vib:9}};
function hit(t,low,amp,dest){const c=ac();const s=c.createBufferSource();s.buffer=noise(c);const f=c.createBiquadFilter();f.type=low?"lowpass":"highpass";f.frequency.value=low?380:2400;
  const g=c.createGain();g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(0.001,t+(low?0.2:0.08));s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+0.22);
  if(low){const o=c.createOscillator();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(48,t+0.14);const g2=c.createGain();g2.gain.setValueAtTime(amp*1.1,t);g2.gain.exponentialRampToValueAtTime(0.001,t+0.18);o.connect(g2);g2.connect(dest);o.start(t);o.stop(t+0.2);}}
function voice(inst,midi,t,dur,amp,dest){const c=ac();if(!c||!dest)return;
  if(inst==="cajon"){hit(t,midi<66,amp*1.2,dest);return;}
  const P=VO[inst]||VO.guitar,f=mf(midi+(P.oct||0)),o=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain();o.type=P.w;o.frequency.value=f;lp.type="lowpass";lp.frequency.value=P.lp;
  o.connect(lp);lp.connect(g);g.connect(dest);const end=P.sus?t+Math.max(0.12,dur)+P.rel:t+P.dec;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*P.g,t+P.a);
  if(P.sus)g.gain.setValueAtTime(amp*P.g*0.8,t+Math.max(P.a+0.01,dur));g.gain.exponentialRampToValueAtTime(0.0008,end);
  if(P.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.5;lg.gain.value=P.vib;l.connect(lg);lg.connect(o.detune);l.start(t);l.stop(end+0.02);}
  if(P.h){const o2=c.createOscillator(),g2=c.createGain();o2.type="sine";o2.frequency.value=f*2;g2.gain.value=P.h;o2.connect(g2);g2.connect(lp);o2.start(t);o2.stop(end+0.02);}
  o.start(t);o.stop(end+0.02);}
function tone(midi,t,dur,w,amp,dest){const c=ac();const o=c.createOscillator(),g=c.createGain();o.type=w;o.frequency.value=mf(midi);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+0.01);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+0.02);}
/* 반주: 0.1초마다 0.4초 앞까지만 예약(노드를 한꺼번에 만들지 않는다). o.mel이 있으면 선율도 같이(다른 플레이어가 들을 때) */
function backing(o){const c=ac();if(!c||!o.dest)return {stop(){}};const spb=60/o.bpm;let nb=0,mi=0;const cnt=o.count||0,mode=o.mode||"maj";
  const beat=(b,t)=>{if(b<cnt){tone(b===0?96:84,t,0.05,"square",0.05,o.dest);return;}const bb=b-cnt,bar=Math.floor(bb/4),bt=bb%4,ch=o.prog[bar%o.prog.length],rt=o.root+ch;
    if(bt===0||bt===2)tone(rt-24+(bt===2&&(bar%2)?7:0),t,spb*1.7,"triangle",0.15,o.dest);
    if(o.chords&&(bt===1||bt===3)){const th=MINOR3[mode][ch]?3:4;for(const iv of [0,th,7])tone(rt-12+iv,t,spb*0.8,"sine",0.035,o.dest);}
    if(o.shaker){hit(t,false,0.03,o.dest);hit(t+spb/2,false,0.018,o.dest);if(bt===0)hit(t,true,0.08,o.dest);}};
  const tick=()=>{const now=c.currentTime;while(nb<o.beats&&o.t0+nb*spb<now+0.4){beat(nb,o.t0+nb*spb);nb++;}
    if(o.mel){const ns=o.mel.notes;while(mi<ns.length&&o.t0+(cnt+ns[mi].b)*spb<now+0.4){const n=ns[mi];voice(o.inst,pitch(o.mel,n.d),o.t0+(cnt+n.b)*spb,n.len*spb,0.16,o.dest);mi++;}}
    if(nb>=o.beats&&(!o.mel||mi>=o.mel.notes.length))stop();};
  const iv=setInterval(tick,100);let dead=false;const stop=()=>{if(dead)return;dead=true;clearInterval(iv);};tick();return {stop,get dead(){return dead;}};}
/* 공연 중 배경 음악 줄이기(끝나면 되돌림, 중간에 꺼져도 다음 실행에 되돌림) */
// 배경 음악 줄이기: audio.js의 덕킹(__audio.duck)을 쓰고, 예전 방식(음악 볼륨을 바꿔 저장)으로 남은 값이 있으면 되돌린다
function duck(on){T(()=>{const A=__audio,s=S();if(A.duck){A.duck("busker",on);if(!on&&s.duck!=null){A.set("music",s.duck);s.duck=null;ST.save();}return;}if(on){if(s.duck==null){s.duck=A.S.music;ST.save();A.set("music",Math.round(A.S.music*0.25*100)/100);}}
  else if(s.duck!=null){A.set("music",s.duck);s.duck=null;ST.save();}});}

/* ───────── 관객 (공연 중에만, 그리기 호출 6개 안팎) ───────── */
const CR={on:false,list:[],x:0,z:0,mesh:null,hat:null,coins:[],cat:null,bub:null,bubT:0,raf:0,umb:false};
const COLS=["#ffd36b","#7f9cff","#b48cff","#6fd69a","#ff8fc4","#f4f4f4","#9ad0e6","#e8a87c"];
const MAXV=14;
function crowdMesh(){if(CR.mesh)return CR.mesh;const TH=window.THREE,g=G();
  const body=new TH.InstancedMesh(new TH.CylinderGeometry(0.3,0.38,1.1,8),new TH.MeshLambertMaterial({color:0xffffff}),MAXV+1);
  const head=new TH.InstancedMesh(new TH.SphereGeometry(0.27,10,8),new TH.MeshLambertMaterial({color:"#f1d2b3"}),MAXV+1);
  const umb=new TH.InstancedMesh(new TH.ConeGeometry(0.75,0.32,10,1,true),new TH.MeshLambertMaterial({color:"#3d6fa8",side:TH.DoubleSide}),MAXV+1);
  const coin=new TH.InstancedMesh(new TH.CylinderGeometry(0.07,0.07,0.02,10),new TH.MeshLambertMaterial({color:"#f2c14e",emissive:"#5a4000"}),12);
  const hat=new TH.Group(),hm=new TH.MeshLambertMaterial({color:"#3a2f2a"});const brim=new TH.Mesh(new TH.CylinderGeometry(0.4,0.4,0.04,16),hm),crown=new TH.Mesh(new TH.CylinderGeometry(0.24,0.24,0.2,16,1,true),hm);
  crown.position.y=-0.08;brim.position.y=0.02;hat.add(brim,crown);
  const cat=new TH.Group(),cm=new TH.MeshLambertMaterial({color:"#c8894a"});const cb=new TH.Mesh(new TH.BoxGeometry(0.28,0.3,0.5),cm);cb.position.y=0.2;const ch=new TH.Mesh(new TH.SphereGeometry(0.17,8,6),cm);ch.position.set(0,0.42,0.2);cat.add(cb,ch);
  for(const m of [body,head,umb,coin]){m.count=0;m.frustumCulled=false;m.name="busk-crowd";g.scene.add(m);}
  hat.visible=cat.visible=false;g.scene.add(hat,cat);CR.mesh={body,head,umb,coin};CR.hat=hat;CR.cat=cat;return CR.mesh;}
const DUM=window.THREE?new THREE.Object3D():null,COL=window.THREE?new THREE.Color():null;
function crowdStart(x,z,yaw){const m=crowdMesh(),g=G();CR.on=true;CR.x=x;CR.z=z;CR.list=[];CR.coins=[];CR.umb=K.rain();CR.yaw=yaw||0;
  const hx=x+Math.sin(CR.yaw)*1.3,hz=z+Math.cos(CR.yaw)*1.3;CR.hat.position.set(hx,T(()=>g.hAt(hx,hz),0)+0.12,hz);CR.hat.visible=true;CR.hx=hx;CR.hz=hz;
  for(const k in m)m[k].visible=true;if(!CR.raf){let last=performance.now();const loop=()=>{const n=performance.now(),dt=Math.min(0.1,(n-last)/1000);last=n;try{crowdTick(dt);}catch(e){console.warn("busker crowd",e);}
    CR.raf=CR.on||CR.list.length||CR.coins.length?requestAnimationFrame(loop):0;};CR.raf=requestAnimationFrame(loop);}}
function slot(i){const a=CR.yaw+i*2.39996,r=3.4+(i%3)*0.9;return [CR.x+Math.sin(a)*r,CR.z+Math.cos(a)*r];}
function addSpec(kind){if(CR.list.length>=MAXV)return null;const a=Math.random()*Math.PI*2,i=CR.list.length,[tx,tz]=slot(i);
  const s={x:CR.x+Math.sin(a)*18,z:CR.z+Math.cos(a)*18,tx,tz,st:"in",col:kind==="prof"?"#ff8f6b":COLS[Math.floor(Math.random()*COLS.length)],ph:Math.random()*6,clap:0,kind:kind||"npc",i};CR.list.push(s);return s;}
function setCrowd(n){n=cl(Math.round(n),0,MAXV);const w=CR.list.filter(s=>s.st!=="out"&&s.kind==="npc");if(w.length<n){if(Math.random()<0.5)addSpec();}
  else if(w.length>n+1){const s=w[w.length-1];leave(s);}}
function leave(s){const a=Math.atan2(s.x-CR.x,s.z-CR.z)+(Math.random()-0.5);s.tx=CR.x+Math.sin(a)*22;s.tz=CR.z+Math.cos(a)*22;s.st="out";}
function clap(p){for(const s of CR.list)if(s.st==="watch"&&Math.random()<p)s.clap=0.3;}
function coin(from){if(CR.coins.length>=12)return;const s=from||CR.list.find(x=>x.st==="watch");if(!s)return;CR.coins.push({x0:s.x,z0:s.z,t:0});}
function say(s,text){const g=G();if(!s||!g.makeLabel)return;bubOff();const b=g.makeLabel(String(text).slice(0,40));b.scale.multiplyScalar(0.42);g.scene.add(b);CR.bub=b;CR.bubS=s;CR.bubT=3.2;}
function bubOff(){if(!CR.bub)return;const g=G();g.scene.remove(CR.bub);T(()=>{CR.bub.material.map.dispose();CR.bub.material.dispose();});CR.bub=null;}
function crowdTick(dt){const m=CR.mesh,g=G();if(!m)return;let n=0,u=0;
  for(const s of CR.list){const dx=s.tx-s.x,dz=s.tz-s.z,d=Math.hypot(dx,dz);
    if(d>0.15){const v=Math.min(d,2.3*dt);s.x+=dx/d*v;s.z+=dz/d*v;s.ry=Math.atan2(dx,dz);}else if(s.st==="in"){s.st="watch";}
    if(s.st==="watch")s.ry=Math.atan2(CR.x-s.x,CR.z-s.z);if(s.st==="out"&&d<=0.15)s.gone=1;
    s.ph+=dt*(s.st==="watch"?2:9);s.clap=Math.max(0,s.clap-dt);const y=T(()=>g.hAt(s.x,s.z),0)+(s.st==="watch"?Math.abs(Math.sin(s.ph))*0.04:Math.abs(Math.sin(s.ph))*0.08)+(s.clap>0?0.12:0);
    DUM.position.set(s.x,y+0.69,s.z);DUM.rotation.set(0,s.ry||0,0);DUM.scale.set(1.25,1.25,1.25);DUM.updateMatrix();m.body.setMatrixAt(n,DUM.matrix);m.body.setColorAt(n,COL.set(s.col));
    DUM.position.y=y+1.72;DUM.updateMatrix();m.head.setMatrixAt(n,DUM.matrix);
    if(CR.umb&&s.st!=="out"){DUM.position.y=y+2.45;DUM.scale.set(1,1,1);DUM.updateMatrix();m.umb.setMatrixAt(u++,DUM.matrix);}n++;}
  CR.list=CR.list.filter(s=>!s.gone);m.body.count=m.head.count=n;m.umb.count=u;m.body.instanceMatrix.needsUpdate=m.head.instanceMatrix.needsUpdate=m.umb.instanceMatrix.needsUpdate=true;if(m.body.instanceColor)m.body.instanceColor.needsUpdate=true;
  let c=0;for(const k of CR.coins){k.t+=dt*1.4;const f=Math.min(1,k.t),x=k.x0+(CR.hx-k.x0)*f,z=k.z0+(CR.hz-k.z0)*f,y=T(()=>g.hAt(x,z),0)+1.3+Math.sin(f*Math.PI)*1.4-f*1.1;
    DUM.position.set(x,y,z);DUM.rotation.set(k.t*9,0,k.t*5);DUM.scale.set(1,1,1);DUM.updateMatrix();m.coin.setMatrixAt(c++,DUM.matrix);}
  CR.coins=CR.coins.filter(k=>k.t<1);m.coin.count=c;m.coin.instanceMatrix.needsUpdate=true;
  if(CR.cat.visible&&CR.catT){const ct=CR.catT,dx=ct[0]-CR.cat.position.x,dz=ct[1]-CR.cat.position.z,d=Math.hypot(dx,dz);if(d>0.1){const v=Math.min(d,1.6*dt);CR.cat.position.x+=dx/d*v;CR.cat.position.z+=dz/d*v;CR.cat.rotation.y=Math.atan2(dx,dz);}
    else if(CR.on)CR.cat.rotation.y=Math.atan2(CR.x-CR.cat.position.x,CR.z-CR.cat.position.z);else CR.cat.visible=false;CR.cat.position.y=T(()=>g.hAt(CR.cat.position.x,CR.cat.position.z),0);}
  if(CR.bub){CR.bubT-=dt;const s=CR.bubS;CR.bub.position.set(s.x,T(()=>g.hAt(s.x,s.z),0)+2.9,s.z);if(CR.bubT<=0||s.gone)bubOff();}
  if(!CR.on&&!CR.list.length){for(const k in m)m[k].visible=false;CR.hat.visible=false;}}
function crowdEnd(){CR.on=false;for(const s of CR.list)if(s.st!=="out")leave(s);if(CR.cat.visible){const a=Math.random()*6;CR.catT=[CR.x+Math.sin(a)*15,CR.z+Math.cos(a)*15];}bubOff();}
function catIn(){const c=CR.cat,a=Math.random()*6;c.position.set(CR.x+Math.sin(a)*14,0,CR.z+Math.cos(a)*14);CR.catT=[CR.x+Math.sin(CR.yaw)*2.2,CR.z+Math.cos(CR.yaw)*2.2];c.visible=true;}
const watchers=()=>CR.list.filter(s=>s.st==="watch"&&s.kind==="npc").length;

/* ───────── 말 ───────── */
const CHEER=[L("와아!","Woo!"),L("한 곡 더!","One more!"),L("👏👏👏","👏👏👏"),L("목소리 좋다","What a voice"),L("녹음해도 돼요? 저만 들을게요","Can I record? Just for me"),L("이 곡 제목 뭐예요?","What's this song called?"),L("공강이 행복해졌다","My free period just got better")];
const HECK=[L("박자 저보다 잘 맞추시네요","Your timing beats mine"),L("혹시 학점도 그렇게 잘 맞추세요?","Do you hit your grades that well too?"),L("이거 기말 범위인가요?","Is this on the final?"),L("앙코르는 셔틀 오기 전까지만!","Encore, but only until the shuttle comes!"),
 L("301동 언덕보다 높은 고음!","A high note higher than the Bldg 301 hill!"),L("제 과제도 즉흥으로 해 주세요","Improvise my assignment too, please"),L("중도에서도 들려요. 좋은 뜻으로요","They can hear you in the library. In a good way"),L("동아리 홍보는 아니죠?","This isn't a club promo, right?"),
 L("오리가 따라 부르는데요?","The ducks are singing along?"),L("틀린 음도 재즈라고 하면 됩니다","Call the wrong notes jazz")];
const MISSL=[L("괜찮아요, 박자는 마음속에!","It's fine, the beat is in your heart!"),L("방금 그거 일부러죠?","That was on purpose, right?"),L("손가락 풀고 다시 가요","Shake out your fingers and go again")];

/* ───────── 기술 ───────── */
const SK={
 encore:{n:L("앙코르","Encore"),ic:"🎶",mp:18,cd:120,st:0,d:L("곡이 끝난 뒤 바로 다음 곡: 관객 2배","Right after a song, play the next one with double the audience")},
 string:{n:L("줄 끊어짐 극복","String Snap Comeback"),ic:"🪢",mp:12,cd:45,st:0,d:L("끊어진 줄을 바로 잇고, 다음 실수 4번은 콤보가 안 끊긴다","Fix a snapped string on the spot; your next 4 misses won't break the combo")},
 ballad:{n:L("감성 발라드","Heartfelt Ballad"),ic:"💗",mp:20,cd:90,st:1,d:L("주변 NPC 기분 회복, 나와 근처 플레이어 HP 조금 회복","Lifts the mood of nearby NPCs, heals you and nearby players a little")},
 sing:{n:L("떼창 유도","Sing-Along"),ic:"🙌",mp:25,cd:150,st:1,d:L("관객이 후렴을 따라 부른다: 20초 점수 1.3배, 나와 근처 플레이어 기력 +25","The crowd sings the chorus: 1.3x score for 20 s, +25 stamina for you and nearby players")},
 compose:{n:L("즉흥 작곡","Improvised Composition"),ic:"✍️",mp:30,cd:300,st:2,d:L("새 곡을 지어 이름 붙여 저장한다(8곡까지)","Write a new tune, name it, and save it (up to 8)")},
 head:{n:L("축제 헤드라이너","Festival Headliner"),ic:"🎤",mp:60,cd:600,st:3,d:L("하루 한 번, 다음 곡이 헤드라이너 무대: 관객 +10, 팁 3배","Once a day, your next song is a headline set: +10 audience, triple tips")}};
const CD={};
const skLeft=id=>Math.max(0,Math.ceil(((CD[id]||0)-performance.now())/1000));
const skOpen=id=>{const k=SK[id];return !!k&&isBusker()&&(stage()>=k.st||(id==="head"&&T(()=>R().lv,1)>=30));};
function skills(){return Object.entries(SK).map(([id,k])=>({id,n:k.n,ic:k.ic,mp:k.mp,cd:k.cd,stage:k.st,d:k.d,open:skOpen(id),left:skLeft(id),use:()=>use(id)}));}
function pay(id){const k=SK[id];if(!skOpen(id)){K.toast(isBusker()?L("🔒 버스커 단계 {#}에 열려요","🔒 Unlocks at busker stage {#}",k.st):L("🎸 캠퍼스 버스커 신분 전용 기술이에요","🎸 That skill is for the Campus Busker identity"));return false;}
  if(skLeft(id)>0){K.toast(L("⏳ {s} 다시 쓰려면 {#}초","⏳ {s} ready in {#} s",k.n,skLeft(id)));return false;}
  if(id==="head"&&S().hday===K.day()){K.toast(L("🎤 헤드라이너 무대는 하루 한 번이에요","🎤 One headline set per day"));return false;}
  if(window.Vitals&&!Vitals.spendMP(k.mp,k.n))return false;CD[id]=performance.now()+k.cd*1000;return true;}
const near=(r)=>T(()=>window.__net.players().filter(p=>p.online&&p.sameCh&&Math.hypot(p.x-G().P.x,p.z-G().P.z)<r).length,0);
let NEXT={};/* 다음 곡에 붙는 효과: encore, head */
function use(id){if(!pay(id))return false;const m=fx(id);if(m)K.toast(m);return true;}
/* 효과만(대가는 pay 또는 Skills.use가 이미 냄). 돌려준 한 줄은 알림으로 */
function fx(id){const g=G();let msg="";CD[id]=Math.max(CD[id]||0,performance.now()+SK[id].cd*1000);
  if(id==="head"&&S().hday===K.day())return L("🎤 헤드라이너 무대는 하루 한 번이에요","🎤 One headline set per day");
  if(id==="encore"){NEXT.encore=1;msg=L("🎶 앙코르! 다음 곡은 관객이 두 배","🎶 Encore! Double audience for the next song");if(P&&P.done){const sd=P.tn.seed;setTimeout(()=>start(sd,{}),50);}}
  else if(id==="string"){if(P&&!P.done){P.broken=-1;P.shield=4;}msg=L("🪢 줄을 이빨로 꽉 묶었다. 다음 실수 4번은 콤보 유지","🪢 You knotted the string with your teeth. Next 4 misses keep the combo");}
  else if(id==="ballad"){let n=0;T(()=>{for(const p of g.npcs){if(!p.vis||Math.hypot(p.x-g.P.x,p.z-g.P.z)>30)continue;const m=Mind.mindOf(p);m.mood=cl(m.mood+8,0,100);m.stress=cl(m.stress-6,0,100);n++;}});
    T(()=>Vitals.heal(Math.round(Vitals.max*0.12),SK.ballad.n));netFx("h");ballad();clap(0.6);msg=L("💗 잔잔한 발라드. 주변 사람 {#}명의 기분이 풀렸다","💗 A gentle ballad. {#} people nearby feel better",n);}
  else if(id==="sing"){T(()=>RPG._.st(25));netFx("c");if(P&&!P.done)P.singUntil=(P.now?P.now():0)+20;clap(1);if(CR.on)say(CR.list.find(s=>s.st==="watch"),tr(L("🎵 라라라~ 라라라~","🎵 La la la~ la la la~")));msg=L("🙌 떼창! 근처 {#}명도 기력을 얻었다","🙌 Sing-along! {#} nearby players got stamina too",near(25));}
  else if(id==="compose"){compose();return "";}
  else if(id==="head"){S().hday=K.day();ST.save();NEXT.head=1;netFx("f");msg=L("🎤 헤드라이너 무대 준비! 다음 곡에 관객이 몰려온다","🎤 Headline set ready! The crowd will flood in for your next song");}
  K.snd("good");return msg;}
/* skills-ext.js(window.Skills)의 직업 고유 기술 칸에 버스커 연주 기술을 넣는다. MP와 대기는 Skills.use가 낸다 */
function regSkills(){if(!(window.Skills&&Skills.register))return false;for(const [id,k] of Object.entries(SK))
  T(()=>Skills.register("busker",{id:"bk_"+id,n:k.n,i:k.ic,st:k.st,mp:k.mp,cd:k.cd,dur:0,run:()=>fx(id)||""}));return true;}
function ballad(){const c=ac();if(!c)return;const b=bus(vol()*0.8),t=c.currentTime+0.05,tn=gen(7000+K.day()%50);for(let i=0;i<8;i++){const n=tn.notes[i];voice(S().inst,pitch(tn,n.d),t+i*0.42,0.5,0.15,b);}setTimeout(()=>killBus(b),4500);}

/* ───────── 함께하기 ───────── */
const net=()=>window.__net;
const online=()=>T(()=>net().status()==="online"&&!!net().me(),false);
let NQ=[],lastSend=0;
function netPush(o,prio){if(!online())return;const e=enc(Object.assign({inst:S().inst},o));if(!e)return;if(prio)NQ=NQ.filter(x=>!x.p);if(NQ.length>6)NQ.shift();NQ.push({e,p:prio?1:0});}
const netFx=f=>netPush({k:"fx",fx:f},false);
setInterval(()=>{if(!NQ.length||performance.now()-lastSend<820)return;const q=NQ.shift();lastSend=performance.now();T(()=>net()._send({t:"emote",e:q.e,to:null}));},200);
const REM=new Map();let fxT={};
function onNet(m){if(!m||m.t!=="emote"||!m.e)return;const d=dec(m.e);if(!d)return;if(T(()=>m.id===net().me().id,false))return;
  const p=T(()=>net().players().find(x=>x.id===m.id),null),g=G();if(!p||!g)return;const dist=Math.hypot(p.x-g.P.x,p.z-g.P.z);
  if(d.k==="fx"){if(dist>25||(fxT[d.fx]||0)>performance.now())return;fxT[d.fx]=performance.now()+60000;
    if(d.fx==="h")T(()=>Vitals.heal(Math.round(Vitals.max*0.08),L("{s}님의 발라드","{s}'s ballad",p.name)));
    else if(d.fx==="c"){T(()=>RPG._.st(20));K.toast(L("🙌 {s}님의 떼창에 같이 불렀다. 기력 +20","🙌 You sang along with {s}. +20 stamina",p.name));}
    else K.toast(L("🎤 {s}님의 헤드라이너 무대가 곧 시작돼요!","🎤 {s}'s headline set is about to start!",p.name));return;}
  const r=REM.get(m.id);if(d.k==="end"){if(r){r.b&&r.b.stop();killBus(r.bus);REM.delete(m.id);}remDuck();return;}
  if(!S().listen||dist>45||g.P.inside)return;const c=ac();if(!c)return;T(()=>c.resume&&c.resume());
  const amp=vol()*0.7*Math.pow(1-dist/45,1.5);
  if(d.k==="tune"){if(r){r.b&&r.b.stop();killBus(r.bus);}if(REM.size>=2&&!r)return;const tn=gen(d.seed),bb=bus(amp);
    const b=backing({bpm:tn.bpm,root:tn.root,mode:tn.mode,prog:tn.prog,t0:c.currentTime+0.1,beats:tn.beats,dest:bb,chords:true,mel:tn,inst:d.inst});REM.set(m.id,{b,bus:bb,at:performance.now()});remDuck();
    setTimeout(()=>{const x=REM.get(m.id);if(x&&x.b===b){killBus(bb);REM.delete(m.id);}},(tn.beats*60/tn.bpm+3)*1000);}
  else if(d.k==="jam"){let x=r;if(!x||x.b){if(x){x.b&&x.b.stop();killBus(x.bus);}x={bus:bus(amp),b:null,at:0};REM.set(m.id,x);}x.at=performance.now();x.bus.gain.value=amp;remDuck();
    d.n.forEach((n,i)=>voice(d.inst,60+SC.maj[n],c.currentTime+0.05+i*0.22,0.3,0.18,x.bus));}}
setInterval(()=>{for(const [id,x] of REM)if(!x.b&&performance.now()-x.at>8000){killBus(x.bus);REM.delete(id);}remDuck();},4000);
// 근처 다른 사람 연주를 듣는 동안 배경 음악을 줄인다(끝 신호를 놓쳐도 12초 뒤 저절로 풀림)
function remDuck(){T(()=>__audio.duck&&__audio.duck("busker-remote",REM.size>0,{ms:12000}));}
/* 말풍선: 부호 대신 '악기 + 음표'로 보이게 */
function wrapLabel(g){if(!g.makeLabel||g.makeLabel._bk)return;const mk=g.makeLabel;const f=function(text,...a){const d=typeof text==="string"&&text.length<=4?dec(text):null;
  if(d)text=d.k==="fx"?({h:"💗🎶",c:"🙌🎶",f:"🎤✨"}[d.fx]):IE[d.inst]+(d.k==="end"?"👏":d.k==="jam"?"🎵":"🎶");return mk.call(this,text,...a);};f._bk=1;g.makeLabel=f;}

/* ───────── 공연 (리듬) ───────── */
let P=null,JAM=null;const ENDS=[];
function ctxOK(){const g=G();if(!g)return false;if(!canPlay()){K.toast(L("🎸 악기가 없어요. 버스킹 카드에서 하모니카부터 사 볼까요?","🎸 No instrument. Maybe start with a harmonica from the busking card?"));return false;}
  if(g.P.inside){K.toast(L("🎸 버스킹은 바깥에서만 해요. 건물 안은 민원 각","🎸 Busking is outdoors only. Indoors means complaints"));return false;}
  if(g.P.riding){K.toast(L("🎸 탈것에서 내려서 해요","🎸 Get off your ride first"));return false;}return true;}
const playCls=on=>T(()=>{document.body.classList.toggle("busk-on",on);document.body.classList.toggle("minigame-open",on);});
function stopAll(silent){playCls(false);if(P){P.dead=true;if(P.raf)cancelAnimationFrame(P.raf);P.off&&P.off();P.b&&P.b.stop();killBus(P.bus);P=null;}
  if(JAM){JAM.dead=true;clearInterval(JAM.iv);JAM.off&&JAM.off();JAM.b&&JAM.b.stop();killBus(JAM.bus);JAM=null;}
  if(CR.on){crowdEnd();if(!silent)netPush({k:"end"},true);}duck(false);}
function start(seed,o){o=o||{};if(!ctxOK())return false;const t=tunes().find(x=>x.seed===seed);if(!t){K.toast(L("🎼 모르는 곡이에요","🎼 Unknown tune"));return false;}
  if(t.lock){K.toast(isBusker()?L("🔒 버스커 단계 {#}에 열려요","🔒 Unlocks at busker stage {#}",t.need):L("🔒 캠퍼스 버스커 신분이면 열려요","🔒 Opens with the Campus Busker identity"));return false;}
  const g=G(),inst=instOK(S().inst)?S().inst:instList()[0];S().inst=inst;stopAll(true);
  const tn=gen(seed),notes=chartOf(tn).map(n=>Object.assign({},n,{hit:-1})),spb=60/tn.bpm,end=(tn.beats+6)*spb,sp=spotHere()||ANY;
  const c=ac();T(()=>c.resume&&c.resume());const now=()=>c?c.currentTime:performance.now()/1000;
  const b=bus(vol()*0.85);duck(true);
  const enc_=NEXT.encore?1:0,head=NEXT.head?1:0,hot=isHotSpot(sp);NEXT={};const req=S().req===seed;
  P={tn,notes,spb,end,sp,inst,t0:now()+0.8,now:()=>now()-P.t0,st:{p:0,g:0,m:0,combo:0,max:0,score:0},flash:[0,0,0,0],fb:"",fbT:0,bus:b,enc:enc_,head,req,hot,fever:0,vip:0,
    broken:-1,shield:0,singUntil:0,ev:[],max:crowdMax(sp,inst),talkT:4+Math.random()*3,brkAt:inst==="cajon"?-1:(Math.random()<0.14?(0.3+Math.random()*0.35)*end:-1)};
  P.b=backing({bpm:tn.bpm,root:tn.root,mode:tn.mode,prog:tn.prog,t0:P.t0,beats:tn.beats+4,count:4,dest:b,chords:inst!=="keys",shaker:inst!=="cajon"});
  playCls(true);crowdStart(g.P.x,g.P.z,T(()=>g.P.yaw,0));const pre=Math.min(MAXV,Math.round(P.max*0.3)+(head?6:0)+(hot?2:0));for(let i=0;i<pre;i++)addSpec();
  if(hot)P.ev.push(L("🔥 오늘의 황금 버스킹 존! 유동 인구가 몰려 팁과 관객이 1.5배","🔥 Golden Busking Zone! Foot traffic surges for 1.5x tips and extra crowd"));
  if(CR.umb)P.ev.push(L("☔ 비가 오는데도 우산 쓴 관객들이 자리를 지켰다","☔ Despite the rain, the audience stayed under umbrellas"));
  if(Math.random()<(sp.id==="jaha"||sp.id==="budle"?0.16:0.09)){setTimeout(()=>{if(P&&!P.done){catIn();S().cats++;P.ev.push(L("🐈 고양이가 앞에 앉아 끝까지 들었다. 꼬리가 박자를 탔다","🐈 A cat sat in front and listened to the end. Its tail kept time"));}},4000+Math.random()*6000);}
  if(Math.random()<0.09){setTimeout(()=>{if(!P||P.done)return;const s=addSpec("prof");if(s){P.prof=1;S().profs++;setTimeout(()=>{if(s.st==="watch"){s.clap=0.6;say(s,"👏");setTimeout(()=>leave(s),3500);}},4500);
    P.ev.push(L("👏 지나가던 교수님이 걸음을 멈추고 박수를 쳤다. 출석은 안 불렀다","👏 A passing professor stopped and clapped. No attendance was taken"));}},6000+Math.random()*8000);}
  if(Math.random()<0.22){setTimeout(()=>{if(!P||P.done)return;const s=addSpec("vip");if(s){P.vip=1;coin(s);coin(s);say(s,tr(L("💳 후배님 노래 좋다! 만 원짜리 넣고 갑니다!","💳 Great song, junior! Dropping a 10,000-won bill in the hat!")));
    P.ev.push(L("💳 지나가던 동문 선배가 감동해 모자에 만 원짜리 지폐를 쾌척했다!","💳 A passing alumnus was moved and dropped a 10,000-won bill into your hat!"));}},5000+Math.random()*7000);}
  if(sp.id==="jaha"&&Math.random()<0.15)P.ev.push(L("🦆 자하연 오리가 꽥 하고 화음을 넣었다","🦆 A Jahayeon duck quacked in harmony"));
  if(T(()=>{const d=door(g.LIB);return Math.hypot(d[0]-g.P.x,d[1]-g.P.z)<70;},false)&&Math.random()<0.3)P.ev.push(L("🤫 중앙도서관 쪽에서 조용히 해 달라는 눈빛. 볼륨을 살짝 줄였다","🤫 A please-keep-it-down look from the Central Library. You turned it down a little"));
  if(head)P.ev.push(L("🎤 헤드라이너 무대! 관객이 몰려왔다","🎤 Headline set! The crowd poured in"));
  if(req)P.ev.push(L("📝 신청곡 성공! 신청한 관객이 환호했다","📝 Request played! The requester cheered"));
  netPush({k:"tune",seed},true);
  const sub=L("{s}, {s}, {#} BPM","{s}, {s}, {#} BPM",INST[inst].ic+" "+INST[inst].n,sp.n,tn.bpm)+(enc_?", "+L("앙코르","Encore"):"")+(hot?" 🔥":"");
  K.card("🎸 "+tuneName(seed),sub,`<canvas id="bkC" width="320" height="360" style="width:100%;max-width:420px;display:block;margin:0 auto;background:#15131a;border-radius:10px;touch-action:none"></canvas>
    <p class="note" style="text-align:center;margin:4px 0" id="bkLine"></p><div id="bkSk" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center"></div>
    <p class="note" style="text-align:center">${E(L("D F J K 또는 화살표, 휴대폰은 줄을 톡. 15콤보부터 🔥피버 보너스!","D F J K or arrows, tap lanes on phone. 15+ combo triggers 🔥Fever bonus!"))}</p>`);
  K.act(L("그만두기","Stop"),()=>{stopAll();open();});
  skBar(["string","sing","ballad"]);
  const cv=$("cbody").querySelector("#bkC"),x=cv&&cv.getContext&&cv.getContext("2d");
  const hitLane=lane=>{if(!P||P.dead||P.done)return;const t=P.now();P.flash[lane]=6;let best=null,bd=9;
    for(const n of P.notes){if(n.hit>=0||n.lane!==lane)continue;const d=t-n.t;if(Math.abs(d)<bd){bd=Math.abs(d);best=n;}if(n.t-t>0.3)break;}
    if(!best||bd>0.18)return;if(lane===P.broken){best.hit=0;miss();return;}const j=judge(t-best.t,inst),st=P.st;best.hit=j;
    if(j){st[j===2?"p":"g"]++;st.combo++;st.max=Math.max(st.max,st.combo);
      if(st.combo===15&&!P.fever){P.fever=1;clap(0.8);coin();P.ev.push(L("🔥 15콤보 피버 점화! 관객석에서 휴대폰 플래시 파도가 켜졌다","🔥 15-Combo Fever ignited! A wave of phone flashlights lit up the crowd"));}
      const cb=1+Math.min(st.combo,50)/50*(inst==="keys"?0.6:0.5),sing=(P.singUntil>t?1.3:1)*(st.combo>=15?1.2:1);
      st.score+=Math.round((j===2?300*(inst==="haegeum"?1.15:1):120)*cb*sing);if(c)voice(inst,pitch(tn,best.deg),c.currentTime,best.len,0.2,b);P.fb=j===2?L("완벽","Perfect"):L("좋음","Good");
      if(j===2)clap(0.15);if(st.combo%8===0)coin();}else miss();P.fbT=22;};
  const miss=()=>{const st=P.st;st.m++;if(P.shield>0){P.shield--;}else st.combo=0;P.fb=L("빗나감","Miss");P.fbT=20;};
  const KL={d:0,f:1,j:2,k:3,arrowleft:0,arrowdown:1,arrowup:2,arrowright:3};
  P.off=K.keys(e=>{const k=(e.key||"").toLowerCase();if(k in KL){if(!e.repeat)hitLane(KL[k]);return true;}});
  if(cv)cv.addEventListener("pointerdown",e=>{const r=cv.getBoundingClientRect();hitLane(cl(Math.floor((e.clientX-r.left)/r.width*4),0,3));e.preventDefault();});
  const W=320,H=360,HY=H-56,SPD=280,LW=W/4,CO=["#e86a6a","#f0b33a","#5ec27a","#5aa9e6"];let lastT=0,lineT=0;
  const draw=()=>{if(!P||P.dead)return;if(cv&&!cv.isConnected){stopAll();return;}const t=P.now(),st=P.st,dt=Math.max(0,Math.min(0.1,t-lastT));lastT=t;
    for(const n of P.notes)if(n.hit<0&&t-n.t>0.18){n.hit=0;miss();}
    if(P.brkAt>0&&t>=P.brkAt&&P.broken<0){P.brkAt=-1;P.broken=Math.floor(Math.random()*4);K.snd("bad");K.toast(inst==="harmonica"?L("💦 하모니카에 침이 고였다! 한 줄이 안 나온다. 🪢로 극복","💦 Spit in the harmonica! One lane is dead. Use 🪢 to recover"):L("💥 기타 줄이 끊어졌다! 한 줄이 안 나온다. 🪢로 극복","💥 A string snapped! One lane is dead. Use 🪢 to recover"));
      if(watchers())say(CR.list.find(s=>s.st==="watch"),tr(L("헉, 줄!","Whoa, the string!")));}
    const tot=st.p+st.g+st.m,acc=tot?(st.p+st.g*0.6)/tot:0.6;setCrowd(P.max*cl(acc*1.1,0.25,1));
    P.talkT-=dt;if(P.talkT<=0&&watchers()>=2){P.talkT=6+Math.random()*5;const s=CR.list.filter(q=>q.st==="watch")[Math.floor(Math.random()*watchers())];
      if(!P.reqd&&Math.random()<0.18){P.reqd=1;const pool=tunes().filter(q=>!q.lock&&q.seed!==tn.seed);if(pool.length){const q=pool[Math.floor(Math.random()*pool.length)];S().req=q.seed;ST.save();say(s,tr(L("신청곡! '{s}' 다음에 해 주세요","Request! '{s}' next, please",q.n)));}}
      else say(s,tr(st.combo===0&&st.m>3?MISSL[Math.floor(Math.random()*MISSL.length)]:Math.random()<0.38?HECK[Math.floor(Math.random()*HECK.length)]:CHEER[Math.floor(Math.random()*CHEER.length)]));}
    if((lineT-=dt)<=0){lineT=0.5;const el=$("bkLine");if(el)el.textContent=tr(L("관객 {#}명","Audience {#}",crowdCount()))+(st.combo>=15?" 🔥FEVER":"")+(P.shield?" 🪢"+P.shield:"")+(P.singUntil>t?" 🙌":"");skRefresh();}
    if(x){x.clearRect(0,0,W,H);for(let i=0;i<4;i++){x.fillStyle=i===P.broken?"#2a1414":P.flash[i]>0?"#2c2838":st.combo>=15?"#241d2e":"#1d1a24";x.fillRect(i*LW+1,0,LW-2,H);if(P.flash[i]>0)P.flash[i]--;}
      x.fillStyle=st.combo>=15?"#ffd16688":"#ffffff55";x.fillRect(0,HY,W,3);x.font="bold 14px sans-serif";x.textAlign="center";
      for(let i=0;i<4;i++){x.fillStyle="#ffffff66";x.fillText(i===P.broken?"💥":"DFJK"[i],i*LW+LW/2,H-22);}
      for(const n of P.notes){if(n.hit>0)continue;if(n.hit===0&&t-n.t>0.25)continue;const y=HY-(n.t-t)*SPD;if(y<-20)break;if(y>H)continue;
        x.fillStyle=n.hit===0||n.lane===P.broken?"#555":CO[n.lane];x.beginPath();x.arc(n.lane*LW+LW/2,y,13,0,Math.PI*2);x.fill();}
      x.fillStyle="#fff";x.textAlign="left";x.fillText(String(st.score),8,20);x.textAlign="right";x.fillText(st.combo>1?(st.combo>=15?"🔥 ":"")+st.combo+" "+tr(L("콤보","combo")):"",W-8,20);
      if(P.fbT>0){x.textAlign="center";x.font="bold 22px sans-serif";x.fillStyle=P.fb===L("완벽","Perfect")?"#ffe27a":P.fb===L("좋음","Good")?"#9fe0a0":"#e08080";x.fillText(tr(P.fb),W/2,HY-40);P.fbT--;}
      x.fillStyle="#ffffff22";x.fillRect(0,H-6,W*cl(t/P.end,0,1),6);}
    if(t>=P.end){finish();return;}P.raf=requestAnimationFrame(draw);};
  P.raf=requestAnimationFrame(draw);return true;}
const crowdCount=()=>{if(!P&&!JAM)return 0;const o=P||JAM;return watchers()*(o.enc?2:1)+(o.head?10:0)+(CR.cat.visible?0:0);};
function settle(o){/* o:{acc,score,seed,jam} → 보상, 기록 */const s=S(),sp=(P||JAM).sp,st=stage(),bk=isBusker(),inst=(P||JAM).inst,crowd=crowdCount(),hot=isHotSpot(sp);
  const b4Tour=tourDoneCount();if(sp&&sp.id&&sp.id!=="any")s.spots[sp.id]=(s.spots[sp.id]||0)+1;
  const newTour=b4Tour<TOUR_IDS.length&&tourDoneCount()>=TOUR_IDS.length;
  let tips=tipsFor({crowd,acc:o.acc,busker:bk,stage:st,mul:sp.mul*(hot?1.5:1)*tourMul(),head:(P||JAM).head,rain:CR.umb,req:(P||JAM).req,inst,bon:T(()=>Skills.bon("i_busk"),0)});
  if((P||JAM).vip)tips+=3000;
  const gr=grade(o.acc),xp=Math.round((8+o.acc*12+st*2)*(hot?1.3:1)),rep=(gr==="S"||gr==="A")&&crowd>=6?1:0;
  const r=K.grant("busk","busk:"+sp.id,{money:tips,xp,rep:rep+((P||JAM).prof?1:0)+(newTour?2:0),why:L("버스킹","Busking")});
  s.plays++;s.tips+=r.money||0;const fans=Math.floor(crowd*o.acc/4)+(hot?1:0);s.fans+=fans;if((P||JAM).req)s.req=null;
  if(newTour)K.toast(L("🏆 관악 5대 명당 버스킹 투어 완주! 이제부터 모든 버스킹 팁 +15%","🏆 Completed the 5-Spot Gwanak Busking Tour! +15% tips on all future shows"));
  if(!o.jam){if(!s.best[o.seed]||o.score>s.best[o.seed])s.best[o.seed]=o.score;K.score("busk_best",o.score,{better:"high",unit:L("점"," pts")});}else s.jbest=Math.max(s.jbest,o.score);
  if(bk)T(()=>{const z=JobsExt.Z.r,m=z.busker||(z.busker={}),h=K.hour();if(sp.id==="jaha")m.busk=(m.busk||0)+1;else if(sp.id==="budle"&&h>=16&&h<20)m.sunset=(m.sunset||0)+1;});
  ST.save();for(const f of ENDS)T(()=>f({tips:r.money||0,crowd,grade:gr,acc:o.acc,spot:sp.id,jam:!!o.jam,seed:o.seed}));
  return {r,tips,crowd,gr,fans};}
function finish(){const p=P;if(!p||p.done)return;p.done=true;playCls(false);if(p.raf)cancelAnimationFrame(p.raf);p.off&&p.off();
  const st=p.st,tot=st.p+st.g+st.m||1,acc=(st.p+st.g*0.6)/tot;const res=settle({acc,score:st.score,seed:p.tn.seed});clap(1);for(let i=0;i<Math.min(8,res.crowd);i++)setTimeout(coin,i*180);
  K.snd(res.gr==="S"?"levelup":"good");
  const evs=p.ev.length?`<ul style="text-align:left;margin:6px 0">${p.ev.map(e=>`<li>${E(e)}</li>`).join("")}</ul>`:"";
  K.card("🎸 "+tuneName(p.tn.seed),L("관객 {#}명","Audience {#}",res.crowd),`<div style="text-align:center"><div style="font-size:44px;font-weight:bold">${res.gr}</div><p><b>${st.score.toLocaleString()}</b>${st.m===0?" ✨ "+E(L("풀콤보","Full combo")):""}</p>
    <p class="note">${E(L("완벽 {#}, 좋음 {#}, 빗나감 {#}, 최대 콤보 {#}","Perfect {#}, Good {#}, Miss {#}, Max combo {#}",st.p,st.g,st.m,st.max))}</p>
    <p>🎩 ${E(L("모자에 쌓인 팁","Tips in the hat"))}: <b>${E(K.won(res.tips))}</b></p><p>${E(K.gotTxt(res.r))}</p>${res.r.money<res.tips?`<p class="note">${E(L("오늘 버스킹 수입이 많아 일부만 받았어요","You've earned a lot busking today, so only part counted"))}</p>`:""}
    ${res.fans?`<p class="note">${E(L("새 팬 {#}명","{#} new fans",res.fans))}</p>`:""}</div>${evs}`);
  const again=()=>{stopAll();open();};
  if(skOpen("encore"))K.act(SK.encore.ic+" "+L("앙코르 (MP {#})","Encore (MP {#})",SK.encore.mp),()=>{use("encore");},true);
  K.act(L("다른 곡","Another tune"),()=>{stopAll(true);open(true);});K.act(L("마무리","Wrap up"),again);
  /* 카드를 그냥 닫아도 관객은 흩어진다 */
  const w=setInterval(()=>{const c=$("card");if(!P||P!==p){clearInterval(w);return;}if(!c||c.hidden){clearInterval(w);stopAll();}},700);}

/* ───────── 자유 연주(잼) ───────── */
const GROOVE={chill:{n:L("느긋","Chill"),bpm:84},fresh:{n:L("산뜻","Breezy"),bpm:100},hype:{n:L("신남","Hype"),bpm:124}};
const PADN=[L("도","Do"),L("레","Re"),L("미","Mi"),L("솔","Sol"),L("라","La"),L("높은 도","High Do"),L("높은 레","High Re"),L("높은 미","High Mi")];
function jam(gk){if(!ctxOK())return false;gk=GROOVE[gk]?gk:"fresh";const g=G(),inst=instOK(S().inst)?S().inst:instList()[0];S().inst=inst;stopAll(true);
  const c=ac();T(()=>c.resume&&c.resume());const b=bus(vol()*0.85),sp=spotHere()||ANY,bpm=GROOVE[gk].bpm,spb=60/bpm,prog=[0,9,5,7],t0=(c?c.currentTime:0)+0.3;duck(true);
  const enc_=NEXT.encore?1:0,head=NEXT.head?1:0;NEXT={};
  JAM={gk,inst,sp,bus:b,t0,spb,groove:20,pts:0,n:0,last:[],out:[],enc:enc_,head,req:false,max:crowdMax(sp,inst),began:performance.now(),ev:[]};
  JAM.b=backing({bpm,root:48,mode:"maj",prog,t0,beats:1e9,dest:b,chords:false,shaker:inst!=="cajon"});
  playCls(true);crowdStart(g.P.x,g.P.z,T(()=>g.P.yaw,0));for(let i=0;i<Math.round(JAM.max*0.2)+(head?6:0);i++)addSpec();
  const pads=PADN.map((n,i)=>`<button type="button" data-n="${i}" style="min-height:64px;font-size:18px;border-radius:12px;background:hsl(${20+i*38},55%,32%);color:#fff;border:1px solid #ffffff33;touch-action:manipulation"><b>${i+1}</b><br><small>${E(n)}</small></button>`).join("");
  K.card("🎵 "+L("자유 연주","Free Jam"),L("{s}, {s} 그루브, {s}","{s}, {s} groove, {s}",INST[inst].ic+" "+INST[inst].n,GROOVE[gk].n,sp.n),`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;user-select:none">${pads}</div>
    <div style="height:10px;background:#ffffff22;border-radius:6px;margin:8px 0;overflow:hidden"><i id="bkG" style="display:block;height:100%;width:20%;background:#f0b33a"></i></div>
    <p class="note" style="text-align:center" id="bkLine"></p><div id="bkSk" style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center"></div>
    <p class="note" style="text-align:center">${E(L("숫자 1~8 또는 A S D F G H J K. 박자에 맞추고, 같은 음만 누르지 말고, 쉼표도 음악이다","Keys 1 to 8 or A S D F G H J K. Stay on the beat, don't just repeat one note, rests are music too"))}</p>`);
  K.act(L("마무리","Wrap up"),()=>jamEnd(),true);K.act(L("그만두기","Stop"),()=>{stopAll();open();});skBar(["sing","ballad"]);
  const cb=$("cbody");cb.querySelectorAll("[data-n]").forEach(el=>el.addEventListener("pointerdown",e=>{e.preventDefault();note(+el.dataset.n);el.style.filter="brightness(1.5)";setTimeout(()=>el.style.filter="",120);}));
  const KM={"1":0,"2":1,"3":2,"4":3,"5":4,"6":5,"7":6,"8":7,a:0,s:1,d:2,f:3,g:4,h:5,j:6,k:7};
  JAM.off=K.keys(e=>{const k=(e.key||"").toLowerCase();if(k in KM){if(!e.repeat)note(KM[k]);return true;}});
  netPush({k:"jam",n:[]},true);
  JAM.iv=setInterval(()=>{if(!JAM)return;const card=$("card");if(!card||card.hidden||!$("bkG")){stopAll();return;}JAM.groove=Math.max(0,JAM.groove-1.2);
    setCrowd(JAM.max*cl(JAM.groove/80,0.15,1));const gb=$("bkG");if(gb)gb.style.width=Math.round(JAM.groove)+"%";const el=$("bkLine");if(el)el.textContent=tr(L("관객 {#}명","Audience {#}",crowdCount()));skRefresh();
    if(JAM.out.length){netPush({k:"jam",n:JAM.out.splice(0,2)});JAM.out.length=0;}
    if(Math.random()<0.06&&watchers()>=2)say(CR.list.find(s=>s.st==="watch"),tr(JAM.groove>60?CHEER[Math.floor(Math.random()*CHEER.length)]:HECK[Math.floor(Math.random()*HECK.length)]));
    if(performance.now()-JAM.began>120000)jamEnd();},300);
  return true;}
function note(d){const j=JAM;if(!j)return;const c=ac(),now=c?c.currentTime:0;voice(j.inst,60+SC.maj[d],now,0.35,0.22,j.bus);
  const ph=(now-j.t0)/(j.spb/2),off=Math.abs(ph-Math.round(ph))*(j.spb/2);let p=off<0.07?3:1;
  const bar=Math.floor((now-j.t0)/(j.spb*4)),ch=[0,9,5,7][((bar%4)+4)%4],pc=SC.maj[d]%12,th=MINOR3.maj[ch]?3:4;if([ch%12,(ch+th)%12,(ch+7)%12].includes(pc))p+=2;
  if(j.last.length>=3&&j.last.slice(-3).every(x=>x===d))p=0;j.last.push(d);if(j.last.length>8)j.last.shift();
  const gap=now-(j.lastT||0);j.lastT=now;if(gap<0.12)p=Math.min(p,1);
  j.groove=cl(j.groove+p*1.6,0,100);j.pts+=p;j.n++;if(p>=4){clap(0.25);if(j.n%10===0)coin();}j.out.push(d);}
function jamEnd(){const j=JAM;if(!j)return;const secs=(performance.now()-j.began)/1000;const acc=cl((j.pts/Math.max(1,j.n))/4.2*Math.min(1,secs/30)*(0.6+j.groove/250),0,1);
  P=null;const res=settle({acc,score:j.pts,jam:true});clap(1);for(let i=0;i<Math.min(6,res.crowd);i++)setTimeout(coin,i*180);const ev=j.ev.slice();
  playCls(false);JAM.dead=true;clearInterval(j.iv);j.off&&j.off();j.b&&j.b.stop();killBus(j.bus);const jj=JAM;JAM=null;crowdEnd();netPush({k:"end"},true);duck(false);K.snd("good");
  K.card("🎵 "+L("자유 연주 끝","Jam finished"),L("{#}초, 음 {#}개","{#} s, {#} notes",Math.round(secs),jj.n),`<div style="text-align:center"><div style="font-size:40px;font-weight:bold">${res.gr}</div>
    <p>${E(L("관객 {#}명","Audience {#}",res.crowd))}</p><p>🎩 ${E(L("모자에 쌓인 팁","Tips in the hat"))}: <b>${E(K.won(res.tips))}</b></p><p>${E(K.gotTxt(res.r))}</p></div>${ev.length?`<ul>${ev.map(e=>`<li>${E(e)}</li>`).join("")}</ul>`:""}`);
  K.act(L("다시 잼","Jam again"),()=>jam(jj.gk),true);K.act(L("버스킹 카드","Busking card"),()=>open());}

/* ───────── 즉흥 작곡 ───────── */
function compose(){const seed=200+Math.floor(Math.random()*(AZ.length*AZ.length-200)),tn=gen(seed),a=NA[Math.floor(Math.random()*NA.length)],b=NB[Math.floor(Math.random()*NB.length)];
  const ko=a[0]+" "+b[0];T(()=>I18N.L(ko,a[1]+" "+b[1]));const c=ac();let pb=null;
  const preview=()=>{if(pb){pb.b.stop();killBus(pb.bus);}const bb=bus(vol()*0.8);pb={bus:bb,b:backing({bpm:tn.bpm,root:tn.root,mode:tn.mode,prog:tn.prog,t0:c.currentTime+0.1,beats:16,dest:bb,chords:true,mel:{...tn,notes:tn.notes.filter(n=>n.b<16)},inst:S().inst})};};
  K.card("✍️ "+SK.compose.n,L("{s}, {#} BPM, {s}","{s}, {#} BPM, {s}",tn.mode==="maj"?L("장조","Major"):L("단조","Minor"),tn.bpm,L("{#}마디","{#} bars",tn.beats/4)),
    `<p>${E(L("벤치에 앉아 흥얼거리다 선율 하나가 떠올랐다. 이름을 붙여 저장하면 곡 목록에 들어가고, 근처 사람들도 같은 곡으로 듣는다.","Humming on a bench, a melody came to you. Name and save it to add it to your list; people nearby will hear the same tune."))}</p>
    <p><input id="bkName" maxlength="16" value="${E(tr(ko))}" style="width:100%;font:inherit;padding:8px;border-radius:9px;border:1px solid #ffffff33;background:#101921;color:#f3ecd9"></p>`);
  const inp=$("bkName");if(inp)for(const t of ["keydown","keyup","keypress"])inp.addEventListener(t,e=>e.stopPropagation());
  K.act("▶ "+L("미리 듣기","Preview"),preview);
  K.act("💾 "+L("저장","Save"),()=>{const nm=(($("bkName")||{}).value||"").trim().slice(0,16)||ko;const s=S();s.mine.unshift({seed,name:nm});if(s.mine.length>8)s.mine.pop();ST.save();if(pb){pb.b.stop();killBus(pb.bus);}
    K.toast(L("✍️ 새 곡 '{s}' 저장!","✍️ New tune '{s}' saved!",nm));K.snd("levelup");open();},true);
  K.act(L("버리기","Discard"),()=>{if(pb){pb.b.stop();killBus(pb.bus);}open();});preview();}

/* ───────── 화면 ───────── */
function skBar(ids){const el=$("bkSk");if(!el||!isBusker())return;el.innerHTML=ids.map(id=>{const k=SK[id];return `<button type="button" data-sk="${id}" style="min-height:46px;min-width:88px;border-radius:12px" ${skOpen(id)?"":"disabled"}>${k.ic} ${E(k.n)}<br><small>MP ${k.mp}</small></button>`;}).join("");
  el.querySelectorAll("[data-sk]").forEach(b=>b.addEventListener("pointerdown",e=>{e.preventDefault();use(b.dataset.sk);skRefresh();}));}
function skRefresh(){const el=$("bkSk");if(!el)return;el.querySelectorAll("[data-sk]").forEach(b=>{const l=skLeft(b.dataset.sk);b.style.opacity=l>0?0.5:1;const sm=b.querySelector("small");if(sm)sm.textContent=l>0?l+"s":"MP "+SK[b.dataset.sk].mp;});}
function buy(k){const it=INST[k],g=G();if(!it||!it.price)return;const need=T(()=>Cheat.need(it.price),it.price);if(g.P.pay<need){K.toast(L("💸 {s}이(가) 필요해요","💸 You need {s}",K.won(it.price)));return;}
  g.P.pay-=T(()=>Cheat.cost(it.price),it.price);K.item(it.item,ITEMDEF[it.item],1);S().inst=k;ST.save();K.toast(L("🎵 {s}을(를) 샀어요","🎵 Bought: {s}",it.n));K.snd("good");open();}
function guideToSpot(id){const sp=SPOTS.find(x=>x.id===id),c=sp&&T(sp.c,null);if(!c)return;
  G().closeCard();
  if(window.QuestNav&&QuestNav.trackPoint){T(()=>QuestNav.trackPoint(c[0],c[1],"🎸 "+tr(sp.n)));setTimeout(()=>T(()=>QuestNav.autoTo&&QuestNav.autoTo()),80);}
  else K.toast(L("📍 {s} 쪽으로 이동해 보세요!","📍 Head over toward {s}!",sp.n));}
function open(pickOnly){const g=G();if(!g)return;const s=S(),bk=isBusker(),st=stage(),sp=spotHere(),insts=instList(),hid=hotSpotId(),hsp=SPOTS.find(x=>x.id===hid);if(!instOK(s.inst)&&insts.length){s.inst=insts[0];ST.save();}
  const ib=Object.entries(INST).map(([k,v])=>{const ok=instOK(k);return `<button type="button" data-i="${k}" style="min-height:48px;border-radius:12px" ${s.inst===k?'class="pri"':""} ${ok?"":"disabled"} title="${E(v.perk)}">${v.ic} ${E(v.n)}${!ok&&bk&&stage()<v.st?" 🔒"+v.st:""}</button>`;}).join(" ");
  const tourBadges=TOUR_IDS.map(id=>{const o=SPOTS.find(x=>x.id===id),done=(s.spots&&s.spots[id]>0),hot=id===hid;
    return `<button type="button" data-go="${id}" style="min-height:32px;padding:3px 8px;border-radius:999px;font-size:12px;border:1px solid ${hot?"#f0b33a":done?"#6fd69a66":"#ffffff22"};background:${hot?"#3a2a12":"#17222c"}">${done?"✅":"📍"} ${E(o.n)}${hot?" 🔥":""}</button>`;}).join(" ");
  const tourBox=`<div style="border:1px solid #f0b33a55;background:#1b243099;border-radius:10px;padding:7px 9px;margin:6px 0">
    <div style="font-size:12.5px"><b>🔥 ${E(L("지금 황금 버스킹 존","Current Golden Busking Zone"))}: ${E(hsp?hsp.n:"")}</b> <small class="note">(${E(L("팁 1.5배, 관객 +3, 누르면 길 안내","1.5x tips, +3 crowd, tap for route"))})</small></div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">${tourBadges}</div>
    <small class="note">🗺️ ${E(L("관악 5대 명당 투어 스탬프 {#}/5","5-Spot Gwanak Busking Tour {#}/5",tourDoneCount()))}${tourDoneCount()>=5?" ✨ "+E(L("완주 보너스: 모든 공연 팁 +15%!","Tour complete: +15% tips on all shows!")):" — "+E(L("5곳 모두 공연하면 영구 팁 +15%","Play all 5 prime spots for permanent +15% tips"))}</small></div>`;
  const rows=tunes().map(t=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0;display:flex;gap:6px;align-items:center;${t.lock?"opacity:.55":""}">
    <div style="flex:1"><b>${E(t.n)}</b>${t.mine?" ✍️":""}${s.req===t.seed?" 📝":""}<br><small class="note">${(()=>{const tn=gen(t.seed);return E(L("{#} BPM, {s}","{#} BPM, {s}",tn.bpm,tn.mode==="maj"?L("장조","Major"):L("단조","Minor")));})()}${s.best[t.seed]?", "+E(L("최고 {#}","best {#}",s.best[t.seed])):""}</small></div>
    ${t.lock?`<small>🔒 ${E(bk?L("단계 {#}","Stage {#}",t.need):L("버스커 전용","Busker only"))}</small>`:`<button type="button" data-p="${t.seed}" style="min-height:44px;min-width:64px;border-radius:10px" ${sp?"":"disabled"}>${E(L("연주","Play"))}</button>`}</div>`).join("");
  const shop=bk?"":`<p class="note">${E(L("버스커 신분이 아니어도 악기가 있으면 연주할 수 있어요(관객과 팁 절반, 기술 없음).","Even without the Busker identity you can play with an instrument (half audience and tips, no skills)."))}</p><p>${Object.entries(INST).filter(([,v])=>v.price).map(([k,v])=>`<button type="button" data-b="${k}" ${hasInst(k)?"disabled":""}>${v.ic} ${E(v.n)} ${E(K.won(v.price))}${hasInst(k)?" ✓":""}</button>`).join(" ")}</p>`;
  const sks=bk?`<h4 style="margin:8px 0 2px">${E(L("버스커 기술","Busker skills"))}</h4>${skills().map(k=>`<div style="margin:3px 0;${k.open?"":"opacity:.55"}"><button type="button" data-u="${k.id}" ${k.open?"":"disabled"} style="min-height:40px;border-radius:10px">${k.ic} ${E(k.n)} <small>MP ${k.mp}</small></button> <small class="note">${E(k.d)}${k.open?"":" 🔒"+E(L("단계 {#}","Stage {#}",k.stage))}${k.left?" ⏳"+k.left+"s":""}</small></div>`).join("")}`:"";
  const where=sp?(sp===ANY?L("여기는 그냥 길가예요. 명당(자하연, 학생회관 앞, 버들골, 음대 앞, 정문 광장, 축제 무대)이면 관객이 더 모여요.","This is just a roadside. Prime spots (Jahayeon, Student Center front, Beodeulgol, Music College front, Main Gate Plaza, festival stage) draw bigger crowds."):L("📍 명당: {s} (팁 ×{s}, 관객 최대 {#}명)","📍 Prime spot: {s} (tips x{s}, up to {#} audience)",sp.n,+(sp.mul*(isHotSpot(sp)?1.5:1)).toFixed(2),crowdMax(sp,s.inst))):L("🏠 건물 안에서는 연주할 수 없어요. 밖으로 나가요.","🏠 You can't play indoors. Head outside.");
  K.card("🎸 "+L("버스킹","Busking"),bk?L("{s}, 단계 {#}","{s}, stage {#}",T(()=>JobsExt.name("busker",st),L("캠퍼스 버스커","Campus Busker")),st):L("악기 연주","Playing an instrument"),
    `<p class="note">${E(where)}</p>${tourBox}<p>${ib}</p><p class="note">${E((INST[s.inst]||INST.guitar).perk)}</p>${shop}
    ${sp&&canPlay()?`<p><button type="button" data-j="chill">🎵 ${E(L("자유 연주","Free jam"))}: ${E(GROOVE.chill.n)}</button> <button type="button" data-j="fresh">${E(GROOVE.fresh.n)}</button> <button type="button" data-j="hype">${E(GROOVE.hype.n)}</button></p>`:""}
    ${rows}${pickOnly?"":sks}
    <p class="note">${E(L("지금까지 {#}번 공연, 팁 {s}, 팬 {#}명, 고양이 관객 {#}번","{#} shows so far, tips {s}, {#} fans, cat audience {#} times",s.plays,K.won(s.tips),s.fans,s.cats))}</p>
    <p><label><input type="checkbox" id="bkListen" ${s.listen?"checked":""}> ${E(L("함께하기: 근처 다른 사람의 연주 듣기","Multiplayer: hear other players' performances nearby"))}</label></p>`);
  const cb=$("cbody");cb.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>start(+b.dataset.p));cb.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>jam(b.dataset.j));
  cb.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>guideToSpot(b.dataset.go));
  cb.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{s.inst=b.dataset.i;ST.save();open(pickOnly);});cb.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>buy(b.dataset.b));
  cb.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{use(b.dataset.u);if(b.dataset.u!=="compose"&&b.dataset.u!=="encore")open(pickOnly);});
  const li=$("bkListen");if(li)li.onchange=()=>{s.listen=li.checked;ST.save();};
  K.act(L("닫기","Close"),()=>g.closeCard());}

/* ───────── 🎸 버튼 (오른쪽 줄 정렬: 💡 건의함 바로 위, 휴대폰 가로/시트 대응) ───────── */
let btn=null;
function mkBtn(){if(btn)return btn;const st=document.createElement("style");st.textContent=`
#bk-btn{position:fixed;z-index:7;right:var(--hud-suggest-right,max(14px,env(safe-area-inset-right,0px)));bottom:calc(var(--hud-suggest-bottom,310px) + 60px);width:50px;height:50px;border-radius:50%;font-size:23px;display:grid;place-items:center;background:#3a1d22e8;border:1.5px solid #e06c75;color:#fff;box-shadow:0 4px 14px #0006;padding:0;cursor:pointer;touch-action:manipulation}
#bk-btn:hover,#bk-btn:focus-visible{border-color:#ffd166;transform:scale(1.04)}
#bk-btn[hidden]{display:none!important}
body.ui-clean #bk-btn,body.smash #bk-btn,body.ph-sheet #bk-btn,body.hx-imm #bk-btn,body.ui-typing #bk-btn{display:none!important}
body.phone.ph-land #bk-btn{top:calc(var(--ph-st,0px) + 8px);bottom:auto;right:calc(var(--hud-right-w,108px) + 116px + env(safe-area-inset-right,0px));width:46px;height:46px;font-size:21px}
#bk-btn.on{background:#bc4749;border-color:#ffd166;box-shadow:0 0 0 3px #ffd16644,0 4px 14px #0008}`;document.head.appendChild(st);
  btn=document.createElement("button");btn.type="button";btn.id="bk-btn";btn.hidden=true;btn.textContent="🎸";btn.title=L("연주 (버스킹)","Play (busking)");btn.setAttribute("aria-label",btn.title);
  btn.onclick=()=>{if(P||JAM){const c=$("card");if(c&&c.hidden){stopAll();K.toast(L("🎸 공연을 마쳤어요","🎸 Show over"));}return;}open();};document.body.appendChild(btn);return btn;}
function btnTick(){const g=G();if(!g||!T(()=>R().started,false))return;const b=mkBtn(),sp=spotHere();const show=!!sp&&(isBusker()||(canPlay()&&sp!==ANY));b.hidden=!show&&!(P||JAM);b.classList.toggle("on",!!(P||JAM));
  if(window.Panels&&!b.dataset.pn)T(()=>window.Panels.make(b,{id:"busker",title:L("버스킹","Busking"),icon:"🎸",handle:b,min:false,close:false,dragButtons:true}));
  if((P||JAM)&&CR.on&&Math.hypot(g.P.x-CR.x,g.P.z-CR.z)>12){stopAll();K.toast(L("🎸 자리를 뜨자 관객도 흩어졌다","🎸 You walked off and the crowd scattered"));}}

K.ready(g=>{wrapLabel(g);duck(false);for(const k in ITEMDEF)T(()=>{const I=RPGX._.ITEMS;if(!I[k])I[k]=ITEMDEF[k];});
  T(()=>net().on("msg",onNet));if(!T(()=>net().on,null)){let n=0;const w=setInterval(()=>{if(T(()=>net().on,null)){net().on("msg",onNet);clearInterval(w);}else if(n++>60)clearInterval(w);},1000);}
  setInterval(btnTick,700);if(!regSkills()){let n=0;const w=setInterval(()=>{if(regSkills()||n++>40)clearInterval(w);},1000);}
  K.entry("busker",{icon:"🎸",label:L("버스킹","Busking"),sub:L("바깥 어디서나 라이브 연주, 자유 연주, 관객과 팁","Live music anywhere outdoors, free jam, crowd and tips"),fn:()=>open()});});
window.Busker={open,start,jam,stop:()=>stopAll(),use,fx,skills,tunes,tune:gen,INST,SPOTS,SK,get S(){return S();},isBusker,canPlay,stage,playing:()=>!!(P||JAM),crowd:()=>crowdCount(),
  hotSpotId,tourDoneCount,guideToSpot,onEnd:f=>{if(typeof f==="function")ENDS.push(f);},_:Object.assign({},PURE,{note,jamEnd,finish,_P:()=>P,_J:()=>JAM,CR})};
})();
