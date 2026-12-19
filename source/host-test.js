(async()=>{
const wait=ms=>new Promise(r=>setTimeout(r,ms)),report={};
try{
 for(let i=0;i<100&&!$('sample')&&state.products.length===0;i++)await wait(70);
 report.title=document.title;report.start=state.products.length;
 report.ocr=await request('ocr',testImage);
 $('scan').click();
 const binary=Uint8Array.from(atob(testImage),c=>c.charCodeAt(0));
 await photo(new File([binary],'test.png',{type:'image/png'}));
 report.results=$('results').textContent;
 $('results').querySelector('button').click();
 report.expiry=$('expiry').value;
 $('pname').value='Vanilla perfume';selectCat(1);$('save').click();
 await wait(400);report.saved=JSON.parse(await request('read')).products.at(-1);
 report.secure=window.isSecureContext;report.cameraAPI=!!navigator.mediaDevices?.getUserMedia;
report.picker=CSS.supports('appearance','base-select');
const qaReminders={enabled:true,time:'00:00',title:'Test',open:'Open',exit:'Quit',products:[{name:'Test label',start:today(),end:today()}]};
const confidential={...qaReminders,hideNames:true,one:'1 product to check',many:'{0} products to check'};
report.privateOne=await request('probeSummary',JSON.stringify(confidential));
report.privateMany=await request('probeSummary',JSON.stringify({...confidential,products:[...confidential.products,...confidential.products]}));
if(report.privateOne!=='1 product to check'||report.privateMany!=='2 products to check')throw Error('Private summary failed');
report.reminder=await request('alerts',JSON.stringify(qaReminders));
report.noDuplicate=await request('alerts',JSON.stringify(qaReminders));
report.testReminder=await request('testAlert','Test only');
report.cancelled=await request('alerts',JSON.stringify({...qaReminders,enabled:false}));
 await wait(150);
$('settings').click();document.querySelector('[data-pref=shelf]').click();$('resize').click();await wait(1500);
report.phoneWidth=innerWidth;report.navBottom=document.querySelector('aside').getBoundingClientRect().top;
$('settings').click();document.querySelector('[data-pref=shelf]').click();$('resize').click();await wait(1500);
for(let i=0;i<40&&innerWidth<=630;i++)await wait(100);report.desktopWidth=innerWidth;
$('toast').hidden=true;
demo();await document.fonts.ready;await wait(400);
const data=await makePDF(reportRows('all'),'All active products',true);
report.pdf=await request('savePDF',data);
report.shareSetup=await request('sharePDF',data);
}catch(e){report.error=e.stack||e.message}
await request('report',JSON.stringify(report))
})();



