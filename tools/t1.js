const G=require('../core.js');let ok=true;const chk=(n,c,x)=>{if(!c){ok=false;console.log('FAIL',n,x)}};
// horizontal dial lat 52: tan th = sin(phi) tan H
const phi=52,n=[0,0,1],F=G.frame(n),q=G.styleDir(n,phi);
for(const H of [15,30,45,60,-30]){const d=G.hourDir(F,q,phi,H);const th=G.ang(d);
  // shadow lies on the side opposite the sun: afternoon (H>0) shadow points east of north? -> angle>0 east
  const exp=Math.atan(Math.sin(phi*G.D)*Math.tan(H*G.D))/G.D;
  chk('horiz '+H,Math.abs(G.angDiff(th,exp))<1e-6,[th,exp]);}
// vertical south wall lat 52: tan th = cos(phi) tan H, noon line points down
{const n=G.normal(90,180),F=G.frame(n),q=G.styleDir(n,phi);
 const d0=G.hourDir(F,q,phi,0);chk('noon down',d0[1]<-0.99,d0);
 const d=G.hourDir(F,q,phi,30);const exp=Math.atan(Math.cos(phi*G.D)*Math.tan(30*G.D))/G.D;
 chk('vert30',Math.abs(Math.abs(G.angDiff(G.ang(d),180))-exp)<1e-6,[G.ang(d),exp]);}
// readDial roundtrip incl. decliner
{const n=G.normal(90,150),F=G.frame(n),q=G.styleDir(n,phi);
 for(const H of [-40,-10,20,50]){const s=G.sunVec(phi,H,12);const t=G.tip(n,q,s,1);if(!t)continue;
  const r=G.readDial(F,q,phi,G.to2(F,t));chk('read '+H,Math.abs(r.H-H)<0.01,[H,r.H]);}}
// southern hemisphere, north wall
{const phi=-34,n=G.normal(90,0),F=G.frame(n),q=G.styleDir(n,phi);
 for(const H of [-40,0,35]){const s=G.sunVec(phi,H,-10);const t=G.tip(n,q,s,1);if(!t){console.log('dark',H);continue}
  const r=G.readDial(F,q,phi,G.to2(F,t));chk('south '+H,Math.abs(r.H-H)<0.01,[H,r.H]);}}
// eot/decl sanity
chk('solstice',Math.abs(G.decl(172)-23.44)<0.3,G.decl(172));chk('eot nov',G.eot(307)>15&&G.eot(307)<17,G.eot(307));
chk('eot feb',G.eot(43)<-13&&G.eot(43)>-15,G.eot(43));
console.log(ok?'ALL OK':'FAILURES');
