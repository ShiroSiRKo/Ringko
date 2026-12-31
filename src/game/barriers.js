/* Inelastic contact with the same beam and concrete faces used by the renderer.
   Segment clipping finds the actual bumper or flank, including at wall ends. */
const Barriers=(()=>{
 const cell=18,bins=new Map(),key=(x,z)=>(x+2048)*8192+z+2048;
 function add(a,b,low,high){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<.035)return;
  const segment={x:a[0],z:a[1],tx:dx/length,tz:dz/length,length,low,high};
  for(let i=Math.floor((Math.min(a[0],b[0])-3.2)/cell);i<=Math.floor((Math.max(a[0],b[0])+3.2)/cell);i++)
   for(let j=Math.floor((Math.min(a[1],b[1])-3.2)/cell);j<=Math.floor((Math.max(a[1],b[1])+3.2)/cell);j++){
    const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(segment);
   }
 }
 function edge(p,d){return [p.x+d*Math.cos(p.yaw),p.z-d*Math.sin(p.yaw)];}
 for(const path of [Course.road,Course.pit]){
  const pit=path===Course.pit;
  for(let i=0;i<(pit?path.N-1:path.N);i++){
   const p=path.pts[i],q=path.pts[(i+1)%path.N],lo=Math.min(p.h,q.h)-1.3,hi=Math.max(p.h,q.h)+1.6;
   if(pit){
    for(const rail of Course.pitRails(i)){
     add(edge(p,rail.a),edge(q,rail.b),lo,hi);
     if(rail.wall)add(edge(p,rail.a-.42),edge(q,rail.b-.42),lo,hi);
    }
   }else for(const side of [-1,1])if(Course.hasRail(p.s,side))
    add(edge(p,side*(Course.limits(p,p.s,false,side)-.045)),edge(q,side*(Course.railEnd(q,side)-.045)),lo,hi);
  }
 }
 for(let i=1;i<Course.accessRail.length;i++){
  const a=Course.accessRail[i-1],b=Course.accessRail[i];
  add(edge(a.p,a.d+.045),edge(b.p,b.d+.045),Math.min(a.p.h,b.p.h)-1.3,Math.max(a.p.h,b.p.h)+1.6);
 }
 const pitWork=Course.pitWork;
 for(const index of pitWork.desks){
  const p=Course.pit.at(Course.pit.pts[index].s);
  const d=pitWork.deskOffset+pitWork.deskWidth*.5,t=pitWork.deskLength*.5;
  const [x,z]=edge(p,d);
  const face=[x-p.tx*t,z-p.tz*t],end=[x+p.tx*t,z+p.tz*t];
  add(face,end,p.h-.3,p.h+2.5);
 }
 for(const c of Course.chords)add(c.a,c.b,Math.min(c.h0,c.h1)-1.3,Math.max(c.h0,c.h1)+1.6);
 for(const [a,b] of Course.pitLinks)add(a,b,-Infinity,Infinity);
 for(const [id,[height,source]] of CIRCUIT_FENCES.entries()){
  const points=Course.correctedFence(id,source);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   add([a[0]/10,a[2]/10],[b[0]/10,b[2]/10],Math.min(a[1],b[1])/10-.14,(Math.max(a[1],b[1])+height)/10);
  }
 }
 for(const [roof,vertices] of CITY_SURFACES){
  if(roof)continue;
  let start=vertices[0],end=start,wide=0;
  for(const a of vertices)for(const b of vertices){
   const span=(a[0]-b[0])**2+(a[2]-b[2])**2;
   if(span>wide){start=a;end=b;wide=span;}
  }
  const heights=vertices.map(v=>v[1]/100);
  add([start[0]/100,-start[2]/100],[end[0]/100,-end[2]/100],Math.min(...heights),Math.max(...heights));
 }
 function contact(s,x,z,p,a,c){
  if(p.h+.70<s.low||p.h+.23>s.high)return null;
  const dx=x-s.x,dz=z-s.z,t=dx*s.tx+dz*s.tz,cross=dx*s.tz-dz*s.tx;
  if(Math.abs(cross)>3.05||t< -3||t>s.length+3)return null;
  const sign=Math.sign(cross)||1,nx=sign*s.tz,nz=-sign*s.tx;
  const sy=Math.sin(a.yaw),cy=Math.cos(a.yaw),nf=nx*sy+nz*cy,nr=nx*cy-nz*sy;
  const half=c.halfWidth,length=c.halfLength;
  if(Math.abs(cross)>length*Math.abs(nf)+half*Math.abs(nr)+.012)return null;
  const tf=sy*s.tx+cy*s.tz,tr=cy*s.tx-sy*s.tz;
  let depth=-Infinity,lever=0,tangentArm=0;
  function sample(f,r){
   const pen=-(Math.abs(cross)+nf*f+nr*r);
   if(pen>depth){depth=pen;lever=f*nr-r*nf;tangentArm=-f*nf-r*nr;}
  }
  const box=[[length,half],[length,-half],[-length,-half],[-length,half]];
  for(let i=0;i<4;i++){
   const [f,r]=box[i],[f2,r2]=box[(i+1)%4],ta=t+f*tf+r*tr,tb=t+f2*tf+r2*tr;
   if(ta>=0&&ta<=s.length)sample(f,r);
   for(const end of [0,s.length])if((end-ta)*(end-tb)<0){
    const u=(end-ta)/(tb-ta);sample(mix(f,f2,u),mix(r,r2,u));
   }
  }
  return depth>=-.001?{depth,nf,nr,nx,nz,lever,tangentArm}:null;
 }
 function resolve(a,c,p,dt){
  a.railRub=(a.railRub||0)*Math.exp(-dt/.135);
  let x=p.x+p.tz*a.d,z=p.z-p.tx*a.d;
  const list=bins.get(key(Math.floor(x/cell),Math.floor(z/cell)));if(!list)return;
  let touching=false;
  for(let it=0;it<4;it++){
   let hit=null;
   for(const s of list){const h=contact(s,x,z,p,a,c);if(h&&(!hit||h.depth>hit.depth))hit=h;}
   if(!hit)break;
   touching=true;
   const {depth,nf,nr,nx,nz,lever,tangentArm}=hit,I=c.yawFactor*c.wb*c.wb;
   const inward=a.u*nf+a.v*nr+a.r*lever;
   if(inward<0){
    const impulse=-inward/(1+lever*lever/I);
    a.u+=nf*impulse;a.v+=nr*impulse;a.r+=lever*impulse/I;
    const slide=a.u*nr-a.v*nf+a.r*tangentArm;
    // Sustain abrasion from actual tangential travel against the barrier,
    // even below the discrete crash threshold. A head-on hit has no scrape.
    const rub=clamp(Math.abs(slide)/26,0,1)*clamp(.32+Math.sqrt(impulse)*.7,0,1);
    if(rub>a.railRub){a.railRub=rub;a.rubPan=clamp(-nr,-1,1);}
    const friction=clamp(slide/(1+tangentArm*tangentArm/I),-impulse*.64,impulse*.64);
    a.u-=nr*friction;a.v+=nf*friction;a.r-=tangentArm*friction/I;
    if(inward< -1.05){
     const strength=clamp((-inward-1)/13,.09,1);
     if(a.hit<.10||strength>(a.barrierStrength||0)){
      a.hit=.18;a.barrierEvent=(a.barrierEvent||0)+1;
      a.barrierStrength=strength;a.barrierPan=clamp(-nr,-1,1);
     }
    }
   }
   const push=Math.max(0,depth)+.0015;
   x+=nx*push;z+=nz*push;
   a.d+=(nx*p.tz-nz*p.tx)*push;
   a.s+=(nx*p.tx+nz*p.tz)*push/Course.stationScale(p,a.d);
  }
  if(touching){
   const speed=Math.hypot(a.u,a.v),loss=Math.min(.20,dt*(.32+.003*speed));
   a.u*=1-loss;a.v*=1-loss;
  }
 }
 function keepInCourse(a,c,path){
  const p=path.at(a.s),[left,right]=Course.driveLimits(a.s,!!(a.inPit||a.pitPath));
  const heading=angle(a.yaw-p.yaw),co=Math.cos(heading),si=Math.sin(heading);
  const side=Math.sign(a.d),edge=side>0?right:left;
  const reach=c.halfWidth*Math.abs(co)+c.halfLength*Math.abs(si);
  const bound=Math.max(.12,edge-reach-.025);
  if(Math.abs(a.d)<=bound)return;
  const outside=side*a.d-bound,outward=side*(a.u*si+a.v*co);
  a.d=side*bound;
  if(outward>0){
   a.u-=side*si*outward;a.v-=side*co*outward;
   if(outward>2||outside>.3)a.hit=.18;
   a.r*=.77;
  }
 }
 return {resolve,keepInCourse};
})();
