// A lead time of -1 follows the shelf. -2 opts out this product.
function setProductAlert(p:Product|null){
 $('productAlerts').hidden=!!p?.archived;
 const days=[[-1,tr('Shelf default')+' · '+tr('{0} days before expiry',state.days)],[-2,tr('Off')],[0,tr('On expiry day')],[1,tr('One day before')],...[2,3,7,14,30,60,90].map(n=>[n,tr('{0} days before expiry',n)])];
 $('remind').innerHTML=days.map(([n,s])=>'<option value="'+n+'">'+s+'</option>').join('');
 $('remind').value=p?.remind??-1;
 $('productAlertHint').textContent=state.alerts.enabled?tr('Daily reminders')+' · '+state.alerts.time:tr('Enable daily reminders in Settings → My shelf.')
}
type AlertItem={start:string;end:string;name?:string};
type AlertPlan=ReturnType<typeof alertPlan>;
function alertPlan(s:Shelf){
 const items:AlertItem[]=[];
 for(const p of s.products){
  if(p.archived||p.remind===-2)continue;
  const end=dates(p).due,days=p.remind>=0?p.remind:s.days;
  const start=new Date(Date.parse(end)-days*86400000).toISOString().slice(0,10);
  items.push(s.alerts.hideNames?{start,end}:{start,end,name:p.name})
 }
 return {enabled:s.alerts.enabled,time:s.alerts.time,hideNames:!!s.alerts.hideNames,one:tr('1 product to check'),many:tr('{0} products to check'),title:tr('Expiry reminder'),open:tr('Open Shelfday'),exit:tr('Quit Shelfday'),products:items.sort((a,b)=>a.end.localeCompare(b.end))}
}
function summaryText(plan:AlertPlan,group:unknown[]){
 if(plan.hideNames)return group.length===1?plan.one:plan.many.replace('{0}',String(group.length));
 return group.slice(0,3).join(', ')+(group.length>3?'  +'+(group.length-3):'')
}
function localDay(date:Date){return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())}
// Reserve space for a separate test notification. Refresh the rolling queue on resume.
function mobileSchedule(plan:AlertPlan,clock=new Date()){
 if(!plan.enabled)return [];
 const map=new Map<string,{at:Date,names:unknown[]}>(),todayKey=localDay(clock);
 const [hour,minute]=plan.time.split(':').map(Number) as [number,number];
 for(const p of plan.products){
  if(p.end<todayKey)continue;
  const from=p.start>todayKey?p.start:todayKey;
  for(let t=Date.parse(from);t<=Date.parse(p.end);t+=86400000){
   const day=new Date(t).toISOString().slice(0,10);
   let group=map.get(day);
   if(!group){
    const [y,m,d]=day.split('-').map(Number) as [number,number,number],at=new Date(y,m-1,d,hour,minute);
    if(at<=clock)continue;
    group={at,names:[]};map.set(day,group)
   }
   group.names.push(p.name)
  }
 }
 return [...map.keys()].sort().slice(0,60).map((day,i)=>{
  const {at,names}=map.get(day)!;
  return {id:21000+i,title:'Shelfday · '+plan.title,body:summaryText(plan,names),schedule:{at},isExactNotification:false,extra:{shelfday:true}}
 })
}
const notifications=(method:string,args={})=>cap.nativePromise('LocalNotifications',method,args);
let alertQueue:Promise<void>=Promise.resolve(),alertIssue='',alertStamp='',webDelivered='';
async function synchronize(plan:AlertPlan){
 if(win){
  if(await request('alerts',JSON.stringify(plan))==='error')throw Error('notification');
 }else if(native){
  const pending=await notifications('getPending');
  const old=pending.notifications.filter((n:{id:number})=>n.id>=21000&&n.id<=21060).map((n:{id:number})=>({id:n.id}));
  if(old.length)await notifications('cancel',{notifications:old});
  if(!plan.enabled)return;
  if((await notifications('checkPermissions')).display!=='granted')throw Error('permission');
  const batch=mobileSchedule(plan);
  if(batch.length)await notifications('schedule',{notifications:batch})
 }else checkWeb(plan)
}
function queueAlerts(force=false){
 const snapshot=real||state;
 const plan=alertPlan(snapshot),stamp=JSON.stringify(plan)+today()+new Date().getTimezoneOffset();
 if((!force&&stamp===alertStamp)||(!alertStamp&&!plan.enabled&&!force))return alertQueue;
 alertStamp=stamp;
 alertQueue=alertQueue.then(async()=>{
  if(stamp!==alertStamp)return;
  try{await synchronize(plan);alertIssue=''}
  catch(err){alertStamp='';alertIssue=tr('Could not update alerts. Check notification permissions.');if(!$('prefs').open)toast(alertIssue)}
  if($('prefs').open)updateAlertUI()
 });
 return alertQueue
}
function checkWeb(plan:AlertPlan){
 const clock=new Date(),day=localDay(clock);
 if(!plan.enabled||webDelivered===day||clock.toTimeString().slice(0,5)<plan.time)return;
 const group=plan.products.filter(p=>p.start<=day&&day<=p.end);
 if(group.length&&!real){webDelivered=day;toast(plan.title+' · '+summaryText(plan,group.map(p=>p.name)))}
}
function startAlerts(){
 if(state.alerts.enabled||win)queueAlerts(true);
 if(native){
  cap.Plugins?.App?.addListener('resume',()=>{if((real||state).alerts.enabled)queueAlerts(true)})
 }else if(!win)setInterval(()=>checkWeb(alertPlan(state)),20000)
}
function updateAlertUI(){
 const {enabled,time,hideNames}=state.alerts;
 $('privateSwitch').setAttribute('aria-checked',!!hideNames);
 $('privateSwitch').disabled=!!real||switchingPrivacy;
 $('privateExample').hidden=!hideNames;
 $('privateExample').textContent=tr('Example')+' · '+tr('{0} products to check',3);
 $('alertsSwitch').setAttribute('aria-checked',enabled);
 $('alertsSwitch').disabled=!!real||switchingPrivacy;
 $('alertTimeBox').hidden=!enabled||!!real;
 $('alertTime').value=time;
 $('alertHelp').textContent=tr(real?'Exit the preview to set reminders.':win?'When enabled, closing the window keeps Shelfday in the tray. Quit from the tray to stop. Reopen after restarting Windows.':native?'Your device schedules the next 60 summaries. Reopen the app to refresh. Delivery times may vary.':webApp?'Web reminders appear only while Shelfday is open on this device.':'Browser reminders work only while this preview is open.');
 $('alertStatus').textContent=alertIssue
}
let switchingPrivacy=false;
$('privateSwitch').onclick=async()=>{
 if(real||switchingPrivacy)return;
 switchingPrivacy=true;updateAlertUI();
 try{
  $('toast').hidden=true;
  await commit({...state,alerts:{...state.alerts,hideNames:!state.alerts.hideNames}});
  await alertQueue
 }catch(err){alertIssue=err.message}
 finally{switchingPrivacy=false;updateAlertUI()}
};
$('alertsSwitch').onclick=async()=>{
 if(real)return;
 const enabled=!state.alerts.enabled;
 $('alertsSwitch').disabled=true;
 try{
  if(enabled&&native){
   const permission=await notifications('requestPermissions');
   if(permission.display!=='granted')throw Error('permission')
  }
  alertIssue='';
  await commit({...state,alerts:{...state.alerts,enabled}});
  await alertQueue
 }catch(err){alertIssue=tr('Could not update alerts. Check notification permissions.')}
 finally{updateAlertUI()}
};
$('alertTime').onchange=async()=>{
 if(!real&&$('alertTime').validity.valid)try{
  await commit({...state,alerts:{...state.alerts,time:$('alertTime').value}});await alertQueue
 }catch(err){alertIssue=err.message}
 updateAlertUI()
};
$('alertTest').onclick=async()=>{
 if(real||!state.alerts.enabled)return;
 const msg=tr('This is a test reminder.');
 try{
  if(win)await request('testAlert',msg);
  else if(native)await notifications('schedule',{notifications:[{title:'Shelfday',body:msg,id:21060,isExactNotification:false}]});
  $('alertStatus').textContent=win||native?tr('Test reminder requested.'):msg
 }catch(err){$('alertStatus').textContent=tr('Could not update alerts. Check notification permissions.')}
};

