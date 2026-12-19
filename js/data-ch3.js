/* Chapter 03 · 密码迷宫 CRYPTO LABYRINTH · nodes 025-036 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 25, title: '栅栏上的字', en: 'RAIL FENCE', engine: 'cipher',
    brief: '密文没有空格，所有字母都被上下折成三行，再按行读出。这是经典的栅栏密码。',
    task: '调整栅栏的行数，让字母重新排成可读的明文，提交其中口令。',
    hints: [
      '行数越多，字母越分散。先从 3 行开始试。',
      '三行栅栏展开后，前几个字母会变成 `THEPASS...`。',
      '明文是 `THEPASSCODEISVAULT`，最后一个单词就是口令。'
    ],
    data: { mode: 'railfence', text: H.railEnc('THEPASSCODEISVAULT', 3), initialRails: 2, minRails: 2, maxRails: 6 },
    answer: 'VAULT'
  });

  L({
    id: 26, title: '频率的指纹', en: 'FREQUENCY ANALYSIS', engine: 'freq',
    brief: '这是一段单表替换密文：每个明文字母始终被同一个密文字母替代。频率不会说谎。',
    task: '建立密文字母到明文字母的映射，解出电文，并提交最后一个单词。',
    hints: [
      '密文里出现最多的单个字母，很可能是 E、T 或 A。先利用已经给出的映射。',
      '口令是最后一个单词，长度 6。前两个字母 C、I 已知，`C I _ H E _` 会是什么？',
      'P 对应最后第二个字母；补上 R 后得到 `CIPHER`。'
    ],
    data: H.freqPack('THE ACCESS CODE IS CIPHER', 101, ['T', 'H', 'E', 'C', 'O', 'D', 'I', 'S', 'A', 'P']),
    answer: 'CIPHER'
  });

  L({
    id: 27, title: '异或暗门', en: 'XOR CIPHER', engine: 'bitlab',
    brief: '一段文字被逐字节异或加密，密钥是一个 4 字母单词。密文只剩十六进制。异或的妙处是：再用同一个密钥做一次，就会变回明文。',
    task: '在 XOR 终端输入正确密钥，从解出的文本中读出通关口令。',
    hints: [
      '密钥提示：不是 PORT，也不是 HOST，而是网络拓扑里的一个“节点”。',
      '输入密钥 `NODE`，每个密钥字节会循环与密文字节异或。',
      '解密结果形如 `ACCESS CODE: ORBIT`。'
    ],
    data: { mode: 'xor', cipherHex: H.xorHex('ACCESS CODE: ORBIT', 'NODE'), keyHint: '4 个字母：网络中的一个“节点”', key: 'NODE' },
    answer: 'ORBIT'
  });

  L({
    id: 28, title: '校验和非得凑', en: 'CHECKSUM FORGE', engine: 'checksum',
    brief: '网关只检查两件事：后缀是 2 位十六进制数，且整个数据包的字节和（模 256）等于目标校验和。至于后缀是什么，它不在乎。',
    task: '拨动两个字符转轮，构造一个后缀，使 `PKT:CORE:` + 后缀 的字节和等于目标校验和，然后注入数据包。',
    hints: [
      '目标校验和 =（`PKT:CORE:` 的字节和 + 后缀两个字符的 ASCII 码）mod 256。',
      '先固定第一位为 `7`，再上下拨动第二位，观察左侧实时校验和。',
      '正确后缀是 `7A`。'
    ],
    data: H.checksumPack('PKT:CORE:', '7A', 'sum'),
    answer: '7A'
  });

  L({
    id: 29, title: '三位锁芯', en: 'MASTERMIND 3', engine: 'mastermind',
    brief: '密码锁由 3 位数字组成，数字可以重复。每次猜测后，锁会告诉你有几位数字和位置都正确（●），以及有几位数字正确但位置不对（○）。',
    task: '在 7 次尝试内推断出正确密码。',
    hints: [
      '先用 `000`、`111` 这类重复数字快速确定哪些数字存在。',
      '● 表示数字与位置都对；○ 只表示数字对但位置不对。',
      '密码由 4、8、2 组成，顺序是 `482`。'
    ],
    data: { length: 3, secret: '482', maxTries: 7 },
    answer: '482'
  });

  L({
    id: 30, title: '关灯矩阵', en: 'LIGHTS OUT', engine: 'lights',
    brief: '3×3 灯阵被点亮了几格。每按下一格，它自己以及上下左右相邻的灯都会翻转状态。',
    task: '点击灯格，让所有灯全部熄灭。',
    hints: [
      '按同一格两次等于没按，所以每格最多需要考虑按一次。',
      '对角线上三格都亮着。试着点击中心，再观察四个角。',
      '点击左上角、中心、右下角（顺序任意）。'
    ],
    data: H.lights(3, [0, 4, 8]),
    answer: 'DARK'
  });

  L({
    id: 31, title: '培根的双字母', en: 'BACON CIPHER', engine: 'cipher',
    brief: '每个字母被写成五个 A/B 的组合，像一串二进制指纹。这就是培根密码。',
    task: '对照 24 字母培根表逐组翻译，提交还原出的口令。',
    hints: [
      '每 5 个 A/B 对应一个字母，A 当作 0、B 当作 1 也可以。',
      '第一组 `BAAAB` 查表是 S，第二组 `ABAAA` 是 I。',
      '把 6 组全部翻译出来就是 `SIGNAL`。'
    ],
    data: { mode: 'bacon', text: H.baconEnc('SIGNAL') },
    answer: 'SIGNAL'
  });

  L({
    id: 32, title: '四轮密码锁', en: 'MASTERMIND 4', engine: 'mastermind',
    brief: '锁芯升级为 4 位数字，尝试次数仍然是 8 次。耐心与排除法比运气可靠。',
    task: '在 8 次尝试内找出 4 位密码。',
    hints: [
      '先猜 `0123` 和 `4567`，通过 ○ 和 ● 的总数判断哪些数字在密码里。',
      '确定数字集合后，再逐个固定位置。',
      '密码是 `2718`（自然常数 e 的前四位）。'
    ],
    data: { length: 4, secret: '2718', maxTries: 8 },
    answer: '2718'
  });

  L({
    id: 33, title: '异或校验轮', en: 'XOR CHECKSUM', engine: 'checksum',
    brief: '这次不是求和，而是把所有字节做异或（XOR），得到一个字节的校验值。异或对顺序不敏感，但每个字节都必须刚好抵消。',
    task: '拨动后缀转轮，使 `AUTH:ROOT:` + 后缀 的逐字节异或结果等于目标校验和，然后注入。',
    hints: [
      'XOR 的性质：a ^ a = 0。把 `AUTH:ROOT:` 的异或结果先算出来，再找两个字符让它归零到目标。',
      '固定第一位为 `C`，上下拨动第二位，找出让校验和变成目标的组合。',
      '正确后缀是 `C5`。'
    ],
    data: H.checksumPack('AUTH:ROOT:', 'C5', 'xor'),
    answer: 'C5'
  });

  L({
    id: 34, title: '信任的端口', en: 'FREQUENCY II', engine: 'freq',
    brief: '第二段替换密文更长，但给出的已知映射更少。别猜整句，先盯住重复模式。',
    task: '破解替换映射，提交电文最后一个单词。',
    hints: [
      '先找两个单词之间的重复模式；`THE` 已经通过映射给出了一部分。',
      '整句是一句常见的安全格言：`NEVER TRUST THE OPEN PORT`（永远不要信任开放的端口）。',
      '最后一个单词是 `PORT`。'
    ],
    data: H.freqPack('NEVER TRUST THE OPEN PORT', 202, ['T', 'H', 'E', 'R', 'S']),
    answer: 'PORT'
  });

  L({
    id: 35, title: '偏移二十一', en: 'CAESAR 21', engine: 'cipher',
    brief: '又是凯撒密码，但这次偏移量是 21。有人以为数字越大越安全。',
    task: '把轮盘调到偏移 21（或等价的 −5），读出星图里的口令。',
    hints: [
      '密文由明文每个字母向后移动 21 位得到，解密时轮盘也拨到 21。',
      '向后 21 位等价于向前 5 位。',
      '明文是 `THE STAR MAP POINTS TO NEBULA`，口令为 `NEBULA`。'
    ],
    data: { mode: 'caesar', text: H.caesarEnc('THE STAR MAP POINTS TO NEBULA', 21) },
    answer: 'NEBULA'
  });

  L({
    id: 36, title: '四层保险箱', en: 'CHAPTER 03 CHECKPOINT', engine: 'decode',
    brief: '第三章结业考核。对方给数据套了四层外壳，并且故意把最外层倒过来放，好让粗心的人第一步就出错。',
    task: '观察载荷形态，按正确顺序拆掉四层编码，提交最终口令。',
    hints: [
      '顺序是：反转 → ROT13 → Base64 → 十六进制。提示：Base64 末尾的 `=` 只会在反转之后出现。',
      '每拆对一层，载荷会变短并露出下一层的特征。',
      '最终明文是 `ARCHIVE: OBLIVION`。'
    ],
    data: { encoded: H.encChain('ARCHIVE: OBLIVION', ['reverse', 'rot13', 'b64', 'hex']), steps: ['reverse', 'rot13', 'b64', 'hex'] },
    answer: 'OBLIVION'
  });

})(typeof window !== 'undefined' ? window : globalThis);
