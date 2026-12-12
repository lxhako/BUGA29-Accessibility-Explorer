import type {CadFeature} from './cad';
import type {Place,Rating} from './types';
import type {Coordinate} from './visitor';
import {visitorFeatures} from './visitor.ts';
import {wheelchairEvidence} from './wheelchair.ts';
export function reportedAccess(place?:Place|null):Rating{return !place||place.conflict?'unknown':place.wheelchair;}
export function visitorMarkers(features:CadFeature[],band=2){
 return visitorFeatures(features.filter(f=>['stairs','kerbs','entrances'].includes(f.properties.category)&&f.properties.annotation===null&&!/verdeckte kanten/i.test(f.properties.layer)),true,band).filter(f=>f.geometry.type==='Point'&&!!f.properties.groupCount);
}
export function destinationEvidence(point:Coordinate,features:CadFeature[],places:Place[],selected?:CadFeature|null,place?:Place|null){
 const e=wheelchairEvidence(point,features,places,selected,place);
 const stairs=selected?.properties.category==='stairs'?0:e.stairs,kerbs=selected?.properties.category==='kerbs'?0:e.kerbs;
 return {access:reportedAccess(place),stairs:stairs<=25?stairs:null,kerbs:kerbs<=25?kerbs:null,terrain:e.pair&&e.pair.rise>0?'variation' as const:'unknown' as const,nearby:e.facilities};
}

/** Public obstacle symbols only. CAD door/opening groups are not confirmed visitor destinations. */
export function visitorObstacles(features:CadFeature[],band=2){
 return visitorMarkers(features.filter(f=>f.properties.category==='stairs'||f.properties.category==='kerbs'),band);
}
