const {session,evidence,watch}=require('./qa-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const engine=process.argv[2]||'chromium';
session(engine,async(browser,url)=>{
 const issues=[],passes=[];
 const p=await browser.newPage({viewport:{width:390,height:740},isMobile:engine!=='firefox',hasTouch:true,reducedMotion:'reduce'});
 watch(p,url,issues);
 const tap=s=>p.locator(s).tap(),read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('shelfday.v1')));
 const see=s=>p.waitForSelector(s),gone=s=>p.waitForSelector(s,{state:'hidden'});
 const pass=s=>{passes.push(s);console.log('PASS',s)};
 const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
 const move=async(sel,dx,dy,hold=0)=>{
  const el=p.locator(sel);await el.scrollIntoViewIfNeeded();
  const b=await el.boundingBox(),x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:1,x,y,radiusX:3,radiusY:3}]});
  if(cdp)await touch('touchStart',x,y);else{await p.mouse.move(x,y);await p.mouse.down()}
  for(let k=1;k<=7;k++){
   const a=x+Math.round(dx*k/7),b=y+Math.round(dy*k/7);
   if(cdp)await touch('touchMove',a,b);else await p.mouse.move(a,b)
  }
  if(hold)await p.waitForFunction(()=>categoryGesture?.to===state.categories.length-1);
  if(cdp){
   await touch('touchEnd');
   // Allow the touch stream and any inertial scroll to finish before a separate tap.
   await p.waitForTimeout(420)
  }else await p.mouse.up()
 };
 const slot=i=>'#pickBody [data-slot="'+i+'"] ',name=i=>slot(i)+'[data-pick]',handle=i=>slot(i)+'.categoryGrip';
 const load=async data=>{
  await p.evaluate(s=>localStorage.setItem('shelfday.v1',JSON.stringify(s)),data);await p.reload();await see('button.row')
 };
 try{
 await p.goto(url);await see('#sample');
 const start=await p.evaluate(()=>{
  const s=empty();s.products=[false,true].map((archived,i)=>({id:'p-'+i,category:0,name:['Tea','Coffee'][i],quantity:2,archived,notes:'',printed:'2032-10-02',months:0,opened:''}));
  s.shopping=[{id:'buy',category:0,name:'Tea',quantity:3,checked:true},{id:'buy2',category:1,name:'Tea',quantity:4,checked:false}];
  return validate(s)
 });
 await load(start);await tap('#catBox');
 await move(name(0),-24,1);assert.ok(!(await p.isVisible('#categoryRemoval')));assert.ok(await p.isVisible('#picker'));
 await move(name(0),-90,1);await see('#categoryRemoval');
 assert.ok(await p.isVisible('#destField'));assert.equal(await p.locator('#categoryDestination option[value="base-1"]').count(),0);
 await p.screenshot({path:evidence+'/'+engine+'-reassign.png'});await tap('#cancelRemoval');await gone('#categoryRemoval');assert.deepEqual(await read(),start);
 pass('Short drag, swipe, duplicate restock protection and cancel');
 const box=await p.locator('#pickBody').boundingBox(),grip=await p.locator(handle(0)).boundingBox();
 await move(handle(0),0,box.y+box.height-4-grip.y-grip.height/2,true);
 await p.waitForFunction(()=>state.categories.at(-1).id==='base-0');
 let s=await read();assert.deepEqual(s.products.map(i=>i.category),[9,9]);assert.deepEqual(s.shopping.map(i=>i.category),[9,0]);
 await tap(name(9));assert.equal(await p.locator('button.row').count(),1);assert.match(await p.innerText('#title'),/Food/);
 await p.reload();await see('button.row');assert.equal((await read()).categories.at(-1).id,'base-0');
 pass('Auto-scroll first to last, filter and reload');
 await tap('#catBox');await tap(handle(9));await p.selectOption('#categoryPosition','0');await tap('#saveCat');await gone('#categoryDialog');
 assert.deepEqual(await read(),start);pass('Position selector round-trip');
 await move(name(0),-80,0);await see('#categoryRemoval');await p.selectOption('#categoryDestination','base-2');await tap('#confirmRemoval');await gone('#categoryRemoval');
 s=await read();assert.equal(s.categories.length,9);assert.deepEqual(s.products.map(i=>i.category),[1,1]);assert.equal(s.categories[1].id,'base-2');assert.equal(s.shopping[0].quantity,3);assert.equal(s.shopping[0].category,1);assert.equal(s.shopping[1].category,0);
 await tap('#picker .close');await p.reload();await see('button.row');assert.match(await p.innerText('button.row'),/Cosmetics/);
 pass('Confirmed move preserves active, archived and restock entries');
 await p.evaluate(()=>localStorage.clear());await p.reload();await tap('#shareTop');await tap('#privateBackup');
 await p.setInputFiles('#load',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await see('#restorePlan');assert.doesNotMatch(await p.innerText('#restoreText'),/-1 new/);await tap('#applyMerge');await see('button.row');assert.deepEqual(await read(),s);
 pass('Restore nine-category backup on a fresh shelf');
 await p.setViewportSize({width:1200,height:795});await load(start);
 const h='#groups [data-slot="0"] .categoryGrip';
 await p.locator(h).focus();await p.keyboard.press('Alt+ArrowDown');await p.waitForFunction(()=>state.categories[1].id==='base-0');
 await p.keyboard.press('Alt+ArrowUp');await p.waitForFunction(()=>state.categories[0].id==='base-0');
 await p.keyboard.press('Delete');await see('#categoryRemoval');await p.keyboard.press('Escape');await gone('#categoryRemoval');assert.deepEqual(await read(),start);
 pass('Keyboard reorder, delete and Escape');
 const sole=structuredClone(start);sole.shopping.pop();sole.categories=sole.categories.slice(0,1);
 await load(sole);await move('[data-cat="0"]',-75,0);await see('#categoryRemoval');assert.equal(await p.isVisible('#destField'),false);
 await tap('#confirmRemoval');await gone('#categoryRemoval');s=await read();assert.equal(s.categories[0].name,'Uncategorized');assert.deepEqual(s.products,sole.products);assert.deepEqual(s.shopping,sole.shopping);
 pass('Last category safely replaced');
 assert.deepEqual(issues,[]);fs.writeFileSync(evidence+'/'+engine+'-categories.json',JSON.stringify({engine,version:browser.version(),gesture:cdp?'touch':'mouse',passes,issues},null,2))
 }catch(e){await p.screenshot({path:evidence+'/'+engine+'-gesture-failure.png'});console.error(await p.evaluate(()=>[state.categories.map(c=>c.id),categoryGesture?.to,document.querySelector('#pickBody').scrollTop]));throw e}
}).catch(e=>{console.error(e.message.slice(0,450),e.stack.split('\n').slice(-4));process.exitCode=1})

