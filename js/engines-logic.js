/* ZERO PROTOCOL · engines: circuit, mastermind, mines, lights, choice */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, el = U.el, qs = U.qs, qsa = U.qsa, makeRoot = U.makeRoot;
  var doc = global.document;
  ZP.engines = ZP.engines || {};
  function register(name, mount) { ZP.engines[name] = { mount: mount }; }

  /* ================================================================== *
   * circuit — boolean logic schematic
   * ================================================================== */
  register('circuit', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'circuit');
    var inputs = d.inputs, gates = d.gates, outputs = d.outputs;
    var state = {};
    inputs.forEach(function (k) { state[k] = false; });
    var rows = Math.max(inputs.length, gates.length, outputs.length, 1);
    var firstY = 66, gap = 68, height = firstY + (rows - 1) * gap + 70;
    var xIn = 66, xGate = 320, xOut = 584;
    function inputY(i) { return firstY + i * gap; }
    function gateY(i) { return firstY + i * gap; }
    function outputY(i) { return firstY + i * gap; }

    root.innerHTML =
      '<div class="circuit-head">' +
        '<span class="mini-label">CLICK SWITCHES TO TOGGLE · 1 = HIGH</span>' +
        '<div class="circuit-legend"><span class="lg lg--hi">1 高电平</span><span class="lg lg--lo">0 低电平</span></div>' +
      '</div>' +
      '<div class="circuit-canvas" id="circuit-canvas"></div>' +
      '<div class="circuit-actions">' +
        '<button type="button" class="btn btn-ghost" id="circuit-zero">全部归零</button>' +
        '<button type="button" class="btn btn-primary" id="circuit-test">⚡ 通电测试</button>' +
      '</div>';

    var canvas = qs(root, '#circuit-canvas');

    function renderCircuit() {
      var res;
      try { res = ZP.circuitEval(d, state); } catch (err) { res = { values: state, gateValues: {}, outputs: {}, ok: false }; }
      var values = res.values;
      var indexOfGate = {};
      gates.forEach(function (g, i) { indexOfGate[g.id] = i; });
      var indexOfInput = {};
      inputs.forEach(function (k, i) { indexOfInput[k] = i; });

      function srcPoint(src) {
        if (indexOfInput[src] != null) return { x: xIn + 36, y: inputY(indexOfInput[src]) };
        if (indexOfGate[src] != null) return { x: xGate + 74, y: gateY(indexOfGate[src]) };
        return { x: 0, y: 0 };
      }
      function wire(sx, sy, dx, dy, on) {
        var c1 = sx + Math.max(38, (dx - sx) * 0.45), c2 = dx - Math.max(38, (dx - sx) * 0.45);
        return '<path class="c-wire' + (on ? ' is-on' : '') + '" d="M ' + sx + ' ' + sy + ' C ' + c1 + ' ' + sy + ', ' + c2 + ' ' + dy + ', ' + dx + ' ' + dy + '"></path>';
      }

      var wires = '';
      // input -> gate wires
      gates.forEach(function (g, j) {
        var destX = xGate - 74;
        var arity = g.in.length;
        g.in.forEach(function (src, k) {
          var p = srcPoint(src);
          var dy = gateY(j) + (arity === 1 ? 0 : (k === 0 ? -10 : 10));
          wires += wire(p.x, p.y, destX, dy, !!values[src]);
        });
      });
      // gate/output wires: each output reads src
      outputs.forEach(function (o, k) {
        var p = srcPoint(o.src);
        wires += wire(p.x, p.y, xOut - 52, outputY(k), !!values[o.src]);
      });

      var inputsHtml = '';
      inputs.forEach(function (name, i) {
        var on = !!state[name];
        inputsHtml += '<g class="c-node c-input' + (on ? ' is-on' : '') + '" data-input="' + esc(name) + '" tabindex="0" role="button" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="输入 ' + esc(name) + '，当前 ' + (on ? 1 : 0) + '">' +
          '<rect x="' + (xIn - 36) + '" y="' + (inputY(i) - 19) + '" width="72" height="38" rx="11"></rect>' +
          '<circle class="c-led" cx="' + (xIn - 22) + '" cy="' + inputY(i) + '" r="4"></circle>' +
          '<text class="c-label" x="' + (xIn - 3) + '" y="' + (inputY(i) + 6) + '" text-anchor="middle">' + esc(name) + '</text>' +
          '<text class="c-value" x="' + (xIn + 20) + '" y="' + (inputY(i) + 5) + '" text-anchor="middle">' + (on ? '1' : '0') + '</text>' +
        '</g>';
      });

      var gatesHtml = '';
      gates.forEach(function (g, j) {
        var on = !!res.gateValues[g.id];
        gatesHtml += '<g class="c-node c-gate' + (on ? ' is-on' : '') + '">' +
          '<rect x="' + (xGate - 74) + '" y="' + (gateY(j) - 22) + '" width="148" height="44" rx="10"></rect>' +
          '<text class="c-gate-type" x="' + (xGate - 18) + '" y="' + (gateY(j) + 5) + '" text-anchor="middle">' + esc(g.type) + '</text>' +
          '<circle class="c-led" cx="' + (xGate + 44) + '" cy="' + (gateY(j) - 7) + '" r="4"></circle>' +
          '<text class="c-value c-value--gate" x="' + (xGate + 44) + '" y="' + (gateY(j) + 17) + '" text-anchor="middle">' + (on ? '1' : '0') + '</text>' +
        '</g>';
      });

      var outputsHtml = '';
      outputs.forEach(function (o, k) {
        var on = !!res.outputs[o.name];
        var met = on === !!o.target;
        outputsHtml += '<g class="c-node c-output' + (on ? ' is-on' : '') + (met ? ' is-met' : ' is-unmet') + '">' +
          '<rect x="' + (xOut - 50) + '" y="' + (outputY(k) - 22) + '" width="100" height="44" rx="11"></rect>' +
          '<text class="c-label c-label--out" x="' + (xOut - 5) + '" y="' + (outputY(k) - 3) + '" text-anchor="middle">' + esc(o.name) + '</text>' +
          '<text class="c-value" x="' + (xOut - 26) + '" y="' + (outputY(k) + 14) + '" text-anchor="middle">' + (on ? '1' : '0') + '</text>' +
          '<text class="c-target" x="' + (xOut + 19) + '" y="' + (outputY(k) + 14) + '" text-anchor="middle">→' + o.target + '</text>' +
        '</g>';
      });

      canvas.innerHTML = '<svg viewBox="0 0 640 ' + height + '" role="group" aria-label="逻辑电路图" preserveAspectRatio="xMidYMid meet">' +
        '<g class="c-wires">' + wires + '</g>' +
        '<g class="c-inputs">' + inputsHtml + '</g>' +
        '<g class="c-gates">' + gatesHtml + '</g>' +
        '<g class="c-outputs">' + outputsHtml + '</g>' +
      '</svg>';
    }

    function toggleInput(name) {
      state[name] = !state[name];
      renderCircuit();
    }
    function testCircuit() {
      var res;
      try { res = ZP.circuitEval(d, state); } catch (err) { api.reject('电路求值失败：' + err.message); return; }
      if (res.ok) { api.complete(); return; }
      var wrong = outputs.filter(function (o) { return !!res.outputs[o.name] !== !!o.target; })
        .map(function (o) { return o.name + ' 当前为 ' + (res.outputs[o.name] ? 1 : 0) + '，需要 ' + o.target; });
      api.reject('输出未达标：' + wrong.join('；') + '。');
    }

    canvas.addEventListener('click', function (ev) {
      var node = ev.target.closest ? ev.target.closest('[data-input]') : null;
      if (node) toggleInput(node.getAttribute('data-input'));
    });
    canvas.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var node = ev.target.closest ? ev.target.closest('[data-input]') : null;
      if (!node) return;
      ev.preventDefault();
      toggleInput(node.getAttribute('data-input'));
    });
    qs(root, '#circuit-zero').addEventListener('click', function () {
      inputs.forEach(function (k) { state[k] = false; });
      renderCircuit();
    });
    qs(root, '#circuit-test').addEventListener('click', testCircuit);

    renderCircuit();
    return {
      solve: function () {
        var sol = ZP.solveCircuit(d);
        state = {};
        inputs.forEach(function (k) { state[k] = !!(sol && sol[k]); });
        renderCircuit();
        testCircuit();
      }
    };
  });

  /* ================================================================== *
   * mastermind — numeric codebreaker
   * ================================================================== */
  register('mastermind', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'mastermind');
    var length = d.length, secret = String(d.secret), symbols = d.symbols || '0123456789';
    var guess = '', history = [], triesLeft = d.maxTries;

    root.innerHTML =
      '<div class="mm-wrap">' +
        '<div class="mm-head">' +
          '<div><span class="mini-label">CODEBREAKER // ' + length + ' POSITIONS</span><div class="mm-sub">数字可以重复 · ● 位置正确 · ○ 数字正确但位置错</div></div>' +
          '<div class="mm-tries"><span class="mini-label">TRIES LEFT</span><strong id="mm-tries">' + triesLeft + '</strong></div>' +
        '</div>' +
        '<div class="mm-slot-row" id="mm-slots" aria-label="当前猜测"></div>' +
        '<div class="mm-history" id="mm-history" aria-live="polite"></div>' +
        '<div class="mm-keypad" id="mm-keypad"></div>' +
        '<div class="mm-controls">' +
          '<button type="button" class="btn btn-ghost" data-mm="back">⌫ 退格</button>' +
          '<button type="button" class="btn btn-ghost" data-mm="clear">清空</button>' +
          '<button type="button" class="btn btn-primary" data-mm="submit">提交猜测</button>' +
        '</div>' +
      '</div>';

    var slotsEl = qs(root, '#mm-slots');
    var historyEl = qs(root, '#mm-history');
    var keypadEl = qs(root, '#mm-keypad');
    var triesEl = qs(root, '#mm-tries');

    symbols.split('').forEach(function (sym) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'mm-key';
      b.dataset.sym = sym;
      b.textContent = sym;
      b.setAttribute('aria-label', '数字 ' + sym);
      keypadEl.appendChild(b);
    });

    function renderMastermind() {
      slotsEl.innerHTML = '';
      for (var i = 0; i < length; i++) {
        var filled = i < guess.length;
        var slot = doc.createElement('span');
        slot.className = 'mm-slot' + (filled ? ' is-filled' : '') + (i === guess.length ? ' is-next' : '');
        slot.textContent = filled ? guess[i] : '·';
        slotsEl.appendChild(slot);
      }
      triesEl.textContent = String(triesLeft);
      historyEl.innerHTML = '';
      if (!history.length) {
        historyEl.innerHTML = '<div class="mm-empty">还没有猜测记录。先试一个数字组合。</div>';
      } else {
        history.forEach(function (h) {
          var pegs = '';
          for (var e = 0; e < h.exact; e++) pegs += '<span class="peg peg--exact" aria-hidden="true"></span>';
          for (var m = 0; m < h.misplaced; m++) pegs += '<span class="peg peg--misplaced" aria-hidden="true"></span>';
          for (var z = h.exact + h.misplaced; z < length; z++) pegs += '<span class="peg peg--none" aria-hidden="true"></span>';
          var row = el('<div class="mm-row">' +
            '<span class="mm-row__no">' + String(history.indexOf(h) + 1).padStart(2, '0') + '</span>' +
            '<span class="mm-row__guess">' + esc(h.guess) + '</span>' +
            '<span class="mm-row__pegs" aria-label="' + h.exact + ' 个位置正确，' + h.misplaced + ' 个数字位置错误">' + pegs + '</span>' +
            '<span class="mm-row__score">' + h.exact + 'A ' + h.misplaced + 'B</span>' +
          '</div>');
          historyEl.appendChild(row);
        });
        historyEl.scrollTop = historyEl.scrollHeight;
      }
    }

    function addSymbol(sym) {
      if (api.isComplete && api.isComplete()) return;
      if (symbols.indexOf(sym) === -1) return;
      if (guess.length >= length) return;
      guess += sym;
      renderMastermind();
    }
    function backspace() {
      guess = guess.slice(0, -1);
      renderMastermind();
    }
    function submitGuess() {
      if (api.isComplete && api.isComplete()) return;
      if (guess.length < length) { api.info('需要输入 ' + length + ' 位数字才能提交猜测。'); return; }
      var fb = ZP.mastermindFeedback(secret, guess);
      if (fb.exact === length) {
        api.complete();
        return;
      }
      history.push({ guess: guess, exact: fb.exact, misplaced: fb.misplaced });
      guess = '';
      triesLeft--;
      if (triesLeft <= 0) {
        api.reject('尝试次数耗尽，锁芯已重置。重新整理信息再试一次。');
        history = [];
        triesLeft = d.maxTries;
      } else {
        api.flash('反馈：' + fb.exact + ' 个位置正确，' + fb.misplaced + ' 个数字位置错误。', 'info');
      }
      renderMastermind();
    }

    keypadEl.addEventListener('click', function (ev) {
      var key = ev.target.closest('.mm-key');
      if (key) addSymbol(key.dataset.sym);
    });
    qsa(root, '[data-mm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.dataset.mm;
        if (act === 'back') backspace();
        else if (act === 'clear') { guess = ''; renderMastermind(); }
        else if (act === 'submit') submitGuess();
      });
    });
    function onKey(ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (api.isComplete && api.isComplete()) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || (ev.target && ev.target.isContentEditable)) return;
      if (ev.key === 'Backspace') { ev.preventDefault(); backspace(); return; }
      if (ev.key === 'Enter') { ev.preventDefault(); submitGuess(); return; }
      var maybe = ev.key.length === 1 ? ev.key.toUpperCase() : ev.key;
      if (maybe.length === 1 && symbols.indexOf(maybe) !== -1) { addSymbol(maybe); }
    }
    global.addEventListener('keydown', onKey);
    api.onCleanup(function () { global.removeEventListener('keydown', onKey); });

    renderMastermind();
    return {
      solve: function () {
        guess = secret;
        renderMastermind();
        submitGuess();
      }
    };
  });

  /* ================================================================== *
   * mines — corrupted memory sectors
   * ================================================================== */
  register('mines', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'mines');
    var rows = d.rows, cols = d.cols, mines = d.mines;
    var numbers = ZP.mineNumbers(rows, cols, mines);
    var mineSet = ZP.mineSet(mines);
    var revealed = {}, flags = {}, mode = 'probe';

    function floodReveal(r, c) {
      var startFlood = ZP.mineFlood(rows, cols, mines, r, c);
      Object.keys(startFlood.revealed).forEach(function (k) { revealed[k] = true; });
    }
    function resetBoard() {
      flags = {};
      revealed = {};
      floodReveal(d.start[0], d.start[1]);
    }
    resetBoard();

    root.innerHTML =
      '<div class="mines-head">' +
        '<div class="seg-control" role="group" aria-label="操作模式">' +
          '<button type="button" class="seg-btn is-active" data-mode="probe">探测</button>' +
          '<button type="button" class="seg-btn" data-mode="flag">标记</button>' +
        '</div>' +
        '<div class="mine-counts"><span class="mini-label">FLAGS</span><b id="mine-flags">0</b><span>/ ' + mines.length + ' 污染</span></div>' +
        '<button type="button" class="text-btn" id="mines-reset">重置阵列</button>' +
      '</div>' +
      '<div class="mine-grid-wrap"><div class="mine-grid" id="mine-grid" role="grid" aria-label="内存扇区阵列"></div></div>' +
      '<p class="mine-help">探测模式：点击揭开安全格；标记模式（或右键）：隔离污染扇区。数字表示周围 8 格里的污染数量。</p>' +
      '<div class="mine-actions"><button type="button" class="btn btn-primary" id="mines-submit">提交隔离区</button></div>';

    var gridEl = qs(root, '#mine-grid');
    var flagsEl = qs(root, '#mine-flags');

    function renderMines() {
      gridEl.style.setProperty('--cols', String(cols));
      gridEl.innerHTML = '';
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var key = r + ',' + c;
          var btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'mine-cell';
          btn.dataset.r = String(r); btn.dataset.c = String(c);
          btn.setAttribute('role', 'gridcell');
          if (revealed[key]) {
            btn.classList.add('is-revealed');
            var n = numbers[r][c];
            if (n > 0) {
              btn.classList.add('n' + n);
              btn.textContent = String(n);
              btn.setAttribute('aria-label', ZP.pick('已揭开，第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列，周围有 ' + n + ' 个污染', 'Revealed, row ' + (r + 1) + ', column ' + (c + 1) + ', ' + n + ' adjacent mines'));
            } else {
              btn.setAttribute('aria-label', ZP.pick('已揭开，第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列，安全空白', 'Revealed, row ' + (r + 1) + ', column ' + (c + 1) + ', safe empty cell'));
            }
            btn.disabled = true;
          } else if (flags[key]) {
            btn.classList.add('is-flagged');
            btn.innerHTML = '<span aria-hidden="true">⚑</span>';
            btn.setAttribute('aria-label', ZP.pick('已标记为污染，第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列', 'Flagged as mine, row ' + (r + 1) + ', column ' + (c + 1)));
          } else {
            btn.classList.add('is-hidden');
            btn.setAttribute('aria-label', ZP.pick('未揭开，第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列', 'Hidden, row ' + (r + 1) + ', column ' + (c + 1)));
          }
          gridEl.appendChild(btn);
        }
      }
      flagsEl.textContent = String(Object.keys(flags).filter(function (k) { return flags[k]; }).length);
      qsa(root, '[data-mode]').forEach(function (b) { b.classList.toggle('is-active', b.dataset.mode === mode); });
    }

    function handleProbe(r, c) {
      var key = r + ',' + c;
      if (revealed[key]) return;
      if (flags[key]) { api.info('该格已被标记为污染，先取消标记再探测。'); return; }
      if (mineSet[key]) {
        resetBoard();
        renderMines();
        api.reject('探针触碰到污染扇区，阵列已重置并重新展开安全区。');
        return;
      }
      floodReveal(r, c);
      renderMines();
    }
    function toggleFlag(r, c) {
      var key = r + ',' + c;
      if (revealed[key]) { api.info('已揭开的安全格不能标记。'); return; }
      flags[key] = !flags[key];
      renderMines();
    }
    function submitFlags() {
      var picked = Object.keys(flags).filter(function (k) { return flags[k]; });
      var ok = picked.length === mines.length && picked.every(function (k) { return mineSet[k]; });
      if (ok) api.complete();
      else api.reject('隔离区不正确：标记数量为 ' + picked.length + '，请重新检查数字与边界。');
    }

    gridEl.addEventListener('click', function (ev) {
      var cell = ev.target.closest('.mine-cell');
      if (!cell || cell.disabled) return;
      var r = Number(cell.dataset.r), c = Number(cell.dataset.c);
      if (mode === 'probe') handleProbe(r, c); else toggleFlag(r, c);
    });
    gridEl.addEventListener('contextmenu', function (ev) {
      var cell = ev.target.closest('.mine-cell');
      if (!cell) return;
      ev.preventDefault();
      if (!cell.disabled) toggleFlag(Number(cell.dataset.r), Number(cell.dataset.c));
    });
    qsa(root, '[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mode = btn.dataset.mode;
        renderMines();
      });
    });
    qs(root, '#mines-reset').addEventListener('click', function () {
      resetBoard();
      renderMines();
      api.info('阵列已重置到初始状态。');
    });
    qs(root, '#mines-submit').addEventListener('click', submitFlags);

    renderMines();
    return {
      solve: function () {
        resetBoard();
        flags = {};
        mineSet && Object.keys(mineSet).forEach(function (k) { flags[k] = true; });
        renderMines();
        submitFlags();
      }
    };
  });

  /* ================================================================== *
   * lights — lights out / target pattern
   * ================================================================== */
  register('lights', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'lights');
    var size = d.size, target = d.target.slice();
    var state = d.initial.slice();
    var clicks = 0;
    var hasTargetPattern = target.some(function (v) { return v; });

    var targetHtml = '';
    if (hasTargetPattern) {
      targetHtml = '<div class="lights-target"><span class="mini-label">TARGET PATTERN</span><div class="lights-mini" style="--cols:' + size + '">' +
        target.map(function (v) { return '<span class="mini-light' + (v ? ' is-on' : '') + '"></span>'; }).join('') + '</div></div>';
    }
    root.innerHTML =
      '<div class="lights-head">' +
        '<div class="lights-info"><span class="mini-label">' + (hasTargetPattern ? 'MATCH THE TARGET' : 'TURN EVERYTHING OFF') + '</span>' +
          '<span class="lights-sub">点击一格会翻转它自己与上下左右相邻格</span></div>' +
        targetHtml +
        '<div class="lights-stat"><span class="mini-label">MOVES</span><b id="lights-moves">0</b></div>' +
        '<button type="button" class="text-btn" id="lights-reset">重置灯阵</button>' +
      '</div>' +
      '<div class="lights-grid" id="lights-grid" style="--cols:' + size + '"></div>';

    var gridEl = qs(root, '#lights-grid');
    var movesEl = qs(root, '#lights-moves');

    function drawLights() {
      gridEl.innerHTML = '';
      for (var i = 0; i < size * size; i++) {
        var r = Math.floor(i / size), c = i % size;
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'light-cell' + (state[i] ? ' is-on' : '');
        b.dataset.idx = String(i);
        b.setAttribute('aria-pressed', state[i] ? 'true' : 'false');
        b.setAttribute('aria-label', ZP.pick('第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 列，' + (state[i] ? '亮' : '灭'), 'Row ' + (r + 1) + ', column ' + (c + 1) + ', ' + (state[i] ? 'on' : 'off')));
        gridEl.appendChild(b);
      }
      movesEl.textContent = String(clicks);
    }
    function matches() {
      for (var i = 0; i < state.length; i++) if (state[i] !== target[i]) return false;
      return true;
    }
    function clickLight(idx) {
      if (api.isComplete && api.isComplete()) return;
      ZP.lightsFlip(state, size, Math.floor(idx / size), idx % size);
      clicks++;
      drawLights();
      if (matches()) api.complete();
    }

    gridEl.addEventListener('click', function (ev) {
      var cell = ev.target.closest('.light-cell');
      if (cell) clickLight(Number(cell.dataset.idx));
    });
    qs(root, '#lights-reset').addEventListener('click', function () {
      state = d.initial.slice();
      clicks = 0;
      drawLights();
      api.info('灯阵已重置。');
    });
    drawLights();
    return {
      solve: function () {
        state = d.initial.slice();
        clicks = 0;
        drawLights();
        d.solution.forEach(function (idx) {
          if (!(api.isComplete && api.isComplete())) clickLight(idx);
        });
      }
    };
  });

  /* ================================================================== *
   * choice — evidence + suspect cards
   * ================================================================== */
  register('choice', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'choice');
    var selected = null;

    root.innerHTML =
      '<div class="evidence-card"><span class="mini-label">INTEL // 已知条件</span><ul class="evidence-list">' +
        (d.evidence || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') +
      '</ul></div>' +
      '<div class="choice-grid" id="choice-grid" role="radiogroup" aria-label="候选目标"></div>' +
      '<div class="choice-actions"><button type="button" class="btn btn-primary" id="choice-submit">提交判定</button></div>';

    var gridEl = qs(root, '#choice-grid');

    function drawChoice() {
      gridEl.innerHTML = '';
      d.options.forEach(function (o) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'choice-card' + (selected === o.id ? ' is-selected' : '');
        b.dataset.id = o.id;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', selected === o.id ? 'true' : 'false');
        b.innerHTML =
          '<span class="choice-card__tag">' + esc(o.tag || '') + '</span>' +
          '<span class="choice-card__title">' + esc(o.title) + '</span>' +
          '<span class="choice-card__sub">' + esc(o.sub || '') + '</span>' +
          '<span class="choice-card__lines">' + (o.lines || []).map(function (l) { return '<em>' + esc(l) + '</em>'; }).join('') + '</span>' +
          '<span class="choice-card__radio" aria-hidden="true"></span>';
        gridEl.appendChild(b);
      });
    }
    gridEl.addEventListener('click', function (ev) {
      var card = ev.target.closest('.choice-card');
      if (!card) return;
      selected = card.dataset.id;
      drawChoice();
    });
    qs(root, '#choice-submit').addEventListener('click', function () {
      if (!selected) { api.info('还没有选中任何候选目标。'); return; }
      if (selected === d.answer) api.complete();
      else api.reject('判定错误：现有证据不能支持这个结论。');
    });
    drawChoice();
    return {
      solve: function () {
        selected = d.answer;
        drawChoice();
        if (selected === d.answer) api.complete();
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
