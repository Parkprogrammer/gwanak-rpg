/* 차 빼기 퍼즐 (parking.js, window.ParkingPuzzle). minigames.js 다음에 로드한다(작은 화면 틀과 좋아요 버튼은 MiniGames 것을 쓴다).
   캠퍼스 주차장에 가면 머리 위에 "🅿️ 차 빼기 퍼즐" 팻말이 보이고, 가까이에서 E로 연다. 미니게임 모음에서도 열 수 있다.
   이중주차 때문에 갇힌 내 차(빨간 차)를 오른쪽 출구로 빼는 밀기 퍼즐이다. 차는 놓인 방향으로만 움직인다. 끌거나, 누른 뒤 방향키로 민다.
   문제는 쉬움, 보통, 어려움 8개씩 24개. tools/gen_parking.js로 만들었고 모두 풀리는 것이 확인되어 있다(문제마다 최소 이동 수가 붙어 있다).
   별: 최소 이동 수+1 안이면 ★★★, 1.6배+2 안이면 ★★, 그 밖은 ★. 힌트를 쓰면 ★★까지. 경험치는 문제마다 처음 풀 때만.
   지어낸 상황이다. 차 번호나 실제 차주 이야기는 없다. 진행은 localStorage "gwanak-parking-v1". */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KEY="gwanak-parking-v1";
let G=null,MG=null,R=null,X=null,ready=false;
const D=Object.assign({done:{},plays:0},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());if(!D.done||typeof D.done!=="object")D.done={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));}catch(_){}};
const LEVELS={"easy":[["E.GGG.E.....AACIDF..CIDF......BBBHH.",5],[".......BBBD.AACED...CE...HH....FFGG.",5],["....GG.KK..DAAC..DIIC.HH.FFBB..EEEJJ",5],["...B....DB..AADB.F.EEGGF........CC..",6],["I..FF.ICC....AAH.BE..H.BEJ...B.JGGDD",6],["....B...F.B.AAF.EC.IIIEC...HHC..GGDD",7],["..DGG...D.HBAA.IHB...I...FFCC...EE..",7],["..HFF...HDG.JAADG.JEEBB.....CC.II...",8]],"mid":[[".BFFF..B.IE.AA.IED.HJJGD.H..GD.CC.G.",10],["...HH...EBB.AAE..C..E.DCIIFFDC..GGJJ",10],["..CC...LLEEJAAB..JIIB..JHF..GGHFDDKK",10],["J.KKIIJDDGGGAA...LFFCC.L.E.HBB.E.H..",10],[".FFJJI.GG..IAAB..I..BC....HCDD..HEEE",11],["GGGCCD.BBBLD.AA.L...JJL..HHIEE.FFIKK",12],["....J.FF.CJGAA.CEGH.BBE.H.DKK.IID...",12],["L..K..L..KGGJAAK..J.EEE.BBDDFCHHIIFC",14]],"hard":[["BJ....BJ.EDHBAAEDH.IKKDH.IGFFFLLGCC.",18],["D.IIK.D.ECKFAAEC.FLLLGGHJJ...H...BBB",18],["E.BGG.E.B.JKEAAFJKIIIFJ..H.DD..HCCC.",18],["E.BBGGE..DCCEAADL.HHJ.L...JIII..KKFF",19],["DHHCFJD.LCFJAAL.FK..GBBK..GI.....IEE",20],["..JKKC..J.FCAAJ.FD.HHB.DG..BEEGIIB..",21],["K.DDDHK...IHKAAFIGCCJFIG..JBB.EEE...",23],["HGGGB.H...BEAA.FKEJJCFKE..CLIIDDDL..",34]]};
const TIER={easy:["쉬움",10],mid:["보통",18],hard:["어려움",30]};
const COL=["#d9483b","#3d7edb","#49b36b","#e2b23a","#8a6fd0","#2aa7a0","#e07a3c","#6b7b82","#c95f9a","#5a8f3c","#3a6ea5","#b5803a","#7a8a2a","#a05050"];
const INTRO=["앞 차 유리에 쪽지가 있다. '금방 옵니다.' 세 시간 전에 쓴 것 같다.","이중주차된 차들은 다행히 기어가 중립이다. 살살 밀자.","수업 10분 전. 내 차는 맨 안쪽에 있다.","관리실 방송이 나온다. '빨간 차 차주분, 차 좀 빼 주세요.' 내가 빼고 싶다.","주차 자리 찾는 데 15분, 빼는 데는 얼마나 걸릴까."];
const CLEAR=["빠져나왔다! 수업은 이미 시작했지만.","탈출 성공. 이제 주차할 곳을 다시 찾아야 한다는 건 잊자.","나왔다. 밀어 놓은 차들은 못 본 걸로 하자.","출구다. 주차권은 어디 뒀더라."];

