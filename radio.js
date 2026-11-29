/* 관악 캠퍼스 라디오 (radio.js) — window.Radio
   학생 방송국이 하루 종일 트는 가상 학내 방송. play-kit.js 다음에 붙는다.
   - 듣기: 켜 두면 화면 왼쪽 아래 작은 자막으로 시간대별 방송(아침 등굣길, 점심 신청곡, 오후 공부, 저녁, 심야, 새벽 정파)이 35초마다 한 줄씩.
     멘트에 게임 상태가 들어간다: 비, 요일, 축제(festival-days), 이번 주 월척 대상(fishing), 학식 납품 주문(farm), 체육대회 선두(sportsday), 금토 정기 공연(ensemble).
     '다음 곡' 멘트에 audio.js 배경 음악을 다음 곡으로 넘긴다(__audio.next).
   - 사연 보내기: 종류 5가지(고민, 고마움, 익명 고백, 자랑, 찾습니다) × 문구 3개와 닉네임을 골라 보내면, 다음 해당 시간대 방송에서 읽힐 수 있다(확률은 DJ 인기와 사연 종류).
     읽히면 인맥과 방송국 상품(학식 쿠폰), 사연 수첩에 남는다. 하루 2통.
   - 객원 DJ: 학생회관 안에서 하루 한 번 생방송 진행 미니게임(오프닝 멘트, 곡 넘기기 타이밍, 청취자 전화 응대, 광고 읽기, 클로징 6단계). 청취율이 쌓여 DJ 레벨, 프로그램(점심, 저녁, 심야) 해금.
   - 하루 상한: Balance "radio"(XP 160, 돈 15,000, 인맥 8). 저장 gwanak-radio-v1 + RPGSave ext.radio. 점수 radio_rating(생방송 최고 청취율 %).
   - 자동 테스트(navigator.webdriver)에서는 자막을 띄우지 않는다.
   API: window.Radio = {open, on(), toggle(v), seg(h), line(), send(cat,i,nick), air(), live(prog), finishLive(prog,pts), S} */
