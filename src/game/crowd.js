// Crowd and flag sheets. The stands and the roadside spectators are drawn from
// these two atlases, so a hundred thousand people cost a few thousand quads.
const CrowdAtlas=(()=>{
 const CELLS=32,STRIPS=8,CW=64,CH=128;
 let seed=9127;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const pick=a=>a[Math.floor(rnd()*a.length)];
 // Shirts are weighted the way a real crowd is: mostly neutrals, with the
 // scarlet of the 24h, the silver of the local marque and a scatter of rainwear.
 const SHIRTS=[['#f2f2ee',5],['#d9dbd6',4],['#8f969b',3],['#2b2f33',4],['#1d3557',3],['#2f6f8f',2],['#c8102e',5],['#e63946',3],['#f4c20d',2],['#1f7a3d',2],['#e87b13',2],['#7b2d8b',1],['#00a0a0',1],['#f7f3e8',3],['#3d4a57',3],['#b03a48',1],['#5b8c5a',1],['#d4a373',1],['#e5e5e5',2],['#101418',2]];
 const shirt=()=>{let t=0;for(const s of SHIRTS)t+=s[1];let r=rnd()*t;for(const s of SHIRTS){r-=s[1];if(r<=0)return s[0];}return SHIRTS[0][0];};
 const SKIN=['#f1c9a5','#e5b88f','#d39b72','#b67c52','#8a5a3c','#5c3a26','#f6d7bd'];
 const HAIR=['#2a1d14','#4a3320','#7a5a34','#b89468','#d9c39a','#1a1a1c','#8c8c8c','#c9c9c9'];
 const TROUSERS=['#23272c','#2f3b4d','#4a4f55','#6b6f74','#1b1d20','#3b3f46','#5a5148'];
 const FLAGS=['#d62828','#f4c20d','#1d3557','#2f6f8f','#f2f2ee','#1f7a3d','#e87b13','#000000'];

 const people=document.createElement('canvas');people.width=CELLS*CW;people.height=STRIPS*CH;
 const g=people.getContext('2d');
 const limb=(x0,y0,x1,y1,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};
 const person=(cx,top,scale)=>{
  const s=scale,h=CH*scale,skin=pick(SKIN),sh=shirt(),tr=pick(TROUSERS),hair=pick(HAIR);
  const head=14*s,neckY=top+head*1.7,shY=neckY+3*s,hipY=top+h*.62;
  const pose=rnd();
  // legs
  g.fillStyle=tr;g.fillRect(cx-13*s,hipY,12*s,top+h-hipY);g.fillRect(cx+1*s,hipY,12*s,top+h-hipY);
  // torso
  g.fillStyle=sh;g.beginPath();g.moveTo(cx-24*s,shY+8*s);g.quadraticCurveTo(cx-24*s,shY,cx-11*s,shY);g.lineTo(cx+11*s,shY);g.quadraticCurveTo(cx+24*s,shY,cx+24*s,shY+8*s);g.lineTo(cx+21*s,hipY+3*s);g.lineTo(cx-21*s,hipY+3*s);g.closePath();g.fill();
  g.strokeStyle='rgba(0,0,0,.42)';g.lineWidth=2;g.stroke();
  // shading so a row of people does not read as flat colour blocks
  const shade=g.createLinearGradient(cx-24*s,0,cx+24*s,0);shade.addColorStop(0,'rgba(0,0,0,.26)');shade.addColorStop(.45,'rgba(0,0,0,0)');shade.addColorStop(.62,'rgba(255,255,255,.10)');shade.addColorStop(1,'rgba(0,0,0,.22)');
  g.fillStyle=shade;g.fillRect(cx-24*s,shY,48*s,hipY-shY+3*s);
  // arms
  const armCol=sh;
  if(pose<.24){limb(cx-21*s,shY+5*s,cx-28*s,shY-34*s,9*s,armCol);limb(cx+21*s,shY+5*s,cx+28*s,shY-34*s,9*s,armCol);limb(cx-28*s,shY-34*s,cx-29*s,shY-44*s,7*s,skin);limb(cx+28*s,shY-34*s,cx+29*s,shY-44*s,7*s,skin);}
  else if(pose<.38){const up=rnd()<.5?-1:1;limb(cx+21*s*up,shY+5*s,cx+29*s*up,shY-36*s,9*s,armCol);limb(cx+29*s*up,shY-36*s,cx+30*s*up,shY-46*s,7*s,skin);limb(cx-21*s*up,shY+5*s,cx-25*s*up,shY+30*s,9*s,armCol);}
  else{limb(cx-21*s,shY+5*s,cx-25*s,shY+30*s,9*s,armCol);limb(cx+21*s,shY+5*s,cx+25*s,shY+30*s,9*s,armCol);}
  // scarf in a team colour
  if(rnd()<.11){g.fillStyle=pick(FLAGS);g.fillRect(cx-13*s,shY-1*s,26*s,7*s);}
  // head and hair
  g.fillStyle=skin;g.beginPath();g.arc(cx,top+head,head,0,7);g.fill();
  g.fillStyle=hair;g.beginPath();g.arc(cx,top+head*.95,head*1.04,Math.PI*1.02,Math.PI*1.98);g.fill();
  if(rnd()<.30){const cap=pick(FLAGS);g.fillStyle=cap;g.beginPath();g.arc(cx,top+head*.88,head*1.08,Math.PI,0);g.fill();g.fillRect(cx-head*1.35,top+head*.86,head*2.7,4*s);}
  else if(rnd()<.10){g.fillStyle=hair;g.beginPath();g.ellipse(cx,top+head*.55,head*1.5,head*.42,0,0,7);g.fill();}
  // a little contact shadow under the chin keeps the faces from glowing
  g.fillStyle='rgba(0,0,0,.22)';g.fillRect(cx-head*.7,top+head*1.6,head*1.4,3*s);
 };
 const filled=[];
 for(let r=0;r<STRIPS;r++)for(let c=0;c<CELLS;c++){
  if(rnd()>.80)continue;
  filled.push(r*CELLS+c);
  person(c*CW+CW/2,r*CH,rnd()<.5?.97:.91);
 }
 const peopleTex=new THREE.CanvasTexture(people);peopleTex.colorSpace=THREE.SRGBColorSpace;peopleTex.wrapS=THREE.RepeatWrapping;peopleTex.anisotropy=4;

 // ------------------------------------------------------------------- flags
 const FCOLS=5,FROWS=6,FW=256,FH=128;
 const flags=document.createElement('canvas');flags.width=FCOLS*FW;flags.height=FROWS*FH;
 const f=flags.getContext('2d');
 const H=(x,y,cols)=>{const h=FH/cols.length;cols.forEach((c,i)=>{f.fillStyle=c;f.fillRect(x,y+i*h,FW,h);});};
 const V=(x,y,cols)=>{const w=FW/cols.length;cols.forEach((c,i)=>{f.fillStyle=c;f.fillRect(x+i*w,y,w,FH);});};
 const NORDIC=(x,y,bg,cross,edge)=>{f.fillStyle=bg;f.fillRect(x,y,FW,FH);if(edge){f.fillStyle=edge;f.fillRect(x+FW*.30,y,FW*.16,FH);f.fillRect(x,y+FH*.36,FW,FH*.28);}f.fillStyle=cross;f.fillRect(x+FW*.34,y,FW*.08,FH);f.fillRect(x,y+FH*.42,FW,FH*.16);};
 const draw=[
  (x,y)=>H(x,y,['#111111','#dd0000','#ffce00']),
  (x,y)=>H(x,y,['#ae1c28','#ffffff','#21468b']),
  (x,y)=>V(x,y,['#111111','#fae042','#ed2939']),
  (x,y)=>V(x,y,['#002395','#ffffff','#ed2939']),
  (x,y)=>{f.fillStyle='#012169';f.fillRect(x,y,FW,FH);f.strokeStyle='#ffffff';f.lineWidth=22;f.beginPath();f.moveTo(x,y);f.lineTo(x+FW,y+FH);f.moveTo(x+FW,y);f.lineTo(x,y+FH);f.stroke();f.fillStyle='#ffffff';f.fillRect(x+FW*.42,y,FW*.16,FH);f.fillRect(x,y+FH*.36,FW,FH*.28);f.fillStyle='#c8102e';f.fillRect(x+FW*.46,y,FW*.08,FH);f.fillRect(x,y+FH*.42,FW,FH*.16);f.strokeStyle='#c8102e';f.lineWidth=10;f.beginPath();f.moveTo(x,y);f.lineTo(x+FW,y+FH);f.moveTo(x+FW,y);f.lineTo(x,y+FH);f.stroke();},
  (x,y)=>NORDIC(x,y,'#c8102e','#ffffff'),
  (x,y)=>{f.fillStyle='#d52b1e';f.fillRect(x,y,FW,FH);f.fillStyle='#ffffff';f.fillRect(x+FW*.42,y+FH*.22,FW*.16,FH*.56);f.fillRect(x+FW*.30,y+FH*.38,FW*.40,FH*.24);},
  (x,y)=>H(x,y,['#ed2939','#ffffff','#ed2939']),
  (x,y)=>H(x,y,['#ffffff','#dc143c']),
  (x,y)=>{H(x,y,['#ffffff','#d7141a']);f.fillStyle='#11457e';f.beginPath();f.moveTo(x,y);f.lineTo(x+FW*.5,y+FH*.5);f.lineTo(x,y+FH);f.closePath();f.fill();},
  (x,y)=>V(x,y,['#009246','#ffffff','#ce2b37']),
  (x,y)=>H(x,y,['#aa151b','#f1bf00','#aa151b']),
  (x,y)=>NORDIC(x,y,'#006aa7','#fecc02'),
  (x,y)=>NORDIC(x,y,'#ba0c2f','#00205b','#ffffff'),
  (x,y)=>NORDIC(x,y,'#ffffff','#003580'),
  (x,y)=>{f.fillStyle='#003399';f.fillRect(x,y,FW,FH);f.fillStyle='#ffcc00';for(let i=0;i<12;i++){const a=i/12*Math.PI*2;f.beginPath();f.arc(x+FW/2+Math.cos(a)*FW*.26,y+FH/2+Math.sin(a)*FH*.34,6,0,7);f.fill();}},
  (x,y)=>{f.fillStyle='#00a19b';f.fillRect(x,y,FW,FH);f.fillStyle='#ffffff';f.fillRect(x,y+FH*.40,FW,FH*.20);f.fillStyle='#0b3b3f';f.beginPath();f.arc(x+FW/2,y+FH/2,FH*.30,0,7);f.fill();},
  (x,y)=>{f.fillStyle='#d4001a';f.fillRect(x,y,FW,FH);f.fillStyle='#ffffff';f.fillRect(x+FW*.30,y+FH*.20,FW*.40,FH*.60);f.fillStyle='#111111';f.fillRect(x+FW*.38,y+FH*.30,FW*.24,FH*.40);},
  (x,y)=>{f.fillStyle='#f2f2ee';f.fillRect(x,y,FW,FH);f.fillStyle='#1c69d4';f.fillRect(x,y,FW/2,FH);f.fillStyle='#ffffff';f.fillRect(x+FW*.42,y,FW*.16,FH);},
  (x,y)=>{f.fillStyle='#e8e8e4';f.fillRect(x,y,FW,FH);f.fillStyle='#c8102e';f.fillRect(x,y,FW,FH*.34);f.fillStyle='#111111';f.fillRect(x,y+FH*.34,FW,FH*.33);},
 ];
 const sign=(bg,fg,headline,subtitle,bar)=> (x,y)=>{
  f.fillStyle=bg;f.fillRect(x,y,FW,FH);
  f.fillStyle=bar;f.fillRect(x,y+8,FW,6);f.fillRect(x,y+FH-14,FW,6);
  f.fillStyle=fg;f.textAlign='center';f.textBaseline='middle';
  f.font='italic 900 43px Arial';f.fillText(headline,x+FW/2,y+48,FW-24);
  f.font='bold 17px Arial';f.fillText(subtitle,x+FW/2,y+87,FW-22);
 };
 draw.push(sign('#172c57','#f5e6de','#3','VERSTAPPEN RACING','#d52a32'),
  sign('#cad641','#213d29','#911','MANTHEY  ·  GRELLO','#3d812d'),
  sign('#921f27','#f1e7de','#1','ROWE RACING','#e4e1d7'),
  sign('#e7e1d4','#151d22','AMG','MOTORSPORT','#353632'),
  sign('#202a36','#eceee9','BMW M','MOTORSPORT','#519cc3'),
  sign('#e2daba','#253327','PORSCHE','SPORTWAGEN FANS','#b62b35'),
  sign('#4c643d','#f1e8ce','GRÜNE HÖLLE','RINGFREUNDE EIFEL','#e6d991'),
  sign('#e6dacf','#3d342d','DANKE','HELFER & MARSHALS','#c65b44'),
  sign('#282d30','#efddd2','24H','EIFEL  ·  NÜRBURGRING','#bc362c'),
  sign('#434d37','#eae1cf','VOLLGAS','WIPPERMANN FANCLUB','#c7c18e'));
 draw.forEach((fn,i)=>fn((i%FCOLS)*FW,Math.floor(i/FCOLS)*FH));
 // cloth never reads as a flat card once it has a soft fold across it
 for(let i=0;i<draw.length;i++){
  const x=(i%FCOLS)*FW,y=Math.floor(i/FCOLS)*FH,gr=f.createLinearGradient(x,0,x+FW,0);
  gr.addColorStop(0,'rgba(0,0,0,.20)');gr.addColorStop(.3,'rgba(255,255,255,.10)');gr.addColorStop(.55,'rgba(0,0,0,.14)');gr.addColorStop(.8,'rgba(255,255,255,.08)');gr.addColorStop(1,'rgba(0,0,0,.20)');
  f.fillStyle=gr;f.fillRect(x,y,FW,FH);
 }
 const flagTex=new THREE.CanvasTexture(flags);flagTex.colorSpace=THREE.SRGBColorSpace;flagTex.anisotropy=4;

 const peopleMat=new THREE.MeshLambertMaterial({map:peopleTex,alphaTest:.33,alphaToCoverage:true,side:THREE.DoubleSide});
 const flagMat=new THREE.MeshLambertMaterial({map:flagTex,side:THREE.DoubleSide});
 // A covered stand is in the roof's shadow, but the crowd under it is still lit
 // by the whole sky and the bounce off the seats, so the sheets carry some of
 // their own light the way the stand material does.
 for(const m of [peopleMat,flagMat]){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.335;');};m.customProgramCacheKey=()=>'crowdSheet';}

 const flagUV=i=>{const c=i%FCOLS,r=Math.floor(i/FCOLS);return [(c+.006)/FCOLS,1-(r+.99)/FROWS,(c+.994)/FCOLS,1-(r+.01)/FROWS];};
 return {peopleTex,flagTex,peopleMat,flagMat,CELLS,STRIPS,FLAG_COUNT:draw.length,flagUV,filled};
})();
