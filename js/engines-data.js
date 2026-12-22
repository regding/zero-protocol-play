/* ZERO PROTOCOL · engines: sql, regex, sort, freq, checksum, pixel */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, el = U.el, qs = U.qs, qsa = U.qsa, makeRoot = U.makeRoot, answerForm = U.answerForm;
  var doc = global.document;
  ZP.engines = ZP.engines || {};
  function register(name, mount) { ZP.engines[name] = { mount: mount }; }

  /* ================================================================== *
   * sql — table + query editor + result viewer
   * ================================================================== */
  register('sql', function (container, level, api) {
    var d = level.data, table = d.table;
    var root = makeRoot(container, 'sql');

    function tableHtml(columns, rows, extraClass) {
      var html = '<table class="data-table ' + (extraClass || '') + '"><thead><tr>' +
        columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (row) {
        html += '<tr>' + row.map(function (cell) { return '<td>' + esc(cell == null ? '—' : cell) + '</td>'; }).join('') + '</tr>';
      });
      html += '</tbody></table>';
      return html;
    }

    root.innerHTML =
      '<div class="sql-meta"><span class="mini-label">TABLE</span><b>' + esc(table.name) + '</b>' +
        '<span class="sql-cols">' + table.columns.map(esc).join(' · ') + '</span>' +
        '<span class="sql-rows">' + table.rows.length + ' rows</span></div>' +
      '<div class="table-scroll"><div class="data-table-wrap">' + tableHtml(table.columns, table.rows) + '</div></div>' +
      '<div class="sql-editor">' +
        '<label class="mini-label" for="sql-input">SQL QUERY // SELECT FROM ' + esc(table.name) + '</label>' +
        '<textarea id="sql-input" class="sql-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="soft" aria-label="' + ZP.pick('SQL 查询编辑器', 'SQL query editor') + '"></textarea>' +
        '<div class="sql-actions">' +
          '<button type="button" class="btn btn-ghost" data-sql="clear">清空</button>' +
          '<button type="button" class="btn btn-ghost" data-sql="run">▶ 运行查询 <kbd>Ctrl+↵</kbd></button>' +
          '<button type="button" class="btn btn-primary" data-sql="submit">提交结果</button>' +
        '</div>' +
      '</div>' +
      '<div class="sql-result"><div class="sql-result-head"><span class="mini-label">QUERY RESULT</span><span id="sql-status" aria-live="polite"></span></div>' +
        '<div id="sql-output" class="sql-output"><p class="sql-placeholder">运行查询后，结果会显示在这里。</p></div></div>';

    var input = qs(root, '#sql-input');
    var statusEl = qs(root, '#sql-status');
    var outputEl = qs(root, '#sql-output');
    input.value = 'SELECT * FROM ' + table.name + ' LIMIT 5';

    function showError(message) {
      statusEl.className = 'is-bad';
      statusEl.textContent = 'SQL ERROR';
      outputEl.innerHTML = '<pre class="sql-error">' + esc(message) + '</pre>';
    }
    function showResult(res) {
      statusEl.className = 'is-ok';
      statusEl.textContent = res.rows.length + ' 行 · ' + res.columns.length + ' 列';
      if (!res.rows.length) {
        outputEl.innerHTML = '<p class="sql-placeholder">查询成功，但没有返回任何行。</p>';
      } else {
        outputEl.innerHTML = '<div class="data-table-wrap">' + tableHtml(res.columns, res.rows, 'data-table--result') + '</div>';
      }
    }
    function runQuery(isSubmit) {
      var q = input.value.trim();
      if (!q) {
        if (isSubmit) api.info('查询编辑器是空的，先写一条 SELECT。'); else api.info('先输入一条查询。');
        return;
      }
      var res;
      try { res = ZP.sql.run(q, table); }
      catch (err) {
        showError(err.message);
        if (isSubmit) api.reject('查询无法执行：' + err.message);
        return;
      }
      showResult(res);
      if (isSubmit) {
        var expected;
        try { expected = ZP.sql.run(d.solution, table); }
        catch (err) { api.reject('内部参考查询异常：' + err.message); return; }
        if (ZP.sqlSameResult(res, expected)) api.complete();
        else api.reject('查询成功，但结果与目标不一致：检查筛选条件、排序列或返回的列。');
      }
    }

    qs(root, '.sql-actions').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-sql]');
      if (!btn) return;
      if (btn.dataset.sql === 'run') runQuery(false);
      else if (btn.dataset.sql === 'submit') runQuery(true);
      else if (btn.dataset.sql === 'clear') { input.value = ''; input.focus(); }
    });
    input.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); runQuery(false); }
    });

    return {
      solve: function () {
        input.value = d.solution;
        runQuery(false);
        runQuery(true);
      }
    };
  });

  /* ================================================================== *
   * regex — live rule tester + deploy
   * ================================================================== */
  register('regex', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'regex');
    var flags = d.flags || '';

    root.innerHTML =
      '<div class="regex-editor">' +
        '<div class="regex-bar">' +
          '<span class="regex-slash" aria-hidden="true">/</span>' +
          '<input type="text" id="regex-input" class="code-input regex-input" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="正则表达式" placeholder="在这里输入正则表达式（不用写两侧斜杠）">' +
          '<span class="regex-slash">/' + esc(flags) + '</span>' +
          '<span class="regex-flags" title="正则标志">' + (flags ? 'FLAGS: ' + esc(flags.toUpperCase()) : 'FLAGS: 无') + '</span>' +
        '</div>' +
        '<div class="regex-status" id="regex-status" aria-live="polite"></div>' +
      '</div>' +
      '<div class="mini-label">TEST SAMPLES // 实时预览，只有部署时才会判定通过</div>' +
      '<div class="regex-samples" id="regex-samples"></div>' +
      '<div class="regex-actions"><button type="button" class="btn btn-primary" id="regex-deploy">部署过滤器</button><span class="regex-note">匹配全部“应匹配”样本，同时拦截全部“应拦截”样本</span></div>';

    var input = qs(root, '#regex-input');
    var samplesEl = qs(root, '#regex-samples');
    var statusEl = qs(root, '#regex-status');
    var current = { valid: null, results: [], error: '' };

    function evaluate() {
      var pattern = input.value;
      var out = { valid: null, results: [], error: '' };
      if (pattern === '') {
        out.valid = null;
        out.results = d.samples.map(function () { return null; });
      } else {
        var check = ZP.regexTestSamples(pattern, flags, d.samples);
        if (check.ok || check.regex) {
          out.valid = true;
          var re = check.regex;
          out.results = d.samples.map(function (s) { return re.test(s.text); });
        } else {
          out.valid = false;
          out.error = check.error || '无效的正则表达式';
          out.results = d.samples.map(function () { return null; });
        }
      }
      current = out;
      drawSamples();
    }

    function drawSamples() {
      var html = '';
      d.samples.forEach(function (s, i) {
        var got = current.valid === true ? current.results[i] : null;
        var pass = got == null ? null : (got === !!s.match);
        var resultText = current.valid === false ? '正则错误' : (got == null ? '等待输入' : (got ? '匹配' : '不匹配'));
        html += '<div class="regex-sample ' + (pass === true ? 'is-pass' : pass === false ? 'is-fail' : 'is-pending') + '">' +
          '<span class="regex-expect ' + (s.match ? 'expect-match' : 'expect-reject') + '">' + (s.match ? '应匹配' : '应拦截') + '</span>' +
          '<div class="regex-sample__body"><code>' + esc(s.text) + '</code><small>' + esc(s.label || '') + '</small></div>' +
          '<span class="regex-got"><i aria-hidden="true">' + (pass === true ? '✓' : pass === false ? '✕' : '·') + '</i>' + resultText + '</span>' +
        '</div>';
      });
      samplesEl.innerHTML = html;
      if (current.valid === false) {
        statusEl.className = 'regex-status is-bad';
        statusEl.textContent = '正则语法错误：' + current.error;
      } else if (current.valid === true) {
        var all = current.results.every(function (got, i) { return got === !!d.samples[i].match; });
        statusEl.className = 'regex-status ' + (all ? 'is-ok' : 'is-warn');
        statusEl.textContent = all ? '所有样本均符合预期 · 等待部署' : '仍有样本不符合预期 · 继续调整';
      } else {
        statusEl.className = 'regex-status';
        statusEl.textContent = '输入一个正则表达式，下面会实时显示匹配结果。';
      }
    }

    function deploy() {
      var pattern = input.value;
      if (!pattern) { api.info('先输入一条正则表达式再部署。'); input.focus(); return; }
      var check = ZP.regexTestSamples(pattern, flags, d.samples);
      if (!check.ok) {
        if (!check.regex) api.reject('正则语法错误：' + check.error);
        else {
          var failed = check.failures.length;
          api.reject('过滤器部署失败：仍有 ' + failed + ' 个样本判定错误。');
        }
        return;
      }
      api.complete();
    }

    input.addEventListener('input', evaluate);
    qs(root, '#regex-deploy').addEventListener('click', deploy);
    evaluate();

    return {
      solve: function () {
        input.value = d.solution;
        evaluate();
        deploy();
      }
    };
  });

  /* ================================================================== *
   * sort — click two blocks to swap within a budget
   * ================================================================== */
  register('sort', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'sort');
    var items = d.items, byId = {};
    items.forEach(function (it) { byId[it.id] = it; });
    var target = ZP.sortOrder(items, d.order);
    var initial = d.initial.slice();
    var state = initial.slice();
    var selected = null, swaps = 0, limit = d.limit;

    root.innerHTML =
      '<div class="sort-head">' +
        '<div><span class="mini-label">SORT LAB // ' + (d.order === 'desc' ? 'HIGH → LOW' : 'LOW → HIGH') + '</span>' +
          '<div class="sort-sub">点击两张卡片交换位置。交换预算用完后只能重置。</div></div>' +
        '<div class="sort-budget"><span class="mini-label">SWAPS USED</span><div class="sort-budget__line"><b id="sort-swaps">0</b><span>/ ' + limit + '</span></div><div class="sort-pips" id="sort-pips"></div></div>' +
      '</div>' +
      '<div class="sort-grid" id="sort-grid"></div>' +
      '<div class="sort-actions"><button type="button" class="btn btn-ghost" id="sort-reset">重置序列</button><button type="button" class="btn btn-primary" id="sort-submit">提交序列</button></div>';

    var gridEl = qs(root, '#sort-grid');
    var swapsEl = qs(root, '#sort-swaps');
    var pipsEl = qs(root, '#sort-pips');

    function isSorted() {
      for (var i = 0; i < state.length; i++) if (state[i] !== target[i]) return false;
      return true;
    }

    function renderSort() {
      gridEl.innerHTML = '';
      state.forEach(function (id, i) {
        var it = byId[id];
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'sort-card' + (selected === i ? ' is-selected' : '');
        b.dataset.pos = String(i);
        b.setAttribute('aria-pressed', selected === i ? 'true' : 'false');
        b.setAttribute('aria-label', ZP.pick('第 ' + (i + 1) + ' 位，' + it.label + (it.metric ? '，' + it.metric : '') + (selected === i ? '，已选中' : '，点击选择'), 'Position ' + (i + 1) + ', ' + it.label + (it.metric ? ', ' + it.metric : '') + (selected === i ? ', selected' : ', click to select')));
        b.innerHTML = '<span class="sort-card__pos">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="sort-card__label">' + esc(it.label) + '</span>' +
          (it.metric ? '<span class="sort-card__metric">' + esc(it.metric) + '</span>' : '') +
          '<span class="sort-card__dots" aria-hidden="true"></span>';
        gridEl.appendChild(b);
      });
      swapsEl.textContent = String(swaps);
      pipsEl.innerHTML = '';
      for (var p = 0; p < limit; p++) pipsEl.insertAdjacentHTML('beforeend', '<i class="' + (p < swaps ? 'is-used' : '') + '"></i>');
      root.classList.toggle('is-budget-out', swaps >= limit);
    }

    function clickPos(i) {
      if (api.isComplete && api.isComplete()) return;
      if (selected === null) {
        selected = i;
        renderSort();
        return;
      }
      if (selected === i) {
        selected = null;
        renderSort();
        return;
      }
      if (swaps >= limit) {
        api.info('交换预算已用尽，重置序列后才能重新尝试。');
        return;
      }
      swapAt(selected, i);
      selected = null;
      swaps++;
      renderSort();
    }
    function swapAt(i, j) {
      var t = state[i]; state[i] = state[j]; state[j] = t;
    }
    function submitSort() {
      if (isSorted()) api.complete();
      else api.reject('序列还没有排成目标顺序，继续调整或重置后重试。');
    }

    gridEl.addEventListener('click', function (ev) {
      var card = ev.target.closest('.sort-card');
      if (card) clickPos(Number(card.dataset.pos));
    });
    qs(root, '#sort-submit').addEventListener('click', submitSort);
    qs(root, '#sort-reset').addEventListener('click', function () {
      state = initial.slice();
      selected = null;
      swaps = 0;
      renderSort();
      api.info('序列已重置，交换预算恢复。');
    });

    renderSort();
    return {
      solve: function () {
        state = initial.slice();
        selected = null;
        swaps = 0;
        var plan = ZP.optimalSwaps(initial, target);
        plan.forEach(function (pair) {
          if (swaps >= limit) return;
          swapAt(pair[0], pair[1]);
          swaps++;
        });
        renderSort();
        submitSort();
      }
    };
  });

  /* ================================================================== *
   * freq — monoalphabetic substitution / frequency analysis
   * ================================================================== */
  register('freq', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'freq');
    var mapping = {};
    Object.keys(d.given || {}).forEach(function (c) { mapping[c] = d.given[c]; });
    var selected = null;
    var cipherLetters = {};
    for (var ci = 0; ci < d.cipher.length; ci++) {
      if (/[A-Z]/.test(d.cipher[ci])) cipherLetters[d.cipher[ci]] = (cipherLetters[d.cipher[ci]] || 0) + 1;
    }
    var freqOrder = Object.keys(cipherLetters).sort(function (a, b) { return cipherLetters[b] - cipherLetters[a] || a.localeCompare(b); });
    var maxCount = Math.max.apply(null, freqOrder.map(function (c) { return cipherLetters[c]; }).concat([1]));

    root.innerHTML =
      '<div class="freq-head">' +
        '<span class="mini-label">SUBSTITUTION CIPHER // 单表替换</span>' +
        '<span class="freq-head-note">先点一个<span class="hl-cipher">密文字母</span>，再点一个<span class="hl-plain">明文字母</span>完成映射</span>' +
        '<span class="freq-given-count" id="freq-given-count"></span>' +
      '</div>' +
      '<div class="freq-cipher-panel"><div class="mini-label">CIPHERTEXT // 点击字母选择</div><div class="freq-cipher" id="freq-cipher"></div></div>' +
      '<div class="freq-mid">' +
        '<div class="freq-decoded-panel"><div class="mini-label">DECODED PREVIEW</div><div class="freq-decoded" id="freq-decoded"></div></div>' +
        '<div class="freq-side">' +
          '<div class="freq-side-head"><span class="mini-label">SELECTED</span><b id="freq-selected">—</b><button type="button" class="text-btn" id="freq-unmap">取消映射</button></div>' +
          '<div class="freq-keypad" id="freq-keypad" aria-label="明文字母键盘"></div>' +
        '</div>' +
      '</div>' +
      '<div class="freq-bars-panel"><div class="mini-label">FREQUENCY // 密文字母出现次数</div><div class="freq-bars" id="freq-bars"></div></div>';

    var cipherEl = qs(root, '#freq-cipher');
    var decodedEl = qs(root, '#freq-decoded');
    var keypadEl = qs(root, '#freq-keypad');
    var barsEl = qs(root, '#freq-bars');
    var selectedEl = qs(root, '#freq-selected');
    var givenCountEl = qs(root, '#freq-given-count');

    function usedPlain() {
      var used = {};
      Object.keys(mapping).forEach(function (c) { used[mapping[c]] = c; });
      return used;
    }

    function drawFreq() {
      // ciphertext with clickable letters
      cipherEl.innerHTML = '';
      var words = d.cipher.split(' ');
      words.forEach(function (word, wi) {
        if (wi > 0) cipherEl.appendChild(doc.createTextNode(' '));
        var w = doc.createElement('span');
        w.className = 'freq-word';
        for (var i = 0; i < word.length; i++) {
          var ch = word[i];
          if (!/[A-Z]/.test(ch)) { w.appendChild(doc.createTextNode(ch)); continue; }
          var b = doc.createElement('button');
          b.type = 'button';
          b.className = 'freq-letter' + (mapping[ch] ? ' is-mapped' : '') + (d.given[ch] ? ' is-given' : '') + (selected === ch ? ' is-selected' : '');
          b.dataset.cipher = ch;
          b.setAttribute('aria-label', '密文字母 ' + ch + (mapping[ch] ? '，映射为 ' + mapping[ch] : '，尚未映射'));
          b.innerHTML = '<b>' + ch + '</b><i>' + (mapping[ch] || '·') + '</i>';
          w.appendChild(b);
        }
        cipherEl.appendChild(w);
      });

      // decoded preview
      var dec = '';
      for (var j = 0; j < d.cipher.length; j++) {
        var c = d.cipher[j];
        if (!/[A-Z]/.test(c)) dec += esc(c);
        else if (mapping[c]) dec += '<span class="dec-known' + (d.given[c] ? ' is-given' : '') + '">' + mapping[c] + '</span>';
        else dec += '<span class="dec-unknown">·</span>';
      }
      decodedEl.innerHTML = dec;

      // selected
      selectedEl.textContent = selected ? (selected + (mapping[selected] ? ' → ' + mapping[selected] : ' → ?')) : '—';
      givenCountEl.textContent = '已知线索 ' + Object.keys(d.given || {}).length + ' 个';

      // keypad
      var used = usedPlain();
      keypadEl.innerHTML = '';
      for (var k = 0; k < 26; k++) {
        var pl = String.fromCharCode(65 + k);
        var owner = used[pl];
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'freq-key' + (owner ? ' is-used' : '') + (owner && owner === selected ? ' is-current' : '');
        b.dataset.plain = pl;
        b.textContent = pl;
        b.disabled = !!owner && owner !== selected;
        b.setAttribute('aria-label', '明文字母 ' + pl + (owner ? '，已被 ' + owner + ' 占用' : ''));
        keypadEl.appendChild(b);
      }

      // frequency bars
      barsEl.innerHTML = '';
      freqOrder.forEach(function (c) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'freq-bar' + (selected === c ? ' is-selected' : '') + (mapping[c] ? ' is-mapped' : '');
        btn.dataset.cipher = c;
        btn.innerHTML = '<b>' + c + '</b><span class="freq-bar__track"><i style="width:' + Math.round((cipherLetters[c] / maxCount) * 100) + '%"></i></span><em>' + cipherLetters[c] + '</em>';
        btn.setAttribute('aria-label', '密文字母 ' + c + '，出现 ' + cipherLetters[c] + ' 次');
        barsEl.appendChild(btn);
      });
    }

    function pickCipher(c) {
      selected = c;
      drawFreq();
    }
    function assignPlain(pl) {
      if (!selected) { api.info('先点击一个密文字母或频率条，再选择明文字母。'); return; }
      if (d.given[selected]) { api.info('密文字母 ' + selected + ' 的映射是已知线索，不能修改。'); return; }
      if (mapping[selected] === pl) return;
      var used = usedPlain();
      if (used[pl] && used[pl] !== selected) {
        api.info('明文字母 ' + pl + ' 已经被密文字母 ' + used[pl] + ' 占用，先取消那个映射。');
        return;
      }
      mapping[selected] = pl;
      drawFreq();
      var done = freqOrder.filter(function (c) { return !!mapping[c]; }).length;
      if (done === freqOrder.length) api.info('所有密文字母都已映射！检查解码预览并提交口令。');
    }

    cipherEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('.freq-letter');
      if (b) pickCipher(b.dataset.cipher);
    });
    barsEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('.freq-bar');
      if (b) pickCipher(b.dataset.cipher);
    });
    keypadEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('.freq-key');
      if (b && !b.disabled) assignPlain(b.dataset.plain);
    });
    qs(root, '#freq-unmap').addEventListener('click', function () {
      if (!selected) { api.info('先选择一个已映射的密文字母。'); return; }
      if (d.given[selected]) { api.info('已知线索不能取消。'); return; }
      if (!mapping[selected]) { api.info('这个密文字母还没有映射。'); return; }
      delete mapping[selected];
      drawFreq();
    });

    drawFreq();
    var form = answerForm(api, { placeholder: '输入解出的最后一个单词', caption: 'DECRYPTED PASSCODE' });
    root.appendChild(form.node);
    return {
      solve: function () {
        Object.keys(d.mapping).forEach(function (c) { mapping[c] = d.mapping[c]; });
        selected = null;
        drawFreq();
        form.submit(level.answer);
      }
    };
  });

  /* ================================================================== *
   * checksum — forge suffix with rotating reels
   * ================================================================== */
  register('checksum', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'checksum');
    var charset = d.charset;
    var reels = [];
    for (var i = 0; i < d.suffixLength; i++) reels.push(charset[0]);

    root.innerHTML =
      '<div class="checksum-head">' +
        '<div><span class="mini-label">PACKET FORGE // ' + (d.mode === 'xor' ? 'XOR CHECKSUM' : 'BYTE-SUM CHECKSUM') + '</span>' +
          '<p class="checksum-rule">' + (d.mode === 'xor' ? '所有字节逐位异或（XOR），结果取低 8 位。' : '所有字节相加后对 256 取模，结果取低 8 位。') + '</p></div>' +
        '<div class="checksum-target"><span class="mini-label">TARGET CHECKSUM</span><b>0x' + esc(d.target) + '</b></div>' +
      '</div>' +
      '<div class="checksum-forge">' +
        '<div class="reel-prefix"><span class="mini-label">FIXED PREFIX</span><code>' + esc(d.prefix) + '</code></div>' +
        '<div class="reel-zone"><span class="mini-label">FORGEABLE SUFFIX</span><div class="reel-group" id="reel-group"></div></div>' +
      '</div>' +
      '<div class="checksum-meter">' +
        '<div class="checksum-live"><span class="mini-label">LIVE CHECKSUM</span><b id="checksum-live">0x00</b></div>' +
        '<div class="checksum-track"><span class="checksum-needle" id="checksum-needle"></span></div>' +
        '<div class="checksum-hit" id="checksum-hit"></div>' +
      '</div>' +
      '<div class="checksum-packet"><span class="mini-label">FORGED PACKET</span><code id="checksum-packet"></code></div>' +
      '<div class="checksum-actions"><button type="button" class="btn btn-primary" id="checksum-inject">注入数据包</button></div>';

    var groupEl = qs(root, '#reel-group');
    var liveEl = qs(root, '#checksum-live');
    var hitEl = qs(root, '#checksum-hit');
    var packetEl = qs(root, '#checksum-packet');
    var liveValue = 0;

    function renderChecksum() {
      groupEl.innerHTML = '';
      reels.forEach(function (ch, idx) {
        groupEl.insertAdjacentHTML('beforeend',
          '<div class="reel" data-i="' + idx + '">' +
            '<button type="button" class="reel-btn" data-reel="up" data-i="' + idx + '" aria-label="' + ZP.pick('第 ' + (idx + 1) + ' 位向上拨动', 'Dial ' + (idx + 1) + ' up') + '">▲</button>' +
            '<span class="reel-char">' + esc(ch) + '</span>' +
            '<button type="button" class="reel-btn" data-reel="down" data-i="' + idx + '" aria-label="' + ZP.pick('第 ' + (idx + 1) + ' 位向下拨动', 'Dial ' + (idx + 1) + ' down') + '">▼</button>' +
          '</div>');
      });
      var packet = d.prefix + reels.join('');
      packetEl.textContent = packet;
      var hex = ZP.checksum(d.mode, packet);
      liveEl.textContent = '0x' + hex;
      liveValue = parseInt(hex, 16);
      var targetNum = parseInt(d.target, 16);
      var delta = liveValue - targetNum;
      var matches = hex === String(d.target).toUpperCase();
      liveEl.className = matches ? 'is-match' : '';
      hitEl.className = 'checksum-hit ' + (matches ? 'is-match' : 'is-close');
      hitEl.textContent = matches ? '✓ 校验和吻合' : (delta > 0 ? '差 +' + delta : '差 ' + delta);
      var needle = qs(root, '#checksum-needle');
      if (needle) needle.style.left = Math.round((liveValue / 255) * 100) + '%';
      root.classList.toggle('is-solved-engine', matches);
    }

    function spin(idx, dir) {
      var pos = charset.indexOf(reels[idx]);
      if (pos < 0) pos = 0;
      pos = (pos + dir + charset.length) % charset.length;
      reels[idx] = charset[pos];
      renderChecksum();
    }
    function inject() {
      var packet = d.prefix + reels.join('');
      if (ZP.checksum(d.mode, packet) === String(d.target).toUpperCase()) api.complete();
      else api.reject('校验和不匹配：网关丢弃了伪造的数据包。');
    }

    groupEl.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-reel]');
      if (!btn) return;
      spin(Number(btn.dataset.i), btn.dataset.reel === 'up' ? 1 : -1);
    });
    qs(root, '#checksum-inject').addEventListener('click', inject);
    renderChecksum();

    return {
      solve: function () {
        for (var i = 0; i < d.suffixLength; i++) reels[i] = d.solution[i];
        renderChecksum();
        inject();
      }
    };
  });

  /* ================================================================== *
   * pixel — RGB image + LSB bit-plane inspector
   * ================================================================== */
  register('pixel', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'pixel');
    var view = 'rgb'; // rgb | r | g | b
    var readOrder = 'row'; // row | col (always start at row; hidden order may be columnar)
    var channelNames = { r: 'RED', g: 'GREEN', b: 'BLUE' };

    root.innerHTML =
      '<div class="pixel-head">' +
        '<div class="pixel-tabs" role="tablist" aria-label="像素视图">' +
          '<button type="button" class="pixel-tab is-active" data-view="rgb" role="tab">RGB 原图</button>' +
          '<button type="button" class="pixel-tab" data-view="r" role="tab">R · LSB</button>' +
          '<button type="button" class="pixel-tab" data-view="g" role="tab">G · LSB</button>' +
          '<button type="button" class="pixel-tab" data-view="b" role="tab">B · LSB</button>' +
        '</div>' +
        '<div class="pixel-order" role="group" aria-label="读取顺序">' +
          '<button type="button" class="order-btn is-active" data-order="row">横向读取</button>' +
          '<button type="button" class="order-btn" data-order="col">纵向读取</button>' +
        '</div>' +
      '</div>' +
      '<div class="pixel-layout">' +
        '<div class="pixel-grid-wrap"><div class="pixel-grid" id="pixel-grid" style="--cols:' + d.cols + '"></div>' +
          '<div class="pixel-legend" id="pixel-legend"></div></div>' +
        '<div class="pixel-readout-panel"><div class="mini-label" id="pixel-readout-label">BITSTREAM → ASCII</div>' +
          '<div class="pixel-bit-summary" id="pixel-bit-summary"></div>' +
          '<pre class="pixel-readout" id="pixel-readout"></pre>' +
          '<p class="pixel-hint" id="pixel-hint"></p>' +
        '</div>' +
      '</div>';

    var gridEl = qs(root, '#pixel-grid');
    var legendEl = qs(root, '#pixel-legend');
    var readoutEl = qs(root, '#pixel-readout');
    var summaryEl = qs(root, '#pixel-bit-summary');
    var labelEl = qs(root, '#pixel-readout-label');
    var hintEl = qs(root, '#pixel-hint');

    function drawPixel() {
      qsa(root, '.pixel-tab').forEach(function (b) {
        var on = b.dataset.view === view;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      qsa(root, '.order-btn').forEach(function (b) { b.classList.toggle('is-active', b.dataset.order === readOrder); });
      qsa(root, '.order-btn').forEach(function (b) { b.disabled = view === 'rgb'; });

      gridEl.innerHTML = '';
      if (view === 'rgb') {
        d.pixels.forEach(function (px, i) {
          var cell = doc.createElement('span');
          cell.className = 'px-cell px-cell--rgb';
          cell.style.background = 'rgb(' + px[0] + ',' + px[1] + ',' + px[2] + ')';
          cell.title = 'pixel ' + i + ' · rgb(' + px.join(', ') + ')';
          gridEl.appendChild(cell);
        });
        legendEl.textContent = '原图：' + d.cols + ' × ' + d.rows + ' 像素。肉眼看上去只是随机噪点。';
      } else {
        var bits = ZP.lsbBits(d, view, readOrder);
        bits.forEach(function (bit, i) {
          var cell = doc.createElement('span');
          cell.className = 'px-cell px-cell--bit' + (bit ? ' is-one' : ' is-zero');
          cell.textContent = bit ? '1' : '0';
          gridEl.appendChild(cell);
        });
        legendEl.textContent = (channelNames[view]) + ' 通道 · ' + (readOrder === 'row' ? '横向' : '纵向') + '读取 · 1 = 亮，0 = 暗。';
      }

      if (view === 'rgb') {
        labelEl.textContent = 'RGB VIEW';
        summaryEl.textContent = '选择上方任意一个 LSB 位平面来提取最低有效位。';
        readoutEl.textContent = '';
        hintEl.textContent = '最低有效位（LSB）是每个颜色值二进制的最低位。修改它只会让颜色变化 1/255。';
        return;
      }
      var bitsNow = ZP.lsbBits(d, view, readOrder);
      var text = ZP.bitsToReadout(bitsNow);
      labelEl.textContent = channelNames[view] + ' · ' + (readOrder === 'row' ? '横向' : '纵向') + ' LSB → ASCII';
      summaryEl.textContent = bitsNow.length + ' bits · ' + Math.floor(bitsNow.length / 8) + ' chars（不可打印字节显示为 ·）';
      readoutEl.textContent = text;
      hintEl.textContent = '切换通道与读取方向，寻找能拼成英文单词的位流；口令通常紧跟在 `KEY:` 之后。';
    }

    root.addEventListener('click', function (ev) {
      var tab = ev.target.closest('.pixel-tab');
      if (tab) { view = tab.dataset.view; drawPixel(); return; }
      var ob = ev.target.closest('.order-btn');
      if (ob && view !== 'rgb') { readOrder = ob.dataset.order; drawPixel(); }
    });
    drawPixel();

    var form = answerForm(api, { placeholder: '输入像素里隐藏的口令', caption: 'EXTRACTED PIXEL PASSCODE' });
    root.appendChild(form.node);
    return {
      solve: function () {
        var candidates = [];
        ['row', 'col'].forEach(function (ord) { ['r', 'g', 'b'].forEach(function (ch) { candidates.push({ ch: ch, ord: ord }); }); });
        var hit = candidates.find(function (c) { return ZP.bitsToReadout(ZP.lsbBits(d, c.ch, c.ord)).toUpperCase().indexOf(level.answer.toUpperCase()) !== -1; });
        if (hit) { view = hit.ch; readOrder = hit.ord; drawPixel(); }
        form.submit(level.answer);
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
