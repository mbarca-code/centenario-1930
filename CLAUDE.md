# Centenario 1930 · contexto para Claude Code

Leé este archivo antes de tocar código. Respondé siempre en español rioplatense, con voseo.

## Qué es

Juego web de gestión y construcción. Es una propuesta en dos actos:

- **Acto 1:** el jugador dirige la obra del Estadio Centenario entre el 3 de setiembre de 1929 y el 18 de julio de 1930, contra el reloj, con presupuesto, materiales, turnos, lluvia e imprevistos.
- **Acto 2 · Tu Centenario 2030 (prototipo jugable):** el estudiante diseña la reforma del estadio para 2030 entre intereses en conflicto (vecinos, AUF, Intendencia, hinchas, personas con discapacidad, patrimonio), dirige la obra mes a mes (2027–2029) y presenta su proyecto, que entra en un ranking de la clase. Diseño en `docs/ACTO2.md`.

Lo impulsa Manuel Barca (Laboratorio de Medios, Ceibal) como propuesta para el **NEV · Núcleo Experimental en Videojuegos de Ceibal**. Todavía no es un proyecto aprobado por el NEV: es un prototipo personal.

## Principios del NEV que el juego tiene que respetar

1. **El juego es un medio, no un fin.** Cada mecánica tiene que enseñar algo: proporciones y cálculo (m³ × receta), presupuesto y deuda, planificación con incertidumbre (lluvia, plazos de entrega), historia de 1830–1930, decisiones con costos humanos (turnos nocturnos, seguridad).
2. **Nada de gamificación superficial.** No agregar puntos, medallas o recompensas que no tengan que ver con el aprendizaje.
3. **Evidencia sin datos personales.** El juego registra decisiones con fecha y un resumen semanal (`exportData` en `src/sim.js`). Es anónimo: solo un código de partida aleatorio. **Nunca** pedir nombre, cédula, edad ni mandar datos a un servidor. El jugador copia el registro a mano si quiere.
4. **Accesibilidad y equipos de Ceibal.** Tiene que andar en laptops modestas y en celular, sin instalar nada, con conexión mala. Respetar `prefers-reduced-motion`, objetivos táctiles de 44 px, texto legible.
5. **Aprendizaje progresivo.** El modo con guía abre las mecánicas por etapas (ver `MIS` y `EV.L2`–`EV.L5` en `src/sim.js`). Cualquier mecánica nueva tiene que entrar en una etapa, con su explicación.

## Historia vs. juego

- Los hechos históricos (fechas, Scasso, tres turnos, cemento de Buenos Aires, lluvias, partidos en Pocitos y Parque Central, estufas, costos) están en `docs/HISTORIA.md` con fuente. **No inventar hechos históricos.** Si un dato nuevo es histórico, agregalo ahí con su fuente; si no hay fuente, es "valor de juego" y se dice así.
- Cantidades, precios, rendimientos, capacidades y eventos aleatorios son **valores de juego** para balancear. Están en `src/config.js`.
- **De la saga 1930 (ficción):** el juego es también una pata transmedia de la saga de libros *1930* (Desafío Profundo, de Ana Solari). Erre, sus huecos del pasado, las fotos que deja como pistas y sus cartas son ficción. Están en la tabla "De la saga 1930" de `docs/HISTORIA.md`. Reglas:
  - todo lo que viene de la saga lleva el sello lila **Saga 1930** (`saga:1` en los eventos de `src/sim.js`, constante `SAGA` en `src/ui.js`);
  - se puede ampliar la saga con texto nuevo, pero nunca presentarla como historia ni contradecir los libros;
  - si una pieza de la saga tiene un hecho histórico de fondo (el primer gol en Pocitos, la escultura de Zorrilla), ese hecho va aparte, como "Dato histórico", con su fuente en `docs/HISTORIA.md`;
  - Erre y los personajes son de la saga (Ceibal y UTEC): antes de cualquier uso público, confirmarlo con el equipo de 1930.
- No usar marcas de FIFA (nombre oficial del torneo, logos, trofeo) ni copiar el proyecto arquitectónico oficial de la reforma 2030. "Mundial" y "Copa del Mundo de 1930" en contexto histórico están bien.

## Arquitectura

Sin dependencias ni paso de compilación. ES modules servidos tal cual (GitHub Pages).

```
index.html        estructura de la página
styles.css        estilos (tema claro y oscuro con light-dark())
src/config.js     constantes, fechas, obras, materiales, formatos. Sin estado.
src/sim.js        simulación pura: estado S, tick(), act(), eventos, etapas, resultado. SIN DOM.
src/ui.js         ventanas (oficina, barraca, finanzas, cuadernos), ficha de obra, diálogos y avisos. Lee S y llama a act()/choose()/begin().
src/render.js     dibujo isométrico en canvas 2D. Solo lee S. Su azar (texturas, charcos, animaciones) es fijo y aparte de rng(); tiene modo liviano automático (?liviano lo fuerza). El mapa usa la paleta de día y la noche llega con su ciclo de luz (LUZ), no con el tema. Los toques al encanto (vehículos, obreros, curiosos, perro, vecinos, animales, la pelota) y los festejos se resuelven acá y suenan con sfx() de audio.js; no cambian la partida.
src/audio.js      sonido (Web Audio): interfaz, ambiente y obra generados por código, y la música. Solo lee el estado (y la cámara); su azar va aparte de rng(). Botón de silencio, volumen y tecla M.
src/config2.js    Acto 2: tribunas, opciones, servicios, actores y constantes de la obra. Valores de juego.
src/sim2.js       Acto 2: diseño, actores, obra mensual, resultado, registro y código de proyecto. SIN DOM; su azar es rng2(S), con la misma semilla.
src/ui2.js        Acto 2: la ventana del proyecto (diseño, guía, obra) y ubicar servicios en el mapa.
src/aula.js       Modo aula: junta códigos de proyecto del Acto 2 y la clase vota. Guarda solo en la computadora del docente (localStorage).
src/main.js       arranque y bucle (requestAnimationFrame).
tools/sim.mjs     juega partidas completas sin navegador con bots y resume el balance.
docs/             diseño, historia y decisiones.
assets/           logos de 1930 y de Ceibal, tipografías (Josefin Sans y Mulish, licencia OFL), la música (musica/, del proyecto 1930, permiso por confirmar) y las ilustraciones de las tarjetas finales (cartas/, recortes de las portadas de «1930 La búsqueda», permiso por confirmar).
```

