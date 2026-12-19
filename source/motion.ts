const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
let animations=new WeakMap<Element,Animation>();
function motionOn(){return !prefersStill.matches&&state.look.motion!==false}
function motionSettings(){
 const on=motionOn();document.documentElement.dataset.motion=on?'on':'off';
 $('animationSetting').setAttribute('aria-checked',on);$('animationSetting').disabled=prefersStill.matches;
 $('motionText').textContent=prefersStill.matches?tr('Reduced motion is on in your device settings.'):tr('Animate navigation, filters and calendar changes.')
}
function tween(el:Element|null|undefined,x=0,y=8,duration=245,alpha=.22){
 if(!el||!motionOn()||!el.animate)return;
 animations.get(el)?.cancel();
 const animation=el.animate([{opacity:alpha,transform:`translate3d(${x}px,${y}px,0)`},{opacity:1,transform:'translate3d(0,0,0)'}],{duration,easing:'cubic-bezier(.19,.75,.22,1)'});
 animations.set(el,animation)
}
function moveScreen(){
 const main=document.querySelector('main');
 main.scrollTop=0;
 tween($('title'),0,6,225);
 tween($('content'),0,11,295,.12);
 tween(document.querySelector('#groups .active .stamp,#mainnav .active .i'),0,3,210,.55)
}
function moveMonth(dir:number){tween(document.querySelector('.grid'),Math.sign(dir)*14,0,270,.17);tween(document.querySelector('.agenda'),0,7,255)}
$('animationSetting').onclick=()=>changeLook('motion',!motionOn());
prefersStill.addEventListener?.('change',motionSettings);
function chooseMonth(value:string,date=''){
 const direction=value<month?-1:1;month=value;chosen=date;$('jumpPanel').close();calendar();moveMonth(direction);
 document.querySelector('main').scrollTop=0
}
function displayMonths(){
 const y=+$('yearPick').value,ok=Number.isInteger(y)&&y>=1000&&y<=9999;
 $('prevYear').disabled=!ok||y<=1000;$('nextYear').disabled=!ok||y>=9999;
 const active=state.products.filter(p=>!p.archived).map(p=>dates(p).due);
 $('monthList').innerHTML=Array.from({length:12},(_,i)=>{
  const m=y+'-'+pad(i+1),n=active.filter(d=>d.startsWith(m+'-')).length;
  return `<button data-month="${m}" ${pressed(month===m)} ${ok?'':'disabled'}>${pretty('2020-'+pad(i+1)+'-01',{month:'short'})}<small>${n?dueLabel(n):'–'}</small></button>`
 }).join('');
 const next=active.filter(d=>d>=now).sort()[0];
 $('nextDue').hidden=!next;
 if(next){$('nextDue').innerHTML=icon('calendar-check')+tr('Next expiry')+' · '+pretty(next)+'<span class="push">'+icon('chevron-right')+'</span>';$('nextDue').onclick=()=>chooseMonth(next.slice(0,7),next)}
}
function jumpMonth(){
 $('yearPick').value=month.slice(0,4);displayMonths();$('jumpPanel').showModal()
}
$('yearPick').oninput=displayMonths;
for(const [id,step] of [['prevYear',-1],['nextYear',1]] as const)$(id).onclick=()=>{
 $('yearPick').value=+$('yearPick').value+step;displayMonths();tween($('monthList'),step*7,0,205)
};
$('monthList').onclick=e=>{const b=(e.target as Element).closest<Field>('[data-month]');if(b&&!b.disabled)chooseMonth(b.dataset.month!)};
function renderNotices(){
 $('license').innerHTML='<p class="hint">Notices from the packages used by Shelfday. Expand a component to read its license.</p>'+licenses.map((l,i)=>`<details><summary><strong>${esc(l.name)}</strong> <small>${esc(l.version)}</small><span>${esc(l.kind)}</span></summary><pre>${esc(l.body)}</pre></details>`).join('')+'<p class="hint">The Android project also references the bundled Google ML Kit text recognition model. It is a separate Google SDK, subject to Google’s ML Kit terms. Windows OCR and Apple Vision are system services.</p>'
}

