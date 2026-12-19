/* Chapter 02 · 端口哨兵 NET SENTINELS · nodes 013-024 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 13, title: '第一张网段地图', en: 'NETWORK ADDRESS', engine: 'subnet',
    brief: '所有网络请求都从一张地址表开始。`192.168.1.77/24` 是你的第一个目标。',
    task: '根据 IP 和 CIDR 前缀，计算出它所在的网络地址并提交。',
    hints: [
      '`/24` 表示前 24 位是网络位，也就是前三个十进制段固定不变。',
      '网络地址的主机位全部置 0；`/24` 时最后一个段直接变成 0。',
      '前三段 `192.168.1` 保持不变，最后一段是 `0`。'
    ],
    data: { mode: 'calc', ip: '192.168.1.77', cidr: 24, ask: 'network' },
    answer: '192.168.1.0'
  });

  L({
    id: 14, title: '广播的尽头', en: 'BROADCAST ADDRESS', engine: 'subnet',
    brief: '主机 `10.0.5.130/26` 想给同网段所有人发消息。你必须先算出这个网段的广播地址。',
    task: '计算 `10.0.5.130/26` 的广播地址并提交。',
    hints: [
      '`/26` 表示最后一个字节里有 2 个主机位，每个子网有 2² = 4 个地址？再想想：一个字节 8 位，8−2=6 个网络位。',
      '最后一段的块大小是 2^(8−26+24) = 2^6 = 64。130 落在 128–191 这个块。',
      '网络地址是 10.0.5.128，广播地址是下一个块的前一个：10.0.5.191。'
    ],
    data: { mode: 'calc', ip: '10.0.5.130', cidr: 26, ask: 'broadcast' },
    answer: '10.0.5.191'
  });

  L({
    id: 15, title: '最低延迟路径', en: 'SHORTEST ROUTE', engine: 'graph',
    brief: '流量从网关 `GW` 出发，要抵达核心节点 `E`。每条链路旁的数字是延迟，单位为毫秒。',
    task: '从 `GW` 开始依次点击节点，找出一条总延迟最低的路径，然后校验路径。',
    hints: [
      '不要只数经过了几台设备；要把每条边的数字相加。',
      '经过 A 的路线至少是 11 ms；试试从 GW 走 B。',
      '最低延迟路径是 GW → B → D → E，总延迟 5+2+2=9。'
    ],
    data: {
      start: 'GW', target: 'E',
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 52, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '镜像站', x: 178, y: 76 },
        { id: 'B', label: 'B', sub: '日志库', x: 178, y: 300 },
        { id: 'C', label: 'C', sub: '跳板机', x: 330, y: 76 },
        { id: 'D', label: 'D', sub: '缓存', x: 330, y: 300 },
        { id: 'E', label: 'E', sub: '核心', x: 560, y: 190, type: 'target' }
      ],
      edges: [['GW', 'A', 2], ['GW', 'B', 5], ['A', 'C', 4], ['B', 'D', 2], ['C', 'D', 3], ['C', 'E', 6], ['D', 'E', 2]]
    },
    answer: '9'
  });

  L({
    id: 16, title: '未上锁的缓存', en: 'UNAUTHENTICATED CACHE', engine: 'ports',
    brief: '安全通报说，内网有一台内存缓存服务没有设置认证，任何人都能直接读写。找到它开放的端口。',
    task: '扫描端口并阅读 Banner，找出“无需认证”的内存缓存服务端口（或服务名）并提交。',
    hints: [
      '重点扫描常见的内存缓存/数据库端口：6379、11211、27017。',
      '6379 返回了 `Redis 7.0.11 · NO AUTH REQUIRED`；其他服务不是关闭就是需要认证。',
      '提交 `6379`（也可以填服务名 `REDIS`）。'
    ],
    data: {
      mode: 'scan', probes: 6,
      ports: [
        { port: 21, open: false }, { port: 22, open: true, service: 'SSH', banner: 'OpenSSH 9.3 · publickey only' },
        { port: 25, open: false }, { port: 53, open: false },
        { port: 3306, open: true, service: 'MySQL', banner: 'MySQL 8.0.36 · auth required' },
        { port: 3389, open: false }, { port: 5432, open: false },
        { port: 6379, open: true, service: 'Redis', banner: 'Redis 7.0.11 · NO AUTH REQUIRED' },
        { port: 8080, open: true, service: 'HTTP', banner: 'Apache Tomcat · login required' },
        { port: 8443, open: false }, { port: 9000, open: true, service: 'Portainer', banner: 'Portainer CE · admin login required' },
        { port: 11211, open: false },
        { port: 27017, open: true, service: 'MongoDB', banner: 'MongoDB 6.0 · bound to 127.0.0.1 only' }
      ]
    },
    answer: '6379',
    accept: ['REDIS']
  });

  L({
    id: 17, title: '迟到的分片', en: 'TCP STREAM', engine: 'sequence',
    brief: '五个 TCP 分片乱序到达，每个只带一个字母。接收端要靠序号把它们拼回原样。',
    task: '按 TCP 序号从小到大拼接五个字母，校验重组结果。',
    hints: [
      '按 `SEQ` 后面的起始序号排序：1000、2000、3000、4000、5000。',
      '序号对应的字母依次是 T、R、A、C、E。',
      '顺序为 SEQ 1000 → 2000 → 3000 → 4000 → 5000。'
    ],
    data: {
      kind: 'packets',
      items: [
        { id: 'p3', main: 'SEQ 3000', text: 'A', meta: 'TCP · 1 byte' },
        { id: 'p1', main: 'SEQ 1000', text: 'T', meta: 'TCP · 1 byte' },
        { id: 'p5', main: 'SEQ 5000', text: 'E', meta: 'TCP · 1 byte' },
        { id: 'p2', main: 'SEQ 2000', text: 'R', meta: 'TCP · 1 byte' },
        { id: 'p4', main: 'SEQ 4000', text: 'C', meta: 'TCP · 1 byte' }
      ],
      solution: ['p1', 'p2', 'p3', 'p4', 'p5']
    },
    answer: 'TRACE'
  });

  L({
    id: 18, title: '先匹配者胜', en: 'FIREWALL FIRST MATCH', engine: 'firewall',
    brief: '防火墙从上到下逐条匹配，命中第一条规则后就停止。当前规则顺序和动作都被打乱了。',
    task: '调整规则顺序与 ALLOW/DENY 动作，让每一个测试数据包都得到预期结果，然后部署策略。',
    hints: [
      '规则从上往下匹配：允许管理员 SSH 的规则必须排在“拒绝所有 SSH”之前。',
      '管理员规则设为 ALLOW，通用 SSH 规则设为 DENY，HTTPS 规则设为 ALLOW。',
      '把管理员 SSH 放到最上面，再部署策略。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'allow', match: { src: '10.0.0.5', proto: 'tcp', port: 22 } },
        { id: 'r2', action: 'deny', match: { proto: 'tcp', port: 22 } },
        { id: 'r3', action: 'allow', match: { proto: 'tcp', port: 443 } }
      ],
      initOrder: ['r2', 'r1', 'r3'],
      initActions: { r1: 'deny', r2: 'deny', r3: 'allow' },
      packets: [
        { src: '10.0.0.5', proto: 'tcp', port: 22, expect: 'allow', label: '管理员 SSH' },
        { src: '10.0.0.9', proto: 'tcp', port: 22, expect: 'deny', label: '陌生 SSH' },
        { src: '203.0.113.8', proto: 'tcp', port: 443, expect: 'allow', label: '公网 HTTPS' },
        { src: '203.0.113.8', proto: 'tcp', port: 80, expect: 'deny', label: '公网 HTTP' }
      ]
    },
    answer: 'POLICY18'
  });

  L({
    id: 19, title: '同网段清点', en: 'SAME SUBNET', engine: 'subnet',
    brief: '堡垒机 `172.16.8.70/28` 只信任同一子网的主机。下面八台机器里，有几台是它的“同网段可用主机”。',
    task: '选出所有属于 `172.16.8.70/28` 子网且可作为主机地址的 IP，然后校验。',
    hints: [
      '`/28` 的块大小是 16。70 落在哪个 16 的倍数区间？64～79。',
      '网络地址 `.64` 和广播地址 `.79` 不能分配给主机；可用范围是 `.65`～`.78`。',
      '正确选项是 172.16.8.65、172.16.8.66、172.16.8.78。'
    ],
    data: {
      mode: 'choose', ip: '172.16.8.70', cidr: 28,
      candidates: ['172.16.8.63', '172.16.8.65', '172.16.8.66', '172.16.8.78', '172.16.8.80', '172.16.8.31', '172.16.8.79', '172.16.8.64'],
      solution: ['172.16.8.65', '172.16.8.66', '172.16.8.78']
    },
    answer: '172.16.8.65'
  });

  L({
    id: 20, title: '只看响应头', en: 'CURL HEADERS', engine: 'shell',
    brief: '健康检查接口的正文不重要，秘密藏在 HTTP 响应头 `X-Zero-Token` 里。用 `curl -sI` 只取响应头。',
    task: '用命令片段拼出请求 `http://10.0.4.7/health` 响应头的 curl 命令并执行。',
    hints: [
      '命令顺序是：程序名 → 选项 → URL。',
      '`curl` 后面先写静默选项 `-sI`，再写地址 `http://10.0.4.7/health`。',
      '完整命令：`curl -sI http://10.0.4.7/health`。'
    ],
    data: {
      prompt: 'student@zero:~$',
      tokens: ['http://10.0.4.7/health', '-sI', 'curl'],
      answer: 'curl -sI http://10.0.4.7/health',
      output: [
        'HTTP/1.1 200 OK',
        'Server: zero-edge/2.4',
        'X-Zero-Token: PULSE',
        'X-Health: green'
      ]
    },
    answer: 'PULSE'
  });

  L({
    id: 21, title: 'URL 里的暗号', en: 'URL ENCODING', engine: 'decode',
    brief: '一段跳转参数被 `%XX` 转义得面目全非。URL 编码只是传输格式，不是加密。',
    task: '用正确的解码器还原载荷，提交跳转目标中的口令。',
    hints: [
      '`%3D` 是 `=`，`%2F` 是 `/`。',
      '选择 `URL 解码`，所有百分号转义会恢复成正常字符。',
      '还原后是 `REDIRECT=/VAULT/ECHO`。'
    ],
    data: { encoded: H.encChain('REDIRECT=/VAULT/ECHO', ['url']), steps: ['url'] },
    answer: 'ECHO'
  });

  L({
    id: 22, title: '端口敲门', en: 'PORT KNOCKING', engine: 'ports',
    brief: 'SSH 端口对外显示为关闭，只有按隐藏顺序敲击三个端口，防火墙才会为你的 IP 放行 22 端口。',
    task: '根据日志时间从早到晚，依次点击三个被敲击的目标端口。顺序正确后 SSH 会开放。',
    hints: [
      '日志是乱序的，先按时间 `06:12:xx` 从早到晚排列三条 SYN 记录。',
      '时间顺序是 06:12:07 → 06:12:11 → 06:12:15，对应端口 7001 → 7003 → 7002。',
      '依次点击 7001、7003、7002。'
    ],
    data: {
      mode: 'knock',
      sequence: [7001, 7003, 7002],
      log: [
        '[06:12:11] SYN → 7003  (RST)',
        '[06:12:07] SYN → 7001  (RST)',
        '[06:12:15] SYN → 7002  (RST)',
        '[06:12:19] connection closed by remote host'
      ],
      ports: [
        { port: 22, label: 'SSH' }, { port: 80, label: 'HTTP' }, { port: 443, label: 'HTTPS' },
        { port: 3306, label: 'MYSQL' }, { port: 6379, label: 'REDIS' }, { port: 7001, label: 'KNOCK-1' },
        { port: 7002, label: 'KNOCK-2' }, { port: 7003, label: 'KNOCK-3' }, { port: 8080, label: 'TOMCAT' },
        { port: 8443, label: 'JETTY' }, { port: 9000, label: 'PORTAINER' }, { port: 9090, label: 'PROM' }
      ]
    },
    answer: '22'
  });

  L({
    id: 23, title: '绕过蜜罐', en: 'AVOID THE HONEYPOT', engine: 'graph',
    brief: '网络里藏着一台蜜罐 `D`。一旦流量经过它，你的行动就会暴露。重新规划到核心 `T` 的最低延迟路径。',
    task: '找一条不经过蜜罐 D、从 GW 到 T 的最低延迟路径，并校验。',
    hints: [
      '先假装 D 不存在，把所有经过 D 的捷径划掉。',
      '可选路线中，GW → B → E → T 的代价是 2+2+6=10；经过 A/C 的路线最低也要 13。',
      '点击 GW → B → E → T，总延迟 10。'
    ],
    data: {
      start: 'GW', target: 'T', avoid: ['D'],
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 52, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '边缘代理', x: 170, y: 76 },
        { id: 'B', label: 'B', sub: '备份专线', x: 170, y: 304 },
        { id: 'C', label: 'C', sub: '跳板-C', x: 292, y: 76 },
        { id: 'D', label: 'D', sub: '蜜罐', x: 420, y: 190, type: 'danger' },
        { id: 'E', label: 'E', sub: '日志-E', x: 292, y: 304 },
        { id: 'T', label: 'T', sub: '核心', x: 566, y: 190, type: 'target' }
      ],
      edges: [['GW', 'A', 3], ['GW', 'B', 2], ['A', 'C', 2], ['B', 'E', 2], ['C', 'D', 1], ['C', 'T', 9], ['D', 'T', 2], ['E', 'D', 1], ['E', 'T', 6], ['C', 'E', 2]]
    },
    answer: '10'
  });

  L({
    id: 24, title: '管道之下', en: 'CHAPTER 02 CHECKPOINT', engine: 'shell',
    brief: '第二章结业考核。秘密接口返回的正文是 Base64，你不必把密文抄下来——用管道把它直接交给解码器。',
    task: '拼出命令：用 `curl -s` 请求 `http://10.0.4.7/secret`，通过管道 `|` 交给 `base64 -d` 解码。',
    hints: [
      '命令结构：`curl -s URL | base64 -d`。',
      '`|` 左边是生产者 `curl -s http://10.0.4.7/secret`，右边是消费者 `base64 -d`。',
      '完整命令：`curl -s http://10.0.4.7/secret | base64 -d`。'
    ],
    data: {
      prompt: 'student@zero:~$',
      tokens: ['|', '-s', 'base64', 'curl', '-d', 'http://10.0.4.7/secret'],
      answer: 'curl -s http://10.0.4.7/secret | base64 -d',
      accepts: ['curl -s http://10.0.4.7/secret | base64 -d', 'curl http://10.0.4.7/secret -s | base64 -d'],
      output: ['U0lHTUE5', 'Decoded stream: SIGMA9']
    },
    answer: 'SIGMA9'
  });

})(typeof window !== 'undefined' ? window : globalThis);
