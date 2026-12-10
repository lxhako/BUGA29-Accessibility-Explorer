import {accessibilityText,defaults,profileIds,type Preferences} from './accessibilityPreferences';
export default function AccessibilitySettings({prefs,onChange,lang}:{prefs:Preferences;onChange:(v:Preferences)=>void;lang:string}){
 const w=accessibilityText(lang);
 const flags=['contrast','simple','markers','motion','speech','list'] as const;
 return <section className="access-settings rounded-xl border border-slate-300 bg-white p-3 space-y-3">
 <h3 className="font-bold">{w[0]}</h3>
 <fieldset className="space-y-1"><legend className="sr-only">{w[0]}</legend>{profileIds.map((id,i)=><label key={id} className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={prefs.profiles.includes(id)} onChange={e=>onChange({...prefs,profiles:e.target.checked?[...prefs.profiles,id]:prefs.profiles.filter(p=>p!==id)})}/>{w[i+1]}</label>)}</fieldset>
 <label className="block">{w[8]}<select className="block w-full rounded-lg border p-2" value={prefs.font} onChange={e=>onChange({...prefs,font:e.target.value as Preferences['font']})}>{(['standard','large','extra'] as const).map((v,i)=><option key={v} value={v}>{w[9+i]}</option>)}</select></label>
 {flags.map((flag,i)=><label key={flag} className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={prefs[flag]} onChange={e=>onChange({...prefs,[flag]:e.target.checked})}/>{w[12+i]}</label>)}
 <button className="rounded-lg border px-3 py-2" onClick={()=>onChange({...defaults})}>{w[18]}</button><p className="text-xs">{w[36]}</p>
 </section>;
}
