const CARS=[
 {no:'3',make:'Mercedes-AMG',model:'GT3',team:'Mercedes-AMG Team Verstappen Racing',driver:'Max Verstappen · Lucas Auer · Jules Gounon · Daniel Juncadella',engine:'6.2 L · V8',color:0x152d56,accent:0xfd433a,trim:0xffcc48,mass:1370,front:.49,wb:2.63,halfWidth:.995,halfLength:2.31,yawFactor:.217,torque:610,red:7450,final:3.72,ratios:[2.3825,1.7312,1.3672,1.0938,0.9046,0.8830],upshiftKph:[101,139,174,219,265],cd:1.00,down:1.94,mu:1.67,cyl:8},
 {no:'911',make:'Porsche',model:'911 GT3 R',team:'Manthey · Grello',driver:'Kévin Estre · Ayhancan Güven · Thomas Preining',engine:'4.2 L · 水平对置六缸',color:0xe7ed25,accent:0x398534,trim:0x192f27,mass:1330,front:.43,wb:2.507,frontRoll:.48,yawResponse:1.085,releaseDamping:3.35,halfWidth:.975,halfLength:2.32,yawFactor:.228,torque:516,red:9250,final:3.95,ratios:[2.7318,1.9815,1.5808,1.2618,1.0499,1.0219],upshiftKph:[103,140,175,220,266],cd:1.045,down:1.98,mu:1.68,cyl:6},
 {no:'1',make:'BMW',model:'M4 GT3 EVO',team:'ROWE Racing',driver:'Augusto Farfus · Raffaele Marciello · Kelvin van der Linde · Jordan Pepper',engine:'3.0 L · 双涡轮直六',color:0xf3e9dc,accent:0xd5243b,trim:0x32363d,mass:1365,front:.51,wb:2.92,halfWidth:1.00,halfLength:2.46,yawFactor:.219,torque:650,red:7150,final:3.52,ratios:[2.4653,1.7686,1.4027,1.1196,0.9245,0.9018],upshiftKph:[99,138,174,219,264],cd:1.010,down:1.98,mu:1.66,cyl:6},
 // R4 body envelope excluding mirrors. Power, mass, gearing and balance are gameplay estimates.
 {no:'88',make:'Aston Martin',model:'Vantage GT3',team:'草上飞 · Grass Wonder',driver:'',engine:'4.0 L · 双涡轮 V8',color:0x172653,accent:0xa04531,trim:0xe7bb6d,mass:1350,front:.5,wb:2.705,halfTrack:[.853,.845],halfWidth:1.002,halfLength:2.287,yawFactor:.218,torque:640,red:7300,final:3.64,ratios:[2.425,1.764,1.395,1.153,.986,.875],upshiftKph:[99,137,173,210,246],cd:1.015,down:1.965,mu:1.665,cyl:8}
];
const DT=1/120;
const TYRE_RADIUS=.338,RPM_PER_MPS=60/(2*Math.PI*TYRE_RADIUS);
// Use the same rounded ground speed as the HUD when choosing an upshift.
const speedometer=speed=>Math.round(speed*3.6);
const gearRpm=(speed,gear,c)=>Math.abs(speed)*RPM_PER_MPS*c.ratios[gear-1]*c.final;
function spawnCar(){
 const s=Course.pitLead+(Course.pit.L-Course.pitLead)*.42,p=Course.pit.at(s);
 return {s,d:0,yaw:p.yaw,u:0,v:0,r:0,steer:0,gear:1,rpm:1350,shift:0,clock:0,lap:0,gates:0,inPit:true,invalid:false,rewound:false,recovered:false,last:0,lastClean:false,split:0,splitAt:-20,splitNo:0,ax:0,ay:0,slip:0,gas:0,brake:0,hit:0,barrierEvent:0,barrierStrength:0,barrierPan:0,surface:'维修区',lastLap:0,roll:0,rollRate:0,pitch:0,pitchRate:0,heave:0,heaveRate:0,roughness:0,grassFraction:0,kerbFraction:0,gravelFraction:0,sectorTimes:[],omegaF:0,omegaR:0,tcCut:0,absF:0,absR:0,bcCut:0,wheelSlip:0,ride:[0,0,0,0],rideRate:[0,0,0,0]};
}
function flyingCar(c){
 const a=spawnCar(),s=Course.L-220,p=Course.road.at(s),u=205/3.6;
 let gear=1;while(gear<6&&speedometer(u)>=c.upshiftKph[gear-1])gear++;
 return Object.assign(a,{s,u,yaw:p.yaw,gear,rpm:gearRpm(u,gear,c),omegaF:u/.338,omegaR:u/.338,inPit:false,armed:true,surface:'沥青'});
}
function shiftGear(a,dir,c,interruption=.115){
 if(a.shift>0)return;
 const next=clamp(a.gear+dir,-1,6);
 if(next<=0&&Math.hypot(a.u,a.v)>2.2)return;
 if(next>0&&gearRpm(a.u,next,c)>c.red*1.02)return;
 if(next!==a.gear){a.gear=next;a.shift=interruption;}
}
function advanceClock(a,old,next,dt){
 if(a.lap)a.clock+=dt;
 if(next<=old)return null;
 for(let i=a.gates;i<Course.gates.length;i++){
   const gate=Course.gates[i]; if(old<gate&&next>=gate&&a.gates===i){
     a.gates++;a.split=a.clock-(next-gate)/(next-old)*dt;a.splitNo=i+1;a.splitAt=a.clock;if(a.lap)a.sectorTimes=a.sectorTimes.concat(a.split);
   }
 }
 if(next<Course.L)return null;
 const remain=dt*(next-Course.L)/(next-old);
 let result=null;
 if(a.lap&&a.gates===Course.gates.length){
   a.last=a.clock-remain;a.lastLap=a.lap;a.lastClean=!(a.invalid||a.rewound||a.recovered);
   result={time:a.last,valid:a.lastClean,lap:a.lap,splits:a.sectorTimes.concat(a.last),reason:a.invalid?'off':a.rewound?'rewind':a.recovered?'recover':''};
 }
 if(a.armed||a.gates===Course.gates.length||a.lap){a.armed=false;a.lap++;a.clock=remain;a.invalid=false;a.rewound=false;a.recovered=false;}
 a.gates=0;a.sectorTimes=[];a.splitAt=-20;a.splitNo=0;
 return result;
}
function drive(a,c,input,dt=DT){
 const path=a.inPit?Course.pit:Course.road,p=path.at(a.s), speed=Math.hypot(a.u,a.v),he=angle(a.yaw-p.yaw);
 const stability=(input.esc??0)/3;
 const highSpeed=smooth(clamp((speed-8)/23,0,1));
 // Enough lock remains to build front slip angle under load. Assist intervenes
 // on measured oversteer; it does not impose an understeer yaw target in a turn.
 const rackLimit=mix(.59,.149+.55/(1+speed*.14),highSpeed);
 const stick=clamp(input.steer,-1,1);
 const fast=smooth(clamp((speed-37)/33,0,1));
 const command=stick*(1-.24*fast*(1-Math.abs(stick)));
 const target=command*rackLimit;
 const building=target*a.steer>=0&&Math.abs(target)>Math.abs(a.steer);
 const rate=input.analog?mix(4.0,2.5,highSpeed):building?mix(2.4,.84,highSpeed):mix(4.2,2.9,highSpeed);
 a.steer+=clamp(target-a.steer,-dt*rate,dt*rate);
 a.gas=mix(a.gas,input.gas,1-Math.exp(-dt*12));a.brake=mix(a.brake,input.brake,1-Math.exp(-dt*19));
 a.shift=Math.max(0,a.shift-dt);a.hit=Math.max(0,a.hit-dt);
 if(input.auto&&a.shift===0&&a.gear>0){
  const roadRPM=gearRpm(a.u,a.gear,c);
  if(a.gear<6&&a.u>.88*speed&&speedometer(speed)>=c.upshiftKph[a.gear-1]){
   shiftGear(a,1,c,.080);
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
 const rpmGoal=ratio?Math.max(1250+a.gas*1050,wheelRpm):1250+a.gas*(c.red-1450);
 a.rpm=mix(a.rpm,clamp(rpmGoal,1100,c.red*1.03),1-Math.exp(-dt*24));
 const powerBand=clamp(a.rpm/c.red,0,1.04),torque=c.torque*(.55+.45*Math.sin(Math.min(1,powerBand/1.30)*Math.PI));
 const pitLimited=a.inPit&&a.s>=Course.pitLead&&a.s<Course.pitSpeedEnd;
 let driveForce=a.shift||a.rpm>=c.red||(pitLimited&&speed>16.45||a.gear<0&&a.u< -13)?0:torque*ratio*.91/wheel*a.gas;
 const air=.5*1.21*speed*speed,weight=c.mass*9.81;
 const down=air*c.down,tangentSpeed=a.u*Math.cos(he)-a.v*Math.sin(he);
 const crestLoad=c.mass*clamp(tangentSpeed*tangentSpeed*p.vertK,-5.5,7);
 const totalLoad=weight+down+crestLoad;
 const transfer=c.mass*a.ax*.33/c.wb;
 const loadF=clamp((weight+crestLoad)*c.front+down*.46-transfer,.17*totalLoad,.83*totalLoad);
 const loadR=totalLoad-loadF;
 const frontArm=c.wb*(1-c.front),rearArm=c.wb*c.front;
 // Each contact patch contributes a load-sensitive force limit. A wheel
 // touching the verge loses grip before the entire car crosses the edge.
 const lateralTransfer=c.mass*a.ay*.33/1.65, nominal=weight*.25;
 const slickGain=1+.145*smooth(clamp((speed-22)/38,0,1));
 let groundDrag=0,groundYaw=0;
 let heaveForce=0,rollMoment=0,pitchMoment=0,roadShock=0,kerbShock=0;
 let grassWheels=0,gravelWheels=0,kerbWheels=0,apronWheels=0;
 const ride=[0,0,0,0],rideRate=[0,0,0,0];
 const contacts=[0,0,0,0],contactEvents=(a.contactEvents||[0,0,0,0]).slice();
 let bottomLoad=0,bottomSide=0;
 const spring=c.mass*105,damper=c.mass*3.25;
 function axleCapacity(load,share,arm){
   const track=c.halfTrack?.[arm>0?0:1]??.827;
   let weightedGrip=0,patchLoad=0;
   for(const side of [-1,1]){
     const normal=clamp(load*.5-side*lateralTransfer*share,.06*load,.94*load);
     const [station,offset]=Course.wheelPosition(path,p,a.s,a.d,a.yaw,arm,side*track);
     const contact=Course.wheelSurface(path.at(station),station,offset,a.inPit);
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
     if(contact.kind!==0&&deflection>bottomLoad){bottomLoad=deflection;bottomSide=side;}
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
      const trail=nominal*(.126+.000062*speed*speed+travelLoss)*clamp(normal/nominal,.45,1.26);
      groundDrag+=trail;
      groundYaw+=side*track*trail;
     }
     if(contact.kind===1){
      kerbWheels++;
      kerbShock=Math.max(kerbShock,Math.abs(wheelRate)*.23+Math.max(0,deflection)*2.2);
     }
     if(contact.kind===4||contact.kind===5)apronWheels++;if(contact.kind===3)gravelWheels++;
     // Use tyre travel and impact velocity to redistribute load across an
     // axle. Chassis forces already include pitch and roll transfer above.
     const impact=wheelTravel*2.4+wheelRate*.085;
     const gripLoad=normal*(turf?clamp(.96+impact-Math.abs(wheelRate)*.12,.51,1.04):clamp(1+impact,.72,1.32));
     patchLoad+=gripLoad;
     const asphaltGrip=rear?slickGain+.073*fast:slickGain;
     const friction=contact.kind===0?contact.grip*asphaltGrip:contact.grip;
     weightedGrip+=friction*gripLoad*clamp((gripLoad/nominal)**(-.065),.88,1.12);
   }
   const rebound=clamp(patchLoad/load,.74,1.04);
   return c.mu*weightedGrip*load/patchLoad*rebound;
 }
 // Wider rear slicks retain more combined grip as the driven axle starts to slide.
 const capF=axleCapacity(loadF,c.frontRoll??.53,frontArm),capR=axleCapacity(loadR,1-(c.frontRoll??.53),-rearArm)*1.065;
 a.grassFraction=grassWheels*.25;a.kerbFraction=kerbWheels*.25;
 a.kerbShock=mix(a.kerbShock||0,clamp(kerbShock,0,1),.24);
 a.contacts=contacts;a.contactEvents=contactEvents;
 if(a.lap&&!a.inPit&&grassWheels+gravelWheels===contacts.length)a.invalid=true;
 a.bottomTimer=Math.max(0,(a.bottomTimer||0)-dt);
 if(bottomLoad>.134&&speed>5&&a.bottomTimer===0){
   a.bottomEvent=(a.bottomEvent||0)+1;a.bottomSide=bottomSide;a.bottomStrength=clamp((bottomLoad-.119)*10,.15,1);
   a.bottomTimer=.19;
 }
 a.surface=a.inPit?'维修区':grassWheels?'草地':kerbWheels?'路肩':apronWheels?'缓冲铺装':'沥青';
 a.gravelFraction=gravelWheels*.25;if(gravelWheels&&!grassWheels)a.surface='砂石';
 const co=Math.cos(a.steer),si=Math.sin(a.steer);
 const frontV=a.v+a.r*frontArm,rearV=a.v-a.r*rearArm;
 const frontU=a.u*co+frontV*si,frontL=frontV*co-a.u*si;
 const tc=input.tc??2,abs=input.abs??2,bc=input.bc??1;
 const pressureBias=(input.bias??55)/100;
 const bias=mix(pressureBias,clamp(capF/(capF+capR)+.036,.49,.76),abs?smooth(clamp((speed-21)/31,0,1))*.76:0);
 // The tyre frame follows the actual contact velocity even when moving backwards.
 // Wheel inertia lets ABS release a locked wheel and TC remove drive torque.
 const driveSign=Math.sign(ratio||1);
 const kDrive=(a.omegaR*wheel-a.u)*driveSign/Math.max(3.2,Math.abs(a.u));
 const lateralBudget=clamp(1-Math.abs(rearV)/Math.max(3,speed)*3.8,.36,1);
 driveForce*=mix(1,lateralBudget,stability);
 const tcDemand=tc&&driveForce?clamp((kDrive-[0,.17,.12,.085][tc])*5.5,0,.95):0;
 a.tcCut=mix(a.tcCut,tcDemand,1-Math.exp(-dt*(tcDemand>a.tcCut?50:10)));
 const lock=(omega,u)=>clamp((Math.abs(u)-omega*wheel*Math.sign(u))/Math.max(2.5,Math.abs(u)),0,1);
 const lockF=lock(a.omegaF,frontU),lockR=lock(a.omegaR,a.u);
 const activeBrake=a.brake>.025&&speed>3;
 function release(old,slip){
   const request=abs&&activeBrake?clamp((slip-[0,.16,.115,.08][abs])*5.8,0,.92):0;
   return mix(old,request,1-Math.exp(-dt*(request>old?95:18)));
 }
 a.absF=release(a.absF,lockF);a.absR=release(a.absR,lockR);
 const rearAngle=Math.abs(Math.atan2(rearV,Math.max(2.5,Math.abs(a.u))));
 const bcDemand=bc&&activeBrake?clamp((rearAngle-.045)*1.7+Math.max(0,lockR-lockF)*.9,0,.45)*bc/2:0;
 a.bcCut=mix(a.bcCut,bcDemand,1-Math.exp(-dt*36));
 const limiter=pitLimited?clamp((speed-16.66)*.22,0,.62):0;
 const pedal=Math.max(a.brake,limiter)*weight*2.05;
 const af=-Math.atan2(frontL,Math.max(2.4,Math.abs(frontU))),ar=-Math.atan2(rearV,Math.max(2.4,Math.abs(a.u)));
 function axle(omega,u,alpha,capacity,drive,brake,inertia,cornerStiffness){
   let sumX=0,sumY=0;
   for(let j=0;j<6;j++){
     const k=(omega*wheel-u)/Math.max(3.0,Math.abs(u));
     const sx=(10.2+1.9*fast)*k,sy=cornerStiffness*alpha,slip=Math.hypot(sx,sy);
     const peak=1-.065*(1-Math.exp(-Math.max(0,slip-1.85)*.47));
     const gain=capacity*peak*(slip>.00001?Math.tanh(slip)/slip:1);
     const fx=gain*sx,fy=gain*sy;
     const free=omega+(drive-fx)*wheel*dt/(6*inertia);
     omega=Math.sign(free)*Math.max(0,Math.abs(free)-brake*wheel*dt/(6*inertia));
     sumX+=fx;sumY+=fy;
   }
   return [omega,sumX/6,sumY/6];
 }
 const front=axle(a.omegaF,frontU,af,capF,0,pedal*bias*(1-a.absF),3.3,14.1);
 const rear=axle(a.omegaR,a.u,ar,capR,driveForce*(1-a.tcCut),pedal*(1-bias)*(1-a.absR)*(1-a.bcCut),4.6,15.4+2.1*fast*(1-a.grassFraction));
 a.omegaF=front[0];a.omegaR=rear[0];a.wheelSlip=kDrive;
 const fxF=front[1],fyF=front[2],fxR=rear[1],fyR=rear[2];
 const drag=air*c.cd+weight*(.014+.17*a.gravelFraction)+groundDrag;
 const [grade,bank]=SurveyGradient(p,a.d);
 const gradeForce=9.81*grade,bankForce=9.81*bank;
 const invSpeed=1/Math.max(.65,speed);
 const ax=(fxR+fxF*co-fyF*si-drag*a.u*invSpeed-(1-a.gas)*Math.abs(ratio)*13*Math.tanh(a.u))/c.mass-gradeForce*Math.cos(he)-bankForce*Math.sin(he);
 const ay=(fyF*co+fxF*si+fyR-drag*a.v*invSpeed)/c.mass+gradeForce*Math.sin(he)-bankForce*Math.cos(he);
 const yawAccel=((fyF*co+fxF*si)*frontArm-fyR*rearArm+groundYaw*Math.tanh(a.u/3))/(c.mass*c.wb*c.wb*c.yawFactor);
 // Stability control tracks the yaw rate the driver's steering and surface
 // can support. It has no information about the course direction.
 const forwardBlend=smooth(clamp((a.u-5)/12,0,1));
 const sideSlip=Math.atan2(a.v,Math.max(4,Math.abs(a.u)));
 const yawLimit=(capF+capR)/c.mass/Math.max(5,speed);
 const requested=clamp(Math.tan(a.steer)*a.u/(c.wb+.00052*speed*speed),-yawLimit,yawLimit);
 const direction=Math.sign(a.r);
 const excessYaw=Math.max(0,(a.r-requested)*direction-.10);
 const excessSlip=Math.max(0,Math.abs(sideSlip)-.045);
 const sliding=smooth(clamp(excessSlip/.10,0,1));
 const correcting=clamp(-direction*excessYaw*4.2+Math.sign(sideSlip)*excessSlip*6.8,-2.6,2.6);
 // At neutral steering the stability controller can settle residual rotation.
 const centered=1-smooth(clamp(Math.abs(target)/.038,0,1));
 const settle=-clamp(a.r*(c.releaseDamping??2.8),-1.05,1.05)*centered*stability*forwardBlend;
 const oldR=a.r;
 a.escCut=Math.abs(correcting*sliding*stability*forwardBlend+settle);
 const pushing=speed>11&&Math.abs(af)>.135&&Math.abs(af)>Math.abs(ar)+.052&&Math.abs(stick)>.18;
 a.frontPush=mix(a.frontPush||0,pushing?1:0,1-Math.exp(-dt*(pushing?4:9)));
 a.r+=(yawAccel-a.r*.30*(c.yawResponse??1)*forwardBlend+correcting*sliding*stability*forwardBlend+settle)*dt;
 const turn=.5*(oldR+a.r)*dt,ct=Math.cos(turn),st=Math.sin(turn);
 const nextU=a.u+ax*dt,nextV=a.v+ay*dt;
 a.u=nextU*ct+nextV*st;a.v=nextV*ct-nextU*st;
 if(speed<.16&&a.brake>.25&&!a.gas){a.u=0;a.v=0;a.r=0;a.omegaF=0;a.omegaR=0;}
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
     Object.assign(a,{s:entry.s,d:entry.d,inPit:true,armed:false,lap:0,clock:0,gates:0,sectorTimes:[],splitNo:0,splitAt:-20,invalid:false,rewound:false,recovered:false});
     Barriers.keepInCourse(a,c,Course.pit);
     return null;
   }
 }
 Barriers.keepInCourse(a,c,path);
 const result=advanceClock(a,before,a.s,dt);
 a.s=(a.s%Course.L+Course.L)%Course.L;return result;
}
