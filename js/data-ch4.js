/* Chapter 04 · 逻辑核心 LOGIC CORE · nodes 037-048 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 37, title: '与门初启', en: 'FIRST CIRCUIT', engine: 'circuit',
    brief: '逻辑电路没有魔法：与门（AND）要两个输入都为 1 才输出 1；或门（OR）只要一个为 1；非门（NOT）把 0/1 反过来。',
    task: '点击左侧 A、B 开关，让输出 LAMP 变成 1，然后通电测试。',
    hints: [
      '导线变亮表示高电平 1，暗色表示 0。',
      '当 A=0 时，非门输出 1，或门就会输出 1。',
      '保持 A=0（B 任意），或令 A=1、B=1，再点「通电测试」。'
    ],
    data: {
      inputs: ['A', 'B'],
      gates: [
        { id: 'g1', type: 'AND', in: ['A', 'B'] },
        { id: 'g2', type: 'NOT', in: ['A'] },
        { id: 'g3', type: 'OR', in: ['g1', 'g2'] }
      ],
      outputs: [{ name: 'LAMP', src: 'g3', target: 1 }]
    },
    answer: 'POWER'
  });

  L({
    id: 38, title: '奇偶校验器', en: 'PARITY GATE', engine: 'circuit',
    brief: '三个输入、四种逻辑门。目标只有一个：让 LAMP 亮起。',
    task: '设置 A、B、C，使输出 LAMP 为 1，然后通电测试。',
    hints: [
      'LAMP 前的或门只要 g3 或 B 任意一个为 1 就能亮。但先看 g3：它是 AND 门。',
      '要让 g3=1，必须让 g1=XOR(A,B)=1 且 g2=NOT(C)=1，所以 C=0。',
      '令 C=0，并让 A、B 不同（例如 A=1、B=0）。'
    ],
    data: {
      inputs: ['A', 'B', 'C'],
      gates: [
        { id: 'g1', type: 'XOR', in: ['A', 'B'] },
        { id: 'g2', type: 'NOT', in: ['C'] },
        { id: 'g3', type: 'AND', in: ['g1', 'g2'] },
        { id: 'g4', type: 'OR', in: ['g3', 'B'] }
      ],
      outputs: [{ name: 'LAMP', src: 'g4', target: 1 }]
    },
    answer: 'PARITY'
  });

  L({
    id: 39, title: '污染扇区 5×5', en: 'MEMORY MINES 5×5', engine: 'mines',
    brief: '内存阵列里有 4 个被污染的扇区。揭开安全格会显示它周围 8 格里有几个污染扇区；标记模式用来隔离你认定的污染格。',
    task: '推断所有污染扇区的位置，全部标记后提交隔离区。',
    hints: [
      '数字表示周围 8 格中的污染格数量；揭开到 0 会自动扩散出一片安全区。',
      '若某个数字周围的未确定格数量等于该数字，它们全是污染；若已标记数量等于数字，其余未确定格都安全。',
      '污染格连成中间偏左的一列：注意每个数字与竖线的距离。'
    ],
    data: { rows: 5, cols: 5, mines: [[2, 2], [3, 2], [4, 2], [0, 2]], start: [0, 0] },
    answer: 'CLEAN'
  });

  L({
    id: 40, title: '重复的数字', en: 'MASTERMIND DUPLICATES', engine: 'mastermind',
    brief: '这一次密码里允许出现重复数字。重复会让反馈变得微妙：猜 `4444` 时如果只有一个 ●，你只知道密码里至少有一个 4，且只有第一位固定。',
    task: '在 8 次尝试内找出 4 位密码。',
    hints: [
      '不要假设每位数字都不同；`4471` 这类密码是合法的。',
      '如果某个数字的 ●+○ 总数小于你猜的次数，说明密码里没有那么多该数字。',
      '密码以两个 4 开头，后两位是 7 和 1：`4471`。'
    ],
    data: { length: 4, secret: '4471', maxTries: 8 },
    answer: '4471'
  });

  L({
    id: 41, title: '谁在说谎', en: 'LOGIC SUSPECTS', engine: 'choice',
    brief: '内网出现三名嫌疑人。已确认：三人中恰有一名内鬼，只有内鬼说假话，另外两人都说真话。',
    task: '根据三人的发言判断谁是内鬼，选中对应嫌疑人并提交判定。',
    hints: [
      '逐个假设某人是内鬼，检查他的发言是否为假，同时另外两人的发言是否都为真。',
      '若 KESTREL 是内鬼，他的“ORION 无辜”就是假的，会推出 ORION 也是内鬼，矛盾。',
      '假设 VESPER 是内鬼：KESTREL 与 ORION 的话都为真，而 VESPER 说“ORION 在说谎”为假——完全自洽。'
    ],
    data: {
      evidence: [
        '三人中恰有一名内鬼。',
        '只有内鬼说假话；另外两人都说真话。'
      ],
      options: [
        { id: 'kestrel', title: 'KESTREL', sub: '运维 · 权限口令 K-317', tag: '嫌疑 01', lines: ['“ORION 是无辜的。”'] },
        { id: 'orion', title: 'ORION', sub: '开发 · 权限口令 O-824', tag: '嫌疑 02', lines: ['“VESPER 就是内鬼。”'] },
        { id: 'vesper', title: 'VESPER', sub: '审计 · 权限口令 V-552', tag: '嫌疑 03', lines: ['“ORION 在说谎。”'] }
      ],
      answer: 'vesper'
    },
    answer: 'V-552'
  });

  L({
    id: 42, title: '四乘四熄灯', en: 'LIGHTS OUT 4×4', engine: 'lights',
    brief: '灯阵扩大到 4×4。每一次点击仍然只影响自己和上下左右，但连锁反应会更复杂。',
    task: '让 16 盏灯全部熄灭。',
    hints: [
      '按同一格两次会抵消，所以每个格子只需决定“按”或“不按”。',
      '主对角线和两个反对角附近的灯都有规律，可以先把四个角处理干净。',
      '依次点击 (0,0)、(1,1)、(2,2)、(3,3)、(0,3)、(3,0)，即左上到右下对角线再加右上、左下。'
    ],
    data: H.lights(4, [0, 5, 10, 15, 3, 12]),
    answer: 'BLACKOUT'
  });

  L({
    id: 43, title: '双通道校验', en: 'DUAL OUTPUT CIRCUIT', engine: 'circuit',
    brief: '这次有两个输出：G1 必须为 1，G2 必须为 0。四个输入可以自由设置，但两个条件必须同时满足。',
    task: '设置 A、B、C、D，使 G1=1 且 G2=0，然后通电测试。',
    hints: [
      'G1 是 g1 与 g2 的与：只有 A≠B 且 C≠D 时，g1、g2 才同时为 1。',
      'G2 由 g4（A 或 C）和 g5（非 B）相与得到。要让 G2=0，需要 B=1 或 A=C=0。',
      '令 A=0、B=1、C=1、D=0：G1=1，且 g5=0 使 G2=0。'
    ],
    data: {
      inputs: ['A', 'B', 'C', 'D'],
      gates: [
        { id: 'g1', type: 'XOR', in: ['A', 'B'] },
        { id: 'g2', type: 'XOR', in: ['C', 'D'] },
        { id: 'g3', type: 'AND', in: ['g1', 'g2'] },
        { id: 'g4', type: 'OR', in: ['A', 'C'] },
        { id: 'g5', type: 'NOT', in: ['B'] },
        { id: 'g6', type: 'AND', in: ['g4', 'g5'] }
      ],
      outputs: [
        { name: 'G1', src: 'g3', target: 1 },
        { name: 'G2', src: 'g6', target: 0 }
      ]
    },
    answer: 'DUAL'
  });

  L({
    id: 44, title: '启动序列', en: 'DEPENDENCY BOOT', engine: 'sequence',
    brief: '服务依赖图被写在一张便签上：每一步都有前置条件，顺序错了就会启动失败。',
    task: '按依赖关系依次点击六个步骤，组成正确的启动顺序，然后校验。',
    hints: [
      '每张卡片都写着“前置”是什么。只有前置步骤已经在序列中，当前步骤才有效。',
      '从标注“前置：无”的步骤开始，然后沿着 内核 → 加密卷 → 数据库 → 认证 → 网关 → 入口 一路排下去。',
      '正确顺序：加载内核模块 → 挂载加密卷 → 启动数据库 → 启动认证服务 → 启动 API 网关 → 开放入口端口。'
    ],
    data: {
      kind: 'build', orderMode: 'after',
      items: [
        { id: 'open', main: '开放入口端口', meta: '前置：API 网关', after: ['gw'] },
        { id: 'db', main: '启动数据库', meta: '前置：加密卷', after: ['net'] },
        { id: 'kernel', main: '加载内核模块', meta: '前置：无', after: [] },
        { id: 'gw', main: '启动 API 网关', meta: '前置：认证服务', after: ['auth'] },
        { id: 'net', main: '挂载加密卷', meta: '前置：内核模块', after: ['kernel'] },
        { id: 'auth', main: '启动认证服务', meta: '前置：数据库', after: ['db'] }
      ],
      solution: ['kernel', 'net', 'db', 'auth', 'gw', 'open']
    },
    answer: 'ONLINE'
  });

  L({
    id: 45, title: '污染扇区 6×6', en: 'MEMORY MINES 6×6', engine: 'mines',
    brief: '更大的内存阵列，6 处污染。初始探针落在中下部的一格安全区，但边缘还藏着麻烦。',
    task: '推断全部 6 处污染扇区并提交隔离区。',
    hints: [
      '右下和左上可能有成对的数字线索，先处理数字 1 和 2 集中的区域。',
      '如果两个相邻数字的未确定邻居集合几乎相同，它们的差就能锁定新的污染格。',
      '污染格分别位于四个角中的两个、左侧第二列附近，以及右侧两列的中部；用行列表述就是 (0,0)、(1,1)、(2,4)、(2,5)、(3,1)、(4,0)。'
    ],
    data: { rows: 6, cols: 6, mines: [[3, 1], [1, 1], [2, 5], [2, 4], [4, 0], [0, 0]], start: [4, 3] },
    answer: 'QUARANTINE'
  });

  L({
    id: 46, title: '或非之锁', en: 'NOR LOCK', engine: 'circuit',
    brief: '出现了一个不太常见的门：NOR（或非）。它只有在两个输入都为 0 时才输出 1。',
    task: '设置 A、B、C、D，使输出 CORE 为 1，然后通电测试。',
    hints: [
      'CORE 是 NOR(g4, g1)，所以必须让 g4=0 且 g1=0。',
      'g1 = A AND B，因此 A、B 不能同时为 1。g3 = NOT(g1) 此时为 1；g4 = g2 XOR g3 要为 0，所以 g2 必须为 1。',
      '让 A=0、B=0、C=1、D=0（或任何使 g2=1 的 C/D 组合）即可。'
    ],
    data: {
      inputs: ['A', 'B', 'C', 'D'],
      gates: [
        { id: 'g1', type: 'AND', in: ['A', 'B'] },
        { id: 'g2', type: 'OR', in: ['C', 'D'] },
        { id: 'g3', type: 'NOT', in: ['g1'] },
        { id: 'g4', type: 'XOR', in: ['g2', 'g3'] },
        { id: 'g5', type: 'NOR', in: ['g4', 'g1'] }
      ],
      outputs: [{ name: 'CORE', src: 'g5', target: 1 }]
    },
    answer: 'CORE'
  });

  L({
    id: 47, title: '点亮边框', en: 'TARGET LIGHTS', engine: 'lights',
    brief: '这次不是全灭，而是让灯阵变成目标图案：外圈 12 盏全亮，中心 2×2 全灭。',
    task: '点击灯格，使当前灯阵与目标图案完全一致。',
    hints: [
      '先看目标与初始状态的差异，不要下意识地把所有灯都关掉。',
      '初始状态的中心 2×2 与目标相反，四个角也有差异。',
      '依次点击中心四格 (1,1)、(1,2)、(2,1)、(2,2)，再点左上角 (0,0) 和右下角 (3,3)。'
    ],
    data: H.lights(4, [5, 6, 9, 10, 0, 15], [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1]),
    answer: 'HALO'
  });

  L({
    id: 48, title: '五轮最终锁', en: 'CHAPTER 04 CHECKPOINT', engine: 'mastermind',
    brief: '第四章结业考核。锁芯变成 5 位数字，只给 9 次尝试——平均不到两次就要缩小一半范围。',
    task: '在 9 次尝试内破解 5 位密码。',
    hints: [
      '前两次先探测数字集合，例如 `00112`、`33445`，然后根据 ●/○ 总数判断哪些数字存在。',
      '如果某一位反复出现 ● 但位置不对，尝试把它与其他已确认的数字交换。',
      '密码是 `90417`。'
    ],
    data: { length: 5, secret: '90417', maxTries: 9 },
    answer: '90417'
  });

})(typeof window !== 'undefined' ? window : globalThis);
