# Acto 2 · Tu Centenario 2030 (documento de diseño)

**Estado (17/12/2026):** jugable de punta a punta (diseño, obra, cierre y ranking de la clase). Este documento describe lo que está programado; lo que cambió respecto del borrador está anotado en cada sección y en `docs/DECISIONES.md`.

Los hechos reales están en `docs/HISTORIA.md`, sección «Contexto 2030», con sus fuentes. Todo lo demás (opciones, costos, plazos, reacciones de los actores) es **valor de juego**: una simplificación pensada para discutir en clase, no una predicción ni una copia del proyecto oficial.

## La idea en una frase
El estudiante diseña cómo se reforma el Centenario para 2030, dirige la obra mes a mes entre 2027 y 2029 y presenta su proyecto, que entra en un ranking de la clase.

## Decisiones ya tomadas (17/12/2026)
| Tema | Decisión |
|---|---|
| Libertad | Mezcla: cada tribuna se elige entre opciones y los servicios se ubican libremente en el mapa |
| Entrada | Desde la pantalla de inicio y con un botón al terminar el Acto 1 |
| Tiempo | Hay obra que avanza en el tiempo, con imprevistos, como en el Acto 1 |
| Cierre | Tarjetas por actor, costo y plazo, y una memoria del proyecto; los proyectos terminados van a un ranking que votan los compañeros |

## Punto de partida (con fuente)
- El estadio funciona: cuatro tribunas en su mayoría descubiertas, la Torre de los Homenajes, unos 60.000 lugares (cifra de la AUF), la reforma de 2021 ya hecha (césped, drenaje, luces LED, pantalla).
- El parque es Monumento Histórico Nacional (1975) y el estadio, Monumento Histórico del Fútbol Mundial (1983).
- No hay proyecto ejecutivo público: qué se demuele, cómo queda cada tribuna y cuánto cuesta **no está definido**. Eso es justamente lo que decide el estudiante.
- La obra empieza en 2027 y la meta es terminar antes de diciembre de 2029. Los permisos y la financiación todavía no están resueltos.

## Las tres fases

### Fase 1 · Diseño (el tiempo está quieto)
Sobre el mismo mapa y la misma cámara del Acto 1, pero con el estadio y el barrio de hoy.

**Ficha de cada tribuna** (Olímpica con la torre, América, Colombes, Amsterdam):
- **Intervención:** conservar (solo mantenimiento) · reformar (se mejora lo que hay) · reconstruir (se demuele y se hace de nuevo).
- **Techo:** sin techo · techo parcial · techo completo sobre la tribuna.
- **Butacas:** las de hoy · butacas nuevas · más filas (más capacidad).
- **Accesibilidad:** rampas y ascensores · lugares para sillas de ruedas · sanitarios accesibles.
- **La Olímpica y la torre** pesan como patrimonio: reconstruir la Olímpica afecta mucho al actor patrimonio; la torre no se puede demoler, se puede restaurar o dejar como está.

**Servicios para ubicar libremente** alrededor del estadio (cada uno ocupa lugar en el mapa):
parada de ómnibus · bicicletero · plaza de acceso · espacio verde con árboles nativos · paneles solares · tanque de agua de lluvia · comercios y gastronomía · ampliación del museo · estacionamiento (polémico: más autos, menos verde).

Cada opción muestra antes de elegirla: costo, meses de obra, capacidad que suma o resta, y a qué actores mueve y hacia dónde.

**Nombre del proyecto:** el estudiante le pone un nombre (nunca su nombre propio).

