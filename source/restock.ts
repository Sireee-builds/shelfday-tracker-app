let placeFilter='',editedBuy:Purchase|null=null,archiveReason:Outcome='';
const samePurchase=(a:{category:number,name:string},b:{category:number,name:string})=>a.category===b.category&&nameKey(a.name)===nameKey(b.name);
const placeKey=(p:{location?:string})=>nameKey(p.location||'');
function showLocations(){
 const bar=$('locations'),locations=new Map();
 if(view===0||view===2)for(const p of state.products){
  if(p.archived!==(view===2)||cat!==-1&&cat!==p.category)continue;
  const key=placeKey(p);
  if(key&&!locations.has(key))locations.set(key,cleanName(p.location))
 }
 if(!locations.has(placeFilter))placeFilter='';
 bar.hidden=!locations.size;
 if(!locations.size){bar.replaceChildren();return}
 const previous=bar.scrollLeft;
 const entries=[['',tr('All locations')],...[...locations.entries()].sort((a,b)=>a[1].localeCompare(b[1],locale()))];
 bar.innerHTML=entries.map(([key,label],i)=>`<button data-place="${i}" title="${esc(label)}" ${pressed(placeFilter===key)}>${!i?icon('map-pin'):placeFilter===key?icon('check'):''}<span>${esc(label)}</span></button>`).join('');
 bar.scrollLeft=previous;
 bar.onclick=e=>{
  const btn=(e.target as Element).closest<Field>('button');if(!btn)return;
  const key=entries[+(btn.dataset.place!)]![0];placeFilter=key===placeFilter?'':key;
  showLocations();list();tween($('content'),0,6,200);
  const active=bar.querySelector('.active');active?.focus({preventScroll:true});
  if(active)bar.scrollLeft+=active.offsetLeft-(bar.clientWidth-active.clientWidth)/2-bar.scrollLeft
 }
}
function restockView(){
 const bought=state.shopping.filter(p=>p.checked),todo=state.shopping.filter(p=>!p.checked);
 const line=(p:Purchase)=>`<div class="buyLine${p.checked?' bought':''}">
 <button class="tickBuy" data-tick="${p.id}" aria-pressed="${p.checked}" aria-label="${tr('In cart')} · ${esc(p.name)}"><span>${p.checked?icon('check'):''}</span></button>
 <button class="editBuy" data-buy="${p.id}" title="${tr('Edit item')}">${artFor(p.category,'thumb')}<span class="desc"><strong>${esc(p.name)} <em>×${p.quantity}</em></strong><small>${esc(categoryName(p.category))}${p.location?' · '+esc(p.location):''}</small></span>${icon('pencil')}</button>
 <button class="btn intoShelf" data-stock="${p.id}">${icon('plus')}${tr('Add to shelf')}</button></div>`;
 const section=(label:string,items:Purchase[])=>items.length?`<div class="buyGroup"><h3>${tr(label)} <small>${items.length}</small></h3>${items.map(line).join('')}</div>`:'';
 $('content').innerHTML=state.shopping.length?`<div class="purchaseList">${section('To buy',todo)}${section('In cart',bought)}
 ${bought.length?'<button class="link" id="clearBought">'+tr('Clear checked items')+'</button>':''}</div>`:
 `<div class="empty categoryEmpty">${tile(0)}<h2>${tr('Your list is empty')}</h2><p>${tr('Add an item here or choose Buy again when archiving a product.')}</p>
 <button id="emptyBuy" class="btn primary">${icon('plus')}${tr('Add item')}</button></div>`;
 showSuggestions();if($('emptyBuy'))$('emptyBuy').onclick=()=>buyEditor();
 if($('clearBought'))$('clearBought').onclick=()=>deleteBuys(bought)
}
function buyEditor(row:Purchase|null=null){
 editedBuy=row;
 $('purchaseTitle').textContent=tr(row?'Edit item':'Add item');
 $('buyName').value=row?.name||'';$('buyQty').value=row?.quantity||1;$('buyPlace').value=row?.location||'';
 $('buyCategory').innerHTML=state.categories.map((c,i)=>'<option value="'+i+'">'+esc(categoryName(i))+'</option>').join('');
 $('buyCategory').value=row?.category??0;
 $('buyLocations').innerHTML=[...new Set([...state.products,...state.shopping].map(p=>p.location).filter(Boolean))].map(v=>'<option value="'+esc(v)+'"></option>').join('');
 $('dropBuy').hidden=!row;$('saveBuy').textContent=tr(row?'Save changes':'Add item');
 $('buyError').textContent='';$('purchase').showModal()
}
$('newBuy').onclick=()=>buyEditor();
for(const [id,inc] of [['buyMinus',-1],['buyPlus',1]] as [string,number][])$(id).onclick=()=>{$('buyQty').value=Math.min(9999,Math.max(1,(parseInt($('buyQty').value,10)||0)+inc))};
$('purchaseForm').onsubmit=async e=>{
 e.preventDefault();
 const item={id:editedBuy?.id||uid(),name:cleanName($('buyName').value),quantity:+$('buyQty').value,category:+$('buyCategory').value,location:$('buyPlace').value.trim(),checked:!!editedBuy?.checked};
 if(!item.name){$('buyError').textContent=tr('Enter a product name.');return}
 if(state.shopping.some(r=>item.id!==r.id&&samePurchase(item,r))){$('buyError').textContent=tr('Already on your list');return}
 const shopping=editedBuy?state.shopping.map(p=>p.id===item.id?item:p):[...state.shopping,item];
 try{await commit({...state,shopping});$('purchase').close();render();toast(tr(editedBuy?'Changes saved':'Added to restock'))}
 catch(err){$('buyError').textContent=err.message}
};
async function deleteBuys(rows:Purchase[]){
 try{
  await commit({...state,shopping:state.shopping.filter(p=>!rows.some(r=>r.id===p.id))});
  $('purchase').close();render();
  toast(tr('Removed from list'),async()=>{
   const fresh=rows.filter(r=>!state.shopping.some(p=>p.id===r.id||samePurchase(r,p)));
   await commit({...state,shopping:state.shopping.concat(fresh)});render()
  })
 }catch(err){toast(err.message)}
}
$('dropBuy').onclick=()=>deleteBuys([editedBuy!]);
$('content').addEventListener('click',async e=>{
 const btn=(e.target as Element).closest<Field>('button');if(!btn||view!==3)return;
 const {buy,stock,tick}=btn.dataset,item=state.shopping.find(s=>s.id===(buy||stock||tick));
 if(!item)return;
 if(buy)buyEditor(item);
 else if(stock){
  editor();incomingPurchase=item.id;$('pname').value=item.name;selectCat(item.category);
  $('qty').value=item.quantity;$('location').value=item.location;$('expiry').focus()
 }else try{
  await commit({...state,shopping:state.shopping.map(p=>p.id===item.id?{...p,checked:!p.checked}:p)});
  render();document.querySelector('[data-tick="'+item.id+'"]')?.focus({preventScroll:true})
 }catch(err){toast(err.message)}
});
function setBuyButton(p:Product|null){
 const added=p&&state.shopping.some(r=>samePurchase(r,p));
 $('alsoBuy').hidden=!p;$('alsoBuy').disabled=!!added;
 $('alsoBuy').innerHTML=icon(added?'check':'shopping-cart')+tr(added?'On restock list':'Add to restock')
}
function asPurchase(p:Product):Purchase{return {id:uid(),name:p.name,category:p.category,quantity:p.quantity,location:p.location||'',checked:false}}
$('alsoBuy').onclick=async()=>{
 if(!editing||state.shopping.some(r=>samePurchase(r,editing!)))return;
 try{await commit({...state,shopping:[...state.shopping,asPurchase(editing)]});setBuyButton(editing);render()}
 catch(err){$('editError').textContent=err.message}
};
function chooseReason(reason:Outcome){
 archiveReason=reason;
 for(const b of $('outcome').children as HTMLCollectionOf<HTMLElement>){b.classList.toggle('active',b.dataset.reason===reason);b.setAttribute('aria-pressed',b.dataset.reason===reason)}
}
$('outcome').onclick=e=>{const t=e.target as HTMLElement;if(t.dataset.reason!==undefined)chooseReason(t.dataset.reason as Outcome)};
function archivePrompt(p:Product){
 $('archiveItem').innerHTML=artFor(p.category,'thumb')+'<strong>'+esc(p.name)+'</strong>';
 $('archiveError').textContent='';chooseReason('');
 $('buyAgain').disabled=$('buyAgain').checked=state.shopping.some(r=>samePurchase(r,p));
 $('archivePlan').showModal()
}
$('archiveNow').onclick=async()=>{
 const p=editing!,add=$('buyAgain').checked&&!state.shopping.some(r=>samePurchase(r,p))?asPurchase(p):null;
 try{
  await commit({...state,shopping:add?[...state.shopping,add]:state.shopping,products:state.products.map(r=>r.id===p.id?{...r,archived:true,archivedOn:today(),outcome:archiveReason}:r)});
  $('archivePlan').close();$('editor').close();render();
  toast(tr(add?'Archived and added to restock':'Product archived'),async()=>{
   await commit({...state,products:state.products.map(r=>r.id===p.id?{...r,archived:false,archivedOn:'',outcome:''}:r),shopping:state.shopping.filter(r=>r.id!==add?.id)});render()
  })
 }catch(err){$('archiveError').textContent=err.message}
};

