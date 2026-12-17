// Acto 2 · Tu Centenario 2030: lógica del diseño. SIN DOM, como sim.js: se puede correr en Node.
// Recibe el estado S como parámetro y solo cambia S.d2 (JSON plano).
import {PLAZO2,TR2,TR2I,INT2,TECHO2,BUT2,ACC2,TORRE2,NOMBRE2_MAX,SERV2,SERV2I,ZONA2,ACT2,ACT2_BASE,MES0,MESES,RITMO2,FASES_REC,RESERVA2,EXTRA2,PEV2,PART2} from './config2.js';

const by=a=>Object.fromEntries(a.map(o=>[o.id,o]));
const INT=by(INT2),TECHO=by(TECHO2),BUT=by(BUT2),ACC=by(ACC2),TORRE=by(TORRE2);
const GRP={int:INT,techo:TECHO,but:BUT};

// Diseño inicial: todo se conserva, sin techo, butacas de hoy, sin obras de accesibilidad.
// g: etapa de la guía (1 a 3) o 0 sin guía. La 4 (el cierre) se cuenta por los meses de obra, sin guardarla.
function d2fresh(g=0){
  return {trib:Object.fromEntries(TR2.map(t=>[t.id,{int:'con',techo:'sin',but:'hoy',acc:[]}])),torre:'dej',nombre:'',serv:[],g};
}
// Guía del Acto 2: en qué etapa está y si ya cumplió lo que pide.
// 1 · tribunas: cambiar algo de una tribuna o de la torre. 2 · entorno: ubicar tres servicios. 3 · la obra (los primeros seis meses).
const GUIA_SV=3,GUIA_OBRA=6;
function d2guia(S){
  const d=S.d2;if(!d||!d.g)return {g:0,ok:false};
  if(S.o2)return {g:S.o2.m<GUIA_OBRA?3:4,ok:false};
  const ok=d.g===1?d.torre!=='dej'||TR2.some(t=>{const x=d.trib[t.id];return x.int!=='con'||x.techo!=='sin'||x.but!=='hoy'||x.acc.length}):d.g===2?d.serv.length>=GUIA_SV:false;
  return {g:d.g,ok,n:d.serv.length,sv:GUIA_SV};
}
// ¿La opción se puede elegir con la intervención actual de la tribuna?
const d2ok=(tr,o)=>!o.need||o.need.includes(tr.int);

// Meses de una opción según el tamaño de la tribuna (las cabeceras tardan menos).
const mes=(o,f)=>o.m?Math.max(1,Math.ceil(o.m*f)):0;

// Costo (millones de dólares), meses y capacidad de una tribuna con su diseño.
// Meses: primero la intervención; el techo, las butacas y la accesibilidad se hacen después, superpuestos
// entre sí (manda el más largo). La torre se restaura con otra cuadrilla, al mismo tiempo que la Olímpica.
function d2trib(S,id){
  const t=TR2I[id],tr=S.d2.trib[id],f=t.f,ext=[TECHO[tr.techo],BUT[tr.but],...tr.acc.map(a=>ACC[a])];
  let c=INT[tr.int].c*f,k=0,kn=0;
  for(const o of ext){c+=o.c*f;k+=o.k||0;kn+=o.kn||0}
  let m=mes(INT[tr.int],f)+Math.max(0,...ext.map(o=>mes(o,f)));
  if(id==='oli'){const w=TORRE[S.d2.torre];c+=w.c;m=Math.max(m,w.m)}
  return {c:Math.round(c*10)/10,m,cap:Math.round(t.cap*(1+k))+kn};
}
// Rectángulo que ocupa un servicio ubicado (r=1: girado 90°).
function svRect(sv){const o=SERV2I[sv.t],w=sv.r?o.h:o.w,h=sv.r?o.w:o.h;return {x0:sv.x-w/2,y0:sv.y-h/2,x1:sv.x+w/2,y1:sv.y+h/2}}
// ¿Se puede ubicar ahí? Devuelve el motivo si no se puede.
function svCheck(S,sv,skip=-1){
  const o=SERV2I[sv.t];if(!o)return 'Servicio desconocido.';const b=svRect(sv),Z=ZONA2;
  if(b.x0<-Z.lim||b.x1>Z.lim||b.y0<-Z.lim||b.y1>Z.lim)return 'Queda fuera del predio del estadio.';
  const den=(x,y)=>(Math.abs(x)/Z.A)**3+(Math.abs(y)/Z.B)**3;
  for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)if(den(b.x0+(b.x1-b.x0)*i/4,b.y0+(b.y1-b.y0)*j/4)<1)return 'Está encima del estadio o de su vereda.';
  for(let i=0;i<S.d2.serv.length;i++){if(i===skip)continue;const c=svRect(S.d2.serv[i]);if(b.x0<c.x1-.01&&b.x1>c.x0+.01&&b.y0<c.y1-.01&&b.y1>c.y0+.01)return `Se superpone con ${SERV2I[S.d2.serv[i].t].n.toLowerCase()}.`}
  return null;
}
const svN=(S,t)=>S.d2.serv.filter(v=>v.t===t).length;
// Totales del proyecto. Meses: si se trabaja en todas las tribunas a la vez, manda la más larga;
// si se hacen de a una (el estadio sigue abierto), se suman.
function d2tot(S){
  // Los servicios se hacen con otras cuadrillas, en paralelo a las tribunas: suman costo y, como mucho, alargan el final.
  const tr=Object.fromEntries(TR2.map(t=>[t.id,d2trib(S,t.id)])),v=Object.values(tr),sv=S.d2.serv||[],
    cS=sv.reduce((a,x)=>a+SERV2I[x.t].c,0),mS=Math.max(0,...sv.map(x=>SERV2I[x.t].m));
  return {tr,c:Math.round((v.reduce((a,x)=>a+x.c,0)+cS)*10)/10,cS:Math.round(cS*10)/10,mS,cap:v.reduce((a,x)=>a+x.cap,0),
    cap0:TR2.reduce((a,t)=>a+t.cap,0),mPar:Math.max(mS,...v.map(x=>x.m)),mSec:Math.max(mS,v.reduce((a,x)=>a+x.m,0)),plazo:PLAZO2};
}

