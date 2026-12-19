// Shelfday website service worker. Generated into dist/ by `node bundle.js web`.
// It only caches Shelfday's own files so the app opens offline. Inventory data
// stays in the page's local storage and is never handled here.
declare const self:ServiceWorkerGlobalScope;
const VERSION='__VERSION__',SHELL_CACHE='shelfday-shell-'+VERSION,OCR_CACHE='shelfday-ocr-__OCR__';
const SHELL=['/','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/maskable-512.png','/icons/apple-touch-icon.png','/icons/favicon.svg'];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(SHELL_CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))))
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('shelfday-')&&k!==SHELL_CACHE&&k!==OCR_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
});
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
async function page(request:Request){
 const cache=await caches.open(SHELL_CACHE);
 try{
  const fresh=await Promise.race([fetch(request),new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('timeout')),4000))]);
  if(fresh.ok)cache.put('/',fresh.clone());
  return fresh
 }catch(e){
  return (await cache.match('/'))||Response.error()
 }
}
async function stored(request:Request,name:string){
 const cache=await caches.open(name),hit=await cache.match(request);
 if(hit)return hit;
 const fresh=await fetch(request);
 if(fresh.ok)cache.put(request,fresh.clone());
 return fresh
}
self.addEventListener('fetch',e=>{
 const r=e.request,url=new URL(r.url);
 if(r.method!=='GET'||url.origin!==location.origin)return;
 if(r.mode==='navigate'||url.pathname==='/'||url.pathname==='/index.html')return e.respondWith(page(r));
 if(url.pathname.startsWith('/ocr/'))return e.respondWith(stored(r,OCR_CACHE));
 if(SHELL.includes(url.pathname))return e.respondWith(stored(r,SHELL_CACHE))
});
