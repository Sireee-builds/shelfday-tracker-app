const icon=(id:string,pack=state.look.pack)=>iconSets[pack]![id]||'';
const symbol=(i:number)=>icon(iconNames[i]![state.look.symbols[i]!]!);
const pressed=(on:boolean)=>`aria-pressed="${on}" class="${on?'active':''}"`;
let sortOptions:string[]=[];
const artFor=(i:number,size='')=>tile(state.categories[i]!.art,size);
const categoryName=translatedName;
let sortChoice=0,prefTab='style',pickKind:string|undefined,catEditing=-1,artChosen=0;
function useLook(){
 applyLanguage();motionSettings();
 const {theme,mode,shape,layout}=state.look;
 const root=document.documentElement;
 root.dataset.mode=mode?'dark':'light';root.dataset.shape=['soft','round','square'][shape];root.dataset.layout=layout?'cards':'list';
 const [,accent,night,light]=themeList[theme];
 root.style.setProperty('--accent',accent);root.style.setProperty('--night',night);root.style.setProperty('--tint',light);
 for(const [id,name] of Object.entries({settings:'settings',scan:'scan-line',add:'plus',scanInside:'scan-line',upload:'image',camera:'camera',snap:'camera',torch:'flashlight',lens:'search',scanicon:'scan-line',remove:'trash-2'})){
  const el=$(id);el.querySelector('.i')?.remove();
  el.insertAdjacentHTML('afterbegin',id==='settings'?symbol(4):icon(name))
 }
 for(const b of document.querySelectorAll('.close'))b.innerHTML=icon('x');
 for(const span of document.querySelectorAll('[data-mark]'))span.innerHTML=icon(span.dataset.mark!);
 $('private').innerHTML=icon('lock-keyhole')+tr('On-device scan');
 $('settings').classList.toggle('active',$('prefs').open);
}
function updateButtons(){
 $('catBox').innerHTML=`${cat<0?icon('list-filter'):artFor(cat)}<span>${cat<0?tr('Categories'):esc(categoryName(cat))}</span>${icon('chevron-down')}`;
 $('catBox').classList.toggle('filtered',cat!==-1);
 $('sortBox').innerHTML=`${icon('arrow-up-down')}<span>${sortOptions[sortChoice]}</span>${icon('chevron-down')}`;
 $('sortBox').classList.toggle('filtered',sortChoice!==0);
 $('switchView').innerHTML=icon(state.look.layout?'layout-list':'grid-2x2');
 $('switchView').title=state.look.layout?tr('List view'):tr('Card view');
 $('switchView').setAttribute('aria-label',$('switchView').title);
}
function picker(kind:string){
 pickKind=kind;
 const sort=kind==='sort',manage=kind==='manage';
 $('pickTitle').textContent=sort?tr('Sort products'):manage?tr('Manage categories'):tr('Filter by category');
 $('pickFoot').hidden=sort;
 $('reorderHelp').hidden=sort;
 const counts=state.categories.map((c,i)=>state.products.filter(p=>p.category===i&&!p.archived).length);
 const total=counts.reduce((a,b)=>a+b,0);
 $('pickBody').innerHTML=sort?sortOptions.map((n,i)=>`<button class="choice ${sortChoice===i?'selected':''}" data-sort="${i}">${n}${sortChoice===i?icon('check'):''}</button>`).join(''):
 (manage?'':`<button class="choice ${cat<0?'selected':''}" data-pick="-1"><span class="stamp">${icon('layout-grid')}</span>${tr('All categories')} <small>${total}</small>${cat<0?icon('check'):''}</button>`)+
 state.categories.map((c,i)=>categorySlot(i,`<button class="choice ${!manage&&cat===i?'selected':''}" data-pick="${i}">${artFor(i)}<span>${esc(categoryName(i))}</span><small>${counts[i]}</small>${manage?icon('pencil'):cat===i?icon('check'):''}</button>`)).join('');
 if(!$('picker').open){$('picker').showModal();$('pickBody').scrollTop=0}
}
function refreshCategoryUI(){
 $('cats').innerHTML=state.categories.map((c,i)=>`<button type="button" data-category="${i}" title="${esc(categoryName(i))}">${artFor(i)}<span>${esc(categoryName(i))}</span></button>`).join('');
 selectCat(category)
}
function chooseArt(i:number){
 artChosen=i;$('artName').textContent=tr(stamps[i][0]);
 for(const b of $('artGrid').children as HTMLCollectionOf<HTMLElement>){const on=+(b.dataset.art!)===i;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)}
}
$('categoryName').oninput=()=>{ $('catError').textContent='' };
function editCategory(i=-1){
 catEditing=i;const c=state.categories[i],used=[...state.products,...state.shopping].filter(p=>p.category===i).length;
 $('categoryTitle').textContent=c?tr('Edit category'):tr('Add category');
 $('categoryName').value=c?categoryName(i):'';$('catError').textContent='';
 $('artGrid').innerHTML=stamps.map(([name],k)=>`<button type="button" data-art="${k}" title="${tr(name)}" aria-label="${tr(name)}">${tile(k)}</button>`).join('');
 const free=stamps.findIndex((_,k)=>!state.categories.some(c=>c.art===k));
 chooseArt(c?.art??(free>=0?free:5));
 $('deleteCat').hidden=!c;
 $('positionField').hidden=!c||state.categories.length===1;
 $('categoryPosition').innerHTML=state.categories.map((v,k)=>'<option value="'+k+'">'+(k+1)+'</option>').join('');
 $('categoryPosition').value=i;
 $('deleteCat').textContent=tr('Delete');
 $('usage').textContent=real?tr('Sample changes will disappear when you exit the preview.'):used?tr('Changes apply to all products in this category.'):'';
 $('categoryDialog').showModal();$('categoryName').focus()
}
async function storeCategories(next:Shelf,selected:number){
 try{
  await commit(next);$('categoryDialog').close();
  if($('editor').open&&selected>=0)category=selected;
  refreshCategoryUI();
  if($('picker').open){
   if(pickKind==='manage')picker('manage');else{$('picker').close();cat=selected}
  }
  render();
  if(!document.querySelector('dialog[open]'))toast(selected<0?tr('Category deleted'):catEditing<0?tr('Category added'):tr('Category updated'))
 }catch(e){$('catError').textContent=e.message}
}
$('categoryForm').onsubmit=async e=>{
 e.preventDefault();let name=cleanName($('categoryName').value);
 if(!name){$('catError').textContent=tr('Enter a category name.');return}
 if(state.categories.some((c,i)=>i!==catEditing&&[c.name,categoryName(i)].some(s=>nameKey(s)===nameKey(name)))){$('catError').textContent=tr('This name is already in use.');return}
 if(catEditing>=0&&name===categoryName(catEditing))name=state.categories[catEditing].name;
 const categories=state.categories.slice(),index=catEditing<0?categories.length:catEditing;
 categories[index]={id:categories[index]?.id||uid(),name,art:artChosen};
 if(catEditing>=0&&+$('categoryPosition').value!==index){
  try{
   await moveCategory(index,+$('categoryPosition').value,categories);
   $('categoryDialog').close()
  }catch(err){$('catError').textContent=err.message}
  return
 }
 await storeCategories({...state,categories},index)
};
$('deleteCat').onclick=()=>askCategoryRemoval(catEditing);
function showPrefs(key:string){
 const from=['style','shelf','legal'].indexOf(prefTab);prefTab=key;
 for(const b of document.querySelectorAll('[data-pref]')){
  const on=b.dataset.pref===key;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
  $(b.dataset.pref+'Pane').hidden=!on
 }
 tween($(key+'Pane'),(['style','shelf','legal'].indexOf(key)-from)*9,0,215,.32);
 $('resetLook').hidden=key!=='style';$('prefs').querySelector('.dbody').scrollTop=0
}
function lookChoices(){
 const l=state.look;
 const options=(key:string,list:string[])=>list.map((label,i)=>`<button data-look="${key}" data-value="${i}" ${pressed((l as any)[key]===i)}>${label}</button>`).join('');
 $('modes').innerHTML=options('mode',[icon('sun')+tr('Light'),icon('moon')+tr('Dark')]);
 $('swatches').innerHTML=themeList.map(([name,color,dark,tint],i)=>`<button data-look="theme" data-value="${i}" ${pressed(l.theme===i)}><span style="--dot:${color};--halo:${tint}">${l.theme===i?icon('check'):''}</span>${name}</button>`).join('');
 $('packs').innerHTML=options('pack',[tr('Outline'),tr('Duotone'),tr('Bold'),tr('Solid')].map((name,i)=>`<span>${icon('calendar-days',i)}${icon('archive',i)}${icon('settings',i)}</span>${name}`));
 $('symbols').innerHTML=iconNames.map((ids,k)=>`<div><span>${[...nav,tr('Settings')][k]}</span><div class="options">${ids.map((id,i)=>`<button aria-label="${[...nav,tr('Settings')][k]} icon ${i+1}" title="${id}" data-look="symbol" data-idx="${k}" data-value="${i}" ${pressed(l.symbols[k]===i)}>${icon(id)}</button>`).join('')}</div></div>`).join('');
 $('shapes').innerHTML=options('shape',[tr('Soft'),tr('Pill'),tr('Square')]);
 $('layouts').innerHTML=options('layout',[icon('layout-list')+tr('List'),icon('grid-2x2')+tr('Cards')])
}
async function changeLook(key:string,value?:unknown,idx?:number){
 const symbols=state.look.symbols.slice();
 if(key==='symbol')symbols[idx!]=value as number;
 const look=key==='reset'?{...normalLook(),language:state.look.language}:{...state.look,symbols,...(key==='symbol'?{}:{[key]:value})};
 try{
  if(real){
   const persist={...real,look};await request('save',JSON.stringify(persist));real=persist;state={...state,look}
  }else await commit({...state,look});
  $('prefError').textContent='';useLook();render();lookChoices();updateAlertUI();if(key==='layout')tween($('content'))
 }catch(e){if($('prefs').open)$('prefError').textContent=e.message;else toast(e.message)}
}
function settings(){
 updateAlertUI();$('sizeOptions').hidden=!win;
 $('resize').textContent=innerWidth<=630?tr('Desktop layout'):tr('Phone layout');
 $('windowDays').value=state.days;$('daysText').textContent=String(state.days);
 $('importMsg').textContent=real?tr('Sample products can be shared as a PDF only.'):'';

 $('prefError').textContent='';lookChoices();$('prefs').showModal();showPrefs('style');
 $('settings').classList.add('active')
}
$('prefs').onclose=()=>$('settings').classList.remove('active');
$('resetLook').onclick=()=>changeLook('reset');
$('switchView').onclick=()=>changeLook('layout',1-state.look.layout);
$('manage').onclick=()=>picker('manage');
$('newCat').onclick=$('sidebarAdd').onclick=$('inlineAdd').onclick=()=>editCategory();
$('sortBox').onclick=()=>picker('sort');
$('catBox').onclick=()=>picker('filter');
document.addEventListener('click',async e=>{
 const b=(e.target as Element).closest<Field>('button');if(!b)return;
 const d=b.dataset;
 if(d.pick!=null){
  if(pickKind==='manage')editCategory(+d.pick);
  else{cat=+d.pick;$('picker').close();render();moveScreen()}
 }
 if(d.sort!=null){sortChoice=+d.sort;$('picker').close();render();tween($('content'))}
 if(d.art!=null)chooseArt(+d.art);
 if(d.pref)showPrefs(d.pref);
 if(d.policy){
  $('policyTitle').textContent=b.textContent.trim();
  $('privacy').hidden=d.policy!=='privacy';$('terms').hidden=d.policy!=='terms';$('license').hidden=d.policy!=='licenses';
  $('policy').showModal();$('policy').querySelector('.dbody').scrollTop=0
 }
 if(d.look){
  const keepFocus=b.matches(':focus-visible'),selector=`[data-look="${d.look}"][data-value="${d.value}"]`+(d.idx!=null?`[data-idx="${d.idx}"]`:'');
  await changeLook(d.look,+(d.value!),+(d.idx!));
  if(keepFocus)document.querySelector(selector)?.focus({preventScroll:true})
 }
});
function adjust(n:number){$('qty').value=Math.min(9999,Math.max(1,(parseInt($('qty').value,10)||0)+n))}
$('less').onclick=()=>adjust(-1);$('more').onclick=()=>adjust(1);
$('repeat').onclick=()=>{
 $('productAlerts').hidden=false;$('archivedFields').hidden=true;$('archivedOn').disabled=$('editOutcome').disabled=true;
 $('alsoBuy').hidden=true;
 $('lot').value='';$('batchDetails').open=true;editing=null;$('edtitle').textContent=tr('Add another batch');$('archive').hidden=$('remove').hidden=$('repeat').hidden=true;
 $('save').textContent=tr('Save product');$('expiry').value='';$('opened').value='';$('qty').value=1;preview();
 (mode==='opened'?$('opened'):$('expiry')).focus()
};


