import {eventRows,safeWowURL} from './wow-data.js';
const $=id=>document.getElementById(id),tabs=[...document.querySelectorAll('[data-wow-edition]')];
const retailCharacter=$('wowCharacterContext').closest('article');
let edition='retail',data={},error='';
try{edition=localStorage.getItem('wow-edition')==='forever'?'forever':'retail';}catch{}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.wowEdition===edition));
 const snapshot=data[edition],forever=edition==='forever';
 $('wowEditionTitle').textContent=forever?'Today in WoW Forever':'Today in Retail';
 $('wowSource').href=forever?'https://www.wowhead.com/forever/events':'https://www.wowhead.com/today-in-wow';
 $('wowSource').textContent=forever?'Full Forever calendar ↗':'Full Today in WoW ↗';
 retailCharacter.hidden=forever;
 $('wowForeverCharacter').hidden=!forever;
 if(!forever)$('wowCharacterContext').textContent='Frear · US Grizzly Hills · Dwarf Paladin';
 $('wowEventNote').textContent=forever?'Forever calendar dates are separate from Retail. Exact realm reset and spawn timers are not published in this source; check the in-game calendar for start times.':'US region · countdowns use published schedules and your device clock. Actual maintenance and realm availability may vary.';
 if(!snapshot){$('wowEvents').replaceChildren();$('wowFeedState').textContent=error||'Loading event schedules…';return;}
 const stamp=Date.parse(snapshot.updated),stale=!Number.isFinite(stamp)||Date.now()-stamp>3*3600000;
 $('wowFeedState').textContent=`${stale?'Schedule may be out of date · ':''}Wowhead snapshot · ${Number.isFinite(stamp)?new Date(stamp).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'unknown update time'}${error?' · Refresh failed; showing saved schedule':''}`;
 const rows=eventRows(snapshot,edition);
 $('wowEvents').innerHTML=rows.length?rows.map(row=>`<a class="wow-event warcraft-story-frame ${row.active?'is-active':''}" href="${escape(safeWowURL(row.url,$('wowSource').href))}" target="_blank" rel="noopener noreferrer"><span class="warcraft-story-border" aria-hidden="true"></span><span class="wow-event-label">${escape(row.label)}</span><h4>${escape(row.name)}</h4><p>${escape(row.detail)}</p><span class="wow-event-link">Details ↗</span></a>`).join(''):'<p class="wow-empty">No current schedule is available in this snapshot. Open the full calendar for the latest events.</p>';
}
let gearRequest;
async function loadForeverGear(){
 if(gearRequest)return gearRequest;
 const gear=$('wowForeverGear'),status=$('wowForeverStatus');
 gearRequest=(async()=>{
  try{
   const response=await fetch('/wow/forever-character',{cache:'no-store'});
   if(!response.ok)throw Error();
   const character=await response.json();
   const savedAt=new Date(character.updated);
   if(!Number.isFinite(savedAt.getTime())||!character.gear.length)throw Error();
   const items=document.createDocumentFragment();
   for(const {slot,name} of character.gear){
    const label=document.createElement('dt'),item=document.createElement('dd');
    label.textContent=slot;item.textContent=name;
    items.append(label,item);
   }
   $('wowForeverContext').textContent=character.context;
   gear.replaceChildren(items);
   gear.hidden=false;
   status.textContent='Gear as of '+savedAt.toLocaleString([],{dateStyle:'medium',timeStyle:'short'})+' · Blizzard via thott.bot';
  }catch{
   if(gear.hidden)status.textContent='Character gear is unavailable. Use Refresh to try again.';
  }
 })();
 try{await gearRequest;}finally{gearRequest=null;}
}
async function load(){
 $('wowRefresh').disabled=true;error='';
 try{const response=await fetch('data/wow.json',{cache:'no-store'});if(!response.ok)throw Error();const next=await response.json();if(!next.retail&& !next.forever)throw Error();data=next;}
 catch{error='Event schedules are unavailable. Open the full calendar below.';}
 finally{$('wowRefresh').disabled=false;render();}
}
for(const tab of tabs)tab.addEventListener('click',()=>{
 edition=tab.dataset.wowEdition;
 try{localStorage.setItem('wow-edition',edition);}catch{}
 render();
 if(edition==='forever'&&$('wowForeverGear').hidden)loadForeverGear();
});
$('wowRefresh').addEventListener('click',()=>{
 load();
 if(edition==='forever')loadForeverGear();
});
$('frearPortrait').addEventListener('error',()=>{$('frearPortrait').hidden=true;$('wowPortraitFallback').hidden=false;});
const foreverPortrait=$('wowForeverPortrait');
const showForeverPortraitFallback=()=>{
 foreverPortrait.hidden=true;
 $('wowForeverPortraitFallback').hidden=false;
};
foreverPortrait.addEventListener('error',showForeverPortraitFallback);
if(foreverPortrait.complete&&!foreverPortrait.naturalWidth)showForeverPortraitFallback();
render();load();setInterval(render,30000);
if(edition==='forever')loadForeverGear();
