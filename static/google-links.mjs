/**
 * User-initiated Google Maps URLs API links.
 *
 * Google content stays on Google's site. The BUGA MapLibre layers continue to
 * use OpenStreetMap and accessibility.cloud, avoiding mixed-map imagery reuse.
 * No API key, external script, background Google request or local position tracking.
 */
export const GOOGLE_MAPS_HOME='https://www.google.com/maps/';

export function googlePosition(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
    return null;
  }
  return lat.toFixed(6)+','+lon.toFixed(6);
}

export function googleMapsUrl(lat,lon,zoom=18){
  const point=googlePosition(lat,lon);
  if(!point)return GOOGLE_MAPS_HOME;
  const safeZoom=Number.isFinite(zoom)
    ?Math.max(0,Math.min(21,Math.round(zoom))):18;
  return GOOGLE_MAPS_HOME+'@?api=1&map_action=map&center='+
    encodeURIComponent(point)+'&zoom='+safeZoom+'&basemap=satellite';
}

export function googlePanoramaUrl(lat,lon){
  const point=googlePosition(lat,lon);
  return point
    ?GOOGLE_MAPS_HOME+'@?api=1&map_action=pano&viewpoint='+encodeURIComponent(point)
    :GOOGLE_MAPS_HOME;
}
