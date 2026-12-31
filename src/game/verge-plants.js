// Immutable vegetation batches. Heights and instance transforms are sampled once.
function roadsidePlants(scene){
 const T=THREE,groups=new Map(),dummy=new T.Object3D();
 let seed=7039;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const grassVertices=[],colours=[];
 for(let i=0;i<49;i++){
  const a=rand()*Math.PI*2,r=.64*Math.sqrt(rand()),x=Math.cos(a)*r,z=Math.sin(a)*r;
  const w=.008+rand()*.009,h=.048+rand()*.097,dx=Math.cos(a+1.3)*w,dz=Math.sin(a+1.3)*w;
  const lean=.53*h*Math.cos(a),lz=.53*h*Math.sin(a);
  const shade=.72+.28*rand();
  const tri=[[x-dx,0,z-dz],[x+dx,0,z+dz],[x+lean,h,z+lz]];
  for(const [j,v] of [[0,.38],[1,.51],[2,1.21]]){grassVertices.push(...tri[j]);colours.push((.12+.032*z)*v*shade,.179*v*shade,(.053+.012*x)*v*shade);}
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(grassVertices,3));
 const up=new Float32Array(grassVertices.length);for(let i=1;i<up.length;i+=3)up[i]=1;
 grass.setAttribute('normal',new T.BufferAttribute(up,3));
 grass.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 // Upward normals on both faces: the blades take the same light as the turf
 // under them instead of half of them reading as black slivers.
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const windShaders=[];material.customProgramCacheKey=()=>'roadside-grass-wind-v38';
 material.addEventListener('dispose',()=>{windShaders.length=0});
 material.onBeforeCompile=shader=>{
  shader.uniforms.windTime={value:0};windShaders.push(shader);
  shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float bladeHeight=max(position.y,0.);
   float gust=sin(windTime*1.17+dot(instanceMatrix[3].xz,vec2(.091,.067))+position.x*5.7);
   transformed.x+=gust*bladeHeight*.31;
   transformed.z+=cos(windTime*.83+instanceMatrix[3].x*.12+position.z*4.1)*bladeHeight*.075;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''));
 };
 function record(group,point,size,angle){
  dummy.position.set(...point);dummy.scale.setScalar(size);dummy.rotation.set(0,angle,0);dummy.updateMatrix();group.push(dummy.matrix.clone());
 }
 for(let s=0;s<Course.L;s+=1.25){
  const p=Course.road.at(s),id=Math.floor(s/180);
  if(!groups.has(id))groups.set(id,{grass:[],bush:[]});const group=groups.get(id);
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const d=side*(p.w+.58+rand()**1.52*8.7);
    if([d,d-side*.24,d+side*.24].some(offset=>Course.wheelSurface(p,s,offset,false).kind!==2))continue;
    const vergeHeight=Course.shoulderHeight(p,s,side,Course.edgeLayers(p,s,side),Math.abs(d)-p.w);
    const pt=Ground.onPath(p,d,vergeHeight-.015);record(group.grass,pt,.68+rand()*.99,rand()*6.28);
   }
   if(s>4120&&s<24580){
    // A hedge line hugging the barrier, then undergrowth reaching back to the
    // forest edge. Two rows keep the verge from reading as a mown strip.
    for(let i=0;i<2;i++){
     if(rand()>(i?.26:.46))continue;
     const d=side*(Course.limits(p,s,false,side)+(i?7:1.8)+rand()*(i?19:6));
     if(Course.wheelSurface(p,s,d,false).kind!==2)continue;
     const size=(i?1.15:.7)+rand()*(i?1.7:.9),rot=rand()*6.28;
     const pt=Ground.onPath(p,d,-.05),nearest=Course.projectRoad(pt[0],-pt[2]);
     if(nearest&&nearest.gap<nearest.p.w+size*1.24+.42)continue;
     record(group.bush,pt,size,rot);
    }
   }
  }
 }
 const batches=[];let rangeScale=1;
 function batch(geo,mat,poses,range){
  if(!poses.length)return;
  const mesh=new T.InstancedMesh(geo,mat,poses.length);
  poses.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.receiveShadow=true;scene.add(mesh);
  const c=mesh.boundingSphere.center;batches.push({mesh,cx:c.x,cz:c.z,r:mesh.boundingSphere.radius,range});
 }
 for(const g of groups.values())batch(grass,material,g.grass,103);
 // The library only ships single nettle stalks, which read as weeds rather than
 // the scrub that lines the Eifel verges. A shrub is built here instead: a dome
 // of leaf cards cut from the same atlas, with a second shell inside so the
 // silhouette never shows daylight through it.
 const LEAVES=[[.031,.311,.312,.648],[.479,.604,.750,.943],[.055,.041,.266,.303],[.318,.121,.510,.371],[.051,.674,.242,.906],[.422,.381,.590,.592]];
 function shrubGeometry(seed,count,radius,tall){
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const P=[],U=[],N=[],I=[];
  const n=new T.Vector3(),up=new T.Vector3(),right=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<count;i++){
   const inner=i<count*.32,r=inner?radius*.42:radius;
   const e=Math.pow(rand(),inner?.85:.6),a=rand()*Math.PI*2,h=Math.sqrt(1-e*e);
   c.set(Math.cos(a)*h*r,tall*(e*.94+.06),Math.sin(a)*h*r);
   n.set(Math.cos(a)*h,e*.8,Math.sin(a)*h).normalize();
   n.x+=(rand()-.5)*1.5;n.y+=(rand()-.5)*1.1;n.z+=(rand()-.5)*1.5;n.normalize();
   up.set(rand()-.5,rand()*.9+.25,rand()-.5);up.addScaledVector(n,-up.dot(n)).normalize();
   right.crossVectors(up,n).normalize();
   const [u0,v0,u1,v1]=LEAVES[Math.floor(rand()*LEAVES.length)];
   const half=(inner?.24:.13)+rand()*.10,w=half*(u1-u0)/(v1-v0),base=P.length/3;
   for(const [sx,sy] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
    P.push(c.x+right.x*w*sx+up.x*half*sy,c.y+right.y*w*sx+up.y*half*sy,c.z+right.z*w*sx+up.z*half*sy);
    U.push(sx<0?u0:u1,sy>0?v0:v1);N.push(n.x,n.y,n.z);
   }
   I.push(base,base+1,base+2,base,base+2,base+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setIndex(I);g.computeBoundingBox();
  const b=g.boundingBox,h=b.max.y-b.min.y;
  g.translate(-(b.max.x+b.min.x)/2,-b.min.y,-(b.max.z+b.min.z)/2);g.scale(1/h,1/h,1/h);
  return g;
 }
 // The atlas is transparent between the leaves, and those texels are white. At
 // distance the mip chain averages them into the foliage and the whole shrub
 // washes out to grey, so the gaps are repainted in the leaf colour first.
 function bleed(image){
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const x=c.getContext('2d');x.drawImage(image,0,0);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data;
  let r=0,g=0,b=0,n=0;
  for(let i=0;i<p.length;i+=4)if(p[i+3]>200){r+=p[i];g+=p[i+1];b+=p[i+2];n++}
  if(!n)return null;
  r/=n;g/=n;b/=n;
  for(let i=0;i<p.length;i+=4)if(p[i+3]<200){p[i]=r;p[i+1]=g;p[i+2]=b}
  x.putImageData(d,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;
  return t;
 }
 new RaceGLTFLoader().parseAsync(JSON.stringify(VERGE_SHRUBS),'').then(({scene:lib})=>{
  let material=null;lib.traverse(o=>{if(o.isMesh&&!material)material=o.material;});
  if(!material)return;
  // A standard material puts a sky reflection on every card seen edge-on, which
  // reads as white flecks; foliage wants a purely diffuse response.
  const bled=material.map&&bleed(material.map.image);
  material=new T.MeshLambertMaterial({map:bled||material.map,alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,color:new T.Color(.38,.57,.46)});
  // Half of every dome faces away from the sun; without a fill the shrub reads
  // as a black blob against the lit turf.
  material.emissiveMap=material.map;material.emissive=new T.Color(.32,.48,.24);material.emissiveIntensity=.15;
  scene.userData.onShrub66?.(material);
  const shapes=[shrubGeometry(4177,196,.47,.80),shrubGeometry(9203,170,.40,.92),shrubGeometry(3319,158,.54,.60)];
  shapes.forEach((geo,i)=>{for(const g of groups.values())batch(geo,material,g.bush.filter((_,j)=>j%shapes.length===i),330);});
 }).catch(err=>console.warn('Verge shrub:',err.message));
 // Tufts and shrubs are sub-pixel long before the horizon, so the batches are
 // dropped by distance rather than drawn into the fog.
 return {update(time){for(const shader of windShaders)shader.uniforms.windTime.value=time;},setDistanceScale(value){rangeScale=Math.max(.5,Math.min(1.5,Number(value)||1));},cull(camera){
  const x=camera.position.x,z=camera.position.z;
  for(const b of batches)b.mesh.visible=Math.hypot(b.cx-x,b.cz-z)-b.r<b.range*rangeScale;
 }};
}
