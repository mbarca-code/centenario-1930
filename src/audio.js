// Sonido del juego. Como el dibujo, solo acompaña: nunca cambia el estado de la partida,
// así que la simulación y el balance no dependen del audio. Su azar va aparte de rng().
// Los navegadores no dejan sonar una página hasta el primer gesto: unlock() se llama
// con el primer clic o tecla. Antes de eso, todo sonido es un no-op.
const KEY='c1930-sonido';
const pref=(()=>{try{return Object.assign({vol:.7,mute:false},JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{return {vol:.7,mute:false}}})();
function save(){try{localStorage.setItem(KEY,JSON.stringify({vol:pref.vol,mute:pref.mute}))}catch{}}

let ctx=null,master=null,fx=null,amb=null,noiseBuf=null;
export function unlock(){
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);
  fx=ctx.createGain();fx.gain.value=.55;fx.connect(master);
  amb=ctx.createGain();amb.gain.value=0;amb.connect(master);
  // Un segundo de ruido blanco, reutilizado por los sonidos de papel y madera.
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  apply(true);
  // Con la pestaña oculta el sonido se suspende (en un aula, una pestaña olvidada no suena).
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():ctx.resume()});
}
// El volumen sigue una curva (vol²) para que el control se sienta parejo al oído.
function apply(now){if(!master)return;const g=pref.mute?0:pref.vol*pref.vol;if(now)master.gain.value=g;else master.gain.setTargetAtTime(g,ctx.currentTime,.03)}
export const sound={
  get vol(){return pref.vol},get mute(){return pref.mute},
  setVol(v){pref.vol=Math.max(0,Math.min(1,v));pref.mute=pref.vol===0;save();apply()},
  toggle(){pref.mute=!pref.mute;if(!pref.mute&&pref.vol===0)pref.vol=.5;save();apply();if(!pref.mute)sfx('click')},
};

/* ---------- piezas para armar sonidos ---------- */
// Tono con ataque corto y caída exponencial.
function tone(f,dur,{type='sine',v=.3,at=.004,t=0,to=null,out=null}={}){
  const t0=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t0);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+at);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  o.connect(g);g.connect(out||fx);o.start(t0);o.stop(t0+dur+.02);
}
// Ráfaga de ruido filtrado (papel, madera, roce).
function noise(dur,{f=1500,to=null,q=1.2,v=.2,t=0,type='bandpass',out=null}={}){
  const t0=ctx.currentTime+t,s=ctx.createBufferSource(),bq=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noiseBuf;bq.type=type;bq.Q.value=q;bq.frequency.setValueAtTime(f,t0);if(to)bq.frequency.exponentialRampToValueAtTime(to,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+Math.min(.02,dur/4));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  s.connect(bq);bq.connect(g);g.connect(out||fx);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02);
}
// Campana: parciales inarmónicos, como una campana de bronce chica.
function bell(f,{v=.22,t=0,dur=1.6}={}){
  [[1,1],[2,.5],[2.76,.35],[5.4,.15]].forEach(([m,a])=>tone(f*m,dur/(m>2?1.6:1),{v:v*a,t,at:.002}));
}

