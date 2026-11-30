/* 에그 드랍 (eggdrop.js, window.EggDrop). minigames.js 다음에 로드한다(작은 화면 틀과 좋아요 버튼은 MiniGames 것을 쓴다).
   공대 건물(38동, 301동, 302동) 카드의 "🥚 에그 드랍"으로 연다. 날달걀을 빨대, 뽁뽁이, 낙하산 같은 재료로 감싸서 건물에서 떨어뜨리고 안 깨뜨리면 된다.
   1) 설계: 재료를 눌러 붙인다(무게 한도 60g). 가벼울수록 점수가 높다. 테이프가 없으면 떨어지는 중에 부품이 떨어져 나갈 수 있다.
   2) 투하: 3층(8m), 옥상(20m), 꼭대기(45m) 가운데 고른다. 높을수록 배점이 크다. 바람에 밀리니 ◀▶로 과녁 쪽으로 몬다.
   3) 판정: 땅에 닿는 속도가 완충 한계보다 느리면 생존, 조금 넘으면 금, 많이 넘으면 계란후라이. 심사평이 붙는다.
   공대에서 해마다 학생 작품을 겨루는 창의설계축전이 열리는 것은 사실이고, 에그 드랍 종목은 이 게임이 지어낸 번외 경기다. 조교는 이름 없는 지어낸 인물이다.
   진행은 localStorage "gwanak-eggdrop-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY="gwanak-eggdrop-v1";
let G=null,MG=null,R=null,X=null,ready=false;
const D=Object.assign({best:0,plays:0,day:-9,saves:0,top:0,light:0,fried:0},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
const emoji=(c,e,x,y,sz)=>{c.font=`${sz||26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;c.textAlign="center";c.textBaseline="middle";c.fillText(e,x,y);c.textBaseline="alphabetic";};

/* 재료: w 무게(g), c 완충, d 감속(공기 저항), s 바람에 밀리는 정도, max 최대 개수 */
const MAT=[
 {id:"straw",e:"🥤",n:"빨대 다발",w:8,c:2.2,d:.3,s:.2,max:3,t:"가볍고 무난하다"},
 {id:"bubble",e:"🫧",n:"뽁뽁이",w:10,c:3.2,d:.2,s:.1,max:3,t:"완충은 최고, 좀 무겁다"},
 {id:"paper",e:"📰",n:"신문지",w:5,c:1.3,d:.2,s:.1,max:3,t:"싸고 가볍다"},
 {id:"chute",e:"🪂",n:"비닐 낙하산",w:6,c:0,d:2.6,s:1,max:2,t:"느려지지만 바람을 탄다"},
 {id:"balloon",e:"🎈",n:"풍선",w:4,c:1.6,d:.9,s:.6,max:3,t:"가볍다. 가끔 터진다"},
 {id:"tape",e:"🩹",n:"테이프",w:3,c:0,d:0,s:0,max:2,t:"부품이 안 떨어지게 붙든다"},
 {id:"jumper",e:"🧥",n:"과잠",w:40,c:8,d:.4,s:.3,max:1,t:"재료 목록에 없다(감점)"}];
const FLOOR=[{n:"3층",h:8,mul:1,ts:.5},{n:"옥상",h:20,mul:1.6,ts:.62},{n:"꼭대기",h:45,mul:2.4,ts:.8}];
const LIMIT=60;
const weight=d=>MAT.reduce((a,m)=>a+m.w*(d[m.id]||0),0);
const stats=d=>{let c=0,dg=0,s=0;for(const m of MAT){const k=d[m.id]||0;c+=m.c*k;dg+=m.d*k;s+=m.s*k;}return {c,d:dg,s,w:weight(d),tape:d.tape||0};};
const safeSpeed=c=>2.5+1.6*c;            // 이 속도(m/s) 아래로 닿으면 멀쩡하다
const dragK=d=>.02+.09*d;              // 가속도 = 9.8 - k*v^2

