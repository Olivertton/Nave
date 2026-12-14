/* ESCUELA: lecciones guiadas. Cada paso explica qué hacer, resalta el control y comprueba solo que lo
 * has hecho (mirando el estado real de la app). Antes de empezar se guarda tu trabajo como proyecto. */
(function (root) {
  'use strict';
  var KEY = 'nave-escuela';

  root.NaveSchoolUI = function (app) {
    var el = app.el, st = app.st, K = root.Kick.map, S = root.Synth;

    /* ---------- localizar controles en pantalla ---------- */
    function q(sel) { return document.querySelector(sel); }
    function qa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
    function pad(id, i) { var r = qa('.seq .track')[app.TRACKS.indexOf(id)]; return r ? r.querySelectorAll('.step')[i] : null; }
    function pads(id, list) { return list.map(function (i) { return pad(id, i); }); }
    function tname(id) { var r = qa('.seq .track')[app.TRACKS.indexOf(id)]; return r ? r.querySelector('.tname') : null; }
    function knob(scope, label) {
      return qa(scope + ' .knob').filter(function (k) {
        var l = k.querySelector('.klabel'); return l && l.textContent === label && k.offsetParent;
      })[0];
    }
    function modKnob(cls, label) { return knob('.mod.' + cls + ':not([hidden])', label); }
    function stripKnob(name, label) {
      var s = qa('.strip').filter(function (x) { var n = x.querySelector('.sname'); return n && n.textContent === name; })[0];
      return s ? qa('.strip').indexOf(s) >= 0 && Array.prototype.slice.call(s.querySelectorAll('.knob')).filter(function (k) { return k.querySelector('.klabel').textContent === label; })[0] : null;
    }
    function btn(text) { return qa('button').filter(function (b) { return b.textContent === text && b.offsetParent; })[0]; }
    function count(a) { return a.filter(function (x) { return x > 0; }).length; }
    function onAt(a, list) { return list.every(function (i) { return a[i] > 0; }); }
    function P(id) { return app.cp().pat[id]; }
    function noteOf(f) { return (Math.round(69 + 12 * Math.log2(f / 440)) % 12 + 12) % 12; }

    /* ---------- estado de partida de cada lección ---------- */
    function base(preset, keep) {
      if (app.clock.playing) app.togglePlay();
      app.deserialize({ bpm: 150, patterns: [], song: { mode: 'pattern', blocks: [] }, vox: app.vox.p });
      app.applyPreset(preset);
      var pt = app.cp();
      app.TRACKS.forEach(function (id) { if (keep && keep.indexOf(id) < 0) pt.pat[id] = pt.pat[id].map(function () { return 0; }); });
      app.refresh(); app.select('kick'); app.save();
    }

    var LESSONS = [
      {
        id: 'kick', title: '1 · Tu primer kick hard', desc: 'Del bombo limpio al bombo distorsionado con rumble y sidechain: la base de todo.',
        setup: function () { base(3, []); },
        steps: [
          { text: 'Pon el bombo en los 4 tiempos: toca el primer cuadro de cada grupo de 4 en la fila KICK.', target: function () { return pads('kick', [0, 4, 8, 12]); },
            check: function () { return onAt(P('kick'), [0, 4, 8, 12]); } },
          { text: 'Dale a ▶ para oírlo. Es un bombo "limpio": sin distorsión ni rumble.', target: function () { return [q('.play .b')]; },
            check: function () { return app.clock.playing; } },
          { text: 'Sube DRIVE del KICK por encima del 60%. Escucha cómo se aplana, engorda y suena más fuerte.', target: function () { return [modKnob('kick', 'DRIVE')]; },
            check: function () { return app.kick.p.drive > 0.6; } },
          { text: 'Baja TONE hasta menos de 3,5 kHz: la distorsión pierde aspereza y queda más redonda.', target: function () { return [modKnob('kick', 'TONE')]; },
            check: function () { return K.tone(app.kick.p.tone) < 3500; } },
          { text: 'Alarga DECAY por encima de 300 ms: ese "boom" largo es el del hard techno actual.', target: function () { return [modKnob('kick', 'DECAY')]; },
            check: function () { return K.decay(app.kick.p.decay) > 0.3; } },
          { text: 'Ahora el RUMBLE: sube su LEVEL por encima del 50%. Es el retumbe grave entre bombos.', target: function () { return [modKnob('rumble', 'LEVEL')]; },
            check: function () { return app.rumble.p.level > 0.5; } },
          { text: 'Sube DRIVE del RUMBLE por encima del 40% para que ruja.', target: function () { return [modKnob('rumble', 'DRIVE')]; },
            check: function () { return app.rumble.p.drive > 0.4; } },
          { text: 'El sidechain: baja DUCK del rumble a menos del 20% (oye cómo tapa al bombo) y vuelve a subirlo por encima del 90%. Mira el visor.',
            target: function () { return [modKnob('rumble', 'DUCK')]; },
            check: function (s) { if (app.rumble.p.duck < 0.2) s.low = true; return s.low && app.rumble.p.duck > 0.9; } },
          { text: '¡Hecho! Esta es la base de cualquier tema de hard techno. Si te gusta, guárdala en PROYECTO.', info: true }
        ]
      },
      {
        id: 'groove', title: '2 · El groove', desc: 'Open hat a contratiempo, clap en 2 y 4, ride y percusión: el ritmo que empuja.',
        setup: function () { base(0, ['kick']); },
        steps: [
          { text: 'Dale a ▶ (si no suena ya). Solo hay bombo y rumble.', target: function () { return [q('.play .b')]; }, check: function () { return app.clock.playing; } },
          { text: 'OPEN HAT a contratiempo: el 3er cuadro de cada grupo (entre bombo y bombo).', target: function () { return pads('oh', [2, 6, 10, 14]); },
            check: function () { return onAt(P('oh'), [2, 6, 10, 14]); } },
          { text: 'El CLAP en el 2 y el 4: primer cuadro del 2º y del 4º grupo.', target: function () { return pads('clap', [4, 12]); },
            check: function () { return onAt(P('clap'), [4, 12]); } },
          { text: 'RIDE suave a contratiempo: toca dos veces cada cuadro para dejarlo suave (color apagado).', target: function () { return pads('ride', [2, 6, 10, 14]); },
            check: function () { return [2, 6, 10, 14].every(function (i) { return P('ride')[i] > 0 && P('ride')[i] < 1; }); } },
          { text: 'PERC: pon al menos 3 golpes fuera de los tiempos del bombo, donde te guste. Es lo que da personalidad.', target: function () { return [tname('perc')]; },
            check: function () { var a = P('perc'); return count(a) >= 3 && [0, 4, 8, 12].every(function (i) { return !a[i]; }); } },
          { text: 'Sube un poco el SWING (5–15 %) y escucha cómo rebota. Mucho más suena a house: en hard techno, poco.', target: function () { return [knob('.top', 'SWING')]; },
            check: function () { return st.swing >= 0.05 && st.swing <= 0.2; } },
          { text: '¡Groove montado! Prueba a quitar y poner cada pista con su ON/OFF: así se construye un tema.', info: true }
        ]
      },
      {
        id: 'acid', title: '3 · Línea ácida', desc: 'Notas, slides, acentos y el gesto del filtro: el acid que corta la pista.',
        setup: function () { base(1, ['kick', 'oh', 'clap', 'ride']); app.synth.set('reso', 0.3); app.synth.set('cutoff', 0.45); app.refresh(); },
        steps: [
          { text: 'Toca SYNTH (a la izquierda) para ver sus controles y las NOTAS.', target: function () { return [tname('synth')]; }, check: function () { return st.sel === 'synth'; } },
          { text: 'En NOTAS pon al menos 6 notas, usando la fila de abajo (la tónica) y alguna otra. Dale a ▶ si no suena.',
            target: function () { return [q('.mod.roll:not([hidden]) .rgrid')]; },
            check: function () { var p = app.cp(), on = []; P('synth').forEach(function (v, i) { if (v) on.push(p.notes[i]); }); return on.length >= 6 && on.indexOf(0) >= 0 && on.some(function (n) { return n; }); } },
          { text: 'Pon 2 SLIDE debajo de notas que vayan seguidas de otra distinta: oirás el "uiuu".', target: function () { return [q('.mod.roll:not([hidden]) .rslide')]; },
            check: function () { return app.cp().slides.filter(Boolean).length >= 2; } },
          { text: 'Sube RESO por encima del 60 %: el filtro empieza a "silbar".', target: function () { return [modKnob('synth', 'RESO')]; },
            check: function () { return app.synth.p.reso > 0.6; } },
          { text: 'El gesto del acid: con la música sonando, lleva CUTOFF abajo del todo (<25 %) y súbelo despacio por encima del 60 %.', target: function () { return [modKnob('synth', 'CUTOFF')]; },
            check: function (s) { if (app.synth.p.cutoff < 0.25) s.low = true; return s.low && app.synth.p.cutoff > 0.6 && app.clock.playing; } },
          { text: 'Acentos: en la fila SYNTH de arriba, deja algunos pasos suaves (otro toque). Los fuertes abren más el filtro.', target: function () { return [tname('synth')]; },
            check: function () { var a = P('synth'); return a.some(function (v) { return v >= 1; }) && a.some(function (v) { return v > 0 && v < 1; }); } },
          { text: 'Pon KEY en la misma nota que el bombo (la ves en TUNE del kick, p. ej. "52 Hz · G#"). Así todo cuadra.', target: function () { return [knob('.mod.roll:not([hidden])', 'KEY')]; },
            check: function () { return Math.round(app.synth.p.key) === noteOf(K.tune(app.kick.p.tune)); } },
          { text: '¡Tienes una línea ácida! Juega con ENV, DECAY y DRIVE: es el sonido que más cambia con pequeños gestos.', info: true }
        ]
      },
      {
        id: 'schranz', title: '4 · Loop schranz', desc: 'Más rápido, bombo seco, hats a semicorcheas y un loop de percusión que no para.',
        setup: function () { base(2, ['kick', 'clap', 'ride']); app.setBpm(150); app.kick.set('decay', 0.45); app.drums.set('perc', 'drive', 0.4); app.drums.set('perc', 'decay', 0.45); app.refresh(); },
        steps: [
          { text: 'El schranz va más rápido: sube el tempo a 160 BPM o más.', target: function () { return [q('.bval')]; }, check: function () { return app.clock.bpm >= 160; } },
          { text: 'Dale a ▶. Ahora el bombo es demasiado largo para este tempo: baja DECAY del KICK por debajo de 220 ms.', target: function () { return [modKnob('kick', 'DECAY')]; },
            check: function () { return K.decay(app.kick.p.decay) < 0.22; } },
          { text: 'HAT a semicorcheas: rellena los 16 pasos, alternando fuertes y suaves.', target: function () { return [tname('ch')]; },
            check: function () { var a = P('ch'); return count(a) === 16 && a.some(function (v) { return v < 1; }); } },
          { text: 'El alma del schranz es el loop de PERC: pon al menos 8 golpes.', target: function () { return [tname('perc')]; },
            check: function () { return count(P('perc')) >= 8; } },
          { text: 'Toca PERC y súbele el DRIVE por encima del 70 % y baja su DECAY por debajo del 25 %: metálica y seca.', target: function () { return [tname('perc'), modKnob('drum', 'DRIVE')]; },
            check: function () { return app.drums.p.perc.drive > 0.7 && app.drums.p.perc.decay < 0.25; } },
          { text: '¡Loop schranz! Prueba a cambiar TUNE de la PERC con la música en marcha: cada nota cambia todo el carácter.', info: true }
        ]
      },
      {
        id: 'mix', title: '5 · Mezclar', desc: 'Quitar graves donde sobran, reverb, sidechain y volumen final.',
        setup: function () { base(1); },
        steps: [
          { text: 'Dale a ▶ y abre el MIXER (arriba).', target: function () { return [btn('MIXER')]; }, check: function () { return st.view === 'mix'; } },
          { text: 'Regla de oro: los graves son del kick y el rumble. Baja LOW del HAT a −6 dB o menos.', target: function () { return [stripKnob('HAT', 'LOW')]; },
            check: function () { return app.mix.ch.ch.p.lo <= -0.5; } },
          { text: 'Lo mismo con el SYNTH: LOW a −6 dB o menos, para que no choque con el rumble.', target: function () { return [stripKnob('SYNTH', 'LOW')]; },
            check: function () { return app.mix.ch.synth.p.lo <= -0.5; } },
          { text: 'Espacio: manda el CLAP a la reverb con REV por encima del 30 %.', target: function () { return [stripKnob('CLAP', 'REV')]; },
            check: function () { return app.mix.ch.clap.p.rev > 0.3; } },
          { text: 'Sidechain al SYNTH: sube su DUCK por encima del 40 %. Se aparta en cada bombo y la mezcla "respira".', target: function () { return [stripKnob('SYNTH', 'DUCK')]; },
            check: function () { return app.mix.ch.synth.p.duck > 0.4; } },
          { text: 'Volumen final: sube LOUD del MASTER al 50–70 % y mira el vúmetro. Más es más fuerte, pero si te pasas el bombo pierde pegada.', target: function () { return [stripKnob('MASTER', 'LOUD')]; },
            check: function () { return app.mix.fx.loud >= 0.5 && app.mix.fx.loud <= 0.72; } },
          { text: '¡Mezcla hecha! Compara encendiendo y apagando cada tira: las diferencias pequeñas se notan mucho en un club.', info: true }
        ]
      },
      {
        id: 'song', title: '6 · De loop a canción', desc: 'Variaciones con patrones y un arreglo en frases de 32 compases.',
        setup: function () { base(0); },
        steps: [
          { text: 'Crea una variación: pulsa DUPLICAR (copia el patrón A en el B y te lleva a él).', target: function () { return [btn('DUPLICAR')]; },
            check: function () { return st.cur === 1 && st.patterns[1].pat.kick.some(function (v) { return v > 0; }); } },
          { text: 'En el patrón B añade algo nuevo: más PERC, notas de SYNTH, otro HAT… (lo que quieras).', target: function () { return [q('.seq')]; },
            check: function () { return JSON.stringify(st.patterns[1].pat) !== JSON.stringify(st.patterns[0].pat); } },
          { text: 'Abre ARREGLO (arriba).', target: function () { return [btn('ARREGLO')]; }, check: function () { return st.view === 'song'; } },
          { text: 'Pulsa PLANTILLA: rellena una estructura típica (intro, subida, drop, break, drop, salida).', target: function () { return [btn('PLANTILLA')]; },
            check: function () { return app.songEndBlock() > 0; } },
          { text: 'Escucha la subida y el drop: toca el compás 33 en la fila de arriba (empieza a sonar en modo CANCIÓN).', target: function () { return [qa('.shead')[4]]; },
            check: function () { return st.song.mode === 'song' && app.clock.playing; } },
          { text: 'Cambia algo del arreglo: apaga o enciende una pista en algún bloque, o cambia un FILTRO.', target: function () { return [q('.sgrid')]; },
            check: function (s) { var j = JSON.stringify(st.song.blocks); if (!s.first) s.first = j; return j !== s.first; } },
          { text: '¡Tienes una canción! Las frases van de 32 en 32 compases, igual que contarás al pinchar. Expórtala en PROYECTO para llevarla a Mesa_dj.', info: true }
        ]
      },
      {
        id: 'vox', title: '7 · Voces', desc: 'Graba o sube tu voz, quédate con una palabra, trocéala y oscurécela.',
        setup: function () { base(0, ['kick', 'oh', 'clap']); },
        steps: [
          { text: 'Toca VOX (a la izquierda).', target: function () { return [tname('vox')]; }, check: function () { return st.sel === 'vox'; } },
          { text: 'Graba una frase corta con ● GRABAR (y otra vez para parar) o usa SUBIR con un audio tuyo.', target: function () { return [btn('● GRABAR'), btn('SUBIR')]; },
            check: function () { return !!app.vox.raw; } },
          { text: 'Arrastra las asas blancas de la onda para quedarte con una o dos palabras (menos de la mitad del audio).', target: function () { return [q('.vwave')]; },
            check: function () { return Math.abs(app.vox.p.end - app.vox.p.start) < 0.5; } },
          { text: 'Coloca chops en al menos 4 pasos con la rejilla de abajo. Dale a ▶ para oírlo.', target: function () { return [q('.mod.voxed .rgrid')]; },
            check: function () { return count(P('vox')) >= 4; } },
          { text: 'La voz oscura del hard techno: baja PITCH entre −3 y −7 semitonos.', target: function () { return [modKnob('vox', 'PITCH')]; },
            check: function () { var p = Math.round(app.vox.p.pitch); return p <= -3 && p >= -7; } },
          { text: 'Cortes secos: prueba REVERSE o baja GATE a 1–2 pasos.', target: function () { return [btn('REVERSE'), modKnob('vox', 'GATE')]; },
            check: function () { var g = root.Vox.map.gate(app.vox.p.gate); return app.vox.p.reverse || (g >= 1 && g <= 2); } },
          { text: '¡Voz lista! En el MIXER, la tira VOX tiene reverb y delay: un poco de delay a 3/16 queda muy bien en voces.', info: true }
        ]
      }
    ];

    var done = {};
    try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { done = {}; }

    /* ---------- lista de lecciones (vista completa) ---------- */
    var v = el('section', 'schoolv');
    v.hidden = true;
    v.appendChild(el('div', 'mtitle', 'ESCUELA'));
    v.appendChild(el('p', 'pnote', 'Lecciones cortas con la app de verdad: te digo qué tocar, lo resalto en amarillo y paso solo al siguiente paso cuando lo has hecho. Al empezar una lección se guarda lo que tenías como proyecto "Antes de la escuela" (lo recuperas en PROYECTO).'));
    var list = el('div', 'llist');
    v.appendChild(list);
    function renderList() {
      list.innerHTML = '';
      LESSONS.forEach(function (L, i) {
        var b = el('button', 'lesson' + (done[L.id] ? ' done' : ''));
        b.appendChild(el('b', null, (done[L.id] ? '✓ ' : '') + L.title));
        b.appendChild(el('span', null, L.desc));
        b.addEventListener('click', function () { start(i); });
        list.appendChild(b);
      });
    }
    renderList();

    /* ---------- banner de la lección en curso ---------- */
    var banner = el('div', 'teachbar');
    banner.hidden = true;
    var bTitle = el('div', 'ttitle'), bText = el('div', 'ttext'), bDots = el('div', 'tdots');
    var bOk = el('span', 'tok', '');
    var prev = el('button', 'tbtn small', '◀'), next = el('button', 'tbtn small', 'SIGUIENTE ▶'), quit = el('button', 'tbtn small', 'SALIR');
    var left = el('div', 'tleft');
    left.appendChild(bTitle); left.appendChild(bText);
    var right = el('div', 'tright');
    right.appendChild(bDots); right.appendChild(bOk);
    var nav = el('div', 'tnav');
    nav.appendChild(prev); nav.appendChild(next); nav.appendChild(quit);
    right.appendChild(nav);
    banner.appendChild(left); banner.appendChild(right);

    var cur = null, si = 0, stepState = {}, lit = [], passed = false, advT = null;

    function start(i) {
      var rec = { name: 'Antes de la escuela', date: Date.now(), state: app.serialize(), vox: app.vox.raw ? { data: app.vox.raw.data, sr: app.vox.raw.sr } : null };
      root.NaveStore.saveProject(rec).catch(function () {});
      cur = LESSONS[i];
      cur.setup();
      app.showView('seq');
      banner.hidden = false;
      go(0);
    }
    function stop() {
      unlight(); cur = null; banner.hidden = true; clearTimeout(advT);
      app.help('idle');
    }
    function unlight() { lit.forEach(function (e) { if (e) e.classList.remove('teach'); }); lit = []; }
    function go(n) {
      clearTimeout(advT);
      si = Math.max(0, Math.min(cur.steps.length - 1, n));
      stepState = {}; passed = false;
      var s = cur.steps[si];
      bTitle.textContent = cur.title + ' · paso ' + (si + 1) + ' de ' + cur.steps.length;
      bText.textContent = s.text;
      bOk.textContent = '';
      bDots.innerHTML = '';
      cur.steps.forEach(function (_, j) { bDots.appendChild(el('i', j < si ? 'd' : j === si ? 'c' : '')); });
      prev.disabled = si === 0;
      next.textContent = si === cur.steps.length - 1 ? 'TERMINAR ✓' : (s.info ? 'SIGUIENTE ▶' : 'SALTAR ▶');
      if (s.info && si === cur.steps.length - 1) { done[cur.id] = true; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* nada */ } renderList(); }
      light();
    }
    function light() {
      unlight();
      var s = cur && cur.steps[si];
      if (!s || !s.target) return;
      lit = (s.target() || []).filter(Boolean);
      lit.forEach(function (e) { e.classList.add('teach'); });
    }
    prev.addEventListener('click', function () { if (cur) go(si - 1); });
    next.addEventListener('click', function () {
      if (!cur) return;
      if (si === cur.steps.length - 1) { stop(); app.showView('school'); return; }
      go(si + 1);
    });
    quit.addEventListener('click', function () { stop(); });

    // comprueba el paso unas 4 veces por segundo; vuelve a resaltar por si la vista ha cambiado
    var tick = 0;
    app.onFrame(function () {
      if (!cur || ++tick % 15) return;
      var s = cur.steps[si];
      if (!lit.length || lit.some(function (e) { return !e.offsetParent; })) light();
      if (s.info || passed) return;
      var ok = false;
      try { ok = s.check(stepState); } catch (e) { ok = false; }
      if (ok) {
        passed = true;
        bOk.textContent = '✓ ¡Hecho!';
        unlight();
        advT = setTimeout(function () { if (cur) go(si + 1); }, 1300);
      }
    });

    return {
      el: v, banner: banner,
      shown: function () { renderList(); if (cur) stop(); },
      lessons: LESSONS, start: start, stop: stop
    };
  };
})(window);