/* ---------- catálogo ---------- */
const LIB={
  click(){tone(820,.05,{type:'triangle',v:.12,to:560});noise(.03,{f:2400,v:.05})},          // botón de madera
  open(){noise(.16,{f:700,to:2600,v:.12,q:.8})},                                          // papel que se despliega
  close(){noise(.12,{f:2400,to:800,v:.09,q:.8})},
  toast(){tone(1250,.09,{v:.05})},
  coin(){tone(1318,.09,{type:'square',v:.045});tone(1760,.28,{type:'square',v:.045,t:.07})},
  semana(){bell(523,{v:.2});bell(523,{v:.14,t:.42})},                                    // campana de obra: arranca la semana
  alerta(){bell(880,{v:.16,dur:1.1});bell(1175,{v:.12,t:.16,dur:1.2})},                  // imprevisto
  etapa(){[523,659,784].forEach((f,i)=>tone(f,.9,{type:'triangle',v:.1,t:i*.11}))},       // nueva etapa de la guía
  saga(){[659,784,988,1319].forEach((f,i)=>{tone(f,1.8,{v:.08,t:i*.22});tone(f*1.004,1.8,{v:.05,t:i*.22})})}, // Erre: notas suspendidas, en lila
  parte(){[0,.09,.18].forEach(t=>noise(.035,{f:3200,v:.08,t,q:3}));tone(1568,.7,{v:.08,t:.3})}, // máquina de escribir y campanilla
  bocina(){[0,.24].forEach(t=>{tone(392,.17,{type:'square',v:.045,t});tone(311,.17,{type:'square',v:.035,t})})}, // bocina de camión: dos toques
  relincho(){for(let i=0;i<7;i++)tone(1150-i*70+(i%2?170:0),.11,{type:'sawtooth',v:.028,t:i*.075});noise(.3,{f:900,v:.03,t:.52})}, // relincho y resoplido
  hola(){tone(1500,.16,{v:.06,to:2100});tone(2100,.22,{v:.06,t:.2,to:1400})},          // silbido de saludo
  mugido(){tone(150,1.05,{type:'sawtooth',v:.035,to:108,at:.08});tone(300,.95,{type:'triangle',v:.03,to:214,at:.08});noise(.5,{f:400,v:.015,t:.1})}, // mugido grave
  ladrido(){[0,.2].forEach(t=>{tone(520,.09,{type:'sawtooth',v:.07,t,to:330});noise(.07,{f:900,v:.05,t,q:1})})}, // dos ladridos
  festejo(){[523,659,784,1047].forEach((f,i)=>tone(f,i===3?1.1:.35,{type:'triangle',v:.1,t:i*.13}));for(let i=0;i<46;i++){const t=.15+Math.random()*1.7;noise(.035,{f:1400+Math.random()*1800,v:.02+Math.random()*.03,t,q:1.4})}}, // fanfarria y aplauso
  fin(g){const up=[523,659,784,1047],dn=[784,659,587,523],s=g==='C'?dn:up;s.forEach((f,i)=>tone(f,i===3?1.4:.5,{type:'triangle',v:.13,t:i*.16}))},
};
export function sfx(id,arg){if(!ctx||pref.mute||!LIB[id])return;if(ctx.state==='suspended')ctx.resume();try{LIB[id](arg)}catch{}}

/* ---------- ambiente ----------
   Viento, pájaros y lluvia, según el clima del día. Todo generado por código: sin archivos.
   ambient(S) se llama en cada cuadro desde el bucle; decide cada 250 ms. */
let wind=null,rain=null,rainLo=null,rainK=.5,nextBird=0,lastAmb=0;
function loopNoise(type,f,q){const s=ctx.createBufferSource(),bq=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noiseBuf;s.loop=true;bq.type=type;bq.frequency.value=f;bq.Q.value=q;g.gain.value=0;s.connect(bq);bq.connect(g);g.connect(amb);s.start();return {s,bq,g}}
function chirp(f0,f1,dur,t,v){const t0=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain(),pn=ctx.createStereoPanner?ctx.createStereoPanner():null;
  o.type='sine';o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  o.connect(g);if(pn){pn.pan.value=chirp.pan;g.connect(pn);pn.connect(amb)}else g.connect(amb);o.start(t0);o.stop(t0+dur+.02)}
chirp.pan=0;
// Una gota: un golpecito corto y agudo, a un costado al azar.
function drop(t){const t0=ctx.currentTime+t,s=ctx.createBufferSource(),bq=ctx.createBiquadFilter(),g=ctx.createGain(),pn=ctx.createStereoPanner?ctx.createStereoPanner():null,d=.012+Math.random()*.02,v=.008+Math.random()*.022;
  s.buffer=noiseBuf;bq.type='bandpass';bq.Q.value=6;bq.frequency.value=1800+Math.random()*4200;g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);
  s.connect(bq);bq.connect(g);if(pn){pn.pan.value=Math.random()*1.8-.9;g.connect(pn);pn.connect(amb)}else g.connect(amb);s.start(t0,Math.random()*.9);s.stop(t0+d+.02)}
