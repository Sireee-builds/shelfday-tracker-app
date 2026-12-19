// Derive the chart from the current archive, never from expiry dates.
let reportMonth='',chartEnd='',metric='entries',reasonFilter='all',showUndated=false;
const outcomeLabels:Record<string,string>={finished:'Finished',discarded:'Discarded',other:'Other'};
function shiftPeriod(key:string,n:number){
 const [y,m]=key.split('-').map(Number) as [number,number],i=(y*12+m-1)+n;
 return Math.floor(i/12)+'-'+pad(i%12+1)
}
const periodLabel=(key:string)=>pretty(key+'-01',{month:'long',year:'numeric'});
const reasonKey=(p:Product)=>p.outcome||'other';
function archiveTotals(rows:Product[],byUnit:boolean){
 const totals:Record<string,number>={finished:0,discarded:0,other:0,all:0};
 for(const p of rows){
  const size=byUnit?p.quantity:1;
  totals[reasonKey(p)]+=size;totals.all!+=size
 }
 return totals
}
function addDemoArchive(){
 // Sample history belongs only to the disposable preview, just like its active products.
 const items=[['Oat milk',0],['Hand cream',2],['Greek yogurt',0],['Daily vitamins',3],['Dishwasher tablets',4],['Vitamin C serum',2],['Jasmine eau de parfum',1]] as [string,number][];
 const current=today();
 [5,3,6,4,7,5].forEach((count,index)=>{
  const key=shiftPeriod(current.slice(0,7),index-5);
  for(let i=0;i<count;i++){
   const [name,category]=items[(index+i)%items.length]!,day=Math.min(2+4*i,index===5?+current.slice(-2):28);
   const archivedOn=key+'-'+pad(day);
   state.products.push({id:uid(),name,category,quantity:i===0?2:1,location:'',notes:'',printed:archivedOn,opened:'',months:0,remind:-1,archived:true,archivedOn,
    outcome:i===1||index===2&&i===2?'discarded':index===3&&i===3?'':'finished'})
  }
 })
}
function selectInsightMonth(key:string){
 const end=today().slice(0,7);
 reportMonth=key<'1000-01'?'1000-01':key>end?end:key;
 if(reportMonth>chartEnd)chartEnd=reportMonth;
 if(reportMonth<shiftPeriod(chartEnd,-5))chartEnd=shiftPeriod(reportMonth,5);
 showUndated=false;reasonFilter='all';
 drawInsights();tween($('trend'),0,5,210)
}
function drawInsights(){
 const all=state.products.filter(p=>p.archived),byMonth=new Map<string,Product[]>();
 for(const p of all){
  const key=p.archivedOn?.slice(0,7)||'';
  if(!byMonth.has(key))byMonth.set(key,[]);
  byMonth.get(key)!.push(p)
 }
 const current=today().slice(0,7),byUnit=metric==='units';
 const missing=byMonth.get('')||[];
 const periods=Array.from({length:6},(_,i)=>shiftPeriod(chartEnd,i-5)).filter(m=>m.length===7);
 const options=[...new Set([...periods,current,reportMonth,...byMonth.keys()])].filter(Boolean).sort().reverse();
 $('insightMonth').innerHTML=options.map(m=>'<option value="'+m+'">'+periodLabel(m)+'</option>').join('');
 $('insightMonth').value=reportMonth;
 $('insightPrev').disabled=reportMonth==='1000-01';
 $('insightNext').disabled=reportMonth>=current;
 for(const el of $('metric').children as HTMLCollectionOf<HTMLElement>){
  const selected=el.dataset.unit===metric;
  el.classList.toggle('active',selected);el.setAttribute('aria-pressed',selected)
 }
 const stats=periods.map(m=>archiveTotals(byMonth.get(m)||[],byUnit)),peak=Math.max(1,...stats.map(s=>s.all));
 const categories=Object.keys(outcomeLabels);
 $('trend').hidden=showUndated;
 $('insights').querySelector('.monthControl').hidden=showUndated;
 $('trend').innerHTML=periods.map((key,i)=>{
  const s=stats[i]!,desc=categories.map(kind=>tr(outcomeLabels[kind])+' '+s[kind]).join(', ');
  const stacks=categories.filter(kind=>s[kind]).map(kind=>`<span class="shade-${kind}" style="flex:${s[kind]}"></span>`).join('');
  const active=key===reportMonth;
  return `<button class="trendColumn" data-period="${key}" aria-label="${periodLabel(key)}, ${desc}" title="${periodLabel(key)} · ${desc}" aria-pressed="${active}">
  <b>${s.all}</b><span class="barSpace"><span class="segments" style="height:${100*s.all/peak}%">${stacks}</span></span>
  <span>${pretty(key+'-01',{month:'short'}).replace(/\.$/,'')}</span></button>`
 }).join('');
 const rows=showUndated?missing:(byMonth.get(reportMonth)||[]),totals=archiveTotals(rows,byUnit);
 $('outcomeFilters').innerHTML=['all',...categories].map(k=>`<button data-stat="${k}" aria-pressed="${k===reasonFilter}"><span>${k==='all'?'':'<i class="shade-'+k+'"></i>'}${tr(k==='all'?'All':outcomeLabels[k])}</span> <strong>${totals[k]}</strong></button>`).join('');
 const results=rows.filter(p=>reasonFilter==='all'||reasonKey(p)===reasonFilter).sort((a,b)=>(b.archivedOn||'').localeCompare(a.archivedOn||'')||a.name.localeCompare(b.name,locale()));
 $('insightSummary').textContent=(showUndated?tr('Undated'):periodLabel(reportMonth))+' · '+formatUnits(totals[reasonFilter],byUnit);
 $('insightList').innerHTML=results.length?results.map(p=>`<button class="insightItem" data-inspect="${p.id}">
  ${artFor(p.category,'thumb')}<span class="desc"><strong>${esc(p.name)}${p.quantity>1?'<em>×'+p.quantity+'</em>':''}</strong>
  <small>${p.archivedOn?pretty(p.archivedOn):tr('Undated')} · ${esc(categoryName(p.category))}</small></span>
  <span class="outcomeTag"><i class="shade-${reasonKey(p)}"></i>${tr(outcomeLabels[reasonKey(p)])}</span>${icon('chevron-right')}</button>`).join(''):
  '<p class="insightEmpty">'+tr(!all.length?'Archive a product to see it here.':rows.length||showUndated?'No matching entries':'No entries this month')+'</p>';
 $('insightNotes').textContent=tr(showUndated?'Open an entry to add its archive date. Undated entries are excluded from monthly totals.':'Counts use the archive date for all categories and locations.');
 $('missingShortcut').hidden=!showUndated&&!missing.length;
 $('missingShortcut').innerHTML=showUndated?icon('arrow-left')+tr('Back to month'):tr('Undated')+' · '+missing.length+icon('chevron-right')
}
$('showInsights').onclick=()=>{
 reportMonth=chartEnd=today().slice(0,7);metric='entries';reasonFilter='all';showUndated=false;
 drawInsights();$('insights').showModal();$('insights').querySelector('.dbody').scrollTop=0
};
$('insightPrev').onclick=()=>selectInsightMonth(shiftPeriod(reportMonth,-1));
$('insightNext').onclick=()=>selectInsightMonth(shiftPeriod(reportMonth,1));
$('insightMonth').onchange=e=>selectInsightMonth((e.target as Field).value);
$('missingShortcut').onclick=()=>{
 showUndated=!showUndated;reasonFilter='all';drawInsights();$('insights').querySelector('.dbody').scrollTop=0;$('missingShortcut').focus({preventScroll:true})
};
$('insights').addEventListener('click',e=>{
 const button=(e.target as Element).closest<Field>('button');if(!button)return;
 const {inspect,unit,stat,period}=button.dataset;
 if(inspect){
  const record=state.products.find(p=>p.id===inspect&&p.archived);if(record)editor(record);
  if(record&&!record.archivedOn)$('archivedOn').focus();return
 }
 if(unit){metric=unit;drawInsights()}
 if(stat){reasonFilter=stat;drawInsights();$('outcomeFilters').querySelector('[aria-pressed=true]').focus({preventScroll:true});tween($('insightList'),0,5,160)}
 if(period){selectInsightMonth(period);$('trend').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
});

