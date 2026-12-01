// Experimental local affine registration of a PDF overview. Never a survey.
const RAD=Math.PI/180;
const R=6371000;
const finite=Number.isFinite;
export function registerPlan(width,height,pairs,markers=[]){
  if(!finite(width)||!finite(height)||width<=0||height<=0||pairs.length!==4)throw Error('Four reference pairs are required.');
  const p=pairs.map(v=>({x:Number(v.x)/width,y:Number(v.y)/height,lat:Number(v.lat),lon:Number(v.lon)}));
  for(const a of p){
    if(![a.x,a.y,a.lat,a.lon].every(finite)||a.x<0||a.x>1||a.y<0||a.y>1||Math.abs(a.lat-50.1543)>.012||Math.abs(a.lon-7.7046)>.018)throw Error('Control points must lie on the overview and in the local Rheinfels area.');
  }
  for(let i=0;i<4;i++)for(let j=0;j<i;j++){
    if(Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)<.03)throw Error('Choose four well-separated points on the drawing.');
  }
  const [a,b,c,h]=p, cos=Math.cos(a.lat*RAD);
  const local=q=>[(q.lon-a.lon)*RAD*R*cos,(q.lat-a.lat)*RAD*R];
  const geographic=(x,y)=>[a.lon+x/(RAD*R*cos),a.lat+y/(RAD*R)];
  const u=[b.x-a.x,b.y-a.y],v=[c.x-a.x,c.y-a.y];
  const det=u[0]*v[1]-u[1]*v[0];
  if(Math.abs(det)<.01)throw Error('The first three points are too close to a straight line.');
  const B=local(b),C=local(c);
  const coeff=[0,1].map(i=>[(B[i]*v[1]-C[i]*u[1])/det,(u[0]*C[i]-v[0]*B[i])/det]);
  function transform(x,y){
    return coeff.map(k=>k[0]*(x-a.x)+k[1]*(y-a.y));
  }
  const hx=transform(h.x,h.y),actual=local(h);
  const error=Math.hypot(hx[0]-actual[0],hx[1]-actual[1]);
  const corners=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>geographic(...transform(x,y)));
  const lengths=coeff.map(k=>Math.hypot(...k));
  if(lengths.some(v=>!finite(v))||Math.abs(coeff[0][0]*coeff[1][1]-coeff[0][1]*coeff[1][0])<100||
     corners.some(q=>Math.abs(q[1]-50.1543)>.012||Math.abs(q[0]-7.7046)>.018))throw Error('The computed transformation is implausible for the castle.');
  return {version:1,source:'Rheinfels audit overview',verification:'unverified_draft_alignment',
    check_error_m:error,preview_allowed:error<=10,corners,
    markers:markers.map(m=>({id:m.id,kind:m.kind,note:m.note,coordinates:geographic(...transform(m.x/width,m.y/height))}))};
}