const W2=.6;
// Cómo queda cada actor con el diseño: valor de 0 a 100 y los motivos (texto y cuánto suma o resta), de mayor a menor peso.
// Se calcula de nuevo cada vez a partir del diseño: no se guarda en el estado.
function d2act(S,T=d2tot(S)){
  const A=Object.fromEntries(ACT2.map(a=>[a.id,{v:ACT2_BASE,why:new Map()}]));
  // k: peso de la decisión. Lo de cada tribuna pesa según su tamaño (W2), para que sumar lo mismo en las cuatro no
  // sature los medidores; lo patrimonial de la Olímpica pesa entero, porque ahí está la torre.
  const add=(txt,fx,k=1,kp=k)=>{if(!fx)return;for(const id in fx){const a=A[id];if(!a)continue;a.why.set(txt,(a.why.get(txt)||0)+Math.round(fx[id]*(id==='pat'?kp:k)*10)/10)}};
  for(const t of TR2){const tr=S.d2.trib[t.id],o=t.id==='oli',w=W2*t.f,wp=o?1:w;
    for(const[g,x]of[[INT,tr.int],[TECHO,tr.techo],[BUT,tr.but]]){const op=g[x];if(op.fx||op.fxO)add(`${t.sh}: ${op.n.toLowerCase()}`,o&&op.fxO?op.fxO:op.fx,w,wp)}
    for(const a of tr.acc)add(`${t.sh}: ${ACC[a].n.toLowerCase()}`,ACC[a].fx,w,wp)}
  add(`Torre: ${TORRE[S.d2.torre].n.toLowerCase()}`,TORRE[S.d2.torre].fx);
  for(const v of S.d2.serv||[])add(SERV2I[v.t].n,SERV2I[v.t].fx);
  // Reglas que dependen del proyecto entero.
  const dc=(T.cap-T.cap0)/1000;
  if(dc>=1)add('Más lugares en el estadio',{auf:Math.min(15,Math.round(dc))});
  if(dc<=-1)add('Menos lugares en el estadio',{auf:-Math.min(20,Math.round(-dc*2)),hin:-Math.min(15,Math.round(-dc))});
  const O=S.o2;
  if(!O){
    if(T.mPar>T.plazo)add('No llega a tiempo para 2030',{auf:-20,hin:-5});
    else if(T.mSec>T.plazo)add('Partes del estadio cerradas durante la obra',{hin:-4,auf:-2});
    if(T.mPar>18)add(`Obra larga en el barrio (${T.mPar} meses)`,{vec:-4});
  }else{
    // Durante la obra mandan lo que pasa de verdad: las decisiones de cada mes y, al final, plazo y presupuesto reales.
    for(const t in O.fx)add(t,O.fx[t]);
    const usados=O.fin>0?O.fin:O.m+(O.fase==='parte'?1:0);
    if(usados>18)add(`Obra larga en el barrio (${usados} meses)`,{vec:-4});
    if(O.fin===-2||O.fin>PLAZO2)add('No terminó a tiempo para 2030',{auf:-20,hin:-5});
    if(O.gasto>O.pres)add(`Se pasó del presupuesto (${Math.round((O.gasto/O.pres-1)*100)} %)`,{im:-Math.min(20,Math.round((O.gasto/O.pres-1)*60))});
  }
  if(T.c>30)add(`Costo alto (${Math.round(T.c)} millones)`,{im:-Math.min(25,Math.round((T.c-30)/8))});
  for(const id in A){const a=A[id],w=[...a.why].filter(([,d])=>d).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));
    A[id]={v:Math.max(0,Math.min(100,Math.round(ACT2_BASE+w.reduce((s,[,d])=>s+d,0)))),why:w.map(([t,d])=>[t,Math.round(d)]).filter(([,d])=>d)}}
  return A;
}
// Cómo se lee un valor: a favor, con dudas o en contra.
const d2pos=v=>v>=65?'a favor':v>=35?'con dudas':'en contra';