// Un canto: a veces un pajarito cualquiera (gorjeos cortos), a veces un benteveo (tres notas: «bien-te-veo»).
// Grillo: tres pulsos agudos y muy bajos, a un costado.
let nextBug=0;
function grillo(){const f=4000+Math.random()*700;for(let k=0;k<3;k++)tone(f,.045,{v:.018,t:k*.07,at:.003})}
function bird(){
  chirp.pan=Math.random()*1.6-.8;const v=.05+Math.random()*.04;
  if(Math.random()<.3){chirp(1700,2300,.16,0,v);chirp(2400,2000,.14,.22,v);chirp(2100,1500,.3,.42,v)}
  else{const n=2+Math.floor(Math.random()*5),b=2600+Math.random()*1400;for(let i=0;i<n;i++)chirp(b*(1+Math.random()*.15),b*(1.25+Math.random()*.3),.05+Math.random()*.05,i*(.08+Math.random()*.06),v*.8)}
}
export function ambient(S,luz){
  if(!ctx||ctx.state!=='running')return;const now=ctx.currentTime;if(now-lastAmb<.25)return;lastAmb=now;
  if(!wind){wind=loopNoise('lowpass',380,.6);rain=loopNoise('bandpass',1300,.35);rainLo=loopNoise('lowpass',420,.5)}
  const on=S&&S.ph!=='intro'&&!pref.mute,w=on&&S.wx?S.wx[Math.max(0,S.d-1)]:null,wet=!!(w&&w.r),cloud=!!(w&&!w.r&&w.p>=.35);
  amb.gain.setTargetAtTime(on?.9:0,now,.8);
  // Viento: sube y baja despacio; más fuerte con nubes o lluvia.
  const gust=.5+.5*Math.sin(now/7)*Math.sin(now/3.1);
  wind.g.gain.setTargetAtTime((wet?.22:cloud?.16:.09)*(.6+.4*gust),now,1.2);wind.bq.frequency.setTargetAtTime(300+gust*260,now,1.5);
  // Lluvia: un rumor grave y suave cuya intensidad va y viene (como ráfagas de agua), más gotas sueltas
  // que caen a los costados. Antes era ruido agudo y parejo: sonaba a televisor sin señal.
  rainK=Math.max(.2,Math.min(1,rainK+(Math.random()-.5)*.3));
  const ek=rainK*(.55+.45*Math.sin(now/4.3)*Math.sin(now/1.9+1));
  rain.g.gain.setTargetAtTime(wet?.02+.08*ek:0,now,.8);rain.bq.frequency.setTargetAtTime(850+700*ek,now,.8);
  rainLo.g.gain.setTargetAtTime(wet?.035+.07*ek:0,now,1.1);
  if(on&&wet){const n=Math.floor(Math.random()*(1+4*ek));for(let i=0;i<n;i++)drop(Math.random()*.25)}
  // Pájaros: solo sin lluvia, cada tantos segundos y menos con el día nublado.
  // De noche se callan los pájaros y aparecen los grillos.
  const noche=luz?luz.noche:0;
  if(on&&!wet&&noche<.5&&now>=nextBird){bird();nextBird=now+(cloud?7:3)+Math.random()*(cloud?10:6)}
  if(on&&!wet&&noche>=.5&&now>=nextBug){grillo();nextBug=now+.7+Math.random()*1.6}
  if(wet)nextBird=Math.max(nextBird,now+4);
}

/* ---------- la obra ----------
   Cada obra con cuadrillas trabajando suena desde su lugar del mapa: más fuerte cuanto más cerca
   está la cámara (y con más zoom), y a la izquierda o a la derecha según dónde quede en pantalla.
   Excavación: picos y palas. Hormigón (cimientos, tribunas, torre, accesos): la hormigonera.
   Mientras se levanta lo de madera: martillos y, de vez en cuando, un serrucho.
   Solo suena con el tiempo corriendo: en pausa, planificando o con un aviso abierto, la obra calla. */
