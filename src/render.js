// Dibujo isométrico en canvas 2D. Solo lee el estado; no lo modifica.
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST,FOTOS} from './config.js';
import {S,vis,pct,isDone,depsOk} from './sim.js';
import {sfx} from './audio.js';
import {SERV2I} from './config2.js';
import {svRect,svCheck,svN} from './sim2.js';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let onPick=()=>{};
export function setPick(f){onPick=f}
/* Acto 2: modo «ubicar un servicio». Mientras está activo, el mapa muestra el lugar que ocuparía (verde si se puede,
   rojo si no) y un toque lo ubica: se avisa a la interfaz con las coordenadas del suelo. */
let PLACE=null,onPlace=()=>{},SVSEL=-1;
export function setPlace(p,f){PLACE=p?{...p,g:p.g||null}:null;if(f)onPlace=f}
export function setSvSel(i){SVSEL=i}
// Dónde cae en la pantalla un punto del suelo (para pruebas y para señalar cosas desde la interfaz).
export function mapToScreen(x,y,z=0){return P(x,y,z)}
// Acto 2: solo las cuatro tribunas llevan etiqueta (se diseñan por tribuna).
const T2L=new Set(['oli','ame','col','ams']);
const cv=document.querySelector('#cv'),ctx=cv.getContext('2d');
let W=0,H=0,dpr=1,sc=10,sb=10,ax=0,ay=0,PAL=null,palT=0,HB={},LB=[],HP=[];
// HP: formas en pantalla de las obras, en el orden en que se dibujan; para saber qué se tocó se busca desde la de más adelante.
// El canvas ocupa toda la ventana; INS es la parte que tapan la barra, los paneles y los controles.
// El estadio se encuadra en el área que queda libre.
let INS={l:0,t:0,r:0,b:0};
function fit(){
  const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const aw=Math.max(120,W-INS.l-INS.r),ah=Math.max(120,H-INS.t-INS.b),nar=aw<600,pd=nar?4:16;
  sb=Math.max(4,Math.min(aw*(nar?1:.95)/(nar?54:58.9),(ah-2*pd)/45));ax=INS.l+aw/2;ay=INS.t+pd+(ah-2*pd)/2;clampCam(cam);clampCam(camT);
}
/* ---------- cámara ----------
   Solo vive acá, no en el estado de la partida: no cambia la simulación ni lo que se guarda.
   cam = punto del plano isométrico que queda en el centro del área libre (x,y) y zoom (z).
   MAP es la mitad del lado del terreno; los límites salen de ahí (un nivel 2030 podría usar otro mapa).
   El mapa es un rombo en pantalla: la cámara no puede salir del rombo interior (66 %), así el borde siempre queda a la vista. */
const MAP={half:35,zMin:.5,zMax:3};
// La vista de inicio es la más lejana: desde ahí se ve todo el entorno con el marco de nubes.
const HOME={x:0,y:-6,z:MAP.zMin};
let cam={...HOME},camT={...HOME},lastT=0;
function clampCam(c){
  c.z=Math.max(MAP.zMin,Math.min(MAP.zMax,c.z));
  const A=MAP.half*1.732*.66,B=MAP.half*.66,dy=c.y+3,k=Math.abs(c.x)/A+Math.abs(dy)/B;
  if(k>1){c.x/=k;c.y=dy/k-3}
}
// Mover (en píxeles de pantalla), hacer zoom alrededor de un punto de la pantalla, o volver al encuadre inicial.
export function camPan(dx,dy,now=true){const k=sb*camT.z;camT.x-=dx/k;camT.y-=dy/k;clampCam(camT);if(now)Object.assign(cam,camT)}
export function camZoom(f,sx=ax,sy=ay,now=true){
  const k0=sb*camT.z,ix=camT.x+(sx-ax)/k0,iy=camT.y+(sy-ay)/k0;
  camT.z*=f;clampCam(camT);const k1=sb*camT.z;camT.x=ix-(sx-ax)/k1;camT.y=iy-(sy-ay)/k1;clampCam(camT);if(now)Object.assign(cam,camT);
}
// Para el sonido: dónde mira la cámara (solo lectura).
export function camNow(){return cam}
export function camHome(){Object.assign(camT,HOME);if(RM.matches)Object.assign(cam,camT)}
export function setInsets(o){INS=o;fit()}
const ro=new ResizeObserver(fit);
ro.observe(cv);
// Paleta del universo 1930: de noche ciruela y bordó (tema oscuro), atardecer ámbar y sepia (tema claro).
function palette(){const o=palette0();
  // Acto 2: el barrio de hoy. Calles de asfalto, plazas y canteros en lugar de chacras, sin alambrados ni surcos,
  // casas de colores actuales. Valor de juego: una impresión general del barrio, no un plano.
  if(S&&S.acto===2&&S.ph!=='intro'){o.rd='#8e8a84';o.fl=['#8fa66a','#b3ada1','#7f9a5e','#a9a497'];o.fur='rgba(0,0,0,0)';o.fen='rgba(0,0,0,0)';
    o.hw=o.hw.map((c,i)=>HW2[i%HW2.length]);o.fog='#d7cfbb';o.dig='#c6c0b4';o.pa='#c2bcb0'}
  o.hwD=o.hw.map(c=>mix(c,'#000000',.2));o.corD=mix(o.cor,'#000000',.18);return o}
const HW2=['#f1eee7','#d9d4ca','#e8dccb','#c9c4bb','#efe6d6','#d3cbbd','#b9b5ae'];
function palette0(){
  // El mapa usa siempre la paleta de día: la noche llega con el ciclo de luz (LUZ), no con el tema de la interfaz.
  const dark=false;
  return dark?{dark,warn:'#ebbc48',vig:'rgba(8,4,6,.55)',gr:'#4b5a34',so:'#4e3a28',soD:'#37281b',dig:'#6e5236',wa:'#56768c',fd:'#5f4a30',fg:'#4f6b34',fg2:'#5a783b',ct:'#dccfb2',cl:'#b4a688',cr:'#8e8167',wd:'#9c6d3c',gh:'rgba(235,188,72,.5)',lb:'rgba(20,13,11,.94)',li:'#ebbc48',lr:'rgba(235,188,72,.75)',sel:'#ebbc48',tr:'#35462a',tr2:'#425633',tk:'#3e2c1c',sh:'rgba(0,0,0,.32)',rain:'rgba(225,210,185,.45)',tint:'rgba(8,12,22,.38)',post:'#2e241b',glow:'255,214,140',fog:'#1f1814',lila:'#c3a3f5',wet:'#9fb8c8',sack:'#cfc2a4',dust:'205,180,140',smoke:'200,190,175',scaf:'#a5784a',grn:[255,238,205,22],joint:'rgba(20,12,6,.36)',plank:'rgba(20,10,4,.35)',brz:'#8a6a3a',brzD:'#5e4524',fl:['#3f4a2c','#4a3f2b','#45532f','#504b2f'],fur:'rgba(0,0,0,.28)',fen:'rgba(20,14,10,.55)',shw:'#9a8f7a',shr:'#55575a',trk:'#6e4630',pk:'#435230',pa:'#5e4b35',rd:'#4a3c2e',hw:['#8c7b62','#7d6a52','#9a8a70','#6f6a5c','#86705a'],rf:'#4a3d31',cor:'#a8987c',win:'#2a201a',lit:'#e9b860'}
             :{dark,warn:'#ebbc48',vig:'rgba(70,45,20,.32)',gr:'#97a267',so:'#8a6a45',soD:'#6c5134',dig:'#ad8a5c',wa:'#6f93a8',fd:'#a68559',fg:'#7d9853',fg2:'#8aa65e',ct:'#f0e6d0',cl:'#d5c6a5',cr:'#b0a081',wd:'#b88a52',gh:'rgba(90,60,20,.5)',lb:'rgba(20,13,11,.92)',li:'#ebbc48',lr:'rgba(235,188,72,.75)',sel:'#ebbc48',tr:'#5d783c',tr2:'#6d8946',tk:'#5e4229',sh:'rgba(60,40,20,.22)',rain:'rgba(90,70,50,.45)',tint:'rgba(90,98,112,.24)',post:'#4a3b2c',glow:'255,226,160',fog:'#d9c8a0',lila:'#5d3f8f',wet:'#e8f0f2',sack:'#e8dcc0',dust:'240,226,198',smoke:'120,110,100',scaf:'#7a5330',grn:[80,52,24,30],joint:'rgba(70,50,30,.40)',plank:'rgba(60,36,14,.38)',brz:'#7a5a2e',brzD:'#4f3a1e',fl:['#a2a96f','#ad9263','#94a462','#b6a874'],fur:'rgba(70,50,30,.28)',fen:'rgba(90,68,42,.55)',shw:'#f1eadb',shr:'#9d9c95',trk:'#b07a52',pk:'#8e9c5e',pa:'#c4a676',rd:'#b0936a',hw:['#efe3c6','#e3cfa6','#d6be95','#eadbbd','#dcc7a2'],rf:'#9c8466',cor:'#f6eedb',win:'#5b4632',lit:'#5b4632'};
}
// Viñeta de los bordes: se dibuja una sola vez en una capa aparte y se reutiliza en cada cuadro (rinde mejor en equipos modestos).
// Ya no hay cielo: el terreno cubre toda la pantalla y se esfuma a lo lejos.
let VG=null,layK='';
function layers(p){
  const k=[W,H,dpr,p.vig,LITE].join();if(k===layK)return;layK=k;
  const c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);VG=c;
  const v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,p.vig);x.fillStyle=v;x.fillRect(0,0,W,H);
  // Grano de papel y foto antigua: ruido fino, fijo en la pantalla, horneado en la misma capa.
  if(!LITE){x.setTransform(1,0,0,1,0,0);x.fillStyle=x.createPattern(grain(p),'repeat');x.fillRect(0,0,c.width,c.height)}
}
function grain(p){
  const n=160,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n),[r,g,b,a]=p.grn;let s=7;
  for(let i=0;i<n*n;i++){s=(s*16807)%2147483647;const v=s/2147483647;d.data[i*4]=r;d.data[i*4+1]=g;d.data[i*4+2]=b;d.data[i*4+3]=v>.5?Math.round((v-.5)*2*a):0}
  x.putImageData(d,0,0);return c;
}
const P=(x,y,z=0)=>[ax+((x-y)*.866-cam.x)*sc,ay+((x+y)*.5-z-cam.y)*sc];
// De la pantalla al suelo (z=0): la cuenta de P al revés.
const toGround=(sx,sy)=>{const u=((sx-ax)/sc+cam.x)/.866,v=((sy-ay)/sc+cam.y)/.5;return[(u+v)/2,(v-u)/2]};
let hl=null;
function grow(id,pts){if(!id)return;const b=HB[id]||(HB[id]=[1e9,1e9,-1e9,-1e9]);for(const[a,c]of pts){b[0]=Math.min(b[0],a);b[1]=Math.min(b[1],c);b[2]=Math.max(b[2],a);b[3]=Math.max(b[3],c)}}
function poly(pts,fill,stroke,lw=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function box(x0,y0,x1,y1,z0,h,c,id){
  const z1=z0+h,R=[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],L=[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],T=[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)];
  poly(R,c.r);poly(L,c.l);if(c.k)veins(c,[[[x1,y0],[x1,y1]],[[x0,y1],[x1,y1]]],z0,z1);poly(T,c.t,hl===id&&id?PAL.sel:null,2);grow(id,[...R,...L,...T]);if(id)HP.push([id,R],[id,L],[id,T]);
}
function ghost(x0,y0,x1,y1,h){
  ctx.save();ctx.setLineDash([4,4]);
  const T=[P(x0,y0,h),P(x1,y0,h),P(x1,y1,h),P(x0,y1,h)];poly(T,null,PAL.gh);
  for(const[x,y]of[[x1,y0],[x1,y1],[x0,y1]]){const a=P(x,y,0),b=P(x,y,h);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
  ctx.restore();
}
function flat(pts,fill,id){const s=pts.map(([x,y])=>P(x,y,0));poly(s,fill);grow(id,s);if(id)HP.push([id,s])}
/* ---------- Texturas del suelo ----------
   Dos «telas» chicas que se repiten (pasto y tierra), hechas una sola vez con un azar fijo, que no es el de la partida.
   Se pegan sobre el suelo siguiendo la perspectiva del mapa, así acompañan a la cámara. TEXU es lo que mide una tela en el mapa. */
const TEXU=8,TEX={};
function texTile(kind){
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');let s=kind==='g'?11:23;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const wrap=f=>{for(const dx of[-n,0,n])for(const dy of[-n,0,n])f(dx,dy)};
  const blot=(cnt,r0,r1,rgb,al)=>{for(let i=0;i<cnt;i++){const cx=r()*n,cy=r()*n,rr=r0+r()*(r1-r0);wrap((dx,dy)=>{const g=x.createRadialGradient(cx+dx,cy+dy,0,cx+dx,cy+dy,rr);g.addColorStop(0,`rgba(${rgb},${al})`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(cx+dx-rr,cy+dy-rr,rr*2,rr*2)})}};
  if(kind==='g'){
    // Manchas chicas y suaves: pasto desparejo, no nubes. Unas pocas medianas muy tenues dan variación.
    blot(10,12,20,'0,0,0',.05);blot(130,3,9,'0,0,0',.10);blot(100,3,8,'255,250,215',.08);
    // Matas: trazos cortos más oscuros y más claros.
    x.lineWidth=1.1;x.lineCap='round';for(let i=0;i<1100;i++){const cx=r()*n,cy=r()*n,l=2+r()*3,a=-.4+r()*.8;x.strokeStyle=i%3?'rgba(0,0,0,.15)':'rgba(255,250,215,.14)';wrap((dx,dy)=>{x.beginPath();x.moveTo(cx+dx,cy+dy);x.lineTo(cx+dx+Math.sin(a)*l,cy+dy-Math.cos(a)*l);x.stroke()})}
  }else{
    blot(8,12,20,'40,24,10',.06);blot(110,4,10,'40,24,10',.12);blot(80,3,9,'255,236,200',.08);
    // Vetas: líneas onduladas, como la tierra removida.
    x.lineCap='round';for(let i=0;i<16;i++){let px=r()*n,py=r()*n,ang=r()*6.283;const pts=[[px,py]];for(let k=0;k<10;k++){ang+=(r()-.5)*.9;px+=Math.cos(ang)*12;py+=Math.sin(ang)*12;pts.push([px,py])}
      x.strokeStyle=i%4?'rgba(40,24,10,.22)':'rgba(255,236,200,.18)';x.lineWidth=.8+r()*1.4;wrap((dx,dy)=>{x.beginPath();pts.forEach(([a,b],j)=>j?x.lineTo(a+dx,b+dy):x.moveTo(a+dx,b+dy));x.stroke()})}
    // Piedritas.
    for(let i=0;i<260;i++){const cx=r()*n,cy=r()*n,rr=.6+r()*1.3;x.fillStyle=i%2?'rgba(30,18,8,.30)':'rgba(255,240,210,.30)';wrap((dx,dy)=>{x.beginPath();x.arc(cx+dx,cy+dy,rr,0,6.283);x.fill()})}
  }
  return c;
}
// Prepara las dos telas (una vez) y su perspectiva (en cada cuadro). De lejos se aclaran, porque se volverían ruido.
function texFrame(){
  if(!TEX.g){TEX.g=ctx.createPattern(texTile('g'),'repeat');TEX.s=ctx.createPattern(texTile('s'),'repeat')}
  const k=TEXU/256*sc,m=new DOMMatrix([.866*k,.5*k,-.866*k,.5*k,ax-cam.x*sc,ay-cam.y*sc]);TEX.g.setTransform(m);TEX.s.setTransform(m);
  TEX.a=Math.max(0,Math.min(1,(sc-5)/7));
}
function tex(pts,kind,a=1){if(TEX.a<=0||LITE)return;ctx.save();ctx.globalAlpha=a*TEX.a;ctx.fillStyle=TEX[kind];ctx.beginPath();pts.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.closePath();ctx.fill();ctx.restore()}
// Vetas del material en las caras de un volumen: tablas en la madera, juntas en el hormigón. Solo de cerca.
function veins(c,faces,z0,z1){
  if(!c.k||sc<7)return;ctx.strokeStyle=c.k==='w'?PAL.plank:PAL.joint;ctx.lineWidth=1;ctx.beginPath();
  const L=(u,v)=>{ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])};
  for(const[a,b]of faces){
    if(c.k==='w'){for(let z=z0+.3;z<z1-.08;z+=.3)L(P(a[0],a[1],z),P(b[0],b[1],z))}
    else{L(P(a[0],a[1],z0),P(a[0],a[1],z1));for(let z=z0+1.5;z<z1-.3;z+=1.5)L(P(a[0],a[1],z),P(b[0],b[1],z))}
  }
  ctx.stroke();
}
/* ---------- Torre de los Homenajes ----------
   Fuste esbelto con aletas verticales que sale de la fachada de la Olímpica, nueve balcones (uno por franja de la
   bandera) y una base en proa (el barco de los inmigrantes) con alas horizontales, según la reconstrucción del diseño original de Daniel Thul. La altura es de juego: unas 3,5 veces la Olímpica.
   Se construye por etapas: sube el fuste, después aparecen los balcones y al final la bandera.
   En la proa, la Alegoría de la Victoria de Zorrilla, que nunca se colocó: punteada en lila mientras falta (es el hueco de la saga 1930); en bronce si se coloca. */
const TW={x0:-13.15,x1:-12.35,y0:-.4,y1:.4,H:15};
// Bandera que flamea: se dibuja en tiras verticales que suben y bajan como una onda. Quieta si se pidió menos movimiento.
// Es la bandera de Uruguay: nueve franjas horizontales (cinco blancas y cuatro azules, blanca arriba y abajo)
// y, arriba a la izquierda, un cuadro blanco con el Sol de Mayo, que ocupa el alto de las cinco primeras franjas.
function flag(x,y,w,h){
  const n=12,an=RM.matches?0:t0/260,sh=h/9,cw=sh*5,BL='#0038a8',dy=f=>Math.sin(an-f*9.6)*h*.14*f;
  for(let i=0;i<n;i++){const f=i/n,X=x+f*w,Y=y+dy(f),dx=w/n+.6;
    ctx.fillStyle='#fff';ctx.fillRect(X,Y,dx,h);ctx.fillStyle=BL;
    for(let k=1;k<9;k+=2){if(k<5&&f*w<cw)continue;ctx.fillRect(X,Y+k*sh,dx,sh)}}
  // Sol de Mayo: disco dorado con rayos, en el centro del cuadro blanco.
  const cx=x+cw/2,cy=y+dy(cw/2/w)+cw/2,r=cw*.2;ctx.fillStyle='#f5b800';ctx.strokeStyle='#f5b800';ctx.lineWidth=Math.max(.6,r*.35);ctx.beginPath();
  for(let k=0;k<16;k++){const a=k/16*6.283,l=k%2?r*1.6:r*1.9;ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l)}ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
}
function tower(p,conc,wood){
  const pr=S.done.torre/OBI.torre.q,T=TW,sh=T.H*Math.min(1,pr/.8),fc=clamp01((pr-.5)/.5),ch=sh*fc,
    c={t:mix(wood.t,conc.t,fc),l:conc.l,r:conc.r,k:fc>=1?'c':'w'},fn={t:c.t,l:mix(c.l,'#000000',.15),r:mix(c.r,'#000000',.15)};
  if(pr<1)ghost(T.x0,T.y0,T.x1,T.y1,T.H);
  if(pr>0){
    // El hormigón sube detrás del encofrado de madera, sin saltar de color al terminar.
    if(ch>0)box(T.x0,T.y0,T.x1,T.y1,0,ch,conc,'torre');if(sh-ch>.005)box(T.x0,T.y0,T.x1,T.y1,ch,sh-ch,wood,'torre');if(pr<1)towerScaf(sh);
    const fh=sh*.92;box(T.x1,-.3,T.x1+.24,-.18,0,fh,fn,'torre');box(T.x1,.18,T.x1+.24,.3,0,fh,fn,'torre');box(-12.81,T.y1,-12.69,T.y1+.24,0,fh,fn,'torre');
    if(sh>5.3)box(T.x0-.15,-1.75,T.x1+.1,1.75,5.12,.16,fn,'torre');
    const nbf=pr>=1?9:Math.max(0,pr-.8)/.2*9,nb=Math.ceil(nbf);
    for(let i=0;i<nb;i++)if(nbf-i>.05)box(T.x0-.14,T.y0-.14,T.x1+.14,T.y1+.14,T.H*.6+i*T.H*.036,.08,c,'torre');
    if(pr>=1){box(T.x0-.1,T.y0-.1,T.x1+.1,T.y1+.1,T.H,.35,conc,'torre');
      const s=P(-12.75,0,T.H+.35),e=P(-12.75,0,T.H+3.2);ctx.strokeStyle='#666';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();
      flag(e[0],e[1],sc*1.35,sc*.9)}
  }
  grow('torre',[P(T.x0,T.y0,0),P(T.x1,T.y1,T.H)]);
}
function prow(p,conc,wood,t){
  const pr=S.done.torre/OBI.torre.q;if(pr<.3)return;
  // Proa: bloque en cuña que sale de la base de la torre hacia el campo; era el pedestal de la escultura (reconstrucción de D. Thul).
  const z0=3,z1=5.3,c=pr>=1?conc:wood,A=[-12.35,-.75],B=[-12.35,.75],C=[-10.85,0];
  const F=[P(B[0],B[1],z0),P(C[0],C[1],z0),P(C[0],C[1],z1),P(B[0],B[1],z1)],Tp=[P(A[0],A[1],z1),P(C[0],C[1],z1),P(B[0],B[1],z1)];
  poly(F,c.l);poly(Tp,c.t,hl==='torre'?PAL.sel:null,2);HP.push(['torre',F],['torre',Tp]);
  if(pr<1)return;
  // Alegoría de la Victoria (boceto de J. L. Zorrilla de San Martín): figura con túnica, en movimiento, con los dos brazos en alto.
  const st=S.esc&&S.esc.st,b=P(-11.4,0,z1),k=sc*1.25,X=([x,y])=>[b[0]+x*k,b[1]+y*k];
  const robe=[[-.24,0],[.06,0],[.34,-.06],[.4,-.34],[.2,-.6],[.16,-1.02],[.1,-1.22],[-.1,-1.22],[-.17,-.98],[-.13,-.56],[-.22,-.3]].map(X);
  const arms=[[[-.11,-1.16],[-.4,-1.28],[-.33,-1.7]],[[.11,-1.16],[.38,-1.3],[.3,-1.72]]].map(a=>a.map(X)),head=X([-.02,-1.36]);
  const draw=(fill,stroke,lw)=>{poly(robe,fill,stroke,lw);ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(lw,.1*k);ctx.lineCap='round';ctx.lineJoin='round';
    for(const a of arms){ctx.beginPath();a.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke()}
    ctx.lineWidth=lw;ctx.beginPath();ctx.arc(head[0],head[1],.11*k,0,6.283);if(fill){ctx.fillStyle=fill;ctx.fill()}ctx.stroke()};
  ctx.save();
  if(st==='puesta'){ctx.setLineDash([]);draw(p.brz,p.brzD,1);ctx.strokeStyle=p.brz;ctx.lineWidth=.08*k;for(const a of arms){ctx.beginPath();a.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke()}}
  else{ctx.globalAlpha=RM.matches?.9:.7+.3*Math.sin(t/700);ctx.setLineDash([3,3]);draw(p.dark?'rgba(195,163,245,.14)':'rgba(93,63,143,.12)',p.lila,2)}
  ctx.restore();
}
/* ---------- el estadio en óvalo ----------
   Planta elíptica con cuatro tribunas independientes (FIFA). Por fuera, una fachada continua; por dentro, un hueco
   con portones en cada esquina: esas esquinas son la obra "Accesos". El óvalo es una superelipse (lados algo rectos,
   para que entre el campo) y sus medidas son valores de juego. Cabeceras: Colombes al norte (+y) y Amsterdam al sur (−y);
   laterales: Olímpica al este (−x, con la torre) y América al oeste (+x). Así el orden coincide con el real, sin espejo,
   y la cámara (que mira desde +x+y) ve la obra desde el noroeste, por encima de la América: la torre queda al fondo,
   vista de frente por encima de la cancha, como en la vista aérea actual que eligió Manuel y en la de 1930 (CdF 166FMHE). */
const OV={a:8.6,b:11.4,dep:3.9},D2R=Math.PI/180;
const spow=v=>Math.sign(v)*Math.abs(v)**(2/3);
const ovp=(th,d)=>[(OV.a+d)*spow(Math.cos(th)),(OV.b+d)*spow(Math.sin(th))];
// Cada tribuna ocupa un tramo de ángulos y deja 10° libres en cada esquina. k es la altura relativa de sus escalones.
const ST={oli:{a0:140,a1:220,k:1.35,n:10},ame:{a0:-40,a1:40,k:1.15,n:10},col:{a0:50,a1:130,k:1,n:8},ams:{a0:230,a1:310,k:1,n:8}};
const keyOf=q=>q.reduce((s,[x,y])=>s+x+y,0)/q.length;
// Tramos precalculados: tres escalones por tribuna (0 junto al campo, 2 arriba y afuera), cortados en tramos curvos.
const SEG={},GH={};
for(const id in ST){const s=ST[id];SEG[id]=[];GH[id]=[];
  for(let j=0;j<3;j++){const d0=j*OV.dep/3,d1=(j+1)*OV.dep/3,h=(j+1)*s.k,th=i=>(s.a0+(s.a1-s.a0)*i/s.n)*D2R;let mk=-1e9;
    for(let i=0;i<s.n;i++){const q=[ovp(th(i),d0),ovp(th(i+1),d0),ovp(th(i+1),d1),ovp(th(i),d1)],key=keyOf(q);mk=Math.max(mk,key);SEG[id].push({q,h,j,i,key})}
    const ring=[];for(let i=0;i<=s.n;i++)ring.push(ovp(th(i),d0));for(let i=s.n;i>=0;i--)ring.push(ovp(th(i),d1));GH[id].push({ring,h,key:mk+.02})}}
// Esquinas (Accesos): un tramo de fachada que une las tribunas por fuera, con un portón grande.
const FAC=[45,135,225,315].map(c=>{const q=[ovp((c-5)*D2R,OV.dep-.45),ovp((c+5)*D2R,OV.dep-.45),ovp((c+5)*D2R,OV.dep),ovp((c-5)*D2R,OV.dep)];return {c,q,key:keyOf(q)}});
const FACH=3;
const LAMPS=[[-12.8,-15.7],[12.8,-15.7],[-12.8,15.7],[12.8,15.7]];
const FOOT=Array.from({length:36},(_,i)=>ovp(i*10*D2R,OV.dep+.9));
// Prisma de base cualquiera (cuatro puntos): dibuja las caras que miran a la cámara y la tapa.
// Zócalo de la América: del lado de afuera el terreno baja (HISTORIA: pendiente hacia la América), así que la tribuna muestra un basamento más alto.
const PLINTH_H=1.2;
function plinth(sg,pr,c){const n=ST.ame.n,dep=OV.dep,zf=-PLINTH_H*Math.min(1,pr*4),d0=sg.j*dep/3,d1=(sg.j+1)*dep/3,zd=d=>zf*d/dep,q=sg.q;
  let ar=0;for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4];ar+=a[0]*b[1]-b[0]*a[1]}const sgn=ar>0?1:-1;
  const col=mix(c.r,'#000000',.3),edge=mix(c.r,'#000000',.45);
  const face=(k,za,zb)=>{const a=q[k],b=q[(k+1)%4],nx=(b[1]-a[1])*sgn,ny=-(b[0]-a[0])*sgn;if(nx+ny<=0)return;
    const f=[P(a[0],a[1],0),P(b[0],b[1],0),P(b[0],b[1],zb),P(a[0],a[1],za)];poly(f,col,edge,.8);HP.push(['ame',f])};
  if(sg.j===2)face(2,zf,zf);
  if(sg.i===0)face(3,zd(d1),zd(d0));
  if(sg.i===n-1)face(1,zd(d0),zd(d1));
}
function prism(q,z0,z1,c,id){
  let ar=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];ar+=a[0]*b[1]-b[0]*a[1]}const sg=ar>0?1:-1,pts=[],vis=[];
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],nx=(b[1]-a[1])*sg,ny=-(b[0]-a[0])*sg;if(nx+ny<=0)continue;
    const f=[P(a[0],a[1],z0),P(b[0],b[1],z0),P(b[0],b[1],z1),P(a[0],a[1],z1)],col=nx>ny?c.r:c.l;poly(f,col,col,.8);pts.push(...f);vis.push(i);if(id)HP.push([id,f])}
  if(c.k)veins(c,vis.map(i=>[q[i],q[(i+1)%4]]),z0,z1);
  const tc=hl===id&&id?mix(c.t,PAL.sel,.45):c.t,T=q.map(([x,y])=>P(x,y,z1));poly(T,tc,tc,.8);pts.push(...T);grow(id,pts);if(id)HP.push([id,T]);
  if(c.k&&sc>=7){const m=(i,j,u)=>[q[i][0]+(q[j][0]-q[i][0])*u,q[i][1]+(q[j][1]-q[i][1])*u];ctx.strokeStyle=c.k==='w'?PAL.plank:PAL.joint;ctx.lineWidth=1;ctx.beginPath();
    const L=(u,v)=>{const A=P(u[0],u[1],z1),B=P(v[0],v[1],z1);ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1])};
    if(c.k==='w')for(const u of[.33,.66])L(m(0,3,u),m(1,2,u));else L(q[0],q[3]);ctx.stroke()}
  return vis;
}
const inQ=(q,u,v)=>{const a=[q[0][0]+(q[1][0]-q[0][0])*u,q[0][1]+(q[1][1]-q[0][1])*u],b=[q[3][0]+(q[2][0]-q[3][0])*u,q[3][1]+(q[2][1]-q[3][1])*u];return [a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]};
/* Avance de la excavación (solo dibujo): la tierra removida avanza como un abanico alrededor del óvalo,
   desde el lado de la Olímpica. Por dónde empieza y en qué sentido es valor de juego. Afuera se apilan
   montículos de tierra sacada, que crecen al pasar el frente y se retiran al final. */
