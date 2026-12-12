import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCad,visibleCad,presetView,presentedCad,searchCad,zoomBand,cadCategories} from '../src/cad.ts';
const line=(layer)=>({type:'Feature',geometry:{type:'LineString',coordinates:[[7.7046,50.1543],[7.7047,50.1544]]},properties:{layer}});
const point=(layer,annotation)=>({type:'Feature',geometry:{type:'Point',coordinates:[7.7046,50.1543]},properties:{layer,annotation,entity:'MTEXT'}});
const data=validateCad({type:'FeatureCollection',metadata:{status:'unverified_geometry'},features:[line('101_15_Treppe'),line('3D$Mauerwerk'),line('VERDECKTE KANTEN$102_15_Trep'),point('Höhenpunkte','123.45'),point('Treppe','5')]});
test('default visitor view hides walls, hidden edges and annotations',()=>{
 const view=presetView('accessibility');
 const filtered=visibleCad(data,true,view.enabled,'');
 assert.equal(presentedCad(filtered,view,3).length,1);
 assert.equal(presentedCad(filtered,view,0).length,0);
});
test('technical mode retains data with zoom-dependent annotation visibility',()=>{
 const view=presetView('technical');
 const filtered=visibleCad(data,true,view.enabled,'');
 assert.equal(presentedCad(filtered,view,2).length,3);
 assert.equal(presentedCad(filtered,view,3).length,5);
 assert.equal(presentedCad(filtered,{...view,adaptive:false},0).length,5);
 assert.equal(searchCad(filtered,'123.45','en',true).length,1);
 assert.equal(data.collection.features.length,5);
});
test('zoom boundaries and independent filters',()=>{
 assert.deepEqual([14.9,15,17,18.5].map(zoomBand),[0,1,2,3]);
 assert.equal(visibleCad(data,true,cadCategories,'3D$Mauerwerk').length,1);
 assert.equal(visibleCad(data,false,cadCategories,'').length,0);
});

import {visitorFeatures,metres,distanceTotal} from '../src/visitor.ts';
test('visitor groups are reversible display groups and distance is horizontal',()=>{
 const view=presetView('technical');
 const features=presentedCad(visibleCad(data,true,view.enabled,''),view,3);
 const grouped=visitorFeatures(features,true);
 assert.ok(grouped.some(f=>f.properties.groupCount));
 const groups=grouped.filter(f=>f.properties.groupCount);
 assert.equal(groups.length,1);
 assert.deepEqual(groups.flatMap(f=>f.properties.groupIds).sort(),['cad-1','cad-3']);
 assert.equal(grouped.filter(f=>!f.properties.groupCount).length,3);
 assert.ok(grouped.some(f=>f.properties.annotation==='5'));
 assert.equal(data.collection.features[2].properties.category,'stairs');
 assert.equal(visitorFeatures(features,false),features);
 assert.equal(distanceTotal([[7.7,50.15],[7.7,50.15]]),0);
 assert.ok(metres([7.7,50.15],[7.7,50.151])>110);
});

import {rawGradient,elevationSummary} from '../src/analysis.ts';
test('raw geometry gradient never implies path accessibility',()=>{
 const f={...data.collection.features[0],properties:{...data.collection.features[0].properties,zBasis:'raw_cad_z_datum_unverified',zStart:100,zEnd:101,lengthM:10,zMin:100,zMax:101}};
 assert.equal(rawGradient(f).percent,10);
 assert.equal(rawGradient({...f,properties:{...f.properties,lengthM:0}}),null);
 assert.equal(rawGradient({...f,properties:{...f.properties,groupCount:2}}),null);
 assert.deepEqual(elevationSummary([f]),{count:1,annotations:0,min:100,max:101});
});

import {surveyedVertices,localVertices,profile} from '../src/survey3d.ts';
test('3D uses complete raw per-vertex Z and rejects missing or placeholder heights',()=>{
 const original=data.collection.features[0];
 const f={...original,properties:{...original.properties,zBasis:'raw_cad_z_datum_unverified',zValues:[100,101]}};
 assert.equal(surveyedVertices(f).length,2);
 assert.equal(localVertices(surveyedVertices(f),surveyedVertices(f)[0])[1][2],1);
 assert.equal(profile(f)[1].z,101);
 assert.deepEqual(surveyedVertices({...f,properties:{...f.properties,zValues:[100]}}),[]);
 assert.deepEqual(surveyedVertices({...f,properties:{...f.properties,zValues:[0,0]}}),[]);
});

