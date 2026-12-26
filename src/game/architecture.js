// Surveyed building outlines keep the glazing tied to the correct facade.
function circuitArchitecture(scene){
 const T=THREE;
 const columnTransforms=[],eaveTransforms=[],detailDummy=new T.Object3D();
 function reliefMaps(image,windowMask){
  const w=image.width,h=image.height,ctx=image.getContext('2d'),rgba=ctx.getImageData(0,0,w,h).data;
  const height=new Float32Array(w*h),rough=document.createElement('canvas'),normal=document.createElement('canvas');
  rough.width=normal.width=w;rough.height=normal.height=h;
  const rc=rough.getContext('2d'),nc=normal.getContext('2d'),rd=rc.createImageData(w,h),nd=nc.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];
   const glass=windowMask&&b>r*1.09&&g>r*1.02;
   height[i]=(r*.25+g*.62+b*.13)+(glass?18:0);
   const roughness=glass?39:218;rd.data[k]=rd.data[k+1]=rd.data[k+2]=roughness;rd.data[k+3]=255;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,k=i*4,left=height[y*w+Math.max(0,x-1)],right=height[y*w+Math.min(w-1,x+1)];
   const up=height[Math.max(0,y-1)*w+x],down=height[Math.min(h-1,y+1)*w+x];
   const nx=Math.max(0,Math.min(255,128-(right-left)*1.35)),ny=Math.max(0,Math.min(255,128-(down-up)*1.35));
   nd.data[k]=nx;nd.data[k+1]=ny;nd.data[k+2]=246;nd.data[k+3]=255;
  }
  rc.putImageData(rd,0,0);nc.putImageData(nd,0,0);
  const normalMap=new T.CanvasTexture(normal),roughnessMap=new T.CanvasTexture(rough);
  for(const tex of [normalMap,roughnessMap]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;}
  return {normalMap,roughnessMap};
 }
 function facade(type){
  const tower=type===2,hotel=type===3;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d'),coat=tower?'#b4bebf':hotel?'#8f938f':'#ccc9bf';
  c.fillStyle=coat;c.fillRect(0,0,512,256);
  const grad=c.createLinearGradient(0,20,0,201);grad.addColorStop(0,'#829ba5');grad.addColorStop(.53,'#63808d');grad.addColorStop(.57,'#4f6670');grad.addColorStop(1,'#374950');
  for(let i=0;i<4;i++){
   const x=i*128,w=tower?122:91,left=x+(tower?2:18);
   c.fillStyle='#515b5e';c.fillRect(left-3,24,w+6,161);c.fillStyle=grad;c.fillRect(left,28,w,151);
   c.fillStyle=tower?'#9ca8a8':'#babcb7';c.fillRect(left+w*.55,28,3,151);
   c.fillStyle='#6e7778';c.fillRect(left,109,w,2);
   if(hotel){c.fillStyle='#3b4448';c.fillRect(x+6,207,116,14);}
   if(tower){c.fillStyle='#d2d4ca';c.fillRect(x,11,128,11);c.fillRect(x,191,128,10);}
   if(!tower){c.fillStyle='#adafa8';c.fillRect(x+9,175,112,7);c.fillStyle='#647071';c.fillRect(x+8,165,112,3);}
  }
  c.fillStyle='#869091';c.fillRect(0,226,512,9);c.fillStyle='#d6d7d0';c.fillRect(0,235,512,5);
  const tx=new T.CanvasTexture(canvas);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
  const maps=reliefMaps(canvas,true),material=new T.MeshStandardMaterial({map:tx,...maps,roughness:1,metalness:tower?.17:.08,side:T.DoubleSide});
  material.normalScale.set(.18,.18);return material;
 }
 const facades=[null,facade(1),facade(2),facade(3)];
 function kind(x,z){
  for(const [type,poly] of GP_BUILDINGS){
   let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
   }if(inside)return type;
  }return 0;
 }
 // BMW pedestrian bridge, OSM way 34444288. The four surveyed corners span both lanes.
 const group=new T.Group(),ends=[[120.8,145.6],[155.1,113.7]],dx=ends[1][0]-ends[0][0],dz=ends[1][1]-ends[0][1],length=Math.hypot(dx,dz);
 group.position.set(137.95,Ground.heightAt(137.95,129.65)+6.05,-129.65);
 group.rotation.y=Math.atan2(dz,dx);scene.add(group);
 const steel=new T.MeshStandardMaterial({color:0xaeb6b8,metalness:.57,roughness:.41});
 const dark=new T.MeshStandardMaterial({color:0x353c40,metalness:.45,roughness:.58});
 const glass=new T.MeshStandardMaterial({color:0x60808e,metalness:.60,roughness:.22});
 function box(x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);}
 box(0,0,0,length,.5,6.45,dark);box(0,1.63,0,length,2.9,5.98,glass);box(0,3.23,0,length+.4,.26,6.6,steel);
 for(let j=0;j<=16;j++)box(-length/2+j*length/16,1.63,0,.13,2.97,6.09,steel);
 for(const sign of [-1,1]){
  if(sign>0)box(length/2-.85,-3.13,0,.74,6.15,4.45,steel);
  box(0,.92,sign*3.11,length,1.36,.12,dark);
 }
 // Span the pit lane to the balcony. The surveyed west end is over
 // the working apron, so no pier is placed in the lane.
 const tie=-length*.5-5.0;
 box(tie,0,0,10.32,.5,6.45,dark);
 box(tie,1.63,0,10.32,2.9,5.98,glass);
 box(tie,3.23,0,10.32,.26,6.60,steel);
 for(let j=1;j<=4;j++)box(-length/2-j*2.48,1.63,0,.115,2.97,6.12,steel);
 for(const sign of [-1,1]){
  box(tie,.92,sign*3.11,10.15,1.36,.12,dark);
  for(let j=0;j<3;j++)box(tie+3-j*2.55,1.65,sign*3.19,2.55,2.91,.11,[0x4a91bc,0x244880,0xb42c38][j]);
  box(-5,-.30,sign*2.68,length+10,.25,.36,steel);
 }
 for(const x of [-30,-27,-24,-21,-18,-15])box(x,-.26,0,.24,.22,5.8,steel);
 const cv=document.createElement('canvas');cv.width=2048;cv.height=160;const ctx=cv.getContext('2d');ctx.fillStyle='#20262d';ctx.fillRect(0,0,2048,160);
 ctx.fillStyle='#ecebe5';ctx.font='bold 100px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BMW',744,84);ctx.fillText('POWER',1290,84);ctx.font='italic 900 105px Arial';ctx.fillText('M',1046,84);
 for(let j=0;j<3;j++){ctx.fillStyle=['#68b4db','#233678','#d73339'][j];ctx.beginPath();ctx.moveTo(879+j*26,122);ctx.lineTo(923+j*26,41);ctx.lineTo(949+j*26,41);ctx.lineTo(905+j*26,122);ctx.fill();}
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=12;
 const mat=new T.MeshLambertMaterial({map});for(const sign of [-1,1]){
  const board=new T.Mesh(new T.PlaneGeometry(length,2.93),mat);board.position.set(0,1.65,sign*3.19);board.rotation.y=sign<0?Math.PI:0;board.receiveShadow=true;group.add(board);
 }
 // Two pylons and the cable stays seen above the BMW fascia.
 const stayMaterial=new T.MeshStandardMaterial({color:0x5a636b,roughness:.58,metalness:.43});
 for(const x of [-length*.26,length*.26]){
  box(x,5.1,0,.19,4.1,.28,steel);
  box(x,7.16,0,.29,.15,.33,dark);
  for(const offset of [-6,-3.9,3.9,6])for(const z of [-2.8,2.8]){
   const a=new T.Vector3(x,7.13,0),b=new T.Vector3(x+offset,3.19,z);
   const stay=new T.Mesh(new T.CylinderGeometry(.023,.023,a.distanceTo(b),6),stayMaterial);
   stay.position.copy(a).lerp(b,.5);
   stay.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
   group.add(stay);
  }
 }
 // Forestry crossing, way 29898554. Keep the piers at the surveyed ends.
 const crossing=new T.Group(),stepX=35.7,stepZ=-53.8,span=Math.hypot(stepX,stepZ);
 crossing.position.set(1061.55,Course.road.at(23843).h+5.9,-1048.2);
 crossing.rotation.y=Math.atan2(stepZ,stepX);scene.add(crossing);
 const concrete=new T.MeshStandardMaterial({color:0x9d9c91,roughness:.92});
 const pieces=[];
 function member(x,y,z,w,h,d,material){
  const geo=new T.BoxGeometry(w,h,d),mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;crossing.add(mesh);
 }
 member(0,0,0,span,.83,4.6,concrete);
 const board=document.createElement('canvas');board.width=768;board.height=104;
 const mark=board.getContext('2d');mark.fillStyle='#263138';mark.fillRect(0,0,768,104);
 mark.fillStyle='#e2e4e3';mark.textAlign='center';mark.textBaseline='middle';mark.font='bold 78px Arial';
 mark.fillText('WAY AHEAD',384,53,706);
 const banner=new T.CanvasTexture(board);banner.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(12.3,1.29),new T.MeshLambertMaterial({map:banner,side:T.DoubleSide}));
 panel.position.set(0,.33,2.35);crossing.add(panel);
 for(const side of [-1,1]){
  member(side*(span/2-.7),-3.75,0,1.15,7.5,5.05,concrete);
  member(0,.55,side*2.18,span,.45,.21,concrete);
  for(const h of [.90,1.29])member(0,h,side*2.18,span,.061,.055,steel);
  for(let i=0;i<17;i++)pieces.push([mix(-span/2,span/2,i/16),.98,side*2.18]);
 }
 const posts=new T.InstancedMesh(new T.BoxGeometry(.065,.70,.065),steel,pieces.length),matrix=new T.Matrix4();
 pieces.forEach((v,i)=>posts.setMatrixAt(i,matrix.makeTranslation(...v)));posts.computeBoundingSphere();crossing.add(posts);
 // Signs follow the real facade's longest road-facing edge. The dimensions
 // are fitted to the LoD2 building envelope, with all supports on the facade.
 for(const [type,poly,title] of GP_BUILDINGS){
  if(type===2)continue; // The timing tower is fitted directly to the surveyed mesh.
  let facade=null,best=Infinity;
  for(let i=1;i<poly.length;i++){
   const a=poly[i-1],b=poly[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   if(len<9)continue;
   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
   const p=Course.road.pts.reduce((a,b)=>(b.x-x)**2+(b.z-z)**2<(a.x-x)**2+(a.z-z)**2?b:a,Course.road.pts[0]);
   const dist=Math.hypot(p.x-x,p.z-z),score=dist-len*.19;
   if(score<best){
    const reverse=dz*(p.x-x)-dx*(p.z-z)>0?1:-1;
    best=score;facade={x,z,dx:dx/len*reverse,dz:dz/len*reverse,len};
   }
  }
  if(!facade)continue;const {x,z,dx,dz,len}=facade;
  const y=Ground.heightAt(x,z),height=type===2?24:10.8;
  if(!Number.isFinite(y))continue;
  const yaw=Math.atan2(dz,dx),count=Math.max(2,Math.ceil(len/5.2));
  for(let k=0;k<=count;k++){
   const along=(k/count-.5)*len,px=x+dx*along+dz*.31,pz=-z-dz*along+dx*.31;
   const base=Ground.heightAt(px,-pz);if(!Number.isFinite(base))continue;
   detailDummy.position.set(px,base+height*.49,pz);detailDummy.rotation.set(0,yaw,0);
   detailDummy.scale.set(.18,height*.94,.28);detailDummy.updateMatrix();columnTransforms.push(detailDummy.matrix.clone());
  }
  detailDummy.position.set(x+dz*.29,y+height+.12,-z+dx*.29);detailDummy.rotation.set(0,yaw,0);
  detailDummy.scale.set(len+.55,.20,.66);detailDummy.updateMatrix();eaveTransforms.push(detailDummy.matrix.clone());
  const board=new T.Mesh(new T.PlaneGeometry(Math.min(len*.65,type===2?14.0:15.5),type===2?2.16:1.44),
    Gfx.textMat(title,type===2?'#173448':type===3?'#34393c':'#c2c2bc',type===1?'#314239':'#e8ece9','bold 78px Arial',768,124));
  board.position.set(x+dz*.24,y+height,-z+dx*.24);board.rotation.y=Math.atan2(dz,dx);board.receiveShadow=true;scene.add(board);
 }
 function instancedFrame(material,transforms){
  if(!transforms.length)return;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,transforms.length);
  transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
 }
 instancedFrame(new T.MeshStandardMaterial({color:0x596368,roughness:.64,metalness:.27}),columnTransforms);
 instancedFrame(new T.MeshStandardMaterial({color:0x747d80,roughness:.77,metalness:.12}),eaveTransforms);
 return {kind,facades};
}



