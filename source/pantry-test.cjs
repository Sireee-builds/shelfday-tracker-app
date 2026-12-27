const {chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
p.setDefaultTimeout(7000);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
await p.goto('http://127.0.0.1:49327');const click=s=>p.click(s),fill=(s,v)=>p.fill(s,v),shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:'../../'+name+'.png'})};
await shot('new');await click('#sample');await shot('overview');await click('#firstBtn');await shot('first');await click('#closePantry');
await p.reload();await click('#scan');await click('#barcodeBtn');
const image=async kind=>({name:kind+'.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(kind=>{
const c=document.createElement('canvas');c.width=760;c.height=360;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,760,360);g.fillStyle='black';
if(kind==='barcode'){
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],flip=s=>s.replace(/[01]/g,v=>v==='0'?'1':'0');
const bits='101'+'006381'.split('').map((d,i)=>'LGLLGG'[i]==='L'?L[d]:flip([...L[d]].reverse().join(''))).join('')+'01010'+'333931'.split('').map(d=>flip(L[d])).join('')+'101';
[...bits].forEach((v,i)=>{if(v==='1')g.fillRect(85+i*6,35,6,250)})
}else{g.font='bold 42px Arial';['2 x MILK 3.99','BREAD 2.50','TOTAL 6.49'].forEach((s,i)=>g.fillText(s,50,80+i*85))}
return c.toDataURL().split(',')[1]},kind),'base64')});
const barcode=await image('barcode');
const direct=await p.evaluate(async bytes=>{
 const bmp=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'})),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);return readRetailCode(c)
},Array.from(barcode.buffer));console.log('WASM only',direct);assert.equal(direct,'4006381333931');
await p.setInputFiles('#codePhoto',barcode);await p.waitForSelector('#useCode');console.log('barcode',await p.inputValue('#digits'),await p.innerText('#pantryMsg'));assert.equal(await p.inputValue('#digits'),'4006381333931');
await click('#useCode');await fill('#pname','Coffee');await fill('#expiry','2028-10-01');await fill('#lot','A');await p.setInputFiles('#productFile','label.png');await p.waitForSelector('#productThumb');await click('#save');await p.waitForSelector('.productImage');await p.reload();await p.waitForSelector('.productImage');
await click('#scan');await click('#barcodeBtn');await fill('#digits','4006381333931');await click('#matchCode');await click('#useCode');assert.equal(await p.inputValue('#pname'),'Coffee');await fill('#lot','B');await fill('#expiry','2028-04-01');await click('#save');await click('#firstBtn');assert.match(await p.innerText('.priority:first-of-type'),/B/);await click('.priority:first-of-type');assert.match(await p.innerText('#batchList'),/2 units/);await p.keyboard.press('Escape');console.log('photo, batch and priority passed');
await click('#scan');await click('#receiptBtn');await p.setInputFiles('#receiptFile',await image('receipt'));await p.waitForSelector('.receiptLine',{timeout:45000});console.log('receipt',await p.inputValue('#receiptText'));assert.equal(await p.locator('.receiptLine').count(),2);
await p.setViewportSize({width:390,height:844});await shot('receipt');for(const input of await p.locator('.receiptLine input[type=date]').all())await input.fill('2028-03-01');const aligned=await p.locator('.receiptLine:first-child').evaluate(row=>{const a=row.querySelector('select').getBoundingClientRect(),b=row.querySelector('[type=date]').getBoundingClientRect();return a.y===b.y&&a.height===b.height});assert.ok(aligned);await click('#saveReceipt');await p.waitForSelector('#pantry',{state:'hidden'});await p.reload();await shot('phone');assert.equal(await p.locator('[data-edit]').count(),4);
await p.evaluate(()=>{let x=JSON.parse(localStorage['shelfday.v1']);Object.assign(x.products[2],{archived:true,outcome:'finished',archivedOn:'2026-01-01'});localStorage['shelfday.v1']=JSON.stringify(x)});await p.reload();await click('[data-go="3"]');await click('[data-suggest]');await p.waitForSelector('.buyLine');assert.equal(await p.locator('[data-suggest]').count(),0);await shot('restock');console.log('restock passed');await click('[data-go="0"]');await click('#settings');await click('[data-pref=shelf]');await click('#widgetsBtn');const popup=p.waitForEvent('popup');await click('#compactBtn');const w=await popup;await w.waitForSelector('#compactShelf');assert.match(await w.innerText('#compactShelf'),/To buy · 1/);await w.close();console.log('widget passed');await p.reload();await click('#revealFilters');await p.waitForSelector('#sortBox');await click('#revealFilters');await click('#scan');await shot('scannerPlus');await click('#nameBtn');
const pack=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=850;c.height=240;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,850,240);g.fillStyle='black';g.font='bold 70px Arial';g.fillText('OAT MILK',100,125);return c.toDataURL().split(',')[1]});
await p.setInputFiles('#packageFile',{name:'oat.png',mimeType:'image/png',buffer:Buffer.from(pack,'base64')});
await p.waitForSelector('#nameResults button',{timeout:30000});await click('#useName');assert.match(await p.inputValue('#pname'),/OAT MILK/i);await p.waitForSelector('#productThumb');console.log('product name and photo passed');assert.deepEqual(errors,[]);await b.close()
})().catch(e=>{console.error(e);process.exit(1)})

