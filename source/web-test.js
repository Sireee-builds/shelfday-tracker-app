// End-to-end check of the website build in dist/, served on localhost with the
// same response headers as vercel.json. Uses synthetic data only.
// Run: npm run test:web   (needs Playwright with Chromium; WEB_ENGINES=chromium,webkit to add engines)
// Live: WEB_BASE=https://shelfday.sirebuilds.com node web-test.js
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const pw=require('playwright');
const root=path.resolve('dist'),rules=JSON.parse(fs.readFileSync('vercel.json','utf8')).headers;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain','.gz':'application/gzip','.webmanifest':'application/manifest+json'};
const match=(source,p)=>new RegExp('^'+source.replace(/\(\.\*\)/g,'.*')+'$').test(p);
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://x').pathname);
 let file=path.join(root,p==='/'?'index.html':p);
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end('Not found')}
 const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream'};
 for(const r of rules)if(match(r.source,p))for(const h of r.headers)headers[h.key]=h.value;
 res.writeHead(200,headers);fs.createReadStream(file).pipe(res)
});
(async()=>{
 // WEB_BASE=https://shelfday.sirebuilds.com checks a live deployment instead of dist/.
 if(!process.env.WEB_BASE)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.WEB_BASE?process.env.WEB_BASE.replace(/\/$/,''):'http://localhost:'+server.address().port;
 const engines=(process.env.WEB_ENGINES||'chromium').split(',');
 const results=[];
 try{
  for(const engine of engines){
   const browser=await pw[engine].launch();
   const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow',...(engine==='chromium'?{hasTouch:true,isMobile:true}:{})});
   const page=await ctx.newPage();page.setDefaultTimeout(60000);
   const issues=[];
   page.on('pageerror',e=>issues.push('pageerror: '+e.message));
   page.on('console',m=>{if(m.type()==='error')issues.push('console: '+m.text().slice(0,200))});
   page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(data|blob):/.test(r.url()))issues.push('external request: '+r.url())});
   await page.goto(base+'/');
   assert.equal(await page.title(),'Shelfday');
   await page.waitForSelector('#sample');
   assert.match(await page.innerText('#local'),/Saved in this browser/);
   // Manifest and icons resolve.
   const icons=await page.evaluate(async()=>{const m=await (await fetch('/manifest.webmanifest')).json();return Promise.all(m.icons.map(async i=>[i.src,(await fetch(i.src)).status]))});
   for(const [src,status] of icons)assert.equal(status,200,src);
   // Scan the supplied label with the on-device reader, then save the product.
   await page.click('#scan');
   const picker=page.waitForEvent('filechooser');await page.click('#upload');await (await picker).setFiles('label.png');
   const t0=Date.now();
   await page.waitForFunction(()=>document.querySelectorAll('#results button').length||/No date|failed/i.test(document.querySelector('#status').textContent),null,{timeout:120000});
   const ocrSeconds=((Date.now()-t0)/1000).toFixed(1);
   const found=await page.$$eval('#results button',b=>b.map(x=>x.innerText.split('\n')[0]));
   const status=await page.innerText('#status');
   assert.ok(found.some(s=>/2028/.test(s)),'OCR result: '+JSON.stringify({found,status}));
   await page.locator('#results button',{hasText:'2028'}).first().click();
   await page.fill('#pname','Test cream');await page.click('[data-category="2"]');await page.click('#save');
   await page.waitForSelector('button.row');assert.match(await page.innerText('#content'),/Test cream/);
   // Persistence across reloads, then offline start from the service worker cache.
   await page.reload();await page.waitForSelector('button.row');assert.match(await page.innerText('#content'),/Test cream/);
   const sw=await page.evaluate(async()=>{await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller});
   let offline='skipped';
   if(sw){
    await ctx.setOffline(true);
    await page.reload();await page.waitForSelector('button.row');assert.match(await page.innerText('#content'),/Test cream/);
    offline='passed';
    await ctx.setOffline(false)
   }
   // Settings shows the install guidance and the web OCR licenses.
   await page.click('#settings');await page.click('[data-pref=shelf]');
   assert.ok(await page.locator('#installHint').isVisible());
   const legal=await page.evaluate(()=>licenses.map(l=>l.name));
   assert.ok(legal.includes('tesseract.js')&&legal.includes('tesseract.js-core'));
   const realIssues=issues.filter(s=>!/Failed to load resource.*(net::ERR_INTERNET_DISCONNECTED|net::ERR_FAILED)/.test(s));
   assert.deepEqual(realIssues,[]);
   results.push({engine,version:browser.version(),ocrSeconds,dates:found,serviceWorker:sw,offline});
   await browser.close()
  }
  console.log(JSON.stringify(results,null,1));console.log('Website checks passed.')
 }finally{if(server.listening)server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
