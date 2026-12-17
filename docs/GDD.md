# Centenario · documento de diseño

## Ficha

| | |
|---|---|
| Público | Ciclo básico (12 a 15 años), adaptable a 6.º de escuela |
| Objetivo de aprendizaje | Decidir con recursos limitados y argumentar; matemática aplicada; historia de 1830–1930; ciudadanía y bien público |
| Mecánica central | Gestionar tiempo, gente, materiales y plata (Acto 1); diseñar entre intereses en conflicto (Acto 2) |
| Evidencia | Registro anónimo de decisiones, parte de obra semanal con una pregunta de reflexión, y respuestas finales |
| Plataforma | Navegador, sin instalación; laptops de Ceibal y celular |
| Línea del NEV | Célula de Desarrollo de experiencias jugables; vínculo con 1930 / Desafío Profundo; Investigación (evidencia) |

## Acto 1 · La obra contra el reloj (prototipo actual)

**Qué hace el jugador:** asigna cuadrillas a obras con dependencias (excavación → cimientos → tribunas → torre; campo y accesos aparte), compra materiales con distintos plazos, elige turnos, reacciona a imprevistos y pide empréstitos.

**Dos formas de pasar el tiempo**, que se eligen en la pantalla de inicio:
- **Por semanas (por defecto):** el ciclo semanal que se describe abajo.
- **Continuo (opción secundaria):** el tiempo corre día a día, con pausa, avance de a un día o una semana y tres velocidades. Se mantiene mientras el juego sea prototipo, para comparar las dos formas en pruebas con clases.

**Condición para inaugurar:** campo listo, accesos terminados y tribunas para al menos 40.000 personas.

**Resultados posibles:**
- A: estadio completo antes del 13 de julio ("le ganaste a 1930").
- B: inauguración el 18 de julio, como en la historia.
- C: el estadio no llega.

**Modo con guía, en 5 etapas:** excavar (gente) → materiales → hormigón, lluvia y turnos → la plata → las tribunas. Cada etapa se abre con una explicación corta y tiene una misión de 2 o 3 objetivos.

### Ciclo semanal (implementado)

Inspirado en el ritmo de día y noche de The Wagon Road. Las semanas van de lunes a domingo y se trabajan los 7 días. La primera es corta (el 3 de setiembre de 1929 fue martes) y la última termina el 18 de julio: en total, 46 partes de obra.

1. **Lunes · planificación:** el tiempo se detiene. El jugador asigna cuadrillas, hace pedidos y elige turnos. Tiene a la vista:
   - **el pronóstico de la semana:** el día siguiente muestra la probabilidad real; los demás, la del mes, salvo que se haya anunciado un temporal;
   - **avisos que proyectan el plan sobre la semana:** si la caja alcanza para los jornales, qué material se termina y cuándo, qué obra termina a mitad de semana y deja cuadrillas sin trabajo, qué cuadrillas van a esperar una obra que todavía no se puede empezar.
   En el estadio, las cuadrillas asignadas esperan quietas en su obra.
2. **Semana · ejecución:** la semana corre sola hasta el domingo. Se puede pausar y cambiar la velocidad, pero el plan queda fijo hasta el lunes. Los imprevistos interrumpen y piden una decisión.
3. **Domingo · parte de obra:**
   - el gasto de la semana, la caja al cerrar, los días con lluvia y los accidentes;
   - el avance de cada obra (de qué porcentaje a qué porcentaje);
   - el gasto por rubro: jornales, materiales y otros;
   - las jornadas perdidas y por qué: lluvia, falta de material, esperando otra obra, cuadrillas sin obra, sin plata, paro (una jornada es una cuadrilla parada un día);
   - los hechos de la semana;
   - **una pregunta de reflexión**, elegida según lo que más pesó en la semana (falta de material, falta de plata, lluvia, cuadrillas ociosas o, si no pasó nada de eso, "¿salió como la planificaste?"). Se responde con una de cuatro opciones de un clic y un "¿por qué?" opcional, con la nota de no escribir datos personales. Se puede seguir sin responder.

   La respuesta queda en el registro de decisiones (resaltada en el Libro de obra, dentro de Cuadernos) y en la exportación para el docente, dentro de `partes`. Es anónima, como el resto.

