/* Vista PROYECTO: guardar y abrir proyectos en la tablet, pasarlos a un archivo, y exportar el audio
 * (MP3 con etiquetas para Mesa_dj, o WAV). */
(function (root) {
  'use strict';
  var Store = root.NaveStore;

  function b64(u8) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return btoa(s);
  }
  function unb64(str) {
    var s = atob(str), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  function safeName(s) { return (s || 'Pista').replace(/[\\/:*?"<>|#&']/g, '').replace(/\s+/g, ' ').trim() || 'Pista'; }
  function download(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  root.NaveProjectUI = function (app) {
    var el = app.el, help = app.help;
    var v = el('section', 'projv');
    v.hidden = true;

    /* ---------- proyectos ---------- */
    var left = el('div', 'pcol');
    left.appendChild(el('div', 'mtitle', 'PROYECTOS'));
    left.appendChild(el('p', 'pnote', 'Se guardan en esta tablet con todo: sonidos, patrones, arreglo, mezcla y la voz.'));
    var row = el('div', 'prow');
    var name = el('input', 'pin'); name.placeholder = 'Nombre del proyecto'; name.value = 'Pista 1';
    var saveB = el('button', 'tbtn on', 'GUARDAR');
    row.appendChild(name); row.appendChild(saveB);
    left.appendChild(row);
    var msg = el('div', 'pmsg');
    left.appendChild(msg);
    var list = el('div', 'plist');
    left.appendChild(list);
    var row2 = el('div', 'prow');
    var newB = el('button', 'tbtn', 'NUEVO'), expB = el('button', 'tbtn', 'A ARCHIVO'), impB = el('button', 'tbtn', 'DESDE ARCHIVO');
    var impF = el('input'); impF.type = 'file'; impF.accept = '.json,application/json'; impF.hidden = true;
    row2.appendChild(newB); row2.appendChild(expB); row2.appendChild(impB); row2.appendChild(impF);
    left.appendChild(row2);
    left.appendChild(el('p', 'pnote', 'A ARCHIVO descarga el proyecto actual (.json, con la voz incluida) para guardarlo en Drive o pasarlo a otro dispositivo. DESDE ARCHIVO lo abre.'));
    v.appendChild(left);

    function say(t, bad) { msg.textContent = t; msg.classList.toggle('bad', !!bad); }

    function record() {
      var raw = app.vox.raw;
      return { name: safeName(name.value), date: Date.now(), state: app.serialize(), vox: raw ? { data: raw.data, sr: raw.sr } : null };
    }
    function openRecord(p) {
      if (app.clock.playing) app.togglePlay();
      app.deserialize(p.state);
      if (p.vox && p.vox.data) { app.vox.setRaw({ data: p.vox.data, sr: p.vox.sr }); Store.set('vox', p.vox).catch(function () {}); }
      else { app.vox.raw = null; app.vox.rebuild(); Store.del('vox').catch(function () {}); }
      name.value = p.name;
      app.refresh(); app.select(app.st.sel); app.save();
    }

    saveB.addEventListener('click', function () {
      var r = record();
      Store.saveProject(r).then(function () { say('Guardado: ' + r.name); renderList(); },
        function () { say('No se pudo guardar (¿sin espacio en la tablet?).', true); });
    });

    var armedNew = null;
    newB.addEventListener('click', function () {
      if (!armedNew) { newB.textContent = '¿SEGURO?'; newB.classList.add('warn'); say('NUEVO vacía todo lo que no hayas guardado. Toca otra vez para confirmar.'); armedNew = setTimeout(function () { armedNew = null; newB.textContent = 'NUEVO'; newB.classList.remove('warn'); }, 3000); return; }
      clearTimeout(armedNew); armedNew = null; newB.textContent = 'NUEVO'; newB.classList.remove('warn');
      openRecord({ name: 'Pista nueva', state: { bpm: 150, patterns: [], song: { mode: 'pattern', blocks: [] } }, vox: null });
      app.applyPreset(3);
      say('Proyecto nuevo: solo el bombo limpio para empezar.');
    });

    expB.addEventListener('click', function () {
      var r = record(), out = { nave: 1, name: r.name, date: r.date, state: r.state };
      if (r.vox) {
        var d = r.vox.data, i16 = new Int16Array(d.length);
        for (var i = 0; i < d.length; i++) i16[i] = Math.max(-32768, Math.min(32767, d[i] * 32767));
        out.vox = { sr: r.vox.sr, pcm16: b64(new Uint8Array(i16.buffer)) };
      }
      download(new Blob([JSON.stringify(out)], { type: 'application/json' }), r.name + '.nave.json');
      say('Descargado: ' + r.name + '.nave.json');
    });
    impB.addEventListener('click', function () { impF.click(); });
    impF.addEventListener('change', function () {
      var f = impF.files && impF.files[0];
      if (!f) return;
      f.text().then(function (t) {
        var o = JSON.parse(t);
        if (!o || !o.state) throw new Error('no');
        var vox = null;
        if (o.vox && o.vox.pcm16) {
          var u = unb64(o.vox.pcm16), i16 = new Int16Array(u.buffer), d = new Float32Array(i16.length);
          for (var i = 0; i < i16.length; i++) d[i] = i16[i] / 32768;
          vox = { data: d, sr: o.vox.sr };
        }
        openRecord({ name: o.name || f.name.replace(/\.nave\.json$|\.json$/, ''), state: o.state, vox: vox });
        say('Abierto: ' + (o.name || f.name) + '. Pulsa GUARDAR para tenerlo también en la lista.');
      }).catch(function () { say('Ese archivo no es un proyecto de Nave.', true); });
      impF.value = '';
    });

    function fmtDate(t) { var d = new Date(t); return d.toLocaleDateString('es-ES') + ' ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); }
    function renderList() {
      Store.projects().then(function (ps) {
        list.innerHTML = '';
        ps = (ps || []).sort(function (a, b) { return b.date - a.date; });
        if (!ps.length) list.appendChild(el('div', 'pempty', 'Aún no hay proyectos guardados.'));
        ps.forEach(function (p) {
          var it = el('div', 'pitem2');
          var tx = el('div', 'ptxt');
          tx.appendChild(el('b', null, p.name));
          tx.appendChild(el('span', null, fmtDate(p.date) + ' · ' + (p.state.bpm || 150) + ' BPM' + (p.vox ? ' · con voz' : '')));
          it.appendChild(tx);
          var o = el('button', 'tbtn small', 'ABRIR');
          o.addEventListener('click', function () { openRecord(p); say('Abierto: ' + p.name); });
          var del = el('button', 'tbtn small', 'BORRAR'), armed = null;
          del.addEventListener('click', function () {
            if (!armed) { del.textContent = '¿SEGURO?'; del.classList.add('warn'); armed = setTimeout(function () { armed = null; del.textContent = 'BORRAR'; del.classList.remove('warn'); }, 2500); return; }
            Store.deleteProject(p.name).then(renderList);
          });
          it.appendChild(o); it.appendChild(del);
          list.appendChild(it);
        });
      }, function () { list.innerHTML = ''; list.appendChild(el('div', 'pempty', 'Este navegador no deja guardar proyectos aquí (ábrela desde GitHub Pages).')); });
    }

    /* ---------- exportar audio ---------- */
    var right = el('div', 'pcol');
    right.appendChild(el('div', 'mtitle', 'EXPORTAR AUDIO'));
    function field(label, ph, val) {
      var w = el('label', 'pfield'); w.appendChild(el('span', null, label));
      var i = el('input', 'pin'); i.placeholder = ph; i.value = val || '';
      w.appendChild(i); right.appendChild(w); return i;
    }
    var fTitle = field('Título', 'Nombre de la pista', ''), fArtist = field('Artista', 'Tu nombre de artista', ''), fGenre = field('Género', 'Hard Techno', 'Hard Techno');
    try { fArtist.value = localStorage.getItem('nave-artista') || ''; } catch (e) { /* nada */ }
    fArtist.addEventListener('change', function () { try { localStorage.setItem('nave-artista', fArtist.value); } catch (e) { /* nada */ } });

    function choice(label, opts, def) {
      var w = el('div', 'pfield'); w.appendChild(el('span', null, label));
      var g = el('div', 'pchoice'), cur = def, bs = [];
      opts.forEach(function (o) {
        var b = el('button', 'tbtn small', o[1]);
        b.addEventListener('click', function () { cur = o[0]; bs.forEach(function (x) { x.classList.toggle('on', x === b); }); upd(); });
        if (o[0] === def) b.classList.add('on');
        g.appendChild(b); bs.push(b);
      });
      w.appendChild(g); right.appendChild(w);
      return { get: function () { return cur; } };
    }
    var what = choice('Qué', [['song', 'CANCIÓN'], [16, 'PATRÓN ×16'], [32, 'PATRÓN ×32'], [64, 'PATRÓN ×64']], 'song');
    var fmt = choice('Formato', [['mp3', 'MP3 (para Mesa_dj)'], ['wav', 'WAV (máxima calidad)']], 'mp3');
    var est = el('div', 'pnote');
    right.appendChild(est);
    var go = el('button', 'tbtn on big', 'EXPORTAR');
    right.appendChild(go);
    var prog = el('div', 'pprog'), pbar = el('i');
    prog.appendChild(pbar); right.appendChild(prog);
    var pmsg = el('div', 'pmsg');
    right.appendChild(pmsg);
    var share = el('button', 'tbtn', 'COMPARTIR (Drive, WhatsApp…)');
    share.hidden = true;
    right.appendChild(share);
    right.appendChild(el('p', 'pnote', 'Para pincharla: en Mesa_dj abre BIBLIOTECA → + Importar y elige el MP3. Título, artista y género salen de las etiquetas, y el BPM lo analiza Mesa_dj (si sale la mitad, usa ×2).'));
    v.appendChild(right);

    function bars() { var w = what.get(); return w === 'song' ? app.songEndBlock() * app.BLOCK_BARS : w; }
    function upd() {
      var b = bars(), secs = b * 4 * 60 / app.clock.bpm, mb = fmt.get() === 'mp3' ? secs * 192 / 8 / 1024 : secs * 44100 * 4 / 1048576;
      est.textContent = b ? b + ' compases · ' + Math.floor(secs / 60) + ':' + ('0' + Math.round(secs % 60)).slice(-2) + ' · unos ' + Math.max(1, Math.round(mb)) + ' MB'
        : 'La canción está vacía: monta el arreglo en ARREGLO o exporta el patrón.';
    }

    var lastFile = null, busy = false;
    go.addEventListener('click', function () {
      if (busy) return;
      var w = what.get(), b = bars();
      if (!b) { pmsg.textContent = 'No hay nada que exportar todavía.'; return; }
      busy = true; go.disabled = true; share.hidden = true;
      if (app.clock.playing) app.togglePlay();
      var title = fTitle.value.trim() || name.value.trim() || 'Pista', bpm = app.clock.bpm;
      var tags = { title: title, artist: fArtist.value.trim(), genre: fGenre.value.trim() || 'Hard Techno', bpm: bpm, comment: bpm + ' BPM · hecho con Nave' };
      function setP(f, t) { pbar.style.width = Math.round(f * 100) + '%'; pmsg.textContent = t; }
      setP(0, 'Renderizando…');
      var t0 = Date.now();
      root.NaveRender.render(app, { song: w === 'song', bars: w === 'song' ? 0 : w, onProgress: function (f) { setP(f * 0.6, 'Renderizando… ' + Math.round(f * 100) + '%'); } })
        .then(function (buf) {
          setP(0.6, 'Codificando…');
          if (fmt.get() === 'wav') return root.NaveEncode.wav(buf, tags);
          return root.NaveEncode.mp3(buf, tags, 192, function (f) { setP(0.6 + f * 0.4, 'Codificando MP3… ' + Math.round(f * 100) + '%'); });
        })
        .then(function (blob) {
          var fname = safeName(title) + ' (' + bpm + ' BPM).' + fmt.get();
          lastFile = new File([blob], fname, { type: blob.type });
          download(blob, fname);
          setP(1, 'Listo: ' + fname + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB · ' + Math.round((Date.now() - t0) / 1000) + ' s. Está en Descargas.');
          share.hidden = !(navigator.canShare && navigator.canShare({ files: [lastFile] }));
        })
        .catch(function (e) { setP(0, 'No se pudo exportar: ' + (e && e.message ? e.message : e)); })
        .then(function () { busy = false; go.disabled = false; });
    });
    share.addEventListener('click', function () {
      if (lastFile && navigator.share) navigator.share({ files: [lastFile], title: lastFile.name }).catch(function () {});
    });

    return {
      el: v,
      shown: function () { renderList(); upd(); if (!fTitle.value) fTitle.value = name.value; },
      refresh: upd,
      record: record, open: openRecord
    };
  };
})(window);