function judge(st){const d=st.design,n=MAT.reduce((a,m)=>a+(m.id!=="tape"?(d[m.id]||0):0),0),r=st.res;
  if(d.jumper)return "과잠은 재료 목록에 없습니다. 그리고 그거 제 과잠 같은데요.";
  if(!n&&!d.tape)return "맨몸 투하. 용기는 만점, 달걀은 영점.";
  if(!n&&d.tape)return "테이프로 감은 달걀은 그냥 끈적한 달걀입니다.";
  if(st.popped&&r!=="ok")return "풍선이 먼저 놀라서 터졌습니다.";
  if(st.lost&&r!=="ok")return "접착은 공학의 기본입니다. 테이프를 아끼지 마세요.";
  if(r==="ok"&&st.miss>90)return "낙하산은 완벽했습니다. 착지는 옆 건물에 했지만.";
  if(r==="ok"&&st.fl===2&&st.w<=30)return "이 무게로 꼭대기에서 살렸다고요? 다음 학기 조교 하실래요?";
  if(r==="ok"&&st.w<=20)return "깃털 같은 설계. 재료비도 깃털 같겠네요.";
  if(r==="ok"&&st.w>=55)return "살긴 살았는데, 이건 달걀이 아니라 이삿짐입니다.";
  if(r==="ok")return pk(["멀쩡합니다. 삶아서 드셔도 됩니다.","합격. 달걀도 놀란 눈치네요.","공학이 이겼습니다."]);
  if(r==="crack")return "금은 갔지만 흐르진 않았습니다. 부분 점수 드립니다.";
  return pk(["오늘 학생회관 아침 메뉴가 하나 늘었습니다.","계란후라이는 공학이 아니라 요리입니다.","바닥 청소는 설계자가 합니다."]);}

