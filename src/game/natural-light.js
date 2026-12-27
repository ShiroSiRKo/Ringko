// Late afternoon sun. Keep the panorama azimuth, sky, canopy and both
// shadow cascades in one frame. Leave the original panorama data intact.
function trackSun(){
 const dir=new THREE.Vector3(...SKY_SUN);
 dir.y=Math.hypot(dir.x,dir.z)*.65;
 return dir.normalize();
}
// Ringko 0.36. Shader hooks for the bundled Three r160, installed before
// renderer creation. The rear camera reuses the main shadow map.
const NaturalLight=(()=>{
 const T=THREE,c=T.ShaderChunk;
 // These are the linear fog path (track only) and the directional shadow.
 // The showroom uses exponential-squared fog and the original ACES transform.
 c.fog_fragment=c.fog_fragment.replace('smoothstep( fogNear, fogFar, vFogDepth )',
  '1.0-exp(-max(vFogDepth-fogNear,0.)/fogFar*(.80+.32*smoothstep(50.,680.,vFogDepth)))');
 c.shadowmap_pars_fragment=c.shadowmap_pars_fragment.replace('return shadow;',`
  vec2 border=abs(shadowCoord.xy-.5);
  return mix(shadow,1.,smoothstep(.487,.50,max(border.x,border.y)));`);
 c.tonemapping_pars_fragment=c.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',`
  vec3 CustomToneMapping(vec3 color){
    // Preserve material separation near black, then roll cleanly into ACES.
    vec3 lin=max(color,vec3(0.));
    vec3 aces=ACESFilmicToneMapping(lin);
    vec3 toe=lin*toneMappingExposure;
    vec3 soft=toe/(toe+.62);
    vec3 mapped=mix(aces,soft,.055+.53*(1.-smoothstep(vec3(.0),vec3(.119),toe)));
    mapped+=.08*toe*exp(-6.*toe);
    float y=dot(mapped,vec3(.2126,.7152,.0722));
    return mix(vec3(y),mapped,.974)*.996+vec3(.0006,.0008,.0012);
  }`);
 function rail(m){
   m.onBeforeCompile=sh=>{
    sh.uniforms.shadeAtlas=shade;
    sh.vertexShader='attribute vec3 fold;varying vec2 panel;varying float rib;varying vec3 steelPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsteelPos=position;panel=uv;rib=fold.x;');
    sh.fragmentShader='uniform sampler2D shadeAtlas; varying vec2 panel; varying float rib; varying vec3 steelPos;\n'+sh.fragmentShader
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Reduce the steep normal discontinuity of folded sheet steel as its
      // ridges approach one pixel. Keep the actual collision/mesh profile.
      float farBeam=max(smoothstep(9.,54.,length(vViewPosition)),smoothstep(.18,.95,fwidth(rib)));
      vec3 vertical=viewMatrix[1].xyz;
      float relief=dot(normal,vertical);
      float curved=4.*rib*(1.-rib);
      normal=normalize(normal-vertical*relief*mix(.88-.40*curved,.978,farBeam));
      // Roll-formed galvanised sheet. Each panel has a lap joint and two
      // fasteners. Fade details before their diameter falls below one pixel.
      vec2 uvSteel=vec2(panel.x*3.8,panel.y);
      float dd=max(fwidth(uvSteel.x),.002);
      float overlap=1.-smoothstep(.012,.021+dd,uvSteel.x);
      float bolt=length(vec2(abs(uvSteel.x-.11)-.054,uvSteel.y-.17));
      float head=1.-smoothstep(.015,.024+dd,bolt);
      float spot=1.-smoothstep(.027,.041+dd,bolt);
      float rim=smoothstep(.25,.98,abs(uvSteel.y-.17)*5.88);
      float fastening=1.-(.55*overlap+.49*spot-.73*head)*(1.-smoothstep(.016,.085,dd));
      float weather=.80+.044*sin(dot(steelPos.xz,vec2(.73,.84)))+.035*sin(dot(steelPos.xz,vec2(2.3,-1.76)));
      diffuseColor.rgb*=weather;
    `).replace('#include <opaque_fragment>',`
      vec3 overcast=diffuseColor.rgb*vec3(.34,.375,.405);
      outgoingLight=mix(outgoingLight,overcast,.12+.38*farBeam);
      float treeShade=texture2D(shadeAtlas,(vec2(2600.,1700.)+steelPos.xz*vec2(1.,-1.))/8192.).r;
      float grime=.044*sin(dot(steelPos.xz,vec2(11.674,8.523)))+.050*sin(dot(steelPos.xz,vec2(3.1,-2.8)));
      float mud53=smoothstep(.21,1.35,.43*cos(panel.x*4.9)+.22*sin(steelPos.y*11.)+.32*cos(steelPos.x*.78+steelPos.z*.3)+.54*(1.-curved));
      // Abrasion follows the folded lip, grime settles below it.
      float along=dot(steelPos.xz,vec2(.86,-.71));
      float strike=smoothstep(.44,.96,.59*sin(along*.29)+.38*cos(steelPos.x*.72+steelPos.z*.35)+.22*sin(along*2.1));
      float scar=panel.y-.154-.019*sin(along*.52)-.004*sin(along*6.);
      float scratch=1.-smoothstep(.008,.027+fwidth(scar),abs(scar));
      float deposits=smoothstep(.10,.86,mud53+.26*(1.-curved)+.12*sin(along*21.));
      float nearby=1.-smoothstep(18.,89.,length(vViewPosition));
      outgoingLight*=1.-vec3(.33,.395,.48)*deposits*nearby;
      outgoingLight*=1.-nearby*strike*(.69*scratch+.34*(1.-smoothstep(.028,.087,abs(scar))));
      outgoingLight+=vec3(.11,.107,.098)*nearby*strike*(1.-smoothstep(.001,.006+fwidth(scar),abs(scar-.032)));
      outgoingLight*=fastening*(.76+.23*rim+grime*(1.-farBeam))*(1.-.62*treeShade);
      #include <opaque_fragment>`);
   };
 }
 function crown(m,far){
   const before=m.onBeforeCompile;
   m.customProgramCacheKey=()=>far?'forestDistant35':'forestNear35';
   m.onBeforeCompile=sh=>{
     if(far)before(sh);
     // A stable, rounded lighting normal across each spruce silhouette.
     // Derive the lateral axis from the same instance as the foliage card.
     sh.vertexShader='varying vec3 crownRight;varying float needleTone;\n'+sh.vertexShader.replace('#include <project_vertex>',far?'#include <project_vertex>':`
        crownRight=normalize(mat3(viewMatrix*modelMatrix)*instanceMatrix[0].xyz);
        needleTone=sin(dot(instanceMatrix[3].xz,vec2(.83,.237)));
        #include <project_vertex>`);
     if(far)sh.vertexShader=sh.vertexShader.replace('vec4 mvPosition=', 'crownRight=mat3(viewMatrix)*farRight;needleTone=sin(dot(instanceMatrix[3].xz,vec2(.83,.237)));vec4 mvPosition=');
     sh.fragmentShader='varying vec3 crownRight;varying float needleTone;\n'+sh.fragmentShader;
     sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       float rim=clamp((vMapUv.x-.5)*2.4,-1.,1.);
       normal=normalize(normalize(vNormal)+rim*.44*crownRight+vec3(0.,0.,.29*(1.-rim*rim)));
       // Photo alpha leaves low-luminance interiors in the spruce. Recover
       // blue sky fill beneath the canopy and light the outer crown more.
       float top=smoothstep(.05,.92,vMapUv.y);
       vec3 leaf=diffuseColor.rgb;
       float lum=dot(leaf,vec3(.22,.68,.10));
       diffuseColor.rgb=mix(leaf,vec3(lum),.18)*vec3(1.32,1.25,.90)*(.48+1.45*top)*vec3(1.+.23*needleTone,1.+.098*needleTone,1.-.13*needleTone);
       diffuseColor.rgb+=vec3(.007,.011,.012)*(.54+.57*top);
     `);
   };
 }
 // Ping-pong cube captures. Never sample a face while writing to it.
 const cockpitDetail={value:0};
 const localCube={value:null},localWeight={value:0};
 let probe=null;
 function capture(r,w,car,interior,cam,enabled,hz=30){
   if(!enabled){localWeight.value=0;return}
   if(!probe){
     const target=()=>new T.WebGLCubeRenderTarget(96,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
     const a=target(),b=target(),lens=new T.CubeCamera(.35,124,a);
     lens.coordinateSystem=r.coordinateSystem;lens.updateCoordinateSystem();
     probe={lens,front:a,back:b,face:0,at:new T.Vector3(),valid:false,next:0};
   }
   const q=probe,now=performance.now(),distance=q.at.distanceTo(car.position);
   if(distance>48){q.face=0;q.valid=false;localWeight.value=0;q.due=0;}
   if(now<(q.due||0))return;
   q.due=now+1000/Math.max(12,hz);
   if(q.valid)localWeight.value=mix(localWeight.value,.67,.24);
   if(q.face===0&&q.valid&&(distance<4||now<q.next))return;
   if(q.face===0){
     q.at.copy(car.position);q.lens.position.copy(q.at);q.lens.position.y+=1.08;q.lens.updateMatrixWorld(true);
   }
   const shadow=r.shadowMap.autoUpdate,old=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel();
   const shown=car.visible,cabin=interior.visible;
   try{
     car.visible=interior.visible=false;r.shadowMap.autoUpdate=false;
     w.sky.position.copy(q.lens.position);
     q.back.texture.generateMipmaps=q.face===5;
     r.setRenderTarget(q.back,q.face);r.clear();r.render(w.scene,q.lens.children[q.face]);
     if(++q.face===6){
       const t=q.front;q.front=q.back;q.back=t;q.valid=true;localCube.value=q.front.texture;
       q.next=now+65;q.face=0;
     }
   }finally{
     car.visible=shown;interior.visible=cabin;r.shadowMap.autoUpdate=shadow;
     w.sky.position.copy(cam.position);r.setRenderTarget(old,face,mip);
   }
 }
 function car(root){
   // Work on race instances only. Retain the wrapping and lamp shader hooks
   // because Material.clone() itself does not carry onBeforeCompile across.
   const memo=new Map(),owned=root.userData.instanceMaterials||[],cabinMats=root.userData.cabinMats||[];
   root.traverse(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
    const src=o.material;
    const sharedCabin=cabinMats.some(item=>item.material===src)||/^Body_[23]_0$|^Porsche steering wheel$/.test(o.name);
    const cabin=sharedCabin||/Interior|Cockpit_Console|Steering_Wheel|BMWMAT_Details_INT1|BMWMAT_Details_Chassis1/i.test((src.name||'')+' '+o.name);
    if(cabin&&!src.transparent){
      if(!memo.has(src)){
       const trim=src.clone();
       const before=src.onBeforeCompile,mode={value:sharedCabin?0:1},original={color:src.color.clone(),roughness:src.roughness,env:src.envMapIntensity};
       if(sharedCabin){
         trim.userData.cockpitLight=mode;
         trim.userData.originalTrim=original;
       }else{
         trim.envMapIntensity*=.46;
         trim.roughness=Math.max(.74,trim.roughness);
         trim.metalness*=.32;
         trim.color.multiply(new T.Color(.61,.636,.656));
         trim.clearcoat=Math.min(trim.clearcoat,.12);
         trim.clearcoatRoughness=Math.max(trim.clearcoatRoughness,.42);
       }
       const key=src.customProgramCacheKey();
       trim.customProgramCacheKey=()=>key+'-cabin-light36-'+(sharedCabin?'camera':'interior');
       trim.onBeforeCompile=(sh,renderer)=>{
         before.call(trim,sh,renderer);
         sh.uniforms.shadeAtlas=shade;sh.uniforms.cockpitMode=mode;
          sh.uniforms.interiorDetail=cockpitDetail;
          sh.vertexShader='varying vec3 trimLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrimLocal=position;');
         sh.fragmentShader='uniform sampler2D shadeAtlas;uniform float cockpitMode;uniform float interiorDetail;varying vec3 trimLocal;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
           // Keep the cabin lit by the current sky and sun shadow while
           // limiting open-sky bounce and mirror-like trim reflections.
           vec3 cabinWorld=cameraPosition-vViewPosition*mat3(viewMatrix);
           vec2 cabinUV=(vec2(2600.,1700.)+cabinWorld.xz*vec2(1.,-1.))/8192.;
           float canopy=texture2D(shadeAtlas,cabinUV).r;
           float skyFacing=dot(normal,normalize(viewMatrix[1].xyz));
           float skyFill=mix(.66,.97,smoothstep(-.25,.60,skyFacing))*(1.-.28*canopy);
           reflectedLight.indirectDiffuse*=mix(1.,skyFill,cockpitMode);
           reflectedLight.indirectSpecular*=mix(1.,.55,cockpitMode);
           if(interiorDetail>.5 && cockpitMode>.5){
             // A broad sky opening and edge highlights. Use the existing canopy
             // sample so shade moving over the windscreen also affects the trim.
             float sideFill=.4+.6*abs(normal.x);
             float facing=1.-max(0.,dot(normal,normalize(vViewPosition)));
             float rim=facing*facing*(.46+.54*sideFill);
             float opening=(.49+.51*skyFill)*(1.-.62*canopy);
             vec3 spill=vec3(.007,.009,.012)*opening*(.50+1.1*rim+.37*skyFacing);
             if(interiorDetail>1.5){
               vec2 panel=(trimLocal.xz+trimLocal.y*vec2(.24,.92))*315.;
               vec2 strand=vec2(panel.x+panel.y,panel.x-panel.y);
               float fine=1.-smoothstep(.26,1.02,max(fwidth(strand.x),fwidth(strand.y)));
               float thread=.5+.5*cos(strand.x*3.14)*sin(strand.y*3.14);
               float micro=fine*(thread-.5)*.23;
               reflectedLight.indirectDiffuse*=1.+micro;
               spill*=1.+micro*1.7;
             }
             reflectedLight.indirectDiffuse+=spill;
             reflectedLight.indirectSpecular*=1.18+rim*.54;
           }
           #ifdef USE_CLEARCOAT
           clearcoatSpecularIndirect*=mix(1.,.44,cockpitMode);
           #endif
         `);
       };
       owned.push(trim);memo.set(src,trim);
      }
      const trim=memo.get(src);o.material=trim;
      for(const item of cabinMats)if(item.material===src)item.material=trim;
    }else if(src.clearcoat>0){
      if(!memo.has(src)){
       const paint=src.clone();
       paint.customProgramCacheKey=()=>src.customProgramCacheKey()+'-canopy35';
       paint.onBeforeCompile=(sh,renderer)=>{
         src.onBeforeCompile.call(paint,sh,renderer);
         sh.uniforms.localCube=localCube;sh.uniforms.localWeight=localWeight;
         sh.uniforms.shadeAtlas=shade;
         sh.fragmentShader='uniform samplerCube localCube;uniform float localWeight;uniform sampler2D shadeAtlas;\n'+sh.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
           // Occlude the low-elevation sky reflection with the actual nearby
           // tree distribution, leaving the direct sun and decals intact.
           vec3 ray=normalize(reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix));
           vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
           vec2 base=vec2(2600.,1700.)+wp.xz*vec2(1.,-1.);
           vec2 dr=ray.xz*vec2(1.,-1.);
           float canopy=max(texture2D(shadeAtlas,(base+dr*14.)/8192.).r,
                             texture2D(shadeAtlas,(base+dr*25.)/8192.).r);
           canopy=max(canopy,.78*texture2D(shadeAtlas,(base+dr*45.)/8192.).r);
           float roof=texture2D(shadeAtlas,base/8192.).r;
           reflectedLight.indirectDiffuse*=vec3(.93,.96,1.)*(.89-.36*roof);
           float obscured=canopy*(1.-smoothstep(.15,.83,ray.y))*smoothstep(-.28,.03,ray.y);
           reflectedLight.indirectSpecular*=1.-.73*obscured;
           #ifdef USE_CLEARCOAT
           clearcoatSpecularIndirect*=1.-.84*obscured;
           if(localWeight>.001){
             vec3 nearField=textureCube(localCube,ray,1.1).rgb;
             float incidence=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
             float fresnel=.04+.96*pow(1.-incidence,5.);
             clearcoatSpecularIndirect=mix(clearcoatSpecularIndirect,nearField*fresnel,
                localWeight*(1.-smoothstep(.36,.85,ray.y)));
           }
           #endif
         `);
       };
       paint.clearcoat=src.userData.n24?src.clearcoat:.76;paint.clearcoatRoughness=src.userData.n24?src.clearcoatRoughness:.125;
       paint.envMapIntensity=src.userData.n24?src.envMapIntensity:.86;
       owned.push(paint);memo.set(src,paint);
      }
      o.material=memo.get(src);
    }
   });
 }
  // RG = local sky obstruction and projected distant tree shade. Built from the
 // existing survey, no extra camera. Two metres per texel for broad shade only.
 const N=4096,mask=new Uint8Array(N*N*2),cover=new T.DataTexture(mask,N,N,T.RGFormat);
 cover.magFilter=cover.minFilter=T.LinearFilter;cover.needsUpdate=true;
 const vehicle={value:new T.Vector4()}, axle={value:1.35}, shade={value:cover};
 function stamp(x,z,r,intensity,channel=0){
   const a=(x+2600)*.5-.5,b=(1700-z)*.5-.5,k=4/(r*r);
   const left=Math.max(0,Math.ceil(a-r*.5)),right=Math.min(N-1,a+r*.5);
   for(let j=Math.max(0,Math.ceil(b-r*.5));j<=Math.min(N-1,b+r*.5);j++){
     const y=(j-b)*(j-b);
     for(let i=left;i<=right;i++){
       const v=1.-((i-a)*(i-a)+y)*k;
       if(v>0){const n=(j*N+i)*2+channel;mask[n]=Math.max(mask[n],intensity*v*(channel?1:v));}
     }
   }
 }
 function canopy(x,z,h,dir){
   const reach=h*.68/dir.y;
   stamp(x,z,h*.69,191);
   stamp(x-reach*dir.x,z-reach*dir.z,h*.56,196);
   stamp(x-reach*dir.x,z-reach*dir.z,h*.39,247,1);
   stamp(x-reach*dir.x*.53,z-reach*dir.z*.53,h*.38,216,1);
 }
 function contact(m){
   const before=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-ground35';
   m.onBeforeCompile=sh=>{
    before.call(m,sh);
    Object.assign(sh.uniforms,{footprint:vehicle,halfWheelbase:axle,shadeAtlas:shade});
    sh.vertexShader='varying vec3 landPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandPoint=position;');
    sh.fragmentShader='varying vec3 landPoint;uniform vec4 footprint;uniform float halfWheelbase;uniform sampler2D shadeAtlas;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 field=texture2D(shadeAtlas,(vec2(2600.,1700.)+landPoint.xz*vec2(1.,-1.))/8192.).rg;
     float distant=1.;
     #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
       vec2 fieldEdge=abs(vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS-1].xy/vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS-1].w-.5);
       distant=smoothstep(.342,.495,max(fieldEdge.x,fieldEdge.y));
     #endif
     float occlusion=field.x+(1.-field.x)*.77*field.y*distant;
     outgoingLight*=1.-vec3(.65,.59,.465)*occlusion;
     vec2 delta=landPoint.xz-footprint.xy;
     if(dot(delta,delta)<16. && halfWheelbase>0.){
       vec2 car=abs(vec2(dot(delta,footprint.zw),dot(delta,vec2(-footprint.w,footprint.z))));
       vec2 corner=max(car-vec2(.82,halfWheelbase+.61),0.);
       float floorAO=1.-smoothstep(.04,.66,length(corner));
       float wheelAO=1.-smoothstep(.09,.48,length(car-vec2(.84,halfWheelbase)));
       outgoingLight*=(1.-.94*floorAO)*(1.-.80*wheelAO);
     }
     #include <opaque_fragment>`);
   };
 }
 function atCar(pos,sn,cs,wb,chase){
   vehicle.value.set(pos.x,pos.z,cs,sn);axle.value=chase?wb*.5:-1;
 }
 // Only small roadside detail is range limited. Keep every silhouette,
 // all track surfaces, and distant hills. Bounds include the entire batch.
 function details(scene){
   // The race scene has several thousand static cells. Bound each batch,
   // including its full radius, before culling. Keep the skyline and the
   // terrain horizon independent of small spectator and building meshes.
   const list=[];
   for(const obj of scene.children){
     if(!obj.isMesh||!obj.visible)continue;
     const terrain=obj.userData.pavement!==undefined,tree=obj.isInstancedMesh&&obj.material.alphaTest>0;
     const small=/^(wireFence|crowd|flags|paint|apron|kerb|verge|tyres|boards|seats|rail|wallPaint|fan|camper|venue|pit|stand|mLink)/.test(obj.name);
     if(!terrain&&!small&&!obj.isInstancedMesh&&!obj.userData.city)continue;
     if(tree&&!obj.castShadow)continue;
     const src=obj.isInstancedMesh?obj:obj.geometry;
     if(!src.boundingSphere)src.computeBoundingSphere();
     const {center,radius}=src.boundingSphere;
     if(radius>1200||!Number.isFinite(radius))continue;
     obj.updateMatrixWorld(true);
     const c=center.clone().applyMatrix4(obj.matrixWorld);
     // Static world cells never need to rebuild their transform per pass.
     if(!obj.isInstancedMesh||obj.name){obj.matrixAutoUpdate=false;obj.matrixWorldAutoUpdate=false}
     const range=terrain?(obj.userData.pavement?960:1510):tree?940:obj.userData.city?995:
       /^(fan|crowd|flags|venue|camper|wireFence)/.test(obj.name)?476:790;
     const fan=/^(fan\d|crowd|flagPole|flags)/.test(obj.name);
      const prop=/^venue(Gear|Service|Tyre|Hub)/.test(obj.name);
      list.push({obj,x:c.x,z:c.z,range,fan,prop,r:radius*obj.matrixWorld.getMaxScaleOnAxis(),terrain});
   }
   let lastX=1e7,lastZ=1e7,lastScale=-1,lastOptions=-1;
   return (pos,scale=1)=>{
     const crowd=gfxSettings.crowdDetail,venue=gfxSettings.venueDetail,options=3*crowd+venue;
      if(lastOptions===options&&scale===lastScale&&(pos.x-lastX)**2+(pos.z-lastZ)**2<36)return;
     lastOptions=options;lastX=pos.x;lastZ=pos.z;lastScale=scale;
     for(const b of list){
       const dx=pos.x-b.x,dz=pos.z-b.z;
       if((b.fan&&!crowd)||(b.prop&&!venue)){b.obj.visible=false;continue}
        const range=b.prop?(venue===2?470:216):b.fan?(crowd===2?385:220):b.range;
        const reach=range*(b.terrain?Math.max(.93,scale):scale)+b.r;
       b.obj.visible=dx*dx+dz*dz<reach*reach;
     }
   };
 }
 return {cockpitDetail,capture,rail,crown,car,canopy,stamp,contact,atCar,details};
})();
