/* 연구실 놀이 (researchgames.js, window.ResearchGames). deptgames.js 다음에 로드한다. 작은 화면 틀과 좋아요는 MiniGames 것.
   연구동 건물 카드의 '🧑‍🔬 연구실 놀이' 버튼, 그리고 대학원연구동(500동) 앞 '박사과정 선배' NPC(10~24시)에게서 고른다.
   1 정직한 연구자: 유혹(이상치 빼기 등)은 눌러서 거절, 좋은 습관은 논문 상자로 떨어지게 둔다
   2 8쪽 맞추기: 내용을 덜 잃게 줄여서 8쪽 안에. 글자 크기, 여백, 줄 간격을 건드리면 형식 위반으로 반려
   3 GPU 줄서기: 들어오는 작업을 GPU 네 대에 나눠 넣는다. 교수님 데모는 급하다
   4 추세선 긋기: 점들 사이로 직선을 끌어 긋는다. 최소제곱 직선과 비교해 점수
   5 밤샘 집중: 커피와 산책으로 집중도를 초록 띠 안에 두면 논문이 써진다
   6 리뷰어 2의 답장: 심사평마다 답변을 고른다. 성실한 답이 최고, 따지는 답은 감점
   놀이마다 기준을 넘으면 '연구 성과' 도장. 3개면 석사, 6개면 박사 칭호(게임 속 학위). 진행은 localStorage "gwanak-research-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],shuf=a=>a.slice().sort(()=>rr()-.5);
const KEY="gwanak-research-v1";
let G=null,MG=null,R=null,X=null,npc=null;
const D=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(_){return {};}})();
D.stamp=D.stamp||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
window.__research=D;
const rec=id=>D[id]||(D[id]={best:0,plays:0,day:-9});
const nStamp=()=>Object.keys(D.stamp).length;
function done(st,id,score,result,o){st.over=true;st.result=result;const d=rec(id);const f=d.day!==G.dayIdx();d.day=G.dayIdx();d.plays++;const nb=score>d.best;if(nb)d.best=score;
  if(f)MG.xp(Math.max(5,Math.min(o.xp||40,Math.round(score/(o.div||1)))),o.name);
  let st2="";if(score>=GOAL[id]&&!D.stamp[id]){D.stamp[id]=G.dayIdx();st2=`, 🏅 연구 성과 ${nStamp()}/6`;
    if(nStamp()===3)MG.title("게임 속 석사");if(nStamp()===6)MG.title("게임 속 박사");}
  for(const [c,t] of o.titles||[])if(c)MG.title(t);save();
  MG.tip(`${result}${nb?", 새 기록!":""}${st2}`);MG.sub(`최고 ${d.best}${o.unit||"점"}, 성과 기준 ${GOAL[id]}${o.unit||"점"}`);MG.snd(o.good?"badge":"click");}
const GOAL={honest:100,page8:200,gpu:40,fit:300,coffee:600,reviewer:10};
const head=(c,W,l,r,bg)=>{c.fillStyle=bg||"#12222c";c.fillRect(0,0,W,40);c.fillStyle="#fff";c.font="700 14px sans-serif";c.textAlign="left";c.fillText(l,12,26);c.textAlign="right";c.fillText(r,W-12,26);};
const bubble=(c,txt,W,y)=>{c.font="13px sans-serif";const w=Math.min(W-16,c.measureText(txt).width+18);c.fillStyle="rgba(18,34,44,.9)";c.fillRect((W-w)/2,y,w,26);c.fillStyle="#fff";c.textAlign="center";c.fillText(txt,W/2,y+18);};
const say=(st,t,s)=>{st.say=t;st.sayT=s||1.5;};
const wrap=(c,txt,x,y,maxW,lh)=>{let line="",yy=y;for(const ch of txt){const t=line+ch;if(c.measureText(t).width>maxW&&line){c.fillText(line,x,yy);line=ch;yy+=lh;}else line=t;}if(line)c.fillText(line,x,yy);return yy;};

/* ── 1) 정직한 연구자 ── */
const TEMPT=["이상치 3개만 빼면 p<0.05","안 된 실험은 없던 걸로","그래프 y축 살짝 자르기","결과 보고 표본 더 모으기","남의 그림 조금 빌리기","가설을 결과에 맞춰 고치기","좋은 숫자만 표에 넣기"];
const GOOD=["재현 실험","데이터 공개","사전 등록","실패한 결과도 기록","통계 상담","실험 노트 꼼꼼히","동료 검토"];
function honestGame(){const W=360,H=420,DUR=35,BW=170,BH=34,FLOOR=H-70;let st;
  const g={id:"honest",title:"🧑‍🔬 정직한 연구자",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={clock:0,spawn:.4,items:[],score:0,life:3,over:false,say:"",sayT:0,paper:0};MG.tip("빨간 유혹은 눌러서 거절! 초록 습관은 누르지 말고 논문 상자로 떨어지게 둔다.");MG.sub(`최고 ${rec("honest").best}점, 성과 기준 ${GOAL.honest}점`);},
   tap(x,y){if(!st||st.over)return;let best=null;for(const it of st.items)if(!it.t&&Math.abs(x-it.x)<BW/2&&Math.abs(y-it.y)<BH/2+4&&(!best||it.y>best.y))best=it;if(!best)return;best.t=.35;
     if(best.bad){st.score+=10;say(st,pk(["거절! 데이터는 데이터대로","단호하게 거절","연구윤리 교육이 빛났다"]),.9);MG.snd("good");}else{st.score=Math.max(0,st.score-5);best.lost=1;say(st,`'${best.txt}'을(를) 버렸다…`,1);MG.snd("click");}},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;st.spawn-=dt;const sp=70+st.clock*2.4;
     if(st.spawn<=0){st.spawn=Math.max(.5,1-st.clock*.012);const bad=rr()<.55;st.items.push({bad,txt:pk(bad?TEMPT:GOOD),x:BW/2+8+rr()*(W-BW-16),y:40,t:0});}
     for(const it of st.items){if(it.t){it.t-=dt;continue;}it.y+=sp*dt;if(it.y>=FLOOR){it.t=-1;if(it.bad){st.life--;say(st,`'${it.txt}'이(가) 논문에 들어갔다!`,1.4);MG.snd("click");}else{st.score+=10;st.paper++;}}}
     st.items=st.items.filter(it=>it.t===0||it.t>0);
     if(st.life<=0||st.clock>=DUR){const s=st.score,ok=st.life>0;done(st,"honest",ok?s:Math.floor(s/3),!ok?"논문 철회… 처음부터 다시 정직하게":st.life===3?"재현 가능한 논문! 심사위원이 데이터까지 내려받아 봤다":"게재는 됐지만 마음 한쪽이 찜찜하다",
       {name:"정직한 연구자",xp:40,div:4,good:ok&&s>=GOAL.honest,titles:[[ok&&st.life===3&&s>=150,"정직한 연구자"]]});}},
   draw(c){c.fillStyle="#f3f6f4";c.fillRect(0,0,W,H);head(c,W,"연구동, 논문 마감 2주 전",`${"❤️".repeat(Math.max(0,st.life))} ${Math.max(0,Math.ceil(DUR-st.clock))}초 ${st.score}점`,"#2f5d50");
     c.fillStyle="#d8e2dc";c.fillRect(20,FLOOR+10,W-40,50);c.fillStyle="#2f5d50";c.font="700 14px sans-serif";c.textAlign="center";c.fillText(`📄 내 논문 (좋은 습관 ${st.paper}개)`,W/2,FLOOR+40);
     for(const it of st.items){c.globalAlpha=it.t>0?Math.max(0,it.t/.35):1;c.fillStyle=it.bad?"#ffe3e3":"#d3f9d8";c.strokeStyle=it.bad?"#e03131":"#2f9e44";c.lineWidth=2;c.fillRect(it.x-BW/2,it.y-BH/2,BW,BH);c.strokeRect(it.x-BW/2,it.y-BH/2,BW,BH);
       c.fillStyle="#12222c";c.font="12px sans-serif";c.textAlign="center";c.fillText((it.bad?"😈 ":"🌱 ")+it.txt,it.x,it.y+4);if(it.t>0&&it.bad){c.fillStyle="#e03131";c.font="700 16px sans-serif";c.fillText("✋ 거절",it.x,it.y-20);}c.globalAlpha=1;}
     if(st.sayT>0)bubble(c,st.say,W,46);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 2) 8쪽 맞추기 ── */
