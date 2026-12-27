let draftImage='',photoVersion=0,pantryJob=0;
function showImage(data:string){
 draftImage=data;$('productThumb').hidden=$('clearPhoto').hidden=!data;
 if(data)$('productThumb').src=data;else $('productThumb').removeAttribute('src');
 $('pickPhoto').textContent=data?'Change photo':'Add photo'
}
function loadExtras(p:Product|null){
 photoVersion++;$('save').disabled=false;showImage(p?.photo||'');
 $('lot').value=p?.batch||'';$('productCode').value=p?.barcode||'';
 loadCodePresets();
 const rows=p?state.products.filter(x=>!x.archived&&samePurchase(x,p)).sort(byDue):[];
 $('batchDetails').open=!!(p?.batch||rows.length>1);
 $('batchList').innerHTML=rows.length?'<p class="hint">'+rows.reduce((n,x)=>n+x.quantity,0)+' units across '+rows.length+' active batch(es)</p>'+rows.map(x=>'<button type="button" class="batchLine" data-batch="'+x.id+'">'+esc(x.batch||x.name)+' × '+x.quantity+' · '+pretty(dates(x).due)+'</button>').join(''):'';
 $('batchList').onclick=e=>{const id=(e.target as HTMLElement).dataset.batch;if(id&&id!==editing?.id&&confirm('Switch batches and discard unsaved edits?'))editor(rows.find(x=>x.id===id)!)}
}
$('pickPhoto').onclick=()=>$('productFile').click();
$('clearPhoto').onclick=()=>{photoVersion++;showImage('');$('save').disabled=false};
async function scaledPhoto(file:File,limit:number){
 if(file.size>32000000)throw Error('Choose a photo under 32 MB.');
 const img=new Image(),url=URL.createObjectURL(file);
 try{
 img.src=url;await img.decode();
 const c=document.createElement('canvas'),s=Math.min(1,limit/Math.max(img.width,img.height));
 c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
 const g=c.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c
 }finally{URL.revokeObjectURL(url)}
}
$('productFile').onchange=async()=>{
 const file=$('productFile').files?.[0];if(!file)return;
 const n=++photoVersion;$('save').disabled=true;$('productFile').value='';
 try{const c=await scaledPhoto(file,224);if(n===photoVersion)showImage(c.toDataURL('image/jpeg',.72))}
 catch{if(n===photoVersion)$('editError').textContent='Try a smaller JPEG or PNG.'}
 finally{if(n===photoVersion)$('save').disabled=false}
};
function byDue(a:Product,b:Product){return dates(a).due.localeCompare(dates(b).due)||Number(!!b.opened)-Number(!!a.opened)}
function priorityRows(){return state.products.filter(x=>!x.archived&&dates(x).due>=today()).sort(byDue)}
function drawQuickShelf(){
 const bar=$('quickShelf');bar.hidden=view!==0;
 if(!bar.children.length){bar.innerHTML='<button id="firstBtn">Use first</button>';$('firstBtn').onclick=useFirst}
 $('revealFilters').classList.toggle('hasFilter',sortChoice!==0||cat>=0||!!placeFilter)
}
$('revealFilters').onclick=()=>{
 const on=document.querySelector('main')!.classList.toggle('expandedFilters');
 $('revealFilters').setAttribute('aria-expanded',String(on))
};
$('widgetsBtn').onclick=widgetPanel;
function panel(title:string,html:string){
 pantryJob++;$('pantryTitle').textContent=title;$('pantryBody').innerHTML=html;$('pantryMsg').textContent='';
 $('pantry').showModal();$('pantry').querySelector('.dbody').scrollTop=0
}
$('closePantry').onclick=()=>$('pantry').close();
$('pantry').onclose=()=>{pantryJob++};
function useFirst(){
 const rows=priorityRows();
 panel('Use first','<p class="hint">All locations, earliest date first. Opened items come first on the same day. Check expired products separately.</p>'+ (rows.length?rows.map(p=>'<button class="priority" data-first="'+p.id+'">'+(p.photo?'<img class="productImage" alt="" src="'+p.photo+'">':artFor(p.category,'thumb'))+'<span>'+esc(p.name)+' × '+p.quantity+'<small>'+esc([p.location,p.batch,pretty(dates(p).due)].filter(Boolean).join(' · '))+'</small></span><b>'+countdown(delta(dates(p).due,today()))+'</b></button>').join(''):'<p>No upcoming dates.</p>'));
 for(const el of document.querySelectorAll<HTMLButtonElement>('[data-first]'))el.onclick=()=>{$('pantry').close();editor(rows.find(x=>x.id===el.dataset.first)!)}
}
function showSuggestions(){
 const rows:Product[]=[];
 for(const p of state.products.filter(x=>x.archived&&x.outcome==='finished').sort((a,b)=>b.archivedOn.localeCompare(a.archivedOn))){
 if(![...rows,...state.shopping,...state.products.filter(x=>!x.archived)].some(x=>samePurchase(x,p)))rows.push(p);
 if(rows.length===6)break
 }
 if(!rows.length)return;
 if(!state.shopping.length)$('content').querySelector('.empty')?.remove();
 $('content').insertAdjacentHTML('afterbegin','<div id="suggestions"><h3>Buy again?</h3><p class="hint">Finished and no longer on your shelf</p>'+rows.map((x,i)=>'<button class="btn" data-suggest="'+i+'">+ '+esc(x.name)+'</button>').join('')+'</div>');
 for(const el of document.querySelectorAll<HTMLButtonElement>('[data-suggest]'))el.onclick=async()=>{
 const x=rows[Number(el.dataset.suggest)]!;
 try{await commit({...state,shopping:[...state.shopping,{id:uid(),name:x.name,category:x.category,quantity:1,location:x.location,checked:false}]});render()}catch(e){toast(e.message)}
 }
}
function widgetPanel(){
 panel('Home screen','<p>On Android, install the native build, hold an empty area of the home screen and choose Widgets → Shelfday. The widget shows upcoming dates and your shopping count.</p><p>On supported browsers, install Shelfday and hold its app icon for quick actions. Browser shortcuts open the app.</p><button class="btn" id="openFirst">Use first</button> <button class="btn" id="openList">Shopping list</button>');
 if(webApp){
 $('pantryBody').insertAdjacentHTML('afterbegin','<button class="btn primary" id="compactBtn">Open desktop widget</button><p class="hint">Shows your saved shelf in a small browser window. Sample items are excluded.</p>');
 $('compactBtn').onclick=()=>{const w=window.open('/#widget','shelfdayWidget','popup,width=375,height=360');if(!w)$('pantryMsg').textContent='Allow pop-ups for Shelfday to open the widget.'}
 }
 $('openFirst').onclick=useFirst;$('openList').onclick=()=>{$('pantry').close();go(3)}
}
function openShortcut(){
 const action=location.hash.slice(1);if(!['first','add','shopping'].includes(action))return;
 if(action==='first')useFirst();else if(action==='add')editor();else go(3)
}
window.addEventListener('hashchange',openShortcut);
function compactShelf(){
 const host=$('shell');host.id='compactShelf';
 const redraw=()=>{
 const rows=priorityRows().slice(0,3);
 host.innerHTML='<h1>Shelfday</h1><h3>Use first</h3>'+ (rows.length?rows.map(p=>'<div><span>'+esc(state.alerts.hideNames?'Product':p.name)+'</span><b>'+esc(countdown(delta(dates(p).due,today())))+'</b></div>').join(''):'<p>No upcoming dates</p>')+'<h3>To buy · '+state.shopping.filter(p=>!p.checked).length+'</h3>';
 };
 window.addEventListener('storage',e=>{
 if(e.key==='shelfday.v1'||e.key===null){
 try{state=e.newValue?validate(JSON.parse(e.newValue)):empty();redraw()}catch{host.textContent='Reopen Shelfday to refresh.'}
 }
 });
 redraw();setInterval(redraw,60000)
}
function loadCodePresets(){
 const options=new Map<string,string>();
 for(const p of [...state.products].reverse())if(p.barcode&&!options.has(p.barcode))options.set(p.barcode,p.name);
 const select=$('presetCode');
 select.replaceChildren(new Option(tr('Choose a saved barcode'),''),...[...options].sort((a,b)=>a[1].localeCompare(b[1],locale())).map(([code,name])=>new Option(name+' · '+code,code)));
 select.hidden=$('presetLabel').hidden=!options.size;
 drawCode()
}
function drawCode(){
 const field=$('productCode'),value=String(field.value),graphic=$('codeDrawing');
 const valid=/^(?:\d{8}|\d{12,14})$/.test(value);
 field.setCustomValidity(value&&!valid?tr('Enter 8, 12, 13 or 14 digits.'):'');
 $('presetCode').value=[...$('presetCode').options].some(o=>o.value===value)?value:'';
 graphic.style.display=valid?'block':'none';
 $('codeHint').textContent=!value?tr('Enter a package number or generate a private shelf code.'):valid?tr('Code 128 preview'):tr('Enter 8, 12, 13 or 14 digits.');
 if(valid)(window as any).JsBarcode(graphic,value,{format:'CODE128',height:43,width:2,fontSize:15,margin:8})
}
$('productCode').oninput=drawCode;
$('presetCode').onchange=()=>{
 const code=$('presetCode').value;
 $('productCode').value=code;
 const known=code&&state.products.slice().reverse().find(x=>x.barcode===code);
 if(known&&!editing&&!$('pname').value.trim()){
 $('pname').value=known.name;selectCat(known.category);
 if(!$('location').value)$('location').value=known.location;
 if(!draftImage&&known.photo)showImage(known.photo)
 }
 drawCode()
};
$('generateCode').onclick=()=>{
 let code:string;
 do{
 const digits='20'+Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>n%10).join('');
 const sum=Array.from(digits).reduce((n,v,i)=>n+Number(v)*(i%2?3:1),0);
 code=digits+((10-sum%10)%10)
 }while(state.products.some(x=>x.barcode===code)||code===$('productCode').value);
 $('productCode').value=code;drawCode();$('codeHint').textContent=tr('Private shelf code. Save the product to reuse it.')
};
