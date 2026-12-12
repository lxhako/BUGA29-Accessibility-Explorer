import {useEffect,useMemo,useRef,useState} from 'react';
import {MapPin,Search,LocateFixed,Settings,ArrowLeft,AlertTriangle,Mountain,Accessibility,Map as MapIcon,X} from 'lucide-react';
import CastleMap from './CastleMap';
import RoutePlanner,{type Start} from './RoutePlanner';
import {defaultRouteStart,type Network,type Route} from './routing';
import {enrichCadNetwork} from './cadRouting';
import {castleBounds,insideSite,boundedNetwork,entranceLabel} from './localArea';
import {routeText} from './routeCopy';
import {stopText} from './routePresentation';
import {Route as RouteIcon,ChevronUp,ChevronDown} from 'lucide-react';
import AccessibilitySettings from './AccessibilitySettings';
import AccessProfiles from './AccessProfiles';
import AccessNarrator from './AccessNarrator';
import {readPreferences,accessibilityText,type Preferences} from './accessibilityPreferences';
import {visitorText} from './visitorCopy';
import {destinationEvidence,reportedAccess,visitorObstacles} from './visitorExperience';
import {matchesSearch,quickText} from './quickAccess';
import {placeLabel} from './extraWords';
import {words} from './interface';
import {wheelchairText} from './WheelchairDetails';
import {markerUrl} from './markerIcons';
import {validateCad,maxCadBytes,cadCategoryLabel,type CadFeature,type CadSurvey} from './cad';
import {anchor,metres,type Coordinate} from './visitor';
import {get,regions,type Place,type Rating} from './types';
import type {MapCamera} from './mapCamera';

