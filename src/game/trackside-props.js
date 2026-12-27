// Trackside furniture that has no surveyed source: the campervans parked in the
// fields, the public address horns, the braking distance boards and the tyre
// walls. Each one is a handful of triangles or a single shared texture, so the
// whole lap costs a few extra draw calls.
const TracksideProps=(()=>{
 const T=THREE;
 const GLASS=0x394d5a,TRIM=0x25292c,TYRE=0x0a0b0d,CANVAS=0xb6b5ad;
 const part=()=>({p:[],c:[]});
 const push=(o,pts,color)=>{const c=new T.Color(color);for(const v of pts){o.p.push(v[0],v[1],v[2]);o.c.push(c.r,c.g,c.b);}};
 const quad=(o,a,b,c,d,color)=>{push(o,[a,b,c],color);push(o,[a,c,d],color);};
 const box=(o,cx,cy,cz,sx,sy,sz,color)=>{
  const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2;
  quad(o,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],color);
  quad(o,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],color);
  quad(o,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],color);
  quad(o,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],color);
  quad(o,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],color);
 };
 const finish=o=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('color',new T.Float32BufferAttribute(o.c,3));g.computeBoundingSphere();return g;};
 // The side silhouette of a vehicle, extruded across its width. The body is
 // painted white so the per-instance colour can tint it; glass and rubber are
 // dark enough to stay dark whatever the body colour is.
 const prism=(o,profile,half)=>{
  const shape=new T.Shape(profile.map(([z,y])=>new T.Vector2(z,y)));
  const flat=new T.ShapeGeometry(shape),idx=flat.index.array,pa=flat.attributes.position.array;
  for(const s of [-1,1])for(let i=0;i<idx.length;i++){const k=idx[i]*2;o.p.push(s*half,pa[k+1],pa[k]);o.c.push(1,1,1);}
  for(let i=0;i<profile.length;i++){
   const [z0,y0]=profile[i],[z1,y1]=profile[(i+1)%profile.length];
   quad(o,[-half,y0,z0],[half,y0,z0],[half,y1,z1],[-half,y1,z1],0xffffff);
  }
  flat.dispose();
 };
 // A glazed panel lying on the sloped face that runs from (z0,y0) to (z1,y1).
 const slope=(o,z0,y0,z1,y1,half,color=GLASS,off=.045)=>{
  const dz=z1-z0,dy=y1-y0,len=Math.hypot(dz,dy)||1,nz=dy/len,ny=-dz/len;
  quad(o,[-half,y0+ny*off,z0+nz*off],[half,y0+ny*off,z0+nz*off],[half,y1+ny*off,z1+nz*off],[-half,y1+ny*off,z1+nz*off],color);
 };
 const sideGlass=(o,half,z0,z1,y0,y1)=>{
   const count=Math.max(1,Math.round(Math.abs(z1-z0)/1.18));
   for(const sign of [-1,1])for(let j=0;j<count;j++){
     const x=sign*(half+.045),a=z0+(z1-z0)*(j+.033)/count,b=z0+(z1-z0)*(j+.967)/count;
     quad(o,[x,y0,a],[x,y0,b],[x,y1,b],[x,y1,a],j%2?0x354651:GLASS)
   }
 };
 const endGlass=(o,z,half,y0,y1)=>quad(o,[-half,y0,z],[half,y0,z],[half,y1,z],[-half,y1,z],GLASS);
 const awning=(o,half,z0,z1,top,reach)=>{
  quad(o,[half,top,z0],[half,top,z1],[half+reach,top-.42,z1],[half+reach,top-.42,z0],CANVAS);
  for(const z of [z0+.04,z1-.04])box(o,half+reach-.03,(top-.42)/2,z,.05,top-.42,.05,TRIM);
 };
 const wheels=(o,width,z0,z1,r)=>{
  for(const z of new Set([z0,z1]))for(const side of [-1,1]){
   const x=side*(width*.5+.021);
   const point=(x,k,size)=>[x,r+Math.sin(k*Math.PI/5)*size,z+Math.cos(k*Math.PI/5)*size];
   for(let k=0;k<10;k++){
    const a=point(x,k,r),b=point(x,k+1,r),c=point(x,k,r*.53),d=point(x,k+1,r*.53);
    quad(o,a,b,d,c,0x1c2022);
    push(o,[c,d,[x,r,z]],0x8a9297);
    quad(o,a,b,point(x-side*.23,k+1,r),point(x-side*.23,k,r),TYRE);
   }
  }
 };
 const trimVan=(o,h,front,back,roof)=>{
  for(const side of [-1,1]){
    // Beltline highlights, mirrors and rear corner trim remain in
    // the shared instanced mesh, with no new draw calls along the forest.
    box(o,side*(h+.016),1.06,back*.165,.026,.12,front*.67-back,0x384d60);
    box(o,side*(h+.018),1.16,back*.165,.027,.038,front*.67-back,0xad8971);
    box(o,side*(h+.08),1.47,front-.88,.19,.055,.08,TRIM);
    box(o,side*(h+.18),1.53,front-.88,.10,.23,.12,TRIM);
    box(o,side*(h-.05),1.27,back-.012,.06,1.4,.046,0x73787d);
    box(o,side*(h+.012),.74,(front+back)*.5,.032,.114,front-back-.13,0x525c63);
    box(o,side*(h-.21),.827,front+.026,.29,.128,.046,0xffeed1);
    box(o,side*(h-.13),.85,back-.021,.17,.42,.045,0xae3d2a);
    box(o,side*.58,roof+.07,-.75,.057,.14,1.6,0x596169);
  }
  for(let j=0;j<3;j++)box(o,0,.82+j*.071,front+.052,.80,.023,.027,0x828989);
  box(o,0,1.07,back-.03,1.79,.082,.035,0x475a6d);
  box(o,0,roof+.085,-.75,1.07,.17,1.05,0xc4ccc9);
  box(o,0,.896,front+.02,.87,.216,.055,0x2c363d);
  box(o,0,.665,back-.02,.48,.14,.055,0xc4c0aa);
 };

 // 0 · panel van · 1 · alcove motorhome · 2 · caravan · 3 · high-roof camper
 // Trackside figures use a small shared palette and instanced, tapered limbs.
 function figure(coat,id,marshal=false){
   const o=part(),skin=[0xe6ae89,0xb47e59,0xe4bb9d,0x99654a][id%4];
   function section(x,y,z,w,d,X,Y,Z,W,D,color){
     const ring=(u,v,h,a,b)=>Array.from({length:7},(_,i)=>[u+a*Math.cos(i*2*Math.PI/7),v,h+b*Math.sin(i*2*Math.PI/7)]);
     const a=ring(x,y,z,w,d),b=ring(X,Y,Z,W,D);
     for(let i=0;i<7;i++){let j=(i+1)%7;quad(o,a[i],b[i],b[j],a[j],color)}
     for(let i=1;i<6;i++)push(o,[b[0],b[i+1],b[i]],color)
   }
   // Folded knees meet the seat pan. Chair and spectator are one
   // instanced model, so they cannot separate on a change of detail level.
   const seated=id===6;
   if(seated){
     box(o,0,.426,-.036,.54,.058,.49,0x243d53);
     box(o,0,.694,-.263,.58,.55,.062,0x324c61);
     for(const k of [-1,1]){
       const x=k*.204;
       for(const leg of [-1,1])section(x,-.04,leg*.24,.023,.033,x,.456,-leg*.23,.024,.03,0x808489);
       section(x,.455,-.226,.021,.023,x,.73,-.27,.022,.026,0x909794);
       section(k*.156,.05,.391,.058,.081,k*.14,.492,.309,.093,.091,0x384455);
       section(k*.14,.46,.32,.089,.058,k*.105,.587,-.05,.112,.134,0x384455);
       box(o,k*.159,.06,.437,.134,.114,.272,TRIM);
     }
   }
   const torso=o.p.length;
   const pants=marshal?coat:id%2?0x32363b:0x354660;
   for(const sign of [-1,1]){
     const foot=sign*(id%3===1?.15:.117);
     if(!seated){
       const toe=id===0||id===4?sign*.12:0;
       section(foot,0,.045+toe,.071,.143,foot,.102,.025+toe,.074,.117,0x242422);
       section(foot,.07,toe,.069,.08,sign*.094,.87,0,.099,.123,pants);
     }
     if(seated||id===7){
       const y=seated?.991:1.545,z=seated?.381:.372,elbow=seated?1.079:1.272;
       section(sign*.19,1.351,0,.087,.104,sign*.24,elbow,.184,.064,.081,coat);
       section(sign*.24,elbow,.184,.058,.064,sign*.105,y,z,.046,.055,skin);
       box(o,sign*.098,y,z,.083,.103,.086,skin);
       if(id===7&&sign>0){
         box(o,0,y,.381,.181,.097,.026,0x181a1d);
         box(o,.059,y+.018,.397,.028,.023,.011,0x617585);
       }
       continue;
     }
     // Two hands supporting a camera, a raised flag or a cup.
     if(!marshal&&id===3){
       section(sign*.2,1.374,0,.08,.1,sign*.25,1.243,.18,.067,.075,coat);
       section(sign*.25,1.243,.18,.06,.063,sign*.106,1.564,.225,.044,.06,coat);
       box(o,sign*.114,1.56,.213,.085,.11,.108,skin);
       continue;
     }
     if(!marshal&&id===4&&sign===1){
       section(.195,1.352,0,.08,.1,.28,1.069,.06,.055,.075,coat);
       section(.28,1.069,.06,.056,.055,.16,1.25,.243,.046,.056,skin);
       box(o,.16,1.29,.24,.083,.129,.084,0xce6b29);
       box(o,.16,1.36,.24,.088,.016,.088,0xe9e6dd);
       continue;
     }
     const up=(id===1&&sign===1)||id===5;
     section(sign*.19,1.365,0,.087,.112,sign*.274,up?1.56:1.10,.04,.066,.077,coat);
     section(sign*.274,up?1.56:1.10,.04,.065,.073,sign*.26,up?1.80:.865,up?.148:.143,.045,.049,marshal||id%2?coat:skin);
     section(sign*.26,up?1.78:.80,.14,.043,.055,sign*.26,up?1.88:.902,.14,.044,.051,skin);
   }
   section(0,.792,0,.193,.136,0,1.35,0,.235,.141,coat);
   section(0,1.347,0,.234,.139,0,1.443,0,.104,.098,coat);
   section(0,1.424,0,.082,.087,0,1.531,0,.079,.08,skin);
   section(0,1.49,.019,.072,.085,0,1.652,.01,.108,.114,skin);
   section(0,1.623,.003,.111,.119,0,1.716,.002,.085,.095,id%2?0x302921:coat);
   if(id%2===0)box(o,0,1.638,.113,.192,.018,.125,coat);
   if(!marshal){
     if(id===3){
       box(o,0,1.575,.209,.217,.133,.097,0x222327);
       box(o,0,1.573,.305,.124,.124,.12,0x393a38);box(o,0,1.573,.455,.135,.134,.23,0xb6b4a6);
       for(const z of [.387,.491,.58])box(o,0,1.573,z,.144,.144,.046,TRIM);
       box(o,0,1.573,.607,.112,.112,.014,0x243745);
       box(o,0,1.482,.41,.07,.063,.125,TRIM);
     }
     if(id===1){
       box(o,.26,1.9,.14,.017,.57,.017,0xe7dfc9);
       for(let i=0;i<3;i++)box(o,.46,2.151-.074*i,.14,.39,.075,.018,[0x252628,0xc3302f,0xfed452][i]);
     }
     if(id===5){
       box(o,0,1.895,.14,.69,.117,.029,0x384c80);
       for(const k of [-1,1]){
         box(o,k*.295,1.824,.134,.066,.233,.042,0x354879);
         box(o,k*.295,1.741,.134,.068,.025,.046,0xedeade);
       }
     }
     const trim=id%2?0xd1ccc1:0x49515a;
     section(0,.805,0,.198,.139,0,.851,0,.199,.14,0x212427);
     if(id===2||id===3||id===7){
       box(o,0,1.136,-.168,.332,.406,.145,0x30363a);
       box(o,0,1.023,-.251,.237,.153,.056,0x485358);
       for(const k of [-1,1])box(o,k*.132,1.27,.103,.041,.285,.038,0x40464a);
     }
     for(const k of [-1,1]){
       if(id%2)box(o,k*.041,1.59,.105,.023,.012,.012,0x493c34);
       if(id===0||id===4||id===1)box(o,k*.18,1.261,.085,.066,.059,.043,trim);
     }
     if(id%2===0||id===5){
       box(o,0,1.68,.101,.083,.031,.027,0xdfdfd6);
       section(0,1.632,.001,.112,.119,0,1.651,.006,.111,.116,0x23282b);
     }
     if(id===1||id===4||id===0){
       box(o,0,1.096,.145,.018,.46,.013,trim);
       box(o,-.079,1.319,.134,.071,.043,.023,0xca983c);
     }
     if(id%2===0)box(o,0,1.581,.122,.172,.04,.037,0x202429);
     if(id===4||id===2||id===7)for(const v of [-1,1])box(o,v*.111,1.58,0,.05,.106,.088,0xe39021);
     box(o,0,1.392,0,.305,.064,.252,id===4?0x587058:0x292e32);
     box(o,0,1.144,.141,.076,.114,.014,id%3?0xc6b49d:0x56839c);
   }
   if(seated)for(let i=torso;i<o.p.length;i+=3){
     o.p[i+1]-=.339;o.p[i+2]+=(o.p[i+1]-.62)*.125;
   }
   if(marshal){
     const tape=0xe8e7c8,black=0x252a30;
     for(const y of [.94,1.22])section(0,y,0,.232,.148,0,y+.053,0,.234,.149,tape);
     section(0,.85,0,.211,.145,0,.906,0,.216,.146,black);
     section(0,1.61,0,.131,.138,0,1.747,0,.088,.105,id?0xf2e8d6:0xe25319);
     box(o,.137,1.31,.136,.085,.116,.04,black);
     box(o,.164,1.39,.137,.013,.086,.013,black);
     for(const sign of [-1,1]){
       section(.11*sign,.27,0,.088,.106,.11*sign,.343,0,.091,.109,tape);
       section(.225*sign,1.284,.01,.093,.116,.239*sign,1.23,.02,.09,.11,tape);
       box(o,.114*sign,1.62,.005,.055,.13,.093,black);
     }
   }
   const mesh=finish(o);
   if(!marshal)mesh.setAttribute('pose',new T.BufferAttribute(new Uint8Array(o.p.length/3).fill(id),1));
   return mesh;
 }
 const spectators=[0x384961,0xb84131,0xddd7c7,0x394538,0x29313b,0xd79e42,0x536351,0x9dabae].map((coat,id)=>figure(coat,id));
 const marshals=[figure(0xf85c15,0,true),figure(0xe54816,2,true)];
 const campers=[
  (()=>{const o=part(),h=.975;
   prism(o,[[-2.5,.36],[2.5,.36],[2.5,1.02],[2.18,1.34],[1.62,2.04],[-2.46,2.04],[-2.5,1.9]],h);
   sideGlass(o,h,1.42,-2.2,1.44,1.9);slope(o,2.18,1.34,1.62,2.04,h-.09);endGlass(o,-2.55,h-.2,1.2,1.86);
   trimVan(o,h,2.5,-2.5,2.04);wheels(o,1.95,1.55,-1.5,.33);box(o,0,.44,2.53,1.86,.22,.1,TRIM);box(o,0,.44,-2.53,1.86,.22,.1,TRIM);
   return finish(o);})(),
  (()=>{const o=part(),h=1.15;
   prism(o,[[-3.3,.42],[3.3,.42],[3.3,1.08],[2.95,1.42],[2.72,1.46],[2.24,2.18],[2.62,2.24],[2.5,2.95],[-3.28,2.95],[-3.3,2.8]],h);
   sideGlass(o,h,-2.9,.4,1.72,2.42);sideGlass(o,h,1.5,2.2,1.5,2.02);slope(o,2.72,1.46,2.24,2.18,h-.1);endGlass(o,-3.35,h-.28,1.5,2.3);
   trimVan(o,h,3.3,-3.3,2.95);wheels(o,2.3,2.1,-1.9,.36);box(o,0,.5,3.33,2.2,.24,.1,TRIM);awning(o,h,-2.6,.6,2.78,1.6);
   return finish(o);})(),
  (()=>{const o=part(),h=1.15;
   prism(o,[[-3.1,.45],[2.55,.45],[3.1,.95],[3.1,1.85],[2.55,2.6],[-3.0,2.6],[-3.1,2.42]],h);
   sideGlass(o,h,-2.6,-1.3,1.55,2.2);sideGlass(o,h,-.6,.9,1.55,2.2);endGlass(o,3.15,.85,1.0,1.8);
   wheels(o,2.3,-.35,-.35,.35);box(o,0,.47,3.5,.1,.1,.85,TRIM);box(o,0,.3,3.85,.1,.6,.1,TRIM);
   return finish(o);})(),
  (()=>{const o=part(),h=1.03;
   prism(o,[[-2.85,.38],[2.85,.38],[2.85,1.08],[2.42,1.5],[1.92,2.55],[-2.8,2.55],[-2.85,2.4]],h);
   sideGlass(o,h,-1.9,-.6,1.62,2.18);sideGlass(o,h,.2,1.2,1.62,2.18);sideGlass(o,h,1.5,2.25,1.45,1.95);slope(o,2.42,1.5,1.92,2.55,h-.09);endGlass(o,-2.9,h-.25,1.3,2.0);
   trimVan(o,h,2.85,-2.85,2.55);wheels(o,2.06,1.75,-1.7,.34);box(o,0,.46,2.88,2.0,.22,.1,TRIM);awning(o,h,-2.4,.8,2.5,1.5);
   return finish(o);})(),
 ];
 const vanLength=[5.0,6.6,6.2,5.7];
 // What the field is full of: white first, then cream and silver, with a
 // scatter of darker coachbuilt bodies.
 const VAN_PAINT=[[0xf4f3ee,30],[0xe9e4d6,14],[0xd8d9d6,10],[0xb9bdc0,10],[0x8d9499,6],[0x24384f,5],[0x8f2a24,4],[0xd9a521,3],[0x3f5b46,3],[0x1b1d20,3],[0xc9c1a8,4],[0x5b7f95,3]];
 const vanPaint=r=>{let t=0;for(const v of VAN_PAINT)t+=v[1];let x=r*t;for(const v of VAN_PAINT){x-=v[1];if(x<=0)return v[0];}return VAN_PAINT[0][0];};

 // A stack of four tyres, standing on the origin, for the pit lane working area.
 const tyreStack=(()=>{const g=new T.CylinderGeometry(.34,.34,1.02,12);g.translate(0,.51,0);g.computeBoundingSphere();return g;})();
 // A pit trolley: a low box on castors.
 const trolley=(()=>{const g=new T.BoxGeometry(1.5,.72,.78);g.translate(0,.48,0);g.computeBoundingSphere();return g;})();
 // One horn, mouth towards local +z, apex on the origin so it can be hung off a pole.
 const horn=(()=>{const g=new T.ConeGeometry(.25,.6,10,1,true);g.rotateX(-Math.PI/2);g.translate(0,0,.3);g.computeBoundingSphere();return g;})();

 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
 // Braking boards: white enamel with a black numeral, in the order 200/150/100/50.
 const BOARDS=[200,150,100,50];
 const boardTex=canvas(1024,128,g=>{
  BOARDS.forEach((n,i)=>{
   const x=i*256;
   g.fillStyle='#23282b';g.fillRect(x,0,256,128);
   g.fillStyle='#efede4';g.fillRect(x+7,7,242,114);
   g.fillStyle='#15171a';g.font='bold 96px Arial';g.textAlign='center';g.textBaseline='middle';
   g.fillText(String(n),x+128,68);
   const film=g.createLinearGradient(0,60,0,128);
   film.addColorStop(0,'rgba(115,97,69,0)');film.addColorStop(1,'rgba(73,54,33,.53)');
   g.fillStyle=film;g.fillRect(x,60,256,68);
   g.fillStyle='rgba(87,72,50,.42)';for(let j=0;j<244;j++)g.fillRect(x+(j*177)%256,126-((j*43)%127)**2/362,1+j%5,1+j%3);
  });
 });
 const boardUV=n=>{const i=Math.max(0,BOARDS.indexOf(n));return [i/4,0,(i+1)/4,1];};
 // Tyre stacks, two columns to the tile: one red, one white, four tyres high.
 const tyreTex=canvas(256,128,g=>{
  for(let i=0;i<2;i++){
   const x=i*128;
   g.fillStyle='#141415';g.fillRect(x,0,128,128);
   for(let k=0;k<4;k++){
    const y=k*32,grd=g.createLinearGradient(0,y,0,y+30);
    grd.addColorStop(0,'rgba(255,255,255,.22)');grd.addColorStop(.42,'rgba(255,255,255,0)');grd.addColorStop(1,'rgba(0,0,0,.40)');
    g.fillStyle=i?'#e7e3d8':'#b9261d';g.fillRect(x+4,y+2,120,27);
    g.fillStyle=grd;g.fillRect(x+4,y+2,120,27);
    g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x+4,y+29,120,3);
   }
  }
 });
 tyreTex.wrapS=T.RepeatWrapping;
 return {spectators,marshals,campers,vanLength,vanPaint,horn,tyreStack,trolley,boardTex,boardUV,tyreTex,BOARDS};
})();