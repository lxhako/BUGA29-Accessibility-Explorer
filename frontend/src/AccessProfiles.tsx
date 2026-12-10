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
export const layoutText=(lang:string)=>({en:['Phone view','Desktop view','Map','Settings','Expand panel','Return to map','Selected profiles','No profiles selected'],de:['Smartphone-Ansicht','Desktop-Ansicht','Karte','Einstellungen','Bereich erweitern','Zur Karte','Aktive Profile','Keine Profile ausgewählt'],el:['Προβολή κινητού','Προβολή υπολογιστή','Χάρτης','Ρυθμίσεις','Επέκταση','Πίσω στον χάρτη','Ενεργά προφίλ','Κανένα προφίλ'],sq:['Pamje telefoni','Pamje kompjuteri','Hartë','Cilësime','Zgjero panelin','Kthehu në hartë','Profile aktive','Asnjë profil'],it:['Vista telefono','Vista desktop','Mappa','Impostazioni','Espandi pannello','Torna alla mappa','Profili attivi','Nessun profilo'],es:['Vista móvil','Vista escritorio','Mapa','Ajustes','Ampliar panel','Volver al mapa','Perfiles activos','Sin perfiles'],fr:['Vue mobile','Vue ordinateur','Carte','Réglages','Agrandir le panneau','Retour à la carte','Profils actifs','Aucun profil']} as Record<string,string[]>)[lang]??['Phone view','Desktop view','Map','Settings','Expand panel','Return to map','Selected profiles','No profiles selected'];
