// Real server vehicle state machine, in memory only.
import assert from "node:assert/strict";
import {SharedVehicles} from "../server/vehicles.js";
const db=new Map(),copy=x=>JSON.parse(JSON.stringify(x));
const world={store:{async get(k){return db.get(k)||[];},async put(k,v){db.set(k,copy(v));}},byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,bcastCh(){},queueP(){},keep(){},log(){},defer(){}};
let cars=new SharedVehicles(world);
const connect=id=>{const c={st:{id,ch:1,cars:true,x:1,z:1},out:[],send(s){this.out.push(JSON.parse(s));}};world.byId.set(id,c);world.conns.add(c);return c;};
const a=connect("q-owner"),b=connect("q-guest"),id="own:q-owner:quadruped";
const spawn={op:"summon",id,source:"owned",model:"quadruped",kind:"car",x:1,z:1,yaw:0,hp:87};
await cars.handle(b,spawn);assert.equal(b.out.at(-1).reason,"owner");
await cars.handle(a,spawn);assert.equal(a.out.at(-1).ok,1);assert.equal(a.st.r,8);
const q=cars.car(a);assert.equal(q.model,"quadruped");assert.equal(q.hp,87);
await cars.handle(b,{op:"ride",id});assert.equal(b.out.at(-1).reason,"full");assert.deepEqual(q.passengers,[]);
assert.equal(cars.acceptPose(q,{x:1,z:1,yaw:0,v:0,alt:1}),false,"ground vehicle cannot fly");
await cars.disconnect(a);assert.equal(q.driver,null);assert.equal(db.get("cars:1")[0].model,"quadruped");
cars=new SharedVehicles(world);await cars.load(cars.room(1));const restored=cars.room(1).cars.get(id);
assert.equal(restored.hp,87);assert.equal(restored.driver,null);assert.deepEqual(restored.passengers,[]);
console.log("PASS: Q-02 owner, seat limit, ground altitude, disconnect, parked reload, ride code");
