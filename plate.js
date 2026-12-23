// Plate renderer + 3D view
(function(){
const D=G.D;
const P={};
P.layout=function(F,q,phi){
  let sx=0,sy=0,c=0;
  for(let H=-120;H<=120;H+=15){ if(!G.hourLit(F,phi,H))continue; const d=G.hourDir(F,q,phi,H); if(d){sx+=d[0];sy+=d[1];c++} }
  if(!c) return {ox:0,oy:0};
  const l=Math.hypot(sx,sy)/c; // 0 when spread symmetric
  let ox=0,oy=0; if(l>0.12){ox=-0.62*sx/c/l*Math.min(1,l*1.6);oy=-0.62*sy/c/l*Math.min(1,l*1.6)}
  return {ox:Math.max(-.7,Math.min(.7,ox)),oy:Math.max(-.7,Math.min(.7,oy))};
};
P.rayEnd=function(lay,d,max){ // distance from origin to square boundary [-1,1]
  let t=1e9;
  if(d[0]>1e-9)t=Math.min(t,(1-lay.ox)/d[0]);else if(d[0]<-1e-9)t=Math.min(t,(-1-lay.ox)/d[0]);
  if(d[1]>1e-9)t=Math.min(t,(1-lay.oy)/d[1]);else if(d[1]<-1e-9)t=Math.min(t,(-1-lay.oy)/d[1]);
  return max?Math.min(t,max):t;
};
// opts: F,q,phi,L, lines:[{H,label,col,w,dash}], dec:[{d,col}], marks, shadow:{dir,tip}, extra(ctx,tr)
P.draw=function(cv,o){
  const W=cv.clientWidth||520;const dpr=Math.min(2,window.devicePixelRatio||1);
  const Hh=o.h||W; if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);cv.style.height=Hh+'px'}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,Hh);
  const side=Math.min(W,Hh)-24,sc=side/2,cx=W/2,cy=Hh/2;
  const lay=o.lay||P.layout(o.F,o.q,o.phi);
  const T=(x,y)=>[cx+(lay.ox+x)*sc,cy-(lay.oy+y)*sc];
  const O=T(0,0);
  // plate
  ctx.save();
  const g=ctx.createLinearGradient(cx-sc,cy-sc,cx+sc,cy+sc);g.addColorStop(0,'#efe3c4');g.addColorStop(1,'#dccfa8');
  ctx.fillStyle=g;ctx.strokeStyle='#6b5530';ctx.lineWidth=3;
  const r=8;ctx.beginPath();ctx.roundRect?ctx.roundRect(cx-sc,cy-sc,side,side,r):ctx.rect(cx-sc,cy-sc,side,side);ctx.fill();ctx.stroke();
  ctx.clip();
  const L=o.L||0.5;
  // declination curves
  if(o.dec){for(const dc of o.dec){
    ctx.strokeStyle=dc.col||'#8a6a2a';ctx.lineWidth=dc.w||1.3;ctx.setLineDash(dc.dash||[]);ctx.beginPath();let pen=false;
    for(let H=-180;H<=180;H+=1){
      const s=G.sunVec(o.phi,H,dc.d);let p=null;
      if(s[2]>0.01){const t=G.tip(o.F.n,o.q,s,L);if(t){const q2=G.to2(o.F,t);if(Math.abs(q2[0])<6&&Math.abs(q2[1])<6)p=q2}}
      if(p){const [x,y]=T(p[0],p[1]);if(!pen){ctx.moveTo(x,y);pen=true}else ctx.lineTo(x,y)}else pen=false;
    }
    ctx.stroke();ctx.setLineDash([]);
    if(dc.label){ // label at noon-ish point
      for(const H of [0,15,-15,30,-30,45,-45]){const s=G.sunVec(o.phi,H,dc.d);if(s[2]<=0.01)continue;const t=G.tip(o.F.n,o.q,s,L);if(!t)continue;const p=G.to2(o.F,t);const [x,y]=T(p[0],p[1]);if(Math.abs(x-cx)<sc-20&&Math.abs(y-cy)<sc-12){ctx.fillStyle='#6b5124';ctx.font='11px Georgia';ctx.fillText(dc.label,x+4,y-4);break}}
    }
  }}
  // analemma / extra curves
  if(o.curves){for(const cu of o.curves){ctx.strokeStyle=cu.col;ctx.lineWidth=cu.w||1.6;ctx.beginPath();let pen=false;
    for(const p of cu.pts){if(!p){pen=false;continue}const [x,y]=T(p[0],p[1]);if(!pen){ctx.moveTo(x,y);pen=true}else ctx.lineTo(x,y)}ctx.stroke()}}
  // hour lines
  const lab=[];
  if(o.lines){for(const ln of o.lines){
    const d=G.hourDir(o.F,o.q,o.phi,ln.H);if(!d)continue;
    const dd=ln.dir||d;
    const t=P.rayEnd(lay,dd);const e=T(dd[0]*t,dd[1]*t);
    ctx.strokeStyle=ln.col||'#3b2d14';ctx.lineWidth=ln.w||1.6;ctx.setLineDash(ln.dash||[]);
    ctx.beginPath();ctx.moveTo(O[0],O[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();ctx.setLineDash([]);
    if(ln.label!=null){const k=0.93;lab.push([O[0]+(e[0]-O[0])*k,O[1]+(e[1]-O[1])*k,ln.label,ln.col||'#3b2d14']);}
  }}
  // free-drawn rays (scribed)
  if(o.rays){for(const ry of o.rays){const t=P.rayEnd(lay,ry.dir);const e=T(ry.dir[0]*t,ry.dir[1]*t);
    ctx.strokeStyle=ry.col||'#a02a18';ctx.lineWidth=ry.w||2;ctx.setLineDash(ry.dash||[]);ctx.beginPath();ctx.moveTo(O[0],O[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();ctx.setLineDash([]);
    if(ry.label!=null)lab.push([O[0]+(e[0]-O[0])*0.9,O[1]+(e[1]-O[1])*0.9,ry.label,ry.col||'#a02a18'])}}
  ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [x,y,t,c] of lab){ctx.fillStyle='rgba(232,220,188,.85)';ctx.fillRect(x-11,y-8,22,16);ctx.fillStyle=c;ctx.fillText(t,x,y)}
  // shadow of the style
  if(o.shadow&&o.shadow.tip){
    const tp=o.shadow.tip;const dl=Math.hypot(tp[0],tp[1]);
    if(dl>1e-6){const dir=[tp[0]/dl,tp[1]/dl];const t=Math.min(P.rayEnd(lay,dir),dl*1.001);
      ctx.strokeStyle='rgba(20,30,60,.55)';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(O[0],O[1]);ctx.lineTo(...T(dir[0]*dl,dir[1]*dl));ctx.stroke();ctx.lineCap='butt';
      ctx.strokeStyle='rgba(10,10,40,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(O[0],O[1]);ctx.lineTo(...T(dir[0]*dl,dir[1]*dl));ctx.stroke();
      const e=T(tp[0],tp[1]);ctx.fillStyle='#142050';ctx.beginPath();ctx.arc(e[0],e[1],4,0,7);ctx.fill();
    }
  }
  // style foot
  ctx.fillStyle='#b8862a';ctx.strokeStyle='#4a3510';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(O[0],O[1],5,0,7);ctx.fill();ctx.stroke();
  if(o.extra)o.extra(ctx,T,sc);
  ctx.restore();
  return {T,lay,sc,O,cx,cy,Hh,W,inv:(px,py)=>[(px-cx)/sc-lay.ox,-(py-cy)/sc-lay.oy]};
};
// ---------- 3D scene ----------
P.scene=function(cv,o){
  const W=cv.clientWidth||320,Hh=o.h||260,dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);cv.style.height=Hh+'px'}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,Hh);
  const az=o.az*D,el=o.el*D;
  const c=[Math.sin(az)*Math.cos(el),Math.cos(az)*Math.cos(el),Math.sin(el)];
  const right=[-Math.cos(az),Math.sin(az),0];
  const up=G.cross(c,right);
  const S=Math.min(W,Hh)*0.3;
  const pr=p=>[W/2+G.dot(p,right)*S,Hh*0.56-(G.dot(p,up)-0.25)*S];
  // sky
  const sky=ctx.createLinearGradient(0,0,0,Hh);sky.addColorStop(0,o.night?'#0b1020':'#2c4a6e');sky.addColorStop(1,o.night?'#10131a':'#8aa8c0');ctx.fillStyle=sky;ctx.fillRect(0,0,W,Hh);
  // ground disc
  ctx.fillStyle='#4b5a36';ctx.beginPath();for(let k=0;k<=72;k++){const a=k*5*D;const p=pr([Math.sin(a)*1.7,Math.cos(a)*1.7,0]);k?ctx.lineTo(...p):ctx.moveTo(...p)}ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.2)';ctx.stroke();
  ctx.fillStyle='#e8e0c0';ctx.font='bold 12px Georgia';ctx.textAlign='center';
  for(const [t,a] of [['N',0],['E',90],['S',180],['W',270]]){const p=pr([Math.sin(a*D)*1.85,Math.cos(a*D)*1.85,0]);ctx.fillText(t,p[0],p[1]+4)}
  const n=o.F.n,u=o.F.u,v=o.F.v,k=0.6;
  const pc=[0,0,o.zc||0];
  const pt=(x,y)=>[pc[0]+(u[0]*x+v[0]*y)*k,pc[1]+(u[1]*x+v[1]*y)*k,pc[2]+(u[2]*x+v[2]*y)*k];
  // post
  const bot=pt(0,-1);if(bot[2]>0.02){ctx.strokeStyle='#3a2f1c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(...pr(pt(0,-1)));ctx.lineTo(...pr([bot[0],bot[1],0]));ctx.stroke()}
  // sun-ray + shadow drawn after plate if plate toward camera; simple painter's order: plate first
  const corners=[pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)].map(pr);
  const front=G.dot(n,c)>0;
  ctx.fillStyle=front?'#e2d5b0':'#8c7f5a';ctx.strokeStyle='#4a3510';ctx.lineWidth=2;ctx.beginPath();corners.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill();ctx.stroke();
  const lay=o.lay;const Ow=pt(lay.ox,lay.oy); // origin position relative to centre: origin at plate coord (-ox,-oy) from centre
  // plate coords: centre at (0,0) holds layout offset: origin sits at (-ox,-oy)
  const Opos=pt(lay.ox,lay.oy);
  // hour lines (faint)
  if(o.hours){ctx.strokeStyle='rgba(60,45,20,.6)';ctx.lineWidth=1;for(const d of o.hours){const t=P.rayEnd(lay,d);const e=pt(lay.ox+d[0]*t,lay.oy+d[1]*t);ctx.beginPath();ctx.moveTo(...pr(Opos));ctx.lineTo(...pr(e));ctx.stroke()}}
  const sty=o.q,Lw=(o.L||0.5)*k;
  const tipW=[Opos[0]+sty[0]*Lw,Opos[1]+sty[1]*Lw,Opos[2]+sty[2]*Lw];
  // shadow on plate
  if(o.shadow){const sp=pt(lay.ox+o.shadow[0],lay.oy+o.shadow[1]);ctx.strokeStyle='rgba(0,0,30,.7)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(...pr(Opos));ctx.lineTo(...pr(sp));ctx.stroke();
    ctx.setLineDash([4,3]);ctx.strokeStyle='#ffcf4a';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(...pr(tipW));ctx.lineTo(...pr(sp));ctx.stroke();ctx.setLineDash([])}
  // style
  ctx.strokeStyle='#b8862a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(...pr(Opos));ctx.lineTo(...pr(tipW));ctx.stroke();
  // polar axis extension
  ctx.setLineDash([2,5]);ctx.strokeStyle='rgba(255,230,160,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...pr(tipW));ctx.lineTo(...pr([tipW[0]+sty[0]*1.6,tipW[1]+sty[1]*1.6,tipW[2]+sty[2]*1.6]));ctx.stroke();ctx.setLineDash([]);
  // sun
  if(o.sun&&o.sun[2]>-0.05){const sp=[tipW[0]+o.sun[0]*2.6,tipW[1]+o.sun[1]*2.6,tipW[2]+o.sun[2]*2.6];const p=pr(sp);
    ctx.strokeStyle='rgba(255,220,100,.7)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(...pr(tipW));ctx.lineTo(...p);ctx.stroke();
    ctx.fillStyle='#ffd24a';ctx.beginPath();ctx.arc(p[0],p[1],9,0,7);ctx.fill();ctx.fillStyle='rgba(255,210,70,.25)';ctx.beginPath();ctx.arc(p[0],p[1],15,0,7);ctx.fill()}
  return pr;
};
window.P=P;
})();
