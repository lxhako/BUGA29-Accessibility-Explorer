import {useEffect,useRef} from 'react';
import maplibregl,{type GeoJSONSource,type Map as MapInstance} from 'maplibre-gl';
import type {CadSurvey} from './cad';
import {empty,regions,colors,type Place,type Layers,type Region} from './types';

type Props={cad:CadSurvey|null;cadShow:boolean;cadLayer:string;cadFocus:number;region:Region;places:Place[];layers:Layers;threeD:boolean;focus:number;selected:Place|null;onPlace:(p:Place)=>void;onError:(s:string)=>void};
export default function CastleMap(props:Props){
 const node=useRef<HTMLDivElement>(null),map=useRef<MapInstance|null>(null),latest=useRef(props);latest.current=props;
 const duration=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?0:450;
 const refresh=()=>{
  const m=map.current,p=latest.current;if(!m?.getSource('cad-survey'))return;
  (m.getSource('pois') as GeoJSONSource).setData({type:'FeatureCollection',features:p.layers.poi?p.places.map(x=>({type:'Feature',geometry:{type:'Point',coordinates:[x.lon,x.lat]},properties:{id:x.id,rating:x.wheelchair}})):[]});
  const survey=p.region==='st-goar-rheinfels'&&p.cadShow?p.cad:null;
  (m.getSource('cad-survey') as GeoJSONSource).setData(survey?{type:'FeatureCollection',features:survey.collection.features.filter(f=>!p.cadLayer||f.properties.layer===p.cadLayer)}:empty);
  const [lon,lat]=regions[p.region].center;
  const ring=Array.from({length:97},(_,i)=>{const a=i/96*2*Math.PI;return [lon+300*Math.cos(a)/(111195*Math.cos(lat*Math.PI/180)),lat+300*Math.sin(a)/111195]});
  (m.getSource('boundary') as GeoJSONSource).setData(p.layers.boundary&&p.region==='st-goar-rheinfels'?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}}]}:empty);
 };
 const focus=()=>{
  const m=map.current,p=latest.current;if(!m)return;
  if(p.region==='st-goar-rheinfels'&&p.cad&&p.cadShow){
   const b=p.cad.bounds;
   m.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:48,maxZoom:20,duration:duration(),pitch:p.threeD?50:0,bearing:p.threeD?-17:0});
  }else m.easeTo({center:regions[p.region].center,zoom:regions[p.region].zoom,pitch:p.threeD?50:0,bearing:p.threeD?-17:0,duration:duration()});
 };
 useEffect(()=>{
  if(!node.current)return;
  const m=new maplibregl.Map({container:node.current,style:'https://tiles.openfreemap.org/styles/bright',center:regions[latest.current.region].center,zoom:regions[latest.current.region].zoom});map.current=m;
  m.addControl(new maplibregl.NavigationControl(),'bottom-right');m.addControl(new maplibregl.ScaleControl(),'bottom-left');
  m.on('load',()=>{
   m.addSource('boundary',{type:'geojson',data:empty});m.addLayer({id:'boundary',type:'line',source:'boundary',paint:{'line-color':'#0d9488','line-width':2,'line-dasharray':[3,2]}});
   m.addSource('cad-survey',{type:'geojson',data:empty});
   m.addLayer({id:'cad-lines',type:'line',source:'cad-survey',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#7355b8','line-width':2,'line-opacity':.9}});
   m.addLayer({id:'cad-points',type:'circle',source:'cad-survey',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':'#7355b8','circle-radius':2.5,'circle-stroke-width':.5,'circle-stroke-color':'white'}});
   m.addSource('pois',{type:'geojson',data:empty});
   m.addLayer({id:'pois',type:'circle',source:'pois',paint:{'circle-color':['match',['get','rating'],'yes',colors.yes,'limited',colors.limited,'no',colors.no,colors.unknown],'circle-radius':8,'circle-stroke-width':2,'circle-stroke-color':'white'}});
   try{m.addSource('buildings',{type:'vector',url:'https://tiles.openfreemap.org/planet'});m.addLayer({id:'buildings',type:'fill-extrusion',source:'buildings','source-layer':'building',minzoom:15,layout:{visibility:latest.current.threeD?'visible':'none'},paint:{'fill-extrusion-color':'#b8c5c2','fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.65}},'cad-lines');}catch{}
   refresh();focus();
  });
  m.on('click',e=>{if(!m.getLayer('pois'))return;const hit=m.queryRenderedFeatures([[e.point.x-5,e.point.y-5],[e.point.x+5,e.point.y+5]],{layers:['pois']})[0];if(!hit)return;const p=latest.current.places.find(x=>x.id===hit.properties.id);if(p)latest.current.onPlace(p);});
  m.on('error',e=>{if(!m.loaded())latest.current.onError(e.error?.message??'Map resource unavailable');});
  const observer=new ResizeObserver(()=>m.resize());observer.observe(node.current);
  return()=>{observer.disconnect();m.remove();map.current=null;};
 },[]);
 useEffect(refresh,[props.places,props.layers,props.region,props.cad,props.cadShow,props.cadLayer]);
 // Fit to the survey when it first arrives, on region change or on explicit reset/zoom.
 useEffect(focus,[props.region,props.focus,props.cadFocus,props.cad]);
 useEffect(()=>{const m=map.current;if(!m)return;if(m.getLayer('buildings'))m.setLayoutProperty('buildings','visibility',props.threeD?'visible':'none');m.easeTo({pitch:props.threeD?50:0,bearing:props.threeD?-17:0,duration:duration()});},[props.threeD]);
 useEffect(()=>{const m=map.current,p=props.selected;if(!m||!p)return;m.easeTo({center:[p.lon,p.lat],zoom:Math.max(m.getZoom(),18),duration:duration()});},[props.selected]);
 return <div ref={node} className="map-canvas" aria-label="Interactive geographical map"/>;
}
