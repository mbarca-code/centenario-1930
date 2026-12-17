// Arranque y bucle principal.
import {SPD} from './config.js';
import {S,setS,fresh,tick,act,choose,begin,end} from './sim.js';
import {initUI,flush,select,place,goCheck} from './ui.js';
import {draw,setPick,camNow,luzNow} from './render.js';
import {ambient,obra,musica} from './audio.js';

const MODAL=document.getElementById('modal');
let last=performance.now(),acc=0;
function loop(t){
  const dt=Math.min(250,t-last);last=t;
  // En el ciclo semanal el tiempo solo corre durante la ejecución de la semana.
  // Con un diálogo abierto (por ejemplo, "Acerca del juego") el tiempo no corre.
  goCheck();
  if(S.ph==='play'&&!S.ev&&S.sp>0&&(!S.ciclo||S.fase==='run')&&MODAL.hidden){acc+=dt;const iv=SPD[S.sp];let n=0;while(acc>=iv&&n<4&&S.ph==='play'&&!S.ev){acc-=iv;tick();n++;if(goCheck()){acc=0;break}}}else acc=0;
  flush();draw(t);place();ambient(S,luzNow());obra(S,camNow());musica(S);requestAnimationFrame(loop);
}
function start(data){
  setS(data&&data.v===7&&data.done?data:fresh());
  setPick(select);initUI();requestAnimationFrame(loop);
}
// Acceso para pruebas automáticas (consola o Playwright): window.__game
window.__game={get S(){return S},tick,act,choose,begin,end};
window.claude?.hot?.snapshot?.(()=>S);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
