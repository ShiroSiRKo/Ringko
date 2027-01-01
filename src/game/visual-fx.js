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
   dust:this.dustPool(),
   gravel:{size:144,geometry:new THREE.DodecahedronGeometry(.027,0),material:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.94,metalness:0})},
   grass:{size:96,geometry:new THREE.ConeGeometry(.013,.086,4),material:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96})},
   spark:{size:42,geometry:new THREE.SphereGeometry(.022,6,5),material:new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})}
  };
  for(const [name,kind] of Object.entries(this.kinds)){
   kind.mesh=new THREE.InstancedMesh(kind.geometry,kind.material,kind.size);kind.mesh.count=0;
   kind.mesh.setColorAt(0,new THREE.Color());
   kind.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   kind.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
   kind.mesh.frustumCulled=false;kind.mesh.castShadow=false;kind.mesh.receiveShadow=false;
   kind.parts=Array.from({length:kind.size},()=>({life:0,max:1,size:0,spin:0,pos:new THREE.Vector3(),vel:new THREE.Vector3(),color:new THREE.Color()}));
   // The world-space dust pool has one shared sorting centre. It can still
   // be on the last gravel trap. Composite after transparent rear lenses,
   // retaining depth testing against the body, terrain and other solids.
   if(name==='dust'){kind.mesh.renderOrder=4;kind.mesh.userData.dust67=true}
   kind.cursor=0;scene.add(kind.mesh);
  }
  this.pools=Object.values(this.kinds);
  this.contact=new THREE.Vector3();this.velocity=new THREE.Vector3();
  this.flameMap=this.makeFlameTexture();this.flames=[];this.brakes=[];this.car=null;this.carIndex=-1;
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 // One instanced draw for soft, rotating puffs. A small procedural opacity
 // map keeps close gravel spray from looking like translucent solid spheres.
 dustPool(){
  const T=THREE,n=96,data=new Uint8Array(n*n*4);
  const grid=Float32Array.from({length:64*64},()=>this.random());
  const noise=(x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=i+j*64;
   return (grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+64]*(1-a)+grid[k+65]*a)*b;
  };
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,p=(y*n+x)*4;
   const d=Math.hypot(u-.5,v-.5)*2;
   const f=.52*noise(4*u,4*v)+.30*noise(13*u,13*v)+.18*noise(53*u,53*v);
   const rim=clamp(1-d+.48*(f-.5),0,1);
   data[p]=data[p+1]=data[p+2]=255;
   data[p+3]=255*rim*(.38+.62*rim)*(.40+.60*f)*clamp((1-d)*9,0,1);
  }
  const map=new T.DataTexture(data,n,n);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const geometry=new T.PlaneGeometry(2,2),size=128;
  const opacity=new T.InstancedBufferAttribute(new Float32Array(size),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('puffAlpha',opacity);
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float puffAlpha; varying float vPuff;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPuff=puffAlpha;');
   shader.fragmentShader='varying float vPuff;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vPuff;');
  };
  return {geometry,material,opacity,size};
 }
 clear(){
  this.marks.clear();this.emit.set([0,.23,.46,.69]);this.heat.fill(0);
  this.lastBottom=this.lastAudioBackfire=0;
  for(const k of this.pools){
   k.active=false;k.mesh.count=0;k.mesh.visible=false;
   for(const p of k.parts)p.life=0;
  }
  for(const f of this.flames){f.mesh.visible=false;f.until=f.peak=0}
 }
 makeFlameTexture(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;const c=canvas.getContext('2d');
  const g=c.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(24,92,255,0)');g.addColorStop(.20,'rgba(55,167,255,.56)');g.addColorStop(.43,'rgba(255,244,213,.95)');g.addColorStop(.64,'rgba(255,147,38,.86)');g.addColorStop(1,'rgba(220,31,10,0)');
  c.fillStyle=g;c.beginPath();c.moveTo(0,32);c.quadraticCurveTo(22,9,71,18);c.quadraticCurveTo(105,23,128,32);c.quadraticCurveTo(103,42,71,47);c.quadraticCurveTo(26,55,0,32);c.fill();
  const tx=new THREE.CanvasTexture(canvas);tx.colorSpace=THREE.SRGBColorSpace;return tx;
 }
 attachCar(car,index){
  this.clear();this.car=car;this.carIndex=index;this.lastAudioBackfire=0;this.flames=[];this.brakes=[];this.flameMap?.dispose();this.flameMap=this.makeFlameTexture();
  const rear=CARS[index].no==='111'?[[-.277,.53,2.04],[.277,.53,2.04]]:CARS[index].no==='88'?[[-.91,.185,-.675],[.91,.185,-.675]]:index===0?[[.99,.34,.43]]:index===1?[[-.43,.24,2.22],[.43,.24,2.22]]:[[-.48,.24,2.28],[.48,.24,2.28]];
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
  part.pos.copy(pos);part.vel.copy(vel);part.life=part.max=life;part.size=size;part.spin=(this.random()-.5)*8;part.color.setRGB(color[0],color[1],color[2]);part.bounced=false;part.floor=-Infinity;kind.active=true;return part;
 }
 spray(name,position,back,right,side,travel,slide,power,residual){
  const stone=name==='gravel',vel=this.velocity;
  const outward=side*(.65+this.random()*2.6)+slide*.20;
  const sign=travel<0?-1:1;
  // Coarse fragments fall quickly. Fine grit hangs in the wake. All
  // velocities are world relative; the car moves away from the contact.
  const n=residual?1:1+Math.floor(this.random()*(stone?3:2));
  for(let j=0;j<n;j++){
   vel.copy(back).multiplyScalar(sign*(.9+this.random()*4.3*power))
    .addScaledVector(right,outward+(this.random()-.5)*2.9);
   vel.y+=.83+this.random()*(1.5+3.55*power);
   const tint=.58+this.random()*.58;
   const p=this.spawn(name,position,vel,.28+this.random()*.44,.42+this.random()*(stone?.89:.77),stone?[.36*tint,.28*tint,.18*tint]:[.18*tint,.23*tint,.067*tint]);
   p.floor=position.y-.055;
  }
  if(residual||(!stone&&this.random()>.29+.42*power))return;
  vel.copy(back).multiplyScalar(sign*(this.random()*1.8+2.3*power-Math.min(10,Math.abs(travel)*.38)))
    .addScaledVector(right,outward*.86+(this.random()-.5)*2.6);
  vel.y=.62+power*(.87+this.random()*2.65);
  const tint=.77+this.random()*.31;
  const cloud=this.spawn('dust',position,vel,(stone?.86:.48)+this.random()*.5,.58+power*.8+this.random()*.45,
   stone?[.78*tint,.63*tint,.44*tint]:[.39*tint,.31*tint,.18*tint]);
  cloud.opacity=(stone?.92:.49)*(.55+.45*power);
  cloud.pos.y+=.09;cloud.pos.addScaledVector(right,.10*side+(this.random()-.5)*.35);
 }
 backfire(now,strength=1){for(const flame of this.flames){flame.until=Math.max(flame.until,now+.034+this.random()*.026);flame.peak=Math.max(flame.peak,strength*(.75+this.random()*.25));}}
 update(car,model,dt,audio,camera,rewind=false,budget=1){
  if(!model||!this.car)return;
  dt=Math.min(.05,Math.max(0,dt));this.clock+=dt;model.updateMatrixWorld(true);
  const speed=Math.abs(car.u),contacts=car.contacts||[],rates=car.rideRate||[],wheels=model.userData.wheels||[];
  this.marks.update(car,wheels,speed,dt,rewind);
  const back=this.v0.set(0,0,1).applyQuaternion(model.quaternion).normalize(),right=this.v1.set(1,0,0).applyQuaternion(model.quaternion).normalize(),up=this.v2.set(0,1,0);
  if(rewind){
   this.clear();this.lastBottom=car.bottomEvent||0;this.lastAudioBackfire=audio?.backfireEvent||0;
   return;
  }
  for(let i=0;i<Math.min(wheels.length,4);i++){
   const kind=contacts[i],gravel=kind===3,grass=kind===2;
   const debris=audio?.tyreDebris?.[i]||0,residual=!grass&&!gravel;
   const spin=i%2?Math.abs((car.wheelOmega?.[i]??car.omegaR)*.338-car.u):0;
   const slide=Math.abs(car.v),motion=Math.hypot(speed,slide);
   if((residual&&(debris<.14||motion<3))||(motion<1.7&&spin<2.5)){
    this.emit[i]=.23*i;continue;
   }
   const power=clamp(motion*.013+slide*.031+spin*.036+Math.abs(rates[i]||0)*.08,0,1);
   const rate=residual?debris*(3+motion*.12):(gravel?9:4)+power*(gravel?32:23);
   this.emit[i]+=rate*dt*budget;
   if(this.emit[i]<1)continue;
   // Physics contact order FL, RL, FR, RR. The model pivot is at the hub.
   const point=wheels[i].getWorldPosition(this.contact).addScaledVector(back,car.u<0?-.12:.12);
   const ground=Ground.heightAt(point.x,-point.z);
   point.y=Number.isFinite(ground)&&Math.abs(ground-point.y)<.68?ground+.055:point.y-.28;
   while(this.emit[i]>=1){
    this.emit[i]--;
    this.spray(gravel||residual?'gravel':'grass',point,back,right,i<2?-1:1,car.u,car.v,power,residual);
   }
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
  // Only stream live instances. Empty pools cost no draw call on asphalt.
  for(const kind of this.pools){
   if(!kind.active)continue;
   const dust=!!kind.opacity,mesh=kind.mesh,dummy=this.dummy;
   let count=0;
   for(const p of kind.parts){
    if(p.life<=0||(p.life-=dt)<=0)continue;
    const f=p.life/p.max,age=1-f;
    if(dust){
     p.vel.multiplyScalar(Math.exp(-1.48*dt));p.vel.y+=dt*.15;
     p.pos.addScaledVector(p.vel,dt);
     const radius=p.size*(.31+1.50*Math.sqrt(age));
     dummy.quaternion.copy(camera.quaternion);
     dummy.rotateZ(p.spin*(1+age*.23));
     dummy.scale.set(radius*1.24,radius,1);
     kind.opacity.setX(count,p.opacity*f*f*clamp(age*26,0,1)*clamp((p.pos.distanceToSquared(camera.position)-.64)/4,0,1));
    }else{
     p.vel.y-=dt*9.81;p.pos.addScaledVector(p.vel,dt);
     if(p.pos.y<p.floor&&p.vel.y<0){
      if(p.bounced||kind!==this.kinds.gravel||p.vel.y>-.85){p.life=0;continue}
      p.pos.y=p.floor;p.bounced=true;p.vel.multiplyScalar(.56);p.vel.y*=-.5;
     }
     dummy.rotation.set(p.spin*this.clock,p.spin*.31*this.clock,p.spin*.67*this.clock);
     dummy.scale.setScalar(p.size*clamp(f*3,0,1));
    }
    dummy.position.copy(p.pos);dummy.updateMatrix();
    mesh.setMatrixAt(count,this.dummy.matrix);mesh.setColorAt(count++,p.color);
   }
   mesh.count=count;kind.active=mesh.visible=count>0;
   if(count){
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    if(dust)kind.opacity.needsUpdate=true;
   }
  }
 }
}
