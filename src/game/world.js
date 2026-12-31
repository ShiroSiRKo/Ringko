function createRenderer(canvas){
 const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMappingExposure=.94;
 return r;
}
function illumination(scene,showroom=false){
 const T=THREE;scene.add(new T.HemisphereLight(showroom?0xe4eeff:0xc2dcff,showroom?0x687482:0x666d62,showroom?1.12:.90));
 const sun=new T.DirectionalLight(showroom?0xffffff:0xffecd4,showroom?2.42:4.04);
 sun.position.set(-220,390,190);scene.add(sun);
 if(!showroom){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-78,right:78,top:78,bottom:-78,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.000125;sun.shadow.normalBias=.027;scene.add(sun.target);scene.userData.sun=sun;}
 if(showroom){const rim=new T.DirectionalLight(0xc3daff,2.25);rim.position.set(4,3,-3);scene.add(rim);}
}
function reflections(renderer){
 const T=THREE,env=new T.Scene();env.background=new T.Color(0x333b40);
 for(const [x,y,z,sx,sy,sz,col] of [[-5,5,0,1.2,5,10,0xf5f2e9],[3,6,-2,9,1.2,7,0xfff2dc],[5,2,4,3,5,8,0xcbd9e3],[-2,-3,3,14,2,12,0x20272a],[0,8,1,12,.8,8,0xe7edf0],[-9,1,-4,2,4,8,0x71808a]]){
   const panel=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:col}));panel.position.set(x,y,z);env.add(panel);
 }
 const generator=new T.PMREMGenerator(renderer),target=generator.fromScene(env,.038);generator.dispose();
 env.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return target.texture;
}
function workshop(){
  const T=THREE,s=new T.Scene();s.fog=new T.FogExp2(0x0b0d0c,.033);s.background=new T.Color(0x0b0d0c);illumination(s,true);
  const {mat,mesh,box}=Gfx;
  const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,toneMapped:false});
  const floor=mesh(s,new T.PlaneGeometry(140,140),mat(0x343e46,.18,.57));floor.rotation.x=-Math.PI/2;floor.position.y=-.011;
  for(let j=-12;j<13;j++){box(s,j*2,-.002,0,.014,.01,55,mat(0x222b32));box(s,0,-.003,j*2,55,.01,.014,mat(0x222b32))}
  // Four walls so the preview camera can orbit the full circle.
  const wall=new T.Group();s.add(wall);
  for(let j=-6;j<=6;j++){box(wall,j*2.5,3.2,-9.6,2.46,6.4,.13,flat(j%2?0x0f1212:0x111414));box(wall,j*2.5,3.7,-9.47,2.12,.045,.08,flat(0x1a1e1e));}
  // Every wall carries the same dressing: a black slab at its left end, a charcoal slab at its right end with one thin green edge, and the circuit outline in white between them.
  const quad=(pts,material)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex([0,1,2,0,2,3]);return new T.Mesh(g,material)};
  const outline=(()=>{const pts=Course.road.pts;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const q of pts){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);z0=Math.min(z0,q.z);z1=Math.max(z1,q.z)}
    const size=Math.max(x1-x0,z1-z0),cx=(x0+x1)/2,cz=(z0+z1)/2,k=3.2/size,pos=[],idx=[];
    for(let i=0;i<pts.length;i+=3){const p0=pts[i],p1=pts[(i+3)%pts.length],ax=-2.75-(p0.x-cx)*k,ay=1.75-(p0.z-cz)*k,bx=-2.75-(p1.x-cx)*k,by=1.75-(p1.z-cz)*k,dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1,nx=-dy/l*.011,ny=dx/l*.011;
      pos.push(ax+nx,ay+ny,-9.42,ax-nx,ay-ny,-9.42,bx+nx,by+ny,-9.42,bx-nx,by-ny,-9.42);const n=pos.length/3-4;idx.push(n,n+1,n+2,n+1,n+3,n+2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return new T.Mesh(g,flat(0xece6da,.5))})();
  outline.name='showroom-outline';
  for(let k=0;k<4;k++){
    const dress=new T.Group();dress.rotation.y=k*Math.PI/2;s.add(dress);
    dress.add(quad([[-9.6,0,-9.42],[-4.4,0,-9.42],[-5.2,3.7,-9.42],[-9.6,3.7,-9.42]],flat(0x050606,.55)));
    dress.add(quad([[-.9,0,-9.42],[9.6,0,-9.42],[9.6,3.7,-9.42],[0,3.7,-9.42]],flat(0x202524,.9)));
    dress.add(quad([[-1.03,0,-9.415],[-.95,0,-9.415],[-.05,3.7,-9.415],[-.13,3.7,-9.415]],flat(0xa6dc3a)));
    dress.add(k===0?outline:outline.clone());
  }
  const ceiling=mesh(s,new T.PlaneGeometry(19.2,19.2),flat(0x090b0b),0,6.42,0);ceiling.rotation.x=Math.PI/2;
  const platform=mesh(s,new T.CylinderGeometry(3.45,3.49,.11,96),mat(0x434b51,.26,.43),0,.04,0);
  const ring=mesh(s,new T.RingGeometry(3.35,3.37,120),mat(0x83918c,.34,.5),0,.099,0);ring.rotation.x=-Math.PI/2;
  // Stage markings: one green arc on the platform, a hairline further out and a soft pool of light on the floor.
  const arc=mesh(s,new T.RingGeometry(3.08,3.13,96,1,-52*Math.PI/180,168*Math.PI/180),flat(0xa6dc3a),0,.1,0);arc.rotation.x=-Math.PI/2;
  const outer=mesh(s,new T.RingGeometry(6.3,6.35,160),flat(0xece6da,.22),0,.002,0);outer.rotation.x=-Math.PI/2;
  {const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,10,128,128,127);g.addColorStop(0,'rgba(236,230,218,.09)');g.addColorStop(1,'rgba(236,230,218,0)');x.fillStyle=g;x.fillRect(0,0,256,256);
   const pool=mesh(s,new T.PlaneGeometry(11.6,11.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),0,.004,0);pool.rotation.x=-Math.PI/2}

 return s;
}
function softShadow(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,9,64,64,63);
 g.addColorStop(0,'rgba(4,8,11,.85)');g.addColorStop(.56,'rgba(4,8,11,.65)');g.addColorStop(1,'rgba(4,8,11,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const o=new THREE.Mesh(new THREE.PlaneGeometry(3.18,6.0),m);o.rotation.x=-Math.PI/2;return o;
}
function facadeRelief(canvas){
 const T=THREE,w=canvas.width,h=canvas.height,pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const height=new Float32Array(w*h),normal=document.createElement('canvas'),rough=document.createElement('canvas');
 normal.width=rough.width=w;normal.height=rough.height=h;
 const nc=normal.getContext('2d'),rc=rough.getContext('2d'),nd=nc.createImageData(w,h),rd=rc.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=i*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2];
  const glass=b>r*1.12&&g>r*1.04;
  height[i]=(r*.25+g*.62+b*.13)+(glass?20:0);
  const value=glass?39:218;rd.data[k]=rd.data[k+1]=rd.data[k+2]=value;rd.data[k+3]=255;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=i*4,left=height[y*w+Math.max(0,x-1)],right=height[y*w+Math.min(w-1,x+1)];
  const up=height[Math.max(0,y-1)*w+x],down=height[Math.min(h-1,y+1)*w+x];
  nd.data[k]=Math.max(0,Math.min(255,128-(right-left)*1.25));
  nd.data[k+1]=Math.max(0,Math.min(255,128-(down-up)*1.25));nd.data[k+2]=246;nd.data[k+3]=255;
 }
 nc.putImageData(nd,0,0);rc.putImageData(rd,0,0);
 const normalMap=new T.CanvasTexture(normal),roughnessMap=new T.CanvasTexture(rough);
 for(const texture of [normalMap,roughnessMap]){texture.wrapS=T.RepeatWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.anisotropy=8;}
 return {normalMap,roughnessMap};
}
function makePitFacade(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
 const c=canvas.getContext('2d'),rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 // Preserve the surveyed door height. The upper facade reaches ~14 m
 // above pit level, well beyond the old 9 m texture's clamped top pixel.
 const extension=384;
 rect(0,0,512,extension,'#777f83');
 for(let j=0;j<extension;j+=9){
   rect(0,j,512,2,'#616a70');rect(0,j+2,512,1,'#949b9d');
 }
 for(let x=0;x<512;x+=128){
   rect(x,0,2,extension,'#464e53');rect(x+2,0,3,extension,'#aab2b3');
 }
 rect(0,31,512,7,'#42494e');rect(0,38,512,6,'#b3bab9');
 rect(0,94,512,17,'#434e54');rect(0,111,512,190,'#1e282e');
 for(let x=0;x<512;x+=64){
   const glass=c.createLinearGradient(0,114,0,294);
   glass.addColorStop(0,'#27323a');glass.addColorStop(.20,'#465866');
   glass.addColorStop(.43,'#657782');glass.addColorStop(.46,'#3a4c55');glass.addColorStop(1,'#253238');
   rect(x+3,116,58,178,glass);
   rect(x+3,142,58,3,'#222d36');rect(x+4,147,2,144,'#71848b');
   rect(x,114,2,181,'#68777b');
 }
 rect(0,295,512,5,'#72818a');rect(0,300,512,12,'#313942');
 rect(0,312,512,7,'#bcc0be');rect(0,319,512,9,'#474f54');
 rect(0,369,512,12,'#353d43');rect(0,381,512,3,'#b6bcbb');
 c.translate(0,extension);
 rect(0,0,512,640,'#9da3a4');
 for(let y=0;y<640;y+=12){rect(0,y,512,1,'#879091');rect(0,y+1,512,1,'#b5babc');}
 rect(0,80,512,152,'#3e494e');
 for(let x=5;x<512;x+=70){const sky=c.createLinearGradient(0,84,0,218);sky.addColorStop(0,'#899ba7');sky.addColorStop(.58,'#687780');sky.addColorStop(.6,'#515b62');sky.addColorStop(1,'#465158');rect(x,86,64,135,sky);}
 rect(0,229,512,12,'#d3d6d7');rect(0,267,512,16,'#5c686e');rect(0,282,512,5,'#364046');
 rect(19,307,405,324,'#343c40');rect(24,313,395,311,'#859096');
 for(let y=315;y<623;y+=10){rect(24,y,395,2,'#657178');rect(24,y+2,395,1,'#a3aaad');}
 rect(12,297,419,14,'#cbd1d4');rect(436,368,61,260,'#48535a');rect(441,374,51,249,'#778389');rect(448,392,38,75,'#4b5d65');rect(482,489,6,4,'#d3d4cd');rect(0,629,512,11,'#6b706f');
 const tx=new THREE.CanvasTexture(canvas);tx.wrapS=THREE.RepeatWrapping;tx.wrapT=THREE.ClampToEdgeWrapping;tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
 const material=new THREE.MeshStandardMaterial({map:tx,...facadeRelief(canvas),roughness:1,metalness:.06,side:THREE.DoubleSide});
 material.normalScale.set(.20,.20);return material;
}
// During scene construction keep crowd feet, flags and camps outside
// the full pit corridor, even where it leaves the primary road.
function pitClearance67(C){
 const cells=new Map(),key=(x,z)=>Math.floor(x/32)*65536+Math.floor(z/32);
 const pts=C.pit.pts;
 for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
   const e={a,dx,dz,len2:dx*dx+dz*dz};
   const k=key((a.x+b.x)*.5,(a.z+b.z)*.5);
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(e);
 }
 return (x,z,clearance)=>{
   const k=key(x,z);
   let dist=32*32,s=-1;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const nearby=cells.get(k+i*65536+j);
     if(!nearby)continue;
     for(const e of nearby){
       const px=x-e.a.x,pz=z-e.a.z;
       const t=Math.max(0,Math.min(1,(px*e.dx+pz*e.dz)/e.len2));
       const dd=(px-e.dx*t)**2+(pz-e.dz*t)**2;
       if(dd<dist){dist=dd;s=e.a.s+t*C.pit.step}
     }
   }
   if(s<0)return false;
   const p=C.pit.at(s),d=(x-p.x)*p.tz-(z-p.z)*p.tx;
   const limits=C.driveLimits(s,true);
   const edge=Math.max(p.w,limits[d<0?0:1])+Math.max(2.15,clearance);
   return dist<edge*edge;
 };
}

