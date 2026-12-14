// Arranque y bucle principal.
import {SPD} from './config.js';
import {S,setS,fresh,tick,act,choose,end} from './sim.js';
import {initUI,flush,select} from './ui.js';
import {draw,setPick} from './render.js';

let last=performance.now(),acc=0;
function loop(t){
  const dt=Math.min(250,t-last);last=t;
  if(S.ph==='play'&&!S.ev&&S.sp>0){acc+=dt;const iv=SPD[S.sp];let n=0;while(acc>=iv&&n<4&&S.ph==='play'&&!S.ev){acc-=iv;tick();n++}}else acc=0;
  flush();draw(t);requestAnimationFrame(loop);
}
function start(data){
  setS(data&&data.v===2&&data.done?data:fresh());
  setPick(select);initUI();requestAnimationFrame(loop);
}
// Acceso para pruebas automáticas (consola o Playwright): window.__game
window.__game={get S(){return S},tick,act,choose,end};
window.claude?.hot?.snapshot?.(()=>S);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
