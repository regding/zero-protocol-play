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
    pixel: '像素隐写 · PIXEL LSB', shell: '终端命令 · SHELL', final: '零号核心 · FINAL CORE'
  };
  function engineLabel(name) { return ENGINE_LABELS[name] || name; }

  function chapterOf(lvl) { return ZP.CHAPTERS[lvl.chapter - 1]; }
  function knowledgeFor(lvl) {
    return (ZP.KNOWLEDGE && ZP.KNOWLEDGE[lvl.id]) || '每一条安全规则背后，都是对真实攻击面的理解。';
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
    if (cs.cleared > 0 || ZP.isCleared(state, (chapterId - 1) * 12) || chapterId === 1) return { key: 'active', label: '进行中' };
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
        '<span class="topbar-progress" title="已攻破节点">CLEARED <b>' + pad3(clearedCount()) + '</b> / 108</span>' +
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
    doc.title = '零界协议 ZERO PROTOCOL · 108 关黑客闯关';
    doc.documentElement.style.setProperty('--accent', '#7df9c6');
    var cleared = clearedCount(), stars = totalStars(), pct = Math.round(cleared / ZP.TOTAL_LEVELS * 100);
    var cta = cleared === 0 ? '开始入侵' : cleared >= ZP.TOTAL_LEVELS ? '重访零号核心' : '继续入侵 · NODE ' + pad3(nextNodeId());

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
            '<p class="eyebrow"><span class="pulse-dot"></span> BLACKSITE TRAINING SIMULATION // 108 NODES</p>' +
            '<h1 class="hero-title"><span class="glitch" data-text="零界协议">零界协议</span></h1>' +
            '<p class="hero-latin">ZERO PROTOCOL <span>//</span> HACKER ASCENT</p>' +
            '<p class="hero-lede">九个章节，一百零八道门。从 ASCII、CIDR、TCP 到防火墙、逻辑门、SQL、正则与 LSB 隐写——每关一个真实计算机知识点，破解谜题、提取密钥，再亲手打开下一扇门。</p>' +
            '<div class="hero-cta">' +
              '<button type="button" class="btn btn-primary btn-xl" data-action="continue"><span>' + esc(cta) + '</span>' + icon('arrow') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-xl" data-action="map">查看节点图</button>' +
            '</div>' +
            '<div class="hero-stats">' +
              '<div><b>108</b><span>NODES</span></div>' +
              '<div><b>9</b><span>CHAPTERS</span></div>' +
              '<div><b>24</b><span>MECHANICS</span></div>' +
              '<div><b>' + stars + '</b><span>/ 324 STARS</span></div>' +
            '</div>' +
          '</div>' +
          '<aside class="hero-console" aria-label="系统状态终端">' +
            '<div class="console-head"><span class="console-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>root@zeroprotocol:~</span><span class="console-live">LIVE</span></div>' +
            '<div class="console-body">' +
              '<p><span class="c-dim">00:13</span> <span class="c-cyan">./init</span> --target zero-core --nodes 108</p>' +
              '<p><span class="c-ok">[ OK ]</span> cipher / network / logic / data modules loaded</p>' +
              '<p><span class="c-ok">[ OK ]</span> keychain daemon online</p>' +
              '<p><span class="c-dim">&gt;</span> operative progress: <span class="c-amber">' + cleared + ' / 108 cleared</span></p>' +
              '<div class="console-progress"><span>BREACH PROGRESS</span><div class="progress"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>' +
              '<p><span class="c-cyan">&gt;</span> next access key <span class="key-inline">' + esc(nextKeyDisplay()) + '</span></p>' +
              '<div class="console-matrix" aria-hidden="true">' + matrixHtml + '</div>' +
              '<p class="console-cursor"><span class="c-ok">root@zp</span>:<span class="c-cyan">~</span>$ <span class="cursor-block"></span></p>' +
            '</div>' +
          '</aside>' +
        '</section>' +

        '<section class="feature-strip" aria-label="游戏特性">' +
          '<article class="feature-card"><span class="feature-no">/01</span><h3>密钥链推进</h3><p>每攻破一个节点，系统签发下一节点的访问密钥。下一关必须验证这枚密钥，才能接入真正的谜题。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/02</span><h3>24 种交互机制</h3><p>密码轮盘、端口扫描、防火墙规则、逻辑电路、SQL 终端、机器人编程、像素隐写……每一章都换一种思考方式。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/03</span><h3>真实计算机知识</h3><p>108 张知识卡覆盖 ASCII、CIDR、TCP、访问控制、逻辑门、SQL、正则、XOR、LSB 隐写等主题，通关同时补齐网络与安全意识。</p></article>' +
          '<article class="feature-card"><span class="feature-no">/04</span><h3>零依赖 · 离线可玩</h3><p>纯原生 HTML / CSS / JavaScript，没有后端、没有第三方资源。进度、星级与密钥存在本地，双击页面就能开始。</p></article>' +
        '</section>' +

        '<section class="chapters-preview">' +
          '<div class="section-heading"><div><p class="eyebrow">NODE TOPOLOGY</p><h2>九个章节，从脚本小子到零日深渊</h2></div>' +
            '<button type="button" class="btn btn-ghost" data-action="map">展开节点图' + icon('arrow') + '</button></div>' +
          '<div class="chapter-preview-grid">' + chapterCards + '</div>' +
        '</section>' +

        '<footer class="site-footer"><span>ZERO PROTOCOL // 零界协议 · 108 节点 · 本地存档</span><span>零依赖静态站 · <a href="https://github.com/regding/zero-protocol" target="_blank" rel="noopener">GitHub ↗</a></span></footer>' +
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

    var chaptersHtml = ZP.CHAPTERS.map(function (c) {
      var cs = chapterStats(c.id), st = chapterStatus(c.id);
      var tiles = ZP.LEVELS.filter(function (l) { return l.chapter === c.id; }).map(function (lvl) {
        var ns = ZP.nodeState(state, lvl.id);
        var entered = ZP.isCleared(state, lvl.id);
        var isCurrent = lvl.id === nextId && ns !== 'locked';
        var mark = ns === 'cleared' ? '✓' : ns === 'gate' ? 'KEY' : ns === 'open' ? '▶' : '·';
        var aria = '节点 ' + pad3(lvl.id) + '，' + lvl.title + '，' + (ns === 'cleared' ? '已攻破 ' + state.cleared[lvl.id].stars + ' 星' : ns === 'gate' ? '需要访问密钥' : ns === 'open' ? '可进入' : '未解锁');
        return '<button type="button" class="node-tile is-' + ns + (isCurrent ? ' is-current' : '') + '" data-action="node" data-id="' + lvl.id + '"' + (ns === 'locked' ? ' disabled' : '') + ' aria-label="' + esc(aria) + '" title="' + esc(pad3(lvl.id) + ' · ' + lvl.title + ' · ' + lvl.en) + '">' +
          '<span class="nt-no">' + pad2(lvl.localNo) + '</span>' +
          '<span class="nt-mark">' + mark + '</span>' +
          (entered ? '<span class="nt-stars" aria-hidden="true">' + starRow(state.cleared[lvl.id].stars) + '</span>' : '<span class="nt-stars nt-stars--empty" aria-hidden="true"></span>') +
        '</button>';
      }).join('');
      return '<section class="chapter-card is-' + st.key + '" id="chapter-' + c.id + '" style="--ch-accent:' + c.accent + '">' +
        '<div class="chapter-card__head">' +
          '<div class="cc-code">CH.' + c.code + '</div>' +
          '<div class="cc-title"><h2>' + esc(c.name) + '</h2><span>' + esc(c.en) + ' · ' + esc(c.tag) + '</span></div>' +
          '<span class="cc-state">' + (st.key === 'done' ? '✓ 已攻破' : cs.cleared + ' / 12') + '</span>' +
        '</div>' +
        '<p class="chapter-card__blurb">' + esc(c.blurb) + '</p>' +
        '<div class="cc-progress"><i style="width:' + Math.round(cs.cleared / cs.total * 100) + '%"></i></div>' +
        '<div class="node-grid">' + tiles + '</div>' +
        '<div class="chapter-card__foot"><span>' + cs.cleared + ' / 12 节点</span><span>★ ' + cs.stars + ' / 36</span></div>' +
      '</section>';
    }).join('');

    viewRoot.innerHTML = topbar('map') +
      '<main class="map-page">' +
        '<div class="page-head">' +
          '<div><p class="eyebrow">NODE TOPOLOGY // SELECT ACCESS POINT</p><h1>节点拓扑</h1>' +
            '<p class="page-sub">已攻破 <b>' + cleared + '</b> / 108 · 已收集 <b>' + stars + '</b> / 324 ★ · 下一个目标 <b>NODE ' + pad3(nextId) + '</b></p></div>' +
          '<button type="button" class="btn btn-primary btn-lg" data-action="continue"><span>' + esc(cta) + '</span>' + icon('arrow') + '</button>' +
        '</div>' +
        '<div class="overall-progress"><div class="progress progress--lg"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b><span>整体入侵进度</span></div>' +
        '<div class="map-legend"><span><i class="ml is-cleared"></i>已攻破</span><span><i class="ml is-gate"></i>待验证密钥</span><span><i class="ml is-open"></i>可进入</span><span><i class="ml is-locked"></i>未解锁</span><span class="map-legend__note">点击已解锁节点即可接入；每关通关后密钥自动写入本地密钥链。</span></div>' +
        '<div class="chapter-grid">' + chaptersHtml + '</div>' +
        '<footer class="site-footer"><span>ZERO PROTOCOL // NODE TOPOLOGY</span><span>108 节点 · 9 章节 · 24 机制</span></footer>' +
      '</main>';

    global.scrollTo(0, 0);
    if (anchorChapter) {
      var target = doc.getElementById('chapter-' + anchorChapter);
      if (target) {
        setTimeout(function () {
          try { target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }); } catch (e) { target.scrollIntoView(); }
          target.classList.add('is-focused');
          setTimeout(function () { target.classList.remove('is-focused'); }, 1800);
        }, 30);
      }
    }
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
      gatePassed: false, solved: false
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
              '<div class="chip-row"><span class="chip">' + ch.code + '</span><span class="chip">12 节点</span><span class="chip">' + esc(engineLabel(lvl.engine).split(' · ')[0]) + '</span></div>' +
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
    return '<section class="side-card keycard" id="keycard">' + keycardHtml(lvl, session.solved) + '</section>' +
      '<section class="side-card hintcard">' +
        '<div class="side-head"><span class="side-title">提示</span><span class="mini-label">HINTS · 使用会降低星级</span></div>' +
        '<ol class="hint-list" id="hint-list">' + hintsListHtml() + '</ol>' +
        '<button type="button" class="btn btn-ghost btn-block" id="hint-btn"' + (session.hintsShown >= 3 || session.solved ? ' disabled' : '') + '>' + hintButtonLabel() + '</button>' +
      '</section>' +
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
          '<span>CH.' + ch.code + ' ' + esc(ch.name) + '</span><span>/</span><span>NODE ' + pad3(lvl.id) + ' / 108</span>' +
        '</div>' +
        '<section class="node-head">' +
          '<div class="node-head__main">' +
            '<div class="node-tags">' +
              '<span class="chip chip--chapter" style="--chip-accent:' + ch.accent + '">' + ch.code + ' · ' + esc(ch.name) + '</span>' +
              '<span class="chip chip--engine">' + esc(engineLabel(lvl.engine)) + '</span>' +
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
        flash(msg || '访问被拒绝。', 'bad');
        shakeWorkspace();
        if (ZP.audio) ZP.audio.play('err');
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
            '<p class="eyebrow">ZERO-DAY CLEARED // 108 / 108 NODES</p>' +
            '<h2 class="success-title" id="success-title" data-text="零号协议已解锁">零号协议已解锁</h2>' +
            '<p class="success-node">从一条偏移的广播，到零号核心 <span>THE KEYCHAIN IS CLOSED</span></p>' +
            '<p class="final-narrative">你穿过九个章节、一百零八个节点，破解了密码、网络、逻辑、数据与幽灵协议。零号核心交出了最高权限密钥。</p>' +
            '<div class="modal-knowledge modal-knowledge--final"><span class="mini-label">FINAL FIELD NOTE // 最后一张知识卡</span><p>' + rich(knowledgeFor(level)) + '</p></div>' +
            '<div class="master-key-block">' +
              '<span class="mini-label">MASTER KEY // 最高权限密钥</span>' +
              '<div class="key-display key-display--lg key-display--master"><code id="master-key-value">ZERO-ROOT-108</code><button type="button" class="btn btn-ghost btn-sm" data-modal="copy" data-copy="ZERO-ROOT-108">' + icon('copy') + ' 复制</button></div>' +
            '</div>' +
            '<div class="final-summary">' +
              '<div><span>攻破节点</span><b>108 / 108</b></div>' +
              '<div><span>总星级</span><b>' + starsAll + ' / 324 ★</b></div>' +
              '<div><span>累计最佳用时</span><b>' + fmtTime(totalBest) + '</b></div>' +
              '<div><span>完成章节</span><b>9 / 9</b></div>' +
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

  /* ---------- global events ---------- */
  viewRoot.addEventListener('click', function (ev) {
    var copyBtn = ev.target.closest('[data-copy]');
    if (copyBtn) { copyText(copyBtn.dataset.copy, copyBtn); if (ZP.audio) ZP.audio.play('click'); return; }
    var actEl = ev.target.closest('[data-action]');
    if (!actEl) return;
    var action = actEl.dataset.action;
    if (action === 'home') { if (ZP.audio) ZP.audio.play('click'); renderHome(); }
    else if (action === 'map') { if (ZP.audio) ZP.audio.play('click'); renderMap(); }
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
      autoSolve: function () { if (engineHandle && typeof engineHandle.solve === 'function') { engineHandle.solve(); return true; } return false; },
      modalOpen: function () { return !!modalRoot.querySelector('.modal'); },
      nextKey: function () { var elNode = qs('#next-key-value'); return elNode ? elNode.textContent : null; }
    };
  }

  /* ---------- boot ---------- */
  renderHome();

})(typeof window !== 'undefined' ? window : globalThis);
