/* 관악 사진 콘테스트 (photocontest.js) — window.PhotoContest
   tour.js 사진첩을 넓히는 주간 사진 공모전. play-kit.js 다음, tour.js 뒤에 붙는다.
   - 주제 18개 중 주마다 셋(노을 속 정문, 고양이와 셀카, 비 오는 자하연, 중앙도서관 야경, 점심 학생회관 인파 등).
   - 찍는 법: 콘테스트 카드의 '출품작 찍기'(카드를 닫고 지금 화면을 평가) 또는 관악 여행 사진 모드(P)에서 셔터(Enter, C)를 누를 때 함께 평가.
   - 점수 100점: 주제 조건(장소, 시간대, 날씨, 계절, 피사체) 40, 구도(피사체가 화면 삼등분 교차점에 가까울수록) 25, 피사체 크기(거리) 15, 빛(해 질 녘, 해 뜰 녘, 밤 주제는 밤) 10, 덤(고양이 여럿, 사람 많음 등) 10.
   - 주제마다 최고 점수와 작은 사진(Tour.renderView)을 남긴다. 주간 합계를 가상 사진 동아리 기록과 비교해 주가 바뀌면 순위 상금.
   - 성장: 사진가 레벨(출품할수록), 레벨마다 심사 보너스(구도 판정 여유), 지난 주제 명예의 벽(주마다 최고작 하나).
   - 하루 상한: Balance "photo"(XP 160, 돈 25,000), 한 주제 하루 출품 5번까지 기록.
   - 점수: photo_score(한 장 최고), photo_week(주간 합계). 저장 gwanak-photocontest-v1 + RPGSave ext.photocontest.
   API: window.PhotoContest = {open, THEMES, themes(w), score(theme,ctx), gather(), shoot(), S, payWeek()} */
