// Local, opt-in CAD overlay. No upload or server persistence.
const EMPTY = {type:'FeatureCollection',features:[]};
const REGION = 'st-goar-rheinfels';
const BOUNDS = [7.65,50.11,7.76,50.20];
const SOURCE = 'rheinfels-cad-local';
const LINE = SOURCE+'-lines';
const POINT = SOURCE+'-points';
const MAX_BYTES = 50*1024*1024;
const MAX_VERTICES = 500000;
const MAX_FEATURES = 100000;

const words = {
  en:['Local CAD survey overlay','Unverified survey geometry only. It does not establish accessibility or safe routes. File stays in this browser session.','Choose converted GeoJSON','Show CAD overlay','CAD layer','All layers','Zoom to survey','Clear survey','No survey loaded.','Loaded','Invalid or unsupported Rheinfels survey file.','Reading survey...'],
  de:['Lokaler CAD-Vermessungsplan','Ungeprüfte Vermessungsgeometrie. Keine Aussage zur Barrierefreiheit oder sicheren Wegen. Die Datei bleibt in dieser Browsersitzung.','Konvertierte GeoJSON-Datei auswählen','CAD-Plan anzeigen','CAD-Ebene','Alle Ebenen','Zum Plan zoomen','Plan entfernen','Kein Plan geladen.','Geladen','Ungültige oder nicht unterstützte Rheinfels-Datei.','Plan wird gelesen...'],
  el:['Τοπικό σχέδιο CAD','Μη επαληθευμένη γεωμετρία. Δεν πιστοποιεί προσβασιμότητα ή ασφαλείς διαδρομές. Το αρχείο παραμένει στη συνεδρία του προγράμματος περιήγησης.','Επιλογή GeoJSON','Εμφάνιση CAD','Επίπεδο CAD','Όλα τα επίπεδα','Εστίαση στο σχέδιο','Αφαίρεση σχεδίου','Δεν έχει φορτωθεί σχέδιο.','Φορτώθηκε','Μη έγκυρο αρχείο Rheinfels.','Ανάγνωση σχεδίου...'],
  sq:['Plani lokal CAD','Gjeometri e paverifikuar. Nuk provon aksesueshmërinë apo rrugë të sigurta. Skedari mbetet në këtë sesion të shfletuesit.','Zgjidh GeoJSON','Shfaq planin CAD','Shtresa CAD','Të gjitha shtresat','Zmadho planin','Hiq planin','Nuk është ngarkuar plan.','Ngarkuar','Skedar Rheinfels i pavlefshëm.','Duke lexuar planin...'],
  it:['Rilievo CAD locale','Geometria non verificata. Non certifica accessibilità o percorsi sicuri. Il file rimane in questa sessione del browser.','Seleziona GeoJSON','Mostra rilievo CAD','Livello CAD','Tutti i livelli','Zoom sul rilievo','Rimuovi rilievo','Nessun rilievo caricato.','Caricato','File Rheinfels non valido.','Lettura del rilievo...'],
  es:['Plano CAD local','Geometría no verificada. No certifica accesibilidad ni rutas seguras. El archivo permanece en esta sesión del navegador.','Seleccionar GeoJSON','Mostrar plano CAD','Capa CAD','Todas las capas','Acercar al plano','Eliminar plano','No hay plano cargado.','Cargado','Archivo Rheinfels no válido.','Leyendo plano...'],
  fr:['Relevé CAO local','Géométrie non vérifiée. Ne certifie ni accessibilité ni itinéraire sûr. Le fichier reste dans cette session du navigateur.','Choisir GeoJSON','Afficher le relevé','Couche CAO','Toutes les couches','Zoom sur le relevé','Supprimer le relevé','Aucun relevé chargé.','Chargé','Fichier Rheinfels non valide.','Lecture du relevé...']
};

export function validateCad(data) {
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features)||
    data.features.length===0||data.features.length>MAX_FEATURES||
    data.metadata?.status!=='unverified_geometry') throw Error('Invalid collection');
  let vertices=0;
  let bounds=[Infinity,Infinity,-Infinity,-Infinity];
  const layers=new Set();
  function point(p) {
    if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||
      p[0]<BOUNDS[0]||p[0]>BOUNDS[2]||p[1]<BOUNDS[1]||p[1]>BOUNDS[3]||
      ++vertices>MAX_VERTICES) throw Error('Invalid survey coordinate');
    bounds=[Math.min(bounds[0],p[0]),Math.min(bounds[1],p[1]),Math.max(bounds[2],p[0]),Math.max(bounds[3],p[1])];
    return p;
  }
  const features=data.features.map(f=>{
    if(f?.type!=='Feature'||typeof f.properties?.layer!=='string'||
      f.properties.layer.length>255) throw Error('Invalid feature');
    const g=f.geometry;
    let coords;
    if(g?.type==='Point') coords=point(g.coordinates);
    else if(g?.type==='LineString'&&Array.isArray(g.coordinates)&&g.coordinates.length>=2)
      coords=g.coordinates.map(point);
    else throw Error('Unsupported geometry');
    const layer=f.properties.layer;
    layers.add(layer);
    return {type:'Feature',geometry:{type:g.type,coordinates:coords},properties:{layer,accessibility:'unknown'}};
  });
  return {collection:{type:'FeatureCollection',features},bounds,layers:[...layers].sort()};
}

