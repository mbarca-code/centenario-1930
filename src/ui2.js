// Acto 2 · Tu Centenario 2030: interfaz del diseño (ventana «Tu proyecto» con una ficha por tribuna).
// Lee S y cambia el diseño solo con act2() de sim2.js. Las herramientas comunes (ventanas, avisos) llegan desde ui.js con init2().
import {S} from './sim.js';
import {TR2,TR2I,INT2,TECHO2,BUT2,ACC2,TORRE2,NOMBRE2_MAX,SERV2,SERV2I,ACT2,PLAZO2,RITMO2} from './config2.js';
import {W2,d2ok,d2tot,d2act,d2pos,act2,svN,EV2,mesTxt,o2pct,o2pend,o2actual,d2guia} from './sim2.js';
import {setPlace,setSvSel} from './render.js';
import {esc} from './config.js';
import {sfx} from './audio.js';

const q=s=>document.querySelector(s);
let U=null,tri='oli',svSel=-1,ubica=null,actSel=null,conf=false,salir=false;
const SAGA2='<span class="saga" title="Ficción tomada de la saga de libros 1930">Saga 1930</span>';
// Montos en millones de dólares; por debajo de un millón, en miles (US$ 50 mil).
const usd=c=>c>0&&c<1?`US$ ${Math.round(c*1000).toLocaleString('es-UY')} mil`:`US$ ${c.toLocaleString('es-UY',{maximumFractionDigits:1})} M`;
const lug=n=>n.toLocaleString('es-UY');
const mes=m=>m===1?'1 mes':`${m} meses`;