const SPOT={tierra:[0,0],campo:[0,0],cim:[-2,-2],oli:[-10.2,5],ame:[10.6,0],col:[0,13.4],ams:[0,-13.4],torre:[-12.75,0],acc:[3,3]};
const HORM=['cim','oli','ame','col','ams','torre','acc'],TABLA=['oli','ame','col','ams','torre','acc'];
let site=null,mixer=null,nextPick=0,nextHam=0,nextSaw=0,lastObra=0;
// Qué tan fuerte y de qué lado se oye una obra desde la cámara.
function hear(id,cam){
  const [x,y]=SPOT[id],ix=(x-y)*.866,iy=(x+y)*.5,dx=ix-cam.x,dy=iy-cam.y,d=Math.hypot(dx,dy);
  return {g:Math.min(1,.3+.5*cam.z)/(1+(d/7)**2),pan:Math.max(-.8,Math.min(.8,dx/10))};
}
function spotOut(pan,g){const o=ctx.createGain();o.gain.value=g;
  if(ctx.createStereoPanner){const pn=ctx.createStereoPanner();pn.pan.value=pan;o.connect(pn);pn.connect(site)}else o.connect(site);return o}
// Elige una obra al azar, con más chance la que se oye más.
function pick(list){const tot=list.reduce((a,o)=>a+o.g,0);let r=Math.random()*tot;for(const o of list){r-=o.g;if(r<=0)return o}return list[list.length-1]}
function picazo(out){tone(2300+Math.random()*500,.07,{type:'triangle',v:.16,out});noise(.04,{f:4200,v:.12,q:2,out})}
function palada(out,t){noise(.22+Math.random()*.1,{f:900,to:450,v:.14,q:.7,t,out})}
function martillo(out,t){tone(200,.12,{v:.22,to:120,t,out});noise(.025,{f:2600,v:.12,q:1.5,t,out})}
function serrucho(out){const n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++)noise(.26,{f:i%2?2000:2500,to:i%2?2500:2000,v:.07,q:2.5,t:i*.3,out})}
export function obra(S,cam){
  if(!ctx||ctx.state!=='running'||!cam)return;const now=ctx.currentTime;if(now-lastObra<.1)return;lastObra=now;
  if(!site){site=ctx.createGain();site.gain.value=.8;site.connect(master);
    // La hormigonera: un rumor grave con el golpeteo del tambor que gira.
    const s=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),o=ctx.createOscillator(),og=ctx.createGain(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain(),am=ctx.createGain();
    s.buffer=noiseBuf;s.loop=true;lp.type='lowpass';lp.frequency.value=180;lp.Q.value=.8;o.type='sawtooth';o.frequency.value=38;og.gain.value=.25;
    lfo.frequency.value=.9;lg.gain.value=.35;am.gain.value=.65;lfo.connect(lg);lg.connect(am.gain);
    s.connect(lp);o.connect(og);og.connect(lp);lp.connect(am);am.connect(g);g.gain.value=0;
    const pn=ctx.createStereoPanner?ctx.createStereoPanner():null;if(pn){g.connect(pn);pn.connect(site)}else g.connect(site);
    s.start();o.start();lfo.start();mixer={g,pn};}
  const run=!pref.mute&&S&&S.ph==='play'&&S.sp>0&&!S.ev&&!(S.ciclo&&S.fase!=='run');
  const act=id=>run&&S.a[id]>0&&/^Trabajando/.test(S.stat[id]||'');
  const crew=id=>Math.min(1,.4+.15*S.a[id]);
  const on=ids=>ids.filter(act).map(id=>({id,...hear(id,cam),c:crew(id)})).map(o=>(o.g*=o.c,o));
  // Hormigonera: sigue a la obra de hormigón que más se oye.
  const hs=on(HORM),top=hs.sort((a,b)=>b.g-a.g)[0];
  mixer.g.gain.setTargetAtTime(top?.32*top.g:0,now,.6);if(mixer.pn&&top)mixer.pn.pan.setTargetAtTime(top.pan,now,.6);
  // Picos y palas en la excavación (y en el campo, más suave).
  const ex=on(['tierra','campo']).map(o=>(o.id==='campo'&&(o.g*=.5),o)),exT=ex.reduce((a,o)=>a+o.g,0);
  if(exT>.02&&now>=nextPick){const o=pick(ex),out=spotOut(o.pan,o.g);Math.random()<.55?picazo(out):palada(out,0);nextPick=now+(.35+Math.random()*.8)/Math.min(1.5,.5+exT)}
  // Martillos y serrucho mientras se trabaja con madera (encofrados y andamios).
  const tb=on(TABLA),tbT=tb.reduce((a,o)=>a+o.g,0);
  if(tbT>.02&&now>=nextHam){const o=pick(tb),out=spotOut(o.pan,o.g),n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)martillo(out,i*(.28+Math.random()*.08));nextHam=now+(1.4+Math.random()*2.2)/Math.min(1.5,.5+tbT)}
  if(tbT>.05&&now>=nextSaw){if(nextSaw){const o=pick(tb);serrucho(spotOut(o.pan,o.g*.8))}nextSaw=now+6+Math.random()*9}
  if(!run){nextPick=Math.max(nextPick,now+.5);nextHam=Math.max(nextHam,now+.5)}
}

