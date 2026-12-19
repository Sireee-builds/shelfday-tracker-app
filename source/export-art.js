const fs=require('fs'),{Resvg}=require('@resvg/resvg-js');
const out='artwork';
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(f,'utf8'),strip=require('./strip-types');
const brand=read('mark.svg');
const write=(name,s)=>{fs.writeFileSync(out+'/'+name+'.svg',s);fs.writeFileSync(out+'/'+name+'.png',new Resvg(s,{fitTo:{mode:'width',value:name==='Shelfday'?1024:256}}).render().asPng())};
write('Shelfday',brand);
const context={};require('node:vm').runInNewContext(strip(read('art.ts'))+'\n'+strip(read('drawings.ts'))+'\nthis.art=stamps.map(([name],idx)=>[name,stampArt(idx)])',context);
context.art.forEach(([name,s])=>write(name.replaceAll(' & ','-').replaceAll(' ','-').toLowerCase(),s));
