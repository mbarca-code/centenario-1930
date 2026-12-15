// Sonido del juego. Como el dibujo, solo acompaña: nunca cambia el estado de la partida,
// así que la simulación y el balance no dependen del audio. Su azar va aparte de rng().
// Los navegadores no dejan sonar una página hasta el primer gesto: unlock() se llama
// con el primer clic o tecla. Antes de eso, todo sonido es un no-op.
const KEY='c1930-sonido';
const pref=(()=>{try{return Object.assign({vol:.7,mute:false},JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{return {vol:.7,mute:false}}})();
function save(){try{localStorage.setItem(KEY,JSON.stringify({vol:pref.vol,mute:pref.mute}))}catch{}}

let ctx=null,master=null,fx=null,noiseBuf=null;
export function unlock(){
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);
  fx=ctx.createGain();fx.gain.value=.55;fx.connect(master);
  // Un segundo de ruido blanco, reutilizado por los sonidos de papel y madera.
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  apply(true);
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
function tone(f,dur,{type='sine',v=.3,at=.004,t=0,to=null}={}){
  const t0=ctx.currentTime+t,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t0);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+at);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  o.connect(g);g.connect(fx);o.start(t0);o.stop(t0+dur+.02);
}
// Ráfaga de ruido filtrado (papel, madera, roce).
function noise(dur,{f=1500,to=null,q=1.2,v=.2,t=0,type='bandpass'}={}){
  const t0=ctx.currentTime+t,s=ctx.createBufferSource(),bq=ctx.createBiquadFilter(),g=ctx.createGain();
  s.buffer=noiseBuf;bq.type=type;bq.Q.value=q;bq.frequency.setValueAtTime(f,t0);if(to)bq.frequency.exponentialRampToValueAtTime(to,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+Math.min(.02,dur/4));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  s.connect(bq);bq.connect(g);g.connect(fx);s.start(t0,Math.random()*.5);s.stop(t0+dur+.02);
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
  fin(g){const up=[523,659,784,1047],dn=[784,659,587,523],s=g==='C'?dn:up;s.forEach((f,i)=>tone(f,i===3?1.4:.5,{type:'triangle',v:.13,t:i*.16}))},
};
export function sfx(id,arg){if(!ctx||pref.mute||!LIB[id])return;if(ctx.state==='suspended')ctx.resume();try{LIB[id](arg)}catch{}}
