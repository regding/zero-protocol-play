/* ZERO PROTOCOL · engines: maze (command bot), final (four-lock core) */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, rich = U.rich, el = U.el, qs = U.qs, qsa = U.qsa, makeRoot = U.makeRoot;
  var doc = global.document;
  ZP.engines = ZP.engines || {};
  function register(name, mount) { ZP.engines[name] = { mount: mount }; }

  /* ================================================================== *
   * maze — program a bot with U/D/L/R commands
   * ================================================================== */
  register('maze', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'maze');
    var cols = d.cols, rows = d.rows;
    var walls = {}, keysAt = {}, doorsAt = {};
    (d.walls || []).forEach(function (w) { walls[w[0] + ',' + w[1]] = true; });
    (d.keys || []).forEach(function (k) { keysAt[k.x + ',' + k.y] = k.id; });
    (d.doors || []).forEach(function (door) { doorsAt[door.x + ',' + door.y] = door.id; });

    var program = [];
    var running = false, runToken = 0, timers = [];
    var bot = { x: d.start[0], y: d.start[1] }, held = {};
    if (keysAt[bot.x + ',' + bot.y]) held[keysAt[bot.x + ',' + bot.y]] = true;

    var dirInfo = {
      U: { arrow: '↑', label: '上', dx: 0, dy: -1 },
      D: { arrow: '↓', label: '下', dx: 0, dy: 1 },
      L: { arrow: '←', label: '左', dx: -1, dy: 0 },
      R: { arrow: '→', label: '右', dx: 1, dy: 0 }
    };

    root.innerHTML =
      '<div class="maze-head">' +
        '<div><span class="mini-label">ROVER PROGRAM // ' + cols + '×' + rows + '</span>' +
          '<div class="maze-sub">命令预算：' + (d.limit == null ? '不限' : '不超过 ' + d.limit + ' 步') + ' · 键盘方向键也可以追加命令</div></div>' +
        '<div class="maze-legend">' +
          '<span><i class="lg lg-bot"></i>机器人</span>' +
          '<span><i class="lg lg-key"></i>钥匙</span>' +
          '<span><i class="lg lg-door"></i>门</span>' +
          '<span><i class="lg lg-exit"></i>出口</span>' +
          '<span><i class="lg lg-wall"></i>防火墙</span>' +
        '</div>' +
      '</div>' +
      '<div class="maze-layout">' +
        '<div class="maze-grid-wrap"><div class="maze-grid" id="maze-grid" role="img"></div></div>' +
        '<div class="maze-console">' +
          '<div class="mini-label">COMMAND PAD // 追加命令</div>' +
          '<div class="maze-pad">' +
            '<button type="button" class="maze-dir" data-dir="U" aria-label="上"><b>↑</b><span>上</span></button>' +
            '<button type="button" class="maze-dir" data-dir="D" aria-label="下"><b>↓</b><span>下</span></button>' +
            '<button type="button" class="maze-dir" data-dir="L" aria-label="左"><b>←</b><span>左</span></button>' +
            '<button type="button" class="maze-dir" data-dir="R" aria-label="右"><b>→</b><span>右</span></button>' +
          '</div>' +
          '<div class="mini-label">PROGRAM QUEUE <span class="maze-count" id="maze-count"></span></div>' +
          '<div class="maze-queue" id="maze-queue" aria-live="polite"></div>' +
          '<div class="maze-queue-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" id="maze-back">⌫ 删除末尾</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="maze-clear">清空程序</button>' +
          '</div>' +
          '<button type="button" class="btn btn-primary maze-run" id="maze-run">▶ 运行程序</button>' +
          '<div class="maze-status" id="maze-status" aria-live="polite">程序待命：点击方向键或按键盘方向键编写路线。</div>' +
        '</div>' +
      '</div>';

    var gridEl = qs(root, '#maze-grid');
    var queueEl = qs(root, '#maze-queue');
    var countEl = qs(root, '#maze-count');
    var statusEl = qs(root, '#maze-status');
    var runBtn = qs(root, '#maze-run');

    function keyGlyph(id) { return id === 'k1' ? '1' : id === 'k2' ? '2' : String(id).replace(/^k/, ''); }
    function doorGlyph(id) { return id === 'k1' ? 'A' : id === 'k2' ? 'B' : 'D'; }

    function setStatus(text, kind) {
      statusEl.textContent = text;
      statusEl.className = 'maze-status' + (kind ? ' is-' + kind : '');
    }

    function drawMaze() {
      gridEl.style.setProperty('--cols', String(cols));
      gridEl.setAttribute('aria-label', '迷宫地图 ' + cols + ' 乘 ' + rows + '，机器人在第 ' + (bot.y + 1) + ' 行第 ' + (bot.x + 1) + ' 列');
      var html = '';
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var k = x + ',' + y;
          var cls = 'maze-cell', inner = '';
          if (walls[k]) { cls += ' is-wall'; }
          if (x === d.goal[0] && y === d.goal[1]) { cls += ' is-goal'; inner = '<span class="mz-goal">G</span>'; }
          if (keysAt[k] && !held[keysAt[k]]) { cls += ' is-key'; inner = '<span class="mz-key">' + esc(keyGlyph(keysAt[k])) + '</span>'; }
          if (doorsAt[k] != null) {
            var doorOpen = !!held[doorsAt[k]];
            cls += ' is-door' + (doorOpen ? ' is-open' : '');
            inner = '<span class="mz-door">' + esc(doorGlyph(doorsAt[k])) + '</span>';
          }
          if (bot.x === x && bot.y === y) {
            cls += ' has-bot';
            inner = '<span class="mz-bot" aria-hidden="true"></span>';
          }
          if (x === d.start[0] && y === d.start[1] && !(bot.x === x && bot.y === y)) cls += ' is-start';
          html += '<div class="' + cls + '" data-x="' + x + '" data-y="' + y + '">' + inner + '</div>';
        }
      }
      gridEl.innerHTML = html;
    }

    function drawQueue() {
      queueEl.innerHTML = '';
      if (!program.length) {
        queueEl.innerHTML = '<span class="maze-queue__empty">[ 空 ]</span>';
      } else {
        program.forEach(function (cmd, i) {
          var s = doc.createElement('span');
          s.className = 'maze-cmd maze-cmd--' + cmd;
          s.textContent = dirInfo[cmd].arrow;
          s.title = '第 ' + (i + 1) + ' 步：' + dirInfo[cmd].label;
          queueEl.appendChild(s);
        });
      }
      countEl.textContent = d.limit == null ? '(' + program.length + ')' : '(' + program.length + ' / ' + d.limit + ')';
    }

    function setRunning(value) {
      running = value;
      qsa(root, '.maze-dir').forEach(function (b) { b.disabled = value; });
      runBtn.disabled = value;
      qs(root, '#maze-back').disabled = value;
      qs(root, '#maze-clear').disabled = value;
    }

    function addCommand(cmd) {
      if (running || !dirInfo[cmd]) return;
      if (api.isComplete && api.isComplete()) return;
      resetBotForIdle();
      if (d.limit != null && program.length >= d.limit) {
        api.info('命令数已达上限 ' + d.limit + '，删除末尾或清空程序后再添加。');
        return;
      }
      program.push(cmd);
      drawQueue();
      drawMaze();
      setStatus('程序已更新，共 ' + program.length + ' 条命令。', 'info');
    }

    function resetBotForIdle() {
      bot = { x: d.start[0], y: d.start[1] };
      held = {};
      if (keysAt[bot.x + ',' + bot.y]) held[keysAt[bot.x + ',' + bot.y]] = true;
    }

    function buildFrames() {
      var frames = [];
      var x = d.start[0], y = d.start[1], heldNow = {};
      if (keysAt[x + ',' + y]) heldNow[keysAt[x + ',' + y]] = true;
      frames.push({ x: x, y: y, held: cloneHeld(heldNow), kind: 'step', index: 0 });
      for (var i = 0; i < program.length; i++) {
        var dd = dirInfo[program[i]];
        var nx = x + dd.dx, ny = y + dd.dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) {
          frames.push({ x: x, y: y, held: cloneHeld(heldNow), kind: 'fail', reason: 'bounds', cmd: program[i], index: i + 1 });
          return { frames: frames, result: 'fail', reason: 'bounds', step: i };
        }
        if (walls[k]) {
          frames.push({ x: x, y: y, held: cloneHeld(heldNow), kind: 'fail', reason: 'wall', cmd: program[i], index: i + 1 });
          return { frames: frames, result: 'fail', reason: 'wall', step: i };
        }
        if (doorsAt[k] != null && !heldNow[doorsAt[k]]) {
          frames.push({ x: x, y: y, held: cloneHeld(heldNow), kind: 'fail', reason: 'door', cmd: program[i], index: i + 1 });
          return { frames: frames, result: 'fail', reason: 'door', step: i };
        }
        x = nx; y = ny;
        if (keysAt[k]) heldNow[keysAt[k]] = true;
        var reached = (x === d.goal[0] && y === d.goal[1]);
        frames.push({ x: x, y: y, held: cloneHeld(heldNow), kind: reached ? 'goal' : 'step', cmd: program[i], index: i + 1 });
        if (reached) return { frames: frames, result: 'goal', step: i };
      }
      return { frames: frames, result: 'incomplete' };
    }
    function cloneHeld(src) { var o = {}; Object.keys(src).forEach(function (k) { o[k] = true; }); return o; }

    var failText = {
      wall: '撞上防火墙，程序中止。修改路线后再运行。',
      door: '门还锁着：机器人没有对应的钥匙，程序中止。',
      bounds: '机器人冲出地图边界，程序中止。'
    };

    function runProgram() {
      if (running) return;
      if (api.isComplete && api.isComplete()) return;
      if (!program.length) { api.info('程序是空的，先添加至少一条移动命令。'); return; }
      runToken++;
      var myRun = runToken;
      timers.forEach(clearTimeout); timers = [];
      setRunning(true);
      var plan = buildFrames();
      var frames = plan.frames;
      var stepDelay = frames.length > 24 ? 52 : 72;
      frames.forEach(function (frame, idx) {
        timers.push(setTimeout(function () {
          if (myRun !== runToken) return;
          bot = { x: frame.x, y: frame.y };
          held = cloneHeld(frame.held);
          drawMaze();
          if (frame.kind === 'step') {
            setStatus(frame.index === 0 ? '机器人就位，开始执行…' : '第 ' + frame.index + ' 步 ' + dirInfo[frame.cmd].label + ' → (' + frame.x + ', ' + frame.y + ')', 'info');
          } else if (frame.kind === 'fail') {
            setStatus('第 ' + frame.index + ' 步失败：' + failText[frame.reason], 'bad');
          } else if (frame.kind === 'goal') {
            setStatus('第 ' + frame.index + ' 步抵达出口 G！', 'ok');
          }
        }, idx * stepDelay));
      });
      var endAt = frames.length * stepDelay + 90;
      timers.push(setTimeout(function () {
        if (myRun !== runToken) return;
        setRunning(false);
        if (plan.result === 'goal') {
          api.complete();
        } else if (plan.result === 'fail') {
          api.reject(failText[plan.reason] || '程序执行失败。');
        } else {
          api.reject('程序执行完毕，但机器人没有到达出口 G。终点位置：(' + bot.x + ', ' + bot.y + ')。');
        }
      }, endAt));
    }

    root.addEventListener('click', function (ev) {
      var dirBtn = ev.target.closest('.maze-dir');
      if (dirBtn) { addCommand(dirBtn.dataset.dir); return; }
      if (ev.target.closest('#maze-run')) { runProgram(); return; }
      if (ev.target.closest('#maze-back')) {
        if (running) return;
        program.pop();
        resetBotForIdle();
        drawQueue(); drawMaze();
        setStatus(program.length ? '已删除最后一条命令。' : '程序已清空。', 'info');
        return;
      }
      if (ev.target.closest('#maze-clear')) {
        if (running) return;
        program = [];
        resetBotForIdle();
        drawQueue(); drawMaze();
        setStatus('程序已清空，机器人回到起点。', 'info');
      }
    });

    function onKey(ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (api.isComplete && api.isComplete()) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable)) return;
      var map = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
      if (!map[ev.key]) return;
      ev.preventDefault();
      if (running) return;
      addCommand(map[ev.key]);
    }
    global.addEventListener('keydown', onKey);
    api.onCleanup(function () { runToken++; timers.forEach(clearTimeout); global.removeEventListener('keydown', onKey); });

    drawQueue();
    drawMaze();
    return {
      solve: function () {
        var solution = ZP.mazeSolve(d) || '';
        program = solution.split('');
        bot = { x: d.goal[0], y: d.goal[1] };
        held = {};
        (d.keys || []).forEach(function (k) { held[k.id] = true; });
        drawQueue();
        drawMaze();
        setStatus('路径已执行：抵达出口 G。', 'ok');
        api.complete();
      }
    };
  });

  /* ================================================================== *
   * final — four-lock authorization core
   * ================================================================== */
  register('final', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'final');
    var locks = d.locks;
    var values = locks.map(function () { return ''; });
    var statuses = locks.map(function () { return null; }); // null | 'ok' | 'bad' | 'empty'

    root.innerHTML =
      '<div class="final-head">' +
        '<div><span class="mini-label">ZERO CORE // FOUR-LOCK AUTHORIZATION</span><h3 class="final-title">零号核心授权</h3>' +
          '<p class="final-desc">四把逻辑锁彼此独立。任意一把答错，核心都会拒绝授权。</p></div>' +
        '<div class="final-counter"><span class="mini-label">UNLOCKED</span><b id="final-count">0</b><span>/ 4</span></div>' +
      '</div>' +
      '<div class="final-locks" id="final-locks"></div>' +
      '<div class="final-actions"><button type="button" class="btn btn-primary" id="final-verify">验证核心授权</button>' +
        '<span class="final-note">验证通过后，零号协议会交出最高权限密钥。</span></div>';

    var locksEl = qs(root, '#final-locks');
    var countEl = qs(root, '#final-count');

    function drawLocks() {
      locksEl.innerHTML = '';
      locks.forEach(function (lock, i) {
        var st = statuses[i];
        var card = el('<div class="final-lock' + (st ? ' is-' + st : '') + '" data-lock="' + i + '">' +
          '<div class="final-lock__head"><span class="final-lock__label">' + esc(lock.label) + '</span>' +
            '<span class="final-lock__state">' + (st === 'ok' ? '✓ UNLOCKED' : st === 'bad' ? '✕ DENIED' : st === 'empty' ? '· EMPTY' : 'LOCKED') + '</span></div>' +
          '<p class="final-lock__prompt">' + rich(lock.prompt) + '</p>' +
          '<div class="final-lock__row"><span class="answer-prefix" aria-hidden="true">›_</span>' +
            '<input type="text" class="code-input final-input" data-i="' + i + '" value="' + esc(values[i]) + '" spellcheck="false" autocomplete="off" autocapitalize="characters" maxlength="32" placeholder="' + esc(lock.placeholder) + '" aria-label="' + esc(lock.label) + '"></div>' +
        '</div>');
        locksEl.appendChild(card);
      });
      var okCount = statuses.filter(function (s) { return s === 'ok'; }).length;
      countEl.textContent = String(okCount);
      root.classList.toggle('is-core-open', okCount === locks.length);
    }

    function verify() {
      var okCount = 0;
      statuses = locks.map(function (lock, i) {
        var raw = String(values[i] || '').trim();
        if (!raw) return 'empty';
        var ok = lock.answers.some(function (a) { return ZP.norm(raw) === ZP.norm(a); });
        if (ok) okCount++;
        return ok ? 'ok' : 'bad';
      });
      drawLocks();
      if (okCount === locks.length) {
        api.complete();
      } else {
        api.reject('核心拒绝授权：' + (locks.length - okCount) + ' 把锁仍未解开，检查标记为 DENIED / EMPTY 的锁。');
      }
    }

    locksEl.addEventListener('input', function (ev) {
      var input = ev.target.closest('.final-input');
      if (!input) return;
      var i = Number(input.dataset.i);
      values[i] = input.value;
      if (statuses[i] !== null) {
        statuses[i] = null;
        var card = input.closest('.final-lock');
        if (card) { card.classList.remove('is-ok', 'is-bad', 'is-empty'); var stEl = qs(card, '.final-lock__state'); if (stEl) stEl.textContent = 'LOCKED'; }
        var okCount = statuses.filter(function (s) { return s === 'ok'; }).length;
        countEl.textContent = String(okCount);
        root.classList.toggle('is-core-open', okCount === locks.length);
      }
    });
    locksEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); verify(); }
    });
    qs(root, '#final-verify').addEventListener('click', verify);
    drawLocks();

    return {
      solve: function () {
        values = locks.map(function (lock) { return lock.answers[0]; });
        drawLocks();
        verify();
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
