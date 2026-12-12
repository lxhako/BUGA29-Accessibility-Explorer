import type {CadFeature} from './cad';
import type {Network} from './routing';
import type {Coordinate} from './visitor';
import {localXY} from './wheelchair.ts';
// Spatial index of raw CAD geometry, not grouped map markers. All evidence is unverified.
type Segment={a:Coordinate;b:Coordinate;category:string};
const origin:Coordinate=[7.7046,50.1543],cell=12;
const key=(x:number,y:number)=>x+':'+y;
const cross=(a:Coordinate,b:Coordinate,c:Coordinate)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function intersects(a:Coordinate,b:Coordinate,c:Coordinate,d:Coordinate){
 // Proper crossings only; touching a wall endpoint may be a doorway.
 return cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8;
}
function distance(p:Coordinate,a:Coordinate,b:Coordinate){
 const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
 const t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
}
function cells(a:Coordinate,b:Coordinate,pad:number,fn:(k:string)=>void){
 const x0=Math.floor((Math.min(a[0],b[0])-pad)/cell),x1=Math.floor((Math.max(a[0],b[0])+pad)/cell),y0=Math.floor((Math.min(a[1],b[1])-pad)/cell),y1=Math.floor((Math.max(a[1],b[1])+pad)/cell);
 if((x1-x0+1)*(y1-y0+1)>10000)return;
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)fn(key(x,y));
}
export function enrichCadNetwork(network:Network,features:CadFeature[]):Network{
 if(!features.length)return network;
 const index=new Map<string,Segment[]>();
 for(const f of features){
  const p=f.properties;if(p.annotation!==null||p.groupCount||/verdeckte kanten/i.test(p.layer)||!['stairs','kerbs','structures'].includes(p.category))continue;
  const coords=f.geometry.type==='Point'?[f.geometry.coordinates,f.geometry.coordinates]:f.geometry.coordinates;
  for(let i=1;i<coords.length;i++){
   const a=localXY(coords[i-1],origin),b=localXY(coords[i],origin),s={a,b,category:p.category};
   cells(a,b,0,k=>{const list=index.get(k)??[];list.push(s);index.set(k,list);});
  }
 }
 const nodes=new Map(network.nodes.map(n=>[n.id,n.point])),ways:Network['ways']=[];
 for(const w of network.ways)for(let j=1;j<w.nodes.length;j++){
  const u=w.nodes[j-1],v=w.nodes[j],pa=nodes.get(u),pb=nodes.get(v);if(!pa||!pb)continue;
  const a=localXY(pa,origin),b=localXY(pb,origin),tags={...w.tags},seen=new Set<Segment>();
  cells(a,b,2,k=>{for(const s of index.get(k)??[])seen.add(s);});
  for(const s of seen){
   const crossing=intersects(a,b,s.a,s.b);
   const near=Math.min(distance(s.a,a,b),distance(s.b,a,b),distance(a,s.a,s.b),distance(b,s.a,s.b))<=2;
   if(s.category==='stairs'&&(crossing||near))tags['buga:cad_stairs']='yes';
   if(s.category==='kerbs'&&(crossing||near))tags['buga:cad_kerbs']='yes';
   if(s.category==='structures'&&crossing)tags['buga:cad_wall']='yes';
  }
  ways.push({id:ways.length+1,nodes:[u,v],tags});
 }
 return {...network,ways,cadEvidence:true};
}
