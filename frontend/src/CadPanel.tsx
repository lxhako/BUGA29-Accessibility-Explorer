import {useMemo,useRef,useState} from 'react';
import {cadWords,cadAutoWords,maxCadBytes,validateCad,cadUi,cadCategories,cadColors,cadCategoryLabel,cadViewWords,cadModes,searchCad,simpleWords,type CadSurvey,type CadAutoState,type CadView,type CadMode,type CadFeature} from './cad';

type Props={lang:string;survey:CadSurvey|null;show:boolean;layer:string;onSurvey:(v:CadSurvey|null)=>void;onShow:(v:boolean)=>void;onLayer:(v:string)=>void;onZoom:()=>void;autoState:CadAutoState;onReload:()=>void;view:CadView;onMode:(v:Exclude<CadMode,'custom'>)=>void;onView:(v:CadView)=>void;visible:CadFeature[];filtered:CadFeature[];band:number;labels:boolean;onLabels:(v:boolean)=>void;onSelect:(v:CadFeature)=>void};
export default function CadPanel(p:Props){
 const w=cadWords[p.lang]??cadWords.en;
 const auto=cadAutoWords[p.lang]??cadAutoWords.en;
 const ui=cadUi[p.lang]??cadUi.en;
 const words=cadViewWords[p.lang]??cadViewWords.en;
 const simple=simpleWords[p.lang]??simpleWords.en;
 const generation=useRef(0);
 const [page,setPage]=useState(0);
 const [query,setQuery]=useState(''),[onlyAnnotations,setOnlyAnnotations]=useState(false);
 const matches=useMemo(()=>searchCad(p.survey?.collection.features??[],query,p.lang,onlyAnnotations).filter(f=>p.view.enabled.includes(f.properties.category)&&(!p.layer||p.layer===f.properties.layer)&&p.show&&(p.view.annotations||f.properties.annotation===null)),[p.survey,query,p.lang,onlyAnnotations,p.view,p.layer,p.show]);
 const safePage=Math.min(page,Math.max(0,Math.ceil(matches.length/30)-1));
 const change=(changes:Partial<CadView>)=>p.onView({...p.view,...changes,mode:'custom'});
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
  <fieldset className="mt-4 space-y-2"><legend className="mb-2 text-sm font-bold">{words[0]}</legend>{cadModes.slice(0,3).map((mode,i)=><label key={mode} className={'flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 '+(p.view.mode===mode?'border-emerald-500 bg-emerald-50':'border-slate-200')}><input name="cad-mode" type="radio" className="mt-1 accent-emerald-800" checked={p.view.mode===mode} onChange={()=>p.onMode(mode as Exclude<CadMode,'custom'>)}/><span><strong className="block text-sm">{words[i+1]}</strong><span className="text-xs text-slate-500">{words[i+5]}</span></span></label>)}{p.view.mode==='custom'&&<p className="text-xs font-semibold text-slate-500">{words[4]}</p>}</fieldset>
  <div className="mt-3 flex flex-wrap gap-2">{cadCategories.filter(c=>p.view.enabled.includes(c)&&p.survey?.counts[c]).map(c=><span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2 py-1 text-xs"><span className="size-2 rounded-full" style={{backgroundColor:cadColors[c]}}/>{cadCategoryLabel(c,p.lang)}</span>)}</div>
  <button type="button" className={btn+' mt-3 w-full'} disabled={!p.survey||!p.show} onClick={p.onZoom}>{w[6]}</button>
  <details className="mt-4 border-t border-slate-200 pt-3"><summary className="cursor-pointer text-sm font-bold">{simple[5]}</summary>
  <div className="mt-4 flex items-center justify-between gap-2"><h4 className="text-sm font-bold">{ui[0]}</h4><div className="flex gap-2"><button type="button" className={btn} onClick={()=>change({enabled:[...cadCategories]})}>{ui[1]}</button><button type="button" className={btn} onClick={()=>change({enabled:[]})}>{ui[2]}</button></div></div>
  <p className="mt-2 text-xs text-slate-500">{ui[4]}</p>
  <div className="mt-3 space-y-2">{cadCategories.filter(c=>p.survey?.counts[c]).map(c=><label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.view.enabled.includes(c)} onChange={e=>change({enabled:e.target.checked?[...p.view.enabled,c]:p.view.enabled.filter(x=>x!==c)})}/><span className="h-1 w-5 shrink-0 rounded" style={{backgroundColor:cadColors[c]}}/><span className="flex-1">{cadCategoryLabel(c,p.lang)}</span><span className="text-xs text-slate-500">{p.survey?.counts[c]}</span></label>)}</div>
  <div className="mt-3 space-y-2 text-sm"><label className="flex gap-2"><input type="checkbox" checked={p.view.adaptive} onChange={e=>p.onView({...p.view,adaptive:e.target.checked})}/>{words[8]}</label><label className="flex gap-2"><input type="checkbox" checked={p.view.annotations} onChange={e=>p.onView({...p.view,annotations:e.target.checked})}/>{words[9]}</label><label className="flex gap-2"><input type="checkbox" checked={p.labels} disabled={!p.view.annotations} onChange={e=>p.onLabels(e.target.checked)}/>{words[24]}</label></div>
  <div className="mt-3 space-y-1 text-xs text-slate-600" role="status"><p>{words[15]}: {p.visible.length}</p><p>{words[16]}: {p.filtered.length}</p><p>{words[17]}: {p.survey?.collection.features.length??0}</p>{p.view.adaptive&&p.band<3&&<p className="font-medium">{words[10]} {p.view.annotations?words[21]:''}</p>}</div>
  </details>
  <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">{ui[15]}</summary><label className="mt-2 block text-xs font-medium" htmlFor="cad-search">{words[12]}</label><input id="cad-search" type="search" className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-sm" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/><label className="mt-2 flex gap-2 text-xs"><input type="checkbox" checked={onlyAnnotations} onChange={e=>{setOnlyAnnotations(e.target.checked);setPage(0);}}/>{words[13]}</label><p className="mt-2 text-xs text-slate-500">{words[14]}: {matches.length}</p><div className="mt-2 max-h-60 space-y-1 overflow-auto">{matches.slice(safePage*30,safePage*30+30).map(f=><button type="button" key={f.properties.id} className="block w-full rounded border border-slate-200 p-2 text-left text-xs" onClick={()=>p.onSelect(f)}>{f.properties.id} · {cadCategoryLabel(f.properties.category,p.lang)} · {f.properties.entity}{f.properties.annotation&&<span className="mt-1 block truncate text-slate-600">{f.properties.annotation}</span>}</button>)}</div><div className="mt-2 flex items-center justify-between"><button type="button" className={btn} disabled={safePage===0} onClick={()=>setPage(safePage-1)}>‹</button><span className="text-xs">{safePage+1} / {Math.max(1,Math.ceil(matches.length/30))}</span><button type="button" className={btn} disabled={(safePage+1)*30>=matches.length} onClick={()=>setPage(safePage+1)}>›</button></div></details>
  {p.survey&&<details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">{words[25]}</summary><div className="mt-2 space-y-1 text-xs text-slate-600"><p>{words[26]}: {p.survey.collection.features.filter(f=>f.properties.zMin!==null).length}</p><p>{words[27]}: {p.survey.collection.features.filter(f=>f.properties.annotation!==null).length}</p><p>{ui[18]}: {p.survey.sourceCrs??ui[12]}</p><p>{words[20]}</p></div></details>}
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
