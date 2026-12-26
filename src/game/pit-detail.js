// Build from surveyed door frames. Coordinates are in metres in the same
// world frame used by Ground.onPath (positive world Z points south).
// Approximate numbering along the main garage elevation. Service shutters
// at the race-control end are not additional racing boxes.
function pitBoxNumber(i){return i>=10&&i<=42?i-9:0}
function dressPit(scene,quad,item,cube){
 const T=THREE,lane=Course.pit,loc=Ground.onPath,openings=[];
 const lamp=new T.MeshBasicMaterial({color:0xfff6d8,toneMapped:false,side:T.DoubleSide});
 const colors=[0x174571,0xac2725,0x28434a,0x21544d,0x48515b,0x38426c];
 const pitBoards=['HAZET','ADAC RAVENOL 24h','DEKRA','BILSTEIN','FALKEN','Goodyear'];
 const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=2048;
 const g=atlas.getContext('2d');
 for(let i=0;i<6;i++){
  const y=128*i;
  g.fillStyle=['#153c6a','#1c3157','#136844','#165894','#214f76','#193a73'][i];g.fillRect(0,y,1024,128);
  g.fillStyle=i===5?'#efc347':'#e5e9e8';g.textAlign='center';g.textBaseline='middle';g.font='italic bold 89px Arial';g.fillText(pitBoards[i],512,y+66,912);
 }
 // Shared door headers based on the night photograph of boxes 8–9.
 // Leave unverified entry lists unassigned.
 const entries={8:['10','19','50','75','76','317'],9:['3','80','480','569']};
 for(let n=1;n<=33;n++){
   const x=((n-1)%4)*512,y=768+Math.floor((n-1)/4)*128;
   g.fillStyle='#182a32';g.fillRect(x,y,512,128);
   g.fillStyle='#edb830';g.fillRect(x+3,y+4,430,31);
   g.fillStyle='#137245';g.fillRect(x+3,y+92,430,32);
   g.fillStyle='#f1f2e8';g.fillRect(x+3,y+36,430,55);
   g.font='italic bold 21px Arial';
   for(let j=0;j<3;j++){
    g.fillStyle='#16294c';g.fillText('RAVENOL',x+74+143*j,y+20);
    g.fillStyle='#eff4eb';g.fillText('DEKRA',x+74+143*j,y+109);
   }
   const cars=entries[n];
   if(cars)cars.forEach((no,j)=>{
    const step=430/cars.length,px=x+3+step*j;
    g.fillStyle='#a2a7a4';g.fillRect(px,y+36,1,55);
    g.fillStyle='#182127';g.font='bold 30px Arial';g.fillText(no,px+step*.5,y+65);
   });
   else{g.fillStyle='#25323b';g.font='bold 24px Arial';g.fillText('24h    NÜRBURGRING',x+218,y+65)}
   g.fillStyle='#eef0e9';g.font='bold 18px Arial';g.fillText('BOX',x+472,y+34);
   g.font='bold 43px Arial';g.fillText(n,x+472,y+80);
 }
 const logos=new T.CanvasTexture(atlas);logos.colorSpace=T.SRGBColorSpace;logos.anisotropy=8;
 const fascia=new T.MeshLambertMaterial({map:logos,side:T.DoubleSide});
 const uv=[[0,0],[0,1],[1,1],[1,0]];
 for(let i=4;i<=42;i++){
  const [x,z,h,yaw,w]=GARAGE_BAYS[i],sn=Math.sin(yaw),cs=Math.cos(yaw),half=w*.5;
  const at=(t,y,d)=>[x+sn*t-cs*d,h+y,-z-cs*t-sn*d];
  const box=(t,y,d,W,H,D,col)=>item('serviceBay',cube,col,at(t,y,d),[D,H,W],yaw);
  const panel=(id,left,right,low,high,d,col,tex)=>quad(id,at(left,low,d),at(left,high,d),at(right,high,d),at(right,low,d),col,tex);
  const color=colors[Math.floor(i/2)%colors.length];
  const bay=pitBoxNumber(i);
  const open=!!bay&&(entries[bay]||i%5!==2&&i%9!==0);
  if(open){
   // The back wall and equipment are recessed. Trim the street-facing
   // survey triangles only where this opening meets the original facade.
   openings.push({sn,cs,x,z,h,half:half-.12});
   box(0,1.74,-5.39,w,3.92,.16,0x202528);
   box(0,3.70,-2.65,w,.18,5.42,0x383c3d);
   box(0,.008,-2.67,w,.07,5.46,0x666869);
   for(const side of [-1,1]){
    box(side*(half-.12),1.78,-2.5,.19,3.75,5.3,0x6c7171);
    box(side*2.53,1.04,-3.65,1.06,2.08,1.43,0x252e32);
    box(side*2.53,1.70,-2.9,1.04,.21,.07,color);
    for(let j=0;j<3;j++)box(side*2.53,.39+j*.35,-2.9,.92,.034,.08,0x7b858a);
    for(const depth of [-1.4,-3.95]){
     const t=side*1.52;
     quad('pitLED',at(t-1.08,3.52,depth),at(t+1.08,3.52,depth),at(t+1.08,3.52,depth+.12),at(t-1.08,3.52,depth+.12),0xffffff);
    }
   }
   box(0,2.16,-5.24,w,.34,.08,color);
   box(0,1.20,-5.21,3.74,.92,.11,0x495255);
   for(let j=-1;j<=1;j++)box(j*1.13,1.35,-5.12,.98,.49,.12,0x162631);
   const drop=.72+(i%3)*.17;
   panel('bayDoor',-half,half,3.84-drop,3.86,.14,0xffffff,uv.map(([u,v])=>[u*2.7,v*drop*.4]));
  }else panel('bayDoor',-half,half,.05,3.86,.14,0xffffff,uv.map(([u,v])=>[u*2.7,v*1.43]));
  for(const side of [-1,1]){
   box(side*half,1.99,.22,.40,4.02,.53,0xa2a7a6);
   box(side*half,.26,.27,.42,.54,.57,0x535b5c);
   box(side*(half-.05),2.62,.52,.32,.22,.055,0x872522);
  }
  box(0,3.97,.32,w,.22,.85,0x373f44);
  box(0,4.34,.67,w,.094,1.57,0xbcc2c0);
  box(0,4.22,1.39,w,.18,.18,0x464b4e);
  panel('pitLED',-half+.44,half-.44,3.82,3.91,.79,0xffffff);
  if(!bay)continue;
  const u0=((bay-1)%4)*512,v0=768+Math.floor((bay-1)/4)*128;
  panel('boxBrands',-half+.2,half-.2,3.08,3.8,.72,0xffffff,
    uv.map(([u,v])=>[(u0+2+(1-u)*508)/2048,1-(v0+2+(1-v)*124)/2048]));
  const j=Math.floor(i/2)%6;
  panel('boxBrands',-half,half,6.59,7.24,1.50,0xffffff,uv.map(([u,v])=>[(1-u)*.5,1-(j+.98-.96*v)/16]));
  // Hose reels and cantilevered service booms, with alternating carts.
  const t=i%2?-2.13:2.13;
  box(t,3.58,2.13,.17,.18,3.94,0x383f43);
  box(t,3.48,2.25,.12,.055,3.54,color);
  for(const offset of [-.16,.16])box(t+offset,2.46,3.97,.049,2.16,.049,0x25282a);
  box(t,1.41,3.97,.37,.12,.12,0x2a3033);
  box(t,.61,2.18,.78,1.18,.69,color);
  box(t,1.22,2.18,.86,.088,.74,0x20282d);
  for(let k=0;k<4;k++)box(t,.40+.188*k,2.55,.69,.035,.052,0x989c9c);
  item('pitTyres',TracksideProps.tyreStack,0x17181a,at(-t,0,1.31),[1,1,1],yaw);
  if(i%3)item('pitTrolley',TracksideProps.trolley,0x7a858a,at(-t+.92,0,1.38),[1,1,1],yaw);
  if(i%4===1)box(t*.53,.45,1.52,.32,.89,.33,0xb13828);
 }
 // One continuous fast-lane boundary, individually marked service areas.
 // Guide the car from the limiter into the straight working lane.
 for(let st=351;st<441;st+=1.5){
  const p=lane.at(st),q=lane.at(st+1.5);
  for(const side of [-1,1]){
   const d=side*(side>0?3.12:2.62);
   quad('paint',loc(p,d-.065,.028),loc(p,d+.065,.028),loc(q,d+.065,.028),loc(q,d-.065,.028),0xdfdfd7);
  }
 }
 for(let st=441;st<783;st+=1.5){
  const a=lane.at(st),b=lane.at(st+1.5);
  const line=(l,r,c)=>quad('paint',loc(a,l,.024),loc(a,r,.024),loc(b,r,.024),loc(b,l,.024),c);
  line(2.88,2.98,0xe4e5dc);line(2.98,3.50,0xe8b82c);line(3.50,3.60,0xe4e5dc);
  if(st<516)line(-2.68,-2.56,0xe0e0d9);
 }
 for(let st=462;st<757;st+=7.2){
  const stripe=(a,b,l,r,c)=>quad('paint',loc(lane.at(st+a),l,.03),loc(lane.at(st+a),r,.03),loc(lane.at(st+b),r,.03),loc(lane.at(st+b),l,.03),c);
  stripe(0,.088,4.08,9.42,0xb9392d);stripe(.10,1.08,4.08,4.17,0xb9392d);
  stripe(6.12,7.16,4.08,4.17,0xb9392d);stripe(3.3,3.42,6.23,7.52,0xe1e1da);
 }
 // The timing tower uses the real roof outline. Keep its antennae inside it.
 for(const [x,z,y] of [[142,197,654],[145,201,652],[139,200,656]]){
  item('towerAerial',cube,0x515a60,[x,(649+y)*.5,-z],[.09,y-649,.09],0);
  item('towerAerial',cube,0x868e92,[x,649.58,-z],[.8,1.55,.8],0);
 }
 return {lamp,fascia,openings};
}