Al empezar una partida por semanas, un diálogo corto explica los tres tiempos. En el modo guía, la misión de la etapa 1 cambia para terminar con «Empezar la semana», y las explicaciones de cada etapa esperan a la planificación del lunes, cuando ya se pueden usar sus controles.

Ventajas: ritmo claro, menos ansiedad, momentos de reflexión integrados y un punto natural de registro de evidencia.

### Pantalla y mapa

- **Pantalla completa:** el mapa ocupa toda la ventana y no hay columna fija. Pensado primero para la computadora; en el celular, las ventanas suben como hojas desde abajo.
- **Cada cosa se gestiona donde está:**
  - **Almanaque** (arriba al centro): la fecha, los días que faltan y la lluvia de cada día de la semana (los que pasaron, si llovió; los que vienen, la probabilidad, con un ícono de pronóstico: despejado, algo nublado, nublado, lluvia o tormenta). Tocar uno de los días que vienen adelanta el juego hasta ese día: corre a la velocidad máxima y pausa al llegar. Un imprevisto lo frena en el medio; pausar a mano lo cancela. En el modo semanal, si se está planificando, arranca la semana (no pasa del domingo).
  - **Caja** (abajo a la derecha): al tocarla se abre la ventana de Finanzas (caja, gastos, deuda y empréstitos).
  - **Oficina de obra** (un galpón con cartel en el obrador, al este del estadio, y un botón abajo): su ventana tiene Obras y Personal.
  - **Barraca** (el comercio de materiales del barrio, frente a la entrada de la obra, del otro lado del camino, y un botón abajo): su ventana tiene los materiales (pedidos, existencias y entregas). En el modo con guía se abre en la etapa 2.
  - **Ficha chica de la obra:** al tocar una obra en el mapa aparece al lado, con el avance, las cuadrillas (− y +) y cuánto dura el material. «Ver en la oficina» abre la ficha completa.
  - **Cuadernos** (arriba): el Libro de obra (el registro de decisiones) y, desde que llega el sobre, la Libreta de Erre.
  - **Cartel de la semana** (abajo a la izquierda, junto a «Empezar la semana»): los avisos de planificación.
