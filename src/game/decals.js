function trackDecals(scene){
 const T=THREE,road=Course.road,pit=Course.pit,SIZE=4096,HEIGHT=2048;
 const canvas=document.createElement('canvas');canvas.width=SIZE;canvas.height=HEIGHT;
 const ctx=canvas.getContext('2d');
 let seed=90211;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const shelf={x:6,y:6,row:0};
 function alloc(w,h){
  if(shelf.x+w>SIZE-6){shelf.x=6;shelf.y+=shelf.row+6;shelf.row=0}
  if(shelf.y+h>HEIGHT-6){console.warn('Decal atlas full');return null}
  const r={x:shelf.x,y:shelf.y,w,h};shelf.x+=w+6;shelf.row=Math.max(shelf.row,h);return r;
 }
 // Spray paint does not survive a season of tyres and weather: erode each piece
 // inside its own atlas cell so the wear never eats into a neighbour.
 function wear(r,amount=1){
  ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
  const n=Math.round(r.w*r.h/1100*amount);
  for(let i=0;i<n;i++){const s=1+rand()*3.4;ctx.globalAlpha=.16+rand()*.44;ctx.beginPath();ctx.ellipse(r.x+rand()*r.w,r.y+rand()*r.h,s,s*(.4+rand()*.8),rand()*3,0,7);ctx.fill();}
  for(let i=0;i<n/3;i++){ctx.globalAlpha=.12+rand()*.26;ctx.fillRect(r.x+rand()*r.w,r.y,1+rand()*2.2,r.h);}
  ctx.restore();
 }
 function item(span,rise,ppm,draw,amount){
  const w=Math.max(10,Math.round(span*ppm)),h=Math.max(10,Math.round(rise*ppm)),r=alloc(w,h);if(!r)return null;
  ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,w,h);ctx.clip();ctx.translate(r.x,r.y);draw(ctx,w,h);ctx.restore();
  wear(r,amount);return r;
 }
 const FONTS={block:'900 {s}px "Arial Black",Impact,sans-serif',impact:'bold {s}px Impact,"Arial Narrow",sans-serif',
  marker:'bold {s}px "Comic Sans MS","Segoe Print",cursive',script:'italic bold {s}px "Brush Script MT","Segoe Script",cursive',
  cond:'bold {s}px "Arial Narrow",Arial,sans-serif'};
 // Hand-sprayed lettering: each glyph is nudged and tilted, with a soft halo of
 // overspray behind it and the odd underline stroke.
 function scrawl(c,w,h,text,color,font){
  let px=Math.round(h*.78);c.font=FONTS[font].replace('{s}',px);
  let widths=[...text].map(ch=>c.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0);
  if(total>w*.92){px=Math.max(8,Math.floor(px*w*.92/total));c.font=FONTS[font].replace('{s}',px);
   widths=[...text].map(ch=>c.measureText(ch).width);total=widths.reduce((a,b)=>a+b,0);}
  let x=(w-total)/2;c.textAlign='left';c.textBaseline='middle';c.fillStyle=color;
  [...text].forEach((ch,i)=>{
   const cw=widths[i];c.save();c.translate(x+cw/2,h*.52+(rand()-.5)*px*.12);c.rotate((rand()-.5)*.10);
   c.shadowColor=color;c.shadowBlur=px*.11;c.globalAlpha=.20;c.fillText(ch,0,0);
   c.shadowBlur=0;c.globalAlpha=.9;c.fillText(ch,0,0);c.restore();x+=cw;
  });
  if(rand()<.4){c.globalAlpha=.62;c.strokeStyle=color;c.lineCap='round';c.lineWidth=Math.max(1.5,px*.06);
   c.beginPath();c.moveTo(w*.12,h*.87);c.quadraticCurveTo(w*.5,h*.80+rand()*h*.09,w*.88,h*.85);c.stroke();}
 }
 const pos=[],uv=[],idx=[];
 const post=item(.3,.3,20,(c,w,h)=>{c.fillStyle='#7f868a';c.fillRect(0,0,w,h);},0);
 const postUV=post?[(post.x+post.w/2)/SIZE,1-(post.y+post.h/2)/HEIGHT]:[0,0];
 // A decal is laid as a small grid so it follows the road's cross-section and
 // gradient instead of floating as one flat card. flip mirrors it for the right
 // hand verge, where the track runs the other way across the reader's view.
 function stamp(rect,path,s,d,span,rise,rot=0,lift=.031,flip=false){
  if(!rect)return;
  const nx=Math.max(1,Math.round(span/.8)),ny=Math.max(2,Math.round(rise/.55)),base=pos.length/3,cs=Math.cos(rot),sn=Math.sin(rot);
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,lx=((flip?.5-u:u-.5))*span,ly=(.5-v)*rise,q=Ground.onPath(path.at(s+lx*sn+ly*cs),d+lx*cs-ly*sn,lift);
   pos.push(q[0],q[1],q[2]);uv.push((rect.x+u*rect.w)/SIZE,1-(rect.y+v*rect.h)/HEIGHT);
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=base+j*(nx+1)+i,b=a+1,c=a+nx+2,e=a+nx+1;idx.push(a,c,b,a,e,c);}
 }
 // Markings that really sit on the asphalt.
 // Lettering a driver reads from the seat, laid across the lane.
 function roadText(path,s,d,span,rise,draw,ppm=48){
  const p=path.at(s);if(p.w-Math.abs(d)-span/2<.15)return;
  stamp(item(span,rise,ppm,draw,.9),path,s,d,span,rise,0,.031,false);
 }
 const C={white:'#e4e1d8',yellow:'#d3bd5a'};
 // Pit entry lettering and the speed roundel that precedes the limiter line.
 for(const s of [36,118,238])roadText(pit,s,0,3.4,1.9,(c,w,h)=>scrawl(c,w,h,'PIT',C.white,'block'),44);
 roadText(pit,Course.pitSpeedStart-29,0,2.7,2.7,(c,w,h)=>{const r=Math.min(w,h)/2;c.globalAlpha=.92;c.fillStyle='#f1efe6';c.beginPath();c.arc(w/2,h/2,r*.96,0,7);c.fill();
  c.fillStyle='#c3392b';c.beginPath();c.arc(w/2,h/2,r*.84,0,7);c.fill();c.fillStyle='#f1efe6';c.font='bold '+Math.round(r*1.05)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('60',w/2,h*.54,r*1.45);},44);
 roadText(pit,Course.pitSpeedStart+10,0,3.0,1.7,(c,w,h)=>scrawl(c,w,h,'60',C.yellow,'block'),44);

 // Yokohama boards stand on two steel posts behind the barrier and carry the
 // name of the section above the logo. One goes at each named corner.
 const chevrons=(c,x,y,s,colour)=>{c.fillStyle=colour;for(let i=0;i<3;i++){c.beginPath();const o=x+i*s*.34;c.moveTo(o,y);c.lineTo(o+s*.30,y);c.lineTo(o+s*.62,y+s*.5);c.lineTo(o+s*.30,y+s);c.lineTo(o,y+s);c.lineTo(o+s*.32,y+s*.5);c.closePath();c.fill();}};
 const sign=(c,w,h,title)=>{
  c.fillStyle='#14161a';c.fillRect(0,0,w,h);
  c.fillStyle='#e9e9e4';c.fillRect(0,h*.06,w,h*.014);c.fillRect(0,h*.36,w,h*.014);
  c.fillStyle='#e9e9e4';c.textAlign='center';c.textBaseline='middle';
  let px=Math.round(h*.20);c.font='600 '+px+'px "Arial Narrow",Arial,sans-serif';
  const m=c.measureText(title).width;if(m>w*.9){px=Math.floor(px*w*.9/m);c.font='600 '+px+'px "Arial Narrow",Arial,sans-serif';}
  c.fillText(title,w/2,h*.215);
  const s=h*.30;chevrons(c,w*.07,h*.52,s,'#d8261c');
  c.fillStyle='#f2f2ee';c.font='900 '+Math.round(h*.30)+'px "Arial Black",Arial,sans-serif';c.textAlign='left';c.fillText('YOKOHAMA',w*.30,h*.69,w*.66);
 };
 // A board hung on the barrier, facing the oncoming traffic.
 function hang(rect,centre,tx,tz,hw,hh){
  if(!rect)return;const base=pos.length/3;
  pos.push(centre[0]-tx*hw,centre[1]+hh,centre[2]-tz*hw,centre[0]+tx*hw,centre[1]+hh,centre[2]+tz*hw,centre[0]+tx*hw,centre[1]-hh,centre[2]+tz*hw,centre[0]-tx*hw,centre[1]-hh,centre[2]-tz*hw);
  uv.push(rect.x/SIZE,1-rect.y/HEIGHT,(rect.x+rect.w)/SIZE,1-rect.y/HEIGHT,(rect.x+rect.w)/SIZE,1-(rect.y+rect.h)/HEIGHT,rect.x/SIZE,1-(rect.y+rect.h)/HEIGHT);
  idx.push(base,base+1,base+2,base,base+2,base+3);
 }
 const boards=[
  [4068,1,'GREEN HELL',4.2,1.15,'#202424','#d8dfd0'],
  [7891,1,'HYUNDAI',4.5,1.10,'#dbeff4','#173a55'],
  [12162,1,'EX-MÜHLE',3.2,1.17,'#273033','#f1eee2'],
  [16044,1,'AMG',8.6,2.6,'#171b20','#e5e8e7'],
  [16068,1,'AMG',8.6,2.6,'#171b20','#e5e8e7']
 ];
 for(const [s,side,title,width,height,bg,fg] of boards){
  const p=road.at(s);
  if(!Course.hasRail(s,side))continue;
  const rect=item(width,height,53,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';
   c.font=(title==='AMG'?'italic ':'')+'900 '+Math.round(h*.61)+'px Arial';
   c.fillText(title,w/2,h*(title==='AMG'?.42:.53),w*.91);
   if(title==='AMG'){c.font='600 '+Math.round(h*.20)+'px Arial';c.fillText('DRIVING PERFORMANCE',w/2,h*.80,w*.80);}
  },.15);if(!rect)continue;
  const turn=p.yaw+side*.72,tx=Math.cos(turn),tz=Math.sin(turn);
  const d=Course.outsideFixture(s,side,width,turn,1.4);
  const c=Ground.onPath(p,d,1.29+height*.5);
  hang(rect,c,tx,tz,width/2,height/2);
  for(const e of [-width*.34,width*.34]){
   const base=pos.length/3,x=c[0]+tx*e,z=c[2]+tz*e;
   const h=Ground.heightAt(x,-z),top=c[1]+height*.5,bot=Number.isFinite(h)?h-.09:c[1]-2.20;
   pos.push(x-.05,top,z-.048,x+.05,top,z+.048,x+.05,bot,z+.048,x-.05,bot,z-.048);
   uv.push(...postUV,...postUV,...postUV,...postUV);idx.push(base,base+1,base+2,base,base+2,base+3);
  }
 }
 // Sponsor banners along the top of the concrete walls on the GP circuit.
 const BANNERS=[['YOKOHAMA','#f2f2ee','#14161a'],['DEKRA','#f6f4ee','#147149'],['NÜRBURGRING','#f4f2ea','#8e1f1a'],['24h','#111417','#efc21a'],['RAVENOL','#eed461','#193468']];
 const banners=BANNERS.map(([txt,fg,bg])=>item(6.2,.86,104,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  // A faded top-lit gradient and a thin frame keep the board from reading as a flat swatch.
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(.55,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.16)');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.strokeStyle=fg;c.globalAlpha=.85;c.lineWidth=Math.max(2,h*.035);c.strokeRect(c.lineWidth*.7,c.lineWidth*.7,w-c.lineWidth*1.4,h-c.lineWidth*1.4);c.globalAlpha=1;
  let px=Math.round(h*.56);c.font='bold '+px+'px "Arial Narrow",Arial,sans-serif';
  const m=c.measureText(txt).width;if(m>w*.86){px=Math.floor(px*w*.86/m);c.font='bold '+px+'px "Arial Narrow",Arial,sans-serif';}
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,w/2,h*.53);
 },.3));
 // The pit wall has no rail on the track side, so its boards are laid along the
 // pit lane's own centreline instead.
 for(let i=Course.pitWallStart+4,n=0;i<Course.pitWallEnd-1;i+=3,n++){
  const p=Course.pit.pts[i],rect=banners[n%banners.length];if(!rect)continue;
  hang(rect,Course.locate(p,-4.29,.60),-Math.sin(p.yaw),Math.cos(p.yaw),3.1,.43);
 }
 if(!pos.length)return;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;mesh.renderOrder=2;scene.add(mesh);
}
