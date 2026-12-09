import type {FeatureCollection, Point, LineString} from 'geojson';

export type CadCollection=FeatureCollection<Point|LineString,{layer:string;accessibility:'unknown'}>;
export type CadSurvey={collection:CadCollection;bounds:[number,number,number,number];layers:string[]};
export const maxCadBytes=50*1024*1024;
const maxVertices=500000;
const maxFeatures=100000;
function object(value:unknown):Record<string,unknown>{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid object');
 return value as Record<string,unknown>;
}
export function validateCad(input:unknown):CadSurvey{
 const data=object(input);
 if(data.type!=='FeatureCollection'||object(data.metadata).status!=='unverified_geometry'||!Array.isArray(data.features)||!data.features.length||data.features.length>maxFeatures)throw Error('Invalid collection');
 let vertices=0;
 const bounds:[number,number,number,number]=[Infinity,Infinity,-Infinity,-Infinity];
 const layers=new Set<string>();
 const point=(p:unknown):[number,number]=>{
  if(!Array.isArray(p)||p.length!==2||typeof p[0]!=='number'||typeof p[1]!=='number'||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<7.65||p[0]>7.76||p[1]<50.11||p[1]>50.20||++vertices>maxVertices)throw Error('Invalid survey coordinate');
  bounds[0]=Math.min(bounds[0],p[0]);bounds[1]=Math.min(bounds[1],p[1]);bounds[2]=Math.max(bounds[2],p[0]);bounds[3]=Math.max(bounds[3],p[1]);
  return [p[0],p[1]];
 };
 const features:CadCollection['features']=data.features.map((raw:unknown)=>{
  const f=object(raw),g=object(f.geometry),props=object(f.properties),layer=props.layer;
  if(f.type!=='Feature'||typeof layer!=='string'||layer.length>255)throw Error('Invalid feature');
  let geometry:Point|LineString;
  if(g.type==='Point')geometry={type:'Point',coordinates:point(g.coordinates)};
  else if(g.type==='LineString'&&Array.isArray(g.coordinates)&&g.coordinates.length>=2)geometry={type:'LineString',coordinates:g.coordinates.map(point)};
  else throw Error('Unsupported geometry');
  layers.add(layer);
  return {type:'Feature',geometry,properties:{layer,accessibility:'unknown'}};
 });
 return {collection:{type:'FeatureCollection',features},bounds,layers:[...layers].sort()};
}
export const cadWords:Record<string,string[]> = {
 en:['Local CAD survey','Unverified survey geometry. Not an accessibility rating or safe route. File stays in this browser session.','Choose converted GeoJSON','Show CAD overlay','CAD layer','All layers','Zoom to survey','Clear survey','No survey loaded.','Loaded','Invalid or unsupported survey file.','Reading survey...'],
 de:['Lokaler CAD-Vermessungsplan','Ungeprüfte Vermessungsgeometrie. Keine Aussage zur Barrierefreiheit oder sicheren Wegen. Die Datei bleibt in dieser Browsersitzung.','Konvertierte GeoJSON-Datei auswählen','CAD-Plan anzeigen','CAD-Ebene','Alle Ebenen','Zum Plan zoomen','Plan entfernen','Kein Plan geladen.','Geladen','Ungültige oder nicht unterstützte Datei.','Plan wird gelesen...'],
 el:['Τοπικό σχέδιο CAD','Μη επαληθευμένη γεωμετρία. Δεν πιστοποιεί προσβασιμότητα ή ασφαλείς διαδρομές. Το αρχείο παραμένει στη συνεδρία.','Επιλογή GeoJSON','Εμφάνιση CAD','Επίπεδο CAD','Όλα τα επίπεδα','Εστίαση στο σχέδιο','Αφαίρεση σχεδίου','Δεν έχει φορτωθεί σχέδιο.','Φορτώθηκε','Μη έγκυρο αρχείο.','Ανάγνωση σχεδίου...'],
 sq:['Plani lokal CAD','Gjeometri e paverifikuar. Nuk provon aksesueshmërinë apo rrugë të sigurta. Skedari mbetet në këtë sesion.','Zgjidh GeoJSON','Shfaq planin CAD','Shtresa CAD','Të gjitha shtresat','Zmadho planin','Hiq planin','Nuk është ngarkuar plan.','Ngarkuar','Skedar i pavlefshëm.','Duke lexuar planin...'],
 it:['Rilievo CAD locale','Geometria non verificata. Non certifica accessibilità o percorsi sicuri. Il file rimane in questa sessione.','Seleziona GeoJSON','Mostra rilievo CAD','Livello CAD','Tutti i livelli','Zoom sul rilievo','Rimuovi rilievo','Nessun rilievo caricato.','Caricato','File non valido.','Lettura del rilievo...'],
 es:['Plano CAD local','Geometría no verificada. No certifica accesibilidad ni rutas seguras. El archivo permanece en esta sesión.','Seleccionar GeoJSON','Mostrar plano CAD','Capa CAD','Todas las capas','Acercar al plano','Eliminar plano','No hay plano cargado.','Cargado','Archivo no válido.','Leyendo plano...'],
 fr:['Relevé CAO local','Géométrie non vérifiée. Ne certifie ni accessibilité ni itinéraire sûr. Le fichier reste dans cette session.','Choisir GeoJSON','Afficher le relevé','Couche CAO','Toutes les couches','Zoom sur le relevé','Supprimer le relevé','Aucun relevé chargé.','Chargé','Fichier non valide.','Lecture du relevé...']
};

