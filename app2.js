(function(){
const A=window.__app,{h,$,slider,store,stars}=A;const D=G.D;
const decl=G.decl;
// ===================== SET UP =====================
const SETUP=[
 {name:'Point it north',phi:52,phi0:52,N:120,mag:0,en:{yaw:1,tilt:0,roll:0},start:{yaw:37,tilt:0,roll:0},note:'A garden dial made for 52°N, standing at 52°N on a perfectly level slab. All it needs is to be turned so its noon line points true north. The compass here reads true bearings.'},
 {name:'Magnetic north lies',phi:52,phi0:52,N:200,mag:-9,en:{yaw:1,tilt:0,roll:0},start:{yaw:20,tilt:0,roll:0},note:'Same dial, but the compass needle points to magnetic north, which here is 9° west of true north. The compass reads magnetic bearings: you will have to allow for the difference.'},
 {name:'From Seville to Aberdeen',phi:57,phi0:37,N:150,mag:0,en:{yaw:1,tilt:1,roll:0},start:{yaw:-20,tilt:0,roll:0},note:'A dial bought in Seville, made for 37°N, set up at 57°N. Its style no longer points at the pole. Tilt the plate about its east–west axis until it does. Use the sun to check yourself.'},
 {name:'A slope and a wobble',phi:46,phi0:46,N:90,mag:3,en:{yaw:1,tilt:1,roll:1},start:{yaw:12,tilt:3,roll:-8},note:'A dial for 46°N on a stone that leans 8° towards the west and 3° down at the north edge. Magnetic declination 3° east. Compare the shadow with the hour lines and trim the plate.'},
 {name:'Wrong dial, wrong slope',phi:56,phi0:30,N:240,mag:12,en:{yaw:1,tilt:1,roll:1},start:{yaw:-60,tilt:0,roll:5},note:'A dial made for 30°N (Cairo), at 56°N (Moscow-ish: but 12° east of north on the compass). Everything is wrong at once.'}
];
function Setup(root){
  let lvIdx=store.get('setup_lv',0);const best=store.get('setup_best',{});
  let LV,st,t=13,F0,q0,n0,lay,res;
  const cv=h('canvas',{class:'cv'});const sc3=h('canvas',{class:'cv'});
  const lvs=h('div',{class:'lvs'}),title=h('div',{class:'box'}),ctl=h('div',{class:'box'}),inf=h('div',{class:'box'}),out=h('div',{class:'box'});
  const side=h('div',{class:'side'},title,ctl,inf,sc3,out);
  root.append(h('div',{class:'row'},h('div',{class:'left'},lvs,cv),side));
  let az=200,el=28,dragging=null;
  sc3.addEventListener('pointerdown',e=>{dragging=[e.clientX,e.clientY,az,el];sc3.setPointerCapture(e.pointerId)});
  sc3.addEventListener('pointermove',e=>{if(!dragging)return;az=dragging[2]-(e.clientX-dragging[0])*0.6;el=Math.max(2,Math.min(88,dragging[3]+(e.clientY-dragging[1])*0.4));draw()});
  sc3.addEventListener('pointerup',()=>dragging=null);
  let ySl,tiSl,rSl,tSl;
  function setLevel(i){
    lvIdx=i;store.set('setup_lv',i);LV=SETUP[i];st={yaw:LV.start.yaw,tilt:LV.start.tilt,roll:LV.start.roll};t=11.5;out.innerHTML='';
    n0=[0,0,1];F0=G.frame(n0);q0=G.styleDir(n0,LV.phi0);lay=P.layout(F0,q0,LV.phi0);
    lvs.innerHTML='';SETUP.forEach((l,k)=>lvs.append(h('button',{class:k===i?'on':'',onclick:()=>setLevel(k)},h('small',null,best[k]?stars(best[k]):''),k+1)));
    title.innerHTML='';title.append(h('h2',null,`${i+1}. ${LV.name}`),h('p',{class:'small'},LV.note),h('p',{class:'small'},`Site ${LV.phi}°N · dial made for ${LV.phi0}°N · ${G.dayName(LV.N)}`));
    ctl.innerHTML='';ctl.append(h('h3',null,'Adjust the plate'));
    ySl=slider('Compass: noon line points to',0,359,0.5,compassOf(st.yaw),v=>v.toFixed(1)+'°',v=>{st.yaw=v+LV.mag;if(st.yaw>180)st.yaw-=360;draw()});
    tiSl=slider('Tilt: north edge up (+) / down (−)',-45,45,0.1,st.tilt,v=>(v>=0?'+':'')+v.toFixed(1)+'°',v=>{st.tilt=v;draw()});
    rSl=slider('Roll: east edge up (+) / down (−)',-20,20,0.1,st.roll,v=>(v>=0?'+':'')+v.toFixed(1)+'°',v=>{st.roll=v;draw()});
    ySl.dis(!LV.en.yaw);tiSl.dis(!LV.en.tilt);rSl.dis(!LV.en.roll);
    tSl=slider('Sun time',6,18,0.0167,t,v=>G.fmtHour(v),v=>{t=v;draw()});
    ctl.append(ySl,tiSl,rSl,tSl,h('div',{class:'tools'},h('button',{class:'btn pri',onclick:test},'Test across the year'),h('button',{class:'btn',onclick:()=>setLevel(lvIdx)},'Reset')));
    draw();
  }
  const compassOf=yaw=>((yaw-LV.mag)%360+360)%360;
  function geom(){const Rm=G.plateRot(st.tilt,st.yaw,st.roll);return Rm}
  function sunPlate(Rm,H,d){const s=G.sunVec(LV.phi,H,d);return {s,sp:G.mtv(Rm,s)}}
  function readAt(Rm,H,d){const {s,sp}=sunPlate(Rm,H,d);if(s[2]<=0.02||sp[2]<=0.02)return null;const tp=G.tip(n0,q0,sp,0.5);const d2=G.to2(F0,tp);const r=G.readDial(F0,q0,LV.phi0,d2);return {r,d2}}
  function test(){
    const Rm=geom();let worst=0,rows=[];
    for(const N of [LV.N-90,LV.N,LV.N+90,LV.N+150]){const dd=decl(((N+364)%365)+1);let w=0,c=0;
      for(const hr of [8,10,12,14,16]){const a=readAt(Rm,(hr-12)*15,dd);if(!a)continue;let e=Math.abs(a.r.hour-hr)*60;if(e>600)e=1e3;w=Math.max(w,e);c++}
      rows.push([G.dayName(((N+364)%365)+1),w,c]);worst=Math.max(worst,w)}
    const stN=worst<4?3:worst<9?2:worst<20?1:0;
    if(stN>(best[lvIdx]||0)){best[lvIdx]=stN;store.set('setup_best',best)}
    out.innerHTML='';out.append(h('h3',null,'Test: dial vs sun, 8–16h on four dates'),h('div',{class:'stars'},stars(stN)),
      h('table',{class:'t'},...rows.map(r=>h('tr',null,h('td',{style:'text-align:left'},r[0]),h('td',{class:r[1]<4?'ok':r[1]<20?'':'bad'},r[2]?`worst ${r[1]>=999?'—':r[1].toFixed(0)+' min'}`:'no shadow')))),
      h('p',{class:'small'},stN===3?'Within 4 minutes all year round: set up properly.':'Only a plate whose style points at the celestial pole keeps time on every date.'),
      lvIdx<SETUP.length-1&&stN>0?h('button',{class:'btn',onclick:()=>setLevel(lvIdx+1)},'Next dial →'):'');
    lvs.querySelectorAll('button')[lvIdx].firstChild.textContent=stars(best[lvIdx]||0);
  }
  function draw(){
    const Rm=geom();const dN=decl(LV.N);const H=(t-12)*15;
    const {s,sp}=sunPlate(Rm,H,dN);
    const lines=[];for(let hr=6;hr<=18;hr++){lines.push({H:(hr-12)*15,label:String(hr>12?hr-12:hr),col:hr===12?'#7a1f12':'#3b2d14',w:hr===12?2.2:1.4})}
    const a=readAt(Rm,H,dN);
    const tipv=(s[2]>0.0&&sp[2]>0.0)?G.tip(n0,q0,sp,0.5):null;const d2=tipv?G.to2(F0,tipv):null;
    P.draw(cv,{F:F0,q:q0,phi:LV.phi0,L:0.5,lay,lines,shadow:d2?{tip:d2}:null,h:Math.min(cv.clientWidth||560,600)});
    // 3D
    const nW=G.mv(Rm,n0),uW=G.mv(Rm,F0.u),vW=G.mv(Rm,F0.v),qW=G.mv(Rm,q0);
    const hoursP=[];for(let hr=6;hr<=18;hr++)hoursP.push(G.hourDir(F0,q0,LV.phi0,(hr-12)*15));
    P.scene(sc3,{F:{u:uW,v:vW,n:nW},q:qW,lay,az,el,zc:0.12,hours:hoursP,shadow:d2,sun:s,L:0.5,h:230});
    const hrN=G.mv(Rm,[0,1,0]);const bearing=(Math.atan2(hrN[0],hrN[1])/D+360)%360;
    const pole=G.pole(LV.phi);const err=Math.acos(Math.max(-1,Math.min(1,G.dot(G.norm(qW),pole))))/D;
    inf.innerHTML='';inf.append(h('div',{class:'small',html:`Sun time <b>${G.fmtHour(t)}</b> · `+(a?`dial reads <b>${G.fmtHour(a.r.hour)}</b> (${a.r.hour>t?'+':'−'}${Math.abs((a.r.hour-t)*60).toFixed(0)} min)`:'no shadow on the plate')+`<br>Compass shows ${compassOf(st.yaw).toFixed(0)}° · plate: tilt ${st.tilt.toFixed(1)}°, roll ${st.roll.toFixed(1)}°`+(LV.mag?`<br>Magnetic declination ${Math.abs(LV.mag)}° ${LV.mag<0?'west':'east'} of true north.`:'')}));
    window.__setupDbg={err,bearing};
  }
  root._redraw=draw;
  window.__setup={set:(o)=>{Object.assign(st,o);ySl&&ySl.set(compassOf(st.yaw));tiSl.set(st.tilt);rSl.set(st.roll);draw()},test,setLevel,get:()=>({st,LV}),best:()=>best};
  setLevel(Math.min(lvIdx,SETUP.length-1));
}
A.Setup=Setup;A.SETUP=SETUP;

// ===================== CASTAWAY =====================
const CAST=[
 {name:'Equinox',phi:41,N:80,note:'It is the equinox, somewhere in the northern hemisphere, and you have only a stick. The map on the ground is turned at a random angle.'},
 {name:'Midsummer',phi:55,N:172,note:'Long days. The sun is high at noon; the shadows are short and curved.'},
 {name:'Down under',phi:-33.9,N:355,note:'Southern summer. The sun crosses the northern sky, so noon shadows point south.'},
 {name:'Tropic trap',phi:12,N:172,note:'Midsummer in the tropics. At noon the sun stands north of you, so the noon shadow points the wrong way for a northerner.'},
 {name:'Midwinter',phi:58,N:355,note:'A low sun and shadows more than six sticks long.'},
 {name:'Austral winter',phi:-48,N:172,note:'Mid-winter in the far south.'}
];
function Castaway(root){
  let lvIdx=store.get('cast_lv',0);const best=store.get('cast_best',{});
  let LV,rho,off,t,marks,arrow,hemi,minSeen,res;
  const cv=h('canvas',{class:'cv'});
  const lvs=h('div',{class:'lvs'}),title=h('div',{class:'box'}),ctl=h('div',{class:'box'}),ans=h('div',{class:'box'}),out=h('div',{class:'box'});
  root.append(h('div',{class:'row'},h('div',{class:'left'},lvs,cv),h('div',{class:'side'},title,ctl,ans,out)));
  let tSl,infoEl,latIn,hemiSel;
  const SC=()=>Math.min(cv.clientWidth||560,640)/2/7.5;
  function setLevel(i){
    lvIdx=i;store.set('cast_lv',i);LV=CAST[i];const r=G.rng(7919*(i+3));rho=Math.floor(r()*300+30);off=Math.floor(r()*70)/10-3.5;t=9;marks=[];arrow=Math.floor(r()*360);minSeen=null;out.innerHTML='';
    lvs.innerHTML='';CAST.forEach((l,k)=>lvs.append(h('button',{class:k===i?'on':'',onclick:()=>setLevel(k)},h('small',null,best[k]?stars(best[k]):''),k+1)));
    title.innerHTML='';title.append(h('h2',null,`${i+1}. ${LV.name}`),h('p',{class:'small'},LV.note),h('p',{class:'small'},`Date ${G.dayName(LV.N)} · the sun’s declination today is ${decl(LV.N).toFixed(1)}°. Your watch runs ${off>=0?'+':'−'}${Math.abs(off).toFixed(1)} h off sun time. The stick is 1 unit; the rings are 1 unit apart.`));
    ctl.innerHTML='';ctl.append(h('h3',null,'Watch the shadow'));
    tSl=slider('Watch',5+off,19+off,1/60,t+off,v=>G.fmtHour(v),v=>{t=v-off;draw()});
    infoEl=h('div',{class:'small'});
    ctl.append(tSl,h('div',{class:'tools'},h('button',{class:'btn pri',onclick:mark},'Mark the tip'),h('button',{class:'btn',onclick:()=>{marks.pop();draw()}},'Undo mark'),h('button',{class:'btn',onclick:()=>{marks=[];draw()}},'Clear')),infoEl);
    ans.innerHTML='';ans.append(h('h3',null,'Your answers'),h('p',{class:'small'},'1. Drag the brass arrow on the ground until it points to true north.'),
      h('p',{class:'small'},'2. Latitude of the island:'));
    latIn=h('input',{type:'number',min:0,max:80,step:0.1,value:'',style:'width:80px'});hemiSel=h('select',null,h('option',{value:'N'},'North'),h('option',{value:'S'},'South'));
    ans.append(h('div',{class:'tools'},latIn,'°',hemiSel,h('button',{class:'btn pri',onclick:check},'Check')));
    draw();
  }
  function tipAt(tt){const s=G.sunVec(LV.phi,(tt-12)*15,decl(LV.N));if(s[2]<0.03)return null;return {e:-s[0]/s[2],n:-s[1]/s[2],alt:Math.asin(s[2])/D}}
  function toMap(e,n){const r=rho*D;return [e*Math.cos(r)-n*Math.sin(r)*-1*-1,0]} // placeholder replaced below
  // map: north on screen is at angle rho clockwise from up; east is rho+90.
  function proj(e,n){const r=rho*D;const x=e*Math.cos(r)+n*Math.sin(r),y=e*Math.sin(r)*-1+n*Math.cos(r);return [x,y]} // screen up=+y; rotates world by -rho: north -> (sin r, cos r)
  function mark(){const tp=tipAt(t);if(!tp)return;marks.push({t:t+off,e:tp.e,n:tp.n});draw()}
  let geom=null;
  function draw(){
    const W=cv.clientWidth||560,Hh=Math.min(W,640);const dpr=Math.min(2,window.devicePixelRatio||1);
    if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);cv.style.height=Hh+'px'}
    const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
    const sc=Hh/2/7.5,cx=W/2,cy=Hh/2;geom={cx,cy,sc};
    const gr=ctx.createRadialGradient(cx,cy,10,cx,cy,Hh*0.7);gr.addColorStop(0,'#d8c28a');gr.addColorStop(1,'#a98f55');ctx.fillStyle=gr;ctx.fillRect(0,0,W,Hh);
    // sand speckle
    const rr=G.rng(5);ctx.fillStyle='rgba(90,70,30,.12)';for(let k=0;k<500;k++){ctx.fillRect(rr()*W,rr()*Hh,1.5,1.5)}
    ctx.strokeStyle='rgba(70,50,20,.3)';ctx.lineWidth=1;ctx.font='11px Georgia';ctx.fillStyle='rgba(70,50,20,.7)';ctx.textAlign='left';
    for(let k=1;k<=7;k++){ctx.beginPath();ctx.arc(cx,cy,k*sc,0,7);ctx.stroke();ctx.fillText(k,cx+k*sc*0.707+3,cy-k*sc*0.707)}
    const P2=(e,n)=>{const p=proj(e,n);return [cx+p[0]*sc,cy-p[1]*sc]};
    // marks
    marks.forEach((m,i)=>{const p=P2(m.e,m.n);ctx.fillStyle='#4a3a20';ctx.beginPath();ctx.arc(p[0],p[1],5,0,7);ctx.fill();ctx.fillStyle='#2b2010';ctx.font='12px Georgia';ctx.fillText(G.fmtHour(m.t),p[0]+7,p[1]+4)});
    // shadow
    const tp=tipAt(t);
    if(tp){const p=P2(tp.e,tp.n);ctx.strokeStyle='rgba(20,15,40,.55)';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(...p);ctx.stroke();ctx.lineCap='butt';ctx.fillStyle='#1a1230';ctx.beginPath();ctx.arc(p[0],p[1],4,0,7);ctx.fill()}
    // stick
    ctx.fillStyle='#6b3d17';ctx.strokeStyle='#2b1808';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,6,0,7);ctx.fill();ctx.stroke();
    // arrow
    const ar=arrow*D,al=3.6*sc;const ax=cx+Math.sin(ar)*al,ay=cy-Math.cos(ar)*al;
    ctx.strokeStyle='#b8862a';ctx.fillStyle='#b8862a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(ax,ay);ctx.stroke();
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-Math.sin(ar-0.35)*16,ay+Math.cos(ar-0.35)*16);ctx.lineTo(ax-Math.sin(ar+0.35)*16,ay+Math.cos(ar+0.35)*16);ctx.fill();
    ctx.fillStyle='#fff6d0';ctx.strokeStyle='#4a3510';ctx.beginPath();ctx.arc(ax,ay,11,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#4a3510';ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillText('N',ax,ay+4.5);ctx.textAlign='left';
    // sun direction hint
    ctx.fillStyle='rgba(255,230,120,.9)';ctx.font='12px Georgia';
    if(tp){const p=P2(-tp.e*2.2,-tp.n*2.2);const l=Math.hypot(p[0]-cx,p[1]-cy);const k=Math.min(1,(Hh/2-14)/l);const q=[cx+(p[0]-cx)*k,cy+(p[1]-cy)*k];ctx.beginPath();ctx.arc(q[0],q[1],9,0,7);ctx.fill();ctx.fillStyle='rgba(255,230,120,.25)';ctx.beginPath();ctx.arc(q[0],q[1],15,0,7);ctx.fill()}
    // info
    if(tp){const len=Math.hypot(tp.e,tp.n);if(!minSeen||len<minSeen.len)minSeen={len,t:t+off};
      infoEl.innerHTML=`Watch ${G.fmtHour(t+off)} · shadow ${len.toFixed(2)} sticks long.<br>Shortest shadow you have seen: ${minSeen.len.toFixed(2)} at ${G.fmtHour(minSeen.t)}.`}
    else infoEl.innerHTML='The sun is below the horizon.';
  }
  function ptr(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*(cv.clientWidth/r.width),(e.clientY-r.top)*(cv.clientWidth/r.width)]}
  let drag=false;
  cv.addEventListener('pointerdown',e=>{drag=true;cv.setPointerCapture(e.pointerId);move(e)});
  cv.addEventListener('pointermove',e=>{if(drag)move(e)});cv.addEventListener('pointerup',()=>drag=false);
  function move(e){const [x,y]=ptr(e);arrow=(Math.atan2(x-geom.cx,-(y-geom.cy))/D+360)%360;draw()}
  function check(){
    const latV=parseFloat(latIn.value);if(isNaN(latV)){out.innerHTML='<span class="bad">Enter a latitude first.</span>';return}
    const guess=(hemiSel.value==='S'?-1:1)*latV;
    const nerr=Math.abs(G.angDiff(arrow,rho)),lerr=Math.abs(guess-LV.phi);
    const s1=nerr<2.5?3:nerr<5?2:nerr<10?1:0,s2=lerr<0.7?3:lerr<1.5?2:lerr<3?1:0;
    const stN=Math.min(s1,s2);
    if(stN>(best[lvIdx]||0)){best[lvIdx]=stN;store.set('cast_best',best);lvs.querySelectorAll('button')[lvIdx].firstChild.textContent=stars(stN)}
    out.innerHTML='';out.append(h('h3',null,'Result'),h('div',{class:'stars'},stars(stN)),
      h('p',{class:'small'},`North: off by ${nerr.toFixed(1)}°. Latitude: off by ${lerr.toFixed(1)}° (it was ${Math.abs(LV.phi).toFixed(1)}°${LV.phi>=0?'N':'S'}).`),
      h('p',{class:'small'},stN<3?'Hints: tips with equal shadow lengths lie symmetric about the north–south line; the noon shadow gives the sun’s altitude, and altitude = 90° − |latitude − declination|. Which way the noon shadow points tells you which side of you the sun is.':'Clean work.'),
      lvIdx<CAST.length-1&&stN>0?h('button',{class:'btn',onclick:()=>setLevel(lvIdx+1)},'Next island →'):'');
  }
  root._redraw=draw;
  window.__cast={setLevel,get:()=>({LV,rho,off,marks}),setT:v=>{t=v-off;draw()},mark,setArrow:a=>{arrow=a;draw()},tipAt,check,lat:(v,hm)=>{latIn.value=v;hemiSel.value=hm},cur:()=>t};
  setLevel(Math.min(lvIdx,CAST.length-1));
}
A.Castaway=Castaway;A.CAST=CAST;


