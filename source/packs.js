const fs=require('fs');
const map={'chart-column':'chart-bar',bell:'bell','shopping-cart':'shopping-cart','clipboard-list':'clipboard-text','shopping-bag':'shopping-bag','share-2':'share-network','file-text':'file-pdf','clock':'clock-countdown','map-pin':'map-pin',
 'layout-grid':'squares-four','calendar-days':'calendar-dots',archive:'archive','archive-restore':'box-arrow-up',eye:'eye','hard-drive':'hard-drive',search:'magnifying-glass','arrow-down-wide-narrow':'sort-ascending',settings:'gear-six','scan-line':'scan',plus:'plus',camera:'camera',download:'download-simple',upload:'upload-simple',image:'image',x:'x','trash-2':'trash','chevron-right':'caret-right','chevron-left':'caret-left','circle-check':'check-circle','lock-keyhole':'lock-key','list-filter':'funnel-simple',
 'chevron-down':'caret-down','check':'check',pencil:'pencil-simple',palette:'palette','shield-check':'shield-check','scroll-text':'file-text',tags:'tag',sun:'sun',moon:'moon',copy:'copy',minus:'minus','layout-list':'rows','sliders-horizontal':'sliders-horizontal','grid-2x2':'grid-four','shopping-basket':'basket',house:'house-line','calendar-heart':'calendar-heart','calendar-check':'calendar-check',folder:'folder-simple',layers:'stack',wrench:'wrench','circle-plus':'plus-circle','arrow-up-down':'arrows-down-up','info':'info','package':'package','arrow-left':'arrow-left','list':'list-bullets',flashlight:'flashlight'
};
function load(style,key){
 const line=style==='line'; if((style==='duotone'||style==='fill')&&['plus','minus','check','x','chevron-right','chevron-left','chevron-down','scan-line','arrow-up-down','list-filter'].includes(key))style='regular';
 const path=line?'lucide-static/icons/'+key:'@phosphor-icons/core/assets/'+style+'/'+map[key]+(style==='regular'?'':'-'+style);
 return fs.readFileSync('node_modules/'+path+'.svg','utf8').replace(/^[\s\S]*?<svg/,'<svg').replace(/class="[^"]+"/,'').replace('<svg','<svg aria-hidden="true" class="i"').trim()
}
module.exports=['line','duotone','bold','fill'].map(style=>Object.fromEntries(Object.keys(map).map(k=>[k,load(style,k)])));