/* ── 문제 읽기와 풀이 ── */
function parse(s){const cars=[],seen={};for(let i=0;i<36;i++){const ch=s[i];if(ch==="."||seen[ch])continue;seen[ch]=1;const r=Math.floor(i/6),c=i%6;const h=c<5&&s[i+1]===ch;let len=1;while(h?(c+len<6&&s[i+len]===ch):(r+len<6&&s[i+len*6]===ch))len++;
    cars.push({id:ch,h,len,fix:h?r:c,pos:h?c:r});}cars.sort((a,b)=>a.id<b.id?-1:1);return cars;}
function grid(cars,p){const g=new Int8Array(36).fill(-1);for(let i=0;i<cars.length;i++){const c=cars[i];for(let k=0;k<c.len;k++)g[c.h?c.fix*6+p[i]+k:(p[i]+k)*6+c.fix]=i;}return g;}
const free=(cars,p,i,q)=>{const g=grid(cars,p),c=cars[i];if(q<0||q+c.len>6)return false;for(let k=0;k<c.len;k++){const v=g[c.h?c.fix*6+q+k:(q+k)*6+c.fix];if(v>=0&&v!==i)return false;}return true;};
function nexts(cars,p){const out=[];for(let i=0;i<cars.length;i++){for(let q=p[i]-1;q>=0&&free(cars,p,i,q);q--){const n=p.slice();n[i]=q;out.push([n,i,q]);}for(let q=p[i]+1;q+cars[i].len<=6&&free(cars,p,i,q);q++){const n=p.slice();n[i]=q;out.push([n,i,q]);}}return out;}
// 지금 상태에서 가장 짧은 풀이: [남은 수, 첫 수(차 번호, 갈 칸)]
function solve(cars,p){const k0=p.join("");const prev=new Map([[k0,null]]),q=[p];for(let i=0;i<q.length&&q.length<90000;i++){const s=q[i];if(s[0]===4){let k=s.join(""),n=0,first=null;while(prev.get(k)){const v=prev.get(k);first=[v[1],v[2]];k=v[0];n++;}return [n,first];}
    for(const [n,ci,cq] of nexts(cars,s)){const k=n.join("");if(!prev.has(k)){prev.set(k,[s.join(""),ci,cq]);q.push(n);}}}return null;}
const starsOf=(m,opt,hint)=>{let s=m<=opt+1?3:m<=opt*1.6+2?2:1;if(hint)s=Math.min(s,2);return s;};
const nextIdx=t=>{for(let i=0;i<LEVELS[t].length;i++)if(!D.done[t+i])return i;return 0;};
const cleared=t=>LEVELS[t].filter((_,i)=>D.done[t+i]).length;

