/* ZERO PROTOCOL · pure logic layer (browser + Node) */
(function (global) {
  'use strict';

  var ZP = global.ZP = global.ZP || {};

  ZP.VERSION = '2.0.0';
  ZP.TOTAL_LEVELS = 1000;
  ZP.CHAPTER_COUNT = 20;
  ZP.CHAPTER_SIZE = 50;
  ZP.STATE_VERSION = 2;
  ZP.LEGACY_FINAL_FROM = 101;
  ZP.LEGACY_FINAL_TO = 108;
  ZP.LEGACY_FINAL_SHIFT = 892;
  ZP.TOTAL_STARS = ZP.TOTAL_LEVELS * 3;
  ZP.STORAGE_KEY = 'zero-protocol.save.v1';

  /* ------------------------------------------------------------------ *
   * basics
   * ------------------------------------------------------------------ */
  function pad(n, width) {
    var s = String(n);
    while (s.length < width) s = '0' + s;
    return s;
  }

  function norm(value) {
    return String(value == null ? '' : value).trim().toUpperCase().replace(/\s+/g, ' ');
  }

  function normLoose(value) {
    return norm(value).replace(/[\s_\-]+/g, '');
  }

  ZP.pad = pad;
  ZP.norm = norm;
  ZP.normLoose = normLoose;

  ZP.formatDuration = function (seconds) {
    var s = Math.max(0, Math.round(Number(seconds) || 0));
    var m = Math.floor(s / 60);
    return pad(m, 2) + ':' + pad(s % 60, 2);
  };

  /* ------------------------------------------------------------------ *
   * answers & access keys
   * ------------------------------------------------------------------ */
  ZP.checkAnswer = function (level, value) {
    if (!level) return false;
    var raw = String(value == null ? '' : value).trim();
    if (!raw) return false;
    var candidates = [level.answer].concat(level.accept || []);
    var rawLoose = normLoose(raw);
    var rawNorm = norm(raw);
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      if (c == null) continue;
      var cs = String(c);
      if (raw === cs || rawNorm === norm(cs) || rawLoose === normLoose(cs)) return true;
    }
    return false;
  };

  ZP.levelKey = function (n) {
    n = Number(n) || 0;
    if (n <= 0) return 'ROOT-0000';
    var text = 'zero-protocol:gate:' + n + ':v1';
    var h = 2166136261 >>> 0;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var hex = (h >>> 0).toString(16).toUpperCase();
    while (hex.length < 4) hex = '0' + hex;
    return 'ZP-' + pad(n, 3) + '-' + hex.slice(-4);
  };

  /* ------------------------------------------------------------------ *
   * save state
   * ------------------------------------------------------------------ */
  ZP.defaultState = function () {
    return {
      version: 2,
      cleared: {},
      gates: {},
      sound: true,
      startedAt: Date.now(),
      lastPlayed: 0
    };
  };

  ZP.normalizeState = function (raw) {
    var out = ZP.defaultState();
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.sound === 'boolean') out.sound = raw.sound;
    if (isFinite(raw.startedAt) && Number(raw.startedAt) > 0) out.startedAt = Number(raw.startedAt);
    var legacy = raw.version !== ZP.STATE_VERSION;
    function migrateId(id) {
      if (legacy && id >= ZP.LEGACY_FINAL_FROM && id <= ZP.LEGACY_FINAL_TO) return id + ZP.LEGACY_FINAL_SHIFT;
      return id;
    }
    if (isFinite(raw.lastPlayed) && Number(raw.lastPlayed) > 0) {
      var lp = Math.floor(Number(raw.lastPlayed));
      if (legacy && lp > 108) lp = 0;
      out.lastPlayed = lp > 0 ? Math.min(ZP.TOTAL_LEVELS, migrateId(lp)) : 0;
    }

    if (raw.cleared && typeof raw.cleared === 'object') {
      Object.keys(raw.cleared).forEach(function (key) {
        var srcId = Number(key);
        if (!isFinite(srcId) || Math.floor(srcId) !== srcId) return;
        if (legacy && srcId > 108) return;
        var id = migrateId(srcId);
        if (id < 1 || id > ZP.TOTAL_LEVELS) return;
        var r = raw.cleared[key];
        if (!r || typeof r !== 'object') return;
        var stars = Math.floor(Number(r.stars));
        if (!isFinite(stars)) stars = 1;
        stars = Math.max(1, Math.min(3, stars));
        var bestTime = Number(r.bestTime);
        if (!isFinite(bestTime) || bestTime <= 0) bestTime = null;
        var attempts = Math.floor(Number(r.attempts));
        if (!isFinite(attempts) || attempts < 1) attempts = 1;
        var prev = out.cleared[id];
        if (!prev) {
          out.cleared[id] = { stars: stars, bestTime: bestTime, attempts: attempts };
        } else {
          out.cleared[id] = {
            stars: Math.max(prev.stars, stars),
            bestTime: prev.bestTime && bestTime ? Math.min(prev.bestTime, bestTime) : (prev.bestTime || bestTime),
            attempts: prev.attempts + attempts
          };
        }
      });
    }

    if (raw.gates && typeof raw.gates === 'object') {
      for (var g = 1; g <= ZP.TOTAL_LEVELS; g++) {
        if (legacy && g > 100) continue;
        if (raw.gates[g] === true || raw.gates[String(g)] === true) out.gates[g] = true;
      }
    }
    out.version = ZP.STATE_VERSION;
    return out;
  };

  ZP.loadState = function (storage) {
    try {
      if (!storage) return ZP.defaultState();
      var raw = storage.getItem(ZP.STORAGE_KEY);
      if (!raw) return ZP.defaultState();
      return ZP.normalizeState(JSON.parse(raw));
    } catch (err) {
      return ZP.defaultState();
    }
  };

  ZP.saveState = function (state, storage) {
    try {
      if (!storage) return false;
      storage.setItem(ZP.STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  };

  ZP.isCleared = function (state, id) {
    return !!(state && state.cleared && state.cleared[id]);
  };

  ZP.highestCleared = function (state) {
    var max = 0;
    for (var i = 1; i <= ZP.TOTAL_LEVELS; i++) {
      if (ZP.isCleared(state, i)) max = i;
    }
    return max;
  };

  ZP.clearedCount = function (state) {
    var n = 0;
    for (var i = 1; i <= ZP.TOTAL_LEVELS; i++) if (ZP.isCleared(state, i)) n++;
    return n;
  };

  ZP.totalStars = function (state) {
    var n = 0;
    for (var i = 1; i <= ZP.TOTAL_LEVELS; i++) {
      if (ZP.isCleared(state, i)) n += state.cleared[i].stars || 0;
    }
    return n;
  };

  ZP.isUnlocked = function (state, id) {
    if (id === 1) return true;
    if (ZP.isCleared(state, id)) return true;
    return ZP.isCleared(state, id - 1);
  };

  ZP.gateRequired = function (state, id) {
    if (ZP.isCleared(state, id)) return false;
    return !(state && state.gates && state.gates[id] === true);
  };

  ZP.nodeState = function (state, id) {
    if (ZP.isCleared(state, id)) return 'cleared';
    if (!ZP.isUnlocked(state, id)) return 'locked';
    if (ZP.gateRequired(state, id)) return 'gate';
    return 'open';
  };

  ZP.expectedGateKey = function (id) {
    return ZP.levelKey(id - 1);
  };

  ZP.completeGate = function (state, id, key) {
    if (normLoose(key) !== normLoose(ZP.expectedGateKey(id))) return false;
    state.gates[id] = true;
    return true;
  };

  ZP.starsFor = function (errors, hints) {
    if (errors === 0 && hints === 0) return 3;
    if (errors <= 2 && hints <= 1) return 2;
    return 1;
  };

  ZP.recordClear = function (state, id, result) {
    var prev = state.cleared[id];
    var stars = Math.max(1, Math.min(3, Math.floor(Number(result.stars) || 1)));
    var bestTime = Number(result.time) > 0 ? Math.round(Number(result.time)) : null;
    var entry = prev
      ? {
          stars: Math.max(prev.stars || 0, stars),
          bestTime: prev.bestTime && bestTime ? Math.min(prev.bestTime, bestTime) : (prev.bestTime || bestTime),
          attempts: (prev.attempts || 1) + 1
        }
      : { stars: stars, bestTime: bestTime, attempts: 1 };
    state.cleared[id] = entry;
    state.lastPlayed = id;
    if (entry.stars === 3) state.gates[id] = true;
    return {
      stars: entry.stars,
      newBest: !prev || stars > (prev.stars || 0),
      firstClear: !prev,
      entry: entry
    };
  };

  /* ------------------------------------------------------------------ *
   * text ciphers & encodings
   * ------------------------------------------------------------------ */
  function shiftAlpha(ch, delta) {
    var code = ch.charCodeAt(0);
    var base;
    if (code >= 65 && code <= 90) base = 65;
    else if (code >= 97 && code <= 122) base = 97;
    else return ch;
    var idx = code - base;
    idx = ((idx + delta) % 26 + 26) % 26;
    return String.fromCharCode(base + idx);
  }

  ZP.caesar = function (text, shift) {
    var s = String(text == null ? '' : text);
    var out = '';
    for (var i = 0; i < s.length; i++) out += shiftAlpha(s[i], shift);
    return out;
  };

  ZP.atbash = function (text) {
    var s = String(text == null ? '' : text);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 65 && c <= 90) out += String.fromCharCode(90 - (c - 65));
      else if (c >= 97 && c <= 122) out += String.fromCharCode(122 - (c - 97));
      else out += s[i];
    }
    return out;
  };

  var AFFINE_A = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25];
  ZP.AFFINE_A = AFFINE_A;
  function modInv26(a) {
    for (var i = 1; i < 26; i++) if ((a * i) % 26 === 1) return i;
    throw new Error('a 必须与 26 互质');
  }
  ZP.affine = function (text, a, b) {
    a = Number(a); b = ((Number(b) % 26) + 26) % 26;
    if (AFFINE_A.indexOf(a) === -1) throw new Error('仿射密码的 a 必须与 26 互质');
    var s = String(text == null ? '' : text), out = '';
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i), base = null;
      if (code >= 65 && code <= 90) base = 65;
      else if (code >= 97 && code <= 122) base = 97;
      if (base === null) { out += s[i]; continue; }
      var x = code - base;
      out += String.fromCharCode(base + ((a * x + b) % 26));
    }
    return out;
  };
  ZP.affineDecode = function (text, a, b) {
    a = Number(a); b = ((Number(b) % 26) + 26) % 26;
    var inv = modInv26(a);
    var s = String(text == null ? '' : text), out = '';
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i), base = null;
      if (code >= 65 && code <= 90) base = 65;
      else if (code >= 97 && code <= 122) base = 97;
      if (base === null) { out += s[i]; continue; }
      var y = code - base;
      out += String.fromCharCode(base + ((((y - b + 26) % 26) * inv) % 26));
    }
    return out;
  };

  var KB_ROWS = ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./'];
  ZP.keyboardShift = function (text, steps) {
    var s = String(text == null ? '' : text);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      var low = ch.toLowerCase();
      var upper = ch !== low;
      var moved = null;
      for (var r = 0; r < KB_ROWS.length && moved === null; r++) {
        var row = KB_ROWS[r];
        var pos = row.indexOf(low);
        if (pos !== -1) {
          var len = row.length;
          var np = ((pos + steps) % len + len) % len;
          moved = row[np];
          if (upper) moved = moved.toUpperCase();
        }
      }
      out += moved === null ? ch : moved;
    }
    return out;
  };

  ZP.railEncode = function (text, rails) {
    var s = String(text == null ? '' : text).replace(/[^A-Za-z]/g, '').toUpperCase();
    rails = Math.max(2, Math.floor(rails));
    if (rails >= s.length) return s;
    var rows = [];
    for (var r = 0; r < rails; r++) rows.push('');
    var rail = 0, dir = 1;
    for (var i = 0; i < s.length; i++) {
      rows[rail] += s[i];
      if (rail === 0) dir = 1;
      else if (rail === rails - 1) dir = -1;
      rail += dir;
    }
    return rows.join('');
  };

  ZP.railDecode = function (text, rails) {
    var s = String(text == null ? '' : text).replace(/[^A-Za-z]/g, '').toUpperCase();
    rails = Math.max(2, Math.floor(rails));
    if (rails >= s.length) return s;
    var pattern = [];
    var rail = 0, dir = 1;
    for (var i = 0; i < s.length; i++) {
      pattern.push(rail);
      if (rail === 0) dir = 1;
      else if (rail === rails - 1) dir = -1;
      rail += dir;
    }
    var counts = [];
    for (var r = 0; r < rails; r++) counts.push(0);
    for (var p = 0; p < pattern.length; p++) counts[pattern[p]]++;
    var rows = [];
    var offset = 0;
    for (var k = 0; k < rails; k++) {
      rows.push(s.slice(offset, offset + counts[k]));
      offset += counts[k];
    }
    var idx = [];
    for (var q = 0; q < rails; q++) idx.push(0);
    var out = '';
    for (var j = 0; j < pattern.length; j++) out += rows[pattern[j]][idx[pattern[j]]++];
    return out;
  };

  var BACON = {
    A: 'AAAAA', B: 'AAAAB', C: 'AAABA', D: 'AAABB', E: 'AABAA', F: 'AABAB',
    G: 'AABBA', H: 'AABBB', I: 'ABAAA', J: 'ABAAA', K: 'ABAAB', L: 'ABABA',
    M: 'ABABB', N: 'ABBAA', O: 'ABBAB', P: 'ABBBA', Q: 'ABBBB', R: 'BAAAA',
    S: 'BAAAB', T: 'BAABA', U: 'BAABB', V: 'BAABB', W: 'BABAA', X: 'BABAB',
    Y: 'BABBA', Z: 'BABBB'
  };
  var BACON_REV = {};
  Object.keys(BACON).forEach(function (k) {
    if (!BACON_REV[BACON[k]]) BACON_REV[BACON[k]] = k;
  });
  ZP.BACON = BACON;
  ZP.baconEncode = function (text) {
    var s = String(text == null ? '' : text).toUpperCase();
    var groups = [];
    for (var i = 0; i < s.length; i++) {
      if (BACON[s[i]]) groups.push(BACON[s[i]]);
    }
    return groups.join(' ');
  };
  ZP.baconDecode = function (code) {
    return String(code || '').toUpperCase().split(/[^AB]+/).filter(Boolean).map(function (g) {
      return BACON_REV[g] || '?';
    }).join('');
  };

  ZP.toMorse = function (text) {
    var map = ZP.MORSE || {};
    return String(text == null ? '' : text).toUpperCase().split('').map(function (ch) {
      if (ch === ' ') return '/';
      return map[ch] || '';
    }).filter(Boolean).join(' ');
  };
  ZP.fromMorse = function (code) {
    var map = ZP.MORSE || {};
    var rev = {};
    Object.keys(map).forEach(function (k) { rev[map[k]] = k; });
    return String(code || '').trim().split(/\s+/).map(function (tok) {
      if (tok === '/') return ' ';
      return rev[tok] || '?';
    }).join('');
  };

  ZP.MORSE = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
    I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
    Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
    5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.'
  };

  function bytesToBinary(bytes) {
    return bytes.map(function (b) {
      var s = (b & 255).toString(2);
      while (s.length < 8) s = '0' + s;
      return s;
    }).join(' ');
  }
  ZP.bytesToBinary = bytesToBinary;

  ZP.textToBytes = function (text) {
    var s = String(text == null ? '' : text);
    var out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 255);
    return out;
  };
  ZP.bytesToText = function (bytes) {
    return (bytes || []).map(function (b) { return String.fromCharCode(b & 255); }).join('');
  };
  ZP.textToBinary = function (text) {
    return bytesToBinary(ZP.textToBytes(text));
  };

  ZP.hexEncode = function (text) {
    return ZP.textToBytes(text).map(function (b) {
      var h = (b & 255).toString(16).toUpperCase();
      return h.length < 2 ? '0' + h : h;
    }).join('');
  };
  ZP.hexDecode = function (hex) {
    var s = String(hex || '').replace(/\s+/g, '');
    if (s.length % 2 !== 0 || !/^[0-9A-Fa-f]*$/.test(s)) throw new Error('无效的十六进制数据');
    var out = '';
    for (var i = 0; i < s.length; i += 2) out += String.fromCharCode(parseInt(s.slice(i, i + 2), 16));
    return out;
  };

  ZP.b64Encode = function (text) {
    var s = String(text == null ? '' : text);
    if (typeof global.btoa === 'function') return global.btoa(s);
    return Buffer.from(s, 'binary').toString('base64');
  };
  ZP.b64Decode = function (b64) {
    var s = String(b64 || '').replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 !== 0) throw new Error('无效的 Base64 数据');
    try {
      if (typeof global.atob === 'function') return global.atob(s);
      return Buffer.from(s, 'base64').toString('binary');
    } catch (err) {
      throw new Error('无效的 Base64 数据');
    }
  };

  ZP.reverseText = function (text) {
    return String(text == null ? '' : text).split('').reverse().join('');
  };
  ZP.rot13 = function (text) {
    return ZP.caesar(text, 13);
  };

  ZP.CODERS = {
    hex: { label: 'HEX', title: '十六进制解码', encode: ZP.hexEncode, decode: ZP.hexDecode, hint: '每 2 位十六进制 = 1 个字节' },
    b64: { label: 'B64', title: 'Base64 解码', encode: ZP.b64Encode, decode: ZP.b64Decode, hint: '把 4 个字符还原为 3 个字节' },
    url: { label: 'URL', title: 'URL 解码', encode: function (s) { return encodeURIComponent(s); }, decode: function (s) { return decodeURIComponent(String(s || '')); }, hint: '%XX 转义序列' },
    reverse: { label: 'REV', title: '反转字节', encode: ZP.reverseText, decode: ZP.reverseText, hint: '把整段数据倒过来' },
    rot13: { label: 'ROT13', title: 'ROT13 解码', encode: ZP.rot13, decode: ZP.rot13, hint: '字母表偏移 13 位' }
  };

  ZP.encodeChain = function (plain, steps) {
    var s = String(plain);
    for (var i = steps.length - 1; i >= 0; i--) {
      var coder = ZP.CODERS[steps[i]];
      if (!coder) throw new Error('未知编码器: ' + steps[i]);
      s = coder.encode(s);
    }
    return s;
  };

  ZP.decodeChain = function (encoded, steps) {
    var s = String(encoded);
    for (var i = 0; i < steps.length; i++) {
      var coder = ZP.CODERS[steps[i]];
      if (!coder) throw new Error('未知编码器: ' + steps[i]);
      s = coder.decode(s);
    }
    return s;
  };

  /* ------------------------------------------------------------------ *
   * substitution cipher (for frequency analysis)
   * ------------------------------------------------------------------ */
  ZP.buildFreq = function (plain, key, givenPlain) {
    var p = String(plain).toUpperCase();
    var k = String(key).toUpperCase();
    if (k.length !== 26 || !/^[A-Z]{26}$/.test(k) || new Set(k.split('')).size !== 26) {
      throw new Error('substitution key must be a 26-letter permutation');
    }
    var cipher = '';
    var mapping = {};
    for (var i = 0; i < p.length; i++) {
      var idx = p.charCodeAt(i) - 65;
      if (idx >= 0 && idx < 26) {
        var c = k[idx];
        cipher += c;
        mapping[c] = p[i];
      } else {
        cipher += p[i];
      }
    }
    var given = {};
    (givenPlain || []).forEach(function (letter) {
      letter = String(letter).toUpperCase();
      for (var c in mapping) {
        if (mapping[c] === letter) {
          given[c] = letter;
          break;
        }
      }
    });
    return { cipher: cipher, mapping: mapping, given: given };
  };

  /* ------------------------------------------------------------------ *
   * pixel LSB steganography
   * ------------------------------------------------------------------ */
  ZP.makeRng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  ZP.lsbBitOrder = function (rows, cols, order) {
    var coords = [];
    if (order === 'col') {
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) coords.push(r * cols + c);
    } else {
      for (var i = 0; i < rows * cols; i++) coords.push(i);
    }
    return coords;
  };

  ZP.pixelBuild = function (opts) {
    var rows = opts.rows, cols = opts.cols;
    var channel = { r: 0, g: 1, b: 2 }[opts.channel || 'r'];
    var order = opts.order || 'row';
    var rng = ZP.makeRng(opts.seed || 1);
    var count = rows * cols;
    var pixels = [];
    for (var i = 0; i < count; i++) {
      pixels.push([
        Math.floor(rng() * 256),
        Math.floor(rng() * 256),
        Math.floor(rng() * 256)
      ]);
    }
    var message = String(opts.message || '');
    var bits = [];
    ZP.textToBytes(message).forEach(function (b) {
      for (var k = 7; k >= 0; k--) bits.push((b >> k) & 1);
    });
    var coords = ZP.lsbBitOrder(rows, cols, order);
    if (bits.length > coords.length) throw new Error('message does not fit into pixel grid');
    for (var n = 0; n < bits.length; n++) {
      var px = pixels[coords[n]];
      px[channel] = (px[channel] & 0xFE) | bits[n];
    }
    return { rows: rows, cols: cols, pixels: pixels, order: order };
  };

  ZP.lsbBits = function (data, channel, order) {
    var ch = { r: 0, g: 1, b: 2 }[channel || 'r'];
    return ZP.lsbBitOrder(data.rows, data.cols, order || data.order || 'row').map(function (idx) {
      return data.pixels[idx][ch] & 1;
    });
  };

  ZP.bitsToReadout = function (bits) {
    var out = '';
    for (var i = 0; i + 7 < bits.length; i += 8) {
      var v = 0;
      for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
      out += (v >= 32 && v <= 126) ? String.fromCharCode(v) : '·';
    }
    return out;
  };

  /* ------------------------------------------------------------------ *
   * graph / route solver (DFS over simple paths)
   * ------------------------------------------------------------------ */
  ZP.buildAdj = function (spec) {
    var adj = {};
    (spec.nodes || []).forEach(function (n) { adj[n.id] = []; });
    (spec.edges || []).forEach(function (e) {
      var a = e[0], b = e[1], w = e.length > 2 ? Number(e[2]) : 1;
      if (!adj[a] || !adj[b]) return;
      adj[a].push({ to: b, w: w });
      if (!spec.directed) adj[b].push({ to: a, w: w });
    });
    return adj;
  };

  ZP.graphSolve = function (spec) {
    var adj = ZP.buildAdj(spec);
    var avoid = {};
    (spec.avoid || []).forEach(function (id) { avoid[id] = true; });
    var forced = {};
    (spec.forced || []).forEach(function (id) { forced[id] = true; });
    var maxHops = spec.maxHops == null ? Infinity : Number(spec.maxHops);
    var best = null;

    function consider(path, cost) {
      if (path[path.length - 1] !== spec.target) return;
      for (var f in forced) if (path.indexOf(f) === -1) return;
      var hops = path.length - 1;
      if (hops > maxHops) return;
      if (!best || cost < best.cost || (cost === best.cost && hops < best.hops)) {
        best = { cost: cost, hops: hops, path: path.slice() };
      }
    }

    function dfs(node, visited, path, cost) {
      if (node === spec.target) {
        consider(path, cost);
        return;
      }
      var edges = adj[node] || [];
      for (var i = 0; i < edges.length; i++) {
        var e = edges[i];
        if (avoid[e.to] || visited[e.to]) continue;
        visited[e.to] = true;
        path.push(e.to);
        dfs(e.to, visited, path, cost + e.w);
        path.pop();
        visited[e.to] = false;
      }
    }

    if (!adj[spec.start] || !adj[spec.target] || avoid[spec.start] || avoid[spec.target]) return null;
    var vis = {};
    vis[spec.start] = true;
    dfs(spec.start, vis, [spec.start], 0);
    return best;
  };

  ZP.graphPathCost = function (spec, path) {
    if (!path || path.length < 2 || path[0] !== spec.start) return null;
    var adj = ZP.buildAdj(spec);
    var total = 0;
    for (var i = 0; i < path.length - 1; i++) {
      var edge = null;
      (adj[path[i]] || []).forEach(function (e) { if (e.to === path[i + 1]) edge = e; });
      if (!edge) return null;
      total += edge.w;
    }
    return total;
  };

  ZP.graphCheck = function (spec, path) {
    if (!path || !path.length || path[0] !== spec.start || path[path.length - 1] !== spec.target) return false;
    var avoid = spec.avoid || [];
    for (var i = 0; i < path.length; i++) if (avoid.indexOf(path[i]) !== -1) return false;
    var forced = spec.forced || [];
    for (var j = 0; j < forced.length; j++) if (path.indexOf(forced[j]) === -1) return false;
    if (spec.maxHops != null && path.length - 1 > spec.maxHops) return false;
    var cost = ZP.graphPathCost(spec, path);
    if (cost == null) return false;
    var best = ZP.graphSolve(spec);
    return !!best && cost === best.cost;
  };

  /* ------------------------------------------------------------------ *
   * firewall first-match policy
   * ------------------------------------------------------------------ */
  ZP.FW_FIELDS = ['src', 'port', 'proto'];

  ZP.fwMatches = function (rule, packet) {
    var m = rule.match || {};
    for (var i = 0; i < ZP.FW_FIELDS.length; i++) {
      var k = ZP.FW_FIELDS[i];
      if (m[k] != null && String(m[k]) !== String(packet[k])) return false;
    }
    return true;
  };

  ZP.fwDescribe = function (rule) {
    var m = rule.match || {};
    var parts = [];
    if (m.src != null) parts.push('src=' + m.src);
    if (m.proto != null) parts.push('proto=' + m.proto);
    if (m.port != null) parts.push('port=' + m.port);
    return parts.length ? parts.join(' · ') : 'ANY';
  };

  ZP.fwTable = function (rules) {
    var byId = {};
    rules.forEach(function (r) { byId[r.id] = r; });
    return byId;
  };

  ZP.fwVerdict = function (rules, order, actions, packet, defaultAction) {
    var byId = ZP.fwTable(rules);
    for (var i = 0; i < order.length; i++) {
      var rule = byId[order[i]];
      if (!rule) continue;
      if (ZP.fwMatches(rule, packet)) {
        return { action: actions[rule.id] || rule.action, matched: rule.id, index: i };
      }
    }
    return { action: defaultAction || 'deny', matched: null, index: -1 };
  };

  ZP.fwResults = function (spec, order, actions) {
    var def = spec.defaultAction || 'deny';
    return (spec.packets || []).map(function (p) {
      var v = ZP.fwVerdict(spec.rules, order, actions, p, def);
      return { expect: p.expect, actual: v.action, pass: v.action === p.expect, matched: v.matched, index: v.index };
    });
  };

  ZP.fwPasses = function (spec, order, actions) {
    return ZP.fwResults(spec, order, actions).every(function (r) { return r.pass; });
  };

  ZP.solveFirewall = function (spec) {
    var rules = spec.rules || [];
    var n = rules.length;
    var ids = rules.map(function (r) { return r.id; });
    var locked = {};
    rules.forEach(function (r) { if (r.locked) locked[r.id] = true; });
    var perms = [];
    (function permute(cur, rest) {
      if (!rest.length) { perms.push(cur.slice()); return; }
      for (var i = 0; i < rest.length; i++) {
        var next = rest.slice();
        var pick = next.splice(i, 1)[0];
        cur.push(pick);
        permute(cur, next);
        cur.pop();
      }
    })([], ids);

    var actionMasks = [];
    // locked rules keep their canonical action; unlocked actions vary
    var unlockedIdx = [];
    rules.forEach(function (r, i) { if (!r.locked) unlockedIdx.push(i); });
    for (var mask = 0; mask < (1 << unlockedIdx.length); mask++) {
      var actions = {};
      rules.forEach(function (r) { actions[r.id] = r.action; });
      for (var u = 0; u < unlockedIdx.length; u++) {
        var rule = rules[unlockedIdx[u]];
        actions[rule.id] = (mask & (1 << u)) ? 'allow' : 'deny';
      }
      actionMasks.push(actions);
    }

    for (var p = 0; p < perms.length; p++) {
      for (var a = 0; a < actionMasks.length; a++) {
        if (ZP.fwPasses(spec, perms[p], actionMasks[a])) {
          return { order: perms[p].slice(), actions: actionMasks[a] };
        }
      }
    }
    return null;
  };

  /* ------------------------------------------------------------------ *
   * boolean circuit
   * ------------------------------------------------------------------ */
  ZP.GATE_TYPES = ['AND', 'OR', 'XOR', 'NOT', 'NAND', 'NOR', 'XNOR'];

  ZP.gateEval = function (type, vals) {
    var a = !!vals[0], b = vals.length > 1 ? !!vals[1] : false;
    switch (type) {
      case 'AND': return a && b;
      case 'OR': return a || b;
      case 'XOR': return a !== b;
      case 'NOT': return !a;
      case 'NAND': return !(a && b);
      case 'NOR': return !(a || b);
      case 'XNOR': return a === b;
      default: throw new Error('unknown gate ' + type);
    }
  };

  ZP.gateArity = function (type) {
    return type === 'NOT' ? 1 : 2;
  };

  ZP.circuitEval = function (spec, inputs) {
    var values = {};
    (spec.inputs || []).forEach(function (name) { values[name] = !!inputs[name]; });
    var gateValues = {};
    (spec.gates || []).forEach(function (g) {
      var arr = (g.in || []).map(function (src) {
        if (!(src in values)) throw new Error('gate ' + g.id + ' references unknown signal ' + src);
        return values[src];
      });
      if (arr.length !== ZP.gateArity(g.type)) throw new Error('gate ' + g.id + ' has wrong arity');
      var v = ZP.gateEval(g.type, arr);
      gateValues[g.id] = v;
      values[g.id] = v;
    });
    var outputs = {};
    var ok = true;
    (spec.outputs || []).forEach(function (o) {
      if (!(o.src in values)) throw new Error('output ' + o.name + ' references unknown signal ' + o.src);
      var v = values[o.src];
      outputs[o.name] = v;
      if (o.target != null && (!!o.target) !== v) ok = false;
    });
    return { values: values, gateValues: gateValues, outputs: outputs, ok: ok };
  };

  ZP.solveCircuit = function (spec) {
    var inputs = spec.inputs || [];
    for (var mask = 0; mask < (1 << inputs.length); mask++) {
      var assign = {};
      for (var i = 0; i < inputs.length; i++) assign[inputs[i]] = !!(mask & (1 << i));
      var res = ZP.circuitEval(spec, assign);
      if (res.ok) return assign;
    }
    return null;
  };

  /* ------------------------------------------------------------------ *
   * mastermind feedback
   * ------------------------------------------------------------------ */
  ZP.mastermindFeedback = function (secret, guess) {
    var s = String(secret), g = String(guess);
    var exact = 0;
    var sLeft = [], gLeft = [];
    for (var i = 0; i < s.length; i++) {
      if (s[i] === g[i]) exact++;
      else { sLeft.push(s[i]); gLeft.push(g[i]); }
    }
    var misplaced = 0;
    var counts = {};
    sLeft.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; });
    gLeft.forEach(function (c) {
      if (counts[c] > 0) { misplaced++; counts[c]--; }
    });
    return { exact: exact, misplaced: misplaced };
  };

  /* ------------------------------------------------------------------ *
   * lights out
   * ------------------------------------------------------------------ */
  ZP.lightsFlip = function (state, size, row, col) {
    var dirs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
    for (var i = 0; i < dirs.length; i++) {
      var r = row + dirs[i][0], c = col + dirs[i][1];
      if (r >= 0 && r < size && c >= 0 && c < size) {
        var idx = r * size + c;
        state[idx] = state[idx] ? 0 : 1;
      }
    }
    return state;
  };

  ZP.lightsMake = function (size, clicks, target) {
    var n = size * size;
    var goal = target ? target.slice() : [];
    while (goal.length < n) goal.push(0);
    var initial = goal.slice();
    (clicks || []).forEach(function (idx) {
      ZP.lightsFlip(initial, size, Math.floor(idx / size), idx % size);
    });
    return { size: size, initial: initial, target: goal, solution: (clicks || []).slice() };
  };

  ZP.lightsSimulate = function (size, initial, clicks) {
    var state = initial.slice();
    (clicks || []).forEach(function (idx) {
      ZP.lightsFlip(state, size, Math.floor(idx / size), idx % size);
    });
    return state;
  };

  /* ------------------------------------------------------------------ *
   * maze / command bot
   * ------------------------------------------------------------------ */
  ZP.MAZE_DIRS = {
    U: { dx: 0, dy: -1 }, D: { dx: 0, dy: 1 }, L: { dx: -1, dy: 0 }, R: { dx: 1, dy: 0 }
  };

  function mazeKeySet(spec) {
    var keys = {};
    (spec.keys || []).forEach(function (k, i) {
      keys[k.x + ',' + k.y] = k.id || ('k' + i);
    });
    return keys;
  }
  function mazeDoorMap(spec) {
    var doors = {};
    (spec.doors || []).forEach(function (d, i) {
      var id = d.id;
      if (id == null) {
        var ks = spec.keys || [];
        id = ks[doors.count != null ? 0 : 0] && ks[0] && ks[0].id ? ks[0].id : 'k0';
      }
      doors[d.x + ',' + d.y] = d.id != null ? d.id : null;
    });
    return doors;
  }
  ZP.mazeNormalize = function (spec, index) {
    var keys = (spec.keys || []).map(function (k, i) { return { x: k.x, y: k.y, id: k.id || ('k' + i) }; });
    var doors = (spec.doors || []).map(function (d) { return { x: d.x, y: d.y, id: d.id == null ? (keys[0] ? keys[0].id : 'k0') : d.id }; });
    return {
      cols: spec.cols, rows: spec.rows, start: spec.start, goal: spec.goal,
      walls: spec.walls || [], keys: keys, doors: doors, limit: spec.limit == null ? null : spec.limit
    };
  };

  ZP.mazeSimulate = function (spec, program) {
    spec = ZP.mazeNormalize(spec);
    var walls = {};
    spec.walls.forEach(function (w) { walls[w[0] + ',' + w[1]] = true; });
    var keyAt = {}, doorsAt = {};
    spec.keys.forEach(function (k) { keyAt[k.x + ',' + k.y] = k.id; });
    spec.doors.forEach(function (d) { doorsAt[d.x + ',' + d.y] = d.id; });
    var x = spec.start[0], y = spec.start[1], held = {};
    if (keyAt[x + ',' + y]) held[keyAt[x + ',' + y]] = true;
    var prog = String(program || '').toUpperCase().split('');
    for (var i = 0; i < prog.length; i++) {
      var d = ZP.MAZE_DIRS[prog[i]];
      if (!d) return { ok: false, reason: 'syntax', step: i, x: x, y: y };
      var nx = x + d.dx, ny = y + d.dy, k = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= spec.cols || ny >= spec.rows) return { ok: false, reason: 'bounds', step: i, x: x, y: y };
      if (walls[k]) return { ok: false, reason: 'wall', step: i, x: x, y: y };
      if (doorsAt[k] != null && !held[doorsAt[k]]) return { ok: false, reason: 'door', step: i, x: x, y: y };
      x = nx; y = ny;
      if (keyAt[k]) held[keyAt[k]] = true;
      if (x === spec.goal[0] && y === spec.goal[1]) return { ok: true, reason: 'goal', step: i, x: x, y: y };
    }
    return { ok: false, reason: 'incomplete', step: prog.length, x: x, y: y };
  };

  ZP.mazeSolve = function (rawSpec) {
    var spec = ZP.mazeNormalize(rawSpec);
    var walls = {};
    spec.walls.forEach(function (w) { walls[w[0] + ',' + w[1]] = true; });
    var keyAt = {}, doorsAt = {};
    spec.keys.forEach(function (k, i) { keyAt[k.x + ',' + k.y] = k.id; });
    spec.doors.forEach(function (d) { doorsAt[d.x + ',' + d.y] = d.id; });
    var keyIds = {};
    spec.keys.forEach(function (k) { keyIds[k.id] = true; });
    var startHeld = {};
    if (keyAt[spec.start[0] + ',' + spec.start[1]]) startHeld[keyAt[spec.start[0] + ',' + spec.start[1]]] = true;
    function maskOf(held) {
      var arr = Object.keys(keyIds).sort();
      var m = 0;
      for (var i = 0; i < arr.length; i++) if (held[arr[i]]) m |= (1 << i);
      return m;
    }
    var startState = { x: spec.start[0], y: spec.start[1], held: startHeld, mask: maskOf(startHeld) };
    var startKey = startState.x + ',' + startState.y + ',' + startState.mask;
    var queue = [{ x: startState.x, y: startState.y, held: startHeld, mask: startState.mask, path: '' }];
    var seen = {};
    seen[startKey] = true;
    var letters = ['U', 'D', 'L', 'R'];
    for (var qi = 0; qi < queue.length; qi++) {
      var cur = queue[qi];
      if (cur.x === spec.goal[0] && cur.y === spec.goal[1]) return cur.path;
      for (var li = 0; li < letters.length; li++) {
        var d = ZP.MAZE_DIRS[letters[li]];
        var nx = cur.x + d.dx, ny = cur.y + d.dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= spec.cols || ny >= spec.rows) continue;
        if (walls[k]) continue;
        var held = cur.held;
        if (doorsAt[k] != null && !held[doorsAt[k]]) continue;
        if (keyAt[k] && !held[keyAt[k]]) {
          held = {};
          for (var h in cur.held) held[h] = true;
          held[keyAt[k]] = true;
        }
        var mask = maskOf(held);
        var sk = nx + ',' + ny + ',' + mask;
        if (seen[sk]) continue;
        seen[sk] = true;
        queue.push({ x: nx, y: ny, held: held, mask: mask, path: cur.path + letters[li] });
      }
    }
    return null;
  };

  /* ------------------------------------------------------------------ *
   * minesweeper helpers
   * ------------------------------------------------------------------ */
  ZP.mineKey = function (r, c) { return r + ',' + c; };

  ZP.mineSet = function (mines) {
    var s = {};
    (mines || []).forEach(function (m) { s[m[0] + ',' + m[1]] = true; });
    return s;
  };

  ZP.mineNumbers = function (rows, cols, mines) {
    var set = ZP.mineSet(mines);
    var out = [];
    for (var r = 0; r < rows; r++) {
      out.push([]);
      for (var c = 0; c < cols; c++) {
        if (set[r + ',' + c]) { out[r].push(-1); continue; }
        var n = 0;
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          if (set[(r + dr) + ',' + (c + dc)]) n++;
        }
        out[r].push(n);
      }
    }
    return out;
  };

  ZP.mineFlood = function (rows, cols, mines, startR, startC) {
    var numbers = ZP.mineNumbers(rows, cols, mines);
    var revealed = {};
    if (startR < 0 || startC < 0 || startR >= rows || startC >= cols || numbers[startR][startC] === -1) {
      return { numbers: numbers, revealed: revealed };
    }
    var queue = [[startR, startC]];
    while (queue.length) {
      var cur = queue.shift();
      var r = cur[0], c = cur[1], k = r + ',' + c;
      if (revealed[k]) continue;
      if (r < 0 || c < 0 || r >= rows || c >= cols) continue;
      if (numbers[r][c] === -1) continue;
      revealed[k] = true;
      if (numbers[r][c] === 0) {
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          var nr = r + dr, nc = c + dc;
          if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !revealed[nr + ',' + nc] && numbers[nr][nc] !== -1) {
            queue.push([nr, nc]);
          }
        }
      }
    }
    return { numbers: numbers, revealed: revealed };
  };

  /* ------------------------------------------------------------------ *
   * sorting helpers
   * ------------------------------------------------------------------ */
  ZP.sortOrder = function (items, dir) {
    var sorted = items.slice().sort(function (a, b) {
      if (a.value !== b.value) return a.value - b.value;
      return String(a.id) < String(b.id) ? -1 : 1;
    });
    if (dir === 'desc') sorted.reverse();
    return sorted.map(function (it) { return it.id; });
  };

  ZP.optimalSwaps = function (initial, target) {
    var cur = initial.slice();
    var swaps = [];
    for (var i = 0; i < target.length; i++) {
      while (cur[i] !== target[i]) {
        var j = cur.indexOf(target[i], i + 1);
        if (j === -1) break;
        swaps.push([i, j]);
        var tmp = cur[i]; cur[i] = cur[j]; cur[j] = tmp;
      }
    }
    return swaps;
  };

  ZP.applySwaps = function (initial, swaps) {
    var cur = initial.slice();
    (swaps || []).forEach(function (s) { var t = cur[s[0]]; cur[s[0]] = cur[s[1]]; cur[s[1]] = t; });
    return cur;
  };

  /* ------------------------------------------------------------------ *
   * checksum forge
   * ------------------------------------------------------------------ */
  ZP.checksum = function (mode, text) {
    var bytes = ZP.textToBytes(text);
    var acc = mode === 'xor' ? 0 : 0;
    for (var i = 0; i < bytes.length; i++) {
      if (mode === 'xor') acc ^= bytes[i];
      else acc = (acc + bytes[i]) & 255;
    }
    var h = (acc & 255).toString(16).toUpperCase();
    return h.length < 2 ? '0' + h : h;
  };

  ZP.checkChecksum = function (prefix, nonce, mode, target) {
    return ZP.checksum(mode, String(prefix) + String(nonce)) === String(target).toUpperCase();
  };

  /* ------------------------------------------------------------------ *
   * networking: IPv4 / CIDR / longest-prefix-match / DNS chains
   * ------------------------------------------------------------------ */
  ZP.ipToInt = function (ip) {
    var parts = String(ip == null ? '' : ip).trim().split('.');
    if (parts.length !== 4) throw new Error('无效的 IPv4 地址: ' + ip);
    var n = 0;
    for (var i = 0; i < 4; i++) {
      if (!/^\d{1,3}$/.test(parts[i])) throw new Error('无效的 IPv4 地址: ' + ip);
      var v = Number(parts[i]);
      if (v < 0 || v > 255) throw new Error('无效的 IPv4 地址: ' + ip);
      n = ((n << 8) | v) >>> 0;
    }
    return n >>> 0;
  };

  ZP.intToIp = function (n) {
    n = (Number(n) >>> 0);
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  };

  ZP.parseCidr = function (cidr) {
    var m = /^([^/]+)\/(\d{1,2})$/.exec(String(cidr || '').trim());
    if (!m) throw new Error('无效的 CIDR: ' + cidr);
    var prefix = Number(m[2]);
    if (prefix < 0 || prefix > 32) throw new Error('无效的 CIDR 前缀: ' + cidr);
    var ipNum = ZP.ipToInt(m[1]);
    var mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
    var netNum = (ipNum & mask) >>> 0;
    return { baseIp: m[1], prefix: prefix, ipNum: ipNum, netNum: netNum, maskNum: mask, network: ZP.intToIp(netNum) };
  };

  ZP.longestPrefixMatch = function (table, ip) {
    var ipNum = ZP.ipToInt(ip);
    var best = null;
    for (var i = 0; i < table.length; i++) {
      var entry = table[i];
      var info = ZP.parseCidr(entry.cidr);
      if (((ipNum & info.maskNum) >>> 0) !== info.netNum) continue;
      if (!best || info.prefix > best.prefix || (info.prefix === best.prefix && (entry.metric == null ? 0 : entry.metric) < (best.entry.metric == null ? 0 : best.entry.metric))) {
        best = { prefix: info.prefix, entry: entry, index: i };
      }
    }
    return best ? best.entry : null;
  };

  ZP.dnsResolve = function (records, start) {
    var current = String(start).toLowerCase();
    var usedNames = {};
    var chain = [];
    for (var guard = 0; guard <= records.length + 2; guard++) {
      if (usedNames[current]) throw new Error('DNS CNAME 循环: ' + current);
      usedNames[current] = true;
      var cnames = records.filter(function (r) { return String(r.name).toLowerCase() === current && r.type === 'CNAME'; });
      if (cnames.length > 1) throw new Error('同一名称存在多条 CNAME: ' + current);
      if (cnames.length === 1) {
        chain.push(cnames[0]);
        current = String(cnames[0].value).toLowerCase();
        continue;
      }
      var finals = records.filter(function (r) { return String(r.name).toLowerCase() === current && (r.type === 'A' || r.type === 'AAAA' || r.type === 'TXT'); });
      if (finals.length !== 1) throw new Error('终点缺少唯一 A/AAAA/TXT 记录: ' + current);
      chain.push(finals[0]);
      return { chain: chain.map(function (r) { return r.id; }), records: chain, final: finals[0], finalName: current };
    }
    throw new Error('DNS 解析深度异常');
  };

  /* ------------------------------------------------------------------ *
   * Hamming(7,4): single-error correction
   * bit order is [p1, p2, d1, p4, d2, d3, d4] (positions 1..7)
   * ------------------------------------------------------------------ */
  function bitAt(v, i) { return (v >> i) & 1; }
  ZP.hammingEncode = function (nibble) {
    var n = Number(nibble) & 15;
    var d1 = bitAt(n, 3), d2 = bitAt(n, 2), d3 = bitAt(n, 1), d4 = bitAt(n, 0);
    return [d1 ^ d2 ^ d4, d1 ^ d3 ^ d4, d1, d2 ^ d3 ^ d4, d2, d3, d4];
  };
  ZP.hammingDecode = function (bits) {
    var b = bits.map(function (x) { return x ? 1 : 0; });
    if (b.length !== 7) throw new Error('Hamming(7,4) 需要 7 位');
    var s1 = b[0] ^ b[2] ^ b[4] ^ b[6];
    var s2 = b[1] ^ b[2] ^ b[5] ^ b[6];
    var s4 = b[3] ^ b[4] ^ b[5] ^ b[6];
    var errorPos = s1 + 2 * s2 + 4 * s4;
    var corrected = b.slice();
    if (errorPos >= 1 && errorPos <= 7) corrected[errorPos - 1] ^= 1;
    return {
      syndrome: (s1 + 2 * s2 + 4 * s4),
      errorPos: errorPos,
      corrected: corrected,
      decoded: corrected[2] * 8 + corrected[4] * 4 + corrected[5] * 2 + corrected[6]
    };
  };
  ZP.hammingFlip = function (bits, pos) {
    var out = bits.map(function (x) { return x ? 1 : 0; });
    if (pos < 1 || pos > out.length) throw new Error('位序号越界');
    out[pos - 1] ^= 1;
    return out;
  };

  /* ------------------------------------------------------------------ *
   * radix & two's complement
   * ------------------------------------------------------------------ */
  var RADIX_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  ZP.radixConvert = function (value, fromBase, toBase) {
    var raw = String(value == null ? '' : value).trim().toUpperCase();
    var negative = raw.charAt(0) === '-';
    if (negative) raw = raw.slice(1);
    if (!raw) throw new Error('数值为空');
    var n = 0;
    for (var i = 0; i < raw.length; i++) {
      var d = RADIX_DIGITS.indexOf(raw[i]);
      if (d < 0 || d >= fromBase) throw new Error('数字 "' + raw[i] + '" 不属于 ' + fromBase + ' 进制');
      n = n * fromBase + d;
    }
    if (n === 0) return '0';
    var out = '';
    while (n > 0) { out = RADIX_DIGITS[n % toBase] + out; n = Math.floor(n / toBase); }
    return (negative ? '-' : '') + out;
  };
  ZP.twosBits = function (value, width) {
    width = width || 8;
    var min = -Math.pow(2, width - 1), max = Math.pow(2, width - 1) - 1;
    var v = Number(value);
    if (!isFinite(v) || Math.floor(v) !== v || v < min || v > max) throw new Error('数值超出 ' + width + ' 位补码范围');
    var n = v < 0 ? Math.pow(2, width) + v : v;
    var s = n.toString(2);
    while (s.length < width) s = '0' + s;
    return s;
  };
  ZP.twosValue = function (bitString) {
    var s = String(bitString || '').replace(/[^01]/g, '');
    if (!s) throw new Error('缺少二进制位');
    var n = parseInt(s, 2);
    if (n >= Math.pow(2, s.length - 1)) n -= Math.pow(2, s.length);
    return n;
  };

  /* ------------------------------------------------------------------ *
   * nonogram (clue matching; any picture satisfying clues is accepted)
   * ------------------------------------------------------------------ */
  ZP.nonogramRuns = function (bits) {
    var runs = [], cur = 0;
    for (var i = 0; i < bits.length; i++) {
      if (bits[i]) cur++;
      else if (cur > 0) { runs.push(cur); cur = 0; }
    }
    if (cur > 0) runs.push(cur);
    return runs;
  };
  ZP.nonogramLineMatches = function (bits, clues) {
    var runs = ZP.nonogramRuns(bits);
    if (runs.length !== clues.length) return false;
    for (var i = 0; i < runs.length; i++) if (runs[i] !== clues[i]) return false;
    return true;
  };
  ZP.nonogramClues = function (rows, cols, solution) {
    var rowClues = [], colClues = [];
    for (var r = 0; r < rows; r++) {
      var rb = [];
      for (var c = 0; c < cols; c++) rb.push(solution[r * cols + c] ? 1 : 0);
      rowClues.push(ZP.nonogramRuns(rb));
    }
    for (var cc = 0; cc < cols; cc++) {
      var cb = [];
      for (var rr = 0; rr < rows; rr++) cb.push(solution[rr * cols + cc] ? 1 : 0);
      colClues.push(ZP.nonogramRuns(cb));
    }
    return { rows: rows, cols: cols, solution: solution.map(function (x) { return x ? 1 : 0; }), rowClues: rowClues, colClues: colClues };
  };
  ZP.nonogramCheck = function (rows, cols, rowClues, colClues, filled) {
    for (var r = 0; r < rows; r++) {
      var rb = [];
      for (var c = 0; c < cols; c++) rb.push(filled[r * cols + c] ? 1 : 0);
      if (!ZP.nonogramLineMatches(rb, rowClues[r])) return false;
    }
    for (var cc = 0; cc < cols; cc++) {
      var cb = [];
      for (var rr = 0; rr < rows; rr++) cb.push(filled[rr * cols + cc] ? 1 : 0);
      if (!ZP.nonogramLineMatches(cb, colClues[cc])) return false;
    }
    return true;
  };

  /* ------------------------------------------------------------------ *
   * alphametic (cryptarithm) checking
   * ------------------------------------------------------------------ */
  ZP.alphameticLetters = function (addends, result) {
    var seen = {}, out = [];
    addends.concat([result]).forEach(function (word) {
      for (var i = 0; i < word.length; i++) {
        if (!seen[word[i]]) { seen[word[i]] = true; out.push(word[i]); }
      }
    });
    return out;
  };
  ZP.alphameticEvaluate = function (addends, result, mapping) {
    function toNum(word) {
      var s = '';
      for (var i = 0; i < word.length; i++) {
        var d = mapping[word[i]];
        if (d == null) return null;
        s += String(d);
      }
      return Number(s);
    }
    var sum = 0;
    for (var i = 0; i < addends.length; i++) {
      var v = toNum(addends[i]);
      if (v == null) return null;
      sum += v;
    }
    var r = toNum(result);
    return r != null && sum === r;
  };
  ZP.alphameticCheck = function (spec, mapping) {
    var letters = ZP.alphameticLetters(spec.addends, spec.result);
    var used = {};
    for (var i = 0; i < letters.length; i++) {
      var ch = letters[i];
      var d = mapping ? mapping[ch] : undefined;
      if (d === '' || d == null) return false;
      d = Number(d);
      if (!isFinite(d) || Math.floor(d) !== d || d < 0 || d > 9) return false;
      if (used[d]) return false;
      used[d] = true;
      mapping[ch] = d;
    }
    var leading = [spec.result.charAt(0)];
    spec.addends.forEach(function (w) { leading.push(w.charAt(0)); });
    for (var j = 0; j < leading.length; j++) if (Number(mapping[leading[j]]) === 0) return false;
    return ZP.alphameticEvaluate(spec.addends, spec.result, mapping);
  };

  /* ------------------------------------------------------------------ *
   * zebra / logic-grid puzzle checking
   * assignment: { person: { attrKey: value } }
   * clue types: is, not, same, left, attrLeft
   * ------------------------------------------------------------------ */
  ZP.zebraCheck = function (spec, assignment) {
    if (!assignment) return false;
    var people = spec.people;
    for (var a = 0; a < spec.attrs.length; a++) {
      var key = spec.attrs[a].key;
      var usedVals = {};
      for (var p = 0; p < people.length; p++) {
        var val = assignment[people[p]] && assignment[people[p]][key];
        if (val == null || spec.attrs[a].values.indexOf(val) === -1 || usedVals[val]) return false;
        usedVals[val] = true;
      }
    }
    function posOf(person) { return people.indexOf(person); }
    function personWith(attr, value) {
      for (var i = 0; i < people.length; i++) if (assignment[people[i]] && assignment[people[i]][attr] === value) return people[i];
      return null;
    }
    for (var c = 0; c < spec.clues.length; c++) {
      var cl = spec.clues[c], ok = false;
      if (cl.type === 'is') ok = assignment[cl.person] && assignment[cl.person][cl.attr] === cl.value;
      else if (cl.type === 'not') ok = assignment[cl.person] && assignment[cl.person][cl.attr] !== cl.value;
      else if (cl.type === 'same') ok = assignment[cl.person] && assignment[cl.person][cl.attr] === cl.value && assignment[cl.person][cl.attr2] === cl.value2;
      else if (cl.type === 'left') { var pa = posOf(cl.a), pb = posOf(cl.b); ok = pa !== -1 && pb !== -1 && pa < pb; }
      else if (cl.type === 'attrLeft') { var x = personWith(cl.attr, cl.value), y = personWith(cl.attr2, cl.value2); ok = !!x && !!y && people.indexOf(x) < people.indexOf(y); }
      if (!ok) return false;
    }
    return true;
  };

  /* ------------------------------------------------------------------ *
   * SQL · tiny SELECT engine
   * ------------------------------------------------------------------ */
  var SQL_KEYWORDS = ['SELECT', 'DISTINCT', 'FROM', 'WHERE', 'AND', 'OR', 'GROUP', 'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT', 'AS', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'LIKE', 'IN', 'NOT'];

  function sqlTokenize(sql) {
    var tokens = [];
    var i = 0, s = String(sql || '');
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === "'") {
        var j = i + 1, val = '', closed = false;
        while (j < s.length) {
          if (s[j] === "'" && s[j + 1] === "'") { val += "'"; j += 2; }
          else if (s[j] === "'") { closed = true; break; }
          else { val += s[j++]; }
        }
        if (!closed) throw new Error('字符串缺少右引号');
        tokens.push({ t: 'str', v: val });
        i = j + 1;
        continue;
      }
      if (/[0-9]/.test(ch)) {
        var k = i;
        while (k < s.length && /[0-9.]/.test(s[k])) k++;
        var num = Number(s.slice(i, k));
        if (!isFinite(num)) throw new Error('无效数字: ' + s.slice(i, k));
        tokens.push({ t: 'num', v: num });
        i = k;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        var a = i;
        while (a < s.length && /[A-Za-z0-9_]/.test(s[a])) a++;
        var word = s.slice(i, a);
        tokens.push({ t: 'id', v: word, up: word.toUpperCase() });
        i = a;
        continue;
      }
      var two = s.slice(i, i + 2);
      if (two === '<>' || two === '!=' || two === '>=' || two === '<=') {
        tokens.push({ t: 'op', v: two === '<>' ? '!=' : two });
        i += 2;
        continue;
      }
      if ('=<>(),;*'.indexOf(ch) !== -1) {
        tokens.push({ t: 'sym', v: ch });
        i++;
        continue;
      }
      throw new Error('无法识别的字符 "' + ch + '"');
    }
    return tokens;
  }

  function sqlRun(query, table) {
    var tokens = sqlTokenize(query);
    var pos = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }
    function isKw(tok, kw) { return tok && tok.t === 'id' && tok.up === kw; }
    function expectKw(kw) {
      var tok = next();
      if (!isKw(tok, kw)) throw new Error('此处需要 ' + kw + (tok ? '，但遇到 "' + tok.v + '"' : '，但语句已结束'));
    }
    function matchKw(kw) {
      if (isKw(peek(), kw)) { pos++; return true; }
      return false;
    }
    function expectSym(sym) {
      var tok = next();
      if (!tok || tok.t !== 'sym' || tok.v !== sym) throw new Error('此处需要 "' + sym + '"');
    }
    function matchSym(sym) {
      if (peek() && peek().t === 'sym' && peek().v === sym) { pos++; return true; }
      return false;
    }
    function parseValue() {
      var tok = next();
      if (!tok) throw new Error('缺少值');
      if (tok.t === 'str' || tok.t === 'num') return tok.v;
      throw new Error('无效的值 "' + tok.v + '"');
    }

    expectKw('SELECT');
    var distinct = matchKw('DISTINCT');
    var items = [];
    if (matchSym('*')) {
      items.push({ kind: 'star' });
    } else {
      while (true) {
        var tok = peek();
        if (!tok) throw new Error('SELECT 后缺少列');
        var aggFuncs = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];
        var after = tokens[pos + 1];
        if (isKw(tok, 'COUNT') || isKw(tok, 'SUM') || isKw(tok, 'AVG') || isKw(tok, 'MIN') || isKw(tok, 'MAX')) {
          var fn = tok.up;
          if (!after || after.t !== 'sym' || after.v !== '(') throw new Error(fn + ' 后需要括号');
          pos += 2;
          var aggArg;
          if (matchSym('*')) {
            if (fn !== 'COUNT') throw new Error(fn + ' 不能对 * 聚合');
            aggArg = '*';
          } else {
            var argTok = next();
            if (!argTok || argTok.t !== 'id') throw new Error(fn + ' 需要列名或 *');
            aggArg = argTok.v;
          }
          expectSym(')');
          var aAlias = null;
          if (matchKw('AS')) {
            var aggAliasTok = next();
            if (!aggAliasTok || aggAliasTok.t !== 'id') throw new Error('AS 后缺少别名');
            aAlias = aggAliasTok.v;
          }
          items.push({ kind: 'agg', func: fn, arg: aggArg, alias: aAlias || (fn + '(' + aggArg + ')') });
        } else if (tok.t === 'id') {
          pos++;
          var alias = null;
          if (matchKw('AS')) {
            var at = next();
            if (!at || at.t !== 'id') throw new Error('AS 后缺少别名');
            alias = at.v;
          }
          items.push({ kind: 'col', name: tok.v, alias: alias || tok.v });
        } else {
          throw new Error('无法解析 SELECT 项 "' + tok.v + '"');
        }
        if (!matchSym(',')) break;
      }
    }

    expectKw('FROM');
    var fromTok = next();
    if (!fromTok || fromTok.t !== 'id') throw new Error('FROM 后缺少表名');
    if (String(fromTok.v).toLowerCase() !== String(table.name).toLowerCase()) {
      throw new Error('表 "' + fromTok.v + '" 不存在（可用表: ' + table.name + '）');
    }

    var where = null;
    if (matchKw('WHERE')) {
      where = parseOr();
    }
    function parseOr() {
      var left = parseAnd();
      while (matchKw('OR')) left = { type: 'or', left: left, right: parseAnd() };
      return left;
    }
    function parseAnd() {
      var left = parseFactor();
      while (matchKw('AND')) left = { type: 'and', left: left, right: parseFactor() };
      return left;
    }
    function parseFactor() {
      if (matchSym('(')) {
        var inner = parseOr();
        expectSym(')');
        return inner;
      }
      return parseCond();
    }
    function parseCond() {
      var colTok = next();
      if (!colTok || colTok.t !== 'id') throw new Error('WHERE 条件缺少列名');
      var opTok = peek();
      var op = null;
      if (opTok && (opTok.t === 'op' || (opTok.t === 'sym' && (opTok.v === '=' || opTok.v === '<' || opTok.v === '>')))) {
        pos++;
        op = opTok.v;
      } else if (isKw(opTok, 'LIKE')) {
        pos++; op = 'LIKE';
      } else if (isKw(opTok, 'IN')) {
        pos++; op = 'IN';
      } else {
        throw new Error('WHERE 条件缺少比较符');
      }
      if (op === 'IN') {
        expectSym('(');
        var list = [parseValue()];
        while (matchSym(',')) list.push(parseValue());
        expectSym(')');
        return { type: 'cond', col: colTok.v, op: 'IN', value: list };
      }
      return { type: 'cond', col: colTok.v, op: op, value: parseValue() };
    }

    var groupBy = [];
    if (matchKw('GROUP')) {
      expectKw('BY');
      while (true) {
        var gTok = next();
        if (!gTok || gTok.t !== 'id') throw new Error('GROUP BY 缺少列名');
        groupBy.push(gTok.v);
        if (!matchSym(',')) break;
      }
    }

    var orderBy = [];
    if (matchKw('ORDER')) {
      expectKw('BY');
      while (true) {
        var colTok2 = next();
        if (!colTok2 || colTok2.t !== 'id') throw new Error('ORDER BY 缺少列名');
        var dir = 'ASC';
        if (matchKw('ASC')) dir = 'ASC';
        else if (matchKw('DESC')) dir = 'DESC';
        orderBy.push({ col: colTok2.v, dir: dir });
        if (!matchSym(',')) break;
      }
    }

    var limit = null;
    if (matchKw('LIMIT')) {
      var limTok = next();
      if (!limTok || limTok.t !== 'num' || !isFinite(limTok.v)) throw new Error('LIMIT 需要非负整数');
      limit = Math.floor(limTok.v);
    }
    matchSym(';');
    if (pos < tokens.length) throw new Error('无法解析 "' + tokens[pos].v + '" 之后的内容');

    var cols = table.columns.slice();
    var colMap = {};
    cols.forEach(function (c) { colMap[String(c).toLowerCase()] = c; });
    function resolveCol(name) {
      var real = colMap[String(name).toLowerCase()];
      if (!real) throw new Error('列 "' + name + '" 不存在（可用列: ' + cols.join(', ') + '）');
      return real;
    }
    function rowObj(arr) {
      var o = {};
      cols.forEach(function (c, i) { o[c] = arr[i]; });
      return o;
    }
    var records = table.rows.map(rowObj);

    function evalCond(cond, rec) {
      if (!cond) return true;
      if (cond.type === 'and') return evalCond(cond.left, rec) && evalCond(cond.right, rec);
      if (cond.type === 'or') return evalCond(cond.left, rec) || evalCond(cond.right, rec);
      var col = resolveCol(cond.col);
      var a = rec[col], b = cond.value;
      switch (cond.op) {
        case '=': return a === b || String(a) === String(b);
        case '!=': return !(a === b || String(a) === String(b));
        case '>': return Number(a) > Number(b);
        case '<': return Number(a) < Number(b);
        case '>=': return Number(a) >= Number(b);
        case '<=': return Number(a) <= Number(b);
        case 'LIKE': {
          var pat = String(b);
          var re = '';
          for (var i = 0; i < pat.length; i++) {
            var ch = pat[i];
            if (ch === '%') re += '[\\s\\S]*';
            else if (ch === '_') re += '[\\s\\S]';
            else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          }
          return new RegExp('^' + re + '$').test(String(a));
        }
        case 'IN': return cond.value.some(function (v) { return a === v || String(a) === String(v); });
        default: throw new Error('不支持的运算符 ' + cond.op);
      }
    }

    (function validateCond(cond) {
      if (!cond) return;
      if (cond.type === 'and' || cond.type === 'or') { validateCond(cond.left); validateCond(cond.right); return; }
      resolveCol(cond.col);
    })(where);

    var filtered = records.filter(function (rec) { return evalCond(where, rec); });
    var hasStar = items.some(function (it) { return it.kind === 'star'; });
    var aggs = items.filter(function (it) { return it.kind === 'agg'; });
    var plainCols = items.filter(function (it) { return it.kind === 'col'; });
    var grouped = aggs.length > 0 || groupBy.length > 0;
    if (hasStar && items.length > 1) throw new Error('* 不能与其他列同时选择');

    function compareVals(a, b, dir) {
      if (a === b) return 0;
      if (a == null) return 1;
      if (b == null) return -1;
      var cmp = (typeof a === 'number' && typeof b === 'number') ? a - b : String(a).localeCompare(String(b));
      return dir === 'DESC' ? -cmp : cmp;
    }

    var outCols, outRows;

    if (grouped) {
      if (hasStar) throw new Error('SELECT * 不能与 GROUP BY 或聚合函数同时使用');
      groupBy = groupBy.map(resolveCol);
      plainCols.forEach(function (it) { it.name = resolveCol(it.name); });
      aggs.forEach(function (it) { if (it.arg !== '*') it.arg = resolveCol(it.arg); });
      function groupHas(colName) { return groupBy.some(function (g) { return g === colName; }); }
      if (!groupBy.length && plainCols.length) throw new Error('使用聚合函数时，普通列必须出现在 GROUP BY 中');
      if (groupBy.length) {
        plainCols.forEach(function (it) {
          if (!groupHas(it.name)) throw new Error('列 "' + it.name + '" 必须出现在 GROUP BY 中或用于聚合函数');
        });
      }

      var groups = [], groupIndex = {};
      if (groupBy.length) {
        filtered.forEach(function (rec) {
          var vals = groupBy.map(function (c) { return rec[c]; });
          var key = JSON.stringify(vals);
          if (!Object.prototype.hasOwnProperty.call(groupIndex, key)) {
            groupIndex[key] = groups.length;
            groups.push({ rows: [], keyVals: vals });
          }
          groups[groupIndex[key]].rows.push(rec);
        });
      } else {
        groups.push({ rows: filtered.slice(), keyVals: [] });
      }

      function computeAgg(it, rows) {
        if (it.func === 'COUNT') {
          if (it.arg === '*') return rows.length;
          return rows.filter(function (r) { return r[it.arg] != null; }).length;
        }
        var vals = rows.map(function (r) { return r[it.arg]; }).filter(function (v) { return v != null; });
        if (!vals.length) return null;
        if (it.func === 'SUM') return vals.reduce(function (a, v) { return a + Number(v); }, 0);
        if (it.func === 'AVG') {
          var sum = vals.reduce(function (a, v) { return a + Number(v); }, 0);
          return Math.round((sum / vals.length) * 100) / 100;
        }
        if (it.func === 'MIN' || it.func === 'MAX') {
          var best = vals[0];
          for (var k = 1; k < vals.length; k++) {
            var v = vals[k];
            var less = (typeof best === 'number' && typeof v === 'number') ? v < best : String(v) < String(best);
            if ((it.func === 'MIN' && less) || (it.func === 'MAX' && !less && v !== best)) best = v;
          }
          return best;
        }
        throw new Error('不支持的聚合函数 ' + it.func);
      }

      outCols = items.map(function (it) { return it.kind === 'col' ? (it.alias || it.name) : it.alias; });
      outRows = groups.map(function (g) {
        return items.map(function (it) {
          if (it.kind === 'col') return g.rows.length ? g.rows[0][it.name] : null;
          return computeAgg(it, g.rows);
        });
      });

      var orderIdx = orderBy.map(function (ob) {
        var lower = String(ob.col).toLowerCase();
        var idx = -1;
        for (var oi = 0; oi < outCols.length; oi++) if (String(outCols[oi]).toLowerCase() === lower) { idx = oi; break; }
        if (idx === -1) throw new Error('GROUP BY 查询的 ORDER BY 列 "' + ob.col + '" 必须出现在 SELECT 输出中');
        return { idx: idx, dir: ob.dir };
      });
      var indexed = outRows.map(function (row, i) { return { row: row, i: i }; });
      if (orderIdx.length) {
        indexed.sort(function (a, b) {
          for (var oi = 0; oi < orderIdx.length; oi++) {
            var o = orderIdx[oi];
            var cmp = compareVals(a.row[o.idx], b.row[o.idx], o.dir);
            if (cmp !== 0) return cmp;
          }
          return a.i - b.i;
        });
      }
      outRows = indexed.map(function (x) { return x.row; });
      if (distinct) {
        var seenG = {};
        outRows = outRows.filter(function (r) { var k = JSON.stringify(r); if (seenG[k]) return false; seenG[k] = true; return true; });
      }
      if (limit != null) outRows = outRows.slice(0, limit);
      return { columns: outCols, rows: outRows };
    }

    if (!hasStar) plainCols.forEach(function (it) { it.name = resolveCol(it.name); });
    var orderSpecs = orderBy.map(function (ob) {
      var lower = String(ob.col).toLowerCase();
      for (var i = 0; i < plainCols.length; i++) {
        if (String(plainCols[i].alias || plainCols[i].name).toLowerCase() === lower) {
          return { fromCol: plainCols[i].name, dir: ob.dir };
        }
      }
      return { fromCol: resolveCol(ob.col), dir: ob.dir };
    });
    var ordered = filtered.slice();
    if (orderSpecs.length) {
      ordered.sort(function (ra, rb) {
        for (var i = 0; i < orderSpecs.length; i++) {
          var o = orderSpecs[i];
          var cmp = compareVals(ra[o.fromCol], rb[o.fromCol], o.dir);
          if (cmp !== 0) return cmp;
        }
        return 0;
      });
    }
    if (hasStar) {
      outCols = cols.slice();
      outRows = ordered.map(function (rec) { return cols.map(function (c) { return rec[c]; }); });
    } else {
      outCols = plainCols.map(function (it) { return it.alias || it.name; });
      outRows = ordered.map(function (rec) { return plainCols.map(function (it) { return rec[it.name]; }); });
    }
    if (distinct) {
      var seenN = {};
      outRows = outRows.filter(function (r) { var k = JSON.stringify(r); if (seenN[k]) return false; seenN[k] = true; return true; });
    }
    if (limit != null) outRows = outRows.slice(0, limit);
    return { columns: outCols, rows: outRows };
  }

  ZP.sql = { tokenize: sqlTokenize, run: sqlRun };

  ZP.sqlSameResult = function (a, b) {
    if (!a || !b) return false;
    if (a.rows.length !== b.rows.length) return false;
    if (a.rows.length && a.rows[0].length !== b.rows[0].length) return false;
    for (var r = 0; r < a.rows.length; r++) {
      for (var c = 0; c < a.rows[r].length; c++) {
        if (String(a.rows[r][c]) !== String(b.rows[r][c])) return false;
      }
    }
    return true;
  };

  /* ------------------------------------------------------------------ *
   * misc validators used by tests & engines
   * ------------------------------------------------------------------ */
  ZP.regexTestSamples = function (pattern, flags, samples) {
    var re;
    try { re = new RegExp(pattern, flags || ''); } catch (err) { return { ok: false, error: err.message }; }
    var failures = [];
    (samples || []).forEach(function (s, i) {
      var got = re.test(s.text);
      if (got !== !!s.match) failures.push(i);
    });
    return { ok: failures.length === 0, failures: failures, regex: re };
  };

})(typeof window !== 'undefined' ? window : globalThis);
