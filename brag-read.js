/* 읽을거리 (brag-read.js) — brag.js 위에 얹는다. 글은 brag-read.json(한국어와 영어)에 있다. window.BragRead
   - 관악 커뮤니티 명예의 전당: 가상 게시글 76개(추천 수, 댓글 2~5개). 시간대, 달, 비, 레벨, 지낸 날, 읽은 글 수에 따라 새 글이 올라온다.
     12개는 극악 수집 '때와 곳 조합'의 단서 글이라 읽으면 그 조합의 둘째 힌트가 열린다. 추천(👍)은 내 기기에만 남는다.
     실제 스누라이프, 에브리타임 글을 옮기지 않았다. 그런 게시판에 흔한 장르(학식 평론, 셔틀, 시험기간, 동아리 홍보, 분실물, 고양이, 수강신청,
     미담, 웃픈 실수담)를 참고해 새로 썼고 실존 인물, 닉네임, 특정 가능한 사연은 없다.
   - 관악당 주간호: 게임 속 한 주(7일)마다 한 부. 학생회관, 중앙도서관, 기숙사 건물 카드의 가판대에서 그 주에 집어야 모인다(52부면 일 년 치).
     1면은 지난주 내 기록으로 쓴다(영웅, 전설 업적이면 '지난주 최고 기록 보유자'로 이름이 실린다). 안쪽 기사 3개는 기사 24개에서 고른다.
   - 건물 안내문 17개: 확인된 사실만(출처는 json의 src). 해당 건물 카드의 '🪧 안내문'.
   - 도서관 책 4권(창작 괴담집, 수필, 관찰 일지 17장): 도서관 건물 카드의 '📖 읽을 수 있는 책'에서 하루(게임 날짜) 두 장까지 새로 읽는다. 읽은 장은 어디서나 다시 읽는다. */
