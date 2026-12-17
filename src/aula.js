// Modo aula (Acto 2): el docente junta los códigos de proyecto que le pasan sus estudiantes y la clase vota.
// Sin servidor: los códigos y los votos quedan solo en esta computadora (localStorage) y no llevan datos personales.
// Se vota de dos formas: el docente cuenta manos y suma con + y −, o cada estudiante pasa y toca «Votar»
// con los votos ocultos, y al final se muestran los resultados.
import {leer2} from './sim2.js';
import {ACT2,TR2,SERV2I,PLAZO2} from './config2.js';
import {esc} from './config.js';

const KEY='centenario1930-aula';
let U=null,A=load(),seguro=null;
function load(){
  try{const a=JSON.parse(localStorage.getItem(KEY)||'{}');
    return {p:Array.isArray(a.p)?a.p.filter(x=>x&&typeof x.c==='string'&&Number.isFinite(x.v)):[],oc:!!a.oc}}
  catch{return {p:[],oc:false}}
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(A))}catch{}}
const lug=n=>Math.round(n).toLocaleString('es-UY');
const NIV={A:'Listo para 2030',B:'Llega con costos',C:'No llegó a 2030'};

// Resumen del diseño en una línea, para comparar proyectos de un vistazo.
function resumen(d){
  const n={con:0,ref:0,rec:0};let techo=0,acc=0;
  for(const t of TR2){const x=d.trib[t.id];n[x.int]++;if(x.techo!=='sin')techo++;if(x.acc.length)acc++}
  const p=[];if(n.rec)p.push(`reconstruye ${n.rec}`);if(n.ref)p.push(`reforma ${n.ref}`);if(n.con)p.push(`conserva ${n.con}`);
  const t=[`${p.join(', ')} ${n.rec+n.ref+n.con===1?'tribuna':'tribunas'}`];
  t.push(techo?`techo en ${techo}`:'sin techo');if(acc)t.push(`accesibilidad en ${acc}`);
  t.push(d.torre==='res'?'torre restaurada':'torre como está');
  const sv={};for(const v of d.serv)sv[v.t]=(sv[v.t]||0)+1;
  const s=Object.entries(sv).map(([k,c])=>{const o=SERV2I[k];return o?(c>1?`${c} × `:'')+o.n.toLowerCase():''}).filter(Boolean);
  return t.join(' · ')+(s.length?`. Alrededor: ${s.join(', ')}.`:'. Sin servicios alrededor.');
}

