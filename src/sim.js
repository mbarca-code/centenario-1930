// Simulación pura: sin DOM. Se puede correr en el navegador o en Node (tools/sim.mjs).
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST,ESC,FOTOS,ARCO} from './config.js';
import {d2fresh} from './sim2.js';

export let S=null;
export function setS(x){S=x}
// Ganchos hacia la interfaz: la simulación avisa, la UI decide cómo mostrar.
const H={toast(){},changed(){},ev(){},end(){},parte(){}};
export function hooks(h){Object.assign(H,h)}
const toast=(m,k='')=>H.toast(m,k);
// acto: 1 (la obra de 1930) o 2 (Tu Centenario 2030, en construcción).
function fresh(seed=(Math.random()*2147483647)|0,acto=1){
  const S0={v:7,acto,seed,seed0:seed,code:Math.random().toString(36).slice(2,8).toUpperCase(),ph:'intro',d:0,sp:0,spPrev:1,wasSp:0,guide:true,unl:{mats:false,tur:false,fin:false,all:false},fl:{},autoP:true,halt:false,
    // Ciclo semanal: fase 'plan' (tiempo detenido), 'run' (corre la semana) o 'parte' (resumen y reflexión).
    ciclo:false,fase:null,sem:null,parte:null,partes:[],dCash:0,dStrike:0,idleCash:0,idleStrike:0,idleFree:0,
    cash:200000,crews:4,tur:1,refl:false,wm:1,
    a:Object.fromEntries(OB.map(o=>[o.id,o.id==='tierra'?4:0])),done:Object.fromEntries(OB.map(o=>[o.id,0])),
    grow:0,sown:false,stock:{cem:0,hie:0,ari:0},ord:[],pm:{cem:1,hie:1,ari:1},pmu:{cem:0,hie:0,ari:0},lagx:0,lagu:0,
    loans:[],spent:{sal:0,mat:0,otr:0},don:0,fat:0,buf:[],strike:0,lonas:0,bonus:0,heat:0,safety:false,acc:0,bad:0,unpaid:false,
    esc:null,erre:null,fotos:[],arco:null,wx:[],sel:'tierra',ev:null,evq:[],evd:{},next:16,seen:{},log:[],snap:[],idleRain:0,idleMat:0,idleWait:0,rainDays:0,ready:-1,stat:{},tips:{}};
  // Acto 2: se parte del estadio terminado (el de hoy) y del diseño inicial. La obra del Acto 1 no corre.
  if(acto===2){for(const o of OB)S0.done[o.id]=o.q;S0.a=Object.fromEntries(OB.map(o=>[o.id,0]));S0.crews=0;S0.grow=GROW;S0.sown=true;S0.sel='oli';S0.guide=false;for(const k in S0.unl)S0.unl[k]=true;S0.d2=d2fresh()}
  return S0;
}
function rng(){let t=(S.seed=(S.seed+0x6D2B79F5)|0);t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
function wxGen(n){while(S.wx.length<=n){const i=S.wx.length,pv=S.wx[i-1];let p=(MB[dateOf(i).getMonth()]??.2)+(pv&&pv.r?.12:0);p=Math.min(.9,p);S.wx.push({p:Math.round(p*100)/100,r:rng()<p})}}
const freeC=()=>S.crews-OB.reduce((s,o)=>s+S.a[o.id],0);
const depsOk=o=>o.dep.every(([id,f])=>S.done[id]>=OBI[id].q*f-1e-6);
const depTxt=o=>o.dep.filter(([id,f])=>S.done[id]<OBI[id].q*f-1e-6).map(([id,f])=>OBI[id].sh+(f<1?' al '+f*100+'%':'')).join(', ');
const isDone=o=>S.done[o.id]>=o.q-1e-6&&(o.id!=='campo'||S.grow>=GROW);
const allDone=()=>OB.every(isDone);
const pctAt=(o,done,grow)=>o.id==='campo'?(done.campo/o.q)*.7+(grow/GROW)*.3:done[o.id]/o.q;
const pct=o=>pctAt(o,S.done,S.grow);
const mor=()=>1+S.buf.reduce((s,b)=>s+b.v,0);
const rateOf=o=>S.a[o.id]*o.r*TF[S.tur]*mor()*(S.bonus&&o.trib?1.15:1);
const payDay=()=>S.crews*WAGE*WF[S.tur]*S.wm;
const loanRate=(x=0)=>.06+S.loans.length*.01+x;

function log(t,m){S.log.push({d:S.d,fecha:fsh(Math.min(S.d,INAU)),tipo:t,detalle:m,caja:Math.round(S.cash)});H.changed()}
function pay(v,k){S.cash-=v;S.spent[k]+=v}
function buf(v,days){S.buf.push({v,u:S.d+days})}

function order(m,qty,disc=1){
  const cost=qty*MAT[m].p*S.pm[m]*disc;
  if(S.cash<cost){toast('No alcanza la caja para ese pedido.','bad');return false}
  pay(cost,'mat');S.fl[m]=1;const lag=MAT[m].lag+(m==='ari'?S.lagx:0);
  S.ord.push({m,q:qty,arr:S.d+lag});
  log('pedido',`${fq(m,qty)} de ${MAT[m].n.toLowerCase()} por ${M(cost)}; llega el ${fsh(S.d+lag)}`);
  toast(`Pedido: ${fq(m,qty)} de ${MAT[m].n.toLowerCase()}, llega el ${fsh(S.d+lag)}.`);
  return true;
}
function loan(lag=12,x=0){
  if(S.loans.length>=MAXL)return;
  const rate=loanRate(x);S.loans.push({amt:LOAN,rate,arr:S.d+lag,ok:false});
  log('finanzas',`Pidió un empréstito de ${M(LOAN)} al ${Math.round(rate*100)}%; llega el ${fsh(S.d+lag)}`);
  toast(`Empréstito aprobado: llega el ${fsh(S.d+lag)}.`);
}
function fireHalf(){
  const target=Math.ceil(S.crews/2);let over=S.crews-target-freeC();
  for(const o of [...OB].reverse()){while(over>0&&S.a[o.id]>0){S.a[o.id]--;over--}}
  log('personal',`Despidió ${S.crews-target} cuadrillas por falta de dinero`);S.crews=target;
}
function storm(){for(let i=S.d+1;i<=S.d+3;i++)S.wx[i]={p:.85,r:rng()<.85}}

const EV={
 empresas:{t:'Una empresa por cada tribuna',b:'Los cimientos están listos. En 1930 se adjudicó cada tribuna a una empresa constructora distinta, para que compitieran y no se atrasaran. Cobran más, pero avanzan más rápido.',
  o:[{t:'Adjudicar las tribunas a cuatro empresas',d:'Pagás $ 20.000. Las tribunas avanzan 15% más rápido.',f(){pay(20000,'otr');S.bonus=1}},{t:'Mantener una sola dirección de obra',d:'Sin costo extra.',f(){}}]},
 seguridad:{t:'Primer accidente en la obra',b:'Un obrero se lastimó en los andamios. La Comisión pregunta qué vas a hacer.',
  o:[{t:'Invertir en seguridad',d:'$ 5.000 en barandas, redes e iluminación. El riesgo de accidentes baja a la mitad.',f(){pay(5000,'otr');S.safety=true}},{t:'Seguir como estamos',d:'Sin costo. El riesgo sigue igual.',f(){}}]},
 sinplata:{t:'No alcanza para los jornales',b:'La caja no cubre los jornales. Sin pago, las cuadrillas no trabajan.',
  o:[{t:'Pedir un empréstito urgente',d:'$ 100.000 en 5 días, con 2 puntos más de interés.',f(){loan(5,.02)}},{t:'Despedir la mitad de las cuadrillas',d:'Bajan los jornales, pero también el avance.',f(){fireHalf()}},{t:'Esperar',d:'La obra queda parada hasta que entre dinero.',f(){}}]},
 vapor:{c:()=>S.ord.some(o=>o.m!=='ari'),t:'Temporal en el Río de la Plata',b:'El vapor con tus pedidos de cemento y hierro quedó retenido en el puerto.',
  o:[{t:'Esperar',d:'Los pedidos llegan 6 días más tarde.',f(){delay(6)}},{t:'Pagar un flete especial',d:'$ 3.000. Llegan solo 2 días más tarde.',f(){pay(3000,'otr');delay(2)}}]},
 suba:{c:()=>S.pm.cem===1,t:'Sube el cemento',b:'Los proveedores anuncian una suba del 20% durante los próximos 40 días.',
  o:[{t:'Comprar 10.000 bolsas antes de la suba',d:'Pagás $ 9.000 hoy.',f(){order('cem',10000)}},{t:'No comprar ahora',d:'Esperás a que bajen los precios.',f(){}}],after(){S.pm.cem=1.2;S.pmu.cem=S.d+40}},
 barato:{c:()=>!S.seen.barato&&S.d<INAU-60,t:'Cemento barato, sin certificado',b:'Un proveedor ofrece 10.000 bolsas un 35% más baratas. No tiene certificado de calidad.',
  o:[{t:'Comprar',d:'Pagás $ 5.850. Más adelante habrá una inspección.',f(){if(order('cem',10000,.65))S.bad=S.d+25}},{t:'Rechazar',d:'Seguís con tus proveedores.',f(){}}]},
 reclamo:{c:()=>S.tur>=2&&S.crews>=6,t:'Reclamo por el trabajo nocturno',b:'Los obreros de los turnos de tarde y noche piden un aumento y un día de descanso.',
  o:[{t:'Aceptar un aumento del 10%',d:'Los jornales suben y mejora el ánimo.',f(){S.wm*=1.1;buf(.06,30)}},{t:'Dar descanso los domingos',d:'Baja el cansancio, pero rinden 4% menos durante 30 días.',f(){S.fat=Math.max(0,S.fat-40);buf(-.04,30)}},{t:'Rechazar el reclamo',d:'Puede haber un paro.',f(){if(rng()<.5){S.strike=3;toast('Paro de 3 días en la obra.','bad');log('evento','Paro de 3 días')}else buf(-.08,20)}}]},
 temporal:{t:'Se anuncia un temporal',b:'Se esperan tres días seguidos de lluvia fuerte. Con lluvia no se puede hormigonar.',
  o:[{t:'Comprar lonas y toldos',d:'$ 2.500. Durante 30 días se puede hormigonar bajo lluvia, al 40%.',f(){pay(2500,'otr');S.lonas=S.d+30}},{t:'Seguir sin protección',d:'Sin costo.',f(){}}],after(){storm()}},
 prensa:{t:'Visita de la prensa',b:'Un diario quiere publicar una nota con fotos de la obra. Todo Montevideo sigue la carrera contra el tiempo.',
  o:[{t:'Abrir la obra a la prensa',d:'Sube el orgullo de las cuadrillas: rinden 6% más durante 15 días.',f(){buf(.06,15)}},{t:'Mejor no',d:'Nada cambia.',f(){}}]},
 colecta:{t:'Colecta popular',b:'Clubes y vecinos organizan una colecta para ayudar a terminar el estadio.',
  o:[{t:'Recibir la colecta',d:'Entra dinero a la caja.',f(){const v=4000+Math.floor(rng()*9)*1000;S.cash+=v;S.don+=v;toast(`La colecta juntó ${M(v)}.`);log('finanzas',`Colecta popular: ${M(v)}`)}}]},
 aridos:{c:()=>!S.lagu,t:'Falta pedregullo',b:'Las areneras de Montevideo no dan abasto con tanta demanda.',
  o:[{t:'Pagar 40% más durante 30 días',d:'Llega igual de rápido.',f(){S.pm.ari=1.4;S.pmu.ari=S.d+30}},{t:'Traer piedra de canteras de Canelones',d:'10% más cara y tarda 4 días más, durante 30 días.',f(){S.pm.ari=1.1;S.pmu.ari=S.d+30;S.lagx=4;S.lagu=S.d+30}}]},
 inspeccion:{t:'Inspección del cemento barato',b:'Llegaron los resultados de las pruebas del cemento sin certificado.',
  o:[{t:'Leer el informe',d:'',f(){
    const cand=OB.filter(o=>o.mat==='h'&&o.id!=='cim'&&S.done[o.id]>0).sort((a,b)=>S.done[b.id]-S.done[a.id])[0];
    if(cand&&rng()<.6){const lost=Math.min(S.done[cand.id],cand.q*.1);S.done[cand.id]-=lost;toast(`El cemento falló: hay que demoler ${n0(lost)} m³ de ${cand.n}.`,'bad');log('evento',`Inspección: se demolieron ${n0(lost)} m³ de ${cand.n}`)}
    else{toast('El cemento pasó la prueba.');log('evento','Inspección: el cemento barato pasó la prueba')}}}]},
 // Capa de la saga 1930 (ficción): la escultura que en la novela nunca se colocó. Las opciones dependen del tiempo que queda.
 escultura:{saga:1,t:'La proa vacía',
  get b(){return `La torre está terminada, pero su proa, que Scasso pensó como pedestal, está vacía. Ahí iba la <i>Alegoría de la Victoria</i> de José Luis Zorrilla de San Martín: una figura de unos 9 metros, con túnica y los brazos en alto. En 1930 no se colocó. En la novela <i>1930: El origen</i>, es uno de los huecos del pasado que Erre quiere reparar. ${S.d+ESC.lag<=INAU?'Todavía estás a tiempo.':'Ya no llega a tiempo para el 18 de julio.'}`},
  get o(){const no={t:'Dejar la proa vacía',d:'Como en 1930: no dio el tiempo y la plata no alcanzó.',f(){S.esc={st:'no',d:S.d}}};
   return S.d+ESC.lag<=INAU?[{t:'Encargar la escultura',d:`Pagás ${M(ESC.p)}. La fundición tarda ${ESC.lag} días y el montaje frena la obra: rinde ${Math.round(ESC.pen*100)}% menos durante ${ESC.dias} días.`,f(){pay(ESC.p,'otr');S.esc={st:'enc',d:S.d,u:S.d+ESC.lag}}},no]:[no]}},
 erre:{saga:1,html:1,t:'Un sobre sin remitente',
  b:`Llegó a la obra un sobre a tu nombre. Adentro hay una fotografía de la Torre de los Homenajes terminada, aunque todavía no se empezó, y una carta escrita a mano:<blockquote>Me llaman Erre. Viajo en el tiempo a través de las fotografías y necesito tu ayuda. En 1930 quedaron huecos: cosas que pudieron pasar y no pasaron. Te dejo anotados cuatro. Algunos se pueden reparar desde esta obra; otros, tal vez no. Mirá bien a tu alrededor: el pasado deja pistas.</blockquote>`,
  o:[{t:'Guardar el sobre en la libreta',d:'La libreta de Erre queda en los Cuadernos, arriba, junto al Libro de obra.',f(){S.erre={d:S.d}}}]},
 // Capa de la saga: el arco del primer gol (13 de julio, Pocitos). Solo aparece si se encontraron las tres fotos de Erre.
 arco:{saga:1,t:'El arco de Pocitos',
  // Si se inaugura antes del 13 de julio, la decisión llega igual, antes de inaugurar: se deja a alguien encargado para ese día.
  get b(){return S.d<MUND
   ?`El 13 de julio se va a jugar en el Estadio Pocitos el primer partido del Mundial, y ahí se va a hacer el primer gol de la historia de los Mundiales. Las fotos de Erre muestran lo que pasa después: el arco de ese gol se desarma y nadie sabe adónde va. En la novela <i>1930: El origen</i>, es uno de los huecos del pasado. Antes de inaugurar, podés dejar una cuadrilla encargada de ir a buscarlo ese día y guardarlo en el obrador.`
   :`Este 13 de julio se jugó en el Estadio Pocitos el primer partido del Mundial, y ahí se hizo el primer gol de la historia de los Mundiales. Las fotos de Erre muestran lo que viene después: el arco de ese gol se desarma y nadie sabe adónde va. En la novela <i>1930: El origen</i>, es uno de los huecos del pasado. Si mandás gente, lo pueden traer y guardar en el obrador. Pero faltan pocos días para el 18 de julio.`},
  get o(){const pre=S.d<MUND,ok=()=>toast('Saga 1930 · El arco del primer gol quedó guardado en el obrador. Reparaste un hueco del pasado.','saga');
   return[pre?{t:'Dejar una cuadrilla encargada del arco',d:`Pagás ${M(ARCO.p)} de carro. La obra ya está terminada, así que no la frena.`,f(){pay(ARCO.p,'otr');S.arco={st:'guardado',d:S.d};ok()}}
     :{t:'Mandar una cuadrilla a buscar el arco',d:`Pagás ${M(ARCO.p)} de carro y la obra rinde ${Math.round(ARCO.pen*100)}% menos durante ${ARCO.dias} días.`,f(){pay(ARCO.p,'otr');buf(-ARCO.pen,ARCO.dias);S.arco={st:'guardado',d:S.d};ok()}},
    {t:'No mandar a nadie',d:pre?'Como en 1930: nadie lo va a buscar y el arco se pierde.':'Como en 1930: la obra no puede parar y el arco se pierde.',f(){S.arco={st:'no',d:S.d}}}]}},
 estufas:{t:'Últimos días',b:'Faltan tres días para la inauguración. Con el frío de julio, el hormigón fresco tarda en secarse. En 1930 se usaron estufas.',
  o:[{t:'Usar estufas para secar el hormigón',d:'$ 6.000. El hormigón avanza 30% más rápido hasta el 18 de julio.',f(){pay(6000,'otr');S.heat=INAU+1}},{t:'No usar estufas',d:'Sin costo.',f(){}}]}
};
const LES=(t,b,li,k)=>({t,b:`${b}<ul>${li.map(x=>`<li>${x}</li>`).join('')}</ul>`,o:[{t:'Entendido',d:'',f(){S.unl[k]=true;H.changed()}}],les:1});
EV.L2=LES('Etapa 2 · Los materiales','La excavación avanza. Antes de volcar hormigón tiene que haber materiales en la obra.',
 ['Los materiales se piden en la <b>barraca</b>, el comercio de materiales que está frente a la entrada de la obra (botón «Barraca», abajo).','Receta: 1 m³ de hormigón armado lleva 7 bolsas de cemento, 0,9 m³ de arena y pedregullo y 60 kg de hierro.','Cada material tarda distinto: los áridos 2 días, el cemento 6 (viene de Buenos Aires) y el hierro 28 (es importado).','Los cimientos llevan 1.800 m³ de hormigón. ¿Cuánto cemento es eso? En la ficha de cada obra podés comprobar tu cálculo.'],'mats');
EV.L3=LES('Etapa 3 · Hormigón, lluvia y turnos','La excavación pasó la mitad. Cuando termine se podrán hacer los cimientos y el drenaje del campo: preparate.',
 ['Con lluvia no se puede hormigonar. Mirá el almanaque, arriba: muestra la lluvia de cada día.','Con reflectores se puede trabajar en 2 o 3 turnos: se avanza más, pero el turno noche rinde menos, cuesta más y cansa.','El césped tarda semanas en crecer después del drenaje, y en invierno crece más lento: conviene empezar temprano.','Desde ahora pueden aparecer imprevistos que te van a obligar a decidir.'],'tur');
EV.L4=LES('Etapa 4 · La plata','La caja empieza a bajar.',
 ['En 1929 se pensaba gastar 200.000 pesos; la obra terminó costando unos 800.000.','Podés pedir empréstitos de $ 100.000. Tardan 12 días en llegar y cada uno paga un punto más de interés.','Si no hay plata para los jornales, la obra se para.'],'fin');
EV.L5=LES('Etapa 5 · Las tribunas','Los cimientos están listos. Ahora se levanta el estadio.',
 ['Hay cuatro tribunas, la Torre de los Homenajes y los accesos. No alcanzan las cuadrillas para todo a la vez: elegí prioridades.','La torre se puede empezar cuando la Olímpica va por la mitad.','Para inaugurar hacen falta el campo listo, los accesos y tribunas terminadas para al menos 40.000 personas.'],'all');
const MIS=[
 ['Etapa 1 de 5 · Excavar','Organizá a la gente: contratá cuadrillas y ponelas a excavar.',[['Poné el tiempo en marcha (botón ▶, «Lento») o avanzá de a un día',()=>S.d>0],['Contratá cuadrillas en la Oficina de obra hasta tener 8',()=>S.crews>=8],['Asigná 8 cuadrillas a la excavación',()=>S.a.tierra>=8||S.done.tierra>=OBI.tierra.q]]],
 ['Etapa 2 de 5 · Materiales','Pedí materiales en la barraca antes de que termine la excavación.',[['Pedí cemento',()=>S.fl.cem],['Pedí hierro: tarda 28 días',()=>S.fl.hie],['Pedí arena y pedregullo',()=>S.fl.ari]]],
 ['Etapa 3 de 5 · Hormigón y clima','Arrancá los cimientos y el campo de juego.',[['Asigná cuadrillas a los cimientos',()=>S.a.cim>0||S.done.cim>=OBI.cim.q],['Asigná cuadrillas al campo de juego',()=>S.a.campo>0||S.done.campo>=OBI.campo.q],['Probá trabajar en 2 turnos (con reflectores)',()=>S.tur>=2]]],
 ['Etapa 4 de 5 · La plata','Controlá en qué se va el dinero.',[['Tocá la caja, abajo a la derecha, para ver las finanzas',()=>S.fl.fin],['Pedí un empréstito antes de quedarte sin caja',()=>S.loans.length>0]]],
 ['Etapa 5 de 5 · Las tribunas','Repartí las cuadrillas y llegá a tiempo.',[['Trabajá en al menos dos tribunas',()=>OB.filter(o=>o.trib&&(S.a[o.id]>0||S.done[o.id]>=o.q)).length>=2],['Empezá la Torre de los Homenajes',()=>S.a.torre>0||S.done.torre>0],['Empezá los accesos y vestuarios',()=>S.a.acc>0||S.done.acc>0]]]
];
const stageN=()=>!S.guide?-1:S.unl.all?4:S.unl.fin&&S.unl.tur?3:S.unl.tur?2:S.unl.mats?1:0;
const vis=o=>!S.guide||o.id==='tierra'||(o.id==='cim'&&S.unl.mats)||(o.id==='campo'&&S.unl.tur)||S.unl.all;
function autoPause(m){
  // En el ciclo semanal nada frena la semana salvo los imprevistos; solo se avisa.
  if(S.ciclo){if(!/^terminó/.test(m))toast(m[0].toUpperCase()+m.slice(1)+'.','bad');return}
  if(S.autoP&&S.sp){S.sp=0;S.halt=true;toast('Pausa: '+m,'tip')}else if(S.autoP)S.halt=true}
const POOL=['vapor','suba','barato','reclamo','temporal','prensa','colecta','aridos'];
function delay(n){for(const o of S.ord)if(o.m!=='ari')o.arr+=n}
// Las tres fotos de Erre: cada una abre un fragmento (ficción) y un dato histórico (con fuente en docs/HISTORIA.md).
FOTOS.forEach((f,i)=>{EV['foto'+i]={saga:1,html:1,t:f.t,get b(){return `${f.b}<p class="small"><b>Dato histórico:</b> ${f.h}</p>`},
  get o(){const n=S.fotos.length,N=FOTOS.length;return[{t:'Guardar la foto en la libreta',d:n<N?`Llevás ${n} de ${N}. Las otras están escondidas en el mapa.`:S.d>=MUND?'Tenés las tres. Ya sabés qué pasa con el arco.':'Tenés las tres. Ahora hay que esperar al 13 de julio, el día del primer partido.',f(){}}]}}});

// Cada aviso guarda el día en que pasó: dentro de tick() es el día que se está jugando (S.d todavía no avanzó);
// fuera de tick(), el día que muestra el almanaque (el lunes si se está planificando, si no el último día jugado).
let ticking=false,endAfter=false; // endAfter: inaugurar apenas se responda la decisión del arco
const today=()=>ticking||(S.ciclo&&S.fase==='plan')?S.d:Math.max(0,S.d-1);
function queue(id){if(!S.evq.includes(id)&&S.ev!==id){S.evq.push(id);(S.evd||(S.evd={}))[id]=today()}}
function pickEv(){const ok=POOL.filter(id=>(!EV[id].c||EV[id].c())&&(S.seen[id]||0)<2);return ok.length?ok[Math.floor(rng()*ok.length)]:null}
// Abre el próximo evento de la cola. En el ciclo semanal, las explicaciones de etapa esperan
// a la planificación del lunes, cuando ya se pueden usar sus controles.
const evOk=id=>!(S.ciclo&&S.fase!=='plan'&&EV[id].les);
function pump(){if(S.ev)return false;const i=S.evq.findIndex(evOk);if(i<0)return false;startEv(S.evq.splice(i,1)[0]);return true}

/* ---------- ciclo semanal ---------- */
// Semanas de lunes a domingo. La primera es corta (el 3/9/1929 fue martes) y la última termina el 18 de julio.
const weekEnd=d=>d>=INAU||dateOf(d).getDay()===0;
function lastDay(d){while(!weekEnd(d))d++;return d}
const counters=()=>({done:{...S.done},grow:S.grow,spent:{...S.spent},cash:S.cash,acc:S.acc,logN:S.log.length,
  rainDays:S.rainDays,dCash:S.dCash,dStrike:S.dStrike,idleRain:S.idleRain,idleMat:S.idleMat,idleWait:S.idleWait,idleCash:S.idleCash,idleStrike:S.idleStrike,idleFree:S.idleFree});
function openWeek(){S.sem={n:(S.sem?S.sem.n:0)+1,d0:S.d,d1:lastDay(S.d),base:counters()}}
function planWeek(){S.fase='plan';S.sp=0;wxGen(S.sem.d1+1);pump();H.changed()}
function closeWeek(){
  const p=weekSum();p.pregunta=pickQ(p);S.parte=p;S.fase='parte';S.sp=0;
  openWeek(); // la semana siguiente se mide desde ahora: lo que se decida en el parte o el lunes ya cuenta para ella
  H.parte();H.changed();
}

function accident(){
  S.acc++;pay(800,'otr');buf(-.05,7);
  toast('Accidente en la obra. La obra paga la atención del obrero.','bad');log('accidente',`Accidente número ${S.acc}`);
  if(S.acc===1&&!S.safety)queue('seguridad');
}
function onDone(o){
  const fr=S.a[o.id];S.a[o.id]=0;autoPause(`terminó ${o.n}`);
  if(o.id==='campo'){S.sown=true;pay(1500,'otr');toast('Drenaje terminado: se sembró el césped.');log('hito','Drenaje terminado; se sembró el césped')}
  else{toast(`Terminada: ${o.n}.${fr?` ${fr} cuadrilla${fr>1?'s':''} quedan libres.`:''}`);log('hito',`Terminada: ${o.n}`)}
  if(o.id==='cim'){if(S.guide&&!S.unl.all)queue('L5');queue('empresas')}
  if(o.id==='torre'){const m='Dato histórico: la torre tiene nueve balcones, uno por cada franja de la bandera.';toast(m,'hist');log('historia',m);if(!S.esc)queue('escultura')}
}
function snap(){S.snap.push({d:S.d,fecha:fsh(S.d),avance:Object.fromEntries(OB.map(o=>[o.id,Math.round(pct(o)*100)])),caja:Math.round(S.cash),cuadrillas:S.crews,turnos:S.tur,stock:{cem:Math.round(S.stock.cem),hie:Math.round(S.stock.hie*10)/10,ari:Math.round(S.stock.ari)}})}

function tick(){
  ticking=true;const d=S.d;wxGen(d+4);const w=S.wx[d];
  if(w.r)S.rainDays++;
  for(const k in S.pmu)if(S.pmu[k]&&d>=S.pmu[k]){S.pm[k]=1;S.pmu[k]=0}
  if(S.lagu&&d>=S.lagu){S.lagx=0;S.lagu=0}
  S.buf=S.buf.filter(b=>b.u>d);
  for(const o of S.ord)if(o.arr<=d){S.stock[o.m]+=o.q;o.in=1;toast(`Llegó: ${fq(o.m,o.q)} de ${MAT[o.m].n.toLowerCase()}.`)}
  S.ord=S.ord.filter(o=>!o.in);
  for(const l of S.loans)if(!l.ok&&l.arr<=d){l.ok=true;S.cash+=l.amt;toast(`Entró el empréstito: ${M(l.amt)}.`);log('finanzas',`Entró el empréstito de ${M(l.amt)}`)}
  const p=payDay();let work=true,why='';
  if(S.cash>=p){pay(p,'sal');S.unpaid=false;S.idleFree+=freeC()}else{work=false;why='Parada: no hay plata para jornales';S.dCash++;if(!S.unpaid){S.unpaid=true;queue('sinplata')}}
  if(work&&S.strike>0){work=false;why='Parada: paro de obreros';S.strike--;S.dStrike++}
  const prev=S.stat;S.stat={};
  for(const o of OB){
    const a=S.a[o.id],rem=o.q-S.done[o.id];
    if(rem<=1e-6){S.stat[o.id]=o.id==='campo'&&S.grow<GROW?'Creciendo el césped':'Terminada';continue}
    if(!depsOk(o)){S.stat[o.id]='Esperando: '+depTxt(o);S.idleWait+=a;continue}
    if(!a){S.stat[o.id]='Sin cuadrillas';continue}
    if(!work){S.stat[o.id]=why;if(S.unpaid)S.idleCash+=a;else S.idleStrike+=a;continue}
    let f=1;if(w.r){f=o.rain;if(!f&&S.lonas>d)f=.4}
    if(!f){S.stat[o.id]='Detenida por lluvia';S.idleRain+=a;continue}
    let amt=rateOf(o)*f*(S.heat>d&&o.mat==='h'?1.3:1);
    amt=Math.min(amt,rem);let st=w.r?'Trabajando bajo lluvia':'Trabajando';
    if(o.mat){
      const need=o.mat==='h'?REC:DREN;let lim=Infinity,miss='';
      for(const k in need){const c=S.stock[k]/need[k];if(c<lim){lim=c;miss=k}}
      if(lim<amt){S.idleMat+=a*(1-lim/amt);amt=Math.max(0,lim);st='Falta '+MAT[miss].n.toLowerCase();if(!/^Falta/.test(prev[o.id]||''))autoPause(`${st.toLowerCase()} en ${o.n}`)}
      for(const k in need)S.stock[k]=Math.max(0,S.stock[k]-amt*need[k]);
    }
    S.done[o.id]+=amt;S.stat[o.id]=st;
    if(S.done[o.id]>=o.q-1e-6){S.done[o.id]=o.q;onDone(o)}
  }
  if(S.sown&&S.grow<GROW){const m=dateOf(d).getMonth();S.grow=Math.min(GROW,S.grow+(w.r?1.5:1)*(m===5||m===6?.6:1));if(S.grow>=GROW){toast('El césped está listo para jugar.');log('hito','Césped listo')}}
  S.fat=Math.max(0,Math.min(100,S.fat+(S.tur===3?.9:S.tur===2?.35:-1.5)));
  if(work){const wk=OB.reduce((s,o)=>s+(/^(Trabajando|Falta)/.test(S.stat[o.id])?S.a[o.id]:0),0);
    if(rng()<wk*(.0004+S.fat*.00002)*(S.tur===3?1.6:1)*(S.safety?.5:1))accident()}
  if(S.ready<0&&allDone()){S.ready=d;toast('¡El estadio está terminado! Podés inaugurarlo cuando quieras.','hist');log('hito','Estadio terminado')}
  for(const h of HIST)if(h.d===d){toast(h.m,'hist');log('historia',h.m)}
  if(!S.erre&&d>=6)queue('erre');
  if(d>=MUND&&S.fotos.length===FOTOS.length&&!S.arco)queue('arco');
  if(S.esc&&S.esc.st==='enc'&&d>=S.esc.u){S.esc.st='puesta';S.esc.d=d;buf(-ESC.pen,ESC.dias);toast('Saga 1930 · Llegó la Alegoría de la Victoria y se monta en la proa. Reparaste un hueco del pasado.','saga');log('saga','Se colocó la escultura de Zorrilla en la proa de la torre')}
  if(d===MUND){if(allDone())toast('Empieza el Mundial y el estadio está pronto. Le ganaste a 1930.','hist');else toast('Empieza el Mundial. Como en 1930, los primeros partidos se juegan en Pocitos y el Parque Central mientras sigue la obra.','hist');log('historia','13 de julio: empieza el Mundial')}
  if(d===8&&!S.guide&&!S.tips.a&&!S.ord.length){S.tips.a=1;toast('Mientras se excava, pensá en los materiales: el hierro tarda casi un mes en llegar.','tip')}
  if(!S.guide&&!S.tips.b&&S.done.tierra>OBI.tierra.q*.75&&!S.stock.cem&&!S.ord.some(o=>o.m==='cem')){S.tips.b=1;toast('La excavación va por el 75%. Los cimientos necesitan cemento, hierro y áridos.','tip')}
  if(d%7===0)snap();
  if(S.bad&&d>=S.bad){S.bad=0;queue('inspeccion')}
  if(d===INAU-3&&!allDone())queue('estufas');
  if(S.guide){
    if(!S.unl.mats&&(S.done.tierra>=OBI.tierra.q*.3||d>=40))queue('L2');
    if(!S.unl.tur&&S.done.tierra>=OBI.tierra.q*.55)queue('L3');
    if(!S.unl.fin&&S.unl.tur&&(S.cash<70000||S.done.cim>=OBI.cim.q*.5))queue('L4');
    if(!S.unl.fin&&S.cash<50000)queue('L4');
    if(!S.unl.all&&S.done.cim>=OBI.cim.q)queue('L5');
  }
  if(d>=S.next){if(S.unl.tur){const e=pickEv();if(e)queue(e)}S.next=d+15+Math.floor(rng()*12)}
  ticking=false;S.d++;H.changed();
  if(S.ciclo&&S.fase==='run'&&weekEnd(d)&&d<INAU)closeWeek();
  if(S.d>INAU){end();return}
  pump();
}

function startEv(id){
  S.ev=id;if(!S.evOpen){S.wasSp=S.sp;S.evOpen=1}if(S.sp)S.spPrev=S.sp;S.sp=0;S.halt=true;S.seen[id]=(S.seen[id]||0)+1;H.ev(id);
}
function choose(i){
  const e=EV[S.ev],o=e&&e.o[i];if(!o)return false;
  o.f();if(e.after)e.after();
  log(e.les?'etapa':'decisión',e.les?e.t:`${e.t}: ${o.t}`);S.ev=null;
  if(endAfter&&!S.evq.length){endAfter=false;S.evOpen=0;end();return true}
  if(!pump()){S.sp=S.ciclo&&S.fase!=='run'?0:(S.wasSp||0);S.evOpen=0;H.ev(null)}
  H.changed();return true;
}
function begin(guided,ciclo=false){
  S.ph='play';S.sp=0;S.spPrev=1;S.guide=guided;S.ciclo=!!ciclo;if(!guided)for(const k in S.unl)S.unl[k]=true;
  log('inicio',`Comienza la partida ${S.code} (${guided?'con guía':'modo libre'}, ${S.ciclo?'por semanas':'tiempo continuo'})`);
  if(S.ciclo){openWeek();planWeek()}
  H.changed();
}
// Acciones que cambian el plan: en el ciclo semanal solo se pueden hacer mientras se planifica.
const PLAN=['as','un','hire','fire','tur','refl','buy','loan','inaug'];
const running=()=>S.ph==='play'&&(!S.ciclo||S.fase==='run');
function act(a,x,y){
  if(S.ciclo&&PLAN.includes(a)&&S.fase!=='plan'){toast('Durante la semana no se puede cambiar el plan. El lunes vas a poder.','tip');return}
  if(a==='sp'){if(!running())return;S.sp=+x;if(S.sp)S.spPrev=S.sp}
  else if(a==='step'){if(!running()||S.ev)return;S.sp=0;for(let i=0;i<+x;i++){if(!running()||S.ev)break;S.halt=false;tick();if(S.halt&&!S.ciclo)break}}
  else if(a==='semana'){if(S.ph!=='play'||!S.ciclo||S.fase!=='plan'||S.ev)return;
    const asg=OB.filter(o=>S.a[o.id]).map(o=>`${o.sh} ${S.a[o.id]}`).join(', ')||'ninguna obra';
    log('plan',`Semana ${S.sem.n}: ${S.crews} cuadrillas (${asg}; ${freeC()} libres), ${S.tur} turno${S.tur>1?'s':''}`);
    S.fase='run';S.sp=S.spPrev||1}
  else if(a==='parte'){if(S.ph!=='play'||!S.ciclo||S.fase!=='parte'||S.ev)return;answer(x)}
  else if(a==='auto'){S.autoP=!S.autoP}
  else if(a==='as'){const o=OBI[x];if(vis(o)&&freeC()>0&&S.a[x]<o.max&&S.done[x]<o.q-1e-6){S.a[x]++;log('asignación',`+1 cuadrilla a ${o.n} (quedan ${S.a[x]})`)}}
  else if(a==='un'){if(S.a[x]>0){S.a[x]--;log('asignación',`−1 cuadrilla de ${OBI[x].n} (quedan ${S.a[x]})`)}}
  else if(a==='hire'){if(S.crews<MAXC&&S.cash>=HIRE){S.crews++;pay(HIRE,'otr');log('personal',`Contrató una cuadrilla (total ${S.crews})`)}}
  else if(a==='fire'){if(freeC()>0){S.crews--;log('personal',`Despidió una cuadrilla (total ${S.crews})`)}}
  else if(a==='tur'){const n=+x;if(S.guide&&!S.unl.tur)return;if(n>1&&!S.refl){toast('Para trabajar de tarde y de noche, primero instalá los reflectores.','bad');return}if(n!==S.tur){S.tur=n;log('turnos',`Pasó a ${n} turno${n>1?'s':''}`)}}
  else if(a==='refl'){if(!S.refl&&S.cash>=REFL){S.refl=true;pay(REFL,'otr');log('personal','Instaló reflectores para trabajar de noche');toast('Reflectores instalados: ya se puede trabajar en 2 o 3 turnos.')}}
  else if(a==='buy'){order(x,+y)}
  else if(a==='loan'){loan()}
  else if(a==='inaug'){if(!allDone())return;
    // Con las tres fotos de Erre y sin decidir el arco, primero llega esa decisión y después se inaugura.
    if(S.fotos.length===FOTOS.length&&!S.arco){endAfter=true;queue('arco');pump();return}end()}
  else if(a==='foto'){const i=+x;if(S.ph!=='play'||!S.erre||!FOTOS[i]||S.fotos.includes(i))return;S.fotos.push(i);log('saga',`Encontró una foto de Erre (${S.fotos.length} de ${FOTOS.length})`);
    queue('foto'+i);if(S.fotos.length===FOTOS.length&&S.d>=MUND&&!S.arco)queue('arco');pump()}
  H.changed();
}
function result(){
  const cap=OB.filter(o=>o.seats&&isDone(o)).reduce((s,o)=>s+o.seats,0);
  const hab=S.grow>=GROW&&isDone(OBI.acc)&&cap>=40000;
  const all=allDone(),interest=S.loans.filter(l=>l.ok).reduce((s,l)=>s+l.amt*l.rate,0);
  const total=S.spent.sal+S.spent.mat+S.spent.otr+interest;
  const tier=all&&S.ready>=0&&S.ready<MUND?'A':hab?'B':'C';
  return {cap,hab,all,interest,total,tier,ready:S.ready};
}
/* ---------- parte de obra ---------- */
// Resumen de la semana que termina: compara el estado actual con la foto tomada al empezarla.
function weekSum(){
  const b=S.sem.base,r=x=>Math.round(x);
  const avance={};
  for(const o of OB){const de=r(pctAt(o,b.done,b.grow)*100),a=r(pct(o)*100);if(de!==a)avance[o.id]={obra:o.sh,de,a}}
  const g=k=>r(S.spent[k]-b.spent[k]);
  const gasto={jornales:g('sal'),materiales:g('mat'),otros:g('otr')};gasto.total=gasto.jornales+gasto.materiales+gasto.otros;
  return {semana:S.sem.n,desde:fsh(S.sem.d0),hasta:fsh(Math.max(S.sem.d0,S.d-1)),dias:S.d-S.sem.d0,avance,gasto,
    caja:{inicio:r(b.cash),fin:r(S.cash)},
    dias_perdidos:{lluvia:S.rainDays-b.rainDays,sin_plata:S.dCash-b.dCash,paro:S.dStrike-b.dStrike},
    jornadas_perdidas:{lluvia:r(S.idleRain-b.idleRain),material:r(S.idleMat-b.idleMat),esperando:r(S.idleWait-b.idleWait),
      sin_plata:r(S.idleCash-b.idleCash),paro:r(S.idleStrike-b.idleStrike),sin_obra:r(S.idleFree-b.idleFree)},
    accidentes:S.acc-b.acc,
    hechos:S.log.slice(b.logN).filter(l=>['decisión','evento','accidente','hito','historia'].includes(l.tipo)).map(l=>`${l.fecha}: ${l.detalle}`),
    pregunta:null,respuesta:null};
}
// Una pregunta corta, elegida según lo que más pesó en la semana. Sin azar: no altera el resto de la partida.
const PREG={
  material:['Faltó material esta semana. ¿Qué lo explica mejor?',['Pedí tarde: no tuve en cuenta cuánto tarda en llegar','Pedí poco: calculé mal cuánto hacía falta','No tenía plata para comprar','Pasó algo que no podía prever']],
  plata:['La obra se paró por falta de plata. ¿Qué harías distinto?',['Pedir el empréstito antes, contando los 12 días que tarda','Tener menos cuadrillas o menos turnos','Comprar menos material de golpe','Nada: no se podía evitar']],
  lluvia:['La lluvia frenó la obra. ¿Cómo la vas a tener en cuenta la semana que viene?',['Pasar cuadrillas a trabajos que siguen con lluvia','Protegerme si se anuncia un temporal','Aprovechar más los días secos','No se puede hacer nada con la lluvia']],
  ociosas:['Hubo cuadrillas cobrando sin poder trabajar. ¿Por qué?',['Una obra terminó a mitad de semana y no lo preví','Las asigné a una obra que todavía no se podía empezar','Las dejé libres a propósito, como reserva','No me di cuenta']],
  plan:['¿La semana salió como la planificaste?',['Sí, avanzó lo que esperaba','Avanzó más de lo que esperaba','Avanzó menos de lo que esperaba','No tenía un plan claro']]
};
function pickQ(p){
  const j=p.jornadas_perdidas;let best=['plan',3]; // hacen falta al menos 4 jornadas perdidas por una causa
  for(const c of [['material',j.material],['plata',j.sin_plata],['lluvia',j.lluvia],['ociosas',j.sin_obra+j.esperando]])if(c[1]>best[1])best=c;
  const q=PREG[best[0]];return {id:best[0],texto:q[0],opciones:q[1]};
}
// Guarda la respuesta (opción elegida y un "por qué" opcional) y abre la planificación de la semana siguiente.
function answer(x){
  const p=S.parte,r=x||{},op=p.pregunta.opciones[r.op],txt=String(r.txt||'').trim().slice(0,300);
  p.respuesta=op||txt?{opcion:op||null,por_que:txt}:null;
  S.partes.push(p);S.parte=null;
  log('reflexión',`Semana ${p.semana}. ${p.pregunta.texto} ${p.respuesta?(p.respuesta.opcion||'(sin opción)')+(txt?`. Por qué: ${txt}`:''):'Sin respuesta'}`);
  planWeek();
}
function end(){
  if(S.ph==='end')return;
  if(S.ciclo){if(S.parte){S.partes.push(S.parte);S.parte=null}if(S.sem&&S.d>S.sem.d0){const p=weekSum();p.final=true;S.partes.push(p)}S.fase=null}
  S.ph='end';S.sp=0;S.d=Math.min(S.d,INAU+1);
  const r=result();log('fin',r.tier==='A'?'Estadio listo antes del Mundial':r.tier==='B'?'Estadio habilitado para la inauguración':'Estadio no habilitado');
  H.end();H.changed();
}
// Registro anónimo para el docente (evidencia NEV). Sin datos personales.
function exportData(reflexion={}){
  const r=result();
  return {juego:'Centenario 1930 · prototipo NEV',version:6,partida:S.code,acto:S.acto,semilla:S.seed0,modo:S.guide?'guia':'libre',modo_tiempo:S.ciclo?'semanal':'continuo',
    resultado:{nivel:r.tier,capacidad:r.cap,terminado:r.ready>=0?fsh(r.ready):null,costo_total:Math.round(r.total),intereses:Math.round(r.interest),
      dias_lluvia:S.rainDays,accidentes:S.acc,jornadas_sin_material:Math.round(S.idleMat),jornadas_esperando:Math.round(S.idleWait),jornadas_lluvia:Math.round(S.idleRain),empréstitos:S.loans.filter(l=>l.ok).length,escultura:S.esc?S.esc.st:null,sobre_erre:!!S.erre,fotos_erre:S.fotos.length,arco:S.arco?S.arco.st:null},
    reflexion,decisiones:S.log,semanal:S.snap,partes:S.partes};
}

export {fresh,rng,wxGen,freeC,depsOk,depTxt,isDone,allDone,pct,mor,rateOf,payDay,loanRate,log,EV,MIS,stageN,vis,tick,act,choose,begin,result,end,exportData,weekEnd};