### Fase 2 · Obra (2027–2029)
El borrador proponía reutilizar el motor del Acto 1. Al programarlo, la obra 2030 quedó con un motor propio y más simple (`src/sim2.js`), con la misma estructura de planificar, correr y parte: el Acto 1 avanza día a día y sus obras y materiales son los de 1930, y en 2030 lo que se decide es qué tribunas cerrar y a qué ritmo, no cuántas bolsas de cemento pedir.
- **Las obras salen del diseño:** por ejemplo, reconstruir la América genera «demoler América», «cimientos América» y «gradas América»; un techo genera «estructura de techo».
- **Turnos mensuales:** el plazo es de **32 meses**, de abril de 2027 a noviembre de 2029 (el borrador decía «unos 36»; se ajustó a las fechas de las fuentes). Cada mes se planifica (qué tribunas se cierran y si se trabaja en uno o dos turnos), corre y cierra con un parte breve, igual que el ciclo semanal del Acto 1. Si la obra se pasa, sigue hasta 10 meses más y queda marcada como tarde.
- **El estadio sigue en uso:** algunos meses hay partidos y las tribunas en obra no pueden estar abiertas; cerrar más tribunas a la vez es más rápido pero enoja a la AUF y a los hinchas.
- **Imprevistos de hoy:** permisos de patrimonio que se demoran, financiación que llega tarde, suba de costos, lluvias, reclamos de los vecinos, partidos que obligan a pausar, hallazgos en las fundaciones.
- **Meta:** terminar antes de diciembre de 2029 para el partido del centenario en 2030.

### Fase 3 · Cierre
- **Tarjetas** como las del Acto 1: una por actor (cómo quedó y por qué), una de costo, una de plazo y una de capacidad.
- **Memoria del proyecto:** tres preguntas cortas que el estudiante responde (qué priorizó, qué resignó y a quién, qué haría distinto). Quedan en el registro de evidencia, anónimo como el resto.
- **Comparación con 1930:** cuánto tardó cada obra y cuánta gente entraba, para mirar los dos actos juntos.
- **Código de proyecto** para el ranking (ver abajo).
- **Nivel del proyecto** (valor de juego, como la A, B y C del Acto 1): **A** si terminó a tiempo, sin pasarse del presupuesto y sin actores en contra; **B** si terminó a tiempo pero se pasó o algún actor quedó en contra; **C** si no llegó.

## Los actores
| Actor | Qué le importa |
|---|---|
| Vecinos del Parque Batlle | verde, árboles, ruido y polvo de la obra, autos en el barrio |
| AUF | capacidad, comercios, terminar a tiempo, el estadio en uso |
| Intendencia | costo para la ciudad, transporte, espacio público |
| Hinchas | techo, butacas, precio, no quedarse sin estadio |
| Personas con discapacidad | rampas, ascensores, lugares y sanitarios accesibles |
| Patrimonio | la torre, la Olímpica, el vínculo con el parque histórico |

Cada uno tiene un medidor de 0 a 100 que el estudiante ve todo el tiempo. Ninguno puede quedar contento con todo: ese es el aprendizaje.

## Ranking de la clase, sin servidor
Las reglas del NEV no permiten mandar datos a un servidor ni pedir datos personales. Por eso:
1. Al terminar, el juego arma un **código de proyecto** (`C30-…`, unos 200 caracteres): las elecciones del diseño, el nombre del proyecto, el código de partida aleatorio y los resultados. No lleva el nombre del estudiante. Una suma de control al final avisa si se copió mal; no impide armarlo a mano.
2. El estudiante se lo pasa al docente (copiar y pegar, por ejemplo en CREA).
3. En la computadora del docente, el **modo aula** (enlace en la pantalla del Acto 2, o la dirección del juego con `?aula`) junta los códigos: se pueden pegar varios juntos, aunque lleguen partidos en dos líneas o con texto alrededor. Muestra cada proyecto con su nivel, lugares, meses, gasto, un resumen del diseño y los seis actores, y un botón para ver su estadio dibujado en el mapa.
4. La clase vota en esa computadora: con los **votos a la vista**, el docente cuenta manos y suma con + y −; con los **votos ocultos**, cada estudiante pasa y toca «Votar» sin ver cómo va, y al final se muestra el resultado. Los códigos y los votos quedan solo en esa computadora y el ranking se copia como texto.

La memoria del proyecto no viaja en el código (sería muy largo): queda en el registro para el docente.

Un ranking en línea entre escuelas necesitaría un servidor y la aprobación del NEV: queda fuera.

