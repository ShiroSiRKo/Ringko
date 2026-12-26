// GP installations. Positions follow the local survey datum except for movable
// event equipment, which stays in the service areas behind the safety barrier.
function buildGrandPrix(scene,quad,item){
 const T=THREE,{road,pit}=Course,cube=new T.BoxGeometry(1,1,1),loc=Ground.onPath;
 const screenFrame=0x333f46,steel=0x69767d,frame=0xa1a9ab,slab=0xa8a899;
 const up=new T.Vector3(0,1,0),mid=new T.Vector3(),delta=new T.Vector3();
 function beam(type,a,b,thick,colour){
  delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const length=delta.length();if(length<.015)return;
  mid.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  const q=new T.Quaternion().setFromUnitVectors(up,delta.normalize()),e=new T.Euler().setFromQuaternion(q,'YXZ');
  item(type,cube,colour,mid.toArray(),[thick,length,thick],-e.y,e.z,e.x);
 }
 const logos={
  'ADAC RAVENOL 24h':['#172f54','#f1ece1','#e0bd37'],
  'RAVENOL':['#1a3b6c','#f1e8b6','#e2be31'],
  'DEKRA':['#186245','#f3f1df','#d5e2d5'],
  'FALKEN':['#164354','#eff3ee','#13a9ac'],
  'Goodyear':['#174c8d','#edc236','#edc236'],
  'BILSTEIN':['#1c5386','#f2de53','#f2de53'],
  'Michael-Schumacher-S':['#a93028','#f0eeea','#a93028'],
  'HYUNDAI N':['#243443','#efefea','#c93641'],
  'HAZET':['#214568','#eff0ea','#a6cee8'],
  'AMG':['#171a1d','#edede9','#171a1d']
 };
 const labels=new Map();
 function label(name){
  if(labels.has(name))return labels.get(name);
  const c=document.createElement('canvas');c.width=768;c.height=144;
  const ctx=c.getContext('2d'),[bg,ink,trim]=logos[name];
  ctx.fillStyle=bg;ctx.fillRect(0,0,768,144);ctx.fillStyle=trim;ctx.fillRect(0,0,768,9);ctx.fillRect(0,135,768,9);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 900 104px Arial';
  if(name==='AMG'){
   ctx.textAlign='left';ctx.fillText('AMG',299,70,370);
   for(let i=0;i<5;i++){
    const x=126+i*25;
    ctx.beginPath();ctx.moveTo(x,96);ctx.lineTo(x+30,47);ctx.lineTo(x+50,47);ctx.lineTo(x+20,96);
    ctx.closePath();ctx.fill();
   }
   ctx.textAlign='center';ctx.font='bold 19px Arial';ctx.fillText('DRIVING PERFORMANCE',402,121);
  }else ctx.fillText(name,384,77,700);
  const tex=new T.CanvasTexture(c);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map:tex});labels.set(name,mat);return mat;
 }
 function board(name,center,yaw,width,height){
  const sign=new T.Mesh(new T.PlaneGeometry(width,height),label(name));
  sign.position.set(...center);sign.rotation.y=-yaw;sign.receiveShadow=true;
  scene.add(sign);return sign;
 }
 function fixture(s,side,width,height,brand,high,oblique=.89,mast=high?3.9:.19){
  const p=road.at(s),turn=p.yaw+side*oblique,clear=high?2.5:1.23;
  const d=Course.outsideFixture(s,side,width,turn,clear);
  const ground=loc(p,d),center=[ground[0],ground[1]+mast+height*.5,ground[2]];
  const dx=Math.cos(turn),dz=Math.sin(turn),bench=high?.20:.14;
  item('venueFrame',cube,screenFrame,center,[width+.10,height+.10,.18],turn);
  board(brand,[center[0]-.101*Math.sin(turn),center[1],center[2]+.101*Math.cos(turn)],turn,width,height);
  for(const off of [-width*.35,width*.35]){
   const x=center[0]+dx*off,z=center[2]+dz*off,h=Ground.heightAt(x,-z),base=Number.isFinite(h)?h:ground[1];
   const len=center[1]+height*.4-base;
   item('venueFrame',cube,steel,[x,base+len*.5,z],[bench,len,bench],turn);
   item('venueFoot',cube,slab,[x,base+.06,z],[.58,.14,.54],turn);
   if(!high)beam('venueFrame',[x,base+.08,z],[x+.43*Math.sin(turn),base+.04,z-.43*Math.cos(turn)],.07,frame);
  }
 }
 // Sponsor clusters at spectator sightlines and slow corners, with smaller
 // boards separated from the tall advertising frames.
 for(const [s,side,brand,high] of [
   [285,-1,'RAVENOL',true],[451,-1,'DEKRA',false],[480,1,'HYUNDAI N',true],
   [625,-1,'ADAC RAVENOL 24h',false],[995,1,'FALKEN',false],[1085,-1,'HYUNDAI N',true],
   [1480,1,'Goodyear',true],[1570,1,'DEKRA',false],[1985,-1,'Michael-Schumacher-S',true],
   [2300,-1,'BILSTEIN',true],[2735,-1,'RAVENOL',false],[3110,1,'FALKEN',true],
   [3655,1,'ADAC RAVENOL 24h',false],[3750,-1,'RAVENOL',true]
 ])fixture(s,side,high?7.4:4.6,high?1.65:.93,brand,high);

 // The two AMG boards sit on the outer side of the Karussell, above the rail.
 for(const station of [16094,16105])fixture(station,1,7.2,1.70,'AMG',false,1.00,1.90);

 // Static recovery crane and broadcast platform, placed on service hardstands.
 for(const [s,side,extend,colour] of [[513,1,11,0xcfa343],[1590,-1,9,0xd49837],[3587,1,12,0xdeb24e]]){
  const p=road.at(s),d=Course.outsideFixture(s,side,8,p.yaw,12),base=loc(p,d);
  const nose=p.yaw+side*.58,sn=Math.sin(nose),cs=Math.cos(nose);
  const local=(x,y,z)=>[base[0]+x*cs+z*sn,base[1]+y,base[2]+x*sn-z*cs];
  const tyre=new T.CylinderGeometry(.46,.46,.29,12);tyre.rotateZ(Math.PI/2);
  for(const x of [-1.07,1.07])for(const z of [-2.36,-1.16,1.85])
   item('venueTyre',tyre,0x25272a,local(x,.48,z),[1,1,1],nose);
  item('venueCrane',cube,0x393e40,local(0,.82,0),[2.20,.46,6.3],nose);
  item('venueCrane',cube,colour,local(0,1.40,-.08),[2.29,1.04,4.57],nose);
  item('venueCab',cube,0x485c64,local(-.29,2.12,1.88),[1.68,.74,1.27],nose);
  item('venueCrane',cube,colour,local(0,2.21,-1.42),[1.77,.59,1.49],nose);
  const heel=local(0,2.6,-1.7),tip=local(0,extend,1.1);
  beam('venueCrane',heel,tip,.38,colour);beam('venueFrame',local(0,2.0,-.5),local(0,5.5,-.42),.15,steel);
  beam('venueFrame',tip,local(0,extend-2.1,1.1),.024,0x323536);
  item('venueCrane',cube,colour,local(0,extend-2.20,1.1),[.29,.27,.27],nose);
  for(const x of [-1,1])for(const z of [-2,1]){
   item('venueCrane',cube,colour,local(x*1.47,.65,z),[1.14,.21,.23],nose);
   item('venueFrame',cube,0x4e5558,local(x*1.96,.34,z),[.16,.54,.18],nose);
  }
 }
 const panel=document.createElement('canvas');panel.width=768;panel.height=384;
 const pixels=panel.getContext('2d'),display=new T.CanvasTexture(panel);
 display.colorSpace=T.SRGBColorSpace;display.minFilter=T.LinearFilter;display.generateMipmaps=false;
 const displayMat=new T.MeshBasicMaterial({map:display,color:0xb1b9ad,toneMapped:false});
 let displayKey='';
 function printScreen(car){
  const limited=car.inPit&&Course.pitLimited(car.s);
  const key=car.inPit?(limited?'limited':'pit'):car.armed?'ready':car.lap?'lap':'free';
  const t=car.lap?Math.floor(car.clock):0,id=key+':'+t;
  if(id===displayKey)return;displayKey=id;
  pixels.fillStyle='#13212a';pixels.fillRect(0,0,768,384);
  pixels.fillStyle='#234972';pixels.fillRect(0,0,768,80);
  pixels.fillStyle='#f4d354';pixels.fillRect(0,76,768,5);
  pixels.font='italic bold 48px Arial';pixels.fillStyle='#f1eee2';pixels.fillText('ADAC RAVENOL 24h',35,57);
  pixels.font='bold 40px Arial';pixels.fillText(car.inPit?'PIT LANE':car.armed?'FLYING START':car.lap?'LAP '+car.lap:'TRACK OPEN',37,168);
  pixels.font='bold 79px Consolas';pixels.fillStyle='#c1e1c2';
  pixels.fillText(car.inPit?(limited?'60  KM/H':car.s<Course.pitSpeedStart?'PIT IN':'PIT OUT'):car.lap?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'--:--',37,270);
  pixels.font='bold 23px Arial';pixels.fillStyle='#94a6ab';pixels.fillText('NÜRBURGRING  ·  GP / NORDSCHLEIFE',38,336);
  for(let y=0;y<384;y+=4){pixels.fillStyle='rgba(0,0,0,.11)';pixels.fillRect(0,y,768,1);}
  display.needsUpdate=true;
 }
 for(const [s,side,w,h] of [[179,-1,8.2,4.1],[559,1,8.8,4.4]]){
  const p=road.at(s),yaw=p.yaw+side*.66,d=Course.outsideFixture(s,side,w,yaw,5.1),foot=loc(p,d);
  const base=foot[1]+3.45,center=[foot[0],base+h*.5,foot[2]];
  item('venueFrame',cube,screenFrame,center,[w+.33,h+.32,.72],yaw);
  for(const x of [-w*.35,w*.35]){
   const xx=foot[0]+Math.cos(yaw)*x,zz=foot[2]+Math.sin(yaw)*x;
   const sample=Ground.heightAt(xx,-zz),y=Number.isFinite(sample)?sample:foot[1];
   item('venueFrame',cube,steel,[xx,(y+base)*.5,zz],[.49,base-y,.70],yaw);
  }
  const video=new T.Mesh(new T.PlaneGeometry(w,h),displayMat);
  video.position.set(center[0]-.373*Math.sin(yaw),center[1],center[2]+.373*Math.cos(yaw));video.rotation.y=-yaw;scene.add(video);
 }
 // Starting signals hang below the surveyed BMW pedestrian bridge.
 const s=25188,p=road.at(s),top=6.02;
 const at=(d,y,back=0)=>[p.x+p.tz*d-p.tx*back,p.h+y,-p.z+p.tx*d+p.tz*back];
 const lenses=[];
 for(const center of [-4.50,0,4.50]){
  for(const t of [-.71,.71])beam('venueFrame',at(center+t,top-1.03,3.80),at(center+t,top-.05,2.82),.09,steel);
  const w=1.90;item('venueFrame',cube,0x202426,at(center,top-1.02,3.80),[w,.62,.35],p.yaw);
  for(let j=0;j<5;j++){
   const cx=center+(j-2)*.329;
   for(const y of [-1.13,-.91]){
    const lamp=new T.Mesh(new T.CircleGeometry(.069,18),new T.MeshBasicMaterial({color:0x173b35,toneMapped:false}));
    lamp.position.set(...at(cx,top+y,3.985));lamp.rotation.y=-p.yaw;scene.add(lamp);lenses.push(lamp);
   }
  }
 }
 // Barrier cage, timing desks and pit staff, anchored entirely to the
 // divider side of the working lane.
 const CY=CrowdAtlas.CELLS,CX=CrowdAtlas.STRIPS;
 function person(x,y,z,dx,dz,code,width=.48,height=1.68){
  const i=code%CY,j=Math.floor(code/CY)%CX,u0=(i+.015)/CY,u1=(i+.985)/CY,v0=1-(j+.985)/CX,v1=1-(j+.015)/CX;
  const lx=dx*width*.5,lz=dz*width*.5;
  quad('crowd',[x-lx,y,z-lz],[x+lx,y,z+lz],[x+lx,y+height,z+lz],[x-lx,y+height,z-lz],0xffffff,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
 }
 for(let i=Course.pitWallStart;i<Course.pitWallEnd;i++){
  const p=pit.pts[i],q=pit.pts[i+1],main=Course.pitRoad[i].s;
  if(main<25182&&main>300)continue;
  for(const h of [1.08,1.70,2.35])beam('venueFrame',loc(p,-4.04,h),loc(q,-4.04,h),h===2.35?.065:.036,steel);
  item('venueFrame',cube,steel,loc(p,-4.04,1.76),[.07,1.35,.085],p.yaw);
  const h=1.06,top=2.34,a0=loc(p,-4.04,h),b0=loc(q,-4.04,h);
  quad('wireFence',a0,loc(p,-4.04,top),loc(q,-4.04,top),b0,0xaab3b6,[[p.s,h],[p.s,top],[q.s,top],[q.s,h]]);
 }
 // Raised walkway with a chamfer along the lane and ramps at both ends.
 const {pitWork,pitWalkHeight}=Course;
 const edge=pitWork.edge,bevel=edge-pitWork.bevel,wall=pitWork.wall;
 for(let i=pitWork.first;i<pitWork.last;i++){
  const p=pit.pts[i],q=pit.pts[i+1];
  const surf=(node,d,up=.007)=>loc(node,d,pitWalkHeight(node.s,d)+up);
  const strip=(name,d1,d2,colour,up)=>quad(name,surf(p,d1,up),surf(q,d1,up),surf(q,d2,up),surf(p,d2,up),colour);
  strip('pitWalk',wall,bevel,0x777d7b);
  strip('pitWalk',bevel,edge,0x5b6463);
  strip('pitStripe',bevel-.097,bevel-.034,0xdbd7c3,.011);
 }
 for(const [i,index] of pitWork.desks.entries()){
  const station=pit.pts[index].s,p=pit.at(station),d=pitWork.deskOffset;
  const base=loc(p,d,pitWalkHeight(station,d));
  const at=(x,y,t)=>[base[0]+p.tz*x+p.tx*t,base[1]+y,base[2]+p.tx*x-p.tz*t];
  // Floor-mounted cabinets and columns take the loads of the bench and canopy.
  for(const t of [-1.26,1.26]){
   item('venueFoot',cube,0x515856,at(0,.052,t),[.49,.11,.37],p.yaw);
   item('venueDesk',cube,0x68757a,at(0,.46,t),[.51,.91,.53],p.yaw);
   item('venueFrame',cube,steel,at(-.21,1.11,t),[.064,2.25,.082],p.yaw);
   item('venueDesk',cube,0x43575f,at(-.05,1.66,t),[.45,.84,.045],p.yaw);
  }
  item('venueDesk',cube,0x4d5b62,at(0,.94,0),[pitWork.deskWidth,.075,pitWork.deskLength],p.yaw);
  item('venueDesk',cube,0x293339,at(-.02,2.199,0),[.56,.078,3.28],p.yaw);
  for(const [j,t] of [-.85,0,.85].entries()){
   item('venueMonitor',cube,0x2f414a,at(.053,1.12,t),[.063,.286,.54],p.yaw);
   item('venueDesk',cube,0x454d51,at(.118,.988,t),[.21,.02,.45],p.yaw);
   const staff=loc(pit.at(station+t+.15),-2.92,pitWork.rise);
   person(...staff,p.tx,-p.tz,16+i*19+j*7,.43,1.68);
  }
 }
 // Spectators occupy the covered balcony above the garage doors. The front
 // edge faces the pit lane; its underside and its back are both closed.
 for(let i=4;i<GARAGE_BAYS.length-3;i++){
  const [x,z,h,yaw,w]=GARAGE_BAYS[i],sn=Math.sin(yaw),cs=Math.cos(yaw);
  const at=(t,y,d)=>[x+sn*t-cs*d,h+y,-z-cs*t-sn*d];
  if(i>=6&&i%3!==0){
   for(let j=0;j<1+i%3;j++){
    const t=(i%2?1:-1)*(1.1-.63*j),pt=at(t,0,2.7+.58*j);
    const y=Ground.heightAt(pt[0],-pt[2]);if(Number.isFinite(y))pt[1]=y;
    const model=[0,2,3,4][(i+j)%4];
    item('fan'+model,TracksideProps.spectators[model],0xffffff,pt,[1,1+.025*j,1],yaw+1.57+.28*j);
   }
  }
  const deck=7.21,depth=1.46,low=-.13,high=depth,half=w*.501;
  const row=(id,y,c)=>quad(id,at(-half,y,low),at(half,y,low),at(half,y,high),at(-half,y,high),c);
  row('bleachers',deck,0x929795);row('bleachers',deck-.22,0x7b8282);
  quad('fascia',at(-half,deck-.22,high),at(half,deck-.22,high),at(half,deck,high),at(-half,deck,high),0x646e70);
  for(const y of [deck+.14,deck+.63,deck+1.03])beam('venueFrame',at(-half,y,high),at(half,y,high),y>deck+1?.052:.035,steel);
  for(const t of [-half,0])beam('venueFrame',at(t,deck,high),at(t,deck+1.05,high),.053,steel);
  for(let j=0,n=3+(i%4);j<n;j++){
   const t=-half+(.25+(j+.5)/n*.68)*w,guest=at(t,deck,high-.37-.26*(j%2));
   person(...guest,sn,-cs,31+i*23+j*19,.55,1.62+(j%3)*.055);
  }
 }
 let signal=-1;
 function update(car){
  printScreen(car);
  const state=car.inPit?0:car.armed||(car.lap&&car.clock<4)?1:0;
  if(state!==signal){for(const light of lenses)light.material.color.setHex(state?0x4bd096:0x21322e);signal=state;}
 }
 printScreen({armed:true});
 return {update};
}

