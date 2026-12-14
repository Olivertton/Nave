/* Une todo: crea el audio, monta la interfaz, guarda el estado y dibuja. */
(function (root) {
  'use strict';
  var A = root.NaveAudio, UI = root.UI, el = UI.el, D = root.Drums, P = root.NavePresets;
  var KEY = 'nave-estado-v2', OLD_KEY = 'nave-estado-v1';

  A.setup();
  var mix = A.mix = new root.Mixer();          // antes que los instrumentos: cada uno se conecta a su canal
  var MX = root.Mixer;
  var kick = new root.Kick(), rumble = new root.Rumble(kick), drums = new D(), synth = new root.Synth(), clock = new root.Clock();
  var S = root.Synth;

  var TRACKS = ['kick'].concat(D.ORDER, ['synth']);
  var NAMES = { kick: 'KICK', synth: 'SYNTH' }, COLORS = { kick: '#3da9ff', synth: '#4fe36b' };
  D.ORDER.forEach(function (id) { NAMES[id] = D.VOICES[id].short || D.VOICES[id].name; COLORS[id] = D.VOICES[id].color; });

  var pat = {};
  TRACKS.forEach(function (id) { pat[id] = P.parse(id === 'kick' ? 'x...x...x...x...' : '................'); });
  var notes = [], slides = [];   // sinte: grado de la escala (0..7) y slide de cada paso
  for (var n = 0; n < 16; n++) { notes.push(0); slides.push(false); }
  var swing = 0, sel = 'kick';

  clock.onStep.push(function (s, t, d) {
    var tt = t + (s % 2 ? swing * d : 0);    // swing: retrasa las semicorcheas pares (2ª, 4ª… de cada tiempo)
    TRACKS.forEach(function (id) {
      var v = pat[id][s];
      if (id === 'synth') { if (v) synth.note(tt, notes[s], v, d, slides[s]); else synth.rest(tt); return; }
      if (!v) return;
      if (id === 'kick') { kick.hit(tt, v); rumble.duckAt(tt); mix.duckAt(tt); } else drums.hit(id, tt, v);
    });
  });
  clock.onStop.push(function () { rumble.reset(); mix.reset(); drums.stop(); synth.stop(); });

  /* ---------- textos de ayuda ---------- */
  var HELP = {
    idle: 'Toca el nombre de una pista para ver sus controles. En un knob: arrastra arriba/abajo; doble toque = valor inicial.',
    steps: 'Pasos: un toque = fuerte, otro = suave, otro = vacío. Cada grupo de 4 es un tiempo.',
    select: 'Debajo tienes los controles de esta pista.',
    bpm: 'Tempo. Hard techno: 145–155. Schranz: 155–165. Arrastra el número arriba/abajo o usa − y +.',
    swing: 'SWING: retrasa la 2ª y la 4ª semicorchea de cada tiempo para darle rebote. En hard techno se usa poco (0–15%).',
    'kick.tune': 'TUNE: la nota del bombo (40–70 Hz). Más bajo = más profundo. La línea azul del espectro la marca.',
    'kick.punch': 'PUNCH: cuánto baja el tono al principio del golpe y cuánto tarda. Más = más pegada.',
    'kick.decay': 'DECAY: lo largo del golpe. Largo = "boom" que llena el compás; corto = seco, típico del schranz.',
    'kick.click': 'CLICK: el chasquido del ataque. Hace que el bombo se oiga en altavoces pequeños y entre la percusión.',
    'kick.drive': 'DRIVE: distorsión. Aplana y engorda el bombo; es la base del sonido hard. Más = más fuerte y sucio.',
    'kick.tone': 'TONE: filtro después de la distorsión. Izquierda = oscuro y redondo; derecha = brillante y agresivo.',
    'kick.level': 'LEVEL: volumen del bombo.',
    'rumble.level': 'LEVEL: volumen del rumble, el retumbe grave entre bombos.',
    'rumble.decay': 'DECAY: largo de la reverb de la que nace el rumble. Más = cola más continua.',
    'rumble.tone': 'TONE: hasta dónde llega el rumble. Bajo = sub que se siente; alto = ruge y se oye en altavoces pequeños.',
    'rumble.drive': 'DRIVE: satura el rumble y lo convierte en "rugido".',
    'rumble.duck': 'DUCK (sidechain): cuánto se aparta el rumble cuando entra el bombo. Míralo en el visor: el naranja se hunde en cada azul.',
    'rumble.release': 'RELEASE: lo que tarda el rumble en volver tras cada bombo. Corto = más presente; largo = más bombeo.',
    'ch.tone': 'TONE: lo agudo del hat. Más = más fino y brillante; menos = más metálico y sucio.',
    'ch.decay': 'DECAY: lo que dura el hat. Corto = tenso y seco.',
    'oh.tone': 'TONE: lo agudo del hat abierto.',
    'oh.decay': 'DECAY: lo largo del hat abierto. El hat cerrado lo corta al sonar (choke), como en una caja de ritmos real.',
    'clap.tone': 'TONE: el cuerpo de la palmada. Bajo = gorda y grave; alto = seca y fina.',
    'clap.decay': 'DECAY: la cola de la palmada. Larga = más espacio entre bombos.',
    'ride.tone': 'TONE: el brillo del ride. El ride a contratiempo es el que "empuja" el hard techno.',
    'ride.decay': 'DECAY: lo que se sostiene el ride. Largo = más lavado; corto = más rítmico.',
    'perc.tune': 'TUNE: la nota de la percusión. Grave = tom industrial; aguda = "toc" metálico.',
    'perc.decay': 'DECAY: lo largo del golpe. Corto para loops rápidos tipo schranz.',
    'perc.drive': 'DRIVE: satura la percusión para que suene industrial y corte la mezcla.',
    'synth.wave': 'WAVE: forma de onda. Izquierda = sierra (ácida, brillante); derecha = cuadrada (hueca, más industrial).',
    'synth.detune': 'DETUNE: añade una sierra desafinada. Engorda el sonido y lo hace más ancho y sucio.',
    'synth.cutoff': 'CUTOFF: el corte del filtro. Cerrado = oscuro y apagado; abierto = brillante. El knob más importante del acid.',
    'synth.reso': 'RESO: resonancia. Realza el corte del filtro: con mucha, el sonido "silba" y chilla como un 303.',
    'synth.env': 'ENV: cuánto abre el filtro cada nota. Los pasos fuertes (acentos) lo abren el doble.',
    'synth.decay': 'DECAY: lo rápido que se cierra el filtro tras cada nota. Corto = stab seco; largo = "uaaa" ácido.',
    'synth.drive': 'DRIVE: distorsión después del filtro. Clave para el acid duro e industrial.',
    'synth.level': 'LEVEL: volumen del sinte.',
    'synth.key': 'KEY: la tonalidad. Pruébala en la misma nota que el bombo (la ves en el TUNE del kick) para que todo cuadre.',
    'synth.oct': 'OCT: sube o baja todas las notas una octava. Abajo = línea de bajo; arriba = stab o lead.',
    scale: 'Escala: FRIGIA es la más oscura (la típica del techno duro); MENOR es algo más melódica. Las filas solo tienen notas de la escala: no hay notas que desafinen.',
    roll: 'Notas: toca una celda para poner esa nota en ese paso; tócala otra vez para quitarla. El volumen fuerte/suave se cambia en la fila SYNTH de arriba.',
    slide: 'SLIDE: liga ese paso con el siguiente: el tono se desliza sin volver a atacar. Con dos notas distintas suena el "uiuu" ácido.',
    level: 'LEVEL: volumen de esta pista.',
    mixer: 'MIXER: la mesa de mezclas. Cada tira es una pista; los efectos de reverb y delay son compartidos (envíos).',
    'mix.hi': 'HI: agudos (por encima de 6 kHz), ±12 dB. Baja los agudos de lo que moleste; súbelos para que algo brille.',
    'mix.mid': 'MID: medios (1,2 kHz), ±12 dB. Es donde chocan clap, perc y sinte: recorta aquí para hacer sitio.',
    'mix.lo': 'LOW: graves (por debajo de 180 Hz), ±12 dB. Regla de oro: en hard techno los graves son del kick y el rumble; quítaselos al resto.',
    'mix.pan': 'PAN: izquierda/derecha. Kick, rumble y bajo siempre al centro; hats y percusión un poco abiertos dan amplitud.',
    'mix.rev': 'REV: cuánto de esta pista va a la reverb. En clap y perc da espacio; en el kick, nunca (embarra los graves).',
    'mix.dly': 'DLY: cuánto va al delay (eco sincronizado al tempo). Muy típico en stabs y percusiones.',
    'mix.duck': 'DUCK: sidechain desde el kick: la pista se aparta en cada bombo. Hace sitio al kick y da el "bombeo".',
    'mix.vol': 'Fader: volumen de la pista en la mezcla. Doble toque = posición inicial.',
    'fx.rsize': 'SIZE: lo grande de la sala de la reverb (0,5–6 s).',
    'fx.rtone': 'TONE: brillo de la reverb. Más oscura queda más detrás y molesta menos.',
    'fx.rlevel': 'LEVEL: volumen de la reverb (retorno).',
    'fx.dtime': 'TIME: tiempo del eco en notas. 3/16 (con puntillo) es el clásico que rebota a contratiempo.',
    'fx.dfb': 'FEEDBACK: cuántas repeticiones. Alto = el eco se queda mucho rato.',
    'fx.dtone': 'TONE: brillo de las repeticiones; cada una sale más apagada que la anterior.',
    'fx.dlevel': 'LEVEL: volumen del delay (retorno).',
    'fx.loud': 'LOUD: empuja toda la mezcla contra un clipper suave antes del limitador. Más = más fuerte y más aplastado. Con cuidado: demasiado y pierde pegada.',
    master: 'MASTER: volumen general. Al final hay un limitador para que la tablet no sature.',
    preset: 'Puntos de partida. Elige uno y luego ajústalo a tu gusto.',
    mute: 'Enciende o apaga ese sonido para oír cada parte por separado.'
  };
  var helpEl;
  function help(k) { if (helpEl) helpEl.textContent = HELP[k] || (/\.level$/.test(k) ? HELP.level : HELP.idle); }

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
      key: function (v) { return S.NOTE[Math.round(v)]; }, oct: function (v) { v = Math.round(v); return (v > 0 ? '+' : '') + v; } }
  };
  D.ORDER.forEach(function (id) {
    FMT[id] = { level: pct, drive: pct };
    if (DM[id].tone) FMT[id].tone = function (v) { return hz(DM[id].tone(v)); };
    if (DM[id].tune) FMT[id].tune = function (v) { return hz(DM[id].tune(v)); };
    FMT[id].decay = function (v) { var s = DM[id].decay(v); return s >= 1 ? sec(s) : ms(s); };
  });

  /* ---------- estado guardado ---------- */
  var saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try {
        var mx = { fx: mix.fx, ch: {} };
        MX.CHANNELS.forEach(function (id) { mx.ch[id] = mix.ch[id].p; });
        localStorage.setItem(KEY, JSON.stringify({ mix: mx, bpm: clock.bpm, swing: swing, kick: kick.p, rumble: rumble.p, drums: drums.p,
          synth: synth.p, notes: notes, slides: slides, pat: pat, master: A.master.gain.value, sel: sel }));
      } catch (e) { /* sin almacenamiento: no pasa nada */ }
    }, 300);
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s) {
        // versión de la etapa 1: solo kick y rumble
        var o = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
        if (!o) return false;
        s = { bpm: o.bpm, kick: o.kick, rumble: o.rumble, master: o.master,
          pat: { kick: (o.steps || []).map(function (b) { return b ? 1 : 0; }) } };
      }
      clock.bpm = s.bpm || 150;
      mix.setBpm(clock.bpm);
      swing = s.swing || 0;
      Object.assign(kick.p, s.kick); Object.assign(rumble.p, s.rumble);
      if (s.drums) D.ORDER.forEach(function (id) { Object.assign(drums.p[id], s.drums[id]); });
      if (s.synth) Object.assign(synth.p, s.synth);
      if (s.mix) {
        Object.assign(mix.fx, s.mix.fx || {});
        MX.CHANNELS.forEach(function (id) { if (s.mix.ch && s.mix.ch[id]) { Object.assign(mix.ch[id].p, s.mix.ch[id]); mix.ch[id].apply(); } });
      }
      if (s.notes && s.notes.length === 16) notes = s.notes;
      if (s.slides && s.slides.length === 16) slides = s.slides;
      if (s.pat) TRACKS.forEach(function (id) { if (s.pat[id] && s.pat[id].length === 16) pat[id] = s.pat[id]; });
      if (s.master != null) A.master.gain.value = s.master;
      if (s.sel && TRACKS.indexOf(s.sel) >= 0) sel = s.sel;
      kick.apply(); rumble.apply(); drums.apply(); synth.apply();
      return true;
    } catch (e) { return false; }
  }

  /* ---------- interfaz ---------- */
  var app = document.getElementById('app');
  var knobs = { kick: {}, rumble: {}, synth: {} }, rows = {}, bpmEl, playBtn, muteBtns = {}, mods = {}, swingKnob, scopeBox, roll = {}, mixBtn, mixOn = false, seqEl, mainEl, mixEl, mixK = { fx: {} }, mixF = {}, meters = {}, mixMutes = {};
  D.ORDER.forEach(function (id) { knobs[id] = {}; });

  function buildTop() {
    var top = el('header', 'top');
    top.appendChild(el('div', 'brand', 'NAVE'));
    playBtn = UI.button({ label: '▶', cls: 'play', onDown: function () { togglePlay(); } });
    top.appendChild(playBtn.el);

    var bpm = el('div', 'bpm');
    var minus = el('button', 'bstep', '−'), plus = el('button', 'bstep', '+');
    bpmEl = el('div', 'bval');
    var lab = el('span', 'blab', 'BPM');
    bpm.appendChild(minus); bpm.appendChild(bpmEl); bpm.appendChild(plus); bpm.appendChild(lab);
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

    swingKnob = UI.knob({ label: 'SWING', min: 0, max: 0.5, def: 0, value: swing, fmt: pct, cls: 'small',
      onTouch: function () { help('swing'); },
      onChange: function (v) { swing = v; save(); } });
    top.appendChild(swingKnob.el);

    var pre = el('div', 'presets');
    P.forEach(function (p, i) {
      var b = el('button', 'chip', p.name);
      b.addEventListener('click', function () { applyPreset(i); });
      pre.appendChild(b);
    });
    top.appendChild(pre);

    mixBtn = el('button', 'mixbtn', 'MIXER');
    mixBtn.addEventListener('click', function () { help('mixer'); showMixer(!mixOn); });
    top.appendChild(mixBtn);

    var m = UI.knob({ label: 'MASTER', min: 0, max: 1, def: 0.8, value: A.master.gain.value, fmt: pct, cls: 'small',
      onTouch: function () { help('master'); },
      onChange: function (v) { A.master.gain.setTargetAtTime(v, A.ctx.currentTime, 0.02); save(); } });
    knobs.master = m;
    top.appendChild(m.el);
    return top;
  }

  function holdRepeat(btn, fn) {
    var t1 = null, t2 = null;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); help('bpm'); fn();
      t1 = setTimeout(function () { t2 = setInterval(fn, 70); }, 380);
    });
    function stop() { clearTimeout(t1); clearInterval(t2); }
    btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop); btn.addEventListener('pointerleave', stop);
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
          var v = pat[id][i];
          pat[id][i] = v === 0 ? 1 : v === 1 ? 0.55 : 0;   // vacío → fuerte → suave → vacío
          renderRow(id); if (id === 'synth') renderRoll(); save();
        });
        grid.appendChild(b); pads.push(b);
      })(i);
      row.appendChild(grid);
      seq.appendChild(row);
      rows[id] = { row: row, name: name, pads: pads };
    });
    return seq;
  }

  /* inst: objeto con p y set(k, v) (para la batería se adapta a set(id, k, v)) */
  function module(id, title, color, inst, order, defs, cls) {
    var m = el('section', 'mod ' + (cls || id));
    m.style.setProperty('--c', color);
    var h = el('div', 'mhead');
    h.appendChild(el('span', 'mtitle', title));
    var mute = el('button', 'mute', 'ON');
    mute.addEventListener('click', function () {
      help('mute'); inst.set('on', !inst.p.on); renderMutes(); save();
    });
    muteBtns[id] = mute;
    h.appendChild(mute);
    m.appendChild(h);
    var g = el('div', 'knobs');
    order.forEach(function (k) {
      var kn = UI.knob({
        label: k.toUpperCase(), min: 0, max: 1, def: defs[k], value: inst.p[k], fmt: FMT[id][k],
        onTouch: function () { help(id + '.' + k); },
        onChange: function (v) { inst.set(k, v); save(); }
      });
      knobs[id][k] = kn;
      g.appendChild(kn.el);
    });
    m.appendChild(g);
    return m;
  }

  function drumInst(id) {
    return { get p() { return drums.p[id]; }, set: function (k, v) { drums.set(id, k, v); } };
  }

  var scope;
  function build() {
    app.appendChild(buildTop());
    helpEl = el('div', 'help');
    app.appendChild(helpEl);
    seqEl = buildSeq();
    app.appendChild(seqEl);
    var main = el('div', 'main');
    mainEl = main;
    mods.kick = [module('kick', 'KICK', COLORS.kick, kick, ['tune', 'punch', 'decay', 'click', 'drive', 'tone', 'level'], root.Kick.DEF),
      module('rumble', 'RUMBLE', '#ff8a1f', rumble, ['level', 'decay', 'tone', 'drive', 'duck', 'release'], root.Rumble.DEF)];
    mods.kick.forEach(function (m) { main.appendChild(m); });
    D.ORDER.forEach(function (id) {
      var v = D.VOICES[id], m = module(id, v.name, v.color, drumInst(id), v.knobs, v.def, 'drum');
      mods[id] = [m];
      main.appendChild(m);
    });
    mods.synth = [module('synth', 'SYNTH', COLORS.synth, synth, ['wave', 'detune', 'cutoff', 'reso', 'env', 'decay', 'drive', 'level'], S.DEF),
      buildRoll()];
    mods.synth.forEach(function (m) { main.appendChild(m); });
    var sc = el('section', 'mod scopebox');
    var cv = el('canvas', 'scope');
    sc.appendChild(cv);
    main.appendChild(sc);
    scopeBox = sc;
    app.appendChild(main);
    mixEl = buildMixer();
    app.appendChild(mixEl);
    scope = new root.Scope(cv, kick, rumble, clock);
  }

  /* Piano roll del sinte: 8 filas (grados de la escala) × 16 pasos, más la fila de slides. */
  function buildRoll() {
    var m = el('section', 'mod roll');
    m.style.setProperty('--c', COLORS.synth);
    var h = el('div', 'mhead rhead');
    h.appendChild(el('span', 'mtitle', 'NOTAS'));
    var ctr = el('div', 'rctl');
    ['key', 'oct'].forEach(function (k) {
      var kn = UI.knob({ label: k.toUpperCase(), min: k === 'key' ? 0 : -1, max: k === 'key' ? 11 : 2, def: S.DEF[k],
        value: synth.p[k], fmt: FMT.synth[k], cls: 'small',
        onTouch: function () { help('synth.' + k); },
        onChange: function (v) { v = Math.round(v); if (v !== synth.p[k]) { synth.set(k, v); renderRoll(); save(); } } });
      knobs.synth[k] = kn;
      ctr.appendChild(kn.el);
    });
    var sb = el('button', 'scalebtn');
    sb.addEventListener('click', function () {
      help('scale');
      synth.set('scale', synth.p.scale === 'phrygian' ? 'minor' : 'phrygian'); renderRoll(); save();
    });
    roll.scaleBtn = sb;
    ctr.appendChild(sb);
    h.appendChild(ctr);
    m.appendChild(h);
    var g = el('div', 'rgrid');
    roll.cells = []; roll.labels = []; roll.slides = [];
    for (var d = 7; d >= 0; d--) (function (d) {
      var lab = el('div', 'rlab'); g.appendChild(lab); roll.labels[d] = lab;
      roll.cells[d] = [];
      for (var i = 0; i < 16; i++) (function (i) {
        var c = el('button', 'rcell' + (i % 4 === 0 ? ' beat' : '') + (d === 0 || d === 7 ? ' root' : ''));
        c.addEventListener('pointerdown', function (e) {
          e.preventDefault(); help('roll');
          if (pat.synth[i] && notes[i] === d) pat.synth[i] = 0;
          else { notes[i] = d; if (!pat.synth[i]) pat.synth[i] = 1; }
          renderRoll(); renderRow('synth'); save();
          if (!clock.playing) { if (A.ctx.state !== 'running') A.ctx.resume(); synth.tied = false; synth.note(A.ctx.currentTime + 0.01, d, 1, 0.25, false); }
        });
        g.appendChild(c); roll.cells[d].push(c);
      })(i);
    })(d);
    g.appendChild(el('div', 'rlab slab', 'SLIDE'));
    for (var i = 0; i < 16; i++) (function (i) {
      var c = el('button', 'rslide');
      c.addEventListener('pointerdown', function (e) {
        e.preventDefault(); help('slide'); slides[i] = !slides[i]; renderRoll(); save();
      });
      g.appendChild(c); roll.slides.push(c);
    })(i);
    m.appendChild(g);
    roll.cols = [];
    for (var j = 0; j < 16; j++) { roll.cols.push([]); for (var dd = 0; dd < 8; dd++) roll.cols[j].push(roll.cells[dd][j]); roll.cols[j].push(roll.slides[j]); }
    return m;
  }

  function renderRoll() {
    if (!roll.cells) return;
    for (var d = 0; d < 8; d++) {
      roll.labels[d].textContent = synth.noteName(d);
      for (var i = 0; i < 16; i++) {
        var v = pat.synth[i], hit = v > 0 && notes[i] === d;
        roll.cells[d][i].classList.toggle('on', hit && v >= 1);
        roll.cells[d][i].classList.toggle('soft', hit && v < 1);
      }
    }
    roll.slides.forEach(function (c, i) { c.classList.toggle('on', !!slides[i]); });
    roll.scaleBtn.textContent = (S.SCALES[synth.p.scale] || S.SCALES.phrygian).name;
  }

  /* ---------- mezclador ---------- */
  var CH_NAMES = { kick: 'KICK', rumble: 'RUMBLE' }, CH_COLORS = { rumble: '#ff8a1f' };
  function chName(id) { return CH_NAMES[id] || NAMES[id]; }
  function chColor(id) { return CH_COLORS[id] || COLORS[id]; }
  function db(g) { return g < 0.001 ? '−∞' : (20 * Math.log10(g) >= 0 ? '+' : '') + (20 * Math.log10(g)).toFixed(1); }
  function sgn(v) { var d = Math.round(v * 12); return (d > 0 ? '+' : '') + d + ' dB'; }
  function panF(v) { var x = Math.round(v * 100); return x === 0 ? 'C' : (x < 0 ? 'L' + -x : 'R' + x); }

  function mixKnob(label, k, min, max, def, val, fmt, onChange, helpKey, snap) {
    return UI.knob({ label: label, min: min, max: max, def: def, value: val, fmt: fmt, cls: 'mk', snap: snap,
      onTouch: function () { help(helpKey); }, onChange: onChange });
  }

  function buildMixer() {
    var m = el('section', 'mixer');
    m.hidden = true;
    MX.CHANNELS.forEach(function (id) {
      var c = mix.ch[id], st = el('div', 'strip');
      st.style.setProperty('--c', chColor(id));
      st.appendChild(el('div', 'sname', chName(id)));
      var g = el('div', 'sknobs');
      mixK[id] = {};
      var defs = Object.assign({}, MX.CH_DEF, MX.CH_START[id] || {});
      [['HI', 'hi', -1, 1, sgn], ['MID', 'mid', -1, 1, sgn], ['LOW', 'lo', -1, 1, sgn], ['PAN', 'pan', -1, 1, panF],
        ['REV', 'rev', 0, 1, pct], ['DLY', 'dly', 0, 1, pct], ['DUCK', 'duck', 0, 1, pct]].forEach(function (a) {
        var k = a[1];
        var kn = mixKnob(a[0], k, a[2], a[3], defs[k], c.p[k], a[4], function (v) { mix.setCh(id, k, v); save(); }, 'mix.' + k,
          a[2] < 0 ? 0.04 : 0);
        if (k === 'duck' && (id === 'kick' || id === 'rumble')) kn.el.classList.add('na'); // el kick no se aparta de sí mismo
        mixK[id][k] = kn; g.appendChild(kn.el);
      });
      st.appendChild(g);
      var fw = el('div', 'fwrap');
      var f = UI.fader({ orient: 'v', min: 0, max: 1.25, def: defs.vol, value: c.p.vol,
        onChange: function (v) { mix.setCh(id, 'vol', v); fv.textContent = db(v); save(); } });
      f.el.addEventListener('pointerdown', function () { help('mix.vol'); });
      var mt = el('div', 'meter'), mi = el('i');
      mt.appendChild(mi); meters[id] = { i: mi, an: c.an };
      fw.appendChild(f.el); fw.appendChild(mt);
      st.appendChild(fw);
      var fv = el('div', 'fval', db(c.p.vol));
      st.appendChild(fv);
      mixF[id] = { f: f, v: fv };
      var mu = el('button', 'mute', 'ON');
      mu.addEventListener('click', function () {
        help('mute');
        if (id === 'kick') kick.set('on', !kick.p.on); else if (id === 'rumble') rumble.set('on', !rumble.p.on);
        else if (id === 'synth') synth.set('on', !synth.p.on); else drums.set(id, 'on', !drums.p[id].on);
        renderMutes(); save();
      });
      mixMutes[id] = mu;
      st.appendChild(mu);
      m.appendChild(st);
    });

    // efectos de retorno
    var fx = el('div', 'strip fx');
    fx.style.setProperty('--c', '#c9ced9');
    fx.appendChild(el('div', 'sname', 'REVERB'));
    var rg = el('div', 'sknobs one');
    [['SIZE', 'rsize', function (v) { return MX.map.rsize(v).toFixed(1) + ' s'; }], ['TONE', 'rtone', function (v) { return hz(MX.map.rtone(v)); }],
      ['LEVEL', 'rlevel', pct]].forEach(function (a) {
      var kn = mixKnob(a[0], a[1], 0, 1, MX.FX_DEF[a[1]], mix.fx[a[1]], a[2], function (v) { mix.setFx(a[1], v); save(); }, 'fx.' + a[1]);
      mixK.fx[a[1]] = kn; rg.appendChild(kn.el);
    });
    fx.appendChild(rg);
    fx.appendChild(el('div', 'sname', 'DELAY'));
    var tb = el('div', 'dtimes');
    mixK.dtimes = [];
    MX.DTIMES.forEach(function (d, i) {
      var b = el('button', 'dtime', d.n);
      b.addEventListener('click', function () { help('fx.dtime'); mix.setFx('dtime', i); renderDtimes(); save(); });
      tb.appendChild(b); mixK.dtimes.push(b);
    });
    fx.appendChild(tb);
    var dg = el('div', 'sknobs one');
    [['FEEDBACK', 'dfb', pct], ['TONE', 'dtone', function (v) { return hz(MX.map.dtone(v)); }], ['LEVEL', 'dlevel', pct]].forEach(function (a) {
      var kn = mixKnob(a[0], a[1], 0, 1, MX.FX_DEF[a[1]], mix.fx[a[1]], a[2], function (v) { mix.setFx(a[1], v); save(); }, 'fx.' + a[1]);
      mixK.fx[a[1]] = kn; dg.appendChild(kn.el);
    });
    fx.appendChild(dg);
    m.appendChild(fx);

    // máster
    var ms = el('div', 'strip master');
    ms.style.setProperty('--c', '#ff8a1f');
    ms.appendChild(el('div', 'sname', 'MASTER'));
    var lk = mixKnob('LOUD', 'loud', 0, 1, MX.FX_DEF.loud, mix.fx.loud, pct, function (v) { mix.setFx('loud', v); save(); }, 'fx.loud');
    mixK.fx.loud = lk;
    ms.appendChild(lk.el);
    var mm = el('div', 'meter big'), mmi = el('i');
    mm.appendChild(mmi); meters.master = { i: mmi, an: A.an };
    ms.appendChild(mm);
    m.appendChild(ms);
    renderDtimes();
    return m;
  }

  function renderDtimes() {
    mixK.dtimes.forEach(function (b, i) { b.classList.toggle('on', Math.round(mix.fx.dtime) === i); });
  }

  function syncMixer() {
    MX.CHANNELS.forEach(function (id) {
      Object.keys(mixK[id]).forEach(function (k) { mixK[id][k].set(mix.ch[id].p[k]); });
      mixF[id].f.set(mix.ch[id].p.vol); mixF[id].v.textContent = db(mix.ch[id].p.vol);
    });
    Object.keys(mixK.fx).forEach(function (k) { mixK.fx[k].set(mix.fx[k]); });
    renderDtimes();
  }

  function showMixer(on) {
    mixOn = on;
    mixBtn.classList.toggle('on', on);
    seqEl.hidden = on; mainEl.hidden = on; mixEl.hidden = !on;
  }

  var mbuf = new Float32Array(512);
  function drawMeters() {
    Object.keys(meters).forEach(function (id) {
      var m = meters[id], an = m.an, buf = an.fftSize === 512 ? mbuf : new Float32Array(an.fftSize);
      an.getFloatTimeDomainData(buf);
      var pk = 0;
      for (var i = 0; i < buf.length; i++) { var a = Math.abs(buf[i]); if (a > pk) pk = a; }
      var dbv = 20 * Math.log10(pk + 1e-6), h = Math.max(0, Math.min(1, (dbv + 48) / 48));
      m.hold = Math.max(h, (m.hold || 0) - 0.02);
      m.i.style.height = (m.hold * 100) + '%';
      m.i.className = dbv > -1 ? 'clip' : dbv > -6 ? 'hot' : '';
    });
  }

  /* ---------- acciones ---------- */
  function select(id) {
    sel = id;
    TRACKS.forEach(function (t) {
      rows[t].row.classList.toggle('sel', t === id);
      mods[t].forEach(function (m) { m.hidden = t !== id; });
    });
    scopeBox.hidden = id === 'synth';
    save();
  }

  function setBpm(v) {
    clock.bpm = Math.max(120, Math.min(180, v));
    bpmEl.textContent = clock.bpm;
    mix.setBpm(clock.bpm);   // el delay sigue al tempo
    save();
  }

  var wake = null;
  function togglePlay() {
    if (A.ctx.state !== 'running') A.ctx.resume();
    if (clock.playing) {
      clock.stop();
      if (wake) { try { wake.release(); } catch (e) { /* nada */ } wake = null; }
    } else {
      clock.start();
      try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {}); } catch (e) { /* nada */ }
    }
    playBtn.setOn(clock.playing);
    playBtn.btn.textContent = clock.playing ? '■' : '▶';
  }

  function applyPreset(i) {
    var p = P[i];
    if (helpEl) helpEl.textContent = p.name + ': ' + p.desc;
    Object.assign(kick.p, p.kick); Object.assign(rumble.p, p.rumble);
    kick.p.on = true; rumble.p.on = true;
    D.ORDER.forEach(function (id) {
      drums.p[id] = Object.assign({ on: true }, D.VOICES[id].def, p.drums[id] || {});
    });
    synth.p = Object.assign({}, S.DEF, p.synth || {});
    kick.apply(); rumble.apply(); drums.apply(); synth.apply();
    TRACKS.forEach(function (id) { pat[id] = P.parse(p.pat[id] || ''); });
    var nt = (p.notes || '').split(''), sl = p.slides || '';
    for (var i = 0; i < 16; i++) { notes[i] = +(nt[i] || 0) || 0; slides[i] = sl.charAt(i) === 's'; }
    swing = p.swing || 0;
    setBpm(p.bpm);
    syncAll(); save();
  }

  function syncAll() {
    Object.keys(knobs.kick).forEach(function (k) { knobs.kick[k].set(kick.p[k]); });
    Object.keys(knobs.rumble).forEach(function (k) { knobs.rumble[k].set(rumble.p[k]); });
    D.ORDER.forEach(function (id) { Object.keys(knobs[id]).forEach(function (k) { knobs[id][k].set(drums.p[id][k]); }); });
    Object.keys(knobs.synth).forEach(function (k) { knobs.synth[k].set(synth.p[k]); });
    renderRoll();
    knobs.master.set(A.master.gain.value);
    swingKnob.set(swing);
    syncMixer();
    bpmEl.textContent = clock.bpm;
    TRACKS.forEach(renderRow);
    renderMutes();
  }
  function renderRow(id) {
    rows[id].pads.forEach(function (b, i) {
      var v = pat[id][i];
      b.classList.toggle('on', v >= 1);
      b.classList.toggle('soft', v > 0 && v < 1);
    });
  }
  function isOn(id) { return id === 'kick' ? kick.p.on : id === 'synth' ? synth.p.on : drums.p[id].on; }
  function renderMutes() {
    Object.keys(muteBtns).forEach(function (id) {
      var on = id === 'rumble' ? rumble.p.on : isOn(id);
      muteBtns[id].classList.toggle('off', !on); muteBtns[id].textContent = on ? 'ON' : 'OFF';
      if (rows[id]) rows[id].row.classList.toggle('muted', !on);
      if (mixMutes[id]) { mixMutes[id].classList.toggle('off', !on); mixMutes[id].textContent = on ? 'ON' : 'OFF'; }
    });
  }

  var lastStep = -1;
  function frame() {
    var pos = clock.now(), s = pos ? pos.step : -1;
    if (s !== lastStep) {
      TRACKS.forEach(function (id) {
        var pads = rows[id].pads;
        if (lastStep >= 0) pads[lastStep].classList.remove('now');
        if (s >= 0) pads[s].classList.add('now');
      });
      if (roll.cols) {
        if (lastStep >= 0) roll.cols[lastStep].forEach(function (c) { c.classList.remove('now'); });
        if (s >= 0) roll.cols[s].forEach(function (c) { c.classList.add('now'); });
      }
      lastStep = s;
    }
    if (mixOn) drawMeters(); else if (!scopeBox.hidden) scope.draw();
    requestAnimationFrame(frame);
  }

  var loaded = load();
  build();
  if (!loaded) applyPreset(0); else syncAll();
  select(sel);
  help('idle');
  requestAnimationFrame(frame);

  // barra espaciadora = play (por si la usas con teclado)
  document.addEventListener('keydown', function (e) { if (e.code === 'Space') { e.preventDefault(); togglePlay(); } });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && clock.playing && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () {});
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  root.Nave = { A: A, mix: mix, kick: kick, rumble: rumble, drums: drums, synth: synth, clock: clock, pat: function () { return pat; } };
})(window);
