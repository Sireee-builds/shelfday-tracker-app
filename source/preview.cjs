const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'dist')
http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 const file=path.join(root,p==='/'?'index.html':p)
 if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm'})[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(49327,'127.0.0.1',()=>console.log('Shelfday http://127.0.0.1:49327'))
