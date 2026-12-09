import {cadCategoryLabel,cadColors,cadUi,cadViewWords,type CadFeature} from './cad';
export default function CadDetails({feature,lang,sourceCrs,onLocate,onBack}:{feature:CadFeature;lang:string;sourceCrs:string|null;onLocate:()=>void;onBack:()=>void}){
 const w=cadUi[lang]??cadUi.en,p=feature.properties;
 const unknown=w[12],words=cadViewWords[lang]??cadViewWords.en;
 const first=feature.geometry.type==='Point'?feature.geometry.coordinates:feature.geometry.coordinates[0];
 const rows=[[w[17],p.id],[w[7],p.layer],[w[8],p.entity],[w[18],sourceCrs??unknown],[w[10],p.zMin!==null&&p.zMax!==null?p.zMin.toFixed(3)+' – '+p.zMax.toFixed(3):unknown],[w[11],p.lengthM!==null?p.lengthM.toFixed(2):unknown],[w[9],p.annotation??unknown],[words[23],first.map(v=>v.toFixed(7)).join(', ')]];
 return <section className="rounded-2xl border border-slate-200 bg-white p-4">
  <p className="text-xs font-semibold text-slate-500">{w[6]} · DWG</p>
  <h3 className="mt-2 text-xl font-bold" style={{color:cadColors[p.category]}}>{cadCategoryLabel(p.category,lang)}</h3>
  <dl className="mt-4 space-y-3 text-sm">{rows.map(([k,v])=><div key={k}><dt className="text-xs font-semibold text-slate-500">{k}</dt><dd className="break-words whitespace-pre-wrap">{v}</dd></div>)}</dl>
  {p.annotation&&<p className="mt-3 text-xs text-slate-600">{w[19]}</p>}
  <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold" onClick={onLocate}>{words[18]}</button><button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold" onClick={onBack}>{words[19]}</button></div>
  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{w[13]}</p>
 </section>;
}
