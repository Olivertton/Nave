/* Interfaz de las voces: grabar o subir, elegir la región sobre la onda, oír los chops y colocarlos en los pasos. */
(function (root) {
  'use strict';

  root.NaveVoxUI = function (app, knobMod) {
    var el = app.el, vox = app.vox, A = app.A, help = app.help, V = root.Vox;
    var status;

    /* ---------- botones (debajo de los knobs) ---------- */
    var bar = el('div', 'voxbtns');
    var rec = el('button', 'tbtn', '● GRABAR'), up = el('button', 'tbtn', 'SUBIR'), rev = el('button', 'tbtn', 'REVERSE');
    var file = el('input'); file.type = 'file'; file.accept = 'audio/*'; file.hidden = true;
    bar.appendChild(rec); bar.appendChild(up); bar.appendChild(rev); bar.appendChild(file);
    knobMod.appendChild(bar);

    function setStatus(t) { if (status) status.textContent = t; }

    function useBuffer(buf, what) {
      vox.p.start = 0; vox.p.end = 1;
      vox.setBuffer(buf);
      root.NaveStore.set('vox', vox.raw).catch(function () { setStatus('No se pudo guardar el audio en la tablet (¿sin espacio?).'); });
      setStatus(what + ': ' + buf.duration.toFixed(1) + ' s' + (buf.duration > V.MAXSEC ? ' (se usan los primeros 30 s)' : ''));
      app.save();
    }

    up.addEventListener('click', function () { help('voxload'); file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      setStatus('Cargando ' + f.name + '…');
      f.arrayBuffer().then(function (ab) { return A.ctx.decodeAudioData(ab); })
        .then(function (b) { useBuffer(b, f.name); }, function () { setStatus('No se pudo leer ese audio. Prueba con mp3, m4a o wav.'); });
      file.value = '';
    });

    rev.addEventListener('click', function () { help('voxrev'); vox.set('reverse', !vox.p.reverse); renderBtns(); app.save(); });

    var mr = null, chunks = [], recT = null, recStart = 0, stream = null;
    rec.addEventListener('click', function () {
      help('voxrec');
      if (mr) { mr.stop(); return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !root.MediaRecorder) {
        setStatus('Este navegador no deja grabar aquí. Abre la app desde GitHub Pages (https) o usa SUBIR.');
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
        .then(function (s) {
          stream = s; chunks = [];
          mr = new MediaRecorder(s);
          mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          mr.onstop = function () {
            clearInterval(recT);
            stream.getTracks().forEach(function (t) { t.stop(); });
            var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
            mr = null; rec.textContent = '● GRABAR'; rec.classList.remove('rec');
            blob.arrayBuffer().then(function (ab) { return A.ctx.decodeAudioData(ab); })
              .then(function (b) { useBuffer(b, 'Grabación'); }, function () { setStatus('No se pudo procesar la grabación.'); });
          };
          mr.start();
          recStart = Date.now();
          rec.classList.add('rec');
          recT = setInterval(function () {
            var s2 = (Date.now() - recStart) / 1000;
            rec.textContent = '■ ' + s2.toFixed(0) + ' s';
            if (s2 >= V.MAXSEC && mr) mr.stop();
          }, 200);
          setStatus('Grabando… toca ■ para parar.');
        }, function () { setStatus('Sin permiso para el micro. Actívalo en los ajustes del navegador para esta web.'); });
    });

    function renderBtns() { rev.classList.toggle('on', !!vox.p.reverse); }

    /* ---------- editor: onda + chops ---------- */
    var m = el('section', 'mod voxed');
    m.style.setProperty('--c', app.COLORS.vox);
    var h = el('div', 'mhead');
    h.appendChild(el('span', 'mtitle', 'REGIÓN Y CHOPS'));
    status = el('span', 'vstatus', 'Graba o sube un audio para empezar.');
    h.appendChild(status);
    m.appendChild(h);
    var cv = el('canvas', 'vwave');
    m.appendChild(cv);
    var g = cv.getContext('2d');

    var roll = app.buildRollGrid({
      id: 'vox', helpKey: 'voxroll',
      label: function (d) { return String(d + 1); },
      get: function (i) { return app.cp().chops[i]; }, set: function (i, d) { app.cp().chops[i] = d; },
      preview: function (d) { preview(d); }
    });
    m.appendChild(roll.el);

    function preview(n) {
      if (A.ctx.state !== 'running') A.ctx.resume();
      vox.hit(A.ctx.currentTime + 0.01, n, 1, 0.25);
    }

    var peaks = null;
    function computePeaks() {
      peaks = null;
      if (!vox.raw) return;
      var d = vox.raw.data, n = 600, per = Math.max(1, Math.floor(d.length / n));
      peaks = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var pk = 0, a = i * per;
        for (var j = 0; j < per && a + j < d.length; j += 4) { var v = Math.abs(d[a + j]); if (v > pk) pk = v; }
        peaks[i] = pk;
      }
    }

    function draw() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1);
      var w = Math.max(10, Math.round(r.width * dpr)), hh = Math.max(10, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      g.clearRect(0, 0, w, hh);
      g.fillStyle = '#0c0d11'; g.fillRect(0, 0, w, hh);
      if (!peaks) {
        g.fillStyle = '#5b6273'; g.font = (12 * dpr) + 'px system-ui, sans-serif';
        g.fillText('Sin audio: usa ● GRABAR o SUBIR', 12 * dpr, hh / 2);
        return;
      }
      var a = Math.min(vox.p.start, vox.p.end), b = Math.max(vox.p.start, vox.p.end), mid = hh / 2;
      for (var i = 0; i < peaks.length; i++) {
        var x = i / peaks.length * w, f = i / peaks.length, ph = peaks[i] * (hh * 0.45);
        g.fillStyle = f >= a && f <= b ? '#ff6bd6' : '#3a3f4c';
        g.fillRect(x, mid - ph, Math.ceil(w / peaks.length), ph * 2 || 1);
      }
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, 0, a * w, hh); g.fillRect(b * w, 0, w - b * w, hh);
      g.font = 'bold ' + (11 * dpr) + 'px system-ui, sans-serif';
      for (var s = 0; s < V.SLICES; s++) {
        var sx = (a + (b - a) * s / V.SLICES) * w;
        g.fillStyle = s ? 'rgba(255,255,255,0.35)' : '#fff';
        g.fillRect(sx, 0, Math.max(1, dpr), hh);
        g.fillStyle = '#fff';
        g.fillText(String(s + 1), sx + 4 * dpr, 13 * dpr);
      }
      // asas
      [a, b].forEach(function (f) {
        var hx = f * w;
        g.fillStyle = '#fff';
        g.fillRect(hx - 2 * dpr, 0, 4 * dpr, hh);
        g.fillRect(hx - 7 * dpr, hh - 16 * dpr, 14 * dpr, 16 * dpr);
      });
      if (vox.p.reverse) { g.fillStyle = '#ff6bd6'; g.fillText('REVERSE', w - 70 * dpr, 13 * dpr); }
    }

    var drag = null;
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); help('voxwave');
      if (!vox.raw) return;
      var r = cv.getBoundingClientRect(), f = (e.clientX - r.left) / r.width, tol = 28 / r.width;
      var a = Math.min(vox.p.start, vox.p.end), b = Math.max(vox.p.start, vox.p.end);
      if (Math.abs(f - a) < tol) drag = 'start';
      else if (Math.abs(f - b) < tol) drag = 'end';
      else if (f > a && f < b) { preview(Math.floor((f - a) / (b - a) * V.SLICES)); return; }
      else return;
      vox.p.start = a; vox.p.end = b;
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var r = cv.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      if (drag === 'start') vox.p.start = Math.min(f, vox.p.end - 0.01); else vox.p.end = Math.max(f, vox.p.start + 0.01);
      draw();
    });
    function end() {
      if (!drag) return;
      drag = null;
      vox.set('start', vox.p.start); app.save();
      var len = vox.raw ? (vox.p.end - vox.p.start) * vox.raw.data.length / vox.raw.sr : 0;
      setStatus('Región: ' + len.toFixed(2) + ' s → 8 chops de ' + (len / 8 * 1000).toFixed(0) + ' ms (antes de STRETCH).');
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

    vox.onChange(function () {
      computePeaks(); draw();
      if (vox.raw && /^Graba o sube/.test(status.textContent)) setStatus('Audio de ' + (vox.raw.data.length / vox.raw.sr).toFixed(1) + ' s listo.');
    });
    app.onFrame(function () { if (!m.hidden && cv.width < 20) draw(); });
    root.addEventListener('resize', draw);

    // al mostrarse, el canvas ya tiene tamaño: dibuja
    new MutationObserver(function () { if (!m.hidden) { draw(); renderBtns(); } })
      .observe(m, { attributes: true, attributeFilter: ['hidden'] });
    return [m];
  };
})(window);
