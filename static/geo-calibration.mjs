/**
 * Browser-only, provisional plan georeferencing helpers.
 *
 * An affine fit is a useful calibration preview. It cannot replace surveying,
 * a projected CAD/GIS source or ground control verification.
 */
const EARTH_RADIUS=6378137;
const MAX_MERCATOR_LAT=85.05112878;

export function toMeters(lon,lat){
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>MAX_MERCATOR_LAT){
    throw Error('Coordinates outside supported Web Mercator extent');
  }
  return [EARTH_RADIUS*lon*Math.PI/180,
    EARTH_RADIUS*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))];
}

export function fromMeters(x,y){
  return [x*180/(Math.PI*EARTH_RADIUS),
    (2*Math.atan(Math.exp(y/EARTH_RADIUS))-Math.PI/2)*180/Math.PI];
}

function solve3(matrix,values){
  const a=matrix.map((row,i)=>[...row,values[i]]);
  for(let col=0;col<3;col++){
    let pivot=col;
    for(let row=col+1;row<3;row++){
      if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
    }
    if(Math.abs(a[pivot][col])<1e-10)throw Error('Control points are too close together or collinear');
    [a[col],a[pivot]]=[a[pivot],a[col]];
    const div=a[col][col];
    for(let c=col;c<4;c++)a[col][c]/=div;
    for(let r=0;r<3;r++){
      if(r===col)continue;
      const f=a[r][col];
      for(let c=col;c<4;c++)a[r][c]-=f*a[col][c];
    }
  }
  return a.map(row=>row[3]);
}

export function calibrateAnchors(points,{center,radiusMeters=5000}={}){
  if(!Array.isArray(points)||points.length<3||points.length>20){
    throw Error('Add 3 to 20 matching plan and map reference points');
  }
  const rows=[],mx=[],my=[];
  for(const p of points){
    if(!p||![p.u,p.v,p.lon,p.lat].every(Number.isFinite)
        ||p.u<0||p.u>1||p.v<0||p.v>1){
      throw Error('Invalid calibration control point');
    }
    const projected=toMeters(p.lon,p.lat);
    rows.push([p.u,p.v,1]);
    mx.push(projected[0]);my.push(projected[1]);
  }
  // Normal equations for an overdetermined affine transform.
  const normal=Array.from({length:3},()=>[0,0,0]);
  const rhsX=[0,0,0],rhsY=[0,0,0];
  for(let j=0;j<rows.length;j++){
    for(let a=0;a<3;a++){
      rhsX[a]+=rows[j][a]*mx[j];
      rhsY[a]+=rows[j][a]*my[j];
      for(let b=0;b<3;b++)normal[a][b]+=rows[j][a]*rows[j][b];
    }
  }
  const cx=solve3(normal,rhsX),cy=solve3(normal,rhsY);
  const project=(u,v)=>fromMeters(cx[0]*u+cx[1]*v+cx[2],
                                  cy[0]*u+cy[1]*v+cy[2]);
  const corners=[project(0,0),project(1,0),project(1,1),project(0,1)];
  const residuals=points.map((p,i)=>{
    const predicted=[cx[0]*p.u+cx[1]*p.v+cx[2],
                     cy[0]*p.u+cy[1]*p.v+cy[2]];
    return Math.hypot(predicted[0]-mx[i],predicted[1]-my[i]);
  });
  const rmseMeters=Math.sqrt(residuals.reduce((sum,n)=>sum+n*n,0)/points.length);
  const maxResidualMeters=Math.max(...residuals);
  const edgeLength=(a,b)=>{
    const x=toMeters(...a),y=toMeters(...b);
    return Math.hypot(x[0]-y[0],x[1]-y[1]);
  };
  const maximumEdgeMeters=Math.max(
    edgeLength(corners[0],corners[1]),edgeLength(corners[1],corners[2]));
  if(maximumEdgeMeters>4000||maximumEdgeMeters<5){
    throw Error('Plan calibration has an implausible scale');
  }
  if(center){
    const m=toMeters(...center);
    for(const c of corners){
      const q=toMeters(...c);
      if(Math.hypot(q[0]-m[0],q[1]-m[1])>radiusMeters){
        throw Error('Overlay reaches outside the selected pilot area');
      }
    }
  }
  if(rmseMeters>30){
    throw Error('Control points disagree by more than 30 m. Recheck your matches');
  }
  return {corners,rmseMeters,maxResidualMeters,maximumEdgeMeters,projection:'affine-web-mercator'};
}

export function validDraftGeoJSON(input,{center,radiusMeters=5000,maxFeatures=250}={}){
  if(!input||input.type!=='FeatureCollection'||!Array.isArray(input.features)
      ||input.features.length>maxFeatures){
    throw Error('Expected GeoJSON FeatureCollection of at most '+maxFeatures+' features');
  }
  const regionPoint=center?toMeters(...center):null;
  const features=input.features.map((feature,index)=>{
    if(!feature||feature.type!=='Feature'||!feature.geometry)throw Error('Invalid feature '+index);
    const kind=feature.geometry.type;
    if(kind!=='Point'&&kind!=='LineString')throw Error('Only draft points and paths are supported');
    const raw=kind==='Point'?[feature.geometry.coordinates]:feature.geometry.coordinates;
    if(!Array.isArray(raw)||(kind==='LineString'&&raw.length<2)||raw.length>500){
      throw Error('Invalid geometry length');
    }
    const coords=raw.map(pair=>{
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isFinite)){
        throw Error('Invalid draft coordinate');
      }
      const projected=toMeters(pair[0],pair[1]);
      if(regionPoint&&Math.hypot(projected[0]-regionPoint[0],projected[1]-regionPoint[1])>radiusMeters){
        throw Error('Draft is outside the Rheinfels pilot area');
      }
      return [...pair];
    });
    const props=feature.properties||{};
    if(typeof props!=='object'||Array.isArray(props))throw Error('Invalid draft attributes');
    const name=String(props.name||'Unnamed draft').slice(0,120);
    const surface=String(props.surface||'unknown').slice(0,80);
    const gradient=props.gradient_pct===null||props.gradient_pct===undefined||props.gradient_pct===''
      ?null:Number(props.gradient_pct);
    const width=props.width_m===null||props.width_m===undefined||props.width_m===''
      ?null:Number(props.width_m);
    if(gradient!==null&&(!Number.isFinite(gradient)||Math.abs(gradient)>100))throw Error('Invalid gradient');
    if(width!==null&&(!Number.isFinite(width)||width<=0||width>100))throw Error('Invalid width');
    return {
      type:'Feature',
      id:String(feature.id||'draft-'+(index+1)).slice(0,100),
      geometry:{type:kind,coordinates:kind==='Point'?coords[0]:coords},
      properties:{
        name, surface, gradient_pct:gradient,width_m:width,
        plan_reference:String(props.plan_reference||'DLA_GOA_3_LP_01').slice(0,100),
        design_entry_id:String(props.design_entry_id||'custom').slice(0,90),
        notes:String(props.notes||'').slice(0,500),
        verification:'unverified_plan_digitization',
        accessibility:'unknown',
        provenance:'Local manual digitization of supplied design plan',
      },
    };
  });
  return {type:'FeatureCollection',features};
}
