const {session,evidence,watch}=require('./qa-browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const engine=process.argv[2]||'chromium';
const profiles=[[320,568],[390,844],[667,375],[844,390],[768,1024],[1024,768],[820,1180],[1280,800]];
session(engine,async(browser,url)=>{
 const results=[],issues=[];
 for(const [w,h] of profiles){
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:engine!=='firefox',deviceScaleFactor:1,reducedMotion:'no-preference'});
  watch(p,url,issues);
  // Keep leap-day and Next expiry assertions independent of the test machine's date.
  await p.clock.setFixedTime(new Date(2026,11,19,12));
  const steps=[],tap=async s=>{await p.locator(s).tap({timeout:5200});steps.push(s)},go=i=>tap('[data-go="'+i+'"]');
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('shelfday.v1')));
  const fill=(id,val)=>p.fill('#'+id,val),hidden=s=>p.waitForSelector(s,{state:'hidden'});
  const photo=(id)=>p.screenshot({path:evidence+'/'+engine+'-'+w+'-'+id+'.png'});
  try{
   await p.goto(url);await p.waitForSelector('#sample');await tap('#sample');
   await tap('[data-filter="expired"]');assert.equal(await p.locator('button.row').count(),1);
   await tap('[data-filter="soon"]');assert.equal(await p.locator('button.row').count(),3);
   await tap('[data-filter="all"]');await tap('#locations button:has-text("Fridge")');assert.equal(await p.locator('button.row').count(),2);
   await tap('#locations button:has-text("All locations")');await tap('#switchView');await p.waitForSelector('html[data-layout=cards]');await tap('#switchView');await p.waitForSelector('html[data-layout=list]');
   if(await p.locator('#catBox').isVisible()){await tap('#catBox');await tap('[data-pick="0"]')}else await tap('[data-cat="0"]');
   assert.equal(await p.locator('button.row').count(),2);
   await tap('#sortBox');await tap('[data-sort="4"]');assert.match(await p.locator('button.row').first().innerText(),/Oat milk/);
   await go(0);await fill('query','citrus');await tap('#clear');await tap('#end');
   await tap('#scan');await tap('#manual');await fill('pname','Night gel');await tap('[data-category="2"]');await tap('[data-mode="both"]');
   await fill('expiry','2031-01-01');await fill('opened','2099-01-31');await fill('months','1');await tap('#save');
   assert.equal(await p.isVisible('#editor'),true);assert.match(await p.innerText('#editError'),/earlier date/);
   await fill('opened','2024-01-31');await fill('months','49');await tap('#more');await tap('#more');await tap('#less');
   await fill('location','Bathroom');await p.selectOption('#remind','7');await tap('#save');await hidden('#editor');
   assert.equal((await read()).products[0].quantity,2);assert.match(await p.innerText('button.row'),/29 Feb 2028/);
   await tap('button.row');await fill('pname','Night serum');await tap('#save');await hidden('#editor');
   await p.reload();await p.waitForSelector('button.row');assert.match(await p.innerText('button.row'),/Night serum/);
   await go(1);await tap('[data-shift="1"]');await tap('[data-shift="-1"]');await tap('[data-shift="0"]');await tap('.day.now');await tap('#monthJump');await tap('#nextDue');
   await tap('[data-day="2028-02-29"]');await go(0);await tap('button.row');await tap('#archive');await tap('[data-reason="finished"]');await tap('#buyAgain');await tap('#archiveNow');await hidden('#archivePlan');
   assert.equal((await read()).shopping.length,1);await go(2);await tap('#showInsights');await tap('[data-unit="units"]');await tap('#insightPrev');await tap('#insightNext');await tap('[data-stat="finished"]');
   assert.equal(await p.locator('.insightItem').count(),1);if(w===390||w===768)await photo('insights');
   await tap('#insights .close');await tap('button.row');await tap('#archive');await go(0);assert.equal(await p.locator('button.row').count(),1);
   await go(3);await tap('#newBuy');await fill('buyName','Tea');await tap('#buyPlus');await tap('#buyMinus');await tap('#saveBuy');await hidden('#purchase');await tap('.buyLine:has-text("Tea") .tickBuy');
   await tap('.bought .intoShelf');assert.equal(await p.inputValue('#pname'),'Tea');await fill('expiry','2031-01-02');await tap('#save');await hidden('#editor');
   assert.equal((await read()).products.length,2);assert.equal((await read()).shopping.length,1);
   await go(0);await tap('#settings');await tap('[data-look="mode"][data-value="1"]');await tap('[data-look="theme"][data-value="3"]');await tap('[data-pref="shelf"]');await tap('#privateSwitch');await p.waitForSelector('#privateExample');
   await tap('#manage');await tap('[data-pick="0"]');await tap('#deleteCat');await tap('#cancelRemoval');await tap('#categoryDialog .close');await tap('#picker .close');
   await tap('[data-pref="legal"]');for(const policy of ['privacy','terms','licenses']){await tap('[data-policy="'+policy+'"]');await tap('#policy .close')}
   await tap('#prefs .dfoot .primary');await tap('#shareTop');await tap('#privateBackup');await tap('#sharePanel .close');await p.reload();await p.waitForSelector('button.row');
   const s=await read();assert.ok(s.alerts.hideNames);assert.equal(s.look.theme,3);assert.equal(s.look.mode,1);
   if(w===390||w===1024)await photo('night');
   console.log('PASS',w,h,steps.length);
  }catch(e){await photo('failure');issues.push([w,h,steps.at(-1),e.message.slice(0,250)]);console.error(w,steps.at(-1),e.message.slice(0,250));if(issues.length>=2)break}
  finally{results.push({w,h,steps});await p.close()}
 }
 fs.writeFileSync(evidence+'/'+engine+'-touch.json',JSON.stringify({engine,version:browser.version(),issues,results},null,2));
 assert.deepEqual(issues,[])
}).catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1})

