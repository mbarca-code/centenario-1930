// Dibujo isométrico en canvas 2D. Solo lee el estado; no lo modifica.
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST,FOTOS} from './config.js';
import {S,vis,pct,isDone,depsOk} from './sim.js';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let onPick=()=>{};
export function setPick(f){onPick=f}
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
const HOME={x:0,y:-6,z:1};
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
export function camHome(){Object.assign(camT,HOME);if(RM.matches)Object.assign(cam,camT)}
export function setInsets(o){INS=o;fit()}
const ro=new ResizeObserver(fit);
ro.observe(cv);
// Paleta del universo 1930: de noche ciruela y bordó (tema oscuro), atardecer ámbar y sepia (tema claro).
function palette(){const o=palette0();o.hwD=o.hw.map(c=>mix(c,'#000000',.2));o.corD=mix(o.cor,'#000000',.18);return o}
function palette0(){
  const m=getComputedStyle(document.body).backgroundColor.match(/\d+/g)||[255,255,255];const dark=(+m[0]+ +m[1]+ +m[2])<300;
  return dark?{dark,warn:'#ebbc48',vig:'rgba(8,4,6,.55)',gr:'#4b5a34',so:'#4e3a28',soD:'#37281b',dig:'#6e5236',wa:'#56768c',fd:'#5f4a30',fg:'#4f6b34',fg2:'#5a783b',ct:'#dccfb2',cl:'#b4a688',cr:'#8e8167',wd:'#9c6d3c',gh:'rgba(235,188,72,.5)',lb:'rgba(20,13,11,.94)',li:'#ebbc48',lr:'rgba(235,188,72,.75)',sel:'#ebbc48',tr:'#35462a',tr2:'#425633',tk:'#3e2c1c',sh:'rgba(0,0,0,.32)',rain:'rgba(225,210,185,.45)',tint:'rgba(15,8,12,.32)',post:'#2e241b',glow:'255,214,140',fog:'#1f1814',lila:'#c3a3f5',brz:'#8a6a3a',brzD:'#5e4524',fl:['#3f4a2c','#4a3f2b','#45532f','#504b2f'],fur:'rgba(0,0,0,.28)',fen:'rgba(20,14,10,.55)',shw:'#9a8f7a',shr:'#55575a',trk:'#6e4630',pk:'#435230',pa:'#5e4b35',rd:'#4a3c2e',hw:['#8c7b62','#7d6a52','#9a8a70','#6f6a5c','#86705a'],rf:'#4a3d31',cor:'#a8987c',win:'#2a201a',lit:'#e9b860'}
             :{dark,warn:'#ebbc48',vig:'rgba(70,45,20,.32)',gr:'#97a267',so:'#8a6a45',soD:'#6c5134',dig:'#ad8a5c',wa:'#6f93a8',fd:'#a68559',fg:'#7d9853',fg2:'#8aa65e',ct:'#f0e6d0',cl:'#d5c6a5',cr:'#b0a081',wd:'#b88a52',gh:'rgba(90,60,20,.5)',lb:'rgba(20,13,11,.92)',li:'#ebbc48',lr:'rgba(235,188,72,.75)',sel:'#ebbc48',tr:'#5d783c',tr2:'#6d8946',tk:'#5e4229',sh:'rgba(60,40,20,.22)',rain:'rgba(90,70,50,.45)',tint:'rgba(80,55,30,.16)',post:'#4a3b2c',glow:'255,226,160',fog:'#d9c8a0',lila:'#5d3f8f',brz:'#7a5a2e',brzD:'#4f3a1e',fl:['#a2a96f','#ad9263','#94a462','#b6a874'],fur:'rgba(70,50,30,.28)',fen:'rgba(90,68,42,.55)',shw:'#f1eadb',shr:'#9d9c95',trk:'#b07a52',pk:'#8e9c5e',pa:'#c4a676',rd:'#b0936a',hw:['#efe3c6','#e3cfa6','#d6be95','#eadbbd','#dcc7a2'],rf:'#9c8466',cor:'#f6eedb',win:'#5b4632',lit:'#5b4632'};
}
// Viñeta de los bordes: se dibuja una sola vez en una capa aparte y se reutiliza en cada cuadro (rinde mejor en equipos modestos).
// Ya no hay cielo: el terreno cubre toda la pantalla y se esfuma a lo lejos.
let VG=null,layK='';
function layers(p){
  const k=[W,H,dpr,p.vig].join();if(k===layK)return;layK=k;
  const c=document.createElement('canvas');c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);VG=c;
  const v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,p.vig);x.fillStyle=v;x.fillRect(0,0,W,H);
}
const P=(x,y,z=0)=>[ax+((x-y)*.866-cam.x)*sc,ay+((x+y)*.5-z-cam.y)*sc];
let hl=null;
function grow(id,pts){if(!id)return;const b=HB[id]||(HB[id]=[1e9,1e9,-1e9,-1e9]);for(const[a,c]of pts){b[0]=Math.min(b[0],a);b[1]=Math.min(b[1],c);b[2]=Math.max(b[2],a);b[3]=Math.max(b[3],c)}}
function poly(pts,fill,stroke,lw=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function box(x0,y0,x1,y1,z0,h,c,id){
  const z1=z0+h,R=[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],L=[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],T=[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)];
  poly(R,c.r);poly(L,c.l);poly(T,c.t,hl===id&&id?PAL.sel:null,2);grow(id,[...R,...L,...T]);if(id)HP.push([id,R],[id,L],[id,T]);
}
function ghost(x0,y0,x1,y1,h){
  ctx.save();ctx.setLineDash([4,4]);
  const T=[P(x0,y0,h),P(x1,y0,h),P(x1,y1,h),P(x0,y1,h)];poly(T,null,PAL.gh);
  for(const[x,y]of[[x1,y0],[x1,y1],[x0,y1]]){const a=P(x,y,0),b=P(x,y,h);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
  ctx.restore();
}
function flat(pts,fill,id){const s=pts.map(([x,y])=>P(x,y,0));poly(s,fill);grow(id,s);if(id)HP.push([id,s])}
/* ---------- Torre de los Homenajes ----------
   Fuste esbelto con aletas verticales que sale de la fachada de la Olímpica, nueve balcones (uno por franja de la
   bandera) y una base en proa (el barco de los inmigrantes) con alas horizontales, según la reconstrucción del diseño original de Daniel Thul. La altura es de juego: unas 3,5 veces la Olímpica.
   Se construye por etapas: sube el fuste, después aparecen los balcones y al final la bandera.
   En la proa, la Alegoría de la Victoria de Zorrilla, que nunca se colocó: punteada en lila mientras falta (es el hueco de la saga 1930); en bronce si se coloca. */
const TW={x0:-13.15,x1:-12.35,y0:-.4,y1:.4,H:15};
function tower(p,conc,wood){
  const pr=S.done.torre/OBI.torre.q,T=TW,sh=T.H*Math.min(1,pr/.8),c=pr>=1?conc:wood,fn={t:c.t,l:mix(c.l,'#000000',.15),r:mix(c.r,'#000000',.15)};
  if(pr<1)ghost(T.x0,T.y0,T.x1,T.y1,T.H);
  if(pr>0){
    box(T.x0,T.y0,T.x1,T.y1,0,sh,c,'torre');
    const fh=sh*.92;box(T.x1,-.3,T.x1+.24,-.18,0,fh,fn,'torre');box(T.x1,.18,T.x1+.24,.3,0,fh,fn,'torre');box(-12.81,T.y1,-12.69,T.y1+.24,0,fh,fn,'torre');
    if(sh>5.3)box(T.x0-.15,-1.75,T.x1+.1,1.75,5.12,.16,fn,'torre');
    const nb=pr>=1?9:Math.floor(Math.max(0,pr-.8)/.2*9.99);
    for(let i=0;i<nb;i++)box(T.x0-.14,T.y0-.14,T.x1+.14,T.y1+.14,T.H*.6+i*T.H*.036,.08,c,'torre');
    if(pr>=1){box(T.x0-.1,T.y0-.1,T.x1+.1,T.y1+.1,T.H,.35,conc,'torre');
      const s=P(-12.75,0,T.H+.35),e=P(-12.75,0,T.H+3.2);ctx.strokeStyle='#666';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();
      ctx.fillStyle='#74acdf';ctx.fillRect(e[0],e[1],sc*1.3,sc*.8);ctx.fillStyle='#fff';ctx.fillRect(e[0],e[1]+sc*.27,sc*1.3,sc*.26)}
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
   laterales: Olímpica al este (−x, con la torre) y América al oeste (+x). Así el orden coincide con el real, sin espejo. */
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
    for(let i=0;i<s.n;i++){const q=[ovp(th(i),d0),ovp(th(i+1),d0),ovp(th(i+1),d1),ovp(th(i),d1)],key=keyOf(q);mk=Math.max(mk,key);SEG[id].push({q,h,j,key})}
    const ring=[];for(let i=0;i<=s.n;i++)ring.push(ovp(th(i),d0));for(let i=s.n;i>=0;i--)ring.push(ovp(th(i),d1));GH[id].push({ring,h,key:mk+.02})}}
// Esquinas (Accesos): un tramo de fachada que une las tribunas por fuera, con un portón grande.
const FAC=[45,135,225,315].map(c=>{const q=[ovp((c-5)*D2R,OV.dep-.45),ovp((c+5)*D2R,OV.dep-.45),ovp((c+5)*D2R,OV.dep),ovp((c-5)*D2R,OV.dep)];return {c,q,key:keyOf(q)}});
const FACH=3;
const LAMPS=[[-12.8,-15.7],[12.8,-15.7],[-12.8,15.7],[12.8,15.7]];
const FOOT=Array.from({length:36},(_,i)=>ovp(i*10*D2R,OV.dep+.9));
// Prisma de base cualquiera (cuatro puntos): dibuja las caras que miran a la cámara y la tapa.
function prism(q,z0,z1,c,id){
  let ar=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];ar+=a[0]*b[1]-b[0]*a[1]}const sg=ar>0?1:-1,pts=[],vis=[];
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],nx=(b[1]-a[1])*sg,ny=-(b[0]-a[0])*sg;if(nx+ny<=0)continue;
    const f=[P(a[0],a[1],z0),P(b[0],b[1],z0),P(b[0],b[1],z1),P(a[0],a[1],z1)],col=nx>ny?c.r:c.l;poly(f,col,col,.8);pts.push(...f);vis.push(i);if(id)HP.push([id,f])}
  const tc=hl===id&&id?mix(c.t,PAL.sel,.45):c.t,T=q.map(([x,y])=>P(x,y,z1));poly(T,tc,tc,.8);pts.push(...T);grow(id,pts);if(id)HP.push([id,T]);return vis;
}
const inQ=(q,u,v)=>{const a=[q[0][0]+(q[1][0]-q[0][0])*u,q[0][1]+(q[1][1]-q[0][1])*u],b=[q[3][0]+(q[2][0]-q[3][0])*u,q[3][1]+(q[2][1]-q[3][1])*u];return [a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]};
const CREEK=[[-17,-3],[-11,-1],[-5,-6],[1,-3],[7,-8],[12,-5],[17,-7]];
const hsh=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
/* ---------- el mapa alrededor de la obra ----------
   Inspirado en las fotos aéreas de la obra (1930): la obra rodeada por un obrador de tierra removida,
   galpones y pilas de madera; caminos de tierra anchos y curvos; del lado opuesto a la torre, el parque
   con árboles en grupos y la pista de atletismo; atrás, terrenos loteados, casas blancas bajas y la ciudad.
   Las posiciones son de juego (no es un plano). Se arma una sola vez con un azar fijo que no toca la semilla de la partida. */
