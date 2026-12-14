/* Bombo (kick) sintetizado de hard techno.
 * Cada golpe: seno con barrido de tono (de agudo a la nota base) + "click" de ruido.
 * Cada golpe se distorsiona por separado y luego pasa por un filtro de tono. La señal limpia (sin distorsión)
 * se manda al rumble, como se hace en un DAW con un envío a reverb. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;

  var DEF = { tune: 0.4, punch: 0.6, decay: 0.45, click: 0.4, drive: 0.7, tone: 0.7, level: 0.85, on: true };

  function Kick() {
    var ctx = A.ctx;
    this.p = Object.assign({}, DEF);
    this.in = ctx.createGain();              // suma de golpes ya distorsionados
    this.hp = ctx.createBiquadFilter();      // quita lo que no se oye
    this.hp.type = 'highpass'; this.hp.frequency.value = 28;
    this.lp = ctx.createBiquadFilter();      // TONE: cuánto brillo deja pasar tras la distorsión
    this.lp.type = 'lowpass'; this.lp.Q.value = 0.7;
    this.out = ctx.createGain();
    this.send = ctx.createGain();            // envío al rumble (señal limpia, sin distorsión)
    this.an = ctx.createAnalyser(); this.an.fftSize = 512;
    this.in.connect(this.hp); this.hp.connect(this.lp);
    this.lp.connect(this.out); this.out.connect(A.dest('kick')); this.out.connect(this.an);
    this.apply();
  }

  /* Valores reales a partir de los knobs (0..1). También se usan para mostrar Hz, ms… */
  Kick.map = {
    tune: function (v) { return 40 + v * 30; },                       // 40–70 Hz: la nota del bombo
    punch: function (v) { return 1.5 + v * 7; },                      // el barrido arranca a tune × esto
    sweep: function (v) { return 0.012 + v * 0.05; },                 // y tarda esto en bajar (s)
    decay: function (v) { return 0.06 + v * 0.6; },                   // duración audible del golpe (s)
    tone: function (v) { return 400 * Math.pow(30, v); }              // 400 Hz – 12 kHz
  };

  Kick.prototype.apply = function () {
    var p = this.p, t = A.ctx.currentTime;
    if (this.curveFor !== p.drive) { this.curve = A.curve(p.drive); this.curveFor = p.drive; } // la usa cada golpe nuevo
    this.lp.frequency.setTargetAtTime(Kick.map.tone(p.tone), t, 0.02);
    this.out.gain.setTargetAtTime(p.on ? p.level : 0, t, 0.01);
  };

  Kick.prototype.set = function (k, v) { this.p[k] = v; this.apply(); };

  /* Un golpe en el instante t (tiempo del AudioContext). vel 0..1 */
  Kick.prototype.hit = function (t, vel) {
    var ctx = A.ctx, p = this.p, M = Kick.map;
    vel = vel == null ? 1 : vel;
    var base = M.tune(p.tune), start = base * M.punch(p.punch), sweep = M.sweep(p.punch), dec = M.decay(p.decay);

    // cadena de cada golpe: oscilador (+ click) → distorsión → envolvente. La envolvente va DESPUÉS de distorsionar:
    // si fuera antes, la distorsión volvería a subir la cola y el bombo no se apagaría nunca.
    var o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(start, t);
    o.frequency.exponentialRampToValueAtTime(base, t + sweep);
    var drv = ctx.createGain();               // entrada a la distorsión (ataque rapidísimo, sin clic)
    drv.gain.setValueAtTime(0, t);
    drv.gain.linearRampToValueAtTime(1, t + 0.0015);
    var sh = ctx.createWaveShaper();
    sh.curve = this.curve; sh.oversample = '2x';
    var g = ctx.createGain();                 // envolvente de volumen: se mantiene un poco y cae
    var hold = t + dec * 0.4, tc = dec * 0.2, end = hold + tc * 7;
    g.gain.setValueAtTime(vel, t);
    g.gain.setTargetAtTime(0, hold, tc);
    o.connect(drv); drv.connect(sh); sh.connect(g); g.connect(this.in);
    // copia limpia (sin distorsión) para el rumble
    var cg0 = ctx.createGain();
    cg0.gain.setValueAtTime(0, t);
    cg0.gain.linearRampToValueAtTime(vel, t + 0.0015);
    cg0.gain.setTargetAtTime(0, hold, tc);
    o.connect(cg0); cg0.connect(this.send);
    o.start(t); o.stop(end);
    o.onended = function () { g.disconnect(); cg0.disconnect(); sh.disconnect(); };

    if (p.click > 0.01) {
      var n = ctx.createBufferSource();
      n.buffer = A.noise;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 0.8;
      var cg = ctx.createGain();
      cg.gain.setValueAtTime(p.click * 1.2 * vel, t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);
      n.connect(bp); bp.connect(cg); cg.connect(drv); // también se distorsiona: ataque más sucio
      n.start(t); n.stop(t + 0.02);
      n.onended = function () { cg.disconnect(); };
    }
  };

  Kick.DEF = DEF;
  root.Kick = Kick;
})(window);
