import {calibrateAnchors,validDraftGeoJSON} from './geo-calibration.mjs';

const REGION='st-goar-rheinfels';
const STORAGE_KEY='buga29-rheinfels-workbench-v1';
const SOURCE_ID='rheinfels-local-plan-source';
const LAYER_ID='rheinfels-local-plan-layer';
const DRAFT_SOURCE='rheinfels-draft-source';
const SCRATCH_SOURCE='rheinfels-scratch-source';
const GEO_CENTER=[7.7046,50.1543];
const TRANSLATIONS={
  en:{"zoom":"Preview zoom (scroll to inspect details)","title":"Plan studio: align PDF and digitize drafts","warning":"Draft only. Manual alignment does not verify accessible routes or completed facilities. Your PDF stays on this device.","file":"Open a local PDF or image","instructions":"Click a landmark on the plan, then click the same landmark on the map. Repeat with at least three well-spaced pairs.","match":"Match a reference point","undo":"Undo point","reset":"Reset alignment","cancel":"Cancel map action","opacity":"Plan overlay opacity","draftHeading":"GIS drafts are shown in purple and remain unverified.","catalog":"Design plan entry","name":"Draft name","surface":"Surface","gradient":"Gradient (%) if measured","width":"Path width (m) if measured","notes":"Research notes","point":"Place draft point","path":"Trace draft path","finish":"Finish path","geojson":"Export draft GeoJSON","exportProject":"Export calibration project","clearDrafts":"Clear drafts","import":"Import project or GeoJSON","footnote":"Calibration and drafts are saved locally. Reopen your original PDF next time. No artwork is uploaded."},
  de:{"zoom":"Planvorschau zoomen (Details durch Scrollen ansehen)","title":"Planstudio: PDF ausrichten und Entwürfe digitalisieren","warning":"Nur Entwurf. Die manuelle Ausrichtung bestätigt weder barrierefreie Wege noch fertiggestellte Anlagen. Die PDF bleibt auf diesem Gerät.","file":"Lokale PDF oder Bilddatei öffnen","instructions":"Markiere einen festen Punkt im Plan und denselben Ort auf der Karte. Wiederhole dies mit mindestens drei weit verteilten Punkten.","match":"Referenzpunkt zuordnen","undo":"Punkt zurücknehmen","reset":"Ausrichtung zurücksetzen","cancel":"Kartenauswahl abbrechen","opacity":"Deckkraft der Planüberlagerung","draftHeading":"GIS-Entwürfe sind lila markiert und nicht verifiziert.","catalog":"Eintrag im Entwurfsplan","name":"Name des Entwurfs","surface":"Belag","gradient":"Steigung (%) falls gemessen","width":"Wegbreite (m) falls gemessen","notes":"Recherchehinweise","point":"Entwurfspunkt setzen","path":"Entwurfsweg zeichnen","finish":"Weg abschließen","geojson":"GeoJSON-Entwurf exportieren","exportProject":"Kalibrierungsprojekt exportieren","clearDrafts":"Entwürfe löschen","import":"Projekt oder GeoJSON importieren","footnote":"Kalibrierung und Entwürfe bleiben lokal gespeichert. Die Original-PDF muss erneut geöffnet werden. Keine Zeichnung wird hochgeladen."},
  el:{"zoom":"Μεγέθυνση σχεδίου (κύλιση για λεπτομέρειες)","title":"Εργαλείο σχεδίου: ευθυγράμμιση PDF και καταγραφή","warning":"Μόνο προσχέδιο. Η χειροκίνητη ευθυγράμμιση δεν πιστοποιεί προσβάσιμες διαδρομές ή ολοκληρωμένες εγκαταστάσεις. Το PDF μένει στη συσκευή.","file":"Άνοιγμα τοπικού PDF ή εικόνας","instructions":"Επιλέξτε ένα σημείο στο σχέδιο και το ίδιο στον χάρτη. Επαναλάβετε με τουλάχιστον τρία σημεία.","match":"Αντιστοίχιση σημείου","undo":"Αναίρεση σημείου","reset":"Επαναφορά ευθυγράμμισης","cancel":"Ακύρωση επιλογής","opacity":"Διαφάνεια σχεδίου","draftHeading":"Τα πρόχειρα στοιχεία GIS εμφανίζονται μωβ και δεν έχουν επαληθευτεί.","catalog":"Στοιχείο σχεδίου","name":"Όνομα προσχεδίου","surface":"Επιφάνεια","gradient":"Κλίση (%) αν μετρήθηκε","width":"Πλάτος (μ.) αν μετρήθηκε","notes":"Σημειώσεις έρευνας","point":"Προσθήκη σημείου","path":"Χάραξη πρόχειρης διαδρομής","finish":"Ολοκλήρωση διαδρομής","geojson":"Εξαγωγή GeoJSON","exportProject":"Εξαγωγή βαθμονόμησης","clearDrafts":"Διαγραφή προσχεδίων","import":"Εισαγωγή έργου ή GeoJSON","footnote":"Τα στοιχεία αποθηκεύονται μόνο τοπικά. Ανοίξτε ξανά το PDF την επόμενη φορά. Δεν γίνεται μεταφόρτωση του σχεδίου."},
  sq:{"zoom":"Zmadhimi i planit (lëviz për detaje)","title":"Studio e planit: përshtat PDF-në dhe shëno projektin","warning":"Vetëm projekt. Përshtatja manuale nuk vërteton rrugë të aksesueshme apo objekte të përfunduara. PDF-ja mbetet në pajisje.","file":"Hap PDF ose figurë lokale","instructions":"Kliko një pikë të njohur në plan dhe të njëjtën pikë në hartë. Përsërite me të paktën tri pika të shpërndara.","match":"Përputh pikën e referencës","undo":"Zhbëj pikën","reset":"Rivendos përshtatjen","cancel":"Anulo veprimin","opacity":"Transparenca e planit","draftHeading":"Elementet GIS të projektit janë vjollcë dhe të paverifikuara.","catalog":"Element i planit","name":"Emri i elementit","surface":"Sipërfaqja","gradient":"Pjerrësia (%) nëse është matur","width":"Gjerësia e shtegut (m) nëse është matur","notes":"Shënime kërkimi","point":"Vendos pikë projekti","path":"Vizato shteg projekti","finish":"Përfundo shtegun","geojson":"Eksporto GeoJSON","exportProject":"Eksporto projektin e kalibrimit","clearDrafts":"Fshi elementet","import":"Importo projekt ose GeoJSON","footnote":"Pikat dhe kalibrimi ruhen lokalisht. Hape PDF-në përsëri herën tjetër. Figura nuk ngarkohet në server."},
  it:{"zoom":"Zoom del piano (scorri per i dettagli)","title":"Studio del piano: allinea PDF e digitalizza bozze","warning":"Solo progetto. L'allineamento manuale non certifica percorsi accessibili o opere completate. Il PDF resta sul dispositivo.","file":"Apri PDF o immagine locale","instructions":"Seleziona un punto riconoscibile nel disegno e lo stesso sulla mappa. Ripeti con almeno tre punti distribuiti.","match":"Associa punto di riferimento","undo":"Annulla punto","reset":"Azzera allineamento","cancel":"Annulla azione mappa","opacity":"Opacità della sovrapposizione","draftHeading":"I dati GIS provvisori sono viola e non verificati.","catalog":"Elemento del progetto","name":"Nome provvisorio","surface":"Superficie","gradient":"Pendenza (%) se misurata","width":"Larghezza (m) se misurata","notes":"Note di ricerca","point":"Aggiungi punto provvisorio","path":"Traccia percorso provvisorio","finish":"Concludi percorso","geojson":"Esporta GeoJSON","exportProject":"Esporta progetto di calibrazione","clearDrafts":"Cancella bozze","import":"Importa progetto o GeoJSON","footnote":"Calibrazione e bozze restano salvate in locale. Riapri il PDF originale alla prossima sessione. Nessuna immagine viene caricata."},
  es:{"zoom":"Ampliación del plano (desplázate para ver detalles)","title":"Estudio del plano: alinear PDF y digitalizar borradores","warning":"Solo proyecto. La alineación manual no verifica rutas accesibles ni obras terminadas. El PDF permanece en el dispositivo.","file":"Abrir PDF o imagen local","instructions":"Selecciona un punto reconocible en el plano y el mismo en el mapa. Repite con al menos tres puntos bien separados.","match":"Emparejar punto","undo":"Deshacer punto","reset":"Restablecer alineación","cancel":"Cancelar acción","opacity":"Opacidad del plano","draftHeading":"Los borradores GIS aparecen en morado y no están verificados.","catalog":"Elemento del plano","name":"Nombre provisional","surface":"Superficie","gradient":"Pendiente (%) si está medida","width":"Anchura (m) si está medida","notes":"Notas de investigación","point":"Añadir punto provisional","path":"Trazar camino provisional","finish":"Finalizar camino","geojson":"Exportar GeoJSON","exportProject":"Exportar proyecto de calibración","clearDrafts":"Borrar borradores","import":"Importar proyecto o GeoJSON","footnote":"La calibración y los borradores se guardan localmente. Vuelve a abrir el PDF en otra sesión. No se carga la imagen."},
  fr:{"zoom":"Zoom du plan (faites défiler pour les détails)","title":"Atelier du plan : aligner le PDF et numériser les ébauches","warning":"Projet uniquement. L'alignement manuel ne prouve ni l'accessibilité des chemins ni l'achèvement des installations. Le PDF reste sur l'appareil.","file":"Ouvrir un PDF ou une image locale","instructions":"Choisissez un repère sur le plan puis le même sur la carte. Répétez avec au moins trois points bien répartis.","match":"Associer un repère","undo":"Annuler le dernier point","reset":"Réinitialiser l'alignement","cancel":"Annuler l'action","opacity":"Opacité de la superposition","draftHeading":"Les brouillons SIG sont violets et non vérifiés.","catalog":"Élément du plan","name":"Nom du brouillon","surface":"Revêtement","gradient":"Pente (%) si mesurée","width":"Largeur (m) si mesurée","notes":"Notes de recherche","point":"Ajouter un point provisoire","path":"Tracer un chemin provisoire","finish":"Terminer le chemin","geojson":"Exporter GeoJSON","exportProject":"Exporter le projet de calage","clearDrafts":"Effacer les brouillons","import":"Importer projet ou GeoJSON","footnote":"Les données restent en local. Rouvrez le PDF d'origine lors de la prochaine session. Aucune image n'est envoyée au serveur."}
};
const byId=id=>document.getElementById(id);

