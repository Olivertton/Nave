/* Vista MIXER: una tira por canal, efectos de retorno y máster. */
(function (root) {
  'use strict';

  root.NaveMixerUI = function (app) {
    var el = app.el, UI = app.UI, mix = app.mix, MX = root.Mixer, A = app.A, help = app.help, pct = app.pct, hz = app.hz;
    var mixK = { fx: {} }, mixF = {}, meters = {}, mutes = {};
    var CH_NAMES = { kick: 'KICK', rumble: 'RUMBLE' }, CH_COLORS = { rumble: '#ff8a1f' };
    function chName(id) { return CH_NAMES[id] || app.NAMES[id]; }
    function chColor(id) { return CH_COLORS[id] || app.COLORS[id]; }
    function db(g) { var d = 20 * Math.log10(g); return g < 0.001 ? '−∞' : (d >= 0 ? '+' : '') + d.toFixed(1); }
    function sgn(v) { var d = Math.round(v * 12); return (d > 0 ? '+' : '') + d + ' dB'; }
    function panF(v) { var x = Math.round(v * 100); return x === 0 ? 'C' : (x < 0 ? 'L' + -x : 'R' + x); }
    function mk(label, min, max, def, val, fmt, onChange, helpKey, snap) {
      return UI.knob({ label: label, min: min, max: max, def: def, value: val, fmt: fmt, cls: 'mk', snap: snap,
        onTouch: function () { help(helpKey); }, onChange: onChange });
    }

    var m = el('section', 'mixer');
    m.hidden = true;
    MX.CHANNELS.forEach(function (id) {
      var c = mix.ch[id], s = el('div', 'strip');
      s.style.setProperty('--c', chColor(id));
      s.appendChild(el('div', 'sname', chName(id)));
      var g = el('div', 'sknobs');
      mixK[id] = {};
      var defs = Object.assign({}, MX.CH_DEF, MX.CH_START[id] || {});
      [['HI', 'hi', -1, 1, sgn], ['MID', 'mid', -1, 1, sgn], ['LOW', 'lo', -1, 1, sgn], ['PAN', 'pan', -1, 1, panF],
        ['REV', 'rev', 0, 1, pct], ['DLY', 'dly', 0, 1, pct], ['DUCK', 'duck', 0, 1, pct]].forEach(function (a) {
        var k = a[1];
        var kn = mk(a[0], a[2], a[3], defs[k], c.p[k], a[4], function (v) { mix.setCh(id, k, v); app.save(); }, 'mix.' + k, a[2] < 0 ? 0.04 : 0);
        if (k === 'duck' && (id === 'kick' || id === 'rumble')) kn.el.classList.add('na'); // el kick no se aparta de sí mismo
        mixK[id][k] = kn; g.appendChild(kn.el);
      });
      s.appendChild(g);
      var fw = el('div', 'fwrap');
      var fv = el('div', 'fval');
      var f = UI.fader({ orient: 'v', min: 0, max: 1.25, def: defs.vol, value: c.p.vol,
        onChange: function (v) { mix.setCh(id, 'vol', v); fv.textContent = db(v); app.save(); } });
      f.el.addEventListener('pointerdown', function () { help('mix.vol'); });
      var mt = el('div', 'meter'), mi = el('i');
      mt.appendChild(mi); meters[id] = { i: mi, an: mix.ch[id].an };
      fw.appendChild(f.el); fw.appendChild(mt);
      s.appendChild(fw);
      s.appendChild(fv);
      mixF[id] = { f: f, v: fv };
      var mu = el('button', 'mute', 'ON');
      mu.addEventListener('click', function () { help('mute'); app.setOn(id, !app.isOn(id)); app.renderMutes(); app.save(); });
      mutes[id] = mu;
      s.appendChild(mu);
      m.appendChild(s);
    });

    // efectos de retorno
    var fx = el('div', 'strip fx');
    fx.style.setProperty('--c', '#c9ced9');
    fx.appendChild(el('div', 'sname', 'REVERB'));
    var rg = el('div', 'sknobs one');
    [['SIZE', 'rsize', function (v) { return MX.map.rsize(v).toFixed(1) + ' s'; }], ['TONE', 'rtone', function (v) { return hz(MX.map.rtone(v)); }],
      ['LEVEL', 'rlevel', pct]].forEach(function (a) {
      var kn = mk(a[0], 0, 1, MX.FX_DEF[a[1]], mix.fx[a[1]], a[2], function (v) { mix.setFx(a[1], v); app.save(); }, 'fx.' + a[1]);
      mixK.fx[a[1]] = kn; rg.appendChild(kn.el);
    });
    fx.appendChild(rg);
    fx.appendChild(el('div', 'sname', 'DELAY'));
    var tb = el('div', 'dtimes'), dts = [];
    MX.DTIMES.forEach(function (d, i) {
      var b = el('button', 'dtime', d.n);
      b.addEventListener('click', function () { help('fx.dtime'); mix.setFx('dtime', i); renderDt(); app.save(); });
      tb.appendChild(b); dts.push(b);
    });
    fx.appendChild(tb);
    var dg = el('div', 'sknobs one');
    [['FEEDBACK', 'dfb', pct], ['TONE', 'dtone', function (v) { return hz(MX.map.dtone(v)); }], ['LEVEL', 'dlevel', pct]].forEach(function (a) {
      var kn = mk(a[0], 0, 1, MX.FX_DEF[a[1]], mix.fx[a[1]], a[2], function (v) { mix.setFx(a[1], v); app.save(); }, 'fx.' + a[1]);
      mixK.fx[a[1]] = kn; dg.appendChild(kn.el);
    });
    fx.appendChild(dg);
    m.appendChild(fx);

    var ms = el('div', 'strip master');
    ms.style.setProperty('--c', '#ff8a1f');
    ms.appendChild(el('div', 'sname', 'MASTER'));
    var lk = mk('LOUD', 0, 1, MX.FX_DEF.loud, mix.fx.loud, pct, function (v) { mix.setFx('loud', v); app.save(); }, 'fx.loud');
    mixK.fx.loud = lk;
    ms.appendChild(lk.el);
    var mm = el('div', 'meter big'), mmi = el('i');
    mm.appendChild(mmi); meters.master = { i: mmi, an: A.an };
    ms.appendChild(mm);
    m.appendChild(ms);

    function renderDt() { dts.forEach(function (b, i) { b.classList.toggle('on', Math.round(mix.fx.dtime) === i); }); }

    var buf = new Float32Array(512), big = new Float32Array(A.an.fftSize);
    app.onFrame(function () {
      if (m.hidden) return;
      Object.keys(meters).forEach(function (id) {
        var mt = meters[id], b = mt.an.fftSize === 512 ? buf : big, pk = 0;
        mt.an.getFloatTimeDomainData(b);
        for (var i = 0; i < b.length; i++) { var a = Math.abs(b[i]); if (a > pk) pk = a; }
        var dbv = 20 * Math.log10(pk + 1e-6), h = Math.max(0, Math.min(1, (dbv + 48) / 48));
        mt.hold = Math.max(h, (mt.hold || 0) - 0.02);
        mt.i.style.height = (mt.hold * 100) + '%';
        mt.i.className = dbv > -1 ? 'clip' : dbv > -6 ? 'hot' : '';
      });
    });

    return {
      el: m,
      refresh: function () {
        MX.CHANNELS.forEach(function (id) {
          Object.keys(mixK[id]).forEach(function (k) { mixK[id][k].set(mix.ch[id].p[k]); });
          mixF[id].f.set(mix.ch[id].p.vol); mixF[id].v.textContent = db(mix.ch[id].p.vol);
        });
        Object.keys(mixK.fx).forEach(function (k) { mixK.fx[k].set(mix.fx[k]); });
        renderDt();
      },
      mutes: function () {
        Object.keys(mutes).forEach(function (id) {
          var on = app.isOn(id);
          mutes[id].classList.toggle('off', !on); mutes[id].textContent = on ? 'ON' : 'OFF';
        });
      }
    };
  };
})(window);
