import {useEffect,useRef} from 'react';
import maplibregl,{type GeoJSONSource,type Map as MapInstance} from 'maplibre-gl';
import type {FeatureCollection,Geometry} from 'geojson';
import type {CadSurvey} from './cad';
import {empty,regions,colors,type Plan,type Place,type Evidence,type Layers,type Region} from './types';

type Props={cad:CadSurvey|null;cadShow:boolean;cadLayer:string;cadFocus:number;region:Region;plan:Plan|null;places:Place[];layers:Layers;area:string;threeD:boolean;focus:number;selected:Evidence|Place|null;onEvidence:(p:Evidence)=>void;onPlace:(p:Place)=>void;onError:(s:string)=>void};
const planIds=['plan-routes','plan-barriers','plan-outlines','plan-markers','plan-labels','plan-gradients'];
export default function CastleMap(props:Props){
 const node=useRef<HTMLDivElement>(null),map=useRef<MapInstance|null>(null),latest=useRef(props);latest.current=props;
 const refresh=()=>{
  const m=map.current,p=latest.current;if(!m?.getSource('plan'))return;
  const features=p.plan&&p.region==='st-goar-rheinfels'?p.plan.features.features.filter(f=>(f.properties.method==='manual_overview_raster_trace'||p.area==='all'||f.properties.area===p.area)&&(f.properties.kind==='route'?p.layers.routes:p.layers.barriers)):[];
  (m.getSource('plan') as GeoJSONSource).setData({type:'FeatureCollection',features} as FeatureCollection<Geometry>);
  (m.getSource('pois') as GeoJSONSource).setData({type:'FeatureCollection',features:p.layers.poi?p.places.map(x=>({type:'Feature',geometry:{type:'Point',coordinates:[x.lon,x.lat]},properties:{id:x.id,rating:x.wheelchair}})):[]});
  const survey=p.region==='st-goar-rheinfels'&&p.cadShow?p.cad:null;
  (m.getSource('cad-survey') as GeoJSONSource).setData(survey?{type:'FeatureCollection',features:survey.collection.features.filter(f=>!p.cadLayer||f.properties.layer===p.cadLayer)}:empty);
  const [lon,lat]=regions[p.region].center;
  const ring=Array.from({length:97},(_,i)=>{const a=i/96*2*Math.PI;return [lon+300*Math.cos(a)/(111195*Math.cos(lat*Math.PI/180)),lat+300*Math.sin(a)/111195]});
  (m.getSource('boundary') as GeoJSONSource).setData(p.layers.boundary&&p.region==='st-goar-rheinfels'?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}}]}:empty);
  for(const [id,on] of [['plan-outlines',p.layers.outlines],['plan-markers',p.layers.labels],['plan-labels',p.layers.labels],['plan-gradients',p.layers.labels&&p.layers.gradients]] as const)m.setLayoutProperty(id,'visibility',on?'visible':'none');
  if(m.getLayer('plan-image'))m.removeLayer('plan-image');if(m.getSource('plan-image'))m.removeSource('plan-image');
  if(p.layers.image&&p.plan&&p.region==='st-goar-rheinfels'&&p.plan.corners.length===4){
    m.addSource('plan-image',{type:'image',url:'/api/local-plan/image/audit-00.png',coordinates:p.plan.corners as [[number,number],[number,number],[number,number],[number,number]]});
    m.addLayer({id:'plan-image',type:'raster',source:'plan-image',paint:{'raster-opacity':.78}},'boundary');
  }
 };
 const focus=()=>{const m=map.current,p=latest.current;if(!m)return;const corners=p.plan&&p.region==='st-goar-rheinfels'?(p.plan.areas?.find(a=>a.id===p.area)?.corners??p.plan.corners):null;const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:450;if(corners?.length){const bounds=new maplibregl.LngLatBounds();corners.forEach(c=>bounds.extend(c));m.fitBounds(bounds,{padding:50,maxZoom:19,duration,pitch:p.threeD?50:0,bearing:p.threeD?-17:0});}else m.easeTo({center:regions[p.region].center,zoom:regions[p.region].zoom,pitch:p.threeD?50:0,bearing:p.threeD?-17:0,duration});};
 useEffect(()=>{
  if(!node.current)return;
  const m=new maplibregl.Map({container:node.current,style:'https://tiles.openfreemap.org/styles/bright',center:regions[latest.current.region].center,zoom:regions[latest.current.region].zoom});map.current=m;
  m.addControl(new maplibregl.NavigationControl(),'bottom-right');m.addControl(new maplibregl.ScaleControl(),'bottom-left');
  m.on('load',()=>{
   m.addSource('boundary',{type:'geojson',data:empty});m.addLayer({id:'boundary',type:'line',source:'boundary',paint:{'line-color':'#0d9488','line-width':2,'line-dasharray':[3,2]}});
   m.addSource('plan',{type:'geojson',data:empty});m.addSource('pois',{type:'geojson',data:empty});
   const trace=(kind:string):maplibregl.FilterSpecification=>['all',['==',['get','method'],'manual_overview_raster_trace'],['==',['get','kind'],kind]];
   const point:maplibregl.FilterSpecification=['==',['geometry-type'],'Point'];
   const color:maplibregl.ExpressionSpecification=['match',['get','kind'],'route','#2363e5','#d23b48'];
   m.addLayer({id:'plan-outlines',type:'line',source:'plan',filter:['==',['get','method'],'extracted_pdf_highlight_outline'],paint:{'line-color':color,'line-opacity':.6,'line-width':2}});
   m.addLayer({id:'plan-routes',type:'line',source:'plan',filter:trace('route'),layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2363e5','line-width':5}});
   m.addLayer({id:'plan-barriers',type:'line',source:'plan',filter:trace('barrier'),layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#d23b48','line-width':5,'line-dasharray':[2,1.3]}});
   m.addSource('cad-survey',{type:'geojson',data:empty});
   m.addLayer({id:'cad-lines',type:'line',source:'cad-survey',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#7355b8','line-width':2,'line-opacity':.9}},'plan-routes');
   m.addLayer({id:'cad-points',type:'circle',source:'cad-survey',filter:point,paint:{'circle-color':'#7355b8','circle-radius':2.5,'circle-stroke-width':.5,'circle-stroke-color':'white'}},'plan-routes');
   m.addLayer({id:'pois',type:'circle',source:'pois',paint:{'circle-color':['match',['get','rating'],'yes',colors.yes,'limited',colors.limited,'no',colors.no,colors.unknown],'circle-radius':8,'circle-stroke-width':2,'circle-stroke-color':'white'}});
   m.addLayer({id:'plan-markers',type:'circle',source:'plan',filter:point,paint:{'circle-color':color,'circle-radius':12,'circle-stroke-width':2,'circle-stroke-color':'white'}});
   m.addLayer({id:'plan-labels',type:'symbol',source:'plan',filter:point,layout:{'text-field':['get','label'],'text-size':11,'text-allow-overlap':true},paint:{'text-color':'white'}});
   m.addLayer({id:'plan-gradients',type:'symbol',source:'plan',filter:point,layout:{'text-field':['coalesce',['get','gradient_label'],''],'text-size':12,'text-offset':[0,1.8]},paint:{'text-color':'#173c39','text-halo-color':'white','text-halo-width':2}});
   try{m.addSource('buildings',{type:'vector',url:'https://tiles.openfreemap.org/planet'});m.addLayer({id:'buildings',type:'fill-extrusion',source:'buildings','source-layer':'building',minzoom:15,layout:{visibility:'none'},paint:{'fill-extrusion-color':'#b8c5c2','fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.65}},'plan-outlines');}catch{}
   refresh();focus();
  });
  m.on('click',e=>{const ids=[...planIds,'pois'].filter(id=>m.getLayer(id)&&m.getLayoutProperty(id,'visibility')!=='none');if(!ids.length)return;const hits=m.queryRenderedFeatures([[e.point.x-5,e.point.y-5],[e.point.x+5,e.point.y+5]],{layers:ids});const hit=hits.find(f=>f.layer.id==='plan-markers')??hits[0];if(!hit)return;if(hit.layer.id==='pois'){const p=latest.current.places.find(x=>x.id===hit.properties.id);if(p)latest.current.onPlace(p);}else latest.current.onEvidence(hit.properties as Evidence);});
  m.on('error',e=>{if(!m.loaded())latest.current.onError(e.error?.message??'Map resource unavailable');});
  const observer=new ResizeObserver(()=>m.resize());observer.observe(node.current);
  return()=>{observer.disconnect();m.remove();map.current=null;};
 },[]);
 useEffect(refresh,[props.plan,props.places,props.layers,props.area,props.region,props.cad,props.cadShow,props.cadLayer]);
 useEffect(()=>{const m=map.current,p=latest.current;if(!m||!p.cad||!p.cadShow||p.region!=='st-goar-rheinfels'||!p.cadFocus)return;const b=p.cad.bounds;m.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:48,maxZoom:20,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:450});},[props.cadFocus]);
 useEffect(focus,[props.region,props.area,props.focus,props.plan]);
 useEffect(()=>{const m=map.current;if(!m)return;if(m.getLayer('buildings'))m.setLayoutProperty('buildings','visibility',props.threeD?'visible':'none');m.easeTo({pitch:props.threeD?50:0,bearing:props.threeD?-17:0,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:350});},[props.threeD]);
 useEffect(()=>{const m=map.current,p=props.selected;if(!m||!p)return;if('lat' in p)m.easeTo({center:[p.lon,p.lat],zoom:Math.max(m.getZoom(),18),duration:250});else{const f=props.plan?.features.features.find(x=>x.properties.id===p.id);if(f?.geometry.type==='Point')m.easeTo({center:f.geometry.coordinates as [number,number],zoom:Math.max(m.getZoom(),18),duration:250});}},[props.selected,props.plan]);
 return <div ref={node} className="map-canvas" aria-label="Interactive geographical map"/>;
}
