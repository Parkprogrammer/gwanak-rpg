// Run with node tests/npc-outfits.cjs. Use the game's person geometry in preview mode.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const THREE=require('../three.min.js');
const script=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

function setup(){
  const timers=new Map(),intervals=[],jobs=[],listeners={};let tick=0;
  const env={THREE,URLSearchParams,location:{search:''},performance:{now:()=>tick++},
    console,document:{currentScript:{hasAttribute:()=>true},body:{dataset:{season:'spring'}}},
    setTimeout(fn,delay){const id={};timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),
    setInterval:fn=>intervals.push(fn),addEventListener:(type,fn)=>listeners[type]=fn,
    BuildQueue:{slices:(name,step)=>{assert.equal(name,'npc-outfits');jobs.push(step);}}};
  env.window=env;vm.createContext(env);vm.runInContext(script('assets.js'),env);env.ASSETS.ready=true;
  const kinds=['fresh','grad','prof','club','tour','admin','hiker','senior'];
  const npcs=kinds.map((kind,id)=>{
    const obj=new THREE.Group(),model=new THREE.Group();obj.add(model);
    Object.assign(obj.userData,{model,kind});return {id,obj,fixed:id===7};
  });
  env.__g={npcs};vm.runInContext(script('npc-looks.js'),env);
  const fire=delay=>{for(const [id,job] of [...timers])if(job.delay===delay){timers.delete(id);job.fn();}};
  const slice=()=>{if(jobs[0](0))jobs.shift();};
  const drain=()=>{while(jobs.length)slice();};
  return {env,npcs,jobs,fire,slice,drain,rain:on=>listeners['gwanak:weather']({detail:{rain:on}}),
    season:s=>{env.document.body.dataset.season=s;intervals.forEach(fn=>fn());}};
}
function meshHash(model){
  const hash=createHash('sha256');
  model.traverse(o=>{
    hash.update(JSON.stringify([o.position.toArray(),o.scale.toArray(),o.rotation.toArray()]));
    if(o.isMesh)for(const a of Object.values(o.geometry.attributes))hash.update(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));
  });
  return hash.digest('hex');
}
const seq=setup(),reference=setup(),api=seq.env.NPCLooks;
const originals=seq.npcs.map(n=>n.obj.userData.model);
seq.fire(300);seq.slice();
assert.notEqual(seq.npcs[0].obj.userData.model,originals[0]);
assert.equal(seq.npcs[1].obj.userData.model,originals[1]);
seq.rain(true);seq.rain(false);seq.rain(true);seq.fire(400);seq.slice();
seq.season('winter');assert.equal(seq.jobs.length,1);seq.drain();
const ref=reference.env.NPCLooks;ref.season='winter';ref.rain=true;
assert.equal(ref.apply(),6,'public apply rebuilds all eligible people synchronously');
assert.deepEqual([api.stats.season,api.stats.rain,api.stats.npcs],['winter',true,6]);
assert.equal(JSON.stringify(api.stats.count),JSON.stringify(ref.stats.count));
for(let i=0;i<seq.npcs.length;i++){
  const a=seq.npcs[i],b=reference.npcs[i];
  assert.equal(JSON.stringify(a._look),JSON.stringify(b._look));
  assert.equal(meshHash(a.obj.userData.model),meshHash(b.obj.userData.model));
}
assert.equal(seq.npcs[6].obj.userData.model,originals[6]);assert.equal(seq.npcs[7].obj.userData.model,originals[7]);
seq.rain(false);seq.fire(400);seq.slice();assert.equal(api.apply(),6);
const models=seq.npcs.map(n=>n.obj.userData.model);seq.drain();
seq.npcs.forEach((n,i)=>assert.equal(n.obj.userData.model,models[i]));
const assets=seq.env.ASSETS;
const original=assets.makePerson;
assets.makePerson=()=>{throw Error('outfit failed');};
assert.throws(()=>api.apply(),/outfit failed/);
assert.equal(seq.npcs[0].obj.userData.model,models[0]);
assert.ok(seq.npcs[0].obj.children.includes(models[0]));
assets.makePerson=original;
assert.throws(()=>assets.makePerson('fresh',{get h(){throw Error('invalid height');}},17),/invalid height/);
const untouched=setup().env.ASSETS;
// The seeded rebuilds interleaved above must leave the next ordinary appearance intact.
for(let i=0;i<2;i++)assert.equal(meshHash(seq.env.ASSETS.makePerson('fresh')),meshHash(untouched.makePerson('fresh')));
console.log('NPC outfit scheduling, deterministic models and shared RNG passed');