// ───────────── Obra 2030 (fase 2) ─────────────
// Cada turno es un mes: se planifica (qué tribunas se cierran, a qué ritmo, qué hacer con el imprevisto),
// el mes corre y cierra con un parte. Todo el azar usa la semilla del estado (S.seed), con el mismo
// generador que rng() de sim.js, para que una partida se pueda repetir.
function rng2(S){let t=(S.seed=(S.seed+0x6D2B79F5)|0);t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const mesTxt=i=>{const d=MES0.m+i;return `${MESES[d%12]} de ${MES0.y+Math.floor(d/12)}`};
const r2=x=>Math.round(x*100)/100;

// Lista de obras que sale del diseño. f: frente de trabajo (una tribuna, 'torre' o 'sv'); q: meses de trabajo;
// c: costo en millones; p: avance (en meses); ext: se hace después de la intervención, en paralelo con las otras.
function o2obras(S){
  const L=[];
  for(const t of TR2){
    const tr=S.d2.trib[t.id],I=INT[tr.int],mi=mes(I,t.f);
    if(tr.int==='rec')for(const[ph,n,k]of FASES_REC)L.push({id:`${t.id}-${ph}`,f:t.id,ph,n:`${t.sh}: ${n}`,q:r2(mi*k),c:r2(I.c*t.f*k),p:0,cg:0,ext:0});
    else L.push({id:`${t.id}-int`,f:t.id,ph:tr.int,n:`${t.sh}: ${tr.int==='con'?'mantenimiento':'reforma'}`,q:mi,c:r2(I.c*t.f),p:0,cg:0,ext:0});
    for(const o of [TECHO[tr.techo],BUT[tr.but],...tr.acc.map(a=>ACC[a])])
      if(o.m||o.c)L.push({id:`${t.id}-${o.id}`,f:t.id,ph:o.id,n:`${t.sh}: ${o.n.toLowerCase()}`,q:mes(o,t.f),c:r2(o.c*t.f),p:0,cg:0,ext:1});
  }
  const w=TORRE[S.d2.torre];if(w.m||w.c)L.push({id:'torre',f:'torre',ph:'res',n:'Torre: restauración',q:w.m,c:w.c,p:0,cg:0,ext:0});
  S.d2.serv.forEach((v,i)=>{const o=SERV2I[v.t];L.push({id:`sv${i}`,f:'sv',ph:v.t,n:o.n,q:o.m,c:o.c,p:0,cg:0,ext:0,sv:i})});
  return L;
}
const hecho=o=>o.p>=o.q-1e-9;
// Obras de una tribuna que faltan (para saber si tiene sentido cerrarla).
const o2pend=(S,f)=>S.o2.obras.some(o=>o.f===f&&!hecho(o));
const o2pct=(S,f)=>{const L=S.o2.obras.filter(o=>!f||o.f===f),q=L.reduce((a,o)=>a+o.q,0);return q?L.reduce((a,o)=>a+Math.min(o.p,o.q),0)/q:1};
// La obra que se está haciendo ahora en cada tribuna (la primera que falta).
const o2actual=(S,f)=>S.o2.obras.find(o=>o.f===f&&!hecho(o)&&(!o.ext||S.o2.obras.filter(x=>x.f===f&&!x.ext).every(hecho)));
const cerradas=O=>TR2.filter(t=>O.cerr[t.id]).length;

// Suma un efecto sobre los actores que se acumula mes a mes, con un tope (en valor absoluto) por actor.
function fxAdd(O,txt,fx,tope=99){const e=O.fx[txt]||(O.fx[txt]={});for(const k in fx)e[k]=Math.max(-tope,Math.min(tope,(e[k]||0)+fx[k]))}
function o2log(S,tipo,detalle){S.log.push({d:S.o2.m,fecha:mesTxt(S.o2.m),tipo,detalle,caja:-Math.round(S.o2.gasto*10)/10})}

// Imprevistos de hoy. c(S): si puede pasar; cada opción cambia el mes (evf: cuánto avanza un frente, '*' toda la obra),
// la plata o los actores, y deja un motivo para el parte. Todo valor de juego.
const EV2={
 permiso:{t:'Patrimonio pide revisar el proyecto',b:'La Comisión del Patrimonio quiere ver los estudios de la tribuna Olímpica y de la torre antes de que se siga trabajando ahí.',
  c:S=>S.o2.obras.some(o=>(o.f==='oli'&&o.ph!=='con'||o.f==='torre')&&!hecho(o)),
  o:[{t:'Presentar los estudios y esperar',d:'La Olímpica y la torre no avanzan este mes. Patrimonio +3.',f(S){const O=S.o2;O.evf.oli=0;O.evf.torre=0;fxAdd(O,'Esperaste a Patrimonio',{pat:3});O.mot.push('Olímpica y torre: esperando la revisión de Patrimonio')}},
     {t:'Seguir y negociar en paralelo',d:'La obra sigue. Patrimonio −8, Intendencia −2.',f(S){fxAdd(S.o2,'Seguiste sin esperar a Patrimonio',{pat:-8,im:-2})}}]},
 finan:{t:'Una cuota de la financiación llega tarde',b:'El dinero de este mes se demora: sin él no se puede pagar a las empresas.',c:()=>true,
  o:[{t:'Frenar la obra un mes',d:'Toda la obra queda quieta este mes.',f(S){S.o2.evf['*']=0;S.o2.mot.push('Toda la obra: frenada esperando la financiación')}},
     {t:'Pedir un préstamo puente',d:'Cuesta un 2 % del presupuesto en intereses. Intendencia −3.',f(S){const O=S.o2,v=r2(O.pres*.02);O.gasto=r2(O.gasto+v);O.mesG+=v;fxAdd(O,'Préstamo puente',{im:-3})}}]},
 suba:{t:'Suben el acero y el hormigón',b:'Los proveedores avisan que sus precios suben. Lo que falta de la obra va a costar más.',c:S=>o2pct(S)<.85,
  o:[{t:'Absorber la suba',d:'Lo que falta cuesta un 8 % más.',f(S){S.o2.inf=r2(S.o2.inf*1.08)}},
     {t:'Firmar precios cerrados',d:'Pagás ahora un 2 % del presupuesto y los precios no suben.',f(S){const O=S.o2,v=r2(O.pres*.02);O.gasto=r2(O.gasto+v);O.mesG+=v}}]},
 lluvia:{t:'Se viene un mes de lluvias fuertes',b:'El pronóstico anuncia varias semanas de lluvia.',c:()=>true,
  o:[{t:'Parar los días de lluvia',d:'Este mes se avanza un 30 % menos.',f(S){S.o2.evf['*']=.7;S.o2.mot.push('Toda la obra: días parados por lluvia')}},
     {t:'Trabajar igual, con lonas y bombas',d:'Se avanza casi normal. Cuesta US$ 400 mil.',f(S){const O=S.o2;O.evf['*']=.95;O.gasto=r2(O.gasto+.4);O.mesG+=.4}}]},
 ruido:{t:'Los vecinos reclaman por el ruido de noche',b:'Llegan quejas a la Intendencia: con dos turnos, la obra no para ni de noche.',c:S=>S.o2.ritmo===2,
  o:[{t:'Volver a un turno',d:'Desde este mes se trabaja solo de día. Vecinos +2.',f(S){S.o2.ritmo=1;fxAdd(S.o2,'Escuchaste el reclamo por el ruido',{vec:2})}},
     {t:'Seguir y poner pantallas acústicas',d:'Cuesta US$ 500 mil. Vecinos −3.',f(S){const O=S.o2;O.gasto=r2(O.gasto+.5);O.mesG+=.5;fxAdd(O,'Seguiste con dos turnos pese al reclamo',{vec:-3})}}]},
 partido:{t:'Este mes hay un partido grande',b:'Se juega un partido importante y se espera el estadio lleno.',c:S=>S.o2.cal[S.o2.m]===2,
  o:[{t:'Abrir tribunas para el partido',d:'Las tribunas cerradas avanzan la mitad este mes. AUF +3, hinchas +3.',f(S){const O=S.o2;for(const t of TR2)O.evf[t.id]=.5;fxAdd(O,'Abriste tribunas para un partido grande',{auf:3,hin:3});O.mot.push('Tribunas: medio mes abiertas para un partido grande')}},
     {t:'Que se juegue en otro estadio',d:'La obra sigue. AUF −5, hinchas −6.',f(S){fxAdd(S.o2,'Un partido grande se mudó de estadio',{auf:-5,hin:-6})}}]},
 hallazgo:{t:'Aparecen restos de las fundaciones de 1930',b:'Al excavar aparecen bases de hormigón y objetos de la obra original.',
  c:S=>S.o2.obras.some(o=>o.ph==='cim'&&!hecho(o)&&S.o2.obras.find(x=>x.id===`${o.f}-dem`)?.p>=S.o2.obras.find(x=>x.id===`${o.f}-dem`)?.q),
  o:[{t:'Parar y registrarlos con especialistas',d:'Esa tribuna no avanza este mes. Patrimonio +4.',f(S){const O=S.o2,o=O.obras.find(o=>o.ph==='cim'&&!hecho(o));O.evf[o.f]=0;fxAdd(O,'Registraste los restos de 1930',{pat:4});O.mot.push(`${TR2I[o.f].sh}: parada para registrar los restos de 1930`);O.sagaQ=1}},
     {t:'Seguir con la obra',d:'Patrimonio −6.',f(S){fxAdd(S.o2,'Seguiste sin registrar los restos de 1930',{pat:-6})}}]},
 // Capa de la saga (ficción): un guiño chico, solo si se registraron los restos.
 erre:{saga:1,t:'Una fotografía entre los restos',b:'Entre los restos aparece una fotografía vieja de la obra de 1930, casi borrada. En el dorso hay una letra que reconocés:<blockquote>Si encontrás esto, es que volvieron a abrir la tierra. Lo que tiene memoria también se construye. — E.</blockquote>',c:()=>false,
  o:[{t:'Guardarla',d:'',f(S){o2log(S,'saga','Guardaste la fotografía de Erre')}}]}
};
const POOL2=['permiso','finan','suba','lluvia','ruido','partido','hallazgo'];

// Cierra el diseño y arma la obra.
function o2start(S){
  const T=d2tot(S),n=PLAZO2+EXTRA2;
  S.ph='obra';
  S.o2={m:0,fase:'plan',obras:o2obras(S),cerr:Object.fromEntries(TR2.map(t=>[t.id,false])),ritmo:1,
    cal:Array.from({length:n},()=>{const x=rng2(S);return x<PART2[1]?2:x<PART2[1]+PART2[0]?1:0}),
    inf:1,pres:r2(T.c*(1+RESERVA2)),gasto:0,mesG:0,fx:{},partes:[],ev:null,seen:{},evf:{},mot:[],clima:1,fin:-1,sagaQ:0};
  o2log(S,'obra',`Empieza la obra. Presupuesto: ${S.o2.pres} millones, con un ${Math.round(RESERVA2*100)} % de reserva.`);
  o2plan(S);
}
// Empieza un mes: clima, imprevisto y nada decidido todavía.
function o2plan(S){
  const O=S.o2;O.fase='plan';O.evf={};O.mot=[];O.mesG=0;O.clima=r2(.9+rng2(S)*.1);O.ev=null;
  if(O.sagaQ){O.sagaQ=0;O.ev='erre';return}
  // Con guía, en el segundo mes llega la revisión de Patrimonio (si el diseño toca la Olímpica o la torre), para practicar un imprevisto.
  if(S.d2.g&&O.m===1&&!O.seen.permiso&&EV2.permiso.c(S)){O.ev='permiso';O.seen.permiso=1;return}
  if(rng2(S)<PEV2){const ok=POOL2.filter(id=>EV2[id].c(S)&&(O.seen[id]||0)<(id==='hallazgo'?1:2));if(ok.length){O.ev=ok[Math.floor(rng2(S)*ok.length)];O.seen[O.ev]=(O.seen[O.ev]||0)+1}}
}
// Cuánto puede avanzar un frente este mes (en meses de trabajo).
function o2fac(S,f){const O=S.o2,r=RITMO2[O.ritmo];let v=(O.evf['*']??1)*(O.evf[f]??1)*O.clima*r.v;if(TR2I[f]&&!O.cerr[f])v=0;return v}
// Avanza una obra y paga lo avanzado.
function avanza(S,o,b){const O=S.o2;if(hecho(o))return b;const d=o.q?Math.min(b,o.q-o.p):0;
  const v=o.q?d/o.q*o.c:o.c;o.p=o.q?r2(o.p+d)>=o.q-1e-9?o.q:o.p+d:o.q;const pago=v*O.inf*RITMO2[O.ritmo].k;o.cg+=pago;O.gasto+=pago;O.mesG+=pago;return b-d}
// Corre el mes.
function o2mes(S){
  const O=S.o2,antes=Object.fromEntries([...TR2.map(t=>t.id),'torre','sv'].map(f=>[f,o2pct(S,f)])),r=RITMO2[O.ritmo];
  for(const t of TR2){
    const b0=o2fac(S,t.id),L=O.obras.filter(o=>o.f===t.id);let b=b0;
    for(const o of L.filter(o=>!o.ext))b=avanza(S,o,b);
    if(L.filter(o=>!o.ext).every(hecho))for(const o of L.filter(o=>o.ext))avanza(S,o,b);
    if(o2pend(S,t.id)||L.some(o=>o.p>0&&antes[t.id]<1)){if(!O.cerr[t.id]&&antes[t.id]<1)O.mot.push(`${t.sh}: abierta al público, no avanzó`)}
  }
  for(const o of O.obras.filter(o=>o.f==='torre'||o.f==='sv'))avanza(S,o,o2fac(S,o.f));
  if(O.clima<.95&&O.evf['*']===undefined)O.mot.push(`Toda la obra: algunos días de lluvia (se avanzó un ${Math.round((1-O.clima)*100)} % menos)`);
  // Lo que el mes le hace a los actores.
  const nc=cerradas(O),pend=TR2.some(t=>antes[t.id]<1);
  if(pend&&nc>=3&&O.cal[O.m]>=1&&O.ev!=='partido')fxAdd(O,'Tres o más tribunas cerradas con partidos',{hin:-1.5,auf:-1},12);
  if(O.ritmo===2&&pend)fxAdd(O,'Obra de noche (dos turnos)',{vec:-1},10);
  O.gasto=r2(O.gasto);O.mesG=r2(O.mesG);
  const p={m:O.m,fecha:mesTxt(O.m),avance:Object.fromEntries(Object.keys(antes).filter(f=>O.obras.some(o=>o.f===f)).map(f=>[f,{antes:Math.round(antes[f]*100),ahora:Math.round(o2pct(S,f)*100)}])),
    total:Math.round(o2pct(S)*100),gastoMes:O.mesG,gasto:O.gasto,pres:O.pres,motivos:O.mot.slice(),cerradas:TR2.filter(t=>O.cerr[t.id]).map(t=>t.sh),ritmo:r.n,partidos:O.cal[O.m]};
  O.partes.push(p);
  o2log(S,'mes',`${p.total} % de la obra · gastado ${O.gasto} de ${O.pres} millones${p.motivos.length?' · '+p.motivos.join('; '):''}`);
  if(O.obras.every(hecho)){O.fin=O.m+1;o2log(S,'fin',`Obra terminada en ${O.fin} meses (${mesTxt(O.m)})`)}
  else if(O.m+1>=PLAZO2+EXTRA2){O.fin=-2;o2log(S,'fin','La obra no terminó: se corta')}
  O.fase='parte';
}
// Acciones de la obra. Devuelve un texto si no se pudo.
function act2obra(S,type,p={}){
  const O=S.o2;if(!O||S.ph!=='obra')return 'La obra no está en marcha.';
  if(type==='elegir'){if(!O.ev)return 'No hay nada que decidir.';const e=EV2[O.ev],o=e.o[p.i];if(!o)return 'Opción desconocida.';o.f(S);o2log(S,e.saga?'saga':'imprevisto',`${e.t}: ${o.t}`);O.ev=null;return}
  if(O.fase==='parte'){if(type!=='seguir')return 'Primero leé el parte del mes.';if(O.fin!==-1){S.ph='fin2';return}O.m++;o2plan(S);return}
  if(type==='cerrar'){if(!TR2I[p.t])return 'Tribuna desconocida.';if(!o2pend(S,p.t))return 'Esa tribuna ya está terminada.';O.cerr[p.t]=!O.cerr[p.t];return}
  if(type==='ritmo'){if(!RITMO2[p.v])return 'Ritmo desconocido.';O.ritmo=+p.v;return}
  if(type==='mes'){if(O.ev)return 'Primero decidí qué hacer con el imprevisto.';o2mes(S);
    // Las tribunas terminadas se vuelven a abrir solas.
    for(const t of TR2)if(!o2pend(S,t.id))O.cerr[t.id]=false;return}
  return 'Acción desconocida.';
}

// ───── Cierre del acto (fase 3) ─────
// Resultado: nivel A (a tiempo, sin pasarse del presupuesto y sin actores en contra), B (a tiempo, con
// sobrecosto o con algún actor en contra) o C (tarde o sin terminar). Los cortes son valores de juego.
function d2result(S){
  const O=S.o2,T=d2tot(S),A=d2act(S,T),contra=ACT2.filter(a=>d2pos(A[a.id].v)==='en contra').map(a=>a.id),
    fin=O?O.fin:-1,aTiempo=fin>0&&fin<=PLAZO2,sobre=!O?0:O.gasto>O.pres?Math.max(1,Math.round((O.gasto/O.pres-1)*100)):Math.round((O.gasto/O.pres-1)*100);
  const tier=!aTiempo?'C':sobre>0||contra.length?'B':'A';
  return {tier,fin,aTiempo,plazo:PLAZO2,gasto:O?O.gasto:0,pres:O?O.pres:0,costoDiseno:T.c,sobre,cap:T.cap,cap0:T.cap0,A,contra,
    meses:O?O.partes.length:0,saga:!!(O&&O.seen.erre)};
}
// Registro para el docente: anónimo (solo el código de partida), con el diseño, la obra, los actores y la memoria.
function export2(S,memoria={}){
  const r=d2result(S),O=S.o2;
  return {juego:'Centenario 1930 · prototipo NEV',version:6,partida:S.code,acto:2,semilla:S.seed0,
    proyecto:{nombre:S.d2.nombre||null,tribunas:S.d2.trib,torre:S.d2.torre,servicios:S.d2.serv.map(v=>v.t)},
    resultado:{nivel:r.tier,meses:r.fin>0?r.fin:null,a_tiempo:r.aTiempo,costo_diseno:r.costoDiseno,presupuesto:r.pres,gastado:r.gasto,sobrecosto_pct:r.sobre,lugares:r.cap,
      actores:Object.fromEntries(ACT2.map(a=>[a.id,r.A[a.id].v]))},
    codigo_ranking:codigo2(S),memoria,decisiones:S.log,partes:O?O.partes:[]};
}

// Código del proyecto, para el ranking de la clase (modo aula). Sin servidor: el estudiante copia un texto
// y se lo pasa al docente. Lleva el diseño y el resultado, sin datos personales (solo el código de partida, aleatorio).
// La suma de control final avisa si el código se copió mal; no impide que alguien lo arme a mano.
const CV=1,TRI=['oli','ame','col','ams'],LI=[INT2,TECHO2,BUT2].map(l=>l.map(o=>o.id)),ACCB=['ram','sil','san'];
const suma=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36).padStart(7,'0').slice(-5)};
const b64e=t=>{let b='';for(const c of new TextEncoder().encode(t))b+=String.fromCharCode(c);return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const b64d=t=>{const b=atob(t.replace(/-/g,'+').replace(/_/g,'/'));return new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0)))};
function codigo2(S){
  const d=S.d2,r=d2result(S),t1=v=>Math.round(v*10);
  const tri=TRI.map(id=>{const t=d.trib[id];return ''+LI[0].indexOf(t.int)+LI[1].indexOf(t.techo)+LI[2].indexOf(t.but)+ACCB.reduce((m,a,i)=>m|(t.acc.includes(a)?1<<i:0),0)}).join('');
  const sv=d.serv.map(v=>[SERV2.findIndex(o=>o.id===v.t),Math.round(v.x*2),Math.round(v.y*2),v.r?1:0]);
  const arr=[CV,S.code||'',(d.nombre||'').slice(0,NOMBRE2_MAX),tri,d.torre==='res'?1:0,sv,r.tier,r.fin,t1(r.costoDiseno),t1(r.pres),t1(r.gasto),r.sobre,r.cap,ACT2.map(a=>r.A[a.id].v)];
  const p=b64e(JSON.stringify(arr));return `C30-${p}-${suma(p)}`;
}
// Lee un código. Devuelve el proyecto o {error} con el motivo, para avisar en el modo aula.
function leer2(txt){
  const c=String(txt||'').replace(/\s+/g,''),m=/^C30-([A-Za-z0-9_-]+)-([0-9a-z]{5})$/.exec(c);
  if(!m)return {error:'No parece un código de proyecto: tiene que empezar con C30-.'};
  if(suma(m[1])!==m[2])return {error:'El código está incompleto o se copió mal.'};
  let a;try{a=JSON.parse(b64d(m[1]))}catch{return {error:'El código está incompleto o se copió mal.'}}
  const N=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
  if(!Array.isArray(a)||a[0]!==CV)return {error:'El código es de otra versión del juego.'};
  const [,code,nombre,tri,torre,sv,tier,fin,cd,pres,gasto,sobre,cap,act]=a;
  if(typeof tri!=='string'||!/^([0-2][0-2][0-2][0-7]){4}$/.test(tri)||!Array.isArray(sv)||!['A','B','C'].includes(tier)||!Array.isArray(act)||act.length!==ACT2.length)
    return {error:'El código está incompleto o se copió mal.'};
  const trib={};TRI.forEach((id,i)=>{const q=tri.slice(i*4,i*4+4),k=+q[3];trib[id]={int:LI[0][+q[0]],techo:LI[1][+q[1]],but:LI[2][+q[2]],acc:ACCB.filter((x,j)=>k&1<<j).sort()}});
  const serv=[];for(const v of sv){if(!Array.isArray(v)||!SERV2[v[0]]||!N(v[1]/2,-ZONA2.lim,ZONA2.lim)||!N(v[2]/2,-ZONA2.lim,ZONA2.lim))return {error:'El código está incompleto o se copió mal.'};serv.push({t:SERV2[v[0]].id,x:v[1]/2,y:v[2]/2,r:v[3]?1:0})}
  return {codigo:c,partida:String(code||'').slice(0,12),nombre:String(nombre||'').slice(0,NOMBRE2_MAX),
    d2:{trib,torre:torre?'res':'dej',nombre:String(nombre||'').slice(0,NOMBRE2_MAX),serv},
    r:{tier,fin:N(fin,-2,99)?fin:-1,costoDiseno:(+cd||0)/10,pres:(+pres||0)/10,gasto:(+gasto||0)/10,sobre:+sobre||0,cap:+cap||0,
      A:Object.fromEntries(ACT2.map((x,i)=>[x.id,N(act[i],0,100)?Math.round(act[i]):50]))}};
}

