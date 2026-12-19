// Label-reading benchmark for the website build. Draws synthetic package photos with known
// expiry dates (blur, tilt, dot-matrix print, glare, light-on-dark, low resolution, clutter),
// then compares the previous reader (two passes on the whole picture) with the current one
// (up to four passes, and the camera's crop to the on-screen guide).
// Run: npm run bench:scan   (needs Playwright with Chromium). BENCH_DETAIL=1 lists every case.
// Debug one style: DEBUG_STYLE=dots DEBUG_OUT=/tmp/dots saves the crop and its cleaned copies;
// add DEBUG_TEXT=1 to print the raw OCR text of each pass instead.
const http=require('http'),fs=require('fs'),path=require('path');
const pw=require('playwright');
const root=path.resolve('dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.json':'application/json','.gz':'application/gzip','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://x').pathname),file=path.join(root,p==='/'?'index.html':p);
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)
});
const dates=[['EXP 12/2027','2027-12-31'],['BEST BEFORE 03 MAR 2027','2027-03-03'],['USE BY 15.08.27','2027-08-15'],['BB 2027-11-30','2027-11-30'],
 ['EXP: 05/09/2028','2028-09-05'],['BBE 21 JUN 2028','2028-06-21'],['EXP 2028.04.16','2028-04-16'],['BEST BEFORE END OCT 2027','2027-10-31']];
