// Present the garage and race chooser after first paint, or immediately on demand.
"use strict";
window.createVehicleGarage=function({G,S,D,R,ownedParks,ORDER,KMH,$,E,L,num,won,isPres,rentId,healthOf,fmtT,day,pickId}){
const {CAT,owned,courses,startRace,stopRace,buy,sell,rent,repair,resale,rentLeft,giveBack,dismount,summon}=window.Vehicles;
const DAILY_SAVE=45000;
function daysFor(price){return Math.max(1,Math.round(price/DAILY_SAVE));}
function open(){if(!G)return;const P=G.P,o=owned();const row=(id)=>{const s=CAT[id],ow=S.own[id];
    const hp=healthOf(id);const sp=`최고 ${Math.round(s.vRace*KMH)}km/h(레이싱), 가속 ${s.acc}, 유지비 하루 ${won(s.upkeep)}`;
    return ow?`<div style="border:1px solid #ffffff30;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${s.icon} ${E(s.name)}</b>${D.on&&D.id===id?", 🟢 타는 중":ownedParks.has(id)?(ownedParks.get(id).coast?L(", 감속 중",", slowing down"):", 🅿️ 주차 중"):""}<br><small class="note">${L("내구도","Condition")} ${hp}%, ${sp}, ${(ow.km||0).toFixed(1)}km 주행, 지금 팔면 ${won(resale(id))}</small><br>
      ${hp<100?`<button type="button" data-v="repair:${id}">${L("수리","Repair")}</button> `:""}<button type="button" data-v="ride:${id}" ${hp===0?"disabled":""}>타기 (V)</button> ${ow.rent?`<button type="button" data-v="back:${id}">${L("반납하기","Return")}</button> <small class="note">🔑 ${L("빌린 탈것, 게임 {#}분 남음","Rental, {#} game min left",rentLeft(id))}</small>`:`<button type="button" data-v="sell:${id}">팔기</button>`}</div>`
     :`<div style="border:1px solid #ffffff20;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${s.icon} ${E(s.name)}</b> — <b>${won(s.price)}</b> <small class="note">(정상 플레이 약 ${daysFor(s.price)}일치 저축${window.Gigs?`, 알바를 성실히 하면 약 ${Gigs.est(s.price).gig}일`:""})</small><br><small class="note">${E(s.desc)}<br>${sp}</small><br>
      <button type="button" data-v="buy:${id}" ${P.pay>=s.price||isPres()?"":"disabled"}>${P.pay>=s.price||isPres()?"사기":"돈이 모자라요"}</button>${s.rent?` <button type="button" data-v="rent:${id}" ${(P.pay>=s.rent||isPres())&&!rentId()?"":"disabled"}>${L("🔑 2시간 빌리기 {s}원","🔑 Rent 2 h ₩{s}",num(s.rent))}</button>`:""}</div>`;};
  const mine=Object.keys(CAT).filter(k=>S.own[k]),shop=ORDER.filter(k=>!S.own[k]);
  G.cardOpen("🚗 내 탈것, 관악 중고 탈것 상회","관악페이 "+won(P.pay),`
    <h4 style="margin:6px 0 2px">🅿️ 내 차고</h4>${mine.length?mine.map(row).join(""):'<p class="note">아직 탈것이 없어요.</p>'}
    <h4 style="margin:8px 0 2px">🛒 관악 중고 탈것 상회 (가상 상점)</h4>${shop.map(row).join("")||'<p class="note">다 샀어요! 부자시네요.</p>'}
    <p class="note">보험, 주차 정기권은 게임 하루마다, 주유비는 1km마다 빠져요. 주차장이 아닌 곳에 세워 두면 단속돼요. 평소 주행은 제한속도 30km/h.</p>
    <p class="note">${L("🔑 사기 전에 빌려 타 볼 수 있어요. 게임 2시간(실제 약 20분), 한 번에 한 대, 주유비는 따로, 보험은 요금에 들어 있어요. 빌린 차로 레이싱도 나갈 수 있어요.","🔑 Try before you buy: rent for 2 game hours (about 20 real minutes), one at a time. Fuel is extra, insurance is included. Rentals can enter races too.")}</p>`);
  const cb=$("cbody");cb.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{const [a,id]=b.dataset.v.split(":");if(a==="buy")confirmBuy(id);else if(a==="repair"){repair(id);}else if(a==="sell")confirmSell(id);else if(a==="back"){giveBack(id);open();}else if(a==="rent"){if(rent(id)){const s=CAT[id];G.cardOpen(L("🔑 대여 완료!","🔑 Rental ready!"),s.name,`<p>${L("{s} {s}을(를) 게임 2시간 빌렸어요. 차도 근처에서 V 키나 🚗 버튼으로 불러 타세요.","{s} {s} is yours for 2 game hours. Call it near a road with the V key or the 🚗 button.",s.icon,E(s.name))}</p>`);G.act(L("바로 타기","Ride now"),()=>{G.closeCard();summon(id);},true);G.act(L("차고","Garage"),open);}else open();}else if(a==="ride"){G.closeCard();if(D.on&&D.id!==id)dismount(true);summon(id);}});
  if(window.Gigs)G.act("💰 돈 벌기",()=>Gigs.open());if(o.length)G.act("🏁 레이싱",openRace,true);if(D.on)G.act("내리기",()=>{G.closeCard();dismount();});G.act("닫기",G.closeCard);}
