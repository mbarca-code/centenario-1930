// Acto 2 · Tu Centenario 2030: constantes del diseño. Sin estado.
// Todo lo que está acá es VALOR DE JUEGO (costos, meses, capacidades), salvo lo que dice tener fuente.
// Los hechos con fuente están en docs/HISTORIA.md, sección «Contexto 2030».

// Meses disponibles: la obra empieza en abril de 2027 y la meta de la AUF es terminar antes de diciembre de 2029
// (fuentes en HISTORIA). De abril de 2027 a noviembre de 2029 inclusive hay 32 meses.
const PLAZO2=32;

// Capacidad de hoy: unos 60.000 lugares (cifra de la AUF, 2024). El reparto por tribuna es valor de juego.
// f: tamaño relativo de la tribuna, multiplica costos y meses (las cabeceras son más chicas).
const TR2=[
 {id:'oli',n:'Tribuna Olímpica',sh:'Olímpica',cap:17000,f:1,
  h:'Debajo de la Torre de los Homenajes. Es la tribuna con más peso patrimonial del estadio.'},
 {id:'ame',n:'Tribuna América',sh:'América',cap:17000,f:1,
  h:'Enfrente de la Olímpica, del lado de la pendiente del terreno. Tiene los palcos que se renovaron en 2021.'},
 {id:'col',n:'Tribuna Colombes',sh:'Colombes',cap:13000,f:.75,
  h:'Una de las dos cabeceras, detrás de un arco.'},
 {id:'ams',n:'Tribuna Amsterdam',sh:'Amsterdam',cap:13000,f:.75,
  h:'La otra cabecera, detrás del otro arco.'}
];
const TR2I=Object.fromEntries(TR2.map(t=>[t.id,t]));

// Opciones de cada ficha. c: costo en millones de dólares; m: meses de obra; k: cambio de capacidad (proporción);
// kn: cambio fijo de lugares. Todo multiplicado por el tamaño de la tribuna (f), salvo kn.
// need: intervenciones que permiten la opción (por ejemplo, más filas exige reconstruir).
const INT2=[
 {id:'con',n:'Conservar',d:'Solo mantenimiento: la tribuna queda como está.',c:.5,m:1,fx:{pat:4,hin:-2,auf:-3,vec:1},fxO:{pat:8,hin:-2,auf:-3,vec:1}},
 {id:'ref',n:'Reformar',d:'Se mejora lo que hay, sin tirar la estructura.',c:6,m:6,fx:{hin:3,auf:3,vec:-1,pat:1},fxO:{hin:3,auf:3,vec:-1}},
 {id:'rec',n:'Reconstruir',d:'Se demuele y se hace de nuevo.',c:25,m:18,fx:{hin:5,auf:6,vec:-4,im:-2,pat:-8},fxO:{hin:5,auf:6,vec:-4,im:-2,pat:-30}}
];
const TECHO2=[
 {id:'sin',n:'Sin techo',d:'Como hoy.',c:0,m:0},
 {id:'par',n:'Techo parcial',d:'Cubre las filas de arriba.',c:5,m:4,need:['ref','rec'],fx:{hin:5,auf:3,pat:-2},fxO:{hin:5,auf:3,pat:-4}},
 {id:'com',n:'Techo completo',d:'Cubre toda la tribuna.',c:12,m:8,need:['ref','rec'],fx:{hin:9,auf:5,vec:2,pat:-4},fxO:{hin:9,auf:5,vec:2,pat:-10}}
];
const BUT2=[
 {id:'hoy',n:'Las de hoy',d:'Sin cambios.',c:0,m:0},
 {id:'nue',n:'Butacas nuevas',d:'Más cómodas y más anchas: entra un poco menos de gente.',c:2,m:2,k:-.05,need:['ref','rec'],fx:{hin:4,dis:1,auf:1}},
 {id:'fil',n:'Más filas',d:'La tribuna crece hacia arriba: entra más gente.',c:6,m:5,k:.2,need:['rec'],fx:{auf:6,hin:2,vec:-3,pat:-3},fxO:{auf:6,hin:2,vec:-3,pat:-6}}
];
// Accesibilidad: se pueden sumar las tres.
const ACC2=[
 {id:'ram',n:'Rampas y ascensores',d:'Llegar a cualquier nivel sin escaleras.',c:2,m:3,fx:{dis:6,hin:1}},
 {id:'sil',n:'Lugares para sillas de ruedas',d:'Plataformas con buena vista y un lugar para quien acompaña.',c:.5,m:1,kn:-300,fx:{dis:5}},
 {id:'san',n:'Sanitarios accesibles',d:'En todos los niveles de la tribuna.',c:1,m:2,fx:{dis:3,hin:1}}
];
// La torre no se puede demoler: se deja como está o se restaura.
const TORRE2=[
 {id:'dej',n:'Dejarla como está',d:'Solo mantenimiento.',c:0,m:0,fx:{pat:-4}},
 {id:'res',n:'Restaurarla',d:'Fachada, balcones e iluminación, con criterio patrimonial.',c:3,m:6,fx:{pat:14,im:2}}
];
const NOMBRE2_MAX=40;

