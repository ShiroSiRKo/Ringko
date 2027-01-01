class LobbyMusic {
 constructor(media,level){
  this.media=media;this.volume=level;this.gain=0;this.inLobby=false;this.fadeFrame=0;
  this.applyVolume();
 }
 get level(){return this.volume;}
 set level(value){this.volume=value;this.applyVolume();}
 applyVolume(){this.media.volume=this.volume*.72*this.gain;}
 play(){
  if(this.inLobby&&this.media.paused)this.media.play().catch(()=>{});
 }
 restart(){
  this.stop();
  this.media.currentTime=0;
  this.inLobby=true;this.gain=1;this.applyVolume();this.play();
 }
 fadeOut(){
  if(!this.inLobby)return;
  this.inLobby=false;
  if(this.media.paused){this.stop();return;}
  let last=performance.now(),elapsed=0;
  const step=now=>{
   // The first rendered frame can stall while the GPU prepares the track.
   elapsed+=Math.min(100,Math.max(0,now-last));last=now;
   const progress=elapsed/1200;
   if(progress>=1){this.stop();return;}
   this.gain=(1-progress)**2;this.applyVolume();
   this.fadeFrame=requestAnimationFrame(step);
  };
  this.fadeFrame=requestAnimationFrame(step);
 }
 stop(){
  cancelAnimationFrame(this.fadeFrame);
  this.fadeFrame=0;this.inLobby=false;
  this.media.pause();this.gain=0;this.applyVolume();
 }
}

// Engine orders per 720 degrees of crankshaft rotation. The exhaust tables
// retain the low orders measured in the car; the intake tables carry the
// higher orders that disappear when a cockpit recording is looped by itself.
const ENGINE_ORDERS={
 '3':{
  exhaust:[[2,.91],[3,.14],[4,.48],[5,.16],[6,.29],[8,1.0],[10,.21],[12,.46],[16,.52],[20,.24],[24,.16]],
  intake:[[4,.16],[8,.48],[12,.26],[16,1],[20,.53],[24,.42],[32,.21],[36,.12]],
  air:[1150,1050,.082],gear:[.97,12.4,.0054],level:.89
 },
 '911':{
  exhaust:[[2,.22],[3,.66],[4,.14],[5,.19],[6,1],[8,.14],[9,.33],[12,.34],[15,.13],[18,.19],[24,.11]],
  intake:[[6,.25],[9,.18],[12,.55],[15,.29],[18,1],[24,.61],[30,.29],[36,.17],[42,.09]],
  air:[1390,1250,.092],gear:[1.11,13.2,.0080],level:.95
 },
 '111':{
  exhaust:[[2,.18],[5,.59],[7,.17],[10,1],[12,.20],[15,.41],[18,.13],[20,.64],[25,.26],[30,.45],[35,.17],[40,.22],[50,.10]],
  intake:[[5,.14],[10,.36],[15,.23],[20,1],[25,.24],[30,.74],[40,.55],[50,.19],[60,.12]],
  air:[1350,1230,.052],gear:[1.02,13.3,.0071],level:.96
 },
 '88':{
  exhaust:[[1,.14],[2,.20],[3,.69],[4,.19],[6,.68],[8,.84],[9,.60],[10,.27],[11,.27],[13,.70],[16,.35],[19,.43],[23,.24],[32,.11]],
  intake:[[6,.24],[8,.58],[9,.49],[13,.77],[16,.44],[19,.62],[24,.63],[32,.21],[39,.105]],
  air:[1230,1180,.072],gear:[.985,12.9,.0066],level:.94
 },
 '1':{
  exhaust:[[2,.27],[3,.84],[4,.22],[5,.17],[6,1],[8,.14],[9,.21],[12,.43],[15,.14],[18,.28],[24,.12]],
  intake:[[6,.47],[9,.15],[12,.57],[15,.23],[18,.72],[21,.19],[24,.37],[30,.13]],
  air:[850,790,.034],gear:[.91,11.6,.0061],level:.97
 }
};


