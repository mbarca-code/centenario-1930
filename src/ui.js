// Interfaz: paneles, diálogos y avisos. Lee el estado de sim.js y llama a sus acciones.
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST} from './config.js';
import {S,setS,hooks,fresh,rng,wxGen,freeC,depsOk,depTxt,isDone,allDone,pct,mor,rateOf,payDay,loanRate,log,EV,MIS,stageN,vis,tick,act,choose,begin,result,end,exportData} from './sim.js';
const q=s=>document.querySelector(s);
let dirty=true,logN=-1,tabNow='obras';
function vals(){
  const V={},d=Math.min(Math.max(0,S.d-1),INAU),fm=MUND-d,fi=INAU-d;
  V.fecha=fdate(d);
  V.faltan=fm>0?`${fm} días para el Mundial · ${fi} para la inauguración`:fi>0?`Ya empezó el Mundial · ${fi} días para la inauguración`:'Día de la inauguración';
  V.caja=V.caja2=M(S.cash);V.cajaS=S.cash<0?'bad':S.cash<15000?'warn':'';
  wxGen(S.d+4);const w=S.wx[Math.max(0,S.d-1)];V.wx0=w?(w.r?'lluvia':'sin lluvia'):'';
  const fb=Math.max(1,S.d);for(let i=1;i<=3;i++){const x=S.wx[fb+i-1];V['wx'+i]=x?`${fsh(fb+i-1)}: ${Math.round(x.p*100)}% lluvia`:''}
  for(let i=0;i<4;i++)V['sp'+i]=S.sp===i?'on':'';
  V.autoS=S.autoP?'on':'';V.autoT=S.autoP?'sí':'no';
  V.lkMats=S.unl.mats||!S.guide?'':'hid';V.lkFin=S.unl.fin||!S.guide?'':'hid';V.lkTur=S.unl.tur||!S.guide?'':'hid';
  const sn=stageN();
  if(sn<0){V.misE='Modo libre';V.misT=allDone()?'Estadio terminado: podés inaugurarlo.':'Terminá antes del 13 de julio. Para inaugurar: campo, accesos y 40.000 lugares.';for(let i=0;i<3;i++){V['mi'+i]='';V['mc'+i]='hid'}}
  else{const m=MIS[sn],all=m[2].every(x=>x[1]());V.misE=m[0];V.misT=sn===4&&all?'Ya sabés todo. Ahora, a llegar al 13 de julio.':m[1];
    for(let i=0;i<3;i++){const it=m[2][i];V['mi'+i]=it?it[0]:'';V['mc'+i]=!it?'hid':it[1]()?'ok':''}}
  V.inaugS=S.ph==='play'&&allDone()?'':'hid';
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
    V['das_'+id]=fr<=0||a>=o.max||rem<=1e-6;V['dun_'+id]=a<=0;
    if(o.mat){
      const need=o.mat==='h'?REC:DREN;
      for(const k in need){const tr=S.ord.filter(x=>x.m===k).reduce((s,x)=>s+x.q,0);
        V[`calc_${id}_${k}`]=`${n0(rem)} × ${k==='hie'?'0,06 t':nfx.format(need[k])+' '+(k==='cem'?'bolsas':'m³')} = ${fq(k,rem*need[k])} de ${MAT[k].n.toLowerCase()} · tenés ${fq(k,S.stock[k])}${tr?` y ${fq(k,tr)} en camino`:''}`}
    }
  }
  V.free=`Cuadrillas libres: ${fr} de ${S.crews}`;
  V.crews=String(S.crews);V.obreros=`${n0(S.crews*100)} obreros`;V.freeN=String(fr);V.pay=M(payDay());
  V.dhire=S.crews>=MAXC||S.cash<HIRE;V.dfire=fr<=0;
  for(let i=1;i<=3;i++)V['t'+i]=S.tur===i?'on':'';
  V.turInfo=`Con ${S.tur} turno${S.tur>1?'s':''} cada cuadrilla rinde ×${nf2.format(TF[S.tur])} y cobra ×${nf2.format(WF[S.tur])} por día.${S.refl?'':' Para 2 o 3 turnos hacen falta reflectores.'}`;
  V.reflS=S.refl?'hid':'';V.drefl=S.cash<REFL;
  V.fat=S.fat<25?'bajo':S.fat<60?'medio':'alto';V.fatW=S.fat+'%';V.acc=String(S.acc);
  const cons={cem:0,hie:0,ari:0};
  for(const o of OB){if(!o.mat||!S.a[o.id]||!depsOk(o)||S.done[o.id]>=o.q)continue;const need=o.mat==='h'?REC:DREN,r=rateOf(o);for(const k in need)cons[k]+=r*need[k]}
  for(const k in MAT){
    const tr=S.ord.filter(x=>x.m===k);const lag=MAT[k].lag+(k==='ari'?S.lagx:0);
    V['st_'+k]=fq(k,S.stock[k]);
    V['tr_'+k]=tr.length?`${fq(k,tr.reduce((s,x)=>s+x.q,0))} · ${fsh(Math.min(...tr.map(x=>x.arr)))}`:'nada';
    V['pr_'+k]=`$ ${nf2.format(MAT[k].p*S.pm[k])}${S.pm[k]>1?' ↑':''}`;
    V['al_'+k]=cons[k]>0?`${Math.floor(S.stock[k]/cons[k])} días`:'sin consumo';
    V['lag_'+k]=`tarda ${lag} días`;
    for(const x of MAT[k].q){const c=x*MAT[k].p*S.pm[k];V[`cost_${k}_${x}`]=M(c);V[`dbuy_${k}_${x}`]=S.cash<c}
  }
  const sp=S.spent,tot=sp.sal+sp.mat+sp.otr,mx=Math.max(1,sp.sal,sp.mat,sp.otr);
  V.gast=M(tot);V.vSal=M(sp.sal);V.vMat=M(sp.mat);V.vOtr=M(sp.otr);
  V.wSal=sp.sal/mx*100+'%';V.wMat=sp.mat/mx*100+'%';V.wOtr=sp.otr/mx*100+'%';
  const got=S.loans.filter(l=>l.ok);V.deuda=M(got.reduce((s,l)=>s+l.amt,0));
  V.intr=got.length?`intereses ≈ ${M(got.reduce((s,l)=>s+l.amt*l.rate,0))}`:'sin deuda';
  V.loanInfo=S.loans.length>=MAXL?'No se aprueban más empréstitos':`Llega en 12 días · interés del ${Math.round(loanRate()*100)}%`;
  V.dloan=S.loans.length>=MAXL;
  const pe=S.loans.filter(l=>!l.ok);V.pend=pe.length?'En trámite: '+pe.map(l=>`${M(l.amt)} llega el ${fsh(l.arr)}`).join(' · '):'';
  V.code=S.code;
  return V;
}
export function bind(){
  const V=vals();
  for(const e of document.querySelectorAll('[data-k]')){const v=V[e.dataset.k];if(v!==undefined&&e.textContent!==v)e.textContent=v}
  for(const e of document.querySelectorAll('[data-w]')){const v=V[e.dataset.w];if(v!==undefined)e.style.width=v}
  for(const e of document.querySelectorAll('[data-dis]')){const v=!!V[e.dataset.dis];if(e.disabled!==v)e.disabled=v}
  for(const e of document.querySelectorAll('[data-cls]')){const v=V[e.dataset.cls];if(v!==undefined&&e.dataset.s!==v){e.dataset.s=v;if(e.tagName==='BUTTON'&&e.closest('.sp,.seg'))e.setAttribute('aria-pressed',v==='on')}}
  if(tabNow==='reg'&&logN!==S.log.length)renderLog();
}
function renderLog(){
  logN=S.log.length;
  q('#logl').innerHTML=S.log.slice(-200).reverse().map(l=>`<li><em>${esc(l.fecha)}</em>${esc(l.detalle)}</li>`).join('')||'<li>Todavía no hay decisiones registradas.</li>';
}
function buildList(){
  q('#obl').innerHTML=OB.map(o=>`<li data-cls="vis_${o.id}"><button class="ob" data-a="sel" data-x="${o.id}" data-cls="sel_${o.id}"><span class="nm">${o.n}</span><span class="bar"><i data-w="w_${o.id}"></i></span><span class="mt"><b data-k="p_${o.id}"></b> · <span data-k="c_${o.id}"></span> · <span data-k="s_${o.id}"></span></span></button></li>`).join('');
  q('#matl').innerHTML=Object.entries(MAT).map(([k,m])=>`<div class="mat"><h3>${m.n}</h3><p class="small">${m.o} · <span data-k="lag_${k}"></span></p>
   <div class="mg"><div><small>En depósito</small><b data-k="st_${k}"></b></div><div><small>En camino</small><b data-k="tr_${k}"></b></div><div><small>Precio por ${k==='cem'?'bolsa':k==='hie'?'tonelada':'m³'}</small><b data-k="pr_${k}"></b></div><div><small>Alcanza para</small><b data-k="al_${k}"></b></div></div>
   <div class="row">${m.q.map(x=>`<button class="btn" data-a="buy" data-x="${k}" data-y="${x}" data-dis="dbuy_${k}_${x}">+ ${fq(k,x)}<small data-k="cost_${k}_${x}"></small></button>`).join('')}</div></div>`).join('');
}
function buildDet(){
  const o=OBI[S.sel],id=o.id;
  const calc=o.mat?`<details><summary>¿Cuántos materiales faltan?</summary>${Object.keys(o.mat==='h'?REC:DREN).map(k=>`<p data-k="calc_${id}_${k}"></p>`).join('')}</details>`:'';
  q('#det').innerHTML=`<h2>${o.n}</h2><p class="hist">${o.h}</p>
   <span class="bar big"><i data-w="w_${id}"></i></span>
   <p><b data-k="p_${id}"></b> · <span data-k="q_${id}"></span></p>
   <p class="st" data-k="s_${id}" data-cls="st_${id}"></p>
   <div class="asg"><button data-a="un" data-x="${id}" data-dis="dun_${id}" aria-label="Quitar una cuadrilla de ${o.n}">−</button>
   <div><b data-k="cm_${id}"></b><small data-k="rate_${id}"></small></div>
   <button data-a="as" data-x="${id}" data-dis="das_${id}" aria-label="Agregar una cuadrilla a ${o.n}">+</button></div>
   <p class="small" data-k="free"></p>${calc}`;
}
function tab(t){
  tabNow=t;
  for(const b of document.querySelectorAll('.tabs button'))b.setAttribute('aria-selected',b.dataset.x===t);
  for(const p of document.querySelectorAll('.pane'))p.hidden=p.id!=='p-'+t;
  if(t==='reg')renderLog();
  if(t==='fin'&&S){S.fl.fin=1;dirty=true}
}

