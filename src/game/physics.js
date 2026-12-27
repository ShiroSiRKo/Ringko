const CARS=[
 {no:'3',make:'Mercedes-AMG',model:'GT3',team:'Mercedes-AMG Team Verstappen Racing',driver:'Max Verstappen · Lucas Auer · Jules Gounon · Daniel Juncadella',engine:'6.2 L · V8',color:0x152d56,accent:0xfd433a,trim:0xffcc48,mass:1370,front:.49,wb:2.63,halfWidth:.995,halfLength:2.31,yawFactor:.217,torque:614,red:7450,final:3.72,ratios:[2.3825,1.7312,1.3672,1.137,.986,.868],upshiftKph:[101,139,174,210,243],cd:1.00,down:1.94,mu:1.67,cyl:8},
 {no:'911',make:'Porsche',model:'911 GT3 R',team:'Manthey · Grello',driver:'Kévin Estre · Ayhancan Güven · Thomas Preining',engine:'4.2 L · 水平对置六缸',color:0xe7ed25,accent:0x398534,trim:0x192f27,mass:1355,front:.43,wb:2.507,frontRoll:.48,yawResponse:1.085,releaseDamping:3.35,halfWidth:.975,halfLength:2.32,yawFactor:.228,torque:495,red:9250,final:3.95,ratios:[2.7318,1.9815,1.5808,1.314,1.143,1.006],upshiftKph:[103,140,175,211,244],cd:1.045,down:1.98,mu:1.67,cyl:6},
 {no:'1',make:'BMW',model:'M4 GT3 EVO',team:'ROWE Racing',driver:'Augusto Farfus · Raffaele Marciello · Kelvin van der Linde · Jordan Pepper',engine:'3.0 L · 双涡轮直六',color:0xf3e9dc,accent:0xd5243b,trim:0x32363d,mass:1360,front:.51,wb:2.92,frontRoll:.51,halfWidth:1.00,halfLength:2.46,yawFactor:.219,torque:659,red:7150,final:3.52,ratios:[2.4653,1.7686,1.4027,1.16,1.005,.889],upshiftKph:[99,138,174,210,243],cd:1.010,down:1.98,mu:1.673,cyl:6},
 // R4 body envelope excluding mirrors. Power, mass, gearing and balance are gameplay estimates.
 {no:'88',make:'Aston Martin',model:'Vantage GT3',team:'草上飞 · Grass Wonder',driver:'',engine:'4.0 L · 双涡轮 V8',color:0x172653,accent:0xa04531,trim:0xe7bb6d,mass:1350,front:.5,wb:2.705,halfTrack:[.853,.845],halfWidth:1.002,halfLength:2.287,yawFactor:.218,torque:640,red:7300,final:3.64,ratios:[2.425,1.764,1.395,1.153,.986,.875],upshiftKph:[99,137,173,210,246],cd:1.015,down:1.965,mu:1.665,cyl:8}
];
// Gameplay estimates, not official homologation or telemetry. Torque fractions
// at 0, 20, 40, 60, 80 and 100 percent of redline. LSD preload is tyre force.
const Chassis={
 '3':{curve:[.47,.68,.86,.99,1,.81],response:14.5,drag:17,shift:.082,cf:13.7,cr:15.9,fall:.142,relax:.64,inertia:2.38,preload:230,diff:134,lock:.19,coast:.13,cg:.303,aero:.457,spring:104,damper:3.35,rack:.98,grip:1.047,yawRoom:.031},
 // Retain the rear-biased chassis and quick response. Limit sustained high-rpm output.
 '911':{curve:[.46,.61,.77,.895,.96,.844],response:16.4,drag:18,shift:.075,cf:14.9,cr:16.3,fall:.153,relax:.51,inertia:2.08,preload:160,diff:98,lock:.155,coast:.08,cg:.279,aero:.418,spring:111,damper:3.42,rack:1.04,grip:1.058,yawRoom:.013},
 '1':{curve:[.5,.67,.982,1,.968,.798],response:15,drag:14,shift:.078,cf:13.75,cr:16.1,fall:.136,relax:.73,inertia:2.5,preload:270,diff:151,lock:.22,coast:.155,cg:.319,aero:.466,spring:99,damper:3.56,rack:.982,grip:1.048,yawRoom:.022},
 '88':{curve:[.45,.6,.88,1,.981,.80],response:10,drag:16,shift:.076,cf:14.3,cr:15.7,fall:.157,relax:.57,inertia:2.29,preload:194,diff:115,lock:.172,coast:.112,cg:.295,aero:.461,spring:108,damper:3.3,rack:1.01,grip:1.039,yawRoom:.044}
};
const DT=1/120;
const TYRE_RADIUS=.338,RPM_PER_MPS=60/(2*Math.PI*TYRE_RADIUS);
// Use the same rounded ground speed as the HUD when choosing an upshift.
const speedometer=speed=>Math.round(speed*3.6);
const gearRpm=(speed,gear,c)=>Math.abs(speed)*RPM_PER_MPS*c.ratios[gear-1]*c.final;
function spawnCar(){
 const s=Course.pitLead+(Course.pit.L-Course.pitLead)*.42,p=Course.pit.at(s);
 return {s,d:0,yaw:p.yaw,u:0,v:0,r:0,steer:0,rackRate:0,gear:1,rpm:1350,shift:0,clock:0,lap:0,gates:0,inPit:true,invalid:false,rewound:false,recovered:false,last:0,lastClean:false,split:0,splitAt:-20,splitNo:0,ax:0,ay:0,slip:0,gas:0,brake:0,hit:0,barrierEvent:0,barrierStrength:0,barrierPan:0,surface:'维修区',lastLap:0,roll:0,rollRate:0,pitch:0,pitchRate:0,heave:0,heaveRate:0,roughness:0,grassFraction:0,kerbFraction:0,gravelFraction:0,sectorTimes:[],trapSpeeds:[],omegaF:0,omegaR:0,tcCut:0,absF:0,absR:0,bcCut:0,wheelSlip:0,ride:[0,0,0,0],rideRate:[0,0,0,0]};
}
function flyingCar(c){
 const a=spawnCar(),s=Course.finish-165,p=Course.road.at(s),u=205/3.6;
 let gear=1;while(gear<6&&speedometer(u)>=c.upshiftKph[gear-1])gear++;
 return Object.assign(a,{s,u,yaw:p.yaw,gear,rpm:gearRpm(u,gear,c),omegaF:u/.338,omegaR:u/.338,inPit:false,armed:true,surface:'沥青'});
}
function shiftGear(a,dir,c,interruption=Chassis[c.no].shift+.022){
 if(a.shift>0)return;
 const next=clamp(a.gear+dir,-1,6);
 if(next<=0&&Math.hypot(a.u,a.v)>2.2)return;
 if(next>0&&gearRpm(a.u,next,c)>c.red*1.02)return;
 if(next!==a.gear){a.gear=next;a.shift=interruption;return true;}
}
function finishLap(a,remain,pit){
 let result=null;
 if(a.lap&&a.gates===Course.gates.length){
   a.last=a.clock-remain;a.lastLap=a.lap;a.lastClean=!(pit||a.invalid||a.rewound||a.recovered);
   result={time:a.last,valid:a.lastClean,lap:a.lap,splits:a.sectorTimes.concat(a.last),
     speeds:a.trapSpeeds.slice(),reason:pit?'pit':a.invalid?'off':a.rewound?'rewind':a.recovered?'recover':''};
 }
 if(!pit){
   // Reversing over the stripe and recrossing cannot reset a live clock.
   if(!a.armed&&a.gates!==Course.gates.length)return null;
   a.lap=a.lastLap+1;a.clock=remain;
 }else{
   a.lap=0;a.clock=0;
 }
 a.armed=false;a.invalid=false;a.rewound=false;a.recovered=false;
 a.gates=0;a.sectorTimes=[];a.trapSpeeds=[];a.splitAt=-20;a.splitNo=0;
 return result;
}
function advanceClock(a,old,next,dt,initialSpeed){
 if(a.lap)a.clock+=dt;
 if(next<=old)return null;
 const gate=Course.gates[a.gates];
 if(old<gate&&next>=gate){
   const f=(gate-old)/(next-old);
   a.gates++;a.split=a.clock-(1-f)*dt;a.splitNo=a.gates;a.splitAt=a.clock;
   if(a.lap){
     a.sectorTimes=a.sectorTimes.concat(a.split);
     a.trapSpeeds=a.trapSpeeds.concat(3.6*mix(initialSpeed,Math.hypot(a.u,a.v),f));
   }
 }
 if(old<Course.finish&&next>=Course.finish)
   return finishLap(a,dt*(next-Course.finish)/(next-old),false);
 return null;
}
function drive(a,c,input,dt=DT){
 const path=a.inPit?Course.pit:Course.road,p=path.at(a.s), speed=Math.hypot(a.u,a.v),he=angle(a.yaw-p.yaw);
 const cfg=Chassis[c.no];
 const stability=(input.esc??0)/3;
 const highSpeed=smooth(clamp((speed-8)/23,0,1));
 // Steering commands a rack position, never a target heading or sideslip.
 // A fixed key at fixed speed holds a fixed angle even when the rear slips.
 const fast=smooth(clamp((speed-37)/33,0,1));
 const stick=clamp(input.steer,-1,1);
 const digital=!input.analog;
 const keyLock=Math.min(.59*cfg.rack,Math.atan(11.1*c.wb/Math.max(1,speed*speed))+(.082+.066*smooth(clamp((speed-20)/13,0,1)))*cfg.rack);
 const padLock=mix(.59,.215,highSpeed)*cfg.rack;
 const command=stick*(1-.26*fast*(1-Math.abs(stick)));
 const softLock=mix(keyLock*1.08,padLock,highSpeed);
 const x=Math.abs(command)*padLock/softLock;
 const padTarget=Math.sign(command)*softLock*(x<=.78?x:.78+.28*Math.tanh((x-.78)/.28));
 const target=digital?stick*keyLock:padTarget;
 const returning=!stick||stick*a.steer<0;
 const response=digital?1:(.55+.65*(input.filter??.58));
 const tau=(returning?mix(.034,.039,highSpeed):mix(.060,.068,highSpeed))*response;
 const rate=digital?(returning?mix(2.32,1.48,highSpeed):mix(1.70,.625,highSpeed)):mix(2.22,1.5,highSpeed);
 // Limit acceleration as well as angular velocity on both devices. Prevent
 // coasting further into a turn on release and crossing centre uncommanded.
 const reversing=stick*a.steer<0;
 const error=(reversing?0:target)-a.steer,desired=clamp(error/(reversing?dt:tau),-rate,rate);
 const prev=(a.rackRate||0)*Math.sign(error)>0?a.rackRate:0;
 const ramp=mix(23.4,digital?7.8:15.2,highSpeed)*(returning?2.4:1);
 const move=prev+clamp(desired-prev,-ramp*dt,ramp*dt);
 a.rackRate=Math.sign(error)*Math.min(Math.abs(error)/dt,Math.abs(move));
 a.steer+=a.rackRate*dt;
 if(Math.abs(a.steer)<1e-6){a.steer=0;a.rackRate=0;}
 a.gas=mix(a.gas,input.gas,1-Math.exp(-dt*12));a.brake=mix(a.brake,input.brake,1-Math.exp(-dt*19));
 a.shift=Math.max(0,a.shift-dt);a.hit=Math.max(0,a.hit-dt);
 a.manualHold=Math.max(0,(a.manualHold||0)-dt);
 if(input.auto&&a.shift===0&&a.gear>0&&(a.manualHold===0||gearRpm(a.u,a.gear,c)>c.red*.993||gearRpm(a.u,a.gear,c)<c.red*.29)){
  const roadRPM=gearRpm(a.u,a.gear,c);
  if(a.gear<6&&a.u>.88*speed&&(speedometer(speed)>=c.upshiftKph[a.gear-1]||roadRPM>=c.red*.995)){
   shiftGear(a,1,c,cfg.shift);
   a.rpm=Math.min(a.rpm,gearRpm(a.u,a.gear,c));
  }else if(a.gear>1&&roadRPM<c.red*(a.brake>.24?.677:.575)
     &&gearRpm(a.u,a.gear-1,c)<c.red*.905
     &&speedometer(speed)<c.upshiftKph[a.gear-2]-4){
   shiftGear(a,-1,c);
  }
 }
 const ratio=a.gear>0?c.ratios[a.gear-1]*c.final:(a.gear===-1?-3.1*c.final:0);
 const wheel=TYRE_RADIUS;
 const wheelRpm=Math.abs(a.omegaR)*60/(2*Math.PI)*Math.abs(ratio);
 const crawl=1-smooth(clamp((speed-2)/8,0,1));
 const looseRear=a.contacts?.[1]===2&&a.contacts?.[3]===2&&!a.inPit;
 const clutchRPM=1250+a.gas*(1050+(looseRear?1450*crawl:0));
 const rpmGoal=ratio?Math.max(clutchRPM,wheelRpm):1250+a.gas*(c.red-1450);
 a.rpm=mix(a.rpm,clamp(rpmGoal,1100,c.red*1.03),1-Math.exp(-dt*24));
 const band=clamp(a.rpm/c.red*5,0,4.9999),bin=Math.floor(band);
 const torque=c.torque*mix(cfg.curve[bin],cfg.curve[bin+1],band-bin);
 a.throttle=mix(a.throttle||0,a.gas,1-Math.exp(-dt*(a.gas<a.throttle?25:cfg.response)));
 const pitLimited=a.inPit&&Course.pitLimited(a.s);
 let driveForce=a.shift||a.rpm>=c.red||(pitLimited&&speed>16.45||a.gear<0&&a.u< -13)?0:torque*ratio*.91/wheel*a.throttle;
 const air=.5*1.21*speed*speed,weight=c.mass*9.81;
 // The wings see forward airflow. At large sideslip the floor and rear
 // wing lose more of their vertical load than the nose. No steering history
 // or spin trigger is involved. Coefficients are game estimates.
 const flowYaw=Math.atan2(Math.abs(a.v),Math.max(4,a.u));
 const disturbed=smooth(clamp((flowYaw-.092)/.22,0,1));
 const dynamic=.5*1.21*Math.max(0,a.u)**2*c.down;
 const frontDown=dynamic*cfg.aero*(1-.10*disturbed);
 const down=frontDown+dynamic*(1-cfg.aero)*(1-.56*disturbed);
 const tangentSpeed=a.u*Math.cos(he)-a.v*Math.sin(he);
 const crestLoad=c.mass*clamp(tangentSpeed*tangentSpeed*p.vertK,-5.5,7);
 const totalLoad=weight+down+crestLoad;
 const transfer=c.mass*(a.transferAx??a.ax)*cfg.cg/c.wb;
 const loadF=clamp((weight+crestLoad)*c.front+frontDown-transfer,.17*totalLoad,.83*totalLoad);
 const loadR=totalLoad-loadF;
 const frontArm=c.wb*(1-c.front),rearArm=c.wb*c.front;
 // Each contact patch contributes a load-sensitive force limit. A wheel
 // touching the verge loses grip before the entire car crosses the edge.
 const lateralTransfer=c.mass*a.ay*cfg.cg/1.65, nominal=weight*.25;
 const slickGain=1+.175*smooth(clamp((speed-22)/38,0,1));
 let groundDrag=0,groundYaw=0;
 let heaveForce=0,rollMoment=0,pitchMoment=0,roadShock=0,kerbShock=0;
 let grassWheels=0,gravelWheels=0,kerbWheels=0,apronWheels=0;
 const ride=[0,0,0,0],rideRate=[0,0,0,0];
 const contacts=[0,0,0,0],contactEvents=(a.contactEvents||[0,0,0,0]).slice();
 let bottomLoad=0,bottomSide=0;
 const caps=[],offsets=[];
 let lipX=0,lipY=0,lipYaw=0;
 const spring=c.mass*cfg.spring,damper=c.mass*cfg.damper;
 function axleCapacity(load,share,arm){
   const track=c.halfTrack?.[arm>0?0:1]??.827;
   let patchLoad=0;
   for(const side of [-1,1]){
     const normal=clamp(load*.5-side*lateralTransfer*share,.06*load,.94*load);
     const [station,offset]=Course.wheelPosition(path,p,a.s,a.d,a.yaw,arm,side*track);
     const point=path.at(station),contact=Course.wheelSurface(point,station,offset,a.inPit);
     // An exit infringement is a warning on the out lap, never a penalty for passing traffic.
     if(a.exiting&&!a.crossedExit&&side<0){
       const st=a.inPit?Course.exitProjection(station,offset):{s:station,d:offset};
       if(st.s>=Course.exitStripeStart&&st.s<Course.exitStripeEnd&&st.d<Course.exitStripe(st.s)-.07)
         a.crossedExit=true;
     }
     const rear=arm<0,corner=(side>0?2:0)+(rear?1:0);
      contacts[corner]=contact.kind;
     if(speed>3&&[1,2,3,5].includes(contact.kind)&&contact.kind!==(a.contacts?.[corner]||0))
      contactEvents[corner]++;
     // The round tyre rolls onto a lip over its contact length. A displaced
     // wheel then loads its own spring and damper, including on rebound.
     const base=a.ride[corner],rate=a.rideRate[corner],tyreError=contact.h-base;
     const wheelRate=clamp(rate+(tyreError*4200-rate*65)*dt,-5.5,5.5);
     const wheelTravel=base+wheelRate*dt;
     ride[corner]=wheelTravel;rideRate[corner]=wheelRate;
     const body=a.heave+side*track*a.roll-arm*a.pitch;
     const bodyRate=a.heaveRate+side*track*a.rollRate-arm*a.pitchRate;
     const deflection=wheelTravel-body;
     const intrusion=deflection+(contact.kind===1?.014:contact.kind===3?.028:contact.kind===2?.013:0);
     if(intrusion>bottomLoad){bottomLoad=intrusion;bottomSide=side;}
     const bumpStop=Math.max(0,deflection-.095)*spring*1.6;
     const springForce=clamp(deflection*spring+(wheelRate-bodyRate)*damper+bumpStop,-nominal*.84,nominal*2.15);
     heaveForce+=springForce;
     rollMoment+=springForce*side*track;
     pitchMoment-=springForce*arm;
     roadShock=Math.max(roadShock,Math.abs(wheelRate)*.19+Math.abs(tyreError)*2.6);
     const turf=contact.kind===2&&!a.inPit;
     if(contact.kind===2)grassWheels++;
     if(turf){
      const travelLoss=clamp(Math.abs(wheelRate)*.061+Math.abs(tyreError)*.59,0,.29);
      const trail=nominal*(.033+.050*(1-crawl)+.000042*speed*speed+travelLoss*(.54-.38*crawl))*clamp(normal/nominal,.45,1.26);
      groundDrag+=trail;
      groundYaw+=side*track*trail*Math.tanh(a.u/3);
     }
     if(contact.kind===1){
      kerbWheels++;
      // Lateral component of the raised surface normal, in vehicle axes.
      const slope=(Course.wheelSurface(point,station,offset+.078,a.inPit).h-Course.wheelSurface(point,station,offset-.078,a.inPit).h)/.156;
      // Both components of the surface normal, rotated into vehicle axes.
      // Sample along the path only on a raised strip, never on ordinary asphalt.
      const high=!!contact.sausage;
      const sample=ds=>Course.wheelSurface(path.at(station+ds),station+ds,offset,false).h;
      const pitch=clamp((sample(.18)-sample(-.18))/.36,-.48,.48);
      const rad=a.yaw-point.yaw,cs=Math.cos(rad),sn=Math.sin(rad);
      const load=normal*clamp(1+.12*wheelRate+2.6*tyreError,.18,1.95)*clamp(speed/4,0,1);
      const push=-clamp(slope,-.87,.87)*load*(high?.98:.74);
      const forward=-pitch*load;
      // Compression dissipates energy. Its off-centre application yaws the
      // chassis, without any steering override or timer attached to a corner.
      const loss=clamp(.048*Math.abs(wheelRate)+.92*Math.abs(tyreError),0,.46);
      const resisting=load*loss*(high?1.18:.32)*Math.tanh(a.u/3);
      const dx=forward*cs+push*sn-resisting,dy=push*cs-forward*sn;
      lipX+=dx;lipY+=dy;lipYaw+=dy*arm-dx*side*track;
      kerbShock=Math.max(kerbShock,Math.abs(wheelRate)*.23+Math.max(0,deflection)*2.2);
     }
     if(contact.kind===4||contact.kind===5)apronWheels++;if(contact.kind===3)gravelWheels++;
     // Use tyre travel and impact velocity to redistribute load across an
     // axle. Chassis forces already include pitch and roll transfer above.
     const impact=wheelTravel*2.4+wheelRate*.085;
     // Negative suspension travel after a hard landing also reduces
      // traction on the following asphalt while the contact patch unloads.
      const rebounding=base>.012||rate< -1.45;
      const extension=rebounding?clamp((body-wheelTravel-.013)*9,0,.61):0;
      const unload=contact.sausage?clamp(1-.129*Math.abs(wheelRate)-1.9*Math.abs(tyreError),.18,1):
        1-Math.max(extension,clamp((-rate-1.45)*.14,0,.44));
      const gripLoad=normal*unload*(turf?clamp(.96+impact-Math.abs(wheelRate)*.12,.51,1.04):clamp(1+impact,.72,1.32));
     patchLoad+=gripLoad;
     const asphaltGrip=slickGain*(rear?1+.017*fast:1);
     const friction=contact.kind===0?contact.grip*asphaltGrip:contact.grip*(turf?1+.24*crawl:1);
     offsets[corner]=side*track;
     caps[corner]=friction*gripLoad*clamp((gripLoad/nominal)**(-.065),.88,1.12);
   }
   const rebound=clamp(patchLoad/load,.74,1.04);
   const scale=c.mu*load/patchLoad*rebound*(arm<0?cfg.grip:1);
   const idx=arm>0?0:1;caps[idx]*=scale;caps[idx+2]*=scale;
   return caps[idx]+caps[idx+2];
 }
 // Wider rear slicks retain more combined grip as the driven axle starts to slide.
 const capF=axleCapacity(loadF,c.frontRoll??.53,frontArm),capR=axleCapacity(loadR,1-(c.frontRoll??.53),-rearArm);
 a.grassFraction=grassWheels*.25;a.kerbFraction=kerbWheels*.25;
 a.kerbShock=mix(a.kerbShock||0,clamp(kerbShock,0,1),.24);
 a.contacts=contacts;a.contactEvents=contactEvents;
 if(a.lap&&!a.inPit&&grassWheels+gravelWheels===contacts.length)a.invalid=true;
 a.bottomTimer=Math.max(0,(a.bottomTimer||0)-dt);
 // Preserve short contacts across render frames. Rearm only after unloading.
 a.floorRub=Math.max((a.floorRub||0)*Math.exp(-dt/.096),clamp((bottomLoad-.046)/.052,0,1)*clamp((speed-2)/12,0,1));
 if(bottomLoad<.045)a.floorLoaded=false;
 if(bottomLoad>.063&&speed>4&&!a.floorLoaded&&a.bottomTimer===0){
   a.floorLoaded=true;
   a.bottomEvent=(a.bottomEvent||0)+1;a.bottomSide=bottomSide;a.bottomStrength=clamp((bottomLoad-.052)*16,.22,1);
   a.bottomTimer=.19;
 }
 a.surface=a.inPit?'维修区':grassWheels?'草地':kerbWheels?'路肩':apronWheels?'缓冲铺装':'沥青';
 a.gravelFraction=gravelWheels*.25;if(gravelWheels&&!grassWheels)a.surface='砂石';
 const co=Math.cos(a.steer),si=Math.sin(a.steer);
 const frontV=a.v+a.r*frontArm,rearV=a.v-a.r*rearArm;

 const tc=input.tc??2,abs=input.abs??2,bc=input.bc??1;
 const pressureBias=(input.bias??55)/100;
 const bias=mix(pressureBias,clamp(capF/(capF+capR)+.036,.49,.76),abs?smooth(clamp((speed-21)/31,0,1))*.76:0);
 // FL, RL, FR, RR, matching the renderer and contact event layout.
 // Allocate new arrays per tick so rewind snapshots remain immutable.
 const omega=a.wheelOmega?.slice()||[a.omegaF,a.omegaR,a.omegaF,a.omegaR];
 const alpha=[],release=[],tread=[],slips=[],locks=[];
 for(let i=0;i<4;i++){
   const rear=i%2,along=a.u-a.r*offsets[i],across=rear?rearV:frontV;
   const u=rear?along:along*co+across*si,v=rear?across:across*co-along*si;
   const raw=-Math.atan2(v,Math.max(2.6,Math.abs(u)));
   // Relaxation length in metres. Blend to immediate contact at walking speed.
   const ease=mix(1,1-Math.exp(-dt*Math.max(6,Math.abs(u))/cfg.relax),smooth(clamp((speed-4)/7,0,1)));
   alpha[i]=mix(a.patchAngles?.[i]||0,raw,ease);tread[i]=u;
   slips[i]=(omega[i]*wheel-u)/Math.max(3,Math.abs(u));
   locks[i]=clamp(-slips[i]*Math.sign(u),0,1);
 }
 const driveSign=Math.sign(ratio||1);
 const kDrive=Math.max(slips[1]*driveSign,slips[3]*driveSign);
 const rearAngle=Math.abs((alpha[1]+alpha[3])*.5);
 // The unloaded inside wheel may spin well before its partner. Modulate
 // drive against both tyres, retaining a safety margin for runaway slip.
 const loaded=driveSign*(slips[1]*caps[1]+slips[3]*caps[3])/Math.max(1,capR);
 const turnLoad=smooth(clamp((Math.abs(a.ay)-3)/8,0,1))*(1-smooth(clamp((speed-22)/12,0,1)));
 // Smaller steering requests keep the normal TC margin for fine corrections.
 const powerTurn=turnLoad*smooth(clamp((Math.abs(stick)-.21)/.43,0,1));
 const sensed=mix(kDrive,loaded,.80*powerTurn);
 // Let the driven wheels clear loose turf at walking speed, even with TC on.
 const dig=looseRear?crawl*smooth(clamp((a.gas-.25)/.65,0,1)):0;
 const tcTarget=dig*[0,2.6,1.94,1.38][tc]+[0,.195,.144,.102][tc]+powerTurn*[0,.048,.044,.041][tc];
 const tcDemand=tc&&driveForce?clamp((sensed-tcTarget)*4.35,0,.94):0;
 a.tcCut=mix(a.tcCut,tcDemand,1-Math.exp(-dt*(tcDemand>a.tcCut?65:11)));
 const activeBrake=a.brake>.025&&speed>3;
 for(let i=0;i<4;i++){
   const request=abs&&activeBrake?clamp((locks[i]-[0,.155,.11,.078][abs])*6.4,0,.975):0;
   const old=a.releases?.[i]||0;
   release[i]=mix(old,request,1-Math.exp(-dt*(request>old?106:22)));
 }
 a.releases=release;a.absF=Math.max(release[0],release[2]);a.absR=Math.max(release[1],release[3]);
 const lockF=Math.max(locks[0],locks[2]),lockR=Math.max(locks[1],locks[3]);
 const bcDemand=bc&&activeBrake?clamp((rearAngle-.03)*2.9+Math.max(0,lockR-lockF)*.91,0,.54)*bc/2:0;
 a.bcCut=mix(a.bcCut,bcDemand,1-Math.exp(-dt*44));
 const limiter=pitLimited?clamp((speed-16.66)*.22,0,.62):0;
 const pedal=Math.max(a.brake,limiter)*weight*2.05;
 const af=(alpha[0]+alpha[2])*.5,ar=(alpha[1]+alpha[3])*.5;
 // ESC trims torque only during sustained rear breakaway. TC handles wheelspin.
 const overdrive=powerTurn*smooth(clamp((Math.abs(af)-.13)/.074,0,1));
 const relief=stability*Math.max(.48*smooth(clamp((rearAngle-.085-.026*powerTurn)/.14,0,1)),overdrive*0.7*smooth(clamp((rearAngle-.062)/0.113,0,1)));
 const overrun=a.shift?0:(1-a.gas)*Math.abs(ratio)*cfg.drag*Math.tanh(a.u/3);
 const power=driveForce*(1-a.tcCut)*(1-relief)-overrun;
 // Clutch LSD. Opposite torques, limited by preload and drive / coast ramp.
 const clutch=cfg.preload+Math.abs(power)*(power*a.u>0?cfg.lock:cfg.coast);
 const split=clamp((omega[3]-omega[1])*cfg.diff,-clutch,clutch);
 const forcesX=[],forcesY=[];
 let fxF=0,fxR=0,fyF=0,fyR=0;
 for(let i=0;i<4;i++){
   const rear=i%2,capacity=caps[i],u=tread[i],inertia=rear?cfg.inertia:1.7;
   const motor=rear?power*.5+(i===1?split:-split):0;
   // Release a share of front brake pressure when cornering consumes the grip budget.
   const cornerABS=abs&&!rear?smooth(clamp((Math.abs(alpha[i])-.03)/.09,0,1))*.32*abs/3:0;
   const brake=(1-cornerABS)*pedal*.5*(rear?(1-bias)*(1-a.bcCut):bias)*(1-release[i]);
   const sy=(rear?cfg.cr:cfg.cf*1.08)*alpha[i];
   let om=omega[i],x=0,y=0;
   // Longitudinal substeps resolve wheel inertia near zero crossing.
   const steps=Math.abs(u)<6?12:6,h=wheel*dt/(inertia*steps);
   for(let j=0;j<steps;j++){
     const sx=(10.5+fast)*(om*wheel-u)/Math.max(3,Math.abs(u));
     const slip=Math.hypot(sx,sy);
     const fall=1-(rear?cfg.fall:.135)*(1-Math.exp(-Math.max(0,slip-1.85)*.66));
     const gain=capacity*fall*(slip>.00001?Math.tanh(slip)/slip:1);
     const fx=gain*sx,fy=gain*sy;
     const free=om+(motor-fx)*h;
     om=Math.sign(free)*Math.max(0,Math.abs(free)-brake*h);
     x+=fx/steps;y+=fy/steps;
   }
   omega[i]=om;forcesX[i]=x;forcesY[i]=y;
   if(rear){fxR+=x;fyR+=y}else{fxF+=x;fyF+=y}
   groundYaw-=offsets[i]*(rear?x:x*co-y*si);
 }
 a.omegaF=(omega[0]+omega[2])*.5;a.omegaR=(omega[1]+omega[3])*.5;
 a.wheelOmega=omega;a.patchAngles=alpha;a.wheelSlip=kDrive;a.diffTorque=split*wheel;
 a.telemetry={slips,caps,forcesX,forcesY,locks,frontLoad:loadF/totalLoad,relief};
 a.edgeFx=lipX;a.edgeFy=lipY;a.edgeMoment=lipYaw;
 const drag=air*c.cd+weight*(.014+.17*a.gravelFraction)+groundDrag;
 const [grade,bank]=SurveyGradient(p,a.d);
 const gradeForce=9.81*grade,bankForce=9.81*bank;
 const invSpeed=1/Math.max(.65,speed);
 const ax=(fxR+fxF*co-fyF*si+lipX-drag*a.u*invSpeed)/c.mass-gradeForce*Math.cos(he)-bankForce*Math.sin(he);
 const ay=(fyF*co+fxF*si+fyR+lipY-drag*a.v*invSpeed)/c.mass+gradeForce*Math.sin(he)-bankForce*Math.cos(he);
 const yawAccel=((fyF*co+fxF*si)*frontArm-fyR*rearArm+groundYaw+lipYaw)/(c.mass*c.wb*c.wb*c.yawFactor);
 // Stability control tracks the yaw rate the driver's steering and surface
 // can support. It has no information about the course direction.
 const forwardBlend=smooth(clamp((a.u-5)/12,0,1));
 const sideSlip=Math.atan2(a.v,Math.max(4,Math.abs(a.u)));
 const yawLimit=(capF+capR)/c.mass/Math.max(5,speed);
 const requested=clamp(Math.tan(a.steer)*a.u/(c.wb+.00052*speed*speed),-yawLimit,yawLimit);
 const direction=Math.sign(a.r);
 const excessYaw=Math.max(0,(a.r-requested)*direction-.10);
 const excessSlip=Math.max(0,Math.abs(sideSlip)-.045-cfg.yawRoom*powerTurn);
 const sliding=smooth(clamp(excessSlip/.10,0,1));
 const correcting=clamp(-direction*excessYaw*4.2+Math.sign(sideSlip)*excessSlip*6.8,-2.6,2.6);
 // At neutral steering the stability controller can settle residual rotation.
 const centered=1-smooth(clamp(Math.abs(target)/.038,0,1));
 const settle=-clamp(a.r*(c.releaseDamping??2.8),-1.05,1.05)*centered*stability*forwardBlend;
 const oldR=a.r;
 const excessRate=Math.max(0,Math.abs(a.r)-yawLimit);
 // Bounded brake authority. A large tyre moment can overwhelm ESC.
 const guard=-direction*excessRate*4.2*forwardBlend;
 // As the car goes broadside, an asymmetric brake force has much less
 // ability to correct yaw. Taper the residual yaw damping as well.
 const authority=stability*(1.72+.34*fast)*(1-.92*disturbed);
 const correction=clamp(stability*(guard+correcting*sliding*forwardBlend)+settle,-authority,authority);
 a.escCut=Math.abs(correction);
 const pushing=speed>11&&Math.abs(af)>.135&&Math.abs(af)>Math.abs(ar)+.052&&Math.abs(stick)>.18;
 a.frontPush=mix(a.frontPush||0,pushing?1:0,1-Math.exp(-dt*(pushing?4:9)));
 a.r+=(yawAccel+correction-a.r*.25*(c.yawResponse??1)*forwardBlend*(1-.85*disturbed))*dt;
 const turn=.5*(oldR+a.r)*dt,ct=Math.cos(turn),st=Math.sin(turn);
 const nextU=a.u+ax*dt,nextV=a.v+ay*dt;
 a.u=nextU*ct+nextV*st;a.v=nextV*ct-nextU*st;
 if(speed<.16&&a.brake>.25&&!a.gas){a.u=0;a.v=0;a.r=0;a.omegaF=0;a.omegaR=0;a.wheelOmega=[0,0,0,0];}
 a.ax=mix(a.ax,ax,.07);a.ay=mix(a.ay,ay,.07);
 a.slip=clamp((Math.max(Math.abs(af),Math.abs(ar))-.055)*5,0,1)*clamp(speed/9,0,1);
 // Chassis mass follows the four suspension forces while lateral and
 // longitudinal acceleration act against the springs and anti-roll bars.
 a.ride=ride;a.rideRate=rideRate;
 a.heaveRate=clamp(a.heaveRate+heaveForce/c.mass*dt,-3,3);
 a.heave+=a.heaveRate*dt;
 a.rollRate+=(rollMoment/(c.mass*.58)+a.ay*.73-a.roll*158-a.rollRate*8.5)*dt;
 // Positive pitch lowers the front. Longitudinal tyre force acts below
 // the sprung mass, so braking generates positive pitch torque.
 const longitudinal=(fxR+fxF*co-fyF*si)/c.mass;
 a.transferAx=mix(a.transferAx||0,longitudinal,1-Math.exp(-dt*12));
 a.pitchRate+=((pitchMoment-c.mass*longitudinal*.39)/(c.mass*1.57)-a.pitch*38-a.pitchRate*9.5)*dt;
 a.roll+=a.rollRate*dt;a.pitch+=a.pitchRate*dt;
 a.roughness=mix(a.roughness,clamp(roadShock+Math.abs(a.heaveRate)*.36,0,1),.22);
 const before=a.s;
 a.s+=(a.u*Math.cos(he+turn)-a.v*Math.sin(he+turn))/Course.stationScale(p,a.d)*dt;
 a.d+=(a.u*Math.sin(he+turn)+a.v*Math.cos(he+turn))*dt;
 a.yaw=angle(a.yaw+turn);
 Barriers.resolve(a,c,path.at(a.s),dt);
 if(a.inPit){
   Barriers.keepInCourse(a,c,path);
   a.s=clamp(a.s,0,path.L);
   if(a.s===0&&a.u<0)a.u=0;
   if(a.lap){
     a.clock+=dt;
     if(before<Course.pitFinish&&a.s>=Course.pitFinish)
       return finishLap(a,dt*(a.s-Course.pitFinish)/(a.s-before),true);
   }
   if(a.s>=Course.pit.pts[Course.pitWallEnd].s)a.exiting=true;
   if(a.s>=path.L){
     const end=path.at(path.L),join=Course.road.at(Course.exit);
     const x=end.x+Math.cos(end.yaw)*a.d,z=end.z-Math.sin(end.yaw)*a.d;
     a.inPit=false;a.s=Course.exit+(x-join.x)*join.tx+(z-join.z)*join.tz;a.d=(x-join.x)*join.tz-(z-join.z)*join.tx;
     Barriers.keepInCourse(a,c,Course.road);
   }
   return null;
 }
 if(a.s>=Course.pitMouth[0]&&a.s<Course.pitMouth[1]&&a.d>p.w+.29&&a.u>0){
   const main=path.at(a.s),x=main.x+main.tz*a.d,z=main.z-main.tx*a.d,entry=Course.entryAt(x,z);
   if(entry.gap<entry.width-.30&&Math.cos(a.yaw-Course.pit.at(entry.s).yaw)>.79){
     if(a.lap)a.clock+=dt;
     Object.assign(a,{s:entry.s,d:entry.d,inPit:true,armed:false,exiting:false,crossedExit:false,splitNo:0});
     if(!a.lap){a.gates=0;a.sectorTimes=[];a.trapSpeeds=[]}
     Barriers.keepInCourse(a,c,Course.pit);
     return null;
   }
 }
 Barriers.keepInCourse(a,c,path);
 if(a.exiting&&a.s>Course.exitStripeEnd+3)a.exiting=false;
 const result=advanceClock(a,before,a.s,dt,speed);
 a.s=(a.s%Course.L+Course.L)%Course.L;return result;
}
