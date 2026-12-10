import type {FeatureCollection, Feature, Point, LineString} from 'geojson';

export const cadCategories=['structures','stairs','entrances','surfaces','kerbs','terrain','railings','signage','facilities','elevation','clearance','drainage','vegetation','other'] as const;
export type CadCategory=typeof cadCategories[number];
export const cadColors:Record<CadCategory,string>={structures:'#526479',stairs:'#c2410c',entrances:'#1d4ed8',surfaces:'#b7791f',kerbs:'#be185d',terrain:'#79543a',railings:'#087e8b',signage:'#0f766e',facilities:'#7c3aed',elevation:'#334155',clearance:'#0369a1',drainage:'#47788a',vegetation:'#56814c',other:'#8b8b9b'};
export function categorizeCad(layer:string):CadCategory{
 const s=layer.toLowerCase();
 if(/durchgangsh|durchgangshöhe/.test(s))return 'clearance';
 if(/höhenpunkte|hoehenpunkte|höhenpunkt/.test(s))return 'elevation';
 if(/trepp|(?:^|[_$])(?:101|102)_15_trep(?:$|[^a-z])/.test(s))return 'stairs';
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
export type CadProperties={id:string;layer:string;category:CadCategory;accessibility:'unknown';entity:string;annotation:string|null;zMin:number|null;zMax:number|null;lengthM:number|null;zBasis:string|null;groupCount?:number;groupIds?:string[];zStart?:number|null;zEnd?:number|null;zValues?:number[]};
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
  const rawHeights=props.z_values_m;
  const zValues=Array.isArray(rawHeights)&&rawHeights.length===(geometry.type==='Point'?1:geometry.coordinates.length)&&rawHeights.every(v=>typeof v==='number'&&Number.isFinite(v))?rawHeights as number[]:undefined;
  return {type:'Feature',geometry,properties:{id:'cad-'+(index+1),layer,category,accessibility:'unknown',entity:stringOrNull(props.entity,40)??geometry.type,annotation:stringOrNull(props.annotation,1000),zMin,zMax,lengthM:numberOrNull(props.horizontal_length_m),zBasis:stringOrNull(props.z_basis,120),zValues,zStart:zValues?.[0]??null,zEnd:zValues?.at(-1)??null}};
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


// Presentation presets never change the exported survey or accessibility status.
export const cadModes=['accessibility','infrastructure','technical','custom'] as const;
export type CadMode=typeof cadModes[number];
export const cadPresets:Record<Exclude<CadMode,'custom'>,CadCategory[]>={
 accessibility:['stairs','entrances','kerbs','signage','facilities'],
 infrastructure:['structures','terrain','vegetation','surfaces','drainage','other'],
 technical:[...cadCategories]
};
export const defaultCadView={mode:'accessibility' as CadMode,enabled:[...cadPresets.accessibility],annotations:false,adaptive:true};
export type CadView={mode:CadMode;enabled:CadCategory[];annotations:boolean;adaptive:boolean};
export function presetView(mode:Exclude<CadMode,'custom'>):CadView{
 return {mode,enabled:[...cadPresets[mode]],annotations:mode==='technical',adaptive:true};
}
export function zoomBand(zoom:number):number{return zoom<15?0:zoom<17?1:zoom<18.5?2:3;}
export function isHiddenEdge(layer:string){return /verdeckte kanten/i.test(layer);}
export function presentedCad(features:CadFeature[],view:CadView,band:number):CadFeature[]{
 const detail=view.adaptive?band:3;
 return features.filter(f=>{
  const p=f.properties;
  if(!view.annotations&&p.annotation!==null)return false;
  if(view.mode!=='technical'&&view.mode!=='custom'&&isHiddenEdge(p.layer))return false;
  if(detail===0)return false;
  if(detail<3&&p.annotation!==null)return false;
  if(detail<2&&(f.geometry.type==='Point'||['vegetation','terrain','drainage','other','elevation','clearance'].includes(p.category)))return false;
  return true;
 });
}
export function searchCad(features:CadFeature[],query:string,lang:string,onlyAnnotations=false):CadFeature[]{
 const q=query.trim().toLocaleLowerCase();
 return features.filter(f=>{
  const p=f.properties;
  return (!onlyAnnotations||p.annotation!==null)&&(!q||[p.id,p.layer,p.entity,p.annotation??'',cadCategoryLabel(p.category,lang)].some(v=>v.toLocaleLowerCase().includes(q)));
 });
}
export const cadViewWords:Record<string,string[]> = {
 en:['Map view','Accessibility','Infrastructure','Technical survey','Custom','Show relevant infrastructure','Show structural and terrain geometry','Show all survey categories','Zoom-dependent detail','Raw annotation points','Zoom in for more detail','Map legend','Search CAD features or annotations','Annotations only','Matching features','Shown at current zoom','Enabled by filters','All survey features','Show selected on map','Back to layers','Raw data remains unchanged','Zoom in to level 18.5 for annotation points.','Exact overlapping 2D strokes are visually subdued.','Coordinate position','Show annotation labels','Survey information','Features with raw Z','Text annotations','Not verified'],
 de:['Kartenansicht','Barrierefreiheit','Infrastruktur','Technische Vermessung','Benutzerdefiniert','Relevante Infrastruktur anzeigen','Bauwerke und Gelände anzeigen','Alle Vermessungskategorien anzeigen','Zoomabhängige Details','Originale Beschriftungspunkte','Für mehr Details hineinzoomen','Kartenlegende','CAD-Objekte oder Beschriftungen suchen','Nur Beschriftungen','Passende Geometrien','Bei aktuellem Zoom angezeigt','Durch Filter ausgewählt','Alle Vermessungsgeometrien','Auswahl auf Karte zeigen','Zurück zu Ebenen','Rohdaten bleiben unverändert','Beschriftungspunkte ab Zoomstufe 18,5.','Überlagerte 2D-Linien werden visuell abgeschwächt.','Koordinatenposition','Beschriftungen anzeigen','Vermessungsinformationen','Geometrien mit Roh-Z','Textbeschriftungen','Nicht geprüft'],
 el:['Προβολή χάρτη','Προσβασιμότητα','Υποδομές','Τεχνική αποτύπωση','Προσαρμοσμένη','Σχετικές υποδομές','Κατασκευές και έδαφος','Όλες οι κατηγορίες','Λεπτομέρεια ανά ζουμ','Σημεία σημειώσεων','Μεγεθύνετε για λεπτομέρειες','Υπόμνημα','Αναζήτηση CAD ή σημειώσεων','Μόνο σημειώσεις','Αποτελέσματα','Στο τρέχον ζουμ','Επιλεγμένα με φίλτρα','Όλα τα στοιχεία','Εμφάνιση επιλογής','Πίσω στα επίπεδα','Τα αρχικά δεδομένα παραμένουν','Σημειώσεις από ζουμ 18,5.','Οι επικαλύψεις εμφανίζονται πιο διακριτικά.','Συντεταγμένες','Εμφάνιση σημειώσεων','Πληροφορίες αποτύπωσης','Στοιχεία με Z','Σημειώσεις','Μη επαληθευμένο'],
 sq:['Pamja e hartës','Aksesueshmëria','Infrastruktura','Matje teknike','E personalizuar','Infrastruktura përkatëse','Struktura dhe terreni','Të gjitha kategoritë','Detaje sipas zmadhimit','Pikat e shënimeve','Zmadho për detaje','Legjenda','Kërko CAD ose shënime','Vetëm shënime','Rezultatet','Në zmadhimin aktual','Zgjedhur me filtra','Të gjitha objektet','Shfaq në hartë','Kthehu te shtresat','Të dhënat origjinale mbeten','Shënimet nga niveli 18.5.','Vijat e mbivendosura zbuten.','Koordinatat','Shfaq etiketat','Informacione matjeje','Objekte me Z','Shënime','I paverifikuar'],
 it:['Vista mappa','Accessibilità','Infrastruttura','Rilievo tecnico','Personalizzata','Infrastrutture pertinenti','Strutture e terreno','Tutte le categorie','Dettaglio in base allo zoom','Punti di annotazione','Ingrandisci per i dettagli','Legenda','Cerca elementi o annotazioni CAD','Solo annotazioni','Risultati','Allo zoom corrente','Selezionati dai filtri','Tutti gli elementi','Mostra sulla mappa','Torna ai livelli','Dati originali invariati','Annotazioni da zoom 18,5.','Le linee sovrapposte sono attenuate.','Coordinate','Mostra etichette','Informazioni rilievo','Elementi con Z','Annotazioni','Non verificato'],
 es:['Vista del mapa','Accesibilidad','Infraestructura','Levantamiento técnico','Personalizada','Infraestructura pertinente','Estructuras y terreno','Todas las categorías','Detalle según zoom','Puntos de anotación','Amplíe para más detalles','Leyenda','Buscar elementos o anotaciones CAD','Solo anotaciones','Resultados','En el zoom actual','Seleccionados por filtros','Todos los elementos','Mostrar en el mapa','Volver a capas','Los datos originales no cambian','Anotaciones desde zoom 18,5.','Las líneas superpuestas se atenúan.','Coordenadas','Mostrar etiquetas','Información del levantamiento','Elementos con Z','Anotaciones','Sin verificar'],
 fr:['Vue cartographique','Accessibilité','Infrastructure','Relevé technique','Personnalisée','Infrastructure pertinente','Structures et terrain','Toutes les catégories','Détail selon zoom','Points d’annotation','Zoomez pour plus de détails','Légende','Rechercher des éléments ou annotations CAO','Annotations uniquement','Résultats','Au zoom actuel','Sélectionnés par filtres','Tous les éléments','Afficher sur la carte','Retour aux couches','Données brutes inchangées','Annotations à partir du zoom 18,5.','Les lignes superposées sont atténuées.','Coordonnées','Afficher les étiquettes','Informations du relevé','Éléments avec Z','Annotations','Non vérifié']
};

export const simpleWords:Record<string,string[]> = {
 en:['Street map','Google satellite','Map background','Survey overlay','Simple view','More layers and settings','Survey is independent of Google imagery. Alignment and accessibility are not verified.','Open Google satellite with CAD overlay? Google Maps will load in your browser. Only use survey material you are authorized to display in this integration.','Open Google satellite','Cancel','Google satellite requires a restricted Maps JavaScript API browser key in .env (GOOGLE_MAPS_JS_API_KEY). The street map remains available.','Google map unavailable','Map options','Layers','Places','Details','Additional infrastructure','Technical tools','Show survey','Hide survey','Map imagery is for visual context, not survey registration.'],
 de:['Straßenkarte','Google Satellit','Kartenhintergrund','Vermessungsplan','Einfache Ansicht','Weitere Ebenen und Einstellungen','Der Vermessungsplan ist unabhängig von Google-Bildern. Ausrichtung und Barrierefreiheit sind ungeprüft.','Google-Satellitenkarte mit CAD-Plan öffnen? Google Maps wird im Browser geladen. Verwenden Sie nur dafür freigegebene Vermessungsdaten.','Google Satellit öffnen','Abbrechen','Google Satellit benötigt einen eingeschränkten Maps JavaScript API-Browserschlüssel in .env (GOOGLE_MAPS_JS_API_KEY). Die Straßenkarte bleibt verfügbar.','Google-Karte nicht verfügbar','Kartenoptionen','Ebenen','Orte','Details','Weitere Infrastruktur','Technische Werkzeuge','Plan anzeigen','Plan ausblenden','Kartenbilder dienen der Orientierung, nicht der Vermessungsregistrierung.'],
 el:['Οδικός χάρτης','Google δορυφόρος','Υπόβαθρο χάρτη','Σχέδιο αποτύπωσης','Απλή προβολή','Περισσότερα επίπεδα και ρυθμίσεις','Η αποτύπωση είναι ανεξάρτητη από τις εικόνες Google. Δεν έχει επαληθευτεί.','Άνοιγμα δορυφορικού χάρτη Google με CAD; Χρησιμοποιήστε μόνο εγκεκριμένα δεδομένα.','Άνοιγμα Google','Ακύρωση','Απαιτείται κλειδί Maps JavaScript API στο .env.','Ο χάρτης Google δεν είναι διαθέσιμος','Επιλογές χάρτη','Επίπεδα','Τοποθεσίες','Λεπτομέρειες','Πρόσθετες υποδομές','Τεχνικά εργαλεία','Εμφάνιση σχεδίου','Απόκρυψη σχεδίου','Οι εικόνες είναι μόνο για οπτικό πλαίσιο.'],
 sq:['Harta rrugore','Google satelit','Sfondi i hartës','Plani i matjes','Pamje e thjeshtë','Më shumë shtresa dhe cilësime','Matja është e pavarur nga imazhet Google. Nuk është verifikuar.','Hap Google satelit me CAD? Përdor vetëm të dhëna të autorizuara.','Hap Google','Anulo','Kërkohet çelës Maps JavaScript API në .env.','Harta Google nuk është e disponueshme','Opsionet e hartës','Shtresat','Vendet','Detaje','Infrastrukturë shtesë','Mjete teknike','Shfaq planin','Fshih planin','Imazhet shërbejnë vetëm për orientim.'],
 it:['Mappa stradale','Google satellite','Sfondo mappa','Rilievo','Vista semplice','Altri livelli e impostazioni','Il rilievo è indipendente dalle immagini Google. Allineamento e accessibilità non verificati.','Aprire Google satellite con CAD? Usare solo dati autorizzati.','Apri Google','Annulla','Serve una chiave Maps JavaScript API in .env.','Mappa Google non disponibile','Opzioni mappa','Livelli','Luoghi','Dettagli','Infrastrutture aggiuntive','Strumenti tecnici','Mostra rilievo','Nascondi rilievo','Le immagini sono solo un riferimento visivo.'],
 es:['Mapa de calles','Google satélite','Fondo del mapa','Plano topográfico','Vista sencilla','Más capas y ajustes','El levantamiento es independiente de las imágenes Google. Alineación y accesibilidad sin verificar.','¿Abrir Google satélite con CAD? Utilice solo datos autorizados.','Abrir Google','Cancelar','Se requiere una clave Maps JavaScript API en .env.','Mapa Google no disponible','Opciones del mapa','Capas','Lugares','Detalles','Infraestructura adicional','Herramientas técnicas','Mostrar plano','Ocultar plano','Las imágenes son solo contexto visual.'],
 fr:['Plan des rues','Google satellite','Fond de carte','Relevé','Vue simple','Autres couches et paramètres','Le relevé est indépendant des images Google. Alignement et accessibilité non vérifiés.','Ouvrir Google satellite avec CAO ? Utilisez uniquement des données autorisées.','Ouvrir Google','Annuler','Une clé Maps JavaScript API est requise dans .env.','Carte Google indisponible','Options de carte','Couches','Lieux','Détails','Infrastructure supplémentaire','Outils techniques','Afficher le relevé','Masquer le relevé','Les images servent uniquement de contexte visuel.']
};
