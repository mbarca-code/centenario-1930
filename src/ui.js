// Interfaz: paneles, diálogos y avisos. Lee el estado de sim.js y llama a sus acciones.
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST,HUECOS,FOTOS} from './config.js';
import {setInsets,camPan,camZoom,camHome,setOfi,setOfiAlert,setBar,setBarAlert,ANC} from './render.js';
import {sfx,sound,unlock} from './audio.js';
import {init2,empezar2,entra2,elige2} from './ui2.js';
import {d2result,export2,d2pos,codigo2} from './sim2.js';
import {initAula,openAula} from './aula.js';
import {ACT2,PLAZO2} from './config2.js';
import {S,setS,hooks,fresh,rng,wxGen,freeC,depsOk,depTxt,isDone,allDone,pct,mor,rateOf,payDay,loanRate,log,EV,MIS,stageN,vis,tick,act,choose,begin,result,end,exportData} from './sim.js';
const q=s=>document.querySelector(s);
let dirty=true,tabNow='obras';
const pl=(n,s)=>`${n} ${s}${n===1?'':'s'}`;
// Pronóstico honesto (ciclo semanal): el día siguiente al último conocido usa la probabilidad real,
// que depende de si llovió el día anterior; los demás muestran la del mes, salvo que se haya anunciado un temporal.
const fcP=(i,known)=>{const w=S.wx[i];if(!w)return null;return i<=known+1||w.p>=.8?w.p:(MB[dateOf(i).getMonth()]??.2)};
// Consumo diario de cada material con el plan actual, sin lluvia.
function cons(){
  const c={cem:0,hie:0,ari:0};
  for(const o of OB){if(!o.mat||!S.a[o.id]||!depsOk(o)||S.done[o.id]>=o.q)continue;const need=o.mat==='h'?REC:DREN,r=rateOf(o);for(const k in need)c[k]+=r*need[k]}
  return c;
}
// Avisos para planificar: proyectan el plan actual sobre los días de la semana.
function warnings(){
  const s=S.sem,n=s.d1-s.d0+1,W=[];
  const pd=payDay()*n,inc=S.loans.filter(l=>!l.ok&&l.arr<=s.d1).reduce((t,l)=>t+l.amt,0);
  if(S.cash+inc<pd)W.push(`La caja no alcanza para los jornales de la semana: hacen falta ${M(pd)}${inc?', contando el empréstito que llega':''}.`);
  const c=cons();
  for(const k in MAT){if(!(c[k]>0))continue;const dd=Math.floor(S.stock[k]/c[k]);if(dd>=n)continue;
    const tr=S.ord.filter(x=>x.m===k&&x.arr<=s.d1).sort((a,b)=>a.arr-b.arr)[0];
    W.push(`${MAT[k].n}: alcanza para ${pl(dd,'día')}${tr?`; llega ${fq(k,tr.q)} el ${fsh(tr.arr)}`:', y no llega nada esta semana'}.`)}
  for(const o of OB){const a=S.a[o.id],rem=o.q-S.done[o.id];if(!a||rem<=1e-6)continue;
    if(!depsOk(o)){W.push(`${o.sh} todavía no se puede empezar (falta ${depTxt(o)}): sus ${pl(a,'cuadrilla')} van a esperar.`);continue}
    const dd=Math.ceil(rem/rateOf(o));if(dd<n)W.push(`${o.sh} termina en ${dd===1?'1 día':`unos ${dd} días`} sin lluvia. Después, sus ${pl(a,'cuadrilla')} quedan sin obra hasta el lunes.`)}
  const fr=freeC();if(fr>0)W.push(`${fr===1?'Hay 1 cuadrilla':`Hay ${fr} cuadrillas`} sin obra: cobran el jornal igual.`);
  return W.length?W.map(x=>`<li>${esc(x)}</li>`).join(''):'<li class="okw">Sin avisos: con este plan, la gente y los materiales alcanzan para toda la semana.</li>';
}
// Almanaque de arriba: en el ciclo semanal, los días de la semana; en tiempo continuo, hoy y los días ya pronosticados.
// Los días que ya pasaron muestran si llovió; los que vienen, la probabilidad de lluvia. No genera clima nuevo (no toca el azar).
// Ícono de pronóstico según la probabilidad de lluvia (el 35% coincide con el resaltado del almanaque).
// La tormenta anunciada llega con 85%: por eso se reconoce desde el 80%.
const wxIc=p=>p>=.8?['bolt','tormenta']:p>=.6?['rain','lluvia']:p>=.35?['cloud','nublado']:p>=.2?['csun','algo nublado']:['sun','despejado'];
const icW=id=>`<svg class="ic wxi" aria-hidden="true" focusable="false"><use href="#i-w-${id}"/></svg>`;
function almanac(){
  const wk=S.ciclo&&S.sem&&S.ph==='play',now=wk&&S.fase==='plan'?S.d:Math.max(0,S.d-1);
  const a=wk?S.sem.d0:now,b=wk?S.sem.d1:Math.min(now+4,S.wx.length-1);let h='';
  const go=S.ph==='play'&&!S.ev&&(!wk||S.fase!=='parte');
  for(let i=a;i<=b;i++){const w=S.wx[i];if(!w)continue;const dl=`${dateOf(i).toLocaleDateString('es-UY',{weekday:'short'})} ${dateOf(i).getDate()}`;
    if(i<S.d)h+=`<li data-s="${w.r?'rain':'dry'}"${i===now?' data-now':''} title="${w.r?'Llovió':'Sin lluvia'}"><small>${esc(dl)}</small>${icW(w.r?'rain':'sun')}<span class="sr">${w.r?'llovió':'sin lluvia'}</span></li>`;
    else{const p=wk?fcP(i,S.d-1):w.p,[ic,wd]=wxIc(p),pc=Math.round(p*100),in_=`<small>${esc(dl)}</small>${icW(ic)}<b>${pc}%</b><span class="sr">${wd}</span>`;
      // Los días que vienen son botones: adelantan el juego hasta ese día.
      if(go&&i>now){const dn=dateOf(i).toLocaleDateString('es-UY',{weekday:'long',day:'numeric'}),t=`Adelantar hasta el ${dn} · ${wd}, ${pc}% de lluvia`;
        h+=`<li${p>=.35?' data-s="hi"':''}><button class="almgo" data-a="hasta" data-x="${i}" data-tip="${esc(t)}" aria-label="${esc(t)}">${in_}</button></li>`}
      else h+=`<li${p>=.35?' data-s="hi"':''}${i===now?' data-now':''} title="${wd[0].toUpperCase()+wd.slice(1)}, ${pc}% de lluvia">${in_}</li>`}}
  return h;
}
function vals(){
  const wk=S.ciclo&&S.ph==='play',f=S.fase,lock=wk&&f!=='plan';
  const V={lock},d=Math.min(Math.max(0,wk&&f==='plan'?S.d:S.d-1),INAU),fm=MUND-d,fi=INAU-d;
  V.wkS=wk?'':'hid';V.wkPlanS=wk&&f==='plan'?'':'hid';V.wkRunS=wk&&f==='run'?'':'hid';
  V.spS=wk&&f!=='run'?'hid':'';V.stepsS=wk?'hid':'';
  if(wk&&S.sem){const s=S.sem,n=s.d1-s.d0+1,k=S.d-s.d0;
    V.wkT=f==='parte'&&S.parte?`Parte de la semana ${S.parte.semana}`:`Semana ${s.n} · ${f==='plan'?'planificación':'en marcha'}`;
    V.wkD=f==='parte'&&S.parte?`${S.parte.desde} al ${S.parte.hasta} · ${pl(S.parte.dias,'día')}`:`${fsh(s.d0)} al ${fsh(s.d1)} · ${pl(n,'día')}`;
    V.wkL=f==='run'?`Semana ${s.n} · ${k?`día ${k} de ${n}`:'arranca'}`:f==='plan'?`Semana ${s.n} · planificando`:'Parte de obra';
    V.toEnd=dateOf(s.d1).getDay()===0?'Hasta el domingo':`Hasta el ${fsh(s.d1)}`;
    if(f==='plan')V.warnH=warnings();
  }
  V.fecha=fdate(d);if(S.acto!==2){wxGen(S.d+4);V.almH=almanac()}else V.almH='';
  V.faltan=fm>0?`${fm} días para el Mundial · ${fi} para la inauguración`:fi>0?`Ya empezó el Mundial · ${fi} días para la inauguración`:'Día de la inauguración';
  V.caja=V.caja2=M(S.cash);const short=wk&&f==='plan'&&S.sem&&S.cash+S.loans.filter(l=>!l.ok&&l.arr<=S.sem.d1).reduce((t,l)=>t+l.amt,0)<payDay()*(S.sem.d1-S.sem.d0+1);
  V.cajaS=S.cash<0?'bad':S.cash<15000||short?'warn':'';
  for(let i=0;i<4;i++)V['sp'+i]=S.sp===i?'on':'';
  V.autoS=S.autoP?'on':'';V.autoT=S.autoP?'sí':'no';
  V.lkMats=S.unl.mats||!S.guide?'':'hid';V.lkFin=S.unl.fin||!S.guide?'':'hid';V.lkTur=S.unl.tur||!S.guide?'':'hid';
  const sn=stageN();
  if(sn<0){V.misE='Modo libre';V.misT=allDone()?'Estadio terminado: podés inaugurarlo.':'Terminá antes del 13 de julio. Para inaugurar: campo, accesos y 40.000 lugares.';for(let i=0;i<3;i++){V['mi'+i]='';V['mc'+i]='hid'}}
  else{const m=MIS[sn],all=m[2].every(x=>x[1]());V.misE=m[0];V.misT=sn===4&&all?'Ya sabés todo. Ahora, a llegar al 13 de julio.':m[1];
    // Por semanas, poner el tiempo en marcha es el último paso: primero se arma el plan, después se empieza la semana.
    const its=sn===0&&S.ciclo?[m[2][1],m[2][2],['Apretá «Empezar la semana»: corre sola hasta el domingo',m[2][0][1]]]:m[2];
    for(let i=0;i<3;i++){const it=its[i];V['mi'+i]=it?it[0]:'';V['mc'+i]=!it?'hid':it[1]()?'ok':''}}
  V.inaugS=S.ph==='play'&&allDone()&&!lock?'':'hid';
  const fr=freeC();
  for(const o of OB){
    const id=o.id,a=S.a[id],P=pct(o);
    V['p_'+id]=Math.floor(P*100)+'%';V['w_'+id]=Math.min(100,P*100)+'%';
    V['c_'+id]=`${a} cuadrilla${a===1?'':'s'}`;V['cm_'+id]=`${a} de ${o.max} cuadrillas`;
    let s=S.stat[id];
    if(!s)s=isDone(o)?'Terminada':S.done[id]>=o.q-1e-6?'Creciendo el césped':!depsOk(o)?'Esperando: '+depTxt(o):!a?'Sin cuadrillas':'Lista para trabajar';
    V['s_'+id]=s;V['st_'+id]=/^(Falta|Detenida|Parada)/.test(s)?'bad':/^(Trabajando|Terminada)/.test(s)?'ok':'';
    V['sel_'+id]=S.sel===id?'on':'';V['vis_'+id]=vis(o)?'':'hid';
    V['q_'+id]=id==='campo'&&S.done.campo>=o.q-1e-6?`Drenaje listo · césped ${Math.round(S.grow/GROW*100)}% crecido`:`${n0(S.done[id])} de ${n0(o.q)} ${o.u}`;
    const r=rateOf(o),rem=o.q-S.done[id];
    V['rate_'+id]=a&&rem>0?`rinde ≈ ${n0(r)} ${o.u.replace(/ de .*/,'')}/día · ≈ ${Math.ceil(rem/r)} días sin lluvia`:rem>0?'Asigná cuadrillas para avanzar':'';
    V['das_'+id]=lock||fr<=0||a>=o.max||rem<=1e-6;V['dun_'+id]=lock||a<=0;
    if(o.mat){
      const need=o.mat==='h'?REC:DREN;
      for(const k in need){const tr=S.ord.filter(x=>x.m===k).reduce((s,x)=>s+x.q,0);
        V[`calc_${id}_${k}`]=`${n0(rem)} × ${k==='hie'?'0,06 t':nfx.format(need[k])+' '+(k==='cem'?'bolsas':'m³')} = ${fq(k,rem*need[k])} de ${MAT[k].n.toLowerCase()} · tenés ${fq(k,S.stock[k])}${tr?` y ${fq(k,tr)} en camino`:''}`}
    }
  }
  V.free=`Cuadrillas libres: ${fr} de ${S.crews}`;
  V.crews=String(S.crews);V.obreros=`${n0(S.crews*100)} obreros`;V.freeN=String(fr);V.pay=M(payDay());
  V.dhire=lock||S.crews>=MAXC||S.cash<HIRE;V.dfire=lock||fr<=0;
  for(let i=1;i<=3;i++)V['t'+i]=S.tur===i?'on':'';
  V.turInfo=`Con ${S.tur} turno${S.tur>1?'s':''} cada cuadrilla rinde ×${nf2.format(TF[S.tur])} y cobra ×${nf2.format(WF[S.tur])} por día.${S.refl?'':' Para 2 o 3 turnos hacen falta reflectores.'}`;
  V.reflS=S.refl?'hid':'';V.drefl=lock||S.cash<REFL;
  V.fat=S.fat<25?'bajo':S.fat<60?'medio':'alto';V.fatW=S.fat+'%';V.acc=String(S.acc);
  const cn=cons();
  for(const k in MAT){
    const tr=S.ord.filter(x=>x.m===k);const lag=MAT[k].lag+(k==='ari'?S.lagx:0);
    V['st_'+k]=fq(k,S.stock[k]);
    V['tr_'+k]=tr.length?`${fq(k,tr.reduce((s,x)=>s+x.q,0))} · ${fsh(Math.min(...tr.map(x=>x.arr)))}`:'nada';
    V['pr_'+k]=`$ ${nf2.format(MAT[k].p*S.pm[k])}${S.pm[k]>1?' ↑':''}`;
    V['al_'+k]=cn[k]>0?`${Math.floor(S.stock[k]/cn[k])} días`:'sin consumo';
    V['lag_'+k]=`tarda ${lag} días`;
    for(const x of MAT[k].q){const c=x*MAT[k].p*S.pm[k];V[`cost_${k}_${x}`]=M(c);V[`dbuy_${k}_${x}`]=lock||S.cash<c}
  }
  const sp=S.spent,tot=sp.sal+sp.mat+sp.otr,mx=Math.max(1,sp.sal,sp.mat,sp.otr);
  V.gast=M(tot);V.vSal=M(sp.sal);V.vMat=M(sp.mat);V.vOtr=M(sp.otr);
  V.wSal=sp.sal/mx*100+'%';V.wMat=sp.mat/mx*100+'%';V.wOtr=sp.otr/mx*100+'%';
  const got=S.loans.filter(l=>l.ok);V.deuda=M(got.reduce((s,l)=>s+l.amt,0));
  V.intr=got.length?`intereses ≈ ${M(got.reduce((s,l)=>s+l.amt*l.rate,0))}`:'sin deuda';
  V.loanInfo=S.loans.length>=MAXL?'No se aprueban más empréstitos':`Llega en 12 días · interés del ${Math.round(loanRate()*100)}%`;
  V.dloan=lock||S.loans.length>=MAXL;
  const pe=S.loans.filter(l=>!l.ok);V.pend=pe.length?'En trámite: '+pe.map(l=>`${M(l.amt)} llega el ${fsh(l.arr)}`).join(' · '):'';
  // Ficha chica: cuánto dura el material que usa la obra elegida.
  const so=OBI[S.sel];let fmh='';
  if(so&&so.mat&&(S.unl.mats||!S.guide)&&!isDone(so)){const need=so.mat==='h'?REC:DREN;
    for(const k in need){if(cn[k]>0){const dd=Math.floor(S.stock[k]/cn[k]),tr=S.ord.filter(x=>x.m===k).sort((a,b)=>a.arr-b.arr)[0];
        fmh+=`<li${dd<3?' class="lo"':''}>${MAT[k].n}: alcanza para ${pl(dd,'día')}${tr?` · llega más el ${fsh(tr.arr)}`:''}</li>`}
      else fmh+=`<li>${MAT[k].n}: ${fq(k,S.stock[k])} en depósito</li>`}}
  V.fmat=fmh;V.fmatS=fmh?'':'hid';
  // Avisos sobre el mapa: la oficina, si hay cuadrillas sin obra; la barraca, si un material se acaba en menos de 3 días sin pedido en camino.
  let low=false;for(const k in MAT){if(!(cn[k]>0)||(S.guide&&!S.unl.mats))continue;const dd=S.stock[k]/cn[k];if(dd<3&&!S.ord.some(x=>x.m===k&&x.arr<=S.d+dd+1))low=true}
  const al=S.ph==='play'&&fr>0,bl=S.ph==='play'&&low;setOfiAlert(al);setBarAlert(bl);V.ofiS=al?'warn':'';
  V.barS=S.guide&&!S.unl.mats?'hid':bl?'warn':'';
  V.code=S.code;
  return V;
}
export function bind(){
  const V=vals();
  for(const e of document.querySelectorAll('[data-k]')){const v=V[e.dataset.k];if(v!==undefined&&e.textContent!==v)e.textContent=v}
  for(const e of document.querySelectorAll('[data-w]')){const v=V[e.dataset.w];if(v!==undefined)e.style.width=v}
  for(const e of document.querySelectorAll('[data-h]')){const v=V[e.dataset.h];if(v!==undefined&&e._h!==v){e._h=v;e.innerHTML=v}}
  for(const e of document.querySelectorAll('[data-dis]')){const v=!!V[e.dataset.dis];if(e.disabled!==v)e.disabled=v}
  for(const e of document.querySelectorAll('[data-cls]')){const v=V[e.dataset.cls];if(v!==undefined&&e.dataset.s!==v){e.dataset.s=v;if(e.tagName==='BUTTON'&&e.closest('.sp,.seg'))e.setAttribute('aria-pressed',v==='on')}}
  if(card.dataset.m==='parte'&&!modal.hidden&&S.fase!=='parte')hide(); // el parte ya se respondió (por ejemplo, desde una prueba automática)
}
const logHTML=()=>S.log.slice(-200).reverse().map(l=>`<li${l.tipo==='reflexión'?' class="rf"':''}><em>${esc(l.fecha)}</em>${esc(l.detalle)}</li>`).join('')||'<li>Todavía no hay decisiones registradas.</li>';
function buildList(){
  q('#obl').innerHTML=OB.map(o=>`<li data-cls="vis_${o.id}"><button class="ob" data-a="sel" data-x="${o.id}" data-cls="sel_${o.id}"><span class="nm">${o.n}</span><span class="bar"><i data-w="w_${o.id}"></i></span><span class="mt"><b data-k="p_${o.id}"></b> · <span data-k="c_${o.id}"></span> · <span data-k="s_${o.id}"></span></span></button></li>`).join('');
  q('#matl').innerHTML=Object.entries(MAT).map(([k,m])=>`<div class="mat"><h3>${m.n}</h3><p class="small">${m.o} · <span data-k="lag_${k}"></span></p>
   <div class="mg"><div><small>En depósito</small><b data-k="st_${k}"></b></div><div><small>En camino</small><b data-k="tr_${k}"></b></div><div><small>Precio por ${k==='cem'?'bolsa':k==='hie'?'tonelada':'m³'}</small><b data-k="pr_${k}"></b></div><div><small>Alcanza para</small><b data-k="al_${k}"></b></div></div>
   <div class="row">${m.q.map(x=>`<button class="btn" data-a="buy" data-x="${k}" data-y="${x}" data-dis="dbuy_${k}_${x}">+ ${fq(k,x)}<small data-k="cost_${k}_${x}"></small></button>`).join('')}</div></div>`).join('');
}
function buildDet(){
  const o=OBI[S.sel],id=o.id;
  const calc=o.mat?`<details><summary>¿Cuántos materiales faltan?</summary>${Object.keys(o.mat==='h'?REC:DREN).map(k=>`<p data-k="calc_${id}_${k}"></p>`).join('')}</details>`:'';
  q('#det').innerHTML=`<h2>${o.n}</h2><p class="hist">${o.h}</p>${o.saga?`<p class="sagap">${SAGA}${o.saga}</p>`:''}
   <span class="bar big"><i data-w="w_${id}"></i></span>
   <p><b data-k="p_${id}"></b> · <span data-k="q_${id}"></span></p>
   <p class="st" data-k="s_${id}" data-cls="st_${id}"></p>
   <div class="asg"><button data-a="un" data-x="${id}" data-dis="dun_${id}" aria-label="Quitar una cuadrilla de ${o.n}">−</button>
   <div><b data-k="cm_${id}"></b><small data-k="rate_${id}"></small></div>
   <button data-a="as" data-x="${id}" data-dis="das_${id}" aria-label="Agregar una cuadrilla a ${o.n}">+</button></div>
   <p class="small" data-k="free"></p>${calc}`;
}
// Ventanas flotantes sobre el mapa: una por vez, ancladas a lo que las abre. Escape o la cruz las cierran.
function win(id){
  win.now=id;app.dataset.win=id||'';if(id&&fichaId)ficha(null);for(const w of document.querySelectorAll('.win'))w.hidden=w.id!=='w-'+id;setOfi(id==='ofi');setBar(id==='bar');
  for(const b of document.querySelectorAll('[data-a=win]'))b.setAttribute('aria-expanded',String(b.dataset.x===id));
  if(id==='fin'&&S){S.fl.fin=1;dirty=true}
  if(id){const w=q('#w-'+id),f=w&&w.querySelector('.x');if(f)f.focus({preventScroll:true})}
}
function tab(t){
  tabNow=t;
  for(const b of document.querySelectorAll('#w-ofi .tabs button'))b.setAttribute('aria-selected',b.dataset.x===t);
  for(const p of document.querySelectorAll('#w-ofi .pane'))p.hidden=p.id!=='p-'+t;
}

