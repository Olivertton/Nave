/* Une todo: crea el audio, guarda el estado (patrones, canción, sonidos, mezcla), monta la interfaz
 * y ofrece una API (app) a los módulos de voces, arreglo, proyectos y escuela. */
(function (root) {
  'use strict';
  var A = root.NaveAudio, UI = root.UI, el = UI.el, D = root.Drums, P = root.NavePresets, HELP = root.NaveHelp;
  var KEY = 'nave-estado-v3', OLD_KEYS = ['nave-estado-v2', 'nave-estado-v1'];
  var NPAT = 4, NBLOCKS = 32, BLOCK_BARS = 8;

  A.setup();
  var mix = A.mix = new root.Mixer();          // antes que los instrumentos: cada uno se conecta a su canal
  var MX = root.Mixer, S = root.Synth, V = root.Vox;
  var kick = new root.Kick(), rumble = new root.Rumble(kick), drums = new D(), synth = new S(), vox = new V();
  var clock = new root.Clock();

  var TRACKS = ['kick'].concat(D.ORDER, ['synth', 'vox']);
  var NAMES = { kick: 'KICK', synth: 'SYNTH', vox: 'VOX' }, COLORS = { kick: '#3da9ff', synth: '#4fe36b', vox: '#ff6bd6' };
  D.ORDER.forEach(function (id) { NAMES[id] = D.VOICES[id].short || D.VOICES[id].name; COLORS[id] = D.VOICES[id].color; });

  /* ---------- estado ---------- */
  function zeros(v) { var a = []; for (var i = 0; i < 16; i++) a.push(v); return a; }
  function emptyPattern() {
    var p = { pat: {}, notes: zeros(0), slides: zeros(false), chops: zeros(0) };
    TRACKS.forEach(function (id) { p.pat[id] = zeros(0); });
    return p;
  }
  function emptyBlock() { var m = {}; TRACKS.forEach(function (id) { m[id] = true; }); return { pat: -1, mute: m, filt: 0 }; }
  var st = { patterns: [], cur: 0, song: { mode: 'pattern', blocks: [] }, swing: 0, sel: 'kick', view: 'seq' };
  for (var i = 0; i < NPAT; i++) st.patterns.push(emptyPattern());
  for (i = 0; i < NBLOCKS; i++) st.song.blocks.push(emptyBlock());
  st.patterns[0].pat.kick = P.parse('x...x...x...x...');
  function cp() { return st.patterns[st.cur]; }

  /* Fin de la canción: el último bloque con patrón. */
  function songEndBlock() {
    for (var b = NBLOCKS - 1; b >= 0; b--) if (st.song.blocks[b].pat >= 0) return b + 1;
    return 0;
  }

  /* ---------- reproducción ---------- */
  /* Un paso del secuenciador. E = motores ({kick, rumble, mix, drums, synth, vox}); sirve igual para tocar en
   * directo que para el render del exportador. Devuelve false si la canción ya ha terminado. */
  function playStep(E, s, t, d, k, info) {
    var tt = t + (s % 2 ? st.swing * d : 0);    // swing: retrasa las semicorcheas pares
    var pt, mute = null;
    var songMode = info && 'song' in info ? info.song : st.song.mode === 'song';
    if (songMode) {
      var bar = Math.floor(k / 16), b = Math.floor(bar / BLOCK_BARS);
      if (b >= songEndBlock()) { A.filterAt(t, 0, 0); return false; }
      var blk = st.song.blocks[b];
      if (info) info.block = b;
      // el filtro solo se automatiza si el bloque lo usa (y se reabre al empezar cada bloque)
      if (blk.filt || (s === 0 && bar % BLOCK_BARS === 0)) A.filterAt(t, blk.filt, ((bar % BLOCK_BARS) * 16 + s) / (BLOCK_BARS * 16));
      if (blk.pat < 0) { E.synth.rest(tt); return true; }
      pt = st.patterns[blk.pat]; mute = blk.mute;
      if (info) info.pat = blk.pat;
    } else { pt = cp(); if (info) { info.block = -1; info.pat = st.cur; } }
    TRACKS.forEach(function (id) {
      var v = pt.pat[id][s];
      if (mute && !mute[id]) v = 0;
      if (id === 'synth') { if (v) E.synth.note(tt, pt.notes[s], v, d, pt.slides[s]); else E.synth.rest(tt); return; }
      if (!v) return;
      if (id === 'kick') { E.kick.hit(tt, v); E.rumble.duckAt(tt); E.mix.duckAt(tt); }
      else if (id === 'vox') E.vox.hit(tt, pt.chops[s], v, d);
      else E.drums.hit(id, tt, v);
    });
    return true;
  }

  var ENG = { kick: kick, rumble: rumble, mix: mix, drums: drums, synth: synth, vox: vox };
  var playing = { pat: 0, block: -1 }, ending = false;
  clock.onStep.push(function (s, t, d, k) {
    var ok = playStep(ENG, s, t, d, k, playing);
    if (!ok && !ending) {
      // fin de la canción: para cuando suene este instante (deja sonar las colas un momento)
      ending = true;
      setTimeout(function () { ending = false; if (clock.playing) togglePlay(); }, Math.max(0, (t - A.ctx.currentTime) * 1000 + 400));
    }
  });
  clock.onStop.push(function () {
    rumble.reset(); mix.reset(); drums.stop(); synth.stop(); vox.stop();
    A.filterAt(A.ctx.currentTime, 0, 0); playing.block = -1;
  });

  /* ---------- ayuda ---------- */
  var helpEl;
  function help(k) {
    if (!helpEl) return;
    helpEl.textContent = HELP[k] || (k && k.length > 30 ? k : (/\.level$/.test(k || '') ? HELP.level : HELP.idle));
  }

  /* ---------- formato de valores ---------- */
  var K = root.Kick.map, R = root.Rumble.map, DM = D.MAP;
  function hz(f) { return f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz'; }
  function note(f) { return S.NOTE[(Math.round(69 + 12 * Math.log2(f / 440)) % 12 + 12) % 12]; }
  function ms(s) { return Math.round(s * 1000) + ' ms'; }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function sec(s) { return s.toFixed(1) + ' s'; }
  var FMT = {
    kick: { tune: function (v) { var f = K.tune(v); return hz(f) + ' · ' + note(f); }, punch: pct, decay: function (v) { return ms(K.decay(v)); },
      click: pct, drive: pct, tone: function (v) { return hz(K.tone(v)); }, level: pct },
    rumble: { level: pct, decay: function (v) { return sec(R.decay(v)); }, tone: function (v) { return hz(R.tone(v)); },
      drive: pct, duck: pct, release: function (v) { return ms(R.release(v)); } },
    synth: { wave: pct, detune: pct, cutoff: function (v) { return hz(S.map.cutoff(v)); }, reso: pct, env: pct,
      decay: function (v) { return ms(S.map.decay(v)); }, drive: pct, level: pct,
      key: function (v) { return S.NOTE[Math.round(v)]; }, oct: function (v) { v = Math.round(v); return (v > 0 ? '+' : '') + v; } },
    vox: { pitch: function (v) { v = Math.round(v); return (v > 0 ? '+' : '') + v + ' st'; },
      stretch: function (v) { return V.map.stretch(v).toFixed(2) + '×'; },
      filter: function (v) { return Math.abs(v) < 0.03 ? 'OFF' : (v < 0 ? 'LP ' : 'HP ') + Math.round(Math.abs(v) * 100); },
      drive: pct, gate: function (v) { var g = V.map.gate(v); return g ? g + (g > 1 ? ' pasos' : ' paso') : 'ENTERO'; }, level: pct }
  };
  D.ORDER.forEach(function (id) {
    FMT[id] = { level: pct, drive: pct };
    if (DM[id].tone) FMT[id].tone = function (v) { return hz(DM[id].tone(v)); };
    if (DM[id].tune) FMT[id].tune = function (v) { return hz(DM[id].tune(v)); };
    FMT[id].decay = function (v) { var s = DM[id].decay(v); return s >= 1 ? sec(s) : ms(s); };
  });

  /* ---------- guardar / cargar ---------- */
  function serialize() {
    var mx = { fx: mix.fx, ch: {} };
    MX.CHANNELS.forEach(function (id) { mx.ch[id] = mix.ch[id].p; });
    return JSON.parse(JSON.stringify({
      v: 3, bpm: clock.bpm, swing: st.swing, master: A.master.gain.value,
      kick: kick.p, rumble: rumble.p, drums: drums.p, synth: synth.p, vox: vox.p, mix: mx,
      patterns: st.patterns, cur: st.cur, song: st.song, sel: st.sel
    }));
  }
  function deserialize(s) {
    clock.bpm = s.bpm || 150;
    mix.setBpm(clock.bpm);
    st.swing = s.swing || 0;
    if (s.master != null) A.master.gain.value = s.master;
    kick.p = Object.assign({}, root.Kick.DEF, s.kick || {});
    rumble.p = Object.assign({}, root.Rumble.DEF, s.rumble || {});
    D.ORDER.forEach(function (id) { drums.p[id] = Object.assign({ on: true }, D.VOICES[id].def, (s.drums || {})[id] || {}); });
    synth.p = Object.assign({}, S.DEF, s.synth || {});
    vox.p = Object.assign({}, V.DEF, s.vox || {});
    var mx = s.mix || {};
    mix.fx = Object.assign({}, MX.FX_DEF, mx.fx || {});
    MX.CHANNELS.forEach(function (id) {
      mix.ch[id].p = Object.assign({}, MX.CH_DEF, MX.CH_START[id] || {}, (mx.ch || {})[id] || {});
      mix.ch[id].apply();
    });
    st.patterns = [];
    for (var i = 0; i < NPAT; i++) {
      var src = (s.patterns || [])[i], p = emptyPattern();
      if (src) {
        TRACKS.forEach(function (id) { if (src.pat && src.pat[id] && src.pat[id].length === 16) p.pat[id] = src.pat[id].slice(); });
        ['notes', 'slides', 'chops'].forEach(function (k) { if (src[k] && src[k].length === 16) p[k] = src[k].slice(); });
      }
      st.patterns.push(p);
    }
    st.cur = Math.max(0, Math.min(NPAT - 1, s.cur || 0));
    st.song.mode = (s.song && s.song.mode) || 'pattern';
    st.song.blocks = [];
    for (i = 0; i < NBLOCKS; i++) {
      var b = emptyBlock(), sb = s.song && s.song.blocks && s.song.blocks[i];
      if (sb) { b.pat = sb.pat; b.filt = sb.filt || 0; TRACKS.forEach(function (id) { if (sb.mute && sb.mute[id] === false) b.mute[id] = false; }); }
      st.song.blocks.push(b);
    }
    if (s.sel && TRACKS.indexOf(s.sel) >= 0) st.sel = s.sel;
    kick.apply(); rumble.apply(); drums.apply(); synth.apply(); vox.apply(); mix.apply();
    vox.schedule();
  }
  /* versiones anteriores (etapas 1–4): un solo patrón */
  function migrate(o) {
    var p = emptyPattern();
    if (o.pat) TRACKS.forEach(function (id) { if (o.pat[id]) p.pat[id] = o.pat[id]; });
    else if (o.steps) p.pat.kick = o.steps.map(function (b) { return b ? 1 : 0; });
    if (o.notes) p.notes = o.notes;
    if (o.slides) p.slides = o.slides;
    o.patterns = [p];
    return o;
  }

  var saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(serialize())); } catch (e) { /* sin almacenamiento */ }
    }, 300);
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      for (var i = 0; !s && i < OLD_KEYS.length; i++) {
        var o = JSON.parse(localStorage.getItem(OLD_KEYS[i]) || 'null');
        if (o) s = migrate(o);
      }
      if (!s) return false;
      deserialize(s);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- interfaz ---------- */
  var app = document.getElementById('app');
  var knobs = { kick: {}, rumble: {}, synth: {}, vox: {} }, rows = {}, mods = {}, muteBtns = {}, rolls = {};
  var bpmEl, playBtn, modeBtn, swingKnob, scopeBox, seqEl, mainEl, patBtns = [], viewBtns = {}, views = {}, presetMenu;
  D.ORDER.forEach(function (id) { knobs[id] = {}; });

  function holdRepeat(btn, fn) {
    var t1 = null, t2 = null;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); help('bpm'); fn();
      t1 = setTimeout(function () { t2 = setInterval(fn, 70); }, 380);
    });
    function stop() { clearTimeout(t1); clearInterval(t2); }
    btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop); btn.addEventListener('pointerleave', stop);
  }

  function buildTop() {
    var top = el('header', 'top');
    top.appendChild(el('div', 'brand', 'NAVE'));
    playBtn = UI.button({ label: '▶', cls: 'play', onDown: function () { togglePlay(); } });
    top.appendChild(playBtn.el);
    modeBtn = el('button', 'tbtn mode');
    modeBtn.addEventListener('click', function () { help('mode'); setMode(st.song.mode === 'song' ? 'pattern' : 'song'); });
    top.appendChild(modeBtn);

    var bpm = el('div', 'bpm');
    var minus = el('button', 'bstep', '−'), plus = el('button', 'bstep', '+');
    bpmEl = el('div', 'bval');
    bpm.appendChild(minus); bpm.appendChild(bpmEl); bpm.appendChild(plus); bpm.appendChild(el('span', 'blab', 'BPM'));
    holdRepeat(minus, function () { setBpm(clock.bpm - 1); });
    holdRepeat(plus, function () { setBpm(clock.bpm + 1); });
    var sy = 0, sb = 0, drag = false, lastTap = 0;
    bpmEl.addEventListener('pointerdown', function (e) {
      e.preventDefault(); help('bpm');
      try { bpmEl.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
      drag = true; sy = e.clientY; sb = clock.bpm;
      var now = Date.now(); if (now - lastTap < 300) setBpm(150); lastTap = now;
    });
    bpmEl.addEventListener('pointermove', function (e) { if (drag) setBpm(Math.round(sb + (sy - e.clientY) / 8)); });
    bpmEl.addEventListener('pointerup', function () { drag = false; });
    bpmEl.addEventListener('pointercancel', function () { drag = false; });
    top.appendChild(bpm);

    swingKnob = UI.knob({ label: 'SWING', min: 0, max: 0.5, def: 0, value: st.swing, fmt: pct, cls: 'small',
      onTouch: function () { help('swing'); }, onChange: function (v) { st.swing = v; save(); } });
    top.appendChild(swingKnob.el);

    var pw = el('div', 'pwrap');
    var pb = el('button', 'tbtn', 'PRESETS ▾');
    presetMenu = el('div', 'pmenu');
    presetMenu.hidden = true;
    P.forEach(function (p, i) {
      var b = el('button', 'pitem');
      b.appendChild(el('b', null, p.name)); b.appendChild(el('span', null, p.desc));
      b.addEventListener('click', function () { presetMenu.hidden = true; applyPreset(i); });
      presetMenu.appendChild(b);
    });
    pb.addEventListener('click', function () { help('presets'); presetMenu.hidden = !presetMenu.hidden; });
    pw.appendChild(pb); pw.appendChild(presetMenu);
    top.appendChild(pw);

    var vb = el('div', 'views');
    [['mix', 'MIXER'], ['song', 'ARREGLO'], ['proj', 'PROYECTO'], ['school', 'ESCUELA']].forEach(function (v) {
      var b = el('button', 'tbtn', v[1]);
      b.addEventListener('click', function () { showView(st.view === v[0] ? 'seq' : v[0]); });
      viewBtns[v[0]] = b; vb.appendChild(b);
    });
    top.appendChild(vb);

    var m = UI.knob({ label: 'MASTER', min: 0, max: 1, def: 0.8, value: A.master.gain.value, fmt: pct, cls: 'small',
      onTouch: function () { help('master'); },
      onChange: function (v) { A.master.gain.setTargetAtTime(v, A.ctx.currentTime, 0.02); save(); } });
    knobs.master = m;
    top.appendChild(m.el);
    return top;
  }

  function buildHelpBar() {
    var bar = el('div', 'helpbar');
    helpEl = el('div', 'help');
    bar.appendChild(helpEl);
    var pg = el('div', 'patsel');
    pg.appendChild(el('span', 'plab', 'PATRÓN'));
    for (var i = 0; i < NPAT; i++) (function (i) {
      var b = el('button', 'patbtn', 'ABCD'.charAt(i));
      b.addEventListener('click', function () { help('pattern'); setPattern(i); });
      pg.appendChild(b); patBtns.push(b);
    })(i);
    var dup = el('button', 'tbtn small', 'DUPLICAR');
    dup.addEventListener('click', function () {
      help('dup');
      var to = (st.cur + 1) % NPAT;
      st.patterns[to] = JSON.parse(JSON.stringify(cp()));
      setPattern(to); save();
    });
    pg.appendChild(dup);
    var clr = el('button', 'tbtn small', 'BORRAR'), armed = null;
    clr.addEventListener('click', function () {
      if (!armed) { help('clear'); clr.textContent = '¿SEGURO?'; clr.classList.add('warn'); armed = setTimeout(function () { armed = null; clr.textContent = 'BORRAR'; clr.classList.remove('warn'); }, 2500); return; }
      clearTimeout(armed); armed = null; clr.textContent = 'BORRAR'; clr.classList.remove('warn');
      st.patterns[st.cur] = emptyPattern(); refresh(); save();
    });
    pg.appendChild(clr);
    bar.appendChild(pg);
    return bar;
  }

  function buildSeq() {
    var seq = el('section', 'seq');
    TRACKS.forEach(function (id) {
      var row = el('div', 'track');
      row.style.setProperty('--c', COLORS[id]);
      var name = el('button', 'tname', NAMES[id]);
      name.addEventListener('pointerdown', function (e) { e.preventDefault(); select(id); help('select'); });
      row.appendChild(name);
      var grid = el('div', 'steps'), pads = [];
      for (var i = 0; i < 16; i++) (function (i) {
        var b = el('button', 'step' + (Math.floor(i / 4) % 2 ? ' alt' : ''));
        b.addEventListener('pointerdown', function (e) {
          e.preventDefault(); help('steps');
          var a = cp().pat[id], v = a[i];
          a[i] = v === 0 ? 1 : v === 1 ? 0.55 : 0;   // vacío → fuerte → suave → vacío
          renderRow(id); if (rolls[id]) rolls[id].render(); save();
        });
        grid.appendChild(b); pads.push(b);
      })(i);
      row.appendChild(grid);
      seq.appendChild(row);
      rows[id] = { row: row, name: name, pads: pads };
    });
    return seq;
  }

  /* Módulo de knobs. inst: objeto con p y set(k, v). ranges[k] = [min, max, snap, entero] */
  function module(id, title, color, inst, order, defs, cls, ranges) {
    var m = el('section', 'mod ' + (cls || id));
    m.style.setProperty('--c', color);
    var h = el('div', 'mhead');
    h.appendChild(el('span', 'mtitle', title));
    var mute = el('button', 'mute', 'ON');
    mute.addEventListener('click', function () { help('mute'); inst.set('on', !inst.p.on); renderMutes(); save(); });
    muteBtns[id] = mute;
    h.appendChild(mute);
    m.appendChild(h);
    var g = el('div', 'knobs');
    order.forEach(function (k) {
      var r = (ranges && ranges[k]) || [0, 1];
      var kn = UI.knob({
        label: k.toUpperCase(), min: r[0], max: r[1], def: defs[k], value: inst.p[k], fmt: FMT[id][k], snap: r[2],
        onTouch: function () { help(id + '.' + k); },
        onChange: function (v) { if (r[3]) v = Math.round(v); if (v !== inst.p[k]) { inst.set(k, v); save(); } }
      });
      knobs[id][k] = kn;
      g.appendChild(kn.el);
    });
    m.appendChild(g);
    return m;
  }

  /* Rejilla de 8 filas × 16 pasos (notas del sinte, chops de la voz).
   * o: { id, label(fila), get(i) → fila, set(i, fila), preview(fila), extra: {label, get(i), toggle(i)}, after() } */
  function buildRollGrid(o) {
    var g = el('div', 'rgrid' + (o.extra ? '' : ' noextra'));
    var cells = [], labels = [], extra = [];
    var r = { el: g, cols: [] };
    for (var d = 7; d >= 0; d--) (function (d) {
      var lab = el('div', 'rlab'); g.appendChild(lab); labels[d] = lab;
      cells[d] = [];
      for (var i = 0; i < 16; i++) (function (i) {
        var c = el('button', 'rcell' + (i % 4 === 0 ? ' beat' : '') + (o.rootRows && (d === 0 || d === 7) ? ' root' : ''));
        c.addEventListener('pointerdown', function (e) {
          e.preventDefault(); help(o.helpKey);
          var a = cp().pat[o.id];
          if (a[i] && o.get(i) === d) a[i] = 0;
          else { o.set(i, d); if (!a[i]) a[i] = 1; }
          r.render(); renderRow(o.id); save();
          if (!clock.playing && o.preview) o.preview(d);
        });
        g.appendChild(c); cells[d].push(c);
      })(i);
    })(d);
    if (o.extra) {
      g.appendChild(el('div', 'rlab slab', o.extra.label));
      for (var i = 0; i < 16; i++) (function (i) {
        var c = el('button', 'rslide');
        c.addEventListener('pointerdown', function (e) { e.preventDefault(); help(o.extra.helpKey); o.extra.toggle(i); r.render(); save(); });
        g.appendChild(c); extra.push(c);
      })(i);
    }
    for (var j = 0; j < 16; j++) {
      r.cols.push([]);
      for (var dd = 0; dd < 8; dd++) r.cols[j].push(cells[dd][j]);
      if (extra.length) r.cols[j].push(extra[j]);
    }
    r.render = function () {
      var a = cp().pat[o.id];
      for (var d = 0; d < 8; d++) {
        labels[d].textContent = o.label(d);
        for (var i = 0; i < 16; i++) {
          var v = a[i], hit = v > 0 && o.get(i) === d;
          cells[d][i].classList.toggle('on', hit && v >= 1);
          cells[d][i].classList.toggle('soft', hit && v < 1);
        }
      }
      extra.forEach(function (c, i) { c.classList.toggle('on', !!o.extra.get(i)); });
      if (o.after) o.after();
    };
    rolls[o.id] = r;
    return r;
  }

  function buildSynthRoll() {
    var m = el('section', 'mod roll');
    m.style.setProperty('--c', COLORS.synth);
    var h = el('div', 'mhead rhead');
    h.appendChild(el('span', 'mtitle', 'NOTAS'));
    var ctr = el('div', 'rctl');
    ['key', 'oct'].forEach(function (k) {
      var kn = UI.knob({ label: k.toUpperCase(), min: k === 'key' ? 0 : -1, max: k === 'key' ? 11 : 2, def: S.DEF[k],
        value: synth.p[k], fmt: FMT.synth[k], cls: 'small',
        onTouch: function () { help('synth.' + k); },
        onChange: function (v) { v = Math.round(v); if (v !== synth.p[k]) { synth.set(k, v); rolls.synth.render(); save(); } } });
      knobs.synth[k] = kn;
      ctr.appendChild(kn.el);
    });
    var sb = el('button', 'scalebtn');
    sb.addEventListener('click', function () {
      help('scale'); synth.set('scale', synth.p.scale === 'phrygian' ? 'minor' : 'phrygian'); rolls.synth.render(); save();
    });
    ctr.appendChild(sb);
    h.appendChild(ctr);
    m.appendChild(h);
    var r = buildRollGrid({
      id: 'synth', helpKey: 'roll', rootRows: true,
      label: function (d) { return synth.noteName(d); },
      get: function (i) { return cp().notes[i]; }, set: function (i, d) { cp().notes[i] = d; },
      preview: function (d) { if (A.ctx.state !== 'running') A.ctx.resume(); synth.tied = false; synth.note(A.ctx.currentTime + 0.01, d, 1, 0.25, false); },
      extra: { label: 'SLIDE', helpKey: 'slide', get: function (i) { return cp().slides[i]; }, toggle: function (i) { cp().slides[i] = !cp().slides[i]; } },
      after: function () { sb.textContent = (S.SCALES[synth.p.scale] || S.SCALES.phrygian).name; }
    });
    m.appendChild(r.el);
    return m;
  }

  function drumInst(id) {
    return { get p() { return drums.p[id]; }, set: function (k, v) { drums.set(id, k, v); } };
  }

  var scope;
  function build() {
    app.appendChild(buildTop());
    app.appendChild(buildHelpBar());
    seqEl = buildSeq();
    app.appendChild(seqEl);
    var main = el('div', 'main');
    mainEl = main;
    mods.kick = [module('kick', 'KICK', COLORS.kick, kick, ['tune', 'punch', 'decay', 'click', 'drive', 'tone', 'level'], root.Kick.DEF),
      module('rumble', 'RUMBLE', '#ff8a1f', rumble, ['level', 'decay', 'tone', 'drive', 'duck', 'release'], root.Rumble.DEF)];
    D.ORDER.forEach(function (id) {
      var v = D.VOICES[id];
      mods[id] = [module(id, v.name, v.color, drumInst(id), v.knobs, v.def, 'drum')];
    });
    mods.synth = [module('synth', 'SYNTH', COLORS.synth, synth, ['wave', 'detune', 'cutoff', 'reso', 'env', 'decay', 'drive', 'level'], S.DEF),
      buildSynthRoll()];
    var vm = module('vox', 'VOX', COLORS.vox, vox, ['pitch', 'stretch', 'filter', 'drive', 'gate', 'level'], V.DEF, null,
      { pitch: [-12, 12, 0.02, true], filter: [-1, 1, 0.04] });
    mods.vox = [vm].concat(root.NaveVoxUI(api, vm));
    TRACKS.forEach(function (id) { mods[id].forEach(function (m) { main.appendChild(m); }); });
    var sc = el('section', 'mod scopebox');
    var cv = el('canvas', 'scope');
    sc.appendChild(cv);
    main.appendChild(sc);
    scopeBox = sc;
    app.appendChild(main);
    views.mix = root.NaveMixerUI(api); app.appendChild(views.mix.el);
    views.song = root.NaveSongUI(api); app.appendChild(views.song.el);
    views.proj = root.NaveProjectUI(api); app.appendChild(views.proj.el);
    views.school = root.NaveSchoolUI(api); app.appendChild(views.school.el);
    app.insertBefore(views.school.banner, seqEl);   // la lección en curso va encima de los pasos
    scope = new root.Scope(cv, kick, rumble, clock);
  }

  /* ---------- acciones ---------- */
  function select(id) {
    st.sel = id;
    TRACKS.forEach(function (t) {
      rows[t].row.classList.toggle('sel', t === id);
      mods[t].forEach(function (m) { m.hidden = t !== id; });
    });
    scopeBox.hidden = id === 'synth' || id === 'vox';
    save();
  }

  /* Vista: 'seq' (pasos + módulos), 'mix', 'song', 'proj' ocupan la pantalla; 'school' es un panel sobre los pasos. */
  function showView(v) {
    st.view = v;
    var full = v === 'mix' || v === 'song' || v === 'proj' || v === 'school';
    seqEl.hidden = full; mainEl.hidden = full;
    Object.keys(views).forEach(function (k) {
      views[k].el.hidden = k !== v;
      if (k === v && views[k].shown) views[k].shown();
    });
    Object.keys(viewBtns).forEach(function (k) { viewBtns[k].classList.toggle('on', k === v); });
    if (v === 'mix') help('mixer'); else if (v === 'song') help('song');
  }

  function setPattern(i) {
    st.cur = i;
    refresh(); save();
  }

  function setMode(m) {
    var was = clock.playing;
    if (was) togglePlay();
    st.song.mode = m;
    modeBtn.textContent = m === 'song' ? 'CANCIÓN' : 'PATRÓN';
    modeBtn.classList.toggle('on', m === 'song');
    if (was) togglePlay();
    save();
  }

  function setBpm(v) {
    clock.bpm = Math.max(120, Math.min(180, v));
    bpmEl.textContent = clock.bpm;
    mix.setBpm(clock.bpm);   // el delay sigue al tempo
    save();
  }

  var wake = null;
  function togglePlay(from) {
    if (A.ctx.state !== 'running') A.ctx.resume();
    if (clock.playing) {
      clock.stop();
      if (wake) { try { wake.release(); } catch (e) { /* nada */ } wake = null; }
    } else {
      clock.start(st.song.mode === 'song' && typeof from === 'number' ? from : 0);
      try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {}); } catch (e) { /* nada */ }
    }
    playBtn.setOn(clock.playing);
    playBtn.btn.textContent = clock.playing ? '■' : '▶';
  }
  function playFrom(step) {
    if (clock.playing) togglePlay();
    if (st.song.mode !== 'song') { st.song.mode = 'song'; refresh(); }
    togglePlay(step);
  }

  function applyPreset(i) {
    var p = P[i];
    help(p.name + ': ' + p.desc);
    Object.assign(kick.p, p.kick); Object.assign(rumble.p, p.rumble);
    kick.p.on = true; rumble.p.on = true;
    D.ORDER.forEach(function (id) { drums.p[id] = Object.assign({ on: true }, D.VOICES[id].def, p.drums[id] || {}); });
    synth.p = Object.assign({}, S.DEF, p.synth || {});
    kick.apply(); rumble.apply(); drums.apply(); synth.apply();
    var pt = cp();
    TRACKS.forEach(function (id) { if (id !== 'vox') pt.pat[id] = P.parse(p.pat[id] || ''); });
    var nt = (p.notes || '').split(''), sl = p.slides || '';
    for (var i = 0; i < 16; i++) { pt.notes[i] = +(nt[i] || 0) || 0; pt.slides[i] = sl.charAt(i) === 's'; }
    st.swing = p.swing || 0;
    setBpm(p.bpm);
    refresh(); save();
  }

  /* Vuelve a pintar todo desde el estado (tras cargar un proyecto, una lección, un preset…). */
  function refresh() {
    Object.keys(knobs.kick).forEach(function (k) { knobs.kick[k].set(kick.p[k]); });
    Object.keys(knobs.rumble).forEach(function (k) { knobs.rumble[k].set(rumble.p[k]); });
    D.ORDER.forEach(function (id) { Object.keys(knobs[id]).forEach(function (k) { knobs[id][k].set(drums.p[id][k]); }); });
    Object.keys(knobs.synth).forEach(function (k) { knobs.synth[k].set(synth.p[k]); });
    Object.keys(knobs.vox).forEach(function (k) { knobs.vox[k].set(vox.p[k]); });
    knobs.master.set(A.master.gain.value);
    swingKnob.set(st.swing);
    bpmEl.textContent = clock.bpm;
    modeBtn.textContent = st.song.mode === 'song' ? 'CANCIÓN' : 'PATRÓN';
    modeBtn.classList.toggle('on', st.song.mode === 'song');
    patBtns.forEach(function (b, i) { b.classList.toggle('on', i === st.cur); });
    TRACKS.forEach(renderRow);
    Object.keys(rolls).forEach(function (k) { rolls[k].render(); });
    renderMutes();
    Object.keys(views).forEach(function (k) { if (views[k].refresh) views[k].refresh(); });
  }
  function renderRow(id) {
    var a = cp().pat[id];
    rows[id].pads.forEach(function (b, i) {
      var v = a[i];
      b.classList.toggle('on', v >= 1);
      b.classList.toggle('soft', v > 0 && v < 1);
    });
  }
  function isOn(id) {
    return id === 'kick' ? kick.p.on : id === 'rumble' ? rumble.p.on : id === 'synth' ? synth.p.on : id === 'vox' ? vox.p.on : drums.p[id].on;
  }
  function setOn(id, v) {
    if (id === 'kick') kick.set('on', v); else if (id === 'rumble') rumble.set('on', v);
    else if (id === 'synth') synth.set('on', v); else if (id === 'vox') vox.set('on', v); else drums.set(id, 'on', v);
  }
  function renderMutes() {
    Object.keys(muteBtns).forEach(function (id) {
      var on = isOn(id);
      muteBtns[id].classList.toggle('off', !on); muteBtns[id].textContent = on ? 'ON' : 'OFF';
      if (rows[id]) rows[id].row.classList.toggle('muted', !on);
    });
    if (views.mix && views.mix.mutes) views.mix.mutes();
  }

  var lastStep = -1, frameHooks = [];
  function frame() {
    var pos = clock.now(), s = pos ? pos.step : -1;
    // en modo canción, el secuenciador sigue al patrón que está sonando
    if (pos && st.song.mode === 'song' && playing.block >= 0 && playing.pat !== st.cur && st.view === 'seq') {
      st.cur = playing.pat; refresh();
    }
    if (s !== lastStep) {
      TRACKS.forEach(function (id) {
        var pads = rows[id].pads;
        if (lastStep >= 0) pads[lastStep].classList.remove('now');
        if (s >= 0) pads[s].classList.add('now');
      });
      Object.keys(rolls).forEach(function (k) {
        var c = rolls[k].cols;
        if (lastStep >= 0) c[lastStep].forEach(function (x) { x.classList.remove('now'); });
        if (s >= 0) c[s].forEach(function (x) { x.classList.add('now'); });
      });
      lastStep = s;
    }
    if (st.view === 'seq' && !scopeBox.hidden) scope.draw();
    frameHooks.forEach(function (f) { f(pos); });
    requestAnimationFrame(frame);
  }

  /* API para los módulos (voces, mezclador, arreglo, proyectos, escuela) */
  var api = {
    A: A, UI: UI, el: el, mix: mix, kick: kick, rumble: rumble, drums: drums, synth: synth, vox: vox, clock: clock,
    st: st, cp: cp, TRACKS: TRACKS, NAMES: NAMES, COLORS: COLORS, NBLOCKS: NBLOCKS, BLOCK_BARS: BLOCK_BARS, FMT: FMT,
    help: help, save: save, refresh: refresh, renderRow: renderRow, renderMutes: renderMutes, isOn: isOn, setOn: setOn,
    knobs: knobs, rolls: rolls, buildRollGrid: buildRollGrid, select: select, showView: showView, setBpm: setBpm,
    setPattern: setPattern, setMode: setMode, applyPreset: applyPreset, togglePlay: togglePlay, playFrom: playFrom,
    serialize: serialize, deserialize: deserialize, emptyPattern: emptyPattern, emptyBlock: emptyBlock,
    songEndBlock: songEndBlock, playing: playing, playStep: playStep, onFrame: function (f) { frameHooks.push(f); },
    hz: hz, pct: pct
  };

  var loaded = load();
  build();
  if (!loaded) applyPreset(0);
  refresh();
  select(st.sel);
  showView('seq');
  help('idle');
  requestAnimationFrame(frame);
  // la voz grabada vive en IndexedDB (es grande para localStorage)
  root.NaveStore.get('vox').then(function (raw) { if (raw && raw.data) vox.setRaw(raw); }, function () {});

  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { e.preventDefault(); togglePlay(); }
  });
  document.addEventListener('pointerdown', function (e) {
    if (presetMenu && !presetMenu.hidden && !e.target.closest('.pwrap')) presetMenu.hidden = true;
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && clock.playing && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {});
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  root.Nave = api;
})(window);