const CUTS=[["그림 하나를 한 단 크기로",.35,8],["관련 연구 문단 압축",.4,10],["겹치는 문장 지우기",.2,2],["표 하나를 부록으로",.5,12],["감사의 글 한 줄로",.1,1],["긴 수식 유도를 부록으로",.45,9],["예시 문단 줄이기",.25,5],["결론의 되풀이 지우기",.15,2],["그림 설명 다듬기",.15,3],["외톨이 줄 없애기",.05,0]];
const CHEAT=[["글자를 9pt로",1.1],["여백을 1cm로",.9],["줄 간격을 0.9로",.7],["참고문헌 글자를 7pt로",.6]];
function page8Game(){const W=360,H=430,ROUNDS=3,RT=25,RY=96,RH=40;let st;
  const newRound=()=>{const L=shuf(CUTS).slice(0,5),C=shuf(CHEAT).slice(0,2);const sol=shuf(L).slice(0,2+Math.floor(rr()*2));const need=sol.reduce((a,x)=>a+x[1],0)-.03;
    st.opts=shuf([...L.map(x=>({t:x[0],p:x[1],cost:x[2],cheat:false})),...C.map(x=>({t:x[0],p:x[1],cost:0,cheat:true}))]);st.start=8+need;st.sel=new Set();st.rt=0;st.msg="";st.msgT=0;};
  const pages=()=>{let p=st.start;for(const i of st.sel)p-=st.opts[i].p;return p;};
  const submit=()=>{if(!st||st.over||st.msgT>0)return;const p=pages(),ch=[...st.sel].some(i=>st.opts[i].cheat);let s=0;
    if(ch){st.msg="데스크 리젝: 형식 검사에서 걸렸다 (0점)";MG.snd("click");}else if(p>8.0001){st.msg=`${p.toFixed(2)}쪽, 8쪽 초과로 반려 (0점)`;MG.snd("click");}
    else{const cost=[...st.sel].reduce((a,i)=>a+st.opts[i].cost,0);s=Math.max(0,Math.round(100-cost*1.5-(8-p)*40));st.msg=s>=85?`딱 ${p.toFixed(2)}쪽! 내용도 거의 그대로 (${s}점)`:`${p.toFixed(2)}쪽, 제출 완료 (${s}점)`;MG.snd(s>=85?"good":"click");}
    st.score+=s;st.round++;st.msgT=1.8;};
  const g={id:"page8",title:"📄 8쪽 맞추기",w:W,h:H,buttons:[["제출!",submit,true,true],["다시",()=>g.start()]],
   start(){st={round:0,score:0,over:false,clock:0};newRound();MG.tip("줄일 방법을 눌러 고르고 제출. 내용은 덜 잃을수록, 8쪽에 딱 맞을수록 좋다. 형식을 건드리면 반려!");MG.sub(`최고 ${rec("page8").best}점, 성과 기준 ${GOAL.page8}점`);},
   key(k,d){if(!d)return false;if(/^[1-7]$/.test(k)){g.tap(W/2,RY+(+k-1)*RH+RH/2);return true;}if(k==="Enter"){submit();return true;}return false;},
   tap(x,y){if(!st||st.over||st.msgT>0)return;const i=Math.floor((y-RY)/RH);if(i<0||i>=st.opts.length)return;st.sel.has(i)?st.sel.delete(i):st.sel.add(i);MG.snd("click");},
   step(dt){st.clock+=dt;if(st.over)return;if(st.msgT>0){st.msgT-=dt;if(st.msgT<=0){if(st.round>=ROUNDS){const s=st.score;done(st,"page8",s,s>=260?"편집장이 형식 모범 사례로 돌려 봤다":s>=180?"마감 3분 전 제출 성공":"다음 학회를 노리자",{name:"8쪽 맞추기",xp:40,div:7,good:s>=GOAL.page8,titles:[[s>=270,"8쪽의 장인"]]});}else newRound();}return;}
     st.rt+=dt;if(st.rt>=RT)submit();},
   draw(c){c.fillStyle="#f8f9fa";c.fillRect(0,0,W,H);head(c,W,"학회 투고 마감",`${Math.min(st.round+1,ROUNDS)}/${ROUNDS}편 ${st.score}점`,"#364fc7");
     const p=pages();c.fillStyle=p<=8.0001?"#2b8a3e":"#c92a2a";c.font="700 22px sans-serif";c.textAlign="left";c.fillText(`${p.toFixed(2)}쪽`,14,76);c.fillStyle="#495057";c.font="12px sans-serif";c.fillText(`/ 8쪽까지`,104,76);c.textAlign="right";c.fillText(`남은 시간 ${Math.max(0,Math.ceil(RT-st.rt))}초`,W-14,60);
     c.fillStyle="#dee2e6";c.fillRect(200,70,146,10);c.fillStyle=p<=8.0001?"#51cf66":"#ff8787";c.fillRect(200,70,Math.min(146,146*p/9.5),10);c.fillStyle="#12222c";c.fillRect(200+146*8/9.5,66,2,18);
     st.opts.forEach((o,i)=>{const y=RY+i*RH,on=st.sel.has(i);c.fillStyle=on?"#dbe4ff":"#fff";c.fillRect(10,y+3,W-20,RH-6);c.strokeStyle=on?"#4263eb":"#ced4da";c.lineWidth=on?2:1;c.strokeRect(10,y+3,W-20,RH-6);
       c.fillStyle="#12222c";c.font="13px sans-serif";c.textAlign="left";c.fillText(`${on?"☑":"☐"} ${o.t}`,20,y+RH/2+5);c.textAlign="right";c.fillStyle="#868e96";c.fillText(`−${o.p.toFixed(2)}쪽${o.cheat?"":o.cost>=8?", 내용 손실 큼":o.cost>=4?", 내용 손실 조금":""}`,W-18,y+RH/2+5);});
     if(st.msgT>0)bubble(c,st.msg,W,H-40);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 3) GPU 줄서기 ── */
const JOBK=[["내 실험","#4dabf7",1,3.6],["선배 실험","#b197fc",1,3.6],["교수님 데모 (급함)","#ff8787",2,2.2]];
function gpuGame(){const W=360,H=430,DUR=40,CAP=12,UH=22,TOP=110,CW=70,GX=[22,104,186,268];let st;
  const load=q=>q.reduce((a,j)=>a+j.rem,0);
  const newJob=()=>{const k=rr()<.18?2:rr()<.5?0:1;st.job={u:1+Math.floor(rr()*(k===2?3:5)),k,w:JOBK[k][3]};};
  const place=i=>{if(!st||st.over||!st.job)return;const q=st.cols[i];if(load(q)+st.job.u>CAP){say(st,`GPU ${i+1}번은 꽉 찼다`,.9);st.lost++;MG.snd("click");}else{q.push({u:st.job.u,rem:st.job.u,k:st.job.k});MG.snd("click");}newJob();};
  const g={id:"gpu",title:"🖥️ GPU 줄서기",w:W,h:H,buttons:[["1",()=>place(0),false,true],["2",()=>place(1),false,true],["3",()=>place(2),false,true],["4",()=>place(3),false,true],["다시",()=>g.start()]],
   start(){st={clock:0,cols:[[],[],[],[]],score:0,lost:0,done:0,over:false,say:"",sayT:0};newJob();MG.tip("위에 뜬 작업을 GPU 칸을 눌러 넣는다(1~4 키). 넘치면 실패, 오래 두면 누가 가로챈다. 급한 데모는 점수 두 배.");MG.sub(`최고 ${rec("gpu").best}점, 성과 기준 ${GOAL.gpu}점`);},
   key(k,d){if(d&&/^[1-4]$/.test(k)){place(+k-1);return true;}return false;},tap(x,y){if(y<TOP-10)return;const i=GX.findIndex(gx=>x>=gx-6&&x<=gx+CW+6);if(i>=0)place(i);},
   step(dt){st.clock+=dt;st.sayT-=dt;if(st.over)return;
     for(const q of st.cols){if(!q.length)continue;q[0].rem-=dt*.9;if(q[0].rem<=0){const j=q.shift();st.score+=j.u*JOBK[j.k][2];st.done++;}}
     if(st.job){st.job.w-=dt;if(st.job.w<=0){st.lost++;say(st,st.job.k===2?"교수님 데모를 놓쳤다… 랩미팅이 길어질 예정":"옆 연구실이 GPU를 가로챘다",1.2);newJob();}}
     if(st.clock>=DUR){const s=st.score;done(st,"gpu",s,s>=55?"GPU 사용률 98%. 연구실 서버 관리자 등극":s>=35?"실험이 밤새 잘 돌았다":"아침에 보니 절반이 대기 중이었다",{name:"GPU 줄서기",xp:40,div:1.2,good:s>=GOAL.gpu,titles:[[s>=55,"GPU 스케줄러"]]});}},
   draw(c){c.fillStyle="#101820";c.fillRect(0,0,W,H);head(c,W,"연구실 서버, 새벽 1시",`${Math.max(0,Math.ceil(DUR-st.clock))}초 ${st.score}점`,"#0b7285");
     if(st.job){const k=JOBK[st.job.k];c.fillStyle=k[1];c.fillRect(W/2-60,48,120,Math.min(54,st.job.u*10+4));c.fillStyle="#12222c";c.font="700 12px sans-serif";c.textAlign="center";c.fillText(`${k[0]} ${st.job.u}시간`,W/2,64);
       c.fillStyle="#fff";c.fillRect(W/2-60,104,120*Math.max(0,st.job.w/k[3]),3);}
     st.cols.forEach((q,i)=>{const x=GX[i];c.strokeStyle="#3bc9db";c.lineWidth=2;c.strokeRect(x,TOP,CW,CAP*UH);let y=TOP+CAP*UH;
       for(const j of q){const h=j.rem*UH;y-=h;c.fillStyle=JOBK[j.k][1];c.fillRect(x+2,y,CW-4,h-1);}c.fillStyle="#c5f6fa";c.font="12px sans-serif";c.textAlign="center";c.fillText(`GPU ${i+1}`,x+CW/2,TOP+CAP*UH+18);
       if(st.job&&load(q)+st.job.u>CAP){c.fillStyle="rgba(255,107,107,.18)";c.fillRect(x,TOP,CW,CAP*UH);}});
     c.fillStyle="#adb5bd";c.font="11px sans-serif";c.textAlign="left";c.fillText(`끝난 작업 ${st.done}, 놓친 작업 ${st.lost}`,14,H-14);
     if(st.sayT>0)bubble(c,st.say,W,H-46);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 4) 추세선 긋기 ── */
function fitGame(){const W=360,H=420,ROUNDS=4,PX0=40,PX1=340,PY0=60,PY1=360;let st;
  const newRound=()=>{const n=12+Math.floor(rr()*5),m=(rr()-.5)*1.4,b0=PY0+60+rr()*(PY1-PY0-120),noise=12+st.round*6;st.pts=[];
    for(let i=0;i<n;i++){const x=PX0+15+rr()*(PX1-PX0-30);const y=b0+m*(x-(PX0+PX1)/2)+(rr()+rr()+rr()-1.5)*noise*1.4;st.pts.push([x,Math.max(PY0+5,Math.min(PY1-5,y))]);}
    if(st.round===ROUNDS-1){st.pts.push([PX0+40+rr()*(PX1-PX0-80),rr()<.5?PY0+8:PY1-8]);st.note="이상한 점이 하나 있다. 빼지 말고 그대로 두자";}else st.note="";
    const N=st.pts.length,mx=st.pts.reduce((a,p)=>a+p[0],0)/N,my=st.pts.reduce((a,p)=>a+p[1],0)/N;let sxy=0,sxx=0;for(const [x,y] of st.pts){sxy+=(x-mx)*(y-my);sxx+=(x-mx)*(x-mx);}
    const bm=sxy/sxx;st.best=[bm,my-bm*mx];st.line=null;st.drawing=false;st.res=null;st.resT=0;};
  const sse=(m,b)=>st.pts.reduce((a,[x,y])=>a+(y-(m*x+b))**2,0);
  const g={id:"fit",title:"📉 추세선 긋기",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={round:0,score:0,over:false,clock:0};newRound();MG.tip("점들 사이로 눌러서 끌면 직선이 그어진다. 손을 떼면 채점, 최소제곱 직선과 비교한다.");MG.sub(`최고 ${rec("fit").best}점, 성과 기준 ${GOAL.fit}점`);},
   tap(x,y){if(st.over||st.resT>0)return;st.drawing=true;st.line=[x,y,x,y];},drag(x,y,down){if(st.drawing&&down){st.line[2]=x;st.line[3]=y;}},
   release(){if(!st.drawing)return;st.drawing=false;const [x1,y1,x2,y2]=st.line;if(Math.abs(x2-x1)<30){st.line=null;st.note="옆으로 더 길게 그어 보자";return;}
     const m=(y2-y1)/(x2-x1),b=y1-m*x1;const best=sse(...st.best),mine=sse(m,b);const s=Math.round(100*Math.min(1,best/mine));st.score+=s;st.round++;
     st.res={s,m:s>=95?"최소제곱법이 울고 갔다":s>=80?"리뷰어가 고개를 끄덕일 추세선":s>=55?"대략 맞는 방향":"이건 상관관계가 아니라 희망 사항"};st.resT=1.7;MG.snd(s>=80?"good":"click");},
   step(dt){st.clock+=dt;if(st.over)return;if(st.resT>0){st.resT-=dt;if(st.resT<=0){if(st.round>=ROUNDS){const s=st.score;done(st,"fit",s,s>=360?"눈대중 회귀분석의 달인":s>=280?"통계 수업 A":"엑셀 추세선 기능을 쓰자",{name:"추세선",xp:40,div:9,good:s>=GOAL.fit,titles:[[s>=370,"눈대중 회귀분석"]]});}else newRound();}}},
   draw(c){c.fillStyle="#fff";c.fillRect(0,0,W,H);head(c,W,"실험 결과 정리",`${Math.min(st.round+1,ROUNDS)}/${ROUNDS} ${st.score}점`,"#5f3dc4");
     c.strokeStyle="#ced4da";c.lineWidth=1;c.strokeRect(PX0,PY0,PX1-PX0,PY1-PY0);for(let i=1;i<5;i++){c.beginPath();c.moveTo(PX0,PY0+i*(PY1-PY0)/5);c.lineTo(PX1,PY0+i*(PY1-PY0)/5);c.stroke();}
     c.fillStyle="#495057";c.font="11px sans-serif";c.textAlign="center";c.fillText("커피 섭취량 (잔)",(PX0+PX1)/2,PY1+16);c.save();c.translate(16,(PY0+PY1)/2);c.rotate(-Math.PI/2);c.fillText("논문 진도 (쪽)",0,0);c.restore();
     c.fillStyle="#5f3dc4";for(const [x,y] of st.pts){c.beginPath();c.arc(x,y,4,0,7);c.fill();}
     const ln=(m,b,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(PX0,m*PX0+b);c.lineTo(PX1,m*PX1+b);c.stroke();};
     if(st.line){const [x1,y1,x2,y2]=st.line;if(Math.abs(x2-x1)>1){const m=(y2-y1)/(x2-x1);c.save();c.beginPath();c.rect(PX0,PY0,PX1-PX0,PY1-PY0);c.clip();ln(m,y1-m*x1,"#f76707",3);c.restore();}}
     if(st.resT>0){c.save();c.beginPath();c.rect(PX0,PY0,PX1-PX0,PY1-PY0);c.clip();c.setLineDash([6,4]);ln(st.best[0],st.best[1],"#2f9e44",2);c.setLineDash([]);c.restore();bubble(c,`${st.res.s}점, ${st.res.m}`,W,H-40);}
     else if(st.note)bubble(c,st.note,W,H-40);if(st.over)MG.banner(c,W,`${st.score}점`,st.result);},get state(){return st;}};return g;}

/* ── 5) 밤샘 집중 ── */
const NIGHT=[["📧 새벽 2시, 교수님 메일: \"내일 아침 미팅 가능?\"",15,12],["🍜 야식 도착! 잠깐 기운이 난다",9,0],["😴 옆자리 선배가 코를 곤다",-8,0],["🔔 '실험 끝남' 알림! 결과가 좋다",10,4],["🐈 창밖 고양이와 눈이 마주쳤다",-4,-6]];
function coffeeGame(){const W=360,H=400,DUR=45;let st;
  const cup=()=>{if(!st||st.over)return;st.caf+=22;st.cups++;MG.snd("click");if(st.cups===6)say(st,"커피 여섯 잔째… 심장이 박자를 탄다",1.4);};
  const walk=()=>{if(!st||st.over||st.wcd>0)return;st.j=Math.max(0,st.j-18);st.f-=7;st.wcd=3;say(st,"연구동 복도 한 바퀴. 손 떨림이 가라앉는다",1.1);MG.snd("click");};
  const g={id:"coffee",title:"☕ 밤샘 집중",w:W,h:H,buttons:[["☕ 커피",cup,true,true],["🚶 산책",walk,false,true],["다시",()=>g.start()]],
   start(){st={clock:0,f:55,caf:0,j:0,wcd:0,words:0,cups:0,ev:7+rr()*3,over:false,say:"",sayT:0,state:""};MG.tip("집중도를 초록 띠 안에 두면 논문이 써진다. 커피는 조금 뒤에 효과가 오고, 많이 마시면 손이 떨린다.");MG.sub(`최고 ${rec("coffee").best}자, 성과 기준 ${GOAL.coffee}자`);},
   key(k,d,rep){if(!d||rep)return false;if(k===" "||k==="c"){cup();return true;}if(k==="w"||k==="Enter"){walk();return true;}return false;},
   step(dt){st.clock+=dt;st.sayT-=dt;st.wcd-=dt;if(st.over)return;const ab=st.caf*.45*dt;st.caf-=ab;st.f+=ab;st.j=Math.max(0,st.j-dt*2.2)+ab*.55;st.f-=(5.5+st.clock*.12)*dt;st.f=Math.max(0,Math.min(100,st.f));
     st.ev-=dt;if(st.ev<=0){st.ev=7+rr()*4;const e=pk(NIGHT);st.f=Math.max(0,Math.min(100,st.f+e[1]));st.j=Math.max(0,st.j+e[2]);say(st,e[0],2);}
     const inBand=st.f>=40&&st.f<=75&&st.j<30;if(inBand){st.words+=26*dt;st.state="✍️ 술술 써진다";}else if(st.j>=30||st.f>85){st.words=Math.max(0,st.words-6*dt);st.state="🫨 오타투성이";}else if(st.f<20){st.state="😪 졸음";}else st.state="🙂 그럭저럭";
     if(st.clock>=DUR){const w=Math.floor(st.words);done(st,"coffee",w,w>=800?"아침 7시, 초고 완성! 해가 뜬다":w>=500?"서론과 방법까지 썼다":"빈 문서에 커서만 깜빡인다",{name:"밤샘 집중",xp:40,div:18,unit:"자",good:w>=GOAL.coffee,titles:[[w>=850,"새벽의 연구자"]]});}},
   draw(c){c.fillStyle="#1c1f33";c.fillRect(0,0,W,H);const hh=(23+Math.floor(st.clock/DUR*8))%24;const sky=Math.max(0,(st.clock/DUR-.75)*4);head(c,W,`연구실, ${String(hh).padStart(2,"0")}:00`,`${Math.floor(st.words)}자`,"#2e3359");
     c.fillStyle=`rgba(255,200,120,${sky*.5})`;c.fillRect(0,40,W,60);
     const bx=40,by=120,bw=W-80,bh=26;c.fillStyle="#343a40";c.fillRect(bx,by,bw,bh);c.fillStyle="rgba(81,207,102,.35)";c.fillRect(bx+bw*.4,by,bw*.35,bh);c.fillStyle="#ffd43b";c.fillRect(bx+bw*st.f/100-3,by-4,6,bh+8);
     c.fillStyle="#dee2e6";c.font="12px sans-serif";c.textAlign="left";c.fillText("집중도",bx,by-8);c.fillText("손 떨림",bx,by+64);c.fillStyle="#343a40";c.fillRect(bx,by+70,bw,10);c.fillStyle=st.j>=30?"#ff6b6b":"#74c0fc";c.fillRect(bx,by+70,bw*Math.min(1,st.j/60),10);
     c.fillStyle="#ced4da";c.fillText(`몸속 커피 ${st.caf.toFixed(0)}, 마신 잔 ${st.cups}`,bx,by+100);
     c.fillStyle="#f8f9fa";c.fillRect(40,262,W-80,84);c.fillStyle="#495057";c.font="11px monospace";const n=Math.floor(st.words/40);for(let i=0;i<Math.min(6,n);i++)c.fillRect(50,274+i*11,(W-100)*(i===Math.min(6,n)-1?((st.words%40)/40):1),5);
     c.fillStyle="#fff";c.font="700 15px sans-serif";c.textAlign="center";c.fillText(st.state,W/2,246);if(st.sayT>0)bubble(c,st.say,W,H-40);if(st.over)MG.banner(c,W,`${Math.floor(st.words)}자`,st.result);},get state(){return st;}};return g;}

/* ── 6) 리뷰어 2의 답장 ── */
const REV=[["실험이 데이터셋 하나뿐입니다.","좋은 지적입니다. 데이터셋 두 개를 더해 실험을 늘렸습니다 (표 3).","충분하다고 생각합니다.","향후 연구로 남기겠습니다."],
 ["관련 연구 [17]을 인용하지 않았습니다.","놓쳤습니다. 2장에 [17]과의 차이를 덧붙였습니다.","[17]은 저희와 상관없습니다.","참고하겠습니다."],
 ["그림 4에 축 이름이 없습니다.","축 이름과 단위를 넣었습니다.","보면 아실 겁니다.","다음 판에서 고치겠습니다."],
 ["통계적 유의성이 보고되지 않았습니다.","다섯 번 반복한 평균, 표준편차, 검정 결과를 넣었습니다.","차이가 커서 필요 없습니다.","지면 관계상 생략했습니다."],
 ["문장을 좀 더 다듬어 주세요.","전체 문장을 교정받아 다듬었습니다.","제 문장이 더 좋습니다.","노력하겠습니다."],
 ["이 방법은 너무 단순해 보입니다.","단순한 덕분에 열 배 빠르다는 것을 실행 시간 비교로 보였습니다 (그림 6).","리뷰어께서 이해를 못 하신 듯합니다.","동의하기 어렵습니다."],
 ["재현할 수 있게 코드를 공개해 주세요.","코드와 데이터를 공개 저장소에 올렸습니다.","공개할 이유가 없습니다.","나중에 공개하겠습니다."],
 ["한계점 논의가 없습니다.","6장에 한계점과 실패 사례를 따로 적었습니다.","한계는 없습니다.","다음 논문에서 다루겠습니다."],
 ["리뷰어 2: 제 예전 논문도 인용하면 좋겠습니다.","관련 있는 부분이라 4장에 인용하고 비교했습니다.","왜요?","검토해 보겠습니다."]];
function reviewerGame(){const W=360,H=430,N=6,T=10,OY=210,OH=62;let st;
  const next=()=>{const q=st.pool.pop();st.q=q;st.opts=shuf([[q[1],2],[q[2],-1],[q[3],1]]);st.t=T;};
  const pick=i=>{if(!st||st.over||st.msgT>0)return;const o=st.opts[i];if(!o)return;st.pts+=o[1];st.k++;st.msg=o[1]===2?"리뷰어: 성실한 답변 감사합니다":o[1]===1?"리뷰어: …일단 넘어가죠":"리뷰어 2의 눈썹이 올라갔다";st.msgT=1.1;st.log.push(o[1]);MG.snd(o[1]===2?"good":"click");};
  const g={id:"reviewer",title:"✉️ 리뷰어 2의 답장",w:W,h:H,buttons:[["다시",()=>g.start(),true]],
   start(){st={pool:shuf(REV).slice(0,N),k:0,pts:0,msg:"",msgT:0,over:false,clock:0,log:[]};next();MG.tip("심사평마다 답변을 고른다(1~3 키). 고쳐서 보여 주는 답이 최고, 따지면 감점, 미루면 반쯤.");MG.sub(`최고 ${rec("reviewer").best}점, 성과 기준 ${GOAL.reviewer}점`);},
   key(k,d){if(d&&/^[123]$/.test(k)){pick(+k-1);return true;}return false;},tap(x,y){if(y>=OY)pick(Math.floor((y-OY)/OH));},
   step(dt){st.clock+=dt;if(st.over)return;if(st.msgT>0){st.msgT-=dt;if(st.msgT<=0){if(st.k>=N){const p=st.pts,dec=p>=11?"게재 승인 (Accept)":p>=8?"소폭 수정 후 게재 (Minor)":p>=4?"대폭 수정 (Major)":"게재 불가 (Reject)";
         done(st,"reviewer",Math.max(0,p),`${dec}`,{name:"리뷰어 답장",xp:40,div:.3,good:p>=GOAL.reviewer,titles:[[p>=12,"리뷰어 2를 감동시킨 사람"]]});}else next();}return;}
     st.t-=dt;if(st.t<=0){st.k++;st.log.push(0);st.msg="답장을 안 보냈다. 편집장이 독촉 메일을 보냈다";st.msgT=1.2;}},
   draw(c){c.fillStyle="#fffdf6";c.fillRect(0,0,W,H);head(c,W,"심사 결과가 도착했습니다",`${Math.min(st.k+1,N)}/${N} ${st.pts}점`,"#862e9c");
     c.fillStyle="#f3d9fa";c.fillRect(12,54,W-24,130);c.fillStyle="#5f3dc4";c.font="700 12px sans-serif";c.textAlign="left";c.fillText(`리뷰어 2, 지적 ${Math.min(st.k+1,N)}`,24,74);c.fillStyle="#12222c";c.font="15px serif";wrap(c,`"${st.q[0]}"`,24,102,W-48,22);
     c.fillStyle="#e9ecef";c.fillRect(12,190,W-24,6);c.fillStyle="#ae3ec9";c.fillRect(12,190,(W-24)*Math.max(0,st.t/T),6);
     st.opts.forEach((o,i)=>{const y=OY+i*OH;c.fillStyle="#fff";c.fillRect(12,y+4,W-24,OH-8);c.strokeStyle="#ced4da";c.strokeRect(12,y+4,W-24,OH-8);c.fillStyle="#12222c";c.font="13px sans-serif";c.textAlign="left";wrap(c,`${i+1}. ${o[0]}`,22,y+26,W-44,17);});
     c.font="16px sans-serif";c.textAlign="left";c.fillText(st.log.map(v=>v===2?"🟢":v===1?"🟡":v===0?"⚪":"🔴").join(""),14,H-12);
     if(st.msgT>0)bubble(c,st.msg,W,H-48);if(st.over)MG.banner(c,W,st.result.split(" (")[0],`${st.pts}점`);},get state(){return st;}};return g;}

/* ───────── 고르는 카드, 건물, NPC ───────── */
const LIST=[["honest","🧑‍🔬","정직한 연구자",honestGame],["page8","📄","8쪽 맞추기",page8Game],["gpu","🖥️","GPU 줄서기",gpuGame],["fit","📉","추세선 긋기",fitGame],["coffee","☕","밤샘 집중",coffeeGame],["reviewer","✉️","리뷰어 2의 답장",reviewerGame]];
function chooser(who){const n=nStamp();const deg=n>=6?"🎓 게임 속 박사":n>=3?"🎓 게임 속 석사":"학위 과정 중";
  G.cardOpen("🧑‍🔬 연구실 놀이",`연구 성과 ${n}/6, ${deg}`,`<p>${who||"연구실 화이트보드에 오늘 할 일이 적혀 있다. 무엇부터 할까?"}</p><p class="note">놀이마다 기준을 넘으면 🏅 연구 성과 도장. 3개면 석사, 6개면 박사 칭호를 받아요(게임 속 학위).</p><p class="note">${LIST.map(([id,ic,nm])=>`${D.stamp[id]?"🏅":"▫️"} ${ic} ${nm} ${D[id]&&D[id].best?`(최고 ${D[id].best})`:""}`).join("<br>")}</p>`);
  for(const [id,ic,nm,f] of LIST)G.act(`${ic} ${nm}`,()=>{G.closeCard();MG.open(f());},!D.stamp[id]&&LIST.find(l=>!D.stamp[l[0]])[0]===id);
  G.act("닫기",G.closeCard);}
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.mkNpc||!window.RPG||!window.RPG._||!G.NODES){setTimeout(boot,260);return;}R=window.__rpg;
  const bb=X.bcard;X.bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(R.started&&(b.k==="lab"||String(b.dong)==="500"))G.act("🧑‍🔬 연구실 놀이 (6가지)",()=>chooser());}catch(e){console.warn("ResearchGames bcard",e);}return r;};
  try{const t=G.BYDONG.get("500")||G.BYDONG.get("301");const door=t?(G.NODES[t.door]?[G.NODES[t.door][0],G.NODES[t.door][1]]:[t.c[0],t.c[1]]):[G.GATE[0],G.GATE[1]];
    npc=MG.mkNpc({id:"phd",label:"박사과정 선배 (E)",look:"grad",col:"#748ffc",c:MG.nodeNear(door,8,30,"phd"),h:[10,24],calls:["논문 마감이 사흘 남았어…","GPU 좀 같이 봐 줄래?","리뷰어 2가 또…","커피 한 잔 할래?"],hint:"박사과정 선배: 연구실 놀이",
      run:()=>chooser(pk(["\"아, 마침 잘 왔다. 손이 모자라. 하나만 도와줄래? 끝나면 학식 살게.\"","\"지금 마감 세 개가 겹쳤어. 아무거나 하나만 맡아 줘.\"","\"연구는 결국 정직함이랑 체력이야. 둘 다 연습해 보자.\""]))});}catch(e){console.warn("ResearchGames npc",e);}
  for(const [id,ic,nm] of LIST)MG.register({id,icon:ic,name:`${nm} (연구실)`,where:"연구동 건물 안, 500동 앞 박사과정 선배",best:()=>D[id]&&D[id].best?`최고 ${D[id].best}${D.stamp[id]?" 🏅":""}`:""});
  try{X._more.TITLES.push(["res3","게임 속 석사",()=>nStamp()>=3,"연구 성과 도장 3개"],["res6","게임 속 박사",()=>nStamp()>=6,"연구 성과 도장 6개"]);}catch(_){}
  window.ResearchGames={D,LIST,GOAL,chooser,honestGame,page8Game,gpuGame,fitGame,coffeeGame,reviewerGame,get npc(){return npc;}};}
boot();
})();