function eggGame(){const W=360,H=460,GY=H-52,TOP=96,BX=58;let st=null;
  const rowY=i=>100+i*38;
  function end(res){st.over=true;st.res=res;const f=FLOOR[st.fl],first=D.day!==G.dayIdx();D.day=G.dayIdx();D.plays++;
    const acc=clamp(25-st.miss/4,0,25),lite=clamp((LIMIT-st.w)/LIMIT*25,0,25);
    let sc=(res==="ok"?50:res==="crack"?25:0)+(res==="fry"?0:acc+lite);if(st.design.jumper)sc-=30;sc=Math.max(0,Math.round(sc*f.mul));st.score=sc;
    const rec=sc>D.best;if(rec)D.best=sc;if(res==="ok"){D.saves++;if(st.fl===2)D.top++;if(st.w<=25)D.light++;}if(res==="fry")D.fried++;save();
    st.judge=judge(st);
    if(first)MG.xp(Math.min(60,8+Math.round(sc/3)),"에그 드랍");
    if(res==="ok")MG.title("에그 드랍 생존자");if(res==="ok"&&st.fl===2)MG.title("꼭대기에서 살린 달걀");if(res==="ok"&&st.w<=25)MG.title("깃털처럼 가볍게");if(D.fried>=5)MG.title("계란후라이 장인");
    MG.tip(`조교: "${st.judge}"`);MG.sub(`최고 ${D.best}점${rec?" 새 기록!":""}`);MG.snd(res==="ok"?"badge":res==="crack"?"good":"bad");}
  function drop(){if(st.phase!=="build")return;const s=stats(st.design);if(s.w>LIMIT){st.warn=1.4;MG.snd("bad");return;}
    Object.assign(st,{phase:"fall",y:FLOOR[st.fl].h,v:0,x:BX+40,vx:14,t:0,wind:(rr()-.5)*2,windT:0,parts:Object.assign({},st.design),w:s.w,tx:150+rr()*150,popped:false,lost:"",birdX:-40,birdY:FLOOR[st.fl].h*(.35+rr()*.3),bird:st.fl>0&&rr()<.7,msg:"",msgT:0});
    MG.tip("바람에 밀린다. ◀▶(또는 ←→, 화면 좌우 누르기)로 🎯 쪽으로 몰자.");MG.snd("click");}
  const say=(t,s)=>{st.msg=t;st.msgT=s||1.4;};
  const g={id:"eggdrop",title:"🥚 에그 드랍",w:W,h:H,
   buttons:[["◀",v=>{st.kl=v;},false,false,true],["▶",v=>{st.kr=v;},false,false,true],["투하!",()=>drop(),true],["다시",()=>g.start()]],
   start(){const keep=st&&st.design?{design:st.design,fl:st.fl}:{design:{},fl:0};st=Object.assign({phase:"build",kl:false,kr:false,over:false,warn:0,clock:0},keep);
     MG.tip("재료를 눌러 달걀을 감싼다(− 를 누르면 뺀다). 무게 60g까지, 가벼울수록 점수가 높다. 층을 고르고 투하!");MG.sub(D.best?`최고 ${D.best}점`:"첫 도전");},
   key(k,down){if(k==="ArrowLeft"||k==="a"||k==="A"){st.kl=down;return true;}if(k==="ArrowRight"||k==="d"||k==="D"){st.kr=down;return true;}if(down&&(k===" "||k==="Enter")&&st.phase==="build"){drop();return true;}return false;},
   tap(x,y){if(st.phase==="fall"){if(x<W/2){st.kl=true;st.kr=false;}else{st.kr=true;st.kl=false;}return;}if(st.phase!=="build")return;
     for(let i=0;i<MAT.length;i++){const y0=rowY(i);if(y>=y0&&y<y0+36){const m=MAT[i],k=st.design[m.id]||0;
         if(x>W-52){if(k>0){st.design[m.id]=k-1;MG.snd("click");}}else if(k<m.max){st.design[m.id]=k+1;if(weight(st.design)>LIMIT){st.design[m.id]=k;st.warn=1.4;MG.snd("bad");}else MG.snd("click");}return;}}
     if(y>=rowY(MAT.length)+4&&y<rowY(MAT.length)+42){st.fl=clamp(Math.floor(x/(W/3)),0,2);MG.snd("click");}},
   release(){if(st.phase==="fall"){st.kl=st.kr=false;}},
   // 테스트와 꼬리표용: 설계를 한 번에 넣는다
   setDesign(d,fl){st.design=Object.assign({},d);st.fl=fl||0;},drop,
   step(dt){st.clock+=dt;st.warn=Math.max(0,st.warn-dt);if(st.phase!=="fall")return;const f=FLOOR[st.fl];dt*=f.ts;st.t+=dt;st.msgT-=dt;
     const s=stats(st.parts);st.v+=(9.8-dragK(s.d)*st.v*st.v)*dt;st.y-=st.v*dt;
     st.windT-=dt;if(st.windT<=0){st.windT=.7+rr()*.9;st.wind=clamp(st.wind+(rr()-.5)*1.6,-1.6,1.6);}
     const steer=((st.kr?1:0)-(st.kl?1:0))*70;st.vx+=(st.wind*(18+46*s.s)+steer-st.vx*.9)*dt;st.x=clamp(st.x+st.vx*dt,BX+14,W-12);
     // 부품 이탈: 테이프가 없으면 떨어지는 동안 한 번쯤 뭔가 떨어져 나간다
     if(!st.lost&&st.t>.5){const p=(s.tape>=2?0:s.tape===1?.08:.45)*dt;if(rr()<p){const c=MAT.filter(m=>m.id!=="tape"&&m.id!=="jumper"&&st.parts[m.id]>0);if(c.length){const m=pk(c);st.parts[m.id]--;st.lost=m.n;st.drop={e:m.e,x:st.x,y:st.y,vx:(rr()-.5)*40};say(`${m.n} 하나가 떨어져 나갔다!`);MG.snd("bad");}}}
     if(st.drop){st.drop.x+=st.drop.vx*dt;st.drop.y-=6*dt;}
     // 지나가는 비둘기: 다치지 않고 서로 놀라기만 한다
     if(st.bird){st.birdX+=90*dt;if(!st.birdHit&&Math.abs(st.y-st.birdY)<1.2&&Math.abs(st.x-st.birdX)<18){st.birdHit=true;st.vx+=(st.x<W/2?1:-1)*60;say("구구! 비둘기가 깜짝 놀라 비켜 갔다.");MG.snd("click");}}
     if(st.y<=0){st.y=0;let c=s.c;if(st.parts.balloon>0&&rr()<.25*st.parts.balloon){st.popped=true;c-=1.6;}
       const vs=safeSpeed(Math.max(0,c));st.impact=st.v;st.vs=vs;st.miss=Math.abs(st.x-st.tx);st.phase="land";end(st.v<=vs?"ok":st.v<=vs*1.25?"crack":"fry");}},
   draw(c){const f=FLOOR[st.fl];c.fillStyle="#eaf4fb";c.fillRect(0,0,W,H);
     if(st.phase==="build"){const s=stats(st.design);c.fillStyle="#12222c";c.font="700 15px sans-serif";c.textAlign="left";c.fillText("설계실: 달걀을 감싸자",12,24);
       c.font="700 13px sans-serif";c.textAlign="right";c.fillStyle=st.warn>0?"#d9480f":"#12222c";c.fillText(`무게 ${s.w} / ${LIMIT}g`,W-12,24);
       const bar=(lbl,v,max,x)=>{c.fillStyle="#5a6b73";c.font="11px sans-serif";c.textAlign="left";c.fillText(lbl,x,46);c.fillStyle="#d5dde0";c.fillRect(x,52,100,8);c.fillStyle="#49b36b";c.fillRect(x,52,clamp(v/max,0,1)*100,8);};
       bar("완충",s.c,12,12);bar("감속",s.d,5.5,126);bar("튼튼함",s.tape,2,240);
       c.fillStyle="#5a6b73";c.font="11px sans-serif";c.textAlign="left";c.fillText(`버티는 속도 ${safeSpeed(s.c).toFixed(1)}m/s, 이 높이에서 닿는 속도는 떨어뜨려 봐야 안다`,12,82);
       MAT.forEach((m,i)=>{const y=rowY(i),k=st.design[m.id]||0;c.fillStyle=k?"#fff7d6":"#ffffff";c.fillRect(8,y,W-16,34);c.strokeStyle="#c9d3d8";c.strokeRect(8.5,y+.5,W-17,33);emoji(c,m.e,30,y+18,22);
         c.fillStyle="#12222c";c.font="700 13px sans-serif";c.textAlign="left";c.fillText(`${m.n} ${m.w}g`,50,y+15);c.font="11px sans-serif";c.fillStyle="#5a6b73";c.fillText(m.t,50,y+29);
         c.textAlign="center";c.font="700 15px sans-serif";c.fillStyle="#12222c";c.fillText(`×${k}`,W-78,y+22);c.fillStyle=k?"#22313a":"#c9d3d8";c.fillRect(W-48,y+5,34,24);c.fillStyle="#fff";c.fillText("−",W-31,y+22);});
       const fy=rowY(MAT.length)+4;FLOOR.forEach((q,i)=>{const x=8+i*(W-16)/3,w=(W-16)/3-4;c.fillStyle=i===st.fl?"#22313a":"#ffffff";c.fillRect(x,fy,w,36);c.strokeStyle="#c9d3d8";c.strokeRect(x+.5,fy+.5,w-1,35);
         c.fillStyle=i===st.fl?"#fff":"#12222c";c.font="700 13px sans-serif";c.textAlign="center";c.fillText(`${q.n} ${q.h}m`,x+w/2,fy+16);c.font="11px sans-serif";c.fillText(`배점 ×${q.mul}`,x+w/2,fy+30);});
       if(st.warn>0){c.fillStyle="#d9480f";c.font="700 13px sans-serif";c.textAlign="center";c.fillText("무게 한도를 넘는다!",W/2,H-8);}
       return;}
     // 투하 화면: 왼쪽에 건물, 아래에 과녁
     const sc=(GY-TOP)/f.h,py=GY-st.y*sc;c.fillStyle="#cfe6f4";c.fillRect(0,0,W,GY);c.fillStyle="#9aa6ad";c.fillRect(0,TOP-14,BX,GY-TOP+14);c.fillStyle="#7d8a92";c.fillRect(0,TOP-20,BX+8,8);
     c.fillStyle="#d7e6ee";for(let y=TOP+6;y<GY-14;y+=22)for(let x=8;x<BX-10;x+=18)c.fillRect(x,y,10,12);
     c.fillStyle="#8cc270";c.fillRect(0,GY,W,H-GY);emoji(c,"🎯",st.tx,GY+4,30);
     c.fillStyle="#12222c";c.font="700 14px sans-serif";c.textAlign="left";c.fillText(`${f.n} ${f.h}m`,10,24);c.textAlign="right";c.fillText(`높이 ${Math.max(0,st.y).toFixed(1)}m, 속도 ${st.v.toFixed(1)}m/s`,W-10,24);
     const wd=st.wind;c.font="12px sans-serif";c.textAlign="center";c.fillStyle="#3d5a80";c.fillText(`바람 ${Math.abs(wd)<.25?"잔잔":wd>0?"→".repeat(1+Math.round(Math.abs(wd))):"←".repeat(1+Math.round(Math.abs(wd)))}`,W/2,44);
     if(st.bird&&st.birdX<W+30)emoji(c,"🐦",st.birdX,GY-st.birdY*sc,22);
     if(st.drop)emoji(c,st.drop.e,st.drop.x,GY-st.drop.y*sc,16);
     const p=st.parts||{};if(st.phase==="fall"||st.res!=="fry"){if(p.chute>0)emoji(c,"🪂",st.x,py-34,26+p.chute*4);for(let i=0;i<(p.balloon||0);i++)emoji(c,"🎈",st.x-12+i*12,py-22,16);
       if(p.jumper)emoji(c,"🧥",st.x,py-4,30);if(p.bubble>0)emoji(c,"🫧",st.x+10,py-2,18);if(p.straw>0)emoji(c,"🥤",st.x-11,py-2,16);if(p.paper>0)emoji(c,"📰",st.x,py+8,14);}
     emoji(c,st.res==="fry"?"🍳":"🥚",st.x,py-8,st.res==="fry"?30:22);if(st.res==="crack"){c.strokeStyle="#5a3d1c";c.lineWidth=1.5;c.beginPath();c.moveTo(st.x-3,py-16);c.lineTo(st.x+1,py-10);c.lineTo(st.x-2,py-6);c.stroke();}
     if(st.msgT>0&&st.msg){c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(st.msg).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,58,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(st.msg,W/2,76);}
     if(st.over)MG.banner(c,W,st.res==="ok"?`살았다! ${st.score}점`:st.res==="crack"?`금이 갔다. ${st.score}점`:"계란후라이…",`닿은 속도 ${st.impact.toFixed(1)}m/s, 버티는 속도 ${st.vs.toFixed(1)}m/s, 과녁에서 ${Math.round(st.miss/sc*10)/10}m`);},
   get state(){return st;}};
  return g;}

