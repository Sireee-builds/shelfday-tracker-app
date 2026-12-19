const {session,evidence,watch}=require('./qa-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const engine=process.argv[2]||'chromium';
session(engine,async(browser,url)=>{
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const issues=[],checks=[];
 watch(p,url,issues);await p.goto(url);await p.waitForSelector('#sample');await p.locator('#catBox').tap();await p.locator('#newCat').tap();
 const long='SupercalifragilisticexpialidociousXX';
 await p.fill('#categoryName',long);await p.locator('#saveCat').tap();await p.waitForSelector('#categoryDialog',{state:'hidden'});
 assert.equal(await p.textContent('#title').then(v=>v.trim()),long);
 for(const [width,height] of [[320,568],[390,844],[667,375],[844,390],[768,1024],[834,1194],[1024,768],[1280,800]]){
  await p.setViewportSize({width,height});
  const result=await p.evaluate(async()=>{
   const check=[],errors=[];
   for(const lang of ['en','fil','fr','es','pt-BR','id']){
    state.look.language=lang;useLook();go(0,10);
    function inspect(screen,scope){
     check.push([innerWidth,lang,screen]);
     for(const el of [scope,...scope.querySelectorAll('main,header,.actions,.toolActions,#filters,#tabs,.dhead,.dfoot,.dbody,.options,#artGrid,#cats,#content,.categoryEmpty,.prefNav,.calbar,.grid,.alertRow,.shareFormats,.monthControl,.insightControls')]){
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+3&&getComputedStyle(el).overflowX!=='auto')errors.push([innerWidth,lang,screen,el.id||el.className||el.tagName,el.scrollWidth-el.clientWidth]);
     }
    }
    inspect('category',$('shell'));
    editor();setMode('both');inspect('edit',$('editor'));$('editor').close();
    picker('manage');inspect('picker',$('picker'));editCategory(10);inspect('manage',$('categoryDialog'));askCategoryRemoval(10);inspect('remove',$('categoryRemoval'));$('categoryRemoval').close();$('categoryDialog').close();$('picker').close();
    go(1);inspect('calendar',$('shell'));go(2);inspect('archive',$('shell'));$('showInsights').click();inspect('insights',$('insights'));$('insights').close();
    go(3);inspect('restock',$('shell'));$('newBuy').click();inspect('purchase',$('purchase'));$('purchase').close();
   }
   return {check,errors}
  });
  if(result.errors.length)console.log(width,result.errors.length,JSON.stringify(result.errors.slice(0,5)));
  issues.push(...result.errors);checks.push(...result.check)
 }
 fs.writeFileSync(evidence+'/'+engine+'-locales.json',JSON.stringify({engine,version:browser.version(),issues,checks}));
 console.log('Stress',engine,checks.length,'issues',issues.length);
 if(issues.length)process.exitCode=1
}).catch(e=>{console.error(e.message.slice(0,380));process.exitCode=1})