const DIG0=Math.PI,TAU=Math.PI*2;
function digPts(tp){if(tp>=1)return FOOT;const n=Math.max(2,Math.ceil(72*tp)),pts=[[0,0]];for(let i=0;i<=n;i++)pts.push(ovp(DIG0+tp*TAU*i/n,OV.dep+.9));return pts}
// Ángulo del óvalo que corresponde a un punto del terreno (la inversa aproximada de ovp).
const ovAng=(x,y)=>Math.atan2(Math.sign(y)*Math.abs(y/OV.b)**1.5,Math.sign(x)*Math.abs(x/OV.a)**1.5);
const digRel=(x,y)=>((ovAng(x,y)-DIG0)%TAU+TAU)%TAU;
// Montón de tierra o arena con volumen: la silueta del cono, con el lado iluminado a la izquierda (el sol viene del noreste)
// y el de la derecha en sombra, más la sombra que proyecta sobre el suelo.
function heap(x,y,r,h,c,ry=1){if(r<=.05||h<=.02)return;
  // Montón redondeado: anillos que se achican al subir (perfil de domo, no de cono).
  const RG=[[1,0],[.86,.42],[.6,.78],[.3,.96]],N=18,ring=(f,z,a)=>P(x+Math.cos(a)*r*f,y+Math.sin(a)*r*f*ry,z*h);
  const sh=P(x+h*.5,y+h*.18,0);ctx.fillStyle='rgba(30,18,6,.16)';ctx.beginPath();ctx.ellipse(sh[0],sh[1],r*sc*1.05,r*sc*.55,0,0,TAU);ctx.fill();
  const pts=[];for(const[f,z]of RG)for(let k=0;k<N;k++)pts.push(ring(f,z,k/N*TAU));pts.push(P(x,y,h));
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const q of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
  for(const q of pts.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  poly([...lo.slice(0,-1),...up.slice(0,-1)],c);
  // Lado en sombra (a la derecha, con el sol del noreste): un gajo del domo.
  const a0=-70*D2R,a1=60*D2R,sd=[];for(let k=0;k<=8;k++)sd.push(ring(1,0,a0+(a1-a0)*k/8));
  for(let g=1;g<RG.length;g++)sd.push(ring(RG[g][0],RG[g][1],a1-(a1-a0)*.15*g));
  sd.push(P(x,y,h));for(let g=RG.length-1;g>=1;g--)sd.push(ring(RG[g][0],RG[g][1],a0+(a1-a0)*.45+(a1-a0)*.1*g));
  ctx.globalAlpha=.55;poly(sd,mix(c,'#000000',.3));ctx.globalAlpha=1;
  // Brillo suave arriba a la izquierda y terrones sueltos.
  const hl=ring(.35,.8,200*D2R);ctx.fillStyle=mix(c,'#ffffff',.22);ctx.globalAlpha=.5;ctx.beginPath();ctx.ellipse(hl[0],hl[1],r*sc*.32,r*sc*.14,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle=mix(c,'#000000',.35);for(let k=0;k<5;k++){const a=hsh(x*3.1+y*1.7+k)*TAU,f=.35+hsh(x+k*2.3)*.55,q=ring(f,(1-f)*.9,a);ctx.fillRect(q[0]-1,q[1]-1,2.2,1.6)}
  // Pie del montón.
  const fr=[];for(let k=0;k<=12;k++)fr.push(ring(1,0,-45*D2R+k/12*180*D2R));ctx.strokeStyle=mix(c,'#000000',.3);ctx.lineWidth=1;ctx.beginPath();fr.forEach((q,k)=>k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke()}
/* La tierra que sale del pozo (solo dibujo): una franja ancha de tierra clara que se extiende hacia afuera alrededor
   de la esquina de la entrada, con las huellas de los carros apuntando al pozo, como el abanico claro de la vista aérea
   de la excavación (CdF 0162FMHE y 163FMHE, setiembre de 1929 a enero de 1930). Crece con la excavación; cuando se
   hacen los cimientos se va apisonando y se aclara menos. Su forma y su tamaño son valores de juego. */
let FAN=null;
function spoilFan(p){
  const tp=Math.min(1,S.done.tierra/OBI.tierra.q);if(tp<=0)return;
  const c0=GATE-66*D2R,c1=GATE+34*D2R,N=40;
  if(!FAN)FAN={L:Array.from({length:N+1},(_,i)=>{const u=i/N,e=Math.sin(u*Math.PI)**.6;return e*(.6+.4*hsh(i*2.9))}),
    rays:Array.from({length:16},(_,k)=>({u:.04+k*.058+(hsh(k*3.7)-.5)*.03,f:.55+hsh(k*5.1)*.45}))};
  const g=Math.min(1,tp*1.15),Lm=2+10*g,d0=OV.dep+.2,th=u=>c0+(c1-c0)*u;
  const cp=Math.min(1,(S.done.cim||0)/OBI.cim.q),al=.95-.35*cp,body=mix(p.dig,'#faf3e1',.62),edge=mix(p.dig,'#faf3e1',.32);
  const ring=k=>{const o=[];for(let i=0;i<=N;i++)o.push(ovp(th(i/N),d0));for(let i=N;i>=0;i--)o.push(ovp(th(i/N),d0+FAN.L[i]*Lm*k));return o.map(([x,y])=>P(x,y,0))};
  ctx.save();ctx.beginPath();[[-21.6,-21.6],[21.6,-21.6],[21.6,21.6],[-21.6,21.6]].map(([x,y])=>P(x,y,0)).forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.clip();
  ctx.globalAlpha=al*.55;poly(ring(1.12),edge);ctx.globalAlpha=al;poly(ring(.9),body);
  // Huellas de carros: rayas más oscuras, en la dirección del pozo.
  if(sc>=2.5){ctx.strokeStyle=mix(p.dig,'#000000',.16);ctx.lineWidth=Math.max(1,sc*.08);ctx.globalAlpha=al*.6;ctx.beginPath();
    for(const r of FAN.rays){const i=Math.round(r.u*N),a=P(...ovp(th(r.u),d0+.2),0),b=P(...ovp(th(r.u),d0+FAN.L[i]*Lm*.88*r.f),0);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke()}
  ctx.restore();ctx.globalAlpha=1;
}
let MOUNDS=null;
function mounds(p,tp){
  if(tp<=0||tp>=1)return;MOUNDS||=Array.from({length:18},(_,k)=>{const rel=(k*20+8+hsh(k*1.7)*8)*D2R,[x,y]=ovp(DIG0+rel,OV.dep+2.1+hsh(k*3.3)*1.2);return {x,y,rel,r:1+hsh(k*5.7)*.6,h:.8+hsh(k*2.9)*.5}});
  const out=tp>.85?(1-tp)/.15:1,col=mix(p.dig,'#ffffff',.06);
  for(const m of MOUNDS){const g=Math.min(1,(tp*TAU-m.rel)/.6)*out;if(g<=0||!onS(m.x,m.y))continue;heap(m.x,m.y,m.r*(.55+.45*g)*1.1,(m.h+.6)*g,col,.85)}
}
/* El césped del campo (solo dibujo): después de sembrar aparecen manchones verdes que crecen y se
   van uniendo hasta cubrir la cancha. Lugares y tamaños fijos (azar aparte del de la partida). */
/* El campo hundido (solo dibujo): el campo quedó por debajo del nivel de la calle (FIFA). Al excavar,
   el interior del óvalo baja de a poco y en el borde de enfrente se ve el talud de tierra; cuando los
   cimientos están colados, ese talud pasa a ser el muro de hormigón que baja hasta la cancha.
   Truco del dibujo: lo de adentro se pinta corrido hacia abajo y recortado por el borde del óvalo,
   así queda a la vista solo la pared del lado de enfrente. La profundidad es valor de juego. */
const BOWL_H=.9,INNER=Array.from({length:72},(_,i)=>ovp(i*5*D2R,-.15));
let bowlD=0,bowlTp=0;
const inBowl=(x,y)=>Math.abs(x/(OV.a-.15))**3+Math.abs(y/(OV.b-.15))**3<1;
// Altura del suelo en un punto: negativa dentro de la parte ya excavada del óvalo.
function gz(x,y){if(bowlD<=0||!inBowl(x,y))return 0;if(bowlTp<1&&digRel(x,y)>bowlTp*TAU)return 0;return -bowlD}
function clipPts(pts){ctx.beginPath();pts.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.closePath();ctx.clip()}
// Abre el pozo: pinta la pared y deja el lienzo corrido a la profundidad del piso. Cerrar con ctx.restore().
function bowlOpen(p,sector){
  ctx.save();clipPts(INNER);if(sector)clipPts(sector);
  if(S.done.cim>=OBI.cim.q-1e-6)poly(INNER.map(([x,y])=>P(x,y,0)),mix(p.cr,'#000000',.18));
  else{// Capas en la pared: tierra negra arriba, tierra parda y, abajo, la arcilla más clara.
    poly(INNER.map(([x,y])=>P(x,y,0)),mix(p.soD,'#000000',.18));poly(INNER.map(([x,y])=>P(x,y,-bowlD*.22)),mix(p.dig,p.soD,.55));poly(INNER.map(([x,y])=>P(x,y,-bowlD*.58)),mix(p.dig,'#b9803f',.4))}
  ay+=bowlD*sc;
}
// Lo pintado entre bowlOpen y bowlClose usa P() corrido, así los toques también caen en su lugar.
function bowlClose(){ay-=bowlD*sc;ctx.restore()}
// Rampa de tierra apisonada por el hueco de la esquina: baja hasta el piso del pozo, con huellas de ruedas.
function ramp(p){const w=.075,o0=ovp(GATE-w,OV.dep+1.2),o1=ovp(GATE+w,OV.dep+1.2),m=ovp(GATE,-.4),i0=ovp(GATE-w*1.4,-.4),i1=ovp(GATE+w*1.4,-.4),z=gz(m[0],m[1]);
  const q=[P(o0[0],o0[1],0),P(o1[0],o1[1],0),P(i1[0],i1[1],z),P(i0[0],i0[1],z)],c=p.rd;poly(q,c,mix(p.dig,'#000000',.35),Math.max(1,sc*.08));
  ctx.strokeStyle=mix(c,'#000000',.22);ctx.lineWidth=Math.max(1,sc*.07);for(const f of[.3,.7]){const a=P(o0[0]+(o1[0]-o0[0])*f,o0[1]+(o1[1]-o0[1])*f,0),b=P(i0[0]+(i1[0]-i0[0])*f,i0[1]+(i1[1]-i0[1])*f,z);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
function bowl(p,tp){
  if(tp>=1){bowlOpen(p,null);poly(INNER.map(([x,y])=>P(x,y,0)),p.dig);tex(INNER,'s',1);bowlClose();return}
  const D=digPts(tp);bowlOpen(p,D);poly(INNER.map(([x,y])=>P(x,y,0)),p.dig);tex(INNER,'s',1);
  const a1=DIG0+tp*TAU,w=Math.min(tp*TAU,.1),fr=[[0,0]];for(let i=0;i<=4;i++)fr.push(ovp(a1-w+w*i/4,OV.dep+.9));poly(fr.map(([x,y])=>P(x,y,0)),mix(p.dig,p.soD,.4));
  bowlClose();
}
/* La pendiente (solo dibujo): el terreno bajaba hacia el lado de la tribuna América (ESPN, citando a
   Luis Prats). Se sugiere con un oscurecido suave hacia ese lado (+x) y curvas de nivel, como en un plano.
   No cambia la altura de nada: levantar el terreno en 3D obligaría a rehacer el suelo, los toques y la cámara. */
function slope(p){
  const a=P(-4,0,0),b=P(30,0,0),g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]);
  g.addColorStop(0,'rgba(40,24,8,0)');g.addColorStop(.45,'rgba(40,24,8,.08)');g.addColorStop(1,'rgba(40,24,8,.17)');
  poly([[-90,-90],[90,-90],[90,90],[-90,90]].map(([x,y])=>P(x,y,0)),g);
  ctx.save();ctx.strokeStyle=p.dark?mix(p.gr,'#ffffff',.3):mix(p.dig,'#000000',.45);ctx.lineWidth=Math.max(1.2,sc*.07);ctx.lineCap='round';
  for(let x0=-27;x0<=33;x0+=5){ctx.globalAlpha=.26+.2*Math.max(0,x0)/33;ctx.beginPath();
    for(let i=0;i<=48;i++){const y=-34+i*68/48,x=x0+.9*Math.sin(y/5.5+x0*.7)+.5*Math.sin(y/2.3+x0),q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])}ctx.stroke()}
  ctx.restore();
}
let TURF=null;
function turf(F,p,gp){
  TURF||=Array.from({length:46},(_,k)=>({x:-6+hsh(k*2.3+.5)*12,y:-8.4+hsh(k*6.1+.2)*16.8,t:hsh(k*3.7+.9)*.7,r:1.6+hsh(k*8.3)*1.4,a:hsh(k*4.1)*TAU}));
  ctx.save();ctx.beginPath();F.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.closePath();ctx.clip();
  const c1=mix(p.fd,p.fg,.55);
  for(const pass of [0,1])for(const m of TURF){const g=Math.max(0,Math.min(1,(gp-m.t)/(.92-m.t)));if(g<=0)continue;
    const r=m.r*g*(pass?.7:1),ca=Math.cos(m.a),sa=Math.sin(m.a),pts=[];
    for(let i=0;i<14;i++){const t=i/14*TAU,w=1+.18*Math.sin(t*3+m.a),ex=Math.cos(t)*r*w,ey=Math.sin(t)*r*.75*w;pts.push(P(m.x+ex*ca-ey*sa,m.y+ex*sa+ey*ca,0))}
    poly(pts,pass?p.fg:c1)}
  ctx.restore();
}
const CREEK=[[-17,-3],[-11,-1],[-5,-6],[1,-3],[7,-8],[12,-5],[17,-7]];
const hsh=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
/* ---------- el mapa alrededor de la obra ----------
   Inspirado en las fotos aéreas de la obra (1930) y en el mosaico aéreo de 1926: la obra rodeada por un obrador de
   tierra removida, galpones y pilas de madera; caminos de tierra anchos y curvos; del lado de la América, el parque con
   árboles en grupos y la pista de atletismo; del lado de la Olímpica, la calle recta con su fila de árboles y las casas.
   Adelante (al norte), una calle en diagonal, con la ciudad del otro lado; al suroeste, el Hospital Pereira Rossell.
   Las posiciones son de juego (no es un plano). Se arma una sola vez con un azar fijo que no toca la semilla de la partida. */
const MH=MAP.half,RR=23.2,TRK={x:28.8,y:4,a:3.9,b:7.6};
// Calle del frente: una calle recta y un poco en diagonal por el lado norte del predio, como la que pasa por el noreste en el
// mosaico de 1926. No tenemos su nombre de entonces; su trazado es valor de juego.
const YA=x=>29.3-.1*x;
const HOSP={x0:37,x1:46,y0:-33,y1:-15};
const PARK=[],HOUSES=[],FIELDS=[],OTREES=[],OHOUSES=[],INPARC=[];
// Caminos: [ancho, color ('rd' tierra, 'pa' sendero del parque), tramos M/L/Q en coordenadas del terreno]
const ROADS=[
  [1.5,'rd',[['M',0,-RR],['L',RR-6,-RR],['Q',RR,-RR,RR,-RR+6],['L',RR,RR-6],['Q',RR,RR,RR-6,RR],['L',-RR+6,RR],['Q',-RR,RR,-RR,RR-6],['L',-RR,-RR+6],['Q',-RR,-RR,-RR+6,-RR],['L',0,-RR]]],
  [1.9,'rd',[['M',-MH,-28.5],['L',MH,-28.5]]],
  [1.9,'rd',[['M',-28.5,-MH],['L',-28.5,MH]]],
  [1.3,'rd',[['M',0,-RR],['L',0,-28.5]]],
  [1.3,'rd',[['M',-RR,2],['L',-28.5,2]]],
  [1.1,'pa',[['M',10,RR],['Q',12.6,26,11.4,YA(11.4)-.9]]],
  [1.1,'pa',[['M',RR,14],['Q',25.5,13.5,25.6,10.5]]],
  [1.1,'pa',[['M',RR-2,RR],['Q',27,25.4,30.5,YA(30.5)-.9]]],
  [1.1,'pa',[['M',RR,-12],['Q',27,-14,MH,-21]]],
  [1.9,'rd',[['M',-MH,YA(-MH)],['L',MH,YA(MH)]]]
];
// Accesos de servicio (valor de juego), aparte de ROADS para no cambiar dónde se plantan los árboles:
// el ramal de la barraca hacia la calle del frente, el que sale del camino de la obra hacia la misma calle, y el desvío
// con parada que pasa por fuera de la Oficina de obra.
const RD2=[
  [1.3,'rd',[['M',7.6,YA(7.6)],['L',7.6,RR]]],
  [1.3,'rd',[['M',0,RR],['L',0,YA(0)]]],
  [1.1,'rd',[['M',RR,-2.2],['L',19.7,-2.2],['Q',19,-2.2,19,-1.5],['L',19,3.7],['Q',19,4.4,19.7,4.4],['L',RR,4.4]]]
];
const STOP={x:18.3,y:.9};
// Entrada a la obra: del camino que la rodea hasta el hueco de la esquina (45°, entre la América y la Colombes, adelante), y una rampa que baja al pozo.
const GATE=45*Math.PI/180;
// Camino que rodea la pista: polígono cerrado alrededor del óvalo.
const LOOP=Array.from({length:28},(_,i)=>{const a=i/28*6.283;return[TRK.x+Math.cos(a)*(TRK.a+1.5),TRK.y+Math.sin(a)*(TRK.b+1.5)]});
// Caminos como franjas en el terreno: el ancho es real en cualquier dirección (antes era un trazo de ancho fijo en
// pantalla) y las curvas se muestrean en puntos. Se calculan una vez y en cada cuadro solo se proyectan.
function segPts(seg){const o=[];let c=null;const put=q=>{const l=o[o.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>1e-3)o.push(q)};
  for(const g of seg){if(g[0]!=='Q'){c=[g[1],g[2]];put(c);continue}
    const a=c,b=[g[1],g[2]],e=[g[3],g[4]],n=Math.max(5,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])*1.6));
    for(let i=1;i<=n;i++){const t=i/n,u=1-t;put([u*u*a[0]+2*u*t*b[0]+t*t*e[0],u*u*a[1]+2*u*t*b[1]+t*t*e[1]])}c=e}return o}
