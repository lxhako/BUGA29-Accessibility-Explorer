import type {CadFeature} from './cad';
import {profile} from './survey3d';
export default function ElevationProfile({feature,lang}:{feature:CadFeature;lang:string}){
 const p=profile(feature);if(p.length<2)return null;
 const zmin=Math.min(...p.map(v=>v.z)),zmax=Math.max(...p.map(v=>v.z)),distance=p.at(-1)!.distance;
 const points=p.map(v=>(12+v.distance/Math.max(distance,.001)*276)+','+(88-(v.z-zmin)/Math.max(zmax-zmin,.001)*76)).join(' ');
 const title=({de:'Rohes Höhenprofil',en:'Raw elevation profile',el:'Υψομετρικό προφίλ',sq:'Profili i lartësisë',it:'Profilo altimetrico',es:'Perfil de elevación',fr:'Profil altimétrique'} as Record<string,string>)[lang]??'Raw elevation profile';
 return <figure className="mt-3 rounded-lg border p-2"><figcaption className="text-sm font-semibold">{title}</figcaption><svg role="img" aria-label={title+' '+zmin.toFixed(2)+' / '+zmax.toFixed(2)+' m'} viewBox="0 0 300 100" className="w-full"><path d="M12 12V88H288" fill="none" stroke="#64748b"/><polyline points={points} fill="none" stroke="#0f766e" strokeWidth="2"/></svg><p className="text-xs">{zmin.toFixed(2)} – {zmax.toFixed(2)} m · {distance.toFixed(2)} m</p></figure>;
}