// Ficha chica junto a la obra tocada en el mapa: avance, cuadrillas y materiales, sin abrir la oficina.
let fichaId=null;
function ficha(id){
  fichaId=id;const f=q('#ficha');if(!id){f.hidden=true;return}
  const o=OBI[id];
  f.innerHTML=`<button class="x" data-a="close-ficha" aria-label="Cerrar la ficha">×</button><b class="fn">${o.n}</b>
   <span class="bar"><i data-w="w_${id}"></i></span><p class="fp"><b data-k="p_${id}"></b> · <span data-k="q_${id}"></span></p>
   <p class="st" data-k="s_${id}" data-cls="st_${id}"></p>
   <div class="asg"><button data-a="un" data-x="${id}" data-dis="dun_${id}" aria-label="Quitar una cuadrilla de ${o.n}">−</button>
   <div><b data-k="cm_${id}"></b><small data-k="rate_${id}"></small></div>
   <button data-a="as" data-x="${id}" data-dis="das_${id}" aria-label="Agregar una cuadrilla a ${o.n}">+</button></div>
   <ul class="fm" data-h="fmat" data-cls="fmatS"></ul>
   <div class="fr"><span class="small" data-k="free"></span><button class="btn" data-a="ficha-ofi">Ver en la oficina</button></div>`;
  f.hidden=false;f.style.visibility='hidden';dirty=true;
}
// Cada cuadro: la ficha sigue a la etiqueta de su obra cuando la cámara se mueve.
export function place(){
  const f=q('#ficha');if(f.hidden)return;
  const r=q('#cv').getBoundingClientRect(),w=f.offsetWidth,h=f.offsetHeight,g=10,top=Math.max(q('.top').getBoundingClientRect().bottom,q('.hud.t').getBoundingClientRect().bottom)+g,bot=q('.hud.b').getBoundingClientRect().top-g;
  let x,y;
  if(ANC.id===fichaId){x=r.left+ANC.x-w/2;y=r.top+ANC.y-h-g;if(y<top)y=r.top+ANC.y+24+g+g}
  else{x=(innerWidth-w)/2;y=bot-h}
  x=Math.max(g,Math.min(innerWidth-w-g,x));y=Math.max(top,Math.min(bot-h,y));
  f.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;f.style.visibility='';
}
// Desde el mapa: la casilla abre la oficina; una obra abre su ficha chica; tocar el suelo la cierra.
export function select(id){
  // Acto 2: tocar una tribuna abre su ficha de diseño; el resto del mapa no hace nada por ahora.
  if(S.acto===2){if(S.ph==='diseno'&&id&&elige2(id))sfx('click');return}
  sfx(id==='ofi'||id==='bar'?(win.now===id?'close':'open'):'click');
  if(id==='ofi'){ficha(null);win(win.now==='ofi'?null:'ofi');return}
  // Barraca: en el modo con guía se abre recién en la etapa de los materiales.
  if(id==='bar'){ficha(null);if(S.guide&&!S.unl.mats){toast('La barraca abre cuando la guía llegue a los materiales.');return}win(win.now==='bar'?null:'bar');return}
  if(id&&id.startsWith('foto')){ficha(null);win(null);act('foto',id.slice(4));dirty=true;return}
  if(!id){if(fichaId){ficha(null);dirty=true}return}
  win(null);S.sel=id;buildDet();ficha(id);
}
// Desde la lista de la oficina: la obra se muestra en la misma ventana.
function selList(id){ficha(null);S.sel=id;buildDet();tab('obras');win('ofi');q('#w-ofi').scrollTop=0;dirty=true}
// Sello de lo que viene de la saga de libros 1930 (ficción), para no confundirlo con la historia.
const SAGA='<span class="saga" title="Ficción tomada de la saga de libros 1930">Saga 1930</span>';
export function toast(m,k=''){sfx('toast');const el=document.createElement('div');el.className='toast '+k;el.textContent=m;const box=q('#toasts');box.prepend(el);while(box.children.length>3)box.lastChild.remove();setTimeout(()=>el.remove(),5200)}
// Encuadre del estadio en el área libre de la pantalla.
const app=q('#app');
// Mientras el panel se desliza, el estadio se reencuadra en cada cuadro para acompañarlo.
function insets(){
  const desk=innerWidth>760,bar=q('.top').getBoundingClientRect(),hb=q('.hud.b').getBoundingClientRect(),m=q('.mis');
  // En el celular, la misión va justo debajo del almanaque (su alto cambia según el texto de la semana).
  const mt=desk?'':Math.round(q('.hud.t').getBoundingClientRect().bottom+8)+'px';if(m.style.top!==mt)m.style.top=mt;
  const mis=m.getBoundingClientRect();
  setInsets({l:0,t:desk?bar.bottom:Math.max(bar.bottom,mis.bottom),r:0,b:Math.max(0,innerHeight-hb.top)});
}
function uact(a,x,y){
  if(a==='snd'){sound.toggle();sndUI();return}
  sfx(a==='buy'||a==='loan'?'coin':a==='semana'?'semana':a==='win'?(win.now===x?'close':'open'):a==='close-win'||a==='close'||a==='close-ficha'?'close':a==='about'||a==='cuad'?'open':'click');
  if(a==='cam'){if(x==='in')camZoom(1.3,undefined,undefined,false);else if(x==='out')camZoom(1/1.3,undefined,undefined,false);else camHome();return}
  if(a==='about'){show(`<button class="x" data-a="close" aria-label="Cerrar">×</button>`+q('#about').innerHTML+SIG,true,'about');return}
  if(a==='win'){win(win.now===x?null:x);return}
  if(a==='close-win'){win(null);return}
  if(a==='cuad'){cuadernos(x);return}
  if(a==='hasta'){const d=+x;if(S.ph!=='play'||S.ev)return;
    // En el modo semanal, si se está planificando, tocar un día arranca la semana.
    const prev=S.spPrev;if(S.ciclo&&S.fase==='plan')act('semana');else if(S.ciclo&&S.fase!=='run')return;
    goTo={d,prev};act('sp',3);dirty=true;return}
  if(a==='close'){hide();return}
  if(a==='tab'){tab(x);return}
  if(a==='sel'){selList(x);return}
  if(a==='close-ficha'){ficha(null);return}
  if(a==='ficha-ofi'){const id=fichaId;ficha(null);selList(id);return}
  act(a,x,y);dirty=true;
}
// Sonido: el navegador lo habilita recién con el primer gesto. La M silencia; el control deslizante ajusta el volumen.
for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,unlock,{capture:true,passive:true});
function sndUI(){const b=q('.sndb'),v=q('.sndv');if(!b)return;const m=sound.mute;b.setAttribute('aria-pressed',String(m));
  b.dataset.tip=m?'Sonido: silenciado (M)':'Sonido: activado (M)';b.querySelector('use').setAttribute('href',m?'#i-mute':'#i-vol');v.value=m?0:sound.vol;if(tipFor===b)tipShow(b)}
