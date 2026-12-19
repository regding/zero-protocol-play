/* Chapter 05 · 数据废墟 DATA RUINS · nodes 049-060 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  var s57 = H.sortPack([
    { id: 'v42', label: '42', value: 42 }, { id: 'v8', label: '8', value: 8 },
    { id: 'v19', label: '19', value: 19 }, { id: 'v31', label: '31', value: 31 },
    { id: 'v7', label: '7', value: 7 }
  ], ['v19', 'v42', 'v7', 'v8', 'v31'], 'asc', 1);

  L({
    id: 49, title: '筛选登录记录', en: 'SQL: WHERE', engine: 'sql',
    brief: '数据库客户端已经连接。`logins` 表保存了登录审计：用户、来源 IP、结果和签发的 token。',
    task: '查询用户为 `root`、来源 IP 为 `10.0.0.5`、且 `result` 为 `success` 的记录，只返回 `token` 一列，提交查询结果。',
    hints: [
      '基本结构：`SELECT 列 FROM 表 WHERE 条件`。多个条件用 `AND` 连接。',
      '字符串要用单引号：`WHERE user = \'root\' AND result = \'success\' AND ip = \'10.0.0.5\'`。',
      '完整查询：`SELECT token FROM logins WHERE user = \'root\' AND result = \'success\' AND ip = \'10.0.0.5\'`。'
    ],
    data: {
      table: {
        name: 'logins',
        columns: ['id', 'user', 'ip', 'result', 'token'],
        rows: [
          [1, 'guest', '203.0.113.7', 'failed', 'NONE'],
          [2, 'root', '198.51.100.4', 'failed', 'NONE'],
          [3, 'root', '10.0.0.5', 'success', 'K9X2'],
          [4, 'admin', '203.0.113.7', 'failed', 'NONE'],
          [5, 'ops', '10.0.0.8', 'success', 'Z3R0']
        ]
      },
      solution: "SELECT token FROM logins WHERE user = 'root' AND result = 'success' AND ip = '10.0.0.5'"
    },
    answer: 'K9X2'
  });

  L({
    id: 50, title: '异常外联 Top 2', en: 'SQL: ORDER & LIMIT', engine: 'sql',
    brief: '`packets` 表记录了出站数据包。情报说，有两条发往 22 端口的大流量 TCP 记录最可疑。',
    task: '找出 `port = 22`、`proto = \'tcp\'` 且 `bytes > 5000` 的记录，按 `bytes` 从大到小排序，只取前 2 条，返回 `tag` 和 `bytes`。',
    hints: [
      '排序语法：`ORDER BY 列 DESC`；取前几条：`LIMIT 数字`，放在查询末尾。',
      '别忘了 `proto = \'tcp\'`：表里有一条 UDP 22 端口的干扰记录。',
      '`SELECT tag, bytes FROM packets WHERE port = 22 AND proto = \'tcp\' AND bytes > 5000 ORDER BY bytes DESC LIMIT 2`。'
    ],
    data: {
      table: {
        name: 'packets',
        columns: ['id', 'src', 'port', 'proto', 'bytes', 'tag'],
        rows: [
          [1, '10.0.1.5', 22, 'tcp', 4200, 'PKT-A'],
          [2, '10.0.1.8', 22, 'tcp', 8100, 'PKT-B'],
          [3, '10.0.1.9', 443, 'tcp', 9000, 'PKT-C'],
          [4, '10.0.1.7', 22, 'tcp', 6200, 'PKT-D'],
          [5, '10.0.1.2', 22, 'tcp', 5200, 'PKT-E'],
          [6, '10.0.1.3', 22, 'udp', 7000, 'PKT-F']
        ]
      },
      solution: "SELECT tag, bytes FROM packets WHERE port = 22 AND proto = 'tcp' AND bytes > 5000 ORDER BY bytes DESC LIMIT 2"
    },
    answer: 'PKT-B'
  });

  L({
    id: 51, title: 'SQL 注入过滤器', en: 'REGEX: SQLI', engine: 'regex',
    brief: 'WAF 需要一条规则识别 `DROP TABLE` 注入。它必须匹配各种空格与大小写，但不能误伤正常 SQL 或 `DROP TABLESPACE`。',
    task: '编写正则，使其匹配全部“恶意样本”，且不匹配任何“正常样本”，然后部署过滤器。',
    hints: [
      '需要处理任意数量的空白和大小写：`\\s+` 匹配空白，打开 `i` 标志可忽略大小写。',
      '`DROP TABLESPACE` 和 `DROP TABLEX` 也以 `drop` + 空白 + `table` 开头，需要在 `table` 后加单词边界。',
      '规则：`drop\\s+table\\b`，并启用 `i` 标志。'
    ],
    data: {
      flags: 'i', solution: 'drop\\s+table\\b',
      samples: [
        { text: 'SELECT * FROM users; DROP TABLE logs;--', match: true, label: '注入载荷 A' },
        { text: "admin' OR 1=1; drop   table audit --", match: true, label: '注入载荷 B' },
        { text: 'DROP TABLE sessions', match: true, label: '注入载荷 C' },
        { text: 'DROP TABLESPACE old_data', match: false, label: '表空间维护' },
        { text: 'DROP TABLEX logs', match: false, label: '非关键字表名' },
        { text: 'SELECT * FROM drop_table_log', match: false, label: '正常查询' },
        { text: 'UPDATE logs SET note = "table dropped"', match: false, label: '正常更新' }
      ]
    },
    answer: 'SQLI-BLOCK'
  });

  L({
    id: 52, title: '内网 IP 过滤器', en: 'REGEX: PRIVATE IP', engine: 'regex',
    brief: '日志里混着公网和内网地址。只有 RFC1918 私有地址应该被标记：`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`。',
    task: '编写正则，匹配所有内网 IP 样本，同时拒绝公网和边界外的地址。',
    hints: [
      '三类私有地址分别以 `10.`、`192.168.`、`172.16.`～`172.31.` 开头。',
      '172 段的第二位是 16–31：`1[6-9]`、`2\\d` 或 `3[01]`。',
      '可用：`^(10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.)`。'
    ],
    data: {
      flags: '', solution: '^(10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.)',
      samples: [
        { text: '10.0.0.7', match: true, label: '10/8 私网' },
        { text: '10.255.1.9', match: true, label: '10/8 边界' },
        { text: '192.168.1.20', match: true, label: '192.168/16 私网' },
        { text: '172.16.4.8', match: true, label: '172.16 私网' },
        { text: '172.31.255.1', match: true, label: '172.31 私网' },
        { text: '172.32.0.1', match: false, label: '172.32 公网' },
        { text: '172.15.0.1', match: false, label: '172.15 公网' },
        { text: '192.169.1.1', match: false, label: '192.169 公网' },
        { text: '110.1.1.1', match: false, label: '110 开头' },
        { text: '8.8.8.8', match: false, label: '公共 DNS' }
      ]
    },
    answer: 'INTERNAL-NET'
  });

  L({
    id: 53, title: '损坏的路由表', en: 'BIT REPAIR II', engine: 'bitlab',
    brief: '六个字节的口令被宇宙射线打成了乱码。好在每个字节都只坏了一位，目标口令是 `ROUTER`。',
    task: '逐个翻转错误的比特，让六个字节恢复成 `ROUTER` 的 ASCII 编码。',
    hints: [
      '当前预览是 `PNQtMB`，目标是 `ROUTER`。每个字节改一位就能到位。',
      '对照 ASCII：P(0x50)→R(0x52)，N(0x4E)→O(0x4F)，Q(0x51)→U(0x55)。',
      '从右往左数（从 0 开始），六个字节依次翻转第 1、0、2、5、3、4 位。'
    ],
    data: { mode: 'ascii', initial: [0x50, 0x4E, 0x51, 0x74, 0x4D, 0x42], target: 'ROUTER' },
    answer: 'ROUTER'
  });

  L({
    id: 54, title: '入侵时间线', en: 'ATTACK TIMELINE', engine: 'sequence',
    brief: '五条日志被打乱了。把它们按发生时间从早到晚排列，才能看清攻击者完整的入侵链。',
    task: '按时间先后依次选择五条日志，重建入侵链并校验。',
    hints: [
      '时间都在 `03:12` 到 `03:18` 之间，按 `时:分:秒` 排序。',
      '攻击从扫描开始，然后是拿权限、上传 webshell、连数据库，最后外传。',
      '顺序：03:12:51 扫描 → 03:13:28 提权 → 03:14:07 上传 webshell → 03:15:22 连接数据库 → 03:18:40 外传。'
    ],
    data: {
      kind: 'logs',
      items: [
        { id: 'l3', main: '03:15:22', text: 'webshell 连接内网数据库', meta: 'db-prod-02' },
        { id: 'l5', main: '03:18:40', text: '数据库内容被打包外传', meta: 'egress 18.4 GB' },
        { id: 'l4', main: '03:13:28', text: '利用上传漏洞获得 www-data 权限', meta: 'web-03' },
        { id: 'l2', main: '03:12:51', text: '边界防火墙记录首次端口扫描', meta: 'edge-fw' },
        { id: 'l1', main: '03:14:07', text: '攻击者上传 webshell 到 /uploads', meta: 'web-03' }
      ],
      solution: ['l2', 'l4', 'l1', 'l3', 'l5']
    },
    answer: 'EXFIL'
  });

  L({
    id: 55, title: '绿色通道', en: 'PIXEL LSB', engine: 'pixel',
    brief: '一张 8×10 的缩略图看起来只是普通噪点。但像素值的最低有效位（LSB）里，可能藏着不该存在的文字。',
    task: '切换颜色通道并读取位平面，找出隐藏在像素里的口令并提交。',
    hints: [
      'LSB 是每个颜色值的最低位。改动它只会让颜色变化 1/255，肉眼几乎看不出来。',
      '依次检查 R、G、B 三个通道的 LSB 平面，看看右侧解码出的文本。',
      '在 G 通道、横向读取时，位流会解出 `KEY:PRISM`。'
    ],
    data: H.pixelPack({ rows: 8, cols: 10, channel: 'g', order: 'row', message: 'KEY:PRISM', seed: 55 }),
    answer: 'PRISM'
  });

  L({
    id: 56, title: '沉睡的账号', en: 'SQL: COUNT', engine: 'sql',
    brief: '`staff` 表记录了员工角色和上次改密时间。安全基线要求：统计活跃、非访客、超过 90 天没改密的账号。',
    task: '用 `COUNT(*)` 统计 `active = \'yes\'`、`role != \'guest\'` 且 `days_since_reset > 90` 的账号数量，并提交查询结果。',
    hints: [
      '统计行数用 `SELECT COUNT(*) FROM staff WHERE ...`。',
      '不等于可以写 `!=` 或 `<>`。三个条件是 AND 关系。',
      '`SELECT COUNT(*) FROM staff WHERE active = \'yes\' AND role != \'guest\' AND days_since_reset > 90`，结果应为 4。'
    ],
    data: {
      table: {
        name: 'staff',
        columns: ['id', 'name', 'role', 'days_since_reset', 'active'],
        rows: [
          [1, 'lin', 'admin', 120, 'yes'],
          [2, 'chen', 'guest', 150, 'yes'],
          [3, 'zhao', 'analyst', 95, 'yes'],
          [4, 'sun', 'admin', 40, 'yes'],
          [5, 'mu', 'ops', 210, 'no'],
          [6, 'qi', 'ops', 134, 'yes'],
          [7, 'he', 'guest', 200, 'yes'],
          [8, 'lu', 'admin', 91, 'yes']
        ]
      },
      solution: "SELECT COUNT(*) FROM staff WHERE active = 'yes' AND role != 'guest' AND days_since_reset > 90"
    },
    answer: '4'
  });

  L({
    id: 57, title: '最少交换', en: 'SORTING SWAPS', engine: 'sort',
    brief: '五个数据块顺序乱了。每次只能交换两个块的位置，交换预算只有 4 次。',
    task: '将数据块按数值从小到大排列，交换次数不能超过上限，完成后提交序列。',
    hints: [
      '初始序列是 19、42、7、8、31，目标是 7、8、19、31、42。',
      '每次交换应尽量把数字直接送到它的最终位置。',
      '交换步骤：19↔7 → 42↔8 → 42↔31，共 3 次交换。'
    ],
    data: s57.data,
    answer: s57.token
  });

  L({
    id: 58, title: '管理员日志封印', en: 'CHECKSUM FORGE II', engine: 'checksum',
    brief: '管理员日志采用 8 位字节和校验。只要校验和一致，网关就会把这行伪造日志当成合法记录写入。',
    task: '拨动两个十六进制字符，使 `LOG:ADMIN:` + 后缀 的字节和等于目标校验和，然后注入数据包。',
    hints: [
      '先固定第一位为 `9`，只上下拨动第二位，观察实时校验和的变化。',
      '每拨动一次，校验和只增加或减少 1（模 256）。',
      '正确后缀是 `9F`。'
    ],
    data: H.checksumPack('LOG:ADMIN:', '9F', 'sum'),
    answer: '9F'
  });

  L({
    id: 59, title: '临时密钥考古', en: 'SQL: LIKE & LATEST', engine: 'sql',
    brief: '`secrets` 表里有六条密钥记录。最新一条未吊销、且备注含 `temp` 的密钥，就是攻击者留下的后门。',
    task: '筛选 `revoked = 0` 且 `note LIKE \'%temp%\'` 的记录，按 `created` 从新到旧排序，只取第一条的 `key` 并提交结果。',
    hints: [
      '模糊匹配：`note LIKE \'%temp%\'`；`%` 代表任意多个字符。',
      '排序用 `ORDER BY created DESC`，取一条用 `LIMIT 1`。',
      '`SELECT key FROM secrets WHERE revoked = 0 AND note LIKE \'%temp%\' ORDER BY created DESC LIMIT 1`，结果是 K-6606。'
    ],
    data: {
      table: {
        name: 'secrets',
        columns: ['id', 'name', 'owner', 'revoked', 'note', 'created', 'key'],
        rows: [
          [1, 'alpha', 'root', 0, 'temp cache', '2026-01-04', 'K-1101'],
          [2, 'beta', 'ops', 0, 'prod deploy', '2026-02-11', 'K-2202'],
          [3, 'gamma', 'root', 1, 'temp old', '2026-03-18', 'K-3303'],
          [4, 'delta', 'dev', 0, 'temp backup', '2026-04-02', 'K-4404'],
          [5, 'epsilon', 'root', 0, 'temp mirror', '2026-05-09', 'K-5505'],
          [6, 'zeta', 'ops', 0, 'temp staging', '2026-06-15', 'K-6606']
        ]
      },
      solution: "SELECT key FROM secrets WHERE revoked = 0 AND note LIKE '%temp%' ORDER BY created DESC LIMIT 1"
    },
    answer: 'K-6606'
  });

  L({
    id: 60, title: '隧道猎手', en: 'CHAPTER 05 CHECKPOINT', engine: 'choice',
    brief: '第五章结业考核。你拿到四台主机的出站摘要和三条情报，需要判断哪台主机正在通过外部隧道外传数据。',
    task: '阅读证据和主机摘要，选中正在外传数据的主机并提交判定。',
    hints: [
      '对照白名单：内部备份只允许连 `203.0.113.20`，而 `198.51.100.9` 是已知 C2 地址。',
      '`.30` 的 2.1 GB 发生在备份窗口内且证书匹配；`.44` 的连接被阻断，没有数据送达。',
      '`.14` 向黑名单地址持续发送 18.4 GB、TLS 指纹未知，且不在备份窗口内——它就是外传主机。'
    ],
    data: {
      evidence: [
        '防火墙白名单：203.0.113.20（内部备份）允许；198.51.100.9 是已知 C2 地址，禁止连接。',
        '备份窗口固定在 09:00–09:05，单次备份约 2 GB，且证书指纹与备份服务匹配。',
        'DNS 查询 12 MB 属于正常的解析缓存同步；到 198.51.100.9:22 的连接被边界防火墙阻断。'
      ],
      options: [
        { id: 'h14', title: '10.0.2.14', sub: '→ 198.51.100.9:443 · 18.4 GB · 持续 6 小时', tag: 'NODE-14', lines: ['TLS 指纹未知', '不在备份白名单内', '夜间持续高带宽出站'] },
        { id: 'h21', title: '10.0.2.21', sub: '→ 10.0.0.5:53 · 12 MB · 12 分钟', tag: 'NODE-21', lines: ['内部 DNS 查询', '数据量与缓存同步一致', '无外部目的地址'] },
        { id: 'h30', title: '10.0.2.30', sub: '→ 203.0.113.20:443 · 2.1 GB · 09:00–09:05', tag: 'NODE-30', lines: ['证书匹配备份服务', '白名单允许', '发生在备份窗口内'] },
        { id: 'h44', title: '10.0.2.44', sub: '→ 198.51.100.9:22 · 400 MB · 0 字节送达', tag: 'NODE-44', lines: ['连接被防火墙阻断', '无实际出站数据', '仅一次失败握手'] }
      ],
      answer: 'h14'
    },
    answer: '10.0.2.14'
  });

})(typeof window !== 'undefined' ? window : globalThis);
