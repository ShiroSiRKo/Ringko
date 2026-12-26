// The race sun is the only shadow-casting directional light in the venue.
// Keep the far light black and select its depth map in the first light's pass.
function installShadowCascades(world,camera,shadowResolution){
 const sun=world.sun,far=new THREE.DirectionalLight(0xffffff,0);
 world.scene.add(far,far.target);
 world.cascades=[sun,far];
 world.lightOffset.normalize().multiplyScalar(180);
 const chunk=THREE.ShaderChunk.lights_fragment_begin;
 const start=chunk.indexOf('directionalLightShadow = directionalLightShadows[ i ]');
 const end=chunk.indexOf('#endif',start);
 const read=i=>`getShadow(directionalShadowMap[${i}],directionalLightShadows[${i}].shadowMapSize,
   directionalLightShadows[${i}].shadowBias,directionalLightShadows[${i}].shadowRadius,vDirectionalShadowCoord[${i}])`;
 THREE.ShaderChunk.lights_fragment_begin=chunk.slice(0,start)+`
 // A broken cloud deck modulates only direct sunlight. Project onto the
 // same world plane for the road, cars, cockpit, forest and reflections.
 #if UNROLLED_LOOP_INDEX == 0
   vec3 sunPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec2 groundSun=sunPoint.xz-vec2(1.244,.905)*(sunPoint.y-600.);
   float cloud=sin(dot(groundSun,vec2(.011,.017)))+.67*sin(dot(groundSun,vec2(.029,-.024)))+
     .29*sin(dot(groundSun,vec2(.047,.068)))+.16*sin(dot(groundSun,vec2(.125,-.084)));
   float exposure=smoothstep(-.52,1.01,cloud);
   directLight.color*=mix(vec3(1.12,1.09,1.05),vec3(.38,.44,.53),exposure);
 #endif
 #if NUM_DIR_LIGHT_SHADOWS == 2
  #if UNROLLED_LOOP_INDEX == 0
   if(receiveShadow && directLight.visible){
    vec2 edge=abs(vDirectionalShadowCoord[0].xy*2.-1.);
    float w=smoothstep(.78,.98,max(edge.x,edge.y));
    float shade=w<1.?${read(0)}:1.;
    if(w>0.)shade=mix(shade,${read(1)},w);
    vec2 outer=abs(vDirectionalShadowCoord[1].xy*2.-1.);
    directLight.color*=mix(shade,1.,smoothstep(.88,.995,max(outer.x,outer.y)));
   }
  #endif
 #else
 ${chunk.slice(start,end)}
 #endif
 `+chunk.slice(end);
 world.setShadowQuality=resolution=>{
  resolution=Math.max(0,Math.round(Number(resolution)||0));
  if(world.shadowResolution===resolution)return;
  world.shadowResolution=resolution;
  const active=resolution>0;
  far.visible=active;
  world.cascades.forEach((light,i)=>{
   const sh=light.shadow,range=i?130:22;
   light.castShadow=active;
   const size=Math.max(512,resolution);
   if(sh.map&&(!active||sh.mapSize.x!==size)){sh.map.dispose();sh.map=null}
   sh.mapSize.set(size,size);
   sh.bias=i?-.00014:-.000026;sh.normalBias=i?.039:.007;
   Object.assign(sh.camera,{left:-range,right:range,top:range,bottom:-range,near:1,far:365});
   sh.camera.updateProjectionMatrix();
  });
 };
 world.setShadowQuality(shadowResolution);
}
function followSun(world,pos){
 const {right,up,focus}=world.lightFrame;
 for(const light of world.cascades){
  if(!light.visible)continue;
  const texel=2*light.shadow.camera.right/light.shadow.mapSize.x;
  focus.copy(pos);
  for(const axis of [right,up]){
   const q=focus.dot(axis);
   focus.addScaledVector(axis,Math.round(q/texel)*texel-q);
  }
  light.target.position.copy(focus);light.position.copy(focus).add(world.lightOffset);
 }
}
