const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),pw=require('playwright');
const evidence='output/playwright';
fs.mkdirSync(evidence,{recursive:true});
async function session(engine,fn){
 const html=fs.readFileSync('www/index.html');
 const server=http.createServer((req,res)=>{
  if(req.url!=='/'){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  const opts={};
  if(engine!=='chromium'&&process.env.SHELFDAY_PW_BROWSERS){
   const dir=process.env.SHELFDAY_PW_BROWSERS;
   const sub=fs.readdirSync(dir).find(n=>n.startsWith(engine+'-'));
   opts.executablePath=path.join(dir,sub,engine==='webkit'?'Playwright.exe':'firefox/firefox.exe')
  }
  browser=await pw[engine].launch(opts);
  await fn(browser,'http://127.0.0.1:'+server.address().port+'/')
 }finally{if(browser)await browser.close();server.close()}
}
function watch(p,url,issues){
 p.setDefaultTimeout(15000);
 p.setDefaultNavigationTimeout(45000);
 p.on('pageerror',e=>{issues.push('JS '+e.message);console.error('JS',e.message)});
 p.on('console',m=>{if(m.type()==='error')issues.push('console '+m.text().slice(0,180))});
 p.on('request',r=>{if(r.url().startsWith('http')&&r.url()!==url)issues.push('external request')})
}
module.exports={session,evidence,watch};
if(require.main===module){
 const html=fs.readFileSync('www/index.html');
 const server=http.createServer((req,res)=>{if(req.url!=='/'){res.writeHead(404);return res.end()}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
 setTimeout(()=>server.close(),180000)
}
