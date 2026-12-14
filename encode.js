/* Codificadores: WAV de 16 bits (con título, artista y género en un bloque INFO) y MP3 con etiqueta ID3
 * (la que lee la biblioteca de Mesa_dj). El MP3 usa lamejs (LGPL, ver lame.LICENSE). */
(function (root) {
  'use strict';

  function latin1(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); out.push(c < 256 ? c : 63); }
    return out;
  }
  function f2i(x) { x = Math.max(-1, Math.min(1, x)); return x < 0 ? x * 0x8000 : x * 0x7fff; }

  /* ---------- WAV ---------- */
  function wav(buf, tags) {
    var ch = Math.min(2, buf.numberOfChannels), len = buf.length, sr = buf.sampleRate;
    var info = [];
    [['INAM', tags.title], ['IART', tags.artist], ['IGNR', tags.genre], ['ICMT', tags.comment]].forEach(function (t) {
      if (!t[1]) return;
      var b = latin1(t[1]); b.push(0); if (b.length % 2) b.push(0);
      info.push({ id: t[0], b: b });
    });
    var infoLen = info.length ? 4 + info.reduce(function (a, t) { return a + 8 + t.b.length; }, 0) : 0;
    var dataLen = len * ch * 2, total = 44 + (infoLen ? 8 + infoLen : 0) + dataLen;
    var ab = new ArrayBuffer(total), v = new DataView(ab), p = 0;
    function str(s) { for (var i = 0; i < s.length; i++) v.setUint8(p++, s.charCodeAt(i)); }
    function u32(x) { v.setUint32(p, x, true); p += 4; }
    function u16(x) { v.setUint16(p, x, true); p += 2; }
    str('RIFF'); u32(total - 8); str('WAVE');
    str('fmt '); u32(16); u16(1); u16(ch); u32(sr); u32(sr * ch * 2); u16(ch * 2); u16(16);
    if (infoLen) {
      str('LIST'); u32(infoLen); str('INFO');
      info.forEach(function (t) { str(t.id); u32(t.b.length); t.b.forEach(function (x) { v.setUint8(p++, x); }); });
    }
    str('data'); u32(dataLen);
    var chans = [];
    for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) for (c = 0; c < ch; c++) { v.setInt16(p, f2i(chans[c][i]), true); p += 2; }
    return new Blob([ab], { type: 'audio/wav' });
  }

  /* ---------- ID3v2.3 ---------- */
  function id3(tags) {
    var frames = [];
    [['TIT2', tags.title], ['TPE1', tags.artist], ['TCON', tags.genre], ['TBPM', tags.bpm ? String(Math.round(tags.bpm)) : ''],
      ['TSSE', 'Nave']].forEach(function (t) {
      if (!t[1]) return;
      var body = [0].concat(latin1(t[1]));           // 0 = ISO-8859-1 (vale para tildes y eñes)
      var f = latin1(t[0]).concat([(body.length >>> 24) & 255, (body.length >>> 16) & 255, (body.length >>> 8) & 255, body.length & 255, 0, 0], body);
      frames = frames.concat(f);
    });
    var n = frames.length;
    var head = [73, 68, 51, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127];
    return new Uint8Array(head.concat(frames));
  }

  /* ---------- MP3 (por trozos, sin bloquear la pantalla) ---------- */
  function mp3(buf, tags, kbps, onProgress) {
    return new Promise(function (resolve, reject) {
      if (!root.lamejs) return reject(new Error('Falta el codificador MP3'));
      var ch = buf.numberOfChannels > 1 ? 2 : 1, sr = buf.sampleRate, len = buf.length;
      var enc = new root.lamejs.Mp3Encoder(ch, sr, kbps || 192);
      var L = buf.getChannelData(0), R = ch > 1 ? buf.getChannelData(1) : null;
      var parts = [id3(tags)], pos = 0, BLOCK = 1152 * 40;
      var l16 = new Int16Array(BLOCK), r16 = new Int16Array(BLOCK);
      function step() {
        try {
          var t0 = Date.now();
          while (pos < len && Date.now() - t0 < 40) {
            var n = Math.min(BLOCK, len - pos);
            for (var i = 0; i < n; i++) { l16[i] = f2i(L[pos + i]); if (R) r16[i] = f2i(R[pos + i]); }
            var out = R ? enc.encodeBuffer(l16.subarray(0, n), r16.subarray(0, n)) : enc.encodeBuffer(l16.subarray(0, n));
            if (out.length) parts.push(new Uint8Array(out));
            pos += n;
          }
          if (onProgress) onProgress(pos / len);
          if (pos < len) return setTimeout(step, 0);
          var last = enc.flush();
          if (last.length) parts.push(new Uint8Array(last));
          resolve(new Blob(parts, { type: 'audio/mpeg' }));
        } catch (e) { reject(e); }
      }
      step();
    });
  }

  root.NaveEncode = { wav: wav, mp3: mp3, id3: id3 };
})(window);
