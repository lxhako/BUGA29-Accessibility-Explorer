import {Accessibility,Footprints,EyeOff,Eye,Ear,Brain,Headphones,Check} from 'lucide-react';
import {accessibilityText,profileIds,type Preferences,type Profile} from './accessibilityPreferences';
const icons=[Accessibility,Footprints,EyeOff,Eye,Ear,Brain,Headphones];
export function toggleProfile(prefs:Preferences,id:Profile):Preferences{
 return {...prefs,profiles:prefs.profiles.includes(id)?prefs.profiles.filter(p=>p!==id):[...prefs.profiles,id]};
}
export default function AccessProfiles({prefs,onChange,lang,compact=false}:{prefs:Preferences;onChange:(p:Preferences)=>void;lang:string;compact?:boolean}){
 const w=accessibilityText(lang);
 return <div className={compact?'access-profile-rail':'access-profile-grid'} role="group" aria-label={w[0]}>{profileIds.map((id,i)=>{
  const Icon=icons[i],active=prefs.profiles.includes(id);
  return <button type="button" className="access-profile" key={id} aria-pressed={active} onClick={()=>onChange(toggleProfile(prefs,id))}><Icon size={21} aria-hidden="true"/><span>{w[i+1]}</span>{active&&<Check size={15} className="profile-check" aria-hidden="true"/>}</button>;
 })}</div>;
}
