import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrateAnchors,toMeters,fromMeters,validDraftGeoJSON} from '../static/geo-calibration.mjs';

const center=[7.7046,50.1543];
const anchors=[
  {u:0,v:0,lon:7.7040,lat:50.1549},
  {u:1,v:0,lon:7.7052,lat:50.1549},
  {u:0,v:1,lon:7.7040,lat:50.1538},
];

test('web mercator round trip',()=>{
  const [x,y]=toMeters(...center);
  const [lon,lat]=fromMeters(x,y);
  assert.ok(Math.abs(lon-center[0])<1e-9);
  assert.ok(Math.abs(lat-center[1])<1e-9);
});

test('three points produce correctly ordered image corners',()=>{
  const result=calibrateAnchors(anchors,{center,radiusMeters:5000});
  assert.equal(result.corners.length,4);
  assert.ok(Math.abs(result.corners[0][0]-anchors[0].lon)<1e-7);
  assert.ok(Math.abs(result.corners[0][1]-anchors[0].lat)<1e-7);
  assert.ok(Math.abs(result.corners[1][0]-anchors[1].lon)<1e-7);
  assert.ok(Math.abs(result.corners[3][1]-anchors[2].lat)<1e-7);
  assert.ok(result.rmseMeters<0.001);
  assert.equal(result.projection,'affine-web-mercator');
});

test('reject degenerate, wildly scaled and remote alignments',()=>{
  assert.throws(()=>calibrateAnchors(anchors.slice(0,2),{center}));
  assert.throws(()=>calibrateAnchors([
    {u:0,v:0,lon:7.704,lat:50.154},
    {u:0.25,v:0.25,lon:7.705,lat:50.155},
    {u:0.5,v:0.5,lon:7.706,lat:50.156},
  ],{center}),/collinear/);
  assert.throws(()=>calibrateAnchors([
    {...anchors[0],lon:4},
    {...anchors[1],lon:4.1},
    {...anchors[2],lon:4.2},
  ],{center}),/scale|outside/);
});

test('reject inconsistent fourth reference point',()=>{
  assert.throws(()=>calibrateAnchors([...anchors,{
    u:1,v:1,lon:7.79,lat:50.17,
  }],{center}),/scale|outside|disagree/);
});

const example={
  type:'FeatureCollection',
  features:[
    {type:'Feature',geometry:{type:'Point',coordinates:[7.7046,50.1543]},
     properties:{name:'Draft WC',verification:'verified',accessibility:'yes'}},
    {type:'Feature',geometry:{type:'LineString',
      coordinates:[[7.7046,50.1543],[7.7047,50.1544]]},
     properties:{name:'Draft footpath',surface:'cobblestone',gradient_pct:8,width_m:1.2}},
  ],
};

test('draft GeoJSON is normalised to unverified regardless of imported claims',()=>{
  const got=validDraftGeoJSON(example,{center});
  assert.equal(got.features.length,2);
  assert.equal(got.features[0].properties.accessibility,'unknown');
  assert.equal(got.features[0].properties.verification,'unverified_plan_digitization');
  assert.equal(got.features[1].properties.gradient_pct,8);
  assert.equal(got.features[1].properties.width_m,1.2);
});

test('reject unsafe geometry, invalid width and outside-pilot points',()=>{
  assert.throws(()=>validDraftGeoJSON({type:'FeatureCollection',features:[
    {type:'Feature',geometry:{type:'Polygon',coordinates:[]}},
  ]},{center}));
  assert.throws(()=>validDraftGeoJSON({type:'FeatureCollection',features:[
    {type:'Feature',geometry:{type:'Point',coordinates:[7.7046,50.1543]},
     properties:{width_m:-2}},
  ]},{center}));
  assert.throws(()=>validDraftGeoJSON({type:'FeatureCollection',features:[
    {type:'Feature',geometry:{type:'Point',coordinates:[13.4,52.5]}},
  ]},{center}));
});
