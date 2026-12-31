// Offline post-processing for WebGL2 with hardware MSAA and post-tonemap sRGB FXAA.
// Falls back cleanly to the regular renderer when floating-point targets are unavailable.
class RingkoPostFX {
 constructor(renderer){
  this.renderer=renderer;this.T=THREE;this.enabled=!!renderer.capabilities.isWebGL2;
  this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);this.quad.frustumCulled=false;this.scene.add(this.quad);
  this.halfFloat=this.enabled&&renderer.extensions.has('EXT_color_buffer_float');
  this.enabled=this.halfFloat;this.type=this.halfFloat?THREE.HalfFloatType:THREE.UnsignedByteType;
  this.maxSamples=this.enabled?Math.min(4,renderer.capabilities.maxSamples||0):0;
  this.samples=0;this.msaaDepthBroken=false;this.checkedMsaa=false;
  this.target=null;this.ldr=null;this.levels=[];this.width=0;this.height=0;this.hasDepth=false;this.hasLdr=false;this.failed=false;
  this.bright=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tDiffuse:{value:null},texel:{value:new THREE.Vector2(1,1)},threshold:{value:1.05}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;uniform float threshold;varying vec2 vUv;
    void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*.40;
      c+=(texture2D(tDiffuse,vUv+vec2(texel.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(texel.x,0.)).rgb+
          texture2D(tDiffuse,vUv+vec2(0.,texel.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,texel.y)).rgb)*.15;
      float y=max(max(c.r,c.g),c.b);float k=smoothstep(threshold,threshold+.65,y)*min(.95,max(y-threshold,0.)/max(y,.0001));
      gl_FragColor=vec4(min(c*k,vec3(5.)),1.);}`});
  this.down=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tDiffuse:{value:null},texel:{value:new THREE.Vector2(1,1)}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;varying vec2 vUv;void main(){
    vec2 d=texel;vec3 c=texture2D(tDiffuse,vUv+vec2(-d.x,-d.y)).rgb+
    texture2D(tDiffuse,vUv+vec2(d.x,-d.y)).rgb+texture2D(tDiffuse,vUv+vec2(-d.x,d.y)).rgb+
    texture2D(tDiffuse,vUv+vec2(d.x,d.y)).rgb;gl_FragColor=vec4(c*.25,1.);}`});
  this.blur=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tDiffuse:{value:null},direction:{value:new THREE.Vector2(1,0)},texel:{value:new THREE.Vector2(1,1)}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 direction;uniform vec2 texel;varying vec2 vUv;
    void main(){vec2 d=direction*texel;vec3 c=texture2D(tDiffuse,vUv).rgb*.227027;
    c+=(texture2D(tDiffuse,vUv+d*1.384615).rgb+texture2D(tDiffuse,vUv-d*1.384615).rgb)*.316216;
    c+=(texture2D(tDiffuse,vUv+d*3.230769).rgb+texture2D(tDiffuse,vUv-d*3.230769).rgb)*.070270;
    gl_FragColor=vec4(c,1.);}`});
  // Pass 1: Bloom + SSAO + Tone mapping + sRGB encoding
  this.grade=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tDiffuse:{value:null},tDepth:{value:null},bloom0:{value:null},bloom1:{value:null},bloom2:{value:null},
    resolution:{value:new THREE.Vector2(1,1)},cameraNear:{value:.1},cameraFar:{value:24000},
    toneMappingExposure:{value:1},glass:{value:0},sunEye:{value:new THREE.Vector3()},frustum:{value:new THREE.Vector2()},bloomGain:{value:.1},ssao:{value:0},encodeSrgb:{value:0}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:THREE.ShaderChunk.tonemapping_pars_fragment+'\n'+`uniform float glass;uniform vec3 sunEye;uniform vec2 frustum;uniform sampler2D tDiffuse,tDepth,bloom0,bloom1,bloom2;uniform vec2 resolution;
    uniform float cameraNear,cameraFar,bloomGain,ssao,encodeSrgb;varying vec2 vUv;
    float viewDepth(float d){return cameraNear*cameraFar/(cameraFar-d*(cameraFar-cameraNear));}
    void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
      if(bloomGain>0.0005){
       vec3 bloom=texture2D(bloom0,vUv).rgb*.62+texture2D(bloom1,vUv).rgb*.27+texture2D(bloom2,vUv).rgb*.11;
       c+=bloom*bloomGain;
      }
      float d=texture2D(tDepth,vUv).x;
      if(ssao>0.001&&d<.9999){float z=viewDepth(d),occ=0.;vec2 px=clamp(.032*resolution.y/z,1.5,12.)/resolution;
       for(int i=0;i<8;i++){float a=float(i)*2.399963;vec2 o=vec2(cos(a),sin(a))*px*(.44+float(i)*.158);
        float sd=texture2D(tDepth,vUv+o).x;float sz=viewDepth(sd);
        float diff=z-sz;
        occ+=smoothstep(.005+.001*z,.045+.003*z,diff)*(1.-smoothstep(.14,.55,diff));}
       c*=1.-min(.27,occ*.049*ssao)*(1.-smoothstep(44.,96.,z));}
      if(glass>.001 && viewDepth(d)>1.8){
        vec2 xy=vUv*2.-1.;
        vec3 ray=normalize(vec3(xy*frustum,-1.));
        float incidence=max(dot(sunEye,ray),0.);
        float reflection=pow(clamp(1.-vUv.y,0.,1.),3.)*(1.-smoothstep(.66,.98,abs(xy.x)));
        float veil=.002+.016*reflection+.022*pow(incidence,7.);
        vec3 dash=texture2D(tDiffuse,vec2(.5+xy.x*.39,clamp(.84-vUv.y,.02,.39))).rgb;
        c=mix(c,c*vec3(.971,.985,.984)+vec3(.95,.98,1.)*veil+min(dash,vec3(.4))*.075*reflection,glass);
      }
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      // r160 suppresses the automatic transform on an offscreen render target.
      // Both paths run this exact transform once, before conversion to sRGB.
      gl_FragColor.rgb=CustomToneMapping(gl_FragColor.rgb);
      if(encodeSrgb>.5){
       vec3 s=max(gl_FragColor.rgb,vec3(0.));
       gl_FragColor.rgb=mix(s*12.92,1.055*pow(s,vec3(1./2.4))-.055,step(vec3(.0031308),s));
      }
      #include <colorspace_fragment>
    }`});
  // Pass 2: Perceptual sRGB FXAA 3.11 edge smoothing (runs after tone mapping so HDR edges don't shimmer)
  this.fxaaMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{tDiffuse:{value:null},resolution:{value:new THREE.Vector2(1,1)},fxaaStrength:{value:.65}},
   vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 resolution;uniform float fxaaStrength;varying vec2 vUv;
    float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
    void main(){
      vec2 px=1./resolution;
      vec3 rgbM=texture2D(tDiffuse,vUv).rgb;
      vec3 rgbN=texture2D(tDiffuse,vUv+vec2(0.,-px.y)).rgb;
      vec3 rgbS=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb;
      vec3 rgbW=texture2D(tDiffuse,vUv+vec2(-px.x,0.)).rgb;
      vec3 rgbE=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb;
      float lM=luma(rgbM),lN=luma(rgbN),lS=luma(rgbS),lW=luma(rgbW),lE=luma(rgbE);
      float lMin=min(lM,min(min(lN,lS),min(lW,lE)));
      float lMax=max(lM,max(max(lN,lS),max(lW,lE)));
      float lRange=lMax-lMin;
      if(lRange<max(.0312,lMax*.125)){gl_FragColor=vec4(rgbM,1.);return;}
      float lNW=luma(texture2D(tDiffuse,vUv+vec2(-px.x,-px.y)).rgb);
      float lNE=luma(texture2D(tDiffuse,vUv+vec2(px.x,-px.y)).rgb);
      float lSW=luma(texture2D(tDiffuse,vUv+vec2(-px.x,px.y)).rgb);
      float lSE=luma(texture2D(tDiffuse,vUv+vec2(px.x,px.y)).rgb);
      float lNS=lN+lS,lWE=lW+lE;
      float lSub=abs((2.*(lNS+lWE)+lNW+lNE+lSW+lSE)/12.-lM);
      float subFactor=smoothstep(0.,1.,clamp(lSub/lRange,0.,1.));
      float subBlend=subFactor*subFactor*.72;
      float edgeH=abs(-2.*lW+lNW+lSW)+abs(-2.*lM+lN+lS)*2.+abs(-2.*lE+lNE+lSE);
      float edgeV=abs(-2.*lN+lNW+lNE)+abs(-2.*lM+lW+lE)*2.+abs(-2.*lS+lSW+lSE);
      bool isHorz=edgeH>=edgeV;
      float l1=isHorz?lN:lW,l2=isHorz?lS:lE;
      float g1=abs(l1-lM),g2=abs(l2-lM);
      float stepLen=isHorz?-px.y:px.x;
      if(g1>=g2){if(!isHorz)stepLen=-stepLen;}else{if(isHorz)stepLen=-stepLen;}
      float lAvg=.5*((g1>=g2?l1:l2)+lM);
      float gradScaled=.25*max(g1,g2);
      vec2 curUv=vUv;
      if(isHorz)curUv.y+=stepLen*.5;else curUv.x+=stepLen*.5;
      vec2 off=isHorz?vec2(px.x,0.):vec2(0.,px.y);
      vec2 uv1=curUv-off,uv2=curUv+off;
      float d1=luma(texture2D(tDiffuse,uv1).rgb)-lAvg;
      float d2=luma(texture2D(tDiffuse,uv2).rgb)-lAvg;
      bool r1=abs(d1)>=gradScaled,r2=abs(d2)>=gradScaled;
      for(int i=0;i<5;i++){
       if(!r1){uv1-=off*(i>2?2.:1.);d1=luma(texture2D(tDiffuse,uv1).rgb)-lAvg;r1=abs(d1)>=gradScaled;}
       if(!r2){uv2+=off*(i>2?2.:1.);d2=luma(texture2D(tDiffuse,uv2).rgb)-lAvg;r2=abs(d2)>=gradScaled;}
       if(r1&&r2)break;
      }
      float dist1=isHorz?(vUv.x-uv1.x):(vUv.y-uv1.y);
      float dist2=isHorz?(uv2.x-vUv.x):(uv2.y-vUv.y);
      bool dir1=dist1<dist2;
      float distMin=min(dist1,dist2),span=max(dist1+dist2,.0001);
      bool good=((dir1?d1:d2)<0.)!=((lM-lAvg)<0.);
      float edgeBlend=good?(.5-distMin/span):0.;
      float finalBlend=max(edgeBlend,subBlend)*fxaaStrength;
      vec2 finalUv=vUv;
      if(isHorz)finalUv.y+=stepLen*finalBlend;else finalUv.x+=stepLen*finalBlend;
      vec3 outCol=texture2D(tDiffuse,finalUv).rgb;
      gl_FragColor=vec4(outCol,1.);
    }`});
  this.quad.material=this.grade;
 }
 makeTarget(width,height,depthBuffer=false,depthTexture=depthBuffer,samples=0,type=this.type){
  const rt=new THREE.WebGLRenderTarget(width,height,{format:THREE.RGBAFormat,type,
   minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer,stencilBuffer:false,samples});
  rt.texture.generateMipmaps=false;rt.texture.colorSpace=THREE.NoColorSpace;
  if(depthTexture){rt.depthTexture=new THREE.DepthTexture(width,height,THREE.UnsignedIntType);rt.depthTexture.minFilter=THREE.NearestFilter;rt.depthTexture.magFilter=THREE.NearestFilter;}
  return rt;
 }
 estimatedBytes(){
  const mainBytes=this.width*this.height*(12+(this.samples||0)*12)+(this.hasLdr?this.width*this.height*4:0);
  return mainBytes+this.levels.reduce((sum,l)=>sum+l.w*l.h*16,0);
 }
 disposeTargets(){
  this.target?.dispose();this.target=null;
  this.ldr?.dispose();this.ldr=null;
  this.levels.forEach(l=>{l.read.dispose();l.write.dispose()});this.levels=[];
  this.width=this.height=0;this.hasDepth=false;this.hasLdr=false;this.samples=0;
 }
 setSize(settings){
  const fxaa=(Number(settings?.fxaa)||0)>0,bloom=(Number(settings?.bloom)||0)>0,depth=(Number(settings?.ssao)||0)>0||!!settings&&glassEnabled&&camMode===1;
  const usePost=fxaa||bloom||depth||settings?.msaa>0;
  const count=bloom?3:0;
  if(!usePost){this.disposeTargets();return;}
  if(!this.enabled||!this.renderer.domElement.width)return;
  const wantSamples=(depth&&this.msaaDepthBroken)?0:Math.min(this.maxSamples,settings?.msaa??0);
  const w=this.renderer.domElement.width,h=this.renderer.domElement.height;
  if(w===this.width&&h===this.height&&this.levels.length===count&&this.hasDepth===depth&&this.hasLdr===fxaa&&this.samples===wantSamples)return;
  this.disposeTargets();
  this.width=w;this.height=h;this.hasDepth=depth;this.hasLdr=fxaa;this.samples=wantSamples;this.checkedMsaa=false;
  this.target=this.makeTarget(w,h,true,depth,wantSamples,this.type);
  if(fxaa)this.ldr=this.makeTarget(w,h,false,false,0,THREE.UnsignedByteType);
  for(let i=1;i<=count;i++){const scale=2**i,lw=Math.max(1,Math.ceil(w/scale)),lh=Math.max(1,Math.ceil(h/scale));
   this.levels.push({read:this.makeTarget(lw,lh),write:this.makeTarget(lw,lh),w:lw,h:lh});}
  this.grade.uniforms.resolution.value.set(w,h);
  this.fxaaMat.uniforms.resolution.value.set(w,h);
 }
 draw(material,target){this.quad.material=material;this.renderer.setRenderTarget(target);this.renderer.clear();this.renderer.render(this.scene,this.camera);}
 soften(read,write,w,h){
  this.blur.uniforms.tDiffuse.value=read.texture;this.blur.uniforms.texel.value.set(1/w,1/h);
  this.blur.uniforms.direction.value.set(1,0);this.draw(this.blur,write);
  this.blur.uniforms.tDiffuse.value=write.texture;this.blur.uniforms.direction.value.set(0,1);this.draw(this.blur,read);
 }
 render(scene,camera,settings={}){
  const fxaa=Math.max(0,Math.min(1,(Number(settings?.fxaa)||0)/100));
  const bloomGain=Math.max(0,Math.min(1,(Number(settings?.bloom)||0)/100))*.35;
  const ssao=Math.max(0,Math.min(1,(Number(settings?.ssao)||0)/100));
  if(!this.enabled||this.failed||(!fxaa&&!bloomGain&&!ssao&&!settings.msaa&&!(camMode===1&&glassEnabled))){this.renderer.render(scene,camera);return;}
  this.setSize(settings);if(!this.target){this.renderer.render(scene,camera);return;}
  const r=this.renderer,oldTone=r.toneMapping,oldExposure=r.toneMappingExposure;
  try{
   r.toneMapping=THREE.NoToneMapping;r.toneMappingExposure=1;
   r.setRenderTarget(this.target);r.clear();r.render(scene,camera);r.setRenderTarget(null);
   if(!this.checkedMsaa){
    this.checkedMsaa=true;
    if(this.samples>0&&this.hasDepth){
     const gl=r.getContext();
     if(gl&&gl.getError()!==gl.NO_ERROR){
      this.msaaDepthBroken=true;
      this.setSize(settings);
      r.setRenderTarget(this.target);r.clear();r.render(scene,camera);r.setRenderTarget(null);
     }
    }
   }
   if(bloomGain>0&&this.levels.length){
    this.bright.uniforms.tDiffuse.value=this.target.texture;
    this.bright.uniforms.texel.value.set(1/this.width,1/this.height);
    this.bright.uniforms.threshold.value=this.halfFloat?1.05:.92;
    this.draw(this.bright,this.levels[0].read);this.soften(this.levels[0].read,this.levels[0].write,this.levels[0].w,this.levels[0].h);
    for(let i=1;i<this.levels.length;i++){
     const prev=this.levels[i-1],level=this.levels[i];this.down.uniforms.tDiffuse.value=prev.read.texture;
     this.down.uniforms.texel.value.set(1/prev.w,1/prev.h);
     this.draw(this.down,level.read);this.soften(level.read,level.write,level.w,level.h);
    }
   }
   const u=this.grade.uniforms;
   u.toneMappingExposure.value=oldExposure;
   u.glass.value=this.hasDepth&&camMode===1&&glassEnabled?1:0;
   if(u.glass.value){
    if(Night.active)u.sunEye.value.set(0,0,0);else u.sunEye.value.copy(trackSun()).transformDirection(camera.matrixWorldInverse);
    u.frustum.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
   }
   this.grade.uniforms.tDiffuse.value=this.target.texture;
   this.grade.uniforms.tDepth.value=this.target.depthTexture||this.target.texture;
   const bloomTexture=this.levels[0]?.read.texture||this.target.texture;
   this.grade.uniforms.bloom0.value=bloomTexture;this.grade.uniforms.bloom1.value=this.levels[1]?.read.texture||bloomTexture;this.grade.uniforms.bloom2.value=this.levels[2]?.read.texture||bloomTexture;
   this.grade.uniforms.cameraNear.value=camera.near;this.grade.uniforms.cameraFar.value=camera.far;
   this.grade.uniforms.bloomGain.value=bloomGain;this.grade.uniforms.ssao.value=ssao;
   r.toneMapping=oldTone;r.toneMappingExposure=oldExposure;
   if(fxaa>0.001&&this.ldr){
    this.grade.uniforms.encodeSrgb.value=1;
    this.draw(this.grade,this.ldr);
    r.toneMapping=THREE.NoToneMapping;r.toneMappingExposure=1;
    this.fxaaMat.uniforms.tDiffuse.value=this.ldr.texture;
    this.fxaaMat.uniforms.fxaaStrength.value=fxaa;
    this.draw(this.fxaaMat,null);
   }else{
    this.grade.uniforms.encodeSrgb.value=0;
    this.draw(this.grade,null);
   }
  }catch(error){
   this.failed=true;r.setRenderTarget(null);console.warn('Ringko post FX fallback:',error.message);r.toneMapping=oldTone;r.toneMappingExposure=oldExposure;r.render(scene,camera);
  }finally{r.setRenderTarget(null);r.toneMapping=oldTone;r.toneMappingExposure=oldExposure;}
 }
 dispose(){this.disposeTargets();
  for(const m of [this.bright,this.down,this.blur,this.grade,this.fxaaMat])m.dispose();this.quad.geometry.dispose();}
}
