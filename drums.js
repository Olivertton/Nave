/* Batería sintetizada: hat cerrado, hat abierto, clap, ride y percusión industrial.
 * Los metales (hats y ride) salen de 6 osciladores cuadrados desafinados entre sí, como en las cajas
 * de ritmos clásicas; el clap y el aire, de ruido filtrado; la perc, de un tono que cae y se satura. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;
  var METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];

  var VOICES = {
    ch: { name: 'HAT', color: '#f2d84b', knobs: ['tone', 'decay', 'level'], def: { tone: 0.6, decay: 0.25, level: 0.55 } },
    oh: { name: 'OPEN HAT', short: 'OPEN', color: '#e0a93a', knobs: ['tone', 'decay', 'level'], def: { tone: 0.6, decay: 0.4, level: 0.45 } },
    clap: { name: 'CLAP', color: '#ff5f7e', knobs: ['tone', 'decay', 'level'], def: { tone: 0.5, decay: 0.35, level: 0.65 } },
    ride: { name: 'RIDE', color: '#7ee0c3', knobs: ['tone', 'decay', 'level'], def: { tone: 0.5, decay: 0.45, level: 0.4 } },
    perc: { name: 'PERC', color: '#b689ff', knobs: ['tune', 'decay', 'drive', 'level'], def: { tune: 0.45, decay: 0.3, drive: 0.6, level: 0.55 } }
  };
  var ORDER = ['ch', 'oh', 'clap', 'ride', 'perc'];

  var MAP = {
    ch: { tone: function (v) { return 4000 * Math.pow(3, v); }, decay: function (v) { return 0.02 + v * 0.14; } },
    oh: { tone: function (v) { return 4000 * Math.pow(3, v); }, decay: function (v) { return 0.08 + v * 0.8; } },
    clap: { tone: function (v) { return 700 * Math.pow(3, v); }, decay: function (v) { return 0.05 + v * 0.45; } },
    ride: { tone: function (v) { return 3000 * Math.pow(3, v); }, decay: function (v) { return 0.2 + v * 1.4; } },
    perc: { tune: function (v) { return 140 * Math.pow(5, v); }, decay: function (v) { return 0.03 + v * 0.35; } }
  };

  function Drums() {
    var ctx = A.ctx, self = this;
    this.p = {}; this.out = {};
    ORDER.forEach(function (id) {
      self.p[id] = Object.assign({ on: true }, VOICES[id].def);
      self.out[id] = ctx.createGain();
      self.out[id].connect(A.dest(id));
    });
    this.lastOH = null;
    this.apply();
  }

  Drums.prototype.apply = function () {
    var self = this, t = A.ctx.currentTime;
    ORDER.forEach(function (id) {
      var p = self.p[id];
      self.out[id].gain.setTargetAtTime(p.on ? p.level : 0, t, 0.01);
    });
    var d = this.p.perc.drive;
    if (this.percCurveFor !== d) { this.percCurve = A.curve(d); this.percCurveFor = d; }
  };

  Drums.prototype.set = function (id, k, v) { this.p[id][k] = v; this.apply(); };

  /* Fuente metálica: 6 cuadradas desafinadas (mul desplaza todo el racimo: el ride va más agudo).
   * Se calcula una sola vez en un buffer de 2 s (cuadradas con PolyBLEP para que no ensucien de aliasing)
   * y cada golpe solo reproduce ese buffer: mucho más ligero que 6 osciladores por golpe. */
  var metalCache = {};
  function metalBuffer(ctx, mul) {
    var key = ctx.sampleRate + ':' + mul;
    if (metalCache[key] && metalCache[key].ctx === ctx) return metalCache[key].buf;
    var sr = ctx.sampleRate, len = Math.floor(sr * 2), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    METAL.forEach(function (f) {
      var dt = f * mul / sr, ph = Math.random();
      for (var i = 0; i < len; i++) {
        var v = ph < 0.5 ? 1 : -1;
        // PolyBLEP en los dos saltos de la cuadrada
        var t = ph;
        if (t < dt) { t /= dt; v += t + t - t * t - 1; } else if (t > 1 - dt) { t = (t - 1) / dt; v += t * t + t + t + 1; }
        t = (ph + 0.5) % 1;
        if (t < dt) { t /= dt; v -= t + t - t * t - 1; } else if (t > 1 - dt) { t = (t - 1) / dt; v -= t * t + t + t + 1; }
        d[i] += v;   // mismo nivel que 6 osciladores reales (el buffer admite picos > 1)
        ph += dt; if (ph >= 1) ph -= 1;
      }
    });
    metalCache[key] = { ctx: ctx, buf: buf };
    return buf;
  }
  function metal(ctx, t, end, mul, dest) {
    var s = ctx.createBufferSource();
    s.buffer = metalBuffer(ctx, mul);
    s.playbackRate.value = 1;
    var g = ctx.createGain(); g.gain.value = 1.1;
    s.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.2, Math.min(1.75, end - t));
    return g;
  }

  function envGain(ctx, t, vel, dec, dest) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
    g.connect(dest);
    return g;
  }

  function filt(ctx, type, f, q) {
    var b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q;
    return b;
  }

  Drums.prototype.hit = function (id, t, vel) {
    var ctx = A.ctx, p = this.p[id], M = MAP[id], dest = this.out[id], self = this;
    vel = vel == null ? 1 : vel;
    var dec, end, g, n;

    if (id === 'ch' || id === 'oh') {
      // el hat cerrado corta al abierto (choke), como en las cajas de ritmos
      if (id === 'ch' && this.lastOH && this.lastOH.start < t && this.lastOH.end > t) {
        var og = this.lastOH.g.gain;
        if (og.cancelAndHoldAtTime) og.cancelAndHoldAtTime(t); else og.cancelScheduledValues(t);
        og.setTargetAtTime(0, t, 0.006);
      }
      dec = M.decay(p.decay); end = t + dec + 0.05;
      g = envGain(ctx, t, vel, dec, dest);
      var hp = filt(ctx, 'highpass', M.tone(p.tone), 0.7), bp = filt(ctx, 'bandpass', M.tone(p.tone) * 1.4, 0.6);
      bp.connect(hp); hp.connect(g);
      metal(ctx, t, end, 1, bp);
      if (id === 'oh') this.lastOH = { g: g, start: t, end: end };
      return;
    }

    if (id === 'ride') {
      dec = M.decay(p.decay); end = t + dec + 0.05;
      g = envGain(ctx, t, vel * 0.7, dec, dest);
      var rb = filt(ctx, 'bandpass', M.tone(p.tone) * 1.6, 0.5), rh = filt(ctx, 'highpass', M.tone(p.tone), 0.6);
      rb.connect(rh); rh.connect(g);
      metal(ctx, t, end, 1.65, rb);
      // la "campana": un tono limpio que da la nota del ride
      var bell = ctx.createOscillator(), bg = envGain(ctx, t, vel * 0.06, dec * 0.6, dest);
      bell.type = 'triangle'; bell.frequency.value = M.tone(p.tone) * 0.9;
      bell.connect(bg); bell.start(t); bell.stop(end);
      return;
    }

    if (id === 'clap') {
      dec = M.decay(p.decay); end = t + 0.03 + dec + 0.05;
      n = ctx.createBufferSource(); n.buffer = A.noise; n.loop = true;
      var cb = filt(ctx, 'bandpass', M.tone(p.tone), 1.4), ch = filt(ctx, 'highpass', 400, 0.7);
      vel *= 2.6;
      g = ctx.createGain();
      // tres palmadas muy seguidas y la cola: lo que hace que suene a varias manos
      [0, 0.011, 0.022].forEach(function (o) {
        g.gain.setValueAtTime(vel, t + o);
        g.gain.exponentialRampToValueAtTime(vel * 0.1, t + o + 0.009);
      });
      g.gain.setValueAtTime(vel, t + 0.033);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.033 + dec);
      n.connect(cb); cb.connect(ch); ch.connect(g); g.connect(dest);
      n.start(t); n.stop(end);
      return;
    }

    if (id === 'perc') {
      dec = M.decay(p.decay); end = t + dec + 0.05;
      var f = M.tune(p.tune);
      var o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * 2.2, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.025);
      var pre = ctx.createGain(); pre.gain.value = 1.4;
      var sh = ctx.createWaveShaper(); sh.curve = this.percCurve; sh.oversample = '2x';
      var ph = filt(ctx, 'highpass', 110, 0.7);
      g = envGain(ctx, t, vel * 1.1, dec, dest);
      o.connect(pre); pre.connect(sh); sh.connect(ph); ph.connect(g);
      // un poco de ruido en el ataque: el "toc" metálico
      n = ctx.createBufferSource(); n.buffer = A.noise;
      var nb = filt(ctx, 'bandpass', f * 6, 2), ng = envGain(ctx, t, vel * 0.5, 0.02, pre);
      n.connect(nb); nb.connect(ng);
      o.start(t); o.stop(end); n.start(t); n.stop(t + 0.03);
    }
  };

  Drums.prototype.stop = function () {
    if (this.lastOH) {
      var og = this.lastOH.g.gain, t = A.ctx.currentTime;
      og.cancelScheduledValues(t); og.setTargetAtTime(0, t, 0.01);
      this.lastOH = null;
    }
  };

  Drums.VOICES = VOICES;
  Drums.ORDER = ORDER;
  Drums.MAP = MAP;
  root.Drums = Drums;
})(window);
