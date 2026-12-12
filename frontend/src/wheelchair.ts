import type {CadFeature} from './cad';
import type {Place} from './types';
import type {Coordinate} from './visitor';
import {annotationHeight} from './survey3d.ts';
export function localXY(p:number[],origin:Coordinate):Coordinate{return [(p[0]-origin[0])*111195*Math.cos(origin[1]*Math.PI/180),(p[1]-origin[1])*111195];}
export function distanceToFeature(p:Coordinate,f:CadFeature):number{
 const g=f.geometry;if(g.type==='Point')return Math.hypot(...localXY(g.coordinates,p));
 let min=Infinity;
 for(let i=1;i<g.coordinates.length;i++){const a=localXY(g.coordinates[i-1],p),b=localXY(g.coordinates[i],p),dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/den)):0;min=Math.min(min,Math.hypot(a[0]+t*dx,a[1]+t*dy));}
 return min;
}
export type WheelchairStatus='barrier'|'caution'|'reportedNo'|'reportedLimited'|'reportedYes'|'unknown';
export function wheelchairEvidence(p:Coordinate,features:CadFeature[],places:Place[],selected?:CadFeature|null,place?:Place|null){
 const visible=features.filter(f=>!f.properties.annotation&&!/verdeckte kanten/i.test(f.properties.layer));
 const nearest=(category:string)=>visible.filter(f=>f.properties.category===category).reduce((min,f)=>Math.min(min,distanceToFeature(p,f)),Infinity);
 const stairs=nearest('stairs'),kerbs=nearest('kerbs'),surfaces=nearest('surfaces'),railings=nearest('railings');
 const facilities=places.filter(x=>/bench|seat|toilet|parking|rest_area|shelter/i.test(x.category)).map(place=>({place,distance:Math.hypot(...localXY([place.lon,place.lat],p))})).filter(x=>x.distance<=100).sort((a,b)=>a.distance-b.distance).slice(0,8);
 const ground=features.flatMap(f=>{const a=annotationHeight(f);if(a?.kind!=='ground')return [];const xy=localXY(a.vertex,p),distance=Math.hypot(...xy);return distance<=12?[{id:f.properties.id,xy,distance,value:a.value}]:[];}).sort((a,b)=>a.distance-b.distance).slice(0,12);
 // Nearby annotation variation is NOT a walking-surface gradient.
 let pair:null|{distance:number;rise:number;percent:number}=null;
 for(let i=0;i<ground.length;i++)for(let j=i+1;j<ground.length;j++){
  const a=ground[i],b=ground[j],distance=Math.hypot(a.xy[0]-b.xy[0],a.xy[1]-b.xy[1]);
  if(distance<3||distance>12)continue;
  // Only consider a segment passing within 2m of the clicked position.
  const dx=b.xy[0]-a.xy[0],dy=b.xy[1]-a.xy[1],t=-(a.xy[0]*dx+a.xy[1]*dy)/(distance*distance);
  if(t<0||t>1||Math.hypot(a.xy[0]+t*dx,a.xy[1]+t*dy)>2)continue;
  const rise=Math.abs(a.value-b.value),percent=rise/distance*100;
  if(!pair||percent>pair.percent)pair={distance,rise,percent};
 }
 const nearby=places.map(place=>({place,distance:Math.hypot(...localXY([place.lon,place.lat],p))})).filter(x=>x.distance<=25).sort((a,b)=>a.distance-b.distance).slice(0,3);
 const stairSelected=selected?.properties.category==='stairs';
 const barrier=stairSelected||stairs<=2;
 const caution=stairs<=8||kerbs<=5||(pair!==null&&pair.percent>6);
 const status:WheelchairStatus=barrier?'barrier':caution?'caution':place&&!place.conflict&&place.wheelchair==='no'?'reportedNo':place&&!place.conflict&&place.wheelchair==='limited'?'reportedLimited':place&&!place.conflict&&place.wheelchair==='yes'?'reportedYes':'unknown';
 return {status,stairs,kerbs,surfaces,railings,facilities,ground,pair,nearby,stairSelected};
}
