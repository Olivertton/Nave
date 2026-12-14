/* Une todo: crea el audio, monta la interfaz, guarda el estado y dibuja. */
(function (root) {
  'use strict';
  var A = root.NaveAudio, UI = root.UI, el = UI.el;
  var KEY = 'nave-estado-v1';

  A.setup();
  var kick = new root.Kick(), rumble = new root.Rumble(kick), clock = new root.Clock();
  var steps = [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false];

  clock.onStep.push(function (s, t) {
    if (!steps[s]) return;
    kick.hit(t, 1);
    rumble.duckAt(t);
  });
  clock.onStop.push(function () { rumble.reset(); });

  /* ---------- textos de ayuda ---------- */
  var HELP = {
    idle: 'Toca un control para ver qué hace. Doble toque en un knob = valor inicial.',
    steps: 'Pasos: cada cuadro es una semicorchea y cada grupo de 4 es un tiempo. Toca para poner o quitar bombos.',
    bpm: 'Tempo. Hard techno: 145–155. Schranz: 155–165. Arrastra el número arriba/abajo o usa − y +.',
    'kick.tune': 'TUNE: la nota del bombo (40–70 Hz). Más bajo = más profundo. La línea azul del espectro la marca.',
    'kick.punch': 'PUNCH: cuánto baja el tono al principio del golpe y cuánto tarda. Más = más pegada.',
    'kick.decay': 'DECAY: lo largo del cuerpo. Largo = "boom" que llena el compás; corto = seco, típico del schranz.',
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
    master: 'MASTER: volumen general. Al final hay un limitador para que la tablet no sature.',
    preset: 'Puntos de partida. Elige uno y luego ajústalo a tu gusto.',
    mute: 'Enciende o apaga ese sonido para oír cada parte por separado.'
  };
  var helpEl;
  function help(k) { if (helpEl) helpEl.textContent = HELP[k] || HELP.idle; }

  /* ---------- formato de valores ---------- */
  var K = root.Kick.map, R = root.Rumble.map;
  function hz(f) { return f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz'; }
  function ms(s) { return Math.round(s * 1000) + ' ms'; }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function sec(s) { return s.toFixed(1) + ' s'; }
  var FMT = {
    kick: { tune: function (v) { return hz(K.tune(v)); }, punch: pct, decay: function (v) { return ms(K.decay(v)); },
      click: pct, drive: pct, tone: function (v) { return hz(K.tone(v)); }, level: pct },
    rumble: { level: pct, decay: function (v) { return sec(R.decay(v)); }, tone: function (v) { return hz(R.tone(v)); },
      drive: pct, duck: pct, release: function (v) { return ms(R.release(v)); } }
  };

  /* ---------- estado guardado ---------- */
  var saveT = null;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify({ bpm: clock.bpm, kick: kick.p, rumble: rumble.p, steps: steps, master: A.master.gain.value }));
      } catch (e) { /* sin almacenamiento: no pasa nada */ }
    }, 300);
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s) return false;
      clock.bpm = s.bpm || 150;
      Object.assign(kick.p, s.kick); Object.assign(rumble.p, s.rumble);
      if (s.steps && s.steps.length === 16) steps = s.steps;
      if (s.master != null) A.master.gain.value = s.master;
      kick.apply(); rumble.apply();
      return true;
    } catch (e) { return false; }
  }

  /* ---------- interfaz ---------- */
  var app = document.getElementById('app');
  var knobs = { kick: {}, rumble: {} }, pads = [], bpmEl, playBtn, presetBtns = [], muteBtns = {};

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

    var pre = el('div', 'presets');
    root.NavePresets.forEach(function (p, i) {
      var b = el('button', 'chip', p.name);
      b.addEventListener('click', function () { applyPreset(i); });
      pre.appendChild(b); presetBtns.push(b);
    });
    top.appendChild(pre);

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
    var row = el('div', 'track');
    var name = el('div', 'tname kick', 'KICK');
    row.appendChild(name);
    var grid = el('div', 'steps');
    for (var i = 0; i < 16; i++) (function (i) {
      var b = el('button', 'step' + (Math.floor(i / 4) % 2 ? ' alt' : ''));
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); help('steps');
        steps[i] = !steps[i]; renderSteps(); save();
      });
      grid.appendChild(b); pads.push(b);
    })(i);
    row.appendChild(grid);
    seq.appendChild(row);
    return seq;
  }

  function module(id, title, color, inst, order) {
    var m = el('section', 'mod ' + id);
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
        label: k.toUpperCase(), min: 0, max: 1, def: inst.constructor.DEF[k], value: inst.p[k], fmt: FMT[id][k],
        onTouch: function () { help(id + '.' + k); },
        onChange: function (v) { inst.set(k, v); save(); }
      });
      knobs[id][k] = kn;
      g.appendChild(kn.el);
    });
    m.appendChild(g);
    return m;
  }

  function build() {
    app.appendChild(buildTop());
    helpEl = el('div', 'help');
    app.appendChild(helpEl);
    app.appendChild(buildSeq());
    var main = el('div', 'main');
    main.appendChild(module('kick', 'KICK', '--k', kick, ['tune', 'punch', 'decay', 'click', 'drive', 'tone', 'level']));
    main.appendChild(module('rumble', 'RUMBLE', '--r', rumble, ['level', 'decay', 'tone', 'drive', 'duck', 'release']));
    var sc = el('section', 'mod scopebox');
    var cv = el('canvas', 'scope');
    sc.appendChild(cv);
    main.appendChild(sc);
    app.appendChild(main);
    scope = new root.Scope(cv, kick, rumble, clock);
    help('idle');
  }

  var scope;

  /* ---------- acciones ---------- */
  function setBpm(v) {
    clock.bpm = Math.max(120, Math.min(180, v));
    bpmEl.textContent = clock.bpm;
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
    var p = root.NavePresets[i];
    help('preset');
    if (helpEl) helpEl.textContent = p.name + ': ' + p.desc;
    Object.assign(kick.p, p.kick); Object.assign(rumble.p, p.rumble);
    kick.p.on = true; rumble.p.on = true;
    kick.apply(); rumble.apply();
    steps = steps.map(function (_, s) { return p.steps.indexOf(s) >= 0; });
    setBpm(p.bpm);
    syncKnobs(); renderSteps(); renderMutes(); save();
  }

  function syncKnobs() {
    Object.keys(knobs.kick).forEach(function (k) { knobs.kick[k].set(kick.p[k]); });
    Object.keys(knobs.rumble).forEach(function (k) { knobs.rumble[k].set(rumble.p[k]); });
    knobs.master.set(A.master.gain.value);
  }
  function renderSteps() { pads.forEach(function (b, i) { b.classList.toggle('on', !!steps[i]); }); }
  function renderMutes() {
    muteBtns.kick.classList.toggle('off', !kick.p.on); muteBtns.kick.textContent = kick.p.on ? 'ON' : 'OFF';
    muteBtns.rumble.classList.toggle('off', !rumble.p.on); muteBtns.rumble.textContent = rumble.p.on ? 'ON' : 'OFF';
  }

  var lastStep = -1;
  function frame() {
    var pos = clock.now(), s = pos ? pos.step : -1;
    if (s !== lastStep) {
      if (lastStep >= 0 && pads[lastStep]) pads[lastStep].classList.remove('now');
      if (s >= 0) pads[s].classList.add('now');
      lastStep = s;
    }
    scope.draw();
    requestAnimationFrame(frame);
  }

  var loaded = load();
  build();
  if (!loaded) applyPreset(0); else { syncKnobs(); }
  bpmEl.textContent = clock.bpm;
  renderSteps(); renderMutes();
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

  root.Nave = { A: A, kick: kick, rumble: rumble, clock: clock, steps: function () { return steps; } };
})(window);
