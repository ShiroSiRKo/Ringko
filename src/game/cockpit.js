// The track camera, both mirrors and the recorder share one rearward view.
// Extract only the connected lens triangles from the bundled race meshes.
// No edits to the donor meshes, their UVs, decals or showroom materials.
function facePatch(model,name,idx){
 const T=THREE,obj=model.getObjectByName(name),geo=obj.geometry,ix=geo.index,p=geo.attributes.position,
 mat=model.matrixWorld.clone().invert().multiply(obj.matrixWorld),point=i=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(mat);
 const origin=point(3*idx),normal=new T.Triangle(origin,point(3*idx+1),point(3*idx+2)).getNormal(new T.Vector3());
 const bucket=[],keys=new Set(),key=v=>v.toArray().map(x=>Math.round(x*10000)).join('/');
 for(let i=0;i<(ix?ix.count:p.count);i+=3){
   let a=point(i);if(a.distanceToSquared(origin)>.11||Math.abs(a.clone().sub(origin).dot(normal))>.01)continue;
   let b=point(i+1),c=point(i+2);
   if(new T.Triangle(a,b,c).getNormal(new T.Vector3()).dot(normal)<.95)continue;
   bucket.push({vertices:[a,b,c],ids:[a,b,c].map(key)});
 }
 keys.add(key(origin));const vertices=[];
 let count;
 do{count=vertices.length;for(const t of bucket)if(!t.used&&t.ids.some(k=>keys.has(k))){t.used=true;vertices.push(...t.vertices);t.ids.forEach(k=>keys.add(k))}}while(count<vertices.length);
 if(name==='Shell_Mirror'&&idx===132){
  vertices.length=0;
  for(let j=116*3;j<148*3;j++)vertices.push(point(j));
 }
 const up=new T.Vector3(0,1,0).projectOnPlane(normal).normalize(),right=up.clone().cross(normal);
 const box=new T.Box3().setFromPoints(vertices.map(v=>new T.Vector3(v.dot(right),v.dot(up),v.dot(normal))));
 const size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3());
 const at=right.clone().multiplyScalar(centre.x).addScaledVector(up,centre.y).addScaledVector(normal,centre.z);
 return {vertices,normal,up,right,size,at}
}

