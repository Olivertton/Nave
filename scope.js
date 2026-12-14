/* Visor: arriba, un compás con el volumen del bombo (azul) y del rumble (naranja) a lo largo del tiempo,
 * para VER el sidechain; abajo, el espectro de graves de la salida (20 Hz – 1 kHz). */
(function (root) {
  'use strict';
  var A = root.NaveAudio;
  var COLS = 128;

  function Scope(canvas, kick, rumble, clock) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.kick = kick; this.rumble = rumble; this.clock = clock;
    this.ke = new Float32Array(COLS); this.re = new Float32Array(COLS);
    this.buf = new Float32Array(512);
    this.spec = new Float32Array(A.an.frequencyBinCount);
    this.last = -1;
  }

  Scope.prototype.size = function () {
    var r = this.c.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1);
    var w = Math.max(10, Math.round(r.width * dpr)), h = Math.max(10, Math.round(r.height * dpr));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    return { w: w, h: h, dpr: dpr };
  };

  Scope.prototype.draw = function () {
    var S = this.size(), g = this.g, w = S.w, h = S.h, dpr = S.dpr;
    var pos = this.clock.now();
    if (pos) {
      var i = Math.min(COLS - 1, Math.floor(pos.bar * COLS));
      var kv = A.rms(this.kick.an, this.buf), rv = A.rms(this.rumble.an, this.buf);
      // rellena desde la última columna para que no queden huecos si un fotograma se retrasa
      var j = this.last < 0 ? i : (this.last + 1) % COLS, n = 0;
      while (n++ < COLS) { this.ke[j] = kv; this.re[j] = rv; if (j === i) break; j = (j + 1) % COLS; }
      this.last = i;
    } else this.last = -1;

    g.clearRect(0, 0, w, h);
    var top = Math.round(h * 0.58), mid = top - 4 * dpr;
    // rejilla de pasos
    for (var s = 0; s <= 16; s++) {
      var x = Math.round(s / 16 * w) + 0.5;
      g.fillStyle = s % 4 === 0 ? '#3a3f4c' : '#1d2028';
      g.fillRect(x, 0, 1, mid);
    }
    var cw = w / COLS;
    function lvl(v) { return Math.min(1, v * 1.5); } // escala cómoda a la vista
    for (var k = 0; k < COLS; k++) {
      var rh = lvl(this.re[k]) * (mid - 6 * dpr), kh = lvl(this.ke[k]) * (mid - 6 * dpr);
      g.fillStyle = 'rgba(255,138,31,0.85)';
      g.fillRect(k * cw, mid - rh, Math.ceil(cw), rh);
      g.fillStyle = 'rgba(61,169,255,0.75)';
      g.fillRect(k * cw, mid - kh, Math.ceil(cw), kh);
    }
    if (pos) {
      g.fillStyle = '#fff';
      g.fillRect(Math.round(pos.bar * w), 0, Math.max(1, dpr), mid);
    }
    g.font = (10 * dpr) + 'px system-ui, sans-serif';
    g.fillStyle = '#3da9ff'; g.fillText('KICK', 6 * dpr, 13 * dpr);
    g.fillStyle = '#ff8a1f'; g.fillText('RUMBLE', 40 * dpr, 13 * dpr);

    // espectro de graves
    var sh = h - top - 2 * dpr, sy = top + 2 * dpr;
    g.fillStyle = '#0c0d11'; g.fillRect(0, sy, w, sh);
    A.an.getFloatFrequencyData(this.spec);
    var sr = A.ctx.sampleRate, bin = sr / A.an.fftSize, lo = Math.log(20), hi = Math.log(1000);
    var xf = function (f) { return (Math.log(f) - lo) / (hi - lo) * w; };
    [30, 50, 100, 200, 500].forEach(function (f) {
      var x = Math.round(xf(f)) + 0.5;
      g.fillStyle = '#1d2028'; g.fillRect(x, sy, 1, sh);
      g.fillStyle = '#5b6273'; g.fillText(f + ' Hz', x + 3 * dpr, sy + sh - 4 * dpr);
    });
    g.beginPath();
    var started = false;
    for (var b = 1; b < this.spec.length; b++) {
      var f = b * bin;
      if (f < 20) continue;
      if (f > 1000) break;
      var db = Math.max(-90, Math.min(0, this.spec[b]));
      var x2 = xf(f), y2 = sy + sh - (db + 90) / 90 * (sh - 4 * dpr);
      if (!started) { g.moveTo(x2, sy + sh); g.lineTo(x2, y2); started = true; } else g.lineTo(x2, y2);
    }
    g.lineTo(w, sy + sh); g.closePath();
    g.fillStyle = 'rgba(201,206,217,0.18)'; g.fill();
    g.strokeStyle = '#c9ced9'; g.lineWidth = dpr; g.stroke();
    // nota del bombo
    var tf = root.Kick.map.tune(this.kick.p.tune), tx = Math.round(xf(tf)) + 0.5;
    g.fillStyle = '#3da9ff'; g.fillRect(tx, sy, Math.max(1, dpr), sh);
    g.fillText('TUNE', tx + 3 * dpr, sy + 12 * dpr);
  };

  root.Scope = Scope;
})(window);
