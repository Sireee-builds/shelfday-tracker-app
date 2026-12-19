const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),url=require('url').pathToFileURL(require('path').resolve('www/index.html')).href;
(async()=>{
const browser=await chromium.launch();const issues=[];
try{
 const p=await browser.newPage({viewport:{width:1216,height:785},reducedMotion:'reduce'});
 p.setDefaultTimeout(12000);
 const watch=page=>{
  page.on('pageerror',e=>{issues.push(e.stack);console.log(e.message)});
  page.on('request',r=>{if(r.url().startsWith('http'))issues.push(r.url())})
 };watch(p);
 const click=s=>p.click(s),fill=(s,v)=>p.fill(s,v),save=async f=>{await p.mouse.move(1,1);await p.screenshot({path:f+'.png'})};
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('shelfday.v1')));
 await p.goto(url);await p.waitForSelector('#sample');await p.evaluate(()=>document.fonts.ready);
 await click('#sample');await save('all-locations');await click('#locations button:has-text("Fridge")');
 assert.equal(await p.locator('button.row').count(),2);await save('filtered');
 await click('#locations button:has-text("All locations")');await click('[data-cat="6"]');
 const iconChecks=await p.evaluate(()=>{
  let passes=0;
  for(let pack=0;pack<4;pack++)for(let mode=0;mode<2;mode++)for(let theme=0;theme<6;theme++){
   Object.assign(state.look,{pack,mode,theme});useLook();render();
   const btn=$('emptyAdd'),icon=btn.querySelector('.i'),rect=icon.getBoundingClientRect(),outer=btn.getBoundingClientRect();
   if(rect.width===18&&rect.height===18&&getComputedStyle(btn).color===getComputedStyle(icon).color&&Math.abs(rect.top+9-outer.top-outer.height/2)<1&&outer.height<51)passes++
  }
  Object.assign(state.look,{pack:1,mode:0,theme:3});useLook();render();return passes
 });console.log('Button checks',iconChecks);await save('rose-button');assert.equal(iconChecks,48);
 await click('[data-go="0"]');await click('#settings');await p.selectOption('#language','fil');await click('#prefs .close');
 await click('#shareTop');await click('#scope');await p.waitForTimeout(250);await save('fil-dropdown');
 console.log('Styled dropdown',await p.evaluate(()=>CSS.supports('appearance','base-select')));
 await p.keyboard.press('Escape');if(await p.isVisible('#sharePanel'))await click('#sharePanel .close');
 await click('#end');await click('#settings');await p.selectOption('#language','en');await click('#prefs .close');
 await click('#add');await fill('#pname','Fresh milk');await fill('#expiry','2030-03-01');await fill('#location','Kitchen');
 await p.selectOption('#remind','3');await click('#save');await click('button.row');
 await click('#archive');await click('[data-reason="finished"]');await click('#buyAgain');await save('buy-again');await click('#archiveNow');
 await p.waitForSelector('#toast button');assert.equal((await read()).shopping.length,1);assert.equal((await read()).products[0].outcome,'finished');
 await click('#toast button');await p.waitForSelector('button.row');assert.equal((await read()).shopping.length,0);
 await click('button.row');await click('#archive');await click('[data-reason="discarded"]');await click('#buyAgain');await click('#archiveNow');
 await click('[data-go="3"]');await click('#newBuy');await fill('#buyName','Fresh milk');await click('#saveBuy');assert.match(await p.innerText('#buyError'),/Already/);
 await fill('#buyName','Sun lotion');await p.selectOption('#buyCategory','9');await click('#buyPlus');await click('#saveBuy');
 await click('.tickBuy >> nth=0');await p.reload();await click('[data-go="3"]');
 assert.equal(await p.locator('.bought').count(),1);await save('restock');
 await p.setViewportSize({width:390,height:820});await save('restock-phone');
 await click('.bought .intoShelf');assert.equal(await p.inputValue('#location'),'Kitchen');assert.equal(await p.inputValue('#pname'),'Fresh milk');
 await click('#editor .close');assert.equal((await read()).shopping.length,2);
 await click('.bought .intoShelf');await fill('#expiry','2030-03-20');await click('#save');
 await p.waitForFunction(()=>state.shopping.length===1);assert.equal((await read()).products.length,2);
 await click('.editBuy');await fill('#buyName','Sun lotion SPF 30');await click('#saveBuy');await click('.tickBuy');await click('#clearBought');
 await p.waitForSelector('#emptyBuy');await click('#toast button');await p.waitForSelector('.buyLine');
 await click('#settings');await click('[data-pref="shelf"]');await click('#alertsSwitch');await fill('#alertTime','08:15');await p.locator('#alertTime').blur();await click('#alertTest');await save('reminders');
 assert.equal((await read()).alerts.time,'08:15');await click('#prefs .close');
 await click('[data-go="0"]');await click('#shareTop');await click('#privateBackup');
 const ready=p.waitForEvent('download');await click('#saveFile');const file=await ready;
 const back=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
 assert.equal(back.products[0].remind,3);assert.equal(back.shopping[0].name,'Sun lotion SPF 30');assert.equal(back.products[0].outcome,'discarded');
 await p.evaluate(()=>localStorage.clear());await p.reload();await click('#shareTop');await click('#privateBackup');
 await p.setInputFiles('#load',await file.path());await click('#applyMerge');await p.waitForSelector('button.row');
 assert.deepEqual((await read()).shopping,back.shopping);assert.equal((await read()).alerts.enabled,false);
 const checks=await p.evaluate(()=>{
  const out=[];
  for(const lang of languageOptions.map(o=>o[0])){
   state.look.language=lang;useLook();go(3);
   const fit=screen=>{
    for(const el of document.querySelectorAll('main,header,.dfoot,.dhead,.dbody,.buyLine,.options,.alertRow,.languageRow,.prefNav,.calbar,aside,aside button,dialog[open],#locations button')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+3&&!el.matches('[data-cat]'))out.push([lang,screen,el.id||el.className||el.innerText,el.scrollWidth-el.clientWidth])
    }
   };
   fit('list');buyEditor(state.shopping[0]);fit('purchase');$('purchase').close();
   settings();showPrefs('shelf');fit('alerts');$('prefs').close();
   editor(state.products[1]);archivePrompt(editing);fit('archive');$('archivePlan').close();$('editor').close();
  }
  return out
 });issues.push(...checks);
 const schedule=await p.evaluate(()=>{
  const old={...empty(),version:2};old.categories=old.categories.slice(0,6);old.categories.push({name:'Special',art:9,id:'special'});
  old.look.symbols=[1,0,2,1];old.products=state.products.map(x=>({...x,category:6}));const upgraded=validate(old);
  const defaultShelf=empty();defaultShelf.alerts.enabled=true;
  const p={...state.products[1],printed:'2032-03-01',remind:2};
  const plan=alertPlan({...defaultShelf,products:[p,{...p,remind:-2},{...p,archived:true},{...p,name:'Cream',remind:0}]});
  const dates=mobileSchedule(plan,new Date(2032,1,27,12,0));
  return [upgraded.categories[upgraded.products[0].category].name,upgraded.categories.length,upgraded.look.symbols,dates.map(n=>[localDay(n.schedule.at),n.body]),mobileSchedule({...plan,enabled:false}).length]
 });
 assert.deepEqual(schedule,['Special',11,[1,0,2,0,1],[['2032-02-28','Fresh milk'],['2032-02-29','Fresh milk'],['2032-03-01','Fresh milk, Cream']],0]);
 const m=await browser.newPage({viewport:{width:320,height:730},reducedMotion:'reduce'});watch(m);
 await m.addInitScript(()=>{
  window.batch=[];window.grant=false;window.Capacitor={Plugins:{},nativePromise:async(plugin,op,data)=>{
   if(plugin==='LocalNotifications'){
    if(op==='getPending')return {notifications:window.batch};
    if(op==='requestPermissions'||op==='checkPermissions')return {display:window.grant?'granted':'denied'};
    if(op==='cancel'){window.batch=[];return {}}
    if(op==='schedule'){window.batch=data.notifications;return {}}
    throw Error('Unexpected command')
   }
   return {result:''}
  }}
 });
 await m.goto(url);await m.click('#settings');await m.click('[data-pref=shelf]');await m.click('#alertsSwitch');
 await m.waitForSelector('#alertStatus:not(:empty)');assert.equal(await m.getAttribute('#alertsSwitch','aria-checked'),'false');
 await m.evaluate(()=>window.grant=true);await m.click('#alertsSwitch');await m.click('#prefs .close');
 await m.click('#add');await m.fill('#pname','Serum');await m.fill('#expiry','2035-09-01');await m.selectOption('#remind','2');await m.click('#save');
 await m.waitForFunction(()=>batch.length===3);assert(await m.evaluate(()=>batch.every(n=>n.isExactNotification===false)));await m.click('button.row');await m.selectOption('#remind','0');await m.click('#save');
 await m.waitForFunction(()=>batch.length===1);await m.click('button.row');await m.click('#archive');await m.click('#archiveNow');
 await m.waitForFunction(()=>batch.length===0);
 console.log('Restock, location, backup, translation, eligibility, permission and cancellation checks',issues);assert.deepEqual(issues,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

