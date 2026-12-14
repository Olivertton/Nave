# Nave · etapa 4

Groovebox para hacer pistas de hard techno y schranz en la tablet. Todo el sonido se sintetiza dentro de la app, sin samples. Es la compañera de [Mesa_dj](https://github.com/Olivertton/Mesa_dj): lo que produzcas aquí se podrá pinchar allí.

## Publicarlo en GitHub Pages
1. En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
2. Abre en el navegador de la tablet, en horizontal, la dirección que te da GitHub (`https://olivertton.github.io/Nave/`).
3. En Chrome, "Instalar aplicación" o "Añadir a pantalla de inicio" la deja como una app: se abre a pantalla completa y funciona sin conexión.

## Cómo se usa
- **▶ / ■**: arranca y para (también con la barra espaciadora si conectas un teclado).
- **BPM**: con − y + (si los mantienes pulsados, va más rápido), o arrastrando el número arriba o abajo. Doble toque = 150. Rango de 120 a 180.
- **SWING** (0–50 %): retrasa la 2ª y la 4ª semicorchea de cada tiempo para dar rebote. Afecta a todas las pistas. En hard techno se usa poco, entre 0 y 15 %.
- **Presets**: puntos de partida (Hard 150, Industrial 155, Schranz 160 y Limpio). Ponen el tempo, el swing, los patrones de todas las pistas y todos los knobs. Limpio deja solo el bombo, sin distorsión ni rumble, para entender qué hace cada knob.
- **Pistas**: KICK, HAT, OPEN (hat abierto), CLAP, RIDE, PERC y SYNTH. Cada una tiene su fila de 16 pasos; cada cuadro es una semicorchea y cada grupo de 4 es un tiempo.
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
5. Voces: grabar con el micro o subir un audio, trocear, cambiar tono y duración, reverse y efectos.
6. Arreglo: patrones encadenados en frases de 32 compases (intro, break, drop) y automatización.
7. Exportar WAV con el BPM en el nombre para la biblioteca de Mesa_dj; guardar y cargar proyectos.
8. Escuela: lecciones guiadas que te dicen qué tocar y comprueban que lo has hecho.

## Estructura (cada archivo toca una sola cosa)
| Archivo | Qué hace |
|---|---|
| `audio.js` | Contexto de audio, bus máster (LOUD y limitador) y utilidades (curva de distorsión, ruido) |
| `clock.js` | Reloj del secuenciador: programa los pasos por adelantado en el reloj del audio |
| `kick.js` | Síntesis del bombo |
| `rumble.js` | Rumble: reverb, filtros, distorsión y sidechain |
| `drums.js` | Síntesis de la batería |
| `synth.js` | Sinte mono con filtro, slides y escalas |
| `mixer.js` | Tiras de canal, sidechain, reverb y delay |
| `presets.js` | Puntos de partida por estilo (sonidos y patrones) |
| `scope.js` | Visor de sidechain y espectro |
| `controls.js` | Botón, knob y fader táctiles (los mismos que Mesa_dj) |
| `main.js` | Une todo: interfaz, ayuda, guardado y bucle de dibujo |
| `sw.js`, `manifest.json`, `icon-*.png` | App instalable y sin conexión |
| `style.css` | Aspecto |

## Límites conocidos
- El audio por Bluetooth añade retardo: para tocar en tiempo real es mejor usar auriculares con cable.
- Los altavoces de la tablet apenas dan graves por debajo de 80–100 Hz. El rumble y la nota del bombo se juzgan con auriculares, y el visor ayuda a verlos.
- La instalación y el modo sin conexión necesitan abrirla desde GitHub Pages (https). Abriendo `index.html` como archivo también funciona, pero sin instalar.
- Para depurar, en la consola del navegador está `Nave`, con el audio, el kick, el rumble y el reloj.