import {annotationHeight} from '../src/survey3d.ts';
test('annotation heights are separate from surveyed geometry and strictly parsed',()=>{
 const f=data.collection.features[3];
 const ground={...f,properties:{...f.properties,annotation:'G-Pt_157.84'}};
 assert.equal(annotationHeight(ground).value,157.84);
 assert.equal(annotationHeight(ground).kind,'ground');
 assert.deepEqual(surveyedVertices(ground),[]);
 assert.equal(annotationHeight({...ground,properties:{...ground.properties,annotation:'Pt-Unterirdisch_135,60'}}).kind,'underground');
 assert.equal(annotationHeight({...ground,properties:{...ground.properties,annotation:'G-Pt_157.84 extra'}}),null);
 assert.equal(annotationHeight({...ground,properties:{...ground.properties,annotation:'123.45'}}),null);
});

import {wheelchairEvidence,distanceToFeature} from '../src/wheelchair.ts';
test('wheelchair inspection distinguishes stair evidence from unknown accessibility',()=>{
 const f=data.collection.features[0],p=[7.70465,50.15435];
 assert.ok(distanceToFeature(p,f)<0.1);
 assert.equal(wheelchairEvidence(p,[f],[]).status,'barrier');
 assert.equal(wheelchairEvidence(p,[],[]).status,'unknown');
 assert.equal(wheelchairEvidence(p,[{...f,properties:{...f.properties,layer:'VERDECKTE KANTEN'}}],[]).status,'unknown');
 assert.equal(wheelchairEvidence(p,[],[],null,{wheelchair:'yes',conflict:true}).status,'unknown');
});
test('nearby candidate ground annotations are not certified walking slopes',()=>{
 const f=data.collection.features[3],p=[7.7046,50.1543];
 const a={...f,geometry:{type:'Point',coordinates:[7.70455,50.1543]},properties:{...f.properties,annotation:'G-Pt_140.00'}};
 const b={...a,geometry:{type:'Point',coordinates:[7.70465,50.1543]},properties:{...a.properties,annotation:'G-Pt_141.00'}};
 const result=wheelchairEvidence(p,[a,b],[]);
 assert.ok(result.pair.percent>6);
 assert.equal(result.status,'caution');
 assert.equal(wheelchairEvidence(p,[a],[]).pair,null);
});

import {matchesSearch} from '../src/quickAccess.ts';
test('unified search ignores case and accents and matches all terms',()=>{
 assert.equal(matchesSearch('hohen burg',['Höhenpunkte','Burg Rheinfels']),true);
 assert.equal(matchesSearch('stairs parking',['stairs','entrances']),false);
 assert.equal(matchesSearch('  ',['anything']),true);
});

import {destinationEvidence,reportedAccess,visitorMarkers} from '../src/visitorExperience.ts';
test('public markers exclude architecture, annotations and hidden edges',()=>{
 const markers=visitorMarkers(data.collection.features,3);
 assert.equal(markers.length,1);assert.equal(markers[0].geometry.type,'Point');assert.equal(markers[0].properties.category,'stairs');assert.equal(markers[0].properties.groupCount,1);
});
test('reported access remains independent of obstacle evidence',()=>{
 const p=[7.70465,50.15435],e=destinationEvidence(p,[data.collection.features[0]],[],null,{wheelchair:'no'});
 assert.equal(e.access,'no');assert.ok(e.stairs<.1);assert.equal(e.terrain,'unknown');assert.equal(reportedAccess({wheelchair:'yes',conflict:true}),'unknown');assert.equal(destinationEvidence(p,[],[]).stairs,null);
});
test('height variation never becomes a flat or directional slope claim',()=>{
 const p=[7.7046,50.1543],f=data.collection.features[3];
 const a={...f,geometry:{type:'Point',coordinates:[7.70455,50.1543]},properties:{...f.properties,annotation:'G-Pt_140.00'}};
 const b={...a,geometry:{type:'Point',coordinates:[7.70465,50.1543]},properties:{...a.properties,annotation:'G-Pt_141.00'}};
 assert.equal(destinationEvidence(p,[a,b],[]).terrain,'variation');
 assert.equal(destinationEvidence(p,[a],[]).terrain,'unknown');
 assert.equal(destinationEvidence(p,[a,{...b,properties:{...b.properties,annotation:'G-Pt_140.00'}}],[]).terrain,'unknown');
});

