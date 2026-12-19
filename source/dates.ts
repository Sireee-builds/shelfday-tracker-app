'use strict';
/** A date or opening period read from label text, for the user to confirm. */
interface ScanCandidate{iso?:string;months?:number;kind:string;source:string;label?:string;warn?:boolean}
type DatePart=number|string;
const pad=(n:number|string)=>String(n).padStart(2,'0');
function today():string{
 const dt=new Date();
 return [dt.getFullYear(),pad(dt.getMonth()+1),pad(dt.getDate())].join('-')
}
function daysIn(y:DatePart,m:DatePart):number{return new Date(Date.UTC(+y,+m,0)).getUTCDate()}
/** Builds YYYY-MM-DD from parts, or '' if the date does not exist. */
function ymd(y:DatePart,m:DatePart,d:DatePart):string{
 if(!Number.isInteger(+y)||+y<1000||+y>9999||!Number.isInteger(+m)||+m<1||+m>12||!Number.isInteger(+d)||+d<1||+d>daysIn(y,m))return '';
 return [+y,pad(+m),pad(+d)].join('-')
}
function validDate(date:unknown):date is string{return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&ymd(...(date.split('-') as [string,string,string]))===date}
/** Adds calendar months, clamping to the last day of the target month. */
function after(date:unknown,months:number):string{
 if(!validDate(date)||!Number.isInteger(months)||months<1||months>600)return '';
 const [y,m,d]=date.split('-').map(Number),i=m+months-1,yy=y+Math.floor(i/12),mm=i%12+1;
 return ymd(yy,mm,Math.min(d,daysIn(yy,mm)))
}
/** The opening limit and the earlier of the printed and opening dates. */
function dates(p:Pick<Product,'opened'|'months'|'printed'>):{opened:string,due:string}{
 const opened=after(p.opened,p.months);
 return {opened,due:[p.printed,opened].filter(Boolean).sort()[0]||''}
}
function delta(iso:string,now=today()):number{return (Date.parse(iso)-Date.parse(now))/86400000}
const pretty=(iso:string,opts:Intl.DateTimeFormatOptions={day:'numeric',month:'short',year:'numeric'}):string=>new Date(iso+'T00:00:00Z').toLocaleDateString(typeof locale==='function'?locale():'en-GB',{...opts,timeZone:'UTC'});
/** Finds printed dates and opening periods in OCR text. */
// Letters that OCR commonly reads in place of digits, corrected only inside numbers such as 12/O5/2O27.
const digitLike:Record<string,string>={O:'0',Q:'0',D:'0',I:'1',L:'1','|':'1','!':'1',S:'5',Z:'2',B:'8',G:'6'};
function ocrFixes(line:string){
 for(let k=0;k<2;k++)line=line.replace(/(\d[.\/-]?)([OQDILSZBG|!])(?=[.\/-]?\d)/g,(_,a:string,ch:string)=>a+digitLike[ch]);
 line=line.replace(/(^|[^A-Z0-9])([OIL|])(?=\d[.\/-]?\d)/g,(_,a:string,ch:string)=>a+digitLike[ch]);
 // "EXP 05 2027": a month and year separated only by a space, directly after an expiry label.
 return line.replace(/((?:EXP(?:IRY|IRES)?|BBE?|BEST BEFORE(?: END)?|USE BY)[^0-9]{0,12}?)\b(\d{1,2}) (\d{4}|\d{2})\b(?![ .\/-]?\d)/,'$1$2/$3')
}
function scanDates(text:string):ScanCandidate[]{
 const names=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
 const year=(v:string)=>v.length===2?2000+Number(v):Number(v);
 const numeric=/(?:\d{4}[-./\s]\d{1,2}[-./\s]\d{1,2}|\d{1,2}[-./\s]\d{1,2}[-./\s](?:\d{4}|\d{2})|\d{4}[-./]\d{1,2}|\d{1,2}[-./](?:\d{4}|\d{2})|\d{8})/.source;
 const word='(?:'+names.join('|')+')[A-Z]*';
 const named=/(?:\d{1,2}[- ./]?WORD[- ./]?(?:\d{4}|\d{2})|WORD[- ./]?\d{1,2}[- ./](?:\d{4}|\d{2})|WORD[- ./]?(?:\d{4}|\d{2}))/.source.replaceAll('WORD',word);
 const matchDate=new RegExp('('+named+'|'+numeric+')(?![0-9])','g');
 const results:ScanCandidate[]=[];
 for(const raw of text.split(/\r?\n/).slice(0,100)){
  const line=ocrFixes(raw.toUpperCase().replace(/[,，]/g,' ').replace(/[‐‑‒–—]/g,'-').replace(/\s*([.\/-])\s*/g,'$1').replace(/\s+/g,' ').trim());
  for(const found of line.matchAll(matchDate)){
   if(found.index && /\d/.test(line[found.index-1]))continue;
   const token=found[0], parts=token.match(/[A-Z]+|\d+/g)!;
   const candidates:{iso:string,kind:string}[]=[];
   function add(iso:string,kind=''){if(iso&&!candidates.some(x=>x.iso===iso)) candidates.push({iso,kind})}
   function month(y:DatePart,m:DatePart){add(ymd(y,m,daysIn(y,m)),'Last day of month')}
   function both(a:string,b:string,y:string){
    add(ymd(year(y),b,a),'Day first');
    add(ymd(year(y),a,b),'Month first')
   }
   const [a,b,c]=parts;
   if(parts.length===3){
    if(/^[A-Z]/.test(a))add(ymd(year(c),names.indexOf(a.slice(0,3))+1,b));
    else if(/^[A-Z]/.test(b))add(ymd(year(c),names.indexOf(b.slice(0,3))+1,a));
    else if(a.length===4)add(ymd(a,b,c));
    else both(a,b,c)
   }else if(parts.length===2){
    if(/^[A-Z]/.test(a))month(year(b),names.indexOf(a.slice(0,3))+1);
    else if(a.length===4)month(a,b);
    else month(year(b),a)
   }else if(a.length===8){
    if(+a.slice(0,4)>=1900&&+a.slice(0,4)<2200)add(ymd(a.slice(0,4),a.slice(4,6),a.slice(6)));
    if(+a.slice(4)>=1900&&+a.slice(4)<2200)both(a.slice(0,2),a.slice(2,4),a.slice(4))
   }
   const label=line.slice(0,found.index).match(/(MFG|MFD|MANUFACTURED|PROD(?:UCED)?|PACKED|EXP(?:IRY|IRES|IRATION)?|BBE?|BEST BEFORE|USE BY|SELL BY)[^0-9]*$/)?.[1]||'';
   const warn=/^(MF|MAN|PROD|PACK)/.test(label);
   for(const candidate of candidates){
    if(candidates.length===1&&candidate.kind.endsWith('first'))candidate.kind='';
    results.push({...candidate,source:raw.trim().slice(0,100),label,warn})
   }
  }
  for(const m of line.matchAll(/\b([1-9]\d?)\s*M(?:ONTHS?)?\b/g))results.push({months:+m[1],source:raw.trim().slice(0,100),kind:'After opening'})
 }
 return results.sort((a,b)=>Number(!!a.warn)-Number(!!b.warn)).slice(0,28)
}
if(typeof module!=='undefined')module.exports={daysIn,ymd,validDate,after,dates,delta,scanDates};

