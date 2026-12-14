# Registro de decisiones

| Fecha | Decisión | Por qué |
|---|---|---|
| 2026-12-14 | Empezar por el Acto 1 (obra de 1930) como prototipo jugable | Una experiencia jugable convence más que un documento; el Acto 1 tiene base histórica sólida y es más acotado |
| 2026-12-14 | HTML, CSS y JavaScript sin dependencias ni compilación | Corre en GitHub Pages y en las laptops de Ceibal; cualquiera puede abrirlo y modificarlo |
| 2026-12-14 | Vista isométrica en canvas 2D en lugar de 3D | Liviana para equipos modestos; suficiente para leer la obra |
| 2026-12-14 | Presupuesto inicial de $ 200.000 y comparación con los ~800.000 reales | El sobrecosto histórico es un tema de aprendizaje en sí mismo |
| 2026-12-14 | Registro de evidencia anónimo y copiado a mano | Cuidado de datos de menores; nada se envía automáticamente |
| 2026-12-14 | Tiempo más lento, avance de a un día o una semana, pausa automática | En la primera prueba el juego iba demasiado rápido |
| 2026-12-14 | Modo con guía en 5 etapas, más modo libre | Había demasiados parámetros juntos desde el principio |
| 2026-12-14 | En modo guía, los turnos se habilitan con la excavación al 55% | Si se habilitaban al terminar la excavación, el modo guía era más difícil que el libre |
| 2026-12-14 | Separar la simulación del DOM y agregar un simulador sin navegador | Permite medir el balance con bots y prepara el juego para el game-polish-kit |
| 2026-12-14 | Estética del universo 1930 · La trilogía: negro y dorado (tema oscuro) y sepia (tema claro), detalles Art Deco, tipografías Josefin Sans y Mulish | El juego se propone como parte del universo 1930 de Desafío Profundo; antes se veía infantil |
| 2026-12-14 | Tipografías incluidas en el juego, sin pedirlas a Google | Anda sin conexión y la computadora de cada estudiante no le manda datos a un servidor externo; ambas tienen licencia libre (OFL) |
| 2026-12-14 | Logos de 1930 y de Ceibal en el encabezado, el inicio y el final, siempre con "Prototipo · propuesta para el NEV" | Para presentar la propuesta con su identidad sin darla por aprobada; el logo de Ceibal va en su versión monocromática, como pide el manual de marca sobre colores no institucionales |
| 2026-12-14 | Pantalla completa: el escenario ocupa toda la pantalla y la información va en carteles encima; paneles plegables (hoja que sube en el celular); el pie pasa a un diálogo "Acerca del juego" | Más inmersivo, al estilo de los juegos de gestión (referencia: el juego de Matías) |
| 2026-12-14 | Cámara para moverse y hacer zoom (arrastrar, rueda, pellizco, botones, teclado), sin girar | Vive solo en el dibujo: no cambia el estado guardado ni el balance. Girar obligaría a dibujar cada pieza desde cuatro lados |
| 2026-12-14 | El mapa del entorno sigue la historia y las fotos de la obra en 1930; la disposición es de juego | La historia y la novela *1930: El origen* coinciden (Campo Chivero, chacras, caminos de tierra); así no se inventan hechos. Detalle en HISTORIA.md |
| 2026-12-14 | El terreno cubre toda la pantalla: fuera de la zona navegable siguen las chacras y la ciudad, cada vez más esfumadas | Sin fondo vacío ni bordes de maqueta; el límite de la cámara queda claro sin poner muros |
| 2026-12-14 | Chivas en el terreno que se van con la excavación, y público mirando la obra los domingos | Muestran de un vistazo de dónde se parte y la expectativa de la gente; los dos detalles tienen fuente |
| 2026-12-14 | La pendiente del terreno hacia la tribuna América no se dibuja por ahora | Las tribunas están dibujadas sobre suelo plano; cambiarlo es un trabajo grande |
| 2026-12-14 | Cámara y mapa separados del resto para reutilizarlos en un Acto 2 de construcción libre (cada estudiante arma su Centenario 2030) | Idea de Manuel para un segundo nivel; el Acto 2 todavía no se diseñó |
| 2026-12-14 | Ciclo semanal (planificación, semana, parte de obra) como forma de tiempo por defecto; el tiempo continuo queda como opción secundaria en la pantalla de inicio | Ritmo más claro y momentos de reflexión dentro del juego. El continuo se mantiene mientras sea prototipo, para comparar las dos formas en pruebas con clases |
| 2026-12-14 | Durante la semana el plan queda bloqueado; se puede pausar y cambiar la velocidad | Si se puede cambiar todo con pausa, vuelve a ser el juego continuo. Lo que se pierde por no prever queda a la vista en el parte |
| 2026-12-14 | Se trabajan los 7 días y el parte llega el domingo (el GDD decía sábado) | Descansar los domingos le sacaba un séptimo a la obra y cambiaba mucho el balance; el evento del reclamo ya ofrece los domingos libres como decisión |
| 2026-12-14 | Pregunta de reflexión con cuatro opciones de un clic y un "¿por qué?" opcional; se puede seguir sin responder | Escribir 46 veces cansa; las opciones cerradas son evidencia más fácil de analizar. La pregunta se elige según lo que más pesó en la semana, sin azar, para no alterar la partida |
| 2026-12-14 | Pronóstico honesto en la planificación: solo el día siguiente con la probabilidad real; el resto, la del mes, salvo un temporal anunciado | Planificar con incertidumbre es parte de lo que se aprende; un pronóstico perfecto de 7 días quitaría el problema |
| 2026-12-14 | Los avisos de planificación se calculan en la interfaz, no en la simulación | Usan las mismas estimaciones que ya mostraban los paneles; no cambian el balance y se pueden reescribir fácil después de probarlos con estudiantes |
| 2026-12-14 | El parte se mide de frontera a frontera de semana; el estado pasa a la versión 3 | Una compra hecha en el parte o el lunes cuenta para la semana que empieza, y la suma de los gastos semanales da exacta (el simulador lo controla) |
| 2026-12-14 | En el simulador, `--tiempo semanal`: los bots deciden solo los lunes y responden el parte con una respuesta fija | Para que los bots prueben el ciclo. El apurado termina unos 16 días más tarde que en el modo continuo: decidir una vez por semana deja cuadrillas sin obra y pedidos que salen más tarde. Ese costo es parte de lo que se aprende; el orden A / B / C de los bots se mantiene |
| 2026-12-14 | Al empezar por semanas, un diálogo explica los tres tiempos; en el modo guía, la misión de la etapa 1 termina con «Empezar la semana» | Toda mecánica nueva entra con su explicación (principio 5 de CLAUDE.md) |
| 2026-12-14 | En el celular, al empezar cada planificación y al tocar una obra, sube la hoja de paneles | El pronóstico, los avisos y la información de la obra viven en los paneles, que en el celular arrancan plegados |
| 2026-12-14 | Los diálogos que solo informan ("Acerca del juego", la explicación del ciclo) tienen una cruz arriba a la derecha y se cierran con Escape | Es donde la gente busca cerrar una ventana. Los imprevistos y el parte no tienen cruz porque piden una decisión |
