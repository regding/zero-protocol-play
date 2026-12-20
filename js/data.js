/* ZERO PROTOCOL · 20 chapters, shared level helpers and registry (1000 nodes) */
(function (global) {
  'use strict';
  var ZP = global.ZP = global.ZP || {};

  ZP.CHAPTERS = [
    { id: 1, code: '01', name: '启程 · 综合基础', en: 'FIRST CONTACT', tag: '解码 · 网络 · 密码 · 数据', accent: '#7df9c6',
      blurb: '从 Caesar 广播到 SQL 日志：先用 50 个节点完成安全世界的入门巡礼。' },
    { id: 2, code: '02', name: '深入 · 数据与防线', en: 'DEEP WATER', tag: '隐写 · 防火墙 · 算法 · 幽灵', accent: '#5ad8ff',
      blurb: '第一季的剩余节点：数据废墟、防火墙要塞、算法熔炉与幽灵协议。' },
    { id: 3, code: '03', name: '比特与数制', en: 'BIT & RADIX', tag: '进制 · 补码 · 海明码 · 校验', accent: '#5ce1e6',
      blurb: '计算机只认识 0 和 1。在二进制、十六进制、补码与纠错码之间自由切换。' },
    { id: 4, code: '04', name: '古典密码学', en: 'CLASSICAL CIPHERS', tag: '凯撒 · 仿射 · 栅栏 · 培根 · 频率', accent: '#c6a0ff',
      blurb: '在计算机出现之前，密码学家已经发明了换位、替换与频率分析。' },
    { id: 5, code: '05', name: '现代密码与完整性', en: 'CRYPTO & INTEGRITY', tag: 'XOR · 校验和 · 密码锁 · 哈希思维', accent: '#a78bfa',
      blurb: '对称密钥、校验和、完整性校验与穷举困难性——现代密码学的直觉从这里开始。' },
    { id: 6, code: '06', name: '网络侦察', en: 'NETWORK RECON', tag: '端口 · 服务指纹 · DNS · Shell', accent: '#4cc9f0',
      blurb: '扫描、指纹识别、域名解析与命令行：像侦察员一样读懂网络。' },
    { id: 7, code: '07', name: '路由与子网', en: 'ROUTING & SUBNETS', tag: 'CIDR · 最长前缀匹配 · 最短路', accent: '#5ad8ff',
      blurb: '数据包如何跨越一张网？子网划分、路由表最长前缀匹配与路径规划。' },
    { id: 8, code: '08', name: '协议与数据包', en: 'PROTOCOLS', tag: 'TCP 序号 · 日志 · 管道 · 数据包', accent: '#60a5fa',
      blurb: '序号、流水线、命令行工具与协议细节：从比特流还原真实发生的故事。' },
    { id: 9, code: '09', name: 'Web 与取证', en: 'WEB FORENSICS', tag: 'DevTools · HTTP · 正则 · 隐写', accent: '#ff9b6e',
      blurb: '浏览器既是攻击面也是取证现场：源码、响应头、控制台、正则与像素都不会说谎。' },
    { id: 10, code: '10', name: '数据库与查询', en: 'DATABASE', tag: 'SQL · 条件 · 排序 · 聚合 · 分组', accent: '#ffd166',
      blurb: '在海量日志里只取需要的那几行：从 WHERE 到 GROUP BY 与聚合函数。' },
    { id: 11, code: '11', name: '数据隐写', en: 'STEGANOGRAPHY', tag: 'LSB · 频率 · 校验和 · 编码层', accent: '#8effa8',
      blurb: '秘密不只藏在文字里，也藏在像素最低位、字母频率与多层编码的缝隙中。' },
    { id: 12, code: '12', name: '逻辑门与电路', en: 'LOGIC CIRCUITS', tag: '布尔门 · 真值表 · 补码 · 海明码', accent: '#ffe066',
      blurb: '用与或非异或搭出可复现的判断机器，再用硬件纠错码守护每一个比特。' },
    { id: 13, code: '13', name: '约束与推理', en: 'CONSTRAINT LOGIC', tag: '数织 · 逻辑网格 · 字母算式 · 扫雷', accent: '#ffa94d',
      blurb: '当线索零散而相互牵制，唯一可靠的方法是把它们变成约束并系统推理。' },
    { id: 14, code: '14', name: '访问控制与防火墙', en: 'ACCESS CONTROL', tag: '首匹配 · 最小权限 · 路由策略', accent: '#ff6f91',
      blurb: '放行谁、拒绝谁、先后顺序如何决定结果——安全策略是一种精确的语言。' },
    { id: 15, code: '15', name: '路径与搜索', en: 'PATHFINDING', tag: '带权图 · 定向搜索 · 机器人 · 依赖', accent: '#b4f8c8',
      blurb: '把问题变成状态与边：BFS、Dijkstra、约束路径和机器人命令编程。' },
    { id: 16, code: '16', name: '算法与优化', en: 'ALGORITHMS', tag: '排序预算 · 最少交换 · 状态空间', accent: '#9dff8f',
      blurb: '不仅要解出来，还要在有限交换与步数预算内找到足够好的解。' },
    { id: 17, code: '17', name: '幽灵协议', en: 'GHOST PROTOCOL', tag: '隐写 · 编码层 · DNS · 校验', accent: '#a9a7ff',
      blurb: '当对手把口令拆散在像素、域名链、校验和与开发者工具里，你需要全域视野。' },
    { id: 18, code: '18', name: '零日对抗', en: 'ZERO-DAY DEFENSE', tag: '综合防火墙 · 逻辑 · 数织 · 迷宫', accent: '#ff8a80',
      blurb: '多种机制叠加的高压关卡：每一步都要同时满足安全、效率与正确性。' },
    { id: 19, code: '19', name: '系统深渊', en: 'SYSTEM ABYSS', tag: '海明码 · 补码 · 路由 · 约束 · 隐写', accent: '#ff6fb5',
      blurb: '更长的链路、更少的提示、更紧的预算，把前面学到的工具组合起来。' },
    { id: 20, code: '20', name: '零号终局', en: 'FINAL PROTOCOL', tag: '综合试炼 · 原始终章 · 零号核心', accent: '#ff5f6d',
      blurb: '最后的 50 个节点：42 道综合试炼，随后回到零日深渊的八道原始终章，直面零号核心。' }
  ];

  var rawLevels = [];
  var helpers = {};

  ZP.addLevel = function (cfg) {
    rawLevels.push(cfg);
    return cfg;
  };

  ZP.getRawLevels = function () { return rawLevels.slice(); };

  function relaxLegacyCopy(out, origId) {
    if (origId > 100) return;
    out.en = String(out.en || '').replace(/CHAPTER \d+ CHECKPOINT/g, 'STAGE CHECKPOINT');
    out.brief = String(out.brief || '')
      .replace(/第[一二三四五六七八九]章结业考核/g, '阶段综合考核')
      .replace(/最终章里的/g, '深处关卡的');
    out.task = String(out.task || '').replace(/第[一二三四五六七八九]章/g, '这一阶段');
    if (Array.isArray(out.hints)) {
      out.hints = out.hints.map(function (h) {
        return String(h).replace(/第[一二三四五六七八九]章/g, '这一阶段').replace(/最终章/g, '深层章节');
      });
    }
  }

  ZP.finalizeLevels = function () {
    var built = [];
    var byId = {};
    rawLevels.forEach(function (src) {
      var origId = Number(src.id);
      var out = {};
      Object.keys(src).forEach(function (k) { out[k] = src[k]; });
      out.hints = Array.isArray(src.hints) ? src.hints.slice() : [];
      var newId = (!src.generated && origId >= ZP.LEGACY_FINAL_FROM && origId <= ZP.LEGACY_FINAL_TO) ? origId + ZP.LEGACY_FINAL_SHIFT : origId;
      out.id = newId;
      out.origId = origId;
      out.legacy = !src.generated;
      out.chapter = Math.ceil(newId / ZP.CHAPTER_SIZE);
      out.localNo = ((newId - 1) % ZP.CHAPTER_SIZE) + 1;
      out.difficulty = src.difficulty || Math.min(5, Math.max(1, Math.ceil(newId / 200)));
      if (!src.generated) relaxLegacyCopy(out, origId);
      var legacyNote = (!src.generated && ZP.KNOWLEDGE) ? ZP.KNOWLEDGE[origId] : null;
      out.knowledge = src.knowledge || legacyNote || (src.generated ? '' : null);
      out.extract = ZP.ANSWER_ENGINES.indexOf(out.engine) !== -1;
      built.push(out);
    });
    built.sort(function (a, b) { return a.id - b.id; });
    built.forEach(function (lvl) { byId[lvl.id] = lvl; });
    ZP.LEVELS = built;
    ZP.LEVEL_BY_ID = byId;
    ZP.LEVEL_COUNT = built.length;
    return built;
  };

  // Engines whose main interaction ends with a typed passcode. Metadata only.
  ZP.ANSWER_ENGINES = ['cipher', 'bitlab', 'signal', 'decode', 'source', 'subnet', 'shell', 'sql', 'regex', 'freq', 'pixel', 'checksum', 'radix'];

  function hex2(n) {
    var h = (n & 255).toString(16).toUpperCase();
    return h.length < 2 ? '0' + h : h;
  }

  helpers.hex2 = hex2;
  helpers.caesarEnc = function (plain, shift) { return ZP.caesar(plain, shift); };
  helpers.atbashEnc = function (plain) { return ZP.atbash(plain); };
  helpers.affineEnc = function (plain, a, b) { return ZP.affine(plain, a, b); };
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

  helpers.checksumPack = function (prefix, solution, mode, charset) {
    charset = charset || '0123456789ABCDEF';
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