import {planRoutes} from '../src/routing.ts';
test('routing uses connected mapped paths and avoids stairs for mobility profiles',()=>{
 const p=[7.7046,50.1543],nodes=[{id:1,point:p,tags:{}},{id:2,point:[7.7047,50.1543],tags:{}},{id:3,point:[7.7048,50.1543],tags:{}},{id:4,point:[7.7047,50.1544],tags:{}}];
 const network={nodes,ways:[{id:1,nodes:[1,2,3],tags:{highway:'steps'}},{id:2,nodes:[1,4,3],tags:{highway:'footway'}}]};
 const walk=planRoutes(network,p,nodes[2].point,[]);
 assert.equal(walk.length,2);assert.ok(walk[0].stairs>0);
 const wheelchair=planRoutes(network,p,nodes[2].point,['wheelchair']);
 assert.equal(wheelchair.length,1);assert.equal(wheelchair[0].stairs,0);assert.ok(wheelchair[0].unknown>0);
 assert.deepEqual(planRoutes(network,[0,0],nodes[2].point,[]),[]);
 assert.deepEqual(planRoutes({...network,ways:[network.ways[0]]},p,nodes[2].point,['wheelchair']),[]);
});
test('explicit private paths and reverse foot restrictions are respected',()=>{
 const nodes=[{id:1,point:[7.7046,50.1543],tags:{}},{id:2,point:[7.705,50.1543],tags:{}}];
 const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway',access:'private'}}]};
 assert.deepEqual(planRoutes(n,nodes[0].point,nodes[1].point,[]),[]);
 n.ways[0].tags={highway:'footway','oneway:foot':'yes',incline:'5%'};
 assert.ok(planRoutes(n,nodes[0].point,nodes[1].point,[])[0].ascent>0);
 assert.deepEqual(planRoutes(n,nodes[1].point,nodes[0].point,[]),[]);
});

test('profile routing does not snap away from a blocked mapped start',()=>{const nodes=[{id:1,point:[7.7046,50.1543],tags:{}},{id:2,point:[7.7047,50.1543],tags:{}},{id:3,point:[7.705,50.1543],tags:{}}];const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'steps'}},{id:2,nodes:[2,3],tags:{highway:'footway'}}]};assert.deepEqual(planRoutes(n,nodes[0].point,nodes[2].point,['wheelchair']),[]);});

import {defaultRouteStart} from '../src/routing.ts';
test('remote demo origin prefers a connected mapped main entrance without using GPS',()=>{
 const center=[7.7046,50.1543];
 const nodes=[{id:1,point:center,tags:{}},{id:2,point:[7.7047,50.1543],tags:{entrance:'main'}},{id:3,point:[7.7048,50.1543],tags:{entrance:'main',access:'private'}},{id:4,point:[7.70461,50.15431],tags:{entrance:'main'}}];
 const ways=[{id:1,nodes:[1,2,3],tags:{highway:'footway'}}];
 assert.deepEqual(defaultRouteStart({nodes,ways},center),{point:nodes[1].point,kind:'entrance'});
 nodes[1].tags={};assert.deepEqual(defaultRouteStart({nodes,ways},center),{point:center,kind:'nearby'});
 assert.equal(defaultRouteStart({nodes,ways:[]},center),null);
});

import {insideSite,castleBounds,castleCenter,boundedNetwork} from '../src/localArea.ts';
test('local visitor area rejects distant GPS and restricts route topology without inventing shortcuts',()=>{
 assert.equal(insideSite(castleCenter),true);assert.equal(insideSite([19.95,40.7]),false);
 const nodes=[{id:1,point:castleCenter,tags:{}},{id:2,point:[7.73,50.1543],tags:{}},{id:3,point:[7.7048,50.1543],tags:{}}];
 const network={nodes,ways:[{id:1,nodes:[1,2,3],tags:{highway:'footway'}}]};const bounded=boundedNetwork(network);
 assert.deepEqual(bounded.nodes.map(n=>n.id),[1,3]);assert.deepEqual(planRoutes(bounded,nodes[0].point,nodes[2].point,[]),[]);
 assert.ok(castleBounds[0][0]<castleCenter[0]);
});

