const svg=(vb:string,s:string):string=>'<svg aria-hidden="true" viewBox="'+vb+'" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>';
function face(x:number,y:number,r=1){
 return '<g transform="translate('+x+' '+y+') scale('+r+')" fill="#34304c"><ellipse cx="-13" rx="2.7" ry="4.3"/><ellipse cx="13" rx="2.7" ry="4.3"/><path d="M-5 5Q0 12 5 5" stroke="#34304c" stroke-width="2.6" stroke-linecap="round" fill="none"/><g fill="#f98983" opacity=".71"><ellipse cx="-19" cy="6" rx="5" ry="2.7"/><ellipse cx="19" cy="6" rx="5" ry="2.7"/></g></g>'
}
function lineup(){
return svg("0 0 430 235",`
<g stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="215" cy="208" rx="176" ry="12" fill="#e8ece9"/>
 <path d="M59 204q-9-68-31-64-27 14 31 64M56 194q-12-88 17-89 24 0-17 89" fill="#95d6c7"/>
 <g transform="translate(63 38) rotate(-7 46 160)">
  <path d="M5 42 20 13h68l21 29v119q-1 5-5 5H10q-5 0-5-5Z" fill="#72a3ed"/>
  <rect x="20" y="2" width="68" height="14" rx="3" fill="#477ddf"/>
  <path d="M5 42 20 16h68L72 42Z" fill="#a8d4ff"/>
  <path d="m72 42 16-26 21 26Z" fill="#4170c7"/>
  <path d="M5 42h67v124H10q-5 0-5-5Z" fill="#e1f4ff"/>
  <path d="M5 42h67v23Q51 53 33 65 17 76 5 69Zm0 87q20-15 37-8t30-4v49H9q-4 0-4-6Z" fill="#82bcff"/>
  <path d="M38 72c-22 29 23 29 0 0" fill="#5596ef"/>
  <path d="M80 61v39m7-39v19m7-19v27" stroke="#5889dd" stroke-width="3"/>
  <ellipse cx="49" cy="28" rx="14" ry="7" fill="#f6fcff"/>
  ${face(39,99,1.06)}
 </g>
 <g transform="translate(265 3) rotate(10 38 200)">
  <path d="M0 17h90L80 162q-1 10-12 10H23q-11 0-12-10Z" fill="#8ddcc1"/>
  <path d="M69 15h21L80 162q-1 10-12 10H57Z" fill="#56c1a9"/>
  <rect y="7" width="91" height="12" fill="#45b6a3" rx="2"/>
  <path d="M14 32 17 69" stroke="#c9f5d8" stroke-width="6"/>
  <path d="M19 171h54v28a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4Z" fill="#25897f"/>
  <path d="M41 199v-5q0-4 4-4h9q4 0 4 4v5" stroke="#52b6a6" fill="none" stroke-width="3"/>
  <circle cx="45" cy="64" r="20" fill="#f7ffea"/>
  <path d="M45 75q-2-17 13-20 0 15-13 20m-1-6Q32 69 32 59q11 0 12 10" fill="#4cb09a"/>
  ${face(45,110)}
  <path d="M28 137h34m-30 8h24" stroke="#ecfff5" stroke-width="4"/>
 </g>
 <g transform="translate(152 43)">
  <rect x="41" y="14" width="39" height="41" rx="4" fill="#f6ae55"/>
  <rect x="50" y="24" width="8" height="18" rx="3" fill="#ffdf92"/>
  <rect x="26" y="1" width="69" height="30" rx="7" fill="#484885"/>
  <rect x="40" y="1" width="14" height="30" fill="#6566a6"/>
  <path d="M73 1h15q7 0 7 7v15q0 8-7 8H73Z" fill="#363762"/>
  <rect x="35" y="41" width="51" height="13" rx="5" fill="#e6993c"/>
  <rect y="50" width="121" height="115" rx="29" fill="#ff9d99"/>
  <rect x="7" y="56" width="107" height="100" rx="25" fill="#ffcebd"/>
  <path d="M7 100q28-9 57-1t50-1v34q0 24-24 24H31q-24 0-24-24Z" fill="#ffafa7"/>
  <path d="M15 83q1-15 17-18m6-1h3" stroke="#ffefe4" stroke-width="6" fill="none"/>
  <path d="m60 65 8 12-8 12-8-12Z" fill="#ff8176"/>
  ${face(60,112,1.42)}
  <path d="M44 140h32" stroke="#ffead6" stroke-width="4"/>
 </g>
 <g transform="translate(270 132)">
  <rect x="3" y="13" width="104" height="63" rx="16" fill="#b89af1"/>
  <path d="M80 24h27v36q0 16-16 16H73q13-7 7-52" fill="#a181e1"/>
  <rect width="110" height="24" rx="7" fill="#7e64c5"/>
  <path d="M9 7h37" stroke="#a890e9" stroke-width="4"/>
  <path d="M3 30h104v31H3Z" fill="#e7d7ff"/>
  ${face(53,44,.92)}
 </g>
 <g transform="translate(55 173) rotate(-10)">
  <path d="M2-20q-9-20-27-17Q-22-19 2-20m0 1q4-25 29-20Q26-19 2-19" fill="#39a881"/>
  <circle cy="5" r="32" fill="#ffbb4e"/>
  <path d="M-22-3q3-10 13-14" stroke="#ffe49a" stroke-width="5" fill="none"/>
  ${face(0,8,.77)}
 </g>
 <path d="M157 10q0 19 17 20-16 3-17 20-3-18-18-20 15-3 18-20M385 64q1 21 18 22-16 3-18 20-2-17-17-20 15-2 17-22" fill="#ffc44d"/>
 <path d="M42 69q1 13 11 14-10 2-11 14-2-12-12-14 11-2 12-14m356 79q1 13 11 14-10 2-11 14-2-12-12-14 11-2 12-14" fill="#b3aff8"/>
 <circle cx="227" cy="20" r="5" fill="#ffafa7"/><circle cx="377" cy="121" r="4" fill="#83dac1"/>
</g>`)}


