// 표시, 편의 옵션(ui-options.js) 빠른 검증(브라우저 없이 vm + 진짜 three.min.js): node tests/uioptnode.js
// 이름표 레지스트리 켜고 끄기(레이어), 건물 이름표 가까울 때만, 알림 종류별 끄기, 카메라 감도/반전, 시트콤 빈도, 휴식 주기, 저장
"use strict";
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=path.resolve(__dirname,'..');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else console.log('ok  ',m);};
function boot(store){
  const timers=[];
  const el=()=>({classList:{toggle(){},add(){},contains:()=>false},appendChild(){},prepend(){},querySelector:()=>null,querySelectorAll:()=>[],setAttribute(){},style:{}});
  const win={innerWidth:1280,innerHeight:760,navigator:{userAgent:'node',webdriver:true},location:{search:''},
    localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=String(v);}},
    document:{readyState:'complete',getElementById:()=>null,createElement:el,head:el(),body:el(),hidden:false,addEventListener(){}},
    MutationObserver:function(){this.observe=()=>{};},
    addEventListener(){},console,setTimeout:(f,ms)=>{timers.push(f);return timers.length;},clearTimeout(){},setInterval:()=>0,
    Math,Date,JSON,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,Array,Object,Map,Set,WeakMap,isFinite,parseFloat,parseInt,String,Number,Symbol,Error,Promise};
  win.window=win;win.self=win;win.globalThis=win;
  const ctx=vm.createContext(win);
  vm.runInContext(fs.readFileSync(path.join(ROOT,'three.min.js'),'utf8'),ctx,{filename:'three.min.js'});
  vm.runInContext(fs.readFileSync(path.join(ROOT,'ui-options.js'),'utf8'),ctx,{filename:'ui-options.js'});
  return {win,flush:()=>{while(timers.length)timers.shift()();}};
}
const store={};const {win,flush}=boot(store);const T=win.THREE,U=win.UIOpt,Lb=win.Labels;
ok(U&&Lb&&Lb.KINDS.length>=9,'UIOpt, Labels 있음');
const cam=new T.PerspectiveCamera();
const npc=new T.Sprite(new T.SpriteMaterial());const grp=new T.Group();grp.add(npc);
Lb.register('npc',npc);
ok(cam.layers.test(npc.layers),'NPC 이름표 기본은 보임');
U.set('lbNpc',false);
ok(!cam.layers.test(npc.layers)&&npc.visible,'NPC 끄면 레이어로 숨김(visible은 그대로)');
const late=new T.Sprite(new T.SpriteMaterial());grp.add(late);Lb.register('npc',late);
ok(!cam.layers.test(late.layers),'꺼진 동안 새로 등록한 것도 숨김');
U.set('lbNpc',true);
ok(cam.layers.test(npc.layers)&&cam.layers.test(late.layers)&&npc.layers.mask===1,'다시 켜면 원래 레이어로');
const beacon=new T.Group();const beam=new T.Mesh();beacon.add(beam);Lb.register('marker',beacon);U.set('lbMarker',false);
ok(!cam.layers.test(beam.layers),'빛기둥 묶음은 자식까지 숨김');U.set('lbMarker',true);ok(cam.layers.test(beam.layers),'빛기둥 다시 보임');
ok(Lb.register('nope',npc)===npc,'모르는 종류는 무시');
// 건물 이름표: 가까울 때만
const mk=(x)=>{const s=new T.Sprite(new T.SpriteMaterial());return {c:[x,0],labelS:s};};
const near=mk(50),far=mk(400);win.__g={NAMED:[near,far],P:{x:0,z:0}};
U.set('lbNear',150);U.set('lbBuilding','near');
ok(cam.layers.test(near.labelS.layers)&&!cam.layers.test(far.labelS.layers),'가까울 때만: 150m 안만 보임');
U.set('lbBuilding','off');ok(!cam.layers.test(near.labelS.layers),'끄기: 모두 숨김');
U.set('lbBuilding','on');ok(cam.layers.test(near.labelS.layers)&&cam.layers.test(far.labelS.layers),'켜기: 모두 보임');
// 알림
ok(!U.noteOff('quest','퀘스트 시작'),'퀘스트 알림 기본 켜짐');U.set('nQuest',false);ok(U.noteOff('quest','퀘스트 시작'),'퀘스트 알림 끔');
U.set('nFriend',false);ok(U.noteOff('social','⭐ 친구 민수님이 접속했어요')&&!U.noteOff('social','채팅: 안녕'),'친구 접속만 끔');
U.set('nSitcom',false);ok(U.sitcomRate()===0,'시트콤 끄면 빈도 0');U.set('nSitcom',true);U.set('sitcomFreq',2);ok(U.sitcomRate()===2,'시트콤 자주');
// 카메라
U.set('camSens',1.5);U.set('camInvY',true);const k=U.camK();ok(k[0]===1.5&&k[1]===-1.5,'카메라 감도, 상하 반전');
U.set('restMin',0);ok(U.restMs()===0,'휴식 안내 끄기');U.set('restMin',30);ok(U.restMs()===1800000,'휴식 안내 30분');
U.set('lbTitle',false);ok(U.titleOn()===false,'칭호 끄기');
flush();const saved=JSON.parse(store['gwanak.uiopt.v1']||'{}');ok(saved.nQuest===false&&saved.camSens===1.5&&saved.lbBuilding==='on','localStorage 저장');
const b2=boot(store);ok(b2.win.UIOpt.get('restMin')===30&&b2.win.UIOpt.get('lbTitle')===false,'다시 열면 불러옴');
console.log(fails?`\n실패 ${fails}`:'\n모두 통과');process.exit(fails?1:0);
