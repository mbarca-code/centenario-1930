# Centenario 1930 · contexto para Claude Code

Leé este archivo antes de tocar código. Respondé siempre en español rioplatense, con voseo.

## Qué es

Juego web de gestión y construcción. El jugador dirige la obra del Estadio Centenario entre el 3 de setiembre de 1929 y el 18 de julio de 1930. Es el **Acto 1** de una propuesta en dos actos:

- **Acto 1 (este repo, en desarrollo):** la obra de 1930 contra el reloj, con presupuesto, materiales, turnos, lluvia e imprevistos.
- **Acto 2 (pendiente):** diseñar "tu Centenario" para el Mundial 2030, decidiendo entre intereses en conflicto (patrimonio, accesibilidad, sustentabilidad, barrio, costo público, uso posterior).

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
- No usar marcas de FIFA (nombre oficial del torneo, logos, trofeo) ni copiar el proyecto arquitectónico oficial de la reforma 2030. "Mundial" y "Copa del Mundo de 1930" en contexto histórico están bien.

## Arquitectura

Sin dependencias ni paso de compilación. ES modules servidos tal cual (GitHub Pages).

```
index.html        estructura de la página
styles.css        estilos (tema claro y oscuro con light-dark())
src/config.js     constantes, fechas, obras, materiales, formatos. Sin estado.
src/sim.js        simulación pura: estado S, tick(), act(), eventos, etapas, resultado. SIN DOM.
src/ui.js         paneles, diálogos, avisos. Lee S y llama a act()/choose()/begin().
src/render.js     dibujo isométrico en canvas 2D. Solo lee S.
src/main.js       arranque y bucle (requestAnimationFrame).
tools/sim.mjs     juega partidas completas sin navegador con bots y resume el balance.
docs/             diseño, historia y decisiones.
```

Reglas:
- `sim.js` no puede tocar el DOM ni `window`. Se comunica con la UI por `hooks({toast,changed,ev,end})`. Así se puede correr en Node.
- Todo el azar pasa por `rng()` con la semilla del estado (`S.seed`). Nada de `Math.random()` dentro de la simulación (salvo para generar una semilla nueva en `fresh()`).
- El estado `S` es JSON plano: se tiene que poder serializar y restaurar.
- Si cambiás el formato del estado, subí `v` en `fresh()` y en `main.js`.
- Los textos que vienen del estado y van a HTML se escapan con `esc()` o van por `textContent`.

## Cómo probar

```bash
python3 -m http.server 8000     # y abrir http://localhost:8000
node tools/sim.mjs              # balance: 20 partidas por bot en modo guía
node tools/sim.mjs --modo libre
node tools/sim.mjs --seed 1000 --bot prudente --log   # repetir una partida y ver su registro
```

En la consola del navegador, `window.__game` da acceso al estado y a `tick`, `act`, `choose`, `end` para pruebas automáticas.

**Referencia de balance actual** (30 partidas, modo guía): `apurado` (14 cuadrillas, 3 turnos) termina antes del Mundial pero gasta ~1,3 millones; `prudente` (12 cuadrillas, 2 turnos, prioriza accesos) inaugura el 18 de julio gastando ~750.000, parecido a la historia real; `lento` (8 cuadrillas, 1 turno) no llega. Después de cualquier cambio de balance, correr `node tools/sim.mjs` y comparar con esto. Si cambia la referencia, actualizar este párrafo.

## Forma de trabajo

- Cambios chicos y verificables. Después de cada cambio: abrir el juego, jugar un rato, correr `tools/sim.mjs`.
- Antes de agregar una mecánica, preguntar qué aprende el estudiante con ella y en qué etapa entra.
- Anotar decisiones de diseño importantes en `docs/DECISIONES.md` (fecha, decisión, por qué).
- Manuel no es programador de formación: explicá las decisiones técnicas relevantes en pocas palabras, sin convertir cada respuesta en una clase.

## Herramientas a futuro

- [game-polish-kit](https://github.com/MatiasMorales/game-polish-kit) (plugin de Claude Code para pulir juegos). Requiere que el juego sea testeable sin interfaz: este repo ya tiene semilla, tiempo paso a paso, simulación separada del DOM y un simulador headless. Falta: replays a partir del registro de acciones y un modo liviano sin efectos. Su QA corre Claude sin controles de permisos: solo en runners de GitHub, nunca en la computadora de trabajo.