// Clip a convex opening from a surveyed triangle in facade coordinates.
// Retain the disjoint outside pieces and discard only the interior.
function cutPitWall(vertices,indices,openings){
 const points=vertices.map(([x,y,z])=>[x*.01,y*.01,z*.01]);
 let faces=null;
 for(const o of openings){
  const {x,z,sn,cs,half,h}=o;
  const axis=p=>(p[0]-x)*sn-(p[2]+z)*cs;
  if(!points.every(p=>Math.abs((x-p[0])*cs-(p[2]+z)*sn)<.18)||
     points.every(p=>axis(p)>half)||points.every(p=>axis(p)<-half)||points.every(p=>p[1]>h+3.75))continue;
  if(!faces)faces=Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3).map(j=>points[j]));
  const outside=[];
  for(let inner of faces){
   for(const dist of [p=>half+axis(p),p=>half-axis(p),p=>h+3.75-p[1],p=>p[1]-h+.04]){
    if(inner.length<3)break;
    const inside=[],rest=[];
    for(let j=0;j<inner.length;j++){
     const a=inner[j],b=inner[(j+1)%inner.length],u=dist(a),v=dist(b);
     (u>=0?inside:rest).push(a);
     if((u>=0)!==(v>=0)){
      const q=a.map((x,k)=>x+(b[k]-x)*u/(u-v));inside.push(q);rest.push(q);
     }
    }
    if(rest.length>=3)outside.push(rest);
    inner=inside;
   }
  }
  faces=outside;
 }
 if(!faces)return null;
 const triangles=[];
 for(const f of faces)for(let i=2;i<f.length;i++)triangles.push(f[0],f[i-1],f[i]);
 return triangles;
}

