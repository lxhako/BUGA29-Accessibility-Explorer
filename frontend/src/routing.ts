import type {Coordinate} from './visitor';
import type {Profile} from './accessibilityPreferences';
import {metres} from './visitor.ts';
export type Tags=Record<string,string>;
export type Network={nodes:{id:number;point:Coordinate;tags:Tags}[];ways:{id:number;nodes:number[];tags:Tags}[];terrain?:{status:string;segments:number;total?:number};cadEvidence?:boolean};
export type StopReason='stairs'|'access'|'barrier'|'gradient'|'surface'|'survey'|'terrain'|'destination';
export type RouteProgress={stopIndex:number;prefixDistance:number;remainingDistance:number;reason:StopReason;uncertain:boolean;prefixUnknown:number};
export type Route={id:string;points:Coordinate[];distance:number;stairs:number;unknown:number;rough:number;steep:number;ascent:number;descent:number;gradeKnown:number;startGap:number;endGap:number;turns:number;barriers:number;accessUnknown:number;conditional?:boolean;terrainMax?:number;terrainCovered?:number;cadCaution?:number;approachOnly?:boolean;remainingGap?:number;progress?:RouteProgress};
type Edge={key:string;to:number;distance:number;tags:Tags;node:Tags;grade:number|null};
const deny=(s?:string)=>['no','private','customers','permit'].includes(s??'');
const rough=(t:Tags)=>['cobblestone','sett','gravel','fine_gravel','ground','dirt','sand','mud','grass','unpaved','pebblestone'].includes(t.surface)||['bad','very_bad','horrible','very_horrible','impassable'].includes(t.smoothness);
const barrier=(t:Tags)=>['stile','turnstile','kissing_gate','cycle_barrier','block','lift_gate','swing_gate','gate','bollard','chain','log'].includes(t.barrier)&&t.wheelchair!=='yes'||['raised','rolled','yes'].includes(t.kerb)||t.wheelchair==='no'||t.wheelchair==='limited';
function grade(t:Tags):number|null{const s=t.incline?.trim();if(!s)return null;const m=/^([+-]?\d+(?:\.\d+)?)%$/.exec(s);if(!m)return null;const n=Number(m[1]);return Number.isFinite(n)&&Math.abs(n)<=100?n:null;}
const steep=(e:Edge)=>e.grade!==null&&Math.abs(e.grade)>6||e.tags.incline==='up'||e.tags.incline==='down'||e.tags.incline==='steep';
const walking=(t:Tags)=>t.foot==='no'||t.foot==='use_sidepath'||deny(t.foot)||(!t.foot&&deny(t.access))?false:!['motorway','motorway_link','trunk','trunk_link','construction','proposed','raceway','bridleway'].includes(t.highway)&&!!t.highway;
function usable(e:Edge,profiles:Profile[],conditional=false){const t=e.tags,n=e.node;if(deny(n.foot)||(!n.foot&&deny(n.access)))return false;const mobility=profiles.includes('wheelchair')||profiles.includes('mobility');if(mobility&&(t.highway==='steps'||barrier(t)||barrier(n)))return false;if(profiles.includes('wheelchair')){if(e.grade!==null&&Math.abs(e.grade)>6||t.incline==='steep'||['bad','very_bad','horrible','very_horrible','impassable'].includes(t.smoothness)||['sand','mud'].includes(t.surface))return false;if(!conditional&&(steep(e)||rough(t)))return false;}return true;}
function unknown(e:Edge){return e.grade===null||!e.tags.surface||e.tags.wheelchair!=='yes'||!e.tags.width||rough(e.tags);}
const terrainMax=(t:Tags)=>{const raw=t['buga:dgm_max_grade'];const n=Number(raw);return raw!==undefined&&raw!==''&&Number.isFinite(n)&&n>=0?n:null;};
const cadRisk=(t:Tags)=>['buga:cad_stairs','buga:cad_kerbs','buga:cad_wall'].some(k=>t[k]==='yes');
function stopReason(e:Edge,source:Tags,profiles:Profile[]):{reason:StopReason;uncertain:boolean}|null{
 const t=e.tags,n=e.node;
 if(!usable(e,profiles,true)||!usable({...e,node:source},profiles,true)){
  const reason:StopReason=t.highway==='steps'?'stairs':[t,n,source].some(x=>['no','limited'].includes(x.wheelchair))?'access':[t,n,source].some(barrier)?'barrier':steep(e)?'gradient':'surface';
  return {reason,uncertain:false};
 }
 if(cadRisk(t))return {reason:'survey',uncertain:true};
 if((terrainMax(t)??0)>6)return {reason:'terrain',uncertain:true};
 return null;
}
function cost(e:Edge,profiles:Profile[]){let n=e.distance;const t=e.tags;const mobility=profiles.includes('wheelchair')||profiles.includes('mobility');if(mobility){if(cadRisk(t))n+=e.distance*6;const estimate=terrainMax(t);if(estimate!==null&&estimate>6)n+=e.distance*Math.min(8,estimate/3);if(unknown(e))n+=e.distance*.55;if(rough(t))n+=e.distance*2;if(steep(e))n+=e.distance*3;}if(profiles.includes('blind')||profiles.includes('lowVision')){if(t.highway==='steps'||rough(t)||cadRisk(t))n+=e.distance*2;if(t.tactile_paving!=='yes')n+=e.distance*.2;}if(profiles.includes('sensory')&&['primary','secondary','tertiary'].includes(t.highway))n+=e.distance*.8;return n;}

