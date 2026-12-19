let restoreCandidate:Shelf|null=null;
function restoreView(candidate:Shelf|null){
 restoreCandidate=candidate;$('restorePlan').hidden=!candidate;
 for(const el of document.querySelectorAll('#sharePanel .dfoot,#shareHint,#sharePanel .shareFormats'))el.hidden=!!candidate;
 $('backupDetails').hidden=!!candidate||shareFormat!=='Backup';$('reportSettings').hidden=!!candidate||shareFormat!=='PDF';
 $('shareStatus').textContent=''
}
$('sharePanel').onclose=()=>restoreView(null);
$('cancelMerge').onclick=()=>restoreView(null);
$('load').onchange=async()=>{
 const f=$('load').files![0];if(!f||real)return;
 try{
  if(f.size>32000000)throw Error(tr('This backup is too large.'));
  const incoming=validate(JSON.parse(await f.text()));
  const fresh=!state.products.length&&!state.shopping.length&&JSON.stringify(state.categories)===JSON.stringify(defaults());
  const merged=fresh?{...incoming,alerts:{...incoming.alerts,enabled:state.alerts.enabled,hideNames:state.alerts.hideNames||incoming.alerts.hideNames}}:combineBackup(state,incoming);
  const n=merged.products.length-state.products.length;
  const extra=merged.categories.length-(fresh?0:state.categories.length);
  $('restoreText').textContent=(fresh?tr('Restore products, categories and preferences on this empty shelf?'):tr('Keep your current products and preferences and add missing records?'))+' '+(langIndex()?tr('{0} new entries · {1} new categories',n,extra):n+' new '+(n===1?tr('entry'):tr('entries'))+' and '+extra+' new '+(extra===1?'category':'categories')+'.');
  $('restoreText').textContent+=' '+tr('Restock')+' +'+(merged.shopping.length-state.shopping.length)+'.';
  $('applyMerge').textContent=fresh?tr('Restore'):tr('Add missing items');
  restoreView(merged)
 }catch(e){$('shareStatus').textContent=langIndex()||e instanceof SyntaxError||e instanceof TypeError?tr('Choose a valid Shelfday JSON backup.'):e.message}finally{$('load').value=''}
};
$('applyMerge').onclick=async()=>{
 if(!restoreCandidate||real)return;
 const n=restoreCandidate.products.length-state.products.length;
 try{
  await commit(restoreCandidate);
  $('sharePanel').close();if($('prefs').open)$('prefs').close();
  useLook();go();toast(tr('Backup restored')+' · '+formatUnits(n))
 }catch(e){$('shareStatus').textContent=e.message}
}