// Acciones del diseño. Devuelve un texto si la acción no se pudo hacer (para avisar en la interfaz).
function act2(S,type,p={}){
  if(S.acto!==2)return 'No es el Acto 2.';
  if(type==='empezar'){if(S.ph==='intro'){S.ph='diseno';S.d2=S.d2||d2fresh();S.d2.g=p.guia?1:0}return}
  if(type==='guia'){if(S.ph!=='diseno'||!d2guia(S).ok)return 'Todavía falta lo que pide esta etapa.';S.d2.g++;return}
  if(S.ph==='obra')return act2obra(S,type,p);
  if(S.ph!=='diseno')return 'El diseño ya está cerrado.';
  const d=S.d2;
  if(type==='opcion'){
    const tr=d.trib[p.t],g=GRP[p.k],o=g&&g[p.v];if(!tr||!o)return 'Opción desconocida.';
    if(!d2ok(tr,o))return o.need.includes('rec')&&!o.need.includes('ref')?'Para eso hay que reconstruir la tribuna.':'Para eso hay que reformar o reconstruir la tribuna.';
    tr[p.k]=p.v;
    // Si cambia la intervención, lo que ya no se puede hacer vuelve a la opción básica.
    if(p.k==='int'){if(!d2ok(tr,TECHO[tr.techo]))tr.techo='sin';if(!d2ok(tr,BUT[tr.but]))tr.but='hoy'}
    return;
  }
  if(type==='acc'){const tr=d.trib[p.t];if(!tr||!ACC[p.v])return 'Opción desconocida.';const i=tr.acc.indexOf(p.v);if(i>=0)tr.acc.splice(i,1);else{tr.acc.push(p.v);tr.acc.sort()}return}
  if(type==='torre'){if(!TORRE[p.v])return 'Opción desconocida.';d.torre=p.v;return}
  if(type==='ubicar'){
    if(d.g===1)return 'Los servicios se abren en la etapa 2 de la guía.';
    const o=SERV2I[p.t];if(!o)return 'Servicio desconocido.';
    if(svN(S,p.t)>=o.max)return o.max===1?`Ya ubicaste ${o.n.toLowerCase()}.`:`Ya ubicaste ${o.max}: es el máximo.`;
    const sv={t:p.t,x:Math.round(p.x*2)/2,y:Math.round(p.y*2)/2,r:p.r?1:0},e=svCheck(S,sv);if(e)return e;
    d.serv.push(sv);return;
  }
  if(type==='quitar'){if(!(p.i>=0&&p.i<d.serv.length))return 'No hay nada para quitar ahí.';d.serv.splice(p.i,1);return}
  if(type==='obra'){if(S.d2.g&&S.d2.g<3)return 'Primero terminá las etapas de la guía.';o2start(S);return}
  if(type==='nombre'){d.nombre=String(p.v||'').replace(/\s+/g,' ').trimStart().slice(0,NOMBRE2_MAX);return}
  return 'Acción desconocida.';
}

export {d2result,export2,codigo2,leer2,d2guia,EV2,mesTxt,o2pct,o2pend,o2actual,o2fac,W2,d2fresh,d2ok,d2trib,d2tot,d2act,d2pos,act2,svRect,svCheck,svN,INT,TECHO,BUT,ACC,TORRE};