- **Íconos con nombre:** los controles de tiempo y de cámara son solo íconos; la caja, la oficina, Cuadernos, Acerca del juego y las pestañas de la oficina llevan ícono y una palabra. Al pasar el mouse (o al llegar con el teclado) aparece el nombre completo. Los íconos son de Font Awesome Free 6, la familia del banco de íconos de Ceibal.
- **Dibujo pulido:** sombras con sol del noreste, textura de papel antiguo, pasto y tierra, hormigón con juntas y madera con tablas; escalones, baranda, ventanas y andamios en el estadio; cargadores, carretillas, polvo, humo de braseros y la bandera de Uruguay flameando; lluvia con charcos que se secan en dos días y, en el tema oscuro, faroles y ventanas encendidas. Si la computadora va lenta, el juego apaga solo los adornos (modo liviano; también con `?liviano` en la dirección).
- **El terreno:** el campo queda por debajo del nivel de la calle (se hunde con la excavación, con talud y después muro); el suelo baja hacia la tribuna América, sugerido con sombra y curvas de nivel, y esa tribuna se apoya en un zócalo de hormigón con una cuña en su extremo. Es una pendiente sugerida, no un terreno 3D.
- **El avance se ve en el piso:** la excavación crece como un abanico alrededor del óvalo, con el frente de trabajo marcado, estacas en lo que falta y montículos de tierra que se retiran al final; los cimientos se cuelan por tramos, con el hormigón fresco más oscuro y el encofrado en el frente; el césped crece en manchones que se van uniendo. Así el porcentaje de cada obra también se lee en el mapa.
- **Día y noche:** el mapa pasa de a poco por día, atardecer, noche y amanecer, en un ciclo propio de 60 s de juego corriendo (un día de juego dura 1-3 s y atarlo a la hora haría parpadear la pantalla); se detiene en pausa, al planificar y con un aviso abierto. Al atardecer se prenden ventanas, faroles y braseros; los reflectores del estadio, solo con turno nocturno y de noche. De noche cantan grillos en lugar de pájaros. Los dos temas comparten el mapa: el tema cambia solo la interfaz.
- **Obras que crecen de a poco:** el dibujo muestra el trabajo de cada día creciendo a lo largo de ese día, y lo completa enseguida si el tiempo se detiene. Las tribunas se construyen grada por grada (primero la de adentro) y tramo por tramo, con varios tramos a la vez: sube el encofrado de madera con su andamio y el hormigón lo sigue desde abajo. La torre y los accesos se llenan de hormigón sin saltar de color al terminar. Solo dibujo: la simulación, los paneles y el registro usan los valores reales.
- **Pantalla final con tarjetas:** arriba, el resultado con una ilustración de los libros y tres datos (lugares, fecha de terminación, decisiones). Abajo, una mano de tarjetas que se reparten de a una y se dan vuelta al tocarlas (también con Enter o espacio): hasta 3 logros, hasta 3 cosas que faltaron (las de más peso) y 2 consejos para la próxima según lo que más frenó la obra, más el costo comparado con 1929 y 1930 y, si se jugó la saga, los huecos de Erre. Todo sale de los contadores de la partida. Las preguntas para pensar siguen igual y el registro para el docente queda en una sección que se despliega.
- **Vida en la obra:** calles hasta el pozo (con rampa), la barraca y una parada junto a la Oficina. Camiones y carros traen los pedidos cuando llegan, llevan material de la barraca a las obras que trabajan y se llevan la tierra de la excavación; un camión de obreros por turno para en la parada. Los montones de tierra tienen volumen, el pozo muestra capas y las pilas de la barraca y la obra siguen al depósito.
- **Encanto:** al tocar un camión toca bocina, un carro relincha, un obrero saluda (y se abre su obra) y el perro de la obra ladra. Cada obra terminada se festeja (cuadrilla que salta y tira las gorras, bandera de Uruguay, papel picado y aplauso). Curiosos asomados al alambrado, más a medida que avanza la obra.
- **Vida en el entorno:** los vehículos apuntan hacia donde van y giran de a poco en las curvas. Los caminos son franjas con ancho real, orillas de pasto gastado, bordes y huellas de ruedas. La pista de atletismo tiene forma de pista (dos rectas y dos curvas), 4 carriles, cordón, línea de llegada y césped con franjas. Alrededor hay vecinos que pasean, gurises con una pelota en la pista, chacareros con la azada, vacas y un caballo, humo en algunas chimeneas, árboles que se mecen, una bandada que cruza cada tanto y un auto y dos carros por las calles del borde. Todo se puede tocar (saludan, mugen, la pelota rebota) y no cambia la partida. De noche casi no queda nadie afuera. En el modo liviano se apagan el humo, el balanceo y la bandada.
- **Nubes:** la partida arranca con la cámara lo más lejos posible y la pantalla tapada de nubes, que se abren desde el centro en unos segundos (después del primer cartel, si lo hay): la mirada llega desde arriba. Después quedan nubes quietas sobre el límite del mapa: están ancladas al terreno, justo donde termina lo que se puede ver, y aparecen al llegar con la cámara a un borde, entrando apenas en la pantalla. Son translúcidas, de un crema tostado cerca del sepia del mapa; se ponen grises con lluvia y las tiñe el ciclo de luz. Es solo de la capa más lejana: desaparece con el primer acercamiento. Sombras muy suaves de nubes cruzan el suelo, salvo con lluvia, de noche o en el modo liviano.
- **Entorno del Parque Batlle:** el mapa se ve desde el noroeste, por encima de la tribuna América, como en la vista aérea actual del estadio que eligió Manuel: la torre queda al fondo a la izquierda, detrás de la Olímpica, vista de frente por encima de la cancha. A la derecha, del lado de la América, están la pista de atletismo y el parque con avenidas curvas, y más lejos los pabellones del Hospital Pereira Rossell. Adelante corre una calle recta un poco en diagonal, con la barraca entre esa calle y el camino de la obra; del otro lado empieza la ciudad. La ciudad no es una grilla: cada barrio tiene su grilla torcida y las avenidas diagonales cortan manzanas en triángulos y trapecios, como en el mosaico de 1926. Las chacras de afuera tienen formas torcidas. La tierra que sale del pozo forma una mancha clara hacia adelante. Las ubicaciones salen del mosaico aéreo de 1926 y de las fotos del CdF reunidas en el dossier del parque; las distancias están acortadas y la ciudad está inspirada en el mosaico, no calcada.
- **Avisos sin leer todo:** un «!» dorado sobre la oficina (en el mapa y en su botón) cuando hay cuadrillas sin obra; sobre la barraca cuando un material se acaba en menos de 3 días sin pedido en camino; y sobre la caja cuando la plata baja de $ 15.000 o no alcanza para los jornales de la semana.
- **Ventanas flotantes, una por vez:** se cierran con la cruz, con Escape o tocando de nuevo su botón. Con una ventana abierta, los botones de la cámara se corren a su izquierda.
- **Cámara:** arrastrar para moverse, rueda o pellizco para el zoom, botones y teclado. No gira. El límite de la cámara es el borde del mapa.
- **Mapa del entorno:** sigue la historia y las fotos de la obra en 1930: el Campo Chivero entre chacras, caminos de tierra, el obrador con galpones, maderas y grúas, el parque con la pista de atletismo, y la ciudad de casas bajas al fondo. Chivas que se van con la excavación y público los domingos. La disposición es de juego, no un plano (detalle y fuentes en `docs/HISTORIA.md`).
- **El terreno cubre toda la pantalla:** fuera de la zona navegable siguen las chacras y la ciudad, cada vez más esfumadas.