/* ---------- música ----------
   Las pistas del proyecto 1930 (Drive del equipo), comprimidas en assets/musica.
   Inicio: «Eleven oriental». Partida: «Quirky Tango» y «Eleven oriental», una tras otra, con un silencio
   entre las dos. Final: la versión electrónica (guardada también para el Acto 2, el Centenario de 2030).
   Se bajan recién cuando hace falta (después del primer clic) y no se bajan si el sonido está apagado. */
const TRK={quirky:'assets/musica/quirky-tango.m4a',oriental:'assets/musica/eleven-oriental.m4a',electro:'assets/musica/eleven-oriental-electronico.m4a'};
const LISTA={intro:['oriental'],play:['quirky','oriental'],end:['electro']};
let musEl=null,musG=null,musScene=null,musIdx=0,musNext=0,musBusy=false,lastMus=0;
function musPlay(id){musEl.src=TRK[id];musEl.currentTime=0;const p=musEl.play();if(p)p.catch(()=>{});musG.gain.cancelScheduledValues(ctx.currentTime);musG.gain.setTargetAtTime(.3,ctx.currentTime,.8)}
export function musica(S){
  if(!ctx||!S)return;const now=ctx.currentTime;if(now-lastMus<.25)return;lastMus=now;
  if(!musEl){musEl=new Audio();musEl.preload='none';musG=ctx.createGain();musG.gain.value=0;
    ctx.createMediaElementSource(musEl).connect(musG);musG.connect(master);
    musEl.addEventListener('ended',()=>{musNext=ctx.currentTime+4;musEl.removeAttribute('src')})}
  const off=pref.mute||document.hidden||ctx.state!=='running';
  if(off){if(!musEl.paused)musEl.pause();return}
  const sc=S.ph==='end'?'end':S.ph==='play'?'play':'intro';
  if(sc!==musScene){
    // Cambio de pantalla: la pista que sonaba se apaga en un segundo y arranca la lista nueva.
    if(musEl.src&&!musEl.paused){musG.gain.setTargetAtTime(0,now,.3);musNext=now+1.2}else musNext=now;
    musScene=sc;musIdx=-1;return}
  if(musEl.src&&musEl.paused&&musEl.currentTime>0&&!musEl.ended){const p=musEl.play();if(p)p.catch(()=>{});return}
  if((!musEl.src||musEl.ended||musIdx<0)&&now>=musNext){const L=LISTA[musScene];musIdx=(musIdx+1)%L.length;musPlay(L[musIdx])}
}
