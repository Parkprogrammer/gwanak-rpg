/* 관악 미니게임 2집 (minigames2.js, window.MiniGames2). minigames.js 다음에 로드한다(작은 화면 틀, 좋아요 버튼은 MiniGames 것을 쓴다).
   1) 🍱 학식 식판 받기 (식당, 학생회관 건물 카드): 식판을 좌우로 움직여 떨어지는 밥, 국, 반찬을 받는다. 밥1, 국1, 반찬3이 모이면 "한 상 완성".
      천 원짜리 동전은 보너스. 미역국을 받으면 시험 징크스로 손이 미끄러져 3초 동안 좌우가 뒤바뀐다.
   2) 💬 조별과제 단톡방 (강의동 건물 카드): 단톡방에 말풍선이 올라온다. "저 이번 주 바빠서…" 같은 무임승차 핑계만 골라 눌러 지목한다.
      성실한 조원의 말을 누르면 감점. 마감이 다가올수록 빨라진다. 끝나면 조별과제 학점.
   3) 🤫 로봇 몰래 퇴근 (연구동 건물 카드, 옛 이름 '대학원생 칼퇴 작전'): '살금살금'을 누르고 있으면 문 쪽으로 간다. 연구실 로봇이 돌아보면 멈춰야 한다(무궁화 꽃 방식). 붙잡는 쪽은 놀아 달라는 로봇이다(2026-11-29 사용자: 교수가 나빠 보이는 내용 빼기).
      모터가 윙 하면 곧 돌아본다는 신호지만, 가끔은 돌아보지 않는다.
   4) 🐈 상스 지키기 (예술복합연구동 앞 '고양이 돌봄이'): 사방에서 손이 간식을 내민다. 사람 음식(떡볶이, 치킨, 소시지, 과자)은 눌러서 막고,
      고양이 사료, 물은 그냥 둔다. 짠 사람 음식은 고양이에게 위험하다는 캠퍼스 돌봄 수칙을 놀이로 옮겼다.
   모두 지어낸 이름 없는 인물이다. 진행은 localStorage "gwanak-minigames2-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-minigames2-v1";
let G=null,MG=null,R=null,X=null;
const D=Object.assign({tray:{best:0,plays:0,day:-9},chat:{best:0,plays:0,day:-9,grade:""},escape:{best:0,plays:0,day:-9,wins:0},cat:{best:0,plays:0,day:-9}},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
window.__minigames2=D;
const first=k=>{const f=D[k].day!==G.dayIdx();D[k].day=G.dayIdx();D[k].plays++;return f;};
const xp=(n,w)=>MG.xp(n,w),title=t=>MG.title(t),snd=n=>MG.snd(n),tip=t=>MG.tip(t),sub=t=>MG.sub(t);
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};
const bubble=(c,txt,W,y)=>{c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(txt).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,y,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(txt,W/2,y+18);};

/* ═════════ 1) 학식 식판 받기 ═════════ */
function trayGame(){const W=360,H=420,DUR=40,TW=92;let st=null;
  const KINDS=[["🍚","밥","r",3],["🍲","국","s",3],["🥚","계란말이","d",2],["🥬","김치","d",2],["🍖","제육","d",2],["🍤","튀김","d",1.5],["🪙","천 원","coin",0.8],["🥣","미역국","bad",1.4]];
  const wsum=KINDS.reduce((a,k)=>a+k[3],0);const pick=()=>{let r=rr()*wsum;for(const k of KINDS){r-=k[3];if(r<=0)return k;}return KINDS[0];};
  const say=(t,s)=>{st.say=t;st.sayT=s||1.6;};
  function end(){st.over=true;const n=st.score;const f=first("tray");const rec=n>D.tray.best;if(rec)D.tray.best=n;
    st.result=st.sets>=5?`한 상 ${st.sets}번! 여사님이 "학생 많이 먹어~"`:st.sets>=2?`한 상 ${st.sets}번. 든든하다`:n>=10?"반찬은 많이 받았는데 밥이 없다":"식판이 텅 비었다. 매점 가자";
    if(f)xp(Math.min(50,6+n),"식판");if(st.sets>=3)title("식판의 달인");if(st.sets>=6)title("학관 여사님의 최애");if(st.bad===0&&n>=15)title("미역국을 피한 자");save();
    tip(`${n}점, 한 상 ${st.sets}번${rec?", 새 기록!":""}, ${st.result}`);sub(`최고 ${D.tray.best}점`);snd(st.sets>=2?"badge":"click");}
  const g={id:"tray",title:"🍱 학식 식판 받기",w:W,h:H,buttons:[["◀",v=>{st.kl=v;},false,false,true],["▶",v=>{st.kr=v;},false,false,true],["다시",()=>g.start(),true]],
   start(){st={clock:0,score:0,sets:0,bad:0,x:W/2,tx:null,kl:false,kr:false,inv:0,items:[],next:0.4,plate:{r:0,s:0,d:0},over:false,say:"",sayT:0,pop:[]};
     tip("←→, 버튼, 화면 끌기로 식판을 움직여 밥, 국, 반찬을 받는다. 밥1, 국1, 반찬3이면 한 상! 🥣미역국은 피하자.");sub(`최고 ${D.tray.best}점`);say("배식 시작합니다~",1.6);},
   key(k,down){if(k==="ArrowLeft"||k==="a"||k==="A"){st.kl=down;return true;}if(k==="ArrowRight"||k==="d"||k==="D"){st.kr=down;return true;}return false;},
   tap(x){st.tx=x;},drag(x){st.tx=x;},
   step(dt){st.clock+=dt;st.sayT-=dt;for(const p of st.pop)p.t-=dt;st.pop=st.pop.filter(p=>p.t>0);if(st.over)return;st.inv-=dt;
     if(st.clock>=DUR){end();return;}
     const dir=(st.kr?1:0)-(st.kl?1:0);const inv=st.inv>0?-1:1;
     if(dir)st.x+=dir*inv*300*dt;else if(st.tx!=null){const d=(st.tx-st.x)*inv;st.x+=Math.sign(d)*Math.min(Math.abs(d),360*dt);if(Math.abs(d)<2)st.tx=null;}
     st.x=Math.max(TW/2,Math.min(W-TW/2,st.x));
     const sp=1+st.clock/DUR*0.9;st.next-=dt;if(st.next<=0){st.next=(0.62/sp)*(0.6+rr()*0.8);const k=pick();st.items.push({k,x:24+rr()*(W-48),y:-20,vy:(120+rr()*60)*sp,rot:0});}
     for(const it of st.items){it.y+=it.vy*dt;
       if(!it.done&&it.y>H-62&&it.y<H-36&&Math.abs(it.x-st.x)<TW/2+6){it.done=true;const [e,n,t]=it.k;
         if(t==="bad"){st.inv=3;st.bad++;st.score=Math.max(0,st.score-2);say("미역국! 손이 미끄러진다 (좌우 반대 3초)",2);snd("click");}
         else if(t==="coin"){st.score+=3;st.pop.push({x:it.x,y:H-70,txt:"+3 천원!",t:0.8});snd("good");}
         else{st.score++;st.plate[t]=Math.min(t==="d"?3:1,st.plate[t]+1);st.pop.push({x:it.x,y:H-70,txt:n,t:0.6});
           if(st.plate.r>=1&&st.plate.s>=1&&st.plate.d>=3){st.sets++;st.score+=5;st.plate={r:0,s:0,d:0};say(pk(["한 상 완성! +5","오늘 메뉴 괜찮은데? +5","이게 천원의 행복 +5"]),1.4);snd("badge");}}}}
     st.items=st.items.filter(it=>!it.done&&it.y<H+20);},
   draw(c){c.fillStyle="#f6efe1";c.fillRect(0,0,W,H);c.fillStyle="#e5d9bf";c.fillRect(0,0,W,58);c.fillStyle="#12222c";c.font="700 15px sans-serif";c.textAlign="left";c.fillText(`학생회관 식당, ${Math.max(0,Math.ceil(DUR-st.clock))}초`,12,24);c.textAlign="right";c.fillText(`${st.score}점, 한 상 ${st.sets}`,W-12,24);
     c.font="12px sans-serif";c.textAlign="left";c.fillStyle="#5a6b73";c.fillText(`식판: 밥 ${st.plate.r}/1, 국 ${st.plate.s}/1, 반찬 ${st.plate.d}/3`,12,46);
     for(const it of st.items){emoji(c,it.k[0],it.x,it.y,28);if(it.k[2]==="bad"){c.fillStyle="#2d6a2d";c.font="700 10px sans-serif";c.textAlign="center";c.fillText("미역국",it.x,it.y+22);}}
     const y=H-48;c.fillStyle=st.inv>0?"#9fc6a0":"#c8ccd0";c.fillRect(st.x-TW/2,y,TW,18);c.strokeStyle="#8b9298";c.lineWidth=2;c.strokeRect(st.x-TW/2,y,TW,18);
     c.fillStyle="#aeb4ba";for(let i=0;i<4;i++)c.fillRect(st.x-TW/2+6+i*21,y+4,16,10);
     for(const p of st.pop){c.fillStyle="#d9480f";c.font="700 13px sans-serif";c.textAlign="center";c.fillText(p.txt,p.x,p.y-(0.8-p.t)*30);}
     if(st.inv>0){c.fillStyle="rgba(45,106,45,.15)";c.fillRect(0,58,W,H-58);}
     if(st.sayT>0&&st.say)bubble(c,st.say,W,64);if(st.over)MG.banner(c,W,`${st.score}점!`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 2) 조별과제 단톡방 ═════════ */
function chatGame(){const W=360,H=440,DUR=40;let st=null;
  const WHO=[["🐻","곰"],["🦊","여우"],["🐰","토끼"],["🐧","펭귄"],["🦉","부엉이"]];
  const BAD=["저 이번 주 너무 바빠서ㅠㅠ","자료조사 제가 할게요! (3일째 무소식)","혹시 이거 언제까지였죠?","갑자기 아파서요 ㅠ","넵!! (읽고 사라짐)","제 파트 거의 다 했어요 (0%)","와이파이가 안 돼서…","발표는 제가 할게요 (대본 써 주세요)","오늘 회의 못 갈 것 같아요","좋은 의견이에요~👍 (끝)","저는 아무거나 괜찮아요!","PPT는 누가 해요? 저 빼고요"];
  const GOOD=["PPT 3장까지 만들었어요","자료 정리해서 올렸어요 📎","회의록 공유합니다","오늘 7시 학관 어때요?","참고문헌 정리 끝!","제 파트 초안 올렸어요","오탈자 고쳤어요","발표 대본 1차 완성","표 다시 그렸어요","결론 부분 제가 맡을게요 (오늘 밤까지)"];
  const say=(t,s)=>{st.say=t;st.sayT=s||1.5;};
  function end(){st.over=true;const tot=st.hit+st.free,acc=tot?st.hit/tot:0;const gr=st.wrong>3?"C+":acc>=0.9?"A+":acc>=0.75?"A0":acc>=0.6?"B+":acc>=0.4?"B0":"C0";st.grade=gr;
    const f=first("chat");const sc=st.hit*2-st.wrong*2;const rec=sc>D.chat.best;if(rec){D.chat.best=sc;D.chat.grade=gr;}
    st.result=gr==="A+"?"무임승차 0! 조장이 감동했다":gr.startsWith("A")?"거의 다 잡았다. 결과물도 좋다":gr.startsWith("B")?"몇 명은 끝까지 탔다":"…이번 학기는 혼자 했다";
    if(f)xp(Math.min(50,8+st.hit*2),"조별과제");if(gr==="A+")title("무임승차 감별사");if(st.wrong===0&&st.hit>=10)title("억울한 사람은 없다");save();
    tip(`학점 ${gr}, 지목 ${st.hit}, 놓친 무임승차 ${st.free}, 잘못 지목 ${st.wrong}${rec?", 새 기록!":""}`);sub(`최고 ${D.chat.best}점 (${D.chat.grade||"-"})`);snd(gr.startsWith("A")?"badge":"click");}
  const g={id:"chat",title:"💬 조별과제 단톡방",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,msgs:[],next:0.3,hit:0,free:0,wrong:0,freeze:0,over:false,say:"",sayT:0,grade:""};tip("무임승차 핑계만 골라 눌러 지목한다! 성실한 조원을 누르면 감점.");sub(`최고 ${D.chat.best}점`);say("조별과제 단톡방 (5명)",1.4);},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;st.freeze-=dt;if(st.clock>=DUR){end();return;}
     const p=st.clock/DUR;const speed=38+p*46;st.next-=dt;if(st.next<=0){st.next=(1.25-p*0.55)*(0.75+rr()*0.5);const bad=rr()<0.48;const w=pk(WHO);st.msgs.push({w,txt:bad?pk(BAD):pk(GOOD),bad,y:H+4,side:rr()<0.5?0:1,t:null});}
     for(const m of st.msgs){m.y-=speed*dt;if(m.t)m.t.k-=dt;}
     for(const m of st.msgs)if(m.y<70&&!m.gone){m.gone=true;if(m.bad&&!m.t)st.free++;}
     st.msgs=st.msgs.filter(m=>m.y>40);},
   tap(x,y){if(!st||st.over||st.freeze>0)return;for(const m of st.msgs){if(m.t||y<m.y-4||y>m.y+40)continue;
       if(m.bad){m.t={ok:true,k:0.8};st.hit++;snd("good");if(st.hit%5===0)say(pk(["조장: 역시 믿을 사람은 너뿐","단톡방이 조용해졌다","교수님께 기여도 평가서 제출 각"]));}
       else{m.t={ok:false,k:0.8};st.wrong++;st.freeze=0.6;say(pk(["성실한 조원을 의심했다… 😇","\"저 진짜 했는데요?\" 📎","분위기 싸해졌다"]),1.4);snd("click");}return;}},
   draw(c){c.fillStyle="#b2c7d9";c.fillRect(0,0,W,H);c.fillStyle="#12222c";c.fillRect(0,0,W,46);c.fillStyle="#fff";c.font="700 15px sans-serif";c.textAlign="left";c.fillText("◀  조별과제 (5)",12,28);
     const p=st.clock/DUR;const dd=p<0.4?"D-3":p<0.75?"D-1":"23:59";c.textAlign="right";c.fillStyle=p>=0.75?"#ff8a7a":"#fff";c.fillText(`마감 ${dd}`,W-12,28);
     for(const m of st.msgs){c.font="13px sans-serif";const tw=Math.min(W-90,c.measureText(m.txt).width+20);const x=m.side?W-tw-14:52;
       if(!m.side)emoji(c,m.w[0],30,m.y+18,24);c.fillStyle=m.t?(m.t.ok?"#ffd0c8":"#ffe9a8"):m.side?"#fef01b":"#fff";c.fillRect(x,m.y,tw,32);c.fillStyle="#12222c";c.textAlign="left";c.fillText(m.txt,x+10,m.y+21);
       if(!m.side){c.fillStyle="#3c4b55";c.font="10px sans-serif";c.fillText(m.w[1],x,m.y-3);}
       if(m.t){c.fillStyle=m.t.ok?"#d9480f":"#7a6a00";c.font="700 14px sans-serif";c.textAlign="center";c.fillText(m.t.ok?"🚨 지목!":"😇 억울",x+tw/2,m.y-4);}}
     c.fillStyle="#12222c";c.fillRect(0,H-30,W,30);c.fillStyle="#fff";c.font="12px sans-serif";c.textAlign="left";c.fillText(`지목 ${st.hit}, 놓침 ${st.free}, 잘못 지목 ${st.wrong}`,12,H-11);
     if(st.sayT>0&&st.say)bubble(c,st.say,W,52);if(st.over)MG.banner(c,W,`조별과제 학점 ${st.grade}`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 3) 로봇 몰래 퇴근 ═════════ */
function escapeGame(){const W=360,H=380,X0=46,DOOR=318,LIMIT=45;let st=null;
  const CAUGHT=["수건 개는 거 한 번만 더 봐 주세요!","탁구 한 판만요! 한 판만!","어디 가세요? 저 방금 새 동작 배웠는데요","(…눈이 마주쳤다. 손을 흔든다)","산책… 산책 가는 거죠?","데모 하나만 더 찍고 가요!"];
  const say=(t,s)=>{st.say=t;st.sayT=s||1.6;};
  const clock=k=>{const s=17*3600+58*60+Math.floor(k*2.7);return `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor(s/60)%60).padStart(2,"0")}`;};
  function setPhase(p){st.ph=p;st.pt=p==="away"?1.1+rr()*2.2:p==="warn"?0.45+rr()*0.25:p==="look"?1.0+rr()*0.9:0;if(p==="warn"){st.fake=rr()<0.3;say(pk(["윙…","(모터 소리)","삐빅?"]),0.7);}if(p==="look")st.lookT=0;}
  function end(win){st.over=true;st.win=win;const f=first("escape");const k=st.clock;
    if(win){D.escape.wins++;const sc=Math.round(1000-k*10+st.lives*50);if(sc>D.escape.best)D.escape.best=sc;st.result=st.lives===3?"로봇 몰래 퇴근. 엘리베이터 문이 닫힌다":"붙잡힐 뻔했지만 퇴근 성공";if(f)xp(30,"칼퇴");title("칼퇴 성공한 대학원생");if(st.lives===3)title("연구실의 그림자");if(D.escape.wins>=5)title("6시 땡");}
    else{st.result=st.lives<=0?"\"한 판만 더요!\" 로봇과 탁구 세 판을 쳤다. 그래도 6시 반엔 나왔다":"망설이다 보니 로봇이 문 앞까지 배웅을 나왔다";if(f)xp(10,"칼퇴");}
    save();tip(st.result);sub(`칼퇴 ${D.escape.wins}번`);snd(win?"badge":"click");}
  const g={id:"escape",title:"🤫 로봇 몰래 퇴근",w:W,h:H,buttons:[["🤫 살금살금 (누르고 있기)",v=>{st.hold=v;},true,false,true],["다시",()=>g.start()]],
   start(){st={clock:0,x:X0,hold:false,lives:3,frz:0,ph:"away",pt:2,fake:false,lookT:0,over:false,win:false,say:"",sayT:0,result:"",bob:0};setPhase("away");st.pt=1.6;
     tip("살금살금(스페이스, 버튼, 화면 누르고 있기)으로 문까지! 로봇이 돌아볼 때 움직이면 놀아 달라고 붙잡는다. 모터가 윙 하면 곧 돌아본다.");sub(`칼퇴 ${D.escape.wins}번`);say("17:58… 로봇이 놀자고 하기 전에 나가자",1.8);},
   key(k,down){if(k===" "||k==="ArrowRight"||k==="d"||k==="D"){st.hold=down;return true;}return false;},
   tap(){st.hold=true;},release(){st.hold=false;},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;st.frz-=dt;if(st.clock>=LIMIT){end(false);return;}
     st.pt-=dt;if(st.pt<=0){if(st.ph==="away")setPhase("warn");else if(st.ph==="warn")setPhase(st.fake?"away":"look");else if(st.ph==="look")setPhase("away");}
     if(st.ph==="look")st.lookT+=dt;
     const moving=st.hold&&st.frz<=0;if(moving){st.x+=44*dt;st.bob+=dt*10;}
     if(moving&&st.ph==="look"&&st.lookT>0.18){st.lives--;st.frz=1.3;st.x=Math.max(X0,st.x-55);say(pk(CAUGHT),1.8);snd("click");if(st.lives<=0){end(false);return;}}
     if(st.x>=DOOR){st.x=DOOR;end(true);}},
   draw(c){c.fillStyle="#e8e2d4";c.fillRect(0,0,W,H);c.fillStyle="#d3cbb8";c.fillRect(0,H-90,W,90);
     c.fillStyle="#3b3f45";c.fillRect(DOOR+4,H-210,34,120);c.fillStyle="#7fc4a0";c.fillRect(DOOR+8,H-230,26,14);c.fillStyle="#fff";c.font="9px sans-serif";c.textAlign="center";c.fillText("EXIT",DOOR+21,H-219);
     c.fillStyle="#cfc7b2";c.fillRect(150,H-150,90,10);c.fillStyle="#2b3a44";c.fillRect(178,H-200,50,36);c.fillStyle="#7fb2d9";c.fillRect(182,H-196,42,28);
     const look=st.ph==="look";c.save();c.translate(196,H-118);c.fillStyle="#2d6fb3";c.fillRect(-14,-6,28,40);c.fillStyle="#e3e8ec";c.fillRect(-13,-44,26,40);c.fillStyle="#eef1f4";c.fillRect(-12,-66,24,22);
     if(look){c.fillStyle="#0e1a24";c.fillRect(-10,-61,20,9);c.fillStyle="#8fe3ff";c.fillRect(-7,-58,4,3);c.fillRect(3,-58,4,3);}else{c.fillStyle="#c9d2d9";c.fillRect(-10,-61,20,9);}c.restore();
     if(st.ph==="warn"){c.fillStyle="#d9480f";c.font="700 16px sans-serif";c.textAlign="center";c.fillText("윙…",196,H-196-32);}
     if(look){c.fillStyle="rgba(217,72,15,.12)";c.beginPath();c.moveTo(196,H-170);c.lineTo(0,H-260);c.lineTo(0,H-40);c.closePath();c.fill();}
     c.fillStyle="#cfc7b2";c.fillRect(16,H-150,70,10);
     c.save();c.translate(st.x,H-92);c.strokeStyle="#2b3a44";c.lineWidth=4;c.lineCap="round";const s=Math.sin(st.bob)*6;c.beginPath();c.moveTo(0,-24);c.lineTo(-5+s,0);c.stroke();c.beginPath();c.moveTo(0,-24);c.lineTo(5-s,0);c.stroke();
     c.fillStyle="#b48cff";c.fillRect(-9,-52,18,30);c.fillStyle="#4a4a4a";c.fillRect(-15,-50,8,22);c.fillStyle="#f1d2b3";c.beginPath();c.arc(0,-62,9,0,7);c.fill();c.restore();
     c.fillStyle="#12222c";c.textAlign="left";c.font="700 24px sans-serif";c.fillText(clock(st.clock),12,32);c.font="12px sans-serif";c.fillText(`목숨 ${"❤️".repeat(Math.max(0,st.lives))}, 문까지 ${Math.max(0,Math.round((DOOR-st.x)/(DOOR-X0)*100))}%`,12,52);
     c.textAlign="right";c.fillText(look?"교수님이 보고 있다!":st.ph==="warn"?"…?":"교수님: 모니터 보는 중",W-12,32);
     if(st.sayT>0&&st.say)bubble(c,st.say,W,62);if(st.over)MG.banner(c,W,st.win?"칼퇴 성공!":"탁구 확정…",st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 4) 상스 지키기 ═════════ */
function catGame(){const W=360,H=420,CX=180,CY=238,DUR=35;let st=null;
  const HUMAN=[["🍗","치킨"],["🌭","소시지"],["🍪","과자"],["🍫","초콜릿"],["🥘","떡볶이"],["🍕","피자"]],OK=[["🥫","고양이 사료"],["💧","물"]];
  const say=(t,s)=>{st.say=t;st.sayT=s||1.6;};
  function end(){st.over=true;const n=st.score;const f=first("cat");const rec=n>D.cat.best;if(rec)D.cat.best=n;
    st.result=st.mood>=80?"상스가 골골송을 부른다":st.mood>=50?"상스가 꼬리를 세웠다":"상스가 배탈이 날 뻔했다";
    if(f)xp(Math.min(45,6+n),"상스 지키기");if(n>=20&&st.mood>=80)title("캠퍼스 고양이 돌봄이");if(st.leak===0&&n>=12)title("사람 음식 철벽");save();
    tip(`${n}점, 기분 ${Math.round(st.mood)}, ${st.result}, 고양이에게 짠 사람 음식은 위험해요.`);sub(`최고 ${D.cat.best}점`);snd(st.mood>=80?"badge":"click");}
  const g={id:"cat",title:"🐈 상스 지키기",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,score:0,mood:70,leak:0,hands:[],next:0.5,over:false,say:"",sayT:0,purr:0};tip("사람 음식을 든 손은 눌러서 막고, 🥫사료, 💧물은 그냥 둔다.");sub(`최고 ${D.cat.best}점`);say("\"얘 상스야? 이거 줘도 돼?\"",1.6);},
   step(dt){st.clock+=dt;st.sayT-=dt;st.purr-=dt;if(st.over)return;if(st.clock>=DUR){end();return;}
     const p=st.clock/DUR;st.next-=dt;if(st.next<=0){st.next=(1.0-p*0.5)*(0.6+rr()*0.7);const a=rr()*Math.PI*2;const ok=rr()<0.33;const it=ok?pk(OK):pk(HUMAN);
       st.hands.push({a,d:230,v:(55+p*55)*(0.85+rr()*0.3),ok,it,st:0,k:0});}
     for(const h of st.hands){if(h.st===0){h.d-=h.v*dt;if(h.d<=34){h.st=2;h.k=0.7;
           if(h.ok){st.score+=1;st.mood=Math.min(100,st.mood+6);st.purr=0.8;snd("good");}
           else{st.score=Math.max(0,st.score-2);st.mood=Math.max(0,st.mood-15);st.leak++;say(pk(["앗, 짠 음식이 들어갔다…","상스가 냄새만 맡고 고개를 돌렸다 (다행)","사람 음식은 고양이 콩팥에 부담이 돼요"]),1.6);snd("click");}}}
       else{h.k-=dt;if(h.st===1)h.d+=180*dt;}}
     st.hands=st.hands.filter(h=>h.st===0||h.k>0);},
   tap(x,y){if(!st||st.over)return;let best=null,bd=40;for(const h of st.hands){if(h.st)continue;const hx=CX+Math.cos(h.a)*h.d,hy=CY+Math.sin(h.a)*h.d;const d=Math.hypot(x-hx,y-hy);if(d<bd){bd=d;best=h;}}
     if(!best)return;best.st=1;best.k=0.7;if(!best.ok){st.score+=1;snd("good");if(st.score%6===0)say(pk(["사람 음식은 안 돼요!","\"아 몰랐어요, 고마워요\"","철벽 수비!"]));}
     else{st.score=Math.max(0,st.score-1);st.mood=Math.max(0,st.mood-5);say("앗, 그건 고양이 밥인데…",1.2);}},
   draw(c){c.fillStyle="#cfe3c2";c.fillRect(0,0,W,H);c.fillStyle="#b9d3a9";c.beginPath();c.arc(CX,CY,70,0,7);c.fill();
     c.fillStyle="#c8a46a";c.fillRect(CX-40,CY-112,80,44);c.fillStyle="#8b6a3c";c.font="10px sans-serif";c.textAlign="center";c.fillText("르네상스 타워",CX,CY-86);
     c.save();c.translate(CX,CY);c.fillStyle="#f3a64a";c.beginPath();c.ellipse(0,10,24,17,0,0,7);c.fill();c.beginPath();c.arc(0,-12,15,0,7);c.fill();
     c.beginPath();c.moveTo(-13,-20);c.lineTo(-9,-34);c.lineTo(-3,-24);c.fill();c.beginPath();c.moveTo(13,-20);c.lineTo(9,-34);c.lineTo(3,-24);c.fill();
     c.fillStyle="#222";c.beginPath();c.arc(-5,-13,2,0,7);c.arc(5,-13,2,0,7);c.fill();c.strokeStyle="#f3a64a";c.lineWidth=5;c.beginPath();c.moveTo(22,14);c.quadraticCurveTo(40,0+Math.sin(st.clock*4)*8,34,-18);c.stroke();c.restore();
     if(st.purr>0){c.fillStyle="#7a4f2a";c.font="700 13px sans-serif";c.textAlign="center";c.fillText("골골골~",CX,CY-44);}
     for(const h of st.hands){const hx=CX+Math.cos(h.a)*h.d,hy=CY+Math.sin(h.a)*h.d;c.strokeStyle="#f1d2b3";c.lineWidth=10;c.lineCap="round";c.beginPath();c.moveTo(CX+Math.cos(h.a)*300,CY+Math.sin(h.a)*300);c.lineTo(hx,hy);c.stroke();
       c.fillStyle=h.st===1?"rgba(255,255,255,.5)":h.ok?"rgba(95,208,184,.35)":"rgba(233,119,107,.28)";c.beginPath();c.arc(hx,hy,20,0,7);c.fill();emoji(c,h.it[0],hx,hy,24);c.fillStyle="#12222c";c.font="10px sans-serif";c.textAlign="center";c.fillText(h.it[1],hx,hy+28);
       if(h.st===1){c.fillStyle="#d9480f";c.font="700 13px sans-serif";c.fillText(h.ok?"앗":"안 돼요!",hx,hy-26);}}
     c.fillStyle="#12222c";c.font="700 15px sans-serif";c.textAlign="left";c.fillText(`${Math.max(0,Math.ceil(DUR-st.clock))}초, ${st.score}점`,12,26);
     c.fillStyle="rgba(0,0,0,.2)";c.fillRect(12,36,120,9);c.fillStyle=st.mood<40?"#e9776b":"#5fd0b8";c.fillRect(12,36,120*st.mood/100,9);c.fillStyle="#12222c";c.font="11px sans-serif";c.fillText("상스 기분",138,44);
     if(st.sayT>0&&st.say)bubble(c,st.say,W,H-40);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 붙이기 ═════════ */
let ready=false,catNpc=null;
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!window.RPG||!window.RPG._||!G.NODES||!G.NODES.length){setTimeout(boot,220);return;}
  R=window.__rpg;
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started){
      const run=f=>()=>{G.exitBuilding&&G.exitBuilding();MG.open(f());};
      if(b.k==="food"||b===G.SU)G.act("🍱 학식 식판 받기 (40초)",run(trayGame));
      if(b.k==="lecture")G.act("💬 조별과제 단톡방 (40초)",run(chatGame));
      if(b.k==="lab")G.act("🤫 로봇 몰래 퇴근",run(escapeGame));}}catch(_){}return r;};
  try{const t=G.BYDONG.get("74");const door=t?(G.NODES[t.door]?[G.NODES[t.door][0],G.NODES[t.door][1]]:[t.c[0],t.c[1]]):(G.JAHA?[G.JAHA.p[0][0],G.JAHA.p[0][1]]:[G.GATE[0],G.GATE[1]]);
    catNpc=MG.mkNpc({id:"catcare",label:"고양이 돌봄이 (E)",look:"fresh",col:"#5fd0b8",c:MG.nodeNear(door,8,30,"cc"),h:[8,21],calls:["사람 음식은 주지 마세요~","상스 좀 같이 지켜 줄래요?","고양이 밥은 사료로!"],hint:"고양이 돌봄이: 상스 지키기",
      run:()=>{G.cardOpen("고양이 돌봄이","르네상스 타워 앞, 수의대 동아리(자칭)",`<p>"이 타워에 사는 고양이가 상스예요. 다들 예쁘다고 떡볶이며 치킨을 주려고 하는데, 짠 사람 음식은 고양이한테 위험하거든요. 같이 좀 막아 줄래요? 사료랑 물은 괜찮아요!"</p><p class="note">${D.cat.best?`최고 ${D.cat.best}점`:"아직 기록 없음"}</p>`);
        G.act("같이 지켜요!",()=>{G.closeCard();MG.open(catGame());},true);G.act("다음에요",G.closeCard);}});}catch(e){console.warn("MiniGames2 npc",e);}
  MG.register({id:"tray",icon:"🍱",name:"학식 식판 받기",where:"식당, 학생회관 건물 안",best:()=>D.tray.best?`최고 ${D.tray.best}점`:""});
  MG.register({id:"chat",icon:"💬",name:"조별과제 단톡방",where:"아무 강의동 건물 안",best:()=>D.chat.best?`최고 학점 ${D.chat.grade}`:""});
  MG.register({id:"escape",icon:"🏃",name:"로봇 몰래 퇴근",where:"연구동 건물 안",best:()=>D.escape.wins?`칼퇴 ${D.escape.wins}번`:""});
  MG.register({id:"cat",icon:"🐈",name:"상스 지키기",where:"예술복합연구동(74동) 앞 고양이 돌봄이 (8~21시)",best:()=>D.cat.best?`최고 ${D.cat.best}점`:""});
  try{X._more.TITLES.push(["mg2_tray","식판의 달인",()=>D.tray.best>=40,"식판 40점"],["mg2_chat","무임승차 감별사",()=>D.chat.grade==="A+","조별과제 A+"],["mg2_esc","칼퇴 성공한 대학원생",()=>D.escape.wins>=1,"칼퇴 작전 성공"],["mg2_cat","캠퍼스 고양이 돌봄이",()=>D.cat.best>=20,"상스 지키기 20점"]);}catch(_){}
  try{const L=window.Lexicon;if(L&&!L.W.some(w=>w[0]==="freeride"))L.W.push(["freeride","무임승차","조별과제에서 아무것도 안 하고 점수만 받아 가는 조원.","\"저 이번 주 바빠서…\"가 대표 대사다.",()=>D.chat.plays>=1]);if(L&&!L.W.some(w=>w[0]==="kaltoe"))L.W.push(["kaltoe","칼퇴","퇴근 시간에 칼같이 퇴근하는 것.","로봇에게는 퇴근이 없어서 이 말을 제일 부러워한다.",()=>D.escape.plays>=1]);}catch(_){}
  ready=true;window.MiniGames2={D,trayGame,chatGame,escapeGame,catGame,get catNpc(){return catNpc;}};}
boot();
})();
