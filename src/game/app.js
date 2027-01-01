'use strict';
const $=id=>document.getElementById(id),fmt=t=>{if(!t||!Number.isFinite(t))return '—';const ms=Math.round(t*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const signed=d=>(d<0?'−':'+')+Math.abs(d).toFixed(3);
const PREF='ringko.',VERSION='0.68';let RULE=getPref('physics-mode','p57')==='pro64'?'pro64':'p57';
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
const MB111='111',MB111_UNLOCK='mb111-unlock-v1';
let mb111Unlock=getPref(MB111_UNLOCK,'locked');
let gw88Unlock=getPref(GW88_UNLOCK,'locked');
const carVisible=no=>(no!==GW88||gw88Unlock==='unlocked')&&(no!==MB111||mb111Unlock==='unlocked');
const visibleLaps=()=>combinedLaps67().filter(l=>carVisible(l.car));
const savedCar=clamp(Math.trunc(Number(getPref('car',0))||0),0,CARS.length-1);
let selected=carVisible(CARS[savedCar].no)?savedCar:0,phase='boot',a,world,renderer,postFX,visualFX,showroom,camera,showCar,raceCar,inside,wheel,camMode=clamp(Math.trunc(Number(getPref('camera',0))||0),0,3);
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
 bytes+=Night.lightMapBytes;bytes+=postFX?.estimatedBytes?.()||0;return bytes;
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
let LAPS_KEY='ringko.laps.'+RULE;const LAP_CAP=500;
function loadLapList(mode){
  try{
    const v=JSON.parse(localStorage.getItem('ringko.laps.'+mode));
    if(Array.isArray(v))return v.filter(l=>l&&Number.isFinite(l.time)&&Array.isArray(l.splits))
      .map(l=>({...l,physics:mode}));
  }catch{}
  return [];
}
const saveLaps=()=>{try{localStorage.setItem(LAPS_KEY,JSON.stringify(laps));return true}catch{return false}};
function sectorTime(splits,i,finish){
  const end=splits?.[i]??(i===Course.gates.length&&splits?.length===i?finish:undefined);
  const start=i?splits?.[i-1]:0;
  return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?end-start:undefined;
}
// Keep the HUD's sector times and purple eligibility separate from the
// cockpit's elapsed-time comparison. Freeze both references before a new PB.
function sectorResult68(splits,i,finish,ref,bests){
  return sectorIndicator(sectorTime(splits,i,finish),sectorTime(ref?.splits,i,ref?.time),bests[i]);
}
function showFinish68(car){
  return car.lap&&car.gates===0&&lastCompleted&&car.lap===lastCompleted.lap+1&&lastCompleted.entry.reason!=='pit';
}
function completedSector68(car,i,ref,bests){
  if(!car.lap||i<0)return null;
  if(i<car.gates)return sectorResult68(car.sectorTimes,i,undefined,ref,bests);
  if(i!==Course.gates.length||!showFinish68(car))return null;
  const {entry,sessionFinish}=lastCompleted;
  return referenceIsHistorical()?sectorResult68(entry.splits,i,entry.time,ref,bests):sessionFinish;
}
function cockpitSector68(car,ref){
  if(!car.lap||car.inPit)return null;
  let elapsed,target;
  if(car.gates){
    const i=car.gates-1;
    elapsed=car.sectorTimes?.[i];
    target=ref?.splits?.[i];
  }else if(showFinish68(car)){
    elapsed=lastCompleted.entry.time;
    target=referenceIsHistorical()?ref?.time:lastCompleted.sessionTime;
  }
  if(!Number.isFinite(elapsed)||!Number.isFinite(target))return null;
  const delta=elapsed-target;
  if(Math.abs(delta).toFixed(3)==='0.000')return {cls:'g',text:'0.000'};
  return {cls:delta>0?'y':'g',text:signed(delta)};
}

// Vehicle filters only affect the displayed rows.
function gapGroup68(lap){
  return lap.physics+':'+(typeof lap.night==='boolean'?(lap.night?'night':'day'):'unknown');
}
function gapBests68(rows){
  const best=new Map();
  for(const lap of rows){
    if(lap.imported||!lap.valid||!(lap.time>0))continue;
    const key=gapGroup68(lap);
    if(lap.time<(best.get(key)??Infinity))best.set(key,lap.time);
  }
  return best;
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
const LAP_CODE_N=9,LAP_CODE_LIMIT=120;
const LAP_CODE_REASONS={p:'practice',o:'off',i:'pit',w:'rewind',r:'recover',b:'off-rewind'};
const codeCar=no=>CARS.some(c=>c.no===no);
function validCodeGates(gates){
  return Course.gates.length+1===LAP_CODE_N&&gates.length===LAP_CODE_N&&gates.at(-1)>=240000&&gates.at(-1)<=16777216&&
    gates.every((t,i)=>Number.isInteger(t)&&t>(gates[i-1]??0));
}
function formatLapCode(car,gates,valid,reason,night,mode){
  const prefix=valid?['n24'+mode+'v',car]:['n24'+mode+'p',car,Object.keys(LAP_CODE_REASONS).find(k=>LAP_CODE_REASONS[k]===reason)||'p'];
  return [...prefix,...gates.map(t=>t.toString(36))].join('.')+(typeof night==='boolean'?(night?'.n':'.d'):'');
}
function encodeLapCode(lap){
  if(typeof lap?.valid!=='boolean'||!codeCar(lap.car)||!carVisible(lap.car)||!Array.isArray(lap.splits))return null;
  const splits=lap.splits.slice();
  if(splits.length===LAP_CODE_N-1)splits.push(lap.time); // Older saves omit the finish timestamp.
  if(splits.length!==LAP_CODE_N||!splits.every(Number.isFinite)||!Number.isFinite(lap.time))return null;
  const gates=splits.map(t=>Math.round(t*1000));
  return validCodeGates(gates)&&gates.at(-1)===Math.round(lap.time*1000)?formatLapCode(lap.car,gates,lap.valid,lap.reason,lap.night,lap.physics||RULE):null;
}
function parseLapCode(raw){
  if(typeof raw!=='string'||raw.length>LAP_CODE_LIMIT)return null;
  const parts=raw.trim().toLowerCase().split('.'),[rule,car,status]=parts,match=/^n24(p57|pro64)(v|p)$/.exec(rule);
  if(!match)return null;
  const mode=match[1],valid=match[2]==='v';
  const start=valid?2:3;
  let night;
  if(parts.length===LAP_CODE_N+start+1&&['d','n'].includes(parts.at(-1)))night=parts.pop()==='n';
  if((!valid&&!Object.hasOwn(LAP_CODE_REASONS,status))||!codeCar(car)||parts.length!==LAP_CODE_N+start||
     parts.slice(start).some(t=>!/^[0-9a-z]{1,5}$/.test(t)))return null;
  const gates=parts.slice(start).map(t=>parseInt(t,36));
  if(!validCodeGates(gates))return null;
  const reason=valid?'':LAP_CODE_REASONS[status],code=formatLapCode(car,gates,valid,reason,night,mode);
  return {id:'share:'+code,code,physics:mode,car,time:gates.at(-1)/1000,splits:gates.map(t=>t/1000),valid,reason,night,imported:true,at:0};
}
function loadImports(mode){
  try{
    const stored=JSON.parse(localStorage.getItem('ringko.imported-laps.'+mode));
    if(Array.isArray(stored)){
      const unique=new Map();
      for(const raw of stored.slice(0,LAP_CAP)){const lap=parseLapCode(raw);if(lap?.physics===mode)unique.set(lap.id,lap)}
      return [...unique.values()];
    }
  }catch{}
  return [];
}
function lapType(lap){
  if(lap.reason==='off-rewind')return L('练习圈 · 四轮出界 · 回溯','Practice · Off track · Rewind');
  return lap.valid?L('有效圈','Valid lap'):lap.reason==='pit'?L('进站圈','In lap'):lap.reason==='rewind'?L('练习圈 · 回溯','Practice lap · rewound'):
    lap.reason==='recover'?L('练习圈 · 扶正','Practice lap · recovered'):lap.reason==='off'?L('练习圈 · 四轮出界','Practice lap · four wheels off'):L('练习圈','Practice lap');
}
// Keep each original storage key and cap. The shared view uses qualified keys,
// since older saves can have identical IDs in Classic and PRO.
const modes67=['p57','pro64'];
const lapKey67=lap=>lap.physics+':'+lap.id;
const modeName67=mode=>mode==='pro64'?'PRO':L('经典','Classic');
const lapStore67=Object.fromEntries(modes67.map(mode=>[mode,{
  own:loadLapList(mode),imports:loadImports(mode)
}]));
let laps=lapStore67[RULE].own,importedLaps=lapStore67[RULE].imports;
function combinedLaps67(){
  return modes67.flatMap(mode=>lapStore67[mode].own.concat(lapStore67[mode].imports));
}
function writeHistory67(mode,imports,rows){
  try{
    localStorage.setItem((imports?'ringko.imported-laps.':'ringko.laps.')+mode,
      JSON.stringify(imports?rows.map(l=>l.code):rows));
    return true;
  }catch{return false}
}
function importLapCode(raw){
  const lap=parseLapCode(raw);
  if(!lap||!carVisible(lap.car))return 'invalid';
  const list=lapStore67[lap.physics].imports;
  if(list.some(l=>l.id===lap.id))return 'duplicate';
  if(list.length>=LAP_CAP)return 'full';
  list.push(lap);
  if(!writeHistory67(lap.physics,true,list)){list.pop();return 'error'}
  return 'ok';
}
// Only remove rows named by the confirmation, including when a filter is active.
function removeRows67(rows){
  const erase=new Set(rows),changes=[];
  for(const mode of modes67)for(const name of ['own','imports']){
    const target=lapStore67[mode][name],keep=target.filter(l=>!erase.has(l));
    if(keep.length!==target.length)changes.push({mode,imports:name==='imports',target,keep});
  }
  const written=[];
  for(const c of changes){
    if(!writeHistory67(c.mode,c.imports,c.keep)){
      for(const w of written)writeHistory67(w.mode,w.imports,w.target);
      return false;
    }
    written.push(c);
  }
  for(const c of written)c.target.splice(0,c.target.length,...c.keep);
  if(changes.some(c=>c.mode===RULE&&!c.imports))sessionReset();
  repairComparison();
  return true;
}
function clearVisible67(list){
  if(!list.length)return;
  const pro=list.filter(l=>l.physics==='pro64').length;
  delete67(L('清空列表中的 '+list.length+' 条记录？','Clear the '+list.length+' listed laps?'),
    modeName67('p57')+' × '+(list.length-pro)+'   /   PRO × '+pro+
    L('。含列表中的导入圈，筛选外的记录会保留。无法撤销。',' including imports. Filtered-out laps are kept. This cannot be undone.'),()=>{
      if(!removeRows67(list))return L('无法保存，请检查本地存储。','Could not save. Check storage.');
      renderPane();hydrateChoice();
    });
}
function hydrateLapIds(){
  for(const mode of modes67){
    const own=lapStore67[mode].own;
    let changed=false;
    for(const l of own)if(!l.id){ensureLapId(l,own);changed=true}
    if(changed)writeHistory67(mode,false,own);
  }
}
function initialComparison67(){
  const shared=getPref('shared-comparison-67',null);
  if(shared&&typeof shared.ref==='string'&&Array.isArray(shared.scope))return shared;
  // Start with the previously active mode. If unused, retain the other one's selection.
  for(const mode of [RULE,...modes67.filter(m=>m!==RULE)]){
    const legacy=getPref('compare-lap-'+mode,'auto'),ids=getPref('sector-reference-laps-'+mode,[]);
    const available=new Set(combinedLaps67().filter(l=>l.physics===mode).map(l=>l.id));
    const scope=Array.isArray(ids)?ids.filter(id=>available.has(id)).map(id=>mode+':'+id):[];
    const ref=available.has(legacy)?mode+':'+legacy:'auto';
    if(ref!=='auto'||scope.length)return {ref,scope};
  }
  return {ref:'auto',scope:[]};
}
hydrateLapIds();
const priorComparison67=initialComparison67();
let compareLapId=priorComparison67.ref;
const sectorScope=new Set(priorComparison67.scope);
let pickedReference=null,manualReference=null,scopedBest=[];
function saveComparison67(){
  save('shared-comparison-67',{ref:compareLapId,scope:[...sectorScope]});
}
function repairComparison(){
  const all=combinedLaps67(),ids=new Set(all.map(lapKey67));
  const before=sectorScope.size,previous=compareLapId;
  for(const id of sectorScope)if(!ids.has(id))sectorScope.delete(id);
  const saved=all.find(l=>lapKey67(l)===compareLapId);
  if(!saved)compareLapId='auto';
  manualReference=saved&&carVisible(saved.car)?saved:null;
  if(manualReference)sectorScope.add(compareLapId);
  if(previous!==compareLapId||before!==sectorScope.size)saveComparison67();
  updateSectorScope();
}
function setCompareLapId(id){
  compareLapId=id||'auto';
  repairComparison();saveComparison67();
}
function setSectorScope(id,checked){
  if(checked)sectorScope.add(id);
  else if(id!==compareLapId)sectorScope.delete(id);
  saveComparison67();updateSectorScope();
}

function proBadge67(){
  return el('b',{class:'lapPro',text:'PRO'});
}
function markPro67(node){
  // Replace only fixed UI copy, never user input, setup names or codes.
  for(const child of [...node.childNodes]){
    if(child.nodeType!==3||!child.data.includes('PRO'))continue;
    const parts=child.data.split(/\b(PRO)\b/);
    child.replaceWith(...parts.map(s=>s==='PRO'?proBadge67():s));
  }
}
function renderMode67(node,mode){
  if(node.dataset.mode===mode)return;
  node.dataset.mode=mode;
  node.replaceChildren(mode==='pro64'?proBadge67():'CLASSIC');
}
function lapStats67(list){
  function stat(label,value){
    return el('div',null,el('span',null,label),el('b',{class:'num',text:value}));
  }
  function pb(mode){
    const best=list.reduce((m,l)=>l.physics===mode&&!l.imported&&l.valid&&(!m||l.time<m.time)?l:m,null);
    return stat(el('span',{class:'pbLabel67'},mode==='pro64'?proBadge67():modeName67(mode),L(' 个人最佳',' PB')),fmt(best?.time));
  }
  return el('div',{class:'stats'},stat(L('总圈数','Total laps'),list.length),
    stat(L('有效圈数','Valid laps'),list.filter(l=>l.valid).length),...modes67.map(pb));
}
function historyFilter67(){
  const box=seg([['all',L('全部模式','All modes')],['p57',modeName67('p57')],['pro64','PRO']],ui.lapMode,
    v=>{ui.lapMode=v;renderPane()});
  box.classList.add('lapModes67');markPro67(box.lastChild.firstChild);
  return box;
}
// Keep native keyboard and controller behaviour, and label the open list in plain text.
function decoratePicker67(select,selectedMode){
  const view=el('span',{class:'pickerMode67','aria-hidden':'true'});
  const wrap=el('div',{class:'lapSelect67'});
  select.before(wrap);wrap.append(select,view);
  function refresh(){
    const mode=selectedMode(),text=select.selectedOptions[0]?.textContent||'';
    if(mode!=='pro64'){view.replaceChildren(text);return}
    view.replaceChildren(proBadge67(),el('span',{text:text.replace(/^PRO · /,'')}));
  }
  select.addEventListener('change',refresh);refresh();
}

function ensureLapId(l,own=laps){
  if(l.id)return l.id;
  const base=`${l.car}-${Math.round(l.at||0).toString(36)}-${Math.round(l.time*1000).toString(36)}-${l.valid?'v':'p'}`;
  let id=base,n=1;while(own.some(x=>x!==l&&x.id===id))id=base+'-'+(++n);
  l.id=id;return id;
}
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
  const selected=visibleLaps().filter(lap=>sectorScope.has(lapKey67(lap)));
  pickedReference=selected.reduce((best,lap)=>!best||lap.time<best.time?lap:best,null);
  scopedBest=sectorMinimum(selected);
}
function referenceIsHistorical(){return !!(manualReference||pickedReference)}
function bestOf(no){let b=null;for(const l of laps)if(l.car===no&&l.valid&&(!b||l.time<b.time))b=l;return b}
repairComparison();saveComparison67();
let session={best:null,sectors:[]},lastCompleted=null;
const sessionReset=()=>{session={best:null,sectors:[]};lastCompleted=null};
function recordLap(res){
  const c=CARS[selected],entry={car:c.no,physics:RULE,time:res.time,splits:res.splits.slice(0,9),speeds:res.speeds?.map(v=>Math.round(v)),valid:res.valid,reason:res.reason||'',night:Night.active,at:Date.now()};
  lastCompleted={lap:res.lap,entry,sessionTime:session.best?.time,sessionFinish:sectorResult68(entry.splits,Course.gates.length,entry.time,session.best,session.sectors)};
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
  if(car){const q=mapPos((onPitPath(car)?Course.pit:Course.road).at(car.s),w,h);carMarker(ctx,q[0],q[1],car.yaw,.9)}
}
// The ahead map keeps its scale; the car marker drifts a little with speed, brake and throttle.
const yawAt=i=>{const a=roadPts[(i+3+R_N)%R_N],b=roadPts[(i-3+R_N)%R_N];return Math.atan2(a.x-b.x,a.z-b.z)};
const rawK=roadPts.map((_,i)=>{let d=yawAt(i+4)-yawAt(i-4);d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)/(8*R_STEP)});
const K=rawK.map((_,i)=>{let s=0;for(let j=-6;j<=6;j++)s+=rawK[(i+j+R_N)%R_N];return s/13});
const roadInk65=K.map(x=>{
   const t=clamp((x-1/520)/(1/48-1/520),0,1);
   return rgb(t<.5?mixc(BONE,DUST,t*2):mixc(DUST,KERB,(t-.5)*2));
 });
 const mapX65=new Float64Array(Math.round(430/R_STEP)+9),mapY65=new Float64Array(mapX65.length);
function drawAhead(car,shift){
  const lane=onPitPath(car)?Course.pit.at(car.s):null;
  const st=lane?Course.pitRoad[Math.round(car.s/Course.pit.step)].s:car.s;
  const ctx=ctx2d(mapAhead),w=150,h=176,i0=Math.round(st/R_STEP)%R_N,c=lane||roadPts[i0],yaw=lane?lane.yaw:yawAt(i0),hx=Math.sin(yaw),hz=Math.cos(yaw);
  ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round';
  const k=.37,carX=w/2,carY=h-30+shift;

  ctx.font='600 9px Bahnschrift';ctx.textBaseline='middle';
  for(const m of [150,300]){const y=carY-m*k;ctx.strokeStyle='rgba(236,230,218,.13)';ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(8,y+.5);ctx.lineTo(w-8,y+.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(142,145,140,.9)';ctx.textAlign='right';ctx.fillText(String(m),w-8,y-7);ctx.textAlign='left'}
  const from=-8,to=Math.round(430/R_STEP);
  for(let j=from;j<=to;j++){
    const p=roadPts[(i0+j+R_N)%R_N],dx=p.x-c.x,dz=p.z-c.z;
    mapX65[j-from]=carX+(dx*hz-dz*hx)*k;mapY65[j-from]=carY-(dx*hx+dz*hz)*k;
  }
  for(let pass=0;pass<2;pass++)for(let j=from;j<to;j++){
    const n=j-from,f=j*R_STEP;
    ctx.globalAlpha=clamp(1-(f-230)/260,.22,1);
    ctx.strokeStyle=pass?roadInk65[(i0+j+R_N)%R_N]:'#000';ctx.lineWidth=pass?1.6:7.5;
    ctx.beginPath();ctx.moveTo(mapX65[n],mapY65[n]);ctx.lineTo(mapX65[n+1],mapY65[n+1]);ctx.stroke();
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
const PLATES=[['#3D6BE8','#F4F0E8'],['#E7ED25','#141816'],['#F3E9DC','#B3202F'],['#1E3161','#F6CD83'],['#ff5eff','#ffffff']];
function renderChoices(){
  const box=$('choices');box.textContent='';
  CARS.forEach((c,i)=>{if(!carVisible(c.no))return;const b=el('button',{class:'car'+(i===selected?' on':''),style:'--c:'+PLATES[i][0]+';--t:'+PLATES[i][1],onclick:()=>{selected=i;save('car',i);syncSeat();hydrateChoice()}});
    b.dataset.no=c.no;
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
function renderOpts(){syncPhysicsLabels();const o=optText();$('optTrans').lastChild.textContent=o.trans;$('optStart').lastChild.textContent=o.start;$('optGfx').lastChild.textContent=o.gfx;$('ver').textContent='v'+VERSION+' · OFFLINE'}
function hydrateChoice(){
  const c=CARS[selected],lineup=$('driverLineup');
  $('identity').textContent='#'+c.no+'   /   '+c.team.toUpperCase();
  $('carTitle').textContent=c.make+' '+c.model;
  lineup.textContent=c.driver||'';
  lineup.hidden=!c.driver;
  $('garageBest').textContent=fmt(bestOf(c.no)?.time);
  document.querySelectorAll('#choices .car').forEach(b=>{const active=b.dataset.no===c.no;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))});
  if(showroom){
   const requested=selected;$('start').disabled=true;
   if(showCar){showroom.remove(showCar);disposeCar(showCar);showCar=null}
   RaceModels.load(requested).then(()=>{
    if(selected!==requested)return;
    if(showCar){showroom.remove(showCar);disposeCar(showCar)}
    showCar=RaceModels.instance(requested);showCar.position.y=.106;showroom.add(showCar);Night.preview();$('start').disabled=false;
   }).catch(err=>{if(selected===requested){$('fatal').hidden=false;$('fatal').textContent=L('车型加载失败 · ','Could not load the car · ')+err.message}});
  }
}
function disposeCar(car){car.userData.visualFxCleanup?.();car.userData.releaseVideo?.();if(car.userData.imported){for(const m of car.userData.instanceMaterials)m.dispose();return}car.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();if(o.material.map){o.material.map.dispose();o.material.dispose()}else if(o.material.userData.unique)o.material.dispose()})}
let exposureStep=clamp(Math.round(Number(getPref('track-EV',0))||0),-6,6);
let rearVideo=getPref('rear-video',true),glassEnabled=getPref('cabin-film',true)!==false;
let localReflections=getPref('local-reflection',true)!==false;
function size(){PitControl.resize();
  if(!renderer)return;perfMemoryBytes=0;const rect=$('stage').getBoundingClientRect();
  SurfaceFilms.quality(gfxSettings.textureDetail);
  if(world){world.setShadowQuality?.(Night.active?0:gfxSettings.shadowResolution);world.vegetation.setDistanceScale?.(gfxSettings.vegetationDistance/100);world.farForest.forEach(m=>m.visible=gfxSettings.vegetationDistance>=90)}
  renderer.shadowMap.enabled=!Night.active&&gfxSettings.shadowResolution>0;const driving=phase==='run'||phase==='pause'||phase==='loading';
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
  document.documentElement.style.setProperty('--lapScale',Math.min(ui,innerWidth/1560,innerHeight/850).toFixed(4));
  if(world&&driving){
    const gain=postFX?.enabled&&!postFX.failed&&(gfxSettings.fxaa||gfxSettings.bloom||gfxSettings.ssao||gfxSettings.msaa||glassEnabled&&camMode===1)?1:Math.pow(2,exposureStep/10);
    world.sky.material.uniforms.skyGain.value=gain;
    world.scene.fog.color.set(Night.active?0x101620:0xafc2d4).multiplyScalar(Math.sqrt(gain));
  }
  // In the showroom the car sits in the middle of the area left of the side panel.
  if(phase==='run'||phase==='pause'||phase==='loading')camera.clearViewOffset();else camera.setViewOffset(rect.width,rect.height,220*ui,0,rect.width,rect.height);
  camera.updateProjectionMatrix();
}
function makeInterior(){const g=new THREE.Group();g.userData.paint=fitCockpit(g,selected);return g}
function resetState(mode='pit'){lastCompleted=null;PitControl.clear();activeTune=setupFor(CARS[selected]);visualFX?.clear();a=mode==='flying'?flyingCar(CARS[selected]):spawnCar();previousPose=null;history=[];histFrames=0;rewinding=false;focusedCamera=false;acc=0;keys.clear();resetHudRpm()}
const paint=()=>new Promise(r=>{let done=false;const f=()=>{if(!done){done=true;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,80)});
const STAGES=[()=>L('天空与场景','Sky & scene'),()=>L('护栏与看台','Barriers & stands'),()=>L('维修区与路面','Pit lane & road'),()=>L('地形与植被','Terrain & vegetation'),()=>L('建筑与标识','Buildings & signs'),()=>L('车辆','Cars'),()=>L('声音','Audio'),()=>L('就绪','Ready')];
const STAGE_AT=[0,1,1,2,3,4],STAGE_P=[.03,.15,.3,.45,.72,.88];
function setLoad(p,trace,at,dialId,capId,stagesId){$(dialId).classList.remove('idle');$(dialId).innerHTML=dialSVG(p,trace);$(capId).textContent=STAGES[at]();$(stagesId).innerHTML=STAGES.map((s,i)=>`<i class="${i<at?'done':i===at?'now':''}"></i>`).join('')}
async function start(){
  if(!renderer||$('start').disabled||phase!=='garage'||rewardOpen68()||!carVisible(CARS[selected].no))return;
  try{
   phase='loading';sessionReset();$('loading').hidden=false;$('loading').classList.remove('fade');setLoad(.03,0,0,'driveDial','driveCap','driveStages');await paint();
   if(!world){world=await makeWorld(async i=>{setLoad(STAGE_P[i],STAGE_P[i],STAGE_AT[i],'driveDial','driveCap','driveStages');await paint()});installShadowCascades(world,camera,gfxSettings.shadowResolution);world.visualFX=new RingkoVisualFX(world.scene);}
   setLoad(.93,.93,5,'driveDial','driveCap','driveStages');await paint();
   if(raceCar){world.scene.remove(raceCar,inside);disposeCar(raceCar);disposeCar(inside)}
   raceCar=RaceModels.instance(selected);NaturalLight.car(raceCar);world.setupShadowMaterials?.(raceCar);
   inside=makeInterior();world.setupShadowMaterials?.(inside);Night.prepare();Tyres64.climate(Night.active);world.scene.add(raceCar,inside);visualFX=world.visualFX;visualFX.attachCar(raceCar,selected);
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
  $('pauseStats').textContent='v'+VERSION+(isPro()?' · PRO':' · CLASSIC')+'   ·   '+speedometer(Math.hypot(a.u,a.v))+' KM/H   ·   '+(a.lap?(a.inPit?L('进站圈','In lap'):a.invalid||a.rewound||a.recovered?L('练习圈','Practice'):L('有效圈','Valid')):L('未计时','Not timed'))+(ref?'   ·   '+(referenceIsHistorical()?L('比较圈 ','Reference '):L('本场最佳 ','Session best '))+fmt(ref.time)+(referenceIsHistorical()?' · '+modeName67(ref.physics):''):'');
  markPro67($('pauseStats'));
}
function pauseGame(){Driver.stop();if(phase!=='run')return;phase='pause';keys.clear();acc=0;lobbyMusic.stop();audioFX.quiet(true);fillPause();openOverlay('pause')}
function resume(){if(phase!=='pause')return;if(PitControl.onSheet())PitControl.holdButtons(Gamepad67.readPad());closeOverlay('pause');phase='run';keys.clear();previousPose=null;acc=0;clockPrev=performance.now();audioFX.quiet(false)}
function back(){PitControl.clear();closeOverlay('pause');phase='garage';if(pendingClassic67){pendingClassic67=false;switchRule('p57')}syncPhysicsLabels();sessionReset();$('garage').hidden=false;$('hud').hidden=true;document.body.classList.remove('racing');audioFX.quiet(true);lobbyMusic.restart();hydrateChoice();size();applyLook();showRewards68()}
function cycleCamera(){camMode=(camMode+1)%4;if(!gfxSettings.ssao)size();save('camera',camMode);focusedCamera=false;applyLook();notify(L(camNames[camMode][0],camNames[camMode][1])+L('视角',' view'),1.2)}
function changeMode(){if(a)a.manualHold=0;auto=!auto;save('auto',auto);renderOpts();notify(auto?L('自动换挡','Automatic gearbox'):L('手动序列换挡','Manual gearbox'))}
function recover(){if(PitControl.active())return;delete a.lab;delete a.keyDuration;delete a.keyDirection;visualFX?.clear();const p=(onPitPath(a)?Course.pit:Course.road).at(a.s);Object.assign(a,{d:0,u:0,v:0,r:0,steer:0,rackRate:0,railRub:0,floorRub:0,floorLoaded:false,bottomTimer:0,hit:0,yaw:p.yaw,gear:1,omegaF:0,omegaR:0,tcCut:0,absF:0,absR:0,bcCut:0,recovered:!!a.lap,shift:0,wheelOmega:null,patchAngles:null,transferAx:0,releases:null,throttle:0,manualHold:0,ax:0,ay:0,roll:0,pitch:0,heave:0,rollRate:0,pitchRate:0,heaveRate:0,ride:[0,0,0,0],rideRate:[0,0,0,0]});history=[];previousPose=null;focusedCamera=false;resume();notify(L('车辆已扶正 · 当前圈为练习圈','Car recovered · this lap is a practice lap'))}

/* ---------- hidden car reward ---------- */
function showRewards68(){
 if(phase!=='garage'||rewardOpen68())return;
 if(gw88Unlock==='pending'){showGw88Reward();return}
 if(mb111Unlock!=='pending')return;
 $('mb111Art').src='mb111-reward.webp';
 $('mb111Reward').showModal();
}
function rewardOpen68(){return $('gw88Reward').open||$('mb111Reward').open}
$('mb111Reward').addEventListener('cancel',e=>e.preventDefault());
$('mb111Confirm').onclick=()=>{
 if(phase!=='garage'||mb111Unlock!=='pending'||!$('mb111Reward').open)return;
 save(MB111_UNLOCK,mb111Unlock='unlocked');
 repairComparison();renderChoices();renderCredits();
 $('mb111Reward').close();
 $('choices').querySelector('[data-no="111"]')?.focus();
 showRewards68();
};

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
  $('choices').querySelector('[data-no="88"]')?.focus();showRewards68();
};

/* ---------- overlays ---------- */
const OVERLAYS=['settings','pause','help','credits'];
function openOverlay(id){listening=null;for(const o of OVERLAYS)$(o).hidden=o!==id;if(id==='settings'){renderTabs();renderPane()}}
function closeOverlay(id){if(id==='settings')listening=null;$(id).hidden=true;if(phase==='pause'&&id!=='pause')openOverlay('pause')}
function anyOverlay(){return OVERLAYS.some(o=>!$(o).hidden)}
function openHelp(){if(phase==='run')pauseGame();renderHelp();openOverlay('help')}
document.querySelectorAll('[data-open]').forEach(e=>e.addEventListener('click',()=>{const id=e.dataset.open;if(id==='help')openHelp();else if(id==='credits')openOverlay('credits');else if(phase==='run'){pauseGame();openOverlay('settings')}else{ui.tab=id;openOverlay('settings')}}));
document.querySelectorAll('[data-close]').forEach(e=>e.addEventListener('click',()=>closeOverlay(e.dataset.close)));
document.querySelectorAll('[data-lang]').forEach(e=>e.addEventListener('click',()=>setLang(e.dataset.lang)));

/* ---------- key bindings ---------- */
const DEFAULT_BINDS={gas:['KeyW','ArrowUp'],brake:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyE',''],down:['KeyQ',''],mode:['KeyM',''],camera:['KeyV',''],rewind:['KeyR',''],pause:['Escape','KeyP']};
let binds=(()=>{const b=getPref('binds',{}),out={};for(const k in DEFAULT_BINDS){const v=Array.isArray(b[k])?b[k]:[];out[k]=[0,1].map(i=>typeof v[i]==='string'?v[i]:DEFAULT_BINDS[k][i])}return out})();
const ACTIONS=[['gas',['油门','Throttle']],['brake',['制动','Brake']],
  ['left',['向左转向','Steer left']],['right',['向右转向','Steer right']],
  ['up',['升挡','Shift up']],['down',['降挡','Shift down']],['mode',['切换变速箱','Gearbox mode']],
  ['camera',['切换视角','Camera']],['rewind',['回溯（按住）','Rewind (hold)']],['pause',['暂停','Pause']]];
// W3C standard mapping. Each half-axis is a separate control, so the
// right stick can e.g. drive both pedals without losing analogue travel.
const Gamepad67=(()=>{
  const defaults={gas:7,brake:6,left:16,right:17,up:5,down:4,mode:12,camera:3,rewind:2,pause:9};
  const actions=Object.keys(defaults),edgeActions=['pause','mode','camera','up','down'];
  const storage='pad-bindings-v1';
  const valid=v=>v===null||Number.isInteger(v)&&v>=0&&v<24;
  function restore(){
    const saved=getPref(storage,null);
    if(!saved||!actions.every(id=>valid(saved[id])))return {...defaults};
    const codes=actions.map(id=>saved[id]).filter(v=>v!==null);
    if(new Set(codes).size!==codes.length)return {...defaults};
    return Object.fromEntries(actions.map(id=>[id,saved[id]]));
  }
  let map=restore(),capture=null,meters=null,device=null,indicators=[];
  const down=Object.create(null),blocked=new Set();
  function readPad(){
    try{
      for(const p of navigator.getGamepads?.()||[])if(p?.connected&&p.mapping==='standard')return p;
    }catch{}
    return null;
  }
  function value(p,code){
    if(!p||code===null)return 0;
    if(code<16){
      const b=p.buttons[code];
      return clamp(b?.value??(b?.pressed?1:0),0,1);
    }
    const x=p.axes?.[(code-16)>>1]||0;
    return clamp(code%2?x:-x,0,1);
  }
  function name(code){
    if(code===null)return '—';
    if(code<12)return ['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3'][code];
    const side=code<16?L('十字键','D-pad'):code<20?L('左摇杆','Left stick'):L('右摇杆','Right stick');
    return side+' '+['←','→','↑','↓'][code<16?[2,3,0,1][code-12]:code%4];
  }
  function amount(p,id){
    const code=map[id],v=value(p,code);
    if(code<16)return v;
    if(id==='left'||id==='right')return Driver.stick(v);
    if(id==='gas'||id==='brake'){
      const d=Driver.prefs.dead/100;
      return Math.max(0,(v-d)/(1-d));
    }
    return v;
  }
  const label=id=>L(...ACTIONS.find(row=>row[0]===id)[1]);
  function storeMap(next){
    map=next;
    save(storage,map);
    renderPane();
  }
  function reset(){map={...defaults};save(storage,map)}
  function button(text,click,attrs={}){
    return el('button',{type:'button',text,onclick:click,...attrs});
  }
  function bindButton(id){
    const b=button(name(map[id]),()=>listen(id),{class:'key padKey','data-pad':id,
      'aria-label':label(id)+' · '+L('手柄','Gamepad')+' · '+name(map[id])});
    b.oncontextmenu=e=>{
      e.preventDefault();listening=null;
      if(map[id]!==null)storeMap({...map,[id]:null});
    };
    return b;
  }
  function listen(id){
    if(capture||$('prompt67'))return;
    if(listening){listening=null;renderPane()}
    const box=el('dialog',{id:'prompt67',class:'padCapture','aria-labelledby':'promptTitle'});
    const message=el('p',{id:'padMessage',role:'status'});
    const original=map[id];
    const cancel=button(L('取消','Cancel'),()=>box.close(),{id:'promptCancel'});
    const clear=button(L('清空','Clear'),()=>commit(null),{id:'padClear'});
    clear.disabled=original===null;
    const apply=button('',()=>commit(capture.code),{id:'promptOK',hidden:''});
    function commit(code){
      const next={...map,[id]:code};
      if(code!==null&&code!==original){
        const owner=actions.find(k=>map[k]===code);
        if(owner)next[owner]=original;
      }
      if(code!==null&&value(readPad(),code)>.3)blocked.add(code);
      box.close();
      if(code!==original)storeMap(next);
    }
    function accept(code){
      const owner=actions.find(k=>map[k]===code&&k!==id);
      if(!owner){commit(code);return}
      capture.code=code;
      for(const b of picker.children)b.setAttribute('aria-pressed',String(Number(b.dataset.code)===code));
      const moving=original===null;
      message.textContent=name(code)+L(' 已用于',' is bound to ')+label(owner)+L('。','.')+
        (moving?L(' 移动后原操作将没有手柄键位。',' Moving it will unbind the previous action.'):
          L(' 交换后，',' Swap to bind ')+label(owner)+L(' 将改用 ',' to ')+name(original)+L('。','.'));
      apply.textContent=moving?L('移动键位','Move'):L('交换键位','Swap');
      clear.hidden=true;apply.hidden=false;
    }
    const picker=el('div',{class:'padChoices'});
    for(let i=0;i<24;i++){
      const item=button(name(i),()=>accept(i),{'data-code':i,'aria-pressed':String(original===i)});
      picker.append(item);
    }
    box.append(el('div',{class:'eyebrow',text:L('手柄  /  驾驶键位','GAMEPAD  /  DRIVING')}),
      el('h2',{id:'promptTitle',text:label(id)+'   ·   '+name(original)}),message,picker,
      el('footer',null,clear,cancel,apply));
    document.body.append(box);
    capture={box,accept,message,ready:false,pad:null,code:null};
    box.addEventListener('close',()=>{
      box.remove();capture=null;
      document.querySelector('[data-pad="'+id+'"]')?.focus({preventScroll:true});
    },{once:true});
    box.showModal();cancel.focus();monitor();
  }
  // Arm only on a neutral sample. A held trigger or the first button used
  // to wake a controller must not get assigned by accident.
  function listenFrame(p){
    const c=capture;
    if(!c?.box.open||c.code!==null)return;
    const deviceKey=p?p.index+':'+p.id:null;
    if(c.pad!==deviceKey||!document.hasFocus()){
      c.ready=false;c.pad=deviceKey;
    }
    let max=0,code=-1;
    if(p&&document.hasFocus()){
      for(let i=0;i<24;i++){
        const v=value(p,i);
        if(v>max){max=v;code=i}
      }
      if(max<.30)c.ready=true;
      if(c.ready&&max>=.68){
        blocked.add(code);
        c.accept(code);return;
      }
    }
    const text=!p?L('连接标准手柄并按键唤醒，或直接点选下方键位。','Wake a standard gamepad or choose a control below.'):
      !c.ready?L('请先松开按键和扳机，让摇杆回中。','Release all buttons and triggers, then centre both sticks.'):
      L('按下按钮、扣动扳机或推动摇杆。也可直接点选。','Press a button, squeeze a trigger, move a stick or choose below.');
    if(c.message.textContent!==text)c.message.textContent=text;
  }
  function releaseNeutral(p){
    for(const code of blocked)if(value(p,code)<.3)blocked.delete(code);
  }
  function monitor(){
    const p=readPad();
    releaseNeutral(p);
    if(capture)listenFrame(p);
    if(!meters?.isConnected)return;
    const status=p?L('手柄已连接','Gamepad connected'):L('未检测到手柄','No gamepad detected');
    if(device.textContent!==status){
      device.textContent=status;device.classList.toggle('online',!!p);
    }
    for(const b of indicators){
      const v=Math.round(amount(p,b.dataset.pad)*100)+'%';
      if(b.style.getPropertyValue('--input')!==v)b.style.setProperty('--input',v);
    }
  }
  function attach(table){
    meters=table;indicators=[...table.querySelectorAll('[data-pad]')];
    device=el('span',{class:'padStatus',role:'status'});
    return device;
  }
  function sample(){
    const p=readPad();
    Driver.connect(p);
    releaseNeutral(p);
    const input=id=>blocked.has(map[id])?0:amount(p,id);
    const pit=PitControl.active(),sheet=PitControl.onSheet();
    if(p&&PitControl.locked())PitControl.pad(p,performance.now());
    // Remember raw buttons for pit entry, independently of driving bindings.
    if(p){
      lastPad.length=p.buttons.length;
      for(let i=0;i<p.buttons.length;i++)lastPad[i]=p.buttons[i].value>.55;
    }else lastPad.length=0;
    for(const id of edgeActions){
      const v=input(id),held=v>(down[id] ? .38 : .55),edge=held&&!down[id];
      down[id]=held;
      if(!edge||$('prompt67')?.open)continue;
      if(id==='pause'){
        // A and D-pad belong exclusively to the service sheet.
        if(sheet&&[0,12,13,14,15].includes(map.pause)&&phase==='run')continue;
        if(phase==='pause'){
          if(!$('pause').hidden)resume();
        }
        else if(phase==='run')pauseGame();
      }else if(!pit&&phase==='run'&&!anyOverlay()){
        if(id==='camera')cycleCamera();
        else if(id==='mode')changeMode();
        else paddle(id==='up'?1:-1);
      }
    }
    const key=id=>binds[id].some(k=>k&&keys.has(k))?1:0;
    const digital=key('right')-key('left');
    const left=input('left'),right=input('right');
    const analogCode=code=>code===6||code===7||code>=16;
    const axis=right===left?(analogCode(map.left)||analogCode(map.right)):analogCode(map[right>left?'right':'left']);
    return {...assist,gas:Math.max(input('gas'),key('gas')),brake:Math.max(input('brake'),key('brake')),
      steer:digital||right-left,analog:!!p&&!digital&&axis,filter:Driver.prefs.filter/100,auto,
      rewind:input('rewind')>.55||!!key('rewind')};
  }
  return {sample,readPad,reset,monitor,attach,bindButton,describe:id=>name(map[id])};
})();

function keyName(code){if(!code)return '＋';const m={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'Esc',Space:'Space',Enter:'Enter',Tab:'Tab',Backspace:'Bksp',ShiftLeft:'L-Shift',ShiftRight:'R-Shift',ControlLeft:'L-Ctrl',ControlRight:'R-Ctrl',AltLeft:'L-Alt',AltRight:'R-Alt'}[code];if(m)return m;const p=code.match(/^(Key|Digit|Numpad)(.+)$/);return p?(p[1]==='Numpad'?'Num ':'')+p[2]:code}
const bindSlots=id=>[[id,0],[id,1]];
function setBind(id,slot,code){
  if(code){for(const k in binds)binds[k]=binds[k].map(c=>c===code?'':c)}binds[id][slot]=code;save('binds',binds);listening=null;renderPane();
}
function finishListen(code){if(!listening)return;if(['Escape','F1','F3','F4','F11'].includes(code)){listening=null;renderPane();return}setBind(listening[0],listening[1],code)}

/* ---------- settings ---------- */
const TABS=[['sim',['物理模拟','Physics']],['controls',['控制','Controls']],['assists',['驾驶辅助','Assists']],['view',['视角','View']],['hud',['界面','Interface']],['laps',['圈速','Laps']],['gfx',['画面','Graphics']],['audio',['声音','Audio']]];
// Player controls. A running stint always uses the setup captured at spawn.
function isPro(){return RULE==='pro64'}

const tuneKey=c=>'pro64.setup.'+c.no;
const proTunes=CARS.map(c=>Setup64.make(c,getPref(tuneKey(c),ProSetups.presets(c).n24)));
const setupFor=c=>Setup64.make(c,proTunes[CARS.indexOf(c)]);
// The modal owns keyboard focus, including Escape. An unintentional Enter
// defaults to cancel on destructive actions. No browser prompt dependency.
function prompt67({title,detail,ok,danger=false,fields=[],apply}){
  if($('prompt67'))return;
  const box=el('dialog',{id:'prompt67','aria-labelledby':'promptTitle'});
  const form=el('form',{},el('h2',{id:'promptTitle',text:title}),el('p',{text:detail}));
  if(!fields.length)markPro67(form.querySelector('p'));
  const inputs=fields.map(({id,label,value='',code=false,readonly=false})=>{
    const node=el(code?'textarea':'input',{id,autocomplete:'off',spellcheck:'false',maxlength:code?240:32});
    node.readOnly=readonly;node.value=value;
    form.append(el('label',{for:id,text:label}),node);
    return node;
  });
  const status=el('p',{role:'alert',id:'promptError'});
  const cancel=el('button',{id:'promptCancel',type:'button',text:L('取消','Cancel'),onclick:()=>box.close()});
  const confirm=el('button',{id:'promptOK',type:'submit',text:ok,class:danger?'destructive':''});
  form.append(status,el('footer',{},cancel,confirm));
  box.append(form);document.body.append(box);
  box.addEventListener('close',()=>box.remove(),{once:true});
  form.onsubmit=async e=>{
    e.preventDefault();
    if(confirm.disabled)return;
    confirm.disabled=true;
    try{
      const message=await apply(...inputs.map(f=>f.value.trim()));
      if(!message)box.close();else status.textContent=message;
    }catch{status.textContent=L('无法保存，请检查本地存储。','Unable to save to local storage.')}
    finally{confirm.disabled=false}
  };
  box.showModal();
  if(inputs.length){inputs[0].focus();inputs[0].select()}else cancel.focus();
}
function delete67(title,detail,apply){
  prompt67({title,detail,ok:L('确认删除','Delete'),danger:true,apply});
}
const TuneBook=(()=>{
  const fields=Object.keys(Setup64.fields);
  const builtins=['n24','base'];
  const key=c=>'pro67.book.'+c.no;
  const builtinName=id=>id==='n24'?L('灵活','Agile'):L('贴地','Stable');
  const clean=s=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,32):'';
  const books=new Map();
  const same=(x,y,start=true)=>(!start||x.start===y.start)&&fields.every(k=>x[k].every((v,i)=>v===y[k][i]));
  const makeId=()=> 'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  function match(c,set){
    const p=ProSetups.presets(c);
    return builtins.find(id=>same(p[id],set));
  }
  function open(c){
    if(books.has(c.no))return books.get(c.no);
    const raw=getPref(key(c),null);
    const b={active:'n24',items:[]};
    if(raw?.v===1&&Array.isArray(raw.items)){
      for(const row of raw.items){
        if(!row||!/^u[a-z0-9]+$/.test(row.id)||!clean(row.name)||b.items.some(t=>t.id===row.id))continue;
        b.items.push({id:row.id,name:clean(row.name),set:Setup64.make(c,row.set)});
      }
      if(builtins.includes(raw.active)||b.items.some(t=>t.id===raw.active))b.active=raw.active;
    }else{
      const current=proTunes[CARS.indexOf(c)],id=match(c,current);
      if(id)b.active=id;
      else{
        b.active=makeId();
        b.items.push({id:b.active,name:L('原有调校','Previous setup'),set:Setup64.make(c,current)});
      }
      const saved=getPref('pro64.saved.'+c.no,null);
      if(saved)b.items.push({id:makeId(),name:L('原有存档','Previous save'),set:Setup64.make(c,saved)});
    }
    books.set(c.no,b);
    return b;
  }
  function values(c,id){
    const saved=open(c).items.find(row=>row.id===id);
    return Setup64.make(c,saved?.set||ProSetups.presets(c)[builtins.includes(id)?id:'n24']);
  }
  function current(c){return open(c).active}
  function select(c,id){
    const b=open(c);
    const set=values(c,id);
    // A single authoritative write prevents partial rename/delete operations.
    localStorage.setItem(PREF+key(c),JSON.stringify({v:1,active:id,items:b.items}));
    b.active=id;proTunes[CARS.indexOf(c)]=set;
    save(tuneKey(c),set);
  }
  function commit(c,b,id){
    const old=open(c);
    books.set(c.no,b);
    try{select(c,id)}catch(e){books.set(c.no,old);throw e}
  }
  const unique=(b,prefix)=>{
    let n=1,name=prefix;
    while(b.items.some(row=>row.name===name))name=prefix+' '+(++n);
    return name;
  };
  function add(c,name,set){
    const b=open(c),row={id:makeId(),name,set:Setup64.make(c,set)};
    commit(c,{...b,items:[...b.items,row]},row.id);
  }
  function edit(c,set){
    const b=open(c);
    if(builtins.includes(b.active)){
      add(c,unique(b,builtinName(b.active)+L(' · 自定义',' · Custom')),set);
    }else{
      const items=b.items.map(t=>t.id===b.active?{...t,set:Setup64.make(c,set)}:t);
      commit(c,{...b,items},b.active);
    }
  }
  function fromPit(c,id,setup){
    const b=open(c),original=values(c,id);
    const set=Setup64.make(c,{...setup,start:original.start});
    // A track-side edit must not overwrite a named setup without a save.
    try{
      if(same(set,original))select(c,id);
      else add(c,unique(b,L('进站调校','Pit setup')),set);
    }catch{
      proTunes[CARS.indexOf(c)]=set;
      return false;
    }
    return true;
  }
  function picker(c,id,elementId){
    const select=el('select',{id:elementId,class:'tunePicker','aria-label':L('选择调校','Select setup')});
    for(const k of builtins)select.append(el('option',{value:k,text:builtinName(k)}));
    for(const t of open(c).items)select.append(el('option',{value:t.id,text:t.name}));
    select.value=id;
    return select;
  }
  // Offline share format RK1. Each axle position is encoded in clicks from
  // its minimum. Reject missing, corrupt, wrong-car and out-of-range codes.
  function check(text){
    let sum=0;
    for(const ch of text)sum=(sum*37+ch.charCodeAt(0))%46649;
    return sum.toString(36).padStart(3,'0');
  }
  function encode(c,set){
    const clicks=fields.map(k=>set[k].map((v,j)=>{
      const [lo]=Setup64.limits(c,k,j);
      return Math.round((v-lo)/Setup64.fields[k][4]).toString(36);
    }).join('')).join('');
    const body='rk1-'+c.no+'-'+set.start+clicks;
    return (body+'-'+check(body)).toUpperCase();
  }
  function decode(c,code){
    const data=code.trim().toLowerCase();
    const m=/^rk1-(\d{1,3})-([01])([a-z0-9]{20})-([a-z0-9]{3})$/.exec(data);
    const bad=L('调校码无效，请检查是否完整。','Invalid or incomplete setup code.');
    if(!m||check(data.slice(0,-4))!==m[4])return bad;
    if(m[1]!==c.no)return L('车型不符，请先在大厅选择对应车辆。','Select the matching car in the garage first.');
    const set={start:+m[2]};
    let i=0;
    for(const k of fields){
      set[k]=[];
      for(let j=0;j<2;j++){
        const [lo,hi]=Setup64.limits(c,k,j),v=+(lo+parseInt(m[3][i++],36)*Setup64.fields[k][4]).toFixed(2);
        if(v>hi||v<lo)return bad;
        set[k].push(v);
      }
    }
    const canonical=Setup64.make(c,set);
    return encode(c,canonical).toLowerCase()===data?canonical:bad;
  }
  function controls(c,info){
    const bar=el('div',{class:'simControls tuneBar'});
    const pick=picker(c,current(c),'tuneSelect');
    const button=(id,zh,en,onclick)=>el('button',{id,text:L(zh,en),onclick});
    const hint=()=>info.textContent=L('按车型自动保存。调整内置方案会自动创建副本。冷胎表压以 20°C 为准。','Autosaved per car. Editing a preset creates a copy. Cold PSI is measured at 20°C.');
    function updateList(){
      const b=open(c);
      const replacement=picker(c,b.active,'tuneSelect');
      pick.replaceChildren(...Array.from(replacement.options));pick.value=b.active;
      const readonly=builtins.includes(b.active);
      rename.disabled=remove.disabled=readonly;
      hint();
    }
    pick.onchange=()=>{
      try{select(c,pick.value);renderPane()}catch{pick.value=current(c);info.textContent=L('无法保存调校。','Unable to save setup.')}
    };
    function naming(action){
      const b=open(c),row=b.items.find(t=>t.id===b.active);
      const imp=action==='import',ren=action==='rename',copy=action==='copy';
      const title=imp?L('导入为新调校','Import as new'):ren?L('重命名调校','Rename setup'):copy?L('另存调校','Duplicate setup'):L('新建调校','New setup');
      const name=ren?row.name:unique(b,imp?L('导入调校','Imported'):copy?L('调校副本','Copy'):L('我的调校','My setup'));
      const inputs=[{id:'tuneName',label:L('调校名称','Setup name'),value:name}];
      if(imp)inputs.unshift({id:'tuneCode',label:L('粘贴调校码','Paste setup code'),code:true});
      prompt67({title,detail:'#'+c.no+'   '+c.make+' '+c.model+(!imp&&!ren&&!copy?L('   /   以灵活为起点','   /   Based on Agile'):''),
        ok:imp?L('导入','Import'):L('保存','Save'),fields:inputs,
        apply:(...args)=>{
          const name=clean(args.at(-1));
          if(!name)return L('请输入名称。','Enter a name.');
          if(['灵活','贴地','agile','stable'].includes(name.toLowerCase())||b.items.some(t=>(!ren||t.id!==row.id)&&t.name.toLowerCase()===name.toLowerCase()))
            return L('该名称已使用。','Name already in use.');
          if(ren)commit(c,{...b,items:b.items.map(t=>t===row?{...row,name}:t)},row.id);
          else{
            const set=imp?decode(c,args[0]):copy?setupFor(c):ProSetups.presets(c).n24;
            if(typeof set==='string')return set;
            add(c,name,set);
          }
          renderPane();
        }});
    }
    const rename=button('renameTune','改名','Rename',()=>naming('rename'));
    const remove=button('deleteTune','删除','Delete',()=>{
      const b=open(c),row=b.items.find(t=>t.id===b.active);
      if(!row)return;
      delete67(L('删除这份调校？','Delete this setup?'),'#'+c.no+'   /   '+row.name+L('。删除后将切回灵活。',' · Switches to Agile.'),()=>{
        commit(c,{...b,items:b.items.filter(t=>t!==row)},'n24');renderPane();
      });
    });
    const share=button('shareTune','分享码','Share',()=>{
      const code=encode(c,setupFor(c));
      prompt67({title:L('分享调校码','Share setup code'),detail:'#'+c.no+'   /   '+pick.selectedOptions[0].textContent,
        fields:[{id:'tuneCode',label:L('包含前后轴参数、胎压和起始胎温','Axle settings, pressure and starting temperature'),code:true,readonly:true,value:code}],
        ok:L('复制调校码','Copy code'),apply:async()=>{
          try{await navigator.clipboard.writeText(code)}catch{
            const input=$('tuneCode');input.focus();input.select();
            return L('已选中，请按 Ctrl+C 复制。','Selected. Press Ctrl+C to copy.');
          }
        }});
    });
    bar.append(pick,button('createTune','＋ 新建','+ New',()=>naming('new')),button('copyTune','另存','Duplicate',()=>naming('copy')),rename,remove,el('i'),share,button('importTune','导入','Import',()=>naming('import')));
    updateList();
    return {bar,hint,save:set=>{
      try{
        const prior=current(c);edit(c,set);
        if(prior!==current(c))updateList();
      }catch{info.textContent=L('无法保存调校，请检查存储。','Unable to save setup. Check storage.')}
    }};
  }
  // Restore from the new book if present. Initial migration copies the
  // previous working tune and the former single save without modifying them.
  for(const c of CARS)proTunes[CARS.indexOf(c)]=values(c,current(c));
  return {controls,values,current,picker,same,fromPit,encode,decode};
})();

let activeTune=null;
function switchRule(next){
 if(phase!=='garage'||!['p57','pro64'].includes(next)||next===RULE)return;
 RULE=next;save('physics-mode',RULE);syncTyrePanel67();
 LAPS_KEY='ringko.laps.'+RULE;
 laps=lapStore67[RULE].own;importedLaps=lapStore67[RULE].imports;
 sessionReset();repairComparison();
 loadDriverAids();
 history=[];previousPose=null;activeTune=null;a=null;cluster=null;
 $('garageBest').textContent=fmt(bestOf(CARS[selected].no)?.time);
 renderOpts();
 if(!$('settings').hidden)renderPane();
}
function openPhysics(){ui.tab='sim';openOverlay('settings')}
function selectPhysics(prefix){
 const box=el('div',{class:'physicsSwitch'});
 for(const [id,title] of [['p57',L('经典','Classic')],['pro64','PRO']]){
   const btn=el('button',{id:prefix+id,'aria-pressed':String(id===RULE),text:title,onclick:()=>switchRule(id)});
   if(id==='pro64')markPro67(btn);btn.disabled=phase==='pause';box.append(btn);
 }
 return box;
}
function syncPhysicsLabels(){
 if(!$('modeDock'))return;
 $('modeDock').replaceChildren(el('span',{text:L('物理模拟','Physics')}),selectPhysics('garage-'));
 $('tuneOpen').hidden=!isPro();
 $('tuneOpen').replaceChildren(el('span',{text:L('车辆调校','Car setup')}),el('b',{text:'F4   ↗'}));
 for(const id of ['garageMode','timingMode'])renderMode67($(id),RULE);
 document.body.classList.toggle('pro-mode',isPro());
}
const englishFields={pressure:'Cold pressure',rate:'Wheel rate',bar:'Anti-roll bar',slow:'Slow bump',fast:'Fast bump',rebound:'Slow rebound',fastRebound:'Fast rebound',gap:'Bump stop gap',camber:'Camber',toe:'Toe per wheel'};
function physicsPane(p){
 const c=CARS[selected],locked=phase!=='garage';
 p.append(el('div',{class:'simHeader'},selectPhysics('mode-'),el('span',{text:locked?L('回到大厅可切换物理。调校在下次出车时生效。','Change mode in the garage. Setup applies on the next start.'):L('两种物理共用比较圈，个人最佳分别统计。','Shared lap references. Separate personal bests.')})));
 if(!isPro()){
   p.append(el('div',{class:'classicIntro'},el('b',{text:L('经典物理  /  0.57','CLASSIC  /  0.57')}),
   el('p',{text:L('沿用原版驾驶手感和历史圈速。轮胎面板仅在 PRO 模式显示。','Keeps the original handling and lap history. The tyre display is available in PRO only.')}),
   el('b',{text:'PRO'}),
   el('p',{text:L('四轮独立悬挂，胎压、温度与磨耗会影响抓地。切换至 PRO 即可调整每辆车的底盘和初始胎温。','Independent suspension and dynamic tyres. Choose PRO to tune each car and set its starting temperature.')})));
    p.querySelectorAll('.classicIntro>*').forEach(markPro67);return;
 }
 const set=setupFor(c),presets=ProSetups.presets(c);
 const info=el('p',{class:'setupNote'});
 const {bar,hint:baseHint,save:update}=TuneBook.controls(c,info);
 const btn=(id,text,onclick)=>el('button',{id,text,onclick});
 const start=el('div',{class:'tempChoice'},el('strong',{text:'#'+c.no+'   '+c.make+' '+c.model}),el('i'),el('span',{text:L('起始胎温','Start tyres')}));
 for(const [v,title] of [[1,L('正常 84°C','Warm 84°C')],[0,L('冷胎 20°C','Cold 20°C')]]){
   const b=btn('temp'+v,title,()=>{if(set.start!==v){update({...set,start:v});renderPane()}});b.setAttribute('aria-pressed',String(v===set.start));start.append(b);
 }
 const grid=el('div',{class:'proGrid'});
 for(const x of [L('车辆参数','SETUP'),L('前轴    FRONT','FRONT'),L('后轴    REAR','REAR')])grid.append(el('small',{text:x}));
 p.append(bar,start,grid,info);
 baseHint();
 for(const [k,[name,unit,,,step,hint]] of Object.entries(Setup64.fields)){
   const title=L(name,englishFields[k]),digits=step===.01?2:step===.1?1:0;
   grid.append(el('span',{text:title+'  /  '+unit}));
   for(const j of [0,1]){
     const [lo,hi]=Setup64.limits(c,k,j),key=k+j;
     const out=el('output',{for:key,text:set[k][j].toFixed(digits)});
     const control=slider(lo,hi,set[k][j],v=>{
       set[k][j]=v;out.textContent=v.toFixed(digits);update(set);
     },step);
     control.id=key;control.setAttribute('aria-label',title+' '+(j?'Rear':'Front'));
     const explain=()=>info.textContent=title+'  '+lo+' – '+hi+' '+unit+'    '+L(hint,'Agile  '+presets.n24[k][j]+' '+unit);
     control.onfocus=control.onpointerenter=explain;
     control.onblur=control.onpointerleave=baseHint;
     grid.append(el('label',{},control,out));
   }
 }
}
// RC66 instruments. Keep the order of the physics arrays (FL, RL, FR, RR).
// The whole inner surface of each assist tile is a gauge. Its slant matches
// the timing sectors. Skew the background and fill together, never the type.
const aidSpan66=53;
let aidPalette66;
function assistPlates(items,x0,w,gap){
  aidPalette66??=Array.from({length:101},(_,i)=>rgb(revColor(i*.01)));
  // Darken only the fill behind the type. Keep a narrow, brighter leading
  // edge inside the measured area so that a 5% intervention remains readable.
  const ink=`<defs>
    <linearGradient id="aidInk66" x2="0" y2="1">
      <stop stop-color="#101410" stop-opacity=".22"/>
      <stop offset="1" stop-color="#080b0a" stop-opacity=".48"/>
    </linearGradient>
    <linearGradient id="aidFront66">
      <stop stop-color="#fff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".78"/>
    </linearGradient>
  </defs>`;
  return ink+items.map(([name,val],i)=>{
    const cx=x0+i*(w+gap)+w/2;
    return `<g transform="translate(${cx} -5)">
      <g transform="skewX(-12)">
        <rect class="assist-tag" x="-27.5" y="-12" width="55" height="24" fill="#0b0e0c" fill-opacity=".91" stroke="#ece6da" stroke-opacity=".28"/>
        <rect class="aidFill" x="-26.5" y="-11" width="0" height="22"/>
        <rect class="aidFront" x="-26.5" y="-11" width="0" height="22" fill="url(#aidFront66)"/>
        <rect class="aidShade" x="-26.5" y="-11" width="53" height="22" fill="url(#aidInk66)"/>
      </g>
      <text class="aidLabel" y=".5" dominant-baseline="central" text-anchor="middle" fill="${val?'#f4f0e8':'#999d95'}">${name} ${val}</text>
    </g>`;
  }).join('');
}
function paintAssists(h,car){
  const authority=car.lab?.escAuthority??car.escAuthority;
  const esc=authority>0?car.escCut/authority:0;
  const levels=[assist.tc?car.tcCut:0,assist.abs?Math.max(car.absF,car.absR):0,assist.bc?car.bcCut:0,assist.esc?Math.max(esc,car.telemetry?.relief||0):0];
  for(let i=0;i<4;i++){
    const n=Math.round(clamp(levels[i]||0,0,1)*100);
    if(n===h.readings[i])continue;
    h.readings[i]=n;
    const rect=h.fills[i];
    const span=n*aidSpan66/100,tip=Math.min(span,1.8),front=rect.nextElementSibling;
    rect.setAttribute('width',span);
    rect.setAttribute('fill',aidPalette66[n]);
    front.setAttribute('x',span-tip-aidSpan66/2);
    front.setAttribute('width',tip);
  }
}

// Interpolate the visible tread temperature, not the core or the wear.
// Desaturated blue, sea glass, the tachometer's greens, amber and brick.
const treadStops66=[
  [20,[108,158,207]],[48,[132,185,206]],[63,[137,192,176]],
  [75,[151,193,130]],[86,[176,198,119]],[94,[209,193,114]],
  [101,[224,165,102]],[111,[215,113,87]],[125,[202,88,73]]
];
function rubberColor(t){
  const stops=treadStops66;
  for(let i=1;i<stops.length;i++){
    const [b,high]=stops[i];
    if(t<=b){
      const [a,low]=stops[i-1];
      return rgb(mixc(low,high,clamp((t-a)/(b-a),0,1)));
    }
  }
  return rgb(stops[stops.length-1][1]);
}
let wheelMeters=[];
function installInstruments(){
  $('optTrans').before(el('div',{id:'modeDock'}),el('button',{id:'tuneOpen',onclick:openPhysics}));
  $('garageBest').before(el('b',{id:'garageMode',class:'modeTag'}));
  $('sessionBest').after(el('span',{id:'referenceMode67',hidden:''}));
  $('lapsDone').after(el('b',{id:'timingMode',class:'modeTag'}));
}
function mountTyrePanel67(){
  const panel=el('div',{id:'tyreHUD'});panel.style.visibility='hidden';
  const svg=el('div',{class:'wheelGraphic','aria-hidden':'true'});
  svg.innerHTML=`<svg viewBox="0 0 424 220" width="424" height="220" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bodyTint66" x2="0" y2="1"><stop stop-color="#efeee4" stop-opacity=".15"/><stop offset="1" stop-color="#cddbd4" stop-opacity=".035"/></linearGradient>
      <linearGradient id="slick66"><stop stop-color="#090d0c" stop-opacity=".26"/><stop offset=".27" stop-color="#fff" stop-opacity=".12"/><stop offset=".67" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#050906" stop-opacity=".34"/></linearGradient>
      <g id="side66">
        <path d="M212 10 Q188 10 180 16 L172 26 168 53 172 74 177 87 175 125 165 142 164 168 174 184 212 190" stroke-opacity=".67"/>
        <path d="M212 17H196L186 21 184 40 191 53 212 51 M190 27L197 30 200 43 193 39Z M184 68L177 79 178 128 183 138 186 100Z M172 81L160 85 161 89 176 87 M185 163L187 173 202 176 M174 168L176 175 184 178 M180 95V120" stroke-opacity=".4"/>
        <path d="M179 25L188 21 183 30 177 34 M178 162L193 165 201 165" stroke-opacity=".74" stroke-width="2"/>
      </g>
    </defs>
    <g fill="none" stroke="#e1e5db" stroke-linejoin="round" stroke-width="1.25">
      <path d="M212 10Q188 10 180 16L172 26 168 53 172 74 177 87 175 125 165 142 164 168 174 184 212 190 250 184 260 168 259 142 249 125 247 87 252 74 256 53 252 26 244 16Q236 10 212 10" fill="url(#bodyTint66)" stroke="none"/>
      <use href="#side66"/><use href="#side66" transform="translate(424) scale(-1 1)"/>
      <path d="M184 65Q212 51 240 65L234 90Q212 85 190 90Z M190 131Q212 134 234 131L241 153Q212 159 183 153Z" fill="#090d0c" fill-opacity=".72" stroke-opacity=".56"/>
      <path d="M189 95Q212 91 235 95L234 125Q212 128 190 125Z M191 133L234 154 M233 133L190 154" stroke-opacity=".24"/>
      <path d="M158 177H266V185H158Z M157 173V189 M267 173V189" fill="#1c2220" stroke-opacity=".68"/>
      <path d="M138 52H159M265 52H286M138 155H154M270 155H286" stroke-opacity=".43"/>
    </g>
    <g id="patches"></g></svg>`;
  panel.append(svg);
  const patches=svg.querySelector('#patches');
  wheelMeters=['FL','RL','FR','RR'].map((name,i)=>{
    const rear=i%2,x=212+(i<2?-1:1)*(rear?48:43);
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform','translate('+(x-11)+' '+(rear?132:29)+')');
    g.innerHTML=`<rect width="22" height="46" rx="5" fill="#090c0a" stroke="#aaa99f"/>
      <rect class="tread" x="2.5" y="3" width="17" height="40" rx="3"/>
      <rect x="2.5" y="3" width="17" height="40" rx="3" fill="url(#slick66)"/>
      <path d="M6 6V40M16 6V40 M3 13H6M16 13H19M3 23H6M16 23H19M3 33H6M16 33H19" stroke="#0b100e" opacity=".27"/>`;
    patches.append(g);
    const box=el('div',{class:'tyreBox wheel'+i});
    const temp=el('b'),pressure=el('strong'),life=el('strong'),label=el('span');
    box.append(
      el('div',{class:'tempLine'},el('span',{class:'wheelNo',text:name}),temp,el('small',{text:'°C'})),
      el('div',{},el('span',{text:'PSI'}),pressure),
      el('div',{},label,life)
    );
    panel.append(box);
    return {box,temp,pressure,life,label,fill:g.querySelector('.tread')};
  });
  panel.append(el('span',{id:'tyreCaption'}));
  $('hud').append(panel);
}
function paintTyres(car){
  const panel=$('tyreHUD');
  if(!panel||panel.hidden)return;
  const tyres=car.tyres;
  panel.style.visibility=tyres?'visible':'hidden';
  if(!tyres)return;
  const caption=$('tyreCaption');
  if(caption.lang!==lang){caption.lang=lang;caption.replaceChildren(proBadge67(),L('  /  轮胎','  /  TYRES'))}
  for(let i=0;i<4;i++){
    const t=tyres[i],m=wheelMeters[i],temp=Math.round((t.inner+t.middle+t.outer)/3);
    const psi=Tyres64.psi(activeTune.pressure[i%2],t.gas).toFixed(1);
    const life=clamp(100*(1-t.wear),0,100).toFixed(1);
    if(m.tempValue!==temp){
      const colour=rubberColor(temp);
      m.tempValue=temp;
      m.box.style.setProperty('--heat',colour);
      m.fill.setAttribute('fill',colour);
      m.temp.textContent=temp;
    }
    if(m.lifeValue!==life){
      m.lifeValue=life;
      m.life.textContent=life+'%';
      m.fill.setAttribute('height',(.4*life).toFixed(2));
      m.fill.setAttribute('y',(43-.4*life).toFixed(2));
    }
    setText65(m.label,L('状态','LIFE'));
    setText65(m.pressure,psi);
  }
}

// Service is a driving substate: the world, car, cameras, clock and sound
// continue while the crew sheet is open. Drafts only commit behind the fade.
const PitControl=(()=>{
 let route=null,draft=null,oldCam=0,padBefore=[],fader,sheet,strip,backdrop;
 let persisted=true,fadeUntil=0,lastLabel='',lastMeter=-1,camShift=0,lastState='',padAgain=0;
 const active=()=>!!route;
 const onSheet=()=>route&&(route.state==='in'||route.state==='box');
 const locked=()=>!!route&&phase==='run';
 const car=()=>CARS[selected];
 function install(){
   sheet=el('aside',{id:'pitSheet',role:'dialog','aria-labelledby':'serviceTitle'});
   strip=el('div',{id:'pitStrip',role:'status'});
   fader=el('div',{id:'pitFade'});
   backdrop=el('div',{id:'pitShade'});
   for(const node of [backdrop,sheet,strip,fader]){node.hidden=true;document.body.append(node)}
 }
 function resize(){
   if(!sheet)return;
   const scale=Math.min(innerWidth/1530,(innerHeight-28)/725,1.46);
   sheet.style.setProperty('--pitscale',scale);
   camShift=655*scale*.46;
 }
 function button(text,fn,cls=''){
   return el('button',{type:'button',class:cls,text,onclick:()=>{if(onSheet()&&phase==='run')fn()}});
 }
 function change(item,dir){
   if(item?.type!=='range')return;
   if(dir>0)item.stepUp();else item.stepDown();
   item.dispatchEvent(new Event('input'));
 }
 function rebuild(){
   const c=car(),pro=isPro(),box=String(route.bay).padStart(2,'0');
   sheet.replaceChildren();
   sheet.append(el('div',{class:'pitKicker'},el('span',{text:'BOX  '+box+'   /   #'+c.no}),pro?proBadge67():el('span',{text:'CLASSIC'})),
     el('h2',{id:'serviceTitle',text:L('进站调校','Pit service')}),
     el('div',{class:'pitCold'},el('b',{text:L('更换四条新胎','Four new tyres')}),el('span',{text:L('冷胎  20°C   /   已锁定','Cold  20°C   /   Locked')})));
   const tip=el('p',{id:'pitTip'});
   const hint=()=>tip.textContent=L('方向键微调，Tab 切换。手柄用方向键选择和调整，A 确认。','Arrows adjust, Tab selects. Gamepad D-pad adjusts, A confirms.');
   if(pro){
     const bar=el('div',{class:'simControls'});
     const picker=TuneBook.picker(c,draft.id,'pitSetup');
     const choose=id=>{
       const source=id?TuneBook.values(c,id):setupFor(c);
       draft.id=id||TuneBook.current(c);
       draft.setup=Setup64.make(c,{...source,start:0});
       rebuild();
     };
     picker.onchange=()=>{choose(picker.value);$('pitSetup').focus()};
     const mark=()=>{
       const source=TuneBook.values(c,draft.id);
       $('pitEdited').textContent=TuneBook.same(source,draft.setup,false)?'':L('已调整','Edited');
     };
     bar.append(picker,el('span',{id:'pitEdited'}),el('i'),button(L('还原','Revert'),()=>choose(null)));
     sheet.append(bar);
     mark();
     const grid=el('div',{class:'proGrid'});
     for(const t of [L('车辆参数','Setup'),L('前轴','Front'),L('后轴','Rear')])grid.append(el('small',{text:t}));
     for(const [k,[cn,unit,,,step,help]] of Object.entries(Setup64.fields)){
       const title=L(cn,englishFields[k]);
       grid.append(el('span',{text:title+' / '+unit}));
       for(const j of [0,1]){
         const [lo,hi]=Setup64.limits(c,k,j),v=draft.setup[k][j],digits=step===.01?2:step===.1?1:0;
         const out=el('output',{text:v.toFixed(digits)});
         const s=slider(lo,hi,v,x=>{draft.setup[k][j]=x;out.textContent=x.toFixed(digits);mark()},step);
         s.id='pit-'+k+j;s.setAttribute('aria-label',title+' '+(j?L('后轴','rear'):L('前轴','front')));
         s.onfocus=s.onpointerenter=()=>tip.textContent=L(help,title+'   '+lo+' – '+hi+' '+unit);
         s.onblur=s.onpointerleave=hint;
         grid.append(el('label',{},s,out));
       }
     }
     sheet.append(grid);
   }else{
     sheet.append(el('div',{class:'pitClassic',text:L('经典物理保留原车底盘。可调整出站后的驾驶辅助。','Classic keeps the original chassis. Adjust driving aids here.')}));
     for(const [k,name,lo,hi] of [...ASSISTS,['bias',['前制动占比','Front brake bias'],48,66]]){
       const out=el('output',{text:draft.aids[k]+(k==='bias'?'%':'')});
       const s=slider(lo,hi,draft.aids[k],v=>{draft.aids[k]=v;out.textContent=v+(k==='bias'?'%':'')});
       s.id='pit-'+k;s.setAttribute('aria-label',L(...name));
       sheet.append(el('label',{class:'pitAid'},el('span',{text:L(...name)}),s,out));
     }
   }
   hint();sheet.append(tip);
   const ok=button('',confirmStop,'pitGo');ok.id='pitGo';
   sheet.append(ok);
   lastLabel='';updateButton();
 }
 function updateButton(){
   const label=route.state==='box'?L('确认调校并出站    →','Confirm & leave    →'):
     L('确认调校，跳过动画    →','Confirm & skip animation    →');
   if(lastLabel!==label){
     $('pitGo').disabled=false;$('pitGo').textContent=label;lastLabel=label;
   }
 }
 function begin(){
   if(route||!a.inPit||!Course.pitLimited(a.s))return;
   route=ServiceRoute.begin(a,car());oldCam=camMode;
   persisted=true;draft={id:TuneBook.current(car()),setup:Setup64.make(car(),{...setupFor(car()),start:0}),aids:{...assist}};
   keys.clear();history=[];rewinding=false;histFrames=0;Driver.stop();toastEnd=0;
   holdButtons();lastState='';lastMeter=-1;
   camMode=0;focusedCamera=false;applyLook();resize();
   document.body.classList.add('servicing');
   $('recover').disabled=true;sheet.hidden=backdrop.hidden=strip.hidden=false;
   rebuild();
 }
 function confirmStop(){
   if(!onSheet()||phase!=='run')return;
   route.state='fade';route.fade=0;fadeUntil=0;
   document.activeElement?.blur();sheet.inert=true;
   fader.hidden=false;fader.style.opacity=0;
 }
 function commit(){
   const result=ServiceRoute.finishInLap(route,a,car());
   if(result)recordLap(result);
   if(isPro()){
     activeTune=Setup64.make(car(),{...draft.setup,start:0});
     persisted=TuneBook.fromPit(car(),draft.id,activeTune);
   }else for(const [k,v] of Object.entries(draft.aids)){assist[k]=v;save(aidKey(k),v)}
   ServiceRoute.depart(route,a,car(),isPro());
   visualFX?.clear();previousPose=null;focusedCamera=false;
   camMode=oldCam;applyLook();camera.clearViewOffset();
   sheet.hidden=backdrop.hidden=true;sheet.replaceChildren();sheet.inert=false;
   document.body.classList.remove('servicing');resetHudRpm();toastEnd=0;
 }
 function clear(){
   // A restart or return to the garage discards unconfirmed service changes.
   if(!route)return;
   camMode=oldCam;document.body.classList.remove('servicing');
   sheet.hidden=backdrop.hidden=strip.hidden=fader.hidden=true;
   sheet.inert=false;sheet.replaceChildren();$('recover').disabled=false;
   camera?.clearViewOffset();route=null;draft=null;
   focusedCamera=false;previousPose=null;keys.clear();history=[];histFrames=0;
   applyLook();
 }
 function step(){
   if(!route)return false;
   previousPose=previousFrame65(a);
   const finished=ServiceRoute.advance(route,a,car(),DT);
   if(finished)recordLap(finished);
   if(route.state==='done'){
     clear();notify(persisted?L('限速解除 · 已交还控制，冷胎靠右出站','Control returned · Cold tyres, keep right'):
        L('已交还控制 · 已应用调校，本地保存失败','Control returned · Setup applied but could not be saved'),persisted?3:5);
   }
   return true;
 }
 function frame(now){
   if(!route)return;
   if(route.state==='black'){
     if(!fadeUntil)fadeUntil=now+390;
     else if(now>=fadeUntil)commit();
   }
   if(!fader.hidden){
     fader.style.opacity=route.fade;
     if(route.state==='out'&&route.fade<=0)fader.hidden=true;
   }
   if(onSheet())updateButton();
   const parked=route.state==='box';
   const inbound=route.state!=='out';
   const metric=inbound?Math.round(a.u*3.6):Math.max(0,Math.ceil(Course.pitSpeedEnd-a.s));
   if(route.state!==lastState||lastMeter!==metric){
     lastState=route.state;lastMeter=metric;
     strip.textContent=parked?L('车位已停稳   /   等待确认','IN BOX   /   Awaiting confirmation'):inbound?L('自动进站','AUTO PIT')+'    /    '+metric+' km/h     ·     '+L('限速 60','LIMIT 60'):
       L('自动出站   /   距接管 ','AUTO EXIT   /   Control in ')+metric+' m';
   }
 }
 function cameraView(cam,pos,carPose,look){
   if(!route||route.state==='out')return;
   const slide=smooth(clamp(route.elapsed/.7,0,1));
   const width=innerWidth,height=innerHeight;
   cam.setViewOffset(width,height,-camShift*slide,0,width,height);
   // Ease to a left rear three-quarter view as the car peels into its stall.
   const w=smooth(clamp((carPose.s-route.box+47)/45,0,1));
   if(w>0){
     const yaw=carPose.yaw;
     const eye=Gfx.v(-5.7,2.32,4.85).applyEuler(chaseRotation.set(0,-yaw,0)).add(pos);
     cam.position.lerp(eye,w);look.lerp(Gfx.v(pos.x,pos.y+.72,pos.z),w);
   }
 }
 function nav(dir){
   const items=Array.from(sheet.querySelectorAll('select,input,button:not(:disabled)'));
   if(!items.length)return;
   if(!sheet.contains(document.activeElement)){sheet.querySelector('input')?.focus();return}
   const i=items.indexOf(document.activeElement);
   items[i<0?0:(i+dir+items.length)%items.length].focus();
 }
 function key(e){
   if(!locked())return false;
   if(e.code==='F3'||e.code==='F11')return false;
   if(e.altKey||e.ctrlKey||e.metaKey)return true;
   if(e.code==='Escape'||binds.pause.includes(e.code)){e.preventDefault();if(!e.repeat)pauseGame();return true}
   if(onSheet()){
     if(e.code==='Tab'){e.preventDefault();nav(e.shiftKey?-1:1);return true}
     if(e.code==='Enter'||e.code==='NumpadEnter'){
       if(e.target.tagName==='BUTTON'&&sheet.contains(e.target))return true;
       e.preventDefault();if(!e.repeat)confirmStop();return true;
     }
     if(sheet.contains(e.target))return true;
   }
   e.preventDefault();return true;
 }
 function holdButtons(p){
   padBefore=p?p.buttons.map(b=>b.value>.55):lastPad.slice();
   padAgain=Infinity;
 }
 function pad(p,now){
   if(!onSheet()||!p)return;
   const held=p.buttons.map(x=>x.value>.55),edge=n=>held[n]&&!padBefore[n];
   if(edge(0)){
     if(document.activeElement?.tagName==='BUTTON'&&sheet.contains(document.activeElement))document.activeElement.click();
     else confirmStop();
   }
   if(edge(12)||edge(13)){nav(edge(12)?-1:1);padAgain=now+350}
   else if(edge(14)||edge(15)||now>=padAgain&&(held[14]||held[15])){
     const node=document.activeElement;
     if(!sheet.contains(node))sheet.querySelector('input')?.focus();
     else if(node.tagName==='SELECT'){
       node.selectedIndex=clamp(node.selectedIndex+(held[14]?-1:1),0,node.length-1);
       node.dispatchEvent(new Event('change'));
     }else if(node.type==='range')change(node,held[14]?-1:1);
     else nav(held[14]?-1:1);
     padAgain=now+(edge(14)||edge(15)?320:105);
   }
   padBefore=held;
 }
 function syncDefaults(view,aids,hud){
   if(!route)return;
   if(view)oldCam=0;
   if(aids&&!isPro())draft.aids={...assist};
   if(onSheet()&&(hud||aids&&!isPro()))rebuild();
 }
 return {syncDefaults,install,resize,begin,clear,active,locked,onSheet,step,frame,cameraView,key,pad,holdButtons,
   get state(){return route?.state},get box(){return route?.box}};
})();

// Fixed N24 night session. The race scene is cached between runs and shares
// model assets with the showroom. Only wrap owned material instances.
const Night=(()=>{
 const T=THREE;
 let selectedNight=getPref('time-of-day','day')==='night',active=false;
 let daySky,nightSky,fixtures,dayEnv,moon,stockLights,street,halo,previewRig;
 const pools={value:null},lamp={value:new T.Vector3()},axis={value:new T.Vector3()},
       right={value:new T.Vector3()},braking={value:0},clock={value:0},crowds={value:1};
 const uniforms={nightMap:pools,n24Lamp:lamp,n24Axis:axis,n24Right:right,n24Brake:braking};
 const rearOptics=[[[.55,.675,2.22],[.736,.701,2.063]],[[.515,.663,2.164],[.708,.68,1.932]],
                   [[.56,.715,2.431],[.73,.72,2.329]],[[.694,.66,2.08]],[[.525,.69,1.997],[.724,.697,1.937]]];
 const optics=[[[.63,.56,-2.016],[.766,.597,-1.904]],
               [[.698,.632,-1.837],[.779,.63,-1.805],[.695,.69,-1.764],[.769,.69,-1.745]],
               [[.625,.552,-2.163],[.769,.573,-2.08]],
               [[.68,.55,-2.005],[.772,.575,-1.946]],[[.612,.492,-2.114],[.746,.54,-1.991]]];
 function install(){
   const bar=el('div',{class:'physicsSwitch',role:'group','aria-labelledby':'timeLabel'});
   for(const [v,zh,en] of [['day','白天','Day'],['night','黑夜','Night']]){
     const b=el('button',{id:'time-'+v,'data-zh':zh,'data-en':en,onclick:()=>{
       if(phase!=='garage')return;
       selectedNight=v==='night';save('time-of-day',v);preview();
     }});
     bar.append(b);
   }
   $('modeDock').before(el('div',{id:'timeDock'},el('span',{id:'timeLabel','data-zh':'比赛时段','data-en':'Session'}),bar));
   stockLights=showroom.children.filter(o=>o.isLight).map(o=>[o,o.intensity,o.color.clone()]);
   preview();
 }
 function preview(){
   if(!stockLights)return;
   for(const day of [true,false])$('time-'+(day?'day':'night')).setAttribute('aria-pressed',String(day!==selectedNight));
   for(const [o,v,c] of stockLights){
     o.intensity=v*(selectedNight?(o.isHemisphereLight?.23:.33):1);
     if(selectedNight)o.color.set(o.position.z<0?0x648aca:0xc1d9ff);else o.color.copy(c);
   }
   if(!selectedNight){if(previewRig)previewRig.visible=false;return;}
   if(!showCar)return;
   if(!previewRig||previewRig.userData.index!==selected){
     if(previewRig){previewRig.removeFromParent();previewRig.geometry.dispose();previewRig.material.dispose()}
     previewRig=headlamps(selected);previewRig.userData.index=selected;
   }
   if(previewRig.parent!==showCar)showCar.add(previewRig);
   previewRig.visible=true;
 }
 // RGB light field baked once from surveyed positions. 4 m/texel, supported
 // in the same 8 km square as the canopy mask. No per-light shadow cameras.
 const N=2048;
 function buildLights(){
   const group=new T.Group(),data=new Uint8Array(N*N*4),lights=[],fans=[],reflectors=[];
   group.name='N24 · night fixtures';
   function pool(x,z,radius,color,gain){
     const a=(x+2600)*.25-.5,b=(1700-z)*.25-.5,r=radius*.25;
     for(let y=Math.max(0,Math.ceil(b-r));y<=Math.min(N-1,b+r);y++)
     for(let i=Math.max(0,Math.ceil(a-r));i<=Math.min(N-1,a+r);i++){
       const f=1-((i-a)**2+(y-b)**2)/(r*r);if(f<=0)continue;
       const addr=(y*N+i)*4,amount=gain*255*f*f;
       for(let k=0;k<3;k++)data[addr+k]=Math.min(255,data[addr+k]+amount*color[k]);
     }
   }
   const ice=[.76,.88,1],warm=[1,.49,.17],flame=[1,.21,.032],cream=[1,.86,.62];
   const meta=world.scene.userData.lights66;
   const seed=n=>{const k=Math.sin(n*17.13+6.29)*3431.016;return k-Math.floor(k)};
   // A separate triangle batch gives the gantries and garages finite emitters.
   const lamps=[],housings=[],matrix=new T.Matrix4(),dummy=new T.Object3D();
   function box(list,x,y,z,w,h,d,angle,color){
     dummy.position.set(x,y,z);dummy.rotation.set(0,-angle,0);dummy.scale.set(w,h,d);dummy.updateMatrix();
     list.push([dummy.matrix.clone(),color]);
   }
   for(const [p,q,main] of meta.stands){
     const [x,y,z]=p,angle=Math.atan2(q[2]-z,q[0]-x);
     pool(q[0],q[2],main?29:26,ice,main?.11:.087);
     // Intermittent screens in the occupied tiers, grouped at actual seats.
     for(let i=0;i<(main?11:6);i++){
       const along=seed(x+i*3)-.5,v=(seed(z+i*6)-.5)*11;
       fans.push([q[0]+v*Math.cos(angle)-along*8*Math.sin(angle),
         q[1]+1.27+v*.46,q[2]+v*Math.sin(angle)+along*8*Math.cos(angle),
         seed(i+x)>.23?ice:cream,.57,3]);
     }
     pool(x,z,main?42:33,cream,main?.051:.037);
     lights.push([x,y,z,ice,2.35,0]);
     box(lamps,x,y,z,.43,.17,2.55,angle,0xe5f4ff);
     box(housings,x,y+.17,z,.53,.17,2.7,angle,0x394453);
   }
   for(let i=4;i<=42;i++){
     const [x,z,h,yaw]=GARAGE_BAYS[i],cs=Math.cos(yaw),sn=Math.sin(yaw);
     const color=i%5===1?cream:ice;
     pool(x-cs*2,-z-sn*2,12,color,.61);
     pool(x-cs*9,-z-sn*9,18,ice,.143);
     lights.push([x-cs*.91,h+3.88,-z-sn*.91,color,1.27,0]);
     if(i%4!==1){
       box(lamps,x-cs*.95,h+5.68,-z-sn*.95,.125,.14,4.42,yaw,i%4?0xbfc7b4:0xffba72);
     }
   }
   // Paddock work lights sit between the two lanes at the pit wall.
   for(let st=410;st<795;st+=32){
     const p=Course.pit.at(st),angle=p.yaw;
     const d=-4.05,[x,y,z]=Ground.onPath(p,d),h=7.4;
     box(housings,x,y+h*.5,z,.137,h,.137,angle,0x777e80);
     box(housings,x,y+h,z,1.43,.26,.63,angle,0x353a3b);
     for(const side of [-1,1]){
       const xx=x+.63*side*Math.cos(angle),zz=z+.63*side*Math.sin(angle);
       lights.push([xx,y+h-.12,zz,ice,3.12,0]);
       box(lamps,xx,y+h-.12,zz,.48,.19,.56,angle,0xe9f6ff);
     }
     pool(x,z,26,ice,.33);
   }
   // Gaps between the floodlit GP complex and the forest are deliberate.
   for(const [start,end,strength] of [[24810,25375,.11],[0,455,.09],[455,950,.034],[2340,2720,.032],[3410,3880,.059]]){
     for(let s=start;s<end;s+=35){
       const p=Course.road.at(s);pool(p.x,-p.z,57,ice,strength);
     }
   }
   for(const [x,y,z,w,yaw,st] of meta.tents){
     const color=seed(st)<.24?[.39,.41,1]:seed(x)>.18?warm:ice;
     pool(x,z,9,color,.84);
     for(let j=-2;j<=2;j++){
       const t=w*j*.201,b=j===0?.235:.12;
       for(const side of [-1,1]){
         const row=side*w*.48;
         fans.push([x+t*Math.cos(yaw)-row*Math.sin(yaw),y-b,z+row*Math.cos(yaw)+t*Math.sin(yaw),
            seed(st)<.24?(j%2?[.12,.49,1]:[1,.095,.02]):color,.84+.43*seed(j+x),1]);
       }
     }
     if(seed(z)<.5)continue;
     const tx=x+Math.cos(yaw)*2.8,tz=z-Math.sin(yaw)*2.8,ground=Ground.heightAt(tx,-tz);
     if(!Number.isFinite(ground)||Math.abs(ground-y+1.89)>1.1)continue;
     pool(tx,tz,9,flame,.83);
     box(housings,tx,ground+.17,tz,.48,.42,.48,yaw,0x312c24);
     fans.push([tx,ground+.52,tz,flame,2.79,2],[tx+.074,ground+.46,tz,cream,.76,2]);
   }
   // Place phone screens and camp lights on actual spectators and parked
   // campers, even when tents on the same hillside failed the slope check.
   for(const o of world.scene.children){
     const van=/^camper\d/.test(o.name);
     if(!o.isInstancedMesh||(!van&&!/^fan\d/.test(o.name)))continue;
     for(let i=0;i<o.count;i++){
       o.getMatrixAt(i,matrix);const e=matrix.elements,x=e[12],y=e[13],z=e[14];
       const busy=x>3700&&z< -3350&&z> -4620;
       if(seed(x+z)>(van?(busy?.88:.48):(busy?.19:.069)))continue;
       const c=van?(seed(z)>.25?warm:cream):(seed(y+z)>.21?ice:warm);
       if(van){
         const tx=x+e[0]*1.22,tz=z+e[2]*1.22;
         pool(tx,tz,11,c,.22);
         for(let j=-1;j<=1;j++)fans.push([tx+e[8]*j*.66,y+1.66,tz+e[10]*j*.66,c,1.34,1]);
       }else{
         fans.push([x+e[8]*.24,y+1.54+seed(x)*.49,z+e[10]*.24,c,.65+seed(y)*.37,3]);
         if(seed(x)>.77)pool(x,z,9,seed(z)>.35?warm:ice,.23);
       }
     }
   }
   // Warm task lighting inside the surveyed marshal booths.
   for(const [s,side,booth] of Course.marshalSites){
     if(!booth)continue;
     const p=Course.road.at(s),d=Course.outsideFixture(s,side,1.9,p.yaw,3.45);
     const [x,y,z]=Ground.onPath(p,d-side*.99,2.15);
     box(lamps,x,y,z,.068,.049,1.69,p.yaw,0xffd486);
     lights.push([x,y,z,cream,1.27,0]);pool(x,z,8,cream,.52);
   }
   for(const [x,y,z] of meta.reflectors)reflectors.push([x,y,z,cream,.67,4]);
   for(const [items,gain] of [[lamps,2.55],[housings,.12]]){
     const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:new T.Color(gain,gain,gain)}),items.length);
     items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c))});
     group.add(batch);
   }
   const map=new T.DataTexture(data,N,N,T.RGBAFormat);
   map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;pools.value=map;
   group.add(emitters(lights),emitters(fans),emitters(reflectors));
   group.userData.counts=[lamps.length,lights.length,fans.length,reflectors.length];
   return group;
 }
 // One draw per emitter family. Depth testing hides bulbs behind scenery.
 function emitters(list){
   const geo=new T.BufferGeometry(),xyz=[],color=[],info=[];
   for(const [x,y,z,c,r,k] of list){xyz.push(x,y,z);color.push(...c);info.push(r,k)}
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('glowTint',new T.Float32BufferAttribute(color,3));
   geo.setAttribute('glowInfo',new T.Float32BufferAttribute(info,2));
   const mat=new T.ShaderMaterial({
     uniforms:{...uniforms,seconds:clock,crowd:crowds},transparent:true,depthWrite:false,
     blending:T.AdditiveBlending,
     vertexShader:`
       attribute vec3 glowTint;attribute vec2 glowInfo;
       uniform vec3 n24Lamp,n24Axis,n24Right;
       uniform float seconds,crowd,n24Brake;
       varying vec3 tint66;
       varying float power66;
       void main(){
         vec4 pos=modelViewMatrix*vec4(position,1.);
         gl_Position=projectionMatrix*pos;
         float z=-pos.z,k=glowInfo.y;
         float strength=1.-smoothstep(190.,440.,z);
         float diameter=glowInfo.x*projectionMatrix[1][1]*395./max(z,.5);
         if(k>.5&&k<3.5){
           strength*=crowd*(1.-smoothstep(105.,238.,z));
           if(k>1.5&&k<2.5)strength*=.95+.21*sin(seconds*12.7+position.x)+.14*sin(seconds*19.1+position.z);
           if(k>2.5)strength*=.21+.76*smoothstep(-.8,.6,sin(seconds*1.42+position.x*14.5));
         }
         if(k>3.5&&k<4.5){
           vec3 d=position-n24Lamp;float f=dot(d,n24Axis);
           float u=abs(dot(d,n24Right)),v=abs(dot(d,cross(n24Right,n24Axis)));
           strength*=2.7*smoothstep(0.,12.,f)*(1.-smoothstep(115.,180.,f))
             *(1.-smoothstep(.07,.42,u/max(f,1.)))*(1.-smoothstep(.034,.136,v/max(f,1.)));
           diameter=min(8.,diameter*1.4);
         }
         if(k>4.5){
           vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
           float facing=dot(eye,normalize(modelMatrix[2].xyz));
           strength=k<5.5?1.-smoothstep(-.75,-.07,facing):
             smoothstep(.25,.76,facing)*(.055+.17*n24Brake);
         }
         tint66=glowTint;
         power66=strength*smoothstep(.1,1.,z)*min(1.,diameter*.65)*(k>4.5?2.85:k<.5?1.62:3.6);
         gl_PointSize=clamp(diameter,k>4.5?4.:k>3.5?6.:8.,k>4.5?126.:90.);
         if(power66<.008)gl_Position=vec4(2.,2.,2.,1.);
       }`,
     fragmentShader:`
       varying vec3 tint66;varying float power66;
       void main(){
         vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);
         float shape=2.8*exp(-r*74.)+.23*exp(-r*12.)+.088*exp(-r*4.);
         gl_FragColor=vec4(tint66*(shape*power66*(1.-smoothstep(.65,1.,r))),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`
   });
   const points=new T.Points(geo,mat);points.name='N24 lights';points.renderOrder=1;
   return points;
 }
 function headlamps(index,driving=false){
   const list=[];
   for(const side of [-1,1])for(const [x,y,z] of optics[index])
     list.push([x*side,y,z,index===4?[.87,.94,1]:index===1?[1,.93,.72]:[1,.82,.35],index===4?.48:index===1?.38:.61,5]);
   if(driving)for(const side of [-1,1])for(const [x,y,z] of rearOptics[index])
     list.push([x*side,y,z,[1,.002,.0003],.93,6]);
   return emitters(list);
 }
 function makeSky(day){
   // Preserve the panorama's clouds and horizon, remove the solar disc.
   const sky=new T.ShaderMaterial({uniforms:{...day.uniforms},vertexShader:day.vertexShader,
     depthWrite:false,side:T.BackSide,
     fragmentShader:`
      uniform float skyGain;uniform sampler2D panorama;
      varying vec3 sight;
      void main(){
        vec3 n=normalize(sight);
        vec2 uv=vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31831+.5);
        vec3 sampleSky=texture2D(panorama,uv).rgb;
        float cloud=1.-smoothstep(.016,.22,sampleSky.b-sampleSky.r);
        float height=max(n.y,0.);
        float horizon=exp(-height*6.5);
        vec3 sky=mix(vec3(.0011,.0021,.0057),vec3(.010,.015,.026),horizon);
        vec2 town=vec2(98.,-127.)-cameraPosition.xz;
        float glow=exp(-length(town)*.00072)*(.36+.64*max(0.,dot(n.xz,town/max(length(town),.01))));
        sky+=vec3(.036,.023,.015)*glow*exp(-height*5.);
        sky*=.79+cloud*.37;
        vec2 grid=n.xz/(.8+height)*490.;
        float seed=fract(sin(dot(floor(grid),vec2(31.71,77.43)))*17841.33);
        float star=step(.996,seed)*exp(-24.*dot(fract(grid)-.5,fract(grid)-.5));
        sky+=vec3(.12,.14,.18)*star*(1.-cloud)*smoothstep(.09,.38,height);
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
   return sky;
 }
 // Camera-independent dual optics. Local X points right, Z points down the beam.
 // Diffuse lighting is evaluated in metres on the real geometry, including
 // Armco, paint, tyre deposits, and the instanced vegetation beyond the verge.
 const projection=`
 uniform sampler2D nightMap;
 uniform vec3 n24Lamp,n24Axis,n24Right;
 uniform float n24Brake;
 varying vec3 n24Position;
 vec3 field66(vec3 p){
   return texture2D(nightMap,vec2(2600.+p.x,1700.-p.z)/8192.).rgb;
 }
 vec3 road66(vec3 p,vec3 albedo,vec3 ambient){
   vec3 d=p-n24Lamp;
   float x=dot(d,n24Right),z=dot(d,n24Axis),h=dot(d,cross(n24Right,n24Axis));
   vec3 local=field66(p);
   vec3 c=min(ambient,albedo*2.6+.17)*vec3(.008,.013,.024)+albedo*vec3(.002,.003,.006);
   c+=(albedo*.78+min(ambient,albedo*1.4+.06)*.22)*local;
   if(z>0.&&z<205.){
     float ax=abs(x);
     // Wide dipped beam with overlapping pools, brighter shoulder and a soft cutoff.
     float v=(h+.018*z)/(.58+.088*z);
     float a=(ax-.64-.072*z)/(.74+.403*z);
     float b=(ax+.64+.072*z)/(.74+.403*z);
     float spread=(exp2(-1.97*a*a)+exp2(-1.97*b*b))*exp2(-v*v*1.28);
     spread*=1.-smoothstep(.22+.021*z,.54+.081*z,h);
     spread*=smoothstep(.02,2.2,z)*(1.-smoothstep(12.,86.,z));
     // The spots overlap in the centre, narrowing the useful width with range.
     float u=(ax-.58)/(.75+.15*z),f=(h+.009*z)/(.35+.067*z);
     float far66=exp2(-1.65*u*u-1.13*f*f)*smoothstep(1.,15.,z)*(1.-smoothstep(42.,194.,z));
     float fringe=exp2(-1.8*pow(ax/(1.65+.68*z),2.)-v*v*.62)*(1.-smoothstep(5.,39.,z));
     vec3 beam=vec3(1.,.96,.845)*(1.07*spread+.38*fringe)+vec3(.89,.969,1.)*far66*2.2;
     // Keep flecks, joints and rolled steel. Suppress sun specular on the tarmac.
     vec3 base=albedo*.82+.18*min(ambient,albedo*1.6+.022);
     c+=base*beam;
   }else if(z< -3.4&&z> -11.){
     vec2 q=vec2((abs(x)-.71)/1.06,(z+4.79)*.6);
     c+=(albedo+.043)*vec3(.51,.002,.0005)*(.089+n24Brake)*exp2(-dot(q,q)*1.7-abs(h+.49)*3.2);
   }
   return c;
 }`;
 const wrapped=new Map();
 function applyMaterial(mat,kind,track=false){
   if(!mat?.isMaterial||mat.isShaderMaterial||wrapped.has(mat))return;
   const before=mat.onBeforeCompile,cache=mat.customProgramCacheKey,code=cache.call(mat);
   if(track){
     // r160 caches programs by key but only one uniform table per material.
     // Invalidate previous programs on a session change to stop a cached
     // night sampler reading a daytime texture on re-entry.
     mat.dispose();
     wrapped.set(mat,{before,cache});
   }
   mat.customProgramCacheKey=()=>code+'-night66-'+kind;
   mat.onBeforeCompile=function(sh,r){
     before.call(this,sh,r);
     Object.assign(sh.uniforms,uniforms);
     const fogTag='#include <fog_vertex>',outTag='#include <opaque_fragment>';
     if(!sh.vertexShader.includes(fogTag)||!sh.fragmentShader.includes(outTag))throw Error('N24 material '+mat.type);
     sh.vertexShader='varying vec3 n24Position;\n'+sh.vertexShader.replace(fogTag,
       fogTag+'\nn24Position=cameraPosition+mvPosition.xyz*mat3(viewMatrix);');
     let body='outgoingLight=road66(n24Position,diffuseColor.rgb,outgoingLight);';
     if(kind==='car'||kind==='rear'||kind==='stop'||kind==='interior'){
       body=`vec3 fill66=field66(n24Position);
       vec3 tint66=vec3(.096,.127,.168)+fill66*.84;
       outgoingLight=(min(outgoingLight,vec3(1.75))*.64+diffuseColor.rgb*.43)*tint66;`;
       if(kind==='rear'){
         // Leave the donor lens masks intact. Running and brake intensities
         // remain separate, including on the continuous 911 strip.
         sh.fragmentShader=sh.fragmentShader.replace(/\*brakeLight\s*;/g,'*(.65+brakeLight*3.6);');
         body+='outgoingLight+=totalEmissiveRadiance;';
       }
       if(kind==='stop')body+='outgoingLight+=totalEmissiveRadiance;';
       if(kind==='interior')body+='outgoingLight*=.46;';
     }else if(kind==='signal')body+='outgoingLight+=totalEmissiveRadiance;';
     else if(kind==='led')body='outgoingLight=diffuseColor.rgb*2.4;';
     else if(kind==='rail'){
       // Reintroduce the folded profile when light hits at grazing incidence.
       body+=`float wave66=cos(37.51*panel.y)*(1.-smoothstep(.046,.13,fwidth(panel.y)));
       outgoingLight*=clamp((.49-.21*wave66+.24*rim)*fastening,.19,1.06);`;
     }else if(kind==='windows'){
       // Only illuminate the tinted panes in the facade atlas, leaving the
       // mullions, frame and signage in silhouette. Group adjacent windows.
       body+=`float glaze66=smoothstep(.018,.064,diffuseColor.b-diffuseColor.r)*(1.-smoothstep(.23,.47,diffuseColor.r));
       vec2 room66=floor(vMapUv*vec2(4.,1.));
       float roomLight=fract(sin(dot(room66,vec2(15.7,91.13)))*3308.);
       vec3 cast66=mix(vec3(1.,.62,.29),vec3(.69,.86,1.),smoothstep(.62,.71,roomLight));
       outgoingLight+=cast66*glaze66*step(.43,roomLight)*(.061+.36*roomLight);`;
     }else if(kind==='dust'){
        body='outgoingLight=road66(n24Position,diffuseColor.rgb*.72,outgoingLight*.72);';
      }else if(kind==='tree'){
       body='outgoingLight=road66(n24Position,diffuseColor.rgb*.56,outgoingLight*.27);';
     }
     if(sh.uniforms.sunRoad){
       sh.fragmentShader=sh.fragmentShader.replace(/float backlit=pow[^;]+;/,'float backlit=0.;');
     }
     if(sh.uniforms.footprint){
       // Retain a contact shadow under the car in the pit floodlights.
       body+=`if(halfWheelbase>0.){
         vec2 q=n24Position.xz-footprint.xy;
         vec2 dq=abs(vec2(dot(q,footprint.zw),dot(q,vec2(-footprint.w,footprint.z))));
         outgoingLight*=.14+.86*smoothstep(.0,.73,length(max(dq-vec2(.91,halfWheelbase+.46),0.)));
       }`;
     }
     sh.fragmentShader=projection+'\n'+sh.fragmentShader.replace(outTag,'{'+body+'}\n'+outTag);
   };
   mat.needsUpdate=true;
 }
 function setWorld(enabled){
   if(!nightSky){
     daySky=world.sky.material;nightSky=makeSky(daySky);
     dayEnv=world.scene.environment;
     moon=world.sun;street=[moon.intensity,moon.color.clone()];
     fixtures=buildLights();
   }
   world.sky.material=enabled?nightSky:daySky;
   world.scene.environment=enabled?null:dayEnv;
   world.scene.userData.onShrub66=enabled?m=>applyMaterial(m,'track',true):null;
   if(enabled){
     moon.intensity=.71;moon.color.set(0xb3ccff);
     world.scene.traverse(o=>{
       if((!o.isMesh&&!o.isLine)||!o.material||o===world.sky)return;
       for(const m of Array.isArray(o.material)?o.material:[o.material]){
         if(o.userData.dust67){applyMaterial(m,'dust',true);continue}
         if(m.isMeshBasicMaterial&&!m.toneMapped&&!o.name.startsWith('pitLED'))continue;
         const kind=o.name.startsWith('pitLED')?'led':o.name.startsWith('rail|')?'rail':
           o.name.startsWith('forest')?'tree':o.userData.city&&m.map?'windows':
           m.emissive?.getHex()===0x18774b?'signal':'track';
         applyMaterial(m,kind,true);
       }
     });
     world.scene.add(fixtures);
   }else{
     moon.intensity=street[0];moon.color.copy(street[1]);
     fixtures.removeFromParent();
     for(const [m,{before,cache}] of wrapped){
       m.dispose();m.onBeforeCompile=before;m.customProgramCacheKey=cache;m.needsUpdate=true;
     }
     wrapped.clear();
   }
 }
 function prepare(){
   if(halo)halo.removeFromParent();
   if(active!==selectedNight){setWorld(selectedNight);active=selectedNight}
   if(!active)return;
   const owned=raceCar.userData.instanceMaterials,unique=new Set(owned),copies=new Map();
   raceCar.traverse(o=>{
     if(!o.isMesh||!o.material.isMaterial||o.material.blending===T.AdditiveBlending)return;
     const src=o.material;
     if(copies.has(src)){o.material=copies.get(src);return;}
     if(!unique.has(src)){
       const key=src.customProgramCacheKey();
       o.material=src.clone();o.material.customProgramCacheKey=()=>key;
       o.material.onBeforeCompile=src.onBeforeCompile;
       owned.push(o.material);
     }
     copies.set(src,o.material);
     applyMaterial(o.material,o.userData.centerStop?'stop':o.userData.brakeLens?'rear':o.userData.mbLamp?'signal':'car');
   });
   inside.traverse(o=>{if(o.material?.isMeshStandardMaterial)applyMaterial(o.material,'interior')});
   if(!halo||halo.userData.index!==selected){
     if(halo){halo.geometry.dispose();halo.material.dispose()}
     halo=headlamps(selected,true);halo.userData.index=selected;
   }
   raceCar.add(halo);
 }
 const beamRotation=new T.Euler(),unit=new T.Quaternion();
 function aim(pos,car,grade,bank){
   // Attenuate fast suspension transients, not the actual heading or road grade.
   unit.setFromEuler(beamRotation.set(grade-.57*car.pitch,-car.yaw,bank+.68*car.roll,'YXZ'));
   axis.value.set(0,0,-1).applyQuaternion(unit);
   right.value.set(1,0,0).applyQuaternion(unit);
   const origin=optics[selected][0];
   lamp.value.set(0,origin[1],origin[2]).applyQuaternion(raceCar.quaternion).add(pos);
   braking.value=raceCar.userData.brakeLight.value;
   clock.value=performance.now()*.001;
   crowds.value=gfxSettings.crowdDetail?1:0;
 }
 return {install,preview,prepare,aim,resetDay(){selectedNight=false;save('time-of-day','day');preview()},get lightMapBytes(){return pools.value?N*N*4:0},get active(){return active}};
})();

const ui={tab:'controls',lapFilter:'all',lapMode:'all'};
// Classic uses the original HUD. Recreate the PRO instruments only on demand.
function syncTyrePanel67(){
  const panel=$('tyreHUD');
  if(!isPro()){
    panel?.remove();
    wheelMeters=[];
    return;
  }
  if(!panel)mountTyrePanel67();
  $('tyreHUD').hidden=getPref('tyre-display',true)===false;
}

let pendingClassic67=false;
function defaultAids67(pro){
  return pro?{tc:1,esc:1,abs:1,bc:1,bias:55}:{tc:2,esc:3,abs:2,bc:1,bias:55};
}

// Use explicit values, since removing a key can bring back a legacy preference.
// Saved setups, lap records, the selected car and rewards have separate lifetimes.
function restoreDefaults67(page){
  const all=page==='all',reset=id=>all||page===id;
  const rules=all?['p57','pro64']:[RULE];
  if(reset('controls')){
    keys.clear();listening=null;
    binds=JSON.parse(JSON.stringify(DEFAULT_BINDS));save('binds',binds);
    Driver.reset(false);Gamepad67.reset();
    auto=true;save('auto',auto);
    if(a)a.manualHold=0;
  }
  if(reset('assists')){
    for(const rule of rules){
      for(const [key,value] of Object.entries(defaultAids67(rule==='pro64')))
        save((rule==='pro64'?'pro64.':'')+key,value);
    }
    loadDriverAids();
  }
  if(reset('view')){
    Driver.reset(true);
    camMode=0;save('camera',camMode);focusedCamera=false;applyLook();
    seatByCar.forEach((seat,i)=>{
      if(!all&&i!==selected)return;
      for(const [key,,,,initial] of viewSettings){
        seat[key]=initial;save('seat-'+i+'-'+key,initial);
      }
    });
  }
  if(reset('laps')){
    for(const rule of rules){
      save('compare-lap-'+rule,'auto');save('sector-reference-laps-'+rule,[]);
    }
    ui.lapMode=ui.lapFilter='all';ui.codeNotice='';ui.codesOpen=false;
    compareLapId='auto';sectorScope.clear();repairComparison();saveComparison67();
  }
  if(reset('audio')){
    lobbyMusic.level=.45;save('music-volume',.45);
    audioFX.level=.45;save('volume',.45);
  }
  if(reset('hud')){
    if(all||isPro())save('tyre-display',true);
    for(const key of ['shift-lights','map-full','map-ahead'])save(key,true);
    save('ui-scale',100);lang='zh';save('lang',lang);applyHudPrefs();
  }
  if(all){
    startMode='flying';save('start-mode',startMode);
    Night.resetDay();
  }
  if(reset('sim')){
    // Never move an active lap between the two timing databases.
    pendingClassic67=phase!=='garage'&&isPro();
    if(phase==='garage'&&isPro())switchRule('p57');
    else save('physics-mode','p57');
  }
  if(reset('gfx')){
    exposureStep=0;save('track-EV',0);
    rearVideo=glassEnabled=localReflections=true;
    for(const key of ['rear-video','cabin-film','local-reflection'])save(key,true);
    resetPacing();gfxSettings={...GFX_PRESETS.high};saveGfxSettings();
  }else if(reset('hud')||reset('view'))size();
  PitControl.syncDefaults(reset('view'),reset('assists'),reset('hud'));
  applyLang();
  $('pane').scrollTop=0;
  if(phase==='pause'&&(reset('gfx')||reset('view')))renderDrive(0);
}

function askDefaults67(page){
  const all=page==='all';
  const label=all?'':L(...TABS.find(t=>t[0]===page)[1]);
  const title=all?L('恢复全部设置？','Reset all settings?'):L('恢复「'+label+'」默认值？','Reset '+label+'?');
  const info={
    all:L('恢复所有设置，包括两种物理的驾驶辅助、按键、各车视角、画面与声音。默认使用中文、经典物理、白天和飞驰起步。保留当前选车、所有车辆调校、圈速和解锁进度。',
      'Reset settings for both modes and all cars, including controls, views, graphics and sound. Defaults to Chinese, Classic, daytime and a flying start. Keeps your car selection, setups, laps and unlocks.'),
    sim:L('仅将物理模拟切换到经典模式。保留所有车辆调校和圈速。','Return to Classic physics. All setups and lap records are kept.'),
    controls:L('恢复键盘和手柄键位、手柄响应、震动及自动换挡。','Reset keyboard and gamepad bindings, controller response, rumble and automatic shifting.'),
    assists:L('恢复当前物理模式的电控等级和制动力分配。','Reset driving aids and brake bias for this physics mode.'),
    view:L('恢复后追视角、镜头动态和当前车辆的座椅设置。','Reset the chase camera, camera motion and the seat for this car.'),
    hud:L('恢复界面显示、100% 缩放和中文。','Restore HUD visibility, 100% interface scale and Chinese language.'),
    laps:L('恢复两种物理共用的圈速筛选、自动比较圈和分段比较范围。保留本地和导入的圈速。','Reset shared lap filters and comparison references. All recorded and imported laps are kept.'),
    gfx:L('恢复高画质预设、默认曝光和车内显示选项。','Restore the High preset, default exposure and cockpit display options.'),
    audio:L('将音乐和音效音量恢复到 45%。','Restore music and effects volumes to 45%.')
  };
  let detail=info[page];
  if(phase!=='garage'&&(all||page==='sim'))detail+=L(' 本次行驶的物理和时段保持不变，回到大厅后切换。',' Physics and time of day change when you return to the garage.');
  prompt67({title,detail,ok:L('恢复默认值','Reset'),apply:()=>restoreDefaults67(page)});
}

function renderTabs(){
  const box=$('tabs');box.textContent='';
  box.append(el('div',{class:'mark'},el('span',{id:'tabIcon'}),el('span',null,el('b',{text:'RINGKO'}),el('em',{text:'GREEN HELL'}))));
  $('tabIcon').innerHTML=iconSVG(40);
  for(const [id,names] of TABS){const i=TABS.findIndex(x=>x[0]===id);box.append(el('button',{class:id===ui.tab?'on':'',onclick:()=>{ui.tab=id;renderTabs();renderPane();$('pane').scrollTop=0}},el('i',{text:'0'+(i+1)}),L(names[0],names[1])))}
  box.append(el('button',{id:'resetAll67',onclick:()=>askDefaults67('all')},el('i',{'aria-hidden':'true',text:'↺'}),L('恢复全部设置','Reset all settings')),
    el('button',{id:'returnSettings',onclick:()=>closeOverlay('settings')},el('i',{text:'Esc'}),L('返回','Back')),
    el('div',{class:'foot'},L('设置自动保存至本机','Saved on this device'),el('br'),L('调校在下次出车生效','Setup applies next start')));
}
const seg=(items,current,onPick)=>el('span',{class:'seg'},items.map(([v,label])=>el('button',{class:v===current?'on':'',onclick:()=>onPick(v)},el('span',{text:label}))));
const slider=(min,max,value,onInput,step=1)=>{const s=el('input',{type:'range',min,max,step,value});const paintv=()=>s.style.setProperty('--p',((s.value-min)/(max-min)*100).toFixed(1)+'%');s.addEventListener('input',()=>{paintv();onInput(Number(s.value))});paintv();return s};
const setrow=(label,...ctl)=>el('div',{class:'setrow'},el('span',{text:label}),...ctl);
function renderPane(){
  if(ui.tab!=='controls')listening=null;
  const pane=$('pane');pane.textContent='';pane.classList.toggle('gfx-pane',ui.tab==='gfx');pane.classList.toggle('sim-pane',ui.tab==='sim');const tab=TABS.find(x=>x[0]===ui.tab);
  pane.append(el('div',{class:'bignum',text:'0'+(TABS.indexOf(tab)+1)}),el('h2',{text:L(tab[1][0],tab[1][1])}));
  ({sim:physicsPane,controls:paneControls,assists:paneAssists,view:paneView,hud:paneHud,laps:paneLaps,gfx:paneGfx,audio:paneAudio})[ui.tab](pane);
  const resetText=ui.tab==='sim'?(pendingClassic67?L('回大厅后切换至经典','Classic on garage return'):L('恢复经典物理','Use Classic physics')):L('恢复本页默认值','Reset this page');
  pane.append(el('button',{id:'resetPage67',onclick:()=>askDefaults67(ui.tab)},el('i',{'aria-hidden':'true',text:'↺'}),resetText));
  if(ui.tab==='sim'&&(!isPro()||pendingClassic67))$('resetPage67').disabled=true;
  const ev=el('div',{class:'elev'});ev.innerHTML=elevSVG(860,130,'#0B0D0C',.6,'#ECE6DA',.2);pane.append(ev);
}
function paneControls(p){
  const options=el('div',{class:'controllerOptions'});
  Driver.options(options,false);
  const table=el('table',{class:'bind controls67'},el('tr',null,
    el('th',{text:L('操作','Action')}),el('th',{text:L('键盘','Keyboard')}),
    el('th',null,L('手柄','Gamepad'))));
  for(const [id,names] of ACTIONS){
    const cell=el('td',{class:'k'});
    for(const [bid,slot] of bindSlots(id)){
      const active=listening&&listening[0]===bid&&listening[1]===slot;
      cell.append(el('button',{class:'key'+(active?' listen':''),text:active?L('按下新按键…','Press a key…'):keyName(binds[bid][slot]),
        onclick:()=>{listening=[bid,slot];renderPane()},oncontextmenu:e=>{e.preventDefault();setBind(bid,slot,'')}}));
    }
    table.append(el('tr',null,el('td',{text:L(...names)}),cell,el('td',{class:'pad'},Gamepad67.bindButton(id))));
  }
  table.rows[0].cells[2].append(Gamepad67.attach(table));
  const reset=(zh,en,id,fn)=>el('button',{id,class:'btn ghost small',onclick:()=>{
    listening=null;fn();renderPane();
  }},el('span',{text:L(zh,en)}));
  p.append(options,el('p',{class:'bindTip',text:L('点击键位后按键或推动摇杆，也可从列表选择。右键清空，Esc 取消。','Select a binding, then press a key, move a stick or choose from the list. Right-click to clear. Esc cancels.')}),
    table,el('div',{class:'actions bindActions'},
      reset('恢复键盘键位','Reset keyboard','resetKeys',()=>{binds=JSON.parse(JSON.stringify(DEFAULT_BINDS));save('binds',binds)}),
      reset('恢复手柄键位','Reset gamepad','resetPad',Gamepad67.reset),
      el('span',{text:L('保留键  /  F1、F3、F4、F11','Reserved  /  F1, F3, F4, F11')})));
}

const assist={tc:2,abs:2,bc:1,esc:3,bias:55};
const ASSISTS=[['esc',['车身稳定与转向辅助','Stability & steering assist'],0,3],['tc',['TC · 牵引力控制','TC · traction control'],0,3],['abs',['ABS · 防抱死','ABS · anti-lock'],0,3],['bc',['BC · 制动稳定辅助','BC · brake stability'],0,2]];
function aidKey(k){return isPro()?'pro64.'+k:k}
function loadDriverAids(){
 const initial=defaultAids67(isPro());
 for(const [key,,min,max] of ASSISTS){
   const raw=Number(getPref(aidKey(key),initial[key]));
   assist[key]=Number.isFinite(raw)?clamp(Math.round(raw),min,max):initial[key];
 }
 const raw=Number(getPref(aidKey('bias'),initial.bias));assist.bias=Number.isFinite(raw)?clamp(Math.round(raw),48,66):initial.bias;
}
loadDriverAids();
function paneAssists(p){
  p.append(el('p',{class:'desc',text:L('v'+VERSION+' · 转角由输入和车速决定。稳定辅助限制横摆，TC 控制后轮空转。3 级更稳，1 级允许更多滑动。高速大幅变向可能失控。','v'+VERSION+' · Steering follows input and speed. Stability limits yaw and TC limits wheelspin. Use 3 for more support or 1 for more slip. Hard reversals at speed can cause a spin.')}));
  for(const [key,names,min,max] of ASSISTS)p.append(setrow(L(names[0],names[1]),seg(Array.from({length:max-min+1},(_,i)=>[min+i,min+i===0?L('关闭','Off'):L(min+i+' 级','Level '+min+i)]),assist[key],v=>{assist[key]=v;save(aidKey(key),v);renderPane()})));
  const out=el('em',{text:assist.bias+'%'});
  p.append(setrow(L('前轮制动力占比','Front brake bias'),slider(48,66,assist.bias,v=>{assist.bias=v;save(aidKey('bias'),v);out.textContent=v+'%'}),out));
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
function paneHud(p){if(isPro())p.append(toggle(L('轮胎状态','Tyre status'),'tyre-display',true));
  p.append(toggle(L('全程地图','Full map'),'map-full',true),toggle(L('前方小地图','Ahead mini-map'),'map-ahead',true),toggle(L('换挡提示灯','Shift lights'),'shift-lights',true));
  const out=el('em',{text:clamp(Number(getPref('ui-scale',100))||100,80,120)+'%'});
  p.append(setrow(L('界面缩放','Interface scale'),slider(80,120,clamp(Number(getPref('ui-scale',100))||100,80,120),v=>{save('ui-scale',v);out.textContent=v+'%';size()}),out));
  p.append(setrow(L('语言','Language'),seg([['zh','中文'],['en','English']],lang,setLang)));
  p.append(setrow(L('计时段颜色','Sector colours'),el('span',{class:'pill',style:'border-color:var(--purple);color:var(--purple)'},el('span',{text:L('紫 · 刷新比较范围的最快分段','Purple · fastest of the comparison range')})),el('span',{class:'pill',style:'border-color:var(--green);color:var(--green)'},el('span',{text:L('绿 · 快于或持平于比较圈','Green · faster than or level with the reference lap')})),el('span',{class:'pill',style:'border-color:var(--yellow);color:var(--yellow)'},el('span',{text:L('黄 · 慢于比较圈','Yellow · slower than reference')}))));
}
function applyHudPrefs(){syncTyrePanel67();shiftLights=getPref('shift-lights',true)!==false;$('mapFullBox').hidden=getPref('map-full',true)===false;$('mapAheadBox').hidden=getPref('map-ahead',true)===false}
const stamp=ms=>{const d=new Date(ms);return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function lapCodePanel(availableLaps,pending){
  const card=el('section',{class:'lap-code-card','aria-labelledby':'lap-code-heading'});
  const status=el('p',{class:'desc lap-code-status',role:'status',text:pending||''});
  const button=(zh,en,fn)=>el('button',{type:'button',class:'btn ghost small',onclick:fn},el('span',{text:L(zh,en)}));
  const ready=availableLaps.filter(l=>!l.imported).map(lap=>({lap,code:encodeLapCode(lap)})).filter(x=>x.code)
    .sort((a,b)=>Number(b.lap.valid)-Number(a.lap.valid)||a.lap.time-b.lap.time||(b.lap.at||0)-(a.lap.at||0));
  const select=el('select',{id:'lap-code-source',class:'lap-compare'},...ready.map(({lap},i)=>
    el('option',{value:i,text:[modeName67(lap.physics),'#'+lap.car,fmt(lap.time),lapType(lap),lap.at?stamp(lap.at):''].filter(Boolean).join(' · ')})));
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
      if(ui.lapMode!=='all'&&ui.lapMode!==lap.physics)ui.lapMode='all';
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
  card.append(el('h3',{id:'lap-code-heading',text:L('圈速码 · 好友比较','Lap codes · Compare with friends')}),
    el('p',{class:'desc',text:L('离线分享车号、昼夜、圈速状态和九段成绩，不含账号。旧记录未保存时段时显示横线。导入圈可用于比较，但不计个人最佳，成绩不验真。','Share car, day or night, lap status, time and nine sectors offline. A dash means the session was not recorded. Imports are unverified and can be used for comparisons, but do not count as personal bests.')}),
    el('label',{for:'lap-code-source',text:L('分享我跑的圈','Share a lap I drove')}),
    el('div',{class:'lap-code-row'},select,copy),outgoing,
    el('div',{class:'lap-code-row'},incoming,button('导入圈速码','Import lap code',apply)),status);
  decoratePicker67(select,()=>ready[select.value]?.lap.physics);
  changeCode();
  return card;
}
// The table stays a native table so the existing controls and keyboard
// navigation keep working. Backgrounds belong to the row, not the glyphs.
function lapIcon67(night){
  const known=typeof night==='boolean';
  const title=known?(night?L('黑夜','Night'):L('白天','Day')):L('未记录时段','Session not recorded');
  const icon=el('span',{class:'lapTimeOfDay',role:'img','aria-label':title,title});
  if(!known){icon.textContent='—';return icon}
  const path=night?'<path fill="#fff" d="M10.237 1.930A7.4 7.4 0 1 0 17.596 12.449A6.445 6.445 0 1 1 10.237 1.930Z"/>':
    '<circle cx="10" cy="10" r="6.3" fill="none" stroke="#fff" stroke-width="2.1"/><circle cx="10" cy="10" r="2.7" fill="#fff"/>';
  icon.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true">'+path+'</svg>';
  return icon;
}

function styleLap67(row,lap,best){
  const [when,,time,gap,segments,,scope,mode]=row.cells;
  row.classList.add(lap.valid?'valid':'practice');
  if(lap.reason==='off'||lap.reason==='off-rewind')row.classList.add('off');
  if(lap.reason==='rewind'||lap.reason==='off-rewind'){
    row.classList.add('rew');
    const watermark=el('i',{class:'lapRewind','aria-hidden':'true'});
    watermark.innerHTML='<svg viewBox="0 0 34 15"><path d="M17 0v15L0 7.5zM34 0v15L17 7.5z" fill="#fff"/></svg>';
    segments.append(watermark);
  }
  if(lap.imported)when.textContent=L('导入圈','Imported');
  if(best)time.append(el('small',{class:'lapPB',text:'PB',title:L('本车个人最佳','Personal best for this car')}));
  if(gap.textContent.length>8)gap.classList.add('longGap');
  if(time.firstChild.textContent.length>9)time.classList.add('longTime');
  scope.className='lapScope';
  row.dataset.physics=lap.physics;
  const remove=el('span',{class:'del'},mode.firstChild);
  scope.append(remove,lapIcon67(lap.night));
  mode.className='lapMode';
  if(lap.physics==='pro64')mode.append(proBadge67());
}

function paneLaps(p){
  hydrateLapIds();repairComparison();
  const availableLaps=visibleLaps();
  const compareOptions=availableLaps.sort((a,b)=>(b.at||0)-(a.at||0)).map(l=>{
    const state=(l.imported?L('导入 · ','Imported · '):'')+lapType(l);
    return el('option',{value:lapKey67(l),text:[modeName67(l.physics),('#'+l.car),fmt(l.time),state,l.at?stamp(l.at):l.imported?'':L('旧记录','Earlier')].filter(Boolean).join(' · ')});
  });
  const compareSelect=el('select',{class:'lap-compare','aria-label':L('HUD 比较圈','HUD reference lap')},
    el('option',{value:'auto',text:L('自动 · 范围内最佳圈速','Auto · fastest lap in range')}),
    ...compareOptions);
  compareSelect.value=manualReference?lapKey67(manualReference):'auto';
  compareSelect.addEventListener('change',()=>{setCompareLapId(compareSelect.value);renderPane();if(a&&phase!=='boot')updateHud()});
  const compareRow=setrow(L('HUD 比较圈','HUD reference'),compareSelect);
  decoratePicker67(compareSelect,()=>manualReference?.physics);
  const scopeCount=el('output',{'aria-live':'polite'});
  const rowByLap=new Map();
  function updateScopeDisplay(){
    const count=availableLaps.filter(l=>sectorScope.has(lapKey67(l))).length;
    scopeCount.textContent=count?
      L('已选 '+count+' 圈','Selected laps: '+count):
      L('未勾选 · 使用本场有效圈','No selection · use valid laps from this session');
    const reference=manualReference||pickedReference;
    for(const [lap,row] of rowByLap)row.classList.toggle('compare',lap===reference);
  }
  const scopeRow=setrow(L('历史最佳分段比较范围','Historical sector comparison range'),scopeCount);
  const list=availableLaps.filter(l=>(ui.lapFilter==='all'||l.car===ui.lapFilter)&&(ui.lapMode==='all'||l.physics===ui.lapMode));
  const stats=lapStats67(list);
  const bar=el('div',{class:'toolbar'},seg([['all',L('全部','All')],...CARS.filter(c=>carVisible(c.no)).map(c=>[c.no,'#'+c.no]),...(availableLaps.some(l=>l.car==='99')?[['99',L('#99 旧记录','#99 archive')]]:[])],ui.lapFilter,v=>{ui.lapFilter=v;renderPane()}),historyFilter67(),el('span',{class:'grow'}),el('button',{class:'btn ghost small',onclick:exportLaps},el('span',{text:L('导出 JSON','Export JSON')})),el('button',{class:'btn danger small',onclick:()=>clearVisible67(list)},el('span',{text:L('清空列表','Clear list')})));
  const tb=el('table',{class:'laps'},el('tr',null,el('th',{text:L('时间','Time')}),el('th',{text:L('车辆','Car')}),el('th',{text:L('圈速','Lap')}),el('th',{text:L('与最佳差','Gap to best'),title:L('同物理模式、同时段的所有车辆中，个人最快有效圈为基准。','Fastest personal valid lap across all cars in the same physics mode and time of day.')}),el('th',{text:L('计时段','Sectors')}),el('th',{text:L('状态','Status')}),el('th',{text:L('纳入范围','In range')}),el('th',{'aria-label':L('模式','Mode')})));
  if(!list.length)tb.append(el('tr',null,el('td',{class:'empty',colspan:8,text:L('还没有圈速记录。','No laps recorded yet.')})));
  const gapBests=gapBests68(availableLaps),byCar=new Map();
  for(const mode of modes67)for(const car of CARS){
    const valid=lapStore67[mode].own.filter(l=>l.car===car.no&&l.valid);
    const ref=valid.reduce((m,l)=>!m||l.time<m.time?l:m,null);
    byCar.set(mode+':'+car.no,{ref,sectors:sectorMinimum(valid)});
  }
  for(const l of list){
    const {ref,sectors:sb}=byCar.get(l.physics+':'+l.car)||{ref:null,sectors:[]};
    const isBest=ref===l,benchmark=gapBests.get(gapGroup68(l));
    const gap=benchmark===undefined||(!l.imported&&l.valid&&l.time===benchmark)?null:l.time-benchmark;
    const mini=el('span',{class:'mini'});for(let i=0;i<9;i++){const t=sectorTime(l.splits,i,l.time),r=ref?sectorTime(ref.splits,i,ref.time):undefined;mini.append(el('i',{style:'background:'+(t===undefined?'var(--grey)':l.valid&&sb[i]!==undefined&&t<=sb[i]?'var(--purple)':r===undefined||t<=r?'var(--green)':'var(--yellow)')}))}
    const state=el('span',{class:'lapTag',text:lapType(l)});
    const sectors=el('details',{class:'lap-splits'},el('summary',{'aria-label':L('展开九段成绩','Show nine sector times')},mini),
      el('div',{class:'lap-split-values num'},Array.from({length:LAP_CODE_N},(_,i)=>
        el('span',{text:'S'+(i+1)+'  '+fmt(sectorTime(l.splits,i,l.time))+
          (Number.isFinite(l.speeds?.[i])?' · '+l.speeds[i]+' km/h':'')}))));
    const included=el('input',{type:'checkbox',class:'lap-scope','aria-label':L('纳入比较范围','Include in comparison range')+' · #'+l.car+' '+fmt(l.time)});
    included.checked=sectorScope.has(lapKey67(l));
    included.disabled=manualReference===l;
    if(included.disabled)included.title=L('当前比较圈已自动纳入范围','The selected reference is always included in the range');
    included.addEventListener('change',()=>{
      setSectorScope(lapKey67(l),included.checked);
      updateScopeDisplay();
      if(a&&phase!=='boot')updateHud();
    });
    const trow=el('tr',{class:'lapRow'+(isBest?' best':'')},
      el('td',{text:l.imported?'—':l.at?stamp(l.at):L('旧记录','Earlier')}),el('td',{text:'#'+l.car}),el('td',{class:'num',text:fmt(l.time)}),
      el('td',{class:'num',text:gap===null?'—':signed(gap)}),el('td',null,sectors),el('td',null,state),el('td',null,included),
      el('td',{class:'del'},el('button',{type:'button',text:'×','aria-label':L('删除圈速','Delete lap')+' #'+l.car+' '+fmt(l.time),
        onclick:()=>delete67(L('删除这条圈速？','Delete this lap?'),modeName67(l.physics)+' · '+(l.imported?L('导入 · ','Imported · '):'')+'#'+l.car+'   /   '+fmt(l.time)+'   /   '+lapType(l),()=>{
          if(!removeRows67([l]))return L('无法保存，请检查本地存储。','Could not save. Check storage.');
          renderPane();hydrateChoice();
        })})));
    styleLap67(trow,l,isBest);rowByLap.set(l,trow);tb.append(trow);
  }
  updateScopeDisplay();
  const codes=el('details',{class:'lapShare'},el('summary',{text:L('圈速码 · 分享与导入','Share / import codes')}),lapCodePanel(availableLaps,ui.codeNotice));
  codes.open=!!ui.codeNotice||!!ui.codesOpen;
  codes.addEventListener('toggle',()=>{if(codes.isConnected)ui.codesOpen=codes.open});
  p.append(stats,el('div',{class:'lapReferences'},compareRow,scopeRow),el('p',{class:'desc compare-note',text:L(
    '在下表勾选用于判定紫色分段的历史圈。手动比较圈会自动纳入，练习圈也可选。未勾选时自动比较使用本场有效圈。','Select laps for purple sectors. Your HUD reference is always included. Practice laps are eligible. Leave all unchecked to use valid laps from this session.')}),bar,codes,tb);
  ui.codeNotice='';
}
function exportLaps(){const blob=new Blob([JSON.stringify({game:'Ringko: Green Hell',version:VERSION,physics:'mixed',exported:new Date().toISOString(),laps:visibleLaps()},null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),a=el('a',{href:u,download:'ringko-laps-all.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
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
  for(const [id,names] of ACTIONS)tb.append(el('tr',null,el('td',{text:L(names[0],names[1])}),el('td',{class:'k',text:bindSlots(id).map(([bid,slot])=>keyName(binds[bid][slot])).filter(k=>k!=='＋').join('  ')}),el('td',{class:'pad',text:Gamepad67.describe(id)})));
  b.append(el('h3',{text:L('物理模拟','Physics')}),
    el('p',{text:L('在大厅切换经典和 PRO。两种物理可互选比较圈、分段和圈速码，个人最佳分别统计。','Choose Classic or PRO in the garage. Compare laps, sectors and codes across both modes. Personal bests stay separate.')}),
    el('p',{text:L('PRO 下按 F4 管理本车调校，重新出车时生效。调校码包含起始胎温、胎压与底盘设置，导入时新建一份。轮胎颜色表示胎面温度，填充高度表示剩余状态。轮胎面板仅在 PRO 模式显示。电控框内的色块从左向右填充，介入越强，面积越大、颜色越偏红。','Press F4 to manage PRO setups for this car. Changes apply on the next start. Importing a code creates a copy with tyre start, pressures and chassis settings. Tyre colour shows tread temperature, fill height shows remaining life. The tyre display is exclusive to PRO. Each assist tile fills from left to right and turns red as intervention increases.')}),
    el('h3',{text:L('进站服务','Pit service')}),
    el('p',{text:L('进出站引导段由玩家驾驶。越过入口限速线后自动调整至 59 km/h，进站途中或停稳后均可确认换上四条冷胎。越过出口限速线即交还控制。大厅选择维修区起步时仍由玩家驾驶。','Drive the approach and exit lanes yourself. At the first speed limit line the car takes over and targets 59 km/h. Confirm during the approach to your box or after stopping to fit four cold tyres. Take control at the end of the limit. Garage pit starts stay manual.')}),
    el('h3',{text:L('圈速规则','Lap rules')}),
    el('p',{text:L('沥青、路肩、水泥网格、绿色和米色缓冲带都算有效路面。','Asphalt, kerbs, concrete grids and the green and beige run-off strips all count as valid surfaces.')}),
    el('p',{text:L('四轮同时落在草地或砂石上，这一圈立刻变成练习圈：可以继续跑完、照常显示圈速和分段，但不计入个人最佳。用过回溯或“扶正并回到路面”的圈，同样记为练习圈。','The lap becomes a practice lap once all four wheels are on grass or gravel: you can finish it and still see the time and sectors, but it does not count for the personal best. A lap that used rewind or recover to track is a practice lap as well.')}),
    el('p',{text:L('计时线在 BMW 桥前的方格处。进站圈在维修道对应横线结束，保留分段和测速，不计个人最佳。出站时留在白线右方。','The clock starts at the chequered stripe before the BMW bridge. In laps end at the pit timing line and keep splits and speeds without counting for PB. Stay right of the exit line.')}),
    el('p',{text:L('出站圈顺序经过检查点，再过起终点线即开始计时。历史圈速保存在本机，离线可用，不上传，每种物理最多保留 500 圈。个人最佳由有效圈推导。“设置 → 圈速”可把任意历史有效圈或练习圈设为 HUD 比较圈。','On the out lap pass the checkpoints in order, then cross the line to start timing. Lap history stays on this device, works offline, is never uploaded and keeps up to 500 laps per mode. The personal best is derived from valid laps. Settings → Laps lets any valid or practice lap become the HUD reference.')}),
    el('h3',{text:L('当前键位','Current bindings')}),el('p',{text:L('在设置 → 控制中点击键位可重新绑定。维修区调校菜单固定使用十字键和 A 键。','Change bindings in Settings → Controls. The pit menu always uses the D-pad and A.')}),tb);
  b.querySelectorAll('p').forEach(markPro67);
}
function renderCredits(){
  const b=$('creditsBody');b.textContent='';
  for(const [zh,en] of [
   ['全长 25.378 km。中心线与维修区来自 © OpenStreetMap contributors（ODbL 1.0），道路高程与横坡取自莱茵兰-普法尔茨州 DGM1，场外使用 DOP20 航片和 Mapzen 地形。北环采用地图标注路宽，GP 区以航片边线估宽。','The circuit is 25.378 km long. The centre line and pit lane come from © OpenStreetMap contributors (ODbL 1.0); road elevation and crossfall from the Rhineland-Palatinate DGM1; the surroundings use DOP20 aerial imagery and Mapzen terrain. Nordschleife widths follow the map; GP section widths are estimated from aerial edges.'],
   ['赛车使用各自的第三方模型。#3、#911、#1 的引擎使用车载录音。轮胎、动力与空气动力采用模拟参数。此作品为独立制作，赛事、车队与厂商名称用于识别参赛车辆。','The cars use third-party models. Cars #3, #911 and #1 use onboard recordings. Tyres, power and aerodynamics use simulated parameters. This is an independent work; event, team and manufacturer names are used to identify the entries.'],
   ...(carVisible(MB111)?[['#111 美浦波旁 R6W 涂装由 ShiroSiRKo 制作。R8 LMS 底模来自 Ege（Assetto Corsa 导出，仅限非商业用途），搭配基于纽北车载和赛道外录制作的 V10 声库。','MB111 R6W by ShiroSiRKo. R8 LMS via Ege (Assetto Corsa export, non-commercial only). V10 based on Nürburgring onboard and circuit recordings.']]:[]),
   ...(carVisible(GW88)?[['#88 草上飞 R4 基于 Design Studio Poland 的 Vantage GT3（CC BY 4.0），使用实车车载、赛道外录和低转合成层混合制作的双涡轮 V8 声库。草上飞为《赛马娘 Pretty Derby》角色。','The #88 Grass Wonder R4 uses the Vantage GT3 by Design Studio Poland (CC BY 4.0) and a twin-turbo V8 mix of onboard and trackside recordings with a synthesized low-RPM layer. Grass Wonder is a character from Umamusume: Pretty Derby.']]:[]),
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

function action(code){
  if(phase==='loading'||phase==='boot')return;
  if(code==='F11'&&window.chrome?.webview){window.chrome.webview.postMessage('fullscreen');return}
  if(code==='F4'&&isPro()&&!anyOverlay()&&(phase==='garage'||!Object.values(binds).some(slots=>slots.includes(code)))){if(phase==='run')pauseGame();openPhysics();return}
  if(code==='F1'){openHelp();return}
  if(anyOverlay()){if(code==='Escape'||phase==='pause'&&binds.pause.includes(code)){const open=OVERLAYS.find(o=>!$(o).hidden);if(open==='pause')resume();else closeOverlay(open)}return}
  if(phase!=='run')return;
  if(code==='Escape'||binds.pause.includes(code)){pauseGame();return}
  if(binds.camera.includes(code))cycleCamera();
  if(binds.mode.includes(code))changeMode();
  if(binds.up.includes(code))paddle(1);
  if(binds.down.includes(code))paddle(-1);
}
addEventListener('keydown',e=>{if($('prompt67')?.open||PitControl.key(e))return;
  if(rewardOpen68()){if(e.code==='F1')e.preventDefault();return}
  if(listening){e.preventDefault();if(!e.repeat)finishListen(e.code);return}
  if(e.target instanceof HTMLInputElement&&e.target.closest('.lap-code-card')&&!['Escape','F3','F11'].includes(e.code))return;
  if(e.code==='F3'){e.preventDefault();if(!e.repeat)togglePerformance();return}
  if(e.code==='F11'&&window.chrome?.webview)e.preventDefault();
  if(e.code==='F1'||e.code==='F4'||phase==='run'&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape'].includes(e.code))e.preventDefault();
  if(!e.repeat)action(e.code);if(phase==='run')keys.add(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(phase==='run')pauseGame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
addEventListener('resize',size);
function controls(){return Gamepad67.sample()}
const bufferSize=1080;let head=0,count=0;
function snapshot(){if(!history.length){head=0;count=0;history=new Array(bufferSize)}history[head]={...a};head=(head+1)%bufferSize;count=Math.min(count+1,bufferSize)}
function step(input){if(PitControl.step())return;
  if(input.rewind){
   previousPose=null;
   if(!rewinding){rewinding=true;histFrames=0}
   if(history.length&&count&&++histFrames%2===0){head=(head-1+bufferSize)%bufferSize;const past=history[head];a={...past,invalid:past.invalid||(past.lap===a.lap&&a.invalid)};count--;if(a.lap)a.rewound=true;focusedCamera=false}
   return;
  }
  if(rewinding){rewinding=false;histFrames=0;if(a.lap)a.rewound=true;notify(L('已从回溯位置继续','Resumed from the rewound position'),1.4)}
  if(histFrames++%4===0)snapshot();
  previousPose=previousFrame65(a);
  const res=isPro()?drive64(a,CARS[selected],input,DT,activeTune):drive(a,CARS[selected],input);
  if(a.inPit&&!previousPose.inPit&&onPitPath(previousPose)&&previousPose.s<Course.pitSpeedStart){PitControl.begin();return}
  if(a.crossedExit&&!previousPose.crossedExit)notify(L('出站越过白线 · 请靠右','Pit exit line crossed · keep right'),3);
  else if(onPitPath(a)&&previousPose.inPit&&previousPose.s<Course.pitSpeedEnd&&a.s>=Course.pitSpeedEnd)
    notify(L('限速解除 · 沿白线右侧加速','Limiter off · accelerate right of the white line'),3);
  if(res)recordLap(res);
}
const frame65={};
function previousFrame65(a){
 const f=frame65;
 f.inPit=a.inPit;f.pitPath=a.pitPath;f.crossedExit=a.crossedExit;f.s=a.s;f.yaw=a.yaw;f.d=a.d;
 f.u=a.u;f.v=a.v;f.steer=a.steer;f.pitch=a.pitch;f.roll=a.roll;
 f.heave=a.heave;f.ax=a.ax;f.ride=a.ride;f.lab=a.lab;
 return f;
}
function interpolatedPose(previous,current,t){
  if(!previous||onPitPath(previous)!==onPitPath(current))return current;
  const q={...current};let ds=current.s-previous.s;
  if(!onPitPath(current))ds-=Math.round(ds/Course.L)*Course.L;
  if(Math.abs(ds)>4)return current;
  q.s=previous.s+t*ds;q.yaw=previous.yaw+t*angle(current.yaw-previous.yaw);
  for(const k of ['u','v','d','steer','pitch','roll','heave','ax'])q[k]=mix(previous[k],current[k],t);
  if(current.lab)q.renderLift=mix(previous.lab?.shellLift??0,current.lab.shellLift,t);
  q.ride=current.ride.map((h,i)=>mix(previous.ride[i],h,t));
  return q;
}

const chaseRotation=new THREE.Euler(0,0,0,'YXZ');
const steeringAxes=[.11,.347,.16,.2133,.185].map(tilt=>new THREE.Vector3(0,Math.sin(tilt),Math.cos(tilt)));
const wheelBumpTravel=[[.041,.049],[.039,.047],[.044,.052],[.038,.041],[.039,.043]];
const visibleTravel=new Float32Array(4);
function renderDrive(dt){
 const car=interpolatedPose(previousPose,a,clamp(acc/DT,0,1));
 const path=onPitPath(car)?Course.pit:Course.road,p=path.at(car.s),loc=Ground.onPath(p,car.d),speed=Math.abs(car.u);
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
   const [station,d,sample]=Course.wheelPosition(path,p,car.s,car.d,car.yaw,arm,side);
   const tread=Course.wheelSurface(sample||path.at(station),station,d,onPitPath(car));
   const travel=tread.kind===2?mix(car.ride[i],tread.h,.25):Math.max(tread.h-.018,car.ride[i]);
   visibleTravel[i]=travel-car.heave-side*car.roll+arm*car.pitch;
   visualLift=Math.max(visualLift,visibleTravel[i]-clearance[i%2]);
 }
 // Carry the shell upwards on extreme kerb contact while respecting the
 // wheel-arch envelope. The sprung-body and tyre dynamics are unchanged.
 if(car.lab)visualLift=car.renderLift??car.lab.shellLift;
  pos.y+=visualLift;
 for(let i=0;i<wheels.length;i++){
   const w=wheels[i];
   w.position.y=w.userData.restHeight+clamp(visibleTravel[i]-visualLift,-.17,clearance[i%2]);
   w.rotation.order='YZX';w.rotation.y=car.lab?-car.lab.angles[i]:(i%2===0?-car.steer:0);
   w.rotation.z=car.lab?-(i<2?-1:1)*car.lab.camber[i]-car.roll:0;w.rotation.x-=(car.wheelOmega?.[i]??(i%2===0?car.omegaF:car.omegaR))*dt;
   const upright=w.userData.upright;
   if(upright){upright.position.y=w.position.y;upright.rotation.order="YZX";upright.rotation.y=w.rotation.y;upright.rotation.z=w.rotation.z}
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
   const seat=seatByCar[selected],x=[-.398,-.29843,-.312,-.363,-.325][selected];
   const y=[.97,.952,.97,.958,.939][selected]+seat.eyeHeight/100,z=[.56,.312,.43,.465,.139][selected]+seat.eyeBack/100;
   eye=wpos(x,y,z);look=wpos(x,y-.27,-8);fov=seat.eyeFov;
 }
 if(camMode===2){eye=wpos(0,1.01,-.92);look=wpos(0,.94,-11.5);fov=69;}
 if(camMode===3){eye=wpos(0,.52,-2.43);look=wpos(0,.52,-12);fov=76;}
 if(camMode===0){
   // Keep wheel kick and body roll on the car. Rotate around the road
   // contact, independently of the body quaternion used in the cockpit.
   const rig=Driver.chaseRig(yaw,car,grade,car.heave+visualLift,dt,focusedCamera&&!rewinding);
   eye=v(0,2.61,rig.distance).applyEuler(chaseRotation.set(rig.pitch,-rig.yaw,0));
   look=v(0,.82,-7.70).applyEuler(chaseRotation.set(rig.pitch,-rig.aim,0)).add(pos);
   camera.position.copy(pos).add(eye);
   const dy=rig.lift-car.heave-visualLift;
   camera.position.y+=dy;look.y+=dy;fov=rig.fov;
 }else camera.position.copy(eye);
 PitControl.cameraView(camera,pos,car,look);camera.up.set(0,1,0);if(camMode!==0)camera.up.applyQuaternion(rot);if(camMode===1)camera.up.lerp(v(0,1,0),Driver.prefs.level/100).normalize();camera.lookAt(look);camera.fov=fov;camera.updateProjectionMatrix();focusedCamera=true;


 world.fanTarget.value.set(pos.x,pos.z);
 world.fanTime.value=gfxSettings.crowdDetail===2&&pacing.level!==2?performance.now()*.001:0;
 world.venue.update(car);world.sky.position.copy(camera.position);if(Night.active)Night.aim(pos,car,grade,bank);else{followSun(world,pos);updateRaceShadows(world,pos,performance.now(),pacing.level);}world.vegetation.cull(camera);world.vegetation.update?.(performance.now()/1000);world.details(camera.position,gfxSettings.scenery*.01*(1-.13*pacing.level));
 NaturalLight.capture(renderer,world,raceCar,inside,camera,!Night.active&&localReflections&&gfxSettings.textureDetail==='high'&&camMode===0,gfxSettings.reflectionHz/(1+pacing.level));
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
  s+=assistPlates(o.aids,x0,w,gap);
  return `<svg viewBox="0 -20 300 364" width="296" height="359">${s}</svg>`;
}
// Retain the SVG. No markup parsing or storage access in the normal frame loop.
let cluster=null,shiftLights=true;
function renderCluster(now=performance.now()){
  if(!a||PitControl.onSheet())return;
  const c=CARS[selected],sf=SURF[a.surface]||SURF['沥青'];
  const rpm=smoothHudRpm(a.rpm,now),speed=speedometer(Math.hypot(a.u,a.v)),gear=a.gear<0?'R':a.gear||'N';
  const mode=(auto?L('自动','AUTO'):L('手动','MANUAL'))+' · '+L(sf[0],sf[1]);

  const cfg=assist.tc+4*assist.abs+16*assist.bc+64*assist.esc;
  if(!cluster||cluster.car!==c||cluster.cfg!==cfg||cluster.lights!==shiftLights){
    const max=Math.ceil(c.red*1.075/500)*500,root=$('cluster');
    root.innerHTML=clusterSVG({max,red:c.red,speed,gear,mode,lights:shiftLights,
      aids:[['TC',assist.tc],['ABS',assist.abs],['BC',assist.bc],['ESC',assist.esc]]});
    const one=q=>root.querySelector(q);
    cluster={car:c,cfg,lights:shiftLights,max,bars:root.querySelectorAll('.sweep'),lamps:root.querySelectorAll('.lamp'),
      needle:one('.needle'),brake:one('.braking'),gas:one('.throttle'),speed:one('.velocity'),gear:one('.gear-value'),
      mode:one('.drive-mode'),fills:root.querySelectorAll('.aidFill'),previous:-1,readings:[]};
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
  paintAssists(h,a);
  if(h.u!==speed){h.u=speed;h.speed.textContent=speed}
  if(h.g!==gear){h.g=gear;h.gear.textContent=gear}
  if(h.caption!==mode){h.caption=mode;h.mode.textContent=mode}
  if(h.b!==a.brake){h.b=a.brake;h.brake.setAttribute('stroke-dashoffset',1-a.brake)}
  if(h.t!==a.gas){h.t=a.gas;h.gas.setAttribute('stroke-dashoffset',1-a.gas)}
}
function setText65(node,text){if(node.textContent!==text)node.textContent=text}
function updateHud(){if(PitControl.onSheet())return;if(isPro()&&a&&phase!=='garage')paintTyres(a);
  if(!a)return;
  const c=CARS[selected],speed=Math.hypot(a.u,a.v);
  setText65($('lapsDone'),String(a.lastLap).padStart(2,'0'));setText65($('lapGhost'),String(a.lap||a.lastLap+1).padStart(2,'0'));
  const st=$('lapState'),practice=a.invalid||a.rewound||a.recovered,style='pill '+(practice||a.inPit?'warn':'on');
  if(st.className!==style)st.className=style;
  if(st.hidden!==!a.lap)st.hidden=!a.lap;
  setText65(st.firstChild,a.lap?(a.inPit?L('进站圈','In lap'):practice?L('练习圈','Practice'):L('有效圈','Valid')):'');
  const ref=comparisonLap(),label=$('sessionBest').previousElementSibling;
  const badge=$('referenceMode67');
  badge.hidden=!referenceIsHistorical();
  if(!badge.hidden)renderMode67(badge,ref.physics);
  if(label)setText65(label,ref?.imported?L('导入比较圈','Imported reference'):referenceIsHistorical()?L('比较圈','Reference'):L('本场最佳','Session best'));
  setText65($('timer'),a.lap?fmt(Math.max(.001,a.clock)):'0:00.000');setText65($('sessionBest'),fmt(ref?.time));
  const bars=$('sectors').children,rangeBest=comparisonSectors();
  for(let i=0;i<bars.length;i++){
    const b=bars[i];
    const {cls,text}=completedSector68(a,i,ref,rangeBest)??{cls:a.lap&&i===a.gates?'cur':'',text:'—'};
    if(b.className!==cls)b.className=cls;
    if(b.firstChild.textContent!==text)b.firstChild.textContent=text;
  }
  if(PitControl.active())return;
  if(!$('mapFullBox').hidden)drawFull(a);
  if(!$('mapAheadBox').hidden){const want=clamp(speed/85,0,1)*6-a.brake*5+a.gas*3;aheadShift+=(want-aheadShift)*.25;drawAhead(a,aheadShift)}
  const p=(onPitPath(a)?Course.pit:Course.road).at(a.s),wrong=!a.inPit&&a.u*Math.cos(angle(a.yaw-p.yaw))<-3;
  const pitHint=onPitPath(a)?(a.s<Course.pitSpeedStart?L('限速 60 km/h · 距限速线 ','Limit 60 km/h · Starts in ')+Math.ceil(Course.pitSpeedStart-a.s)+' m':
    Course.pitLimited(a.s)?L('维修区','Pit lane')+' 60 km/h · '+Math.ceil(Course.pitSpeedEnd-a.s)+' m':L('已出站 · 靠右汇入','Exit · merge on right')):'';
  const approach=!onPitPath(a)&&a.u>0&&a.s>=Course.pitMouth[0]-260&&a.s<Course.pitMouth[1];
  const msg=approach&&!wrong&&!rewinding?L('限速 60 km/h  ·  距右侧入口','LIMIT 60 km/h  ·  PIT ENTRY ON RIGHT IN')+'    '+Math.max(0,Math.ceil(Course.pitMouth[0]-a.s))+' m':rewinding?L('◀◀ 回溯中','◀◀ Rewinding'):wrong?L('逆向行驶','Wrong way'):performance.now()<toastEnd?toast:pitHint||(a.lap&&a.splitNo&&a.clock-a.splitAt<3?
    'S'+a.splitNo+'   '+fmt(sectorTime(a.sectorTimes,a.splitNo-1))+'   ·   '+Math.round(a.trapSpeeds[a.splitNo-1])+' km/h':'');
  const n=$('notice');if(n.hidden!==!msg)n.hidden=!msg;if(msg)setText65(n.lastChild,msg);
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
 const rate=PitControl.state==='box'?Math.min(40,gfxSettings.fpsCap||40):gfxSettings.fpsCap;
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
  if(phase==='run'&&PitControl.state!=='box')adaptFrame(now);else pacing.last=now;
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
   acc+=dt;while(acc>=DT){
     const guided=PitControl.active();step(input);acc-=DT;
     if(guided&&!PitControl.active()){acc=0;break}
   }
   PitControl.frame(now);
   if(!PitControl.active())Driver.rumble(a,CARS[selected],now,!auto);audioFX.update(a,camMode,rewinding);renderDrive(dt);renderCluster(now);if(now-lastHud>45){updateHud();lastHud=now}
  }
  if(phase==='pause'&&document.hasFocus()&&!$('pause').hidden)controls();
   if(ui.tab==='controls'&&!$('settings').hidden)Gamepad67.monitor();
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
  installInstruments();PitControl.install();Night.install();applyHudPrefs();applyLang();hydrateChoice();size();requestAnimationFrame(loop);
  $('bootDial').classList.remove('idle');$('bootDial').innerHTML=dialSVG(1,1);$('bootCap').textContent=L('就绪','Ready');
   setTimeout(()=>{$('boot').classList.add('fade');$('garage').hidden=false;phase='garage';lobbyMusic.restart();size();setTimeout(()=>{$('boot').hidden=true;showRewards68()},650)},300);
  window.chrome?.webview?.postMessage('ready');
}catch(e){failure(e)}