function intro(){G.cardOpen("🥚 에그 드랍","창의설계 번외 경기",`<p>"날달걀 하나 드립니다. 빨대, 뽁뽁이, 낙하산, 뭐든 붙여서 건물에서 떨어뜨리세요. 안 깨지면 합격입니다. 무게는 60g까지고, 가벼울수록 점수가 높아요."</p><p>조교가 달걀판을 들고 서 있다. 바닥에는 과녁이 그려져 있고, 옆에는 걸레가 준비되어 있다.</p><p class="note">공대에서는 해마다 학생들이 직접 만든 작품을 겨루는 창의설계축전이 열린다. 에그 드랍은 이 게임이 지어낸 번외 경기다.${D.best?` 내 최고 ${D.best}점, 살린 달걀 ${D.saves}개.`:""}</p>`);
  G.act("달걀을 받는다",()=>{G.closeCard();MG.open(eggGame());},true);G.act("다음에요",G.closeCard);}
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.open||!window.RPG||!window.RPG._){setTimeout(boot,240);return;}
  R=window.__rpg;const ENG=new Set(["38","301","302"]);
  (function reg(){const MG=window.MiniGames;if(!MG||!MG.spot){setTimeout(reg,300);return;}MG.spot({id:"eggdrop",label:"🥚 에그 드랍 (창의설계 번외 경기)",test:b=>ENG.has(String(b.dong)),run:()=>{if(G.P&&G.P.inside&&G.exitBuilding)G.exitBuilding();else G.closeCard();intro();}});})();
  MG.register({id:"eggdrop",icon:"🥚",name:"에그 드랍",where:"공대 38동, 301동, 302동 건물 안",best:()=>D.best?`최고 ${D.best}점`:""});
  try{X._more.TITLES.push(["egg_ok","에그 드랍 생존자",()=>D.saves>=1,"에그 드랍에서 달걀 살리기"],["egg_top","꼭대기에서 살린 달걀",()=>D.top>=1,"꼭대기 45m에서 살리기"],["egg_light","깃털처럼 가볍게",()=>D.light>=1,"25g 아래로 살리기"]);}catch(_){}
  ready=true;window.EggDrop={D,MAT,FLOOR,LIMIT,eggGame,intro,stats,safeSpeed,dragK,judge,get ready(){return ready;}};}
boot();
})();
