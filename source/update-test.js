const {chromium}=require('playwright'),{PDFDocument}=require('pdf-lib'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),url=require('url').pathToFileURL(path.resolve('www/index.html')).href;
(async()=>{
 const browser=await chromium.launch();const issues=[];
 try{
 const p=await browser.newPage({viewport:{width:1220,height:810},reducedMotion:'no-preference'});p.setDefaultTimeout(5500);
 p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text().slice(0,210))});
 p.on('pageerror',e=>issues.push(e.message));
 p.on('request',r=>{if(r.url().startsWith('http'))issues.push('Network request '+r.url())});
 const click=s=>p.click(s),fill=(s,v)=>p.fill(s,v),save=async f=>{await p.mouse.move(0,0);await p.evaluate(async()=>await Promise.allSettled(document.getAnimations().map(a=>a.finished)));await p.screenshot({path:f+'.png'})};
 const resize=(width,height)=>p.setViewportSize({width,height});
 const download=async f=>{const event=p.waitForEvent('download');await click('#saveFile');await(await event).saveAs(f)};
 const fits=async tag=>{
  const failures=await p.evaluate(()=>[...document.querySelectorAll('header,main,aside,dialog[open],.dbody,.dfoot,.actions,.shareFormats,.motionRow,.calbar,.grid,.yearRow,.prefNav,#tabs,#filters')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth]));
  if(failures.length)issues.push([tag,failures])
 };
 await p.goto(url);await p.waitForSelector('#sample');await click('#sample');
 const switches=await p.evaluate(()=>{
  const navs=['[data-cat="0"]','[data-cat="1"]','[data-cat="2"]','[data-go="0"]','[data-go="1"]','[data-go="2"]','[data-go="0"]'];
  return navs.map(selector=>{document.querySelector(selector).click();return [document.querySelector('h1').textContent,document.querySelector('#content').getAnimations().length]})
 });
 console.log('Fast switches',JSON.stringify(switches));assert(switches.every(a=>a[1]===1));assert.equal(await p.locator('button.row').count(),7);
 await click('[data-cat="1"]');await save('perfume');await click('[data-go="0"]');await click('#shareTop');await save('sharing');await download('sample-report.pdf');
 assert.equal((await PDFDocument.load(fs.readFileSync('sample-report.pdf'))).getPageCount(),1);
 await p.selectOption('#scope','attention');await download('attention.pdf');await p.selectOption('#scope','1');await download('perfume.pdf');
 await click('#sharePanel .close');await click('[data-go="1"]');await click('#monthJump');await save('jump');await click('#nextDue');assert.ok(await p.locator('.agenda button.row').count()>0);
 await click('#settings');await click('#animationSetting');await click('#prefs .close');await click('[data-go="0"]');assert.equal(await p.getAttribute('html','data-motion'),'off');
 await click('#end');await p.reload();await p.waitForSelector('#sample');assert.equal(await p.getAttribute('html','data-motion'),'off');
 await click('#settings');await click('#animationSetting');await click('#prefs .close');
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForSelector('html[data-motion=off]');
 await click('#add');await fill('#pname','Jasmine eau de parfum');await fill('#expiry','2028-07-30');await fill('#location','PRIVATE-ROOM');await fill('#notes','PRIVATE-NOTE');await click('[data-category="1"]');await click('#save');
 await fill('#query','private-room');assert.equal(await p.locator('button.row').count(),1);
 await click('#shareTop');await download('private-check.pdf');await click('#privateBackup');await download('recovery.json');
 const back=JSON.parse(fs.readFileSync('recovery.json'));assert.equal(back.products[0].location,'PRIVATE-ROOM');
 const many=Array.from({length:61},(_,i)=>({...back.products[0],id:'z-'+i,name:i===1?'Floral 香水 · Crème':('Product '+(i+1)+' '+('N'.repeat(i%3===0?82:0))),quantity:i+1,archived:i===60}));
 many[60].name='ARCHIVEDITEM';
 await p.evaluate(s=>localStorage.setItem('shelfday.v1',s),JSON.stringify({...back,products:many}));
 await p.reload();await click('#shareTop');await download('many.pdf');
 const doc=await PDFDocument.load(fs.readFileSync('many.pdf'));assert(doc.getPageCount()>2);console.log('Long report',doc.getPageCount(),'pages');
 await click('#sharePanel .close');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForSelector('#sample');
 await click('#shareTop');await click('#privateBackup');await p.setInputFiles('#load','recovery.json');await click('#applyMerge');await p.waitForSelector('button.row');await click('button.row');assert.equal(await p.inputValue('#notes'),'PRIVATE-NOTE');assert.equal(await p.inputValue('#location'),'PRIVATE-ROOM');await click('#editor .close');
 await p.evaluate(()=>localStorage.clear());await p.reload();await click('#sample');
 for(const w of [320,360,390,640,770,920,1220]){
  await resize(w,w===320?600:844);await fits('shelf '+w);await click('#shareTop');await fits('share '+w);
  if(w===390)await save('sharephone');await click('#sharePanel .close');
  await click('[data-go="1"]');await fits('cal '+w);await click('#monthJump');await fits('month '+w);await click('#jumpPanel .close');
  await click('#settings');await fits('settings '+w);await click('[data-pref="legal"]');await click('[data-policy="licenses"]');await fits('licenses '+w);
  assert.equal(await p.locator('#license details').count(),16);if(w===1220)await save('notices');
  await click('#policy .close');await click('#prefs .close');await click('[data-go="0"]')
 }
 console.log('Sharing, privacy, restore, location, jump and reduced-motion checks finished.',JSON.stringify(issues));assert.deepEqual(issues,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
