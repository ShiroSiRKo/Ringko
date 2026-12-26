function drawEifelHills(scene){
 const T=THREE,hills=EIFEL_HILLS,nx=hills.x.length,nz=hills.z.length,[x0,x1,z0,z1]=hills.cut;
 const raw=Uint8Array.from(atob(hills.h),c=>c.charCodeAt(0)),height=new Int16Array(raw.buffer);
 const photo=new T.TextureLoader().load(hills.tex);photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=4;
 const material=new T.MeshLambertMaterial({map:photo,color:0xcbd1c3,side:T.FrontSide});
 for(let j=0;j<nz-1;j+=32)for(let i=0;i<nx-1;i+=32){
  const endI=Math.min(i+32,nx-1),endJ=Math.min(j+32,nz-1),cols=endI-i+1;
  if(i>=x0&&endI<=x1&&j>=z0&&endJ<=z1)continue;
  const points=[],uv=[],indices=[];
  for(let z=j;z<=endJ;z++)for(let x=i;x<=endI;x++){
   const east=hills.x[x],north=hills.z[z];points.push(east,height[z*nx+x]/10,-north);
   uv.push((east-hills.x[0])/(hills.x[nx-1]-hills.x[0]),(north-hills.z[0])/(hills.z[nz-1]-hills.z[0]));
   if(x===endI||z===endJ||(x>=x0&&x<x1&&z>=z0&&z<z1))continue;
   const a=(z-j)*cols+x-i;indices.push(a,a+1,a+cols,a+1,a+cols+1,a+cols);
  }
  if(!indices.length)continue;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,material));
 }
}
