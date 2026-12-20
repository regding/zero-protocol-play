/* ZERO PROTOCOL · chapter plans, modifiers, gauntlets, arcade pools and finalization (1000 nodes) */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var G = ZP.GEN = ZP.GEN || {};
  var sh = G.shuffle, pick = G.pick, gi = G.int;

  // Regular generated levels per chapter. Each of chapters 03–19 also receives one Boss Gauntlet at its last slot;
  // chapter 20 has 41 regular generated levels + 1 gauntlet (nodes 951–992), then the 8 legacy finale nodes 993–1000.
  var PLANS = {
    3: [['radix', 14], ['hamming', 12], ['bitlab', 10], ['checksum', 8], ['mastermind', 5]],
    4: [['cipher', 24], ['freq', 10], ['decode', 8], ['signal', 7]],
    5: [['cipher', 8], ['freq', 9], ['bitlab', 8], ['checksum', 10], ['mastermind', 8], ['radix', 6]],
    6: [['ports', 13], ['dns', 12], ['shell', 10], ['subnet', 8], ['source', 6]],
    7: [['route', 16], ['subnet', 12], ['graph', 11], ['firewall', 10]],
    8: [['sequence', 14], ['dns', 10], ['shell', 8], ['ports', 8], ['decode', 5], ['source', 4]],
    9: [['source', 12], ['regex', 14], ['pixel', 8], ['decode', 6], ['shell', 5], ['sql', 4]],
    10: [['sql', 27], ['regex', 12], ['sort', 6], ['checksum', 4]],
    11: [['pixel', 16], ['freq', 10], ['checksum', 8], ['hamming', 6], ['decode', 6], ['radix', 3]],
    12: [['circuit', 18], ['lights', 12], ['radix', 8], ['hamming', 7], ['mastermind', 4]],
    13: [['nonogram', 16], ['zebra', 12], ['alphametic', 10], ['mines', 6], ['choice', 5]],
    14: [['firewall', 20], ['route', 10], ['subnet', 8], ['ports', 6], ['shell', 5]],
    15: [['graph', 18], ['maze', 18], ['sequence', 8], ['route', 5]],
    16: [['sort', 16], ['nonogram', 8], ['graph', 10], ['maze', 10], ['mastermind', 5]],
    17: [['pixel', 10], ['freq', 8], ['source', 8], ['decode', 8], ['dns', 6], ['hamming', 5], ['checksum', 4]],
    18: [['firewall', 10], ['circuit', 10], ['nonogram', 8], ['alphametic', 6], ['zebra', 4], ['maze', 8], ['mines', 3]],
    19: [['hamming', 8], ['radix', 8], ['route', 8], ['dns', 6], ['zebra', 4], ['nonogram', 6], ['lights', 6], ['freq', 3]],
    20: [['mastermind', 4], ['firewall', 6], ['circuit', 6], ['maze', 6], ['freq', 4], ['pixel', 4], ['sql', 5], ['regex', 4], ['alphametic', 1], ['zebra', 1]]
  };
  var FAST_ENGINES = { cipher: 1, bitlab: 1, signal: 1, decode: 1, hamming: 1, radix: 1, checksum: 1, route: 1, dns: 1, subnet: 1, sequence: 1, source: 1, shell: 1, regex: 1, pixel: 1, freq: 1, mastermind: 1, ports: 1, sort: 1 };

  function modifierFor(id, engine, chapter) {
    if (engine === 'gauntlet') return { type: 'boss', label: 'BOSS · 3 阶段连战' };
    if (id % 17 === 0) return { type: 'alert', maxErrors: id > 650 ? 2 : 3, label: '警报模式 · ' + (id > 650 ? 2 : 3) + ' 次失误触发重置' };
    if (id % 13 === 0) return { type: 'blind', label: '盲解模式 · 提示禁用' };
    if (id % 9 === 0) {
      var base = FAST_ENGINES[engine] ? 80 : 160;
      if (chapter >= 17 && FAST_ENGINES[engine]) base = 70;
      return { type: 'timed', seconds: base + (id % 3) * 15, label: '限时入侵 · ' + (base + (id % 3) * 15) + ' 秒' };
    }
    return null;
  }

  function generateCampaign() {
    var engineSeen = {};
    var count = 0;
    Object.keys(PLANS).map(Number).sort(function (a, b) { return a - b; }).forEach(function (chapter) {
      var plan = PLANS[chapter];
      var wantRegular = chapter === 20 ? 41 : 49;
      var queue = [];
      plan.forEach(function (pair) { for (var i = 0; i < pair[1]; i++) queue.push(pair[0]); });
      if (queue.length !== wantRegular) throw new Error('chapter ' + chapter + ' plan has ' + queue.length + ' regular levels, expected ' + wantRegular);
      queue = sh(ZP.makeRng(chapter * 7919 + 13), queue);
      queue.push('gauntlet');
      queue.forEach(function (engine, pos) {
        var id = (chapter - 1) * ZP.CHAPTER_SIZE + pos + 1;
        if (id < 101 || id > 992) throw new Error('generated id out of range: ' + id);
        var seq = engineSeen[engine] || 0;
        engineSeen[engine] = seq + 1;
        var ctx = { id: id, chapter: chapter, pos: pos, seq: seq, rng: G.rngFor(id, 31), engine: engine };
        var part = G[engine](ctx);
        if (!part || !part.data || part.answer == null || !part.title || !part.brief || !part.task || !Array.isArray(part.hints) || part.hints.length !== 3) {
          throw new Error('generator "' + engine + '" returned an invalid level for id ' + id);
        }
        var lvl = {
          id: id, generated: true, title: part.title, en: part.en || G.LEVEL_ENGINE_NAMES[engine], engine: engine,
          brief: part.brief, task: part.task, hints: part.hints, data: part.data, answer: String(part.answer),
          knowledge: part.knowledge || G.LEVEL_ENGINE_NAMES[engine] + ' 训练节点。'
        };
        if (part.accept) lvl.accept = part.accept;
        var mod = modifierFor(id, engine, chapter);
        if (mod) lvl.modifier = mod;
        ZP.addLevel(lvl);
        count++;
      });
    });
    return { count: count, engineSeen: engineSeen };
  }

  // 60-second Rush / Daily quick-task pool
  function buildRushTasks() {
    var defs = [
      ['cipher', 0], ['cipher', 0], ['bitlab', 0], ['bitlab', 1], ['decode', 4], ['decode', 6],
      ['hamming', 0], ['hamming', 6], ['radix', 0], ['radix', 1], ['radix', 2], ['radix', 3],
      ['checksum', 0], ['checksum', 1], ['subnet', 2], ['subnet', 4], ['route', 0], ['dns', 0],
      ['sequence', 0], ['shell', 0], ['shell', 1], ['shell', 2], ['signal', 0], ['signal', 1],
      ['pixel', 1], ['regex', 0], ['regex', 3]
    ];
    var tasks = [];
    defs.forEach(function (def, i) {
      var engine = def[0], seq = def[1];
      var ctx = { id: 9000 + i, chapter: 3, pos: 0, seq: seq, rng: G.rngFor(9000 + i, 97), engine: engine };
      var part = null, tries = 0;
      while (!part && tries++ < 5) {
        try { var p = G[engine](ctx); if (p && p.data && p.answer != null) part = p; } catch (e) { part = null; }
        ctx.seq += 2; ctx.id += 1;
      }
      if (!part) return;
      tasks.push({
        id: 9000 + i, engine: engine, title: part.title, prompt: part.task, data: part.data,
        answer: String(part.answer), accept: part.accept || [], knowledge: part.knowledge || ''
      });
    });
    return tasks;
  }

  G.dateString = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + G.pad(d.getMonth() + 1, 2) + '-' + G.pad(d.getDate(), 2);
  };
  G.dailyTasks = function (dateString, pool) {
    pool = pool || ZP.RUSH_TASKS || [];
    if (!pool.length) return [];
    var seed = 2166136261 >>> 0;
    for (var i = 0; i < dateString.length; i++) { seed ^= dateString.charCodeAt(i); seed = Math.imul(seed, 16777619); }
    var rng = ZP.makeRng(seed >>> 0 || 1);
    var idxs = pool.map(function (_, i) { return i; });
    idxs = G.shuffle(rng, idxs);
    return idxs.slice(0, Math.min(5, idxs.length)).map(function (i) { return pool[i]; });
  };

  if (ZP.GEN_LIBS) {
    var info = generateCampaign();
    ZP.finalizeLevels();
    ZP.RUSH_TASKS = buildRushTasks();
    ZP.__GEN_STATS = { generated: info.count, engineSeen: info.engineSeen, total: ZP.LEVELS.length, rushTasks: ZP.RUSH_TASKS.length };
    if (ZP.LEVELS.length !== ZP.TOTAL_LEVELS) {
      if (global.console && console.error) console.error('[ZERO PROTOCOL] level count mismatch: expected ' + ZP.TOTAL_LEVELS + ', got ' + ZP.LEVELS.length);
    }
  }

})(typeof window !== 'undefined' ? window : globalThis);