// Project to the nearest existing pedestrian segment, regardless of profile.
// An excluded segment stays excluded after splitting; no snapping past stairs.
function splitEndpoints(network:Network,start:Coordinate,end:Coordinate){
 const nodes=new Map(network.nodes.map(n=>[n.id,n]));
 let nextId=Math.min(0,...network.nodes.map(n=>n.id))-1;
 const inserted=new Map<string,{id:number;fraction:number}[]>();
 const project=(p:Coordinate)=>{
  let best:{way:number;index:number;fraction:number;point:Coordinate;distance:number;a:number;b:number}|null=null;
  const scale=Math.cos(p[1]*Math.PI/180);
  for(let wi=0;wi<network.ways.length;wi++){
   const w=network.ways[wi];if(!walking(w.tags)||w.tags.area==='yes')continue;
   for(let j=1;j<w.nodes.length;j++){
    const a=nodes.get(w.nodes[j-1]),b=nodes.get(w.nodes[j]);if(!a||!b)continue;
    const dx=(b.point[0]-a.point[0])*scale,dy=b.point[1]-a.point[1],den=dx*dx+dy*dy;
    if(den<=0)continue;
    const f=Math.max(0,Math.min(1,((p[0]-a.point[0])*scale*dx+(p[1]-a.point[1])*dy)/den));
    const point:Coordinate=[a.point[0]+f*(b.point[0]-a.point[0]),a.point[1]+f*(b.point[1]-a.point[1])],distance=metres(p,point);
    if(!best||distance<best.distance-0.000001)best={way:wi,index:j,fraction:f,point,distance,a:a.id,b:b.id};
   }
  }
  if(!best||best.distance>25)return null;
  const x=best;
  if(x.fraction<1e-8)return {id:x.a,distance:x.distance};
  if(x.fraction>1-1e-8)return {id:x.b,distance:x.distance};
  const key=x.way+':'+x.index,list=inserted.get(key)??[],existing=list.find(y=>Math.abs(y.fraction-x.fraction)<1e-8);
  if(existing)return {id:existing.id,distance:x.distance};
  const id=nextId--;nodes.set(id,{id,point:x.point,tags:{}});list.push({id,fraction:x.fraction});inserted.set(key,list);
  return {id,distance:x.distance};
 };
 const a=project(start),b=project(end);
 const ways=network.ways.map((w,wi)=>({...w,nodes:w.nodes.flatMap((id,j)=>j?[...(inserted.get(wi+':'+j)??[]).sort((a,b)=>a.fraction-b.fraction).map(x=>x.id),id]:[id])}));
 return {network:{nodes:[...nodes.values()],ways},a,b};
}

