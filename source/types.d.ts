// Globals injected by bundle.js ahead of the app code, and host objects provided by each platform.
declare const catalog:Record<string,string[]>;
declare const brandBitmap:string;
declare const iconSets:Record<string,Record<string,string>>;
declare const licenses:{name:string,version:string,kind:string,body:string}[];
declare const webBuild:number|undefined;
declare const PDFLib:any;
declare const Tesseract:any;
declare var module:any;
interface Window{Capacitor?:any;chrome?:{webview?:any};Tesseract?:any;PDFLib?:any;shelfdayUpdate?:boolean}
interface Navigator{standalone?:boolean}
// Every id passed to $() exists in index.html (the UI tests open every screen), so $ returns a
// non-null element typed as the union of the form, media and dialog controls the app uses.
// `value` accepts numbers too: the app assigns counts and years, which the DOM converts to strings.
interface Field extends HTMLInputElement,HTMLDialogElement,HTMLCanvasElement,HTMLSelectElement,HTMLVideoElement,HTMLFormElement{value:any}

// Shelfday data model: the version 4 inventory format saved on every platform and in full backups.
type Outcome=''|'finished'|'discarded';
interface Category{name:string;id:string;art:number}
interface Product{
 barcode?:string;batch?:string;photo?:string;
 id:string;name:string;
 /** Index into Shelf.categories. */
 category:number;
 /** Printed expiry date (YYYY-MM-DD) or ''. */
 printed:string;
 /** Opening date (YYYY-MM-DD) or '' when no opening period is tracked. */
 opened:string;
 /** Months the product lasts after opening; 0 when unused. */
 months:number;
 notes:string;location:string;archived:boolean;quantity:number;
 /** Reminder lead time in days, -1 for the shelf default, -2 for off. */
 remind:number;
 outcome:Outcome;
 /** Archive date (YYYY-MM-DD) or '' when undated. */
 archivedOn:string
}
interface Purchase{id:string;name:string;category:number;quantity:number;location:string;checked:boolean}
interface Look{language:string;motion:boolean;theme:number;mode:number;pack:number;shape:number;layout:number;symbols:number[]}
interface Alerts{enabled:boolean;time:string;hideNames:boolean}
interface Shelf{version:number;shopping:Purchase[];alerts:Alerts;days:number;products:Product[];categories:Category[];look:Look}

// Selectors in this app target known markup; optional lookups already use `?.`. Typing results
// like $() keeps property checks without a cast at each of the ~150 call sites.
interface ParentNode{querySelector(selectors:string):Field;querySelectorAll(selectors:string):NodeListOf<Field>}
// The DOM converts attribute values to strings; the app passes booleans and numbers for aria and data attributes.
interface Element{setAttribute(qualifiedName:string,value:string|number|boolean):void}