function fitCockpit(g,carIndex){
 const T=THREE,c=CARS[carIndex],porsche=carIndex===1,bmw=carIndex===2,vantage=c.no==='88';
 const instruments=[
   [[-.39892,.76491,-.07093],[.01232,.06824,.99759],[.117,.088]],
   [[-.29843,.77183,-.53032],[-.00033,.05409,.99854],[.242,.091]],
   [[-.31239,.8208,-.24888],[0,.13877,.99032],[.164,.101]],
   [[-.3668,.7792,-.1691],[0,.1517,.9884],[.134,.0763]]
 ][carIndex];
 const monitor=[
   [[-.11362,.8037,.02746],[-.27328,.18574,.94383],[.154,.093]],
   [[.06918,.83632,-.47944],[-.40661,-.000065,.9136],[.085,.0208],-.04855],
   [[-.0543,.84593,-.28763],[-.14046,.17153,.97511],[.17,.094]],
   [[-.1203,.7756,-.2100],[-.307,.149,.94],[.151,.092]]
 ][carIndex];
 function mount([at,n,[w,h],roll=0],material,scale=1,y=0,z=.001){
   const normal=new T.Vector3(...n).normalize(),up=new T.Vector3(0,1,0).projectOnPlane(normal).normalize();
   const o=new T.Mesh(new T.PlaneGeometry(w,h*scale),material);
   o.position.set(...at).addScaledVector(normal,z).addScaledVector(up,h*y);
   o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(normal),up,normal));
   if(roll)o.rotateZ(roll);
   o.renderOrder=3;g.add(o);return o;
 }
 // The front face is flush with the original display, the outer lip is
 // bevelled away from it. One small indexed part per primary instrument.
 const surrounds=[];
 function surround(layout){
   const [w,h]=layout[2],positions=[],indices=[],colors=[];
   const ring=(width,height,z,paint)=>{
     const color=new T.Color(paint),r=Math.min(.0046,height*.102);
     for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
       const p=[x*(width*.5-r),y*height*.5,z],q=[x*width*.5,y*(height*.5-r),z];
       positions.push(...(x*y===1?[...q,...p]:[...p,...q]));colors.push(...color.toArray(),...color.toArray());
     }
   };
   ring(w*.981,h*.973,.002,0x111419);ring(w+.003,h+.003,.0041,0x454b4e);
   ring(w+.009,h+.009,.0041,0x23272a);ring(w+.013,h+.013,-.002,0x121518);
   for(let k=0;k<24;k++){
     const j=(k>>3)*8+(k+1)%8;
     indices.push(k,k+8,j+8,k,j+8,j);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
   const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.48,side:T.DoubleSide});
   const trim=mount(layout,mat,1,0,0);trim.geometry.dispose();trim.geometry=geo;surrounds.push(trim);
 }
 surround(instruments);if(!porsche)surround(monitor);
 function lcd(layout,width){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=Math.round(width*layout[2][1]/layout[2][0]);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
   mat.onBeforeCompile=sh=>{
     sh.uniforms.screenLevel=NaturalLight.cockpitDetail;
     sh.fragmentShader='uniform float screenLevel;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
       if(screenLevel>.5){
         vec2 face=vMapUv-.5;
         float rim=smoothstep(.42,.50,max(abs(face.x),abs(face.y)));
         float reflection=smoothstep(.03,.30,face.y-.22*face.x);
         diffuseColor.rgb=diffuseColor.rgb*(1.-.31*rim)+vec3(.006,.011,.016)*(.4+reflection);
       }`);
   };
   mount(layout,mat);
   const ctx=canvas.getContext('2d'),w=width,h=canvas.height;
   const rect=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x*w,y*h,a*w,b*h)};
   const label=(str,x,y,size,max,col='#e0e6ed',weight=700)=>{
    ctx.fillStyle=col;ctx.font=weight+' '+Math.round(size*h)+'px "Bahnschrift","Arial",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x*w,y*h,max*w);
   };
   const glass=ctx.createLinearGradient(0,0,w*.28,h);
   glass.addColorStop(0,'rgba(165,202,228,.072)');glass.addColorStop(.45,'rgba(120,156,192,.014)');glass.addColorStop(1,'rgba(4,10,16,.11)');
   const frame=()=>{ctx.strokeStyle='rgba(4,8,12,.92)';ctx.lineWidth=Math.max(4,w*.014);ctx.strokeRect(0,0,w,h);ctx.strokeStyle='rgba(170,196,214,.14)';ctx.lineWidth=1;ctx.strokeRect(w*.009,h*.012,w*.982,h*.976);};
   return {rect,label,ctx,w,h,commit(){rect(0,0,1,1,glass);ctx.fillStyle='rgba(0,0,0,.045)';for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);frame();tex.needsUpdate=true}};
 }
 // 992 panels 117, 118 and 119. RaceLogic has a small clockwise roll.
 const main=lcd(instruments,porsche?640:480),nav=lcd(monitor,porsche?320:448);
 const status=porsche?lcd([[-.52890,.74761,-.50253],[.25851,-.00007,.96601],[.047,.034]],192):null;
 // R4: small blue timer housing in Object_70, screen faces 3278 and 3279.
 const timer=vantage?lcd([[.0398,.8068,-.1857],[-.371,.1489,.9166],[.054,.037]],256):bmw?lcd([[-.501,.754,-.3953],[.0396,.1863,.9817],[.066,.023]],256):null;
 const mirrorWidth=()=>quality==='ultra'?832:gfxSettings.textureDetail==='high'?704:512;
 const rtW=mirrorWidth(),rtH=rtW*27/64;
 const target=new T.WebGLRenderTarget(rtW,rtH,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true,stencilBuffer:false});
 const lens=new T.PerspectiveCamera(43,rtW/rtH,.22,390),look=new T.Vector3(),last=new T.Vector3(1e5,0,0);
 const video=[],gain={value:1};
 function cameraGlass(crop,brightness){
   const mat=new T.ShaderMaterial({
    toneMapped:false,uniforms:{feed:{value:target.texture},crop:{value:new T.Vector4(...crop)},intensity:{value:brightness},gain},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
    uniform sampler2D feed;uniform vec4 crop;uniform float intensity,gain;varying vec2 st;
    void main(){
      vec2 uv=crop.xy+(st-.5)*crop.zw;
      vec3 col=max(texture2D(feed,uv).rgb*gain,vec3(0.));
      col=(col*(2.45*col+.03))/(col*(2.38*col+.58)+.14)*intensity;
      vec2 edge=abs(st-.5)*2.;
      float bezel=1.-smoothstep(.94,1.0,max(edge.x,edge.y))*.42;
      col*=(1.-.28*dot(st-.5,st-.5))*bezel;
      gl_FragColor=vec4(col*vec3(.95,.99,1.)+.002,1.);
      #include <colorspace_fragment>
    }`});
    mat.userData.unique=true;return mat;
 }
 if(!porsche){
   const feed=mount(monitor,cameraGlass([.5,.50,-monitor[2][0]/monitor[2][1]/.78/lens.aspect,1],.92),.78,.107,.0017);
   video.push(feed);
 }
 raceCar.updateMatrixWorld(true);
 const mirrors=[[['Object_238',31,0],['Object_238',103,-1]],(raceCar.getObjectByName('Shell_Mirror')?[['Shell_Mirror',35,-1],['Shell_Mirror',95,0],['Shell_Mirror',132,-2]]:[['Body_2_0',5813,-1]]),[['BMWMAT_Details_MAT1',15146,-1],['BMWMAT_Details_MAT1',8110,0]],[['Object_200',7,-1],['Object_205',7,1],['Object_72',18,-2]]][carIndex];
 for(const [name,idx,side] of mirrors){
   const f=facePatch(raceCar,name,idx),pos=[],uv=[];
   for(const p of f.vertices){
     pos.push(...p.toArray());const v=p.clone().sub(f.at);uv.push(.5+v.dot(f.right)/f.size.x,.5+v.dot(f.up)/f.size.y);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const crop=side===-2?[.5,.50,-1,lens.aspect*f.size.y/f.size.x]:porsche||vantage?[side===-1?.755:.245,.5,-.46,.46*lens.aspect*f.size.y/f.size.x]:side===-1?[.785,.47,-.424,.58]:[.5,.516,-.765,.46];
   const lensMesh=new T.Mesh(geo,cameraGlass(crop,.68));
   lensMesh.position.copy(f.normal).multiplyScalar(.00065);g.add(lensMesh);video.push(lensMesh);
 }
 let due=0;
 g.userData.releaseVideo=()=>target.dispose();
 g.userData.capture=(hz=30)=>{
   if(!rearVideo)return;
   const now=performance.now(),pos=g.position;
   if(now<due&&last.distanceToSquared(pos)<36&&gain.value===(postFX?.enabled&&!postFX.failed?1:renderer.toneMappingExposure))return;
   const w=mirrorWidth();if(w!==target.width)target.setSize(w,w*27/64);
   due=now+1000/hz;last.copy(pos);
   const rot=g.quaternion;
   lens.position.set(0,1.15,2.05).applyQuaternion(rot).add(pos);
   lens.up.set(0,1,0).applyQuaternion(rot);lens.lookAt(look.set(0,-.044,1).applyQuaternion(rot).add(lens.position));
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
   gain.value=postFX?.enabled&&!postFX.failed?1:renderer.toneMappingExposure;
   try{
     g.visible=raceCar.visible=false;renderer.shadowMap.autoUpdate=false;
     world.sky.position.copy(lens.position);
     renderer.setRenderTarget(target);renderer.render(world.scene,lens);
   }finally{
     renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadows;
     world.sky.position.copy(camera.position);g.visible=raceCar.visible=true;
   }
 };
 const lapText=t=>{if(!Number.isFinite(t)||t<=0)return '0:00.000';const ms=Math.round(t*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
 const deltaText=d=>d==null?'—':(d<0?'−':'+')+Math.abs(d).toFixed(3);
 const liveDelta=car=>{
   const ref=comparisonLap();if(!ref||!car.lap||car.inPit)return null;
   const splits=Array.isArray(ref.splits)?ref.splits:[],gates=Course.sectorEnds;
   const distance=(car.s-Course.finish+Course.L)%Course.L;
   let previousS=0,previousT=0;
   for(let i=0;i<gates.length;i++){
     const nextS=gates[i],nextT=splits[i];if(!Number.isFinite(nextT))break;
     if(distance<=nextS)return car.clock-(previousT+(nextT-previousT)*clamp((distance-previousS)/Math.max(1,nextS-previousS),0,1));
     previousS=nextS;previousT=nextT;
   }
   if(Number.isFinite(ref.time))return car.clock-(previousT+(ref.time-previousT)*clamp((distance-previousS)/Math.max(1,Course.L-previousS),0,1));
   return null;
 };
 const white='#f0f5f6',black='#04080c',cyan='#74cfe9',green='#83ef9f',amber='#ffcd65';
 // Bake small lens sprites once. No per-LED blur or gradient work while driving.
 const lamps=new Map();
 function lamp(tint){
   if(lamps.has(tint))return lamps.get(tint);
   const tile=document.createElement('canvas');tile.width=tile.height=64;
   const x=tile.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);
   r.addColorStop(0,'#fffde2');r.addColorStop(.19,'#fffae0');r.addColorStop(.36,tint);
   r.addColorStop(.5,tint+'c9');r.addColorStop(1,tint+'00');
   x.fillStyle=r;x.fillRect(0,0,64,64);lamps.set(tint,tile);return tile;
 }
 function dash(a,rpm,speed,gear){
   const {rect,label,ctx,w,h}=main;
   const rev=a.rpm/c.red,hot=rev>.965,edge=vantage?'#efc77e':porsche?'#7eafd3':'#a1a9ac';
   rect(0,0,1,1,black);
   // Lenses have a dark recessed bezel, a coloured core and a controlled bloom.
   for(let i=0;i<15;i++){
     const on=rev>.64+.022*i,col=hot?'#76caff':i<7?'#4ef28f':i<11?'#ffcb48':'#ff4436';
     const x=(.054+i*.0637)*w,y=.078*h,r=w*.0205;
     ctx.beginPath();ctx.arc(x,y,r*1.16,0,2*Math.PI);ctx.fillStyle='#0c1118';ctx.fill();
     if(on)ctx.drawImage(lamp(col),x-2*r,y-2*r,r*4,r*4);
     else{ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle='#202a32';ctx.fill();}
   }
   for(let j=0;j<25;j++){
     const high=j>19,col=high?'#e5503a':j>15?'#e6ad40':'#687d8c';
     rect(.025+j*.0393,j%4===0?.117:.128,.004,j%4===0?.026:.015,col);
   }
   rect(.025,.146,.95,.030,'#1e2933');rect(.025,.146,.95*clamp(rev,0,1),.030,hot?'#ff4937':bmw?'#a8d0ee':cyan);
   // Thin throttle (green) and brake (red) telemetry strips under the rev bar.
   rect(.025,.184,.46,.014,'#141c24');rect(.025,.184,.46*clamp(a.gas||0,0,1),.014,'#4fe688');
   rect(.515,.184,.46,.014,'#141c24');rect(.975-.46*clamp(a.brake||0,0,1),.184,.46*clamp(a.brake||0,0,1),.014,'#ef4538');
   function cell(x,y,b,d,title,value,color=white,rule=edge){
     rect(x,y,b,d,'#536471');rect(x+.004,y+.007,b-.008,d-.014,'#0a1117');
     if(!porsche)rect(x+.004,y+.007,b-.008,d*.318,bmw?'#163550':vantage?'#403422':'#24313c');
     if(porsche)rect(x,y,b,d*.34,rule);
     label(title,x+b/2,y+d*.195,Math.min(.13,d*.32),b*.81,porsche?black:rule);
     label(value,x+b/2,y+d*.652,Math.min(d*(title==='RPM'?.448:.552),b*w/h*(String(value).length>3?.53:.91)),b*.885,color);
   }
   const lap=a.inPit?'PIT':a.lap||(a.armed?'–':'OUT'),tc=a.tcCut>.07,abs=Math.max(a.absF,a.absR)>.08;
   const left=porsche?.389:.33,right=porsche?.62:.64;
   const bias=assist.bias+'%';
   rect(left,.21,right-left,.565,hot?'#ae221b':edge);
   if(!hot)rect(left+.007,.221,right-left-.014,.543,black);
   label(gear,(left+right)/2,.518,.608,right-left-.048,hot?white:bmw?green:white);
   if(bmw){
     cell(.021,.21,.292,.35,'RPM',rpm,green);
     cell(.655,.21,.324,.565,'KM/H',speed);
     cell(.021,.58,.292,.395,'BIAS',bias);
     for(const [x,str,col,active] of [[.33,'TC '+assist.tc,'#438fd8',tc],[.555,'ABS '+assist.abs,'#c34230',abs],[.814,'L '+lap,'#247a4d',false]]){
       let b=x===.33?.213:x===.555?.247:.165;rect(x,.801,b,.175,active?amber:col);label(str,x+b/2,.9,.129,b*.9,active?black:white);
     }
   }else{
     cell(.021,.21,left-.036,.565,porsche?'Speed':'RPM',porsche?speed:rpm);
     cell(right+.015,.21,.964-right,.565,porsche?'Engine RPM':'KM/H',porsche?rpm:speed);
     const data=[['TC '+assist.tc,tc?black:cyan,tc],['ABS '+assist.abs,abs?black:amber,abs],['BB '+bias,white],['L '+lap,white]];
     for(let i=0;i<4;i++){
       let x=[.021,.23,.498,.794][i],b=[.195,.254,.282,.185][i],v=data[i];
       rect(x,.80,b,.17,v[2]?amber:vantage?'#182a49':porsche?'#193654':'#1c262e');label(v[0],x+b/2,.894,.124,b*.93,v[1]);
     }
   }
   main.commit();
 }
 function auxiliary(a,delta,ref){
   const {label,rect}=nav,clock=a.lap?lapText(a.clock):a.inPit?(Course.pitLimited(a.s)?'PIT 60':a.s<Course.pitSpeedStart?'PIT IN':'EXIT'):a.armed?'START':'OUT LAP';
   const state=a.inPit?'PIT':a.invalid||a.rewound?'INV':a.lap?'L'+String(a.lap).padStart(2,'0'):a.armed?'RDY':'OUT';
   const tint=a.inPit||a.invalid||a.rewound?amber:green;
   rect(0,0,1,1,black);
   if(porsche){
     // The 992 has one wide mirror and a dedicated timer, no second camera on the dash.
     label(a.lap?clock.slice(0,-1):clock,.5,.534,.84,.93,'#fff2b0');
     status.rect(0,0,1,1,'#0c151d');
     status.rect(.02,.04,.96,.43,tint);
     status.label(state,.5,.27,.39,.87,black);
     status.label(delta==null?'Δ —':deltaText(delta),.5,.75,.34,.92,delta==null?white:delta<=0?green:amber);
     status.commit();
   }else if(rearVideo){
     rect(0,.778,1,.012,'#526272');rect(.009,.805,.149,.176,tint);
     label(state,.084,.90,.125,.136,black);label(clock,.394,.903,.174,.445);
     label(delta==null?(a.lap?'Δ  —':'CAM'):deltaText(delta),.812,.9,.155,.335,delta==null?'#87969f':delta<=0?green:amber);
   }else{
     rect(.03,.048,.94,.158,'#253442');label(state,.14,.134,.123,.18,tint);label('LAP TIME',.72,.134,.117,.44);
     label(clock,.5,.424,.36,.92,white);rect(.03,.595,.94,.012,'#56666e');
     label(compareLapId==='auto'?'BEST':'REF',.164,.708,.123,.24,cyan);label(ref?lapText(ref.time):'—',.667,.708,.168,.606);
     label('DELTA',.164,.896,.123,.24,cyan);label(deltaText(delta),.667,.896,.177,.606,delta==null?white:delta<=0?green:amber);
   }
   nav.commit();
   if(timer&&vantage){
     timer.rect(0,0,1,1,'#07161e');
     timer.label('LAP  '+state,.5,.24,.24,.84,tint);
     timer.label(a.lap?clock.slice(0,-2):'–:––.–',.5,.67,.42,.94,'#f2ece3');
     timer.commit();
   }else if(timer){timer.rect(0,0,1,1,'#081725');timer.label(a.lap?clock.slice(0,-2):'–:––.–',.5,.55,.77,.91,'#ffe2a0');timer.commit()}
 }
 let lastSpeed,lastRPM,lastClock,mainKey='',navKey='',nextTick=0;
 return (a,visible)=>{
   if(!visible){due=nextTick=0;return}
   const speed=Math.round(Math.hypot(a.u,a.v)*3.6),rpm=Math.round(a.rpm/10)*10,gear=a.gear<0?'R':a.gear||'N';
   for(const trim of surrounds)trim.visible=gfxSettings.cabinDetail>0;
   const k=[gfxSettings.cabinDetail,gear,a.lap,a.inPit,a.tcCut>.07,Math.max(a.absF,a.absR)>.08,assist.tc,assist.abs,assist.bias,a.rpm>c.red*.965].join();
   const now=performance.now(),ref=comparisonLap();
   const nk=[rearVideo,a.lap,a.inPit,a.inPit&&Course.pitLimited(a.s),a.armed,a.invalid,a.rewound,ref?.time,compareLapId].join();
   if(k===mainKey&&nk===navKey&&now<nextTick&&Math.abs(a.clock-lastClock)<.075)return;
   nextTick=now+[66,42,28][gfxSettings.cabinDetail];
   if(k!==mainKey||rpm!==lastRPM||speed!==lastSpeed||Math.abs((a.gas||0)-(main.lastGas||0))>.04||Math.abs((a.brake||0)-(main.lastBrake||0))>.04){main.lastGas=a.gas;main.lastBrake=a.brake;dash(a,rpm,speed,gear);lastSpeed=speed;lastRPM=rpm;mainKey=k}
   if(nk!==navKey||a.clock!==lastClock){
     if(nk!==navKey){for(const o of video)o.visible=rearVideo;due=0}
     auxiliary(a,liveDelta(a),ref);navKey=nk;lastClock=a.clock;
   }
 };
}