### Capa de la saga 1930 (implementada)

El juego es también una pata transmedia de la saga de libros *1930* (Desafío Profundo). Todo lo que viene de la saga lleva el sello lila **Saga 1930**, y los hechos históricos que aparecen junto a la ficción van aparte, con fuente.

- **El sobre de Erre (día 6):** una carta de Erre, el viajero del tiempo de la saga, con los cuatro huecos de 1930. Quedan en la Libreta de Erre, dentro de Cuadernos.
- **Hueco a) La escultura de la torre:** al terminar la torre, decidir si se encarga la *Alegoría de la Victoria* de Zorrilla (histórica, nunca colocada): cuesta plata y frena la obra.
- **Hueco b) El arco de Pocitos:** tres fotos de Erre escondidas en el mapa, que se encuentran recorriéndolo con la cámara. Cada una trae un fragmento de ficción y un dato histórico (el primer partido y el primer gol del Mundial, la demolición del Estadio Pocitos). Con las tres, el 13 de julio se decide si se manda una cuadrilla a salvar el arco.
- **Huecos c) y d) El tercer puesto y Alemania:** no se reparan desde la obra; se muestran con su dato histórico.
- **Final:** la tarjeta «Los huecos de Erre» de la pantalla de cierre muestra cómo quedó cada hueco, cuántos de los dos reparables se repararon y una última carta de Erre que remite a los libros.
- **Qué se aprende:** separar historia de ficción (trabajo con fuentes), y que reparar un hueco cuesta tiempo y plata justo cuando más faltan: se entiende por qué en 1930 no pasó.

### Otras ideas pendientes
- Revisar con partidas reales qué preguntas del parte salen más: con los bots, la de cuadrillas ociosas sale en más de la mitad de las semanas.
- Manipulación directa: arrastrar cuadrillas sobre el estadio.
- **Sonido:** botón de silencio, volumen y tecla M; se suspende con la pestaña oculta. Cuatro capas:
  - **Interfaz**, generada por código: botones, ventanas, monedas, campana de la semana, imprevistos, cartas de Erre, parte y final.
  - **Ambiente**, generado por código y según el clima del día: viento que sube y baja, pájaros (a veces un benteveo) y lluvia.
  - **Obra**, generada por código: picos y palas en la excavación, hormigonera en lo de hormigón, martillos y serrucho en lo que se encofra. Cada obra suena desde su lugar, más fuerte cuanto más cerca está la cámara, y solo con cuadrillas trabajando y el tiempo corriendo.
  - **Música** del proyecto 1930: «Eleven oriental» en el inicio; «Quirky Tango» y «Eleven oriental» alternadas durante la partida; la versión electrónica en el final (guardada también para el Acto 2). Se baja después del primer clic y no se baja con el sonido apagado.
