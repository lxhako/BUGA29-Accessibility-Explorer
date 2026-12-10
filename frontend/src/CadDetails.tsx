import {cadCategoryLabel,cadColors,cadUi,cadViewWords,type CadFeature} from './cad';
import {anchor,metres,visitorWords} from './visitor';
import GoogleEvidence from './GoogleEvidence';
import {rawGradient} from './analysis';
import {extraWords} from './extraWords';
import type {Place} from './types';
export default function CadDetails({feature,lang,sourceCrs,originals,places,onOriginal,onPlace,onLocate,onBack}:{feature:CadFeature;lang:string;sourceCrs:string|null;originals:CadFeature[];places:Place[];onOriginal:(f:CadFeature)=>void;onPlace:(p:Place)=>void;onLocate:()=>void;onBack:()=>void}){
 const w=cadUi[lang]??cadUi.en,p=feature.properties,v=visitorWords[lang]??visitorWords.en;
 const unknown=w[12],words=cadViewWords[lang]??cadViewWords.en,first=anchor(feature);
 const nearby=places.map(x=>({place:x,d:metres(first,[x.lon,x.lat])})).filter(x=>x.d<=50).sort((a,b)=>a.d-b.d).slice(0,5);
 const ids=new Set(p.groupIds??[]),members=ids.size?originals.filter(f=>ids.has(f.properties.id)):[];
 const rows=[[w[17],p.id],[w[7],p.layer],[w[8],p.entity],[w[18],sourceCrs??unknown],[w[10],p.zMin!=null&&p.zMax!=null?p.zMin.toFixed(3)+' – '+p.zMax.toFixed(3):unknown],[w[11],p.lengthM!=null?p.lengthM.toFixed(2):unknown],[v[14],p.zStart!=null&&p.zEnd!=null&&feature.geometry.type==='LineString'?(p.zEnd-p.zStart).toFixed(3):unknown],[w[9],p.annotation??unknown],[words[23],first.map(x=>x.toFixed(7)).join(', ')]];
 const ex=extraWords(lang),gradient=rawGradient(feature);
 const btn='rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold';
 return <section className="rounded-2xl border border-slate-200 bg-white p-4">
  <p className="text-xs font-semibold text-slate-500">{p.groupCount?v[9]:w[6]} · DWG</p>
  <h3 className="mt-2 text-xl font-bold" style={{color:cadColors[p.category]}}>{cadCategoryLabel(p.category,lang)}</h3>
  {p.groupCount?<><p className="mt-3 text-sm">{v[10]}: {p.groupCount}</p><p className="mt-2 text-xs text-slate-600">{v[22]}</p><details className="mt-3"><summary className="cursor-pointer text-sm font-bold">{v[11]}</summary><div className="mt-2 max-h-56 overflow-auto space-y-1">{members.map(f=><button key={f.properties.id} className={btn+' block w-full text-left'} onClick={()=>onOriginal(f)}>{f.properties.id} · {f.properties.entity}</button>)}</div></details></>:<><dl className="mt-4 space-y-3 text-sm">{rows.map(([k,x])=><div key={k}><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd className="break-words whitespace-pre-wrap">{x}</dd></div>)}</dl><p className="mt-3 text-xs text-slate-600">{v[15]}</p>{p.annotation&&<p className="mt-2 text-xs text-slate-600">{w[19]}</p>}</>}
  <div className="mt-4 flex flex-wrap gap-2"><button className={btn} onClick={onLocate}>{words[18]}</button><button className={btn} onClick={onBack}>{words[19]}</button><a className={btn} href={'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+first[1]+','+first[0]} target="_blank" rel="noopener noreferrer">{v[13]}</a><a className={btn} href={'https://www.google.com/maps/search/?api=1&query='+first[1]+','+first[0]} target="_blank" rel="noopener noreferrer">{v[23]}</a></div>
  <section className="mt-4 rounded-xl border border-slate-200 p-3"><h4 className="font-bold text-sm">{ex[10]}</h4><p className="mt-2 text-sm">{ex[14]}: {gradient?gradient.percent.toFixed(2)+'%':ex[19]}</p>{p.category==='entrances'&&<dl className="mt-2 space-y-1 text-sm">{[16,17,18].map(i=><div key={i}>{ex[i]}: {ex[19]}</div>)}</dl>}<p className="mt-2 text-xs text-slate-600">{ex[15]}</p></section>
  <GoogleEvidence key={p.id} point={first} lang={lang}/>
  <h4 className="mt-4 text-sm font-bold">{v[12]}</h4>{nearby.length?nearby.map(({place,d})=><button key={place.id} className={btn+' mt-2 block w-full text-left'} onClick={()=>onPlace(place)}>{place.name} · {Math.round(d)} m</button>):<p className="mt-2 text-xs">{v[20]}</p>}
  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{w[13]}</p>
 </section>;
}