function parkGame(tier,idx){const W=360,H=470,BX=30,BY=92,CS=50;let st=null;tier=LEVELS[tier]?tier:"easy";idx=clamp(idx|0,0,LEVELS[tier].length-1);
  const load=()=>{const [s,opt]=LEVELS[tier][idx];const cars=parse(s);st={cars,p:cars.map(c=>c.pos),opt,moves:0,sel:0,undo:[],hint:false,hintMv:null,over:false,out:0,clock:0,grab:null,last:-1,msg:pk(INTRO)};
    MG.tip(st.msg+" 차를 끌거나, 누른 뒤 방향키로 민다. 빨간 차를 오른쪽 출구로!");MG.sub(`${TIER[tier][0]} ${idx+1}/${LEVELS[tier].length}${D.done[tier+idx]?" "+"★".repeat(D.done[tier+idx]):""}`);};
  function slide(i,q,gesture){const from=st.p[i];let cur=from;const d=Math.sign(q-from);while(cur!==q&&free(st.cars,st.p.map((v,k)=>k===i?cur:v),i,cur+d))cur+=d;if(cur===from)return false;
    if(!gesture||gesture.fresh){st.undo.push([st.p.slice(),st.moves,st.last]);if(st.last!==i||!gesture){st.moves++;}else st.moves++;if(gesture)gesture.fresh=false;}
    st.p[i]=cur;st.last=i;st.hintMv=null;if(i===0&&cur===4)win();return true;}
  function win(){st.over=true;st.grab=null;D.plays++;const k=tier+idx,s=starsOf(st.moves,st.opt,st.hint),first=!D.done[k];if(!D.done[k]||s>D.done[k])D.done[k]=s;save();st.stars=s;st.result=pk(CLEAR);
    if(first)MG.xp(TIER[tier][1]+(s===3?5:0),"차 빼기");MG.title("이중주차 해결사");if(tier==="hard"&&s===3)MG.title("한 번에 빼는 사람");if(Object.keys(D.done).length>=24)MG.title("주차의 신");
    MG.tip(`${st.result} ${st.moves}수(최소 ${st.opt}수) ${"★".repeat(s)}${"☆".repeat(3-s)}`);MG.sub(`${TIER[tier][0]} ${cleared(tier)}/${LEVELS[tier].length} 해결`);MG.snd("badge");}
  const cellOf=(x,y)=>[Math.floor((x-BX)/CS),Math.floor((y-BY)/CS)];
  const g={id:"parking",title:"🅿️ 차 빼기 퍼즐",w:W,h:H,
   buttons:[["되돌리기",()=>{if(st.over||!st.undo.length)return;const [p,m,l]=st.undo.pop();st.p=p;st.moves=m;st.last=l;st.hintMv=null;MG.snd("click");}],
     ["힌트",()=>{if(st.over)return;const r=solve(st.cars,st.p);if(r&&r[1]){st.hint=true;st.hintMv=r[1];st.sel=r[1][0];MG.tip(`힌트: 반짝이는 차를 화살표 쪽으로. 남은 최소 ${r[0]}수. (힌트를 쓰면 별은 둘까지)`);MG.snd("click");}}],
     ["처음부터",()=>{load();MG.snd("click");}],["다음",()=>{idx=(idx+1)%LEVELS[tier].length;g.start();},true]],
   start(){load();},
   key(k,down){if(!down||st.over)return false;const c=st.cars[st.sel];const mv=d=>{const q=st.p[st.sel]+d;if(q>=0&&q+c.len<=6&&free(st.cars,st.p,st.sel,q)){st.undo.push([st.p.slice(),st.moves,st.last]);if(st.last!==st.sel||st.keyDir!==d)st.moves++;st.keyDir=d;st.p[st.sel]=q;st.last=st.sel;st.hintMv=null;if(st.sel===0&&q===4)win();MG.snd("click");}return true;};
     if(k==="Tab"){st.sel=(st.sel+1)%st.cars.length;return true;}
     if(k==="ArrowLeft"||k==="a"||k==="A")return c.h?mv(-1):true;if(k==="ArrowRight"||k==="d"||k==="D")return c.h?mv(1):true;
     if(k==="ArrowUp"||k==="w"||k==="W")return c.h?true:mv(-1);if(k==="ArrowDown"||k==="s"||k==="S")return c.h?true:mv(1);return false;},
   tap(x,y){if(st.over)return;const [cx,cy]=cellOf(x,y);if(cx<0||cx>5||cy<0||cy>5)return;const i=grid(st.cars,st.p)[cy*6+cx];if(i<0)return;st.sel=i;const c=st.cars[i];st.grab={i,off:(c.h?cx:cy)-st.p[i],fresh:true};st.keyDir=0;},
   drag(x,y){if(st.over||!st.grab)return;const c=st.cars[st.grab.i];const [cx,cy]=cellOf(x,y);const q=clamp((c.h?cx:cy)-st.grab.off,0,6-c.len);if(q!==st.p[st.grab.i]&&slide(st.grab.i,q,st.grab))MG.snd("click");},
   release(){st.grab=null;},
   // 테스트용: 차 i를 q칸으로 민다(한 수)
   move(i,q){return slide(i,q,null);},solve:()=>solve(st.cars,st.p),
   step(dt){st.clock+=dt;if(st.over)st.out=Math.min(1,st.out+dt*1.6);},
   draw(c){c.fillStyle="#2f3b42";c.fillRect(0,0,W,H);c.fillStyle="#fff";c.font="700 15px sans-serif";c.textAlign="left";c.fillText(`${TIER[tier][0]} ${idx+1}번`,14,26);c.textAlign="right";c.fillText(`${st.moves}수`,W-14,26);
     c.font="12px sans-serif";c.fillStyle="#b9c6cc";c.textAlign="left";c.fillText(`최소 ${st.opt}수로 풀린다`,14,46);c.textAlign="right";c.fillText(D.done[tier+idx]?"내 기록 "+"★".repeat(D.done[tier+idx]):"",W-14,46);
     c.fillStyle="#454f55";c.fillRect(BX-8,BY-8,6*CS+16,6*CS+16);c.fillStyle="#3a444a";c.fillRect(BX,BY,6*CS,6*CS);
     c.strokeStyle="rgba(255,255,255,.22)";c.lineWidth=1;for(let i=0;i<=6;i++){c.beginPath();c.moveTo(BX+i*CS+.5,BY);c.lineTo(BX+i*CS+.5,BY+6*CS);c.stroke();c.beginPath();c.moveTo(BX,BY+i*CS+.5);c.lineTo(BX+6*CS,BY+i*CS+.5);c.stroke();}
     // 출구
     c.fillStyle="#3a444a";c.fillRect(BX+6*CS,BY+2*CS+4,10,CS-8);c.fillStyle="#ffd84a";c.font="700 12px sans-serif";c.textAlign="left";c.fillText("출구",BX+6*CS-2,BY+2*CS-4);c.font="700 18px sans-serif";c.fillText("→",BX+6*CS+10,BY+2.5*CS+6);
     const rr2=(x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);};
     st.cars.forEach((car,i)=>{let px=car.h?st.p[i]:car.fix,py=car.h?car.fix:st.p[i];let x=BX+px*CS+4,y=BY+py*CS+4,w=(car.h?car.len:1)*CS-8,h=(car.h?1:car.len)*CS-8;if(i===0&&st.over)x+=st.out*150;
       c.fillStyle="rgba(0,0,0,.25)";rr2(x+2,y+3,w,h,9);c.fill();c.fillStyle=car.len===3?(i%2?"#e2b23a":"#f4f6f8"):COL[i%COL.length];if(i===0)c.fillStyle="#d9483b";rr2(x,y,w,h,9);c.fill();
       c.fillStyle="rgba(255,255,255,.35)";if(car.h){rr2(x+w*.58,y+5,w*.2,h-10,4);c.fill();rr2(x+w*.14,y+5,w*.12,h-10,4);c.fill();}else{rr2(x+5,y+h*.22,w-10,h*.2,4);c.fill();rr2(x+5,y+h*.74,w-10,h*.12,4);c.fill();}
       if(car.len===3&&!(i%2)){c.fillStyle="#3d7edb";if(car.h)c.fillRect(x+4,y+h-9,w-8,5);else c.fillRect(x+w-9,y+4,5,h-8);}
       if(i===0){c.fillStyle="#fff";c.font="700 12px sans-serif";c.textAlign="center";c.fillText("내 차",x+w/2-4,y+h/2+4);}
       if(i===st.sel&&!st.over){c.strokeStyle="#ffd84a";c.lineWidth=3;rr2(x-1,y-1,w+2,h+2,10);c.stroke();}
       if(st.hintMv&&st.hintMv[0]===i){const on=Math.sin(st.clock*8)>0;c.strokeStyle=on?"#7dffa0":"#ffd84a";c.lineWidth=4;rr2(x-2,y-2,w+4,h+4,11);c.stroke();const d=Math.sign(st.hintMv[1]-st.p[i]);c.fillStyle="#7dffa0";c.font="700 22px sans-serif";c.textAlign="center";c.fillText(car.h?(d>0?"▶":"◀"):(d>0?"▼":"▲"),x+w/2,y+h/2+8);}});
     c.fillStyle="#b9c6cc";c.font="12px sans-serif";c.textAlign="center";c.fillText("차는 놓인 방향으로만 움직인다. Tab으로 다른 차 고르기",W/2,BY+6*CS+30);
     if(st.over)MG.banner(c,W,`탈출! ${"★".repeat(st.stars)}${"☆".repeat(3-st.stars)}`,`${st.moves}수, 최소 ${st.opt}수`);},
   get state(){return st;},get tier(){return tier;},get idx(){return idx;}};
  return g;}

