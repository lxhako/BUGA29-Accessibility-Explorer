import type {FeatureCollection} from 'geojson';
export type Rating='yes'|'limited'|'no'|'unknown';
export type Region='st-goar-rheinfels'|'bacharach';
export type Place={id:string;name:string;lat:number;lon:number;category:string;wheelchair:Rating;sources?:string[];source:string;provider?:string;license?:string;updated_at?:string;address?:string;opening_hours?:string;wheelchair_description?:string;conflict?:boolean};
export type Layers={poi:boolean;boundary:boolean};
export const regions:Record<Region,{label:string;center:[number,number];zoom:number}>={'st-goar-rheinfels':{label:'Burg Rheinfels',center:[7.7046,50.1543],zoom:17.2},bacharach:{label:'Bacharach',center:[7.7705002,50.057556],zoom:15.1}};
export const colors:Record<Rating,string>={yes:'#16845c',limited:'#b7791f',no:'#c43e49',unknown:'#64748b'};
export const ratings:Record<Rating,string>={yes:'Reported accessible',limited:'Partially accessible',no:'Reported not accessible',unknown:'Unknown'};
export const empty:FeatureCollection={type:'FeatureCollection',features:[]};
export async function get<T>(path:string,signal?:AbortSignal):Promise<T>{const r=await fetch(path,{signal,cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json() as Promise<T>;}
