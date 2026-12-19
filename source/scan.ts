let cameraStream:MediaStream|null=null,token=0;
function stop(){
 token++;
 if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop());
 cameraStream=null;$('video').srcObject=null;
 $('captureBar').hidden=$('cameraView').hidden=true;$('choices').hidden=false
}
function resetScan(){
 stop();$('drop').hidden=false;$('imageView').hidden=true;
 $('results').replaceChildren();$('status').textContent='';$('file').value='';
 $('picture').width=1;$('picture').height=1
}
function scanner(){
 resetScan();$('scanner').showModal();$('scanner').querySelector('.dbody').scrollTop=0
}
$('scanner').onclose=resetScan;
$('back').onclick=resetScan;
$('manual').onclick=()=>{$('scanner').close();if(!$('editor').open)editor();else $('pname').focus()};
$('camera').onclick=async()=>{
 resetScan();const n=token;
 $('status').textContent=tr('Waiting for camera access…');
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
  if(n!==token||!$('scanner').open){stream.getTracks().forEach(t=>t.stop());return}
  cameraStream=stream;$('video').srcObject=stream;
  $('cameraView').hidden=$('captureBar').hidden=false;$('drop').hidden=$('choices').hidden=true;
  $('status').textContent='';await $('video').play()
 }catch(e){if(n===token){resetScan();$('status').textContent=tr('Camera unavailable. Check the camera permission, choose a photo or enter the date by hand.')}}
};
$('snap').onclick=()=>{if($('video').videoWidth)readPicture($('video'),$('video').videoWidth,$('video').videoHeight)};
$('upload').onclick=()=>$('file').click();
$('file').onchange=()=>photo($('file').files![0]!);
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};
$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');photo(e.dataTransfer!.files[0]!)};
document.addEventListener('paste',e=>{if($('scanner').open&&e.clipboardData!.files.length){e.preventDefault();photo(e.clipboardData!.files[0]!)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cameraStream)resetScan()});
async function photo(file:File){
 if(!file)return;
 resetScan();const n=token;
 if(file.size>32000000||!file.type.startsWith('image/')){$('status').textContent=tr('Choose a JPG, PNG or WebP photo under 32 MB.');return}
 const image=new Image(),url=URL.createObjectURL(file);
 try{image.src=url;await image.decode();if(n===token)await readPicture(image,image.naturalWidth,image.naturalHeight)}
 catch(e){if(n===token)$('status').textContent=tr('Could not open that image. Try a JPG or PNG.')}
 finally{URL.revokeObjectURL(url)}
}
async function readPicture(image:CanvasImageSource,w:number,h:number){
 const c=$('picture'),scale=Math.min(2200/Math.max(w,h),2);
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
 const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0,c.width,c.height);
 stop();const n=token;$('drop').hidden=true;$('imageView').hidden=false;
 $('results').replaceChildren();$('status').textContent=tr('Reading the label…');
 try{
  let text=await request('ocr',c.toDataURL('image/jpeg',.95).split(',')[1]);
  if(token!==n)return;
  let candidates=scanDates(text);
  if(!candidates.length){
   const contrast=document.createElement('canvas');contrast.width=c.width;contrast.height=c.height;
   const g=contrast.getContext('2d')!;g.filter='grayscale(1) contrast(175%)';g.drawImage(c,0,0);
   const retry=await request('ocr',contrast.toDataURL('image/jpeg',.95).split(',')[1]);
   if(token!==n)return;
   candidates=scanDates(retry);if(retry)text=retry
  }
  $('status').textContent=candidates.length?tr('Check the label and choose the expiry details'):tr('No date found. Try a closer photo or type the date.');
  if(!candidates.length&&text){const p=document.createElement('p');p.className='hint';p.textContent=text.slice(0,180);$('results').append(p)}
  for(const x of candidates){
   const b=document.createElement('button');
   b.classList.toggle('warn',!!x.warn);
   const description=x.warn?tr('Likely a manufacture date'):tr(x.kind);
   b.innerHTML=`<span>${x.months?tr('{0} months',x.months):pretty(x.iso!)}${description?' · '+description:''}<small>${esc(x.source)}</small></span>${icon('chevron-right')}`;
   b.onclick=()=>{
    $('scanner').close();if(!$('editor').open)editor();
    if(x.months){$('months').value=x.months;setMode($('expiry').value?'both':'opened')}
    else{$('expiry').value=x.iso;setMode($('opened').value||$('months').value?'both':'printed')}
    if(!$('pname').value)$('pname').focus();else $(x.months?'opened':'expiry').focus()
   };
   $('results').append(b)
  }
  $('status').scrollIntoView({block:'nearest'})
 }catch(e){if(token===n)$('status').textContent=native||win||webApp?tr('Scanning failed. Try another image or type the expiry date.'):e.message}
}
start();

