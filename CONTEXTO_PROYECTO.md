# Contexto del proyecto — Alevín D

## Protocolo anti-regresión — aplicar antes de editar `index.html`

1. **Descargar siempre la versión real y desplegada antes de editar**: `https://raw.githubusercontent.com/andalar10/alevin-d/main/index.html` (ajustar si el repo/rama cambian). No editar nunca a partir de la copia que esté en el contexto de la conversación sin verificar antes que coincide con la desplegada.
2. **Comprobar funciones marcadoras tras cada cambio** (grep sobre el fichero para confirmar que siguen presentes): `calcularCodigos`, `instalarApp`, `renderCuarto`, `renderEditorLineasCuarto`, `renderCampoCuarto`, `guardarCuarto`, `golRapido`, `incrementarMarcador`, `renderPartidoDetalle`, `subirFotoConvocatoria`, `subirConvocatoriaPdf`, `renderSeccionConvocatoriaPdf`, `dibujarPaginaPartido`, `dibujarConvocatoriaManuscrita`, `gruposConvocatoriaApp`, `anadirGol`, `renderAdmin`, `conSpinner`, `irAPartidoActual`, `renderLibro`, `cargarDatosLibro`, `renderEstadisticas`, `cargarEstadisticas`, `calcularEstadisticasJugadores`, `consultaIncidencias`, `participacionCuarto`, `renderIncidenciasCuarto`, `anadirExpulsion`, `anadirSustitucion`, `borrarIncidencia`, `errorAlineacionIncidencias`, `dibujarIncidencias`.
3. **Actualizar `CHANGELOG.md`** tras cada cambio relevante, describiendo la funcionalidad, no detalles técnicos.
4. **Validar sintaxis JS** con `node --check` tras cada edición (extraer el bloque `<script>` inline, comprobar el último match).

## Modelo de datos (Supabase, proyecto `fxgjzfpasyxwiegmiwzb`, compartido con `compra-familiar`)

Todas las tablas del proyecto viven en el esquema `public` con el prefijo `alevin_d_` para no mezclarse con las de otras apps que comparten este mismo proyecto de Supabase (usado como backend de identidad común). El login usa el mismo proyecto pero los datos están aislados por prefijo + RLS restringido al email `andres.alarcon@gmail.com`.

- `alevin_d_jugadores` — plantilla (fijos y temporales), con `dorsal` y `activo`.
- `alevin_d_tipos_partido` — catálogo ampliable (Amistoso, Liga, …).
- `alevin_d_partidos` — rival, fecha, hora, condición, tipo, imagen del partido (`foto_convocatoria_path`, ruta en Storage; en la interfaz se llama "Imagen del partido"), resultado final y, para la convocatoria del entrenador en PDF: `convocatoria_pdf_path` (PDF original), `convocatoria_img_path` (captura PNG de la 1ª página, recortada), `convocatoria_texto` (transcripción editable) y `convocatoria_texto_origen` ('texto' | 'ocr' | 'editado').
- `alevin_d_convocatoria` — qué jugadores fueron convocados a cada partido (permite dorsal puntual distinto, para temporales).
- `alevin_d_cuartos` — hasta 4 por partido, con resultado parcial.
- `alevin_d_alineacion_cuarto` — jugador + línea táctica + orden dentro de la línea + código de posición calculado (o corregido a mano).
- `alevin_d_goles` — goleador y asistente (opcional) por cuarto.
- `alevin_d_incidencias` — por cuarto: `tipo` ('expulsion' | 'sustitucion'), `jugador_id` (expulsado o el que sale), `jugador_entra_id` (solo sustitución), `minutos`, `motivo`. Se borra en cascada con el cuarto. La alineación guarda a quien empezó; el reparto (½ + ½ en sustituciones, la expulsión no resta) se calcula con `participacionCuarto` y `calcularEstadisticasJugadores`. Una sola sustitución por jugador y cuarto.
- Bucket de Storage `alevin-d-fotos` (privado, RLS restringido al mismo email) para las fotos de convocatoria.

## Lógica de posiciones

La línea táctica de cada jugador (portero/defensa/medio/media punta/delantero) la elige el usuario al introducir la alineación — es una decisión táctica, no deducible del número de líneas. Dentro de cada línea, el orden de introducción es siempre de derecha a izquierda (visto desde el equipo, que ataca hacia abajo). El código de posición se calcula a partir de (línea, nº de jugadores en esa línea) según esta tabla:

- Defensa: 1→DCC · 2→DCD,DCI · 3→LD,DCC,LI · 4→LD,DCD,DCI,LI
- Medio: 1→MC · 2→MCD,MCI · 3→MCD,MC,MCI · 4→MD,MCD,MCI,MI
- Media punta: siempre 1 jugador → MP
- Delantero: 1→DC · 2→DD,DI · 3→ED,DC,EI

Si aparece una combinación no prevista, el código queda vacío/editable a mano en la interfaz — no bloquea el guardado. Al confirmarse un nuevo caso, añadir la entrada correspondiente a `TABLA_POSICIONES` en `index.html` y a esta tabla.

