const RaceModels=(()=>{
 const ids=['amg','porsche','bmw','vantage','mb111'], registry=new Map();
 // The donors ship a plain dielectric paint. Metallic paint needs the physical
 // shading model, so the maps and switches are carried across by hand rather
 // than through Material.copy, which assumes the source already has them.
 function metallicPaint(src){
  const T=THREE,m=new T.MeshPhysicalMaterial();
  for(const k of ['name','map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','emissiveIntensity','envMapIntensity','side','transparent','opacity','alphaTest','depthWrite','vertexColors','flatShading'])if(src[k]!==undefined)m[k]=src[k];
  m.color.copy(src.color);if(src.emissive)m.emissive.copy(src.emissive);if(src.normalScale)m.normalScale.copy(src.normalScale);
  return m;
 }
 function rearLens(o,index){
  const name=o.material.name||'';
  if(index===0)return /_Evo_Lights$/.test(name)&&o.name==='Object_162';
  if(index===2)return name==='BMWMAT_Lights1'&&o.name.includes('SM_RearKit');
  return name==='LED992';
 }
 function bindBrakeLens(o,amount,index){
  const source=o.material,material=source.clone(),base=source.onBeforeCompile;
  if(o.userData.centerStop)material.emissive.setScalar(0);
  const program=source.customProgramCacheKey()+'-brake-lens22-'+index;
  material.customProgramCacheKey=()=>program;
  material.onBeforeCompile=(shader,renderer)=>{
   base.call(material,shader,renderer);
   shader.uniforms.brakeLight=amount;
   if(index===1||ids[index]==='mb111'){
    shader.fragmentShader='uniform float brakeLight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(2.25,.044,.004)*brakeLight;');return;
   }
   shader.vertexShader='attribute vec3 lensCoord;varying vec3 lensP;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nlensP=lensCoord;');
   if(ids[index]==='vantage'){
    shader.fragmentShader='uniform float brakeLight;varying vec3 lensP;\n'+shader.fragmentShader
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float cluster=smoothstep(.57,.63,lensP.y)*smoothstep(1.67,1.77,lensP.z);
      totalEmissiveRadiance+=vec3(3.3,.025,.006)*cluster*brakeLight;`);
    return;
   }
   // The AMG donor uses a coloured lens atlas. The two other donors have
   // LED-shaped emissive masks. The world-facing rear clusters use native UVs.
   const sample=index===0?'texture2D(map,vMapUv).rgb':'texture2D(emissiveMap,vEmissiveMapUv).rgb';
   const threshold=index===2?'.0015,.026':'.0018,.029';
   shader.fragmentShader='uniform float brakeLight;varying vec3 lensP;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec3 lens=${sample};
     float signal=lens.r-max(lens.g,lens.b);
     ${index===2?'vec3 housing=texture2D(map,vMapUv).rgb;signal=max(signal,(housing.r-max(housing.g,housing.b))*.65);':''}
     float redMask=smoothstep(${threshold},signal);
     float rear=smoothstep(1.48,1.68,lensP.z)*(1.-smoothstep(.91,.96,lensP.y));
     float sides=smoothstep(.24,.38,abs(lensP.x));
     float lamp=redMask*rear*sides;
     ${index===1?'diffuseColor.rgb*=1.-lamp*.52;':''}
     totalEmissiveRadiance*=1.-lamp*.86;
     totalEmissiveRadiance+=vec3(.93,.0018,.0012)*lamp*brakeLight;
    `);
  };
  o.material=material;
  return material;
 }
 function loadSpecialBank(id){
   const code=id==='vantage'?'88':'111';
   if(ENGINE_BANKS[code])return Promise.resolve();
   return new Promise((resolve,reject)=>{
     const tag=document.createElement('script');
     tag.src=id+'-bank.js?v=068e';
     tag.onload=tag.onerror=()=>{
       tag.remove();
       if(ENGINE_BANKS[code])resolve();else reject(Error('Missing engine bank #'+code));
     };
     document.head.append(tag);
   });
 }

 function load(index){
  const id=ids[index];
  if(registry.has(id))return registry.get(id).promise;
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const entry={promise:(id==='mb111'||id==='vantage')?Promise.all([promise,loadSpecialBank(id)]).then(([m])=>m).catch(err=>{registry.delete(id);throw err}):promise,resolve,reject};registry.set(id,entry);
  const script=document.createElement('script');script.src='models/'+id+'.js?v=013';
  script.onerror=()=>{registry.delete(id);reject(Error('无法读取车型资源 '+id));};
  script.onload=()=>script.remove();document.head.append(script);
  return entry.promise;
 }
 function porscheSteering(part){
  // The donor combines the wheel, dash and other cabin trim in one primitive.
  // Isolate the wheel's indexed triangles in the calibrated car coordinate frame.
  const T=THREE,source=part.geometry,vertex=source.attributes.position;
  const inside=new Uint8Array(vertex.count),v=new T.Vector3();
  for(let i=0;i<vertex.count;i++){
   v.fromBufferAttribute(vertex,i).applyMatrix4(part.matrixWorld);
   inside[i]=v.x>=-.526&&v.x<=-.177&&v.y>=.674&&v.y<=.877&&v.z>=-.343&&v.z<=-.216;
  }
  const wheel=[],cabin=[],indices=source.index;
  for(let i=0;i<indices.count;i+=3){
   const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2);
   (inside[a]&&inside[b]&&inside[c]?wheel:cabin).push(a,b,c);
  }
  if(!wheel.length)return null;
  const fixed=source.clone(),moving=source.clone();
  fixed.setIndex(cabin);moving.setIndex(wheel);
  const wheelMesh=part.clone(false);wheelMesh.geometry=moving;wheelMesh.name='Porsche steering wheel';
  part.geometry=fixed;part.add(wheelMesh);
  wheelMesh.position.set(0,0,0);wheelMesh.quaternion.identity();wheelMesh.scale.setScalar(1);
  wheelMesh.updateWorldMatrix(true,false);
  return wheelMesh;
 }
 // R4 is a static assembly (+X forward, -Z left). Keep its authored materials,
 // bonnet plate and UVs out of the procedural N24 wrap used by the other cars.
 function prepareVantage(scene,car){
  const T=THREE,group=new T.Group(),basis=new T.Group();
  const byName=name=>{
   const node=scene.getObjectByName(name);
   if(!node)throw Error('GW88 R4 missing '+name);
   return node;
  };
  const part=suffix=>byName('SM_Aston_Martin_Vantage_GT3_'+suffix);
  const wheels=['Front_Wheel_70','Rear_Wheel_84','Front_Wheel2_91','Rear_Wheel2_92'].map(part);
  const discs=['Front_Break_Disc_63','Rear_Break_Disc_78','Front_Break_Disc2_93','Rear_Break_Disc2_94'].map(part);
  const calipers=['Front_Left_Caliper_68','Rear_Left_Caliper_81','Front_Right_Caliper_69','Rear_Right_Caliper_82'].map(part);
  const steering=part('Steering_Wheel_87');
  const plate=byName('GW88_R4_Bonnet_88');
  const bounds=node=>new T.Box3().setFromObject(node,true);
  const center=node=>bounds(node).getCenter(new T.Vector3());
  scene.rotation.y+=Math.PI/2;
  basis.add(scene);group.add(basis);group.updateMatrixWorld(true);
  const wb=center(wheels[1]).z-center(wheels[0]).z;
  // The rear tyres are larger. Level the two contact patches, then centre the axles.
  basis.scale.setScalar(car.wb/wb);
  basis.rotation.x=-Math.atan((bounds(wheels[0]).min.y-bounds(wheels[1]).min.y)/wb);
  group.updateMatrixWorld(true);
  basis.position.z=-(center(wheels[0]).z+center(wheels[1]).z)/2;
  basis.position.y=-(bounds(wheels[0]).min.y+bounds(wheels[1]).min.y)/2;
  group.updateMatrixWorld(true);
  for(let i=0;i<4;i++){
   const axle=new T.Group(),upright=new T.Group();
   axle.name='axle_'+i;upright.name='upright_'+i;
   axle.position.copy(center(wheels[i]));upright.position.copy(axle.position);
   group.add(axle,upright);
   axle.attach(wheels[i]);axle.attach(discs[i]);upright.attach(calipers[i]);
  }
  const hub=new T.Group();hub.name='steeringHub';group.add(hub);
  steering.getWorldPosition(hub.position);hub.attach(steering);
  // Bake the three static skinned suspension pieces at rest, so cloned race
  // instances never reference the showroom skeleton when driving far from origin.
  const skinned=[];
  scene.traverse(o=>{if(o.isSkinnedMesh)skinned.push(o)});
  for(const o of skinned){
   const geometry=o.geometry.clone(),p=geometry.attributes.position,v=new T.Vector3();
   for(let i=0;i<p.count;i++){o.getVertexPosition(i,v);p.setXYZ(i,v.x,v.y,v.z)}
   geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight');
   geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const replacement=new T.Mesh(geometry,o.material);replacement.name=o.name;
   replacement.applyMatrix4(o.matrix);o.parent.add(replacement);o.removeFromParent();
  }
  group.updateMatrixWorld(true);
  group.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(m.map)m.map.anisotropy=/Livery|Bonnet|Stickers/.test(m.name)?8:4;
   o.castShadow=!m.transparent;o.receiveShadow=true;
   if(m.transparent)m.depthWrite=false;
   if(o===plate){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1}
   if(o.name==='Object_166'){
    const p=o.geometry.attributes.position,coords=new Float32Array(p.count*3),v=new T.Vector3();
    for(let k=0;k<p.count;k++)v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).toArray(coords,k*3);
    o.geometry.setAttribute('lensCoord',new T.BufferAttribute(coords,3));o.userData.brakeLens=true;
   }
  });
  N24Tyres.apply(group,3);
  return group;
 }
