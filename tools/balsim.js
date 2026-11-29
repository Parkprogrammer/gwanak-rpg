#!/usr/bin/env node
/* 성장, 돈 시뮬레이션 (tools/balsim.js): node tools/balsim.js [--after]
   실제 플레이 1시간에 얻는 경험치와 돈을 출처별로 어림하고(코드의 보상 값과 빈도 기준),
   balance.js의 하루 소프트 상한(넘으면 20%, 2배 넘으면 5%), 곡선 배율, rpg.js need()를 그대로 적용해
   Lv 10/30/50/100/150까지 걸리는 실제 시간을 낸다. --after는 이번 밸런스 조정 뒤 값.
   가정: 배속 ×1에서 게임 하루(08:20~24:00) = 실제 약 2.6시간, 잠자면 다음 날이고 상한은 다 회복(실제 8분 넘게 지남).
   출처별 시간당 원래 경험치(곡선, 배율 전)는 아래 SRC 표. 값은 손으로 어림한 것이라 ±30%쯤 흔들린다. */
"use strict";
const AFTER=process.argv.includes("--after");
const DAY_H=2.6;                         // 게임 하루 = 실제 시간(×1)

/* 하루 상한(balance.js CAPS + 각 모듈이 더하는 것). xp만 */
const CAPS={prop:60,talk:140,event:160,quest:420,study:320,work:380,explore:520,battle:300,social:200,daily:300,misc:260,
  gig:220,schol:120,pass:300,siege:300,wev:500,league:300,cup:400,duel:250,hunt:220,band:220,fish:200,farm:180,pet:150,sitcom:140,sport:200,photo:160,radio:160};
if(AFTER){CAPS.battle=450;}
/* 시간당 원래 경험치(×1, 출처 종류별). 근거:
   wild.js 이기기 10+7×tier+2×flv, 도감 첫 등록 22+14×tier → 걸으면서 3~4분에 한 번, 시간당 12판 × 약 27 = 320
   rpg.js 강의 30, 등교 15~30, 도서관 공부 → 공부 60
   부탁 퀘스트(인맥, 돈만), 오늘의 관악, 꾸러미, 의뢰 → 70, 전설 단계 15~20 × 시간당 4 → 탐험 쪽
   스탬프, 명소, 도감, 사진, 전설 → 탐험 180
   사건 카드 5~40 → 40, 대화 30, 소품 25, 하루 보상(운세, 개근, 정산) 하루 120 → 46/시간
   알바(gigs.js는 돈만, 솜씨) → work 20, 미니게임(낚시, 텃밭, 합주 등 PlayKit) → 60, 학기 패스 단계 보상 → 30 */
const PROFILES={
  casual:{label:"가볍게(이것저것 조금)",k:0.55},
  normal:{label:"보통(고루 한다)",k:1},
  grinder:{label:"몰아서(한 가지를 오래)",k:1.6},
};
const SRC=AFTER?{misc:20,battle:320,study:60,quest:70,explore:180,event:40,talk:30,prop:25,daily:46,work:20,fish:30,farm:15,hunt:15,pass:30}
              :{misc:340,study:60,quest:70,explore:180,event:40,talk:30,prop:25,daily:46,work:20,fish:30,farm:15,hunt:15,pass:30};
/* 몰아서 하는 사람은 전투 하나에 몰린다고 본다 */
const GRIND_FOCUS=AFTER?"battle":"misc";

const soft=(raw,cap)=>{if(!cap)return raw;const a=Math.min(raw,cap),b=Math.max(0,Math.min(raw-a,cap)),r=Math.max(0,raw-2*cap);return a+b*0.2+r*0.05;};
const need=lv=>lv<=10?60+40*lv:lv<=40?460+20*(lv-10):AFTER?1060+12*(lv-40):1060+6*(lv-40);
const CURVE_K=AFTER?0.02:0.03,CURVE_TO=30;
const curve=lv=>lv<=4?1:1/(1+CURVE_K*(Math.min(lv,CURVE_TO)-4));
/* 배율 X("xpMul") 어림: 낮은 레벨 1.05(컨디션 상쾌 정도), 레벨이 오르며 동아리, 겸직, 반지, 명성이 붙는다.
   전에는 상한이 없어 반지 39개면 ×2.17만으로도 넘쳤다. 조정 뒤에는 rpg.js가 1.6 넘는 몫을 30%만 인정, 최대 ×2.2 */
