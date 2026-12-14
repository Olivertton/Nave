# Nave · etapa 8

Groovebox para hacer pistas de hard techno y schranz en la tablet. Todo el sonido se sintetiza dentro de la app, sin samples. Es la compañera de [Mesa_dj](https://github.com/Olivertton/Mesa_dj): lo que produzcas aquí se podrá pinchar allí.

## Publicarlo en GitHub Pages
1. En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
2. Abre en el navegador de la tablet, en horizontal, la dirección que te da GitHub (`https://olivertton.github.io/Nave/`).
3. En Chrome, "Instalar aplicación" o "Añadir a pantalla de inicio" la deja como una app: se abre a pantalla completa y funciona sin conexión.

## Cómo se usa
- **▶ / ■**: arranca y para (también con la barra espaciadora si conectas un teclado).
- **PATRÓN / CANCIÓN** (al lado del ▶): PATRÓN repite el patrón que estás editando; CANCIÓN toca el arreglo de principio a fin.
- **BPM**: con − y + (si los mantienes pulsados, va más rápido), o arrastrando el número arriba o abajo. Doble toque = 150. Rango de 120 a 180.
- **SWING** (0–50 %): retrasa la 2ª y la 4ª semicorchea de cada tiempo para dar rebote. Afecta a todas las pistas. En hard techno se usa poco, entre 0 y 15 %.
- **PRESETS ▾**: puntos de partida (Hard 150, Industrial 155, Schranz 160 y Limpio). Ponen el tempo, el swing, los sonidos y los pasos del patrón que estás editando (menos la voz). La mezcla y el arreglo no se tocan. Limpio deja solo el bombo, sin distorsión ni rumble, para entender qué hace cada knob.
- **Patrones A–D** (a la derecha de la línea de ayuda): cuatro variaciones del compás, p. ej. A = base, B = drop, C = break. **DUPLICAR** copia el patrón al siguiente y te lleva a él; **BORRAR** lo vacía (dos toques).
- **Pistas**: KICK, HAT, OPEN (hat abierto), CLAP, RIDE, PERC, SYNTH y VOX. Cada una tiene su fila de 16 pasos; cada cuadro es una semicorchea y cada grupo de 4 es un tiempo.
- **Volumen por paso**: un toque pone el paso **fuerte** (color lleno), otro lo deja **suave** (color apagado) y otro lo vacía.
- **Elegir pista**: toca su nombre (a la izquierda) y debajo aparecen sus controles. Con KICK salen el kick y el rumble.
- **Knobs**: arrastra arriba o abajo. Doble toque = valor inicial. Al tocar uno, la línea de ayuda de arriba explica qué hace.
- **ON / OFF** en cada módulo: apaga ese sonido para oír los demás. La fila de una pista apagada se ve atenuada.
- **Visor**:
  - Arriba se ve un compás con el volumen del bombo (azul) y el del rumble (naranja). Ahí se ve el *sidechain*: el naranja se hunde en cada bombo.
  - Abajo está el espectro de graves de la salida; la línea azul marca la nota del bombo (TUNE).
- Lo que tocas se guarda solo en la tablet y al volver a abrir la app sigue como lo dejaste.

### KICK
| Knob | Qué hace |
|---|---|
| TUNE | Nota del bombo, de 40 a 70 Hz |
| PUNCH | Cuánto baja el tono al inicio del golpe y cuánto tarda en hacerlo: la pegada |
| DECAY | Lo que dura el golpe. Largo da el *boom* del hard techno; corto, el bombo seco del schranz |
| CLICK | Chasquido del ataque; ayuda a que se oiga en altavoces pequeños |
| DRIVE | Distorsión. Cada golpe se distorsiona antes de su envolvente, así que la cola sigue apagándose |
| TONE | Filtro paso-bajo después de la distorsión |
| LEVEL | Volumen |

El valor de TUNE muestra también la nota (p. ej. `50 Hz · G`): pon la KEY del sinte en esa misma nota para que todo cuadre.

### RUMBLE
Es la técnica clásica de DAW: un envío del bombo limpio a una reverb larga, filtros que dejan solo el grave, distorsión y un *sidechain* que lo aparta en cada bombo.

| Knob | Qué hace |
|---|---|
| LEVEL | Volumen del rumble |
| DECAY | Largo de la reverb (0,3–3 s). Al soltar el knob, la reverb se rehace en un momento |
| TONE | Frecuencia de corte, de 50 a 300 Hz |
| DRIVE | Saturación del rumble |
| DUCK | Profundidad del sidechain |
| RELEASE | Lo que tarda en volver tras cada bombo |

### Batería
Todo sintetizado: los metales (hats y ride) salen de 6 osciladores cuadrados desafinados, como en las cajas de ritmos clásicas; el clap, de ruido filtrado con tres palmadas seguidas y una cola; la perc, de un tono que cae y se satura.

| Pista | Knobs |
|---|---|
| HAT | TONE (brillo), DECAY, LEVEL |
| OPEN | TONE, DECAY, LEVEL. El HAT lo corta al sonar (*choke*), como en una caja de ritmos real |
| CLAP | TONE (cuerpo de la palmada), DECAY (cola), LEVEL |
| RIDE | TONE, DECAY, LEVEL |
| PERC | TUNE (nota: grave = tom industrial, aguda = "toc" metálico), DECAY, DRIVE, LEVEL |

### SYNTH
Sinte mono para stabs y líneas ácidas/industriales: sierra, cuadrada y una sierra desafinada → dos filtros paso-bajo en cadena (24 dB) con envolvente → distorsión.

| Knob | Qué hace |
|---|---|
| WAVE | De sierra (ácida, brillante) a cuadrada (hueca, industrial) |
| DETUNE | Añade una sierra desafinada: más ancho y sucio |
| CUTOFF | Corte del filtro |
| RESO | Resonancia: con mucha, "silba" como un 303 |
| ENV | Cuánto abre el filtro cada nota. Los pasos fuertes (acentos) lo abren el doble |
| DECAY | Lo rápido que se cierra el filtro: corto = stab, largo = "uaaa" ácido |
| DRIVE | Distorsión después del filtro |
| LEVEL | Volumen |

**NOTAS** (piano roll, a la derecha al elegir SYNTH):
- 8 filas con las notas de la escala (de la tónica a su octava), así que no hay notas que desafinen. Toca una celda para poner esa nota en ese paso y otra vez para quitarla. Con la app parada, al tocar suena la nota.
- **KEY**: la tonalidad. **OCT**: una octava abajo (bajo) o hasta dos arriba (stab o lead). **FRIGIA / MENOR**: la escala. La frigia es la más oscura y la típica del techno duro.
- **SLIDE**: liga ese paso con el siguiente. El tono se desliza sin volver a atacar.
- El volumen fuerte/suave de cada nota se cambia en la fila SYNTH del secuenciador. Fuerte = acento: más brillo y más volumen.

### VOX (voces)
La única pista que no es sintetizada: es tu voz o un audio tuyo.

- **● GRABAR**: graba con el micro, hasta 30 s. Toca otra vez para parar. Para que no se cuele lo que suena, mejor con auriculares. El navegador pide permiso la primera vez, y solo funciona desde GitHub Pages (https).
- **SUBIR**: elige un audio de la tablet (mp3, m4a, wav…). Se usan los primeros 30 s. El audio se normaliza y se guarda en la tablet: sigue ahí al volver a abrir la app.
- **Región y chops**: arrastra las dos asas blancas de la onda para elegir el trozo que te interesa. Se divide en **8 chops** numerados; toca uno para oírlo.
- **Rejilla de chops**: cada fila es un chop (1–8). Toca una celda para que ese chop suene en ese paso; el fuerte/suave se cambia en la fila VOX de arriba. Es mono: un chop nuevo corta al anterior.
- **PITCH**: ±12 semitonos sin cambiar la duración. **STRETCH**: de 0,5× a 2× la duración sin cambiar el tono. Ambos usan WSOLA: en cambios moderados suenan limpios; en cambios grandes, más robóticos (que en este género suele venir bien).
- **REVERSE**: da la vuelta a la región.
- **FILTER**: a la izquierda paso-bajo (apagada), a la derecha paso-alto (de radio). **DRIVE**: distorsión. **GATE**: cuánto suena cada chop (ENTERO o de 1 a 8 pasos). **LEVEL**: volumen.
- En el MIXER tiene su tira (VOX), con algo de reverb, delay y sidechain de partida.

### ARREGLO
El botón **ARREGLO** abre la canción completa en bloques de **8 compases** (32 bloques = 256 compases). Cada 4 bloques forman una **frase de 32 compases**, marcada con una línea: son las mismas frases que cuentas al pinchar en Mesa_dj.

- **Fila PATRÓN**: toca para elegir qué patrón suena en cada bloque (A, B, C, D o – = silencio). La canción termina en el último bloque con patrón.
- **Filas de pistas**: enciende o apaga cada pista en cada bloque (× = apagada). Así se construye una pista: meter y quitar elementos cada 8–16 compases. Al apagar el KICK también se calla el rumble.
- **Fila FILTRO**: automatiza un filtro sobre toda la mezcla en ese bloque. **↗LP** se abre desde apagado, **↘LP** se cierra y **↗HP** va quitando graves (la subida típica antes del drop).
- **PLANTILLA**: rellena una estructura típica de hard techno: intro 32 · subida 16 · drop 32 · break 16 (sin bombo) · drop 32 · salida 32 = 160 compases, unos 4:16 a 150 BPM. Usa A como base, B para los drops y C para el break si los tienes.
- **Número de compás**: tócalo para tocar la canción desde ahí (pasa a modo CANCIÓN). Arriba se ve el compás y el tiempo.
- En modo CANCIÓN, la vista de pasos enseña el patrón que está sonando.

### PROYECTO
- **Proyectos**: escribe un nombre y pulsa **GUARDAR**. Se guarda en la tablet todo: sonidos, patrones, arreglo, mezcla y la voz. **ABRIR** lo recupera y **BORRAR** lo quita (dos toques). Guardar con el mismo nombre lo sobrescribe.
- **NUEVO**: empieza de cero, solo con el bombo limpio (dos toques; lo que no hayas guardado se pierde).
- **A ARCHIVO / DESDE ARCHIVO**: pasa el proyecto a un `.nave.json` (con la voz dentro) para guardarlo en Drive o abrirlo en otro dispositivo.
- Además, lo que estés haciendo se guarda solo y sigue ahí al volver a abrir la app.

**Exportar audio**
- **Título, artista y género** van como etiquetas en el MP3 (ID3) y en el WAV (INFO). El artista se recuerda para la próxima vez.
- **Qué**: la **CANCIÓN** (el arreglo completo) o el patrón que editas repetido 16, 32 o 64 compases.
- **Formato**: **MP3** de 192 kbps, ligero y con etiquetas que lee la biblioteca de Mesa_dj, o **WAV** de 16 bits, máxima calidad y mucho más pesado.
- **EXPORTAR**: el audio se calcula aparte (*render offline*), sin tocarlo en tiempo real, y se descarga como `Título (150 BPM).mp3`. En la tablet aparece en Descargas, y **COMPARTIR** lo manda a Drive, WhatsApp, etc. si el navegador lo permite.
- Una canción de 4 minutos tarda alrededor de un par de minutos en calcularse; la barra muestra el progreso.
- **Para pincharla en Mesa_dj**: BIBLIOTECA → **+ Importar** y elige el MP3. Título, artista y género salen de las etiquetas, y el BPM lo analiza Mesa_dj (si sale la mitad, usa ×2).

### ESCUELA
Lecciones cortas con la app de verdad. Cada paso dice qué hacer, **resalta en amarillo** el control y **comprueba solo** que lo has hecho; entonces pasa al siguiente. Arriba tienes ◀, SALTAR/SIGUIENTE y SALIR.

1. **Tu primer kick hard**: del bombo limpio a distorsión, TONE, DECAY, rumble y sidechain.
2. **El groove**: open hat a contratiempo, clap en 2 y 4, ride suave, perc y swing.
3. **Línea ácida**: notas, slides, resonancia, el gesto del cutoff, acentos y KEY igual que el bombo.
4. **Loop schranz**: 160 BPM, bombo corto, hats a semicorcheas y loop de perc metálica.
5. **Mezclar**: quitar graves donde sobran, reverb, sidechain y LOUD.
6. **De loop a canción**: duplicar patrones, plantilla de arreglo, frases de 32 compases.
7. **Voces**: grabar o subir, recortar, chops, pitch abajo, reverse y gate.

Cada lección empieza desde un estado preparado. Antes, lo que tenías se guarda como proyecto **"Antes de la escuela"** (lo recuperas en PROYECTO). Las lecciones terminadas salen con ✓.

### MIXER
El botón **MIXER** de arriba cambia a la mesa de mezclas, y al tocarlo otra vez vuelves a los pasos. Los presets no tocan la mezcla: lo que ajustes aquí se queda.

- **Una tira por pista** (KICK, RUMBLE, HAT, OPEN, CLAP, RIDE, PERC, SYNTH):
  - **HI / MID / LOW**: EQ de ±12 dB en agudos (6 kHz), medios (1,2 kHz) y graves (180 Hz). Regla de oro del género: los graves son del kick y del rumble; quítaselos al resto.
  - **PAN**: izquierda y derecha. Kick, rumble y bajo, siempre al centro.
  - **REV** y **DLY**: envíos (post-fader) a la reverb y al delay compartidos.
  - **DUCK**: sidechain desde el kick. La pista se aparta en cada bombo y vuelve en ~150 ms. Kick y rumble no lo tienen, porque el rumble ya lleva el suyo.
  - **Fader** con dB, **vúmetro** (verde, naranja a menos de 6 dB del máximo, rojo al saturar) y **ON/OFF**, el mismo que el de cada módulo.
- **REVERB**: SIZE (0,5–6 s), TONE y LEVEL. Quita los graves antes de la sala para no embarrar el bombo.
- **DELAY**: tiempo sincronizado al BPM (1/16, 1/8, 3/16 y 1/4), FEEDBACK, TONE (cada repetición sale más apagada) y LEVEL.
- **MASTER**: **LOUD** empuja la mezcla contra un clipper suave antes del limitador, como se hace en hard techno para ganar volumen. El vúmetro grande es la salida final.

## Hoja de ruta
1. **Hecho:** app instalable, transporte, BPM, kick sintetizado y rumble con sidechain.
2. **Hecho:** batería (hat, open hat, clap, ride y perc), volumen por paso y swing.
3. **Hecho:** sinte mono (stab y acid) con filtro de 24 dB, resonancia, envolvente, distorsión, acentos, slides y piano roll por escala.
4. **Hecho:** mezclador (EQ, pan, envíos, sidechain por pista, faders y vúmetros), reverb, delay sincronizado y LOUD en el máster.
5. **Hecho:** voces (grabar o subir, región, 8 chops, tono y duración por separado, reverse, filtro, drive, gate).
6. **Hecho:** patrones A–D, arreglo por bloques de 8 compases con pistas por bloque, automatización de filtro y plantilla.
7. **Hecho:** proyectos (guardar, abrir, archivo) y exportar a MP3 con etiquetas para Mesa_dj o a WAV, con render offline.
8. **Hecho:** escuela con 7 lecciones guiadas que resaltan el control y comprueban solas cada paso.

## Estructura (cada archivo toca una sola cosa)
| Archivo | Qué hace |
|---|---|
| `audio.js` | Contexto de audio, bus máster (filtro de arreglo, LOUD y limitador) y utilidades |
| `store.js` | Almacén en la tablet (IndexedDB): voz y proyectos |
| `dsp.js` | Cambio de duración (WSOLA) y de tono para las voces |
| `clock.js` | Reloj del secuenciador: programa los pasos por adelantado en el reloj del audio |
| `mixer.js` | Tiras de canal, sidechain, reverb y delay |
| `kick.js`, `rumble.js`, `drums.js`, `synth.js`, `vox.js` | Los instrumentos |
| `presets.js` | Puntos de partida por estilo (sonidos y patrones) |
| `help.js` | Textos de la línea de ayuda |
| `scope.js` | Visor de sidechain y espectro |
| `controls.js` | Botón, knob y fader táctiles (los mismos que Mesa_dj) |
| `render.js` | Render offline de la canción o del patrón (por tandas) |
| `encode.js`, `lame.min.js` | WAV y MP3 con etiquetas; el MP3 usa [lamejs](https://github.com/zhuker/lamejs) (LGPL, ver `lame.LICENSE`) |
| `mixerui.js`, `voxui.js`, `songui.js`, `projui.js`, `school.js` | Vistas: mezclador, voces, arreglo, proyecto y escuela |
| `main.js` | Estado (patrones, canción), reproducción, interfaz principal y guardado |
| `sw.js`, `manifest.json`, `icon-*.png` | App instalable y sin conexión |
| `style.css` | Aspecto |

## Límites conocidos
- El audio por Bluetooth añade retardo: para tocar en tiempo real es mejor usar auriculares con cable.
- Los altavoces de la tablet apenas dan graves por debajo de 80–100 Hz. El rumble y la nota del bombo se juzgan con auriculares, y el visor ayuda a verlos.
- La instalación y el modo sin conexión necesitan abrirla desde GitHub Pages (https). Abriendo `index.html` como archivo también funciona, pero sin instalar.
- Para depurar, en la consola del navegador está `Nave`, con el audio, el kick, el rumble y el reloj.
