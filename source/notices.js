// Use the artifacts that were actually installed. Missing licenses fail the build.
const fs=require('fs'),lock=require('./package-lock.json').packages;
const read=f=>{const s=fs.readFileSync(f,'utf8').trim();if(s.length<150)throw Error('Missing notice: '+f);return s};
function dep(name,kind,filename='LICENSE',more=''){
 const key='node_modules/'+name,meta=lock[key],pkg=JSON.parse(fs.readFileSync(key+'/package.json','utf8'));
 if(!meta||meta.version!==pkg.version)throw Error('Run npm ci before building. Check '+name);
 const body=read(key+'/'+filename)+more;
 if(name.startsWith('@capacitor/')&&(pkg.license!==kind||meta.license!==kind||!body.includes('Permission is hereby granted')))
  throw Error('Review license metadata and text for '+name);
 return {name:pkg.name,version:pkg.version,kind,body}
}
const deflate=read('node_modules/pako/lib/zlib/deflate.js').split('var utils')[0].replace(/^'use strict';/,'').trim();
if(!deflate.includes('Jean-loup'))throw Error('Recheck the zlib notice.');
const bundled=[
 dep('lucide-static','ISC + Feather MIT'),
 dep('@phosphor-icons/core','MIT'),
 dep('@zxing/library','Apache-2.0'),dep('bootstrap','MIT'),dep('@fontsource-variable/manrope','SIL OFL 1.1'),
 dep('@fontsource-variable/plus-jakarta-sans','SIL OFL 1.1'),
 dep('pdf-lib','MIT','LICENSE.md'),
 dep('@pdf-lib/standard-fonts','MIT','LICENSE.md'),
 dep('@pdf-lib/upng','MIT'),
 dep('pako','MIT + zlib','LICENSE','\n\n'+deflate),
 dep('pdf-lib/node_modules/tslib','0BSD','LICENSE.txt'),
 ...['core','android','ios','app','local-notifications','share'].map(s=>dep('@capacitor/'+s,'MIT')),
 {name:'Microsoft WebView2 SDK',version:'1.0.2903.40',kind:'BSD 3-Clause + notices',body:read('third-party/WebView2-LICENSE.txt')+'\n\n'+read('third-party/WebView2-NOTICE.txt')}
];
const fragment=read('node_modules/pdf-lib/dist/pdf-lib.js');
if(fragment.includes('base64-arraybuffer')){
 bundled.push({name:'base64-arraybuffer & PDFKit',version:'pdf-lib excerpts',kind:'MIT',body:'base64-arraybuffer\nCopyright (c) 2012 Niklas von Hertzen\n\nPDFKit\nCopyright (c) 2014 Devon Govett\n\n'+bundled[3].body.slice(bundled[3].body.indexOf('Permission is hereby granted'))})
}
// Components shipped only with the website build (node bundle.js web).
bundled.web=[dep('zxing-wasm','MIT'),
 dep('tesseract.js','Apache-2.0','LICENSE.md'),
 dep('tesseract.js-core','Apache-2.0'),
 dep('wasm-feature-detect','Apache-2.0'),
 dep('idb-keyval','Apache-2.0','LICENCE'),
 dep('regenerator-runtime','MIT'),
 dep('zlibjs','MIT'),
 dep('bmp-js','MIT'),
 dep('is-url','MIT','LICENSE-MIT'),
 {name:'English OCR model, buffer, ieee754',version:'tessdata 4.0.0_best_int',kind:'Apache-2.0, MIT, BSD-3-Clause',body:read('third-party/web-ocr-NOTICE.txt')}
];
module.exports=bundled;

