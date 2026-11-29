/* 학과 미니게임 (deptgames.js, window.DeptGames). minigames2.js 다음에 로드한다(작은 화면 틀, 좋아요 버튼은 MiniGames 것).
   학과마다 그 학과다운 짧은 놀이 하나. 그 학과 건물에 들어가면 건물 카드에 '🎓' 버튼으로 나온다.
   인문대(1~8, 14동) 맞춤법 지키미, 수리과학부(27, 129동) 칠판 암산, 물리(56, 19동) 포물선 던지기, 자연과학관(22~28, 500동) 적정, 현미경 초점, 
   컴퓨터(301, 302, 138동) 버그 잡기, 경영(58, 59동) 학식 지수 단타, 음대(53~55동) 메트로놈, 미대(49~52동) 한 획 원 그리기, 
   농생대(200, 201, 203동) 줄 맞춰 모내기, 수의대(85, 80동) 청진기, 약대(20, 21, 29, 141, 142동) 알약 분류.
   학과 배정은 건물 이름(campus.json)에 기댄다. 자연과학관은 여러 학과가 섞여 있어 '자연대 실험'으로만 부른다.
   맞춤법 문제는 표준 맞춤법의 널리 알려진 예만 골랐다. 단타 놀이의 돈은 게임 속 연습 돈이다. 진행은 localStorage "gwanak-deptgames-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],shuf=a=>a.slice().sort(()=>rr()-.5);
const $=id=>document.getElementById(id);
const KEY="gwanak-deptgames-v1";
let G=null,MG=null,R=null,X=null;
const D=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){return {};}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
window.__deptgames=D;
const rec=id=>D[id]||(D[id]={best:0,plays:0,day:-9});
function done(st,id,score,result,o){st.over=true;st.result=result;const d=rec(id);const f=d.day!==G.dayIdx();d.day=G.dayIdx();d.plays++;const nb=score>d.best;if(nb)d.best=score;
  if(f)MG.xp(Math.max(5,Math.min(o.xp||40,Math.round(score/(o.div||1)))),o.name);for(const [c,t] of o.titles||[])if(c)MG.title(t);save();
  MG.tip(`${result}${nb?", 새 기록!":""}`);MG.sub(`최고 ${d.best}${o.unit||"점"}`);MG.snd(o.good?"badge":"click");}
const head=(c,W,l,r,bg)=>{c.fillStyle=bg||"#12222c";c.fillRect(0,0,W,40);c.fillStyle="#fff";c.font="700 14px sans-serif";c.textAlign="left";c.fillText(l,12,26);c.textAlign="right";c.fillText(r,W-12,26);};
const bubble=(c,txt,W,y)=>{c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(txt).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,y,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(txt,W/2,y+18);};
const box=(c,x,y,w,h,fill,txt,fs,col)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.fillStyle=col||"#12222c";c.font=`700 ${fs||15}px sans-serif`;c.textAlign="center";c.fillText(txt,x+w/2,y+h/2+(fs||15)/3);};
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};
const say=(st,t,s)=>{st.say=t;st.sayT=s||1.5;};

/* ── 1) 인문대: 맞춤법 지키미 ── */
const SPELL=[["그러면 안 ___.","돼","되"],["숙제를 ___ 했다.","안","않"],["공부하지 ___았다.","않","안"],["이게 ___ 일이야?","웬","왠"],["___지 기분이 좋다.","왠","웬"],["오늘이 ___이지?","며칠","몇일"],["___ 없는 실수","어이","어의"],["내일 꼭 ___.","할게","할께"],["소문이 ___ 퍼졌다.","금세","금새"],["조장 ___을 맡았다.","역할","역활"], /*i18n-skip*/
 ["___는 내가 할게.","설거지","설겆이"],["참 ___한 일이다.","희한","희안"],["___에 만난 동기","오랜만","오랫만"],["학생___ 할 일","로서","로써"],["___를 베고 잤다.","베개","배게"],["___하는 선배들","내로라","내노라"],["이제 ___?","어떡해","어떻해"],["책상을 ___ 닦았다.","깨끗이","깨끗히"],["___ 확인했다.","일일이","일일히"],["교수님이 ___ 주셨다.","가르쳐","가르켜"]]; /*i18n-skip*/
// 영어판: 한국어 맞춤법 대신 영어에서 흔히 헷갈리는 짝(같은 규칙: [문장, 맞는 말, 틀린 말])
const SPELL_EN=[["___ going to be late.","You're","Your"],["Leave it on ___ desk.","their","there"],["The cafeteria lost ___ charm.","its","it's"],["This line is longer ___ yesterday's.","than","then"],["Rain won't ___ the festival.","affect","effect"],
 ["Don't ___ your student ID.","lose","loose"],["I ___ have studied more.","should've","should of"],["We walked ___ the campus.","through","threw"],["___ book is this?","Whose","Who's"],["Take a deep ___.","breath","breathe"],
 ["Please be ___ in the reading room.","quiet","quite"],["We ___ the bus stop.","passed","past"],["Thanks ___!","a lot","alot"],["I will ___ finish it.","definitely","definately"],["Keep the files ___.","separate","seperate"],
 ["Hand in the essay ___ Friday.","by","buy"],["I need some ___.","advice","advise"],["Did you ___ my email?","receive","recieve"],["Everyone came ___ me.","except","accept"],["I can't decide ___ to go.","whether","weather"]];