Reglas:
- `sim.js` no puede tocar el DOM ni `window`. Se comunica con la UI por `hooks({toast,changed,ev,end,parte})`. Así se puede correr en Node.
- Todo el azar pasa por `rng()` con la semilla del estado (`S.seed`). Nada de `Math.random()` dentro de la simulación (salvo para generar una semilla nueva en `fresh()`).
- El estado `S` es JSON plano: se tiene que poder serializar y restaurar.
- Si cambiás el formato del estado, subí `v` en `fresh()` y en `main.js`.
- Los textos que vienen del estado y van a HTML se escapan con `esc()` o van por `textContent`.

## Cómo probar

```bash
python3 -m http.server 8000     # y abrir http://localhost:8000
node tools/sim.mjs              # balance: 20 partidas por bot en modo guía
node tools/sim.mjs --modo libre
node tools/sim.mjs --tiempo semanal   # ciclo semanal: los bots deciden solo los lunes
node tools/sim.mjs --seed 1000 --bot prudente --log   # repetir una partida y ver su registro
node tools/sim.mjs --acto 2         # Acto 2: tres bots diseñan y dirigen la obra
# http://localhost:8000/?aula       # modo aula (ranking de la clase del Acto 2)
```

En la consola del navegador, `window.__game` da acceso al estado y a `tick`, `act`, `choose`, `end` para pruebas automáticas.

**Referencia de balance actual** (20 partidas por bot, la cantidad por defecto; los bots son `apurado` con 14 cuadrillas y 3 turnos, `prudente` con 12 cuadrillas, 2 turnos y prioridad a los accesos, y `lento` con 8 cuadrillas y 1 turno):

| Comando | apurado | prudente | lento |
|---|---|---|---|
| `node tools/sim.mjs` (guía, tiempo continuo) | 20 A · ~$ 1.293.000 · termina el día 279 | 20 B · ~$ 749.000, parecido a la historia real | 20 C · ~$ 301.000 |
| `node tools/sim.mjs --tiempo semanal` (guía) | 20 A · ~$ 1.280.000 · termina el día 295 | 20 B · ~$ 731.000 | 20 C · ~$ 296.000 |
| `node tools/sim.mjs --modo libre` (tiempo continuo) | 20 A · ~$ 1.324.000 · termina el día 242 | 18 B, 2 A · ~$ 841.000 | 20 C · ~$ 304.000 |

Acto 2 (`node tools/sim.mjs --acto 2`, 20 partidas por bot; plazo de 32 meses):

| Bot | Diseño | Resultado |
|---|---|---|
| ambicioso (todo reconstruido, dos turnos) | US$ 176,2 M · 70.800 lugares | 20 a tiempo · ~17,9 meses · gasta el 120 % · Intendencia 19, Patrimonio 1 |
| equilibrado (todo reformado) | US$ 61,4 M · 57.000 lugares | 20 a tiempo · ~24,4 meses · 101 % · actores entre 55 y 84 |
| conservador (conservar + accesibilidad) | US$ 14,4 M · 58.800 lugares | 20 a tiempo · ~23,1 meses · 98 % · Patrimonio 84, AUF 44 |

En el Acto 1, A = terminado antes del Mundial (día 313), B = inauguración el 18 de julio (día 318), C = no llegó. En el modo semanal, el simulador también controla que haya 46 partes por partida y que la suma de los gastos semanales cuadre con el total. Después de cualquier cambio de balance, correr los cuatro comandos (los tres del Acto 1 y el del Acto 2) y comparar con esto. Si cambia la referencia, actualizar las tablas.

## Forma de trabajo

- Cambios chicos y verificables. Después de cada cambio: abrir el juego, jugar un rato, correr `tools/sim.mjs`.
- Antes de agregar una mecánica, preguntar qué aprende el estudiante con ella y en qué etapa entra.
- Anotar decisiones de diseño importantes en `docs/DECISIONES.md` (fecha, decisión, por qué).
- Manuel no es programador de formación: explicá las decisiones técnicas relevantes en pocas palabras, sin convertir cada respuesta en una clase.

## Herramientas a futuro

- [game-polish-kit](https://github.com/MatiasMorales/game-polish-kit) (plugin de Claude Code para pulir juegos). Requiere que el juego sea testeable sin interfaz: este repo ya tiene semilla, tiempo paso a paso, simulación separada del DOM y un simulador headless. Falta: replays a partir del registro de acciones y un modo liviano sin efectos. Su QA corre Claude sin controles de permisos: solo en runners de GitHub, nunca en la computadora de trabajo.