// Crea la ventana y el botón de abajo (una sola vez).
function init2(u){
  U=u;if(q('#w-dis'))return;
  const w=document.createElement('div');w.className='win dis';w.id='w-dis';w.setAttribute('role','dialog');w.setAttribute('aria-labelledby','w-dis-t');w.hidden=true;
  w.innerHTML=`<div class="winh"><b id="w-dis-t">Tu proyecto</b><button class="x" data-a="close-win" aria-label="Cerrar">×</button></div>
   <div class="p2n"><label for="p2n">Nombre del proyecto</label><input id="p2n" maxlength="${NOMBRE2_MAX}" autocomplete="off" placeholder="Por ejemplo: El Centenario de todos"><small>Ponele un nombre a tu estadio. Nunca tu nombre: aparece en el ranking de la clase.</small></div>
   <div id="p2t"></div>
   <div id="p2g" class="p2g" aria-live="polite"></div>
   <nav class="tabs" role="tablist" aria-label="Partes del proyecto">${TR2.map(t=>`<button role="tab" data-p2="tri" data-x="${t.id}" aria-selected="false">${t.sh}</button>`).join('')}<button role="tab" data-p2="tri" data-x="alr" aria-selected="false">Alrededor</button></nav>
   <div class="pane" id="p2f" role="tabpanel"></div>
   <div class="p2out"><button class="lnk" data-p2="salir"></button></div>`;
  q('#w-ofi').after(w);
  const b=document.createElement('button');b.className='chip ofib p2b';b.dataset.a='win';b.dataset.x='dis';b.setAttribute('aria-controls','w-dis');b.setAttribute('aria-expanded','false');b.dataset.tip='Tu proyecto: diseñar cada tribuna';
  b.innerHTML='<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-obras"/></svg><span>Proyecto</span>';
  q('.hud.b').append(b);
  // Barra del modo «ubicar»: qué se está ubicando, girar y cancelar.
  const pb=document.createElement('div');pb.className='p2bar';pb.hidden=true;pb.setAttribute('role','status');
  pb.innerHTML='<span id="p2bt"></span><button class="btn" data-p2b="girar" aria-label="Girar 90 grados (R)">Girar</button><button class="btn" data-p2b="cancelar">Cancelar</button>';
  q('.stage').append(pb);
  pb.addEventListener('click',e=>{const t=e.target.closest('[data-p2b]');if(!t)return;e.stopPropagation();if(t.dataset.p2b==='girar')gira();else fin(true)});
  addEventListener('keydown',e=>{if(!ubica||e.target?.closest?.('input,textarea'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(true)}else if(e.key==='r'||e.key==='R'){e.preventDefault();gira()}},true);
  w.addEventListener('click',e=>{const t=e.target.closest('[data-p2]');if(!t||t.disabled)return;e.stopPropagation();clic(t)});
  q('#p2n').addEventListener('input',e=>{act2(S,'nombre',{v:e.target.value});if(e.target.value!==S.d2.nombre)e.target.value=S.d2.nombre;totales()});
}

function clic(t){
  const k=t.dataset.p2,x=t.dataset.x;let r;
  if(k!=='salir'&&salir){salir=false;pintaSalir()}
  // Volver al inicio: pide tocar dos veces, porque se pierde el proyecto.
  if(k==='salir'){if(!salir){salir=true;pintaSalir();sfx('click');return}salir=false;U.salir();return}
  if(k==='guia'){r=act2(S,'guia');if(r){U.toast(r);sfx('alerta');return}if(S.d2.g===2)tri='alr';sfx('etapa');pinta();q('#w-dis').scrollTop=0;return}
  if(k==='tri'){tri=x;if(TR2I[x])S.sel=x;svSel=-1;setSvSel(-1);sfx('click');pinta();return}
  if(k==='ubicar'){empieza(x);return}
  if(k==='actor'){actSel=actSel===x?null:x;sfx('click');S.ph==='diseno'?totales():pinta();return}
  if(k==='obra'){if(!conf){conf=true;sfx('click');totales();return}conf=false;act2(S,'obra');sfx('etapa');pinta();q('#p2f').scrollTop=0;return}
  if(k==='obra-no'){conf=false;sfx('close');totales();return}
  if(k==='elegir'||k==='cerrar'||k==='ritmo'||k==='mes'||k==='seguir'){
    r=act2(S,k,k==='elegir'?{i:+x}:k==='cerrar'?{t:x}:k==='ritmo'?{v:+x}:{});
    if(r){U.toast(r);sfx('alerta');return}
    sfx(k==='mes'?'parte':k==='seguir'?'open':'click');pinta();if(k==='mes'||k==='seguir')q('#w-dis').scrollTop=0;
    if(S.ph==='fin2'&&k==='seguir'){U.win(null);U.end2()}return}
  if(k==='cierre'){U.win(null);U.end2();return}
  if(k==='quitar'){r=act2(S,'quitar',{i:+x});if(r){U.toast(r);return}svSel=-1;setSvSel(-1);sfx('close');pinta();return}
  if(k==='svsel'){svSel=+x;setSvSel(svSel);sfx('click');pinta();return}
  if(k==='acc')r=act2(S,'acc',{t:tri,v:x});
  else if(k==='torre')r=act2(S,'torre',{v:x});
  else r=act2(S,'opcion',{t:tri,k,v:x});
  if(r){U.toast(r);sfx('alerta');return}
  sfx('click');pinta();
}

// Modo «ubicar»: se cierra la ventana para ver el mapa; el siguiente toque en el mapa ubica el servicio.
function empieza(t){const o=SERV2I[t];if(svN(S,t)>=o.max){U.toast(`Ya ubicaste ${o.max===1?o.n.toLowerCase():o.max}.`);return}
  ubica={t,r:0};setPlace(ubica,ubicado);U.win(null);const pb=q('.p2bar');pb.hidden=false;q('#p2bt').textContent=`Tocá el mapa para ubicar: ${o.n}`;sfx('open')}
function gira(){if(!ubica)return;ubica.r=ubica.r?0:1;setPlace({...ubica,g:null});sfx('click')}
function ubicado(x,y){if(!ubica)return;const r=act2(S,'ubicar',{t:ubica.t,x,y,r:ubica.r});if(r){U.toast(r);sfx('alerta');return}sfx('etapa');fin(false);svSel=S.d2.serv.length-1;setSvSel(svSel)}
function fin(cancel){ubica=null;setPlace(null);q('.p2bar').hidden=true;tri='alr';pinta();U.win('dis');if(cancel)sfx('close')}
// Arranca la fase de diseño: el mapa queda solo con el estadio y aparece la ventana.
function empezar2(guia){act2(S,'empezar',{guia});tri='oli';salir=false;entra2();U.win('dis')}
// Ajusta la pantalla al Acto 2 (también al recargar en medio del diseño).
function entra2(){const on=S.acto===2&&S.ph!=='intro';q('#app').classList.toggle('a2',on);const p=q('.brand p');if(p){p.dataset.t1??=p.textContent;p.textContent=on?'Tu Centenario 2030 · Acto 2, en construcción':p.dataset.t1}if(S.acto===2&&S.d2){q('#p2n').value=S.d2.nombre||'';pinta()}}
// Tocar una tribuna en el mapa abre su ficha. La torre lleva a la Olímpica.
function elige2(id){if(ubica)return false;if(S.ph==='aula')return true;if(S.ph!=='diseno'){if(id==='torre'||TR2I[id]){pinta();U.win('dis');return true}return false}if(id&&id.startsWith('sv:')){tri='alr';svSel=+id.slice(3);setSvSel(svSel);pinta();U.win('dis');return true}if(id==='torre')id='oli';if(!TR2I[id])return false;tri=id;S.sel=id;pinta();U.win('dis');return true}

function totales(){
  const T=d2tot(S),dc=T.cap-T.cap0,ok=T.mPar<=T.plazo,sec=T.mSec<=T.plazo;
  q('#p2t').innerHTML=`<div class="kp p2k">
   <div><small>Costo</small><b>${usd(T.c)}</b><span>valor de juego</span></div>
   <div><small>Lugares</small><b>${lug(T.cap)}</b><span>${dc?`${dc>0?'+':'−'}${lug(Math.abs(dc))} sobre hoy`:'igual que hoy'}</span></div>
   <div class="${ok?'':'p2mal'}"><small>Obra</small><b>${mes(T.mPar)}</b><span>todas a la vez · plazo ${T.plazo}</span></div></div>
   <p class="small p2plazo">${!ok?`<b>No llega:</b> aunque trabajes en todas las tribunas a la vez, te pasás ${mes(T.mPar-T.plazo)} del plazo (abril de 2027 a noviembre de 2029).`
     :sec?`Llega aunque hagas las tribunas de a una (${mes(T.mSec)}), con el resto del estadio abierto.`
     :`De a una tardarías ${mes(T.mSec)}: para llegar vas a tener que trabajar en varias tribunas a la vez y cerrar parte del estadio.`}</p>
   ${actores(T)}
   <div class="p2go">${S.d2.g&&S.d2.g<3?'<p class="small">Cerrar el diseño y empezar la obra se abre en la etapa 3 de la guía.</p>':conf?`<p><b>¿Cerrar el diseño?</b> Después ya no se puede cambiar: empieza la obra, mes a mes, desde abril de 2027.</p><div class="row"><button class="btn y" data-p2="obra">Sí, empezar la obra</button><button class="btn" data-p2="obra-no">Seguir diseñando</button></div>`
     :`<button class="btn y" data-p2="obra">Cerrar el diseño y empezar la obra</button>`}</div>`;
  return T;
}

// Los seis actores: un medidor cada uno. Tocar uno muestra por qué está así.
function actores(T){
  const A=d2act(S,T),a=actSel&&A[actSel],ac=actSel&&ACT2.find(x=>x.id===actSel);
  return `<h3 class="p2ah">Qué piensan los actores</h3><div class="p2a">${ACT2.map(x=>{const v=A[x.id].v,p=d2pos(v);
    return `<button class="p2m ${p==='a favor'?'si':p==='en contra'?'no':''}" data-p2="actor" data-x="${x.id}" aria-pressed="${actSel===x.id}" aria-label="${x.n}: ${v} de 100, ${p}. Ver por qué">
     <span>${x.sh}</span><i role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><b style="width:${v}%"></b></i><small>${p}</small></button>`}).join('')}</div>
   ${a?`<div class="p2why"><p><b>${ac.n}</b> (${a.v} de 100). Le importa: ${ac.q}.</p>${a.why.length?`<ul>${a.why.slice(0,6).map(([t,d])=>`<li class="${d>0?'si':'no'}"><span>${d>0?'+':'−'}${Math.abs(d)}</span> ${esc(t)}</li>`).join('')}</ul>`:'<p class="small">Por ahora nada lo mueve: sigue como con el estadio de hoy.</p>'}</div>`
     :'<p class="small">Tocá un actor para ver por qué piensa así. Es una simplificación para discutir en clase.</p>'}`;
}
// Efecto de una opción sobre los actores, en corto (por ejemplo: «Hinchas +5 · Vecinos −2»).
function fxTxt(o,tid){const f=tid==='oli'&&o.fxO?o.fxO:o.fx;if(!f)return '';const w=tid?TR2I[tid].f*W2:1;
  return ACT2.map(a=>{const d=f[a.id];if(!d)return '';const v=Math.round(d*(a.id==='pat'&&tid==='oli'?1:w));return v?`${a.sh} ${v>0?'+':'−'}${Math.abs(v)}`:''}).filter(Boolean).join(' · ')}
const opt=(k,o,on,tr,f)=>{
  const ok=!tr||d2ok(tr,o),why=ok?'':o.need.includes('ref')?'Hay que reformar o reconstruir':'Hay que reconstruir',
    c=o.c*f,m=o.m?Math.max(1,Math.ceil(o.m*f)):0;
  return `<button class="opt p2o" data-p2="${k}" data-x="${o.id}" aria-pressed="${on}" ${ok?'':'disabled'}><b>${o.n}</b><span>${o.d}</span>
   <em>${ok?`${c?usd(Math.round(c*10)/10):'sin costo'}${m?` · ${mes(m)}`:''}${o.k?` · ${o.k>0?'+':'−'}${Math.round(Math.abs(o.k)*100)}% lugares`:''}${o.kn?` · ${lug(o.kn)} lugares`:''}`:why}</em>${ok&&fxTxt(o,k==='torre'?null:tri)?`<small class="p2fx">${fxTxt(o,k==='torre'?null:tri)}</small>`:''}</button>`;
};

// Pestaña «Alrededor»: los servicios para ubicar y los ya ubicados.
function pintaAlr(T){
  const sv=S.d2.serv;
  q('#p2f').innerHTML=`<p class="p2h">Ubicá servicios alrededor del estadio: tocá <b>Ubicar</b> y después el lugar en el mapa. Se hacen con otras cuadrillas, al mismo tiempo que las tribunas.</p>
   <h3>Para ubicar</h3><div class="opts">${SERV2.map(o=>{const n=svN(S,o.id),full=n>=o.max;return `<div class="opt p2s"><div><b>${o.n}</b><span>${esc(o.d)}</span><em>${usd(o.c)} · ${mes(o.m)} · ${n} de ${o.max}</em>${o.fx?`<small class="p2fx">${fxTxt(o,null)}</small>`:''}</div><button class="btn" data-p2="ubicar" data-x="${o.id}" ${full?'disabled':''} aria-label="Ubicar ${o.n}">${full?'Completo':'Ubicar'}</button></div>`}).join('')}</div>
   <h3>Ubicados</h3>${sv.length?`<ul class="p2u">${sv.map((v,i)=>`<li class="${i===svSel?'on':''}"><button class="p2ul" data-p2="svsel" data-x="${i}">${SERV2I[v.t].n}</button><button class="btn" data-p2="quitar" data-x="${i}" aria-label="Quitar ${SERV2I[v.t].n}">Quitar</button></li>`).join('')}</ul>`:'<p class="small">Todavía no ubicaste ninguno.</p>'}
   <div class="p2r"><small>Alrededor</small><b>${usd(T.cS)}${T.mS?` · hasta ${mes(T.mS)}`:''}</b></div>`;
}
// ───── Obra 2030: plan del mes, imprevisto y parte ─────
const FR={torre:'Torre de los Homenajes',sv:'Alrededor del estadio'},frN=f=>TR2I[f]?.sh||FR[f];
const pc=x=>`${Math.round(x*100)} %`;
const barra=(v,v0)=>`<i class="p2bar2" aria-hidden="true">${v0!=null?`<b class="v0" style="width:${v0}%"></b>`:''}<b style="width:${v}%"></b></i>`;
const PART=['Sin partidos en el estadio','Partidos del campeonato','Un partido grande'];
function cabecera(){
  const O=S.o2,T=d2tot(S),u=O.fin>0?O.fin:O.m+(O.fase==='parte'?1:0),mal=O.gasto>O.pres;
  q('#p2t').innerHTML=`<p class="p2nom">${S.d2.nombre?`<b>${esc(S.d2.nombre)}</b> · `:''}${usd(T.c)} · ${lug(T.cap)} lugares</p>
   <div class="kp p2k">
   <div class="${u>PLAZO2?'p2mal':''}"><small>Mes</small><b>${Math.min(u+(O.fase==='plan'?1:0),99)} de ${PLAZO2}</b><span>${S.ph==='fin2'?'obra cerrada':mesTxt(O.m)}</span></div>
   <div><small>Avance</small><b>${pc(o2pct(S))}</b><span>de toda la obra</span></div>
   <div class="${mal?'p2mal':''}"><small>Gastado</small><b>${usd(Math.round(O.gasto*10)/10)}</b><span>de ${usd(O.pres)} aprobados</span></div></div>
   ${actores(T)}`;
}
function evCard(){const O=S.o2;if(!O.ev)return '';const e=EV2[O.ev];
  return `<div class="p2ev${e.saga?' sagap':''}" role="group" aria-label="Imprevisto"><h3>${e.saga?SAGA2:'Imprevisto: '}${esc(e.t)}</h3><p>${e.b}</p>
   <div class="opts">${e.o.map((o,i)=>`<button class="opt p2o" data-p2="elegir" data-x="${i}"><b>${esc(o.t)}</b>${o.d?`<span>${esc(o.d)}</span>`:''}</button>`).join('')}</div></div>`}
function pintaPlan(){
  const O=S.o2,pend=TR2.filter(t=>o2pend(S,t.id)),nc=pend.filter(t=>O.cerr[t.id]).length,
    otros=['torre','sv'].filter(f=>O.obras.some(o=>o.f===f));
  q('#p2f').innerHTML=`<p class="p2h"><b>Planificá ${mesTxt(O.m)}.</b> Elegí qué tribunas se cierran al público para trabajar y a qué ritmo. Después corré el mes.</p>
   ${evCard()}
   <h3>Este mes en el estadio</h3><p class="small">${PART[O.cal[O.m]]}${O.cal[O.m]&&nc>=3?': con tres o más tribunas cerradas, los hinchas y la AUF se van a quejar':''}. ${O.clima<.95?'El pronóstico anuncia algunos días de lluvia.':'El pronóstico es bueno.'}</p>
   <h3>Tribunas</h3><p class="small">Una tribuna solo avanza si está cerrada al público.</p>
   <div class="p2frs">${TR2.map(t=>{const a=o2actual(S,t.id),p=o2pct(S,t.id),on=O.cerr[t.id],pe=o2pend(S,t.id);
     return `<div class="p2fr"><div><b>${t.sh}</b><span>${pe&&a?`${esc(a.n.split(': ')[1])} · ${pc(p)}`:'Terminada'}</span>${barra(p*100)}</div>
      <button class="btn${on?' on':''}" data-p2="cerrar" data-x="${t.id}" aria-pressed="${on}" ${pe?'':'disabled'}>${pe?on?'Cerrada para la obra':'Abierta al público':'Abierta'}</button></div>`}).join('')}
    ${otros.map(f=>{const p=o2pct(S,f);return `<div class="p2fr"><div><b>${frN(f)}</b><span>${p<1?`${pc(p)} · no hace falta cerrar nada`:'Terminado'}</span>${barra(p*100)}</div></div>`}).join('')}</div>
   ${pend.length&&!nc?'<p class="small p2aviso">Ninguna tribuna está cerrada: este mes no avanzan las tribunas.</p>':''}
   <h3>Ritmo de trabajo</h3><div class="opts">${Object.entries(RITMO2).map(([k,r])=>`<button class="opt p2o" data-p2="ritmo" data-x="${k}" aria-pressed="${O.ritmo===+k}"><b>${r.n}</b><span>${r.d}</span>${r.k>1?`<em>Lo que se avanza cuesta un ${Math.round((r.k-1)*100)} % más</em>`:''}</button>`).join('')}</div>
   <div class="p2r p2run"><button class="btn y" data-p2="mes" ${O.ev?'disabled':''}>Correr ${mesTxt(O.m)}</button>${O.ev?'<small>Primero decidí qué hacer con el imprevisto.</small>':''}</div>`;
}
function pintaParte(){
  const O=S.o2,p=O.partes[O.partes.length-1],ok=O.fin>0&&O.fin<=PLAZO2;
  const cierre=O.fin===-1?'':O.fin===-2?`<div class="p2fin no"><b>La obra no terminó.</b> Pasaron ${PLAZO2+(O.m+1-PLAZO2)} meses y todavía falta un ${100-p.total} %.</div>`
    :ok?`<div class="p2fin si"><b>¡Obra terminada en ${O.fin} meses!</b> Llega a tiempo para el centenario de 2030.</div>`
    :`<div class="p2fin no"><b>Obra terminada, pero tarde:</b> ${O.fin} meses, ${O.fin-PLAZO2} más que el plazo.</div>`;
  q('#p2f').innerHTML=`<h3 class="p2ph">Parte de obra · ${p.fecha}</h3>${cierre}
   <ul class="p2av">${Object.entries(p.avance).map(([f,a])=>`<li><span>${frN(f)}</span>${barra(a.ahora,a.antes)}<b>${a.ahora} %</b><small>${a.ahora>a.antes?`+${a.ahora-a.antes}`:a.ahora>=100?'listo':'sin avance'}</small></li>`).join('')}</ul>
   <div class="kp p2k"><div><small>Este mes</small><b>${usd(p.gastoMes)}</b><span>${p.ritmo.toLowerCase()}</span></div><div><small>Toda la obra</small><b>${p.total} %</b><span>de avance</span></div><div class="${p.gasto>p.pres?'p2mal':''}"><small>Gastado</small><b>${usd(Math.round(p.gasto*10)/10)}</b><span>de ${usd(p.pres)}</span></div></div>
   <h3>Qué frenó la obra</h3>${p.motivos.length?`<ul class="p2mot">${p.motivos.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:'<p class="small">Nada: fue un mes sin demoras.</p>'}
   <div class="p2r p2run"><button class="btn y" data-p2="seguir">${O.fin!==-1?'Cerrar la obra':`Planificar ${mesTxt(O.m+1)}`}</button></div>`;
}
function pintaFin(){
  const O=S.o2,ok=O.fin>0&&O.fin<=PLAZO2;
  q('#p2f').innerHTML=`<h3 class="p2ph">La obra quedó cerrada</h3>
   <div class="p2fin ${ok?'si':'no'}">${O.fin>0?`Terminaste en <b>${O.fin} meses</b>${ok?', a tiempo para 2030':`, ${O.fin-PLAZO2} más que el plazo`}.`:'La obra no llegó a terminarse.'} Gastaste ${usd(Math.round(O.gasto*10)/10)} de ${usd(O.pres)} aprobados.</div>
   <div class="p2r p2run"><button class="btn y" data-p2="cierre">Ver el cierre</button></div>`;
}
function pintaObra(){cabecera();const O=S.o2;if(S.ph==='fin2')return pintaFin();O.fase==='parte'?pintaParte():pintaPlan()}

const GT=['','Las tribunas','El entorno','La obra','El cierre'];
function pintaGuia(){
  const G=d2guia(S),el=q('#p2g');if(!el)return;el.hidden=!G.g;if(!G.g){el.innerHTML='';return}
  const tx={1:G.ok?'Bien: cada decisión le importa distinto a cada actor. Podés seguir probando o pasar a la etapa siguiente.':'Elegí qué hacer con una tribuna: conservarla, reformarla o reconstruirla, y si lleva techo. Mirá cómo se mueven los medidores de arriba y tocá uno para ver por qué.',
    2:G.ok?'Ya ubicaste tres servicios. Mirá cuánto suman al costo y a quién le gustan.':`En «Alrededor», ubicá tres servicios en el mapa: transporte, verde, energía, comercios… Llevás ${G.n} de ${G.sv}.`,
    3:S.o2?'Cada mes elegís qué tribunas cerrar al público para trabajar y a qué ritmo. Cerrar adelanta la obra, pero los partidos se siguen jugando. Si aparece un imprevisto, leé bien las dos opciones antes de elegir.':'Cuando tu diseño esté listo, cerralo con el botón de abajo. Después dirigís la obra mes a mes, desde abril de 2027.',
    4:'Seguí hasta terminar la obra. Al final vas a ver tarjetas con cómo quedó cada actor y vas a escribir la memoria de tu proyecto.'}[G.g];
  el.innerHTML=`<b>Etapa ${G.g} de 4 · ${GT[G.g]}.</b> ${tx}${G.ok&&G.g<3?` <button class="btn y" data-p2="guia">Siguiente: ${GT[G.g+1].toLowerCase()}</button>`:''}`;
}
function pintaSalir(){const b=q('#w-dis [data-p2=salir]');if(b)b.textContent=salir?'¿Seguro? Se pierde este proyecto. Tocá de nuevo':'Volver al inicio'}
function pinta(){
  if(!S||S.acto!==2||!S.d2||!q('#w-dis'))return;
  pintaGuia();pintaSalir();{const a=q('#w-dis [data-x=alr]'),lk=S.d2.g===1;if(a){a.disabled=lk;a.title=lk?'Se abre en la etapa 2 de la guía':''}if(lk&&tri==='alr')tri='oli'}
  const ob=S.ph==='obra'||S.ph==='fin2',w=q('#w-dis');w.classList.toggle('obra',ob);
  q('#w-dis-t').textContent=ob?'La obra de tu proyecto':'Tu proyecto';const cb=q('.p2b span');if(cb)cb.textContent=ob?'Obra':'Proyecto';
  if(ob)return pintaObra();
  const T=totales();
  for(const b of document.querySelectorAll('#w-dis .tabs button'))b.setAttribute('aria-selected',b.dataset.x===tri);
  if(tri==='alr')return pintaAlr(T);
  const t=TR2I[tri],tr=S.d2.trib[tri],r=T.tr[tri];
  q('#p2f').innerHTML=`<p class="p2h"><b>${t.n}.</b> ${esc(t.h)} Hoy tiene unos ${lug(t.cap)} lugares.</p>
   <h3>Qué hacer con la tribuna</h3><div class="opts">${INT2.map(o=>opt('int',o,tr.int===o.id,null,t.f)).join('')}</div>
   <h3>Techo</h3><div class="opts">${TECHO2.map(o=>opt('techo',o,tr.techo===o.id,tr,t.f)).join('')}</div>
   <h3>Butacas</h3><div class="opts">${BUT2.map(o=>opt('but',o,tr.but===o.id,tr,t.f)).join('')}</div>
   <h3>Accesibilidad</h3><p class="small">Podés sumar las tres.</p><div class="opts">${ACC2.map(o=>opt('acc',o,tr.acc.includes(o.id),null,t.f)).join('')}</div>
   ${tri==='oli'?`<h3>Torre de los Homenajes</h3><p class="small">No se puede demoler: es el símbolo del estadio. Se restaura con otra cuadrilla, al mismo tiempo que la tribuna.</p><div class="opts">${TORRE2.map(o=>opt('torre',o,S.d2.torre===o.id,null,1)).join('')}</div>`:''}
   <div class="p2r"><small>Esta tribuna</small><b>${usd(r.c)} · ${mes(r.m)} · ${lug(r.cap)} lugares</b></div>`;
}

export {init2,empezar2,entra2,elige2,pinta};
