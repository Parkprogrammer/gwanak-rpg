/* 캠퍼스에서 생길 법한 일 (campushappen.js, window.CampusHappen). researchgames.js 다음에 로드한다. 작은 화면 틀과 좋아요는 MiniGames 것.
   1 OMR 밀려쓰기 (강의동 카드 '🎒 강의실에서 생긴 일'): 시험지 답을 OMR에 옮긴다. 모르는 문제는 비워 두고 넘어가야 뒤가 안 밀린다
   2 출석 대답 (같은 카드): 교수님이 이름을 부른다. 비슷한 이름에 대답하면 망신, 졸면 내 이름을 놓친다
   3 단체 사진 (정문 앞 '사진관 기사님' 9~17시, 2월과 8월에는 졸업 사진): 감은 눈을 눌러 깨우고 모두 눈 뜬 순간 찰칵
   4 내 우산 찾기 (도서관 카드, 비 오는 날에는 모든 건물 카드): 내 우산 생김새를 기억했다가 우산꽂이에서 찾는다
   5 기숙사 택배 찾기 (기숙사 카드): 송장 끝 네 자리와 호실로 택배 선반에서 내 상자를 찾는다
   6 동아리 리크루팅 (학생회관 카드, 학생회관 앞 '홍보 부원' 11~18시): 내 관심사에 맞는 동아리 전단만 받고, 수상한 권유는 거절한다
   진행은 localStorage "gwanak-happen-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],shuf=a=>a.slice().sort(()=>rr()-.5);
const KEY="gwanak-happen-v1";
let G=null,MG=null,R=null,X=null,raining=false;const NPCS=[];
const D=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){return {};}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
window.__happen=D;
addEventListener("gwanak:weather",e=>{raining=!!(e.detail&&e.detail.rain);});
const rec=id=>D[id]||(D[id]={best:0,plays:0,day:-9});
function done(st,id,score,result,o){st.over=true;st.result=result;const d=rec(id);const f=d.day!==G.dayIdx();d.day=G.dayIdx();d.plays++;const nb=score>d.best;if(nb)d.best=score;
  if(f)MG.xp(Math.max(5,Math.min(o.xp||40,Math.round(score/(o.div||1)))),o.name);for(const [c,t] of o.titles||[])if(c)MG.title(t);save();
  MG.tip(`${result}${nb?", 새 기록!":""}`);MG.sub(`최고 ${d.best}${o.unit||"점"}`);MG.snd(o.good?"badge":"click");}
const head=(c,W,l,r,bg)=>{c.fillStyle=bg||"#12222c";c.fillRect(0,0,W,40);c.fillStyle="#fff";c.font="700 14px sans-serif";c.textAlign="left";c.fillText(l,12,26);c.textAlign="right";c.fillText(r,W-12,26);};
const bubble=(c,txt,W,y)=>{c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(txt).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,y,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(txt,W/2,y+18);};
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};
const say=(st,t,s)=>{st.say=t;st.sayT=s||1.5;};
const NUM="①②③④⑤";
const month=()=>{try{return new Date(2026,2,2+G.dayIdx()).getMonth()+1;}catch(_){return 3;}};
const recruitSeason=()=>{const m=month();return m===3||m===9;};

/* ── 1) OMR 밀려쓰기 ── */
function omrGame(){const W=360,H=440,NQ=12,DUR=40,RY=86,RH=27,BX=200,BW=28;let st;
  const g={id:"omr",title:"📝 OMR 밀려쓰기",w:W,h:H,buttons:[["이 문제 건너뛰기",()=>mark(-1),false,true],["다시",()=>g.start(),true]],
   start(){const ans=[];for(let i=0;i<NQ;i++)ans.push(rr()<.17?-1:Math.floor(rr()*5));if(!ans.includes(-1))ans[3+Math.floor(rr()*6)]=-1;
     st={ans,omr:new Array(NQ).fill(null),row:0,clock:0,over:false,say:"",sayT:0};MG.tip("왼쪽 시험지의 답을 오른쪽 OMR에 칠한다. '모름'은 비워 두고 건너뛰기! 안 그러면 뒤가 전부 밀린다.");MG.sub(`최고 ${rec("omr").best}문제`);},
   tap(x,y){if(!st||st.over)return;const i=Math.floor((y-RY)/RH);const k=Math.floor((x-BX)/BW);if(i===st.row&&k>=0&&k<5)mark(k);},
   key(k,d){if(!d)return false;if(/^[1-5]$/.test(k)){mark(+k-1);return true;}if(k==="0"||k===" "){mark(-1);return true;}return false;},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;if(st.clock>=DUR){while(st.row<NQ){st.omr[st.row]=-1;st.row++;}finish();}},
   draw(c){c.fillStyle="#fbfaf5";c.fillRect(0,0,W,H);head(c,W,"기말고사, 종료 직전",`${Math.max(0,Math.ceil(DUR-st.clock))}초`,"#495057");
     c.fillStyle="#12222c";c.font="700 12px sans-serif";c.textAlign="left";c.fillText("내 시험지",16,74);c.fillText("OMR 답안지",BX,74);
     for(let i=0;i<NQ;i++){const y=RY+i*RH;const cur=i===st.row&&!st.over;if(cur){c.fillStyle="rgba(255,212,59,.35)";c.fillRect(8,y,W-16,RH-2);}
       c.fillStyle="#12222c";c.font="13px serif";c.textAlign="left";c.fillText(`${i+1}번  ${st.ans[i]<0?"(모름, 비워 두기)":NUM[st.ans[i]]}`,16,y+18);
       c.fillStyle="#c92a2a";c.font="11px sans-serif";c.fillText(String(i+1),BX-18,y+18);
       for(let k=0;k<5;k++){const cx=BX+k*BW+BW/2,cy=y+RH/2-1;c.strokeStyle="#e8590c";c.lineWidth=1;c.beginPath();c.ellipse(cx,cy,8,10,0,0,7);c.stroke();
         if(st.omr[i]===k){c.fillStyle="#12222c";c.beginPath();c.ellipse(cx,cy,7,9,0,0,7);c.fill();}else{c.fillStyle="#e8590c";c.font="9px sans-serif";c.textAlign="center";c.fillText(String(k+1),cx,cy+3);c.textAlign="left";}}
       if(st.over){const ok=st.omr[i]===st.ans[i]||(st.ans[i]<0&&st.omr[i]===-1);c.font="14px sans-serif";c.textAlign="right";c.fillText(ok?"⭕":"❌",W-6,y+18);}}
     if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.score}/${NQ}`,st.result);},get state(){return st;}};
  function mark(k){if(!st||st.over)return;st.omr[st.row]=k;st.row++;MG.snd("click");if(st.row>=NQ)finish();}
  function finish(){let ok=0,shift=0;for(let i=0;i<NQ;i++){if(st.omr[i]===st.ans[i]||(st.ans[i]<0&&st.omr[i]===-1))ok++;}
    for(let i=1;i<NQ;i++)if(st.omr[i]!==null&&st.omr[i]===st.ans[i-1]&&st.omr[i]!==st.ans[i])shift++;st.score=ok;
    done(st,"omr",ok,ok===NQ?"만점! 감독관이 OMR을 두 번 봤다":shift>=3?"밀려썼다…! 이번 학기의 가장 긴 1초":ok>=9?"한두 개 아쉽다":"수정 테이프가 필요하다",{name:"OMR",xp:40,div:.3,unit:"문제",good:ok>=10,titles:[[ok===NQ,"밀리지 않는 손"]]});}
  return g;}

/* ── 2) 출석 대답 ── */
const ME="이관악";const NEAR=["이관익","이간악","이관학","이관아","이광악","이관악 (조교님)"],OTHER=["김샤","박자하","최버들","정느티","한솔밭","윤관문","강들꽃","오도담"];
function rollGame(){const W=360,H=400,DUR=35;let st;
  const call=()=>{const r=rr();st.name=r<.3?ME:r<.62?pk(NEAR):pk(OTHER);if(st.name==="이관악 (조교님)")st.name="이관악 조교님";st.ct=1.25;st.ans=false;st.n++;};
  const yes=()=>{if(!st||st.over||st.ans||!st.name)return;st.ans=true;if(st.name===ME){st.score+=10;st.streak++;say(st,"교수님: 네, 출석.",.7);MG.snd("good");}else{st.score=Math.max(0,st.score-10);st.shame++;say(st,pk(["강의실이 술렁인다…","옆 사람이 쳐다본다","교수님: 그분은 아닌 것 같은데요?"]),1);MG.snd("click");}};
  const wake=()=>{if(!st||st.over)return;st.eye=Math.min(1,st.eye+.35);MG.snd("click");};
  const g={id:"roll",title:"🙋 출석 대답",w:W,h:H,buttons:[["네!",yes,true,true],["👀 정신 차리기",wake,false,true],["다시",()=>g.start()]],
   start(){st={clock:0,name:"",ct:1,ans:true,score:0,miss:0,shame:0,streak:0,eye:1,n:0,over:false,say:"",sayT:0};MG.tip(`내 이름은 '${ME}'. 불리면 '네!'(스페이스). 비슷한 이름 조심! 눈이 감기면 '정신 차리기'(E).`);MG.sub(`최고 ${rec("roll").best}점`);},
   key(k,d,rep){if(!d||rep)return false;if(k===" "||k==="Enter"){yes();return true;}if(k==="e"||k==="E"){wake();return true;}return false;},tap(x,y){if(y>300)wake();else yes();},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;st.eye=Math.max(0,st.eye-dt*(.12+st.clock*.004));st.ct-=dt;
     if(st.ct<=0){if(st.name===ME&&!st.ans){st.miss++;st.streak=0;say(st,"교수님: 이관악 학생? …결석.",1.2);MG.snd("click");}call();}
     if(st.clock>=DUR){const s=st.score;done(st,"roll",s,st.miss===0&&st.shame===0?"출석 완벽, 교수님이 이름을 외웠다":st.shame>=3?"오늘부터 별명이 '네 학생'":"그럭저럭 출석 인정",{name:"출석",xp:35,div:2,good:s>=60,titles:[[st.miss===0&&st.shame===0&&s>=80,"출석 대답의 정석"]]});}},
   draw(c){c.fillStyle="#e9ecef";c.fillRect(0,0,W,H);head(c,W,"교양 강의, 300명 대형 강의실",`${Math.max(0,Math.ceil(DUR-st.clock))}초 ${st.score}점`,"#364fc7");
     c.fillStyle="#2b8a3e";c.fillRect(30,52,W-60,90);emoji(c,"🧑‍🏫",W/2,104,44);
     const blur=st.eye<.35;c.fillStyle="#fff";c.fillRect(30,160,W-60,70);c.fillStyle=blur?"rgba(18,34,44,.25)":"#12222c";c.font=`700 ${blur?20:28}px sans-serif`;c.textAlign="center";
     const nm=st.name?(blur?st.name.replace(/[가-힣]/g,(ch,i)=>i%2?"…":ch):st.name):"";c.fillText(nm?`"${nm}?"`:"",W/2,206);
     c.fillStyle="#12222c";c.font="12px sans-serif";c.fillText(`내 이름: ${ME}`,W/2,252);
     c.fillStyle="#adb5bd";c.fillRect(40,310,W-80,14);c.fillStyle=st.eye<.35?"#fa5252":"#4c6ef5";c.fillRect(40,310,(W-80)*st.eye,14);c.fillStyle="#12222c";c.fillText(st.eye<.35?"😪 눈이 감긴다 (여기 눌러 정신 차리기)":"👀 정신",W/2,344);
     if(st.eye<.35){c.fillStyle=`rgba(0,0,0,${(.35-st.eye)*1.6})`;c.fillRect(0,40,W,H-40);}
     if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 3) 졸업 단체 사진 ── */
function photoGame(){const W=360,H=400,N=12,SHOTS=3,DUR=30;let st;
  const shoot=()=>{if(!st||st.over||st.flash>0)return;const open=st.ppl.filter(p=>!p.shut).length;const s=open===N?100:Math.max(0,open*7-20);st.score+=s;st.shots++;st.flash=.5;st.last=open;
    say(st,open===N?"찰칵! 모두 눈을 떴다. 액자에 걸 사진":`찰칵… ${N-open}명이 눈을 감았다`,1.4);MG.snd(open===N?"good":"click");if(st.shots>=SHOTS)fin();};
  const fin=()=>{const s=st.score;done(st,"photo",s,s>=300?"전원 눈 뜬 사진 세 장! 사진관 전설":s>=200?"그중 한 장은 쓸 만하다":"모두가 한 명씩 눈을 감은 사진만 남았다",{name:"단체 사진",xp:40,div:7,good:s>=200,titles:[[s>=300,"단체 사진의 신"]]});};
  const g={id:"photo",title:"📸 단체 사진",w:W,h:H,buttons:[["찰칵!",shoot,true,true],["다시",()=>g.start()]],
   start(){st={clock:0,ppl:[],score:0,shots:0,flash:0,over:false,say:"",sayT:0,last:-1};for(let i=0;i<N;i++)st.ppl.push({x:50+(i%6)*52,y:i<6?170:240,shut:rr()<.3,t:1+rr()*3,f:pk(["🧑‍🎓","👩‍🎓","👨‍🎓"])});
     say(st,"기사님: 자, 하나 둘 셋에 눈 크게 뜨세요~",2);MG.tip("눈 감은 사람(😑)을 눌러 깨운다. 모두 눈을 뜬 순간 '찰칵!' 세 장.");MG.sub(`최고 ${rec("photo").best}점`);},
   key(k,d,rep){if(d&&!rep&&(k===" "||k==="Enter")){shoot();return true;}return false;},
   tap(x,y){if(!st||st.over)return;let b=null,bd=30;for(const p of st.ppl){const d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;b=p;}}if(b&&b.shut){b.shut=false;b.t=1.2+rr()*2.4;MG.snd("click");}},
   step(dt){st.clock+=dt;st.sayT-=dt;st.flash-=dt;if(st.over)return;const sp=1+st.shots*.35;for(const p of st.ppl){p.t-=dt*sp;if(p.t<=0){if(!p.shut){p.shut=true;p.t=9;}else p.t=9;}}
     if(st.clock>=DUR&&!st.over){while(st.shots<SHOTS&&!st.over){st.flash=0;shoot();}}},
   draw(c){c.fillStyle="#cfe8ff";c.fillRect(0,0,W,H);head(c,W,month()===2||month()===8?"정문 앞, 졸업식 날":"정문 앞, 과 단체 사진",`${st.shots}/${SHOTS}장 ${st.score}점`,"#1864ab");
     c.fillStyle="#8d8d86";c.fillRect(60,60,240,70);c.fillStyle="#fff";c.font="700 14px sans-serif";c.textAlign="center";c.fillText("(정문 조형물)",W/2,100);c.fillStyle="#b2f2bb";c.fillRect(0,270,W,H-270);
     for(const p of st.ppl){emoji(c,p.shut?"😑":p.f,p.x,p.y,40);if(p.shut)emoji(c,"💤",p.x+17,p.y-22,18);}
     const shut=st.ppl.filter(p=>p.shut).length;c.fillStyle="#12222c";c.font="13px sans-serif";c.fillText(shut?`눈 감은 사람 ${shut}명`:"지금이다! 모두 눈 떴다",W/2,320);
     if(st.flash>0){c.fillStyle=`rgba(255,255,255,${st.flash*1.6})`;c.fillRect(0,40,W,H-40);}if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 4) 내 우산 찾기 ── */
const UCOL=["#e03131","#1c7ed6","#2f9e44","#f59f00","#212529","#ae3ec9","#868e96","#f783ac"],UPAT=["민무늬","물방울","줄무늬","체크"],UHAN=["J자 손잡이","곧은 손잡이"];
function umbrellaGame(){const W=360,H=420,ROUNDS=4;let st;
  const mk=()=>({c:Math.floor(rr()*UCOL.length),p:Math.floor(rr()*UPAT.length),h:Math.floor(rr()*2)});const same=(a,b)=>a.c===b.c&&a.p===b.p&&a.h===b.h;
  const newRound=()=>{const me=mk();const n=8+st.round*3;const list=[me];while(list.length<n){const u=mk();if(st.round>=2&&rr()<.5){u.c=me.c;}if(st.round>=3&&rr()<.5){u.p=me.p;}if(!list.some(x=>same(x,u)))list.push(u);}
    st.me=me;st.list=shuf(list);st.ph="show";st.pt=st.round>=2?1.6:2.2;st.rt=10;};
  const drawU=(c,u,x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=UCOL[u.c];c.beginPath();c.moveTo(-14,-30);c.lineTo(14,-30);c.lineTo(5,32);c.lineTo(-5,32);c.closePath();c.fill();
    c.save();c.clip();c.fillStyle="rgba(255,255,255,.75)";if(u.p===1)for(let i=0;i<6;i++){c.beginPath();c.arc(-6+(i%2)*12,-22+i*9,2.6,0,7);c.fill();}if(u.p===2)for(let i=0;i<5;i++)c.fillRect(-16,-28+i*12,32,4);if(u.p===3){for(let i=0;i<4;i++){c.fillRect(-16,-28+i*14,32,3);c.fillRect(-12+i*8,-30,3,62);}}c.restore();
    c.strokeStyle="#5c3d2e";c.lineWidth=3;c.beginPath();c.moveTo(0,32);c.lineTo(0,44);if(u.h===0)c.arc(-5,44,5,0,Math.PI);else c.lineTo(0,52);c.stroke();c.restore();};
  const pos=i=>{const n=st.list.length,cols=Math.min(6,n);const row=Math.floor(i/cols),col=i%cols;return [30+col*(W-60)/(cols-1||1),130+row*95];};
  const g={id:"umbrella",title:"☂️ 내 우산 찾기",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={round:0,score:0,over:false,clock:0,say:"",sayT:0,wrong:0};newRound();MG.tip("처음 보여 주는 내 우산의 색, 무늬, 손잡이를 기억했다가 우산꽂이에서 눌러 찾는다.");MG.sub(`최고 ${rec("umbrella").best}점`);},
   tap(x,y){if(!st||st.over||st.ph!=="find")return;let b=-1,bd=34;st.list.forEach((u,i)=>{const [px,py]=pos(i);const d=Math.hypot(x-px,y-(py+8));if(d<bd){bd=d;b=i;}});if(b<0)return;
     if(same(st.list[b],st.me)){const s=Math.round(40+st.rt*6);st.score+=s;say(st,`내 우산이다! (+${s})`,1);MG.snd("good");st.ph="res";st.pt=1;}else{st.rt-=2;st.wrong++;say(st,pk(["남의 우산이다. 우산 도둑 될 뻔","비슷한데 아니다","주인 있는 우산이에요!"]),1);MG.snd("click");}},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;if(st.ph==="show"){st.pt-=dt;if(st.pt<=0)st.ph="find";}else if(st.ph==="find"){st.rt-=dt;if(st.rt<=0){say(st,"못 찾았다… 편의점 우산을 샀다",1.2);st.ph="res";st.pt=1.2;}}
     else if(st.ph==="res"){st.pt-=dt;if(st.pt<=0){st.round++;if(st.round>=ROUNDS){const s=st.score;done(st,"umbrella",s,s>=360?"우산꽂이의 셜록":s>=220?"비 맞지 않고 집에 갔다":"오늘도 편의점 우산이 늘었다",{name:"우산 찾기",xp:35,div:9,good:s>=220,titles:[[s>=380,"우산을 잃어버리지 않는 사람"]]});}else newRound();}}},
   draw(c){c.fillStyle="#dee6ee";c.fillRect(0,0,W,H);head(c,W,"도서관 입구, 비 오는 저녁",`${Math.min(st.round+1,ROUNDS)}/${ROUNDS} ${st.score}점`,"#364fc7");
     if(st.ph==="show"){c.fillStyle="#12222c";c.font="700 15px sans-serif";c.textAlign="center";c.fillText("내 우산을 기억하자!",W/2,90);drawU(c,st.me,W/2,200,2.2);c.font="13px sans-serif";c.fillText(`${UPAT[st.me.p]}, ${UHAN[st.me.h]}`,W/2,330);
       c.fillStyle="#4c6ef5";c.fillRect(60,350,(W-120)*Math.max(0,st.pt/2.2),6);}
     else{c.fillStyle="#adb5bd";c.fillRect(10,H-60,W-20,10);st.list.forEach((u,i)=>{const [x,y]=pos(i);drawU(c,u,x,y,1);});c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="left";c.fillText(`남은 시간 ${Math.max(0,Math.ceil(st.rt))}초`,12,62);}
     if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 5) 기숙사 택배 찾기 ── */
function parcelGame(){const W=360,H=430,DUR=40,COLS=4,ROWS=5;let st;
  const d4=()=>String(1000+Math.floor(rr()*9000));
  const newTask=()=>{const room=`${900+Math.floor(rr()*3)+1}동 ${100+Math.floor(rr()*4)*100+Math.floor(rr()*20)+1}호`,code=d4();const boxes=[];const ti=Math.floor(rr()*COLS*ROWS);
    for(let i=0;i<COLS*ROWS;i++){if(i===ti){boxes.push({room,code});continue;}const t=rr();let r=room,cd=d4();if(t<.35)cd=code.slice(0,3)+((+code[3]+1+Math.floor(rr()*8))%10);else if(t<.6){r=room.replace(/\d+호/,m=>`${(parseInt(m)+1+Math.floor(rr()*9))}호`);cd=code;}else if(t<.75)cd=code.split("").reverse().join("")===code?d4():code.split("").reverse().join("");else r=`${900+Math.floor(rr()*3)+1}동 ${100+Math.floor(rr()*400)}호`;boxes.push({room:r,code:cd,s:.8+rr()*.4});}
    st.task={room,code};st.boxes=boxes;st.ti=ti;};
  const g={id:"parcel",title:"📦 기숙사 택배 찾기",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,n:0,wrong:0,fz:0,over:false,say:"",sayT:0};newTask();MG.tip("알림 문자의 호실과 송장 끝 네 자리가 모두 맞는 상자를 누른다. 숫자 하나 다른 상자가 수두룩하다.");MG.sub(`최고 ${rec("parcel").best}개`);},
   tap(x,y){if(!st||st.over||st.fz>0)return;const col=Math.floor((x-12)/((W-24)/COLS)),row=Math.floor((y-112)/58);if(col<0||col>=COLS||row<0||row>=ROWS)return;const i=row*COLS+col;
     if(i===st.ti){st.n++;say(st,pk(["찾았다! 엄마가 보낸 반찬","찾았다! 지난주에 산 모니터","찾았다! 전공책 중고 거래"]),.9);MG.snd("good");newTask();}else{st.wrong++;st.fz=.6;const b=st.boxes[i];say(st,b.room===st.task.room?"호실은 맞는데 송장 번호가 다르다":"남의 택배다. 제자리에!",.9);MG.snd("click");}},
   step(dt){st.clock+=dt;st.sayT-=dt;st.fz-=dt;if(st.over)return;if(st.clock>=DUR){const n=st.n;done(st,"parcel",n,n>=10?"택배실 아저씨가 일자리를 제안했다":n>=6?"오늘 온 택배는 다 찾았다":"택배 알림만 쌓여 간다",{name:"택배 찾기",xp:35,div:.25,unit:"개",good:n>=6,titles:[[n>=10,"택배실의 눈"]]});}},
   draw(c){c.fillStyle="#f1ede4";c.fillRect(0,0,W,H);head(c,W,"관악사 택배실",`${Math.max(0,Math.ceil(DUR-st.clock))}초 ${st.n}개`,"#7048e8");
     c.fillStyle="#fff";c.fillRect(12,48,W-24,52);c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="left";c.fillText("📱 [택배 도착] 보관 장소: 택배실",22,66);c.font="700 15px sans-serif";c.fillText(`${st.task.room}  송장 …${st.task.code}`,22,90);
     const cw=(W-24)/COLS;st.boxes.forEach((b,i)=>{const x=12+(i%COLS)*cw,y=112+Math.floor(i/COLS)*58;c.fillStyle="#d9a066";c.fillRect(x+3,y+3,cw-6,52);c.fillStyle="#fff";c.fillRect(x+8,y+10,cw-16,38);
       c.fillStyle="#12222c";c.font="10px sans-serif";c.textAlign="center";c.fillText(b.room,x+cw/2,y+25);c.font="700 13px monospace";c.fillText(`…${b.code}`,x+cw/2,y+42);});
     if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.n}개!`,st.result);},get state(){return st;}};return g;}

