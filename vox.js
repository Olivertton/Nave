/* Voces: un audio tuyo (grabado o subido) del que se elige una región, se procesa (tono, duración,
 * reverse) y se trocea en 8 pedazos (chops). Cada paso de la pista VOX dispara un chop.
 * Cadena: chop → filtro (izquierda paso-bajo, derecha paso-alto) → distorsión → nivel → canal VOX. */
(function (root) {
  'use strict';
  var A = root.NaveAudio, DSP = root.NaveDSP;
  var MAXSEC = 30, SLICES = 8;

  var DEF = { start: 0, end: 1, pitch: 0, stretch: 0.5, reverse: false, filter: 0, drive: 0.25, gate: 1, level: 0.7, on: true };

  function Vox() {
    var ctx = A.ctx;
    this.p = Object.assign({}, DEF);
    this.raw = null;      // { data: Float32Array mono, sr }
    this.proc = null;     // AudioBuffer de la región procesada
    this.filt = ctx.createBiquadFilter();
    this.pre = ctx.createGain(); this.pre.gain.value = 1.5;
    this.shaper = ctx.createWaveShaper(); this.shaper.oversample = '2x';
    this.out = ctx.createGain();
    this.filt.connect(this.pre); this.pre.connect(this.shaper); this.shaper.connect(this.out); this.out.connect(A.dest('vox'));
    this.cur = null;
    this.listeners = [];
    this.apply();
  }

  Vox.map = {
    stretch: function (v) { return Math.pow(2, (v - 0.5) * 2); },          // 0,5× – 2× la duración
    gate: function (v) { return v >= 0.99 ? 0 : 1 + Math.round(v * 7); }   // pasos que suena (0 = el chop entero)
  };
  Vox.DEF = DEF; Vox.SLICES = SLICES; Vox.MAXSEC = MAXSEC;

  Vox.prototype.apply = function () {
    var p = this.p, t = A.ctx.currentTime, f = p.filter;
    if (f < -0.02) { this.filt.type = 'lowpass'; this.filt.frequency.setTargetAtTime(18000 * Math.pow(0.012, -f), t, 0.02); }
    else if (f > 0.02) { this.filt.type = 'highpass'; this.filt.frequency.setTargetAtTime(30 * Math.pow(100, f), t, 0.02); }
    else { this.filt.type = 'allpass'; }
    this.filt.Q.value = 0.9;
    if (this.curveFor !== p.drive) { this.shaper.curve = A.curve(p.drive * 0.8); this.curveFor = p.drive; }
    this.out.gain.setTargetAtTime(p.on ? p.level * 0.8 : 0, t, 0.01);
  };

  Vox.prototype.set = function (k, v) {
    this.p[k] = v; this.apply();
    if (k === 'start' || k === 'end' || k === 'pitch' || k === 'stretch' || k === 'reverse') this.schedule();
  };

  /* Un AudioBuffer cualquiera (estéreo, otra frecuencia…) → mono, máximo 30 s. */
  Vox.prototype.setBuffer = function (buf) {
    var len = Math.min(buf.length, Math.floor(buf.sampleRate * MAXSEC)), d = new Float32Array(len);
    for (var c = 0; c < buf.numberOfChannels; c++) {
      var ch = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] += ch[i] / buf.numberOfChannels;
    }
    // normaliza a –1 dB: grabaciones flojas suenan igual de presentes
    var pk = 0; for (i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i]));
    if (pk > 0.001) { var g = 0.89 / pk; for (i = 0; i < len; i++) d[i] *= g; }
    this.setRaw({ data: d, sr: buf.sampleRate });
  };

  Vox.prototype.setRaw = function (raw) {
    this.raw = raw;
    this.rebuild();
  };

  Vox.prototype.schedule = function () {
    var self = this;
    clearTimeout(this.rbT);
    this.rbT = setTimeout(function () { self.rebuild(); }, 180);
  };

  /* Región → reverse → duración/tono → AudioBuffer listo para trocear. */
  Vox.prototype.rebuild = function () {
    if (!this.raw) { this.proc = null; this.emit(); return; }
    var p = this.p, d = this.raw.data, a = Math.floor(Math.min(p.start, p.end) * d.length), b = Math.floor(Math.max(p.start, p.end) * d.length);
    if (b - a < this.raw.sr * 0.05) b = Math.min(d.length, a + Math.floor(this.raw.sr * 0.05));
    var x = d.slice(a, b);
    if (p.reverse) x.reverse();
    var y = DSP.process(x, Vox.map.stretch(p.stretch), Math.round(p.pitch));
    var fade = Math.min(64, y.length >> 2);
    for (var i = 0; i < fade; i++) { y[i] *= i / fade; y[y.length - 1 - i] *= i / fade; }
    var buf = A.ctx.createBuffer(1, y.length, this.raw.sr);
    buf.copyToChannel(y, 0);
    this.proc = buf;
    this.emit();
  };

  Vox.prototype.onChange = function (f) { this.listeners.push(f); };
  Vox.prototype.emit = function () { this.listeners.forEach(function (f) { f(); }); };

  /* Dispara el chop n (0..7) en t. Es mono: un chop nuevo corta al anterior, como un sampler en modo choke. */
  Vox.prototype.hit = function (t, n, vel, stepDur) {
    if (!this.proc) return;
    var ctx = A.ctx, buf = this.proc, sl = buf.duration / SLICES, off = sl * Math.max(0, Math.min(SLICES - 1, n));
    var g = Vox.map.gate(this.p.gate), dur = g ? Math.min(sl, g * stepDur) : sl;
    if (this.cur && this.cur.end > t) {
      var cg = this.cur.g.gain;
      if (cg.cancelAndHoldAtTime) cg.cancelAndHoldAtTime(t); else cg.cancelScheduledValues(t);
      cg.setTargetAtTime(0, t, 0.003);
      try { this.cur.s.stop(t + 0.03); } catch (e) { /* ya parado */ }
    }
    var s = ctx.createBufferSource(), gn = ctx.createGain();
    s.buffer = buf;
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(vel, t + 0.003);
    gn.gain.setValueAtTime(vel, t + Math.max(0.004, dur - 0.006));
    gn.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(gn); gn.connect(this.filt);
    s.start(t, off, dur + 0.01);
    this.cur = { s: s, g: gn, end: t + dur };
  };

  Vox.prototype.stop = function () {
    if (this.cur) { try { this.cur.s.stop(); } catch (e) { /* nada */ } this.cur = null; }
  };

  root.Vox = Vox;
})(window);
