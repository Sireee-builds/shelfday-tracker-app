const fs=require('fs'),{Resvg}=require('@resvg/resvg-js'),ico=require('png-to-ico');
const text=name=>fs.readFileSync(name,'utf8');
// App code is TypeScript. Types are erased with Node's built-in stripper; `npm run typecheck` checks them.
const code=name=>require('./strip-types')(text(name));
const catalog={};
for(const line of text('languages.txt').trim().split(/\r?\n/)){
 const [key,...values]=line.split('|');
 if(Object.hasOwn(catalog,key)||values.length!==5||values.some(s=>!s.trim()))throw Error('Check translations for '+key);
 catalog[key]=values;
}
const stamp=text('mark.svg');
const iconSets=require('./packs');
const font=fs.readFileSync('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2').toString('base64');
const notices=require('./notices');
const brandBitmap=new Resvg(stamp,{fitTo:{mode:'width',value:150}}).render().asPng().toString('base64');
const web=process.argv[2]==='web';
let js=text('node_modules/@zxing/library/umd/index.min.js').split('//# sourceMappingURL')[0]+'\n;'+text('node_modules/pdf-lib/dist/pdf-lib.min.js').split('//# sourceMappingURL=')[0]+'\n;'+(web?'const webBuild=1;':'')+'const catalog='+JSON.stringify(catalog)+',brandBitmap='+JSON.stringify(brandBitmap)+',iconSets='+JSON.stringify(iconSets)+',licenses='+JSON.stringify(web?[...notices,...notices.web]:notices)+';\n'+['language.ts','art.ts','drawings.ts','dates.ts','data.ts','app.ts','controls.ts','motion.ts','report.ts','restore.ts','restock.ts','alerts.ts','insights.ts','categories.ts','pantry.ts','scan.ts'].map(code).join('\n;\n');
const check=process.argv[2]==='check';
if(web)js+='\n;\n'+code('web.ts');
if(check)js+='\n;const testImage="'+fs.readFileSync('label.png').toString('base64')+'";\n'+text('host-test.js');
const output=text('index.html').replaceAll('MARK_SVG',()=>stamp).replace('/*CSS*/',()=>text('node_modules/bootstrap/dist/css/bootstrap-utilities.min.css').split('/*# sourceMappingURL')[0]+text('style.css').replace('FONT_DATA',font)+text('polish.css')+text('refine.css')+text('shelf.css')+text('insights.css')+text('categories.css')+text('scanner.css')+text('responsive.css')+text('orchard.css').replace('MANROPE',fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64'))).replace('/*SCRIPT*/',()=>js.replace(/<\/script/gi,'<\\/script'));
const png=(source,width)=>new Resvg(source,{fitTo:{mode:'width',value:width}}).render().asPng();
if(web){require('./web-build')({output,stamp,png,version:require('./package.json').version});return}
fs.mkdirSync('www',{recursive:true});
if(!check)fs.writeFileSync('www/index.html',output);
fs.writeFileSync('app.html',output);
if(process.argv[2]!=='quick')ico([16,32,48,64,128,256].map(w=>png(stamp,w))).then(data=>fs.writeFileSync('shelf.ico',data));
if(process.argv[2]==='mobile'){
 const dir='android/app/src/main/res/',ios='ios/App/App/Assets.xcassets/';
 const canvas=(color,size,ratio)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/><g transform="translate(${(100-ratio)/2} ${(100-ratio)/2}) scale(${ratio/48})">${stamp.slice(stamp.indexOf('>')+1,-1).split('</svg>')[0]}</g></svg>`;
 const bg='#106353';
 const splash=png(canvas('#ffffff',0,15),1540);
 fs.writeFileSync(ios+'AppIcon.appiconset/AppIcon-512@2x.png',png(canvas(bg,0,96),1024));
 for(const f of fs.readdirSync(ios+'Splash.imageset'))if(f.endsWith('.png'))fs.writeFileSync(ios+'Splash.imageset/'+f,splash);
 for(const dirName of fs.readdirSync(dir)){
  if(dirName.startsWith('drawable')&&fs.existsSync(dir+dirName+'/splash.png'))fs.writeFileSync(dir+dirName+'/splash.png',png(canvas('none',0,48),288));
 }
 for(const [density,scale] of Object.entries({'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4})){
  const base=dir+'mipmap-'+density+'/ic_launcher';
  for(const suffix of ['','_round'])fs.writeFileSync(base+suffix+'.png',png(stamp,48*scale));
  fs.writeFileSync(base+'_foreground.png',png(canvas('none',0,61),108*scale))
 }
}

