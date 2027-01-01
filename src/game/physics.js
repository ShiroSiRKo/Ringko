const CARS=[
 {no:'3',make:'Mercedes-AMG',model:'GT3',team:'Mercedes-AMG Team Verstappen Racing',driver:'Max Verstappen · Lucas Auer · Jules Gounon · Daniel Juncadella',engine:'6.2 L · V8',color:0x152d56,accent:0xfd433a,trim:0xffcc48,mass:1370,front:.49,wb:2.63,halfWidth:.995,halfLength:2.31,yawFactor:.217,torque:614,red:7450,final:3.72,ratios:[2.3825,1.7312,1.3672,1.137,.986,.868],upshiftKph:[101,139,174,210,243],cd:1.00,down:1.94,mu:1.67,cyl:8},
 {no:'911',make:'Porsche',model:'911 GT3 R',team:'Manthey · Grello',driver:'Kévin Estre · Ayhancan Güven · Thomas Preining',engine:'4.2 L · 水平对置六缸',color:0xe7ed25,accent:0x398534,trim:0x192f27,mass:1355,front:.43,wb:2.507,frontRoll:.48,yawResponse:1.085,releaseDamping:3.35,halfWidth:.975,halfLength:2.32,yawFactor:.228,torque:495,red:9250,final:3.95,ratios:[2.7318,1.9815,1.5808,1.314,1.143,1.006],upshiftKph:[103,140,175,211,244],cd:1.045,down:1.98,mu:1.67,cyl:6},
 {no:'1',make:'BMW',model:'M4 GT3 EVO',team:'ROWE Racing',driver:'Augusto Farfus · Raffaele Marciello · Kelvin van der Linde · Jordan Pepper',engine:'3.0 L · 双涡轮直六',color:0xf3e9dc,accent:0xd5243b,trim:0x32363d,mass:1360,front:.51,wb:2.92,frontRoll:.51,halfWidth:1.00,halfLength:2.46,yawFactor:.219,torque:659,red:7150,final:3.52,ratios:[2.4653,1.7686,1.4027,1.16,1.005,.889],upshiftKph:[99,138,174,210,243],cd:1.010,down:1.98,mu:1.673,cyl:6},
 // R4 body envelope excluding mirrors. Power, mass, gearing and balance are gameplay estimates.
 {no:'88',make:'Aston Martin',model:'Vantage GT3',team:'草上飞 · Grass Wonder',driver:'',engine:'4.0 L · 双涡轮 V8',color:0x172653,accent:0xa04531,trim:0xe7bb6d,mass:1350,front:.5,wb:2.705,halfTrack:[.853,.845],halfWidth:1.002,halfLength:2.287,yawFactor:.218,torque:640,red:7300,final:3.64,ratios:[2.425,1.764,1.395,1.153,.986,.875],upshiftKph:[99,137,173,210,246],cd:1.015,down:1.965,mu:1.665,cyl:8},
 {no:'111',make:'Audi',model:'R8 LMS GT3 Evo II',team:'美浦波旁 · Mihono Bourbon',driver:'',engine:'5.2 L · V10',color:0xb84365,accent:0x54bfc7,trim:0xf5ede6,mass:1350,front:.455,wb:2.7,halfTrack:[.825,.815],frontRoll:.485,yawResponse:1.035,releaseDamping:3.23,halfWidth:.999,halfLength:2.325,yawFactor:.213,torque:535,red:8650,final:4.1,ratios:[2.58,1.885,1.493,1.236,1.066,.944],upshiftKph:[101,138,174,210,244],cd:1.023,down:1.97,mu:1.668,cyl:10}
];
// Gameplay estimates, not official homologation or telemetry. Torque fractions
// at 0, 20, 40, 60, 80 and 100 percent of redline. LSD preload is tyre force.
const Chassis={
 '3':{curve:[.47,.68,.86,.99,1,.81],response:14.5,drag:17,shift:.082,cf:13.7,cr:15.9,fall:.142,relax:.64,inertia:2.38,preload:230,diff:134,lock:.19,coast:.13,cg:.303,aero:.457,spring:104,damper:3.35,rack:.98,grip:1.047,yawRoom:.031},
 // Retain the rear-biased chassis and quick response. Limit sustained high-rpm output.
 '911':{curve:[.46,.61,.77,.895,.96,.844],response:16.4,drag:18,shift:.075,cf:14.9,cr:16.3,fall:.153,relax:.51,inertia:2.08,preload:160,diff:98,lock:.155,coast:.08,cg:.279,aero:.418,spring:111,damper:3.42,rack:1.04,grip:1.058,yawRoom:.013},
 '1':{curve:[.5,.67,.982,1,.968,.798],response:15,drag:14,shift:.078,cf:13.75,cr:16.1,fall:.136,relax:.73,inertia:2.5,preload:270,diff:151,lock:.22,coast:.155,cg:.319,aero:.466,spring:99,damper:3.56,rack:.982,grip:1.048,yawRoom:.022},
 '111':{curve:[.445,.61,.785,.926,.994,.835],response:16,drag:17.5,shift:.074,cf:14.45,cr:16.35,fall:.148,relax:.54,inertia:2.17,preload:175,diff:105,lock:.164,coast:.093,cg:.289,aero:.443,spring:107,damper:3.43,rack:1.025,grip:1.044,yawRoom:.028},
 '88':{curve:[.45,.6,.88,1,.981,.80],response:10,drag:16,shift:.076,cf:14.3,cr:15.7,fall:.157,relax:.57,inertia:2.29,preload:194,diff:115,lock:.172,coast:.112,cg:.295,aero:.461,spring:108,damper:3.3,rack:1.01,grip:1.039,yawRoom:.044}
};
const DT=1/120;
const onPitPath=a=>!!(a.pitPath||a.inPit);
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
     speeds:a.trapSpeeds.slice(),reason:pit?'pit':a.invalid&&a.rewound?'off-rewind':a.invalid?'off':a.rewound?'rewind':a.recovered?'recover':''};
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
 const path=onPitPath(a)?Course.pit:Course.road,p=path.at(a.s), speed=Math.hypot(a.u,a.v),he=angle(a.yaw-p.yaw);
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
 const caps=[],offsets=[],normalLoads=[],displayTyres=[];
 let lipX=0,lipY=0,lipYaw=0;
 const spring=c.mass*cfg.spring,damper=c.mass*cfg.damper;
 function axleCapacity(load,share,arm){
   const track=c.halfTrack?.[arm>0?0:1]??.827;
   let patchLoad=0;
   for(const side of [-1,1]){
     const normal=clamp(load*.5-side*lateralTransfer*share,.06*load,.94*load);
     const [station,offset]=Course.wheelPosition(path,p,a.s,a.d,a.yaw,arm,side*track);
     const point=path.at(station),contact=Course.wheelSurface(point,station,offset,onPitPath(a));
     // An exit infringement is a warning on the out lap, never a penalty for passing traffic.
     if(a.exiting&&!a.crossedExit&&side<0){
       const st=onPitPath(a)?Course.exitProjection(station,offset):{s:station,d:offset};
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
      const slope=(Course.wheelSurface(point,station,offset+.078,onPitPath(a)).h-Course.wheelSurface(point,station,offset-.078,onPitPath(a)).h)/.156;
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
     normalLoads[corner]=normal;caps[corner]=friction*gripLoad*clamp((gripLoad/nominal)**(-.065),.88,1.12);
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
   const sample=Tyres64.evaluate(a.classicTyres?.[i],a.classicTyres?.[i]?.mode??1,20.3,rear);
   const work=Math.max(0,x*(om*wheel-u)+y*Math.sin(alpha[i])*Math.abs(u));
   displayTyres.push(Tyres64.advance(sample,dt,work*(.2+.8*Math.min(1,Math.hypot(slips[i]*11,sy)**2/9)),normalLoads[i],Math.abs(u),0,brake*Math.abs(om*wheel)));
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
 a.escCut=Math.abs(correction);a.escAuthority=authority;a.classicTyres=displayTyres;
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
 if(onPitPath(a)){
   Barriers.keepInCourse(a,c,path);
   a.s=clamp(a.s,0,path.L);
   if(a.s===0&&a.u<0)a.u=0;
   a.pitPath=true;a.inPit=Course.pitLimited(a.s);
   if(a.inPit)a.surface='维修区';else if(a.surface==='维修区')a.surface='沥青';
   if(a.lap){
     a.clock+=dt;
     if(before<Course.pitFinish&&a.s>=Course.pitFinish)
       return finishLap(a,dt*(a.s-Course.pitFinish)/(a.s-before),true);
   }
   if(a.s>=Course.pit.pts[Course.pitWallEnd].s)a.exiting=true;
   if(a.s>=path.L){
     const end=path.at(path.L),join=Course.road.at(Course.exit);
     const x=end.x+Math.cos(end.yaw)*a.d,z=end.z-Math.sin(end.yaw)*a.d;
     a.inPit=a.pitPath=false;a.s=Course.exit+(x-join.x)*join.tx+(z-join.z)*join.tz;a.d=(x-join.x)*join.tz-(z-join.z)*join.tx;
     Barriers.keepInCourse(a,c,Course.road);
   }
   return null;
 }
 if(a.s>=Course.pitMouth[0]&&a.s<Course.pitMouth[1]&&a.d>p.w+.29&&a.u>0){
   const main=path.at(a.s),x=main.x+main.tz*a.d,z=main.z-main.tx*a.d,entry=Course.entryAt(x,z);
   if(entry.gap<entry.width-.30&&Math.cos(a.yaw-Course.pit.at(entry.s).yaw)>.79){
     if(a.lap)a.clock+=dt;
     Object.assign(a,{s:entry.s,d:entry.d,pitPath:true,inPit:false,armed:false,exiting:false,crossedExit:false,splitNo:0});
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

;// Dry slick experiment. Local calibration only. Celsius, PSI gauge, m, N, W.
// Slots are FL, RL, FR, RR. Each tick owns a NEW array of state objects so
// the shallow history snapshots used by the replay system remain immutable.
const Tyres64=(()=>{
 const atmosphere=14.696;
 let ambient=20,road=30;
 function climate(night){ambient=night?15:20;road=night?18:30}
 const starts=[[20,20,20],[80,84,72]];
 const psi=(cold,gas)=>(cold+atmosphere)*(gas+273.15)/(20+273.15)-atmosphere;
 function seed(mode=1){
   const [skin,core,gas]=starts[mode]||starts[1];
   return {mode,inner:skin,middle:skin,outer:skin,core,gas,wear:0};
 }
 const flashGrip=heat=>1-.057*heat/(heat+29);
 function evaluate(old,mode,cold,rear){
   const t=old?.mode===mode?old:seed(mode);
   const p=psi(cold,t.gas),dp=p-26.5;
   const skin=(t.inner+t.middle+t.outer)/3;
   // Pressure and carcass stiffness are distinct from the suspension wheel rate.
   const flex=clamp(1+.015*dp-.0009*(t.core-84),.82,1.19);
   const kt=(rear?245000:230000)*flex;
   const coldLoss=clamp((73-t.core)/53,0,1);
   const hotLoss=clamp((t.core-94)/38,0,1);
   // Keep a hot shoulder or a cold centre from disappearing in the mean.
   const coldBand=v=>clamp((55-v)/35,0,1)**2;
   const patchLoss=(coldBand(t.inner)+coldBand(t.middle)+coldBand(t.outer))/3;
   const pressureLoss=clamp((Math.abs(dp)-.6)/5.2,0,1);
   // Small changes around working pressure mostly affect the transient.
   // Heat outside the operating window and damage to the tread affect mu.
   // The outer rubber warms quickly. A cold carcass or a worn tyre still
   // has less support. Track grip falls gradually, more steeply near end of life.
   const used=t.wear;
   const loss=.038*used+.052*used**2+.070*used**5;
   const mu=(1-.086*coldLoss**2-.067*hotLoss**2-.026*patchLoss)
     *(1-(dp>0?.044:.030)*pressureLoss**2)*(1-loss);
   const flash=(Math.max(0,t.inner-96)+Math.max(0,t.middle-96)+Math.max(0,t.outer-96))/3;
   const grip=mu*flashGrip(flash);
   const corner=clamp(1+.008*dp-.043*coldLoss-.025*hotLoss-.045*used**2,.88,1.06);
   return {mode:t.mode,inner:t.inner,middle:t.middle,outer:t.outer,core:t.core,gas:t.gas,wear:t.wear,
     p,skin,kt,flex,mu,flash,grip,corner,squash:0};
 }
 // Balance rapid contact heating against the slower carcass and inflation gas.
 // Two side bands store heat independently. Their differential loading changes
 // sign with the estimated effective camber; crown load increases with pressure.
 function advance(t,dt,work,load,speed,residual,brakePower){
   const contact=clamp(load/3300,0,1.8),v=Math.min(100,speed);
   const side=clamp(-residual*.058,-.28,.28),crown=clamp((t.p-26.5)*.029,-.18,.20);
   // Retain warm-up on a cold start despite the lower share of scrub heat.
   const cold=clamp((73-t.core)/53,0,1);
   // Reduce accumulated carcass heat on the long high-speed stretches.
   // Blend back towards the normal hysteresis loss on a cold start.
   const warm=smooth(clamp((t.core-60)/31,0,1));
   const wall=load*v*.0079*clamp(1.03/t.flex,.81,1.4)*(1+.24*cold-.19*warm);
   // Desensitise the tread to repeated short scrubs. Sustained wheelspin
   // and locked wheels can still put substantial slip work into the rubber.
   const rubbing=Math.min(95000,work)*(.54+.34*smooth(clamp((work-24000)/48000,0,1)));
   // Keep abrasion tied to slip work. Send a lower fraction of brief
   // high-power scrubs to the tread without eliminating sustained heating.
   const retention=.32-.09*smooth(clamp((work-14000)/39000,0,1));
   const heatRate=.90,wearRate=.90;
   const surface=heatRate*(retention*rubbing+.055*wall);
   const conv=3.6+v*.21,roadK=contact*3.2;
   function band(value,share){
     const transfer=27*(t.core-value)+11*(t.skin-value);
     return clamp(value+dt*(surface*share+transfer+conv*(ambient-value)+roadK*(road-value))/2540,ambient,220);
   }
   const inner=band(t.inner,1+side-.5*crown),middle=band(t.middle,1+crown);
   const outer=band(t.outer,1-side-.5*crown);
   const toGas=9*(t.core-t.gas);
   const core=clamp(t.core+dt*(heatRate*(.90*wall+.055*rubbing+.014*brakePower)+
     27*(t.skin-t.core)-(5.6+.15*v)*(t.core-ambient)-toGas)/12400,ambient,155);
   const gas=t.gas+dt*(toGas-2*(t.gas-ambient))/425;
   const abrasion=(rubbing+.18*wall)*dt*(1+.75*smooth(clamp((t.skin-98)/38,0,1))+.42*smooth(clamp((t.core-102)/28,0,1)));
   const wear=Math.min(1,t.wear+wearRate*abrasion/14500000);
   return {mode:t.mode,inner,middle,outer,core,gas,wear};
 }
 return {seed,psi,evaluate,advance,flashGrip,climate};
})();

;// Ringko PRO 0.64. SI unless marked. Original estimated values, not homologation data.
// Each axle's wheel rate is per wheel. Positive toe is inward per side.
// Axles: [front, rear]. Corner arrays throughout: FL, RL, FR, RR.
const Setup64=(()=>{
 const fields={
   pressure:['冷胎表压','psi',17,25,.1,'20°C 时的充气表压。热态实压随胎内气温变化。低压胎壁更软，过低会拖慢转向。'],
   rate:['轮上刚度','N/mm',75,190,5,'增加会减少车身行程，颠簸处更易跳动。'],
   bar:['防倾杆','N/mm',0,70,5,'只对左右行程差起作用。加硬前轴通常更推头，加硬后轴更灵活。'],
   slow:['低速压缩','%',60,150,5,'活塞缓慢压缩时的阻力，影响制动、转向初段。'],
   fast:['高速压缩','%',50,160,5,'活塞快速压缩时的斜率，影响路肩冲击。'],
   rebound:['低速回弹','%',60,150,5,'增大后悬挂伸长变慢，连续颠簸可能来不及伸展。'],
   fastRebound:['高速回弹','%',50,160,5,'控制快速伸展时的阻力。太大会让车轮跟不上路面，太小可能再次弹起。'],
   gap:['限位间隙','mm',12,80,1,'从静态位置开始计。间隙小会更早接触限位块。'],
   camber:['静态外倾','°',-4,-.5,.1,'负值让轮胎顶部向内，直线制动与弯中接地需要折中。'],
   toe:['单轮束角','°',-.2,.3,.01,'正值为内束，负值为外束。后轮内束通常有利于稳定。']
 };
 const data={
   '3':  [[100,110],[20,40],[-2.3,-1.9],[-.09,.08],[46,42],[43,46]],
   '911':[[105,135],[25,30],[-2.8,-2.5],[-.06,.13],[44,46],[40,47]],
   '1':  [[110,105],[25,35],[-2.7,-2.4],[-.07,.11],[42,46],[45,46]],
   '111': [[105,120],[25,35],[-3.1,-2.7],[-.07,.14],[41,43],[41,45]],
   '88': [[110,115],[25,35],[-3.0,-2.6],[-.06,.14],[39,43],[42,45]]
 };
 function nominal(c){
   const [rate,bar,camber,toe,gap]=data[c.no],base={rate,bar,camber,toe,gap};
   Object.assign(base,{slow:[135,135],fast:[70,70],rebound:[130,135],fastRebound:[105,110]});
   base.pressure=[20.3,20.3];
   return base;
 }
 // Centre each axle's available range on that car's setup. The same limits
 // apply to the garage, imported presets and restored local settings.
 const span={pressure:1.6,rate:25,bar:15,slow:25,fast:30,rebound:25,fastRebound:30,gap:15,camber:.7,toe:.07};
 function limits(c,k,j,base=nominal(c)){
   const mid=base[k][j],delta=span[k];
   return [+Math.max(fields[k][2],mid-delta).toFixed(2),+Math.min(fields[k][3],mid+delta).toFixed(2)];
 }
 function make(c,s={}){
   const base=nominal(c);
   const result={start:[0,1].includes(s?.start)?s.start:1};
   for(const [k,[,,,,step]] of Object.entries(fields))result[k]=[0,1].map(j=>{
     const [lo,hi]=limits(c,k,j,base);
     const value=s?.[k]?.[j];
     return Number.isFinite(value)?+clamp(Math.round(value/step)*step,lo,hi).toFixed(2):base[k][j];
   });
   return result;
 }
 return {fields,limits,make,mass:c=>data[c.no][5]};
})();
const defaults64=Object.fromEntries(CARS.map(c=>[c.no,Setup64.make(c)]));
const rad64=Math.PI/180;
// Saturating combined brush approximation. Integrating a parabolic pressure
// distribution gives a cubic in normalized slip up to gross sliding.
// Flash loss above 96 C. Bulk and pressure losses are applied to capacity once.
function brush64(q,slidingSpeed,fall,flash,loadFactor){
 const t=Math.min(1,q/3);
 const adhesive=1-t*(1-t/3);
 const sliding=t*t*(3-2*t);
 const dynamic=1-fall*sliding*(-Math.expm1(-.155*slidingSpeed))*loadFactor;
 return (q>=3?1/q:adhesive)*dynamic*flash;
}
// Smooth, repeatable shallow undulations on corner asphalt, in metres.
// The slower component moves the suspension; shorter staggered waves
// excite the hubs. No time noise, steering input or grip multiplier.
function ripple64(p,s,d){
 const curve=smooth(clamp((Math.abs(p.k||0)-.0018)/.008,0,1));
 if(!curve)return 0;
 const span=smooth(clamp(Math.min(s,Course.L-s)/16,0,1));
 const edge=smooth(clamp((p.w-Math.abs(d))/.42,0,1));
 const patch=.55+.30*Math.sin(s*.089+d*.055)+.15*Math.sin(s*.243);
 return span*edge*curve*patch*(.00345*Math.sin(s*.44+d*.44)+.00220*Math.sin(s*.88-d*.61)+.00115*Math.sin(s*1.76+d*1.08));
}
// Integrate 4 independent hubs plus sprung heave, roll and pitch around the
// static loaded datum. Spring + damper + bar reactions are equal and opposite.
// Contact geometry comes from the track, never from steering or corner IDs.
function suspension64(a,c,cfg,set,path,p,dt,speed,he,frontArm,rearArm,dynamic,flowYaw,tyres){
 const mass=Setup64.mass(c),sprung=c.mass-2*(mass[0]+mass[1]);
 const Iroll=sprung*.52,Ipitch=c.mass*c.wb*c.wb*c.yawFactor;
 const arm=[frontArm,-rearArm],half=c.halfTrack||[.827,.827];
 const station=[0,0,0,0],offset=[0,0,0,0],points=[null,null,null,null],contact=[null,null,null,null];
 const height=[0,0,0,0],baseline=[0,0,0,0],spring=[0,0,0,0],stroke=[0,0,0,0],velocity=[0,0,0,0];
 const Fz=[0,0,0,0],ride=a.ride.slice(),rate=a.rideRate.slice();
 const last=a.lab,prevH=last?.ground;
 const ripples=[0,0,0,0];
 let shock=0,kerb=0,bottom=0,bottomSide=0;
 for(let i=0;i<4;i++){
   const j=i%2,side=i<2?-1:1;
   const pos=Course.wheelPosition(path,p,a.s,a.d,a.yaw,arm[j],side*half[j]);
   const s=station[i]=pos[0],d=offset[i]=pos[1],at=points[i]=pos[2]||path.at(s);
   const centre=Course.wheelSurface(at,s,d,onPitPath(a));
   contact[i]=centre;
   // At a seam the tyre face can straddle two different materials. Keep
   // the centre ID for timing/FX, integrate vertical input and shear grip
   // over a 3-point cross section. Skip extra probes on ordinary asphalt.
   const width=(j?.115:.105)/Math.sqrt(tyres[i].flex);
   if(Math.abs(d)>at.w-width||centre.kind===1){
     const left=Course.wheelSurface(at,s,d-width,onPitPath(a)),right=Course.wheelSurface(at,s,d+width,onPitPath(a));
     const kerb=centre.kind===1||left.kind===1||right.kind===1;
     contact[i]={...centre,kerb,
       h:.50*centre.h+.25*(left.h+right.h),grip:.50*centre.grip+.25*(left.grip+right.grip),
       slope:kerb?(right.h-left.h)/(2*width):0};
   }
   height[i]=contact[i].h;
   if(contact[i].kerb){
     // Resolve the longitudinal footprint on raised strips as well.
     const span=.158/Math.sqrt(tyres[i].flex);
     const ahead=Course.wheelSurface(path.at(s+span),s+span,d,onPitPath(a)).h;
     const behind=Course.wheelSurface(path.at(s-span),s-span,d,onPitPath(a)).h;
     contact[i].pitch=clamp((ahead-behind)/(2*span),-.48,.48);
     height[i]=.6*height[i]+.20*(ahead+behind);
   }
   // Scale the effective obstacle, not the track mesh or material ID.
   // Preserve the shape of small ripples, round the biggest steps. Use
   // the derivative for the two lip forces to match the vertical profile.
   const shoulder=Math.tanh(height[i]/.050);
   height[i]=.46375*height[i]+.01225*shoulder;
   if(!onPitPath(a)&&centre.kind===0&&!contact[i].kerb){
     ripples[i]=1.225*ripple64(at,s,d);
     height[i]+=ripples[i];
   }
   if(contact[i].kerb){
     const scale=.46375+.245*(1-shoulder*shoulder);
     contact[i].pitch*=scale;
     contact[i].slope*=scale;
   }
   baseline[i]=c.mass*9.81*(j?1-c.front:c.front)*.5;
   if(a.exiting&&!a.crossedExit&&side<0){
     const st=onPitPath(a)?Course.exitProjection(station[i],offset[i]):{s:station[i],d:offset[i]};
     if(st.s>=Course.exitStripeStart&&st.s<Course.exitStripeEnd&&st.d<Course.exitStripe(st.s)-.07)a.crossedExit=true;
   }
 }
 const vPath=a.u*Math.cos(he)-a.v*Math.sin(he);
 const vertical=clamp(.77*vPath*vPath*p.vertK,-12,12);
 // Separate the wing wake from electronic assistance. Forward speed squared
 // already accounts for the projected flow. Pitch changes front/rear balance.
 const wake=smooth(clamp((flowYaw-.105)/.39,0,1));
 const balance=cfg.aero+clamp(a.pitch*1.25,-.03,.03);
 const floor=1+clamp(-a.heave*.94,-.05,.034);
 const aeroF=dynamic*balance*floor*(1-.12*wake);
 const aeroR=dynamic*(1-balance)*floor*(1-.36*wake);
 const ax=a.transferAx||0,ay=last?.lateral||0;
 const sub=4,h=dt/sub;
 for(let k=1;k<=sub;k++){
   let up=-aeroF-aeroR-sprung*vertical;
   let rollM=c.mass*ay*cfg.cg;
   let pitchM=-c.mass*ax*cfg.cg+aeroF*frontArm-aeroR*rearArm;
   for(let i=0;i<4;i++){
     const j=i%2,x=(i<2?-1:1)*half[j];
     stroke[i]=ride[i]-a.heave-x*a.roll+arm[j]*a.pitch;
     velocity[i]=rate[i]-a.heaveRate-x*a.rollRate+arm[j]*a.pitchRate;
   }
   for(let i=0;i<4;i++){
     const j=i%2,x=(i<2?-1:1)*half[j],v=velocity[i],d=stroke[i];
     // Smooth digressive valve. A low-speed adjuster controls the tangent
     // at rest, a separate high-speed circuit controls the slope past the knee.
     const base=cfg.damper*1450;
     // Position-sensitive bypass. Close it gradually on long excursions
     // without transmitting the same force on shallow road undulations.
     const deep=smooth(clamp((Math.abs(d)-.006)/.020,0,1));
     const rebound=v<0,low=rebound?(1.22+.40*deep)*set.rebound[j]:set.slow[j];
     const high=rebound?(.48+.50*deep)*set.fastRebound[j]:.26*set.fast[j];
     const knee=rebound?.11:.085;
     // Extra rebound resistance only in a very fast extension. Keep the valve
     // free on successive small ripples and do not block droop at the crest.
     const damping=2500*Math.min(0,v+.62)*set.fastRebound[j]*.01+.01*base*(high*v+(low-high)*knee*Math.tanh(v/knee));
     const bump=Math.max(0,d-.001*set.gap[j]),droop=Math.min(0,d+.052);
     // Two-stage jounce rubber. Let the return path dissipate part of
     // the compression energy. The rubber never pulls the wheel upward.
     const rubber=bump*(52000+6.4e6*bump)+Math.max(0,bump-.028)*1130000;
     const unload=bump>0&&v<0?1-.40*Math.tanh(-v/.32):1;
     const stop=rubber*unload+Math.min(1,bump/.018)*Math.max(0,v)*550+
       droop*360000+Math.max(-1,droop/.014)*Math.max(0,-v)*1250;
     const bar=(d-stroke[i^2])*set.bar[j]*1000;
     const force=d*set.rate[j]*1000+damping+bar+stop;
     spring[i]=force;
     up+=force;rollM+=force*x;pitchM-=force*arm[j];
     // Interpolate measured heights between 120 Hz samples. A detached
     // tyre cannot pull the road up, nor develop shear until it lands.
     const start=prevH?.[i]??height[i],delta=height[i]-start;
     const kt=tyres[i].kt;
     const compression=baseline[i]/kt+start+delta*k/sub-ride[i];
     const crushSpeed=clamp(delta/dt-rate[i],-4,4);
     // A firm landing deforms the sidewall rapidly. Use a continuous
     // loss curve so asphalt texture does not get the same damping.
     const loss=(640+1800*smooth(clamp((Math.abs(crushSpeed)-.36)/1.04,0,1)))/Math.sqrt(tyres[i].flex);
     const load=compression>0?Math.max(0,kt*compression+loss*crushSpeed):0;
     Fz[i]+=load/sub;
     rate[i]+=(load-baseline[i]-force-mass[j]*vertical)*h/mass[j];
     ride[i]+=h*rate[i];
     const impact=Math.abs(v)*.18+Math.abs(load-baseline[i])*0.000021;
     shock=Math.max(shock,impact);
     if(contact[i].kerb)kerb=Math.max(kerb,impact+.4*Math.min(1,bump*65));
     const intrusion=d+([0,.014,.013,.028][contact[i].kind]||0);
     if(intrusion>bottom){bottom=intrusion;bottomSide=Math.sign(x)}
   }
   a.heaveRate+=h*up/sprung;a.rollRate+=h*rollM/Iroll;a.pitchRate+=h*pitchM/Ipitch;
   a.heave+=h*a.heaveRate;a.roll+=h*a.rollRate;a.pitch+=h*a.pitchRate;
 }
 a.ride=ride;a.rideRate=rate;
 const loadSum=Fz[0]+Fz[1]+Fz[2]+Fz[3];
 // Keep tactile detail on loaded tyres, including keyboard users' visual
 // suspension movement. The small motor follows actual patch height changes.
 let buzz=0;
 if(last?.ripples)for(let i=0;i<4;i++){
   const verticalSpeed=Math.abs(ripples[i]-last.ripples[i])/dt;
   buzz+=verticalSpeed*clamp(Fz[i]/baseline[i],0,1.55);
 }
 const texture=mix(last?.texture||0,clamp(1.85*buzz,0,1),-Math.expm1(-dt*36));
 return {ripples,texture,station,offset,points,contact,ground:height,Fz,stroke,velocity,spring,baseline,shock,kerb,bottom,bottomSide,loadSum,aeroF,aeroR};
}

// Compiled by tools/physics/build65.cjs. @share blocks reuse the stable
// gearbox, lap timing, collision, pedal and assistance code from v0.57.
const arcRoom65={'3':[.041,.049],'911':[.039,.047],'1':[.044,.052],'88':[.038,.041],'111':[.039,.043]};
function drive64(a,c,input,dt=DT,set=defaults64[c.no]){
 const path=onPitPath(a)?Course.pit:Course.road,p=path.at(a.s), speed=Math.hypot(a.u,a.v),he=angle(a.yaw-p.yaw);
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
 // During a requested reversal reduce the pause across centre. No target
 // sideslip, steering injection or track-direction feedback.
 const reversing=stick*a.steer<0;
 // Use only input duration and speed to set the available rack angle.
 // Give taps a little extra lock, then let holding a key settle near peak.
 a.keyDuration=digital&&stick?Math.min(.60,dt+(a.keyDirection===stick?a.keyDuration:0)):0;
 a.keyDirection=digital?stick:0;
 const sustained=smooth(clamp((a.keyDuration-.14)/.23,0,1));
 const baseLock=Math.atan(14*c.wb/Math.max(1,speed*speed));
 const keyCap=Math.min(keyLock,baseLock+(.070-.026*sustained-.009*fast)*cfg.rack);
 // Retain centre precision and parking lock. Compress large stick commands
 // progressively so full travel is usable through a fast bend.
 const padCap=baseLock+(.048-.010*fast)*cfg.rack;
 const extent=Math.abs(target)/padCap;
 const padAngle=extent<=.45?target:Math.sign(target)*padCap*(.45+.55*Math.tanh((extent-.45)/.55));
 const request=digital?stick*keyCap:mix(target,padAngle,smooth(clamp((speed-9)/14,0,1)));
 const error=request-a.steer;
 const rateLimit=reversing?(digital?rate*1.14:rate):rate;
 const desired=clamp(error/(reversing?.036:tau),-rateLimit,rateLimit);
 const prev=(a.rackRate||0)*Math.sign(error)>0?a.rackRate:0;
 const ramp=mix(23.4,digital?9:15.2,highSpeed)*(returning?2.4:1);
 // Limit velocity carried through centre when crossing to the other lock.
 const move=prev+clamp(desired-prev,-ramp*dt,ramp*dt);
 const cap=reversing?Math.max(.7,Math.abs(a.steer)*18):rate;
 a.rackRate=Math.sign(error)*Math.min(Math.abs(error)/dt,Math.abs(move),cap);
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
 const flowYaw=Math.atan2(Math.abs(a.v),Math.max(4,a.u));
 const dynamic=.5*1.21*Math.max(0,a.u)**2*c.down;
 const frontArm=c.wb*(1-c.front),rearArm=c.wb*c.front;
 const last=a.lab;
 const tyres=[null,null,null,null],nextTyres=[null,null,null,null],tilt=[0,0,0,0];
 for(let i=0;i<4;i++){
   const rear=i%2;
   tyres[i]=Tyres64.evaluate(a.tyres?.[i],set.start,set.pressure[rear],rear);
 }
 const lab=suspension64(a,c,cfg,set,path,p,dt,speed,he,frontArm,rearArm,dynamic,flowYaw,tyres);
 lab.tyres=tyres;
 const {Fz,stroke,ground,contact:surfaces,bottom:bottomLoad,bottomSide,kerb:kerbShock}=lab;
 const contacts=[0,0,0,0],contactEvents=(a.contactEvents||[0,0,0,0]).slice();
 const caps=[0,0,0,0],offsets=[0,0,0,0],angles=[0,0,0,0],camber=[0,0,0,0],heat=[0,0,0,0];
 const alpha=[0,0,0,0],release=[0,0,0,0],tread=[0,0,0,0],slips=[0,0,0,0],locks=[0,0,0,0];
 const co=[0,0,0,0],si=[0,0,0,0],lat=[0,0,0,0],stiffness=[0,0,0,0],longGrip=[0,0,0,0],cornerGrip=[0,0,0,0],nominal=weight*.25;
 let grassWheels=0,gravelWheels=0,kerbWheels=0,apronWheels=0;
 let groundDrag=0,groundYaw=0,lipX=0,lipY=0,lipYaw=0;
 // Reduce the extra front bite towards top speed, especially on rear-heavy cars.
 const frontBite=1.012-.014*smooth(clamp((speed-32)/22,0,1));
 const omega=a.wheelOmega?.slice()||[a.omegaF,a.omegaR,a.omegaF,a.omegaR];
 for(let i=0;i<4;i++){
   const rear=i%2,side=i<2?-1:1,arm=rear?-rearArm:frontArm;
   const track=c.halfTrack?.[rear]??.827,x=side*track;
   const station=lab.station[i],offset=lab.offset[i],point=lab.points[i],contact=surfaces[i],kind=contact.kind;
   const normal=Fz[i],wheelRate=a.rideRate[i],tyreError=ground[i]-a.ride[i];
   offsets[i]=x;contacts[i]=kind;
   if(speed>3&&[1,2,3,5].includes(kind)&&kind!==(a.contacts?.[i]||0))contactEvents[i]++;
   const turf=kind===2&&!a.inPit;
   if(kind===2)grassWheels++;
   if(turf){
     const travelLoss=clamp(Math.abs(wheelRate)*.061+Math.abs(tyreError)*.59,0,.29);
     const trail=normal*(.033+.050*(1-crawl)+.000042*speed*speed+travelLoss*(.54-.38*crawl));
     groundDrag+=trail;groundYaw+=x*trail*Math.tanh(a.u/3);
   }
   if(kind===1)kerbWheels++;
   if(contact.kerb){
     const slope=contact.slope;
     const pitch=contact.pitch;
     const rad=a.yaw-point.yaw,cs=Math.cos(rad),sn=Math.sin(rad);
     const push=-clamp(slope,-.87,.87)*normal,forward=-pitch*normal;
     const dx=forward*cs+push*sn,dy=push*cs-forward*sn;
     lipX+=dx;lipY+=dy;lipYaw+=dy*arm-dx*x;
   }
   if(kind===4||kind===5)apronWheels++;if(kind===3)gravelWheels++;
   // Static toe, mild bump steer, partial Ackermann and camber gain.
   // Camber is relative to the road. Right side top inward is negative.
   const steer=rear?0:Math.atan2(Math.sin(a.steer),Math.cos(a.steer)-.52*x*Math.sin(a.steer)/c.wb);
   angles[i]=steer-side*(rad64*set.toe[rear]+(rear?.033:-.018)*stroke[i]);
   camber[i]=set.camber[rear]*rad64-side*a.roll-.39*stroke[i]+side*steer*.105;
   const load=normal/nominal;
   const friction=contact.grip*(turf?1+.24*crawl:1);
   // Shear distorts the tread toward the outside. Use separate friction
   // axes of the same combined ellipse for braking and lateral loading.
   const gamma=camber[i]/rad64;
   const flatten=clamp((a.telemetry?.forcesY[i]||0)/nominal,-2.2,2.2);
   // Limit the lateral displacement of the contact centre on the carcass.
   const residual=tilt[i]=gamma-side*1.5*Math.tanh(flatten);
   longGrip[i]=clamp(1-.0035*gamma*gamma,.80,1);
   cornerGrip[i]=(rear?1:frontBite)*clamp(1-.0046*residual*residual,.84,1);
   caps[i]=c.mu*tyres[i].mu*normal*friction*clamp(Math.max(.08,load)**(-.096),.80,1.21)*(rear?cfg.grip:1);
   stiffness[i]=clamp(1.08-.073*load,.76,1.1)*tyres[i].corner;
   co[i]=Math.cos(angles[i]);si[i]=Math.sin(angles[i]);
   const along=a.u-a.r*x,across=a.v+a.r*arm;
   const u=along*co[i]+across*si[i],v=across*co[i]-along*si[i];
   const raw=-Math.atan2(v,Math.max(2.6,Math.abs(u)));
   const relaxation=cfg.relax*clamp(.78+.22*load,.65,1.55)/tyres[i].flex;
   const ease=mix(1,-Math.expm1(-dt*Math.max(6,Math.abs(u))/relaxation),smooth(clamp((speed-4)/7,0,1)));
   alpha[i]=normal>0?mix(a.patchAngles?.[i]||0,raw,ease):0;
   tread[i]=u;lat[i]=v;slips[i]=(omega[i]*wheel-u)/Math.max(3,Math.abs(u));
   locks[i]=clamp(-slips[i]*Math.sign(u),0,1);
 }
 const capF=caps[0]+caps[2],capR=caps[1]+caps[3];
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
 const tc=input.tc??2,abs=input.abs??2,bc=input.bc??1;
 const pressureBias=(input.bias??55)/100;
 const bias=mix(pressureBias,clamp(capF/Math.max(1,capF+capR)+.036,.49,.76),abs?smooth(clamp((speed-21)/31,0,1))*.76:0);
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
 // As the rear tyres take more lateral load, leave less margin for
 // wheelspin. The shared TC filter and HUD reflect the actual torque cut.
 const rolling=smooth(clamp((speed-6)/8,0,1));
 const spinMargin=smooth(clamp((rearAngle-.050)/.092,0,1))*rolling;
 const spinCut=clamp((sensed-tcTarget*(1-.40*spinMargin))*4.35,0,.94);
 const slideCut=.68*smooth(clamp((rearAngle-.100)/.138,0,1))*rolling;
 const tcDemand=tc&&driveForce?Math.min(.94,spinCut+(1-spinCut)*slideCut):0;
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
 // Neutral steering between keyboard taps is not itself a spin. In ESC 1
 // phase in the centering brake as actual sideslip builds.
 const releaseGate=input.esc===1?.28+.72*sliding:1;
 const settle=-clamp(a.r*(c.releaseDamping??2.8),-1.05,1.05)*centered*stability*forwardBlend*releaseGate;
 const oldR=a.r;
 const excessRate=Math.max(0,Math.abs(a.r)-yawLimit);
 // Bounded brake authority. A large tyre moment can overwhelm ESC.
 const guard=-direction*excessRate*4.2*forwardBlend;
 // Scale available yaw assistance by real contact and sideslip, not by
 // the same onset curve as rear aerodynamic load.
 const authority=stability*(1.12+.18*fast)*Math.min(1,(capF+capR)/weight)*Math.cos(Math.min(1.57,flowYaw));
 lab.escAuthority=authority;
 const correction=clamp(stability*(guard+correcting*sliding*forwardBlend)+settle,-authority,authority);
 a.escCut=Math.abs(correction);
 const pushing=speed>11&&Math.abs(af)>.135&&Math.abs(af)>Math.abs(ar)+.052&&Math.abs(stick)>.18;
 a.frontPush=mix(a.frontPush||0,pushing?1:0,1-Math.exp(-dt*(pushing?4:9)));
 // Translate requested moment into outside-front brake torque only.
 // The contact solver determines actual yaw, drag and wheel lock.
 const yawInertia=c.mass*c.wb*c.wb*c.yawFactor;
 const controlWheel=correction<0?0:2;
 const controlForce=Math.min(Math.abs(correction)*yawInertia/Math.abs(offsets[controlWheel]),caps[controlWheel]*.45);
 lab.braking=[0,0,0,0];
 const utilisation=[0,0,0,0];
 let fx=0,fy=0,mz=0;
 for(let i=0;i<4;i++){
   const rear=i%2,capacity=caps[i],u=tread[i],inertia=rear?cfg.inertia:1.7;
   const motor=rear?power*.5+(i===1?split:-split):0;
   // Release a share of front brake pressure when cornering consumes the grip budget.
   const cornerABS=abs&&!rear?smooth(clamp((Math.abs(alpha[i])-.03)/.09,0,1))*.32*abs/3:0;
   const brake=(1-cornerABS)*pedal*.5*(rear?(1-bias)*(1-a.bcCut):bias)*(1-release[i]);
   const demand=i===controlWheel&&tread[i]>2?controlForce*clamp(1-locks[i]*6,0,1):0;
   const prior=last?.braking[i]||0;
   const stabilityBrake=stability>0?mix(prior,demand,-Math.expm1(-dt*(demand>prior?24:55))):0;
   lab.braking[i]=stabilityBrake;
   const sy=(rear?cfg.cr:cfg.cf*1.21)*1.14*stiffness[i]*(alpha[i]+(i<2?-1:1)*camber[i]*.057*clamp(speed/6,0,1));
   const oldHeat=tyres[i].flash;
   let om=omega[i],x=0,y=0,work=0;
   // Keep the wheel substep below the small-slip stability limit even on
   // an outside tyre under braking. Avoid a 0/0 at full droop.
   const den=Math.max(3,Math.abs(u)),K=12.9*stiffness[i];
   const steps=clamp(Math.ceil(capacity*K*wheel*wheel*dt/(den*inertia*1.35)),6,36);
   const h=wheel*dt/(inertia*steps);
   const flash=Tyres64.flashGrip(oldHeat),loadFactor=clamp(.94+.06*(Fz[i]/nominal),.8,1.15);
   const fall=rear?cfg.fall*.72:.115;
   for(let j=0;j<steps;j++){
     const ds=om*wheel-u,sx=K*ds/den;
     const q=Math.sqrt(sx*sx+sy*sy),slidingSpeed=Math.sqrt(ds*ds+lat[i]*lat[i]);
     const gain=capacity*brush64(q,slidingSpeed,fall,flash,loadFactor);
     // Mild extra lateral compliance of the driven contact patch under
     // tractive shear. No additional free yaw moment or change to coast grip.
     const traction=rear&&motor*ds>0?clamp(sx*sx/(1.6+sx*sx),0,1):0;
     const tx=gain*sx*longGrip[i],ty=gain*sy*cornerGrip[i]*(1-.024*traction);
     const free=om+(motor-tx)*h;
     om=Math.sign(free)*Math.max(0,Math.abs(free)-(brake+stabilityBrake)*h);
     x+=tx;y+=ty;work+=Math.max(0,tx*ds-ty*lat[i])*(.2+.8*Math.min(1,q*q/9));
   }
   x/=steps;y/=steps;
   const tyre=tyres[i];
   tyre.squash=Fz[i]/tyre.kt;
   heat[i]=oldHeat;
   nextTyres[i]=Tyres64.advance(tyre,dt,work/steps,Fz[i],Math.abs(u),tilt[i],
     (brake+stabilityBrake)*Math.abs(om*wheel));
   omega[i]=om;forcesX[i]=x;forcesY[i]=y;
   utilisation[i]=capacity>0?Math.hypot(x/longGrip[i],y/cornerGrip[i])/capacity:0;
   const bx=x*co[i]-y*si[i],by=y*co[i]+x*si[i];
   fx+=bx;fy+=by;mz+=by*(rear?-rearArm:frontArm)-bx*offsets[i];
 }
 a.tyres=nextTyres;
 lab.longGrip=longGrip;lab.cornerGrip=cornerGrip;lab.heat=heat;lab.angles=angles;lab.camber=camber;lab.utilisation=utilisation;
 // Smooth the small shell clearance correction in simulated time, independently
 // of render fps. Suspension state, not an instantaneous road sample, drives it.
 const room=arcRoom65[c.no];
 const demandLift=clamp(Math.max(stroke[0]-room[0],stroke[1]-room[1],stroke[2]-room[0],stroke[3]-room[1]),0,.052);
 const oldLift=last?.shellLift||0;
 lab.shellLift=mix(oldLift,demandLift,-Math.expm1(-dt/(demandLift>oldLift?.025:.065)));
 lab.lateral=(fy+lipY)/c.mass;
 a.omegaF=(omega[0]+omega[2])*.5;a.omegaR=(omega[1]+omega[3])*.5;
 a.wheelOmega=omega;a.patchAngles=alpha;a.wheelSlip=kDrive;a.diffTorque=split*wheel;
 a.telemetry={slips,caps,forcesX,forcesY,locks,frontLoad:(Fz[0]+Fz[2])/Math.max(1,lab.loadSum),relief};
 a.edgeFx=lipX;a.edgeFy=lipY;a.edgeMoment=lipYaw;
 const drag=air*c.cd+weight*(.014+.17*a.gravelFraction)+groundDrag;
 const [grade,bank]=SurveyGradient(p,a.d);
 const gradeForce=9.81*grade,bankForce=9.81*bank;
 const invSpeed=1/Math.max(.65,speed);
 const ax=(fx+lipX-drag*a.u*invSpeed)/c.mass-gradeForce*Math.cos(he)-bankForce*Math.sin(he);
 const ay=(fy+lipY-drag*a.v*invSpeed)/c.mass+gradeForce*Math.sin(he)-bankForce*Math.cos(he);
 const yawAccel=(mz+groundYaw+lipYaw)/(c.mass*c.wb*c.wb*c.yawFactor);
 a.r+=(yawAccel-a.r*.22*(c.yawResponse??1)*forwardBlend*Math.cos(Math.min(flowYaw,Math.PI/2)))*dt;
 const turn=.5*(oldR+a.r)*dt,ct=Math.cos(turn),st=Math.sin(turn);
 const nextU=a.u+ax*dt,nextV=a.v+ay*dt;
 a.u=nextU*ct+nextV*st;a.v=nextV*ct-nextU*st;
 if(speed<.16&&a.brake>.25&&!a.gas){a.u=0;a.v=0;a.r=0;a.omegaF=0;a.omegaR=0;a.wheelOmega=[0,0,0,0];}
 a.ax=mix(a.ax,ax,.07);a.ay=mix(a.ay,ay,.07);
 a.slip=clamp((Math.max(Math.abs(af),Math.abs(ar))-.055)*5,0,1)*clamp(speed/9,0,1);
 a.transferAx=(fx+lipX)/c.mass;
 let maxLoadChange=0;
 if(last)for(let i=0;i<4;i++)maxLoadChange=Math.max(maxLoadChange,Math.abs(Fz[i]-last.Fz[i]));
 const loadStep=maxLoadChange/nominal;
 const rough=(lab.shock*.56+loadStep*.34+Math.abs(a.heaveRate)*.36)*clamp(speed/3,0,1);
 a.roughness=mix(a.roughness,clamp(rough,0,1),.24);
 const rearSlide=smooth(clamp((rearAngle-.067)/.16,0,1))*clamp(speed/12,0,1);
 lab.slide=rearSlide;
 lab.catchPulse=Math.max((last?.catchPulse||0)*Math.exp(-dt/.078),clamp(((last?.slide||0)-rearSlide)*12,0,1));
 // Retain a short landing event across render and rumble updates.
 lab.landing=Math.max((last?.landing||0)*Math.exp(-dt/.070),clamp((loadStep-.38)*.86,0,1));
 // Avoid retaining 4 road geometry samples in each rewind snapshot.
 lab.points=lab.contact=lab.station=lab.offset=null;
 a.lab=lab;
 const before=a.s;
 a.s+=(a.u*Math.cos(he+turn)-a.v*Math.sin(he+turn))/Course.stationScale(p,a.d)*dt;
 a.d+=(a.u*Math.sin(he+turn)+a.v*Math.cos(he+turn))*dt;
 a.yaw=angle(a.yaw+turn);
 Barriers.resolve(a,c,path.at(a.s),dt);
 if(onPitPath(a)){
   Barriers.keepInCourse(a,c,path);
   a.s=clamp(a.s,0,path.L);
   if(a.s===0&&a.u<0)a.u=0;
   a.pitPath=true;a.inPit=Course.pitLimited(a.s);
   if(a.inPit)a.surface='维修区';else if(a.surface==='维修区')a.surface='沥青';
   if(a.lap){
     a.clock+=dt;
     if(before<Course.pitFinish&&a.s>=Course.pitFinish)
       return finishLap(a,dt*(a.s-Course.pitFinish)/(a.s-before),true);
   }
   if(a.s>=Course.pit.pts[Course.pitWallEnd].s)a.exiting=true;
   if(a.s>=path.L){
     const end=path.at(path.L),join=Course.road.at(Course.exit);
     const x=end.x+Math.cos(end.yaw)*a.d,z=end.z-Math.sin(end.yaw)*a.d;
     a.inPit=a.pitPath=false;a.s=Course.exit+(x-join.x)*join.tx+(z-join.z)*join.tz;a.d=(x-join.x)*join.tz-(z-join.z)*join.tx;
     Barriers.keepInCourse(a,c,Course.road);
   }
   return null;
 }
 if(a.s>=Course.pitMouth[0]&&a.s<Course.pitMouth[1]&&a.d>p.w+.29&&a.u>0){
   const main=path.at(a.s),x=main.x+main.tz*a.d,z=main.z-main.tx*a.d,entry=Course.entryAt(x,z);
   if(entry.gap<entry.width-.30&&Math.cos(a.yaw-Course.pit.at(entry.s).yaw)>.79){
     if(a.lap)a.clock+=dt;
     Object.assign(a,{s:entry.s,d:entry.d,pitPath:true,inPit:false,armed:false,exiting:false,crossedExit:false,splitNo:0});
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

;// Per-car axle-specific presets. N24 settings extend the local Lab 03/06 trials.
const ProSetups=(()=>{
 const n24={
   '3':{bar:[15,45],gap:[49,38],toe:[-.09,.04]},
   '911':{rate:[115,140],bar:[25,20],gap:[36,38],slow:[135,120],fast:[70,80],rebound:[125,120],fastRebound:[90,110]},
   '1':{bar:[20,40],gap:[47,41],toe:[-.10,.08],fast:[65,75]},
   '111':{bar:[20,35],gap:[42,42],toe:[-.08,.12],fast:[65,70]},
   '88':{bar:[20,40],gap:[43,39],toe:[-.08,.11],fast:[65,75]}
 };
 function presets(c){
   const make=s=>Setup64.make(c,s);
   return {
     n24:make(n24[c.no]),base:make({})
   };
 }
 function identify(c,values){
   return Object.entries(presets(c)).find(([,v])=>Object.keys(Setup64.fields).filter(k=>k!=='pressure').every(k=>v[k].every((x,j)=>x===values[k][j])))?.[0]||'custom';
 }
 return {presets,identify};
})();

;// Auto service covers only the speed-limited segment. Both approach roads
// keep using the pit spline while the player steers and controls the pedals.
const ServiceRoute=(()=>{
 const cruise=59/3.6, stopD=6.45;
 // Bay 9 carries #3. Other assignments use nearby garage aprons.
 const bays={'3':[9,573.0],'911':[19,645.0],'1':[26,695.4],'88':[30,724.2],'111':[23,673.8]};
 const ease=x=>{x=clamp(x,0,1);return x*x*x*(10+x*(6*x-15))};
 function begin(a,c){
   if(!a.inPit||!Course.pitLimited(a.s))return null;
   const lane=Course.pit;
   const [bay,box]=bays[c.no]||bays['3'];
   const r={state:'in',bay,box,entry:a.s,from:a.d,angle:angle(a.yaw-lane.at(a.s).yaw),
     speed:Math.hypot(a.u,a.v),elapsed:0,fade:0};
   a.lab=null;a.telemetry=null;a.wheelSlip=0;a.slip=0;a.patchAngles=null;
   a.keyDirection=a.keyDuration=a.rackRate=a.manualHold=a.tcCut=a.absF=a.absR=a.bcCut=a.escCut=0;
   a.contacts=[0,0,0,0];a.releases=null;a.floorRub=a.railRub=a.hit=a.kerbShock=0;
   a.grassFraction=a.gravelFraction=a.kerbFraction=0;a.surface='维修区';
   a.rideRate=[0,0,0,0];a.ride=[0,0,0,0];
   return r;
 }
 function offsetAt(r,s){
   return r.from*(1-ease((s-r.entry)/16))+stopD*ease((s-r.box+43)/39);
 }
 function pose(a,c,v,yaw,dt,reset=false){
   const accel=reset?0:(v-a.u)/dt;
   const follow=reset?1:-Math.expm1(-dt*12);
   const turn=reset?0:angle(yaw-a.yaw)/dt;
   a.r=mix(a.r,clamp(turn,-1.1,1.1),follow);
   a.yaw=yaw;a.u=v;a.v=0;
   a.ax=mix(a.ax,clamp(accel,-14,5),follow);a.ay=v*a.r;
   a.transferAx=a.ax;
   a.steer=mix(a.steer,clamp(Math.atan2(c.wb*a.r,Math.max(2,v)),-.38,.38),follow);
   a.heave*=1-follow;a.heaveRate=0;a.roughness=.012*Math.min(1,v/10);
   const pitch=clamp(-a.ax*.003,-.02,.044),roll=clamp(a.ay*.002,-.035,.035);
   a.pitchRate=(pitch-a.pitch)*follow/dt;a.rollRate=(roll-a.roll)*follow/dt;
   a.pitch+=a.pitchRate*dt;a.roll+=a.rollRate*dt;
   a.gas=a.throttle=clamp((v>.2?.135:0)+a.ax*.14,0,.84);
   a.brake=clamp(v<.08?.44:-a.ax/9,0,1);
   a.shift=Math.max(0,a.shift-dt);
   let gear=1;while(gear<6&&v*3.6>=c.upshiftKph[gear-1])gear++;
   if(a.gear!==gear&&!a.shift&&!reset)a.shift=.064;
   a.gear=gear;
   a.rpm=mix(a.rpm,clamp(gearRpm(v,gear,c),1250,c.red),follow);
   a.omegaF=a.omegaR=v/TYRE_RADIUS;
   a.wheelOmega=[a.omegaF,a.omegaF,a.omegaF,a.omegaF];
 }
 // This is the only transition to new rubber. No setup temperature can leak
 // into the service stop. The original garage start choice is independent.
 function depart(r,a,c,pro){
   if(r.state!=='black')return false;
   const fresh=Array.from({length:4},()=>Tyres64.seed(0));
   if(pro)a.tyres=fresh;else a.classicTyres=fresh;
   a.d=0;a.s=Course.pitSpeedEnd-53;a.exiting=false;a.crossedExit=false;
   a.pitPath=a.inPit=true;a.armed=false;a.lap=a.clock=a.gates=0;
   a.sectorTimes=[];a.trapSpeeds=[];a.splitNo=0;
   a.rewound=a.invalid=a.recovered=false;a.shift=0;
   r.speed=cruise;r.state='out';r.fade=1;r.elapsed=0;
   pose(a,c,cruise,Course.pit.at(a.s).yaw,DT,true);
   return true;
 }
 function advance(r,a,c,dt){
   if(r.state==='box'||r.state==='black')return;
   if(r.state==='fade'){
     r.fade=clamp(r.fade+dt/.34,0,1);
     if(r.fade===1){r.state='black';return}
     if(a.s>=r.box)return;
   }
   if(r.state==='out')r.fade=Math.max(0,r.fade-dt/.56);
   const lane=Course.pit,entering=r.state!=='out',before=a.s,old=r.speed;
   const left=r.box-before;
   const target=entering?Math.min(cruise,Math.sqrt(2*3.05*Math.max(0,left))):cruise;
   // Bound the stop by the actual distance remaining to this car's stall.
   const decel=left<50?3.4:Math.max(9.8,(old*old-cruise*cruise)/(2*Math.max(2,left-48)));
   const speed=r.speed=old+clamp(target-old,-decel*dt,3.6*dt);
   const ds=(old+speed)*.5*dt;
   r.elapsed+=dt;
   if(entering){
     const slope=(offsetAt(r,before+.1)-offsetAt(r,before-.1))*5;
     a.s=Math.min(r.box,before+ds/Math.sqrt(1+slope*slope));
     a.d=offsetAt(r,a.s);
     const phi=Math.atan(slope)+r.angle*(1-ease((a.s-r.entry)/9));
     const docked=r.box-a.s<.0006;
     if(docked){a.s=r.box;a.d=stopD;if(r.state==='in')r.state='box';r.speed=0}
     pose(a,c,r.speed,lane.at(a.s).yaw+phi,dt);
     if(docked){a.steer=a.r=a.ay=a.ax=a.pitch=a.roll=a.rollRate=a.pitchRate=0;a.rpm=1250}
     // Keep the original pit timing point and the practice-lap flag.
     if(a.lap){
       a.clock+=dt;
       if(before<Course.pitFinish&&a.s>=Course.pitFinish)
         return finishLap(a,dt*(a.s-Course.pitFinish)/(a.s-before),true);
     }
     return;
   }
   a.s=Math.min(Course.pitSpeedEnd,before+ds);
   pose(a,c,speed,lane.at(a.s).yaw,dt);
   if(a.s>=Course.pitSpeedEnd){
     r.state='done';a.pitPath=true;a.inPit=false;a.surface='沥青';
     a.exiting=false;a.crossedExit=false;a.steer=0;
     a.r=lane.at(a.s).k*speed;
   }
 }
 // An early confirmation can skip the pit timing beam. Run the very same
 // fixed steps in darkness only up to that beam. Never invent a valid lap.
 function finishInLap(r,a,c){
   if(r.state!=='black'||!a.lap||a.s>=Course.pitFinish)return;
   const saved=r.state;
   r.state='in';
   let result;
   for(let i=0;i<12/DT&&a.s<Course.pitFinish&&r.state==='in';i++)
     result=advance(r,a,c,DT);
   r.state=saved;
   return result;
 }
 return {begin,advance,depart,finishInLap,cruise};
})();