// Two dark elevation panels on the measured tower, not free-standing signs.
function towerFace(){
 const c=document.createElement('canvas');c.width=512;c.height=1024;
 const g=c.getContext('2d');
 g.fillStyle='#454b50';g.fillRect(0,0,512,1024);
 for(let x=2;x<512;x+=28){g.fillStyle='#3d464c';g.fillRect(x,0,2,1024);g.fillStyle='#53585c';g.fillRect(x+2,0,1,1024)}
 for(let y=8;y<1024;y+=47){g.fillStyle='#353e45';g.fillRect(0,y,512,2)}
 g.fillStyle='#bfc2c1';g.fillRect(0,0,512,14);
 g.fillStyle='#e5e6df';g.textAlign='center';g.font='bold 50px Arial';g.fillText('TÜV Rheinland',256,165,433);
 g.fillRect(46,186,420,4);
 g.font='bold 24px Arial';g.fillText('RACE CONTROL',256,232);
 for(let i=0;i<5;i++){
  const y=406+126*i;
  g.fillStyle='#272f35';g.fillRect(0,y,512,71);
  for(let x=4;x<512;x+=64){
   const gradient=g.createLinearGradient(0,y,0,y+63);gradient.addColorStop(0,'#728692');gradient.addColorStop(.6,'#354854');gradient.addColorStop(1,'#27363d');
   g.fillStyle=gradient;g.fillRect(x,y+5,59,61);
  }
  g.fillStyle='#8b9697';g.fillRect(0,y+71,512,4);
 }
 const map=new THREE.CanvasTexture(c);map.anisotropy=8;map.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.69,metalness:.16});
}
