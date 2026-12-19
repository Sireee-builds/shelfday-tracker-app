const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('url').pathToFileURL(require('path').resolve('www/index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 const issues=[];
 try{
 const watch=p=>{p.setDefaultTimeout(10000);p.on('pageerror',e=>{console.log(e.message);issues.push(e.message)});p.on('request',r=>{if(r.url().startsWith('http'))issues.push(r.url())})};
 const p=await browser.newPage({viewport:{width:1240,height:844},reducedMotion:'reduce',timezoneId:'America/Los_Angeles'});watch(p);
 const click=s=>p.click(s),save=async file=>{await p.mouse.move(0,0);await p.screenshot({path:file+'.png'})};
 const show=async()=>{await click('[data-go="2"]');await click('#showInsights')},close=()=>click('#insights .close');
 const total=key=>p.locator('[data-stat="'+key+'"] strong').innerText();
 await p.goto(url);await p.waitForSelector('#sample');await p.evaluate(()=>document.fonts.ready);
 await show();assert.equal(await total('all'),'0');await close();await click('[data-go="0"]');
 await click('#sample');await show();await save('insights');
 assert.equal(await total('finished'),'4');assert.equal(await total('discarded'),'1');assert.equal(await total('all'),'5');
 await click('[data-unit="units"]');assert.equal(await total('all'),'6');
 await click('[data-stat=discarded]');assert.equal(await p.locator('.insightItem').count(),1);
 await click('[data-period] >> nth=2');assert.equal(await total('discarded'),'2');await click('#insightNext');assert.equal(await total('other'),'1');
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{state.look.mode=1;useLook();drawInsights()});await save('insights-phone');
 for(const width of [320,390,760,1240]){
  await p.setViewportSize({width,height:780});
  const fits=await p.evaluate(()=>{
   const fails=[];
   for(const [key] of languageOptions){
    state.look.language=key;useLook();render();
    for(const el of document.querySelectorAll('#insights,#insights .dbody,.insightControls,.monthControl,.insightItem,#outcomeFilters,#outcomeFilters button,#trend,.trendColumn,.insightSub,#showInsights')){
     if(el.clientWidth&&el.scrollWidth-el.clientWidth>3)fails.push([key,innerWidth,el.id||el.className||el.innerText])
    }
   }
   return fails
  });
  issues.push(...fits)
 }
 await close();await click('#end');
 const seed=await p.evaluate(()=>{
  const base=empty();base.version=3;delete base.alerts.hideNames;
  const product={id:'legacy',category:0,name:'Test cereal',printed:'2030-04-15',opened:'',months:0,notes:'',quantity:3,archived:true,outcome:'finished'};
  base.products=[product,{...product,id:'fresh',name:'Private sample',archived:false,printed:today(),outcome:''}];
  localStorage.setItem('shelfday.v1',JSON.stringify(base));return base
 });
 await p.reload();await show();
 assert.equal(await total('all'),'0');await click('#missingShortcut');assert.equal(await total('finished'),'1');
 await click('[data-inspect="legacy"]');assert.equal(await p.inputValue('#archivedOn'),'');await p.fill('#archivedOn','2024-02-29');
 await p.selectOption('#editOutcome','discarded');await click('#save');await p.waitForSelector('#editor',{state:'hidden'});
 assert.equal(await total('all'),'0');await click('#missingShortcut');await p.selectOption('#insightMonth','2024-02');
 assert.equal(await total('discarded'),'1');await click('[data-unit="units"]');assert.equal(await total('discarded'),'3');
 await click('#insightPrev');assert.equal(await total('all'),'0');await click('#insightNext');assert.equal(await total('discarded'),'3');
 await close();await click('[data-edit="legacy"]');await click('#archive');await click('#toast button');
 await p.waitForFunction(()=>state.products.find(v=>v.id==='legacy').archivedOn==='2024-02-29');
 await click('[data-go="0"]');await click('[data-edit="fresh"]');await click('#archive');await click('[data-reason="finished"]');await click('#archiveNow');
 await p.waitForFunction(()=>state.products.find(v=>v.id==='fresh').archivedOn===today());await p.reload();await show();assert.equal(await total('finished'),'1');
 await click('[data-inspect="fresh"]');await click('#archive');await p.waitForFunction(()=>!state.products.find(v=>v.id==='fresh').archived);assert.equal(await total('finished'),'0');
 await close();await click('#settings');await click('[data-pref=shelf]');await click('#privateSwitch');await click('#alertsSwitch');await p.fill('#alertTime','00:00');await p.locator('#alertTime').blur();
 await p.waitForFunction(()=>state.alerts.hideNames&&state.alerts.time==='00:00');
 await p.locator('#privateSwitch').evaluate(el=>el.scrollIntoView({block:'center'}));await save('privacy-mode');
 const data=await p.evaluate(()=>{
  const plan=alertPlan(state);webDelivered='';checkWeb(plan);
  const limit={...plan,time:'23:59'};
  return {plan,body:$('toast').innerText,onlyOne:mobileSchedule(limit,new Date(today()+'T08:30:00'))[0].body,duplicate:mobileSchedule({...limit,products:plan.products.concat(plan.products)},new Date(today()+'T08:30:00'))[0].body}
 });
 assert.doesNotMatch(JSON.stringify(data),/Private sample|Test cereal/);assert.equal(data.onlyOne,'1 product to check');assert.equal(data.duplicate,'2 products to check');
 await p.reload();await click('#settings');await click('[data-pref=shelf]');assert.equal(await p.getAttribute('#privateSwitch','aria-checked'),'true');
 await click('#prefs .close');assert.match(await p.innerText('[data-edit="fresh"] strong'),/^Private sample\s*×3$/);
 const mobile=await browser.newPage({viewport:{width:390,height:804},reducedMotion:'reduce'});watch(mobile);
 seed.products[1].printed='2035-07-01';seed.alerts.enabled=true;
 await mobile.addInitScript(s=>{
  window.pending=[];window.cancelCount=0;
  window.Capacitor={Plugins:{},nativePromise:async(plugin,op,args)=>{
   if(plugin==='ShelfStore')return {result:op==='read'?JSON.stringify(s):''};
   if(op==='getPending')return {notifications:window.pending};
   if(op==='checkPermissions')return {display:'granted'};
   if(op==='schedule'){window.pending=args.notifications;return {}}
   if(op==='cancel'){window.cancelCount++;window.pending=[];return {}}
   throw Error('Unexpected plugin method '+op)
  }}
 },seed);
 await mobile.goto(url);await mobile.waitForFunction(()=>window.pending.length>0);
 assert.match(await mobile.evaluate(()=>window.pending[0].body),/Private sample/);
 await mobile.click('#settings');await mobile.click('[data-pref=shelf]');await mobile.click('#privateSwitch');
 await mobile.waitForFunction(()=>window.cancelCount===1&&window.pending.length===15&&!switchingPrivacy);
 assert.doesNotMatch(await mobile.evaluate(()=>JSON.stringify(window.pending)),/Private sample|Test cereal/);
 await mobile.click('#privateSwitch');await mobile.waitForFunction(()=>window.cancelCount===2&&window.pending.length===15);
 assert.match(await mobile.evaluate(()=>window.pending[0].body),/Private sample/);
 const computed=await p.evaluate(()=>{
  const old=validate({...empty(),version:3,alerts:{enabled:true,time:'08:30'}});
  const  bad=empty();bad.products=[{...state.products[0],archived:true,archivedOn:'2024-02-31'}];
  let rejected=false;try{validate(bad)}catch{rejected=true}
  return [old.alerts.hideNames,rejected,shiftPeriod('2026-01',-1),shiftPeriod('2025-12',1),validate(JSON.parse(JSON.stringify(state))).products[0].archivedOn]
 });
 assert.deepEqual(computed,[false,true,'2025-12','2026-01','2024-02-29']);
 console.log('Insights, undated archive, leap day, period navigation, units, restore, undo, six locales, private payloads, mobile cancellation and opt-out',issues);
 assert.deepEqual(issues,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

