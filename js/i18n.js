/* ZERO PROTOCOL · bilingual runtime (zh / en): language state, chapter & engine metadata, level data localization, DOM translator */
(function (global) {
  'use strict';
  var ZP = global.ZP = global.ZP || {};
  var LANG_KEY = 'zero-protocol.lang.v1';
  var ZH_RE = /[\u3400-\u9fff]/;
  ZP.lang = 'zh';
  ZP.LANG_KEY = LANG_KEY;
  ZP.hasChinese = function (s) { return ZH_RE.test(String(s == null ? '' : s)); };

  ZP.loadLang = function (storage) {
    try {
      var v = storage && storage.getItem(LANG_KEY);
      if (v === 'en' || v === 'zh') ZP.lang = v;
    } catch (e) {}
    return ZP.lang;
  };
  ZP.saveLang = function (storage) {
    try { if (storage) storage.setItem(LANG_KEY, ZP.lang); } catch (e) {}
  };
  ZP.setLang = function (lang) {
    ZP.lang = lang === 'en' ? 'en' : 'zh';
    return ZP.lang;
  };
  /* inline bilingual pick: ZP.pick('中文', 'English') */
  ZP.pick = function (zh, en) { return ZP.lang === 'en' ? en : zh; };

  /* ------------------------------------------------------------------ *
   * chapter metadata (English names / tags / blurbs)
   * ------------------------------------------------------------------ */
  var CHAPTER_EN = {
    1: { name: 'First Contact', tag: 'Decoding · Network · Ciphers · Data', blurb: 'From the Caesar broadcast to SQL logs: complete a 50-node tour of the security world.' },
    2: { name: 'Deep Water', tag: 'Stego · Firewall · Algorithms · Ghosts', blurb: 'The rest of the first season: data ruins, firewall fortress, algorithm forge and ghost protocol.' },
    3: { name: 'Bit & Radix', tag: 'Bases · Two\'s complement · Hamming · Checksums', blurb: 'Computers only know 0 and 1. Switch freely between binary, hex, two\'s complement and error-correcting codes.' },
    4: { name: 'Classical Ciphers', tag: 'Caesar · Affine · Rail fence · Bacon · Frequency', blurb: 'Long before computers, cryptographers invented transposition, substitution and frequency analysis.' },
    5: { name: 'Crypto & Integrity', tag: 'XOR · Checksums · Code locks · Hash thinking', blurb: 'Symmetric keys, checksums, integrity checks and brute-force hardness — modern crypto intuition starts here.' },
    6: { name: 'Network Recon', tag: 'Ports · Service fingerprints · DNS · Shell', blurb: 'Scan, fingerprint, resolve names and work the command line: read a network like a scout.' },
    7: { name: 'Routing & Subnets', tag: 'CIDR · Longest prefix match · Shortest path', blurb: 'How does a packet cross a network? Subnetting, longest-prefix-match routing and path planning.' },
    8: { name: 'Protocols', tag: 'TCP sequence · Logs · Pipelines · Packets', blurb: 'Sequence numbers, pipelines, command-line tools and protocol details: reconstruct what really happened from the bits.' },
    9: { name: 'Web Forensics', tag: 'DevTools · HTTP · Regex · Steganography', blurb: 'The browser is both attack surface and crime scene: source, headers, console, regex and pixels never lie.' },
    10: { name: 'Database', tag: 'SQL · WHERE · ORDER BY · Aggregates · GROUP BY', blurb: 'Take only the rows you need from massive logs: from WHERE to GROUP BY and aggregate functions.' },
    11: { name: 'Steganography', tag: 'LSB · Frequency · Checksums · Encoding layers', blurb: 'Secrets hide not only in text, but in the least significant bits of pixels, letter frequencies and stacked encodings.' },
    12: { name: 'Logic Circuits', tag: 'Boolean gates · Truth tables · Two\'s complement · Hamming', blurb: 'Build reproducible decision machines from AND/OR/NOT/XOR, then guard every bit with hardware error correction.' },
    13: { name: 'Constraint Logic', tag: 'Nonogram · Logic grid · Alphametic · Mines', blurb: 'When clues are scattered and entangled, the only reliable method is turning them into constraints and reasoning systematically.' },
    14: { name: 'Access Control', tag: 'First match · Least privilege · Routing policy', blurb: 'Who gets in, who gets blocked, and how order changes the outcome — security policy is a precise language.' },
    15: { name: 'Pathfinding', tag: 'Weighted graphs · Directed search · Robots · Dependencies', blurb: 'Turn problems into states and edges: BFS, Dijkstra, constrained paths and robot command programming.' },
    16: { name: 'Algorithms', tag: 'Sort budgets · Minimum swaps · State space', blurb: 'Not just solve it — find a good enough solution within the swap and step budgets.' },
    17: { name: 'Ghost Protocol', tag: 'Stego · Encoding layers · DNS · Checksums', blurb: 'When the enemy scatters the passcode across pixels, domain chains, checksums and DevTools, you need full-spectrum vision.' },
    18: { name: 'Zero-Day Defense', tag: 'Combined firewalls · Logic · Nonograms · Mazes', blurb: 'High-pressure levels that stack multiple mechanics: satisfy security, efficiency and correctness at once.' },
    19: { name: 'System Abyss', tag: 'Hamming · Two\'s complement · Routing · Constraints · Stego', blurb: 'Longer chains, fewer hints and tighter budgets: combine every tool you have learned.' },
    20: { name: 'Final Protocol', tag: 'Final trials · The original finale · Zero Core', blurb: 'The last 50 nodes: 42 combined trials, then the eight original finale nodes from the Zero-Day Abyss and the Zero Core itself.' }
  };
  ZP.chapterMeta = function (c) {
    if (!c) return c;
    if (ZP.lang !== 'en') return c;
    var e = CHAPTER_EN[c.id] || {};
    var out = {};
    Object.keys(c).forEach(function (k) { out[k] = c[k]; });
    out.name = e.name || c.en || c.name;
    out.tag = e.tag || c.tag;
    out.blurb = e.blurb || c.blurb;
    return out;
  };

  /* ------------------------------------------------------------------ *
   * engine labels
   * ------------------------------------------------------------------ */
  var ENGINE_ZH = {
    cipher: '密码破译 · CIPHER', bitlab: '比特实验室 · BITLAB', signal: '摩斯信号 · MORSE',
    decode: '编码拆解 · DECODER', source: '页面溯源 · DEVTOOLS', ports: '端口探测 · PORTS',
    sequence: '序列重组 · SEQUENCE', subnet: '子网计算 · SUBNET', graph: '路由规划 · ROUTING',
    firewall: '防火墙策略 · FIREWALL', circuit: '逻辑电路 · CIRCUIT', mastermind: '密码锁 · MASTERMIND',
    mines: '污染扇区 · MEMORY MINES', lights: '灯阵 · LIGHTS OUT', choice: '证据判定 · DEDUCTION',
    sql: '数据查询 · SQL', regex: '规则过滤 · REGEX', sort: '最小交换 · SORT',
    maze: '机器人路径 · MAZE', freq: '频率分析 · FREQUENCY', checksum: '校验和伪造 · CHECKSUM',
    pixel: '像素隐写 · PIXEL LSB', shell: '终端命令 · SHELL', final: '零号核心 · FINAL CORE',
    hamming: '海明纠错 · HAMMING', radix: '进制与补码 · RADIX', route: '最长前缀匹配 · ROUTE',
    dns: '域名解析链 · DNS', nonogram: '数织 · NONOGRAM', alphametic: '字母算式 · ALPHAMETIC',
    zebra: '逻辑网格 · LOGIC GRID', gauntlet: 'Boss 连战 · GAUNTLET'
  };
  var ENGINE_EN = {
    cipher: 'Cipher Wheel · CIPHER', bitlab: 'Bit Lab · BITLAB', signal: 'Morse Signal · MORSE',
    decode: 'Decoder Stack · DECODER', source: 'DevTools Trace · DEVTOOLS', ports: 'Port Probe · PORTS',
    sequence: 'Sequence Builder · SEQUENCE', subnet: 'Subnet Calc · SUBNET', graph: 'Route Planner · ROUTING',
    firewall: 'Firewall Policy · FIREWALL', circuit: 'Logic Circuit · CIRCUIT', mastermind: 'Code Lock · MASTERMIND',
    mines: 'Memory Mines · MINES', lights: 'Lights Out · LIGHTS OUT', choice: 'Evidence Verdict · DEDUCTION',
    sql: 'Data Query · SQL', regex: 'Rule Filter · REGEX', sort: 'Minimum Swaps · SORT',
    maze: 'Robot Path · MAZE', freq: 'Frequency Analysis · FREQUENCY', checksum: 'Checksum Forge · CHECKSUM',
    pixel: 'Pixel Stego · PIXEL LSB', shell: 'Terminal Command · SHELL', final: 'Zero Core · FINAL CORE',
    hamming: 'Hamming ECC · HAMMING', radix: 'Radix & Two\'s Complement · RADIX', route: 'Longest Prefix Match · ROUTE',
    dns: 'DNS Resolution Chain · DNS', nonogram: 'Nonogram · NONOGRAM', alphametic: 'Alphametic · ALPHAMETIC',
    zebra: 'Logic Grid · LOGIC GRID', gauntlet: 'Boss Gauntlet · GAUNTLET'
  };
  ZP.engineLabel = function (name) {
    var map = ZP.lang === 'en' ? ENGINE_EN : ENGINE_ZH;
    return map[name] || name;
  };
  ZP.modifierLabel = function (m) {
    if (!m) return '';
    if (ZP.lang === 'en') {
      if (m.type === 'timed') return 'Timed Hack · ' + m.seconds + 's';
      if (m.type === 'alert') return 'Alert Mode · resets after ' + m.maxErrors + ' errors';
      if (m.type === 'blind') return 'Blind Mode · hints disabled';
      if (m.type === 'boss') return 'BOSS · 3-stage gauntlet';
    }
    return m.label || '';
  };

  /* ------------------------------------------------------------------ *
   * machine-translated text dictionary (loaded from js/i18n-text.js)
   * ------------------------------------------------------------------ */
  function dict() { return ZP.TEXT_EN || {}; }
  var phraseIndex = null, phraseSize = -1;
  function buildIndex() {
    var d = dict();
    var keys = Object.keys(d);
    if (phraseIndex && phraseSize === keys.length) return phraseIndex;
    var idx = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], v = d[k];
      if (!k || typeof v !== 'string' || v === k) continue;
      if (!ZH_RE.test(k)) continue;
      var coreK = k.trim();
      if (coreK.length < 2 && coreK.length === k.length) continue; // pure single-char keys are exact-match only
      if (k.length > 120) continue;
      var ch = k.charAt(0);
      (idx[ch] = idx[ch] || []).push(k);
    }
    Object.keys(idx).forEach(function (ch) { idx[ch].sort(function (a, b) { return b.length - a.length; }); });
    phraseIndex = idx; phraseSize = keys.length;
    return idx;
  }
  var looseCache = {};
  function looseReplace(str) {
    if (looseCache[str] != null) return looseCache[str];
    var idx = buildIndex();
    var out = '', i = 0, n = str.length;
    while (i < n) {
      var cands = idx[str.charAt(i)], matched = null;
      if (cands) {
        for (var k = 0; k < cands.length; k++) { if (str.startsWith(cands[k], i)) { matched = cands[k]; break; } }
      }
      if (matched) { out += dict()[matched]; i += matched.length; }
      else { out += str.charAt(i); i++; }
    }
    if (Object.keys(looseCache).length > 4000) looseCache = {};
    looseCache[str] = out;
    return out;
  }
  function fieldText(s) {
    if (typeof s !== 'string' || !ZH_RE.test(s)) return s;
    var d = dict();
    if (d[s] != null) return d[s];
    var t = s.trim();
    if (d[t] != null) return d[t];
    return looseReplace(s);
  }
  ZP.trField = fieldText;
  ZP.trText = function (raw) {
    if (typeof raw !== 'string' || !ZH_RE.test(raw)) return raw;
    var d = dict();
    if (d[raw] != null) return d[raw];
    var lead = (raw.match(/^\s*/) || [''])[0], trail = (raw.match(/\s*$/) || [''])[0];
    var core = raw.trim();
    if (d[core] != null) return lead + d[core] + trail;
    return looseReplace(raw);
  };
  ZP.dictCount = function () { return Object.keys(dict()).length; };

  /* ------------------------------------------------------------------ *
   * level & data localization (swaps in place, keeps zh originals)
   * ------------------------------------------------------------------ */
  function trAny(v) {
    if (typeof v === 'string') return ZH_RE.test(v) ? fieldText(v) : v;
    if (Array.isArray(v)) { var a = new Array(v.length); for (var i = 0; i < v.length; i++) a[i] = trAny(v[i]); return a; }
    if (v && typeof v === 'object') {
      var out = {};
      Object.keys(v).forEach(function (k) { out[ZH_RE.test(k) ? fieldText(k) : k] = trAny(v[k]); });
      return out;
    }
    return v;
  }
  function localizeData(engine, data) {
    var out = trAny(data);
    if (engine === 'zebra' && out && Array.isArray(out.attrs) && Array.isArray(out.clues)) {
      var labelByKey = {};
      out.attrs.forEach(function (a) { labelByKey[a.key] = a.label || a.key; });
      out.clues.forEach(function (c) {
        var attrLabel = labelByKey[c.attr] || c.attr || 'attribute';
        if (c.type === 'is') c.text = c.person + '\'s ' + attrLabel + ' is "' + c.value + '".';
        else if (c.type === 'not') c.text = c.person + '\'s ' + attrLabel + ' is not "' + c.value + '".';
        else if (c.type === 'same') c.text = c.person + '\'s ' + attrLabel + ' is "' + c.value + '", and they use "' + c.value2 + '".';
        else if (c.type === 'left' || c.type === 'before') c.text = c.person + ' is before ' + (c.person2 || c.other || c.value2 || '?') + '.';
      });
    }
    if (engine === 'gauntlet' && out && Array.isArray(out.stages)) {
      out.stages.forEach(function (st) {
        if (st && st.data && typeof st.data === 'object') st.data = localizeData(st.engine, st.data);
      });
    }
    return out;
  }
  ZP.localizeData = localizeData;

  function snapshot(lvl) {
    return { title: lvl.title, en: lvl.en, brief: lvl.brief, task: lvl.task, hints: (lvl.hints || []).slice(), knowledge: lvl.knowledge, data: lvl.data };
  }
  function buildEn(lvl) {
    var zh = lvl._zh;
    return {
      title: fieldText(zh.title), en: fieldText(zh.en), brief: fieldText(zh.brief), task: fieldText(zh.task),
      hints: (zh.hints || []).map(fieldText), knowledge: fieldText(zh.knowledge),
      data: localizeData(lvl.engine, zh.data)
    };
  }
  function applyTo(target, src) {
    target.title = src.title; target.en = src.en; target.brief = src.brief; target.task = src.task;
    target.hints = src.hints.slice(); target.knowledge = src.knowledge; target.data = src.data;
  }
  ZP.applyLanguage = function (lang) {
    ZP.setLang(lang || ZP.lang);
    var L = ZP.lang;
    (ZP.LEVELS || []).forEach(function (lvl) {
      if (!lvl._zh) lvl._zh = snapshot(lvl);
      if (L === 'en') {
        if (!lvl._en) lvl._en = buildEn(lvl);
        applyTo(lvl, lvl._en);
      } else {
        applyTo(lvl, lvl._zh);
      }
    });
    (ZP.RUSH_TASKS || []).forEach(function (t) {
      if (!t._zh) t._zh = { title: t.title, prompt: t.prompt, knowledge: t.knowledge, data: t.data };
      if (!t._en) t._en = { title: fieldText(t._zh.title), prompt: fieldText(t._zh.prompt), knowledge: fieldText(t._zh.knowledge), data: trAny(t._zh.data) };
      var src = L === 'en' ? t._en : t._zh;
      t.title = src.title; t.prompt = src.prompt; t.knowledge = src.knowledge; t.data = src.data;
    });
    return L;
  };

  /* ------------------------------------------------------------------ *
   * DOM translator for engine-generated UI fragments in English mode
   * ------------------------------------------------------------------ */
  var domObserver = null;
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  function translateTextNode(node) {
    if (ZP.lang !== 'en' || !node) return;
    var v = node.nodeValue;
    if (!v || !ZH_RE.test(v)) return;
    var t = ZP.trText(v);
    if (t !== v) node.nodeValue = t;
  }
  function translateAttr(el, name) {
    if (ZP.lang !== 'en' || !el || !el.getAttribute) return;
    var v = el.getAttribute(name);
    if (!v || !ZH_RE.test(v)) return;
    var t = ZP.trText(v);
    if (t !== v) el.setAttribute(name, t);
  }
  function walkDom(node) {
    if (!node) return;
    if (node.nodeType === 3) { translateTextNode(node); return; }
    if (node.nodeType !== 1) return;
    if (SKIP_TAGS[node.tagName]) return;
    translateAttr(node, 'placeholder'); translateAttr(node, 'title'); translateAttr(node, 'aria-label');
    var child = node.firstChild;
    while (child) { walkDom(child); child = child.nextSibling; }
  }
  ZP.localizeDom = walkDom;
  ZP.disconnectDomTranslator = function () {
    if (domObserver) { try { domObserver.disconnect(); } catch (e) {} domObserver = null; }
  };
  ZP.installDomTranslator = function (roots) {
    ZP.disconnectDomTranslator();
    if (ZP.lang !== 'en') return;
    if (typeof global.MutationObserver !== 'function') { (roots || []).forEach(walkDom); return; }
    var obs = new global.MutationObserver(function (muts) {
      if (ZP.lang !== 'en') return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) walkDom(m.addedNodes[j]); }
        else if (m.type === 'characterData') translateTextNode(m.target);
        else if (m.type === 'attributes') translateAttr(m.target, m.attributeName);
      }
      try { obs.takeRecords(); } catch (e) {}
    });
    (roots || []).forEach(function (root) {
      if (!root) return;
      obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
      walkDom(root);
    });
    domObserver = obs;
  };

})(typeof window !== 'undefined' ? window : globalThis);
