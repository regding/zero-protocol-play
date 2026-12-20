/* ZERO PROTOCOL · generated level functions C: SQL, regex, sort, maze, lights, mines, pixel, choice, nonogram, alphametic, zebra, circuit, gauntlet */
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
   * SQL tables & query generator
   * ================================================================== */
  function sqlLogins(rng, variant) {
    var users = sh(rng, ['lin', 'chen', 'zhao', 'sun', 'mu', 'qi', 'he', 'lu', 'gu', 'ming', 'tang', 'xue']).slice(0, 12);
    var ips = ['10.0.0.5', '10.0.0.8', '198.51.100.4', '203.0.113.7', '10.0.1.9', '10.0.2.14'];
    var rows = users.map(function (u, i) {
      return [i + 1, u, pick(rng, ips), G.chance(rng, 0.62) ? 'success' : 'failed', pick(rng, ['admin', 'ops', 'dev', 'guest', 'analyst']), gi(rng, 18, 98), G.date(gi(rng, 0, 85)), 'L-' + G.hex(gi(rng, 4096, 65535), 4)];
    });
    var table = { name: 'logins', columns: ['id', 'user', 'ip', 'result', 'role', 'risk', 'created', 'token'], rows: rows };
    var t = variant % 3;
    if (t === 0) {
      var succ = rows.filter(function (r) { return r[3] === 'success'; });
      var target = pick(rng, succ.length ? succ : rows);
      target[3] = 'success';
      var sol = "SELECT token FROM logins WHERE user = '" + target[1] + "' AND result = 'success' AND risk >= " + target[5];
      return { table: table, solution: sol, tag: 'WHERE', title: '筛选登录记录', brief: '`logins` 表保存了登录审计：用户、来源 IP、结果、角色、风险分与签发的 token。分析师需要锁定一个高风险的成功登录。', task: '查询用户 `' + target[1] + '` 的记录，要求 `result` 为 `success` 且 `risk` 不低于 ' + target[5] + '，只返回 `token` 列并提交查询结果。', hints: ['基本结构：`SELECT 列 FROM 表 WHERE 条件`，多个条件用 `AND` 连接，字符串用单引号。', "`WHERE user = '" + target[1] + "' AND result = 'success' AND risk >= " + target[5] + "`。", '完整查询：`' + sol + '`。'], answerToken: target[7] };
    }
    if (t === 1) {
      var T = gi(rng, 38, 58);
      var sol1 = "SELECT token FROM logins WHERE result = 'success' AND risk >= " + T + ' ORDER BY risk DESC, created ASC LIMIT 2';
      var res = ZP.sql.run(sol1, table);
      var guard = 0;
      while (res.rows.length < 2 && guard++ < 10) { T -= 10; sol1 = "SELECT token FROM logins WHERE result = 'success' AND risk >= " + T + ' ORDER BY risk DESC, created ASC LIMIT 2'; res = ZP.sql.run(sol1, table); }
      return { table: table, solution: sol1, tag: 'ORDER BY · LIMIT', title: '高危登录 Top 2', brief: '风险分越高越值得优先审计。需要把成功登录按风险从高到低排列，风险相同时更早创建的排在前面。', task: '找出 `result = \'success\'` 且 `risk >= ' + T + '` 的记录，按 `risk` 降序、`created` 升序排列，只返回前 2 条的 `token` 并提交结果。', hints: ['排序：`ORDER BY risk DESC, created ASC`；取前 2 条：`LIMIT 2`，放在查询末尾。', '字符串字面量要加单引号；多个排序键用逗号分隔，每个键可单独指定 ASC/DESC。', '完整查询：`' + sol1 + '`。'], answerToken: String(res.rows[0][0]) };
    }
    var T2 = gi(rng, 40, 72);
    var sol2 = 'SELECT COUNT(*) FROM logins WHERE result = \'failed\' AND risk >= ' + T2;
    var res2 = ZP.sql.run(sol2, table);
    while (res2.rows[0][0] === 0) { T2 -= 10; sol2 = 'SELECT COUNT(*) FROM logins WHERE result = \'failed\' AND risk >= ' + T2; res2 = ZP.sql.run(sol2, table); }
    return { table: table, solution: sol2, tag: 'COUNT', title: '失败登录统计', brief: '`COUNT(*)` 统计满足 WHERE 条件的行数。安全周报需要知道有多少次失败登录同时达到了风险阈值。', task: '用 `COUNT(*)` 统计 `result = \'failed\'` 且 `risk >= ' + T2 + '` 的记录数量，并提交查询结果。', hints: ['统计行数：`SELECT COUNT(*) FROM logins WHERE ...`。', '`failed` 是字符串，需要写成 `\'failed\'`；数字不加引号。', '完整查询：`' + sol2 + '`。'], answerToken: String(res2.rows[0][0]) };
  }

  function sqlPackets(rng, variant) {
    var portsCycle = [22, 443, 80, 8080, 3306, 22, 443, 22, 443, 22, 8443, 443, 80, 22, 53, 22];
    var rows = portsCycle.map(function (pt, i) {
      var proto = pt === 53 ? 'udp' : (i === 9 ? 'udp' : 'tcp');
      var status = i % 3 === 1 ? 'blocked' : 'allowed';
      var bytes = pt === 53 ? gi(rng, 200, 3000) : gi(rng, 800, 9800);
      return [i + 1, G.ip(rng, [10, gi(rng, 0, 4), gi(rng, 0, 20), gi(rng, 1, 250)]), pt, proto, bytes, status, 'PKT-' + G.hex(gi(rng, 256, 4095), 3)];
    });
    var table = { name: 'packets', columns: ['id', 'src', 'port', 'proto', 'bytes', 'status', 'tag'], rows: rows };
    var t = variant % 3;
    if (t === 0) {
      var port = G.chance(rng, 0.5) ? 22 : 443;
      var matching = rows.filter(function (r) { return r[2] === port && r[3] === 'tcp'; }).sort(function (a, b) { return b[4] - a[4]; });
      var B = Math.max(0, matching[1][4] - 1);
      var sol = 'SELECT tag, bytes FROM packets WHERE port = ' + port + " AND proto = 'tcp' AND bytes > " + B + ' ORDER BY bytes DESC LIMIT 2';
      var res = ZP.sql.run(sol, table);
      return { table: table, solution: sol, tag: 'ORDER BY · LIMIT', title: '异常外联 Top 2', brief: '`packets` 表记录了出站数据包。需要找出指定端口上 TCP 大流量记录中最大的两条，并同时返回标签与字节数。', task: '找出 `port = ' + port + '`、`proto = \'tcp\'` 且 `bytes > ' + B + '` 的记录，按 `bytes` 从大到小排序，只取前 2 条，返回 `tag` 和 `bytes` 并提交结果。', hints: ['别漏掉 `proto = \'tcp\'`：表里有 UDP 干扰记录。`ORDER BY bytes DESC LIMIT 2` 取前两条。', '`SELECT tag, bytes FROM packets WHERE port = ' + port + " AND proto = 'tcp' AND bytes > " + B + ' ...`。', '完整查询：`' + sol + '`。'], answerToken: String(res.rows[0][0]) };
    }
    if (t === 1) {
      var T = gi(rng, 20, 60) * 100;
      var sol1 = "SELECT COUNT(*) FROM packets WHERE status = 'blocked' AND bytes >= " + T;
      var res1 = ZP.sql.run(sol1, table);
      while (res1.rows[0][0] === 0) { T = 0; sol1 = "SELECT COUNT(*) FROM packets WHERE status = 'blocked' AND bytes >= " + T; res1 = ZP.sql.run(sol1, table); }
      return { table: table, solution: sol1, tag: 'COUNT · WHERE', title: '被阻断的大流量', brief: '被防火墙阻断的包也值得分析：攻击者可能在进行大流量探测。`COUNT(*)` 可以统计满足条件的包数量。', task: '统计 `status = \'blocked\'` 且 `bytes >= ' + T + '` 的数据包数量并提交结果。', hints: ['用 `COUNT(*)` 与 `WHERE ... AND ...`。', '`blocked` 是字符串字面量，需要用单引号包围。', '完整查询：`' + sol1 + '`。'], answerToken: String(res1.rows[0][0]) };
    }
    var sol2 = "SELECT proto, COUNT(*) AS n, SUM(bytes) AS total FROM packets WHERE status = 'allowed' GROUP BY proto ORDER BY total DESC";
    var res2 = ZP.sql.run(sol2, table);
    return { table: table, solution: sol2, tag: 'GROUP BY · SUM', title: '协议流量汇总', brief: '按协议分组后，可以同时使用 `COUNT(*)`、`SUM()` 等聚合函数。`GROUP BY` 把相同 `proto` 的行合并成一组，每组输出一行。', task: '统计 `status = \'allowed\'` 的记录：按 `proto` 分组，返回 `proto`、每组条数 `n`（COUNT(*)）与流量总和 `total`（SUM(bytes)），按 `total` 从大到小排列并提交结果。', hints: ['聚合查询结构：`SELECT 分组列, COUNT(*) AS n, SUM(列) AS total FROM 表 WHERE ... GROUP BY 分组列 ORDER BY 别名 DESC`。', '在 GROUP BY 查询里，非聚合列必须出现在 GROUP BY 中；ORDER BY 可以引用 SELECT 的别名。', '完整查询：`' + sol2 + '`。'], answerToken: String(res2.rows[0][0]) };
  }

  function sqlStaff(rng, variant) {
    var names = sh(rng, ['lin', 'chen', 'zhao', 'sun', 'mu', 'qi', 'he', 'lu', 'gu', 'ming', 'tang', 'xue']).slice(0, 12);
    var depts = ['platform', 'security', 'data', 'ops', 'research'];
    var rows = names.map(function (n, i) {
      return [i + 1, n, depts[(i * 2 + gi(rng, 0, 1)) % depts.length], pick(rng, ['engineer', 'analyst', 'admin', 'intern', 'lead']), gi(rng, 12, 240), G.chance(rng, 0.8) ? 'yes' : 'no', gi(rng, 8, 32)];
    });
    var table = { name: 'staff', columns: ['id', 'name', 'dept', 'role', 'days', 'active', 'salary'], rows: rows };
    var t = variant % 3;
    if (t === 0) {
      var D = gi(rng, 40, 90);
      var sol = 'SELECT dept, COUNT(*) AS n, AVG(salary) AS avg_salary FROM staff WHERE active = \'yes\' AND days > ' + D + ' GROUP BY dept ORDER BY avg_salary DESC';
      var res = ZP.sql.run(sol, table);
      while (res.rows.length < 2 && D > 0) { D -= 15; sol = 'SELECT dept, COUNT(*) AS n, AVG(salary) AS avg_salary FROM staff WHERE active = \'yes\' AND days > ' + D + ' GROUP BY dept ORDER BY avg_salary DESC'; res = ZP.sql.run(sol, table); }
      return { table: table, solution: sol, tag: 'GROUP BY · AVG', title: '部门薪资画像', brief: '`staff` 表记录了部门、角色、上次改密天数、活跃状态与薪资（千元）。安全合规要求关注活跃且长期未改密的账号，按部门分组计算平均薪资。', task: '对 `active = \'yes\'` 且 `days > ' + D + '` 的员工按 `dept` 分组，返回 `dept`、人数 `n`（COUNT(*)）、平均薪资 `avg_salary`（AVG(salary)），按 `avg_salary` 从高到低排序并提交结果。', hints: ['结构：`SELECT dept, COUNT(*) AS n, AVG(salary) AS avg_salary FROM staff WHERE ... GROUP BY dept ORDER BY avg_salary DESC`。', '`AVG()` 会自动计算平均值；本引擎对结果保留两位小数。', '完整查询：`' + sol + '`。'], answerToken: String(res.rows[0][0]) };
    }
    if (t === 1) {
      var sol1 = "SELECT dept, SUM(salary) AS payroll FROM staff WHERE role != 'intern' GROUP BY dept ORDER BY payroll DESC LIMIT 1";
      var res1 = ZP.sql.run(sol1, table);
      return { table: table, solution: sol1, tag: 'GROUP BY · SUM', title: '最高薪资预算', brief: '实习生（intern）不计入正式薪资预算。需要按部门汇总正式员工薪资，并找出总额最高的部门。', task: '筛选 `role != \'intern\'` 的记录，按 `dept` 分组，返回 `dept` 与 `SUM(salary) AS payroll`，按 `payroll` 降序只取第 1 行并提交结果。', hints: ['分组求和：`SELECT dept, SUM(salary) AS payroll FROM staff WHERE role != \'intern\' GROUP BY dept ...`。', '分组后排序 `ORDER BY payroll DESC`，再 `LIMIT 1`。', '完整查询：`' + sol1 + '`。'], answerToken: String(res1.rows[0][0]) };
    }
    var sol2 = "SELECT DISTINCT dept FROM staff WHERE active = 'yes' ORDER BY dept ASC";
    var res2 = ZP.sql.run(sol2, table);
    return { table: table, solution: sol2, tag: 'DISTINCT', title: '活跃部门清单', brief: '`DISTINCT` 去除结果中的重复值。人力资源需要一份“至少有一名活跃员工”的部门清单，并按字母升序排列。', task: '查询 `active = \'yes\'` 的员工所在部门，使用 `DISTINCT` 去重，按 `dept` 升序排列并提交结果。', hints: ['去重关键词 `DISTINCT` 紧跟在 `SELECT` 后面：`SELECT DISTINCT dept FROM staff ...`。', '排序 `ORDER BY dept ASC` 可以省略 ASC，但写出来更清楚。', '完整查询：`' + sol2 + '`。'], answerToken: String(res2.rows[0][0]) };
  }

  function sqlSecrets(rng, variant) {
    var owners = ['root', 'ops', 'dev', 'sec'];
    var rows = [];
    for (var i = 0; i < 14; i++) {
      var revoked = i % 4 === 2 ? 1 : 0;
      var note = i % 3 === 0 ? 'temp cache' : (i % 5 === 0 ? 'temp mirror' : pick(rng, ['prod deploy', 'ci token', 'backup key', 'test fixture', 'legacy']));
      rows.push([i + 1, 'secret-' + G.pad(i + 1, 2), owners[i % owners.length], revoked, note, G.date(i * 6 + gi(rng, 0, 4)), 'K-' + G.hex(gi(rng, 4096, 65535), 4)]);
    }
    var table = { name: 'secrets', columns: ['id', 'name', 'owner', 'revoked', 'note', 'created', 'key'], rows: rows };
    var t = variant % 3;
    if (t === 0) {
      var sol = "SELECT key FROM secrets WHERE revoked = 0 AND note LIKE '%temp%' ORDER BY created DESC LIMIT 1";
      var res = ZP.sql.run(sol, table);
      return { table: table, solution: sol, tag: 'LIKE · ORDER BY', title: '临时密钥考古', brief: '`secrets` 表保存密钥名、所有者、是否吊销、备注与创建日期。最新一条未吊销、备注含 `temp` 的密钥可能就是攻击者留下的后门。', task: '筛选 `revoked = 0` 且 `note LIKE \'%temp%\'` 的记录，按 `created` 从新到旧排序，只取第一条的 `key` 并提交结果。', hints: ['模糊匹配：`note LIKE \'%temp%\'`，`%` 代表任意长度字符。', '排序 `ORDER BY created DESC`，取一条 `LIMIT 1`。', '完整查询：`' + sol + '`。'], answerToken: String(res.rows[0][0]) };
    }
    if (t === 1) {
      var owner = pick(rng, owners);
      var sol1 = "SELECT COUNT(*) FROM secrets WHERE owner = '" + owner + "' AND revoked = 0";
      var res1 = ZP.sql.run(sol1, table);
      return { table: table, solution: sol1, tag: 'COUNT · AND', title: '未吊销密钥盘点', brief: '按所有者统计仍然有效（未吊销）的密钥数量，是密钥轮换审计的常见查询。', task: '统计 `owner = \'' + owner + '\'` 且 `revoked = 0` 的密钥数量并提交结果。', hints: ['`SELECT COUNT(*) FROM secrets WHERE ...`。', "所有者是字符串，写成 `owner = '" + owner + "'`；吊销标记是数字 0。", '完整查询：`' + sol1 + '`。'], answerToken: String(res1.rows[0][0]) };
    }
    var owner2 = pick(rng, owners);
    var sol2 = "SELECT key FROM secrets WHERE revoked = 0 AND owner != '" + owner2 + "' ORDER BY created ASC LIMIT 1";
    var res2 = ZP.sql.run(sol2, table);
    return { table: table, solution: sol2, tag: 'LIKE · ORDER BY', title: '最老的未吊销密钥', brief: '除了指定所有者之外，最老的一条未吊销密钥是哪一条？按创建日期升序排列即可找到。', task: '找出 `revoked = 0` 且 `owner != \'' + owner2 + '\'` 的记录，按 `created` 升序取第一条的 `key` 并提交结果。', hints: ['不等于可以写 `!=` 或 `<>`；`ORDER BY created ASC LIMIT 1` 取最早的一条。', "条件：`WHERE revoked = 0 AND owner != '" + owner2 + "'`。", '完整查询：`' + sol2 + '`。'], answerToken: String(res2.rows[0][0]) };
  }

  function sqlAudit(rng, variant) {
    var users = ['lin', 'chen', 'zhao', 'sun', 'mu', 'qi', 'he', 'lu', 'gu', 'ming', 'tang', 'xue', 'feng', 'yan'];
    var actions = ['export', 'download', 'upload', 'delete', 'login'];
    var ipPool = ['10.0.2.4', '10.0.2.9', '10.0.0.5', '10.0.2.1', '10.0.2.7', '10.0.3.8'];
    var rows = users.map(function (u, i) {
      return [i + 1, u, actions[(i * 2 + gi(rng, 0, 1)) % 5], ipPool[gi(rng, 0, ipPool.length - 1)], gi(rng, 35, 99), gi(rng, 1, 90) * 100, G.date(gi(rng, 0, 75)), 'A-' + G.hex(gi(rng, 4096, 65535), 4)];
    });
    // make sure enough export/download rows exist
    rows[0][2] = 'export'; rows[1][2] = 'download'; rows[2][2] = 'export'; rows[3][2] = 'download'; rows[4][2] = 'export'; rows[5][2] = 'login';
    var table = { name: 'audit', columns: ['id', 'user', 'action', 'ip', 'risk', 'total', 'created', 'token'], rows: rows };
    var t = variant % 3;
    if (t === 0) {
      var ex = '10.0.0.5';
      var T = gi(rng, 35, 55);
      var sol = "SELECT token FROM audit WHERE (action = 'export' OR action = 'download') AND risk >= " + T + " AND ip != '" + ex + "' ORDER BY risk DESC, created ASC LIMIT 3";
      var res = ZP.sql.run(sol, table);
      while (res.rows.length < 3 && T > 0) { T -= 10; sol = "SELECT token FROM audit WHERE (action = 'export' OR action = 'download') AND risk >= " + T + " AND ip != '" + ex + "' ORDER BY risk DESC, created ASC LIMIT 3"; res = ZP.sql.run(sol, table); }
      return { table: table, solution: sol, tag: 'PRECEDENCE · ORDER BY', title: '审计表的秘密', brief: '`audit` 表记录了敏感操作、来源 IP、风险分、传输量与创建日期。SQL 中 `AND` 的优先级高于 `OR`，混用 OR 与 AND 时必须加括号。', task: '查询 `action` 为 `export` 或 `download`、`risk >= ' + T + '` 且 `ip != \'10.0.0.5\'` 的记录，按 `risk` 降序、`created` 升序取前 3 条，只返回 `token` 列并提交结果。', hints: ['必须加括号：`(action = \'export\' OR action = \'download\')`，否则 OR 的条件会被拆开。', '继续加 `AND risk >= ' + T + " AND ip != '10.0.0.5'`，多列排序：`ORDER BY risk DESC, created ASC`。", '完整查询：`' + sol + '`。'], answerToken: String(res.rows[0][0]) };
    }
    if (t === 1) {
      var T1 = gi(rng, 35, 60);
      var sol1 = 'SELECT action, COUNT(*) AS n, SUM(total) AS volume FROM audit WHERE risk >= ' + T1 + ' GROUP BY action ORDER BY volume DESC LIMIT 2';
      var res1 = ZP.sql.run(sol1, table);
      while (res1.rows.length < 2 && T1 > 0) { T1 -= 10; sol1 = 'SELECT action, COUNT(*) AS n, SUM(total) AS volume FROM audit WHERE risk >= ' + T1 + ' GROUP BY action ORDER BY volume DESC LIMIT 2'; res1 = ZP.sql.run(sol1, table); }
      return { table: table, solution: sol1, tag: 'GROUP BY · SUM', title: '操作类型风险榜', brief: '按操作类型分组，统计每个动作的高风险记录数与传输总量，并按总量降序排列。', task: '对 `risk >= ' + T1 + '` 的记录按 `action` 分组，返回 `action`、条数 `n`（COUNT(*)）、总量 `volume`（SUM(total)），按 `volume` 降序取前 2 行并提交结果。', hints: ['`GROUP BY action` 后，SELECT 中只能出现分组列或聚合函数。', '`SUM(total) AS volume` 定义别名后，可直接 `ORDER BY volume DESC`。', '完整查询：`' + sol1 + '`。'], answerToken: String(res1.rows[0][0]) };
    }
    var sol2 = "SELECT user, MAX(risk) AS top_risk FROM audit WHERE action != 'login' GROUP BY user ORDER BY top_risk DESC LIMIT 1";
    var res2 = ZP.sql.run(sol2, table);
    return { table: table, solution: sol2, tag: 'GROUP BY · MAX', title: '最高风险用户', brief: '排除普通登录后，按用户分组求最大风险分，找出风险最高的操作者。', task: '对 `action != \'login\'` 的记录按 `user` 分组，返回 `user` 与 `MAX(risk) AS top_risk`，按 `top_risk` 降序取第 1 行并提交结果。', hints: ['`MAX(risk)` 求每组最大值，用 `GROUP BY user` 分组。', "`WHERE action != 'login'` 要在分组之前过滤。", '完整查询：`' + sol2 + '`。'], answerToken: String(res2.rows[0][0]) };
  }
  G.sql = function (ctx) {
    var rng = ctx.rng;
    var families = [sqlLogins, sqlPackets, sqlStaff, sqlSecrets, sqlAudit];
    var fam = families[ctx.seq % 5];
    var variant = Math.floor(ctx.seq / 5);
    var spec = null, expected = null;
    for (var attempt = 0; attempt < 16; attempt++) {
      var r2 = ZP.makeRng(((ctx.id * 199 + attempt * 151) * 2654435761) >>> 0);
      var s = fam(r2, variant + attempt);
      try { var res = ZP.sql.run(s.solution, s.table); if (res.rows.length > 0) { expected = res; spec = s; break; } } catch (e) { /* retry */ }
    }
    if (!spec) { // deterministic fallback
      var r3 = ZP.makeRng(ctx.id + 91);
      spec = sqlLogins(r3, 0); expected = ZP.sql.run(spec.solution, spec.table);
    }
    var tables = ['logins', 'packets', 'staff', 'secrets', 'audit'];
    return L(pick(rng, ['查询终端', '数据废墟', '只取所需', '日志考古', '表与条件']) + ' · ' + spec.title, 'SQL · ' + spec.tag,
      spec.brief, spec.task, spec.hints, { table: spec.table, solution: spec.solution }, String(expected.rows[0][0]),
      'SQL 按逻辑顺序执行：FROM → WHERE → GROUP BY → 聚合 → SELECT → ORDER BY → LIMIT。本题在 `' + spec.table.name + '` 表（' + spec.table.rows.length + ' 行）上练习 `' + spec.tag + '`，结果共 ' + expected.rows.length + ' 行，第一行第一列是 ' + expected.rows[0][0] + '。');
  };

  /* ================================================================== *
   * regex rule families
   * ================================================================== */
  function randHex(rng, n, upper) {
    var chars = (upper ? '0123456789ABCDEF' : '0123456789abcdef').split('');
    var s = ''; for (var i = 0; i < n; i++) s += pick(rng, chars); return s;
  }
  function randLower(rng, n) { var s = ''; for (var i = 0; i < n; i++) s += String.fromCharCode(97 + gi(rng, 0, 25)); return s; }
  function randUpper(rng, n) { return randLower(rng, n).toUpperCase(); }
  function randAlnum(rng, n) { var s = ''; for (var i = 0; i < n; i++) s += pick(rng, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'.split('')); return s; }
  function rSamples(list) { return list.map(function (x) { return { text: x[0], match: x[1], label: x[2] || (x[1] ? '应匹配' : '应拦截') }; }); }
  var REGEX_FAMILIES = [
    function hexColor(rng) {
      var pos = [], neg = [];
      for (var i = 0; i < 3; i++) pos.push('#' + randHex(rng, 6, G.chance(rng, 0.5)));
      neg.push('#' + randHex(rng, 5), '#' + randHex(rng, 7), randHex(rng, 6) + '', '#' + randHex(rng, 5) + 'G', '#abc');
      return { short: 'HEX-COLOR', title: '十六进制颜色', flags: '', solution: '^#[0-9A-Fa-f]{6}$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行形如 `#RRGGBB` 的 6 位十六进制颜色值（大小写均可）。', hints: ['整行匹配用 `^` 与 `$`；十六进制字符是 `0-9`、`A-F`、`a-f`。', '`#` 在正则里不是特殊字符；重复次数用 `{6}` 指定。', '`^#[0-9A-Fa-f]{6}$`。'] };
    },
    function isoDate(rng) {
      var pos = ['2026-01-15', '2026-12-31', '2026-02-28', '2026-07-04'];
      var neg = ['2026-00-10', '2026-13-01', '2026-12-00', '2026-12-32', '2026/12/01', '26-12-01'];
      return { short: 'ISO-DATE', title: 'ISO 日期格式', flags: '', solution: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行 `YYYY-MM-DD` 格式的日期：月份 01–12，日期 01–31。', hints: ['年份用 `\\d{4}`；月份和日期要限制范围，不能直接 `\\d{2}`。', '月份：`0[1-9]|1[0-2]`；日期：`0[1-9]|[12]\\d|3[01]`，外层记得加括号。', '`^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$`。'] };
    },
    function logLevel(rng) {
      var lv = ['ERROR', 'WARN', 'FATAL'];
      var caseMix = function (w) { return G.chance(rng, 0.5) ? w.toLowerCase() : (G.chance(rng, 0.5) ? w : w.charAt(0) + w.slice(1).toLowerCase()); };
      var pos = lv.map(function (w) { return '2026-03-' + G.pad(gi(rng, 10, 28), 2) + ' ' + caseMix(w) + ' ' + pick(rng, ['disk full', 'retry limit reached', 'kernel panic', 'auth failed']); });
      var neg = ['2026-03-10 INFO all good', '2026-03-11 DEBUG cache hit', '2026-03-12 WARNING deprecated', 'errors were counted twice', '2026-03-13 preFATAL condition'];
      return { short: 'LOG-LEVEL', title: '日志级别高亮', flags: 'i', solution: '\\b(ERROR|WARN|FATAL)\\b', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '匹配日志中包含 `ERROR`、`WARN` 或 `FATAL` 单词的行（忽略大小写），但不要匹配 `WARNING`、`errors` 等更长单词的一部分。', hints: ['忽略大小写使用 `i` 标志；备选分支用 `(A|B|C)`。', '`\\b` 是单词边界：它可以防止匹配 `WARNING` 或 `errors` 里的片段。', '`\\b(ERROR|WARN|FATAL)\\b`，标志 `i`。'] };
    },
    function semver(rng) {
      var pos = ['v' + gi(rng, 0, 3) + '.' + gi(rng, 0, 12) + '.' + gi(rng, 0, 20), '' + gi(rng, 1, 5) + '.' + gi(rng, 0, 9) + '.' + gi(rng, 0, 9) + '-beta.' + gi(rng, 1, 9), 'v0.0.1-rc.2'];
      var neg = ['1.2', '1.2.3.4', 'v1.2.x', '1.2.3-', 'vv1.2.3', '1.2.3+build'];
      return { short: 'SEMVER', title: '语义化版本号', flags: '', solution: '^v?\\d+\\.\\d+\\.\\d+(-[a-z0-9.]+)?$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行语义化版本号：可选前缀 `v`，`主.次.修订` 三段数字，后可带 `-预发布标识`（小写字母、数字与点）。', hints: ['可选部分用 `?`：`v?` 表示 v 可有可无；点号要转义成 `\\.`。', '三段数字是 `\\d+\\.\\d+\\.\\d+`；预发布段为 `(-[a-z0-9.]+)?`。', '`^v?\\d+\\.\\d+\\.\\d+(-[a-z0-9.]+)?$`。'] };
    },
    function username(rng) {
      var pos = ['alice_01', 'root99', randLower(rng, 1) + randLower(rng, 5) + gi(rng, 10, 99), randLower(rng, 1) + randLower(rng, 4) + '_' + randLower(rng, 3)];
      var neg = ['1alice', 'Al_ice', 'ab', 'a' + randLower(rng, 12), 'user-name'];
      return { short: 'USERNAME', title: '用户名命名规范', flags: '', solution: '^[a-z][a-z0-9_]{3,11}$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行合法用户名：以小写字母开头，之后只能是小写字母、数字或下划线，总长度 4–12 位。', hints: ['第一位：`[a-z]`；后面 3–11 位：`[a-z0-9_]{3,11}`。', '总长度 4–12 = 首字母 1 位 + 后续 3–11 位；注意锚定整行。', '`^[a-z][a-z0-9_]{3,11}$`。'] };
    },
    function internalIp(rng) {
      var pos = ['10.' + gi(rng, 0, 250) + '.' + gi(rng, 0, 250) + '.' + gi(rng, 1, 250), '192.168.' + gi(rng, 0, 250) + '.' + gi(rng, 1, 250), '172.' + gi(rng, 16, 31) + '.' + gi(rng, 0, 250) + '.' + gi(rng, 1, 250)];
      var neg = ['8.8.8.8', '172.32.0.1', '172.15.0.1', '110.1.1.1', '192.169.1.1', '10x0x0x1'];
      return { short: 'PRIVATE-IP', title: '内网 IP 识别', flags: '', solution: '^(10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.)', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只匹配 RFC 1918 私有地址：`10.0.0.0/8`、`192.168.0.0/16`、`172.16.0.0/12`，不要匹配公网地址。', hints: ['私有地址分别以 `10.`、`192.168.`、`172.16.`–`172.31.` 开头。', '172 段第二位为 16–31：`1[6-9]|2\\d|3[01]`。', '`^(10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.)`。'] };
    },
    function jwtShape(rng) {
      var seg = function (n) { return randAlnum(rng, n); };
      var pos = [seg(8) + '.' + seg(10) + '.' + seg(12), seg(6) + '.' + seg(7) + '.' + seg(9)];
      var neg = [seg(8) + '.' + seg(10), seg(6) + '.' + seg(7) + '.' + seg(9) + '.' + seg(4), seg(6) + '=.' + seg(7) + '.' + seg(8), seg(6) + '..' + seg(8), seg(5) + '+.' + seg(6) + '.' + seg(7)];
      return { short: 'JWT-SHAPE', title: 'JWT 三段结构', flags: '', solution: '^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: 'JWT 由三段 Base64URL 字符串组成，用两个点号分隔。只放行恰好三段、每段非空且仅含字母数字、`_`、`-` 的字符串。', hints: ['Base64URL 字符集：`[A-Za-z0-9_-]`；注意 `-` 放在字符类最后或转义。', '三段之间是字面量点号 `\\.`；每段至少 1 个字符：`+`。', '`^[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+$`。'] };
    },
    function zpToken(rng) {
      var pos = ['ZP-' + G.pad(G.int(rng, 1, 999), 3) + '-' + randHex(rng, 4, true), 'ZP-1000-' + randHex(rng, 4, true)];
      var neg = ['ZP-42-A1B2', 'zp-042-a1b2', 'ZP-042-A1B', 'ZP-042-A1B2X', 'ZP-12345-A1B2'];
      return { short: 'ZP-TOKEN', title: '访问密钥格式', flags: '', solution: '^ZP-\\d{3,4}-[0-9A-F]{4}$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行形如 `ZP-XXX-XXXX` 的访问密钥：`ZP-`、3–4 位数字、`-`、4 位大写十六进制。', hints: ['数字 3–4 位：`\\d{3,4}`；大写十六进制 4 位：`[0-9A-F]{4}`。', '`-` 是普通字符，直接写即可；注意必须用 `^` 和 `$` 锁定整行。', '`^ZP-\\d{3,4}-[0-9A-F]{4}$`。'] };
    },
    function unionSelect(rng) {
      var pos = ['1 UNION SELECT password FROM users', 'x union   select 1,2,3', "admin' UNION SELECT banner FROM versions --"];
      var neg = ['reunion selected members', 'UNION ALL', 'SELECT * FROM unions', 'union-select', 'union of sets'];
      return { short: 'UNION-SQLI', title: 'UNION 注入检测', flags: 'i', solution: '\\bunion\\s+select\\b', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '匹配同时包含 `UNION` 与 `SELECT` 两个独立单词、中间至少一个空白的内容（忽略大小写）；不要匹配 `reunion selected` 或 `union-select`。', hints: ['忽略大小写使用标志 `i`；任意空白用 `\\s+`。', '在两个关键词两侧加 `\\b`，避免匹配 `reunion`、`selected` 等更长单词的一部分。', '`\\bunion\\s+select\\b`，标志 `i`。'] };
    },
    function liveKey(rng) {
      var pos = ['sk_live_' + randAlnum(rng, 16), 'sk_live_' + randAlnum(rng, 22)];
      var neg = ['sk_test_' + randAlnum(rng, 16), 'sk_live_short', 'sk_live_' + randAlnum(rng, 6) + '-bad', 'xsk_live_' + randAlnum(rng, 16), 'sk_live_' + randAlnum(rng, 5) + ' ' + randAlnum(rng, 8)];
      return { short: 'LIVE-KEY', title: 'API 密钥格式', flags: '', solution: '^sk_live_[A-Za-z0-9]{12,}$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行以 `sk_live_` 开头、后面紧跟至少 12 位字母数字的完整密钥（整行不能有空格、连字符等字符）。', hints: ['前缀固定为 `sk_live_`（下划线不是特殊字符）；后面是 `[A-Za-z0-9]{12,}`。', '`^` 与 `$` 确保整行都符合，`xsk_live_...`、带连字符或含空格的都会被拒绝。', '`^sk_live_[A-Za-z0-9]{12,}$`。'] };
    },
    function repeatedWord(rng) {
      var pos = ['the the', 'this is is a test', 'go go now', 'we we should patch'];
      var neg = ['the theme', 'is this it', 'one two three', 'the thief ran'];
      return { short: 'REPEAT-WORD', title: '重复单词检测', flags: 'i', solution: '\\b(\\w+)\\s+\\1\\b', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '匹配连续重复出现的同一个英文单词（忽略大小写），如 `the the` 或 `is is`；不要匹配只是前缀相同的单词（如 `the theme`）。', hints: ['用括号捕获一个单词：`(\\w+)`，再用反向引用 `\\1` 引用它。', '两个单词之间允许任意空白 `\\s+`；两侧加 `\\b` 防止只匹配单词的一部分。', '`\\b(\\w+)\\s+\\1\\b`，标志 `i`。'] };
    },
    function passwordPolicy(rng) {
      var mk = function () { return randUpper(rng, 1) + randLower(rng, 3) + gi(rng, 10, 99) + randLower(rng, 3); };
      var pos = [mk(), mk(), 'Z9yxwvut'];
      var neg = ['abcd1234', 'ABCD1234', 'Abcdefgh', 'Abcd123', 'Abcd 1234', 'Abcd1234!', '12345678'];
      return { short: 'PASSWORD', title: '密码强度策略', flags: '', solution: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[A-Za-z\\d]{8,}$', samples: rSamples(sh(rng, pos.map(function (x) { return [x, true]; }).concat(neg.map(function (x) { return [x, false]; })))), task: '只放行满足策略的密码：至少 8 位，仅由字母与数字组成，且必须同时包含小写字母、大写字母和数字。', hints: ['零宽正向先行断言 `(?=.*[a-z])` 检查“某处存在小写字母”，不消耗字符。', '依次用 `(?=.*[a-z])`、`(?=.*[A-Z])`、`(?=.*\\d)` 三个断言，再写 `[A-Za-z\\d]{8,}$`。', '`^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[A-Za-z\\d]{8,}$`。'] };
    }
  ];
  G.regex = function (ctx) {
    var rng = ctx.rng;
    var fam = REGEX_FAMILIES[ctx.seq % REGEX_FAMILIES.length];
    var spec = fam(rng);
    var data = { flags: spec.flags, solution: spec.solution, samples: spec.samples };
    var label = spec.flags ? '（标志：`' + spec.flags + '`）' : '（无标志）';
    return L(pick(rng, ['规则过滤器', '模式匹配', '正则工坊', '样本判别', '输入守卫']) + ' · ' + spec.title, 'REGEX · ' + spec.short,
      'WAF / 日志过滤器需要一条正则规则，对样本进行分类：匹配应匹配的全部样本，同时拒绝应拦截的全部样本。样本会随输入实时显示判定结果。',
      spec.task + label, spec.hints, data, 'RULE-' + G.hex(ctx.id, 3),
      '正则表达式按模式描述字符串，而不是枚举固定值。`^`、`$` 锚定整行，`\\d`、`\\w` 表示字符类，`{m,n}` 控制重复次数，`\\b` 表示单词边界，`?=` 是零宽先行断言。本题规则：`' + spec.solution + '`' + (spec.flags ? '（标志 ' + spec.flags + '）' : '') + '。');
  };

  /* ================================================================== *
   * sort lab
   * ================================================================== */
  G.sort = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var type = seq % 6;
    var count = ctx.chapter <= 10 ? gi(rng, 5, 6) : gi(rng, 6, 8);
    var items = [], order = 'asc', rule, titleBase, metricNote = '';
    var usedVal = {};
    var n = 0, guard = 0;
    if (type === 0) {
      order = G.chance(rng, 0.5) ? 'asc' : 'desc'; rule = '按数值' + (order === 'asc' ? '从小到大' : '从大到小') + '排列';
      titleBase = '数值排序'; while (items.length < count && guard++ < 300) { var v = gi(rng, 5, 99); if (!usedVal[v]) { usedVal[v] = 1; items.push({ id: 'v' + v, label: String(v), value: v }); } }
    } else if (type === 1) {
      order = 'asc'; rule = '按时间从早到晚排列'; titleBase = '时间线排序';
      while (items.length < count && guard++ < 300) { var sec = gi(rng, 1, 86399); if (!usedVal[sec]) { usedVal[sec] = 1; var hh = G.pad(Math.floor(sec / 3600), 2), mm = G.pad(Math.floor(sec % 3600 / 60), 2), ss = G.pad(sec % 60, 2); items.push({ id: 't' + sec, label: hh + ':' + mm + ':' + ss, metric: pick(rng, ['日志轮转', '边界扫描', '权限提升', '写入后门', '外传完成', '告警触发']), value: sec }); } }
    } else if (type === 2) {
      order = G.chance(rng, 0.5) ? 'asc' : 'desc'; rule = '按十六进制数值' + (order === 'asc' ? '从小到大' : '从大到小') + '排列'; titleBase = '寄存器排序';
      while (items.length < count && guard++ < 300) { var hv = gi(rng, 1, 4095); if (!usedVal[hv]) { usedVal[hv] = 1; items.push({ id: 'h' + hv, label: '0x' + G.hex(hv, 3), metric: 'dec ' + hv, value: hv }); } }
    } else if (type === 3) {
      order = G.chance(rng, 0.5) ? 'asc' : 'desc'; rule = '按数据量' + (order === 'asc' ? '从小到大' : '从大到小') + '排列'; titleBase = '流量包排序';
      while (items.length < count && guard++ < 300) { var kb = gi(rng, 3, 900) * 8; if (!usedVal[kb]) { usedVal[kb] = 1; var lab = kb >= 1024 ? (Math.round(kb / 102.4) / 10) + ' MB' : kb + ' KB'; items.push({ id: 's' + kb, label: lab, metric: 'packet ' + G.pad(items.length + 1, 2), value: kb }); } }
    } else if (type === 4) {
      order = 'desc'; rule = '按风险评分从高到低排列'; titleBase = '风险热榜';
      while (items.length < count && guard++ < 300) { var risk = gi(rng, 15, 99); if (!usedVal[risk]) { usedVal[risk] = 1; items.push({ id: 'r' + risk, label: 'node-' + G.pad(gi(rng, 1, 99), 2) + G.hex(risk, 2), metric: '风险评分 ' + risk, value: risk }); } }
      var seenLabels = {}; items.forEach(function (it) { if (seenLabels[it.label]) it.label = it.label + 'x'; seenLabels[it.label] = true; });
    } else {
      order = 'asc'; rule = '按 IP 最后一段的数值从小到大排列'; titleBase = '末段排序';
      while (items.length < count && guard++ < 300) { var last = gi(rng, 1, 254); if (!usedVal[last]) { usedVal[last] = 1; items.push({ id: 'i' + last, label: '10.0.8.' + last, metric: 'TTL 64', value: last }); } }
    }
    var sorted = ZP.sortOrder(items, order);
    var initial = null;
    for (var tr = 0; tr < 50 && !initial; tr++) { var cand = sh(rng, sorted); if (cand.join() !== sorted.join()) initial = cand; }
    if (!initial) initial = sorted.slice().reverse();
    var extra = seq < 6 ? 2 : seq < 14 ? 1 : 0;
    var pack = H.sortPack(items, initial, order, extra);
    var sortedLabels = pack.target.map(function (id) { return items.find(function (it) { return it.id === id; }).label; });
    return L(pick(rng, ['交换预算', '最小交换', '排序工坊', '次序重排', '卡片归位']) + ' · ' + titleBase, 'SORT LAB',
      '每次只能交换两张卡片的位置，交换预算只比理论最少交换次数多 ' + extra + ' 次。排序目标：' + rule + '。',
      rule + '，在 ' + pack.data.limit + ' 次交换内完成，然后提交序列。',
      ['先看当前每个位置上的卡片是否已经在最终位置；不在的，与它最终位置上的卡片交换。', '用循环交换法：把卡片直接送到它的最终位置，最少交换次数 = 元素数 − 循环节个数。', '目标顺序（从左到右）：' + sortedLabels.join('、') + '。'],
      pack.data, pack.token,
      '通过交换把排列变成目标顺序，最少交换次数等于 n − 循环节个数。本题 ' + items.length + ' 张卡片，规则是“' + rule + '”，理论最少 ' + pack.minSwaps + ' 次，预算 ' + pack.data.limit + ' 次。');
  };

  /* ================================================================== *
   * maze
   * ================================================================== */
  G.maze = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var keysWant = seq < 6 ? 0 : (seq < 14 ? (G.chance(rng, 0.55) ? 1 : 0) : (seq < 30 ? 1 : (G.chance(rng, 0.45) ? 2 : 1)));
    if (ctx.chapter >= 20) keysWant = 2;
    var size = seq < 4 ? 6 : seq < 12 ? 7 : seq < 25 ? 8 : 9;
    var slack = seq < 6 ? 4 : seq < 16 ? 3 : seq < 28 ? 2 : 1;
    for (var attempt = 0; attempt < 320; attempt++) {
      var r2 = ZP.makeRng(((ctx.id * 313 + attempt * 919 + 11) * 2654435761) >>> 0);
      var cols = size, rows = size;
      var grid = [];
      for (var y = 0; y < rows; y++) { var row = []; for (var x = 0; x < cols; x++) row.push((x === 0 || y === 0 || x === cols - 1 || y === rows - 1) ? '#' : '.'); grid.push(row); }
      var density = 0.18 + (keysWant * 0.02) + ((attempt % 4) * 0.018);
      for (var yy = 1; yy < rows - 1; yy++) for (var xx = 1; xx < cols - 1; xx++) {
        if (xx === 1 && yy === 1) continue;
        if (xx === cols - 2 && yy === rows - 2) continue;
        if (G.chance(r2, density)) grid[yy][xx] = '#';
      }
      var cells = [];
      for (var cy = 1; cy < rows - 1; cy++) for (var cx = 1; cx < cols - 1; cx++) if (grid[cy][cx] === '.') cells.push([cx, cy]);
      if (cells.length < 8 + keysWant * 2) continue;
      cells = sh(r2, cells);
      var kc = 0, dc = 0;
      var usedCells = { '1,1': true, [(cols - 2) + ',' + (rows - 2)]: true };
      function place(ch) {
        for (var t = 0; t < cells.length; t++) { var c = cells[(kc + dc + t) % cells.length]; var key = c[0] + ',' + c[1]; if (!usedCells[key]) { usedCells[key] = true; grid[c[1]][c[0]] = ch; return true; } }
        return false;
      }
      var ok = true;
      if (keysWant >= 1) { ok = place('1') && ok; ok = place('A') && ok; }
      if (keysWant >= 2) { ok = place('2') && ok; ok = place('B') && ok; }
      if (!ok) continue;
      grid[1][1] = 'S'; grid[rows - 2][cols - 2] = 'G';
      var lines = grid.map(function (r) { return r.join(''); });
      var spec = H.maze(lines, null);
      var sol = ZP.mazeSolve(spec);
      if (!sol) continue;
      var manhattan = (cols - 3) + (rows - 3);
      if (keysWant >= 1 && sol.length < manhattan + 2 + (keysWant - 1) * 3) continue;
      var limit = sol.length + slack;
      spec.limit = limit;
      return L(pick(rng, ['自动路径', '命令机器人', '地牢回廊', 'ROVER 程序', '钥匙与门']) + ' · ' + cols + '×' + rows + (keysWant ? ' · ' + keysWant + ' 钥匙' : ''), 'MAZE BOT',
        '你控制一台只执行 U/D/L/R 命令的机器人。地图用 ' + cols + '×' + rows + ' 网格表示，S 是起点、G 是出口；' + (keysWant ? '钥匙 `1`（或 `2`）必须先拾取，才能通过对应的门 `A`（或 `B`）；' : '没有钥匙，但墙壁会挡住去路；') + '撞墙、撞门或越界都会中止程序。',
        '用方向命令按钮或键盘方向键编写程序，让机器人到达出口 G。命令数不超过 ' + limit + ' 条。',
        ['先在网格上规划路线：' + (keysWant ? '注意必须先拿到钥匙再经过对应的门；' : '尽量贴着可行的最短路径走，') + '预算只比最短解多 ' + slack + ' 步。',
          keysWant ? 'BFS 搜索时要把“位置 + 已持有钥匙集合”作为状态；钥匙 ' + Array.from({ length: keysWant }, function (_, i) { return i + 1; }).join('、') + ' 分别打开门 ' + ['A', 'B'].slice(0, keysWant).join('、') + '。' : '网格最短路可用 BFS 计算；10 步左右就能到达出口。',
          '一条在预算内的程序：`' + sol + '`（长度 ' + sol.length + '，上限 ' + limit + '）。'],
        spec, sol,
        '状态空间 BFS 可以求解带墙、钥匙与门的迷宫机器人路径：状态 =（坐标，已持有钥匙集合）。本题 ' + cols + '×' + rows + (keysWant ? '、' + keysWant + ' 把钥匙' : '、无钥匙') + '，最短程序 ' + sol.length + ' 步，预算 ' + limit + ' 步。');
    }
    // fallback simple grid (should rarely be needed)
    var fbSpec = H.maze(['S....', '.##..', '....#', '#....', '....G'], null);
    var fbSol = ZP.mazeSolve(fbSpec) || 'RRRRDD';
    fbSpec.limit = fbSol.length + 4;
    return L(pick(rng, ['自动路径', '命令机器人']) + ' · 5×5', 'MAZE BOT', '你控制一台只执行 U/D/L/R 命令的机器人。S 是起点、G 是出口，碰到墙壁会中止程序。', '用方向命令按钮或键盘方向键编写程序，让机器人到达出口 G。命令数不超过 ' + fbSpec.limit + ' 条。', ['先沿最上面一行向右，再向下绕过墙体，最后向右下到达出口。', 'BFS 可求网格最短路；注意第 3 行最右侧是墙。', '一条可行程序：`' + fbSol + '`（长度 ' + fbSol.length + '，上限 ' + fbSpec.limit + '）。'], fbSpec, fbSol, '无钥匙迷宫用 BFS 即可求最短路径；本题 5×5，最短程序 ' + fbSol.length + ' 步，预算 ' + fbSpec.limit + ' 步。');
  };

  /* ================================================================== *
   * lights out
   * ================================================================== */
  G.lights = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var size = seq < 4 ? 3 : seq < 11 ? 4 : (seq % 3 === 0 ? 6 : 5);
    var n = size * size;
    var target = null;
    if (seq >= 6 && G.chance(rng, 0.45)) { target = []; for (var i = 0; i < n; i++) target.push(G.chance(rng, 0.35) ? 1 : 0); if (!target.some(Boolean)) target[gi(rng, 0, n - 1)] = 1; }
    var clicks = [];
    var count = Math.min(n, 3 + (seq % 4) + Math.floor(size / 2));
    while (clicks.length < count) { var c = gi(rng, 0, n - 1); if (clicks.indexOf(c) === -1) clicks.push(c); }
    var data = H.lights(size, clicks, target || null);
    // ensure initial differs from target (if the click set lies in the kernel, tweak)
    var guard = 0;
    while (JSON.stringify(data.initial) === JSON.stringify(data.target) && guard++ < 30) {
      var extra = gi(rng, 0, n - 1); if (clicks.indexOf(extra) === -1) clicks.push(extra); else clicks = clicks.filter(function (x) { return x !== extra; }); if (!clicks.length) clicks.push(extra);
      data = H.lights(size, clicks, target || null);
    }
    var clickCoords = data.solution.map(function (idx) { return '(' + (Math.floor(idx / size) + 1) + ',' + (idx % size + 1) + ')'; });
    var hasTarget = data.target.some(function (v) { return v; });
    return L(pick(rng, ['灯阵试炼', '熄灭矩阵', '交错灯格', '目标灯图', 'LIGHTS OUT']) + ' · ' + size + '×' + size, 'LIGHTS OUT',
      '每点击一盏灯，它自己以及上下左右相邻的灯都会翻转状态。' + (hasTarget ? '这一次不是全灭，而是要让灯阵变成给定的目标图案。' : '目标是让所有灯全部熄灭。'),
      hasTarget ? '点击灯格，使当前灯阵与目标图案完全一致。' : '点击灯格，让所有灯全部熄灭。',
      ['按同一格两次等于没按，因此每格只需决定“按或不按”；点击顺序不影响最终结果。', hasTarget ? '先比较当前灯阵与目标图案的差异（异或），再决定哪些格需要翻转。' : (size >= 5 ? '可以按行消去：确定第一行按法后，逐行点击下一行来熄灭上一行。' : '从亮灯最集中的行或列开始处理，注意每次点击会同时影响相邻灯。'),
        '一组可行点击（行,列，从 1 开始）：' + clickCoords.join('、') + '，共 ' + clickCoords.length + ' 次。'],
      data, 'LIGHTS-' + size + 'x' + size,
      '熄灯游戏是 GF(2) 上的线性方程组：每个格子对应一个变量（按 0 或 1 次），目标是让每个灯的状态等于期望值。本题 ' + size + '×' + size + '，' + (hasTarget ? '需要匹配目标图案' : '目标为全灭') + '，解包含 ' + data.solution.length + ' 次点击。');
  };

  /* ================================================================== *
   * mines (pre-verified library + dihedral symmetries)
   * ================================================================== */
  function transformCoord(r, c, n, k) {
    switch (k % 8) {
      case 0: return [r, c];
      case 1: return [c, n - 1 - r];
      case 2: return [n - 1 - r, n - 1 - c];
      case 3: return [n - 1 - c, r];
      case 4: return [r, n - 1 - c];
      case 5: return [n - 1 - r, c];
      case 6: return [c, r];
      default: return [n - 1 - c, n - 1 - r];
    }
  }
  G.mines = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var libs = (ZP.GEN_LIBS && ZP.GEN_LIBS.mines) || [];
    var maxIdx = Math.min(libs.length - 1, Math.floor((seq / 9) * (libs.length - 1)));
    var base = libs[Math.max(0, Math.min(libs.length - 1, maxIdx + (seq % 2)))];
    var k = (ctx.id + seq) % 8;
    var mines = base.mines.map(function (m) { return transformCoord(m[0], m[1], base.rows, k); });
    var start = transformCoord(base.start[0], base.start[1], base.rows, k);
    var data = { rows: base.rows, cols: base.cols, mines: mines, start: start };
    var sorted = mines.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var coords = sorted.map(function (m) { return '(' + (m[0] + 1) + ',' + (m[1] + 1) + ')'; });
    return L(pick(rng, ['污染扇区', '内存隔离', '被感染的行', '记忆雷区']) + ' · ' + base.rows + '×' + base.cols + ' · ' + mines.length + ' 污染', 'MEMORY MINES',
      '内存阵列中有 ' + mines.length + ' 个被污染的扇区。揭开安全格会显示它周围 8 格中有几个污染扇区；标记模式（或右键）用于隔离你认定的污染格。数字为 0 的格会自动展开一片安全区。',
      '推断全部 ' + mines.length + ' 个污染扇区并提交隔离区。',
      ['从已揭开的数字出发做约束传播：若某个数字周围的未确定格数等于该数字，它们全是污染；若已标记数等于数字，其余未确定格都安全。', '当两个相邻数字的未确定邻居几乎相同时，比较它们的差值可以锁定新的雷或安全格；点击污染格会触雷并重置阵列。', '污染坐标（行,列，从 1 开始）：' + coords.join('、') + '。'],
      data, 'MINES-' + ctx.id,
      '扫雷类推理本质上是约束满足：每个数字给出其 8 邻域内地雷数量的等式。逐格传播约束，必要时用反证或枚举检查。本题为 ' + base.rows + '×' + base.cols + ' 阵列、' + mines.length + ' 个污染扇区，起始安全格 (' + (start[0] + 1) + ',' + (start[1] + 1) + ')，无需猜测即可解出。');
  };

  /* ================================================================== *
   * pixel LSB
   * ================================================================== */
  G.pixel = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var dims = [[8, 10], [8, 12], [10, 12], [10, 14]][seq % 4];
    if (seq >= 20) dims = [[8, 12], [10, 12], [10, 14]][seq % 3];
    var rows = dims[0], cols = dims[1];
    var capacity = Math.floor(rows * cols / 8) - 4;
    var tokens = G.PASSCODES.filter(function (t) { return t.length >= 4 && t.length <= Math.min(8, capacity); });
    var token = pick(rng, tokens);
    var message = 'KEY:' + token;
    var channel = ['r', 'g', 'b'][gi(rng, 0, 2)];
    var order = seq % 3 === 2 ? 'col' : (seq % 5 === 3 ? 'col' : 'row');
    var data = H.pixelPack({ rows: rows, cols: cols, channel: channel, order: order, message: message, seed: ctx.id * 37 + 5 });
    var chName = { r: 'R', g: 'G', b: 'B' }[channel];
    return L(pick(rng, ['像素藏密', '最低位的秘密', '位平面幽灵', '颜色噪声']) + ' · ' + rows + '×' + cols, 'PIXEL LSB',
      '一张 ' + rows + '×' + cols + ' 的彩色噪点图。像素值的最低有效位（LSB）可以承载文字，而肉眼几乎看不出变化。秘密只藏在 R、G、B 其中一个通道里，读取方向（横向或纵向）也可能被做过手脚。',
      '找到正确的颜色通道与读取顺序，还原像素里的口令并提交。',
      ['依次切换 R、G、B 三个 LSB 位平面，并同时尝试“横向读取”和“纵向读取”；可读的位流通常以 `KEY:` 开头。', '正确通道是 ' + chName + ' 通道；如果横向读出乱码，就切换读取顺序。', '正确组合：' + chName + ' 通道 + ' + (order === 'row' ? '横向' : '纵向') + '读取，读数为 `' + message + '`。'],
      data, token,
      'LSB 隐写把消息比特写入像素颜色值的最低位，每个通道都可独立承载信息。本题 ' + rows + '×' + cols + ' 像素共 ' + (rows * cols) + ' 个可隐藏比特；消息 `' + message + '` 被写入 ' + chName + ' 通道，并按' + (order === 'row' ? '行优先' : '列优先') + '顺序排列。');
  };

  /* ================================================================== *
   * choice: liar / suspect + incident triage
   * ================================================================== */
  G.choice = function (ctx) {
    var rng = ctx.rng, variant = ctx.seq % 2;
    if (variant === 0) {
      var pool = ['KESTREL', 'ORION', 'VESPER', 'ATLAS', 'LYRA', 'ONYX', 'VEGA', 'RIGEL', 'CASTOR', 'MIRA'];
      for (var attempt = 0; attempt < 80; attempt++) {
        var names = sh(rng, pool).slice(0, 3);
        var culprit = gi(rng, 0, 2);
        var stat = [];
        for (var i = 0; i < 3; i++) {
          var form = G.chance(rng, 0.5) ? 'innocent' : 'insider';
          var target;
          if (i === culprit) {
            // statement must be false
            if (form === 'innocent') target = culprit; else target = (culprit + gi(rng, 1, 2)) % 3;
          } else {
            // statement must be true
            if (form === 'innocent') { var cands = [0, 1, 2].filter(function (x) { return x !== culprit; }); target = pick(rng, cands); }
            else target = culprit;
          }
          stat.push({ form: form, target: target, truth: (form === 'innocent') ? (target !== culprit) : (target === culprit) });
        }
        // check uniqueness: for every hypothesis c, require exactly statement[c] false and all others true
        var valid = [];
        for (var h = 0; h < 3; h++) {
          var good = true;
          for (var k = 0; k < 3; k++) {
            var truth = stat[k].form === 'innocent' ? (stat[k].target !== h) : (stat[k].target === h);
            if (k === h) { if (truth !== false) good = false; }
            else if (truth !== true) good = false;
          }
          if (good) valid.push(h);
        }
        if (valid.length !== 1 || valid[0] !== culprit) continue;
        var codes = names.map(function (n, idx) { return n.charAt(0) + '-' + G.pad(gi(rng, 100, 999), 3); });
        var options = names.map(function (n, idx) {
          var s = stat[idx];
          return { id: n.toLowerCase(), title: n, sub: '权限口令 ' + codes[idx], tag: '嫌疑 0' + (idx + 1), lines: ['“' + names[s.target] + (s.form === 'innocent' ? ' 是无辜的。' : ' 就是内鬼。') + '”'] };
        });
        var data = { evidence: ['三人中恰有一名内鬼。', '只有内鬼说假话；另外两人都说真话。'], options: options, answer: names[culprit].toLowerCase() };
        return L(pick(rng, ['谁在说谎', '三人的证词', '内鬼指认', '真假之间']) + ' · ' + names[culprit], 'LOGIC SUSPECTS',
          '三名嫌疑人各说了一句话。已确认：三人中恰有一名内鬼，而且只有内鬼说假话，另外两人都说真话。逐一代入假设，找出唯一自洽的结论。',
          '根据三人的发言判断谁是内鬼，选中对应嫌疑人并提交判定。',
          ['逐个假设某人是内鬼：他的发言必须为假，另外两人的发言必须为真；有矛盾就排除。', '注意“X 是无辜的”等价于“X 不是内鬼”；“X 就是内鬼”与“X 是无辜的”真假相反。', '唯一自洽的结论：' + names[culprit] + ' 是内鬼（权限口令 ' + codes[culprit] + '）。'],
          data, codes[culprit],
          '这类“骑士与无赖”逻辑题用穷举假设即可：对每个嫌疑人假设其为内鬼，检查所有陈述的真假是否与规则一致；唯一不矛盾的假设就是答案。本题内鬼 ' + names[culprit] + '，口令 ' + codes[culprit] + '。');
      }
    }
    // incident triage
    var hosts = [G.ip(rng, [10, 0, gi(rng, 2, 9), gi(rng, 2, 60)]), G.ip(rng, [10, 0, gi(rng, 2, 9), gi(rng, 61, 120)]), G.ip(rng, [10, 0, gi(rng, 2, 9), gi(rng, 121, 180)]), G.ip(rng, [10, 0, gi(rng, 2, 9), gi(rng, 181, 240)])];
    var guiltyIdx = gi(rng, 0, 3);
    var c2 = '198.51.100.' + gi(rng, 5, 80), backup = '203.0.113.' + gi(rng, 10, 90);
    var sizeGB = gi(rng, 12, 46), bkStart = '0' + gi(rng, 1, 4) + ':00', bkEnd = bkStart.slice(0, 1) + G.pad(Number(bkStart.slice(2, 3)) + 2, 2) + ':10';
    var gHours = gi(rng, 4, 9);
    var snippets = [
      { title: hosts[0], sub: '→ ' + c2 + ':443 · ' + sizeGB + '.4 GB · 持续 ' + gHours + ' 小时', lines: ['TLS 指纹未知', '不在备份白名单内', '夜间持续高带宽出站'], tag: 'NODE-01' },
      { title: hosts[1], sub: '→ 10.0.0.2:53 · 18 MB · 15 分钟', lines: ['内部 DNS 查询', '数据量与缓存同步一致', '没有外部目的地址'], tag: 'NODE-02' },
      { title: hosts[2], sub: '→ ' + backup + ':443 · ' + gi(rng, 2, 4) + '.' + gi(rng, 1, 9) + ' GB · ' + bkStart + '–' + bkEnd, lines: ['证书匹配备份服务', '白名单允许', '发生在备份窗口内'], tag: 'NODE-03' },
      { title: hosts[3], sub: '→ ' + c2 + ':22 · 400 MB · 0 字节送达', lines: ['连接被防火墙阻断', '无实际出站数据', '仅一次失败握手'], tag: 'NODE-04' }
    ];
    var optOrder = sh(rng, [0, 1, 2, 3]);
    var options = optOrder.map(function (idx) { var s = snippets[idx]; return { id: 'h' + idx, title: s.title, sub: s.sub, lines: s.lines, tag: s.tag }; });
    var data2 = {
      evidence: [
        '防火墙白名单只允许备份服务器 ' + backup + ' 的 443 端口在备份窗口 ' + bkStart + '–' + bkEnd + ' 内通信；' + c2 + ' 是已知 C2 地址，禁止连接。',
        '备份窗口内允许约 2–4 GB 加密备份流量，证书指纹必须匹配备份服务；被阻断的连接没有任何数据送达。',
        '内部 DNS 查询流量很小，且目的地址位于内网。'
      ],
      options: options, answer: 'h' + guiltyIdx
    };
    return L(pick(rng, ['隧道猎手', '出站异常', '谁是内鬼主机', '流量审判']) + ' · ' + hosts[guiltyIdx], 'INCIDENT TRIAGE',
      '安全运营中心收到四台主机的出站摘要与三条情报。只有一台主机正在通过外部隧道外传数据；其他流量要么符合业务白名单，要么被阻断，要么只是正常内部解析。',
      '阅读证据与主机摘要，选出正在外传数据的主机并提交判定。',
      ['先对照白名单：只有 ' + backup + ' 在备份窗口 ' + bkStart + '–' + bkEnd + ' 内且证书匹配的流量才合法；' + c2 + ' 是黑名单地址。', '被防火墙阻断的连接没有数据送达；DNS 查询目的在内网且流量很小。', '外传主机是 ' + hosts[guiltyIdx] + '：它持续向已知 C2 ' + c2 + ' 的 443 端口发送 ' + sizeGB + '.4 GB，且 TLS 指纹未知。'],
      data2, hosts[guiltyIdx],
      '异常出站检测要综合目的地址信誉、流量大小、持续时间、TLS 指纹和业务时间窗。本题只有 ' + hosts[guiltyIdx] + ' 同时满足“流向黑名单 C2、流量异常大、指纹未知、不在备份窗口”等特征。');
  };

  /* ================================================================== *
   * nonogram
   * ================================================================== */
  G.nonogram = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var size = seq < 6 ? 5 : seq < 14 ? 6 : (seq % 3 === 0 ? 8 : 7);
    var rows = size, cols = size;
    var bits = new Array(rows * cols).fill(0);
    var style = seq % 4;
    if (style === 0) {
      // random pattern with mirror symmetry
      for (var r = 0; r < rows; r++) for (var c = 0; c < Math.ceil(cols / 2); c++) { var v = G.chance(rng, 0.58) ? 1 : 0; bits[r * cols + c] = v; bits[r * cols + (cols - 1 - c)] = v; }
    } else if (style === 1) {
      // random sparse/full noise, force at least one empty line and one full-ish line
      for (var i = 0; i < bits.length; i++) bits[i] = G.chance(rng, 0.5) ? 1 : 0;
    } else if (style === 2) {
      // frame + diagonal / X
      for (var r2 = 0; r2 < rows; r2++) for (var c2 = 0; c2 < cols; c2++) if (r2 === 0 || c2 === 0 || r2 === rows - 1 || c2 === cols - 1 || r2 === c2 || r2 + c2 === cols - 1) bits[r2 * cols + c2] = 1;
      if (seq % 2 === 1) for (var k = 1; k < size - 1; k++) bits[k * cols + k] = 0;
    } else {
      // diamond
      var mid = (size - 1) / 2;
      for (var r3 = 0; r3 < rows; r3++) for (var c3 = 0; c3 < cols; c3++) if (Math.abs(r3 - mid) + Math.abs(c3 - mid) <= Math.floor(size / 2)) bits[r3 * cols + c3] = 1;
    }
    // guarantee at least one filled and one empty line in both directions
    function lineOk(b) { var runs = ZP.nonogramRuns(b); return runs.length > 0; }
    function rowBits(r) { return bits.slice(r * cols, (r + 1) * cols); }
    function colBits(c) { var a = []; for (var r = 0; r < rows; r++) a.push(bits[r * cols + c]); return a; }
    var hasFilledRow = false, hasEmptyRow = false, hasFilledCol = false, hasEmptyCol = false;
    for (var r4 = 0; r4 < rows; r4++) { if (lineOk(rowBits(r4))) hasFilledRow = true; else hasEmptyRow = true; }
    for (var c4 = 0; c4 < cols; c4++) { if (lineOk(colBits(c4))) hasFilledCol = true; else hasEmptyCol = true; }
    if (!hasFilledRow) bits[0] = 1; if (!hasFilledCol) bits[1 * cols + 1] = 1;
    if (!hasEmptyRow) bits[(rows - 1) * cols] = 0; if (!hasEmptyCol) bits[cols - 1] = 0;
    var clues = ZP.nonogramClues(rows, cols, bits);
    var art = []; for (var rr = 0; rr < rows; rr++) { var line = ''; for (var cc = 0; cc < cols; cc++) line += bits[rr * cols + cc] ? '#' : '·'; art.push(line); }
    return L(pick(rng, ['数织像素画', '行列线索', '黑白拼图', 'Picross 谜题']) + ' · ' + size + '×' + size, 'NONOGRAM',
      '数织（Nonogram）在每行左侧与每列上方给出连续填色块的长度序列。例如 `3 1` 表示该行依次有 3 个连续填色格、至少 1 个空格、再 1 个填色格。任何满足全部行列线索的图案都算正确。',
      '点击格子循环切换：空白 → 填色 → 标记 ×，还原出满足所有行列线索的图案，然后提交。',
      ['先找线索只有一个数字或数字总和接近边长的行列；线索 `0` 表示整行/列为空。', '数字表示连续块长度，块与块之间至少隔一个空格；标记 × 只是辅助，不计入图案。', '完整图案（# 为填色，· 为空白）：' + art.join(' / ') + '。'],
      clues, 'NONO-' + size + 'x' + size,
      '数织是二进制图像约束谜题：每行的连续块长度必须与左线索一致，每列必须与上线索一致。行列线索共同限制后通常可唯一确定图案；本题 ' + size + '×' + size + ' 的答案是 ' + art.join(' / ') + '。');
  };

  /* ================================================================== *
   * alphametic
   * ================================================================== */
  G.alphametic = function (ctx) {
    var rng = ctx.rng;
    var libs = (ZP.GEN_LIBS && ZP.GEN_LIBS.alphametic) || [];
    var src = libs[ctx.seq % libs.length];
    var spec = { addends: src.addends.slice(), result: src.result, solution: {} };
    Object.keys(src.solution).forEach(function (k) { spec.solution[k] = src.solution[k]; });
    var resultNum = spec.result.split('').map(function (ch) { return spec.solution[ch]; }).join('');
    var mappingText = Object.keys(spec.solution).sort().map(function (k) { return k + '=' + spec.solution[k]; }).join('，');
    var lead = spec.result.charAt(0);
    return L(pick(rng, ['字母算式', '密码算术', '每个字母一个数字', '竖式密码']) + ' · ' + spec.addends.join('+') + '=' + spec.result, 'ALPHAMETIC',
      '算式中的每个字母代表 0–9 中一个不同的数字，相同字母代表相同数字，不同字母不能共用数字。首位字母不能为 0。解出整个竖式。',
      '为每个字母分配一个互不相同的数字，使等式 `' + spec.addends.join(' + ') + ' = ' + spec.result + '` 成立。任意满足条件的分配都会被接受。',
      ['从个位开始看：个位相加的个位数必须等于结果个位，进位最多为 1（两数相加）或 2（三数相加）。', '首位字母 ' + lead + ' 不能为 0；结合最高位的进位可以缩小它的范围。', '一组解：' + mappingText + '（结果 = ' + resultNum + '）。'],
      spec, resultNum,
      '字母算式（cryptarithm）是带进位约束的排列问题：不同字母对应不同数字，按列从低位到高位处理进位可以大幅剪枝。本题共 ' + Object.keys(spec.solution).length + ' 个字母，结果为 ' + resultNum + '。');
  };

  /* ================================================================== *
   * zebra / logic grid
   * ================================================================== */
  G.zebra = function (ctx) {
    var rng = ctx.rng;
    var libs = (ZP.GEN_LIBS && ZP.GEN_LIBS.zebra) || [];
    var src = libs[ctx.seq % libs.length];
    var data = JSON.parse(JSON.stringify(src));
    // vary the order of people so the row order is not always the canonical position order
    var order = sh(rng, [0, 1, 2, 3]);
    var oldPeople = data.people.slice();
    data.people = order.map(function (i) { return oldPeople[i]; });
    // reorder clues display order; keep the same semantics (left/attrLeft refer to the original order, not display order)
    data.clues = sh(rng, data.clues);
    var sol = data.solution;
    var firstPerson = data.people[0];
    return L(pick(rng, ['逻辑网格', '四人的秘密', '谁是谁', '线索矩阵']) + ' · ' + data.attrs[0].values[0], 'LOGIC GRID',
      '四个人排成一列（从左到右或从上到下依次为：' + data.people.join('、') + '）。每人有一个唯一的角色和一个唯一的工具。线索中的“排在前面”按这个顺序比较。',
      '点击每个人下方的属性按钮循环切换取值，使每个类别的四个值各用一次并满足全部线索，然后验证推理。',
      ['先处理直接指定“某人的某属性是某值”或“不是某值”的线索，再用排除法填表。', '先假设一个配对，然后检查位置线索（排在前/后）与交叉线索（角色与工具同属一人）是否产生矛盾。', '一个确定的配对：' + firstPerson + ' 的角色是“' + sol[firstPerson].role + '”，工具是“' + sol[firstPerson].tool + '”。'],
      data, 'LOGIC-' + G.hex(ctx.id, 3),
      '逻辑网格（Zebra Puzzle）通过多组一一对应的属性和线索做约束推理：每个类别内不能重复，每条线索必须为真。本题有 4 人 × 2 个属性，共 (4!)² = 576 种初始分配，线索集合唯一确定答案。');
  };

  /* ================================================================== *
   * circuit
   * ================================================================== */
  G.circuit = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var inCount = seq < 6 ? 3 : (seq < 20 ? 4 : 5);
    var inputs = ['A', 'B', 'C', 'D', 'E'].slice(0, inCount);
    var gateCount = seq < 6 ? 4 : seq < 18 ? 6 : (seq % 3 === 0 ? 8 : 7);
    var outCount = seq < 8 ? 1 : 2;
    var types = ['AND', 'OR', 'XOR', 'NOT', 'NAND', 'NOR', 'XNOR'];
    for (var attempt = 0; attempt < 60; attempt++) {
      var r2 = ZP.makeRng(((ctx.id * 241 + attempt * 733 + 3) * 2654435761) >>> 0);
      var gates = [], pool = inputs.slice();
      for (var g = 0; g < gateCount; g++) {
        var type = pick(r2, types);
        var arity = type === 'NOT' ? 1 : 2;
        var ins = [];
        for (var k = 0; k < arity; k++) { var src = pick(r2, pool); var tries = 0; while (arity === 2 && k === 1 && src === ins[0] && tries++ < 20) src = pick(r2, pool); ins.push(src); }
        var id = 'g' + (g + 1);
        gates.push({ id: id, type: type, in: ins });
        pool.push(id);
      }
      var outputs = [];
      var usedOut = {};
      for (var o = 0; o < outCount; o++) {
        var osrc = pick(r2, gates.slice(Math.max(0, gates.length - 4)).map(function (x) { return x.id; }));
        if (usedOut[osrc]) { var alt = gates.map(function (x) { return x.id; }).filter(function (x) { return !usedOut[x]; }); osrc = pick(r2, alt); }
        usedOut[osrc] = true;
        outputs.push({ name: outCount === 1 ? 'LAMP' : ('OUT_' + String.fromCharCode(65 + o)), src: osrc, target: G.chance(r2, 0.5) ? 1 : 0 });
      }
      var spec = { inputs: inputs, gates: gates, outputs: outputs };
      var any = null, sol = null;
      for (var mask = 0; mask < (1 << inCount); mask++) {
        var asg = {}; for (var ii = 0; ii < inCount; ii++) asg[inputs[ii]] = !!(mask & (1 << ii));
        var ev = ZP.circuitEval(spec, asg);
        if (ev.ok) { sol = asg; if (any === null) any = asg; if (mask !== 0) break; }
      }
      if (!sol) continue;
      // avoid the all-zero assignment being a valid solution for most generated levels (make the player work)
      var zero = {}; inputs.forEach(function (n) { zero[n] = false; });
      var zeroOk = ZP.circuitEval(spec, zero).ok;
      if (zeroOk && attempt < 40) { outputs[outputs.length - 1].target = outputs[outputs.length - 1].target ? 0 : 1; var chk = ZP.solveCircuit(spec); if (!chk) continue; sol = chk; zeroOk = ZP.circuitEval(spec, zero).ok; if (zeroOk) continue; }
      var targetsText = outputs.map(function (o) { return o.name + '=' + o.target; }).join('、');
      var solText = inputs.map(function (n) { return n + '=' + (sol[n] ? 1 : 0); }).join('、');
      return L(pick(rng, ['逻辑门迷宫', '电路接线', '布尔炼金', '信号通路', '门与开关']) + ' · ' + gateCount + ' 门', 'LOGIC CIRCUIT',
        '电路由输入开关和逻辑门组成：AND 全 1 才输出 1；OR 有 1 即输出 1；NOT 取反；XOR 两输入不同输出 1；NAND/NOR/XNOR 分别是 AND/OR/XOR 的取反。信号从左向右传播。',
        '点击左侧输入开关，使所有输出满足目标：' + targetsText + '，然后通电测试。',
        ['从输出往前推：先看最后一级门需要什么输入才能得到目标值。', '多个输出必须同时满足；如果修改一个开关破坏了另一个输出，尝试用真值表枚举 ' + (1 << inCount) + ' 种输入组合。', '一组满足条件的输入：' + solText + '。'],
        spec, 'LOGIC-' + G.hex(ctx.id, 3),
        '组合逻辑电路没有记忆，输出完全由当前输入与门电路决定。' + inCount + ' 个输入只有 2^' + inCount + ' = ' + (1 << inCount) + ' 种组合，可以直接枚举验证。本题含 ' + gateCount + ' 个门、' + outCount + ' 个输出，目标 ' + targetsText + '，一组解为 ' + solText + '。');
    }
    // fallback (should not be reached)
    var fb = { inputs: ['A', 'B'], gates: [{ id: 'g1', type: 'AND', in: ['A', 'B'] }, { id: 'g2', type: 'NOT', in: ['A'] }, { id: 'g3', type: 'OR', in: ['g1', 'g2'] }], outputs: [{ name: 'LAMP', src: 'g3', target: 1 }] };
    return L(G.title('逻辑门迷宫'), 'LOGIC CIRCUIT', '设置输入使灯亮。', '使 LAMP=1。', ['A=0 时非门输出 1，或门就会亮。', '让 A=0、B 任意。', 'A=0 即可。'], fb, 'LOGIC-FB', '组合逻辑可直接枚举输入组合。');
  };

  /* ================================================================== *
   * gauntlet (multi-stage boss): composes stages from the generators above
   * ================================================================== */
  G.gauntlet = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var pool = ['cipher', 'hamming', 'radix', 'decode', 'checksum', 'dns', 'route', 'subnet', 'regex', 'sort', 'nonogram', 'alphametic', 'zebra', 'sequence', 'pixel', 'ports', 'shell', 'sql', 'circuit', 'graph', 'maze', 'lights', 'mines', 'mastermind'];
    var chosen = [];
    var guard = 0;
    while (chosen.length < 3 && guard++ < 100) {
      var e = pick(rng, pool);
      if (chosen.indexOf(e) === -1) chosen.push(e);
    }
    // if the chapter is early, avoid the heaviest logic grids as first stage
    if (ctx.chapter <= 7) chosen[0] = pick(rng, ['cipher', 'decode', 'hamming', 'radix', 'checksum']);
    var stages = [];
    chosen.forEach(function (engine, i) {
      var subCtx = { id: ctx.id * 7 + i + 1, chapter: Math.min(20, ctx.chapter + i), pos: i * 8, seq: ctx.seq * 3 + i + 3, rng: ZP.makeRng(((ctx.id * 997 + i * 313 + 5) * 2654435761) >>> 0), engine: engine };
      var part = null, tries = 0;
      while (!part && tries++ < 6) {
        try { var p = G[engine](subCtx); if (p && p.data && p.answer != null) part = p; } catch (e) { part = null; }
        subCtx.seq += 1; subCtx.id += 1;
      }
      if (!part) { engine = 'cipher'; subCtx.engine = engine; subCtx.seq = ctx.seq * 6 + i + 1; part = G.cipher(subCtx); }
      stages.push({ engine: engine, label: part.title, prompt: part.task, data: part.data, answer: part.answer, accept: part.accept || [] });
    });
    var names = chosen.map(function (e) { return G.LEVEL_ENGINE_NAMES[e] || e; });
    return L(pick(rng, ['连战试炼', '三重门', 'Boss 突袭', '综合攻防', '节点守卫']) + ' · ' + names.join(' / '), 'BOSS GAUNTLET',
      '这一节点由三层防御串联而成：每突破一层，下一层的谜题会立即接管工作区。三个阶段分别来自不同机制，任何一次错误都会被计入本次会话；全部通过才算攻破节点。',
      '依次完成三个阶段的谜题：' + stages.map(function (s, i) { return '第 ' + (i + 1) + ' 阶段「' + s.label + '」'; }).join('，') + '。',
      ['每个阶段都有独立的任务提示显示在工作区顶部；先读懂当前阶段的规则，再动手。', '三个阶段分别考：' + stages.map(function (s, i) { return (i + 1) + '. ' + s.prompt; }).join('；') + '。', '按阶段顺序完成即可；每一阶段的答案就是该阶段谜题的题面要求，完成后会自动进入下一阶段。'],
      { stages: stages }, 'BOSS-' + G.hex(ctx.id, 4),
      '综合 Boss 关把多种机制串联起来：' + names.join(' → ') + '。真实入侵往往需要把编码、网络、逻辑与策略工具组合使用；本题共 3 个阶段，全部通过才能获得下一节点密钥。');
  };

})(typeof window !== 'undefined' ? window : globalThis);