function downloadJson(filename,content){
  const blob=new Blob([JSON.stringify(content,null,2)],{type:'application/geo+json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const collection=features=>({type:'FeatureCollection',features});
const rounded=n=>Math.round(n*10)/10;
function routeLength(coords){
  const rad=Math.PI/180;
  let result=0;
  for(let i=1;i<coords.length;i++){
    const [lonA,latA]=coords[i-1],[lonB,latB]=coords[i];
    const da=(latB-latA)*rad,db=(lonB-lonA)*rad;
    const a=Math.sin(da/2)**2+
      Math.cos(latA*rad)*Math.cos(latB*rad)*Math.sin(db/2)**2;
    result+=12742000*Math.asin(Math.min(1,Math.sqrt(a)));
  }
  return result;
}
function setText(node,text){node.textContent=String(text);}

export function initPlanWorkbench({map,onStartMapPick=()=>{}}){
  const panel=byId('rheinfels-workbench');
  const status=byId('plan-workbench-status');
  const image=byId('plan-workbench-canvas');
  const marks=byId('plan-workbench-marks');
  const ctx=image.getContext('2d');
  let enabled=false,anchors=[],pendingPixel=null;
  let localImageUrl=null,assetName=null,expectedAssetName=null,mode='idle',pathPoints=[];
  let draftFeatures=[],entries=[],calibration=null,assetLoadNumber=0;
  const note=(message,error=false)=>{
    setText(status,message);
    status.dataset.level=error?'error':'info';
  };
  function normaliseAnchors(raw){
    if(!Array.isArray(raw))return [];
    return raw.slice(0,20).filter(p=>p&&[p.u,p.v,p.lon,p.lat].every(Number.isFinite)
      &&p.u>=0&&p.u<=1&&p.v>=0&&p.v<=1&&p.lon>=-180&&p.lon<=180
      &&p.lat>=-85&&p.lat<=85);
  }
  function persist(){
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify({
        schema:'buga-rheinfels-workbench-v1',anchors,planFilename:assetName||expectedAssetName,
        drafts:collection(draftFeatures),
      }));
    }catch{note('Local saving unavailable. Export your project file to keep the work.',true);}
  }
  function restore(){
    try{
      const state=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
      if(!state||state.schema!=='buga-rheinfels-workbench-v1')return;
      anchors=normaliseAnchors(state.anchors);
      expectedAssetName=state.planFilename||null;
      draftFeatures=validDraftGeoJSON(state.drafts||collection([]),{center:GEO_CENTER}).features;
    }catch{
      anchors=[];
      draftFeatures=[];
    }
  }
  function setMode(value){
    mode=value;
    byId('plan-add-anchor').setAttribute('aria-pressed',String(mode==='anchor-image'||mode==='anchor-map'));
    byId('plan-add-point').setAttribute('aria-pressed',String(mode==='draft-point'));
    byId('plan-start-path').setAttribute('aria-pressed',String(mode==='draft-path'));
    map.getCanvas().classList.toggle('plan-map-picking',mode==='anchor-map'||mode==='draft-point'||mode==='draft-path');
    updateButtons();
  }
  function stopModes(){
    setMode('idle');
    pendingPixel=null;
    pathPoints=[];
    redrawMarks();
    redrawScratch();
  }
  function updateButtons(){
    const loaded=Boolean(localImageUrl);
    byId('plan-add-anchor').disabled=!loaded||anchors.length>=20;
    byId('plan-undo-anchor').disabled=!anchors.length&&!pendingPixel;
    byId('plan-add-point').disabled=!calibration;
    byId('plan-start-path').disabled=!calibration;
    byId('plan-finish-path').disabled=mode!=='draft-path'||pathPoints.length<2;
    byId('plan-overlay-opacity').disabled=!calibration;
    byId('plan-export-geojson').disabled=!draftFeatures.length;
    byId('plan-cancel').disabled=mode==='idle';
    setText(byId('plan-anchor-count'),anchors.length+' matched points. '+(calibration
      ?'Estimated control-point RMSE: '+rounded(calibration.rmseMeters)+' m. This is NOT a survey.'
      :'At least 3 well-spaced matches required.'));
  }
  function redrawMarks(){
    marks.width=image.width||1;
    marks.height=image.height||1;
    const g=marks.getContext('2d');
    g.clearRect(0,0,marks.width,marks.height);
    const all=[...anchors.map((p,i)=>({p,label:i+1,pending:false})),
      ...(pendingPixel?[{p:pendingPixel,label:anchors.length+1,pending:true}]:[])];
    for(const {p,label,pending} of all){
      const x=p.u*marks.width,y=p.v*marks.height;
      g.beginPath();g.arc(x,y,10,0,Math.PI*2);
      g.fillStyle=pending?'#ec9e28':'#603c92';g.fill();
      g.lineWidth=3;g.strokeStyle='#fff';g.stroke();
      g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';g.font='bold 12px sans-serif';
      g.fillText(String(label),x,y);
    }
  }
  function renderAnchorList(){
    const list=byId('plan-anchor-list');list.replaceChildren();
    for(let i=0;i<anchors.length;i++){
      const p=anchors[i],li=document.createElement('li');
      li.textContent=(i+1)+'. Image '+rounded(p.u*100)+'%, '+rounded(p.v*100)+
        '% => '+p.lat.toFixed(6)+', '+p.lon.toFixed(6);
      list.appendChild(li);
    }
    if(pendingPixel){
      const li=document.createElement('li');
      li.textContent='Image point selected. Click the matching position on the map.';
      list.appendChild(li);
    }
  }
  function removeOverlay(){
    if(!map.isStyleLoaded())return;
    if(map.getLayer(LAYER_ID))map.removeLayer(LAYER_ID);
    if(map.getSource(SOURCE_ID))map.removeSource(SOURCE_ID);
  }
  function applyOverlay(){
    calibration=null;
    if(!map.isStyleLoaded()){
      updateButtons();
      return;
    }
    if(!localImageUrl||anchors.length<3||!enabled){
      removeOverlay();
      updateButtons();
      return;
    }
    try{
      calibration=calibrateAnchors(anchors,{center:GEO_CENTER,radiusMeters:5000});
      // ImageSource expects top-left, top-right, bottom-right, bottom-left.
      removeOverlay();
      map.addSource(SOURCE_ID,{
        type:'image',url:localImageUrl,coordinates:calibration.corners,
      });
      map.addLayer({
        id:LAYER_ID,type:'raster',source:SOURCE_ID,
        paint:{'raster-opacity':Number(byId('plan-overlay-opacity').value)/100,
               'raster-fade-duration':0},
      },map.getLayer('clusters')?'clusters':undefined);
      note('Draft overlay aligned from '+anchors.length+
        ' points. Check multiple landmarks before digitizing. NOT survey-accurate.');
    }catch(error){
      calibration=null;
      removeOverlay();
      note(error.message||'Calibration failed',true);
    }
    updateButtons();
  }
  function renderDrafts(){
    const source=map.getSource(DRAFT_SOURCE);
    if(source)source.setData(collection(enabled?draftFeatures:[]));
    const list=byId('plan-draft-list');list.replaceChildren();
    for(let i=0;i<draftFeatures.length;i++){
      const feature=draftFeatures[i],li=document.createElement('li');
      const text=document.createElement('span');
      const name=feature.properties.name;
      const length=feature.geometry.type==='LineString'
        ?' · '+Math.round(routeLength(feature.geometry.coordinates))+' m straight-segment total':'';
      text.textContent=name+' · '+feature.geometry.type+length+' · UNVERIFIED';
      li.appendChild(text);
      const btn=document.createElement('button');
      btn.type='button';btn.textContent='Remove';btn.setAttribute('aria-label','Remove '+name);
      btn.addEventListener('click',()=>{
        draftFeatures.splice(i,1);
        persist();renderDrafts();updateButtons();
      });
      li.appendChild(btn);list.appendChild(li);
    }
    updateButtons();
  }
  function redrawScratch(){
    const source=map.getSource(SCRATCH_SOURCE);
    if(!source)return;
    source.setData(collection(mode==='draft-path'&&pathPoints.length
      ?[{type:'Feature',geometry:{type:'LineString',
          coordinates:pathPoints.length===1?[pathPoints[0],pathPoints[0]]:pathPoints},
        properties:{}}]:[]));
  }
  function ensureDraftLayers(){
    if(!map.isStyleLoaded())return;
    if(!map.getSource(DRAFT_SOURCE))map.addSource(DRAFT_SOURCE,{type:'geojson',data:collection([])});
    if(!map.getLayer('rheinfels-draft-lines')){
      map.addLayer({id:'rheinfels-draft-lines',type:'line',source:DRAFT_SOURCE,
        filter:['==',['geometry-type'],'LineString'],
        paint:{'line-color':'#723caa','line-width':5,'line-dasharray':[2,1]}});
    }
    if(!map.getLayer('rheinfels-draft-points')){
      map.addLayer({id:'rheinfels-draft-points',type:'circle',source:DRAFT_SOURCE,
        filter:['==',['geometry-type'],'Point'],
        paint:{'circle-color':'#723caa','circle-radius':8,
               'circle-stroke-width':2,'circle-stroke-color':'#fff'}});
    }
    if(!map.getSource(SCRATCH_SOURCE))map.addSource(SCRATCH_SOURCE,{type:'geojson',data:collection([])});
    if(!map.getLayer('rheinfels-draft-progress')){
      map.addLayer({id:'rheinfels-draft-progress',type:'line',source:SCRATCH_SOURCE,
        paint:{'line-color':'#c13f98','line-width':4,'line-dasharray':[1,1]}});
    }
    renderDrafts();redrawScratch();
  }
  function currentAttrs(){
    const selected=byId('plan-entry-select');
    const named=String(byId('plan-draft-name').value||selected.options[selected.selectedIndex]?.text||'Draft feature').trim();
    const surface=byId('plan-draft-surface').value||'unknown';
    const gradientRaw=byId('plan-draft-gradient').value.trim();
    const widthRaw=byId('plan-draft-width').value.trim();
    const gradient=gradientRaw===''?null:Number(gradientRaw);
    const width=widthRaw===''?null:Number(widthRaw);
    if(!named||named.length>120)throw Error('Enter a feature name up to 120 characters');
    if(gradient!==null&&(!Number.isFinite(gradient)||Math.abs(gradient)>100)){
      throw Error('Gradient must be between -100 and 100%');
    }
    if(width!==null&&(!Number.isFinite(width)||width<=0||width>100)){
      throw Error('Width must be between 0 and 100 m');
    }
    return {name:named, surface,gradient_pct:gradient,width_m:width,
      plan_reference:'DLA_GOA_3_LP_01',
      design_entry_id:byId('plan-entry-select').value,
      notes:byId('plan-draft-notes').value.trim().slice(0,500),
      verification:'unverified_plan_digitization',
      accessibility:'unknown',
      provenance:'Local manual digitization of supplied design plan'};
  }
  function addDraft(geometry){
    if(draftFeatures.length>=250)throw Error('Maximum of 250 draft features reached');
    const feature={type:'Feature',id:'draft-'+Date.now()+'-'+draftFeatures.length,
      geometry,properties:currentAttrs()};
    const checked=validDraftGeoJSON(collection([feature]),{center:GEO_CENTER});
    draftFeatures.push(checked.features[0]);
    persist();renderDrafts();redrawScratch();
  }
  function handleMapClick(event){
    if(!enabled||mode==='idle')return;
    const coord=[event.lngLat.lng,event.lngLat.lat];
    if(mode==='anchor-map'){
      if(!pendingPixel)return;
      anchors.push({...pendingPixel,lon:coord[0],lat:coord[1]});
      pendingPixel=null;
      setMode('idle');
      persist();renderAnchorList();redrawMarks();applyOverlay();
      return;
    }
    if(!calibration)return;
    try{
      if(mode==='draft-point'){
        addDraft({type:'Point',coordinates:coord});
        setMode('idle');
        note('Draft point added. It remains unverified and separate from accessible POIs.');
      }else if(mode==='draft-path'){
        const sample=validDraftGeoJSON(collection([{
          type:'Feature',geometry:{type:'Point',coordinates:coord},properties:{name:'test'}
        }]),{center:GEO_CENTER});
        if(sample.features.length)pathPoints.push(coord);
        redrawScratch();updateButtons();
        note('Draft path has '+pathPoints.length+' vertices. Click Finish path when done.');
      }
    }catch(error){note(error.message,true);}
  }
  async function loadFile(file){
    if(!file)return;
    if(file.size>35*1024*1024)throw Error('Maximum local plan file size is 35 MB');
    const isPdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
    const isImage=file.type.startsWith('image/')&&/image\/(png|jpeg|webp)/.test(file.type);
    if(!isPdf&&!isImage)throw Error('Choose PDF, PNG, JPEG or WebP');
    note('Rendering local plan. Nothing is uploaded to the server.');
    const index=++assetLoadNumber;
    let bitmap=null;
    if(isPdf){
      const pkg='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/build/';
      const pdfjs=await import(pkg+'pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc=pkg+'pdf.worker.mjs';
      const raw=new Uint8Array(await file.arrayBuffer());
      const loaded=pdfjs.getDocument({data:raw});
      const document=await loaded.promise;
      const page=await document.getPage(1);
      const reference=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(3,3200/Math.max(reference.width,reference.height))});
      if(index!==assetLoadNumber)return;
      image.width=Math.max(1,Math.round(viewport.width));
      image.height=Math.max(1,Math.round(viewport.height));
      await page.render({canvas:image,canvasContext:ctx,viewport}).promise;
      await document.destroy();
    }else{
      bitmap=await createImageBitmap(file);
      if(index!==assetLoadNumber){bitmap.close();return;}
      const scale=Math.min(1,3200/Math.max(bitmap.width,bitmap.height));
      image.width=Math.max(1,Math.round(bitmap.width*scale));
      image.height=Math.max(1,Math.round(bitmap.height*scale));
      ctx.drawImage(bitmap,0,0,image.width,image.height);
      bitmap.close();
    }
    if(index!==assetLoadNumber)return;
    if(expectedAssetName&&expectedAssetName!==file.name&&anchors.length){
      anchors=[];
      pendingPixel=null;
      note('This file differs from the saved plan. Old calibration points were cleared.');
    }
    assetName=file.name;
    expectedAssetName=file.name;
    localImageUrl=image.toDataURL('image/png');
    persist();
    byId('plan-image-preview').hidden=false;
    redrawMarks();renderAnchorList();applyOverlay();
    note('Plan opened locally: '+assetName+'. Set matching reference points on image and map.');
    updateButtons();
  }
  function setVisible(active){
    enabled=Boolean(active);
    panel.hidden=!enabled;
    stopModes();
    if(enabled){
      ensureDraftLayers();
      applyOverlay();
    }else{
      removeOverlay();
      renderDrafts();
    }
  }
  function setEntries(source){
    entries=Array.isArray(source)?source:[];
    const select=byId('plan-entry-select');
    select.replaceChildren();
    select.add(new Option('Custom draft feature','custom'));
    for(const item of entries){
      if(item&&item.id&&item.name)select.add(new Option(item.name,item.id));
    }
  }
  function localize(locale){
    const labels=TRANSLATIONS[locale]||TRANSLATIONS.en;
    for(const node of panel.querySelectorAll('[data-plan-i18n]')){
      const key=node.dataset.planI18n;
      node.textContent=labels[key]||TRANSLATIONS.en[key]||key;
    }
  }
  restore();
  byId('plan-workbench-file').addEventListener('change',async event=>{
    try{await loadFile(event.target.files?.[0]);}catch(error){note('Could not open local plan: '+error.message,true);}
  });
  image.addEventListener('click',event=>{
    if(!enabled||mode!=='anchor-image'||!localImageUrl)return;
    const rect=image.getBoundingClientRect();
    pendingPixel={u:(event.clientX-rect.left)/rect.width,v:(event.clientY-rect.top)/rect.height};
    if(!Number.isFinite(pendingPixel.u)||!Number.isFinite(pendingPixel.v)
      ||pendingPixel.u<0||pendingPixel.u>1||pendingPixel.v<0||pendingPixel.v>1)return;
    setMode('anchor-map');
    renderAnchorList();redrawMarks();
    note('Now click the SAME landmark on the map, then repeat at least two more times.');
    onStartMapPick();
  });
  byId('plan-add-anchor').addEventListener('click',()=>{
    setMode('anchor-image');
    note('Click a recognisable landmark on the plan preview, then match it on the map.');
  });
  byId('plan-undo-anchor').addEventListener('click',()=>{
    if(pendingPixel)pendingPixel=null;
    else anchors.pop();
    setMode('idle');
    persist();renderAnchorList();redrawMarks();applyOverlay();
  });
  byId('plan-preview-scale').addEventListener('input',()=>{
    byId('plan-preview-content').style.width=byId('plan-preview-scale').value+'%';
  });
  byId('plan-overlay-opacity').addEventListener('input',()=>{
    const layer=map.getLayer(LAYER_ID);
    if(layer)map.setPaintProperty(LAYER_ID,'raster-opacity',
      Number(byId('plan-overlay-opacity').value)/100);
  });
  byId('plan-entry-select').addEventListener('change',()=>{
    const entry=entries.find(e=>e.id===byId('plan-entry-select').value);
    if(entry)byId('plan-draft-name').value=entry.name;
  });
  byId('plan-add-point').addEventListener('click',()=>{
    setMode('draft-point');onStartMapPick();
    note('Click the map to add one UNVERIFIED draft point.');
  });
  byId('plan-start-path').addEventListener('click',()=>{
    pathPoints=[];setMode('draft-path');onStartMapPick();redrawScratch();
    note('Click a sequence of map positions to trace a DRAFT path. Finish when ready.');
  });
  byId('plan-finish-path').addEventListener('click',()=>{
    if(mode!=='draft-path'||pathPoints.length<2)return;
    try{
      addDraft({type:'LineString',coordinates:pathPoints});
      stopModes();
      note('Draft path saved locally. Slope, width and wheelchair suitability require verification.');
    }catch(error){note(error.message,true);}
  });
  byId('plan-cancel').addEventListener('click',()=>{
    stopModes();note('Map selection cancelled.');
  });
  byId('plan-clear-calibration').addEventListener('click',()=>{
    if(!confirm('Clear all calibration points? Draft features will be retained.'))return;
    anchors=[];stopModes();removeOverlay();calibration=null;
    persist();renderAnchorList();updateButtons();
    note('Calibration cleared. Select three or more matching landmarks again.');
  });
  byId('plan-export-geojson').addEventListener('click',()=>{
    downloadJson('rheinfels-unverified-drafts.geojson',collection(draftFeatures));
  });
  byId('plan-export-project').addEventListener('click',()=>{
    downloadJson('rheinfels-calibration-project.json',{
      schema:'buga-rheinfels-workbench-v1',site:REGION,
      planFilename:assetName||null,anchors,drafts:collection(draftFeatures),
      warning:'Unverified plan calibration and digitization. No plan artwork included.',
    });
  });
  byId('plan-import-project').addEventListener('change',async event=>{
    try{
      const file=event.target.files?.[0];
      if(!file)return;
      if(file.size>1024*1024)throw Error('Project file is too large');
      const data=JSON.parse(await file.text());
      const project=data.schema==='buga-rheinfels-workbench-v1';
      const rawDrafts=project?data.drafts:data;
      const validated=validDraftGeoJSON(rawDrafts,{center:GEO_CENTER});
      if(project&&data.site&&data.site!==REGION)throw Error('Project is for another region');
      const nextAnchors=project?normaliseAnchors(data.anchors):anchors;
      if(!confirm('Replace the current local drafts and calibration with this file?'))return;
      draftFeatures=validated.features;
      anchors=nextAnchors;
      expectedAssetName=project?String(data.planFilename||'')||null:expectedAssetName;
      if(assetName&&expectedAssetName&&assetName!==expectedAssetName){
        localImageUrl=null;
        assetName=null;
        byId('plan-image-preview').hidden=true;
        image.width=1;image.height=1;
        calibration=null;
        removeOverlay();
      }
      stopModes();persist();renderAnchorList();redrawMarks();renderDrafts();
      applyOverlay();
      note('Project imported. Reload the original plan file to redisplay its overlay.');
    }catch(error){note('Import rejected: '+error.message,true);}
    event.target.value='';
  });
  byId('plan-clear-drafts').addEventListener('click',()=>{
    if(!confirm('Delete all local draft features for Rheinfels? Export them first if needed.'))return;
    draftFeatures=[];persist();renderDrafts();
    note('Draft features deleted locally.');
  });
  map.on('click',handleMapClick);
  map.on('load',()=>{ensureDraftLayers();if(enabled)applyOverlay();});
  renderAnchorList();redrawMarks();
  if(map.isStyleLoaded())ensureDraftLayers();
  setVisible(false);
  updateButtons();
  return {
    isPicking:()=>enabled&&mode!=='idle',
    setVisible,
    setEntries,
    localize,
    cancel:stopModes,
  };
}
