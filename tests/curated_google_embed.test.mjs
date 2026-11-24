import test from 'node:test';
import assert from 'node:assert/strict';
import {validPoint,curatedLocations,embedUrl} from '../static/curated-google-embed.mjs';

const fixtures=[
  {id:1,name:'Burg Rheinfels',lat:50.1547,lon:7.7047,category:'castle'},
  {id:2,name:'St. Goar station',lat:50.1528,lon:7.713,category:'station'},
  {id:3,name:'Accessible parking (OSM tag unverified)',lat:50.153,lon:7.706,category:'parking'},
  {id:4,name:'Local supermarket',lat:50.153,lon:7.705,category:'supermarket'},
  {id:5,name:'Outside pilot station',lat:49.3,lon:7.0,category:'station'},
  {id:6,name:'Same spot as castle',lat:50.1547,lon:7.7047,category:'museum'},
];
test('curation starts with pilot centre and only includes category-whitelisted sources',()=>{
  const rows=curatedLocations('st-goar-rheinfels',fixtures);
  assert.equal(rows[0].id,'st-goar-rheinfels:center');
  assert.equal(rows[0].source,'approximate pilot centre');
  assert.ok(rows.find(p=>p.name==='Burg Rheinfels'));
  assert.ok(rows.find(p=>p.name==='St. Goar station'));
  assert.equal(rows.some(p=>p.name==='Local supermarket'),false);
  assert.equal(rows.some(p=>p.name==='Outside pilot station'),false);
  assert.equal(rows.some(p=>p.name==='Same spot as castle'),false);
  assert.ok(rows.length<=6);
});
test('each region keeps independent curated places',()=>{
  const rh=curatedLocations('st-goar-rheinfels',fixtures);
  const ba=curatedLocations('bacharach',fixtures);
  assert.equal(ba.length,1);
  assert.notEqual(rh[0].name,ba[0].name);
  assert.deepEqual(curatedLocations('invalid',fixtures),[]);
});
test('iframe streetview and satellite use only official embed paths and a user-provided key',()=>{
  const key='AIzaTEST_BROWSER_KEY_RESTRICTED';
  const street=new URL(embedUrl({key,mode:'streetview',lat:50.1543,lon:7.7046,language:'de'}));
  assert.equal(street.origin,'https://www.google.com');
  assert.equal(street.pathname,'/maps/embed/v1/streetview');
  assert.equal(street.searchParams.get('location'),'50.154300,7.704600');
  assert.equal(street.searchParams.get('radius'),'80');
  assert.equal(street.searchParams.get('key'),key);
  assert.equal(street.searchParams.get('language'),'de');
  const sat=new URL(embedUrl({key,mode:'satellite',lat:50.1543,lon:7.7046}));
  assert.equal(sat.pathname,'/maps/embed/v1/view');
  assert.equal(sat.searchParams.get('maptype'),'satellite');
  assert.equal(sat.searchParams.get('zoom'),'18');
  assert.equal(sat.searchParams.get('center'),'50.154300,7.704600');
});
test('no key, invalid mode or invalid coordinates cannot create an iframe',()=>{
  assert.equal(embedUrl({key:'',mode:'satellite',lat:50,lon:7}),null);
  assert.equal(embedUrl({key:'key',mode:'invalid',lat:50,lon:7}),null);
  assert.equal(embedUrl({key:'key',mode:'streetview',lat:150,lon:7}),null);
  assert.equal(validPoint(NaN,7),false);
  assert.equal(validPoint(50,7),true);
});

test('Street View search radius can cover nearby roads without being unbounded',()=>{
  const url=new URL(embedUrl({key:'RESTRICTED_BROWSER_TEST_KEY',mode:'streetview',
    lat:50.1543,lon:7.7046,radiusMeters:250}));
  assert.equal(url.searchParams.get('radius'),'250');
  const capped=new URL(embedUrl({key:'RESTRICTED_BROWSER_TEST_KEY',mode:'streetview',
    lat:50.1543,lon:7.7046,radiusMeters:9000}));
  assert.equal(capped.searchParams.get('radius'),'500');
});