const styles=['clean','small','tilt','blur','dots','inverse','faint','glare','lowres','dots+tilt','blur+glare'];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await pw.chromium.launch(),page=await browser.newPage();page.setDefaultTimeout(600000);
 await page.goto('http://localhost:'+server.address().port+'/');await page.waitForSelector('#sample');
 const cases=styles.flatMap((style,i)=>[dates[i%dates.length],dates[(i+3)%dates.length],dates[(i+5)%dates.length]].map(([text,iso],k)=>({style,text,iso,seed:i*7+k})));
 if(process.env.DEBUG_STYLE)await page.evaluate(([s,t])=>{window.DEBUG_STYLE=s;window.DEBUG_TEXT=t},[process.env.DEBUG_STYLE,process.env.DEBUG_TEXT||'']);
 const out=await page.evaluate(async cases=>{
  let seed=1;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // A 1920×1080 camera frame: a package with clutter, the date line somewhere on it.
  function frame({style,text,seed:s}){
   seed=s+11;const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d');
   g.fillStyle='#6b5a4a';g.fillRect(0,0,1920,1080);
   for(let i=0;i<40;i++){g.fillStyle=`hsl(${rand()*360},20%,${30+rand()*40}%)`;g.fillRect(rand()*1920,rand()*1080,rand()*300,rand()*200)}
   const inverse=style.includes('inverse'),faint=style.includes('faint');
   const pack=inverse?'#1d2a44':faint?'#e9dfc9':`hsl(${rand()*360},45%,82%)`,ink=inverse?'#f2f2f2':faint?'#a89c86':'#1a1a1a';
   g.save();g.translate(960,540);g.rotate((style.includes('tilt')?6:rand()*2-1)*Math.PI/180);
   g.fillStyle=pack;g.fillRect(-620,-380,1240,760);
   g.fillStyle=inverse?'#ffcc33':'#b0302a';g.font='bold 110px Georgia';g.fillText('ORCHARD',-560,-200);
   g.fillStyle=ink;g.font='26px Arial';
   for(let i=0;i<4;i++)g.fillText('Ingredients: water, sugar, citric acid, natural flavour '+(i+1)+'%, salt.',-560,-110+i*36);
   g.fillText('LOT A'+Math.floor(rand()*900+100)+'  NET 500 g  Keep refrigerated',-560,60);
   const size=style.includes('small')?30:52,x=-560,y=200;
   if(style.includes('dots')){
    // A 5×7 dot-matrix font, as printed by inkjet date coders.
    const F={'0':'0E11111111110E','1':'040C040404040E','2':'0E11010204081F','3':'1F020402011 10E','4':'02060A121F0202','5':'1F101E0101110E','6':'06081E1111110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01020C',
     A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1C12111111121C',E:'1F10101E10101F',F:'1F10101E101010',J:'07020202021 20C',M:'111B1515111111',N:'11191513111111',O:'0E11111111110E',P:'1E11111E101010',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',X:'11110A040A1111',Y:'11110A04040404',
     ':':'000C0C000C0C00','/':'01010204081010','.':'0000000000 0C0C','-':'0000001F000000',' ':'00000000000000'};
    const step=Math.max(4,Math.round(size/8));let cx=x;g.fillStyle=ink;
    for(const ch of text){const rows=(F[ch]||F[' ']).replace(/ /g,'').match(/../g).map(h=>parseInt(h,16));
     rows.forEach((bits,ry)=>{for(let rx=0;rx<5;rx++)if(bits&(16>>rx)){g.beginPath();g.arc(cx+rx*step,y-7*step+ry*step,step*.38,0,7);g.fill()}});cx+=6*step}
   }else{g.font='bold '+size+'px Arial';g.fillText(text,x,y)}
   g.restore();
   if(style.includes('glare')){const r=g.createRadialGradient(900,760,20,900,760,520);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,1920,1080)}
   let out=c;
   if(style.includes('blur')){out=document.createElement('canvas');out.width=1920;out.height=1080;const o=out.getContext('2d');o.filter='blur(2.2px)';o.drawImage(c,0,0)}
   if(style.includes('lowres')){const s=document.createElement('canvas');s.width=640;s.height=360;s.getContext('2d').drawImage(out,0,0,640,360);out=document.createElement('canvas');out.width=1920;out.height=1080;out.getContext('2d').drawImage(s,0,0,1920,1080)}
   // Camera noise.
   const o=out.getContext('2d'),img=o.getImageData(0,0,1920,1080);for(let i=0;i<img.data.length;i+=4){const n=(rand()-.5)*28;img.data[i]+=n;img.data[i+1]+=n;img.data[i+2]+=n}o.putImageData(img,0,0);
   return out
  }
  // The guide box the camera crops to: the middle of the frame, as aimCrop() computes on a phone.
  function crop(f){const c=document.createElement('canvas'),x=300,y=480,w=1320,h=380;c.width=w*1.6;c.height=h*1.6;c.getContext('2d').drawImage(f,x,y,w,h,0,0,c.width,c.height);return c}
  async function old(c){const t0=performance.now();let all=[];for(const draw of [()=>c,()=>copyCanvas(c,'grayscale(1) contrast(175%)')]){ocrPageMode='3';const t=await request('ocr',draw().toDataURL('image/jpeg',.95).split(',')[1])||'';const r=scanDates(t);all=all.concat(r);if(r.length)break}return {dates:all.map(x=>x.iso||x.months),ms:performance.now()-t0}}
  async function now(c){const t0=performance.now();const r=await labelCandidates(c,()=>true);return {dates:r.candidates.map(x=>x.iso||x.months),ms:performance.now()-t0}}
  const rows=[];
  if(window.DEBUG_STYLE){const k=cases.find(c=>c.style===window.DEBUG_STYLE);const cc=crop(frame(k));if(window.DEBUG_TEXT){const out=[];for(const [d,m] of [[cc,'3'],[copyCanvas(cc,'grayscale(1) contrast(175%)'),'11'],[binary(cc,false),'6'],[binary(cc,true),'11'],[binary(cc,true),'6'],[binary(cc,true),'7']]){ocrPageMode=m;out.push(m+': '+await request('ocr',d.toDataURL('image/jpeg',.95).split(',')[1]))}return out}return [cc.toDataURL('image/png'),binary(cc,false).toDataURL('image/png'),binary(cc,true).toDataURL('image/png')]}
  for(const k of cases){const f=frame(k);rows.push({...k,oldFull:await old(f),newFull:await now(f),newCrop:await now(crop(f))})}
  return rows
 },cases);
 if(process.env.DEBUG_TEXT){console.log(out.join('\n----\n'));await browser.close();server.close();return}
 if(process.env.DEBUG_STYLE){out.forEach((u,i)=>fs.writeFileSync(process.env.DEBUG_OUT+'-'+i+'.png',Buffer.from(u.split(',')[1],'base64')));await browser.close();server.close();return}
 const score=key=>out.filter(r=>r[key].dates.includes(r.iso)).length;
 const time=key=>(out.reduce((s,r)=>s+r[key].ms,0)/out.length/1000).toFixed(1);
 const table={total:out.length};
 for(const key of ['oldFull','newFull','newCrop'])table[key]={found:score(key),avgSeconds:+time(key)};
 const byStyle={};for(const r of out){const s=byStyle[r.style]||={n:0,oldFull:0,newFull:0,newCrop:0};s.n++;for(const key of ['oldFull','newFull','newCrop'])if(r[key].dates.includes(r.iso))s[key]++}
 console.log(JSON.stringify({table,byStyle},null,1));
 if(process.env.BENCH_DETAIL)console.log(JSON.stringify(out.map(r=>({style:r.style,text:r.text,iso:r.iso,old:r.oldFull.dates.slice(0,3),full:r.newFull.dates.slice(0,3),crop:r.newCrop.dates.slice(0,3)}))));
 await browser.close();server.close()
})().catch(e=>{console.error(e);process.exit(1)});