const region='st-goar-rheinfels' as const;
const center:Coordinate=regions[region].center;
const emptyFeatures:CadFeature[]=[];
const emptyPoints:Coordinate[]=[];
const layers={poi:true,boundary:false};
const languages={en:'English',de:'Deutsch',el:'Ελληνικά',sq:'Shqip',it:'Italiano',es:'Español',fr:'Français'};
type Destination={point:Coordinate;title:string;place?:Place;feature?:CadFeature;kind?:'castle'|'point'};
type Position={point:Coordinate;accuracy:number};
const button='visitor-button';
export default function App(){
 const [lang,setLang]=useState('en'),[prefs,setPrefs]=useState<Preferences>(readPreferences);
 const [network,setNetwork]=useState<Network|null>(null),[networkStatus,setNetworkStatus]=useState<'loading'|'ready'|'error'>('loading'),[networkAttempt,setNetworkAttempt]=useState(0);
 const [expanded,setExpanded]=useState(false),[routing,setRouting]=useState(false),[picking,setPicking]=useState(false),[pickingDestination,setPickingDestination]=useState(false),[start,setStart]=useState<Start|null>(null),[routes,setRoutes]=useState<Route[]>([]),[routeId,setRouteId]=useState<string|null>(null);
 const [settings,setSettings]=useState(false),[query,setQuery]=useState(''),[limit,setLimit]=useState(8);
 const [places,setPlaces]=useState<Place[]>([]),[loading,setLoading]=useState(true),[sourceError,setSourceError]=useState(false);
 const [cad,setCad]=useState<CadSurvey|null>(null),[cadState,setCadState]=useState<'loading'|'ready'|'missing'>('loading');
 const [destination,setDestination]=useState<Destination|null>(null),[position,setPosition]=useState<Position|null>(null);
 const [locState,setLocState]=useState<'idle'|'loading'|'error'|'ready'>('idle');
 const [focus,setFocus]=useState(0),[cadLocate,setCadLocate]=useState(0),[band,setBand]=useState(2),[mapError,setMapError]=useState('');
 const request=useRef(0),camera=useRef<MapCamera|null>(null),heading=useRef<HTMLHeadingElement>(null),search=useRef<HTMLInputElement>(null),settingsButton=useRef<HTMLButtonElement>(null);
 const rt=routeText(lang),v=visitorText(lang),t=words(lang),a=accessibilityText(lang),q=quickText(lang),w=wheelchairText(lang);
 const effectivePrefs=useMemo(()=>({...prefs,simple:prefs.simple||prefs.profiles.includes('cognitive'),motion:prefs.motion||prefs.profiles.includes('sensory')}),[prefs]);
 const allFeatures=cad?.collection.features??emptyFeatures;
 const routeNetwork=useMemo(()=>network?enrichCadNetwork(network,allFeatures):null,[network,allFeatures]);
 const markers=useMemo(()=>visitorObstacles(allFeatures,band).filter(f=>insideSite(anchor(f))),[allFeatures,band]);
 const listMarkers=useMemo(()=>visitorObstacles(allFeatures,3).filter(f=>insideSite(anchor(f))),[allFeatures]);
 const safePlaces=useMemo(()=>places.filter(p=>insideSite([p.lon,p.lat])).map(p=>({...p,wheelchair:reportedAccess(p)})),[places]);
 const near=!!position&&insideSite(position.point);
 const demo=useMemo(()=>network?defaultRouteStart(network,center):null,[network]);
 const demoStart=useMemo<Start|null>(()=>demo?{point:demo.point,title:rt[demo.kind==='entrance'?33:34],demo:demo.kind}:null,[demo,lang]);
 const effectiveStart=near&&position?position.point:demoStart?.point??null;
 useEffect(()=>{const controller=new AbortController();setNetworkStatus('loading');get<Network>('/api/walking-network',controller.signal).then(n=>{if(!controller.signal.aborted){setNetwork(boundedNetwork(n));setNetworkStatus('ready');}}).catch(()=>{if(!controller.signal.aborted)setNetworkStatus('error');});return()=>controller.abort();},[networkAttempt]);
 useEffect(()=>{document.documentElement.lang=lang;},[lang]);
 useEffect(()=>{try{localStorage.setItem('buga-accessibility-v1',JSON.stringify({...prefs,speech:false}));}catch{}},[prefs]);
 useEffect(()=>{const c=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;let attempts=0;
  const load=async()=>{try{const p=await get<{places:Place[];source_status?:Record<string,{status:string}>;warnings?:string[]}>('/api/places?fast=true&region='+region,c.signal);if(c.signal.aborted)return;setPlaces(p.places);setSourceError(!!p.warnings?.length||Object.values(p.source_status??{}).some(s=>['error','unavailable','stale'].includes(s.status)));const pending=Object.values(p.source_status??{}).some(s=>['loading','refreshing'].includes(s.status));setLoading(pending&&attempts<30);if(pending&&attempts++<30)timer=setTimeout(load,1500);}catch{if(!c.signal.aborted){setSourceError(true);setLoading(false);}}};void load();return()=>{c.abort();if(timer)clearTimeout(timer);};
 },[]);
 useEffect(()=>{const c=new AbortController();const load=async()=>{try{const res=await fetch('/api/local-cad/rheinfels',{signal:c.signal,cache:'no-store'});if(!res.ok)throw Error('unavailable');const blob=await res.blob();if(blob.size>maxCadBytes)throw Error('too large');const survey=validateCad(JSON.parse(await blob.text()));if(!c.signal.aborted){setCad(survey);setCadState('ready');}}catch{if(!c.signal.aborted)setCadState('missing');}};void load();return()=>c.abort();},[]);
 useEffect(()=>()=>{request.current++;},[]);
 const featureName=(f:CadFeature)=>f.properties.category==='entrances'?entranceLabel(lang):cadCategoryLabel(f.properties.category,lang);
 const title=destination?.feature?featureName(destination.feature):destination?.kind==='point'?v[6]:destination?.title;
 const evidence=useMemo(()=>destination?destinationEvidence(destination.point,allFeatures,places,destination.feature,destination.place):null,[destination,allFeatures,places]);
 const ratingText=(rating:Rating)=>t[{yes:41,limited:42,no:43,unknown:37}[rating]];
 const closeRoutes=()=>{setRouting(false);setPicking(false);setPickingDestination(false);setRoutes([]);setRouteId(null);};
 const chooseStart=(s:Start)=>{setStart(s);setPicking(false);setExpanded(true);};
 const select=(d:Destination)=>{if(!insideSite(d.point))return;if(picking){chooseStart({point:d.point,title:d.title});return;}if(pickingDestination){setDestination(d);setPickingDestination(false);setRoutes([]);setRouteId(null);setExpanded(true);return;}closeRoutes();setDestination(d);setSettings(false);setExpanded(true);};
 const choosePlace=(p:Place)=>select({point:[p.lon,p.lat],title:p.name,place:p});
 const chooseFeature=(f:CadFeature,move=false)=>{select({point:anchor(f),title:featureName(f),feature:f});if(move)setCadLocate(n=>n+1);};
 const inspect=(p:Coordinate)=>select({point:p,title:v[6],kind:'point'});
 const back=()=>{closeRoutes();setDestination(null);setSettings(false);requestAnimationFrame(()=>search.current?.focus());};
 const closeSettings=()=>{setSettings(false);requestAnimationFrame(()=>settingsButton.current?.focus());};
 useEffect(()=>{if(destination&&!settings&&!routing)heading.current?.focus({preventScroll:true});},[destination,settings,routing]);
 useEffect(()=>{if(routing&&!picking&&!pickingDestination){const panel=document.getElementById('visitor-content');if(panel)panel.scrollTop=0;}},[routing,picking,pickingDestination]);
 const locate=()=>{const id=++request.current;if(!navigator.geolocation){setLocState('error');return;}setLocState('loading');navigator.geolocation.getCurrentPosition(p=>{if(id!==request.current)return;const point:Coordinate=[p.coords.longitude,p.coords.latitude];setPosition({point,accuracy:p.coords.accuracy});if(insideSite(point)&&routing)setStart(s=>!s||s.demo?{point,title:v[2]}:s);setLocState('ready');},()=>{if(id===request.current)setLocState('error');},{timeout:10000,maximumAge:0,enableHighAccuracy:true});};
 const clearLocation=()=>{request.current++;setPosition(null);setLocState('idle');if(routing)setStart(demoStart);};
 const destinations=useMemo(()=>{
  const castle:Destination={point:center,title:'Burg Rheinfels',kind:'castle'};
  const results:Destination[]=safePlaces.map(p=>({point:[p.lon,p.lat],title:p.name,place:p}));
  results.push(...listMarkers.filter(()=>query.trim().length>0).map(f=>({point:anchor(f),title:featureName(f),feature:f})));
  const origin=effectiveStart??center;
  return [castle,...results.sort((x,y)=>metres(x.point,origin)-metres(y.point,origin))].filter(d=>matchesSearch(query,[d.title,d.place?.category,d.place?.address,d.place?placeLabel(d.place.category,lang):undefined,d.feature?.properties.category]));
 },[safePlaces,listMarkers,query,lang,effectiveStart]);
 const obstacleLines=evidence?[evidence.stairs!==null?w[9]+': '+Math.round(evidence.stairs)+' m':'',evidence.kerbs!==null?w[10]+': '+Math.round(evidence.kerbs)+' m':''].filter(Boolean):[];
 const terrainText=evidence?.terrain==='variation'?v[9]:v[10];
 const activeRoute=routes.find(r=>r.id===routeId);
 const reportText=destination?.place?.conflict?w[25]:ratingText(evidence?.access??'unknown');
 const profileNotes=[prefs.profiles.includes('hearing')?a[25]:null,prefs.profiles.includes('sensory')?a[26]:null,prefs.profiles.includes('blind')||prefs.profiles.includes('lowVision')?a[27]:null].filter(Boolean);
 const spoken=[title,w[2]+': '+reportText,v[7]+': '+(obstacleLines.join('. ')||v[12]),v[8]+': '+terrainText,v[11],q[42],...profileNotes].join('. ');
 return <div className={'app-shell visitor-shell '+(prefs.font==='large'?'large-text ':prefs.font==='extra'?'extra-text ':'')+(prefs.contrast?'high-contrast ':'')+(effectivePrefs.motion?'reduce-motion ':'')+(prefs.markers?'large-markers ':'')+(prefs.list?'list-only ':'')}>
  <a href="#visitor-content" className="sr-only focus:not-sr-only">{t[18]}</a>
  <header className="app-header visitor-header">
   <div className="visitor-brand"><MapPin size={29} aria-hidden="true"/><div><h1>Burg Rheinfels</h1><p>BUGA 2029</p></div></div>
   <div className="header-actions"><select className={button} aria-label={t[17]} value={lang} onChange={e=>setLang(e.target.value)}>{Object.entries(languages).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select><button ref={settingsButton} className={button} aria-expanded={settings} onClick={()=>{if(settings)closeSettings();else{setSettings(true);setExpanded(true);}}}><Settings size={19} aria-hidden="true"/>{q[4]}</button></div>
  </header>
  <div className={'workspace visitor-workspace bottom-workspace '+(expanded?'sheet-expanded':'sheet-compact')}>
   <main className="map-region" aria-label={t[48]} hidden={prefs.list}>
    {!prefs.list&&<CastleMap pickPoint={picking||pickingDestination} siteBounds={castleBounds} demoLocation={!near?demoStart?.point??null:null} demoLabel={demoStart?.title??''} lang={lang} largeMarkers={prefs.markers} reduceMotion={effectivePrefs.motion} contextFeatures={emptyFeatures} opacity={1} thickness={1} measuring={false} measurePoints={emptyPoints} onMeasure={()=>{}} inspection={destination?.point??null} onInspect={inspect} visitorLocation={near&&position?position.point:null} routes={routes} routeId={routeId} routeStart={routing&&start&&!start.demo?start.point:null} initialCamera={camera.current} onCamera={c=>{camera.current=c;}} cad={cad} cadShow={true} cadLayer="" cadFocus={0} cadFeatures={markers} cadSelected={destination?.feature??null} cadLocate={cadLocate} cadLabels={false} onZoomBand={setBand} onCad={chooseFeature} region={region} places={safePlaces} layers={layers} threeD={false} focus={focus} selected={destination?.place??null} onPlace={choosePlace} onError={setMapError}/>}
    <div className="visitor-map-actions"><button className={button} onClick={locate} disabled={locState==='loading'}><LocateFixed size={19} aria-hidden="true"/>{v[2]}</button><button className={button} onClick={()=>setFocus(n=>n+1)}><MapIcon size={19} aria-hidden="true"/>{v[16]}</button></div>
    {!near&&demoStart&&<div className="demo-location-label" role="status"><span className="demo-dot" aria-hidden="true"/>{demoStart.title}</div>}
    {activeRoute&&!picking&&!pickingDestination&&<div className="route-map-key" aria-label={rt[79]}>{activeRoute.progress?<><strong>{stopText(activeRoute,rt)}</strong><span><i className="map-key-line prefix"/>{rt[75]}</span><span><i className={'map-key-line '+(activeRoute.progress.uncertain?'check':'restricted')}/>{rt[activeRoute.progress.uncertain?77:76]}</span><span><i className="map-key-line remainder"/>{rt[78]}</span></>:<><strong>{rt[81]}</strong><span><i className={'map-key-line '+(activeRoute.approachOnly?'check':'prefix')}/>{activeRoute.approachOnly?rt[57]:rt[8]} · {Math.round(activeRoute.distance)} m</span></>}</div>}
    {mapError&&<p className="visitor-map-error" role="status">{t[59]}</p>}
   </main>
   <aside id="visitor-content" className="sidebar visitor-sidebar" aria-label={t[5]}>
    <div className="sheet-handle"><button className="visitor-button" aria-expanded={expanded} onClick={()=>setExpanded(x=>!x)}>{expanded?<ChevronDown size={18}/>:<ChevronUp size={18}/>} {rt[expanded?25:24]}</button></div><div className="visitor-content visitor-content-wide">
     {!routing&&<div className="global-search"><Search size={21} aria-hidden="true"/><input ref={search} aria-label={v[1]} placeholder={v[1]} value={query} onChange={e=>{setQuery(e.target.value);setLimit(8);if(!picking){closeRoutes();setDestination(null);}setSettings(false);}}/>{query&&<button aria-label={q[46]} onClick={()=>{setQuery('');setLimit(8);search.current?.focus();}}><X size={20}/></button>}</div>}
     {prefs.list&&<button className={button} onClick={locate} disabled={locState==='loading'}><LocateFixed size={19}/>{v[2]}</button>}
     {!routing&&!near&&demoStart&&<p className="demo-start-note">{rt[36]}</p>}
     {!near&&!demoStart&&networkStatus==='error'&&<div className="visitor-location"><p role="status">{rt[11]}</p><button className={button} onClick={()=>setNetworkAttempt(n=>n+1)}>{rt[35]}</button></div>}
     {locState!=='idle'&&<div className="visitor-location" role="status"><p>{locState==='loading'?t[53]:locState==='error'?t[55]:near?v[18]:rt[38]}{near&&position&&' · '+v[17]+': ±'+Math.round(position.accuracy)+' m'}</p><button className={button} onClick={clearLocation}>{v[3]}</button></div>}
     {!settings&&!routing&&!prefs.list&&<div className="visitor-legend visitor-legend-wide" aria-label={t[19]}>{(['yes','limited','no','unknown'] as const).map(r=><span key={r}><i className={'rating-dot rating-'+r} aria-hidden="true"/>{ratingText(r)}</span>)}<span><img src={markerUrl('stairs')} alt="" width="18" height="18"/>{cadCategoryLabel('stairs',lang)}</span><span><img src={markerUrl('kerbs')} alt="" width="18" height="18"/>{cadCategoryLabel('kerbs',lang)}</span></div>}
     {settings?<><AccessProfiles prefs={prefs} onChange={setPrefs} lang={lang}/><AccessibilitySettings prefs={prefs} onChange={setPrefs} lang={lang} onClose={closeSettings}/></>:routing&&destination?<RoutePlanner lang={lang} obstacle={destination.feature?.properties.category==='stairs'||destination.feature?.properties.category==='kerbs'} network={routeNetwork} status={networkStatus} demoStart={demoStart} onReload={()=>setNetworkAttempt(n=>n+1)} end={{point:destination.point,title:title??v[6]}} start={start} gps={near&&position?{point:position.point,title:v[2]}:null} choices={[{point:center,title:'Burg Rheinfels'},...safePlaces.map(p=>({point:[p.lon,p.lat] as Coordinate,title:p.name}))]} profiles={prefs.profiles} picking={picking} pickingDestination={pickingDestination} onStart={chooseStart} onPick={()=>{setPickingDestination(false);setPicking(x=>!x);setExpanded(false);}} onPickDestination={()=>{setPicking(false);setPickingDestination(x=>!x);setExpanded(false);}} onRoutes={(r,id)=>{setRoutes(r);setRouteId(id);}} onClose={closeRoutes} speech={prefs.speech}/>:destination&&evidence?<section className="visitor-detail">
      <button className={button} onClick={back}><ArrowLeft size={18} aria-hidden="true"/>{q[28]}</button>
      <div><p className="visitor-kicker">{v[5]}</p><h2 ref={heading} tabIndex={-1}>{title}</h2>{near&&position&&<p>{v[14]}: {Math.round(metres(position.point,destination.point)).toLocaleString(lang)} m</p>}</div>
      <button className="route-primary" onClick={()=>{setRouting(true);setStart(near&&position?{point:position.point,title:v[2]}:demoStart);setExpanded(true);}}><RouteIcon size={21}/>{rt[0]}</button>
      <div className="visitor-facts-wide"><div className={'visitor-fact access-'+evidence.access}><Accessibility size={25} aria-hidden="true"/><div><h3>{w[2]}</h3><strong>{reportText}</strong><p>{evidence.access==='unknown'?w[16]:v[15]}</p></div></div>
      <div className={'visitor-fact '+(obstacleLines.length?'visitor-caution':'')}><AlertTriangle size={25} aria-hidden="true"/><div><h3>{v[7]}</h3>{obstacleLines.length?<ul>{obstacleLines.map(line=><li key={line}>{line}</li>)}</ul>:<p>{v[12]}</p>}</div></div>
      <div className={'visitor-fact '+(evidence.terrain==='variation'?'visitor-caution':'')}><Mountain size={25} aria-hidden="true"/><div><h3>{v[8]}</h3><strong>{terrainText}</strong><p>{v[11]}</p>{evidence.terrain==='variation'&&!effectivePrefs.simple&&<p>{v[19]}</p>}</div></div>
      </div><p className="visitor-notice">{q[42]}</p>
      {cadState!=='ready'&&<p className="visitor-notice" role="status">{cadState==='loading'?t[50]:v[13]}</p>}
      {sourceError&&<p role="status">{t[38]}</p>}
      {profileNotes.map((note,i)=><p key={i} className="visitor-notice">{note}</p>)}
      <AccessNarrator text={spoken} lang={lang} auto={prefs.speech}/>
      {evidence.nearby.length>0&&<section><h3>{a[35]}</h3>{evidence.nearby.slice(0,3).map(x=><button key={x.place.id} className="result-card" onClick={()=>choosePlace(x.place)}><MapPin size={18}/><span><strong>{x.place.name}</strong><small>{Math.round(x.distance)} m · {ratingText(reportedAccess(x.place))}</small></span></button>)}</section>}
      {destination.place&&<details><summary>{t[30]}</summary><p>{destination.place.sources?.join(', ')||destination.place.source}</p>{destination.place.updated_at&&<p>{destination.place.updated_at}</p>}{destination.place.wheelchair_description&&<p>{destination.place.wheelchair_description}</p>}{destination.place.address&&<p>{destination.place.address}</p>}</details>}
     </section>:<section className="visitor-explore visitor-explore-wide"><h2>{v[0]}</h2><p>{q[9]}</p><h3>{t[5]}</h3>{loading&&<p role="status">{t[50]}</p>}{sourceError&&<p role="status">{t[52]}</p>}{cadState==='missing'&&<p className="visitor-notice">{v[13]}</p>}{cadState==='loading'&&<p role="status">{t[50]}</p>}
      {destinations.slice(0,limit).map(d=><button className="result-card" key={d.place?.id??d.feature?.properties.id??'castle'} onClick={()=>{if(d.place)choosePlace(d.place);else if(d.feature)chooseFeature(d.feature,true);else{select(d);setFocus(n=>n+1);}}}>{d.feature?<img src={markerUrl(d.feature.properties.category)} alt="" width="32" height="32"/>:<MapPin size={24} aria-hidden="true"/>}<span><strong>{d.title}</strong><small>{d.place&&<i className={'rating-dot rating-'+reportedAccess(d.place)} aria-hidden="true"/>}{d.place?ratingText(reportedAccess(d.place)):d.feature&&d.feature.properties.category!=='entrances'?q[47]:ratingText('unknown')}{effectiveStart?' · '+Math.round(metres(effectiveStart,d.point))+' m':''}</small></span></button>)}
      {!destinations.length&&<p role="status">{q[26]}</p>}{destinations.length>limit&&<button className={button} onClick={()=>setLimit(n=>n+8)}>{q[27]}</button>}
     </section>}
    </div>
   </aside>
  </div>
 </div>;
}
