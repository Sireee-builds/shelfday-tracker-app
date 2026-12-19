const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),url=require('url').pathToFileURL(path.resolve('www/index.html')).href;
(async()=>{
 const b=await chromium.launch();
 const failures=[];
 try{
 const p=await b.newPage({viewport:{width:1216,height:790},reducedMotion:'reduce'});
 p.setDefaultTimeout(5500);
 p.on('pageerror',err=>console.log(err.message,err.stack?.slice(0,220)));
 p.on('request',r=>{if(r.url().startsWith('http'))failures.push(r.url())});
 await p.goto(url);await p.waitForSelector('#sample');
 const click=s=>p.locator(s).click();
 await click('#add');await p.fill('#pname','Calendar');await p.fill('#notes','Food & drink');await p.fill('#location','Settings');await p.fill('#expiry','2028-09-24');await click('#save');
 await click('#sidebarAdd');await p.fill('#categoryName','Health kit');await click('#saveCat');
 const choices=['fil','id','es','fr','pt-BR','en'];
 const calendar=['Kalendaryo','Kalender','Calendario','Calendrier','Calendário','Calendar'];
 for(const [i,lang] of choices.entries()){
  await click('#settings');await p.selectOption('#language',lang);await p.waitForSelector('html[lang="'+lang+'"]');
  assert.equal(await p.locator('[data-go="1"] span').textContent(),calendar[i]);
  assert.equal(await p.locator('button.row strong').textContent(),'Calendar');
  assert.equal(await p.locator('[data-cat="10"] span.catText').textContent(),'Health kit');
  await click('#prefs .close');await p.reload();await p.waitForSelector('#mainnav button');
  assert.equal(await p.getAttribute('html','lang'),lang);assert.equal(await p.inputValue('#language'),lang);
  assert.equal(await p.locator('#language option').count(),6);
  console.log(lang,await p.locator('#title').textContent(),await p.locator('#date').textContent(),await p.locator('[data-cat="0"] .catText').textContent());
  for(const width of [1216,390,320]){
  await p.setViewportSize({width,height:800});
  const result=await p.evaluate(async lang=>{
   const issues=[];
   function check(screen){
    for(const el of document.querySelectorAll('body,main,aside,header,.actions,.calbar,.grid,.day,.prefNav,.dbody,.dfoot,.dhead,.options,#tabs,#filters,#cats,#mode,#packs,#looks,#swatches,#choices,.languageRow,.shareFormats,.yearRow,#monthList,dialog[open],button:not(.row):not(.filterBtn):not([data-cat]):not([data-category])')){
     if(el.clientWidth && el.scrollWidth-el.clientWidth>3)issues.push([lang,innerWidth,screen,el.id||el.className||el.innerText.slice(0,25),el.scrollWidth-el.clientWidth])
    }
   }
   check('shelf');settings();check('appearance');showPrefs('shelf');check('prefs');showPrefs('legal');check('legal');$('prefs').close();
   editor(state.products[0]);setMode('both');check('edit');$('editor').close();
   scanner();check('scan');$('scanner').close();picker('sort');check('sort');$('picker').close();
   openShare();check('share');setFormat('Backup');check('backup');$('sharePanel').close();
   go(1);check('calendar');jumpMonth();check('jump');$('jumpPanel').close();go();
   return issues
  },lang);
  failures.push(...result);
  if(lang==='id'||lang==='fr'||lang==='fil'){
   await click('#settings');await p.mouse.move(0,0);await p.screenshot({path:'lang-'+lang+'-'+(p.viewportSize().width)+'.png'});await click('#prefs .close')
  }
  }
  await p.setViewportSize({width:1216,height:790});
  await click('#shareTop');
  const download=p.waitForEvent('download');await click('#saveFile');await(await download).saveAs('lang-'+lang+'.pdf');await click('#sharePanel .close');
  await click('button.row');assert.equal(await p.inputValue('#notes'),'Food & drink');assert.equal(await p.inputValue('#location'),'Settings');await click('#editor .close')
 }
 const mobile=await b.newPage({viewport:{width:390,height:800},reducedMotion:'reduce'});
 mobile.setDefaultTimeout(5500);
 mobile.on('pageerror',err=>failures.push(err.message));
 await mobile.addInitScript(()=>{
  window.calls=[];
  window.Capacitor={Plugins:{},nativePromise:async(plugin,action,args)=>{
   window.calls.push([plugin,action]);
   if(plugin==='ShelfStore'&&action==='prepareShare')return {result:'file:///sample.pdf'};
   if(plugin==='Share'&&action==='share')return {};
   if(plugin==='ShelfStore')return {result:''};
   throw Error('Unknown plugin')
  }}
 });
 await mobile.goto(url);
 await mobile.click('#sample');await mobile.click('#settings');
 await mobile.selectOption('#language','es');await mobile.waitForSelector('html[lang="es"]');
 await mobile.click('#prefs .close');await mobile.click('#shareTop');await mobile.click('#sendFile');
 await mobile.waitForFunction(()=>!document.getElementById('sendFile').disabled);
 assert.deepEqual(await mobile.evaluate(()=>window.calls.slice(-2)),[['ShelfStore','prepareShare'],['Share','share']]);
 return failures
 }finally{await b.close()}
})().then(f=>{console.log('Issues',JSON.stringify(f.slice(0,24)));assert.equal(f.length,0)}).catch(e=>{console.error(e);process.exitCode=1})