export type CadAutoState='loading'|'loaded'|'missing'|'error'|'manual';
// [loading, loaded, missing, error, map badge, retry]
export const cadAutoWords:Record<string,string[]> = {
 en:['Loading the local survey automatically…','Local survey loaded automatically.','No local survey available. Choose a converted file below.','Local survey could not be loaded. Choose a converted file below.','CAD survey · unverified','Reload local survey'],
 de:['Lokaler Vermessungsplan wird automatisch geladen…','Lokaler Vermessungsplan automatisch geladen.','Kein lokaler Plan verfügbar. Konvertierte Datei unten auswählen.','Lokaler Plan konnte nicht geladen werden. Datei unten auswählen.','CAD-Plan · ungeprüft','Lokalen Plan neu laden'],
 el:['Αυτόματη φόρτωση τοπικού σχεδίου…','Το τοπικό σχέδιο φορτώθηκε αυτόματα.','Δεν υπάρχει τοπικό σχέδιο. Επιλέξτε αρχείο.','Αποτυχία φόρτωσης. Επιλέξτε αρχείο.','CAD · μη επαληθευμένο','Επαναφόρτωση σχεδίου'],
 sq:['Duke ngarkuar planin lokal automatikisht…','Plani lokal u ngarkua automatikisht.','Nuk ka plan lokal. Zgjidhni skedarin.','Plani nuk u ngarkua. Zgjidhni skedarin.','CAD · i paverifikuar','Ringarko planin lokal'],
 it:['Caricamento automatico del rilievo…','Rilievo locale caricato automaticamente.','Nessun rilievo locale. Selezionare il file.','Caricamento non riuscito. Selezionare il file.','CAD · non verificato','Ricarica rilievo locale'],
 es:['Cargando el plano local automáticamente…','Plano local cargado automáticamente.','No hay plano local. Seleccione el archivo.','No se pudo cargar el plano. Seleccione el archivo.','CAD · sin verificar','Recargar plano local'],
 fr:['Chargement automatique du relevé local…','Relevé local chargé automatiquement.','Aucun relevé local. Choisissez un fichier.','Échec du chargement. Choisissez un fichier.','CAO · non vérifié','Recharger le relevé local']
};
