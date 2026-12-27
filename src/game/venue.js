// GP installations. Positions follow the local survey datum except for movable
// event equipment, which stays in the service areas behind the safety barrier.
// Fade the upper edge, wash down from fasteners, accumulate dirt at the foot.
function weatherPanel(canvas,seed,low=false){
 const x=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 let n=seed;const rnd=()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
 x.save();
 const grad=x.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,'rgba(229,221,199,.22)');grad.addColorStop(.18,'rgba(224,208,185,.05)');
 grad.addColorStop(.62,'rgba(71,58,43,.03)');grad.addColorStop(1,'rgba(52,39,24,.52)');
 x.fillStyle=grad;x.fillRect(0,0,w,h);
 for(let i=0;i<156;i++){
  const a=w*rnd(),len=h*(.07+.76*rnd()**3);
  const wet=x.createLinearGradient(a,0,a,len);
  wet.addColorStop(0,'rgba(52,41,31,'+(.04+rnd()*.25)+')');wet.addColorStop(1,'rgba(52,42,29,0)');
  x.fillStyle=wet;x.fillRect(a,0,.8+rnd()*4,len);
 }
 for(let i=0;i<1300;i++){
   const y=rnd()**2;
   x.fillStyle='rgba(78,63,45,'+(.07+.49*rnd())+')';
   x.fillRect(rnd()*w,h*(1-.45*y),1+rnd()*5,.8+rnd()*2.3);
 }
 if(low)for(let i=0;i<38;i++){
   const a=rnd()*w,b=h*(.68+.174*rnd()),len=w*(.035+.33*rnd());
   x.lineWidth=.6+rnd()**3*6;x.strokeStyle=i%5?'rgba(26,22,19,.48)':'rgba(215,209,187,.58)';
   x.beginPath();x.moveTo(a,b);x.lineTo(a+len,b-len*.017);x.stroke();
 }
 x.restore();
}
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
  'GOODYEAR':['#154076','#f2ce42','#154076'],
  'YOKOHAMA':['#191d20','#eceee8','#bb3035'],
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
  weatherPanel(c,name.charCodeAt(0)*543+name.length);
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
   [1480,1,'Goodyear',true],[1570,1,'DEKRA',false],[2104,1,'GOODYEAR',true],
   [2300,-1,'BILSTEIN',true],[2735,-1,'RAVENOL',false],[3110,1,'FALKEN',true],
   [3655,1,'ADAC RAVENOL 24h',false],[3750,-1,'RAVENOL',true]
 ])fixture(s,side,high?7.4:4.6,high?1.65:.93,brand,high);

 // The Schumacher-S hoarding is low on the outside of the opening left.
 fixture(2135,1,19.6,2.72,'Michael-Schumacher-S',false,.78,2.02);
 fixture(23771,1,4.2,1.15,'YOKOHAMA',false,.37,1.47);
 // The two AMG boards sit on the outer side of the Karussell, above the rail.
 for(const station of [16094,16105])fixture(station,1,7.2,1.70,'AMG',false,1.00,1.90);

 // #911, 02:52. The sign is cantilevered from the left. Its tip is
 // above the shoulder. Only the support pole needs ground clearance.
 {
  const p=road.at(7157),d=Course.outsideFixture(7157,-1,.4,p.yaw,1.04);
  const base=loc(p,d)[1],y=Math.max(p.h+5.75,base+5.55);
  const point=(x,h,z=0)=>[p.x+(d+x)*p.tz-z*p.tx,h,-p.z+(d+x)*p.tx+z*p.tz];
  beam('venueFrame',point(0,base-.2),point(0,y+1.7),.145,steel);
  beam('venueFrame',point(-.2,y+.69),point(5.65,y+.69),.125,frame);
  beam('venueFrame',point(0,y+1.62),point(4.89,y+.69),.041,steel);
  beam('venueFrame',point(0,y-1.6),point(-2,base),.056,steel);
  item('venueFrame',cube,screenFrame,point(2.9,y),[5.54,1.28,.16],p.yaw);
  board('RAVENOL',point(2.9,y,.092),p.yaw,5.49,1.24);
 }
 // Track post and green screen on the right-hand fence. Each panel follows
 // the terrain on the far side of the Armco even where the grade changes.
 {
  const p=road.at(7185),d=Course.outsideFixture(7185,-1,5.4,p.yaw,3.6),base=loc(p,d);
  const local=(x,y,z)=>[base[0]+x*p.tz-z*p.tx,base[1]+y,base[2]+x*p.tx+z*p.tz];
  item('venueHut',cube,0x526464,local(0,.68,0),[3.1,1.55,4.45],p.yaw);
  item('venueHut',cube,0x344449,local(0,2,0),[3.06,1.08,4.39],p.yaw);
  item('venueHut',cube,0x303c3e,local(0,2.68,0),[4.2,.22,5.66],p.yaw);
  for(const z of [-2.23,0,2.23])for(const x of [-1.56,1.56])
   beam('venueFrame',local(x,-.5,z),local(x,2.67,z),.093,frame);
  function edge(s){
   const row=road.at(s),q=loc(row,Course.limits(row,s,false,1)+1.13);
   return [q[0],Math.max(row.h-.30,q[1]-.35),q[2]];
  }
  for(let s=7105;s<7240;s+=5){
   const a=edge(s),b=edge(s+5),mid=a.map((v,i)=>(v+b[i])*.5),dx=b[0]-a[0],dz=b[2]-a[2];
   const length=Math.hypot(dx,dz),rise=Math.atan2(b[1]-a[1],length);
   item('venueScreen',cube,s%10?0x49695d:0x486559,[mid[0],mid[1]+1.53,mid[2]],
    [Math.hypot(length,b[1]-a[1])+.11,3.06,.082],Math.atan2(dz,dx),rise);
   beam('venueFrame',a,[a[0],a[1]+3.25,a[2]],.07,steel);
  }
 }
 // A post includes a lookout facing approaching cars. Place feet individually
 // on the terrain, never on the apron, and leave the recovery mouth clear.
 const extinguisher=new T.CylinderGeometry(.09,.099,.51,9);
 for(const [s,side,booth,crew] of Course.marshalSites){
   const p=road.at(s),d=Course.outsideFixture(s,side,1.9,p.yaw,3.45),base=loc(p,d);
   const local=(x,y,z)=>[base[0]+x*p.tz-z*p.tx,base[1]+y,base[2]+x*p.tx+z*p.tz];
   const panel=(x,y,z,w,h,l,c)=>item('venueHut',cube,c,local(x,y,z),[w,h,l],p.yaw);
   if(booth){
     const paint=booth===1?0x41665e:0x687978;
     panel(0,.10,0,1.95,.3,2.75,steel);
     panel(0,.70,0,1.87,.91,2.66,paint);
     panel(0,1.16,0,1.94,.093,2.71,frame);
     panel(side*.869,1.74,0,.114,1.14,2.64,0x233136);
     panel(0,1.74,-1.267,1.79,1.14,.11,0x30434a);
     if(booth===2)panel(0,1.74,0,1.81,1.12,2.58,0x263b41);
     for(const z of [-1.294,1.294])for(const x of [-.91,.91])
       panel(x,.67,z,.086,3.35,.086,frame);
     panel(-side*.924,1.73,0,.067,1.13,.069,frame);
     panel(0,2.32,0,2.35,.155,3.15,paint);
     panel(0,2.412,0,2.38,.042,3.19,0xaeb6ab);
     panel(-side*.944,.94,0,.019,.098,2.56,0xdeddd3);
   }
   for(let j=0;j<crew;j++){
     const st=s+(j?-.88:.36),a=road.at(st),x=side*(Course.limits(a,st,false,side)+(j?1.68:1.07));
     const foot=loc(a,x,-.022),id=(s+j)&1;
     item('fanMarshal'+id,TracksideProps.marshals[id],0xffffff,foot,[1,j?.967:1,1],a.yaw+side*(j?1.13:.54));
   }
   const q=road.at(s+1.42),tank=loc(q,side*(Course.limits(q,s+1.42,false,side)+1.14),.265);
   item('marshalBottle',extinguisher,0xb02718,tank,[1,1,1]);
   item('venueHut',cube,0x253031,[tank[0],tank[1]+.30,tank[2]],[.076,.097,.162],q.yaw);
 }
 // N24 diversion across the unused GP route. The hard barrier follows
 // Course.limits. All temporary fencing and recovery equipment sit behind it.
 {
   const point=(s,side,offset,h)=>{
     const p=road.at(s);
     return loc(p,side*(Course.limits(p,s,false,side)+offset),h);
   };
   for(const [side,from,to] of [[1,4038,4096],[-1,4028,4070]]){
     for(let s=from;s<to;s+=3.5){
       const a=(x,h)=>point(s+x,side,1.12,h);
       beam('venueFrame',a(0,-.28),a(0,3.18),.072,steel);
       beam('venueFrame',a(0,3.12),a(3.5,3.12),.058,frame);
       quad('wireFence',a(0,.77),a(0,3.12),a(3.5,3.12),a(3.5,.77),0xb7bec2,[[0,0],[0,2.35],[3.5,2.35],[3.5,0]]);
       if(side>0&&s>4050){
         quad('wallPaint',a(0,.59),a(3.47,.59),a(3.47,2.66),a(0,2.66),0x222629);
         quad('wallPaint',a(0,.61),a(3.47,.61),a(3.47,.78),a(0,.78),0x282f45);
       }
       if(s%7<3.5)beam('venueFrame',a(0,2.54),point(s,side,2.42,0),.057,frame);
     }
   }
   for(const [s,side,paint] of [[4041,-1,0xe7e3da],[4054,1,0xe9e5d9],[4069,1,0x222b3a],[4083,1,0xc8c9bc]]){
     const p=road.at(s),base=point(s,side,7,0);
     const pt=(x,y,z)=>[base[0]+x*p.tz-z*p.tx,base[1]+y,base[2]+x*p.tx+z*p.tz];
     const box=(x,y,z,w,h,l,c)=>item('venueHut',cube,c,pt(x,y,z),[w,h,l],p.yaw);
     for(const u of [-1,1]){
       for(const v of [-1,1])box(u*2.43,1.07,v*3.30,.078,3.58,.078,frame);
       const a=pt(2.6*u,2.83,-3.48),b=pt(2.6*u,2.83,3.48);
       quad('wallPaint',a,b,pt(0,4.06,3.48),pt(0,4.06,-3.48),paint);
       quad('wallPaint',pt(-2.6,2.83,u*3.48),pt(2.6,2.83,u*3.48),pt(0,4.06,u*3.48),pt(0,4.06,u*3.48),paint);
       box(2.53*u,2.67,0,.09,.35,6.98,paint);
     }
     box(2.34*side,1.36,0,.07,2.67,6.57,paint);
     box(0,2.63,3.43,5.1,.37,.1,0x2d3135);
     box(.55,.54,.78,1.28,1.28,2.3,0x414345);
     box(-.37,1.02,1.6,.64,1.93,.64,0xd93d1d);
     if(side===1){
       box(.23,4.29,-2.66,.085,10.9,.085,steel);
       box(.23,9.66,-2.66,1.24,.53,.18,0xb1b8bd);
       box(.23,9.66,-2.55,1.12,.38,.08,0xe3dfc2);
     }
   }
   // Bright diverging line on the paved GP branch and temporary cones.
   const stripe=(s,d)=>{const p=road.at(s);return loc(p,p.w+d,.027)};
   for(let s=3982;s<4053;s++){
     const offset=x=>.12+.00148*(x-3982)**2;
     const x=offset(s),y=offset(s+1);
     quad('paint',stripe(s,x),stripe(s,x+.17),stripe(s+1,y+.17),stripe(s+1,y),0xe5e2d6);
   }
   const cone=new T.CylinderGeometry(.04,.175,.67,9),ring=new T.CylinderGeometry(.084,.106,.101,9);
   for(let s=4012;s<=4052;s+=5){
     const p=road.at(s),d=Math.max(Course.edgeLayers(p,s,1).outer+.38,.62+.00148*(s-3982)**2);
     const base=loc(p,p.w+d);
     const at=y=>[base[0],base[1]+y,base[2]];
     item('venueHut',cube,0x262624,at(.034),[.46,.072,.46],p.yaw);
     item('linkCone',cone,0xe84e15,at(.39),[1,1,1]);
     item('linkTape',ring,0xefece1,at(.46),[1,1,1]);
   }
 }
 // Static recovery crane and broadcast platform, placed on service hardstands.
 for(const [s,side,extend,colour] of [[513,1,11,0xcfa343],[1590,-1,9,0xd49837],[3587,1,12,0xdeb24e],[7934,-1,15,0xb85b38],[24627,-1,16,0x984e32]]){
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
 // The grid signal is a cantilever on the pit divider. Orthophoto -1_-1
 // intersects the road at s~21.5, well downstream of the timing bridge.
 const p=road.at(21.5),mast=10.08,top=6.65;
 const at=(d,y,back=0)=>[p.x+p.tz*d-p.tx*back,p.h+y,-p.z+p.tx*d+p.tz*back];
 const box=(d,y,z,w,h,t,c)=>item('venueFrame',cube,c,at(d,y,z),[w,h,t],p.yaw);
 box(mast,4.40,0,.33,7.25,.46,steel);
 box(mast,1.65,0,.43,1.29,.60,screenFrame);
 for(const z of [-.27,.27]){
   for(const y of [top-.27,top+.27])beam('venueFrame',at(-2.94,y,z),at(11.86,y,z),.093,steel);
   for(let i=0;i<20;i++){
     const a=-2.94+i*.74,b=a+.74;
     beam('venueFrame',at(a,top+(i%2?.27:-.27),z),at(b,top+(i%2?-.27:.27),z),.062,steel);
     if(i%2===0)beam('venueFrame',at(a,top-.27,z),at(a,top+.27,z),.065,steel);
   }
 }
 for(const d of [-2.92,1,4.6,8.2,11.8])beam('venueFrame',at(d,top+.27,-.3),at(d,top+.27,.3),.09,steel);
 for(const d of [4.6,8.2])beam('venueFrame',at(mast,7.93,0),at(d,top+.27,0),.051,steel);
 const caseMat=0x151b21;
 box(0,top-.2,.39,2.50,1.62,.30,caseMat);
 box(0,top+.61,.54,2.65,.074,.64,steel);
 box(11.36,top-.26,.36,1.47,.85,.38,caseMat);
 const lensGeometry=new T.CircleGeometry(.137,14);
 const live=new T.MeshBasicMaterial({color:0x173b35,toneMapped:false});
 const off=new T.MeshBasicMaterial({color:0x431e1a,toneMapped:false});
 for(let j=0;j<5;j++){
   const cx=(j-2)*.47;
   for(let row=0;row<3;row++){
     const y=top+.26-row*.46;
     box(cx,y+.18,.65,.38,.04,.25,0x202328);
     const lamp=new T.Mesh(lensGeometry,row===2?live:off);
     lamp.position.set(...at(cx,y,.553));lamp.rotation.y=-p.yaw;scene.add(lamp);

   }
 }
 // Starter's rostrum on the divider, between the two existing pit desks.
 // Align the structure with the pit wall; leave both driving lanes clear.
 box(10.29,2.38,0,1.32,.21,3.68,steel);
 box(10.28,4.81,0,1.60,.20,4.15,caseMat);
 for(const z of [-1.67,1.67]){
   for(const d of [9.77,10.8])box(d,3.55,z,.063,2.34,.066,frame);
   beam('venueFrame',at(10.03,1.14,z),at(10.83,2.36,z),.096,steel);
 }
 for(const d of [9.69,10.84]){
   box(d,2.77,0,.07,.59,3.49,screenFrame);
   box(d,3.42,0,.045,.06,3.5,frame);
 }
 // Barrier cage, timing desks and pit staff, anchored entirely to the
 // divider side of the working lane.
 const CY=CrowdAtlas.CELLS,CX=CrowdAtlas.STRIPS;
 function person(x,y,z,dx,dz,code,width=.48,height=1.68){
  const i=code%CY,j=Math.floor(code/CY)%CX,u0=(i+.015)/CY,u1=(i+.985)/CY,v0=1-(j+.985)/CX,v1=1-(j+.015)/CX;
  const lx=dx*width*.5,lz=dz*width*.5;
  quad('crowd',[x-lx,y,z-lz],[x+lx,y,z+lz],[x+lx,y+height,z+lz],[x-lx,y+height,z-lz],0xffffff,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
 }
 for(const back of [-.88,.86])person(...at(10.31,2.49,back),-p.tx,p.tz,back<0?43:73,.53,1.72);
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
  // The spectators on the upper terrace follow the flat roof of building
  // 702 rather than the sloping pit apron. Stop before the control tower.
  if(i>=10&&i<=39){
    const level=632.30-h,front=i<13?-.42:.70,half=w*.50;
    for(const y of [.12,.62,1.12])beam('venueFrame',at(-half,level+y,front),at(half,level+y,front),.048,steel);
    for(const t of [-half,0,half])beam('venueFrame',at(t,level,front),at(t,level+1.14,front),.068,steel);
    for(let j=0;j<11;j++){
      const id=17*i+23*j;
      if(id%8<2||i%8===0&&j>4)continue;
      const pos=at(-half+w*(j+.51)/11,level,front-.35-(id%3)*.29);
      person(...pos,sn,-cs,id,.53,1.55+id%7*.048);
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
  if(state!==signal){live.color.setHex(state?0x4bd096:0x21322e);signal=state;}
 }
 printScreen({armed:true});
 return {update};
}

