import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCad} from '../static/rheinfels-cad.mjs';

const fixture=()=>({type:'FeatureCollection',metadata:{status:'unverified_geometry'},features:[
  {type:'Feature',geometry:{type:'Point',coordinates:[7.7046,50.1543]},properties:{layer:'survey',accessibility:'yes'}},
  {type:'Feature',geometry:{type:'LineString',coordinates:[[7.7046,50.1543],[7.7047,50.1544]]},properties:{layer:'paths'}}
]});

test('accepts local survey, sanitizes accessibility and calculates bounds',()=>{
  const result=validateCad(fixture());
  assert.deepEqual(result.bounds,[7.7046,50.1543,7.7047,50.1544]);
  assert.deepEqual(result.layers,['paths','survey']);
  assert.equal(result.collection.features[0].properties.accessibility,'unknown');
});
test('rejects unverified schema, wrong coordinates and unsupported geometry',()=>{
  const a=fixture();delete a.metadata;assert.throws(()=>validateCad(a));
  const b=fixture();b.features[0].geometry.coordinates=[450000,5500000];assert.throws(()=>validateCad(b));
  const c=fixture();c.features[0].geometry.type='Polygon';assert.throws(()=>validateCad(c));
});