- Replays a partir del registro de acciones (requisito del game-polish-kit).
- Más textos de contexto histórico en el parte semanal (prensa de la época).
- Versión para docentes: guía de uso y preguntas para discutir en clase.

## Acto 2 · Tu Centenario 2030 (prototipo jugable)

El estudiante diseña la reforma del estadio para 2030, dirige la obra y presenta su proyecto a la clase. No gana quien construye más grande: hay actores con intereses que chocan (vecinos del Parque Batlle, AUF, Intendencia, hinchas, personas con discapacidad, patrimonio) y cada decisión los afecta. El diseño completo está en `docs/ACTO2.md` y los hechos de 2030, con fuente, en `docs/HISTORIA.md`.

- **Entrada:** desde la pantalla de inicio (dos botones, Acto 1 y Acto 2) y con un botón al terminar el Acto 1.
- **Diseño:** una ficha por tribuna (conservar, reformar o reconstruir; techo; butacas o más filas; accesibilidad) y la torre (dejarla o restaurarla; no se puede demoler). Diez servicios que se ubican libremente en el mapa (transporte, verde, energía, agua, comercios, museo, estacionamiento, el arco). Seis medidores de actores que se mueven con cada decisión y explican por qué.
- **Obra:** 32 meses, de abril de 2027 a noviembre de 2029. Cada mes se planifica qué tribunas se cierran al público y si se trabaja en uno o dos turnos, corre y cierra con un parte. Imprevistos de hoy: permisos, financiación, suba de costos, lluvia, ruido, partidos grandes y un hallazgo de 1930 (con la carta de Erre, de la saga).
- **Mapa:** el barrio de hoy (asfalto, plazas, casas más altas) y el estadio como lo diseñó el estudiante, con demolición, fundaciones, grúas y vallas mientras dura la obra.
- **Cierre:** nivel A, B o C (valores de juego), tarjetas por actor, costo, plazo y lugares, una comparación con 1930 y la memoria del proyecto (tres preguntas). Todo va al registro anónimo.
- **Ranking de la clase, sin servidor:** el estudiante copia un código de proyecto y se lo pasa al docente; en el modo aula (`?aula`) el docente junta los códigos, muestra cada estadio en el mapa y la clase vota, a la vista o con votos ocultos.
- **Guía:** cuatro etapas (las tribunas, el entorno, la obra, el cierre). Sin guía, todo abierto.
- **Simulador:** `node tools/sim.mjs --acto 2` juega con tres bots (ambicioso, equilibrado, conservador).

Alternativa que se evaluó: hacer la construcción en Minecraft Education y dejar en la web solo la capa de actores y decisiones. Se optó por mantener todo en la web, sobre el mismo mapa del Acto 1.

## Riesgos y cuidados
- Propiedad intelectual: no usar marcas de FIFA ni el proyecto oficial de la reforma. Los logos de 1930 y de Ceibal se usan siempre con la leyenda "Prototipo · propuesta para el NEV"; antes de cualquier uso público, confirmarlo con Legales de Ceibal.
- Personajes de la saga: Erre y los huecos son de la saga *1930* (Ceibal y UTEC). Antes de cualquier uso público, confirmarlo con el equipo de 1930.
- Fotos de época: el juego no las muestra, solo se inspira en ellas (las fotos de Erre son dibujos del juego). Si algún día se muestran, pedir permiso (fuente en `docs/HISTORIA.md`).
- Datos de menores: el registro se mantiene anónimo y local.
- Evitar que la economía tape el aprendizaje: cada número tiene que poder explicarse.
