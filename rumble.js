/* Rumble: el "retumbe" grave entre bombos del hard techno.
 * Técnica clásica de DAW: envío del kick → reverb larga → filtros (se queda solo el grave) → distorsión
 * → sidechain (se aparta cada vez que entra el bombo) → nivel. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;

  var DEF = { level: 0.6, decay: 0.5, tone: 0.4, drive: 0.5, duck: 1, release: 0.3, on: true };

  function Rumble(kick) {
    var ctx = A.ctx;
    this.p = Object.assign({}, DEF);
    this.conv = ctx.createConvolver();
    this.conv.normalize = true;
    this.hp = ctx.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 32; this.hp.Q.value = 0.7;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.4; // algo resonante: más "nota"
    this.pre = ctx.createGain(); this.pre.gain.value = 5;   // la cola de la reverb es floja: se empuja antes de saturar
    this.shaper = ctx.createWaveShaper(); this.shaper.oversample = '4x';
    this.lp2 = ctx.createBiquadFilter(); this.lp2.type = 'lowpass'; this.lp2.Q.value = 0.5; // doma los armónicos de la distorsión
    this.duck = ctx.createGain();            // sidechain
    this.out = ctx.createGain();
    this.an = ctx.createAnalyser(); this.an.fftSize = 512;
    kick.send.connect(this.conv);
    this.conv.connect(this.hp); this.hp.connect(this.lp); this.lp.connect(this.pre); this.pre.connect(this.shaper);
    this.shaper.connect(this.lp2); this.lp2.connect(this.duck); this.duck.connect(this.out);
    this.out.connect(A.dest('rumble')); this.out.connect(this.an);
    this.irFor = -1;
    this.apply();
  }

  Rumble.map = {
    decay: function (v) { return 0.3 + v * 2.7; },                  // largo de la reverb (s)
    tone: function (v) { return 50 * Math.pow(6, v); },              // 50–300 Hz
    release: function (v) { return 0.03 + v * 0.47; }               // cuánto tarda en volver tras el bombo (s)
  };

  /* Respuesta al impulso: ruido que se apaga. Solo se recalcula si cambia DECAY. */
  Rumble.prototype.ir = function () {
    var ctx = A.ctx, secs = Rumble.map.decay(this.p.decay);
    if (Math.abs(secs - this.irFor) < 0.01) return;
    this.irFor = secs;
    var sr = ctx.sampleRate, len = Math.floor(sr * secs), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    var fade = Math.floor(sr * 0.004);
    for (var i = 0; i < len; i++) {
      var env = Math.pow(1 - i / len, 2.5);
      if (i < fade) env *= i / fade;
      d[i] = (Math.random() * 2 - 1) * env;
    }
    this.conv.buffer = b;
  };

  Rumble.prototype.apply = function () {
    var p = this.p, t = A.ctx.currentTime, self = this;
    clearTimeout(this.irTimer);
    // la reverb se rehace al soltar el knob un momento (rehacerla en cada movimiento da cortes)
    this.irTimer = setTimeout(function () { self.ir(); }, this.irFor < 0 ? 0 : 160);
    if (this.irFor < 0) this.ir();
    var f = Rumble.map.tone(p.tone);
    this.lp.frequency.setTargetAtTime(f, t, 0.02);
    this.lp2.frequency.setTargetAtTime(f * 2.5 + 200, t, 0.02);
    this.shaper.curve = A.curve(p.drive);
    this.out.gain.setTargetAtTime(p.on ? p.level * 0.8 : 0, t, 0.01);
  };

  Rumble.prototype.set = function (k, v) { this.p[k] = v; this.apply(); };

  /* Sidechain: en el instante t del bombo, baja y luego vuelve en RELEASE. */
  Rumble.prototype.duckAt = function (t) {
    var g = this.duck.gain, depth = this.p.duck, rel = Rumble.map.release(this.p.release);
    g.setTargetAtTime(1 - depth, t, 0.0015);
    g.setTargetAtTime(1, t + 0.012, rel / 3);
  };

  Rumble.prototype.reset = function () {
    var g = this.duck.gain;
    g.cancelScheduledValues(0);
    g.setValueAtTime(1, A.ctx.currentTime);
  };

  Rumble.DEF = DEF;
  root.Rumble = Rumble;
})(window);
