import type {Coordinate} from './visitor';
import type {Profile} from './accessibilityPreferences';
import {metres} from './visitor.ts';
export type Tags=Record<string,string>;
export type Network={nodes:{id:number;point:Coordinate;tags:Tags}[];ways:{id:number;nodes:number[];tags:Tags}[]};
export type Route={id:string;points:Coordinate[];distance:number;stairs:number;unknown:number;rough:number;steep:number;ascent:number;descent:number;gradeKnown:number;startGap:number;endGap:number;turns:number;barriers:number;accessUnknown:number};
type Edge={key:string;to:number;distance:number;tags:Tags;node:Tags;grade:number|null};
const deny=(s?:string)=>['no','private','customers','permit'].includes(s??'');
const rough=(t:Tags)=>['cobblestone','sett','gravel','fine_gravel','ground','dirt','sand','mud','grass','unpaved','pebblestone'].includes(t.surface)||['bad','very_bad','horrible','very_horrible','impassable'].includes(t.smoothness);
const barrier=(t:Tags)=>['stile','turnstile','kissing_gate','cycle_barrier','block','lift_gate','swing_gate','gate','bollard','chain','log'].includes(t.barrier)&&t.wheelchair!=='yes'||['raised','rolled','yes'].includes(t.kerb)||t.wheelchair==='no'||t.wheelchair==='limited';
function grade(t:Tags):number|null{const s=t.incline?.trim();if(!s)return null;const m=/^([+-]?\d+(?:\.\d+)?)%$/.exec(s);if(!m)return null;const n=Number(m[1]);return Number.isFinite(n)&&Math.abs(n)<=100?n:null;}
const steep=(e:Edge)=>e.grade!==null&&Math.abs(e.grade)>6||e.tags.incline==='up'||e.tags.incline==='down'||e.tags.incline==='steep';
const walking=(t:Tags)=>t.foot==='no'||t.foot==='use_sidepath'||deny(t.foot)||(!t.foot&&deny(t.access))?false:!['motorway','motorway_link','trunk','trunk_link','construction','proposed','raceway','bridleway'].includes(t.highway)&&!!t.highway;
function usable(e:Edge,profiles:Profile[]){const t=e.tags,n=e.node;if(deny(n.foot)||(!n.foot&&deny(n.access)))return false;const mobility=profiles.includes('wheelchair')||profiles.includes('mobility');if(mobility&&(t.highway==='steps'||barrier(t)||barrier(n)))return false;if(profiles.includes('wheelchair')&&(steep(e)||rough(t)||['no','limited'].includes(t.wheelchair)))return false;return true;}
function unknown(e:Edge){return e.grade===null||!e.tags.surface||!e.tags.wheelchair||!e.tags.width;}
function cost(e:Edge,profiles:Profile[]){let n=e.distance;const t=e.tags;const mobility=profiles.includes('wheelchair')||profiles.includes('mobility');if(mobility){if(unknown(e))n+=e.distance*.55;if(rough(t))n+=e.distance*2;if(steep(e))n+=e.distance*3;}if(profiles.includes('blind')||profiles.includes('lowVision')){if(t.highway==='steps'||rough(t))n+=e.distance*2;if(t.tactile_paving!=='yes')n+=e.distance*.2;}if(profiles.includes('sensory')&&['primary','secondary','tertiary'].includes(t.highway))n+=e.distance*.8;return n;}
export function planRoutes(network:Network,start:Coordinate,end:Coordinate,profiles:Profile[]):Route[]{
 const nodes=new Map(network.nodes.map(n=>[n.id,n])),graph=new Map<number,Edge[]>();
 const add=(from:number,to:number,tags:Tags,key:string,g:number|null)=>{const a=nodes.get(from),b=nodes.get(to);if(!a||!b||from===to)return;const d=metres(a.point,b.point);if(!Number.isFinite(d)||d<.05)return;const e={key,to,distance:d,tags,node:b.tags,grade:g};if(!usable({...e,node:a.tags},profiles)||!usable(e,profiles))return;const list=graph.get(from)??[];list.push(e);graph.set(from,list);};
 for(const w of network.ways){if(!walking(w.tags)||w.tags.area==='yes')continue;const g=grade(w.tags);for(let i=1;i<w.nodes.length;i++){const a=w.nodes[i-1],b=w.nodes[i],key=w.id+':'+i;if(w.tags['oneway:foot']!=='-1')add(a,b,w.tags,key,g);if(w.tags['oneway:foot']!=='yes')add(b,a,w.tags,key,g===null?null:-g);}}
 const snap=(p:Coordinate)=>{let id:number|null=null,distance=Infinity;const connected=new Set(network.ways.filter(w=>walking(w.tags)&&w.tags.area!=='yes').flatMap(w=>w.nodes));for(const n of nodes.values()){if(!connected.has(n.id))continue;const d=metres(p,n.point);if(d<distance){id=n.id;distance=d;}}return {id,distance};};
 // Snap only to actual mapped nodes; never invent connectors over walls.
 const a=snap(start),b=snap(end);if(a.id===null||b.id===null||a.id===b.id||a.distance>25||b.distance>25||!graph.has(a.id))return [];
 const source=a.id,target=b.id,penalty=new Map<string,number>(),results:Route[]=[],seen=new Set<string>();
 for(let attempt=0;attempt<10&&results.length<3;attempt++){
  const best=new Map<number,number>([[source,0]]),prev=new Map<number,{from:number;edge:Edge}>(),queue=new Set<number>([source]),done=new Set<number>();
  while(queue.size){let u:number|undefined,min=Infinity;for(const id of queue){const d=best.get(id)!;if(d<min){min=d;u=id;}}if(u===undefined)break;queue.delete(u);if(u===target)break;done.add(u);for(const e of graph.get(u)??[]){if(done.has(e.to))continue;const d=min+cost(e,profiles)*(1+(penalty.get(e.key)??0));if(d<(best.get(e.to)??Infinity)){best.set(e.to,d);prev.set(e.to,{from:u,edge:e});queue.add(e.to);}}}
  if(!prev.has(target))break;const ids=[target],edges:Edge[]=[];let cursor=target;while(cursor!==source){const p=prev.get(cursor)!;ids.push(p.from);edges.push(p.edge);cursor=p.from;}ids.reverse();edges.reverse();for(const e of edges)penalty.set(e.key,(penalty.get(e.key)??0)+1.5);
  const signature=ids.join(',');if(seen.has(signature))continue;seen.add(signature);
  const distance=edges.reduce((n,e)=>n+e.distance,0);if(results.length&&distance>results[0].distance*3)continue;
  const points=ids.map(id=>nodes.get(id)!.point);let turns=0;for(let i=2;i<points.length;i++){const a=points[i-2],b=points[i-1],c=points[i];const x=Math.atan2(b[1]-a[1],(b[0]-a[0])*Math.cos(b[1]*Math.PI/180)),y=Math.atan2(c[1]-b[1],(c[0]-b[0])*Math.cos(b[1]*Math.PI/180));if(Math.abs(Math.atan2(Math.sin(y-x),Math.cos(y-x)))>Math.PI/4)turns++;}
  results.push({id:'route-'+results.length,points,distance,stairs:edges.filter(e=>e.tags.highway==='steps').reduce((n,e)=>n+e.distance,0),unknown:edges.filter(unknown).reduce((n,e)=>n+e.distance,0),rough:edges.filter(e=>rough(e.tags)).reduce((n,e)=>n+e.distance,0),steep:edges.filter(steep).reduce((n,e)=>n+e.distance,0),ascent:edges.reduce((n,e)=>n+Math.max(0,(e.grade??0)*e.distance/100),0),descent:edges.reduce((n,e)=>n+Math.max(0,-(e.grade??0)*e.distance/100),0),gradeKnown:edges.filter(e=>e.grade!==null).reduce((n,e)=>n+e.distance,0),startGap:a.distance,endGap:b.distance,turns,barriers:edges.filter(e=>barrier(e.tags)||barrier(e.node)).length,accessUnknown:edges.filter(e=>e.tags.wheelchair!=='yes').reduce((n,e)=>n+e.distance,0)});
 }
 if(profiles.includes('cognitive'))results.sort((a,b)=>a.turns-b.turns||a.distance-b.distance);
 return results;
}

