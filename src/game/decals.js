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
  let x=(w-total)/2;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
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
 // Small clusters of old fan paint. Keep the GP, pits and timing stripes clean.
 // Positions are in road metres. Faded names are illustrative, not wayfinding.
 const chalk=['#eeeadd89','#e4deca64','#e5c65d83','#d965506d','#f6f3e1a8','#94b9ce76'];
 for(const [s,d,w,h,angle,text,ink,font='marker'] of [
   [4794,-.8,4.4,1.8,.16,'EIFEL',0],[4800,1.9,1.8,1.8,-.24,'24',2,'impact'],
   [4922,-1.5,2.9,1.2,-.33,'LARS',1],[7064,1.5,2.8,1.4,.31,'J + K',0],
   [9184,1,4.3,1.3,-.12,'DANKE!',1],[9217,-1.63,3.1,2.5,.09,'24h',4],
   [9221,1.9,2.2,1.5,-.29,'07',3,'impact'],[9232,-.5,6,1.8,.21,'GRÜNE HÖLLE',0,'cond'],
   [9336,1,4.4,1.5,.08,'RING',1],[9354,-2.2,2.1,2.5,.19,'GT',2,'block'],
   [11786,-1.1,3.8,1.8,-.18,'NORD',1],[11792,1,4.6,1.75,.06,'KÖLN',0],
   [11813,-1,4,1.9,.27,'MAX',3],[12409,2.23,2.8,1.08,-.07,'FANS',1],
   [14688,1.33,3.9,1.4,-.38,'LENA',5],[16549,-2,2.2,1.83,.08,'33',0],
   [17708,1.42,3.67,1.65,.22,'M + K',0],[17714,-.17,5.87,2.23,-.11,'EIFEL',4],
   [17721,-2.18,2.57,2.2,.17,'24',2,'block'],[17735,1.6,3.1,1.32,-.12,'RACE',1],
   [18248,-1.27,4.65,1.84,.17,'RING!',4],[18251,1.95,2.67,1.6,-.14,'09',3,'impact'],
   [18278,0,6.3,1.9,-.21,'BRÜNNCHEN',1,'cond'],[18368,1.54,4.22,1.23,.08,'HARRY',0],
   [18391,-2.1,2.72,2.56,.34,'23',5],[18429,.87,5.1,1.76,-.19,'VOLL GAS',1],
   [18770,-.12,5.2,1.76,-.15,'FLIEG!',0],[18775,2.24,2.4,1.08,.26,'24h',2],
   [21043,.64,4.8,1.43,-.04,'RING',0],[21356,-1.6,3.64,1.34,.24,'EE + L',1]
 ]){
   if(road.at(s).w<Math.abs(d)+(w+h*Math.abs(angle))*.5)continue;
   const r=item(w,h,67,(c,x,y)=>scrawl(c,x,y,text,chalk[ink],font),5.6);
   stamp(r,road,s,d,w,h,angle,.014);
 }
 // Gravel dragged across the edge line, dirt and marbles collecting in pockets.
 // The same atlas and road-conforming mesh as paint, with no new material.
 const grit=Array.from({length:5},()=>item(1.16,5,104,(c,w,h)=>{
   for(let j=0;j<580;j++){
     const x=rand(),y=rand(),a=Math.sin(Math.PI*x)*Math.sin(Math.PI*y);
     const smear=j<90;
     c.globalAlpha=a*(smear?.065+rand()*.12:.31+rand()*.49);
     c.fillStyle=smear?'#927c60':['#19191a','#2c2925','#c6b091','#302c27','#96816c'][j%5];
     c.beginPath();c.ellipse(x*w,y*h,smear?4+rand()*14:.53+rand()*1.46,smear?8+rand()*24:1+rand()*2.35,(rand()-.5)*.9,0,7);c.fill();
   }
 },.4));
 for(const [from,to,side] of [[1658,1703,-1],[2089,2153,-1],[2186,2231,1],[3768,3813,-1],
   [4810,4836,1],[7160,7192,-1],[7941,7972,1],[9208,9235,-1],[9324,9356,1],[11766,11817,-1],
   [12715,12757,1],[16047,16086,1],[17710,17762,-1],[18250,18293,1],[18355,18412,-1],
   [18810,18846,-1],[21331,21382,1],[24547,24583,-1],[24598,24661,1]]){
   for(let s=from;s<to;s+=2.93+rand()*5.3){
     const p=road.at(s),out=Course.edgeLayers(p,s,side).outer,verge=rand()<.36;
     const offset=p.w+(verge?out+.54:-.26-rand()*.47);
     if(offset+.64>Course.limits(p,s,false,side))continue;
     stamp(grit[Math.floor(rand()*grit.length)],road,s,side*offset,.65+rand()*.6,2.3+rand()*4.4,(rand()-.5)*.13,.014);
   }
 }
 // Weathered spectator paint in small groups. Keep it on asphalt and away
 // from pit instructions, timing stripes and the entrances to the carousels.
 const fanNotes=[
   [4779,-1.06,'AUF!',0],[4785,1.24,'E + T',5],[4811,-1.2,'#7',3],
   [5126,1.5,'24 / 7',1],[5365,-.9,'KÖLN',0],[5371,1.45,'1968',2],
   [6797,1.37,'BERG',1],[7082,-.72,'EIFEL!',5],[7180,.94,'2:00',0],
   [9174,-1.38,'MIA',2],[9195,-.85,'HÖLLE',0],[9199,1.65,'24',3],
   [9250,1.72,'07',5],[9296,-.98,'DANKE',1],[9331,-1.38,'K + M',0],
   [11268,-1.37,'HANS',1],[11276,1.02,'GT',0],[11706,.58,'ADENAU',0],
   [11713,-1.66,'04',3],[11760,.48,'LOU',2],[11802,-1.2,'J + S',1],
   [12012,-1.12,'EIFEL',5],[12416,-.77,'NORD',0],[13870,.9,'R + A',1],
   [15624,1.56,'24H',0],[15633,-.54,'BIS BALD',2],[16135,.35,'GAS!',0],
   [17188,-1.41,'KARL',1],[17206,1.28,'GT3',3],[17571,-1.19,'WIPPER',0],
   [17682,1.64,'M + E',1],[17730,-.91,'V8',2],[18202,-.89,'EIFEL',0],
   [18209,1.6,'24',2],[18229,-.83,'NUR HIER',1],[18240,.72,'A + K',0],
   [18265,1.46,'1999',5],[18291,-.97,'TOM!',1],[18356,.4,'VOLLGAS',0],
   [18460,-1.34,'B + M',0],[18469,1.61,'9',3],[18758,-1.15,'FLUG',1],
   [19108,.14,'NACHT',0],[19639,-1.25,'G.T.',5],[20596,.7,'WEITER',1],
   [21376,-1.72,'R + S',0],[21717,1.33,'24h',2],[24218,-.95,'NORD',1]
 ];
 let newPaint=0;
 for(const [s,d,label,ink] of fanNotes){
   const angle=(rand()-.5)*.85,h=1.04+rand()*1.08;
   const room=Math.min(...[-2,0,2].map(u=>road.at(s+u).w))-.32-Math.abs(d);
   const w=Math.min(room*2-h*Math.abs(Math.sin(angle)),1.3+label.length*.62+rand());
   if(w<1.4)continue;
   const font=['marker','impact','cond','script'][Math.floor(rand()*4)];
   const block=item(w,h,58,(c,x,y)=>scrawl(c,x,y,label,chalk[ink],font),5+rand()*3);
   if(block){stamp(block,road,s,d,w,h,angle,.017);newPaint++}
 }
 // Hand-painted outlines interleaved with the lettering.
 const symbols=['heart','flag','heart','flag'].map((shape,i)=>item(1.6,1.5,62,(c,w,h)=>{
   c.scale(w,h);c.lineJoin='round';c.lineCap='round';
   c.fillStyle=c.strokeStyle=chalk[[3,0,1,2][i]];c.lineWidth=.053;
   c.beginPath();
   if(shape==='heart'){
     c.moveTo(.5,.89);c.bezierCurveTo(-.49,.32,.35,-.21,.48,.31);
     c.bezierCurveTo(.79,-.27,1.27,.37,.5,.89);c.stroke();
   }else{
     c.moveTo(.12,.91);c.lineTo(.19,.1);c.stroke();
     for(let a=0;a<5;a++)for(let b=0;b<3;b++)if((a+b)%2===0)
       c.fillRect(.193+.138*a-.016*b,.107+.153*b+.024*Math.sin(1.7*a),.136,.149);
   }
 },7));
 for(const [s,d] of [[4780,1.48],[9196,1.84],[11276,-1.78],[11710,-.14],[15625,-1.54],[17730,1.87],[18202,1.86],[18265,-1.32],[18470,-1.43],[19112,1.12],[20595,-2.1]]){
   const symbol=symbols[Math.floor(rand()*4)];
   if(symbol&&road.at(s).w>Math.abs(d)+1.25){stamp(symbol,road,s,d,1.6,1.5,(rand()-.5)*.62,.017);newPaint++}
 }
 scene.userData.fanPaint=newPaint;
 if(!pos.length)return;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 // One transparent pass is enough for each flat, double-sided decal.
 material.forceSinglePass=true;
 const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;mesh.renderOrder=2;scene.add(mesh);
}