const MAX_MUL_RAW=lv=>1.05*(1+Math.min(0.2,lv*0.004))*(1+Math.min(0.6,Math.max(0,lv-20)*0.01))*(1+Math.min(1.17,Math.max(0,lv-30)*0.012));
const softMul=m=>!AFTER?m:Math.max(0.5,Math.min(2.2,m<=1.6?m:1.6+(m-1.6)*0.3));
/* 조정 뒤 휴식 보너스(fun-boost.js): 실제로 쉰 시간만큼 모이는 보너스. 하루 1~2번 접속하는 사람은 다음 1시간쯤 +50% */
const RESTED=AFTER?0.18:0;               // 시간당 평균 추가 비율(접속 패턴 가정: 하루 1.5시간, 쉬는 동안 모인 몫)

function perHour(prof,lv){const p=PROFILES[prof];const day={};
  for(const [k,v] of Object.entries(SRC)){let x=v*p.k;if(prof==="grinder"){x=k===GRIND_FOCUS?v*2.4:v*0.6;}day[k]=x*DAY_H;}
  let got=0;for(const [k,raw] of Object.entries(day))got+=soft(raw,CAPS[k]||CAPS.misc);
  const raw=Object.values(day).reduce((a,b)=>a+b,0);
  return {raw:raw/DAY_H,afterCap:got/DAY_H,eff:got/DAY_H*curve(lv)*softMul(MAX_MUL_RAW(lv))*(1+RESTED)};}

function hoursTo(prof,target){let h=0,lv=1,xp=0;const milestones={};
  while(lv<target){const r=perHour(prof,lv).eff;const n=need(lv);const left=n-xp;const dt=left/r;h+=dt;lv++;xp=0;if([10,20,30,40,50,100,150].includes(lv))milestones[lv]=h;}
  return milestones;}
const fmt=h=>h<1?Math.round(h*60)+"분":h<100?h.toFixed(1)+"시간":Math.round(h)+"시간";

console.log(`# 성장 시뮬레이션 (${AFTER?"조정 뒤":"조정 전"}), 배속 ×1, 게임 하루 = 실제 ${DAY_H}시간`);
for(const prof of Object.keys(PROFILES)){const r1=perHour(prof,1),r20=perHour(prof,20),r60=perHour(prof,60);
  console.log(`\n## ${PROFILES[prof].label}`);
  console.log(`시간당 원래 XP ${Math.round(r1.raw)}, 상한 뒤 ${Math.round(r1.afterCap)} (${Math.round(100*r1.afterCap/r1.raw)}%), 실제 오름 Lv1 ${Math.round(r1.eff)}, Lv20 ${Math.round(r20.eff)}, Lv60 ${Math.round(r60.eff)}`);
  const m=hoursTo(prof,151);console.log("도달 시간: "+Object.entries(m).map(([l,h])=>`Lv ${l} ${fmt(h)}`).join(", "));
  const lvh=[5,10,15,20,30,40,60,100].map(l=>`Lv${l} ${(need(l)/perHour(prof,l).eff*60).toFixed(0)}분`);console.log("한 레벨 걸리는 시간: "+lvh.join(", "));}

/* 돈 */
console.log("\n# 돈 (실제 시간당, ×1)");
const MONEY={quest:2500*3,gig:42000,legend:4000,boss:5000,shop:6000,fortune:3000};
const living=6000/DAY_H, meals=10000/DAY_H;
const inc=Object.values(MONEY).reduce((a,b)=>a+b,0);
console.log(`벌이 약 ${Math.round(inc).toLocaleString()}원/시간 (알바 ${MONEY.gig.toLocaleString()}), 생활비 ${Math.round(living).toLocaleString()} + 학식 ${Math.round(meals).toLocaleString()} → 순 ${Math.round(inc-living-meals).toLocaleString()}원/시간`);
const net=inc-living-meals;
const PRICES={"스쿠터":320000,"클래식 바이크":850000,"갈래 바꾸기":200000,"스킬트리 초기화(점수 30)":140000,"경차":2000000,"세단":6500000};
console.log(Object.entries(PRICES).map(([k,v])=>`${k} ${fmt(v/net)}`).join(", "));
