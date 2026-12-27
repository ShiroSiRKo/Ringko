// Broadleaf variants share the same instancing, shadows and distant LOD as
// the photographic firs. Draw once at load, without an additional texture fetch.
function deciduousCard(variant){
 const canvas=document.createElement('canvas'),w=canvas.width=640,h=canvas.height=896;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 let state=16793+variant*4421;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const tufts=[];
 ctx.lineCap='round';
 const center=320+variant*8,stem=variant===0?570:variant===1?493:626;
 function limb(x,y,x1,y1,width,branch){
   const a=(x+x1)*.5+rand()*width-width*.5,b=(y+y1)*.5;
   ctx.strokeStyle=branch?'#38362b':'#423d33';ctx.lineWidth=width;
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a,b,x1,y1);ctx.stroke();
   if(width>5){ctx.strokeStyle='#564e42';ctx.lineWidth=width*.25;
     ctx.beginPath();ctx.moveTo(x-width*.24,y);ctx.lineTo(x1-width*.18,y1);ctx.stroke()}
 }
 limb(320,899,center,stem,17,false);
 for(let i=0;i<21;i++){
   const t=(i+.45)/21,sign=i%2?1:-1;
   const x=center+sign*(86+rand()*116)*Math.sqrt(1-t**3)+Math.sin(t*6+variant)*26;
   const y=stem-(stem-107)*t+(rand()-.48)*95;
   const px=mix(center,320,rand()*.35),py=stem+74-rand()*88;
   limb(px,py,x,y,4+rand()*5,true);
   for(let n=0;n<9;n++){
     const u=rand()*6.28,r=rand()*66;
     const X=clamp(x+r*Math.sin(u),69,w-69),Y=clamp(y+r*Math.cos(u),71,stem+45);
     limb(x,y,X,Y,1.1+rand()*2,true);
     tufts.push([X,Y,26+rand()*39,rand()*.5+(1-Y/h)*.50]);
   }
 }
 tufts.sort((a,b)=>a[3]-b[3]);
 for(const [x,y,r,s] of tufts){
   const base=36+s*40+rand()*8;
   // Bunches split into small lobes with a brighter upper rim.
   for(let j=0;j<22;j++){
     const a=rand()*6.28,rho=Math.sqrt(rand()),u=Math.cos(a)*rho,v=Math.sin(a)*rho;
     const X=x+u*r,Y=y+v*r*.84,size=(.16+.12*rand())*r;
     const l=base+11-14*v-9*u-12*rho+rand()*12;
     const colour=value=>'rgb('+Math.trunc(value*(.69+variant*.045))+','+Math.trunc(value)+','+Math.trunc(value*.55)+')';
     ctx.fillStyle=colour(l*.79);
     ctx.beginPath();ctx.ellipse(X,Y,size*.82,size*.65,0,0,6.29);ctx.fill();
     ctx.fillStyle=colour(l*1.33);
     for(let k=0;k<13;k++){
       const b=rand()*6.28,dr=rand()*size*1.56;
       ctx.fillRect(X+dr*Math.cos(b),Y+dr*Math.sin(b)-size*.36,1+rand()*4,1+rand()*3);
     }
   }
 }
 const img=ctx.getImageData(0,0,w,h),data=img.data;
 for(let i=0;i<data.length;i+=4)if(data[i+3]){
   const gain=.81+rand()*.39;
   for(let j=0;j<3;j++)data[i+j]*=gain;
 }
 ctx.putImageData(img,0,0);
 return canvas;
}
