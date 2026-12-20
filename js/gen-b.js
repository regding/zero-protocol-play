/* ZERO PROTOCOL · generated level functions B: network, protocols, firewall, graph, sequence, shell, source */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var G = ZP.GEN = ZP.GEN || {};
  var pick = G.pick, sh = G.shuffle, gi = G.int;

  function L(title, en, brief, task, hints, data, answer, knowledge, accept) {
    var res = { title: G.title(title), en: en, brief: brief, task: task, hints: hints, data: data, answer: answer, knowledge: knowledge };
    if (accept) res.accept = accept;
    return res;
  }

  /* ================================================================== *
   * ports: scan scenarios + generated port knocking
   * ================================================================== */
  var SCAN_SCENARIOS = [
    { answer: 8080, accept: ['TOMCAT'], probes: 8, title: '明文后台', clue: '一个挂载在 `/manager/html` 的 Tomcat 管理后台，且只提供明文 HTTP。',
      ports: [[21, true, 'FTP', 'vsftpd 3.0.5 · anonymous disabled'], [22, true, 'SSH', 'OpenSSH 9.3 · password auth'], [25, false], [80, true, 'HTTP', 'nginx 1.24 · Welcome to nginx'], [443, true, 'HTTPS', 'nginx 1.24 · TLS 1.3 only'], [3306, true, 'MySQL', 'MySQL 8.0.36 · auth required'], [3389, false], [5432, false], [6379, false], [8080, true, 'HTTP-ALT', 'Apache-Coyote/1.1 · Tomcat Manager (/manager/html) · plain HTTP'], [8443, true, 'HTTPS-ALT', 'Jetty · TLS 1.3 only'], [9000, false]] },
    { answer: 6379, accept: ['REDIS'], probes: 9, title: '未上锁的缓存', clue: '一个无需认证即可读写数据的 Redis 内存缓存服务。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3 · publickey only'], [25, false], [3306, true, 'MySQL', 'MySQL 8.0.36 · auth required'], [5432, false], [6379, true, 'Redis', 'Redis 7.0.11 · NO AUTH REQUIRED'], [8080, true, 'Tomcat', 'Apache Tomcat · login required'], [8443, false], [9000, true, 'Portainer', 'Portainer CE · admin login required'], [9001, false], [11211, false], [27017, true, 'MongoDB', 'MongoDB 6.0 · bound to 127.0.0.1 only']] },
    { answer: 9001, accept: ['SUPERVISOR'], probes: 7, title: '九千端口段', clue: '一个未授权即可调用的 Supervisor XML-RPC 进程管理面板（端口段 9000–9010）。',
      ports: [[9000, false], [9001, true, 'Supervisor', 'Supervisor 4.2 · XML-RPC /RPC2 · no auth'], [9002, false], [9003, true, 'Node Exporter', 'node_exporter 1.8 · read-only metrics'], [9004, false], [9005, true, 'Debug Console', 'Custom debug console · admin token required'], [9006, false], [9007, false], [9008, true, 'Portainer', 'Portainer CE · login required'], [9009, false], [9010, false]] },
    { answer: 9200, accept: ['ELASTICSEARCH'], probes: 9, title: '开放的集群', clue: '一个未启用认证的 Elasticsearch REST API（默认 HTTP 端口）。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [80, true, 'HTTP', 'nginx · redirect to HTTPS'], [443, true, 'HTTPS', 'nginx · static site'], [5601, true, 'Kibana', 'Kibana 8.11 · login required'], [6379, false], [8080, false], [9200, true, 'Elasticsearch', 'Elasticsearch 8.11 · cluster health: yellow · no auth'], [9300, true, 'ES Transport', 'Elasticsearch transport port · auth required'], [5432, false], [27017, false], [9000, false]] },
    { answer: 2375, accept: ['DOCKER'], probes: 8, title: '裸奔的容器引擎', clue: '一个通过明文 HTTP 暴露、且未启用 TLS 客户端认证的 Docker Engine API。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [80, false], [443, false], [2375, true, 'Docker API', 'Docker Engine API 24.0 · unauthenticated · plain HTTP'], [2376, true, 'Docker TLS', 'Docker Engine API · TLS client cert required'], [3306, false], [8080, true, 'HTTP', 'Internal status page · basic auth'], [9000, false], [5000, false], [10250, false], [6443, false]] },
    { answer: 11211, accept: ['MEMCACHED'], probes: 8, title: '内存里的回声', clue: '一个无需 SASL 认证的 Memcached 服务。',
      ports: [[21, false], [22, true, 'SSH', 'OpenSSH 9.3'], [80, true, 'HTTP', 'nginx 1.24'], [443, true, 'HTTPS', 'nginx 1.24'], [11211, true, 'Memcached', 'memcached 1.6.24 · no SASL auth'], [6379, true, 'Redis', 'Redis 7.0.11 · requirepass enabled'], [27017, true, 'MongoDB', 'MongoDB 6.0 · SCRAM auth required'], [8080, false], [9200, false], [3306, false], [5432, false]] },
    { answer: 873, accept: ['RSYNC'], probes: 8, title: '匿名同步', clue: '一个允许匿名读取 `backups` 模块的 rsync 守护进程（使用 rsync 默认端口）。',
      ports: [[21, true, 'FTP', 'vsftpd 3.0.5 · anonymous disabled'], [22, true, 'SSH', 'OpenSSH 9.3'], [80, true, 'HTTP', 'nginx 1.24'], [443, false], [873, true, 'rsync', 'rsync 3.2.7 · module: backups · no auth'], [2049, false], [3306, false], [8080, false], [5000, false], [9000, false], [11211, false]] },
    { answer: 9229, accept: ['NODE INSPECTOR', 'INSPECTOR'], probes: 8, title: '调试器的后门', clue: '一个监听在 9229 端口、未启用认证的 Node.js Inspector 调试端口（Chrome DevTools Protocol）。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [80, true, 'HTTP', 'nginx 1.24 · reverse proxy'], [443, true, 'HTTPS', 'nginx 1.24'], [3000, true, 'Node App', 'Express 4.19 · app port'], [9229, true, 'Node Inspector', 'Node.js Inspector 20.11 · WebSocket (no auth)'], [9230, false], [27017, false], [6379, false], [8080, false], [9000, false], [9200, false]] },
    { answer: 2525, accept: ['SMTP'], probes: 8, title: '开放中继', clue: '一个配置为 OPEN RELAY、允许任意来源转发邮件的 SMTP 服务（监听非标准端口 2525）。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [25, false], [110, true, 'POP3', 'Dovecot · auth required'], [143, true, 'IMAP', 'Dovecot · auth required'], [465, false], [587, true, 'SMTP Submission', 'Postfix 3.7 · AUTH required'], [993, true, 'IMAPS', 'Dovecot · TLS'], [2525, true, 'SMTP-ALT', 'Postfix 3.7 · OPEN RELAY · no auth'], [8080, false], [9000, false]] },
    { answer: 445, accept: ['SMB', 'SAMBA'], probes: 8, title: '空会话共享', clue: '一个允许 guest 空会话读取共享目录的 Samba 服务（SMB 默认端口 445）。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [80, false], [139, true, 'NetBIOS', 'Samba 4.17 · session setup required'], [443, true, 'HTTPS', 'nginx 1.24'], [445, true, 'SMB', 'Samba 4.17 · guest share readable · null session allowed'], [3389, false], [5985, false], [8080, false], [9000, false], [3306, false], [5432, false]] },
    { answer: 10250, accept: ['KUBELET'], probes: 8, title: '匿名 kubelet', clue: '一个开启了 anonymous-auth 的 kubelet 安全端口（HTTPS，默认 10250）。',
      ports: [[22, true, 'SSH', 'OpenSSH 9.3'], [80, true, 'HTTP', 'Ingress nginx'], [443, true, 'HTTPS', 'Ingress nginx · TLS'], [2379, true, 'etcd', 'etcd 3.5 · client cert required'], [2380, false], [6443, true, 'kube-apiserver', 'Kubernetes API · anonymous disabled'], [8080, false], [9000, false], [10250, true, 'kubelet', 'kubelet 1.29 · anonymous-auth=true · /pods readable'], [10255, true, 'kubelet read-only', 'read-only port · /healthz only'], [10257, false], [10259, false]] }
  ];
  function portObjects(arr) {
    return arr.map(function (p) { return p[1] ? { port: p[0], open: true, service: p[2], banner: p[3] } : { port: p[0], open: false }; });
  }
  G.ports = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    if (seq % 3 === 2) {
      // generated port knocking
      var chosen = [];
      while (chosen.length < 3) { var p = gi(rng, 7001, 7999); if (chosen.indexOf(p) === -1) chosen.push(p); }
      var times = [gi(rng, 4, 9), gi(rng, 2, 20), gi(rng, 21, 39)].sort(function (a, b) { return a - b; });
      // make the 3 times distinct and increasing
      var baseHour = '06:12:';
      var secs = [gi(rng, 4, 12), 0, 0]; secs[1] = secs[0] + gi(rng, 3, 9); secs[2] = secs[1] + gi(rng, 3, 9);
      var logs = chosen.map(function (pt, i) { return { pt: pt, time: baseHour + G.pad(secs[i], 2), i: i }; });
      var logList = sh(rng, logs).map(function (x) { return '[06:12:' + G.pad(secs[x.i], 2) + '] SYN → ' + x.pt + '  (RST)'; });
      logList.push('[06:12:' + G.pad(secs[2] + 4, 2) + '] connection closed by remote host');
      var portList = [{ port: 22, label: 'SSH' }, { port: 80, label: 'HTTP' }, { port: 443, label: 'HTTPS' }, { port: 3306, label: 'MYSQL' }, { port: 6379, label: 'REDIS' }, { port: 8080, label: 'TOMCAT' }, { port: 8443, label: 'JETTY' }, { port: 9000, label: 'PORTAINER' }];
      chosen.forEach(function (pt, i) { portList.push({ port: pt, label: 'KNOCK-' + (i + 1) }); });
      var dataK = { mode: 'knock', sequence: chosen, log: logList, ports: sh(rng, portList) };
      var timeOrder = logs.slice().sort(function (a, b) { return a.i - b.i; });
      return L(pick(rng, ['端口敲门', '三次无声的敲击', '隐藏握手', '门后的 SSH']) + ' · ' + chosen.join('/'), 'PORT KNOCKING',
        'SSH 端口对外关闭，只有按日志时间顺序依次敲击三个端口，防火墙才会临时放行 22 端口。日志中的时间被故意打乱了。',
        '按日志发生时间从早到晚，依次点击三个被敲击的目标端口。顺序正确后 SSH 会开放。',
        ['先按 `06:12:秒` 把三条 SYN 记录从早到晚排序，不要按它们在屏幕上的顺序。', '日志时间顺序是 ' + timeOrder.map(function (x) { return '06:12:' + G.pad(secs[x.i], 2) + ' → ' + x.pt; }).join('，') + '。', '依次点击 ' + chosen.join('、') + '。'],
        dataK, '22',
        '端口敲门（Port Knocking）通过按秘密序列访问关闭端口来临时放行服务。本题顺序为 ' + chosen.join(' → ') + '；它提高隐蔽性，但序列可能被嗅探重放，不能替代强认证。');
    }
    var idx = seq - Math.floor((seq + 2) / 3); // compact index over scan levels
    var sc = SCAN_SCENARIOS[idx % SCAN_SCENARIOS.length];
    var data = { mode: 'scan', probes: Math.max(6, sc.probes - (idx >= SCAN_SCENARIOS.length ? 1 : 0)), ports: portObjects(sc.ports) };
    var target = sc.ports.find(function (p) { return p[0] === sc.answer; });
    return L(pick(rng, ['端口猎人', '开放的门', '服务指纹', '扫描回声', '暴露面']) + ' · ' + sc.title, 'PORT SCANNER',
      '目标主机开放了多个端口。情报指出：' + sc.clue + '端口很多，探针有限，先扫最可能的候选并仔细阅读 Banner。',
      '使用有限的探针扫描端口，找出符合线索的服务端口（或服务名）并提交。',
      ['优先扫描与服务类型匹配的常见端口，不要按顺序从 1 扫到 65535。', '重点检查端口 ' + sc.answer + ' 附近以及常见替代端口；Banner 会明确写出服务与认证状态。', '目标是端口 ' + sc.answer + '（' + target[2] + '）。'],
      data, String(sc.answer),
      '端口扫描通过 TCP/UDP 响应判断服务是否开放，再读取 Banner 识别软件与版本。本题识别出 ' + sc.answer + '/' + target[2] + '：' + target[3] + '。真实网络中，不必要的服务和默认无认证配置会直接扩大攻击面。', sc.accept);
  };

  /* ================================================================== *
   * dns chain
   * ================================================================== */
  G.dns = function (ctx) {
    var rng = ctx.rng;
    var zone = pick(rng, ['zero.lab', 'ghost.net', 'corp.test', 'vault.io', 'darkops.dev', 'nexus.internal']);
    var labels = ['www', 'api', 'edge', 'auth', 'cdn', 'vault', 'ghost', 'portal', 'static', 'mail', 'relay', 'cache', 'admin', 'intake'];
    var used = {};
    function freshName(forceZone) {
      for (var t = 0; t < 60; t++) {
        var n = pick(rng, labels) + (G.chance(rng, 0.45) ? G.int(rng, 2, 99) : '') + '.' + (forceZone || zone);
        if (!used[n]) { used[n] = true; return n; }
      }
      var n2 = 'n' + G.int(rng, 100, 999) + '.' + zone; used[n2] = true; return n2;
    }
    var start = freshName(zone);
    var cur = start;
    var hops = ctx.seq < 6 ? 2 : ctx.seq < 18 ? 3 : 4;
    if (G.chance(rng, 0.3)) hops += 1;
    var chain = [];
    for (var i = 0; i < hops; i++) {
      var nxt = freshName(i === hops - 1 && G.chance(rng, 0.5) ? pick(rng, ['edge.cdn', 'cloud-zone.net', 'relay.ghost']) : zone);
      chain.push({ name: cur, type: 'CNAME', value: nxt, ttl: pick(rng, [60, 120, 300, 600]) });
      cur = nxt;
    }
    var finalIp = G.ip(rng, [10, gi(rng, 0, 30), gi(rng, 0, 30), gi(rng, 1, 250)]);
    var finalRec = { name: cur, type: 'A', value: finalIp, ttl: pick(rng, [30, 60, 120, 300]) };
    chain.push(finalRec);
    var decoys = [];
    var dCount = 4 + (ctx.seq % 3);
    for (var d = 0; d < dCount; d++) {
      var dn = freshName(zone);
      if (d % 2 === 0) decoys.push({ name: dn, type: 'A', value: G.ip(rng, [10, gi(rng, 0, 30), gi(rng, 0, 30), gi(rng, 1, 250)]), ttl: 300 });
      else { var targetName = freshName(zone); decoys.push({ name: dn, type: 'CNAME', value: targetName, ttl: 300 }); decoys.push({ name: targetName, type: 'A', value: G.ip(rng, [10, gi(rng, 0, 30), gi(rng, 0, 30), gi(rng, 1, 250)]), ttl: 300 }); }
    }
    var all = sh(rng, chain.concat(decoys));
    all.forEach(function (r, i) { r.id = 'r' + (i + 1); });
    var solution = chain.map(function (c) { return all.find(function (r) { return r.name === c.name && r.type === c.type && r.value === c.value; }).id; });
    var data = { start: start, records: all, solution: solution };
    var names = [start].concat(chain.slice(0, hops).map(function (c) { return c.value; }));
    return L(pick(rng, ['域名追踪', 'CNAME 的长廊', '递归的尽头', '解析链']) + ' · ' + start, 'DNS RESOLVER',
      '你要解析 `' + start + '` 的 A 记录。权威服务器里混着许多无关记录：必须先沿着名称匹配的 CNAME 一路追踪，直到终点名称的 A 记录。',
      '从起始名称开始，依次点击解析链上的下一条记录（CNAME…→ A），直到得到最终 IP。',
      ['当前名称是 `' + start + '`：先找 `name` 完全等于它、类型为 CNAME 的记录；把它的 value 作为下一个查询名。', '每点对一条 CNAME，当前查询名就会更新为它的目标；不要点其他名称的 A 记录。', '解析链为：' + names.join(' → ') + '，最终 A 记录的值是 ' + finalIp + '。'],
      data, finalIp,
      'DNS 中 CNAME 把别名指向另一个名称，解析器需要递归追踪直到 A/AAAA 记录。本题链长 ' + chain.length + ' 条记录，最终 `' + cur + '` → ' + finalIp + '。CNAME 链过长会增加延迟，也可能被劫持。');
  };

  /* ================================================================== *
   * LPM route
   * ================================================================== */
  G.route = function (ctx) {
    var rng = ctx.rng;
    var ifaces = sh(rng, ['eth0', 'eth1', 'eth2', 'gre0', 'wg0', 'tun0']).slice(0, 5);
    var a = gi(rng, 10, 190); if (a === 127) a = 10;
    var b = gi(rng, 1, 200), c = gi(rng, 1, 200), d = gi(rng, 1, 13) * 16;
    var h1 = gi(rng, 1, 14), h2 = gi(rng, 1, 14); if (h2 === h1) h2 = (h2 % 14) + 1;
    var other = (a + 37) % 180 + 10; if (other === a || other === 127) other = a === 10 ? 11 : 10;
    var table = [
      { cidr: a + '.0.0.0/8', iface: ifaces[0], metric: gi(rng, 1, 20) },
      { cidr: a + '.' + b + '.0.0/16', iface: ifaces[1], metric: gi(rng, 1, 20) },
      { cidr: a + '.' + b + '.' + c + '.0/24', iface: ifaces[2], metric: gi(rng, 1, 20) },
      { cidr: a + '.' + b + '.' + c + '.' + d + '/28', iface: ifaces[3], metric: gi(rng, 1, 20) },
      { cidr: a + '.' + b + '.' + c + '.' + (d + h1) + '/32', iface: ifaces[4], metric: gi(rng, 1, 20) },
      { cidr: '0.0.0.0/0', iface: ifaces[0], metric: 100 },
      { cidr: other + '.0.0.0/8', iface: pick(rng, ifaces), metric: gi(rng, 1, 20) },
      { cidr: a + '.' + b + '.' + ((c + 1) % 256) + '.0/24', iface: pick(rng, ifaces), metric: gi(rng, 1, 20) }
    ];
    // dedupe just in case (c+1 wrap)
    var seenCidr = {}, cleanTable = [];
    table.forEach(function (r) { if (!seenCidr[r.cidr]) { seenCidr[r.cidr] = true; cleanTable.push(r); } });
    table = sh(rng, cleanTable);
    var c3Outside = d > 16 ? d - 1 : d + 16 + gi(rng, 1, 10);
    var qs = [
      { ip: a + '.' + b + '.' + c + '.' + (d + h1) },
      { ip: a + '.' + b + '.' + c + '.' + (d + h2) },
      { ip: a + '.' + b + '.' + c + '.' + c3Outside },
      { ip: a + '.' + b + '.' + ((c + 2) % 256) + '.' + gi(rng, 1, 250) },
      { ip: a + '.' + ((b + 1) % 251 + (b === 250 ? -1 : 0)) + '.' + gi(rng, 0, 250) + '.' + gi(rng, 1, 250) },
      { ip: other + '.' + gi(rng, 0, 250) + '.' + gi(rng, 0, 250) + '.' + gi(rng, 1, 250) }
    ];
    var count = ctx.seq < 6 ? 3 : ctx.seq < 16 ? 4 : 5;
    var chosen = qs.slice(0, count);
    // move the first query to a random position so the exercise is not always deep→shallow
    if (ctx.seq % 2 === 1) chosen = sh(rng, chosen);
    var queries = chosen.map(function (q) {
      var m = ZP.longestPrefixMatch(table, q.ip);
      return { ip: q.ip, iface: m.iface, cidr: m.cidr, metric: m.metric == null ? 0 : m.metric };
    });
    var data = { table: table, queries: queries };
    return L(pick(rng, ['最长前缀优先', '路由表的抉择', '下一跳', 'LPM 路由']) + ' · ' + queries[0].ip, 'LPM ROUTER',
      '路由器收到数据包后，会在路由表中找出所有匹配目的 IP 的条目，并选择前缀最长的那一条；前缀长度相同才比较 Metric。若都不匹配，则使用默认路由 0.0.0.0/0。',
      '为每个目的 IP 选择最长前缀匹配对应的出接口。全部转发正确即可通过。',
      ['先把目的 IP 与每条路由的掩码相与，判断是否匹配；在所有匹配项中选 `/` 后面数字最大的。', '注意 `/32` 主机路由、`/28` 与 `/24` 的包含关系；默认路由 `0.0.0.0/0` 匹配所有地址，但前缀最短。', '逐个查询：' + queries.map(function (q, i) { return '第 ' + (i + 1) + ' 个 ' + q.ip + ' → ' + q.iface + '（' + q.cidr + '）'; }).join('；') + '。'],
      data, queries[0].iface,
      '最长前缀匹配（LPM）是 IP 转发的核心：更具体的路由总是优先于更宽泛的路由，无论它在表中排第几。本题共 ' + queries.length + ' 个目的地址，例如 ' + queries[0].ip + ' 命中 ' + queries[0].cidr + ' → ' + queries[0].iface + '。');
  };

  /* ================================================================== *
   * subnet
   * ================================================================== */
  function subnetCalc(ip, cidr) {
    var info = ZP.parseCidr(ip + '/' + cidr);
    var bc = (info.netNum | (~info.maskNum >>> 0)) >>> 0;
    return {
      network: ZP.intToIp(info.netNum), broadcast: ZP.intToIp(bc),
      first: cidr >= 31 ? ZP.intToIp(info.netNum) : ZP.intToIp((info.netNum + 1) >>> 0),
      last: cidr >= 31 ? ZP.intToIp(bc) : ZP.intToIp((bc - 1) >>> 0),
      hosts: cidr >= 31 ? 0 : Math.pow(2, 32 - cidr) - 2,
      mask: ZP.intToIp(info.maskNum), netNum: info.netNum, bcNum: bc
    };
  }
  G.subnet = function (ctx) {
    var rng = ctx.rng, mode = ctx.seq % 2 === 0 ? 'calc' : 'choose';
    var cidrsPool = ctx.chapter <= 6 ? [24, 25, 26, 27, 28] : [8, 12, 16, 20, 22, 24, 25, 26, 27, 28, 29, 30];
    var cidr = pick(rng, cidrsPool);
    var ip = G.ip(rng);
    var info = subnetCalc(ip, cidr);
    if (mode === 'calc') {
      var asks = ['network', 'broadcast', 'hosts', 'first', 'last', 'mask'];
      var ask = pick(rng, asks);
      var askLabel = { network: '网络地址', broadcast: '广播地址', hosts: '可用主机数', first: '第一个可用主机地址', last: '最后一个可用主机地址', mask: '子网掩码' }[ask];
      var answer = String(info[ask]);
      var taskMap = {
        network: '计算 `' + ip + '/' + cidr + '` 的网络地址并提交。', broadcast: '计算 `' + ip + '/' + cidr + '` 的广播地址并提交。',
        hosts: '计算 `' + ip + '/' + cidr + '` 可分配给主机的地址数量并提交。', first: '计算 `' + ip + '/' + cidr + '` 中第一个可用主机地址并提交。',
        last: '计算 `' + ip + '/' + cidr + '` 中最后一个可用主机地址并提交。', mask: '写出 `/' + cidr + '` 对应的点分十进制子网掩码并提交。'
      };
      var hintMap = {
        network: ['把 IP 与掩码都写成 32 位二进制，主机位全部清零就是网络地址。', '`/' + cidr + '` 表示前 ' + cidr + ' 位是网络位，后 ' + (32 - cidr) + ' 位是主机位。', '网络地址是 ' + info.network + '。'],
        broadcast: ['广播地址的主机位全部置 1；网络地址与广播地址之间是可用主机范围。', '`/' + cidr + '` 的块大小是 ' + (cidr >= 31 ? '—' : Math.pow(2, 32 - cidr)) + '，先找到 IP 所在块的起点。', '广播地址是 ' + info.broadcast + '。'],
        hosts: ['可用主机数 = 2^(32 − 前缀长度) − 2（去掉网络地址与广播地址）。', '主机位共有 ' + (32 - cidr) + ' 位，所以地址总数是 2^' + (32 - cidr) + '。', '可用主机数为 ' + info.hosts + '。'],
        first: ['第一个可用主机 = 网络地址 + 1；最后一个 = 广播地址 − 1。', '先求网络地址，再把最后一位加 1。', '第一个可用主机是 ' + info.first + '。'],
        last: ['最后一个可用主机 = 广播地址 − 1。', '先求广播地址，再把最后一位减 1。', '最后一个可用主机是 ' + info.last + '。'],
        mask: ['`/' + cidr + '` 表示掩码前 ' + cidr + ' 位为 1、其余为 0。', '每 8 位一组写成十进制，例如 /26 = 255.255.255.192。', '子网掩码是 ' + info.mask + '。']
      };
      var data = { mode: 'calc', ip: ip, cidr: cidr, ask: ask };
      return L(pick(rng, ['切分网段', '掩码边界', '子网计算', '地址的骨架']) + ' · ' + askLabel, 'SUBNET CALCULATOR',
        'CIDR 前缀把 IPv4 地址分成网络位与主机位。网络地址、广播地址、掩码与可用主机数之间有固定的换算关系。',
        '根据 IP `' + ip + '/' + cidr + '` 完成计算并提交：' + taskMap[ask], hintMap[ask], data, answer,
        '`/' + cidr + '` 的块大小是 ' + (cidr >= 31 ? 0 : Math.pow(2, 32 - cidr)) + '，掩码 ' + info.mask + '；' + ip + ' 的网络地址是 ' + info.network + '、广播地址是 ' + info.broadcast + '、可用主机数 ' + info.hosts + '。');
    }
    var pool = ctx.chapter <= 6 ? [26, 27, 28, 29] : [20, 22, 24, 26, 27, 28, 29];
    cidr = pick(rng, pool);
    ip = G.ip(rng);
    info = subnetCalc(ip, cidr);
    var total = info.bcNum - info.netNum - 1;
    var candidates = [], solution = [];
    var wantYes = Math.min(total, gi(rng, 2, Math.min(3, Math.max(2, total))));
    var guard = 0;
    while (solution.length < wantYes && guard++ < 100) {
      var off;
      if (total > 60) off = solution.length === 0 ? 1 : (solution.length === 1 ? total : gi(rng, 1, total));
      else off = gi(rng, 1, total);
      if (off < 1 || off > total) continue;
      var sIp = ZP.intToIp(info.netNum + off);
      if (candidates.indexOf(sIp) === -1) { candidates.push(sIp); solution.push(sIp); }
    }
    var noPool = [ZP.intToIp(info.netNum), ZP.intToIp(info.bcNum)];
    if (info.netNum > 0) noPool.push(ZP.intToIp(info.netNum - 1));
    if (info.bcNum < 4294967295) noPool.push(ZP.intToIp(info.bcNum + 1));
    // add a few numeric neighbours outside the range
    var extraNo = [info.bcNum + 2, info.bcNum + 3, info.netNum - 2].filter(function (n) { return n >= 0 && n <= 4294967295; }).map(ZP.intToIp);
    noPool = noPool.concat(extraNo);
    noPool = noPool.filter(function (v, i, a) { return a.indexOf(v) === i && solution.indexOf(v) === -1; });
    var pickNo = sh(rng, noPool).slice(0, Math.max(2, 7 - solution.length));
    var allCands = sh(rng, solution.concat(pickNo));
    var dataC = { mode: 'choose', ip: ip, cidr: cidr, candidates: allCands, solution: solution.slice() };
    return L(pick(rng, ['同网段清点', '主机在哪里', '子网成员', '边界识别']) + ' · ' + ip + '/' + cidr, 'SAME SUBNET HOSTS',
      '不是所有“看起来像”的 IP 都在同一个子网里。网络地址与广播地址不能分配给主机，而块内看似特殊的 `.0` 或 `.255` 可能只是合法主机。',
      '从候选中选出所有属于 `' + ip + '/' + cidr + '` 且可作为主机地址的 IP，然后校验。',
      ['先求网络地址与广播地址，可用主机范围是 (网络地址, 广播地址) 开区间。', '`/' + cidr + '` 的块大小是 ' + (cidr >= 31 ? 0 : Math.pow(2, 32 - cidr)) + '；掩码 ' + info.mask + '。', '正确的主机地址：' + solution.join('、') + '。'],
      dataC, solution[0],
      '`/' + cidr + '` 子网范围为 ' + info.network + ' – ' + info.broadcast + '，可用主机 ' + info.first + ' – ' + info.last + '（共 ' + info.hosts + ' 个）。判断同子网必须比较网络位，而不是字符串前缀。');
  };

  /* ================================================================== *
   * graph route
   * ================================================================== */
  function makeGraph(rng, count, type, chapter) {
    var xCols = [158, 288, 415, 510], yRows = [75, 190, 305];
    var cols = [[], [], [], []];
    var total = 0;
    while (total < count) {
      var ci = gi(rng, 0, 3);
      if (cols[ci].length < 3) { cols[ci].push(total); total++; }
    }
    // ensure first and last columns are not empty for good flow
    if (!cols[0].length) { var donor = cols.findIndex(function (c) { return c.length > 1; }); if (donor >= 0) { cols[0].push(cols[donor].pop()); } }
    if (!cols[3].length) { var donor2 = [2, 1, 0].find(function (i) { return cols[i].length > 1; }); if (donor2 != null) { cols[3].push(cols[donor2].pop()); } }
    var letters = 'ABCDEFGH';
    var nodeById = {}, nodes = [], idx = 0;
    var subs = ['镜像站', '日志库', '跳板机', '缓存', '代理', '队列', '中继', '审计', '交换', '网关', '探针', '沙箱'];
    var subPool = sh(rng, subs);
    nodes.push({ id: 'S', label: 'S', sub: '入口', x: 46, y: 190, type: 'start', col: -1 });
    var inter = [];
    cols.forEach(function (col, ci) {
      var ys = sh(rng, yRows);
      col.forEach(function (_, k) {
        var id = letters[idx++];
        var n = { id: id, label: id, sub: subPool[(idx - 1) % subPool.length], x: xCols[ci] + gi(rng, -6, 6), y: ys[k] + gi(rng, -5, 5), col: ci };
        inter.push(n); nodes.push(n); nodeById[id] = n;
      });
    });
    nodes.push({ id: 'T', label: 'T', sub: '核心', x: 588, y: 190, type: 'target', col: 4 });
    nodeById.S = nodes[0]; nodeById.T = nodes[nodes.length - 1];
    var edgeMap = {};
    function addEdge(a, b, w) {
      if (a === b) return;
      var key = a + '>' + b;
      if (edgeMap[key]) return;
      edgeMap[key] = true;
      edges.push([a, b, w == null ? null : w]);
    }
    var edges = [];
    var stageNodes = [[nodeById.S]].concat(cols.map(function (col) { return inter.filter(function (n) { return n.col === cols.indexOf(col); }); }), [[nodeById.T]]);
    // link adjacent stages: every right node gets an incoming, every left node gets an outgoing
    for (var st = 0; st < stageNodes.length - 1; st++) {
      var A = stageNodes[st], B = stageNodes[st + 1];
      if (!A.length || !B.length) continue;
      A.forEach(function (a) { addEdge(a.id, pick(rng, B).id, gi(rng, 1, 9)); });
      B.forEach(function (b) { addEdge(pick(rng, A).id, b.id, gi(rng, 1, 9)); });
    }
    // a few extra edges: skip one stage, or parallel-looking undirected shortcuts
    var extra = 2 + gi(rng, 0, 3);
    for (var e = 0; e < extra; e++) {
      var s1 = gi(rng, 0, 4), s2 = Math.min(5, s1 + 1 + (G.chance(rng, 0.5) ? 1 : 0));
      if (!stageNodes[s1].length || !stageNodes[s2].length) continue;
      var from = pick(rng, stageNodes[s1]), to = pick(rng, stageNodes[s2]);
      addEdge(from.id, to.id, gi(rng, 1, 9));
    }
    var directed = type === 'directed';
    var hopsMode = type === 'hops';
    var avoid = [], forced = [], maxHops = null;
    if (type === 'avoid') {
      var mid = inter.filter(function (n) { return n.col >= 1 && n.col <= 2; });
      if (!mid.length) return null;
      avoid.push(pick(rng, mid).id);
    } else if (type === 'forced') {
      var mf = inter.filter(function (n) { return n.col >= 1 && n.col <= 2; });
      if (!mf.length) return null;
      forced.push(pick(rng, mf).id);
      if (chapter >= 15 && mf.length > 1 && G.chance(rng, 0.45)) { var f2 = pick(rng, mf); if (f2.id !== forced[0]) forced.push(f2.id); }
    }
    var cleanEdges = edges.map(function (e) { return hopsMode ? [e[0], e[1]] : [e[0], e[1], e[2] == null ? 1 : e[2]]; });
    var spec = { start: 'S', target: 'T', directed: directed, nodes: nodes.map(function (n) { return { id: n.id, label: n.label, sub: n.sub, x: Math.round(n.x), y: Math.round(n.y), type: n.type || undefined }; }), edges: cleanEdges, avoid: avoid, forced: forced };
    if (type === 'avoid' || type === 'forced') { /* keep avoid/forced for solver */ }
    spec.avoid = avoid; spec.forced = forced;
    var sol = ZP.graphSolve(spec);
    if (!sol) return null;
    // verify constraints are meaningful
    if (type === 'avoid') {
      var relaxed = {}; Object.keys(spec).forEach(function (k) { relaxed[k] = spec[k]; }); relaxed.avoid = [];
      var base = ZP.graphSolve(relaxed);
      if (!base || base.cost <= sol.cost) return null;
    }
    if (type === 'forced') {
      var relaxed2 = {}; Object.keys(spec).forEach(function (k) { relaxed2[k] = spec[k]; }); relaxed2.forced = [];
      var base2 = ZP.graphSolve(relaxed2);
      if (!base2 || base2.hops === sol.hops && base2.cost === sol.cost) return null;
    }
    if (directed) { maxHops = sol.hops; spec.maxHops = maxHops; }
    spec.nodes.forEach(function (n) {
      if (avoid.indexOf(n.id) !== -1) n.type = 'danger';
      else if (forced.indexOf(n.id) !== -1) n.type = 'relay';
    });
    // remove undefined type properties for cleanliness
    spec.nodes.forEach(function (n) { if (n.type === undefined) delete n.type; });
    return { spec: spec, sol: sol };
  }
  G.graph = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var types = ['shortest', 'avoid', 'forced', 'directed', 'hops'];
    var type = types[(seq + ctx.chapter) % types.length];
    var count = Math.min(8, 5 + Math.floor((ctx.chapter - 6) / 4) + (seq % 2));
    if (count < 5) count = 5;
    var built = null, tries = 0;
    while (!built && tries++ < 120) {
      var r2 = ZP.makeRng(((ctx.id + tries * 97) * 2654435761) >>> 0);
      built = makeGraph(r2, count, type, ctx.chapter);
    }
    if (!built) { // ultra-safe fallback: unconstrained smaller graph
      tries = 0; while (!built && tries++ < 200) { built = makeGraph(ZP.makeRng(((ctx.id + tries * 53) * 40503 + 7) >>> 0), 5, 'shortest', ctx.chapter); }
    }
    var spec = built.spec, sol = built.sol;
    var rules = [];
    if (spec.avoid.length) rules.push('避开蜜罐 ' + spec.avoid.join('、'));
    if (spec.forced.length) rules.push('必须经过 ' + spec.forced.join('、'));
    if (spec.directed) rules.push('链路有向');
    if (spec.maxHops != null) rules.push('最多 ' + spec.maxHops + ' 跳');
    rules.push(type === 'hops' ? '每条边算 1 跳，跳数越少越好' : '边权之和越低越好');
    var titleBase = { shortest: '最短路', avoid: '绕过蜜罐', forced: '必经中继', directed: '有向捷径', hops: '最少跳数' }[type];
    var taskText = type === 'hops'
      ? '找一条从 S 到 T 跳数最少的路径，并校验。'
      : '找一条从 S 到 T、满足全部规则且总权重最低的路径：' + rules.join('；') + '。';
    return L(pick(rng, ['路由迷图', '节点之间', '下一跳', '网络拓扑', '路径的重量']) + ' · ' + titleBase, 'ROUTE PLANNER',
      '每个节点代表一台网络设备，边上的数字是链路代价（未标数字时每条边代价为 1）。点击相邻节点逐步延伸路径；校验时只接受满足约束的最低代价路径。',
      '从 `S` 开始点击节点形成路径，满足规则：' + rules.join('；') + '。到达 `T` 后校验。',
      ['先满足硬约束（避开、必经、方向、跳数上限），再比较代价；只有相邻节点可以连接。', '如果当前路径已经到达 T 但校验失败，检查是否漏掉必经节点、走了蜜罐，或总权重不是最小。', '一条最优路径是 `' + sol.path.join(' → ') + '`，最优代价为 ' + sol.cost + '。'],
      spec, String(sol.cost),
      '带约束最短路径可以在状态空间中用 Dijkstra / BFS 求解：' + (spec.forced.length ? '必经节点会增加状态，' : '') + (spec.avoid.length ? '蜜罐节点直接从图中删除，' : '') + (spec.directed ? '有向边只能沿箭头方向走，' : '无向边可以双向通行，') + (type === 'hops' ? '所有边权为 1 时 BFS 给出最少跳数。' : '非负权重时 Dijkstra 给出最小总权重。') + '本题最优代价 ' + sol.cost + '。');
  };

  /* ================================================================== *
   * firewall policy generator
   * ================================================================== */
  G.firewall = function (ctx) {
    var rng = ctx.rng;
    var hosts = ['10.0.0.5', '10.0.0.9', '10.1.1.7', '10.1.1.20', '10.2.4.8', '10.6.6.10', '10.6.6.11', '10.6.6.20', '172.16.8.5', '192.168.1.30', '203.0.113.5', '203.0.113.9'];
    var ports = [22, 53, 80, 443, 3306, 5432, 6379, 8080, 8443, 9090, 9000];
    var maxRuleCount = ctx.chapter >= 14 ? 6 : ctx.chapter >= 9 ? 5 : 4;
    var ruleCount = Math.max(3, Math.min(maxRuleCount, 3 + ((ctx.seq + ctx.chapter) % 3)));
    for (var attempt = 0; attempt < 80; attempt++) {
      var r2 = ZP.makeRng(((ctx.id * 131 + attempt * 977 + 5) * 2654435761) >>> 0);
      var usedMatches = {};
      var rules = [], rid = 0;
      var attemptAdd = 0;
      while (rules.length < ruleCount && attemptAdd++ < 200) {
        var kind = gi(r2, 0, 4);
        var h = pick(r2, hosts), p = pick(r2, ports), proto = G.chance(r2, 0.8) ? 'tcp' : 'udp';
        var match, action;
        if (kind === 0) { match = { src: h, proto: proto, port: p }; action = pick(r2, ['allow', 'allow', 'deny']); }
        else if (kind === 1) { proto = 'tcp'; match = { proto: 'tcp', port: p }; action = 'deny'; }
        else if (kind === 2) { proto = 'tcp'; match = { proto: 'tcp', port: p }; action = 'allow'; }
        else if (kind === 3) { match = { src: h }; action = 'deny'; }
        else { match = { src: h, proto: pick(r2, ['tcp', 'udp']), port: pick(r2, [22, 53, 443, 8080, 8443, 9090]) }; action = pick(r2, ['allow', 'deny']); }
        var mk = JSON.stringify(match);
        if (usedMatches[mk]) continue;
        // avoid both a general allow and a general deny on the exact same proto/port without a clear source exception (degenerate)
        usedMatches[mk] = true;
        rid++;
        rules.push({ id: 'r' + rid, action: action, match: match });
      }
      if (rules.length < 3) continue;
      // canonical policy is rules in this generated order with their canonical actions
      var canonicalOrder = rules.map(function (r) { return r.id; });
      var canonicalActions = {}; rules.forEach(function (r) { canonicalActions[r.id] = r.action; });
      // lock some rules on harder levels
      var lockedIds = {};
      if (rules.length >= 4 && ctx.chapter >= 9) {
        var lockCount = ctx.chapter >= 14 ? (G.chance(r2, 0.5) ? 2 : 1) : 1;
        var candidatesLock = sh(r2, rules.filter(function (r) { return r.match.src && Object.keys(r.match).length === 1; }).map(function (r) { return r.id; }));
        if (!candidatesLock.length) candidatesLock = sh(r2, rules.map(function (r) { return r.id; }));
        candidatesLock.slice(0, lockCount).forEach(function (id) { lockedIds[id] = true; });
      }
      rules.forEach(function (r) { if (lockedIds[r.id]) r.locked = true; });
      // build packets
      var pktMap = {}, packets = [];
      function addPacket(src, proto, port) {
        var k = [src, proto, port].join('|');
        if (pktMap[k] || packets.length >= 10) return;
        pktMap[k] = true;
        var res = ZP.fwVerdict(rules, canonicalOrder, canonicalActions, { src: src, proto: proto, port: port }, 'deny');
        packets.push({ src: src, proto: proto, port: port, expect: res.action });
      }
      rules.forEach(function (r) {
        var m = r.match;
        var srcs = m.src ? [m.src] : sh(r2, hosts).slice(0, 2);
        var protos = m.proto ? [m.proto] : ['tcp'];
        var ps = m.port != null ? [m.port] : sh(r2, ports).slice(0, 1);
        srcs.forEach(function (s) { addPacket(s, protos[0], ps[0]); });
        // add a contrasting packet: different source if rule is specific, or same source different port
        if (m.src && !m.port) addPacket(m.src, 'tcp', pick(r2, ports));
        if (!m.src && m.port != null) addPacket(pick(r2, hosts), m.proto || 'tcp', m.port);
      });
      var extraTries = 0;
      while (packets.length < Math.min(7, 4 + Math.floor(rules.length / 2) + (ctx.chapter >= 14 ? 1 : 0)) && extraTries++ < 40) {
        addPacket(pick(r2, hosts), pick(r2, ['tcp', 'tcp', 'udp']), pick(r2, ports));
      }
      var allowCount = packets.filter(function (p) { return p.expect === 'allow'; }).length;
      var denyCount = packets.length - allowCount;
      if (!allowCount || !denyCount || packets.length < 4) continue;
      // scramble initial state
      var initOrder = sh(r2, canonicalOrder);
      if (initOrder.join() === canonicalOrder.join()) initOrder = initOrder.slice().reverse();
      var initActions = {};
      rules.forEach(function (r) {
        if (r.locked) return;
        initActions[r.id] = G.chance(r2, 0.5) ? r.action : (r.action === 'allow' ? 'deny' : 'allow');
      });
      var initPasses = ZP.fwPasses({ rules: rules, packets: packets, defaultAction: 'deny' }, initOrder, initActions);
      var guard = 0;
      while (initPasses && guard++ < 30) {
        var flippable = rules.filter(function (r) { return !r.locked; });
        if (!flippable.length) break;
        var pickr = pick(r2, flippable);
        initActions[pickr.id] = (initActions[pickr.id] || pickr.action) === 'allow' ? 'deny' : 'allow';
        initPasses = ZP.fwPasses({ rules: rules, packets: packets, defaultAction: 'deny' }, initOrder, initActions);
        if (initPasses) initOrder = sh(r2, canonicalOrder);
      }
      if (initPasses) continue;
      // labels
      packets.forEach(function (p, i) { p.label = '测试包 ' + G.pad(i + 1, 2); });
      // shuffle packet order for display variety
      packets = sh(r2, packets);
      var data = { rules: rules, initOrder: initOrder, initActions: initActions, packets: packets, defaultAction: 'deny' };
      var lockedN = Object.keys(lockedIds).length;
      var orderText = canonicalOrder.map(function (id) { var r = rules.find(function (x) { return x.id === id; }); return id + '(' + r.action.toUpperCase() + ')'; }).join(' → ');
      return L(pick(rng, ['防火墙策略', '首匹配顺序', '规则编排', '最小权限', '包过滤矩阵']) + ' · ' + rules.length + ' 条', 'FIREWALL POLICY',
        '防火墙从上到下逐条匹配，命中第一条后立即执行动作并停止；没有命中任何规则时采用默认拒绝。当前 ' + rules.length + ' 条规则的顺序与可编辑动作被打乱' + (lockedN ? '，其中 ' + lockedN + ' 条被锁定（动作不可修改，但顺序仍可调整）' : '') + '。',
        '调整规则顺序与 ALLOW/DENY 动作，使全部 ' + packets.length + ' 个测试数据包都得到预期结果，然后部署策略。',
        ['先看实时包测试表：FAIL 的包说明它命中了错误的规则或动作。被锁定的规则无法改动作，只能通过调整顺序绕过。', '记住：具体放行或拒绝的规则必须排在宽泛规则之前；把宽泛 DENY 放在例外 ALLOW 前面会让例外永远匹配不到。', '一种可行部署：' + orderText + '（按此顺序即可让所有测试包通过）。'],
        data, 'FW-' + G.hex(ctx.id, 4),
        '防火墙规则是“首匹配优先”的有序列表：不仅规则内容重要，顺序同样决定结果。本题 ' + rules.length + ' 条规则、' + packets.length + ' 个测试包' + (lockedN ? '、' + lockedN + ' 条锁定动作' : '') + '；先具体后宽泛是最小权限策略的基本原则。');
    }
    // Fallback should never be needed, but keep a deterministic valid policy
    var rulesF = [{ id: 'r1', action: 'allow', match: { src: hosts[0], proto: 'tcp', port: 22 } }, { id: 'r2', action: 'deny', match: { proto: 'tcp', port: 22 } }, { id: 'r3', action: 'allow', match: { proto: 'tcp', port: 443 } }];
    var packetsF = [{ src: hosts[0], proto: 'tcp', port: 22, expect: 'allow', label: '测试包 01' }, { src: hosts[1], proto: 'tcp', port: 22, expect: 'deny', label: '测试包 02' }, { src: hosts[1], proto: 'tcp', port: 443, expect: 'allow', label: '测试包 03' }, { src: hosts[1], proto: 'tcp', port: 80, expect: 'deny', label: '测试包 04' }];
    return L(G.title('防火墙策略') + ' · 3 条', 'FIREWALL POLICY', '首匹配防火墙策略。', '调整规则顺序与动作，使 4 个测试包全部通过。', ['先看 FAIL 包。', '把允许例外排在拒绝之前。', '一种顺序：r1(ALLOW) → r2(DENY) → r3(ALLOW)。'], { rules: rulesF, initOrder: ['r2', 'r1', 'r3'], initActions: { r1: 'deny' }, packets: packetsF, defaultAction: 'deny' }, 'FW-' + G.hex(ctx.id, 4), '防火墙首匹配规则：先具体，后宽泛。');
  };

  /* ================================================================== *
   * sequence: packets / logs / dependency DAG
   * ================================================================== */
  G.sequence = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq, kind = ['packets', 'logs', 'build'][seq % 3];
    if (kind === 'packets') {
      var token = G.pass(rng);
      var phrase = pick(rng, ['THE CODE IS ', 'ACCESS KEY IS ', 'THE NODE TOKEN ', 'SECRET WORD IS ', 'FINAL WORD IS ']) + token;
      var n = ctx.seq < 9 ? 4 : (ctx.seq < 21 ? 5 : 6);
      if (phrase.length < n + 2) phrase = 'THE FINAL CODE IS ' + token;
      var cuts = [];
      var L0 = phrase.length, idxs = [];
      for (var c = 1; c < n; c++) idxs.push(gi(rng, 1, L0 - 1));
      idxs = idxs.sort(function (a, b) { return a - b; });
      var uniq = idxs.filter(function (v, i, a) { return i === 0 || v !== a[i - 1]; });
      while (uniq.length < n - 1) { var cand = gi(rng, 1, L0 - 1); if (uniq.indexOf(cand) === -1) { uniq.push(cand); uniq.sort(function (a, b) { return a - b; }); } }
      var chunks = [], prev = 0;
      uniq.forEach(function (v) { chunks.push(phrase.slice(prev, v)); prev = v; });
      chunks.push(phrase.slice(prev));
      var startSeq = gi(rng, 1, 9) * 1000;
      var items = chunks.map(function (text, i) { return { id: 'p' + (i + 1), main: 'SEQ ' + (startSeq + i * 1000), text: text, meta: 'TCP · ' + text.length + ' bytes' }; });
      var solution = items.map(function (it) { return it.id; });
      var data = { kind: 'packets', items: sh(rng, items), solution: solution };
      return L(pick(rng, ['重组数据包', 'TCP 拼图', '乱序分片', '字节流']) + ' · ' + token, 'TCP REASSEMBLY',
        '一段消息被 TCP 切成了 ' + n + ' 个分片，抓包缓存中的顺序是乱的。每个分片的 SEQ 序号以固定步长递增。',
        '按 TCP 序号从小到大拼接分片，校验重组结果。',
        ['按 `SEQ` 后面的数字升序排列分片；相邻序号相差固定值。', '把卡片上的文本按 SEQ 顺序连起来，能读出 `' + phrase.slice(0, 12) + '…` 这样的句子。', '第一个分片是 `SEQ ' + startSeq + '`，最后一个分片包含口令 ' + token + '。'],
        data, token,
        'TCP 为字节流中的每个字节编号，接收端依据序号重组乱序到达的分片并识别丢包。本题起始序号 ' + startSeq + '、分片数 ' + n + '，重组消息为 `' + phrase + '`。');
    }
    if (kind === 'logs') {
      var token2 = pick(rng, ['EXFIL', 'BREACH', 'INCIDENT', 'COMPROMISE', 'INTRUSION', 'TAKEOVER']);
      var events = [
        { text: '边界防火墙记录攻击者首次端口扫描', meta: 'edge-fw' },
        { text: '攻击者利用上传漏洞获得初始权限', meta: 'web-01' },
        { text: '写入 webshell 并建立持久化后门', meta: '/uploads' },
        { text: '横向移动并连接内网数据库', meta: 'db-prod' },
        { text: '敏感数据被压缩并外传到外部地址', meta: 'egress' }
      ];
      if (G.chance(rng, 0.5)) events[0].text = '边界防火墙记录来自 ' + G.ip(rng, [203, 0, 113]) + ' 的端口扫描';
      if (G.chance(rng, 0.5)) events[4].text = '总计 ' + gi(rng, 8, 40) + ' GB 数据被外传到外部地址';
      var startSec = gi(rng, 2, 20) * 60 + gi(rng, 0, 50);
      var times = [], t = startSec;
      events.forEach(function (e, i) { t += gi(rng, 15, 95); times.push(t); });
      var itemsL = events.map(function (e, i) { var sec = times[i]; return { id: 'l' + (i + 1), main: '03:' + G.pad(Math.floor(sec / 60), 2) + ':' + G.pad(sec % 60, 2), text: e.text, meta: e.meta }; });
      var solL = itemsL.map(function (it) { return it.id; });
      return L(pick(rng, ['入侵时间线', '日志考古', '攻击链', '时间的证词']) + ' · ' + token2, 'ATTACK TIMELINE',
        '五条日志来自不同设备，时间被随机打乱。按时间先后排列，可以还原从侦察到外传的完整攻击链。',
        '按发生时间从早到晚依次点击五条日志，重建入侵链并校验。',
        ['把每张卡片的 `时:分:秒` 当作排序键，从小到大排列。', '攻击链的阶段顺序是：侦察 → 初始访问 → 执行/持久化 → 横向移动 → 外传。', '最早是 `' + itemsL[0].main + '`（' + itemsL[0].text + '），最晚是 `' + itemsL[4].main + '`（' + itemsL[4].text + '）。'],
        { kind: 'logs', items: sh(rng, itemsL), solution: solL }, token2,
        '日志时间线分析通常按 MITRE ATT&CK 阶段还原：侦察、初始访问、执行、持久化、横向移动与外传。统一时区并按时间排序是第一步；本题从 ' + itemsL[0].main + ' 的扫描开始，到 ' + itemsL[4].main + ' 的外传结束。');
    }
    // dependency DAG
    var templates = [
      { ids: ['kernel', 'vol', 'db', 'auth', 'gw', 'edge'], names: ['加载内核模块', '挂载加密卷', '启动数据库', '启动认证服务', '启动 API 网关', '开放入口端口'], deps: { kernel: [], vol: ['kernel'], db: ['vol'], auth: ['db'], gw: ['auth'], edge: ['gw'] } },
      { ids: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], names: ['构建镜像', '单元测试', '漏洞扫描', '推送镜像仓库', '部署预发环境', '预发烟雾测试', '灰度切换生产'], deps: { a: [], b: ['a'], c: ['a'], d: ['b', 'c'], e: ['d'], f: ['e'], g: ['f'] } },
      { ids: ['dns', 'ca', 'cert', 'proxy', 'app', 'monitor'], names: ['配置内部 DNS', '签发根证书', '申请服务证书', '启动反向代理', '启动业务服务', '接入监控探针'], deps: { dns: [], ca: ['dns'], cert: ['ca'], proxy: ['cert', 'dns'], app: ['proxy'], monitor: ['app'] } }
    ];
    var tpl = templates[seq % templates.length];
    var itemsD = tpl.ids.map(function (id, i) {
      var afters = tpl.deps[id];
      return { id: id, main: tpl.names[i], meta: afters.length ? '前置：' + afters.map(function (a) { return tpl.names[tpl.ids.indexOf(a)]; }).join(' + ') : '前置：无', after: afters.slice() };
    });
    var dataD = { kind: 'build', orderMode: 'after', items: sh(rng, itemsD), solution: tpl.ids.slice() };
    return L(pick(rng, ['依赖拓扑', '启动顺序', '流水线编排', '前置条件']) + ' · ' + tpl.names[0], 'DEPENDENCY ORDER',
      '每一步都有前置条件；只有当前置步骤已经完成，后续步骤才能执行。同一层的独立任务可以互换，但依赖关系必须满足。',
      '按依赖关系依次点击六个或七个步骤，组成合法的顺序，然后校验。',
      ['从标注“前置：无”的步骤开始，每次选择一个所有前置都已完成的任务。', '依赖关系构成有向无环图（DAG）；本题可以先做 `' + tpl.names[0] + '`。', '一种合法顺序：' + tpl.names.slice().sort(function (a, b) { return tpl.ids.indexOf(tpl.ids.find(function (id) { return tpl.names[tpl.ids.indexOf(id)] === a; })) - tpl.ids.indexOf(tpl.ids.find(function (id) { return tpl.names[tpl.ids.indexOf(id)] === b; })); }).join(' → ') + '。'],
      dataD, 'DEPLOYED',
      '依赖排序就是有向无环图（DAG）的拓扑排序：Kahn 算法不断取出入度为 0 的节点。本题包含 ' + tpl.ids.length + ' 个步骤，必须让所有前置条件先完成。');
  };

  /* ================================================================== *
   * shell command builder
   * ================================================================== */
  G.shell = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq, kind = seq % 5;
    var token = G.pass(rng);
    var host = G.ip(rng, [10, gi(rng, 0, 4), gi(rng, 0, 20), gi(rng, 2, 250)]);
    var port = gi(rng, 2000, 2299);
    var prompt = 'student@zero:~$';
    var answer, tokens, output, title, en, brief, task, hints, knowledge;
    if (kind === 0) {
      var user = pick(rng, ['admin', 'ops', 'deploy', 'student', 'analyst']);
      answer = 'ssh ' + user + '@' + host + ' -p ' + port;
      tokens = sh(rng, ['ssh', user + '@' + host, '-p', String(port)]);
      output = ["%s@%s's password: ********", 'Permission granted. Welcome token: ' + token];
      output[0] = output[0].replace('%s', user).replace('%s', host);
      title = pick(rng, ['第一张通行证', 'SSH 登录', '远程接入', '端口不是默认的']) + ' · ' + port;
      en = 'SSH COMMAND'; brief = '运维给你留了登录信息：用户 `' + user + '`，主机 `' + host + '`，SSH 端口 `' + port + '`。非标准端口需要用 `-p` 显式指定。';
      task = '用命令片段拼出正确的 SSH 登录命令并执行。';
      hints = ['SSH 基本格式：`ssh 用户@主机 -p 端口`，`-p` 必须紧跟端口号。', '用户名与主机连接成 `' + user + '@' + host + '`；端口是 `' + port + '`。', '完整命令：`' + answer + '`。'];
      knowledge = 'SSH 默认使用 22 端口，非标准端口通过 `-p` 指定。本题主机 ' + host + ' 的 SSH 在 ' + port + ' 端口，登录后返回口令 ' + token + '。生产环境应使用密钥认证并限制来源。';
    } else if (kind === 1) {
      var path = pick(rng, ['/health', '/status', '/api/v1/ping', '/metrics']);
      var url = 'http://' + host + path;
      answer = 'curl -sI ' + url;
      tokens = sh(rng, ['curl', '-sI', url]);
      output = ['HTTP/1.1 200 OK', 'Server: zero-edge/2.4', 'X-Zero-Token: ' + token, 'X-Health: green'];
      title = pick(rng, ['只看响应头', '静默的 HEAD', 'HTTP 指纹', 'curl 侦察']) + ' · ' + path;
      en = 'CURL HEADERS'; brief = '`curl -sI` 只发送 HEAD 请求并输出响应头，不下载正文。秘密藏在 `X-Zero-Token` 响应头里。';
      task = '拼出请求 `' + url + '` 响应头的 curl 命令并执行。';
      hints = ['命令结构：程序 → 选项 → URL。', '`curl` 后面先写 `-sI`（静默 + HEAD），再写地址。', '完整命令：`' + answer + '`。'];
      knowledge = 'HTTP HEAD 请求只返回响应头；`curl -sI URL` 常用于查看状态码、服务器版本与安全响应头。本题响应头 `X-Zero-Token` 泄露了口令 ' + token + '，说明敏感信息不应放在头部。';
    } else if (kind === 2) {
      var url2 = 'http://' + host + '/' + pick(rng, ['secret', 'vault', 'flag', 'token']);
      answer = 'curl -s ' + url2 + ' | base64 -d';
      tokens = sh(rng, ['curl', '-s', url2, '|', 'base64', '-d']);
      output = [H.b64('TOKEN: ' + token), 'Decoded stream: TOKEN: ' + token];
      title = pick(rng, ['管道之下', 'curl 与 base64', '解码流水线', '标准输出的旅行']) + ' · ' + token;
      en = 'CURL PIPELINE'; brief = '秘密接口返回的是 Base64 正文。用 Shell 管道 `|` 把 `curl -s` 的标准输出直接交给 `base64 -d`，无需手工复制。';
      task = '拼出命令：用 `curl -s` 请求 `' + url2 + '`，通过管道 `|` 交给 `base64 -d` 解码。';
      hints = ['结构：`curl -s URL | base64 -d`。', '`|` 左侧负责获取数据，右侧负责解码；`-s` 让 curl 静默，`-d` 让 base64 解码。', '完整命令：`' + answer + '`。'];
      knowledge = '管道 `|` 把前一个进程的标准输出接到后一个进程的标准输入。本题 `curl -s ' + url2 + ' | base64 -d` 直接解出 ' + token + '；`-s` 隐藏进度，`base64 -d` 解码。';
    } else if (kind === 3) {
      var file = pick(rng, ['ghost.log', 'access.log', 'vault.log', 'agent.log']);
      answer = 'cat ' + file + ' | base64 -d';
      tokens = sh(rng, ['cat', file, '|', 'base64', '-d']);
      output = [H.b64('AGENT ' + token), 'Decoded: AGENT ' + token];
      title = pick(rng, ['幽灵日志', '文件与管道', '静默读取', '日志里的密文']) + ' · ' + file;
      en = 'CAT PIPELINE'; brief = '`' + file + '` 中只有一行 Base64。用 `cat` 读取，经管道交给 `base64 -d` 解码。';
      task = '拼出命令：用 `cat` 读取 `' + file + '`，通过管道交给 `base64 -d` 解码。';
      hints = ['结构：`cat 文件名 | base64 -d`。', '`cat` 输出文件字节流，`|` 把它交给 `base64 -d`。', '完整命令：`' + answer + '`。'];
      knowledge = '`cat` 把文件内容写到标准输出，本身不做任何解码；管道负责转交字节流。本题 `cat ' + file + ' | base64 -d` 解出口令 ' + token + '。';
    } else {
      var bad = G.ip(rng, [203, 0, 113]);
      prompt = 'root@edge-fw:~#';
      answer = 'iptables -A INPUT -s ' + bad + ' -j DROP';
      tokens = sh(rng, ['iptables', '-A', 'INPUT', '-s', bad, '-j', 'DROP']);
      output = ['rule appended to INPUT chain', 'DROP all packets from ' + bad];
      title = pick(rng, ['追加一条封禁规则', 'iptables 防线', '丢弃数据包', '边界封禁']) + ' · ' + bad;
      en = 'IPTABLES RULE'; brief = '攻击者 `' + bad + '` 还在扫描。用 `iptables` 在 `INPUT` 链追加一条规则，丢弃来自该地址的所有入站数据包。';
      task = '拼出 iptables 命令并执行：追加到 INPUT 链，匹配源地址 `' + bad + '`，动作 DROP。';
      hints = ['结构：`iptables -A INPUT -s 地址 -j 动作`。', '`-A INPUT` 追加到入站链，`-s ' + bad + '` 匹配来源，`-j DROP` 丢弃。', '完整命令：`' + answer + '`。'];
      knowledge = '`iptables -A INPUT -s ' + bad + ' -j DROP` 会在 INPUT 链末尾追加一条丢包规则。规则按顺序匹配，生产环境还应考虑持久化规则、日志记录以及 nftables/云安全组。';
    }
    return L(title, en, brief, task, hints, { prompt: prompt, tokens: tokens, answer: answer, output: output }, token, knowledge);
  };

  /* ================================================================== *
   * source / devtools evidence
   * ================================================================== */
  G.source = function (ctx) {
    var rng = ctx.rng, v = ctx.seq % 6;
    var token = G.pass(rng);
    var host = pick(rng, ['portal.zero.local', 'ghost.zero', 'cache.zero', 'archive.zero', 'intranet.zero', 'staff.zero']);
    var path = pick(rng, ['login', 'archive/7', 'status', 'debug', 'vault', 'profile']);
    var tabs = {}, data, answer = token, title, en, brief, task, hints, knowledge;
    var portalPage = '<div class="fake-portal"><div class="fake-logo">ZERO//INTERNAL</div><h3>员工入口</h3><p>请使用工牌账号登录。忘记密码请联系服务台。</p><div class="fake-field">工号 <span>ZP-0917</span></div><div class="fake-field">密码 <span>••••••••</span></div><button class="fake-btn" disabled>登录（维护中）</button><small>© 2026 Zero Systems · 内部使用</small></div>';
    var ghostPage = '<div class="fake-ghost"><div class="fake-ghost__noise">▓▒░ GHOST ARCHIVE ░▒▓</div><h3>档案已封存</h3><p>记录被擦除。你看到的是覆盖层挂载前的空壳。</p><pre>SIGNAL: ███████</pre><small>zero-ghost / archive viewer</small></div>';
    var cachePage = '<div class="fake-cache"><div class="fake-cache__row"><span>CACHE NODE</span><b>edge-17</b></div><div class="fake-cache__row"><span>HIT RATIO</span><b>98.2%</b></div><div class="fake-cache__row"><span>POISONED</span><b class="ok">false</b></div><p>所有边缘节点运行正常。</p></div>';
    if (v === 0) {
      tabs.page = portalPage;
      tabs.source = '<!doctype html>\n<html>\n<head><title>ZERO//STAFF</title></head>\n<body>\n  <div class="login-card">\n    <!-- TODO(dev): remove temporary token ' + token + ' before release -->\n    <form action="/auth" method="post">\n      <input name="staff_id" placeholder="工号">\n      <input name="password" type="password">\n    </form>\n  </div>\n</body>\n</html>';
      title = pick(rng, ['没人看的注释', '源码里的尾巴', 'HTML 注释']) + ' · ' + token; en = 'VIEW SOURCE';
      brief = '员工门户看起来很正常，但开发团队赶工上线时，把一句不该留下的话写进了 HTML 注释。注释不会显示在页面上，却会随源码一起发送给浏览器。';
      task = '切换到「源代码」标签页，找出临时令牌并提交。';
      hints = ['页面本身没有显示秘密；切换到「源代码」标签页查找 `<!-- ... -->` 注释。', '寻找 `TODO(dev)` 或 `temporary token` 附近的字符串。', '注释里的临时令牌是 ' + token + '。'];
      knowledge = 'HTML 注释会原样发送给客户端，任何访问者都能通过查看源代码看到。本题源码注释泄露了临时令牌 ' + token + '；真实项目必须在发布前清理注释与调试信息。';
    } else if (v === 1) {
      tabs.page = ghostPage;
      tabs.source = '<!doctype html>\n<html>\n<head>\n  <link rel="stylesheet" href="css/ghost.css">\n</head>\n<body>\n  <section class="archive">\n    <h1>GHOST ARCHIVE</h1>\n    <p>record erased.</p>\n    <!-- overlay is rendered by .ghost::after -->\n    <div class="ghost" data-visible="false"></div>\n  </section>\n</body>\n</html>';
      tabs.style = '/* css/ghost.css */\n.ghost {\n  opacity: 0;\n  position: absolute;\n  inset: 0;\n}\n.ghost::after {\n  content: "' + token + '";\n  letter-spacing: .4em;\n  color: #7df9c6;\n}';
      tabs.console = ['> mountGhost()', 'ghost overlay mounted (hidden)', 'hint: pseudo-elements are not in the DOM — inspect stylesheets'];
      title = pick(rng, ['伪元素幽灵', 'CSS 里的文字', '样式表暗门']) + ' · ' + token; en = 'CSS PSEUDO SECRET';
      brief = '页面正文什么都没有，控制台却说覆盖层已经挂载。有些文字不在 DOM 中，而是由 CSS 的 `::after { content: ... }` 生成的。';
      task = '检查源代码、样式表和脚本线索，找出伪元素里隐藏的口令。';
      hints = ['源码引用了 `css/ghost.css`，并提示覆盖层由 `.ghost::after` 渲染。', '打开「样式表」标签页，寻找 `.ghost::after` 的 `content` 属性。', '`content: "' + token + '"` 就是答案。'];
      knowledge = 'CSS 伪元素的 `content` 可以生成视觉文本而不出现在 DOM 中，但它仍然存在于样式表里，拥有浏览器的人都能看到。本题口令 ' + token + ' 藏在 `.ghost::after` 中；前端隐藏不等于保密。';
    } else if (v === 2) {
      tabs.page = ghostPage;
      tabs.source = '<!doctype html>\n<html>\n<body>\n  <main class="archive" id="ghost-archive"\n        data-visible="false">\n    <h1>GHOST ARCHIVE</h1>\n  </main>\n</body>\n</html>';
      tabs.elements = [{ label: '<main id="ghost-archive" class="archive">', props: [['class', 'archive'], ['data-visible', 'false'], ['data-token', token], ['data-source', 'edge-migration']] }];
      tabs.console = ['> archive.inspect()', 'attributes exposed via dataset; check the Elements panel', 'data-* attributes are readable from JavaScript'];
      title = pick(rng, ['属性里的秘密', 'data-* 暗语', '元素面板']) + ' · ' + token; en = 'DATA ATTRIBUTE';
      brief = '页面上看不到任何文字，但开发者把一段状态信息写进了元素的 `data-*` 自定义属性里。浏览器在「元素」面板中能直接看到它们。';
      task = '检查元素属性，找出 `data-token` 的值并提交。';
      hints = ['HTML 元素可以携带 `data-*` 属性，它们不会显示在页面上，但对 JavaScript 与 DevTools 可见。', '切换到「元素」标签页，查看 `#ghost-archive` 的所有属性。', '`data-token` 的值是 ' + token + '。'];
      knowledge = '`data-*` 属性用于在 DOM 上存储自定义数据，可通过 `element.dataset` 读取；它们对用户完全可见，绝不能存放密钥或敏感令牌。本题泄漏的令牌是 ' + token + '。';
    } else if (v === 3) {
      tabs.page = cachePage;
      tabs.source = '<!doctype html>\n<html><head><title>edge-17 · cache</title></head>\n<body>\n  <div id="cache-status">loading…</div>\n  <script src="/js/cache-status.js"></script>\n</body></html>';
      tabs.console = ['> vault.inspect()', '{ node: "edge-17", poison: false, ghost: false, key: "' + token + '" }', '// debug object left in production bundle'];
      title = pick(rng, ['控制台的回声', '调试对象', 'Console 泄密']) + ' · ' + token; en = 'CONSOLE OBJECT';
      brief = '缓存状态页表面上一切正常，但生产环境遗留的调试函数会在控制台打印一个对象，里面带着不该出现的 `key`。';
      task = '打开「控制台」标签页，找出对象里的 key 并提交。';
      hints = ['浏览器开发者工具的 Console 面板会保留页面脚本的日志与调试输出。', '切换到「控制台」标签页，查看 `vault.inspect()` 打印的对象。', '对象中的 `key` 是 ' + token + '。'];
      knowledge = '生产环境遗留的 `console.log` 与调试函数会把内部对象暴露给任何打开 DevTools 的人。本题调试对象泄露了 key=' + token + '；发布前应移除调试输出并避免在前端保存密钥。';
    } else if (v === 4) {
      var b64 = ZP.b64Encode(token);
      tabs.page = cachePage;
      tabs.source = '<!doctype html>\n<html><head><title>edge · cache</title></head>\n<body>\n  <!-- edge function injects X-Cache-Key into every response -->\n  <div id="cache-status">loading…</div>\n</body></html>';
      tabs.network = [['HTTP/1.1', '200 OK'], ['Server', 'zero-edge/2.4'], ['X-Cache-Key', b64], ['X-Cache-Age', String(gi(rng, 10, 300))], ['Content-Type', 'application/json']];
      tabs.console = ['> cache.headers()', 'X-Cache-Key echoed from edge config (base64)', '// value: ' + b64];
      title = pick(rng, ['边缘缓存泄密', '响应头里的 Base64', 'X-Cache-Key']) + ' · ' + b64; en = 'NETWORK HEADERS';
      brief = '边缘缓存节点的状态页一切正常，但响应头 `X-Cache-Key` 里夹带了一串 Base64 值，控制台也确认了它的来源。';
      task = '检查网络响应头并解码 Base64 值，提交解码后的口令。';
      hints = ['切换到「网络」标签页，查看响应头 `X-Cache-Key` 的值。', '`' + b64 + '` 是 Base64；末尾的 `=` 是填充符，使用 Base64 解码即可。', '解码结果是 ' + token + '。'];
      knowledge = 'HTTP 响应头由服务器、CDN 和边缘函数共同生成，可能意外泄露内部键、调试标识或缓存状态。本题 `X-Cache-Key: ' + b64 + '` 解码后是 ' + token + '；审计时应同时检查响应头。';
    } else {
      tabs.page = ghostPage;
      tabs.source = '<!doctype html>\n<html>\n<head><title>debug portal</title></head>\n<body>\n  <div id="app">loading…</div>\n  <script>\n    window.__DEBUG_TOKEN = "' + token + '";\n    // TODO: remove debug globals before production\n  </script>\n  <script src="/js/app.js"></script>\n</body>\n</html>';
      tabs.console = ['> typeof __DEBUG_TOKEN', '"string"', '// find where this global is assigned'];
      title = pick(rng, ['全局变量', '脚本里的明文', '前端调试遗留']) + ' · ' + token; en = 'SOURCE JAVASCRIPT';
      brief = '为了让测试方便，开发者在页面内联脚本里挂了一个全局调试变量 `window.__DEBUG_TOKEN`。它在控制台可见，也当然写在源代码里。';
      task = '检查页面源代码，找出 `__DEBUG_TOKEN` 的字符串值并提交。';
      hints = ['全局变量赋值通常写在页面源代码的 `<script>` 标签中。', '打开「源代码」标签页，搜索 `__DEBUG_TOKEN`。', '它的值是 ' + token + '。'];
      knowledge = '把令牌写进前端 JavaScript 变量并不能保密：查看源代码或控制台即可读取。本题 `window.__DEBUG_TOKEN = "' + token + '"` 就是反面教材；真正的密钥必须留在服务端。';
    }
    var data = { url: 'https://' + host + '/' + path, answer: token, tabs: tabs, defaultTab: 'page' };
    return L(title, en, brief, task, hints, data, answer, knowledge);
  };

})(typeof window !== 'undefined' ? window : globalThis);
