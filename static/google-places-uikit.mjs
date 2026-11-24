/**
 * Opt-in Google Places UI Kit for use alongside our independent MapLibre map.
 *
 * Google's Places UI Kit components render all Google-owned content and
 * attribution. Never copy their accessibility claims into the OSM GeoJSON,
 * existing wheelchair filters, data store or frontend accessibility ratings.
 */
export function searchPhrase(place,region){
  if(!place||typeof place.name!=='string')return null;
  const name=place.name.trim().replace(/\s+/g,' ').slice(0,115);
  if(name.length<3||/^(unknown|unnamed|bench|toilets?|parking|bus.stop|other)$/i.test(name)){
    return null;
  }
  const town=region==='st-goar-rheinfels'?'St. Goar':region==='bacharach'?'Bacharach':null;
  if(!town)return null;
  const clean=name.replace(/[<>\u0000-\u001f]/g,'');
  return clean+' '+town+' Germany';
}

export function validGoogleSelection(place){
  // The UI Kit supplies a Place object with an ID. Do not use its other
  // content in non-Google map layers or save it to any local cache.
  const id=place?.id;
  return typeof id==='string'&&/^[A-Za-z0-9_-]{8,256}$/.test(id)?id:null;
}

let placesLibraryPromise=null;
let configuredBrowserKey=null;

export async function loadPlacesUiKit(browserKey,language='en'){
  if(typeof browserKey!=='string'||browserKey.length<10){
    throw Error('A restricted Places UI Kit browser key is required');
  }
  if(placesLibraryPromise){
    if(configuredBrowserKey!==browserKey){
      throw Error('Reload the page to change the Places UI Kit API key');
    }
    return placesLibraryPromise;
  }
  configuredBrowserKey=browserKey;

  // Official Maps JavaScript API Dynamic Library Import bootstrap. Loading
  // starts only in response to the visitor clicking "Check Google".
  // https://developers.google.com/maps/documentation/javascript/load-maps-js-api
  ((g)=>{
    let h,a,k,p='The Google Maps JavaScript API',c='google',
      l='importLibrary',q='__ib__',m=document,b=window;
    let d=b[c]||(b[c]={}),r=d.maps||(d.maps={}),
      e=new URLSearchParams(),u=()=>h||(h=new Promise(async(resolve,reject)=>{
        a=m.createElement('script');
        e.set('libraries',[...rLibs]+'');
        for(k in g)e.set(k.replace(/[A-Z]/g,ch=>'_'+ch[0].toLowerCase()),g[k]);
        e.set('callback',c+'.maps.'+q);
        a.src='https://maps.'+c+'apis.com/maps/api/js?'+e;
        r[q]=resolve;
        a.onerror=()=>h=reject(Error(p+' could not load.'));
        m.head.append(a);
      })),rLibs=new Set();
    if(r[l])return;
    r[l]=(f,...n)=>rLibs.add(f)&&u().then(()=>r[l](f,...n));
  })({key:browserKey,v:'weekly',language:/^[a-z]{2}$/.test(language)?language:'en'});

  placesLibraryPromise=window.google.maps.importLibrary('places');
  try{
    return await placesLibraryPromise;
  }catch(error){
    placesLibraryPromise=null;
    throw error;
  }
}

// The UI Kit exposes IDs and coordinates, but not guaranteed business names.
// A name-targeted, geographically restricted query is only a probable match.
// Reject ambiguity rather than assigning an unrelated business's accessibility.
export function uniqueNearbyMatch(place, candidates, radius=25){
  if(!Number.isFinite(place?.lat)||!Number.isFinite(place?.lon)||!Array.isArray(candidates)||candidates.length!==1)return null;
  const candidate=candidates[0],id=validGoogleSelection(candidate);
  const point=candidate?.location;
  const lat=typeof point?.lat==='function'?point.lat():point?.lat;
  const lon=typeof point?.lng==='function'?point.lng():point?.lng;
  if(!id||!Number.isFinite(lat)||!Number.isFinite(lon))return null;
  const rad=Math.PI/180;
  const a=Math.sin((lat-place.lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(place.lat*rad)*Math.sin((lon-place.lon)*rad/2)**2;
  return 6371000*2*Math.asin(Math.min(1,Math.sqrt(a)))<=radius?id:null;
}