export function select(id){S.sel=id;buildDet();tab('obras');dirty=true}
export function toast(m,k=''){const el=document.createElement('div');el.className='toast '+k;el.textContent=m;const box=q('#toasts');box.prepend(el);while(box.children.length>3)box.lastChild.remove();setTimeout(()=>el.remove(),5200)}
function uact(a,x,y){
  if(a==='tab'){tab(x);return}
  if(a==='sel'){select(x);return}
  act(a,x,y);dirty=true;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;uact(b.dataset.a,b.dataset.x,b.dataset.y)});
document.addEventListener('keydown',e=>{if(e.target.closest('textarea,input')||S.ph!=='play'||S.ev)return;if(e.key===' '&&!e.target.closest('button')){e.preventDefault();uact('sp',S.sp?0:S.spPrev||1)}});

/* ---------- diálogos ---------- */
const card=q('#card'),modal=q('#modal');
function show(html,wide){card.className='card'+(wide?' wide':'');card.innerHTML=html;modal.hidden=false;card.scrollTop=0;const f=card.querySelector('button');if(f)f.focus({preventScroll:true})}
function hide(){modal.hidden=true}
function openIntro(){
  show(`<span class="kick">Acto 1 · 1929–1930</span><h2 id="mt">Montevideo, 3 de setiembre de 1929</h2>
  <p>Uruguay va a organizar la primera Copa del Mundo y prometió un gran estadio de hormigón, proyectado por el arquitecto Juan Antonio Scasso. Hoy empiezan las excavaciones en un terreno baldío del Parque de los Aliados, hoy Parque Batlle.</p>
  <p>Vos dirigís la obra. Lo ideal es terminar antes del <b>13 de julio de 1930</b>, cuando empieza el Mundial. El límite es el <b>18 de julio</b>, centenario de la Jura de la Constitución: ese día debuta Uruguay.</p>
  <p>Arrancás con <b>$ 200.000</b>, lo que se pensaba gastar en 1929, y 4 cuadrillas excavando.</p>
  <p>Con la guía, el juego se aprende por etapas: primero la gente, después los materiales, el clima y los turnos, la plata y, al final, las tribunas. Arriba del panel vas a ver siempre qué hacer.</p>
  <p>El tiempo arranca en pausa. Podés avanzar de a un día o de a una semana, o dejarlo correr en Lento, Normal o Rápido.</p>
  <p class="small">Las fechas y los hechos históricos salen de fuentes publicadas. Cantidades, precios y rendimientos son valores de juego.</p>
  <button class="go" data-a="start" data-x="g">Empezar con guía</button><button class="go2" data-a="start" data-x="f">Modo libre: todo desde el principio</button>`);
}
function openEv(id){
  const e=EV[id];if(!e){hide();return}
  show(`<span class="kick">${e.les?'Nueva etapa':fdate(Math.min(S.d,INAU))}</span><h2 id="mt">${e.t}</h2>${e.les?`<div>${e.b}</div>`:`<p>${e.b}</p>`}<div class="opts">${e.o.map((o,i)=>`<button class="opt" data-a="ch" data-x="${i}"><b>${o.t}</b>${o.d?`<span>${o.d}</span>`:''}</button>`).join('')}</div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=ch],[data-a=start],[data-a=again],[data-a=copy]');if(!b)return;if(b.dataset.a==='start'&&S.ph!=='intro')return;e.stopPropagation();
  const a=b.dataset.a;
  if(a==='ch')choose(+b.dataset.x);
  else if(a==='start'){hide();begin(b.dataset.x!=='f')}
  else if(a==='again'){setS(fresh());logN=-1;buildDet();openIntro()}
  else if(a==='copy'){const t=exportTxt();q('#exp').value=t;navigator.clipboard?.writeText(t).then(()=>{b.textContent='Copiado'},()=>{q('#exp').select();b.textContent='Seleccionado: copialo con Ctrl+C'})}
  dirty=true;
},true);
function openEnd(){
  const r=result();
  const T={A:['Le ganaste a 1930','Terminaste el estadio antes de que empezara el Mundial. En la historia real no se llegó: los primeros partidos se jugaron en Pocitos y el Parque Central.'],
           B:['Inauguración el 18 de julio, como en la historia','El estadio abre con el campo listo y tribunas suficientes. '+(r.all?'Y está completo.':'Algunas partes quedan sin terminar, como pasó en 1930.')],
           C:['El estadio no llegó','El campo, los accesos o las tribunas no están en condiciones. El partido inaugural se juega en otra cancha.']}[r.tier];
  const mx=Math.max(800000,r.total,200000);
  const bar=(l,v,me)=>`<div class="${me?'me':''}"><span>${l}</span><span class="bar"><i style="width:${v/mx*100}%"></i></span><span>${M(v)}</span></div>`;
  show(`<span class="kick">Fin de la obra · ${fdate(Math.min(S.d,INAU))}</span><h2 id="mt">${T[0]}</h2><p>${T[1]}</p>
  <div class="res">
   <div><small>Capacidad habilitada</small><b>${n0(r.cap)}</b></div>
   <div><small>Terminado el</small><b>${r.ready>=0?fsh(r.ready):'sin terminar'}</b></div>
   <div><small>Días de lluvia</small><b>${S.rainDays}</b></div>
   <div><small>Accidentes</small><b>${S.acc}</b></div>
   <div><small>Jornadas perdidas por falta de material</small><b>${n0(S.idleMat)}</b></div>
   <div><small>Jornadas esperando otra obra</small><b>${n0(S.idleWait)}</b></div>
   <div><small>Empréstitos</small><b>${S.loans.filter(l=>l.ok).length}</b></div>
   <div><small>Decisiones registradas</small><b>${S.log.length}</b></div>
  </div>
  <h3 style="font-size:22px">¿Cuánto costó?</h3>
  <div class="cmp">${bar('Plan de 1929',200000)}${bar('Costo real de 1930 (aprox.)',800000)}${bar('Tu obra, con intereses',r.total,1)}</div>
  <p class="small">Los precios del juego son aproximados: la comparación sirve para discutir sobrecostos, no para medir exactitud.</p>
  <h3 style="font-size:22px;margin-top:16px">Para pensar</h3>
  <label for="r1">¿Qué decisión cambiarías si volvieras a empezar? ¿Por qué?</label><textarea id="r1" rows="2"></textarea>
  <label for="r2">¿Qué recurso te limitó más: el tiempo, la plata, los materiales o la lluvia?</label><textarea id="r2" rows="2"></textarea>
  <label for="r3">Si te tocara reformar el Centenario para 2030, ¿qué cuidarías primero?</label><textarea id="r3" rows="2"></textarea>
  <h3 style="font-size:22px;margin-top:16px">Registro para el docente</h3>
  <p class="small">Anónimo: incluye el código de partida, las decisiones con fecha, un resumen semanal y tus respuestas.</p>
  <div class="row"><button class="btn y" data-a="copy">Copiar registro</button><button class="btn" data-a="again">Jugar de nuevo</button></div>
  <textarea id="exp" class="exp" readonly aria-label="Registro en formato JSON"></textarea>`,true);
  q('#exp').value=exportTxt();
}
function exportTxt(){
  const g=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
  return JSON.stringify(exportData({cambiaria:g('r1'),recurso_limitante:g('r2'),centenario_2030:g('r3')}),null,1);
}
export function flush(){if(dirty){dirty=false;bind()}}
export function initUI(){
  hooks({toast,changed(){dirty=true},ev:id=>openEv(id),end:openEnd});
  buildList();buildDet();
  if(S.ph==='intro')openIntro();else if(S.ev)openEv(S.ev);else if(S.ph==='end')openEnd();
  dirty=true;
}