function sides(pts,hw,closed){const n=pts.length,L=[],R=[];
  for(let i=0;i<n;i++){const a=pts[closed?(i-1+n)%n:Math.max(0,i-1)],b=pts[closed?(i+1)%n:Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    L.push([pts[i][0]-dy*hw,pts[i][1]+dx*hw]);R.push([pts[i][0]+dy*hw,pts[i][1]-dx*hw])}return[L,R]}
function road(pts,w,c,o={}){const cl=!!o.closed;return{c,cl,dark:o.dark||0,ruts:c==='rd',verge:sides(pts,w/2+.3,cl),edge:sides(pts,w/2+.08,cl),fill:sides(pts,w/2,cl),rut:sides(pts,Math.min(.28,w*.21),cl)}}
let ROADM=null,GATEM=null;
// Pista de atletismo con forma de pista real: dos rectas a lo largo y dos curvas en los extremos (como se ve en la
// vista aérea de 1929-1930 del Centro de Fotografía). Medidas, carriles y franjas del césped son valor de juego.
const TRW=1.05;
function stad(r){const h=TRK.b-TRK.a,o=[];for(const[cy,a0]of[[h,0],[-h,Math.PI]])for(let i=0;i<=16;i++){const t=a0+i/16*Math.PI;o.push([TRK.x+Math.cos(t)*r,TRK.y+cy+Math.sin(t)*r])}return o}
function track(p){const pp=q=>q.map(([x,y])=>P(x,y,0)),a=TRK.a,h=TRK.b-TRK.a;
  poly(pp(stad(a+.1)),mix(p.trk,'#000000',.28));poly(pp(stad(a)),p.trk);
  // Cordón interior de material claro y el césped del centro.
  poly(pp(stad(a-TRW)),mix(p.pk,'#e8dcc0',.55));const IN=pp(stad(a-TRW-.08));poly(IN,p.pk);
  // Franjas del césped, cruzadas a lo largo, recortadas al óvalo de adentro.
  ctx.save();ctx.beginPath();IN.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.clip();
  const ri=a-TRW-.08,st=1.1;for(let k=0,y=TRK.y-TRK.b;y<TRK.y+TRK.b;k++,y+=st){if(k%2)continue;poly(pp([[TRK.x-ri,y],[TRK.x+ri,y],[TRK.x+ri,y+st],[TRK.x-ri,y+st]]),mix(p.pk,'#ffffff',.07))}
  ctx.restore();
  if(sc<3.2)return;
  // Líneas blancas de los carriles (4 carriles) y la línea de llegada al final de la recta que mira a la obra.
  const line=(pts,cl)=>{ctx.beginPath();pts.forEach((q,i)=>{const s=P(q[0],q[1],0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});if(cl)ctx.closePath();ctx.stroke()};
  ctx.strokeStyle='rgba(250,244,230,.78)';ctx.lineWidth=Math.max(.7,sc*.045);
  for(let k=0;k<=4;k++)line(stad(a-.04-k*(TRW-.08)/4),true);
  ctx.lineWidth=Math.max(1.2,sc*.12);ctx.strokeStyle='rgba(250,250,245,.95)';const fy=TRK.y-h*.55;line([[TRK.x-a+.04,fy],[TRK.x-a+TRW-.04,fy]]);
  // Números de salida: rayitas cortas al comienzo de cada carril, en la recta opuesta.
  ctx.lineWidth=Math.max(.7,sc*.05);for(let k=0;k<4;k++){const x=TRK.x+a-.04-(k+.5)*(TRW-.08)/4,y=TRK.y+h*.5+k*.25;line([[x-.08,y],[x+.08,y]])}}
// El camino de la pista: una curva lisa alrededor del óvalo (LOOP sigue igual para no mover los árboles).
function roadModel(){if(ROADM)return ROADM;
  const loop=Array.from({length:96},(_,i)=>{const a=i/96*6.283;return[TRK.x+Math.cos(a)*(TRK.a+1.5),TRK.y+Math.sin(a)*(TRK.b+1.5)]});
  ROADM=[...ROADS.map(([w,c,seg])=>road(segPts(seg),w,c)),...RD2.map(([w,c,seg])=>road(segPts(seg),w,c,{dark:1})),road(loop,1.05,'pa',{closed:true})];
  const g=ovp(GATE,OV.dep+1.2);GATEM=[road(segPts([['M',7.6,RR],['Q',8.6,18.4,g[0],g[1]]]),1.3,'rd')];return ROADM}
function stripPath(sd,cl){const[L,R]=sd;ctx.beginPath();const mv=(q,i)=>{const s=P(q[0],q[1],0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])};
  if(cl){L.forEach(mv);ctx.closePath();R.forEach(mv);ctx.closePath()}else{L.forEach(mv);for(let i=R.length-1;i>=0;i--){const s=P(R[i][0],R[i][1],0);ctx.lineTo(s[0],s[1])}ctx.closePath()}}
// Se pinta por capas sobre todos los caminos a la vez: primero la orilla de pasto gastado, después el borde y al
// final la tierra. Así, donde dos caminos se cruzan no quedan bordes atravesados.
function roadsDraw(list,p){
  for(const r of list){ctx.fillStyle=mix(p[r.c],p.gr,.55);ctx.globalAlpha=.55;stripPath(r.verge,r.cl);ctx.fill('evenodd')}ctx.globalAlpha=1;
  for(const r of list){ctx.fillStyle=mix(r.dark?p.dig:p[r.c],'#000000',r.dark?.32:.2);stripPath(r.edge,r.cl);ctx.fill('evenodd')}
  for(const r of list){ctx.fillStyle=p[r.c];stripPath(r.fill,r.cl);ctx.fill('evenodd')}
  if(sc<4.5)return;
  // Huellas de ruedas en los caminos de tierra: dos líneas suaves a cada lado del centro.
  ctx.strokeStyle=mix(p.rd,'#000000',.16);ctx.lineWidth=Math.max(1,sc*.09);ctx.globalAlpha=.75;
  for(const r of list){if(!r.ruts)continue;for(const side of r.rut){ctx.beginPath();side.forEach((q,i)=>{const s=P(q[0],q[1],0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});if(r.cl)ctx.closePath();ctx.stroke()}}
  ctx.globalAlpha=1}
const OUTCREEK=[[17,-7],[20.5,-9.2],[24,-8.4],[27.5,-11],[31,-10.6],[MH,-12.5]];
// Obrador: galpones (paredes blancas, techo de chapa), pilas de madera y grúas de celosía.
const SHEDS=[[-8,-20.9,-5,-18.7],[-2,-20.9,1.4,-18.7],[6,-20.9,8.8,-18.7],[-6,18.7,-3.2,20.9],[4,18.7,7.2,20.9],[18.7,-6,20.9,-3],[18.7,5,20.9,8.6],[-20.9,4,-18.7,7]].map(([x0,y0,x1,y1],i)=>({x0,y0,x1,y1,h:1+.25*(i%3)}));
const TIMBER=[[-19.6,-12],[19.4,12],[-12,19.6],[12,-19.8],[20,-12.6],[-19.8,12.5]];
const DERR=[[21.8,-.6],[-3.4,-20.2]];
// Barraca: el comercio de materiales del barrio, adelante, entre el camino que rodea la obra y la calle del frente.
// Local con frontis hacia la calle y, delante, el patio de acopio a la vista. Su lugar y su forma son valores de juego.
const BAR={x0:1.5,y0:24.6,x1:6.3,y1:26.1,h:1.9,py:27.6,lx1:7.1};
let barOpen=false,barAl=false;export function setBar(on){barOpen=on}export function setBarAlert(on){barAl=on}
(function(){
  let n=1;const r=()=>hsh(n++*1.618+.5);
  // Muestras de los caminos, para no plantar árboles encima.
  const RS=[];for(const[,,seg]of ROADS){let px=0,py=0;for(const g of seg){if(g[0]==='M'){px=g[1];py=g[2]}else if(g[0]==='L'){for(let t=0;t<=1;t+=.05)RS.push([px+(g[1]-px)*t,py+(g[2]-py)*t]);px=g[1];py=g[2]}else{for(let t=0;t<=1;t+=.05){const u=1-t;RS.push([u*u*px+2*u*t*g[1]+t*t*g[3],u*u*py+2*u*t*g[2]+t*t*g[4]])}px=g[3];py=g[4]}}}
  RS.push(...LOOP);
  const free=(x,y)=>Math.abs(x)<MH-.8&&Math.abs(y)<MH-.8&&Math.max(Math.abs(x),Math.abs(y))>RR+1.2&&((x-TRK.x)/(TRK.a+2.2))**2+((y-TRK.y)/(TRK.b+2.2))**2>1&&RS.every(([a,b])=>Math.hypot(a-x,b-y)>1.4);
  const park=(x,y)=>x>RR||(y>RR&&x>0);
  // Parque: árboles en grupos y algunos sueltos, con eucaliptos altos.
  for(let i=0;i<220&&PARK.length<95;i++){
    const x=-MH+r()*2*MH,y=-MH+r()*2*MH;if(!park(x,y)||!free(x,y))continue;
    const g=r()<.35?1:3+Math.floor(r()*4);
    for(let j=0;j<g;j++){const px=x+(r()-.5)*(g>1?4:0),py=y+(r()-.5)*(g>1?4:0);if(free(px,py))PARK.push([px,py,.9+r()*.5,r()<.3?1:0])}
  }
  // Alameda: una fila de árboles a lo largo del camino de la izquierda.
  for(let y=-26;y<=33;y+=1.8)PARK.push([-26.7+(r()-.5)*.3,y,1+r()*.25,1]);
  // (Las casas del otro lado de los dos caminos rectos ahora salen de la ciudad irregular, más abajo.)
  for(let i=0;i<120;i++)r();
  // Terrenos loteados entre el camino que rodea la obra y los caminos rectos (atrás y a la izquierda), y al frente a la izquierda.
  const lots=(ax,u0,u1,t0,t1)=>{let t=t0;while(t<t1-1){const w=Math.min(t1-t,3+r()*4);INPARC.push(ax==='x'?{x0:t,y0:u0,x1:t+w,y1:u1,t:r()<.5?0:3,fen:r()<.7}:{x0:u0,y0:t,x1:u1,y1:t+w,t:r()<.5?0:3,fen:r()<.7});t+=w}};
  lots('x',-27.5,-24.1,-27.5,RR-.5);lots('y',-27.5,-24.1,-23.5,27.5);
  for(let x=-27.5;x<-1;){const w=4+r()*4,x1=Math.min(-1,x+w);INPARC.push({x0:x,y0:24.3,x1,y1:YA(x1)-1.25,t:Math.floor(r()*4),fen:r()<.6});x+=w}
  // (Las casas sueltas del frente ahora son la ciudad del otro lado de la calle del frente; se gasta el mismo azar.)
  for(let i=0;i<20;i++)r();
  // Afuera de la zona navegable, hasta 105 de distancia y cada vez más esfumado:
  // atrás, la ciudad de casas bajas en manzanas; adelante y a los costados, chacras con alguna casa.
  for(let x0=-105;x0<105;x0+=14)for(let y0=-105;y0<105;y0+=14){
    if(x0>=-MH&&x0<MH&&y0>=-MH&&y0<MH)continue;
    const cx=x0+7,cy=y0+7,f=Math.min(1,(Math.max(Math.abs(cx),Math.abs(cy))-MH)/60);
    const dx=r()<.5,m=1+Math.floor(r()*3),st=[];
    let a=0;for(let i=0;i<m;i++){const b=i===m-1?14:a+14/m*(.75+r()*.5);st.push({a,b,t:Math.floor(r()*4),fen:r()<.4});a=b}
    FIELDS.push({x0,y0,f,dx,st,k:''});
    if(r()<.2)for(let i=0,q=3+Math.floor(r()*4);i<q;i++)OTREES.push([x0+2+r()*10,y0+2+r()*10,.9+r()*.4,0,1-f*.9]);
    if(r()<.18&&f<.8){const hx=x0+2+r()*8,hy=y0+2+r()*8;OHOUSES.push({x0:hx,y0:hy,x1:hx+2.4,y1:hy+1.9,h:1.1,c:Math.floor(r()*5),k:r(),a:1-f*.9,nw:true})}
  }
})();
/* Ajustes del frente: los árboles del parque no pisan la calle del frente, la barraca ni sus accesos. */
{
  const off=(x,y)=>y>YA(x)-1.1||(x>BAR.x0-1.2&&x<BAR.lx1+1.2&&y>BAR.y0-1&&y<YA(x))||(y>RR&&(Math.abs(x-7.6)<1.5||Math.abs(x)<1.5));
  for(let i=PARK.length-1;i>=0;i--)if(off(PARK[i][0],PARK[i][1]))PARK.splice(i,1);
  /* Hospital Pereira Rossell (1908): pabellones claros al suroeste, detrás de la pista, donde lo ubica el mosaico de 1926
     respecto de la obra. Queda afuera de la zona navegable; la forma de los pabellones es de juego. */
  const H=HOSP,inH=o=>o.x1>H.x0-1&&o.x0<H.x1+1&&o.y1>H.y0-1&&o.y0<H.y1+1;
  for(let i=OHOUSES.length-1;i>=0;i--)if(inH(OHOUSES[i]))OHOUSES.splice(i,1);
  for(let i=OTREES.length-1;i>=0;i--){const[x,y]=OTREES[i];if(inH({x0:x,x1:x,y0:y,y1:y}))OTREES.splice(i,1)}
  for(let k=0;k<5;k++){const y=H.y0+k*3.8;OHOUSES.push({x0:H.x0+2.4,y0:y,x1:H.x1,y1:y+1.7,h:1.7,c:0,k:.8,a:.9})}
  OHOUSES.push({x0:H.x0,y0:H.y0+.4,x1:H.x0+1.6,y1:H.y1,h:2.3,c:0,k:.8,a:.9});
}
/* ---------- Ciudad irregular ----------
   Como en el mosaico aéreo de 1926: el barrio no es una grilla sola. Cada zona tiene su propia grilla (con su ángulo, calles
   que no son del todo perpendiculares y manzanas de distinto tamaño); donde dos zonas se encuentran, y donde las cruzan
   las avenidas diagonales, las manzanas quedan cortadas en triángulos y trapecios. Las casas se alinean a su calle sobre el
   borde de la manzana, con casas de esquina y algún baldío; el fondo queda libre. Todo es valor de juego (inspirado en el
   mosaico, no calcado) y se arma una sola vez, con un azar fijo aparte del de la partida. */
const CBLK=[],CITYH=[];
(function(){
  let n=7;const r=()=>hsh(n++*2.399+.31);
  // Dónde hay ciudad: del otro lado de la calle del frente (adelante), afuera de la zona navegable hacia el oeste, y en una
  // franja del otro lado de los dos caminos rectos (atrás). El hospital queda aparte.
  const H=HOSP,inReg=(x,y)=>Math.abs(x)<104&&Math.abs(y)<104&&!(x>H.x0-1.5&&x<H.x1+1.5&&y>H.y0-1.5&&y<H.y1+1.5)&&
    (y>YA(x)+1.1||(x>MH&&y>-21)||(x<-29.5&&x>-43.6&&y<48)||(y<-29.5&&y>-43.6&&x<48));
  for(const c of FIELDS)c.u=inReg(c.x0+7,c.y0+7);
  for(let i=OHOUSES.length-1;i>=0;i--){const o=OHOUSES[i];if(o.nw&&inReg((o.x0+o.x1)/2,(o.y0+o.y1)/2))OHOUSES.splice(i,1)}
  for(let i=OTREES.length-1;i>=0;i--)if(inReg(OTREES[i][0],OTREES[i][1]))OTREES.splice(i,1);
  // Zonas: semilla, grupo (las del mismo grupo comparten grilla), ángulo, desvío de la perpendicular, medidas de manzana.
  // El grupo 0 sigue a los dos caminos rectos, así la primera fila de casas les da el frente.
  // El grupo 0 sigue a la calle del frente (la primera fila de casas le da el frente); el 1, a los dos caminos rectos de atrás.
  const ga=Math.atan(-.1)/D2R,gb=(ga+90)*D2R,O0=[.55*Math.cos(gb),29.3+.55*Math.sin(gb)];
  const D=[
    {x:-14,y:40,g:0,a:ga,sk:0,bw:6.4,bd:5.6,j:.15,o:O0},{x:16,y:37,g:0,a:ga,sk:0,bw:6.4,bd:5.6,j:.15,o:O0},
    {x:-36,y:-6,g:1,a:0,sk:0,bw:6.4,bd:5.6,j:.15,o:[-29,-29]},{x:-6,y:-36,g:1,a:0,sk:0,bw:6.4,bd:5.6,j:.15,o:[-29,-29]},
    {x:-37,y:-37,g:1,a:0,sk:0,bw:6.4,bd:5.6,j:.15,o:[-29,-29]},{x:28,y:-37,g:1,a:0,sk:0,bw:6.4,bd:5.6,j:.15,o:[-29,-29]},
    {x:-38,y:30,g:2,a:12,sk:-5,bw:6.8,bd:5.6,j:.35},{x:-10,y:66,g:3,a:-14,sk:6,bw:5.8,bd:6.6,j:.35},
    {x:30,y:62,g:4,a:22,sk:-4,bw:7.2,bd:5.4,j:.35},{x:58,y:30,g:5,a:30,sk:5,bw:7.6,bd:5.4,j:.35},
    {x:62,y:-6,g:6,a:8,sk:3,bw:7,bd:6,j:.3},{x:-48,y:80,g:7,a:6,sk:-4,bw:6.4,bd:6,j:.35},
    {x:84,y:64,g:8,a:-9,sk:4,bw:7,bd:6.4,j:.3},{x:92,y:-12,g:9,a:4,sk:2,bw:8,bd:6,j:.3}];
  const AV=[[10,48,1,.55,1.7],[50,10,.35,1,1.5]].map(([x,y,dx,dy,w])=>{const l=Math.hypot(dx,dy);return{x,y,nx:-dy/l,ny:dx/l,w}});
  const s=.6;
  const clip=(q,nx,ny,c)=>{const o=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c;
    if(da>=0)o.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
  const area=q=>{let a=0;for(let i=0;i<q.length;i++){const u=q[i],v=q[(i+1)%q.length];a+=u[0]*v[1]-v[0]*u[1]}return a/2};
  const cen=q=>{let x=0,y=0;for(const[a,b]of q){x+=a;y+=b}return[x/q.length,y/q.length]};
  // Una grilla por grupo (las zonas del mismo grupo la comparten; así no se repiten manzanas).
  for(const d of[...new Map(D.map(e=>[e.g,e])).values()]){
    const a=d.a*D2R,b=a+Math.PI/2+d.sk*D2R,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)],det=A[0]*B[1]-A[1]*B[0],[ox,oy]=d.o||[d.x,d.y];
    const W2=(u,v)=>[ox+u*A[0]+v*B[0],oy+u*A[1]+v*B[1]],UV=(x,y)=>[((x-ox)*B[1]-(y-oy)*B[0])/det,(A[0]*(y-oy)-A[1]*(x-ox))/det];
    const cs=[[-104,-104],[104,-104],[104,104],[-104,104]].map(([x,y])=>UV(x,y)),us=cs.map(c=>c[0]),vs=cs.map(c=>c[1]);
    const U=i=>i*d.bw+(i?(hsh(i*7.31+d.g*13.7)-.5)*d.bw*d.j:0),V=j=>j*d.bd+(j?(hsh(j*5.17+d.g*9.3)-.5)*d.bd*d.j:0);
    const others=D.filter(e=>e.g!==d.g);
    for(let i=Math.floor(Math.min(...us)/d.bw)-1;i<=Math.ceil(Math.max(...us)/d.bw);i++)for(let j=Math.floor(Math.min(...vs)/d.bd)-1;j<=Math.ceil(Math.max(...vs)/d.bd);j++){
      let q=[W2(U(i)+s,V(j)+s),W2(U(i+1)-s,V(j)+s),W2(U(i+1)-s,V(j+1)-s),W2(U(i)+s,V(j+1)-s)];
      const c0=cen(q);if(!inReg(c0[0],c0[1])&&!q.some(([x,y])=>inReg(x,y)))continue;
      // Cerca de qué semilla queda: si es de otro grupo, la manzana se corta en la mitad de camino (con calle).
      const own=D.filter(e=>e.g===d.g).reduce((m,e)=>Math.hypot(e.x-c0[0],e.y-c0[1])<Math.hypot(m.x-c0[0],m.y-c0[1])?e:m);
      for(const e of others){const dx=own.x-e.x,dy=own.y-e.y,l=Math.hypot(dx,dy),nx=dx/l,ny=dy/l,mx=(own.x+e.x)/2,my=(own.y+e.y)/2;q=clip(q,nx,ny,mx*nx+my*ny+s);if(q.length<3)break}
      if(q.length<3)continue;
      for(const v of AV){const c1=cen(q),sd=(c1[0]-v.x)*v.nx+(c1[1]-v.y)*v.ny>=0?1:-1;q=clip(q,v.nx*sd,v.ny*sd,(v.x*v.nx+v.y*v.ny)*sd+v.w/2+s);if(q.length<3)break}
      if(q.length<3||Math.abs(area(q))<3.5||!q.every(([x,y])=>inReg(x,y)))continue;
      if(area(q)<0)q.reverse();
      const c=cen(q),f=Math.min(1,Math.max(0,(Math.max(Math.abs(c[0]),Math.abs(c[1]))-MH)/60));
      // Vereda/calle alrededor: la manzana agrandada, para que entre manzanas quede la calle de tierra.
      const big=q.map((pt,k)=>{const pa=q[(k-1+q.length)%q.length],pb=q[(k+1)%q.length];let e1x=pt[0]-pa[0],e1y=pt[1]-pa[1],e2x=pb[0]-pt[0],e2y=pb[1]-pt[1];
        const l1=Math.hypot(e1x,e1y),l2=Math.hypot(e2x,e2y);const n1=[e1y/l1,-e1x/l1],n2=[e2y/l2,-e2x/l2],bx=n1[0]+n2[0],by=n1[1]+n2[1],bl=Math.hypot(bx,by)||1,k2=Math.min(3,s/Math.max(.3,(bx*n1[0]+by*n1[1])/bl));
        return[pt[0]+bx/bl*k2,pt[1]+by/bl*k2]});
      CBLK.push({q,big,c,f,k:'',yd:r()});
      if(f>=.45)continue;
      // Casas sobre el borde: terrenos de ancho variable, con baldíos; en cada esquina, una casa de esquina.
      const al=1-f*.9,nw=f>.22,L=q.length;
      for(let k=0;k<L;k++){const P0=q[k],P1=q[(k+1)%L],ex=P1[0]-P0[0],ey=P1[1]-P0[1],len=Math.hypot(ex,ey);if(len<2)continue;
        const ux=ex/len,uy=ey/len,nx=-uy,ny=ux;// hacia adentro (la manzana va en sentido antihorario)
        const ang=(Q0,Q1,Q2)=>{const ax=Q0[0]-Q1[0],ay=Q0[1]-Q1[1],bx=Q2[0]-Q1[0],by=Q2[1]-Q1[1];return Math.acos(Math.max(-1,Math.min(1,(ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by)))))};
        const th0=ang(q[(k-1+L)%L],P0,P1),th1=ang(P0,P1,q[(k+2)%L]),dep=2+r()*.7,m0=Math.min(4,dep/Math.tan(th0/2)),m1=Math.min(4,dep/Math.tan(th1/2));
        // Casa de esquina (en el vértice P0), si el ángulo no es muy agudo.
        if(th0>.75&&r()<.8){const e0=[q[(k-1+L)%L][0]-P0[0],q[(k-1+L)%L][1]-P0[1]],l0=Math.hypot(...e0);if(l0>2*m0&&len>2*m0){const v0=[e0[0]/l0*m0,e0[1]/l0*m0],v1=[ux*m0,uy*m0];
          CITYH.push({q:[[P0[0]+v0[0]*.06,P0[1]+v0[1]*.06],[P0[0]+v1[0],P0[1]+v1[1]],[P0[0]+v1[0]+v0[0],P0[1]+v1[1]+v0[1]],[P0[0]+v0[0],P0[1]+v0[1]]].map((pt,i)=>i?pt:[P0[0],P0[1]]),h:1.3+r()*.8,c:Math.floor(r()*5),k:r(),a:al,nw})}}
        let t=m0+.15;while(t<len-m1-1.6){const w=Math.min(len-m1-t,1.9+r()*1.7);if(w<1.6)break;
          if(r()<.84){const d2=dep*(.85+r()*.3),a0=[P0[0]+ux*t,P0[1]+uy*t],a1=[P0[0]+ux*(t+w),P0[1]+uy*(t+w)];
            CITYH.push({q:[a0,a1,[a1[0]+nx*d2,a1[1]+ny*d2],[a0[0]+nx*d2,a0[1]+ny*d2]],h:1+r()*.9,c:Math.floor(r()*5),k:r(),a:al,nw})}
          t+=w+(r()<.25?.5+r()*1.2:.12)}}
    }
  }
})();
// Suelo de la ciudad: calles de tierra alrededor de cada manzana y el fondo de las manzanas (huertas y patios).
function cityGround(p){
  if(onS(0,MH)||onS(-MH,MH)||onS(MH,YA(MH)))poly([P(-MH,YA(-MH)+.9,0),P(MH,YA(MH)+.9,0),P(MH,MH,0),P(-MH,MH,0)],mix(mix(p.rd,'#f4ead4',.18),p.fog,0));
  for(const b of CBLK){if(!onS(b.c[0],b.c[1])&&!b.q.some(([x,y])=>onS(x,y)))continue;
    if(b.k!==p.fog){b.rc=mix(mix(p.rd,'#f4ead4',.18),p.fog,b.f*.95);b.bc=b.f>=.45?mix(p.hw[1],p.fog,b.f*.95):mix(mix(p.gr,p.fg,.3+b.yd*.4),p.fog,b.f*.95);b.k=p.fog}
    poly(b.big.map(([x,y])=>P(x,y,0)),b.rc);poly(b.q.map(([x,y])=>P(x,y,0)),b.bc)}
}
// Chacras: parcela plana; las aradas y sembradas (t 1 y 2) con surcos; algunas con alambrado.
/* ---------- Detalle de las tribunas ----------
   Escalones, baranda arriba, ventanas en la fachada, bocas hacia el campo y andamios mientras se construye.
   Cada tramo tiene cuatro bordes: 0 mira al campo, 2 mira afuera (la fachada) y 1 y 3 son los costados.
   Solo se dibuja lo que mira a la cámara, para que nada quede pintado encima de lo que debería taparlo. */
// Avance de un tramo de tribuna: se construye fila por fila (primero la grada de adentro) y tramo por tramo,
// con varios tramos a la vez. Devuelve 0..1: hasta 0,7 sube el encofrado de madera; desde 0,3 el hormigón lo sigue.
const clamp01=v=>Math.max(0,Math.min(1,v));
function segProg(id,sg,pr){if(pr>=1)return 1;if(pr<=0)return 0;const n=ST[id].n,N=3*n,W=Math.max(2,n*.6);return clamp01((pr*(N+W)-(sg.j*n+sg.i))/W)}
const segWood=(sg,lp)=>sg.h*Math.min(1,lp/.7),segConc=(sg,lp)=>sg.h*clamp01((lp-.3)/.7);
function standDetail(sg,i,pr,c,vis){
  if(sc<7)return;const q=sg.q,h=pr>=1?sg.h:segWood(sg,pr),p=PAL;
  const m=(a,b,u)=>[q[a][0]+(q[b][0]-q[a][0])*u,q[a][1]+(q[b][1]-q[a][1])*u];
  const quad=(pts,fill)=>poly(pts,fill);
  const onFace=(e,u0,u1,z0,z1)=>{const a=q[e],b=q[(e+1)%4],f=(u,z)=>P(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z);return[f(u0,z0),f(u1,z0),f(u1,z1),f(u0,z1)]};
  if(pr>=1){
    // Escalones: en cada grada, tres filas; el borde de cada fila queda en sombra.
    for(const u of[.25,.5,.75]){const a=m(0,3,u-.07),b=m(1,2,u-.07),e=m(1,2,u),d=m(0,3,u);quad([P(a[0],a[1],h),P(b[0],b[1],h),P(e[0],e[1],h),P(d[0],d[1],h)],p.joint)}
    // Fachada: ventanas altas y angostas en la pared de afuera de la grada más alta.
    if(sg.j===2&&vis.includes(2)){if(c.nu)quad(onFace(2,0,1,h*.5,h*.8),'#86b6da');else for(const u of[.3,.7])quad(onFace(2,u-.07,u+.07,h*.35,h*.78),p.win)}
    // Bocas: aberturas oscuras en el muro bajo que da al campo, una cada dos tramos.
    if(sg.j===0&&vis.includes(0)&&i%2===0)quad(onFace(0,.38,.62,0,h*.62),p.win);
    // Baranda de hierro arriba de todo.
    if(sg.j===2){const a=P(q[3][0],q[3][1],h),b=P(q[2][0],q[2][1],h),r=.38*sc;ctx.strokeStyle=p.post;ctx.lineWidth=Math.max(1,sc*.06);ctx.beginPath();
      ctx.moveTo(a[0],a[1]-r);ctx.lineTo(b[0],b[1]-r);for(const t of[0,.5,1]){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;ctx.moveTo(x,y);ctx.lineTo(x,y-r)}ctx.stroke()}
  }else if(pr>0){
    // Andamio de madera: parantes, travesaños cada 0,8 y una diagonal, apenas por delante de la cara que se ve.
    const e=sg.j===2&&vis.includes(2)?2:sg.j===0&&vis.includes(0)?0:-1;if(e<0)return;
    const a=q[e],b=q[(e+1)%4],cx=(q[0][0]+q[2][0])/2,cy=(q[0][1]+q[2][1])/2,off=pt=>{const dx=pt[0]-cx,dy=pt[1]-cy,l=Math.hypot(dx,dy)||1;return[pt[0]+dx/l*.35,pt[1]+dy/l*.35]};
    const A=off(a),B=off(b),top=Math.min(sg.h,h+.7);ctx.strokeStyle=p.scaf;ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();
    const L=(u,v)=>{ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])};
    for(const pt of[A,B])L(P(pt[0],pt[1],0),P(pt[0],pt[1],top));
    for(let z=.8;z<=top+.01;z+=.8)L(P(A[0],A[1],z),P(B[0],B[1],z));
    if(i%2)L(P(A[0],A[1],0),P(B[0],B[1],Math.min(top,1.6)));else L(P(B[0],B[1],0),P(A[0],A[1],Math.min(top,1.6)));
    ctx.stroke();
  }
}
// Andamio de la torre: solo las caras de adelante, para que quede por delante del fuste.
function towerScaf(sh){
  if(sc<5)return;const T=TW,o=.32,x1=T.x1+o,y1=T.y1+o,x0=T.x0-o,y0=T.y0-o,top=Math.min(T.H,sh+1);ctx.strokeStyle=PAL.scaf;ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();
  const L=(u,v)=>{ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])};
  for(const[x,y]of[[x1,y0],[x1,y1],[x0,y1]])L(P(x,y,0),P(x,y,top));
  for(let z=1.2;z<=top+.01;z+=1.2){L(P(x1,y0,z),P(x1,y1,z));L(P(x0,y1,z),P(x1,y1,z))}
  ctx.stroke();
}
// Charcos: lugares fijos en la tierra del obrador y de la excavación. Con lluvia hoy están llenos; después se van secando en dos días.
const PUD=[];{for(let k=0;k<46;k++){const a=hsh(k*3.9)*6.283,side=k%4,u=-19+hsh(k*5.1)*38,v=17.6+hsh(k*6.3)*3.4,[x,y]=[[u,v],[u,-v],[v,u],[-v,u]][side];PUD.push({x,y,rx:.5+hsh(k*2.2)*.9,ry:.35+hsh(k*8.8)*.6,a,dig:0})}
  for(let k=0;k<24;k++){const th=hsh(k*4.7+1)*6.283,dd=-1+hsh(k*9.1)*(OV.dep+1.5),[x,y]=ovp(th,dd);PUD.push({x,y,rx:.45+hsh(k*1.9)*.8,ry:.3+hsh(k*7.3)*.5,a:hsh(k)*6.283,dig:1,th,dd})}}
function puddles(p,tp){
  if(S.ph==='intro')return;const d=Math.max(0,S.d-1),wet=S.wx[d]&&S.wx[d].r?1:d>0&&S.wx[d-1]&&S.wx[d-1].r?.6:d>1&&S.wx[d-2]&&S.wx[d-2].r?.3:0;if(!wet)return;
  const cp=S.done.cim/OBI.cim.q;
  for(const c of PUD){if(c.dig&&(tp<.3||(tp<1&&digRel(c.x,c.y)>tp*TAU)))continue;
    // Sobre el hormigón ya colado no se forman charcos.
    if(c.dig&&c.dd>-.6&&c.dd<OV.dep+.6&&((c.th-DIG0)%TAU+TAU)%TAU<cp*TAU)continue;if(!onS(c.x,c.y))continue;const k=c.dig?wet*Math.min(1,tp):wet,rx=c.rx*(.5+.5*k),ry=c.ry*(.5+.5*k),ca=Math.cos(c.a),sa=Math.sin(c.a);
    const pts=Array.from({length:12},(_,i)=>{const t=i/12*6.283,ex=Math.cos(t)*rx,ey=Math.sin(t)*ry;return P(c.x+ex*ca-ey*sa,c.y+ex*sa+ey*ca,c.dig?gz(c.x,c.y):0)});
    ctx.globalAlpha=.65*k;poly(pts,p.wa);ctx.globalAlpha=.35*k;poly(pts.slice(1,5),null,p.wet,1);ctx.globalAlpha=1}
}
/* Chacras irregulares: las esquinas de la grilla de 14 se corren al azar (fijo), salvo sobre el borde del mapa, y cada
   parcela, surco y alambrado se lleva adentro de esa forma. Así quedan terrenos torcidos, como en el mosaico de 1926. */
function fJit(X,Y){if((Math.abs(X)<=MH+.1&&Math.abs(Y)<=MH+.1)||Math.abs(X)>=104||Math.abs(Y)>=104)return[0,0];return[(hsh(X*.731+Y*.117+3.1)-.5)*5.4,(hsh(X*.193+Y*.877+7.7)-.5)*5.4]}
function fMap(c,x,y){const J=c.J||(c.J=[fJit(c.x0,c.y0),fJit(c.x0+14,c.y0),fJit(c.x0+14,c.y0+14),fJit(c.x0,c.y0+14)]),u=(x-c.x0)/14,v=(y-c.y0)/14;
  return P(x+(1-u)*(1-v)*J[0][0]+u*(1-v)*J[1][0]+u*v*J[2][0]+(1-u)*v*J[3][0],y+(1-u)*(1-v)*J[0][1]+u*(1-v)*J[1][1]+u*v*J[2][1]+(1-u)*v*J[3][1],0)}
