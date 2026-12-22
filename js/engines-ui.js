/* ZERO PROTOCOL · shared UI helpers + engines: cipher, bitlab, signal, decode, source, shell */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var doc = global.document;
  ZP.engines = ZP.engines || {};

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function rich(value) {
    return esc(value)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function el(html) {
    var tpl = doc.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  }

  function qs(root, sel) { return root.querySelector(sel); }
  function qsa(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  function makeRoot(container, name) {
    container.innerHTML = '';
    var root = doc.createElement('div');
    root.className = 'eng eng-' + name;
    container.appendChild(root);
    return root;
  }

  function answerForm(api, opts) {
    opts = opts || {};
    var level = api.level;
    var label = opts.label || '提交口令';
    var placeholder = opts.placeholder || '输入提取到的口令';
    var form = el(
      '<form class="answer-form" novalidate autocomplete="off">' +
        '<div class="answer-head"><label for="ans-' + level.id + '">' + esc(opts.caption || 'EXTRACTED PASSCODE') + '</label>' +
        '<span class="answer-note">' + esc(opts.note || '回车提交 · 大小写不敏感') + '</span></div>' +
        '<div class="answer-row">' +
          '<span class="answer-prefix" aria-hidden="true">›_</span>' +
          '<input class="answer-input" id="ans-' + level.id + '" type="text" spellcheck="false" autocapitalize="characters" autocomplete="off" maxlength="80" placeholder="' + esc(placeholder) + '" aria-label="' + esc(label) + '">' +
          '<button type="submit" class="btn btn-primary btn-answer">' + esc(opts.button || label) + '</button>' +
        '</div>' +
      '</form>'
    );
    var input = qs(form, '.answer-input');

    function handleSubmit() {
      var value = input.value.trim();
      if (!value) {
        api.info('先输入一个口令。');
        input.focus();
        return;
      }
      if (api.check(value)) {
        input.blur();
        api.complete();
      } else {
        api.reject('口令不匹配，访问被拒绝。');
        input.focus();
        input.select();
      }
    }

    form.addEventListener('submit', function (ev) { ev.preventDefault(); handleSubmit(); });

    return {
      node: form,
      input: input,
      form: form,
      focus: function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } },
      fill: function (value) { input.value = value; },
      submit: function (value) {
        if (value != null) input.value = value;
        handleSubmit();
      }
    };
  }

  ZP.ui = {
    esc: esc, rich: rich, el: el, qs: qs, qsa: qsa, makeRoot: makeRoot, answerForm: answerForm
  };

  function register(name, mount) {
    ZP.engines[name] = { mount: mount };
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* ================================================================== *
   * 1. cipher — caesar / atbash / keyboard / railfence / bacon
   * ================================================================== */
  register('cipher', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'cipher');
    var form = null;

    if (d.mode === 'caesar') {
      var shift = 0;
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>INTERCEPTED SIGNAL // CAESAR CHANNEL</span><span class="term-tag">ROT ?</span></div>' +
          '<div class="mini-label">CIPHERTEXT</div>' +
          '<div class="cipher-text">' + esc(d.text) + '</div>' +
          '<div class="dial">' +
            '<button type="button" class="dial-btn" data-dir="-1" aria-label="偏移减一">−</button>' +
            '<div class="dial-center"><span class="mini-label">DECRYPT SHIFT</span><strong class="dial-value" id="cipher-shift">00</strong></div>' +
            '<input type="range" class="dial-range" id="cipher-range" min="0" max="25" step="1" value="0" aria-label="凯撒偏移量">' +
            '<button type="button" class="dial-btn" data-dir="1" aria-label="偏移加一">+</button>' +
          '</div>' +
          '<div class="decoded-box"><span class="mini-label">PLAINTEXT PREVIEW</span><p class="decoded-text" id="cipher-preview"></p></div>' +
        '</div>';
      var range = qs(root, '#cipher-range');
      var value = qs(root, '#cipher-shift');
      var preview = qs(root, '#cipher-preview');
      var tag = qs(root, '.term-tag');
      function paint(shiftValue) {
        shift = ((Number(shiftValue) % 26) + 26) % 26;
        range.value = String(shift);
        value.textContent = pad2(shift);
        tag.textContent = 'ROT ' + pad2(shift);
        preview.textContent = ZP.caesar(d.text, -shift);
      }
      qsa(root, '.dial-btn').forEach(function (btn) {
        btn.addEventListener('click', function () { paint(shift + Number(btn.dataset.dir)); });
      });
      range.addEventListener('input', function () { paint(Number(range.value)); });
      paint(0);
      form = answerForm(api, { placeholder: '从明文里读出通关口令' });
      root.appendChild(form.node);
      var solveShift = 13;
      for (var s = 0; s < 26; s++) {
        if (ZP.normLoose(ZP.caesar(d.text, -s)).indexOf(ZP.normLoose(level.answer)) !== -1) { solveShift = s; break; }
      }
      return { solve: function () { paint(solveShift); form.submit(level.answer); } };
    }

    if (d.mode === 'affine') {
      var ai = 0, bshift = 0, a = ZP.AFFINE_A[ai];
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>AFFINE DECODER // E(x) = (a·x + b) mod 26</span><span class="term-tag" id="affine-tag"></span></div>' +
          '<div class="mini-label">CIPHERTEXT</div>' +
          '<div class="cipher-text">' + esc(d.text) + '</div>' +
          '<div class="affine-controls">' +
            '<div class="affine-row"><span class="affine-key">a</span>' +
              '<button type="button" class="dial-btn" data-affine="a" data-dir="-1" aria-label="a 减小">−</button>' +
              '<strong class="affine-val" id="affine-a"></strong>' +
              '<button type="button" class="dial-btn" data-affine="a" data-dir="1" aria-label="a 增大">+</button>' +
              '<small>a 必须与 26 互质：1,3,5,7,9,11,15,17,19,21,23,25</small></div>' +
            '<div class="affine-row"><span class="affine-key">b</span>' +
              '<button type="button" class="dial-btn" data-affine="b" data-dir="-1" aria-label="b 减小">−</button>' +
              '<strong class="affine-val" id="affine-b"></strong>' +
              '<button type="button" class="dial-btn" data-affine="b" data-dir="1" aria-label="b 增大">+</button>' +
              '<small>0–25 循环偏移</small></div>' +
          '</div>' +
          '<div class="decoded-box"><span class="mini-label">PLAINTEXT PREVIEW</span><p class="decoded-text" id="affine-preview"></p></div>' +
        '</div>';
      var aEl = qs(root, '#affine-a'), bEl = qs(root, '#affine-b'), aPrev = qs(root, '#affine-preview'), aTag = qs(root, '#affine-tag');
      function paintAffine() {
        a = ZP.AFFINE_A[ai];
        bshift = ((bshift % 26) + 26) % 26;
        aEl.textContent = String(a);
        bEl.textContent = String(bshift);
        aTag.textContent = 'a=' + a + ' · b=' + bshift;
        aPrev.textContent = ZP.affineDecode(d.text, a, bshift);
      }
      qsa(root, '[data-affine]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = Number(btn.dataset.dir);
          if (btn.dataset.affine === 'a') ai = (ai + dir + ZP.AFFINE_A.length) % ZP.AFFINE_A.length;
          else bshift += dir;
          paintAffine();
        });
      });
      paintAffine();
      form = answerForm(api, { placeholder: '从明文里读出通关口令' });
      root.appendChild(form.node);
      var solveA = 1, solveB = 0;
      outer: for (var aj = 0; aj < ZP.AFFINE_A.length; aj++) {
        for (var bj = 0; bj < 26; bj++) {
          if (ZP.normLoose(ZP.affineDecode(d.text, ZP.AFFINE_A[aj], bj)).indexOf(ZP.normLoose(level.answer)) !== -1) {
            solveA = ZP.AFFINE_A[aj]; solveB = bj; break outer;
          }
        }
      }
      return {
        solve: function () {
          ai = ZP.AFFINE_A.indexOf(solveA); bshift = solveB;
          paintAffine();
          form.submit(level.answer);
        }
      };
    }

    if (d.mode === 'atbash') {
      var cells = '';
      for (var ai = 0; ai < 26; ai++) {
        var a = String.fromCharCode(65 + ai);
        var z = String.fromCharCode(90 - ai);
        cells += '<span class="map-cell"><b>' + a + '</b><i>↔</i><b>' + z + '</b></span>';
      }
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>MIRROR TABLE // ATBASH</span><span class="term-tag">A↔Z</span></div>' +
          '<div class="mini-label">CIPHERTEXT</div>' +
          '<div class="cipher-text">' + esc(d.text) + '</div>' +
          '<div class="mini-label">MIRROR MAP</div>' +
          '<div class="cipher-map">' + cells + '</div>' +
        '</div>';
      form = answerForm(api, { placeholder: '输入口令' });
      root.appendChild(form.node);
      return { solve: function () { form.submit(level.answer); } };
    }

    if (d.mode === 'keyboard') {
      var offset = d.offset || 1;
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>KEYBOARD CAPTURE // OFFSET ' + offset + '</span><span class="term-tag">QWERTY</span></div>' +
          '<div class="mini-label">CIPHERTEXT</div>' +
          '<div class="cipher-text">' + esc(d.text) + '</div>' +
          '<div class="shift-tools">' +
            '<button type="button" class="btn btn-ghost" data-kb="-1">← 向左还原 ' + offset + ' 格</button>' +
            '<button type="button" class="btn btn-ghost" data-kb="1">向右还原 ' + offset + ' 格 →</button>' +
          '</div>' +
          '<div class="decoded-box"><span class="mini-label">PREVIEW</span><p class="decoded-text" id="kb-preview">选择一个方向查看还原结果…</p></div>' +
        '</div>';
      var kbPreview = qs(root, '#kb-preview');
      qsa(root, '[data-kb]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          qsa(root, '[data-kb]').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          kbPreview.textContent = ZP.keyboardShift(d.text, Number(btn.dataset.kb) * offset);
        });
      });
      form = answerForm(api, { placeholder: '输入还原后的口令' });
      root.appendChild(form.node);
      return {
        solve: function () {
          kbPreview.textContent = ZP.keyboardShift(d.text, -offset);
          form.submit(level.answer);
        }
      };
    }

    if (d.mode === 'railfence') {
      var minR = d.minRails || 2, maxR = d.maxRails || 6;
      var rails = d.initialRails || 2;
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>RAIL FENCE DECODER</span><span class="term-tag" id="rail-tag">' + rails + ' RAILS</span></div>' +
          '<div class="mini-label">CIPHERTEXT // NO SPACES</div>' +
          '<div class="cipher-text cipher-text--mono">' + esc(d.text) + '</div>' +
          '<div class="rail-tools">' +
            '<button type="button" class="dial-btn" data-rail="-1" aria-label="减少栅栏行数">−</button>' +
            '<div class="rail-readout"><span class="mini-label">RAILS</span><strong id="rail-value">' + rails + '</strong></div>' +
            '<button type="button" class="dial-btn" data-rail="1" aria-label="增加栅栏行数">+</button>' +
          '</div>' +
          '<div class="decoded-box"><span class="mini-label">PLAINTEXT PREVIEW</span><p class="decoded-text decoded-text--mono" id="rail-preview"></p></div>' +
        '</div>';
      var railVal = qs(root, '#rail-value');
      var railTag = qs(root, '#rail-tag');
      var railPreview = qs(root, '#rail-preview');
      function paintRails() {
        railVal.textContent = String(rails);
        railTag.textContent = rails + ' RAILS';
        railPreview.textContent = ZP.railDecode(d.text, rails);
      }
      qsa(root, '[data-rail]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          rails = Math.max(minR, Math.min(maxR, rails + Number(btn.dataset.rail)));
          paintRails();
        });
      });
      paintRails();
      form = answerForm(api, { placeholder: '输入明文里的口令' });
      root.appendChild(form.node);
      var solveRails = rails;
      for (var rr = minR; rr <= maxR; rr++) {
        if (ZP.railDecode(d.text, rr).indexOf(level.answer.toUpperCase()) !== -1) { solveRails = rr; break; }
      }
      return { solve: function () { rails = solveRails; paintRails(); form.submit(level.answer); } };
    }

    if (d.mode === 'bacon') {
      var seen = {}, table = '';
      Object.keys(ZP.BACON).sort().forEach(function (letter) {
        var code = ZP.BACON[letter];
        if (seen[code]) return;
        seen[code] = true;
        table += '<span class="map-cell map-cell--wide"><b>' + code + '</b><i>→</i><b>' + letter + '</b></span>';
      });
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>BACON CIPHER // A-B GROUPS</span><span class="term-tag">5 BITS / LETTER</span></div>' +
          '<div class="mini-label">CIPHERTEXT</div>' +
          '<div class="cipher-text cipher-text--mono">' + esc(d.text) + '</div>' +
          '<div class="mini-label">24-LETTER BACON TABLE (I/J · U/V)</div>' +
          '<div class="cipher-map cipher-map--bacon">' + table + '</div>' +
        '</div>';
      form = answerForm(api, { placeholder: '输入口令' });
      root.appendChild(form.node);
      return { solve: function () { form.submit(level.answer); } };
    }

    root.innerHTML = '<p class="eng-error">未知的密码模式。</p>';
    return {};
  });

  /* ================================================================== *
   * 2. bitlab — ASCII bit repair + XOR terminal
   * ================================================================== */
  register('bitlab', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'bitlab');
    var form = null;

    if (d.mode === 'ascii') {
      var bytes = d.initial.slice();
      var target = d.target;
      root.innerHTML =
        '<div class="bitlab-top">' +
          '<div class="target-chip"><span class="mini-label">TARGET SEQUENCE</span><b>' + esc(target) + '</b></div>' +
          '<div class="target-chip target-chip--live"><span class="mini-label">CURRENT BYTES</span><b id="bit-current"></b></div>' +
        '</div>' +
        '<div class="byte-grid" id="byte-grid"></div>' +
        '<div class="bit-preview"><span class="mini-label">ASCII PREVIEW</span><span class="bit-preview__text" id="bit-preview"></span></div>';
      var grid = qs(root, '#byte-grid');
      var previewEl = qs(root, '#bit-preview');
      var currentEl = qs(root, '#bit-current');
      var targetCodes = ZP.textToBytes(target);

      function asciiChar(b) { return (b >= 32 && b <= 126) ? String.fromCharCode(b) : '·'; }

      function drawByteCards() {
        grid.innerHTML = '';
        bytes.forEach(function (b, i) {
          var card = el('<div class="byte-card" data-byte="' + i + '">' +
            '<div class="byte-index">BYTE ' + pad2(i + 1) + '</div>' +
            '<div class="byte-bits"></div>' +
            '<div class="byte-meta"><span class="byte-hex">0x' + b.toString(16).toUpperCase().padStart(2, '0') + '</span>' +
            '<span class="byte-char" style="color:' + (b === targetCodes[i] ? 'var(--ok)' : 'var(--text)') + '">' + esc(asciiChar(b)) + '</span></div>' +
          '</div>');
          var bitsEl = qs(card, '.byte-bits');
          for (var bit = 7; bit >= 0; bit--) {
            var on = (b >> bit) & 1;
            var btn = doc.createElement('button');
            btn.type = 'button';
            btn.className = 'bit' + (on ? ' is-on' : '');
            btn.dataset.bit = String(bit);
            btn.dataset.index = String(i);
            btn.textContent = on ? '1' : '0';
            btn.setAttribute('aria-label', '字节 ' + (i + 1) + ' 第 ' + bit + ' 位，当前 ' + on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            bitsEl.appendChild(btn);
          }
          grid.appendChild(card);
        });
      }

      function updateBitsDom(i) {
        var card = qs(grid, '.byte-card[data-byte="' + i + '"]');
        if (!card) return;
        var b = bytes[i];
        qsa(card, '.bit').forEach(function (btn) {
          var bit = Number(btn.dataset.bit);
          var on = (b >> bit) & 1;
          btn.classList.toggle('is-on', !!on);
          btn.textContent = on ? '1' : '0';
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        qs(card, '.byte-hex').textContent = '0x' + b.toString(16).toUpperCase().padStart(2, '0');
        var ch = qs(card, '.byte-char');
        ch.textContent = asciiChar(b);
        ch.style.color = b === targetCodes[i] ? 'var(--ok)' : 'var(--text)';
      }

      function updatePreview() {
        var text = bytes.map(asciiChar).join('');
        previewEl.textContent = text;
        currentEl.textContent = text;
        var match = bytes.every(function (b, i) { return b === targetCodes[i]; });
        root.classList.toggle('is-solved-engine', match);
        if (match) {
          previewEl.classList.add('is-match');
          api.complete();
        } else {
          previewEl.classList.remove('is-match');
        }
      }

      grid.addEventListener('click', function (ev) {
        var btn = ev.target.closest('.bit');
        if (!btn) return;
        var i = Number(btn.dataset.index);
        var bit = Number(btn.dataset.bit);
        bytes[i] ^= (1 << bit);
        updateBitsDom(i);
        updatePreview();
      });

      drawByteCards();
      updatePreview();
      if (bytes.every(function (b, i) { return b === targetCodes[i]; })) {
        root.classList.add('is-solved-engine');
      }
      return {
        solve: function () {
          var tb = ZP.textToBytes(target);
          bytes = tb.slice();
          drawByteCards();
          updatePreview();
        }
      };
    }

    if (d.mode === 'xor') {
      var cipher = d.cipherHex.replace(/\s+/g, '').match(/.{2}/g).map(function (h) { return parseInt(h, 16); });
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>XOR TERMINAL // REPEATING-KEY</span><span class="term-tag">' + cipher.length + ' BYTES</span></div>' +
          '<div class="mini-label">CIPHERTEXT // HEX</div>' +
          '<div class="xor-bytes">' + cipher.map(function (b) { return '<span>' + b.toString(16).toUpperCase().padStart(2, '0') + '</span>'; }).join('') + '</div>' +
          '<div class="xor-key-row"><label class="mini-label" for="xor-key">KEY (ASCII)</label>' +
          '<input type="text" id="xor-key" class="code-input" spellcheck="false" autocomplete="off" maxlength="24" placeholder="输入密钥文本…">' +
          '<span class="xor-key-note">' + esc(d.keyHint || '') + '</span></div>' +
          '<div class="decoded-box"><span class="mini-label">XOR OUTPUT // ASCII</span><p class="decoded-text" id="xor-preview">等待密钥输入…</p>' +
          '<span class="mini-label">XOR OUTPUT // HEX</span><p class="decoded-text decoded-text--mono decoded-text--dim" id="xor-preview-hex">—</p></div>' +
        '</div>';
      var keyInput = qs(root, '#xor-key');
      var xorPrev = qs(root, '#xor-preview');
      var xorHex = qs(root, '#xor-preview-hex');
      function drawXor() {
        var key = keyInput.value;
        if (!key) {
          xorPrev.textContent = '等待密钥输入…';
          xorHex.textContent = '—';
          return;
        }
        var kb = ZP.textToBytes(key);
        var out = '', hexs = [];
        for (var i = 0; i < cipher.length; i++) {
          var v = cipher[i] ^ kb[i % kb.length];
          out += (v >= 32 && v <= 126) ? String.fromCharCode(v) : '·';
          hexs.push(pad2hex(v));
        }
        xorPrev.textContent = out;
        xorHex.textContent = hexs.join(' ');
      }
      function pad2hex(v) { var h = (v & 255).toString(16).toUpperCase(); return h.length < 2 ? '0' + h : h; }
      keyInput.addEventListener('input', drawXor);
      form = answerForm(api, { placeholder: '从 XOR 输出里读取口令' });
      root.appendChild(form.node);
      return {
        solve: function () {
          keyInput.value = d.key;
          drawXor();
          form.submit(level.answer);
        }
      };
    }

    root.innerHTML = '<p class="eng-error">未知的 bitlab 模式。</p>';
    return {};
  });

  /* ================================================================== *
   * 3. signal — Morse player
   * ================================================================== */
  register('signal', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'signal');
    var showMorse = d.showMorse !== false;
    var tokens = d.morse.trim().split(/\s+/);
    var chart = '';
    Object.keys(ZP.MORSE).forEach(function (k) {
      chart += '<span class="morse-cell"><b>' + esc(k) + '</b><i>' + esc(ZP.MORSE[k]) + '</i></span>';
    });

    root.innerHTML =
      '<div class="signal-card">' +
        '<div class="signal-stage">' +
          '<div class="signal-led" id="signal-led" aria-hidden="true"><span></span></div>' +
          '<div class="signal-info"><span class="mini-label">AUDIO FREQUENCY // 620 HZ</span>' +
            '<strong id="signal-status">信号待命</strong>' +
            '<span class="signal-sub" id="signal-sub">' + ZP.pick(tokens.length + ' 个符号组 · 点击播放', tokens.length + ' symbol groups · click to play') + '</span></div>' +
          '<button type="button" class="btn btn-primary" id="signal-play">▶ 播放信号</button>' +
        '</div>' +
        '<div class="signal-track" id="signal-track" aria-hidden="true"></div>' +
        '<div class="signal-code-wrap"><div class="signal-code-head"><span class="mini-label">MORSE STREAM</span>' +
          '<button type="button" class="text-btn" id="signal-toggle">' + (showMorse ? '隐藏点划码' : '显示点划码') + '</button></div>' +
          '<div class="signal-code ' + (showMorse ? '' : 'is-hidden') + '" id="signal-code"></div></div>' +
      '</div>' +
      '<div class="morse-chart">' + chart + '</div>';

    var led = qs(root, '#signal-led');
    var statusEl = qs(root, '#signal-status');
    var subEl = qs(root, '#signal-sub');
    var track = qs(root, '#signal-track');
    var codeEl = qs(root, '#signal-code');
    var playBtn = qs(root, '#signal-play');
    var toggleBtn = qs(root, '#signal-toggle');

    // group tokens by word for display: words separated by "/" tokens
    var words = [[]];
    tokens.forEach(function (t) {
      if (t === '/') { words.push([]); return; }
      words[words.length - 1].push(t);
    });
    var flatIndex = 0;
    var timeline = [];
    words.forEach(function (word, wi) {
      if (wi > 0) timeline.push({ type: 'gap', ms: 520, label: '/' });
      word.forEach(function (tok, ti) {
        if (ti > 0) timeline.push({ type: 'gap', ms: 160, label: ' ' });
        tok.split('').forEach(function (sym, si) {
          timeline.push({ type: 'sym', sym: sym, ms: sym === '-' ? 290 : 110, idx: flatIndex++ });
          if (si < tok.length - 1) timeline.push({ type: 'gap', ms: 110, label: '' });
        });
      });
    });

    function drawCode() {
      codeEl.innerHTML = '';
      var gi = 0;
      tokens.forEach(function (tok, idx) {
        if (idx > 0) {
          var sep = doc.createElement('span');
          sep.className = 'morse-sep';
          sep.textContent = ' ';
          codeEl.appendChild(sep);
        }
        if (tok === '/') {
          var slash = doc.createElement('span');
          slash.className = 'morse-word-sep';
          slash.textContent = '/';
          codeEl.appendChild(slash);
          return;
        }
        var group = doc.createElement('span');
        group.className = 'morse-group';
        group.dataset.group = String(idx);
        group.textContent = tok;
        codeEl.appendChild(group);
        gi++;
      });
    }
    drawCode();

    track.innerHTML = '';
    timeline.forEach(function (step, i) {
      var cell = doc.createElement('span');
      cell.className = 'track-cell' + (step.type === 'sym' ? ' is-' + (step.sym === '-' ? 'dash' : 'dot') : ' is-gap');
      if (step.type === 'gap' && step.label === '/') cell.classList.add('is-word-gap');
      cell.dataset.step = String(i);
      track.appendChild(cell);
    });

    var timers = [], playing = false, runToken = 0;
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function setActiveStep(i) {
      qsa(track, '.track-cell').forEach(function (c, idx) { c.classList.toggle('is-active', idx === i); });
    }
    function playSignal() {
      if (playing) return;
      playing = true;
      runToken++;
      var myRun = runToken;
      clearTimers();
      playBtn.disabled = true;
      statusEl.textContent = '正在发送信号…';
      subEl.textContent = '注意 LED 与提示音的长短节奏';
      led.classList.remove('is-on');
      codeEl.classList.remove('is-hidden');
      var t = 0;
      timeline.forEach(function (step, i) {
        timers.push(setTimeout(function () {
          if (myRun !== runToken) return;
          setActiveStep(i);
          if (step.type === 'sym') {
            led.classList.add('is-on');
            if (ZP.audio) ZP.audio.tone(620, step.ms - 20, 0, 0.055);
            timers.push(setTimeout(function () { if (myRun === runToken) led.classList.remove('is-on'); }, step.ms - 12));
          } else {
            led.classList.remove('is-on');
          }
        }, t));
        t += step.ms;
      });
      timers.push(setTimeout(function () {
        if (myRun !== runToken) return;
        playing = false;
        playBtn.disabled = false;
        statusEl.textContent = '信号播放完成';
        subEl.textContent = '对照下方摩斯码表，拼出文字';
        setActiveStep(-1);
        led.classList.remove('is-on');
      }, t + 60));
    }
    playBtn.addEventListener('click', playSignal);
    toggleBtn.addEventListener('click', function () {
      showMorse = !showMorse;
      codeEl.classList.toggle('is-hidden', !showMorse);
      toggleBtn.textContent = showMorse ? '隐藏点划码' : '显示点划码';
    });
    api.onCleanup(function () { runToken++; clearTimers(); led.classList.remove('is-on'); });

    var form = answerForm(api, { placeholder: '输入摩斯码解出的口令' });
    root.appendChild(form.node);
    return { solve: function () { api.info('对照摩斯码表，口令是 ' + level.answer + '。'); form.submit(level.answer); } };
  });

  /* ================================================================== *
   * 4. decode — layered decoder chips
   * ================================================================== */
  register('decode', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'decode');
    var order = ['hex', 'b64', 'url', 'reverse', 'rot13'];
    var pos = 0, current = d.encoded, used = [];

    root.innerHTML =
      '<div class="term-window decode-window">' +
        '<div class="term-head"><span>PAYLOAD UNPACKER</span><span class="term-tag" id="decode-progress">LAYERS 0 / ' + d.steps.length + '</span></div>' +
        '<div class="mini-label">CURRENT PAYLOAD</div>' +
        '<pre class="payload-view" id="decode-payload"></pre>' +
        '<div class="mini-label">DECODER CHIPS // 选择能解析当前数据层的那一个</div>' +
        '<div class="decoder-chips" id="decoder-chips"></div>' +
        '<div class="decode-log" id="decode-log"><span class="decode-log__empty">尚未应用任何解码器。</span></div>' +
      '</div>';

    var payloadEl = qs(root, '#decode-payload');
    var progressEl = qs(root, '#decode-progress');
    var chipsEl = qs(root, '#decoder-chips');
    var logEl = qs(root, '#decode-log');

    order.forEach(function (key) {
      var c = ZP.CODERS[key];
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'decoder-chip';
      b.dataset.coder = key;
      b.innerHTML = '<b>' + esc(c.label) + '</b><span>' + esc(c.title) + '</span><small>' + esc(c.hint) + '</small>';
      chipsEl.appendChild(b);
    });

    function setPayload(text) {
      payloadEl.textContent = text;
      payloadEl.classList.remove('is-fresh');
      void payloadEl.offsetWidth;
      payloadEl.classList.add('is-fresh');
    }
    function render() {
      setPayload(current);
      progressEl.textContent = pos >= d.steps.length ? 'LOAD FULLY UNPACKED' : 'LAYERS ' + pos + ' / ' + d.steps.length;
      progressEl.classList.toggle('is-done', pos >= d.steps.length);
      qsa(chipsEl, '.decoder-chip').forEach(function (chip) { chip.classList.remove('is-used'); });
      used.forEach(function (u) {
        var chip = qs(chipsEl, '.decoder-chip[data-coder="' + u + '"]');
        if (chip) chip.classList.add('is-used');
      });
      if (used.length) {
        logEl.innerHTML = used.map(function (u, i) {
          return '<span class="decode-log__step"><b>' + (i + 1) + '</b>' + esc(ZP.CODERS[u].title) + ' <i>OK</i></span>';
        }).join('') + (pos >= d.steps.length ? '<span class="decode-log__done">载荷已完全解包 · 读取口令并提交</span>' : '');
      } else {
        logEl.innerHTML = '<span class="decode-log__empty">尚未应用任何解码器。</span>';
      }
      root.classList.toggle('is-solved-engine', pos >= d.steps.length);
    }

    chipsEl.addEventListener('click', function (ev) {
      var chip = ev.target.closest('.decoder-chip');
      if (!chip) return;
      if (pos >= d.steps.length) { api.info('载荷已经解包完毕，直接读取并提交口令。'); return; }
      var key = chip.dataset.coder;
      if (key !== d.steps[pos]) {
        chip.classList.add('is-bad');
        setTimeout(function () { chip.classList.remove('is-bad'); }, 600);
        api.reject('解码器「' + ZP.CODERS[key].title + '」无法解析当前数据层。');
        return;
      }
      try {
        current = ZP.CODERS[key].decode(current);
      } catch (err) {
        api.reject('解码失败：' + err.message);
        return;
      }
      used.push(key);
      pos++;
      render();
      if (pos >= d.steps.length) api.info('全部编码层已拆解，提交你读到的口令。');
      else api.flash('解码器应用成功，继续观察当前载荷。', 'ok');
    });

    render();
    var form = answerForm(api, { placeholder: '输入最终明文里的口令' });
    root.appendChild(form.node);

    return {
      solve: function () {
        current = d.encoded; used = []; pos = 0;
        d.steps.forEach(function (key) { current = ZP.CODERS[key].decode(current); used.push(key); pos++; });
        render();
        form.submit(level.answer);
      }
    };
  });

  /* ================================================================== *
   * 5. source — fake browser / devtools tabs
   * ================================================================== */
  register('source', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'source');
    var labels = { page: '页面', source: '源代码', elements: '元素', style: '样式表', console: '控制台', network: '网络' };
    var order = ['page', 'source', 'elements', 'style', 'console', 'network'].filter(function (k) { return d.tabs[k] != null; });
    var active = d.defaultTab && d.tabs[d.defaultTab] != null ? d.defaultTab : order[0];

    root.innerHTML =
      '<div class="browser">' +
        '<div class="browser-chrome">' +
          '<div class="browser-dots" aria-hidden="true"><i></i><i></i><i></i></div>' +
          '<div class="browser-url"><span aria-hidden="true">🔒</span>' + esc(d.url || 'https://ghost.zero/') + '</div>' +
          '<span class="browser-mode">DEVTOOLS SIM</span>' +
        '</div>' +
        '<div class="browser-tabs" role="tablist" aria-label="开发者工具面板"></div>' +
        '<div class="browser-panel" id="source-panel" role="tabpanel" tabindex="0"></div>' +
      '</div>';

    var tabsEl = qs(root, '.browser-tabs');
    var panel = qs(root, '#source-panel');

    order.forEach(function (key) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'browser-tab';
      b.setAttribute('role', 'tab');
      b.dataset.tab = key;
      b.textContent = labels[key] || key;
      tabsEl.appendChild(b);
    });

    function renderTab(key) {
      active = key;
      qsa(tabsEl, '.browser-tab').forEach(function (b) {
        var on = b.dataset.tab === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panel.innerHTML = '';
      panel.className = 'browser-panel browser-panel--' + key;
      var content = d.tabs[key];
      if (key === 'page') {
        var page = doc.createElement('div');
        page.className = 'fake-page';
        page.innerHTML = content;
        panel.appendChild(page);
      } else if (key === 'elements') {
        (content || []).forEach(function (item) {
          var block = el('<div class="elements-block"><div class="elements-tag">' + esc(item.label) + '</div><div class="elements-props"></div></div>');
          var propsEl = qs(block, '.elements-props');
          (item.props || []).forEach(function (pair) {
            var row = doc.createElement('div');
            row.className = 'elements-prop';
            row.innerHTML = '<span>' + esc(pair[0]) + '</span><b>"' + esc(pair[1]) + '"</b>';
            propsEl.appendChild(row);
          });
          panel.appendChild(block);
        });
      } else if (key === 'network') {
        var table = el('<table class="network-table"><thead><tr><th>Header</th><th>Value</th></tr></thead><tbody></tbody></table>');
        var tb = qs(table, 'tbody');
        (content || []).forEach(function (pair) {
          var tr = doc.createElement('tr');
          tr.innerHTML = '<td>' + esc(pair[0]) + '</td><td>' + esc(pair[1]) + '</td>';
          tb.appendChild(tr);
        });
        panel.appendChild(table);
      } else {
        var pre = doc.createElement('pre');
        pre.className = 'code-view';
        if (Array.isArray(content)) pre.textContent = content.join('\n');
        else pre.textContent = String(content == null ? '' : content);
        panel.appendChild(pre);
      }
    }

    tabsEl.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.browser-tab');
      if (!btn) return;
      renderTab(btn.dataset.tab);
    });

    renderTab(active);
    var form = answerForm(api, { placeholder: '输入在这些面板里找到的口令' });
    root.appendChild(form.node);
    return { solve: function () { form.submit(level.answer); } };
  });

  /* ================================================================== *
   * 6. shell — command builder terminal
   * ================================================================== */
  register('shell', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'shell');
    var words = [];
    var accepted = [d.answer].concat(d.accepts || []);

    root.innerHTML =
      '<div class="shell-term">' +
        '<div class="term-head"><span>TTY-01 // COMMAND COMPOSER</span><span class="term-tag">BUILD &amp; RUN</span></div>' +
        '<div class="shell-output" id="shell-output" aria-live="polite"></div>' +
        '<div class="shell-line"><span class="shell-prompt">' + esc(d.prompt) + '</span>' +
          '<span class="shell-cmd" id="shell-cmd"></span><span class="shell-caret" aria-hidden="true"></span></div>' +
      '</div>' +
      '<div class="mini-label">COMMAND FRAGMENTS // 点击加入命令行</div>' +
      '<div class="token-palette" id="shell-tokens"></div>' +
      '<div class="shell-actions">' +
        '<button type="button" class="btn btn-ghost" data-shell="back">⌫ 删除末尾</button>' +
        '<button type="button" class="btn btn-ghost" data-shell="clear">清空命令</button>' +
        '<button type="button" class="btn btn-primary" data-shell="run">▶ 执行命令</button>' +
      '</div>';

    var outEl = qs(root, '#shell-output');
    var cmdEl = qs(root, '#shell-cmd');
    var tokensEl = qs(root, '#shell-tokens');

    function writeOut(line, cls) {
      var div = doc.createElement('div');
      div.className = 'shell-out-line' + (cls ? ' ' + cls : '');
      div.textContent = line;
      outEl.appendChild(div);
      outEl.scrollTop = outEl.scrollHeight;
    }
    (d.output || []).slice(0, 0).forEach(function (line) { writeOut(line, 'is-dim'); });

    function renderTokens() {
      tokensEl.innerHTML = '';
      d.tokens.forEach(function (tok, i) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'token-chip';
        b.dataset.token = tok;
        b.dataset.idx = String(i);
        b.textContent = tok;
        tokensEl.appendChild(b);
      });
    }
    function renderCmd() {
      cmdEl.innerHTML = '';
      if (!words.length) {
        cmdEl.innerHTML = '<span class="shell-cmd__placeholder">点击下方命令片段开始拼装…</span>';
        return;
      }
      words.forEach(function (w, i) {
        var s = doc.createElement('span');
        s.className = 'shell-word' + (w === '|' ? ' shell-word--pipe' : '');
        s.textContent = w;
        cmdEl.appendChild(s);
        if (i < words.length - 1) cmdEl.appendChild(doc.createTextNode(' '));
      });
    }
    function execute() {
      if (!words.length) { api.info('命令行还是空的，先选择几个片段。'); return; }
      var cmd = words.join(' ');
      if (accepted.indexOf(cmd) !== -1) {
        writeOut(d.prompt + ' ' + cmd, 'is-cmd');
        (d.output || []).forEach(function (line) { writeOut(line, 'is-ok'); });
        cmdEl.classList.add('is-success');
        api.complete();
      } else {
        writeOut(d.prompt + ' ' + cmd, 'is-cmd');
        writeOut('zsh: command rejected — composition does not match the target operation', 'is-err');
        api.reject('命令执行失败：片段顺序或组合不正确。');
      }
    }

    tokensEl.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.token-chip');
      if (!btn) return;
      words.push(btn.dataset.token);
      renderCmd();
    });
    qsa(root, '[data-shell]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.dataset.shell;
        if (act === 'back') words.pop();
        else if (act === 'clear') words = [];
        else if (act === 'run') { execute(); return; }
        renderCmd();
      });
    });

    renderTokens();
    renderCmd();
    return {
      solve: function () {
        words = d.answer.split(/\s+/).filter(Boolean);
        renderCmd();
        execute();
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