/* ── 주차장: 팻말과 E ── */
let LOTS=[],lotT=0;
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const areaOf=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return Math.abs(a)/2;};
function buildLots(){try{const A=(G.D&&G.D.a)||[];for(const a of A){if(a.t!=="parking"||!a.p||a.p.length<3)continue;const ar=areaOf(a.p);if(ar<120)continue;const c=cen(a.p);try{if(G.buildingAt&&G.buildingAt(c[0],c[1],0))continue;}catch(_){}
      const r=clamp(Math.sqrt(ar/Math.PI),12,28);let tag=null;try{if(G.makeLabel){tag=G.makeLabel("🅿️ 차 빼기 퍼즐");tag.scale.multiplyScalar(.5);tag.position.set(c[0],G.hAt(c[0],c[1])+6,c[1]);tag.visible=false;G.scene.add(tag);window.Labels&&Labels.register("landmark",tag);}}catch(_){}
      LOTS.push({c,r,tag});}}catch(e){console.warn("Parking lots",e);}}
function nearLot(){if(!G||!R||!R.started)return null;const P=G.P;if(P.inside||P.riding)return null;for(const l of LOTS)if(Math.hypot(P.x-l.c[0],P.z-l.c[1])<l.r)return l;return null;}
function frame(rdt){lotT-=rdt||.016;if(lotT>0)return;lotT=.5;const P=G.P;for(const l of LOTS)if(l.tag)l.tag.visible=!P.inside&&Math.hypot(P.x-l.c[0],P.z-l.c[1])<150;}
function menu(){const row=t=>`<div class="row"><span>${TIER[t][0]}</span><span>${cleared(t)} / ${LEVELS[t].length} 해결</span></div>`;
  G.cardOpen("🅿️ 차 빼기 퍼즐","주차장",`<p>내 차가 맨 안쪽에 갇혔다. 앞을 막은 차들은 이중주차라 기어가 중립이다. 하나씩 밀어서 길을 내고 빨간 차를 출구로 빼자.</p>${row("easy")}${row("mid")}${row("hard")}<p class="note">차는 놓인 방향으로만 움직인다. 적게 밀수록 별이 많다.</p>`);
  for(const t of ["easy","mid","hard"])G.act(`${TIER[t][0]} ${nextIdx(t)+1}번 풀기`,()=>{G.closeCard();MG.open(parkGame(t,nextIdx(t)));},t==="easy");G.act("다음에",G.closeCard);}