function fields(p){
  let fc=null;const Q=(x0,y0,x1,y1)=>[fMap(fc,x0,y0),fMap(fc,x1,y0),fMap(fc,x1,y1),fMap(fc,x0,y1)],band=[[],[],[],[]];
  for(const c of FIELDS){fc=c;
    if(!onS(c.x0+7,c.y0+7))continue;
    if(!c.u&&c.f<.8)band[Math.min(3,c.f/.2|0)].push(c);
    if(c.k!==p.fog){c.rc=mix(p.rd,p.fog,c.f*.95);if(c.u)c.bc=mix(p.hw[1],p.fog,c.f*.95);else for(const s of c.st)s.cc=mix(p.fl[s.t],p.fog,c.f*.95);c.k=p.fog}
    poly(Q(c.x0,c.y0,c.x0+14,c.y0+14),c.rc);
    // Manzana de ciudad: de cerca, las casas se dibujan aparte; de lejos, solo la mancha clara de los techos.
    if(c.u)continue;
    for(const s of c.st){
      // La parcela va de a hasta b a lo ancho; los surcos corren a lo largo.
      const[x0,y0,x1,y1]=c.dx?[c.x0+s.a+.3,c.y0+.5,c.x0+s.b-.3,c.y0+13.5]:[c.x0+.5,c.y0+s.a+.3,c.x0+13.5,c.y0+s.b-.3],q=Q(x0,y0,x1,y1);
      poly(q,s.cc);ctx.globalAlpha=1-c.f*.95;
      if(s.t===1||s.t===2){ctx.strokeStyle=p.fur;ctx.lineWidth=1;ctx.beginPath();const w=c.dx?x1-x0:y1-y0;for(let v=.6;v<w-.3;v+=.9){const a=c.dx?fMap(c,x0+v,y0+.2):fMap(c,x0+.2,y0+v),b=c.dx?fMap(c,x0+v,y1-.2):fMap(c,x1-.2,y0+v);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke()}
      if(s.fen)poly(q,null,p.fen,1);ctx.globalAlpha=1;
    }
  }
  // Textura de pasto sobre las chacras, por franjas de distancia (una sola pasada por franja).
  if(LITE||TEX.a<=0)return;
  ctx.fillStyle=TEX.g;
  band.forEach((cs,b)=>{if(!cs.length)return;ctx.globalAlpha=TEX.a*(1-(b*.2+.1))*.9;ctx.beginPath();
    for(const c of cs){fc=c;const q=Q(c.x0,c.y0,c.x0+14,c.y0+14);ctx.moveTo(q[0][0],q[0][1]);for(let i=1;i<4;i++)ctx.lineTo(q[i][0],q[i][1]);ctx.closePath()}
    ctx.fill()});
  ctx.globalAlpha=1;
}
// ¿Cae en pantalla? Lo que queda afuera no se dibuja (rinde mejor en equipos modestos).
const onS=(x,y)=>{const[a,b]=P(x,y,0),m=sc*5;return a>-m&&a<W+m&&b>-m*.3&&b<H+m*1.2};
// Ropa de trabajo de época: camisas de lienzo crudo, gris y marrón; pantalón oscuro y gorra.
const shirt=['#e6dcc6','#6b6e74','#7a5a3a','#c4b394','#55604c'];
function worker(x,y,z,k,t,o){
  if(z<=0)z+=gz(x,y);
  const bob=RM.matches||t==null?0:Math.sin(t/180+k*1.7)*sc*.06;let [sx,sy]=P(x,y,z);const u=Math.max(1.6,sc*.13);
  // Al caminar, las piernas se alternan; dir es hacia qué lado de la pantalla va (1 derecha, -1 izquierda).
  const st=o&&o.st!=null?Math.sin(o.st)*u*.6:0,dir=o&&o.dir||1;
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.6,u*.6,0,0,7);ctx.fill();
  // Encanto: al tocarlo saluda y salta; en un festejo salta con los brazos arriba y tira la gorra.
  const rx=reactAt(x,y),ch=o&&o.cheer!=null?o.cheer:-1;TAPS.push({x:sx,y:sy-u*3,r:u*3.6,k:'w',wx:x,wy:y});
  if(!RM.matches){if(rx>0)sy-=Math.abs(Math.sin(rx*Math.PI*2))*u*1.6;if(ch>=0)sy-=Math.abs(Math.sin(ch))*u*2.4}
  const capUp=ch>=0&&!RM.matches?Math.abs(Math.sin(ch*.5))*u*4:0;
  if(o&&o.load==='w'){const bx=sx+dir*u*2.6;ctx.fillStyle='#3a2f25';ctx.beginPath();ctx.arc(bx+dir*u*.9,sy-u*.7,u*.7,0,7);ctx.fill();
    ctx.fillStyle=PAL.wd;ctx.beginPath();ctx.moveTo(bx-dir*u*1.2,sy-u*2.6);ctx.lineTo(bx+dir*u*1.6,sy-u*2.6);ctx.lineTo(bx+dir*u*1,sy-u*1.1);ctx.lineTo(bx-dir*u*.6,sy-u*1.1);ctx.closePath();ctx.fill();
    if(o.full){ctx.fillStyle=PAL.dig;ctx.beginPath();ctx.ellipse(bx+dir*u*.2,sy-u*2.7,u*1.3,u*.55,0,0,7);ctx.fill()}
    ctx.strokeStyle='#3a2f25';ctx.lineWidth=Math.max(1,u*.3);ctx.beginPath();ctx.moveTo(bx-dir*u*1.1,sy-u*2.3);ctx.lineTo(sx+dir*u*.6,sy-u*3.2);ctx.stroke()}
  ctx.fillStyle='#352c23';ctx.fillRect(sx-u*.7+st,sy-u*2.2,u*.55,u*2.2);ctx.fillRect(sx+u*.15-st,sy-u*2.2,u*.55,u*2.2);
  ctx.fillStyle=shirt[k%5];ctx.fillRect(sx-u,sy-u*4.6+bob,u*2,u*2.6);
  ctx.fillStyle='#d6a882';ctx.beginPath();ctx.arc(sx,sy-u*5.4+bob,u*.85,0,7);ctx.fill();
  ctx.fillStyle='#3b3128';ctx.fillRect(sx-u*.9,sy-u*6.35+bob-capUp,u*1.8,u*.7);ctx.fillRect(sx-u*.9,sy-u*5.85+bob-capUp,u*2.3,u*.3);
  if(rx>0||ch>=0)arms(sx,sy+bob,u,shirt[k%5],rx>0?rx*12:(RM.matches?1:ch*2),ch>=0);
  if(o&&o.load==='s'){ctx.fillStyle=PAL.sack;ctx.fillRect(sx-u*1.2,sy-u*7.4+bob,u*2.4,u*1.2)}
  if(o&&o.load==='p'){ctx.fillStyle=PAL.wd;ctx.save();ctx.translate(sx,sy-u*5+bob);ctx.rotate(-dir*.35);ctx.fillRect(-u*4,-u*.35,u*8,u*.6);ctx.restore()}
}
/* ---------- Nubes: un anillo en el cielo alrededor del parque ----------
   Con la cámara lejos rodean el área de la obra y tapan los bordes cuadrados de las chacras; al acercarse quedan
   arriba y se desvanecen. Cada forma se dibuja una sola vez en una imagen y después solo se copia. Se pintan antes
   de la capa de luz, así el atardecer y la noche las tiñen igual que al resto del mapa. Ambientación: valor de juego. */
let CSH=null;
// Cuánto está nublado hoy: 1 si llueve, .5 si la probabilidad de lluvia es alta, 0 si no.
function nublado(){if(S.ph==='intro')return 0;const w=S.wx[Math.max(0,S.d-1)];return w?w.r?1:w.p>=.35?.5:0:0}
/* Nubes quietas sobre el límite del mapa: una banda mullida que marca hasta dónde se puede ir. Están ancladas al terreno
   (no siguen a la cámara ni se mecen): con la cámara lo más lejos, aparecen al llegar a un borde del recorrido permitido,
   justo donde termina lo que se puede ver, y entran apenas. Al acercar la cámara quedan arriba y se desvanecen.
   Cada bocanada es una copia de un círculo suave ya dibujado; se arman sobre una capa del tamaño de la pantalla y la capa
   se pinta translúcida, así las bocanadas que se pisan no se oscurecen. */
