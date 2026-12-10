import {useEffect,useRef,useState} from 'react';
import {loadGoogleMap} from './googleMap';
import {get} from './types';
import {extraWords} from './extraWords';
import type {Coordinate} from './visitor';
type Config={enabled:boolean;browser_key:string|null};
const btn='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-emerald-50';
export default function GoogleEvidence({point,lang,name}:{point:Coordinate;lang:string;name?:string}){
 const w=extraWords(lang),[mode,setMode]=useState<'street'|'places'|null>(null),[query,setQuery]=useState(name??'Burg Rheinfels'),[request,setRequest]=useState(''),[status,setStatus]=useState<'loading'|'ready'|'error'|'empty'>('loading');
 const node=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!mode||!node.current||(mode==='places'&&!request))return;
  const host=node.current;let cancelled=false;let panorama:google.maps.StreetViewPanorama|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
  setStatus('loading');host.replaceChildren();
  const run=async()=>{
   try{
    const config=await get<Config>('/api/google-map/config');if(!config.enabled||!config.browser_key)throw Error('missing');
    await loadGoogleMap(config.browser_key);if(cancelled)return;
    if(mode==='street'){
     const lib=await google.maps.importLibrary('streetView') as google.maps.StreetViewLibrary;
     const service=new lib.StreetViewService();
     let result:google.maps.StreetViewResponse;
     try{result=await service.getPanorama({location:{lat:point[1],lng:point[0]},radius:50,preference:google.maps.StreetViewPreference.NEAREST});}
     catch{if(!cancelled)setStatus('empty');return;}
     if(cancelled)return;const id=result.data.location?.pano;if(!id){setStatus('empty');return;}
     panorama=new lib.StreetViewPanorama(host,{pano:id,visible:true,addressControl:true,linksControl:true,motionTracking:false,motionTrackingControl:false,fullscreenControl:true,enableCloseButton:false});
     setStatus('ready');
    }else{
     await google.maps.importLibrary('places');if(cancelled)return;
     const search=document.createElement('gmp-place-search');search.setAttribute('selectable','');search.style.display='block';
     const req=document.createElement('gmp-place-text-search-request');req.setAttribute('max-result-count','5');req.setAttribute('text-query',request+' St. Goar Germany');search.append(req);
     const template=document.createElement('template');template.setAttribute('slot','details-item');
     for(const tag of ['gmp-place-name','gmp-place-address','gmp-place-accessible-entrance-icon'])template.content.append(document.createElement(tag));
     search.append(template,document.createElement('gmp-place-attribution'));
     search.addEventListener('gmp-load',()=>{if(!cancelled){setStatus('ready');clearTimeout(timer);}});
     search.addEventListener('gmp-error',()=>{if(!cancelled){setStatus('error');clearTimeout(timer);}});
     const detail=document.createElement('div');
     search.addEventListener('gmp-select',event=>{
      if(cancelled)return;const place=(event as Event&{place?:{id?:string}}).place;
      if(!place?.id||! /^[A-Za-z0-9_-]{8,256}$/.test(place.id))return;
      const widget=document.createElement('gmp-advanced-place-details');widget.style.display='block';widget.style.height='360px';
      const r=document.createElement('gmp-place-details-place-request');r.setAttribute('place','places/'+place.id);widget.append(r);
      for(const tag of ['gmp-place-name','gmp-place-address','gmp-place-accessible-entrance-icon','gmp-place-opening-hours','gmp-place-feature-list','gmp-place-attribution'])widget.append(document.createElement(tag));
      widget.addEventListener('gmp-error',()=>{if(!cancelled)setStatus('error');});detail.replaceChildren(widget);
     });
     host.append(search,detail);timer=setTimeout(()=>{if(!cancelled)setStatus('error');},20000);
    }
   }catch{if(!cancelled)setStatus('error');}
  };void run();
  return()=>{cancelled=true;clearTimeout(timer);panorama?.setVisible(false);if(panorama)google.maps.event.clearInstanceListeners(panorama);host.replaceChildren();};
 },[mode,request,point[0],point[1]]);
 return <section className="mt-4 border-t border-slate-200 pt-3 space-y-2">
  <div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>{setMode('street');setRequest('');}}>{w[4]}</button><button className={btn} onClick={()=>{setMode('places');setRequest('');}}>{w[0]}</button>{mode&&<button className={btn} onClick={()=>{setMode(null);setRequest('');}}>{w[5]}</button>}</div>
  {mode&&<p className="text-xs text-slate-600">{w[3]}</p>}
  {mode==='places'&&<><p className="text-xs">{w[2]}</p><form className="flex gap-2" onSubmit={e=>{e.preventDefault();if(query.trim())setRequest(query.trim().slice(0,120));}}><input className="min-w-0 flex-1 rounded border p-2 text-sm" value={query} onChange={e=>setQuery(e.target.value)} aria-label={w[1]}/><button className={btn} type="submit">{w[1]}</button></form></>}
  {mode&&(mode==='street'||request)&&<><p role="status" className="text-xs">{status==='loading'?w[6]:status==='error'?w[7]:status==='empty'?w[8]:mode==='street'?w[9]:w[2]}</p><div ref={node} className="w-full overflow-hidden rounded-xl" style={{height:mode==='street'?260:undefined}}/></>}
 </section>;
}
