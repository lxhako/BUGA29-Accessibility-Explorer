import type {CadFeature} from './cad';
export type Vertex=[number,number,number];
export function surveyedVertices(f:CadFeature):Vertex[] {
 const p=f.properties,z=p.zValues;
 if(p.groupCount||p.annotation!==null||p.zBasis!=='raw_cad_z_datum_unverified'||!z)return [];
 const points=f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.coordinates;
 if(points.length!==z.length||z.some(v=>!Number.isFinite(v))||z.every(v=>Math.abs(v)<1e-8))return [];
 return points.map((xy,i)=>[xy[0],xy[1],z[i]]);
}
export function localVertices(vertices:Vertex[],origin:Vertex):Vertex[]{
 const scale=111195*Math.cos(origin[1]*Math.PI/180);
 return vertices.map(([x,y,z])=>[(x-origin[0])*scale,(y-origin[1])*111195,z-origin[2]]);
}
export function profile(f:CadFeature){
 const vertices=surveyedVertices(f);if(vertices.length<2)return [];
 const local=localVertices(vertices,vertices[0]);let distance=0;
 return local.map((p,i)=>{if(i)distance+=Math.hypot(p[0]-local[i-1][0],p[1]-local[i-1][1]);return {distance,z:vertices[i][2]};});
}
export function heightColor(z:number,min:number,max:number){
 const t=max>min?Math.max(0,Math.min(1,(z-min)/(max-min))):.5;
 return 'hsl('+Math.round(225-205*t)+' 80% 54%)';
}

export type AnnotationKind='ground'|'stairs'|'railings'|'opening'|'underground'|'other';
export function annotationHeight(f:CadFeature):{kind:AnnotationKind;value:number;vertex:Vertex}|null{
 if(f.geometry.type!=='Point'||f.properties.groupCount)return null;
 const text=f.properties.annotation?.trim()??'';
 const match=/^(G-Pt|T-Pt|Rail-Pt|O-Pt|Pt-Unterirdisch|Pt)_([+-]?\d+(?:[.,]\d+)?)$/i.exec(text);
 if(!match)return null;
 const value=Number(match[2].replace(',','.'));
 if(!Number.isFinite(value)||Math.abs(value)>10000)return null;
 const kinds:Record<string,AnnotationKind>={'g-pt':'ground','t-pt':'stairs','rail-pt':'railings','o-pt':'opening','pt-unterirdisch':'underground','pt':'other'};
 return {kind:kinds[match[1].toLowerCase()],value,vertex:[f.geometry.coordinates[0],f.geometry.coordinates[1],value]};
}
