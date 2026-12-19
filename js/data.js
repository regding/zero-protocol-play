/* ZERO PROTOCOL · chapters, shared level helpers and registry */
(function (global) {
  'use strict';
  var ZP = global.ZP = global.ZP || {};

  ZP.CHAPTERS = [
    { id: 1, code: '01', name: '脚本小子', en: 'SCRIPT KIDDIES', tag: '解码 · 观察 · 第一把钥匙', accent: '#7df9c6',
      blurb: '从一条偏移的广播开始，学会看懂机器留下的痕迹。' },
    { id: 2, code: '02', name: '端口哨兵', en: 'NET SENTINELS', tag: '端口 · 子网 · 数据包', accent: '#5ad8ff',
      blurb: '网络不是黑箱。每一扇门、每一跳、每一个包头都在说话。' },
    { id: 3, code: '03', name: '密码迷宫', en: 'CRYPTO LABYRINTH', tag: '替换 · 异或 · 古典密码', accent: '#c6a0ff',
      blurb: '编码不是加密，加密也不等于安全。拆开层层伪装。' },
    { id: 4, code: '04', name: '逻辑核心', en: 'LOGIC CORE', tag: '电路 · 推理 · 排除法', accent: '#ffd166',
      blurb: '当线索互相矛盾，唯一能依靠的是严密的逻辑。' },
    { id: 5, code: '05', name: '数据废墟', en: 'DATA RUINS', tag: 'SQL · 正则 · 隐写', accent: '#ff9b6e',
      blurb: '海量日志之下，真正的秘密只占几个字节。' },
    { id: 6, code: '06', name: '防火墙要塞', en: 'FIREWALL FORTRESS', tag: '规则 · 路由 · 越障', accent: '#ff6f91',
      blurb: '先手顺序决定生死。制定策略，然后部署。' },
    { id: 7, code: '07', name: '算法熔炉', en: 'ALGORITHM FORGE', tag: '排序 · 最短路 · 规划', accent: '#9dff8f',
      blurb: '算力不是关键，正确的路径与最少步数才是。' },
    { id: 8, code: '08', name: '幽灵协议', en: 'GHOST PROTOCOL', tag: '隐写 · 频率 · 多层伪装', accent: '#a9a7ff',
      blurb: '幽灵把密钥藏在像素、频率和没人会点开的标签页里。' },
    { id: 9, code: '09', name: '零日深渊', en: 'ZERO-DAY ABYSS', tag: '综合 · 极限 · 最终核心', accent: '#ff5f6d',
      blurb: '最后十二个节点，每一关都拒绝侥幸。' }
  ];

  var levels = [];
  var helpers = {};

  ZP.addLevel = function (cfg) {
    levels.push(cfg);
    return cfg;
  };

  ZP.finalizeLevels = function () {
    levels.sort(function (a, b) { return a.id - b.id; });
    var byId = {};
    levels.forEach(function (lvl, i) {
      lvl.chapter = Math.ceil(lvl.id / 12);
      lvl.localNo = ((lvl.id - 1) % 12) + 1;
      lvl.difficulty = lvl.difficulty || Math.min(5, Math.max(1, Math.ceil(lvl.id / 22)));
      lvl.extract = ZP.ANSWER_ENGINES.indexOf(lvl.engine) !== -1;
      byId[lvl.id] = lvl;
    });
    ZP.LEVELS = levels;
    ZP.LEVEL_BY_ID = byId;
    return levels;
  };

  // Engines that finish by receiving a typed passcode. All other engines are interactive.
  ZP.ANSWER_ENGINES = ['cipher', 'bitlab', 'signal', 'decode', 'source', 'ports', 'subnet', 'graph', 'sequence', 'shell', 'sql', 'regex', 'sort', 'freq', 'pixel', 'checksum', 'final'];

  function hex2(n) {
    var h = (n & 255).toString(16).toUpperCase();
    return h.length < 2 ? '0' + h : h;
  }

  helpers.caesarEnc = function (plain, shift) { return ZP.caesar(plain, shift); };
  helpers.atbashEnc = function (plain) { return ZP.atbash(plain); };
  helpers.keyboardEnc = function (plain, steps) { return ZP.keyboardShift(plain, steps); };
  helpers.railEnc = function (plain, rails) { return ZP.railEncode(plain, rails); };
  helpers.baconEnc = function (plain) { return ZP.baconEncode(plain); };
  helpers.encChain = function (plain, steps) { return ZP.encodeChain(plain, steps); };
  helpers.morse = function (text) { return ZP.toMorse(text); };
  helpers.hex = ZP.hexEncode;
  helpers.b64 = ZP.b64Encode;

  helpers.xorHex = function (plain, key) {
    var p = ZP.textToBytes(plain);
    var k = ZP.textToBytes(key);
    var out = [];
    for (var i = 0; i < p.length; i++) out.push(hex2(p[i] ^ k[i % k.length]));
    return out.join('');
  };

  helpers.sortPack = function (items, initial, order, extra) {
    var target = ZP.sortOrder(items, order);
    var swaps = ZP.optimalSwaps(initial, target);
    var byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    return {
      data: { items: items, initial: initial, order: order, limit: swaps.length + (extra || 0) },
      minSwaps: swaps.length,
      target: target,
      token: target.map(function (id) { return byId[id].label; }).join(' | ')
    };
  };

  helpers.checksumPack = function (prefix, solution, mode) {
    var charset = '0123456789ABCDEF';
    return {
      prefix: prefix, solution: solution, mode: mode, charset: charset,
      suffixLength: solution.length, target: ZP.checksum(mode, prefix + solution)
    };
  };

  helpers.freqPack = function (plain, seed, givenPlain) {
    var arr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    var rng = ZP.makeRng(seed);
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return ZP.buildFreq(plain, arr.join(''), givenPlain);
  };

  helpers.pixelPack = function (opts) { return ZP.pixelBuild(opts); };

  helpers.maze = function (rows, limit) {
    var walls = [], keys = [], doors = [];
    var start = null, goal = null;
    rows.forEach(function (line, y) {
      for (var x = 0; x < line.length; x++) {
        var ch = line[x];
        if (ch === '#') walls.push([x, y]);
        else if (ch === 'S') start = [x, y];
        else if (ch === 'G') goal = [x, y];
        else if (ch === '1') keys.push({ x: x, y: y, id: 'k1' });
        else if (ch === '2') keys.push({ x: x, y: y, id: 'k2' });
        else if (ch === 'A') doors.push({ x: x, y: y, id: 'k1' });
        else if (ch === 'B') doors.push({ x: x, y: y, id: 'k2' });
      }
    });
    return ZP.mazeNormalize({
      cols: rows[0].length, rows: rows.length, start: start, goal: goal,
      walls: walls, keys: keys, doors: doors, limit: limit
    });
  };

  helpers.lights = function (size, clicks, target) {
    return ZP.lightsMake(size, clicks, target);
  };

  helpers.hexBytes = function (bytes) {
    return bytes.map(hex2).join(' ');
  };

  ZP.dh = helpers;

})(typeof window !== 'undefined' ? window : globalThis);
