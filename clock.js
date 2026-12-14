/* Reloj del secuenciador: 16 pasos por compás (semicorcheas).
 * Programa los sonidos un poco por adelantado en el reloj del audio (no en el de la pantalla),
 * así el ritmo no se tuerce aunque la tablet vaya cargada. El temporizador va en un Worker
 * para que no se frene si el navegador limita la pestaña. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;
  var AHEAD = 0.12, STEPS = 16;

  function Clock() {
    this.bpm = 150;
    this.playing = false;
    this.step = 0;
    this.count = 0;         // pasos desde el principio (para el modo canción)
    this.next = 0;
    this.queue = [];        // pasos ya programados {s, t}, para que la pantalla siga al audio
    this.onStep = [];       // funciones (paso, tiempo, duración del paso)
    this.onStop = [];
    var self = this;
    try {
      var src = 'var id=null;onmessage=function(e){if(e.data==="go"){if(!id)id=setInterval(function(){postMessage(0)},25)}else{clearInterval(id);id=null}}';
      this.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      this.worker.onmessage = function () { self.tick(); };
    } catch (e) { this.worker = null; }
  }

  Clock.prototype.stepDur = function () { return 60 / this.bpm / 4; };

  Clock.prototype.start = function (from) {
    if (this.playing) return;
    var ctx = A.ctx;
    this.playing = true;
    this.count = from || 0;
    this.step = this.count % STEPS;
    this.next = ctx.currentTime + 0.06;
    this.queue = [];
    var self = this;
    if (this.worker) this.worker.postMessage('go');
    else this.timer = setInterval(function () { self.tick(); }, 25);
    this.tick();
  };

  Clock.prototype.stop = function () {
    if (!this.playing) return;
    this.playing = false;
    if (this.worker) this.worker.postMessage('stop');
    clearInterval(this.timer);
    this.queue = [];
    this.onStop.forEach(function (f) { f(); });
  };

  Clock.prototype.tick = function () {
    if (!this.playing) return;
    var ctx = A.ctx, limit = ctx.currentTime + AHEAD;
    // si la tablet se ha quedado colgada un rato, no intentes "recuperar" pasos atrasados de golpe
    if (this.next < ctx.currentTime - 0.2) this.next = ctx.currentTime + 0.02;
    while (this.next < limit) {
      var d = this.stepDur(), s = this.step, t = this.next, k = this.count;
      this.onStep.forEach(function (f) { f(s, t, d, k); });
      if (!this.playing) return;            // un paso puede parar el reloj (fin de la canción)
      this.queue.push({ s: s, t: t, k: k });
      this.next += d;
      this.step = (s + 1) % STEPS;
      this.count = k + 1;
    }
  };

  /* Posición que está sonando ahora mismo: { step, frac (0..1 dentro del paso), bar (0..1 dentro del compás) } o null */
  Clock.prototype.now = function () {
    if (!this.playing) return null;
    var t = A.ctx.currentTime, q = this.queue;
    while (q.length > 1 && q[1].t <= t) q.shift();
    if (!q.length || q[0].t > t) return null;
    var frac = Math.min(1, (t - q[0].t) / this.stepDur());
    return { step: q[0].s, frac: frac, bar: (q[0].s + frac) / STEPS, count: q[0].k };
  };

  Clock.STEPS = STEPS;
  root.Clock = Clock;
})(window);
