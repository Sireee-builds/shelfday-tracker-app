// The public document receives an explicit allowlist, never the inventory JSON.
type ReportRow={name:string;category:string;quantity:number;date:string;basis:string;status:string;left:string};
function reportRows(scope:string):ReportRow[]{
 return state.products.filter(p=>!p.archived&&(
   scope==='all'||(scope==='attention'&&level(p)!=='later')||scope===String(p.category)
 )).map(p=>({name:p.name,category:categoryName(p.category),quantity:p.quantity,
  date:dates(p).due,basis:dates(p).opened===dates(p).due?tr('After opening'):tr('Printed date'),
  status:level(p),left:countdown(delta(dates(p).due,now))
 })).sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name))
}
async function makePDF(rows:ReportRow[],scope:string,sample=false):Promise<string>{
 const {PDFDocument,StandardFonts,rgb}=window.PDFLib!;
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const mark=await doc.embedPng(brandBitmap);
 doc.setTitle((sample?tr('Sample shelf'):tr('Expiry report'))+' · Shelfday');doc.setCreator('Shelfday');doc.setAuthor('Shelfday');
 const color=(h:string)=>rgb(...h.match(/../g)!.map(v=>parseInt(v,16)/255));
 const ink=color('192f2a'),jade=color('106353'),muted=color('49625c'),line=color('dfe9e5');
 const tone:Record<string,any>={soon:color('945510'),expired:color('ae354c'),later:jade};
 const sheet=[595,842],white=color('ffffff'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
 const clean=(t:unknown)=>String(t).replace(/[\x00-\x1f\x7f]/g,' ').trim();
 const supports=(s:string)=>{try{font.encodeText(s);return true}catch{return false}};
 const canvasFont=(sz:number,f:any)=> (f===bold?'bold ':'')+sz+'px Arial, sans-serif';
 function measure(text:string,size:number,f:any):number{
  if(supports(text))return f.widthOfTextAtSize(text,size);
  ctx.font=canvasFont(size,f);return ctx.measureText(text).width
 }
 function lines(str:string,width:number,size:number,f:any){
  let s='',result:string[]=[];
  for(const c of Array.from(clean(str))){
   if(measure(s+c,size,f)>width-2){
    let i=s.lastIndexOf(' ');if(i<s.length/2)i=s.length;
    result.push(s.slice(0,i));s=s.slice(i).trimStart()
   }
   s+=c
  }
  result.push(s);return result
 }
 let page:any,y!:number,number=0;
 async function put(text:unknown,x:number,top:number,size=10,f=font,shade=ink){
  const s=clean(text);if(!s)return;
  if(supports(s)){page.drawText(s,{x,y:842-top,size,font:f,color:shade});return}
  // Device fonts preserve characters outside the PDF standard font's encoding.
  const w=Math.ceil(measure(s,size,f)+4),h=Math.ceil(size*1.65);
  canvas.width=w*4;canvas.height=h*4;ctx.scale(4,4);ctx.font=canvasFont(size,f);
  ctx.fillStyle='rgb('+[shade.red,shade.green,shade.blue].map(n=>Math.round(n*255)).join(',')+')';
  ctx.fillText(s,1,size+1);
  const image=await doc.embedPng(canvas.toDataURL('image/png'));
  page.drawImage(image,{x:x-1,y:842-top-h+size+1,width:w,height:h})
 }
 function bar(top:number,h:number,c:any){page.drawRectangle({x:36,y:842-top-h,width:523,height:h,color:c})}
 async function next(){
  page=doc.addPage(sheet);number++;
  page.drawImage(mark,{x:36,y:780,width:29,height:29});
  await put('Shelfday',73,53,17,bold,jade);
  const date=pretty(now,{day:'numeric',month:'long',year:'numeric'});
  await put(date,559-measure(date,10,font),51,10,font,muted);
  await put(sample?tr('Sample expiry report'):tr('Expiry report'),36,103,25,bold);
  let subtitle=lines(scope,515,11,bold);
  for(let i=0;i<subtitle.length;i++)await put(subtitle[i],36,125+14*i,11,bold,jade);
  const n=rows.length,q=rows.reduce((s,r)=>s+r.quantity,0),exp=rows.filter(r=>r.status==='expired').length,soon=rows.filter(r=>r.status==='soon').length;
  const extra=(subtitle.length-1)*14;
  await put(n+' '+(n===1?tr('entry'):tr('entries'))+'     /     '+q+' '+(q===1?tr('unit'):tr('units'))+'     /     '+tr('{0} expired     /     {1} due within {2} days',exp,soon,state.days),36,145+extra,10,font,muted);
  bar(161+extra,28,jade);
  for(const [t,x] of [[tr('Product'),45],[tr('Category'),231],[tr('Qty'),348],[tr('Expiry'),385],[tr('Time left'),475]] as [string,number][])await put(t,x,179+extra,10,bold,white);
  y=189+extra;
  bar(784,1,line);await put(tr('Check the original label. Dates reflect the limits recorded on this shelf.'),36,805,9,font,muted);
  await put(tr('Page')+' '+number,506,805,9,bold,jade)
 }
 await next();
 for(const r of rows){
  const names=lines(r.name,178,10,bold),cats=lines(r.category,111,9.5,font);
  const height=Math.max(42,19+Math.max(names.length,cats.length)*13);
  if(y+height>775)await next();
  for(let j=0;j<names.length;j++)await put(names[j],45,y+18+13*j,10,bold);
  for(let j=0;j<cats.length;j++)await put(cats[j],231,y+18+13*j,9.5,font,muted);
  await put(r.quantity,348,y+18,10,font);
  const dateText=pretty(r.date);await put(dateText,385,y+18,Math.min(9.5,9.5*85/measure(dateText,9.5,bold)),bold);await put(r.basis,385,y+31,8,font,muted);
  await put(r.left,475,y+18,Math.min(9,9*83/measure(r.left,9,bold)),bold,tone[r.status]);
  y+=height;bar(y,.7,line)
 }
 return doc.saveAsBase64()
}
function openShare(){
 const el=$('scope');
 el.innerHTML='<option value="all">'+tr('All active products')+'</option><option value="attention">'+tr('Expired and due soon')+'</option>'+state.categories.map((c,i)=>`<option value="${i}">${esc(categoryName(i))}</option>`).join('');
 el.value=cat>=0?String(cat):'all';
 $('privateBackup').disabled=!!real;$('restoreButton').hidden=!!real;
 $('shareStatus').textContent='';$('sharePanel').showModal();setFormat('PDF')
}
let shareFormat='PDF',makingFile=false;
function setFormat(fmt:string){
 shareFormat=fmt;const pdf=fmt==='PDF';
 $('shareStatus').textContent='';
 $('reportSettings').hidden=!pdf;$('backupDetails').hidden=pdf;
 $('pdfButton').setAttribute('aria-pressed',pdf);$('privateBackup').setAttribute('aria-pressed',!pdf);
 $('saveFile').hidden=native;$('sendFile').hidden=!win&&!native&&!navigator.share;
 $('saveFile').innerHTML=icon('download')+(pdf?tr('Save PDF'):tr('Save backup'));
 $('sendFile').innerHTML=icon('share-2')+(win?tr('Save & share'):tr('Share'));
 $('shareHint').textContent=win?tr('Save & share saves a copy first, then opens the Windows sharing panel.'):native?tr('Choose the destination in your device’s share menu.'):tr('Saved files go to your browser’s download folder.');
 refreshScope()
}
function refreshScope(){
 const rows=reportRows($('scope').value),n=rows.length;
 const units=rows.reduce((s,r)=>s+r.quantity,0);
 $('reportSum').textContent=(real?tr('Sample shelf')+' · ':'')+formatUnits(n)+' · '+formatUnits(units,true);
 $('saveFile').disabled=$('sendFile').disabled=makingFile||(shareFormat==='PDF'&&!n);
 $('shareStatus').textContent=(!n&&shareFormat==='PDF')?tr('No products in this selection. Choose another group or add a product.'):''
}
async function createFile(share:boolean){
 if(makingFile)return;
 const pdf=shareFormat==='PDF',scope=$('scope').value;
 if(!pdf&&real)return;
 const rows=reportRows(scope);if(pdf&&!rows.length)return;
 const panel=$('sharePanel');makingFile=true;
 for(const x of [panel.querySelector('.close'),$('pdfButton'),$('privateBackup'),$('saveFile'),$('sendFile'),$('scope'),$('restoreButton')])x.disabled=true;
 $('shareStatus').textContent=pdf?tr('Preparing PDF…'):tr('Preparing backup…');
 try{
  const data=pdf?await makePDF(rows,$('scope').selectedOptions[0].textContent,!!real):JSON.stringify(state);
  const name='Shelfday-'+(pdf?'report-':'backup-')+today()+(pdf?'.pdf':'.json');
  let msg='';
  if(win){
   const response=await request((share?'share':'save')+shareFormat,data);
   msg=response==='saved'?tr('Copy saved.'):response==='ready'?tr('Copy saved. Choose a destination in Windows.'):''
  }else if(native){
   const {result:uri}=await cap.nativePromise('ShelfStore','prepareShare',{name,data});
   await cap.nativePromise('Share','share',{files:[uri],title:'Shelfday · '+tr(pdf?'PDF report':'Full backup')})
  }else{
   const body=pdf?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):data;
   const f=new File([body],name,{type:pdf?'application/pdf':'application/json'});
   if(share&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
   else if(share)msg=tr('File sharing is unavailable in this browser. Save a copy instead.');
   else{
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),12000);msg=tr('Download started.')
   }
  }
  $('shareStatus').textContent=msg
 }catch(e){$('shareStatus').textContent=e.name==='AbortError'?'':e.message||tr('Could not create the file. Please try again.')}
 finally{
  makingFile=false;
  for(const x of [panel.querySelector('.close'),$('pdfButton'),$('saveFile'),$('sendFile'),$('scope'),$('restoreButton')])x.disabled=false;
  $('privateBackup').disabled=!!real
 }
}
$('sharePanel').oncancel=e=>{if(makingFile)e.preventDefault()};
$('pdfButton').onclick=()=>setFormat('PDF');$('privateBackup').onclick=()=>setFormat('Backup');
$('scope').onchange=refreshScope;$('saveFile').onclick=()=>createFile(false);$('sendFile').onclick=()=>createFile(true);
$('openShare').onclick=openShare;$('shareTop').onclick=openShare;
$('restoreButton').onclick=()=>$('load').click();

