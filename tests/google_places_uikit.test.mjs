import test from 'node:test';
import assert from 'node:assert/strict';
import {searchPhrase,validGoogleSelection} from '../static/google-places-uikit.mjs';

test('searches named OSM places in the correct pilot region',()=>{
  assert.equal(searchPhrase({name:'Cafe Morgenstern'},'bacharach'),
    'Cafe Morgenstern Bacharach Germany');
  assert.equal(searchPhrase({name:'Hotel Rheinfels'},'st-goar-rheinfels'),
    'Hotel Rheinfels St. Goar Germany');
  assert.equal(searchPhrase({name:'    Burg   Rheinfels  '},'st-goar-rheinfels'),
    'Burg Rheinfels St. Goar Germany');
  assert.equal(searchPhrase({name:'Hotel Rheinfels'},'invalid'),null);
});

test('generic unnamed source locations are not attributed to a Google business',()=>{
  for(const label of ['Bench','Unknown','Toilets','Parking','Other','bus-stop']){
    assert.equal(searchPhrase({name:label},'bacharach'),null);
  }
  assert.equal(searchPhrase({name:'X'},'bacharach'),null);
});

test('only a Google-selected place ID may be used for details',()=>{
  assert.equal(validGoogleSelection({id:'ChIJA1234567890'}),'ChIJA1234567890');
  assert.equal(validGoogleSelection({id:'some-other-value'}),'some-other-value');
  assert.equal(validGoogleSelection({name:'Any place'}),null);
  assert.equal(validGoogleSelection({id:'<script>'}),null);
  assert.equal(validGoogleSelection({id:'short'}),null);
});

import {uniqueNearbyMatch} from '../static/google-places-uikit.mjs';
import {test as matchTest} from 'node:test';
import matchAssert from 'node:assert/strict';
matchTest('automatic match rejects ambiguous and distant results',()=>{
  const place={lat:50,lon:7};
  const candidate={id:'ChIJabcdef123',location:{lat:()=>50.00005,lng:()=>7}};
  matchAssert.equal(uniqueNearbyMatch(place,[candidate]),candidate.id);
  matchAssert.equal(uniqueNearbyMatch(place,[candidate,candidate]),null);
  matchAssert.equal(uniqueNearbyMatch(place,[{...candidate,location:{lat:50.002,lng:7}}]),null);
  matchAssert.equal(uniqueNearbyMatch(place,[]),null);
});
