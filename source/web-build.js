// Writes the installable website (PWA) into dist/. Called by `node bundle.js web`.
// Native targets (www/, app.html, Android, iOS, Windows) are not touched.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
module.exports=function({output,stamp,png,version}){
 // HTML parsing turns CR and CRLF into LF, so hash the text the browser will see.
 output=output.replace(/\r\n?/g,'\n');
 const out='dist',ocr=out+'/ocr';
 fs.rmSync(out,{recursive:true,force:true});
 for(const d of [out+'/icons',ocr+'/core',ocr+'/lang'])fs.mkdirSync(d,{recursive:true});
 const copy=(from,to)=>fs.copyFileSync(from,to);
 const bg='#106353',inner=stamp.slice(stamp.indexOf('>')+1).split('</svg>')[0];
 const canvas=(color,ratio)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/><g transform="translate(${(100-ratio)/2} ${(100-ratio)/2}) scale(${ratio/48})">${inner}</g></svg>`;
 // Icons: full-bleed for launchers and iOS, extra padding for Android's maskable shapes.
 fs.writeFileSync(out+'/icons/icon-192.png',png(canvas(bg,96),192));
 fs.writeFileSync(out+'/icons/icon-512.png',png(canvas(bg,96),512));
 fs.writeFileSync(out+'/icons/maskable-512.png',png(canvas(bg,72),512));
 fs.writeFileSync(out+'/icons/apple-touch-icon.png',png(canvas(bg,96),180));
 fs.writeFileSync(out+'/icons/favicon-32.png',png(stamp,32));
 fs.writeFileSync(out+'/icons/favicon.svg',stamp);
 // On-device label reader, served from this site only.
 const t='node_modules/tesseract.js/dist/',core='node_modules/tesseract.js-core/';
 copy(t+'tesseract.min.js',ocr+'/tesseract.min.js');
 copy(t+'worker.min.js',ocr+'/worker.min.js');
 for(const f of ['tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js'])copy(core+f,ocr+'/core/'+f);
 copy('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',ocr+'/lang/eng.traineddata.gz');
 copy('barcode-worker.js',ocr+'/barcode-worker.js');
 copy('node_modules/zxing-wasm/dist/iife/reader/index.js',ocr+'/zxing-reader.js');
 copy('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm',ocr+'/zxing_reader.wasm');
 const ocrVersion=require('./node_modules/zxing-wasm/package.json').version+'-'+require('./node_modules/tesseract.js/package.json').version+'-'+require('./node_modules/tesseract.js-core/package.json').version;
 // Page: same app as the native builds, with web metadata and a hash-locked script policy.
 const script=output.match(/<script>([\s\S]*)<\/script>/);
 if(!script)throw Error('Inline script not found');
 const hash=crypto.createHash('sha256').update(script[1],'utf8').digest('base64');
 const csp=`default-src 'none';style-src 'unsafe-inline';script-src 'sha256-${hash}' 'self';img-src 'self' data: blob:;font-src data:;media-src blob:;worker-src 'self';connect-src 'self';manifest-src 'self';base-uri 'none';form-action 'none';`;
 const head=[
  '<meta name="description" content="Track expiry dates for food, cosmetics, medicine and household products. Private and offline: your shelf stays on your device.">',
  '<meta name="theme-color" content="#ffffff">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Shelfday">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="format-detection" content="telephone=no">',
  '<link rel="manifest" href="/manifest.webmanifest">',
  '<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">',
  '<link rel="icon" href="/icons/favicon-32.png" sizes="32x32" type="image/png">',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">'
 ].join('\n');
 let html=output.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/,`<meta http-equiv="Content-Security-Policy" content="${csp}">`);
 if(!html.includes(hash))throw Error('CSP was not applied');
 html=html.replace('<link rel="icon" href="data:,">',head);
 if(!html.includes('rel="manifest"'))throw Error('Web head was not applied');
 fs.writeFileSync(out+'/index.html',html);
 const build=crypto.createHash('sha256').update(html).digest('hex').slice(0,10);
 fs.writeFileSync(out+'/sw.js',require('./strip-types')(fs.readFileSync('sw.ts','utf8')).replace('__VERSION__',version+'-'+build).replace('__OCR__',ocrVersion));
 fs.writeFileSync(out+'/manifest.webmanifest',JSON.stringify({
  id:'/',name:'Shelfday',short_name:'Shelfday',
  description:'Private, offline expiry tracker for food, cosmetics, medicine and household products.',
  lang:'en',dir:'ltr',start_url:'/',shortcuts:[{name:'Use first',url:'/#first'},{name:'Shopping list',url:'/#shopping'},{name:'Scan receipt',url:'/#receipt'}],scope:'/',display:'standalone',orientation:'any',
  background_color:'#ffffff',theme_color:'#ffffff',categories:['productivity','lifestyle','utilities'],
  icons:[
   {src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
   {src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
   {src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
  ]
 },null,1));
 fs.writeFileSync(out+'/robots.txt','User-agent: *\nAllow: /\n');
 fs.writeFileSync(out+'/version.json',JSON.stringify({version,build}));
 const size=d=>fs.readdirSync(d,{withFileTypes:true}).reduce((n,e)=>n+(e.isDirectory()?size(path.join(d,e.name)):fs.statSync(path.join(d,e.name)).size),0);
 console.log(`Website ${version} (${build}) written to dist/ · ${(size(out)/1048576).toFixed(1)} MB`)
};
