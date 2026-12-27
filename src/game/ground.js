// One elevation surface for pavement, pit lane, scenery and contact sampling.
const Ground=(()=>{
  function unpack(text,Type){const chars=atob(text),bytes=new Uint8Array(chars.length);for(let i=0;i<chars.length;i++)bytes[i]=chars.charCodeAt(i);return new Type(bytes.buffer)}
  const v=unpack(GROUND_TIN.v,Int32Array),faces=unpack(GROUND_TIN.i,Uint32Array),surface=unpack(GROUND_TIN.m,Uint8Array);
  // The surveyed TIN contains five longitudinal strips. Move the interior
  // vertices before spatial indexing, so cameras, shadows and tyres agree.
  const panelUV=new Map(),panelFaces=new Set();
  for(const {first,last,rows} of Course.bowls){
    for(const {i,xs,ys} of rows){
      const p=Course.road.pts[i];
      for(let lane=1;lane<=3;lane++){
        const id=4+lane*Course.road.N+i,k=3*id;
        const orig=(lane-2)*.41*p.w,cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
        if(Math.hypot(v[k]*.001-p.x-orig*cs,v[k+2]*.001-p.z+orig*sn)>.008)
          throw Error('TIN strip mismatch at '+i+' lane '+lane);
        v[k]=Math.round((p.x+xs[lane]*cs)*1000);
        v[k+1]=Math.round((p.h+ys[lane])*1000);
        v[k+2]=Math.round((p.z-xs[lane]*sn)*1000);
        if(lane<=2&&i>=first&&i<=last)panelUV.set(id,[lane-1,(i-first)/4]);
      }
    }
  }
  // A few cells contain survey infill points in addition to the five
  // regular columns. Warp these along with the cell to prevent inverted
  // triangles, isolated asphalt patches and spikes under the wheels.
  const innerId=id=>{
    const k=id-4,lane=Math.floor(k/Course.road.N),i=k%Course.road.N;
    return lane>=1&&lane<=3&&Course.bowls.some(b=>i>=b.first-3&&i<=b.last+3);
  };
  const extra=new Set();
  for(let f=0;f<surface.length;f++){
    const a=faces[3*f],b=faces[3*f+1],c=faces[3*f+2];
    if(!innerId(a)&&!innerId(b)&&!innerId(c))continue;
    for(const id of [a,b,c])if(id>=5*Course.road.N+32)extra.add(id);
  }
  for(const id of extra){
    const k=3*id,hit=Course.projectRoad(v[k]*.001,v[k+2]*.001);
    if(!hit)continue;
    const section=Course.bowlAt(hit.s);
    if(!section)continue;
    const d=hit.d/hit.p.w,old=[-1,-.41,0,.41,1];
    const j=old.findIndex((x,n)=>n<4&&d>=x&&d<old[n+1]);
    if(j<0)continue;
    const f=(d-old[j])/(old[j+1]-old[j]);
    function vertex(row){
      const p=Course.road.pts[row.i],dist=mix(row.xs[j],row.xs[j+1],f);
      return [p.x+dist*Math.cos(p.yaw),p.h+mix(row.ys[j],row.ys[j+1],f),p.z-dist*Math.sin(p.yaw)];
    }
    const a=vertex(section.a),b=vertex(section.b);
    for(let n=0;n<3;n++)v[k+n]=Math.round(mix(a[n],b[n],section.t)*1000);
    if(section.slab&&j===1)panelUV.set(id,[f,section.phase/4]);
  }
  // Put the original triangles in their own draw group. No decal above
  // the asphalt, which would clip at the fold or float on the exit.
  for(let f=0;f<surface.length;f++){
    if(panelUV.has(faces[3*f])&&panelUV.has(faces[3*f+1])&&panelUV.has(faces[3*f+2]))
      panelFaces.add(f);
  }
  const decks=Course.decks.map(([a,b,run])=>{
    const first=a-run,last=b+run,p=Course.road.at((a+b)*.5);
    return {first,last,x:p.x,z:p.z,radius:(last-first)*.5+29};
  });
  const buckets=new Map(),scale=24;
  const key=(x,z)=>(x+512)*2048+z+512;
  const bins=(a,b,c)=>[Math.floor(Math.min(a,b,c)/24000),Math.floor(Math.max(a,b,c)/24000)];
  for(let f=0;f<surface.length;f++){
    const i=faces[3*f]*3,j=faces[3*f+1]*3,k=faces[3*f+2]*3;
    const [x0,x1]=bins(v[i],v[j],v[k]),[z0,z1]=bins(v[i+2],v[j+2],v[k+2]);
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const id=key(x,z);let arr=buckets.get(id);if(!arr){arr=[];buckets.set(id,arr)}arr.push(f);}
  }
  function terrainHeight(x,z){
    const list=buckets.get(key(Math.floor(x/scale),Math.floor(z/scale)));if(!list)return NaN;
    x*=1000;z*=1000;
    for(const f of list){
      const a=faces[3*f]*3,b=faces[3*f+1]*3,c=faces[3*f+2]*3;
      const dx=x-v[a],dz=z-v[a+2],bx=v[b]-v[a],bz=v[b+2]-v[a+2],cx=v[c]-v[a],cz=v[c+2]-v[a+2];
      const det=bx*cz-bz*cx;if(Math.abs(det)<.01)continue;
      const u=(dx*cz-dz*cx)/det,w=(bx*dz-bz*dx)/det;
      if(u>=-1e-6&&w>=-1e-6&&u+w<=1.000001)return (v[a+1]+u*(v[b+1]-v[a+1])+w*(v[c+1]-v[a+1]))/1000;
    }
    return NaN;
  }
  function deckHeight(p,d,base){
    const side=Math.sign(d),edge=Course.limits(p,p.station,false,side);
    const delta=Math.abs(d)-p.w;
    if(delta<=0||Math.abs(d)>edge+.55)return base;
    const weight=Course.deckAt(p.station)*smooth(clamp((edge+.55-Math.abs(d))/.55,0,1));
    const shoulder=p.h+Course.crossHeight(p,side*p.w)-Math.min(delta,edge-p.w)*.012;
    return mix(base,Math.max(base,shoulder),weight);
  }
  function heightAt(x,z){
    const base=terrainHeight(x,z);
    for(const deck of decks){
      if(Math.hypot(x-deck.x,z-deck.z)>deck.radius)continue;
      let best=null,gap=Infinity;
      for(let s=deck.first;s<=deck.last;s+=3){
        const p=Course.road.at(s),dist=(x-p.x)**2+(z-p.z)**2;
        if(dist<gap){best=p;gap=dist;}
      }
      const st=best.station+(x-best.x)*best.tx+(z-best.z)*best.tz,p=Course.road.at(st);
      const d=(x-p.x)*p.tz-(z-p.z)*p.tx;
      return deckHeight(p,d,base);
    }
    return base;
  }
  function onPath(p,d,up=0){const x=p.x+Math.cos(p.yaw)*d,z=p.z-Math.sin(p.yaw)*d;const h=heightAt(x,z);return [x,(Number.isFinite(h)?h:p.h+Course.crossHeight(p,d))+up,-z]}
  function slabMaterial(){
    const T=THREE,c=document.createElement('canvas'),w=c.width=512,h=c.height=2048;
    const ctx=c.getContext('2d'),img=ctx.createImageData(w,h);
    let seed=1654;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    // Four adjacent panels, transverse seals and two worn tyre paths.
    for(let y=0;y<h;y++){
      const streak=rand()*4-2,dy=Math.min(y%512,511-y%512);
      for(let x=0;x<w;x++){
        const dx=Math.min(x,w-1-x),grain=rand(),u=x/w;
        const track=Math.exp(-65*(u-.23)**2)+.8*Math.exp(-59*(u-.77)**2);
        const noise=Math.sin(.053*x+.012*y)+Math.sin(.093*x-.024*y)+Math.sin(x*.47);
        const joint=dy<2+2*grain?60:dy<8?15:0;
        const l=[138,122,134,145][y>>9]+grain*22-11+noise*2+streak
          -track*(22+6*Math.sin(y*.006))-joint-(dx<3?48:dx<13?8:0)-(rand()<.012?24:0);
        const i=(y*w+x)*4;
        img.data[i]=l+5;img.data[i+1]=l;img.data[i+2]=l-10;img.data[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    ctx.strokeStyle='rgba(47,43,38,.42)';ctx.lineWidth=1.7;
    for(let i=0;i<16;i++){
      let x=rand()*w,y=512*Math.floor(rand()*5),step=y<h?1:-1;
      ctx.beginPath();ctx.moveTo(x,y);
      for(let j=0;j<22;j++){x+=rand()*12-6;y+=rand()*11*step;ctx.lineTo(x,y)}
      ctx.stroke();
    }
    const map=new T.CanvasTexture(c);
    map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    return new T.MeshStandardMaterial({map,roughness:.87,envMapIntensity:.30,side:T.DoubleSide});
  }
  // Split only faces at the surveyed asphalt edge. Keep each interpolated
  // point on the original TIN plane so collision heights and shadows agree.
  // The bowls, pit entrance, and unreviewed sections keep their own topology.
  function edgeCuts(){
    const candidates=new Set(),cuts=new Map(),extra=[],cache=new Map();
    const {road}=Course;
    for(const p of road.pts){
      if((p.alignment===undefined&&(p.s<3975||p.s>4195))||p.s>=24671)continue;
      const reach=Course.serviceApron(p.s)>0||Course.gpBranch(p.s)>0?23:12;
      for(let x=Math.floor((p.x-reach)/scale);x<=Math.floor((p.x+reach)/scale);x++)
      for(let z=Math.floor((p.z-reach)/scale);z<=Math.floor((p.z+reach)/scale);z++)
       for(const f of buckets.get(key(x,z))||[])candidates.add(f);
    }
    function vertex(id){
      if(cache.has(id))return cache.get(id);
      const h=Course.projectRoad(v[id]*.001,v[id+2]*.001);
      const active=h&&h.s<24671&&(road.pts[Math.round(h.s/road.step)%road.N].alignment!==undefined||h.s>=3980&&h.s<4190);
      // Use a few cm of overlap under the kerb. Leave other road surfaces
      // alone when an apron or a branch crosses a road boundary.
      const apron=!h?0:h.d<0?Course.serviceApron(h.s):h.s>=4092&&h.s<4188?
        Math.max(0,Course.limits(h.p,h.s,false,1)-h.p.w):Course.gpBranch(h.s);
      const point={id,active,apron,gap:h?h.gap-h.p.w-apron-.055:1000};
      cache.set(id,point);return point;
    }
    for(const f of candidates){
      if(surface[f]>1||panelFaces.has(f))continue;
      const tri=[0,1,2].map(i=>vertex(3*faces[3*f+i]));
      // Keep interior triangles when the extended boundary is far from the paint.
      if(!tri.some(p=>p.active&&p.gap<3.4&&p.gap> -3.4-p.apron))continue;
      if(tri.every(p=>p.gap<=0)){
        if(!surface[f])cuts.set(f,[[1,...tri.map(p=>p.id)]]);
        continue;
      }
      if(tri.every(p=>p.gap>=0)){
        if(surface[f])cuts.set(f,[[0,...tri.map(p=>p.id)]]);
        continue;
      }
      const parts=[[],[]];
      for(let i=0;i<3;i++){
        const a=tri[i],b=tri[(i+1)%3],inside=a.gap<0;
        parts[+inside].push(a.id);
        if(inside===(b.gap<0))continue;
        const t=a.gap/(a.gap-b.gap),id=v.length+3*extra.length;
        extra.push({a:a.id,b:b.id,t});
        parts[0].push(id);parts[1].push(id);
      }
      const slices=[];
      for(const [type,poly] of parts.entries())
        for(let j=2;j<poly.length;j++)slices.push([type,poly[0],poly[j-1],poly[j]]);
      cuts.set(f,slices);
    }
    return {cuts,extra};
  }
  function draw(scene,terrainMap,asphaltMap,nearest){
    const T=THREE,groups=new Map(),[x0,z0,g,nx,nz]=COURSE_DATA.ground;
    const mats=[SurfaceFilms.terrain(terrainMap),SurfaceFilms.pavement(1,asphaltMap),SurfaceFilms.pavement(2,asphaltMap),slabMaterial()];

    mats.forEach(m=>NaturalLight.contact(m));
    const roadOffsets=new Map();
    const {cuts,extra:seams}=edgeCuts();
    const normals=new Float32Array(v.length+seams.length*3);
    for(let f=0;f<surface.length;f++){
      const a=faces[f*3]*3,b=faces[f*3+1]*3,c=faces[f*3+2]*3;
      const ux=(v[b]-v[a])*.001,uy=(v[b+1]-v[a+1])*.001,uz=(v[a+2]-v[b+2])*.001;
      const vx=(v[c]-v[a])*.001,vy=(v[c+1]-v[a+1])*.001,vz=(v[a+2]-v[c+2])*.001;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(const k of [a,b,c]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}
    }
    for(let i=0;i<v.length;i+=3){const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;for(let j=0;j<3;j++)normals[i+j]/=length;}
    const positions=new Float64Array(normals.length);positions.set(v);
    for(const [i,{a,b,t}] of seams.entries())for(let j=0;j<3;j++){
      const k=v.length+i*3+j;
      positions[k]=mix(v[a+j],v[b+j],t);
      normals[k]=mix(normals[a+j],normals[b+j],t);
    }
    function emit(type,a,b,c){
      const v=positions;
      const cx=(v[a]+v[b]+v[c])/3000,cz=(v[a+2]+v[b+2]+v[c+2])/3000;
      const ix=Math.floor(cx/270),iz=Math.floor(cz/270),tileId=ix+'_'+iz;
      const xMin=ix*270-18,zMin=iz*270-18;


      const tile=tileId;
      const key=type+'|'+tileId+'|'+tile;let group=groups.get(key);
      if(!group){group={lookup:new Map(),pos:[],uv:[],uv1:[],offset:[],wear:[],imprint:[],norm:[],index:[],type,tile};groups.set(key,group);}
      for(const k of [a,b,c]){
        let j=group.lookup.get(k);
        if(j===undefined){
          j=group.pos.length/3;group.lookup.set(k,j);
          const x=v[k]/1000,y=v[k+1]/1000,z=v[k+2]/1000;
          group.pos.push(x,y,-z);group.norm.push(normals[k],normals[k+1],normals[k+2]);
          if(type===1||type===2){
            if(!roadOffsets.has(k)){
              const [,p]=nearest(x,z,1,true);
              const cross=p?((x-p.x)*Math.cos(p.yaw)-(z-p.z)*Math.sin(p.yaw))/Math.max(2,p.w):0;
              const row=Math.round((p?.s||0)/Course.road.step)%Course.road.N;
              const s=p?p.s+(x-p.x)*Math.sin(p.yaw)+(z-p.z)*Math.cos(p.yaw):0;
              roadOffsets.set(k,[s,cross*(p?.w||0),cross,(RUBBER_LINE.charCodeAt(row*2)/255-.5)*2,RUBBER_LINE.charCodeAt(row*2+1)/255]);
            }
            const [s,d,cross,line,load]=roadOffsets.get(k);group.imprint.push(s,d);group.offset.push(cross);group.wear.push(line,load);
          }
          group.uv1.push((x-xMin)/306,(z-zMin)/306);
          if(type===3)group.uv.push(...panelUV.get(k/3));
          else if(type)group.uv.push(x/(type===1?3.5:6),z/(type===1?3.5:6));else group.uv.push((x-x0)/(g*(nx-1)),(z-z0)/(g*(nz-1)));
        }
        group.index.push(j);
      }
    }
    for(let f=0;f<surface.length;f++){
      const slices=cuts.get(f);
      if(slices){for(const tri of slices)emit(...tri);}
      else emit(panelFaces.has(f)?3:surface[f],faces[f*3]*3,faces[f*3+1]*3,faces[f*3+2]*3);
    }
    for(const b of groups.values()){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setAttribute('uv1',new T.Float32BufferAttribute(b.uv1,2));geo.setIndex(b.index);if(b.offset.length){geo.setAttribute('roadMetres',new T.Float32BufferAttribute(b.imprint,2));geo.setAttribute('roadOffset',new T.Float32BufferAttribute(b.offset,1));geo.setAttribute('rubberLine',new T.Float32BufferAttribute(b.wear,2));
        // Both edges must be available even on a triangle spanning the road.
        const traffic=new Uint8Array(b.offset.length*4);
        for(let j=0;j<traffic.length;j++)traffic[j]=Math.round(255*DriveWear.at(b.imprint[(j>>2)*2],j%4));
        geo.setAttribute('traffic',new T.BufferAttribute(traffic,4,true));
        const skid=new Uint8Array(traffic.length);
        for(let j=0;j<skid.length;j++)skid[j]=DriveWear.braking(b.imprint[(j>>2)*2],j%4);
        geo.setAttribute('brakePass',new T.BufferAttribute(skid,4,true));}
      const object=new T.Mesh(geo,mats[b.type]);object.receiveShadow=true;object.userData.pavement=b.type!==0;scene.add(object);

    }
    return mats[0];
  }
  function railProfile(path,offsets){
    const n=path.N,index=i=>path.loop?(i+n)%n:clamp(i,0,n-1);
    const observations=path.pts.map((p,i)=>onPath(p,offsets[i])[1]);
    // Treat abrupt isolated terrain samples as outliers, then follow the
    // retained vertical grade with a short symmetric smoothing window.
    const residual=observations.map((h,i)=>h-path.pts[i].h);
    const trimmed=path.pts.map((p,i)=>{
      const samples=[-2,-1,0,1,2].map(k=>residual[index(i+k)]).sort((a,b)=>a-b);
      return p.h+clamp(residual[i],samples[2]-.13,samples[2]+.13);
    });
    const kernel=[1,4,6,4,1];
    const levels=trimmed.map((_,i)=>kernel.reduce((sum,w,j)=>sum+w*trimmed[index(i+j-2)],0)/16);
    const slopes=levels.map((h,i)=>{
      const before=h-levels[index(i-1)],after=levels[index(i+1)]-h;
      if(!path.loop&&(i===0||i===n-1))return i===0?after:before;
      return before*after>0?2*before*after/(before+after):0;
    });
    function height(i,t){
      const j=index(i+1),u=t*t,v=u*t;
      return mix(levels[i],levels[j],3*u-2*v)+slopes[i]*(v-2*u+t)+slopes[j]*(v-u);
    }
    function curved(i){
      const delta=levels[index(i+1)]-levels[i];
      return Math.max(Math.abs(slopes[i]-delta),Math.abs(slopes[index(i+1)]-delta))>.039;
    }
    return {levels,height,curved};
  }
  return {panelCount:panelFaces.size/2-[...extra].filter(i=>panelUV.has(i)).length,heightAt,terrainHeight,onPath,draw,railProfile};
})();