function boot(){X=window.RPGX;G=window.__g;MG=window.MiniGames;if(!X||!G||!MG||!MG.register||!MG.open||!window.RPG||!window.RPG._||!G.scene||!G.P){setTimeout(boot,260);return;}
  R=window.__rpg;buildLots();
  const bf=X.frame,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame(a[0]);}catch(_){}return r;};
  X.interact=(...a)=>{const r=bi?bi(...a):undefined;if(r===true)return r;try{if(nearLot()&&document.getElementById("card").hidden){menu();return true;}}catch(_){}return r;};
  X.hint=(h,...a)=>{const r=bh?bh(h,...a):undefined;try{if(r===undefined&&!h&&nearLot())return "<kbd>E</kbd> 차 빼기 퍼즐";}catch(_){}return r;};
  MG.register({id:"parking",icon:"🅿️",name:"차 빼기 퍼즐",where:"캠퍼스 주차장 (팻말 근처에서 E)",best:()=>{const n=Object.keys(D.done).length;return n?`${n} / 24 해결`:"";}});
  try{X._more.TITLES.push(["park_1","이중주차 해결사",()=>Object.keys(D.done).length>=1,"차 빼기 퍼즐 하나 풀기"],["park_all","주차의 신",()=>Object.keys(D.done).length>=24,"차 빼기 퍼즐 24개 모두 풀기"]);}catch(_){}
  ready=true;window.ParkingPuzzle={D,LEVELS,parse,solve,starsOf,parkGame,menu,nearLot,get lots(){return LOTS;},get ready(){return ready;}};}
boot();
})();
