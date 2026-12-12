import {useMemo} from 'react';
import {cadCategories,cadColors,cadCategoryLabel,cadViewWords,cadUi,type CadFeature} from './cad';
export default function CadLegend({features,lang,band,adaptive}:{features:CadFeature[];lang:string;band:number;adaptive:boolean}){
 const w=cadViewWords[lang]??cadViewWords.en,u=cadUi[lang]??cadUi.en;
 const categories=useMemo(()=>{const found=new Set(features.map(f=>f.properties.category));return cadCategories.filter(c=>found.has(c));},[features]);
 return <details className="map-float absolute bottom-12 right-14 max-w-[48%] p-2 text-xs">
  <summary className="cursor-pointer font-bold">{w[11]}</summary>
  <div className="mt-2 max-h-44 overflow-auto space-y-1.5 pr-1">{categories.map(c=><div key={c} className="flex items-center gap-2"><span className="h-1 w-5 shrink-0 rounded" style={{backgroundColor:cadColors[c]}}/><span>{cadCategoryLabel(c,lang)}</span></div>)}</div>
  {adaptive&&band<3&&<p className="mt-2 text-slate-600">{w[10]}</p>}
  <p className="mt-2 text-slate-600">{u[4]}</p>
 </details>;
}
