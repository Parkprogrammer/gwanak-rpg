/* 관악 미니게임 3집 (minigames3.js, window.MiniGames3). minigames.js 다음에 로드한다(작은 화면 틀과 좋아요 버튼은 MiniGames 것을 쓴다).
   운동장 셋과 도서관 하나.
   1) 🏀 버저비터 (농구장): 30초 동안 자유투, 3점, 하프라인에서 번갈아 쏜다. 힘 막대가 초록 칸에 올 때 슛. 멀수록 칸이 좁고 점수가 크다. 마지막 5초는 두 배.
      골대 바로 앞에서 E로 하는 슛 연습(sports.js)과는 다른 놀이다. 운동장 게시판에서 연다.
   2) ⚽ 승부차기 (축구장, 대운동장, 관악사 운동장): 다섯 번 찬다. 좌우 조준선과 높이 조준선을 차례로 멈춘다. 골키퍼는 내가 자주 차는 쪽을 읽는다.
   3) 🏃 400m 달리기 (대운동장, 그 밖의 운동장): 왼쪽과 오른쪽을 번갈아 눌러 달린다. 같은 쪽을 두 번 누르면 발이 꼬이고, 너무 몰아치면 숨이 찬다.
   4) 📚 청구기호 책 정리 (중앙도서관, 도서관 건물 카드): 뒤섞인 책을 두 권씩 눌러 자리를 바꿔 청구기호 순서로 꽂는다. 세 판, 60초.
   운동장 놀이는 체육시설(Sports.list) 가까이에서 E로 여는 '운동장 게시판'에서 고른다. 상대 선수는 모두 이름 없는 지어낸 인물이다.
   진행은 localStorage "gwanak-minigames3-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY="gwanak-minigames3-v1";
let G=null,MG=null,R=null,X=null,ready=false;
const D=Object.assign({hoop:{best:0,plays:0,day:-9},pk:{best:0,plays:0,day:-9,perfect:0},run:{best:0,plays:0,day:-9,wins:0},book:{best:0,plays:0,day:-9}},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
const first=k=>{const f=D[k].day!==G.dayIdx();D[k].day=G.dayIdx();D[k].plays++;return f;};
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};
const text=(c,t,x,y,f,col,al)=>{c.font=f||"13px sans-serif";c.fillStyle=col||"#12222c";c.textAlign=al||"left";c.fillText(t,x,y);};
const bubble=(c,t,W,y)=>{c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(t).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,y,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(t,W/2,y+18);};

/* ═════════ 1) 버저비터 ═════════ */
const SPOT=[{n:"자유투",d:4.6,pt:1,z:.11},{n:"3점",d:6.75,pt:3,z:.075},{n:"하프라인",d:13.5,pt:5,z:.045}];
const ANG=52*Math.PI/180,RELH=2.2,RIMH=3.05;
const idealV=d=>Math.sqrt(9.8*d*d/(2*Math.cos(ANG)**2*(d*Math.tan(ANG)-(RIMH-RELH))));
function hoopGame(){const W=360,H=420,DUR=30,GY=H-70;let st=null;
  const next=()=>{const r=rr();st.spot=r<.45?0:r<.85?1:2;st.ball=null;st.p=0;st.dir=1;};
  function shoot(){if(st.over||st.ball)return;const s=SPOT[st.spot],v=idealV(s.d)*(.85+.3*st.p);st.ball={x:0,y:RELH,vx:v*Math.cos(ANG),vy:v*Math.sin(ANG),done:false};st.shots++;MG.snd("click");}
  function end(){st.over=true;const f=first("hoop"),rec=st.score>D.hoop.best;if(rec)D.hoop.best=st.score;save();
    st.result=st.score>=30?"코트가 조용해졌다. 다들 보고 있었다.":st.score>=15?"슛 감이 좋다. 동아리에서 연락 올지도.":st.score>=5?"몇 개는 들어갔다. 림이 좁은 탓이다.":"공은 죄가 없다.";
    if(f)MG.xp(Math.min(50,6+st.score),"버저비터");if(st.score>=20)MG.title("관악 슈터");if(st.buzzer)MG.title("버저비터");MG.tip(`${st.score}점, ${st.made}/${st.shots} 성공${rec?", 새 기록!":""}. ${st.result}`);MG.sub(`최고 ${D.hoop.best}점`);MG.snd(st.score>=10?"badge":"click");}
  const g={id:"hoop",title:"🏀 버저비터",w:W,h:H,buttons:[["슛!",()=>shoot(),true,true],["다시",()=>g.start()]],
   start(){st={clock:0,score:0,made:0,shots:0,streak:0,over:false,say:"",sayT:0,buzzer:false};next();MG.tip("힘 막대가 초록 칸에 올 때 슛(스페이스, 화면 누르기). 멀수록 칸이 좁고 점수가 크다. 마지막 5초는 두 배!");MG.sub(`최고 ${D.hoop.best}점`);},
   key(k,down){if(down&&(k===" "||k==="Enter"||k==="e"||k==="E")){shoot();return true;}return false;},tap(){shoot();},
   // 테스트용: 힘을 정해 놓고 쏜다
   shootAt(p){st.p=p;shoot();},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;
     if(!st.ball){if(st.clock>=DUR){end();return;}const sp=1.5+st.clock/DUR*1.1;st.p+=st.dir*sp*dt;if(st.p>=1){st.p=1;st.dir=-1;}if(st.p<=0){st.p=0;st.dir=1;}return;}
     const b=st.ball,s=SPOT[st.spot],py=b.y;b.vy-=9.8*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
     if(!b.done&&b.vy<0&&py>=RIMH&&b.y<RIMH){b.done=true;const off=Math.abs(b.x-s.d);if(off<.3){const late=st.clock>=DUR-5,pts=s.pt*(late?2:1);st.score+=pts;st.made++;st.streak++;if(late&&st.clock>=DUR-1.2)st.buzzer=true;
         st.say=(off<.09?"깔끔! ":"")+(st.streak>=3?`🔥 ${st.streak}연속 `:"")+`+${pts}`+(late?" (두 배)":"");st.sayT=1.1;MG.snd("good");}
       else{st.streak=0;st.say=b.x<s.d?pk(["짧다!","에어볼…"]):pk(["길다!","백보드를 넘어갔다"]);st.sayT=.9;}}
     if(b.y<0||b.x>s.d+3){if(st.clock>=DUR)end();else next();}},
   draw(c){const s=SPOT[st.spot],sc=Math.min(22,(W-70)/(s.d+1.2)),x0=36,X_=x=>x0+x*sc,Y_=y=>GY-y*sc;
     c.fillStyle="#f4e7cf";c.fillRect(0,0,W,H);c.fillStyle="#c98a4a";c.fillRect(0,GY,W,H-GY);text(c,`${Math.max(0,Math.ceil(DUR-st.clock))}초`,12,24,"700 15px sans-serif");text(c,`${st.score}점`,W-12,24,"700 15px sans-serif","#12222c","right");
     text(c,`${s.n} ${s.d}m, ${s.pt}점${st.clock>=DUR-5?" ×2":""}`,W/2,24,"700 14px sans-serif",st.clock>=DUR-5?"#d9480f":"#3d5a80","center");
     const hx=X_(s.d),hy=Y_(RIMH);c.fillStyle="#8a8371";c.fillRect(hx+.45*sc,hy-1.1*sc,4,GY-hy+1.1*sc);c.fillStyle="#fff";c.fillRect(hx+.38*sc,hy-1*sc,3,1.1*sc);c.strokeStyle="#d9480f";c.lineWidth=3;c.beginPath();c.moveTo(hx-.23*sc,hy);c.lineTo(hx+.3*sc,hy);c.stroke();
     c.strokeStyle="#fff";c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.moveTo(hx-.2*sc+i*.14*sc,hy);c.lineTo(hx-.1*sc+i*.08*sc,hy+.4*sc);c.stroke();}
     emoji(c,"🧍",X_(0)-6,Y_(.9),Math.max(18,1.7*sc));if(st.ball)emoji(c,"🏀",X_(st.ball.x),Y_(st.ball.y),Math.max(12,.5*sc));else emoji(c,"🏀",X_(0)+4,Y_(RELH),Math.max(12,.5*sc));
     const bx=40,bw=W-80,by=H-34;c.fillStyle="#3a4150";c.fillRect(bx,by,bw,14);const zc=(.5-.85+.85)/1;c.fillStyle="#3fbf6a";c.fillRect(bx+(.5-s.z)*bw,by,2*s.z*bw,14);c.fillStyle="#fff";c.fillRect(bx+st.p*bw-2,by-4,4,22);text(c,"힘",bx-8,by+12,"12px sans-serif","#12222c","right");
     if(st.sayT>0&&st.say)bubble(c,st.say,W,40);if(st.over)MG.banner(c,W,`${st.score}점!`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 2) 승부차기 ═════════ */
function pkGame(){const W=360,H=420,GX=40,GW=280,GT=70,GH=130,N=5;let st=null;
  const keeperPick=()=>{const L=st.hist.filter(x=>x<-.25).length,Rg=st.hist.filter(x=>x>.25).length,C=st.hist.length-L-Rg;if(st.hist.length&&rr()<.55){const m=Math.max(L,Rg,C);return m===L?-.66:m===Rg?.66:0;}return pk([-.66,0,.66]);};
  function lock(){if(st.over||st.phase==="fly"||st.phase==="wait")return;if(st.phase==="x"){st.ax=st.cur;st.phase="y";st.cur=0;st.dir=1;MG.snd("click");return;}
    st.ay=st.cur;st.kx=keeperPick();st.phase="fly";st.ft=0;st.hist.push(st.ax);MG.snd("click");}
  function judge(){const x=st.ax,y=st.ay;let r;if(y>1)r="over";else if(Math.abs(x)>.97)r="post";else if(Math.abs(x-st.kx)<.4&&y<.86)r="save";else r="goal";st.last=r;if(r==="goal")st.goals++;
    st.say={goal:pk(["골!","그물이 출렁였다","구석에 꽂혔다"]),save:pk(["막혔다!","골키퍼가 읽었다"]),post:"골대!",over:"공이 관악산 쪽으로 날아갔다"}[r];st.sayT=1.3;MG.snd(r==="goal"?"good":"bad");st.marks.push(r==="goal");}
  function end(){st.over=true;const f=first("pk"),rec=st.goals>D.pk.best;if(rec)D.pk.best=st.goals;if(st.goals===N)D.pk.perfect++;save();
    st.result=st.goals===N?"다섯 개 다 넣었다. 골키퍼가 장갑을 벗었다.":st.goals>=3?"이겼다. 뒤풀이는 진 쪽이 산다.":st.goals>=1?"졌지만 한 골은 예뻤다.":"골키퍼가 오늘 생일인가 보다.";
    if(f)MG.xp(6+st.goals*7,"승부차기");if(st.goals>=3)MG.title("승부차기 강심장");if(st.goals===N)MG.title("다섯 번 차서 다섯 골");MG.tip(`${st.goals}/${N}골${rec?", 새 기록!":""}. ${st.result}`);MG.sub(`최고 ${D.pk.best}골`);MG.snd(st.goals>=3?"badge":"click");}
  const g={id:"pk",title:"⚽ 승부차기",w:W,h:H,buttons:[["멈춰!",()=>lock(),true,true],["다시",()=>g.start()]],
   start(){st={round:0,goals:0,phase:"x",cur:-1,dir:1,ax:0,ay:0,kx:0,ft:0,hist:[],marks:[],over:false,say:"",sayT:0,clock:0};MG.tip("좌우 조준선을 멈추고, 이어서 높이 조준선을 멈춘다(스페이스, 화면 누르기). 골키퍼는 내가 자주 차는 쪽을 읽는다. 위쪽 구석은 못 막는다.");MG.sub(`최고 ${D.pk.best}골`);},
   key(k,down){if(down&&(k===" "||k==="Enter"||k==="e"||k==="E")){lock();return true;}return false;},tap(){lock();},
   // 테스트용: 조준을 정해 놓고 찬다. 골키퍼 자리도 정할 수 있다
   kick(x,y,kx){st.phase="y";st.ax=x;st.cur=y;lock();if(kx!=null)st.kx=kx;},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;const sp=1.5+st.round*.28;
     if(st.phase==="x"){st.cur+=st.dir*sp*dt;if(st.cur>=1.05){st.cur=1.05;st.dir=-1;}if(st.cur<=-1.05){st.cur=-1.05;st.dir=1;}}
     else if(st.phase==="y"){st.cur+=st.dir*sp*.8*dt;if(st.cur>=1.15){st.cur=1.15;st.dir=-1;}if(st.cur<=0){st.cur=0;st.dir=1;}}
     else if(st.phase==="fly"){st.ft+=dt/.5;if(st.ft>=1){st.ft=1;judge();st.phase="wait";st.wt=1.1;}}
     else if(st.phase==="wait"){st.wt-=dt;if(st.wt<=0){st.round++;if(st.round>=N)end();else{st.phase="x";st.cur=-1;st.dir=1;}}}},
   draw(c){c.fillStyle="#7fc26a";c.fillRect(0,0,W,H);c.fillStyle="#6ab35a";for(let i=0;i<6;i++)if(i%2)c.fillRect(0,i*70,W,70);
     text(c,`${Math.min(N,st.round+1)}/${N}번째`,12,24,"700 15px sans-serif","#fff");text(c,`${st.goals}골`,W-12,24,"700 15px sans-serif","#fff","right");
     st.marks.forEach((m,i)=>emoji(c,m?"⚽":"❌",W/2-48+i*24,22,14));
     c.fillStyle="rgba(255,255,255,.18)";c.fillRect(GX,GT,GW,GH);c.strokeStyle="#fff";c.lineWidth=5;c.strokeRect(GX,GT,GW,GH);c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=1;for(let i=1;i<8;i++){c.beginPath();c.moveTo(GX+i*GW/8,GT);c.lineTo(GX+i*GW/8,GT+GH);c.stroke();}for(let i=1;i<4;i++){c.beginPath();c.moveTo(GX,GT+i*GH/4);c.lineTo(GX+GW,GT+i*GH/4);c.stroke();}
     const px=x=>GX+GW/2+x*GW/2,py=y=>GT+GH-y*GH;const fly=st.phase==="fly"||st.phase==="wait";
     const kx=fly?st.kx*st.ft:Math.sin(st.clock*2)*.08;emoji(c,"🧤",px(kx),py(.4)+(fly&&Math.abs(st.kx)>.1?12:0),40);
     if(st.phase==="x"){c.strokeStyle="#ffd84a";c.lineWidth=3;c.beginPath();c.moveTo(px(st.cur),GT-12);c.lineTo(px(st.cur),GT+GH+12);c.stroke();}
     if(st.phase==="y"){c.strokeStyle="rgba(255,216,74,.6)";c.lineWidth=2;c.beginPath();c.moveTo(px(st.ax),GT-12);c.lineTo(px(st.ax),GT+GH+12);c.stroke();c.strokeStyle="#ffd84a";c.lineWidth=3;c.beginPath();c.moveTo(GX-12,py(st.cur));c.lineTo(GX+GW+12,py(st.cur));c.stroke();}
     const bx=fly?W/2+(px(st.ax)-W/2)*st.ft:W/2,by=fly?(H-70)+(py(st.ay)-(H-70))*st.ft:H-70;emoji(c,"⚽",bx,by,fly?30-12*st.ft:30);emoji(c,"🧍",W/2-34,H-56,34);
     if(st.sayT>0&&st.say)bubble(c,st.say,W,GT+GH+24);if(st.over)MG.banner(c,W,`${st.goals}/${N}골`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 3) 400m 달리기 ═════════ */
function runGame(){const W=360,H=400,DIST=400,VMAX=12;let st=null;
  const RIV=[{n:"체대생",e:"🏃",v:10.6,j:.6},{n:"조깅하는 주민",e:"🚶",v:8.2,j:.3},{n:"지각한 새내기",e:"🏃",v:9.4,j:1.6}];
  function press(side){if(st.over||st.clock<st.go)return;if(side===st.lastSide){st.v*=.55;st.trip=.5;st.say="발이 꼬였다!";st.sayT=.6;MG.snd("bad");}
    else{const tired=st.sta<=0;st.v=Math.min(VMAX,st.v+(tired?.35:1.15));st.sta=Math.max(0,st.sta-.022);if(tired){st.say="헉헉…";st.sayT=.4;}}st.lastSide=side;st.steps++;}
  function end(){st.over=true;const t=st.clock-st.go,rank=1+st.riv.filter(r=>r.fin&&r.fin<t).length,f=first("run");const rec=!D.run.best||t<D.run.best;if(rec)D.run.best=+t.toFixed(2);if(rank===1)D.run.wins++;save();st.time=t;st.rank=rank;
    st.result=rank===1?"1등! 체대생이 악수를 청했다.":rank===2?"2등. 체대생은 못 이겼지만 수업엔 안 늦겠다.":rank===3?"3등. 조깅하던 주민이 손을 흔들어 줬다.":"4등. 산책 나온 주민에게 졌다. 내일부터 운동한다.";
    if(f)MG.xp(rank===1?40:rank===2?28:18,"400m");if(rank===1)MG.title("대운동장의 바람");if(t<38)MG.title("지각을 모르는 다리");MG.tip(`${t.toFixed(2)}초, ${rank}등${rec?", 새 기록!":""}. ${st.result}`);MG.sub(`최고 ${D.run.best}초`);MG.snd(rank<=2?"badge":"click");}
  const g={id:"run400",title:"🏃 400m 달리기",w:W,h:H,buttons:[["◀ 왼발",()=>press(0),false,true],["오른발 ▶",()=>press(1),false,true],["다시",()=>g.start()]],
   start(){st={clock:0,go:1.6,x:0,v:0,sta:1,lastSide:-1,steps:0,trip:0,over:false,say:"",sayT:0,riv:RIV.map(r=>({...r,x:0,fin:0}))};MG.tip("출발 신호 뒤에 왼발, 오른발을 번갈아 누른다(←→, A D, 화면 좌우). 같은 쪽을 두 번 누르면 발이 꼬이고, 너무 몰아치면 숨이 찬다.");MG.sub(D.run.best?`최고 ${D.run.best}초`:"첫 기록에 도전");},
   key(k,down){if(!down)return false;if(k==="ArrowLeft"||k==="a"||k==="A"){press(0);return true;}if(k==="ArrowRight"||k==="d"||k==="D"){press(1);return true;}return false;},
   tap(x){press(x<W/2?0:1);},press,
   step(dt){st.clock+=dt;st.sayT-=dt;st.trip=Math.max(0,st.trip-dt);if(st.over||st.clock<st.go)return;const t=st.clock-st.go;
     st.v=Math.max(0,st.v-2.4*dt);st.x+=st.v*dt;st.sta=Math.min(1,st.sta+.085*dt);
     for(const r of st.riv){if(r.fin)continue;const acc=Math.min(1,t/2.5);r.x+=(r.v*acc+Math.sin(t*1.3+r.v)*r.j)*dt;if(r.x>=DIST){r.x=DIST;r.fin=t;}}
     if(st.x>=DIST){st.x=DIST;end();}},
   draw(c){c.fillStyle="#3f7a4a";c.fillRect(0,0,W,H);const LY=120,LH=52;const camX=clamp(st.x-8,0,DIST-24),sc=(W-20)/32,X_=x=>10+(x-camX)*sc;
     text(c,st.clock<st.go?(st.clock<.6?"제자리에":st.clock<1.2?"차렷":"…"):`${(st.clock-st.go).toFixed(1)}초`,12,24,"700 15px sans-serif","#fff");text(c,`${Math.round(st.x)} / ${DIST}m`,W-12,24,"700 15px sans-serif","#fff","right");
     // 한 바퀴 그림
     c.strokeStyle="#c9684a";c.lineWidth=8;c.beginPath();if(c.roundRect)c.roundRect(W/2-90,40,180,56,28);else c.rect(W/2-90,40,180,56);c.stroke();
     const lap=(x,col)=>{const p=x/DIST,L=2*124+Math.PI*56,d=p*L;let px,py;if(d<124){px=W/2-62+d;py=96;}else if(d<124+Math.PI*28){const a=(d-124)/28;px=W/2+62+Math.sin(a)*28;py=68+Math.cos(a)*28;}else if(d<248+Math.PI*28){px=W/2+62-(d-124-Math.PI*28);py=40;}else{const a=(d-248-Math.PI*28)/28;px=W/2-62-Math.sin(a)*28;py=68-Math.cos(a)*28;}c.fillStyle=col;c.beginPath();c.arc(px,py,5,0,7);c.fill();};
     st.riv.forEach(r=>lap(r.x,"#fff"));lap(st.x,"#ffd84a");
     for(let i=0;i<4;i++){c.fillStyle=i%2?"#c9684a":"#bf5f42";c.fillRect(0,LY+i*LH,W,LH);c.fillStyle="rgba(255,255,255,.7)";c.fillRect(0,LY+i*LH,W,2);}
     for(let m=Math.ceil(camX/10)*10;m<camX+34;m+=10){c.fillStyle="rgba(255,255,255,.4)";c.fillRect(X_(m),LY,2,LH*4);text(c,m+"m",X_(m)+4,LY+LH*4+14,"11px sans-serif","#dfe9df");}
     if(DIST-camX<34){c.fillStyle="#fff";c.fillRect(X_(DIST),LY,5,LH*4);}
     st.riv.forEach((r,i)=>{const y=LY+i*LH+LH/2;emoji(c,r.e,X_(r.x),y,28);text(c,r.n,X_(r.x),y-20,"10px sans-serif","#fff","center");});
     const y=LY+3*LH+LH/2;c.save();if(st.trip>0){c.translate(X_(st.x),y);c.rotate(.5);emoji(c,"🏃",0,0,30);}else emoji(c,"🏃",X_(st.x),y+Math.sin(st.steps*1.6)*2,30);c.restore();text(c,"나",X_(st.x),y-20,"700 11px sans-serif","#ffd84a","center");
     const bx=60,bw=W-120,by=H-36;c.fillStyle="#22313a";c.fillRect(bx,by,bw,12);c.fillStyle=st.sta>.3?"#49b36b":"#dd5a4a";c.fillRect(bx,by,bw*st.sta,12);text(c,"숨",bx-8,by+11,"12px sans-serif","#fff","right");text(c,`${st.v.toFixed(1)}m/s`,bx+bw+8,by+11,"12px sans-serif","#fff");
     if(st.clock>=st.go&&st.clock<st.go+.7)bubble(c,"출발!",W,LY-34);else if(st.sayT>0&&st.say)bubble(c,st.say,W,LY-34);if(st.over)MG.banner(c,W,`${st.time.toFixed(2)}초, ${st.rank}등`,st.result);},
   get state(){return st;}};
  return g;}

/* ═════════ 4) 청구기호 책 정리 ═════════ */
const SUBJ=[["000","총류"],["100","철학"],["200","종교"],["300","사회과학"],["400","자연과학"],["500","기술과학"],["600","예술"],["700","언어"],["800","문학"],["900","역사"]];
const BCOL=["#c0563f","#3d7edb","#49a56b","#d9a23a","#8a6fd0","#2aa7a0","#b5803a","#6b7b82","#c95f9a","#5a8f3c"];
function bookGame(){const W=360,H=400,DUR=60,ROUNDS=[6,7,8];let st=null;
  const mk=n=>{const set=new Set();while(set.size<n){const r=st.round;const cls=r===0?Math.floor(rr()*10)*100+Math.floor(rr()*10)*10:Math.floor(rr()*3+3)*100+Math.floor(rr()*100);const dec=r>=1?Math.floor(rr()*10):0;set.add(cls*10+dec);}
    const a=[...set].map(v=>({v,s:(v/10).toFixed(st.round>=1?1:0).padStart(st.round>=1?5:3,"0"),c:BCOL[Math.floor(v/1000)%10],h:120+rr()*50}));let g=0;do{a.sort(()=>rr()-.5);}while(g++<20&&a.every((b,i)=>i===0||a[i-1].v<=b.v));return a;};
  const sorted=()=>st.books.every((b,i)=>i===0||st.books[i-1].v<=b.v);
  function end(win){st.over=true;const left=Math.max(0,Math.ceil(DUR-st.clock));st.score=st.round*20+(win?left:0);const f=first("book"),rec=st.score>D.book.best;if(rec)D.book.best=st.score;save();
    st.result=win?"세 칸을 다 맞췄다. 사서 선생님이 고개를 끄덕였다.":st.round>=1?"시간이 다 됐다. 남은 책은 북카트에 올려 두자.":"000번대가 왜 900번대 옆에 있죠?";
    if(f)MG.xp(8+st.round*12+(win?10:0),"책 정리");if(win)MG.title("청구기호를 읽는 사람");if(win&&left>=25)MG.title("서가의 달인");MG.tip(`${st.score}점${rec?", 새 기록!":""}. ${st.result}`);MG.sub(`최고 ${D.book.best}점`);MG.snd(win?"badge":"click");}
  const g={id:"books",title:"📚 청구기호 책 정리",w:W,h:H,buttons:[["다시",()=>g.start()]],
   start(){st={clock:0,round:0,sel:-1,swaps:0,over:false,say:"",sayT:0,books:[]};st.books=mk(ROUNDS[0]);MG.tip("책 두 권을 차례로 누르면 자리가 바뀐다. 왼쪽부터 청구기호가 작은 순서로 꽂자. 세 칸, 60초. 뒤로 갈수록 소수점까지 본다.");MG.sub(`최고 ${D.book.best}점`);},
   tap(x,y){if(st.over)return;const n=st.books.length,bw=(W-24)/n,i=Math.floor((x-12)/bw);if(i<0||i>=n||y<70||y>300)return;if(st.sel<0){st.sel=i;MG.snd("click");return;}
     if(st.sel!==i){const t=st.books[st.sel];st.books[st.sel]=st.books[i];st.books[i]=t;st.swaps++;MG.snd("click");}st.sel=-1;
     if(sorted()){st.round++;if(st.round>=ROUNDS.length)return end(true);st.books=mk(ROUNDS[st.round]);st.say=pk(["한 칸 끝! 다음 서가로.","좋아요. 이번엔 소수점까지 봅니다."]);st.sayT=1.4;MG.snd("good");}},
   // 테스트용: 두 자리를 바꾼다
   swap(i,j){const n=st.books.length,bw=(W-24)/n;g.tap(12+i*bw+bw/2,200);g.tap(12+j*bw+bw/2,200);},
   step(dt){if(st.over)return;st.clock+=dt;st.sayT-=dt;if(st.clock>=DUR)end(false);},
   draw(c){c.fillStyle="#efe6d2";c.fillRect(0,0,W,H);text(c,`${Math.max(0,Math.ceil(DUR-st.clock))}초`,12,24,"700 15px sans-serif");text(c,`서가 ${Math.min(3,st.round+1)}/3`,W-12,24,"700 15px sans-serif","#12222c","right");
     text(c,"왼쪽이 작은 번호, 오른쪽이 큰 번호",W/2,48,"12px sans-serif","#5a6b73","center");c.fillStyle="#8a5a2b";c.fillRect(6,300,W-12,12);c.fillRect(6,62,W-12,6);
     const n=st.books.length,bw=(W-24)/n;st.books.forEach((b,i)=>{const x=12+i*bw+2,h=b.h+60,y=300-h,up=st.sel===i?10:0;c.fillStyle=b.c;c.fillRect(x,y-up,bw-4,h);c.fillStyle="rgba(255,255,255,.25)";c.fillRect(x,y-up,4,h);
       c.fillStyle="#fbf9f1";c.fillRect(x+3,300-58-up,bw-10,44);c.save();c.translate(x+bw/2-2,300-36-up);c.rotate(-Math.PI/2);text(c,b.s,0,4,"700 12px ui-monospace,monospace","#12222c","center");c.restore();
       if(st.sel===i){c.strokeStyle="#ffd84a";c.lineWidth=3;c.strokeRect(x-1,y-up-1,bw-2,h+2);}
       const okL=i===0||st.books[i-1].v<=b.v,okR=i===n-1||b.v<=st.books[i+1].v;if(okL&&okR&&sorted()){c.fillStyle="#49b36b";c.fillRect(x,304,bw-4,4);}});
     const cls=Math.floor(st.books[0].v/1000);text(c,st.round===0?"000 총류부터 900 역사까지":`${SUBJ[Math.floor(st.books[0].v/1000)%10][1]} 언저리. 소수점 아래까지 본다`,W/2,336,"12px sans-serif","#5a6b73","center");
     text(c,`바꾼 횟수 ${st.swaps}`,W/2,358,"12px sans-serif","#5a6b73","center");if(st.sayT>0&&st.say)bubble(c,st.say,W,74);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},
   get state(){return st;}};
  return g;}

/* ── 운동장 게시판: 체육시설 가까이에서 E ── */
let SITES=[];
function loadSites(){try{const S=window.Sports;if(!S||!S.list)return;SITES=S.list().map(s=>({...s,r:/대운동장|운동장|축구|풋살/.test(s.name||"")||s.kind==="soccer"?48:26}));}catch(_){}}
function nearSite(){if(!G||!R||!R.started)return null;const P=G.P;if(P.inside||P.riding)return null;if(!SITES.length)loadSites();let best=null,bd=1e9;for(const s of SITES){const d=Math.hypot(P.x-s.x,P.z-s.z);if(d<s.r&&d<bd){bd=d;best=s;}}return best;}
function board(site){const k=site&&site.kind,nm=(site&&site.name)||"운동장";const big=/대운동장/.test(nm);
  const L=[["🏀 버저비터 (30초)",hoopGame,D.hoop.best?`최고 ${D.hoop.best}점`:"",k==="basketball"],["⚽ 승부차기 (5번)",pkGame,D.pk.best?`최고 ${D.pk.best}골`:"",k==="soccer"],["🏃 400m 달리기",runGame,D.run.best?`최고 ${D.run.best}초`:"",big||k==="gym"]];
  L.sort((a,b)=>(b[3]?1:0)-(a[3]?1:0));
  G.cardOpen("운동장 게시판",nm,`<p>코트 옆 게시판에 종이가 붙어 있다. "같이 할 사람 구함. 실력 안 봄."</p>${L.map(x=>`<div class="row"><span>${x[0]}</span><span>${x[2]||"기록 없음"}</span></div>`).join("")}<p class="note">어느 운동장에서든 세 종목을 다 할 수 있다. 이 자리에 어울리는 종목이 맨 위에 온다.</p>`);
  L.forEach((x,i)=>G.act(x[0],()=>{G.closeCard();MG.open(x[1]());},i===0));G.act("다음에",G.closeCard);}
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.open||!window.RPG||!window.RPG._||!G.P){setTimeout(boot,260);return;}
  R=window.__rpg;loadSites();try{addEventListener("sports:ready",loadSites);}catch(_){}
  const bi=X.interact,bh=X.hint,bb=X.bcard;
  X.interact=(...a)=>{const r=bi?bi(...a):undefined;if(r===true)return r;try{const s=nearSite();if(s&&document.getElementById("card").hidden&&!(window.Sports&&Sports.mg&&Sports.mg.on)){board(s);return true;}}catch(_){}return r;};
  X.hint=(h,...a)=>{const r=bh?bh(h,...a):undefined;try{if(r===undefined&&!h&&nearSite())return "<kbd>E</kbd> 운동장 게시판 (미니게임)";}catch(_){}return r;};
  X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started&&b&&(b===G.LIB||b.k==="library"))G.act("📚 청구기호 책 정리 (60초)",()=>{G.exitBuilding&&G.exitBuilding();MG.open(bookGame());});}catch(_){}return r;};
  MG.register({id:"hoop",icon:"🏀",name:"버저비터",where:"농구장 등 운동장 게시판 (E)",best:()=>D.hoop.best?`최고 ${D.hoop.best}점`:""});
  MG.register({id:"pk",icon:"⚽",name:"승부차기",where:"축구장, 대운동장 게시판 (E)",best:()=>D.pk.best?`최고 ${D.pk.best}골`:""});
  MG.register({id:"run400",icon:"🏃",name:"400m 달리기",where:"대운동장 게시판 (E)",best:()=>D.run.best?`최고 ${D.run.best}초`:""});
  MG.register({id:"books",icon:"📚",name:"청구기호 책 정리",where:"중앙도서관 등 도서관 건물 안",best:()=>D.book.best?`최고 ${D.book.best}점`:""});
  try{X._more.TITLES.push(["mg3_hoop","관악 슈터",()=>D.hoop.best>=20,"버저비터 20점"],["mg3_pk","다섯 번 차서 다섯 골",()=>D.pk.perfect>=1,"승부차기 5골"],["mg3_run","대운동장의 바람",()=>D.run.wins>=1,"400m 1등"],["mg3_book","청구기호를 읽는 사람",()=>D.book.best>=60,"책 정리 세 칸 완성"]);}catch(_){}
  ready=true;window.MiniGames3={D,hoopGame,pkGame,runGame,bookGame,board,nearSite,idealV,SPOT,get sites(){return SITES;},get ready(){return ready;}};}
boot();
})();
