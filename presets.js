/* Puntos de partida. Valores de knob (0..1). Son orientativos: el sonido de cada artista sale de mucho más
 * que un bombo, pero estos te dejan cerca del tipo de kick de cada estilo para empezar a tocar desde ahí. */
(function (root) {
  'use strict';
  var FOUR = [0, 4, 8, 12];

  root.NavePresets = [
    {
      name: 'Hard 150', desc: 'Bombo largo y distorsionado con rumble lleno: hard techno actual.',
      bpm: 150, steps: FOUR,
      kick: { tune: 0.4, punch: 0.6, decay: 0.5, click: 0.35, drive: 0.72, tone: 0.68, level: 0.85 },
      rumble: { level: 0.62, decay: 0.5, tone: 0.42, drive: 0.55, duck: 1, release: 0.32 }
    },
    {
      name: 'Industrial 155', desc: 'Más saturado y oscuro; el rumble ruge y el bombo pega seco.',
      bpm: 155, steps: FOUR,
      kick: { tune: 0.33, punch: 0.7, decay: 0.38, click: 0.5, drive: 0.92, tone: 0.5, level: 0.8 },
      rumble: { level: 0.7, decay: 0.62, tone: 0.55, drive: 0.85, duck: 1, release: 0.25 }
    },
    {
      name: 'Schranz 160', desc: 'Bombo corto y con mucho ataque, rumble más discreto para dejar sitio a la percusión.',
      bpm: 160, steps: FOUR,
      kick: { tune: 0.45, punch: 0.82, decay: 0.24, click: 0.7, drive: 0.85, tone: 0.82, level: 0.85 },
      rumble: { level: 0.38, decay: 0.3, tone: 0.5, drive: 0.6, duck: 1, release: 0.14 }
    },
    {
      name: 'Limpio', desc: 'Sin distorsión ni rumble: para oír el bombo "desnudo" y entender cada knob.',
      bpm: 150, steps: FOUR,
      kick: { tune: 0.4, punch: 0.5, decay: 0.4, click: 0.2, drive: 0, tone: 1, level: 0.9 },
      rumble: { level: 0, decay: 0.5, tone: 0.4, drive: 0, duck: 1, release: 0.3 }
    }
  ];
})(window);