// Crema tostado, cerca del sepia del mapa (no blanco); gris los días de lluvia.
const CLC={sol:['184,160,122','228,215,190'],gris:['132,126,115','188,183,173']};
const CSPR={};
function cSpr(col,al){const k=col+'|'+al;if(CSPR[k])return CSPR[k];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,`rgba(${col},${al})`);g.addColorStop(.78,`rgba(${col},${al})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(0,0,128,128);return CSPR[k]=c}
/* Dónde van: la cámara se mueve dentro de un rombo (ver clampCam); lo más lejos que se llega a ver es ese rombo agrandado
   por media pantalla, un octógono. Las bocanadas siguen su borde, en coordenadas de la cámara a la escala más lejana. */
let CRING=null,crK='';
function cloudRing(){const s0=sb*MAP.zMin,key=[W,H,ax,ay,s0].join();if(crK===key)return CRING;crK=key;
  const A=MAP.half*1.732*.66,Bd=MAP.half*.66,cy=-3,eL=ax/s0,eR=(W-ax)/s0,eT=ay/s0,eB=(H-ay)/s0;
  const V=[[A+eR,cy-eT],[A+eR,cy+eB],[eR,cy+Bd+eB],[-eL,cy+Bd+eB],[-A-eL,cy+eB],[-A-eL,cy-eT],[-eL,cy-Bd-eT],[eR,cy-Bd-eT]];
  const B=(W<760?Math.max(26,.065*W):Math.max(44,.055*Math.hypot(W,H)))/s0,mc=[V.reduce((a,v)=>a+v[0],0)/8,V.reduce((a,v)=>a+v[1],0)/8];
  const o=[];let n=0;
  for(let i=0;i<8;i++){const a=V[i],b=V[(i+1)%8],ex=b[0]-a[0],ey=b[1]-a[1],L=Math.hypot(ex,ey);if(L<1e-6)continue;const ux=ex/L,uy=ey/L;let nx=-uy,ny=ux;
    if((mc[0]-a[0])*nx+(mc[1]-a[1])*ny<0){nx=-nx;ny=-ny}
    for(let u=0;u<L;u+=B*.42){const h1=hsh(++n*1.37),h2=hsh(n*2.71+.4),r=B*(.45+h1*.4),d=Math.min(-r*.3+h2*B*.42,B*1.2-r),t=u+(hsh(n*3.9)-.5)*B*.3;
      o.push([a[0]+ux*t+nx*d,a[1]+uy*t+ny*d,r,hsh(n*5.3)>.4])}}
  // En las esquinas del octógono, bocanadas más grandes.
  for(const[vx,vy]of V){const dx=mc[0]-vx,dy=mc[1]-vy,l=Math.hypot(dx,dy);for(let i=0;i<3;i++){const r=B*(1.05+hsh(++n*1.9)*.45),k=B*(.15+hsh(n*4.3)*.3),j=(hsh(n*6.1)-.5)*B*.8;
    o.push([vx+dx/l*k-dy/l*j,vy+dy/l*k+dx/l*j,r,hsh(n*7.7)>.4])}}
  return CRING=o}
let CLAY=null;
function cLayer(){if(!CLAY||CLAY.w!==W||CLAY.h!==H){const c=document.createElement('canvas');c.width=W;c.height=H;CLAY={c,x:c.getContext('2d'),w:W,h:H}}return CLAY}
let COV={},covK='';
function cover(k){const key=[W,H].join();if(covK!==key){covK=key;COV={}}if(COV[k])return COV[k];
  const q=Math.min(1,dpr),c=document.createElement('canvas');c.width=Math.round(W*q);c.height=Math.round(H*q);
  const x=c.getContext('2d');x.setTransform(q,0,0,q,0,0);const[sh,li]=CLC[k],D=Math.hypot(W,H);
  x.fillStyle=`rgb(${li})`;x.fillRect(0,0,W,H);
  const puff=(px,py,r,col,al)=>{const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(${col},${al})`);g.addColorStop(.75,`rgba(${col},${al})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()};
  const P0=[];for(let i=0;i<70;i++)P0.push([hsh(i*1.31)*W,hsh(i*2.77+.2)*H,D*(.06+hsh(i*3.9)*.08)]);
  for(const[px,py,r]of P0)puff(px,py+r*.15,r,sh,.35);for(const[px,py,r]of P0)puff(px,py,r*.93,li,1);
  for(const[px,py,r]of P0)if(hsh(px*.11+py*.05)>.45)puff(px-r*.22,py-r*.28,r*.5,'240,231,212',.45);
  // Hueco suave en el centro.
  x.globalCompositeOperation='destination-out';const g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,D*.2);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  return COV[k]=c}
// Con la cámara lo más lejos, el marco se ve entero; al acercarla se abre hacia afuera y se desvanece: bajamos por debajo de las nubes.
let FRA=0,openT=-1,openP=false,prevPh='';const MODAL=document.getElementById('modal');
/* Apertura: cuando empieza la partida, la pantalla arranca cubierta de nubes y en unos segundos se abre un hueco en el
   centro que crece hasta destapar el mapa, como si bajáramos entre las nubes. */
const OPEN_MS=2600;
function clouds(){
  // Espera tapada a que se cierre el primer cartel (misión o aviso) y recién ahí se abre.
  if(S.ph==='play'&&prevPh!=='play'){openP=!RM.matches;openT=-1}prevPh=S.ph;
  if(openP&&!S.ev&&(!MODAL||MODAL.hidden)){openP=false;openT=t0}
  const o=openP?1:openT<0?0:1-sstep(0,1,(t0-openT)/OPEN_MS);if(!openP&&o<=0)openT=-1;
  FRA=o;const z0=MAP.zMin,f=sstep(z0,z0+.14,cam.z),a=1-f,wet=nublado();
  if(a>.01){const vis=[];for(const c of cloudRing()){const x=ax+(c[0]-cam.x)*sc,y=ay+(c[1]-cam.y)*sc,r=c[2]*sc;if(x+r<0||x-r>W||y+r<0||y-r>H)continue;vis.push([x,y,r,c[3]])}
    if(vis.length){const L=cLayer(),x=L.x;
      for(const[k,w]of[['sol',1-wet],['gris',wet]]){if(w<=0)continue;const[sh,li]=CLC[k],S1=cSpr(sh,.5),S2=cSpr(li,1),S3=cSpr('240,231,212',.5);
        x.clearRect(0,0,W,H);
        for(const[px,py,r]of vis)x.drawImage(S1,px-r,py+r*.14-r,2*r,2*r);
        for(const[px,py,r]of vis)x.drawImage(S2,px-r*.94,py-r*.94,1.88*r,1.88*r);
        for(const[px,py,r,h]of vis)if(h)x.drawImage(S3,px-r*.72,py-r*.78,r,r);
        ctx.globalAlpha=a*.5*w;ctx.drawImage(L.c,0,0,W,H)}}}
  // La capa que tapa todo al empezar: tiene un hueco suave en el centro que se agranda, como si bajáramos entre las nubes.
  if(o>0){const k=wet>.5?'gris':'sol',im=cover(k),sc2=1+Math.pow(1-o,1.3)*3.2,dw=W*sc2,dh=H*sc2;
    ctx.globalAlpha=sstep(0,.45,o);ctx.drawImage(im,(W-dw)/2,(H-dh)/2,dw,dh);
    const hole=sstep(.75,1,o);if(hole>0){ctx.globalAlpha=hole;ctx.fillStyle=`rgb(${CLC[k][1]})`;ctx.fillRect(0,0,W,H)}}
  ctx.globalAlpha=1}
/* Sombras de nubes: unas pocas manchas suaves que cruzan el mapa con el viento, a cualquier zoom.
   No hay con lluvia (no hay sol directo), se apagan de noche y en el modo liviano o con reducir movimiento. */
function cloudShadows(){if(LITE||RM.matches||S.ph!=='play')return;const k=(1-nublado())*(1-LUZ.n);if(k<=.05)return;
  if(!CSH){CSH=document.createElement('canvas');CSH.width=CSH.height=128;const g=CSH.getContext('2d'),rg=g.createRadialGradient(64,64,0,64,64,64);
    rg.addColorStop(0,'rgba(40,28,14,1)');rg.addColorStop(.3,'rgba(40,28,14,.78)');rg.addColorStop(.7,'rgba(40,28,14,.28)');rg.addColorStop(1,'rgba(40,28,14,0)');g.fillStyle=rg;g.fillRect(0,0,128,128)}
  const M=MAP.half,L=2*M+24,T=t0/1000;
  for(let i=0;i<5;i++){const u=((T*.45+hsh(i*7.7)*L)%L)-M-12,cx=u,cy=-M+hsh(i*3.1+.5)*2*M+u*.35,r=9+hsh(i*5.3)*6;
    for(let j=0;j<3;j++){const bx=cx+(hsh(i*9+j)-.5)*r*1.2,by=cy+(hsh(i*11+j)-.5)*r*.8,br=r*(.6+hsh(i*13+j)*.4),[sx,sy]=P(bx,by,0),w=br*2*sc*1.2,h=w*.5;
      if(sx<-w||sx>W+w||sy<-h||sy>H+h)continue;ctx.globalAlpha=.08*k;ctx.drawImage(CSH,sx-w/2,sy-h/2,w,h)}}
  ctx.globalAlpha=1}
/* ---------- Encanto: cosas que reaccionan, festejos, curiosos y un perro ----------
   Todo es dibujo y sonido: no cambia la partida. Los toques se buscan en TAPS antes que las obras. */
let TAPS=[];const REACTS=[];
// Fase (0..1] de una reacción cerca de (x,y): saludos que duran 1,5 s.
function reactAt(x,y){for(let i=REACTS.length-1;i>=0;i--){const r=REACTS[i],a=(t0-r.t)/1500;if(a>1||a<0){REACTS.splice(i,1);continue}if(Math.hypot(r.x-x,r.y-y)<1.8)return Math.max(.001,a)}return 0}
function vhop(v){if(!v.rt||RM.matches)return 0;const a=(t0-v.rt)/650;return a>=0&&a<1?Math.abs(Math.sin(a*Math.PI*3))*.28*(1-a):0}
// Brazos en alto: uno que saluda, o los dos si festeja.
function arms(sx,sy,u,col,ph,both){const wv=Math.sin(ph)*u*.6;ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,u*.55);ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(sx+u*.8,sy-u*4.2);ctx.lineTo(sx+u*1.9+wv,sy-u*6.6);if(both){ctx.moveTo(sx-u*.8,sy-u*4.2);ctx.lineTo(sx-u*1.9-wv,sy-u*6.6)}ctx.stroke();ctx.lineCap='butt';
  ctx.fillStyle='#d6a882';ctx.beginPath();ctx.arc(sx+u*1.9+wv,sy-u*6.8,u*.45,0,7);if(both){ctx.moveTo(sx-u*1.9-wv+u*.45,sy-u*6.8);ctx.arc(sx-u*1.9-wv,sy-u*6.8,u*.45,0,7)}ctx.fill()}
function tapAt(x,y){let best=null,bd=1;for(const t of TAPS){const d=Math.hypot(t.x-x,t.y-y)/Math.max(t.r,14);if(d<bd){bd=d;best=t}}return best}
// Devuelve true si el toque fue solo para el encanto (vehículos y el perro); los obreros saludan y además dejan elegir la obra.
function funTap(tp){const now=performance.now();
  if(tp.k==='v'){tp.o.rt=now;sfx(tp.o.kind==='carro'?'relincho':'bocina');return true}
  if(tp.k==='dog'){DOG.rt=now;sfx('ladrido');return true}
  if(tp.k==='ball'){BALL.rt=now;sfx('click');return true}
  if(tp.k==='ani'){tp.o.rt=now;sfx(tp.o.kind==='vaca'?'mugido':'relincho');return true}
  REACTS.push({x:tp.wx,y:tp.wy,t:now});sfx('hola');return tp.k==='cur'}
// Festejo: cuando una obra se termina, la cuadrilla salta, tira las gorras, sube una bandera y vuela papel picado.
let PREV=null,PREVD=-1;const CELEB=[];
function workPt(id){if(SEG[id]){const L=SEG[id],sg=L[Math.floor(L.length/2)],[x,y]=inQ(sg.q,.5,.5);return[x,y,sg.h]}
  if(id==='torre')return[-13,0,0];if(id==='acc'){const[x,y]=ovp(FAC[3].c*D2R,OV.dep-.3);return[x,y,0]}return[0,0,0]}
function celebCheck(){if(S.ph==='intro')return;if(!PREV||S.d<PREVD){PREV={};OB.forEach(o=>PREV[o.id]=isDone(o));PREVD=S.d;return}PREVD=S.d;
  for(const o of OB){const f=isDone(o);if(f&&!PREV[o.id]){CELEB.push({id:o.id,t:t0});sfx('festejo')}PREV[o.id]=f}
  for(let i=CELEB.length-1;i>=0;i--)if(t0-CELEB[i].t>4500||t0<CELEB[i].t)CELEB.splice(i,1)}
const CONF=['#5fa8dd','#ffffff','#f5b800','#c9a24a','#8fc3ea'];
function celebDraw(c,out){const[x,y,z]=workPt(c.id),el=t0-c.t,a=el/4500;
  out.push([x+y+.4,()=>{
    for(let k=0;k<6;k++){const ang=k/6*TAU+.4;worker(x+Math.cos(ang)*.9,y+Math.sin(ang)*.9,z||0,k,t0,{cheer:RM.matches?1:el/170+k*.9})}
    const zz=z>0?z:gz(x,y),[sx,sy]=P(x,y,zz),ph=Math.min(1,el/700),top=sy-sc*3.4*ph;
    ctx.strokeStyle='#5a4632';ctx.lineWidth=Math.max(1,sc*.08);ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx,top);ctx.stroke();
    if(ph>.3)flag(sx+1,top,sc*1.6,sc*1.05);
    if(!RM.matches)for(let i=0;i<40;i++){const r1=hsh(i*7.31+c.id.length),r2=hsh(i*3.17+1),ang=-Math.PI/2+(r1-.5)*2.2,v=sc*(2.2+r2*2.5),tt=el/1000;
      const px=sx+Math.cos(ang)*v*tt+Math.sin(tt*6+i)*sc*.15,py=sy-sc*2+Math.sin(ang)*v*tt+sc*2.4*tt*tt;
      ctx.globalAlpha=Math.max(0,1-a*1.1);ctx.fillStyle=CONF[i%5];ctx.save();ctx.translate(px,py);ctx.rotate(tt*5+i);ctx.fillRect(-sc*.09,-sc*.05,sc*.18,sc*.1);ctx.restore()}
    ctx.globalAlpha=1}])}
// Curiosos: vecinos asomados al alambrado, del lado de afuera; son más a medida que avanza la obra.
let CUR=null;
function onlooker(x,y,k,o){const kid=o&&o.kid!=null?o.kid:k%5===3,u=Math.max(1.6,sc*.13)*(kid?.72:1);let[sx,sy]=P(x,y,0);
  TAPS.push({x:sx,y:sy-u*3,r:u*3.6,k:'cur',wx:x,wy:y});
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.5,u*.55,0,0,7);ctx.fill();
  const rx=reactAt(x,y);if(rx>0&&!RM.matches)sy-=Math.abs(Math.sin(rx*Math.PI*2))*u*1.6;
  const coat=o&&o.coat||['#3d3a36','#5a4a3a','#2f3a4a','#6b5844','#4a3f52'][k%5],dress=!kid&&k%4===1,lo=o&&o.st!=null&&!RM.matches?Math.sin(o.st)*u*.45:0;
  if(dress){ctx.fillStyle=mix(coat,'#ffffff',.18);ctx.beginPath();ctx.moveTo(sx-u*1.2,sy-u*.3);ctx.lineTo(sx+u*1.2,sy-u*.3);ctx.lineTo(sx+u*.8,sy-u*2.6);ctx.lineTo(sx-u*.8,sy-u*2.6);ctx.closePath();ctx.fill()}
  else{ctx.fillStyle='#2b2520';ctx.fillRect(sx-u*.65+lo,sy-u*2.2,u*.5,u*2.2);ctx.fillRect(sx+u*.15-lo,sy-u*2.2,u*.5,u*2.2)}
  ctx.fillStyle=coat;ctx.fillRect(sx-u,sy-u*4.6,u*2,u*2.5);
  ctx.fillStyle='#d6a882';ctx.beginPath();ctx.arc(sx,sy-u*5.4,u*.85,0,7);ctx.fill();
  const hat=kid?2:k%3;
  if(hat===0){ctx.fillStyle='#d9c38a';ctx.beginPath();ctx.ellipse(sx,sy-u*6,u*1.5,u*.45,0,0,7);ctx.fill();ctx.fillRect(sx-u*.85,sy-u*6.75,u*1.7,u*.75);ctx.fillStyle='#3b3128';ctx.fillRect(sx-u*.85,sy-u*6.25,u*1.7,u*.22)}
  else if(hat===1){ctx.fillStyle='#2a2622';ctx.beginPath();ctx.ellipse(sx,sy-u*6,u*1.25,u*.35,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(sx,sy-u*6.05,u*.85,Math.PI,0);ctx.fill()}
  else{ctx.fillStyle='#4a4036';ctx.fillRect(sx-u*.9,sy-u*6.35,u*1.8,u*.7);ctx.fillRect(sx-u*.9,sy-u*5.85,u*2.2,u*.3)}
  if(rx>0)arms(sx,sy,u,coat,rx*12,false);
  else if(!RM.matches&&Math.sin(t0/2300+k*2.3)>.8){ctx.strokeStyle=coat;ctx.lineWidth=Math.max(1,u*.5);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx+u*.8,sy-u*4.2);ctx.lineTo(sx+u*2.6,sy-u*4.9);ctx.stroke();ctx.lineCap='butt'}}
function fenceSeg(a,b){const c=PAL.post||'#6b5236',A0=P(a[0],a[1],0),B0=P(b[0],b[1],0),A1=P(a[0],a[1],.62),B1=P(b[0],b[1],.62),A2=P(a[0],a[1],.36),B2=P(b[0],b[1],.36);
  ctx.strokeStyle=c;ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();ctx.moveTo(A0[0],A0[1]);ctx.lineTo(A1[0],A1[1]-sc*.08);ctx.stroke();
  ctx.strokeStyle='rgba(60,55,50,.65)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(A1[0],A1[1]);ctx.lineTo(B1[0],B1[1]);ctx.moveTo(A2[0],A2[1]);ctx.lineTo(B2[0],B2[1]);ctx.stroke()}
/* Gente en el entorno: vecinos que pasean por los senderos, las calles y el camino de la pista; gurises que juegan
   a la pelota en el césped de la pista; chacareros con la azada en las chacras cercanas. Es ambientación (valor de
   juego): no cambia la partida. De noche casi no queda nadie afuera. */
let ROUTES=null,FARM=null;const BALL={rt:0},KIDS=[[-1.1,-3.2],[1.1,-1.2],[-1,1.4],[1.15,3.3]],KORD=[0,2,1,3];
function routes(){if(ROUTES)return ROUTES;
  const mk=(pts,w,cl)=>{if(cl)pts=[...pts,pts[0]];const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,L,len:L[L.length-1],w,cl}};
  const loop=Array.from({length:96},(_,i)=>{const a=i/96*6.283;return[TRK.x+Math.cos(a)*(TRK.a+1.5),TRK.y+Math.sin(a)*(TRK.b+1.5)]});
  ROUTES=[...ROADS.filter(r=>r[1]==='pa').map(([w,,seg])=>mk(segPts(seg),w)),mk(loop,1.05,true),mk(segPts(ROADS[1][2]),1.9),mk(segPts(ROADS[2][2]),1.9),mk(segPts(ROADS[ROADS.length-1][2]),1.9)];return ROUTES}
// Punto a una distancia s del recorrido: en los cerrados da la vuelta; en los abiertos va y vuelve.
function along(R,s){let m=((s%(R.len*(R.cl?1:2)))+R.len*2)%(R.len*(R.cl?1:2));if(!R.cl&&m>R.len)m=2*R.len-m;
  let i=1;while(i<R.pts.length-1&&R.L[i]<m)i++;const a=R.pts[i-1],b=R.pts[i],f=(m-R.L[i-1])/((R.L[i]-R.L[i-1])||1),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  return{x:a[0]+dx*f,y:a[1]+dy*f,nx:-dy/l,ny:dx/l}}
function gente(out){const T=walkT/1000,night=LUZ.n||0,Rs=routes();
  // Paseantes: dos por recorrido, por la orilla del camino.
  for(let k=0;k<Rs.length*2;k++){if(hsh(k*5.9+.3)<night*.85)continue;const R=Rs[k%Rs.length],v=.45+hsh(k*3.1)*.35,g=along(R,T*v+hsh(k*7.7)*R.len*2),o=(k%2?1:-1)*(R.w/2-.2),x=g.x+g.nx*o,y=g.y+g.ny*o;
    if(!onS(x,y))continue;out.push([x+y,()=>onlooker(x,y,k+30,{st:T*7+k})])}
  // Gurises con la pelota en el césped de la pista (de día).
  if(night<.5){const n=Math.floor(T/1.5),f=(T%1.5)/1.5,a=KORD[n%4],b=KORD[(n+1)%4],A=KIDS[a],B=KIDS[b];
    KIDS.forEach(([dx,dy],i)=>{const x=TRK.x+dx,y=TRK.y+dy;if(!onS(x,y))return;out.push([x+y,()=>onlooker(x,y,i,{kid:true,coat:['#7a3b2e','#2f4f6f','#6b6b3a','#4a3f52'][i],st:i===a&&f<.2?f*30:null})])});
    const bx=TRK.x+A[0]+(B[0]-A[0])*f,by=TRK.y+A[1]+(B[1]-A[1])*f,ra=(t0-BALL.rt)/900,kick=BALL.rt&&ra>=0&&ra<1&&!RM.matches?Math.abs(Math.sin(ra*Math.PI*2))*(1-ra)*2.2:0,bz=(RM.matches?0:4*f*(1-f)*.9)+kick;
    if(onS(bx,by))out.push([bx+by+.05,()=>{const g=P(bx,by,0),q=P(bx,by,bz+.15),r=Math.max(1.6,sc*.13);TAPS.push({x:q[0],y:q[1],r:r*4,k:'ball'});
      ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(g[0],g[1],r*1.2,r*.45,0,0,7);ctx.fill();ctx.fillStyle='#f4efe4';ctx.strokeStyle='#5a4a3a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.fill();ctx.stroke()}])}
  // Chacareros carpiendo en las chacras más cercanas (de día).
  if(!FARM){FARM=[];INPARC.filter(c=>(c.x1-c.x0)*(c.y1-c.y0)>6).filter((c,i)=>i%2===0).slice(0,6).forEach((c,i)=>FARM.push({x:c.x0+(c.x1-c.x0)*(.3+hsh(i*2.3)*.4),y:c.y0+(c.y1-c.y0)*(.3+hsh(i*4.1)*.4),k:i*6}))}
  if(night<.5)for(const c of FARM){if(!onS(c.x,c.y))continue;out.push([c.x+c.y,()=>{onlooker(c.x,c.y,c.k);const[sx,sy]=P(c.x,c.y,0),u=Math.max(1.6,sc*.13),ph=RM.matches?.5:(Math.sin(T*2.4+c.k)+1)/2,an=.35+ph*1.1;
      ctx.strokeStyle='#5a4632';ctx.lineWidth=Math.max(1,u*.35);ctx.beginPath();ctx.moveTo(sx+u*.9,sy-u*4);ctx.lineTo(sx+u*.9+Math.cos(an)*u*4.2,sy-u*4+Math.sin(an)*u*4.2);ctx.stroke()}])}}
/* Vida en el entorno, parte 2: vacas y un caballo en las parcelas, humo en algunas chimeneas, una bandada que cruza
   cada tanto y tránsito por las calles del borde. Ambientación (valor de juego): no cambia la partida. En el modo
   liviano y con «reducir movimiento» se apagan el humo y la bandada. */
let ANI=null,CITY=null,SMOK=null;
function animal(a,x,y,night){const[sx,sy0]=P(x,y,0),u=Math.max(1.9,sc*.2),dir=a.k%2?1:-1,ra=(t0-a.rt)/700,hop=a.rt&&ra>=0&&ra<1&&!RM.matches?Math.abs(Math.sin(ra*Math.PI*2))*u*1.6:0,sy=sy0-hop,lie=night>.6&&a.kind==='vaca';
  TAPS.push({x:sx,y:sy-u*2,r:u*3.4,k:'ani',o:a});
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy0,u*2.2,u*.65,0,0,7);ctx.fill();
  const col=a.kind==='vaca'?(a.k%3===0?'#7a4b2e':'#efe9dc'):'#6e4528',dk=a.kind==='vaca'?'#2a2522':'#3a2414',gr=RM.matches?0:Math.sin(t0/900+a.k*2.1)*u*.35;
  if(lie){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(sx,sy-u*.85,u*2,u*.85,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(sx+dir*u*1.9,sy-u*1.3,u*.6,u*.45,0,0,7);ctx.fill();return}
  const lh=a.kind==='vaca'?1.6:2.2;ctx.fillStyle=dk;for(const o of[-1.25,-.55,.55,1.25])ctx.fillRect(sx+o*u-u*.15,sy-u*lh,u*.3,u*lh);
  ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(sx,sy-u*(lh+.55),u*1.9,u*.9,0,0,7);ctx.fill();
  if(a.kind==='vaca'){if(a.k%3){ctx.fillStyle=dk;ctx.beginPath();ctx.ellipse(sx-u*.6,sy-u*2.3,u*.55,u*.4,.3,0,7);ctx.ellipse(sx+u*.7,sy-u*2,u*.4,u*.3,-.2,0,7);ctx.fill()}
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(sx+dir*u*2.1,sy-u*1.7+gr,u*.65,u*.48,0,0,7);ctx.fill();ctx.strokeStyle='#d8cfb8';ctx.lineWidth=Math.max(1,u*.18);ctx.beginPath();ctx.moveTo(sx+dir*u*1.9,sy-u*2.1+gr);ctx.lineTo(sx+dir*u*1.7,sy-u*2.6+gr);ctx.stroke()}
  else{ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.5,u*.7);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx+dir*u*1.4,sy-u*3);ctx.lineTo(sx+dir*u*2.1,sy-u*4.1+gr*.5);ctx.stroke();ctx.lineCap='butt';
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(sx+dir*u*2.5,sy-u*4+gr*.5,u*.75,u*.4,dir*.5,0,7);ctx.fill();ctx.strokeStyle=dk;ctx.lineWidth=Math.max(1,u*.3);ctx.beginPath();ctx.moveTo(sx+dir*u*1.5,sy-u*3.2);ctx.lineTo(sx+dir*u*2,sy-u*4.3);ctx.moveTo(sx-dir*u*1.8,sy-u*2.9);ctx.lineTo(sx-dir*u*2.3,sy-u*1.6);ctx.stroke()}}
function smoke(x,y,z,k){const T=t0/1000;for(let i=0;i<5;i++){const f=(T*.22+i/5+hsh(k*1.3))%1,g=P(x+f*1.1,y-f*.4,z+f*2.6),r=sc*(.18+f*.5);ctx.globalAlpha=(1-f)*.32;ctx.fillStyle='#e8e4dc';ctx.beginPath();ctx.arc(g[0],g[1],r,0,7);ctx.fill()}ctx.globalAlpha=1}
// Las calles del borde forman una L que dobla en la esquina de la ciudad (más allá, las casas ocupan la calle).
function cityPath(side){const c=segPts([['M',-MH-2,YA(-MH-2)],['L',MH+2,YA(MH+2)]]),pts=sides(c,.42,false)[side].map(([x,y])=>[x,y,0]),L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,L,len:L[L.length-1]}}
function vida(out){const T=walkT/1000,night=LUZ.n||0,calm=LITE||RM.matches;
  if(!ANI){ANI=[];INPARC.filter(c=>(c.x1-c.x0)*(c.y1-c.y0)>6).filter((c,i)=>i%2===1).slice(0,5).forEach((c,i)=>ANI.push({cx:(c.x0+c.x1)/2,cy:(c.y0+c.y1)/2,w:c.x1-c.x0,h:c.y1-c.y0,k:i,kind:i===2?'caballo':'vaca',rt:0}))}
  if(S.acto!==2)for(const a of ANI){const x=a.cx+Math.sin(T*.05+a.k*1.9)*a.w*.22,y=a.cy+Math.cos(T*.04+a.k*1.3)*a.h*.22;if(onS(x,y))out.push([x+y,()=>animal(a,x,y,night)])}
  // Humo en algunas chimeneas: más casas encendidas de noche.
  if(!SMOK)SMOK=[...HOUSES,...OHOUSES.filter(h=>(h.a??1)>.55),...CITYH.filter(h=>h.a>.55).map(h=>{const c=qCenter(h.q),x=h.q[0][0]+(c[0]-h.q[0][0])*.35,y=h.q[0][1]+(c[1]-h.q[0][1])*.35;return{x0:x-.45,y0:y-.45,x1:2*c[0]-x+.45,y1:2*c[1]-y+.45,h:h.h}})];
  if(!calm&&S.acto!==2)SMOK.forEach((h,i)=>{if(hsh(i*3.3+.2)>.2+night*.3)return;const x=h.x0+.45,y=h.y0+.45,z=h.h+.22;if(!onS(x,y))return;
    out.push([(h.x0+h.x1+h.y0+h.y1)/2+.02,()=>{box(x-.15,y-.15,x+.15,y+.15,z,.42,{t:PAL.corD,l:PAL.cor,r:PAL.corD});smoke(x,y,z+.45,i)}])});
  // Tránsito de la ciudad: un auto y dos carros por las calles del borde, cada uno por su mano.
  if(!CITY){CITY=[{P:cityPath(1),kind:'auto',dir:1,v:2.6,o:0},{P:cityPath(0),kind:'carro',dir:-1,v:1.3,o:40},{P:cityPath(0),kind:'carro',dir:-1,v:1.3,o:100}].map(c=>({...c,s:0,load:'cem',full:true,wait:0,rt:0}))}
  for(const c of CITY){if(c.kind==='carro'&&(night>.6||S.acto===2))continue;const m=(T*c.v+c.o)%c.P.len;c.s=c.dir>0?m:c.P.len-m;vehicle(c,PAL,t0,out)}
  // Bandada: cada 30 s cruza el cielo de un lado al otro, de día.
  if(!calm&&night<.3){const cyc=T%30;if(cyc<10){const f=cyc/10,bx=-W*.1+f*W*1.2,by=H*(.22+hsh(Math.floor(T/30))*.12)-f*H*.06,b=Math.max(4,sc*.4);
    out.push([1e9,()=>{ctx.strokeStyle='rgba(40,34,30,.75)';ctx.lineWidth=Math.max(1,b*.28);ctx.beginPath();for(let i=0;i<9;i++){const r=i?Math.ceil(i/2):0,sd=i%2?1:-1,x=bx-r*b*2.2,y=by+sd*r*b*1.3+Math.sin(T*3+i)*b*.3,fl=Math.sin(T*14+i*1.7)*b*.6;ctx.moveTo(x-b,y-fl);ctx.quadraticCurveTo(x-b*.4,y-b*.2,x,y);ctx.quadraticCurveTo(x+b*.4,y-b*.2,x+b,y-fl)}ctx.stroke()}])}}}
// El perro de la obra: da vueltas por el obrador, cada tanto se sienta; si lo tocás, ladra y salta.
const DOG={rt:0},DOGP=[[12.6,-8.6],[14.4,-11.6],[17.2,-11],[17.6,-7.4],[15.6,-5.6],[13,-6.2]];
function dogAt(){const T=walkT/1000,cyc=Math.floor(T/14),loc=T%14,moving=loc<10,d=(cyc*10+Math.min(loc,10))*.8;
  const L=DOGP.map((q,i)=>Math.hypot(DOGP[(i+1)%6][0]-q[0],DOGP[(i+1)%6][1]-q[1])),tot=L.reduce((a,b)=>a+b,0);let r=d%tot,i=0;while(r>L[i]){r-=L[i];i++}
  const a=DOGP[i],b=DOGP[(i+1)%6],f=r/L[i];return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,dir:((b[0]-a[0])-(b[1]-a[1]))>=0?1:-1,moving}}
function dog(out){const g=dogAt();if(!onS(g.x,g.y))return;
  out.push([g.x+g.y+.1,()=>{let[sx,sy]=P(g.x,g.y,0);const u=Math.max(1.4,sc*.12),d=g.dir,run=g.moving&&!RM.matches&&S.sp>0;
    TAPS.push({x:sx,y:sy-u*1.5,r:u*3.4,k:'dog'});
    ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*2,u*.6,0,0,7);ctx.fill();
    const ra=(t0-DOG.rt)/700;if(DOG.rt&&ra>=0&&ra<1&&!RM.matches)sy-=Math.abs(Math.sin(ra*Math.PI*2))*u*2;
    const body='#8a6a45',dk='#5e4630',lg=run?Math.sin(t0/70)*u*.5:0,sit=!g.moving;
    ctx.strokeStyle=dk;ctx.lineWidth=Math.max(1,u*.4);ctx.beginPath();
    if(sit){ctx.moveTo(sx+d*u*.9,sy-u*1.2);ctx.lineTo(sx+d*u*1,sy);ctx.moveTo(sx+d*u*.4,sy-u*1.2);ctx.lineTo(sx+d*u*.5,sy)}
    else{[[1.2,lg],[.6,-lg],[-.6,lg],[-1.2,-lg]].forEach(([o,l])=>{ctx.moveTo(sx+d*u*o,sy-u*1);ctx.lineTo(sx+d*u*o+l,sy)})}ctx.stroke();
    ctx.fillStyle=body;ctx.save();ctx.translate(sx,sy-u*(sit?1.5:1.4));ctx.rotate(sit?-d*.45:0);ctx.beginPath();ctx.ellipse(0,0,u*1.7,u*.8,0,0,7);ctx.fill();ctx.restore();
    ctx.fillStyle='#efe6d4';ctx.beginPath();ctx.ellipse(sx+d*u*1,sy-u*(sit?1.9:1.2),u*.5,u*.45,0,0,7);ctx.fill();
    const hx=sx+d*u*1.9,hy=sy-u*(sit?2.9:2.2);ctx.fillStyle=body;ctx.beginPath();ctx.arc(hx,hy,u*.75,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(hx+d*u*.7,hy+u*.2,u*.5,u*.32,0,0,7);ctx.fill();
    ctx.fillStyle=dk;ctx.beginPath();ctx.ellipse(hx-d*u*.3,hy-u*.3,u*.25,u*.55,d*.4,0,7);ctx.fill();ctx.fillStyle='#1b1714';ctx.fillRect(hx+d*u*1.1-u*.15,hy+u*.05,u*.3,u*.25);
    const wag=RM.matches?0:Math.sin(t0/(run?90:160))*u*.7;ctx.strokeStyle=body;ctx.lineWidth=Math.max(1,u*.35);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx-d*u*1.5,sy-u*(sit?1.1:1.6));ctx.lineTo(sx-d*u*2.3+wag*.3,sy-u*(sit?1.5:2.5)+wag*.4);ctx.stroke();ctx.lineCap='butt'}])}
function encanto(p,out){
  for(const c of CELEB)celebDraw(c,out);
  dog(out);gente(out);vida(out);
  if(!CUR){CUR=[];const ord=[3,6,1,4,7,0,5,2];for(let k=0;k<16;k++){const j=ord[k>>1],f=hsh(k*4.13+.7)-.5,w=k%2;CUR.push(w?{x:-RR+1.05,y:-14+j*3.6+f*.8,k}:{x:-17.5+j*2+f*.5,y:-RR+1.05,k})}}
  const prog=OB.reduce((a,o)=>a+Math.min(1,(S.done[o.id]||0)/o.q),0)/OB.length,n=S.ph==='intro'?0:Math.round(3+prog*13);
  for(let k=0;k<Math.min(n,CUR.length);k++){const c=CUR[k];if(!onS(c.x,c.y))continue;out.push([c.x+c.y,()=>onlooker(c.x,c.y,c.k)]);
    const a=c.x<-RR+2?[c.x+.65,c.y-.75]:[c.x-.75,c.y+.65],b=c.x<-RR+2?[c.x+.65,c.y+.75]:[c.x+.75,c.y+.65];out.push([a[0]+a[1]+.6,()=>fenceSeg(a,b)])}}
// Mientras se planifica, las cuadrillas asignadas esperan quietas en su obra: así se ve el plan antes del lunes.
// Cada obrero entra en la lista de dibujo con su propia profundidad, para quedar delante o detrás de lo que corresponde.
function crew(id,t,out){
  const st=S.stat[id]||'',o=OBI[id];if(!S.a[id])return;
  if(S.ciclo&&S.fase==='plan'){if(isDone(o)||S.done[id]>=o.q-1e-6||!depsOk(o))return;t=null}
  else if(!/^Trabajando/.test(st))return;
  const n=Math.min(12,S.a[id]*2),pr=Math.min(1,S.done[id]/o.q);
  for(let k=0;k<n;k++){
    const r1=hsh(k+id.length*13),r2=hsh(k*3.1+id.charCodeAt(0)),r3=hsh(k*5.7+id.length);let x,y,z=0,key=null;
    if(SEG[id]){const sg=SEG[id][Math.floor(r1*SEG[id].length)];[x,y]=inQ(sg.q,r2,.2+.6*r3);z=segWood(sg,segProg(id,sg,pr));key=sg.key+.01}
    else if(id==='torre'){x=-13.3-r1*.6;y=-1.5+r2*3}
    else if(id==='acc'){const f=FAC[k%4];[x,y]=ovp((f.c-4+8*r1)*D2R,(OV.dep-.6)*r2)}
    else if(id==='campo'){x=-5.5+11*r1;y=-8+16*r2}
    else if(id==='cim'){const L=Object.values(SEG).flat(),sg=L[Math.floor(r1*L.length)];[x,y]=inQ(sg.q,r2,r3);z=.25}
    else{x=-10+20*r1;y=-12+24*r2}
    out.push([key??x+y+.05,()=>worker(x,y,z,k,t)]);
  }
}
// Cargadores: van y vienen entre el obrador y su obra, cargados a la ida. En la excavación empujan carretillas.
// Su reloj solo corre cuando corre el juego, así que se quedan quietos en pausa y mientras se planifica.
const DEPOTS=[...SHEDS.map(h=>[(h.x0+h.x1)/2+1.3,(h.y0+h.y1)/2]),...TIMBER.map(([x,y])=>[x+.7,y+1])];
const near=(x,y)=>DEPOTS.reduce((b,d)=>Math.hypot(d[0]-x,d[1]-y)<Math.hypot(b[0]-x,b[1]-y)?d:b);
let walkT=0;
function carriers(id,t,out){
  const st=S.stat[id]||'',o=OBI[id];if(!S.a[id]||!/^Trabajando/.test(st)||(S.ciclo&&S.fase!=='run'))return;
  const n=Math.min(4,S.a[id]),wood=S.done[id]<o.q&&(SEG[id]||id==='torre'||id==='acc');
  for(let k=0;k<n;k++){
    let A,B,load;
    if(id==='tierra'){const a=(k*97+13)%360*D2R;A=ovp(a,-4+hsh(k)*4);B=ovp(a,OV.dep+5.2);load='w'}
    else{let tx,ty;if(SEG[id]){const sg=SEG[id][Math.floor(hsh(k*7.1+id.length)*SEG[id].length)],m=(sg.q[2][0]+sg.q[3][0])/2,mm=(sg.q[2][1]+sg.q[3][1])/2,l=Math.hypot(m,mm);tx=m+m/l*1.2;ty=mm+mm/l*1.2}
      else if(id==='torre'){tx=-14;ty=1.6}else if(id==='acc'){const f=FAC[k%4];[tx,ty]=ovp(f.c*D2R,OV.dep+1.1)}else{const a=(k*131+40)%360*D2R;[tx,ty]=ovp(a,OV.dep+1.2)}
      B=[tx,ty];A=near(tx,ty);[A,B]=[B,A];load=wood?'p':'s'}
    // A es la obra y B el obrador: el viaje es ida y vuelta, con la carga en el tramo hacia la obra.
    const len=Math.hypot(B[0]-A[0],B[1]-A[1])||1,per=len*1.4,ph=((walkT/1000+hsh(k*3.3+id.length*5)*per)%per)/per,back=ph<.5,u=back?ph*2:2-ph*2;
    const x=A[0]+(B[0]-A[0])*u,y=A[1]+(B[1]-A[1])*u,dx=(B[0]-A[0])-(B[1]-A[1]),dir=(back?1:-1)*(dx>=0?1:-1);
    const lo=id==='tierra'?{load:'w',full:back,dir,st:walkT/110+k}:{load:back?null:load,dir,st:walkT/110+k};
    if(!onS(x,y))continue;out.push([x+y+.05,()=>worker(x,y,0,k+3,t,lo)]);
  }
}
// Transporte de carga (solo dibujo, valor de juego: no hay fuente de con qué se acarreaba en 1929).
// Camiones de la época y carros a caballo recorren los caminos según lo que pasa en la partida:
// cuando llega un pedido, entra desde la ciudad hasta la barraca; mientras hay obras trabajando, van carros de la barraca a la obra;
// mientras se excava, salen cargados de tierra hacia la ciudad. Usan el reloj de los cargadores, así que se quedan quietos en pausa.
const qpts=(a,c,b,n=10)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1],0]});
function mkPath(pts){const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,L,len:L[L.length-1]}}
let PATHS=null;
function paths(){if(PATHS)return PATHS;const g=ovp(GATE,OV.dep+1.2),m=ovp(GATE,-.4),acc=qpts([7.6,RR],[8.6,18.4],g);
  PATHS={
    // Pedido: entra por la calle del frente, baja por el ramal y para frente al portón de la barraca, da la vuelta por el
    // camino de la obra y sale por el otro acceso.
    del:mkPath([[-MH-3,YA(-MH-3),0],[7.6,YA(7.6),0],[7.6,25.8,0],[7.6,RR,0],[0,RR,0],[0,YA(0),0],[MH+3,YA(MH+3),0]]),
    sup:mkPath([[4.4,27.1,0],[7.6,27.1,0],...acc]),
    dirt:mkPath([[m[0],m[1],1],...acc.slice().reverse(),[7.6,YA(7.6),0],[MH+3,YA(MH+3),0]]),
    // Camión de los obreros: llega por el sendero del parque, entra al desvío, para en la parada de la Oficina y vuelve por donde vino.
    bus:mkPath([...qpts([MH+3,-21],[27,-14],[RR,-12]),[RR,-2.2,0],[19.7,-2.2,0],[19,-1.5,0],[19,STOP.y-.2,0],[19,3.7,0],[19.7,4.4,0],[RR,4.4,0],[RR,-12,0],...qpts([RR,-12],[27,-14],[MH+3,-21])])};
  {const B=PATHS.bus;let k=0;while(k<B.pts.length&&!(B.pts[k][0]===19&&Math.abs(B.pts[k][1]-(STOP.y-.2))<1e-6))k++;PATHS.busStop=B.L[k]}
  PATHS.delStop=PATHS.del.L[2];return PATHS}
function ptAt(P0,s){const{pts,L}=P0;s=Math.max(0,Math.min(P0.len,s));let i=1;while(i<pts.length-1&&L[i]<s)i++;const a=pts[i-1],b=pts[i],f=(s-L[i-1])/((L[i]-L[i-1])||1);
  return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,zf:a[2]+(b[2]-a[2])*f,dx:b[0]-a[0],dy:b[1]-a[1]}}
const FLEET=[];let fleetW=-1,fleetD=-1,prevStock=null;
function fleetUpdate(){
  const P0=paths();
  // Nueva partida o partida cargada: se vacía la flota sin inventar entregas.
  if(S.d<fleetD||fleetW<0||walkT<fleetW){FLEET.length=0;prevStock={...S.stock};fleetW=walkT;fleetD=S.d;return}
  const dt=Math.min(.5,(walkT-fleetW)/1000);fleetW=walkT;fleetD=S.d;
  // Entregas: cuando sube el depósito de un material, llegó un pedido.
  for(const k in S.stock){if(prevStock&&S.stock[k]>(prevStock[k]||0)+1e-6)FLEET.push({role:'del',P:P0.del,s:0,dir:1,wait:0,kind:k==='ari'?'carro':'camion',load:k,full:true,v:k==='ari'?1.8:3.2})}
  prevStock={...S.stock};
  const work=id=>S.a[id]>0&&/^Trabajando/.test(S.stat[id]||'');
  const want={bus:S.crews>0?Math.max(1,S.tur):0,sup:Math.min(3,OB.filter(o=>o.id!=='tierra'&&o.id!=='campo'&&work(o.id)).length),dirt:work('tierra')?Math.min(3,Math.ceil(S.a.tierra/2)):0};
  for(const role of['bus']){const mine=FLEET.filter(v=>v.role===role&&!v.retire);
    for(let k=mine.length;k<want.bus;k++)FLEET.push({role:'bus',P:P0.bus,s:0,dir:1,wait:k*6+1,kind:'camion',load:'gente',full:true,v:3,arr:-1e9});
    for(let k=want.bus;k<mine.length;k++)mine[k].retire=true}
  for(const role of['sup','dirt']){const mine=FLEET.filter(v=>v.role===role&&!v.retire);
    for(let k=mine.length;k<want[role];k++){const car=role==='sup'?(k%2?'camion':'carro'):(k%2?'carro':'camion');FLEET.push({role,P:P0[role],s:0,dir:1,wait:k*2.5,kind:car,load:role==='sup'?['cem','ari','hie'][k%3]:'tierra',full:true,v:car==='carro'?1.8:3})}
    for(let k=want[role];k<mine.length;k++)mine[k].retire=true}
  for(let i=FLEET.length-1;i>=0;i--){const v=FLEET[i];
    if(v.wait>0){v.wait-=dt;continue}
    const ns=v.s+v.dir*v.v*dt;
    if(v.role==='del'&&v.full&&v.s<P0.delStop&&ns>=P0.delStop){v.s=P0.delStop;v.full=false;v.wait=1.6;continue}
    if(v.role==='bus'){if(v.s<P0.busStop&&ns>=P0.busStop){v.s=P0.busStop;v.wait=3;v.arr=walkT;continue}
      v.s=ns;if(v.s>=v.P.len){if(v.retire){FLEET.splice(i,1);continue}v.s=0;v.wait=4+6/Math.max(1,S.tur)}continue}
    v.s=ns;
    if(v.s>=v.P.len){if(v.role==='del'){FLEET.splice(i,1);continue}v.s=v.P.len;v.dir=-1;v.wait=v.role==='dirt'?2:1.4;if(v.role==='sup')v.full=false;if(v.role==='dirt'){v.full=false;if(v.retire){FLEET.splice(i,1);continue}}}
    else if(v.s<=0&&v.dir<0){if(v.retire){FLEET.splice(i,1);continue}v.s=0;v.dir=1;v.wait=v.role==='dirt'?2.2:1.4;v.full=true}}
}
const LOADC=p=>({cem:p.sack,hie:'#5b5c61',ari:'#cdb88c',tierra:mix(p.dig,'#000000',.12)});
// Vehículos orientados: apuntan hacia donde van con cualquier ángulo. La dirección sale de la cuerda entre un punto
// un poco atrás y otro un poco adelante en el recorrido, así en las curvas giran de a poco. Las piezas se ordenan
// de atrás hacia adelante según hacia dónde mira el vehículo, y las ruedas van del lado que ve la cámara.
function vehicle(v,p,t,out){const q=ptAt(v.P,v.s),zp=gz(...ovp(GATE,-.4)),z=q.zf*zp+vhop(v);if(!onS(q.x,q.y))return;
  const A=ptAt(v.P,v.s-.9),B=ptAt(v.P,v.s+.9);let hx=(B.x-A.x)*v.dir,hy=(B.y-A.y)*v.dir,hn=Math.hypot(hx,hy);
  if(hn<1e-4){hx=q.dx*v.dir;hy=q.dy*v.dir;hn=Math.hypot(hx,hy)||1}hx/=hn;hy/=hn;
  const nx=-hy,ny=hx,sd=nx+ny>=0?1:-1,fw=hx+hy;
  out.push([q.x+q.y+.15,()=>{const W=.8,pt=(a,w)=>[q.x+hx*a+nx*w,q.y+hy*a+ny*w];
    const parts=[],add=(a0,a1,w0,w1,z0,h,c,after)=>parts.push({k:fw*(a0+a1)/2+(nx+ny)*(w0+w1)/2+z0*.01,a0,a1,w0,w1,z0,h,c,after});
    const flush=()=>{parts.sort((m,n)=>m.k-n.k);for(const m of parts){prism([pt(m.a0,m.w0),pt(m.a1,m.w0),pt(m.a1,m.w1),pt(m.a0,m.w1)],z+m.z0,z+m.z0+m.h,m.c);if(m.after)m.after()}parts.length=0};
    // Sombra: una elipse alargada en la dirección del vehículo, en pantalla.
    const c0=P(q.x,q.y,z),c1=P(q.x+hx,q.y+hy,z),ang=Math.atan2(c1[1]-c0[1],c1[0]-c0[0]),lf=Math.hypot(c1[0]-c0[0],c1[1]-c0[1])/sc;
    TAPS.push({x:c0[0],y:c0[1]-sc*.6,r:sc*1.5,k:'v',o:v});ctx.fillStyle='rgba(20,12,4,.22)';ctx.beginPath();ctx.ellipse(c0[0],c0[1],sc*(.55+.6*lf),sc*.42,ang,0,6.283);ctx.fill();
    const lc=LOADC(p)[v.load]||p.sack,LC={t:lc,l:mix(lc,'#000000',.15),r:mix(lc,'#000000',.28)},wd={t:p.wd,l:mix(p.wd,'#000000',.18),r:mix(p.wd,'#000000',.32)},dk={t:'#2c2a27',l:'#232120',r:'#1c1a19'};
    // Rueda: un círculo en el plano del costado que mira a la cámara, proyectado como elipse.
    const wheel=(a,r,spk)=>{const o=sd*(W/2+.03),cx=q.x+hx*a+nx*o,cy=q.y+hy*a+ny*o,cz=z+r,pts=[];for(let k=0;k<16;k++){const u=k/16*6.283,e=Math.cos(u)*r;pts.push(P(cx+hx*e,cy+hy*e,cz+Math.sin(u)*r))}
      ctx.fillStyle='#2a221c';ctx.beginPath();pts.forEach((g,k)=>k?ctx.lineTo(g[0],g[1]):ctx.moveTo(g[0],g[1]));ctx.closePath();ctx.fill();
      if(spk&&sc>=6){const c=P(cx,cy,cz);ctx.strokeStyle='#8a6a45';ctx.lineWidth=Math.max(1,sc*.05);ctx.beginPath();for(let k=0;k<8;k+=2){ctx.moveTo(c[0],c[1]);ctx.lineTo(pts[k*2][0],pts[k*2][1])}ctx.stroke()}};
    if(v.kind==='camion'){const cab={t:'#5f7558',l:'#4b5e45',r:'#3c4c38'};
      add(-1.05,1.1,-.28,.28,.18,.14,dk);
      add(-1.05,.2,-W/2,W/2,.32,.34,wd);
      if(v.load==='gente'){const sh=['#6f7f99','#9a6a4a','#5d6b55','#8a8f97'];for(let k=0;k<4;k++){const a=-.85+k*.26,o=k%2?-.16:.16,c=sh[k];
          add(a-.08,a+.08,o-.08,o+.08,.66,.3,{t:c,l:mix(c,'#000000',.15),r:mix(c,'#000000',.3)},()=>{const hp=P(...pt(a,o),z+1.08);ctx.fillStyle='#d9b48c';ctx.beginPath();ctx.arc(hp[0],hp[1],Math.max(1.2,sc*.1),0,6.283);ctx.fill();ctx.fillStyle='#3a2c20';ctx.beginPath();ctx.arc(hp[0],hp[1]-Math.max(.6,sc*.05),Math.max(1.2,sc*.1),Math.PI,0);ctx.fill()})}}
      else if(v.full)add(-.95,.1,-.34,.34,.66,.2,LC);
      add(.2,.68,-.38,.38,.32,.78,cab,()=>{const w=sd*.39,g=(a,zz)=>P(...pt(a,w),z+zz);poly([g(.3,.75),g(.58,.75),g(.58,1.02),g(.3,1.02)],'#1e2426')});
      add(.68,1.12,-.3,.3,.32,.4,cab);
      flush();wheel(-.7,.22,0);wheel(.85,.22,0);
      {const f=P(...pt(1.14,0),z+.55);halo(f[0],f[1],sc*.9,.5)}}
    else if(v.kind==='auto'){const bd={t:'#5a2f2c',l:'#4a2624',r:'#3a1d1c'},bk={t:'#1f1c1a',l:'#1a1816',r:'#151312'};
      add(-.95,1.0,-.3,.3,.16,.12,dk);add(-.85,.2,-.34,.34,.28,.32,bd);add(.2,.98,-.27,.27,.28,.24,bd);
      add(-.78,.18,-.32,.32,.6,.36,bd,()=>{const w=sd*.33,g=(a,zz)=>P(...pt(a,w),z+zz);poly([g(-.6,.66),g(.05,.66),g(.05,.9),g(-.6,.9)],'#1e2426')});add(-.84,.24,-.36,.36,.96,.06,bk);
      flush();wheel(-.58,.21,1);wheel(.7,.21,1);{const f=P(...pt(1.02,0),z+.42);halo(f[0],f[1],sc*.8,.5)}}
    else{const bob=RM.matches?0:Math.abs(Math.sin(walkT/160))*.05,stp=RM.matches?0:Math.sin(walkT/120)*.08,hc={t:'#80593a',l:'#6a482c',r:'#573a23'};
      const cart=()=>{add(-1,0,-W/2,W/2,.38,.3,wd);if(v.full)add(-.9,-.1,-.32,.32,.68,.22,LC);flush();wheel(-.5,.38,1)};
      const horse=()=>{const s0=P(...pt(0,0),z+.5),s1=P(...pt(.6,0),z+.62);ctx.strokeStyle='#4a3220';ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();ctx.moveTo(s0[0],s0[1]);ctx.lineTo(s1[0],s1[1]);ctx.stroke();
        ctx.strokeStyle='#3e2a1a';ctx.lineWidth=Math.max(1,sc*.08);for(const[a,o]of[[.5,stp],[1.05,-stp]]){const g0=P(...pt(a+o,0),z),g1=P(...pt(a,0),z+.48);ctx.beginPath();ctx.moveTo(g0[0],g0[1]);ctx.lineTo(g1[0],g1[1]);ctx.stroke()}
        add(.4,1.15,-.15,.15,.46+bob,.34,hc);add(1.05,1.28,-.1,.1,.66+bob,.34,hc);add(1.2,1.5,-.09,.09,.86+bob,.16,hc);flush()};
      // El caballo va adelante: si el carro viene hacia la cámara, el caballo queda más cerca y se dibuja después.
      if(fw>=0){cart();horse()}else{horse();cart()}}}])}
// En la parada: los del turno nuevo bajan y caminan hasta la obra; los del turno que termina llegan a la parada antes de que pare el camión.
const STOPP=[STOP.x+.3,STOP.y-.6],shiftTg=k=>[13.6-hsh(k*2.7)*1.6,-3+k*1.2];
function shiftWalkers(t,out){const P0=paths();for(const v of FLEET){if(v.role!=='bus')continue;
  const after=(walkT-v.arr)/1000,ahead=v.s<P0.busStop?(P0.busStop-v.s)/v.v+Math.max(0,v.wait):1e9;
  for(let k=0;k<5;k++){let f=-1,from,to;
    if(after>=0&&after<7){f=Math.min(1,Math.max(0,(after-.4-k*.25)/5));from=STOPP;to=shiftTg(k)}
    else if(ahead<6){f=Math.min(1,Math.max(0,1-(ahead-.3-k*.2)/5));from=shiftTg(k+5);to=STOPP}
    if(f<0||f>=1&&to===STOPP)continue;const x=from[0]+(to[0]-from[0])*f,y=from[1]+(to[1]-from[1])*f,dx=(to[0]-from[0])-(to[1]-from[1]);if(!onS(x,y))continue;
    out.push([x+y+.05,()=>worker(x,y,0,k+20,t,{load:null,dir:dx>=0?1:-1,st:f<1?walkT/110+k:0})])}}}
function fleet(p,t,out){for(const v of FLEET)vehicle(v,p,t,out);shiftWalkers(t,out)}
// Polvo donde se excava o se hacen los cimientos: nubecitas que suben y se desvanecen.
function dust(t,out){
  if(RM.matches||LITE)return;const ids=['tierra','cim'].filter(id=>S.a[id]&&/^Trabajando/.test(S.stat[id]||'')&&!(S.ciclo&&S.fase!=='run'));if(!ids.length)return;
  for(let k=0;k<8;k++){const id=ids[k%ids.length],a=hsh(k*5.3)*6.283,[x,y]=id==='tierra'?ovp(a,-3+hsh(k*2.1)*5):ovp(a,OV.dep*hsh(k*1.7));
    out.push([x+y+.2,()=>{const ph=(t/2400+hsh(k*9.1))%1,[sx,sy]=P(x+ph*.8,y-ph*.8,ph*2.2+gz(x,y)),r=sc*(.35+ph*.9);ctx.fillStyle=`rgba(${PAL.dust},${(1-ph)*.5})`;ctx.beginPath();ctx.arc(sx,sy,r,0,7);ctx.fill()}])}
}
// Árbol común (copa redonda) o eucalipto (v=1: tronco alto y copa alargada). k es el tamaño.
function tree(x,y,k=1,v=0){if(!onS(x,y))return;const [sx,sy]=P(x,y,0),u=sc*k,r=u*1.1,th=v?2.4:1.4,cy=sy-u*(v?3.1:2),sw=LITE||RM.matches?0:Math.sin(t0/950+x*.9+y*.43)*u*(v?.1:.07),cx=sx+sw;ctx.fillStyle=PAL.tk;ctx.fillRect(sx-u*.12,sy-u*th,u*.24,u*th);ctx.fillStyle=PAL.tr;ctx.beginPath();if(v)ctx.ellipse(cx,cy,r*.7,r*1.3,sw/(u*8),0,7);else ctx.arc(cx,cy,r,0,7);ctx.fill();ctx.fillStyle=PAL.tr2;ctx.beginPath();ctx.arc(cx-r*.3+sw*.3,cy-u*(v?.5:.3),r*.55,0,7);ctx.fill()}
// Casa baja de azotea con pretil y ventanas; de noche (tema oscuro) algunas tienen luz.
// Acto 2: el barrio de hoy tiene casas y edificios más altos (de dos a cuatro pisos). Valor de juego.
const hh2=(h,k)=>S.acto===2&&S.ph!=='intro'?h.h2||(h.h2=h.h*(1.3+hsh(k)*1.6)):h.h;
function house(h){
  if(!onS((h.x0+h.x1)/2,(h.y0+h.y1)/2))return;const p=PAL;if(h.a!=null)ctx.globalAlpha=h.a;h={...h,h:hh2(h,h.x0*3.1+h.y0*1.7)};
  box(h.x0,h.y0,h.x1,h.y1,0,h.h,{t:p.rf,l:p.hw[h.c],r:p.hwD[h.c]});
  box(h.x0-.1,h.y0-.1,h.x1+.1,h.y1+.1,h.h,.22,{t:p.rf,l:p.cor,r:p.corD});
  if(h.nw){ctx.globalAlpha=1;return}
  ctx.fillStyle=h.k>.55&&LUZ.l>0?mix(p.win,LIT,LUZ.l):p.win;const z0=h.h*.38,z1=h.h*.7;
  for(let i=0,n=Math.max(1,Math.floor((h.y1-h.y0)/1.1));i<n;i++){const c=h.y0+(h.y1-h.y0)*(i+.5)/n;poly([P(h.x1,c-.22,z0),P(h.x1,c+.22,z0),P(h.x1,c+.22,z1),P(h.x1,c-.22,z1)],ctx.fillStyle)}
  for(let i=0,n=Math.max(1,Math.floor((h.x1-h.x0)/1.1));i<n;i++){const c=h.x0+(h.x1-h.x0)*(i+.5)/n;poly([P(c-.22,h.y1,z0),P(c+.22,h.y1,z0),P(c+.22,h.y1,z1),P(c-.22,h.y1,z1)],ctx.fillStyle)}
  // De noche, las casas con luz echan un resplandor suave por las ventanas.
  if(LUZ.l>0&&h.k>.55&&sc>=8){const a=P(h.x1,(h.y0+h.y1)/2,h.h*.5),b=P((h.x0+h.x1)/2,h.y1,h.h*.5);halo(a[0],a[1],sc*1.5,.55*(h.a??1));halo(b[0],b[1],sc*1.5,.55*(h.a??1))}
}
/* Casa con cualquier forma de planta: h.q son las cuatro esquinas [x,y] (sirve para casas giradas y para
   terrenos que no son rectángulos). Mismo estilo que house(): paredes, cornisa, ventanas en las caras que
   miran a la cámara y, de noche, luz en algunas. Se ordena por el centro de la planta (x+y). */
function qCenter(q){return[(q[0][0]+q[1][0]+q[2][0]+q[3][0])/4,(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4]}
function houseQ(h0){
  const[cx,cy]=h0.c0||(h0.c0=qCenter(h0.q));if(!onS(cx,cy))return;const p=PAL;if(h0.a!=null)ctx.globalAlpha=h0.a;const h=S.acto===2?{...h0,h:hh2(h0,cx*3.1+cy*1.7)}:h0;
  prism(h.q,0,h.h,{t:p.rf,l:p.hw[h.c],r:p.hwD[h.c]});
  const g=h0.qc||(h0.qc=h.q.map(([x,y])=>{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)||1;return[x+dx/d*.13,y+dy/d*.13]}));
  prism(g,h.h,h.h+.22,{t:p.rf,l:p.cor,r:p.corD});
  if(h.nw){ctx.globalAlpha=1;return}
  let ar=0;for(let i=0;i<4;i++){const a=h.q[i],b=h.q[(i+1)%4];ar+=a[0]*b[1]-b[0]*a[1]}const sg=ar>0?1:-1;
  const lit=h.k>.55&&LUZ.l>0,wc=lit?mix(p.win,LIT,LUZ.l):p.win,z0=h.h*.38,z1=h.h*.7;
  for(let i=0;i<4;i++){const a=h.q[i],b=h.q[(i+1)%4],ex=b[0]-a[0],ey=b[1]-a[1],L=Math.hypot(ex,ey),nx=ey*sg/L,ny=-ex*sg/L;if(nx+ny<=.05||L<.7)continue;
    const n=Math.max(1,Math.floor(L/1.1)),ux=ex/L,uy=ey/L,o=.02;
    for(let k=0;k<n;k++){const m=(k+.5)/n*L,x=a[0]+ux*m+nx*o,y=a[1]+uy*m+ny*o;poly([P(x-ux*.22,y-uy*.22,z0),P(x+ux*.22,y+uy*.22,z0),P(x+ux*.22,y+uy*.22,z1),P(x-ux*.22,y-uy*.22,z1)],wc)}
    if(lit&&sc>=8){const m=P(a[0]+ex/2+nx*.1,a[1]+ey/2+ny*.1,h.h*.5);halo(m[0],m[1],sc*1.5,.55*(h.a??1))}}
  ctx.globalAlpha=1;
}
// Galpón de obra: paredes blancas, techo de chapa y una puerta oscura.
function shed(h){
  if(!onS((h.x0+h.x1)/2,(h.y0+h.y1)/2))return;const p=PAL;
  box(h.x0,h.y0,h.x1,h.y1,0,h.h,{t:p.shr,l:p.shw,r:mix(p.shw,'#000000',.2)});
  const c=(h.y0+h.y1)/2;poly([P(h.x1,c-.3,0),P(h.x1,c+.3,0),P(h.x1,c+.3,h.h*.7),P(h.x1,c-.3,h.h*.7)],p.win);
  // De noche, un farol encendido sobre la puerta.
  if(LUZ.l>0){const l=P(h.x1+.05,c+.45,h.h*.85);ctx.globalAlpha=LUZ.l;ctx.fillStyle=LIT;ctx.fillRect(l[0]-sc*.08,l[1]-sc*.12,sc*.16,sc*.2);ctx.globalAlpha=1;halo(l[0],l[1],sc*1.6,.9)}
}
// Oficina de obra: casilla de madera de dos aguas en el obrador, del lado de la América, con un cartel siempre visible.
// Al tocarla se abre la gestión de la obra. Su lugar y su forma son valores de juego.
const OFI={x0:15.3,y0:-2.6,x1:17.9,y1:.9,h:1.5};
let ofiOpen=false,ofiAl=false;export function setOfi(on){ofiOpen=on}
// Aviso sobre la oficina (cuadrillas sin obra o material por agotarse): lo decide la interfaz.
export function setOfiAlert(on){ofiAl=on}
// Dónde quedó, en pantalla, la etiqueta de la obra elegida: la ficha chica se ancla ahí.
export const ANC={id:null,x:0,y:0};
// Capa de la saga: las fotos de Erre tiradas en el mapa. Una tarjeta sepia en el suelo con un brillo lila
// (quieto si se pidió reducir el movimiento). Aparecen cuando llega el sobre y desaparecen al encontrarlas.
function fotos(t){
  if(!S.erre||S.ph==='intro')return;
  FOTOS.forEach((f,i)=>{if(S.fotos.includes(i))return;const{x,y}=f;
    const c=[P(x-.55,y-.4,.03),P(x+.55,y-.4,.03),P(x+.55,y+.4,.03),P(x-.55,y+.4,.03)],[cx,cy]=P(x,y,0);
    if(cx<-60||cx>W+60||cy<-60||cy>H+60)return;
    const pu=RM.matches?.6:.5+.5*Math.sin(t/450+i*2),r=Math.max(10,sc*1.1)*(1+(RM.matches?0:.25*pu));
    ctx.strokeStyle=`rgba(${PAL.dark?'195,163,245':'93,63,143'},${.35+.45*pu})`;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy,r,r*.55,0,0,7);ctx.stroke();
    poly(c,'#efe2c4','#3b2c20',1);
    const k=[P(x-.42,y-.28,.04),P(x+.42,y-.28,.04),P(x+.42,y+.28,.04),P(x-.42,y+.28,.04)];poly(k,'#8a6a45');
    HP.push(['foto'+i,[P(x-1.2,y-1.2,0),P(x+1.2,y-1.2,0),P(x+1.2,y+1.2,0),P(x-1.2,y+1.2,0)]]);});
}
// El arco del primer gol, guardado al lado de la oficina si se lo salvó (capa de la saga).
function arcoGuardado(){const x=16.6,y0=1.8,y1=4.4,h=.85,a=P(x,y0,0),b=P(x,y0,h),c=P(x,y1,h),d=P(x,y1,0);
  ctx.strokeStyle=PAL.dark?'#f1e6d0':'#fbf6ea';ctx.lineWidth=Math.max(2,sc*.12);ctx.lineCap='square';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.stroke();ctx.lineCap='butt';
  ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;ctx.beginPath();const e=P(x+.6,y0,0),g=P(x+.6,y1,0);ctx.moveTo(b[0],b[1]);ctx.lineTo(e[0],e[1]);ctx.moveTo(c[0],c[1]);ctx.lineTo(g[0],g[1]);ctx.moveTo(e[0],e[1]);ctx.lineTo(g[0],g[1]);ctx.stroke()}
function office(){
  const p=PAL,o=OFI,wd={t:p.wd,l:mix(p.wd,'#000000',.12),r:mix(p.wd,'#000000',.3),k:'w'};
  box(o.x0,o.y0,o.x1,o.y1,0,o.h,wd,'ofi');
  const cy=(o.y0+o.y1)/2,rz=o.h+.9,rf=p.dark?'#5a3b25':'#7c5434';
  const R1=[P(o.x1+.15,o.y0-.15,o.h),P(o.x1+.15,o.y1+.15,o.h),P((o.x0+o.x1)/2,o.y1+.15,rz),P((o.x0+o.x1)/2,o.y0-.15,rz)];
  const G=[P(o.x0-.15,o.y1+.15,o.h),P(o.x1+.15,o.y1+.15,o.h),P((o.x0+o.x1)/2,o.y1+.15,rz)];
  poly(G,wd.l);poly(R1,rf,ofiOpen||hl==='ofi'?PAL.sel:null,2);HP.push(['ofi',R1],['ofi',G]);
  poly([P(o.x1,cy-.35,0),P(o.x1,cy+.35,0),P(o.x1,cy+.35,o.h*.72),P(o.x1,cy-.35,o.h*.72)],p.win);
  for(const y of [o.y0+.5,o.y1-.5]){poly([P(o.x1,y-.25,.6),P(o.x1,y+.25,.6),P(o.x1,y+.25,1.1),P(o.x1,y-.25,1.1)],mix('#3b2c20',LIT,LUZ.l));const g=P(o.x1,y,.85);halo(g[0],g[1],sc*1.3,.7)}
  grow('ofi',[...R1,...G,P(o.x0,o.y0,0),P(o.x1,o.y1,0)]);
}
// Pila de bolsas de portland en escalones: más capas cuanto más cemento hay en depósito.
function bags(x,y,q,k){if(q<50)return;const n=Math.min(5,Math.ceil(q/3000)),bag={t:'#ddd5c4',l:'#c2b9a6',r:'#a59c89'};
  for(let i=0;i<n;i++){const w=(.55-i*.08)*k,d=(.32-i*.04)*k;box(x-w,y-d,x+w,y+d,i*.2*k,.2*k,bag)}}
function barraca(){
  const p=PAL,b=BAR,mx=(b.x0+b.x1)/2,on=barOpen||hl==='bar';
  if(!onS(mx,b.y1))return;
  // Patio de tierra apisonada, con alambrado bajo y portón abierto hacia el camino.
  const pat=[[b.x0-.2,b.y1],[b.lx1,b.y1],[b.lx1,b.py],[b.x0-.2,b.py]];flat(pat,mix(p.rd,'#000000',.06),'bar');
  // Local: paredes revocadas, cornisa y techo de chapa.
  const wall={t:p.rf,l:p.hw[1],r:p.hwD[1]};box(b.x0,b.y0,b.x1,b.y1,0,b.h,wall,'bar');
  box(b.x0-.1,b.y0-.1,b.x1+.1,b.y1+.1,b.h,.2,{t:p.rf,l:p.cor,r:p.corD});
  // Frontis escalonado sobre la fachada, como los comercios de la época.
  const zf=b.h+.2,F=[P(b.x0,b.y1+.1,zf),P(b.x1,b.y1+.1,zf),P(b.x1,b.y1+.1,zf+.3),P(mx+1.1,b.y1+.1,zf+.3),P(mx+1.1,b.y1+.1,zf+.55),P(mx+.5,b.y1+.1,zf+.55),P(mx+.5,b.y1+.1,zf+.8),P(mx-.5,b.y1+.1,zf+.8),P(mx-.5,b.y1+.1,zf+.55),P(mx-1.1,b.y1+.1,zf+.55),P(mx-1.1,b.y1+.1,zf+.3),P(b.x0,b.y1+.1,zf+.3)];
  poly(F,p.hw[1],on?PAL.sel:p.corD,on?2:1);HP.push(['bar',F]);
  // Portón ancho y dos ventanas a cada lado; de noche, la luz de adentro.
  const fy=b.y1+.005,door=[P(mx-.55,fy,0),P(mx+.55,fy,0),P(mx+.55,fy,1.35),P(mx-.55,fy,1.35)];poly(door,p.dark?'#2a1d12':'#4a3524');
  for(const x of[b.x0+.6,b.x1-.6]){poly([P(x-.3,fy,.7),P(x+.3,fy,.7),P(x+.3,fy,1.3),P(x-.3,fy,1.3)],mix(p.win,LIT,LUZ.l));const g=P(x,fy,1);halo(g[0],g[1],sc*1.2,.6)}
  for(const y of[b.y0+.45,b.y1-.45])poly([P(b.x1,y-.22,.75),P(b.x1,y+.22,.75),P(b.x1,y+.22,1.25),P(b.x1,y-.22,1.25)],mix(p.win,LIT,LUZ.l));
  // Acopio: ladrillos, bolsas de portland, un montón de arena y tablones.
  // Las pilas siguen el depósito de la partida: bolsas de portland, barras de hierro y arena crecen con cada entrega y bajan al usarse.
  const brick={t:'#b8613d',l:'#97482a',r:'#7c3a22'};box(b.x0+.2,b.y1+.5,b.x0+1.1,b.y1+1.1,0,.5,brick);
  const st=S.stock||{},fh=Math.min(1,(st.hie||0)/150);if((st.hie||0)>.5){const ir={t:'#6a6c72',l:'#55575c',r:'#45464b'};box(b.x0+1.3,b.y1+.55,b.x0+2.3,b.y1+1.05,0,.06+.3*fh,ir)}
  bags(b.x0+3.1,b.y1+.75,st.cem||0,1);
  if((st.ari||0)>5){const fa=Math.min(1,st.ari/2000);heap(b.x1+.25,b.y1+.95,.35+.45*fa,.25+.5*fa,'#c9a46a')}
  timber(b.x0+.4,b.y1+1.25);
  // Alambrado: postes bajos al borde del patio, con el portón abierto en el medio.
  ctx.strokeStyle=p.fen||'#6b5a44';ctx.lineWidth=1;ctx.beginPath();
  for(const[x0,x1]of[[b.x0-.2,mx-.9],[mx+.9,b.lx1]]){const a=P(x0,b.py,.35),c=P(x1,b.py,.35);ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);for(let x=x0;x<=x1+.01;x+=.7){const u=P(x,b.py,0),v=P(x,b.py,.45);ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])}}
  {const a=P(b.lx1,b.y1,.35),c=P(b.lx1,b.py,.35);ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1])}
  ctx.stroke();
}
// Cartel de la barraca: la misma placa que la oficina, con un ícono de ladrillos.
function barSign(){
  if(S.acto===2)return;
  const b=BAR,on=barOpen;ctx.font=`700 ${Math.max(11,Math.min(13,sc*.7))}px "Josefin Sans",sans-serif`;if('letterSpacing' in ctx)ctx.letterSpacing='1px';
  const txt='BARRACA',w=ctx.measureText(txt).width+34,h=26;let[sx,sy]=P((b.x0+b.x1)/2,b.y1,b.h+1.5);sy-=h/2+6;
  if(sx<-w||sx>W+w||sy<-h||sy>H+h){if('letterSpacing' in ctx)ctx.letterSpacing='0px';return}
  ctx.fillStyle=on?PAL.sel:PAL.lb;ctx.fillRect(sx-w/2,sy-h/2,w,h);ctx.strokeStyle=on?'#1c1305':PAL.lr;ctx.lineWidth=1;ctx.strokeRect(sx-w/2+2.5,sy-h/2+2.5,w-5,h-5);
  ctx.fillStyle=on?'#1c1305':PAL.li;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,sx+7,sy+1);
  // ícono: tres ladrillos trabados
  const ix=sx-w/2+13;ctx.strokeStyle=on?'#1c1305':PAL.li;ctx.strokeRect(ix-6,sy-4.5,6,4);ctx.strokeRect(ix,sy-4.5,6,4);ctx.strokeRect(ix-3,sy+.5,6,4);
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  if(barAl&&!on){const bx=sx-w/2,by=sy-h/2;ctx.fillStyle=PAL.warn;ctx.beginPath();ctx.arc(bx,by,10,0,7);ctx.fill();ctx.strokeStyle='#1c1305';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#1c1305';ctx.font='800 13px Mulish,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',bx,by+1)}
  LB.push(['bar',sx-w/2,sy-h/2,sx+w/2,sy+h/2]);
}
/* ---------- Ciclo de luz: amanecer, día, atardecer y noche ----------
   Un día de juego dura de 1 a 3 segundos: atar la luz a esa hora haría parpadear la pantalla.
   Por eso el ciclo tiene su propio reloj, de 60 s de juego corriendo (no depende de la velocidad),
   y se detiene en pausa, al planificar y con un aviso abierto. Arranca a media mañana. */
const LUZ={t:60000*.08,P:60000,n:0,g:0,l:0},LIT='#f0c470',GLQ=[];
const sstep=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
function luzUpd(){const f=(LUZ.t%LUZ.P)/LUZ.P;
  // De 0 a .55 día; .55-.64 atardecer; .64-.9 noche; .9-1 amanecer.
  LUZ.n=S.ph==='play'?sstep(.56,.66,f)*(1-sstep(.9,.98,f)):0;
  LUZ.l=sstep(.2,.65,LUZ.n);
  LUZ.g=S.ph==='play'?Math.max(sstep(.5,.58,f)*(1-sstep(.6,.67,f)),sstep(.88,.94,f)*(1-sstep(.95,1,f))*.8):0}
export function luzNow(){return{noche:LUZ.n,dorado:LUZ.g}}
// Las luces (ventanas, faroles, braseros, reflectores) se juntan en GLQ y se estampan después de oscurecer,
// así brillan sobre la noche en lugar de oscurecerse con ella.
function luzDraw(){if(LUZ.n>.005||LUZ.g>.005){ctx.save();ctx.globalCompositeOperation='multiply';
  if(LUZ.g>.005){ctx.fillStyle=`rgba(255,168,96,${.42*LUZ.g})`;ctx.fillRect(0,0,W,H)}
  if(LUZ.n>.005){ctx.fillStyle=`rgba(52,44,104,${.66*LUZ.n})`;ctx.fillRect(0,0,W,H)}
  ctx.restore()}
  if(GLQ.length){ctx.save();ctx.globalCompositeOperation='screen';for(const g of GLQ)haloNow(...g);ctx.restore();GLQ.length=0}}
// Halo de luz: un degradé redondo hecho una sola vez por tema y estampado donde haga falta. Solo de noche (tema oscuro).
let GLW=null,glwK='';
function halo(x,y,r,a=1){if(LUZ.l<=0||r<1)return;GLQ.push([x,y,r,a*LUZ.l])}
function haloNow(x,y,r,a){const k=PAL.glow;if(glwK!==k){glwK=k;GLW=document.createElement('canvas');GLW.width=GLW.height=64;const g=GLW.getContext('2d'),rg=g.createRadialGradient(32,32,0,32,32,32);rg.addColorStop(0,`rgba(${k},.75)`);rg.addColorStop(.4,`rgba(${k},.25)`);rg.addColorStop(1,`rgba(${k},0)`);g.fillStyle=rg;g.fillRect(0,0,64,64)}
  ctx.globalAlpha=a;ctx.drawImage(GLW,x-r,y-r*.7,r*2,r*1.4);ctx.globalAlpha=1}
// Braseros del obrador: un tacho con fuego y su humo, que se va con el viento. El humo se queda quieto si se pidió menos movimiento.
const BRAS=[[10.2,-19.4],[-19.5,8.6]];
function brasero(x,y){
  if(!onS(x,y))return;const p=PAL;box(x-.25,y-.25,x+.25,y+.25,0,.55,{t:'#2a221c',l:'#3a3029',r:'#2a221c'});
  const f=P(x,y,.6);ctx.fillStyle=`rgba(${p.glow},.9)`;ctx.beginPath();ctx.ellipse(f[0],f[1],sc*.18,sc*.09,0,0,7);ctx.fill();halo(f[0],f[1],sc*1.8,.8+(RM.matches?0:Math.sin(t0/120+x)*.15));
  if(RM.matches||LITE||S.ph==='intro')return;
  for(let k=0;k<6;k++){const ph=(t0/3400+k/6+x*.01)%1,q=P(x+ph*1.8,y-ph*.6,.7+ph*3.6),r=sc*(.26+ph*.95);ctx.fillStyle=`rgba(${p.smoke},${(1-ph)*.6})`;ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.fill()}
}
// Cartel de la oficina: placa Art Deco con letra dorada, como las etiquetas de las obras pero fija.
function ofiSign(){
  if(S.acto===2)return;
  const o=OFI,on=ofiOpen;ctx.font=`700 ${Math.max(11,Math.min(13,sc*.7))}px "Josefin Sans",sans-serif`;if('letterSpacing' in ctx)ctx.letterSpacing='1px';
  const txt='OFICINA DE OBRA',w=ctx.measureText(txt).width+34,h=26;let[sx,sy]=P((o.x0+o.x1)/2,(o.y0+o.y1)/2,o.h+1.2);sy-=h/2+6;
  if(sx<-w||sx>W+w||sy<-h||sy>H+h){if('letterSpacing' in ctx)ctx.letterSpacing='0px';return}
  ctx.fillStyle=on?PAL.sel:PAL.lb;ctx.fillRect(sx-w/2,sy-h/2,w,h);ctx.strokeStyle=on?'#1c1305':PAL.lr;ctx.lineWidth=1;ctx.strokeRect(sx-w/2+2.5,sy-h/2+2.5,w-5,h-5);
  ctx.fillStyle=on?'#1c1305':PAL.li;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,sx+7,sy+1);
  // ícono: un plano enrollado (rombo con línea)
  const ix=sx-w/2+13;ctx.beginPath();ctx.moveTo(ix,sy-5);ctx.lineTo(ix+5,sy);ctx.lineTo(ix,sy+5);ctx.lineTo(ix-5,sy);ctx.closePath();ctx.stroke();
  ctx.strokeStyle=on?'#1c1305':PAL.li;ctx.stroke();
  if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  if(ofiAl&&!on){const bx=sx-w/2,by=sy-h/2;ctx.fillStyle=PAL.warn;ctx.beginPath();ctx.arc(bx,by,10,0,7);ctx.fill();ctx.strokeStyle='#1c1305';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#1c1305';ctx.font='800 13px Mulish,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',bx,by+1)}
  LB.push(['ofi',sx-w/2,sy-h/2,sx+w/2,sy+h/2]);
}
// Pila de tablones y tirantes.
function timber(x,y){if(!onS(x,y))return;const c={t:PAL.wd,l:mix(PAL.wd,'#000000',.15),r:mix(PAL.wd,'#000000',.3),k:'w'};box(x,y,x+1.4,y+.7,0,.3,c);box(x+.15,y+.08,x+1.25,y+.62,.3,.25,c)}
// Grúa de celosía: torre fina con zigzag y una pluma inclinada.
function derrick(x,y){
  if(!onS(x,y))return;const h=7.5,a=P(x-.3,y,0),b=P(x+.3,y,0),c=P(x-.12,y,h),d=P(x+.12,y,h);
  ctx.strokeStyle=PAL.post;ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.moveTo(b[0],b[1]);ctx.lineTo(d[0],d[1]);
  for(let i=0;i<10;i++){const z0=h*i/10,z1=h*(i+1)/10,w0=.3-.18*i/10,w1=.3-.18*(i+1)/10,s=P(x+(i%2?w0:-w0),y,z0),e=P(x+(i%2?-w1:w1),y,z1);ctx.moveTo(s[0],s[1]);ctx.lineTo(e[0],e[1])}
  const t=P(x,y,h*.85),e=P(x-3.6,y+.6,h*.55);ctx.moveTo(t[0],t[1]);ctx.lineTo(e[0],e[1]);const top=P(x,y,h+.6);ctx.moveTo(d[0],d[1]);ctx.lineTo(top[0],top[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();
}
// Chivas del Campo Chivero (ESPN; novela "1930: El origen"): pastan en el terreno y se van a medida que avanza la excavación.
const goatC=['#ece6d6','#b8986e','#5c4a38'];
function goat(x,y,k,t){
  if(!onS(x,y))return;const[sx,sy]=P(x,y,0),u=Math.max(1.8,sc*.17),hd=RM.matches?0:Math.sin(t/700+k*2.3)*u*.5,dir=k%2?1:-1;
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.8,u*.55,0,0,7);ctx.fill();
  ctx.fillStyle='#3a2f25';for(const o of[-1,-.4,.4,1])ctx.fillRect(sx+o*u*1.1,sy-u*1.5,u*.28,u*1.5);
  ctx.fillStyle=goatC[k%3];ctx.beginPath();ctx.ellipse(sx,sy-u*2,u*1.6,u*.85,0,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(sx+dir*u*1.7,sy-u*2.3+hd,u*.6,u*.42,0,0,7);ctx.fill();
}
// Público de domingo mirando la obra: traje oscuro y sombrero (la novela cuenta que la gente iba a alentar a los obreros).
const coat=['#3a332c','#8a7a62','#d8ceb8','#5a4a3a','#6b5f52'];
function person(x,y,k){
  if(!onS(x,y))return;const[sx,sy]=P(x,y,0),u=Math.max(1.8,sc*.14);
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.3,u*.5,0,0,7);ctx.fill();
  ctx.fillStyle=coat[k%5];ctx.fillRect(sx-u*.9,sy-u*4.4,u*1.8,u*4.4);
  ctx.fillStyle='#d6a882';ctx.beginPath();ctx.arc(sx,sy-u*5.1,u*.75,0,7);ctx.fill();
  ctx.fillStyle=k%3?'#2a231d':'#cdbb94';ctx.fillRect(sx-u*1.25,sy-u*5.75,u*2.5,u*.3);ctx.fillRect(sx-u*.7,sy-u*6.4,u*1.4,u*.7);
}
// Parada del transporte de los obreros: poste con cartel redondo y un banco de tablas.
function stopSign(p){const{x,y}=STOP,a=P(x,y,0),b=P(x,y,2.1);ctx.strokeStyle=PAL.post;ctx.lineWidth=Math.max(1.2,sc*.1);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  const r=Math.max(2.5,sc*.32);ctx.fillStyle='#c9a24a';ctx.strokeStyle=PAL.post;ctx.lineWidth=1;ctx.beginPath();ctx.arc(b[0],b[1]-r*.6,r,0,6.283);ctx.fill();ctx.stroke();
  box(x-.15,y+.25,x+.15,y+1.15,0,.35,{t:p.wd,l:mix(p.wd,'#000000',.2),r:mix(p.wd,'#000000',.35)})}
function lamp(x,y,on){on=on&&LUZ.l>0;const a=P(x,y,0),b=P(x,y,6.5);ctx.strokeStyle=PAL.post;ctx.lineWidth=Math.max(1.5,sc*.15);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle=PAL.post;ctx.fillRect(b[0]-sc*.5,b[1]-sc*.3,sc,sc*.5);
  if(on){const g=ctx.createRadialGradient(b[0],b[1],0,b[0],b[1],sc*3);g.addColorStop(0,`rgba(${PAL.glow},${.85*LUZ.l})`);g.addColorStop(1,`rgba(${PAL.glow},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(b[0],b[1],sc*3,0,7);ctx.fill();{const f=P(x,y,0);halo(f[0],f[1],sc*5,.6);halo(b[0],b[1],sc*2.4,.9)}}}
