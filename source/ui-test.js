const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const url=pathToFileURL(require('path').resolve('www/index.html')).href;
(async()=>{
 const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
 const issues=[];
 for(const [width,height] of [[1210,780],[390,844],[350,645],[768,860]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});p.setDefaultTimeout(12000);
 p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text().slice(0,140))});
 p.on('request',r=>{if(r.url().startsWith('http'))issues.push('unexpected web request')});
 const click=s=>p.click(s),fill=(s,v)=>p.fill('#'+s,v),has=async(s,t)=>assert.match(await p.innerText(s),t);
 if(width<=400)await p.addInitScript(()=>{
  window.Capacitor={Plugins:{},nativePromise:async(plugin,op,data)=>{
   if(op==='ocr')return {result:'MFG 10/03/2026\nEXP 24/09/2028'};
   if(op==='save')localStorage.setItem('local',data.value);
   if(op==='read')return {result:localStorage.getItem('local')||''};return {result:''}
  }};
 });
 const fit=async tag=>{const sizes=await p.evaluate(()=>[...document.querySelectorAll('main,header,aside,dialog[open], .dbody, #tools, .dfoot, #tabs, #filters, #cats, #mode, #choices, .grid')].filter(el=>el.clientWidth>1&&el.scrollWidth>el.clientWidth+2).map(el=>[el.id||el.className||el.tagName,el.clientWidth,el.scrollWidth]));if(sizes.length)issues.push([width,tag,sizes])};
 await p.goto(url);assert.equal(await p.title(),'Shelfday');await p.waitForSelector('#sample');assert.equal(p.url(),url);
 await p.focus('#skipMain');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.tagName),'MAIN');
 await fit('empty');await click('#sample');await has('#tabs',/All products/);assert.equal(await p.locator('button.row').count(),7);await fit('demo');
 await click('[data-filter=expired]');assert.equal(await p.locator('button.row').count(),1);await click('#end');await has('#content',/empty/);
 await click('#add');await fill('pname','Rose cream');await click('[data-category="2"]');await click('[data-mode="both"]');
 await fill('expiry','2029-01-01');await fill('opened','2024-01-31');await fill('months','1');await has('#preview',/29 Feb 2024/);await fit('both');
 await click('#save');await has('#content',/Rose cream/);await has('#content',/29 Feb 2024/);
 await p.reload();await p.waitForSelector('button.row');await has('#content',/Rose cream/);
 await click('button.row');await fill('pname','Rose gel');await click('#save');await has('#content',/Rose gel/);
 await fill('query','missing');await has('#content',/No matching/);await click('#clear');
 await click('button.row');await click('#archive');if(await p.locator('#archivePlan').isVisible())await click('#archiveNow');await click('[data-go="2"]');await has('#content',/Rose gel/);
 await click('button.row');await fit('archive');await click('#archive');if(await p.locator('#archivePlan').isVisible())await click('#archiveNow');await click('[data-go="0"]');await has('#content',/Rose gel/);
 await click('[data-go="1"]');await click('[data-shift="1"]');await click('[data-shift="0"]');await fit('calendar');
 await click('#monthJump');const y=await p.inputValue('#yearPick');await click('#nextYear');assert.equal(+(await p.inputValue('#yearPick')),+y+1);await click('#prevYear');assert.equal(await p.inputValue('#yearPick'),y);await click('#jumpPanel .close');
 await click('[data-go="0"]');await click('button.row');await click('#alsoBuy');await p.waitForSelector('#alsoBuy:disabled');await click('#editor .close');
 await click('[data-go="3"]');await click('.editBuy');await click('#dropBuy');await p.waitForSelector('#emptyBuy');await click('#toast button');await p.waitForSelector('.buyLine');
 await click('[data-go="0"]');await click('#settings');await click('[data-pref=shelf]');await p.selectOption('#windowDays','30');await p.waitForFunction(()=>document.querySelector('#daysText').textContent==='30');await fit('settings');
 await click('#prefs .dfoot .primary');
 await click('#scan');await fit('scan');
 if(width<=400){
  const picker=p.waitForEvent('filechooser');await click('#upload');await (await picker).setFiles('label.png');await p.waitForSelector('#results button');await fit('photo');
  await p.locator('#results button').first().click();assert.equal(await p.inputValue('#expiry'),'2028-09-24');
  await fill('pname','Hand soap');await click('#save');await has('#content',/Hand soap/);
  await click('#scan');await click('#camera');await p.waitForFunction(()=>document.querySelector('#video').videoWidth>0);
  await click('#back');await p.waitForFunction(()=>!document.querySelector('#video').srcObject);await click('#camera');await p.waitForFunction(()=>document.querySelector('#video').videoWidth>0);
  await click('#snap');await p.waitForSelector('#results button');await click('#manual');await click('#editor .close');
 }else{
  await click('#manual');await click('#editor .close');
  await click('#settings');
  await click('[data-pref=shelf]');await click('#openShare');await click('#privateBackup');const done=p.waitForEvent('download');await click('#saveFile');const download=await done;await click('#sharePanel .close');
  await click('#prefs .dfoot .primary');await click('button.row');await click('#archive');if(await p.locator('#archivePlan').isVisible())await click('#archiveNow');await click('[data-go="2"]');await click('button.row');await click('#remove');await click('#accept');await has('#content',/No archived/);
  await click('#settings');await click('[data-pref=shelf]');await click('#openShare');await click('#privateBackup');await click('#pdfButton');await p.waitForSelector('#reportSettings');await click('#privateBackup');
  const chooser=p.waitForEvent('filechooser');await click('#restoreButton');await (await chooser).setFiles(await download.path());await click('#cancelMerge');await p.waitForSelector('#restoreButton');
  await p.setInputFiles('#load',await download.path());await click('#applyMerge');
  await p.waitForSelector('button.row');await has('#content',/Rose gel/)
 }
 console.log(width,'interactions passed');await p.close()
 }
 console.log('issues',JSON.stringify(issues));assert.deepEqual(issues,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


