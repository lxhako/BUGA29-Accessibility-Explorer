import {useEffect,useState} from 'react';
import {accessibilityText} from './accessibilityPreferences';
export default function AccessNarrator({text,lang,auto}:{text:string;lang:string;auto:boolean}){
 const w=accessibilityText(lang),[error,setError]=useState(false);
 const speak=()=>{
  if(!('speechSynthesis' in window)){setError(true);return;}
  const synth=window.speechSynthesis;const voice=synth.getVoices().find(v=>v.lang.toLowerCase().split('-')[0]===lang);
  if(!voice){setError(true);return;}
  setError(false);synth.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang=voice.lang;utterance.voice=voice;utterance.rate=.9;utterance.onerror=e=>{if(e.error!=='canceled'&&e.error!=='interrupted')setError(true);};synth.speak(utterance);
 };
 useEffect(()=>{if(auto&&text)speak();return()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();};},[text,lang,auto]);
 return <div className="flex flex-wrap gap-2"><button className="rounded-lg border px-3 py-2" onClick={speak}>{w[20]}</button><button className="rounded-lg border px-3 py-2" onClick={()=>{if('speechSynthesis' in window)window.speechSynthesis.cancel();}}>{w[21]}</button>{error&&<p role="status" className="text-sm">{w[22]}</p>}</div>;
}
