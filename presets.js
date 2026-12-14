/* Puntos de partida. Valores de knob (0..1). Son orientativos: el sonido de cada artista sale de mucho más
 * que una caja de ritmos, pero estos te dejan cerca de cada estilo para empezar a tocar desde ahí.
 * Patrones: x = paso fuerte, o = paso suave, . = vacío (16 pasos = 1 compás).
 * Sinte: notes = grado de la escala en cada paso (0 = tónica … 7 = octava); slides: s = ese paso se liga al siguiente. */
(function (root) {
  'use strict';

  root.NavePresets = [
    {
      name: 'Hard 150', desc: 'Bombo largo y distorsionado con rumble lleno, open hat a contratiempo, clap en 2 y 4 y un stab industrial.',
      bpm: 150, swing: 0,
      kick: { tune: 0.4, punch: 0.6, decay: 0.5, click: 0.35, drive: 0.72, tone: 0.68, level: 0.85 },
      rumble: { level: 0.62, decay: 0.5, tone: 0.42, drive: 0.55, duck: 1, release: 0.32 },
      drums: { ch: { tone: 0.6, decay: 0.2, level: 0.45 }, oh: { tone: 0.55, decay: 0.38, level: 0.5 },
        clap: { tone: 0.5, decay: 0.35, level: 0.6 }, ride: { tone: 0.5, decay: 0.4, level: 0.3 },
        perc: { tune: 0.4, decay: 0.25, drive: 0.6, level: 0.45 } },
      pat: { kick: 'x...x...x...x...', ch: 'o..oo..oo..oo..o', oh: '..x...x...x...x.',
        clap: '....x.......x...', ride: '..o...o...o...o.', perc: '...x......x..x..', synth: '..x..o....x..o..' },
      synth: { wave: 0.65, detune: 0.5, cutoff: 0.45, reso: 0.3, env: 0.5, decay: 0.14, drive: 0.7, level: 0.45, key: 8, oct: 1, scale: 'phrygian' },
      notes: '0000030000000100', slides: ''
    },
    {
      name: 'Industrial 155', desc: 'Más saturado y oscuro: el rumble ruge, ride constante, percusión en grupos de 3 y una línea ácida con slides.',
      bpm: 155, swing: 0,
      kick: { tune: 0.33, punch: 0.7, decay: 0.38, click: 0.5, drive: 0.92, tone: 0.5, level: 0.8 },
      rumble: { level: 0.7, decay: 0.62, tone: 0.55, drive: 0.85, duck: 1, release: 0.25 },
      drums: { ch: { tone: 0.5, decay: 0.15, level: 0.4 }, oh: { tone: 0.45, decay: 0.3, level: 0.45 },
        clap: { tone: 0.35, decay: 0.5, level: 0.6 }, ride: { tone: 0.4, decay: 0.55, level: 0.35 },
        perc: { tune: 0.3, decay: 0.3, drive: 0.9, level: 0.5 } },
      pat: { kick: 'x...x...x...x...', ch: '................', oh: '..x...x...x...x.',
        clap: '....x.......x...', ride: 'oxoxoxoxoxoxoxox', perc: 'x..x..x..x..x.x.', synth: 'xoxoxxoxoxxoxoox' },
      synth: { wave: 0.1, detune: 0.15, cutoff: 0.3, reso: 0.75, env: 0.7, decay: 0.35, drive: 0.8, level: 0.5, key: 7, oct: 0, scale: 'phrygian' },
      notes: '0030010300700301', slides: '..s....s..s....s'
    },
    {
      name: 'Schranz 160', desc: 'Bombo corto con mucho ataque, hats a semicorcheas y un loop de percusión que no para.',
      bpm: 160, swing: 0.08,
      kick: { tune: 0.45, punch: 0.82, decay: 0.24, click: 0.7, drive: 0.85, tone: 0.82, level: 0.85 },
      rumble: { level: 0.38, decay: 0.3, tone: 0.5, drive: 0.6, duck: 1, release: 0.14 },
      drums: { ch: { tone: 0.7, decay: 0.18, level: 0.5 }, oh: { tone: 0.6, decay: 0.3, level: 0.4 },
        clap: { tone: 0.55, decay: 0.25, level: 0.55 }, ride: { tone: 0.6, decay: 0.35, level: 0.4 },
        perc: { tune: 0.55, decay: 0.18, drive: 0.75, level: 0.55 } },
      pat: { kick: 'x...x...x...x...', ch: 'xoxoxoxoxoxoxoxo', oh: '................',
        clap: '....x.......x...', ride: '..x...x...x...x.', perc: 'x.xo.x.ox.xo.x.o' }
    },
    {
      name: 'Limpio', desc: 'Solo el bombo, sin distorsión ni rumble: para oírlo "desnudo" y entender cada knob.',
      bpm: 150, swing: 0,
      kick: { tune: 0.4, punch: 0.5, decay: 0.4, click: 0.2, drive: 0, tone: 1, level: 0.9 },
      rumble: { level: 0, decay: 0.5, tone: 0.4, drive: 0, duck: 1, release: 0.3 },
      drums: {},
      pat: { kick: 'x...x...x...x...', ch: '................', oh: '................',
        clap: '................', ride: '................', perc: '................' }
    }
  ];

  /* 'x..o' → [1, 0, 0, 0.55] */
  root.NavePresets.parse = function (s) {
    var out = [];
    for (var i = 0; i < 16; i++) { var c = s.charAt(i); out.push(c === 'x' ? 1 : c === 'o' ? 0.55 : 0); }
    return out;
  };
})(window);