// R6W is in metres, nose +Z. Attach authored wheel pivots and separate calipers.
function prepareMB111(scene,car){
 const T=THREE,group=new T.Group(),basis=new T.Group();
 function part(name){
   const node=scene.getObjectByName(name);
   if(!node)throw Error('MB111 R6W missing '+name);
   return node;
 }
 const ends=['LF','LR','RF','RR'],wheels=ends.map(k=>part('WHEEL_'+k)),susp=ends.map(k=>part('SUSP_'+k));
 const steering=part('STEER_HR'),bounds=o=>new T.Box3().setFromObject(o,true);
 const center=o=>o.getWorldPosition(new T.Vector3());
 scene.rotation.y+=Math.PI;
 basis.add(scene);group.add(basis);group.updateMatrixWorld(true);
 const mid=(a,b)=>center(wheels[a]).lerp(center(wheels[b]),.5);
 const wb=mid(1,3).z-mid(0,2).z;
 const height=i=>bounds(wheels[i]).min.y;
 basis.rotation.x=-Math.atan((height(0)+height(2)-height(1)-height(3))/(2*wb));
 basis.scale.setScalar(car.wb/wb);group.updateMatrixWorld(true);
 basis.position.z=-(mid(1,3).z+mid(0,2).z)/2;
 basis.position.y=-Math.min(...wheels.map((_,i)=>height(i)));
 group.updateMatrixWorld(true);
 for(const [i,wheel] of wheels.entries()){
   const axle=new T.Group(),upright=new T.Group();
   axle.name='axle_'+i;upright.name='upright_'+i;
   axle.position.copy(center(wheel));upright.position.copy(axle.position);
   group.add(axle,upright);axle.attach(wheel);upright.attach(susp[i]);
 }
 const hub=new T.Group();hub.name='steeringHub';group.add(hub);
 hub.position.copy(center(steering));hub.attach(steering);
 part('CINTURE_OFF').visible=false;
 group.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(m.map)m.map.anisotropy=/MB111|Decals|RIM/i.test(m.name)?8:4;
   o.castShadow=!m.transparent&&!/HD lettering/.test(m.name);o.receiveShadow=true;
   if(m.transparent)m.depthWrite=false;
   if(/MB111 HD|MB111 •/.test(m.name)){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1}
   if(o.name==='B0'||o.name==='B1'){
     o.userData.brakeLens=true;
     if(o.name==='B0')o.userData.centerStop=true;
   }
   if(o.name==='LDAY'||o.name==='F0'){
     o.userData.mbLamp=true;o.material=m.clone();o.material.emissive.setRGB(.85,.92,1.05);
   }
 });
 group.updateMatrixWorld(true);
 return group;
}


 function prepare(scene,index){
  if(ids[index]==='mb111')return prepareMB111(scene,CARS[index]);
  if(ids[index]==='vantage')return prepareVantage(scene,CARS[index]);
  const T=THREE,group=new T.Group(),basis=new T.Group();
  const names=index===1?['FL','RL','FR','RR']:['WHEEL_LF','WHEEL_LR','WHEEL_RF','WHEEL_RR'];
  scene.updateMatrixWorld(true);
  const nodes=names.map(n=>scene.getObjectByName(n));
  const centres=nodes.map(o=>new T.Box3().setFromObject(o,true).getCenter(new T.Vector3()));
  const midpoint=(a,b)=>a.clone().lerp(b,.5);
  const fore=midpoint(centres[0],centres[2]),aft=midpoint(centres[1],centres[3]);
  const z=aft.clone().sub(fore).normalize(),right=centres[2].clone().sub(centres[0]).normalize();
  const up=z.clone().cross(right).normalize(),x=up.clone().cross(z).normalize();
  const rotation=new T.Matrix4().makeBasis(x,up,z).transpose();
  const scale=CARS[index].wb/fore.distanceTo(aft);
  basis.quaternion.setFromRotationMatrix(rotation);basis.scale.setScalar(scale);
  const center=midpoint(fore,aft).applyMatrix4(rotation).multiplyScalar(-scale);
  basis.position.copy(center);basis.position.y+=.345;
  basis.add(scene);group.add(basis);group.updateMatrixWorld(true);
  for(let i=0;i<nodes.length;i++){
   const pos=centres[i].applyMatrix4(basis.matrixWorld);
   const pivot=new T.Group();pivot.name='axle_'+i;pivot.position.copy(pos);group.add(pivot);pivot.attach(nodes[i]);
  }
  const liveries=new Map();
  group.traverse(o=>{
   if(!o.isMesh)return;
   const uv=o.geometry.getAttribute('uv');
   if(uv&&!o.geometry.hasAttribute('uv1'))o.geometry.setAttribute('uv1',uv);
   o.castShadow=!o.material.transparent;o.receiveShadow=true;
   if(o.material.transparent)o.material.depthWrite=false;
   // Use car-space coordinates, including quantized meshes and their node transforms.
   const name=o.material.name||'';
   if(rearLens(o,index)){
    const p=o.geometry.attributes.position,positions=new Float32Array(p.count*3),v=new T.Vector3();
    for(let k=0;k<p.count;k++)v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).toArray(positions,k*3);
    o.geometry=o.geometry.clone();
    o.geometry.setAttribute('lensCoord',new T.BufferAttribute(positions,3));
    o.userData.brakeLens=true;
   }
   const paint=index===0?/Evo_Livery/.test(name):index===2?/car_paint/.test(name):name==='Grello992';
   const trim=index===1?o.name==='Body_2_0':index===2&&/Carbon|Details_EXT/.test(name);
   if(!paint&&!trim){N24.details(o,index);return;}
   const original=o.material,store=liveries,m=store.get(original)||metallicPaint(original),transform=o.matrixWorld.clone();store.set(original,m);
   const p=o.geometry.attributes.position,attr=new Float32Array(p.count*3),v=new T.Vector3();
   for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(transform).toArray(attr,k*3);}
   o.geometry=o.geometry.clone();o.geometry.setAttribute('carCoord',new T.BufferAttribute(attr,3));
   const normal=o.geometry.getAttribute('normal'),nData=new Float32Array(p.count*3);
   const frame=new T.Matrix3().getNormalMatrix(transform);
   for(let k=0;k<p.count;k++){v.fromBufferAttribute(normal,k).applyNormalMatrix(frame).toArray(nData,k*3);}
   o.geometry.setAttribute('paintNormal',new T.BufferAttribute(nData,3));
   // Coloured wrap under a broad clear-coat highlight.
   if(trim){
     m.onBeforeCompile=shader=>N24.paint(shader,index,true);m.customProgramCacheKey=()=>'raceWing21-'+index;
     m.roughness=.54;m.metalness=.06;m.envMapIntensity=.49;o.material=m;return;
   }
   m.roughness=index===0?.45:.49;m.metalness=index===0?.11:.04;m.envMapIntensity=.55;
   m.clearcoat=.32;m.clearcoatRoughness=.28;
   m.onBeforeCompile=shader=>N24.paint(shader,index,false);
   m.customProgramCacheKey=()=>'raceWrap20-'+index;o.material=m;
  });
  const steeringParts=[];
  basis.traverse(o=>{
   if(o.isMesh&&/steering.?wheel|STEER_Stickers/i.test(o.name+' '+o.material.name))steeringParts.push(o);
  });
  if(index===1){
   const body=basis.getObjectByName('Body_3_0'),wheel=body&&porscheSteering(body);
   if(wheel)steeringParts.push(wheel);
  }
  if(steeringParts.length){
   const hub=new T.Group();hub.name='steeringHub';
   hub.position.set(...[[-.398,.716,.215],[-.299,.706,-.168],[-.312,.751,.064]][index]);
   group.add(hub);hub.updateWorldMatrix(true,false);
   for(const part of steeringParts)hub.attach(part);
  }
  // The BMW source contains hundreds of individual screws, ducts and trim
  // pieces. Batch fixed meshes by material, keeping moving assemblies separate.
  if(index===2){
   const batches=new Map(),parts=[];
   basis.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.userData.brakeLens)parts.push(o);});
   for(const part of parts){
    const src=part.geometry,keys=Object.keys(src.attributes).sort();
    if(!src.index||src.groups.length>1||keys.some(k=>src.attributes[k].itemSize>4))continue;
    const key=part.material.uuid+' '+keys.join(' '),geometry=new T.BufferGeometry();
    for(const k of keys){
     const attr=src.attributes[k],size=attr.itemSize,array=new Float32Array(attr.count*size);
     for(let j=0;j<attr.count;j++)for(let c=0;c<size;c++)array[j*size+c]=attr[['getX','getY','getZ','getW'][c]](j);
     geometry.setAttribute(k,new T.BufferAttribute(array,size));
    }
    geometry.setIndex(src.index);geometry.applyMatrix4(part.matrixWorld);
    if(!batches.has(key))batches.set(key,{geometry:[],parts:[],material:part.material});
    const batch=batches.get(key);batch.geometry.push(geometry);batch.parts.push(part);
   }
   for(const batch of batches.values()){
    if(batch.parts.length<2)continue;
    const merged=GeometryTools.mergeGeometries(batch.geometry);
    if(!merged)continue;
    const o=new T.Mesh(merged,batch.material);o.name=batch.material.name;o.castShadow=o.receiveShadow=true;group.add(o);
    for(const part of batch.parts)part.removeFromParent();
   }
  }
  n24Surface(group,index);
  N24Tyres.apply(group,index);
  return group;
 }
 function decode(id,encoded){
  const item=registry.get(id);
  try{
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const loader=new RaceGLTFLoader().setMeshoptDecoder(RaceMeshopt);
   loader.parseAsync(bytes.buffer,'').then(async file=>{if(id!=='vantage'&&id!=='mb111')await N24.prepare(ids.indexOf(id));item.model=prepare(file.scene,ids.indexOf(id));item.resolve(item.model);}).catch(item.reject);
  }catch(e){item.reject(e);}
 }
 function instance(i){
  const car=registry.get(ids[i]).model.clone(true);
  car.userData.imported=true;car.userData.steering=car.getObjectByName('steeringHub');car.userData.windowParts=[];car.traverse(o=>{if(o.isMesh&&(/glass|windows|windshield/i.test(o.material.name)||(o.material.transparent&&o.material.opacity<.7)))car.userData.windowParts.push(o);});
  car.userData.wheels=Array.from({length:4},(_,j)=>car.getObjectByName('axle_'+j));
  for(const [j,o] of car.userData.wheels.entries()){
   o.userData.restHeight=o.position.y;
   if(ids[i]==='vantage'||ids[i]==='mb111')o.userData.upright=car.getObjectByName('upright_'+j);
  }
  const brakeLight={value:0},instanceMaterials=[],cabinMats=[];
  car.userData.brakeLight=brakeLight;
  car.userData.instanceMaterials=instanceMaterials;
  car.userData.cabinMats=cabinMats;
  car.traverse(o=>{
   if(!o.isMesh)return;
   const cabin=i===1&&(/^Body_[23]_0$/.test(o.name)||o.name==='Porsche steering wheel');
   if(!o.userData.brakeLens&&!cabin)return;
   if(o.userData.brakeLens)bindBrakeLens(o,brakeLight,i);
   else o.material=o.material.clone();
   instanceMaterials.push(o.material);
   if(cabin)cabinMats.push({material:o.material,exterior:o.material.metalness});
  });
  return car;
 }
 return {load,decode,instance};
})();
