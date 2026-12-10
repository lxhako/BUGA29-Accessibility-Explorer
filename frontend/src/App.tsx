import {useEffect,useMemo,useRef,useState} from 'react';
import {Map,Layers3,MapPin,Search,LocateFixed,RotateCcw,ArrowUpRight,Eye,Settings,Info,Type,Contrast,List,Check} from 'lucide-react';
import CastleMap from './CastleMap';
import WheelchairDetails,{wheelchairText} from './WheelchairDetails';
import AccessibilitySettings from './AccessibilitySettings';
import AccessProfiles from './AccessProfiles';
import {quickText,matchesSearch} from './quickAccess';
import {accessibilityText,readPreferences,type Preferences} from './accessibilityPreferences';
import SurveyViewer from './SurveyViewer';
import GoogleEvidence from './GoogleEvidence';
import {elevationSummary} from './analysis';
import {extraWords,placeLabel} from './extraWords';
import {words} from './interface';
import {markerUrl} from './markerIcons';
import {cadCategoryLabel,type CadCategory} from './cad';
import CadPanel from './CadPanel';
import CadDetails from './CadDetails';
import CadLegend from './CadLegend';
import GoogleSurveyMap from './GoogleSurveyMap';
import type {MapCamera} from './mapCamera';
import {anchor,visitorFeatures,visitorWords,distanceTotal,type Coordinate} from './visitor';
import {validateCad,maxCadBytes,cadAutoWords,cadUi,visibleCad,defaultCadView,presetView,presentedCad,zoomBand,simpleWords,type CadView,type CadMode,type CadSurvey,type CadAutoState,type CadFeature} from './cad';
import {get,regions,ratings,colors,type Place,type Layers,type Region,type Rating} from './types';
const initial:Layers={poi:true,boundary:false};
const button='inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-emerald-50 transition-colors';
const panel='rounded-2xl border border-slate-200 bg-white p-4';
const field='w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm';
const translations:Record<string,string[]>={en:['Explore','Map layers','Evidence','Burg Rheinfels','Search places','Potential barriers','Candidate paths','Not field verified'],de:['Erkunden','Kartenebenen','Nachweise','Burg Rheinfels','Orte suchen','Mögliche Barrieren','Potenzielle Wege','Nicht vor Ort geprüft'],el:['Εξερεύνηση','Επίπεδα','Τεκμήρια','Burg Rheinfels','Αναζήτηση','Πιθανά εμπόδια','Πιθανές διαδρομές','Χωρίς επιτόπιο έλεγχο'],sq:['Eksploro','Shtresat','Dëshmitë','Burg Rheinfels','Kërko vende','Pengesa të mundshme','Rrugë të mundshme','Pa verifikim në terren'],it:['Esplora','Livelli','Evidenze','Burg Rheinfels','Cerca luoghi','Possibili barriere','Percorsi candidati','Non verificato sul posto'],es:['Explorar','Capas','Evidencia','Burg Rheinfels','Buscar lugares','Posibles barreras','Rutas candidatas','Sin verificar in situ'],fr:['Explorer','Couches','Éléments probants','Burg Rheinfels','Rechercher','Obstacles potentiels','Parcours candidats','Non vérifié sur place']};
function distance(a:{lat:number;lon:number},b:Place){const r=Math.PI/180;const h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));}
export default function App(){
 const region:Region='st-goar-rheinfels';
 const [survey3D,setSurvey3D]=useState(false);
 const [searchAll,setSearchAll]=useState(''),[quickFilter,setQuickFilter]=useState('all'),[resultLimit,setResultLimit]=useState(12);
 const searchRef=useRef<HTMLInputElement>(null),detailRef=useRef<HTMLHeadingElement>(null);
 const sidebarRef=useRef<HTMLElement>(null);
 const [prefs,setPrefs]=useState<Preferences>(readPreferences),[settingsOpen,setSettingsOpen]=useState(false),[inspection,setInspection]=useState<Coordinate|null>(null);
 const wheelchair=true;
 const effectivePrefs=useMemo(()=>({...prefs,simple:prefs.simple||prefs.profiles.includes('cognitive'),motion:prefs.motion||prefs.profiles.includes('sensory')}),[prefs]);
 useEffect(()=>{try{localStorage.setItem('buga-accessibility-v1',JSON.stringify({...prefs,speech:false}));}catch{}},[prefs]);
 const [audience,setAudience]=useState<'visitor'|'research'>('visitor');
 const [places,setPlaces]=useState<Place[]>([]),[layers,setLayers]=useState(initial),[threeD,setThreeD]=useState(false),[focus,setFocus]=useState(0),[selected,setSelected]=useState<Place|null>(null),[tab,setTab]=useState<'layers'|'places'|'evidence'>('layers'),[query,setQuery]=useState(''),[rating,setRating]=useState('all'),[category,setCategory]=useState('all'),[osm,setOsm]=useState(true),[cloud,setCloud]=useState(true),[lang,setLang]=useState('en'),[status,setStatus]=useState('Loading community data…'),[mapError,setMapError]=useState(''),[nearby,setNearby]=useState<{lat:number;lon:number}|null>(null),[radius,setRadius]=useState(300),[locationStatus,setLocationStatus]=useState('');
 const [cad,setCad]=useState<CadSurvey|null>(null),[cadShow,setCadShow]=useState(false),[cadLayer,setCadLayer]=useState(''),[cadFocus,setCadFocus]=useState(0);
 const [cadView,setCadView]=useState<CadView>(defaultCadView),[cadSelected,setCadSelected]=useState<CadFeature|null>(null),[cadBand,setCadBand]=useState(zoomBand(17.2)),[cadLabelsOn,setCadLabelsOn]=useState(false),[cadLocate,setCadLocate]=useState(0);
 const [grouped,setGrouped]=useState(true),[opacity,setOpacity]=useState(85),[thickness,setThickness]=useState(1.5),[outlines,setOutlines]=useState(true),[measuring,setMeasuring]=useState(false),[measurePoints,setMeasurePoints]=useState<Coordinate[]>([]);
 const addMeasure=(p:Coordinate)=>setMeasurePoints(old=>old.length<100?[...old,p]:old);
 const [cadAuto,setCadAuto]=useState<CadAutoState>('loading'),[cadReload,setCadReload]=useState(0);
 const cadRequest=useRef<AbortController|null>(null);
 const [base,setBase]=useState<'street'|'google'>('street'),[googleKey,setGoogleKey]=useState(''),[googlePrompt,setGooglePrompt]=useState(false),[googleStatus,setGoogleStatus]=useState<'idle'|'loading'|'missing'|'error'>('idle');
 const camera=useRef<MapCamera|null>(null);
 const openGoogle=async()=>{
  setGooglePrompt(false);setGoogleStatus('loading');
  try{const c=await get<{enabled:boolean;browser_key:string|null}>('/api/google-map/config');if(!c.enabled||!c.browser_key){setGoogleStatus('missing');return;}setGoogleKey(c.browser_key);setThreeD(false);setMapError('');setBase('google');setGoogleStatus('idle');}
  catch{setGoogleStatus('error');}
 };
 const returnStreet=()=>{setBase('street');setGoogleStatus('idle');setMapError('');};
 const onCamera=(v:MapCamera)=>{camera.current=v;};

 const replaceCad=(value:CadSurvey|null)=>{cadRequest.current?.abort();setCadAuto('manual');setCad(value);setCadSelected(null);};
 useEffect(()=>{
  const controller=new AbortController();
  cadRequest.current=controller;
  setCadAuto('loading');
  const load=async()=>{
   try{
    const response=await fetch('/api/local-cad/rheinfels',{signal:controller.signal,cache:'no-store'});
    if(controller.signal.aborted)return;
    if(response.status===404||response.status===403){setCadAuto('missing');return;}
    if(!response.ok)throw Error('Local CAD unavailable');
    const blob=await response.blob();
    if(blob.size>maxCadBytes)throw Error('Local CAD too large');
    const survey=validateCad(JSON.parse(await blob.text()));
    if(controller.signal.aborted)return;
    setCad(survey);setCadSelected(null);setCadLayer('');setCadShow(true);setCadAuto('loaded');
   }catch{if(!controller.signal.aborted)setCadAuto('error');}
  };
  void load();
  return()=>controller.abort();
 },[cadReload]);
 const tr=translations[lang]??translations.en;
 const t=words(lang),ex=extraWords(lang),ww=wheelchairText(lang),aw=accessibilityText(lang),qw=quickText(lang);
 const elevation=useMemo(()=>elevationSummary(cad?.collection.features??[]),[cad]);
 const ratingText=(r:Rating)=>t[({yes:41,limited:42,no:43,unknown:37} as const)[r]];
 const cadNotice=cadAutoWords[lang]??cadAutoWords.en;
 const cadLabels=cadUi[lang]??cadUi.en;
 const simple=simpleWords[lang]??simpleWords.en;
 const filteredCad=useMemo(()=>visibleCad(cad,cadShow&&region==='st-goar-rheinfels',cadView.enabled,cadLayer),[cad,cadShow,region,cadView.enabled,cadLayer]);
 const visible=useMemo(()=>presentedCad(filteredCad,cadView,cadBand),[filteredCad,cadView,cadBand]);
 const display=useMemo(()=>visitorFeatures(visible,grouped&&audience==='visitor',cadBand),[visible,grouped,audience,cadBand]);
 const vw=visitorWords[lang]??visitorWords.en;
 const context=useMemo(()=>cad&&cadShow&&outlines&&region==='st-goar-rheinfels'&&cadView.mode==='accessibility'&&cadBand>0?cad.collection.features.filter(f=>f.properties.category==='structures'&&f.geometry.type==='LineString'&&!/verdeckte kanten/i.test(f.properties.layer)):[],[cad,cadShow,outlines,region,cadView.mode,cadBand]);
 const switchCadMode=(mode:Exclude<CadMode,'custom'>)=>{setCadView(presetView(mode));setCadLayer('');setCadLabelsOn(false);setCadSelected(null);};
 useEffect(()=>{if(cadSelected&&cad&&!(cadSelected.properties.groupIds??[cadSelected.properties.id]).some(id=>cad.collection.features.some(f=>f.properties.id===id)))setCadSelected(null);},[cad,cadSelected]);
 useEffect(()=>{document.documentElement.lang=lang;},[lang]);
 useEffect(()=>{const c=new AbortController();let timer:ReturnType<typeof setTimeout>;let attempts=0;setPlaces([]);setStatus('Loading community data…');const load=async()=>{try{const p=await get<{places:Place[];source_status?:Record<string,{status:string}>;warnings?:string[]}>('/api/places?fast=true&region='+region,c.signal);if(c.signal.aborted)return;setPlaces(p.places);const pending=Object.values(p.source_status??{}).some(s=>['loading','refreshing'].includes(s.status));setStatus((pending?'Refreshing sources… ': '')+(p.warnings??[]).join(' · '));if(pending&&attempts++<30)timer=setTimeout(load,1500);}catch{if(!c.signal.aborted)setStatus('Community sources unavailable.');}};void load();return()=>{c.abort();clearTimeout(timer);};},[region]);
 const cats=useMemo(()=>Array.from(new Set(places.map(p=>p.category))).sort(),[places]);
 const filtered=useMemo(()=>places.filter(p=>(p.sources??[p.source]).some(s=>s==='osm'?osm:s==='cloud'?cloud:false)&&(rating==='all'||p.wheelchair===rating)&&(category==='all'||p.category===category)&&(!nearby||distance(nearby,p)<=radius)&&[p.name,p.category,p.address].join(' ').toLowerCase().includes(query.toLowerCase())),[places,osm,cloud,rating,category,query,nearby,radius]);
 const openPanel=(next:'layers'|'places'|'evidence')=>{setSettingsOpen(false);setTab(next);sidebarRef.current?.scrollTo({top:0,behavior:'auto'});};
 const openSettings=()=>{setSettingsOpen(v=>!v);sidebarRef.current?.scrollTo({top:0,behavior:'auto'});};
 const changePrefs=(v:Preferences)=>setPrefs(v);
 const resetFilters=()=>{setSearchAll('');setQuickFilter('all');setQuery('');setRating('all');setCategory('all');setNearby(null);setOsm(true);setCloud(true);setResultLimit(12);};
 useEffect(()=>{if(tab==='evidence'&&!settingsOpen)detailRef.current?.focus({preventScroll:true});},[inspection,tab,settingsOpen]);
 const inspect=(p:Coordinate)=>{setSelected(null);setCadSelected(null);setInspection(p);openPanel('evidence');};
 const choose=(x:Place)=>{setInspection([x.lon,x.lat]);setCadSelected(null);setSelected(x);openPanel('evidence');setLayers(l=>({...l,poi:true}));};
 const chooseCad=(f:CadFeature)=>{setInspection(anchor(f));setSelected(null);setCadSelected(f);openPanel('evidence');};
 const toggle=(k:keyof Layers)=>setLayers(v=>({...v,[k]:!v[k]}));
 const switchAudience=(v:'visitor'|'research')=>{setAudience(v);setThreeD(false);setSurvey3D(false);setInspection(null);openPanel('layers');setSelected(null);setCadSelected(null);setMeasuring(false);setMeasurePoints([]);switchCadMode(v==='visitor'?'accessibility':'technical');};
 const toggleCategory=(c:CadCategory)=>{setCadView(v=>({...v,enabled:v.enabled.includes(c)?v.enabled.filter(x=>x!==c):[...v.enabled,c]}));};
 const searchableCad=useMemo(()=>visitorFeatures(presentedCad(visibleCad(cad,true,['stairs','entrances','kerbs','signage','facilities','surfaces','terrain','railings'],''),{...presetView('accessibility'),adaptive:false},3),true,2).filter(f=>f.properties.groupCount||f.properties.category==='kerbs'||f.properties.category==='railings'),[cad]);
 const quickResults=useMemo(()=>{
  type Item={kind:'place';value:Place}|{kind:'cad';value:CadFeature};
  const p:Item[]=places.filter(x=>(quickFilter==='all'||quickFilter==='toilets'&&/toilet/i.test(x.category)||quickFilter==='parking'&&/parking/i.test(x.category)||quickFilter==='rest'&&/bench|seat|shelter|rest_area/i.test(x.category)||quickFilter==='entrances'&&/entrance/i.test(x.category)||quickFilter==='barriers'&&(x.wheelchair==='no'||x.wheelchair==='limited'))&&matchesSearch(searchAll,[x.name,x.category,placeLabel(x.category,lang),x.address])).map(value=>({kind:'place',value}));
  const c:Item[]=searchableCad.filter(x=>(quickFilter==='all'||quickFilter==='barriers'&&['stairs','kerbs'].includes(x.properties.category)||quickFilter==='entrances'&&x.properties.category==='entrances')&&matchesSearch(searchAll,[cadCategoryLabel(x.properties.category,lang),x.properties.category])).map(value=>({kind:'cad',value}));
  const combined:Item[]=[];for(let i=0;i<Math.max(p.length,c.length);i++){if(p[i])combined.push(p[i]);if(c[i])combined.push(c[i]);}return combined;
 },[places,searchableCad,quickFilter,searchAll,lang]);
 const locate=()=>{if(!navigator.geolocation){setLocationStatus('Geolocation unavailable');return;}setLocationStatus('Requesting location…');navigator.geolocation.getCurrentPosition(p=>{setNearby({lat:p.coords.latitude,lon:p.coords.longitude});setLayers(v=>({...v,poi:true}));setLocationStatus('Nearby filter enabled');},()=>setLocationStatus('Location unavailable or denied'),{timeout:10000});};
 const counts=Object.keys(ratings).map(k=>({key:k as Rating,count:places.filter(p=>p.wheelchair===k).length}));
 return <div className="app-frame"><div className={'app-shell '+(prefs.font==='large'?'large-text ':prefs.font==='extra'?'extra-text ':'')+(prefs.contrast?'high-contrast ':'')+(effectivePrefs.motion?'reduce-motion ':'')+(prefs.markers?'large-markers ':'')+(prefs.list?'list-only ':'')}>
  <a href="#sidebar" className="sr-only focus:not-sr-only">{t[18]}</a>
  <header className="app-header">
   <div className="flex items-center gap-3 min-w-0"><div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#164b43] text-white"><Map size={24}/></div><div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-700">BUGA 2029 · Burg Rheinfels</div><h1 className="truncate text-lg font-bold tracking-tight md:text-xl">{t[49]}</h1></div></div>
   <div className="header-actions"><button className="header-settings" aria-pressed={prefs.font!=='standard'} onClick={()=>setPrefs(v=>({...v,font:v.font==='standard'?'large':v.font==='large'?'extra':'standard'}))}><Type size={19}/><span>{qw[18]}: {aw[prefs.font==='standard'?9:prefs.font==='large'?10:11]}</span></button><button className="header-settings" aria-pressed={prefs.contrast} onClick={()=>setPrefs(v=>({...v,contrast:!v.contrast}))}><Contrast size={19}/><span>{qw[19]}</span></button><button className="header-settings" aria-pressed={effectivePrefs.simple} onClick={()=>setPrefs(v=>({...v,simple:!effectivePrefs.simple,profiles:effectivePrefs.simple?v.profiles.filter(p=>p!=='cognitive'):v.profiles}))}><Check size={19}/><span>{qw[20]}</span></button><button className="header-settings" aria-pressed={prefs.list} onClick={()=>setPrefs(v=>({...v,list:!v.list}))}><List size={19}/><span>{prefs.list?qw[24]:qw[23]}</span></button><button className="header-settings" aria-expanded={settingsOpen} aria-controls="access-settings" onClick={openSettings}><Settings size={19}/><span>{qw[4]}</span></button><select aria-label={t[17]} className={button} value={lang} onChange={e=>setLang(e.target.value)}>{Object.entries({en:'English',de:'Deutsch',el:'Ελληνικά',sq:'Shqip',it:'Italiano',es:'Español',fr:'Français'}).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></div>
  </header>
  {audience==='visitor'&&<section className="profile-toolbar"><div className="profile-toolbar-heading"><strong>{aw[0]}</strong><span>{prefs.profiles.length?String(prefs.profiles.length)+' / 7':'0 / 7'}</span></div><AccessProfiles prefs={prefs} onChange={changePrefs} lang={lang} compact/></section>}
  <div className="workspace">
   <main className="map-region" aria-label={t[48]} hidden={prefs.list}>
    {base==='google'?<GoogleSurveyMap keyValue={googleKey} region={region} cad={cad} cadShow={cadShow} features={display} contextFeatures={context} opacity={opacity/100} thickness={thickness} measuring={measuring} measurePoints={measurePoints} largeMarkers={prefs.markers} reduceMotion={effectivePrefs.motion} onMeasure={addMeasure} inspection={wheelchair?inspection:null} onInspect={wheelchair?inspect:undefined} selectedCad={cadSelected} selectedPlace={selected} places={filtered} showPlaces={layers.poi} focus={focus+cadFocus} cadLocate={cadLocate} initialCamera={camera.current} onCamera={onCamera} onZoomBand={setCadBand} onCad={chooseCad} onPlace={choose} lang={lang} onFallback={returnStreet}/>:<CastleMap initialCamera={camera.current} onCamera={onCamera} cad={cad} cadShow={cadShow} cadLayer={cadLayer} cadFocus={cadFocus} cadFeatures={display} contextFeatures={context} opacity={opacity/100} thickness={thickness} measuring={measuring} measurePoints={measurePoints} largeMarkers={prefs.markers} reduceMotion={effectivePrefs.motion} onMeasure={addMeasure} inspection={wheelchair?inspection:null} onInspect={wheelchair?inspect:undefined} cadSelected={cadSelected} cadLocate={cadLocate} cadLabels={cadLabelsOn&&cadView.annotations} onZoomBand={setCadBand} onCad={chooseCad} region={region} places={filtered} layers={layers} threeD={threeD} focus={focus} selected={selected} onPlace={choose} lang={lang} onError={setMapError}/>}
    <div className="map-float map-tools absolute left-4 top-4 flex gap-1 p-1.5">{base==='street'&&audience==='research'&&<><button className={button+' '+(!threeD?'!bg-[#164b43] !text-white':'')} aria-pressed={!threeD} onClick={()=>setThreeD(false)}>2D</button><button className={button+' '+(threeD?'!bg-[#164b43] !text-white':'')} aria-pressed={threeD} onClick={()=>setThreeD(true)}>3D</button></>}{audience==='research'&&!effectivePrefs.simple&&<button className={button} disabled={!cad} onClick={()=>setSurvey3D(true)}>CAD 3D</button>}<button className={button} onClick={()=>setFocus(n=>n+1)}><RotateCcw size={15}/> {t[16]}</button><button className={button} onClick={()=>openPanel('layers')}><Layers3 size={15}/><span className="hidden sm:inline">{tr[1]}</span></button></div>
    <div className="map-float map-bases absolute left-4 top-20 flex flex-wrap gap-1 p-1.5" role="group" aria-label={simple[2]}><button className={button+' '+(base==='street'?'!bg-[#164b43] !text-white':'')} aria-pressed={base==='street'} onClick={returnStreet}>{simple[0]}</button><button className={button+' '+(base==='google'?'!bg-[#164b43] !text-white':'')} aria-pressed={base==='google'} disabled={googleStatus==='loading'} onClick={()=>{if(base!=='google')setGooglePrompt(true);}}>{simple[1]}</button></div>
    {googlePrompt&&<div className="absolute left-4 top-[136px] z-20 max-w-[min(90%,400px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"><p className="text-sm">{simple[7]}</p><div className="mt-3 flex flex-wrap gap-2"><button className={button} onClick={openGoogle}>{simple[8]}</button><button className={button} onClick={()=>setGooglePrompt(false)}>{simple[9]}</button></div></div>}
    {(googleStatus==='missing'||googleStatus==='error')&&<div className="absolute left-4 top-[136px] z-10 max-w-[min(90%,400px)] rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"><p>{googleStatus==='missing'?simple[10]:simple[11]}</p><button className={button+' mt-2'} onClick={()=>setGoogleStatus('idle')}>{simple[9]}</button></div>}
    {base==='google'&&cad&&cadShow&&<div className="absolute bottom-16 left-4 max-w-[75%] rounded-lg border border-amber-200 bg-white/95 px-2 py-1 text-[11px]">{simple[6]}</div>}
    {audience==='research'&&cad&&cadShow&&<div className="absolute right-4 top-4 max-w-[42%] rounded-xl border border-violet-300 bg-white/95 px-3 py-2 text-xs font-semibold text-violet-800" role="status">{cadNotice[4]}: {display.length} / {cad.collection.features.length}</div>}
    {region==='st-goar-rheinfels'&&cad&&cadShow&&<CadLegend features={display} lang={lang} band={cadBand} adaptive={cadView.adaptive}/>}
    {measuring&&<div className="absolute left-4 bottom-24 z-10 max-w-[75%] rounded-xl bg-white p-3 text-xs shadow"><p>{vw[5]}</p><p className="mt-1 font-bold">{vw[18]}: {distanceTotal(measurePoints).toFixed(1)} m</p><div className="mt-2 flex gap-2"><button className={button} onClick={()=>setMeasurePoints(p=>p.slice(0,-1))}>{vw[6]}</button><button className={button} onClick={()=>setMeasurePoints([])}>{vw[7]}</button><button className={button} onClick={()=>setMeasuring(false)}>{vw[8]}</button></div></div>}
    {mapError&&<div className="absolute top-40 left-4 max-w-xs rounded-xl bg-white p-3 text-xs text-slate-600">{t[59]}: {mapError}</div>}
    {survey3D&&cad&&<SurveyViewer features={cad.collection.features} selected={cadSelected} lang={lang} onClose={()=>setSurvey3D(false)}/>}
   </main>
   <aside id="sidebar" ref={sidebarRef} className="sidebar" tabIndex={-1}>
    <div className="sidebar-head"><div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold">Burg Rheinfels</h2><button className="research-toggle" aria-pressed={audience==='research'} onClick={()=>switchAudience(audience==='research'?'visitor':'research')}>{audience==='research'?t[0]:t[1]}</button></div><nav className="primary-nav" aria-label={t[7]}>{(['layers','places','evidence'] as const).map((v,i)=>{const Icon=[Layers3,MapPin,Info][i];return <button key={v} aria-current={!settingsOpen&&tab===v?'page':undefined} onClick={()=>openPanel(v)}><Icon size={19}/>{qw[i+1]}</button>})}</nav></div>
    <div className="sidebar-content space-y-4 p-5">{settingsOpen?<AccessibilitySettings prefs={prefs} onChange={changePrefs} lang={lang} onClose={()=>setSettingsOpen(false)}/>:<>
    {tab==='layers'&&audience==='visitor'&&<>
      <p className="visitor-notice">{qw[9]} {t[44]}</p>
      <div className="global-search"><Search size={20} aria-hidden="true"/><input ref={searchRef} type="search" aria-label={qw[45]} placeholder={qw[0]} value={searchAll} onChange={e=>{setSearchAll(e.target.value);setResultLimit(12);}}/>{searchAll&&<button aria-label={qw[46]} onClick={()=>{setSearchAll('');searchRef.current?.focus();}}>×</button>}</div>
      <div className="quick-filters" role="group" aria-label={qw[11]}>{[['all',11],['barriers',12],['toilets',13],['parking',14],['rest',15],['entrances',16]].map(([id,label])=><button key={id} aria-pressed={quickFilter===id} onClick={()=>{setQuickFilter(String(id));setResultLimit(12);}}>{qw[Number(label)]}</button>)}</div>
      <div className="flex items-center justify-between"><h3 className="font-bold">{qw[25]}</h3><button className="text-sm underline" onClick={resetFilters}>{qw[5]}</button></div>
      <p className="text-xs text-slate-600" role="status">{quickResults.length} {qw[25]}</p>
      <div className="space-y-2">{quickResults.slice(0,resultLimit).map(item=>item.kind==='place'?<button key={'p:'+item.value.id} className="result-card" onClick={()=>choose(item.value)}><MapPin size={23} style={{color:colors[item.value.wheelchair]}}/><span><strong>{item.value.name}</strong><small>{placeLabel(item.value.category,lang)} · {item.value.conflict?ww[25]:ratingText(item.value.wheelchair)}</small></span></button>:<button key={'c:'+item.value.properties.id} className="result-card" onClick={()=>{chooseCad(item.value);setCadLocate(v=>v+1);}}><img src={markerUrl(item.value.properties.category)} alt="" width="30" height="30"/><span><strong>{cadCategoryLabel(item.value.properties.category,lang)}</strong><small>{qw[41]} · {item.value.properties.category==='stairs'?ww[3]:ww[8]}</small></span></button>)}</div>
      {!quickResults.length&&<p role="status">{qw[26]}</p>}{quickResults.length>resultLimit&&<button className={button+' w-full'} onClick={()=>setResultLimit(v=>v+12)}>{qw[27]}</button>}
      <details className={panel}><summary className="font-bold cursor-pointer">{qw[6]}</summary><div className="visitor-grid">{(['entrances','stairs','kerbs','signage','facilities','surfaces','terrain','railings'] as CadCategory[]).filter(c=>cad?.counts[c]).map(c=><button key={c} aria-pressed={cadView.enabled.includes(c)} onClick={()=>toggleCategory(c)}><img src={markerUrl(c)} alt="" width="32" height="32"/><span>{cadCategoryLabel(c,lang)}</span></button>)}</div><label className="mt-3 block text-sm"><input type="checkbox" checked={cadShow} disabled={!cad} onChange={e=>setCadShow(e.target.checked)}/> {t[45]}</label><label className="mt-3 block text-sm">{vw[2]}: {opacity}%<input className="block w-full" type="range" min={0} max={100} step={5} value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label><label className="mt-2 flex gap-2 text-sm"><input type="checkbox" checked={layers.poi} onChange={()=>toggle('poi')}/>{t[14]}</label></details>
      {!cad&&<p role="status" className="text-sm">{t[46]}</p>}<p className="text-xs text-slate-600">{qw[43]}</p>
    </>}
    {tab==='layers'&&audience==='research'&&<>
      <section className={panel}><h3 className="font-bold">{ex[10]}</h3><dl className="mt-3 space-y-2 text-sm"><div>{ex[11]}: {elevation.min===null?ex[19]:elevation.min.toFixed(2)+' – '+elevation.max?.toFixed(2)}</div><div>{ex[12]}: {elevation.count}</div><div>{ex[13]}: {elevation.annotations}</div></dl><p className="mt-2 text-xs text-slate-600">{ex[15]}</p></section>
      {region==='st-goar-rheinfels'&&<CadPanel lang={lang} survey={cad} show={cadShow} layer={cadLayer} onSurvey={replaceCad} onShow={setCadShow} onLayer={setCadLayer} onZoom={()=>setCadFocus(v=>v+1)} autoState={cadAuto} onReload={()=>setCadReload(v=>v+1)} view={cadView} onMode={switchCadMode} onView={setCadView} visible={visible} filtered={filteredCad} band={cadBand} labels={cadLabelsOn} onLabels={setCadLabelsOn} onSelect={f=>{chooseCad(f);setCadLocate(v=>v+1);}}/>}
      <section className={panel}><h3 className="font-bold flex items-center gap-2"><Layers3 size={17}/>{tr[1]}</h3><div className="mt-3 space-y-3"><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-emerald-800" checked={layers.poi} onChange={()=>toggle('poi')}/>{t[14]}</label>{region==='st-goar-rheinfels'&&base==='street'&&<label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-emerald-800" checked={layers.boundary} onChange={()=>toggle('boundary')}/>{t[15]} (300 m)</label>}</div></section>
      <section className={panel}><h3 className="font-bold">{vw[21]}</h3><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={grouped} onChange={e=>setGrouped(e.target.checked)}/>{vw[0]}</label><p className="text-xs text-slate-500">{vw[1]}</p><label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={outlines} onChange={e=>setOutlines(e.target.checked)}/>{vw[16]}</label><label className="mt-3 block text-sm">{vw[2]}: {opacity}%<input className="block w-full accent-emerald-800" type="range" min={0} max={100} step={5} value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label><label className="mt-2 block text-sm">{vw[3]}: {thickness.toFixed(1)}<input className="block w-full accent-emerald-800" type="range" min={0.5} max={4} step={0.5} value={thickness} onChange={e=>setThickness(Number(e.target.value))}/></label><button className={button+' mt-3 w-full'} aria-pressed={measuring} onClick={()=>setMeasuring(v=>!v)}>{vw[4]}</button>{measurePoints.length>0&&<p className="mt-2 text-xs">{vw[18]}: {distanceTotal(measurePoints).toFixed(1)} m <button className="underline" onClick={()=>setMeasurePoints([])}>{vw[7]}</button></p>}</section>
    </>}

    {tab==='places'&&<><div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input aria-label={tr[4]} className={field+' pl-10'} placeholder={tr[4]} value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="grid grid-cols-2 gap-2"><select aria-label={t[19]} className={field} value={rating} onChange={e=>setRating(e.target.value)}><option value="all">{t[20]}</option>{Object.keys(ratings).map(k=><option key={k} value={k}>{ratingText(k as Rating)}</option>)}</select><select aria-label={t[21]} className={field} value={category} onChange={e=>setCategory(e.target.value)}><option value="all">{t[22]}</option>{cats.map(c=><option key={c} value={c}>{placeLabel(c,lang)}</option>)}</select></div>
     <details className={panel}><summary className="font-bold cursor-pointer">{qw[7]}</summary><div className="mt-3 flex flex-wrap gap-3 text-xs"><label><input type="checkbox" checked={osm} onChange={e=>setOsm(e.target.checked)}/> OpenStreetMap</label><label><input type="checkbox" checked={cloud} onChange={e=>setCloud(e.target.checked)}/> accessibility.cloud</label></div>
     <div className="flex gap-2"><button className={button} onClick={locate}><LocateFixed size={15}/> {t[23]}</button><select aria-label={t[24]} className={field} value={radius} onChange={e=>setRadius(Number(e.target.value))}>{[100,300,500,1000].map(x=><option key={x} value={x}>{x} m</option>)}</select>{nearby&&<button className={button} onClick={()=>{setNearby(null);setLocationStatus('');}}>{t[25]}</button>}</div><p className="text-xs text-slate-500" role="status">{locationStatus} {status}</p>
     <section className={panel}><h3 className="font-bold">{t[26]}</h3><div className="mt-3 grid grid-cols-2 gap-2">{counts.map(c=><div key={c.key} className="rounded-xl bg-slate-50 p-2"><strong className="text-lg" style={{color:colors[c.key]}}>{c.count}</strong><p className="text-[11px] text-slate-600">{ratingText(c.key)}</p></div>)}</div></section>
     </details><button className={button+' w-full'} onClick={()=>toggle('poi')} aria-pressed={layers.poi}><Eye size={16}/>{layers.poi?t[28]:t[27]}</button><p className="text-xs font-semibold text-slate-500">{filtered.length} {t[29]}</p>{filtered.map(p=><button key={p.id} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:bg-emerald-50" onClick={()=>choose(p)}><MapPin size={19} style={{color:colors[p.wheelchair]??colors.unknown}}/><span><strong className="block text-sm">{p.name}</strong><span className="text-xs text-slate-500">{placeLabel(p.category,lang)} · {ratingText(p.wheelchair)}</span></span></button>)}</>}
    {tab==='evidence'&&<div className="flex items-center justify-between gap-2"><h3 ref={detailRef} tabIndex={-1} className="font-bold text-lg">{qw[3]}</h3><button className={button} onClick={()=>openPanel('layers')}>{qw[28]}</button></div>}
    {tab==='evidence'&&wheelchair&&inspection&&<><WheelchairDetails prefs={effectivePrefs} point={inspection} features={cad?.collection.features??[]} places={places} lang={lang} selected={cadSelected} place={selected}/><button className={button} onClick={()=>{setInspection(null);setSelected(null);setCadSelected(null);openPanel('layers');}}>{ww[20]}</button></>}
    {tab==='evidence'&&(cadSelected?<CadDetails research={audience==='research'} feature={cadSelected} lang={lang} sourceCrs={cad?.sourceCrs??null} originals={cad?.collection.features??[]} places={places} onOriginal={chooseCad} onPlace={choose} onLocate={()=>setCadLocate(v=>v+1)} onBack={()=>openPanel('layers')}/>:!selected?(wheelchair&&inspection?null:<p className="text-sm text-slate-500">{cadLabels[5]}</p>):<section className={panel}><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{t[30]}</p><h3 className="mt-2 text-xl font-bold">{selected.name}</h3><p className="mt-2 text-sm font-bold" style={{color:colors[selected.wheelchair]}}>{ratingText(selected.wheelchair)}</p><dl className="mt-4 space-y-2 text-sm">{Object.entries({[t[21]]:placeLabel(selected.category,lang),[t[31]]:selected.provider,[t[32]]:selected.license,[t[33]]:selected.updated_at,[t[34]]:selected.address,[t[35]]:selected.opening_hours,[t[36]]:selected.wheelchair_description}).map(([k,v])=><div key={k}><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd>{v??t[37]}</dd></div>)}</dl><p className="mt-3 text-xs text-slate-500">{t[38]}</p><a className={button+' mt-4 w-full'} href={'https://www.google.com/maps?q='+selected.lat+','+selected.lon} target="_blank" rel="noopener noreferrer">{t[39]} <ArrowUpRight size={14}/></a><a className={button+' mt-2 w-full'} href={'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+selected.lat+','+selected.lon} target="_blank" rel="noopener noreferrer">{t[40]} <ArrowUpRight size={14}/></a><GoogleEvidence key={selected.id} point={[selected.lon,selected.lat]} lang={lang} name={selected.name}/></section>)}
    </>}
    </div>
   </aside>
  </div>

 </div></div>;
}