function lista(){
  const L=A.p.map((x,i)=>({...x,i,P:leer2(x.c)})).filter(x=>!x.P.error);
  if(!A.oc)L.sort((a,b)=>b.v-a.v||'ABC'.indexOf(a.P.r.tier)-'ABC'.indexOf(b.P.r.tier)||a.i-b.i);
  return L;
}
function tarjeta(x,pos){
  const {P}=x,r=P.r,nm=P.nombre?`«${esc(P.nombre)}»`:'Proyecto sin nombre';
  const act=ACT2.map(a=>`<div><span>${esc(a.sh)}</span><span class="bar"><i style="width:${r.A[a.id]}%"></i></span><b>${r.A[a.id]}</b></div>`).join('');
  return `<li class="aup t-${r.tier}">
   <div class="aupc">${pos?`<span class="aupos">${pos}°</span>`:''}<div><h4>${nm}</h4><small>Partida ${esc(P.partida||'—')}</small></div><span class="niv" title="${NIV[r.tier]}">${r.tier} · ${NIV[r.tier]}</span></div>
   <div class="hst"><div><small>Lugares</small><b>${lug(r.cap)}</b></div><div><small>Meses de obra</small><b>${r.fin>0?r.fin:'sin terminar'}</b></div><div><small>Gastó del presupuesto</small><b>${100+r.sobre} %</b></div></div>
   <p class="small">${esc(resumen(P.d2))}</p>
   <div class="auact">${act}</div>
   <div class="row aubt"><button class="btn" data-a="aulaver" data-i="${x.i}">Ver el estadio</button>
    <span class="auvot" role="group" aria-label="Votos de ${nm}"><button class="btn" data-a="aulam" data-i="${x.i}" aria-label="Restar un voto" ${A.oc||!x.v?'disabled':''}>−</button><b aria-live="polite">${A.oc?'—':`${x.v} ${x.v===1?'voto':'votos'}`}</b><button class="btn y" data-a="aulav" data-i="${x.i}">Votar</button></span>
    <button class="btn" data-a="aulaq" data-i="${x.i}">Quitar</button></div></li>`;
}
// Redibuja la ventana sin perder dónde estaba mirando el docente (votar no la lleva de vuelta arriba).
function pinta(msg='',keep=true,flash=-1){
  const card=document.querySelector('#modal .card'),y=keep&&card?card.scrollTop:0;
  const L=lista(),n=L.length,tot=L.reduce((s,x)=>s+x.v,0);
  const top=!A.oc&&tot>0?L.filter(x=>x.v>0):[];
  U.show(`<button class="x" data-a="aulasal" aria-label="Cerrar">×</button>${U.mast()}<span class="kick">Modo aula · para docentes</span><h2 id="mt">El ranking de la clase</h2>
  <p>Pegá acá los códigos que te pasan tus estudiantes al terminar el Acto 2. Podés pegar varios juntos, uno por línea. Todo queda guardado en esta computadora: no se manda a ningún lado y no lleva nombres.</p>
  <label for="auin">Códigos de proyecto</label><textarea id="auin" rows="3" placeholder="C30-…"></textarea>
  <div class="row"><button class="btn y" data-a="aulaadd">Agregar proyectos</button></div>
  <p class="small aumsg" aria-live="polite">${esc(msg)}</p>
  ${n?`<h3>${n} ${n===1?'proyecto':'proyectos'}</h3>
  <fieldset class="tmode auvt"><legend>Cómo votan</legend>
   <label><input type="radio" name="auoc" value="0" ${A.oc?'':'checked'}><span><b>Votos a la vista.</b> Contás manos o pedís que levanten la tarjeta, y sumás con + y −. El ranking se ordena solo.</span></label>
   <label><input type="radio" name="auoc" value="1" ${A.oc?'checked':''}><span><b>Votos ocultos.</b> Cada estudiante pasa y toca «Votar» en el proyecto que elige, sin ver cómo va la votación. Al final, volvé a «Votos a la vista» para mostrar el resultado.</span></label>
  </fieldset>
  <p class="small">${A.oc?`Votación en curso: ${tot} ${tot===1?'voto':'votos'} hasta ahora.`:tot?`Ranking con ${tot} ${tot===1?'voto':'votos'}.${top.length?` Primero: ${top[0].P.nombre?`«${esc(top[0].P.nombre)}»`:'un proyecto sin nombre'}.`:''}`:'Todavía no hay votos.'} Votar no es elegir el mejor estadio: conviene pedir que cada uno explique su voto.</p>
  <ol class="aul">${L.map((x,k)=>tarjeta(x,!A.oc&&tot>0&&x.v>0?k+1:0)).join('')}</ol>
  <div class="row"><button class="btn" data-a="aulacop">Copiar resultados</button><button class="btn" data-a="aulare">${seguro==='re'?'¿Seguro? Tocá de nuevo':'Reiniciar los votos'}</button><button class="btn" data-a="aulabor">${seguro==='bor'?'¿Seguro? Se borra todo':'Borrar la clase'}</button></div>`
  :'<p class="small">Todavía no hay proyectos. Cuando tus estudiantes terminen el Acto 2, ven su código en la pantalla final, con un botón para copiarlo.</p>'}
  <div class="row"><button class="btn" data-a="aulasal">Volver al inicio</button></div>${U.SIG}`,true,'aula');
  if(card)card.scrollTop=y;
  // Con los votos ocultos, el aviso queda en el mismo botón: así se ve aunque la ventana tape los avisos.
  if(flash>=0){const b=document.querySelector(`[data-a=aulav][data-i="${flash}"]`);if(b){b.textContent='Anotado';b.focus({preventScroll:true});setTimeout(()=>{if(b.isConnected)b.textContent='Votar'},1400)}}
}
function agregar(txt){
  // Cada código empieza con C30-. Los saltos de línea y espacios del medio (mensajes partidos) se ignoran;
  // si hay texto pegado después, se prueba cortar en cada guion hasta que la suma de control coincida.
  const cs=String(txt||'').split('C30-').slice(1),ya=new Set(A.p.map(x=>x.c));
  let ok=0,rep=0,mal=0;
  for(const ch of cs){
    const t=(ch.match(/^[A-Za-z0-9_\-\s]+/)||[''])[0].replace(/\s+/g,'');let P={error:1};
    for(let k=t.length;k>6&&P.error;k--)if(t[k-6]==='-')P=leer2('C30-'+t.slice(0,k));
    if(P.error){mal++;continue}if(ya.has(P.codigo)){rep++;continue}A.p.push({c:P.codigo,v:0});ya.add(P.codigo);ok++}
  // Lo que no parece un código también cuenta como error, para avisar.
  if(!cs.length&&String(txt||'').trim())mal=1;
  save();
  const m=[];if(ok)m.push(`${ok} ${ok===1?'proyecto agregado':'proyectos agregados'}`);if(rep)m.push(`${rep} ya ${rep===1?'estaba':'estaban'} en la lista`);
  if(mal)m.push(`${mal} ${mal===1?'código no se pudo leer':'códigos no se pudieron leer'}: puede que se haya copiado incompleto`);
  return m.length?m.join('. ')+'.':'Pegá al menos un código.';
}
function resultados(){
  const L=lista();
  return ['Ranking de la clase · Centenario 1930, Acto 2',...L.map((x,k)=>{const r=x.P.r;return `${k+1}. ${x.P.nombre?`«${x.P.nombre}»`:'Proyecto sin nombre'} · ${x.v} ${x.v===1?'voto':'votos'} · nivel ${r.tier} · ${lug(r.cap)} lugares · ${r.fin>0?`${r.fin} meses`:'sin terminar'} (plazo ${PLAZO2}) · gastó el ${100+r.sobre} % de lo aprobado`})].join('\n');
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a^=aula]');if(!b||!U)return;
  const a=b.dataset.a,i=+b.dataset.i,x=A.p[i];
  if(a!=='aulare'&&a!=='aulabor')seguro=null;
  if(a==='aulaadd'){const t=document.getElementById('auin');pinta(agregar(t?t.value:''));U.sfx('click');return}
  if(a==='aulav'&&x){x.v++;save();U.sfx('click');pinta('',true,A.oc?i:-1);return}
  if(a==='aulam'&&x&&x.v>0){x.v--;save();pinta();return}
  if(a==='aulaq'&&x){A.p.splice(i,1);save();pinta('Proyecto quitado.');return}
  if(a==='aulaver'&&x){const P=leer2(x.c);if(!P.error)U.ver(P);return}
  if(a==='aulare'){if(seguro!=='re'){seguro='re';pinta();return}seguro=null;A.p.forEach(p=>p.v=0);save();pinta('Votos en cero.');return}
  if(a==='aulabor'){if(seguro!=='bor'){seguro='bor';pinta();return}seguro=null;A.p=[];save();pinta('La clase se borró de esta computadora.');return}
  if(a==='aulacop'){const t=resultados();navigator.clipboard?.writeText(t).then(()=>{b.textContent='Copiado'},()=>{U.toast('No se pudo copiar.')});return}
  if(a==='aulasal'){U.salir();return}
  if(a==='aulavolver'){openAula();return}
});
document.addEventListener('change',e=>{if(e.target.name==='auoc'&&U){A.oc=e.target.value==='1';save();pinta();U.sfx('click')}});

export function initAula(h){U=h}
export function openAula(){seguro=null;pinta('',false)}