/* ── 6) 동아리 리크루팅 ── */
const TAGS=["등산","노래","코딩","요리","보드게임","사진","춤","봉사","천체 관측","밴드","탁구","글쓰기"];
const SUS=["인생 상담 무료로 해 드려요","좋은 말씀 전하러 왔어요","설문 하나만… 연락처도요","부업으로 월 300 버는 모임","조상님 얘기 좀 해도 될까요","지금 가입하면 명품 가방 증정"];
function recruitGame(){const W=360,H=430,DUR=35;let st;
  const nextFly=()=>{const r=rr();if(r<.2)st.f={sus:true,t:pk(SUS)};else{const tag=r<.55?pk(st.want):pk(TAGS.filter(t=>!st.want.includes(t)));st.f={sus:false,tag,t:`${tag} 동아리 '${pk(["관악","샤","자하","버들","느티","별빛","산마루","도담"])}${pk(["회","반","단","클럽","모임"])}'`};}st.ft=2.4-Math.min(1,st.clock*.03);};
  const take=()=>{if(!st||st.over||!st.f)return;const f=st.f;if(f.sus){st.score=Math.max(0,st.score-20);st.sus++;say(st,"…한 시간 동안 붙잡혔다 (−20)",1.3);MG.snd("click");}else if(st.want.includes(f.tag)){st.score+=15;st.got.push(f.tag);say(st,"딱 내 취향! 단톡방 초대받음",.9);MG.snd("good");}else{st.score=Math.max(0,st.score-5);st.junk++;say(st,"가방이 전단으로 꽉 찼다 (−5)",.9);MG.snd("click");}nextFly();};
  const pass=()=>{if(!st||st.over||!st.f)return;const f=st.f;if(f.sus){st.score+=10;say(st,"정중하게 거절! 갈 길 간다 (+10)",.9);MG.snd("good");}else if(st.want.includes(f.tag)){say(st,"앗, 내 취향이었는데…",.8);}nextFly();};
  const g={id:"recruit",title:"📣 동아리 리크루팅",w:W,h:H,buttons:[["받기",take,true,true],["괜찮아요",pass,false,true],["다시",()=>g.start()]],
   start(){st={clock:0,want:shuf(TAGS).slice(0,3),f:null,ft:0,score:0,sus:0,junk:0,got:[],over:false,say:"",sayT:0};nextFly();MG.tip("내 관심사에 맞는 동아리 전단만 '받기'(←), 나머지와 수상한 권유는 '괜찮아요'(→).");MG.sub(`최고 ${rec("recruit").best}점`);},
   key(k,d,rep){if(!d||rep)return false;if(k==="ArrowLeft"){take();return true;}if(k==="ArrowRight"){pass();return true;}return false;},tap(x){x<W/2?take():pass();},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;st.ft-=dt;if(st.ft<=0){if(st.f&&st.f.sus){st.score=Math.max(0,st.score-10);say(st,"머뭇거리다 붙잡혔다 (−10)",1);}nextFly();}
     if(st.clock>=DUR){const s=st.score,u=[...new Set(st.got)].length;done(st,"recruit",s,st.sus>0?"동아리보다 인생 상담을 먼저 들었다":u>=3?"관심사 동아리 세 곳 모두 찾았다! 새 학기가 기대된다":"전단은 많은데 갈 곳은 한두 곳",{name:"리크루팅",xp:35,div:3,good:s>=90,titles:[[st.sus===0&&u>=3,"동아리 고수"]]});}},
   draw(c){c.fillStyle="#fff4e6";c.fillRect(0,0,W,H);head(c,W,month()===9?"학생회관 앞, 2학기 개강 주":"학생회관 앞, 3월 개강 주",`${Math.max(0,Math.ceil(DUR-st.clock))}초 ${st.score}점`,"#d9480f");
     c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="left";c.fillText("내 관심사:",14,64);st.want.forEach((t,i)=>{c.fillStyle="#ffe8cc";c.fillRect(84+i*88,50,82,22);c.fillStyle="#d9480f";c.font="700 12px sans-serif";c.textAlign="center";c.fillText(t,125+i*88,65);});
     const f=st.f;if(f){c.save();c.translate(W/2,210);c.rotate(Math.sin(st.clock*3)*.04);c.fillStyle=f.sus?"#f8f9fa":"#fff";c.fillRect(-130,-80,260,160);c.strokeStyle=f.sus?"#868e96":"#fd7e14";c.lineWidth=3;c.strokeRect(-130,-80,260,160);
       emoji(c,f.sus?"🤝":"📄",0,-40,34);c.fillStyle="#12222c";c.font="700 14px sans-serif";c.textAlign="center";c.fillText(f.t,0,10);c.font="12px sans-serif";c.fillStyle="#495057";c.fillText(f.sus?"(눈을 반짝이며 다가온다)":"신입 부원 모집! 첫 모임 금요일 6시",0,40);c.restore();
       c.fillStyle="#ffd8a8";c.fillRect(W/2-130,298,260*Math.max(0,st.ft/2.4),5);}
     c.fillStyle="#495057";c.font="12px sans-serif";c.textAlign="center";c.fillText("← 받기          괜찮아요 →",W/2,330);c.fillText(`받은 관심 동아리 ${[...new Set(st.got)].join(", ")||"없음"}`,W/2,352);
     if(st.sayT>0)bubble(c,st.say,W,H-34);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ───────── 붙이기 ───────── */
const LIST=[["omr","📝","OMR 밀려쓰기",omrGame,"강의동 건물 안"],["roll","🙋","출석 대답",rollGame,"강의동 건물 안"],["photo","📸","단체 사진",photoGame,"정문 앞 사진관 기사님 (9~17시)"],
 ["umbrella","☂️","내 우산 찾기",umbrellaGame,"도서관 건물 안, 비 오면 모든 건물"],["parcel","📦","기숙사 택배 찾기",parcelGame,"기숙사 건물 안"],["recruit","📣","동아리 리크루팅",recruitGame,"개강 달(3월, 9월) 학생회관과 앞의 홍보 부원"]];
const F=Object.fromEntries(LIST.map(l=>[l[0],l[3]]));
const run=id=>()=>{G.exitBuilding&&G.exitBuilding();MG.open(F[id]());};
function lectureCard(){G.cardOpen("🎒 강의실에서 생긴 일","강의실은 늘 사건 현장",`<p>책상에 OMR 답안지가 놓여 있고, 교수님이 출석부를 펼친다.</p><p class="note">${["omr","roll"].map(id=>{const l=LIST.find(x=>x[0]===id);return `${l[1]} ${l[2]} ${D[id]&&D[id].best?`(최고 ${D[id].best})`:""}`;}).join("<br>")}</p>`);
  G.act("📝 기말고사 OMR",()=>{G.closeCard();MG.open(omrGame());},true);G.act("🙋 출석 부를 때",()=>{G.closeCard();MG.open(rollGame());});G.act("닫기",G.closeCard);}
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.mkNpc||!window.RPG||!window.RPG._||!G.NODES){setTimeout(boot,280);return;}R=window.__rpg;
  MG.spot({id:"omr",label:"📝 OMR 밀려쓰기",test:b=>b.k==="lecture",make:omrGame});
  MG.spot({id:"roll",label:"🙋 출석 대답",test:b=>b.k==="lecture",make:rollGame});
  MG.spot({id:"umbrella",label:"☂️ 내 우산 찾기",test:b=>b.k==="library"||raining,make:umbrellaGame,note:()=>raining?"☔ 비가 온다. 우산꽂이가 꽉 찼다":""});
  MG.spot({id:"parcel",label:"📦 택배실에서 내 상자 찾기",test:b=>b.k==="dorm",make:parcelGame});
  MG.spot({id:"recruit",label:"📣 동아리 리크루팅",test:b=>recruitSeason()&&(String(b.dong||"")==="63"||b===G.SU),make:recruitGame});
  const door=d=>{const t=G.BYDONG.get(d);return t?(G.NODES[t.door]?[G.NODES[t.door][0],G.NODES[t.door][1]]:[t.c[0],t.c[1]]):null;};
  try{NPCS.push(MG.mkNpc({id:"photog",label:"사진관 기사님 (E)",look:"admin",col:"#495057",c:MG.nodeNear([G.GATE[0],G.GATE[1]],14,30,"pg"),h:[9,17],calls:["단체 사진 찍고 가요~","눈 감으면 다시 찍습니다!","하나, 둘, 셋!"],hint:"사진관 기사님: 졸업 단체 사진",
      run:()=>{G.cardOpen("사진관 기사님","정문 앞, 삼각대를 세웠다",`<p>"${month()===2||month()===8?"졸업 축하해요! ":""}정문 앞에서 단체 사진 한 장 찍읍시다. 근데 꼭 한 명은 눈을 감더라고. 감은 사람 있으면 좀 깨워 줘요."</p><p class="note">${D.photo&&D.photo.best?`최고 ${D.photo.best}점`:"아직 기록 없음"}</p>`);
        G.act("찍어요!",()=>{G.closeCard();MG.open(photoGame());},true);G.act("다음에요",G.closeCard);}}));}catch(e){console.warn("CampusHappen photog",e);}
  try{const dr=door("63")||(G.SU?[G.SU.c[0],G.SU.c[1]]:null);if(dr)NPCS.push(MG.mkNpc({id:"recruiter",label:"동아리 홍보 부원 (E)",look:"fresh",col:"#fd7e14",c:MG.nodeNear(dr,8,28,"rc"),h:[11,18],when:()=>recruitSeason(),calls:["동아리 구경하고 가세요!","전단 하나 받아 가요~","첫 모임 금요일이에요!"],hint:"홍보 부원: 동아리 리크루팅",
      run:()=>{G.cardOpen("동아리 홍보 부원","학생회관 앞, 전단 한 뭉치",`<p>"개강 주라 여기가 제일 붐벼요. 관심사 맞는 데만 골라 받아요. 아, 그리고 동아리 아닌 '좋은 말씀' 권유는 그냥 지나가시면 돼요."</p>`);
        G.act("구경할래요!",()=>{G.closeCard();MG.open(recruitGame());},true);G.act("다음에요",G.closeCard);}}));}catch(e){console.warn("CampusHappen recruiter",e);}
  for(const [id,ic,nm,,where] of LIST)MG.register({id,icon:ic,name:nm,where,best:()=>D[id]&&D[id].best?`최고 ${D[id].best}`:""});
  try{X._more.TITLES.push(["happen6","캠퍼스 사건 수집가",()=>LIST.every(l=>D[l[0]]&&D[l[0]].plays),"캠퍼스에서 생길 법한 일 6가지 모두"]);}catch(_){}
  window.CampusHappen={D,LIST,omrGame,rollGame,photoGame,umbrellaGame,parcelGame,recruitGame,lectureCard,NPCS,get raining(){return raining;},set raining(v){raining=!!v;}};}
boot();
})();
