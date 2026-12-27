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
