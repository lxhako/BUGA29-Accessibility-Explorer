import type {CadFeature,CadCategory} from './cad';
export type Coordinate=[number,number];
export const markerCodes:Partial<Record<CadCategory,string>>={stairs:'S',kerbs:'K',entrances:'E',signage:'i',facilities:'F'};
export function metres(a:Coordinate,b:Coordinate){
 const r=Math.PI/180,h=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function anchor(f:CadFeature):Coordinate{
 const coords=f.geometry.type==='Point'?f.geometry.coordinates:f.geometry.coordinates[Math.floor(f.geometry.coordinates.length/2)];
 return [coords[0],coords[1]];
}
// Spatial display groups, not reconstructed objects. Fixed local grid, no survey edits.
export function visitorFeatures(features:CadFeature[],grouped:boolean,band=3):CadFeature[]{
 if(!grouped)return features;
 const grid=band<2?48:band===2?24:10;
 const bins=new Map<string,{first:CadFeature;ids:string[]}>();
 const rest:CadFeature[]=[];
 for(const f of features){
  const p=f.properties;
  if(!markerCodes[p.category]||p.annotation!==null){rest.push(f);continue;}
  const [x,y]=anchor(f),key=p.category+':'+Math.floor((x-7.65)*71400/grid)+':'+Math.floor((y-50.11)*111195/grid);
  const bin=bins.get(key);
  if(bin)bin.ids.push(p.id);else bins.set(key,{first:f,ids:[p.id]});
 }
 for(const [key,{first,ids}] of bins){
  const p=first.properties;
  rest.push({type:'Feature',geometry:{type:'Point',coordinates:anchor(first)},properties:{...p,id:'group:'+key,entity:'Display group',annotation:null,zMin:null,zMax:null,lengthM:null,zBasis:null,zStart:null,zEnd:null,zValues:undefined,groupCount:ids.length,groupIds:ids}});
 }
 return rest;
}
export function distanceTotal(points:Coordinate[]){return points.slice(1).reduce((n,p,i)=>n+metres(points[i],p),0);}
export function measurementFeatures(points:Coordinate[]){
 const features:object[]=points.map((p,i)=>({type:'Feature',geometry:{type:'Point',coordinates:p},properties:{order:i+1}}));
 if(points.length>1)features.push({type:'Feature',geometry:{type:'LineString',coordinates:points},properties:{}});
 return {type:'FeatureCollection',features};
}
export const visitorWords:Record<string,string[]> = {
 en:['Visitor markers','Group nearby survey strokes for display, not verified physical objects.','Survey opacity','Line thickness','Measure distance','Click the map to add points. Distances are straight-line segments, not walking routes.','Undo','Clear','Done','Display group','Nearby geometry features','Inspect original feature','Nearby community places (not confirmed matches)','Open Street View nearby','Raw CAD endpoint height change (m)','Not a path gradient or clearance measurement.','Subtle building outlines','Show raw survey lines','Total horizontal distance','Measure on map','No nearby community records','Survey display','Group contains nearby geometry, possibly multiple objects or levels.','Nearby Google Maps search'],
 de:['Besuchermarker','Nahe Vermessungslinien werden nur zur Anzeige gruppiert, nicht als geprüfte Objekte.','Deckkraft des Plans','Linienstärke','Entfernung messen','Punkte auf der Karte setzen. Luftlinienabschnitte, keine Gehroute.','Rückgängig','Löschen','Fertig','Anzeigegruppe','Nahe Geometrien','Originalgeometrie prüfen','Nahe Community-Orte (keine bestätigten Zuordnungen)','Street View in der Nähe','Rohe CAD-Höhendifferenz der Endpunkte (m)','Kein Weggefälle und keine Durchgangshöhe.','Dezente Gebäudeumrisse','Originale Vermessungslinien','Horizontale Gesamtdistanz','Auf der Karte messen','Keine nahen Community-Einträge','Plananzeige','Gruppe enthält nahe Geometrien, möglicherweise mehrere Objekte oder Ebenen.','Google Maps in der Nähe'],
 el:['Δείκτες επισκεπτών','Ομαδοποίηση μόνο για προβολή, όχι επιβεβαιωμένα αντικείμενα.','Αδιαφάνεια','Πάχος γραμμής','Μέτρηση απόστασης','Προσθέστε σημεία. Ευθύγραμμα τμήματα, όχι διαδρομή.','Αναίρεση','Διαγραφή','Τέλος','Ομάδα προβολής','Κοντινά στοιχεία','Αρχικό στοιχείο','Κοντινές κοινοτικές καταχωρίσεις (χωρίς επιβεβαίωση)','Κοντινό Street View','Διαφορά Z άκρων CAD (m)','Δεν είναι κλίση διαδρομής.','Περιγράμματα κτιρίων','Αρχικές γραμμές','Οριζόντια απόσταση','Μέτρηση στον χάρτη','Χωρίς κοντινές καταχωρίσεις','Προβολή','Πιθανώς πολλαπλά αντικείμενα ή επίπεδα.','Κοντινή αναζήτηση Google Maps'],
 sq:['Shënues vizitorësh','Grupim vetëm për paraqitje, jo objekte të verifikuara.','Tejdukshmëria','Trashësia e vijës','Mat distancën','Shto pika. Segmente të drejta, jo itinerar.','Zhbëj','Pastro','Mbaro','Grup paraqitjeje','Gjeometri pranë','Shiko origjinalin','Vende pranë (pa konfirmim)','Street View pranë','Ndryshimi Z në skaje (m)','Jo pjerrësi rruge.','Konture ndërtesash','Vijat origjinale','Distanca horizontale','Mat në hartë','Pa vende pranë','Paraqitja','Mund të ketë disa objekte ose nivele.','Kërkim pranë në Google Maps'],
 it:['Indicatori visitatori','Raggruppamento solo visivo, non oggetti verificati.','Opacità','Spessore linea','Misura distanza','Aggiungi punti. Segmenti rettilinei, non itinerari.','Annulla','Cancella','Fine','Gruppo visivo','Geometrie vicine','Esamina originale','Luoghi vicini (non confermati)','Street View vicino','Differenza Z estremi CAD (m)','Non è pendenza di percorso.','Contorni edifici','Linee originali','Distanza orizzontale','Misura sulla mappa','Nessun luogo vicino','Visualizzazione','Possibili più oggetti o livelli.','Ricerca Google Maps vicina'],
 es:['Marcadores de visitantes','Agrupación solo visual, no objetos verificados.','Opacidad','Grosor de línea','Medir distancia','Añada puntos. Segmentos rectos, no rutas.','Deshacer','Borrar','Listo','Grupo visual','Geometrías cercanas','Inspeccionar original','Lugares cercanos (sin confirmar)','Street View cercano','Diferencia Z de extremos CAD (m)','No es pendiente de ruta.','Contornos de edificios','Líneas originales','Distancia horizontal','Medir en mapa','Sin lugares cercanos','Visualización','Puede incluir varios objetos o niveles.','Búsqueda cercana en Google Maps'],
 fr:['Repères visiteurs','Regroupement visuel uniquement, pas des objets vérifiés.','Opacité','Épaisseur de trait','Mesurer distance','Ajoutez des points. Segments droits, pas un itinéraire.','Annuler','Effacer','Terminer','Groupe visuel','Géométries proches','Examiner original','Lieux proches (non confirmés)','Street View proche','Différence Z des extrémités CAO (m)','Pas une pente de parcours.','Contours des bâtiments','Traits originaux','Distance horizontale','Mesurer sur la carte','Aucun lieu proche','Affichage','Plusieurs objets ou niveaux possibles.','Recherche Google Maps proche']
};