class RaceAudio {
 constructor(){this.volume=.45;this.generation=0;this.barrierEvent=0;this.muted=true;this.rewindMuted=false;this.paramCache=new WeakMap();this.fallbackConnected=true;}
 get level(){return this.volume;}
 set level(value){
  this.volume=value;
  this.refreshMaster();
 }
 refreshMaster(){
  if(this.master)this.master.gain.setTargetAtTime(this.muted||this.rewindMuted?0:this.volume*.82,this.ctx.currentTime,.030);
 }
 setup(){
  const a=this.ctx;this.master=a.createGain();this.master.gain.value=0;
  const limiter=a.createDynamicsCompressor();limiter.threshold.value=-2.5;limiter.knee.value=8;limiter.ratio.value=3.5;
  limiter.attack.value=.003;limiter.release.value=.055;
  this.master.connect(limiter);limiter.connect(a.destination);
  this.engineMix=a.createGain();this.engineMix.gain.value=0;this.engineMix.connect(this.master);
  this.fallbackMix=a.createGain();this.fallbackMix.connect(this.master);
  this.motor=a.createGain();this.filter=a.createBiquadFilter();this.filter.type='lowpass';this.filter.Q.value=.76;
  this.motor.connect(this.filter);
  const presence=a.createBiquadFilter();presence.type='peaking';presence.frequency.value=2850;presence.Q.value=.8;presence.gain.value=-3.8;
  this.filter.connect(presence);presence.connect(this.fallbackMix);
  const buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=a.createBufferSource();source.buffer=buf;source.loop=true;source.start();
  const airSource=a.createBufferSource();airSource.buffer=buf;airSource.loop=true;airSource.start(0,.731);
  const noise=(type,hz,q,input=source)=>{const f=a.createBiquadFilter(),g=a.createGain();f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=0;input.connect(f);f.connect(g);g.connect(this.master);return {f,g}};
  this.wind=noise('lowpass',950,.63);this.windEdge=noise('bandpass',1560,.62);
  this.sideAir=[source,airSource].map((input,i)=>{
   const layer=noise('bandpass',1790,.74,input),p=a.createStereoPanner();
   p.pan.value=i===0?-.65:.65;layer.g.disconnect();layer.g.connect(p);p.connect(this.master);
   return {...layer,p};
  });
  const loopBuffer=buffer=>{
   const source=buffer.getChannelData(0),overlap=Math.min(Math.round(buffer.sampleRate*.024),Math.floor(source.length/8));
   if(overlap<2)return buffer;
   const output=new Float32Array(source.length-overlap),body=source.length-2*overlap;
   output.set(source.subarray(overlap,source.length-overlap));
   for(let i=0;i<overlap;i++){
    const fade=(i+.5)/overlap;
    output[body+i]=source[source.length-overlap+i]*(1-fade)+source[i]*fade;
   }
   const result=a.createBuffer(1,output.length,buffer.sampleRate);result.getChannelData(0).set(output);return result;
  };
  const tread=atob(TYRE_PCM),sample=a.createBuffer(1,tread.length/2,44100),pcm=sample.getChannelData(0);
  for(let j=0;j<pcm.length;j++){const n=tread.charCodeAt(2*j)+256*tread.charCodeAt(2*j+1);pcm[j]=(n>32767?n-65536:n)/32768;}
  const skid=a.createBufferSource();skid.buffer=loopBuffer(sample);skid.loop=true;
  const tone=a.createBiquadFilter();tone.type='lowpass';tone.Q.value=.62;const amplitude=a.createGain();amplitude.gain.value=0;
  const tyrePan=a.createStereoPanner();tyrePan.pan.value=0;
  skid.connect(tone);tone.connect(amplitude);amplitude.connect(tyrePan);tyrePan.connect(this.master);skid.start();
  this.tyre={source:skid,f:tone,g:amplitude,p:tyrePan};
  const biteF=a.createBiquadFilter();biteF.type='bandpass';biteF.frequency.value=2400;biteF.Q.value=1.4;
  const biteG=a.createGain();biteG.gain.value=0;
  skid.connect(biteF);biteF.connect(biteG);biteG.connect(tyrePan);
  this.tyreBite={f:biteF,g:biteG};
  this.road=noise('bandpass',146,.78);this.pavement=noise('bandpass',700,.84);
  this.susp=noise('bandpass',84,1.15);this.kerbThump=noise('bandpass',108,1.5);
  this.ambient=noise('bandpass',380,.55);
  // Stereo undulating grass/turf and gravel-churn texture beds
  this.grassRustle=[source,airSource].map((input,i)=>{
   const layer=noise('bandpass',3100,.82,input),p=a.createStereoPanner();
   p.pan.value=i===0?-.62:.62;layer.g.disconnect();layer.g.connect(p);p.connect(this.master);
   return {...layer,p};
  });
  this.grassEarth=noise('bandpass',125,1.05);
  this.gravelChurn=[source,airSource].map((input,i)=>{
   const low=noise('bandpass',220,.95,input),hi=noise('bandpass',1950,.78,input),p=a.createStereoPanner();
   p.pan.value=i===0?-.64:.64;
   low.g.disconnect();low.g.connect(p);hi.g.disconnect();hi.g.connect(p);p.connect(this.master);
   return {low,hi,p};
  });
  // Continuous underbody / carbon splitter & skid-plank ground scrape
  // A few irregular scuffs per metre. The speed controls how quickly a
  // skid block encounters the next patch of aggregate, not its pitch.
  const raspBuffer=a.createBuffer(1,buf.length,a.sampleRate),rasp=raspBuffer.getChannelData(0);
  let wear=.5;
  for(let j=0;j<rasp.length;j++){
    if(j%Math.round(a.sampleRate*.008)===0)wear=.18+Math.abs(data[(j+320)%data.length])**2*1.65;
    rasp[j]=data[j]*wear;
  }
  const shoe=a.createBufferSource();shoe.loop=true;shoe.buffer=raspBuffer;shoe.start();
  const uPan=a.createStereoPanner();uPan.pan.value=0;const floorRoll=a.createBiquadFilter();floorRoll.type='lowpass';floorRoll.frequency.value=875;floorRoll.Q.value=.56;
  uPan.connect(floorRoll);floorRoll.connect(this.master);
  const uBodyF=a.createBiquadFilter();uBodyF.type='bandpass';uBodyF.frequency.value=124;uBodyF.Q.value=.88;
  const uBodyG=a.createGain();uBodyG.gain.value=0;
  source.connect(uBodyF);uBodyF.connect(uBodyG);uBodyG.connect(uPan);
  const uGritF1=a.createBiquadFilter();uGritF1.type='bandpass';uGritF1.frequency.value=283;uGritF1.Q.value=.86;
  const uGritF2=a.createBiquadFilter();uGritF2.type='bandpass';uGritF2.frequency.value=645;uGritF2.Q.value=1.12;
  const uGritG=a.createGain();uGritG.gain.value=0;
  shoe.connect(uGritF1);shoe.connect(uGritF2);uGritF1.connect(uGritG);uGritF2.connect(uGritG);uGritG.connect(uPan);
  this.underScrape={shoe,bodyF:uBodyF,bodyG:uBodyG,f1:uGritF1,f2:uGritF2,gritG:uGritG,p:uPan};
  // Pre-baked impulse buffers for wheel-arch stone pings and rhythmic kerb ribs
  const sr=a.sampleRate;
  this.stoneBuf=a.createBuffer(1,Math.round(sr*.028),sr);
  const sPcm=this.stoneBuf.getChannelData(0);
  for(let i=0;i<sPcm.length;i++){
   const u=i/sr,env=Math.exp(-u*260);
   sPcm[i]=((Math.random()*2-1)*.78+.32*Math.sin(2*Math.PI*2100*u)*Math.exp(-u*180))*env;
  }
  this.kerbRibBuf=a.createBuffer(1,Math.round(sr*.042),sr);
  const kPcm=this.kerbRibBuf.getChannelData(0);
  for(let i=0;i<kPcm.length;i++){
   const u=i/sr;
   const thump=Math.sin(2*Math.PI*(128-52*Math.min(1,u*38))*u)*Math.exp(-u*85);
   const slap=(Math.random()*2-1)*Math.exp(-u*360)*.58;
   kPcm[i]=(thump*.82+slap)*.92;
  }
  const scrapeP=a.createStereoPanner();scrapeP.pan.value=0;const railRoll=a.createBiquadFilter();railRoll.type='lowpass';railRoll.frequency.value=1220;railRoll.Q.value=.6;
  scrapeP.connect(railRoll);railRoll.connect(this.master);
  const scrapeF1=a.createBiquadFilter();scrapeF1.type='bandpass';scrapeF1.frequency.value=210;scrapeF1.Q.value=.92;
  const scrapeF2=a.createBiquadFilter();scrapeF2.type='bandpass';scrapeF2.frequency.value=715;scrapeF2.Q.value=1.13;
  const scrapeG=a.createGain();scrapeG.gain.value=0;
  source.connect(scrapeF1);airSource.connect(scrapeF2);scrapeF1.connect(scrapeG);scrapeF2.connect(scrapeG);scrapeG.connect(scrapeP);
  this.scrape={f1:scrapeF1,f2:scrapeF2,g:scrapeG,p:scrapeP};
  this.bodyHits={rail:this.impactBank(true),floor:this.impactBank(false)};
  this.bump=noise('bandpass',240,1.1);this.abs=noise('bandpass',310,1.0);
  this.absDepth=a.createGain();this.absDepth.gain.value=0;
  const absPulse=a.createOscillator();absPulse.frequency.value=16;
  absPulse.connect(this.absDepth);this.absDepth.connect(this.abs.g.gain);absPulse.start();
  this.turbo=noise('bandpass',2300,2);
  this.turbo.g.disconnect();this.turbo.g.connect(this.fallbackMix);
  this.intakeAir=noise('bandpass',1600,.82);
  this.intakeAir.g.disconnect();this.intakeAir.g.connect(this.fallbackMix);
  const toneVoice=bus=>{
   const osc=a.createOscillator(),gain=a.createGain();gain.gain.value=0;
   osc.connect(gain);gain.connect(bus);osc.start();
   return {osc,gain};
  };
  this.exhaust=toneVoice(this.motor);
  this.intake=toneVoice(this.motor);
  this.transmissionMesh=toneVoice(this.fallbackMix);
  this.contactFilter=a.createBiquadFilter();this.contactFilter.type='lowpass';this.contactFilter.Q.value=.58;
  this.contactFilter.connect(this.master);
  this.kerbFilter=a.createBiquadFilter();this.kerbFilter.type='lowpass';this.kerbFilter.Q.value=.61;
  this.kerbFilter.frequency.value=1000;this.kerbFilter.connect(this.contactFilter);
  const decode=(data,loop=false)=>{
   const raw=atob(data),buffer=a.createBuffer(1,raw.length/2,CONTACT_AUDIO.rate),pcm=buffer.getChannelData(0);
   for(let j=0;j<pcm.length;j++){const n=raw.charCodeAt(j*2)+256*raw.charCodeAt(j*2+1);pcm[j]=(n>32767?n-65536:n)/32768;}
   return loop?loopBuffer(buffer):buffer;
  };
  this.surfaceLoops=Object.fromEntries(Object.entries(CONTACT_AUDIO.loops).map(([kind,data])=>{
   const source=a.createBufferSource(),gain=a.createGain(),pan=a.createStereoPanner();
   source.buffer=decode(data,true);source.loop=true;gain.gain.value=0;
   source.connect(gain);gain.connect(pan);pan.connect(kind==='kerb'?this.kerbFilter:this.contactFilter);source.start();
   return [kind,{source,gain,pan}];
  }));
  this.surfaceHits=Object.fromEntries(Object.entries(CONTACT_AUDIO.impacts).map(([kind,set])=>[kind,set.map(decode)]));
  // Pre-allocated stereo buses for high-rate stone/kerb one-shots (avoids per-hit Filter+Panner allocation)
  this.stonePool=[-.62,.62,-.35,.35].map((pan,idx)=>{
   const f=a.createBiquadFilter(),p=a.createStereoPanner();
   f.type='bandpass';f.frequency.value=idx<2?2100:680;f.Q.value=idx<2?4.5:2.8;
   p.pan.value=pan;f.connect(p);p.connect(this.master);
   return {f,p};
  });
  this.kerbPool=[-.66,.66].map(pan=>{
   const f=a.createBiquadFilter(),p=a.createStereoPanner();
   f.type='lowpass';f.frequency.value=960;f.Q.value=.75;
   p.pan.value=pan;f.connect(p);p.connect(this.master);
   return {f,p};
  });
  this.whine=a.createOscillator();this.whine.type='sine';this.gearNoise=a.createGain();this.gearNoise.gain.value=0;
  this.whine.connect(this.gearNoise);this.gearNoise.connect(this.fallbackMix);this.whine.start();
 }
 setOrders(voice,orders,rms,phase){
  const size=orders.at(-1)[0]+1,cosine=new Float32Array(size),sine=new Float32Array(size);
  const level=rms*Math.SQRT2/Math.hypot(...orders.map(([,weight])=>weight));
  for(const [order,weight] of orders){
   const angle=order*phase+.38*Math.sin(order*.73);
   cosine[order]=Math.cos(angle)*weight*level;
   sine[order]=Math.sin(angle)*weight*level;
  }
  voice.osc.setPeriodicWave(this.ctx.createPeriodicWave(cosine,sine,{disableNormalization:true}));
 }
 async start(car){
  if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();this.setup();}
  const ctx=this.ctx;
  const generation=++this.generation;
  this.engineError=null;
  if(this.engine){
   this.engine.port.postMessage('stop');this.engine.disconnect();this.engine=null;this.engineParams=null;
  }
  this.engineMix.gain.setValueAtTime(0,ctx.currentTime);
  if(!this.fallbackConnected){this.fallbackMix.connect(this.master);this.fallbackConnected=true;}
  this.fallbackMix.gain.setValueAtTime(1,ctx.currentTime);
  this.paramCache=new WeakMap();
  this.rewindMuted=false;
  this.car=car;this.lastGas=0;this.lift=0;this.boost=0;
  this.barrierEvent=car.barrierEvent||0;
  this.release=0;this.blip=0;this.lastGear=null;
  this.orders=ENGINE_ORDERS[car.no];
  this.setOrders(this.exhaust,this.orders.exhaust,.172*this.orders.level,.12);
  this.setOrders(this.intake,this.orders.intake,.089*this.orders.level,-.33);
  this.contactEvents=[0,0,0,0];this.bottomEvent=0;this.hitVariant=0;this.lastContact=[-5,-5,-5,-5];
  this.tyreDebris=[0,0,0,0];this.kerbPhase=[0,.45,.08,.53];this.activeStones=0;this.activeKerbs=0;this.activeImpacts=0;this.activeBodyHits=0;this.lastImpactAt={};
  this.soundRPM=0;this.soundLoad=0;
  this.lastTime=ctx.currentTime;this.quiet(false);
  if(typeof ctx.startRendering!=='function')ctx.resume().catch(()=>{});
  if(!ctx.audioWorklet||typeof AudioWorkletNode==='undefined'||typeof installRingkoEngine!=='function')return;
  try{
   if(!this.engineModule){
    const script='('+installRingkoEngine.toString()+')();';
    if(window.location.protocol==='file:'){
     this.engineModule=ctx.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(script));
    }else{
     const url=URL.createObjectURL(new Blob([script],{type:'application/javascript'}));
     this.engineModule=ctx.audioWorklet.addModule(url).finally(()=>URL.revokeObjectURL(url));
    }
   }
   await this.engineModule;
   if(generation!==this.generation)return;
   const bank=Object.fromEntries(Object.entries(ENGINE_BANKS[car.no]).map(([kind,bands])=>[kind,bands.map(({rpm,grains})=>({
    rpm,grains:grains.map(data=>{
     const raw=atob(data),pcm=new Float32Array(raw.length/2);
     for(let i=0;i<pcm.length;i++){const n=raw.charCodeAt(2*i)+256*raw.charCodeAt(2*i+1);pcm[i]=(n>32767?n-65536:n)/32768;}
     return pcm;
    })
   }))]));
   const node=new AudioWorkletNode(ctx,'ringko-engine',{
    numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],
    processorOptions:{carNo:car.no,redline:car.red,bank}
   });
   node.onprocessorerror=event=>{
    if(node!==this.engine)return;
    this.engineError=event.message||'Engine worklet processor failed';
    node.disconnect();this.engine=null;this.engineParams=null;
    this.engineMix.gain.setTargetAtTime(0,ctx.currentTime,.014);
    if(!this.fallbackConnected){this.fallbackMix.connect(this.master);this.fallbackConnected=true;}
    this.fallbackMix.gain.setTargetAtTime(1,ctx.currentTime,.014);
   };
   node.port.onmessage=event=>{this.backfireEvent=(this.backfireEvent||0)+1;this.backfireStrength=clamp(Number(event.data)||.6,.28,.84);};
   node.connect(this.engineMix);
   this.engine=node;
   this.engineParams=Object.fromEntries(node.parameters.entries());
   this.engineMix.gain.setTargetAtTime(.88,ctx.currentTime,.028);
   this.fallbackMix.gain.setTargetAtTime(0,ctx.currentTime,.028);
   setTimeout(()=>{if(this.engine===node&&this.fallbackConnected){try{this.fallbackMix.disconnect();}catch{}this.fallbackConnected=false;}},160);
  }catch(error){
   this.engineError=String(error);
   this.engineModule=null;
  }
 }
 quiet(mute){
  this.muted=mute;
  this.refreshMaster();
 }
 surfaceImpact(kind,pan,strength,speed){
  const c=this.ctx,now=c.currentTime;
  if(this.activeImpacts>=4||now-(this.lastImpactAt[kind]||-5)<.045)return;
  this.lastImpactAt[kind]=now;
  this.activeImpacts++;
  const variants=this.surfaceHits[kind],source=c.createBufferSource(),gain=c.createGain(),panner=c.createStereoPanner();
  source.buffer=variants[this.hitVariant++%variants.length];
  source.playbackRate.value=kind==='kerb'?clamp(.91+speed*.002,.92,1.10):clamp(.88+speed*.007,.90,1.36);
  gain.gain.value=Math.min(.52,strength);panner.pan.value=pan;
  source.connect(gain);gain.connect(panner);panner.connect(kind==='kerb'?this.kerbFilter:this.contactFilter);
  source.onended=()=>{this.activeImpacts=Math.max(0,this.activeImpacts-1);source.disconnect();gain.disconnect();panner.disconnect();};
  source.start(now);
 }
 // Separate short, lossy panel responses for guardrail contact and floor
 // compression. Excite them with a few irregular noise bursts instead of
 // a swept tone. Bake once, with identical time scales at 44.1 and 48 kHz.
 impactBank(rail){
  const ctx=this.ctx,sr=ctx.sampleRate;
  return [0,1,2].map(index=>{
   let seed=523+index*1289+(rail?701:0);
   const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1;
   const n=Math.ceil((rail?.48:.32)*sr),buf=ctx.createBuffer(1,n,sr),y=buf.getChannelData(0);
   const modes=(rail?[[78,.036,.76],[123,.021,.8],[212,.036,.68],[333,.021,.62],[578,.015,.46],[845,.011,.36]]:
     [[46,.029,1],[71,.037,.91],[107,.022,.61],[173,.017,.28],[241,.013,.19],[347,.010,.12]])
    .map(([freq,decay,weight])=>{
     const w=2*Math.PI*freq*(1+noise()*.074)/sr,r=Math.exp(-1/(sr*decay));
     return {a:2*r*Math.cos(w),b:r*r,g:Math.sin(w)*weight,x:0,z:0};
    });
   let peak=0,slow=0,rough=0;
   const second=(rail?.046:.021)*(1+noise()*.21);
   for(let j=0;j<n;j++){
    const t=j/sr,k=t-second;
    const burst=Math.exp(-t/(rail?.024:.018))+(k>0?.64*Math.exp(-k/.027):0)+
       (rail&&k>.046?.24*Math.exp(-(k-.046)/.031):0);
    const force=noise()*burst;
    let value=0;
    for(const m of modes){
     const sample=m.a*m.x-m.b*m.z+force*m.g;
     m.z=m.x;m.x=sample;value+=sample;
    }
    // Crumple and granular friction, low-passed before the short tail.
    slow+=(force-slow)*(1-Math.exp(-5700/sr));rough+=(slow-rough)*(1-Math.exp(-6800/sr));
    const envelope=Math.min(1,t/.002,(n-j)/(.032*sr));
    y[j]=(value+rough*(rail?116:12))*envelope;peak=Math.max(peak,Math.abs(y[j]));
   }
   for(let j=0;j<n;j++)y[j]*=.92/Math.max(peak,.01);
   return buf;
  });
 }
 bodyStrike(kind,pan,strength,cockpit){
  const c=this.ctx,now=c.currentTime,rail=kind==='rail';
  if(this.activeBodyHits>=4||now-(this.lastImpactAt[kind]??-5)<(rail?.105:.075))return;
  this.lastImpactAt[kind]=now;
  this.activeBodyHits++;
  // Briefly make room in the engine mix. Road noise and player volume stay intact.
  const engine=this.engineParams?this.engineMix:this.fallbackMix,normal=this.engineParams ? .88 : 1;
  engine.gain.cancelScheduledValues(now);
  engine.gain.setTargetAtTime(normal*(.69-.23*strength),now,.009);
  engine.gain.setTargetAtTime(normal,now+.082,.075);
  const source=c.createBufferSource(),tone=c.createBiquadFilter(),g=c.createGain(),p=c.createStereoPanner();
  const bank=this.bodyHits[kind];source.buffer=bank[this.hitVariant++%bank.length];
  source.playbackRate.value=1.04-.15*strength;
  tone.type='lowpass';tone.frequency.value=rail?(cockpit?730:1120):(cockpit?201:231);tone.Q.value=.54;
  g.gain.value=(rail?(cockpit?1.56:1.52):(cockpit?1.54:1.37))*(.50+.50*Math.sqrt(strength));
  p.pan.value=pan*(cockpit?.54:.81);
  source.connect(tone);tone.connect(g);g.connect(p);p.connect(this.master);
  source.onended=()=>{this.activeBodyHits=Math.max(0,this.activeBodyHits-1);source.disconnect();tone.disconnect();g.disconnect();p.disconnect()};
  source.start(now);
 }
 // Modal stone/debris impact routed through pre-allocated stereo filter buses
 stoneImpact(corner,isGravel,strength,speed,cockpit){
  if(this.activeStones>=6||this.activeStones+this.activeKerbs+this.activeImpacts>=10)return;
  this.activeStones++;
  const c=this.ctx,now=c.currentTime,sideIdx=corner<2?0:1;
  const undertray=Math.random()<(isGravel?.34:.48);
  const bus=this.stonePool[undertray?2+sideIdx:sideIdx];
  const src=c.createBufferSource(),g=c.createGain();
  src.buffer=this.stoneBuf;
  src.playbackRate.value=clamp((undertray?.68:.92)+Math.random()*.56+speed*.004,.6,1.85);
  const level=clamp(strength*(undertray?(cockpit?.24:.16):(cockpit?.20:.26)),.02,.38);
  g.gain.setValueAtTime(level,now);
  g.gain.exponentialRampToValueAtTime(.001,now+(undertray?.034:.024));
  src.connect(g);g.connect(bus.f);
  src.onended=()=>{this.activeStones=Math.max(0,this.activeStones-1);src.disconnect();g.disconnect();};
  src.start(now);
 }
 // Speed-locked per-wheel kerb tooth transient via pre-allocated stereo kerb bus
 kerbRibHit(corner,apron,speed,kerbShock,cockpit){
  if(this.activeKerbs>=5||this.activeStones+this.activeKerbs+this.activeImpacts>=10)return;
  this.activeKerbs++;
  const c=this.ctx,now=c.currentTime,rear=(corner&1)===1,sideIdx=corner<2?0:1;
  const bus=this.kerbPool[sideIdx];
  const src=c.createBufferSource(),g=c.createGain();
  src.buffer=this.kerbRibBuf;
  src.playbackRate.value=clamp((rear?.92:1.02)+speed*.0055+(Math.random()-.5)*.06,.82,1.48);
  const amp=(apron?.13:.24)*clamp(speed/18,.22,1.15)*(.72+kerbShock*.48)*(cockpit?1.04:.84);
  g.gain.setValueAtTime(clamp(amp,.02,.38),now);
  src.connect(g);g.connect(bus.f);
  src.onended=()=>{this.activeKerbs=Math.max(0,this.activeKerbs-1);src.disconnect();g.disconnect();};
  src.start(now);
 }
 update(a,cam,rew){
  if(!this.ctx||!this.car)return;const t=this.ctx.currentTime,c=this.car,dt=clamp(t-this.lastTime,0,.15);
  this.lastTime=t;
  const cache=this.paramCache;
  const set=(p,x,k=.025)=>{
   const prev=cache.get(p);
   const eps=Math.abs(x)>20?.5:.0008;
   if(prev!==undefined&&Math.abs(prev-x)<=eps)return;
   cache.set(p,x);
   p.setTargetAtTime(x,t,k);
  };
  const setVal=(p,x)=>{
   if(cache.get(p)===x)return;
   cache.set(p,x);
   p.setValueAtTime(x,t);
  };
  const speed=Math.abs(a.u),fast=clamp(speed/83,0,1),cockpit=cam===1;
  
  const gear=clamp(a.gear,1,c.ratios.length),brake=a.brake||0;
  const throttle=clamp(a.gas*(1-.65*(a.tcCut||0)),0,1);
  const falling=Math.max(0,this.lastGas-throttle);
  this.lift=Math.max(this.lift*Math.exp(-dt*7),falling*2.6);
  if(falling>.025&&this.boost>.17)this.release=Math.max(this.release,this.boost*falling*5);
  this.lastGas=throttle;
  this.release*=Math.exp(-dt*7.2);
  this.blip*=Math.exp(-dt*12);
  if(this.lastGear>a.gear&&a.gear>0&&a.shift>0&&!rew)this.blip=.92;
  this.lastGear=a.gear;
  this.soundRPM=this.soundRPM?mix(this.soundRPM,a.rpm,1-Math.exp(-dt*26)):a.rpm;
  this.soundLoad=mix(this.soundLoad,clamp(.018+throttle*(a.shift>0?.33:.982),0,1),1-Math.exp(-dt*16));
  const rpm=this.soundRPM,load=this.soundLoad,rev=clamp(rpm/c.red,0,1.04);
  this.boost=mix(this.boost,load*smooth(clamp((rev-.23)/.51,0,1)),1-Math.exp(-dt*(load>this.boost?5.7:8)));
  const p=this.engineParams;
  if(p){
   let wallL=30,wallR=30;
   if(typeof Course!=='undefined'&&typeof Course.driveLimits==='function'){
    const [limL,limR]=Course.driveLimits(a.s,!!(a.inPit||a.pitPath));
    const hw=c.halfWidth||1;
    wallL=clamp(limL+a.d-hw,.4,55);
    wallR=clamp(limR-a.d-hw,.4,55);
   }
   set(p.rpm,rpm,.012);set(p.throttle,throttle,.014);set(p.load,load,.021);
   set(p.speed,speed,.028);set(p.boost,this.boost,.024);set(p.lift,clamp(Math.max(this.lift,this.release),0,2),.018);
   set(p.blip,this.blip,.009);set(p.brake,brake,.022);
   if(p.wallL)set(p.wallL,wallL,.032);
   if(p.envReverb)set(p.envReverb,Course.envReverb?.(a.s)||0,.052);
   if(p.wallR)set(p.wallR,wallR,.032);
   setVal(p.gear,a.gear);setVal(p.gearRatio,c.ratios[gear-1]);
   setVal(p.shift,a.shift);setVal(p.cam,cam);
  }else{
   const rpmScale=Math.max(1,rpm/120),cut=a.shift>0?.58:1;
   for(const {osc} of [this.exhaust,this.intake])set(osc.frequency,rpmScale,.017);
   set(this.exhaust.gain.gain,cut*[.99,.77,.65,.55][cam]*(.34+.50*load),.037);
   set(this.intake.gain.gain,cut*[.38,.72,.92,.68][cam]*(.17+.72*load),.033);
   set(this.filter.frequency,[7700,4800,8200,7100][cam]+load*1100,.045);
   const [airBase,airSlope,airGain]=this.orders.air;
   set(this.intakeAir.f.frequency,airBase+airSlope*rev,.056);
   set(this.intakeAir.g.gain,airGain*(.18+.82*load)*rev,.063);
   const [meshScale,toothOrder,meshGain]=this.orders.gear;
   set(this.transmissionMesh.osc.frequency,Math.min(4800,rpm*toothOrder/60),.040);
   set(this.transmissionMesh.gain.gain,a.gear>0?fast*meshGain*(cockpit?1:.38)*cut:0,.043);
   set(this.whine.frequency,130+speed*meshScale*19,.047);
   set(this.gearNoise.gain,a.gear>0?fast*(cockpit?.007:.002)*cut:0,.043);
   set(this.turbo.f.frequency,1500+1760*this.boost+410*rev,.05);
   set(this.turbo.g.gain,c.no==='88'?.060*this.boost+.113*this.release:c.no==='1'?.032*this.boost+.060*this.release:0,.045);
  }
  if(this.rewindMuted!==rew){this.rewindMuted=rew;this.refreshMaster();}
  const pavement=clamp(1-a.grassFraction-a.gravelFraction,0,1);
  const scrub=clamp(Math.max(a.slip*.96,Math.abs(a.wheelSlip||0)*.84)-.08,0,1)*pavement*clamp(Math.abs(a.u)/7,0,1);
  const latPan=clamp(-(a.ay||0)/14,-1,1);
  set(this.tyre.g.gain,Math.pow(scrub,1.35)*(cockpit?.25:.42),.075);
  set(this.tyre.f.frequency,(cockpit?1720:2400)+scrub*1350,.10);
  set(this.tyre.source.playbackRate,.82+.27*scrub+.08*fast,.12);
  set(this.tyre.p.pan,latPan*(cockpit?.40:.58),.065);
  const bite=clamp((scrub-.24)/.76,0,1);
  set(this.tyreBite.g.gain,bite*bite*(cockpit?.09:.16),.065);
  set(this.tyreBite.f.frequency,(cockpit?2050:2650)+scrub*820,.09);
  const buffet=.90+.10*Math.sin(t*7.3)*Math.sin(t*2.9);
  set(this.wind.g.gain,fast*fast*[.15,.098,.20,.24][cam]*buffet,.085);
  set(this.wind.f.frequency,[850,430,1200,1560][cam]+fast*175,.09);
  const windTop=fast**2.5*[.057,.018,.075,.090][cam]*buffet,spread=[.52,.72,.58,.68][cam];
  set(this.windEdge.g.gain,windTop*(1-spread)*(c.no==='1'?.72:1),.09);
  set(this.windEdge.f.frequency,1140+fast*840,.10);
  this.sideAir.forEach(({f,g,p},i)=>{
   const yawBias=1+(i===0?-1:1)*latPan*.18;
   set(f.frequency,(1240+i*235+fast*920)*clamp(yawBias,.86,1.16),.10);
   set(g.gain,windTop*spread*(cockpit?.71:.77)*clamp(yawBias,.82,1.18),.09);
   set(p.pan,(i===0?-1:1)*(cockpit?.54:.70),.065);
  });
  set(this.ambient.g.gain,rew?0:(cockpit?.0045:.011)*(1-.65*fast),.20);
  set(this.road.g.gain,fast*(.058+.16*a.roughness)*(cockpit?1:.84),.035);
  set(this.road.f.frequency,105+fast*115+a.roughness*85,.045);
  set(this.pavement.g.gain,fast*(.022+.058*a.roughness)*pavement*(cam===3?1.34:1),.047);
  const suspLoad=clamp(Math.abs(a.heaveRate||0)*1.35+a.roughness*.55,0,1)*clamp(speed/10,0,1);
  set(this.susp.g.gain,rew?0:suspLoad*(cockpit?.12:.075),.030);
  set(this.susp.f.frequency,72+fast*32+suspLoad*24,.045);
  const kerbRumble=clamp((a.kerbFraction||0)*1.6,0,1)*(.55+(a.kerbShock||0)*.75)*clamp(speed/14,0,1);
  set(this.kerbThump.g.gain,rew?0:kerbRumble*(cockpit?.24:.18),.025);
  set(this.kerbThump.f.frequency,86+fast*48+(a.kerbShock||0)*22,.035);
  const scraping=clamp((a.railRub||0)*1.17,0,1);
  set(this.scrape.g.gain,rew?0:scraping*(cockpit?.49:.56),.025);
  set(this.scrape.f1.frequency,151+fast*108,.04);
  set(this.scrape.f2.frequency,449+fast*287,.04);
  set(this.scrape.p.pan,clamp(a.rubPan??a.barrierPan??0,-1,1)*(cockpit?.62:.78),.03);
  set(this.bump.g.gain,!rew&&!p&&a.shift>.06?.21*(c.no==='111' ? .76 : 1):0,.016);
  const antiLock=clamp(Math.max(a.absF||0,a.absR||0)*2.6,0,1);
  const absLevel=brake*antiLock*clamp(speed/14,0,1);
  set(this.abs.g.gain,absLevel*.095,.012);
  set(this.absDepth.gain,absLevel*.050,.012);
  const roll=clamp(speed/42,0,1.32),kinds=a.contacts||[0,0,0,0];
  const ride=a.ride||[0,0,0,0],rideRate=a.rideRate||[0,0,0,0];
  const on=kind=>kind===1||kind===5?'kerb':kind===2?'grass':kind===3?'gravel':'';
  const kerbShock=a.kerbShock||0;
  const latSlip=Math.abs(a.v||0)/Math.max(5,speed);
  set(this.contactFilter.frequency,cockpit?2350:5100,.045);
  set(this.kerbFilter.frequency,(cockpit?760:1180)+260*fast,.055);
  for(const [name,layer] of Object.entries(this.surfaceLoops)){
   let count=0,side=0,bumpEnergy=0;
   for(let i=0;i<4;i++)if(on(kinds[i])===name){
    const weight=kinds[i]===5?.43:1;
    count+=weight;side+=(i<2?-1:1)*weight;
    bumpEnergy+=Math.abs(rideRate[i]||0)*weight;
   }
   const undulate=count?clamp(.62+bumpEnergy/count*.36+a.roughness*.34,.55,1.45):1;
   const intensity=name==='kerb'?.135*(.64+kerbShock*.58):name==='grass'?.155*undulate:name==='gravel'?.178*(undulate+latSlip*.35):.115*undulate;
   set(layer.gain.gain,rew?0:count*roll*intensity,.032);
   set(layer.source.playbackRate,name==='kerb'?clamp(.72+speed*.0095,.75,1.42):clamp(.78+speed*.0125,.81,1.68),.038);
   set(layer.pan.pan,count?side/count*(cockpit?.56:.76):0,.032);
  }
  // Stereo undulating grass rustle + earth thuds, and gravel bulldozing/stone churn
  const sideGrass=[0,0],sideGravel=[0,0],sideBump=[0,0];
  let maxDeflect=0,deflectSide=0;
  const frontArm=c.wb*(1-c.front),rearArm=c.wb*c.front;
  for(let i=0;i<4;i++){
   const sIdx=i<2?0:1,side=i<2?-1:1,arm=(i&1)?-rearArm:frontArm;
   const bump=clamp(Math.abs(rideRate[i]||0)*.48+Math.abs(ride[i]||0)*3.8,0,1.4);
   sideBump[sIdx]=Math.max(sideBump[sIdx],bump);
   if(kinds[i]===2)sideGrass[sIdx]+=.5;
   if(kinds[i]===3)sideGravel[sIdx]+=.5;
   const body=(a.heave||0)+side*(c.halfTrack?.[i%2]??.827)*(a.roll||0)-arm*(a.pitch||0);
   const defl=(ride[i]||0)-body;
   if(defl>maxDeflect){maxDeflect=defl;deflectSide=side;}
  }
  const grassTotal=a.grassFraction||0,gravelTotal=a.gravelFraction||0;
  const dig=clamp((Math.abs(a.omegaR*.338-a.u)-.7)/7,0,1)*clamp((16-speed)/9,0,1);
  const turfMotion=Math.max(roll,dig);
  for(let sIdx=0;sIdx<2;sIdx++){
   const gLvl=rew?0:sideGrass[sIdx]*turfMotion*(.45+.55*sideBump[sIdx])*(cockpit?.058:.095);
   set(this.grassRustle[sIdx].g.gain,gLvl,.032);
   set(this.grassRustle[sIdx].f.frequency,(cockpit?2350:3450)+speed*22+sideBump[sIdx]*480,.045);
   const grvDrive=sideGravel[sIdx]*roll*(.62+.42*sideBump[sIdx]+latSlip*.65);
   set(this.gravelChurn[sIdx].low.g.gain,rew?0:grvDrive*(cockpit?.165:.135),.030);
   set(this.gravelChurn[sIdx].low.f.frequency,165+speed*2.4+sideBump[sIdx]*55,.040);
   set(this.gravelChurn[sIdx].hi.g.gain,rew?0:grvDrive*(cockpit?.095:.145),.030);
   set(this.gravelChurn[sIdx].hi.f.frequency,(cockpit?1450:2250)+speed*18+latSlip*420,.040);
  }
  set(this.grassEarth.g.gain,rew?0:grassTotal*turfMotion*(.35+.75*a.roughness+Math.abs(a.heaveRate||0)*.55)*(cockpit?.15:.10),.032);
  set(this.grassEarth.f.frequency,96+speed*1.6+a.roughness*44,.045);
  // Continuous underbody / carbon splitter & floor ground scrape
  const bellySink=gravelTotal*.046+grassTotal*.022+(a.kerbFraction||0)*.015;
  const scrapeDepth=clamp((maxDeflect+bellySink-.072)/.075,0,1);
  const underActive=speed>2?Math.max(a.floorRub||0,scrapeDepth*clamp(speed/24,.25,1.15)*clamp(.68+.19*Math.abs(a.heaveRate||0)+.32*a.roughness,.58,1.14)):0;
  set(this.underScrape.shoe.playbackRate,.60+fast*.85,.051);
  set(this.underScrape.bodyG.gain,rew?0:underActive*(cockpit?1.30:1.06),.024);
  set(this.underScrape.bodyF.frequency,98+fast*49+a.roughness*29,.035);
  set(this.underScrape.gritG.gain,rew?0:underActive*(cockpit?.32:.45),.024);
  set(this.underScrape.f1.frequency,245+fast*129+gravelTotal*63,.035);
  set(this.underScrape.f2.frequency,568+fast*221,.035);
  set(this.underScrape.p.pan,deflectSide*(cockpit?.45:.62),.035);
  // Per-wheel stochastic stone/debris impacts + speed-locked rhythmic kerb ribs
  const kerbBusHz=(cockpit?640:1280)+speed*11+(a.kerbShock||0)*320;
  for(let i=0;i<2;i++)set(this.kerbPool[i].f.frequency,kerbBusHz,.045);
  const stoneArchHz=cockpit?1750:2350;
  for(let i=0;i<2;i++)set(this.stonePool[i].f.frequency,stoneArchHz,.06);
  const kerbStep=speed*dt/0.52;
  for(let i=0;i<4;i++){
   const k=kinds[i],event=a.contactEvents?.[i]||0,kind=on(k);
   if(!rew&&event>this.contactEvents[i]&&kind&&t-this.lastContact[i]>.060){
    const impact=kind==='kerb'?(k===5?.18:.34)*(.84+kerbShock*.42):
      (kind==='grass'?.24:.40)*(.65+a.roughness*.6);
    this.surfaceImpact(kind,i<2?-.60:.60,roll*impact,speed);
    this.lastContact[i]=t;
   }
   this.contactEvents[i]=event;
   // Tyre debris pickup & shedding (sticky slicks fling gravel into wheel wells even after returning to asphalt)
   if(k===3)this.tyreDebris[i]=Math.min(1,this.tyreDebris[i]+dt*3.2);
   else if(k===2)this.tyreDebris[i]=Math.min(.55,this.tyreDebris[i]+dt*1.1);
   else this.tyreDebris[i]=Math.max(0,this.tyreDebris[i]-dt*(.36+.014*speed));
   if(!rew&&speed>3.5){
    const wheelEnergy=clamp(speed/32,.18,1.35)*(1+latSlip*.95+Math.abs(a.wheelSlip||0)*.7);
    const stoneRate=k===3?26*wheelEnergy:k===2?6.8*wheelEnergy:this.tyreDebris[i]>.06?11*this.tyreDebris[i]*clamp(speed/28,.2,1.2):0;
    if(stoneRate>0&&Math.random()<1-Math.exp(-stoneRate*dt)){
     const isGrv=k===3||this.tyreDebris[i]>.35;
     const str=(.34+.66*Math.random())*clamp(speed/34,.25,1.15)*(k===3?1:k===2?.62:.55*this.tyreDebris[i]+.25);
     this.stoneImpact(i,isGrv,str,speed,cockpit);
    }
    // Rhythmic kerb ribs (cuts immediately when tire leaves kerb)
    if(k===1||k===5){
     const prev=Math.floor(this.kerbPhase[i]);
     this.kerbPhase[i]+=kerbStep;
     if(Math.floor(this.kerbPhase[i])>prev){
      this.kerbRibHit(i,k===5,speed,kerbShock,cockpit);
     }
    }
   }
  }
  const barrier=a.barrierEvent||0;
  if(!rew&&barrier>this.barrierEvent){
   const strength=clamp(a.barrierStrength||0,0,1),pan=clamp(a.barrierPan||0,-1,1);
   this.bodyStrike('rail',pan,strength,cockpit);
  }
  this.barrierEvent=barrier;
  const bottom=a.bottomEvent||0;
  if(!rew&&bottom>this.bottomEvent)this.bodyStrike('floor',a.bottomSide*.37,clamp(a.bottomStrength||0,0,1),cockpit);
  this.bottomEvent=bottom;
 }
}
