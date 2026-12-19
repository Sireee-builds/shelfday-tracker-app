const {session,evidence,watch}=require('./qa-browser.cjs'),fs=require('fs');
const engine=process.argv[2]||'chromium';
const profiles=[
 ['compact',320,568],['small-android',360,800],['iphone-se',375,667],['iphone',390,844],['pixel',412,915],['iphone-max',430,932],
 ['tablet-7',600,960],['fold',673,841],['ipad-mini',768,1024],['ipad-air',820,1180],['ipad-pro-11',834,1194],['android-tab',800,1280],['ipad-pro-13',1024,1366]
];
const selected=process.argv[3]?profiles.filter(([name])=>process.argv[3].split(',').includes(name)):profiles;
session(engine,async(browser,url)=>{
 const issues=[],results=[];
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:engine!=='firefox',deviceScaleFactor:1,reducedMotion:'reduce'});
 watch(p,url,issues);
 await p.goto(url);await p.waitForSelector('#sample');await p.locator('#sample').tap();await p.evaluate(()=>document.fonts.ready);
 const capture=async n=>p.screenshot({path:evidence+'/'+engine+'-'+n+'.png'});
 console.log(engine,browser.version(),'sample',await p.locator('button.row').count());
 for(const [name,w,h] of selected)for(const [width,height] of [[w,h],[h,w]]){
  const landscape=width>height,profile=name+(landscape?'-wide':'');
  console.log('Checking',profile);
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(r=>{requestAnimationFrame(()=>requestAnimationFrame(r));setTimeout(r,350)}));
  if(engine!=='firefox'&&['compact','iphone','iphone-wide','ipad-mini','ipad-air-wide','ipad-pro-11','iphone-se-wide','compact-wide','tablet-7-wide'].includes(profile))await capture(profile);
  const row=await p.evaluate(async label=>{
   let count=0,controls=0;const errs=[];
   const current=()=>Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.querySelector('#shell');
   const inspect=(name,root=current())=>{
    count++;
    const report=(el,msg)=>errs.push([name,el.id||el.className||el.tagName,msg]);
    const nodes=root.querySelectorAll('header, main, .pagetitle, #title, .actions, aside, nav, footer, .dhead, .dbody, .dfoot, .prefNav, #mode, #packs, #looks, #swatches, #cats, #artGrid, .categorySlot, .options, .toolActions, #tabs,#tools,#filters, .calbar,.grid,.resultsList,.counter,.alertRow, .monthControl,.trendColumn,.insightControls,.insightItem,.shareFormats,.buyLine, .productActions, button:not(.row):not(.filterBtn):not([data-cat]):not([data-category]):not([data-place]):not(.editBuy):not(.day)');
    for(const n of [root,...nodes]){
     if(!n.clientWidth)continue;
     if(n.scrollWidth-n.clientWidth>3&&getComputedStyle(n).overflowX!=='auto'&&!n.matches('.categorySlot'))report(n,'overflow-x '+(n.scrollWidth-n.clientWidth));
     if(n.matches('main,.dbody,aside,dialog[open]')&&n.scrollWidth>n.clientWidth+3)report(n,'side scroll '+(n.scrollWidth-n.clientWidth));
     if(n.matches('aside,button,header,footer,.dfoot,.prefNav,#tabs')&&n.scrollHeight>n.clientHeight+5&&getComputedStyle(n).overflowY==='hidden')report(n,'overflow-y '+(n.scrollHeight-n.clientHeight));
     if(n.matches('button'))controls++
    }
    if(root.tagName==='DIALOG'){
     const r=root.getBoundingClientRect(),body=root.querySelector('.dbody');
     if(r.top< -1||r.bottom>innerHeight+1||r.width>innerWidth+1)report(root,'off screen '+[r.top,r.bottom,r.width].map(Math.round));
     if(body&&body.clientHeight<60&&body.scrollHeight>body.clientHeight)report(root,'short body '+body.clientHeight);
    }else{
     for(const n of root.querySelectorAll('aside #settings,#mainnav button,#sidebarAdd,.brand,#local')){
      const r=n.getBoundingClientRect();if(r.width&&r.height&&(r.bottom>innerHeight+1||r.top< -1))report(n,'nav off screen '+Math.round(r.bottom));
     }
     const m=document.querySelector('main');
     if(m.clientHeight<Math.min(130,innerHeight*.55))report(m,'height '+m.clientHeight)
    }
   };
   const tap=s=>document.querySelector(s).click(),id=id=>document.getElementById(id);
   const shut=id=>document.getElementById(id).close();
   inspect('shelf',id('shell'));
   tap('#settings');inspect('appearance',id('prefs'));tap('#navPrefs summary');inspect('icons',id('prefs'));tap('#navPrefs summary');
   tap('[data-pref="shelf"]');inspect('settings',id('prefs'));tap('#manage');inspect('manage',id('picker'));tap('[data-pick="0"]');inspect('category',id('categoryDialog'));
   tap('#deleteCat');inspect('delete',id('categoryRemoval'));tap('#cancelRemoval');shut('categoryDialog');shut('picker');
   tap('[data-pref="legal"]');inspect('legal',id('prefs'));tap('[data-policy="licenses"]');inspect('license',id('policy'));shut('policy');shut('prefs');
   tap('#shareTop');inspect('report',id('sharePanel'));shut('sharePanel');
   tap('#add');tap('[data-mode="both"]');inspect('add',id('editor'));tap('#scanInside');inspect('scanner',id('scanner'));shut('scanner');shut('editor');
   tap('button.row');inspect('edit',id('editor'));tap('#archive');inspect('archivePlan',id('archivePlan'));shut('archivePlan');shut('editor');
   tap('[data-go="1"]');inspect('calendar',id('shell'));tap('#monthJump');inspect('jump',id('jumpPanel'));shut('jumpPanel');
   tap('[data-go="2"]');inspect('archive',id('shell'));tap('#showInsights');inspect('insights',id('insights'));shut('insights');
   tap('[data-go="3"]');inspect('restock',id('shell'));tap('#newBuy');inspect('purchase',id('purchase'));shut('purchase');
   tap('[data-go="0"]');
   return {label,width:innerWidth,height:innerHeight,count,controls,errs}
  },profile);
  results.push(row);if(row.errs.length)console.log(profile,row.errs.slice(0,3));
 }
 const info={engine,version:browser.version(),results,issues};
 fs.writeFileSync(evidence+'/'+engine+'-matrix.json',JSON.stringify(info,null,2));
 console.log('MATRIX',engine,results.length,results.reduce((n,r)=>n+r.count,0),'issues',issues.slice(0,3),results.reduce((n,r)=>n+r.errs.length,0));
 if(issues.length||results.some(x=>x.errs.length))process.exitCode=1;
}).catch(e=>{console.error(e);process.exitCode=1})

