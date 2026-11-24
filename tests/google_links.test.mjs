import test from 'node:test';
import assert from 'node:assert/strict';
import {googleMapsUrl,googlePanoramaUrl,googlePosition,GOOGLE_MAPS_HOME} from '../static/google-links.mjs';

test('opens satellite map at St Goar coordinates without credentials',()=>{
  const url=new URL(googleMapsUrl(50.1543,7.7046,18));
  assert.equal(url.origin,'https://www.google.com');
  assert.equal(url.searchParams.get('api'),'1');
  assert.equal(url.searchParams.get('map_action'),'map');
  assert.equal(url.searchParams.get('center'),'50.154300,7.704600');
  assert.equal(url.searchParams.get('zoom'),'18');
  assert.equal(url.searchParams.get('basemap'),'satellite');
  assert.ok(!url.searchParams.has('key'));
});

test('Street View deep link passes a viewpoint rather than assuming coverage',()=>{
  const url=new URL(googlePanoramaUrl(50.1543,7.7046));
  assert.equal(url.searchParams.get('map_action'),'pano');
  assert.equal(url.searchParams.get('viewpoint'),'50.154300,7.704600');
  assert.equal(url.searchParams.get('api'),'1');
  assert.ok(!url.searchParams.has('pano'));
});

test('invalid coordinates never produce an unsafe or broken link',()=>{
  for(const [lat,lon] of [[100,0],[0,-181],[NaN,7],[50,Infinity]]){
    assert.equal(googleMapsUrl(lat,lon),GOOGLE_MAPS_HOME);
    assert.equal(googlePanoramaUrl(lat,lon),GOOGLE_MAPS_HOME);
    assert.equal(googlePosition(lat,lon),null);
  }
});

test('zoom is constrained and nonfinite zoom falls back to a safe value',()=>{
  assert.equal(new URL(googleMapsUrl(50,7,-9)).searchParams.get('zoom'),'0');
  assert.equal(new URL(googleMapsUrl(50,7,35)).searchParams.get('zoom'),'21');
  assert.equal(new URL(googleMapsUrl(50,7,NaN)).searchParams.get('zoom'),'18');
});
