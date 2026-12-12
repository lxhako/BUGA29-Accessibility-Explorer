import {useEffect,useMemo,useState} from 'react';
import {Route as RouteIcon,MapPin,LocateFixed} from 'lucide-react';
import {defaultRouteStart,planRoutes,type Network,type Route} from './routing';
import {routeText} from './routeCopy';
import type {Coordinate} from './visitor';
import {accessibilityText,profileIds,type Profile} from './accessibilityPreferences';
import AccessNarrator from './AccessNarrator';
import AccessProfiles from './AccessProfiles';
import {defaults} from './accessibilityPreferences';
export type Start={point:Coordinate;title:string;demo?:'entrance'|'nearby'};
type Props={lang:string;center:Coordinate;end:Start;start:Start|null;gps:Start|null;choices:Start[];profiles:Profile[];onStart:(s:Start)=>void;onPick:()=>void;picking:boolean;onRoutes:(r:Route[],id:string|null)=>void;onClose:()=>void;speech:boolean};
export default function RoutePlanner({lang,center,end,start,gps,choices,profiles,onStart,onPick,picking,onRoutes,onClose,speech}:Props){
 const t=routeText(lang),a=accessibilityText(lang);
 const [mode,setMode]=useState<'walk'|'profile'>(profiles.length?'profile':'walk'),[network,setNetwork]=useState<Network|null>(null),[status,setStatus]=useState<'idle'|'loading'|'ready'|'error'>('idle'),[routes,setRoutes]=useState<Route[]>([]),[selected,setSelected]=useState<string|null>(null),[attempt,setAttempt]=useState(1);
 const [chosenProfiles,setChosenProfiles]=useState<Profile[]>(profiles);
 const active=mode==='profile'?chosenProfiles:[];
 const profileKey=active.join(',');
 const demo=useMemo(()=>network?defaultRouteStart(network,center):null,[network,center]);
 const useDemo=()=>{if(demo)onStart({point:demo.point,title:t[demo.kind==='entrance'?33:34],demo:demo.kind});};
 useEffect(()=>{if(!start&&!picking&&demo)useDemo();},[demo,start,picking]);
 const startLabel=start?.demo?t[start.demo==='entrance'?33:34]:start?.title;
 useEffect(()=>{setRoutes([]);setSelected(null);onRoutes([],null);},[start,end.point[0],end.point[1],profileKey]);
 useEffect(()=>{if(!attempt)return;const c=new AbortController();setStatus('loading');fetch('/api/walking-network',{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(n=>{if(!c.signal.aborted){setNetwork(n);setStatus('ready');}}).catch(()=>{if(!c.signal.aborted)setStatus('error');});return()=>c.abort();},[attempt]);
 useEffect(()=>{if(!network||!start||mode==='profile'&&!chosenProfiles.length)return;const found=planRoutes(network,start.point,end.point,active);setRoutes(found);setSelected(found[0]?.id??null);onRoutes(found,found[0]?.id??null);},[network,start,end.point[0],end.point[1],profileKey,attempt]);
 const choose=(id:string)=>{setSelected(id);onRoutes(routes,id);};
 const detail=(r:Route)=>[t[12]+': '+Math.round(r.stairs)+' m',t[13]+': '+Math.round(r.rough)+' m',t[14]+': '+Math.round(r.steep)+' m',t[26]+': '+r.barriers,t[15]+': '+Math.round(r.unknown)+' m',r.gradeKnown?t[16]+': +'+Math.round(r.ascent)+' m / -'+Math.round(r.descent)+' m':t[27],t[17]+': '+Math.round(r.startGap)+' m / '+Math.round(r.endGap)+' m',t[20]+': '+r.turns];
 const current=routes.find(r=>r.id===selected);
 return <section className="route-planner" aria-label={t[0]}>
  <div className="route-heading"><h2>{t[0]}</h2><button className="visitor-button" onClick={onClose}>{t[21]}</button></div>
  <p><strong>{t[29]}:</strong> {end.title}</p>
  <label>{t[1]}<select value={start&&!start.demo?choices.findIndex(s=>s.point[0]===start.point[0]&&s.point[1]===start.point[1]).toString():'-1'} onChange={e=>{const s=choices[Number(e.target.value)];if(s)onStart(s);}}><option value="-1">{startLabel??t[4]}</option>{choices.map((s,i)=><option key={i} value={i}>{s.title}</option>)}</select></label>
  {start?.demo&&<p className="visitor-notice" role="status">{t[36]}</p>}{status==='ready'&&!demo&&<p role="status">{t[37]}</p>}
  <div className="route-controls">{demo&&<button className="visitor-button" onClick={useDemo}><MapPin size={18}/>{t[35]}</button>}{gps&&<button className="visitor-button" onClick={()=>onStart(gps)}><LocateFixed size={18}/>{t[2]}</button>}<button className="visitor-button" aria-pressed={picking} onClick={onPick}><MapPin size={18}/>{t[3]}</button></div>
  {picking&&<p role="status">{t[4]}</p>}
  <div className="route-controls"><button className="visitor-button" aria-pressed={mode==='walk'} onClick={()=>setMode('walk')}>{t[5]}</button><button className="visitor-button" aria-pressed={mode==='profile'} onClick={()=>setMode('profile')}>{t[6]}</button></div>
  {mode==='profile'&&<><AccessProfiles prefs={{...defaults,profiles:chosenProfiles}} onChange={p=>setChosenProfiles(p.profiles)} lang={lang}/>{chosenProfiles.includes('hearing')&&<p>{t[32]}</p>}</>}
  <button className="route-primary" disabled={status==='loading'||!!network&&!start||mode==='profile'&&!chosenProfiles.length} onClick={()=>{if(network){const found=planRoutes(network,start!.point,end.point,active);setRoutes(found);setSelected(found[0]?.id??null);onRoutes(found,found[0]?.id??null);}else setAttempt(n=>n+1);}}><RouteIcon size={19}/>{t[7]}</button>
  {status==='loading'&&<p role="status">{t[10]}</p>}{status==='error'&&<p role="alert">{t[11]}</p>}{status==='ready'&&start&&!routes.length&&<p role="status">{t[9]}</p>}
  {routes.length>0&&<div className="route-results"><h3>{t[23]}</h3>{routes.map((r,i)=><button className="route-option" key={r.id} aria-pressed={selected===r.id} onClick={()=>choose(r.id)}><strong>{t[8]} {i+1} · {Math.round(r.distance)} m</strong><span>{r.stairs?Math.round(r.stairs)+' m · '+t[12]:t[18]}</span><span>{t[15]}: {Math.round(r.unknown)} m</span></button>)}</div>}
  {current&&<div className="route-summary"><ul>{detail(current).map(s=><li key={s}>{s}</li>)}</ul><AccessNarrator text={[t[8],Math.round(current.distance)+' m',...detail(current),t[19]].join('. ')} lang={lang} auto={speech}/></div>}
  <p className="visitor-notice">{t[19]}</p><small>{t[30]} · {t[31]}</small>
 </section>;
}