export function mountCadOverlay({map,region,language}) {
  const $=id=>document.getElementById(id);
  const panel=$('cad-panel'), input=$('cad-file'), show=$('cad-show'),
    select=$('cad-layer'), zoom=$('cad-zoom'), clear=$('cad-clear'), status=$('cad-status');
  let loaded=null, ready=false, generation=0, state='empty';
  const w=()=>words[language()]||words.en;
  const active=()=>region()===REGION;
  function selectedFeatures(){
    if(!loaded)return [];
    const key=select.value;
    return key===''?loaded.collection.features:
      loaded.collection.features.filter(f=>f.properties.layer===key);
  }
  function updateStatus(){
    status.textContent=state==='loading'?w()[11]:state==='error'?w()[10]:
      loaded?w()[9]+': '+loaded.collection.features.length+' / '+loaded.layers.length+' CAD':
      w()[8];
  }
  function updateLanguage(){
    const a=w();
    ['cad-title','cad-warning','cad-file-label','cad-show-label','cad-layer-label'].forEach((id,i)=>{$(id).textContent=a[i];});
    select.options[0].textContent=a[5];
    zoom.textContent=a[6];clear.textContent=a[7];
    updateStatus();
  }
  function sync(){
    panel.hidden=!active();
    show.disabled=!loaded;
    select.disabled=!loaded;
    zoom.disabled=!loaded||!show.checked||!active()||!ready;
    clear.disabled=!loaded&&state!=='loading'&&state!=='error';
    if(!ready)return;
    const displayed=active()&&show.checked&&!!loaded;
    const data=displayed?{type:'FeatureCollection',features:selectedFeatures()}:EMPTY;
    if(!map.getSource(SOURCE))map.addSource(SOURCE,{type:'geojson',data});
    else map.getSource(SOURCE).setData(data);
    if(!map.getLayer(LINE))map.addLayer({id:LINE,type:'line',source:SOURCE,
      filter:['==',['geometry-type'],'LineString'],
      paint:{'line-color':'#7355b8','line-width':['interpolate',['linear'],['zoom'],15,1,20,2.4],'line-opacity':0.9}},
      map.getLayer('place-points')?'place-points':undefined);
    if(!map.getLayer(POINT))map.addLayer({id:POINT,type:'circle',source:SOURCE,
      filter:['==',['geometry-type'],'Point'],paint:{'circle-color':'#7355b8','circle-radius':2.5,'circle-stroke-width':0.5,'circle-stroke-color':'#fff'}},
      map.getLayer('place-points')?'place-points':undefined);
    for(const id of [LINE,POINT])map.setLayoutProperty(id,'visibility',displayed?'visible':'none');
  }
  function reset(){
    generation++;loaded=null;state='empty';input.value='';show.checked=false;
    select.replaceChildren(new Option(w()[5],''));
    updateStatus();sync();
  }
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];
    if(!file)return;
    const token=++generation;
    loaded=null;show.checked=false;state='loading';
    select.replaceChildren(new Option(w()[5],''));
    updateStatus();sync();
    try{
      if(file.size>MAX_BYTES)throw Error('File too large');
      const result=validateCad(JSON.parse(await file.text()));
      if(token!==generation||!active())return;
      loaded=result;state='loaded';
      for(const layer of loaded.layers)select.add(new Option(layer,layer));
      show.checked=true;
    }catch{
      if(token!==generation||!active())return;
      state='error';
    }
    input.value='';
    updateStatus();sync();
  });
  show.addEventListener('change',sync);
  select.addEventListener('change',sync);
  clear.addEventListener('click',reset);
  zoom.addEventListener('click',()=>{
    if(!loaded||!active()||!show.checked)return;
    const b=loaded.bounds;
    map.fitBounds([[b[0],b[1]],[b[2],b[3]]],{padding:48,maxZoom:20,duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:450});
  });
  map.on('load',()=>{ready=true;sync();});
  // Cancel a pending local read when leaving Rheinfels, retain completed
  // local geometry for an explicit return to the region during this page session.
  function updateRegion(){
    if(!active()&&state==='loading')reset();
    else sync();
  }
  updateLanguage();sync();
  return {updateLanguage,updateRegion};
}
