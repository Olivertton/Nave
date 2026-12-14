/* Contexto de audio y bus máster: suma de canales → LOUD (clipper suave) → volumen máster → limitador → salida.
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
    A.bus = ctx.createGain();                 // aquí entra cada canal del mezclador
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
    // LOUD: empuja la mezcla contra una saturación suave (tanh). A 0 es casi transparente; arriba "aplasta" los picos
    // y sube el volumen percibido, como el clipper que se pone antes del limitador en hard techno.
    A.loudIn = ctx.createGain();
    A.loud = ctx.createWaveShaper();
    var n = 4096, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = (i * 2 / (n - 1) - 1) * 4; c[i] = Math.tanh(x); }
    A.loud.curve = c;
    A.loud.oversample = '4x';
    A.loudOut = ctx.createGain();
    // filtros de toda la mezcla, para la automatización del arreglo (aperturas, cierres y subidas)
    A.mhp = ctx.createBiquadFilter(); A.mhp.type = 'highpass'; A.mhp.frequency.value = 10; A.mhp.Q.value = 0.9;
    A.mlp = ctx.createBiquadFilter(); A.mlp.type = 'lowpass'; A.mlp.frequency.value = 22000; A.mlp.Q.value = 0.9;
    A.bus.connect(A.mhp); A.mhp.connect(A.mlp); A.mlp.connect(A.loudIn); A.loudIn.connect(A.loud); A.loud.connect(A.loudOut); A.loudOut.connect(A.master);
    A.master.connect(A.lim);
    A.lim.connect(A.an);
    A.an.connect(ctx.destination);
    A.noise = makeNoise(ctx, 0.25);
    return ctx;
  };

  /* La curva cubre la entrada de –4 a 4 (por encima de 1 ya recorta suave). amount 0..1 */
  A.setLoud = function (amount) {
    var t = A.ctx.currentTime, g = 1 + amount * 3;
    A.loudIn.gain.setTargetAtTime(g / 4, t, 0.02);          // /4: la curva está escalada ×4
    A.loudOut.gain.setTargetAtTime(1 / (1 + amount * 0.6), t, 0.02);
  };

  /* Automatización del filtro máster en t. mode: 0 nada, 1 abre (LP), 2 cierra (LP), 3 subida (HP). pos 0..1 dentro del bloque. */
  A.filterAt = function (t, mode, pos) {
    var lp = 22000, hp = 10;
    if (mode === 1) lp = 200 * Math.pow(100, pos);
    else if (mode === 2) lp = 20000 * Math.pow(0.01, pos);
    else if (mode === 3) hp = 10 * Math.pow(120, pos * pos);
    A.mlp.frequency.setTargetAtTime(Math.min(22000, lp), t, 0.02);
    A.mhp.frequency.setTargetAtTime(hp, t, 0.02);
  };

  /* A dónde conecta cada instrumento: su canal del mezclador si existe; si no, directo al bus. */
  A.dest = function (id) { return A.mix && A.mix.ch[id] ? A.mix.ch[id].in : A.bus; };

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
