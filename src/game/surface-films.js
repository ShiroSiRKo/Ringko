/* Tile imagery supplies the layout. Scanned materials supply detail below the
   aerial pixel scale in metres. Texture ownership is shared across terrain tiles. */
const SurfaceFilms=(()=>{
 const T=THREE,tracks=['asphalt_track','aerial_asphalt_01'],ground=['grass_ground','gravel_floor','aerial_grass_rock'];
 const loader=new T.TextureLoader(),requests=new Map(),owners=new Set();
 // Linear, mip-filtered, tiled noise. Its coordinates are metres along the
 // track or horizontal world metres, so fine rubber does not swim with the car.
 const granules=new Uint8Array(256*256);
 let seed=0x11a8c9;
 for(let i=0;i<granules.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  granules[i]=seed>>>24;
 }
 const grit=new T.DataTexture(granules,256,256,T.RedFormat);
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.generateMipmaps=true;
 grit.minFilter=T.LinearMipmapLinearFilter;grit.magFilter=T.LinearFilter;
 grit.anisotropy=4;grit.needsUpdate=true;
 // Bake individual tyre passes once. A 96 x 9 m periodic field, one byte
 // per texel. Track-specific traffic controls coverage, not this seed.
 function scuffField(){
   const W=2048,H=512,data=new Uint8Array(W*H);
   let state=0x1357abe;
   const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   for(let i=0;i<192;i++){
     const x0=Math.floor(rnd()*W),y0=rnd()*H;
     const length=32+Math.floor(465*rnd()**1.6),shift=(rnd()-.5)*length*.34;
     const bend=(rnd()-.5)*length*.37,paired=rnd()<.23;
     const darkness=(.21+.65*rnd()**2)*(paired?.88:1);
     for(let j=0;j<=(paired?1:0);j++){
       const yBase=y0+j*(86+rnd()*12),width=5.3+rnd()*5.4;
       const ribs=Array.from({length:24},()=>.49+.51*rnd());
       let pressure=.6,wander=0;
       for(let k=0;k<length;k++){
         const t=k/length,fade=Math.min(1,t*8,(1-t)*4.2);
         pressure=.92*pressure+.08*rnd();
         wander=.86*wander+(rnd()-.5)*.47;
         const y=yBase+t*shift+4*t*(1-t)*bend+wander,r=width*(.63+.54*pressure)*(.6+.4*fade);
         const ink=darkness*fade*Math.max(0,pressure*2.6-.49);
         for(let v=Math.ceil(y-r);v<y+r;v++){
           const f=(v-y)/r,ix=((x0+k)&2047)+W*(v&511);
           const cover=ink*ribs[Math.floor(11*(1+f))]*(.54+.61*rnd())*Math.min(1,4*(1-Math.abs(f)));
           data[ix]+=Math.round((255-data[ix])*Math.min(.94,cover));
         }
       }
     }
   }
   const surface=new T.DataTexture(data,W,H,T.RedFormat);
   surface.wrapS=surface.wrapT=T.RepeatWrapping;
   surface.minFilter=T.LinearMipmapLinearFilter;surface.magFilter=T.LinearFilter;
   surface.generateMipmaps=true;surface.anisotropy=4;surface.needsUpdate=true;
   return surface;
 }
 const scuffs=scuffField();
 const imprint=loader.load(ROAD_IMPRINT);imprint.anisotropy=8;
 const wall='concrete_wall_006',slots=['color','normal','rough'];
 const solid=new T.DataTexture(new Uint8Array([180,180,180,255]),1,1);
 solid.needsUpdate=true;
 let mode='',wanted='',loading=false,live=new Map();
 const survey=loader.load(VERGE_MASK);survey.colorSpace=T.NoColorSpace;
 const uniforms={strength:{value:0},vergeMask:{value:survey},vergeBounds:{value:new T.Vector4(...VERGE_BOUNDS)},apronMap:{value:solid},landColour:{value:solid},landDetail:{value:solid}};
 uniforms.edgeMask={value:solid};
 uniforms.edgeBounds={value:new T.Vector4(0,0,1,1)};
 ground.forEach((_,i)=>slots.forEach(slot=>uniforms[slot+i]={value:solid}));
 function accept(id,uri){const fn=requests.get(id);if(fn){requests.delete(id);fn(uri);}}
 function request(id){
  return new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.async=true;s.src='materials/'+id+'.js';
   requests.set(id,uri=>loader.load(uri,tex=>{
    tex.colorSpace=id.includes('_color_')?T.SRGBColorSpace:T.NoColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;resolve(tex);
   },undefined,reject));s.onload=()=>s.remove();s.onerror=()=>{requests.delete(id);s.remove();reject(Error(id));};document.head.append(s);
  });
 }
 function apply(o){
  const set=live.get(o.name);if(!set)return;
  const mat=o.mat;mat.map=set[0];mat.normalMap=set[1];mat.roughnessMap=set[2];mat.needsUpdate=true;
 }
 async function quality(value){
  wanted=value==='high'?'full':'medium';
  if(loading||wanted===mode)return;loading=true;
  while(wanted!==mode){
   const next=wanted,nextMaps=new Map();
   try{
   // Two families in flight keep the 4K decode peak below a single large burst.
   const names=[...tracks,...ground,wall,'landscape'];
   for(let i=0;i<names.length;i+=2){
    await Promise.all(names.slice(i,i+2).map(async name=>{
     nextMaps.set(name,await Promise.all((name==='landscape'?['color','detail']:slots).map(slot=>request(name+'_'+slot+'_'+next))));
    }));
    if(wanted!==next)break;
   }
   if(wanted!==next){for(const set of nextMaps.values())set.forEach(t=>t.dispose());continue;}
   const old=live;live=nextMaps;mode=next;owners.forEach(apply);
   ground.forEach((name,i)=>slots.forEach((slot,j)=>uniforms[slot+i].value=live.get(name)[j]));
   uniforms.apronMap.value=live.get(tracks[1])[0];[uniforms.landColour.value,uniforms.landDetail.value]=live.get('landscape');uniforms.strength.value=1;for(const set of old.values())set.forEach(t=>t.dispose());
  }catch(err){for(const set of nextMaps.values())set.forEach(t=>t.dispose());console.warn('Surface texture:',err.message);break;}
  }
  loading=false;
 }
 function runoff(kind){
  const grid=kind===2;
  const material=new T.MeshStandardMaterial({color:grid?0x96958b:kind===3?0xada191:0x347b67,roughness:.96,envMapIntensity:.16,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 runoffMetres;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrunoffMetres=uv;');
   shader.fragmentShader='varying vec2 runoffMetres;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=runoffMetres;vec2 coarse=floor(p*49.);
    float grain=fract(sin(dot(coarse,vec2(18.271,43.553)))*4375.18);
    float grainAmount=1.-smoothstep(.35,1.25,max(fwidth(p.x),fwidth(p.y))*49.);
    float stain=.87+.10*sin(p.x*.89+p.y*3.2)+.06*cos(p.x*2.56);
    diffuseColor.rgb*=(stain+(grain-.5)*.27*grainAmount);
    float rubberFilm=.5+.27*sin(p.x*.13+p.y*3.2)+.20*sin(p.x*.031-p.y*8.);
    diffuseColor.rgb*=.99-.09*rubberFilm;
    ${grid?`vec2 block=p*vec2(4.7,4.7);
    block.x+=.5*mod(floor(block.y),2.);
    vec2 tile=abs(fract(block)-.5);
    float aa=clamp(max(fwidth(block.x),fwidth(block.y)),.009,.35);
    float opening=max(tile.x,tile.y);
    float pocket=(1.-smoothstep(.267-aa,.267+aa,opening))*(1.-smoothstep(.24,.75,aa));
    float joint=smoothstep(.475-aa,.49+aa,max(tile.x,tile.y))*.27;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.046,.022),pocket*.82)*(1.-joint);`:''}
   `);
  };material.customProgramCacheKey=()=>['','greenRunoff','openPaving','plainRunoff'][kind];
  return material;
 }
 function pavement(type,fallback){
  const mat=new T.MeshStandardMaterial({map:fallback,roughness:.88,metalness:0,
    color:type===1?0xc3c6c8:0xb8bcbe,normalScale:new T.Vector2(.42,.42),envMapIntensity:.50,side:T.DoubleSide});
  if(type===1){
   mat.color.set(0xffffff);
   mat.onBeforeCompile=shader=>{
    shader.uniforms.imprintMap={value:imprint};shader.uniforms.scuffMap={value:scuffs};
    shader.uniforms.sunRoad={value:trackSun()};shader.uniforms.gritMap={value:grit};
    shader.vertexShader='attribute vec4 brakePass;varying vec4 skid;attribute vec4 traffic;varying vec4 edgeTraffic;attribute vec2 roadMetres;varying vec2 roadPos;attribute float roadOffset; attribute vec2 rubberLine; varying vec2 wear; varying float roadAcross; varying vec2 asphaltWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskid=brakePass;edgeTraffic=traffic;roadPos=roadMetres;wear=rubberLine;roadAcross=roadOffset;asphaltWorld=position.xz;');
    shader.fragmentShader='varying vec4 skid;varying vec4 edgeTraffic;uniform sampler2D gritMap;uniform vec3 sunRoad;uniform sampler2D imprintMap;uniform sampler2D scuffMap;varying vec2 roadPos;varying vec2 wear; varying float roadAcross; varying vec2 asphaltWorld;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     vec3 second=texture2D(map,mat2(.80,.60,-.60,.80)*vMapUv*.43+vec2(.37,.21)).rgb;
     vec3 grain=mix(diffuseColor.rgb,second,.33);
     float luminance=dot(grain,vec3(.2126,.7152,.0722));
     float across=roadAcross-wear.x;
     float drift=texture2D(gritMap,vec2(roadPos.x*.00018,.76)).r-.5;
     float bed=exp(-across*across/.19);
     float lane=(abs(across+.069*drift)-.144)/.16;
     float tracks=exp(-lane*lane);
     float rubber=(.69*bed+.24*tracks)*wear.y;
     diffuseColor.rgb=(vec3(luminance)*.85+grain*.15)*vec3(1.82,1.98,2.17)*(1.-.65*rubber);
     float row=mod(roadPos.x,25378.)*4.;
     vec2 atlasUV=vec2((floor(row/4092.)*144.+71.5+clamp(roadPos.y,-14.,14.)*5.)/3744.,1.-(2.5+mod(row,4092.))/4096.);
     // The atlas contains filtered wear and locally verified lettering in
     // separate channels. The original aerial brightness never reaches the asphalt.
     vec2 record=texture2D(imprintMap,atlasUV).rg;
     float visible=(1.-smoothstep(.83,1.02,abs(roadAcross)))*smoothstep(25.,70.,roadPos.x)*(1.-smoothstep(25300.,25370.,roadPos.x));
     diffuseColor.rgb*=1.+visible*clamp((record.r-.502)*1.08,-.22,.075);
     diffuseColor.rgb+=vec3(.19,.185,.167)*record.g*visible;
     // Broad, stationary aggregate variations, filtered with the existing scan.
     float patchValue=texture2D(map,asphaltWorld*.023+vec2(.3,.13)).g;
     float edgeDust=smoothstep(.68,.99,abs(roadAcross));
     float stone=clamp((patchValue-.033)*5.,-.14,.18);
     diffuseColor.rgb*=1.+stone+.10*edgeDust;
     // Sky at grazing angles, with the strongest sheen on polished rubber.

     vec3 sight=normalize(vViewPosition*mat3(viewMatrix));
     float horizon=1.-clamp(abs(sight.y),0.,1.);
     float backlit=pow(max(0.,dot(-sight,normalize(vec3(sunRoad.x,.001,sunRoad.z)))),6.);
     float distRoad=length(vViewPosition);
     // Vary aggregate and repair strips in track coordinates. Fade subpixel seams.
     float aggregate=texture2D(map,vec2(roadPos.x*.069,roadPos.y*.23)).r;
     float fleck=clamp((aggregate-.034)*4.2,-.085,.135);
     float seamDist=abs(roadPos.y+.83+.085*sin(roadPos.x*.032)+.22*sin(roadPos.x*.005));
     float seamAA=max(.012,fwidth(seamDist)*.66);
     float seal=(1.-smoothstep(.016,.016+seamAA,seamDist))*min(1.,.024/seamAA);
     float repair=smoothstep(.51,.86,sin(roadPos.x*.053)+.34*sin(roadPos.x*.37))*(1.-smoothstep(.95,1.03,seamDist));
     float edgeWear=visible*(1.-smoothstep(38.,160.,distRoad));
     diffuseColor.rgb*=1.+fleck*(1.-smoothstep(12.,77.,distRoad))-
       edgeWear*(.13*repair+.31*seal*smoothstep(-.6,.1,sin(roadPos.x*.018)))+.08*edgeDust;
     // Vary the compound build-up across the racing line. The two contact
     // bands spread with distance from the apex. Sealant follows the paving.
     float bandNoise=texture2D(gritMap,roadPos*vec2(.43,1.7)/256.).r-.5;
     float coarse=texture2D(gritMap,asphaltWorld*.0039).r-.5;
     float cracks=texture2D(gritMap,asphaltWorld*.026).r-.5;
     float shoulder=smoothstep(.64,.98,abs(roadAcross)+coarse*.096);
     float driving=1.-smoothstep(.09,.51,abs(across+drift*.067+bandNoise*.055));
     float laydown=clamp((.21+.70*wear.y)*driving+tracks*.24,0.,1.);
     float dust=texture2D(gritMap,asphaltWorld*.18).r;
     vec2 activity=roadAcross<0.?edgeTraffic.xy:edgeTraffic.zw;
     float marbles=smoothstep(.79,.94,dust)*shoulder*(.04+activity.r);
     float patina=(.24*coarse+.21*cracks+clamp((luminance-.04)*4.,-.20,.26));
     // Two incommensurate passes break up repetitions. Anchor the long
     // run to the racing line and the shorter arcs to pavement metres.
     vec2 laneUV=vec2(roadPos.x/96.,across*.615+drift*.021);
     float scrub=texture2D(scuffMap,laneUV).r;
     float braking=texture2D(scuffMap,vec2(roadPos.x*.01379,-roadPos.y*.114+drift*.033)).r;
     float smears=(.72*scrub+.89*braking)*(.18+.84*laydown);
     // Occasional partial lock-ups, with different pressure on each wheel.
     float dx=roadPos.y-(skid.x*255.-128.)/14.+.039*cracks;
     float radius=.083+.114*skid.w+.038*bandNoise;
     float fringe=min(.29,.043+fwidth(dx)*.63);
     float wheel=(1.-smoothstep(radius,radius+fringe,abs(abs(dx)-.845)))*(dx<0.?skid.y:skid.z);
     float drag=wheel*clamp(.46+.27*coarse+.25*cracks+.31*(dust-.5)+.46*scrub,.04,.79);
     float cut=abs(roadPos.y+1.96+.023*coarse+.009*cracks);
     float joint=(1.-smoothstep(.012,.024+fwidth(cut),cut))*min(1.,.035/max(.001,fwidth(cut)));
     float closeup=1.-smoothstep(22.,118.,distRoad);
     float irregular=smoothstep(-.51,.54,bandNoise+.35*sin(roadPos.x*.257));
     diffuseColor.rgb*=vec3(.91,.97,1.)*(1.-.24*laydown+.09*bandNoise-closeup*min(.69,smears*1.27+drag)+
        closeup*(patina-.6*marbles-.50*joint*irregular)-.14*shoulder);
     diffuseColor.rgb=max(vec3(.007),diffuseColor.rgb);
     // Only deposit loose material near paths the cars actually visit.
     float fines=texture2D(gritMap,asphaltWorld*.066).r;
     float acrossEdge=abs(roadAcross)+.08*coarse+.06*cracks;
     float lip=smoothstep(.73,1.02,acrossEdge)*closeup;
     float plume=lip*activity.g*(.59+.29*bandNoise+.53*coarse+.44*(fines-.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.186,.134,.085),clamp(plume,0.,.64));
     diffuseColor.rgb+=vec3(.111,.08,.045)*activity.g*lip*smoothstep(.74,.99,fines);
     float pickedUp=activity.r*smoothstep(.66,.95,acrossEdge)*closeup;
     diffuseColor.rgb*=1.-pickedUp*clamp(.18+.62*braking+.69*smoothstep(.72,.94,dust),0.,.83);
     diffuseColor.rgb+=mix(vec3(.009,.014,.021),vec3(.070,.057,.043),backlit)*pow(horizon,5.5)*(1.+.38*rubber);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Small, filtered undulations in the reflected sky, fixed to the track.
      vec2 slope52=vec2(sin(asphaltWorld.x*1.61+asphaltWorld.y*.84)+cracks*.92,
        cos(asphaltWorld.y*2.26-asphaltWorld.x*.42)+coarse*.89);
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope52.x,0.,slope52.y)*.005*closeup);`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+.06-.21*rubber-.105*laydown-.052*drag*closeup+.15*bandNoise+.065*edgeDust+.085*plume-.12*repair*edgeWear+.25*fleck,.425,.96);");
   };
  }
  const o={name:tracks[type-1],mat};owners.add(o);apply(o);return mat;
 }
 function concrete(){
  const mat=new T.MeshStandardMaterial({color:0xd4d2c9,roughness:1,envMapIntensity:.25,normalScale:new T.Vector2(.22,.22),side:T.DoubleSide});
  mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float cement=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(cement),.64)*1.34+vec3(.078,.08,.08);`);};
  const o={name:wall,mat};owners.add(o);apply(o);return mat;
 }
 // The strip mask follows surveyed road station and leaves the existing terrain
 // mesh and vegetation in place. It reuses the scanned grass and gravel sets.
 // Reuse the unused blue channel in the edge mask for worn spectator
 // paths and service yards. Points are in renderer X,Z (Z reversed).
 let stampGround=()=>{};
 function site(points,paved=false){stampGround(points,paved)}
 function correctVerges(course){
  if(uniforms.edgeMask.value!==solid)return;
  const {road}=course,{grass,gravel}=course.vergeMaterials();
  const points=road.pts;
  const [gx,gz,gw,gh]=GP_GROUND_BOUNDS;
  const x0=Math.min(gx-2,Math.min(...points.map(p=>p.x))-40),x1=Math.max(gx+gw+2,Math.max(...points.map(p=>p.x))+40);
  const z0=Math.min(gz-2,Math.min(...points.map(p=>p.z))-40),z1=Math.max(gz+gh+2,Math.max(...points.map(p=>p.z))+40);
  const dx=x1-x0,dz=z1-z0,canvas=document.createElement('canvas');
  canvas.width=4096;canvas.height=4096;
  const ctx=canvas.getContext('2d');
  function strip([side,a,b,extent],sand){
   const count=Math.ceil((b-a)/4);
   const inside=[],outside=[];
   for(let i=0;i<=count;i++){
    const s=a+(b-a)*i/count,p=road.at(s);
    const edge=(d)=>[(p.x+p.tz*d-x0)/dx*canvas.width,(p.z-p.tx*d-z0)/dz*canvas.height];
    const rail=course.limits(p,s,false,side);
    inside.push(edge(side*(p.w-.34)));
    outside.push(edge(side*Math.min(p.w+extent,rail+(sand?.32:1.45))));
   }
   ctx.beginPath();ctx.moveTo(...inside[0]);
   for(let i=1;i<inside.length;i++)ctx.lineTo(...inside[i]);
   for(let i=outside.length-1;i>=0;i--)ctx.lineTo(...outside[i]);
   ctx.closePath();ctx.fill();
  }
  const soil=[new Path2D(),new Path2D()],sx=canvas.width/dx,sz=canvas.height/dz;
  course.gpGround.eachRun((x,z,length,kind)=>soil[kind-2].rect((x-x0)*sx,(z-z0)*sz,length*sx,sz));
  ctx.fillStyle='#ff0000';ctx.fill(soil[0]);
  ctx.fillStyle='#00ff00';ctx.fill(soil[1]);
  ctx.fillStyle='#ff0000';for(const span of grass)strip(span,false);
  ctx.fillStyle='#00ff00';for(const span of gravel)strip(span,true);
  stampGround=(points,paved)=>{
    ctx.save();ctx.globalCompositeOperation='lighten';
    ctx.fillStyle=paved?'#0000ff':'#00006b';ctx.beginPath();
    for(const [x,z] of points)ctx.lineTo((x-x0)*sx,(-z-z0)*sz);
    ctx.closePath();ctx.fill();ctx.restore();
  };
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.NoColorSpace;texture.anisotropy=4;
  uniforms.edgeMask.value=texture;
  uniforms.edgeBounds.value.set(x0,z0,dx,dz);
 }
 function terrain(map){
  const mat=new T.MeshStandardMaterial({map,color:0xe3e2db,roughness:.97,envMapIntensity:.20,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='varying vec3 groundWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundWorld=(modelMatrix*vec4(position,1.)).xyz;');
   const declarations=ground.map((_,i)=>slots.map(slot=>'uniform sampler2D '+slot+i+';').join('\n')).join('\n');
   shader.fragmentShader='varying vec3 groundWorld;uniform float strength;uniform sampler2D vergeMask;uniform vec4 vergeBounds;uniform sampler2D apronMap;uniform sampler2D landColour;uniform sampler2D landDetail;uniform sampler2D edgeMask;uniform vec4 edgeBounds;\n'+`
   vec3 biome(sampler2D atlas,vec2 uv,vec2 corner){
    vec2 coord=(corner+.002+fract(uv)*.996)*.5;
    #if __VERSION__ >= 300
    return textureGrad(atlas,coord,dFdx(uv)*.498,dFdy(uv)*.498).rgb;
    #else
    return texture2D(atlas,coord).rgb;
    #endif
   }
   `+declarations+'\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 aerial=diffuseColor.rgb;
    float green=smoothstep(.005,.055,aerial.g-min(aerial.r,aerial.b))*smoothstep(-.012,.030,aerial.g-aerial.b);
    float gravel=smoothstep(.006,.063,aerial.r-aerial.b)*(1.-green);
    vec3 guessed=vec3(green,gravel,(1.-green)*(1.-gravel));
    guessed/=max(.001,dot(guessed,vec3(1.)));
    vec2 worldXZ=groundWorld.xz;
    vec2 lookup=(vec2(worldXZ.x,-worldXZ.y)-vergeBounds.xy)/vergeBounds.zw;
    vec4 mapped=texture2D(vergeMask,lookup);vec3 survey=mapped.rgb;
    vec2 correction=(vec2(worldXZ.x,-worldXZ.y)-edgeBounds.xy)/edgeBounds.zw;
    vec4 edge=texture2D(edgeMask,vec2(correction.x,1.-correction.y));
    vec2 coverage=smoothstep(vec2(0.),vec2(.002),correction)*(1.-smoothstep(vec2(.998),vec2(1.),correction));
    float strengthRGB=clamp(edge.r+edge.g,0.,1.);
    float footfall=edge.b*edge.a*coverage.x*coverage.y;
    float changed=smoothstep(.08,.82,strengthRGB*edge.a)*coverage.x*coverage.y;
    survey=mix(survey,vec3(edge.rg/max(.001,edge.r+edge.g),0.),changed);
    vec2 gp=(vec2(worldXZ.x,-worldXZ.y)-vec2(-1000.,-1360.))/vec2(1520.,1980.);
    float inner=smoothstep(0.,.004,min(min(gp.x,gp.y),min(1.-gp.x,1.-gp.y)));
    float verified=smoothstep(.25,.72,dot(survey,vec3(1.)))*inner;
    float wooded=smoothstep(.515,.91,mapped.a)*(1.-verified*(survey.g+survey.b)*.96)*(1.-changed);
    float confidence=clamp(dot(survey,vec3(1.)),0.,1.);
    vec3 weights=guessed*(1.-confidence)+vec3(survey.r,survey.g,0.);
    // Bare soil reads as barren next to the track; the Eifel verge is grass
    // almost everywhere, so most of the soil class is handed back to grass.
    weights.x+=weights.z*.72;weights.z*=.28;
    float paved=survey.b;
    float range=length(groundWorld-cameraPosition);
    float detail=strength;
    vec2 grassUV=worldXZ/1.38,gravelUV=worldXZ/1.65,soilUV=worldXZ/2.95;
    vec3 biomeN=vec3(.5,.5,.90);float biomeAmount=0.;
    if(detail>.001){
    vec3 blades=texture2D(color0,grassUV).rgb,pebbles=texture2D(color1,gravelUV).rgb,soil=texture2D(color2,soilUV).rgb;
    vec3 paving=texture2D(apronMap,worldXZ/4.2).rgb;
    vec3 grassTone=vec3(.61,.91,.71),gravelTone=vec3(.97,.98,.94);
    float macro=dot(aerial,vec3(.2126,.7152,.0722));
    float variation=mix(mix(.42,1.15,smoothstep(.012,.24,macro)),mix(.94,1.13,edge.g),changed*.74);
    vec3 nearColour=(blades*grassTone*weights.x+pebbles*gravelTone*weights.y+soil*vec3(.76,1.04,1.1)*weights.z+paving*paved)*variation;
    float plantMix=.5+.24*sin(worldXZ.x*.083+worldXZ.y*.061)+.23*sin(worldXZ.x*.214-worldXZ.y*.125);
    vec2 uvLeaf=mat2(.85,.526,-.526,.85)*worldXZ/2.35;vec2 upper=gravel>0.5||survey.g>.4?vec2(1.,1.):vec2(0.,1.);
    float loose=clamp(weights.x*(.25+.40*plantMix)+weights.y*.79,0.,1.);
    biomeAmount=clamp(wooded*.93+(1.-wooded)*loose,0.,1.);
    vec3 overlay=vec3(0.);
    if(biomeAmount>.01){
     vec3 field=biome(landColour,worldXZ/2.75,upper),fieldN=biome(landDetail,worldXZ/2.75,upper);
     if(wooded>.01){
      float leaf=smoothstep(.30,.77,plantMix);vec3 floorC=biome(landColour,uvLeaf,vec2(0.,0.)),leafC=biome(landColour,uvLeaf,vec2(1.,0.));
      vec3 floorN=biome(landDetail,uvLeaf,vec2(0.,0.)),leafN=biome(landDetail,uvLeaf,vec2(1.,0.));
      field=mix(field,mix(floorC,leafC,leaf),wooded);fieldN=mix(fieldN,mix(floorN,leafN,leaf),wooded);
     }
     overlay=field*(.75+.31*variation);biomeN=fieldN;
    }
    nearColour=mix(nearColour,overlay,biomeAmount*(1.-verified*.72));
    vec3 cleanGravel=pebbles*vec3(1.29,1.20,1.07);
    vec3 apron=paving*vec3(.93,.96,.98);
    nearColour=mix(nearColour,cleanGravel,max(verified,changed)*survey.g*.74);
    nearColour=mix(nearColour,apron,verified*paved*.72);
    float patchTone=clamp((macro-.16)*.75,-.14,.14)+.11*(plantMix-.5);
    nearColour*=1.+weights.x*(patchTone-.117+.092*sin(dot(worldXZ,vec2(.38,.49)))+.085*sin(dot(worldXZ,vec2(-.75,.52))));
    // Uneven cut, darker wet ground and exposed yellow tips. Use existing
    // samplers to stay within the 16 texture-unit budget.
    float turfPatch=texture2D(color0,worldXZ*.021).g;
    float tufts=texture2D(color0,worldXZ*.28).g;
    float stems=texture2D(color0,worldXZ*1.82).g;
    float damp=clamp((turfPatch-.12)*4.,-.48,.39);
    float bladesTone=clamp((tufts+stems-.24)*1.9,-.32,.39);
    float turf=clamp(weights.x*(1.-wooded*.62),0.,1.);
    nearColour*=mix(vec3(1.),vec3(.79,.90,.80)*(1.+damp+bladesTone),turf);
    nearColour+=vec3(.069,.047,.009)*turf*smoothstep(.15,.30,tufts+turfPatch*.35);
    // Natural cross-contamination at material boundaries.
    float joining=clamp(1.-max(max(weights.x,weights.y),max(weights.z,paved)),0.,.5);
    float mottled=smoothstep(-.21,.34,bladesTone*.81+damp*.56+.39*(plantMix-.5));
    float ecotone=(1.-smoothstep(18.,84.,range))*(.073+1.18*joining)*mottled;
    vec3 debris=mix(soil*vec3(.75,.67,.55),pebbles*vec3(.57,.51,.42),.36+.39*plantMix);
    nearColour=mix(nearColour,debris,ecotone*(1.-wooded));
    // Worn paths around canopies, yard aprons and broad grading passes
    // in the gravel. These are albedo changes on the actual terrain mesh.
    float disturbed=footfall*(.94+.17*mottled+.11*damp);
    float path=smoothstep(.055,.4,disturbed);
    float hard=smoothstep(.5,.91,disturbed);
    vec3 trail=mix(blades*vec3(.86,.78,.36),soil*vec3(.82,.83,.68),.36+.42*mottled);
    nearColour=mix(nearColour,trail,path*.72*turf);
    nearColour=mix(nearColour,paving*vec3(1.08,1.11,1.13)*(.87+.19*plantMix),hard);
    float scrape=dot(worldXZ,vec2(.79,.61))+.64*sin(dot(worldXZ,vec2(.14,-.09)));
    float comb=sin(scrape*19.)*(1.-smoothstep(.055,.28,fwidth(scrape)));
    float rake=sin(scrape*1.07+.41*plantMix);
    nearColour*=1.+weights.y*((.031*comb+.037*rake)*mottled+.42*damp+.39*bladesTone)*(1.-hard);
    diffuseColor.rgb=mix(aerial,nearColour,detail*max(changed,mix(.73,.97,max(confidence,wooded))));
    }
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    // The loose-soil roughness is nearly uniform. Sharing a constant leaves
    // one sampler for the correction mask on 16-texture-unit GPUs.
    // Use the blade albedo for roughness variation to fit a second shadow map.
    if(detail>.001){float microR=dot(weights,vec3(.95-.14*texture2D(color0,grassUV).g,0.90,0.87));
    roughnessFactor=mix(roughnessFactor,clamp(mix(microR+paved*.87,biomeN.b,biomeAmount),.62,.99),detail);}`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(detail>.001){vec2 nxy=vec2(.5)*paved+weights.x*texture2D(normal0,grassUV).rg+weights.y*texture2D(normal1,gravelUV).rg+weights.z*texture2D(normal2,soilUV).rg;
    nxy=mix(nxy,biomeN.rg,biomeAmount);normal=normalize(normal+mat3(viewMatrix)*vec3(nxy.x*2.-1.,0.,nxy.y*2.-1.)*.41*detail*(1.-.8*smoothstep(12.,65.,range)));}`);
  };return mat;
 }
 return {scuffs,site,accept,quality,pavement,runoff,terrain,concrete,correctVerges,ready:()=>!!mode&&mode===wanted&&!loading};
})();

