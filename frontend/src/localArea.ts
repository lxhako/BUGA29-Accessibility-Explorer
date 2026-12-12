import type {Coordinate} from './visitor';
import type {Network} from './routing';
// A fixed visitor-area rectangle, not the official property boundary.
export type SiteBounds=[Coordinate,Coordinate];
export const castleCenter:Coordinate=[7.7046,50.1543];
const half=300,dy=half/111195,dx=half/(111195*Math.cos(castleCenter[1]*Math.PI/180));
export const castleBounds:SiteBounds=[[castleCenter[0]-dx,castleCenter[1]-dy],[castleCenter[0]+dx,castleCenter[1]+dy]];
export function insideSite(point:Coordinate,bounds:SiteBounds=castleBounds):boolean{
 return Number.isFinite(point[0])&&Number.isFinite(point[1])&&point[0]>=bounds[0][0]&&point[0]<=bounds[1][0]&&point[1]>=bounds[0][1]&&point[1]<=bounds[1][1];
}
export function boundedNetwork(network:Network,bounds:SiteBounds=castleBounds):Network{
 // Keep original way sequences. Missing nodes break edges rather than joining
 // two retained points across an excluded segment.
 return {...network,nodes:network.nodes.filter(n=>insideSite(n.point,bounds)),ways:network.ways};
}
export function outerBounds(bounds:SiteBounds):SiteBounds{
 const [[w,s],[e,n]]=bounds,dx=e-w,dy=n-s;
 return [[w-dx,s-dy],[e+dx,n+dy]];
}
export const entranceLabels:Record<string,string>={en:'Possible entrance',de:'Möglicher Eingang',el:'Πιθανή είσοδος',sq:'Hyrje e mundshme',it:'Possibile ingresso',es:'Posible entrada',fr:'Entrée possible'};
export const entranceLabel=(lang:string)=>entranceLabels[lang]??entranceLabels.en;
