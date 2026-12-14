# Centenario 1930

Juego web de gestión: dirigís la construcción del Estadio Centenario entre setiembre de 1929 y julio de 1930. Contratás cuadrillas, comprás cemento, hierro y áridos, decidís cuántos turnos trabajar, esquivás la lluvia y financiás la obra con empréstitos. El objetivo es terminar antes de que empiece el primer Mundial, o al menos para el 18 de julio.

Es el primer acto de una propuesta para el NEV (Núcleo Experimental en Videojuegos de Ceibal). El segundo acto propone diseñar el Centenario del Mundial 2030.

**Estado:** prototipo jugable.

## Jugar

- En línea: activar GitHub Pages (ver abajo) y abrir `https://mbarca-code.github.io/centenario-1930/`.
- En tu computadora: en la carpeta del repo, correr `python3 -m http.server 8000` y abrir `http://localhost:8000`. Abrir `index.html` con doble clic no funciona, porque los módulos de JavaScript necesitan un servidor.

## Qué se aprende

- **Matemática aplicada:** cuánto material hace falta (m³ × receta), cuánto rinde cada cuadrilla, cuántos días faltan.
- **Economía:** presupuesto, sobrecostos, deuda e intereses. El plan de 1929 era de 200.000 pesos y la obra costó unos 800.000.
- **Planificación con incertidumbre:** plazos de entrega, pronóstico de lluvia, imprevistos.
- **Historia:** el Uruguay de 1930, el primer Mundial y el centenario de la Jura de la Constitución.
- **Decisiones con costo humano:** turnos nocturnos, cansancio, seguridad en la obra.

El juego guarda un registro anónimo de decisiones que el estudiante puede copiar y entregar al docente. No pide ni envía datos personales.

## Estructura

Ver [CLAUDE.md](CLAUDE.md) (arquitectura y reglas), [docs/GDD.md](docs/GDD.md) (diseño), [docs/HISTORIA.md](docs/HISTORIA.md) (hechos y fuentes) y [docs/DECISIONES.md](docs/DECISIONES.md).

## Publicar con GitHub Pages

Settings → Pages → Source: **Deploy from a branch** → Branch: `main`, carpeta `/ (root)` → Save.