function label(id,x,y,z,t){
  // Etiqueta Art Deco: placa oscura con filete dorado y letra espaciada en mayúsculas.
  const o=OBI[id],on=S.sel===id;ctx.font=`700 ${Math.max(11,Math.min(13,sc*.7))}px "Josefin Sans",sans-serif`;if('letterSpacing' in ctx)ctx.letterSpacing='1px';
  const txt=(S.acto===2?(LB2[id]!=null?`${o.sh} · obra ${LB2[id]}%`:o.sh):`${o.sh} ${Math.floor(pct(o)*100)}%`).toUpperCase(),w=ctx.measureText(txt).width+20,h=24;let[sx,sy]=P(x,y,z);sy-=h/2+4;
  sx=Math.max(w/2+4,Math.min(W-w/2-4,sx));
  ctx.fillStyle=on?PAL.sel:PAL.lb;ctx.fillRect(sx-w/2,sy-h/2,w,h);
  ctx.strokeStyle=on?'#1c1305':PAL.lr;ctx.lineWidth=1;ctx.strokeRect(sx-w/2+2.5,sy-h/2+2.5,w-5,h-5);
  ctx.fillStyle=on?'#1c1305':PAL.li;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,sx,sy+1.5);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  if(on){ANC.id=id;ANC.x=sx;ANC.y=sy-h/2}
  LB.push([id,sx-w/2,sy-h/2,sx+w/2,sy+h/2]);
}
/* ---------- Acto 2: servicios ubicados ----------
   Formas simples y legibles de lejos. El piso (plaza, verde, estacionamiento, paneles, bicicletero) va antes que todo;
   lo que tiene altura entra en el orden de profundidad. Colores de día: la luz del ciclo los tiñe después. */
