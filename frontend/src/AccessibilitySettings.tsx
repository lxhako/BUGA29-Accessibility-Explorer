import {accessibilityText,defaults,type Preferences} from './accessibilityPreferences';
import AccessProfiles,{layoutText} from './AccessProfiles';
export default function AccessibilitySettings({prefs,onChange,lang,onClose}:{prefs:Preferences;onChange:(v:Preferences)=>void;lang:string;onClose:()=>void}){
 const w=accessibilityText(lang);
 const flags=['contrast','simple','markers','motion','speech','list'] as const;
 return <section className="access-settings rounded-xl border border-slate-300 bg-white p-3 space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-lg">{w[0]}</h3><button className="rounded-lg border px-3 py-2" onClick={onClose}>{layoutText(lang)[5]}</button></div>
 <AccessProfiles prefs={prefs} onChange={onChange} lang={lang}/>
 <label className="block">{w[8]}<select className="block w-full rounded-lg border p-2" value={prefs.font} onChange={e=>onChange({...prefs,font:e.target.value as Preferences['font']})}>{(['standard','large','extra'] as const).map((v,i)=><option key={v} value={v}>{w[9+i]}</option>)}</select></label>
 {flags.map((flag,i)=><label key={flag} className="flex items-center gap-2 min-h-11"><input type="checkbox" checked={prefs[flag]} onChange={e=>onChange({...prefs,[flag]:e.target.checked})}/>{w[12+i]}</label>)}
 <button className="rounded-lg border px-3 py-2" onClick={()=>onChange({...defaults})}>{w[18]}</button><p className="text-xs">{w[36]}</p>
 </section>;
}
