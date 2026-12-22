/* ZERO PROTOCOL · engines: ports, sequence, subnet, graph, firewall */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var U = ZP.ui, esc = U.esc, el = U.el, qs = U.qs, qsa = U.qsa, makeRoot = U.makeRoot, answerForm = U.answerForm;
  var doc = global.document;
  ZP.engines = ZP.engines || {};

  function register(name, mount) { ZP.engines[name] = { mount: mount }; }

  function hex2(n) { var h = (n & 255).toString(16).toUpperCase(); return h.length < 2 ? '0' + h : h; }

  /* ================================================================== *
   * ports — scanner or port-knocking sequence
   * ================================================================== */
  register('ports', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'ports');

    if (d.mode === 'knock') {
      var seq = [];
      root.innerHTML =
        '<div class="term-window">' +
          '<div class="term-head"><span>PORT KNOCK DAEMON // PASSIVE LOG</span><span class="term-tag">3-WAY HANDSHAKE?</span></div>' +
          '<div class="knock-log" id="knock-log"></div>' +
        '</div>' +
        '<div class="knock-bar"><span class="mini-label">KNOCK SEQUENCE</span><div class="knock-chain" id="knock-chain"></div>' +
          '<button type="button" class="text-btn" id="knock-reset">重置序列</button></div>' +
        '<div class="port-grid port-grid--knock" id="knock-grid"></div>';
      var logEl = qs(root, '#knock-log');
      (d.log || []).forEach(function (line) {
        var div = doc.createElement('div');
        div.className = 'knock-log__line';
        div.textContent = line;
        logEl.appendChild(div);
      });
      var chainEl = qs(root, '#knock-chain');
      var gridEl = qs(root, '#knock-grid');
      var portsSorted = d.ports.slice().sort(function (a, b) { return a.port - b.port; });

      function drawChain() {
        chainEl.innerHTML = '';
        for (var i = 0; i < d.sequence.length; i++) {
          var slot = doc.createElement('span');
          slot.className = 'knock-slot' + (seq[i] != null ? ' is-filled' : '');
          slot.textContent = seq[i] != null ? String(seq[i]) : '?';
          chainEl.appendChild(slot);
        }
      }
      function drawGrid() {
        gridEl.innerHTML = '';
        portsSorted.forEach(function (p) {
          var b = doc.createElement('button');
          b.type = 'button';
          b.className = 'port-cell port-cell--knock' + (seq.indexOf(p.port) !== -1 ? ' is-hit' : '');
          b.dataset.port = String(p.port);
          b.innerHTML = '<b>' + p.port + '</b><span>' + esc(p.label || '') + '</span>';
          gridEl.appendChild(b);
        });
      }
      function submitKnock() {
        if (seq.length < d.sequence.length) return;
        var ok = seq.every(function (p, i) { return p === d.sequence[i]; });
        if (ok) {
          api.complete();
        } else {
          api.reject('敲门序列错误，防火墙已重置。');
          seq = [];
          drawChain();
          drawGrid();
        }
      }
      gridEl.addEventListener('click', function (ev) {
        var btn = ev.target.closest('.port-cell');
        if (!btn) return;
        if (seq.length >= d.sequence.length) return;
        seq.push(Number(btn.dataset.port));
        drawChain();
        drawGrid();
        submitKnock();
      });
      qs(root, '#knock-reset').addEventListener('click', function () {
        seq = [];
        drawChain();
        drawGrid();
        api.info('已清空敲门序列。');
      });
      drawChain();
      drawGrid();
      return {
        solve: function () {
          seq = d.sequence.slice();
          drawChain();
          drawGrid();
          submitKnock();
        }
      };
    }

    // scan mode
    var scanned = {};
    var probesLeft = d.probes;
    var scanLog = [];
    var ports = d.ports.slice().sort(function (a, b) { return a.port - b.port; });
    var target = ports.find(function (p) {
      return p.open && (String(p.port) === String(level.answer) || (level.accept || []).some(function (a) { return String(a).toUpperCase() === String(p.service || '').toUpperCase(); }));
    });

    root.innerHTML =
      '<div class="scan-head">' +
        '<div class="probe-meter"><span class="mini-label">PROBES LEFT</span><strong id="probe-left"></strong><div class="probe-pips" id="probe-pips"></div></div>' +
        '<div class="scan-status" id="scan-status">选择一个端口发送探测包，Banner 会显示在右侧日志。</div>' +
        '<button type="button" class="text-btn" id="scan-reset">重置扫描</button>' +
      '</div>' +
      '<div class="scan-layout">' +
        '<div class="port-grid" id="scan-grid" role="group" aria-label="端口列表"></div>' +
        '<div class="scan-side"><div class="mini-label">SCAN LOG</div><div class="scan-log" id="scan-log" aria-live="polite"></div></div>' +
      '</div>';

    var grid = qs(root, '#scan-grid');
    var side = qs(root, '#scan-log');
    var probeLeftEl = qs(root, '#probe-left');
    var pipsEl = qs(root, '#probe-pips');
    var statusEl = qs(root, '#scan-status');

    function renderScan() {
      grid.innerHTML = '';
      ports.forEach(function (p) {
        var s = scanned[p.port];
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'port-cell' + (s ? (s.open ? ' is-open' : ' is-closed') : ' is-unknown');
        b.dataset.port = String(p.port);
        b.disabled = !!s;
        var status = s ? (s.open ? 'OPEN' : 'CLOSED') : 'SCAN';
        b.innerHTML = '<b>' + p.port + '</b><span class="port-state">' + status + '</span>';
        b.setAttribute('aria-label', '端口 ' + p.port + '，' + (s ? (s.open ? '开放' : '关闭') : '未扫描'));
        grid.appendChild(b);
      });
      probeLeftEl.textContent = probesLeft + ' / ' + d.probes;
      pipsEl.innerHTML = '';
      for (var i = 0; i < d.probes; i++) {
        var pip = doc.createElement('span');
        pip.className = 'probe-pip' + (i < probesLeft ? ' is-left' : '');
        pipsEl.appendChild(pip);
      }
      side.innerHTML = '';
      if (!scanLog.length) {
        side.innerHTML = '<p class="scan-log__empty">等待第一次探测…</p>';
      } else {
        scanLog.slice().reverse().forEach(function (entry) {
          var row = doc.createElement('div');
          row.className = 'scan-entry ' + (entry.open ? 'is-open' : 'is-closed');
          row.innerHTML = '<div class="scan-entry__head"><b>:' + entry.port + '</b><span>' + (entry.open ? 'OPEN' : 'CLOSED') + '</span></div>' +
            (entry.open ? '<div class="scan-entry__banner"><strong>' + esc(entry.service || '') + '</strong> — ' + esc(entry.banner || '') + '</div>' : '');
          side.appendChild(row);
        });
      }
      statusEl.textContent = probesLeft <= 0
        ? '探针已耗尽。提交你的判断，或重置扫描重新探测。'
        : '还可以探测 ' + probesLeft + ' 个端口。';
    }

    grid.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.port-cell');
      if (!btn || btn.disabled) return;
      var port = Number(btn.dataset.port);
      if (scanned[port]) return;
      if (probesLeft <= 0) {
        api.info('探针已耗尽，重置扫描后才能继续探测。');
        return;
      }
      var p = ports.find(function (x) { return x.port === port; });
      probesLeft--;
      scanned[port] = p;
      scanLog.push({ port: port, open: !!p.open, service: p.service, banner: p.banner });
      renderScan();
      if (probesLeft === 0) api.info('探针耗尽：根据已有 Banner 做出判断，或重置扫描。');
    });
    qs(root, '#scan-reset').addEventListener('click', function () {
      scanned = {}; probesLeft = d.probes; scanLog = [];
      renderScan();
      api.info('扫描状态已重置。');
    });

    renderScan();
    var form = answerForm(api, {
      placeholder: '输入端口号（或服务名）',
      caption: 'IDENTIFY THE PORT',
      note: '例如 8080 或 服务名'
    });
    root.appendChild(form.node);
    return {
      solve: function () {
        if (target) {
          scanned[target.port] = target;
          probesLeft = Math.max(0, probesLeft - 1);
          scanLog.push({ port: target.port, open: true, service: target.service, banner: target.banner });
          renderScan();
        }
        form.submit(level.answer);
      }
    };
  });

  /* ================================================================== *
   * sequence — packet / log / build-step ordering
   * ================================================================== */
  register('sequence', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'sequence');
    var chosen = [];
    var byId = {};
    d.items.forEach(function (it) { byId[it.id] = it; });
    var kindLabels = { packets: 'PACKET STREAM', logs: 'TIMELINE LOGS', build: 'DEPENDENCY GRAPH' };
    var kindIcons = { packets: '▤', logs: '◷', build: '⚙' };
    var kind = d.kind || 'packets';

    root.innerHTML =
      '<div class="seq-head">' +
        '<span class="seq-kind"><i>' + (kindIcons[kind] || '▤') + '</i>' + (kindLabels[kind] || 'SEQUENCE') + '</span>' +
        '<span class="seq-hint">先点击卡片加入序列，点击已选卡片可撤回</span>' +
      '</div>' +
      '<div class="seq-build-wrap"><div class="mini-label">ASSEMBLED SEQUENCE</div><div class="seq-build" id="seq-build"></div></div>' +
      '<div class="mini-label">AVAILABLE FRAGMENTS</div><div class="seq-pool" id="seq-pool"></div>' +
      '<div class="seq-actions">' +
        '<button type="button" class="btn btn-ghost" id="seq-clear">清空序列</button>' +
        '<button type="button" class="btn btn-primary" id="seq-check">校验序列</button>' +
      '</div>';

    var buildEl = qs(root, '#seq-build');
    var poolEl = qs(root, '#seq-pool');

    function cardHtml(it, idx, inBuild) {
      return '<button type="button" class="seq-card seq-card--' + kind + (inBuild ? ' is-chosen' : '') + '" data-id="' + esc(it.id) + '">' +
        '<span class="seq-card__no">' + (inBuild ? pad2(idx + 1) : '<span class="seq-grip">＋</span>') + '</span>' +
        '<span class="seq-card__main"><b>' + esc(it.main || it.id) + '</b>' +
          '<span class="seq-card__text">' + esc(it.text || '') + '</span>' +
          (it.meta ? '<small>' + esc(it.meta) + '</small>' : '') +
        '</span>' +
      '</button>';
    }
    function pad2(n) { return n < 10 ? '0' + n : '' + n; }

    function render() {
      buildEl.innerHTML = '';
      chosen.forEach(function (id, i) { buildEl.insertAdjacentHTML('beforeend', cardHtml(byId[id], i, true)); });
      for (var i = chosen.length; i < d.items.length; i++) {
        buildEl.insertAdjacentHTML('beforeend', '<span class="seq-slot" aria-hidden="true">' + pad2(i + 1) + '</span>');
      }
      poolEl.innerHTML = '';
      d.items.forEach(function (it) {
        if (chosen.indexOf(it.id) === -1) poolEl.insertAdjacentHTML('beforeend', cardHtml(it, 0, false));
      });
      if (!poolEl.children.length) poolEl.innerHTML = '<p class="seq-pool__empty">所有片段都已放入序列。</p>';
    }

    function validate() {
      if (chosen.length !== d.items.length) {
        api.info('还有 ' + (d.items.length - chosen.length) + ' 张卡片没有放入序列。');
        return;
      }
      if (d.orderMode === 'after') {
        var pos = {};
        chosen.forEach(function (id, i) { pos[id] = i; });
        var bad = null;
        for (var i = 0; i < chosen.length && !bad; i++) {
          var item = byId[chosen[i]];
          (item.after || []).forEach(function (dep) {
            if (!bad && pos[dep] > i) bad = item;
          });
        }
        if (bad) {
          api.reject('依赖冲突：「' + (bad.main || bad.id) + '」排在了它的前置步骤之前。');
          return;
        }
        api.complete();
        return;
      }
      var ok = chosen.every(function (id, i) { return id === d.solution[i]; });
      if (ok) api.complete();
      else api.reject(kind === 'logs' ? '时间线顺序错误：日志无法还原事件链。' : '序列错误：消息无法正确重组。');
    }

    poolEl.addEventListener('click', function (ev) {
      var card = ev.target.closest('.seq-card');
      if (!card) return;
      chosen.push(card.dataset.id);
      render();
    });
    buildEl.addEventListener('click', function (ev) {
      var card = ev.target.closest('.seq-card.is-chosen');
      if (!card) return;
      var id = card.dataset.id;
      chosen = chosen.filter(function (x) { return x !== id; });
      render();
    });
    qs(root, '#seq-clear').addEventListener('click', function () {
      chosen = [];
      render();
    });
    qs(root, '#seq-check').addEventListener('click', validate);

    render();
    return {
      solve: function () {
        chosen = d.solution.slice();
        render();
        validate();
      }
    };
  });

  /* ================================================================== *
   * subnet — CIDR calculator or subnet host picker
   * ================================================================== */
  function ipToInt(ip) {
    return ip.split('.').reduce(function (acc, part) { return ((acc << 8) + Number(part)) >>> 0; }, 0);
  }
  function intToIp(n) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function subnetInfo(ip, cidr) {
    var mask = cidr === 0 ? 0 : (0xFFFFFFFF << (32 - cidr)) >>> 0;
    var ipn = ipToInt(ip), net = (ipn & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
    return {
      network: intToIp(net), broadcast: intToIp(bc), first: intToIp((net + 1) >>> 0),
      last: intToIp((bc - 1) >>> 0), mask: intToIp(mask),
      hosts: cidr >= 31 ? 0 : Math.pow(2, 32 - cidr) - 2, netNum: net, bcNum: bc
    };
  }
  function binaryBits(ip, cidr) {
    var parts = ip.split('.').map(function (p) { return Number(p); });
    var html = '';
    parts.forEach(function (val, oi) {
      html += '<div class="octet"><span class="octet-dec">' + val + '</span><div class="octet-bits">';
      for (var b = 7; b >= 0; b--) {
        var bitIndex = oi * 8 + (7 - b);
        var isNet = bitIndex < cidr;
        html += '<span class="octet-bit ' + (isNet ? 'is-net' : 'is-host') + '">' + ((val >> b) & 1) + '</span>';
      }
      html += '</div></div>';
    });
    return html;
  }
  ZP.subnetInfo = subnetInfo;

  register('subnet', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'subnet');
    var info = subnetInfo(d.ip, d.cidr);

    if (d.mode === 'calc') {
      var askLabels = {
        network: '网络地址', broadcast: '广播地址', hosts: '可用主机数',
        mask: '子网掩码', first: '第一个可用主机', last: '最后一个可用主机'
      };
      root.innerHTML =
        '<div class="subnet-card">' +
          '<div class="subnet-top">' +
            '<div class="subnet-addr"><span class="mini-label">TARGET</span><b>' + esc(d.ip) + '<em>/' + d.cidr + '</em></b></div>' +
            '<div class="subnet-ask"><span class="mini-label">FIND</span><b>' + esc(askLabels[d.ask] || d.ask) + '</b></div>' +
          '</div>' +
          '<div class="mini-label">32-BIT VIEW // <span class="net-key">网络位 ' + d.cidr + '</span> · <span class="host-key">主机位 ' + (32 - d.cidr) + '</span></div>' +
          '<div class="octet-row">' + binaryBits(d.ip, d.cidr) + '</div>' +
          '<div class="subnet-facts">' +
            '<div><span>CIDR</span><b>/' + d.cidr + '</b></div>' +
            '<div><span>块大小</span><b>' + (d.cidr >= 31 ? '—' : Math.pow(2, 32 - d.cidr)) + '</b></div>' +
            '<div><span>子网掩码</span><b>' + esc(info.mask) + '</b></div>' +
            '<div><span>可用主机</span><b>' + info.hosts + '</b></div>' +
          '</div>' +
        '</div>';
      var placeholders = {
        network: '例如 192.168.1.0', broadcast: '例如 192.168.1.255', hosts: '输入数字，例如 254',
        mask: '例如 255.255.255.0', first: '例如 192.168.1.1', last: '例如 192.168.1.254'
      };
      var form = answerForm(api, { placeholder: placeholders[d.ask] || '输入计算结果', caption: '提交计算结果', note: '格式：点分十进制或数字' });
      root.appendChild(form.node);
      return { solve: function () { form.submit(String(info[d.ask])); } };
    }

    // choose mode
    var selected = {};
    root.innerHTML =
      '<div class="subnet-card">' +
        '<div class="subnet-top">' +
          '<div class="subnet-addr"><span class="mini-label">REFERENCE HOST</span><b>' + esc(d.ip) + '<em>/' + d.cidr + '</em></b></div>' +
          '<div class="subnet-ask"><span class="mini-label">MASK</span><b>' + esc(info.mask) + '</b></div>' +
        '</div>' +
        '<div class="octet-row octet-row--small">' + binaryBits(d.ip, d.cidr) + '</div>' +
      '</div>' +
      '<div class="mini-label">CANDIDATE HOSTS // 选出同一子网的可用主机地址</div>' +
      '<div class="cand-grid" id="cand-grid"></div>' +
      '<div class="subnet-actions">' +
        '<span class="cand-count" id="cand-count">已选 0 台</span>' +
        '<button type="button" class="btn btn-ghost" id="cand-clear">清空选择</button>' +
        '<button type="button" class="btn btn-primary" id="cand-check">校验同网段主机</button>' +
      '</div>';

    var candGrid = qs(root, '#cand-grid');
    var candCount = qs(root, '#cand-count');

    function renderCands() {
      candGrid.innerHTML = '';
      d.candidates.forEach(function (ip) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'cand-chip' + (selected[ip] ? ' is-selected' : '');
        b.dataset.ip = ip;
        b.setAttribute('aria-pressed', selected[ip] ? 'true' : 'false');
        b.innerHTML = '<span class="cand-dot" aria-hidden="true"></span><b>' + esc(ip) + '</b>';
        candGrid.appendChild(b);
      });
      candCount.textContent = '已选 ' + Object.keys(selected).filter(function (k) { return selected[k]; }).length + ' 台';
    }
    function validateCands() {
      var picked = Object.keys(selected).filter(function (k) { return selected[k]; }).sort();
      var want = d.solution.slice().sort();
      if (picked.length === want.length && picked.every(function (v, i) { return v === want[i]; })) {
        api.complete();
      } else {
        api.reject('选择不匹配：检查网络地址、广播地址以及块范围边界。');
      }
    }
    candGrid.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.cand-chip');
      if (!btn) return;
      selected[btn.dataset.ip] = !selected[btn.dataset.ip];
      renderCands();
    });
    qs(root, '#cand-clear').addEventListener('click', function () { selected = {}; renderCands(); });
    qs(root, '#cand-check').addEventListener('click', validateCands);
    renderCands();
    return {
      solve: function () {
        selected = {};
        d.solution.forEach(function (ip) { selected[ip] = true; });
        renderCands();
        validateCands();
      }
    };
  });

  /* ================================================================== *
   * graph — route picker on an SVG network
   * ================================================================== */
  register('graph', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'graph');
    var nodesById = {}, adjSet = {};
    d.nodes.forEach(function (n) { nodesById[n.id] = n; adjSet[n.id] = {}; });
    d.edges.forEach(function (e) {
      adjSet[e[0]][e[1]] = e[2] == null ? 1 : Number(e[2]);
      if (!d.directed) adjSet[e[1]][e[0]] = e[2] == null ? 1 : Number(e[2]);
    });
    var showWeights = d.edges.some(function (e) { return Number(e[2] == null ? 1 : e[2]) !== 1; });
    var path = [d.start];
    var edgeUse = {};
    var usedKeys = {}; // rebuild keyed by "a>b"
    var pathCost = 0;

    root.innerHTML =
      '<div class="graph-head">' +
        '<div class="graph-rules" id="graph-rules"></div>' +
        '<button type="button" class="text-btn" id="graph-reset">重置路径</button>' +
      '</div>' +
      '<div class="graph-canvas" id="graph-canvas"></div>' +
      '<div class="path-bar">' +
        '<span class="mini-label">CURRENT ROUTE</span>' +
        '<div class="path-chips" id="path-chips"></div>' +
        '<div class="path-cost" id="path-cost"></div>' +
      '</div>' +
      '<div class="graph-actions"><button type="button" class="btn btn-primary" id="graph-check">校验路径</button></div>';

    var canvas = qs(root, '#graph-canvas');
    var chipsEl = qs(root, '#path-chips');
    var costEl = qs(root, '#path-cost');
    var rulesEl = qs(root, '#graph-rules');

    var ruleBits = [];
    if (d.avoid && d.avoid.length) ruleBits.push('<span class="rule-chip rule-chip--danger">避开 ' + esc(d.avoid.join(', ')) + '</span>');
    if (d.forced && d.forced.length) ruleBits.push('<span class="rule-chip rule-chip--relay">必须经过 ' + esc(d.forced.join(', ')) + '</span>');
    if (d.directed) ruleBits.push('<span class="rule-chip">有向链路</span>');
    if (d.maxHops != null) ruleBits.push('<span class="rule-chip">最多 ' + d.maxHops + ' 跳</span>');
    ruleBits.push('<span class="rule-chip">边权越低越好</span>');
    rulesEl.innerHTML = ruleBits.join('');

    function pathSegmentKey(a, b) { return a + '>' + b; }

    function recalcPath() {
      pathCost = 0;
      usedKeys = {};
      for (var i = 0; i < path.length - 1; i++) {
        var w = adjSet[path[i]] && adjSet[path[i]][path[i + 1]];
        if (w == null) { pathCost = null; return; }
        pathCost += w;
        usedKeys[pathSegmentKey(path[i], path[i + 1])] = true;
      }
    }

    function edgeHtml(e, active) {
      var a = nodesById[e[0]], b = nodesById[e[1]], w = e[2] == null ? 1 : Number(e[2]);
      var cls = 'edge' + (active ? ' edge--active' : '');
      var marker = d.directed ? ' marker-end="url(#' + (active ? 'arrow-active' : 'arrow') + ')"' : '';
      var html = '<line class="' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"' + marker + '></line>';
      if (showWeights) {
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        // nudge labels off the line by a few pixels to keep them readable
        var dx = b.x - a.x, dy = b.y - a.y;
        var nx = -dy, ny = dx, len = Math.sqrt(nx * nx + ny * ny) || 1;
        mx += (nx / len) * 11; my += (ny / len) * 11;
        html += '<text class="edge-weight' + (active ? ' edge-weight--active' : '') + '" x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle">' + w + '</text>';
      }
      return html;
    }

    function renderGraph() {
      recalcPath();
      var usedUndirected = {};
      var activeEdges = [];
      d.edges.forEach(function (e) {
        var forward = usedKeys[pathSegmentKey(e[0], e[1])];
        var backward = usedKeys[pathSegmentKey(e[1], e[0])];
        if (forward || (!d.directed && backward)) activeEdges.push(e);
      });
      var baseEdges = '';
      d.edges.forEach(function (e) {
        var isActive = activeEdges.indexOf(e) !== -1;
        if (isActive) return;
        baseEdges += edgeHtml(e, false);
      });
      var activeHtml = activeEdges.map(function (e) { return edgeHtml(e, true); }).join('');

      var nodesHtml = '';
      d.nodes.forEach(function (n) {
        var isAvoid = (d.avoid || []).indexOf(n.id) !== -1;
        var isForced = (d.forced || []).indexOf(n.id) !== -1;
        var isCurrent = path[path.length - 1] === n.id;
        var inPath = path.indexOf(n.id) !== -1;
        var type = n.type || (isAvoid ? 'danger' : (isForced ? 'relay' : ''));
        if (isAvoid) type = 'danger';
        if (isForced && type !== 'danger') type = 'relay';
        var cls = 'gnode' + (type ? ' gnode--' + type : '') + (inPath ? ' is-in-path' : '') + (isCurrent ? ' is-current' : '');
        var sub = n.sub || '';
        nodesHtml += '<g class="' + cls + '" data-node="' + esc(n.id) + '" tabindex="0" role="button" aria-label="节点 ' + esc(n.id) + ' ' + esc(sub) + '">' +
          '<circle class="gnode__halo" cx="' + n.x + '" cy="' + n.y + '" r="34"></circle>' +
          '<circle class="gnode__body" cx="' + n.x + '" cy="' + n.y + '" r="25"></circle>' +
          '<text class="gnode__label" x="' + n.x + '" y="' + (n.y + 6) + '" text-anchor="middle">' + esc(n.label) + '</text>' +
          '<text class="gnode__sub" x="' + n.x + '" y="' + (n.y + 46) + '" text-anchor="middle">' + esc(sub) + '</text>' +
        '</g>';
      });

      canvas.innerHTML = '<svg viewBox="0 0 640 360" role="group" aria-label="可点击的网络拓扑图" preserveAspectRatio="xMidYMid meet">' +
        '<defs>' +
          '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" class="arrow-head"></path></marker>' +
          '<marker id="arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" class="arrow-head arrow-head--active"></path></marker>' +
        '</defs>' +
        '<g class="edges-base">' + baseEdges + '</g>' +
        '<g class="edges-active">' + activeHtml + '</g>' +
        '<g class="gnodes">' + nodesHtml + '</g>' +
      '</svg>';

      chipsEl.innerHTML = '';
      path.forEach(function (id, i) {
        if (i) chipsEl.insertAdjacentHTML('beforeend', '<span class="path-arrow" aria-hidden="true">→</span>');
        var isAvoid = (d.avoid || []).indexOf(id) !== -1;
        chipsEl.insertAdjacentHTML('beforeend', '<span class="path-chip' + (i === path.length - 1 ? ' is-current' : '') + '">' + esc(id) + '</span>');
      });
      costEl.innerHTML = pathCost == null ? '<span class="mini-label">TOTAL WEIGHT</span><b>—</b>' :
        '<span class="mini-label">TOTAL WEIGHT</span><b>' + pathCost + '</b>';
      canvas.classList.toggle('has-route', path.length > 1);
    }

    function clickNode(id) {
      if (!nodesById[id]) return;
      var last = path[path.length - 1];
      if (id === last) {
        if (path.length > 1) { path.pop(); renderGraph(); }
        else api.info('已经位于起点。');
        return;
      }
      if ((d.avoid || []).indexOf(id) !== -1) {
        api.info(id + ' 是蜜罐节点，路径不能经过它。');
        return;
      }
      if (last === d.target) {
        api.info('已经到达终点，校验路径或重置后再试。');
        return;
      }
      if (!adjSet[last] || adjSet[last][id] == null) {
        api.info('没有从 ' + last + ' 直连 ' + id + ' 的链路，只能点击相邻节点。');
        return;
      }
      path.push(id);
      renderGraph();
    }

    function reset() { path = [d.start]; renderGraph(); }
    function check() {
      if (path[path.length - 1] !== d.target) { api.reject('路径还没有到达目标节点 ' + d.target + '。'); return; }
      if (ZP.graphCheck(d, path)) { api.complete(); return; }
      var best = ZP.graphSolve(d);
      var missing = (d.forced || []).filter(function (f) { return path.indexOf(f) === -1; });
      if (missing.length) api.reject('路径缺少必经节点：' + missing.join(', ') + '。');
      else if (d.maxHops != null && path.length - 1 > d.maxHops) api.reject('路径跳数超过上限 ' + d.maxHops + '。');
      else api.reject('路径合法，但不是最低权重（当前 ' + pathCost + '，更优解是 ' + (best ? best.cost : '?') + '）。');
    }

    canvas.addEventListener('click', function (ev) {
      var node = ev.target.closest ? ev.target.closest('[data-node]') : null;
      if (node) clickNode(node.getAttribute('data-node'));
    });
    canvas.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var node = ev.target.closest ? ev.target.closest('[data-node]') : null;
      if (!node) return;
      ev.preventDefault();
      clickNode(node.getAttribute('data-node'));
    });
    qs(root, '#graph-check').addEventListener('click', check);
    qs(root, '#graph-reset').addEventListener('click', function () { reset(); api.info('路径已重置到起点。'); });

    renderGraph();
    return {
      solve: function () {
        var best = ZP.graphSolve(d);
        path = best ? best.path.slice() : [d.start];
        renderGraph();
        check();
      }
    };
  });

  /* ================================================================== *
   * firewall — first-match rule editor
   * ================================================================== */
  register('firewall', function (container, level, api) {
    var d = level.data;
    var root = makeRoot(container, 'firewall');
    var byId = ZP.fwTable(d.rules);
    var order = d.initOrder.slice();
    var actions = {};
    function resetState() {
      order = d.initOrder.slice();
      actions = {};
      d.rules.forEach(function (r) {
        actions[r.id] = r.locked ? r.action : ((d.initActions && d.initActions[r.id]) || r.action);
      });
    }
    resetState();

    root.innerHTML =
      '<div class="fw-layout">' +
        '<div class="fw-panel">' +
          '<div class="fw-panel-head"><span class="mini-label">RULES // TOP-DOWN · FIRST MATCH WINS</span><span class="fw-default">DEFAULT DENY</span></div>' +
          '<div class="fw-rules" id="fw-rules"></div>' +
          '<div class="fw-actions">' +
            '<button type="button" class="btn btn-ghost" id="fw-reset">重置策略</button>' +
            '<button type="button" class="btn btn-primary" id="fw-deploy">部署策略</button>' +
          '</div>' +
        '</div>' +
        '<div class="fw-panel fw-panel--packets">' +
          '<div class="fw-panel-head"><span class="mini-label">LIVE PACKET TEST</span><span class="fw-summary" id="fw-summary"></span></div>' +
          '<div class="fw-packets" id="fw-packets"></div>' +
        '</div>' +
      '</div>';

    var rulesEl = qs(root, '#fw-rules');
    var packetsEl = qs(root, '#fw-packets');
    var summaryEl = qs(root, '#fw-summary');

    function renderFirewall() {
      var results = ZP.fwResults(d, order, actions);
      rulesEl.innerHTML = '';
      order.forEach(function (id, idx) {
        var rule = byId[id];
        var locked = !!rule.locked;
        var act = actions[id];
        var row = el('<div class="fw-rule' + (locked ? ' is-locked' : '') + '" data-rule="' + esc(id) + '">' +
          '<span class="fw-index">' + String(idx + 1).padStart(2, '0') + '</span>' +
          '<button type="button" class="fw-action fw-action--' + act + '" data-action="' + esc(id) + '"' + (locked ? ' disabled aria-disabled="true"' : '') + '>' +
            (locked ? '🔒 ' : '') + act.toUpperCase() + '</button>' +
          '<div class="fw-rule-body"><b>' + esc(id.toUpperCase()) + (locked ? ' · LOCKED' : '') + '</b><code>' + esc(ZP.fwDescribe(rule)) + '</code></div>' +
          '<div class="fw-moves">' +
            '<button type="button" class="fw-move" data-move="up" data-id="' + esc(id) + '" aria-label="' + ZP.pick('上移 ' + esc(id), 'Move up ' + esc(id)) + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
            '<button type="button" class="fw-move" data-move="down" data-id="' + esc(id) + '" aria-label="' + ZP.pick('下移 ' + esc(id), 'Move down ' + esc(id)) + '"' + (idx === order.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '</div>' +
        '</div>');
        rulesEl.appendChild(row);
      });

      packetsEl.innerHTML = '';
      d.packets.forEach(function (p, i) {
        var res = results[i];
        packetsEl.insertAdjacentHTML('beforeend',
          '<div class="fw-packet ' + (res.pass ? 'is-pass' : 'is-fail') + '">' +
            '<div class="fw-packet__label"><b>' + esc(p.label || ('PACKET ' + (i + 1))) + '</b><code>' + esc(p.src) + ' → ' + esc(String(p.proto).toUpperCase()) + ':' + p.port + '</code></div>' +
            '<span class="fw-badge fw-badge--' + p.expect + '">期望 ' + p.expect.toUpperCase() + '</span>' +
            '<span class="fw-badge fw-badge--' + res.actual + '">实际 ' + res.actual.toUpperCase() + '</span>' +
            '<span class="fw-packet__mark" aria-hidden="true">' + (res.pass ? '✓' : '✕') + '</span>' +
          '</div>');
      });

      var passCount = results.filter(function (r) { return r.pass; }).length;
      var allPass = passCount === results.length;
      summaryEl.textContent = allPass ? 'ALL ' + results.length + ' PACKETS PASS' : passCount + ' / ' + results.length + ' PASS';
      summaryEl.className = 'fw-summary' + (allPass ? ' is-ok' : ' is-bad');
      root.classList.toggle('is-all-pass', allPass);
    }

    rulesEl.addEventListener('click', function (ev) {
      var actionBtn = ev.target.closest('[data-action]');
      if (actionBtn) {
        var id = actionBtn.dataset.action;
        if (byId[id].locked) return;
        actions[id] = actions[id] === 'allow' ? 'deny' : 'allow';
        renderFirewall();
        return;
      }
      var moveBtn = ev.target.closest('[data-move]');
      if (moveBtn) {
        var rid = moveBtn.dataset.id;
        var idx = order.indexOf(rid);
        var to = moveBtn.dataset.move === 'up' ? idx - 1 : idx + 1;
        if (to < 0 || to >= order.length) return;
        order.splice(idx, 1);
        order.splice(to, 0, rid);
        renderFirewall();
      }
    });
    qs(root, '#fw-reset').addEventListener('click', function () {
      resetState();
      renderFirewall();
      api.info('防火墙策略已恢复为初始状态。');
    });
    qs(root, '#fw-deploy').addEventListener('click', function () {
      if (ZP.fwPasses(d, order, actions)) api.complete();
      else api.reject('策略部署失败：仍有数据包没有按预期处理，检查规则顺序与动作。');
    });

    renderFirewall();
    return {
      solve: function () {
        var sol = ZP.solveFirewall(d);
        order = sol.order.slice();
        actions = {};
        Object.keys(sol.actions).forEach(function (k) { actions[k] = sol.actions[k]; });
        renderFirewall();
        api.complete();
      }
    };
  });

})(typeof window !== 'undefined' ? window : globalThis);
