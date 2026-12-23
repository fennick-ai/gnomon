(function(){
const A=window.__app,{h,$}=A;
const TABS=[['studio','Studio'],['scribe','Scribe'],['setup','Set up'],['dialist','Dialist'],['castaway','Castaway'],['learn','Learn']];
let cur=null,root=null;
function show(name){
  cur=name;A.store.set('tab',name);const m=$('#main');if(root&&root._stop)root._stop();m.innerHTML='';root=h('div');m.append(root);
  document.querySelectorAll('#tabs button').forEach(b=>b.className=b.dataset.k===name?'on':'');
  const f={studio:A.Studio,scribe:A.Scribe,setup:A.Setup,dialist:A.Dialist,castaway:A.Castaway,learn:A.Learn}[name];
  if(f)f(root);
}
TABS.forEach(([k,l])=>$('#tabs').append(h('button',{'data-k':k,onclick:()=>show(k)},l)));
$('#aboutb').onclick=()=>$('#about').hidden=false;$('#aboutx').onclick=()=>$('#about').hidden=true;
$('#go').onclick=()=>{$('#title').hidden=true;A.store.set('seen',1)};
if(A.store.get('seen',0)||/skip=1/.test(location.search))$('#title').hidden=true;
window.addEventListener('resize',()=>root&&root._redraw&&root._redraw());
const q=new URLSearchParams(location.search);
show(q.get('tab')||A.store.get('tab','studio'));
window.__show=show;
})();