/** A remote-demo origin derived from actual mapped pedestrian nodes, not GPS. */
export function defaultRouteStart(network:Network,center:Coordinate):{point:Coordinate;kind:'entrance'|'nearby'}|null{
 const nodes=new Map(network.nodes.map(n=>[n.id,n]));
 const allowed=new Set<number>(),levelApproach=new Set<number>();
 for(const w of network.ways){
  if(!walking(w.tags)||w.tags.area==='yes')continue;
  for(let i=1;i<w.nodes.length;i++){
   const x=nodes.get(w.nodes[i-1]),y=nodes.get(w.nodes[i]);if(!x||!y)continue;
   const edge:Edge={key:'',to:y.id,distance:metres(x.point,y.point),tags:w.tags,node:y.tags,grade:grade(w.tags)};
   if(!usable(edge,[])||!usable({...edge,node:x.tags},[]))continue;
   if(w.tags['oneway:foot']!=='-1'){allowed.add(x.id);if(w.tags.highway!=='steps')levelApproach.add(x.id);}
   if(w.tags['oneway:foot']!=='yes'){allowed.add(y.id);if(w.tags.highway!=='steps')levelApproach.add(y.id);}
  }
 }
 const candidates=network.nodes.filter(n=>allowed.has(n.id)&&!deny(n.tags.access)&&!deny(n.tags.foot)).map(n=>({n,distance:metres(center,n.point)})).filter(x=>x.distance<=250);
 const entrance=candidates.filter(({n})=>['main','yes','entrance'].includes(n.tags.entrance??'')).sort((a,b)=>Number(b.n.tags.entrance==='main')-Number(a.n.tags.entrance==='main')||Number(levelApproach.has(b.n.id))-Number(levelApproach.has(a.n.id))||a.distance-b.distance)[0];
 if(entrance)return {point:entrance.n.point,kind:'entrance'};
 const fallback=candidates.filter(x=>levelApproach.has(x.n.id)).sort((a,b)=>a.distance-b.distance)[0]??candidates.sort((a,b)=>a.distance-b.distance)[0];
 return fallback?{point:fallback.n.point,kind:'nearby'}:null;
}
