// Replay both production scripts with an isolated clock and no WebGL or saved game.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function replay(hour, season="spring") {
  let now = 0;
  const timers = [], weather = [], classes = new Set();
  const element = () => ({style:{}, children:[], appendChild(child){this.children.push(child);}});
  const body = element();
  body.dataset = {season};
  body.classList = {
    contains: name => classes.has(name),
    toggle(name, on){if(on) classes.add(name); else classes.delete(name);}
  };
  const bus = new EventTarget();
  bus.addEventListener("gwanak:weather", e => weather.push(e.detail));
  const ctx = vm.createContext({
    document:{body, head:element(), createElement:element, getElementById:()=>null},
    location:{search:""}, URLSearchParams, CustomEvent,
    addEventListener:bus.addEventListener.bind(bus), dispatchEvent:bus.dispatchEvent.bind(bus),
    localStorage:{getItem:()=>null,setItem(){}}, matchMedia:()=>({matches:true}),
    performance:{now:()=>now}, innerHeight:720, innerWidth:390,
    setTimeout:(fn,ms)=>timers.push({at:now+ms,fn}), requestAnimationFrame:fn=>fn(now),
    console:{warn(...args){throw new Error(args.join(" "));}}
  });
  ctx.window = ctx;
  function load(file) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
  }
  load("npc-mind.js");
  // With two peers the game's seeded daily forecast runs from 13:00 to 16:00.
  const npcs = [0,1].map(id=>({id,name:"NPC "+id,arch:"staff",sched:[]}));
  const game = {npcs, dayIdx:()=>0, hourOf:()=>hour, wday:()=>0, P:{quests:[]},
    get t(){return hour*60;}, post(){},markSide(){}};
  function advance(ms) {
    const until = now+ms;
    while(timers.length) {
      timers.sort((a,b)=>a.at-b.at);
      if(timers[0].at>until) break;
      const task = timers.shift();
      now = task.at; task.fn();
    }
    now = until;
  }
  return {ctx,body,weather,advance,loadLens:()=>load("lens-drops.js"),
    init:()=>ctx.RPG.init(game),
    minute(at){hour=at;ctx.RPG.minute(Math.floor(game.t));}};
}

test("starting during scheduled rain notifies an already loaded lens once",()=>{
  const r=replay(14);
  r.loadLens();r.init();
  assert.deepEqual([r.ctx.Mind.W.rain.h0,r.ctx.Mind.W.rain.h1],[13,16]);
  r.minute(14.1);r.advance(2000);
  assert.deepEqual(r.weather.map(e=>e.rain),[true]);
  assert(r.body.classList.contains("mind-rain"));
  assert(r.ctx.LensDrops.made>0);
});

test("a lens loaded after rain starts catches up, then dries at the scheduled end",()=>{
  const r=replay(11);
  r.init();r.ctx.Mind.trigger("rain");r.minute(11.1);
  assert.equal(r.weather.at(-1).rain,true);
  r.loadLens();r.advance(2000);
  const made=r.ctx.LensDrops.made;
  assert(made>0);
  assert.match(r.body.children[0].style.cssText,/pointer-events:none/);
  r.minute(13);r.advance(6000);
  assert.equal(r.weather.at(-1).rain,false);
  assert.equal(r.ctx.LensDrops.made,made);
  assert.equal(r.ctx.LensDrops.n,0);
});

test("a future forecast and winter precipitation do not create lens drops",()=>{
  const r=replay(11);
  r.init();r.loadLens();r.advance(2000);
  assert.equal(r.ctx.LensDrops.made,0);
  r.body.dataset.season="winter";
  r.minute(14);r.advance(2000);
  assert.equal(r.weather.at(-1).rain,true);
  assert.equal(r.ctx.LensDrops.made,0);
});