async function makeWorld(progress){
 const T=THREE,s=new T.Scene();illumination(s);s.fog=new T.Fog(0xb3c5d7,9,1460);drawEifelHills(s);
 const bytes=Uint8Array.from(atob(SKY_HDR),ch=>ch.charCodeAt(0));
 const data=new RaceHDR().setDataType(T.HalfFloatType).parse(bytes.buffer);
 const daylight=new T.DataTexture(data.data,data.width,data.height,T.RGBAFormat,T.HalfFloatType);
 daylight.mapping=T.EquirectangularReflectionMapping;daylight.colorSpace=T.LinearSRGBColorSpace;
 daylight.minFilter=daylight.magFilter=T.LinearFilter;daylight.flipY=true;daylight.needsUpdate=true;
 s.environment=daylight; // The opaque skydome already covers every pixel.
 const skyMap=new T.TextureLoader().load(SKY_PANORAMA);skyMap.colorSpace=T.SRGBColorSpace;skyMap.wrapS=T.RepeatWrapping;
 // The panorama is already soft. At the atan wrap the implicit LOD jumps
 // to the coarsest mip for a column of pixels, making a dashed bright seam.
 skyMap.minFilter=T.LinearFilter;skyMap.generateMipmaps=false;
 const skyMat=new T.ShaderMaterial({uniforms:{skyGain:{value:1},panorama:{value:skyMap},sunDir:{value:trackSun().normalize()}},side:T.BackSide,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec3 sight;void main(){sight=position;vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip.xyww;}',
  fragmentShader:`
   uniform float skyGain;uniform sampler2D panorama;uniform vec3 sunDir;
   varying vec3 sight;
   void main(){
    vec3 d=normalize(sight);
    float altitude=asin(clamp(d.y,-1.,1.));
    vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,(altitude+.446*smoothstep(.0,.576,altitude)*(1.-smoothstep(.58,1.57,altitude)))*.318309886+.5);
    vec3 skySample=texture2D(panorama,uv).rgb;
    // Panoramic LDR source is decoded to linear. Retain the cloud detail.
    float sunFacing=max(0.,dot(d,sunDir));
    float blue=smoothstep(.018,.25,skySample.b-skySample.r);
    float gap=clamp(blue*.90+smoothstep(.04,.58,altitude)*.32,0.,1.);
    vec3 blueSky=mix(vec3(.36,.575,.88),vec3(.072,.246,.57),smoothstep(.03,.61,altitude));
    vec3 cloud=pow(max(skySample,vec3(.001)),vec3(1.46))*vec3(1.94,1.91,1.87);
    vec3 lightSky=mix(cloud,blueSky,gap*.94);
    vec3 horizon=vec3(.55,.64,.72);
    vec3 radiance=mix(horizon,lightSky,smoothstep(.006,.22,altitude));
    radiance+=vec3(.22,.18,.125)*pow(sunFacing,5.);
    radiance+=vec3(1.36,.93,.48)*pow(sunFacing,110.);
    // Apply one shoulder to luminance so that bright clouds keep their hue.
    radiance*=.84*skyGain;
    float y=max(max(radiance.r,radiance.g),radiance.b);
    float over=max(0.,y-.69);
    radiance*=(min(y,.69)+over/(1.+over*3.3))/max(y,.0001);
    radiance+=vec3(5.0,4.3,3.25)*smoothstep(.99965,.99998,sunFacing);
    gl_FragColor=vec4(radiance,1.);
    #include <colorspace_fragment>
   }`});
 const sky=new T.Mesh(new T.SphereGeometry(10,48,24),skyMat);sky.frustumCulled=false;sky.renderOrder=-100;s.add(sky);
 const lightOffset=trackSun();
 
 const {road,pit}=Course,locate=Ground.onPath,gr=COURSE_DATA.ground,[gx,gz,gs,nx,nz,values]=gr;
 const terrainMap=new T.TextureLoader().load(GROUND_IMAGE);terrainMap.colorSpace=T.SRGBColorSpace;terrainMap.anisotropy=12;
 const geoUV=(x,z)=>[(x-gx)/(gs*(nx-1)),(z-gz)/(gs*(nz-1))];
 const near=new Map(),key=(x,z)=>Math.floor(x/40)+','+Math.floor(z/40);
 for(const path of [road,pit])for(let i=0;i<path.N;i+=2){const p=path.pts[i],k=key(p.x,p.z);if(!near.has(k))near.set(k,[]);near.get(k).push(p)}
 function nearest(x,z,r=1,roadOnly=false){
   let best=Infinity,pt=null;
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(const p of near.get(key(x+a*40,z+b*40))||[]){if(roadOnly&&p.kerbLeft===undefined)continue;const d=(x-p.x)**2+(z-p.z)**2;if(d<best){best=d;pt=p}}
   return [Math.sqrt(best),pt];
 }
 let seed=7359;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const col=new T.Color();
 const buffers={};function quad(id,a,b,c,d,color,uv=null,traffic=null){
  const bucket=id+'|'+Math.floor(a[0]/420)+','+Math.floor(a[2]/420);const buf=buffers[bucket]||(buffers[bucket]={p:[],c:[],uv:[]});col.set(color);
  // Concrete faces carry a tiling texture, so they are unwrapped in metres along
  // their own two edges instead of sharing the world-space mapping the walls use.
  const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l1=Math.hypot(...e1)||1,flat=Math.abs(d[1]-a[1])<.01;
  const e2=flat?[d[0]-a[0],0,d[2]-a[2]]:[0,1,0],l2=Math.hypot(...e2)||1;
  for(const [j,p] of [a,b,c,a,c,d].entries()){
    if(id==='flags')(buf.wind??=[]).push(traffic?.[j===0||j===3||j===5?0:1]||0);
    if(id==='kerb')(buf.traffic??=[]).push(traffic?.[j===0||j===1||j===3?0:1]||0);
    buf.p.push(...p);buf.c.push(id==='rail'?+(j===1||j===2||j===4):col.r,col.g,col.b);if(uv)buf.uv.push(...uv[[0,1,2,0,2,3][j]]);else if(id==='pitWall')buf.uv.push((p[0]*Math.sin(pit.pts[PIT_APPROACH.length+60].yaw)-p[2]*Math.cos(pit.pts[PIT_APPROACH.length+60].yaw))/2.8,p[1]/2.8);else if(id==='verge')buf.uv.push(...geoUV(p[0],-p[2]));else if(id==='bridge')buf.uv.push(((p[0]-a[0])*e1[0]+(p[1]-a[1])*e1[1]+(p[2]-a[2])*e1[2])/l1/2.8,((p[0]-a[0])*e2[0]+(p[1]-a[1])*e2[1]+(p[2]-a[2])*e2[2])/l2/2.8);
  }
 }
 const inst=new Map();const dummy=new T.Object3D(),cube=new T.BoxGeometry(1,1,1),farForest=[];
 function item(type,geo,color,point,scale,yaw=0,zrot=0,xrot=0){
   // Tree cards are a handful of triangles each, so a coarse grid costs almost
   // nothing in vertices and saves well over a thousand draw calls.
   const cell=type.startsWith('forest')?600:type.startsWith('fan')?162:/^venue(Gear|Service|Tyre|Hub)$/.test(type)?170:420;const bucket=type+'|'+Math.floor(point[0]/cell)+','+Math.floor(point[2]/cell);let o=inst.get(bucket);if(!o){o={geo,items:[]};inst.set(bucket,o);}
   dummy.position.set(...point);dummy.rotation.set(xrot,-yaw,zrot,'YXZ');dummy.scale.set(...scale);dummy.updateMatrix();o.items.push([dummy.matrix.clone(),color]);
 }
 function roadTexture(){
  const tx=new T.TextureLoader().load(ROAD_ALBEDO);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;return tx;
 }
 const b64int16=s=>{const bin=atob(s),out=new Int16Array(bin.length>>1);for(let i=0;i<out.length;i++)out[i]=bin.charCodeAt(i*2)|(bin.charCodeAt(i*2+1)<<8);return out;};
 // Where the roadside spectators stand thickly enough that the barrier has to
 // carry a proper debris fence. Filled in from the generated crowd positions.
 const crowdZone=new Uint8Array(road.N*2);
 {
  const data=b64int16(TRACK_CROWD),counts=new Uint16Array(road.N*2);
  for(let i=0;i<data.length;i+=4){
   const x=data[i]*.25,z=data[i+1]*.25,[dist,pt]=nearest(x,z,2,true);
   if(!pt||dist>45)continue;
   const idx=Math.round(pt.s/road.step)%road.N,d=(x-pt.x)*Math.cos(pt.yaw)-(z-pt.z)*Math.sin(pt.yaw);
   counts[idx*2+(d>0?1:0)]++;
  }
  for(let i=0;i<road.N;i++)for(let side=0;side<2;side++){
   let sum=0;for(let k=-9;k<=9;k++)sum+=counts[((i+k+road.N)%road.N)*2+side];
   if(sum>=9)crowdZone[i*2+side]=1;
  }
 }
 const standZone=new Uint8Array(road.N*2);
 {
  const pts=[];for(const [,bays] of STAND_BAYS)for(const bay of bays)pts.push([bay[0],bay[1]],[bay[2],bay[3]]);
  for(const [x,z] of pts){
   const [dist,pt]=nearest(x,z,3,true);if(!pt||dist>70)continue;
   const idx=Math.round(pt.s/road.step)%road.N,d=(x-pt.x)*Math.cos(pt.yaw)-(z-pt.z)*Math.sin(pt.yaw),side=d>0?1:0;
   for(let k=-9;k<=9;k++)standZone[((idx+k+road.N)%road.N)*2+side]=1;
  }
 }
 // The pole and the first column of cloth are generated from the same point.
 function supporterFlag(p,dx,dz,w,h,hem){
  const len=Math.hypot(dx,dz)||1,tx=dx/len,tz=dz/len;
  const [u0,v0,u1,v1]=CrowdAtlas.flagUV(Math.floor(rnd()*CrowdAtlas.FLAG_COUNT));
  const pole=[p[0],p[1],p[2]],tilt=(rnd()-.5)*.21;
  item('flagPole',cube,0x9e9c93,[pole[0],pole[1]+(hem+h+.055)*.5,pole[2]],[.031,hem+h+.055,.031]);
  function corner(u,y){
   const bend=u*(.082*Math.sin(u*9.7+tilt)+.035*Math.sin(u*20.7));
   return [pole[0]+tx*u*w+tz*bend,pole[1]+hem+y-u*u*.095+u*tilt,-tx*bend+pole[2]+tz*u*w];
  }
  for(let k=0;k<5;k++){
   const a=k/5,b=(k+1)/5,ua=mix(u0,u1,a),ub=mix(u0,u1,b);
   quad('flags',corner(a,0),corner(b,0),corner(b,h),corner(a,h),0xffffff,[[ua,v0],[ub,v0],[ub,v1],[ua,v1]],[a,b]);
  }
 }
 const railAlong=[0,0];
 const railSection=[[.23,.013],[.275,-.042],[.34,.032],[.403,-.046],[.471,.034],[.54,-.041],[.575,.012]];
 s.userData.lights66={stands:[],tents:[],reflectors:[]};
 const railProfiles=new Map([road,pit].map(path=>[path,[-1,1].map(side=>{
  const d=i=>{
   const p=path.pts[i];
   if(path===road)return side*Course.limits(p,p.s,false,side);
   const rails=Course.pitRails(i===path.N-1?i-1:i),face=rails.find(r=>r.side===side);
   return (i===path.N-1?face?.b:face?.a)??side*(p.w+.27);
  };
  return Ground.railProfile(path,path.pts.map((_,i)=>d(i)));
 })]));
 function railFrame(p,q,a,b,height){
  const [px,pz,qx,qz]=[Math.cos(p.yaw),Math.sin(p.yaw),Math.cos(q.yaw),Math.sin(q.yaw)];
  return (f,d,y)=>[mix(p.x+px*(a+d),q.x+qx*(b+d),f),height(f)+y,mix(-p.z+pz*(a+d),-q.z+qz*(b+d),f)];
 }
 function steelRail(frame,side,beams,curved,colour=0xc4c9cd){
  const basePoint=frame(0,0,0);NaturalLight.stamp(basePoint[0],basePoint[2],3.7,85);
  const id=colour===0xc4c9cd?'rail':'railPaint',steps=curved?3:1;
  for(let k=0;k<steps;k++){
   const f=k/steps,g=(k+1)/steps;
   for(let i=0;i<beams;i++)for(let j=1;j<railSection.length;j++){
    const [lo,x0]=railSection[j-1],[hi,x1]=railSection[j],base=i*.335;
    quad(id,frame(f,side*x0,lo+base),frame(f,side*x1,hi+base),
     frame(g,side*x1,hi+base),frame(g,side*x0,lo+base),colour,
     id==='rail'?[[f,lo-.23],[f,hi-.23],[g,hi-.23],[g,lo-.23]]:null);
   }
  }
 }
 function blockFace(frame,side,height,id,colour){
  const back=side*.42;
  for(let k=0;k<2;k++){
   const f=k*.5,g=(k+1)*.5;
   quad(id,frame(f,0,-.09),frame(g,0,-.09),frame(g,0,height),frame(f,0,height),colour);
   quad(id,frame(f,0,height),frame(g,0,height),frame(g,back,height),frame(f,back,height),colour);
   quad(id,frame(g,back,-.09),frame(f,back,-.09),frame(f,back,height),frame(g,back,height),colour);
  }
 }
 function railPost(frame,d,h,yaw,colour,width,depth){
  const top=frame(0,d,h),floor=Ground.heightAt(top[0],-top[2]);
  const base=Math.min(top[1]-h-.09,Number.isFinite(floor)?floor-.18:top[1]-h-.09);
  item('posts',cube,colour,[top[0],(top[1]+base)*.5,top[2]],[width,top[1]-base,depth],yaw);
 }
 for(const [j,[a,b]] of Course.pitLinks.entries()){
  const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),node=([x,z])=>({x,z,yaw});
  const s=j===0?Course.pitMouth[0]:Course.exit;
  const mainY=railProfiles.get(road)[1].levels[Math.ceil(s/road.step)];
  const pitY=railProfiles.get(pit)[1].levels[j===0?0:pit.N-1];
  const anchor=j===0?f=>mix(mainY,pitY,f):f=>mix(pitY,mainY,f);
  const link=railFrame(node(a),node(b),0,0,anchor);
  steelRail(link,1,3,false);
  railPost(link,.10,1.19,yaw,0x697478,.13,.13);
 }
 await progress(1);
 for(const path of [road,pit]){
  const isPit=path===pit;
  for(let i=0;i<(path.loop?path.N:path.N-1);i++){
   const j=(i+1)%path.N,p=path.pts[i],q=path.pts[j],dale=p.s;
   const make=(id,l,r,L,R,h,h2,color,uv=null)=>quad(id,locate(p,l,h),locate(p,r,h),locate(q,R,h2),locate(q,L,h2),color,uv);
   if(isPit){
    for(const rail of Course.pitRails(i)){
     const {a,b,side,wall}=rail;
     const profile=railProfiles.get(path)[side<0?0:1],vertical=f=>profile.height(i,f);
     const frame=railFrame(p,q,a,b,vertical);
     // The collision line behind the pit boxes is a low service
     // plinth. A full-height Armco here used to run through every trolley.
     if(side>0&&p.s>=447&&p.s<=754){
      blockFace(frame,side,.21,'pitWall',0x777d7b);
      make('paint',a-.18,a-.06,b-.18,b-.06,.027,.027,0xdbd9cf);
     }else if(wall){
      blockFace(frame,side,1.06,'pitWall',0xb8b9b3);
      if(i===Course.pitWallStart)quad('pitWall',frame(0,0,-.09),frame(0,0,1.06),frame(0,-.42,1.06),frame(0,-.42,-.09),0xb8b9b3);
     }else{
      steelRail(frame,side,3,profile.curved(i));
      railPost(frame,side*.10,1.19,p.yaw,0x697478,.13,.13);
      if(i===Course.pitSplit&&side<0){
       blockFace(railFrame(p,q,a-.05,b-.05,vertical),side,.80,'wallPaint',0xb24436);
       item('bollard',cube,0xe9e6db,locate(p,a-.18,.39),[.29,.78,.43],p.yaw);
      }
     }
    }
   }
   for(const side of [-1,1]){
    if(isPit){
     const main=Course.pitRoad[i],next=Course.pitRoad[j];
     const drawInner=side<0&&i>=Course.pitSplit&&i<Course.pitWallStart;
     const drawOuter=side>0&&i>=3&&i<Course.pitWallStart;
     if(drawInner||drawOuter)make('paint',side*(p.w-.21),side*(p.w-.08),
       side*(q.w-.21),side*(q.w-.08),.019,.019,0xe4e0d4);
     // One outboard line follows the pit lane, then joins the racing edge.
     if(side>0&&i>=Course.pitWallEnd){
      const edge=(node,ref,inset)=>{
       const a=locate(node,node.w-inset,.021),m=road.at(ref.s),b=locate(m,m.w-inset,.021);
       const t=smooth(clamp((ref.s-247)/(Course.exit-247),0,1));
       return a.map((v,i)=>mix(v,b[i],t));
      };
      quad('paint',edge(p,main,.19),edge(p,main,.055),edge(q,next,.055),edge(q,next,.19),0xdcdad3);
     }
    }else if(side!==1||dale<Course.exitStripeStart||dale>=Course.exit||q.s>Course.exit){
     const mouth=side===1&&dale>=Course.pitMouth[0]&&dale<Course.pitMouth[1];
     if(mouth){
      const half=road.at(dale+path.step*.48);
      quad('paint',locate(p,p.w-.19,.019),locate(p,p.w-.055,.019),
       locate(half,half.w-.055,.019),locate(half,half.w-.19,.019),0xe0ddd3);
     }else if(side>0&&dale< Course.exit&&q.s>Course.exit&&dale>Course.exitStripeStart){
      const start=road.at(Course.exit);
      quad('paint',locate(start,start.w-.19,.021),locate(start,start.w-.055,.021),
       locate(q,q.w-.055,.021),locate(q,q.w-.19,.021),0xdcdad3);
     }else{
       // Follow tight arcs along the same path as the raised strip.
       const n=Math.abs(p.k)>.011?6:Math.abs(p.k)>.005?3:1;
       let last=p;
       for(let j=1;j<=n;j++){
         const next=j===n?q:road.at(dale+path.step*j/n);
         quad('paint',locate(last,(last.w-.19)*side,.019),locate(last,(last.w-.055)*side,.019),
           locate(next,(next.w-.055)*side,.019),locate(next,(next.w-.19)*side,.019),
           DriveWear.paint(dale+path.step*(j-.5)/n,side));
         last=next;
       }
     }
    }
    if(!isPit){
     const max=Course.limits(p,p.s,false,side)*side,MAX=Course.railEnd(q,side)*side;
     const stations=[dale,dale+path.step*.5,dale+path.step];
     if(stations.some(dist=>Course.edgeLayers(road.at(dist),dist,side).bands.length)){
       const cap=Course.caps.find(c=>c.side===side&&dale<=c.b&&dale+path.step>=c.a);
       const count=Math.ceil(path.step/(cap ? .045 : .32));
       const materials={green:'apronGreen',grid:'apronGrid',innerGrid:'apronGrid',concrete:'apronConcrete'};
       let prev=null;
       for(let k=0;k<=count;k++){
         const dist=dale+k/count*path.step,pt=road.at(dist);
         const layers=Course.edgeLayers(pt,dist,side),{bands}=layers;
         const row=bands.map(band=>{
           const {kind,start,end}=band;
           const raised=kind==='kerb'||kind==='sausage';
           const steps=kind==='sausage'?16:raised?8:1;
           const at=(f)=>{
             const offset=mix(start,end,f);
             const h=kind==='kerb'?Course.curbRise(pt,dist,side,f):
               kind==='sausage'?Course.shoulderHeight(pt,dist,side,layers,offset)+Course.sausageRise(end-start,f,dist):
               Course.shoulderHeight(pt,dist,side,layers,offset);
             return locate(pt,side*(pt.w+offset),h+.006);
           };
           return {kind,raised,start,end,dist,points:Array.from({length:steps+1},(_,i)=>at(i/steps))};
         });
         // Collapse the two ends of the yellow panel to the shared edge and
         // close the green slivers where the panel is wider than the apron.
         if(cap){
           const shoulder=bands.find(b=>b.kind==='kerb').end;
           for(const kind of ['sausage','green']){
             if(row.some(r=>r.kind===kind))continue;
             const x=kind==='sausage'?shoulder:layers.outer;
             const pt3=locate(pt,side*(pt.w+x),Course.shoulderHeight(pt,dist,side,layers,x)+.006);
             row.push({kind,raised:kind==='sausage',start:x,end:x,dist,points:Array(kind==='sausage'?17:2).fill(pt3)});
           }
         }
         // Continue the same cross-section over the grass or gravel. Blend
         // down into the terrain rather than leaving a floating apron lip.
         if(bands.some(b=>b.kind==='kerb')){
           const start=layers.outer,end=start+2,points=[0,.25,.78,1.4,2].map(dx=>{
             const off=start+dx,h=Course.shoulderHeight(pt,dist,side,layers,off);
             return locate(pt,side*(pt.w+off),h+.006-.012*Math.max(0,(dx-1.4)/.6));
           });
           row.push({kind:'verge',raised:false,start,end,dist,points});
         }
         if(prev)for(const current of row){
           const before=prev.find(r=>r.kind===current.kind);
           if(!before)continue;
           const {kind,raised,points}=current,old=before.points;
           const colour=kind==='kerb'?Course.curbColour((dist+before.dist)*.5,side):kind==='sausage'?0xd7a62a:0xffffff;
           for(let j=0;j<points.length-1;j++){
             const uv=raised?[[before.dist,mix(before.start,before.end,j/(points.length-1))],[before.dist,mix(before.start,before.end,(j+1)/(points.length-1))],
               [dist,mix(current.start,current.end,(j+1)/(points.length-1))],[dist,mix(current.start,current.end,j/(points.length-1))]]:[[before.dist,side*before.start],[before.dist,side*before.end],
               [dist,side*current.end],[dist,side*current.start]];
             // Cast and painted widths come from the same bands used by the tyre.
             if(kind==='verge')quad('verge',old[j],old[j+1],points[j+1],points[j],0xffffff);
             else {
                const k=side===-1?0:2;
                const passes=raised?[DriveWear.at(before.dist,k),DriveWear.at(dist,k)]:null;
                quad(materials[kind]||'kerb',old[j],old[j+1],points[j+1],points[j],colour,uv,passes);
              }
           }
         }
         prev=row;
       }
     }
     if(Math.max(Course.deckAt(dale),Course.deckAt(q.s))>.01){
      const a=side*(p.w-.035),b=side*(q.w-.035);
      const u=side*(Math.abs(max)+.08),v=side*(Math.abs(MAX)+.08);
      const inner=locate(p,a,.006),outer=locate(p,u,.009),next=locate(q,v,.009),exit=locate(q,b,.006);
      const uv=point=>[point[0]*.65,point[2]*.65];
      quad('apronConcrete',inner,outer,next,exit,0xffffff,[uv(inner),uv(outer),uv(next),uv(exit)]);
      const I=Course.deckAt(dale),J=Course.deckAt(q.s);
      const down=(point,amount)=>[point[0],point[1]-.82*amount,point[2]];
      quad('bridge',outer,down(outer,I),down(next,J),next,0xffffff);
     }
     if(Course.hasRail(dale,side)){
      const {face,fence,beams,cover}=Course.barrierStyle(dale,side);
      const apexWall=face==='apexWall',bmw=face==='bmw',closure=face==='closure';
      const concrete=face==='wall'||face==='parapet'||apexWall||bmw||closure,tyres=face==='tyres',painted=face==='paint';
      const back=tyres?.58:0,top=bmw?2.04:concrete?1.03:beams===3?1.24:.91;
      const h=fence?top+1.92:top,along=railAlong[side<0?0:1];
      const profile=railProfiles.get(path)[side<0?0:1],vertical=f=>profile.height(i,f);
      const frame=railFrame(p,q,max,MAX,vertical);
       if(!concrete&&!cover&&!tyres&&dale>4100&&dale<24840&&Math.floor(dale/42)!==Math.floor((dale+road.step)/42))
         s.userData.lights66.reflectors.push(frame(.46,-side*.115,top-.11));
      const a=-side*.045;
      const colour=(Math.floor(dale/4.99)%2)?0xad4236:0xdcd8cd;
      if(cover){
       // The visible cover's leading surface matches the collision plane.
       const pad=railFrame(p,q,max+a,MAX+a,vertical);
       blockFace(pad,side,.99,'wallPaint',colour);
       for(const end of [0,1]){
        quad('wallPaint',pad(end,0,-.06),pad(end,0,.99),pad(end,side*.42,.99),pad(end,side*.42,-.06),colour);
       }
       quad('wallPaint',pad(0,-side*.004,.03),pad(1,-side*.004,.03),pad(1,-side*.004,.115),pad(0,-side*.004,.115),0x373a37);
       const start=pad(0,0,0);NaturalLight.stamp(start[0],start[2],3.7,85);
      }else if(concrete){
       const wall=railFrame(p,q,max+a,MAX+a,vertical);
       blockFace(wall,side,top,closure?'wallPaint':'bridge',closure?colour:0xffffff);
       if(bmw){
         const banner=(t,y)=>wall(t,-.012,y);
         quad('mLink',banner(0,-.04),banner(1,-.04),banner(1,top),banner(0,top),
           0xffffff,[[1,0],[0,0],[0,1],[1,1]]);
         quad('wallPaint',wall(0,0,top+.004),wall(1,0,top+.004),wall(1,.45,top+.004),wall(0,.45,top+.004),0x191a20);
         // Seal the face at both ends of each short module.
         quad('wallPaint',wall(0,0,-.06),wall(0,.42,-.06),wall(0,.42,top),wall(0,0,top),0x252a30);
       }
       if(apexWall){
        const inner=-side*.012;
        for(let k=0;k<2;k++){
         const f=k*.5,g=(k+1)*.5,u=(dale+f*path.step)/2.45,v=(dale+g*path.step)/2.45;
         quad('apexWall',wall(f,inner,.026),wall(g,inner,.026),wall(g,inner,top-.023),wall(f,inner,top-.023),0xffffff,
           [[u,0],[v,0],[v,1],[u,1]]);
        }
       }
      }
      else{
       const end=Course.endOfArmco(q,side);
       const orange=end||side<0&&dale>=Course.serviceEnd-9&&dale<Course.serviceEnd;
       steelRail(railFrame(p,q,max+side*back,MAX+side*back,vertical),side,beams,profile.curved(i),orange?0xe95c1f:painted?colour:undefined);
       if(end){
        const top=frame(1,-.13,.65);
        item('endPlate',cube,0xe4571d,top,[.33,1.04,.1],q.yaw);
        railPost((f,d,h)=>frame(1,d,h),-.17,1.23,q.yaw,0x747578,.13,.14);
       }
       if(tyres){
        const u=along/1.2,v=u+path.step/1.2;
        quad('tyres',frame(0,a,-.03),frame(1,a,-.03),frame(1,a,.83),frame(0,a,.83),
         0xffffff,[[u,0],[v,0],[v,1],[u,1]]);
        quad('tyres',frame(0,a,.83),frame(1,a,.83),frame(1,a+side*.58,.83),frame(0,a+side*.58,.83),
         0xffffff,[[u,1],[v,1],[v,.55],[u,.55]]);
       }
      }
      // Orange impact cover at the marshal access beside the right-hand bend.
      if(side===1&&dale>11827&&dale<11832){
       const pad=(t,d,y)=>frame(t,d*side,y);
       for(let j=0;j<3;j++){
        const h=j*.305;
        quad('wallPaint',pad(.25,-.055,h),pad(.68,-.055,h),pad(.68,-.055,h+.29),pad(.25,-.055,h+.29),0xd34b21);
       }
       quad('wallPaint',pad(.25,-.055,0),pad(.25,-.055,.91),pad(.25,.2,.91),pad(.25,.2,0),0xb53913);
       quad('wallPaint',pad(.25,-.055,.91),pad(.68,-.055,.91),pad(.68,.2,.91),pad(.25,.2,.91),0xe7652c);
      }
      const lat=side*(.18+back);
      if(!concrete||fence)railPost(frame,cover?side*.33:lat,h-.03,p.yaw,0x626d70,.095,.12);
      if(fence){
       const mid=top+1.52;
       const above=(f,offset,up)=>frame(f,offset+lat,up);
       quad('wireFence',above(0,0,top),above(0,0,mid),above(1,0,mid),above(1,0,top),
        0xaab3b6,[[along,0],[along,1.52],[along+path.step,1.52],[along+path.step,0]]);
       quad('wireFence',above(0,0,mid),above(0,-side*.26,h),above(1,-side*.26,h),above(1,0,mid),
        0xaab3b6,[[along,1.52],[along,1.95],[along+path.step,1.95],[along+path.step,1.52]]);
      }
      railAlong[side<0?0:1]=along+path.step;
     }
    }
   }

  }
 }
 await progress(2);
 const stadium=grandstandDetail(s,quad,item,cube);
 for(const [standId,[covered,raw]] of STAND_BAYS.entries()){
  if(standId===2)continue; // replaced by the radial Mercedes grandstand
  const main=standId===0;
  const bays=raw.map(([fx,fz,bx,bz])=>({fx,fz,bx,bz,base:0}));
  const mids=raw.map(([fx,fz,bx,bz])=>Math.hypot(bx-fx,bz-fz)).sort((x,y)=>x-y);
  const rows=clamp(Math.round(mids[Math.floor(mids.length/2)]/.85),4,38),rise=rows*.41;
  // The tiers are one rigid plane. The front line follows the ground, smoothed
  // along the stand, so the rows never step and never twist.
  const fronts=bays.map(b=>Ground.heightAt(b.fx,b.fz));
  bays.forEach((b,i)=>{let s=0,n=0;for(let k=-3;k<=3;k++){const v=fronts[i+k];if(v!==undefined&&Number.isFinite(v)){s+=v;n++}}b.base=n?s/n:(Number.isFinite(fronts[i])?fronts[i]:0);});
  const section=(bay,t,up)=>[mix(bay.fx,bay.bx,t),bay.base+.60+t*rise+up,-mix(bay.fz,bay.bz,t)];
  const mixBay=(x,y,f)=>({fx:mix(x.fx,y.fx,f),fz:mix(x.fz,y.fz,f),bx:mix(x.bx,y.bx,f),bz:mix(x.bz,y.bz,f),base:mix(x.base,y.base,f)});
  const foot=(bay,t)=>{const p=section(bay,t,0),h=Ground.heightAt(mix(bay.fx,bay.bx,t),mix(bay.fz,bay.bz,t));return [p[0],Number.isFinite(h)?Math.min(h,p[1]):p[1]-.6,p[2]];};
  for(let j=1;j<bays.length;j++){
   const a=bays[j-1],b=bays[j],steps=j%9===0;
   for(let r=0;r<rows;r++){
    const t=r/rows,end=(r+1)/rows;
    const p=section(a,t,0),q=section(b,t,0),u=section(b,end,0),v=section(a,end,0);
    const lowU=[u[0],q[1],u[2]],lowV=[v[0],p[1],v[2]];
    quad('bleachers',p,q,lowU,lowV,0x9e9d96);quad('bleachers',lowV,lowU,u,v,0x747874);
    if(steps)continue;
    const left=section(a,t+.63/rows,.11),right=section(b,t+.63/rows,.11);
    const top=v=>[v[0],v[1]+.20,v[2]];
    // One strip of seat backs and one strip of people per row: the old quad per
    // chair cost a quarter of a million triangles on its own.
    quad('seats',left,right,top(right),top(left),r%9<3?0x385e83:0x537898);
    // The people stand a little in front of the seat backs, and the sheet is cut
    // off where the row in front hides their legs.
    const cl=section(a,t+.47/rows,.11),cr=section(b,t+.47/rows,.11);
    const strip=Math.floor(rnd()*CrowdAtlas.STRIPS),u0=rnd(),rep=Math.hypot(cr[0]-cl[0],cr[2]-cl[2])/(.57*CrowdAtlas.CELLS); // UV spans a 32-person strip
    const v0=1-(strip+1)/CrowdAtlas.STRIPS,v1=1-strip/CrowdAtlas.STRIPS;
    const low=v=>[v[0],v[1]-.30,v[2]],crown=v=>[v[0],v[1]+.86,v[2]];
    quad('crowd',low(cl),low(cr),crown(cr),crown(cl),0xffffff,[[u0,v0],[u0+rep,v0],[u0+rep,v1],[u0,v1]]);
   }
   // Flags are planted along the rows, facing the track.
   for(let k=0,n=Math.floor(rnd()*3.4);k<n;k++){
    const f=rnd(),r=Math.floor(rnd()*rows),bay=mixBay(a,b,f);
      const p=section(bay,r/rows+.63/rows,.11);
      supporterFlag(p,b.fx-a.fx,-(b.fz-a.fz),1.26,.72,1.76);
   }
   // The back of the stand is a wall down to the ground, and the front carries a
   // parapet, so the block never reads as a sheet of paper from the side.
   quad('bleachers',foot(a,1),foot(b,1),section(b,1,0),section(a,1,0),0x838885);
   quad('fascia',foot(a,0),foot(b,0),section(b,0,.78),section(a,0,.78),0x5d686d);
   if(covered){
    const roof=(bay,t,drop=0)=>{const point=section(bay,t,0);point[1]=section(bay,1,main?5.7:3.2)[1]-(main?1.9:.75)*t-drop;return point;};
    if(main)stadium.mainBay(j,a,b,roof,section);
     if(j%(main?2:4)===1)s.userData.lights66.stands.push([roof(a,main?-.225:.045,.71),section(a,.45,0),main]);
    quad('standRoof',roof(a,-.08),roof(b,-.08),roof(b,1.04),roof(a,1.04),0xa6b0b1);
    quad('standRoof',roof(a,-.08,.34),roof(b,-.08,.34),roof(b,1.04,.34),roof(a,1.04,.34),0x596267);
    const lip=roof(a,-.08),end=roof(b,-.08);
    quad('standRoof',roof(a,1.04),roof(b,1.04),roof(b,1.04,.34),roof(a,1.04,.34),0x67747a);
    if(j===1||j===bays.length-1){
     const e=j===1?a:b;
     quad('standRoof',roof(e,-.08),roof(e,1.04),roof(e,1.04,.34),roof(e,-.08,.34),0x6e7a81);
    }
    quad('fascia',lip,end,[end[0],end[1]-.42,end[2]],[lip[0],lip[1]-.42,lip[2]],0x66757b);
    if(j%6===0||j===bays.length-1){
     for(const bay of [a,b]){
      const top=roof(bay,.94),base=foot(bay,.94),height=Math.max(.8,top[1]-base[1]);
      item('standRoofPosts',cube,0x4c575b,[(top[0]+base[0])*.5,(top[1]+base[1])*.5,(top[2]+base[2])*.5],[.24,height,.28]);
     }
    }
    const centre=[(lip[0]+end[0])*.5,(lip[1]+end[1])*.5,(lip[2]+end[2])*.5];
    const [gap,station]=nearest(centre[0],-centre[2],2,true);
    if(j%5===1&&station&&gap<64&&(station.s>24910||station.s<265)){
     const dx=end[0]-lip[0],dz=end[2]-lip[2],bannerLength=Math.min(6.2,Math.hypot(dx,dz)*.88);
     const names=['ADAC RAVENOL 24h','BMW M POWER','NÜRBURGRING'];
     const text=names[Math.floor(j/5)%names.length];
     const board=new T.Mesh(new T.PlaneGeometry(bannerLength,.52),Gfx.textMat(text,'#172838','#e9e9dc','bold 64px Arial',768,92));
     const flip=-dz*(station.x-centre[0])+dx*(-station.z-centre[2])<0?-1:1,span=Math.hypot(dx,dz)||1;
     board.position.set(centre[0]-flip*dz/span*.08,centre[1]-.56,centre[2]+flip*dx/span*.08);
     board.rotation.y=Math.atan2(-flip*dz,flip*dx);board.receiveShadow=true;s.add(board);
    }

    if(j%3===1){
     const front=section(a,.77,0),end=section(b,.77,0);
     const z=end[2]-front[2],x=end[0]-front[0],span=Math.hypot(x,z);
     item('standAccess',cube,0x839197,[(front[0]+end[0])/2,(front[1]+end[1])/2+.94,(front[2]+end[2])/2],[.052,.054,span],Math.atan2(-x,z));
    }
    if(!main&&j%4===1){for(const t of [.14,.95]){
     const base=section(a,t,0),cap=roof(a,t),h=Math.max(.1,cap[1]-base[1]);
     item('standColumns',cube,0x7e8789,[base[0],base[1]+h*.5,base[2]],[.20,h,.20]);
    }
     // A truss under the roof and a light bar along the front edge.
     const r0=roof(a,.04,.38),r1=roof(a,.99,.38),dx=r1[0]-r0[0],dz=r1[2]-r0[2];
     item('standBeams',cube,0x8b9498,[(r0[0]+r1[0])/2,(r0[1]+r1[1])/2,(r0[2]+r1[2])/2],[.16,.30,Math.hypot(dx,dz)],Math.atan2(-dx,dz));
     item('standBeams',cube,0x8b9498,[(r0[0]+r1[0])/2,(r0[1]+r1[1])/2-.5,(r0[2]+r1[2])/2],[.10,.10,Math.hypot(dx,dz)],Math.atan2(-dx,dz));
    }
   }
  }
  for(const j of [0,bays.length-1]){
   const bay=bays[j];
   quad('bleachers',foot(bay,0),foot(bay,1),section(bay,1,0),section(bay,0,.78),0x7f8482);
  }
 }
 // Paint follows the same contact mesh over the crown of the grid straight.
 function gridStripe(s0,s1,d0,d1){
  const p=road.at(s0),q=road.at(s1);
  quad('paint',locate(p,d0,.028),locate(p,d1,.028),locate(q,d1,.028),locate(q,d0,.028),0xcecfc9);
 }
 for(let place=0;place<36;place++){
  const station=-9-place*7.6,center=place%2?3.05:-3.05;
  gridStripe(station-.13,station,center-1.37,center+1.37);
  for(const side of [-1,1])gridStripe(station-1.35,station,center+side*1.30-.065,center+side*1.30+.065);
 }
 const plates=document.createElement('canvas');plates.width=2048;plates.height=1024;
 const ink=plates.getContext('2d');ink.textAlign='center';ink.textBaseline='middle';
 for(const [i,[x,z,h,yaw,width]] of GARAGE_BAYS.entries()){
  if(i<4||i>42)continue;
  const sn=Math.sin(yaw),cs=Math.cos(yaw),pos=(along,up,out)=>[x+sn*along-cs*out,h+up,-z-cs*along-sn*out];
  const frame=(t,y,out,w,h,d,col)=>item('pitFrame',cube,col,pos(t,y,out),[d,h,w],yaw);
  const half=width*.5;
  quad('bayGlass',pos(-half,4.57,.075),pos(-half,6.87,.075),pos(half,6.87,.075),pos(half,4.57,.075),0xffffff);
  for(let j=0;j<=5;j++)frame(-half+width*j/5,5.72,.12,.050,2.36,.075,0x404749);
  frame(0,5.16,.115,width,.046,.065,0x444c50);
  const cc=i%8,rr=Math.floor(i/8),u=cc/8,v=1-(rr+1)/8;
  const bay=pitBoxNumber(i);if(!bay)continue;
  ink.fillStyle='#263139';ink.fillRect(cc*256,rr*128,256,128);ink.fillStyle='#efb64f';ink.fillRect(cc*256,rr*128,13,128);
  ink.fillStyle='#f0f1ea';ink.font='bold 94px Arial';ink.fillText(String(bay).padStart(2,'0'),cc*256+135,rr*128+66);
  quad('bayPlate',pos(-half+.14,4.11,1.52),pos(-half+.14,4.51,1.52),pos(-half+.94,4.51,1.52),pos(-half+.94,4.11,1.52),0xffffff,[[u+.125,v],[u+.125,v+.125],[u,v+.125],[u,v]]);
 }
 const atlas=new T.CanvasTexture(plates);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const bayPlate=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide});
 const bayGlass=new T.MeshStandardMaterial({color:0x82929c,metalness:.77,roughness:.19,envMapIntensity:.80,side:T.DoubleSide});
 const maps=PIT_SHUTTER.map((uri,i)=>{const map=new T.TextureLoader().load(uri);map.colorSpace=i?T.NoColorSpace:T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map;});
 const bayDoor=new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],normalScale:new T.Vector2(.65,.65),roughness:.80,metalness:.28,side:T.DoubleSide});
 const services=dressPit(s,quad,item,cube);
 // The exit line and tyre warning use one polyline in main-road coordinates.
 for(let t=Course.exitStripeStart;t<Course.exitStripeEnd;t+=1){
  const next=Math.min(t+1,Course.exitStripeEnd);
  const point=(st,offset)=>locate(road.at(st),Course.exitStripe(st)+offset,.032);
  quad('paint',point(t,-.07),point(t,.07),point(next,.07),point(next,-.07),0xf2f1e8);
 }
 gridStripe(Course.exitStripeEnd,Course.exitStripeEnd+.15,.83,road.at(Course.exitStripeEnd).w-.1);
 // The existing starting boxes stay at their surveyed stations.
 const lineWidth=road.at(Course.finish).w-.12,checks=Math.round(2*lineWidth/.48);
 for(let row=0;row<2;row++)for(let c=0;c<checks;c++){
  const p=road.at(Course.finish+row*.46),q=road.at(Course.finish+(row+1)*.46),l=-lineWidth+2*lineWidth*c/checks,r=-lineWidth+2*lineWidth*(c+1)/checks;
  quad('paint',locate(p,l,.013),locate(p,r,.013),locate(q,r,.013),locate(q,l,.013),(c+row)%2?0x303033:0xdaddd6);
 }
 // Back leg of the reverse access, behind the orange end plate.
 for(let i=1;i<Course.accessRail.length;i++){
  const a=Course.accessRail[i-1],b=Course.accessRail[i];
  const y=locate(a.p,a.d)[1],z=i===Course.accessRail.length-1
    ?railProfiles.get(road)[0].levels[Math.round(Course.serviceEnd/road.step)]:locate(b.p,b.d)[1];
  const frame=railFrame(a.p,b.p,a.d,b.d,f=>mix(y,z,f));
  steelRail(frame,-1,3,true);
  for(let j=0;j<3;j++)railPost((f,d,h)=>frame(j/3,d,h),-.15,1.18,a.p.yaw,0x656b70,.11,.12);
 }
 for(const c of Course.chords){
  // Straight barrier across a corner whose surveyed offset folded back on itself.
  const dx=c.b[0]-c.a[0],dz=c.b[1]-c.a[1],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len,steps=Math.ceil(len/4);
  const profile=[[.28,.015],[.32,-.044],[.395,.035],[.453,-.046],[.53,.035],[.60,-.044],[.63,.015]];
  const profileLevels=railProfiles.get(road)[c.side<0?0:1].levels;
  const h0=profileLevels[c.i0],h1=profileLevels[c.i1];
  const at=(f,off,h)=>{const x=c.a[0]+dx*f,z=c.a[1]+dz*f;return [x+nx*off*c.side,mix(h0,h1,f)+h,-z+nz*off*c.side];};
  for(let k=0;k<steps;k++){
   const f=k/steps,f2=(k+1)/steps;
   item('posts',cube,0x60696c,at(f,.09,.47),[.095,.94,.12],Math.atan2(dx,dz));
   for(const base of [0,.325])for(let h=1;h<profile.length;h++){
    const [lo,x0]=profile[h-1],[hi,x1]=profile[h];
    quad('rail',at(f,x0,lo+base),at(f,x1,hi+base),at(f2,x1,hi+base),at(f2,x0,lo+base),0xc4c9cd);
   }
  }
 }
 for(const [id,[dm,source]] of CIRCUIT_FENCES.entries()){
  const posts=Course.correctedFence(id,source),h=dm/10;let last=null,along=0;
  for(const [xx,yy,zz] of posts){
   const pt=[xx/10,yy/10,-zz/10],cap=[pt[0],pt[1]+h,pt[2]];
   item('meshPosts',cube,0x737d80,[pt[0],pt[1]+h*.5,pt[2]],[.048,h+.035,.048]);
   if(last){
    const gap=Math.hypot(pt[0]-last[0],pt[2]-last[2]);
    quad('wireFence',last,[last[0],last[1]+h,last[2]],cap,pt,0xaab3b6,[[along,0],[along,h],[along+gap,h],[along+gap,0]]);
    along+=gap;
   }last=pt;
  }
 }
 await progress(3);
 buildCrossings(s);
 const vegetation=roadsidePlants(s);
 SurfaceFilms.correctVerges(Course);
 const pavementTexture=roadTexture();
 const vergeMat=Ground.draw(s,terrainMap,pavementTexture,nearest);
 const markings=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.39,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 // Weather the painted edge and grid boxes in world space. Reuse the
 // existing aggregate map, so a vehicle crossing a line sees no moving grain.
 markings.onBeforeCompile=sh=>{
   sh.uniforms.paintAggregate={value:pavementTexture};
   sh.vertexShader='varying vec2 paintWorld;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaintWorld=position.xz;');
   sh.fragmentShader='uniform sampler2D paintAggregate; varying vec2 paintWorld;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float wear=texture2D(paintAggregate,paintWorld*.54).g;
     float fading=texture2D(paintAggregate,paintWorld*.087).g;
     float age=clamp((wear-.027)*3.2+(fading-.04)*1.4,-.10,.22);
     diffuseColor.rgb*=1.-.33*smoothstep(.062,.16,wear+fading*.39)*(1.-smoothstep(7.,48.,length(vViewPosition)));
     diffuseColor.rgb*=1.-(.11+age)*smoothstep(.29,.66,diffuseColor.g);
   `);
 };
 NaturalLight.contact(markings);
 const apronGreen=SurfaceFilms.runoff(1),apronGrid=SurfaceFilms.runoff(2),apronConcrete=SurfaceFilms.runoff(3);
 const railPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.29,envMapIntensity:.48,side:T.DoubleSide});
 railPaint.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 sheet53;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheet53=position;');
   sh.fragmentShader='varying vec3 sheet53;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float marks53=dot(sheet53.xz,vec2(.823,1.36));
   float dirt53=smoothstep(.05,.94,.47*sin(marks53*.93)+.39*cos(marks53*3.7+sheet53.y*.32)+.27*sin(sheet53.y*19.4));
   float range53=1.-smoothstep(12.,76.,length(vViewPosition));
   float strike=smoothstep(.26,.73,sin(marks53*.33)*.65+.25*cos(marks53*.71));
   float scrape=abs(fract(sheet53.y*2.45-marks53*.053+.025*sin(marks53*1.32))-.48);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.053,.043),dirt53*range53*.63);
   diffuseColor.rgb*=1.-.74*strike*range53*(1.-smoothstep(.019,.105+fwidth(scrape),scrape));
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 skyUp=viewMatrix[1].xyz;
   normal=normalize(normal-skyUp*dot(skyUp,normal)*mix(.39,.91,smoothstep(14.,68.,length(vViewPosition))));`);};
 const railSteel=new T.MeshStandardMaterial({color:0xa2a7a9,roughness:.52,metalness:.56,envMapIntensity:.78,side:T.DoubleSide});
 NaturalLight.rail(railSteel);
 const gantrySteel=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.45,envMapIntensity:.6,side:T.DoubleSide});
 const fenceWire=new T.MeshLambertMaterial({color:0x6b7474,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide});
 fenceWire.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 fenceUV;varying vec2 fenceMeter;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfenceMeter=fenceUV;');
  shader.fragmentShader='varying vec2 fenceMeter;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 strands=vec2(fenceMeter.x+fenceMeter.y,fenceMeter.x-fenceMeter.y)/.095;
   vec2 grad=max(fwidth(strands),vec2(.002)),d=abs(fract(strands+.5)-.5);
   vec2 coverage=mix(vec2(1.)-smoothstep(vec2(.017)-.5*grad,vec2(.023)+.5*grad,d),vec2(.043),smoothstep(vec2(.35),vec2(1.25),grad));
   diffuseColor.a*=coverage.x+coverage.y-coverage.x*coverage.y;if(diffuseColor.a<.014)discard;`);
 };
 const barrierConcrete=SurfaceFilms.concrete();
 // The scanned wall is a dark weathered brown, which suits a stained pit wall but
 // not a bridge: the Postbrücke is pale cast concrete, so it is painted here.
 const castConcrete=(()=>{
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  x.fillStyle='#b6b4ac';x.fillRect(0,0,512,512);
  let s=4421;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
  for(let i=0;i<240;i++){const g=Math.round(150+r()*62);x.fillStyle='rgba('+g+','+(g-2)+','+(g-9)+','+(.05+r()*.09).toFixed(3)+')';const w=18+r()*90,h=18+r()*90;x.fillRect(r()*512-w/2,r()*512-h/2,w,h);}
  for(let i=0;i<80;i++){x.fillStyle='rgba(70,66,60,'+(.03+r()*.06).toFixed(3)+')';x.fillRect(r()*512,0,1+r()*5,512);}
  for(let i=1;i<4;i++){x.fillStyle='rgba(58,54,50,.17)';x.fillRect(0,i*128,512,2);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
 })();
 const bridgeConcrete=new T.MeshStandardMaterial({map:castConcrete,color:0xe3e4e3,roughness:.94,envMapIntensity:.26,side:T.DoubleSide});
 const stripeMap=document.createElement('canvas');stripeMap.width=256;stripeMap.height=128;
 const stripeInk=stripeMap.getContext('2d');stripeInk.fillStyle='#d7d3c9';stripeInk.fillRect(0,0,256,128);
 stripeInk.fillStyle='#a54037';
 for(let x=-256;x<256;x+=256){
  stripeInk.beginPath();stripeInk.moveTo(x+71,0);stripeInk.lineTo(x+193,0);
  stripeInk.lineTo(x+120,128);stripeInk.lineTo(x-2,128);stripeInk.closePath();stripeInk.fill();
 }
 const stripeTexture=new T.CanvasTexture(stripeMap);stripeTexture.colorSpace=T.SRGBColorSpace;
 stripeTexture.wrapS=T.RepeatWrapping;stripeTexture.anisotropy=8;
 // Layout artwork drawn at runtime. A low tricolour impact strip sits
 // below a continuous black sponsor fascia, independent of the fence behind.
 function linkArtwork(){
   const cv=document.createElement('canvas');cv.width=1024;cv.height=384;
   const c=cv.getContext('2d');
   c.fillStyle='#1e2024';c.fillRect(0,0,1024,384);
   for(let i=0;i<3;i++){
     c.fillStyle=['#60bce2','#193672','#ce2739'][i];c.fillRect(342*i,212,342,172);
   }
   c.save();c.translate(286,105);
   c.fillStyle='#fafafa';c.beginPath();c.arc(0,0,90,0,7);c.fill();
   c.fillStyle='#101318';c.beginPath();c.arc(0,0,87,0,7);c.fill();
   for(let i=0;i<4;i++){
     c.fillStyle=i%2?'#f8f8f4':'#2695cf';
     c.beginPath();c.moveTo(0,0);c.arc(0,0,57,i*Math.PI/2,(i+1)*Math.PI/2);c.fill();
   }
   c.strokeStyle='#eeeeee';c.lineWidth=2;c.beginPath();c.arc(0,0,58,0,7);c.stroke();
   c.textAlign='center';c.font='bold 24px Arial';c.fillStyle='#fafafa';
   for(const [i,ch] of [...'BMW'].entries()){c.save();c.rotate((i-1)*.84);c.fillText(ch,0,-64);c.restore()}
   c.restore();c.save();c.transform(1,0,-.44,1,548,42);
   for(let j=0;j<3;j++){c.fillStyle=['#68bfe7','#365295','#de283e'][j];c.fillRect(j*36,0,32,125)}
   c.fillStyle='#fafafa';c.font='1000 177px Arial Black,Arial';c.fillText('M',104,125);c.restore();
   let seed=5251;
   for(let i=0;i<2100;i++){
     seed=Math.imul(seed,1664525)+1013904223|0;
     const t=(seed>>>0)/4294967296;c.fillStyle='rgba(38,32,24,'+(.04+.27*t)+')';
     c.fillRect((seed>>>11)%1024,384-196*(1-t)**2,3+20*t,1+3*t);
   }
   weatherPanel(cv,54,true);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   return new T.MeshLambertMaterial({map,side:T.DoubleSide});
 }
 const linkSponsor=linkArtwork();
 const apexPaint=new T.MeshStandardMaterial({map:stripeTexture,roughness:.84,side:T.DoubleSide});
 // Seating under a cantilever roof sits in permanent shade; without a bounce term
 // the tiers read as a black slab instead of a stand full of blue seats.
 const standMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 standMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.24;');};
 const boardMat=new T.MeshLambertMaterial({map:TracksideProps.boardTex,side:T.DoubleSide});
 const tyreMat=new T.MeshLambertMaterial({map:TracksideProps.tyreTex,side:T.DoubleSide});
 const fanTime={value:0},fanTarget={value:new T.Vector2()};
 const cloth=CrowdAtlas.flagMat.clone(),prior=CrowdAtlas.flagMat.onBeforeCompile;
 cloth.onBeforeCompile=(sh,r)=>{
   prior.call(cloth,sh,r);
   sh.uniforms.waveTime=fanTime;
   sh.vertexShader='attribute float flutter;uniform float waveTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     if(waveTime>0.){
       float wind=dot(position.xz,vec2(.19,.24))-waveTime*4.6+flutter*6.;
       transformed+=flutter*vec3(.109*sin(wind),.043*sin(1.35*wind),.086*cos(wind));
     }`);
 };
 const movingFan=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 movingFan.onBeforeCompile=sh=>{
   sh.uniforms.gestureTime=fanTime;sh.uniforms.fanTarget=fanTarget;
   sh.vertexShader='attribute float pose;uniform float gestureTime;uniform vec2 fanTarget;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     if(gestureTime>0.&&position.y>.83){
       vec2 origin=instanceMatrix[3].xz;
       float seed=dot(origin,vec2(2.95,1.32));
       float t=gestureTime*(2.9+.94*sin(seed))+seed;
       if(pose==1.&&position.y>1.42&&position.x>.177){
         float turn=.31*sin(t)*(.68+.32*sin(t*.71));
         vec2 local=position.xy-vec2(.19,1.37);
         transformed.xy=vec2(.19,1.37)+mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*local;
       }else if(pose==5.&&position.y>1.4){
         float reach=smoothstep(1.41,1.69,position.y);
         transformed.xy+=reach*vec2(.086*sin(.72*t),-.045+.044*sin(t));
       }else if(pose==3.||pose==7.){
         // Pan a camera or phone from the waist as the car passes.
         vec2 car=fanTarget-origin;
         float influence=1.-smoothstep(32.,87.,length(car));
         float facing=dot(car,instanceMatrix[2].xz);
         float side=dot(car,instanceMatrix[0].xz);
         float target=clamp(side/max(8.,facing),-1.,1.);
         float turn=(influence*target*.71+.074*sin(t*.36))*smoothstep(.86,1.06,position.y);
         transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;
       }
     }
   `);
 };
 const camperMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 const paMat=new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide});
 const kerbPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,envMapIntensity:.34,side:T.DoubleSide});
 kerbPaint.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float passes;varying float hitCount;varying vec3 blockPos;varying vec2 kerbMetres;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhitCount=passes;blockPos=position;kerbMetres=uv;');
  shader.uniforms.scuffMap={value:SurfaceFilms.scuffs};
  shader.fragmentShader='uniform sampler2D scuffMap;varying float hitCount;varying vec3 blockPos;varying vec2 kerbMetres;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 q=blockPos.xz*34.;float tex=fract(sin(dot(floor(q),vec2(89.43,17.23)))*19314.47);
   float alias=1.-smoothstep(.35,1.6,max(fwidth(q.x),fwidth(q.y)));
   float u=kerbMetres.x,v=kerbMetres.y;
   // Do not stamp the same tread into every painted block. Rubber comes
   // and goes over several slabs, at a range of angles and widths.
   float marks=texture2D(scuffMap,vec2(u/96.,v/9.)+vec2(.21,.53)).r;
   float crossMarks=texture2D(scuffMap,vec2(u*.0171,-v*.122+u*.00257)).r;
   float grain=(tex-.5)*alias;
   float shoulder=hitCount*(.195+1.16*marks+1.12*crossMarks+.22*grain)*
     (1.-smoothstep(.25,1.78,v)*.68);
   float edgeFlake=alias*smoothstep(.79,.995,tex);
   diffuseColor.rgb*=.84+.074*sin(dot(blockPos.xz,vec2(.81,.65)))+.135*grain;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.016,.015),clamp(shoulder+.14*edgeFlake,0.,.91));
   float nick52=1.-smoothstep(.002,.013+fwidth(u),abs(fract(u*.5+.5)-.5));
   diffuseColor.rgb*=1.-.31*nick52*(1.-smoothstep(.035,.24,fwidth(u)));`);
 };
 [kerbPaint,apronConcrete,apronGreen,apronGrid].forEach(m=>NaturalLight.contact(m));
 // Keep seven batches. Replace three near-identical fir slots with broadleaf crowns.
 const cards=SPRUCE_PHOTOS.map(([uri],i)=>{const tx=i<3?new T.CanvasTexture(deciduousCard(i)):new T.TextureLoader().load(uri);tx.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshLambertMaterial({map:tx,alphaTest:.32,alphaToCoverage:true,side:T.DoubleSide,color:0xdde8dc});
  // Every card carries an upward normal so it is lit like the canopy around it.
  // DoubleSide would flip that normal on the back face, so it is put back here.
  NaturalLight.crown(m,false);
  return m;});
 // Distant forest is one camera-facing card per tree: at that range crossed
 // planes would only add triangles, and a billboard never shows an edge-on plane.
 const farCards=cards.map(m=>{const f=m.clone();f.side=T.FrontSide;
  f.onBeforeCompile=sh=>{
   sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
    vec4 farCentre=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    vec3 farEye=cameraPosition-farCentre.xyz;farEye.y=0.;
    vec3 farRight=normalize(vec3(farEye.z,0.,-farEye.x));
    vec4 mvPosition=viewMatrix*vec4(farCentre.xyz+farRight*position.x*length(instanceMatrix[0].xyz)+vec3(0.,position.y*length(instanceMatrix[1].xyz),0.),1.);
    gl_Position=projectionMatrix*mvPosition;`);
  };
  NaturalLight.crown(f,true);return f;});
 const upright=g=>{const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g;};
 const bark=new T.CylinderGeometry(.21,.5,1,6,1,true);
 const treePlane=upright(new T.PlaneGeometry(1,1)),farPlane=upright(new T.PlaneGeometry(1,1));
 // Curved boughs keep the silhouettes from turning into a vertical
 // knife-edge in side views. Only the nearby deciduous instances need this.
 const bough=upright(new T.PlaneGeometry(1,1,4,4)),xyz=bough.attributes.position;
 for(let i=0;i<xyz.count;i++){
   const x=xyz.getX(i),y=xyz.getY(i);
   xyz.setZ(i,(.14*Math.sin(9*x+4*y)+.088*Math.cos(7*y-3*x))*smoothstepTrunk(y));
 }
 function smoothstepTrunk(y){return smooth(clamp((y+.36)*3,0,1))}
 const plantTree=(type,geo,xx,zz,hh,low)=>{
   const x=xx,z=zz,height=hh,h=Ground.heightAt(x,z);
   if(!Number.isFinite(h))return;
   // A crown that reaches over the barrier would hang into the track.
   const [dist,pt]=nearest(x,z,2,true);
   if(pt&&dist<70){const d=(x-pt.x)*Math.cos(pt.yaw)-(z-pt.z)*Math.sin(pt.yaw),sd=d>0?1:-1;
    if(Course.hasRail(pt.s,sd)&&Math.abs(d)<Course.limits(pt,pt.s,false,sd)+2.6+height*.24)return;}
   if(geo===treePlane){
     NaturalLight.canopy(x,-z,height,lightOffset);
     if(dist<42&&height>3){
       const girth=clamp(height*.022,.13,.61),stem=.62*height;
       item('pineStem',bark,Math.sin(x*23.5+z)>0?0x53493e:0x423932,[x,h+stem*.5-.15,-z],[girth,stem,girth],.97*x);
     }
   }
   const choice=rnd(),rot=rnd()*Math.PI;
   const band=pt?.s||0;
   const leafy=(band>15930&&band<16280||band>20930&&band<21120);
   const share=leafy?.66:clamp(.33+.17*Math.sin(x*.035+z*.018)+.18*Math.cos(z*.031-x*.009),.12,.79);
   const variant=choice<share?Math.floor(choice/share*3):3+Math.floor((choice-share)/(1-share)*4);
   const width=height*(variant<3?[.76,.83,.72][variant]:SPRUCE_PHOTOS[variant][1]),shade=low+rnd()*(1-low),tint=new T.Color(shade*(.83+.22*Math.sin(x)),shade,shade*(1.03+.24*Math.cos(z)));
   if(geo===treePlane)for(const turn of [0,Math.PI/3,2*Math.PI/3]){
       const scale=variant<3?1+.065*Math.sin(turn*5+x):1;
       const broad=variant<3;
       item(type+variant,broad?bough:geo,tint,[x,h+height*scale*.5-.065,-z],[width,height*scale,broad?width:1],rot+turn);
     }
   else item(type+variant,geo,tint,[x,h+height*.5-.065,-z],[width,height,1],0);
 };
 for(const [xx,zz,hh] of SURVEY_TREES)plantTree('forest',treePlane,xx*.1,zz*.1,hh*.1,.86);
 const fillTrees=b64int16(FILL_TREES),farTrees=b64int16(FAR_TREES);
 for(let i=0;i<fillTrees.length;i+=3)plantTree('forest',treePlane,fillTrees[i]*.25,fillTrees[i+1]*.25,fillTrees[i+2]*.25,.74);
 for(let i=0;i<farTrees.length;i+=3)plantTree('forestFar',farPlane,farTrees[i]*.25,farTrees[i+1]*.25,farTrees[i+2]*.25,.70);
 // Continuous outer tree wall seen from the banking. Plant only in the
 // narrow forest strip behind the rail, keeping openings for the boards.
 const savedForestSeed=seed;
 for(const [lo,hi] of [[16067,16198],[20955,21035]]){
   for(let s0=lo;s0<hi;s0+=6.4){
     const p=road.at(s0),d=Course.limits(p,s0,false,1)+11+2.6*Math.cos(s0);
     plantTree('forest',treePlane,p.x+p.tz*d,p.z-p.tx*d,14+3*Math.sin(s0*.83),.77);
   }
 }
 seed=savedForestSeed;
 // Older crowd and camper coordinates predate the surveyed barriers.
 const inPitCorridor=pitClearance67(Course);
 function insideRunoff(x,z,clearance){
   if(inPitCorridor(x,z,clearance))return true;
   const hit=Course.projectRoad(x,z);
   if(!hit)return false;
   const side=hit.d<0?-1:1;
   let limit=Course.limits(hit.p,hit.s,false,side);
   // The service entrance has two barriers. A return lane behind the
   // near barrier is still part of the recovery area, not a spectator zone.
   if(side<0&&hit.s>=24525&&hit.s<=Course.serviceEnd)limit=Math.max(limit,24);
   return hit.gap<limit+clearance;
 }
 const watching=new Map(),groups={plots:0,seats:0,spectators:0,flags:0};
 s.userData.camps=groups;
 function reserve(x,z){
   const k=Math.floor(x/2)+','+Math.floor(z/2);
   if(!watching.has(k))watching.set(k,[]);
   watching.get(k).push([x,z]);
 }
 function space(x,z,margin){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const k=(Math.floor(x/2)+i)+','+(Math.floor(z/2)+j);
     if(watching.get(k)?.some(([u,v])=>(x-u)**2+(z-v)**2<margin*margin))return false;
   }
   return true;
 }
 // Nearby spectators use instanced meshes. Retain atlas cards on distant hillsides.
 {
  const data=b64int16(TRACK_CROWD),cells=CrowdAtlas.filled;
  for(let i=0;i<data.length;i+=4){
   const x=data[i]*.25,z=data[i+1]*.25,yaw=data[i+2]*.01,code=data[i+3];
   if(insideRunoff(x,z,1.25))continue;
   const h=Ground.heightAt(x,z);if(!Number.isFinite(h))continue;
   reserve(x,z);
   const tx=-Math.sin(yaw),tz=Math.cos(yaw),w=.43*(.88+rnd()*.22),tall=1.74*(.93+rnd()*.13);
   const pick=cells[code%cells.length],strip=Math.floor(pick/CrowdAtlas.CELLS),cell=pick%CrowdAtlas.CELLS;
   const u0=cell/CrowdAtlas.CELLS,u1=u0+1/CrowdAtlas.CELLS,v0=1-(strip+1)/CrowdAtlas.STRIPS,v1=1-strip/CrowdAtlas.STRIPS;
   const a=[x-tx*w,h-.04,-z-tz*w],b=[x+tx*w,h-.04,-z+tz*w];
   const [range,viewPoint]=nearest(x,z,1,true);
   if(viewPoint&&range<23){
     const model=pick%11===0?7:pick%6;
     const toward=Math.atan2(x-viewPoint.x,z-viewPoint.z)+Math.sin(i)*.37;
     item('fan'+model,TracksideProps.spectators[model],0xffffff,[x,h-.03,-z],[w*2.36,tall/1.71,w*2.36],toward);
   }else quad('crowd',a,b,[b[0],b[1]+tall,b[2]],[a[0],a[1]+tall,a[2]],0xffffff,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
   if(code>=4096){
     supporterFlag([x+tx*.26,h,-z+tz*.26],tx,tz,1.12,.65,1.76);
   }
  }
 }
 // Campervans parked nose in to the track, each one settled on the slope of
 // the field it stands on.
 {
  const data=b64int16(CAMPERVANS);
  for(let i=0;i<data.length;i+=4){
   const x=data[i]*.25,z=data[i+1]*.25,yaw=data[i+2]*.01,type=data[i+3]&3,len=TracksideProps.vanLength[type];
   if(insideRunoff(x,z,len*.55+1))continue;
   const hc=Ground.heightAt(x,z);if(!Number.isFinite(hc))continue;
   const fx=-Math.sin(yaw),fz=Math.cos(yaw),reach=len*.42;
   const h1=Ground.heightAt(x+fx*reach,z-fz*reach),h2=Ground.heightAt(x-fx*reach,z+fz*reach);
   const hA=Number.isFinite(h1)?h1:hc,hB=Number.isFinite(h2)?h2:hc;
   item('camper'+type,TracksideProps.campers[type],TracksideProps.vanPaint(rnd()),[x,(hA+hB)*.5-.03,-z],[1,1,1],yaw,0,-Math.atan2(hA-hB,reach*2));
  }
 }
 // Festival camps occupy the surveyed spectator hills. The canopy and legs
 // are instanced, and the feet are placed individually on the local grade.
 {
  const positions=[
   -.5,0,-.5,.5,0,-.5,0,.23,0, .5,0,-.5,.5,0,.5,0,.23,0,
   .5,0,.5,-.5,0,.5,0,.23,0, -.5,0,.5,-.5,0,-.5,0,.23,0
  ];
  const roof=new T.BufferGeometry();
  roof.setAttribute('position',new T.Float32BufferAttribute(positions,3));roof.computeVertexNormals();
  const campColors=[0xe9e5da,0xcfcfca,0x263f72,0xdbddcb,0xb94435,0x455b50];
  const parked=b64int16(CAMPERVANS),occupied=[];
  for(let i=0;i<parked.length;i+=4)occupied.push([parked[i]*.25,parked[i+1]*.25]);
  for(const [start,side,count] of [[4615,1,8],[4800,1,7],[5320,-1,5],[11252,1,5],
    [11976,1,4],[15650,-1,4],[17185,-1,5],[17584,-1,7],[18250,1,8],
    [18484,-1,6],[19092,-1,8],[19625,1,5],[20590,-1,6],[24212,1,5]]){
   for(let i=0;i<count;i++){
    const st=start+i*8+rnd()*5,p=road.at(st);
    const d=side*(Course.limits(p,st,false,side)+5+rnd()*10);
    const c=locate(p,d),x=c[0],z=-c[2],w=2.55+rnd()*1.4,yaw=p.yaw+(rnd()-.5)*1.15;
    if(!Number.isFinite(c[1])||insideRunoff(x,z,w*.72+1)||occupied.some(([xx,zz])=>(x-xx)**2+(z-zz)**2<25))continue;
    const co=Math.cos(yaw),si=Math.sin(yaw),corners=[];
    for(const a of [-.47,.47])for(const b of [-.47,.47]){
     const xx=x+w*(a*co-b*si),zz=z-w*(a*si+b*co);
     corners.push([xx,Ground.heightAt(xx,zz),zz]);
    }
    const hs=corners.map(v=>v[1]);
    if(!hs.every(Number.isFinite)||Math.max(...hs)-Math.min(...hs)>1.05)continue;
    const top=Math.max(...hs)+1.89,color=campColors[Math.floor(rnd()*campColors.length)];
    s.userData.lights66.tents.push([x,top,-z,w,yaw,st]);
    item('campCanopy',roof,color,[x,top,-z],[w,w,w],yaw);
    for(const [xx,y,zz] of corners)item('campLeg',cube,0x929899,[xx,(y+top)*.5,-zz],[.044,top-y,.044]);
    // Pack normal-sized furniture under the existing tents. Each leg
   // terminates at ground level, even on sloping spectator embankments.
   const spot=(a,b)=>[x+a*co-b*si,z-a*si-b*co];
   const gear=(a,b,y,width,height,depth,paint,tilt=0)=>{
     const [u,v]=spot(a,b),base=Ground.heightAt(u,v);
     if(!Number.isFinite(base))return;
     item('venueGear',cube,paint,[u,base+y,-v],[width,height,depth],yaw,0,tilt);
   };
   // Hem, diagonal braces and an occasional windbreak rather than a
   // square pyramid on four legs. Keep the front open toward the track.
   const hem=(u,v,dy,a,b,t,paint,roll=0)=>{
     const [xx,zz]=spot(u,v);
     item('venueGear',cube,paint,[xx,top+dy,-zz],[a,b,t],yaw,roll);
   };
   for(const k of [-1,1]){
     hem(0,k*w*.486,-.087,w,.181,.04,color);
     hem(k*w*.486,0,-.087,.04,.181,w,color);
     for(const j of [-1,1])hem(k*(w*.47-.217),j*w*.469,-.327,.029,.603,.029,0xc3c4bd,-k*.79);
   }
   if(i%3===1)hem(side*w*.467,0,-.863,.037,1.66,w*.93,0x969994);
   const path=(u,v)=>{const [xx,zz]=spot(u,v);return [xx,-zz]};
   const far=side*(w*.64),near=-side*(w*.91);
   SurfaceFilms.site([path(far,-w*.62),path(near,-w*.51),path(near,w*.39),path(far,w*.54)]);
   NaturalLight.stamp(x,-z,w*.96,141);
   groups.plots++;
   const tabletop=Math.max(...hs)*.36+c[1]*.64+.73;
   item('venueGear',cube,0xa5825e,[x,tabletop,-z],[1.54,.077,.61],yaw);
   for(const a of [-.69,.69])for(const b of [-.22,.22]){
     const [u,v]=spot(a,b),bottom=Ground.heightAt(u,v);
     if(Number.isFinite(bottom)&&bottom<tabletop)item('venueGear',cube,0x494d4c,[u,(tabletop+bottom)/2,-v],[.048,tabletop-bottom,.048],yaw);
   }
   for(const sign of [-1,1]){
     gear(-.23,sign*.667,.45,.48,.078,.43,color);
     gear(-.23,sign*.89,.689,.48,.463,.065,color,sign*.18);
     for(const a of [-.41,-.05])gear(a,sign*.667,.219,.038,.465,.046,0x565a5c,sign*.38);
   }
   gear(.91,.62,.207,.49,.414,.35,i%2?0x2a5675:0xb5412f);
   gear(.91,.62,.428,.53,.058,.38,0xe6e4d3);
   for(let j=0;j<3;j++)item('venueGear',cube,j%2?0x924936:0x609080,[x+.24*j*co,tabletop+.135,-z+.24*j*si],[.068,.208,.072],yaw);
   if(i%2===0){
     const [u,v]=spot(-.95,-.49),h=Ground.heightAt(u,v);
     if(Number.isFinite(h))item('fan3',TracksideProps.spectators[3],0xfaf9ef,[u,h,-v],[1,1,1],yaw+side*Math.PI*.5);
   }
   // Longer flagpoles over the roofs, not a separate flag per person.
   if(i%3===0){
     const [u,v]=spot(side*w*.421,-.46*w),h=Ground.heightAt(u,v),saved=seed;
     if(Number.isFinite(h)){
       supporterFlag([u,h,-v],co,si,1.73,.94,top-h+1.17+.44*Math.cos(st));
       groups.flags++;
     }
     seed=saved;
   }
   // Small groups watch from the rail side of occupied campsite plots.
   const gap=Course.limits(p,st,false,side);
   const friends=3+Math.floor(3.4*(1+Math.sin(st*.83)));
   for(let j=0;j<friends;j++){
     const back=j>=4,seat=!back&&(j+i)%4===2;
     const key=st+((j%4)-1.65)*1.034+.26*Math.cos(st+j*8)+(back?.43:0);
     const edge=road.at(key);
     const stand=side*(Math.max(gap,Course.limits(edge,key,false,side))+2.77+.41*Math.cos(j*3+i)+(back?1.42:0));
     const at=locate(edge,stand),[u,h,mz]=at,v=-mz;
     if(!Number.isFinite(h)||Math.hypot(x-u,z-v)<w*.8||insideRunoff(u,v,1.43)||
       !space(u,v,seat?.96:.74)||occupied.some(([a,b])=>(u-a)**2+(v-b)**2<6.5))continue;
     const rise=Ground.heightAt(u+.33,v)-Ground.heightAt(u-.33,v);
     const model=seat&&Math.abs(rise)<.1?6:[3,4,1,7,0,5,2,0,7][(j+i+Math.floor(start/35))%9];
     const facing=edge.yaw+side*Math.PI*.5+.33*Math.sin(j*7+i);
     const tint=[0xffffff,0xf9ebe0,0xd0d6d9,0xeee9c9][(i+j)%4];
     item('fan'+model,TracksideProps.spectators[model],tint,at,[1,.92+.12*((i+j)%3)/2,1],facing);
     reserve(u,v);groups.spectators++;
     if(model===6)groups.seats++;
     NaturalLight.stamp(u,mz,1.36,92);
   }
   occupied.push([x,z]);
   }
  }
 }
 // Public address: a pole every 150 m behind the barrier with three horns.
 {
  const standPts=[];for(const [,bays] of STAND_BAYS)for(const bay of bays)standPts.push([bay[0],bay[1]],[bay[2],bay[3]]);
  for(let n=0,s=420;s<24780;s+=150,n++){
   const side=n%2?1:-1;if(!Course.hasRail(s,side))continue;
   const p=road.at(s),lim=Course.limits(p,s,false,side),x=p.x+Math.cos(p.yaw)*side*(lim+1.15),z=p.z-Math.sin(p.yaw)*side*(lim+1.15);
   if(standPts.some(q=>(q[0]-x)**2+(q[1]-z)**2<169))continue;
   const h=Ground.heightAt(x,z);if(!Number.isFinite(h))continue;
   item('paPole',cube,0x58615e,[x,h+3.1,-z],[.15,6.2,.15]);
   for(const turn of [0,2.0944,4.1888])item('paHorn',TracksideProps.horn,0x8b928d,[x,h+6.02,-z],[1,1,1],p.yaw+turn,0,.22);
  }
 }
 await progress(4);
 const {mat,mesh,box,badge,textMat}=Gfx;
 // Surveyed roof and wall polygons replace the invented pit blocks.
 // LoD2 supplies the wall and roof surfaces. UVs follow the pit axis so a
 // garage door cannot rotate or restart at a CityGML triangle boundary.
 const architecture=circuitArchitecture(s);
 architecture.facades[4]=towerFace();
 // Unclassified vertical walls used to share a flat colour with the roofs.
 // Derive steel cladding from world metres without replacing mapped facades.
 const cladding=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.22,envMapIntensity:.45,side:T.DoubleSide});
 cladding.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 worldWall=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec3 face=normalize(normal*mat3(viewMatrix));
    vec2 sheet=vec2(dot(worldWall.xz,vec2(face.z,-face.x)),worldWall.y);
    vec2 cell=sheet/vec2(3.2,3.55);
    vec2 aa=max(fwidth(cell),vec2(.002));
    vec2 joins=1.-smoothstep(vec2(.002),vec2(.006)+aa,abs(fract(cell+.5)-.5));
    float ribs=sin(sheet.x*37.)*(1.-smoothstep(.018,.065,fwidth(sheet.x)));
    float stain=.5+.24*sin(sheet.x*.43)+.19*sin(sheet.x*1.84+sheet.y*.054)+.07*sin(sheet.x*4.51);
    float weather=.76+.16*stain+.068*ribs-.38*max(joins.x,joins.y);
    // A recessed continuous louvre strip below the panel joint.
    float slot=smoothstep(.54,.57,fract(cell.y))*(1.-smoothstep(.79,.81,fract(cell.y)));
    float grill=sin(sheet.y*51.)*(1.-smoothstep(.014,.052,fwidth(sheet.y)));
    diffuseColor.rgb*=vec3(.91,.97,1.)*weather*mix(1.,.32+.12*grill,slot*(1.-joins.x));
    normal=normalize(normal+mat3(viewMatrix)*vec3(face.z,0.,-face.x)*.135*ribs);
   `);
 };
 const city=new Map(),pitOrigin=pit.at(Course.pitLead+(pit.L-Course.pitLead)*.45),garageFace=makePitFacade(),plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(const [index,face] of CITY_SURFACES.entries()){
   // LoD2 face 1458 is the Mercedes canopy. Its vertical projections
   // would enclose the open tiers and obscure the spectators.
   if(STAND_SHELLS.has(index)||(index>=1437&&index<=1542))continue;
   const [roof,vertices,indices]=face;
   const cx=vertices.reduce((sum,v)=>sum+v[0],0)/vertices.length/100,cz=vertices.reduce((sum,v)=>sum+v[2],0)/vertices.length/100;
   let near=null,gap=Infinity;
   for(const p of pit.pts){const dist=(cx-p.x)**2+(-cz-p.z)**2;if(dist<gap){near=p;gap=dist;}}
   const tower=!roof&&vertices.some(v=>v[1]>64000)&&Math.abs(cx-148)<24&&Math.abs(cz+200)<25;
   const garage=!tower&&!roof&&gap<33**2&&near.s>Course.pitLead+75&&near.s<pit.L-72;
   const category=tower?([1172,1187].includes(index)?4:2):roof||garage?0:architecture.kind(cx,-cz);
   const id=(garage?'pit':roof?'roof':'wall'+category)+'|'+Math.floor(cx/300)+'|'+Math.floor(cz/300);
   let b=city.get(id);if(!b){b={p:[],c:[],uv:[],garage,category,roof};city.set(id,b);}
   const v0=vertices[0],v1=vertices.reduce((best,v)=>(v[0]-v0[0])**2+(v[2]-v0[2])**2>(best[0]-v0[0])**2+(best[2]-v0[2])**2?v:best,v0);
   const ex=v1[0]-v0[0],ez=v1[2]-v0[2],len=Math.hypot(ex,ez)||1;
   const color=new T.Color(roof?0x707a82:garage?0xffffff:0xacb2b3);
   const clipped=garage?cutPitWall(vertices,indices,services.openings):null;
   for(const [x,h,z] of clipped||indices.map(i=>vertices[i].map(v=>v*.01))){b.p.push(x,h,z);b.c.push(color.r,color.g,color.b);
     if(category===4){
       // Along the frontage the near end lies to the viewer’s right.
       const u=((x-v0[0]/100)*ex+(z-v0[2]/100)*ez)*100/(len*len);
       b.uv.push(1-u,(h-618.74)/(index===1172?30.55:26.98));
     }else if(category)b.uv.push(((x-v0[0]/100)*ex+(z-v0[2]/100)*ez)/(len*(category===2?10:13)),h/3.3);
     else if(garage)b.uv.push(((x-pitOrigin.x)*Math.sin(pitOrigin.yaw)+(-z-pitOrigin.z)*Math.cos(pitOrigin.yaw))/7.2,(h-near.h)/14.4);
   }
 }
 for(const b of city.values()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geo.computeVertexNormals();
   if(b.garage||b.category)geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   const building=new T.Mesh(geo,b.garage?garageFace:architecture.facades[b.category]||(b.roof?plain:cladding));building.userData.city=true;building.castShadow=building.receiveShadow=true;s.add(building);
 }
 // Mercedes-AMG T4a. The LoD2 roof at this surveyed point is at 629.89 m.
 {
  const x=-317.25,y=629.89,z=326.73,target=road.at(251),star=new T.Group();
  star.name='T4a Mercedes star';star.position.set(x,y+2.79,z);
  star.rotation.y=Math.atan2(target.x-x,-target.z-z);s.add(star);
  const chrome=Gfx.mat(0xd8dddf,.48,.43),support=Gfx.mat(0x5d6366,.47,.66);
  const ring=new T.Mesh(new T.TorusGeometry(1.86,.108,10,64),chrome);star.add(ring);
  for(let j=0;j<3;j++){
   const r=2*Math.PI*j/3,c=Math.cos(r),d=Math.sin(r);
   const pt=(x,y)=>[x*c-y*d,x*d+y*c,.048];
   Gfx.panel(star,[pt(-.20,-.051),pt(.20,-.051),pt(.055,1.79),pt(-.027,1.82)],chrome);
  }
  for(const x of [-.75,.75])Gfx.tube(star,[x,-2.80,-.29],[x,-1.70,-.035],.058,support);
 }
 function sign(s0,txt,w,h,side,offset,height,atRail=false){
  const p=road.at(s0),d=atRail?Course.outsideFixture(s0,side,w,p.yaw,.93):side*(p.w+offset);
  const marker=mesh(s,new T.PlaneGeometry(w,h),textMat(txt,'#233339','#f3f0df','bold 66px Arial',512,96),...locate(p,d,height));
  marker.rotation.y=-p.yaw;
  item('signPosts',cube,0x737e7a,locate(p,d,height/2),[.12,height,.14],p.yaw);
 }
 // Trackside foam markers stand beyond the last paved band. Use the local
 // terrain height rather than a road-level offset on the bank.
 for(const [st,side,dist] of Course.markers){
  const p=road.at(st),edge=p.w+Course.edgeLayers(p,st,side).outer;
  const hw=.53,hh=.26,d=side*(edge+hw+.70);
  if(Math.abs(d)+hw>Course.limits(p,st,false,side)-.25)continue;
  const c=Ground.onPath(p,d,hh+.04),rx=Math.cos(p.yaw),rz=Math.sin(p.yaw);
  const a=[c[0]-rx*hw,c[1]-hh,c[2]-rz*hw],b=[c[0]+rx*hw,c[1]-hh,c[2]+rz*hw];
  const [u0,v0,u1,v1]=TracksideProps.boardUV(dist);
  quad('boards',a,b,[b[0],b[1]+hh*2,b[2]],[a[0],a[1]+hh*2,a[2]],0xffffff,
   [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
  item('foamBlock',cube,0xd8d6c9,[c[0]+.15*p.tx,c[1],c[2]-.15*p.tz],[hw*2,hh*2,.28],p.yaw);
 }
 sign(24648,'PIT  →',2.85,.77,1,2.5,1.7,true);
 const apex=road.at(393.5),bollardOffset=apex.w+Course.curbWidth(apex,1)+.21;
 const bollard=new T.Group();
 bollard.name='T1 flexible apex marker';bollard.position.set(...locate(apex,bollardOffset,.012));s.add(bollard);
 const baseRubber=Gfx.mat(0x292b28,0,.88),postOrange=Gfx.mat(0xd85839,0,.74),reflector=Gfx.mat(0xdeccb7,.06,.63);
 function postSection(r0,r1,h,y,material){
  const part=new T.Mesh(new T.CylinderGeometry(r0,r1,h,10),material);
  part.position.y=y;part.castShadow=true;bollard.add(part);
 }
 postSection(.14,.17,.047,.024,baseRubber);
 postSection(.044,.061,.75,.396,postOrange);
 for(const h of [.35,.57,.69])postSection(.053,.054,.078,h,reflector);
 // Put signals on the divider, away from the usable service apron.
 const exitLight=pit.at(Course.pitSpeedEnd);
 item('posts',cube,0x747d7a,locate(exitLight,-4.01,1.04),[.09,2.08,.09],exitLight.yaw);
 item('signPosts',cube,0x22292c,locate(exitLight,-4.01,2.16),[.34,.69,.27],exitLight.yaw);
 const lamp=new T.Mesh(new T.CircleGeometry(.091,20),new T.MeshStandardMaterial({color:0x4eaa80,emissive:0x18774b,emissiveIntensity:.87,roughness:.27}));
 const lens=locate(exitLight,-4.01,2.04);
 lens[0]-=Math.sin(exitLight.yaw)*.141;lens[2]+=Math.cos(exitLight.yaw)*.141;
 lamp.position.set(...lens);lamp.rotation.y=-exitLight.yaw;s.add(lamp);
 const line=pit.at(Course.pitSpeedStart);
 const limiterSign=mesh(s,new T.PlaneGeometry(1.1,.85),textMat('60','#f0eee2','#9f281e','bold 78px Arial',160,100),...locate(line,-4.01,1.7));
 limiterSign.rotation.y=-line.yaw;
 const releaseSign=mesh(s,new T.PlaneGeometry(1.32,.54),textMat('60 END','#e8ebe6','#172022','bold 69px Arial',280,100),...locate(exitLight,-4.01,2.86));
 releaseSign.rotation.y=-exitLight.yaw;
 for(const [st,depth,left,right] of [[Course.pitSpeedStart,.38,-3.68,3.65],[Course.pitFinish,.16,-3.68,3.65],[Course.pitSpeedEnd,.30,-2.28,3.65]]){
   const at=(s,d)=>locate(pit.at(s),d,.034);
   for(let d=left;d<right;d+=.5){
    const e=Math.min(right,d+.5);
    quad('paint',at(st,d),at(st,e),at(st+depth,e),at(st+depth,d),0xeeeade);
   }
 }
 await progress(5);
 const venue=buildGrandPrix(s,quad,item);
 // A shared, mipmapped service sign atlas for the whole GP infield.
 const signs=document.createElement('canvas');signs.width=768;signs.height=512;
 const letter=signs.getContext('2d');
 ['MEDIA CENTRE','SERVICE','BROADCAST','TECHNIK'].forEach((text,i)=>{
   const y=i*128;
   letter.fillStyle=['#303c48','#21415a','#353c45','#414e46'][i];letter.fillRect(0,y,768,128);
   letter.fillStyle='#d5d8cb';letter.fillRect(0,y,118,128);
   letter.fillStyle='#222933';letter.font='800 78px Arial';letter.fillText(String(i+1).padStart(2,'0'),15,y+91);
   letter.fillStyle='#e7e6dd';letter.font='700 italic 68px Arial';letter.fillText(text,155,y+87,555);
   letter.fillStyle='#c73e29';letter.fillRect(737,y,31,128);
 });
 const fasciaMap=new T.CanvasTexture(signs);fasciaMap.colorSpace=T.SRGBColorSpace;fasciaMap.anisotropy=4;
 const serviceSign=new T.MeshLambertMaterial({map:fasciaMap,side:T.DoubleSide});
 const serviceFinish=new T.MeshLambertMaterial({flatShading:true});
 serviceFinish.onBeforeCompile=sh=>{
   sh.uniforms.aggregate={value:pavementTexture};
   sh.vertexShader='varying vec3 surfacePos;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nsurfacePos=(instanceMatrix*vec4(position,1.)).xyz;');
   sh.fragmentShader='varying vec3 surfacePos; uniform sampler2D aggregate;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 wall=vec2(surfacePos.x+.71*surfacePos.z,surfacePos.y);
     float dirt=texture2D(aggregate,wall*vec2(.47,.033)).g;
     float erosion=texture2D(aggregate,wall*.85).r;
     diffuseColor.rgb*=clamp(.95+(dirt-.037)*2.1+(erosion-.036)*1.8,.68,1.17);`);
 };
 s.userData.compounds=raceWeekend(item,cube,SurfaceFilms.site,(label,a,b,c,d)=>{
   const y=1-label/4;
   quad('venueServiceSign',a,b,c,d,0xffffff,[[0,y-.243],[1,y-.243],[1,y-.007],[0,y-.007]]);
 });
 for(const [id,b] of Object.entries(buffers)){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));if(b.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();
   if(b.wind)geo.setAttribute('flutter',new T.Float32BufferAttribute(b.wind,1));
   if(b.traffic)geo.setAttribute('passes',new T.Float32BufferAttribute(b.traffic,1));
   if(id.startsWith('rail|'))geo.setAttribute('fold',geo.getAttribute('color'));
   if(id.startsWith('wireFence'))geo.setAttribute('fenceUV',geo.getAttribute('uv'));
   const part=new T.Mesh(geo,id.startsWith('venueServiceSign')?serviceSign:id.startsWith('mLink')?linkSponsor:id.startsWith('verge|')?vergeMat:id.startsWith('pitLED')?services.lamp:id.startsWith('boxBrands')?services.fascia:id.startsWith('bayDoor')?bayDoor:id.startsWith('bayGlass')?bayGlass:id.startsWith('bayPlate')?bayPlate:id.startsWith('wireFence')?fenceWire:id.startsWith('pitWall')?barrierConcrete:id.startsWith('bridge')?bridgeConcrete:id.startsWith('seats')||id.startsWith('bleachers')||id.startsWith('standRoof')||id.startsWith('fascia')?standMat:id.startsWith('crowd')?CrowdAtlas.peopleMat:id.startsWith('flags')?cloth:id.startsWith('apronGreen')?apronGreen:id.startsWith('apronGrid')?apronGrid:id.startsWith('apronConcrete')?apronConcrete:id.startsWith('apexWall')?apexPaint:id.startsWith('railPaint')||id.startsWith('wallPaint')?railPaint:id.startsWith('rail')?railSteel:id.startsWith('gantry')?gantrySteel:id.startsWith('kerb')?kerbPaint:id.startsWith('boards')?boardMat:id.startsWith('tyres')?tyreMat:markings);part.name=id;part.receiveShadow=true;part.castShadow=/^(rail|pitWall|standRoof|fascia|bleachers|bridge|gantry|awning)/.test(id);s.add(part);
 }
 for(const [bucket,obj] of inst){
   const far= bucket.startsWith('forestFar'),tree=bucket.startsWith('forest');
   const batch=new T.InstancedMesh(obj.geo,tree?(far?farCards:cards)[Number(bucket.charAt(far?9:6))]:bucket.startsWith('venueService|')?serviceFinish:/^fan[1357]\|/.test(bucket)?movingFan:(bucket.startsWith('camper')||bucket.startsWith('fan'))?camperMat:bucket.startsWith('pa')?paMat:new T.MeshLambertMaterial({flatShading:true,side:bucket.startsWith('campCanopy')?T.DoubleSide:T.FrontSide}),obj.items.length);
   obj.items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c instanceof T.Color?c:new T.Color(c))});
   batch.name=bucket;batch.castShadow=!far&&!bucket.startsWith('fan')&&!bucket.startsWith('venueGear');batch.receiveShadow=!far;batch.computeBoundingSphere();s.add(batch);if(far)farForest.push(batch);
 }
 trackDecals(s);
 const dir=lightOffset.clone().normalize(),right=new T.Vector3(dir.z,0,-dir.x).normalize();
 return {scene:s,sky,fanTime,fanTarget,details:NaturalLight.details(s),sun:s.userData.sun,lightOffset,lightFrame:{right,up:dir.cross(right),focus:new T.Vector3()},vegetation,farForest,venue};
}


