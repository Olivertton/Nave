/* Contexto de audio y bus máster: suma de canales → volumen máster → limitador → salida.
 * También guarda utilidades compartidas (curva de distorsión, ruido). */
(function (root) {
  'use strict';

  var A = { ctx: null };

  /* Crea el contexto (o usa uno dado, p. ej. un OfflineAudioContext para pruebas). */
  A.setup = function (given) {
    if (A.ctx) return A.ctx;
    var ctx = given;
    if (!ctx) {
      var C = root.AudioContext || root.webkitAudioContext;
      ctx = new C({ latencyHint: 'interactive' });
    }
    A.ctx = ctx;
    A.bus = ctx.createGain();                 // aquí entra cada instrumento
    A.master = ctx.createGain();
    A.master.gain.value = 0.8;
    // limitador: el hard techno va muy fuerte; esto evita que la suma recorte de golpe en la tablet
    A.lim = ctx.createDynamicsCompressor();
    A.lim.threshold.value = -3;
    A.lim.knee.value = 0;
    A.lim.ratio.value = 20;
    A.lim.attack.value = 0.001;
    A.lim.release.value = 0.08;
    A.an = ctx.createAnalyser();
    A.an.fftSize = 8192;
    A.an.smoothingTimeConstant = 0.75;
    A.bus.connect(A.master);
    A.master.connect(A.lim);
    A.lim.connect(A.an);
    A.an.connect(ctx.destination);
    A.noise = makeNoise(ctx, 0.25);
    return ctx;
  };

  function makeNoise(ctx, secs) {
    var len = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  /* Curva de saturación (tanh). amount 0..1: 0 = casi limpio, 1 = casi onda cuadrada.
   * Se normaliza para que el pico de salida sea 1: más drive = más denso y más fuerte, como un saturador real. */
  A.curve = function (amount) {
    var n = 4096, c = new Float32Array(n), k = 1 + amount * amount * 60, norm = Math.tanh(k);
    for (var i = 0; i < n; i++) {
      var x = i * 2 / (n - 1) - 1;
      c[i] = Math.tanh(k * x) / norm;
    }
    return c;
  };

  /* Nivel RMS de un analizador (0..1 aprox.), para los medidores. */
  A.rms = function (an, buf) {
    an.getFloatTimeDomainData(buf);
    var s = 0;
    for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  };

  root.NaveAudio = A;
})(window);