(function(){
"use strict";
if(window.Radio)return;
const K=window.PlayKit;if(!K){console.warn("radio.js: play-kit.js가 먼저 필요");return;}
const {L,E,T}=K;const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver;
K.cap("radio",{label:L("라디오","Radio"),xp:160,money:15000,rep:8,free:3});
const SEG=[{id:"dawn",a:2,b:7,n:L("정파","Off air")},{id:"morning",a:7,b:11,n:L("등굣길 라디오","Commute Radio")},{id:"lunch",a:11,b:14,n:L("점심 신청곡","Lunch Requests")},
 {id:"after",a:14,b:18,n:L("오후의 공부 친구","Afternoon Study Buddy")},{id:"evening",a:18,b:22,n:L("저녁 노을 방송","Sunset Hour")},{id:"night",a:22,b:26,n:L("심야 관악","Late Night Gwanak")}];
function seg(h){h=h==null?K.hour():h;if(h<2)h+=24;return SEG.find(s=>h>=s.a&&h<s.b)||SEG[0];}
const DAYN=[L("월요일","Monday"),L("화요일","Tuesday"),L("수요일","Wednesday"),L("목요일","Thursday"),L("금요일","Friday"),L("토요일","Saturday"),L("일요일","Sunday")];
/* 시간대별 고정 멘트 */
const LINES={
 morning:[L("좋은 아침, 관악! 정문에서 301동까지 걷는 분들, 오늘도 다리에 박수.","Good morning, Gwanak! Everyone walking from the main gate to Bldg 301, give your legs a hand."),
  L("셔틀 줄이 길다는 제보가 들어왔어요. 오늘은 한 대 보내고 타는 여유를.","Reports say the shuttle line is long. Maybe let one go by today."),
  L("1교시 듣는 분들 존경합니다. 커피는 마셨나요?","Respect to everyone in first period. Had your coffee yet?"),
  L("자하연 오리들은 벌써 출근했습니다. 우리도 힘내요.","The Jahayeon ducks have already clocked in. Let's go too.")],
 lunch:[L("점심시간입니다. 학생회관 줄이 무섭다면 조금 늦게 가는 것도 전략.","Lunchtime. If the Student Center line is scary, going a bit late is a strategy."),
  L("신청곡 사연이 쌓였어요. 경영대 앞 벤치에서 보내 주신 분, 잘 받았어요.","Requests are piling up. To the one writing from the bench by the business school, got it."),
  L("오늘의 학식 한 줄 평: '국물이 진심이었다.' 감사합니다.","Today's one-line cafeteria review: 'The broth was sincere.' Thank you.")],
 after:[L("오후 두 시, 졸음이 오는 시간. 창문 한 번 열고 기지개.","2 pm, the sleepy hour. Open a window and stretch."),
  L("중앙도서관에 계신 분들, 소리 줄이고 들어 주셔서 고마워요.","To everyone in the Central Library, thanks for listening on low volume."),
  L("과제 마감이 오늘인 분? 지금 이 방송 끄고 하세요. 진심입니다.","Assignment due today? Turn this off and get to it. I mean it.")],
 evening:[L("노을이 관악산에 걸렸어요. 잠깐 고개 들어 보세요.","The sunset is resting on Gwanaksan. Look up for a second."),
  L("동아리방 불이 하나둘 켜지는 시간. 오늘 합주는 몇 시에 끝날까요.","Club room lights are flickering on. When will tonight's jam end?"),
  L("저녁 먹었어요? 녹두거리 쪽으로 가는 분들 많더라고요.","Had dinner? Lots of people heading toward Nokdu Street.")],
 night:[L("심야 관악입니다. 아직 301동 불이 켜져 있네요. 다들 무사하길.","This is Late Night Gwanak. Bldg 301 lights are still on. Stay safe, everyone."),
  L("잠 못 드는 분들께 조용한 곡 하나. 내일은 오늘보다 덜 피곤하길.","A quiet one for the sleepless. May tomorrow be less tiring than today."),
  L("기숙사 가는 오르막, 천천히 올라가요. 별도 좀 보고요.","Take the dorm hill slowly. Look at some stars on the way.")],
 dawn:[L("지금은 방송 시간이 아닙니다. 지지직...","We're off air right now. Static..."),L("(희미한 잡음 사이로 누군가 코 고는 소리)","(Faint static, and someone snoring)")]};
const NEXT=[L("자, 다음 곡 갑니다.","Alright, next song."),L("분위기 바꿔서 한 곡 이어 갈게요.","Switching the mood with the next track."),L("이 곡은 사연 주신 분께.","This one goes out to whoever wrote in.")];
/* 게임 상태로 만드는 멘트 */
function dynLines(){const out=[],g=K.G();if(!g)return out;
  if(K.rain())out.push(L("밖에 비가 와요. 우산 없는 분, 학생회관에서 잠깐 쉬어 가요.","It's raining. No umbrella? Wait it out at the Student Center."));
  out.push(L("오늘은 {s}. 남은 하루도 잘 부탁해요.","It's {s}. Let's make the rest of it count.",DAYN[T(()=>g.wday(),0)]));
  const f=T(()=>Festival.active(),null);if(f&&f.n)out.push(L("지금 캠퍼스는 {s} 기간! 축제장에 들러 보세요.","{s} is on right now! Swing by the festival grounds.",f.n));
  const w=T(()=>Fishing.weekly(),null);if(w&&w.t)out.push(L("낚시 동호회 소식, 이번 주 월척 대회 대상은 {s}이랍니다.","Angling club news: this week's big catch target is {s}.",w.t.n));
  const od=T(()=>Farm.orders(),null);if(od&&od[0])out.push(L("학생회관 식당이 이번 주 텃밭 {s}을(를) 찾는대요. 농생대 텃밭 가꾸는 분들 주목.","The Student Center cafeteria wants garden {s} this week. Gardeners, take note.",Farm.CROPS[od[0].id].n));
  const tb=T(()=>SportsDay.table(),null);if(tb&&tb[0])out.push(L("체육대회 중간 순위, 지금 선두는 {s}!","Sports day standings: {s} is in the lead!",tb[0].n));
  if(T(()=>Ensemble.concertOpen(),false))out.push(L("음대 합주실 정기 공연 시간이에요. 박수 칠 준비!","It's concert time at the music practice rooms. Get ready to clap!"));
  return out;}

/* ── 사연 ── */
const CATS={worry:{n:L("고민","Worry"),ic:"😮‍💨",t:[L("조모임에서 저만 열심히 하는 것 같아요. 어떻게 말을 꺼내야 할까요.","I feel like I'm the only one working in my group project. How do I bring it up?"),
  L("전공이 저랑 안 맞는 것 같아요. 다들 이런 고민 한 번쯤 하나요?","I don't think my major suits me. Does everyone wonder this at some point?"),L("기숙사 룸메이트 알람이 너무 길어요.","My roommate's alarm goes on forever.")]},
 thanks:{n:L("고마움","Thanks"),ic:"🙏",t:[L("비 오는 날 우산 씌워 주신 분, 덕분에 수업에 안 늦었어요.","To whoever shared their umbrella in the rain, thanks to you I wasn't late."),
  L("중도에서 제 노트북 지켜 주신 옆자리 분, 감사합니다.","To the person next to me at the library who watched my laptop, thank you."),L("학식 아주머니, 늘 밥 많이 주셔서 고맙습니다.","To the cafeteria staff, thanks for the generous portions.")]},
 secret:{n:L("익명 고백","Anonymous crush"),ic:"💌",t:[L("화요일 3교시 맨 앞줄 초록 가방 님, 필기가 너무 깔끔해서 반했어요.","Green backpack, front row, Tuesday 3rd period: your notes are so neat I'm smitten."),
  L("자하연에서 오리 사진 찍던 분, 저도 그 오리 좋아해요.","To the one photographing ducks at Jahayeon: I like that duck too."),L("동방 앞에서 기타 치던 분, 그 곡 제목이 궁금해요.","To whoever played guitar outside the club room: what was that song?")]},
 brag:{n:L("자랑","Brag"),ic:"🎉",t:[L("오늘 301동 언덕을 한 번도 안 쉬고 올라갔습니다!","I climbed the Bldg 301 hill today without stopping once!"),
  L("드디어 수강 신청 성공했어요. 원하던 과목 전부!","Finally nailed course registration. Every class I wanted!"),L("자하연에서 황금 잉어를 봤어요. 시험 잘 볼 것 같아요.","I saw a golden koi at Jahayeon. I'm going to ace my exam.")]},
 lost:{n:L("찾습니다","Lost and found"),ic:"🔎",t:[L("학생회관에서 남색 텀블러 잃어버렸어요. 스티커가 잔뜩 붙어 있어요.","Lost a navy tumbler at the Student Center. Covered in stickers."),
  L("버들골에서 이어폰 케이스를 찾습니다. 오리 모양이에요.","Looking for an earbud case lost at Beodeulgol. It's duck shaped."),L("중도 4층에 두고 온 형광펜 세트, 혹시 보신 분?","Left a highlighter set on the library's 4th floor. Anyone seen it?")]}};
const NICKS=[L("301동 등반가","Bldg 301 Climber"),L("자하연 오리 팬","Jahayeon Duck Fan"),L("새벽 중도러","Dawn Library Regular"),L("셔틀 단골","Shuttle Regular"),L("학식 미식가","Cafeteria Gourmet"),L("익명의 새내기","Anonymous Freshman")];
const ST=K.store("radio",()=>({v:1,on:false,xp:0,queue:[],aired:[],day:-1,sent:0,live:-1,best:0,rating:0,shows:0}));
const S=()=>ST.S;
const lv=()=>{let x=S().xp,l=1,need=60;while(x>=need&&l<10){x-=need;l++;need=Math.round(need*1.4);}return {lv:l,cur:x,need};};
function rollDay(){const s=S(),d=K.day();if(s.day!==d){s.day=d;s.sent=0;ST.save();}}
function send(cat,i,nick){rollDay();const s=S();if(!CATS[cat]||!CATS[cat].t[i])return false;if(s.sent>=2){K.toast(L("📻 사연은 하루 두 통까지예요","📻 Two letters a day"));return false;}
  s.sent++;s.queue.push({cat,i,nick:nick|0,d:K.day(),h:K.hour()});ST.save();K.snd("click");K.toast(L("📻 사연을 보냈어요. 방송을 켜 두면 들을 수 있어요","📻 Letter sent. Keep the radio on to hear it"));return true;}
/* 방송 시간대가 바뀔 때 대기 사연 하나를 읽을지 정한다 */
function air(force){const s=S();if(!s.queue.length)return null;const sg=seg();if(sg.id==="dawn"&&!force)return null;const q=s.queue[0];
  const p=force?1:Math.min(0.9,0.45+lv().lv*0.05+(q.cat==="secret"?0.1:0));if(Math.random()>p)return null;
  s.queue.shift();s.aired.unshift({cat:q.cat,i:q.i,nick:q.nick,d:K.day(),seg:sg.id});if(s.aired.length>30)s.aired.pop();ST.save();
  const r=K.grant("radio","radio:air",{rep:2,xp:12,why:L("라디오 사연","Radio letter")});if(Math.random()<0.5)K.item("radio_coupon",{n:L("방송국 학식 쿠폰","Station cafeteria coupon"),slot:"use",st:25,d:L("사연이 방송된 기념 쿠폰. 체력 +25","A coupon for getting your letter on air. Stamina +25")});
  const txt=L("다음 사연은 '{s}' 님이 보내 주셨어요. \"{s}\"","Next letter is from '{s}'. \"{s}\"",NICKS[q.nick]||NICKS[5],CATS[q.cat].t[q.i]);
  say(txt,true);K.toast(L("📻 내 사연이 방송됐다! {s}","📻 Your letter was read on air! {s}",K.gotTxt(r)));return txt;}

/* ── 자막 ── */
let box=null,lastSeg=null,lastLine=0,li=0;
function ui(){if(box||QUIET)return box;box=document.createElement("div");box.id="radioTick";box.style.cssText="position:fixed;left:8px;bottom:118px;max-width:min(62vw,420px);z-index:40;background:rgba(18,22,28,.82);color:#f3efe6;border:1px solid #ffffff22;border-radius:12px;padding:6px 10px;font-size:13px;line-height:1.35;pointer-events:none;transition:opacity .4s;opacity:0";document.body.appendChild(box);return box;}
function say(t,mine){const b=ui();if(!b||!S().on)return t;b.innerHTML=`<b>📻 ${E(seg().n)}</b>${mine?" 💌":""}<br>${E(t)}`;b.style.opacity="1";clearTimeout(say.t);say.t=setTimeout(()=>{if(box)box.style.opacity="0";},14000);return t;}
function line(){const sg=seg();const fixed=LINES[sg.id]||LINES.dawn;if(sg.id==="dawn")return fixed[li++%fixed.length];
  const pool=fixed.concat(dynLines());li++;if(li%4===0){T(()=>__audio.next());return NEXT[li%NEXT.length];}return pool[Math.floor(Math.random()*pool.length)];}
function tick(){if(!S().on||!K.G())return;const sg=seg();const now=Date.now();
  if(sg.id!==lastSeg){lastSeg=sg.id;say(L("{s} 시작합니다.","{s} is now on air.",sg.n));lastLine=now;air();return;}
  if(now-lastLine>35000){lastLine=now;if(S().queue.length&&Math.random()<0.25&&air())return;say(line());}}
function toggle(v){const s=S();s.on=v==null?!s.on:!!v;ST.save();if(s.on){lastSeg=null;tick();}else if(box)box.style.opacity="0";return s.on;}

/* ── 객원 DJ 생방송 ── */
const PROGS=[{id:"lunch",n:L("점심 신청곡","Lunch Requests"),lv:1},{id:"evening",n:L("저녁 노을 방송","Sunset Hour"),lv:3},{id:"night",n:L("심야 관악","Late Night Gwanak"),lv:5}];
/* 단계마다 보기 셋, 좋은 답 하나(2점), 무난 하나(1점) */
const STEPS=[
 {k:"open",q:L("오프닝 멘트를 고르세요.","Pick your opening line."),a:[[L("안녕하세요, 오늘도 관악의 하루를 같이 마무리해요.","Hello, let's wrap up another Gwanak day together."),2],[L("어... 이거 켜진 거죠?","Uh... is this on?"),0],[L("방송 시작합니다.","Starting the broadcast."),1]]},
 {k:"call",q:L("청취자 전화: '시험 망쳤어요...'","Caller: 'I bombed my exam...'"),a:[[L("한 번의 시험이 전부는 아니에요. 오늘은 맛있는 거 먹어요.","One exam isn't everything. Eat something good today."),2],[L("다음엔 잘 보시겠죠.","You'll do better next time."),1],[L("저도 망쳤어요. 하하.","Me too, haha."),0]]},
 {k:"ad",q:L("광고 읽기: 동아리 공연 홍보","Read an ad: club concert promo"),a:[[L("금요일 저녁 학생회관, 입장 무료, 박수는 유료 아님!","Friday evening at the Student Center, free entry, applause also free!"),2],[L("공연이 있대요.","There's a concert, apparently."),0],[L("금요일에 동아리 공연이 있습니다.","There's a club concert on Friday."),1]]},
 {k:"call2",q:L("청취자 전화: '자하연 오리가 제 빵을 가져갔어요!'","Caller: 'A Jahayeon duck stole my bread!'"),a:[[L("오리도 시험 기간인가 봐요. 다음엔 빵을 꼭 쥐고 계세요.","Ducks must have exams too. Hold your bread tight next time."),2],[L("오리는 원래 그래요.","Ducks are like that."),1],[L("경찰에 신고하세요.","Call the police."),0]]},
 {k:"close",q:L("클로징 멘트를 고르세요.","Pick your closing line."),a:[[L("오늘 함께해 줘서 고마워요. 내일 이 시간에 또 만나요.","Thanks for being here. See you tomorrow, same time."),2],[L("끝.","The end."),0],[L("이상 방송을 마칩니다.","That concludes the broadcast."),1]]}];
function atStation(){const g=K.G();return !!g&&!!g.SU&&g.P.inside===g.SU;}
let game=null;
function live(pid,o){o=o||{};rollDay();const s=S(),g=K.G(),pr=PROGS.find(p=>p.id===pid)||PROGS[0];
  if(!o.force&&!atStation()){K.toast(L("📻 객원 DJ는 학생회관 방송실에서 해요","📻 Guest DJ sessions are in the Student Center studio"));return false;}
  if(!o.force&&s.live===K.day()){K.toast(L("📻 생방송은 하루 한 번이에요","📻 One live show a day"));return false;}
  if(lv().lv<pr.lv){K.toast(L("📻 DJ 레벨 {#}에 열려요","📻 Unlocks at DJ level {#}",pr.lv));return false;}
  s.live=K.day();ST.save();let step=0,pts=0;const order=[0,1,-1,2,3,4];/* -1 = 곡 넘기기 타이밍 */
  const next=()=>{if(step>=order.length)return finishLive(pr.id,pts);const k=order[step++];
    if(k===-1)return fade();const st=STEPS[k];const opts=st.a.map((a,i)=>({a,i})).sort(()=>Math.random()-0.5);
    K.card("📻 "+pr.n,L("생방송 {#}/{#}","Live {#}/{#}",step,order.length),`<p><b>${E(st.q)}</b></p>${opts.map(o=>`<button type="button" data-a="${o.i}" style="display:block;width:100%;text-align:left;margin:4px 0;padding:8px">${E(o.a[0])}</button>`).join("")}<p class="note">${E(L("청취율 점수 {#}","Rating points {#}",pts))}</p>`);
    $("cbody").querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const v=st.a[+b.dataset.a][1];pts+=v;K.snd(v===2?"good":v?"click":"error");next();});};
  const fade=()=>{K.card("📻 "+pr.n,L("곡 넘기기","Song transition"),`<p>${E(L("앞 곡이 잦아들 때 다음 곡을 올려요. 표시가 초록 칸에 올 때!","Bring up the next song as the last one fades. Hit it in the green!"))}</p>
      <div style="position:relative;height:26px;border:1px solid #555;border-radius:13px;overflow:hidden;background:#232830"><div style="position:absolute;top:0;bottom:0;left:62%;width:14%;background:#7ed95755"></div><div class="rdD" style="position:absolute;top:2px;font-size:18px;margin-left:-9px">🎚</div></div>
      <button type="button" class="pri rdGo" style="width:100%;padding:14px;margin-top:8px">${E(L("다음 곡!","Next song!"))}</button>`);
    const D=$("cbody").querySelector(".rdD");let pos=0,last=performance.now(),done=false;
    const hit=()=>{if(done)return;done=true;if(game&&game.raf)cancelAnimationFrame(game.raf);if(game&&game.off)game.off();game=null;const v=pos>=62&&pos<=76?3:pos>=55&&pos<=83?1:0;pts+=v;K.snd(v?"good":"error");if(v)T(()=>__audio.next());setTimeout(next,300);};
    $("cbody").querySelector(".rdGo").onclick=hit;game={off:K.keys(e=>{if(e.key===" "||e.key==="e"||e.key==="E"){hit();return true;}})};
    const loop=now=>{if(done||!game)return;if(!D.isConnected){done=true;game.off();game=null;return;}pos+=(now-last)/1000*45;last=now;if(pos>100){hit();return;}D.style.left=pos+"%";game.raf=requestAnimationFrame(loop);};game.raf=requestAnimationFrame(loop);};
  next();return true;}