export function planRoutes(input:Network,start:Coordinate,end:Coordinate,profiles:Profile[],conditional=false,approach?:{obstacle:boolean},inspect?:{profiles:Profile[];obstacle:boolean}):Route[]{
 const {network,a,b}=splitEndpoints(input,start,end);
 if(!a||(!approach&&(!b||a.id===b.id)))return [];
 const nodes=new Map(network.nodes.map(n=>[n.id,n])),graph=new Map<number,Edge[]>();
 const add=(from:number,to:number,tags:Tags,key:string,g:number|null)=>{const a=nodes.get(from),b=nodes.get(to);if(!a||!b||from===to)return;const d=metres(a.point,b.point);if(!Number.isFinite(d)||d<.05)return;if(approach&&(tags['buga:cad_stairs']==='yes'||tags['buga:cad_wall']==='yes'))return; if(approach?.obstacle){const scale=Math.cos(end[1]*Math.PI/180),dx=(b.point[0]-a.point[0])*scale,dy=b.point[1]-a.point[1],f=Math.max(0,Math.min(1,((end[0]-a.point[0])*scale*dx+(end[1]-a.point[1])*dy)/(dx*dx+dy*dy)));const closest:Coordinate=[a.point[0]+f*(b.point[0]-a.point[0]),a.point[1]+f*(b.point[1]-a.point[1])];if(metres(closest,end)<5)return;}const e={key,to,distance:d,tags,node:b.tags,grade:g};if(!usable({...e,node:a.tags},profiles,conditional)||!usable(e,profiles,conditional))return;const list=graph.get(from)??[];list.push(e);graph.set(from,list);};
 for(const w of network.ways){if(!walking(w.tags)||w.tags.area==='yes')continue;const g=grade(w.tags);for(let i=1;i<w.nodes.length;i++){const a=w.nodes[i-1],b=w.nodes[i],key=w.id+':'+i;if(w.tags['oneway:foot']!=='-1')add(a,b,w.tags,key,g);if(w.tags['oneway:foot']!=='yes')add(b,a,w.tags,key,g===null?null:-g);}}
 if(!graph.has(a.id))return [];
 const source=a.id,penalty=new Map<string,number>(),results:Route[]=[],seen=new Set<string>();
 for(let attempt=0;attempt<(approach?1:10)&&results.length<3;attempt++){
  const best=new Map<number,number>([[source,0]]),prev=new Map<number,{from:number;edge:Edge}>(),queue=new Set<number>([source]),done=new Set<number>();
  while(queue.size){let u:number|undefined,min=Infinity;for(const id of queue){const d=best.get(id)!;if(d<min){min=d;u=id;}}if(u===undefined)break;queue.delete(u);if(!approach&&u===b?.id)break;done.add(u);for(const e of graph.get(u)??[]){if(done.has(e.to))continue;const d=min+cost(e,profiles)*(1+(penalty.get(e.key)??0));if(d<(best.get(e.to)??Infinity)){best.set(e.to,d);prev.set(e.to,{from:u,edge:e});queue.add(e.to);}}}
  // An approach ends on a reachable mapped node, never at an invented connector.
  const initialGap=metres(nodes.get(source)!.point,end);
  const candidates=approach?[...done].filter(id=>id!==source&&prev.has(id)).map(id=>({id,gap:metres(nodes.get(id)!.point,end)})).filter(x=>x.gap<=60&&x.gap>=5&&x.gap+3<initialGap).sort((x,y)=>x.gap-y.gap||(best.get(x.id)??Infinity)-(best.get(y.id)??Infinity)):[];
  const target=approach?candidates[0]?.id:b?.id;
  if(target===undefined||!prev.has(target))break;const ids=[target],edges:Edge[]=[];let cursor=target;while(cursor!==source){const p=prev.get(cursor)!;ids.push(p.from);edges.push(p.edge);cursor=p.from;}ids.reverse();edges.reverse();for(const e of edges)penalty.set(e.key,(penalty.get(e.key)??0)+1.5);
  const signature=ids.join(',');if(seen.has(signature))continue;seen.add(signature);
  const distance=edges.reduce((n,e)=>n+e.distance,0);if(results.length&&distance>results[0].distance*3)continue;
  const points=ids.map(id=>nodes.get(id)!.point);let turns=0;for(let i=2;i<points.length;i++){const a=points[i-2],b=points[i-1],c=points[i];const x=Math.atan2(b[1]-a[1],(b[0]-a[0])*Math.cos(b[1]*Math.PI/180)),y=Math.atan2(c[1]-b[1],(c[0]-b[0])*Math.cos(b[1]*Math.PI/180));if(Math.abs(Math.atan2(Math.sin(y-x),Math.cos(y-x)))>Math.PI/4)turns++;}
  let progress:RouteProgress|undefined;
  if(inspect){let prefixDistance=0,prefixUnknown=0;for(let i=0;i<edges.length;i++){const e=edges[i];const stop=stopReason(e,nodes.get(ids[i])!.tags,inspect.profiles)??(inspect.obstacle&&i===edges.length-1?{reason:'destination' as const,uncertain:true}:null);if(stop){progress={stopIndex:i,prefixDistance,remainingDistance:Math.max(0,distance-prefixDistance),prefixUnknown,...stop};break;}prefixDistance+=e.distance;if(unknown(e)||rough(e.tags)||steep(e))prefixUnknown+=e.distance;}}
  results.push({progress,id:'route-'+results.length,approachOnly:!!approach,remainingGap:approach?metres(points[points.length-1],end):undefined,conditional:conditional||((profiles.includes('wheelchair')||profiles.includes('mobility'))&&edges.some(e=>cadRisk(e.tags)||(terrainMax(e.tags)??0)>6)),terrainMax:edges.some(e=>terrainMax(e.tags)!==null)?Math.max(...edges.map(e=>terrainMax(e.tags)??0)):undefined,terrainCovered:edges.filter(e=>terrainMax(e.tags)!==null).reduce((n,e)=>n+e.distance,0),cadCaution:edges.filter(e=>cadRisk(e.tags)).reduce((n,e)=>n+e.distance,0),points,distance,stairs:edges.filter(e=>e.tags.highway==='steps').reduce((n,e)=>n+e.distance,0),unknown:edges.filter(unknown).reduce((n,e)=>n+e.distance,0),rough:edges.filter(e=>rough(e.tags)).reduce((n,e)=>n+e.distance,0),steep:edges.filter(steep).reduce((n,e)=>n+e.distance,0),ascent:edges.reduce((n,e)=>n+Math.max(0,(e.grade??0)*e.distance/100),0),descent:edges.reduce((n,e)=>n+Math.max(0,-(e.grade??0)*e.distance/100),0),gradeKnown:edges.filter(e=>e.grade!==null).reduce((n,e)=>n+e.distance,0),startGap:a.distance,endGap:approach?0:b!.distance,turns,barriers:edges.filter(e=>barrier(e.tags)||barrier(e.node)).length,accessUnknown:edges.filter(e=>e.tags.wheelchair!=='yes').reduce((n,e)=>n+e.distance,0)});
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

export function assessRoutes(network:Network,start:Coordinate,end:Coordinate,profiles:Profile[]){
 const strict=planRoutes(network,start,end,profiles);
 if(strict.length)return {routes:strict,reason:strict[0].conditional?'conditional' as const:'found' as const};
 if(profiles.includes('wheelchair')){
  const cautious=planRoutes(network,start,end,profiles,true);
  if(cautious.length)return {routes:cautious,reason:'conditional' as const};
 }
 const endpoints=splitEndpoints(network,start,end);
 if(!endpoints.a||!endpoints.b)return {routes:[],reason:'off-network' as const};
 if(endpoints.a.id===endpoints.b.id)return {routes:[],reason:'same-point' as const};
 const walking=profiles.length?planRoutes(network,start,end,[]):[];
 return {routes:[],reason:walking.length?'profile-blocked' as const:'disconnected' as const};
}

/** Offer a partial route only, preserving all mobility exclusions and real mapped topology. */
export function findApproach(network:Network,start:Coordinate,end:Coordinate,profiles:Profile[],obstacle=false):Route[]{
 if(!profiles.includes('wheelchair')&&!profiles.includes('mobility'))return [];
 const strict=planRoutes(network,start,end,profiles,false,{obstacle});
 return strict.length?strict:planRoutes(network,start,end,profiles,true,{obstacle});
}

/** Walking-route diagnosis only: show the prefix before the first known exclusion or unresolved survey/terrain warning. The rest is context, never wheelchair directions. */
export function inspectMobilityRoutes(network:Network,start:Coordinate,end:Coordinate,profiles:Profile[],obstacle=false):Route[]{
 if(!profiles.includes('wheelchair')&&!profiles.includes('mobility'))return [];
 return planRoutes(network,start,end,[],false,undefined,{profiles,obstacle}).filter(r=>!!r.progress).sort((a,b)=>a.progress!.remainingDistance-b.progress!.remainingDistance||a.distance-b.distance);
}
