import {useEffect,useRef,useState} from 'react';
import {markerUrl,communityIcon,communityMarker} from './markerIcons';
import {words} from './interface';
import {markerCodes,measurementFeatures,type Coordinate} from './visitor';
import {loadGoogleMap} from './googleMap';
import {cadColors,zoomBand,type CadFeature,type CadSurvey} from './cad';
import {regions,colors,type Place,type Region} from './types';
import type {MapCamera} from './mapCamera';

type Props={lang:string;largeMarkers:boolean;reduceMotion:boolean;contextFeatures:CadFeature[];opacity:number;thickness:number;measuring:boolean;measurePoints:Coordinate[];onMeasure:(p:Coordinate)=>void;inspection:Coordinate|null;onInspect?:(p:Coordinate)=>void;keyValue:string;region:Region;cad:CadSurvey|null;cadShow:boolean;features:CadFeature[];selectedCad:CadFeature|null;selectedPlace:Place|null;places:Place[];showPlaces:boolean;focus:number;cadLocate:number;initialCamera:MapCamera|null;onCamera:(v:MapCamera)=>void;onZoomBand:(v:number)=>void;onCad:(v:CadFeature)=>void;onPlace:(v:Place)=>void;onFallback:()=>void};
type Layers={inspection:google.maps.Data;context:google.maps.Data;measure:google.maps.Data;cad:google.maps.Data;selected:google.maps.Data;community:google.maps.Data};
export default function GoogleSurveyMap(props:Props){
 const node=useRef<HTMLDivElement>(null),map=useRef<google.maps.Map|null>(null),data=useRef<Layers|null>(null),latest=useRef(props);latest.current=props;
 const [error,setError]=useState(''),[ready,setReady]=useState(false);
 const start=useRef(props.initialCamera);
 const fill=(layer:google.maps.Data,features:object[])=>{
  layer.forEach(f=>layer.remove(f));
  layer.addGeoJson({type:'FeatureCollection',features});
 };
 const safe=(f:CadFeature)=>({type:'Feature',geometry:f.geometry,properties:{id:f.properties.id,category:f.properties.category,marker:f.properties.groupCount?markerCodes[f.properties.category]??'':''}});
 const refresh=()=>{
  const d=data.current,p=latest.current;if(!d)return;
  fill(d.context,p.contextFeatures.map(safe));
  d.context.setStyle({strokeColor:'#cbd5e1',strokeWeight:1,strokeOpacity:p.opacity*.5,clickable:false,zIndex:1});
  fill(d.inspection,p.inspection?[{type:'Feature',geometry:{type:'Point',coordinates:p.inspection},properties:{}}]:[]);
  fill(d.measure,measurementFeatures(p.measurePoints).features);
  fill(d.cad,p.features.map(safe));
  d.cad.setStyle(f=>{const category=f.getProperty('category') as keyof typeof cadColors,color=cadColors[category]??cadColors.other;const marker=String(f.getProperty('marker')??'');const svg=marker?markerUrl(category,p.opacity):null;return {strokeColor:color,strokeWeight:p.thickness,strokeOpacity:p.opacity,visible:p.opacity>0,icon:svg?{url:svg,scaledSize:new google.maps.Size(p.largeMarkers?40:28,p.largeMarkers?40:28),anchor:new google.maps.Point(p.largeMarkers?20:14,p.largeMarkers?20:14)}:{path:google.maps.SymbolPath.CIRCLE,scale:3,fillColor:color,fillOpacity:p.opacity,strokeColor:'#ffffff',strokeWeight:1},zIndex:2};});
  fill(d.selected,p.selectedCad&&p.cadShow&&p.region==='st-goar-rheinfels'?[safe(p.selectedCad)]:[]);
  fill(d.community,p.showPlaces?p.places.map(x=>({type:'Feature',geometry:{type:'Point',coordinates:[x.lon,x.lat]},properties:{id:x.id,rating:x.wheelchair,icon:communityIcon(x.category).slice(4)}})):[]);
 };
 const focus=()=>{
  const m=map.current,p=latest.current;if(!m)return;
  if(p.region==='st-goar-rheinfels'&&p.cadShow&&p.cad){
   const b=p.cad.bounds;m.fitBounds({west:b[0],south:b[1],east:b[2],north:b[3]},48);
  }else{const r=regions[p.region];m.setCenter({lng:r.center[0],lat:r.center[1]});m.setZoom(r.zoom);}
 };
 useEffect(()=>{
  let disposed=false;let listeners:google.maps.MapsEventListener[]=[];
  setError('');setReady(false);
  void loadGoogleMap(props.keyValue).then(()=>{
   if(disposed||!node.current)return;
   const p=latest.current,r=regions[p.region],c=start.current?.region===p.region?start.current:null;
   const center=c?.center??r.center;
   const m=new google.maps.Map(node.current,{center:{lng:center[0],lat:center[1]},zoom:c?.zoom??r.zoom,mapTypeId:'hybrid',mapTypeControl:false,streetViewControl:false,fullscreenControl:false,tilt:0,heading:0,gestureHandling:'greedy',clickableIcons:true});
   map.current=m;
   const d={inspection:new google.maps.Data({map:m}),context:new google.maps.Data({map:m}),measure:new google.maps.Data({map:m}),cad:new google.maps.Data({map:m}),selected:new google.maps.Data({map:m}),community:new google.maps.Data({map:m})};data.current=d;
   d.cad.setStyle(f=>{
    const category=f.getProperty('category') as keyof typeof cadColors,color=cadColors[category]??cadColors.other;
    return {strokeColor:color,strokeWeight:2,strokeOpacity:.85,icon:{path:google.maps.SymbolPath.CIRCLE,scale:3,fillColor:color,fillOpacity:1,strokeColor:'#ffffff',strokeWeight:1},zIndex:2};
   });
   d.inspection.setStyle({clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:10,fillColor:'#111827',fillOpacity:.85,strokeColor:'#ffffff',strokeWeight:3},zIndex:9});
   d.measure.setStyle({strokeColor:'#0891b2',strokeWeight:4,strokeOpacity:1,clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:5,fillColor:'#0891b2',fillOpacity:1,strokeColor:'#ffffff',strokeWeight:2},zIndex:8});
   d.selected.setStyle({strokeColor:'#111827',strokeWeight:5,strokeOpacity:1,clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:6,fillColor:'#111827',fillOpacity:1,strokeColor:'#ffffff',strokeWeight:2},zIndex:5});
   d.community.setStyle(f=>{const color=colors[f.getProperty('rating') as keyof typeof colors]??colors.unknown;const inner=decodeURIComponent(communityMarker(String(f.getProperty('icon'))).split(',')[1]);const svg=inner.replace('<g stroke=', '<circle cx="12" cy="12" r="11" fill="'+color+'" stroke="white"/><g stroke=');return {icon:{url:'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg),scaledSize:new google.maps.Size(latest.current.largeMarkers?36:24,latest.current.largeMarkers?36:24),anchor:new google.maps.Point(latest.current.largeMarkers?18:12,latest.current.largeMarkers?18:12)},zIndex:6};});
   listeners=[
    m.addListener('click',(e:google.maps.MapMouseEvent)=>{if(!e.latLng)return;const p:Coordinate=[e.latLng.lng(),e.latLng.lat()];if(latest.current.measuring)latest.current.onMeasure(p);else latest.current.onInspect?.(p);}),
    d.cad.addListener('click',(e:google.maps.Data.MouseEvent)=>{if(latest.current.measuring){if(e.latLng)latest.current.onMeasure([e.latLng.lng(),e.latLng.lat()]);return;}const f=latest.current.features.find(x=>x.properties.id===e.feature.getProperty('id'));if(f)latest.current.onCad(f);}),
    d.community.addListener('click',(e:google.maps.Data.MouseEvent)=>{if(latest.current.measuring){if(e.latLng)latest.current.onMeasure([e.latLng.lng(),e.latLng.lat()]);return;}const f=latest.current.places.find(x=>x.id===e.feature.getProperty('id'));if(f)latest.current.onPlace(f);}),
    m.addListener('idle',()=>{const p=latest.current,center=m.getCenter(),zoom=m.getZoom();if(center&&typeof zoom==='number'){p.onZoomBand(zoomBand(zoom));p.onCamera({region:p.region,center:[center.lng(),center.lat()],zoom});}})
   ];
   refresh();if(!c)focus();setReady(true);
  }).catch(e=>{if(!disposed)setError(e instanceof Error?e.message:'Google Maps unavailable.');});
  return()=>{disposed=true;listeners.forEach(l=>l.remove());if(data.current)Object.values(data.current).forEach(d=>{d.setMap(null);d.forEach(f=>d.remove(f));});data.current=null;map.current=null;};
 },[props.keyValue]);
 useEffect(()=>{const el=node.current;if(!el||!ready)return;const observer=new ResizeObserver(()=>{if(!el.clientWidth||!el.clientHeight||!map.current)return;const center=map.current.getCenter();google.maps.event.trigger(map.current,'resize');if(center)map.current.setCenter(center);});observer.observe(el);return()=>observer.disconnect();},[ready]);
 useEffect(refresh,[props.features,props.selectedCad,props.places,props.showPlaces,props.region,props.cadShow,props.contextFeatures,props.opacity,props.thickness,props.measurePoints,props.inspection,props.largeMarkers]);
 const lastFocus=useRef([props.region,props.focus,props.cad] as const);
 useEffect(()=>{const last=lastFocus.current;lastFocus.current=[props.region,props.focus,props.cad];if(last[0]!==props.region||last[1]!==props.focus||last[2]!==props.cad)focus();},[props.region,props.focus,props.cad]);
 useEffect(()=>{const m=map.current,p=props.selectedPlace;if(m&&p){m.setCenter({lng:p.lon,lat:p.lat});m.setZoom(Math.max(m.getZoom()??0,18));}},[props.selectedPlace]);
 useEffect(()=>{const m=map.current,f=props.selectedCad;if(!m||!f||!props.cadLocate)return;if(f.geometry.type==='Point'){m.setCenter({lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]});m.setZoom(Math.max(m.getZoom()??0,19));}else{const b=new google.maps.LatLngBounds();f.geometry.coordinates.forEach(p=>b.extend({lng:p[0],lat:p[1]}));m.fitBounds(b,70);}},[props.cadLocate]);
 return <><div ref={node} className="map-canvas" aria-label={words(props.lang)[48]}/>{(!ready||error)&&<div className="absolute inset-0 grid place-items-center bg-slate-100 p-6"><div className="max-w-sm rounded-2xl bg-white p-5 text-sm shadow"><p>{error||words(props.lang)[57]}</p><button className="mt-3 rounded-xl border border-slate-200 px-3 py-2 font-semibold" onClick={props.onFallback}>{words(props.lang)[58]}</button></div></div>}{ready&&props.showPlaces&&<div className="absolute bottom-8 left-2 max-w-[70%] rounded bg-white/95 px-2 py-1 text-[10px]"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · accessibility.cloud</div>}</>;
}
