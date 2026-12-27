importScripts('/ocr/zxing-reader.js');
ZXingWASM.prepareZXingModule({overrides:{locateFile:()=>'/ocr/zxing_reader.wasm'}});
self.onmessage=async({data})=>{
 try{
 const results=await ZXingWASM.readBarcodes(data,{formats:['EANUPC'],tryHarder:true,tryRotate:true,tryInvert:true});
 self.postMessage(results.find(x=>x.isValid!==false&&/^\d{8,14}$/.test(x.text))?.text||'')
 }catch{self.postMessage('')}
}
