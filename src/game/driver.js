// Input shaping is sampled in controls(), steering dynamics run at 120 Hz.
function createDriver(){
 const ranges={
  dead:[0,24,8,'摇杆死区','Stick dead zone'],curve:[100,220,130,'摇杆响应指数','Stick exponent'],
  filter:[0,100,58,'高速转向平滑','High-speed smoothing'],strength:[0,100,65,'手柄震动','Rumble'],
  stabilize:[0,100,68,'追尾视角稳定','Chase stability'],level:[0,100,45,'座舱地平线稳定','Cockpit horizon stability']
 };
 const prefs={};
 for(const [k,[lo,hi,d]] of Object.entries(ranges)){
   const n=Number(getPref('driver-'+k,d));prefs[k]=Number.isFinite(n)?clamp(n,lo,hi):d;
 }
 prefs.override=getPref('driver-override',true)!==false;
 function options(p,view){
  for(const k of view?['stabilize','level']:['dead','curve','filter','strength']){
    const [lo,hi,d,zh,en]=ranges[k],label=()=>k==='curve'?(prefs[k]/100).toFixed(2):prefs[k]+'%';
    const o=el('em',{text:label()});
    p.append(setrow(L(zh,en),slider(lo,hi,prefs[k],v=>{prefs[k]=v;save('driver-'+k,v);o.textContent=label();if(k==='strength'&&!v)stop()}),o));
  }
  if(!view)p.append(setrow(L('自动挡下拨片','Automatic paddles'),seg([[true,L('临时接管','Override')],[false,L('忽略','Ignore')]],prefs.override,v=>{prefs.override=v;save('driver-override',v);renderPane()})),
  el('p',{class:'desc',text:L('接管保持 2 秒，接近断油时自动保护。震动随抓地和路况变化，手动挡升挡前有连续提示。','Override lasts 2 s with rev protection. Rumble follows grip and surface. Pulses signal manual upshifts.')}))
 }
 function stick(x){const d=prefs.dead/100;return Math.sign(x)*Math.pow(clamp((Math.abs(x)-d)/(1-d),0,1),prefs.curve/100)}
 let pad=null,last=0,gear=0,pulse=0,until=0,native=false,failed=false;
 function bridge(lo,hi){
  if(!window.chrome?.webview||!pad||!/xbox|xinput|045e/i.test(pad.id)||document.hidden)return;
  native=true;window.chrome.webview.postMessage('rumble:'+Math.round(lo*255)+','+Math.round(hi*255));
 }
 function stop(){
   try{if(native)window.chrome?.webview?.postMessage('rumble:0,0');else pad?.vibrationActuator?.reset?.()?.catch(()=>{})}catch{}
   last=gear=pulse=until=0;native=false
 }
 function connect(p){
  if(pad?.index!==p?.index||pad?.id!==p?.id){stop();failed=false}
  pad=p||null;
 }
 function rumble(a,c,now,manual){
  if(!pad||!prefs.strength||document.hidden||!document.hasFocus()||phase!=='run'||rewinding){if(last)stop();return}
  if(gear&&a.gear!==gear){pulse=.69;until=now+78}gear=a.gear;
  if(now-last<32)return;
  last=now;
  const speed=clamp(Math.abs(a.u)/16,0,1),Hz=t=>.5+.5*Math.sin(now*.006283*t);
  const slip=clamp(Math.abs(a.wheelSlip)-.08,0,.6),abs=Math.max(a.absR,a.absF);
  const brake=abs>.03?(.18+.6*abs)*Hz(12):0,cut=a.tcCut>.03?(.16+a.tcCut*.45)*Hz(9):0;
  const road=speed*(a.roughness*.34+a.gravelFraction*.24+a.grassFraction*.17);
  const changeAt=a.gear<1?c.red:Math.min(c.red,gearRpm((c.upshiftKph[a.gear-1]||0)/3.6,a.gear,c)||c.red);
  const shift=manual&&a.gear>0&&a.gear<6&&!a.shift&&a.gas>.38&&a.rpm>changeAt*.92?(.14+.72*Hz(a.rpm>changeAt*.985?10:6)):0;
  const kerb=a.kerbShock*(.34+.6*Hz(Math.min(12,Math.abs(a.u)*.28)));
  const knock=Math.max(now<until?pulse:0,a.hit?clamp(a.barrierStrength,0,1):0,a.bottomTimer>.135?.8:0);
  const scale=prefs.strength/100;
  const lo=clamp(Math.max(knock,road+kerb+slip+cut,a.gas*.085*speed+Math.abs(a.ax)*.006),0,1)*scale;
  const hi=clamp(Math.max(shift,brake,knock*.7,road*.7+kerb+(a.frontPush||0)*.29+cut),0,1)*scale;
  const motor=pad.vibrationActuator;
  if(!motor?.playEffect||failed){bridge(lo,hi);return}
  try{motor.playEffect('dual-rumble',{duration:80,strongMagnitude:lo,weakMagnitude:hi}).catch(e=>{if(e.name==='NotSupportedError')failed=true})}catch{failed=true}
 }
 addEventListener('blur',stop);addEventListener('pagehide',stop);
 addEventListener('gamepaddisconnected',e=>{if(pad?.index===e.gamepad.index)connect(null)});
 // At turn-in prioritise heading. As the rear steps out, look more with
 // the body. One time constant for the orbit and no second camera lag.
 function chaseHeading(current,yaw,u,v,dt,focused){
   const weight=prefs.stabilize/100,wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
   if(!weight||!focused||dt<=0)return yaw;
   const slip=Math.atan2(v,Math.max(5,u))*clamp((u-3)/8,0,1);
   const drift=clamp((Math.abs(slip)-.05)/.18,0,1);
   const bias=weight*(.43-.27*drift)*clamp(slip,-.40,.40);
   const aim=yaw+bias;
   const tau=.019+.035*weight-.014*drift;
   const follow=1-Math.exp(-dt/tau);
   const next=current+wrap(aim-current)*follow;
   return yaw+clamp(wrap(next-yaw),-.13*weight,.13*weight);
 }
 return {options,stick,prefs,connect,stop,rumble,chaseHeading};
}
