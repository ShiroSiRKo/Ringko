
/* Outer slick sidewalls, based on the 2026 Nürburgring 24h race-week images.
 * These procedural markings use tyre-local coordinates, not donor UV layouts.
 * See docs/N24-2026-tyres.md for the references. */
const N24Tyres=(()=>{
 const materials=['MI_Mercedes_AMG_GT3_Evo_Tyre_Inst','Tyre_Inst','TireBMW_M4GT3_2022_Wheel1A_3D_3DWheel1A_Material1','MI_Aston_Martin_Vantage_GT3_Tyre_Inst'];
 const maps=new Map();
 function sidewall(pirelli){
  if(maps.has(pirelli))return maps.get(pirelli);
  const c=document.createElement('canvas');c.width=c.height=1024;
  const ctx=c.getContext('2d'),r=442;
  ctx.translate(512,512);
  const rad=d=>d*Math.PI/180;
  const band=(a,b,inner,outer,color)=>{
   ctx.beginPath();ctx.arc(0,0,outer,rad(a-90),rad(b-90));
   ctx.arc(0,0,inner,rad(b-90),rad(a-90),true);ctx.closePath();
   ctx.fillStyle=color;ctx.fill();
  };
  const arcText=(word,theta,span,size,ink,font='italic 900',radius=r,stretch=1)=>{
   ctx.font=font+' '+size+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;
   const widths=[...word].map(ch=>ctx.measureText(ch).width+1),total=widths.reduce((a,b)=>a+b);
   let cursor=theta-span/2;
   [...word].forEach((ch,i)=>{
    const a=span*widths[i]/total;
    ctx.save();ctx.rotate(rad(cursor+a/2));ctx.translate(0,-radius);ctx.scale(stretch,1);ctx.fillText(ch,0,0);ctx.restore();cursor+=a;
   });
  };
  if(pirelli){
   const gold='#edc243';
   arcText('PIRELLI',0,58,57,gold,'italic 900',443,1.65);
   // The elongated cap on the P extends above the remainder of the wordmark.
   band(-28,28,466,472,gold);
   arcText('P ZERO',180,55,58,gold,'italic 900',443,1.55);
  }else{
   for(const a of [0,180]){
    band(a-63,a-53,419,469,'#ecbf28');
    band(a-53,a+1,419,469,'#16509a');
    band(a+1,a+51,419,469,'#dbdfe2');
    band(a+43,a+48,444,469,'#205492');
    band(a+48,a+53,419,444,'#205492');
    // Small pale mascot block; no road-tyre or invented compound labels.
    ctx.save();ctx.rotate(rad(a-49));ctx.translate(0,-444);
    ctx.fillStyle='#eff0ec';ctx.beginPath();ctx.ellipse(0,-11,6,7,0,0,2*Math.PI);ctx.fill();
    for(const [y,x,w,h] of [[-3,0,9,4],[3,0,10,4],[9,0,9,4],[15,-5,4,5],[15,5,4,5],[-2,-9,4,3],[-5,9,4,3]]){
     ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*Math.PI);ctx.fill();
    }
    ctx.restore();
    arcText('MICHELIN',a-25,43,37,'#eff0ed','italic 900',r,1.15);
    arcText('PILOT SPORT',a+24,38,25,'#182938','bold');
   }
  }
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  maps.set(pirelli,tex);return tex;
 }
 function apply(group,index){
  const T=THREE,tex=sidewall(index===3);
  group.updateMatrixWorld(true);
  for(let i=0;i<4;i++){
   const axle=group.getObjectByName('axle_'+i);
   axle.traverse(o=>{
    if(!o.isMesh||!(o.material.name===materials[index]||index===3&&o.material.name==='GW88_Michelin_LR'))return;
    const toAxle=axle.matrixWorld.clone().invert().multiply(o.matrixWorld);
    const p=o.geometry.getAttribute('position'),v=new T.Vector3(),box=new T.Box3();
    for(let k=0;k<p.count;k++)box.expandByPoint(v.fromBufferAttribute(p,k).applyMatrix4(toAxle));
    const center=box.getCenter(new T.Vector3()),half=box.getSize(new T.Vector3()).multiplyScalar(.5);
    const coords=new Float32Array(p.count*3),out=Math.sign(axle.position.x);
    const yaw=[-.24,.40,.08,-.31][i],sn=Math.sin(yaw),cs=Math.cos(yaw);
    for(let k=0;k<p.count;k++){
     v.fromBufferAttribute(p,k).applyMatrix4(toAxle).sub(center);
     const u=-v.z/half.z*out,w=v.y/half.y;
     coords[k*3]=u*cs-w*sn;coords[k*3+1]=u*sn+w*cs;coords[k*3+2]=v.x/half.x*out;
    }
    o.geometry=o.geometry.clone();
    o.geometry.setAttribute('n24Sidewall',new T.BufferAttribute(coords,3));
    const src=o.material,m=src.clone();
    m.onBeforeCompile=(shader,renderer)=>{
     src.onBeforeCompile.call(m,shader,renderer);
     shader.uniforms.n24TyreMarks={value:tex};
     shader.vertexShader='attribute vec3 n24Sidewall; varying vec3 vN24Sidewall;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvN24Sidewall=n24Sidewall;');
     shader.fragmentShader='uniform sampler2D n24TyreMarks; varying vec3 vN24Sidewall;\n'+shader.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n'+[
        'float sideMask=smoothstep(.42,.69,abs(vN24Sidewall.z));',
        'float tyreR=length(vN24Sidewall.xy);',
        'float grooves=.0012*cos(tyreR*410.0);',
        'vec3 rubber=vec3(.016,.0175,.019)+grooves;',
        'vec4 ink=texture2D(n24TyreMarks,.5+.5*vN24Sidewall.xy);',
        'float brand=smoothstep(.42,.66,vN24Sidewall.z)*ink.a;',
        'diffuseColor.rgb=mix(diffuseColor.rgb,rubber,sideMask);',
        'diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,brand);'
      ].join('\n'));
    };
    m.customProgramCacheKey=()=>src.customProgramCacheKey()+'-n24-tyre-2026-'+index;
    o.material=m;
   });
  }
 }
 return {apply};
})();

