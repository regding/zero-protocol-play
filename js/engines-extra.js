/* ZERO PROTOCOL · expansion engines: route, dns, hamming, radix, nonogram, alphametic, zebra */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, el = U.el, qs = U.qs, qsa = U.qsa, makeRoot = U.makeRoot, answerForm = U.answerForm;
  var doc = global.document;
  ZP.engines = ZP.engines || {};
  function register(name, mount) { ZP.engines[name] = { mount: mount }; }
  function clampIdx(i, len) { return ((i % len) + len) % len; }

  /* ================================================================== *
   * route — longest-prefix-match routing table
   * ================================================================== */
  register('route', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'route');
    var queries = d.queries || [];
    var idx = 0, solved = [];
    var ifaces = [];
    d.table.forEach(function (r) { if (ifaces.indexOf(r.iface) === -1) ifaces.push(r.iface); });

    function renderRoute() {
      var q = queries[idx];
      var history = solved.slice().reverse().map(function (s) {
        return '<div class="route-resolved"><code>' + esc(s.ip) + '</code><span>→</span><b>' + esc(s.iface) + '</b><small>' + esc(s.cidr) + '</small></div>';
      }).join('');
      root.innerHTML =
        '<div class="route-layout">' +
          '<div class="route-table-panel"><div class="fw-panel-head"><span class="mini-label">ROUTING TABLE // 最长前缀匹配</span><span class="term-tag">LPM</span></div>' +
            '<div class="route-table">' +
              '<div class="route-row route-row--head"><span>目的网络</span><span>出接口</span><span>Metric</span></div>' +
              d.table.slice().sort(function (a, b) { return a.cidr.localeCompare(b.cidr); }).map(function (r) {
                return '<div class="route-row"><code>' + esc(r.cidr) + '</code><b>' + esc(r.iface) + '</b><span>' + esc(r.metric == null ? 0 : r.metric) + '</span></div>';
              }).join('') +
            '</div>' +
            '<p class="route-help">路由表按“最长前缀优先”选择；前缀长度相同再比较 Metric（越小越优先）。若都不匹配则走默认路由 0.0.0.0/0。</p>' +
          '</div>' +
          '<div class="route-query-panel">' +
            '<div class="fw-panel-head"><span class="mini-label">PACKET DESTINATION</span><span class="route-progress">' + (idx + 1) + ' / ' + queries.length + '</span></div>' +
            '<div class="route-query-body">' +
              (q ? '<div class="route-dest"><span class="mini-label">目的 IP</span><code>' + esc(q.ip) + '</code></div>' +
              '<div class="mini-label">选择出接口</div><div class="route-ifaces">' +
                ifaces.map(function (iface) { return '<button type="button" class="route-iface" data-iface="' + esc(iface) + '">' + esc(iface) + '</button>'; }).join('') +
              '</div>' : '<p class="sql-placeholder">所有数据包都已转发。</p>') +
              (history ? '<div class="route-history"><span class="mini-label">RESOLVED</span>' + history + '</div>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
      root.classList.toggle('is-solved-engine', idx >= queries.length);
    }

    root.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.route-iface');
      if (!btn) return;
      var q = queries[idx];
      if (!q) return;
      var match = ZP.longestPrefixMatch(d.table, q.ip);
      if (match && match.iface === btn.dataset.iface) {
        solved.push({ ip: q.ip, iface: btn.dataset.iface, cidr: match.cidr, metric: match.metric == null ? 0 : match.metric });
        idx++;
        renderRoute();
        if (idx >= queries.length) api.complete();
        else api.flash('转发正确：' + q.ip + ' → ' + btn.dataset.iface + '。继续下一个数据包。', 'ok');
      } else {
        api.reject('最长前缀匹配不指向 ' + btn.dataset.iface + '。把所有匹配的目的网络列出来，选前缀最长的那条。');
      }
    });
    renderRoute();
    return {
      solve: function () {
        solved = queries.map(function (q) {
          var m = ZP.longestPrefixMatch(d.table, q.ip);
          return { ip: q.ip, iface: m.iface, cidr: m.cidr, metric: m.metric == null ? 0 : m.metric };
        });
        idx = queries.length;
        renderRoute();
        api.complete();
      }
    };
  });

  /* ================================================================== *
   * dns — follow CNAME chain and land on the terminal record
   * ================================================================== */
  register('dns', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'dns');
    var records = d.records.slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name)) || String(a.type).localeCompare(String(b.type));
    });
    var start = String(d.start).toLowerCase();
    var current = start, step = 0, chain = [], done = false;

    function renderDns() {
      var chainHtml = '<span class="dns-hop dns-hop--start">' + esc(d.start) + '</span>';
      chain.forEach(function (r) {
        chainHtml += '<span class="dns-arrow">→</span><span class="dns-hop"><b>' + esc(r.type) + '</b>' + esc(String(r.value).toLowerCase()) + '</span>';
      });
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>RESOLVER // QUERY TYPE A</span><span class="term-tag">' + esc(d.start) + '</span></div>' +
          '<div class="dns-chain" id="dns-chain">' + chainHtml + '</div>' +
          '<div class="dns-current"><span class="mini-label">' + (done ? 'RESOLVED' : '当前查询名') + '</span><code>' + esc(current) + '</code>' +
            '<button type="button" class="text-btn" id="dns-reset">重置解析</button></div>' +
        '</div>' +
        '<div class="mini-label">ZONE RECORDS // 点击下一条应查询的记录</div>' +
        '<div class="dns-records" id="dns-records"></div>';
      var recEl = qs(root, '#dns-records');
      records.forEach(function (r) {
        var used = chain.some(function (c) { return c.id === r.id; });
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'dns-record' + (used ? ' is-used' : '');
        b.dataset.id = r.id;
        b.disabled = used || done;
        b.innerHTML = '<span class="dns-type dns-type--' + esc(r.type) + '">' + esc(r.type) + '</span>' +
          '<code class="dns-name">' + esc(r.name) + '</code><span class="dns-val">' + esc(r.value) + '</span><small>TTL ' + esc(r.ttl == null ? 300 : r.ttl) + '</small>';
        b.setAttribute('aria-label', esc(r.name + ' ' + r.type + ' ' + r.value));
        recEl.appendChild(b);
      });
      qs(root, '#dns-reset').addEventListener('click', function () {
        if (done) return;
        current = start; step = 0; chain = [];
        renderDns();
      });
    }

    root.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.dns-record');
      if (!btn || btn.disabled || done) return;
      var rec = records.find(function (r) { return r.id === btn.dataset.id; });
      if (!rec) return;
      var expected = d.solution[step];
      if (rec.id !== expected) {
        api.reject('记录不匹配：当前查询名是 ' + current + '，应选择该名称对应类型的下一步记录。');
        return;
      }
      chain.push(rec);
      step++;
      if (rec.type === 'CNAME') current = String(rec.value).toLowerCase();
      if (step >= d.solution.length) {
        done = true;
        renderDns();
        api.complete();
      } else {
        renderDns();
        api.flash('命中 ' + rec.name + ' ' + rec.type + ' → ' + rec.value + '。继续解析。', 'ok');
      }
    });
    renderDns();
    return {
      solve: function () {
        chain = [];
        d.solution.forEach(function (id) {
          var rec = records.find(function (r) { return r.id === id; });
          chain.push(rec);
          if (rec.type === 'CNAME') current = String(rec.value).toLowerCase();
        });
        step = d.solution.length; done = true;
        renderDns();
        api.complete();
      }
    };
  });

  /* ================================================================== *
   * hamming — Hamming(7,4) decode / single-error repair
   * ================================================================== */
  register('hamming', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'hamming');
    var bits = d.received.slice();
    var selectedPos = null;
    var labels = ['p1', 'p2', 'D1', 'p4', 'D2', 'D3', 'D4'];
    var done = false;

    function parityChecks() {
      return [
        { name: 'P1 组', desc: '位 1·3·5·7', ok: (bits[0] ^ bits[2] ^ bits[4] ^ bits[6]) === 0 },
        { name: 'P2 组', desc: '位 2·3·6·7', ok: (bits[1] ^ bits[2] ^ bits[5] ^ bits[6]) === 0 },
        { name: 'P4 组', desc: '位 4·5·6·7', ok: (bits[3] ^ bits[4] ^ bits[5] ^ bits[6]) === 0 }
      ];
    }

    function renderHamming() {
      var mode = d.mode || 'repair';
      root.innerHTML =
        '<div class="term-window hamming-window">' +
          '<div class="term-head"><span>HAMMING(7,4) // ' + (mode === 'repair' ? 'SINGLE-ERROR REPAIR' : 'VALID CODEWORD DECODE') + '</span><span class="term-tag">p1 p2 D1 p4 D2 D3 D4</span></div>' +
          '<div class="hamming-bits" id="ham-bits"></div>' +
          '<div class="hamming-parity" id="ham-parity"></div>' +
        '</div>' +
        '<div id="ham-action"></div>';
      var bitsEl = qs(root, '#ham-bits');
      bits.forEach(function (b, i) {
        var btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'ham-bit' + (b ? ' is-one' : '') + (selectedPos === i + 1 ? ' is-selected' : '');
        btn.dataset.pos = String(i + 1);
        btn.disabled = mode !== 'repair' || done;
        btn.innerHTML = '<span class="ham-label">' + labels[i] + '</span><b>' + b + '</b><small>#' + (i + 1) + '</small>';
        btn.setAttribute('aria-label', ZP.pick('第 ' + (i + 1) + ' 位 ' + labels[i] + '，值 ' + b + (selectedPos === i + 1 ? '，已标记' : ''), 'Bit ' + (i + 1) + ' ' + labels[i] + ', value ' + b + (selectedPos === i + 1 ? ', marked' : '')));
        bitsEl.appendChild(btn);
      });
      var parEl = qs(root, '#ham-parity');
      parityChecks().forEach(function (pc) {
        var span = doc.createElement('span');
        span.className = 'ham-check ' + (pc.ok ? 'is-ok' : 'is-bad');
        span.innerHTML = '<b>' + pc.name + '</b><small>' + pc.desc + '</small><i>' + (pc.ok ? '通过' : '失败') + '</i>';
        parEl.appendChild(span);
      });
      var actionEl = qs(root, '#ham-action');
      if (mode === 'repair') {
        actionEl.innerHTML = '<div class="ham-actions"><span class="ham-hint">' + (selectedPos ? '已标记第 ' + selectedPos + ' 位（' + labels[selectedPos - 1] + '）' : '点击你认为出错的那一位，然后校验翻转结果。') + '</span>' +
          '<button type="button" class="btn btn-primary" id="ham-submit">翻转标记位并校验</button></div>';
      } else {
        var keypad = '<div class="mini-label">数据位 D1 D2 D3 D4 组成的十六进制值是？</div><div class="ham-nibbles">';
        for (var n = 0; n < 16; n++) keypad += '<button type="button" class="ham-nibble" data-nibble="' + n + '">' + n.toString(16).toUpperCase() + '</button>';
        keypad += '</div>';
        actionEl.innerHTML = keypad;
      }
    }

    function submitRepair() {
      if (done) return;
      if (!selectedPos) { api.info('先点击一个你认为出错的位。'); return; }
      if (selectedPos === d.errorPos) {
        done = true;
        api.complete();
      } else {
        api.reject('翻转第 ' + selectedPos + ' 位后校验综合仍不为 0，它不是错误位。');
      }
    }

    root.addEventListener('click', function (ev) {
      var bitBtn = ev.target.closest('.ham-bit');
      if (bitBtn && !bitBtn.disabled) {
        var p = Number(bitBtn.dataset.pos);
        selectedPos = selectedPos === p ? null : p;
        renderHamming();
        return;
      }
      if (ev.target.closest('#ham-submit')) { submitRepair(); return; }
      var nib = ev.target.closest('.ham-nibble');
      if (nib && !done) {
        var val = Number(nib.dataset.nibble);
        if (val === d.nibble) { done = true; api.complete(); }
        else api.reject('解码不正确：按 D1 D2 D3 D4 的权重 8·4·2·1 重新组合。');
      }
    });
    renderHamming();
    return {
      solve: function () {
        if ((d.mode || 'repair') === 'repair') selectedPos = d.errorPos;
        done = true;
        if ((d.mode || 'repair') === 'repair') { renderHamming(); }
        api.complete();
      }
    };
  });

  /* ================================================================== *
   * radix — two's complement register + number-base conversion
   * ================================================================== */
  var BASE_LABELS = { 2: 'BIN 二进制', 8: 'OCT 八进制', 10: 'DEC 十进制', 16: 'HEX 十六进制' };
  register('radix', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'radix');
    if (d.mode === 'twos') {
      var width = d.width || 8;
      var targetBits = ZP.twosBits(d.value, width);
      var bits = new Array(width).fill(0);
      var done = false;
      function renderTwos() {
        var bitStr = bits.join('');
        var unsigned = parseInt(bitStr, 2);
        var signed = ZP.twosValue(bitStr);
        var hex = unsigned.toString(16).toUpperCase();
        root.innerHTML =
          '<div class="term-window">' +
            '<div class="term-head"><span>TWO\'S COMPLEMENT REGISTER // ' + width + '-BIT</span><span class="term-tag">' + width + ' bits</span></div>' +
            '<div class="twos-target"><span class="mini-label">目标有符号数</span><b>' + esc(d.value) + '</b><small>范围 ' + (-Math.pow(2, width - 1)) + ' ～ ' + (Math.pow(2, width - 1) - 1) + '</small></div>' +
            '<div class="twos-register" id="twos-register"></div>' +
            '<div class="twos-readout"><div><span class="mini-label">UNSIGNED</span><b>' + unsigned + '</b></div><div><span class="mini-label">SIGNED</span><b id="twos-signed" class="' + (signed === d.value ? 'is-match' : '') + '">' + signed + '</b></div><div><span class="mini-label">HEX</span><b>0x' + hex + '</b></div></div>' +
          '</div>' +
          '<div class="twos-actions"><button type="button" class="btn btn-ghost" id="twos-zero">全部清零</button><button type="button" class="btn btn-ghost" id="twos-ones">全部置一</button></div>';
        var reg = qs(root, '#twos-register');
        bits.forEach(function (b, i) {
          var btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'twos-bit' + (b ? ' is-one' : '') + (i === 0 ? ' is-sign' : '');
          btn.dataset.i = String(i);
          btn.innerHTML = '<b>' + b + '</b><small>b' + (width - 1 - i) + '</small>';
          btn.setAttribute('aria-label', ZP.pick('第 ' + (width - i) + ' 位，当前 ' + b + (i === 0 ? '，符号位' : ''), 'Bit ' + (width - i) + ', currently ' + b + (i === 0 ? ', sign bit' : '')));
          reg.appendChild(btn);
        });
      }
      root.addEventListener('click', function (ev) {
        if (done) return;
        var bit = ev.target.closest('.twos-bit');
        if (bit) {
          bits[Number(bit.dataset.i)] ^= 1;
          renderTwos();
          if (bits.join('') === targetBits) { done = true; api.complete(); }
          return;
        }
        if (ev.target.closest('#twos-zero')) { bits = new Array(width).fill(0); renderTwos(); if (bits.join('') === targetBits) { done = true; api.complete(); } }
        else if (ev.target.closest('#twos-ones')) { bits = new Array(width).fill(1); renderTwos(); if (bits.join('') === targetBits) { done = true; api.complete(); } }
      });
      renderTwos();
      return {
        solve: function () {
          bits = targetBits.split('').map(Number);
          renderTwos();
          done = true;
          api.complete();
        }
      };
    }

    // convert mode
    var fromLabel = BASE_LABELS[d.fromBase] || (d.fromBase + ' 进制');
    var toLabel = BASE_LABELS[d.toBase] || (d.toBase + ' 进制');
    root.innerHTML =
      '<div class="term-window radix-window">' +
        '<div class="term-head"><span>BASE CONVERTER // ' + d.fromBase + ' → ' + d.toBase + '</span><span class="term-tag">' + esc(d.value) + '</span></div>' +
        '<div class="radix-cards">' +
          '<div class="radix-card"><span class="mini-label">FROM · ' + esc(fromLabel) + '</span><b>' + esc(d.value) + '</b></div>' +
          '<span class="radix-arrow" aria-hidden="true">→</span>' +
          '<div class="radix-card radix-card--ask"><span class="mini-label">TO · ' + esc(toLabel) + '</span><b>?</b></div>' +
        '</div>' +
        '<p class="radix-note">' + ZP.pick(esc(d.fromBase) + ' 进制的每一位权重是 ' + esc(d.fromBase) + ' 的幂；转换为 ' + esc(d.toBase) + ' 进制时可用除基取余或按位权展开。十六进制请使用大写 A–F。', 'Each digit in base ' + esc(d.fromBase) + ' has a place value that is a power of ' + esc(d.fromBase) + '. Convert to base ' + esc(d.toBase) + ' by repeated division or by expanding place values. Use uppercase A–F for hex.') + '</p>' +
      '</div>';
    var form = answerForm(api, { placeholder: '输入 ' + d.toBase + ' 进制结果', caption: 'BASE CONVERSION ANSWER' });
    root.appendChild(form.node);
    return { solve: function () { form.submit(level.answer); } };
  });

  /* ================================================================== *
   * nonogram — picture logic (any picture matching row & column clues passes)
   * ================================================================== */
  register('nonogram', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'nonogram');
    var rows = d.rows, cols = d.cols, rowClues = d.rowClues, colClues = d.colClues;
    var cells = new Array(rows * cols).fill(0); // 0 empty, 1 filled, 2 marked X
    var solved = false;
    function clueText(clue) { return clue.length ? clue.join(' ') : '0'; }
    function nonoLabel(r, c, v) {
      return ZP.pick('第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列，' + (v === 0 ? '空白' : v === 1 ? '已填色' : '已标记 ×'), 'Row ' + (r + 1) + ', column ' + (c + 1) + ', ' + (v === 0 ? 'empty' : v === 1 ? 'filled' : 'marked ×'));
    }
    function renderNonogram() {
      var html = '<div class="nono-board" style="--cols:' + cols + '">';
      html += '<div class="nono-row nono-top"><div class="nono-corner"></div>';
      for (var c = 0; c < cols; c++) html += '<div class="nono-col-clue">' + clueText(colClues[c]) + '</div>';
      html += '</div>';
      for (var r = 0; r < rows; r++) {
        html += '<div class="nono-row"><div class="nono-row-clue">' + clueText(rowClues[r]) + '</div>';
        for (var cc = 0; cc < cols; cc++) {
          var i = r * cols + cc, v = cells[i];
          var label = nonoLabel(r, cc, v);
          html += '<button type="button" class="nono-cell is-' + (v === 0 ? 'empty' : v === 1 ? 'filled' : 'marked') + '" data-i="' + i + '" aria-label="' + label + '" aria-pressed="' + (v === 1 ? 'true' : 'false') + '">' + (v === 2 ? '<span aria-hidden="true">×</span>' : '') + '</button>';
        }
        html += '</div>';
      }
      html += '</div>';
      root.innerHTML = '<div class="nono-wrap"><div class="nono-head"><span class="mini-label">NONOGRAM // ' + rows + '×' + cols + '</span><span class="nono-tip">点击循环：空白 → 填色 → 标记 ×</span></div>' +
        html +
        '<div class="nono-actions"><button type="button" class="btn btn-ghost" id="nono-clear">清空</button><button type="button" class="btn btn-primary" id="nono-submit">提交图案</button></div></div>';
    }
    function submitNonogram() {
      if (solved) return;
      var filled = cells.map(function (v) { return v === 1 ? 1 : 0; });
      if (ZP.nonogramCheck(rows, cols, rowClues, colClues, filled)) { solved = true; api.complete(); }
      else api.reject('还有行或列不满足线索。标记 × 只用于辅助思考，不计入填色。');
    }
    root.addEventListener('click', function (ev) {
      if (solved) return;
      var cell = ev.target.closest('.nono-cell');
      if (cell) {
        var i = Number(cell.dataset.i);
        cells[i] = (cells[i] + 1) % 3;
        var v = cells[i];
        cell.className = 'nono-cell is-' + (v === 0 ? 'empty' : v === 1 ? 'filled' : 'marked');
        cell.setAttribute('aria-pressed', v === 1 ? 'true' : 'false');
        cell.innerHTML = v === 2 ? '<span aria-hidden="true">×</span>' : '';
        var r = Math.floor(i / cols), c = i % cols;
        cell.setAttribute('aria-label', nonoLabel(r, c, v));
        return;
      }
      if (ev.target.closest('#nono-clear')) { cells = new Array(rows * cols).fill(0); renderNonogram(); }
      else if (ev.target.closest('#nono-submit')) submitNonogram();
    });
    renderNonogram();
    return {
      solve: function () {
        cells = d.solution.map(function (b) { return b ? 1 : 0; });
        renderNonogram();
        submitNonogram();
      }
    };
  });

  /* ================================================================== *
   * alphametic — cryptarithm: distinct letters = distinct digits
   * ================================================================== */
  register('alphametic', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'alphametic');
    var letters = ZP.alphameticLetters(d.addends, d.result);
    var leading = {};
    leading[d.result.charAt(0)] = true;
    d.addends.forEach(function (w) { leading[w.charAt(0)] = true; });
    var mapping = {};
    var selected = letters[0] || null;
    var solved = false;

    function usedDigits(exceptLetter) {
      var used = {};
      letters.forEach(function (l) { if (l !== exceptLetter && mapping[l] != null) used[mapping[l]] = true; });
      return used;
    }
    function wordHtml(word) {
      var h = '<span class="alpha-word">';
      for (var i = 0; i < word.length; i++) {
        var l = word[i];
        h += '<button type="button" class="alpha-letter' + (selected === l ? ' is-selected' : '') + (mapping[l] != null ? ' is-assigned' : '') + '" data-letter="' + l + '" aria-label="' + ZP.pick('字母 ' + l + (mapping[l] != null ? '，已分配 ' + mapping[l] : '，未分配'), 'Letter ' + l + (mapping[l] != null ? ', assigned ' + mapping[l] : ', unassigned')) + '"><b>' + l + '</b><i>' + (mapping[l] != null ? mapping[l] : '·') + '</i></button>';
      }
      h += '</span>';
      return h;
    }
    function renderAlpha() {
      var eq = '<div class="alpha-equation" aria-label="字母算式">';
      d.addends.forEach(function (w, i) {
        eq += '<div class="alpha-line"><span class="alpha-op">' + (i === 0 ? '' : '+') + '</span>' + wordHtml(w) + '</div>';
      });
      eq += '<div class="alpha-rule"></div><div class="alpha-line"><span class="alpha-op">=</span>' + wordHtml(d.result) + '</div></div>';
      var pad = '<div class="alpha-pad"><div class="alpha-pad-head"><span class="mini-label">DIGIT PALETTE // 0–9 每个数字只能用一次</span><span class="alpha-sel">' + (selected ? '当前字母：<b>' + selected + '</b>' : '先点一个字母') + '</span></div><div class="alpha-digits">';
      var used = usedDigits(selected);
      for (var n = 0; n <= 9; n++) {
        var cur = selected && mapping[selected] === n;
        var disabled = !!used[n];
        pad += '<button type="button" class="alpha-digit' + (cur ? ' is-current' : '') + (disabled ? ' is-used' : '') + '" data-digit="' + n + '"' + (disabled ? ' disabled' : '') + '>' + n + '</button>';
      }
      pad += '</div></div>';
      root.innerHTML = eq + pad +
        '<div class="alpha-actions"><button type="button" class="btn btn-ghost" id="alpha-clear">清空映射</button><button type="button" class="btn btn-primary" id="alpha-submit">提交算式</button></div>';
    }
    function validateAlpha() {
      if (solved) return;
      var missing = letters.filter(function (l) { return mapping[l] == null; });
      if (missing.length) { api.info('还有字母没有分配数字：' + missing.join('、') + '。'); return; }
      if (ZP.alphameticCheck(d, mapping)) { solved = true; api.complete(); }
      else api.reject('算式不成立：检查每一列的进位、结果位数，以及所有字母是否对应不同数字。');
    }
    root.addEventListener('click', function (ev) {
      if (solved) return;
      var letterBtn = ev.target.closest('.alpha-letter');
      if (letterBtn) { selected = letterBtn.dataset.letter; renderAlpha(); return; }
      var digitBtn = ev.target.closest('.alpha-digit');
      if (digitBtn && !digitBtn.disabled && selected) {
        var digit = Number(digitBtn.dataset.digit);
        if (mapping[selected] === digit) { delete mapping[selected]; renderAlpha(); return; }
        if (leading[selected] && digit === 0) { api.info('首位字母 ' + selected + ' 不能为 0。'); return; }
        mapping[selected] = digit;
        var next = letters.find(function (l) { return mapping[l] == null; });
        selected = next || selected;
        renderAlpha();
        return;
      }
      if (ev.target.closest('#alpha-clear')) { mapping = {}; selected = letters[0]; renderAlpha(); }
      else if (ev.target.closest('#alpha-submit')) validateAlpha();
    });
    renderAlpha();
    return {
      solve: function () {
        mapping = {};
        letters.forEach(function (l) { mapping[l] = d.solution[l]; });
        selected = null;
        renderAlpha();
        validateAlpha();
      }
    };
  });

  /* ================================================================== *
   * zebra — logic grid with cyclic assigners
   * ================================================================== */
  register('zebra', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'zebra');
    var assignment = {};
    function resetAssignment() {
      assignment = {};
      d.people.forEach(function (p) {
        assignment[p] = {};
        d.attrs.forEach(function (a) { assignment[p][a.key] = a.values[0]; });
      });
    }
    resetAssignment();
    var solved = false;
    function renderZebra() {
      var peopleHtml = d.people.map(function (p) {
        var rows = d.attrs.map(function (a) {
          var val = assignment[p][a.key];
          return '<div class="zebra-row"><span class="zebra-attr">' + esc(a.label) + '</span>' +
            '<button type="button" class="zebra-cell" data-person="' + esc(p) + '" data-attr="' + esc(a.key) + '" aria-label="' + esc(p + ' 的' + a.label + '，当前 ' + val + '，点击切换') + '">' + esc(val) + '<i aria-hidden="true">↻</i></button></div>';
        }).join('');
        return '<div class="zebra-person"><div class="zebra-person__name">' + esc(p) + '<small>位置 ' + (d.people.indexOf(p) + 1) + '</small></div>' + rows + '</div>';
      }).join('');
      root.innerHTML =
        '<div class="zebra-clues-card"><span class="mini-label">CLUES // 点击属性循环切换，使每个类别各值只用一次并满足全部线索</span>' +
          '<ul class="zebra-clues">' + d.clues.map(function (c) { return '<li>' + esc(c.text) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="zebra-grid">' + peopleHtml + '</div>' +
        '<div class="zebra-actions"><button type="button" class="btn btn-ghost" id="zebra-reset">重置分配</button><button type="button" class="btn btn-primary" id="zebra-submit">验证推理</button></div>';
    }
    function validateZebra() {
      if (solved) return;
      if (ZP.zebraCheck(d, assignment)) { solved = true; api.complete(); }
      else api.reject('当前分配与线索矛盾：注意每条线索都是“同时成立”，并检查每个类别的取值是否重复。');
    }
    root.addEventListener('click', function (ev) {
      if (solved) return;
      var cell = ev.target.closest('.zebra-cell');
      if (cell) {
        var p = cell.dataset.person, key = cell.dataset.attr;
        var attr = d.attrs.find(function (a) { return a.key === key; });
        var cur = attr.values.indexOf(assignment[p][key]);
        assignment[p][key] = attr.values[(cur + 1) % attr.values.length];
        cell.childNodes[0].nodeValue = assignment[p][key];
        cell.setAttribute('aria-label', p + ' 的' + attr.label + '，当前 ' + assignment[p][key] + '，点击切换');
        return;
      }
      if (ev.target.closest('#zebra-reset')) { resetAssignment(); renderZebra(); }
      else if (ev.target.closest('#zebra-submit')) validateZebra();
    });
    renderZebra();
    return {
      solve: function () {
        assignment = JSON.parse(JSON.stringify(d.solution));
        renderZebra();
        validateZebra();
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
