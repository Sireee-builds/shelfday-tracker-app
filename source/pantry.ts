let draftImage='',photoVersion=0,pantryJob=0;
function showImage(data:string){
 draftImage=data;$('productThumb').hidden=$('clearPhoto').hidden=!data;
 if(data)$('productThumb').src=data;else $('productThumb').removeAttribute('src');
 $('pickPhoto').textContent=data?'Change photo':'Add photo'
}
function loadExtras(p:Product|null){
 photoVersion++;$('save').disabled=false;showImage(p?.photo||'');
 $('lot').value=p?.batch||'';$('productCode').value=p?.barcode||'';
 const rows=p?state.products.filter(x=>!x.archived&&samePurchase(x,p)).sort(byDue):[];
 $('batchDetails').open=!!(p?.batch||p?.barcode||rows.length>1);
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
$('barcodeBtn').onclick=()=>{$('scanner').close();barcodePanel()};
$('receiptBtn').onclick=()=>{$('scanner').close();receiptPanel()};
$('nameBtn').onclick=()=>{$('scanner').close();packagePanel()};
$('widgetsBtn').onclick=widgetPanel;
function panel(title:string,html:string){
 pantryJob++;$('pantryTitle').textContent=title;$('pantryBody').innerHTML=html;$('pantryMsg').textContent='';
 for(const input of $('pantryBody').querySelectorAll<HTMLInputElement>('input[type=file]')){
 const chooser=document.createElement('button');chooser.className='chooseImage';chooser.type='button';
 chooser.innerHTML=icon('image')+'<span>Choose photo</span>';chooser.onclick=()=>input.click();
 input.hidden=true;input.before(chooser);input.addEventListener('change',()=>{chooser.querySelector('span')!.textContent=input.files?.[0]?.name||'Choose photo'})
 }
 if(['Scan receipt','Scan barcode','Read product name'].includes(title)){
 const modes=document.createElement('div');modes.className='modeRow';
 ['Expiry','Barcode','Receipt','Product'].forEach((label,i)=>{
 const b=document.createElement('button');b.textContent=label;
 const chosen=i===['','Scan barcode','Scan receipt','Read product name'].indexOf(title);
 b.setAttribute('aria-pressed',String(chosen));
 b.onclick=()=>{
 if(chosen)return;
 if($('receiptRows')?.children.length&&!confirm('Leave receipt review and discard the unsaved lines?'))return;
 if(i===0){$('pantry').close();scanner()}else if(i===1)barcodePanel();else if(i===2)receiptPanel();else packagePanel()
 };
 modes.append(b)
 });
 $('pantryBody').prepend(modes)
 }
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
 const action=location.hash.slice(1);if(!['first','receipt','shopping'].includes(action))return;
 if(action==='first')useFirst();else if(action==='receipt')receiptPanel();else go(3)
}
window.addEventListener('hashchange',openShortcut);
function barcodePanel(){
 panel('Scan barcode','<p class="hint">Choose a clear photo of a UPC or EAN. Shelfday remembers products saved on this device.</p><input type="file" id="codePhoto" accept="image/*"><label>Barcode<input id="digits" maxlength="14" inputmode="numeric"></label><button class="btn primary" id="matchCode">Find product</button><div id="matched"></div>');
 $('matchCode').onclick=()=>{
 const code=$('digits').value.trim();$('matched').replaceChildren();
 if(!/^(?:\d{8}|\d{12,14})$/.test(code)){$('pantryMsg').textContent='Enter 8, 12, 13 or 14 digits.';return}
 const match=state.products.slice().reverse().find(p=>p.barcode&&p.barcode.padStart(14,'0')===code.padStart(14,'0'));
 $('pantryMsg').textContent=match?'Saved product found. Confirm the new expiry date.':'New code. Add the name once to remember it.';
 $('matched').innerHTML='<button class="btn" id="useCode">'+esc(match?'Add batch · '+match.name:'Add new product')+'</button>';
 $('useCode').onclick=()=>{
 $('pantry').close();editor();$('productCode').value=code;$('batchDetails').open=true;
 if(match){$('pname').value=match.name;selectCat(match.category);$('location').value=match.location;showImage(match.photo||'')}
 }
 };
 $('digits').oninput=()=>$('matched').replaceChildren();
 $('codePhoto').onchange=async()=>{
 const file=$('codePhoto').files?.[0];if(!file)return;
 const job=++pantryJob;$('pantryMsg').textContent='Reading barcode…';$('matched').replaceChildren();$('digits').value='';
 try{
 const c=await scaledPhoto(file,1700);if(job!==pantryJob)return;
 const z=(window as any).ZXing,reader=new z.MultiFormatReader();
 reader.setHints(new Map([[z.DecodeHintType.POSSIBLE_FORMATS,[z.BarcodeFormat.EAN_8,z.BarcodeFormat.EAN_13,z.BarcodeFormat.UPC_A,z.BarcodeFormat.UPC_E]],[z.DecodeHintType.TRY_HARDER,true]] as any));
 const decode=(canvas:HTMLCanvasElement)=>reader.decodeWithState(new z.BinaryBitmap(new z.HybridBinarizer(new z.HTMLCanvasElementLuminanceSource(canvas)))).getText();
 let code=webApp?await readRetailCode(c):'';
 if(job!==pantryJob)return;
 if(!code){try{code=decode(c)}catch{code=decode(quarterTurn(c,1))}}
 $('digits').value=code;$('matchCode').click()
 }catch{if(job===pantryJob)$('pantryMsg').textContent='No readable barcode. Try another photo or enter the digits.'}
 }
}
function receiptPanel(){
 panel('Scan receipt','<p class="hint">Choose a receipt photo or paste item lines. Check the names, quantities and expiry dates before saving. Prices are ignored.</p><input type="file" id="receiptFile" accept="image/*"><details id="receiptSource" open><summary>Receipt text</summary><textarea id="receiptText" rows="4" placeholder="2 x Milk 3.99&#10;Bread 2.50" aria-label="Receipt text"></textarea><button class="btn" id="parseReceipt">Review items</button></details><form id="receiptForm"><div id="receiptRows"></div><button type="button" id="extraRow" class="link">+ Add line</button><button hidden class="btn primary" id="saveReceipt">Save to shelf</button></form>');
 const add=(name='',qty=1)=>{
 const line=document.createElement('fieldset');line.className='receiptLine';
 const prior=state.products.find(p=>nameKey(p.name)===nameKey(name));
 line.innerHTML='<input required aria-label="Product name" placeholder="Product name" maxlength="100" value="'+esc(name.slice(0,100))+'"><input required aria-label="Quantity" type="number" min="1" max="9999" value="'+qty+'"><button type="button" aria-label="Remove line">×</button><label>Category<select aria-label="Category">'+state.categories.map((c,i)=>'<option value="'+i+'" '+(prior?.category===i?'selected':'')+'>'+esc(categoryName(i))+'</option>').join('')+'</select></label><label>Expiry date<input required type="date" min="1000-01-01" max="9999-12-31"></label>';
 line.querySelector('button')!.onclick=()=>{line.remove();$('saveReceipt').hidden=!$('receiptRows').children.length};
 $('receiptRows').append(line);$('saveReceipt').hidden=false
 };
 $('extraRow').onclick=()=>add();
 $('parseReceipt').onclick=()=>{
 if($('receiptRows').children.length&&!confirm('Replace the current review rows?'))return;
 $('receiptRows').replaceChildren();$('saveReceipt').hidden=true;
 for(const raw of String($('receiptText').value).split(/\r?\n/).slice(0,150)){
 const line=raw.trim();if(!line||/^(?:sub\s*total|total|tax|vat|cash|change|card|visa|mastercard|payment|thank|balance|receipt|discount|amount|date|time|tel|store|address)\b/i.test(line))continue;
 const count=line.match(/^(\d{1,4})\s*[x×]\s*/i);
 const name=line.replace(/^(\d{1,4})\s*[x×]\s*/i,'').replace(/\s+[$€£₱]?\s*\d+[.,]\d{2}\s*[A-Z]?$/i,'').trim();
 if(/\p{L}{2}/u.test(name))add(name,Number(count?.[1]||1))
 }
 $('receiptSource').toggleAttribute('open',!$('receiptRows').children.length);
 $('pantryMsg').textContent=$('receiptRows').children.length?'Remove non-product lines and enter each expiry date.':'No item lines found. Edit the text or add a line.'
 };
 $('receiptFile').onchange=async()=>{
 const file=$('receiptFile').files?.[0];if(!file)return;
 const job=++pantryJob;$('pantryMsg').textContent='Reading receipt on device…';
 try{
 const c=await scaledPhoto(file,2600);if(job!==pantryJob)return;
 ocrPageMode='6';const text=await request('ocr',straighten(c).toDataURL('image/jpeg',.95).split(',')[1]);
 if(job!==pantryJob)return;$('receiptText').value=text||'';$('parseReceipt').click()
 }catch{if(job===pantryJob)$('pantryMsg').textContent='Could not read the receipt. Try a flatter photo or paste the item lines.'}
 };
 $('receiptForm').onsubmit=async e=>{
 e.preventDefault();
 const items=Array.from($('receiptRows').children).map(line=>{
 const fields=line.querySelectorAll('input');
 return {id:uid(),name:cleanName(fields[0]!.value),quantity:+fields[1]!.value,printed:fields[2]!.value,category:+line.querySelector('select')!.value,opened:'',months:0,location:'',notes:'',archived:false,archivedOn:'',outcome:'' as const,remind:-1}
 });
 if(!items.length)return;
 $('saveReceipt').disabled=true;
 try{await commit({...state,products:[...state.products,...items],shopping:state.shopping.filter(s=>!items.some(p=>samePurchase(s,p)))});$('pantry').close();go();toast(items.length+' batches added')}
 catch(err){$('pantryMsg').textContent=err.message}finally{$('saveReceipt').disabled=false}
 }
}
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
function readRetailCode(canvas:HTMLCanvasElement):Promise<string>{
 return new Promise(resolve=>{
 const worker=new Worker('/ocr/barcode-worker.js');
 const finish=(value:string)=>{clearTimeout(timer);worker.terminate();resolve(value)};
 const timer=setTimeout(()=>finish(''),7000);
 worker.onmessage=e=>finish(e.data);worker.onerror=e=>{e.preventDefault();finish('')};
 const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height);
 worker.postMessage(pixels,[pixels.data.buffer])
 }).then(x=>String(x)).catch(()=>'')
}
function packagePanel(){
 panel('Read product name','<p class="hint">Choose a photo of the front of the package. Select a printed name or edit it before adding the product.</p><input type="file" id="packageFile" accept="image/*"><div id="nameResults"></div><label>Product name<input id="suggestedName" maxlength="100"></label><button id="useName" class="btn primary">Continue</button>');
 let photo='';
 $('packageFile').onchange=async()=>{
 const file=$('packageFile').files?.[0];if(!file)return;
 const job=++pantryJob;$('pantryMsg').textContent='Reading package…';$('nameResults').replaceChildren();$('suggestedName').value='';photo='';
 try{
 const canvas=await scaledPhoto(file,1800),thumb=await scaledPhoto(file,224);
 if(job!==pantryJob)return;photo=thumb.toDataURL('image/jpeg',.72);
 ocrPageMode='11';const text=await request('ocr',canvas.toDataURL('image/jpeg',.95).split(',')[1]);
 if(job!==pantryJob)return;
 const lines=Array.from(new Set(String(text).split(/\r?\n/).map(cleanName).filter(s=>/\p{L}{2}/u.test(s)&&s.length<=100))).slice(0,8);
 $('pantryMsg').textContent=lines.length?'Check the name before continuing.':'No clear text found. Enter the product name.';
 $('suggestedName').value=lines[0]||'';
 for(const line of lines){
 const b=document.createElement('button');b.className='btn';b.textContent=line;b.onclick=()=>{$('suggestedName').value=line};$('nameResults').append(b)
 }
 }catch{if(job===pantryJob)$('pantryMsg').textContent='Try another photo or enter a name.'}
 };
 $('useName').onclick=()=>{
 const name=cleanName($('suggestedName').value);if(!name){$('suggestedName').focus();return}
 const known=state.products.find(x=>nameKey(x.name)===nameKey(name));
 $('pantry').close();editor();$('pname').value=name;showImage(photo);
 if(known){selectCat(known.category);$('location').value=known.location}
 }
}
