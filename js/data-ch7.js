/* Chapter 07 · 算法熔炉 ALGORITHM FORGE · nodes 073-084 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  var s73 = H.sortPack([
    { id: 'v64', label: '64', value: 64 }, { id: 'v12', label: '12', value: 12 },
    { id: 'v37', label: '37', value: 37 }, { id: 'v5', label: '5', value: 5 },
    { id: 'v28', label: '28', value: 28 }, { id: 'v91', label: '91', value: 91 }
  ], ['v37', 'v64', 'v91', 'v5', 'v12', 'v28'], 'asc', 1);

  var s74 = H.sortPack([
    { id: 't1', label: '00:14:07', metric: '日志轮转', value: 847 },
    { id: 't2', label: '00:03:52', metric: '边界扫描', value: 232 },
    { id: 't3', label: '00:21:16', metric: '外传完成', value: 1276 },
    { id: 't4', label: '00:09:45', metric: '权限提升', value: 585 },
    { id: 't5', label: '00:17:33', metric: '写入后门', value: 1053 }
  ], ['t5', 't4', 't3', 't1', 't2'], 'asc', 0);

  var s77 = H.sortPack([
    { id: 'db-03', label: 'db-03', metric: '风险评分 87', value: 87 },
    { id: 'api-17', label: 'api-17', metric: '风险评分 62', value: 62 },
    { id: 'edge-02', label: 'edge-02', metric: '风险评分 95', value: 95 },
    { id: 'auth-09', label: 'auth-09', metric: '风险评分 48', value: 48 },
    { id: 'cache-05', label: 'cache-05', metric: '风险评分 73', value: 73 },
    { id: 'vpn-11', label: 'vpn-11', metric: '风险评分 58', value: 58 }
  ], ['api-17', 'vpn-11', 'db-03', 'auth-09', 'edge-02', 'cache-05'], 'desc', 0);

  var s80 = H.sortPack([
    { id: 'ip19', label: '10.0.8.19', metric: 'service · web', value: 19 },
    { id: 'ip4', label: '10.0.8.4', metric: 'service · dns', value: 4 },
    { id: 'ip127', label: '10.0.8.127', metric: 'service · backup', value: 127 },
    { id: 'ip33', label: '10.0.8.33', metric: 'service · api', value: 33 },
    { id: 'ip8', label: '10.0.8.8', metric: 'service · cache', value: 8 }
  ], ['ip127', 'ip19', 'ip8', 'ip4', 'ip33'], 'asc', 1);

  L({
    id: 73, title: '交换预算', en: 'SORT: ASCENDING', engine: 'sort',
    brief: '六个数据块被随机打乱。交换预算只有 4 次，而把乱序排回升序其实用不了那么多次。',
    task: '按数值从小到大排列全部数据块，交换次数不能超过上限，然后提交序列。',
    hints: [
      '每次交换尽量把一个元素直接送到它的最终位置，不要做“相邻冒泡”浪费预算。',
      '先处理 37↔5，再处理 64↔12，最后处理 91↔28，三次交换即可。',
      '目标顺序：5、12、28、37、64、91。'
    ],
    data: s73.data,
    answer: s73.token
  });

  L({
    id: 74, title: '零点之后', en: 'SORT: TIMESTAMPS', engine: 'sort',
    brief: '五条夜间事件的时间戳乱成一团。预算收紧到 3 次交换，必须每一步都落在正确位置。',
    task: '按时间从早到晚排列事件，交换次数不超过 3 次，然后提交序列。',
    hints: [
      '按 `时:分:秒` 比较，最早是 00:03:52，最晚是 00:21:16。',
      '当前第一个 00:17:33 应该去倒数第二位，把它和 00:03:52 交换。',
      '接着交换 00:21:16 与 00:09:45，再交换 00:21:16 与 00:17:33；目标顺序是 03:52、09:45、14:07、17:33、21:16。'
    ],
    data: s74.data,
    answer: s74.token
  });

  L({
    id: 75, title: '最少跳数', en: 'UNWEIGHTED BFS', engine: 'graph',
    brief: '这一张图里每条链路的代价都相同。问题不再是“权重最小”，而是“最少经过几条边”。',
    task: '找一条从 S 到 T 跳数最少的路径（每条边算 1 跳），并校验。',
    hints: [
      '用广度优先的思路：先看 1 跳能到哪，再看 2 跳、3 跳。',
      'S 到 T 不可能少于 4 跳，因为 T 只与 F 相连，而 F 距离 S 至少 3 跳。',
      '任意一条 4 跳路径都可以，例如 S → A → D → F → T；答案跳数是 4。'
    ],
    data: {
      start: 'S', target: 'T',
      nodes: [
        { id: 'S', label: 'S', sub: '起点', x: 46, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '镜像', x: 165, y: 76 },
        { id: 'B', label: 'B', sub: '代理', x: 165, y: 190 },
        { id: 'C', label: 'C', sub: '缓存', x: 165, y: 304 },
        { id: 'D', label: 'D', sub: '日志', x: 295, y: 76 },
        { id: 'E', label: 'E', sub: '队列', x: 295, y: 304 },
        { id: 'F', label: 'F', sub: '汇聚', x: 430, y: 190 },
        { id: 'T', label: 'T', sub: '终点', x: 570, y: 190, type: 'target' }
      ],
      edges: [['S', 'A'], ['S', 'B'], ['S', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'E'], ['B', 'E'], ['D', 'F'], ['E', 'F'], ['F', 'T']]
    },
    answer: '4'
  });

  L({
    id: 76, title: '窄门', en: 'MAZE: TIGHT BUDGET', engine: 'maze',
    brief: '没有钥匙，也没有门，但命令预算只比最短路线多 2 步。任何一次绕路都会耗尽预算。',
    task: '编写一段不超过 14 条命令的移动程序，让机器人从 S 到达 G。',
    hints: [
      '先找最短路线：从左上角向右到第 4 列，再一路向下，然后向右到出口。',
      '路线长度是 12：右、右、下、下、左、左、下、下、右、右、右、右。',
      '右键或上方按钮依次加入：R R D D L L D D R R R R。'
    ],
    data: H.maze([
      '#######',
      '#S..#.#',
      '###.#.#',
      '#...#.#',
      '#.###.#',
      '#....G#',
      '#######'
    ], 14),
    answer: 'THREAD'
  });

  L({
    id: 77, title: '风险热榜', en: 'SORT: RISK SCORE', engine: 'sort',
    brief: '六台主机的风险评分已经算好。预算等于理论最少交换次数，没有多余的一步可以浪费。',
    task: '按风险评分从高到低排列主机，在最少交换次数内完成，然后提交序列。',
    hints: [
      '评分为 95 > 87 > 73 > 62 > 58 > 48，对应 edge-02、db-03、cache-05、api-17、vpn-11、auth-09。',
      '先看当前每个位置上的主机是否已经在最终位置；不在的，与它最终位置上的主机交换。',
      '用循环交换法：edge-02 应去第 1 位，db-03 应去第 2 位，沿着位置环交换即可。'
    ],
    data: s77.data,
    answer: s77.token
  });

  L({
    id: 78, title: '带约束的最短路', en: 'CONSTRAINED DIJKSTRA', engine: 'graph',
    brief: '从 GW 到 T 的最短路必须经过中继 R，且不能经过蜜罐 HP。节点变多了，但方法不变：先满足约束，再比较总权重。',
    task: '找一条经过 R、避开 HP 的最低权重路径，从 GW 走到 T 并校验。',
    hints: [
      '经过 R 之后，从 R 到 T 的候选路线有：R→C→T（4+3=7）、R→C→D→T（4+3+1=8），经过 HP 的路线全部禁止。',
      '从 GW 到 R 的最便宜走法：GW→A→R = 3+2=5（GW→B→R=7）。',
      '最优路径 GW → A → R → C → T，总权重 3+2+4+3=12。'
    ],
    data: {
      start: 'GW', target: 'T', forced: ['R'], avoid: ['HP'],
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 46, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '代理-A', x: 152, y: 72 },
        { id: 'B', label: 'B', sub: '代理-B', x: 152, y: 304 },
        { id: 'R', label: 'R', sub: '必经中继', x: 278, y: 190, type: 'relay' },
        { id: 'HP', label: 'HP', sub: '蜜罐', x: 446, y: 68, type: 'danger' },
        { id: 'C', label: 'C', sub: '审计-C', x: 368, y: 300 },
        { id: 'D', label: 'D', sub: '缓存-D', x: 492, y: 304 },
        { id: 'T', label: 'T', sub: '核心', x: 584, y: 172, type: 'target' }
      ],
      edges: [['GW', 'A', 3], ['GW', 'B', 5], ['A', 'B', 2], ['A', 'R', 2], ['B', 'R', 2], ['R', 'HP', 1], ['R', 'C', 4], ['HP', 'T', 1], ['HP', 'C', 2], ['C', 'T', 3], ['C', 'D', 3], ['D', 'T', 1]]
    },
    answer: '12'
  });

  L({
    id: 79, title: '交错灯阵', en: 'LIGHTS OUT: STRIDE', engine: 'lights',
    brief: '4×4 灯阵再次出现，但初始状态更零散。没有明显的对角线，需要按规律处理。',
    task: '让 16 盏灯全部熄灭。',
    hints: [
      '亮灯分布在上方和右侧边角，共 7 盏。可以先从第一行开始处理。',
      '尝试点击 (0,0)、(0,1)、(0,2)，再处理左侧的 (1,0)、(1,1) 和左下角的 (3,1)、(3,3)。',
      '一组可行点击：(0,0)、(0,1)、(0,2)、(1,0)、(1,1)、(2,0)、(3,1)、(3,3)。'
    ],
    data: H.lights(4, [0, 1, 2, 4, 5, 8, 13, 15]),
    answer: 'STROBE'
  });

  L({
    id: 80, title: '最后一段', en: 'SORT: IP OCTETS', engine: 'sort',
    brief: '五个 IP 看起来很像，真正的顺序取决于最后一段数字的大小。不要按字符串比较：`10.0.8.127` 并不在 `10.0.8.19` 前面。',
    task: '按 IP 最后一段的数值从小到大排列，在交换预算内完成并提交序列。',
    hints: [
      '提取每张卡片最后一段：19、4、127、33、8。',
      '数值升序是 4 < 8 < 19 < 33 < 127，对应 10.0.8.4、10.0.8.8、10.0.8.19、10.0.8.33、10.0.8.127。',
      '当前 127 在第一位，先把它和 4 交换，再依次把其余元素归位。'
    ],
    data: s80.data,
    answer: s80.token
  });

  L({
    id: 81, title: '流水线编排', en: 'TOPOLOGICAL PIPELINE', engine: 'sequence',
    brief: 'CI/CD 流水线有 7 个阶段，每张卡片都标了前置依赖。单元测试与漏洞扫描可以互换，但它们都必须在推送镜像之前完成。',
    task: '按依赖关系排列所有阶段，组成一条合法的部署流水线并校验。',
    hints: [
      '先找出唯一没有前置依赖的步骤：构建镜像。',
      '依赖链主干：构建镜像 →（单元测试 + 漏洞扫描）→ 推送镜像 → 部署预发 → 烟雾测试 → 灰度生产。',
      '一种合法顺序：构建镜像 → 单元测试 → 漏洞扫描 → 推送镜像 → 部署预发环境 → 预发烟雾测试 → 灰度切换生产。'
    ],
    data: {
      kind: 'build', orderMode: 'after',
      items: [
        { id: 'd', main: '推送镜像仓库', meta: '前置：单元测试 + 漏洞扫描', after: ['b', 'c'] },
        { id: 'g', main: '灰度切换生产', meta: '前置：预发烟雾测试', after: ['f'] },
        { id: 'a', main: '构建镜像', meta: '前置：无', after: [] },
        { id: 'f', main: '预发烟雾测试', meta: '前置：部署预发环境', after: ['e'] },
        { id: 'c', main: '漏洞扫描', meta: '前置：构建镜像', after: ['a'] },
        { id: 'e', main: '部署预发环境', meta: '前置：推送镜像仓库', after: ['d'] },
        { id: 'b', main: '单元测试', meta: '前置：构建镜像', after: ['a'] }
      ],
      solution: ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    },
    answer: 'DEPLOYED'
  });

  L({
    id: 82, title: '长回廊', en: 'MAZE 9×9', engine: 'maze',
    brief: '9×9 的迷宫，一把钥匙、一扇门。路线很长，但预算有 34 步，容得下少量试探。',
    task: '编写不超过 34 条命令的移动程序，让机器人拿到钥匙 1、打开门 A 并到达 G。',
    hints: [
      '钥匙 1 在地图右上方，但门 A 在它的左下方；拿到钥匙后要向左下绕。',
      '先沿最上面一行向右，再通过右侧通道向下接近钥匙。具体解不唯一，跟着墙壁走即可。',
      '一条 28 步解：`RDDRRRRRLLLLLLDDDDRRUURRDDRR`。'
    ],
    data: H.maze([
      '#########',
      '#S......#',
      '##.###..#',
      '#......1#',
      '#.#######',
      '#.#..A#.#',
      '#.#.#.#.#',
      '#...#..G#',
      '#########'
    ], 34),
    answer: 'GATEWAY'
  });

  L({
    id: 83, title: '双中继协议', en: 'TWO FORCED RELAYS', engine: 'graph',
    brief: '核心要求流量同时经过两个审计中继 `R1` 与 `R2`，顺序不限，但蜜罐 `HP` 仍然不能碰。',
    task: '找一条经过 R1 和 R2、避开 HP 的最低权重路径，从 GW 走到 T 并校验。',
    hints: [
      '分别尝试 R1→R2 和 R2→R1 两种顺序，取总权重较小者。',
      'GW→A→R1→R2→X→T 的代价是 2+1+3+1+2=9；把 R1、R2 对调后代价升至 15。',
      '最优路径：GW → A → R1 → R2 → X → T，总权重 9。'
    ],
    data: {
      start: 'GW', target: 'T', forced: ['R1', 'R2'], avoid: ['HP'],
      nodes: [
        { id: 'GW', label: 'GW', sub: '网关', x: 44, y: 190, type: 'start' },
        { id: 'A', label: 'A', sub: '代理', x: 146, y: 190 },
        { id: 'R1', label: 'R1', sub: '审计中继', x: 262, y: 72, type: 'relay' },
        { id: 'R2', label: 'R2', sub: '审计中继', x: 262, y: 306, type: 'relay' },
        { id: 'HP', label: 'HP', sub: '蜜罐', x: 392, y: 190, type: 'danger' },
        { id: 'X', label: 'X', sub: '交换矩阵', x: 504, y: 302 },
        { id: 'T', label: 'T', sub: '核心', x: 578, y: 92, type: 'target' }
      ],
      edges: [['GW', 'A', 2], ['GW', 'R1', 5], ['GW', 'R2', 6], ['A', 'R1', 1], ['A', 'R2', 4], ['R1', 'R2', 3], ['R1', 'X', 4], ['R2', 'X', 1], ['X', 'T', 2], ['R1', 'HP', 1], ['R2', 'HP', 1], ['HP', 'X', 1], ['HP', 'T', 1]]
    },
    answer: '9'
  });

  L({
    id: 84, title: '熔炉终局', en: 'CHAPTER 07 CHECKPOINT', engine: 'maze',
    brief: '第七章结业考核。9×9 地牢、一把钥匙、一扇门，再加上 34 步预算。路线没有你想象的那么直。',
    task: '编写移动程序，拿到钥匙 1、穿过门 A 并到达出口 G，命令数不超过 34。',
    hints: [
      '钥匙在地图右侧，但门在左侧：先经过顶部通道拿到钥匙，再穿过中间回到左边。',
      '注意中下部的通道存在一个需要“下—左—下”的折返，不要一直向右走到底。',
      '一条 28 步解：`RRRDDRRRLLLLLLDDDDRRUURRDDRR`。'
    ],
    data: H.maze([
      '#########',
      '#S......#',
      '####.##.#',
      '#.A....1#',
      '#.#######',
      '#.#...#.#',
      '#.#.#.#.#',
      '#...#..G#',
      '#########'
    ], 34),
    answer: 'LABYRINTH'
  });

})(typeof window !== 'undefined' ? window : globalThis);
