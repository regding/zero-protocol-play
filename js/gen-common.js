/* ZERO PROTOCOL · shared helpers for the 892 generated expansion levels */
(function (global) {
  'use strict';
  var ZP = global.ZP = global.ZP || {};
  var G = ZP.GEN = ZP.GEN || {};
  var H = ZP.dh;

  G.rngFor = function (id, salt) {
    var seed = ((Math.imul(id + 17, 2654435761) ^ Math.imul((salt || 1) + 7, 40503)) >>> 0) || 1;
    return ZP.makeRng(seed);
  };
  G.int = function (rng, min, max) { return min + Math.floor(rng() * (max - min + 1)); };
  G.pick = function (rng, arr) { return arr[Math.floor(rng() * arr.length)]; };
  G.shuffle = function (rng, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  G.chance = function (rng, p) { return rng() < p; };
  G.pad = function (n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; };
  G.hex = function (n, w) { var s = (Number(n) >>> 0).toString(16).toUpperCase(); while (s.length < (w || 2)) s = '0' + s; return s; };
  G.roman = function (n) { var r = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']; return r[(n - 1) % r.length] || String(n); };

  var titleSet = {};
  (ZP.getRawLevels ? ZP.getRawLevels() : []).forEach(function (l) { if (l.title) titleSet[l.title] = true; });
  G.title = function (base) {
    if (!titleSet[base]) { titleSet[base] = true; return base; }
    for (var i = 2; i < 200; i++) {
      var t = base + ' · ' + G.roman(i);
      if (!titleSet[t]) { titleSet[t] = true; return t; }
    }
    var t2 = base + ' · ' + Math.floor(Math.random() * 1e6);
    titleSet[t2] = true;
    return t2;
  };

  G.PASSCODES = ['ORBIT', 'NEBULA', 'CIPHER', 'VECTOR', 'QUARTZ', 'ZENITH', 'PHANTOM', 'OBSIDIAN', 'ECLIPSE', 'HALCYON', 'KESTREL', 'MIRAGE', 'SPECTER', 'POLARIS', 'VORTEX', 'AEGIS', 'BEACON', 'COBALT', 'DELTA', 'EMBER', 'FLINT', 'GRANITE', 'HARBOR', 'INDIGO', 'JASPER', 'KERNEL', 'LUMEN', 'MAGNET', 'NEXUS', 'ONYX', 'PRISM', 'QUASAR', 'RADIAN', 'SIGNAL', 'TEMPEST', 'UMBRA', 'WARDEN', 'XENON', 'ZEPHYR', 'ATLAS', 'BISHOP', 'CANYON', 'DAEMON', 'ENIGMA', 'FALCON', 'GLITCH', 'HELIX', 'ICARUS', 'JIGSAW', 'KRAKEN', 'LYNX', 'MANTIS', 'NOMAD', 'ORACLE', 'PIXEL', 'QUIVER', 'RIFT', 'SPHINX', 'TITAN', 'UTOPIA', 'VIGIL', 'WRAITH', 'ZODIAC', 'ANCHOR', 'BINARY', 'CRYPT', 'SHARD', 'TALON', 'PORTAL', 'SIGNAL', 'SOCKET', 'MATRIX', 'CIPHER', 'RELAY', 'PROXY', 'KERNEL', 'VAULT', 'TOKEN', 'CACHE'];
  G.PASSCODES = G.PASSCODES.filter(function (v, i, a) { return v.length >= 4 && v.length <= 8 && a.indexOf(v) === i; });
  G.pass = function (rng, filter) {
    var list = filter ? G.PASSCODES.filter(filter) : G.PASSCODES;
    return G.pick(rng, list);
  };
  G.kbRoundTrip = function (text, offset) {
    return ZP.keyboardShift(ZP.keyboardShift(text, offset), -offset) === text;
  };
  G.kbPass = function (rng, offset) {
    var list = G.PASSCODES.filter(function (t) { return G.kbRoundTrip(t, offset); });
    return G.pick(rng, list);
  };
  G.baconPass = function (rng) { return G.pick(rng, G.PASSCODES.filter(function (t) { return !/[JV]/.test(t); })); };

  G.cv = function (seed) { return 'CV-' + G.hex(seed, 4); };
  G.ip = function (rng, prefix) {
    var a = prefix && prefix[0] != null ? prefix[0] : G.int(rng, 10, 203);
    var b = prefix && prefix[1] != null ? prefix[1] : G.int(rng, 0, 250);
    var c = prefix && prefix[2] != null ? prefix[2] : G.int(rng, 0, 250);
    var d = prefix && prefix[3] != null ? prefix[3] : G.int(rng, 1, 250);
    return [a, b, c, d].join('.');
  };
  G.date = function (dayOffset) {
    var d = new Date(Date.UTC(2026, 0, 1 + dayOffset));
    return d.toISOString().slice(0, 10);
  };

  G.LEVEL_ENGINE_NAMES = {
    cipher: 'CIPHER', bitlab: 'BITLAB', signal: 'MORSE', decode: 'DECODER', source: 'DEVTOOLS', ports: 'PORTS',
    sequence: 'SEQUENCE', subnet: 'SUBNET', graph: 'ROUTING', firewall: 'FIREWALL', circuit: 'CIRCUIT',
    mastermind: 'MASTERMIND', mines: 'MEMORY MINES', lights: 'LIGHTS OUT', choice: 'DEDUCTION', sql: 'SQL',
    regex: 'REGEX', sort: 'SORT LAB', maze: 'MAZE BOT', freq: 'FREQUENCY', checksum: 'CHECKSUM',
    pixel: 'PIXEL LSB', shell: 'SHELL', final: 'FINAL CORE', route: 'LPM ROUTER', dns: 'DNS RESOLVER',
    hamming: 'HAMMING(7,4)', radix: 'RADIX LAB', nonogram: 'NONOGRAM', alphametic: 'ALPHAMETIC', zebra: 'LOGIC GRID'
  };

})(typeof window !== 'undefined' ? window : globalThis);
