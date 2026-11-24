import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.17.0/dist/maplibre-gl.mjs';
import {loadPlacesUiKit,validGoogleSelection} from '/assets/google-places-uikit.mjs';

const $=id=>document.getElementById(id);
const REGIONS={bacharach:{lat:50.057556,lng:7.7705002,radius:1500,name:'Bacharach'},'st-goar-rheinfels':{lat:50.1543,lng:7.7046,radius:1700,name:'St. Goar'}};
const CATEGORIES={highlights:{types:['tourist_attraction','museum','restaurant','cafe','lodging','parking','train_station','park'],color:'#07545b'},attractions:{types:['tourist_attraction','museum'],color:'#86583B'},food:{types:['restaurant','cafe'],color:'#9A591B'},toilets:{types:['public_bathroom'],color:'#245CA5'},parking:{types:['parking'],color:'#6755A5'},transport:{types:['train_station','bus_station','transit_station'],color:'#176B83'},outdoors:{types:['park'],color:'#22704A'},hotels:{types:['lodging'],color:'#435e92'}};
const WORDS={
en:['Find places and check wheelchair accessibility','Choose an area','Find a specific place','Search','Explore places','Wheelchair accessibility','Back to places','Directions','Street View','Satellite','Loading places…','No places found in this area.','Google could not load this request. Try again later.','Missing information does not mean inaccessible. Check the route and entrance.','Attractions','Food','Toilets','Parking','Transport','Outdoors','Hotels','Reset view','Google API usage','Usage information','Estimated application queries, not Google billing. Resets monthly.','Google API key is not configured.','Monthly query limit reached.','Loading accessibility details…','Google reports only the information it has.','Numbered places: Google Maps · Background: OpenFreeMap'],
de:['Orte finden und Barrierefreiheit prüfen','Gebiet auswählen','Ort suchen','Suchen','Orte entdecken','Rollstuhlzugänglichkeit','Zurück zu Orten','Route','Street View','Satellit','Orte werden geladen…','Keine Orte in diesem Gebiet gefunden.','Google konnte die Anfrage nicht laden. Bitte später erneut versuchen.','Fehlende Angaben bedeuten nicht, dass ein Ort unzugänglich ist. Prüfen Sie Weg und Eingang.','Sehenswürdigkeiten','Essen','Toiletten','Parken','Verkehr','Natur','Hotels','Ansicht zurücksetzen','Google-API-Nutzung','Nutzungsinformationen','Geschätzte App-Anfragen, keine Google-Abrechnung. Monatliche Rücksetzung.','Google-API-Schlüssel fehlt.','Monatliches Anfragelimit erreicht.','Barrierefreiheit wird geladen…','Google zeigt nur verfügbare Angaben.','Nummerierte Orte: Google Maps · Hintergrund: OpenFreeMap'],
el:['Βρείτε προσβάσιμους χώρους','Επιλέξτε περιοχή','Αναζήτηση τοποθεσίας','Αναζήτηση','Εξερεύνηση','Προσβασιμότητα με αμαξίδιο','Επιστροφή','Οδηγίες','Street View','Δορυφόρος','Φόρτωση…','Δεν βρέθηκαν χώροι.','Η Google δεν μπόρεσε να φορτώσει τα στοιχεία.','Η απουσία στοιχείων δεν σημαίνει μη προσβασιμότητα.','Αξιοθέατα','Φαγητό','Τουαλέτες','Στάθμευση','Μεταφορές','Φύση','Ξενοδοχεία'],
sq:['Gjeni vende të aksesueshme','Zgjidhni zonën','Kërkoni vendin','Kërko','Eksploro vendet','Qasje me karrocë','Kthehu','Udhëzime','Street View','Satelit','Duke ngarkuar…','Nuk u gjetën vende.','Google nuk mundi të ngarkojë të dhënat.','Mungesa e të dhënave nuk do të thotë se vendi është i paarritshëm.','Atraksione','Ushqim','Tualete','Parkim','Transport','Natyrë','Hotele'],
it:['Trova luoghi accessibili','Scegli area','Cerca un luogo','Cerca','Esplora','Accessibilità in sedia a rotelle','Indietro','Indicazioni','Street View','Satellite','Caricamento…','Nessun luogo trovato.','Impossibile caricare i dati Google.','La mancanza di informazioni non indica inaccessibilità.','Attrazioni','Cibo','Bagni','Parcheggi','Trasporti','Natura','Hotel'],
es:['Encuentra lugares accesibles','Elige zona','Busca un lugar','Buscar','Explorar','Accesibilidad en silla de ruedas','Volver','Indicaciones','Street View','Satélite','Cargando…','No se encontraron lugares.','No se pudieron cargar los datos de Google.','La falta de datos no implica inaccesibilidad.','Atracciones','Comida','Baños','Aparcamiento','Transporte','Naturaleza','Hoteles'],
fr:['Trouvez des lieux accessibles','Choisir une zone','Rechercher un lieu','Rechercher','Explorer','Accessibilité en fauteuil roulant','Retour','Itinéraire','Street View','Satellite','Chargement…','Aucun lieu trouvé.','Impossible de charger les données Google.','L’absence de données ne signifie pas inaccessibilité.','Attractions','Restauration','Toilettes','Parking','Transport','Nature','Hôtels']};
let lastSearchKey=null;
let language='en',category='highlights',generation=0,detailGeneration=0,selected=null,searchWidget=null,detailWidget=null,markers=new Map(),searchBusy=false,detailBusy=false,placesReady=null;
const tr=i=>WORDS[language]?.[i]??WORDS.en[i];
const region=()=>REGIONS[$('region').value];
const coord=p=>{const l=p?.location;const lat=typeof l?.lat==='function'?l.lat():l?.lat;const lng=typeof l?.lng==='function'?l.lng():l?.lng;return Number.isFinite(lat)&&Number.isFinite(lng)?{lat,lng}:null;};
const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/bright',center:[region().lng,region().lat],zoom:15,pitch:0});
map.addControl(new maplibregl.NavigationControl(),'top-right');
function hideBasemapPois(){if(!map.isStyleLoaded())return;for(const l of map.getStyle().layers??[]){if(l.type==='symbol'&&(/poi/i.test(l.id)||/^pois?$/.test(l['source-layer']??''))&&map.getLayoutProperty(l.id,'visibility')!=='none')map.setLayoutProperty(l.id,'visibility','none');}}
map.on('load',()=>{hideBasemapPois();try{map.addSource('visitor-buildings',{type:'vector',url:'https://tiles.openfreemap.org/planet'});map.addLayer({id:'visitor-buildings',type:'fill-extrusion',source:'visitor-buildings','source-layer':'building',minzoom:15,layout:{visibility:'none'},paint:{'fill-extrusion-color':'#a7b3b7','fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.65}});}catch(e){console.warn('Optional 3D buildings unavailable',e);}});
function buildings(on){if(map.getLayer('visitor-buildings'))map.setLayoutProperty('visitor-buildings','visibility',on?'visible':'none');}
function reset(){buildings(false);map.jumpTo({center:[region().lng,region().lat],zoom:15,pitch:0,bearing:0});}
$('flat').onclick=()=>{buildings(false);map.easeTo({pitch:0,bearing:0});};$('tilt').onclick=()=>{buildings(true);map.easeTo({pitch:55,bearing:-20});};$('reset').onclick=()=>{closeDetails();reset();};
function element(tag,parent){const n=document.createElement(tag);if(parent)parent.append(n);return n;}
function usage(v){$('usage').textContent=v.used+'/'+v.limit;$('progress').max=Math.max(1,v.limit);$('progress').value=v.used;}
async function reserve(){const response=await fetch('/api/google-usage/reserve',{method:'POST',cache:'no-store'});if(response.status===429){usage(await response.json());throw Error(tr(26));}if(!response.ok)throw Error(tr(25));usage(await response.json());}
fetch('/api/google-usage',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(usage).catch(()=>{$('usage').textContent='Unavailable';});
async function ready(){if(!placesReady)placesReady=(async()=>{const r=await fetch('/api/google-places/config',{cache:'no-store'});if(!r.ok)throw Error(tr(25));const c=await r.json();if(!c.enabled)throw Error(tr(25));return loadPlacesUiKit(c.browser_key,language);})();try{return await placesReady;}catch(e){placesReady=null;throw e;}}
let clusterMarkers=[];
function clearClusters(){for(const marker of clusterMarkers)marker.remove();clusterMarkers=[];}
function clearMarkers(){clearClusters();for(const {marker} of markers.values())marker.remove();markers.clear();}
function closeDetails(){detailGeneration++;detailBusy=false;selected=null;detailWidget=null;$('detail-panel').hidden=true;$('results-heading').hidden=false;$('results').hidden=false;$('status').hidden=false;$('details').replaceChildren();$('imagery').replaceChildren();for(const {button} of markers.values())button.setAttribute('aria-pressed','false');refreshClusters();}
$('back').onclick=()=>{closeDetails();$('results-heading').scrollIntoView({block:'nearest'});};
function widgetLoad(widget,activate){return new Promise((resolve,reject)=>{let timer;const finish=(error)=>{clearTimeout(timer);widget.removeEventListener('gmp-load',loaded);widget.removeEventListener('gmp-error',failed);widget.removeEventListener('gmp-requesterror',failed);error?reject(error):resolve();};const loaded=()=>finish();const failed=()=>finish(Error(tr(12)));widget.addEventListener('gmp-load',loaded);widget.addEventListener('gmp-error',failed);widget.addEventListener('gmp-requesterror',failed);timer=setTimeout(()=>finish(Error(tr(12))),25000);try{activate();}catch(e){finish(e);}});}
function content(widget,tags){const config=element('gmp-place-content-config',widget);for(const tag of tags)element('gmp-place-'+tag,config);}
// Group only Google results already returned by the active query. No API calls on zoom.
function refreshClusters(){
  clearClusters();
  const groups=[];
  for(const [id,entry] of markers){
    entry.marker.setOffset([0,0]);
    entry.button.hidden=false;
    if(selected?.id===id)continue;
    const pixel=map.project([entry.point.lng,entry.point.lat]);
    let group=groups.find(g=>Math.hypot(g.pixel.x-pixel.x,g.pixel.y-pixel.y)<48);
    if(!group){group={pixel,items:[]};groups.push(group);}
    group.items.push(entry);
  }
  for(const group of groups){
    const items=group.items;
    if(items.length<2)continue;
    if(map.getZoom()>=19){
      // Spread coincident entrances at maximum useful zoom; each remains selectable.
      const radius=Math.max(30,items.length*7);
      items.forEach((entry,i)=>{const angle=2*Math.PI*i/items.length;entry.marker.setOffset([Math.cos(angle)*radius,Math.sin(angle)*radius]);});
      continue;
    }
    items.forEach(entry=>entry.button.hidden=true);
    const center=[items.reduce((sum,e)=>sum+e.point.lng,0)/items.length,items.reduce((sum,e)=>sum+e.point.lat,0)/items.length];
    const button=element('button');button.type='button';button.className='map-marker cluster-marker';button.textContent=String(items.length);
    button.setAttribute('aria-label',items.length+(language==='de'?' Orte, zum Vergrößern auswählen':' places, select to zoom in'));
    button.onclick=()=>{closeDetails();map.easeTo({center,zoom:Math.min(19,map.getZoom()+2),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:450});};
    clusterMarkers.push(new maplibregl.Marker({element:button}).setLngLat(center).addTo(map));
  }
}
map.on('moveend',refreshClusters);
function addMarkers(places){
  clearMarkers();
  for(const place of places){
    const id=validGoogleSelection(place),point=coord(place);
    if(!id||!point||markers.has(id))continue;
    const button=element('button');button.type='button';button.className='map-marker single-marker';
    button.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
    button.style.backgroundColor=CATEGORIES[category]?.color??'#07545b';
    button.setAttribute('aria-label',language==='de'?'Ortsdetails öffnen':'Open place details');
    button.setAttribute('aria-pressed','false');button.onclick=()=>openPlace(place);
    const marker=new maplibregl.Marker({element:button}).setLngLat([point.lng,point.lat]).addTo(map);
    markers.set(id,{marker,button,place,point});
  }
  refreshClusters();
}
async function search(text=''){
const searchKey=JSON.stringify([$('region').value,category,text.toLowerCase()]);
if(searchKey===lastSearchKey&&searchWidget&&!searchBusy)return;
lastSearchKey=searchKey;
const token=++generation;searchBusy=true;closeDetails();clearMarkers();$('results').replaceChildren();searchWidget=null;$('status').textContent=tr(10);$('search-button').disabled=true;
let widget=null;
try{await ready();if(token!==generation)return;await reserve();if(token!==generation)return;
const area=region();widget=element('gmp-place-search');widget.setAttribute('selectable','');widget.setAttribute('orientation','vertical');
const request=element(text?'gmp-place-text-search-request':'gmp-place-nearby-search-request',widget);
content(widget,['name','address','accessible-entrance-icon']);
widget.addEventListener('gmp-select',e=>{if(token===generation&&e.place)openPlace(e.place);});
await widgetLoad(widget,()=>{if(text){const d=area.radius/111320,dl=d/Math.cos(area.lat*Math.PI/180);request.locationRestriction={south:area.lat-d,north:area.lat+d,west:area.lng-dl,east:area.lng+dl};request.textQuery=text+' '+area.name+' Germany';}else{request.includedTypes=CATEGORIES[category].types;request.maxResultCount=20;request.locationRestriction={center:{lat:area.lat,lng:area.lng},radius:area.radius};}$('results').append(widget);});
if(token!==generation)return;searchWidget=widget;const places=Array.from(widget.places??[]);addMarkers(places);$('status').textContent=places.length?'':tr(11);
}catch(e){if(token===generation){lastSearchKey=null;widget?.remove();$('status').textContent=e.message||tr(12);}}
finally{if(token===generation){searchBusy=false;$('search-button').disabled=false;}}
}
async function openPlace(place){const id=validGoogleSelection(place),point=coord(place);if(!id||!point||searchBusy||!searchWidget)return;if(selected?.id===id&&(detailBusy||detailWidget))return;
closeDetails();const token=++detailGeneration;selected={id,point};detailBusy=true;$('detail-panel').hidden=false;$('results-heading').hidden=true;$('results').hidden=true;$('status').hidden=true;refreshClusters();$('detail-status').textContent=tr(27);$('directions').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(point.lat+','+point.lng)+'&destination_place_id='+encodeURIComponent(id);
for(const [key,{button}] of markers)button.setAttribute('aria-pressed',String(key===id));map.easeTo({center:[point.lng,point.lat],zoom:Math.max(18,map.getZoom()),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:500});$('content').scrollTop=0;$('detail-heading').focus({preventScroll:true});
let widget=null;
try{await reserve();if(token!==detailGeneration)return;
widget=element('gmp-place-details');const request=element('gmp-place-details-place-request',widget);content(widget,['name','address','accessible-entrance-icon','feature-list','attribution']);await widgetLoad(widget,()=>{request.place=id;$('details').append(widget);});
if(token!==detailGeneration)return;detailWidget=widget;$('detail-status').textContent=tr(28);
}catch(e){if(token===detailGeneration){widget?.remove();$('detail-status').textContent=e.message||tr(12);selected=null;}}
finally{if(token===detailGeneration)detailBusy=false;}
}
async function imagery(mode){const target=selected;if(!target)return;const holder=$('imagery');holder.replaceChildren();const p=target.point;const link=element('a',holder);link.className='action';link.target='_blank';link.rel='noopener noreferrer';link.textContent='Google Maps';link.href=mode==='streetview'?'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(p.lat+','+p.lng):'https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&center='+encodeURIComponent(p.lat+','+p.lng)+'&zoom=18';try{const r=await fetch('/api/google-embed/config',{cache:'no-store'});const c=await r.json();if(selected!==target||!link.isConnected||!c.enabled)return;const params=new URLSearchParams({key:c.browser_key,language});if(mode==='streetview'){params.set('location',p.lat+','+p.lng);}else{params.set('center',p.lat+','+p.lng);params.set('zoom','18');params.set('maptype','satellite');}const frame=element('iframe',holder);frame.title=mode==='streetview'?'Google Street View':'Google satellite';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allowFullscreen=true;frame.src='https://www.google.com/maps/embed/v1/'+(mode==='streetview'?'streetview':'view')+'?'+params;}catch{}}
$('street').onclick=()=>imagery('streetview');$('satellite').onclick=()=>imagery('satellite');
function translate(){document.documentElement.lang=language;const ids=['tagline','region-label','search-label','search-button','results-heading','detail-heading','back','directions','street','satellite'];ids.forEach((id,i)=>$(id).textContent=tr(i));$('caution').textContent=tr(13);$('reset').textContent=tr(21);$('usage-label').textContent=tr(22);$('usage-info').textContent=tr(23);$('usage-note').textContent=tr(24);$('map-note').textContent=language==='de'?'Zahlen zeigen Ortsgruppen. Einzelne Pins öffnen Ortsdetails. · Google Maps / OpenFreeMap':'Numbers group nearby places. Individual pins open details. · Google Maps / OpenFreeMap';$('categories').replaceChildren();Object.keys(CATEGORIES).forEach((key,i)=>{const b=element('button',$('categories'));b.type='button';b.textContent=key==='highlights'?({en:'Highlights',de:'Highlights',el:'Κύρια σημεία',sq:'Pikat kryesore',it:'In evidenza',es:'Destacados',fr:'À découvrir'}[language]??'Highlights'):tr(13+i);b.setAttribute('aria-pressed',String(key===category));b.onclick=()=>{if(key===category&&!$('query').value&&searchWidget)return;category=key;$('query').value='';translate();search();};});}
$('language').onchange=()=>{language=$('language').value;translate();};
$('region').onchange=()=>{reset();$('query').value='';search();};
$('search-form').onsubmit=e=>{e.preventDefault();const q=$('query').value.trim();if(!searchBusy)search(q);};
translate();search();
