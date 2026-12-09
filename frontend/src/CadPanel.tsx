import {useRef,useState} from 'react';
import {cadWords,cadAutoWords,maxCadBytes,validateCad,cadUi,cadCategories,cadColors,cadCategoryLabel,type CadSurvey,type CadAutoState,type CadCategory,type CadFeature} from './cad';

type Props={lang:string;survey:CadSurvey|null;show:boolean;layer:string;onSurvey:(v:CadSurvey|null)=>void;onShow:(v:boolean)=>void;onLayer:(v:string)=>void;onZoom:()=>void;autoState:CadAutoState;onReload:()=>void;enabled:CadCategory[];onEnabled:(v:CadCategory[])=>void;visible:CadFeature[];onSelect:(v:CadFeature)=>void};
export default function CadPanel(p:Props){
 const w=cadWords[p.lang]??cadWords.en;
 const auto=cadAutoWords[p.lang]??cadAutoWords.en;
 const ui=cadUi[p.lang]??cadUi.en;
 const generation=useRef(0);
 const [page,setPage]=useState(0);
 const safePage=Math.min(page,Math.max(0,Math.ceil(p.visible.length/30)-1));
 const [state,setState]=useState<'empty'|'loading'|'error'>('empty');
 const clear=()=>{generation.current++;p.onSurvey(null);p.onShow(false);p.onLayer('');setState('empty');};
 const load=async(file:File)=>{
  const token=++generation.current;
  p.onSurvey(null);p.onShow(false);p.onLayer('');setState('loading');
  try{
   if(file.size>maxCadBytes)throw Error('File too large');
   const survey=validateCad(JSON.parse(await file.text()));
   if(token!==generation.current)return;
   p.onSurvey(survey);p.onShow(true);setState('empty');
  }catch{if(token===generation.current)setState('error');}
 };
 const btn='rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50';
 return <section className="rounded-2xl border border-slate-200 bg-white p-4">
  <h3 className="font-bold">{w[0]}</h3>
  <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{w[1]}</p>
  {p.autoState!=='manual'&&<p className="mt-2 text-xs text-slate-600" role="status" aria-live="polite">{auto[({loading:0,loaded:1,missing:2,error:3} as const)[p.autoState]]}</p>}
  <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={p.show} disabled={!p.survey} onChange={e=>p.onShow(e.target.checked)}/>{w[3]}</label>
  <div className="mt-4 flex items-center justify-between gap-2"><h4 className="text-sm font-bold">{ui[0]}</h4><div className="flex gap-2"><button type="button" className={btn} onClick={()=>p.onEnabled([...cadCategories])}>{ui[1]}</button><button type="button" className={btn} onClick={()=>p.onEnabled([])}>{ui[2]}</button></div></div>
  <p className="mt-2 text-xs text-slate-500">{ui[4]}</p>
  <div className="mt-3 space-y-2">{cadCategories.filter(c=>p.survey?.counts[c]).map(c=><label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.enabled.includes(c)} onChange={e=>p.onEnabled(e.target.checked?[...p.enabled,c]:p.enabled.filter(x=>x!==c))}/><span className="h-1 w-5 shrink-0 rounded" style={{backgroundColor:cadColors[c]}}/><span className="flex-1">{cadCategoryLabel(c,p.lang)}</span><span className="text-xs text-slate-500">{p.survey?.counts[c]}</span></label>)}</div>
  <p className="mt-3 text-xs text-slate-600" role="status">{ui[14]}: {p.visible.length} / {p.survey?.collection.features.length??0}</p>
  <button type="button" className={btn+' mt-3 w-full'} disabled={!p.survey||!p.show} onClick={p.onZoom}>{w[6]}</button>
  <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">{ui[15]}</summary><div className="mt-2 max-h-60 space-y-1 overflow-auto">{p.visible.slice(safePage*30,safePage*30+30).map(f=><button type="button" key={f.properties.id} className="block w-full rounded border border-slate-200 p-2 text-left text-xs" onClick={()=>p.onSelect(f)}>{f.properties.id} · {cadCategoryLabel(f.properties.category,p.lang)} · {f.properties.entity}</button>)}</div><div className="mt-2 flex items-center justify-between"><button type="button" className={btn} disabled={safePage===0} onClick={()=>setPage(safePage-1)}>‹</button><span className="text-xs">{safePage+1} / {Math.max(1,Math.ceil(p.visible.length/30))}</span><button type="button" className={btn} disabled={(safePage+1)*30>=p.visible.length} onClick={()=>setPage(safePage+1)}>›</button></div></details>
  <details className="mt-4 border-t border-slate-200 pt-3" open={!p.survey?true:undefined}><summary className="cursor-pointer text-sm font-semibold">{ui[3]}</summary>
  <button type="button" className={btn+' mt-2'} disabled={p.autoState==='loading'||state==='loading'} onClick={()=>{generation.current++;setState('empty');p.onReload();}}>{auto[5]}</button>
  <label className="mt-3 block text-sm font-semibold" htmlFor="cad-file">{w[2]}</label>
  <input id="cad-file" className="mt-2 w-full text-sm" type="file" accept=".geojson,application/geo+json,application/json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f);}}/>
  <label htmlFor="cad-layer" className="mt-3 block text-xs font-semibold">{w[4]}</label>
  <select id="cad-layer" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-sm" value={p.layer} disabled={!p.survey} onChange={e=>p.onLayer(e.target.value)}><option value="">{w[5]}</option>{p.survey?.layers.map(l=><option key={l} value={l}>{l}</option>)}</select>
  <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={btn} disabled={!p.survey&&state==='empty'&&p.autoState!=='loading'} onClick={clear}>{w[7]}</button></div>
  <p className="mt-2 text-xs text-slate-600" role="status" aria-live="polite">{state==='loading'?w[11]:state==='error'?w[10]:p.survey?w[9]+': '+p.survey.collection.features.length+' / '+p.survey.layers.length+' CAD':w[8]}</p>
  </details>
 </section>;
}
