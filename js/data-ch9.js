/* Chapter 09 · 零日深渊 ZERO-DAY ABYSS · nodes 097-108 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  var s104 = H.sortPack([
    { id: 'gw-07', label: 'gw-07', metric: '风险评分 34', value: 34 },
    { id: 'auth-12', label: 'auth-12', metric: '风险评分 88', value: 88 },
    { id: 'db-03', label: 'db-03', metric: '风险评分 57', value: 57 },
    { id: 'edge-19', label: 'edge-19', metric: '风险评分 91', value: 91 },
    { id: 'vpn-04', label: 'vpn-04', metric: '风险评分 26', value: 26 },
    { id: 'api-21', label: 'api-21', metric: '风险评分 63', value: 63 }
  ], ['db-03', 'vpn-04', 'edge-19', 'gw-07', 'api-21', 'auth-12'], 'desc', 0);

  L({
    id: 97, title: '隔离与审计', en: 'FIREWALL: AUDIT LOCK', engine: 'firewall',
    brief: '零日深渊的第一道门。六条规则中有两条被锁定：`10.9.0.66` 必须被彻底隔离，数据库 3306 对其他人必须关闭。审计主机 `10.9.0.5` 需要数据库和 DNS 权限。',
    task: '调整规则顺序与可编辑动作，让 9 个测试数据包全部通过，然后部署策略。',
    hints: [
      '先锁定 quarantine：`.66` 的 DENY 规则必须排在所有可能放行它的规则之前，尤其是允许所有 443 的规则。',
      '审计主机访问 3306 的 ALLOW 要排在通用 3306 DENY 之前；它的 UDP 53 ALLOW 要排在通用 UDP 53 DENY 之前。',
      '一种正确顺序：r5 → r1 → r2 → r3 → r4 → r6（r1、r3、r6 为 ALLOW，r2、r4、r5 为 DENY）。'
    ],
    data: {
      rules: [
        { id: 'r1', action: 'allow', match: { src: '10.9.0.5', proto: 'tcp', port: 3306 } },
        { id: 'r2', action: 'deny', locked: true, match: { proto: 'tcp', port: 3306 } },
        { id: 'r3', action: 'allow', match: { src: '10.9.0.5', proto: 'udp', port: 53 } },
        { id: 'r4', action: 'deny', match: { proto: 'udp', port: 53 } },
        { id: 'r5', action: 'deny', locked: true, match: { src: '10.9.0.66' } },
        { id: 'r6', action: 'allow', match: { proto: 'tcp', port: 443 } }
      ],
      initOrder: ['r2', 'r4', 'r6', 'r1', 'r3', 'r5'],
      initActions: { r1: 'deny', r3: 'allow', r6: 'allow' },
      packets: [
        { src: '10.9.0.66', proto: 'tcp', port: 3306, expect: 'deny', label: '隔离主机访问数据库' },
        { src: '10.9.0.66', proto: 'udp', port: 53, expect: 'deny', label: '隔离主机查询 DNS' },
        { src: '10.9.0.66', proto: 'tcp', port: 443, expect: 'deny', label: '隔离主机访问 HTTPS' },
        { src: '10.9.0.5', proto: 'tcp', port: 3306, expect: 'allow', label: '审计主机访问数据库' },
        { src: '10.9.0.7', proto: 'tcp', port: 3306, expect: 'deny', label: '普通主机访问数据库' },
        { src: '10.9.0.5', proto: 'udp', port: 53, expect: 'allow', label: '审计主机查询 DNS' },
        { src: '10.9.0.7', proto: 'udp', port: 53, expect: 'deny', label: '普通主机查询 DNS' },
        { src: '10.9.0.9', proto: 'tcp', port: 443, expect: 'allow', label: '普通主机访问 HTTPS' },
        { src: '10.9.0.9', proto: 'tcp', port: 80, expect: 'deny', label: '普通主机访问 HTTP' }
      ]
    },
    answer: 'FORTRESS'
  });

  L({
    id: 98, title: '令牌格式守卫', en: 'REGEX: TOKEN FORMAT', engine: 'regex',
    brief: '外传令牌有严格格式：3 个大写字母、连字符、4 位数字、连字符、2 个小写十六进制字符，最后必须以叹号结尾。不能多也不能少。',
    task: '编写一个整行匹配的正则，只放行格式完全合法的令牌，然后部署守卫。',
    hints: [
      '整行匹配要用 `^` 和 `$` 锚定首尾。',
      '三段分别是 `[A-Z]{3}`、`\\d{4}`、`[0-9a-f]{2}`，中间用 `-` 连接，末尾是 `!`。',
      '正则：`^[A-Z]{3}-\\d{4}-[0-9a-f]{2}!$`。'
    ],
    data: {
      flags: '', solution: '^[A-Z]{3}-\\d{4}-[0-9a-f]{2}!$',
      samples: [
        { text: 'ABC-1234-a9!', match: true, label: '合法令牌 A' },
        { text: 'XYZ-0000-ff!', match: true, label: '合法令牌 B' },
        { text: 'QRS-9876-0a!', match: true, label: '合法令牌 C' },
        { text: 'AB-1234-a9!', match: false, label: '前缀只有 2 位' },
        { text: 'ABC-123-a9!', match: false, label: '数字只有 3 位' },
        { text: 'ABC-1234-A9!', match: false, label: '十六进制含大写' },
        { text: 'ABC-1234-a9', match: false, label: '缺少结尾叹号' },
        { text: 'abc-1234-a9!', match: false, label: '前缀小写' },
        { text: 'ABC-1234-gg!', match: false, label: '非十六进制字符' },
        { text: 'ABC-1234-a9!!', match: false, label: '多出叹号' }
      ]
    },
    answer: 'TOKEN-GUARD'
  });

  L({
    id: 99, title: '审计表的秘密', en: 'SQL: BOOLEAN PRECEDENCE', engine: 'sql',
    brief: '`audit` 表保存了所有敏感操作。你要找的是：`export` 或 `download` 行为、风险分至少 70、且来源 IP 不是 `10.0.0.5` 的记录，按风险分降序、创建时间升序取前 3 条。',
    task: '写出查询，返回前 3 条记录的 `token` 列（按 risk DESC、created ASC 排序），提交结果。',
    hints: [
      '`AND` 比 `OR` 优先级高；必须用括号把两个 action 条件包起来：`(action = \'export\' OR action = \'download\')`。',
      '继续加条件：`AND risk >= 70 AND ip != \'10.0.0.5\'`。多列排序：`ORDER BY risk DESC, created ASC`。',
      '完整查询：`SELECT token FROM audit WHERE (action = \'export\' OR action = \'download\') AND risk >= 70 AND ip != \'10.0.0.5\' ORDER BY risk DESC, created ASC LIMIT 3`。'
    ],
    data: {
      table: {
        name: 'audit',
        columns: ['id', 'user', 'action', 'ip', 'risk', 'created', 'token'],
        rows: [
          [1, 'lin', 'export', '10.0.2.4', 82, '2026-03-01', 'T-8812'],
          [2, 'lin', 'download', '10.0.2.4', 91, '2026-02-20', 'T-4410'],
          [3, 'chen', 'export', '10.0.0.5', 95, '2026-03-02', 'T-1290'],
          [4, 'zhao', 'delete', '10.0.2.9', 88, '2026-01-11', 'T-5521'],
          [5, 'mu', 'export', '10.0.2.9', 70, '2026-02-25', 'T-7734'],
          [6, 'qi', 'download', '10.0.2.1', 76, '2026-02-28', 'T-2109'],
          [7, 'lu', 'upload', '10.0.2.2', 60, '2026-02-01', 'T-6600'],
          [8, 'he', 'export', '10.0.2.7', 70, '2026-02-20', 'T-3921'],
          [9, 'gu', 'download', '10.0.0.5', 99, '2026-03-03', 'T-9999'],
          [10, 'ming', 'export', '10.0.2.6', 55, '2026-03-04', 'T-1010']
        ]
      },
      solution: "SELECT token FROM audit WHERE (action = 'export' OR action = 'download') AND risk >= 70 AND ip != '10.0.0.5' ORDER BY risk DESC, created ASC LIMIT 3"
    },
    answer: 'T-4410'
  });

  L({
    id: 100, title: '五轮深渊锁', en: 'MASTERMIND 5×8', engine: 'mastermind',
    brief: '5 位密码，只有 8 次尝试。比上一把锁少一次机会，而且数字可以重复。',
    task: '在 8 次尝试内破解 5 位密码。',
    hints: [
      '先探测数字分布，再用位置交换法读取 ● 与 ○。',
      '密码里有重复数字：有两个 3，分别在第 2 位（从 0 开始是第 3 位）和第 5 位。',
      '密码是 `53031`。'
    ],
    data: { length: 5, secret: '53031', maxTries: 8 },
    answer: '53031'
  });

  L({
    id: 101, title: '污染扇区 7×7', en: 'MEMORY MINES 7×7', engine: 'mines',
    brief: '7×7 内存阵列，8 个污染扇区。角落和边缘的数字更少，但每一条线索都足以推动推理。',
    task: '推断全部 8 个污染扇区并提交隔离区。',
    hints: [
      '揭开左上角的大片安全区后，沿着已揭开的边界逐格推进。',
      '对每个数字，如果未确定邻格数等于剩余污染数，则它们全是污染；若等于 0，则全是安全。',
      '污染坐标（行,列）：(1,4)、(1,5)、(2,5)、(3,0)、(3,5)、(4,0)、(5,4)、(5,6)。'
    ],
    data: { rows: 7, cols: 7, mines: [[3, 5], [4, 0], [1, 4], [5, 6], [2, 5], [1, 5], [5, 4], [3, 0]], start: [0, 0] },
    answer: 'STERILIZE'
  });

  L({
    id: 102, title: '双锁逻辑塔', en: 'CIRCUIT EXPERT', engine: 'circuit',
    brief: '五个输入、八道门、两把锁。LOCK_A 必须为 0，同时 LOCK_B 必须为 1。少一个条件都不算通过。',
    task: '设置 A、B、C、D、E 五个开关，使 LOCK_A=0 且 LOCK_B=1，然后通电测试。',
    hints: [
      'LOCK_A = E AND g3。要让 LOCK_A=0，最直接的办法是让 E=0。',
      'LOCK_B 是 g3 与 g7 的 XNOR，要为 1 则 g3 与 g7 相等。由于 g3 是四个输入异或的奇偶性，先让 g3=1。',
      '在 g3=1 时，g7=(A OR C) AND NAND(B,D)。令 A=1、B=0、C=0、D=0、E=0 即可。'
    ],
    data: {
      inputs: ['A', 'B', 'C', 'D', 'E'],
      gates: [
        { id: 'g1', type: 'XOR', in: ['A', 'B'] },
        { id: 'g2', type: 'XOR', in: ['C', 'D'] },
        { id: 'g3', type: 'XOR', in: ['g1', 'g2'] },
        { id: 'g4', type: 'AND', in: ['E', 'g3'] },
        { id: 'g5', type: 'OR', in: ['A', 'C'] },
        { id: 'g6', type: 'NAND', in: ['B', 'D'] },
        { id: 'g7', type: 'AND', in: ['g5', 'g6'] },
        { id: 'g8', type: 'XNOR', in: ['g3', 'g7'] }
      ],
      outputs: [
        { name: 'LOCK_A', src: 'g4', target: 0 },
        { name: 'LOCK_B', src: 'g8', target: 1 }
      ]
    },
    answer: 'ASCEND'
  });

  L({
    id: 103, title: '主控回廊', en: 'MAZE: TWO KEYS 9×9', engine: 'maze',
    brief: '主控核心前的最后一条回廊：两把钥匙、两扇门，36 步预算。走错一次折返，预算就会告急。',
    task: '编写移动程序，让机器人取得钥匙 1、打开门 A、取得钥匙 2、打开门 B 并到达 G。命令数不超过 36。',
    hints: [
      '起点向右下走会先遇到钥匙 1，再紧挨着门 A；穿过门 A 后一路向下到最底行，向左走到头，再向上拿钥匙 2。',
      '拿到钥匙 2 后原路返回到最底行，沿底行向右，再沿右侧通道向上穿过门 B，最后沿最右列一路向下到出口。',
      '一条 32 步解：`RRDDDDDDLLUUUUDDDDRRRRUUUURRDDDD`。'
    ],
    data: H.maze([
      '#########',
      '#S..#...#',
      '###.##..#',
      '#2#.#B..#',
      '#.#1#.#.#',
      '#.#A#.#.#',
      '#.#.#.#.#',
      '#.....#G#',
      '#########'
    ], 36),
    answer: 'SOVEREIGN'
  });

  L({
    id: 104, title: '风险清算', en: 'SORT: MINIMUM SWAPS', engine: 'sort',
    brief: '六台主机的风险评分需要从高到低清算。预算正好等于理论最少交换次数——每一步都必须解开一个位置环。',
    task: '按风险评分从高到低排列主机，在 4 次交换内完成并提交序列。',
    hints: [
      '评分降序：91(edge-19)、88(auth-12)、63(api-21)、57(db-03)、34(gw-07)、26(vpn-04)。',
      '当前排列形成两个循环：db-03 → gw-07 → api-21 → edge-19 是一个长度为 4 的环（需要 3 次交换），vpn-04 ↔ auth-12 需要 1 次交换。',
      '先把 vpn-04 与 auth-12 交换，再沿 4 环逐个把元素送到最终位置，总计 4 次。'
    ],
    data: s104.data,
    answer: s104.token
  });

  L({
    id: 105, title: '深渊之光', en: 'LIGHTS OUT 5×5', engine: 'lights',
    brief: '最终章里的 5×5 灯阵。25 盏灯中有一组高度对称的初始状态，解也同样对称。',
    task: '让 25 盏灯全部熄灭，完成最后的熄灯试炼。',
    hints: [
      '不要盲目点击；观察亮灯图案，它由“四角 + 四条内对角 + 中心”的点击叠加而成。',
      '对称的初始状态往往有对称的解：每个象限的对应位置一起处理。',
      '依次点击四角 (0,0)、(0,4)、(4,0)、(4,4)，内对角 (1,1)、(1,3)、(3,1)、(3,3)，以及中心 (2,2)。'
    ],
    data: H.lights(5, [0, 4, 6, 8, 12, 16, 18, 20, 24]),
    answer: 'AFTERGLOW'
  });

  L({
    id: 106, title: '最后的替换密码', en: 'FREQUENCY EXPERT', engine: 'freq',
    brief: '整场行动里最难的一段单表替换密文。只有 T、H、E、S、I 五个字母已知，剩下的靠模式和语感。',
    task: '破解替换映射，翻译整句，提交最后一个单词。',
    hints: [
      '开头是一个 7 字母单词，已知其中 `I _ _ E _ _ E`，模式是 1-2-3-4-5-2-3；它很可能是 `SILENCE`。',
      '句子后半段是 `_ _ E _ E _ _ _ _ _ _ E`，模式中出现多个重复字母；答案是 8 个字母。',
      '完整句子是 `SILENCE IS THE BEST RESPONSE TO A FOOL`，口令为 `RESPONSE`。'
    ],
    data: H.freqPack('SILENCE IS THE BEST RESPONSE TO A FOOL', 505, ['T', 'H', 'E', 'S', 'I']),
    answer: 'RESPONSE'
  });

  L({
    id: 107, title: '核心路由', en: 'ROUTE: FINAL GAUNTLET', engine: 'graph',
    brief: '通往主控核心的有向图。请求必须经过审计中继 `R1` 与 `R2`，避开蜜罐 `HP`，而且最多只能跳 5 次。',
    task: '找一条从 S 到 T、满足全部约束的最低权重路径，并校验。',
    hints: [
      '边是单向的，且 R2 无法回到 R1，所以两个中继只能按 R1 → R2 的顺序经过。',
      'S→A→R1→R2 的代价是 3+2+1=6；R2 到 T 可直接 7，也可经 Y（2+2=4）或 X（2+3=5）。',
      '最优路径：S → A → R1 → R2 → Y → T，正好 5 跳，总权重 10。'
    ],
    data: {
      start: 'S', target: 'T', directed: true, forced: ['R1', 'R2'], avoid: ['HP'], maxHops: 5,
      nodes: [
        { id: 'S', label: 'S', sub: '入口', x: 40, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '代理-A', x: 148, y: 72 },
        { id: 'B', label: 'B', sub: '代理-B', x: 148, y: 308 },
        { id: 'R1', label: 'R1', sub: '中继-1', x: 268, y: 190, type: 'relay' },
        { id: 'HP', label: 'HP', sub: '蜜罐', x: 392, y: 72, type: 'danger' },
        { id: 'R2', label: 'R2', sub: '中继-2', x: 392, y: 308, type: 'relay' },
        { id: 'X', label: 'X', sub: '节点-X', x: 502, y: 72 },
        { id: 'Y', label: 'Y', sub: '节点-Y', x: 502, y: 308 },
        { id: 'T', label: 'T', sub: '主控', x: 598, y: 190, type: 'target' }
      ],
      edges: [
        ['S', 'A', 3], ['S', 'B', 2], ['S', 'HP', 1],
        ['A', 'R1', 2], ['A', 'X', 9], ['B', 'R1', 4], ['B', 'R2', 7],
        ['HP', 'R2', 1], ['HP', 'T', 1], ['R1', 'X', 2], ['R1', 'R2', 1], ['R1', 'Y', 5],
        ['R2', 'Y', 2], ['R2', 'X', 2], ['R2', 'T', 7], ['X', 'Y', 1], ['X', 'T', 3], ['Y', 'T', 2]
      ]
    },
    answer: '10'
  });

  L({
    id: 108, title: '零号协议', en: 'FINAL CORE', engine: 'final',
    brief: '主控核心就在面前。四把逻辑锁分别守着一个入口、一个端口、一条路径和一个幽灵口令。四把全开，零号协议才会交出最高权限密钥。',
    task: '解开四把锁，输入每把锁的答案（不区分大小写），然后验证核心。',
    hints: [
      '锁 1 是 Base64；锁 4 是 ROT13。分别解码 `Q0lQSEVS` 和 `CUNAGBZ`。',
      '锁 2 的规则已经写明端口 8443；锁 3 的最短路是 A→C→B→D，代价 2+1+3=6。',
      '四把锁的答案依次是 `CIPHER`、`8443`、`6`、`PHANTOM`。'
    ],
    data: {
      masterKey: 'ZERO-ROOT-108',
      locks: [
        { label: 'LOCK 01 · 入口密文', prompt: 'Base64 载荷 `Q0lQSEVS` 解码后是什么？', placeholder: '明文口令', answers: ['CIPHER'] },
        { label: 'LOCK 02 · 管理端口', prompt: '一条放行规则写着：`allow tcp from 10.9.0.0/24 to any port 8443`。被放行的管理端口是多少？', placeholder: '端口号', answers: ['8443'] },
        { label: 'LOCK 03 · 最短路径', prompt: '有向带权图：A→B(4)，A→C(2)，C→B(1)，B→D(3)，C→D(9)，A→D(12)。从 A 到 D 的最低总权重是多少？', placeholder: '数字', answers: ['6'] },
        { label: 'LOCK 04 · 幽灵口令', prompt: 'ROT13 密文 `CUNAGBZ` 解码后是什么？', placeholder: '英文口令', answers: ['PHANTOM'] }
      ]
    },
    answer: 'ZERO-ROOT-108'
  });

  ZP.finalizeLevels();

})(typeof window !== 'undefined' ? window : globalThis);
