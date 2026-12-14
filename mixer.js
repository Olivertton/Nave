/* Mezclador: una tira por pista (EQ de 3 bandas → sidechain → pan → fader) con envíos a dos efectos
 * de retorno compartidos (reverb y delay sincronizado al tempo), como en la mesa de un estudio o un DAW. */
(function (root) {
  'use strict';
  var A = root.NaveAudio;

  var CHANNELS = ['kick', 'rumble', 'ch', 'oh', 'clap', 'ride', 'perc', 'synth', 'vox'];
  var CH_DEF = { hi: 0, mid: 0, lo: 0, pan: 0, rev: 0, dly: 0, duck: 0, vol: 0.85 };
  var CH_START = {   // punto de partida razonable para hard techno
    clap: { rev: 0.25 }, perc: { dly: 0.15, pan: -0.15 }, ride: { pan: 0.1 }, ch: { pan: 0.12 },
    synth: { dly: 0.18, duck: 0.35 }, oh: { duck: 0.2 }, vox: { rev: 0.2, dly: 0.2, duck: 0.3, lo: -0.4 }
  };
  var FX_DEF = { rsize: 0.45, rtone: 0.5, rlevel: 0.7, dtime: 1, dfb: 0.4, dtone: 0.5, dlevel: 0.6, loud: 0.3 };
  var DTIMES = [{ n: '1/16', b: 0.25 }, { n: '1/8', b: 0.5 }, { n: '3/16', b: 0.75 }, { n: '1/4', b: 1 }];

  function Channel(id) {
    var ctx = A.ctx;
    this.id = id;
    this.p = Object.assign({}, CH_DEF, CH_START[id] || {});
    this.in = ctx.createGain();
    this.lo = ctx.createBiquadFilter(); this.lo.type = 'lowshelf'; this.lo.frequency.value = 180;
    this.mid = ctx.createBiquadFilter(); this.mid.type = 'peaking'; this.mid.frequency.value = 1200; this.mid.Q.value = 0.8;
    this.hi = ctx.createBiquadFilter(); this.hi.type = 'highshelf'; this.hi.frequency.value = 6000;
    this.duck = ctx.createGain();
    this.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    this.fader = ctx.createGain();
    this.revSend = ctx.createGain(); this.dlySend = ctx.createGain();
    this.an = ctx.createAnalyser(); this.an.fftSize = 512;
    this.in.connect(this.lo); this.lo.connect(this.mid); this.mid.connect(this.hi); this.hi.connect(this.duck);
    if (this.pan) { this.duck.connect(this.pan); this.pan.connect(this.fader); } else this.duck.connect(this.fader);
    this.fader.connect(A.bus); this.fader.connect(this.an);
    this.fader.connect(this.revSend); this.fader.connect(this.dlySend);   // envíos post-fader
  }

  Channel.prototype.apply = function () {
    var p = this.p, t = A.ctx.currentTime;
    this.lo.gain.setTargetAtTime(p.lo * 12, t, 0.02);
    this.mid.gain.setTargetAtTime(p.mid * 12, t, 0.02);
    this.hi.gain.setTargetAtTime(p.hi * 12, t, 0.02);
    if (this.pan) this.pan.pan.setTargetAtTime(p.pan, t, 0.02);
    this.fader.gain.setTargetAtTime(p.vol, t, 0.02);
    this.revSend.gain.setTargetAtTime(p.rev, t, 0.02);
    this.dlySend.gain.setTargetAtTime(p.dly, t, 0.02);
  };

  function Mixer() {
    var ctx = A.ctx, self = this;
    this.ch = {};
    CHANNELS.forEach(function (id) { self.ch[id] = new Channel(id); });
    this.fx = Object.assign({}, FX_DEF);
    this.bpm = 150;

    // reverb: se quitan los graves antes (una reverb con graves embarra el bombo)
    this.rIn = ctx.createGain();
    this.rHp = ctx.createBiquadFilter(); this.rHp.type = 'highpass'; this.rHp.frequency.value = 250;
    this.rConv = ctx.createConvolver();
    this.rLp = ctx.createBiquadFilter(); this.rLp.type = 'lowpass';
    this.rOut = ctx.createGain();
    this.rIn.connect(this.rHp); this.rHp.connect(this.rConv); this.rConv.connect(this.rLp); this.rLp.connect(this.rOut);
    this.rOut.connect(A.bus);

    // delay con realimentación; el filtro va dentro del bucle, así cada repetición sale más apagada
    this.dIn = ctx.createGain();
    this.dl = ctx.createDelay(2);
    this.dFb = ctx.createGain();
    this.dHp = ctx.createBiquadFilter(); this.dHp.type = 'highpass'; this.dHp.frequency.value = 300;
    this.dLp = ctx.createBiquadFilter(); this.dLp.type = 'lowpass';
    this.dOut = ctx.createGain();
    this.dIn.connect(this.dl); this.dl.connect(this.dHp); this.dHp.connect(this.dLp);
    this.dLp.connect(this.dFb); this.dFb.connect(this.dl);
    this.dLp.connect(this.dOut); this.dOut.connect(A.bus);

    CHANNELS.forEach(function (id) {
      self.ch[id].revSend.connect(self.rIn);
      self.ch[id].dlySend.connect(self.dIn);
      self.ch[id].apply();
    });
    this.irFor = -1;
    this.apply();
  }

  Mixer.map = {
    rsize: function (v) { return 0.5 + v * 5.5; },                 // s
    rtone: function (v) { return 1500 * Math.pow(10, v); },        // 1,5–15 kHz
    dtone: function (v) { return 1200 * Math.pow(10, v); }
  };
  Mixer.CHANNELS = CHANNELS;
  Mixer.CH_DEF = CH_DEF;
  Mixer.CH_START = CH_START;
  Mixer.FX_DEF = FX_DEF;
  Mixer.DTIMES = DTIMES;

  Mixer.prototype.reverbIR = function () {
    var secs = Mixer.map.rsize(this.fx.rsize);
    if (Math.abs(secs - this.irFor) < 0.02) return;
    this.irFor = secs;
    var ctx = A.ctx, sr = ctx.sampleRate, len = Math.floor(sr * secs), b = ctx.createBuffer(2, len, sr);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.rConv.buffer = b;
  };

  Mixer.prototype.apply = function () {
    var f = this.fx, t = A.ctx.currentTime, M = Mixer.map, self = this;
    clearTimeout(this.irT);
    if (this.irFor < 0) this.reverbIR();
    else this.irT = setTimeout(function () { self.reverbIR(); }, 160);
    this.rLp.frequency.setTargetAtTime(M.rtone(f.rtone), t, 0.02);
    this.rOut.gain.setTargetAtTime(f.rlevel, t, 0.02);
    var beat = 60 / this.bpm, dt = DTIMES[Math.max(0, Math.min(3, Math.round(f.dtime)))].b * beat;
    this.dl.delayTime.setTargetAtTime(dt, t, 0.03);
    this.dFb.gain.setTargetAtTime(f.dfb * 0.85, t, 0.02);
    this.dLp.frequency.setTargetAtTime(M.dtone(f.dtone), t, 0.02);
    this.dOut.gain.setTargetAtTime(f.dlevel, t, 0.02);
    A.setLoud(f.loud);
  };

  Mixer.prototype.setFx = function (k, v) { this.fx[k] = v; this.apply(); };
  Mixer.prototype.setCh = function (id, k, v) { this.ch[id].p[k] = v; this.ch[id].apply(); };
  Mixer.prototype.setBpm = function (bpm) { this.bpm = bpm; this.apply(); };

  /* Sidechain desde el kick: cada canal con DUCK se aparta en cada bombo y vuelve en ~150 ms. */
  Mixer.prototype.duckAt = function (t) {
    var self = this;
    CHANNELS.forEach(function (id) {
      var c = self.ch[id], d = c.p.duck;
      if (!d) return;
      c.duck.gain.setTargetAtTime(1 - d * 0.9, t, 0.002);
      c.duck.gain.setTargetAtTime(1, t + 0.01, 0.05);
    });
  };
  Mixer.prototype.reset = function () {
    var t = A.ctx.currentTime, self = this;
    CHANNELS.forEach(function (id) { var g = self.ch[id].duck.gain; g.cancelScheduledValues(0); g.setValueAtTime(1, t); });
  };

  root.Mixer = Mixer;
})(window);