const SPELLS=()=>window.I18N&&I18N.lang==="en"?SPELL_EN:SPELL;
function spellGame(){const W=360,H=380,DUR=25;let st;
  const next=()=>{const q=st.pool.pop()||pk(SPELLS());const left=rr()<.5;st.q={s:q[0],a:left?q[1]:q[2],b:left?q[2]:q[1],ok:q[1]};};
  const pickSide=s=>{if(!st||st.over||st.fz>0)return;const ch=s?st.q.b:st.q.a;if(ch===st.q.ok){st.n++;st.flash={ok:true,t:.35,w:st.q.ok};MG.snd("good");}else{st.clock+=2;st.fz=.7;st.flash={ok:false,t:.9,w:st.q.ok};say(st,`정답은 '${st.q.ok}' (−2초)`,1.1);MG.snd("click");}next();};
  const g={id:"spell",title:"📝 맞춤법 지키미 (인문대)",w:W,h:H,buttons:[["◀ 왼쪽",()=>pickSide(0),true,true],["오른쪽 ▶",()=>pickSide(1),true,true],["다시",()=>g.start()]],
   start(){st={clock:0,n:0,fz:0,over:false,flash:null,say:"",sayT:0,pool:shuf(SPELLS())};next();MG.tip("빈칸에 맞는 말을 고른다. 틀리면 2초가 줄어든다.");MG.sub(`최고 ${rec("spell").best}문제`);},
   key(k,d){if(!d)return false;if(k==="ArrowLeft"){pickSide(0);return true;}if(k==="ArrowRight"){pickSide(1);return true;}return false;},tap(x){pickSide(x<W/2?0:1);},
   step(dt){st.clock+=dt;st.fz-=dt;st.sayT-=dt;if(st.flash)st.flash.t-=dt;if(st.over)return;if(st.clock>=DUR){const n=st.n;done(st,"spell",n,n>=15?"국립국어원에서 연락이 올 것 같다":n>=10?"맞춤법 지키미. 단톡방의 빛":n>=5?"단톡방에서 지적받지 않을 정도":"…오늘부터 사전을 들고 다니자",{name:"맞춤법",xp:40,div:.4,unit:"문제",good:n>=10,titles:[[n>=12,"맞춤법 지키미"],[n>=18,"걸어 다니는 국어사전"]]});}},
   draw(c){c.fillStyle="#f6efe1";c.fillRect(0,0,W,H);head(c,W,"인문관, 국어 시간",`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.n}문제`,"#6b3d2e");
     c.fillStyle="#12222c";c.font="700 22px serif";c.textAlign="center";c.fillText(st.q.s,W/2,130);
     box(c,24,200,140,80,"#fff",st.q.a,26);box(c,196,200,140,80,"#fff",st.q.b,26);
     if(st.flash&&st.flash.t>0){c.fillStyle=st.flash.ok?"#2b8a3e":"#c92a2a";c.font="700 18px sans-serif";c.textAlign="center";c.fillText(st.flash.ok?"⭕":"❌ "+st.flash.w,W/2,320);}
     if(st.sayT>0)bubble(c,st.say,W,46);if(st.over)MG.banner(c,W,`${st.n}문제!`,st.result);},get state(){return st;}};return g;}