const SVC={piedra:'#d8ccb2',piedraL:'#c6b897',verde:'#7f9c5c',asfalto:'#6d6b66',linea:'#efe9dc',panel:'#33506f',panelL:'#6f8fb0',marco:'#b9b2a2'};
function svQuad(b,z,c,st){poly([P(b.x0,b.y0,z),P(b.x1,b.y0,z),P(b.x1,b.y1,z),P(b.x0,b.y1,z)],c,st,1)}
function svFloor(v,i,ok){
  const b=svRect(v);if(!onS(v.x,v.y))return;
  if(i<0){ctx.globalAlpha=.4;svQuad(b,.03,ok?'#5fae5a':'#c8453a');ctx.globalAlpha=1;ctx.save();ctx.setLineDash([5,4]);svQuad(b,.04,null,ok?'#2f7a33':'#8f2a22');ctx.restore();return}
  const L=(x0,y0,x1,y1,c,w=1)=>{const a=P(x0,y0,.04),q=P(x1,y1,.04);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()};
  if(v.t==='plaza'){svQuad(b,.02,SVC.piedra,SVC.piedraL);for(let k=1;k<5;k++){const x=b.x0+(b.x1-b.x0)*k/5,y=b.y0+(b.y1-b.y0)*k/5;L(x,b.y0,x,b.y1,SVC.piedraL);L(b.x0,y,b.x1,y,SVC.piedraL)}}
  else if(v.t==='verde'){svQuad(b,.02,SVC.verde,mix(SVC.verde,'#000000',.15))}
  else if(v.t==='estac'){svQuad(b,.02,SVC.asfalto,null);const lg=v.r?b.y1-b.y0:b.x1-b.x0;for(let k=0;k<=Math.round(lg/1.2);k++){const u=k*1.2;if(v.r){L(b.x0+.3,b.y0+u,b.x0+1.6,b.y0+u,SVC.linea);L(b.x1-1.6,b.y0+u,b.x1-.3,b.y0+u,SVC.linea)}else{L(b.x0+u,b.y0+.3,b.x0+u,b.y0+1.6,SVC.linea);L(b.x0+u,b.y1-1.6,b.x0+u,b.y1-.3,SVC.linea)}}}
  else if(v.t==='solar'||v.t==='bici'||v.t==='parada'||v.t==='comer'||v.t==='museo'||v.t==='agua'||v.t==='arco'){svQuad(b,.02,SVC.piedra,null)}
  if(i===SVSEL){ctx.save();ctx.setLineDash([6,4]);svQuad(b,.05,null,PAL.sel);ctx.restore()}
  if(i>=0)HP.push(['sv:'+i,[P(b.x0,b.y0),P(b.x1,b.y0),P(b.x1,b.y1),P(b.x0,b.y1)]]);
}
function svObj(v,i,ga){
  const b=svRect(v);if(!onS(v.x,v.y))return;const id=i>=0?'sv:'+i:null,mx=v.x,my=v.y;ctx.globalAlpha=ga;
  const wall=(t,l,r)=>({t,l,r});
  if(v.t==='verde'){const pts=[[.25,.3],[.7,.22],[.45,.6],[.2,.8],[.78,.75]];for(const[u,w]of pts)tree(b.x0+(b.x1-b.x0)*u,b.y0+(b.y1-b.y0)*w,.62,0)}
  else if(v.t==='plaza'){tree(b.x0+.7,b.y0+.7,.8,0);tree(b.x1-.7,b.y1-.7,.8,0);box(mx-.6,my-.15,mx+.6,my+.15,0,.25,wall('#8a6a45','#7a5b3a','#664a2f'),id)}
  else if(v.t==='estac'){const C=['#b3412e','#e7e2d4','#3d5a7a','#c9a23a'];for(let k=0;k<4;k++){const u=.2+k*.2;if(v.r){const y=b.y0+(b.y1-b.y0)*u;box(b.x0+.4,y-.35,b.x0+1.5,y+.35,0,.45,wall(C[k],mix(C[k],'#000000',.15),mix(C[k],'#000000',.3)),id)}else{const x=b.x0+(b.x1-b.x0)*u;box(x-.35,b.y0+.4,x+.35,b.y0+1.5,0,.45,wall(C[k],mix(C[k],'#000000',.15),mix(C[k],'#000000',.3)),id)}}}
  // Paneles mirando al norte (+y), como corresponde en el hemisferio sur: el borde alto queda al sur.
  else if(v.t==='solar'){const n=3;for(let k=0;k<n;k++){const ya=b.y0+.3+k*(b.y1-b.y0-.6)/n,yb=ya+(b.y1-b.y0-.6)/n*.75;
      poly([P(b.x0+.3,ya,.9),P(b.x1-.3,ya,.9),P(b.x1-.3,yb,.2),P(b.x0+.3,yb,.2)],SVC.panel,'#1f3349',1);const m1=P(b.x0+.3,(ya+yb)/2,.55),m2=P(b.x1-.3,(ya+yb)/2,.55);ctx.strokeStyle=SVC.panelL;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(m1[0],m1[1]);ctx.lineTo(m2[0],m2[1]);ctx.stroke()}
    if(id)HP.push([id,[P(b.x0,b.y0,.8),P(b.x1,b.y0,.8),P(b.x1,b.y1,0),P(b.x0,b.y1,0)]])}
  else if(v.t==='agua'){box(mx-.7,my-.7,mx+.7,my+.7,0,1.9,wall('#dfe7ea','#bac6cb','#98a7ad'),id);box(mx-.75,my-.75,mx+.75,my+.75,1.9,.12,wall('#eef2f3','#a9b6bb','#8d9ca2'),id)}
  else if(v.t==='comer'){box(b.x0+.15,b.y0+.15,b.x1-.15,b.y1-.15,0,1.3,wall('#eadfc8','#d9c7a7','#c0aa86'),id);
    box(b.x0+.05,b.y0+.05,b.x1-.05,b.y1-.05,1.3,.14,wall('#c0563f','#a8452f','#8f3a27'),id)}
  else if(v.t==='museo'){box(b.x0+.2,b.y0+.2,b.x1-.2,b.y1-.2,0,2.6,wall('#efe8d8','#ddd3be','#c3b79d'),id);
    const yb=b.y1-.2;poly([P(b.x0+.6,yb,.9),P(b.x1-.6,yb,.9),P(b.x1-.6,yb,1.6),P(b.x0+.6,yb,1.6)],'#4a4a4a');
    box(b.x0+.1,b.y0+.1,b.x1-.1,b.y1-.1,2.6,.18,wall('#c9a23a','#b18c2c','#977623'),id)}
  else if(v.t==='parada'){const h=1.15;for(const[x,y]of[[b.x0+.2,b.y0+.2],[b.x1-.2,b.y0+.2]])box(x-.05,y-.05,x+.05,y+.05,0,h,wall('#555','#444','#333'));
    box(b.x0+.05,b.y0+.05,b.x1-.05,b.y1-.05,h,.1,wall('#7fa7c4','#5f87a4','#4d7290'),id);box(b.x0+.3,b.y1-.45,b.x1-.3,b.y1-.25,0,.4,wall('#8a6a45','#7a5b3a','#664a2f'))}
  else if(v.t==='bici'){ctx.strokeStyle='#4a4f55';ctx.lineWidth=Math.max(1,sc*.06);const lg=v.r?b.y1-b.y0:b.x1-b.x0;
    for(let k=0;k<5;k++){const u=.2+k*(lg-.4)/4,[x,y]=v.r?[mx,b.y0+u]:[b.x0+u,my],a=P(x,y,0),c=P(x,y,.55);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.stroke()}
    if(id)HP.push([id,[P(b.x0,b.y0,.6),P(b.x1,b.y0,.6),P(b.x1,b.y1,0),P(b.x0,b.y1,0)]])}
  else if(v.t==='arco'){const h=2.6,w=.35,[a0,a1]=v.r?[[mx,b.y0+.3],[mx,b.y1-.3]]:[[b.x0+.3,my],[b.x1-.3,my]];
    for(const[x,y]of[a0,a1])box(x-w/2,y-w/2,x+w/2,y+w/2,0,h,wall('#f2ead6','#6ea6cf','#4f87b0'),id);
    box(Math.min(a0[0],a1[0])-w/2,Math.min(a0[1],a1[1])-w/2,Math.max(a0[0],a1[0])+w/2,Math.max(a0[1],a1[1])+w/2,h,.4,wall('#e2b53e','#c9a23a','#a8841f'),id)}
  ctx.globalAlpha=1;
}
/* ---------- Luz y sombra ----------
   El sol viene del noreste (hemisferio sur, de mañana): ilumina las caras que miran al norte (+y) y deja más oscuras
   las del oeste (+x). Las sombras caen hacia el suroeste (+x, −y), que en pantalla es hacia la derecha.
   Todas las sombras de un cuadro se juntan en un solo trazo y se pintan de una vez: donde se cruzan no se oscurecen de más.
   Los días de lluvia la luz es difusa y las sombras casi desaparecen. */
