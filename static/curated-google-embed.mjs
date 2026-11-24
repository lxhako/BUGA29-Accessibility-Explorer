/**
 * Curated optional Google Maps Embed API integration.
 *
 * MapLibre and Google are separate visualizations. No Google data is copied
 * into OSM layers and no iframe is mounted until the visitor clicks a button.
 * The approximate anchors below are for visual orientation, not accessibility
 * or surveyed building entrance locations.
 */
const REGIONS={
  bacharach:{center:[50.057556,7.7705002],label:'Bacharach town centre (approximate)'},
  'st-goar-rheinfels':{center:[50.1543,7.7046],label:'Burg Rheinfels area (approximate)'}
};
const PRIORITIES=['castle','station','halt','bus_station','bus_stop','parking','information','museum','toilets','viewpoint'];
const MAX_ENTRIES=6;

export function validPoint(lat,lon){
  return Number.isFinite(lat)&&Number.isFinite(lon)
    &&lat>=-90&&lat<=90&&lon>=-180&&lon<=180;
}
export function distanceMetres(a,b){
  const radians=Math.PI/180;
  const dLat=(a.lat-b.lat)*radians,dLon=(a.lon-b.lon)*radians;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*radians)
    *Math.cos(b.lat*radians)*Math.sin(dLon/2)**2;
  return 12742000*Math.asin(Math.min(1,Math.sqrt(Math.max(0,h))));
}
export function curatedLocations(region,places,max=MAX_ENTRIES){
  const info=REGIONS[region];
  if(!info)return [];
  const limit=Number.isInteger(max)?Math.max(1,Math.min(MAX_ENTRIES,max)):MAX_ENTRIES;
  const [lat,lon]=info.center;
  const rows=[{id:region+':center',name:info.label,lat,lon,category:'landmark',
    source:'approximate pilot centre',verified:false}];
  if(!Array.isArray(places))return rows;
  const sourceData=places.filter(p=>
    p&&validPoint(p.lat,p.lon)&&p.id!=null
    &&distanceMetres({lat,lon},p)<=2500
    &&PRIORITIES.includes(String(p.category||'').trim().toLowerCase())
  );
  for(const category of PRIORITIES){
    if(rows.length>=limit)break;
    const matches=sourceData.filter(p=>String(p.category).trim().toLowerCase()===category)
      .sort((a,b)=>distanceMetres({lat,lon},a)-distanceMetres({lat,lon},b));
    const nearest=matches.find(p=>!rows.some(row=>distanceMetres(row,p)<12));
    if(!nearest)continue;
    rows.push({
      id:'osm:'+String(nearest.id),name:String(nearest.name||category).slice(0,120),
      lat:nearest.lat,lon:nearest.lon,category,
      source:'mapped source record',verified:false
    });
  }
  return rows;
}
export function embedUrl({key,mode,lat,lon,language='en',radiusMeters=80}){
  if(!key||typeof key!=='string'||!validPoint(lat,lon))return null;
  if(mode!=='streetview'&&mode!=='satellite')return null;
  const base=mode==='streetview'
    ?'https://www.google.com/maps/embed/v1/streetview'
    :'https://www.google.com/maps/embed/v1/view';
  const url=new URL(base);
  const coordinates=lat.toFixed(6)+','+lon.toFixed(6);
  url.searchParams.set('key',key);
  if(mode==='streetview'){
    url.searchParams.set('location',coordinates);
    // A larger radius can find a panorama near a castle without road coverage.
    // This does not imply the panorama shows the exact entrance or facility.
    const radius=Number.isFinite(radiusMeters)?Math.min(500,Math.max(10,Math.round(radiusMeters))):80;
    url.searchParams.set('radius',String(radius));
  }else{
    url.searchParams.set('center',coordinates);
    url.searchParams.set('zoom','18');
    url.searchParams.set('maptype','satellite');
  }
  if(/^[a-z]{2}$/.test(language))url.searchParams.set('language',language);
  return url.toString();
}
