// Display order is the category array. Remap all category references together on save.
function categorySlot(i:number,button:string){
 const label=esc(tr('Reorder or edit {0}',categoryName(i)));
 return `<div class="categorySlot" data-slot="${i}">
  <div class="removeCue" aria-hidden="true">${icon('trash-2')}</div>
  <div class="categoryFace">${button}<button type="button" class="categoryGrip" aria-label="${label}" title="${label}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete"><span aria-hidden="true"></span></button></div>
 </div>`
}
let removingCategory=false,removalId='';
async function saveCategoryOrder(categories:Category[],removedId='',destinationId=''){
 const positions=new Map<string|undefined,number>(categories.map((c,i)=>[c.id,i]));
 const indexes=state.categories.map(c=>positions.get(c.id===removedId?destinationId:c.id));
 const move=<T extends {category:number}>(p:T):T=>({...p,category:indexes[p.category]!});
 const active=state.categories[cat]?.id,selected=state.categories[category]?.id;
 const next={...state,categories,products:state.products.map(move),shopping:state.shopping.map(move)};
 await commit(next);
 cat=positions.get(active)??-1;
 category=positions.get(selected)??0;
 $('toast').hidden=true;
 if($('editor').open)refreshCategoryUI();
 if($('picker').open)picker(pickKind!);
 render();
 $('categoryStatus').textContent=removedId?tr('Category deleted'):tr('Category order saved')
}
async function moveCategory(from:number,to:number,records=state.categories){
 if(from===to||!within(from,records.length)||!within(to,records.length))return;
 const categories=records.slice();
 categories.splice(to,0,categories.splice(from,1)[0]!);
 await saveCategoryOrder(categories)
}
function fallbackCategory(){
 const label=tr('Uncategorized');
 const existing=new Set(state.categories.flatMap((c,i)=>[nameKey(c.name),nameKey(categoryName(i))]));
 let name=label,n=2;
 while(existing.has(nameKey(name)))name=label+' '+n++;
 return {id:uid(),name,art:5}
}
let fallback:Category|null;
function askCategoryRemoval(i:number){
 if(removingCategory||busy||!state.categories[i]||$('categoryRemoval').open)return;
 const target=state.categories[i]!;
 removalId=target.id;
 const used=state.products.some(p=>p.category===i)||state.shopping.some(p=>p.category===i);
 const occupied=new Set(state.shopping.filter(p=>p.category===i).map(p=>nameKey(p.name)));
 // Never silently merge restock quantities, locations or checked state.
 const conflicts=new Set(state.shopping.filter(p=>occupied.has(nameKey(p.name))).map(p=>p.category));
 const choices=state.categories.flatMap((c,k)=>k===i||conflicts.has(k)?[]:[{id:c.id,name:categoryName(k)}]);
 fallback=null;
 if(!choices.length){
  fallback=fallbackCategory();choices.push(fallback)
 }
 $('removalTitle').textContent=tr('Delete “{0}”?',categoryName(i));
 $('removalText').textContent=fallback?tr('Your items will be kept in a new category called “{0}”.',fallback.name):
  used?tr('Keep all products, archived entries and restock items in another category.'):tr('This category is empty.');
 $('destField').hidden=!used||!!fallback;
 const selector=$('categoryDestination');
 selector.replaceChildren(...choices.map(c=>new Option(c.name,c.id)));
 selector.value=choices.find(c=>c.id==='base-5')?.id||choices[0]!.id;
 $('removalError').textContent='';
 $('categoryRemoval').showModal();
 $('cancelRemoval').focus()
}
$('categoryRemoval').oncancel=e=>{if(removingCategory)e.preventDefault()};
$('confirmRemoval').onclick=async()=>{
 if(removingCategory||!state.categories.some(c=>c.id===removalId))return;
 const destination=$('categoryDestination').value;
 const categories=state.categories.filter(c=>c.id!==removalId);
 if(fallback)categories.push(fallback);
 if(!categories.some(c=>c.id===destination))return;
 removingCategory=true;
 $('cancelRemoval').disabled=$('confirmRemoval').disabled=true;
 try{
  await saveCategoryOrder(categories,removalId,destination);
  $('categoryRemoval').close();
  if($('categoryDialog').open)$('categoryDialog').close();
  if(!$('picker').open)toast(tr('Category deleted'))
 }catch(err){$('removalError').textContent=err.message}
 finally{removingCategory=false;$('cancelRemoval').disabled=$('confirmRemoval').disabled=false}
};
interface CategoryGesture{root:Field;slot:Field;capture:Field;face:Field;rows:Field[];tops:number[];id:number;from:number;to:number;
 grip:boolean;scroll:number;x0:number;y0:number;y:number;mode:string;armed:boolean;frame?:number}