(function(){
"use strict";
if(window.PhotoContest)return;
const K=window.PlayKit;if(!K){console.warn("photocontest.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
K.cap("photo",{label:L("사진 콘테스트","Photo contest"),xp:160,money:25000,rep:6,free:4});
/* lm 명소(tour.js POS id), h 시간대, rain, se 계절, cat 고양이, crowd 사람 수, bus 셔틀, alt 해발, night, light 빛 보너스 시간 */
const THEMES=[
 {id:"sunset_gate",n:L("노을 속 정문","Main gate at sunset"),lm:"gate",h:[17,19.6],light:"gold",d:L("해 질 녘 '샤' 정문을 화면에.","The 'Sha' gate in the evening glow.")},
 {id:"cat_selfie",n:L("고양이와 셀카","Selfie with a cat"),cat:1,near:6,d:L("캠퍼스 고양이 바로 옆에서, 고양이가 화면에 보이게.","Right next to a campus cat, with the cat in frame.")},
 {id:"rain_jaha",n:L("비 오는 자하연","Jahayeon in the rain"),lm:"jaha",rain:1,d:L("빗방울 떨어지는 자하연.","Raindrops falling on Jahayeon.")},
 {id:"lib_night",n:L("중앙도서관 야경","Central Library at night"),lm:"lib",h:[20,4],night:1,d:L("불 켜진 중앙도서관.","The Central Library, lights on.")},
 {id:"lunch_crowd",n:L("점심의 학생회관","Student Center at lunch"),lm:"su",h:[11.5,13.5],crowd:5,d:L("밥 먹으러 몰려든 사람들과 학생회관.","The Student Center and the lunch rush.")},
 {id:"shuttle",n:L("셔틀과 함께","With the shuttle"),bus:1,d:L("달리는 셔틀버스를 화면에.","A moving shuttle bus in frame.")},
 {id:"hill_view",n:L("언덕 위에서","From the top of the hill"),alt:150,d:L("해발 150m 넘는 곳에서 캠퍼스를 내려다보며.","Looking down from above 150 m.")},
 {id:"dawn_stadium",n:L("새벽 대운동장","Stadium at dawn"),lm:"stadium",h:[5,7.5],light:"dawn",d:L("아무도 없는 새벽의 트랙.","The empty track at dawn.")},
 {id:"spring_jaha",n:L("봄날의 자하연","Jahayeon in spring"),lm:"jaha",se:"spring",d:L("봄 햇살 아래 자하연.","Jahayeon under spring sun.")},
 {id:"autumn_budle",n:L("가을 버들골","Beodeulgol in autumn"),lm:"budle",se:"autumn",d:L("단풍 든 버들골 잔디.","The Beodeulgol lawn in autumn colors.")},
 {id:"winter_acro",n:L("겨울 아크로폴리스","Acropolis in winter"),lm:"acro",se:"winter",d:L("찬바람 부는 아크로폴리스 광장.","The windy Acropolis plaza in winter.")},
 {id:"fall_falls",n:L("공대폭포 물소리","The engineering waterfall"),lm:"fall",d:L("공대폭포 석축과 물줄기.","The stone banks and stream of the engineering falls.")},
 {id:"kyu_noon",n:L("한낮의 규장각","Kyujanggak at noon"),lm:"kyu",h:[11,15],d:L("햇빛 쨍한 규장각.","Kyujanggak in bright midday sun.")},
 {id:"moa",n:L("미술관 앞에서","In front of MoA"),lm:"moa",h:[9,18],d:L("미술관 MoA의 독특한 건물.","The distinctive MoA building.")},
 {id:"night_301",n:L("301동의 밤","Bldg 301 at night"),lm:"b301",h:[22,4],night:1,d:L("밤에도 불이 꺼지지 않는 301동.","Bldg 301, lights on all night.")},
 {id:"dorm_morning",n:L("관악사의 아침","Gwanak dorm morning"),lm:"dorm",h:[6.5,9],light:"dawn",d:L("등교 준비하는 관악사.","The dorms getting ready for class.")},
 {id:"two_cats",n:L("고양이 둘","Two cats"),cat:2,d:L("고양이 두 마리를 한 화면에.","Two cats in one shot.")},
 {id:"nocheon",n:L("노천강당 계단","Open-air theater steps"),lm:"nocheon",d:L("노천강당 돌계단을 담아요.","Capture the open-air theater's stone steps.")},
 {id:"roe_deer",n:L("관악산 노루","Gwanaksan roe deer"),roe:1,d:L("새벽이나 해 질 녘 산길에서 노루를 화면에. 뛰면 달아나요.","A roe deer in frame on a mountain trail at dawn or dusk. Run and it bolts.")}];
const TBY={};for(const t of THEMES)TBY[t.id]=t;
const RIVALS=[L("사진 동아리 회장","Photo club president"),L("미대 영상 전공","Fine arts film major"),L("필름 카메라 든 새내기","Freshman with a film camera"),L("천문대 야간 촬영팀","Observatory night crew")];
const ST=K.store("photocontest",()=>({v:1,xp:0,wk:{w:-1,best:{},img:{},paid:-1},hall:[],shots:0,top:0,day:-1,dn:{},last:null}));
const S=()=>ST.S;const week=()=>Math.floor(K.day()/7);
const lv=()=>{let x=S().xp,l=1,need=60;while(x>=need&&l<10){x-=need;l++;need=Math.round(need*1.4);}return {lv:l,cur:x,need};};
const hr=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233)*43758.5453;return x-Math.floor(x);};
function themes(w){w=w==null?week():w;const out=[],used=new Set();for(let k=0;k<3;k++){let j=Math.floor(hr(w,k+1)*THEMES.length);while(used.has(j))j=(j+1)%THEMES.length;used.add(j);out.push(THEMES[j]);}
  if(w===week()){const se=K.season();for(let i=0;i<3;i++)if(out[i].se&&out[i].se!==se){const alt=THEMES.find(t=>!t.se&&!out.includes(t));if(alt)out[i]=alt;}}return out;}
function rivals(w){const th=themes(w);return RIVALS.slice(0,3).map((n,i)=>({n,p:th.reduce((a,t,k)=>a+Math.round(52+hr(w*3+k,i+5)*38),0)})).sort((a,b)=>b.p-a.p);}
function rollWeek(){const s=S();if(s.wk.w!==week()){if(s.wk.w===week()-1&&Object.keys(s.wk.best).length)s.last={w:s.wk.w,best:s.wk.best,img:s.wk.img};s.wk={w:week(),best:{},img:{},paid:s.wk.paid};ST.save();}if(s.day!==K.day()){s.day=K.day();s.dn={};ST.save();}}
const hourIn=(h,r)=>r[0]<r[1]?h>=r[0]&&h<r[1]:(h>=r[0]||h<r[1]);

/* ── 점수(순수 함수): ctx = {hour, rain, season, alt, subj:{lmId:{ndc:[x,y],d}}, cats:[{ndc,d,near}], npcs, bus:{ndc,d}|null, slack} ── */
function score(t,ctx){const notes=[];let cond=true,sub=null;
  if(t.h&&!hourIn(ctx.hour,t.h)){cond=false;notes.push(L("시간대가 안 맞아요","Wrong time of day"));}
  if(t.rain&&!ctx.rain){cond=false;notes.push(L("비가 와야 해요","Needs rain"));}
  if(t.se&&ctx.season!==t.se){cond=false;notes.push(L("계절이 달라요","Wrong season"));}
  if(t.alt&&(ctx.alt||0)<t.alt){cond=false;notes.push(L("더 높이 올라가요","Climb higher"));}
  if(t.lm){sub=ctx.subj&&ctx.subj[t.lm];if(!sub){cond=false;notes.push(L("주제 장소가 화면에 없어요","The subject isn't in frame"));}}
  if(t.cat){const cs=(ctx.cats||[]).filter(c=>!t.near||c.d<t.near+4);if(cs.length<t.cat){cond=false;notes.push(L("고양이가 화면에 모자라요","Not enough cats in frame"));}else sub=cs.sort((a,b)=>a.d-b.d)[0];}
  if(t.roe){const rs=(ctx.roes||[]).slice().sort((a,b)=>a.d-b.d);sub=rs[0]||null;if(!sub){cond=false;notes.push(L("노루가 화면에 없어요","No roe deer in frame"));}}
  if(t.bus){sub=ctx.bus;if(!sub){cond=false;notes.push(L("셔틀이 화면에 없어요","No shuttle in frame"));}}
  if(t.crowd&&(ctx.npcs||0)<t.crowd){cond=false;notes.push(L("사람이 더 있어야 해요","Needs more people"));}
  if(!cond)return {total:Math.min(15,5+Math.round((ctx.npcs||0))),cond:false,notes,parts:{}};
  const sl=ctx.slack||0;let comp=12;if(sub&&sub.ndc){const pts=[[-1/3,-1/3],[1/3,-1/3],[-1/3,1/3],[1/3,1/3]];const dmin=Math.min(...pts.map(p=>Math.hypot(sub.ndc[0]-p[0],sub.ndc[1]-p[1])));comp=Math.round(25*Math.max(0,1-Math.max(0,dmin-sl)/0.6));
    if(Math.hypot(sub.ndc[0],sub.ndc[1])<0.12)comp=Math.max(comp,14);}
  let size=8;if(sub&&sub.d!=null){const ideal=t.cat?3:t.roe?10:t.bus?25:t.lm?45:30;size=Math.round(15*Math.max(0,1-Math.abs(Math.log((sub.d+1)/(ideal+1)))/1.6));}
  const h=ctx.hour;let light=4;if(t.night)light=(h>=20||h<4)?10:3;else if((h>=17&&h<19.6)||(h>=5.5&&h<7.5))light=10;else if(h>=10&&h<15)light=6;
  let extra=0;if(t.cat)extra=Math.min(10,((ctx.cats||[]).length-t.cat)*5+4);else if(t.crowd)extra=Math.min(10,(ctx.npcs-t.crowd)*2+3);else if(t.roe)extra=Math.min(10,4+((ctx.roes||[]).length-1)*3+((ctx.roes||[]).some(r=>r.white)?6:0));else extra=Math.min(10,(ctx.npcs||0)>=2?6:3+(ctx.rain&&!t.rain?3:0));
  const total=Math.min(100,40+comp+size+light+extra);return {total,cond:true,notes,parts:{cond:40,comp,size,light,extra}};}

/* ── 지금 화면에서 ctx 모으기 ── */
function gather(){const g=K.G(),TH=window.THREE;if(!g||!TH||!g.camera)return null;const cam=g.camera;const v=new TH.Vector3();
  const proj=(x,y,z,maxD)=>{v.set(x,y,z);const d=v.distanceTo(cam.position);if(maxD&&d>maxD)return null;v.project(cam);if(v.z>=1||Math.abs(v.x)>0.95||Math.abs(v.y)>0.95)return null;return {ndc:[v.x,v.y],d};};
  const P=g.P,subj={},POS=T(()=>Tour.POS,{})||{};
  for(const t of themes())if(t.lm&&POS[t.lm]){const q=POS[t.lm];const y=q.b?(q.b.ground+Math.min(q.b.H*0.5,12)):T(()=>g.hAt(q.c[0],q.c[1]),0)+2;const r=proj(q.c[0],y,q.c[1],260);if(r&&Math.hypot(P.x-q.c[0],P.z-q.c[1])<220)subj[t.lm]=r;}
  const cats=[];for(const c of g.CATS||[]){const r=proj(c.x,T(()=>g.hAt(c.x,c.z),0)+0.4,c.z,30);if(r){r.d=Math.hypot(c.x-P.x,c.z-P.z);cats.push(r);}}
  let npcs=0;for(const n of g.npcs||[])if(n.vis&&Math.hypot(n.x-P.x,n.z-P.z)<45&&proj(n.x,T(()=>g.hAt(n.x,n.z),0)+1,n.z))npcs++;
  const roes=[];try{for(const d of Critters.roe.visible()){const r=proj(d.x,T(()=>g.hAt(d.x,d.z),0)+0.7,d.z,60);if(r){r.d=Math.hypot(d.x-P.x,d.z-P.z);r.white=!!d.white;roes.push(r);}}}catch(_){}
  let bus=null;for(const b of g.buses||[]){const r=proj(b.x,T(()=>g.hAt(b.x,b.z),0)+1.5,b.z,80);if(r){bus=r;break;}}
  return {hour:K.hour(),rain:K.rain(),season:T(()=>Tour.realSeason(),K.season())||K.season(),alt:T(()=>g.hAt(P.x,P.z)+g.BASE,0),subj,cats,roes,npcs,bus,slack:lv().lv*0.015};}

/* ── 출품 ── */
function submit(ctx,img){rollWeek();const s=S();if(!ctx)return null;const out=[];
  for(const t of themes()){s.dn[t.id]=s.dn[t.id]||0;const r=score(t,ctx);out.push({t,r});}
  const best=out.sort((a,b)=>b.r.total-a.r.total)[0];const t=best.t,r=best.r;s.shots++;s.xp+=r.cond?10:3;
  let rec=false;if(r.cond&&s.dn[t.id]<5){s.dn[t.id]++;if(r.total>(s.wk.best[t.id]||0)){s.wk.best[t.id]=r.total;if(img)s.wk.img[t.id]=img;rec=true;}}
  if(r.total>s.top)s.top=r.total;ST.save();
  let got=null;if(r.cond)got=K.grant("photo","photo:"+t.id,{xp:Math.round(r.total/5),why:L("사진 콘테스트","Photo contest")});
  if(r.cond){K.score("photo_score",r.total,{better:"high",unit:L("점"," pts")});K.score("photo_week",wkTotal(),{better:"high",unit:L("점"," pts")});}
  return {t,r,rec,got};}
const wkTotal=()=>{const s=S();return themes().reduce((a,t)=>a+(s.wk.best[t.id]||0),0);};
function thumb(){const cv=T(()=>Tour.renderView({w:240,h:150}),null);if(!cv)return null;try{return cv.toDataURL("image/jpeg",0.6);}catch(_){return null;}}
function shoot(o){o=o||{};const g=K.G();if(!g)return null;const ctx=gather();if(!ctx){K.toast(L("📷 지금은 찍을 수 없어요","📷 Can't shoot right now"));return null;}
  const res=submit(ctx,o.noImg?null:thumb());if(!res)return null;const {t,r,rec,got}=res;K.snd(r.cond?(r.total>=80?"levelup":"good"):"click");
  if(o.quiet){K.toast(r.cond?L("📷 콘테스트 '{s}' {#}점{s}","📷 Contest '{s}' {#} pts{s}",t.n,r.total,rec?" 🏅":""):L("📷 이번 주 주제와는 거리가 멀어요","📷 Not close to this week's themes"));return res;}
  K.card("📷 "+L("심사 결과","Judging"),t.n,`<div style="text-align:center"><div style="font-size:40px;font-weight:bold">${r.total}</div>${rec?`<p>🏅 ${E(L("이번 주 이 주제 최고작!","Your best for this theme this week!"))}</p>`:""}
    ${r.cond?`<p class="note">${E(L("주제 {#}, 구도 {#}, 크기 {#}, 빛 {#}, 덤 {#}","Theme {#}, composition {#}, size {#}, light {#}, extra {#}",r.parts.cond,r.parts.comp,r.parts.size,r.parts.light,r.parts.extra))}</p>`:`<p class="note">${r.notes.map(E).join(", ")}</p>`}
    ${got&&K.gotTxt(got)?`<p>${E(K.gotTxt(got))}</p>`:""}<p class="note">${E(L("구도 팁: 피사체를 화면 한가운데보다 삼등분 선이 만나는 곳에.","Tip: put the subject where the thirds lines cross, not dead center."))}</p></div>`);
  K.act(L("콘테스트","Contest"),()=>open(),true);K.act(L("닫기","Close"),()=>g.closeCard());return res;}

function payWeek(){const s=S();rollWeek();const l=s.last;if(!l||s.wk.paid===l.w)return null;const th=themes(l.w);const mine=th.reduce((a,t)=>a+(l.best[t.id]||0),0);if(!mine){s.wk.paid=l.w;ST.save();return null;}
  const rank=1+rivals(l.w).filter(r=>r.p>mine).length;s.wk.paid=l.w;const bt=th.slice().sort((a,b)=>(l.best[b.id]||0)-(l.best[a.id]||0))[0];
  s.hall.unshift({w:l.w,t:bt.id,p:l.best[bt.id]||0,img:l.img&&l.img[bt.id]||null,rank});s.hall=s.hall.slice(0,6);ST.save();
  const r=K.grant("photo","photo:week",{money:[0,25000,15000,9000,4000][rank],xp:50-rank*8,rep:rank===1?3:1,why:L("주간 사진 콘테스트","Weekly photo contest")});
  K.toast(L("📷 지난주 사진 콘테스트 {#}위! {s}","📷 Last week's photo contest: rank {#}! {s}",rank,K.gotTxt(r)));return rank;}

function open(tab){const g=K.G();if(!g)return;rollWeek();payWeek();tab=tab||"week";const s=S(),l=lv(),th=themes(),rv=rivals(),tot=wkTotal(),rank=1+rv.filter(r=>r.p>tot).length;
  const tabs=[["week",L("이번 주","This week")],["hall",L("명예의 벽","Hall of fame")]];
  const nav=`<div style="display:flex;gap:4px;margin-bottom:6px">${tabs.map(([k,n])=>`<button type="button" data-pc="${k}" ${k===tab?'class="pri"':""} style="flex:1">${E(n)}</button>`).join("")}</div>`;
  let body="";if(tab==="week"){body=`<p>${E(L("사진가 레벨 {#}","Photographer level {#}",l.lv))} <small class="note">(${l.cur}/${l.need})</small>, ${E(L("이번 주 합계 {#}점, 지금 {#}위","Week total {#}, rank {#}",tot,rank))}</p>
    ${th.map(t=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0;display:flex;gap:8px;align-items:center">${s.wk.img[t.id]?`<img src="${s.wk.img[t.id]}" alt="" style="width:80px;height:50px;object-fit:cover;border-radius:6px">`:`<div style="width:80px;height:50px;border-radius:6px;background:#2a2f37;text-align:center;line-height:50px">📷</div>`}
      <div><b>${E(t.n)}</b> <small class="note">${s.wk.best[t.id]?E(L("최고 {#}점","best {#}",s.wk.best[t.id])):"-"}</small><br><small>${E(t.d)}</small></div></div>`).join("")}
    <p class="note">${E(L("경쟁","Rivals"))}: ${rv.map(r=>E(r.n)+" "+r.p).join(", ")}</p>
    <p class="note">${E(L("'출품작 찍기'를 누르면 카드가 닫히고 지금 화면을 심사해요. 관악 여행 사진 모드(P)에서 찍어도 함께 심사돼요. 주가 바뀌면 순위대로 상금(1위 2만 5천 원).","'Shoot entry' closes this card and judges the current view. Shots in the travel photo mode (P) are judged too. Prizes by rank when the week ends (1st: 25,000 won)."))}</p>`;}
  else body=s.hall.length?s.hall.map(h=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0;display:flex;gap:8px;align-items:center">${h.img?`<img src="${h.img}" alt="" style="width:96px;height:60px;object-fit:cover;border-radius:6px">`:""}<div><b>${E(TBY[h.t]?TBY[h.t].n:"")}</b><br><small class="note">${E(L("{#}점, {#}위","{#} pts, rank {#}",h.p,h.rank))}</small></div></div>`).join(""):`<p class="note">${E(L("주가 끝나면 그 주 최고작이 여기에 걸려요.","Each week's best shot hangs here after the week ends."))}</p>`;
  K.card("📷 "+L("관악 사진 콘테스트","Gwanak Photo Contest"),L("주간 주제 셋","Three weekly themes"),nav+body);
  $("cbody").querySelectorAll("[data-pc]").forEach(b=>b.onclick=()=>open(b.dataset.pc));
  K.act("📸 "+L("출품작 찍기","Shoot entry"),()=>{g.closeCard();setTimeout(()=>shoot(),350);},true);K.act(L("닫기","Close"),()=>g.closeCard());}

/* 관악 여행 사진 모드 셔터와 함께 심사 */
addEventListener("keydown",e=>{if(!document.body.classList.contains("tour-photo"))return;const k=(e.key||"").toLowerCase();if(e.key==="Enter"||k==="c")setTimeout(()=>{try{shoot({quiet:true});}catch(_){}},60);});
K.ready(()=>{K.entry("photocontest",{icon:"📷",label:L("사진 콘테스트","Photo Contest"),sub:L("주간 주제 셋, 구도 점수, 명예의 벽","Three weekly themes, composition scores, hall of fame"),fn:()=>open()});});
window.PhotoContest={open,THEMES,themes,rivals,score,gather,submit,shoot,payWeek,get S(){return S();},lv,wkTotal};
})();
