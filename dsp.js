/* Procesado de audio "a mano" para las voces: cambiar la duración sin cambiar el tono (WSOLA)
 * y cambiar el tono sin cambiar la duración (WSOLA + remuestreo). */
(function (root) {
  'use strict';

  var N = 2048, HS = N / 2, TOL = 480;
  var WIN = new Float32Array(N);
  for (var i = 0; i < N; i++) WIN[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));

  function at(x, i) { return i >= 0 && i < x.length ? x[i] : 0; }

  /* Correlación de dos tramos (con saltos de 4 muestras: suficiente para elegir y mucho más rápido). */
  function corr(x, a, b, len) {
    var s = 0;
    for (var i = 0; i < len; i += 4) s += at(x, a + i) * at(x, b + i);
    return s;
  }

  /* WSOLA: la salida dura rate veces la entrada, con el mismo tono. Une trozos de ~46 ms buscando
   * en cada unión el desfase que mejor encaja con lo anterior, para que no suene a "fase rota". */
  function stretch(x, rate) {
    if (Math.abs(rate - 1) < 0.001) return x.slice();
    var outLen = Math.max(1, Math.floor(x.length * rate)), ha = HS / rate;
    var y = new Float32Array(outLen + N), w = new Float32Array(outLen + N);
    var delta = 0;
    for (var k = 0; k * HS < outLen; k++) {
      var inPos = Math.round(k * ha) + delta, op = k * HS;
      for (var i = 0; i < N; i++) { var wi = WIN[i]; y[op + i] += at(x, inPos + i) * wi; w[op + i] += wi; }
      // siguiente trozo: busca cerca de donde "toca" el que mejor continúa el actual
      var natural = inPos + HS, nominal = Math.round((k + 1) * ha), best = 0, bestV = -Infinity, d, v;
      for (d = -TOL; d <= TOL; d += 8) {
        v = corr(x, natural, nominal + d, HS);
        if (v > bestV) { bestV = v; best = d; }
      }
      var c = best;
      for (d = c - 7; d <= c + 7; d++) {
        v = corr(x, natural, nominal + d, HS);
        if (v > bestV) { bestV = v; best = d; }
      }
      delta = best;
    }
    var out = new Float32Array(outLen);
    for (var j = 0; j < outLen; j++) out[j] = w[j] > 1e-3 ? y[j] / w[j] : 0;
    return out;
  }

  /* Lee x a "velocidad" ratio con interpolación lineal (sube o baja el tono y cambia la duración). */
  function resample(x, ratio) {
    if (Math.abs(ratio - 1) < 0.0001) return x;
    var len = Math.max(1, Math.floor(x.length / ratio)), out = new Float32Array(len);
    for (var i = 0; i < len; i++) {
      var p = i * ratio, i0 = Math.floor(p), f = p - i0;
      out[i] = at(x, i0) * (1 - f) + at(x, i0 + 1) * f;
    }
    return out;
  }

  /* duración × dur y tono × 2^(semis/12), por separado. */
  function process(x, dur, semis) {
    var p = Math.pow(2, semis / 12);
    return resample(stretch(x, dur * p), p);
  }

  root.NaveDSP = { stretch: stretch, resample: resample, process: process };
})(window);
