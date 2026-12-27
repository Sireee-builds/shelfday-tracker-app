// Web build only (node bundle.js web). Loaded after the shared app code.
// Label photos are read on this device by a self-hosted copy of Tesseract.js.
// No image, text or inventory data is sent to any server.
let ocrWorker:any=null,ocrLoading:Promise<any>|null=null,ocrIdle=0;
function loadScript(src:string){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.onload=resolve;
  s.onerror=()=>reject(Error(tr('Scanning failed. Try another image or type the expiry date.')));
  document.head.append(s)
 })
}
async function ocrReady(){
 if(ocrWorker)return ocrWorker;
 if(!ocrLoading)ocrLoading=(async()=>{
  $('status').textContent=tr('Preparing the label reader…');
  if(!window.Tesseract)await loadScript('/ocr/tesseract.min.js');
  const w=await Tesseract.createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false,gzip:true,cacheMethod:'none'});
  ocrWorker=w;return w
 })().finally(()=>{ocrLoading=null});
 return ocrLoading
}
let readerQueue=Promise.resolve('');
function webOcr(base64:string):Promise<string>{
 const mode=ocrPageMode, job=token;
 readerQueue=readerQueue.catch(()=>'').then(()=>job===token?recognizeLabel(base64,mode):'');
 return readerQueue
}
async function recognizeLabel(base64:string,mode:string):Promise<string>{
 clearTimeout(ocrIdle);
 try{
  const w=await ocrReady();
  $('status').textContent=tr('Reading the label…');
  await w.setParameters({tessedit_pageseg_mode:mode,user_defined_dpi:'300'});
  const {data}=await w.recognize('data:image/jpeg;base64,'+base64);
  return data.text||''
 }finally{
  // Free the reader's memory when it has not been used for two minutes.
  ocrIdle=setTimeout(()=>{const w=ocrWorker;ocrWorker=null;w?.terminate()},120000)
 }
}
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let installPrompt:any=null;
function installUI(){
 let box=$('installBox');
 if(!box){
  box=document.createElement('div') as Field;box.id='installBox';
  box.innerHTML='<p class="hint" id="installHint"></p><button type="button" class="btn" id="installApp" hidden></button>';
  $('storage').after(box);
  $('installApp').onclick=async()=>{
   const p=installPrompt;if(!p)return;installPrompt=null;
   await p.prompt();await p.userChoice.catch(()=>{});installUI()
  }
 }
 $('installHint').textContent=standalone()?tr('Shelfday is installed on this device.'):tr('Install Shelfday before adding products. Open your browser’s Share or menu button and choose Add to Home Screen. On iPhone and iPad, Safari and the Home Screen app keep separate shelves.');
 $('installApp').innerHTML=icon('download')+tr('Install Shelfday');
 $('installApp').hidden=!installPrompt||standalone()
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installUI()});
window.addEventListener('appinstalled',()=>{installPrompt=null;installUI()});
$('settings').addEventListener('click',()=>setTimeout(installUI));
installUI();
// Ask the browser to keep this site's storage when space runs low.
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&window.isSecureContext){
 let reloading=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!reloading&&navigator.serviceWorker.controller&&window.shelfdayUpdate){reloading=true;location.reload()}});
 const offer=(w:ServiceWorker|null)=>{
  if(!w||!navigator.serviceWorker.controller)return;
  clearTimeout(flash);$('toast').hidden=false;
  $('toast').innerHTML=icon('info')+'<span>'+esc(tr('A new version is ready.'))+'</span><button>'+esc(tr('Reload'))+'</button>';
  $('toast').querySelector('button').onclick=()=>{window.shelfdayUpdate=true;w.postMessage('skipWaiting')}
 };
 navigator.serviceWorker.register('/sw.js').then(r=>{
  offer(r.waiting);
  r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')offer(w)})});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})
 }).catch(()=>{})
}
// Keep the browser and home-screen status bar in step with the chosen theme.
function syncThemeColor(){
 const meta=document.querySelector('meta[name="theme-color"]');if(!meta)return;
 const color=getComputedStyle(document.querySelector('main')||document.body).backgroundColor;
 if(color&&color!=='rgba(0, 0, 0, 0)')meta.content=color
}
new MutationObserver(syncThemeColor).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode','style']});
syncThemeColor();
