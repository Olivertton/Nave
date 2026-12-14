/* Vista ARREGLO: la canción en bloques de 8 compases. Por bloque: qué patrón suena, qué pistas
 * están encendidas y un filtro automático sobre toda la mezcla. Cada 4 bloques = una frase de 32 compases. */
(function (root) {
  'use strict';
  var PCOL = ['#3da9ff', '#ff8a1f', '#4fe36b', '#ff6bd6'];
  var FILT = ['', '↗LP', '↘LP', '↗HP'];

  root.NaveSongUI = function (app) {
    var el = app.el, st = app.st, help = app.help, NB = app.NBLOCKS, BB = app.BLOCK_BARS;
    var v = el('section', 'songv');
    v.hidden = true;

    var bar = el('div', 'songbar');
    bar.appendChild(el('span', 'mtitle', 'ARREGLO'));
    var info = el('span', 'sinfo');
    bar.appendChild(info);
    var tools = el('div', 'stools');
    var playB = el('button', 'tbtn', '▶ DESDE EL PRINCIPIO');
    playB.addEventListener('click', function () { app.playFrom(0); });
    var tpl = el('button', 'tbtn', 'PLANTILLA');
    tpl.addEventListener('click', function () { help('songtpl'); template(); });
    var clr = el('button', 'tbtn', 'BORRAR'), armed = null;
    clr.addEventListener('click', function () {
      if (!armed) { help('songclear'); clr.textContent = '¿SEGURO?'; clr.classList.add('warn'); armed = setTimeout(function () { armed = null; clr.textContent = 'BORRAR'; clr.classList.remove('warn'); }, 2500); return; }
      clearTimeout(armed); armed = null; clr.textContent = 'BORRAR'; clr.classList.remove('warn');
      for (var i = 0; i < NB; i++) st.song.blocks[i] = app.emptyBlock();
      render(); app.save();
    });
    tools.appendChild(playB); tools.appendChild(tpl); tools.appendChild(clr);
    bar.appendChild(tools);
    v.appendChild(bar);

    var grid = el('div', 'sgrid');
    var cols = [];   // cols[b] = celdas de ese bloque (para el cabezal)
    for (var b = 0; b < NB; b++) cols.push([]);
    function lab(t, cls) { var d = el('div', 'slab2' + (cls ? ' ' + cls : ''), t); grid.appendChild(d); return d; }

    // cabecera: número de compás
    lab('COMPÁS');
    var heads = [];
    for (b = 0; b < NB; b++) (function (b) {
      var h = el('button', 'shead' + (b % 4 === 0 ? ' phrase' : ''), String(b * BB + 1));
      h.addEventListener('click', function () { help('songjump'); app.playFrom(b * BB * 16); });
      grid.appendChild(h); heads.push(h); cols[b].push(h);
    })(b);

    // fila de patrón
    lab('PATRÓN', 'strong');
    var patCells = [];
    for (b = 0; b < NB; b++) (function (b) {
      var c = el('button', 'spat' + (b % 4 === 0 ? ' phrase' : ''));
      c.addEventListener('click', function () {
        help('songpat');
        var blk = st.song.blocks[b];
        blk.pat = blk.pat >= 3 ? -1 : blk.pat + 1;
        render(); app.save();
      });
      grid.appendChild(c); patCells.push(c); cols[b].push(c);
    })(b);

    // filas de pistas
    var trackCells = {};
    app.TRACKS.forEach(function (id) {
      var l = lab(app.NAMES[id]);
      l.style.color = app.COLORS[id];
      trackCells[id] = [];
      for (var b = 0; b < NB; b++) (function (b) {
        var c = el('button', 'scell' + (b % 4 === 0 ? ' phrase' : ''));
        c.style.setProperty('--c', app.COLORS[id]);
        c.addEventListener('click', function () {
          help('songmute');
          var blk = st.song.blocks[b];
          if (blk.pat < 0) return;
          blk.mute[id] = !blk.mute[id];
          render(); app.save();
        });
        grid.appendChild(c); trackCells[id].push(c); cols[b].push(c);
      })(b);
    });

    // fila de filtro
    lab('FILTRO', 'strong');
    var filtCells = [];
    for (b = 0; b < NB; b++) (function (b) {
      var c = el('button', 'sfilt' + (b % 4 === 0 ? ' phrase' : ''));
      c.addEventListener('click', function () {
        help('songfilt');
        var blk = st.song.blocks[b];
        blk.filt = (blk.filt + 1) % FILT.length;
        render(); app.save();
      });
      grid.appendChild(c); filtCells.push(c); cols[b].push(c);
    })(b);
    v.appendChild(grid);

    var leg = el('div', 'slegend',
      'Cada columna = 8 compases · cada 4 columnas = frase de 32 compases (línea marcada) · toca el número de compás para tocar desde ahí. Para oír la canción pon el modo CANCIÓN (junto al ▶).');
    v.appendChild(leg);

    function fmtTime(s) { var m = Math.floor(s / 60), r = Math.round(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

    function render() {
      for (var b = 0; b < NB; b++) {
        var blk = st.song.blocks[b], on = blk.pat >= 0;
        patCells[b].textContent = on ? 'ABCD'.charAt(blk.pat) : '–';
        patCells[b].style.background = on ? PCOL[blk.pat] : '';
        patCells[b].classList.toggle('on', on);
        app.TRACKS.forEach(function (id) {
          var c = trackCells[id][b];
          var has = on && st.patterns[blk.pat].pat[id].some(function (x) { return x > 0; });
          c.classList.toggle('off', on && !blk.mute[id]);
          c.classList.toggle('on', on && blk.mute[id] && has);
          c.classList.toggle('empty', on && blk.mute[id] && !has);
          c.classList.toggle('none', !on);
        });
        filtCells[b].textContent = FILT[blk.filt] || '';
        filtCells[b].classList.toggle('on', blk.filt > 0);
      }
      var end = app.songEndBlock(), bars = end * BB;
      info.textContent = bars ? bars + ' compases · ' + fmtTime(bars * 4 * 60 / app.clock.bpm) + ' a ' + app.clock.bpm + ' BPM' : 'Vacío: elige patrones en la fila PATRÓN o usa PLANTILLA';
    }

    /* Estructura típica: intro 32 · subida 16 · drop 32 · break 16 · drop 32 · salida 32 (160 compases). */
    function template() {
      function has(p) { return st.patterns[p].pat.kick.some(function (x) { return x > 0; }) || st.patterns[p].pat.synth.some(function (x) { return x > 0; }); }
      var A = 0, B = has(1) ? 1 : 0, C = has(2) ? 2 : (has(1) ? 1 : 0);
      var plan = [
        [A, 0, { synth: 0, vox: 0, clap: 0, perc: 0 }], [A, 0, { synth: 0, vox: 0, perc: 0 }], [A, 0, { synth: 0, vox: 0 }], [A, 0, { vox: 0 }],
        [A, 0, { vox: 0 }], [A, 3, {}],
        [B, 0, {}], [B, 0, {}], [B, 0, { vox: 0 }], [B, 0, {}],
        [C, 2, { kick: 0, ch: 0, ride: 0 }], [C, 3, { kick: 0, ride: 0 }],
        [B, 0, {}], [B, 0, {}], [B, 0, {}], [B, 0, {}],
        [A, 0, { vox: 0 }], [A, 0, { synth: 0, vox: 0 }], [A, 0, { synth: 0, vox: 0, clap: 0 }], [A, 2, { synth: 0, vox: 0, clap: 0, perc: 0 }]
      ];
      for (var b = 0; b < NB; b++) {
        var blk = app.emptyBlock(), p = plan[b];
        if (p) { blk.pat = p[0]; blk.filt = p[1]; Object.keys(p[2]).forEach(function (id) { blk.mute[id] = false; }); }
        st.song.blocks[b] = blk;
      }
      render(); app.save();
      help('Plantilla: intro 32 · subida 16 (con filtro ↗HP) · drop 32 · break 16 sin bombo · drop 32 · salida 32. Usa el patrón A para la base, B para el drop y C para el break si los tienes.');
    }

    var lastB = -2;
    app.onFrame(function (pos) {
      if (v.hidden) return;
      var b = pos && app.playing.block >= 0 ? app.playing.block : -1;
      if (b !== lastB) {
        if (lastB >= 0) cols[lastB].forEach(function (c) { c.classList.remove('now'); });
        if (b >= 0) cols[b].forEach(function (c) { c.classList.add('now'); });
        lastB = b;
      }
      if (pos && b >= 0) {
        var barN = Math.floor(pos.count / 16) + 1;
        info.textContent = 'Compás ' + barN + ' / ' + app.songEndBlock() * BB + ' · ' + fmtTime((pos.count / 4) * 60 / app.clock.bpm);
      }
    });

    return { el: v, refresh: render, shown: render };
  };
})(window);
