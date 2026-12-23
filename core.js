// Gnomon core: sundial geometry on arbitrary planes. Coordinates ENU: x east, y north, z up.
(function(root){
const D=Math.PI/180;
const G={};
G.D=D;
G.obliq=23.44;
// day of year N (1..365) -> declination degrees
G.decl=function(N){
  const B=(360/365.24)*(N-2)*D, L=(360/365.24)*(N+10)*D+ (1.914*D)*Math.sin(B);
  return Math.asin(Math.sin(-G.obliq*D)*Math.cos(L))/D;
};
// equation of time in minutes (apparent - mean)
G.eot=function(N){
  const B=(360/365)*(N-81)*D;
  return 9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
};
G.sunVec=function(phi,H,dl){ // H, dl in degrees; phi in degrees
  const h=H*D,d=dl*D,p=phi*D;
  return [-Math.cos(d)*Math.sin(h),
          Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.cos(h)*Math.sin(p),
          Math.sin(d)*Math.sin(p)+Math.cos(d)*Math.cos(h)*Math.cos(p)];
};
G.equVec=function(phi,H){return G.sunVec(phi,H,0)};
G.pole=function(phi){return [0,Math.cos(phi*D),Math.sin(phi*D)]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]};
const sc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
G.dot=dot;G.cross=cross;G.norm=norm;G.sc=sc;G.sub=sub;
// plane: inclination i from horizontal (deg), a = azimuth (deg from north) toward which the normal leans
G.normal=function(i,a){const s=Math.sin(i*D);return [s*Math.sin(a*D),s*Math.cos(a*D),Math.cos(i*D)]};
// in-plane axes seen from the front: u right, v up
G.frame=function(n,northUp){
  let v=[0,0,1];
  if(Math.abs(n[2])>0.9995) v=northUp||[0,1,0];
  else { v=sub(v,sc(n,n[2])); v=norm(v); }
  const u=norm(cross(v,n));
  return {u,v,n};
};
// style direction: the polar axis pointing off the plate
G.styleDir=function(n,phi){
  const p=G.pole(phi), k=dot(p,n);
  if(Math.abs(k)<0.03) return null;
  return k>0?p:sc(p,-1);
};
// shadow of the style tip (length L) cast by sun direction s onto plane through origin
G.tip=function(n,q,s,L){
  const ns=dot(n,s); if(ns<=0.002) return null;
  const k=dot(q,n)*L/ns;
  return sub(sc(q,L),sc(s,k));
};
G.to2=function(F,w){return [dot(w,F.u),dot(w,F.v)]};
// hour line direction (2D) for hour angle H: shadow of the style; unit
G.hourDir=function(F,q,phi,H){
  const e=G.equVec(phi,H);
  const w=sub(sc(q,dot(F.n,e)),sc(e,dot(q,F.n)));
  const l=Math.hypot(w[0],w[1],w[2]); if(l<1e-6) return null;
  return G.to2(F,sc(w,1/l));
};
// can the hour line ever be lit (some declination puts sun in front of plane and above horizon)?
G.hourLit=function(F,phi,H){
  for(let d=-G.obliq;d<=G.obliq+1e-9;d+=4.69){
    const s=G.sunVec(phi,H,d);
    if(s[2]>0.0 && dot(F.n,s)>0.0) return true;
  }
  return false;
};
// angle of 2D vector, degrees, measured clockwise from up (v)
G.ang=function(p){return Math.atan2(p[0],p[1])/D};
G.angDiff=function(a,b){let d=a-b;while(d>180)d-=360;while(d<-180)d+=360;return d};
// apparent solar hour (0-24, 12 = noon) from direction of shadow on plane
G.readDial=function(F,q,phi,dir){
  const target=G.ang(dir);
  let best=null,bd=1e9;
  for(let H=-180;H<=180;H+=0.25){
    const d=G.hourDir(F,q,phi,H); if(!d) continue;
    const e=Math.abs(G.angDiff(G.ang(d),target));
    if(e<bd){bd=e;best=H}
  }
  // refine
  let lo=best-0.25,hi=best+0.25;
  for(let k=0;k<30;k++){
    const m1=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;
    const e1=Math.abs(G.angDiff(G.ang(G.hourDir(F,q,phi,m1)),target));
    const e2=Math.abs(G.angDiff(G.ang(G.hourDir(F,q,phi,m2)),target));
    if(e1<e2)hi=m2;else lo=m1;
  }
  const H=(lo+hi)/2;
  return {H,hour:12+H/15,err:bd};
};
G.fmtHour=function(h,secs){
  h=((h%24)+24)%24;let m=Math.round(h*60);let hh=Math.floor(m/60)%24,mm=m%60;
  return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
};
// clock <-> apparent. clockH = zone-clock hours. lon east deg. zone hours (offset from UTC incl DST)
G.corr=function(N,lon,zone){ // minutes to ADD to clock time to get apparent solar time
  return (lon-15*zone)*4 + G.eot(N);
};
G.apparent=function(clockH,N,lon,zone){return clockH+G.corr(N,lon,zone)/60};
G.clock=function(appH,N,lon,zone){return appH-G.corr(N,lon,zone)/60};
G.altaz=function(s){
  return {alt:Math.asin(s[2])/D, az:((Math.atan2(s[0],s[1])/D)+360)%360};
};
G.dayName=function(N){
  const ml=[31,28,31,30,31,30,31,31,30,31,30,31],mn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let m=0;N=Math.round(N);while(m<11&&N>ml[m]){N-=ml[m];m++}
  return N+' '+mn[m];
};
G.dayNum=function(m,d){const ml=[31,28,31,30,31,30,31,31,30,31,30,31];let n=d;for(let i=0;i<m;i++)n+=ml[i];return n};
// rotation of plate: tilt theta about plate east axis, then yaw alpha (clockwise from above), roll rho about plate north axis
G.plateRot=function(theta,alpha,rho){
  const t=theta*D,a=alpha*D,r=rho*D;
  const Rx=[[1,0,0],[0,Math.cos(t),-Math.sin(t)],[0,Math.sin(t),Math.cos(t)]];
  const Ry=[[Math.cos(r),0,Math.sin(r)],[0,1,0],[-Math.sin(r),0,Math.cos(r)]];
  // yaw clockwise seen from above: north->east
  const Rz=[[Math.cos(a),Math.sin(a),0],[-Math.sin(a),Math.cos(a),0],[0,0,1]];
  const mul=(A,B)=>A.map((row,i)=>[0,1,2].map(j=>row[0]*B[0][j]+row[1]*B[1][j]+row[2]*B[2][j]));
  return mul(Rz,mul(Rx,Ry));
};
G.mv=(M,v)=>[M[0][0]*v[0]+M[0][1]*v[1]+M[0][2]*v[2],M[1][0]*v[0]+M[1][1]*v[1]+M[1][2]*v[2],M[2][0]*v[0]+M[2][1]*v[1]+M[2][2]*v[2]];
G.mtv=(M,v)=>[M[0][0]*v[0]+M[1][0]*v[1]+M[2][0]*v[2],M[0][1]*v[0]+M[1][1]*v[1]+M[2][1]*v[2],M[0][2]*v[0]+M[1][2]*v[1]+M[2][2]*v[2]];
// seeded rng
G.rng=function(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}};
if(typeof module!=='undefined')module.exports=G;else root.G=G;
})(this);
