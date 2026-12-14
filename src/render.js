// Dibujo isométrico en canvas 2D. Solo lee el estado; no lo modifica.
import {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST} from './config.js';
import {S,vis,pct,isDone} from './sim.js';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let onPick=()=>{};
export function setPick(f){onPick=f}
const cv=document.querySelector('#cv'),ctx=cv.getContext('2d');
let W=0,H=0,dpr=1,sc=10,ox=0,oy=0,PAL=null,palT=0,HB={},LB=[];
const ro=new ResizeObserver(()=>{const r=cv.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);const pd=innerWidth<=600?6:56;sc=Math.max(4,Math.min(W*(pd<10?1:.95)/(pd<10?54:58.9),(H-2*pd)/45));ox=W/2;oy=pd+(H-2*pd)/2+6*sc});
ro.observe(cv);
function palette(){
  const m=getComputedStyle(document.body).backgroundColor.match(/\d+/g)||[255,255,255];const dark=(+m[0]+ +m[1]+ +m[2])<300;
  return dark?{b1:'#0d1c2b',b2:'#1d3850',gr:'#3f6b3a',grS:'#2e5230',so:'#5c4630',soD:'#433322',dig:'#7a5c3c',wa:'#3d7fb5',fd:'#6b5434',fg:'#3d7a3a',fg2:'#468544',ct:'#b9b6ae',cl:'#9d998f',cr:'#7f7b72',wd:'#a8763f',gh:'rgba(220,235,250,.4)',lb:'rgba(14,22,30,.92)',li:'#e8eef4',sel:'#f6b800',tr:'#2f5f2c',tr2:'#3b7337',tk:'#4a3420',sh:'rgba(0,0,0,.28)',rain:'rgba(190,215,240,.55)',tint:'rgba(10,20,35,.28)'}
             :{b1:'#a9d0f0',b2:'#e4f0fa',gr:'#86b86e',grS:'#6a9a56',so:'#8a6b47',soD:'#6d5236',dig:'#b08a5c',wa:'#5aa0d6',fd:'#a07d50',fg:'#4f9a4a',fg2:'#5aa653',ct:'#ebe8e1',cl:'#d3cec4',cr:'#aea89c',wd:'#c58f52',gh:'rgba(30,50,70,.38)',lb:'rgba(255,255,255,.94)',li:'#13202c',sel:'#f6b800',tr:'#3f7d3a',tr2:'#509347',tk:'#6b4a2b',sh:'rgba(30,40,20,.2)',rain:'rgba(70,100,130,.5)',tint:'rgba(50,70,90,.16)'};
}
const P=(x,y,z=0)=>[ox+(x-y)*sc*.866,oy+(x+y)*sc*.5-z*sc];
let hl=null;
function grow(id,pts){if(!id)return;const b=HB[id]||(HB[id]=[1e9,1e9,-1e9,-1e9]);for(const[a,c]of pts){b[0]=Math.min(b[0],a);b[1]=Math.min(b[1],c);b[2]=Math.max(b[2],a);b[3]=Math.max(b[3],c)}}
function poly(pts,fill,stroke,lw=1){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
function box(x0,y0,x1,y1,z0,h,c,id){
  const z1=z0+h,R=[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],L=[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],T=[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)];
  poly(R,c.r);poly(L,c.l);poly(T,c.t,hl===id&&id?PAL.sel:null,2);grow(id,[...R,...L,...T]);
}
function ghost(x0,y0,x1,y1,h){
  ctx.save();ctx.setLineDash([4,4]);
  const T=[P(x0,y0,h),P(x1,y0,h),P(x1,y1,h),P(x0,y1,h)];poly(T,null,PAL.gh);
  for(const[x,y]of[[x1,y0],[x1,y1],[x0,y1]]){const a=P(x,y,0),b=P(x,y,h);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
  ctx.restore();
}
function flat(pts,fill,id){const s=pts.map(([x,y])=>P(x,y,0));poly(s,fill);grow(id,s)}
const TR={
 oli:{ax:'x',t:[[-10.6,-9.3,3],[-9.3,-8,2],[-8,-6.7,1]],s:[-9,9],k:1.35},
 ame:{ax:'x',t:[[6.7,8,1],[8,9.3,2],[9.3,10.6,3]],s:[-9,9],k:1.15},
 col:{ax:'y',t:[[-12.8,-11.5,3],[-11.5,-10.2,2],[-10.2,-8.9,1]],s:[-6.7,6.7],k:1},
 ams:{ax:'y',t:[[8.9,10.2,1],[10.2,11.5,2],[11.5,12.8,3]],s:[-6.7,6.7],k:1}
};
const tierBox=(tr,t)=>tr.ax==='x'?[t[0],tr.s[0],t[1],tr.s[1]]:[tr.s[0],t[0],tr.s[1],t[1]];
const ACC=[[-10.8,-13,-8.8,-11],[8.8,-13,10.8,-11],[-10.8,11,-8.8,13],[8.8,11,10.8,13]];
const TREES=[[-15.5,-15],[-14,-9],[-15.6,-3],[-15,5],[-14.6,12],[-15.5,15.8],[-9,15.6],[-2,15.4],[5,15.8],[12,15.2],[15.5,15],[15.2,8],[15.6,1],[14.4,-6],[15.4,-12],[12,-15.6],[4,-15.4],[-5,-15.8]];
const LAMPS=[[-13.4,-15],[13.4,-15],[-13.4,15],[13.4,15]];
const FOOT=[[-9,-14],[9,-14],[11.8,-11.8],[11.8,11.8],[9,14],[-9,14],[-11.8,11.8],[-11.8,-11.8]];
const CREEK=[[-17,-3],[-11,-1],[-5,-6],[1,-3],[7,-8],[12,-5],[17,-7]];
const shirt=['#f4f1ea','#4c6e9b','#8b5e3c','#d9d2c3','#5d7f5a'];
function worker(x,y,z,k,t){
  const bob=RM.matches?0:Math.sin(t/180+k*1.7)*sc*.06;const [sx,sy]=P(x,y,z);const u=Math.max(1.6,sc*.13);
  ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx,sy,u*1.6,u*.6,0,0,7);ctx.fill();
  ctx.fillStyle='#3a3a3a';ctx.fillRect(sx-u*.7,sy-u*2.2,u*.55,u*2.2);ctx.fillRect(sx+u*.15,sy-u*2.2,u*.55,u*2.2);
  ctx.fillStyle=shirt[k%5];ctx.fillRect(sx-u,sy-u*4.6+bob,u*2,u*2.6);
  ctx.fillStyle='#e0b48c';ctx.beginPath();ctx.arc(sx,sy-u*5.4+bob,u*.85,0,7);ctx.fill();
  ctx.fillStyle='#2b2b2b';ctx.fillRect(sx-u*1.2,sy-u*6.2+bob,u*2.4,u*.55);
}
const hsh=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
function crew(id,t){
  const st=S.stat[id]||'';if(!S.a[id]||!/^Trabajando/.test(st))return;
  const n=Math.min(12,S.a[id]*2);
  for(let k=0;k<n;k++){
    const r1=hsh(k+id.length*13),r2=hsh(k*3.1+id.charCodeAt(0));let x,y,z=0;
    if(TR[id]){const tr=TR[id],ti=k%3,tb=tierBox(tr,tr.t[ti]);x=tb[0]+(tb[2]-tb[0])*r1;y=tb[1]+(tb[3]-tb[1])*r2;z=tr.t[ti][2]*tr.k*Math.min(1,S.done[id]/OBI[id].q)}
    else if(id==='torre'){x=-13+r1*.6;y=-1.5+r2*3}
    else if(id==='acc'){const a=ACC[k%4];x=a[0]+(a[2]-a[0])*r1;y=a[1]+(a[3]-a[1])*r2;z=1.6*S.done.acc/OBI.acc.q}
    else if(id==='campo'){x=-5.5+11*r1;y=-8+16*r2}
    else if(id==='cim'){const tr=Object.values(TR)[k%4],tb=tierBox(tr,tr.t[1]);x=tb[0]+(tb[2]-tb[0])*r1;y=tb[1]+(tb[3]-tb[1])*r2;z=.25}
    else{x=-10+20*r1;y=-12+24*r2}
    worker(x,y,z,k,t);
  }
}
function tree(x,y){const [sx,sy]=P(x,y,0),r=sc*1.1;ctx.fillStyle=PAL.sh;ctx.beginPath();ctx.ellipse(sx+r*.3,sy,r*1.1,r*.45,0,0,7);ctx.fill();ctx.fillStyle=PAL.tk;ctx.fillRect(sx-sc*.12,sy-sc*1.4,sc*.24,sc*1.4);ctx.fillStyle=PAL.tr;ctx.beginPath();ctx.arc(sx,sy-sc*2,r,0,7);ctx.fill();ctx.fillStyle=PAL.tr2;ctx.beginPath();ctx.arc(sx-r*.3,sy-sc*2.3,r*.6,0,7);ctx.fill()}
function lamp(x,y,on){const a=P(x,y,0),b=P(x,y,6.5);ctx.strokeStyle='#555';ctx.lineWidth=Math.max(1.5,sc*.15);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle='#444';ctx.fillRect(b[0]-sc*.5,b[1]-sc*.3,sc,sc*.5);
  if(on){const g=ctx.createRadialGradient(b[0],b[1],0,b[0],b[1],sc*3);g.addColorStop(0,'rgba(255,236,160,.85)');g.addColorStop(1,'rgba(255,236,160,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b[0],b[1],sc*3,0,7);ctx.fill()}}
function label(id,x,y,z,t){
  const o=OBI[id];ctx.font=`600 ${Math.max(12,Math.min(14,sc*.75))}px "Work Sans",sans-serif`;
  const txt=`${o.sh} ${Math.floor(pct(o)*100)}%`,w=ctx.measureText(txt).width+16,h=24;let[sx,sy]=P(x,y,z);sy-=h/2+4;
  sx=Math.max(w/2+4,Math.min(W-w/2-4,sx));
  ctx.fillStyle=S.sel===id?PAL.sel:PAL.lb;ctx.beginPath();ctx.roundRect?ctx.roundRect(sx-w/2,sy-h/2,w,h,12):ctx.rect(sx-w/2,sy-h/2,w,h);ctx.fill();
  ctx.fillStyle=S.sel===id?'#1b1400':PAL.li;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,sx,sy+1);
  LB.push([id,sx-w/2,sy-h/2,sx+w/2,sy+h/2]);
}
let drops=[];
export function draw(t){
  if(!W||!H||!S)return;
  if(!PAL||t-palT>1500){PAL=palette();palT=t}
  const p=PAL;HB={};LB=[];hl=S.sel;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,p.b1);g.addColorStop(1,p.b2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  hl=null;box(-17,-17,17,17,-1.4,1.4,{t:p.gr,l:p.so,r:p.soD});hl=S.sel;
  const tp=S.done.tierra/OBI.tierra.q;
  ctx.globalAlpha=.35+.65*tp;flat(FOOT,p.dig,'tierra');ctx.globalAlpha=1;
  if(tp<1){ctx.globalAlpha=1-tp;ctx.strokeStyle=p.wa;ctx.lineWidth=Math.max(2,sc*.45);ctx.lineCap='round';ctx.beginPath();CREEK.forEach(([x,y],i)=>{const s=P(x,y,0);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.stroke();ctx.globalAlpha=1}
  if(S.sel==='tierra'){poly(FOOT.map(([x,y])=>P(x,y,0)),null,p.sel,2)}
  const cp=S.done.cim/OBI.cim.q;
  if(cp>0){ctx.globalAlpha=Math.min(1,.25+cp);for(const tr of Object.values(TR)){const a=tierBox(tr,[tr.t[0][0],tr.t[2][1]].sort((m,n)=>m-n));box(a[0],a[1],a[2],a[3],0,.25,{t:p.cr,l:p.cl,r:p.cr},'cim')}for(const a of ACC)box(a[0],a[1],a[2],a[3],0,.25,{t:p.cr,l:p.cl,r:p.cr},'cim');ctx.globalAlpha=1}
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
  for(const[x,y]of TREES)items.push([x+y,()=>tree(x,y)]);
  for(const[x,y]of LAMPS)items.push([x+y+.5,()=>lamp(x,y,S.refl&&S.tur>1)]);
  items.push([-12.5,()=>{const pr=S.done.torre/OBI.torre.q,hh=9.5;if(pr>0)box(-12.6,-.7,-11.3,.7,0,hh*pr,pr>=1?conc:wood,'torre');if(pr<1)ghost(-12.6,-.7,-11.3,.7,hh);else{box(-12.8,-.9,-11.1,.9,hh,.4,conc,'torre');const s=P(-11.95,0,hh+.4),e=P(-11.95,0,hh+3);ctx.strokeStyle='#666';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(e[0],e[1]);ctx.stroke();ctx.fillStyle='#74acdf';ctx.fillRect(e[0],e[1],sc*1.3,sc*.8);ctx.fillStyle='#fff';ctx.fillRect(e[0],e[1]+sc*.27,sc*1.3,sc*.26)}grow('torre',[P(-12.6,-.7,0),P(-11.3,.7,hh)]);crew('torre',t)}]);
  for(const id in TR){const tr=TR[id],k=id==='oli'||id==='col'?-1:1;items.push([k*9.5,()=>{
    const pr=S.done[id]/OBI[id].q;
    for(const ti of tr.t){const b=tierBox(tr,ti),full=ti[2]*tr.k;if(pr>0)box(b[0],b[1],b[2],b[3],0,full*pr,pr>=1?conc:wood,id);if(pr<1)ghost(b[0],b[1],b[2],b[3],full);grow(id,[P(b[0],b[1],0),P(b[2],b[3],0),P(b[2],b[1],full),P(b[0],b[3],full)])}
    crew(id,t)}])}
  ACC.forEach((a,i)=>items.push([(a[0]+a[2]+a[1]+a[3])/2+.1,()=>{const pr=S.done.acc/OBI.acc.q;if(pr>0)box(a[0],a[1],a[2],a[3],.25,1.6*pr,pr>=1?conc:wood,'acc');else grow('acc',[P(a[0],a[1],0),P(a[2],a[3],0)]);if(pr<1)ghost(a[0],a[1],a[2],a[3],1.85);if(i===3)crew('acc',t)}]));
  items.push([-30,()=>{crew('tierra',t);crew('cim',t);crew('campo',t)}]);
  items.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
  const w=S.wx[Math.max(0,S.d-1)];
  if(w&&w.r&&S.ph!=='intro'){ctx.fillStyle=p.tint;ctx.fillRect(0,0,W,H);
    if(drops.length!==90)drops=Array.from({length:90},()=>[Math.random(),Math.random()]);
    ctx.strokeStyle=p.rain;ctx.lineWidth=1;ctx.beginPath();const sp=RM.matches?0:t/900;
    for(const d of drops){const x=d[0]*W,y=((d[1]+sp)%1)*H;ctx.moveTo(x,y);ctx.lineTo(x-3,y+12)}ctx.stroke()}
  const showL=o=>S.sel===o.id||(S.a[o.id]>0&&!isDone(o))||(pct(o)>0&&!isDone(o));
  const AN={tierra:[0,0,0],cim:[-7.5,-11,.4],campo:[0,0,0],oli:[-8.6,0,4],ame:[8.6,0,3.5],col:[0,-10.8,3],ams:[0,10.8,3],torre:[-11.9,0,10],acc:[9.8,12,2]};
  for(const o of OB){if(!vis(o))continue;if(o.id==='tierra'&&tp>=1&&S.sel!=='tierra')continue;if(o.id==='campo'&&tp<1)continue;if(o.id==='tierra'&&tp>=1)continue;if(showL(o)){const a=AN[o.id];label(o.id,a[0],a[1],o.id==='torre'?9.5*Math.max(.1,S.done.torre/OBI.torre.q)+1:a[2],t)}}
}
function mix(a,b,f){const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));const A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*Math.min(1,f)).toString(16).padStart(2,'0')).join('')}
function hit(x,y){
  for(const l of [...LB].reverse())if(x>=l[1]&&x<=l[3]&&y>=l[2]&&y<=l[4])return l[0];
  let best=null,ba=1e12;
  for(const id in HB){const b=HB[id];if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]){const ar=(b[2]-b[0])*(b[3]-b[1]);if(ar<ba){ba=ar;best=id}}}
  return best;
}
cv.addEventListener('click',e=>{if(!S||S.ph==='intro')return;const r=cv.getBoundingClientRect();const id=hit(e.clientX-r.left,e.clientY-r.top);if(id&&vis(OBI[id]))onPick(id)});
cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();cv.style.cursor=hit(e.clientX-r.left,e.clientY-r.top)?'pointer':'default'});