function finishLive(pid,pts){const s=S(),pr=PROGS.find(p=>p.id===pid)||PROGS[0];const max=13;const rating=Math.round((2+pts/max*10+PROGS.indexOf(pr)*1.5)*10)/10;
  s.shows++;s.rating+=rating;if(rating>s.best)s.best=rating;const before=lv().lv;s.xp+=Math.round(10+pts*3);ST.save();
  const r=K.grant("radio","radio:live",{xp:15+pts*3,money:Math.round((2000+rating*600)/100)*100,rep:pts>=10?2:1,why:L("객원 DJ","Guest DJ")});K.score("radio_rating",rating,{better:"high",unit:"%"});K.snd(pts>=10?"levelup":"good");
  K.card("📻 "+L("방송 끝","Off air"),pr.n,`<div style="text-align:center"><div style="font-size:38px">🎙</div><p>${E(L("청취율 {s}%","Rating {s}%",rating))}${rating>=s.best?" 🏅":""}</p><p>${E(K.gotTxt(r))}</p>${lv().lv>before?`<p>🎉 ${E(L("DJ 레벨 {#}!","DJ level {#}!",lv().lv))}</p>`:""}</div>`);
  K.act(L("라디오","Radio"),()=>open(),true);return {rating,r};}

function open(tab){const g=K.G();if(!g)return;rollDay();tab=tab||"listen";const s=S(),l=lv();
  const tabs=[["listen",L("듣기","Listen")],["send",L("사연","Letters")],["dj",L("객원 DJ","Guest DJ")]];
  const nav=`<div style="display:flex;gap:4px;margin-bottom:6px">${tabs.map(([k,n])=>`<button type="button" data-rt="${k}" ${k===tab?'class="pri"':""} style="flex:1">${E(n)}</button>`).join("")}</div>`;
  let body="";
  if(tab==="listen"){body=`<p>${E(L("지금 방송: {s}","Now: {s}",seg().n))}</p><p><button type="button" data-on="1" class="pri">${E(s.on?L("라디오 끄기","Turn radio off"):L("라디오 켜기","Turn radio on"))}</button></p>
    <p class="note">${SEG.map(x=>`${x.a%24}~${x.b%24}${E(L("시","h"))} ${E(x.n)}`).join(", ")}</p><p class="note">${E(L("켜 두면 화면 아래에 방송 자막이 뜨고, 가끔 배경 음악이 다음 곡으로 넘어가요.","When on, captions appear at the bottom and the background music sometimes skips to the next track."))}</p>`;}
  else if(tab==="send"){body=`<p>${E(L("오늘 보낸 사연 {#}/2, 기다리는 사연 {#}, 방송된 사연 {#}","Sent today {#}/2, waiting {#}, aired {#}",s.sent,s.queue.length,s.aired.length))}</p>
    <label>${E(L("닉네임","Nickname"))} <select id="rdNick">${NICKS.map((n,i)=>`<option value="${i}">${E(n)}</option>`).join("")}</select></label>
    ${Object.entries(CATS).map(([k,c])=>`<details style="margin:4px 0"><summary>${c.ic} ${E(c.n)}</summary>${c.t.map((t,i)=>`<button type="button" data-send="${k}:${i}" style="display:block;width:100%;text-align:left;margin:3px 0;padding:6px" ${s.sent>=2?"disabled":""}>${E(t)}</button>`).join("")}</details>`).join("")}
    ${s.aired.length?`<p><b>${E(L("사연 수첩","Letter log"))}</b></p>${s.aired.slice(0,5).map(a=>`<p class="note">${CATS[a.cat].ic} ${E(CATS[a.cat].t[a.i])}</p>`).join("")}`:""}`;}
  else{body=`<p>${E(L("DJ 레벨 {#}","DJ level {#}",l.lv))} <small class="note">(${l.cur}/${l.need})</small>, ${E(L("방송 {#}번, 최고 청취율 {s}%","{#} shows, best rating {s}%",s.shows,s.best))}</p>
    ${PROGS.map(p=>`<div style="border:1px solid #ffffff22;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${E(p.n)}</b> ${l.lv<p.lv?`<small>🔒 ${E(L("DJ 레벨 {#}","DJ level {#}",p.lv))}</small>`:`<button type="button" data-live="${p.id}" ${atStation()&&s.live!==K.day()?"":"disabled"}>${E(L("생방송 시작","Go live"))}</button>`}</div>`).join("")}
    <p class="note">${E(L("학생회관 안 방송실에서 하루 한 번. 멘트, 곡 넘기기, 청취자 전화를 잘 하면 청취율이 올라요.","Once a day in the Student Center studio. Good lines, smooth transitions, and kind calls raise the rating."))}</p>`;}
  K.card("📻 "+L("관악 캠퍼스 라디오","Gwanak Campus Radio"),seg().n,nav+body);
  const cb=$("cbody");cb.querySelectorAll("[data-rt]").forEach(b=>b.onclick=()=>open(b.dataset.rt));
  cb.querySelectorAll("[data-on]").forEach(b=>b.onclick=()=>{toggle();open("listen");});
  cb.querySelectorAll("[data-send]").forEach(b=>b.onclick=()=>{const [c,i]=b.dataset.send.split(":");const nk=cb.querySelector("#rdNick");send(c,+i,nk?+nk.value:5);open("send");});
  cb.querySelectorAll("[data-live]").forEach(b=>b.onclick=()=>live(b.dataset.live));
  K.act(L("닫기","Close"),()=>g.closeCard());}

K.ready(g=>{setInterval(tick,1000);
  const bb=K.X().bcard;K.X().bcard=(b,...a)=>{const r=bb?bb(b,...a):undefined;try{if(b===g.SU&&T(()=>K.R().started,false))g.act("📻 "+L("방송실 (라디오)","Studio (radio)"),()=>open("dj"));}catch(_){}return r;};
  K.entry("radio",{icon:"📻",label:L("캠퍼스 라디오","Campus Radio"),sub:L("시간대 방송, 사연 보내기, 객원 DJ","Shows by hour, send letters, guest DJ"),fn:()=>open(),badge:()=>S().on?"ON":""});});
window.Radio={open,on:()=>S().on,toggle,seg,line,send,air,live,finishLive,dynLines,CATS,PROGS,get S(){return S();},lv};
})();
