// Datos y constantes del juego. Fechas y hechos históricos: ver docs/HISTORIA.md.
// Cantidades, precios y rendimientos son valores de juego (balance), no históricos.
const DAY=864e5,D0=new Date(1929,8,3);
const di=(y,m,d)=>Math.round((new Date(y,m,d)-D0)/DAY);
const MUND=di(1930,6,13),INAU=di(1930,6,18);
const dateOf=d=>new Date(1929,8,3+d);
const fdate=d=>dateOf(d).toLocaleDateString('es-UY',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const fsh=d=>dateOf(d).toLocaleDateString('es-UY',{day:'numeric',month:'short'});
const nf0=new Intl.NumberFormat('es-UY',{maximumFractionDigits:0}),nf1=new Intl.NumberFormat('es-UY',{maximumFractionDigits:1}),nf2=new Intl.NumberFormat('es-UY',{minimumFractionDigits:2,maximumFractionDigits:2});
const nfx=new Intl.NumberFormat('es-UY',{maximumFractionDigits:2});
const n0=x=>nf0.format(Math.round(x)),n1=x=>nf1.format(x);
const M=x=>(x<0?'−$ ':'$ ')+n0(Math.abs(x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WAGE=60,HIRE=200,MAXC=16,REFL=4000,GROW=50,LOAN=100000,MAXL=10;
const TF=[0,1,1.85,2.55],WF=[0,1,2.25,3.6];
const SPD=[0,2600,1300,550];
const REC={cem:7,ari:.9,hie:.06},DREN={ari:.05};
const MAT={
  cem:{n:'Cemento',u:'bolsas',p:.9,lag:6,q:[2000,10000,30000],o:'Llega en vapor desde Buenos Aires'},
  hie:{n:'Hierro',u:'t',p:85,lag:28,q:[20,100,300],o:'Importado, llega por barco'},
  ari:{n:'Arena y pedregullo',u:'m³',p:2.2,lag:2,q:[300,1500,5000],o:'De areneras y canteras locales'}
};
const fq=(m,x)=>m==='hie'?n1(x)+' t':n0(x)+' '+MAT[m].u;
const OB=[
 {id:'tierra',n:'Movimiento de tierra',sh:'Excavación',u:'m³ de tierra',q:40000,r:40,mat:null,dep:[],max:10,rain:.4,h:'Las excavaciones empezaron el 3 de setiembre de 1929 en un terreno baldío cruzado por pequeños cursos de agua. No usa materiales: solo mano de obra.'},
 {id:'cim',n:'Cimientos',sh:'Cimientos',u:'m³ de hormigón',q:1800,r:4,mat:'h',dep:[['tierra',1]],max:6,rain:0,h:'La base de hormigón armado sobre la que se apoyan las tribunas. Hasta que no esté terminada, no se puede levantar nada.'},
 {id:'oli',n:'Tribuna Olímpica',sh:'Olímpica',u:'m³ de hormigón',q:3200,r:4,mat:'h',dep:[['cim',1]],max:5,rain:0,seats:26000,trib:1,h:'Su nombre recuerda los oros olímpicos de 1924 y 1928. Sobre ella se levanta la Torre de los Homenajes.'},
 {id:'ame',n:'Tribuna América',sh:'América',u:'m³ de hormigón',q:3200,r:4,mat:'h',dep:[['cim',1]],max:5,rain:0,seats:26000,trib:1,h:'En las fotos del 23 de junio de 1930, a 20 días del Mundial, todavía parecía un montón de escombros.'},
 {id:'col',n:'Tribuna Colombes',sh:'Colombes',u:'m³ de hormigón',q:2000,r:4,mat:'h',dep:[['cim',1]],max:4,rain:0,seats:19000,trib:1,h:'Lleva el nombre del estadio de las afueras de París donde Uruguay ganó el oro olímpico en 1924.'},
 {id:'ams',n:'Tribuna Amsterdam',sh:'Amsterdam',u:'m³ de hormigón',q:2000,r:4,mat:'h',dep:[['cim',1]],max:4,rain:0,seats:19000,trib:1,h:'Recuerda la final olímpica de Amsterdam 1928, también ganada por Uruguay.'},
 {id:'torre',n:'Torre de los Homenajes',sh:'Torre',u:'m³ de hormigón',q:800,r:3,mat:'h',dep:[['oli',.5]],max:2,rain:0,h:'El símbolo del estadio, diseñado por Scasso: 100 metros sobre la Olímpica. Sus nueve balcones recuerdan las nueve franjas de la bandera, y su base, el barco en que llegaron los inmigrantes. La proa era el pedestal de una escultura de José Luis Zorrilla de San Martín, la Alegoría de la Victoria: una figura de unos 9 metros, con túnica y los brazos en alto. Nunca se colocó. Se puede empezar cuando la Olímpica va por la mitad.',saga:'En la novela 1930: El origen, la escultura que falta es uno de los huecos del pasado que el viajero Erre quiere reparar. En este juego podés intentarlo.'},
 {id:'campo',n:'Campo de juego',sh:'Campo',u:'m² de drenaje',q:8000,r:60,mat:'a',dep:[['tierra',1]],max:3,rain:.5,h:'Primero el drenaje, con pedregullo. Después se siembra el césped, que necesita varias semanas para crecer y crece más lento en invierno.'},
 {id:'acc',n:'Accesos y vestuarios',sh:'Accesos',u:'m³ de hormigón',q:800,r:3,mat:'h',dep:[['cim',1]],max:3,rain:0,h:'Rampas, boleterías y vestuarios. Sin accesos seguros no se puede abrir el estadio al público.'}
];
// Escultura de la torre (capa de la saga 1930): costo y días de fundición son valores de juego.
const ESC={p:15000,lag:30,dias:5,pen:.15};
// Capa de la saga: las tres fotos que Erre dejó en el mapa (posición en el plano del juego) y lo que cuesta salvar el arco (valores de juego).
// Lo que ve cada foto y lo que dice al dorso es ficción; el dato histórico de cada una tiene fuente en docs/HISTORIA.md.
const FOTOS=[
 {x:-23.5,y:-11,t:'Una foto en el pasto',
  b:'Es una foto vieja, de bordes gastados: una cancha chica con una tribuna de madera y gente apretada contra el alambrado. Al dorso, con la letra de Erre: <i>«Pocitos, 13 de julio de 1930»</i>.',
  h:'El primer partido de la historia de los Mundiales se jugó el 13 de julio de 1930 en el Estadio Pocitos, la cancha de Peñarol. Francia le ganó 4 a 1 a México.'},
 {x:13,y:24.5,t:'Otra foto, entre los árboles',
  b:'Un jugador acaba de patear y la pelota ya está adentro. Alguien marcó el arco con un círculo de tinta. Al dorso: <i>«Minuto 19. Mirá el arco, no la pelota.»</i>',
  h:'En el primer partido del Mundial, Francia contra México en el Estadio Pocitos, el mediocampista francés Lucien Laurent hizo el primer gol de los Mundiales, a los 19 minutos.'},
 {x:24,y:-24,t:'La última foto',
  b:'Una esquina de Pocitos, muchos años después: ya no hay cancha, ni tribuna, ni arcos; hay calles y casas. Al dorso: <i>«El arco nunca apareció. El 13 de julio, cuando termine el partido, todavía se puede salvar.»</i>',
  h:'El Estadio Pocitos se demolió y la ciudad creció encima. El lugar exacto del primer gol se buscó durante décadas; hoy lo recuerda un monumento en el barrio.'}];
const ARCO={p:1500,dias:2,pen:.1};
// Los cuatro huecos de 1930 que anota Erre en la novela 1930: El origen (capa de la saga). Ver docs/HISTORIA.md.
const HUECOS=[
 {id:'esc',t:'La escultura de la torre',d:'La proa de la Torre de los Homenajes quedó vacía: la Alegoría de la Victoria nunca se colocó.'},
 {id:'arco',t:'El arco del Field de Pocitos',d:'En la cancha de Pocitos se hizo el primer gol de la historia de los Mundiales. Según Erre, ese arco nunca apareció.'},
 {id:'tercer',t:'El partido por el tercer puesto',d:'En 1930 no se jugó: Estados Unidos y Yugoslavia perdieron sus semifinales 6 a 1 y no hubo partido entre ellos. Es el único Mundial sin ese partido.'},
 {id:'ale',t:'Alemania',d:'No participó en el primer Mundial: como otras selecciones europeas, no hizo el viaje de semanas en barco. De Europa solo vinieron Francia, Bélgica, Rumania y Yugoslavia.'}
];
const OBI=Object.fromEntries(OB.map(o=>[o.id,o]));
const MB={8:.17,9:.17,10:.15,11:.14,0:.14,1:.15,2:.17,3:.2,4:.23,5:.27,6:.29};
const HIST=[
 {d:di(1930,1,1),m:'Dato histórico: en 1930 el hormigón empezó a volcarse este día, a cinco meses del Mundial.'},
 {d:di(1930,5,23),m:'Dato histórico: hoy, en 1930, la tribuna América todavía parecía un montón de escombros.'}
];

export {DAY,D0,di,MUND,INAU,dateOf,fdate,fsh,nf0,nf1,nf2,nfx,n0,n1,M,esc,WAGE,HIRE,MAXC,REFL,GROW,LOAN,MAXL,TF,WF,SPD,REC,DREN,MAT,fq,OB,OBI,MB,HIST,ESC,FOTOS,ARCO,HUECOS};
