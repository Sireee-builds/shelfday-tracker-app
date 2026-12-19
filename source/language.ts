// Every language ships in the local bundle. English keys belong to the UI only.
const languageOptions = [
 ['en','English','en-GB'],['fil','Filipino','fil-PH'],['id','Bahasa Indonesia','id-ID'],
 ['es','Español','es-ES'],['fr','Français','fr-FR'],['pt-BR','Português (Brasil)','pt-BR']
];
const languageIndex = (code:string):number=>Math.max(0,languageOptions.findIndex(o=>o[0]===code));
const langIndex = ()=>languageIndex(state.look.language);
const locale = ()=>languageOptions[langIndex()][2];
/** Translates an English UI string; {0}, {1} are replaced with args. */
function tr(key:string,...args:unknown[]):string{
 const line=catalog[key]?.[langIndex()-1]||key;
 return args.length?line.replace(/\{(\d+)\}/g,(_,i:string)=>String(args[+i])):line
}
function formatUnits(n:number,units=false){
 return n+' '+tr(units?(n===1?'unit':'units'):(n===1?'entry':'entries'))
}
// Capture the original static nodes once, before product data or sample entries render.
const localized:(()=>void)[]=[];
function setupLanguages(){
 const scan=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;
 while((node=scan.nextNode())){
  const key=node.nodeValue!.trim();
  if(!key||!Object.hasOwn(catalog,key)||node.parentElement!.closest('svg,script,article,#license'))continue;
  const original=node.nodeValue!,el=node;
  localized.push(()=>{el.nodeValue=original.replace(key,()=>tr(key))})
 }
 for(const attr of ['placeholder','aria-label','title']){
  for(const element of document.querySelectorAll('['+attr+']')){
   const key=element.getAttribute(attr)!;
   if(Object.hasOwn(catalog,key))localized.push(()=>element.setAttribute(attr,tr(key)))
  }
 }
 const select=$('language');
 for(const [value,label] of languageOptions){
  const option=new Option(label,value);option.lang=value;select.add(option)
 }
 select.onchange=async()=>{
  select.disabled=true;
  try{await changeLook('language',select.value)}
  finally{select.value=state.look.language;select.disabled=false}
 }
}
let renderedLanguage:string|undefined;
function applyLanguage(){
 const current=languageOptions[langIndex()][0];
 if(renderedLanguage===current)return;
 renderedLanguage=current;
 document.documentElement.lang=current;
 $('language').value=current;
 for(const update of localized)update();
 $('englishDocuments').hidden=current==='en';
 $('windowDays').innerHTML=[3,7,14,30,60,90].map(n=>'<option value="'+n+'">'+tr('{0} days before expiry',n)+'</option>').join('');
 $('windowDays').value=state.days;
 $('demo').innerHTML='<span>'+tr('Sample shelf · Unsaved')+'</span><button class="link" id="end">'+tr('Exit preview')+'</button>';
 $('end').onclick=endDemo;
 $('importMsg').textContent=real?tr('Sample products can be shared as a PDF only.'):'';
 $('resize').textContent=tr(innerWidth<=630?'Desktop layout':'Phone layout');
 nav=['My shelf','Calendar','Archive','Restock'].map(s=>tr(s));
 sortOptions=['Soonest first','Latest expiry','Name A to Z','Recently added','Quantity'].map(s=>tr(s));
}
function translatedName(i:number):string{
 const c=state.categories[i],base=defaults().find(v=>v.id===c.id);
 if(!base||base.id!==c.id||c.name!==base.name)return c.name;
 const translated=tr(c.name);
 // Keep two different categories distinguishable if a custom name matches the translation.
 return state.categories.some((other,k)=>k!==i&&nameKey(other.name)===nameKey(translated)) ? c.name : translated
}

function weekdayLabels(){
 return Array.from({length:7},(_,i)=>pretty('2024-01-0'+(i+1),{weekday:'short'}))
}
function dueLabel(n:number):string{return n===1?['1 due','1 takda','1 jatuh tempo','1 vence','1 à terme','1 vence'][langIndex()]:tr('{0} due',n)}
function relativeDays(d:number):string{
 if(d===0)return tr('Due today');
 if(d===1)return tr('Tomorrow');
 if(!langIndex())return d===-1?'1 day ago':d<0?(-d)+' days ago':'In '+d+' days';
 return new Intl.RelativeTimeFormat(locale(),{numeric:'always'}).format(d,'day')
}

