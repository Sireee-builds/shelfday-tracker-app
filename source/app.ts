'use strict';
const $=(id:string):Field=>document.getElementById(id) as Field;

const esc=(s:unknown)=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as Record<string,string>)[k]!);
const cap=window.Capacitor;
const native=!!cap?.nativePromise,win=window.chrome?.webview;
const webApp=!native&&!win&&typeof webBuild!=='undefined';
let nav:string[]=[];
const outstanding=new Map<number,{resolve:(v:unknown)=>void,reject:(e:Error)=>void}>();let serial=0;
win?.addEventListener('message',({data:{id,error,result}}:{data:{id:number,error?:string,result?:unknown}})=>{
 const p=outstanding.get(id);if(!p)return;outstanding.delete(id);
 if(error)p.reject(Error(error));else p.resolve(result)
});
async function request(op:string,value:string=''):Promise<any>{
 if(win)return new Promise((resolve,reject)=>{const id=++serial;outstanding.set(id,{resolve,reject});win.postMessage({op,id,value})});
 if(native){
  return (await cap.nativePromise('ShelfStore',op,{value})).result
 }
 if(op==='save')return localStorage.setItem('shelfday.v1',value);
 if(op==='read')return localStorage.getItem('shelfday.v1')||'';
 if(op==='ocr'&&webApp)return webOcr(value);
 throw Error(tr('Open the Windows, Android or iPhone app to read label photos.'))
}
const uid=()=>crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
let state:Shelf=empty(),real:Shelf|null=null,view=0,cat=-1,filter='all',month='',chosen='',now=today(),busy=false,flash:ReturnType<typeof setTimeout>|undefined;
async function commit(next:Shelf){
 if(busy)throw Error(tr('Saving. Please wait.'));
 busy=true;
 try{
  next=validate(next);
  if(!real)await request('save',JSON.stringify(next));
  state=next;
  if(!real)queueAlerts();
 }finally{busy=false}
}
function toast(s:string,undo?:()=>unknown){
 clearTimeout(flash);$('toast').hidden=false;
 $('toast').innerHTML=icon('circle-check')+'<span>'+esc(s)+'</span>'+(undo?'<button>'+tr('Undo')+'</button>':'');
 if(undo)$('toast').querySelector('button').onclick=async()=>{try{await undo();$('toast').hidden=true}catch(e){toast(e.message)}};
 flash=setTimeout(()=>$('toast').hidden=true,4500)
}
function demo(){
 real=state;
 const plus=(d:number)=>new Date(Date.parse(today())+d*86400000).toISOString().slice(0,10);
 state={...empty(),days:real.days,look:real.look,categories:real.categories,products:([['Greek yogurt',0,-2,tr('Fridge')],['Oat milk',0,2,'Fridge door'],['Vitamin C serum',2,5,'Morning skincare'],['Jasmine eau de parfum',1,12,tr('Dressing table')],['Daily vitamins',3,36,'Kitchen'],['Dishwasher tablets',4,77,'Under the sink'],['Hand cream',2,91,'Travel bag']] as [string,number,number,string][]).map(([name,category,d,notes],i)=>({id:uid(),name,category,quantity:i===1?2:1,location:[tr('Fridge'),tr('Fridge'),tr('Bathroom cabinet'),tr('Dressing table'),tr('Pantry'),tr('Pantry'),tr('Bathroom cabinet')][i],remind:-1,printed:i===2?'':plus(d),opened:i===2?plus(-26):'',months:i===2?1:0,notes:i===2?notes:'',archived:false} as Product))};
 addDemoArchive();
 for(const p of state.products){
  const index=state.categories.findIndex(c=>c.id==='base-'+p.category);
  p.category=index<0?0:index
 }
 go()
}
function endDemo(){state=real!;real=null;$('toast').hidden=true;go()}
function go(v=0,c=-1){
 view=v;cat=c;placeFilter='';filter='all';$('query').value='';month=now.slice(0,7);chosen='';render();moveScreen()
}
function render(){
 updateButtons();
 $('date').textContent=pretty(now,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 $('title').textContent=cat>=0?categoryName(cat):nav[view];if(cat>=0)$('title').insertAdjacentHTML('afterbegin',artFor(cat,'titleStamp'));
 $('demo').hidden=!real;$('local').innerHTML=icon(real?'eye':'hard-drive')+'<span>'+(real?tr('Preview only'):win?tr('Saved on this PC'):native?tr('Saved on device'):webApp?tr('Saved in this browser'):tr('Browser preview'))+'</span>';
 $('mainnav').innerHTML=nav.map((n,i)=>`<button title="${n}" aria-label="${n}" class="${i===view&&(cat===-1||innerWidth<=820)?'active':''}" data-go="${i}">${symbol(i)}<span>${n}</span>${i===3&&state.shopping.length?'<b>'+state.shopping.filter(r=>!r.checked).length+'</b>':''}</button>`).join('');
 $('groups').innerHTML=state.categories.map((c,i)=>{
  const name=categoryName(i);
  const count=state.products.filter(p=>!p.archived&&p.category===i).length;
  return categorySlot(i,`<button title="${esc(name)}" aria-label="${esc(name)}" data-cat="${i}" class="${cat===i?'active':''}">${artFor(i)}<span class="catText">${esc(name)}</span>${count?'<b>'+count+'</b>':''}</button>`)
 }).join('');
 $('catBox').hidden=view!==0;
 $('tools').hidden=view===1||view===3;
 $('scan').hidden=$('add').hidden=$('shareTop').hidden=view===3;
 $('newBuy').hidden=view!==3;
 $('showInsights').hidden=view!==2;
 if($('insights').open)drawInsights();
 drawQuickShelf();showLocations();$('tabs').hidden=view===2;
 if(view===1)calendar();else if(view===3)restockView();else list();
}
function level(p:Product){
 const d=delta(dates(p).due,now);
 return d<0?'expired':d<=state.days?'soon':'later'
}
function countdown(d:number){return relativeDays(d)}
function row(p:Product){
 const {opened,due}=dates(p);
 const detail=opened&&opened===due?tr('After opening'):tr('Printed date');
 return `<button class="row position-relative" data-edit="${p.id}" title="${esc(p.name)}">
 <span class="item">${p.photo?'<img class="productImage" alt="" src="'+p.photo+'">':artFor(p.category,"thumb")}
 <span class="desc"><strong>${esc(p.name)}${p.quantity>1?'<em>×'+p.quantity+'</em>':''}</strong><small>${esc(categoryName(p.category))}${p.batch?' · #'+esc(p.batch):''}${p.archived?' · '+(p.archivedOn?pretty(p.archivedOn):tr('Undated')):''}${p.archived&&p.outcome?' · '+tr(p.outcome==='finished'?'Finished':'Discarded'):''}${p.location?' · '+esc(p.location):''}${p.notes?' · '+esc(p.notes):''}</small></span></span>
 <span class="due">${pretty(due)}<small>${detail}</small></span>
 <span class="badge ${level(p)}">${countdown(delta(due,now))}</span>${icon('chevron-right')}</button>`
}
function list(){
 const q=$('query').value.toLowerCase().trim();
 const base=state.products.filter(p=>p.archived===(view===2)&&(!placeFilter||placeKey(p)===placeFilter)&&(cat<0||cat===p.category)&&[p.name,p.batch||"",p.barcode||"",p.location||'',p.notes,categoryName(p.category)].join(' ').toLowerCase().includes(q));
 const count=(f:string)=>base.filter(p=>f==='all'||level(p)===f).length;
 $('tabs').innerHTML=[['all',tr('All products')],['soon',tr('Due soon')],['expired',tr('Expired')]].map(([f,n])=>`<button data-filter="${f}" aria-pressed="${filter===f}" class="${filter===f?'active':''}" title="${f==='soon'?tr('Today through the next {0} days',state.days):n}">${n}<b>${count(f)}</b></button>`).join('');
 const visible=base.filter(p=>filter==='all'||level(p)===filter);
 const sort=['expiry','latest','name','new','qty'][sortChoice];
 if(sort==='new')visible.reverse();else if(sort==='qty')visible.sort((a,b)=>b.quantity-a.quantity);
 else visible.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,locale()):(sort==='latest'?-1:1)*dates(a).due.localeCompare(dates(b).due));
 if(visible.length){
  $('content').innerHTML=`<div class="resultsList"><div class="row thead"><span>${tr('Product')}</span><span>${tr('Expiry date')}</span><span>${tr('Time left')}</span></div>`+visible.map(row).join('')+'</div>';
  return
 }
 if(!q&&!placeFilter&&cat>=0&&filter==='all'){
  $('content').innerHTML='<div class="empty categoryEmpty">'+artFor(cat)+'<h2>'+tr('No products here yet')+'</h2><p>'+tr('Add a product to {0}.',esc(categoryName(cat)))+'</p><button id="emptyAdd" class="btn primary">'+icon('plus') +tr('Add product')+'</button><button id="clear" class="link">'+tr('View all products')+'</button></div>';
  $('emptyAdd').onclick=()=>editor();$('clear').onclick=()=>go();return
 }
 const blank=cat===-1&&!q&&!placeFilter&&filter==='all';
 let caption=tr('Your shelf is empty'),desc=tr('Scan the date on a label or enter it by hand.'),action=real?'':'<button id="sample" class="link">'+tr('Preview a sample shelf')+'</button>',art='<div class="art">'+lineup()+'</div>';
 if(!blank){
  caption=q?tr('No matching products'):filter==='soon'?tr('Nothing due soon'):filter==='expired'?tr('No expired products'):tr('No products in this category');
  desc=q?tr('Try another name, category or note'):filter==='soon'?tr('No dates in the next {0} days',state.days):'';
  action='<button class="link" id="clear">'+tr('Clear filters')+'</button>';art=icon('search')
 }else if(view===2){
  caption=tr('No archived products');desc=tr('Open a product and choose Archive to move it here');action='';art=icon('archive')
 }
 $('content').innerHTML=`<div class="empty d-flex flex-column align-items-center justify-content-center">${art}<h2>${caption}</h2><p>${desc}</p>${action}</div>`;
 if($('sample'))$('sample').onclick=demo;
 if($('clear'))$('clear').onclick=()=>go(view)
}
function calendar(){
 const [y,m]=month.split('-').map(Number),first=month+'-01';
 const active=state.products.filter(p=>!p.archived).sort((a,b)=>dates(a).due.localeCompare(dates(b).due));
 const offset=(new Date(first).getUTCDay()+6)%7;
 const inMonth=active.filter(p=>dates(p).due.startsWith(month));
 const upcoming=inMonth.filter(p=>!chosen||dates(p).due===chosen);
 let grid=weekdayLabels().map(k=>'<div class="dow">'+k+'</div>').join('');
 for(let i=1-offset;i<=Math.ceil((daysIn(y,m)+offset)/7)*7-offset;i++){
  const date=ymd(y,m,i);
  if(!date){grid+='<div class="day"></div>';continue}
  const group=inMonth.filter(p=>dates(p).due===date);
  grid+=`<button class="day ${date===now?'now':''} ${date===chosen?'picked':''}" aria-label="${pretty(date)}, ${dueLabel(group.length)}" data-day="${date}"><b>${i}</b>${group.length?'<span class="'+level(group[0])+'">'+(group.length===1?esc(group[0].name):dueLabel(group.length))+'</span>':''}</button>`
 }
 $('content').innerHTML=`<div class="calbar"><h2><button id="monthJump" title="${tr('Jump to month')}" aria-haspopup="dialog">${pretty(first,{month:'long',year:'numeric'})}${icon('chevron-down')}</button></h2><div class="calnav"><button aria-label="${tr('Previous month')}" class="iconbtn" data-shift="-1">${icon('chevron-left')}</button><button class="btn" data-shift="0">${tr('Today')}</button><button aria-label="${tr('Next month')}" class="iconbtn" data-shift="1">${icon('chevron-right')}</button></div></div>
 <div class="grid">${grid}</div><div class="agenda"><h3>${chosen?pretty(chosen):tr('Due this month')}</h3>${upcoming.map(row).join('')||'<p>'+tr('No products due')+'</p>'}</div>`
}
document.addEventListener('click',e=>{
 const b=(e.target as Element).closest<Field>('button');if(!b)return;const d=b.dataset;
 if(b.id==='monthJump')jumpMonth();
 if(d.go!=null){go(+d.go);document.querySelector('[data-go="'+d.go+'"]')?.focus({preventScroll:true})}
 if(d.cat!=null){if(view===0){cat=cat===+d.cat?-1:+d.cat;render();moveScreen()}else go(0,+d.cat);document.querySelector('[data-cat=\"'+d.cat+'\"]')?.focus({preventScroll:true})}
 if(d.filter){filter=d.filter;list();tween($('content'),0,7,195);document.querySelector('[data-filter="'+filter+'"]').focus({preventScroll:true})}
 if(d.edit)editor(state.products.find(p=>p.id===d.edit)||null);
 if(d.mode)setMode(d.mode);
 if(d.category!=null)selectCat(+d.category);
 if(d.day){chosen=chosen===d.day?'':d.day;calendar();tween(document.querySelector('.agenda'));document.querySelector('[data-day=\"'+d.day+'\"]')?.focus({preventScroll:true})}
 if(d.shift!=null){
  let dt=new Date(month+'-01');dt.setUTCMonth(dt.getUTCMonth()+Number(d.shift));
  if(dt.getUTCFullYear()<1000||dt.getUTCFullYear()>9999)return;
  month=(+d.shift?dt.toISOString():now).slice(0,7);chosen=+d.shift?'':now;calendar();moveMonth(+d.shift);document.querySelector('[data-shift=\"'+d.shift+'\"]')?.focus({preventScroll:true})
 }
 if(d.close!=null)b.closest('dialog')!.close()
});
let incomingPurchase:string|null=null,editing:Product|null=null,mode='printed',category=0;
function selectCat(i:number){
 category=i;
 for(const b of $('cats').children as HTMLCollectionOf<HTMLElement>){let on=+(b.dataset.category!)===i;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)}
}
function setMode(m:string){
 mode=m;for(const b of $('mode').children as HTMLCollectionOf<HTMLElement>){let on=b.dataset.mode===m;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)}
 $('printFields').hidden=m==='opened';$('openFields').hidden=m==='printed';
 for(const k of ['expiry','opened','months']){
  const shown=k==='expiry'?m!=='opened':m!=='printed';$(k).disabled=!shown;$(k).required=shown
 }
 preview()
}
function fields(){
 return {printed:mode==='opened'?'':$('expiry').value,opened:mode==='printed'?'':$('opened').value,months:mode==='printed'?0:+$('months').value}
}
function invalidPastDate(){
 for(const id of ['opened','archivedOn']){
  const field=$(id);
  if(!field.disabled&&field.value&&field.value>today())return field
 }
}
function preview(){
 const {opened,due}=dates(fields());$('editError').textContent='';
 if(invalidPastDate()){
  $('preview').hidden=true;$('editError').textContent=tr('Choose today or an earlier date.');return
 }
 $('preview').hidden=!due;
 $('preview').innerHTML=due?icon('calendar-days')+'<span>'+(mode==='both'&&opened?tr('Opening limit')+' '+pretty(opened)+'<br>':'')+tr('Tracking')+' <strong>'+pretty(due)+'</strong> · '+countdown(delta(due,now))+'</span>':'';
}
function editor(p:Product|null=null){
 incomingPurchase=null;editing=p;$('editForm').reset();setProductAlert(p);setBuyButton(p);refreshCategoryUI();$('qty').value=p?.quantity||1;$('repeat').hidden=!p;$('edtitle').textContent=p?tr('Edit product'):tr('Add product');
 $('location').value=p?.location||'';
 $('places').innerHTML=[...new Set([...state.products.map(x=>x.location).filter(Boolean),tr('Fridge'),tr('Pantry'),tr('Bathroom cabinet'),tr('Dressing table')])].map(n=>'<option value="'+esc(n)+'"></option>').join('');
 $('pname').value=p?.name||'';$('notes').value=p?.notes||'';$('expiry').value=p?.printed||'';
 $('opened').max=now;$('opened').value=p?.opened||'';$('months').value=p?.months||'';
 selectCat(p?.category??(cat<0?0:cat));
 $('save').textContent=p?tr('Save changes'):tr('Save product');$('archive').hidden=!p;
 $('archive').innerHTML=p?.archived?icon('archive-restore')+tr('Restore'):icon('archive')+(langIndex()?tr('Archive item'):tr('Archive'));
 $('remove').hidden=!p?.archived;
 $('archivedFields').hidden=!p?.archived;
 $('archivedOn').disabled=$('editOutcome').disabled=!p?.archived;
 $('archivedOn').max=today();$('archivedOn').value=p?.archivedOn||'';
 $('editOutcome').value=p?.outcome||'';
 setMode(p?.opened?(p.printed?'both':'opened'):'printed');
 loadExtras(p);$('editor').showModal();$('editor').querySelector('.dbody').scrollTop=0
}
$('editForm').oninput=preview;
$('editForm').onsubmit=async e=>{
 e.preventDefault();
 const name=$('pname').value.trim();
 const invalidDate=invalidPastDate();
 if(invalidDate){preview();invalidDate.focus();return}
 if(!name){$('editError').textContent=tr('Enter a product name.');$('pname').focus();return}
 const p={...fields(),barcode:$('productCode').value.trim(),batch:$('lot').value.trim(),photo:draftImage,quantity:+$('qty').value,id:editing?.id||uid(),name,category,location:$('location').value.trim(),notes:$('notes').value.trim(),remind:+$('remind').value,outcome:editing?.archived?$('editOutcome').value:'',archivedOn:editing?.archived?$('archivedOn').value:'',archived:editing?.archived||false};
 if(mode!=='printed'&&!dates(p).opened){$('editError').textContent=tr('Check the opening date and the number of months.');return}
 $('save').disabled=true;
 try{
  const shopping=editing?state.shopping:state.shopping.filter(item=>incomingPurchase?item.id!==incomingPurchase:!samePurchase(item,p));
  await commit({...state,shopping,products:editing?state.products.map(other=>other.id===p.id?p:other):[...state.products,p]});
  $('editor').close();
  if(editing)render();else if(incomingPurchase)go(3);else go(0,cat===category?cat:-1);
  toast((editing?tr('Changes saved'):tr('Product added'))+(real?(langIndex()?' · '+tr('Preview only'):' in preview'):''))
 }catch(err){$('editError').textContent=err.message}finally{$('save').disabled=false}
};
async function moveProduct(id:string,archived:boolean,original:Product|null=null){
 await commit({...state,products:state.products.map(p=>p.id===id?{...p,archived,outcome:archived?original?.outcome||'':'',archivedOn:archived?original?.archivedOn||'':''}:p)});render()
}
$('archive').onclick=async()=>{
 const p=editing!;
 if(!p.archived){archivePrompt(p);return}
 try{await moveProduct(p.id,!p.archived);$('editor').close();toast(p.archived?tr('Restored to shelf'):tr('Product archived'),()=>moveProduct(p.id,p.archived,p))}
 catch(e){$('editError').textContent=e.message}
};
$('remove').onclick=()=>{
 $('message').textContent=tr('Permanently delete “{0}” from the archive?',editing!.name);$('confirm').showModal()
};
$('accept').onclick=async()=>{
 $('confirm').close();
 try{await commit({...state,products:state.products.filter(p=>p.id!==editing!.id)});$('editor').close();render();toast(tr('Product deleted'))}
 catch(e){$('editError').textContent=e.message}
};
$('resize').onclick=async()=>{
 $('prefs').close();await request('size',innerWidth<=630?'desktop':'phone')
};
$('windowDays').onchange=async()=>{
 try{await commit({...state,days:+$('windowDays').value});$('daysText').textContent=String(state.days);render()}
 catch(e){$('windowDays').value=state.days;$('importMsg').textContent=e.message}
};
function refresh(){
 if(now!==today()){
  now=today();if(!real)queueAlerts();$('opened').max=now;if($('editor').open)preview();render()
 }
}
async function start(){
 $('query').oninput=list;$('settings').onclick=settings;
 $('add').onclick=()=>editor();$('scan').onclick=()=>scanner();$('scanInside').onclick=()=>scanner();
 renderNotices();
 $('skipMain').onclick=()=>document.querySelector('main').focus();
 if(!win)$('storage').textContent=native?tr('Share a report or a private backup. Keep a local backup before uninstalling.'):webApp?tr('Your shelf is saved only in this browser on this device. Clearing site data removes it. Save a full backup regularly.'):tr('This browser preview has separate storage. Save a PDF or a backup to this device.');
 if(native){
  $('drop').querySelector('strong').textContent=tr('Choose a label photo');
  $('drop').querySelector('span').textContent=tr('or take one with your camera');
  cap.Plugins.App?.addListener('backButton',()=>{
   if(makingFile||removingCategory)return;const opened=['categoryRemoval','archivePlan','purchase','sharePanel','jumpPanel','confirm','scanner','categoryDialog','picker','policy','editor','insights','prefs'].find(id=>$(id).open);
   if(opened)$(opened).close();else if(view||cat>=0||filter!=='all')go();else if(real)endDemo();else cap.Plugins.App.minimizeApp()
  })
 }
 try{
  const data=await request('read');
  if(data)state=validate(JSON.parse(data));
 }catch(e){
  $('shell').innerHTML='<div class="empty"><h2>Unable to open your shelf</h2><p>'+esc(e.message)+'</p><p>The original data has been left untouched. Check the product file and reopen Shelfday.</p></div>';return
 }
 setupLanguages();useLook();if(webApp&&location.hash==='#widget'){compactShelf();return}go();openShortcut();startAlerts();setInterval(refresh,30000);window.addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',refresh)
}



