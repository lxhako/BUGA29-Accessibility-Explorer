import {useEffect,useMemo,useState} from 'react';
import {Route as RouteIcon,MapPin,LocateFixed} from 'lucide-react';
import {assessRoutes,findApproach,inspectMobilityRoutes,type Network,type Route} from './routing';
import {routeText} from './routeCopy';
import {stopText} from './routePresentation';
import type {Coordinate} from './visitor';
import {accessibilityText,profileIds,type Profile} from './accessibilityPreferences';
import AccessNarrator from './AccessNarrator';
import AccessProfiles from './AccessProfiles';
import {defaults} from './accessibilityPreferences';
export type Start={point:Coordinate;title:string;demo?:'entrance'|'nearby'};
type Props={lang:string;obstacle?:boolean;network:Network|null;status:'loading'|'ready'|'error';demoStart:Start|null;onReload:()=>void;end:Start;start:Start|null;gps:Start|null;choices:Start[];profiles:Profile[];onStart:(s:Start)=>void;onPick:()=>void;onPickDestination:()=>void;picking:boolean;pickingDestination:boolean;onRoutes:(r:Route[],id:string|null)=>void;onClose:()=>void;speech:boolean};
export default function RoutePlanner({lang,obstacle=false,network,status,demoStart,onReload,end,start,gps,choices,profiles,onStart,onPick,onPickDestination,picking,pickingDestination,onRoutes,onClose,speech}:Props){
 const t=routeText(lang),a=accessibilityText(lang);
 const [mode,setMode]=useState<'walk'|'profile'>(profiles.length?'profile':'walk'),[routes,setRoutes]=useState<Route[]>([]),[selected,setSelected]=useState<string|null>(null);
 const [chosenProfiles,setChosenProfiles]=useState<Profile[]>(profiles);
 const active=mode==='profile'?chosenProfiles:[];
 const profileKey=mode+':'+active.join(',');
 const [reason,setReason]=useState<ReturnType<typeof assessRoutes>['reason']|'approach'|'obstacle'|'progress'|null>(null);
 const blockedDestination=obstacle&&(active.includes('wheelchair')||active.includes('mobility'));
 const calculate=()=>{if(!network||!start||mode==='profile'&&!chosenProfiles.length){setRoutes([]);setSelected(null);onRoutes([],null);setReason(null);return;}const result=blockedDestination?{routes:[] as Route[],reason:'obstacle' as const}:assessRoutes(network,start.point,end.point,active);const diagnostic=!result.routes.length&&result.reason!=='same-point'?inspectMobilityRoutes(network,start.point,end.point,active,blockedDestination):[];const approach=!result.routes.length&&!diagnostic.length&&result.reason!=='same-point'?findApproach(network,start.point,end.point,active,blockedDestination):[];const found=diagnostic.length?diagnostic:approach.length?approach:result.routes;setReason(diagnostic.length?'progress':approach.length?'approach':result.reason);setRoutes(found);setSelected(found[0]?.id??null);onRoutes(found,found[0]?.id??null);};
 const demo=demoStart;
 const useDemo=()=>{if(demo)onStart(demo);};
 useEffect(()=>{if(!start&&!picking&&demo)useDemo();},[demo,start,picking]);
 const startLabel=start?.demo?t[start.demo==='entrance'?33:34]:start?.title;
 useEffect(calculate,[network,start,end.point[0],end.point[1],profileKey,blockedDestination]);
 const choose=(id:string)=>{setSelected(id);onRoutes(routes,id);};
 const stopLabel=(r:Route)=>stopText(r,t);
 const detail=(r:Route)=>r.progress?[t[62]+': '+Math.round(r.progress.prefixDistance)+' m',t[63]+': '+Math.round(r.progress.remainingDistance)+' m',t[64]+': '+stopLabel(r),t[15]+': '+Math.round(r.progress.prefixUnknown)+' m',t[17]+': '+Math.round(r.startGap)+' m / '+Math.round(r.endGap)+' m',t[65]]:[...(r.approachOnly?[t[59],t[61]+': '+Math.round(r.remainingGap??0)+' m']:[]),t[12]+': '+Math.round(r.stairs)+' m',t[13]+': '+Math.round(r.rough)+' m',t[14]+': '+Math.round(r.steep)+' m',t[26]+': '+r.barriers,t[15]+': '+Math.round(r.unknown)+' m',r.gradeKnown?t[16]+': +'+Math.round(r.ascent)+' m / -'+Math.round(r.descent)+' m':t[27],t[17]+': '+Math.round(r.startGap)+' m / '+Math.round(r.endGap)+' m',t[20]+': '+r.turns,...(r.terrainMax!==undefined?[t[46]+': '+r.terrainMax.toFixed(1)+'%',t[47]+': '+Math.round((r.terrainCovered??0)/r.distance*100)+'%']:[]),...(network?.cadEvidence?[t[48]+': '+Math.round(r.cadCaution??0)+' m']:[])];
 const current=routes.find(r=>r.id===selected);
 const progress=current?.progress;
 const percentage=progress&&current?.distance?Math.min(100,Math.max(0,progress.prefixDistance/current.distance*100)):0;
 return <section className="route-planner" aria-label={t[0]}>
  <div className="route-heading route-title"><h2>{t[0]}</h2><button className="visitor-button" onClick={onClose}>{t[21]}</button></div>
  {current&&<section className="route-overview" aria-live="polite"><div className="route-overview-heading"><div><p className="visitor-kicker">{t[81]}</p><h3>{progress?t[74]:current.approachOnly?t[57]:t[8]+' '+(routes.indexOf(current)+1)}</h3></div><strong className="route-total">{Math.round(current.distance)} <small>m</small></strong></div>{progress?<><div className="route-distance-grid"><div><strong>{Math.round(progress.prefixDistance)} m</strong><span>{t[82]}</span></div><div><strong>{Math.round(progress.remainingDistance)} m</strong><span>{t[83]}</span></div></div><div className="route-progress-track" aria-hidden="true"><div style={{width:percentage+'%'}}/><i style={{left:percentage+'%'}} className={progress.uncertain?'check':'restricted'}/></div><div className={'route-stop-message '+(progress.uncertain?'check':'restricted')}><span className="route-stop-symbol" aria-hidden="true">!</span><div><strong>{stopLabel(current)}</strong><p>{t[88]}</p></div></div></>:<p>{current.approachOnly?t[59]:current.conditional?t[54]:t[81]}</p>}</section>}
  <div className="route-input-grid"><div className="route-heading route-endpoint"><p><strong>{t[29]}:</strong> {end.title}</p><button className="visitor-button" aria-pressed={pickingDestination} onClick={onPickDestination}><MapPin size={18}/>{t[55]}</button></div>{pickingDestination&&<p role="status">{t[56]}</p>}
  <label>{t[1]}<select value={start&&!start.demo?choices.findIndex(s=>s.point[0]===start.point[0]&&s.point[1]===start.point[1]).toString():'-1'} onChange={e=>{const s=choices[Number(e.target.value)];if(s)onStart(s);}}><option value="-1">{startLabel??t[4]}</option>{choices.map((s,i)=><option key={i} value={i}>{s.title}</option>)}</select></label></div>
  {start?.demo&&<p className="visitor-notice" role="status">{t[36]}</p>}{status==='ready'&&!demo&&<p role="status">{t[37]}</p>}
  <div className="route-controls">{demo&&<button className="visitor-button" onClick={useDemo}><MapPin size={18}/>{t[35]}</button>}{gps&&<button className="visitor-button" onClick={()=>onStart(gps)}><LocateFixed size={18}/>{t[2]}</button>}<button className="visitor-button" aria-pressed={picking} onClick={onPick}><MapPin size={18}/>{t[3]}</button></div>
  {picking&&<p role="status">{t[4]}</p>}
  <div className="route-controls"><button className="visitor-button" aria-pressed={mode==='walk'} onClick={()=>setMode('walk')}>{t[5]}</button><button className="visitor-button" aria-pressed={mode==='profile'} onClick={()=>setMode('profile')}>{t[6]}</button></div>
  {mode==='profile'&&<><AccessProfiles prefs={{...defaults,profiles:chosenProfiles}} onChange={p=>setChosenProfiles(p.profiles)} lang={lang}/>{chosenProfiles.includes('hearing')&&<p>{t[32]}</p>}</>}
  <button className="route-primary" disabled={status==='loading'||!!network&&!start||mode==='profile'&&!chosenProfiles.length} onClick={()=>{if(network)calculate();else onReload();}}><RouteIcon size={19}/>{t[7]}</button>
  {status==='loading'&&<p role="status">{t[10]}</p>}{status==='error'&&<p role="alert">{t[11]}</p>}{blockedDestination&&<p className="visitor-notice" role="status">{t[58]}</p>}{reason==='approach'&&<p className="visitor-notice" role="status">{t[59]}</p>}{status==='ready'&&start&&!routes.length&&reason&&<p role="status">{t[reason==='profile-blocked'?40:reason==='off-network'?41:reason==='same-point'?42:reason==='obstacle'?60:9]}</p>}{reason==='conditional'&&<p className="visitor-notice" role="status">{t[54]}</p>}
  {routes.length>1&&<div className="route-results"><h3>{t[84]}</h3>{routes.map((r,i)=><button className="route-option" key={r.id} aria-pressed={selected===r.id} onClick={()=>choose(r.id)}><strong>{t[8]} {i+1} · {Math.round(r.distance)} m</strong>{r.progress?<><span>{t[62]}: {Math.round(r.progress.prefixDistance)} m</span><span>{t[64]}: {stopLabel(r)}</span><span>{t[63]}: {Math.round(r.progress.remainingDistance)} m</span></>:<><span>{r.conditional?t[44]:r.stairs?Math.round(r.stairs)+' m · '+t[12]:t[18]}</span><span>{t[15]}: {Math.round(r.unknown)} m</span></>}{r.approachOnly&&<span>{t[61]}: {Math.round(r.remainingGap??0)} m</span>}</button>)}</div>}
  {current&&<div className="route-summary"><details><summary>{t[79]}</summary><ul>{detail(current).map(s=><li key={s}>{s}</li>)}</ul></details><AccessNarrator text={[t[8],Math.round(current.distance)+' m',...detail(current),...(current.conditional?[t[54]]:[]),t[19]].join('. ')} lang={lang} auto={speech}/></div>}
  <details><summary>{t[52]}</summary><p>{network?.terrain?.status==='ready'?t[53]:t[49]}</p>{!network?.cadEvidence&&<p>{t[50]}</p>}<p>{t[51]}</p></details>
  <p className="visitor-notice">{t[19]}</p><small>{t[30]} · {t[31]}</small>
 </section>;
}
