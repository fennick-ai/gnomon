(function(){
const D=G.D;
const $=(s,r=document)=>r.querySelector(s);
function h(tag,props,...kids){const e=document.createElement(tag);if(props)for(const k in props){if(k==='class')e.className=props[k];else if(k==='html')e.innerHTML=props[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),props[k]);else e.setAttribute(k,props[k])}for(const c of kids.flat())if(c!=null)e.append(c.nodeType?c:document.createTextNode(c));return e}
const store={get(k,d){try{const v=localStorage.getItem('gn_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('gn_'+k,JSON.stringify(v))}catch(e){}}};
function slider(label,min,max,step,val,fmt,cb){
  const out=h('b',null,fmt(val));const inp=h('input',{type:'range',min,max,step});inp.value=val;
  inp.addEventListener('input',()=>{out.textContent=fmt(+inp.value);cb(+inp.value)});
  const lab=h('label',{class:'sl'},label,out);
  const box=h('div',null,lab,inp);box.set=v=>{inp.value=v;out.textContent=fmt(+inp.value)};box.inp=inp;box.dis=d=>{inp.disabled=d;box.style.opacity=d?.4:1};return box;
}
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const CITIES=[['London',51.5,-0.1],['Aberdeen',57.1,-2.1],['Seville',37.4,-6.0],['Cairo',30.0,31.2],['Quito',-0.2,-78.5],['Singapore',1.35,103.8],['Sydney',-33.9,151.2],['Cape Town',-33.9,18.4],['Reykjavik',64.1,-21.9],['Tromsø',69.6,18.9],['Delhi',28.6,77.2],['New York',40.7,-74.0],['Santiago',-33.4,-70.7]];
const hourLabel=h24=>{let x=Math.round(h24)%24;return String(x)};
const zoneOf=lon=>Math.round(lon/15);
const decl=G.decl;

// ===================== STUDIO =====================
function Studio(root){
  const S=Object.assign({phi:51.5,lon:-0.1,N:172,i:0,a:0,t:13.5,ana:false,dec:true,hours:true,az:200,el:30},store.get('studio',{}));
  const cv=h('canvas',{class:'cv'});const sc3=h('canvas',{class:'cv'});
  const info=h('div',{class:'small'});
  const ctl=h('div');
  const sel=h('select');CITIES.forEach(c=>sel.append(h('option',{value:c[0]},c[0])));sel.append(h('option',{value:'custom'},'custom'));
  sel.onchange=()=>{const c=CITIES.find(c=>c[0]===sel.value);if(c){S.phi=c[1];S.lon=c[2];phiS.set(S.phi);lonS.set(S.lon);draw()}};
  const phiS=slider('Latitude',-85,85,0.1,S.phi,v=>v.toFixed(1)+'°',v=>{S.phi=v;sel.value='custom';draw()});
  const lonS=slider('Longitude',-180,180,0.1,S.lon,v=>v.toFixed(1)+'°',v=>{S.lon=v;sel.value='custom';draw()});
  const iS=slider('Plate inclination (0° flat, 90° wall)',0,90,1,S.i,v=>v+'°',v=>{S.i=v;draw()});
  const aS=slider('Plate faces (compass bearing)',0,359,1,S.a,v=>v+'°',v=>{S.a=v;draw()});
  const nS=slider('Date',1,365,1,S.N,v=>G.dayName(v),v=>{S.N=v;draw()});
  const tS=slider('Sun time (apparent)',4,20,0.0167,S.t,v=>G.fmtHour(v),v=>{S.t=v;draw()});
  const presets=h('div',{class:'tools'});
  const PL=[['Horizontal',()=>{S.i=0;S.a=0}],['South wall',()=>{S.i=90;S.a=180*(S.phi>=0?1:0)}],['Wall facing SW',()=>{S.i=90;S.a=S.phi>=0?225:45}],['Morning wall',()=>{S.i=90;S.a=125}],['Afternoon wall',()=>{S.i=90;S.a=235}],['Equatorial',()=>{S.i=Math.abs(90-Math.abs(S.phi));S.a=S.phi>=0?0:180}]];
  PL.forEach(([n,f])=>presets.append(h('button',{onclick:()=>{f();iS.set(S.i);aS.set(S.a);draw()}},n)));
  const tg=h('div',{class:'tools'});
  const mk=(k,l)=>{const b=h('button',{class:S[k]?'on':'',onclick:()=>{S[k]=!S[k];b.className=S[k]?'on':'';draw()}},l);return b};
  tg.append(mk('hours','Hour lines'),mk('dec','Date lines'),mk('ana','Analemma'));
  const play=h('button',{class:'btn',onclick:()=>{if(timer){clearInterval(timer);timer=0;play.textContent='▶ Run the day'}else{play.textContent='❚❚ Stop';timer=setInterval(()=>{S.t+=0.04;if(S.t>20)S.t=4;tS.set(S.t);draw()},40)}}},'▶ Run the day');
  const play2=h('button',{class:'btn',onclick:()=>{if(timer2){clearInterval(timer2);timer2=0;play2.textContent='▶ Run the year'}else{play2.textContent='❚❚ Stop';timer2=setInterval(()=>{S.N=S.N%365+1;nS.set(S.N);draw()},30)}}},'▶ Run the year');
  let timer=0,timer2=0;root._stop=()=>{clearInterval(timer);clearInterval(timer2)};
  root.append(h('div',{class:'row'},h('div',{class:'left'},cv),h('div',{class:'side'},
    h('div',{class:'box'},h('h3',null,'Place'),sel,phiS,lonS),
    h('div',{class:'box'},h('h3',null,'Wall'),presets,iS,aS),
    h('div',{class:'box'},h('h3',null,'Sun'),nS,tS,h('div',{class:'tools'},play,play2),tg),
    h('div',{class:'box'},h('h3',null,'Scene (drag to turn)'),sc3,info))));
  let dragging=null;
  sc3.addEventListener('pointerdown',e=>{dragging=[e.clientX,e.clientY,S.az,S.el];sc3.setPointerCapture(e.pointerId)});
  sc3.addEventListener('pointermove',e=>{if(!dragging)return;S.az=dragging[2]-(e.clientX-dragging[0])*0.6;S.el=Math.max(2,Math.min(88,dragging[3]+(e.clientY-dragging[1])*0.4));draw()});
  sc3.addEventListener('pointerup',()=>dragging=null);
  cv.style.height='';
  function draw(){
    store.set('studio',S);
    const n=G.normal(S.i,S.a),F=G.frame(n),q=G.styleDir(n,S.phi);
    if(!q){info.textContent='The plate is parallel to the earth’s axis: the style would lie flat in it. Tilt the wall a little.';cv.getContext('2d').clearRect(0,0,cv.width,cv.height);return}
    const lay=P.layout(F,q,S.phi);const L=0.5;
    const lines=[];
    if(S.hours)for(let hr=0;hr<24;hr++){const H=(hr-12)*15;if(!G.hourLit(F,S.phi,H))continue;lines.push({H,label:hourLabel(hr>12?hr-12:hr||12)+(hr===12?'':''),col:hr===12?'#7a1f12':'#3b2d14',w:hr===12?2.2:1.4});
      if(hr<24){const Hh=H+7.5;if(G.hourLit(F,S.phi,Hh))lines.push({H:Hh,col:'rgba(59,45,20,.35)',w:.8,dash:[3,3]})}}
    const dec=S.dec?[{d:23.44,col:'#9c3b22',label:'Jun 21'},{d:0,col:'#2f5d3a',label:'equinox',dash:[6,3]},{d:-23.44,col:'#274a86',label:'Dec 21'}]:[];
    const dN=decl(S.N);const dayCurve=S.dec?[{d:dN,col:'#d6a000',w:2.2}]:[];
    const H=(S.t-12)*15,s=G.sunVec(S.phi,H,dN);
    const tip=s[2]>0?G.tip(n,q,s,L):null;const t2=tip?G.to2(F,tip):null;
    const curves=[];
    if(S.ana){const zone=zoneOf(S.lon),ck=G.clock(S.t,S.N,S.lon,zone);const pts=[];
      for(let d=1;d<=366;d++){const ah=G.apparent(ck,d,S.lon,zone),Hd=(ah-12)*15,sd=G.sunVec(S.phi,Hd,decl(d));const tp=sd[2]>0?G.tip(n,q,sd,L):null;pts.push(tp?G.to2(F,tp):null)}
      curves.push({pts,col:'#5a2a8a',w:2.4})}
    const res=P.draw(cv,{F,q,phi:S.phi,L,lay,lines,dec:dec.concat(dayCurve),curves,shadow:t2?{tip:t2}:null,h:Math.min(cv.clientWidth||560,640)});
    const hours=[];for(let hr=0;hr<24;hr++){const d=G.hourDir(F,q,S.phi,(hr-12)*15);if(d&&G.hourLit(F,S.phi,(hr-12)*15))hours.push(d)}
    P.scene(sc3,{F,q,lay,az:S.az,el:S.el,zc:Math.sin(S.i*D)*0.75,hours,shadow:t2,sun:s,L,h:250});
    const aa=G.altaz(s),zone=zoneOf(S.lon),corr=G.corr(S.N,S.lon,zone);
    let rd='';
    if(t2&&Math.hypot(...t2)>0.01){const r=G.readDial(F,q,S.phi,t2);rd=` Dial reads ${G.fmtHour(r.hour)}.`}
    info.innerHTML=`Declination ${dN.toFixed(1)}°, equation of time ${G.eot(S.N).toFixed(1)} min.<br>Sun altitude ${aa.alt.toFixed(0)}°, bearing ${aa.az.toFixed(0)}°.${s[2]<=0?' (below the horizon)':G.dot(n,s)<=0?' (behind the plate: no shadow)':''}${rd}<br>Watch (zone UTC${zone>=0?'+':''}${zone}): ${G.fmtHour(G.clock(S.t,S.N,S.lon,zone))}  (sun time ${corr>=0?'−':'+'}${Math.abs(corr).toFixed(0)} min from the watch)<br>Style rises ${(Math.asin(Math.abs(G.dot(q,[0,0,1])))/D).toFixed(1)}° above the horizon; ${Math.abs(S.phi).toFixed(1)}° is the latitude.`;
  }
  root._redraw=draw;draw();
  window.__studio={S,draw};
}

// ===================== SCRIBE =====================
const SCRIBE=[
 {name:'Garden dial',phi:52,lon:0,N:80,i:0,a:0,civil:false,range:[6,18],note:'A flat plate in a garden at 52°N. The watch here shows sun time. Pick an hour, move the sun until it is that time, and press Scribe where the shadow lies.'},
 {name:'Edinburgh watch',phi:56,lon:-3.2,N:45,i:0,a:0,civil:true,range:[8,16],note:'The watch shows zone time, not sun time. You are 13 minutes of longitude west of the zone meridian, and it is February, when the sun runs slow. Read the correction in the Sun panel.'},
 {name:'South wall',phi:51.5,lon:-0.1,N:170,i:90,a:180,civil:false,range:[7,17],note:'A south-facing wall. Notice where the noon line goes, and how the hours bunch.'},
 {name:'Decliner',phi:51.5,lon:-0.1,N:175,i:90,a:215,civil:true,range:[8,17],note:'The wall faces 35° west of south, so the morning hours come early on one side and the afternoon is lit late on the other. The watch is zone time.'},
 {name:'Leaning slate',phi:48,lon:7.7,N:100,i:30,a:200,civil:true,range:[8,17],note:'A slate tilted 30° from flat, facing a little west of south, in Strasbourg (zone UTC+1, the sun runs 31 minutes behind the zone clock before the equation of time).'},
 {name:'North wall, south hemisphere',phi:-34,lon:151.2,N:172,i:90,a:0,civil:true,range:[7,17],note:'Sydney. The sun crosses the northern sky, so the dial goes on a north-facing wall and the style points to the south celestial pole. Zone time UTC+10.'},
 {name:'Morning wall',phi:64.1,lon:-21.9,N:150,i:90,a:125,civil:true,range:[4,13],note:'Reykjavik, a wall facing south-east (bearing 125°). The sun leaves it by early afternoon, and the lines are bunched on one side. Iceland keeps UTC all year.'}
];
function Scribe(root){
  let lvIdx=store.get('scribe_lv',0);const best=store.get('scribe_best',{});
  let LV,marks,chipSel,revealed,t,F,q,n,lay,hoursList,tmin,tmax;
  const cv=h('canvas',{class:'cv'});
  const side=h('div',{class:'side'});
  const lvs=h('div',{class:'lvs'});
  const title=h('div',{class:'box'});
  const sunBox=h('div',{class:'box'});const chipBox=h('div',{class:'box'});const resBox=h('div',{class:'box'});
  let tSl,watchEl,infoEl,chipsEl;
  root.append(h('div',{class:'row'},h('div',{class:'left'},lvs,cv),side));
  side.append(title,sunBox,chipBox,resBox);
  function setLevel(i){
    lvIdx=i;store.set('scribe_lv',i);LV=SCRIBE[i];marks={};revealed=false;
    n=G.normal(LV.i,LV.a);F=G.frame(n);q=G.styleDir(n,LV.phi);lay=P.layout(F,q,LV.phi);
    const dN=decl(LV.N);hoursList=[];
    for(let hr=Math.ceil(LV.range[0]);hr<=LV.range[1];hr++){const H=(hr-12)*15;const s=G.sunVec(LV.phi,H,dN);if(s[2]>0.06&&G.dot(n,s)>0.12)hoursList.push(hr)}
    chipSel=hoursList[Math.floor(hoursList.length/2)];
    t=chipSel;
    lvs.innerHTML='';SCRIBE.forEach((l,k)=>lvs.append(h('button',{class:k===i?'on':'',onclick:()=>setLevel(k)},h('small',null,best[k]?stars(best[k]):''),k+1)));
    zone=zoneOf(LV.lon);
    const corr=LV.civil?G.corr(LV.N,LV.lon,zone):0;
    title.innerHTML='';title.append(h('h2',null,`${i+1}. ${LV.name}`),h('p',{class:'small'},LV.note),h('p',{class:'small'},`${Math.abs(LV.phi)}°${LV.phi>=0?'N':'S'} · ${G.dayName(LV.N)} · plate ${LV.i===0?'flat':LV.i===90?'vertical':'leaning '+LV.i+'°'}${LV.i>0?', facing '+LV.a+'°':''}`));
    sunBox.innerHTML='';sunBox.append(h('h3',null,'Sun'));
    const lo=LV.civil?Math.ceil(G.clock(4,LV.N,LV.lon,zone)*60)/60:4,hi=LV.civil?Math.floor(G.clock(20,LV.N,LV.lon,zone)*60)/60:20;tmin=lo;tmax=hi;
    tSl=slider(LV.civil?'Watch (zone time)':'Sun time',lo,hi,1/60,LV.civil?G.clock(t,LV.N,LV.lon,zone):t,v=>G.fmtHour(v),v=>{t=LV.civil?G.apparent(v,LV.N,LV.lon,zone):v;draw()});
    infoEl=h('div',{class:'small'});
    const nudge=h('div',{class:'tools'},...[['−10m',-10],['−1m',-1],['+1m',1],['+10m',10]].map(([l,m])=>h('button',{onclick:()=>{const cur=LV.civil?G.clock(t,LV.N,LV.lon,zone):t;let nv=Math.max(lo,Math.min(hi,cur+m/60));tSl.set(nv);t=LV.civil?G.apparent(nv,LV.N,LV.lon,zone):nv;draw()}},l)));
    sunBox.append(tSl,nudge,infoEl);
    chipBox.innerHTML='';chipBox.append(h('h3',null,'Scribe an hour line'));chipsEl=h('div',{class:'chips'});
    const act=h('div',{class:'tools'},h('button',{class:'btn pri',onclick:scribe},'Scribe here'),h('button',{class:'btn',onclick:()=>{delete marks[chipSel];draw()}},'Rub out'),h('button',{class:'btn',onclick:check},'Check'));
    chipBox.append(chipsEl,act,h('p',{class:'small'},'Choose an hour, then move the sun until the dial’s time is that hour and press Scribe: your line is drawn where the shadow lies right now.'));
    tSl.set(LV.civil?G.clock(t,LV.N,LV.lon,zone):t);
    draw();
  }
  let zone=0;
  function dirAt(){const s=G.sunVec(LV.phi,(t-12)*15,decl(LV.N));if(s[2]<=0.0||G.dot(n,s)<=0.001)return null;const tp=G.tip(n,q,s,0.5);return G.to2(F,tp)}
  function scribe(){const d=dirAt();if(!d)return;const l=Math.hypot(d[0],d[1]);marks[chipSel]=[d[0]/l,d[1]/l];revealed=false;draw()}
  function truth(hr){return G.hourDir(F,q,LV.phi,(hr-12)*15)}
  function err(hr){const m=marks[hr];if(!m)return null;return Math.abs(G.angDiff(G.ang(m),G.ang(truth(hr))))}
  function check(){
    if(hoursList.some(hr=>!marks[hr])){infoEl.innerHTML='<span class="bad">Scribe every hour first.</span>';return}
    revealed=true;const es=hoursList.map(err);const mean=es.reduce((a,b)=>a+b,0)/es.length;
    const st=mean<0.4?3:mean<0.9?2:mean<2?1:0;
    if(st>(best[lvIdx]||0)){best[lvIdx]=st;store.set('scribe_best',best)}
    resBox.innerHTML='';resBox.append(h('h3',null,'Result'),h('div',{class:'stars'},stars(st)),h('p',{class:'small'},`Mean error ${mean.toFixed(2)}°, worst ${Math.max(...es).toFixed(2)}°. `+(st===0?'Lines should be within 2° on average.':st<3?'Finer steps of the watch get you to three stars.':'A dial a mason would sign.')),
      lvIdx<SCRIBE.length-1?h('button',{class:'btn',onclick:()=>{resBox.innerHTML='';setLevel(lvIdx+1)}},'Next wall →'):'');
    lvs.querySelectorAll('button')[lvIdx].firstChild.textContent=stars(st>0?best[lvIdx]:0);
    draw();
  }
  function draw(){
    const rays=[],lines=[];
    hoursList.forEach(hr=>{
      if(marks[hr])rays.push({dir:marks[hr],label:hourLabel(hr>12?hr-12:hr),col:revealed?(err(hr)<0.9?'#2f7a30':'#a02a18'):'#a02a18',w:2});
      if(revealed)lines.push({H:(hr-12)*15,col:'#1d5a1d',w:1.2,dash:[5,4]});
    });
    const dN=decl(LV.N);const H=(t-12)*15;const s=G.sunVec(LV.phi,H,dN);
    const d=dirAt();
    P.draw(cv,{F,q,phi:LV.phi,L:0.5,lay,lines,rays,shadow:d?{tip:d}:null,dec:[{d:dN,col:'rgba(160,110,20,.5)',w:1.5,dash:[2,3]}],h:Math.min(cv.clientWidth||560,620)});
    chipsEl.innerHTML='';
    hoursList.forEach(hr=>{const e=err(hr);chipsEl.append(h('div',{class:'chip'+(marks[hr]?' done':'')+(hr===chipSel?' on':'')+(revealed&&e!=null?(e<0.9?' g':' r'):''),onclick:()=>{chipSel=hr;draw()}},hourLabel(hr>12?hr-12:hr)+(hr>=12?'pm':'am')+(revealed&&e!=null?` ${e.toFixed(1)}°`:'')))});
    const aa=G.altaz(s),corr=LV.civil?G.corr(LV.N,LV.lon,zone):0;
    infoEl.innerHTML=`Sun time <b>${G.fmtHour(t)}</b>${LV.civil?` · watch ${G.fmtHour(G.clock(t,LV.N,LV.lon,zone))}`:''} · altitude ${aa.alt.toFixed(0)}°<br>`+(LV.civil?`Correction: sun time = watch ${corr>=0?'+':'−'} ${Math.abs(corr).toFixed(0)} min (longitude ${((LV.lon-15*zone)*4).toFixed(0)} min, equation of time ${G.eot(LV.N).toFixed(0)} min).`:'Watch = sun time on this level.')+(d?'':'<br><span class="bad">No shadow on this plate now.</span>');
  }
  root._redraw=()=>draw();
  window.__scribe={get:()=>({LV,marks,hoursList,t}),setT:v=>{t=v;draw()},scribe:(hr,hrApp)=>{chipSel=hr;t=hrApp;scribe()},check,setLevel,n:()=>SCRIBE.length};
  setLevel(Math.min(lvIdx,SCRIBE.length-1));
}
window.__app={h,$,slider,store,stars,CITIES,Studio,Scribe,zoneOf,hourLabel};
})();
// shell filled by app2.js
