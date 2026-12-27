// Temporary service compounds. Stations are chosen on the infield side of
// the surveyed GP outline. These are representative race-weekend structures.
function raceWeekend(item,cube,site=()=>{},panel=()=>{}){
 const steel=0x788186,dark=0x292f33,white=0xe3e1d9,windowTint=0x334752,red=0xa33227;
 const sites=[[500,1],[600,2],[640,0],[740,2],[820,1],[900,3],[920,0],[940,2],[1260,0],
   [1580,2],[1620,1],[2440,2],[2500,1],[2600,3],[2680,2],[2700,0],[2720,1],[2740,2],
   [3060,0],[3260,2],[3320,1],[3340,2],[3900,1],[3920,0],[3940,2]];
 const accepted=[];
 const wheel=new THREE.CylinderGeometry(.45,.45,.35,12);
 const hub=new THREE.CylinderGeometry(.242,.242,.39,10);
 for(const [s,type] of sites){
   const p=Course.road.at(s),d=Course.limits(p,s,false,1)+13;
   const origin=Ground.onPath(p,d),[x,,z]=origin;
   // Local X runs along the track, Z faces the racing surface.
   const yaw=p.yaw+Math.PI/2,co=Math.cos(yaw),si=Math.sin(yaw);
   const point=(u,v)=>[x+co*u-si*v,z+si*u+co*v];
   let hi=-Infinity,lo=Infinity,safe=true;
   for(const u of [-7,0,7])for(const v of [-4,0,4]){
     const [a,b]=point(u,v),h=Ground.heightAt(a,-b),hit=Course.projectRoad(a,-b);
     if(!Number.isFinite(h)||hit&&hit.gap<Course.limits(hit.p,hit.s,false,hit.d<0?-1:1)+2)safe=false;
     hi=Math.max(h,hi);lo=Math.min(h,lo);
   }
   if(!safe||hi-lo>1.55||accepted.some(a=>Math.hypot(a[0]-x,a[1]-z)<16))continue;
   accepted.push([x,z,s,hi-lo]);NaturalLight.stamp(x,z,7,128);
   const body=(u,y,v,w,h,t,col,tilt=0,roll=0)=>{
     const [a,b]=point(u,v);
     item('venueService',cube,col,[a,hi+y,b],[w,h,t],yaw,roll,tilt);
   };
   const foot=(u,v,w,t,top,color)=>{
     const [a,b]=point(u,v),ground=Ground.heightAt(a,-b)-hi-.08;
     if(Number.isFinite(ground)&&ground<top)body(u,(top+ground)/2,v,w,top-ground,t,color);
   };
   // Paved work pads and bollards align with the service front.
   // Lay the apron into the sloping mesh rather than a floating rectangle.
   site([point(-7.6,-3.8),point(7.6,-3.8),point(7.6,4.9),point(-7.6,4.9)],true);
   const groundY=(u,v)=>{const [a,b]=point(u,v);return Ground.heightAt(a,-b)-hi};
   for(const u of [-6.45,6.45]){
     const base=groundY(u,3.81);
     body(u,base+.41,3.81,.137,.82,.137,0xc79831);
     body(u,base+.69,3.81,.144,.125,.144,dark);
     body(u,base+.046,3.81,.31,.092,.31,0x545a57);
   }
   const caseBox=(u,v,w,h,paint)=>{
     const bottom=groundY(u,v);
     body(u,bottom+h*.5,v,w,h,.71,paint);
     for(const k of [-1,1]){
       body(u+k*(w*.5-.03),bottom+h*.5,v,.054,h,.745,steel);
       body(u+k*w*.26,bottom+h*.79,v+.373,.11,.125,.04,0xb1b3ae);
     }
     body(u,bottom+h*.8,v,w,.038,.749,steel);
     body(u,bottom+h+.022,v,w+.012,.044,.735,0x545960);
   };
   const height=type===3?5.8:3.12,y=Ground.heightAt(x,-z)-hi;
   const accent=[0x294a65,red,0x465d4d,0x253445][s/20%4];
   if(type===0||type===3){
     // Race control cabins. A recessed ribbon of glazing under an overhang,
     // air handling units, access stairs, service doors and antenna cluster.
     foot(0,0,11.2,5.2,.35,0x686a66);
     body(0,height/2+.18,0,11.65,height-.36,5.5,white);
     for(const y of type===3?[1.9,4.75]:[2.0]){
       body(-.7,y,2.769,9.35,1.37,.079,dark);
       for(let i=0;i<7;i++){
         body(-4.66+i*1.32,y,2.822,1.234,1.23,.04,i===1||i===5?0x59707c:windowTint);
         body(-4.66+i*1.32,y+.415,2.848,1.23,.04,.032,steel);
       }
       for(const k of [-1,1]){
         body(k*5.84,y,0,.08,1.46,4.9,dark);
         for(let i=-1;i<=1;i++)body(k*5.9,y,i*1.55,.055,1.3,1.46,windowTint);
       }
       body(0,y-.88,2.8,11.66,.21,.13,accent);body(0,y+.81,2.81,11.9,.15,.68,steel);
     }
     body(4.88,1.43,2.81,1.26,2.45,.12,0x454f54);body(4.88,1.87,2.89,.87,.91,.08,windowTint);
     body(0,height+.13,0,12.25,.28,6.19,0x525b5e);
     for(let i=0;i<2;i++){
       body(-4+i*1.84,height+.65,-.4,1.57,.77,1.54,0xb5b6af);
       body(-4+i*1.84,height+.65,.387,1.36,.53,.055,0x444b50);
     }
     for(let i=0;i<4;i++)foot(4.88,3.03+i*.255,1.54,.27,.37-.13*i,steel);
     body(3.72,height+1.98,0,.055,4,.055,steel);body(3.72,height+3.55,0,1.49,.047,.05,dark);
   }else if(type===1){
     // Wheeled equipment trailer with roll-up shutter, cab and louvres.
     body(-1,y+2.2,0,9.7,2.83,2.76,white);
     body(-1,y+1.08,0,9.72,.32,2.81,accent);
     body(5,y+1.95,0,2.1,2.59,2.48,accent);body(5,y+2.47,0,2.13,1.03,2.5,windowTint);
     body(.1,y+.79,0,11.92,.35,2.55,dark);
     for(let i=0;i<5;i++)body(-4.89+i*1.88,y+2.39,1.39,.05,2.18,.044,steel);
     for(const u of [-4.4,-3.26,3.5,5.1])for(const v of [-1.18,1.18]){
       const [a,b]=point(u,v),h=Ground.heightAt(a,-b)-hi;
       item('venueTyre',wheel,0x191d20,[a,hi+h+.441,b],[1,1,1],yaw,0,Math.PI/2);
       item('venueHub',hub,steel,[a,hi+h+.441,b],[1,1,1],yaw,0,Math.PI/2);
     }
   }else{
     // Temporary double peaked paddock canopy and ballast blocks.
     for(const u of [-3,3]){
       for(const sign of [-1,1]){
         body(u+sign*1.54,3.79,0,3.45,.16,6.15,white,0,-sign*.40);
         for(const v of [-2.9,2.9])foot(u+sign*2.92,v,.089,.09,3.21,steel);
       }
       body(u,1.59,-2.93,6,3.17,.07,0xbcbcb3);
       body(u,3.08,2.99,6,.39,.14,accent);
       body(u-1.1,.66,1,2.41,1.3,1.45,steel);
       body(u+.99,.49,.46,1.35,.97,1.57,dark);
       body(u+.99,1.02,.46,1.41,.094,1.6,white);
     }
   }
   if(type===0||type===3){
     // External equipment riser and ladder, service walk, roof safety rails.
     for(const u of [2.18,2.7])body(u,height*.5+.68,2.98,.05,height+1.07,.061,steel);
     for(let j=0;j<Math.ceil(height/.34);j++)body(2.44,.26+j*.34,2.985,.56,.036,.047,steel);
     body(-1.88,.17,3.37,7.93,.18,1.18,0x737675);
     for(const k of [-1,1]){
       for(let j=0;j<=4;j++)body(-5.83+j*2.915,height+.774,k*2.83,.047,1.02,.055,steel);
       for(const y of [.79,1.27]){
         body(-1.98,height+y,k*2.83,7.76,.043,.048,steel);
         body(4.5,height+y,k*2.83,2.76,.043,.048,steel);
         body(k*5.83,height+y,0,.05,.047,5.68,steel);
       }
     }
     for(let j=0;j<9;j++)body(-5.2+j*.732,.59,2.81,.56,.43,.085,j%2?steel:dark);
     if(type===3||s===2700||s===3920){
       // Raised TV rostrum. Hood, lens, pan head and braced tripod.
       const u=.36,v=1.84,h=height+.28;
       body(u,h+.09,v,2.49,.16,1.64,dark);
       for(const k of [-1,1]){
         body(u+k*.277,h+.68,v,.059,1.17,.069,steel,0,k*.43);
         body(u+k*1.16,h+1.42,v-.66,.07,2.81,.07,steel);
         body(u+k*1.16,h+2.2,v-.25,.055,1.22,.06,white,.83);
       }
       body(u,h+1.24,v,.32,.21,.27,dark);
       body(u,h+1.57,v,.57,.51,1.02,0x353739);
       body(u,h+1.59,v+.65,.47,.36,.28,0x171a1c);
       body(u,h+1.59,v+.8,.29,.28,.036,windowTint);
       body(u,h+2.9,v,2.57,.14,2.1,accent,-.095);
       for(let j=0;j<4;j++)body(-1.9,height+.61,-1.98+j*.38,2.55,.048,.37,windowTint,-.14);
     }
   }else if(type===1){
     // Lift gate, door bars, side mirrors, marker lights and open work awning.
     for(const k of [-1,1]){
       body(-5.89,y+2.25,k*.65,.085,2.5,1.23,0xa0a4a3);
       body(-5.97,y+2.21,k*.33,.06,2.37,.058,dark);
       body(-5.88,y+.84,k*.92,.078,.16,.42,red);
       body(5.72,y+2.91,k*1.4,.06,.06,.49,steel);
       body(5.71,y+2.69,k*1.63,.27,.46,.1,dark);
       body(5.37,y+2.22,k*1.26,.071,2.1,.04,accent);
     }
     for(let j=0;j<8;j++)body(6.068,y+1.17+j*.086,0,.053,.042,1.32,steel);
     if(s!==3900){
       body(-1.42,y+3.34,2.61,7.98,.113,2.57,0xcacac2,.153);
       body(-1.42,y+3.02,3.88,7.99,.27,.085,accent);
       for(const u of [-5.27,2.42])foot(u,3.8,.067,.067,y+3.1,steel);
     }
     caseBox(-3.96,2.72,1.49,.81,accent);caseBox(-2.24,2.84,1.33,1.06,dark);
     caseBox(.71,2.72,1.17,.64,steel);
   }else{
     // Open sides, contrasting back panels and diagonal truss braces.
     for(const u of [-3,3]){
       for(const k of [-1,1]){
         body(u+k*2.24,2.61,2.86,.063,1.74,.066,steel,0,-k*.78);
         body(u+k*2.89,1.38,-1.6,.051,2.73,2.72,u>0?accent:0xadada6);
         foot(u+k*2.77,2.72,.34,.43,.47,0x888984);
       }
       body(u,2.18,-2.871,4.23,.77,.075,accent);
       for(let j=0;j<3;j++)body(u+j*.9-.69,2.17,-2.818,.57,.14,.038,white);
     }
     caseBox(-.86,3.46,1.29,.87,dark);
     if(s%40===0)caseBox(1.14,3.62,1.74,.73,accent);
   }
   const board=(u,y,v,w,label)=>{
     const at=(a,b)=>{const [px,pz]=point(u+a,v);return [px,hi+y+b,pz]};
     panel(label,at(-w/2,-w/12),at(w/2,-w/12),at(w/2,w/12),at(-w/2,w/12));
   };
   if(type===0||type===3){
     board(-2.11,type===3?3.33:.86,2.92,3.72,type===3?0:1);
     body(4.48,1.14,2.951,.067,.416,.043,white);
     body(4.83,2.74,2.92,1.57,.108,.36,steel);
     for(const u of [-5.31,1.89])body(u,2.88,2.944,.62,.085,.125,0xe8e7d9);
   }else if(type===1){
     board(-1.63,y+2.545,1.46,3.86,2);
     body(5.08,y+1.89,1.262,1.26,.084,.083,steel);
     body(4.51,y+1.56,1.278,.272,.072,.065,dark);
     body(-.69,y+.7,1.341,4.65,.225,.242,steel);
     for(const u of [-5.58,-1,2.91,5.64])body(u,y+1.04,1.43,.182,.074,.069,0xf0a42c);
   }else{
     board(-3,3.08,3.068,2.185,3);
     board(3,3.08,3.068,2.185,1);
     for(const u of [-4.75,3.6]){
       body(u,1.354,.96,.65,.075,.495,0x17191d);
       body(u,1.611,.829,.649,.467,.055,0x25272a,-.093);
       body(u,1.624,.865,.589,.402,.051,windowTint,-.093);
     }
   }
   // Merge narrow fittings with other parts in the same service compound.
   if(type===1){
     for(let k=0;k<4;k++)body(-4.23+k*2,y+1.94,1.406,1.83,.12,.038,accent);
     for(const k of [-1,1])body(6.07,y+1.4,k*.88,.041,.14,.31,0xe0d792);
   }
   if(type===0||type===3){
     for(let k=0;k<14;k++)body(k*.83-5.36,height+.257,0,.04,.05,5.98,steel);
     for(let j=0;j<6;j++)body(-4,height+.422+.08*j,.46,1.19,.045,.085,dark);
     foot(-6.55,2,.128,.128,9.16,steel);
     for(let j=0;j<3;j++)body(-6.55+(j-1)*.66,9,2,.61,.4,.28,0xd3d7cd,.38);
   }
 }
 return accepted;
}