document.addEventListener('input',e=>{if(e.target.matches('.sndv')){sound.setVol(+e.target.value);sndUI()}});
document.addEventListener('change',e=>{if(e.target.matches('.sndv'))sfx('click')});
document.addEventListener('keydown',e=>{if((e.key==='m'||e.key==='M')&&!e.target.closest?.('textarea,input,select')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){unlock();sound.toggle();sndUI()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(b.dataset.a==='flip'){flip(b);return}uact(b.dataset.a,b.dataset.x,b.dataset.y)});
// Escape cierra los diálogos que solo informan (Acerca del juego, cómo funciona la semana).
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.hidden&&fichaId){ficha(null);return}if(e.key==='Escape'&&modal.hidden&&win.now){win(null);return}if(e.key==='Escape'&&!modal.hidden&&['about','ciclo','cuad'].includes(card.dataset.m)){hide();dirty=true}});
// Texto al pasar el mouse (o al llegar con el teclado) sobre los botones con ícono.
const tipEl=document.createElement('div');tipEl.className='tip';tipEl.setAttribute('aria-hidden','true');tipEl.hidden=true;document.body.append(tipEl);
let tipFor=null;
function tipShow(b){tipFor=b;tipEl.textContent=b.dataset.tip;tipEl.hidden=false;
  const r=b.getBoundingClientRect(),w=tipEl.offsetWidth,h=tipEl.offsetHeight,side=b.closest('.camc');
  let x,y;if(side){x=r.left-w-8;y=r.top+r.height/2-h/2}else{x=r.left+r.width/2-w/2;y=r.top-h-8;if(y<6)y=r.bottom+8}
  x=Math.max(6,Math.min(innerWidth-w-6,x));y=Math.max(6,y);tipEl.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
function tipHide(){tipFor=null;tipEl.hidden=true}
document.addEventListener('pointerover',e=>{const b=e.target.closest('[data-tip]');if(b&&e.pointerType!=='touch')tipShow(b);else if(!b&&tipFor)tipHide()});
document.addEventListener('focusin',e=>{const b=e.target.closest('[data-tip]');if(b&&b.matches(':focus-visible'))tipShow(b);else if(tipFor)tipHide()});
document.addEventListener('focusout',()=>{if(tipFor)tipHide()});
document.addEventListener('pointerdown',()=>{if(tipFor)tipHide()},true);
document.addEventListener('keydown',e=>{if(e.target.closest('textarea,input')||S.ph!=='play'||S.ev||!modal.hidden)return;if(e.key===' '&&!e.target.closest('button')){e.preventDefault();
  if(S.ciclo&&S.fase==='plan')uact('semana');else if(!S.ciclo||S.fase==='run')uact('sp',S.sp?0:S.spPrev||1)}});

// Teclado para la cámara: flechas para moverse, + y − para el zoom, 0 para volver a centrar.
document.addEventListener('keydown',e=>{if(e.target.closest('textarea,input,select')||!modal.hidden||S.ph==='intro'||e.ctrlKey||e.metaKey||e.altKey)return;
  const m={ArrowLeft:[90,0],ArrowRight:[-90,0],ArrowUp:[0,90],ArrowDown:[0,-90]}[e.key];
  if(m){e.preventDefault();camPan(m[0],m[1],false)}else if(e.key==='+'||e.key==='=')camZoom(1.3,undefined,undefined,false);else if(e.key==='-')camZoom(1/1.3,undefined,undefined,false);else if(e.key==='0')camHome()});
/* ---------- diálogos ---------- */
// Libreta de Erre (capa de la saga): los cuatro huecos de 1930 y cómo va cada uno en esta partida.
function huecoSt(id){
  if(id==='esc'){const e=S.esc;if(e&&e.st==='puesta')return['ok','Reparado: la escultura está en la proa'];if(e&&e.st==='enc')return['run',`En camino: llega el ${fsh(e.u)}`];if(e&&e.st==='no')return['no','Quedó como en 1930'];return['run','Pista: terminá la Torre de los Homenajes']}
  if(id==='arco'){const a=S.arco,n=S.fotos.length,N=FOTOS.length;if(a&&a.st==='guardado')return['ok','Reparado: el arco está guardado en el obrador'];if(a&&a.st==='no')return['no','Quedó como en 1930'];
    if(n>=N)return['run',S.d>=MUND?'Pista completa: decidí qué hacer con el arco':'Pista completa: esperá al 13 de julio'];return['run',`Pista: buscá en el mapa las fotos de Erre (${n} de ${N})`]}
  return['','No se repara desde la obra'];
}
// Al final de la partida: cómo quedó cada hueco (capa de la saga). Lo que todavía estaba "en camino" se cuenta como no reparado.
function huecoFin(id){
  if(id==='esc'){const e=S.esc;if(e&&e.st==='puesta')return['ok','Reparado: la Alegoría de la Victoria está en la proa'];if(e&&e.st==='enc')return['no','La escultura no llegó a tiempo'];if(e)return['no','Quedó como en 1930: la proa vacía'];return['no','La torre no se terminó: la proa nunca estuvo lista']}
  if(id==='arco'){const a=S.arco,n=S.fotos.length,N=FOTOS.length;if(a&&a.st==='guardado')return['ok','Reparado: el arco del primer gol está guardado'];if(a)return['no','Quedó como en 1930: el arco se perdió'];
    return['no',n<N?`Encontraste ${n} de ${N} fotos de Erre: el arco se perdió`:'Tenías las tres fotos, pero la obra terminó antes del 13 de julio']}
  return['','No se repara desde la obra'];
}
// Cuadernos: el Libro de obra (el registro de decisiones) y, desde que llega el sobre, la Libreta de Erre.
function cuadernos(t){
  if(t!=='erre'&&t!=='libro')t='libro';if(t==='erre'&&!S.erre)t='libro';
  const tb=(id,l)=>`<button role="tab" data-a="cuad" data-x="${id}" aria-selected="${t===id}">${l}</button>`;
  const body=t==='libro'?`<h2 id="mt">Libro de obra</h2><p class="small">Cada decisión queda anotada con su fecha. El libro es anónimo: solo lleva el código de partida, <b>${esc(S.code)}</b>. Al final se puede copiar para el docente.</p><ol id="logl">${logHTML()}</ol>`
   :`${SAGA}<h2 id="mt">Los huecos de Erre</h2><p>Cuatro cosas que pudieron pasar en 1930 y no pasaron. Algunas se pueden reparar desde la obra.</p>
  <ol class="huecos">${HUECOS.map(h=>{const[k,s]=huecoSt(h.id);return`<li data-s="${k}"><b>${h.t}</b><span>${h.d}</span><em>${s}</em></li>`}).join('')}</ol>`;
  show(`<button class="x" data-a="close" aria-label="Cerrar">×</button><span class="kick">Cuadernos</span>${S.erre?`<nav class="tabs ctabs" role="tablist">${tb('libro','Libro de obra')}${tb('erre','Libreta de Erre')}</nav>`:''}${body}`,false,'cuad');
}
const card=q('#card'),modal=q('#modal');
function show(html,wide,m=''){if(fichaId)ficha(null);card.dataset.m=m;card.className='card'+(wide?' wide':'');card.innerHTML=html;modal.hidden=false;card.scrollTop=0;const f=card.querySelector('button');if(f)f.focus({preventScroll:true})}
function hide(){modal.hidden=true}
// Cabecera y firma de las pantallas de inicio y final, con los logos de 1930 y de Ceibal.
const mast=()=>`<div class="mast"><img src="assets/logo-1930.png" width="640" height="224" alt="1930"><span>${S.acto===2?'Centenario · Tu Centenario 2030':'Centenario · La obra contra el reloj'}</span></div>`;
// Selector de acto, arriba de la pantalla de inicio.
const actos=()=>`<div class="actos" role="group" aria-label="Elegí el acto">${[[1,'Acto 1','La obra · 1929–1930'],[2,'Acto 2','Tu Centenario · 2030']].map(([n,a,b])=>`<button data-a="acto" data-x="${n}" aria-pressed="${S.acto===n}"><b>${a}</b><span>${b}</span></button>`).join('')}</div>`;
const SIG=`<div class="sig"><i class="lceibal" role="img" aria-label="Ceibal"></i><span>Prototipo · propuesta para el NEV de Ceibal<br>Inspirado en el universo 1930 de Desafío Profundo</span></div>`;
function openIntro(){
  if(S.acto===2)return openIntro2();
  show(`${mast()}${actos()}<span class="kick">Acto 1 · 1929–1930</span><h2 id="mt">Montevideo, 3 de setiembre de 1929</h2>
  <p>Uruguay va a organizar la primera Copa del Mundo y prometió un gran estadio de hormigón, proyectado por el arquitecto Juan Antonio Scasso. Hoy empiezan las excavaciones en un terreno baldío del Parque de los Aliados, hoy Parque Batlle.</p>
  <p>Vos dirigís la obra. Lo ideal es terminar antes del <b>13 de julio de 1930</b>, cuando empieza el Mundial. El límite es el <b>18 de julio</b>, centenario de la Jura de la Constitución: ese día debuta Uruguay.</p>
  <p>Arrancás con <b>$ 200.000</b>, lo que se pensaba gastar en 1929, y 4 cuadrillas excavando.</p>
  <p>Con la guía, el juego se aprende por etapas: primero la gente, después los materiales, el clima y los turnos, la plata y, al final, las tribunas. Arriba a la izquierda vas a ver siempre qué hacer. La obra se maneja desde la <b>Oficina de obra</b>, la casilla con cartel en el mapa; los materiales se piden en la <b>barraca</b>, frente a la entrada; y la plata se maneja desde la <b>caja</b>, abajo a la derecha.</p>
  <fieldset class="tmode"><legend>¿Cómo pasa el tiempo?</legend>
   <label><input type="radio" name="tiempo" value="sem" checked><span><b>Por semanas</b> (recomendado). Cada lunes el tiempo se detiene y planificás cuadrillas, pedidos y turnos, con el pronóstico a la vista. Después la semana corre sola y el domingo recibís el parte de obra.</span></label>
   <label><input type="radio" name="tiempo" value="con"><span><b>Tiempo continuo.</b> El tiempo corre día a día, en Lento, Normal o Rápido, y podés cambiar todo en cualquier momento.</span></label>
  </fieldset>
  <p class="small">Las fechas y los hechos históricos salen de fuentes publicadas. Cantidades, precios y rendimientos son valores de juego.</p>
  <button class="go" data-a="start" data-x="g">Empezar con guía</button><button class="go2" data-a="start" data-x="f">Modo libre: todo desde el principio</button>${SIG}`,false,'intro');
}
// Acto 2: por ahora solo cuenta de qué se trata (está en construcción, ver docs/ACTO2.md).
function openIntro2(){
  show(`${mast()}${actos()}<span class="kick">Acto 2 · 2027–2030</span><h2 id="mt">Tu Centenario 2030</h2>
  <p>Casi cien años después, el Centenario sigue en pie y en uso. En 2030 se cumplen cien años de la primera Copa del Mundo, y uno de los partidos que lo celebran se juega en Uruguay. El estadio necesita una reforma.</p>
  <p>Vos la diseñás: qué hacés con cada tribuna, qué sumás alrededor y cómo cuidás la Torre de los Homenajes. Después dirigís la obra mes a mes, de 2027 a 2029, entre permisos, plata que se demora y partidos que no se pueden suspender.</p>
  <p>Vecinos del Parque Batlle, AUF, Intendencia, hinchas, personas con discapacidad y patrimonio quieren cosas distintas. No hay una respuesta correcta: al final presentás tu proyecto y la clase lo vota.</p>
  <div class="obra2"><b>En construcción.</b> Ya podés diseñar tu estadio y dirigir la obra, mes a mes. Al final, tarjetas con cómo quedó cada actor, la memoria de tu proyecto y un código para el ranking de la clase.</div>
  <p class="small">Los hechos de 2030 salen de fuentes publicadas hasta diciembre de 2026. Las opciones, los costos y las capacidades del juego son valores de juego.</p>
  <p>Con la guía, el acto va por etapas: primero las tribunas, después el entorno, la obra y el cierre. Sin guía, todo está abierto desde el principio.</p>
  <button class="go" data-a="start2" data-x="g">Empezar con guía</button><button class="go2" data-a="start2" data-x="f">Sin guía: todo abierto</button><button class="go2" data-a="acto" data-x="1">Volver al Acto 1</button>
  <p class="small aulin">¿Sos docente? <button class="lnk" data-a="aulaabr">Modo aula: juntar los proyectos de la clase y votarlos</button></p>${SIG}`,false,'intro');
}
// Volver al inicio desde el diseño o la obra del Acto 2 (se pierde el proyecto).
function salirA2(){setS(fresh(undefined,2));buildDet();entra2();win(null);openIntro();sfx('close');dirty=true}
// Modo aula: ver el estadio de un proyecto en el mapa, sin jugar (fase 'aula', con el diseño del código).
function verAula(P){
  setS(fresh(undefined,2));S.ph='aula';S.d2=JSON.parse(JSON.stringify(P.d2));buildDet();entra2();win(null);hide();camHome();
  q('#app').classList.add('aula');const b=q('#aulab');b.hidden=false;
  b.querySelector('span').textContent=`${P.nombre?`«${P.nombre}»`:'Proyecto sin nombre'} · nivel ${P.r.tier} · ${P.r.cap.toLocaleString('es-UY')} lugares`;
  b.querySelector('button').focus({preventScroll:true});sfx('open');dirty=true;
}
function salirAula(){q('#app').classList.remove('aula');q('#aulab').hidden=true;if(S.ph!=='intro'||S.acto!==2){setS(fresh(undefined,2));buildDet()}entra2();openIntro();sfx('close');dirty=true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=aulaabr],[data-a=aulavolver]');if(!b)return;e.stopPropagation();
  if(b.dataset.a==='aulavolver'){q('#app').classList.remove('aula');q('#aulab').hidden=true}openAula();sfx('open')},true);
