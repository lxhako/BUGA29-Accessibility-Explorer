import type {Route,StopReason} from './routing';
import type {Coordinate} from './visitor';
export type RoutePart='prefix'|'restricted'|'check'|'remainder'|'approach'|'full';
export function routeParts(route:Route):{points:Coordinate[];part:RoutePart}[]{
 const p=route.progress;
 if(!p)return route.points.length>=2?[{points:route.points,part:route.approachOnly?'approach':'full'}]:[];
 const i=p.stopIndex;
 const parts:{points:Coordinate[];part:RoutePart}[]=[
  {points:route.points.slice(0,i+1),part:'prefix'},
  {points:route.points.slice(i,i+2),part:p.uncertain?'check':'restricted'},
  {points:route.points.slice(i+1),part:'remainder'}
 ];
 return parts.filter(x=>x.points.length>=2);
}
const reasons:StopReason[]=['stairs','access','barrier','gradient','surface','survey','terrain','destination'];
export function stopText(route:Route,words:string[]){return route.progress?words[66+reasons.indexOf(route.progress.reason)]:'';}