// The idle-loaded art studio can arrive while the ordinary spring pass is running.
const joined=setup(),j=joined.env,n=j.__g.npcs;
n.forEach(person=>{person.name='NPC '+person.id;person.arch=person.obj.userData.kind;});
const fixed=n[7].obj.userData.model;
const cat={name:'Cheese',isCat:true,obj:new THREE.Group(),color:'#f3a64a'};
j.__g.CATS=[cat];
const refreshed=[];
j.NpcPossess={refreshBody(target){if(target===n[1])refreshed.push(JSON.stringify(target._look));}};
const noop=()=>{};
j.PlayKit={L:a=>a,E:a=>a,T:(f,fallback)=>{try{return f();}catch{return fallback;}},
  store:(name,init)=>({S:init(),save:noop}),ready:fn=>fn(j.__g),X:()=>null,entry:noop,cap:noop};
joined.fire(300);joined.slice();
vm.runInContext(script('npc-art.js'),j);
assert.equal(joined.jobs.length,1);
const art=j.NpcArt;
art.setArt(n[1],{top:'#123456',hand:'none'},{quiet:true});
joined.drain();
assert.equal(n[1]._look.top,'#123456');
assert.ok(n[0]._art&&n[6]._art&&cat.model,'idle handoff updates visited people, uniforms and cats');
assert.equal(n[7].obj.userData.model,fixed);
const made=j.ASSETS.makePerson;let rebuilds=0;
j.ASSETS.makePerson=(...args)=>{rebuilds++;return made(...args);};
joined.rain(true);joined.fire(400);joined.slice();
assert.equal(rebuilds,1);
art.setArt(n[1],{top:'#abcdef'},{quiet:true});
joined.season('winter');joined.drain();
assert.equal(n[1]._look.top,'#abcdef');assert.ok(n[1]._look.extra.includes('rainumb'));
assert.equal(refreshed.at(-1),JSON.stringify(n[1]._look));
const dryCat=cat.model;
assert.equal(j.NPCLooks.apply(),6);
assert.notEqual(cat.model,dryCat);
assert.equal(n[1]._look.top,'#abcdef');
art.S().autoStyle=false;
const untouchedUniform=n[6].obj.userData.model,untouchedCat=cat.model;
joined.rain(false);joined.fire(400);joined.drain();
assert.equal(n[1]._look.top,'#abcdef');assert.ok(!n[1]._look.extra.includes('rainumb'));
assert.equal(n[6].obj.userData.model,untouchedUniform);assert.equal(cat.model,untouchedCat);
assert.equal(JSON.stringify(n[0]._look),JSON.stringify(j.NPCLooks.lookOf(n[0])));
assert.equal(meshHash(j.ASSETS.makePerson('fresh')),meshHash(setup().env.ASSETS.makePerson('fresh')));
const restored=n[1].obj.userData.model;
j.ASSETS.makePerson=()=>{throw Error('art build failed');};
assert.throws(()=>art.applyNPC(n[1],true),/art build failed/);
assert.equal(n[1].obj.userData.model,restored);assert.ok(n[1].obj.children.includes(restored));
console.log('NPC studio, rain, possession refresh and outfit queue integration passed');