// Cómo funciona una semana: se muestra una vez, al empezar una partida por semanas.
function openCiclo(){
  show(`<button class="x" data-a="close" aria-label="Cerrar">×</button><span class="kick">Cómo se juega</span><h2 id="mt">Cada semana, en tres tiempos</h2>
  <ol class="ciclo">
   <li><b>Planificá.</b> Cada lunes el tiempo se detiene. Contratá y asigná cuadrillas, pedí materiales y elegí turnos. Mirá el pronóstico de lluvia y los avisos: te dicen qué va a faltar si seguís con ese plan.</li>
   <li><b>La semana corre.</b> Apretá «Empezar la semana» y los días pasan solos. Podés pausar para mirar, pero el plan queda fijo hasta el lunes. Los imprevistos la interrumpen y te piden decidir.</li>
   <li><b>Parte de obra.</b> El domingo ves qué avanzó, cuánto costó y cuántas jornadas se perdieron y por qué. Una pregunta corta te ayuda a pensar la semana siguiente.</li>
  </ol>
  <p class="small">La primera semana es corta: el 3 de setiembre de 1929 fue martes.</p>
  <button class="go" data-a="close">A planificar</button>`,false,'ciclo');
}
function openEv(id){
  const e=EV[id];if(!e){hide();return}
  sfx(e.saga?'saga':e.les?'etapa':'alerta');
  show(`<span class="kick">${e.les?'Nueva etapa':fdate(Math.min(S.evd?.[id]??S.d,INAU))}</span>${e.saga?SAGA:''}<h2 id="mt">${e.t}</h2>${e.les||e.html?`<div>${e.b}</div>`:`<p>${e.b}</p>`}<div class="opts">${e.o.map((o,i)=>`<button class="opt" data-a="ch" data-x="${i}"><b>${o.t}</b>${o.d?`<span>${o.d}</span>`:''}</button>`).join('')}</div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=ch],[data-a=start],[data-a=start2],[data-a=acto],[data-a=again],[data-a=copy],[data-a=parteok],[data-a=ver2],[data-a=copycod]');if(!b)return;if((b.dataset.a==='start'||b.dataset.a==='start2')&&S.ph!=='intro')return;if(b.dataset.a==='acto'&&S.ph!=='intro'&&S.ph!=='end'&&S.ph!=='fin2')return;e.stopPropagation();
  const a=b.dataset.a;
  if(a==='ch')choose(+b.dataset.x);
  else if(a==='start'){const t=card.querySelector('input[name=tiempo]:checked');hide();begin(b.dataset.x!=='f',!t||t.value==='sem');if(S.ciclo&&!S.ev)openCiclo()}
  else if(a==='parteok'){const o=card.querySelector('input[name=pq]:checked'),t=card.querySelector('#pqt');hide();act('parte',{op:o?+o.value:undefined,txt:t?t.value:''})}
  else if(a==='start2'){hide();empezar2(b.dataset.x!=='f');sfx('open')}
  else if(a==='ver2'){hide();sfx('close')}
  else if(a==='again'){setS(fresh());buildDet();entra2();openIntro()}
  else if(a==='acto'){const n=+b.dataset.x;if(n!==S.acto||S.ph!=='intro'){setS(fresh(undefined,n));buildDet()}entra2();win(null);openIntro();sfx('click')}
  else if(a==='copycod'){const t=q('#cod2').textContent;navigator.clipboard?.writeText(t).then(()=>{b.textContent='Copiado'},()=>{getSelection().selectAllChildren(q('#cod2'));b.textContent='Seleccionado: copialo con Ctrl+C'})}
  else if(a==='copy'){const t=exportTxt();q('#exp').value=t;navigator.clipboard?.writeText(t).then(()=>{b.textContent='Copiado'},()=>{q('#exp').select();b.textContent='Seleccionado: copialo con Ctrl+C'})}
  dirty=true;
},true);
// Parte de obra: qué avanzó, cuánto costó, qué se perdió y por qué, y una pregunta corta para pensar la semana.
// Las jornadas perdidas cuentan cuadrillas por día: 3 cuadrillas paradas 2 días son 6 jornadas.
function openParte(){
  const p=S.parte;if(!p)return;
  sfx('parte');
  const av=Object.values(p.avance),j=p.jornadas_perdidas,dp=p.dias_perdidos,g=p.gasto,mx=Math.max(1,g.jornales,g.materiales,g.otros);
  const avH=av.length?`<ul class="pav">${av.map(o=>`<li><span>${esc(o.obra)}</span><span class="bar"><i style="width:${o.de}%"></i><i class="nw" style="left:${o.de}%;width:${Math.max(0,o.a-o.de)}%"></i></span><b>${o.de}% → ${o.a}%</b></li>`).join('')}</ul>`
    :'<p>Ninguna obra avanzó esta semana.</p>';
  const L=[[j.lluvia,`Lluvia${dp.lluvia?` (${pl(dp.lluvia,'día')})`:''}`],[j.material,'Falta de material'],[j.esperando,'Esperando que termine otra obra'],
    [j.sin_obra,'Cuadrillas sin obra asignada'],[j.sin_plata,`Sin plata para jornales${dp.sin_plata?` (${pl(dp.sin_plata,'día')})`:''}`],[j.paro,`Paro${dp.paro?` (${pl(dp.paro,'día')})`:''}`]].filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]);
  const lostH=L.length?`<ul class="plost">${L.map(([n,t])=>`<li><span>${t}</span><b>${pl(n,'jornada')}</b></li>`).join('')}</ul><p class="small">Una jornada es una cuadrilla parada un día: cobra igual y no avanza.</p>`
    :`<p>No se perdió ninguna jornada${dp.lluvia?`, aunque llovió ${pl(dp.lluvia,'día')}`:''}.</p>`;
  const bar=(l,v)=>`<div><span>${l}</span><span class="bar"><i style="width:${v/mx*100}%"></i></span><span>${M(v)}</span></div>`;
  const hec=p.hechos.slice(-6);
  const pq=p.pregunta;
  show(`<span class="kick">Parte de obra · semana ${p.semana}</span><h2 id="mt">${esc(p.desde)} al ${esc(p.hasta)}</h2>
  <div class="res">
   <div><small>Gasto de la semana</small><b>${M(g.total)}</b></div>
   <div><small>Caja al cerrar</small><b class="${p.caja.fin<0?'bad':''}">${M(p.caja.fin)}</b></div>
   <div><small>Días con lluvia</small><b>${dp.lluvia} de ${p.dias}</b></div>
   <div><small>Accidentes</small><b>${p.accidentes}</b></div>
  </div>
  <h3>Avance</h3>${avH}
  <h3>En qué se fue la plata</h3><div class="cmp">${bar('Jornales',g.jornales)}${bar('Materiales',g.materiales)}${bar('Otros gastos',g.otros)}</div>
  <h3>Jornadas perdidas y por qué</h3>${lostH}
  ${hec.length?`<h3>Lo que pasó</h3><ul class="phec">${hec.map(h=>`<li>${esc(h)}</li>`).join('')}</ul>`:''}
  <fieldset class="pq"><legend>${esc(pq.texto)}</legend>
   ${pq.opciones.map((o,i)=>`<label class="opt"><input type="radio" name="pq" value="${i}"><span>${esc(o)}</span></label>`).join('')}
   <label for="pqt" class="small">¿Por qué? (si querés)</label><textarea id="pqt" rows="2" maxlength="300"></textarea>
   <p class="small">No escribas tu nombre ni datos personales: el registro es anónimo.</p>
  </fieldset>
  <button class="go" data-a="parteok">Planificar la semana siguiente</button>`,false,'parte');
}
// Pantalla final con tarjetas: el resultado arriba y una mano de tarjetas que se dan vuelta al tocarlas.
// Las ilustraciones son recortes de las portadas de capítulo de «1930 La búsqueda» (Ceibal, ilustraciones de Guzmán Gordillo).
const IMG=k=>`assets/cartas/${k}.jpg`;
function carta(k,i,chip,tit,num,back,img,w=''){
  return `<div class="carta t-${k}${w}" role="button" tabindex="0" aria-pressed="false" data-a="flip" style="--i:${i}" aria-label="${esc(chip+': '+tit+(num?', '+num:''))}. Tocá para dar vuelta">
   <div class="in"><div class="cara fr"><img src="${IMG(img||k)}" alt="" width="600" height="400" loading="lazy"><span class="chip">${chip}</span><b>${tit}</b>${num?`<span class="num">${num}</span>`:''}<small>Tocá para dar vuelta</small></div>
   <div class="cara bk"><span class="chip">${chip}</span><b>${tit}</b>${back}</div></div></div>`;
}
// Qué salió bien, qué faltó y qué probar la próxima vez. Todo sale de los contadores de la partida.
function endCards(r){
  const loans=S.loans.filter(l=>l.ok).length,j=x=>n0(Math.round(x)),pl=(n,a,b)=>n===1?a:b;
  const L=[];
  if(r.all&&r.tier!=='A')L.push(['Estadio completo','100 %','Todas las obras quedaron terminadas para la inauguración.']);
  if(!S.acc)L.push(['Sin accidentes','0','Ningún obrero se accidentó en toda la obra.'+(S.safety?' Invertir en seguridad ayudó: baja el riesgo a la mitad.':'')]);
  if(S.idleMat<1)L.push(['Nunca faltó material','0 jornadas','Pediste a tiempo: ninguna cuadrilla se quedó parada esperando cemento, hierro o arena.']);
  if(!S.dCash)L.push(['Siempre hubo plata','0 días','La obra nunca se paró por falta de plata para los jornales.']);
  if(!loans)L.push(['Sin empréstitos','$ 0 de intereses','Hiciste la obra sin pedir prestado: no pagaste intereses.']);
  if(r.tier!=='C'&&r.total<800000)L.push(['Más barato que en 1930',M(r.total),'Tu obra costó menos que los $ 800.000 aproximados que costó el estadio real.']);
  const F=[];
  if(!r.hab){const m=[];if(S.grow<GROW)m.push('el césped del campo');if(!isDone(OBI.acc))m.push('los accesos');if(r.cap<40000)m.push(`lugares (había ${n0(r.cap)} de 40.000)`);
    F.push([1e9,'nohab','No se pudo inaugurar',`${3-m.length} de 3 listos`,`Para inaugurar hacían falta el campo de juego, los accesos y 40.000 lugares. Faltó: ${m.join(', ')}.`])}
  else if(!r.all){const m=OB.filter(o=>!isDone(o)).map(o=>o.sh);F.push([5e8,'sinterm','Obras sin terminar',`${m.length}`,`Inauguraste, pero quedaron en obra: ${m.join(', ')}. En 1930 también se inauguró con partes sin terminar.`])}
  if(S.idleMat>=1)F.push([S.idleMat,'mat','Faltó material',`${j(S.idleMat)} jornadas`,'Cuadrillas paradas o a media máquina esperando cemento, hierro o arena.']);
  if(S.dCash)F.push([S.idleCash+1,'plata','Faltó plata',`${S.dCash} ${pl(S.dCash,'día','días')}`,`La obra se paró ${S.dCash} ${pl(S.dCash,'día','días')} porque no había plata para pagar los jornales.`]);
  if(S.idleRain>=1)F.push([S.idleRain*.6,'lluvia','La lluvia',`${S.rainDays} días`,`Llovió ${S.rainDays} días. Con lluvia no se puede hormigonar: se perdieron ${j(S.idleRain)} jornadas.`]);
  if(S.idleWait>=1)F.push([S.idleWait,'wait','Cuadrillas esperando',`${j(S.idleWait)} jornadas`,'Cuadrillas asignadas a obras que todavía no se podían empezar porque dependían de otra.']);
  if(S.acc)F.push([S.acc*40,'acc','Accidentes',`${S.acc}`,`Hubo ${S.acc} ${pl(S.acc,'accidente','accidentes')}. Cada uno cuesta la atención del obrero y baja el ritmo de la obra unos días.`]);
  if(loans)F.push([r.interest/100,'loan','Empréstitos',`${loans}`,`Pediste ${loans} ${pl(loans,'empréstito','empréstitos')}. Los intereses sumaron ${M(r.interest)} al costo de la obra.`]);
  if(S.dStrike)F.push([S.idleStrike,'paro','Paro de obreros',`${S.dStrike} ${pl(S.dStrike,'día','días')}`,'La obra se paró por un paro de los obreros.']);
  F.sort((x,y)=>y[0]-x[0]);
  const TIP={nohab:['Primero lo que habilita','Para inaugurar alcanzan el campo, los accesos y 40.000 lugares. Poné ahí las cuadrillas antes que en la torre.'],
    sinterm:['Calculá el ritmo','Mirá cuántos días faltan y cuánto avanza cada obra por día. Si no da, sumá cuadrillas o turnos con tiempo.'],
    mat:['Pedí antes','El material tarda días en llegar. Cuando quedan menos de 3 días, la barraca muestra un aviso «!»: pedí ahí, antes de que se acabe.'],
    plata:['Mirá la caja','El empréstito tarda 12 días en llegar: pedilo antes de quedarte sin plata, o trabajá con menos cuadrillas o turnos.'],
    lluvia:['Jugá con el clima','Con lluvia no se hormigona, pero la excavación sigue al 40 % y el campo al 50 %. Mirá el almanaque y mové cuadrillas ahí.'],
    wait:['Mirá qué se puede empezar','Algunas obras esperan a otras, y la ficha de cada obra avisa cuando está esperando. Asigná cuadrillas donde ya se puede trabajar.'],
    acc:['Cuidá a la gente','Con tres turnos y obreros cansados hay más accidentes. El descanso baja el cansancio y la seguridad baja el riesgo a la mitad.'],
    loan:['Menos deuda','Cada empréstito suma intereses. Planificar la caja semana a semana evita pedir de más.'],
    paro:['Escuchá los reclamos','Rechazar un reclamo de los obreros puede terminar en un paro que frena toda la obra.']};
  const C=F.map(f=>TIP[f[1]]).filter(Boolean).slice(0,2);
  if(!C.length)C.push(r.tier==='A'?['Probá otro camino','Le ganaste a 1930. Probá con menos cuadrillas o menos turnos y compará cuánto cuesta llegar a tiempo.']:['Probá otro camino','Cambiá una sola cosa (cuadrillas, turnos o el orden de las obras) y compará el resultado.']);
  return {L:L.slice(0,3),F:F.slice(0,3),C};
}
// Los huecos de Erre en una tarjeta ancha (texto nuevo del juego, con el sello de ficción).
function erreCard(i){
  const L=HUECOS.map(h=>{const[s,t]=huecoFin(h.id);return{h,s,t}}),ok=L.filter(x=>x.s==='ok').length;
  const back=`<ol class="huecos">${L.map(({h,s,t})=>`<li data-s="${s}"><b>${h.t}</b><em>${t}</em></li>`).join('')}</ol>
  <blockquote class="erre">${ok===2?'Lo lograste: dos huecos menos en 1930.':ok?'Un hueco menos. No es poco: en 1930 no hubo tiempo ni plata para ninguno.':'No pudimos reparar ninguno. Ahora sabés por qué en 1930 tampoco se pudo.'} Los otros dos no se arreglan con hormigón: un partido que no se jugó y un equipo que no viajó. Esos huecos se cuentan en otra parte de la historia. Nos vemos en las fotos. <span>— Erre</span></blockquote>
  <p class="small">El tercer puesto y la ausencia de Alemania son hechos históricos; que sean «huecos» y la carta de Erre vienen de la saga de libros 1930.</p>`;
  return carta('erre',i,'Saga 1930','Los huecos de Erre',`${ok} de 2`,back,'erre',' w');
}
function openEnd(){
  const r=result();
  sfx('fin',r.tier);
  const T={A:['Le ganaste a 1930','Terminaste el estadio antes de que empezara el Mundial. En la historia real no se llegó: los primeros partidos se jugaron en Pocitos y el Parque Central.'],
           B:['Inauguración el 18 de julio, como en la historia','El estadio abre con el campo listo y tribunas suficientes. '+(r.all?'Y está completo.':'Algunas partes quedan sin terminar, como pasó en 1930.')],
           C:['El estadio no llegó','El campo, los accesos o las tribunas no están en condiciones. El partido inaugural se juega en otra cancha.']}[r.tier];
  const mx=Math.max(800000,r.total,200000);
  const bar=(l,v,me)=>`<div class="${me?'me':''}"><span>${l}</span><span class="bar"><i style="width:${v/mx*100}%"></i></span><span>${M(v)}</span></div>`;
  const {L,F,C}=endCards(r);let i=0;
  const V=(k,n)=>n?k+(n+1):k; // cada tarjeta del mismo tipo con otra ilustración
  const mano=[...L.map((x,n)=>carta('logro',i++,'Logro',x[0],x[1],`<p>${x[2]}</p>`,V('logro',n))),
    ...F.map((x,n)=>carta('falta',i++,'Faltó',x[2],x[3],`<p>${x[4]}</p>`,V('falta',n))),
    ...C.map((x,n)=>carta('consejo',i++,'Para la próxima',x[0],'',`<p>${x[1]}</p>`,V('consejo',n))),
    carta('costo',i++,'El costo','¿Cuánto costó?',M(r.total),`<div class="cmp">${bar('Plan de 1929',200000)}${bar('Real de 1930 (aprox.)',800000)}${bar('Tu obra',r.total,1)}</div><p class="small">Con intereses. Los precios del juego son aproximados: sirven para discutir sobrecostos, no para medir exactitud.</p>`,'costo',' w'),
    S.erre?erreCard(i++):''].join('');
  show(`${mast()}<div class="hero t-${r.tier}"><img src="${IMG('res'+r.tier)}" alt="" width="600" height="400"><div>
   <span class="kick">Fin de la obra · ${fdate(Math.min(S.d,INAU))}</span><h2 id="mt">${T[0]}</h2><p>${T[1]}</p>
   <div class="hst"><div><small>Lugares habilitados</small><b>${n0(r.cap)}</b></div><div><small>Terminado el</small><b>${r.ready>=0?fsh(r.ready):'sin terminar'}</b></div><div><small>Decisiones registradas</small><b>${S.log.length}</b></div></div></div></div>
  <h3>Tu obra en tarjetas</h3><p class="small">Tocá cada tarjeta para darla vuelta.</p>
  <div class="mano">${mano}</div>
  <p class="small cred">Ilustraciones: portadas de capítulo de <i>1930 La búsqueda</i> (Ceibal), de Guzmán Gordillo.</p>
  <h3>Para pensar</h3>
  <label for="r1">¿Qué decisión cambiarías si volvieras a empezar? ¿Por qué?</label><textarea id="r1" rows="2"></textarea>
  <label for="r2">¿Qué recurso te limitó más: el tiempo, la plata, los materiales o la lluvia?</label><textarea id="r2" rows="2"></textarea>
  <label for="r3">Si te tocara reformar el Centenario para 2030, ¿qué cuidarías primero?</label><textarea id="r3" rows="2"></textarea>
  <details class="reg"><summary>Registro para el docente</summary>
  <p class="small">Anónimo: incluye el código de partida, las decisiones con fecha, un resumen semanal y tus respuestas.</p>
  <textarea id="exp" class="exp" readonly aria-label="Registro en formato JSON"></textarea></details>
  <div class="row"><button class="btn y" data-a="copy">Copiar registro</button><button class="btn" data-a="again">Jugar de nuevo</button><button class="btn" data-a="acto" data-x="2">Seguir al Acto 2: Tu Centenario 2030</button></div>
  <p class="small">Antes de seguir, copiá el registro: al pasar al Acto 2 esta partida se cierra.</p>${SIG}`,true,'end');
  q('#exp').value=exportTxt();
}
// Cierre del Acto 2: cómo quedó cada actor, costo, plazo, lugares y la comparación con 1930. Después, la memoria del proyecto.
// Las ilustraciones son las mismas del Acto 1 (portadas de capítulo de «1930 La búsqueda»), según cómo salió cada cosa.
const usd2=c=>c>0&&c<1?`US$ ${Math.round(c*1000).toLocaleString('es-UY')} mil`:`US$ ${(Math.round(c*10)/10).toLocaleString('es-UY')} M`;
function openEnd2(){
  const r=d2result(S),nm=S.d2.nombre?`«${esc(S.d2.nombre)}»`:'Tu Centenario';
  sfx('fin',r.tier);
  const T={A:[`${nm} está listo para 2030`,'Terminaste a tiempo, sin pasarte del presupuesto y sin ningún actor en contra. No quiere decir que todos estén contentos: mirá qué piensa cada uno.'],
    B:[`${nm} llega a 2030, con costos`,r.sobre>0&&r.contra.length?`Llegaste a tiempo, pero te pasaste del presupuesto y hay actores en contra.`:r.sobre>0?`Llegaste a tiempo, pero te pasaste un ${r.sobre} % del presupuesto.`:'Llegaste a tiempo y dentro del presupuesto, pero algún actor quedó en contra.'],
    C:[`${nm} no llegó a 2030`,r.fin>0?`La obra terminó en ${r.fin} meses, ${r.fin-r.plazo} más que el plazo. El partido del centenario se juega con el estadio en obra.`:'La obra no llegó a terminarse.']}[r.tier];
  let i=0;
  // Cada tipo de tarjeta tiene sus ilustraciones; se van rotando para no repetir la misma seguida.
  const VAR={logro:['logro','logro2','logro3'],falta:['falta','falta2','falta3'],consejo:['consejo','consejo2']},cnt={logro:0,falta:0,consejo:0},
    pos=v=>d2pos(v),kind=v=>pos(v)==='a favor'?'logro':pos(v)==='en contra'?'falta':'consejo',img=k=>VAR[k][cnt[k]++%VAR[k].length];
  const act=ACT2.map(a=>{const x=r.A[a.id],w=x.why.slice(0,3);
    return carta(kind(x.v),i++,a.n,pos(x.v)[0].toUpperCase()+pos(x.v).slice(1),`${x.v} de 100`,
      `<p>Le importa: ${a.q}.</p>${w.length?`<ul class="why2">${w.map(([t,d])=>`<li>${d>0?'+':'−'}${Math.abs(d)} · ${esc(t)}</li>`).join('')}</ul>`:'<p>Tu proyecto casi no lo movió: sigue como con el estadio de hoy.</p>'}`,
      img(kind(x.v)))}).join('');
  const mx=Math.max(r.pres,r.gasto,r.costoDiseno)||1,bar=(l,v,me)=>`<div class="${me?'me':''}"><span>${l}</span><span class="bar"><i style="width:${v/mx*100}%"></i></span><span>${usd2(v)}</span></div>`;
  const mano=act+
    carta(r.sobre>0?'falta':'logro',i++,'El costo',r.sobre>0?`Te pasaste un ${r.sobre} %`:'Dentro del presupuesto',usd2(r.gasto),
      `<div class="cmp">${bar('Tu diseño',r.costoDiseno)}${bar('Presupuesto aprobado (con reserva)',r.pres)}${bar('Lo que gastaste',r.gasto,1)}</div><p class="small">Millones de dólares, valores de juego. Para comparar: en 2024 se habló de 160 a 180 millones para la reforma real, sin aprobar.</p>`,'costo',' w')+
    carta(r.aTiempo?'logro':'falta',i++,'El plazo',r.aTiempo?'Llegó a tiempo':'No llegó',r.fin>0?`${r.fin} meses`:'sin terminar',
      `<p>La obra tenía ${r.plazo} meses: de abril de 2027 a noviembre de 2029.${r.fin>0?` La tuya llevó ${r.fin}.`:''}</p>`,r.aTiempo?'logro2':'falta2')+
    carta('consejo',i++,'Los lugares',r.cap>r.cap0?'Más lugares':r.cap<r.cap0?'Menos lugares':'Los mismos lugares',`${r.cap.toLocaleString('es-UY')}`,
      `<p>Hoy entran unos ${r.cap0.toLocaleString('es-UY')} (cifra de la AUF). ${r.cap===r.cap0?'Tu proyecto los mantiene.':r.cap>r.cap0?`Sumaste ${(r.cap-r.cap0).toLocaleString('es-UY')}.`:`Perdiste ${(r.cap0-r.cap).toLocaleString('es-UY')}: butacas más anchas y lugares para sillas de ruedas ocupan más.`}</p>`,'consejo2')+
    carta('costo',i++,'Dos centenarios','1930 y tu 2030','',
      `<div class="c1930"><div><small>1930</small><p>Duró unos <b>10 meses y medio</b>.</p><p>Se planeó en 200.000 pesos y costó unos <b>800.000</b>.</p><p>Al partido inaugural fueron <b>57.735</b> personas.</p></div>
       <div class="me"><small>Tu 2030</small><p>Duró <b>${r.fin>0?`${r.fin} meses`:'más de lo previsto'}</b>.</p><p>Gastaste el <b>${100+r.sobre} %</b> de lo aprobado.</p><p>Tu estadio tiene <b>${r.cap.toLocaleString('es-UY')}</b> lugares.</p></div></div>`,'resB',' w')+
    (r.saga?carta('erre',i++,'Saga 1930','La fotografía de Erre','',`<p>Entre los restos de las fundaciones de 1930 apareció una foto con un mensaje de Erre. La guardaste.</p><p class="small">Ficción de la saga de libros 1930.</p>`,'erre'):'');
  show(`${mast()}<div class="hero t-${r.tier}"><img src="${IMG('res'+r.tier)}" alt="" width="600" height="400"><div>
   <span class="kick">Acto 2 · Fin de la obra</span><h2 id="mt">${T[0]}</h2><p>${T[1]}</p>
   <div class="hst"><div><small>Lugares</small><b>${r.cap.toLocaleString('es-UY')}</b></div><div><small>Meses de obra</small><b>${r.fin>0?r.fin:'—'}</b></div><div><small>Gastado</small><b>${usd2(r.gasto)}</b></div></div></div></div>
  <h3>Tu proyecto en tarjetas</h3><p class="small">Tocá cada tarjeta para darla vuelta. Lo que piensa cada actor es una simplificación para discutir en clase.</p>
  <div class="mano">${mano}</div>
  <p class="small cred">Ilustraciones: portadas de capítulo de <i>1930 La búsqueda</i> (Ceibal), de Guzmán Gordillo.</p>
  <h3>Memoria del proyecto</h3><p class="small">Contá tu proyecto en pocas líneas. Quedan en el registro, sin tu nombre.</p>
  <label for="m1">¿Qué priorizaste en tu Centenario? ¿Por qué?</label><textarea id="m1" rows="2"></textarea>
  <label for="m2">¿Qué resignaste? ¿A quién afectó esa decisión?</label><textarea id="m2" rows="2"></textarea>
  <label for="m3">Si lo hicieras de nuevo, ¿qué harías distinto?</label><textarea id="m3" rows="2"></textarea>
  <h3>Código para el ranking de la clase</h3>
  <p class="small">Copialo y pasáselo a tu docente, por ejemplo por CREA. Con este código tu proyecto entra al ranking y la clase lo puede votar. Lleva tu diseño y cómo te fue en la obra, sin tu nombre.</p>
  <div class="cod2"><code id="cod2">${codigo2(S)}</code><button class="btn y" data-a="copycod">Copiar código</button></div>
  <details class="reg"><summary>Registro para el docente</summary>
  <p class="small">Anónimo: incluye el código de partida, tu diseño, la obra mes a mes, cómo quedó cada actor y tu memoria.</p>
  <textarea id="exp" class="exp" readonly aria-label="Registro en formato JSON"></textarea></details>
  <div class="row"><button class="btn y" data-a="copy">Copiar registro</button><button class="btn" data-a="ver2">Ver el estadio</button><button class="btn" data-a="acto" data-x="2">Diseñar otro Centenario</button><button class="btn" data-a="acto" data-x="1">Volver al Acto 1</button></div>
  <p class="small">Antes de diseñar otro o volver al Acto 1, copiá el registro: esta partida se cierra.</p>${SIG}`,true,'end');
  q('#exp').value=exportTxt();
  for(const id of ['m1','m2','m3'])q('#'+id).addEventListener('input',()=>{q('#exp').value=exportTxt()});
}

function flip(c){const on=!c.classList.contains('v');c.classList.toggle('v',on);c.setAttribute('aria-pressed',on);sfx('click')}
document.addEventListener('keydown',e=>{const c=e.target.closest?.('[data-a=flip]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();flip(c)}});
function exportTxt(){
  const g=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
  if(S.acto===2)return JSON.stringify(export2(S,{priorizo:g('m1'),resigno:g('m2'),haria_distinto:g('m3')}),null,1);
  return JSON.stringify(exportData({cambiaria:g('r1'),recurso_limitante:g('r2'),centenario_2030:g('r3')}),null,1);
}
// Adelantar hasta un día del almanaque: corre a la velocidad máxima y pausa al llegar.
// Si salta un imprevisto, el juego frena ahí; al cerrarlo, sigue hasta el día elegido.
// Si el jugador cambia la velocidad o pausa, el adelanto se cancela.
let goTo=null;
export function goCheck(){
  if(!goTo)return false;
  if(S.ph!=='play'||(S.ciclo&&S.fase!=='run')){goTo=null;return false}
  // Con un imprevisto abierto se espera: al cerrarlo, el juego sigue o frena según corresponda.
  if(S.ev)return false;
  // Pausó a mano: se cancela y la velocidad de antes del adelanto vuelve a ser la elegida.
  if(S.sp!==3){const p=goTo.prev;goTo=null;if(S.sp===0){act('sp',p||1);act('sp',0)}dirty=true;return false}
  if(S.d-1<goTo.d)return false;
  const p=goTo.prev;goTo=null;act('sp',p||1);act('sp',0);dirty=true;return true;
}
export function flush(){if(dirty){dirty=false;bind()}}
export function initUI(){
  new ResizeObserver(insets).observe(q('.hud.b'));new ResizeObserver(insets).observe(q('.mis'));new ResizeObserver(insets).observe(q('.hud.t'));addEventListener('resize',insets);
  // Al cerrarse el último imprevisto, si la semana ya terminó se muestra el parte.
  hooks({toast,changed(){dirty=true},ev:id=>id?openEv(id):S.fase==='parte'?openParte():hide(),end:openEnd,parte(){if(!S.ev)openParte()}});
  buildList();buildDet();sndUI();init2({win,toast,end2:openEnd2,salir:salirA2});entra2();
  initAula({show,hide,toast,sfx,mast,SIG,ver:verAula,salir:salirAula});
  // ?aula abre directo el modo aula (para que el docente se guarde el enlace).
  if(S.ph==='intro'&&/[?&]aula\b/.test(location.search)){setS(fresh(undefined,2));buildDet();entra2();openAula()}
  else if(S.ph==='intro')openIntro();else if(S.ph==='diseno')win('dis');else if(S.ev)openEv(S.ev);else if(S.ph==='end')openEnd();else if(S.fase==='parte')openParte();
  dirty=true;
}
