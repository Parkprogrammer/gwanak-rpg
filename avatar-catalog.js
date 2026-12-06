/* 통합 3D 캐릭터 확장 카탈로그 (avatar-catalog.js)
   - Quaternius 62관절 스켈레탈 아바타(campus-avatar.js) 위에서 동작하는 경량 모듈형 헤어·아우터·원단 패턴·모자·안경·가방·캠퍼스 프리셋.
   - 추가 GLB 다운로드 없이 공유 지오메트리·128x128 캐시 캔버스 텍스처만 사용해 메모리와 그리기 호출을 최소화한다.
   - 장기적으로 KAIST·공용 대학 RPG에 그대로 복제해 통일할 수 있도록 학교 중립적 API(window.AvatarCatalog)로 구성. */
(function(){
 "use strict";
 const T=window.THREE;
 if(!T)return;

 /* ---------- 1. 확장 헤어스타일 16종 (GLB 10종 + 조각 16종 = 총 26종) ----------
    좌표계: headFrame (머리 중심 y≈1.65, 눈 y≈1.666 z≈+0.125, 정수리 y≈1.78, 반지름 ≈0.13, 앞 +z) */
 const PROC_HAIRS=[
  ["p-twoblock","투블럭","Two-block"],
  ["p-comma","쉼표 머리","Comma hair"],
  ["p-dandy","댄디 컷","Dandy cut"],
  ["p-curtain","가르마 펌","Curtain perm"],
  ["p-crew","크루 컷","Crew cut"],
  ["p-wolf","울프 컷","Wolf cut"],
  ["p-afro","아프로 펌","Afro"],
  ["p-longwave","긴 웨이브","Long waves"],
  ["p-hime","히메 컷","Hime cut"],
  ["p-ccurl","C컬 단발","C-curl bob"],
  ["p-medium","중단발 레이어드","Layered medium"],
  ["p-braid","양갈래 땋기","Twin braids"],
  ["p-highpony","하이 포니테일","High ponytail"],
  ["p-halfup","반묶음","Half-up"],
  ["p-twintail","트윈테일","Twin tails"],
  ["p-messybun","올림머리 번","Messy bun"]
 ];

 const HAIR_GEO={
  sph:new T.SphereGeometry(1,14,10),
  cap:new T.SphereGeometry(1,14,10,0,Math.PI*2,0,Math.PI*0.62),
  cyl:new T.CapsuleGeometry(1,1.6,4,10),
  box:new T.BoxGeometry(1,1,1),
  tor:new T.TorusGeometry(1,0.22,6,14)
 };
 const hairMatCache=new Map();
 function hairMat(hex){
  const k=(hex||"#1d1b1a").toLowerCase();
  if(!hairMatCache.has(k))hairMatCache.set(k,new T.MeshStandardMaterial({color:k,roughness:0.86,metalness:0.02}));
  return hairMatCache.get(k);
 }
 const bandMat=new T.MeshStandardMaterial({color:"#e0607e",roughness:0.6});

 function buildProcHair(id,hex){
  const g=new T.Group();g.name="avatar-proc-hair";
  const m=hairMat(hex);
  const add=(geo,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,mat=m)=>{
   const o=new T.Mesh(geo,mat);
   o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);
   o.castShadow=false;g.add(o);return o;
  };
  // 기본 두상 덮개: 정수리·뒷통수·목덜미까지 빈틈없이 감싸 뒤에서 보거나 뛸 때 피부(대머리)가 비치지 않게
  const cap=(y=1.675,r=0.166,sy=0.155,z=-0.025)=>{
   add(HAIR_GEO.cap,0,y,z,r,sy,r*1.06);
   add(HAIR_GEO.sph,0,1.655,-0.052,r*0.97,0.148,0.138);
   add(HAIR_GEO.sph,0,1.595,-0.072,r*0.86,0.095,0.105);
  };
  if(id==="p-twoblock"){
   cap(1.685,0.168,0.156,-0.022);
   add(HAIR_GEO.sph,0,1.775,0.005,0.148,0.082,0.15);
   add(HAIR_GEO.sph,-0.058,1.73,0.085,0.076,0.044,0.06,0.15,0.2,-0.15);
   add(HAIR_GEO.sph,0.058,1.73,0.085,0.076,0.044,0.06,0.15,-0.2,0.15);
  }else if(id==="p-comma"){
   cap(1.68,0.168,0.158,-0.024);
   add(HAIR_GEO.sph,-0.062,1.74,0.082,0.078,0.05,0.064,0.2,0.3,-0.35);
   add(HAIR_GEO.sph,0.066,1.73,0.088,0.074,0.054,0.06,0.2,-0.35,0.45);
   add(HAIR_GEO.cyl,0.042,1.70,0.115,0.024,0.026,0.024,0.2,0,0.65);
  }else if(id==="p-dandy"){
   cap(1.68,0.17,0.16,-0.022);
   add(HAIR_GEO.sph,0,1.735,0.082,0.135,0.05,0.068,0.15,0,0);
   add(HAIR_GEO.sph,-0.142,1.655,0.005,0.042,0.082,0.078);
   add(HAIR_GEO.sph,0.142,1.655,0.005,0.042,0.082,0.078);
  }else if(id==="p-curtain"){
   cap(1.68,0.17,0.16,-0.024);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.078,1.705,0.088,0.042,0.048,0.04,0.25,-s*0.25,s*0.35);
    add(HAIR_GEO.sph,s*0.138,1.64,0.0,0.046,0.092,0.084);
   }
  }else if(id==="p-crew"){
   add(HAIR_GEO.cap,0,1.675,-0.022,0.16,0.148,0.164);
   add(HAIR_GEO.sph,0,1.65,-0.052,0.152,0.136,0.132);
   add(HAIR_GEO.sph,0,1.595,-0.068,0.132,0.085,0.098);
  }else if(id==="p-wolf"){
   cap(1.68,0.17,0.16,-0.024);
   add(HAIR_GEO.sph,0,1.74,0.08,0.125,0.048,0.064);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.135,1.585,-0.045,0.048,0.082,0.052,0.15,0,s*0.15);
   add(HAIR_GEO.cyl,0,1.51,-0.125,0.115,0.095,0.052,0.18,0,0);
  }else if(id==="p-afro"){
   add(HAIR_GEO.sph,0,1.72,-0.025,0.24,0.22,0.235);
   for(const [x,y,z] of [[-0.15,1.76,0.05],[0.15,1.76,0.05],[0,1.87,-0.02],[-0.16,1.66,-0.10],[0.16,1.66,-0.10],[0,1.70,-0.18]]){
    add(HAIR_GEO.sph,x,y,z,0.092,0.092,0.092);
   }
  }else if(id==="p-longwave"){
   cap(1.68,0.168,0.158,-0.024);
   add(HAIR_GEO.sph,0,1.735,0.08,0.122,0.044,0.06);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.144,1.54,0.0,0.048,0.115,0.052,0.05,0,s*0.08);
    add(HAIR_GEO.cyl,s*0.148,1.39,-0.025,0.052,0.10,0.052,-0.08,0,-s*0.1);
   }
   add(HAIR_GEO.cyl,0,1.43,-0.135,0.148,0.165,0.065,0.12,0,0);
   add(HAIR_GEO.sph,0,1.28,-0.15,0.155,0.085,0.072);
  }else if(id==="p-hime"){
   cap(1.68,0.168,0.158,-0.024);
   add(HAIR_GEO.box,0,1.73,0.092,0.205,0.054,0.05);
   for(const s of [-1,1])add(HAIR_GEO.box,s*0.145,1.585,0.032,0.048,0.165,0.064);
   add(HAIR_GEO.box,0,1.42,-0.13,0.27,0.34,0.072,0.06,0,0);
  }else if(id==="p-ccurl"){
   cap(1.68,0.168,0.158,-0.024);
   add(HAIR_GEO.sph,0,1.732,0.08,0.118,0.042,0.06);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.146,1.58,-0.005,0.048,0.085,0.056,0,0,s*0.12);
    add(HAIR_GEO.sph,s*0.134,1.49,0.01,0.052,0.048,0.06);
   }
   add(HAIR_GEO.sph,0,1.52,-0.125,0.152,0.115,0.075);
  }else if(id==="p-medium"){
   cap(1.68,0.168,0.158,-0.024);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.145,1.55,0.0,0.046,0.10,0.054,0.06,0,s*0.09);
    add(HAIR_GEO.sph,s*0.068,1.735,0.085,0.072,0.044,0.058,0.15,-s*0.2,s*0.2);
   }
   add(HAIR_GEO.cyl,0,1.49,-0.13,0.146,0.125,0.062,0.1,0,0);
  }else if(id==="p-braid"){
   cap(1.68,0.168,0.156,-0.024);
   add(HAIR_GEO.sph,0,1.735,0.08,0.118,0.042,0.06);
   for(const s of [-1,1]){
    for(let k=0;k<4;k++)add(HAIR_GEO.sph,s*(0.145+k*0.006),1.57-k*0.068,0.025+k*0.008,0.04-k*0.004,0.044,0.04-k*0.004);
    add(HAIR_GEO.tor,s*0.162,1.34,0.05,0.022,0.022,0.022,Math.PI/2,0,0,bandMat);
   }
  }else if(id==="p-highpony"){
   cap(1.68,0.166,0.155,-0.024);
   add(HAIR_GEO.tor,0,1.785,-0.125,0.034,0.034,0.034,Math.PI/2.5,0,0,bandMat);
   add(HAIR_GEO.cyl,0,1.69,-0.20,0.056,0.12,0.056,0.42,0,0);
   add(HAIR_GEO.sph,0,1.53,-0.25,0.048,0.058,0.048);
  }else if(id==="p-halfup"){
   cap(1.68,0.168,0.158,-0.024);
   add(HAIR_GEO.sph,0,1.775,-0.11,0.06,0.052,0.056);
   add(HAIR_GEO.tor,0,1.765,-0.105,0.038,0.038,0.038,Math.PI/3,0,0,bandMat);
   add(HAIR_GEO.cyl,0,1.46,-0.135,0.145,0.155,0.064,0.12,0,0);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.142,1.55,0.0,0.04,0.09,0.046,0,0,s*0.06);
  }else if(id==="p-twintail"){
   cap(1.68,0.168,0.156,-0.024);
   add(HAIR_GEO.sph,0,1.735,0.08,0.118,0.042,0.06);
   for(const s of [-1,1]){
    add(HAIR_GEO.tor,s*0.158,1.71,-0.05,0.028,0.028,0.028,0,Math.PI/2,0,bandMat);
    add(HAIR_GEO.cyl,s*0.205,1.57,-0.07,0.05,0.115,0.05,0.12,0,s*0.24);
   }
  }else if(id==="p-messybun"){
   cap(1.68,0.166,0.155,-0.024);
   add(HAIR_GEO.sph,0,1.855,-0.05,0.084,0.072,0.08);
   add(HAIR_GEO.tor,0,1.815,-0.045,0.05,0.05,0.05,Math.PI/2,0,0,bandMat);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.138,1.60,0.055,0.022,0.048,0.022,0.1,0,s*0.08);
  }
  return g;
 }

 /* ---------- 2. 아우터 / 레이어드 외투 12종 (상의 스키닝 껍질 공유) ---------- */
 const OUTERS=[
  ["none","안 입기","None",null,0],
  ["blackpad","블랙 롱패딩","Black puffer","#1e2128",0.026],
  ["whitepad","화이트 패딩","White puffer","#eceef2",0.026],
  ["pinkpad","핑크 숏패딩","Pink puffer","#e8a6bc",0.024],
  ["camelcoat","카멜 코트","Camel coat","#b98b5b",0.016],
  ["navycoat","네이비 코트","Navy coat","#1c2b4a",0.016],
  ["fleece","크림 플리스","Cream fleece","#efe8d8",0.020],
  ["cardigan","와인 가디건","Wine cardigan","#722637",0.013],
  ["denim","데님 재킷","Denim jacket","#3d5e8c",0.014],
  ["labcoat","실험실 가운","Lab coat","#f7f8fa",0.015],
  ["leather","레더 재킷","Leather jacket","#202226",0.015],
  ["parka","올리브 야상","Field parka","#4b5842",0.018]
 ];

 const shellGeoCache=new Map(),shellMatCache=new Map();
 const INNER_BONE=/hand|thumb|index|middle|ring|pinky|finger/i,NECK_BONE=/neck|head/i;
 const cmp=(a,i,c)=>c===0?a.getX(i):c===1?a.getY(i):c===2?a.getZ(i):a.getW(i);
 function getShellGeo(mesh,t){
  const g=mesh.geometry,k=g.uuid+"|"+t;
  if(shellGeoCache.has(k))return shellGeoCache.get(k);
  g.computeBoundingBox?.();const bb=g.boundingBox,H=Math.max(1e-3,bb.max.y-bb.min.y),u=t*H/0.62;
  const pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const np=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3),bones=mesh.skeleton.bones;
  for(let i=0;i<pos.count;i++){
   let bi=0,bw=-1;for(let c=0;c<4;c++){const w=cmp(sw,i,c);if(w>bw){bw=w;bi=cmp(si,i,c);}}
   const bn=bones[bi]?.name||"",d=INNER_BONE.test(bn)?-u*0.6:NECK_BONE.test(bn)?u*0.4:u;
   np.setXYZ(i,pos.getX(i)+nor.getX(i)*d,pos.getY(i)+nor.getY(i)*d,pos.getZ(i)+nor.getZ(i)*d);
  }
  const out=g.clone();out.setAttribute("position",np);
  shellGeoCache.set(k,out);return out;
 }
 function getShellMat(hex,id){
  const k=id+"|"+hex;
  if(!shellMatCache.has(k)){
   const rough=id==="leather"?0.38:id==="blackpad"||id==="whitepad"||id==="pinkpad"?0.62:0.86;
   const metal=id==="leather"?0.18:0.02;
   shellMatCache.set(k,new T.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal}));
  }
  return shellMatCache.get(k);
 }

 /* ---------- 3. 상의 원단 패턴 10종 (128x128 캐시 CanvasTexture, 드로우콜 0 증가) ---------- */
 const PATTERNS=[
  ["solid","무지","Solid"],
  ["stripe","스트라이프","Stripes"],
  ["plaid","체크 셔츠","Plaid"],
  ["argyle","아가일 니트","Argyle"],
  ["dots","도트","Polka dots"],
  ["denim","데님 원단","Denim"],
  ["rugby","럭비 줄무늬","Rugby"],
  ["camo","카모플라주","Camo"],
  ["block","컬러블록","Colorblock"],
  ["campus","캠퍼스 프린트","Campus 1946"]
 ];
 const patTexCache=new Map();
 function patternTexture(patId,baseHex){
  if(!patId||patId==="solid")return null;
  const key=patId+"|"+(baseHex||"#ffffff").toLowerCase();
  if(patTexCache.has(key))return patTexCache.get(key);
  const c=document.createElement("canvas");c.width=c.height=128;
  const x=c.getContext("2d"),col=new T.Color(baseHex||"#d8dde6");
  const light="#"+col.clone().lerp(new T.Color(0xffffff),0.55).getHexString();
  const dark="#"+col.clone().multiplyScalar(0.55).getHexString();
  const accent="#"+col.clone().offsetHSL(0.08,0.15,-0.15).getHexString();
  x.fillStyle=baseHex||"#d8dde6";x.fillRect(0,0,128,128);
  if(patId==="stripe"){
   x.fillStyle=light;for(let y=0;y<128;y+=16)x.fillRect(0,y,128,6);
  }else if(patId==="plaid"){
   x.fillStyle=dark;x.globalAlpha=0.55;for(let i=0;i<128;i+=32){x.fillRect(i,0,10,128);x.fillRect(0,i,128,10);}
   x.fillStyle=light;x.globalAlpha=0.65;for(let i=16;i<128;i+=32){x.fillRect(i,0,3,128);x.fillRect(0,i,128,3);}
   x.globalAlpha=1;
  }else if(patId==="argyle"){
   for(let r=0;r<4;r++)for(let q=0;q<4;q++){
    x.fillStyle=(r+q)%2?dark:light;x.beginPath();
    const cx=q*32+16,cy=r*32+16;x.moveTo(cx,cy-15);x.lineTo(cx+15,cy);x.lineTo(cx,cy+15);x.lineTo(cx-15,cy);x.closePath();x.fill();
   }
  }else if(patId==="dots"){
   x.fillStyle=light;for(let r=0;r<4;r++)for(let q=0;q<4;q++){x.beginPath();x.arc(q*32+(r%2?16:0)+8,r*32+16,5,0,7);x.fill();}
  }else if(patId==="denim"){
   x.fillStyle=light;x.globalAlpha=0.22;for(let y=0;y<128;y+=4)for(let px=(y%8?0:2);px<128;px+=6)x.fillRect(px,y,3,2);
   x.fillStyle=dark;for(let y=2;y<128;y+=6)x.fillRect(0,y,128,1);x.globalAlpha=1;
  }else if(patId==="rugby"){
   x.fillStyle=dark;x.fillRect(0,0,128,32);x.fillRect(0,64,128,32);
   x.fillStyle=light;x.fillRect(0,30,128,5);x.fillRect(0,94,128,5);
  }else if(patId==="camo"){
   const blobs=[[18,22,26,18,dark],[76,18,34,20,accent],[48,66,36,22,dark],[105,82,28,24,light],[18,104,32,20,accent],[82,110,30,18,dark]];
   for(const [bx,by,rw,rh,cl] of blobs){x.fillStyle=cl;x.beginPath();x.ellipse(bx,by,rw,rh,0.4,0,7);x.fill();}
  }else if(patId==="block"){
   x.fillStyle=dark;x.fillRect(0,0,128,52);x.fillStyle=light;x.fillRect(0,52,128,14);
  }else if(patId==="campus"){
   x.fillStyle=light;x.fillRect(0,22,128,4);x.fillRect(0,102,128,4);
   x.font="900 22px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("VERITAS",64,56);
   x.font="700 15px system-ui,sans-serif";x.fillText("1946",64,82);
  }
  const tex=new T.CanvasTexture(c);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2.5,2.5);tex.colorSpace=T.SRGBColorSpace;
  patTexCache.set(key,tex);return tex;
 }

 /* ---------- 4. 모자·안경·가방 소품 (headFrame / chestBone 부착, 공유 지오메트리) ---------- */
 const HATS=[
  ["none","없음","None"],["cap","야구 모자","Cap"],["beanie","비니","Beanie"],["bucket","버킷햇","Bucket hat"],
  ["beret","베레모","Beret"],["headphones","헤드폰","Headphones"],["catears","고양이 귀","Cat ears"],
  ["bunny","토끼 귀","Bunny ears"],["sprout","새싹","Sprout"],["gradcap","학사모","Grad cap"]
 ];
 const GLASSES=[
  ["none","없음","None"],["horn","뿔테 안경","Glasses"],["round","동그란 안경","Round glasses"],["sun","선글라스","Sunglasses"]
 ];
 const BAGS=[
  ["none","없음","None"],["backpack","백팩","Backpack"],["tote","에코백","Tote bag"],["cross","크로스백","Crossbody"]
 ];
 const propMatCache=new Map();
 const pMat=(hex,rough=0.75,op=1)=>{
  const k=hex+"|"+rough+"|"+op;
  if(!propMatCache.has(k))propMatCache.set(k,new T.MeshStandardMaterial({color:hex,roughness:rough,transparent:op<1,opacity:op}));
  return propMatCache.get(k);
 };
 const PG={
  box:new T.BoxGeometry(1,1,1),
  sph:new T.SphereGeometry(1,14,10),
  cyl:new T.CylinderGeometry(1,1,1,14),
  cone:new T.ConeGeometry(1,1,12),
  tor:new T.TorusGeometry(1,0.16,6,14)
 };
 function buildHat(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-hat";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="cap"){
   add(PG.sph,pMat("#1f2e4d"),0,1.74,-0.01,0.155,0.105,0.16);
   add(PG.box,pMat("#16223a"),0,1.725,0.135,0.22,0.02,0.14,0.12,0,0);
  }else if(id==="beanie"){
   add(PG.sph,pMat("#8c2d3b"),0,1.755,-0.01,0.155,0.125,0.158);
   add(PG.tor,pMat("#6f202d"),0,1.72,-0.01,0.148,0.148,0.18,Math.PI/2,0,0);
   add(PG.sph,pMat("#f0ece4"),0,1.88,-0.01,0.042,0.042,0.042);
  }else if(id==="bucket"){
   add(PG.cyl,pMat("#d8ccb4"),0,1.775,-0.01,0.145,0.10,0.145);
   add(PG.cyl,pMat("#cbbca0"),0,1.73,-0.01,0.215,0.018,0.215);
  }else if(id==="beret"){
   add(PG.sph,pMat("#2a2830"),0.03,1.785,-0.02,0.175,0.068,0.175,0.08,0,-0.22);
   add(PG.cyl,pMat("#2a2830"),0.04,1.845,-0.02,0.01,0.035,0.01);
  }else if(id==="headphones"){
   add(PG.tor,pMat("#2b2f38",0.4),0,1.71,0,0.155,0.155,0.12,0,0,0);
   for(const s of [-1,1])add(PG.cyl,pMat("#e9776b",0.4),s*0.155,1.655,0,0.045,0.04,0.055,0,0,Math.PI/2);
  }else if(id==="catears"){
   for(const s of [-1,1]){
    add(PG.cone,pMat("#242428"),s*0.095,1.84,0.01,0.048,0.095,0.04,0,0,-s*0.28);
    add(PG.cone,pMat("#f2a6b6"),s*0.095,1.835,0.024,0.028,0.06,0.02,0,0,-s*0.28);
   }
  }else if(id==="bunny"){
   for(const s of [-1,1]){
    add(PG.sph,pMat("#f6f4f0"),s*0.065,1.91,-0.01,0.036,0.125,0.028,0,0,-s*0.14);
    add(PG.sph,pMat("#f5b0c0"),s*0.065,1.905,0.008,0.02,0.09,0.016,0,0,-s*0.14);
   }
  }else if(id==="sprout"){
   add(PG.cyl,pMat("#4a8f3d"),0,1.85,0,0.01,0.09,0.01);
   add(PG.sph,pMat("#6cc24a"),-0.045,1.895,0,0.045,0.018,0.026,0,0,0.45);
   add(PG.sph,pMat("#6cc24a"),0.045,1.895,0,0.045,0.018,0.026,0,0,-0.45);
  }else if(id==="gradcap"){
   add(PG.cyl,pMat("#1b1f2a"),0,1.76,-0.01,0.14,0.065,0.14);
   add(PG.box,pMat("#1b1f2a"),0,1.805,-0.01,0.28,0.018,0.28,0,Math.PI/4,0);
   add(PG.cyl,pMat("#d4af37",0.35),0.15,1.75,0.02,0.012,0.11,0.012);
  }
  return g;
 }
 function buildGlasses(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-glasses";
  const add=(geo,mat,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;};
  const frame=pMat(id==="round"?"#c8a24a":"#181a1f",0.35);
  const lens=id==="sun"?pMat("#151922",0.2,0.88):pMat("#cfe8f8",0.15,0.34);
  if(id==="round"){
   for(const s of [-1,1]){
    add(PG.tor,frame,s*0.052,1.666,0.136,0.036,0.036,0.028);
    add(PG.sph,lens,s*0.052,1.666,0.135,0.032,0.032,0.008);
   }
   add(PG.box,frame,0,1.668,0.136,0.032,0.008,0.01);
  }else{
   for(const s of [-1,1]){
    add(PG.box,frame,s*0.054,1.666,0.136,0.082,0.054,0.014);
    add(PG.box,lens,s*0.054,1.666,0.141,0.068,0.04,0.008);
   }
   add(PG.box,frame,0,1.672,0.138,0.032,0.012,0.012);
  }
  return g;
 }
 function buildBag(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-bag";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="backpack"){
   add(PG.box,pMat("#2c384d"),0,0.02,-0.175,0.28,0.36,0.14);
   add(PG.box,pMat("#1f2838"),0,-0.07,-0.25,0.22,0.15,0.04);
  }else if(id==="tote"){
   add(PG.box,pMat("#efe9dc"),0.22,-0.14,0.02,0.08,0.26,0.26);
   add(PG.tor,pMat("#d8ceb8"),0.20,0.03,0.02,0.08,0.11,0.04,0,Math.PI/2,0);
  }else if(id==="cross"){
   add(PG.box,pMat("#4a372a"),0.19,-0.16,0.05,0.08,0.20,0.22);
   add(PG.box,pMat("#32251c"),0,0.0,0.01,0.03,0.52,0.26,0,0,0.72);
  }
  return g;
 }

 /* ---------- 5. 확장 캠퍼스 프리셋 12종 ---------- */
 const EXTRA_PRESETS=[
  {id:"snu-varsity-m",body:"m",label:["서울대 과잠 (남)","SNU Varsity (M)"],head:"m-casualhoodie-head",top:"m-casualhoodie-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-comma",varsity:true,outer:"none",pat:"solid",hat:"none",glass:"none",bag:"backpack",colors:{top:"#0f0f70",bottom:"#242830",hair:"#1d1b1a"}},
  {id:"snu-varsity-f",body:"f",label:["서울대 과잠 (여)","SNU Varsity (F)"],head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",hair:"p-longwave",varsity:true,outer:"none",pat:"solid",hat:"none",glass:"none",bag:"tote",colors:{top:"#0f0f70",bottom:"#242830",hair:"#2b211c"}},
  {id:"eng-plaid",body:"m",label:["공대 체크셔츠","Eng. Plaid"],head:"m-casual2-head",top:"m-casual2-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-twoblock",varsity:false,outer:"none",pat:"plaid",hat:"none",glass:"horn",bag:"backpack",colors:{top:"#3b5b8a",bottom:"#2f3e55",hair:"#1d1b1a"}},
  {id:"winter-pad-f",body:"f",label:["겨울 롱패딩","Winter Puffer"],head:"f-casual-head",top:"f-casual-top",legs:"f-suit-legs",feet:"f-suit-feet",hair:"p-ccurl",varsity:false,outer:"whitepad",pat:"solid",hat:"beanie",glass:"none",bag:"cross",colors:{top:"#2b2f36",bottom:"#1f2430",hair:"#3a2618"}},
  {id:"grad-lab",body:"m",label:["실험실 대학원생","Lab Grad"],head:"m-suit-head",top:"m-suit-top",legs:"m-suit-legs",feet:"m-suit-feet",hair:"p-dandy",varsity:false,outer:"labcoat",pat:"solid",hat:"none",glass:"round",bag:"backpack",colors:{top:"#4a5568",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"lib-cardigan",body:"f",label:["도서관 가디건","Library Knit"],head:"f-suit-head",top:"f-casual-top",legs:"f-formal-legs",feet:"f-formal-feet",hair:"p-halfup",varsity:false,outer:"cardigan",pat:"argyle",hat:"beret",glass:"round",bag:"tote",colors:{top:"#d8d2c4",bottom:"#3d3a33",hair:"#4a3b33"}},
  {id:"street-denim",body:"m",label:["스트릿 데님","Street Denim"],head:"m-casualhoodie-head",top:"m-casualhoodie-top",legs:"m-punk-legs",feet:"m-punk-feet",hair:"p-wolf",varsity:false,outer:"denim",pat:"stripe",hat:"cap",glass:"sun",bag:"cross",colors:{top:"#f2f2f2",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"art-studio",body:"f",label:["미대 감성","Arts Studio"],head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",hair:"p-hime",varsity:false,outer:"camelcoat",pat:"dots",hat:"beret",glass:"none",bag:"tote",colors:{top:"#2b2f36",bottom:"#5d5a52",hair:"#1d1b1a"}},
  {id:"campus-fleece",body:"m",label:["캠퍼스 플리스","Campus Fleece"],head:"m-casual2-head",top:"m-casual2-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-curtain",varsity:false,outer:"fleece",pat:"rugby",hat:"headphones",glass:"none",bag:"backpack",colors:{top:"#2f7d5b",bottom:"#344b5e",hair:"#3a2618"}},
  {id:"spring-picnic",body:"f",label:["봄 피크닉","Spring Picnic"],head:"f-formal-head",top:"f-formal-top",legs:"f-formal-legs",feet:"f-formal-feet",hair:"p-braid",varsity:false,outer:"none",pat:"stripe",hat:"bucket",glass:"none",bag:"tote",colors:{top:"#f2a6b6",bottom:"#f2f2f2",hair:"#6b4426"}},
  {id:"biker-leather",body:"m",label:["레더 라이더","Leather Rider"],head:"m-punk-head",top:"m-punk-top",legs:"m-punk-legs",feet:"m-punk-feet",hair:"p-crew",varsity:false,outer:"leather",pat:"solid",hat:"none",glass:"sun",bag:"none",colors:{top:"#202226",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"grad-ceremony",body:"f",label:["졸업식","Graduation"],head:"f-suit-head",top:"f-suit-top",legs:"f-suit-legs",feet:"f-suit-feet",hair:"p-messybun",varsity:false,outer:"navycoat",pat:"solid",hat:"gradcap",glass:"none",bag:"none",colors:{top:"#1c2b4a",bottom:"#1f2430",hair:"#1d1b1a"}}
 ];

 window.AvatarCatalog={
  PROC_HAIRS,OUTERS,PATTERNS,HATS,GLASSES,BAGS,EXTRA_PRESETS,
  isProcHair:id=>typeof id==="string"&&id.startsWith("p-")&&PROC_HAIRS.some(h=>h[0]===id),
  buildProcHair,getShellGeo,getShellMat,patternTexture,buildHat,buildGlasses,buildBag
 };
})();
