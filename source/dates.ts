'use strict';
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
if(typeof module!=='undefined')module.exports={daysIn,ymd,validDate,after,dates,delta};
