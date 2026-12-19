const themeList=[
 ['Juniper','#126955','#72d7b1','#a2e2c9'],['Lagoon','#12659a','#78c6ff','#98d6ff'],
 ['Iris','#6343af','#c5abff','#c8b4ff'],['Rosewood','#ac3858','#ff9eb3','#ffb5c5'],
 ['Honey','#955607','#ffc166','#ffd179'],['Slate','#3a485d','#c1cde1','#aabacf']
];
const iconNames=[['layout-grid','house','shopping-basket'],['calendar-days','calendar-heart','calendar-check'],['archive','folder','layers'],['shopping-cart','clipboard-list','shopping-bag'],['settings','sliders-horizontal','wrench']];
const normalLook=()=>({language:"en",motion:true,theme:0,mode:0,pack:1,shape:0,layout:0,symbols:[0,0,0,0,0]});
const defaults=()=>['Food & drink','Perfume','Cosmetics','Health','Household','Other','Spices','Supplements','Batteries','Sun care'].map((name,i)=>({name,id:'base-'+i,art:i<6?i:10+i}));
const empty=()=>({version:4,shopping:[],alerts:{enabled:false,time:'09:00',hideNames:false},days:14,products:[],categories:defaults(),look:normalLook()});
const within=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit;
const cleanName=s=>s.trim().replace(/\s+/g,' ');
const nameKey=s=>cleanName(s).toLowerCase();
const checkId=id=>typeof id==='string'&&/^[a-z0-9-]{1,60}$/i.test(id);
function validate(s){
 if(![1,2,3,4].includes(s?.version)||![3,7,14,30,60,90].includes(s.days)||!Array.isArray(s.products))throw Error('Select a Shelfday JSON backup.');
 const old=s.version===1,look=old?normalLook():s.look;
 const ids=new Set(),labels=new Set();
 const categories=(old?defaults():s.categories).map(({name,id,art},i)=>{
  if(!checkId(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>36||labels.has(nameKey(name))||!within(art,stamps.length))throw Error('There is an invalid category in this backup.');
  ids.add(id);labels.add(nameKey(name));return {name:cleanName(name),id,art}
 });
 if(!categories.length||!within(look.theme,6)||!within(look.mode,2)||!within(look.pack,4)||!within(look.shape,3)||!within(look.layout,2)||!Array.isArray(look.symbols)||![4,5].includes(look.symbols.length)||!look.symbols.every(n=>within(n,3)))throw Error('Check the categories and preferences in this backup.');
 ids.clear();
 const products=s.products.map(p=>{
  const {id,name,category,printed,opened,months,notes,archived,location="",quantity=1,remind=-1,outcome=''}=p;
  if(![-2,-1,0,1,2,3,7,14,30,60,90].includes(remind)||!['','finished','discarded'].includes(outcome)||!checkId(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>100||
   !within(category,categories.length)||typeof location!=="string"||location.length>50||typeof notes!=='string'||notes.length>240||typeof archived!=='boolean'||!within(quantity-1,9999)||typeof quantity!=='number'||
   (printed!==''&&!validDate(printed))||!((opened===''&&months===0)||after(opened,months))||(!printed&&!opened))throw Error('The backup contains an invalid product. Your shelf has not changed.');
  const archivedOn=archived&&p.archivedOn!==undefined?p.archivedOn:'';
  if(archivedOn!==''&&!validDate(archivedOn))throw Error('Invalid archive date.');
  ids.add(id);return {id,name,category,printed,opened,months,notes,location,archived,quantity,remind,outcome:archived?outcome:'',archivedOn}
 });
 if(s.version===2){
  for(const c of defaults().slice(6)){
   if(!categories.some(v=>v.id===c.id||nameKey(v.name)===nameKey(c.name)))categories.push(c)
  }
 }
 const symbols=look.symbols.slice();
 if(symbols.length===4)symbols.splice(3,0,0);
 const alerts=s.alerts??{enabled:false,time:'09:00'};
 if(typeof alerts.enabled!=='boolean'||typeof alerts.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(alerts.time)||!Array.isArray(s.shopping??[]))throw Error('Invalid reminder or restock preferences.');
 const names=new Set();
 const shopping=(s.shopping??[]).map(({id,name,category,quantity,location='',checked=false})=>{
  if(!checkId(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>100||
     !within(category,categories.length)||!Number.isInteger(quantity)||quantity<1||quantity>9999||
     typeof location!=='string'||location.length>50||typeof checked!=='boolean')throw Error('Invalid restock item.');
  const key=category+'|'+nameKey(name);
  if(names.has(key))throw Error('Duplicate restock item.');
  ids.add(id);names.add(key);
  return {id,name:cleanName(name),category,quantity,location,checked}
 });
 if(alerts.hideNames!==undefined&&typeof alerts.hideNames!=='boolean')throw Error('Invalid reminder privacy setting.');
 return {version:4,shopping,alerts:{enabled:alerts.enabled,time:alerts.time,hideNames:alerts.hideNames===true},days:s.days,products,categories,look:{language:languageOptions[languageIndex(look.language)][0],motion:look.motion!==false,theme:look.theme,mode:look.mode,pack:look.pack,shape:look.shape,layout:look.layout,symbols}}
}
function combineBackup(local,saved){
 const categories=local.categories.slice();
 const remap=saved.categories.map(c=>{
  const byId=categories.findIndex(v=>v.id===c.id);
  if(byId>=0)return byId;
  const byName=categories.findIndex(v=>nameKey(v.name)===nameKey(c.name));
  return byName>=0?byName:categories.push(c)-1
 });
 const existing=new Set(local.products.map(p=>p.id));
 const fresh=saved.products.filter(p=>!existing.has(p.id)).map(p=>({...p,category:remap[p.category]}));
 const shopping=local.shopping.slice();
 for(const row of saved.shopping){
  const candidate={...row,category:remap[row.category]};
  if(!shopping.some(r=>r.id===row.id||samePurchase(r,candidate)))shopping.push(candidate)
 }
 return {...local,categories,shopping,products:local.products.concat(fresh)}
}
