// One elevation surface for pavement, pit lane, scenery and contact sampling.
const Ground=(()=>{
  function unpack(text,Type){const chars=atob(text),bytes=new Uint8Array(chars.length);for(let i=0;i<chars.length;i++)bytes[i]=chars.charCodeAt(i);return new Type(bytes.buffer)}
  const v=unpack(GROUND_TIN.v,Int32Array),faces=unpack(GROUND_TIN.i,Uint32Array),surface=unpack(GROUND_TIN.m,Uint8Array);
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
  function draw(scene,terrainMap,asphaltMap,nearest){
    const T=THREE,groups=new Map(),[x0,z0,g,nx,nz]=COURSE_DATA.ground;
    const mats=[SurfaceFilms.terrain(terrainMap),SurfaceFilms.pavement(1,asphaltMap),SurfaceFilms.pavement(2,asphaltMap)];

    mats.forEach(m=>NaturalLight.contact(m));
    const roadOffsets=new Map();
    const normals=new Float32Array(v.length);
    for(let f=0;f<surface.length;f++){
      const a=faces[f*3]*3,b=faces[f*3+1]*3,c=faces[f*3+2]*3;
      const ux=(v[b]-v[a])*.001,uy=(v[b+1]-v[a+1])*.001,uz=(v[a+2]-v[b+2])*.001;
      const vx=(v[c]-v[a])*.001,vy=(v[c+1]-v[a+1])*.001,vz=(v[a+2]-v[c+2])*.001;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(const k of [a,b,c]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}
    }
    for(let i=0;i<v.length;i+=3){const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;for(let j=0;j<3;j++)normals[i+j]/=length;}
    for(let f=0;f<surface.length;f++){
      const a=faces[f*3]*3,b=faces[f*3+1]*3,c=faces[f*3+2]*3;
      const cx=(v[a]+v[b]+v[c])/3000,cz=(v[a+2]+v[b+2]+v[c+2])/3000;
      const ix=Math.floor(cx/270),iz=Math.floor(cz/270),tileId=ix+'_'+iz;
      const xMin=ix*270-18,zMin=iz*270-18;
      let type=surface[f];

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
          if(type===3)group.uv.push((x+1000)/1520,(z+1360)/1980);
          else if(type)group.uv.push(x/(type===1?3.5:6),z/(type===1?3.5:6));else group.uv.push((x-x0)/(g*(nx-1)),(z-z0)/(g*(nz-1)));
        }
        group.index.push(j);
      }
    }
    for(const b of groups.values()){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.setAttribute('uv1',new T.Float32BufferAttribute(b.uv1,2));geo.setIndex(b.index);if(b.offset.length){geo.setAttribute('roadMetres',new T.Float32BufferAttribute(b.imprint,2));geo.setAttribute('roadOffset',new T.Float32BufferAttribute(b.offset,1));geo.setAttribute('rubberLine',new T.Float32BufferAttribute(b.wear,2));}
      const object=new T.Mesh(geo,mats[b.type]);object.receiveShadow=true;object.userData.pavement=b.type===1||b.type===2;scene.add(object);

    }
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
  return {heightAt,terrainHeight,onPath,draw,railProfile};
})();