import {visitorObstacles} from '../src/visitorExperience.ts';
test('visitor navigation does not expose architectural entrance groups as destinations or obstacle markers',()=>{
 const stairs=data.collection.features[0];
 const opening={...stairs,properties:{...stairs.properties,id:'door',category:'entrances',layer:'Tor-Tuer'}};
 const kerb={...stairs,properties:{...stairs.properties,id:'kerb',category:'kerbs',layer:'Bordstein'}};
 const features=[stairs,opening,kerb];
 assert.ok(visitorMarkers(features,3).some(f=>f.properties.category==='entrances'));
 assert.deepEqual(visitorObstacles(features,3).map(f=>f.properties.category).sort(),['kerbs','stairs']);
 assert.equal(features.length,3);
});

import {assessRoutes} from '../src/routing.ts';
test('snap to middle of a mapped segment and preserve real path length and gap',()=>{
 const nodes=[{id:1,point:[7.704,50.1543],tags:{}},{id:2,point:[7.706,50.1543],tags:{}}];
 const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway'}}]};
 const found=planRoutes(n,[7.7045,50.1543],[7.7055,50.1543],['wheelchair']);
 assert.equal(found.length,1);assert.ok(found[0].distance>60&&found[0].distance<80);assert.ok(found[0].startGap<.01);
 n.ways[0].tags.highway='steps';assert.deepEqual(planRoutes(n,[7.7045,50.1543],[7.7055,50.1543],['wheelchair']),[]);
});
test('rough but not explicitly impassable paths return only conditional wheelchair candidates',()=>{
 const nodes=[{id:1,point:[7.7046,50.1543],tags:{}},{id:2,point:[7.7049,50.1543],tags:{}}];
 const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway',surface:'cobblestone',incline:'up'}}]};
 const result=assessRoutes(n,nodes[0].point,nodes[1].point,['wheelchair','blind']);
 assert.equal(result.reason,'conditional');assert.equal(result.routes[0].conditional,true);assert.ok(result.routes[0].rough>0);assert.ok(result.routes[0].unknown>0);
 for(const tags of [{highway:'steps'},{highway:'footway',wheelchair:'no'},{highway:'footway',incline:'12%'},{highway:'footway',smoothness:'impassable'},{highway:'footway',barrier:'stile'}]){
  n.ways[0].tags=tags;const blocked=assessRoutes(n,nodes[0].point,nodes[1].point,['wheelchair']);assert.equal(blocked.reason,'profile-blocked');assert.equal(blocked.routes.length,0);
 }
 assert.equal(assessRoutes(n,[0,0],nodes[1].point,['wheelchair']).reason,'off-network');
});