(function(){
"use strict";
if(window.BragRead)return;
let B=null,G=null,D=null;
const L=(k,e)=>{try{return window.I18N&&I18N.L?I18N.L(k,e):k;}catch(_){return k;}};
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const day=()=>{try{return G.dayIdx();}catch(_){return 0;}};
const week=()=>Math.floor(day()/7)+1;
const sub=()=>{const S=B.S;S.unl=S.unl||{};S.clueCombo=S.clueCombo||{};S.bookDay=S.bookDay||{d:-1,n:0};S.likeBoost=S.likeBoost||{};return S;};

/* ───────── 명예의 전당 ───────── */
function okWhen(w){if(!w)return true;const h=B.hour();
  if(w.h&&!(h>=w.h[0]&&h<w.h[1]))return false;if(w.mo&&!w.mo.includes(B.month()))return false;if(w.rain&&!B.raining())return false;
  if(w.lv&&B.V.lv()<w.lv)return false;if(w.day&&B.V.days()<w.day)return false;if(w.read&&B.V.read()<w.read)return false;if(w.ach&&B.V.ach()<w.ach)return false;return true;}
let unlN=0;
function unlock(quiet){if(!D)return 0;const S=sub();let n=0;for(const p of D.posts){if(S.unl[p.id])continue;if(okWhen(p.when)){S.unl[p.id]=day()+1;n++;}}
  if(n){B.touch();B.save();if(!quiet&&p0)B.notify(B.F(L("🏛️ 명예의 전당에 새 글 {#}개가 올라왔다","🏛️ {#} new posts in the Hall of Fame"),n));}unlN+=n;return n;}
let p0=false;
const catN=k=>D&&D.cats[k]?D.cats[k].n:k;
const likes=p=>p.lk+(B.S.liked[p.id]?1:0);
let boardCat="all",openId=null;
function boardHTML(){const S=sub(),E=B.E;const vis=D.posts.filter(p=>S.unl[p.id]);const locked=D.posts.length-vis.length;
  const list=vis.filter(p=>boardCat==="all"||p.cat===boardCat||boardCat==="new"&&!S.read[p.id]).sort((a,b)=>likes(b)-likes(a));
  let h=`<p class="note">${E(L("추천을 많이 받은 글만 모인 게시판. 글은 지어낸 것이고 등장하는 사람도 가상이에요.","A board of the most upvoted posts. All posts and people are fictional."))} ${locked?E(B.F(L("아직 안 올라온 글 {#}개 (시간대, 계절, 날씨, 진행에 따라 올라와요)","{#} posts not up yet (they appear with time of day, season, weather and progress)"),locked)):""}</p>`;
  h+=`<div class="flt">${[["all",L("전체","All")],["new",L("안 읽음","Unread")],...Object.keys(D.cats).map(k=>[k,catN(k)])].map(([k,l])=>`<button type="button" data-bc="${k}" class="${boardCat===k?"on":""}">${E(l)}</button>`).join("")}</div>`;
  for(const p of list){const r=S.read[p.id],o=openId===p.id;
    h+=`<div class="post" data-pid="${p.id}" style="cursor:pointer${r?";opacity:.85":""}"><div style="display:flex;gap:8px;align-items:baseline"><span class="note">${E(catN(p.cat))}</span>${r?"":`<span style="color:#ff8a6b;font-size:11px;font-weight:700">NEW</span>`}${p.clue&&r?`<span title="clue">🔍</span>`:""}<b style="flex:1">${E(p.t)}</b><span style="color:#ff8fb0;white-space:nowrap">♥ ${likes(p).toLocaleString()}</span><span class="note">💬 ${p.c.length}</span></div>`;
    if(o)h+=`<p style="margin:8px 0">${E(p.b)}</p><div style="border-left:3px solid #3a4250;padding-left:8px">${p.c.map((c,i)=>`<div class="note" style="margin:3px 0">└ ${E(c)}</div>`).join("")}</div><button type="button" class="btn${S.liked[p.id]?" pri":""}" data-like="${p.id}">👍 ${E(S.liked[p.id]?L("추천함","Upvoted"):L("추천","Upvote"))}</button>`;
    h+=`</div>`;}
  if(!list.length)h+=`<p class="note">${E(L("이 분류에는 아직 글이 없어요.","No posts in this category yet."))}</p>`;return h;}
function readPost(id){const S=sub(),p=D.posts.find(x=>x.id===id);if(!p)return;S.read[id]=S.read[id]||day()+1;S.readN[id]=(S.readN[id]||0)+1;B.touch();
  if(p.clue&&!S.clues[id]){S.clues[id]=1;S.clueCombo[p.clue]=1;B.notify(L("🔍 단서를 찾았다. 극악 수집의 힌트가 하나 열렸다","🔍 Found a clue. An extreme collecting hint has opened"));}
  B.save();unlock(false);B.check();}

/* ───────── 관악당 주간호 ───────── */
const GEN=[[L("관악산 단풍, 올해는 정문까지 내려왔다","Gwanaksan's colors reach all the way to the main gate"),[10,11]],[L("학관 점심 줄, 11시 50분이 새 기준","Lunch line: 11:50 is the new rule"),null],
 [L("벚꽃 아래 사진 줄, 학식 줄을 넘다","Cherry blossom photo line overtakes the lunch line"),[4]],[L("새 학기 동 번호 시험, 새내기 평균 정답률 반타작","New semester building number quiz: freshmen average half right"),[3]],
 [L("셔틀 첫차, 오늘도 만원","First shuttle packed again today"),null],[L("중도 열람실 불빛, 시험기간 맞아 늦게까지","Library reading rooms stay lit late for exams"),[6,12]],
 [L("장마철 공대 오르막, 계곡으로 변신","Rainy season turns the engineering hill into a stream"),[7]],[L("눈 쌓인 관악, 썰매 대신 쟁반 등장","Snowy Gwanak: trays replace sleds"),[12,1,2]],
 [L("자하연 오리, 올해도 출석률 100%","Jahayeon ducks keep perfect attendance"),null],[L("버들골 돗자리 자리 경쟁 시작","The battle for Beodeulgol picnic spots begins"),[5,9]]];
function snap(){const V=B.V;return {w:week(),walk:B.S.walk,ach:Object.keys(B.S.got).map(id=>[id,B.S.got[id].t]),roof:V.roof(),vars:V.vars(),combo:V.combo(),wild:V.wild(),t:Date.now()};}
function front(){const S=sub(),name=B.T(()=>__net.me().name,null)||L("우리 독자","one of our readers");const base=S.wkBase;
  if(base&&base.w<week()){const since=base.t||0;const newA=Object.keys(S.got).map(id=>B.BY[id]).filter(a=>a&&S.got[a.id].t>since).sort((a,b)=>b.t-a.t);const km=(S.walk-base.walk)/1000;
    if(newA[0]&&newA[0].t>=4){S.flags.front=1;B.touch();return {h:B.F(L("지난주 최고 기록 보유자: {s}, '{s}' 달성","Last week's record holder: {s}, earned '{s}'"),name,newA[0].n),b:B.F(L("{s} 등급 업적을 해낸 독자를 본지가 만났다. 소감을 묻자 '그냥 걷다 보니'라고 답했다. 지난주 새로 딴 업적은 모두 {#}개.","We met the reader who earned a {s} achievement. Asked how, they said 'I just kept walking.' New achievements last week: {#}."),B.TIERS[newA[0].t].n,newA.length),me:1};}
    if(B.V.vars()>base.vars)return {h:L("천에 하나도 안 되는 변종, 마침내 사진에 담겼다","The less than one in a thousand variant, finally photographed"),b:B.F(L("지난주 {s} 독자가 극악 변종 몬스터를 도감에 실었다. 목격담만 돌던 존재다.","Last week {s} logged an ultra rare variant. Until now it was only a rumor."),name),me:1};
    if(B.V.combo()>base.combo)return {h:L("때와 곳을 맞춘 사람이 나타났다","Someone hit the right place at the right time"),b:B.F(L("소문으로만 돌던 순간을 {s} 독자가 직접 봤다고 알려 왔다.","{s} wrote in to say they saw the moment everyone only whispers about."),name),me:1};
    if(B.V.roof()-base.roof>=3)return {h:B.F(L("한 주에 옥상 {#}곳, 옥상 문 시각표를 외운 사람","{#} rooftops in a week: someone memorized the door schedule"),B.V.roof()-base.roof),b:B.F(L("{s} 독자는 문에 붙은 쪽지를 모두 수첩에 옮겨 적었다고 한다.","{s} copied every door note into a notebook, they say."),name),me:1};
    if(km>=10)return {h:B.F(L("지난주 {#}km를 걸은 독자","A reader walked {#} km last week"),Math.round(km)),b:B.F(L("{s} 독자의 신발 밑창이 걱정된다. 본지는 깔창 하나를 보내기로 했다.","We worry about {s}'s soles. We're sending an insole."),name),me:1};}
  const m=B.month();const pool=GEN.filter(g=>!g[1]||g[1].includes(m));const g=pool[hs("wk"+week())%pool.length];return {h:g[0],b:L("본지 기자들이 캠퍼스 곳곳을 돌며 이번 주 소식을 모았다.","Our reporters gathered this week's news from around campus."),me:0};}
function pickArts(w){const S=sub();const all=D.arts.map(a=>a.id);const un=all.filter(id=>!S.arts[id]);const pool=un.length>=3?un:all;const out=[];let k=hs("iss"+w);
  while(out.length<3&&out.length<pool.length){const id=pool[k%pool.length];if(!out.includes(id))out.push(id);k=Math.imul(k^0x9e37,16777619)>>>0;k+=7;}return out;}
function takeIssue(){const S=sub(),w=week();if(S.issues[w])return S.issues[w];const f=front();const iss={h:f.h,b:f.b,me:f.me,arts:pickArts(w),d:day()};S.issues[w]=iss;
  S.wkBase=snap();B.touch();B.save();B.notify(B.F(L("📰 관악당 제{#}호를 집었다. {#}부 모음","📰 Picked up Gwanakdang issue {#}. {#} collected"),w,Object.keys(S.issues).length));B.check();return iss;}
let viewIss=null;
function issueHTML(w){const S=sub(),E=B.E,iss=S.issues[w];if(!iss)return "";
  const d0=(w-1)*7,dt=x=>B.T(()=>G.dateOf(x),"");let h=`<div class="post" style="background:#f3eedf;color:#222;border-color:#cbbf9f"><div style="display:flex;justify-content:space-between;border-bottom:3px double #555;padding-bottom:4px;margin-bottom:8px"><b style="font-size:20px;font-family:serif">${E(L("관악당","Gwanakdang"))}</b><span style="font-size:12px">${E(B.F(L("제{#}호","Issue {#}"),w))}, ${E(dt(d0))}</span></div>`;
  h+=`<div style="font-size:19px;font-weight:800;font-family:serif;line-height:1.3">${E(iss.h)}</div><p style="margin:6px 0 10px">${E(iss.b)}</p>`;
  for(const id of iss.arts){const a=D.arts.find(x=>x.id===id);if(!a)continue;h+=`<div style="border-top:1px solid #bbb;padding-top:6px;margin-top:6px"><span style="font-size:11px;color:#8a3b2b;font-weight:700">${E(a.k)}</span><div style="font-weight:700">${E(a.h)}</div><p style="margin:3px 0;font-size:13px">${E(a.b)}</p></div>`;}
  h+=`</div>`;for(const id of iss.arts)if(!S.arts[id]){S.arts[id]=1;B.touch();}return h;}
function newsHTML(){const S=sub(),E=B.E,w=week(),ws=Object.keys(S.issues).map(Number).sort((a,b)=>b-a);
  let h=`<p class="note">${E(L("게임 속 한 주에 한 부. 학생회관, 중앙도서관, 기숙사에 들어가 가판대에서 집어야 모인다. 지난 호는 여기서 다시 읽는다.","One issue per in-game week. Pick it up at the newsstand inside the Student Center, Central Library or a dorm. Back issues can be reread here."))}</p>`;
  h+=`<p>${E(B.F(L("이번 주는 제{#}호. 모은 호 {#}부, 읽은 기사 {#}/{#}","This week is issue {#}. Collected {#}, articles read {#}/{#}"),w,ws.length,Object.keys(S.arts).length,D.arts.length))}${S.issues[w]?"":" "+E(L("(이번 주 호는 아직 안 집었다)","(not picked up yet)"))}</p>`;
  if(ws.length)h+=`<div class="flt">${ws.slice(0,60).map(x=>`<button type="button" data-iss="${x}" class="${(viewIss||ws[0])===x?"on":""}">${E(B.F(L("제{#}호","Issue {#}"),x))}</button>`).join("")}</div>`+issueHTML(viewIss||ws[0]);
  return h;}

/* ───────── 안내문 ───────── */
const plaqueOf=dong=>D&&D.plaques.find(p=>p.dong===String(dong));
function readPlaque(p,b){const S=sub(),E=B.E;const first=!S.plaques[p.dong];S.plaques[p.dong]=1;B.touch();B.save();
  G.cardOpen(L("🪧 안내문","🪧 Plaque"),p.n,`<p>${E(p.b)}</p><p class="note">${E(B.F(L("읽은 안내문 {#}/{#}","Plaques read {#}/{#}"),Object.keys(S.plaques).length,D.plaques.length))}</p>`);G.act(L("확인","OK"),G.closeCard,true);
  if(first)try{if(window.Balance&&Balance.grant)Balance.grant("quest","brag:plaque:"+p.dong,{xp:8});}catch(_){}B.check();}
function plaqueHTML(){const S=sub(),E=B.E;return `<p class="note">${E(L("건물 카드의 '🪧 안내문'을 읽으면 모인다. 적힌 것은 확인된 사실만.","Read '🪧 Plaque' on building cards to collect them. Only verified facts."))}</p>`+D.plaques.map(p=>S.plaques[p.dong]?`<div class="post"><b>${E(p.n)}</b> <span class="note">${E(p.dong)}</span><p style="margin:4px 0">${E(p.b)}</p></div>`:`<div class="post" style="opacity:.6"><b>???</b> <span class="note">${E(B.F(L("{s}동 어딘가","somewhere in Bldg {s}"),p.dong))}</span></div>`).join("");}

/* ───────── 책 ───────── */
const chKey=(b,i)=>b.id+":"+i;
const booksDone=()=>D?D.books.filter(b=>b.ch.every((_,i)=>B.S.books[chKey(b,i)])).length:0;
let atLib=false,bookOpen=null;
function canNew(){const S=sub();if(S.bookDay.d!==day()){S.bookDay={d:day(),n:0};}return atLib&&S.bookDay.n<2;}
function booksHTML(){const S=sub(),E=B.E;let h=`<p class="note">${E(atLib?L("도서관 서가 앞. 오늘 새로 읽을 수 있는 장이 남았다면 다음 장이 열린다(하루 두 장).","At the library shelf. If you have pages left today, the next chapter opens (two a day)."):L("새 장은 도서관 건물 카드의 '📖 읽을 수 있는 책'에서 읽는다. 읽은 장은 여기서 다시 볼 수 있다.","New chapters are read from '📖 Readable books' on a library building card. Chapters you've read can be reread here."))}</p>`;
  for(const b of D.books){const n=b.ch.filter((_,i)=>S.books[chKey(b,i)]).length;h+=`<div class="post"><b>📖 ${E(b.n)}</b> <span class="note">${E(b.by)}, ${E(b.g)}, ${n}/${b.ch.length}</span><div class="flt" style="margin-top:6px">`;
    b.ch.forEach((c,i)=>{const r=S.books[chKey(b,i)],nx=!r&&i===n&&canNew();h+=`<button type="button" data-ch="${b.id}:${i}" class="${r?"on":""}" ${r||nx?"":"disabled"}>${r?E(c.t):nx?E(L("다음 장 읽기","Read next chapter")):"🔒"}</button>`;});
    h+=`</div>`;if(bookOpen&&bookOpen.split(":")[0]===b.id){const i=+bookOpen.split(":")[1];const c=b.ch[i];if(c&&S.books[chKey(b,i)])h+=`<div style="padding:8px 10px;margin-top:6px;border-radius:8px;background:#f3eedf;color:#2a2418;font-family:serif"><b>${E(c.t)}</b><p style="margin:6px 0 0;line-height:1.6">${E(c.b)}</p></div>`;}h+=`</div>`;}
  return h;}
function readCh(k){const S=sub();const [id,ii]=k.split(":");const b=D.books.find(x=>x.id===id),i=+ii;if(!b||!b.ch[i])return;
  if(!S.books[k]){const n=b.ch.filter((_,j)=>S.books[chKey(b,j)]).length;if(i!==n||!canNew())return;S.books[k]=day()+1;S.bookDay.n++;B.touch();B.save();
    if(b.ch.every((_,j)=>S.books[chKey(b,j)]))B.notify(B.F(L("📚 '{s}'을 끝까지 읽었다","📚 Finished '{s}'"),b.n));B.check();}
  bookOpen=k;}

/* ───────── 탭 ───────── */
let part="board";
function readTab(bd){const E=B.E;if(!D){bd.innerHTML=`<p class="note">${E(L("읽을거리를 불러오는 중...","Loading reading material..."))}</p>`;return;}
  unlock(true);const S=sub();
  const parts=[["board",B.F(L("🏛️ 명예의 전당 {#}/{#}","🏛️ Hall of Fame {#}/{#}"),Object.keys(S.read).length,D.posts.length)],["news",B.F(L("📰 관악당 {#}부","📰 Gwanakdang {#}"),Object.keys(S.issues).length)],
    ["books",B.F(L("📖 책 {#}/{#}","📖 Books {#}/{#}"),booksDone(),D.books.length)],["plaque",B.F(L("🪧 안내문 {#}/{#}","🪧 Plaques {#}/{#}"),Object.keys(S.plaques).length,D.plaques.length)]];
  bd.innerHTML=`<div class="flt" style="margin-bottom:12px">${parts.map(([k,l])=>`<button type="button" data-part="${k}" class="${part===k?"on":""}" style="font-size:13px;padding:5px 11px">${E(l)}</button>`).join("")}</div><div id="brr-in"></div>`;
  const inn=bd.querySelector("#brr-in");inn.innerHTML=part==="board"?boardHTML():part==="news"?newsHTML():part==="books"?booksHTML():plaqueHTML();
  bd.onclick=e=>{const t=e.target;const pp=t.closest("[data-part]");if(pp){part=pp.dataset.part;B.draw();return;}
    const bc=t.closest("[data-bc]");if(bc){boardCat=bc.dataset.bc;B.draw();return;}
    const lk=t.closest("[data-like]");if(lk){const id=lk.dataset.like;if(S.liked[id])delete S.liked[id];else S.liked[id]=1;B.touch();B.save();B.check();B.draw();return;}
    const po=t.closest("[data-pid]");if(po){const id=po.dataset.pid;openId=openId===id?null:id;if(openId)readPost(id);B.draw();return;}
    const is=t.closest("[data-iss]");if(is){viewIss=+is.dataset.iss;B.draw();return;}
    const ch=t.closest("[data-ch]");if(ch&&!ch.disabled){readCh(ch.dataset.ch);B.draw();}};}

/* ───────── 건물 카드 ───────── */
function hookCard(){const X=window.RPGX;if(!X)return false;if(X.bcard&&X.bcard.__brRead)return true;const b0=X.bcard;
  const f=(b,...a)=>{const r=b0?b0(b,...a):undefined;try{if(b&&G.act&&D){
      const stand=b===G.SU||b.k==="library"||b.k==="dorm";
      if(stand){const got=sub().issues[week()];G.act(got?L("📰 관악당 (이번 주 호 읽기)","📰 Gwanakdang (read this week)"):L("📰 관악당 가판대 (새 호)","📰 Gwanakdang stand (new issue)"),()=>{takeIssue();viewIss=week();part="news";G.closeCard();B.open("read");});}
      if(b===G.SU)G.act(L("🏛️ 명예의 전당 게시판","🏛️ Hall of Fame board"),()=>{part="board";G.closeCard();B.open("read");});
      if(b.k==="library")G.act(L("📖 읽을 수 있는 책","📖 Readable books"),()=>{atLib=true;part="books";G.closeCard();B.open("read");});
      const pq=b.dong&&plaqueOf(b.dong);if(pq)G.act(sub().plaques[pq.dong]?L("🪧 안내문 (읽음)","🪧 Plaque (read)"):L("🪧 안내문 읽기","🪧 Read the plaque"),()=>readPlaque(pq,b));}}catch(e){console.warn("BragRead bcard",e);}return r;};
  f.__brRead=1;X.bcard=f;return true;}

function load(){const url="brag-read.json";fetch(url).then(r=>r.json()).then(j=>{D=window.I18N&&I18N.data?I18N.data(j):j;B.TOT.posts=B.TOT.postsAll=D.posts.length;B.TOT.arts=D.arts.length;B.TOT.books=D.books.length;
  B.TOT.chapters=D.books.reduce((a,b)=>a+b.ch.length,0);B.TOT.plaques=D.plaques.length;unlock(true);p0=true;B.draw();}).catch(e=>{console.warn("BragRead load",e);setTimeout(load,15000);});}
function boot(){B=window.Brag;G=window.__g;if(!B||!G||!G.P){setTimeout(boot,600);return;}
  B.booksDone=booksDone;B.tab("read",L("📚 읽을거리","📚 Reading"),readTab,40);/* 읽을거리 자료(72KB)는 첫 화면 뒤 쉬는 틈에 */if(window.requestIdleCallback)requestIdleCallback(load,{timeout:8000});else setTimeout(load,3000);
  B.on("close",()=>{atLib=false;});
  let t=0;B.on("tick",dt=>{t+=dt;if(t>8){t=0;try{unlock(false);}catch(_){}}});
  let n=0;(function wait(){if(!hookCard()&&n++<40)setTimeout(wait,1000);})();
  try{if(window.FunHub&&!FunHub.items.bragread)FunHub.add("bragread",{label:L("🏛️ 관악 커뮤니티 명예의 전당","🏛️ Gwanak community Hall of Fame"),sub:L("추천 많은 글, 관악당 주간호, 책, 안내문","Top posts, Gwanakdang weekly, books, plaques"),fn:()=>{part="board";B.open("read");}});}catch(_){}}
boot();
window.BragRead={get D(){return D;},unlock,readPost,takeIssue,front,okWhen,booksDone,readCh,plaqueOf,set atLib(v){atLib=!!v;},week};
})();