// Actores: cada uno arranca en 50 (el estadio de hoy) y cada decisión lo mueve. Los efectos (fx en cada opción;
// fxO, los de la Olímpica, donde está la torre) y las reglas de capacidad, costo y plazo de sim2.js son VALORES DE JUEGO:
// una simplificación para discutir en clase, no una predicción de lo que piensa cada grupo.
const ACT2=[
 {id:'vec',n:'Vecinos del Parque Batlle',sh:'Vecinos',q:'verde, árboles, ruido y polvo de la obra, autos en el barrio'},
 {id:'auf',n:'AUF',sh:'AUF',q:'capacidad, comercios, terminar a tiempo'},
 {id:'im',n:'Intendencia',sh:'Intendencia',q:'costo para la ciudad, transporte, espacio público'},
 {id:'hin',n:'Hinchas',sh:'Hinchas',q:'techo, butacas, lugares, no quedarse sin estadio'},
 {id:'dis',n:'Personas con discapacidad',sh:'Pers. con discapacidad',q:'rampas, ascensores, lugares y sanitarios accesibles'},
 {id:'pat',n:'Patrimonio',sh:'Patrimonio',q:'la torre, la Olímpica, el vínculo con el parque histórico'}
];
const ACT2_BASE=50;

// Servicios que se ubican libremente alrededor del estadio. w×h: lugar que ocupan en el plano del juego
// (1 unidad ≈ 8 m); max: cuántos se pueden poner. Costos y meses son valores de juego.
const SERV2=[
 {id:'parada',n:'Parada de ómnibus',d:'Para llegar en transporte público.',w:2,h:1,c:.1,m:1,max:3,fx:{vec:3,dis:2,im:3,hin:2}},
 {id:'bici',n:'Bicicletero',d:'Lugar seguro para dejar bicicletas.',w:2,h:1,c:.05,m:1,max:4,fx:{vec:2,im:2}},
 {id:'plaza',n:'Plaza de acceso',d:'Espacio abierto para entrar y salir sin amontonarse.',w:5,h:5,c:1.5,m:3,max:2,fx:{vec:3,dis:2,hin:2,im:1}},
 {id:'verde',n:'Espacio verde con árboles nativos',d:'Sombra y verde para el parque. Los árboles tardan años en crecer.',w:4,h:4,c:.4,m:2,max:6,fx:{vec:5,im:2,pat:1}},
 {id:'solar',n:'Paneles solares',d:'Energía para el estadio en los días de sol.',w:4,h:3,c:2,m:3,max:4,fx:{im:3,vec:1,auf:1}},
 {id:'agua',n:'Tanque de agua de lluvia',d:'Junta la lluvia para regar el césped y los sanitarios.',w:2,h:2,c:.6,m:2,max:2,fx:{im:2}},
 {id:'comer',n:'Comercios y gastronomía',d:'Puestos de comida y tiendas: dan ingresos y vida al barrio.',w:4,h:2,c:3,m:6,max:4,fx:{auf:5,hin:3,vec:-1,im:1}},
 {id:'museo',n:'Ampliación del museo',d:'Más lugar para la historia del fútbol y del estadio.',w:5,h:4,c:8,m:10,max:1,fx:{pat:8,auf:2,im:1}},
 {id:'estac',n:'Estacionamiento',d:'Lugar para autos. Ocupa mucho espacio del parque.',w:6,h:5,c:4,m:4,max:2,fx:{hin:5,auf:2,vec:-8,im:-3,pat:-2}},
 {id:'arco',n:'Arco inspirado en el afiche de 1930',d:'La Intendencia y el Ministerio de Turismo acordaron uno, de forma temporal, cerca del Museo del Fútbol; su lugar exacto no está definido.',w:3,h:1,c:.3,m:2,max:1,fx:{pat:3,hin:2,im:1}}
];
const SERV2I=Object.fromEntries(SERV2.map(o=>[o.id,o]));
// Dónde se pueden ubicar: dentro del predio (|x| e |y| menores que lim) y fuera del óvalo del estadio
// con un margen para circular (superelipse de semiejes A y B, la misma forma que dibuja render.js).
const ZONA2={lim:22.4,A:14,B:16.8};

// Obra 2030 (fase 2). Todo VALOR DE JUEGO. Cada turno es un mes: el mes 0 es abril de 2027.
const MES0={y:2027,m:3};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'];
// Ritmo de trabajo: v multiplica el avance; k, el costo de lo que se avanza (horas extra, iluminación, más gente).
const RITMO2={1:{n:'Un turno',d:'De día. Más lento, sin ruido de noche.',v:1,k:1},2:{n:'Dos turnos',d:'De día y de noche. Avanza bastante más, cuesta más y molesta al barrio.',v:1.6,k:1.25}};
// Reconstruir una tribuna se hace en tres fases seguidas (proporción de los meses de la intervención).
const FASES_REC=[['dem','demolición',.25],['cim','fundaciones',.3],['gra','gradas nuevas',.45]];
// Presupuesto aprobado: el costo del diseño más una reserva para imprevistos.
const RESERVA2=.1;
// Meses de gracia después del plazo: si la obra no terminó, ahí se corta.
const EXTRA2=10;
// Probabilidad de que un mes traiga un imprevisto.
const PEV2=.45;
// Partidos en el estadio cada mes: 0 ninguno, 1 campeonato, 2 partido grande. Probabilidades de 1 y 2.
const PART2=[.55,.15];

export {PLAZO2,TR2,TR2I,INT2,TECHO2,BUT2,ACC2,TORRE2,NOMBRE2_MAX,SERV2,SERV2I,ZONA2,ACT2,ACT2_BASE,MES0,MESES,RITMO2,FASES_REC,RESERVA2,EXTRA2,PEV2,PART2};