import {enrichCadNetwork} from '../src/cadRouting.ts';
test('CAD crossings annotate existing path without adding new connections',()=>{const nodes=[{id:1,point:[7.7045,50.1543],tags:{}},{id:2,point:[7.7048,50.1543],tags:{}}];const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway'}}]};const f={...data.collection.features[0],geometry:{type:'LineString',coordinates:[[7.70465,50.15425],[7.70465,50.15435]]},properties:{...data.collection.features[0].properties,category:'stairs',annotation:null}};const out=enrichCadNetwork(n,[f]);assert.deepEqual(out.ways[0].nodes,[1,2]);assert.equal(out.ways[0].tags['buga:cad_stairs'],'yes');const r=assessRoutes(out,nodes[0].point,nodes[1].point,['wheelchair']);assert.equal(r.reason,'conditional');assert.ok(r.routes[0].cadCaution>0);});
test('bare earth estimates remain separate from reported grade and require caution',()=>{const nodes=[{id:1,point:[7.7045,50.1543],tags:{}},{id:2,point:[7.7048,50.1543],tags:{}}];const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway','buga:dgm_max_grade':'9'}}]};const r=assessRoutes(n,nodes[0].point,nodes[1].point,['wheelchair']).routes[0];assert.equal(r.terrainMax,9);assert.equal(r.gradeKnown,0);assert.equal(r.conditional,true);});

import {findApproach} from '../src/routing.ts';
test('wheelchair obstacle approach stops on reachable path before steps, not at destination',()=>{const nodes=[{id:1,point:[7.704,50.1543],tags:{}},{id:2,point:[7.7043,50.1543],tags:{}},{id:3,point:[7.7046,50.1543],tags:{}}];const network={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway'}},{id:2,nodes:[2,3],tags:{highway:'steps'}}]};const start=nodes[0].point,end=nodes[2].point;assert.equal(planRoutes(network,start,end,['wheelchair']).length,0);const result=findApproach(network,start,end,['wheelchair','blind'],true);assert.equal(result.length,1);assert.equal(result[0].approachOnly,true);assert.deepEqual(result[0].points.at(-1),nodes[1].point);assert.ok(result[0].remainingGap>5);assert.equal(result[0].stairs,0);assert.deepEqual(findApproach(network,start,end,[],true),[]);network.ways[0].tags['buga:cad_wall']='yes';assert.deepEqual(findApproach(network,start,end,['wheelchair'],true),[]);});

import {inspectMobilityRoutes} from '../src/routing.ts';
test('wheelchair diagnostic shows route prefix and remaining walking distance even far from destination',()=>{const nodes=[{id:1,point:[7.703,50.1543],tags:{}},{id:2,point:[7.704,50.1543],tags:{}},{id:3,point:[7.705,50.1543],tags:{}},{id:4,point:[7.706,50.1543],tags:{}}];const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway'}},{id:2,nodes:[2,3],tags:{highway:'steps'}},{id:3,nodes:[3,4],tags:{highway:'footway'}}]};const r=inspectMobilityRoutes(n,nodes[0].point,nodes[3].point,['wheelchair','blind'])[0];assert.equal(r.progress.reason,'stairs');assert.equal(r.progress.stopIndex,1);assert.ok(r.progress.prefixDistance>60);assert.ok(r.progress.remainingDistance>120);assert.equal(r.progress.uncertain,false);assert.ok(Math.abs(r.progress.prefixDistance+r.progress.remainingDistance-r.distance)<.001);assert.equal(planRoutes(n,nodes[0].point,nodes[3].point,['wheelchair']).length,0);n.ways[0].tags.wheelchair='no';const zero=inspectMobilityRoutes(n,nodes[0].point,nodes[3].point,['wheelchair'])[0];assert.equal(zero.progress.stopIndex,0);assert.equal(zero.progress.prefixDistance,0);assert.equal(zero.progress.reason,'access');});
test('survey or terrain warning stops diagnostic without claiming a verified barrier',()=>{const nodes=[{id:1,point:[7.704,50.1543],tags:{}},{id:2,point:[7.705,50.1543],tags:{}}];const n={nodes,ways:[{id:1,nodes:[1,2],tags:{highway:'footway','buga:cad_wall':'yes'}}]};const r=inspectMobilityRoutes(n,nodes[0].point,nodes[1].point,['wheelchair'])[0];assert.equal(r.progress.reason,'survey');assert.equal(r.progress.uncertain,true);assert.equal(r.progress.prefixDistance,0);assert.deepEqual(inspectMobilityRoutes(n,nodes[0].point,nodes[1].point,[]),[]);});

import {routeParts,stopText} from '../src/routePresentation.ts';
import {routeText} from '../src/routeCopy.ts';
test('route display separates first restriction from later unassessed walking context',()=>{const points=[[7.703,50.1543],[7.704,50.1543],[7.705,50.1543],[7.706,50.1543]];const r={points,progress:{stopIndex:1,uncertain:false,reason:'stairs'}};assert.deepEqual(routeParts(r).map(x=>x.part),['prefix','restricted','remainder']);assert.deepEqual(routeParts(r)[1].points,points.slice(1,3));assert.equal(stopText(r,routeText('en')),'Mapped stairs');r.progress.uncertain=true;assert.equal(routeParts(r)[1].part,'check');r.progress.stopIndex=0;assert.deepEqual(routeParts(r).map(x=>x.part),['check','remainder']);assert.deepEqual(routeParts({points}).map(x=>x.part),['full']);});
