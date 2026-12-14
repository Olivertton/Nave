/* Render offline: vuelve a construir todos los motores sobre un OfflineAudioContext con el estado actual
 * y "toca" la canción (o el patrón en bucle) más rápido que en tiempo real. Devuelve un AudioBuffer estéreo. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;
  var SAVE = ['ctx', 'bus', 'master', 'lim', 'an', 'loudIn', 'loud', 'loudOut', 'noise', 'mix', 'mhp', 'mlp'];

  /* o: { song: bool, bars: n (si no es canción), onProgress(0..1) } */
  function render(app, o) {
    var s = app.serialize(), bpm = s.bpm, d = 60 / bpm / 4;
    var steps = o.song ? app.songEndBlock() * app.BLOCK_BARS * 16 : (o.bars || 32) * 16;
    if (!steps) return Promise.reject(new Error('La canción está vacía: elige patrones en ARREGLO.'));
    var sr = 44100, start = 0.05, secs = start + steps * d + 3;
    var off = new OfflineAudioContext(2, Math.ceil(secs * sr), sr);

    // monta un audio nuevo sobre el contexto offline (el de en vivo se guarda y se repone tras cada tanda)
    var live = {}, offA = {};
    function swapIn() { SAVE.forEach(function (k) { live[k] = A[k]; A[k] = offA[k]; }); }
    function swapOut() { SAVE.forEach(function (k) { offA[k] = A[k]; A[k] = live[k]; }); }
    SAVE.forEach(function (k) { offA[k] = null; });
    var E, k = 0, done = false;
    swapIn();
    try {
      A.setup(off);
      A.master.gain.value = s.master;
      var mix = A.mix = new root.Mixer();
      E = { mix: mix, kick: new root.Kick(), drums: new root.Drums(), synth: new root.Synth(), vox: new root.Vox() };
      E.rumble = new root.Rumble(E.kick);
      // mismos ajustes que en vivo
      E.kick.p = Object.assign({}, s.kick); E.rumble.p = Object.assign({}, s.rumble);
      Object.keys(s.drums).forEach(function (id) { E.drums.p[id] = Object.assign({}, s.drums[id]); });
      E.synth.p = Object.assign({}, s.synth); E.vox.p = Object.assign({}, s.vox);
      E.vox.proc = app.vox.proc;           // la voz ya procesada se reutiliza tal cual
      mix.fx = Object.assign({}, s.mix.fx);
      Object.keys(s.mix.ch).forEach(function (id) { mix.ch[id].p = Object.assign({}, s.mix.ch[id]); mix.ch[id].apply(); });
      mix.bpm = bpm;
      E.kick.apply(); E.rumble.apply(); E.drums.apply(); E.synth.apply(); E.vox.apply(); mix.apply();
      clearTimeout(E.rumble.irTimer); clearTimeout(mix.irT);   // sus reverbs se hacen ya, no con retardo
      E.rumble.ir(); mix.reverbIR();
    } finally { swapOut(); }

    /* Se programa por tandas, como en vivo: así cada parámetro tiene pocos eventos pendientes
     * (con una canción entera de golpe, el navegador se ahoga ordenando miles de eventos). */
    var CHUNK = 6;
    function scheduleUntil(tEnd) {
      if (done) return;
      swapIn();
      try {
        while (k < steps && start + k * d < tEnd) {
          if (!app.playStep(E, k % 16, start + k * d, d, k, { song: !!o.song })) { done = true; break; }
          k++;
        }
        if (k >= steps) done = true;
        if (done) A.filterAt(start + k * d, 0, 0);
      } finally { swapOut(); }
    }
    scheduleUntil(CHUNK + 1);
    var every = 3;
    for (var t = every; t < secs; t += every) (function (t) {
      off.suspend(t).then(function () {
        scheduleUntil(t + CHUNK);
        if (o.onProgress) o.onProgress(t / secs);
        off.resume();
      });
    })(t);
    return off.startRendering();
  }

  root.NaveRender = { render: render };
})(window);