El portero de un cuarto, si se deja vacío, se hereda del cuarto anterior del mismo partido (se busca hacia atrás hasta encontrar uno).

## Pendiente

- Estadísticas finales del libro (más cuartos jugados, más goles, más asistencias) separadas por tipo de partido: pendiente de añadir al libro/PDF. (El libro por partidos y el PDF ya están hechos: ver `renderLibro`, `dibujarPaginaPartido`, `descargarLibroPdf`.)
- Reconocimiento de convocatoria/alineación a partir de foto (como `extraer-alineacion` en Fútbol Jueves Mundial): de momento se prueba la entrada manual; si resulta incómoda, se añadirá una Edge Function con Claude Vision para extraerlo directamente de la foto que envía el entrenador.

## Estado de la vista de cuartos (desde 2026-09-12)

Cada cuarto puede estar en dos modos, independientes del acordeón abierto/cerrado (`CUARTOS_ABIERTOS`):
- **Editor de líneas** (`renderEditorLineasCuarto`): el formulario clásico de añadir/quitar jugadores por línea. Se muestra si el cuarto no tiene alineación guardada aún, o si está en el set `EDITANDO_CUARTO` (el usuario pulsó "✏️ Editar alineación").
- **Vista de campo** (`renderCampoCuarto`): solo lectura, jugadores agrupados por línea con su código de posición, y un botón "⚽ +1" por jugador para gol rápido (`golRapido`). Es el modo por defecto en cuanto el cuarto tiene alineación guardada.

Al guardar (`guardarCuarto`) se hace `EDITANDO_CUARTO.delete(n)`, así que tras guardar pasa automáticamente a la vista de campo.

El marcador de cada cuarto tiene botones +1/-1 (`incrementarMarcador`) que, si el cuarto ya existe en BD, actualizan `goles_equipo`/`goles_rival` al momento (sin esperar al botón "Guardar alineación").

## Persistencia de navegación (localStorage)

- `alevin_d_vista`: última pantalla visitada (`jugadores`/`partidos`/`libro`/`admin`/`partido-detalle`). Al recargar, `cargarTodo()` la usa para no volver siempre a "Jugadores".
- `alevin_d_partido_actual_id`: último partido abierto, independientemente de por dónde se navegue después. Alimenta el botón "⚡ Partido actual" del menú (`irAPartidoActual`).
- `alevin_d_ultimo_tipo_partido`: (ya existía) último tipo de partido usado al crear uno nuevo.

## Rendimiento de `cargarDetallePartido`

Antes se pedía la alineación y los goles cuarto a cuarto dentro de un bucle `for` con `await` secuencial (hasta 8 peticiones extra). Ahora se piden todas las alineaciones y todos los goles del partido de una vez con `.in('cuarto_id', idsCuartos)`, en paralelo con la convocatoria y los cuartos vía `Promise.all`, y se reparten en memoria por número de cuarto. Si se toca esta función, mantener el patrón de "una consulta por tabla para todo el partido", no una por cuarto.

## Orientación del campo (vista de solo lectura, `renderCampoCuarto`)

Las líneas se pintan de arriba a abajo en el orden `['delantero','media_punta','medio','defensa','portero']` — portero abajo, como el propio banquillo mirando hacia el campo. Dentro de cada línea, el eje izquierda/derecha NO se ha tocado: sigue usando `flex-direction: row-reverse` sobre el array ya ordenado por `orden_en_linea` (que respeta "primero = más a la derecha" de la convención de entrada), así que el último de la línea (el "…izquierdo": DCI, MCI, LI) queda a la izquierda de la pantalla y el primero a la derecha. Si en algún momento se ve al revés en el dispositivo real, el punto a revisar es ese `row-reverse` en `.campo-linea`, no el orden de las líneas.

## Estadísticas y libro de temporada

- `renderEstadisticas`/`cargarEstadisticas`/`calcularEstadisticasJugadores`: una única consulta a `alevin_d_alineacion_cuarto` (con `alevin_d_cuartos(goles_rival)` embebido) y otra a `alevin_d_goles`, agregadas en memoria por `jugador_id`. Cuartos de portero cuentan goles encajados sumando `goles_rival` de los cuartos en los que ese jugador jugó en la línea `portero`.
- `renderLibro`/`cargarDatosLibro`: de momento es una vista previa en HTML dentro de la propia app (no un PDF), con toda la información de cada partido — resultado, alineación por cuarto y goles/asistencias. Pendiente: generar el PDF real (jsPDF, ver patrón ya usado en Fútbol Jueves Mundial) a partir de estos mismos datos, añadiendo estadísticas de equipo y diseño.

## Libro de temporada (PDF)

Las páginas se dibujan en canvas A4 (1240×1754 px) y se usan tanto para la vista previa como para el PDF (jsPDF, en `vendor/`). Los escudos NO se almacenan aparte: se usa la foto del cartel de convocatoria (`foto_convocatoria_path`, bucket `alevin-d-fotos`) como cabecera de cada página. Los rótulos usan la fuente Google `Bangers` (constante `FUENTE_TITULO`; cámbiala ahí y en el `<link>` del `<head>` si se quiere otra). Título de sección: `tituloSeccionLibro` ("Pretemporada" lleva el añadido "Temporada"); nombre del equipo en `NOMBRE_COMPLETO_EQUIPO`.

