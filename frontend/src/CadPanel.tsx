import {useRef,useState} from 'react';
import {cadWords,cadAutoWords,maxCadBytes,validateCad,type CadSurvey,type CadAutoState} from './cad';

type Props={lang:string;survey:CadSurvey|null;show:boolean;layer:string;onSurvey:(v:CadSurvey|null)=>void;onShow:(v:boolean)=>void;onLayer:(v:string)=>void;onZoom:()=>void;autoState:CadAutoState;onReload:()=>void};
export default function CadPanel(p:Props){
 const w=cadWords[p.lang]??cadWords.en;
 const auto=cadAutoWords[p.lang]??cadAutoWords.en;
 const generation=useRef(0);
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
  <button type="button" className={btn+' mt-2'} disabled={p.autoState==='loading'||state==='loading'} onClick={()=>{generation.current++;setState('empty');p.onReload();}}>{auto[5]}</button>
  <label className="mt-3 block text-sm font-semibold" htmlFor="cad-file">{w[2]}</label>
  <input id="cad-file" className="mt-2 w-full text-sm" type="file" accept=".geojson,application/geo+json,application/json" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void load(f);}}/>
  <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={p.show} disabled={!p.survey} onChange={e=>p.onShow(e.target.checked)}/><span className="h-1 w-5 rounded bg-violet-600"/>{w[3]}</label>
  <label htmlFor="cad-layer" className="mt-3 block text-xs font-semibold">{w[4]}</label>
  <select id="cad-layer" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-sm" value={p.layer} disabled={!p.survey} onChange={e=>p.onLayer(e.target.value)}><option value="">{w[5]}</option>{p.survey?.layers.map(l=><option key={l} value={l}>{l}</option>)}</select>
  <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={btn} disabled={!p.survey||!p.show} onClick={p.onZoom}>{w[6]}</button><button type="button" className={btn} disabled={!p.survey&&state==='empty'&&p.autoState!=='loading'} onClick={clear}>{w[7]}</button></div>
  <p className="mt-2 text-xs text-slate-600" role="status" aria-live="polite">{state==='loading'?w[11]:state==='error'?w[10]:p.survey?w[9]+': '+p.survey.collection.features.length+' / '+p.survey.layers.length+' CAD':w[8]}</p>
 </section>;
}
