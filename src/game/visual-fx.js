// One bounded, world-space strip buffer for all four contact patches.
// Never bridge a reset, a trip onto grass, a rewind or a teleport.
class TyreMarks {
 constructor(scene){
  const t=THREE,geo=new t.BufferGeometry(),limit=1024;
  this.limit=limit;
  this.last=Array(4).fill(null);
  this.p=new t.BufferAttribute(new Float32Array(limit*12),3).setUsage(t.DynamicDrawUsage);
  this.ink=new t.BufferAttribute(new Float32Array(limit*16),4).setUsage(t.DynamicDrawUsage);
  geo.setAttribute('position',this.p);geo.setAttribute('color',this.ink);
  const uv=[],indices=[];
  for(let i=0;i<limit;i++){
    const k=i*4;indices.push(k,k+1,k+2,k+1,k+3,k+2);uv.push(0,0,1,0,0,1,1,1);
  }
  geo.setIndex(indices);geo.setAttribute('uv',new t.Float32BufferAttribute(uv,2));
  const mat=new t.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:t.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  mat.forceSinglePass=true;
  mat.onBeforeCompile=sh=>{
    sh.uniforms.rubberScuffs={value:SurfaceFilms.scuffs};
    sh.vertexShader='varying vec3 rubberPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrubberPos=vec3(position.xz,uv.x);');
    sh.fragmentShader='varying vec3 rubberPos; uniform sampler2D rubberScuffs;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float shoulder=abs(rubberPos.z-.5)*2.;
      float breakup=texture2D(rubberScuffs,vec2((rubberPos.x+rubberPos.y)*.039,
        rubberPos.z*.082+dot(rubberPos.xy,vec2(.0027,-.0041)))).r;
      float bits=texture2D(rubberScuffs,rubberPos.xy*.152).r;
      diffuseColor.a*=(1.-smoothstep(.54+bits*.4,1.,shoulder))*(.68+.76*breakup+.37*bits);`);
  };
  this.mesh=new t.Mesh(geo,mat);this.mesh.name='Rubber deposited by tyres';
  this.mesh.frustumCulled=false;this.mesh.renderOrder=1;scene.add(this.mesh);
  this.point=new t.Vector3();this.clear();
 }
 clear(){
  this.count=this.cursor=0;this.last.fill(null);
  this.mesh.geometry.setDrawRange(0,0);this.mesh.visible=false;
 }
 update(car,wheels,speed,dt,rewind){
  if(rewind){if(this.count||this.last.some(Boolean))this.clear();return;}
  if(!dt)return;
  for(let i=0;i<4;i++){
    const slip=Math.abs(car.telemetry?.slips[i]||0);
    const angle=Math.abs(car.patchAngles?.[i]||0);
    const sliding=Math.hypot(slip/.24,angle/.183);
    if(speed<4||car.contacts?.[i]!==0||sliding<1||!wheels[i]){
     this.last[i]=null;continue;
    }
    const {x,z}=wheels[i].getWorldPosition(this.point);
    const prev=this.last[i];
    const dx=prev?x-prev.x:0,dz=prev?z-prev.z:0,dist=Math.hypot(dx,dz);
    if(prev&&dist<.22)continue;
    const y=Ground.heightAt(x,-z);
    if(!Number.isFinite(y)||Math.abs(this.point.y-y)>.65){this.last[i]=null;continue}
    const ink=clamp((sliding-1)*.41,0,.54);
    const width=(i<2?.147:.16)*(.81+.32*ink+.12*Math.min(1,angle*4));
    this.last[i]={x,y,z,ink:prev?ink:0,width};
    if(!prev||dist>5||Math.abs(y-prev.y)>.55*dist)continue;
    const forwardX=dx/dist,forwardZ=dz/dist;
    const k=this.cursor*4;
    for(let j=0;j<4;j++){
     const at=j<2?prev:this.last[i],side=j%2?1:-1;
     // Reuse the previous contact's normal to close the inside of a turn.
     at.nx??=forwardZ;at.nz??=-forwardX;
     this.p.setXYZ(k+j,at.x+at.nx*at.width*side,at.y+.012,at.z+at.nz*at.width*side);
     this.ink.setXYZW(k+j,.012,.013,.014,at.ink);
    }
    this.cursor=(this.cursor+1)%this.limit;
    this.count=Math.min(this.count+1,this.limit);
    this.p.needsUpdate=true;this.ink.needsUpdate=true;
    this.mesh.visible=true;this.mesh.geometry.setDrawRange(0,this.count*6);
  }
 }
}

class RingkoVisualFX {
 constructor(scene){
  this.marks=new TyreMarks(scene);this.T=THREE;this.scene=scene;this.seed=0x39ab41c7;this.clock=0;this.lastShift=0;this.lastBottom=0;
  this.lastAudioBackfire=0;this.heat=new Float32Array(4);this.emit=new Float32Array(4);
  this.dummy=new THREE.Object3D();this.v0=new THREE.Vector3();this.v1=new THREE.Vector3();this.v2=new THREE.Vector3();
  this.kinds={
   dust:{size:60,geometry:new THREE.SphereGeometry(1,7,5),material:new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.22,depthWrite:false,toneMapped:false})},
   gravel:{size:72,geometry:new THREE.DodecahedronGeometry(.045,0),material:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,metalness:0})},
   grass:{size:56,geometry:new THREE.ConeGeometry(.022,.13,4),material:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.96})},
   spark:{size:42,geometry:new THREE.SphereGeometry(.022,6,5),material:new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,toneMapped:false})}
  };
  for(const [name,kind] of Object.entries(this.kinds)){
   kind.mesh=new THREE.InstancedMesh(kind.geometry,kind.material,kind.size);kind.mesh.count=kind.size;
   kind.mesh.frustumCulled=false;kind.mesh.castShadow=false;kind.mesh.receiveShadow=false;
   kind.parts=Array.from({length:kind.size},()=>({life:0,max:1,size:0,spin:0,pos:new THREE.Vector3(),vel:new THREE.Vector3(),color:new THREE.Color()}));
   kind.cursor=0;scene.add(kind.mesh);
  }
  this.flameMap=this.makeFlameTexture();this.flames=[];this.brakes=[];this.car=null;this.carIndex=-1;
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 makeFlameTexture(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;const c=canvas.getContext('2d');
  const g=c.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(24,92,255,0)');g.addColorStop(.20,'rgba(55,167,255,.56)');g.addColorStop(.43,'rgba(255,244,213,.95)');g.addColorStop(.64,'rgba(255,147,38,.86)');g.addColorStop(1,'rgba(220,31,10,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(0,32);c.quadraticCurveTo(22,9,71,18);c.quadraticCurveTo(105,23,128,32);c.quadraticCurveTo(103,42,71,47);c.quadraticCurveTo(26,55,0,32);c.fill();
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;return tx;
 }
 attachCar(car,index){
  this.car=car;this.carIndex=index;this.lastAudioBackfire=0;this.flames=[];this.brakes=[];this.flameMap?.dispose();this.flameMap=this.makeFlameTexture();
  const rear=CARS[index].no==='88'?[[-.91,.185,-.675],[.91,.185,-.675]]:index===0?[[.99,.34,.43]]:index===1?[[-.43,.24,2.22],[.43,.24,2.22]]:[[-.48,.24,2.28],[.48,.24,2.28]];
  for(const [x,y,z] of rear){
   const material=new THREE.MeshBasicMaterial({map:this.flameMap,color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.40,.17),material);mesh.position.set(x,y,z);
   if(CARS[index].no==='88'){mesh.rotation.y=Math.sign(x)*1.06;mesh.geometry.scale(.64,.59,1)}
   mesh.visible=false;car.add(mesh);this.flames.push({mesh,until:0,peak:0});
  }
  for(const [i,wheel] of (car.userData.wheels||[]).entries()){
   const material=new THREE.MeshBasicMaterial({color:0xff3510,transparent:true,opacity:0,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
   const disc=new THREE.Mesh(new THREE.RingGeometry(.112,.169,32),material);disc.rotation.y=Math.PI/2;
   disc.position.x=Math.sign(wheel.position.x||1)*.018;wheel.add(disc);
   this.brakes.push({material,front:i===0||i===2,disc});
  }
  car.userData.visualFxCleanup=()=>{
   for(const flame of this.flames){flame.mesh.geometry.dispose();flame.mesh.material.dispose();flame.mesh.removeFromParent();}
   for(const brake of this.brakes){brake.disc.geometry.dispose();brake.material.dispose();brake.disc.removeFromParent();}
   this.flameMap?.dispose();this.flameMap=null;this.flames=[];this.brakes=[];this.car=null;
  };
 }
 spawn(name,pos,vel,life,size,color){
  const kind=this.kinds[name],i=kind.cursor,part=kind.parts[i];kind.cursor=(i+1)%kind.size;
  part.pos.copy(pos);part.vel.copy(vel);part.life=part.max=life;part.size=size;part.spin=(this.random()-.5)*8;part.color.setRGB(color[0],color[1],color[2]);kind.mesh.setColorAt(i,part.color);
 }
 spray(name,position,back,right,strength=1){
  const n=name==='gravel'?1+(this.random()<.38?1:0):1;
  for(let j=0;j<n;j++){
   const velocity=back.clone().multiplyScalar(.8+this.random()*2.4)
    .addScaledVector(right,(this.random()-.5)*2.4).add(new THREE.Vector3((this.random()-.5)*.8,.35+this.random()*1.45,(this.random()-.5)*.8));
   const stone=name==='gravel';this.spawn(name,position,velocity,stone?.30+this.random()*.42:.42+this.random()*.40,
    stone?.55+this.random()*.8:.55+this.random()*.65,stone?[.46,.39,.29]:[.38,.54,.25]);
   if(!stone&&this.random()<.65||stone&&this.random()<.35){
    const dustV=back.clone().multiplyScalar(.25+this.random()*.7).add(new THREE.Vector3((this.random()-.5)*.7,.20+this.random()*.45,(this.random()-.5)*.7));
    this.spawn('dust',position,dustV,.55+this.random()*.55,.17+this.random()*.20,[.56,.50,.39]);
   }
  }
 }
 backfire(now,strength=1){for(const flame of this.flames){flame.until=Math.max(flame.until,now+.034+this.random()*.026);flame.peak=Math.max(flame.peak,strength*(.75+this.random()*.25));}}
 update(car,model,dt,audio,camera,rewind=false){
  if(!model||!this.car)return;dt=Math.min(.05,Math.max(0,dt));this.clock+=dt;model.updateMatrixWorld(true);
  const speed=Math.abs(car.u),contacts=car.contacts||[],rates=car.rideRate||[],wheels=model.userData.wheels||[];
  this.marks.update(car,wheels,speed,dt,rewind);
  const back=this.v0.set(0,0,1).applyQuaternion(model.quaternion).normalize(),right=this.v1.set(1,0,0).applyQuaternion(model.quaternion).normalize(),up=this.v2.set(0,1,0);
  for(let i=0;i<Math.min(wheels.length,4);i++){
   const wheel=wheels[i],kind=contacts[i],debris=audio?.tyreDebris?.[i]||0;
   let type=kind===3?'gravel':kind===2?'grass':debris>.14?'gravel':'';
   const rough=Math.min(1,Math.abs(rates[i]||0)*.22);
   const spin=kind===2&&i%2?clamp((Math.abs((car.wheelOmega?.[i]||0)*.338-car.u)-1.4)/6,0,1):0;
   if(type&&(speed>3||spin>.1)){
    const rate=spin*15+(kind===3?2.0+speed*.20+rough*5:kind===2?1.3+speed*.12+rough*3:debris*(3+speed*.16));
    this.emit[i]+=rate*dt;
    const point=wheel.getWorldPosition(new THREE.Vector3()).addScaledVector(back,.16).addScaledVector(up,.045);
    while(this.emit[i]>=1){this.emit[i]-=1;this.spray(type,point,back,right,1);}
   }else this.emit[i]=Math.max(0,this.emit[i]-dt*2);
  }
  const bottom=car.bottomEvent||0;
  if(bottom>this.lastBottom){
   const p=model.localToWorld(new THREE.Vector3((car.bottomSide||0)*.33,.065,.32));
   for(let i=0;i<8+Math.round((car.bottomStrength||0)*8);i++){
    const v=back.clone().multiplyScalar(.2+this.random()*1.8).add(right.clone().multiplyScalar((this.random()-.5)*2.5))
      .add(up.clone().multiplyScalar(.4+this.random()*2.8));
    this.spawn('spark',p,v,.10+this.random()*.13,.72+this.random()*.9,[1.9,.42+.45*this.random(),.035]);
   }
  }
  this.lastBottom=bottom;
  const event=audio?.backfireEvent||0;
  if(event!==this.lastAudioBackfire){this.lastAudioBackfire=event;this.backfire(this.clock,audio.backfireStrength||.62);}
  for(let i=0;i<this.brakes.length;i++){
   const b=this.brakes[i],heat=this.heat[i],share=b.front?.31:.26,brake=car.brake||0;
   this.heat[i]=Math.max(0,Math.min(1,heat+brake*Math.min(1,speed/26)*dt*share-dt*(.055+heat*.065)));
   const h=this.heat[i],glow=Math.max(0,Math.min(1,(h-.20)/.58));
   b.material.opacity=glow*.84;b.material.color.setRGB(.62+1.75*h,.015+.28*h*h,.001+.015*h);
  }
  for(const flame of this.flames){
   const remain=flame.until-this.clock;flame.mesh.visible=remain>0;
   if(remain>0){flame.mesh.material.opacity=Math.min(1,remain/.018)*flame.peak;flame.mesh.scale.setScalar(.72+this.random()*.58);}
   else flame.peak=0;
  }
  for(const [name,kind] of Object.entries(this.kinds)){
   for(let i=0;i<kind.size;i++){
    const p=kind.parts[i];if(p.life<=0){this.dummy.position.set(0,-10000,0);this.dummy.scale.setScalar(0);}
    else{
     p.life-=dt;p.vel.y-=dt*(name==='dust'?.35:8.5);p.pos.addScaledVector(p.vel,dt);
     const f=Math.max(0,p.life/p.max),size=p.size*(name==='dust'?1.8-.85*f:f);
     this.dummy.position.copy(p.pos);this.dummy.rotation.set(p.spin*this.clock,p.spin*.31*this.clock,p.spin*.67*this.clock);
     this.dummy.scale.setScalar(Math.max(.001,size));
    }
    this.dummy.updateMatrix();kind.mesh.setMatrixAt(i,this.dummy.matrix);
   }
   kind.mesh.instanceMatrix.needsUpdate=true;if(kind.mesh.instanceColor)kind.mesh.instanceColor.needsUpdate=true;
  }
 }
}