const SUN=.75;
let SHP=null;
// Envolvente convexa (puntos del suelo), con el giro siempre en el mismo sentido para que las sombras se sumen sin huecos.
function hull(pts){
  pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
  for(const q of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
  for(let i=pts.length-1;i>=0;i--){const q=pts[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  const h=lo.slice(0,-1).concat(up.slice(0,-1));let a=0;for(let i=0;i<h.length;i++){const u=h[i],v=h[(i+1)%h.length];a+=u[0]*v[1]-v[0]*u[1]}if(a<0)h.reverse();return h;
}
// Sombra (en el suelo) de un volumen de planta q que va de la altura z0 a la z1.
function shPoly(q,z0,z1){const pts=[];for(const[x,y]of q){pts.push([x+z0*SUN,y-z0*SUN]);if(z1!==z0)pts.push([x+z1*SUN,y-z1*SUN])}return hull(pts)}
function shAdd(h){if(h.length<3)return;let q=P(h[0][0],h[0][1],0);SHP.moveTo(q[0],q[1]);for(let i=1;i<h.length;i++){q=P(h[i][0],h[i][1],0);SHP.lineTo(q[0],q[1])}SHP.closePath()}
const rectQ=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// Árbol: tronco y copa (un círculo a la altura de la copa) en una sola sombra alargada.
function shTreeP(x,y,k,v){const ch=k*(v?3.1:2),r=k*(v?.68:.9),cx=x+ch*SUN,cy=y-ch*SUN,pts=[[x-.1,y],[x+.1,y]];for(let i=0;i<10;i++){const a=i/10*6.283;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return hull(pts)}
// Lo que no cambia (árboles, casas, galpones, oficina, maderas, grúas, faroles) se calcula una sola vez.
let SHS=null;
function shStatic(){
  SHS=[];const add=(x,y,h)=>SHS.push([x,y,h]);
  for(const[x,y,k,v]of PARK)add(x,y,shTreeP(x,y,k,v));
  for(const[x,y,k,v,a]of OTREES)if(a>.5)add(x,y,shTreeP(x,y,k,v));
  for(const h of [...HOUSES,...OHOUSES.filter(o=>o.a>.5)])add((h.x0+h.x1)/2,(h.y0+h.y1)/2,shPoly(rectQ(h.x0-.1,h.y0-.1,h.x1+.1,h.y1+.1),0,h.h+.22));
  for(const h of CITYH)if(h.a>.5){const c=qCenter(h.q);add(c[0],c[1],shPoly(h.q,0,h.h+.22))}
  for(const h of SHEDS)add((h.x0+h.x1)/2,(h.y0+h.y1)/2,shPoly(rectQ(h.x0,h.y0,h.x1,h.y1),0,h.h));
  {const o=OFI,m=(o.x0+o.x1)/2,rz=o.h+.9,pts=[];for(const[x,y]of rectQ(o.x0-.15,o.y0-.15,o.x1+.15,o.y1+.15))pts.push([x,y],[x+o.h*SUN,y-o.h*SUN]);for(const y of[o.y0-.15,o.y1+.15])pts.push([m+rz*SUN,y-rz*SUN]);add(m,(o.y0+o.y1)/2,hull(pts))}
  {const b=BAR;add((b.x0+b.x1)/2,(b.y0+b.y1)/2,shPoly(rectQ(b.x0-.1,b.y0-.1,b.x1+.1,b.y1+.1),0,b.h+.5))}
  for(const[x,y]of TIMBER)add(x,y,shPoly(rectQ(x,y,x+1.4,y+.7),0,.55));
  for(const[x,y]of DERR)add(x,y,shPoly([[x-.3,y],[x+.3,y]],0,7.5));
  for(const[x,y]of LAMPS)add(x,y,shPoly([[x-.08,y],[x+.08,y]],0,6.5));
}
// Lo que crece con la obra (tribunas, accesos, torre) se recalcula solo cuando cambia su avance.
const SHC={};
function shGrow(id,pr,make){const c=SHC[id];if(!c||c.pr!==pr)SHC[id]={pr,polys:make()};return SHC[id].polys}
function shadows(p){
  if(!SHS)shStatic();SHP=new Path2D();
  for(const[x,y,h]of SHS)if(onS(x,y))shAdd(h);
  for(const id in SEG){const pr=S.done[id]/OBI[id].q;if(pr>0)for(const h of shGrow(id,pr,()=>SEG[id].map(sg=>shPoly(sg.q,0,segWood(sg,segProg(id,sg,pr))))))shAdd(h)}
  {const pr=S.done.acc/OBI.acc.q;if(pr>0)for(const h of shGrow('acc',pr,()=>FAC.map(f=>shPoly(f.q,0,FACH*Math.min(1,pr/.7)))))shAdd(h)}
  {const pr=S.done.torre/OBI.torre.q;if(pr>0)for(const h of shGrow('torre',pr,()=>{const T=TW,sh=T.H*Math.min(1,pr/.8),o=[shPoly(rectQ(T.x0,T.y0,T.x1,T.y1),0,sh)];
      if(sh>5.3)o.push(shPoly(rectQ(T.x0-.15,-1.75,T.x1+.1,1.75),5.12,5.28));if(pr>=.3)o.push(shPoly([[-12.35,-.75],[-12.35,.75],[-10.85,0]],3,5.3));return o}))shAdd(h)}
  const w=S.wx[Math.max(0,S.d-1)],rain=w&&w.r&&S.ph!=='intro';
  ctx.save();if(rain)ctx.globalAlpha=.35;ctx.fillStyle=p.sh;ctx.fill(SHP,'nonzero');ctx.restore();
}
// Modo liviano: si la computadora no llega a unos 30 cuadros por segundo durante un rato, el juego apaga solo
// lo que es puro adorno (grano, texturas del suelo, polvo, humo y salpicaduras) y deja lo esencial. Queda así hasta recargar.
// Con ?liviano en la dirección se fuerza desde el principio (sirve para probarlo o para equipos muy modestos).
let t0=0,LITE=/[?&]liviano\b/.test(location.search),fpsE=16,fpsN=0;
function watchFps(dt){if(LITE||document.hidden||dt<=0||dt>=100)return;fpsE=fpsE*.97+dt*.03;if(++fpsN>180&&fpsE>34)LITE=true}
/* Avance gradual: la simulación suma el trabajo de un día de una vez; el dibujo lo muestra crecer a lo largo
   de ese día. Mientras se dibuja, S.done y S.grow se reemplazan por sus valores suavizados (y se restauran al
   terminar), así todo el dibujo, las etiquetas y los festejos siguen la misma obra que se ve crecer. */
const DISP={done:null,grow:0,src:null,d:-1};let smLast=0;
function smooth(t){const dt=Math.max(0,Math.min(250,t-smLast));smLast=Math.max(smLast,t);
  if(!DISP.done||DISP.src!==S.done||S.d<DISP.d){DISP.done={...S.done};DISP.grow=S.grow;DISP.src=S.done;DISP.d=S.d;DISP.r={};DISP.rt={};return}
  // Corriendo: crece a ritmo parejo, para llegar al valor del día justo antes del día siguiente.
  // Con el tiempo detenido (pausa, aviso, planificación) se completa enseguida, para no mostrar menos de lo hecho.
  const run=S.ph==='play'&&S.sp>0&&!S.ev&&(!S.ciclo||S.fase==='run'),iv=run?SPD[S.sp]:0;
  const ease=(key,v,r)=>{if(v==null||r<v)return r;if(r===v)return v;
    if(!run)return v+(r-v)*Math.min(1,dt/120)+(r-v<1e-6?r-v:0);
    if(DISP.rt[key]!==r){DISP.rt[key]=r;DISP.r[key]=(r-v)/(iv*.92)}
    return Math.min(r,v+DISP.r[key]*dt)};
  for(const id in S.done)DISP.done[id]=ease(id,DISP.done[id],S.done[id]);
  DISP.grow=ease('grow',DISP.grow,S.grow);DISP.d=S.d}
export function draw(t){
  if(!W||!H||!S)return;
  smooth(t);const real=S.done,rg=S.grow;S.done=DISP.done;S.grow=DISP.grow;
  try{drawIn(t)}finally{S.done=real;S.grow=rg}
}
/* ───── Acto 2: el estadio según tu diseño y la obra 2030 (solo dibujo) ─────
   Mientras se diseña, el mapa muestra el estadio como quedaría. Durante la obra, cada tribuna muestra lo que va
   pasando: se demuele de arriba hacia abajo, queda el hueco de las fundaciones, crecen las gradas nuevas y después
   el techo y los ascensores. Las tribunas cerradas llevan vallado naranja y una grúa. Formas y colores: valor de juego. */
const SEAT2='#6fa8d6',LB2={};
function vis2(){
  const O=S.o2,d=S.d2,R={torre:{ok:d.torre==='res'&&!O,obra:false}};for(const k in LB2)delete LB2[k];
  const ob=(f,ph)=>O&&O.obras.find(o=>o.f===f&&o.ph===ph),fr=o=>o?o.q?Math.min(1,o.p/o.q):1:0;
  for(const id of ['oli','ame','col','ams']){const tr=d.trib[id],rec=tr.int==='rec';
    let pr=1,dem=false,nuevo=rec,hk=tr.but==='fil'?1.25:1,seat=rec||tr.but==='nue',roof=tr.techo!=='sin'?1:0,elev=tr.acc.includes('ram'),obra=false;
    if(O){const L=O.obras.filter(o=>o.f===id),pend=L.some(o=>o.p<o.q-1e-9),intDone=L.filter(o=>!o.ext).every(o=>o.p>=o.q-1e-9);
      if(rec){const a=ob(id,'dem'),b=ob(id,'cim'),c=ob(id,'gra');
        if(fr(a)<1){pr=1-fr(a);dem=true;nuevo=false;seat=false}else if(fr(b)<1){pr=0;nuevo=false}else pr=fr(c)}
      hk=1+(tr.but==='fil'?.25*fr(ob(id,'fil')):0);seat=(rec&&!dem&&pr>0)||fr(ob(id,'nue'))>=1;
      roof=intDone&&tr.techo!=='sin'?fr(ob(id,tr.techo)):0;elev=fr(ob(id,'ram'))>=1;obra=pend&&O.cerr[id]&&S.ph==='obra';
      if(pend&&S.ph==='obra')LB2[id]=Math.round(L.reduce((s,o)=>s+Math.min(o.p,o.q),0)/L.reduce((s,o)=>s+o.q,0)*100);
    }
    const p=PAL,base=nuevo?{t:mix(p.ct,'#ffffff',.25),l:mix(p.cl,'#ffffff',.3),r:mix(p.cr,'#ffffff',.25),k:'c',nu:1}:{t:p.ct,l:p.cl,r:p.cr,k:'c'};
    const hole=!!O&&rec&&!dem&&pr<1;
    R[id]={pr,dem,hk,roof,elev,obra,hole,techo:tr.techo,c:seat?{...base,t:SEAT2}:base};
  }
  if(O){const w=O.obras.find(o=>o.f==='torre');R.torre={ok:w?w.p>=w.q-1e-9:false,obra:!!w&&w.p<w.q-1e-9&&S.ph==='obra'}}
  return R;
}
// Techo, ascensores, vallado y grúa de cada tribuna.
function stand2(V,p,t,items){
  for(const id of ['oli','ame','col','ams']){const v=V[id],s=ST[id],top=3*s.k*v.hk,th=i=>(s.a0+(s.a1-s.a0)*i/s.n)*D2R,mid=(s.a0+s.a1)/2*D2R;
    if(v.hole){const ring=[];for(let i=0;i<=s.n;i++)ring.push(ovp(th(i),-.1));for(let i=s.n;i>=0;i--)ring.push(ovp(th(i),OV.dep+.3));
      items.push([-1e9,()=>{flat(ring,mix(p.dig,'#5a4630',.35),null);tex(ring,'s',.8)}])}
    if(v.roof>0&&v.pr>=1){const din=v.techo==='com'?-.25:OV.dep*.5,zo=top+1.3,zi=top+1.55,n=Math.max(1,Math.ceil(s.n*v.roof));
      for(let i=0;i<n;i++){const q=[ovp(th(i),OV.dep+.15),ovp(th(i+1),OV.dep+.15),ovp(th(i+1),din),ovp(th(i),din)],key=keyOf(q)+.6;
        items.push([key,()=>{const pts=[P(q[0][0],q[0][1],zo),P(q[1][0],q[1][1],zo),P(q[2][0],q[2][1],zi),P(q[3][0],q[3][1],zi)];
          ctx.strokeStyle='#7d868c';ctx.lineWidth=Math.max(1,sc*.06);ctx.beginPath();for(const k of[0,1]){const a=P(q[k][0],q[k][1],top),b=P(q[k][0],q[k][1],zo);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke();
          ctx.globalAlpha=i===n-1&&v.roof<1?.55:.9;poly(pts,'#eef1f2','#9aa3a8',1);ctx.globalAlpha=1;HP.push([id,pts]);grow(id,pts)}])}}
    if(v.elev&&v.pr>=1){const[x,y]=ovp(mid,OV.dep+.5);items.push([x+y+.2,()=>box(x-.4,y-.4,x+.4,y+.4,0,top+.7,{t:'#cfd8dc',l:'#8fa9b8',r:'#6e8899'},id)])}
    if(v.obra){const pts=Array.from({length:13},(_,k)=>ovp(th(k*s.n/12),OV.dep+.85)),[cx,cy]=ovp(mid,OV.dep+2.6),ang=Math.atan2(-cy,-cx);
      items.push([keyOf([pts[0],pts[6],pts[12]])+.4,()=>{ctx.strokeStyle='#e0702a';ctx.lineWidth=Math.max(1.5,sc*.12);
        for(const z of[.25,.6]){ctx.beginPath();pts.forEach(([x,y],k)=>{const a=P(x,y,z);k?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1])});ctx.stroke()}
        ctx.lineWidth=Math.max(1,sc*.06);ctx.beginPath();pts.forEach(([x,y])=>{const a=P(x,y,0),b=P(x,y,.7);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])});ctx.stroke()}]);
      items.push([cx+cy,()=>crane(cx,cy,ang+(RM.matches?0:Math.sin(t/5200+cx)*.35),id)])}
  }
}
// Grúa torre amarilla: mástil, pluma hacia el estadio, contrapluma con contrapeso y el gancho.
function crane(x,y,a,id){if(!onS(x,y))return;const H=12.5,L=8.5,Lc=3,c='#e3a817',d=mix(c,'#000000',.35),w=Math.max(1.2,sc*.13);
  const b0=P(x,y,0),b1=P(x,y,H),j=P(x+Math.cos(a)*L,y+Math.sin(a)*L,H),k=P(x-Math.cos(a)*Lc,y-Math.sin(a)*Lc,H),hx=x+Math.cos(a)*L*.62,hy=y+Math.sin(a)*L*.62,h0=P(hx,hy,H),h1=P(hx,hy,H*.45);
  ctx.strokeStyle=c;ctx.lineWidth=w*2.2;ctx.beginPath();ctx.moveTo(b0[0],b0[1]);ctx.lineTo(b1[0],b1[1]);ctx.stroke();
  ctx.strokeStyle=d;ctx.lineWidth=w*.6;ctx.beginPath();for(let z=0;z<H;z+=1.1){const u=P(x,y,z),v=P(x,y,z+1.1);ctx.moveTo(u[0]-w,u[1]);ctx.lineTo(v[0]+w,v[1])}ctx.stroke();
  ctx.strokeStyle=c;ctx.lineWidth=w*2;ctx.beginPath();ctx.moveTo(k[0],k[1]);ctx.lineTo(j[0],j[1]);ctx.stroke();
  ctx.strokeStyle=d;ctx.lineWidth=w*.5;ctx.beginPath();for(let u=0;u<1;u+=.1){const a1=P(x+Math.cos(a)*L*u,y+Math.sin(a)*L*u,H),a2=P(x+Math.cos(a)*L*(u+.1),y+Math.sin(a)*L*(u+.1),H);ctx.moveTo(a1[0],a1[1]+w);ctx.lineTo(a2[0],a2[1]-w)}ctx.stroke();
  const tp=P(x,y,H+1.6);ctx.lineWidth=w*.6;ctx.beginPath();ctx.moveTo(j[0],j[1]);ctx.lineTo(tp[0],tp[1]);ctx.lineTo(k[0],k[1]);ctx.stroke();
  box(x-Math.cos(a)*Lc-.3,y-Math.sin(a)*Lc-.3,x-Math.cos(a)*Lc+.3,y-Math.sin(a)*Lc+.3,H-.8,.8,{t:'#8a8d90',l:'#6d7073',r:'#55585b'});
  ctx.strokeStyle='#444';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(h0[0],h0[1]);ctx.lineTo(h1[0],h1[1]);ctx.stroke();ctx.fillStyle='#444';ctx.fillRect(h1[0]-2,h1[1],4,3);
  if(id)HP.push([id,[b0,b1,j,k]]);}

function drawIn(t){
  // La cámara se acerca suave a su destino (botones y teclado); al arrastrar o con la rueda va directo.
  const dt=Math.max(0,Math.min(100,t-lastT));lastT=Math.max(lastT,t);t0=t;watchFps(dt);
  if(!RM.matches&&S.ph==='play'&&S.sp>0&&(!S.ciclo||S.fase==='run')&&!S.ev)walkT+=dt*[0,1,1.5,2][S.sp];
  if(S.ph==='play'&&S.sp>0&&(!S.ciclo||S.fase==='run')&&!S.ev)LUZ.t+=dt;luzUpd();const e=Math.min(1,dt/90);for(const k of['x','y','z'])cam[k]+=(camT[k]-cam[k])*e;
  sc=sb*cam.z;
  if(!PAL||t-palT>1500){PAL=palette();palT=t}
  const p=PAL;HB={};LB=[];HP=[];TAPS=[];hl=S.sel;ANC.id=null;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  layers(p);ctx.fillStyle=p.fog;ctx.fillRect(0,0,W,H);texFrame();fields(p);
  hl=null;
  const sq=(a,c)=>flat([[-a,-a],[a,-a],[a,a],[-a,a]],c),sqP=a=>[[-a,-a],[a,-a],[a,a],[-a,a]];
  sq(MH,p.pk);tex(sqP(MH),'g');
  for(const c of INPARC){const q=[[c.x0,c.y0],[c.x1,c.y0],[c.x1,c.y1],[c.x0,c.y1]].map(([x,y])=>P(x,y,0));poly(q,p.fl[c.t],c.fen?p.fen:null,1)}
  cityGround(p);
  const A2=S.acto===2;
  if(A2){sq(21.6,'#c9c3b7');tex(sqP(21.6),'s',.35);sq(19.4,'#8fa66a');tex(sqP(19.4),'g')}else{sq(21.6,mix(p.dig,p.pk,.4));tex(sqP(21.6),'s',.8)}
  ctx.lineCap='round';ctx.lineJoin='round';
  if(!A2){ctx.strokeStyle=p.wa;ctx.lineWidth=Math.max(2,sc*.4);ctx.beginPath();OUTCREEK.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.stroke()}
  roadsDraw(roadModel(),p);
  track(p);
  sq(17,A2?'#c9c3b7':p.gr);tex(sqP(17),A2?'s':'g',A2?.35:1);slope(p);
  if(!A2)spoilFan(p);
  roadsDraw(GATEM,p);
  hl=S.sel;
  const tp=S.done.tierra/OBI.tierra.q;bowlTp=tp;bowlD=BOWL_H*Math.min(1,tp*1.25);
  {const F=FOOT.map(([x,y])=>P(x,y,0));HP.push(['tierra',F]);grow('tierra',F);
   if(tp>0){const D=digPts(tp);flat(D,p.dig,null);tex(D,'s',1);
    if(tp<1){// Frente de trabajo: tierra recién removida, más oscura, y el borde del corte.
     const a1=DIG0+tp*TAU,w=Math.min(tp*TAU,.1),fr=[[0,0]];for(let i=0;i<=4;i++)fr.push(ovp(a1-w+w*i/4,OV.dep+.9));flat(fr,mix(p.dig,p.soD,.4),null);
     const e=ovp(a1,OV.dep+.9),c0=P(0,0,0),c1=P(e[0],e[1],0);ctx.strokeStyle=mix(p.dig,'#000000',.35);ctx.lineWidth=Math.max(1.5,sc*.18);ctx.beginPath();ctx.moveTo(c0[0],c0[1]);ctx.lineTo(c1[0],c1[1]);ctx.stroke()}
    bowl(p,tp);ramp(p)}
   if(tp<1){// El replanteo: el contorno de lo que falta excavar, marcado con estacas y cordel.
     ctx.save();ctx.setLineDash([Math.max(3,sc*.5),Math.max(3,sc*.4)]);ctx.strokeStyle=mix(p.dig,'#000000',.25);ctx.globalAlpha=.75;ctx.lineWidth=Math.max(1,sc*.07);ctx.beginPath();F.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.stroke();ctx.restore()}
   mounds(p,tp)}
  if(tp<1){ctx.globalAlpha=1-tp;ctx.strokeStyle=p.wa;ctx.lineWidth=Math.max(2,sc*.45);ctx.lineCap='round';ctx.beginPath();CREEK.forEach(([x,y],i)=>{const s=P(x,y,0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.stroke();ctx.globalAlpha=1}
  if(S.sel==='tierra'){poly(FOOT.map(([x,y])=>P(x,y,0)),null,p.sel,2)}
  const cp=S.done.cim/OBI.cim.q;
  if(cp>0||S.a.cim>0){
    /* Cimientos por tramos (solo dibujo): el anillo de hormigón se cuela de a partes alrededor del óvalo,
       en el mismo sentido que la excavación. Lo último colado está más oscuro (fresco) y en el frente
       se ve el encofrado de madera. Lo que falta queda apenas insinuado. */
    const ring=(a0,a1,n)=>{const o=[],q=[];for(let k=0;k<=n;k++){const a=a0+(a1-a0)*k/n;o.push(P(...ovp(a,OV.dep+.15),.25));q.push(P(...ovp(a,-.15),.25))}return o.concat(q.reverse())};
    const O=FOOT.map(([x,y])=>P(x*(OV.a+OV.dep+.15)/(OV.a+OV.dep+.9),y*(OV.b+OV.dep+.15)/(OV.b+OV.dep+.9),.25)),I=Array.from({length:36},(_,i)=>{const[x,y]=ovp(i*10*D2R,-.15);return P(x,y,.25)});
    const col=hl==='cim'?mix(p.cr,p.sel,.4):p.cr;
    if(cp<1){ctx.globalAlpha=.16;ctx.beginPath();O.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();I.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fillStyle=col;ctx.fill('evenodd');ctx.globalAlpha=1}
    if(cp>=1){ctx.beginPath();O.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();I.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fillStyle=col;ctx.fill('evenodd')}
    else if(cp>0){const a1=DIG0+cp*TAU,w=Math.min(cp*TAU,.35);
      poly(ring(DIG0,a1,Math.max(2,Math.ceil(72*cp))),col);
      poly(ring(a1-w,a1,6),mix(col,'#000000',.22));
      // Encofrado: tablas en el borde de afuera del tramo fresco y una tapa de madera en el frente.
      const e0=ovp(a1,-.35),e1=ovp(a1,OV.dep+.35),f0=P(e0[0],e0[1],0),f1=P(e1[0],e1[1],0),g0=P(e0[0],e0[1],.55),g1=P(e1[0],e1[1],.55);
      poly([f0,f1,g1,g0],p.scaf,mix(p.scaf,'#000000',.35),1);
      ctx.strokeStyle=mix(p.scaf,'#000000',.3);ctx.lineWidth=Math.max(1,sc*.06);const lo=ring(a1-w,a1,6).slice(0,7);
      for(const h of [.3,.5]){ctx.beginPath();lo.forEach((q,i)=>{const y=q[1]-(h-.25)*sc;i?ctx.lineTo(q[0],y):ctx.moveTo(q[0],y)});ctx.stroke()}}
    grow('cim',O);HP.push(['cim',O])}
  if(tp>=1){ctx.save();clipPts(INNER);ay+=bowlD*sc;
    const dp=S.done.campo/OBI.campo.q,gp=S.grow/GROW;
    const F=[[-6.3,-8.7],[6.3,-8.7],[6.3,8.7],[-6.3,8.7]];
    flat(F,gp>=1?p.fg:p.fd,'campo');tex(F,gp>=1?'g':'s',gp>=1?.5:1);
    if(dp>0&&gp<1){ctx.strokeStyle='rgba(120,120,120,.6)';ctx.lineWidth=1;const n=Math.floor(14*dp);for(let i=0;i<n;i++){const y=-8.2+i*1.2;const a=P(-6,y,0),b=P(6,y,0);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
    if(gp>0&&gp<1)turf(F,p,gp);
    if(gp>=1){for(let i=0;i<6;i++){if(i%2)continue;flat([[-6.3,-8.7+i*2.9],[6.3,-8.7+i*2.9],[6.3,-5.8+i*2.9],[-6.3,-5.8+i*2.9]],p.fg2)}
      ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,sc*.08);const L=a=>{ctx.beginPath();a.forEach(([x,y],i)=>{const s=P(x,y,.01);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.stroke()};
      L([[-5.8,-8.2],[5.8,-8.2],[5.8,8.2],[-5.8,8.2],[-5.8,-8.2]]);L([[-5.8,0],[5.8,0]]);L(Array.from({length:25},(_,i)=>[Math.cos(i/24*6.283)*1.6,Math.sin(i/24*6.283)*1.6]));
      L([[-3,-8.2],[-3,-5.8],[3,-5.8],[3,-8.2]]);L([[-3,8.2],[-3,5.8],[3,5.8],[3,8.2]])}
    if(S.sel==='campo')poly(F.map(([x,y])=>P(x,y,0)),null,p.sel,2);
  bowlClose()}
  puddles(p,tp);shadows(p);
  const conc={t:p.ct,l:p.cl,r:p.cr,k:'c'},wood={t:p.wd,l:p.cl,r:p.cr,k:'w'};
  const items=[];
  for(const[x,y,k,v]of PARK)items.push([x+y,()=>tree(x,y,k,v)]);
  for(const[x,y,k,v,a]of OTREES)items.push([x+y,()=>{ctx.globalAlpha=a;tree(x,y,k,v);ctx.globalAlpha=1}]);
  for(const h of HOUSES)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>house(h)]);
  for(const h of OHOUSES)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>house(h)]);
  for(const h of CITYH){const c=h.c0||(h.c0=qCenter(h.q));items.push([c[0]+c[1],()=>houseQ(h)])}
  if(!A2){for(const h of SHEDS)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>shed(h)]);
  items.push([(OFI.x0+OFI.x1+OFI.y0+OFI.y1)/2,()=>office()]);}
  if(!A2)items.push([(BAR.x0+BAR.x1+BAR.y0+BAR.y1)/2,()=>barraca()]);
  if(!A2){for(const[x,y]of TIMBER)items.push([x+y+1,()=>timber(x,y)]);
  for(const[x,y]of BRAS)items.push([x+y+.3,()=>brasero(x,y)]);
  for(const[x,y]of DERR)items.push([x+y,()=>derrick(x,y)]);}
  if(A2&&S.d2){S.d2.serv.forEach((v,i)=>svFloor(v,i));S.d2.serv.forEach((v,i)=>items.push([v.x+v.y+.5,()=>svObj(v,i,1)]));
    if(PLACE&&PLACE.g){const v={t:PLACE.t,x:Math.round(PLACE.g[0]*2)/2,y:Math.round(PLACE.g[1]*2)/2,r:PLACE.r?1:0},ok=svN(S,v.t)<SERV2I[v.t].max&&!svCheck(S,v);
      items.push([1e9,()=>{svFloor(v,-1,ok);svObj(v,-1,.55)}])}}
  const ng=tp<.85?Math.ceil(10*(1-tp/.85)):0;
  for(let k=0;k<ng;k++){const x=-13+26*hsh(k*7.3+1),y=-13+26*hsh(k*3.7+9);items.push([x+y,()=>goat(x,y,k,t)])}
  if(S.ph!=='intro'&&dateOf(S.d).getDay()===0)for(let k=0;k<18;k++){const a=k<10,x=a?-9+k*2+hsh(k)*.8:17.9+hsh(k)*.5,y=a?17.9+hsh(k+3)*.5:-8+(k-10)*2+hsh(k+5)*.8;items.push([x+y,()=>person(x,y,k)])}
  if(!A2){for(const[x,y]of LAMPS)items.push([x+y+.5,()=>lamp(x,y,S.refl&&S.tur>1)]);
  items.push([STOP.x+STOP.y+.2,()=>stopSign(p)]);}
  const V2=A2?vis2():null,cT=V2&&V2.torre.ok?{t:mix(p.ct,'#ffffff',.35),l:mix(p.cl,'#ffffff',.3),r:mix(p.cr,'#ffffff',.25),k:'c'}:conc;
  items.push([-12.75,()=>tower(p,cT,wood)],[-9.6,()=>prow(p,cT,wood,t)]);
  if(V2&&V2.torre.obra)items.push([-12.7,()=>towerScaf(TW.H)]);
  if(V2)stand2(V2,p,t,items);
  // Tribunas: cada tramo es un elemento con su profundidad; lo que falta construir se ve como contorno punteado.
  for(const id in SEG){const v=V2&&V2[id],pr=v?v.pr:S.done[id]/OBI[id].q,cc=v?v.c:conc,wc=v&&v.dem?cc:wood;
    for(const sg0 of SEG[id])items.push([sg0.key,()=>{const sg=v&&v.hk!==1?{...sg0,h:sg0.h*v.hk}:sg0,lp=v&&v.dem?segProg(id,sg,pr):segProg(id,sg,pr);if(lp>0){if(id==='ame')plinth(sg,lp,cc);
        const hw=segWood(sg,lp),hc=v&&v.dem?hw:segConc(sg,lp);let vis=[];if(hc>0)vis=prism(sg.q,0,hc,cc,id);if(hw-hc>.005)vis=prism(sg.q,hc,hw,wc,id);
        standDetail(sg,sg.i,v&&v.dem?1:lp,lp>=1||v&&v.dem?cc:wood,vis)}else{const g=sg.q.map(([x,y])=>P(x,y,0)),u=sg.q.map(([x,y])=>P(x,y,sg.h));grow(id,[...g,...u]);HP.push([id,g],[id,u])}}]);
    if(pr<1)for(const g of GH[id])items.push([g.key,()=>{ctx.save();ctx.setLineDash([4,4]);poly(g.ring.map(([x,y])=>P(x,y,g.h)),null,PAL.gh);ctx.restore()}])}
  // Accesos: la fachada de cada esquina, con su portón; en el hueco de adentro pasan camiones y ambulancias.
  {const pr=S.done.acc/OBI.acc.q,gate=p.post;
    for(const f of FAC)items.push([f.key,()=>{const h=FACH*Math.min(1,pr/.7),hc=FACH*clamp01((pr-.3)/.7);
      if(pr>0){let vis=[];if(hc>0)vis=prism(f.q,0,hc,conc,'acc');if(h-hc>.005)vis=prism(f.q,hc,h,wood,'acc');
        for(const i of vis){if(i!==0&&i!==2)continue;const a=f.q[i],b=f.q[(i+1)%4],m=(u,z)=>P(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z),gh=Math.min(h*.8,1.7);poly([m(.22,0),m(.78,0),m(.78,gh),m(.22,gh)],gate)}}
      else{const g=f.q.map(([x,y])=>P(x,y,0)),u=f.q.map(([x,y])=>P(x,y,FACH));grow('acc',[...g,...u]);HP.push(['acc',g],['acc',u])}
      if(pr<1){ctx.save();ctx.setLineDash([4,4]);poly(f.q.map(([x,y])=>P(x,y,FACH)),null,PAL.gh);ctx.restore()}}])}
  for(const id of ['tierra','cim','campo','torre','acc','oli','ame','col','ams']){crew(id,t,items);carriers(id,t,items)}
  fleetUpdate();fleet(p,t,items);celebCheck();encanto(p,items);
  {const st=S.stock||{},act=OB.some(o=>o.id!=='tierra'&&o.id!=='campo'&&S.a[o.id]>0&&/^Trabajando/.test(S.stat[o.id]||''));
   if(act&&((st.cem||0)>50||(st.ari||0)>5))items.push([13.8+17.4,()=>{bags(13.8,17.4,Math.min(st.cem||0,9000),.8);if((st.ari||0)>5){const fa=Math.min(1,st.ari/2000);heap(12.6,18.6,.3+.3*fa,.2+.35*fa,'#c9a46a')}}])}
  dust(t,items);
  if(S.arco&&S.arco.st==='guardado')items.push([16.6+3.1,arcoGuardado]);
  items.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
  cloudShadows();clouds();
  luzDraw();
  // Clima: los días de lluvia la luz se vuelve gris y caen gotas; los días con mucha probabilidad de lluvia, solo se nubla.
  {const w=S.wx[Math.max(0,S.d-1)],on=S.ph!=='intro',rain=on&&w&&w.r,cloud=on&&w&&!w.r&&w.p>=.35;
    if(rain||cloud){ctx.fillStyle=p.tint;ctx.globalAlpha=rain?1:.5;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
    if(rain){const sp=RM.matches?0:t/700;ctx.strokeStyle=p.rain;
      for(const[n,len,al,v]of[[90,9,.55,1],[70,16,.9,1.5]]){ctx.globalAlpha=al;ctx.lineWidth=v;ctx.beginPath();
        for(let k=0;k<n;k++){const x=hsh(k*1.3+n)*W*1.1,y=((hsh(k*2.7+n)+sp*v)%1)*(H+40)-20;ctx.moveTo(x,y);ctx.lineTo(x-len*.3,y+len)}ctx.stroke()}
      // Salpicaduras: anillitos que aparecen y se apagan sobre el suelo.
      if(!RM.matches&&!LITE){ctx.lineWidth=1;for(let k=0;k<26;k++){const ph=(t/600+hsh(k*4.1))%1,x=hsh(k*7.7+Math.floor(t/600+hsh(k*4.1)))*W,y=H*.25+hsh(k*3.3+Math.floor(t/600+hsh(k*4.1)))*H*.75;ctx.globalAlpha=(1-ph)*.6;ctx.beginPath();ctx.ellipse(x,y,2+ph*6,1+ph*2.4,0,0,7);ctx.stroke()}}
      ctx.globalAlpha=1}}
  // La viñeta oscura de los bordes baja mientras se ve el marco de nubes, para no ensuciarlo.
  ctx.globalAlpha=1-FRA*.6;ctx.drawImage(VG,0,0,W,H);ctx.globalAlpha=1
  fotos(t);
  const showL=o=>S.acto===2||S.sel===o.id||(S.a[o.id]>0&&!isDone(o))||(pct(o)>0&&!isDone(o));
  const AN={tierra:[0,0,0],cim:[...ovp(250*D2R,OV.dep/2),.4],campo:[0,0,0],oli:[-(OV.a+1.6),5,4.6],ame:[OV.a+2,0,3.9],col:[0,OV.b+2,3.2],ams:[0,-(OV.b+2),3.2],torre:[-12.75,0,10],acc:[...ovp(45*D2R,OV.dep),2.8]};
  ofiSign();barSign();
  for(const o of OB){if(!vis(o))continue;if(S.acto===2&&!T2L.has(o.id))continue;if(o.id==='tierra'&&tp>=1&&S.sel!=='tierra')continue;if(o.id==='campo'&&tp<1)continue;if(o.id==='tierra'&&tp>=1)continue;if(showL(o)){const a=AN[o.id];label(o.id,a[0],a[1],o.id==='torre'?TW.H*Math.max(.1,Math.min(1,S.done.torre/OBI.torre.q/.8))+1:a[2],t)}}
}
function mix(a,b,f){const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));const A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*Math.min(1,f)).toString(16).padStart(2,'0')).join('')}
const pip=(x,y,g)=>{let c=false;for(let i=0,j=g.length-1;i<g.length;j=i++){const[a,b]=g[i],[e,f]=g[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
function hit(x,y){
  for(const l of [...LB].reverse())if(x>=l[1]&&x<=l[3]&&y>=l[2]&&y<=l[4])return l[0];
  for(let i=HP.length-1;i>=0;i--)if(pip(x,y,HP[i][1]))return HP[i][0];
  const exact=new Set(HP.map(h=>h[0]));let best=null,ba=1e12;
  for(const id in HB){if(exact.has(id))continue;const b=HB[id];if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]){const ar=(b[2]-b[0])*(b[3]-b[1]);if(ar<ba){ba=ar;best=id}}}
  return best;
}
// Arrastrar mueve la cámara; dos dedos o la rueda hacen zoom; tocar sin arrastrar elige una obra.
const PT=new Map();let drag=false,pinch=0;
const loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{if(!S||S.ph==='intro')return;try{cv.setPointerCapture(e.pointerId)}catch{}PT.set(e.pointerId,{s:loc(e),p:loc(e)});drag=false;
  if(PT.size===2){const[a,b]=[...PT.values()];pinch=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])}});
cv.addEventListener('pointermove',e=>{
  const pt=PT.get(e.pointerId),q=loc(e);
  if(!pt&&PLACE){PLACE.g=toGround(q[0],q[1]);cv.style.cursor='crosshair';return}
  if(!pt){cv.style.cursor=(tapAt(q[0],q[1])||hit(q[0],q[1]))?'pointer':'grab';return}
  if(PT.size===2){pt.p=q;const[a,b]=[...PT.values()],d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);if(pinch>0)camZoom(d/pinch,(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2);pinch=d;drag=true;return}
  if(!drag&&Math.hypot(q[0]-pt.s[0],q[1]-pt.s[1])>6)drag=true;
  if(drag){camPan(q[0]-pt.p[0],q[1]-pt.p[1]);cv.style.cursor='grabbing'}pt.p=q;
});
const up=e=>{const pt=PT.get(e.pointerId);if(!pt)return;PT.delete(e.pointerId);if(PT.size<2)pinch=0;
  if(e.type==='pointerup'&&!drag&&PT.size===0&&PLACE){const g=toGround(pt.p[0],pt.p[1]);PLACE.g=g;onPlace(g[0],g[1])}
  else if(e.type==='pointerup'&&!drag&&PT.size===0){const tp=tapAt(pt.p[0],pt.p[1]);if(!(tp&&funTap(tp))){const id=hit(pt.p[0],pt.p[1]);if(id==='ofi'||id==='bar'||(id&&(id.startsWith('foto')||id.startsWith('sv:')))||(id&&OBI[id]&&vis(OBI[id])))onPick(id);else if(!id)onPick(null)}}
  if(PT.size===0){drag=false;cv.style.cursor='grab'}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(!S||S.ph==='intro')return;e.preventDefault();const q=loc(e);camZoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),q[0],q[1])},{passive:false});
