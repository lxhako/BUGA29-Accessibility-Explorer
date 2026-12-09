import type {FeatureCollection, Feature, Point, LineString} from 'geojson';

export const cadCategories=['structures','stairs','entrances','surfaces','kerbs','terrain','railings','signage','facilities','elevation','clearance','drainage','vegetation','other'] as const;
export type CadCategory=typeof cadCategories[number];
export const cadColors:Record<CadCategory,string>={structures:'#526479',stairs:'#c2410c',entrances:'#1d4ed8',surfaces:'#b7791f',kerbs:'#be185d',terrain:'#79543a',railings:'#087e8b',signage:'#0f766e',facilities:'#7c3aed',elevation:'#334155',clearance:'#0369a1',drainage:'#47788a',vegetation:'#56814c',other:'#8b8b9b'};
export function categorizeCad(layer:string):CadCategory{
 const s=layer.toLowerCase();
 if(/durchgangsh|durchgangshöhe/.test(s))return 'clearance';
 if(/höhenpunkte|hoehenpunkte|höhenpunkt/.test(s))return 'elevation';
 if(/trepp/.test(s))return 'stairs';
 if(/tor-tuer|tore|öffnungen|oeffnungen/.test(s))return 'entrances';
 if(/boardstein|bordst/.test(s))return 'kerbs';
 if(/abstur|rail|zaun/.test(s))return 'railings';
 if(/belag|versie|schott|101_06_schot|102_06_scho/.test(s))return 'surfaces';
 if(/böschung|boeschung/.test(s))return 'terrain';
 if(/beschilderung|picto/.test(s))return 'signage';
 if(/ausstattung/.test(s))return 'facilities';
 if(/entwäs|entwaess|schach|\$tga/.test(s))return 'drainage';
 if(/hecke|baum|pflanz|gruenf/.test(s))return 'vegetation';
 if(/mauer|gebäud|gebaeud|dachkante|nebeng|aussen/.test(s))return 'structures';
 return 'other';
}
export type CadProperties={id:string;layer:string;category:CadCategory;accessibility:'unknown';entity:string;annotation:string|null;zMin:number|null;zMax:number|null;lengthM:number|null;zBasis:string|null};
export type CadFeature=Feature<Point|LineString,CadProperties>;
export const categoryLabels:Record<string,string[]> = {
 en:['Buildings and walls','Stairs','Doors and openings','Surface features','Kerbs','Terrain and embankments','Railings and fall protection','Signage','Facilities','Elevation evidence','Passage clearance evidence','Drainage and services','Vegetation','Other geometry'],
 de:['Gebäude und Mauern','Treppen','Türen und Öffnungen','Belagsmerkmale','Bordsteine','Gelände und Böschungen','Geländer und Absturzsicherung','Beschilderung','Ausstattung','Höhennachweise','Durchgangshöhen','Entwässerung und Technik','Vegetation','Sonstige Geometrie'],
 el:['Κτίρια και τοίχοι','Σκάλες','Πόρτες και ανοίγματα','Επιφάνειες','Κράσπεδα','Έδαφος και πρανή','Κιγκλιδώματα','Σήμανση','Εξοπλισμός','Υψομετρικά στοιχεία','Ύψος διέλευσης','Αποστράγγιση','Βλάστηση','Άλλη γεωμετρία'],
 sq:['Ndërtesa dhe mure','Shkallë','Dyer dhe hapje','Sipërfaqe','Bordura','Terren dhe shpate','Parmakë dhe mbrojtje','Sinjalistikë','Pajisje','Të dhëna lartësie','Lartësi kalimi','Kullim dhe shërbime','Bimësi','Gjeometri tjetër'],
 it:['Edifici e muri','Scale','Porte e aperture','Superfici','Cordoli','Terreno e scarpate','Ringhiere e protezioni','Segnaletica','Attrezzature','Dati altimetrici','Altezza di passaggio','Drenaggio e servizi','Vegetazione','Altra geometria'],
 es:['Edificios y muros','Escaleras','Puertas y aberturas','Superficies','Bordillos','Terreno y taludes','Barandillas y protecciones','Señalización','Equipamiento','Datos de elevación','Altura de paso','Drenaje y servicios','Vegetación','Otra geometría'],
 fr:['Bâtiments et murs','Escaliers','Portes et ouvertures','Surfaces','Bordures','Terrain et talus','Garde-corps et protections','Signalisation','Équipements','Données altimétriques','Hauteur de passage','Drainage et réseaux','Végétation','Autre géométrie']
};
export function cadCategoryLabel(c:CadCategory,lang:string){return (categoryLabels[lang]??categoryLabels.en)[cadCategories.indexOf(c)];}
export const cadUi:Record<string,string[]> = {
 en:['Infrastructure categories','All','None','Advanced settings','Colours identify feature types, not accessibility ratings.','Select a CAD feature or community place.','CAD feature','Original CAD layer','Entity type','Raw CAD annotation','CAD Z range (m, datum unverified)','Horizontal geometry length (m)','Unknown / not extracted','Accessibility unknown; not for navigation.','Visible features','Inspect geometry','Select feature','Feature ID','Survey source CRS (candidate)','Raw annotation is not a validated measurement.'],
 de:['Infrastrukturkategorien','Alle','Keine','Erweiterte Einstellungen','Farben kennzeichnen Objekttypen, keine Barrierefreiheit.','CAD-Objekt oder Ort auswählen.','CAD-Objekt','Originale CAD-Ebene','Objekttyp','CAD-Originalbeschriftung','CAD-Z-Bereich (m, Bezug ungeprüft)','Horizontale Geometrielänge (m)','Unbekannt / nicht extrahiert','Barrierefreiheit unbekannt; nicht zur Navigation.','Sichtbare Geometrien','Geometrie untersuchen','Objekt auswählen','Objekt-ID','Quell-KBS (Kandidat)','Beschriftung ist kein validierter Messwert.'],
 el:['Κατηγορίες υποδομών','Όλα','Κανένα','Σύνθετες ρυθμίσεις','Τα χρώματα δείχνουν τύπους, όχι προσβασιμότητα.','Επιλέξτε στοιχείο CAD ή τοποθεσία.','Στοιχείο CAD','Αρχικό επίπεδο CAD','Τύπος στοιχείου','Αρχική σημείωση CAD','Εύρος Z CAD (m, μη επαληθευμένο)','Οριζόντιο μήκος (m)','Άγνωστο','Άγνωστη προσβασιμότητα, όχι για πλοήγηση.','Ορατά στοιχεία','Εξέταση γεωμετρίας','Επιλογή στοιχείου','ID στοιχείου','Σύστημα αναφοράς (υποψήφιο)','Η σημείωση δεν είναι επικυρωμένη μέτρηση.'],
 sq:['Kategoritë e infrastrukturës','Të gjitha','Asnjë','Cilësime të avancuara','Ngjyrat tregojnë llojet, jo aksesueshmërinë.','Zgjidhni një objekt CAD ose vend.','Objekt CAD','Shtresa origjinale CAD','Lloji i objektit','Shënimi origjinal CAD','Intervali Z CAD (m, i paverifikuar)','Gjatësia horizontale (m)','E panjohur','Aksesueshmëri e panjohur, jo për navigim.','Objektet e dukshme','Kontrollo gjeometrinë','Zgjidh objektin','ID e objektit','Sistemi referues (kandidat)','Shënimi nuk është matje e validuar.'],
 it:['Categorie infrastrutturali','Tutte','Nessuna','Impostazioni avanzate','I colori indicano tipi, non accessibilità.','Seleziona un elemento CAD o un luogo.','Elemento CAD','Livello CAD originale','Tipo di entità','Annotazione CAD originale','Intervallo Z CAD (m, non verificato)','Lunghezza orizzontale (m)','Sconosciuto','Accessibilità sconosciuta, non per navigazione.','Elementi visibili','Esamina geometria','Seleziona elemento','ID elemento','CRS sorgente (candidato)','Annotazione non validata come misura.'],
 es:['Categorías de infraestructura','Todas','Ninguna','Ajustes avanzados','Los colores indican tipos, no accesibilidad.','Seleccione un elemento CAD o lugar.','Elemento CAD','Capa CAD original','Tipo de entidad','Anotación CAD original','Rango Z CAD (m, sin verificar)','Longitud horizontal (m)','Desconocido','Accesibilidad desconocida, no apto para navegación.','Elementos visibles','Inspeccionar geometría','Seleccionar elemento','ID del elemento','CRS de origen (candidato)','La anotación no es una medida validada.'],
 fr:['Catégories d’infrastructure','Toutes','Aucune','Paramètres avancés','Les couleurs indiquent les types, pas l’accessibilité.','Choisissez un élément CAO ou un lieu.','Élément CAO','Couche CAO d’origine','Type d’entité','Annotation CAO brute','Plage Z CAO (m, non vérifiée)','Longueur horizontale (m)','Inconnu','Accessibilité inconnue, pas pour la navigation.','Éléments visibles','Examiner la géométrie','Choisir un élément','ID élément','SCR source (candidat)','L’annotation n’est pas une mesure validée.']
};
export type CadCollection=FeatureCollection<Point|LineString,CadProperties>;
export type CadSurvey={collection:CadCollection;bounds:[number,number,number,number];layers:string[];counts:Record<CadCategory,number>;sourceCrs:string|null};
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
 const counts=Object.fromEntries(cadCategories.map(c=>[c,0])) as Record<CadCategory,number>;
 const numberOrNull=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
 const stringOrNull=(v:unknown,max:number)=>typeof v==='string'?v.slice(0,max):null;
 const point=(p:unknown):[number,number]=>{
  if(!Array.isArray(p)||p.length!==2||typeof p[0]!=='number'||typeof p[1]!=='number'||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[0]<7.65||p[0]>7.76||p[1]<50.11||p[1]>50.20||++vertices>maxVertices)throw Error('Invalid survey coordinate');
  bounds[0]=Math.min(bounds[0],p[0]);bounds[1]=Math.min(bounds[1],p[1]);bounds[2]=Math.max(bounds[2],p[0]);bounds[3]=Math.max(bounds[3],p[1]);
  return [p[0],p[1]];
 };
 const features:CadCollection['features']=data.features.map((raw:unknown,index:number)=>{
  const f=object(raw),g=object(f.geometry),props=object(f.properties),layer=props.layer;
  if(f.type!=='Feature'||typeof layer!=='string'||layer.length>255)throw Error('Invalid feature');
  let geometry:Point|LineString;
  if(g.type==='Point')geometry={type:'Point',coordinates:point(g.coordinates)};
  else if(g.type==='LineString'&&Array.isArray(g.coordinates)&&g.coordinates.length>=2)geometry={type:'LineString',coordinates:g.coordinates.map(point)};
  else throw Error('Unsupported geometry');
  layers.add(layer);
  const category=categorizeCad(layer);counts[category]++;
  const zMin=numberOrNull(props.z_min_m),zMax=numberOrNull(props.z_max_m);
  return {type:'Feature',geometry,properties:{id:'cad-'+(index+1),layer,category,accessibility:'unknown',entity:stringOrNull(props.entity,40)??geometry.type,annotation:stringOrNull(props.annotation,1000),zMin,zMax,lengthM:numberOrNull(props.horizontal_length_m),zBasis:stringOrNull(props.z_basis,120)}};
 });
 return {collection:{type:'FeatureCollection',features},bounds,layers:[...layers].sort(),counts,sourceCrs:stringOrNull(object(data.metadata).source_crs,100)};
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

export function visibleCad(survey:CadSurvey|null,show:boolean,categories:CadCategory[],layer:string):CadFeature[]{if(!survey||!show)return [];const enabled=new Set(categories);return survey.collection.features.filter(f=>enabled.has(f.properties.category)&&(!layer||f.properties.layer===layer));}