function confirmBuy(id){const s=CAT[id];if(window.UIOpt&&UIOpt.get("fewConfirm")&&s.price<=G.P.pay*0.1){buyNow(id);return;}/* 설정 › 확인 창 줄이기: 가진 돈의 10% 이하는 바로 */G.cardOpen("🛒 정말 살까요?",s.name,`<p><b>${won(s.price)}</b>, 관악페이 ${won(G.P.pay)} → ${won(G.P.pay-s.price)}</p><p class="note">매일 보험, 주차 정기권 ${won(s.upkeep)}, 1km마다 주유 ${won(s.fuel)}. 되팔면 감가돼요.</p>`);
  G.act("사기",()=>buyNow(id),true);G.act("취소",open);}
function buyNow(id){const s=CAT[id];if(buy(id)){G.cardOpen("🎉 계약 완료!",s.name,`<p>${s.icon} ${E(s.name)}의 주인이 됐어요! 차도 근처에서 <kbd>V</kbd>(또는 🚗 버튼)로 불러 타세요.</p><p class="note">🏁 레이싱 모드도 열렸어요.</p>`);G.act("바로 타기",()=>{G.closeCard();summon(id);},true);G.act("차고",open);}else open();}
function confirmSell(id){const s=CAT[id];G.cardOpen("💸 팔까요?",s.name,`<p>지금 팔면 <b>${won(resale(id))}</b> (산 값 ${won((S.own[id]||{}).paid||0)})</p>`);
  G.act("팔기",()=>{sell(id);open();},true);G.act("취소",open);}
function openRace(){if(!G)return;if(!owned().length){G.cardOpen("🏁 레이싱","캠퍼스 도로 폐쇄 이벤트","<p>탈것을 가진 사람만 나갈 수 있어요. 🚗 메뉴의 관악 중고 탈것 상회에서 사 보세요.</p>");G.act("상점",open,true);G.act("닫기",G.closeCard);return;}
  const cs=courses(),d=day();
  G.cardOpen("🏁 캠퍼스 도로 폐쇄 이벤트","레이싱 코스",`<p class="note">정해진 코스만 잠시 통제하고 달리는 이벤트예요. 코스의 차량, 보행자는 비켜 있어요. 평소 도로에서는 제한속도를 지켜요.</p>
    ${cs.map(c=>`<div style="border:1px solid #ffffff30;border-radius:9px;padding:6px 8px;margin:4px 0"><b>${E(c.name)}</b> <small class="note">${c.len?(c.len/1000).toFixed(1)+"km":""}</small><br><small class="note">${E(c.desc)}</small><br>
      <small>🏆 내 최고: ${c.best?fmtT(c.best.best)+" ("+E(CAT[c.best.veh]?CAT[c.best.veh].name:"?")+")":"없음"}${c.ghost?", 👻 고스트":""}, 오늘 보상 ${S.rewDay[c.id]===d?"받음":"남음"}</small><br>
      <button type="button" class="pri" data-r="${c.id}">출발</button></div>`).join("")}
    <p class="note">탈 것: ${E(CAT[pickId()].name)}, 순위판은 이 기기의 내 기록이에요, Esc로 포기</p>`);
  $("cbody").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>startRace(b.dataset.r));if(R.on)G.act("레이스 포기",()=>{stopRace();G.closeCard();});G.act("차고",open);G.act("닫기",G.closeCard);}

return {open,openRace};
};
