const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),url=require('url').pathToFileURL(path.resolve('www/index.html')).href;
(async()=>{
const browser=await chromium.launch();const failures=[];
try{
 const p=await browser.newPage({viewport:{width:1216,height:785},reducedMotion:'reduce'});p.setDefaultTimeout(4000);
 const click=s=>p.click(s),save=async f=>{await p.mouse.move(1,1);await p.screenshot({path:f+'.png'})},fill=(s,v)=>p.fill(s,v),has=async(s,t)=>assert.ok((await p.innerText(s)).includes(t),s+' missing '+t);
 p.on('pageerror',error=>failures.push(error.message));p.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.text().slice(0,200))});
 p.on('request',r=>{if(r.url().startsWith('http'))failures.push('network request')});
 const fit=async name=>{
  const problems=await p.evaluate(()=>Array.from(document.querySelectorAll('body, #shell,main, aside,header, #mainnav, .toolActions,.dfoot, .dbody, .dhead, #filters, #tabs, #artGrid, #mode, #packs, #swatches, #looks, #symbols, .prefNav, .options, #cats, .choice, .grid, dialog[open], .resultsList, .counter')).filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth]));
  if(problems.length)failures.push([name,problems]);
 };
 const look=async(key,val)=>{const s='[data-look="'+key+'"][data-value="'+val+'"]';await click(s);await p.waitForSelector(s+'[aria-pressed="true"]')};
 const done=()=>click('#prefs .dfoot .primary'),prefs=()=>click('#settings'),manage=async()=>{await prefs();await click('[data-pref=shelf]');await click('#manage')};
 const resize=(width,height=815)=>p.setViewportSize({width,height});
 await p.goto(url);await p.waitForSelector('#sample');await p.evaluate(()=>document.fonts.ready);
 await click('#sample');await save('shelf');await prefs();await save('appearance');await fit('style');
 for(const mode of [1,0]){
  await look('mode',mode);
  for(const theme of [1,2,3,4,5,0]){
   await look('theme',theme);
   const css=await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('#add'));return [c.backgroundColor,c.color]});
   function ratio(s){const [r,g,b]=s.match(/\d+/g).map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
   const [a,b]=css.map(ratio);assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,css.join(' '));await fit('mode'+mode+' theme'+theme)
  }
 }
 console.log('12 palette combinations passed');
 await look('mode',1);await look('theme',2);for(const k of [0,1,2,3])await look('pack',k);
 await look('shape',2);await look('shape',1);await look('layout',1);
 await click('#navPrefs summary');for(let i=0;i<5;i++)await click('[data-idx="'+i+'"][data-value="1"]');await fit('nav settings');await click('#navPrefs summary');
 await save('darkprefs');await done();assert.equal(await p.locator('.resultsList .row:visible').count(),7);await save('cards');await click('[data-go="1"]');await save('calendar');await click('[data-go="0"]');
 await resize(390,844);assert.equal(await p.locator('.resultsList .row:visible').count(),7);await save('darkphone');await click('#catBox');await save('mobilefilter');await click('[data-pick="0"]');
 assert.equal(await p.locator('button.row').count(),2);await click('#sortBox');await click('[data-sort="4"]');await has('button.row:first-of-type','Oat milk');
 await click('[data-go="0"]');await click('#sortBox');await click('[data-sort="0"]');
 await click('#scan');await fit('scanner');await save('darkscan');await click('#manual');await fit('editor');await click('#editor .close');
 await prefs();await click('[data-pref="legal"]');await save('legal');
 for(const type of ['privacy','terms','licenses']){
  await click('[data-policy="'+type+'"]');if(type!=='licenses')await has('#policy','sire.builds@zohomail.com');await fit(type);await click('#policy .close')
 }
 await done();await click('#end');await p.reload();await p.waitForSelector('#sample');
 assert.equal(await p.getAttribute('html','data-mode'),'dark');
 await prefs();await save('mobileprefs');await click('#resetLook');await done();
 await click('#sample');
 for(const w of [320,350,360,390,430,640,795,875,1040,1151,1190,1310,1440]){
  await resize(w,w<380?670:844);await fit('shelf '+w);
  if(w<=430){
   const centers=await p.evaluate(()=>Array.from(document.querySelectorAll('#mainnav button,footer button')).map(el=>{const r=el.getBoundingClientRect();return r.x+r.width/2}));
   const gaps=centers.slice(1).map((x,i)=>x-centers[i]);if(Math.max(...gaps)-Math.min(...gaps)>1)failures.push([w,'nav spacing',centers]);
   if(w===390)await save('lightphone');
   await prefs();await fit('preferences '+w);await click('#navPrefs summary');await fit('expanded preferences '+w);await click('#navPrefs summary');await done();
   await click('#add');await click('#inlineAdd');await fit('category '+w);await click('#categoryDialog .close');await click('#editor .close')
  }
 }
 await click('#end');await resize(1216,800);
 await p.evaluate(()=>localStorage.setItem('shelfday.v1',JSON.stringify({version:1,days:7,products:[{id:'old-1',name:'Legacy perfume',category:1,printed:'2028-03-05',opened:'',months:0,archived:false,notes:'Original'}]})));
 await p.reload();await p.waitForSelector('button.row');await has('#content','Legacy perfume');await click('#sidebarAdd');await fill('#categoryName','Perfume');await click('#saveCat');await has('#catError','already in use');
 await fill('#categoryName','Pet supplies');await click('[data-art="6"]');await save('category');await click('#saveCat');await has('#groups','Pet supplies');
 await click('#add');await fill('#pname','Food bags');await click('#inlineAdd');await fill('#categoryName','Special <Kitchen> & Coffee');await click('[data-art="7"]');await click('#saveCat');
 await p.waitForSelector('[data-category="11"].active');await fill('#expiry','2030-01-01');await click('#more');await click('#more');await click('#save');await has('#content','×3');
 await click('button.row:has-text("Food bags")');await click('#repeat');assert.equal(await p.inputValue('#expiry'),'');await fill('#expiry','2029-09-01');await click('#save');
 await click('[data-cat="11"]');assert.equal(await p.locator('button.row').count(),2);await click('[data-go="0"]');
 await manage();await click('[data-pick="11"]');await click('#deleteCat');assert.equal(await p.locator('#destField').isVisible(),true);await click('#cancelRemoval');
 await fill('#categoryName','Coffee supplies');await click('#saveCat');await click('[data-pick="10"]');await click('#deleteCat');await click('#confirmRemoval');await p.waitForSelector('#categoryRemoval',{state:'hidden'});await click('#picker .close');await done();
 await p.reload();await p.waitForSelector('button.row');await has('#content','Coffee supplies');
 const data=await p.evaluate(()=>JSON.parse(localStorage.getItem('shelfday.v1')));
 assert.equal(data.categories.length,11);assert.equal(data.products[1].category,10);assert.equal(data.categories[10].art,7);assert.equal(data.days,7);assert.equal(data.products[0].name,'Legacy perfume');assert.equal(data.products[0].quantity,1);
 await prefs();await click('[data-pref=shelf]');const backup=JSON.parse(JSON.stringify(data));backup.categories[10].id='other-user';backup.products[1].id='test-product';backup.products[1].name='Dark roast';
 await click('#openShare');await click('#privateBackup');
 await p.setInputFiles('#load',{name:'shelf.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await click('#applyMerge');await p.waitForSelector('#toast');await has('#content','Dark roast');
 console.log('Migration, category edits, quantity, duplication, filter/sort, backup merge, privacy, icon selection and navigation tests complete',JSON.stringify(failures));assert.deepEqual(failures,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

