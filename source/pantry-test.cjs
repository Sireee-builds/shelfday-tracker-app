const {chromium}=require('playwright'),assert=require('assert/strict');
(async()=>{
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:840}}),errors=[];
p.setDefaultTimeout(7000);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
await p.goto('http://127.0.0.1:49327');const click=s=>p.click(s),fill=(s,v)=>p.fill(s,v),shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:'../../'+name+'.png'})};

for(const width of [1440,390]){
 await p.setViewportSize({width,height:860});await p.evaluate(()=>localStorage.clear());await p.reload();
 assert.equal(await p.locator('#scan,#scanner,#scanInside,#barcodeBtn,#receiptBtn').count(),0);
 await click('#add');await fill('#pname','Milk');await fill('#productCode','123');
 assert.equal(await p.locator('#productCode').evaluate(e=>e.checkValidity()),false);
 await fill('#productCode','00123456');await click('#save');assert.ok(await p.isVisible('#editor'));
 await fill('#expiry','2028-04-15');await fill('#location','Fridge');await click('#save');await p.waitForSelector('[data-edit]');await p.reload();
 await click('#add');await p.selectOption('#presetCode','00123456');assert.equal(await p.inputValue('#pname'),'Milk');assert.equal(await p.inputValue('#location'),'Fridge');assert.equal(await p.inputValue('#expiry'),'');
 await fill('#expiry','2028-05-20');await click('#generateCode');const code=await p.inputValue('#productCode');assert.match(code,/^20[0-9]{11}$/);
 assert.equal([...code].reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10,0);
 await p.waitForSelector('#codeDrawing rect');await p.locator('#manualCode').scrollIntoViewIfNeeded();await shot('manual'+width);
 await click('#save');await p.waitForSelector('#editor',{state:'hidden'});await p.reload();await p.waitForSelector('[data-edit]');assert.equal(await p.locator('[data-edit]').count(),2);
 await fill('#query',code);await click('[data-edit]');assert.equal(await p.inputValue('#productCode'),code);assert.equal(await p.inputValue('#expiry'),'2028-05-20');await click('#editor .close');
 await click('[data-go="3"]');await click('#newBuy');await fill('#buyName','Tea');await fill('#buyPlace','Pantry');await click('#saveBuy');await click('[data-stock]');assert.equal(await p.inputValue('#location'),'Pantry');
 await fill('#expiry','2029-01-02');await click('#save');await p.waitForSelector('#editor',{state:'hidden'});await click('[data-go="0"]');assert.equal(await p.locator('[data-edit]').count(),3);
 console.log(width,'manual entry, validation, preset, generation, persistence and Restock passed')
}
assert.deepEqual(errors,[]);await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
