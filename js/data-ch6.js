/* Chapter 06 · 防火墙要塞 FIREWALL FORTRESS · nodes 061-072 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 61, title: 'VPN 的例外', en: 'FIREWALL: VPN EXCEPTION', engine: 'firewall',
    brief: '策略要求：只有 `10.8.0.12` 能用 UDP 1194 连 VPN；其他来源的 UDP 1194 一律拒绝；HTTPS 对所有人开放；明文 HTTP 80 关闭。',
    task: '调整规则顺序与动作，让 5 个测试数据包全部符合预期，然后部署策略。',
    hints: [
      '“只允许某个来源”需要一条针对该来源的 ALLOW 规则排在通用 DENY 规则之前。',
      'UDP 1194 的两条规则：允许 10.8.0.12，必须排在拒绝所有 UDP 1194 之前。',
      '把允许 10.8.0.12 的规则设为 ALLOW 并置顶；把拒绝 UDP 1194 的规则设为 DENY 放在它下面。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'allow', match: { src: '10.8.0.12', proto: 'udp', port: 1194 } },
        { id: 'r2', action: 'deny', match: { proto: 'udp', port: 1194 } },
        { id: 'r3', action: 'allow', match: { proto: 'tcp', port: 443 } },
        { id: 'r4', action: 'deny', match: { proto: 'tcp', port: 80 } }
      ],
      initOrder: ['r3', 'r1', 'r4', 'r2'],
      initActions: { r1: 'deny', r2: 'allow', r3: 'allow', r4: 'deny' },
      packets: [
        { src: '10.8.0.12', proto: 'udp', port: 1194, expect: 'allow', label: '授权 VPN 客户端' },
        { src: '10.8.0.99', proto: 'udp', port: 1194, expect: 'deny', label: '未授权 VPN 客户端' },
        { src: '198.51.100.4', proto: 'tcp', port: 443, expect: 'allow', label: '公网 HTTPS' },
        { src: '198.51.100.4', proto: 'tcp', port: 80, expect: 'deny', label: '公网 HTTP' },
        { src: '198.51.100.4', proto: 'udp', port: 53, expect: 'deny', label: '公网 DNS' }
      ]
    },
    answer: 'VPN-OPEN'
  });

  L({
    id: 62, title: '监控端口保卫战', en: 'FIREWALL: LOCKED RULE', engine: 'firewall',
    brief: '指标端口 9090 只允许监控主机 `10.0.9.9` 访问。一条 DENY 规则已被锁定，不能改动作，但顺序仍可调整。',
    task: '调整规则顺序与可编辑动作，使全部数据包通过策略，然后部署。',
    hints: [
      '锁定的 DENY 规则会匹配所有来源的 TCP 9090，所以允许监控主机的规则必须排在它前面。',
      'DNS 规则需要设为 ALLOW；锁定的规则保持 DENY。',
      '最终顺序中要有：允许 10.0.9.9:9090 → 拒绝所有 9090 → 其他允许规则；监控允许规则动作改为 ALLOW，DNS 规则改为 ALLOW。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'allow', match: { src: '10.0.9.9', proto: 'tcp', port: 9090 } },
        { id: 'r2', action: 'deny', locked: true, match: { proto: 'tcp', port: 9090 } },
        { id: 'r3', action: 'allow', match: { proto: 'udp', port: 53 } },
        { id: 'r4', action: 'allow', match: { proto: 'tcp', port: 443 } }
      ],
      initOrder: ['r2', 'r3', 'r4', 'r1'],
      initActions: { r1: 'allow', r3: 'deny' },
      packets: [
        { src: '10.0.9.9', proto: 'tcp', port: 9090, expect: 'allow', label: '监控主机抓取指标' },
        { src: '10.0.9.7', proto: 'tcp', port: 9090, expect: 'deny', label: '普通主机访问指标' },
        { src: '10.0.9.7', proto: 'udp', port: 53, expect: 'allow', label: '内部 DNS' },
        { src: '198.51.100.8', proto: 'tcp', port: 443, expect: 'allow', label: '公网 HTTPS' },
        { src: '198.51.100.8', proto: 'tcp', port: 80, expect: 'deny', label: '公网 HTTP' },
        { src: '10.0.9.7', proto: 'tcp', port: 53, expect: 'deny', label: 'TCP 53 伪装' }
      ]
    },
    answer: 'METRICS-GUARD'
  });

  L({
    id: 63, title: '九千端口段', en: 'HIDDEN SERVICE', engine: 'ports',
    brief: '运维只开放了 9000–9010 这一小段端口做调试。情报称，其中一个进程管理面板的 XML-RPC 接口没有认证。',
    task: '用 7 次扫描探针检查端口段，找出未授权 XML-RPC 面板的端口（或服务名）并提交。',
    hints: [
      '逐段扫描 9001、9003、9005、9008 这些可能存在服务的端口，读取 Banner。',
      'Supervisor 的 XML-RPC 端点通常是 `/RPC2`，而且提示了 no auth。',
      '9001 返回 `Supervisor 4.2 · XML-RPC /RPC2 (no auth)`；提交 `9001` 或 `SUPERVISOR`。'
    ],
    data: {
      mode: 'scan', probes: 7,
      ports: [
        { port: 9000, open: false },
        { port: 9001, open: true, service: 'Supervisor', banner: 'Supervisor 4.2 · XML-RPC /RPC2 · no auth' },
        { port: 9002, open: false },
        { port: 9003, open: true, service: 'Node Exporter', banner: 'node_exporter 1.8 · read-only metrics' },
        { port: 9004, open: false },
        { port: 9005, open: true, service: 'Debug Console', banner: 'Custom debug console · admin token required' },
        { port: 9006, open: false }, { port: 9007, open: false },
        { port: 9008, open: true, service: 'Portainer', banner: 'Portainer CE · login required' },
        { port: 9009, open: false }, { port: 9010, open: false }
      ]
    },
    answer: '9001',
    accept: ['SUPERVISOR']
  });

  L({
    id: 64, title: '斜杠二十', en: 'SUBNET /20', engine: 'subnet',
    brief: '大网段里藏着边界陷阱。`10.20.36.150/20` 的掩码是 255.255.240.0，地址范围比你直觉里的大得多。',
    task: '选出所有属于该子网、且可作为主机地址的 IP，然后校验。',
    hints: [
      '`/20` 的前两段固定，第三段以 16 为一块：36 落在 32～47 之间。',
      '所以网段是 10.20.32.0 ～ 10.20.47.255；只有 32.0 和 47.255 是网络/广播地址不能给主机。',
      '中间出现的 `.255` 和 `.0` 并不一定是边界：10.20.36.255、10.20.39.0 都是合法主机地址。'
    ],
    data: {
      mode: 'choose', ip: '10.20.36.150', cidr: 20,
      candidates: ['10.20.31.254', '10.20.32.1', '10.20.47.254', '10.20.48.1', '10.20.36.255', '10.20.47.255', '10.20.32.0', '10.20.40.9', '10.20.39.0'],
      solution: ['10.20.32.1', '10.20.47.254', '10.20.36.255', '10.20.40.9', '10.20.39.0']
    },
    answer: '10.20.32.1'
  });

  L({
    id: 65, title: '必经中继', en: 'FORCED RELAY', engine: 'graph',
    brief: '核心 `T` 只接受经过中继 `C` 的审计流量；蜜罐 `D` 必须绕开。路径延迟仍然是越低越好。',
    task: '找一条避开 D、且必须经过 C 的最低延迟路径，从 GW 走到 T 并校验。',
    hints: [
      '路径必须包含 C，所以先把 GW → … → C 和 C → … → T 拆成两段分别看。',
      'GW → B → C 的代价是 3+1=4；C 出发避开 D 后，C → E → T 的代价是 2+5=7。',
      '最优路径 GW → B → C → E → T，总延迟 11。'
    ],
    data: {
      start: 'GW', target: 'T', forced: ['C'], avoid: ['D'],
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 52, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '边界-A', x: 178, y: 76 },
        { id: 'B', label: 'B', sub: '边界-B', x: 178, y: 304 },
        { id: 'C', label: 'C', sub: '必经中继', x: 316, y: 190, type: 'relay' },
        { id: 'D', label: 'D', sub: '蜜罐', x: 442, y: 76, type: 'danger' },
        { id: 'E', label: 'E', sub: '日志-E', x: 442, y: 304 },
        { id: 'T', label: 'T', sub: '核心', x: 572, y: 190, type: 'target' }
      ],
      edges: [['GW', 'A', 4], ['GW', 'B', 3], ['A', 'C', 2], ['B', 'C', 1], ['C', 'D', 1], ['C', 'E', 2], ['D', 'T', 1], ['E', 'T', 5], ['A', 'E', 6]]
    },
    answer: '11'
  });

  L({
    id: 66, title: '先拒绝，后放行', en: 'FIREWALL: ORDER MATTERS', engine: 'firewall',
    brief: '五条规则互相牵制：管理员管理口只给 `10.1.1.7`，但同一台机器又不允许 SSH 出站。顺序错一步，策略就会互相抵消。',
    task: '调整 5 条规则的顺序与动作，使所有测试数据包通过，然后部署策略。',
    hints: [
      '管理口 8443：允许 10.1.1.7 的规则必须在拒绝所有 8443 之前。',
      'SSH：拒绝 10.1.1.7 的规则必须在允许所有 TCP 22 之前，否则那台机器也能 SSH。',
      '操作顺序：把 r1 放到 r2 前、r4 放到 r5 前，并确保 r4 为 DENY；r1、r3、r5 为 ALLOW。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'allow', match: { src: '10.1.1.7', proto: 'tcp', port: 8443 } },
        { id: 'r2', action: 'deny', match: { proto: 'tcp', port: 8443 } },
        { id: 'r3', action: 'allow', match: { proto: 'tcp', port: 443 } },
        { id: 'r4', action: 'deny', match: { src: '10.1.1.7', proto: 'tcp', port: 22 } },
        { id: 'r5', action: 'allow', match: { proto: 'tcp', port: 22 } }
      ],
      initOrder: ['r5', 'r3', 'r2', 'r1', 'r4'],
      initActions: { r4: 'allow' },
      packets: [
        { src: '10.1.1.7', proto: 'tcp', port: 8443, expect: 'allow', label: '管理员访问管理口' },
        { src: '10.1.1.8', proto: 'tcp', port: 8443, expect: 'deny', label: '其他主机访问管理口' },
        { src: '10.1.1.7', proto: 'tcp', port: 22, expect: 'deny', label: '管理员主机 SSH 出站' },
        { src: '10.1.1.20', proto: 'tcp', port: 22, expect: 'allow', label: '普通主机 SSH' },
        { src: '203.0.113.9', proto: 'tcp', port: 443, expect: 'allow', label: '公网 HTTPS' },
        { src: '203.0.113.9', proto: 'udp', port: 443, expect: 'deny', label: 'UDP 443' }
      ]
    },
    answer: 'RULESET-66'
  });

  L({
    id: 67, title: '第一段自动路径', en: 'MAZE BOT 6×6', engine: 'maze',
    brief: '你接管了一台清洁机器人。它只会执行你写进指令队列的移动命令，撞上防火墙或越界就会中止。',
    task: '用方向命令编写一段程序，让机器人从 S 走到出口 G，然后运行。命令数不超过 12。',
    hints: [
      '先在网格上目测一条可行路线，再把它翻译成 上/下/左/右。',
      '可行路线：下 → 右 → 下 → 右 → 右 → 下 → 下 → 下 → 右 → 右。',
      '依次加入 D、R、D、R、R、D、D、D、R、R，共 10 条命令。'
    ],
    data: H.maze([
      'S.#...',
      '..#.#.',
      '#...#.',
      '###...',
      '....#.',
      '.....G'
    ], 12),
    answer: 'ROUTE67'
  });

  L({
    id: 68, title: '钥匙与门', en: 'MAZE: KEY & DOOR', engine: 'maze',
    brief: '出口被防火墙门挡住了。地图上有一把钥匙 `1`，捡到它后才能通过门 `A`。',
    task: '编写移动程序，让机器人拿到钥匙、穿过门并到达出口 G。命令数不超过 20。',
    hints: [
      '起点在上方通道，先一直向右走到钥匙 `1`，再向下经过门 `A`。',
      '拿到钥匙的路线：R R R R R L D D；穿门后继续：D D L L D D R R R。',
      '完整程序：RRRRRLDD RDDLLDDRRR（去掉空格），共 18 步。'
    ],
    data: H.maze([
      'S....1#',
      '####.##',
      '####..#',
      '#####A#',
      '###...#',
      '###.###',
      '###...G'
    ], 20),
    answer: 'LOCKSMITH'
  });

  L({
    id: 69, title: '追加一条封禁规则', en: 'IPTABLES RULE', engine: 'shell',
    brief: '攻击者 `203.0.113.66` 还在扫描。用 `iptables` 在 `INPUT` 链追加一条规则，丢弃来自它的所有入站包。',
    task: '用命令片段拼出 iptables 命令并执行：追加到 INPUT 链，匹配源地址 203.0.113.66，动作 DROP。',
    hints: [
      '结构：`iptables -A INPUT -s 地址 -j 动作`。',
      '`-A INPUT` 表示追加到入站链；`-s 203.0.113.66` 匹配来源；`-j DROP` 丢弃。',
      '完整命令：`iptables -A INPUT -s 203.0.113.66 -j DROP`。'
    ],
    data: {
      prompt: 'root@edge-fw:~#',
      tokens: ['-A', 'DROP', '203.0.113.66', 'iptables', '-s', 'INPUT', '-j'],
      answer: 'iptables -A INPUT -s 203.0.113.66 -j DROP',
      output: ['rule appended to INPUT chain', 'DROP all packets from 203.0.113.66']
    },
    answer: 'DROP'
  });

  L({
    id: 70, title: '有向捷径', en: 'DIRECTED HOPS', engine: 'graph',
    brief: '这次链路是单向的，而且核心只允许跳数不超过 3 的请求。`E` 看起来是条捷径，但它会让总跳数超限。',
    task: '找一条从 GW 到 T、跳数不超过 3、总权重最低的有向路径，并校验。',
    hints: [
      '路径最多只能经过 4 个节点（3 跳）。把需要 4 跳的低权重路线排除。',
      '列出 3 跳以内的候选：GW→A→D→T 的成本 2+2+2=6；GW→A→C→T 是 7；GW→C→T 是 7。',
      '最优路径：GW → A → D → T，总权重 6。'
    ],
    data: {
      start: 'GW', target: 'T', directed: true, maxHops: 3,
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 50, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '代理', x: 175, y: 78 },
        { id: 'B', label: 'B', sub: '邮件', x: 175, y: 190 },
        { id: 'C', label: 'C', sub: 'VPN', x: 175, y: 302 },
        { id: 'D', label: 'D', sub: '测试机', x: 332, y: 78 },
        { id: 'E', label: 'E', sub: '备份', x: 332, y: 302 },
        { id: 'T', label: 'T', sub: '核心', x: 566, y: 190, type: 'target' }
      ],
      edges: [['GW', 'A', 2], ['GW', 'B', 2], ['GW', 'C', 4], ['A', 'C', 2], ['A', 'D', 2], ['B', 'D', 3], ['B', 'T', 8], ['C', 'T', 3], ['D', 'T', 2], ['D', 'E', 1], ['E', 'T', 1]]
    },
    answer: '6'
  });

  L({
    id: 71, title: '双钥匙地牢', en: 'MAZE: TWO KEYS', engine: 'maze',
    brief: '两扇门、两把钥匙，分别标着 1/A 和 2/B。钥匙 2 藏在门 A 后面，而出口又被门 B 锁着。',
    task: '编写移动程序，正确安排取钥匙与开门的顺序，让机器人到达 G。命令数不超过 28。',
    hints: [
      '先拿右上区域的钥匙 1，再向左下走到门 A；门 A 下面就是钥匙 2。',
      '拿钥匙 2 后要原路返回上方通道，向右走，再沿右侧竖列向下穿过门 B。',
      '一条 24 步解：`RRRDDLDDDDUUUURRRDDDDDRR`。'
    ],
    data: H.maze([
      'S...#.#.',
      '.##.#.#.',
      '.#1...#.',
      '.#.##.#.',
      '.#..#.#.',
      '.#A.#.#.',
      '.#2.#B#.',
      '...#...G'
    ], 28),
    answer: 'TWINKEY'
  });

  L({
    id: 72, title: '隔离区策略', en: 'CHAPTER 06 CHECKPOINT', engine: 'firewall',
    brief: '第六章结业考核。六条规则中，隔离主机 `10.6.6.66` 的 DENY 规则被锁定，但它必须排在其他放行规则之前，才能真正隔离。',
    task: '调整 6 条规则的顺序与可编辑动作，使全部 10 个数据包符合预期，然后部署策略。',
    hints: [
      '先满足隔离：锁定的 `.66` DENY 规则必须在任何可能放行 `.66` 的规则之前。',
      '再满足最小权限：允许 `10.6.6.10` 访问 5432 的规则要排在拒绝 5432 之前；其他放行规则动作设为 ALLOW。',
      '一个正确顺序：r1(隔离) → r2(允许 .10:5432) → r3(拒绝 5432) → r4(允许 .10:22) → r5(允许 443) → r6(允许 .20:8080)。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'deny', locked: true, match: { src: '10.6.6.66' } },
        { id: 'r2', action: 'allow', match: { src: '10.6.6.10', proto: 'tcp', port: 5432 } },
        { id: 'r3', action: 'deny', match: { proto: 'tcp', port: 5432 } },
        { id: 'r4', action: 'allow', match: { src: '10.6.6.10', proto: 'tcp', port: 22 } },
        { id: 'r5', action: 'allow', match: { proto: 'tcp', port: 443 } },
        { id: 'r6', action: 'allow', match: { src: '10.6.6.20', proto: 'tcp', port: 8080 } }
      ],
      initOrder: ['r3', 'r2', 'r5', 'r1', 'r4', 'r6'],
      initActions: { r2: 'deny', r4: 'deny' },
      packets: [
        { src: '10.6.6.66', proto: 'tcp', port: 443, expect: 'deny', label: '隔离主机访问 HTTPS' },
        { src: '10.6.6.66', proto: 'tcp', port: 5432, expect: 'deny', label: '隔离主机访问数据库' },
        { src: '10.6.6.66', proto: 'tcp', port: 22, expect: 'deny', label: '隔离主机尝试 SSH' },
        { src: '10.6.6.10', proto: 'tcp', port: 5432, expect: 'allow', label: '应用主机访问数据库' },
        { src: '10.6.6.10', proto: 'tcp', port: 22, expect: 'allow', label: '应用主机 SSH 出站' },
        { src: '10.6.6.11', proto: 'tcp', port: 5432, expect: 'deny', label: '其他主机访问数据库' },
        { src: '10.6.6.11', proto: 'tcp', port: 22, expect: 'deny', label: '其他主机 SSH' },
        { src: '203.0.113.5', proto: 'tcp', port: 443, expect: 'allow', label: '公网 HTTPS' },
        { src: '10.6.6.20', proto: 'tcp', port: 8080, expect: 'allow', label: '状态页访问' },
        { src: '10.6.6.21', proto: 'tcp', port: 8080, expect: 'deny', label: '非授权状态页访问' }
      ]
    },
    answer: 'ZERO-TRUST'
  });

})(typeof window !== 'undefined' ? window : globalThis);