// One surveyed transform for the supports, deck, soffit and advertising skin.
function buildCrossings(scene){
 const T=THREE,{road}=Course;
 const steel=new T.MeshStandardMaterial({color:0x4c5359,roughness:.55,metalness:.52});
 const metal=new T.MeshStandardMaterial({color:0x829097,roughness:.62,metalness:.35});
 const concrete=SurfaceFilms.concrete();
 const panels={
  ravenol:[[.26,'','#dadfe1',''],[.46,'RAVENOL','#22345a','#f0d477'],[.28,'','#dadfe1','']],
  hyundai:[[.59,'HYUNDAI  N','#d7e4eb','#263845'],[.205,'FALKEN','#19528b','#f2f5fa'],[.205,'FALKEN','#11477e','#f2f5fa']],
  white:[[1,'','#deded8','']],
  hr:[[.32,'H&R','#deddd7','#1e2630'],[.34,'H&R','#deddd7','#1e2630'],[.34,'H&R','#deddd7','#1e2630']],
  xiaomi:[[.11,'','#d8d9cf',''],[.78,'xiaomi SU7 Ultra','#1c2021','#f4f1e7'],[.11,'','#d8d9cf','']],
  audi:[[1,'Audi Sport','#171b20','#ecebe7','#e72d35']],
  return:[[.20,'AUTO BILD sportscars','#deded7','#28282b'],[.14,'H&R','#deded7','#243042'],
          [.37,'RAVENOL','#244273','#f0d477'],[.29,'AUTO BILD sportscars','#deded7','#28282a']]
 };

 function fascia(span,width,height){
  const canvas=document.createElement('canvas');
  canvas.width=Math.min(2048,Math.round(width*78));canvas.height=Math.round(height*112);
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
   let left=0;
   for(const [fraction,name,bg,fg,mark] of panels[span.face]){
    const width=w*fraction;c.fillStyle=bg;c.fillRect(left,0,width+.4,h);
    if(name){
     c.fillStyle=fg;
     c.font=mark?'bold '+Math.round(h*.68)+'px Arial':'italic 900 '+Math.round(h*.64)+'px Arial';
     c.textBaseline='middle';c.textAlign='center';
     const markWidth=mark?h*.80:0;
     const textWidth=Math.min(c.measureText(name).width,width*.91-markWidth);
     const labelX=left+(width+markWidth)/2;
     c.fillText(name,labelX,h*.54,textWidth);
     if(mark){
      const x=labelX-textWidth/2-h*.72;
      c.fillStyle=mark;c.beginPath();c.moveTo(x+h*.16,h*.24);c.lineTo(x+h*.66,h*.24);
      c.lineTo(x+h*.50,h*.78);c.lineTo(x,h*.78);c.closePath();c.fill();
     }
    }
    left+=width;
   }

  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,roughness:.71,metalness:.09});
 }
 for(const span of Course.crossings){
  const p=road.at(span.s),[left,right]=Course.crossingBounds(span),width=right-left;
  const bridge=span.kind==='bridge',top=span.height,group=new T.Group();
  group.name='crossing:'+span.face;group.position.set(p.x,p.h,-p.z);group.rotation.y=-p.yaw;
  scene.add(group);group.updateMatrixWorld(true);
  const baseAt=(x,z)=>{
   const world=group.localToWorld(new T.Vector3(x,0,z));
   const ground=Ground.heightAt(world.x,-world.z);
   return Number.isFinite(ground)?ground-p.h:-1;
  };
  function box(x,y,z,w,h,d,material){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);
   m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  }
  function strut(a,b,r){
   const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from);
   const mid=from.lerp(to,.5),m=box(mid.x,mid.y,mid.z,r,delta.length(),r,steel);
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  }
  const mid=(left+right)*.5,half=span.half,signHeight=span.face==='hyundai'?1.82:bridge?.98:.92;
  const deckBottom=top-(bridge?1.12:.68);
  if(bridge){
   box(mid,(top+deckBottom)*.5,0,width+1.75,top-deckBottom,half*2,concrete);
   for(const z of [-half+.64,half-.64])box(mid,deckBottom-.15,z,width+.38,.30,.47,concrete);
   for(const z of [-half+.10,half-.10]){
    box(mid,top+.23,z,width+1.75,.46,.19,concrete);
    box(mid,top+1.05,z,width+1.75,.085,.095,steel);
    for(let i=0;i<=12;i++)box(left-.75+(width+1.5)*i/12,top+.67,z,.056,.85,.061,metal);
   }
   for(const x of [left,right]){
    const base=Math.min(baseAt(x,-half*.66),baseAt(x,half*.66))-.29;
    box(x,(base+deckBottom)*.5,0,1.30,deckBottom-base,half*2-.12,concrete);
    box(x,deckBottom-.23,0,1.83,.46,half*2+.23,concrete);
   }
  }else{
   const depth=2*half,underside=top-.53;
   for(const x of [left,right]){
    const base=baseAt(x,0)-.18;
    if(span.face==='hyundai'&&x===right){
     const material=new T.MeshStandardMaterial({color:0x164570,roughness:.71});
     box(x,(top+base)*.5,0,1.25,top-base,depth+.04,material);
    }
    box(x,base+.16,0,.99,.32,depth+.36,concrete);
    for(const z of [-half*.63,half*.63])box(x,(base+top)*.5,z,.28,top-base,.30,steel);
    strut([x,base+.5,-half*.63],[x,top-.48,half*.63],.097);
    strut([x,top-.48,-half*.63],[x,base+.5,half*.63],.097);
   }
   for(const z of [-half*.71,half*.71]){
    box(mid,top+.45,z,width+.42,.15,.16,steel);
    box(mid,underside,z,width+.42,.20,.18,steel);
    const num=Math.max(1,Math.ceil(width/2.5));
    for(let j=0;j<num;j++){
     const a=left+width*j/num,b=left+width*(j+1)/num;
     strut([a,underside,z],[b,top+.45,z],.083);
    }
   }
   for(let j=0;j<=6;j++)box(left+width*j/6,underside,0,.11,.13,depth,metal);
  }
  if(span.face!=='white'||!bridge){
   const face=fascia(span,width,signHeight),depth=bridge?.13:.29;
   const panelZ=bridge?half+depth*.49:half*.75+.13;
   const panelY=bridge?top-signHeight*.52:top-.025;
   box(mid,panelY,panelZ,width-.2,signHeight,depth,[steel,steel,steel,steel,face,steel]);
  }
 }
}
