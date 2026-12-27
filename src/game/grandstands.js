// GP stands. Dimensions in metres in the scene frame (x, elevation, -north).
// Use the LoD2 roof outline to locate the cantilever, not a solid wall to ground.
function grandstandDetail(scene,quad,item,cube){
 const T=THREE,steel=0x45515b,light=0xa5aeb1,ink=0x202932;
 const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
 function beam(a,b,w,c=steel){
   v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=v.length();if(len<.01)return;
   q.setFromUnitVectors(up,v.normalize());e.setFromQuaternion(q,'YXZ');
   item('standSteel',cube,c,a.map((x,i)=>(x+b[i])/2),[w,len,w],-e.y,e.z,e.x);
 }
 const add=(p,y)=>[p[0],p[1]+y,p[2]];
 function emblem(pos,yaw,r){
   const dir=[Math.cos(yaw),0,Math.sin(yaw)];
   const ring=t=>[pos[0]+r*Math.sin(t)*dir[0],pos[1]+r*Math.cos(t),pos[2]+r*Math.sin(t)*dir[2]];
   for(let i=0;i<40;i++)beam(ring(i*Math.PI/20),ring((i+1)*Math.PI/20),r*.083,light);
   for(let i=0;i<3;i++){
     const angle=i*2*Math.PI/3;
     const hub=t=>ring(t).map((x,j)=>mix(pos[j],x,.115));
     quad('standRoof',hub(angle-1.18),ring(angle),hub(angle+1.18),pos,0xc4cbca);
   }
 }
 // T4a. The 105-point roof ring in CITY_SURFACES has a roughly 35 m
 // outside radius. A lower fan, open concourse and upper deck sit below it.
 function arena(){
   const point=(a,r,h)=>[-334+r*Math.sin(a),h,356-r*Math.cos(a)];
   const from=-1.32,to=.93,n=36;
   const height=r=>630.03+(r-35)*.10;
   function tier(start,end,r0,h,rows,dr,dh){
     for(let j=0;j<n;j++){
       const l=mix(start,end,j/n),r=mix(start,end,(j+1)/n);
       const edge=(a,k,y=0)=>point(a,r0-k*dr,h+dh*k+y);
       for(let k=0;k<rows;k++){
         const a=edge(l,k),b=edge(r,k),c=edge(r,k+1),d=edge(l,k+1);
         quad('bleachers',a,b,add(c,-dh),add(d,-dh),0x969994);
         quad('bleachers',add(d,-dh),add(c,-dh),c,d,0x696f74);
         if(j%7===3)continue;
         const left=edge(l,k+.61),right=edge(r,k+.61);
         quad('seats',left,right,add(right,.37),add(left,.37),0x285485);
         const u=((j*13+k*7)%21)/CrowdAtlas.CELLS,f=u+(r-l)*(r0-dr*k)/(.57*CrowdAtlas.CELLS);
         const v=1-((k*5+j*7)%CrowdAtlas.STRIPS+1)/CrowdAtlas.STRIPS;
         const x=edge(l,k+.34),y=edge(r,k+.34),t=v+1/CrowdAtlas.STRIPS;
         quad('crowd',add(x,-.16),add(y,-.16),add(y,.87),add(x,.87),0xffffff,[[u,v],[f,v],[f,t],[u,t]]);
       }
       const A=edge(l,0),B=edge(r,0);
       quad('fascia',add(A,-(r0>30?10:1.5)),add(B,-(r0>30?10:1.5)),B,A,r0>30?0x636971:ink);
       beam(add(A,.91),add(B,.91),.057,light);beam(A,add(A,.91),.065);
       if(j%7===3)beam(add(A,.8),add(edge(l,rows),.8),.07,light);
       if(j===0||j===n-1){
         const a=j? r:l,back=edge(a,rows);
         quad('bleachers',edge(a,0),back,add(back,-rows*dh-1.3),edge(a,0,-1.3),steel);
       }
       if(r0<30){
         const backA=edge(l,rows),backB=edge(r,rows);
         quad('fascia',add(backA,-15),add(backB,-15),backB,backA,0x353f47);
         quad('fascia',add(A,-1.5),add(B,-1.5),add(backB,-rows*dh-1.5),add(backA,-rows*dh-1.5),0x2b343b);
         if(!(j%3))beam(add(A,-4.4),add(A,-1.45),.32);
       }
     }
   }
   tier(from-.04,to+.08,31.4,611.2,13,.76,.374);
   tier(from+.13,to-.13,25.2,619.6,14,.80,.439);
   // Curved roof, radial girders, splayed supports and rear drum with portholes.
   for(let j=0;j<n;j++){
     const a=mix(from,to,j/n),b=mix(from,to,(j+1)/n);
     const P=(t,r,d=0)=>point(t,r,height(r)-d);
     quad('standRoof',P(a,13),P(b,13),P(b,35),P(a,35),0xe1e0d6);
     quad('standRoof',P(a,13,.34),P(b,13,.34),P(b,35,.34),P(a,35,.34),0xabb2b3);
     quad('standRoof',P(a,35),P(b,35),P(b,35,.61),P(a,35,.61),steel);
     quad('fascia',point(a,13,610),point(b,13,610),P(b,13),P(a,13),0x8d969c);
     if(j%3===0||j===n-1){
       const angle=j===n-1?b:a;
       beam(P(angle,13,.5),P(angle,35,.5),.33);
       beam(point(angle,14,624.7),P(angle,14,.3),.28);
       if(j%6===0)beam(point(angle,22,619.5),P(angle,31,.4),.32);
       const o=point(angle,13.1,627);
       for(let k=0;k<12;k++){
         const rim=f=>point(angle+.043*Math.sin(f),13.07,627+.56*Math.cos(f));
         quad('fascia',o,rim(k*Math.PI/6),rim((k+1)*Math.PI/6),o,ink);
       }
     }
     for(const d of [17,24,31])beam(P(a,d,.54),P(b,d,.54),.14);
   }
   for(const a of [-.73,.19]){
     const sign=new T.Mesh(new T.PlaneGeometry(10.2,1.28),Gfx.textMat('Mercedes-Benz','#202932','#edf0ed','56px Georgia',768,96));
     sign.position.set(...point(a,25.29,618.85));sign.rotation.y=Math.PI-a;
     scene.add(sign);
   }
   for(const a of [-.988,-.27,.451])emblem(point(a,25.34,618.85),a,.59);
 }
 function mainBay(j,a,b,roof,section){
   const front=t=>roof(t,-.23,.13),back=t=>roof(t,-.08,.13);
   // Dark cantilever above the foremost seats. The return hides the underside.
   const A=front(a),B=front(b);
   quad('standRoof',A,B,back(b),back(a),0x858d8e);
   quad('fascia',A,B,add(B,-.49),add(A,-.49),0x273238);
   quad('standRoof',add(A,-.49),add(B,-.49),add(back(b),-.24),add(back(a),-.24),0x474d50);
   const at=(x,d)=>roof(a,x,d);
   if(j%3===1){
     beam(A,at(.98,.48),.21);
     beam(add(A,-.53),at(.98,2.0),.165);
     for(let k=0;k<12;k++){
       const node=i=>at(-.23+1.21*i/12,i%2?.68+i*.11:.43);
       beam(node(k),node(k+1),.105);
     }
     beam(section(a,.96,-.7),at(.96,.49),.46);
     item('standSteel',cube,0xc1c7c7,add(A,-.72),[1.07,.27,.37],-.78);
   }
   // Glazed rear hospitality band, plus the front railing above the toe wall.
   quad('fascia',section(a,1,1.2),section(b,1,1.2),roof(b,1,.36),roof(a,1,.36),j%2?0x465459:0x39494f);
   beam(section(a,1,1.1),section(b,1,1.1),.12,light);
   beam(section(a,.01,1.39),section(b,.01,1.39),.058,light);
   beam(section(a,.01,.69),section(a,.01,1.39),.075);
   if(j%9===0){
     for(const t of [a,b]){
       beam(section(t,0,.9),section(t,.98,.9),.076,light);
       for(let k=0;k<=6;k++)beam(section(t,k/6,0),section(t,k/6,.94),.06,light);
     }
   }
 }
 arena();
 return {mainBay};
}
