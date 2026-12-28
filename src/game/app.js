'use strict';
const $=id=>document.getElementById(id),fmt=t=>{if(!t||!Number.isFinite(t))return '—';const ms=Math.round(t*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const signed=d=>(d<0?'−':'+')+Math.abs(d).toFixed(3);
const PREF='ringko.',VERSION='0.57',RULE='p57';
// Settings keep their old storage prefix as a fallback, so nothing is lost by the rename.
function getPref(k,def){try{const v=localStorage.getItem(PREF+k);if(v!==null)return JSON.parse(v)??def}catch{}try{const v=localStorage.getItem('eifel24.2.'+k);return v===null?def:(JSON.parse(v)??def)}catch{return def}}
function save(k,v){try{localStorage.setItem(PREF+k,JSON.stringify(v))}catch{}}
function el(tag,attrs,...kids){const e=document.createElement(tag);for(const k in attrs||{}){if(k==='class')e.className=attrs[k];else if(k==='text')e.textContent=attrs[k];else if(k==='style')e.style.cssText=attrs[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),attrs[k]);else e.setAttribute(k,attrs[k])}for(const c of kids.flat())if(c!=null)e.append(c);return e}

const Driver=createDriver();
/* ---------- language ---------- */
let lang=getPref('lang','zh')==='en'?'en':'zh';
const L=(zh,en)=>lang==='en'?en:zh;
function applyLang(){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  document.querySelectorAll('[data-zh]').forEach(e=>{e.textContent=lang==='en'?e.dataset.en:e.dataset.zh});
  document.querySelectorAll('[data-lang]').forEach(e=>e.classList.toggle('on',e.dataset.lang===lang));
  renderOpts();renderTabs();if(!$('settings').hidden)renderPane();renderHelp();renderCredits();
  if(phase==='pause')fillPause();
  if(typeof updateHud==='function'&&phase!=='boot')updateHud();
}
function setLang(l){lang=l==='en'?'en':'zh';save('lang',lang);applyLang()}

/* ---------- track outline, elevation, icon, loading dial ---------- */
const roadPts=Course.road.pts,R_N=roadPts.length,R_STEP=Course.road.step;
const BX0=roadPts.reduce((m,p)=>Math.min(m,p.x),Infinity),BX1=roadPts.reduce((m,p)=>Math.max(m,p.x),-Infinity),BZ0=roadPts.reduce((m,p)=>Math.min(m,p.z),Infinity),BZ1=roadPts.reduce((m,p)=>Math.max(m,p.z),-Infinity);
const BSZ=Math.max(BX1-BX0,BZ1-BZ0),BCX=(BX0+BX1)/2,BCZ=(BZ0+BZ1)/2;
const norm=p=>[500+(p.x-BCX)/BSZ*1000,500-(p.z-BCZ)/BSZ*1000];
let trackD='';for(let i=0;i<R_N;i+=3){const q=norm(roadPts[i]);trackD+=(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}
trackD+='Z';
const mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),rgb=c=>`rgb(${c[0]},${c[1]},${c[2]})`;
const BONE=[236,230,218],DUST=[201,160,99],KERB=[226,67,46];
const polar=(cx,cy,r,deg)=>{const t=deg*Math.PI/180;return [cx+r*Math.cos(t),cy+r*Math.sin(t)]};
const arcPath=(cx,cy,r,a0,a1,dir=1)=>{const [x0,y0]=polar(cx,cy,r,a0),[x1,y1]=polar(cx,cy,r,a1);return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1-a0)>180?1:0} ${dir} ${x1.toFixed(2)} ${y1.toFixed(2)}`};
let iconId=0;
function iconSVG(size){
  const sw=size>=128?30:size>=64?40:size>=32?62:88,ig='ig'+(iconId++);
  return `<svg width="${size}" height="${size}" viewBox="0 0 512 512" style="display:block"><defs><linearGradient id="${ig}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18251C"/><stop offset="1" stop-color="#0A0C0B"/></linearGradient></defs><rect width="512" height="512" rx="114" fill="url(#${ig})"/><g transform="translate(56,56) scale(.4)"><path d="${trackD}" fill="none" stroke="#A6DC3A" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" pathLength="1000"/><path d="${trackD}" fill="none" stroke="#E2432E" stroke-width="${sw}" pathLength="1000" stroke-dasharray="52 1000"/><path d="${trackD}" fill="none" stroke="#F4F0E8" stroke-width="${sw}" pathLength="1000" stroke-dasharray="10.4 10.4 0 1000"/></g></svg>`;
}
const ELEV=[];for(let i=0;i<=260;i++)ELEV.push(Course.road.at(i/260*Course.L).h);
let elevId=0;
function elevSVG(w,h,c1,o1,c2,lineOp=.55){
  const n=ELEV.length,lo=Math.min(...ELEV),hi=Math.max(...ELEV),id='eg'+(elevId++);
  const X=i=>i/(n-1)*w,Y=v=>h-4-(v-lo)/(hi-lo)*(h-10);
  let area='M0 '+h,top='';
  for(let i=0;i<n;i++){const x=X(i).toFixed(1),y=Y(ELEV[i]).toFixed(1);area+='L'+x+' '+y;top+=(i?'L':'M')+x+' '+y}
  area+='L'+w+' '+h+'Z';
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}" stop-opacity="${o1}"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#${id})"/><path d="${top}" fill="none" stroke="${c2}" stroke-width="1.5" stroke-opacity="${lineOp}"/></svg>`;
}
// 24 marks around the outline are the progress; the outline is traced as the world is built.
function dialSVG(p,trace){
  const cx=210,cy=210,R=190,lit=Math.floor(p*24);let s='';
  for(let i=0;i<24;i++){const a=i/24*360-90,on=i<lit,cur=i===lit&&p<1,[x0,y0]=polar(cx,cy,R-(on||cur?18:13),a),[x1,y1]=polar(cx,cy,R,a);
    s+=`<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${on?'#ECE6DA':cur?'#E2432E':'rgba(236,230,218,.2)'}" stroke-width="${on||cur?3:2}" stroke-linecap="round"/>`}
  s+=`<g transform="translate(${cx-125},${cy-125}) scale(.25)"><path d="${trackD}" fill="none" stroke="rgba(236,230,218,.2)" stroke-width="20" stroke-linejoin="round" pathLength="1000"/><path d="${trackD}" fill="none" stroke="#ECE6DA" stroke-width="20" stroke-linejoin="round" pathLength="1000" stroke-dasharray="${(trace*1000).toFixed(1)} 1000"/>`;
  if(trace>0&&trace<1){const q=norm(roadPts[Math.floor(trace*R_N)]);s+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="34" fill="#E2432E"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="60" fill="none" stroke="rgba(226,67,46,.4)" stroke-width="10"/>`}
  return `<svg viewBox="0 0 420 420" width="420" height="420">${s}</g><text x="${cx-13}" y="${cy-40}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift" font-weight="700" style="font-stretch:75%" font-size="50" fill="#ECE6DA">${Math.round(p*100)}<tspan font-size="18" font-weight="600" fill="#8E918C" dx="3">%</tspan></text></svg>`;
}

/* ---------- state ---------- */
const camNames=[['追尾','Chase'],['驾驶舱','Cockpit'],['引擎盖','Hood'],['前保险杠','Bumper']];
const SURF={'沥青':['沥青','TARMAC'],'路肩':['路肩','KERB'],'草地':['草地','GRASS'],'砂石':['砂石','GRAVEL'],'缓冲铺装':['缓冲铺装','RUN-OFF'],'维修区':['维修区','PIT']};
const GFX_PRESETS={
 low:{crowdDetail:0,venueDetail:0,cabinDetail:0,renderScale:80,fpsCap:0,msaa:0,frameGuard:60,mirrorHz:15,reflectionHz:15,farShadowHz:15,scenery:70,fxaa:40,bloom:0,ssao:0,shadowResolution:512,vegetationDistance:75,textureDetail:'medium'},
 medium:{crowdDetail:1,venueDetail:1,cabinDetail:1,renderScale:100,fpsCap:0,msaa:0,frameGuard:60,mirrorHz:24,reflectionHz:15,farShadowHz:30,scenery:85,fxaa:60,bloom:10,ssao:25,shadowResolution:1024,vegetationDistance:100,textureDetail:'medium'},
 high:{crowdDetail:2,venueDetail:1,cabinDetail:2,renderScale:115,fpsCap:0,msaa:0,frameGuard:90,mirrorHz:30,reflectionHz:30,farShadowHz:30,scenery:100,fxaa:75,bloom:14,ssao:45,shadowResolution:1536,vegetationDistance:120,textureDetail:'high'},
 ultra:{crowdDetail:2,venueDetail:2,cabinDetail:2,renderScale:135,fpsCap:0,msaa:4,frameGuard:90,mirrorHz:60,reflectionHz:60,farShadowHz:60,scenery:135,fxaa:80,bloom:18,ssao:65,shadowResolution:2048,vegetationDistance:145,textureDetail:'high'}
};
function cleanGfxSettings(value){
 const v=value&&typeof value==='object'?value:GFX_PRESETS.high;
 const defaults=Object.values(GFX_PRESETS).find(p=>p.renderScale===v.renderScale)||GFX_PRESETS.high;
  const option=(k,list)=>list.includes(v[k])?v[k]:defaults[k];
  return {crowdDetail:option('crowdDetail',[0,1,2]),venueDetail:option('venueDetail',[0,1,2]),cabinDetail:option('cabinDetail',[0,1,2]),fpsCap:option('fpsCap',[0,60,90,120,165]),msaa:option('msaa',[0,2,4]),
  frameGuard:option('frameGuard',[0,60,90,120,165]),mirrorHz:option('mirrorHz',[15,24,30,60]),
  reflectionHz:option('reflectionHz',[15,30,60,120]),farShadowHz:option('farShadowHz',[15,30,60,120]),
  scenery:clamp(Math.round(Number(v.scenery)||defaults.scenery),60,145),renderScale:clamp(Math.round(Number(v.renderScale)||100),75,150),fxaa:clamp(Math.round(Number(v.fxaa)||0),0,100),
  bloom:clamp(Math.round(Number(v.bloom)||0),0,100),ssao:clamp(Math.round(Number(v.ssao)||0),0,100),
  shadowResolution:[0,512,768,1024,1280,1536,1792,2048].includes(Number(v.shadowResolution))?Number(v.shadowResolution):1024,
  vegetationDistance:clamp(Math.round(Number(v.vegetationDistance)||100),50,150),textureDetail:v.textureDetail==='high'?'high':'medium'};
}
function matchGfxPreset(value){
 for(const name of ['low','medium','high','ultra'])if(Object.keys(GFX_PRESETS[name]).every(key=>GFX_PRESETS[name][key]===value[key]))return name;
 return 'custom';
}
const storedGfx=getPref('gfx-settings',null),legacyGfx={performance:'low',balanced:'medium',high:'high',ultra:'ultra',low:'low',medium:'medium'}[getPref('quality','high')]||'high';
let gfxSettings=cleanGfxSettings(storedGfx||GFX_PRESETS[legacyGfx]),quality=matchGfxPreset(gfxSettings);
const GW88='88',GW88_UNLOCK='gw88-unlock-v1';
const gw88Index=CARS.findIndex(c=>c.no===GW88);
let gw88Unlock=getPref(GW88_UNLOCK,'locked');
const carVisible=no=>no!==GW88||gw88Unlock==='unlocked';
const visibleLaps=()=>laps.concat(importedLaps).filter(l=>carVisible(l.car));
const savedCar=clamp(Math.trunc(Number(getPref('car',0))||0),0,CARS.length-1);
let selected=savedCar===gw88Index&&!carVisible(GW88)?0:savedCar,phase='boot',a,world,renderer,postFX,visualFX,showroom,camera,showCar,raceCar,inside,wheel,camMode=clamp(Math.trunc(Number(getPref('camera',0))||0),0,3);
let auto=getPref('auto',true),startMode=getPref('start-mode','flying')==='pit'?'pit':'flying',clockPrev=0,acc=0,history=[],histFrames=0,rewinding=false,toast='',toastEnd=0,lastHud=0,lastPad=[],focusedCamera=false,garageTime=0,aheadShift=0;
let orbitYaw=0.5,orbitPitch=0,orbitZoom=1.125,orbitDrag=null,orbitIdle=99,listening=null;
let perfVisible=false,perfLastUpdate=0,perfMemoryUpdate=0,perfLastFrame=0,perfFrameIndex=0,perfFrameCount=0,perfFrames=new Float32Array(360),perfMemoryBytes=0;
const keys=new Set(),audioFX=new RaceAudio();audioFX.level=clamp(getPref('volume',.45),0,1);
const lobbyMusic=new LobbyMusic($('lobbyMusic'),clamp(getPref('music-volume',audioFX.level),0,1));
// Browsers can require an input event before they allow audible playback.
document.addEventListener('pointerup',()=>lobbyMusic.play(),true);
document.addEventListener('keydown',()=>lobbyMusic.play(),true);
let previousPose=null;
function applyLook(){$('hud').classList.toggle('driver-seat',camMode===1);$('stage').classList.toggle('graded',phase==='run')}
function notify(msg,sec=2){toast=msg;toastEnd=performance.now()+sec*1000}
function togglePerformance(){perfVisible=!perfVisible;$('perfOverlay').hidden=!perfVisible;if(perfVisible)updatePerformance(performance.now(),true)}
function recordFrame(now){if(perfLastFrame){const dt=now-perfLastFrame;if(dt>0&&dt<1000){perfFrames[perfFrameIndex]=dt;perfFrameIndex=(perfFrameIndex+1)%perfFrames.length;perfFrameCount=Math.min(perfFrameCount+1,perfFrames.length)}}perfLastFrame=now}
function estimateSceneMemory(){
 const geometries=new Set(),textures=new Set();let bytes=0;
 const addTexture=texture=>{if(!texture?.isTexture||textures.has(texture))return;textures.add(texture);
  const image=texture.image||texture.source?.data,w=image?.width||image?.videoWidth||image?.naturalWidth||1,h=image?.height||image?.videoHeight||image?.naturalHeight||1;
  const channels=texture.type===THREE.HalfFloatType?8:texture.type===THREE.FloatType?16:4;
  bytes+=image?.data?.byteLength||w*h*channels*(texture.generateMipmaps===false?1:1.34);
 };
 (phase==='garage'?showroom:world?.scene)?.traverse(object=>{if(!object.isMesh)return;const g=object.geometry;if(g&&!geometries.has(g)){
   geometries.add(g);for(const attr of Object.values(g.attributes||{}))bytes+=attr.array?.byteLength||0;
   if(g.index)bytes+=g.index.array.byteLength;
  }
  const mats=Array.isArray(object.material)?object.material:[object.material];for(const m of mats){if(!m)continue;
   for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','lightMap','envMap','displacementMap'])addTexture(m[key]);
  }
 if(object.instanceMatrix)bytes+=object.instanceMatrix.array.byteLength;
 if(object.instanceColor)bytes+=object.instanceColor.array.byteLength;
 });
 for(const light of world?.cascades||[])if(light.shadow.map)bytes+=light.shadow.map.width*light.shadow.map.height*8;
 bytes+=postFX?.estimatedBytes?.()||0;return bytes;
}
function updatePerformance(now,force=false){
 if(!perfVisible)return;if(!force&&now-perfLastUpdate<250)return;perfLastUpdate=now;
 const times=Array.from(perfFrames).slice(0,perfFrameCount).filter(Number.isFinite).filter(v=>v>0);
 const recent=times.length===360?times.slice(perfFrameIndex).concat(times.slice(0,perfFrameIndex)).slice(-30):times.slice(-30);
 const avg=recent.length?recent.reduce((s,v)=>s+v,0)/recent.length:0,slow=times.slice().sort((x,y)=>y-x),count=Math.max(1,Math.ceil(slow.length*.01));
 const low=slow.length?1000/(slow.slice(0,count).reduce((s,v)=>s+v,0)/count):0;
 if(!perfMemoryBytes||phase==='garage'&&now-perfMemoryUpdate>2500){perfMemoryBytes=estimateSceneMemory();perfMemoryUpdate=now;}
 const r=renderer?.info?.render||{};$('perfFps').textContent=avg?(1000/avg).toFixed(0):'—';$('perfLow').textContent=low?low.toFixed(0):'—';
 $('perfCalls').textContent=String(r.calls||0);$('perfTriangles').textContent=(r.triangles||0).toLocaleString();
 const tyres=a?.patchAngles;
 $('perfDrive').textContent='v'+VERSION+(tyres?' · '+L('前 / 后侧偏 ','F / R slip ')+
    [0,1].map(i=>(Math.abs(tyres[i]+tyres[i+2])*90/Math.PI).toFixed(1)+'°').join(' / ')+
    ' · TC '+Math.round(100*a.tcCut)+'%':'');
 $('perfMemory').textContent=(perfMemoryBytes/1048576).toFixed(0)+' MiB';
 if(phase==='run')$('perfDrive').textContent+=' · '+L('峰值 ','Peak ')+pacing.visiblePeak.toFixed(1)+' ms · '+L('稳帧 ','Guard ')+pacing.level;
}

/* ---------- lap history, personal best, session best ---------- */
const LAPS_KEY='ringko.laps.'+RULE,LAP_CAP=500;
let laps=(()=>{try{const v=JSON.parse(localStorage.getItem(LAPS_KEY));if(Array.isArray(v))return v.filter(x=>x&&Number.isFinite(x.time)&&Array.isArray(x.splits))}catch{}return []})();
const saveLaps=()=>{try{localStorage.setItem(LAPS_KEY,JSON.stringify(laps))}catch{}};
function sectorTime(splits,i,finish){
  const end=splits?.[i]??(i===Course.gates.length&&splits?.length===i?finish:undefined);
  const start=i?splits?.[i-1]:0;
  return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?end-start:undefined;
}
function sectorIndicator(time,reference,rangeBest){
  if(time===undefined||reference===undefined)return {cls:'',text:'—'};
  const delta=time-reference;
  if(Math.abs(delta).toFixed(3)==='0.000')return {cls:'g',text:'0.000'};
  if(delta>0)return {cls:'y',text:signed(delta)};
  const best=Math.min(reference,rangeBest??reference);
  return {cls:best-time>=.0005?'p':'g',text:signed(delta)};
}
// Valid and practice codes are scoped to the handling revision.
const LAP_CODE_N=9,LAP_CODE_LIMIT=120,LAP_IMPORT_KEY='ringko.imported-laps.'+RULE;
const LAP_CODE_REASONS={p:'practice',o:'off',i:'pit',w:'rewind',r:'recover'};
const codeCar=no=>CARS.some(c=>c.no===no);
function validCodeGates(gates){
  return Course.gates.length+1===LAP_CODE_N&&gates.length===LAP_CODE_N&&gates.at(-1)>=240000&&gates.at(-1)<=16777216&&
    gates.every((t,i)=>Number.isInteger(t)&&t>(gates[i-1]??0));
}
function formatLapCode(car,gates,valid,reason){
  const prefix=valid?['n24'+RULE+'v',car]:['n24'+RULE+'p',car,Object.keys(LAP_CODE_REASONS).find(k=>LAP_CODE_REASONS[k]===reason)||'p'];
  return [...prefix,...gates.map(t=>t.toString(36))].join('.');
}
function encodeLapCode(lap){
  if(typeof lap?.valid!=='boolean'||!codeCar(lap.car)||!carVisible(lap.car)||!Array.isArray(lap.splits))return null;
  const splits=lap.splits.slice();
  if(splits.length===LAP_CODE_N-1)splits.push(lap.time); // Older saves omit the finish timestamp.
  if(splits.length!==LAP_CODE_N||!splits.every(Number.isFinite)||!Number.isFinite(lap.time))return null;
  const gates=splits.map(t=>Math.round(t*1000));
  return validCodeGates(gates)&&gates.at(-1)===Math.round(lap.time*1000)?formatLapCode(lap.car,gates,lap.valid,lap.reason):null;
}
function parseLapCode(raw){
  if(typeof raw!=='string'||raw.length>LAP_CODE_LIMIT)return null;
  const parts=raw.trim().toLowerCase().split('.'),[rule,car,status]=parts,valid=rule==='n24'+RULE+'v';
  const start=valid?2:3;
  if((!valid&&(rule!=='n24'+RULE+'p'||!Object.hasOwn(LAP_CODE_REASONS,status)))||!codeCar(car)||parts.length!==LAP_CODE_N+start||
     parts.slice(start).some(t=>!/^[0-9a-z]{1,5}$/.test(t)))return null;
  const gates=parts.slice(start).map(t=>parseInt(t,36));
  if(!validCodeGates(gates))return null;
  const reason=valid?'':LAP_CODE_REASONS[status],code=formatLapCode(car,gates,valid,reason);
  return {id:'share:'+code,code,car,time:gates.at(-1)/1000,splits:gates.map(t=>t/1000),valid,reason,imported:true,at:0};
}
const importedLaps=(()=>{
  try{
    const stored=JSON.parse(localStorage.getItem(LAP_IMPORT_KEY));
    if(Array.isArray(stored)){
      const unique=new Map();
      for(const raw of stored.slice(0,LAP_CAP)){const lap=parseLapCode(raw);if(lap)unique.set(lap.id,lap)}
      return [...unique.values()];
    }
  }catch{}
  return [];
})();
const saveImportedLaps=()=>{try{localStorage.setItem(LAP_IMPORT_KEY,JSON.stringify(importedLaps.map(l=>l.code)));return true}catch{return false}};
function importLapCode(raw){
  const lap=parseLapCode(raw);
  if(!lap||!carVisible(lap.car))return 'invalid';
  if(importedLaps.some(l=>l.id===lap.id))return 'duplicate';
  if(importedLaps.length>=LAP_CAP)return 'full';
  importedLaps.push(lap);
  if(!saveImportedLaps()){importedLaps.pop();return 'error'}
  return 'ok';
}
function removeLap(lap){
  if(lap.imported){
    const i=importedLaps.indexOf(lap);
    if(i>=0){importedLaps.splice(i,1);if(!saveImportedLaps()){importedLaps.splice(i,0,lap);return false}}
  }else{laps=laps.filter(x=>x!==lap);saveLaps();sessionReset()}
  repairComparison();return true;
}
function lapType(lap){
  return lap.valid?L('有效圈','Valid lap'):lap.reason==='pit'?L('进站圈','In lap'):lap.reason==='rewind'?L('练习圈 · 回溯','Practice lap · rewound'):
    lap.reason==='recover'?L('练习圈 · 扶正','Practice lap · recovered'):lap.reason==='off'?L('练习圈 · 四轮出界','Practice lap · four wheels off'):L('练习圈','Practice lap');
}
let compareLapId=getPref('compare-lap-'+RULE,'auto');
const persistedScope=getPref('sector-reference-laps-'+RULE,[]);
const sectorScope=new Set(Array.isArray(persistedScope)?persistedScope.filter(id=>typeof id==='string'):[]);
let pickedReference=null,manualReference=null,scopedBest=[];
function ensureLapId(l){
  if(l.id)return l.id;
  const base=`${l.car}-${Math.round(l.at||0).toString(36)}-${Math.round(l.time*1000).toString(36)}-${l.valid?'v':'p'}`;
  let id=base,n=1;while(laps.some(x=>x!==l&&x.id===id))id=base+'-'+(++n);
  l.id=id;return id;
}
function hydrateLapIds(){let changed=false;for(const l of laps)if(!l.id){ensureLapId(l);changed=true}if(changed)saveLaps()}
function sectorMinimum(history){
  const out=[];
  for(const lap of history)for(let i=0;i<=Course.gates.length;i++){
    const t=sectorTime(lap.splits,i,lap.time);
    if(t!==undefined&&(out[i]===undefined||t<out[i]))out[i]=t;
  }
  return out;
}
function comparisonLap(){return manualReference||pickedReference||session.best}
function comparisonSectors(){return scopedBest.length?scopedBest:session.sectors}
function updateSectorScope(){
  const selected=visibleLaps().filter(lap=>sectorScope.has(lap.id));
  pickedReference=selected.reduce((best,lap)=>!best||lap.time<best.time?lap:best,null);
  scopedBest=sectorMinimum(selected);
}
function repairComparison(){
  const all=laps.concat(importedLaps),ids=new Set(all.map(lap=>lap.id));
  const before=sectorScope.size;
  for(const id of sectorScope)if(!ids.has(id))sectorScope.delete(id);
  const savedReference=all.find(lap=>lap.id===compareLapId);
  manualReference=savedReference&&carVisible(savedReference.car)?savedReference:null;
  if(!savedReference&&compareLapId!=='auto'){
    compareLapId='auto';save('compare-lap-'+RULE,compareLapId);
  }
  const added=manualReference&&!sectorScope.has(manualReference.id);
  if(added)sectorScope.add(manualReference.id);
  if(added||sectorScope.size!==before)save('sector-reference-laps-'+RULE,[...sectorScope]);
  updateSectorScope();
}
function setCompareLapId(id){
  compareLapId=id||'auto';
  save('compare-lap-'+RULE,compareLapId);
  repairComparison();
}
function setSectorScope(id,checked){
  if(checked)sectorScope.add(id);
  else if(id!==manualReference?.id)sectorScope.delete(id);
  save('sector-reference-laps-'+RULE,[...sectorScope]);
  updateSectorScope();
}
function referenceIsHistorical(){return !!(manualReference||pickedReference)}
function bestOf(no){let b=null;for(const l of laps)if(l.car===no&&l.valid&&(!b||l.time<b.time))b=l;return b}
hydrateLapIds();repairComparison();
let session={best:null,sectors:[]},lastCompleted=null;
const sessionReset=()=>{session={best:null,sectors:[]};lastCompleted=null};
function recordLap(res){
  const c=CARS[selected],entry={car:c.no,time:res.time,splits:res.splits.slice(0,9),speeds:res.speeds?.map(v=>Math.round(v)),valid:res.valid,reason:res.reason||'',at:Date.now()};
  lastCompleted={lap:res.lap,entry};
  ensureLapId(entry);const pb=bestOf(c.no);laps.push(entry);if(laps.length>LAP_CAP)laps.splice(0,laps.length-LAP_CAP);saveLaps();repairComparison();
  if(res.valid){if(!session.best||res.time<session.best.time)session.best=entry;for(let i=0;i<9;i++){const t=sectorTime(entry.splits,i);if(t!==undefined&&(session.sectors[i]===undefined||t<session.sectors[i]))session.sectors[i]=t}}
  if(res.valid&&(!pb||res.time<pb.time))notify(L('个人最佳   ','Personal best   ')+fmt(res.time),6);
  else notify((res.valid?L('完成圈   ','Lap   '):res.reason==='pit'?L('进站圈   ','In lap   '):L('练习圈   ','Practice lap   '))+fmt(res.time),5);
}

/* ---------- maps ---------- */
const DPR=Math.min(2,window.devicePixelRatio||1);
function setupCanvas(id,w,h){const c=$(id);c.width=Math.round(w*DPR);c.height=Math.round(h*DPR);return c}
const mapFull=setupCanvas('mapFull',190,176),mapAhead=setupCanvas('mapAhead',150,176);
const ctx2d=c=>{const x=c.getContext('2d');x.setTransform(DPR,0,0,DPR,0,0);return x};
const mappts=roadPts.filter((_,i)=>i%4===0);
const xmin=Math.min(...mappts.map(p=>p.x)),xmax=Math.max(...mappts.map(p=>p.x)),zmin=Math.min(...mappts.map(p=>p.z)),zmax=Math.max(...mappts.map(p=>p.z));
const mapPos=(p,w,h)=>{const k=.90*Math.min(w/(xmax-xmin),h/(zmax-zmin));return [w/2+(p.x-(xmin+xmax)/2)*k,h/2-(p.z-(zmin+zmax)/2)*k]};
function carMarker(ctx,x,y,yaw,scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(yaw);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.5,6);ctx.lineTo(0,3);ctx.lineTo(-5.5,6);ctx.closePath();ctx.lineWidth=3;ctx.strokeStyle='rgba(8,10,11,.9)';ctx.stroke();ctx.fillStyle='#F4F0E8';ctx.fill();ctx.restore()}
let fullLayer=null;
function drawFull(car){
  const ctx=ctx2d(mapFull),w=190,h=176;ctx.clearRect(0,0,w,h);
  if(!fullLayer){fullLayer=document.createElement('canvas');fullLayer.width=mapFull.width;fullLayer.height=mapFull.height;const c=fullLayer.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);c.lineJoin='round';c.lineCap='round';
    const route=()=>{c.beginPath();mappts.forEach((p,i)=>{const q=mapPos(p,w,h);if(i)c.lineTo(...q);else c.moveTo(...q)});c.closePath()};
    route();c.lineWidth=5;c.strokeStyle='rgba(6,8,9,.6)';c.stroke();c.lineWidth=1.8;c.strokeStyle='rgba(236,230,218,.92)';c.stroke();
    c.fillStyle='#C9A063';for(const g of Course.gates){const q=mapPos(roadPts[Math.round(g/R_STEP)%R_N],w,h);c.beginPath();c.arc(q[0],q[1],1.7,0,7);c.fill()}
    const st=mapPos(Course.road.at(Course.finish),w,h);c.fillStyle='#E2432E';c.fillRect(st[0]-3,st[1]-3,6,6)}
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(fullLayer,0,0);ctx.restore();
  if(car){const q=mapPos((car.inPit?Course.pit:Course.road).at(car.s),w,h);carMarker(ctx,q[0],q[1],car.yaw,.9)}
}
// The ahead map keeps its scale; the car marker drifts a little with speed, brake and throttle.
const yawAt=i=>{const a=roadPts[(i+3+R_N)%R_N],b=roadPts[(i-3+R_N)%R_N];return Math.atan2(a.x-b.x,a.z-b.z)};
const rawK=roadPts.map((_,i)=>{let d=yawAt(i+4)-yawAt(i-4);d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)/(8*R_STEP)});
const K=rawK.map((_,i)=>{let s=0;for(let j=-6;j<=6;j++)s+=rawK[(i+j+R_N)%R_N];return s/13});
function drawAhead(car,shift){
  const lane=car.inPit?Course.pit.at(car.s):null;
  const st=lane?Course.pitRoad[Math.round(car.s/Course.pit.step)].s:car.s;
  const ctx=ctx2d(mapAhead),w=150,h=176,i0=Math.round(st/R_STEP)%R_N,c=lane||roadPts[i0],yaw=lane?lane.yaw:yawAt(i0),hx=Math.sin(yaw),hz=Math.cos(yaw);
  ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round';
  const k=.37,carX=w/2,carY=h-30+shift;
  const proj=i=>{const p=roadPts[(i+R_N)%R_N],dx=p.x-c.x,dz=p.z-c.z;return [carX+(dx*hz-dz*hx)*k,carY-(dx*hx+dz*hz)*k]};
  ctx.font='600 9px Bahnschrift';ctx.textBaseline='middle';
  for(const m of [150,300]){const y=carY-m*k;ctx.strokeStyle='rgba(236,230,218,.13)';ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(8,y+.5);ctx.lineTo(w-8,y+.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(142,145,140,.9)';ctx.textAlign='right';ctx.fillText(String(m),w-8,y-7);ctx.textAlign='left'}
  const from=-8,to=Math.round(430/R_STEP);
  for(const pass of [0,1])for(let j=from;j<to;j++){
    const p0=proj(i0+j),p1=proj(i0+j+1),f=j*R_STEP,sev=clamp((K[(i0+j+R_N)%R_N]-1/520)/(1/48-1/520),0,1);
    ctx.globalAlpha=clamp(1-(f-230)/260,.22,1);
    ctx.strokeStyle=pass?rgb(sev<.5?mixc(BONE,DUST,sev*2):mixc(DUST,KERB,(sev-.5)*2)):'#000';ctx.lineWidth=pass?1.6:7.5;ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();
  }
  ctx.globalAlpha=1;
  if(lane){
    ctx.beginPath();ctx.strokeStyle='#EDB451';ctx.lineWidth=2.2;
    for(let j=car.s-25;j<Math.min(car.s+450,Course.pit.L+4);j+=4){
      const q=Course.pit.at(j),dx=q.x-c.x,dz=q.z-c.z;
      ctx.lineTo(carX+(dx*hz-dz*hx)*k,carY-(dx*hx+dz*hz)*k);
    }
    ctx.stroke();
  }
  carMarker(ctx,carX,carY,0,1.05);
}

/* ---------- start screen ---------- */
const PLATES=[['#3D6BE8','#F4F0E8'],['#E7ED25','#141816'],['#F3E9DC','#B3202F'],['#1E3161','#F6CD83']];
function renderChoices(){
  const box=$('choices');box.textContent='';
  CARS.forEach((c,i)=>{if(!carVisible(c.no))return;const b=el('button',{class:'car'+(i===selected?' on':''),style:'--c:'+PLATES[i][0]+';--t:'+PLATES[i][1],onclick:()=>{selected=i;save('car',i);syncSeat();hydrateChoice()}});
    b.append(el('span',{class:'no',text:'#'+c.no}),el('span',null,el('b',{text:c.make+' '+c.model}),el('small',{text:c.team})));b.setAttribute('aria-pressed',String(i===selected));box.append(b)});
}
const gfxLabel=name=>({low:L('低','Low'),medium:L('中','Medium'),high:L('高','High'),ultra:L('极高','Ultra'),custom:L('自定义','Custom')}[name]||name);
function saveGfxSettings(){
 quality=matchGfxPreset(gfxSettings);save('gfx-settings',gfxSettings);
 save('quality',{low:'performance',medium:'balanced',high:'high',ultra:'ultra',custom:'custom'}[quality]);
 const state=$('gfxPresetState');if(state)state.textContent=gfxLabel(quality);
 document.querySelectorAll('[data-gfx-preset]').forEach(b=>{const active=b.dataset.gfxPreset===quality;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))});
 renderOpts();size();
}
function setGfxPreset(name){if(!GFX_PRESETS[name])return;resetPacing();gfxSettings={...GFX_PRESETS[name]};saveGfxSettings();renderPane()}
const optText=()=>({trans:auto?L('自动换挡','Automatic'):L('手动换挡','Manual'),start:startMode==='flying'?L('飞驰起步','Flying start'):L('维修区出站','Pit lane'),gfx:gfxLabel(quality)});
function renderOpts(){const o=optText();$('optTrans').lastChild.textContent=o.trans;$('optStart').lastChild.textContent=o.start;$('optGfx').lastChild.textContent=o.gfx;$('ver').textContent='v'+VERSION+' · OFFLINE'}
function hydrateChoice(){
  const c=CARS[selected],lineup=$('driverLineup');
  $('identity').textContent='#'+c.no+'   /   '+c.team.toUpperCase();
  $('carTitle').textContent=c.make+' '+c.model;
  lineup.textContent=c.driver||'';
  lineup.hidden=!c.driver;
  $('garageBest').textContent=fmt(bestOf(c.no)?.time);
  document.querySelectorAll('.car').forEach((b,i)=>{b.classList.toggle('on',i===selected);b.setAttribute('aria-pressed',String(i===selected))});
  if(showroom){
   const requested=selected;$('start').disabled=true;
   if(showCar){showroom.remove(showCar);disposeCar(showCar);showCar=null}
   RaceModels.load(requested).then(()=>{
    if(selected!==requested)return;
    if(showCar){showroom.remove(showCar);disposeCar(showCar)}
    showCar=RaceModels.instance(requested);showCar.position.y=.106;showroom.add(showCar);$('start').disabled=false;
   }).catch(err=>{if(selected===requested){$('fatal').hidden=false;$('fatal').textContent=L('车型加载失败 · ','Could not load the car · ')+err.message}});
  }
}
function disposeCar(car){car.userData.visualFxCleanup?.();car.userData.releaseVideo?.();if(car.userData.imported){for(const m of car.userData.instanceMaterials)m.dispose();return}car.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();if(o.material.map){o.material.map.dispose();o.material.dispose()}else if(o.material.userData.unique)o.material.dispose()})}
let exposureStep=clamp(Math.round(Number(getPref('track-EV',0))||0),-6,6);
let rearVideo=getPref('rear-video',true),glassEnabled=getPref('cabin-film',true)!==false;
let localReflections=getPref('local-reflection',true)!==false;
function size(){
  if(!renderer)return;perfMemoryBytes=0;const rect=$('stage').getBoundingClientRect();
  SurfaceFilms.quality(gfxSettings.textureDetail);
  if(world){world.setShadowQuality?.(gfxSettings.shadowResolution);world.vegetation.setDistanceScale?.(gfxSettings.vegetationDistance/100);world.farForest.forEach(m=>m.visible=gfxSettings.vegetationDistance>=90)}
  renderer.shadowMap.enabled=gfxSettings.shadowResolution>0;const driving=phase==='run'||phase==='pause'||phase==='loading';
  renderer.toneMapping=driving?THREE.CustomToneMapping:THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=driving?.884*Math.pow(2,exposureStep/10):.94;
  // setPixelRatio also resizes the drawing buffer. A no-op resize after
  // warm-up discards the just-rendered frame on Chromium.
  const ratio=Math.min(2,(window.devicePixelRatio||1)*gfxSettings.renderScale/100);
  const screenW=Math.max(1,rect.width),screenH=Math.max(1,rect.height);
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  const previous=renderer.getSize(new THREE.Vector2());
  if(previous.x!==screenW||previous.y!==screenH)renderer.setSize(screenW,screenH,false);
  postFX?.setSize(driving?gfxSettings:null);camera.aspect=rect.width/Math.max(1,rect.height);
  const ui=clamp(Math.min(innerWidth/1600,innerHeight/900),.5,1.35)*(clamp(Number(getPref('ui-scale',100))||100,80,120)/100);document.documentElement.style.setProperty('--ui',ui.toFixed(3));
  if(world&&driving){
    const gain=postFX?.enabled&&!postFX.failed&&(gfxSettings.fxaa||gfxSettings.bloom||gfxSettings.ssao||gfxSettings.msaa||glassEnabled&&camMode===1)?1:Math.pow(2,exposureStep/10);
    world.sky.material.uniforms.skyGain.value=gain;
    world.scene.fog.color.set(0xafc2d4).multiplyScalar(Math.sqrt(gain));
  }
  // In the showroom the car sits in the middle of the area left of the side panel.
  if(phase==='run'||phase==='pause'||phase==='loading')camera.clearViewOffset();else camera.setViewOffset(rect.width,rect.height,220*ui,0,rect.width,rect.height);
  camera.updateProjectionMatrix();
}
function makeInterior(){const g=new THREE.Group();g.userData.paint=fitCockpit(g,selected);return g}
function resetState(mode='pit'){visualFX?.clear();a=mode==='flying'?flyingCar(CARS[selected]):spawnCar();previousPose=null;history=[];histFrames=0;rewinding=false;focusedCamera=false;acc=0;keys.clear();resetHudRpm()}
const paint=()=>new Promise(r=>{let done=false;const f=()=>{if(!done){done=true;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,80)});
const STAGES=[()=>L('天空与场景','Sky & scene'),()=>L('护栏与看台','Barriers & stands'),()=>L('维修区与路面','Pit lane & road'),()=>L('地形与植被','Terrain & vegetation'),()=>L('建筑与标识','Buildings & signs'),()=>L('车辆','Cars'),()=>L('声音','Audio'),()=>L('就绪','Ready')];
const STAGE_AT=[0,1,1,2,3,4],STAGE_P=[.03,.15,.3,.45,.72,.88];
function setLoad(p,trace,at,dialId,capId,stagesId){$(dialId).classList.remove('idle');$(dialId).innerHTML=dialSVG(p,trace);$(capId).textContent=STAGES[at]();$(stagesId).innerHTML=STAGES.map((s,i)=>`<i class="${i<at?'done':i===at?'now':''}"></i>`).join('')}
async function start(){
  if(!renderer||$('start').disabled||phase!=='garage'||$('gw88Reward').open||!carVisible(CARS[selected].no))return;
  try{
   phase='loading';sessionReset();$('loading').hidden=false;$('loading').classList.remove('fade');setLoad(.03,0,0,'driveDial','driveCap','driveStages');await paint();
   if(!world){world=await makeWorld(async i=>{setLoad(STAGE_P[i],STAGE_P[i],STAGE_AT[i],'driveDial','driveCap','driveStages');await paint()});installShadowCascades(world,camera,gfxSettings.shadowResolution);world.visualFX=new RingkoVisualFX(world.scene);}
   setLoad(.93,.93,5,'driveDial','driveCap','driveStages');await paint();
   if(raceCar){world.scene.remove(raceCar,inside);disposeCar(raceCar);disposeCar(inside)}
   raceCar=RaceModels.instance(selected);NaturalLight.car(raceCar);world.setupShadowMaterials?.(raceCar);
   inside=makeInterior();world.setupShadowMaterials?.(inside);world.scene.add(raceCar,inside);visualFX=world.visualFX;visualFX.attachCar(raceCar,selected);
   resetState(startMode);
   setLoad(.97,.97,6,'driveDial','driveCap','driveStages');await paint();
   audioFX.start(CARS[selected]);
   // Upload the visible meshes and initialise shadow, reflection and post-FX
   // targets behind the loading screen. No driver input or timer advances here.
   size();resetPacing();
   const waitUntil=performance.now()+3500;
   while(!SurfaceFilms.ready()&&performance.now()<waitUntil)await paint();
   // Warm the alternate driver's view, its LCD materials and rear feed
   // behind the opaque loader. Keep the selected view and clock untouched.
   // Skip when the other view would require a new depth target.
   if(gfxSettings.ssao&&gfxSettings.cabinDetail){
     const chosen=camMode;
     try{
       camMode=chosen===1?0:1;focusedCamera=false;
       renderDrive(.001);
     }finally{camMode=chosen;focusedCamera=false}
     await paint();
   }
   for(let pass=0;pass<3;pass++){renderDrive(.001);await paint()}
   // Poll asynchronously while the loading overlay is still up. A single
   // fence here avoids a driver stall in the first timed frame.
   const gl=renderer.getContext();
   if(gl.fenceSync){
     const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
     if(fence){
       const stop=performance.now()+1400;gl.flush();
       try{while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()<stop)await paint()}
       finally{gl.deleteSync(fence)}
     }
   }
   setLoad(1,1,7,'driveDial','driveCap','driveStages');await paint();
   clockPrev=performance.now();
   phase='run';lobbyMusic.fadeOut();document.body.classList.add('racing');$('garage').hidden=true;$('hud').hidden=false;size();applyLook();
   $('loading').classList.add('fade');setTimeout(()=>{$('loading').hidden=true},650);
   notify(a.armed?L('飞驰起步 · 正向过线即开始计时','Flying start · the clock starts when you cross the line'):L('维修区限速 60 km/h · 完成出站圈后开始计时','Pit lane 60 km/h · finish the out lap to start timing'),5);renderDrive(.016);renderCluster();updateHud();
   if(document.hidden)pauseGame();
  }catch(e){failure(e)}
}
function fillPause(){
  $('pauseTitle').textContent=a.inPit?L('维修区','Pit lane'):a.lap?L('计时圈 ','Timed lap ')+String(a.lap).padStart(2,'0'):a.armed?L('飞驰准备','Flying start'):L('出站圈','Out lap');
  const ref=comparisonLap();
  $('pauseStats').textContent='v'+VERSION+'   ·   '+speedometer(Math.hypot(a.u,a.v))+' KM/H   ·   '+(a.lap?(a.inPit?L('进站圈','In lap'):a.invalid||a.rewound||a.recovered?L('练习圈','Practice'):L('有效圈','Valid')):L('未计时','Not timed'))+(ref?'   ·   '+(referenceIsHistorical()?L('比较圈 ','Reference '):L('本场最佳 ','Session best '))+fmt(ref.time):'');
}
function pauseGame(){Driver.stop();if(phase!=='run')return;phase='pause';keys.clear();acc=0;lobbyMusic.stop();audioFX.quiet(true);fillPause();openOverlay('pause')}
function resume(){if(phase!=='pause')return;closeOverlay('pause');phase='run';keys.clear();previousPose=null;acc=0;clockPrev=performance.now();audioFX.quiet(false)}
function back(){closeOverlay('pause');phase='garage';sessionReset();$('garage').hidden=false;$('hud').hidden=true;document.body.classList.remove('racing');audioFX.quiet(true);lobbyMusic.restart();hydrateChoice();size();applyLook();showGw88Reward()}
function cycleCamera(){camMode=(camMode+1)%4;if(!gfxSettings.ssao)size();save('camera',camMode);focusedCamera=false;applyLook();notify(L(camNames[camMode][0],camNames[camMode][1])+L('视角',' view'),1.2)}
function changeMode(){if(a)a.manualHold=0;auto=!auto;save('auto',auto);renderOpts();notify(auto?L('自动换挡','Automatic gearbox'):L('手动序列换挡','Manual gearbox'))}
function recover(){visualFX?.clear();const p=(a.inPit?Course.pit:Course.road).at(a.s);Object.assign(a,{d:0,u:0,v:0,r:0,steer:0,rackRate:0,railRub:0,floorRub:0,floorLoaded:false,bottomTimer:0,hit:0,yaw:p.yaw,gear:1,omegaF:0,omegaR:0,tcCut:0,absF:0,absR:0,bcCut:0,recovered:!!a.lap,shift:0,wheelOmega:null,patchAngles:null,transferAx:0,releases:null,throttle:0,manualHold:0,ax:0,ay:0,roll:0,pitch:0,heave:0,rollRate:0,pitchRate:0,heaveRate:0,ride:[0,0,0,0],rideRate:[0,0,0,0]});history=[];previousPose=null;focusedCamera=false;resume();notify(L('车辆已扶正 · 当前圈为练习圈','Car recovered · this lap is a practice lap'))}

/* ---------- hidden car reward ---------- */
function saveGw88Unlock(state){gw88Unlock=state;save(GW88_UNLOCK,state)}
function showGw88Reward(){
  const dialog=$('gw88Reward');
  if(phase==='garage'&&gw88Unlock==='pending'&&!dialog.open){
    $('gw88RewardArt').src='gw88-reward.png';
    dialog.showModal();
  }
}
$('gw88Reward').addEventListener('cancel',event=>event.preventDefault());
$('gw88Confirm').onclick=()=>{
  if(phase!=='garage'||gw88Unlock!=='pending'||!$('gw88Reward').open)return;
  saveGw88Unlock('unlocked');
  repairComparison();renderChoices();renderCredits();
  $('gw88Reward').close();
  $('choices').lastElementChild?.focus();
};

/* ---------- overlays ---------- */
const OVERLAYS=['settings','pause','help','credits'];
function openOverlay(id){listening=null;for(const o of OVERLAYS)$(o).hidden=o!==id;if(id==='settings'){renderTabs();renderPane()}}
function closeOverlay(id){if(id==='settings')listening=null;$(id).hidden=true;if(phase==='pause'&&id!=='pause')openOverlay('pause')}
function anyOverlay(){return OVERLAYS.some(o=>!$(o).hidden)}
function openHelp(){if(phase==='run')pauseGame();openOverlay('help')}
document.querySelectorAll('[data-open]').forEach(e=>e.addEventListener('click',()=>{const id=e.dataset.open;if(id==='help')openHelp();else if(id==='credits')openOverlay('credits');else if(phase==='run'){pauseGame();openOverlay('settings')}else{ui.tab=id;openOverlay('settings')}}));
document.querySelectorAll('[data-close]').forEach(e=>e.addEventListener('click',()=>closeOverlay(e.dataset.close)));
document.querySelectorAll('[data-lang]').forEach(e=>e.addEventListener('click',()=>setLang(e.dataset.lang)));

/* ---------- key bindings ---------- */
const DEFAULT_BINDS={gas:['KeyW','ArrowUp'],brake:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyE',''],down:['KeyQ',''],mode:['KeyM',''],camera:['KeyV',''],rewind:['KeyR',''],pause:['Escape','KeyP']};
let binds=(()=>{const b=getPref('binds',{}),out={};for(const k in DEFAULT_BINDS){const v=Array.isArray(b[k])?b[k]:[];out[k]=[0,1].map(i=>typeof v[i]==='string'?v[i]:DEFAULT_BINDS[k][i])}return out})();
const ACTIONS=[['gas',['油门','Throttle'],'RT'],['brake',['制动','Brake'],'LT'],['steer',['转向','Steer'],()=>L('左摇杆','Left stick')],['up',['升挡','Shift up'],'RB'],['down',['降挡','Shift down'],'LB'],['mode',['切换变速箱','Gearbox mode'],()=>L('十字键 上','D-pad up')],['camera',['切换视角','Camera'],'Y'],['rewind',['回溯（按住）','Rewind (hold)'],'X'],['pause',['暂停','Pause'],'Menu']];
function keyName(code){if(!code)return '＋';const m={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'Esc',Space:'Space',Enter:'Enter',Tab:'Tab',Backspace:'Bksp',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt'}[code];if(m)return m;const p=code.match(/^(Key|Digit|Numpad)(.+)$/);return p?(p[1]==='Numpad'?'Num ':'')+p[2]:code}
const bindSlots=id=>id==='steer'?[['left',0],['right',0],['left',1],['right',1]]:[[id,0],[id,1]];
function setBind(id,slot,code){
  if(code){for(const k in binds)binds[k]=binds[k].map(c=>c===code?'':c)}binds[id][slot]=code;save('binds',binds);listening=null;renderPane();
}
function finishListen(code){if(!listening)return;if(['Escape','F1','F3','F11'].includes(code)){listening=null;renderPane();return}setBind(listening[0],listening[1],code)}

/* ---------- settings ---------- */
const TABS=[['controls',['控制','Controls']],['assists',['驾驶辅助','Assists']],['view',['视角','View']],['hud',['界面','Interface']],['laps',['圈速','Laps']],['gfx',['画面','Graphics']],['audio',['声音','Audio']]];
const ui={tab:'controls',lapFilter:'all'};
function renderTabs(){
  const box=$('tabs');box.textContent='';
  box.append(el('div',{class:'mark'},el('span',{id:'tabIcon'}),el('span',null,el('b',{text:'RINGKO'}),el('em',{text:'GREEN HELL'}))));
  $('tabIcon').innerHTML=iconSVG(40);
  for(const [id,names] of TABS){const i=TABS.findIndex(x=>x[0]===id);box.append(el('button',{class:id===ui.tab?'on':'',onclick:()=>{ui.tab=id;renderTabs();renderPane()}},el('i',{text:'0'+(i+1)}),L(names[0],names[1])))}
  box.append(el('div',{class:'foot'},L('设置即时生效','Changes apply at once'),el('br'),L('并保存在本机','and are saved on this device')));
}
const seg=(items,current,onPick)=>el('span',{class:'seg'},items.map(([v,label])=>el('button',{class:v===current?'on':'',onclick:()=>onPick(v)},el('span',{text:label}))));
const slider=(min,max,value,onInput,step=1)=>{const s=el('input',{type:'range',min,max,step,value});const paintv=()=>s.style.setProperty('--p',((s.value-min)/(max-min)*100).toFixed(1)+'%');s.addEventListener('input',()=>{paintv();onInput(Number(s.value))});paintv();return s};
const setrow=(label,...ctl)=>el('div',{class:'setrow'},el('span',{text:label}),...ctl);
function renderPane(){
  if(ui.tab!=='controls')listening=null;
  const pane=$('pane');pane.textContent='';pane.classList.toggle('gfx-pane',ui.tab==='gfx');const tab=TABS.find(x=>x[0]===ui.tab);
  pane.append(el('div',{class:'bignum',text:'0'+(TABS.indexOf(tab)+1)}),el('h2',{text:L(tab[1][0],tab[1][1])}));
  ({controls:paneControls,assists:paneAssists,view:paneView,hud:paneHud,laps:paneLaps,gfx:paneGfx,audio:paneAudio})[ui.tab](pane);
  const ev=el('div',{class:'elev'});ev.innerHTML=elevSVG(860,130,'#0B0D0C',.6,'#ECE6DA',.2);pane.append(ev);
}
function paneControls(p){
  Driver.options(p,false);
  p.append(el('p',{class:'desc',text:L('点击键位后按下新键，右键清空。Esc 取消改键。F1、F3、F11 为保留键。','Click a key, then press a new key. Right-click to clear. Esc cancels. F1, F3 and F11 are reserved.')}));
  const tb=el('table',{class:'bind'},el('tr',null,el('th',{text:L('操作','Action')}),el('th',{text:L('键盘','Keyboard')}),el('th',{text:L('手柄','Gamepad')})));
  for(const [id,names,pad] of ACTIONS){
    const cell=el('td',{class:'k'});
    for(const [bid,slot] of bindSlots(id)){const isListen=listening&&listening[0]===bid&&listening[1]===slot;
      cell.append(el('button',{class:'key'+(isListen?' listen':''),text:isListen?L('按下新按键…','Press a key…'):keyName(binds[bid][slot]),onclick:()=>{listening=[bid,slot];renderPane()},oncontextmenu:e=>{e.preventDefault();setBind(bid,slot,'')}}))}
    tb.append(el('tr',null,el('td',{text:L(names[0],names[1])}),cell,el('td',{class:'pad',text:typeof pad==='function'?pad():pad})));
  }
  p.append(tb,el('div',{class:'actions'},el('button',{class:'btn ghost small',onclick:()=>{binds=JSON.parse(JSON.stringify(DEFAULT_BINDS));save('binds',binds);listening=null;renderPane()}},el('span',{text:L('恢复默认键位','Reset keys')}))));
}
const assist={tc:2,abs:2,bc:1,esc:3,bias:55};
const ASSISTS=[['esc',['车身稳定与转向辅助','Stability & steering assist'],0,3],['tc',['TC · 牵引力控制','TC · traction control'],0,3],['abs',['ABS · 防抱死','ABS · anti-lock'],0,3],['bc',['BC · 制动稳定辅助','BC · brake stability'],0,2]];
for(const [key,,min,max] of ASSISTS){const raw=Number(getPref(key,assist[key]));assist[key]=Number.isFinite(raw)?clamp(Math.round(raw),min,max):assist[key]}
{const raw=Number(getPref('bias',assist.bias));assist.bias=Number.isFinite(raw)?clamp(Math.round(raw),48,66):assist.bias}
function paneAssists(p){
  p.append(el('p',{class:'desc',text:L('v'+VERSION+' · 转角由输入和车速决定。稳定辅助限制横摆，TC 控制后轮空转。3 级更稳，1 级允许更多滑动。高速大幅变向可能失控。','v'+VERSION+' · Steering follows input and speed. Stability limits yaw and TC limits wheelspin. Use 3 for more support or 1 for more slip. Hard reversals at speed can cause a spin.')}));
  for(const [key,names,min,max] of ASSISTS)p.append(setrow(L(names[0],names[1]),seg(Array.from({length:max-min+1},(_,i)=>[min+i,min+i===0?L('关闭','Off'):L(min+i+' 级','Level '+min+i)]),assist[key],v=>{assist[key]=v;save(key,v);renderPane()})));
  const out=el('em',{text:assist.bias+'%'});
  p.append(setrow(L('前轮制动力占比','Front brake bias'),slider(48,66,assist.bias,v=>{assist.bias=v;save('bias',v);out.textContent=v+'%'}),out));
  p.append(el('p',{class:'desc',style:'margin-top:18px',text:L('TC 限制驱动轮空转。ABS 在车轮趋于锁死时释放制动力。BC 在弯中刹车时减小后轴制动压力。数字越高，介入越强。','TC limits drive wheel spin. ABS releases brake pressure when a wheel is about to lock. BC reduces rear brake pressure when braking in a corner. A higher number means stronger intervention.')}));
}
const viewSettings=[['eyeHeight',['座椅高度（厘米）','Seat height (cm)'],-10,12,0],['eyeBack',['座椅前后（厘米，正值向后）','Seat fore-aft (cm, positive is back)'],-18,18,0],['eyeFov',['车内垂直视野（度）','Cabin vertical field of view (deg)'],48,80,62]];
const seatByCar=CARS.map((_,i)=>Object.fromEntries(viewSettings.map(([key,,min,max,initial])=>[key,clamp(Number(getPref('seat-'+i+'-'+key,initial)),min,max)])));
function syncSeat(){for(const [key] of viewSettings){const s=$('seat-'+key);if(s){s.value=seatByCar[selected][key];$('value-'+key).textContent=s.value;s.dispatchEvent(new Event('input'))}}}
function paneView(p){
  Driver.options(p,true);
  p.append(el('p',{class:'desc',text:L('追尾视角稳定越高，车身相对镜头的转动越明显。动态视野控制随车速变化的广角和加减速时的跟车距离，设为 0 可固定。','Higher chase stability lets the car rotate more within the frame. Set the speed effect to zero for a fixed field of view and distance.')}));
  for(const [key,names,min,max] of viewSettings){const out=el('em',{text:seatByCar[selected][key]});
    p.append(setrow(L(names[0],names[1]),slider(min,max,seatByCar[selected][key],v=>{seatByCar[selected][key]=v;out.textContent=v;save('seat-'+selected+'-'+key,v)}),out))}
}
const toggle=(label,key,def)=>setrow(label,seg([[true,L('显示','Show')],[false,L('隐藏','Hide')]],getPref(key,def)!==false,v=>{save(key,v);applyHudPrefs();renderPane()}));
function paneHud(p){
  p.append(toggle(L('全程地图','Full map'),'map-full',true),toggle(L('前方小地图','Ahead mini-map'),'map-ahead',true),toggle(L('换挡提示灯','Shift lights'),'shift-lights',true));
  const out=el('em',{text:clamp(Number(getPref('ui-scale',100))||100,80,120)+'%'});
  p.append(setrow(L('界面缩放','Interface scale'),slider(80,120,clamp(Number(getPref('ui-scale',100))||100,80,120),v=>{save('ui-scale',v);out.textContent=v+'%';size()}),out));
  p.append(setrow(L('语言','Language'),seg([['zh','中文'],['en','English']],lang,setLang)));
  p.append(setrow(L('计时段颜色','Sector colours'),el('span',{class:'pill',style:'border-color:var(--purple);color:var(--purple)'},el('span',{text:L('紫 · 刷新比较范围的最快分段','Purple · fastest of the comparison range')})),el('span',{class:'pill',style:'border-color:var(--green);color:var(--green)'},el('span',{text:L('绿 · 快于或持平于比较圈','Green · faster than or level with the reference lap')})),el('span',{class:'pill',style:'border-color:var(--yellow);color:var(--yellow)'},el('span',{text:L('黄 · 慢于比较圈','Yellow · slower than reference')}))));
}
function applyHudPrefs(){shiftLights=getPref('shift-lights',true)!==false;$('mapFullBox').hidden=getPref('map-full',true)===false;$('mapAheadBox').hidden=getPref('map-ahead',true)===false}
const stamp=ms=>{const d=new Date(ms);return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function lapCodePanel(availableLaps,pending){
  const card=el('section',{class:'lap-code-card','aria-labelledby':'lap-code-heading'});
  const status=el('p',{class:'desc lap-code-status',role:'status',text:pending||''});
  const button=(zh,en,fn)=>el('button',{type:'button',class:'btn ghost small',onclick:fn},el('span',{text:L(zh,en)}));
  const ready=availableLaps.filter(l=>!l.imported).map(lap=>({lap,code:encodeLapCode(lap)})).filter(x=>x.code)
    .sort((a,b)=>Number(b.lap.valid)-Number(a.lap.valid)||a.lap.time-b.lap.time||(b.lap.at||0)-(a.lap.at||0));
  const select=el('select',{id:'lap-code-source',class:'lap-compare'},...ready.map(({lap},i)=>
    el('option',{value:i,text:['#'+lap.car,fmt(lap.time),lapType(lap),lap.at?stamp(lap.at):''].filter(Boolean).join(' · ')})));
  select.disabled=!ready.length;
  if(!ready.length)select.append(el('option',{text:L('暂无可分享的完整圈','No complete laps to share yet')}));
  const outgoing=el('input',{id:'lap-code-out',type:'text',readonly:'','aria-label':L('我的圈速码','My lap code'),spellcheck:'false'});
  const incoming=el('input',{id:'lap-code-in',type:'text',maxlength:LAP_CODE_LIMIT,spellcheck:'false',autocomplete:'off',
    'aria-label':L('对方的圈速码','Other driver’s lap code'),placeholder:L('粘贴对方的圈速码','Paste the other driver’s lap code')});
  const changeCode=()=>{outgoing.value=ready[select.value]?.code||'';};
  select.addEventListener('change',()=>{changeCode();status.textContent=''});
  const copy=button('复制我的码','Copy my code',async()=>{
    if(!outgoing.value)return;
    try{
      await navigator.clipboard.writeText(outgoing.value);
      if(card.isConnected)status.textContent=L('圈速码已复制。','Lap code copied.');
    }catch{
      if(!card.isConnected)return;
      outgoing.focus();outgoing.select();
      status.textContent=L('已选中圈速码，请按 Ctrl+C 复制。','The code is selected. Press Ctrl+C to copy.');
    }
  });
  copy.disabled=!ready.length;
  outgoing.hidden=!ready.length;
  function apply(){
    const result=importLapCode(incoming.value),lap=parseLapCode(incoming.value);
    if(result==='ok'){
      if(ui.lapFilter!=='all'&&ui.lapFilter!==lap.car)ui.lapFilter='all';
      ui.codeNotice=L('已导入 · ','Imported · ')+lapType(lap)+' · #'+lap.car+' · '+fmt(lap.time)+
        L('。可在下表勾进比较范围，或在上方设成 HUD 比较圈。','. Check it below to include it in range, or select it as your HUD reference above.');
      renderPane();
      $('lap-code-in').focus({preventScroll:true});
      return;
    }
    if(result==='invalid')incoming.setAttribute('aria-invalid','true');
    status.textContent={
      invalid:L('无法导入：圈速码无效、版本不兼容，或车辆不可用。','Could not import: invalid code, incompatible format, or unavailable car.'),
      duplicate:L('这条圈速已经导入，无需重复添加。','This lap is already imported.'),
      full:L('已存满 500 条导入圈，请先删除一条。','The 500-import limit is reached. Delete a shared lap first.'),
      error:L('无法写入本地存储。','Could not write to local storage.')
    }[result];
  }
  incoming.addEventListener('input',()=>{incoming.removeAttribute('aria-invalid');status.textContent=''});
  incoming.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();apply()}});
  card.append(el('h3',{id:'lap-code-heading',text:L('圈速码 · 好友比较','Lap codes · Compare with friends')+' · '+RULE.toUpperCase()}),
    el('p',{class:'desc',text:L('离线分享车号、有效或练习状态，以及总圈速和九段成绩，不含账号。导入圈可用于比较，但不计个人最佳，成绩不验真。','Share car number, valid or practice status, lap time and nine sectors offline. Imports are unverified and can be used for comparisons, but do not count as personal bests.')}),
    el('label',{for:'lap-code-source',text:L('分享我跑的圈','Share a lap I drove')}),
    el('div',{class:'lap-code-row'},select,copy),outgoing,
    el('div',{class:'lap-code-row'},incoming,button('导入圈速码','Import lap code',apply)),status);
  changeCode();
  return card;
}
function paneLaps(p){
  hydrateLapIds();repairComparison();
  const availableLaps=visibleLaps();
  const compareOptions=availableLaps.sort((a,b)=>(b.at||0)-(a.at||0)).map(l=>{
    const state=(l.imported?L('导入 · ','Imported · '):'')+lapType(l);
    return el('option',{value:l.id,text:[('#'+l.car),fmt(l.time),state,l.at?stamp(l.at):l.imported?'':L('旧记录','Earlier')].filter(Boolean).join(' · ')});
  });
  const compareSelect=el('select',{class:'lap-compare','aria-label':L('HUD 比较圈','HUD reference lap')},
    el('option',{value:'auto',text:L('自动 · 范围内最佳圈速','Auto · fastest lap in range')}),
    ...compareOptions);
  compareSelect.value=manualReference?.id||'auto';
  compareSelect.addEventListener('change',()=>{setCompareLapId(compareSelect.value);renderPane();if(a&&phase!=='boot')updateHud()});
  const compareRow=setrow(L('HUD 比较圈','HUD reference'),compareSelect);
  const scopeCount=el('output',{'aria-live':'polite'});
  const rowByLap=new Map();
  function updateScopeDisplay(){
    const count=availableLaps.filter(l=>sectorScope.has(l.id)).length;
    scopeCount.textContent=count?
      L('已选 '+count+' 圈','Selected laps: '+count):
      L('未勾选 · 使用本场有效圈','No selection · use valid laps from this session');
    const reference=comparisonLap();
    for(const [lap,row] of rowByLap)row.classList.toggle('compare',lap===reference);
  }
  const scopeRow=setrow(L('历史最佳分段比较范围','Historical sector comparison range'),scopeCount);
  const list=ui.lapFilter==='all'?availableLaps:availableLaps.filter(l=>l.car===ui.lapFilter),valid=list.filter(l=>l.valid).length,pb=list.reduce((m,l)=>!l.imported&&l.valid&&(!m||l.time<m.time)?l:m,null);
  const stats=el('div',{class:'stats'},el('div',null,el('span',{text:L('总圈数','Total laps')}),el('b',{class:'num',text:String(list.length)})),el('div',null,el('span',{text:L('有效圈数','Valid laps')}),el('b',{class:'num',text:String(valid)})),el('div',null,el('span',{text:L('个人最佳','Personal best')}),el('b',{class:'num',text:fmt(pb?.time)})),el('div',null,el('span',{text:L('占用','Storage')}),el('b',{class:'num',text:Math.max(1,Math.round(JSON.stringify(availableLaps).length/1024))+' KB'})));
  const bar=el('div',{class:'toolbar'},seg([['all',L('全部','All')],...CARS.filter(c=>carVisible(c.no)).map(c=>[c.no,'#'+c.no]),...(laps.some(l=>l.car==='99')?[['99',L('#99 旧记录','#99 archive')]]:[])],ui.lapFilter,v=>{ui.lapFilter=v;renderPane()}),el('span',{class:'grow'}),el('button',{class:'btn ghost small',onclick:exportLaps},el('span',{text:L('导出 JSON','Export JSON')})),el('button',{class:'btn danger small',onclick:()=>{if(confirm(L('清空全部圈速记录（含导入）？','Clear all lap records, including imports?'))){const old=importedLaps.slice();importedLaps.splice(0,old.length,...old.filter(l=>!carVisible(l.car)));if(!saveImportedLaps()){importedLaps.splice(0,importedLaps.length,...old);alert(L('无法保存，请检查本地存储。','Could not save. Check local storage.'));return}laps=laps.filter(l=>!carVisible(l.car));saveLaps();setCompareLapId('auto');sessionReset();renderPane();hydrateChoice()}}},el('span',{text:L('清空全部','Clear all')})));
  const tb=el('table',{class:'laps'},el('tr',null,el('th',{text:L('时间','Time')}),el('th',{text:L('车辆','Car')}),el('th',{text:L('圈速','Lap')}),el('th',{text:L('与最佳差','Gap to best')}),el('th',{text:L('计时段','Sectors')}),el('th',{text:L('状态','Status')}),el('th',{text:L('纳入范围','In range')}),el('th')));
  if(!list.length)tb.append(el('tr',null,el('td',{class:'empty',colspan:8,text:L('还没有圈速记录。','No laps recorded yet.')})));
  const byCar=new Map(CARS.map(car=>{
    const valid=laps.filter(l=>l.car===car.no&&l.valid);
    return [car.no,{ref:bestOf(car.no),sectors:sectorMinimum(valid)}];
  }));
  for(const l of list.slice().reverse()){
    const {ref,sectors:sb}=byCar.get(l.car)||{ref:null,sectors:[]};
    const isBest=ref===l,gap=ref&&!isBest?l.time-ref.time:null;
    const mini=el('span',{class:'mini'});for(let i=0;i<9;i++){const t=sectorTime(l.splits,i,l.time),r=ref?sectorTime(ref.splits,i,ref.time):undefined;mini.append(el('i',{style:'background:'+(t===undefined?'var(--grey)':l.valid&&sb[i]!==undefined&&t<=sb[i]?'var(--purple)':r===undefined||t<=r?'var(--green)':'var(--yellow)')}))}
    const state=el('span',{class:'pill '+(l.valid?'on':'warn')},el('span',{text:(l.imported?L('导入 · ','Imported · '):'')+
      (isBest?L('有效圈 · 个人最佳','Valid lap · personal best'):lapType(l))}));
    const sectors=el('details',{class:'lap-splits'},el('summary',{'aria-label':L('展开九段成绩','Show nine sector times')},mini),
      el('div',{class:'lap-split-values num'},Array.from({length:LAP_CODE_N},(_,i)=>
        el('span',{text:'S'+(i+1)+'  '+fmt(sectorTime(l.splits,i,l.time))+
          (Number.isFinite(l.speeds?.[i])?' · '+l.speeds[i]+' km/h':'')}))));
    const included=el('input',{type:'checkbox',class:'lap-scope','aria-label':L('纳入比较范围','Include in comparison range')+' · #'+l.car+' '+fmt(l.time)});
    included.checked=sectorScope.has(l.id);
    included.disabled=manualReference===l;
    if(included.disabled)included.title=L('当前比较圈已自动纳入范围','The selected reference is always included in the range');
    included.addEventListener('change',()=>{
      setSectorScope(l.id,included.checked);
      updateScopeDisplay();
      if(a&&phase!=='boot')updateHud();
    });
    const trow=el('tr',{class:isBest?'best':''},
      el('td',{text:l.imported?'—':l.at?stamp(l.at):L('旧记录','Earlier')}),el('td',{text:'#'+l.car}),el('td',{class:'num',text:fmt(l.time)}),
      el('td',{class:'num',text:gap===null?'—':signed(gap)}),el('td',null,sectors),el('td',null,state),el('td',null,included),
      el('td',{class:'del',text:'×',onclick:()=>{if(removeLap(l)){renderPane();hydrateChoice()}else alert(L('无法保存，请检查本地存储。','Could not save. Check local storage.'))}}));
    rowByLap.set(l,trow);tb.append(trow);
  }
  updateScopeDisplay();
  p.append(compareRow,scopeRow,el('p',{class:'desc compare-note',text:L(
    '在下表勾选用于判定紫色分段的历史圈。手动比较圈会自动纳入，练习圈也可选。未勾选时自动比较使用本场有效圈。','Check laps below to set the purple-sector range. A manually selected reference is included automatically. Practice laps can be selected. With no selection, automatic comparison uses valid laps from this session.')}),lapCodePanel(availableLaps,ui.codeNotice),stats,bar,tb);
  ui.codeNotice='';
}
function exportLaps(){const blob=new Blob([JSON.stringify({game:'Ringko: Green Hell',version:VERSION,exported:new Date().toISOString(),laps:visibleLaps()},null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),a=el('a',{href:u,download:'ringko-laps.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function paneGfx(p){
 p.classList.add('gfx-pane');
 const withHint=(row,zh,en)=>el('div',{class:'gfx-item'},row,el('p',{class:'gfx-hint',text:L(zh,en)}));
 const presetBox=el('span',{class:'seg gfx-presets'},['low','medium','high','ultra'].map(name=>el('button',{'data-gfx-preset':name,'aria-pressed':String(name===quality),class:name===quality?'on':'',onclick:()=>setGfxPreset(name)},el('span',{text:gfxLabel(name)}))));
 p.append(withHint(setrow(L('整体画质','Preset'),presetBox,el('em',{id:'gfxPresetState',text:gfxLabel(quality)})),
  '一键切换四档默认画质（低：核显流畅；中：原生均衡；高：115% 超采样 + 1536² 阴影；极高：135% 超采样 + 2048² 阴影与全特效）。单独微调后显示“自定义”，即时生效并保存。',
  'Applies one of 4 presets (Low: performance; Medium: balanced native; High: 115% supersampling + 1536² shadows; Ultra: 135% supersampling + 2048² shadows). Adjusting any item switches to Custom.'));
 const rangeRow=(label,key,min,max,step,format,zh,en)=>{
  const out=el('em',{text:format(gfxSettings[key])});
  return withHint(setrow(label,slider(min,max,gfxSettings[key],v=>{gfxSettings[key]=v;out.textContent=format(v);saveGfxSettings()},step),out),zh,en);
 };
 p.append(rangeRow(L('渲染分辨率','Render resolution'),'renderScale',75,150,5,v=>v+'%',
  '按显示器原生像素缩放内部渲染尺寸。100% 为原生清晰度；>100% 超采样可显著压低远景护栏与标线锯齿，但 GPU 开销随之升高。',
  'Scales internal render resolution relative to your display pixel ratio. Above 100% supersamples fine barriers and track lines at higher GPU cost.'));
 p.append(rangeRow(L('抗锯齿平滑 (FXAA)','Anti-aliasing (FXAA)'),'fxaa',0,100,5,v=>v+'%',
  '在 WebGL2 4× 硬件 MSAA 基础上叠加色调映射后的 sRGB FXAA，消除护栏、树木与赛道路缘的高对比锯齿。推荐 55%–80%，过高会让极细纹理略微变软。',
  'Applies post-tonemap sRGB FXAA on top of WebGL2 4x hardware MSAA to clean up high-contrast edges on barriers, foliage and kerbs. 55%–80% is recommended.'));
 p.append(rangeRow(L('Bloom 高光泛光','Bloom'),'bloom',0,100,5,v=>v+'%',
  '为阳光反射、车身金属高光与尾灯增加自然柔光晕。0% 关闭可节省多级模糊开销；10%–20% 观感最自然。',
  'Adds soft glow around sunlight reflections, metallic highlights and brake lights. 0% disables bloom passes; 10%–20% looks most natural.'));
 p.append(rangeRow(L('SSAO 接触阴影','SSAO'),'ssao',0,100,5,v=>v+'%',
  '在车底、轮拱、路肩缝隙与建筑拐角增加屏幕空间环境光遮蔽，增强立体层次与贴地感。关闭可提升帧率。',
  'Adds screen-space ambient occlusion under the chassis, wheel arches, kerbs and building corners for stronger depth. Turning off improves FPS.'));
 p.append(rangeRow(L('阴影贴图分辨率','Shadow map'),'shadowResolution',0,2048,512,v=>v?`${v}²`:L('关闭','Off'),
  '控制太阳级联阴影（CSM）的精细程度。数值越高车身与树影边缘越锐利、抖动越少；设为“关闭”可大幅减轻显卡负担。',
  'Controls cascaded sun shadow map resolution. Higher values sharpen car and tree shadows with less shimmer; Off maximizes performance.'));
 p.append(rangeRow(L('路边植被距离','Vegetation distance'),'vegetationDistance',50,150,5,v=>v+'%',
  '调整赛道两侧树木与灌木的可见裁剪距离；低于 90% 时同时隐藏远山林带，适合核显或低功耗设备。',
  'Sets draw distance for trackside trees and shrubs; below 90% also hides distant hillside forests to reduce draw load.'));
 p.append(withHint(setrow(L('材质贴图细节','Texture detail'),seg([['medium',L('标准','Standard')],['high',L('高','High')]],gfxSettings.textureDetail,v=>{gfxSettings.textureDetail=v;saveGfxSettings();renderPane()})),
  '切换路面沥青、路肩与草地砂石的贴图解析度与各向异性过滤清晰度。“高”可让远方路面纹理更锐利，显存占用略增。',
  'Switches asphalt, kerb and verge texture resolution and filtering crispness. High keeps distant road surface detail sharper with slightly more VRAM.'));
 const detail=(key,title,mid,max,zh,en)=>withHint(setrow(title,seg([[0,L('关','Off')],[1,mid],[2,max]],gfxSettings[key],v=>{
   gfxSettings[key]=v;saveGfxSettings();if(phase==='pause')renderDrive(0);renderPane();
 })),zh,en);
 const choice=(key,title,values,zh,en)=>withHint(setrow(title,seg(values.map(v=>[v,v?String(v):L('关','Off')]),gfxSettings[key],v=>{
   gfxSettings[key]=v;resetPacing();saveGfxSettings();if(phase==='pause')renderDrive(0);renderPane();
 })),zh,en);
 p.append(
   detail('crowdDetail',L('观众与动作','Spectators'),L('静态','Static'),L('动态','Animated'),
     '控制观众、应援旗与近处人物动作。关闭后保留马修。','Controls spectators, supporter flags and gestures. Marshals stay visible.'),
   detail('venueDetail',L('场边设施','Trackside props'),L('标准','Normal'),L('丰富','Full'),
     '调整营地用品和 GP 场内附属设施的显示距离，不影响赛道边界。','Changes campsite and infield detail range. Track limits stay unchanged.'),
   detail('cabinDetail',L('座舱细节','Cabin detail'),L('标准','Normal'),L('高','High'),
     '调节仪表外框、座舱补光、表面质感和显示刷新。基础读数始终保留。','Controls bezel geometry, fill light, surface finish and update rate. Instruments always work.'),
   choice('frameGuard',L('稳帧目标','Frame target'),[0,60,90,120,165],
    '持续低于目标时逐步降低远景细节、反射和远处阴影刷新频率。恢复后逐步还原。','Reduces distant detail and capture rates under load, then restores them.'),
   choice('fpsCap',L('帧率上限','Frame limit'),[0,60,90,120,165],
    '上限受显示器和系统刷新率约束。关闭可跟随系统刷新。','Limits rendered frames within the display refresh rate. Off follows the host.'),
   choice('msaa',L('多重采样 MSAA','MSAA samples'),[0,2,4],
    '与 FXAA 独立。显存带宽吃紧时优先关闭多重采样。','Independent of FXAA. Lower this first when GPU bandwidth is limited.'),
   choice('farShadowHz',L('远处阴影刷新率','Far shadows / Hz'),[15,30,60,120],
    '只影响远处阴影，近处阴影优先更新。','Refresh distant shadows less often than nearby shadows.'),
   choice('mirrorHz',L('座舱后视刷新率','Rear camera / Hz'),[15,24,30,60],
    '仅在座舱开启后视影像时生效。','Applies to the cockpit rear camera feed.'),
   choice('reflectionHz',L('车漆反射更新率','Paint capture / Hz'),[15,30,60,120],
    '高材质追尾视角下每秒采集的环境面数。六个面形成一次完整反射。','Cube faces per second in chase view. Six faces complete one reflection.'),
   rangeRow(L('沿线细节距离','Trackside detail distance'),'scenery',60,145,5,v=>v+'%',
    '控制沿线建筑、护栏、看台和观众的显示范围，不改变碰撞。','Adjusts visible detail distance for buildings, rails, stands and spectators.'));
 const sw=(title,value,handler)=>setrow(title,seg([[false,L('关','Off')],[true,L('开','On')]],value,v=>{handler(v);size();if(phase==='pause')renderDrive(0);renderPane()}));
 p.append(withHint(sw(L('挡风玻璃反光','Windscreen reflections'),glassEnabled,v=>{glassEnabled=v;save('cabin-film',v)}),
   '在座舱视角模拟薄玻璃、仪表台倒影与向阳散射。','Subtle dashboard reflection and sunlight scatter in cockpit view.'),
  withHint(sw(L('局部车漆反射','Local paint reflections'),localReflections,v=>{localReflections=v;save('local-reflection',v)}),
   '高材质下分帧采集沿途环境，低性能设备可关闭。','Captures nearby scenery across frames at high texture detail.'));
 const label=()=> (exposureStep>0?'+':'')+(exposureStep/10).toFixed(1)+' EV',out=el('em',{text:label()});
 p.append(withHint(setrow(L('赛道曝光补偿','Track exposure'),slider(-6,6,exposureStep,v=>{exposureStep=v;save('track-EV',v);out.textContent=label();size();if(phase==='pause')renderDrive(0)}),out),
  '微调赛道场景整体明暗与天空雾效亮度（-0.6 至 +0.6 EV），仅影响视觉曝光，不消耗额外性能。',
  'Adjusts overall track brightness and sky haze exposure (-0.6 to +0.6 EV) with zero performance cost.'));
 p.append(withHint(setrow(L('座舱后视影像','Rear video'),seg([[false,L('仅计时','Timer only')],[true,L('开启','On')]],rearVideo,v=>{rearVideo=v;save('rear-video',v);if(phase==='pause')renderDrive(0);renderPane()})),
  '开启后在驾驶舱视角的车内屏幕上实时渲染后方赛道影像；改为“仅计时”可省去一次额外视角渲染以提升车内帧率。',
  'Renders a live rear-view camera feed on the cockpit display; Timer only skips the extra render pass to boost cockpit FPS.'));
}
function paneAudio(p){
 const channels=[
  ['music-volume',L('音乐音量','Music volume'),lobbyMusic],
  ['volume',L('音效音量','Effects volume'),audioFX]
 ];
 for(const [key,label,channel] of channels){
  const percent=Math.round(channel.level*100),out=el('em',{text:percent+'%'});
  p.append(setrow(label,slider(0,100,percent,v=>{channel.level=v/100;save(key,channel.level);out.textContent=v+'%'}),out));
 }
}

/* ---------- guide and credits ---------- */
function renderHelp(){
  const b=$('helpBody');b.textContent='';
  const tb=el('table',{class:'bind'},el('tr',null,el('th',{text:L('操作','Action')}),el('th',{text:L('键盘','Keyboard')}),el('th',{text:L('手柄','Gamepad')})));
  for(const [id,names,pad] of ACTIONS)tb.append(el('tr',null,el('td',{text:L(names[0],names[1])}),el('td',{class:'k',text:bindSlots(id).map(([bid,slot])=>keyName(binds[bid][slot])).filter(k=>k!=='＋').join('  ')}),el('td',{class:'pad',text:typeof pad==='function'?pad():pad})));
  b.append(el('h3',{text:L('圈速规则','Lap rules')}),
    el('p',{text:L('沥青、路肩、水泥网格、绿色和米色缓冲带都算有效路面。','Asphalt, kerbs, concrete grids and the green and beige run-off strips all count as valid surfaces.')}),
    el('p',{text:L('四轮同时落在草地或砂石上，这一圈立刻变成练习圈：可以继续跑完、照常显示圈速和分段，但不计入个人最佳。用过回溯或“扶正并回到路面”的圈，同样记为练习圈。','The lap becomes a practice lap once all four wheels are on grass or gravel: you can finish it and still see the time and sectors, but it does not count for the personal best. A lap that used rewind or recover to track is a practice lap as well.')}),
    el('p',{text:L('计时线在 BMW 桥前的方格处。进站圈在维修道对应横线结束，保留分段和测速，不计个人最佳。出站时留在白线右方。','The clock starts at the chequered stripe before the BMW bridge. In laps end at the pit timing line and keep splits and speeds without counting for PB. Stay right of the exit line.')}),
    el('p',{text:L('出站圈顺序经过检查点，再过起终点线即开始计时。历史圈速保存在本机，离线可用，不上传，最多保留 500 圈；个人最佳由有效圈推导。“设置 → 圈速”可把任意历史有效圈或练习圈设为 HUD 比较圈。','On the out lap pass the checkpoints in order, then cross the line to start timing. Lap history stays on this device, works offline, is never uploaded and keeps up to 500 laps; the personal best is derived from valid laps. Settings → Laps lets any valid or practice lap become the HUD reference.')}),tb);
}
function renderCredits(){
  const b=$('creditsBody');b.textContent='';
  for(const [zh,en] of [
   ['全长 25.378 km。中心线与维修区来自 © OpenStreetMap contributors（ODbL 1.0），道路高程与横坡取自莱茵兰-普法尔茨州 DGM1，场外使用 DOP20 航片和 Mapzen 地形。北环采用地图标注路宽，GP 区以航片边线估宽。','The circuit is 25.378 km long. The centre line and pit lane come from © OpenStreetMap contributors (ODbL 1.0); road elevation and crossfall from the Rhineland-Palatinate DGM1; the surroundings use DOP20 aerial imagery and Mapzen terrain. Nordschleife widths follow the map; GP section widths are estimated from aerial edges.'],
   ['赛车使用各自的第三方模型。#3、#911、#1 的引擎使用车载录音。轮胎、动力与空气动力采用模拟参数。此作品为独立制作，赛事、车队与厂商名称用于识别参赛车辆。','The cars use third-party models. Cars #3, #911 and #1 use onboard recordings. Tyres, power and aerodynamics use simulated parameters. This is an independent work; event, team and manufacturer names are used to identify the entries.'],
   ...(carVisible(GW88)?[['#88 草上飞 R4 基于 Design Studio Poland 的 Vantage GT3（CC BY 4.0），使用独立合成的双涡轮 V8 声库。草上飞为《赛马娘 Pretty Derby》角色。','The #88 Grass Wonder R4 uses the Vantage GT3 by Design Studio Poland (CC BY 4.0) and a dedicated synthesized twin-turbo V8 bank. Grass Wonder is a character from Umamusume: Pretty Derby.']]:[]),
   ['© GeoBasis-DE / LVermGeoRP，dl-de/by-2-0，数据已加工。完整来源及许可见 CREDITS.txt。渲染使用 Three.js（MIT）。','© GeoBasis-DE / LVermGeoRP, dl-de/by-2-0, data processed. Full sources and licences are in CREDITS.txt. Rendering uses Three.js (MIT).']])b.append(el('p',{text:L(zh,en)}));
}

/* ---------- input ---------- */
$('optTrans').onclick=()=>changeMode();
$('optStart').onclick=()=>{startMode=startMode==='flying'?'pit':'flying';save('start-mode',startMode);renderOpts()};
$('optGfx').onclick=()=>{const order=['low','medium','high','ultra'],i=order.indexOf(quality);setGfxPreset(order[(i+1+order.length)%order.length])};
$('start').onclick=start;$('resume').onclick=resume;$('quit').onclick=back;$('recover').onclick=recover;
$('refly').onclick=()=>{resetState('flying');resume();notify(L('飞驰起步 · 正向过线即开始计时','Flying start · the clock starts when you cross the line'),4)};
$('repit').onclick=()=>{resetState();resume();notify(L('维修区 · 出站圈','Pit lane · out lap'),3)};
function paddle(dir){
 if(auto&&!Driver.prefs.override&&a.gear>0&&!(a.gear===1&&dir<0&&Math.abs(a.u)<2.2))return;
 if(shiftGear(a,dir,CARS[selected])&&auto&&a.gear>0&&Driver.prefs.override){
   a.manualHold=2;notify(L('拨片接管 · 2 秒','Paddles · 2 s'),.65);
 }
}
function padAction(n){if(n===9){if(phase==='pause'){if(!$('pause').hidden)resume()}else pauseGame()}else if(phase!=='run'||anyOverlay())return;else if(n===3)cycleCamera();else if(n===12)changeMode();else if(n===5)paddle(1);else if(n===4)paddle(-1)}
function action(code){
  if(phase==='loading'||phase==='boot')return;
  if(code==='F11'&&window.chrome?.webview){window.chrome.webview.postMessage('fullscreen');return}
  if(code==='F1'){openHelp();return}
  if(anyOverlay()){if(code==='Escape'||phase==='pause'&&binds.pause.includes(code)){const open=OVERLAYS.find(o=>!$(o).hidden);if(open==='pause')resume();else closeOverlay(open)}return}
  if(phase!=='run')return;
  if(code==='Escape'||binds.pause.includes(code)){pauseGame();return}
  if(binds.camera.includes(code))cycleCamera();
  if(binds.mode.includes(code))changeMode();
  if(binds.up.includes(code))paddle(1);
  if(binds.down.includes(code))paddle(-1);
}
addEventListener('keydown',e=>{
  if($('gw88Reward').open){if(e.code==='F1')e.preventDefault();return}
  if(listening){e.preventDefault();if(!e.repeat)finishListen(e.code);return}
  if(e.target instanceof HTMLInputElement&&e.target.closest('.lap-code-card')&&!['Escape','F3','F11'].includes(e.code))return;
  if(e.code==='F3'){e.preventDefault();if(!e.repeat)togglePerformance();return}
  if(e.code==='F11'&&window.chrome?.webview)e.preventDefault();
  if(e.code==='F1'||phase==='run'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape'].includes(e.code))e.preventDefault();
  if(!e.repeat)action(e.code);if(phase==='run')keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(phase==='run')pauseGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
addEventListener('resize',size);
function controls(){
  let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard')}catch{}
  const button=i=>pad?.buttons[i]?.value||0,press=i=>button(i)>.55;
  if(pad){
   for(const n of [3,4,5,9,12])if(press(n)&&!lastPad[n])padAction(n);
   lastPad=pad.buttons.map(b=>b.value>.55);
  }else lastPad=[];
  const key=(...ks)=>ks.some(k=>k&&keys.has(k))?1:0;
  Driver.connect(pad);
  const stick=Driver.stick(pad?.axes[0]||0),digital=key(...binds.right)-key(...binds.left);
  return {...assist,gas:Math.max(button(7),key(...binds.gas)),brake:Math.max(button(6),key(...binds.brake)),steer:digital||stick,analog:!!pad&&!digital,filter:Driver.prefs.filter/100,auto,rewind:press(2)||!!key(...binds.rewind)};
}
const bufferSize=1080;let head=0,count=0;
function snapshot(){if(!history.length){head=0;count=0;history=new Array(bufferSize)}history[head]={...a};head=(head+1)%bufferSize;count=Math.min(count+1,bufferSize)}
function step(input){
  if(input.rewind){
   previousPose=null;
   if(!rewinding){rewinding=true;histFrames=0}
   if(history.length&&count&&++histFrames%2===0){head=(head-1+bufferSize)%bufferSize;a={...history[head]};count--;if(a.lap)a.rewound=true;focusedCamera=false}
   return;
  }
  if(rewinding){rewinding=false;histFrames=0;if(a.lap)a.rewound=true;notify(L('已从回溯位置继续','Resumed from the rewound position'),1.4)}
  if(histFrames++%4===0)snapshot();
  previousPose={...a};
  const res=drive(a,CARS[selected],input);
  if(a.crossedExit&&!previousPose.crossedExit)notify(L('出站越过白线 · 请靠右','Pit exit line crossed · keep right'),3);
  else if(a.inPit&&previousPose.inPit&&previousPose.s<Course.pitSpeedEnd&&a.s>=Course.pitSpeedEnd)
    notify(L('限速解除 · 沿白线右侧加速','Limiter off · accelerate right of the white line'),3);
  // A service apron or the pit blend must never count as a grass unlock.
  if(phase==='run'&&gw88Unlock!=='pending'&&!carVisible(GW88)&&!a.inPit&&a.grassFraction===1)saveGw88Unlock('pending');
  if(res)recordLap(res);
}
function interpolatedPose(previous,current,t){
  if(!previous||previous.inPit!==current.inPit)return current;
  const q={...current};let ds=current.s-previous.s;
  if(!current.inPit)ds-=Math.round(ds/Course.L)*Course.L;
  if(Math.abs(ds)>4)return current;
  q.s=previous.s+t*ds;q.yaw=previous.yaw+t*angle(current.yaw-previous.yaw);
  for(const k of ['u','v','d','steer','pitch','roll','heave','ax'])q[k]=mix(previous[k],current[k],t);
  q.ride=current.ride.map((h,i)=>mix(previous.ride[i],h,t));
  return q;
}

const chaseRotation=new THREE.Euler(0,0,0,'YXZ');
const steeringAxes=[.11,.347,.16,.2133].map(tilt=>new THREE.Vector3(0,Math.sin(tilt),Math.cos(tilt)));
const wheelBumpTravel=[[.041,.049],[.039,.047],[.044,.052],[.038,.041]];
const visibleTravel=new Float32Array(4);
function renderDrive(dt){
 const car=interpolatedPose(previousPose,a,clamp(acc/DT,0,1));
 const path=car.inPit?Course.pit:Course.road,p=path.at(car.s),loc=Ground.onPath(p,car.d),speed=Math.abs(car.u);
 const yaw=car.yaw,sn=Math.sin(yaw),cs=Math.cos(yaw),x=loc[0],z=-loc[2];
 const height=(dx,dz)=>{const h=Ground.heightAt(x+dx,z+dz);return Number.isFinite(h)?h:loc[1]};
 const halfAxle=CARS[selected].wb*.5;
 const grade=Math.atan2(height(sn*halfAxle,cs*halfAxle)-height(-sn*halfAxle,-cs*halfAxle),2*halfAxle);
 const bank=Math.atan2(height(cs*.83,-sn*.83)-height(-cs*.83,sn*.83),1.66);
 const pos=raceCar.position;pos.set(loc[0],loc[1]+.012+car.heave,loc[2]);
 raceCar.rotation.set(grade-car.pitch,-car.yaw,bank+car.roll,'YXZ');
 const wheels=raceCar.userData.wheels,clearance=wheelBumpTravel[selected];
 let visualLift=0;
 for(let i=0;i<wheels.length;i++){
   const w=wheels[i],arm=-w.position.z,side=w.position.x;
   const [station,d]=Course.wheelPosition(path,p,car.s,car.d,car.yaw,arm,side);
   const tread=Course.wheelSurface(path.at(station),station,d,car.inPit);
   const travel=tread.kind===2?mix(car.ride[i],tread.h,.25):Math.max(tread.h-.018,car.ride[i]);
   visibleTravel[i]=travel-car.heave-side*car.roll+arm*car.pitch;
   visualLift=Math.max(visualLift,visibleTravel[i]-clearance[i%2]);
 }
 // Carry the shell upwards on extreme kerb contact while respecting the
 // wheel-arch envelope. The sprung-body and tyre dynamics are unchanged.
 pos.y+=visualLift;
 for(let i=0;i<wheels.length;i++){
   const w=wheels[i];
   w.position.y=w.userData.restHeight+clamp(visibleTravel[i]-visualLift,-.17,clearance[i%2]);
   w.rotation.order='YXZ';w.rotation.y=i%2===0?-car.steer:0;w.rotation.x-=(car.wheelOmega?.[i]??(i%2===0?car.omegaF:car.omegaR))*dt;
   const upright=w.userData.upright;
   if(upright){upright.position.y=w.position.y;upright.rotation.y=w.rotation.y}
 }
 raceCar.userData.brakeLight.value=(car.brake>.08||car.inPit&&Course.pitLimited(car.s)&&car.u>17.12)?1:0;
 inside.position.copy(pos);inside.rotation.copy(raceCar.rotation);inside.visible=camMode===1;raceCar.visible=camMode!==3;
 NaturalLight.cockpitDetail.value=camMode===1?gfxSettings.cabinDetail:0;
 inside.userData.paint(car,camMode===1);
 if(raceCar.userData.steering)raceCar.userData.steering.quaternion.setFromAxisAngle(steeringAxes[selected],-car.steer*9);
 for(const panel of raceCar.userData.windowParts)panel.visible=camMode!==1;
 for(const {material,exterior} of raceCar.userData.cabinMats){
   if(material.userData.cockpitLight)material.userData.cockpitLight.value=camMode===1?1:0;
   material.metalness=camMode===1?0:exterior;
   // The 911 shares body and cabin primitives. Restore the unmodified
   // material as soon as the driver camera is left.
   const trim=material.userData.originalTrim??={color:material.color.clone(),roughness:material.roughness,env:material.envMapIntensity};
   material.color.copy(trim.color).multiplyScalar(camMode===1?.59:1);
   material.roughness=camMode===1?Math.max(.74,trim.roughness):trim.roughness;
   material.envMapIntensity=trim.env*(camMode===1?.43:1);
 }
 NaturalLight.atCar(pos,sn,cs,CARS[selected].wb,camMode===0);
 const v=Gfx.v,rot=raceCar.quaternion;
 const wpos=(x,y,z)=>v(x,y,z).applyQuaternion(rot).add(pos);
 let eye,look,fov;
 if(camMode===1){
   const seat=seatByCar[selected],x=[-.398,-.29843,-.312,-.363][selected];
   const y=[.97,.952,.97,.958][selected]+seat.eyeHeight/100,z=[.56,.312,.43,.465][selected]+seat.eyeBack/100;
   eye=wpos(x,y,z);look=wpos(x,y-.27,-8);fov=seat.eyeFov;
 }
 if(camMode===2){eye=wpos(0,1.01,-.92);look=wpos(0,.94,-11.5);fov=69;}
 if(camMode===3){eye=wpos(0,.52,-2.43);look=wpos(0,.52,-12);fov=76;}
 if(camMode===0){
   // Keep wheel kick and body roll on the car. Rotate around the road
   // contact, independently of the body quaternion used in the cockpit.
   const rig=Driver.chaseRig(yaw,car,grade,car.heave+visualLift,dt,focusedCamera&&!rewinding);
   eye=v(0,2.57,rig.distance).applyEuler(chaseRotation.set(rig.pitch,-rig.yaw,0));
   look=v(0,.77,-7.1).applyEuler(chaseRotation.set(rig.pitch,-rig.aim,0)).add(pos);
   camera.position.copy(pos).add(eye);
   const dy=rig.lift-car.heave-visualLift;
   camera.position.y+=dy;look.y+=dy;fov=rig.fov;
 }else camera.position.copy(eye);
 camera.up.set(0,1,0);if(camMode!==0)camera.up.applyQuaternion(rot);if(camMode===1)camera.up.lerp(v(0,1,0),Driver.prefs.level/100).normalize();camera.lookAt(look);camera.fov=fov;camera.updateProjectionMatrix();focusedCamera=true;


 world.fanTarget.value.set(pos.x,pos.z);
 world.fanTime.value=gfxSettings.crowdDetail===2&&pacing.level!==2?performance.now()*.001:0;
 world.venue.update(car);world.sky.position.copy(camera.position);followSun(world,pos);updateRaceShadows(world,pos,performance.now(),pacing.level);world.vegetation.cull(camera);world.vegetation.update?.(performance.now()/1000);world.details(camera.position,gfxSettings.scenery*.01*(1-.13*pacing.level));
 NaturalLight.capture(renderer,world,raceCar,inside,camera,localReflections&&gfxSettings.textureDetail==='high'&&camMode===0,gfxSettings.reflectionHz/(1+pacing.level));
 if(inside.visible)inside.userData.capture(Math.max(12,gfxSettings.mirrorHz/(1+pacing.level)));
 const sprayBudget=(pacing.level===2||quality==='low') ? .55 : 1;
 visualFX?.update(car,raceCar,dt,audioFX,camera,rewinding,sprayBudget);
 postFX?postFX.render(world.scene,camera,gfxSettings):renderer.render(world.scene,camera);
}

/* ---------- driving HUD ---------- */
const REV_STOPS=[[0,[125,184,122]],[.2,[147,194,119]],[.4,[179,200,115]],[.56,[207,199,110]],[.7,[221,176,104]],[.82,[219,142,92]],[.92,[207,106,78]],[1,[194,85,63]]];
const revColor=t=>{for(let i=1;i<REV_STOPS.length;i++){if(t<=REV_STOPS[i][0]){const a=REV_STOPS[i-1],b=REV_STOPS[i];return mixc(a[1],b[1],(t-a[0])/(b[0]-a[0]))}}return REV_STOPS[REV_STOPS.length-1][1]};
let hudRpm=null,hudRpmAt=0;
function resetHudRpm(){hudRpm=null;hudRpmAt=0}
function smoothHudRpm(target,now=performance.now()){
  target=clamp(Number(target)||0,0,30000);
  if(hudRpm===null){hudRpm=target;hudRpmAt=now;return hudRpm}
  const elapsed=clamp((now-hudRpmAt)/1000,.004,.12),rate=32;
  hudRpm+=(target-hudRpm)*(1-Math.exp(-elapsed*rate));
  if(Math.abs(target-hudRpm)<2)hudRpm=target;
  hudRpmAt=now;return hudRpm;
}
// Rev ring: one strip per 1000 rpm, cut by hairlines; green through yellow and orange to red at the limit.
function clusterSVG(o){
  const cx=150,cy=158,A0=135,SW=270,max=o.max,red=o.red,ang=t=>A0+SW*clamp(t,0,1),zr=red/max;
  let s=`<circle cx="${cx}" cy="${cy}" r="147" fill="rgba(9,12,10,.3)"/><circle cx="${cx}" cy="${cy}" r="141" fill="rgba(11,14,12,.92)" stroke="rgba(236,230,218,.12)"/>`;
  const SEG=Math.max(1,Math.round(max/1000)),GAP=.9;
  for(let i=0;i<SEG;i++){
    const t0=i/SEG,t1=(i+1)/SEG,a0=ang(t0)+GAP/2,a1=ang(t1)-GAP/2;
    const dim=t1>zr?'#C2553F':'#ECE6DA',opacity=t1>zr?'.5':'.1',d=arcPath(cx,cy,118,a0,a1);
    s+=`<path d="${d}" fill="none" stroke="${dim}" stroke-opacity="${opacity}" stroke-width="18"/>
        <path class="sweep" d="${d}" fill="none" stroke="${rgb(revColor((t0+t1)/2))}" stroke-width="18" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>`;
  }
  s+='<polygon class="needle" points="150,19 145,27 155,27" fill="#ECE6DA"/>';
  if(o.lights)for(let i=0;i<9;i++){
    const col=i<4?rgb(revColor(.3)):i<7?rgb(revColor(.68)):rgb(revColor(.92));
    s+=`<circle class="lamp" cx="${cx-44+i*11}" cy="${cy-76}" r="3.6" fill="${col}" opacity=".12"/>`;
  }
  s+=`<path d="${arcPath(cx,cy,92,148,212)}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="7"/>`;
  s+=`<path class="braking" pathLength="1" stroke-dasharray="1 1" d="${arcPath(cx,cy,92,148,212)}" fill="none" stroke="#E2432E" stroke-width="7"/>`;
  s+=`<path d="${arcPath(cx,cy,92,32,-32,0)}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="7"/>`;
  s+=`<path class="throttle" pathLength="1" stroke-dasharray="1 1" d="${arcPath(cx,cy,92,32,-32,0)}" fill="none" stroke="#A6DC3A" stroke-width="7"/>`;
  s+=`<text x="${cx}" y="${cy+6}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift" font-weight="700" font-size="72" fill="#ECE6DA" style="font-stretch:85%;font-variant-numeric:tabular-nums" class="velocity">${o.speed}</text>`;
  s+=`<text x="${cx}" y="${cy+50}" text-anchor="middle" font-family="Bahnschrift" font-weight="600" font-size="10.5" letter-spacing="2.4" fill="#8E918C">KM/H</text>`;
  s+=`<circle cx="${cx}" cy="${cy+118}" r="36" fill="#101413" stroke="rgba(236,230,218,.22)" stroke-width="1.5"/>`;
  s+=`<text x="${cx}" y="${cy+117}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift" font-weight="700" font-size="44" fill="#ECE6DA" style="font-stretch:85%" class="gear-value">${o.gear}</text>`;
  s+=`<rect x="${cx-64}" y="${cy+157}" width="128" height="20" fill="rgba(11,14,12,.74)"/><text x="${cx}" y="${cy+168}" text-anchor="middle" font-family="Bahnschrift" font-weight="600" font-size="10" letter-spacing="2.2" fill="#8E918C" class="drive-mode">${o.mode}</text>`;
  // assists: four equal tags that span exactly the width of the ring
  const n=o.aids.length,w=57,gap=8,x0=cx-(n*w+(n-1)*gap)/2;
  for(let i=0;i<n;i++){const [name,val,lit]=o.aids[i],x=x0+i*(w+gap);s+=`<path class="assist-tag" d="M${x+5} -14H${x+w}V6H${x}V-9Z" fill="${lit?'rgba(48,39,26,.88)':'rgba(11,14,12,.8)'}" stroke="${lit?'#C9A063':'rgba(236,230,218,.22)'}"/><text x="${x+w/2}" y="-3.5" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift" font-weight="700" font-size="9.5" letter-spacing="1" fill="${lit?'#C9A063':'#8E918C'}">${name} ${val}</text>`}
  return `<svg viewBox="0 -20 300 364" width="296" height="359">${s}</svg>`;
}
// Retain the SVG. No markup parsing or storage access in the normal frame loop.
let cluster=null,shiftLights=true;
function renderCluster(now=performance.now()){
  if(!a)return;
  const c=CARS[selected],sf=SURF[a.surface]||SURF['沥青'];
  const rpm=smoothHudRpm(a.rpm,now),speed=speedometer(Math.hypot(a.u,a.v)),gear=a.gear<0?'R':a.gear||'N';
  const mode=(auto?L('自动','AUTO'):L('手动','MANUAL'))+' · '+L(sf[0],sf[1]);
  const mask=(a.tcCut>.08?1:0)|(Math.max(a.absF,a.absR)>.08?2:0)|(a.bcCut>.05?4:0)|(a.escCut>.29?8:0);
  const cfg=assist.tc+4*assist.abs+16*assist.bc+64*assist.esc;
  if(!cluster||cluster.car!==c||cluster.cfg!==cfg||cluster.lights!==shiftLights){
    const max=Math.ceil(c.red*1.075/500)*500,root=$('cluster');
    root.innerHTML=clusterSVG({max,red:c.red,speed,gear,mode,lights:shiftLights,
      aids:[['TC',assist.tc],['ABS',assist.abs],['BC',assist.bc],['ESC',assist.esc]]});
    const one=q=>root.querySelector(q);
    cluster={car:c,cfg,lights:shiftLights,max,bars:root.querySelectorAll('.sweep'),lamps:root.querySelectorAll('.lamp'),
      needle:one('.needle'),brake:one('.braking'),gas:one('.throttle'),speed:one('.velocity'),gear:one('.gear-value'),
      mode:one('.drive-mode'),tags:root.querySelectorAll('.assist-tag'),previous:-1,mask:-1};
  }
  const h=cluster;
  const frac=clamp(rpm/h.max,0,1),n=h.bars.length;
  if(h.previous!==rpm){
    for(let i=0;i<n;i++){
      const fill=clamp((frac*n-i)*270/(270-.9*n),0,1);
      if(h.fill?.[i]===fill)continue;
      (h.fill??=[])[i]=fill;h.bars[i].setAttribute('stroke-dashoffset',1-fill);
    }
    h.needle.setAttribute('transform','rotate('+(225+270*frac)+' 150 158)');
    const count=clamp(Math.floor((rpm/c.red-.74)/.03)+1,0,9);
    if(h.count!==count){
      for(let i=0;i<h.lamps.length;i++)h.lamps[i].setAttribute('opacity',i<count?1:.12);
      h.count=count;
    }
    h.previous=rpm;
  }
  if(h.mask!==mask){
    h.tags.forEach((box,i)=>{
      const lit=mask&(1<<i);
      box.setAttribute('stroke',lit?'#C9A063':'rgba(236,230,218,.22)');
      box.setAttribute('fill',lit?'rgba(48,39,26,.88)':'rgba(11,14,12,.8)');
      box.nextElementSibling.setAttribute('fill',lit?'#C9A063':'#8E918C');
    });
    h.mask=mask;
  }
  if(h.u!==speed){h.u=speed;h.speed.textContent=speed}
  if(h.g!==gear){h.g=gear;h.gear.textContent=gear}
  if(h.caption!==mode){h.caption=mode;h.mode.textContent=mode}
  if(h.b!==a.brake){h.b=a.brake;h.brake.setAttribute('stroke-dashoffset',1-a.brake)}
  if(h.t!==a.gas){h.t=a.gas;h.gas.setAttribute('stroke-dashoffset',1-a.gas)}
}
function updateHud(){
  if(!a)return;
  const c=CARS[selected],speed=Math.hypot(a.u,a.v);
  $('lapsDone').textContent=String(a.lastLap).padStart(2,'0');$('lapGhost').textContent=String(a.lap||a.lastLap+1).padStart(2,'0');
  const st=$('lapState'),practice=a.invalid||a.rewound||a.recovered;st.className='pill '+(practice||a.inPit?'warn':'on');st.hidden=!a.lap;st.firstChild.textContent=a.lap?(a.inPit?L('进站圈','In lap'):practice?L('练习圈','Practice'):L('有效圈','Valid')):'';
  const ref=comparisonLap(),label=$('sessionBest').previousElementSibling;
  if(label)label.textContent=ref?.imported?L('导入比较圈','Imported reference'):referenceIsHistorical()?L('比较圈','Reference'):L('本场最佳','Session best');
  $('timer').textContent=a.lap?fmt(Math.max(.001,a.clock)):'0:00.000';$('sessionBest').textContent=fmt(ref?.time);
  const bars=$('sectors').children,reference=ref?.splits,rangeBest=comparisonSectors();
  for(let i=0;i<9;i++){
    const done=a.lap&&i<a.gates,b=bars[i];
    const finish=ref?.imported&&i===8&&lastCompleted&&a.lap===lastCompleted.lap+1&&a.clock<4;
    const {cls,text}=finish?sectorIndicator(sectorTime(lastCompleted.entry.splits,i,lastCompleted.entry.time),sectorTime(reference,i,ref.time),rangeBest[i]):
      done?sectorIndicator(sectorTime(a.sectorTimes,i),sectorTime(reference,i,ref?.time),rangeBest[i]):
      {cls:a.lap&&i===a.gates?'cur':'',text:'—'};
    if(b.className!==cls)b.className=cls;
    if(b.firstChild.textContent!==text)b.firstChild.textContent=text;
  }
  if(!$('mapFullBox').hidden)drawFull(a);
  if(!$('mapAheadBox').hidden){const want=clamp(speed/85,0,1)*6-a.brake*5+a.gas*3;aheadShift+=(want-aheadShift)*.25;drawAhead(a,aheadShift)}
  const p=(a.inPit?Course.pit:Course.road).at(a.s),wrong=!a.inPit&&a.u*Math.cos(angle(a.yaw-p.yaw))<-3;
  const pitHint=a.inPit?(a.s<Course.pitSpeedStart?'60 km/h · '+Math.ceil(Course.pitSpeedStart-a.s)+' m':
    Course.pitLimited(a.s)?L('维修区','Pit lane')+' 60 km/h · '+Math.ceil(Course.pitSpeedEnd-a.s)+' m':L('出站 · 靠右','Exit · keep right')):'';
  const msg=rewinding?L('◀◀ 回溯中','◀◀ Rewinding'):wrong?L('逆向行驶','Wrong way'):performance.now()<toastEnd?toast:pitHint||(a.lap&&a.splitNo&&a.clock-a.splitAt<3?
    'S'+a.splitNo+'   '+fmt(sectorTime(a.sectorTimes,a.splitNo-1))+'   ·   '+Math.round(a.trapSpeeds[a.splitNo-1])+' km/h':'');
  const n=$('notice');n.hidden=!msg;if(msg)n.lastChild.textContent=msg;
}
function failure(e){lobbyMusic.stop();$('fatal').hidden=false;$('fatal').textContent=L('无法启动三维画面。请检查浏览器或 WebView2 的硬件加速。技术信息：','Could not start the 3D view. Check hardware acceleration in the browser or WebView2. Details: ')+(e.message||e);console.error(e);window.chrome?.webview?.postMessage('graphics-error')}
// Prefer stable frame times. Change only update cadence and culling under
// pressure, never allocate render targets or compile shaders in the lap loop.
const pacing={level:0,mean:0,slow:0,fast:0,last:0,due:0,peak:0,visiblePeak:0,window:0};
function resetPacing(){
 Object.assign(pacing,{level:0,mean:0,slow:0,fast:0,last:0,due:0,peak:0,visiblePeak:0,window:0});
}
function adaptFrame(now){
 const f=pacing,ms=now-f.last;
 f.last=now;
 if(ms<1||ms>250||document.hidden)return;
 f.mean=f.mean?f.mean+.12*(ms-f.mean):ms;
 f.peak=Math.max(ms,f.peak);
 if(now-f.window>1000){f.window=now;f.visiblePeak=f.peak;f.peak=0}
 if(!gfxSettings.frameGuard){f.level=0;return}
 const budget=1000/Math.min(gfxSettings.frameGuard,gfxSettings.fpsCap||240);
 if(f.mean>budget*1.22){f.slow+=ms;f.fast=0}
 else if(f.mean<budget*1.06){f.fast+=ms;f.slow=0}
 else {f.fast=f.slow=0}
 if(f.slow>=92){f.level=Math.min(2,f.level+1);f.slow=0}
 if(f.fast>=2300){f.level=Math.max(0,f.level-1);f.fast=0}
}
function skipFrame(now){
 const rate=gfxSettings.fpsCap;
 if(phase!=='run'||!rate||document.hidden){pacing.due=0;return false}
 const period=1000/rate;
 if(now<pacing.due-.35)return true;
 pacing.due=pacing.due&&now-pacing.due<period?pacing.due+period:now+period;
 return false;
}
function updateRaceShadows(world,pos,now,level){
 if(!gfxSettings.shadowResolution)return;
 for(const [i,light] of world.cascades.entries()){
   const sh=light.shadow;
   const period=i?(1000/gfxSettings.farShadowHz)*(1+level):level===2?1000/60:0;
   const movement=i?6:1.7;
   const refresh=!sh.map||!period||!sh.anchor||now>=sh.nextRefresh||pos.distanceToSquared(sh.anchor)>movement*movement;
   // A cached cascade must retain its previous shadow matrix as well as map.
   sh.autoUpdate=false;
   if(refresh){
     sh.needsUpdate=true;
     if(!sh.anchor)sh.anchor=new THREE.Vector3();
     sh.anchor.copy(pos);sh.nextRefresh=now+period;
   }
 }
}
let measuredPhase='';
function loop(now){
  if(phase!==measuredPhase){resetPacing();measuredPhase=phase;perfLastFrame=perfFrameCount=perfFrameIndex=perfMemoryBytes=0}
  if(skipFrame(now)){requestAnimationFrame(loop);return}
  if(phase==='run')adaptFrame(now);
  if(phase==='garage'||phase==='run'){renderer.info.reset();recordFrame(now)}
  const dt=clamp((now-(clockPrev||now))/1000,0,.15);clockPrev=now;
  if(phase==='garage'||phase==='boot'){
   garageTime+=dt;orbitIdle+=dt;
   const drift=smooth(clamp((orbitIdle-2.5)/2.5,0,1)),t=.18*Math.sin(garageTime*.16)*drift;
   camera.fov=32;camera.updateProjectionMatrix();
   const base=clamp(7.9/camera.aspect,5.2,8.9),radius=Math.min(base*1.38*orbitZoom,8.7);
   const az=Math.atan2(.78,1.14)+orbitYaw,el=clamp(Math.asin(clamp(1.6/(base*1.38),-1,1))+orbitPitch,-.03,Math.asin(clamp(5.5/radius,-1,1)));
   camera.position.set(radius*Math.sin(az),.52+radius*Math.sin(el),-radius*Math.cos(az));camera.up.set(0,1,0);camera.lookAt(0,.52,0);renderer.render(showroom,camera);
  }else if(phase==='run'){
   const input=controls();if(phase!=='run'){requestAnimationFrame(loop);return}
   acc+=dt;while(acc>=DT){step(input);acc-=DT}
   Driver.rumble(a,CARS[selected],now,!auto);audioFX.update(a,camMode,rewinding);renderDrive(dt);renderCluster(now);if(now-lastHud>45){updateHud();lastHud=now}
  }
  if(phase==='pause'&&document.hasFocus()&&!$('pause').hidden)controls();
  updatePerformance(now);requestAnimationFrame(loop);
}
try{
  renderer=createRenderer($('view'));renderer.info.autoReset=false;postFX=new RingkoPostFX(renderer);camera=new THREE.PerspectiveCamera(50,1,.09,24000);showroom=workshop();showroom.environment=reflections(renderer);
  const sh=softShadow();sh.position.y=.098;sh.scale.set(.74,.84,1);showroom.add(sh);
  const view=$('show');
  view.addEventListener('pointerdown',e=>{if(phase!=='garage'||!e.isPrimary||e.button!==0)return;e.preventDefault();orbitDrag={x:e.clientX,y:e.clientY,yaw:orbitYaw,pitch:orbitPitch};orbitIdle=0;view.classList.add('dragging');view.setPointerCapture(e.pointerId)});
  view.addEventListener('pointermove',e=>{if(!orbitDrag)return;orbitYaw=orbitDrag.yaw+(e.clientX-orbitDrag.x)*.0065;orbitPitch=clamp(orbitDrag.pitch+(e.clientY-orbitDrag.y)*.0045,-.28,.95);orbitIdle=0});
  const endDrag=()=>{orbitDrag=null;view.classList.remove('dragging')};
  view.addEventListener('lostpointercapture',endDrag);view.addEventListener('pointerup',endDrag);view.addEventListener('pointercancel',endDrag);
  view.addEventListener('wheel',e=>{if(phase!=='garage')return;e.preventDefault();orbitZoom=clamp(orbitZoom*Math.exp(e.deltaY*.0011),.6,1.22);orbitIdle=0},{passive:false});
  view.addEventListener('dblclick',()=>{if(phase==='garage'){orbitYaw=0.5;orbitPitch=0;orbitZoom=1.125}});
  renderChoices();$('brandIcon').innerHTML=iconSVG(46);$('elevStart').innerHTML=elevSVG(1180,200,'#0B0D0C',.92,'#A6DC3A',.8);
  const fav=document.createElement('link');fav.rel='icon';fav.href='data:image/svg+xml,'+encodeURIComponent(iconSVG(64));document.head.append(fav);
  $('sectors').innerHTML='<div><span>—</span></div>'.repeat(9);
  {let seed=9173;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};let h='';for(let i=0;i<34;i++){const s=2+rnd()*5;h+=`<i class="mote" style="left:${(rnd()*100).toFixed(1)}%;top:${(52+rnd()*44).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-delay:${(-rnd()*9).toFixed(1)}s;animation-duration:${(7+rnd()*6).toFixed(1)}s"></i>`}$('motes').innerHTML=h}
  applyHudPrefs();applyLang();hydrateChoice();size();requestAnimationFrame(loop);
  $('bootDial').classList.remove('idle');$('bootDial').innerHTML=dialSVG(1,1);$('bootCap').textContent=L('就绪','Ready');
   setTimeout(()=>{$('boot').classList.add('fade');$('garage').hidden=false;phase='garage';lobbyMusic.restart();size();setTimeout(()=>{$('boot').hidden=true;showGw88Reward()},650)},300);
  window.chrome?.webview?.postMessage('ready');
}catch(e){failure(e)}
