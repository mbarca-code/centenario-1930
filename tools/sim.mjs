// Simulador sin interfaz: juega partidas completas con bots y resume los resultados.
// Sirve para medir la dificultad y detectar errores sin abrir el navegador.
//
// Uso:
//   node tools/sim.mjs                      -> 20 partidas por bot, modo guía
//   node tools/sim.mjs --n 50 --modo libre  -> 50 partidas por bot, modo libre
//   node tools/sim.mjs --seed 12345 --bot apurado --log   -> repite una partida y muestra su registro
//   node tools/sim.mjs --tiempo semanal     -> ciclo semanal: los bots deciden solo al planificar cada semana
import {OB,OBI,MUND,INAU,fsh} from '../src/config.js';
import {S,setS,fresh,begin,tick,act,choose,result,EV} from '../src/sim.js';

const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true)};
const N=+(arg('n')||20),MODO=arg('modo')||'guia',SEED=arg('seed'),ONLY=arg('bot'),SHOWLOG=!!arg('log');
const CICLO=arg('tiempo')==='semanal';

// Cada bot es una política simple. No juegan bien: sirven de referencia para comparar cambios de balance.
const BOTS={
  // Contrata mucho, 3 turnos apenas puede, pide empréstitos seguido.
  apurado:{crews:14,tur:3,loanAt:70000,choice:0},
  // Más prudente: 12 cuadrillas, 2 turnos.
  prudente:{crews:12,tur:2,loanAt:50000,choice:1,prio:['tierra','campo','cim','oli','ame','acc','col','ams','torre']},
  // Pocas cuadrillas y un turno: debería perder.
  lento:{crews:8,tur:1,loanAt:40000,choice:1}
};
const PRIO=['tierra','campo','cim','oli','ame','col','ams','torre','acc'];

function play(seed,bot){
  setS(fresh(seed));begin(MODO!=='libre',CICLO);
  let guard=0;
  while(S.ph==='play'&&guard++<5000){
    if(S.ev){const e=EV[S.ev];choose(e.saga?e.o.length-1:Math.min(bot.choice,e.o.length-1));continue}
    if(!CICLO){decide(bot);tick();continue}
    // Ciclo semanal: el bot decide solo al planificar; la semana corre sola; el parte se responde siempre con la primera opción.
    if(S.fase==='plan'){decide(bot);act('semana')}
    else if(S.fase==='run')tick();
    else if(S.fase==='parte')act('parte',{op:0});
  }
  return result();
}
function decide(bot){
    // En modo semanal contrata de una vez todo lo que quiere; en continuo, una cuadrilla por día (como siempre).
    do{if(S.crews<bot.crews&&S.cash>40000)act('hire');else break}while(CICLO);
    if(bot.tur>1&&!S.refl&&S.cash>20000&&(S.unl.tur))act('refl');
    if(S.refl&&S.tur!==bot.tur)act('tur',String(bot.tur));
    if(S.cash<bot.loanAt&&!S.loans.some(l=>!l.ok)&&S.loans.length<10)act('loan');
    const tr=m=>S.ord.filter(o=>o.m===m).reduce((s,o)=>s+o.q,0);
    if(S.done.tierra>OBI.tierra.q*.4&&S.cash>30000){
      if(S.stock.cem+tr('cem')<20000)act('buy','cem','30000');
      if(S.stock.hie+tr('hie')<150)act('buy','hie','300');
      if(S.stock.ari+tr('ari')<2500)act('buy','ari','5000');
    }
    for(const id of bot.prio||PRIO)for(let i=0;i<10;i++)act('as',id);
}
// Controles del ciclo semanal: cantidad de partes y que la suma de gastos semanales coincida con el gasto total.
function control(){
  const sum=S.partes.reduce((s,p)=>s+p.gasto.total,0),tot=S.spent.sal+S.spent.mat+S.spent.otr;
  return {partes:S.partes.length,cuadra:Math.abs(sum-tot)<=S.partes.length,resp:S.partes.filter(p=>p.respuesta).length};
}

const seeds=SEED?[+SEED]:Array.from({length:N},(_,i)=>1000+i*7919);
const names=ONLY?[ONLY]:Object.keys(BOTS);
console.log(`Centenario 1930 · simulación · modo ${MODO} · tiempo ${CICLO?'semanal':'continuo'} · ${seeds.length} partida(s) por bot · Mundial día ${MUND}, inauguración día ${INAU}\n`);
for(const name of names){
  const ctl=[];
  const rs=seeds.map(s=>{const r=play(s,BOTS[name]);if(CICLO)ctl.push(control());return r});
  const c=t=>rs.filter(r=>r.tier===t).length;
  const avg=f=>Math.round(rs.reduce((s,r)=>s+f(r),0)/rs.length);
  const done=rs.filter(r=>r.ready>=0);
  console.log(`${name.padEnd(9)} A (antes del Mundial): ${c('A')}  B (inauguración): ${c('B')}  C (no llegó): ${c('C')}  | costo medio $ ${avg(r=>r.total).toLocaleString('es-UY')}  | terminado día medio ${done.length?Math.round(done.reduce((s,r)=>s+r.ready,0)/done.length):'—'}`);
  if(CICLO){const np=[...new Set(ctl.map(c=>c.partes))].join('/'),bad=ctl.filter(c=>!c.cuadra).length;
    console.log(`          control: partes por partida ${np} · gasto semanal ${bad?`NO cuadra en ${bad} partida(s)`:'cuadra con el total'}`)}
  if(SHOWLOG&&seeds.length===1){for(const l of S.log)console.log(`  ${l.fecha.padEnd(8)} ${l.tipo.padEnd(11)} ${l.detalle}`);console.log('  avance:',Object.fromEntries(OB.map(o=>[o.id,Math.round(S.done[o.id]/o.q*100)+'%'])))}
}