/* ── 2) 수리과학부: 칠판 암산 ── */
const PROOF=[["모든 짝수(4 이상)는 두 소수의 합임을 보이시오","(아직 아무도 증명 못 했다. 하지만 칠판에선 늘 자명하다)"],["1 + 1 = 2 임을 증명하시오","(수백 쪽짜리 증명이 있다는 소문. 그래도 자명하다)"],["이 정리의 역도 성립함을 보이시오","(독자에게 맡긴다. 즉, 자명하다)"]];
function mathGame(){const W=360,H=400,DUR=25;let st;
  const mk=()=>{st.k++;if(st.k%5===0){const p=pk(PROOF);st.q={t:p[0],opts:shuf(["자명하다","반례가 있다","다음 시간에"]),ans:"자명하다",note:p[1]};return;}
    const a=3+Math.floor(rr()*17),b=3+Math.floor(rr()*10),cc=1+Math.floor(rr()*30),t=Math.floor(rr()*3);const ans=t===0?a*b+cc:t===1?a*b-cc:(a+cc)*2;
    const s=t===0?`${a} × ${b} + ${cc}`:t===1?`${a} × ${b} − ${cc}`:`(${a} + ${cc}) × 2`;const w=new Set([ans]);while(w.size<3)w.add(ans+(rr()<.5?-1:1)*(1+Math.floor(rr()*(rr()<.5?9:20))));st.q={t:s+" = ?",opts:shuf([...w].map(String)),ans:String(ans)};};
  const choose=i=>{if(!st||st.over||st.fz>0)return;const o=st.q.opts[i];if(o===undefined)return;if(o===st.q.ans){st.n++;MG.snd("good");if(st.q.note)say(st,st.q.note,1.8);}else{st.fz=.8;say(st,`정답은 ${st.q.ans}`,1);MG.snd("click");}mk();};
  const g={id:"math",title:"🧮 칠판 암산 (수리과학부)",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,n:0,k:0,fz:0,over:false,say:"",sayT:0};mk();MG.tip("칠판 문제의 답을 고른다(1, 2, 3 키나 누르기). 다섯 번째마다 증명 문제가 나온다.");MG.sub(`최고 ${rec("math").best}문제`);},
   key(k,d){if(!d)return false;if(/^[123]$/.test(k)){choose(+k-1);return true;}return false;},tap(x,y){if(y>180)choose(Math.min(2,Math.floor((y-180)/66)));},
   step(dt){st.clock+=dt;st.fz-=dt;st.sayT-=dt;if(st.over)return;if(st.clock>=DUR){const n=st.n;done(st,"math",n,n>=14?"교수님: 자네 대학원 생각 없나?":n>=8?"칠판 앞에서도 손이 안 떨린다":"계산기 어디 갔지…",{name:"칠판 암산",xp:40,div:.35,unit:"문제",good:n>=8,titles:[[n>=12,"자명하다의 달인"]]});}},
   draw(c){c.fillStyle="#2f4f3e";c.fillRect(0,0,W,H);c.strokeStyle="#7a5a3a";c.lineWidth=10;c.strokeRect(5,45,W-10,120);head(c,W,"27동, 칠판",`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.n}문제`,"#1d3328");
     c.fillStyle="#f2f2e8";c.font=st.q.t.length>16?"15px serif":"700 26px serif";c.textAlign="center";const t=st.q.t;if(t.length>22){c.fillText(t.slice(0,20),W/2,100);c.fillText(t.slice(20),W/2,124);}else c.fillText(t,W/2,114);
     st.q.opts.forEach((o,i)=>box(c,30,180+i*66,W-60,54,"#f2f2e8",`${i+1}. ${o}`,18));if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.n}문제!`,st.result);},get state(){return st;}};return g;}

/* ── 3) 물리: 포물선 던지기 ── */
function physicsGame(){const W=360,H=380,GY=H-50,X0=34,SHOTS=5;let st;
  const newT=()=>{st.tx=170+rr()*160;};
  const act=()=>{if(!st||st.over)return;if(st.ph==="aim")st.ph="power";else if(st.ph==="power"){const a=st.ang*Math.PI/180,v=150+st.pow*270;st.b={x:X0,y:GY-10,vx:Math.cos(a)*v,vy:-Math.sin(a)*v,tr:[]};st.ph="fly";}};
  const g={id:"physics",title:"🎯 포물선 던지기 (물리)",w:W,h:H,buttons:[["던지기 (각도→세기)",act,true,true],["다시",()=>g.start()]],
   start(){st={clock:0,ph:"aim",ang:45,pow:0,t:0,shot:0,score:0,over:false,b:null,say:"",sayT:0};newT();say(st,"공기저항은 무시한다. 물리학과니까",2);MG.tip("한 번 눌러 각도, 한 번 더 눌러 세기를 정해 컵에 넣는다. 다섯 번.");MG.sub(`최고 ${rec("physics").best}점`);},
   key(k,d,rep){if(d&&!rep&&(k===" "||k==="Enter")){act();return true;}return false;},tap(){act();},
   step(dt){st.clock+=dt;st.t+=dt;st.sayT-=dt;if(st.over)return;
     if(st.ph==="aim")st.ang=45+Math.sin(st.t*2.2)*32;if(st.ph==="power")st.pow=.5+Math.sin(st.t*3.1)*.5;
     if(st.ph==="fly"){const b=st.b;b.vy+=400*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(st.t%0.03<dt)b.tr.push([b.x,b.y]);
       if(b.y>=GY||b.x>W+10){const d=Math.abs(b.x-st.tx);const p=d<12?100:d<30?60:d<60?30:0;st.score+=p;st.shot++;say(st,p===100?"골인! 뉴턴이 웃는다":p>=60?"아깝다!":p?"근처까지는 왔다":"우주로 갔다…",1.2);MG.snd(p>=60?"good":"click");
         st.ph="res";st.t=0;st.last=b;}}
     if(st.ph==="res"&&st.t>1.1){if(st.shot>=SHOTS){const s=st.score;done(st,"physics",s,s>=400?"노벨상 위원회가 메일을 보냈다":s>=200?"실험 보고서 A":"오차 분석만 세 쪽 썼다",{name:"포물선",xp:40,div:10,good:s>=200,titles:[[s>=300,"공기저항을 무시하는 사람"]]});}else{st.ph="aim";st.t=0;newT();}}},
   draw(c){c.fillStyle="#e8f1f8";c.fillRect(0,0,W,H);head(c,W,"56동, 일반물리실험",`${st.shot}/${SHOTS}발, ${st.score}점`,"#23395d");c.fillStyle="#b7c9a0";c.fillRect(0,GY,W,H-GY);
     c.fillStyle="#c0392b";c.fillRect(st.tx-12,GY-14,24,14);c.fillStyle="#fff";c.font="10px sans-serif";c.textAlign="center";c.fillText("컵",st.tx,GY-4);
     c.save();c.translate(X0,GY-10);c.rotate(-st.ang*Math.PI/180);c.fillStyle="#555";c.fillRect(0,-4,36,8);c.restore();c.fillStyle="#333";c.fillRect(X0-12,GY-12,24,12);
     if(st.ph==="power"||st.ph==="aim"){c.fillStyle="rgba(0,0,0,.15)";c.fillRect(12,52,130,10);c.fillStyle="#e9776b";c.fillRect(12,52,130*(st.ph==="power"?st.pow:0),10);c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="left";c.fillText(st.ph==="aim"?`각도 ${Math.round(st.ang)}° (눌러서 고정)`:`세기 (눌러서 발사)`,148,61);}
     const b=st.ph==="fly"?st.b:st.ph==="res"?st.last:null;if(b){c.fillStyle="rgba(35,57,93,.35)";for(const p of b.tr){c.beginPath();c.arc(p[0],p[1],2,0,7);c.fill();}c.fillStyle="#23395d";c.beginPath();c.arc(b.x,Math.min(b.y,GY),6,0,7);c.fill();}
     if(st.sayT>0)bubble(c,st.say,W,72);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 4) 자연대 실험: 적정 ── */
function titrationGame(){const W=360,H=400,ROUNDS=3;let st;
  const drop=()=>{st.drops++;st.swirl=st.drops>=st.E-3?.55:.25;st.sw=st.drops>=st.E-3?1.4:3;};
  const confirm=()=>{if(!st||st.over||st.msgT>0)return;const d=st.drops-st.E;const p=d<0?0:d===0?100:d===1?80:d<=3?50:10;st.score+=p;st.round++;
    st.msg=d<0?"아직 투명한데요? (0점)":d===0?"완벽한 연분홍! 조교님이 고개를 끄덕인다":d===1?"한 방울 더 갔다. 그래도 연분홍":d<=3?"분홍이 좀 진하다":"진분홍… 조교님의 깊은 한숨";st.msgT=1.6;MG.snd(p>=80?"good":"click");};
  const g={id:"titration",title:"🧪 적정 실험 (자연대)",w:W,h:H,buttons:[["💧 누르고 있기",v=>{st.hold=v;},true,false,true],["한 방울",()=>{if(st&&!st.over&&st.msgT<=0)drop();},false,true],["확정!",confirm,false,true]],
   start(){st={E:18+Math.floor(rr()*14),drops:0,acc:0,hold:false,swirl:0,sw:3,score:0,round:0,msg:"",msgT:0,over:false,clock:0};MG.tip("지시약이 처음으로 '계속' 연분홍이 되는 순간 멈추고 확정! 가까워지면 분홍이 잠깐씩 오래 남는다. 세 번.");MG.sub(`최고 ${rec("titration").best}점`);},
   key(k,d){if(k===" "){st.hold=d;return true;}if(d&&k==="Enter"){confirm();return true;}return false;},
   step(dt){st.clock+=dt;if(st.over)return;if(st.msgT>0){st.msgT-=dt;if(st.msgT<=0){if(st.round>=ROUNDS){const s=st.score;done(st,"titration",s,s>=260?"실험 노트에 별표 세 개":s>=150?"재실험은 피했다":"내일 재실험이다",{name:"적정",xp:40,div:7,good:s>=150,titles:[[s>=280,"한 방울의 장인"]]});}else{st.E=18+Math.floor(rr()*14);st.drops=0;st.swirl=0;}}return;}
     st.swirl=Math.max(0,st.swirl-dt/st.sw);if(st.hold){st.acc+=dt*5;while(st.acc>=1){st.acc--;drop();}}},
   draw(c){c.fillStyle="#eef3f1";c.fillRect(0,0,W,H);head(c,W,"자연과학관, 화학 실험",`${Math.min(st.round+1,ROUNDS)}/${ROUNDS}회, ${st.score}점`,"#2c5d63");
     c.fillStyle="#cfd8dc";c.fillRect(W/2-6,50,12,120);c.fillStyle="#9ec5e8";c.fillRect(W/2-4,54,8,110);c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="left";c.fillText(`넣은 양 ${st.drops}방울`,W/2+16,110);
     if(st.hold&&st.msgT<=0){c.fillStyle="#9ec5e8";c.beginPath();c.arc(W/2,180+(st.clock*300)%40,4,0,7);c.fill();}
     const pink=st.drops>=st.E?Math.min(.9,.22+(st.drops-st.E)*.15):st.swirl;c.fillStyle="#fafcff";c.beginPath();c.moveTo(W/2-22,230);c.lineTo(W/2-80,350);c.lineTo(W/2+80,350);c.lineTo(W/2+22,230);c.closePath();c.fill();c.strokeStyle="#90a4ae";c.lineWidth=3;c.stroke();
     c.fillStyle=`rgba(233,30,140,${pink})`;c.beginPath();c.moveTo(W/2-52,290);c.lineTo(W/2-78,348);c.lineTo(W/2+78,348);c.lineTo(W/2+52,290);c.closePath();c.fill();
     if(st.msgT>0)bubble(c,st.msg,W,H-36);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 5) 자연대 실험: 현미경 초점 ── */
const SPEC=[["양파 표피 세포","rect"],["짚신벌레","ell"],["적혈구","ring"],["초파리 눈","dots"],["자하연 물 한 방울 (뭔가 움직인다)","ell"]];
function microGame(){const W=360,H=400,DUR=35;let st;
  const g={id:"micro",title:"🔬 현미경 초점 (자연대)",w:W,h:H,buttons:[["🔼",v=>{st.up=v;},false,false,true],["🔽",v=>{st.dn=v;},false,false,true],["다시",()=>g.start(),true]],
   start(){st={clock:0,i:0,f:.2,t:.7,hold:0,shots:0,up:false,dn:false,over:false,say:"",sayT:0,snap:0};MG.tip("화면을 위아래로 끌거나 🔼🔽로 초점을 맞춘다. 또렷하게 잠깐 두면 찰칵!");MG.sub(`최고 ${rec("micro").best}점`);},
   key(k,d){if(k==="ArrowUp"){st.up=d;return true;}if(k==="ArrowDown"){st.dn=d;return true;}return false;},
   drag(x,y,down){if(down)st.f=Math.max(0,Math.min(1,1-(y-60)/(H-120)));},tap(x,y){st.f=Math.max(0,Math.min(1,1-(y-60)/(H-120)));},
   step(dt){st.clock+=dt;st.sayT-=dt;st.snap-=dt;if(st.over)return;if(st.clock>=DUR){const s=st.shots*20+Math.max(0,Math.round(DUR-st.clock));done(st,"micro",st.shots*20,st.shots>=5?"관찰 일지 완성. 그림까지 그렸다":st.shots>=3?"관찰 일지 절반":"초점 맞추다 수업이 끝났다",{name:"현미경",xp:40,div:2.5,good:st.shots>=3,titles:[[st.shots>=5,"초점의 달인"]]});return;}
     if(st.up)st.f=Math.min(1,st.f+.3*dt);if(st.dn)st.f=Math.max(0,st.f-.3*dt);const tt=st.t+Math.sin(st.clock*.9+st.i)*.04;const blur=Math.abs(st.f-tt);
     if(blur<.035){st.hold+=dt;if(st.hold>.6){st.shots++;st.snap=.4;say(st,`찰칵! ${SPEC[st.i%SPEC.length][0]}`,1.2);MG.snd("good");st.i++;st.t=.1+rr()*.8;st.hold=0;}}else st.hold=0;st.blur=blur;},
   draw(c){c.fillStyle="#1b1b1b";c.fillRect(0,0,W,H);head(c,W,"자연과학관, 생물 실험",`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.shots}장`,"#3b2f4a");
     const cx=W/2-20,cy=H/2+10,R=130;c.save();c.beginPath();c.arc(cx,cy,R,0,7);c.clip();c.fillStyle="#f3f0d8";c.fillRect(0,0,W,H);
     const bl=Math.min(18,(st.blur||0)*120),sp=SPEC[st.i%SPEC.length][1];const n=bl<1?1:7;
     for(let k=0;k<n;k++){const ox=n>1?Math.cos(k/n*6.28)*bl:0,oy=n>1?Math.sin(k/n*6.28)*bl:0;c.globalAlpha=n>1?.22:1;c.strokeStyle="#6a4c93";c.fillStyle="rgba(106,76,147,.35)";c.lineWidth=2;
       if(sp==="rect")for(let a=0;a<3;a++)for(let b=0;b<3;b++){c.strokeRect(cx-75+a*50+ox,cy-50+b*34+oy,48,32);c.beginPath();c.arc(cx-52+a*50+ox,cy-34+b*34+oy,4,0,7);c.fill();}
       if(sp==="ell"){c.beginPath();c.ellipse(cx+ox+Math.sin(st.clock)*10,cy+oy,60,26,.3,0,7);c.fill();c.stroke();}
       if(sp==="ring")for(let a=0;a<6;a++){c.beginPath();c.arc(cx-60+(a%3)*55+ox,cy-25+Math.floor(a/3)*55+oy,20,0,7);c.stroke();c.beginPath();c.arc(cx-60+(a%3)*55+ox,cy-25+Math.floor(a/3)*55+oy,8,0,7);c.stroke();}
       if(sp==="dots")for(let a=0;a<40;a++){c.beginPath();c.arc(cx+Math.cos(a*2.4)*a*2.4+ox,cy+Math.sin(a*2.4)*a*2.4+oy,6,0,7);c.fill();}}
     c.globalAlpha=1;if(st.snap>0){c.fillStyle=`rgba(255,255,255,${st.snap*2})`;c.fillRect(0,0,W,H);}c.restore();c.strokeStyle="#555";c.lineWidth=8;c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();
     c.fillStyle="#444";c.fillRect(W-34,60,14,H-120);c.fillStyle="#f0b33a";c.fillRect(W-40,60+(1-st.f)*(H-120)-6,26,12);c.fillStyle="#ddd";c.font="11px sans-serif";c.textAlign="center";c.fillText("초점",W-27,H-44);
     c.fillStyle="#ddd";c.font="12px sans-serif";c.fillText(SPEC[st.i%SPEC.length][0],cx,H-22);if(st.sayT>0)bubble(c,st.say,W,48);if(st.over)MG.banner(c,W,`${st.shots}장 관찰`,st.result);},get state(){return st;}};return g;}

/* ── 6) 컴퓨터: 버그 잡기 ── */
const BUGS=[[["function avg(arr) {","  let sum = 0;","  for (let i = 0; i <= arr.length; i++)","    sum += arr[i];","  return sum / arr.length;","}"],2,"<= 라서 배열 끝을 한 칸 넘는다"],
 [["if (score = 100) {","  grade = 'A+';","} else {","  grade = 'B0';","}"],0,"= 는 대입. 모두가 A+가 된다"],
 [["const team = ['곰', '여우', '토끼'];","let n = team.lenght;","for (let i = 0; i < n; i++) {","  assign(team[i]);","}"],1,"lenght → length 오타"],
 [["function isEven(n) {","  return n % 2 == 1;","}","","isEven(4); // true 기대"],1,"짝수는 2로 나눈 나머지가 0"],
 [["let i = 10;","while (i > 0) {","  print(i);","  i++;","}"],3,"i++ 이면 영원히 안 끝난다"],
 [["const deadline = '23:59';","if (now > deadline)","  submit(report);","else","  sleep();"],1,"마감 지나서 내고 마감 전엔 잔다"],
 [["function add(a, b) {","  return a + b;","}","add('1', 2); // 3 기대"],3,"'1' + 2 는 '12'. 문자열이다"],
 [["const bus = getShuttle('직통 302');","for (const stop of route) {","  if (stop != '302동') bus.stop();","}"],2,"직통인데 중간에 선다"]];
function bugGame(){const W=360,H=380,DUR=30,LY=78,LH=30;let st;
  const g={id:"bug",title:"🐛 버그 잡기 (컴퓨터공학)",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,n:0,fz:0,over:false,pool:shuf(BUGS),cur:null,say:"",sayT:0,fl:-1,flT:0};st.cur=st.pool.pop();MG.tip("버그가 있는 줄을 눌러 잡는다. 엉뚱한 줄은 2초 손해.");MG.sub(`최고 ${rec("bug").best}마리`);},
   tap(x,y){if(!st||st.over||st.fz>0)return;const i=Math.floor((y-LY)/LH);if(i<0||i>=st.cur[0].length)return;
     if(i===st.cur[1]){st.n++;say(st,"잡았다: "+st.cur[2],1.6);MG.snd("good");st.fl=i;st.flT=.4;st.cur=st.pool.pop()||(st.pool=shuf(BUGS),st.pool.pop());}else{st.clock+=2;st.fz=.5;say(st,"그 줄은 멀쩡하다 (−2초)",1);MG.snd("click");}},
   step(dt){st.clock+=dt;st.fz-=dt;st.sayT-=dt;st.flT-=dt;if(st.over)return;if(st.clock>=DUR){const n=st.n;done(st,"bug",n,n>=8?"코드 리뷰어가 고개를 숙였다":n>=5?"빌드 성공… 이 아니라 런타임 에러는 없다":"버그가 기능이 됐다",{name:"버그 잡기",xp:40,div:.2,unit:"마리",good:n>=5,titles:[[n>=8,"디버거 인간"]]});}},
   draw(c){c.fillStyle="#1e1e1e";c.fillRect(0,0,W,H);head(c,W,"301동, 과제 마감 D-0",`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.n}마리`,"#0e639c");
     st.cur[0].forEach((l,i)=>{c.fillStyle=i%2?"#232323":"#262626";c.fillRect(0,LY+i*LH,W,LH);c.fillStyle="#858585";c.font="12px monospace";c.textAlign="right";c.fillText(String(i+1),24,LY+i*LH+19);
       c.fillStyle="#d4d4d4";c.textAlign="left";c.fillText(l,32,LY+i*LH+19);});
     if(st.sayT>0)bubble(c,st.say,W,H-40);if(st.over)MG.banner(c,W,`${st.n}마리!`,st.result);},get state(){return st;}};return g;}

/* ── 7) 경영: 학식 지수 단타 ── */
const NEWS=[["📢 오늘 학관 특식 소문!",1],["📢 축제 라인업 발표",1],["📢 천원의 아침 기부 소식",1],["📢 미역국 공지",-1],["📢 시험기간 시작",-1],["📢 공깡 줄 30m",-1]];
function stockGame(){const W=360,H=380,DUR=25;let st;
  const val=()=>st.cash+st.sh*st.p;
  const buy=()=>{if(!st||st.over||st.sh>0)return;st.sh=st.cash/st.p;st.cash=0;st.mk.push([st.pts.length,"B"]);MG.snd("click");};
  const sell=()=>{if(!st||st.over||st.sh<=0)return;st.cash=st.sh*st.p;st.sh=0;st.mk.push([st.pts.length,"S"]);MG.snd("good");};
  const g={id:"stock",title:"📈 학식 지수 단타 (경영대)",w:W,h:H,buttons:[["매수",buy,true,true],["매도",sell,false,true],["다시",()=>g.start()]],
   start(){st={clock:0,p:100,tr:0,cash:1000000,sh:0,pts:[100],mk:[],tick:0,news:"",newsT:0,over:false};MG.tip("싸게 사서 비싸게 판다. 소식이 뜨면 흐름이 바뀐다. 게임 속 연습 돈이에요.");MG.sub(`최고 수익 ${rec("stock").best}%`);},
   step(dt){st.clock+=dt;st.newsT-=dt;if(st.over)return;st.tick+=dt;
     while(st.tick>=.1){st.tick-=.1;if(rr()<.025){const n=pk(NEWS);st.news=n[0];st.newsT=2;st.tr=n[1]*(1.2+rr());}st.tr*=.97;st.p=Math.max(20,st.p*(1+st.tr*.01+(rr()-.5)*.03));st.pts.push(st.p);if(st.pts.length>160)st.pts.shift(),st.mk.forEach(m=>m[0]--);}
     if(st.clock>=DUR){if(st.sh>0)sell();const r=Math.round((val()/1000000-1)*100);done(st,"stock",Math.max(0,r),r>=30?`수익 ${r}%! 학식 지수 큰손`:r>0?`수익 ${r}%. 오늘 저녁은 샤로수길`:`수익 ${r}%. 오늘 저녁은 천원의 아침… 은 아침이구나`,{name:"단타",xp:35,div:1,unit:"%",good:r>0,titles:[[r>=30,"학식 지수 큰손"]]});}},
   draw(c){c.fillStyle="#0f1a24";c.fillRect(0,0,W,H);head(c,W,"58동, 모의 투자 동아리",`${Math.max(0,Math.ceil(DUR-st.clock))}초`,"#1b3a57");
     const pts=st.pts,mn=Math.min(...pts)*.98,mx=Math.max(...pts)*1.02,X=i=>12+i*(W-24)/159,Y=v=>320-(v-mn)/(mx-mn)*230;
     c.strokeStyle="#2c4256";c.lineWidth=1;for(let i=0;i<5;i++){c.beginPath();c.moveTo(12,90+i*57);c.lineTo(W-12,90+i*57);c.stroke();}
     c.strokeStyle=pts[pts.length-1]>=pts[0]?"#ff6b6b":"#4dabf7";c.lineWidth=2;c.beginPath();pts.forEach((v,i)=>i?c.lineTo(X(i),Y(v)):c.moveTo(X(i),Y(v)));c.stroke();
     for(const [i,t] of st.mk)if(i>=0){c.fillStyle=t==="B"?"#ff6b6b":"#4dabf7";c.font="700 11px sans-serif";c.textAlign="center";c.fillText(t==="B"?"▲산다":"▼판다",X(i),Y(pts[i]||pts[0])-8);}
     c.fillStyle="#fff";c.font="700 14px sans-serif";c.textAlign="left";c.fillText(`학식 지수 ${st.p.toFixed(1)}`,12,62);c.textAlign="right";const r=(val()/1000000-1)*100;c.fillStyle=r>=0?"#ff8787":"#74c0fc";c.fillText(`${r>=0?"+":""}${r.toFixed(1)}% ${st.sh>0?"(보유 중)":""}`,W-12,62);
     if(st.newsT>0)bubble(c,st.news,W,H-40);if(st.over)MG.banner(c,W,`${st.result.split("!")[0].split(".")[0]}`,st.result);},get state(){return st;}};return g;}

/* ── 8) 음대: 메트로놈 ── */
function beatGame(){const W=360,H=360;let st;
  const BEATS=(()=>{const a=[];let t=1.6;for(let i=0;i<8;i++){a.push(t);t+=60/96;}for(let i=0;i<8;i++){a.push(t);t+=60/126;}return a;})();
  const hit=()=>{if(!st||st.over)return;let bi=-1,bd=1;BEATS.forEach((b,i)=>{const d=Math.abs(st.clock-b);if(d<bd&&!st.done[i]){bd=d;bi=i;}});
    if(bi<0||bd>.25){st.judge="헛박";st.jT=.5;return;}st.done[bi]=1;const p=bd<.06?3:bd<.12?2:1;st.score+=p;st.judge=p===3?"Perfect!":p===2?"Good":"아슬";st.jT=.5;MG.snd(p===3?"good":"click");};
  const g={id:"beat",title:"🎼 메트로놈 (음대)",w:W,h:H,buttons:[["탁!",hit,true,true],["다시",()=>g.start()]],
   start(){st={clock:0,score:0,done:{},judge:"",jT:0,over:false,said:false,last:-1};MG.tip("추가 가운데를 지날 때 '탁!'(스페이스, 화면 누르기). 중간에 빨라진다.");MG.sub(`최고 ${rec("beat").best}점`);},
   key(k,d,rep){if(d&&!rep&&(k===" "||k==="Enter")){hit();return true;}return false;},tap(){hit();},
   step(dt){st.clock+=dt;st.jT-=dt;if(st.over)return;const i=BEATS.findIndex(b=>b>st.clock-dt&&b<=st.clock);if(i>=0&&i!==st.last){st.last=i;}
     if(!st.said&&st.clock>BEATS[7]+.2){st.said=true;st.judge="아첼레란도!";st.jT=1;}
     if(st.clock>BEATS[15]+.6){const s=st.score;done(st,"beat",s,s>=42?"지휘자님: 오늘 리허설 끝":s>=30?"반 박자 빨랐지만 음악은 즐거웠다":"메트로놈과 싸웠다. 메트로놈이 이겼다",{name:"메트로놈",xp:40,div:1.1,good:s>=30,titles:[[s>=44,"절대 박자"]]});}},
   draw(c){c.fillStyle="#2b2238";c.fillRect(0,0,W,H);head(c,W,"53동, 연습실",`${st.score}점`,"#4a3266");
     const nb=BEATS.findIndex(b=>b>st.clock);const prev=nb<=0?0:BEATS[nb-1],nx=nb<0?prev+.5:BEATS[nb];const ph=nb<=0&&st.clock<BEATS[0]?(st.clock/BEATS[0]):(st.clock-prev)/(nx-prev);const side=(nb<0?16:nb)%2?1:-1;
     const ang=side*Math.cos(Math.max(0,Math.min(1,ph))*Math.PI)*.55;c.fillStyle="#c9a26b";c.beginPath();c.moveTo(W/2-60,H-40);c.lineTo(W/2+60,H-40);c.lineTo(W/2+30,90);c.lineTo(W/2-30,90);c.closePath();c.fill();
     c.save();c.translate(W/2,H-60);c.rotate(ang);c.strokeStyle="#222";c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(0,-200);c.stroke();c.fillStyle="#f0b33a";c.fillRect(-10,-150,20,16);c.restore();
     c.strokeStyle="rgba(255,255,255,.4)";c.setLineDash([4,4]);c.beginPath();c.moveTo(W/2,60);c.lineTo(W/2,H-60);c.stroke();c.setLineDash([]);
     c.fillStyle="#fff";c.font="12px sans-serif";c.textAlign="left";c.fillText(st.clock<BEATS[8]?"♩ = 96":"♩ = 126",12,62);
     if(st.jT>0){c.fillStyle=st.judge==="Perfect!"?"#f0b33a":"#fff";c.font="700 22px sans-serif";c.textAlign="center";c.fillText(st.judge,W/2,80);}
     if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 9) 미대: 한 획 원 그리기 ── */
function circleGame(){const W=360,H=400,TRIES=3;let st;
  const judge=pts=>{if(pts.length<20)return {s:0,m:"너무 짧다. 원은 마음으로 그리는 거다"};const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cy=pts.reduce((a,p)=>a+p[1],0)/pts.length;
    const rs=pts.map(p=>Math.hypot(p[0]-cx,p[1]-cy)),m=rs.reduce((a,b)=>a+b,0)/rs.length;const sd=Math.sqrt(rs.reduce((a,r)=>a+(r-m)*(r-m),0)/rs.length)/m;
    let tot=0;for(let i=1;i<pts.length;i++){let d=Math.atan2(pts[i][1]-cy,pts[i][0]-cx)-Math.atan2(pts[i-1][1]-cy,pts[i-1][0]-cx);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;tot+=d;}
    const gap=Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])/m;if(Math.abs(tot)<Math.PI*1.6)return {s:0,m:"이건 원이 아니라 호(弧)다"};if(m<25)return {s:Math.max(0,Math.round(40-sd*200)),m:"원이 너무 작다. 대범하게!"};
    const s=Math.max(0,Math.min(100,Math.round(100-sd*260-gap*25)));return {s,m:s>=95?"조소과 교수님이 컴퍼스를 내려놓았다":s>=85?"거의 원이다. 석고상도 놀랐다":s>=70?"감자처럼 생긴 원":"추상화로 출품하자"};};
  const g={id:"circle",title:"⭕ 한 획 원 그리기 (미대)",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={pts:[],drawing:false,tries:0,best:0,last:null,over:false,clock:0};MG.tip("화면을 누른 채로 한 번에 원을 그린다. 세 번 중 가장 좋은 점수.");MG.sub(`최고 ${rec("circle").best}점`);},
   tap(x,y){if(st.over)return;st.drawing=true;st.pts=[[x,y]];},drag(x,y,down){if(st.drawing&&down){const l=st.pts[st.pts.length-1];if(Math.hypot(x-l[0],y-l[1])>2)st.pts.push([x,y]);}},
   release(){if(!st.drawing)return;st.drawing=false;const j=judge(st.pts);st.last=j;st.tries++;st.best=Math.max(st.best,j.s);MG.snd(j.s>=85?"good":"click");
     if(st.tries>=TRIES){const s=st.best;done(st,"circle",s,s>=95?"졸업 전시에 걸렸다":s>=85?"과제 A":"내일 다시 그려 오세요",{name:"원 그리기",xp:40,div:2.5,good:s>=85,titles:[[s>=90,"컴퍼스가 필요 없는 손"]]});}},
   step(dt){st.clock+=dt;},
   draw(c){c.fillStyle="#f4f1ea";c.fillRect(0,0,W,H);head(c,W,"51동, 기초 소묘",`${st.tries}/${TRIES}번, 최고 ${st.best}점`,"#6d5a4a");
     c.strokeStyle="#2b2b2b";c.lineWidth=4;c.lineCap="round";c.lineJoin="round";c.beginPath();st.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
     if(st.last&&!st.drawing){c.fillStyle="#12222c";c.font="700 26px sans-serif";c.textAlign="center";c.fillText(`${st.last.s}점`,W/2,H-60);c.font="13px sans-serif";c.fillText(st.last.m,W/2,H-36);}
     if(!st.pts.length){c.fillStyle="#9a8f80";c.font="14px sans-serif";c.textAlign="center";c.fillText("여기에 한 번에 원을 그려 보세요",W/2,H/2);}
     if(st.over)MG.banner(c,W,`${st.best}점`,st.result);},get state(){return st;}};return g;}

/* ── 10) 농생대: 줄 맞춰 모내기 ── */
function riceGame(){const W=360,H=400,ROWS=3,PER=6;let st;
  const plant=()=>{if(!st||st.over)return;const row=st.k/PER|0,col=st.k%PER;const ly=120+row*90;const d=Math.abs(st.y-ly);const p=Math.max(0,Math.round(10-d/3));st.score+=p;st.pl.push([40+col*55,st.y,p]);st.k++;MG.snd(p>=8?"good":"click");
    if(st.k%PER===0&&st.k<ROWS*PER){st.say=pk(["한 줄 끝! 허리 한 번 펴고","이장님: 오, 제법인데?","농활 온 것 같다"]);st.sayT=1.2;}
    if(st.k>=ROWS*PER){const s=st.score;done(st,"rice",s,s>=160?"줄이 자로 잰 듯하다. 가을이 기대된다":s>=110?"살짝 구불구불. 벼는 잘 자랄 거다":"논이 추상화가 됐다",{name:"모내기",xp:40,div:4,good:s>=110,titles:[[s>=165,"농생대의 손"]]});}};
  const g={id:"rice",title:"🌾 줄 맞춰 모내기 (농생대)",w:W,h:H,buttons:[["심기!",plant,true,true],["다시",()=>g.start()]],
   start(){st={clock:0,y:0,k:0,score:0,pl:[],over:false,say:"",sayT:0};MG.tip("모가 위아래로 흔들린다. 못줄(흰 줄)에 왔을 때 심는다. 18포기.");MG.sub(`최고 ${rec("rice").best}점`);},
   key(k,d,rep){if(d&&!rep&&(k===" "||k==="Enter")){plant();return true;}return false;},tap(){plant();},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;const row=Math.min(ROWS-1,st.k/PER|0);const ly=120+row*90;const sp=2.4+st.k*.12;st.y=ly+Math.sin(st.clock*sp)*34;},
   draw(c){c.fillStyle="#8fb7c9";c.fillRect(0,0,W,H);c.fillStyle="#6f9aa8";for(let i=0;i<12;i++)c.fillRect(0,50+i*30,W,2);head(c,W,"200동 실습 논",`${st.k}/${ROWS*PER}포기, ${st.score}점`,"#4b6b2a");
     for(let r=0;r<ROWS;r++){const ly=120+r*90;c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=1.5;c.beginPath();c.moveTo(10,ly);c.lineTo(W-10,ly);c.stroke();}
     for(const [x,y] of st.pl){c.strokeStyle="#3f7d20";c.lineWidth=3;c.beginPath();c.moveTo(x,y+8);c.lineTo(x-5,y-10);c.moveTo(x,y+8);c.lineTo(x,y-14);c.moveTo(x,y+8);c.lineTo(x+5,y-10);c.stroke();}
     if(!st.over&&st.k<ROWS*PER){const x=40+(st.k%PER)*55;c.strokeStyle="#7fbf3f";c.lineWidth=3;c.beginPath();c.moveTo(x,st.y+8);c.lineTo(x-5,st.y-10);c.moveTo(x,st.y+8);c.lineTo(x,st.y-14);c.moveTo(x,st.y+8);c.lineTo(x+5,st.y-10);c.stroke();c.fillStyle="#f1d2b3";c.beginPath();c.arc(x+6,st.y-16,6,0,7);c.fill();}
     if(st.sayT>0)bubble(c,st.say,W,H-36);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 11) 수의대: 청진기 ── */
const PAT=[["🐶","강아지",1],["🐱","고양이",1],["🐰","토끼",1],["🐢","거북이",.45]];
function stethoGame(){const W=360,H=400,DUR=40;let st;
  const newPat=()=>{const p=PAT[st.i%PAT.length];st.p=p;st.hx=120+rr()*120;st.hy=170+rr()*110;};
  const found=()=>{if(!st||st.over)return;const d=Math.hypot(st.sx-st.hx,st.sy-st.hy);const s=d<18?100:d<35?60:d<60?30:0;st.score+=s;st.say=s===100?`${st.p[1]} 심장 소리 또렷! 쿵쿵`:s?"조금 빗나갔다":"…배에서 꼬르륵 소리만";st.sayT=1.3;MG.snd(s>=60?"good":"click");st.i++;
    if(st.i>=PAT.length){const t=st.score;done(st,"stetho",t,t>=340?"교수님: 수의대 와도 되겠는데?":t>=200?"동물들이 순순히 협조했다":"거북이가 하품했다",{name:"청진기",xp:40,div:9,good:t>=200,titles:[[t>=360,"동물들의 주치의"]]});}else newPat();};
  const g={id:"stetho",title:"🩺 청진기 (수의대)",w:W,h:H,buttons:[["여기다!",found,true,true],["다시",()=>g.start()]],
   start(){st={clock:0,i:0,score:0,sx:W/2,sy:H/2,over:false,say:"",sayT:0};newPat();MG.tip("청진기를 끌어 심장 소리가 가장 큰 곳을 찾고 '여기다!'. 네 마리.");MG.sub(`최고 ${rec("stetho").best}점`);},
   key(k,d,rep){if(d&&!rep&&(k===" "||k==="Enter")){found();return true;}const m=12;if(d){if(k==="ArrowLeft")st.sx-=m;else if(k==="ArrowRight")st.sx+=m;else if(k==="ArrowUp")st.sy-=m;else if(k==="ArrowDown")st.sy+=m;else return false;return true;}return false;},
   tap(x,y){st.sx=x;st.sy=y;},drag(x,y){st.sx=x;st.sy=y;},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;if(st.clock>=DUR){done(st,"stetho",st.score,"진료 시간이 끝났다",{name:"청진기",xp:40,div:9,titles:[]});}},
   draw(c){c.fillStyle="#eaf6f2";c.fillRect(0,0,W,H);head(c,W,"85동, 동물병원 실습",`${st.i+1>PAT.length?PAT.length:st.i+1}/${PAT.length}, ${st.score}점`,"#2a7d6b");
     c.fillStyle="#d9ece5";c.beginPath();c.ellipse(W/2,230,140,100,0,0,7);c.fill();emoji(c,st.p[0],W/2,230,150);
     const d=Math.hypot(st.sx-st.hx,st.sy-st.hy),I=Math.max(0,1-d/130)*st.p[2];const beat=(st.clock*1.6)%1;
     c.strokeStyle=`rgba(217,72,15,${I*(1-beat)})`;c.lineWidth=3;c.beginPath();c.arc(st.sx,st.sy,10+beat*40,0,7);c.stroke();
     c.fillStyle="#444";c.beginPath();c.arc(st.sx,st.sy,11,0,7);c.fill();c.fillStyle="#bbb";c.beginPath();c.arc(st.sx,st.sy,6,0,7);c.fill();
     c.fillStyle="#12222c";c.font=`700 ${12+I*18}px sans-serif`;c.textAlign="center";c.fillText(I>.05?(I>.7?"쿵쿵!":I>.35?"쿵…":"…"):"",st.sx,st.sy-22);
     c.font="12px sans-serif";c.fillText(st.p[1]+(st.p[2]<1?" (등딱지 때문에 잘 안 들린다)":""),W/2,H-24);if(st.sayT>0)bubble(c,st.say,W,48);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 12) 약대: 알약 분류 ── */
const PILLS=[["흰 정제","#f8f9fa","round"],["노란 캡슐","#ffd43b","cap"],["분홍 알약","#f783ac","round"]],TIMES=["아침","점심","저녁"];
function pillGame(){const W=360,H=380,DUR=25;let st;
  const nextPill=()=>{st.pill=Math.floor(rr()*3);};
  const sort=b=>{if(!st||st.over||st.fz>0)return;if(st.map[st.pill]===b){st.n++;MG.snd("good");}else{st.fz=.5;st.miss++;st.say="처방전을 다시 보자";st.sayT=.8;MG.snd("click");}nextPill();};
  const g={id:"pill",title:"💊 알약 분류 (약대)",w:W,h:H,buttons:[["아침",()=>sort(0),true,true],["점심",()=>sort(1),true,true],["저녁",()=>sort(2),true,true],["다시",()=>g.start()]],
   start(){st={clock:0,n:0,miss:0,fz:0,map:shuf([0,1,2]),changed:false,over:false,say:"",sayT:0,pill:0};nextPill();MG.tip("처방전을 보고 알약을 아침, 점심, 저녁 칸에(1, 2, 3 키). 중간에 처방이 바뀐다!");MG.sub(`최고 ${rec("pill").best}개`);},
   key(k,d){if(d&&/^[123]$/.test(k)){sort(+k-1);return true;}return false;},
   step(dt){st.clock+=dt;st.fz-=dt;st.sayT-=dt;if(st.over)return;if(!st.changed&&st.clock>=12){st.changed=true;let m;do m=shuf([0,1,2]);while(m.join()===st.map.join());st.map=m;st.say="📋 처방 변경!";st.sayT=1.6;}
     if(st.clock>=DUR){const n=st.n-st.miss;done(st,"pill",Math.max(0,n),n>=30?"약사님: 내일부터 나와도 되겠어":n>=18?"복약 지도 완벽":"약통이 뒤죽박죽",{name:"알약 분류",xp:40,div:.6,unit:"개",good:n>=18,titles:[[n>=30,"복약 지도의 달인"]]});}},
   draw(c){c.fillStyle="#f1f6fb";c.fillRect(0,0,W,H);head(c,W,"약학관, 조제 실습",`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.n}개`,"#3b5bdb");
     c.fillStyle="#fff";c.fillRect(12,50,W-24,80);c.strokeStyle="#adb5bd";c.strokeRect(12,50,W-24,80);c.fillStyle="#12222c";c.font="700 13px sans-serif";c.textAlign="left";c.fillText("처방전",22,70);
     PILLS.forEach((p,i)=>{c.fillStyle="#12222c";c.font="13px sans-serif";c.fillText(`${p[0]} → ${TIMES[st.map[i]]}`,22,92+i*15);});
     const p=PILLS[st.pill];c.fillStyle=p[1];c.strokeStyle="#868e96";c.lineWidth=2;if(p[2]==="cap"){c.beginPath();c.ellipse(W/2,210,44,22,0,0,7);c.fill();c.stroke();c.beginPath();c.moveTo(W/2,188);c.lineTo(W/2,232);c.stroke();}else{c.beginPath();c.arc(W/2,210,30,0,7);c.fill();c.stroke();c.beginPath();c.moveTo(W/2-18,210);c.lineTo(W/2+18,210);c.stroke();}
     c.fillStyle="#12222c";c.font="13px sans-serif";c.textAlign="center";c.fillText(p[0],W/2,256);TIMES.forEach((t,i)=>box(c,14+i*114,290,104,60,"#dbe4ff",`${i+1}. ${t}`,16));
     if(st.sayT>0)bubble(c,st.say,W,140);if(st.over)MG.banner(c,W,`${Math.max(0,st.n-st.miss)}개`,st.result);},get state(){return st;}};return g;}

/* ───────── 건물에 붙이기 ───────── */
const LIST=[["spell","📝","맞춤법 지키미","인문대",["1","2","3","4","5","6","7","8","14"],spellGame],["math","🧮","칠판 암산","수리과학부",["27","129"],mathGame],["physics","🎯","포물선 던지기","물리",["56","19"],physicsGame],
 ["titration","🧪","적정 실험","자연대",["22","24","25","26","28","500"],titrationGame],["micro","🔬","현미경 초점","자연대",["22","24","25","26","28","500"],microGame],["bug","🐛","버그 잡기","컴퓨터공학",["301","302","138"],bugGame],
 ["stock","📈","학식 지수 단타","경영대",["58","59"],stockGame],["beat","🎼","메트로놈","음대",["53","54","55"],beatGame],["circle","⭕","한 획 원 그리기","미대",["49","50","51","52"],circleGame],
 ["rice","🌾","줄 맞춰 모내기","농생대",["200","201","203"],riceGame],["stetho","🩺","청진기","수의대",["85","80"],stethoGame],["pill","💊","알약 분류","약대",["20","21","29","141","142"],pillGame]];
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.banner||!window.RPG||!window.RPG._){setTimeout(boot,240);return;}R=window.__rpg;
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started){const ds=[b.dong,...(b.al||[])].filter(Boolean).map(String);
      for(const [id,ic,nm,dept,dongs,f] of LIST)if(dongs.some(d=>ds.includes(d)))G.act(`🎓 ${ic} ${nm} (${dept})`,()=>{G.exitBuilding&&G.exitBuilding();MG.open(f());});}}catch(e){console.warn("DeptGames bcard",e);}return r;};
  for(const [id,ic,nm,dept,dongs] of LIST)MG.register({id,icon:ic,name:`${nm}, ${dept}`,where:`${dongs.slice(0,4).join(", ")}${dongs.length>4?"…":""}동 건물 안`,best:()=>D[id]&&D[id].best?`최고 ${D[id].best}`:""});
  try{X._more.TITLES.push(["dept5","학과 투어",()=>LIST.filter(l=>D[l[0]]&&D[l[0]].plays).length>=5,"학과 놀이 5가지"],["dept12","전과의 달인",()=>LIST.every(l=>D[l[0]]&&D[l[0]].plays),"학과 놀이 12가지 전부"]);}catch(_){}
  window.DeptGames={D,LIST,spellGame,mathGame,physicsGame,titrationGame,microGame,bugGame,stockGame,beatGame,circleGame,riceGame,stethoGame,pillGame};}
boot();
})();