## Libro de temporada (ya implementado)

Se dibuja en canvas (A4 a 150 ppp) y se exporta con jsPDF. Una portada por sección (tipo de partido + temporada) y una página por partido. La plantilla de página depende de la orientación de la imagen del partido (horizontal / vertical, ver `dibujarPaginaPartido`). La convocatoria del entrenador tiene 4 modos elegibles en la pantalla del libro: `app` (por defecto: hoja manuscrita con convocados y no disponibles+motivo sacados de `alevin_d_convocatoria` y `alevin_d_no_convocados`, sin PDF), imagen del PDF, transcrita del PDF (fuente Caveat) o ninguna. Solo salen como ausentes los jugadores con motivo anotado.

El PDF de la convocatoria se procesa en el navegador con pdf.js (en `vendor/`, cargado bajo demanda): captura de la 1ª página + texto (`getTextContent`); si no hay texto se usa Tesseract.js (OCR, con su motor y el diccionario español en `vendor/`).

## Diseño del libro (desde 2026-12-22)

- `generarPaginasLibro` hace primero un plan de páginas (para que el índice sepa los números) y luego dibuja. Orden: `dibujarPortadaLibro`, `dibujarIndice`, `dibujarEquipo`, y por sección `dibujarPortadaSeccion`, `dibujarPaginaPartido` y `dibujarEstadisticasLibro`; al final, estadísticas globales y `dibujarFirmas`.
- La portada usa `icons/escudo-san-cayetano.png` (PNG transparente sacado del cartel de la Jornada 7, porque no había un original suelto; si aparece uno mejor, basta con sustituir el fichero).
- Colores por tipo en `TEMAS_LIBRO`; letra en `FUENTE_TITULO` (Barlow Condensed; sustituye a Bangers). Los textos se escriben con `escribir()`.
- `dibujarPaginaPartido` tiene 6 composiciones: arriba / camposIzq / camposDer (imagen horizontal o sin imagen) e izq / centro / der (vertical).
- La vista previa usa `ESCALA_LIBRO` 1 y el PDF 1,6 (unos 240 ppp). Páginas opcionales en `EXTRAS_LIBRO`.
- Las consultas de Supabase devuelven como mucho 1000 filas: con unos 35 partidos la tabla de alineaciones lo supera y habrá que paginar `cargarDatosLibro` y `cargarEstadisticas`.

## Histórico de decisiones

- El acceso pasó de "enlace mágico" (OTP por email) a email+contraseña: el envío de correo por defecto de Supabase tiene un límite muy bajo (pensado solo para pruebas) y se compartía con `compra-familiar`, lo que lo agotaba enseguida. Además, para una app de uso al pie del campo, depender del correo en cada entrada era poco práctico.
- La cuenta `andres.alarcon@gmail.com` ya existía en este proyecto de Supabase (de pruebas anteriores de `compra-familiar`) sin contraseña; se le añadió una directamente por SQL la primera vez en vez de recrearla, para no perder su `id` ni duplicar usuarios.

- 2026-11-07: la convocatoria en PDF se procesa al subirla (captura + texto guardados en BD/Storage) en vez de al generar el libro, para que el libro sea rápido y la transcripción se pueda corregir. "Foto de convocatoria" pasó a llamarse "Imagen del partido" solo en la interfaz; la columna `foto_convocatoria_path` no se renombró para no tocar datos existentes.
- 2026-11-07: tras ver un PDF real de convocatoria (dorsal+nombre de convocados, No disponibles con motivo, hora, lugar, jornada, equipación) se decidió que el libro dibuje la convocatoria con los datos que ya hay en la app; el PDF queda como opción. Faltan en BD, por si se quieren: jornada, lugar, equipación y hora de convocatoria.
- 2026-12-22: añadido el acceso con Google (`entrarConGoogle`, flujo PKCE, mismo proveedor de Supabase que las otras apps). La contraseña se mantiene como alternativa. El acceso sigue limitado a `andres.alarcon@gmail.com` por RLS. La dirección `https://andalar10.github.io/alevin-d/` debe estar en las Redirect URLs de Supabase; si no, Google devuelve al usuario a `compra-familiar`.
- 2026-12-26: la app pasa a Vercel (`https://alevin-d.vercel.app`, proyecto `alevin-d`; cada push a `main` publica) para no compartir dirección, y con ella la sesión guardada, con otros proyectos de `andalar10.github.io`. Solo se entra con Google: se quitan la contraseña y «Crear cuenta», y la base de datos exige que la sesión venga de Google (`amr` = `oauth`). La dirección nueva debe estar en las Redirect URLs de Supabase.
- Las cabeceras de seguridad están en `vercel.json`. Si la app necesita conectar con otro servidor, hay que añadirlo ahí; si no, el navegador lo bloquea.
- Todo dato que se escriba en pantalla con `innerHTML` pasa por `escHtml`.