const MH=MAP.half,RR=23.2,TRK={x:28.8,y:4,a:3.9,b:7.6};
const PARK=[],HOUSES=[],FIELDS=[],OTREES=[],OHOUSES=[],INPARC=[];
// Caminos: [ancho, color ('rd' tierra, 'pa' sendero del parque), tramos M/L/Q en coordenadas del terreno]
const ROADS=[
  [1.5,'rd',[['M',0,-RR],['L',RR-6,-RR],['Q',RR,-RR,RR,-RR+6],['L',RR,RR-6],['Q',RR,RR,RR-6,RR],['L',-RR+6,RR],['Q',-RR,RR,-RR,RR-6],['L',-RR,-RR+6],['Q',-RR,-RR,-RR+6,-RR],['L',0,-RR]]],
  [1.9,'rd',[['M',-MH,-28.5],['L',MH,-28.5]]],
  [1.9,'rd',[['M',-28.5,-MH],['L',-28.5,MH]]],
  [1.3,'rd',[['M',0,-RR],['L',0,-28.5]]],
  [1.3,'rd',[['M',-RR,2],['L',-28.5,2]]],
  [1.1,'pa',[['M',10,RR],['Q',14,29,6,MH]]],
  [1.1,'pa',[['M',RR,14],['Q',25.5,13.5,25.6,10.5]]],
  [1.1,'pa',[['M',RR-2,RR],['Q',28,27,MH,30]]],
  [1.1,'pa',[['M',RR,-12],['Q',27,-14,MH,-21]]]
];
// Camino que rodea la pista: polígono cerrado alrededor del óvalo.
const LOOP=Array.from({length:28},(_,i)=>{const a=i/28*6.283;return[TRK.x+Math.cos(a)*(TRK.a+1.5),TRK.y+Math.sin(a)*(TRK.b+1.5)]});
const OUTCREEK=[[17,-7],[20.5,-9.2],[24,-8.4],[27.5,-11],[31,-10.6],[MH,-12.5]];
// Obrador: galpones (paredes blancas, techo de chapa), pilas de madera y grúas de celosía.
const SHEDS=[[-8,-20.9,-5,-18.7],[-2,-20.9,1.4,-18.7],[6,-20.9,8.8,-18.7],[-6,18.7,-3.2,20.9],[4,18.7,7.2,20.9],[18.7,-6,20.9,-3],[18.7,5,20.9,8.6],[-20.9,4,-18.7,7]].map(([x0,y0,x1,y1],i)=>({x0,y0,x1,y1,h:1+.25*(i%3)}));
const TIMBER=[[-19.6,-12],[19.4,12],[-12,19.6],[12,-19.8],[20,-12.6],[-19.8,12.5]];
const DERR=[[19.9,1.4],[-3.4,-20.2]];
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
  // Casas blancas bajas del otro lado de los dos caminos rectos, con huecos.
  for(const side of[0,1]){let t=-33;while(t<30){const w=2+r()*1.4;if(r()<.62){const d0=30.4,d1=d0+2+r()*1.2;HOUSES.push(side?{x0:-d1,y0:t,x1:-d0,y1:t+w}:{x0:t,y0:-d1,x1:t+w,y1:-d0});const h=HOUSES[HOUSES.length-1];h.h=1.1+r()*.7;h.c=Math.floor(r()*5);h.k=r()}t+=w+.4+r()*2}}
  // Terrenos loteados entre el camino que rodea la obra y los caminos rectos (atrás y a la izquierda), y al frente a la izquierda.
  const lots=(ax,u0,u1,t0,t1)=>{let t=t0;while(t<t1-1){const w=Math.min(t1-t,3+r()*4);INPARC.push(ax==='x'?{x0:t,y0:u0,x1:t+w,y1:u1,t:r()<.5?0:3,fen:r()<.7}:{x0:u0,y0:t,x1:u1,y1:t+w,t:r()<.5?0:3,fen:r()<.7});t+=w}};
  lots('x',-27.5,-24.1,-27.5,RR-.5);lots('y',-27.5,-24.1,-23.5,27.5);
  for(let x=-27.5;x<-1;){const w=4+r()*4;INPARC.push({x0:x,y0:24.3,x1:Math.min(-1,x+w),y1:MH-.6,t:Math.floor(r()*4),fen:r()<.6});x+=w}
  for(let i=0;i<4;i++){const x=-24+i*5.5+r()*2,y=27+r()*4;HOUSES.push({x0:x,y0:y,x1:x+2.2,y1:y+1.8,h:1.1+r()*.5,c:Math.floor(r()*5),k:r()})}
  // Afuera de la zona navegable, hasta 105 de distancia y cada vez más esfumado:
  // atrás, la ciudad de casas bajas en manzanas; adelante y a los costados, chacras con alguna casa.
  for(let x0=-105;x0<105;x0+=14)for(let y0=-105;y0<105;y0+=14){
    if(x0>=-MH&&x0<MH&&y0>=-MH&&y0<MH)continue;
    const cx=x0+7,cy=y0+7,f=Math.min(1,(Math.max(Math.abs(cx),Math.abs(cy))-MH)/60);
    if(cx+cy<-14&&r()<.92){
      FIELDS.push({x0,y0,f,u:true,k:''});
      if(f<.6)for(const s of[0,1,2,3])for(let t=.9;t<12.5;){const w=2.2+r()*2.4;if(t+w>13.1)break;const d=2.2+r()*.8,a=1-f*.9;
        const b=s===0?{x0:x0+t,y0:y0+.9,x1:x0+t+w,y1:y0+.9+d}:s===1?{x0:x0+t,y0:y0+13.1-d,x1:x0+t+w,y1:y0+13.1}:s===2?{x0:x0+.9,y0:y0+t,x1:x0+.9+d,y1:y0+t+w}:{x0:x0+13.1-d,y0:y0+t,x1:x0+13.1,y1:y0+t+w};
        if((s<2)||(t>3.2&&t+w<10))OHOUSES.push({...b,h:1+r()*.8,c:Math.floor(r()*5),k:r(),a,nw:true});t+=w+.3}
      continue;
    }
    const dx=r()<.5,m=1+Math.floor(r()*3),st=[];
    let a=0;for(let i=0;i<m;i++){const b=i===m-1?14:a+14/m*(.75+r()*.5);st.push({a,b,t:Math.floor(r()*4),fen:r()<.4});a=b}
    FIELDS.push({x0,y0,f,dx,st,k:''});
    if(r()<.2)for(let i=0,q=3+Math.floor(r()*4);i<q;i++)OTREES.push([x0+2+r()*10,y0+2+r()*10,.9+r()*.4,0,1-f*.9]);
    if(r()<.18&&f<.8){const hx=x0+2+r()*8,hy=y0+2+r()*8;OHOUSES.push({x0:hx,y0:hy,x1:hx+2.4,y1:hy+1.9,h:1.1,c:Math.floor(r()*5),k:r(),a:1-f*.9,nw:true})}
  }
})();
// Chacras: parcela plana; las aradas y sembradas (t 1 y 2) con surcos; algunas con alambrado.
function fields(p){
  const Q=(x0,y0,x1,y1)=>[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)];
  for(const c of FIELDS){
    if(!onS(c.x0+7,c.y0+7))continue;
    if(c.k!==p.fog){c.rc=mix(p.rd,p.fog,c.f*.95);if(c.u)c.bc=mix(p.hw[1],p.fog,c.f*.95);else for(const s of c.st)s.cc=mix(p.fl[s.t],p.fog,c.f*.95);c.k=p.fog}
    poly(Q(c.x0,c.y0,c.x0+14,c.y0+14),c.rc);
    // Manzana de ciudad: de cerca, las casas se dibujan aparte; de lejos, solo la mancha clara de los techos.
    if(c.u){if(c.f>=.6)poly(Q(c.x0+.9,c.y0+.9,c.x0+13.1,c.y0+13.1),c.bc);continue}
    for(const s of c.st){
      // La parcela va de a hasta b a lo ancho; los surcos corren a lo largo.
      const[x0,y0,x1,y1]=c.dx?[c.x0+s.a+.3,c.y0+.5,c.x0+s.b-.3,c.y0+13.5]:[c.x0+.5,c.y0+s.a+.3,c.x0+13.5,c.y0+s.b-.3],q=Q(x0,y0,x1,y1);
      poly(q,s.cc);ctx.globalAlpha=1-c.f*.95;
      if(s.t===1||s.t===2){ctx.strokeStyle=p.fur;ctx.lineWidth=1;ctx.beginPath();const w=c.dx?x1-x0:y1-y0;for(let v=.6;v<w-.3;v+=.9){const a=c.dx?P(x0+v,y0+.2):P(x0+.2,y0+v),b=c.dx?P(x0+v,y1-.2):P(x1-.2,y0+v);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke()}
      if(s.fen)poly(q,null,p.fen,1);ctx.globalAlpha=1;
    }
  }
}
// ¿Cae en pantalla? Lo que queda afuera no se dibuja (rinde mejor en equipos modestos).
const onS=(x,y)=>{const[a,b]=P(x,y,0),m=sc*5;return a>-m&&a<W+m&&b>-m*.3&&b<H+m*1.2};
// Ropa de trabajo de época: camisas de lienzo crudo, gris y marrón; pantalón oscuro y gorra.
const shirt=['#e6dcc6','#6b6e74','#7a5a3a','#c4b394','#55604c'];
function worker(x,y,z,k,t){
  const bob=RM.matches||t==null?0:Math.sin(t/180+k*1.7)*sc*.06;const [sx,sy]=P(x,y,z);const u=Math.max(1.6,sc*.13);
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.6,u*.6,0,0,7);ctx.fill();
  ctx.fillStyle='#352c23';ctx.fillRect(sx-u*.7,sy-u*2.2,u*.55,u*2.2);ctx.fillRect(sx+u*.15,sy-u*2.2,u*.55,u*2.2);
  ctx.fillStyle=shirt[k%5];ctx.fillRect(sx-u,sy-u*4.6+bob,u*2,u*2.6);
  ctx.fillStyle='#d6a882';ctx.beginPath();ctx.arc(sx,sy-u*5.4+bob,u*.85,0,7);ctx.fill();
  ctx.fillStyle='#3b3128';ctx.fillRect(sx-u*.9,sy-u*6.35+bob,u*1.8,u*.7);ctx.fillRect(sx-u*.9,sy-u*5.85+bob,u*2.3,u*.3);
}
// Mientras se planifica, las cuadrillas asignadas esperan quietas en su obra: así se ve el plan antes del lunes.
// Cada obrero entra en la lista de dibujo con su propia profundidad, para quedar delante o detrás de lo que corresponde.
function crew(id,t,out){
  const st=S.stat[id]||'',o=OBI[id];if(!S.a[id])return;
  if(S.ciclo&&S.fase==='plan'){if(isDone(o)||S.done[id]>=o.q-1e-6||!depsOk(o))return;t=null}
  else if(!/^Trabajando/.test(st))return;
  const n=Math.min(12,S.a[id]*2),pr=Math.min(1,S.done[id]/o.q);
  for(let k=0;k<n;k++){
    const r1=hsh(k+id.length*13),r2=hsh(k*3.1+id.charCodeAt(0)),r3=hsh(k*5.7+id.length);let x,y,z=0,key=null;
    if(SEG[id]){const sg=SEG[id][Math.floor(r1*SEG[id].length)];[x,y]=inQ(sg.q,r2,.2+.6*r3);z=sg.h*pr;key=sg.key+.01}
    else if(id==='torre'){x=-13.3+r1*.6;y=-1.5+r2*3}
    else if(id==='acc'){const f=FAC[k%4];[x,y]=ovp((f.c-4+8*r1)*D2R,(OV.dep-.6)*r2)}
    else if(id==='campo'){x=-5.5+11*r1;y=-8+16*r2}
    else if(id==='cim'){const L=Object.values(SEG).flat(),sg=L[Math.floor(r1*L.length)];[x,y]=inQ(sg.q,r2,r3);z=.25}
    else{x=-10+20*r1;y=-12+24*r2}
    out.push([key??x+y+.05,()=>worker(x,y,z,k,t)]);
  }
}
// Árbol común (copa redonda) o eucalipto (v=1: tronco alto y copa alargada). k es el tamaño.
function tree(x,y,k=1,v=0){if(!onS(x,y))return;const [sx,sy]=P(x,y,0),u=sc*k,r=u*1.1,th=v?2.4:1.4,cy=sy-u*(v?3.1:2);ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx+r*.3,sy,r*1.1,r*.45,0,0,7);ctx.fill();ctx.fillStyle=PAL.tk;ctx.fillRect(sx-u*.12,sy-u*th,u*.24,u*th);ctx.fillStyle=PAL.tr;ctx.beginPath();if(v)ctx.ellipse(sx,cy,r*.7,r*1.3,0,0,7);else ctx.arc(sx,cy,r,0,7);ctx.fill();ctx.fillStyle=PAL.tr2;ctx.beginPath();ctx.arc(sx-r*.3,cy-u*(v?.5:.3),r*.55,0,7);ctx.fill()}
// Casa baja de azotea con pretil y ventanas; de noche (tema oscuro) algunas tienen luz.
function house(h){
  if(!onS((h.x0+h.x1)/2,(h.y0+h.y1)/2))return;const p=PAL;if(h.a!=null)ctx.globalAlpha=h.a;
  box(h.x0,h.y0,h.x1,h.y1,0,h.h,{t:p.rf,l:p.hw[h.c],r:p.hwD[h.c]});
  box(h.x0-.1,h.y0-.1,h.x1+.1,h.y1+.1,h.h,.22,{t:p.rf,l:p.cor,r:p.corD});
  if(h.nw){ctx.globalAlpha=1;return}
  ctx.fillStyle=p.dark&&h.k>.55?p.lit:p.win;const z0=h.h*.38,z1=h.h*.7;
  for(let i=0,n=Math.max(1,Math.floor((h.y1-h.y0)/1.1));i<n;i++){const c=h.y0+(h.y1-h.y0)*(i+.5)/n;poly([P(h.x1,c-.22,z0),P(h.x1,c+.22,z0),P(h.x1,c+.22,z1),P(h.x1,c-.22,z1)],ctx.fillStyle)}
  for(let i=0,n=Math.max(1,Math.floor((h.x1-h.x0)/1.1));i<n;i++){const c=h.x0+(h.x1-h.x0)*(i+.5)/n;poly([P(c-.22,h.y1,z0),P(c+.22,h.y1,z0),P(c+.22,h.y1,z1),P(c-.22,h.y1,z1)],ctx.fillStyle)}
}
// Galpón de obra: paredes blancas, techo de chapa y una puerta oscura.
function shed(h){
  if(!onS((h.x0+h.x1)/2,(h.y0+h.y1)/2))return;const p=PAL;
  box(h.x0,h.y0,h.x1,h.y1,0,h.h,{t:p.shr,l:p.shw,r:mix(p.shw,'#000000',.2)});
  const c=(h.y0+h.y1)/2;poly([P(h.x1,c-.3,0),P(h.x1,c+.3,0),P(h.x1,c+.3,h.h*.7),P(h.x1,c-.3,h.h*.7)],p.win);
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
  const p=PAL,o=OFI,wd={t:p.wd,l:mix(p.wd,'#000000',.12),r:mix(p.wd,'#000000',.3)};
  box(o.x0,o.y0,o.x1,o.y1,0,o.h,wd,'ofi');
  const cy=(o.y0+o.y1)/2,rz=o.h+.9,rf=p.dark?'#5a3b25':'#7c5434';
  const R1=[P(o.x1+.15,o.y0-.15,o.h),P(o.x1+.15,o.y1+.15,o.h),P((o.x0+o.x1)/2,o.y1+.15,rz),P((o.x0+o.x1)/2,o.y0-.15,rz)];
  const G=[P(o.x0-.15,o.y1+.15,o.h),P(o.x1+.15,o.y1+.15,o.h),P((o.x0+o.x1)/2,o.y1+.15,rz)];
  poly(G,wd.l);poly(R1,rf,ofiOpen||hl==='ofi'?PAL.sel:null,2);HP.push(['ofi',R1],['ofi',G]);
  poly([P(o.x1,cy-.35,0),P(o.x1,cy+.35,0),P(o.x1,cy+.35,o.h*.72),P(o.x1,cy-.35,o.h*.72)],p.win);
  for(const y of [o.y0+.5,o.y1-.5])poly([P(o.x1,y-.25,.6),P(o.x1,y+.25,.6),P(o.x1,y+.25,1.1),P(o.x1,y-.25,1.1)],p.dark?p.lit:'#3b2c20');
  grow('ofi',[...R1,...G,P(o.x0,o.y0,0),P(o.x1,o.y1,0)]);
}
// Cartel de la oficina: placa Art Deco con letra dorada, como las etiquetas de las obras pero fija.
function ofiSign(){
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
function timber(x,y){if(!onS(x,y))return;const c={t:PAL.wd,l:mix(PAL.wd,'#000000',.15),r:mix(PAL.wd,'#000000',.3)};box(x,y,x+1.4,y+.7,0,.3,c);box(x+.15,y+.08,x+1.25,y+.62,.3,.25,c)}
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
function lamp(x,y,on){const a=P(x,y,0),b=P(x,y,6.5);ctx.strokeStyle=PAL.post;ctx.lineWidth=Math.max(1.5,sc*.15);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle=PAL.post;ctx.fillRect(b[0]-sc*.5,b[1]-sc*.3,sc,sc*.5);
  if(on){const g=ctx.createRadialGradient(b[0],b[1],0,b[0],b[1],sc*3);g.addColorStop(0,`rgba(${PAL.glow},.85)`);g.addColorStop(1,`rgba(${PAL.glow},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(b[0],b[1],sc*3,0,7);ctx.fill()}}
function label(id,x,y,z,t){
  // Etiqueta Art Deco: placa oscura con filete dorado y letra espaciada en mayúsculas.
  const o=OBI[id],on=S.sel===id;ctx.font=`700 ${Math.max(11,Math.min(13,sc*.7))}px "Josefin Sans",sans-serif`;if('letterSpacing' in ctx)ctx.letterSpacing='1px';
  const txt=`${o.sh} ${Math.floor(pct(o)*100)}%`.toUpperCase(),w=ctx.measureText(txt).width+20,h=24;let[sx,sy]=P(x,y,z);sy-=h/2+4;
  sx=Math.max(w/2+4,Math.min(W-w/2-4,sx));
  ctx.fillStyle=on?PAL.sel:PAL.lb;ctx.fillRect(sx-w/2,sy-h/2,w,h);
  ctx.strokeStyle=on?'#1c1305':PAL.lr;ctx.lineWidth=1;ctx.strokeRect(sx-w/2+2.5,sy-h/2+2.5,w-5,h-5);
  ctx.fillStyle=on?'#1c1305':PAL.li;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,sx,sy+1.5);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  if(on){ANC.id=id;ANC.x=sx;ANC.y=sy-h/2}
  LB.push([id,sx-w/2,sy-h/2,sx+w/2,sy+h/2]);
}
let drops=[];
export function draw(t){
  if(!W||!H||!S)return;
  // La cámara se acerca suave a su destino (botones y teclado); al arrastrar o con la rueda va directo.
  const dt=Math.min(100,t-lastT);lastT=t;const e=Math.min(1,dt/90);for(const k of['x','y','z'])cam[k]+=(camT[k]-cam[k])*e;
  sc=sb*cam.z;
  if(!PAL||t-palT>1500){PAL=palette();palT=t}
  const p=PAL;HB={};LB=[];HP=[];hl=S.sel;ANC.id=null;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  layers(p);ctx.fillStyle=p.fog;ctx.fillRect(0,0,W,H);fields(p);
  hl=null;
  const sq=(a,c)=>flat([[-a,-a],[a,-a],[a,a],[-a,a]],c);
  sq(MH,p.pk);
  for(const c of INPARC){const q=[[c.x0,c.y0],[c.x1,c.y0],[c.x1,c.y1],[c.x0,c.y1]].map(([x,y])=>P(x,y,0));poly(q,p.fl[c.t],c.fen?p.fen:null,1)}
  sq(21.6,mix(p.dig,p.pk,.4));
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle=p.wa;ctx.lineWidth=Math.max(2,sc*.4);ctx.beginPath();OUTCREEK.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.stroke();
  for(const[w,c,seg]of ROADS){ctx.strokeStyle=p[c];ctx.lineWidth=Math.max(1.5,w*sc*.8);ctx.beginPath();for(const g of seg){if(g[0]==='Q'){const a=P(g[1],g[2],0),b=P(g[3],g[4],0);ctx.quadraticCurveTo(a[0],a[1],b[0],b[1])}else{const a=P(g[1],g[2],0);g[0]==='M'?ctx.moveTo(a[0],a[1]):ctx.lineTo(a[0],a[1])}}ctx.stroke()}
  ctx.strokeStyle=p.pa;ctx.lineWidth=Math.max(1.5,sc*.85);ctx.beginPath();LOOP.forEach(([x,y],i)=>{const q=P(x,y,0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])});ctx.closePath();ctx.stroke();
  const ell=(a,b)=>Array.from({length:32},(_,i)=>{const t=i/32*6.283;return P(TRK.x+Math.cos(t)*a,TRK.y+Math.sin(t)*b,0)});
  poly(ell(TRK.a,TRK.b),p.trk);poly(ell(TRK.a-.8,TRK.b-.8),p.pk);
  sq(17,p.gr);hl=S.sel;
  const tp=S.done.tierra/OBI.tierra.q;
  ctx.globalAlpha=.35+.65*tp;flat(FOOT,p.dig,'tierra');ctx.globalAlpha=1;
  if(tp<1){ctx.globalAlpha=1-tp;ctx.strokeStyle=p.wa;ctx.lineWidth=Math.max(2,sc*.45);ctx.lineCap='round';ctx.beginPath();CREEK.forEach(([x,y],i)=>{const s=P(x,y,0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.stroke();ctx.globalAlpha=1}
  if(S.sel==='tierra'){poly(FOOT.map(([x,y])=>P(x,y,0)),null,p.sel,2)}
  const cp=S.done.cim/OBI.cim.q;
  if(cp>0){ctx.globalAlpha=Math.min(1,.25+cp);const O=FOOT.map(([x,y])=>P(x*(OV.a+OV.dep+.15)/(OV.a+OV.dep+.9),y*(OV.b+OV.dep+.15)/(OV.b+OV.dep+.9),.25)),I=Array.from({length:36},(_,i)=>{const[x,y]=ovp(i*10*D2R,-.15);return P(x,y,.25)});
    ctx.beginPath();O.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();I.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();
    ctx.fillStyle=hl==='cim'?mix(p.cr,p.sel,.4):p.cr;ctx.fill('evenodd');grow('cim',O);HP.push(['cim',O]);ctx.globalAlpha=1}
  if(tp>=1){
    const dp=S.done.campo/OBI.campo.q,gp=S.grow/GROW;
    const F=[[-6.3,-8.7],[6.3,-8.7],[6.3,8.7],[-6.3,8.7]];
    flat(F,gp>0?mix(p.fd,p.fg,gp):p.fd,'campo');
    if(dp>0&&gp<1){ctx.strokeStyle='rgba(120,120,120,.6)';ctx.lineWidth=1;const n=Math.floor(14*dp);for(let i=0;i<n;i++){const y=-8.2+i*1.2;const a=P(-6,y,0),b=P(6,y,0);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
    if(gp>=1){for(let i=0;i<6;i++){if(i%2)continue;flat([[-6.3,-8.7+i*2.9],[6.3,-8.7+i*2.9],[6.3,-5.8+i*2.9],[-6.3,-5.8+i*2.9]],p.fg2)}
      ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,sc*.08);const L=a=>{ctx.beginPath();a.forEach(([x,y],i)=>{const s=P(x,y,.01);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.stroke()};
      L([[-5.8,-8.2],[5.8,-8.2],[5.8,8.2],[-5.8,8.2],[-5.8,-8.2]]);L([[-5.8,0],[5.8,0]]);L(Array.from({length:25},(_,i)=>[Math.cos(i/24*6.283)*1.6,Math.sin(i/24*6.283)*1.6]));
      L([[-3,-8.2],[-3,-5.8],[3,-5.8],[3,-8.2]]);L([[-3,8.2],[-3,5.8],[3,5.8],[3,8.2]])}
    if(S.sel==='campo')poly(F.map(([x,y])=>P(x,y,0)),null,p.sel,2);
  }
  const conc={t:p.ct,l:p.cl,r:p.cr},wood={t:p.wd,l:p.cl,r:p.cr};
  const items=[];
  for(const[x,y,k,v]of PARK)items.push([x+y,()=>tree(x,y,k,v)]);
  for(const[x,y,k,v,a]of OTREES)items.push([x+y,()=>{ctx.globalAlpha=a;tree(x,y,k,v);ctx.globalAlpha=1}]);
  for(const h of HOUSES)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>house(h)]);
  for(const h of OHOUSES)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>house(h)]);
  for(const h of SHEDS)items.push([(h.x0+h.x1+h.y0+h.y1)/2,()=>shed(h)]);
  items.push([(OFI.x0+OFI.x1+OFI.y0+OFI.y1)/2,()=>office()]);
  for(const[x,y]of TIMBER)items.push([x+y+1,()=>timber(x,y)]);
  for(const[x,y]of DERR)items.push([x+y,()=>derrick(x,y)]);
  const ng=tp<.85?Math.ceil(10*(1-tp/.85)):0;
  for(let k=0;k<ng;k++){const x=-13+26*hsh(k*7.3+1),y=-13+26*hsh(k*3.7+9);items.push([x+y,()=>goat(x,y,k,t)])}
  if(S.ph!=='intro'&&dateOf(S.d).getDay()===0)for(let k=0;k<18;k++){const a=k<10,x=a?-9+k*2+hsh(k)*.8:17.9+hsh(k)*.5,y=a?17.9+hsh(k+3)*.5:-8+(k-10)*2+hsh(k+5)*.8;items.push([x+y,()=>person(x,y,k)])}
  for(const[x,y]of LAMPS)items.push([x+y+.5,()=>lamp(x,y,S.refl&&S.tur>1)]);
  items.push([-12.75,()=>tower(p,conc,wood)],[-9.6,()=>prow(p,conc,wood,t)]);
  // Tribunas: cada tramo es un elemento con su profundidad; lo que falta construir se ve como contorno punteado.
  for(const id in SEG){const pr=S.done[id]/OBI[id].q,c=pr>=1?conc:wood;
    for(const sg of SEG[id])items.push([sg.key,()=>{if(pr>0)prism(sg.q,0,sg.h*pr,c,id);else{const g=sg.q.map(([x,y])=>P(x,y,0)),u=sg.q.map(([x,y])=>P(x,y,sg.h));grow(id,[...g,...u]);HP.push([id,g],[id,u])}}]);
    if(pr<1)for(const g of GH[id])items.push([g.key,()=>{ctx.save();ctx.setLineDash([4,4]);poly(g.ring.map(([x,y])=>P(x,y,g.h)),null,PAL.gh);ctx.restore()}])}
  // Accesos: la fachada de cada esquina, con su portón; en el hueco de adentro pasan camiones y ambulancias.
  {const pr=S.done.acc/OBI.acc.q,c=pr>=1?conc:wood,gate=p.post;
    for(const f of FAC)items.push([f.key,()=>{const h=FACH*pr;
      if(pr>0){const vis=prism(f.q,0,h,c,'acc');
        for(const i of vis){if(i!==0&&i!==2)continue;const a=f.q[i],b=f.q[(i+1)%4],m=(u,z)=>P(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z),gh=Math.min(h*.8,1.7);poly([m(.22,0),m(.78,0),m(.78,gh),m(.22,gh)],gate)}}
      else{const g=f.q.map(([x,y])=>P(x,y,0)),u=f.q.map(([x,y])=>P(x,y,FACH));grow('acc',[...g,...u]);HP.push(['acc',g],['acc',u])}
      if(pr<1){ctx.save();ctx.setLineDash([4,4]);poly(f.q.map(([x,y])=>P(x,y,FACH)),null,PAL.gh);ctx.restore()}}])}
  for(const id of ['tierra','cim','campo','torre','acc','oli','ame','col','ams'])crew(id,t,items);
  if(S.arco&&S.arco.st==='guardado')items.push([16.6+3.1,arcoGuardado]);
  items.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
  const w=S.wx[Math.max(0,S.d-1)];
  if(w&&w.r&&S.ph!=='intro'){ctx.fillStyle=p.tint;ctx.fillRect(0,0,W,H);
    if(drops.length!==90)drops=Array.from({length:90},()=>[Math.random(),Math.random()]);
    ctx.strokeStyle=p.rain;ctx.lineWidth=1;ctx.beginPath();const sp=RM.matches?0:t/900;
    for(const d of drops){const x=d[0]*W,y=((d[1]+sp)%1)*H;ctx.moveTo(x,y);ctx.lineTo(x-3,y+12)}ctx.stroke()}
  ctx.drawImage(VG,0,0,W,H);
  fotos(t);
  const showL=o=>S.sel===o.id||(S.a[o.id]>0&&!isDone(o))||(pct(o)>0&&!isDone(o));
  const AN={tierra:[0,0,0],cim:[...ovp(250*D2R,OV.dep/2),.4],campo:[0,0,0],oli:[-(OV.a+1.6),5,4.6],ame:[OV.a+2,0,3.9],col:[0,OV.b+2,3.2],ams:[0,-(OV.b+2),3.2],torre:[-12.75,0,10],acc:[...ovp(45*D2R,OV.dep),2.8]};
  ofiSign();
  for(const o of OB){if(!vis(o))continue;if(o.id==='tierra'&&tp>=1&&S.sel!=='tierra')continue;if(o.id==='campo'&&tp<1)continue;if(o.id==='tierra'&&tp>=1)continue;if(showL(o)){const a=AN[o.id];label(o.id,a[0],a[1],o.id==='torre'?TW.H*Math.max(.1,Math.min(1,S.done.torre/OBI.torre.q/.8))+1:a[2],t)}}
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
  if(!pt){cv.style.cursor=hit(q[0],q[1])?'pointer':'grab';return}
  if(PT.size===2){pt.p=q;const[a,b]=[...PT.values()],d=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]);if(pinch>0)camZoom(d/pinch,(a.p[0]+b.p[0])/2,(a.p[1]+b.p[1])/2);pinch=d;drag=true;return}
  if(!drag&&Math.hypot(q[0]-pt.s[0],q[1]-pt.s[1])>6)drag=true;
  if(drag){camPan(q[0]-pt.p[0],q[1]-pt.p[1]);cv.style.cursor='grabbing'}pt.p=q;
});
const up=e=>{const pt=PT.get(e.pointerId);if(!pt)return;PT.delete(e.pointerId);if(PT.size<2)pinch=0;
  if(e.type==='pointerup'&&!drag&&PT.size===0){const id=hit(pt.p[0],pt.p[1]);if(id==='ofi'||(id&&id.startsWith('foto'))||(id&&OBI[id]&&vis(OBI[id])))onPick(id);else if(!id)onPick(null)}
  if(PT.size===0){drag=false;cv.style.cursor='grab'}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(!S||S.ph==='intro')return;e.preventDefault();const q=loc(e);camZoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),q[0],q[1])},{passive:false});
