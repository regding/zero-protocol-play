/* ZERO PROTOCOL · application shell, flow, persistence and UI */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var doc = global.document;
  var U = ZP.ui;
  var esc = U.esc, rich = U.rich, el = U.el;
  var qs = function (sel) { return doc.querySelector(sel); };
  var qsa = function (sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); };
  var app = doc.getElementById('app');
  var TEST_MODE = /[?&]test=1(?:&|$)/.test(global.location.search || '');

  /* ---------- storage ---------- */
  var storage = (function () {
    try {
      var s = global.localStorage, k = '__zp_probe__';
      s.setItem(k, '1'); s.removeItem(k);
      return s;
    } catch (e) { return null; }
  })();
  var memStore = {};
  if (!storage) {
    storage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; },
      setItem: function (k, v) { memStore[k] = String(v); }
    };
  }

  var state = ZP.loadState(storage);
  if (ZP.audio) ZP.audio.setEnabled(state.sound !== false);

  /* ---------- runtime ---------- */
  var view = 'home';
  var currentLevel = null;
  var session = null;
  var engineHandle = null;
  var arcade = null;
  var cleanups = [];
  var flashTimer = null, toastTimer = null, shakeTimer = null;
  var modalNextId = null;
  var reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  app.innerHTML = '<div id="view-root"></div><div id="modal-root"></div><div id="toast" class="toast" role="status" aria-live="polite"></div>';
  var viewRoot = qs('#view-root');
  var modalRoot = qs('#modal-root');

  /* ---------- icons ---------- */
  var ICONS = {
    arrow: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="7" y="7" width="9" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 13H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    soundOn: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 8h3l4-3v10l-4-3H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 7.2c1.5 1.7 1.5 4 0 5.6M15.5 5c2.5 2.8 2.5 7.2 0 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 8h3l4-3v10l-4-3H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 7.5l4.5 5M17.5 7.5l-4.5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.2 4.2 18.2 4.5 18.2 4.5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/></svg>',
    key: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 12h9M17 12v3M20 12v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    soundNone: ''
  };
  function icon(name) { return ICONS[name] || ''; }

  /* ---------- helpers ---------- */
  function pad3(n) { return String(n).padStart(3, '0'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtTime(s) { return ZP.formatDuration(s); }

  var ENGINE_LABELS = {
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
  function engineLabel(name) { return ENGINE_LABELS[name] || name; }

  function chapterOf(lvl) { return ZP.CHAPTERS[lvl.chapter - 1]; }
  function knowledgeFor(lvl) {
    return lvl.knowledge || (ZP.KNOWLEDGE && ZP.KNOWLEDGE[lvl.id]) || '每一条安全规则背后，都是对真实攻击面的理解。';
  }
  function clearedCount() { return ZP.clearedCount(state); }
  function totalStars() { return ZP.totalStars(state); }
  function nextNodeId() {
    for (var i = 1; i <= ZP.TOTAL_LEVELS; i++) if (!ZP.isCleared(state, i)) return i;
    return ZP.TOTAL_LEVELS;
  }
  function nextKeyDisplay() {
    if (clearedCount() >= ZP.TOTAL_LEVELS) return 'ZERO-ROOT-108';
    var h = ZP.highestCleared(state);
    return h >= 1 ? ZP.levelKey(h) : 'ROOT-0000';
  }
  function chapterStats(chapterId) {
    var levels = ZP.LEVELS.filter(function (l) { return l.chapter === chapterId; });
    var cleared = 0, stars = 0;
    levels.forEach(function (l) {
      if (ZP.isCleared(state, l.id)) { cleared++; stars += state.cleared[l.id].stars || 0; }
    });
    return { total: levels.length, cleared: cleared, stars: stars };
  }
  function chapterStatus(chapterId) {
    var cs = chapterStats(chapterId);
    if (cs.cleared === cs.total) return { key: 'done', label: '已攻破' };
    if (cs.cleared > 0 || ZP.isCleared(state, (chapterId - 1) * ZP.CHAPTER_SIZE) || chapterId === 1) return { key: 'active', label: '进行中' };
    return { key: 'locked', label: '未解锁' };
  }
  function recentKeychain(limit) {
    var rows = [];
    for (var n = ZP.TOTAL_LEVELS; n >= 1 && rows.length < (limit || 3); n--) {
      if (ZP.isCleared(state, n)) rows.push({ id: n, key: ZP.levelKey(n) });
    }
    return rows;
  }
  function starRow(n, max) {
    var html = '';
    for (var i = 0; i < (max || 3); i++) html += '<span class="star' + (i < n ? ' is-on' : '') + '">★</span>';
    return html;
  }
  function difficultyHtml(d) {
    var html = '<span class="difficulty" aria-label="威胁等级 ' + d + ' / 5">';
    for (var i = 1; i <= 5; i++) html += '<i class="' + (i <= d ? 'is-on' : '') + '"></i>';
    html += '<em>THREAT ' + d + '/5</em></span>';
    return html;
  }
  function save() { ZP.saveState(state, storage); }

  /* ---------- arcade records (separate local key, never touches save v2) ---------- */
  var ARCADE_KEY = 'zero-protocol.arcade.v1';
  var arcadeRecord = (function () {
    var base = { rushBest: 0, rushRuns: 0, daily: {} };
    try {
      var raw = JSON.parse(storage.getItem(ARCADE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (isFinite(raw.rushBest) && Number(raw.rushBest) > 0) base.rushBest = Math.floor(Number(raw.rushBest));
        if (isFinite(raw.rushRuns) && Number(raw.rushRuns) > 0) base.rushRuns = Math.floor(Number(raw.rushRuns));
        if (raw.daily && typeof raw.daily === 'object') {
          Object.keys(raw.daily).forEach(function (k) {
            var d = raw.daily[k];
            if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d && isFinite(d.time) && Number(d.time) >= 0) {
              base.daily[k] = { time: Math.floor(Number(d.time)), errors: Math.max(0, Math.floor(Number(d.errors) || 0)) };
            }
          });
        }
      }
    } catch (e) { /* ignore corrupt arcade record */ }
    return base;
  })();
  function saveArcade() { try { storage.setItem(ARCADE_KEY, JSON.stringify(arcadeRecord)); } catch (e) {} }
  function todayStr() {
    if (ZP.GEN && typeof ZP.GEN.dateString === 'function') return ZP.GEN.dateString();
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function modifierChipHtml(lvl) {
    var m = lvl && lvl.modifier;
    if (!m) return '';
    if (m.type === 'timed') return '<span class="chip chip--mod chip--timed">⏱ 限时入侵 · <b id="mod-timer">' + fmtTime(m.seconds) + '</b></span>';
    if (m.type === 'alert') return '<span class="chip chip--mod chip--alert">⚠ 警报模式 · ' + m.maxErrors + ' 次失误重置</span>';
    if (m.type === 'blind') return '<span class="chip chip--mod chip--blind">◈ 盲解模式 · 提示禁用</span>';
    if (m.type === 'boss') return '<span class="chip chip--mod chip--boss">☠ BOSS 连战 · 3 阶段</span>';
    return '';
  }

  function toast(message) {
    var elToast = qs('#toast');
    if (!elToast) return;
    elToast.textContent = message;
    elToast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.classList.remove('is-on'); }, 2400);
  }

  function copyText(text, btn) {
    function done(ok) {
      if (ok) {
        toast('已复制到剪贴板');
        if (btn) {
          if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
          btn.classList.add('is-copied');
          btn.textContent = '已复制 ✓';
          setTimeout(function () {
            if (btn.dataset.origHtml) { btn.innerHTML = btn.dataset.origHtml; btn.classList.remove('is-copied'); }
          }, 1500);
        }
      } else {
        toast('复制失败，请手动选择密钥文本复制。');
      }
    }
    function fallback() {
      try {
        var ta = doc.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        doc.body.appendChild(ta); ta.select();
        var ok = doc.execCommand('copy');
        doc.body.removeChild(ta);
        done(!!ok);
      } catch (e) { done(false); }
    }
    try {
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  /* ---------- top bar ---------- */
  function topbar(active) {
    var soundOn = state.sound !== false;
    return '<header class="topbar">' +
      '<button type="button" class="brand" data-action="home" aria-label="返回零界协议首页">' +
        '<span class="brand-mark" aria-hidden="true">ZP</span>' +
        '<span class="brand-name">ZERO<span>//</span>PROTOCOL</span>' +
      '</button>' +
      '<nav class="topnav" aria-label="主导航">' +
        '<button type="button" class="nav-btn' + (active === 'map' ? ' is-active' : '') + '" data-action="map">节点图</button>' +
        '<span class="topbar-progress" title="已攻破节点">CLEARED <b>' + pad3(clearedCount()) + '</b> / ' + ZP.TOTAL_LEVELS + '</span>' +
        '<button type="button" class="icon-btn" data-action="sound" aria-label="切换音效" title="切换音效">' + icon(soundOn ? 'soundOn' : 'soundOff') + '<span class="hide-sm">音效' + (soundOn ? '开' : '关') + '</span></button>' +
        '<a class="icon-btn" href="https://github.com/regding/zero-protocol" target="_blank" rel="noopener" aria-label="打开 GitHub 仓库">' + icon('github') + '<span class="hide-sm">GitHub</span></a>' +
      '</nav>' +
    '</header>';
  }

  /* ---------- cleanup ---------- */
  function stopTimer() {
    if (session && session.timerId) { clearInterval(session.timerId); session.timerId = null; }
  }
  function cleanupCurrent() {
    stopArcade();
    stopModifier();
    cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanups = [];
    stopTimer();
    clearTimeout(flashTimer);
    clearTimeout(shakeTimer);
    closeModal();
    engineHandle = null;
  }

  /* ---------- home ---------- */
  function renderHome() {
    cleanupCurrent();
    view = 'home'; currentLevel = null; session = null;
    doc.title = '零界协议 ZERO PROTOCOL · 1000 关黑客闯关';
    doc.documentElement.style.setProperty('--accent', '#7df9c6');
    var cleared = clearedCount(), stars = totalStars(), pct = cleared > 0 ? Math.round(cleared / ZP.TOTAL_LEVELS * 100) : 0;
    var cta = cleared === 0 ? '开始入侵' : cleared >= ZP.TOTAL_LEVELS ? '重访零号核心' : '继续入侵 · NODE ' + pad3(nextNodeId());
    var today = todayStr();
    var todayRec = arcadeRecord.daily[today];
    var modCount = 0;
    ZP.LEVELS.forEach(function (l) { if (l.modifier) modCount++; });

    var chapterCards = ZP.CHAPTERS.map(function (c) {
      var cs = chapterStats(c.id), st = chapterStatus(c.id), cpct = Math.round(cs.cleared / cs.total * 100);
      return '<button type="button" class="chapter-preview is-' + st.key + '" style="--ch-accent:' + c.accent + '" data-action="chapter" data-chapter="' + c.id + '">' +
        '<span class="cp-top"><span class="cp-code">CH.' + c.code + '</span><span class="cp-state">' + st.label + '</span></span>' +
        '<span class="cp-name">' + esc(c.name) + '</span>' +
        '<span class="cp-en">' + esc(c.en) + '</span>' +
        '<span class="cp-blurb">' + esc(c.blurb) + '</span>' +
        '<span class="cp-foot"><span class="cp-progress"><i style="width:' + cpct + '%"></i></span><b>' + cs.cleared + '/' + cs.total + '</b><em>' + icon('arrow') + '</em></span>' +
      '</button>';
    }).join('');

    var matrixHtml = '';
    for (var i = 0; i < 3; i++) {
      var line = '';
      for (var j = 0; j < 26; j++) {
        var v = (i * 37 + j * 53 + (cleared + 11) * 17) % 256;
        line += (v < 16 ? '0' : '') + v.toString(16).toUpperCase() + ' ';
      }
      matrixHtml += '<span>' + line + '</span>';
    }

    viewRoot.innerHTML = topbar('home') +
      '<main class="home-page">' +
        '<section class="hero">' +
          '<div class="hero-copy">' +
            '<p class="eyebrow"><span class="pulse-dot"></span> BLACKSITE TRAINING SIMULATION // 1000 NODES</p>' +
            '<h1 class="hero-title"><span class="glitch" data-text="零界协议">零界协议</span></h1>' +
            '<p class="hero-latin">ZERO PROTOCOL <span>//</span> HACKER ASCENT</p>' +
            '<p class="hero-lede">二十个章节，一千道门。从 ASCII、CIDR、TCP、密码学、最长前缀匹配与 DNS 解析链，到防火墙、逻辑门、海明纠错、SQL、正则、数织、字母算式与 LSB 隐写——每关一个真实计算机知识点，破解谜题、提取密钥，再亲手打开下一扇门。</p>' +
            '<div class="hero-cta">' +
              '<button type="button" class="btn btn-primary btn-xl" data-action="continue"><span>' + esc(cta) + '</span>' + icon('arrow') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-xl" data-action="map">查看节点图</button>' +
              '<button type="button" class="btn btn-ghost btn-xl" data-action="rush">⚡ Rush 60s</button>' +
              '<button type="button" class="btn btn-ghost btn-xl" data-action="daily">每日挑战</button>' +
            '</div>' +
            '<div class="hero-stats">' +
              '<div><b>1000</b><span>NODES</span></div>' +
              '<div><b>20</b><span>CHAPTERS</span></div>' +
              '<div><b>31</b><span>MECHANICS</span></div>' +
              '<div><b>' + stars + '</b><span>/ ' + ZP.TOTAL_STARS + ' STARS</span></div>' +
            '</div>' +
          '</div>' +
          '<aside class="hero-console" aria-label="系统状态终端">' +
            '<div class="console-head"><span class="console-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>root@zeroprotocol:~</span><span class="console-live">LIVE</span></div>' +
            '<div class="console-body">' +
              '<p><span class="c-dim">00:13</span> <span class="c-cyan">./init</span> --target zero-core --nodes 1000</p>' +
              '<p><span class="c-ok">[ OK ]</span> cipher / network / logic / data modules loaded</p>' +
              '<p><span class="c-ok">[ OK ]</span> keychain daemon online</p>' +
              '<p><span class="c-dim">&gt;</span> operative progress: <span class="c-amber">' + cleared + ' / ' + ZP.TOTAL_LEVELS + ' cleared</span></p>' +
              '<div class="console-progress"><span>BREACH PROGRESS</span><div class="progress"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>' +
              '<p><span class="c-cyan">&gt;</span> next access key <span class="key-inline">' + esc(nextKeyDisplay()) + '</span></p>' +
              '<div class="console-matrix" aria-hidden="true">' + matrixHtml + '</div>' +
              '<p class="console-cursor"><span class="c-ok">root@zp</span>:<span class="c-cyan">~</span>$ <span class="cursor-block"></span></p>' +
            '</div>' +
          '</aside>' +
        '</section>' +

        '<section class="feature-strip" aria-label="游戏特性">' +
          '<article class="feature-card"><span class="feature-no">/01</span><h3>密钥链推进</h3><p>每攻破一个节点，系统签发下一节点的访问密钥。下一关必须验证这枚密钥，才能接入真正的谜题。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/02</span><h3>31 种交互机制</h3><p>密码轮盘、海明纠错、最长前缀匹配、DNS 解析链、数织、字母算式、逻辑网格、Boss 三阶段连战…… 31 个交互引擎，外加限时、警报、盲解等 ' + modCount + ' 个挑战修饰，玩法和题目机制都在变。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/03</span><h3>真实计算机知识</h3><p>1000 张知识卡覆盖 ASCII、CIDR、TCP、访问控制、逻辑门、SQL、正则、XOR、LSB 隐写、海明码、补码、CNAME 等主题，通关同时补齐网络与安全意识。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/04</span><h3>零依赖 · 离线可玩</h3><p>纯原生 HTML / CSS / JavaScript，没有后端、没有第三方资源。进度、星级与密钥存在本地，双击页面就能开始。</p></article>' +
        '</section>' +

        '<section class="arcade-strip" aria-label="街机模式">' +
          '<article class="arcade-card arcade-card--rush"><div><span class="eyebrow">ARCADE // RUSH 60</span><h3>60 秒突袭</h3><p>限时 60 秒连续快题，3 条命，答对连击加分。历史最高分 <b>' + arcadeRecord.rushBest + '</b> · 已挑战 ' + arcadeRecord.rushRuns + ' 局。</p></div><button type="button" class="btn btn-primary btn-lg" data-action="rush">开始突袭' + icon('arrow') + '</button></article>' +
          '<article class="arcade-card arcade-card--daily"><div><span class="eyebrow">ARCADE // DAILY</span><h3>每日挑战</h3><p>' + esc(today) + ' 固定 5 题连闯，记录今日最佳用时。' + (todayRec ? '今日已通关 · 最佳 <b>' + fmtTime(todayRec.time) + '</b>' : '今日尚未通关。') + '</p></div><button type="button" class="btn btn-ghost btn-lg" data-action="daily">进入今日挑战' + icon('arrow') + '</button></article>' +
        '</section>' +

        '<section class="chapters-preview">' +
          '<div class="section-heading"><div><p class="eyebrow">NODE TOPOLOGY</p><h2>二十个章节，从比特到零号协议</h2></div>' +
            '<button type="button" class="btn btn-ghost" data-action="map">展开节点图' + icon('arrow') + '</button></div>' +
          '<div class="chapter-preview-grid chapter-preview-grid--20">' + chapterCards + '</div>' +
        '</section>' +

        '<footer class="site-footer"><span>ZERO PROTOCOL // 零界协议 · 1000 节点 · 20 章节 · 31 种玩法 · 本地存档</span><span>零依赖静态站 · <a href="https://github.com/regding/zero-protocol" target="_blank" rel="noopener">GitHub ↗</a></span></footer>' +
      '</main>';
    global.scrollTo(0, 0);
  }

  /* ---------- map ---------- */
  function renderMap(anchorChapter) {
    cleanupCurrent();
    view = 'map'; currentLevel = null; session = null;
    doc.title = '节点拓扑 · 零界协议 ZERO PROTOCOL';
    doc.documentElement.style.setProperty('--accent', '#5ad8ff');
    var cleared = clearedCount(), stars = totalStars(), pct = Math.round(cleared / ZP.TOTAL_LEVELS * 100);
    var nextId = nextNodeId();
    var cta = cleared >= ZP.TOTAL_LEVELS ? '重访零号核心' : (cleared === 0 ? '开始入侵 · NODE 001' : '继续入侵 · NODE ' + pad3(nextId));
    var nextChapter = Math.min(ZP.CHAPTER_COUNT, Math.ceil(nextId / ZP.CHAPTER_SIZE));
    var selectedId = Number(anchorChapter) || nextChapter;
    if (!(selectedId >= 1 && selectedId <= ZP.CHAPTER_COUNT)) selectedId = nextChapter;
    var selected = ZP.CHAPTERS[selectedId - 1];

    var tabsHtml = ZP.CHAPTERS.map(function (c) {
      var cs = chapterStats(c.id), st = chapterStatus(c.id);
      var isSel = c.id === selectedId;
      var tabPct = cs.total ? Math.round(cs.cleared / cs.total * 100) : 0;
      return '<button type="button" class="chapter-tab is-' + st.key + (isSel ? ' is-selected' : '') + '" data-action="chapter" data-chapter="' + c.id + '" style="--ch-accent:' + c.accent + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" title="CH.' + c.code + ' ' + esc(c.name) + ' · ' + esc(c.tag) + '">' +
        '<span class="ct-top"><span class="ct-code">CH.' + c.code + '</span><span class="ct-count">' + cs.cleared + '/' + cs.total + (st.key === 'done' ? ' ✓' : '') + '</span></span>' +
        '<span class="ct-name">' + esc(c.name) + '</span>' +
        '<span class="ct-bar"><i style="width:' + tabPct + '%"></i></span>' +
      '</button>';
    }).join('');

    var csSel = chapterStats(selectedId), stSel = chapterStatus(selectedId);
    var tiles = ZP.LEVELS.filter(function (l) { return l.chapter === selectedId; }).map(function (lvl) {
      var ns = ZP.nodeState(state, lvl.id);
      var entered = ZP.isCleared(state, lvl.id);
      var isCurrent = lvl.id === nextId && ns !== 'locked';
      var isBoss = lvl.engine === 'gauntlet' || (lvl.modifier && lvl.modifier.type === 'boss');
      var mark = ns === 'cleared' ? '✓' : ns === 'gate' ? 'KEY' : ns === 'open' ? '▶' : (isBoss ? 'BOSS' : '·');
      var modTxt = lvl.modifier ? ' · ' + lvl.modifier.label : '';
      var aria = '节点 ' + pad3(lvl.id) + '，' + lvl.title + '，' + (ns === 'cleared' ? '已攻破 ' + state.cleared[lvl.id].stars + ' 星' : ns === 'gate' ? '需要访问密钥' : ns === 'open' ? '可进入' : '未解锁');
      return '<button type="button" class="node-tile is-' + ns + (isCurrent ? ' is-current' : '') + (isBoss ? ' is-boss' : '') + '" data-action="node" data-id="' + lvl.id + '"' + (ns === 'locked' ? ' disabled' : '') + ' aria-label="' + esc(aria) + '" title="' + esc(pad3(lvl.id) + ' · ' + lvl.title + ' · ' + lvl.en + modTxt) + '">' +
        '<span class="nt-no">' + pad2(lvl.localNo) + '</span>' +
        '<span class="nt-mark">' + mark + '</span>' +
        (entered ? '<span class="nt-stars" aria-hidden="true">' + starRow(state.cleared[lvl.id].stars) + '</span>' : '<span class="nt-stars nt-stars--empty" aria-hidden="true"></span>') +
      '</button>';
    }).join('');

    var chapterPanel = '<section class="chapter-card chapter-card--single is-' + stSel.key + '" id="chapter-' + selected.id + '" style="--ch-accent:' + selected.accent + '">' +
      '<div class="chapter-card__head">' +
        '<div class="cc-code">CH.' + selected.code + '</div>' +
        '<div class="cc-title"><h2>' + esc(selected.name) + '</h2><span>' + esc(selected.en) + ' · ' + esc(selected.tag) + '</span></div>' +
        '<span class="cc-state">' + (stSel.key === 'done' ? '✓ 已攻破' : csSel.cleared + ' / ' + csSel.total) + '</span>' +
      '</div>' +
      '<p class="chapter-card__blurb">' + esc(selected.blurb) + '</p>' +
      '<div class="cc-progress"><i style="width:' + Math.round(csSel.cleared / csSel.total * 100) + '%"></i></div>' +
      '<div class="node-grid node-grid--50">' + tiles + '</div>' +
      '<div class="chapter-card__foot"><span>' + csSel.cleared + ' / ' + csSel.total + ' 节点</span><span>★ ' + csSel.stars + ' / ' + (csSel.total * 3) + '</span></div>' +
    '</section>';

    viewRoot.innerHTML = topbar('map') +
      '<main class="map-page">' +
        '<div class="page-head">' +
          '<div><p class="eyebrow">NODE TOPOLOGY // SELECT ACCESS POINT</p><h1>节点拓扑</h1>' +
            '<p class="page-sub">已攻破 <b>' + cleared + '</b> / ' + ZP.TOTAL_LEVELS + ' · 已收集 <b>' + stars + '</b> / ' + ZP.TOTAL_STARS + ' ★ · 下一个目标 <b>NODE ' + pad3(nextId) + '</b></p></div>' +
          '<div class="page-head__actions">' +
            '<button type="button" class="btn btn-primary btn-lg" data-action="continue"><span>' + esc(cta) + '</span>' + icon('arrow') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-lg" data-action="rush">⚡ Rush 60s</button>' +
            '<button type="button" class="btn btn-ghost btn-lg" data-action="daily">每日挑战</button>' +
          '</div>' +
        '</div>' +
        '<div class="overall-progress"><div class="progress progress--lg"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b><span>整体入侵进度</span></div>' +
        '<div class="map-legend"><span><i class="ml is-cleared"></i>已攻破</span><span><i class="ml is-gate"></i>待验证密钥</span><span><i class="ml is-open"></i>可进入</span><span><i class="ml is-locked"></i>未解锁</span><span class="map-legend__note">点击章节切换 50 个节点；BOSS 节点为三阶段连战。每关通关后密钥自动写入本地密钥链。</span></div>' +
        '<nav class="chapter-tabs" aria-label="章节选择">' + tabsHtml + '</nav>' +
        chapterPanel +
        '<footer class="site-footer"><span>ZERO PROTOCOL // NODE TOPOLOGY</span><span>' + ZP.TOTAL_LEVELS + ' 节点 · ' + ZP.CHAPTER_COUNT + ' 章节 · 31 种玩法</span></footer>' +
      '</main>';

    global.scrollTo(0, 0);
  }

  /* ---------- gate ---------- */
  function keychainHtml(limit, withCopy) {
    var rows = recentKeychain(limit || 3);
    if (!rows.length) return '<p class="keychain-empty">尚无已提取的密钥。攻破第一个节点后，它会出现在这里。</p>';
    return rows.map(function (r) {
      return '<div class="keychain-item"><span class="kc-node">NODE ' + pad3(r.id) + '</span><code>' + esc(r.key) + '</code>' +
        (withCopy === false ? '' : '<button type="button" class="copy-btn" data-copy="' + esc(r.key) + '" aria-label="复制 NODE ' + pad3(r.id) + ' 的密钥">' + icon('copy') + '</button>') + '</div>';
    }).join('');
  }

  function keycardHtml(level, solvedNow) {
    var cleared = ZP.isCleared(state, level.id) || solvedNow;
    var mainLabel, mainKey, lockedNext = false;
    if (cleared) {
      if (level.id >= ZP.TOTAL_LEVELS) { mainLabel = '最高权限密钥 // MASTER KEY'; mainKey = 'ZERO-ROOT-108'; }
      else { mainLabel = '已签发 · 下一节点密钥'; mainKey = ZP.levelKey(level.id); }
    } else {
      mainLabel = '访问密钥 · 当前节点'; mainKey = ZP.expectedGateKey(level.id);
    }
    var nextBlock = '';
    if (cleared && level.id < ZP.TOTAL_LEVELS) {
      nextBlock = '<p class="key-next"><span>已写入密钥链</span><b>NODE ' + pad3(level.id + 1) + ' → 待验证</b></p>';
    } else if (!cleared) {
      nextBlock = '<p class="key-next is-locked"><span>下一节点密钥</span><b>攻破本节点后提取</b></p>';
    }
    return '<div class="side-head"><span class="side-title"><i>' + icon('key') + '</i>密钥链</span><span class="mini-label">KEYCHAIN</span></div>' +
      '<div class="key-current"><span class="mini-label">' + esc(mainLabel) + '</span>' +
        '<div class="key-display"><code>' + esc(mainKey) + '</code><button type="button" class="copy-btn" data-copy="' + esc(mainKey) + '" aria-label="复制密钥">' + icon('copy') + '</button></div>' +
      '</div>' + nextBlock +
      '<div class="keychain"><span class="mini-label">最近提取</span>' + keychainHtml(3) + '</div>';
  }

  function enterLevel(id, opts) {
    opts = opts || {};
    id = Number(id);
    if (!ZP.LEVEL_BY_ID[id] || !ZP.isUnlocked(state, id)) {
      toast('节点 ' + pad3(id) + ' 尚未解锁。先通过前一个节点。');
      if (view === 'level') renderMap(); else if (view === 'home') renderHome();
      return;
    }
    cleanupCurrent();
    currentLevel = ZP.LEVEL_BY_ID[id];
    view = 'level';
    session = {
      errors: 0, hintsUsed: 0, hintsShown: 0, startedAt: null, timerId: null,
      gatePassed: false, solved: false, modifier: currentLevel.modifier || null,
      alertCount: 0, resets: 0, modTimerId: null, timerDeadline: 0
    };
    var needGate = ZP.gateRequired(state, id);
    if (needGate) {
      session.gatePassed = false;
      renderGate();
    } else {
      session.gatePassed = true;
      renderLevelPuzzle();
    }
  }

  function renderGate() {
    var lvl = currentLevel, ch = chapterOf(lvl);
    doc.title = 'ACCESS GATE · NODE ' + pad3(lvl.id) + ' · 零界协议';
    doc.documentElement.style.setProperty('--accent', ch.accent);
    var expected = ZP.expectedGateKey(lvl.id);
    var isFirst = lvl.id === 1;
    viewRoot.innerHTML = topbar('level') +
      '<main class="level-page gate-page" style="--ch-accent:' + ch.accent + '">' +
        '<div class="level-crumb"><button type="button" class="crumb-link" data-action="map">' + icon('back') + ' 节点图</button><span>/</span><span>CH.' + ch.code + ' ' + esc(ch.name) + '</span><span>/</span><span>NODE ' + pad3(lvl.id) + '</span></div>' +
        '<div class="gate-grid">' +
          '<section class="gate-card" id="gate-card">' +
            '<div class="gate-icon">' + icon('lock') + '</div>' +
            '<p class="eyebrow">ACCESS GATE // NODE ' + pad3(lvl.id) + '</p>' +
            '<h1 class="gate-title">' + esc(lvl.title) + '</h1>' +
            '<p class="gate-en">' + esc(lvl.en) + ' · ' + esc(engineLabel(lvl.engine)) + '</p>' +
            '<p class="gate-desc">' + (isFirst
              ? '这里是入侵的起点。输入初始密钥，接入你的第一个节点。'
              : '这个节点被访问密钥锁住了。密钥正是上一节点通关后提取的答案——验证它，才能开始本关谜题。') + '</p>' +
            '<form id="gate-form" class="gate-form" autocomplete="off" novalidate>' +
              '<label class="mini-label" for="gate-key">' + (isFirst ? '初始密钥 // BOOTSTRAP KEY' : '上一节点密钥 // ACCESS KEY') + '</label>' +
              '<div class="gate-row">' +
                '<input id="gate-key" class="gate-input" type="text" spellcheck="false" autocomplete="off" autocapitalize="characters" value="' + esc(expected) + '" aria-label="访问密钥" placeholder="ZP-000-XXXX">' +
                '<button type="submit" class="btn btn-primary">验证密钥并接入' + icon('arrow') + '</button>' +
              '</div>' +
            '</form>' +
            '<p class="gate-error" id="gate-error" role="alert"></p>' +
            '<div class="gate-meta"><span>密钥格式 <code>ZP-XXX-XXXX</code></span><span>通关后自动签发下一枚密钥</span></div>' +
          '</section>' +
          '<aside class="gate-side">' +
            '<div class="side-card keycard" id="gate-keycard">' +
              '<div class="side-head"><span class="side-title"><i>' + icon('key') + '</i>密钥验证</span><span class="mini-label">CHAIN</span></div>' +
              '<div class="key-current"><span class="mini-label">' + (isFirst ? '初始密钥 · 由系统提供' : '本节点所需密钥 · 上一节点签发') + '</span>' +
                '<div class="key-display"><code>' + esc(expected) + '</code><button type="button" class="copy-btn" data-copy="' + esc(expected) + '" aria-label="复制所需密钥">' + icon('copy') + '</button></div></div>' +
              '<p class="key-next"><span>' + (isFirst ? '为什么是 ROOT-0000？' : '密钥从哪来？') + '</span><b>' + (isFirst ? '每个行动都需要一个根入口。' : '完整密钥链见下方“最近提取”。') + '</b></p>' +
              '<div class="keychain"><span class="mini-label">最近提取</span>' + keychainHtml(3) + '</div>' +
            '</div>' +
            '<div class="side-card chapter-mini" style="--ch-accent:' + ch.accent + '">' +
              '<span class="mini-label">CHAPTER ' + ch.code + ' // ' + esc(ch.en) + '</span>' +
              '<h3>' + esc(ch.name) + '</h3>' +
              '<p>' + esc(ch.blurb) + '</p>' +
              '<div class="chip-row"><span class="chip">' + ch.code + '</span><span class="chip">' + ZP.CHAPTER_SIZE + ' 节点</span><span class="chip">' + esc(engineLabel(lvl.engine).split(' · ')[0]) + '</span></div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</main>';

    var form = qs('#gate-form');
    var input = qs('#gate-key');
    var errEl = qs('#gate-error');
    var card = qs('#gate-card');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var value = input.value.trim();
      if (!value) { errEl.textContent = '密钥不能为空。'; card.classList.remove('is-shaking'); void card.offsetWidth; card.classList.add('is-shaking'); input.focus(); return; }
      if (ZP.completeGate(state, lvl.id, value)) {
        save();
        if (ZP.audio) ZP.audio.play('gate');
        session.gatePassed = true;
        renderLevelPuzzle();
      } else {
        errEl.textContent = '密钥无效。' + (isFirst ? '初始密钥是 ROOT-0000。' : '请输入上一节点通关后签发的 ZP-XXX-XXXX 密钥。');
        card.classList.remove('is-shaking'); void card.offsetWidth; card.classList.add('is-shaking');
        if (ZP.audio) ZP.audio.play('err');
        input.focus(); input.select();
      }
    });
  }

  /* ---------- level puzzle ---------- */
  function flash(message, kind) {
    var elFlash = qs('#ws-flash');
    if (!elFlash) return;
    elFlash.className = 'ws-flash is-visible is-' + (kind || 'info');
    elFlash.innerHTML = '<span class="flash-mark" aria-hidden="true">' + (kind === 'bad' ? '✕' : kind === 'ok' ? '✓' : '›') + '</span><span>' + esc(message) + '</span>';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      if (elFlash) elFlash.classList.remove('is-visible');
    }, kind === 'bad' ? 6500 : 4800);
  }

  function shakeWorkspace() {
    var ws = qs('#workspace');
    if (!ws) return;
    ws.classList.remove('is-shaking');
    void ws.offsetWidth;
    ws.classList.add('is-shaking');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(function () { if (ws) ws.classList.remove('is-shaking'); }, 480);
  }

  function hintItemHtml(hint, revealed, i) {
    return '<li class="hint-item' + (revealed ? ' is-revealed' : '') + '" data-hint="' + i + '">' +
      '<span class="hint-no">0' + (i + 1) + '</span>' +
      '<div class="hint-text">' + (revealed ? rich(hint) : '<span class="hint-locked" aria-label="尚未揭示的提示">████ ██████ ████████</span>') + '</div>' +
    '</li>';
  }

  function hintsListHtml() {
    return currentLevel.hints.map(function (h, i) { return hintItemHtml(h, i < session.hintsShown, i); }).join('');
  }
  function hintButtonLabel() {
    if (session.hintsShown >= 3) return '提示已全部揭示';
    return '揭示提示 ' + (session.hintsShown + 1) + ' / 3';
  }

  function sidebarHtml(lvl) {
    var blind = lvl.modifier && lvl.modifier.type === 'blind';
    var hintCard = blind
      ? '<section class="side-card hintcard hintcard--blind">' +
          '<div class="side-head"><span class="side-title">提示</span><span class="mini-label">BLIND MODE</span></div>' +
          '<p class="blind-note">本节点处于<strong>盲解模式</strong>：提示系统已禁用。星级只由错误次数决定——0 次错误仍可获得三星。</p>' +
        '</section>'
      : '<section class="side-card hintcard">' +
          '<div class="side-head"><span class="side-title">提示</span><span class="mini-label">HINTS · 使用会降低星级</span></div>' +
          '<ol class="hint-list" id="hint-list">' + hintsListHtml() + '</ol>' +
          '<button type="button" class="btn btn-ghost btn-block" id="hint-btn"' + (session.hintsShown >= 3 || session.solved ? ' disabled' : '') + '>' + hintButtonLabel() + '</button>' +
        '</section>';
    return '<section class="side-card keycard" id="keycard">' + keycardHtml(lvl, session.solved) + '</section>' + hintCard +
      '<section class="side-card knowledgecard">' +
        '<div class="side-head"><span class="side-title"><span class="side-glyph" aria-hidden="true">✦</span>知识卡</span><span class="mini-label">FIELD NOTE</span></div>' +
        '<p class="knowledge-text">' + rich(knowledgeFor(lvl)) + '</p>' +
      '</section>' +
      '<section class="side-card statcard">' +
        '<div class="side-head"><span class="side-title">本次会话</span><span class="mini-label">SESSION</span></div>' +
        '<div class="stat-grid">' +
          '<div><span>用时</span><b id="stat-time">00:00</b></div>' +
          '<div><span>错误提交</span><b id="stat-errors">0</b></div>' +
          '<div><span>已用提示</span><b id="stat-hints">0 / 3</b></div>' +
        '</div>' +
        '<div class="star-rules"><span><b>★★★</b> 0 次错误 + 0 次提示</span><span><b>★★☆</b> ≤2 次错误 且 ≤1 次提示</span><span><b>★☆☆</b> 其余情况</span></div>' +
      '</section>';
  }

  function renderLevelPuzzle() {
    var lvl = currentLevel, ch = chapterOf(lvl);
    doc.title = 'NODE ' + pad3(lvl.id) + ' · ' + lvl.title + ' · 零界协议';
    doc.documentElement.style.setProperty('--accent', ch.accent);
    view = 'level';

    viewRoot.innerHTML = topbar('level') +
      '<main class="level-page" style="--ch-accent:' + ch.accent + '">' +
        '<div class="level-crumb">' +
          '<button type="button" class="crumb-link" data-action="map">' + icon('back') + ' 节点图</button><span>/</span>' +
          '<span>CH.' + ch.code + ' ' + esc(ch.name) + '</span><span>/</span><span>NODE ' + pad3(lvl.id) + ' / ' + ZP.TOTAL_LEVELS + '</span>' +
        '</div>' +
        '<section class="node-head">' +
          '<div class="node-head__main">' +
            '<div class="node-tags">' +
              '<span class="chip chip--chapter" style="--chip-accent:' + ch.accent + '">' + ch.code + ' · ' + esc(ch.name) + '</span>' +
              '<span class="chip chip--engine">' + esc(engineLabel(lvl.engine)) + '</span>' +
              modifierChipHtml(lvl) +
              difficultyHtml(lvl.difficulty) +
            '</div>' +
            '<h1 class="node-title">' + esc(lvl.title) + ' <span class="node-en">' + esc(lvl.en) + '</span></h1>' +
            '<p class="node-brief">' + rich(lvl.brief) + '</p>' +
            '<div class="task-box"><span class="task-label">MISSION // 任务</span><p>' + rich(lvl.task) + '</p></div>' +
          '</div>' +
          '<div class="node-badge" aria-hidden="true"><span>NODE</span><strong>' + pad3(lvl.id) + '</strong><small>' + (ZP.isCleared(state, lvl.id) ? 'CLEARED' : 'ACTIVE') + '</small></div>' +
        '</section>' +
        '<div class="level-grid">' +
          '<section class="workspace panel" id="workspace" aria-label="谜题工作区">' +
            '<div class="ws-topline"><span class="ws-label">// ' + esc(engineLabel(lvl.engine)) + '</span>' +
              '<span class="ws-id">ZP://NODE-' + pad3(lvl.id) + '/' + esc(String(lvl.en).replace(/[^A-Za-z0-9]+/g, '-')) + '</span>' +
              '<span class="ws-signal" aria-hidden="true"><i></i><i></i><i></i></span></div>' +
            '<div id="engine-root"></div>' +
            '<div class="ws-flash" id="ws-flash" role="status" aria-live="polite"></div>' +
          '</section>' +
          '<aside class="side" aria-label="节点侧栏">' + sidebarHtml(lvl) + '</aside>' +
        '</div>' +
      '</main>';

    global.scrollTo(0, 0);
    startTimer();
    mountEngine(lvl);
    setupPuzzleInteractions();
    startModifier();
    updateStatsUI();
  }

  function startTimer() {
    if (!session || session.startedAt) return;
    session.startedAt = Date.now();
    stopTimer();
    session.timerId = setInterval(function () {
      if (!session || !session.startedAt) return;
      var elTime = qs('#stat-time');
      if (elTime) elTime.textContent = fmtTime((Date.now() - session.startedAt) / 1000);
    }, 500);
  }

  function updateStatsUI() {
    if (!session) return;
    var elT = qs('#stat-time'), elE = qs('#stat-errors'), elH = qs('#stat-hints');
    if (elT && session.startedAt) elT.textContent = fmtTime((Date.now() - session.startedAt) / 1000);
    if (elE) elE.textContent = String(session.errors);
    if (elH) elH.textContent = session.hintsUsed + ' / 3';
    var elE2 = qs('#stat-errors');
    if (elE2) elE2.classList.toggle('is-bad', session.errors > 0);
  }

  function mountEngine(lvl) {
    var mountEl = qs('#engine-root');
    var handle = null;
    var api = {
      level: lvl, data: lvl.data,
      complete: function () {
        if (!session || session.solved) return;
        finishLevel();
      },
      reject: function (msg) {
        if (!session || session.solved) return;
        session.errors++;
        updateStatsUI();
        shakeWorkspace();
        if (ZP.audio) ZP.audio.play('err');
        var m = session.modifier;
        if (m && m.type === 'alert') {
          session.alertCount = (session.alertCount || 0) + 1;
          if (session.alertCount >= m.maxErrors) {
            session.alertCount = 0;
            session.resets = (session.resets || 0) + 1;
            flash('警报触发：连续失误达到 ' + m.maxErrors + ' 次，防御系统重置了谜题！', 'bad');
            resetPuzzleEngine();
            return;
          }
          flash((msg || '访问被拒绝。') + ' · 警报 ' + session.alertCount + ' / ' + m.maxErrors, 'bad');
          return;
        }
        flash(msg || '访问被拒绝。', 'bad');
      },
      info: function (msg) {
        flash(msg || '', 'info');
        if (ZP.audio) ZP.audio.play('tick');
      },
      flash: flash,
      check: function (value) { return ZP.checkAnswer(lvl, value); },
      onCleanup: function (fn) { if (typeof fn === 'function') cleanups.push(fn); },
      isComplete: function () { return !!(session && session.solved); }
    };
    try {
      var def = ZP.engines[lvl.engine];
      if (!def) throw new Error('未注册的引擎 ' + lvl.engine);
      handle = def.mount(mountEl, lvl, api) || {};
    } catch (err) {
      if (global.console && console.error) console.error('[ZERO PROTOCOL] engine error', err);
      mountEl.innerHTML = '<div class="eng-error"><b>引擎挂载失败</b><p>' + esc(err.message || String(err)) + '</p></div>';
    }
    engineHandle = handle;
  }

  /* ---------- gameplay modifiers: timed / alert-reset ---------- */
  function stopModifier() {
    if (session && session.modTimerId) { clearInterval(session.modTimerId); session.modTimerId = null; }
  }
  function resetPuzzleEngine() {
    if (!currentLevel) return;
    cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanups = [];
    engineHandle = null;
    var mountEl = qs('#engine-root');
    if (!mountEl) return;
    mountEl.innerHTML = '';
    mountEngine(currentLevel);
  }
  function startModifier() {
    stopModifier();
    if (!session || !session.modifier) return;
    var m = session.modifier;
    if (m.type !== 'timed') return;
    session.timerDeadline = Date.now() + m.seconds * 1000;
    session.modTimerId = setInterval(function () {
      if (!session || session.solved) return;
      var left = Math.max(0, Math.ceil((session.timerDeadline - Date.now()) / 1000));
      var tEl = qs('#mod-timer');
      if (tEl) {
        tEl.textContent = fmtTime(left);
        if (tEl.parentElement) tEl.parentElement.classList.toggle('is-low', left <= 10);
      }
      if (left <= 0) {
        session.errors++;
        session.resets = (session.resets || 0) + 1;
        updateStatsUI();
        if (ZP.audio) ZP.audio.play('err');
        flash('倒计时结束：超时计为一次错误，谜题已重置。', 'bad');
        shakeWorkspace();
        session.timerDeadline = Date.now() + m.seconds * 1000;
        var tEl2 = qs('#mod-timer');
        if (tEl2) { tEl2.textContent = fmtTime(m.seconds); if (tEl2.parentElement) tEl2.parentElement.classList.remove('is-low'); }
        resetPuzzleEngine();
      }
    }, 200);
  }

  function setupPuzzleInteractions() {
    var hintBtn = qs('#hint-btn');
    if (hintBtn) {
      hintBtn.addEventListener('click', function () {
        if (!session || session.solved || session.hintsShown >= 3) return;
        session.hintsShown++;
        session.hintsUsed++;
        var list = qs('#hint-list');
        if (list) list.innerHTML = hintsListHtml();
        hintBtn.textContent = hintButtonLabel();
        if (session.hintsShown >= 3) hintBtn.disabled = true;
        updateStatsUI();
        if (ZP.audio) ZP.audio.play('hint');
      });
    }
  }

  /* ---------- finish / modal ---------- */
  function finishLevel() {
    if (!session || session.solved) return;
    var elapsed = session.startedAt ? Math.max(1, Math.round((Date.now() - session.startedAt) / 1000)) : 1;
    var earnedStars = ZP.starsFor(session.errors, session.hintsUsed);
    var rec = ZP.recordClear(state, currentLevel.id, { stars: earnedStars, time: elapsed });
    session.solved = true;
    session.elapsed = elapsed;
    session.earnedStars = earnedStars;
    stopTimer();
    stopModifier();
    save();
    var hintBtn = qs('#hint-btn');
    if (hintBtn) { hintBtn.disabled = true; hintBtn.textContent = '节点已攻破'; }
    if (ZP.audio) ZP.audio.play('solve');
    openSuccessModal(currentLevel, {
      earnedStars: earnedStars, bestStars: rec.entry.stars, newBest: rec.newBest, firstClear: rec.firstClear,
      time: elapsed, errors: session.errors, hints: session.hintsUsed
    });
  }

  function burstHtml() {
    if (reducedMotion) return '';
    var pieces = '';
    for (var i = 0; i < 22; i++) {
      var angle = (Math.PI * 2 * i) / 22 + (i % 3) * 0.14;
      var dist = 150 + (i % 5) * 26;
      var x = Math.round(Math.cos(angle) * dist), y = Math.round(Math.sin(angle) * dist);
      pieces += '<i style="--tx:' + x + 'px;--ty:' + y + 'px;--rot:' + ((i * 47) % 360) + 'deg;--delay:' + ((i % 6) * 18) + 'ms"></i>';
    }
    return '<div class="success-burst" aria-hidden="true">' + pieces + '</div>';
  }

  function openSuccessModal(level, res) {
    modalNextId = level.id < ZP.TOTAL_LEVELS ? level.id + 1 : null;
    var isFinal = level.id === ZP.TOTAL_LEVELS;
    if (!isFinal) {
      var nextLvl = ZP.LEVEL_BY_ID[level.id + 1];
      var nextKey = ZP.levelKey(level.id);
      modalRoot.innerHTML =
        '<div class="modal-backdrop" id="success-backdrop">' +
          '<div class="modal success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title">' +
            burstHtml() +
            '<div class="success-scan" aria-hidden="true"></div>' +
            '<p class="eyebrow">NODE ' + pad3(level.id) + ' CLEARED // ACCESS GRANTED</p>' +
            '<h2 class="success-title" id="success-title" data-text="节点攻破">节点攻破</h2>' +
            '<p class="success-node">' + esc(level.title) + ' <span>' + esc(level.en) + '</span></p>' +
            '<div class="result-stars" aria-label="本次获得 ' + res.earnedStars + ' 星，最佳 ' + res.bestStars + ' 星">' + starRow(res.earnedStars) + '</div>' +
            '<p class="result-note">' + (res.newBest ? (res.bestStars === 3 ? '完美入侵 · 新的最佳记录' : '新的最佳记录') : '历史最佳 ' + res.bestStars + ' ★') + '</p>' +
            '<div class="result-grid">' +
              '<div><span>本次用时</span><b>' + fmtTime(res.time) + '</b></div>' +
              '<div><span>错误提交</span><b>' + res.errors + '</b></div>' +
              '<div><span>使用提示</span><b>' + res.hints + '</b></div>' +
              '<div><span>最佳星级</span><b>' + res.bestStars + ' ★</b></div>' +
            '</div>' +
            '<div class="modal-knowledge"><span class="mini-label">FIELD NOTE // 知识卡</span><p>' + rich(knowledgeFor(level)) + '</p></div>' +
            '<div class="next-key-block">' +
              '<span class="mini-label">NEXT ACCESS KEY // 前往下一关的答案</span>' +
              '<div class="key-display key-display--lg"><code id="next-key-value">' + esc(nextKey) + '</code><button type="button" class="btn btn-ghost btn-sm" data-modal="copy" data-copy="' + esc(nextKey) + '">' + icon('copy') + ' 复制密钥</button></div>' +
              '<p class="key-explain">这是进入 <b>NODE ' + pad3(nextLvl.id) + ' · ' + esc(nextLvl.title) + '</b> 的访问密钥。下一关的闸门会要求验证它。</p>' +
            '</div>' +
            '<div class="modal-actions">' +
              '<button type="button" class="btn btn-primary btn-xl" data-modal="next"><span>携带密钥 · 进入下一关</span>' + icon('arrow') + '</button>' +
              '<button type="button" class="btn btn-ghost" data-modal="map">返回节点图</button>' +
            '</div>' +
            '<button type="button" class="modal-close" data-modal="close">留在本页 ×</button>' +
          '</div>' +
        '</div>';
    } else {
      var totalBest = 0;
      for (var n = 1; n <= ZP.TOTAL_LEVELS; n++) if (state.cleared[n] && state.cleared[n].bestTime) totalBest += state.cleared[n].bestTime;
      var starsAll = ZP.totalStars(state);
      modalRoot.innerHTML =
        '<div class="modal-backdrop" id="success-backdrop">' +
          '<div class="modal success-modal success-modal--final" role="dialog" aria-modal="true" aria-labelledby="success-title">' +
            burstHtml() +
            '<div class="success-scan" aria-hidden="true"></div>' +
            '<p class="eyebrow">ZERO-DAY CLEARED // ' + ZP.TOTAL_LEVELS + ' / ' + ZP.TOTAL_LEVELS + ' NODES</p>' +
            '<h2 class="success-title" id="success-title" data-text="零号协议已解锁">零号协议已解锁</h2>' +
            '<p class="success-node">从一条偏移的广播，到零号核心 <span>THE KEYCHAIN IS CLOSED</span></p>' +
            '<p class="final-narrative">你穿过二十个章节、一千个节点，破解了密码、网络、路由、逻辑、数据、约束推理与零日对抗。零号核心交出了最高权限密钥。</p>' +
            '<div class="modal-knowledge modal-knowledge--final"><span class="mini-label">FINAL FIELD NOTE // 最后一张知识卡</span><p>' + rich(knowledgeFor(level)) + '</p></div>' +
            '<div class="master-key-block">' +
              '<span class="mini-label">MASTER KEY // 最高权限密钥</span>' +
              '<div class="key-display key-display--lg key-display--master"><code id="master-key-value">ZERO-ROOT-108</code><button type="button" class="btn btn-ghost btn-sm" data-modal="copy" data-copy="ZERO-ROOT-108">' + icon('copy') + ' 复制</button></div>' +
            '</div>' +
            '<div class="final-summary">' +
              '<div><span>攻破节点</span><b>' + ZP.TOTAL_LEVELS + ' / ' + ZP.TOTAL_LEVELS + '</b></div>' +
              '<div><span>总星级</span><b>' + starsAll + ' / ' + ZP.TOTAL_STARS + ' ★</b></div>' +
              '<div><span>累计最佳用时</span><b>' + fmtTime(totalBest) + '</b></div>' +
              '<div><span>完成章节</span><b>' + ZP.CHAPTER_COUNT + ' / ' + ZP.CHAPTER_COUNT + '</b></div>' +
            '</div>' +
            '<div class="modal-actions">' +
              '<button type="button" class="btn btn-primary btn-xl" data-modal="map"><span>完成 · 返回节点图</span>' + icon('arrow') + '</button>' +
              '<button type="button" class="btn btn-ghost" data-modal="close">留在本页</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
    if (level.id < ZP.TOTAL_LEVELS) updateKeycardAfterSolve();
    setTimeout(function () {
      var primary = modalRoot.querySelector('.modal-actions .btn-primary') || modalRoot.querySelector('[data-modal]');
      if (primary) { try { primary.focus({ preventScroll: true }); } catch (e) { primary.focus(); } }
    }, 40);
  }

  function updateKeycardAfterSolve() {
    var kc = qs('#keycard');
    if (kc && currentLevel) kc.innerHTML = keycardHtml(currentLevel, true);
  }

  function closeModal() {
    if (modalRoot) modalRoot.innerHTML = '';
    modalNextId = null;
    if (document.activeElement && modalRoot && modalRoot.contains(document.activeElement)) document.activeElement.blur();
  }

  /* ---------- arcade: Rush 60s + Daily Challenge ---------- */
  var arcadeFlashTimer = null;
  function stopArcade() {
    if (!arcade) return;
    if (arcade.timerId) { clearInterval(arcade.timerId); arcade.timerId = null; }
    arcade = null;
  }
  function arcadeFlash(message, kind) {
    var elFlash = qs('#arcade-flash');
    if (!elFlash) return;
    elFlash.className = 'ws-flash is-visible is-' + (kind || 'info');
    elFlash.innerHTML = '<span class="flash-mark" aria-hidden="true">' + (kind === 'bad' ? '✕' : kind === 'ok' ? '✓' : '›') + '</span><span>' + esc(message || '') + '</span>';
    clearTimeout(arcadeFlashTimer);
    arcadeFlashTimer = setTimeout(function () { if (elFlash) elFlash.classList.remove('is-visible'); }, 2200);
  }
  function arcadeShake() {
    var stage = qs('#arcade-stage');
    if (!stage) return;
    stage.classList.remove('is-shaking'); void stage.offsetWidth; stage.classList.add('is-shaking');
    setTimeout(function () { if (stage) stage.classList.remove('is-shaking'); }, 480);
  }
  function arcadeTaskLevel(task) {
    return { id: task.id, engine: task.engine, data: task.data, answer: task.answer, accept: task.accept || [], title: task.title, hints: [], brief: task.prompt, task: task.prompt };
  }
  function renderArcadeShell() {
    var isRush = arcade.mode === 'rush';
    var title = isRush ? 'ARCADE // RUSH 60' : 'ARCADE // DAILY CHALLENGE';
    var heading = isRush ? '60 秒突袭' : '每日挑战';
    var sub = isRush
      ? '60 秒内尽可能多地破解随机快题。答对加分并累积连击，答错扣 1 条命，3 条命耗尽或时间归零即结束。'
      : '今天（' + arcade.date + '）的 5 道固定题。答错只计失误不扣命；全部通过后记录今日最佳用时。';
    viewRoot.innerHTML = topbar(arcade.mode) +
      '<main class="arcade-page">' +
        '<div class="arcade-head">' +
          '<div><p class="eyebrow">' + title + '</p><h1>' + heading + '</h1><p class="page-sub">' + esc(sub) + '</p></div>' +
          '<div class="page-head__actions">' +
            '<button type="button" class="btn btn-primary btn-lg" data-action="' + arcade.mode + '">' + (isRush ? '重新开始' : '重新挑战') + '</button>' +
            '<button type="button" class="btn btn-ghost btn-lg" data-action="home">返回首页</button>' +
          '</div>' +
        '</div>' +
        '<div class="arcade-hud" id="arcade-hud"></div>' +
        '<section class="arcade-stage panel" id="arcade-stage">' +
          '<div class="arcade-task" id="arcade-task"></div>' +
          '<div id="arcade-host"></div>' +
          '<div class="ws-flash" id="arcade-flash" role="status" aria-live="polite"></div>' +
        '</section>' +
      '</main>';
    global.scrollTo(0, 0);
  }
  function renderArcadeTaskHead(prefix, task) {
    var elTask = qs('#arcade-task');
    if (!elTask) return;
    elTask.innerHTML = '<div class="arcade-task__top"><span class="mini-label">' + esc(prefix) + '</span><span class="chip chip--engine">' + esc(engineLabel(task.engine)) + '</span></div>' +
      '<h2>' + esc(task.title) + '</h2><p>' + rich(task.prompt) + '</p>';
  }
  function updateArcadeHud() {
    var hud = qs('#arcade-hud');
    if (!hud || !arcade) return;
    if (arcade.mode === 'rush') {
      var left = Math.max(0, Math.ceil(arcade.timeLeft));
      hud.innerHTML =
        '<div class="ahud is-time' + (left <= 10 ? ' is-low' : '') + '"><span>剩余时间</span><b id="arcade-timer">' + fmtTime(left) + '</b></div>' +
        '<div class="ahud"><span>得分</span><b id="arcade-score">' + arcade.score + '</b></div>' +
        '<div class="ahud"><span>连击</span><b id="arcade-combo">x' + arcade.combo + '</b></div>' +
        '<div class="ahud"><span>生命</span><b id="arcade-lives">' + Array(Math.max(0, arcade.lives) + 1).join('♥') + Array(Math.max(0, 3 - arcade.lives) + 1).join('♡') + '</b></div>' +
        '<div class="ahud"><span>已解 / 最高分</span><b>' + arcade.solved + ' / ' + arcadeRecord.rushBest + '</b></div>';
    } else {
      var elapsed = Math.max(0, Math.round((Date.now() - arcade.startedAt) / 1000));
      hud.innerHTML =
        '<div class="ahud is-time"><span>已用时间</span><b id="arcade-timer">' + fmtTime(elapsed) + '</b></div>' +
        '<div class="ahud"><span>进度</span><b id="arcade-progress">' + Math.min(arcade.solved, arcade.tasks.length) + ' / ' + arcade.tasks.length + '</b></div>' +
        '<div class="ahud"><span>失误</span><b>' + arcade.errors + '</b></div>' +
        '<div class="ahud"><span>日期</span><b>' + esc(arcade.date) + '</b></div>' +
        '<div class="ahud"><span>今日最佳</span><b>' + (arcadeRecord.daily[arcade.date] ? fmtTime(arcadeRecord.daily[arcade.date].time) : '—') + '</b></div>';
    }
  }
  function clearArcadeEngine() {
    cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanups = [];
    engineHandle = null;
    var host = qs('#arcade-host');
    if (host) host.innerHTML = '';
  }
  function mountArcadeTask(task, onSolved) {
    var host = qs('#arcade-host');
    if (!host || !arcade) return;
    var level = arcadeTaskLevel(task);
    arcade.level = level;
    var done = false;
    var api = {
      level: level, data: level.data,
      complete: function () {
        if (done || !arcade) return;
        done = true;
        onSolved();
      },
      reject: function (msg) {
        if (!arcade || arcade.finished) return;
        arcade.errors = (arcade.errors || 0) + 1;
        if (ZP.audio) ZP.audio.play('err');
        arcadeShake();
        if (arcade.mode === 'rush') {
          arcade.lives--;
          arcade.combo = 0;
          arcadeFlash((msg || '被拒绝') + ' · 失去 1 条命', 'bad');
          updateArcadeHud();
          if (arcade.lives <= 0) endRush();
        } else {
          arcadeFlash(msg || '被拒绝', 'bad');
          updateArcadeHud();
        }
      },
      info: function (msg) { arcadeFlash(msg || '', 'info'); if (ZP.audio) ZP.audio.play('tick'); },
      flash: function (msg, kind) { arcadeFlash(msg, kind); },
      check: function (v) { return ZP.checkAnswer(level, v); },
      onCleanup: function (fn) { if (typeof fn === 'function') cleanups.push(fn); },
      isComplete: function () { return !!(arcade && (arcade.finished || done)); }
    };
    host.innerHTML = '';
    try {
      var def = ZP.engines[task.engine];
      if (!def) throw new Error('未注册的引擎 ' + task.engine);
      engineHandle = def.mount(host, level, api) || {};
    } catch (err) {
      if (global.console && console.error) console.error('[ZERO PROTOCOL] arcade engine error', err);
      host.innerHTML = '<div class="eng-error"><b>题目加载失败</b><p>' + esc(err.message || String(err)) + '</p></div>';
      engineHandle = null;
    }
  }
  function startRush() {
    cleanupCurrent();
    view = 'rush'; currentLevel = null; session = null;
    doc.title = 'RUSH 60 秒突袭 · 零界协议 ZERO PROTOCOL';
    doc.documentElement.style.setProperty('--accent', '#ffd166');
    var pool = (ZP.RUSH_TASKS || []).slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    arcade = { mode: 'rush', pool: pool, index: 0, score: 0, combo: 0, bestCombo: 0, lives: 3, solved: 0, errors: 0, timeLeft: 60, startedAt: Date.now(), timerId: null, finished: false, level: null };
    renderArcadeShell();
    updateArcadeHud();
    arcade.timerId = setInterval(function () {
      if (!arcade || arcade.mode !== 'rush' || arcade.finished) return;
      arcade.timeLeft = Math.max(0, 60 - (Date.now() - arcade.startedAt) / 1000);
      var left = Math.ceil(arcade.timeLeft);
      var tEl = qs('#arcade-timer');
      if (tEl) { tEl.textContent = fmtTime(left); if (tEl.parentElement) tEl.parentElement.classList.toggle('is-low', left <= 10); }
      if (arcade.timeLeft <= 0) endRush();
    }, 100);
    nextRushTask();
  }
  function nextRushTask() {
    if (!arcade || arcade.mode !== 'rush' || arcade.finished) return;
    if (arcade.index >= arcade.pool.length) {
      for (var i = arcade.pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arcade.pool[i]; arcade.pool[i] = arcade.pool[j]; arcade.pool[j] = t; }
      arcade.index = 0;
    }
    var task = arcade.pool[arcade.index++];
    renderArcadeTaskHead('RUSH TASK #' + arcade.index, task);
    clearArcadeEngine();
    mountArcadeTask(task, onRushSolved);
    updateArcadeHud();
  }
  function onRushSolved() {
    if (!arcade || arcade.mode !== 'rush' || arcade.finished) return;
    arcade.solved++;
    arcade.combo++;
    if (arcade.combo > arcade.bestCombo) arcade.bestCombo = arcade.combo;
    var gain = 100 + arcade.combo * 10;
    arcade.score += gain;
    if (ZP.audio) ZP.audio.play('solve');
    arcadeFlash('命中 +' + gain + (arcade.combo > 1 ? ' · 连击 x' + arcade.combo : ''), 'ok');
    updateArcadeHud();
    setTimeout(function () { if (arcade && arcade.mode === 'rush' && !arcade.finished) nextRushTask(); }, 260);
  }
  function endRush() {
    if (!arcade || arcade.mode !== 'rush' || arcade.finished) return;
    arcade.finished = true;
    if (arcade.timerId) { clearInterval(arcade.timerId); arcade.timerId = null; }
    clearArcadeEngine();
    var score = arcade.score, solved = arcade.solved, bestCombo = arcade.bestCombo;
    if (score > arcadeRecord.rushBest) arcadeRecord.rushBest = score;
    arcadeRecord.rushRuns = (arcadeRecord.rushRuns || 0) + 1;
    saveArcade();
    if (ZP.audio) ZP.audio.play(solved > 0 ? 'solve' : 'err');
    var stage = qs('#arcade-stage');
    if (!stage) return;
    stage.innerHTML = '<div class="arcade-result">' +
      '<p class="eyebrow">RUSH COMPLETE // TIME UP</p><h2>时间到！</h2>' +
      '<div class="arcade-score"><b>' + score + '</b><span>本次得分</span></div>' +
      '<div class="result-grid"><div><span>破解题目</span><b>' + solved + '</b></div><div><span>最高连击</span><b>x' + bestCombo + '</b></div><div><span>历史最高分</span><b>' + arcadeRecord.rushBest + '</b></div><div><span>累计局数</span><b>' + arcadeRecord.rushRuns + '</b></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-xl" data-action="rush">再来一局</button><button type="button" class="btn btn-ghost" data-action="home">返回首页</button></div></div>';
    updateArcadeHud();
  }
  function startDaily() {
    cleanupCurrent();
    view = 'daily'; currentLevel = null; session = null;
    doc.title = '每日挑战 · 零界协议 ZERO PROTOCOL';
    doc.documentElement.style.setProperty('--accent', '#5ad8ff');
    var date = todayStr();
    var tasks = ZP.GEN.dailyTasks(date, ZP.RUSH_TASKS || []);
    arcade = { mode: 'daily', date: date, tasks: tasks, index: 0, errors: 0, solved: 0, startedAt: Date.now(), timerId: null, finished: false, level: null };
    renderArcadeShell();
    updateArcadeHud();
    arcade.timerId = setInterval(function () {
      if (!arcade || arcade.mode !== 'daily' || arcade.finished) return;
      var tEl = qs('#arcade-timer');
      if (tEl) tEl.textContent = fmtTime((Date.now() - arcade.startedAt) / 1000);
    }, 250);
    nextDailyTask();
  }
  function nextDailyTask() {
    if (!arcade || arcade.mode !== 'daily' || arcade.finished) return;
    if (arcade.index >= arcade.tasks.length) { endDaily(); return; }
    var task = arcade.tasks[arcade.index];
    var no = arcade.index + 1;
    arcade.index++;
    arcade.current = task;
    renderArcadeTaskHead('DAILY ' + arcade.date + ' · 第 ' + no + ' / ' + arcade.tasks.length + ' 题', task);
    clearArcadeEngine();
    mountArcadeTask(task, onDailySolved);
    updateArcadeHud();
  }
  function onDailySolved() {
    if (!arcade || arcade.mode !== 'daily' || arcade.finished) return;
    arcade.solved++;
    if (ZP.audio) ZP.audio.play('solve');
    arcadeFlash('正确！', 'ok');
    updateArcadeHud();
    setTimeout(function () { if (arcade && arcade.mode === 'daily' && !arcade.finished) nextDailyTask(); }, 240);
  }
  function endDaily() {
    if (!arcade || arcade.mode !== 'daily' || arcade.finished) return;
    arcade.finished = true;
    if (arcade.timerId) { clearInterval(arcade.timerId); arcade.timerId = null; }
    clearArcadeEngine();
    var elapsed = Math.max(1, Math.round((Date.now() - arcade.startedAt) / 1000));
    var errors = arcade.errors, date = arcade.date, total = arcade.tasks.length;
    var prev = arcadeRecord.daily[date];
    var newBest = !prev || elapsed < prev.time;
    if (newBest) arcadeRecord.daily[date] = { time: elapsed, errors: errors };
    saveArcade();
    if (ZP.audio) ZP.audio.play('solve');
    var stage = qs('#arcade-stage');
    if (!stage) return;
    stage.innerHTML = '<div class="arcade-result">' +
      '<p class="eyebrow">DAILY CLEARED // ' + esc(date) + '</p><h2>今日挑战完成！</h2>' +
      '<div class="arcade-score"><b>' + fmtTime(elapsed) + '</b><span>本次用时</span></div>' +
      '<div class="result-grid"><div><span>完成题目</span><b>' + total + ' / ' + total + '</b></div><div><span>失误</span><b>' + errors + '</b></div><div><span>今日最佳</span><b>' + fmtTime(arcadeRecord.daily[date].time) + '</b></div><div><span>本次记录</span><b>' + (newBest ? '新纪录' : '未刷新') + '</b></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-xl" data-action="daily">再挑战一次</button><button type="button" class="btn btn-ghost" data-action="home">返回首页</button></div></div>';
    updateArcadeHud();
  }

  /* ---------- global events ---------- */
  viewRoot.addEventListener('click', function (ev) {
    var copyBtn = ev.target.closest('[data-copy]');
    if (copyBtn) { copyText(copyBtn.dataset.copy, copyBtn); if (ZP.audio) ZP.audio.play('click'); return; }
    var actEl = ev.target.closest('[data-action]');
    if (!actEl) return;
    var action = actEl.dataset.action;
    if (action === 'home') { if (ZP.audio) ZP.audio.play('click'); renderHome(); }
    else if (action === 'map') { if (ZP.audio) ZP.audio.play('click'); renderMap(); }
    else if (action === 'rush') { if (ZP.audio) ZP.audio.play('click'); startRush(); }
    else if (action === 'daily') { if (ZP.audio) ZP.audio.play('click'); startDaily(); }
    else if (action === 'continue') {
      if (ZP.audio) ZP.audio.play('click');
      enterLevel(nextNodeId());
    } else if (action === 'chapter') {
      if (ZP.audio) ZP.audio.play('click');
      renderMap(Number(actEl.dataset.chapter));
    } else if (action === 'node') {
      if (ZP.audio) ZP.audio.play('click');
      enterLevel(Number(actEl.dataset.id));
    } else if (action === 'sound') {
      state.sound = !(state.sound !== false);
      if (ZP.audio) ZP.audio.setEnabled(state.sound);
      save();
      qsa('[data-action="sound"]').forEach(function (btn) {
        btn.innerHTML = icon(state.sound ? 'soundOn' : 'soundOff') + '<span class="hide-sm">音效' + (state.sound ? '开' : '关') + '</span>';
        btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
      });
      if (ZP.audio) ZP.audio.play('click');
    }
  });

  modalRoot.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-modal]');
    if (!btn) return;
    var act = btn.dataset.modal;
    if (act === 'copy') { copyText(btn.dataset.copy, btn); if (ZP.audio) ZP.audio.play('click'); return; }
    if (ZP.audio) ZP.audio.play('click');
    if (act === 'next' && modalNextId) { var id = modalNextId; closeModal(); enterLevel(id); return; }
    if (act === 'map') { var chId = currentLevel ? currentLevel.chapter : null; closeModal(); renderMap(chId); return; }
    if (act === 'close') {
      closeModal();
      flash('节点已攻破 · 密钥已写入密钥链，可随时返回节点图。', 'ok');
      var hb = qs('#hint-btn'); if (hb) { hb.disabled = true; hb.textContent = '节点已攻破'; }
      return;
    }
  });

  doc.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modalRoot.querySelector('.modal')) {
      var closeBtn = modalRoot.querySelector('[data-modal="close"]');
      if (closeBtn) { closeBtn.click(); }
    }
  });

  /* ---------- test hooks ---------- */
  if (TEST_MODE) {
    global.__ZP_TEST__ = {
      state: function () { return state; },
      view: function () { return view; },
      level: function () { return currentLevel ? currentLevel.id : null; },
      session: function () { return session ? { errors: session.errors, hintsUsed: session.hintsUsed, hintsShown: session.hintsShown, solved: session.solved, gatePassed: session.gatePassed, elapsed: session.elapsed } : null; },
      engine: function () { return currentLevel ? currentLevel.engine : null; },
      modifier: function () { return currentLevel && currentLevel.modifier ? currentLevel.modifier.type : null; },
      autoSolve: function () { if (engineHandle && typeof engineHandle.solve === 'function') { engineHandle.solve(); return true; } return false; },
      modalOpen: function () { return !!modalRoot.querySelector('.modal'); },
      nextKey: function () { var elNode = qs('#next-key-value'); return elNode ? elNode.textContent : null; },
      expireModifier: function () { if (session && session.modifier && session.modifier.type === 'timed') { session.timerDeadline = Date.now() - 1; return true; } return false; },
      arcade: function () { return arcade ? { mode: arcade.mode, score: arcade.score || 0, combo: arcade.combo || 0, lives: arcade.lives, solved: arcade.solved, errors: arcade.errors || 0, index: arcade.index || 0, timeLeft: arcade.timeLeft, finished: !!arcade.finished } : null; },
      arcadeSolve: function () { if (engineHandle && typeof engineHandle.solve === 'function') { engineHandle.solve(); return true; } return false; },
      finishArcade: function () { if (arcade && arcade.mode === 'rush' && !arcade.finished) { arcade.timeLeft = 0; endRush(); return true; } return false; },
      startArcade: function (mode) { if (mode === 'daily') startDaily(); else startRush(); }
    };
  }

  /* ---------- boot ---------- */
  renderHome();

})(typeof window !== 'undefined' ? window : globalThis);
