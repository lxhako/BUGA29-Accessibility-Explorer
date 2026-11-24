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