// ===================== DIALIST =====================
const DIAL=[
 {phi:52,i:0,a:0,note:'The simplest dial.'},
 {phi:51.5,i:90,a:180,note:'A south wall.'},
 {phi:51.5,i:90,a:210,note:'A wall that turns 30° west of south.'},
 {phi:40.7,i:90,a:150,note:'New York, a wall 30° east of south.'},
 {phi:-33.9,i:90,a:0,note:'Sydney, a north-facing wall: the style points down towards the south celestial pole.'},
 {phi:48,i:30,a:200,note:'A slate tilted 30° from flat, facing a little west of south.'},
 {phi:57,i:90,a:235,note:'Aberdeen, a wall 55° west of south: the style gets very low.'},
 {phi:-37,i:20,a:30,note:'Melbourne, a slate tipped 20° from flat and facing 30° east of north.'}
];
function Dialist(root){
  let lvIdx=store.get('dial_lv',0);const best=store.get('dial_best',{});
  let LV,F,q,n,hIn,sIn,revealed,truth;
  const cv=h('canvas',{class:'cv'});
  const lvs=h('div',{class:'lvs'}),title=h('div',{class:'box'}),ans=h('div',{class:'box'}),out=h('div',{class:'box'});
  root.append(h('div',{class:'row'},h('div',{class:'left'},lvs,cv),h('div',{class:'side'},title,ans,out)));
  function setLevel(i){
    lvIdx=i;store.set('dial_lv',i);LV=DIAL[i];revealed=false;out.innerHTML='';
    n=G.normal(LV.i,LV.a);F=G.frame(n);q=G.styleDir(n,LV.phi);
    const h0=Math.asin(Math.abs(G.dot(q,n)))/D;const sp=G.to2(F,q);truth={height:h0,sub:G.ang(sp)};
    lvs.innerHTML='';DIAL.forEach((l,k)=>lvs.append(h('button',{class:k===i?'on':'',onclick:()=>setLevel(k)},h('small',null,best[k]?stars(best[k]):''),k+1)));
    title.innerHTML='';title.append(h('h2',null,`${i+1}. Engrave the style`),h('p',{class:'small'},LV.note),
      h('p',{class:'small'},`Latitude ${Math.abs(LV.phi)}°${LV.phi>=0?'N':'S'}. Plate ${LV.i===0?'flat':LV.i===90?'vertical':'tilted '+LV.i+'° from flat'}${LV.i>0?', facing bearing '+LV.a+'°':''}.`),
      h('p',{class:'small'},'The style is a rod parallel to the earth’s axis. A dialist needs two numbers: how high it stands above the plate, and where it points when you look straight at the plate (the substyle line, in degrees clockwise from straight up on the plate, −180…180). The dial is drawn as you look at it.'));
    hIn=h('input',{type:'number',step:0.1,style:'width:80px'});sIn=h('input',{type:'number',step:0.1,style:'width:80px'});
    ans.innerHTML='';ans.append(h('h3',null,'Your numbers'),h('div',{class:'tools'},'Style height above plate',hIn,'°'),h('div',{class:'tools'},'Substyle direction',sIn,'° from up'),
      h('div',{class:'tools'},h('button',{class:'btn pri',onclick:check},'Check'),h('button',{class:'btn',onclick:()=>{hIn.value=truth.height.toFixed(1);sIn.value=truth.sub.toFixed(1);check(true)}},'Show me')),
      h('p',{class:'small'},'Hint: the style direction q is the polar axis (0, cos φ, sin φ), flipped if it would point into the wall. Its component along the plate’s normal is sin(height); the rest is the substyle.'));
    draw();
  }
  function check(shown){
    const hv=parseFloat(hIn.value),sv=parseFloat(sIn.value);if(isNaN(hv)||isNaN(sv)){out.innerHTML='<span class="bad">Enter both numbers.</span>';return}
    revealed=true;const eh=Math.abs(hv-truth.height),es=Math.abs(G.angDiff(sv,truth.sub));
    const w=Math.max(eh,LV.i===0||Math.abs(truth.height-90)<1?0:es);
    const st=shown===true?0:(w<0.3?3:w<0.8?2:w<2?1:0);
    if(st>(best[lvIdx]||0)){best[lvIdx]=st;store.set('dial_best',best);lvs.querySelectorAll('button')[lvIdx].firstChild.textContent=stars(st)}
    out.innerHTML='';out.append(h('h3',null,'Result'),h('div',{class:'stars'},stars(st)),h('p',{class:'small'},`Height ${truth.height.toFixed(1)}° (you ${eh.toFixed(1)}° out). Substyle ${truth.sub.toFixed(1)}° (you ${es.toFixed(1)}° out).`),
      lvIdx<DIAL.length-1&&st>0?h('button',{class:'btn',onclick:()=>setLevel(lvIdx+1)},'Next wall →'):'');
    draw();
  }
  function draw(){
    const lay=P.layout(F,q,LV.phi);const rays=[];
    const sv=parseFloat(sIn&&sIn.value);
    if(!isNaN(sv))rays.push({dir:[Math.sin(sv*D),Math.cos(sv*D)],col:'#a02a18',w:3,dash:[6,4],label:'you'});
    const lines=revealed?[{H:0,col:'#7a1f12',w:2.2,label:'12'}]:[];
    if(revealed){const d=truth.sub;rays.push({dir:[Math.sin(d*D),Math.cos(d*D)],col:'#1d5a1d',w:2.4,label:'sub'})}
    const ex=(ctx,T,sc)=>{ // compass hint on plate: vertical reference
      const o=T(0,0);ctx.strokeStyle='rgba(60,45,20,.35)';ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(o[0],o[1]-sc*1.4);ctx.lineTo(o[0],o[1]+sc*1.4);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(60,45,20,.6)';ctx.font='12px Georgia';ctx.fillText('up',o[0]+4,o[1]-sc*0.9)};
    P.draw(cv,{F,q,phi:LV.phi,L:0.5,lay,lines,rays,extra:ex,h:Math.min(cv.clientWidth||560,560)});
  }
  root._redraw=draw;window.__dial={setLevel,truth:()=>truth,set:(a,b)=>{hIn.value=a;sIn.value=b},check,best:()=>best,n:()=>DIAL.length};
  setLevel(Math.min(lvIdx,DIAL.length-1));
}
A.Dialist=Dialist;

// ===================== LEARN =====================
function Learn(root){
  const p=(...x)=>h('p',null,...x);
  root.append(h('div',{class:'learn box'},
    h('h2',null,'Why the lines go where they go'),
    p('The Earth turns once a day about an axis that points (within a degree) at the Pole Star. Seen from the dial, the sun therefore swings round that axis at 15° an hour, whatever the season. The sun’s distance from the axis changes with the date (that is the declination, ±23.4°), but the sun’s direction round the axis is simply the time.'),
    h('h2',null,'The style'),
    p('So a sundial’s gnomon is a rod parallel to the axis. The shadow of a rod parallel to the axis depends only on how far round the axis the sun is, and not on the date. The shadow falls in the plane that contains the rod and the sun; at a fixed hour that plane is fixed, and where it meets the dial plate is the hour line. That is all of dial theory: ', h('code',null,'hour line = plate ∩ plane(style, sun at that hour)'),'.'),
    p('On a flat plate it gives the famous formula ', h('code',null,'tan(θ) = sin φ · tan(15° × hours from noon)'),', on a south wall ', h('code',null,'cos φ'),' replaces sin φ, and on a wall that faces somewhere between the compass points the maths is ugly in two dimensions and trivial in three: turn the plate, intersect the planes. The Studio does exactly that, so any wall at any latitude (even upside down in the southern hemisphere) works.'),
    h('h2',null,'The date lines'),
    p('The tip of the style (the nodus) casts a dot. Over a day on the solstice the dot traces a curve, on the equinox a straight line (on a flat plate), and at the other solstice a third curve. The gold curve in the Studio is today’s.'),
    h('h2',null,'Why the watch is wrong'),
    p('Sun time and clock time differ for three reasons. Your longitude is not your time zone’s meridian: four minutes per degree. In summer many places add an hour. And the Earth’s orbit is an ellipse tilted against the equator, so the sun runs up to 16 minutes fast or 14 slow through the year: the equation of time. Draw the sun’s position at the same watch time every day and it makes the figure-eight called the analemma. (Switch it on in the Studio.)'),
    h('h2',null,'Scribing a dial'),
    p('Before the formulas, masons made dials by waiting: put up the style, and on a clear day mark where the shadow falls when a good clock says each hour. Scribe is that. The only catch is that the clock has to be corrected to sun time first.'),
    h('h2',null,'Castaway'),
    p('Without a compass: mark the tip of a stick’s shadow in the morning, and again in the afternoon when the shadow is the same length. The line between the two tips runs east–west. The shortest shadow of the day points along the meridian: to the north in the northern hemisphere if the sun is south of you, but not in the tropics when the sun is north of you. At that moment, altitude = 90° − |latitude − declination|, and tan(altitude) = stick length / shadow length.'),
    p('Made by Fennick, an AI. Everything here is checked in code, but I have never stood in a garden with one of these. If you spot a wrong line on a real wall, tell me.')));
}
A.Learn=Learn;
})();