let categoryGesture:CategoryGesture|null=null,blockCategoryClick=false;
function resetGesture(){
 const g=categoryGesture;if(!g)return;
 categoryGesture=null;
 cancelAnimationFrame(g.frame!);
 g.slot.classList.remove('isSwiping','isArmed','isLifted');
 g.root.classList.remove('isReordering');
 g.face.style.removeProperty('transform');
 for(const row of g.rows)row.style.removeProperty('transform');
 if(g.capture.hasPointerCapture(g.id))g.capture.releasePointerCapture(g.id)
}
async function reorderFromList(root:Field,from:number,to:number,keyboard=false){
 if(to===from||!within(to,state.categories.length))return;
 try{
  await moveCategory(from,to);
  const row=root.querySelector('[data-slot="'+to+'"]');
  row?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(keyboard)row?.querySelector('.categoryGrip')?.focus({preventScroll:true});
  tween(row?.querySelector('.categoryFace'),0,to>from?-4:4,155,.7)
 }catch(e){
  if($('picker').open)$('reorderHelp').textContent=e.message;
  else toast(e.message)
 }
}
function animateOrder(g:CategoryGesture){
 if(g!==categoryGesture||g.mode!=='move')return;
 if(!g.slot.isConnected){resetGesture();return}
 const box=g.root.getBoundingClientRect(),edge=Math.min(50,box.height/4);
 if(g.y<box.top+edge)g.root.scrollTop-=Math.min(12,Math.ceil((box.top+edge-g.y)/4));
 if(g.y>box.bottom-edge)g.root.scrollTop+=Math.min(12,Math.ceil((g.y-box.bottom+edge)/4));
 const dist=g.y-g.y0+g.root.scrollTop-g.scroll;
 const clamped=Math.min(g.tops.at(-1)!-g.tops[g.from]!,Math.max(g.tops[0]!-g.tops[g.from]!,dist));
 const center=g.tops[g.from]!+clamped;
 let to=g.from;
 while(to<g.rows.length-1&&center>(g.tops[to]!+g.tops[to+1]!)/2)to++;
 while(to>0&&center<(g.tops[to]!+g.tops[to-1]!)/2)to--;
 g.to=to;
 for(let k=0;k<g.rows.length;k++){
  let shift=0;
  if(k===g.from)shift=clamped;
  else if(k>g.from&&k<=to)shift=g.tops[k-1]!-g.tops[k]!;
  else if(k<g.from&&k>=to)shift=g.tops[k+1]!-g.tops[k]!;
  g.rows[k]!.style.transform='translateY('+shift+'px)'
 }
 g.frame=requestAnimationFrame(()=>animateOrder(g))
}
document.addEventListener('pointerdown',()=>{blockCategoryClick=false},true);
document.addEventListener('click',e=>{
 if(blockCategoryClick&&e.detail>0){
  blockCategoryClick=false;
  e.preventDefault();e.stopImmediatePropagation()
 }
},true);
for(const root of [$('groups'),$('pickBody')]){
 // Once a swipe or reorder is under way, keep the WebView from starting a
 // fling that consumes the first tap on the confirmation dialog.
 root.addEventListener('touchmove',e=>{
  if(categoryGesture?.root===root&&categoryGesture.mode&&e.cancelable)e.preventDefault()
 },{passive:false});
 root.addEventListener('pointerdown',e=>{
  const slot=(e.target as Element).closest<Field>('[data-slot]'),capture=(e.target as Element).closest<Field>('button');
  if(!e.isPrimary||e.button!==0||!slot||!capture||busy||categoryGesture)return;
  const rows=[...root.querySelectorAll('[data-slot]')],from=+(slot.dataset.slot!);
  categoryGesture={root,slot,capture,from,to:from,rows,id:e.pointerId,grip:capture.classList.contains('categoryGrip'),
   face:slot.querySelector('.categoryFace'),tops:rows.map(r=>r.getBoundingClientRect().top),
   scroll:root.scrollTop,x0:e.clientX,y0:e.clientY,y:e.clientY,mode:'',armed:false};
  capture.setPointerCapture(e.pointerId)
 });
 root.addEventListener('pointermove',e=>{
  const g=categoryGesture;
  if(!g||g.id!==e.pointerId||g.root!==root)return;
  const dx=e.clientX-g.x0,dy=e.clientY-g.y0;
  g.y=e.clientY;
  if(!g.mode){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
   if(Math.abs(dx)>Math.abs(dy)*1.15){
    g.mode='swipe';g.slot.classList.add('isSwiping')
   }else if(g.grip||e.pointerType!=='touch'){
    g.mode='move';g.root.classList.add('isReordering');g.slot.classList.add('isLifted');animateOrder(g)
   }else{resetGesture();return}
  }
  if(g.mode==='swipe'){
   const distance=Math.min(Math.max(0,-dx),Math.min(g.slot.clientWidth*.8,94));
   g.armed=distance>=Math.min(54,g.slot.clientWidth*.48);
   g.slot.classList.toggle('isArmed',g.armed);
   g.face.style.transform='translateX(-'+distance+'px)'
  }
 });
 root.addEventListener('pointerup',e=>{
  const g=categoryGesture;
  if(!g||g.id!==e.pointerId||g.root!==root)return;
  if(g.mode==='move'){
   g.y=e.clientY;
   cancelAnimationFrame(g.frame!);animateOrder(g)
  }
  blockCategoryClick=!!g.mode;
  resetGesture();
  if(g.mode==='swipe'&&g.armed)askCategoryRemoval(g.from);
  if(g.mode==='move')reorderFromList(root,g.from,g.to)
 });
 for(const action of ['pointercancel','lostpointercapture'])root.addEventListener(action,e=>{
  if(categoryGesture?.id===(e as PointerEvent).pointerId)resetGesture()
 });
 root.addEventListener('click',e=>{
  const handle=(e.target as Element).closest<Field>('.categoryGrip');
  if(handle)editCategory(+handle.closest<Field>('[data-slot]')!.dataset.slot!)
 });
 root.addEventListener('keydown',e=>{
  const slot=(e.target as Element).closest<Field>('[data-slot]');if(!slot)return;
  const i=+(slot.dataset.slot!);
  if(e.key==='Delete'){e.preventDefault();askCategoryRemoval(i)}
  if(e.altKey&&['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();reorderFromList(root,i,i+(e.key==='ArrowDown'?1:-1),true)
  }
 })
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&categoryGesture){e.preventDefault();blockCategoryClick=true;resetGesture()}
},true);
window.addEventListener('blur',resetGesture);

