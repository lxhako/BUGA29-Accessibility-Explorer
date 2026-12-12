import {useEffect,useRef} from 'react';
import {markerUrl} from './markerIcons';
import {communityIcon,communityMarker} from './markerIcons';
import {words} from './interface';
import {markerCodes,measurementFeatures,type Coordinate} from './visitor';
import type {MapCamera} from './mapCamera';
import maplibregl,{type GeoJSONSource,type Map as MapInstance} from 'maplibre-gl';
import {cadColors,zoomBand,type CadSurvey,type CadFeature} from './cad';
import {empty,regions,colors,type Place,type Layers,type Region} from './types';

import type {Route} from './routing';
import {routeParts} from './routePresentation';
import {insideSite,outerBounds,type SiteBounds} from './localArea';
type Props={pickPoint?:boolean;siteBounds?:SiteBounds;demoLocation?:Coordinate|null;demoLabel?:string;routes?:Route[];routeId?:string|null;routeStart?:Coordinate|null;visitorLocation?:Coordinate|null;lang:string;largeMarkers:boolean;reduceMotion:boolean;contextFeatures:CadFeature[];opacity:number;thickness:number;measuring:boolean;measurePoints:Coordinate[];onMeasure:(p:Coordinate)=>void;inspection:Coordinate|null;onInspect?: (p:Coordinate)=>void;initialCamera:MapCamera|null;onCamera:(v:MapCamera)=>void;cad:CadSurvey|null;cadShow:boolean;cadLayer:string;cadFocus:number;cadFeatures:CadFeature[];cadSelected:CadFeature|null;cadLocate:number;cadLabels:boolean;onZoomBand:(band:number)=>void;onCad:(f:CadFeature)=>void;region:Region;places:Place[];layers:Layers;threeD:boolean;focus:number;selected:Place|null;onPlace:(p:Place)=>void;onError:(s:string)=>void};
export default function CastleMap(props:Props){
 const node=useRef<HTMLDivElement>(null),map=useRef<MapInstance|null>(null),latest=useRef(props);latest.current=props;
 const start=useRef(props.initialCamera);
 const duration=()=>latest.current.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches?0:450;
 const refresh=()=>{
  const m=map.current,p=latest.current;if(!m?.getSource('cad-survey'))return;
  (m.getSource('pois') as GeoJSONSource).setData({type:'FeatureCollection',features:p.layers.poi?p.places.map(x=>({type:'Feature',geometry:{type:'Point',coordinates:[x.lon,x.lat]},properties:{id:x.id,rating:x.wheelchair,icon:communityIcon(x.category)}})):[]});
  const features=p.cadFeatures;
  (m.getSource('cad-context') as GeoJSONSource).setData({type:'FeatureCollection',features:p.contextFeatures});
  (m.getSource('measure') as GeoJSONSource).setData(measurementFeatures(p.measurePoints) as GeoJSON.GeoJSON);
  const activeRoute=p.routes?.find(r=>r.id===p.routeId);
  (m.getSource('visitor-routes') as GeoJSONSource).setData({type:'FeatureCollection',features:activeRoute?routeParts(activeRoute).map(x=>({type:'Feature' as const,geometry:{type:'LineString' as const,coordinates:x.points},properties:{part:x.part}})):[]});
  const selectedRoute=p.routes?.find(r=>r.id===p.routeId&&(r.approachOnly||!!r.progress));(m.getSource('approach-end') as GeoJSONSource).setData(selectedRoute?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:selectedRoute.points[selectedRoute.progress?.stopIndex??selectedRoute.points.length-1]},properties:{blocked:!!selectedRoute.progress,uncertain:!!selectedRoute.progress?.uncertain}}]}:empty);
  (m.getSource('route-start') as GeoJSONSource).setData(p.routeStart?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:p.routeStart},properties:{}}]}:empty);
  (m.getSource('demo-location') as GeoJSONSource).setData(p.demoLocation?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:p.demoLocation},properties:{label:p.demoLabel??''}}]}:empty);
  (m.getSource('visitor-location') as GeoJSONSource).setData(p.visitorLocation?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:p.visitorLocation},properties:{}}]}:empty);
  (m.getSource('inspection') as GeoJSONSource).setData(p.inspection?{type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:p.inspection},properties:{}}]}:empty);
  m.setLayoutProperty('cad-marker-label','icon-size',p.largeMarkers?1.2:.85);
  m.setLayoutProperty('poi-icons','icon-size',p.largeMarkers ? .95 : .65);
  m.setPaintProperty('pois','circle-radius',p.largeMarkers?12:8);
  m.setPaintProperty('cad-context-lines','line-opacity',p.opacity*.45);
  m.setPaintProperty('cad-lines','line-opacity',p.opacity);
  m.setPaintProperty('cad-lines','line-width',p.thickness);
  m.setPaintProperty('cad-points','circle-opacity',p.opacity);
  m.setPaintProperty('cad-marker-label','icon-opacity',activeRoute?.id?p.opacity*.64:p.opacity);
  m.setPaintProperty('pois','circle-opacity',activeRoute? .52:1);
  m.setPaintProperty('poi-icons','icon-opacity',activeRoute? .55:1);
  m.getCanvas().style.cursor=p.measuring||p.pickPoint?'crosshair':'';
  (m.getSource('cad-survey') as GeoJSONSource).setData({type:'FeatureCollection',features:features.map(f=>({...f,properties:{...f.properties,marker:f.properties.groupCount?'cad-icon-'+f.properties.category:''}}))});
  (m.getSource('cad-selected') as GeoJSONSource).setData({type:'FeatureCollection',features:p.cadSelected&&p.region==='st-goar-rheinfels'&&p.cadShow?[p.cadSelected]:[]});
  if(m.getLayer('cad-annotations'))m.setLayoutProperty('cad-annotations','visibility',p.cadLabels?'visible':'none');
  const [lon,lat]=regions[p.region].center;
  const ring=Array.from({length:97},(_,i)=>{const a=i/96*2*Math.PI;return [lon+300*Math.cos(a)/(111195*Math.cos(lat*Math.PI/180)),lat+300*Math.sin(a)/111195]});
  (m.getSource('boundary') as GeoJSONSource).setData(p.layers.boundary&&p.region==='st-goar-rheinfels'?{type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}}]}:empty);
 };
 const focus=()=>{
  const m=map.current,p=latest.current;if(!m)return;
  if(p.siteBounds){
   const [[w,s],[e,n]]=p.siteBounds,b=p.cad?.bounds;
   let target:SiteBounds=b&&b[0]>=w&&b[1]>=s&&b[2]<=e&&b[3]<=n?[[Math.max(w,b[0]-.00035),Math.max(s,b[1]-.00023)],[Math.min(e,b[2]+.00035),Math.min(n,b[3]+.00023)]]:p.siteBounds;
   const origin=p.visitorLocation??p.demoLocation;if(origin&&insideSite(origin,p.siteBounds)){target=[[Math.min(target[0][0],origin[0]),Math.min(target[0][1],origin[1])],[Math.max(target[1][0],origin[0]),Math.max(target[1][1],origin[1])]];}
   m.fitBounds(target,{padding:36,maxZoom:19,duration:duration(),pitch:0,bearing:0});return;
  }
  if(p.region==='st-goar-rheinfels'&&p.cad&&p.cadShow){
   const b=p.cad.bounds;
   m.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:48,maxZoom:20,duration:duration(),pitch:p.threeD?50:0,bearing:p.threeD?-17:0});
  }else m.easeTo({center:regions[p.region].center,zoom:regions[p.region].zoom,pitch:p.threeD?50:0,bearing:p.threeD?-17:0,duration:duration()});
 };
 useEffect(()=>{
  if(!node.current)return;
  const p=latest.current,c=start.current?.region===p.region?start.current:null;
  const m=new maplibregl.Map({container:node.current,style:'https://tiles.openfreemap.org/styles/bright',center:c?.center??regions[p.region].center,zoom:c?.zoom??(p.siteBounds?18:regions[p.region].zoom),...(p.siteBounds?{maxBounds:outerBounds(p.siteBounds),minZoom:16.5,maxZoom:22,dragRotate:false,pitchWithRotate:false,renderWorldCopies:false}: {})});map.current=m;
  m.addControl(new maplibregl.NavigationControl({showCompass:!p.siteBounds}),'bottom-right');m.addControl(new maplibregl.ScaleControl(),'bottom-left');
  m.on('load',()=>{
   m.addSource('boundary',{type:'geojson',data:empty});m.addLayer({id:'boundary',type:'line',source:'boundary',paint:{'line-color':'#0d9488','line-width':2,'line-dasharray':[3,2]}});
   m.addSource('cad-context',{type:'geojson',data:empty});
   m.addLayer({id:'cad-context-lines',type:'line',source:'cad-context',paint:{'line-color':'#b6bdc7','line-width':1.2,'line-opacity':.45}});
   m.addSource('cad-survey',{type:'geojson',data:empty});
   const cadColor:maplibregl.ExpressionSpecification=['match',['get','category'],'structures',cadColors.structures,'stairs',cadColors.stairs,'entrances',cadColors.entrances,'surfaces',cadColors.surfaces,'kerbs',cadColors.kerbs,'terrain',cadColors.terrain,'railings',cadColors.railings,'signage',cadColors.signage,'facilities',cadColors.facilities,'elevation',cadColors.elevation,'clearance',cadColors.clearance,'drainage',cadColors.drainage,'vegetation',cadColors.vegetation,cadColors.other];
   m.addLayer({id:'cad-lines',type:'line',source:'cad-survey',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':cadColor,'line-width':['interpolate',['linear'],['zoom'],15,.65,17,1.1,19,1.7,21,2.4],'line-opacity':.72}});
   m.addLayer({id:'cad-points',type:'circle',source:'cad-survey',filter:['all',['==',['geometry-type'],'Point'],['!',['has','groupCount']]],paint:{'circle-color':cadColor,'circle-radius':['case',['has','groupCount'],9,3],'circle-stroke-width':.7,'circle-stroke-color':'white'}});
   for(const category of Object.keys(markerCodes) as (keyof typeof markerCodes)[]){const img=new Image();img.onload=()=>{if(map.current===m&&!m.hasImage('cad-icon-'+category))m.addImage('cad-icon-'+category,img);};img.src=markerUrl(category);}
   m.addLayer({id:'cad-marker-label',type:'symbol',source:'cad-survey',filter:['has','groupCount'],layout:{'icon-image':['get','marker'],'icon-size':0.85,'icon-allow-overlap':false},paint:{'icon-opacity':1}});
   m.addLayer({id:'cad-annotations',type:'symbol',source:'cad-survey',minzoom:18.5,filter:['all',['==',['geometry-type'],'Point'],['in',['get','entity'],['literal',['TEXT','MTEXT','ATTRIB']]]],layout:{visibility:'none','text-field':['coalesce',['get','annotation'],''],'text-size':11,'text-offset':[0,1.1],'text-max-width':10,'text-allow-overlap':false},paint:{'text-color':'#263241','text-halo-color':'#ffffff','text-halo-width':1.5}});
   m.addSource('cad-selected',{type:'geojson',data:empty});
   m.addLayer({id:'cad-selected-lines',type:'line',source:'cad-selected',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#111827','line-width':5,'line-opacity':.9}});
   m.addLayer({id:'cad-selected-points',type:'circle',source:'cad-selected',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':'#111827','circle-radius':6,'circle-stroke-width':2,'circle-stroke-color':'white'}});
   m.addSource('visitor-routes',{type:'geojson',data:empty});
   m.addLayer({id:'route-remainder',type:'line',source:'visitor-routes',filter:['==',['get','part'],'remainder'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#64748b','line-width':4,'line-dasharray':[1.5,2.5],'line-opacity':.82}});
   m.addLayer({id:'route-casing',type:'line',source:'visitor-routes',filter:['!=',['get','part'],'remainder'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':11,'line-opacity':.96}});
   m.addLayer({id:'route-active',type:'line',source:'visitor-routes',filter:['!=',['get','part'],'remainder'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','part'],'approach','#a16207','check','#a16207','restricted','#b91c1c','#2563eb'],'line-width':7,'line-opacity':1}});
   m.addSource('approach-end',{type:'geojson',data:empty});m.addLayer({id:'approach-end-point',type:'circle',source:'approach-end',paint:{'circle-color':['case',['all',['get','blocked'],['!',['get','uncertain']]],'#b91c1c','#a16207'],'circle-radius':12,'circle-stroke-width':4,'circle-stroke-color':'white'}});
   m.addLayer({id:'approach-end-inner',type:'circle',source:'approach-end',paint:{'circle-radius':3,'circle-color':'#ffffff'}});
   m.addSource('route-start',{type:'geojson',data:empty});m.addLayer({id:'route-start-point',type:'circle',source:'route-start',paint:{'circle-color':'#164b43','circle-radius':9,'circle-stroke-color':'white','circle-stroke-width':3}});
   m.addSource('demo-location',{type:'geojson',data:empty});m.addLayer({id:'demo-location-point',type:'circle',source:'demo-location',paint:{'circle-color':'#ffffff','circle-radius':10,'circle-stroke-color':'#164b43','circle-stroke-width':4}});
   m.addSource('visitor-location',{type:'geojson',data:empty});m.addLayer({id:'visitor-location-point',type:'circle',source:'visitor-location',paint:{'circle-color':'#2563eb','circle-radius':9,'circle-stroke-width':3,'circle-stroke-color':'#ffffff'}});
   m.addSource('inspection',{type:'geojson',data:empty});
   m.addLayer({id:'inspection-point',type:'circle',source:'inspection',paint:{'circle-color':'#111827','circle-radius':10,'circle-stroke-width':3,'circle-stroke-color':'#ffffff','circle-opacity':.85}});
   m.addSource('measure',{type:'geojson',data:empty});
   m.addLayer({id:'measure-lines',type:'line',source:'measure',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#0891b2','line-width':4,'line-dasharray':[2,1]}});
   m.addLayer({id:'measure-points',type:'circle',source:'measure',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':'#0891b2','circle-radius':5,'circle-stroke-color':'white','circle-stroke-width':2}});
   m.addSource('pois',{type:'geojson',data:empty});
   m.addLayer({id:'pois',type:'circle',source:'pois',paint:{'circle-color':['match',['get','rating'],'yes',colors.yes,'limited',colors.limited,'no',colors.no,colors.unknown],'circle-radius':8,'circle-stroke-width':2,'circle-stroke-color':'white'}});
   for(const c of ['parking','toilets','bus_stop','other']){const img=new Image();img.onload=()=>{if(map.current===m&&!m.hasImage('poi-'+c))m.addImage('poi-'+c,img);};img.src=communityMarker(c);}
   m.addLayer({id:'poi-icons',type:'symbol',source:'pois',layout:{'icon-image':['get','icon'],'icon-size':.65,'icon-allow-overlap':false}});
   try{m.addSource('buildings',{type:'vector',url:'https://tiles.openfreemap.org/planet'});m.addLayer({id:'buildings',type:'fill-extrusion',source:'buildings','source-layer':'building',minzoom:15,layout:{visibility:latest.current.threeD?'visible':'none'},paint:{'fill-extrusion-color':'#b8c5c2','fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.65}},'cad-lines');}catch{}
   m.moveLayer('route-remainder');m.moveLayer('route-casing');m.moveLayer('route-active');m.moveLayer('demo-location-point');m.moveLayer('visitor-location-point');m.moveLayer('route-start-point');m.moveLayer('approach-end-point');m.moveLayer('approach-end-inner');
   if(p.siteBounds){const [[w,s],[e,n]]=p.siteBounds;const outer=[[w-1,s-1],[e+1,s-1],[e+1,n+1],[w-1,n+1],[w-1,s-1]],hole=[[w,s],[w,n],[e,n],[e,s],[w,s]];m.addSource('site-mask',{type:'geojson',data:{type:'Feature',geometry:{type:'Polygon',coordinates:[outer,hole]},properties:{}}});m.addLayer({id:'site-mask-fill',type:'fill',source:'site-mask',paint:{'fill-color':'#e8eeea','fill-opacity':1}});}
   refresh();const visitor=latest.current.visitorLocation;if(visitor)m.jumpTo({center:visitor,zoom:Math.max(m.getZoom(),18)});else if(!c)focus();else latest.current.onZoomBand(zoomBand(m.getZoom()));
  });
  m.on('moveend',()=>{const c=m.getCenter(),p=latest.current;p.onCamera({region:p.region,center:[c.lng,c.lat],zoom:m.getZoom()});});
  m.on('zoomend',()=>latest.current.onZoomBand(zoomBand(m.getZoom())));
  m.on('click',e=>{if(latest.current.siteBounds&&!insideSite([e.lngLat.lng,e.lngLat.lat],latest.current.siteBounds))return;if(latest.current.measuring){latest.current.onMeasure([e.lngLat.lng,e.lngLat.lat]);return;}if(latest.current.pickPoint){latest.current.onInspect?.([e.lngLat.lng,e.lngLat.lat]);return;}if(!m.getLayer('pois'))return;const hit=m.queryRenderedFeatures([[e.point.x-5,e.point.y-5],[e.point.x+5,e.point.y+5]],{layers:['poi-icons','pois','cad-marker-label','cad-points','cad-lines','cad-annotations']})[0];if(!hit){latest.current.onInspect?.([e.lngLat.lng,e.lngLat.lat]);return;}if(hit.layer.id==='pois'||hit.layer.id==='poi-icons'){const p=latest.current.places.find(x=>x.id===hit.properties.id);if(p)latest.current.onPlace(p);}else{const f=latest.current.cadFeatures.find(x=>x.properties.id===hit.properties.id);if(f)latest.current.onCad(f);}});
  m.on('error',e=>{if(!m.loaded())latest.current.onError(e.error?.message??'Map resource unavailable');});
  const observer=new ResizeObserver(()=>m.resize());observer.observe(node.current);
  return()=>{observer.disconnect();m.remove();map.current=null;};
 },[]);
 useEffect(refresh,[props.places,props.layers,props.region,props.cadFeatures,props.cadShow,props.cadSelected,props.cadLabels,props.contextFeatures,props.opacity,props.thickness,props.measuring,props.measurePoints,props.inspection,props.largeMarkers,props.visitorLocation,props.routes,props.routeId,props.routeStart,props.demoLocation,props.demoLabel,props.pickPoint]);
 // Fit to the survey when it first arrives, on region change or on explicit reset/zoom.
 const lastFocus=useRef([props.region,props.focus,props.cadFocus,props.cad] as const);
 useEffect(()=>{const last=lastFocus.current;lastFocus.current=[props.region,props.focus,props.cadFocus,props.cad];if(last[0]!==props.region||last[1]!==props.focus||last[2]!==props.cadFocus||last[3]!==props.cad)focus();},[props.region,props.focus,props.cadFocus,props.cad]);
 useEffect(()=>{const m=map.current;if(!m)return;if(m.getLayer('buildings'))m.setLayoutProperty('buildings','visibility',props.threeD?'visible':'none');m.easeTo({pitch:props.threeD?50:0,bearing:props.threeD?-17:0,duration:duration()});},[props.threeD]);
 useEffect(()=>{const m=map.current,p=props.selected;if(!m||!p)return;m.easeTo({center:[p.lon,p.lat],zoom:Math.max(m.getZoom(),18),duration:duration()});},[props.selected]);
 useEffect(()=>{const m=map.current,f=props.cadSelected;if(!m||!f||!props.cadLocate)return;if(f.geometry.type==='Point'){m.easeTo({center:f.geometry.coordinates as [number,number],zoom:Math.max(m.getZoom(),19),duration:duration()});}else{const b=new maplibregl.LngLatBounds();f.geometry.coordinates.forEach(p=>b.extend(p as [number,number]));m.fitBounds(b,{padding:70,maxZoom:20,duration:duration()});}},[props.cadLocate]);
 useEffect(()=>{const m=map.current,p=props.visitorLocation;if(m&&p)m.easeTo({center:p,zoom:Math.max(m.getZoom(),18),duration:duration()});},[props.visitorLocation]);
 useEffect(()=>{const m=map.current,p=props.demoLocation;if(!m||!p||props.visitorLocation||props.routeId)return;const b=props.siteBounds;if(b&&!insideSite(p,b))return;if(!m.getBounds().contains(p))m.easeTo({center:p,duration:duration()});},[props.demoLocation]);
 useEffect(()=>{const m=map.current,r=props.routes?.find(r=>r.id===props.routeId);if(!m||!r)return;const bounds=new maplibregl.LngLatBounds();r.points.forEach(p=>bounds.extend(p));m.fitBounds(bounds,{padding:48,maxZoom:19,duration:duration()});},[props.routeId,props.routes]);
 return <div ref={node} className="map-canvas" aria-label={words(props.lang)[48]}/>;
}
