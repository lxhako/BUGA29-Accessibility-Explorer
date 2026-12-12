import type {CadFeature} from './cad';
export function rawGradient(f:CadFeature){
 const p=f.properties;
 if(f.geometry.type!=='LineString'||p.groupCount||p.zBasis!=='raw_cad_z_datum_unverified'||p.zStart==null||p.zEnd==null||p.lengthM==null||p.lengthM<0.5)return null;
 const rise=p.zEnd-p.zStart,percent=100*rise/p.lengthM;
 return Number.isFinite(percent)?{rise,percent,degrees:Math.atan(percent/100)*180/Math.PI}:null;
}
export function elevationSummary(features:CadFeature[]){
 let min=Infinity,max=-Infinity,count=0,annotations=0;
 for(const f of features){const p=f.properties;if(p.category==='elevation'&&p.annotation!==null)annotations++;
 if(p.zBasis==='raw_cad_z_datum_unverified'&&p.zMin!=null&&p.zMax!=null&&p.zMin<=p.zMax){min=Math.min(min,p.zMin);max=Math.max(max,p.zMax);count++;}}
 return {count,annotations,min:count?min:null,max:count?max:null};
}
