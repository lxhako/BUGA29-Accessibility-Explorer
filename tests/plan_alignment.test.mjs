import test from 'node:test';
import assert from 'node:assert/strict';
import {registerPlan} from '../static/plan-alignment.mjs';

const width=1000,height=1000;
const geo=(x,y)=>({x,y,lat:50.155-y*.000002,lon:7.703+x*.000003});
const pairs=[geo(100,100),geo(900,100),geo(100,900),geo(750,780)];

test('three controls and a separate check recover a known affine map',()=>{
  const result=registerPlan(width,height,pairs,[{id:'R1',kind:'barrier',note:'test',x:500,y:500}]);
  assert.equal(result.preview_allowed,true);
  assert.ok(result.check_error_m<.001);
  assert.equal(result.verification,'unverified_draft_alignment');
  assert.ok(Math.abs(result.corners[0][0]-7.703)<1e-10);
  assert.ok(Math.abs(result.corners[0][1]-50.155)<1e-10);
  assert.ok(Math.abs(result.markers[0].coordinates[0]-7.7045)<1e-10);
});
test('independent disagreement blocks preview',()=>{
  const bad=[...pairs.slice(0,3),{...pairs[3],lat:pairs[3].lat+.001}];
  const result=registerPlan(width,height,bad);
  assert.equal(result.preview_allowed,false);
  assert.ok(result.check_error_m>10);
});
test('collinear, duplicate and distant points cannot register',()=>{
  assert.throws(()=>registerPlan(width,height,[geo(100,100),geo(500,500),geo(900,900),geo(750,100)]));
  assert.throws(()=>registerPlan(width,height,[pairs[0],pairs[0],pairs[2],pairs[3]]));
  assert.throws(()=>registerPlan(width,height,[...pairs.slice(0,3),{...pairs[3],lat:0}]));
});