## Qué aprende el estudiante con cada mecánica
| Mecánica | Aprendizaje |
|---|---|
| Fichas de tribunas | toda decisión tiene costos, plazos y consecuencias; no hay una única respuesta correcta |
| Actores | mirar un problema desde varios intereses; negociar y justificar |
| Patrimonio | qué se conserva y por qué; el patrimonio en dos escalas (el estadio y el parque) |
| Árboles nativos | el tiempo de la naturaleza es otro: lo que se planta en 2027 no tiene su porte en 2030 |
| Accesibilidad | un estadio para todas las personas |
| Solar, agua de lluvia, transporte | sostenibilidad y movilidad urbana |
| Obra y financiación | planificar con incertidumbre: permisos y plata que no dependen de uno |
| Comparación con 1930 | cómo cambiaron las obras, las herramientas y las prioridades en cien años |
| Memoria y ranking | argumentar, presentar y evaluar el trabajo de otros con criterios |

## Modo guía del Acto 2 (4 etapas)
1. **Las tribunas:** cambiar algo de una tribuna o de la torre y ver cómo reaccionan los actores. La pestaña «Alrededor» está cerrada.
2. **El entorno:** ubicar tres servicios en el mapa.
3. **La obra:** cerrar el diseño (se habilita recién acá) y jugar los primeros seis meses. En el segundo mes llega la revisión de Patrimonio, si el diseño toca la Olímpica o la torre.
4. **El cierre:** terminar la obra, leer las tarjetas y escribir la memoria.

Cada etapa tiene su explicación en una caja arriba de la ventana del proyecto, y se pasa a la siguiente con un botón cuando se cumple lo que pide. Sin guía, todo está abierto desde el principio.

## Cuidados
- **No copiar el proyecto oficial** de 2024 ni otros anteriores: el techo, la accesibilidad o los comercios son temas generales, no el diseño de nadie. Se cita como contexto con su fuente.
- **Sin marcas de FIFA**: ni el nombre oficial del torneo, ni logos, ni el trofeo. Se habla de «el partido del centenario en 2030».
- **Los montos del juego son valores de juego.** La única cifra con fuente (US$ 160–180 millones, InfoNegocios) no es un presupuesto aprobado.
- **Los actores son una simplificación** para discutir en clase. Se aclara en el juego y en la guía docente.
- **Las fotos y renders del dossier no se usan en el juego**: tienen sus propios derechos.

## Decisiones del borrador (aceptadas el 17/12/2026)
1. **¿Turnos mensuales en la obra?** (Sí: 32 meses, de abril de 2027 a noviembre de 2029, con planificación, ejecución y parte mensual. Días o semanas serían cientos de turnos.)
2. **¿Moneda?** (Dólares, en millones, porque así se habla de obras grandes en la prensa; con una nota de que son valores de juego.)
3. **¿Un séptimo actor, ambiente?** (No por ahora: árboles, solar y agua de lluvia ya mueven a vecinos e Intendencia. Se puede sumar si en clase hace falta.)
4. **¿Aparece la saga 1930?** (Sí, como un guiño chico con el sello «Saga 1930»: por ejemplo, una nota de Erre al encontrar algo de 1930 al excavar. El arco inspirado en el afiche de Laborde puede ser un servicio opcional, sin ubicación oficial.)
5. **¿Cómo se ve el mapa de 2030?** (Mismo encuadre que el Acto 1, con el barrio de hoy según el vuelo de 2024: Clínicas al norte, pista al oeste, Velódromo al sur, avenidas asfaltadas. Las distancias, acortadas.)

## Pendiente
- Una pregunta de reflexión en el parte de cada mes (hoy la reflexión está en la memoria final).
- La vista previa al ubicar servicios en el celular (hoy se ubican directo donde se toca).
- Edificios reales de hoy alrededor del estadio (por ejemplo, el Hospital de Clínicas), ubicados con fuente.
- La guía docente con preguntas para la clase, y aclarar ahí que los actores son una simplificación.
