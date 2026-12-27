let savedPhoto:HTMLCanvasElement|null=null;
let cameraStream:MediaStream|null=null,token=0;
function stop(){
 token++;
 if(cameraStream)cameraStream.getTracks().forEach(t=>t.stop());
 cameraStream=null;$('video').srcObject=null;
 $('captureBar').hidden=$('cameraView').hidden=true;$('choices').hidden=false;
 $('scanner').classList.remove('live');$('torch').hidden=true;$('torch').setAttribute('aria-pressed',false)
}
function resetScan(){
 savedPhoto=null;cancelCrop();
 stop();$('drop').hidden=false;$('imageView').hidden=true;
 $('results').replaceChildren();$('status').textContent='';$('file').value='';
 $('picture').width=1;$('picture').height=1
}
function scanner(){
 resetScan();$('scanModes').hidden=$('editor').open;$('scanner').showModal();$('scanner').querySelector('.dbody').scrollTop=0
}
$('scanner').onclose=resetScan;
$('back').onclick=resetScan;
$('manual').onclick=()=>{$('scanner').close();if(!$('editor').open)editor();else $('pname').focus()};
$('camera').onclick=async()=>{
 resetScan();const n=token;
 $('status').textContent=tr('Waiting for camera access…');
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1440}},audio:false});
  if(n!==token||!$('scanner').open){stream.getTracks().forEach(t=>t.stop());return}
  cameraStream=stream;$('video').srcObject=stream;
  $('cameraView').hidden=$('captureBar').hidden=false;$('drop').hidden=$('choices').hidden=true;
  $('scanner').classList.add('live');
  $('status').textContent='';await $('video').play();
  cameraExtras(stream.getVideoTracks()[0])
 }catch(e){if(n===token){resetScan();$('status').textContent=tr('Camera unavailable. Check the camera permission, choose a photo or enter the date by hand.')}}
};
// Optional camera features. Browsers and devices that lack them simply skip them.
function cameraExtras(track?:MediaStreamTrack){
 if(!track)return;
 const caps:any=track.getCapabilities?.()||{};
 if(caps.focusMode?.includes('continuous'))track.applyConstraints({advanced:[{focusMode:'continuous'} as any]}).catch(()=>{});
 $('torch').hidden=!caps.torch
}
$('torch').onclick=async()=>{
 const track=cameraStream?.getVideoTracks()[0];if(!track)return;
 const on=$('torch').getAttribute('aria-pressed')!=='true';
 try{await track.applyConstraints({advanced:[{torch:on} as any]});$('torch').setAttribute('aria-pressed',on)}catch{$('torch').hidden=true}
};
// The part of the video frame inside the on-screen guide, with a margin so a date on its edge is kept.
function aimCrop(){
 const v=$('video'),vw=v.videoWidth,vh=v.videoHeight,box=v.getBoundingClientRect(),aim=$('aim').querySelector('span').getBoundingClientRect();
 if(!aim.width||!box.width)return {x:0,y:0,w:vw,h:vh};
 const scale=Math.max(box.width/vw,box.height/vh),ox=(box.width-vw*scale)/2,oy=(box.height-vh*scale)/2;
 const mx=aim.width*.12,my=aim.height*.35;
 const x=Math.max(0,(aim.left-box.left-ox-mx)/scale),y=Math.max(0,(aim.top-box.top-oy-my)/scale);
 const w=Math.min(vw-x,(aim.width+2*mx)/scale),h=Math.min(vh-y,(aim.height+2*my)/scale);
 return w>40&&h>20?{x,y,w,h}:{x:0,y:0,w:vw,h:vh}
}
$('snap').onclick=()=>{if($('video').videoWidth)readPicture($('video'),$('video').videoWidth,$('video').videoHeight,aimCrop())};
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
// Tesseract page segmentation for the next web OCR pass: 3 automatic, 6 one block, 11 sparse text.
let ocrPageMode='3';
function copyCanvas(c:HTMLCanvasElement,filter='none'){
 const out=document.createElement('canvas');out.width=c.width;out.height=c.height;
 const g=out.getContext('2d',{willReadFrequently:true})!;g.filter=filter;g.drawImage(c,0,0);return out
}
// Black text on white. The threshold follows the local brightness (Bradley's method), so glare
// and shadows across a label do not wipe out the text. Light text on a dark package is inverted
// first. For dot-matrix print, dark pixels are then grown so the dots join into strokes.
function binary(c:HTMLCanvasElement,dots:boolean){
 const out=copyCanvas(c,'grayscale(1)'),w=out.width,h=out.height;
 const g=out.getContext('2d')!,img=g.getImageData(0,0,w,h),px=img.data,gray=new Uint8ClampedArray(w*h),hist=new Array<number>(256).fill(0);
 for(let i=0;i<w*h;i++){gray[i]=px[i*4]!;hist[gray[i]!]!++}
 // Otsu's global threshold decides the polarity: text is the smaller share of the picture.
 let sum=0,sumB=0,wB=0,best=0,threshold=128;for(let t=0;t<256;t++)sum+=t*hist[t]!;
 for(let t=0;t<256;t++){
  wB+=hist[t]!;if(!wB)continue;const wF=w*h-wB;if(!wF)break;
  sumB+=t*hist[t]!;const between=wB*wF*(sumB/wB-(sum-sumB)/wF)**2;
  if(between>best){best=between;threshold=t}
 }
 let dark=0;for(let t=0;t<=threshold;t++)dark+=hist[t]!;
 if(dark>w*h/2)for(let i=0;i<w*h;i++)gray[i]=255-gray[i]!;
 const sat=new Float64Array((w+1)*(h+1));
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=gray[y*w+x]!;sat[(y+1)*(w+1)+x+1]=sat[y*(w+1)+x+1]!+row}}
 const r=Math.max(8,Math.round(w/32)),ink=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1),y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);
  const area=(x1-x0)*(y1-y0),total=sat[y1*(w+1)+x1]!-sat[y0*(w+1)+x1]!-sat[y1*(w+1)+x0]!+sat[y0*(w+1)+x0]!;
  ink[y*w+x]=gray[y*w+x]!*area<=total*.85?1:0
 }
 let mask=ink;
 if(dots){
  const d=Math.max(2,Math.round(w/700)),cnt=new Int32Array((w+1)*(h+1));mask=new Uint8Array(w*h);
  for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=ink[y*w+x]!;cnt[(y+1)*(w+1)+x+1]=cnt[y*(w+1)+x+1]!+row}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const x0=Math.max(0,x-d),x1=Math.min(w,x+d+1),y0=Math.max(0,y-d),y1=Math.min(h,y+d+1);
   mask[y*w+x]=cnt[y1*(w+1)+x1]!-cnt[y0*(w+1)+x1]!-cnt[y1*(w+1)+x0]!+cnt[y0*(w+1)+x0]!>0?1:0
  }
 }
 for(let i=0;i<w*h;i++){const v=mask[i]?0:255;px[i*4]=px[i*4+1]=px[i*4+2]=v}
 g.putImageData(img,0,0);return out
}
// Straightens a tilted photo. Tries angles up to 10° on a small black-and-white copy and keeps the
// one where the text rows line up best (the sharpest horizontal projection).
function straighten(c:HTMLCanvasElement){
 const small=document.createElement('canvas'),k=Math.min(1,600/Math.max(c.width,c.height));small.width=Math.max(1,Math.round(c.width*k));small.height=Math.max(1,Math.round(c.height*k));
 small.getContext('2d')!.drawImage(c,0,0,small.width,small.height);
 const b=binary(small,false),w=b.width,h=b.height,px=b.getContext('2d')!.getImageData(0,0,w,h).data,xs:number[]=[],ys:number[]=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!px[(y*w+x)*4])xs.push(x-w/2),ys.push(y-h/2);
 if(xs.length<50)return c;
 let best=0,angle=0;
 for(let a=-10;a<=10;a+=1){
  const r=a*Math.PI/180,sin=Math.sin(r),cos=Math.cos(r),rows=new Map<number,number>();
  for(let i=0;i<xs.length;i++){const row=Math.round(ys[i]!*cos-xs[i]!*sin);rows.set(row,(rows.get(row)||0)+1)}
  let score=0;for(const n of rows.values())score+=n*n;
  if(score>best){best=score;angle=a}
 }
 if(Math.abs(angle)<2)return c;
 const r=angle*Math.PI/180,out=document.createElement('canvas');
 out.width=Math.ceil(Math.abs(c.width*Math.cos(r))+Math.abs(c.height*Math.sin(r)));out.height=Math.ceil(Math.abs(c.width*Math.sin(r))+Math.abs(c.height*Math.cos(r)));
 const g=out.getContext('2d')!;g.fillStyle='white';g.fillRect(0,0,out.width,out.height);
 g.translate(out.width/2,out.height/2);g.rotate(-r);g.drawImage(c,-c.width/2,-c.height/2);return out
}
// A label date more than 10 years past or 20 years ahead is a misread, so it does not end the search.
function plausible(x:ScanCandidate){
 if(!x.iso)return true;
 const year=+x.iso.slice(0,4),now=+today().slice(0,4);
 return year>=now-10&&year<=now+20
}
// Reads the picture in up to seven passes and stops at the first that finds an expiry date.
// Later passes use cleaner black-and-white copies, which help with glare, low contrast and dot-matrix print.
async function labelCandidates(picture:HTMLCanvasElement,current:()=>boolean){
 const c=straighten(picture);
 const passes:[()=>HTMLCanvasElement,string][]=[[()=>c,'3'],[()=>copyCanvas(c,'grayscale(1) contrast(175%)'),'11'],[()=>binary(c,false),'6'],[()=>binary(c,true),'11'],[()=>quarterTurn(picture,1),'3'],[()=>quarterTurn(picture,3),'3'],[()=>quarterTurn(c,2),'6']];
 const portrait=picture.height>picture.width*1.2;
 if(portrait)passes.unshift(...passes.splice(4,2).reverse());
 const found:ScanCandidate[]=[];let text='';let attempt=0;
 const explicit=(x:ScanCandidate)=>!x.warn&&!!x.iso&&/\b(EXP(?:IRY|IRES)?|USE BY|BEST BEFORE|BBE?)\b/i.test(x.source);
 for(const [draw,mode] of passes){
  ocrPageMode=mode;
  const result:string=await request('ocr',draw().toDataURL('image/jpeg',.95).split(',')[1]!)||'';
  if(!current())return null;
  if(!text.trim())text=result;
  for(const x of scanDates(result).filter(plausible))if(!found.some(y=>y.iso===x.iso&&y.months===x.months&&y.kind===x.kind))found.push(x);
  attempt++;
  const confirmed=found.filter(explicit);
  if(confirmed.length)return {candidates:[...confirmed,...found.filter(x=>x.warn||x.months)],text};
  if((!portrait||attempt>=3)&&found.some(x=>!x.warn&&(x.iso||x.months)))break
 }
 return {candidates:found,text}
}
async function readPicture(image:CanvasImageSource,w:number,h:number,crop={x:0,y:0,w,h},retry=false){
 const c=$('picture'),scale=Math.min(2200/Math.max(crop.w,crop.h),2.5);
 c.width=Math.max(1,Math.round(crop.w*scale));c.height=Math.max(1,Math.round(crop.h*scale));
 const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,crop.x,crop.y,crop.w,crop.h,0,0,c.width,c.height);
 if(!retry) savedPhoto=copyCanvas(c);
 stop();const n=token;$('drop').hidden=true;$('imageView').hidden=false;
 $('results').replaceChildren();$('status').textContent=tr('Reading the label…');
 try{
  const read=await labelCandidates(c,()=>token===n);
  if(!read)return;
  const {candidates,text}=read;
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
function quarterTurn(src:HTMLCanvasElement,n:number){
 const out=document.createElement('canvas');
 out.width=n%2?src.height:src.width;out.height=n%2?src.width:src.height;
 const g=out.getContext('2d')!;
 g.translate(out.width/2,out.height/2);g.rotate(n*Math.PI/2);
 g.drawImage(src,-src.width/2,-src.height/2);return out
}
let dragDate:{x:number,y:number,id:number}|null=null;
function cancelCrop(){dragDate=null;$('selection').hidden=true}
const photoCanvas=$('picture');
function photoPoint(e:PointerEvent){
 const r=photoCanvas.getBoundingClientRect();
 return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}
}
photoCanvas.onpointerdown=e=>{
 if(!savedPhoto||!e.isPrimary)return;
 photoCanvas.setPointerCapture(e.pointerId);dragDate={...photoPoint(e),id:e.pointerId}
};
photoCanvas.onpointermove=e=>{
 if(!dragDate||e.pointerId!==dragDate.id)return;
 const p=photoPoint(e),box=$('selection');box.hidden=false;
 Object.assign(box.style,{left:Math.min(p.x,dragDate.x)*100+'%',top:Math.min(p.y,dragDate.y)*100+'%',width:Math.abs(p.x-dragDate.x)*100+'%',height:Math.abs(p.y-dragDate.y)*100+'%'})
};
photoCanvas.onpointercancel=cancelCrop;
photoCanvas.onpointerup=e=>{
 if(!dragDate||dragDate.id!==e.pointerId)return;
 const a=dragDate,b=photoPoint(e);cancelCrop();
 const src=copyCanvas(photoCanvas),w=Math.abs(a.x-b.x)*src.width,h=Math.abs(a.y-b.y)*src.height;
 if(w<16||h<12)return;
 void readPicture(src,src.width,src.height,{x:Math.min(a.x,b.x)*src.width,y:Math.min(a.y,b.y)*src.height,w,h},true)
};
$('turnPhoto').onclick=()=>{const c=quarterTurn(photoCanvas,1);void readPicture(c,c.width,c.height,undefined,true)};
$('fullPhoto').onclick=()=>{if(savedPhoto)void readPicture(savedPhoto,savedPhoto.width,savedPhoto.height,undefined,true)};
start();



