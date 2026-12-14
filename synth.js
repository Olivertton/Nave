/* Sinte mono para stabs y líneas ácidas/industriales.
 * Osciladores (sierra, cuadrada y una sierra desafinada) → dos filtros paso-bajo en cadena (24 dB, como los
 * sintes ácidos) con envolvente → volumen → distorsión. Mono con slide: si un paso tiene slide, la nota
 * siguiente se liga y el tono se desliza, sin volver a disparar la envolvente (el truco del 303). */
(function (root) {
  'use strict';
  var A = root.NaveAudio;

  var DEF = { wave: 0.2, detune: 0.3, cutoff: 0.35, reso: 0.55, env: 0.6, decay: 0.35, drive: 0.5, level: 0.55,
    key: 9, oct: 0, scale: 'phrygian', on: true };
  var SCALES = {
    minor: { name: 'MENOR', steps: [0, 2, 3, 5, 7, 8, 10, 12] },
    phrygian: { name: 'FRIGIA', steps: [0, 1, 3, 5, 7, 8, 10, 12] }  // la más oscura: muy usada en techno duro
  };
  var NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function Synth() {
    var ctx = A.ctx, t = ctx.currentTime;
    this.p = Object.assign({}, DEF);
    this.oA = ctx.createOscillator(); this.oA.type = 'sawtooth';
    this.oB = ctx.createOscillator(); this.oB.type = 'square';
    this.oC = ctx.createOscillator(); this.oC.type = 'sawtooth';
    this.gA = ctx.createGain(); this.gB = ctx.createGain(); this.gC = ctx.createGain();
    this.f1 = ctx.createBiquadFilter(); this.f1.type = 'lowpass'; this.f1.Q.value = 0.7;
    this.f2 = ctx.createBiquadFilter(); this.f2.type = 'lowpass';
    this.amp = ctx.createGain(); this.amp.gain.value = 0;
    this.pre = ctx.createGain();
    this.shaper = ctx.createWaveShaper(); this.shaper.oversample = '4x';
    this.hp = ctx.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 38;
    this.out = ctx.createGain();
    [this.oA, this.oB, this.oC].forEach(function (o) { o.frequency.value = 110; });
    this.oA.connect(this.gA); this.oB.connect(this.gB); this.oC.connect(this.gC);
    [this.gA, this.gB, this.gC].forEach(function (g) { g.connect(this.f1); }, this);
    this.f1.connect(this.f2); this.f2.connect(this.amp); this.amp.connect(this.pre);
    this.pre.connect(this.shaper); this.shaper.connect(this.hp); this.hp.connect(this.out); this.out.connect(A.dest('synth'));
    this.oA.start(t); this.oB.start(t); this.oC.start(t);
    this.tied = false;   // la nota anterior tenía slide: esta se liga
    this.apply();
  }

  Synth.map = {
    cutoff: function (v) { return 70 * Math.pow(110, v); },     // 70 Hz – 7,7 kHz
    reso: function (v) { return 0.7 + v * v * 22; },              // Q del segundo filtro
    decay: function (v) { return 0.04 + v * 0.9; },               // caída de la envolvente del filtro (s)
    detune: function (v) { return v * 35; }                        // cents de la tercera sierra
  };
  Synth.SCALES = SCALES;
  Synth.NOTE = NOTE;
  Synth.DEF = DEF;

  /* grado de la escala (0..7) → frecuencia, según KEY y OCT. La nota base cae en la octava 2 (graves-medios). */
  Synth.prototype.freq = function (deg) {
    var p = this.p, sc = SCALES[p.scale] || SCALES.phrygian;
    var midi = 36 + p.key + 12 * p.oct + sc.steps[Math.max(0, Math.min(7, deg))];
    return 440 * Math.pow(2, (midi - 69) / 12);
  };
  Synth.prototype.noteName = function (deg) {
    var p = this.p, sc = SCALES[p.scale] || SCALES.phrygian;
    var n = p.key + sc.steps[deg];
    return NOTE[n % 12] + (2 + p.oct + Math.floor(n / 12));
  };

  Synth.prototype.apply = function () {
    var p = this.p, t = A.ctx.currentTime, M = Synth.map;
    this.gA.gain.setTargetAtTime((1 - p.wave) * 0.5, t, 0.01);
    this.gB.gain.setTargetAtTime(p.wave * 0.45, t, 0.01);
    this.gC.gain.setTargetAtTime(p.detune * 0.45, t, 0.01);
    this.oC.detune.setTargetAtTime(M.detune(p.detune), t, 0.01);
    this.f2.Q.setTargetAtTime(M.reso(p.reso), t, 0.01);
    // con mucha resonancia el filtro sube mucho de nivel: se compensa antes de la distorsión
    this.pre.gain.setTargetAtTime(1.6 / (1 + p.reso * 2.5), t, 0.01);
    if (this.curveFor !== p.drive) { this.shaper.curve = A.curve(p.drive); this.curveFor = p.drive; }
    this.out.gain.setTargetAtTime(p.on ? p.level * 0.75 : 0, t, 0.01);
    if (!this.busy) {  // sin notas sonando, el filtro descansa en su corte
      this.f1.frequency.setTargetAtTime(M.cutoff(p.cutoff), t, 0.02);
      this.f2.frequency.setTargetAtTime(M.cutoff(p.cutoff), t, 0.02);
    }
  };

  Synth.prototype.set = function (k, v) { this.p[k] = v; this.apply(); };

  /* Una nota en t. dur = duración del paso; vel 1 = acento; slide = esta nota se liga con la siguiente. */
  Synth.prototype.note = function (t, deg, vel, dur, slide) {
    var p = this.p, M = Synth.map, f = this.freq(deg), self = this;
    var osc = [this.oA.frequency, this.oB.frequency, this.oC.frequency];
    var base = M.cutoff(p.cutoff), dec = M.decay(p.decay);
    var acc = vel >= 1;
    if (this.tied) {
      // ligada: el tono se desliza, la envolvente no se dispara otra vez
      osc.forEach(function (fr) { fr.setTargetAtTime(f, t, 0.025); });
    } else {
      osc.forEach(function (fr) { fr.setValueAtTime(f, t); });
      var peak = Math.min(16000, base * (1 + p.env * (acc ? 14 : 7)));
      [this.f1.frequency, this.f2.frequency].forEach(function (ff) {
        ff.setValueAtTime(peak, t);
        ff.setTargetAtTime(base, t + 0.003, dec / 3);
      });
      var g = this.amp.gain;
      g.setTargetAtTime(acc ? 1 : 0.6, t, 0.0015);
    }
    this.tied = !!slide;
    this.busy = true;
    if (!slide) {
      // fin de la nota: deja sonar ~60 % del paso (corto y rítmico, como un stab)
      this.amp.gain.setTargetAtTime(0, t + dur * 0.6, 0.008);
    }
    clearTimeout(this.idle);
    this.idle = setTimeout(function () { self.busy = false; }, ((t - A.ctx.currentTime) + dur + dec) * 1000 + 50);
  };

  /* Paso vacío: si venía ligada, la nota termina aquí. */
  Synth.prototype.rest = function (t) {
    if (this.tied) { this.amp.gain.setTargetAtTime(0, t, 0.008); this.tied = false; }
  };

  Synth.prototype.stop = function () {
    var t = A.ctx.currentTime, g = this.amp.gain;
    g.cancelScheduledValues(0); g.setTargetAtTime(0, t, 0.01);
    [this.f1.frequency, this.f2.frequency].forEach(function (ff) { ff.cancelScheduledValues(0); });
    [this.oA, this.oB, this.oC].forEach(function (o) { o.frequency.cancelScheduledValues(0); });
    this.tied = false; this.busy = false;
    this.apply();
  };

  root.Synth = Synth;
})(window);
