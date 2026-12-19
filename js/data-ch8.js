/* Chapter 08 · 幽灵协议 GHOST PROTOCOL · nodes 085-096 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 85, title: '伪元素幽灵', en: 'CSS PSEUDO SECRET', engine: 'source',
    brief: '幽灵档案的页面上什么都没有，控制台却说覆盖层已经挂载。有些文字不在 DOM 里，而在样式表的 `::after` 中。',
    task: '检查页面、样式表和脚本线索，找出幽灵覆盖层伪元素里藏着的口令。',
    hints: [
      '页面源码里只引用了 `css/ghost.css` 和一个空的 `.ghost` 元素。',
      '打开「样式表」标签页，寻找 `.ghost::after` 的 `content` 属性。',
      '`content: "COBALT"` 就是伪元素显示的文字。'
    ],
    data: {
      url: 'https://ghost.zero/archive/7',
      defaultTab: 'page',
      tabs: {
        page: '<div class="fake-ghost"><div class="fake-ghost__noise">▓▒░ GHOST ARCHIVE ░▒▓</div><h3>档案 #7</h3><p>记录已被擦除。你看到的是覆盖层挂载前的空壳。</p><pre>SIGNAL: ███████</pre><small>zero-ghost / archive viewer v0.7</small></div>',
        source: '<!doctype html>\n<html>\n<head>\n  <link rel="stylesheet" href="css/ghost.css">\n</head>\n<body>\n  <section class="archive">\n    <h1>GHOST ARCHIVE #7</h1>\n    <p>record erased.</p>\n    <!-- overlay is rendered by .ghost::after -->\n    <div class="ghost" data-visible="false"></div>\n  </section>\n  <script src="js/ghost.js"></script>\n</body>\n</html>',
        style: '/* css/ghost.css */\n.ghost {\n  opacity: 0;\n  position: absolute;\n  inset: 0;\n}\n.ghost::after {\n  content: "COBALT";\n  letter-spacing: .4em;\n  color: #7df9c6;\n}',
        console: ['> mountGhost()', 'ghost overlay mounted (hidden)', 'hint: pseudo-elements are not in the DOM — inspect stylesheets']
      }
    },
    answer: 'COBALT'
  });

  L({
    id: 86, title: '幽灵的低语', en: 'FREQUENCY III', engine: 'freq',
    brief: '一段更长的单表替换密文。已知映射只有五个字母，剩下的要靠词形和频率自己拼出来。',
    task: '建立密文字母到明文字母的映射，解出电文，提交最后一个单词。',
    hints: [
      '先翻译已给出的 T、H、E、I、S，电文中会出现很多 `_HE`、`I_`、`_H_T` 这样的片段。',
      '句子结构是 `THE GHOST KEY IS _H_NTOM`；`PHANTOM` 中的 P、A、N、O、M 需要你补全。',
      '电文：`THE GHOST KEY IS PHANTOM`，口令为 `PHANTOM`。'
    ],
    data: H.freqPack('THE GHOST KEY IS PHANTOM', 303, ['T', 'H', 'E', 'I', 'S']),
    answer: 'PHANTOM'
  });

  L({
    id: 87, title: '纵向像素', en: 'PIXEL LSB: COLUMNAR', engine: 'pixel',
    brief: '另一张 8×12 的噪点图。这次就算找对了颜色通道，按常规的横向顺序读取也只会得到乱码——读取方向同样被做了手脚。',
    task: '找到正确的颜色通道和读取顺序，还原像素里的口令并提交。',
    hints: [
      '逐个检查 R、G、B 通道，并同时切换“横向 / 纵向”读取顺序。',
      '正确组合是 R 通道 + 纵向读取（一列一列往下读）。',
      '位流会解码成 `KEY:OBSIDIAN`。'
    ],
    data: H.pixelPack({ rows: 8, cols: 12, channel: 'r', order: 'col', message: 'KEY:OBSIDIAN', seed: 87 }),
    answer: 'OBSIDIAN'
  });

  L({
    id: 88, title: '幽灵的三层信封', en: 'LAYERED DECODE', engine: 'decode',
    brief: '这份幽灵电报裹了三层：Base64、整体反转和 ROT13。最外层看起来像 Base64，先拆它。',
    task: '按正确顺序拆开三层编码，提交电文中的口令。',
    hints: [
      '第一层：末尾有 `=`，用 B64 解码。',
      '剩下的文本似乎被倒着写且字母偏移了 13 位，顺序是 B64 → 反转 → ROT13。',
      '解出的电文是 `GHOST PROTOCOL: SPECTER`。'
    ],
    data: { encoded: H.encChain('GHOST PROTOCOL: SPECTER', ['b64', 'reverse', 'rot13']), steps: ['b64', 'reverse', 'rot13'] },
    answer: 'SPECTER'
  });

  L({
    id: 89, title: '幽灵日志', en: 'CAT & BASE64', engine: 'shell',
    brief: '`ghost.log` 里只有一行 Base64。别手工抄写——用管道让 `cat` 和 `base64 -d` 直接完成工作。',
    task: '拼出命令：用 `cat` 读取 `ghost.log`，通过管道交给 `base64 -d` 解码。',
    hints: [
      '结构：`cat 文件名 | base64 -d`。',
      '左边读取文件，右边解码，中间用竖线 `|` 连接。',
      '完整命令：`cat ghost.log | base64 -d`。'
    ],
    data: {
      prompt: 'ghost@zero:~$',
      tokens: ['ghost.log', 'base64', 'cat', '|', '-d'],
      answer: 'cat ghost.log | base64 -d',
      output: ['RkxBRzogUEhBTlRPTQ==', 'FLAG: PHANTOM']
    },
    answer: 'PHANTOM'
  });

  L({
    id: 90, title: '偏移两格', en: 'KEYBOARD SHIFT II', engine: 'cipher',
    brief: '又是错位的键盘，但这次值班员的手偏了两格，而且方向仍然是向右。',
    task: '使用键盘工具栏把每个字母向左还原 2 格，读出口令。',
    hints: [
      '工具默认偏移是 2，再点「向左还原」；观察预览是否成为英文单词。',
      '第一个密文字母向左两格会变回 D，第二个会变回 I。',
      '还原后是 `DISGUISE`（伪装 / 隐藏）——非常符合幽灵协议的作风。'
    ],
    data: { mode: 'keyboard', text: H.keyboardEnc('DISGUISE', 2), offset: 2 },
    answer: 'DISGUISE'
  });

  L({
    id: 91, title: '被隐藏的信号', en: 'MORSE: LAST WORD', engine: 'signal',
    brief: '一段很长的摩斯信号。幽灵把真正的口令藏在最后一个单词里，而且这次点划码默认被隐藏了。',
    task: '播放或显示完整摩斯码，对照码表还原最后一个单词并提交。',
    hints: [
      '先点「显示点划码」或播放信号；`/` 分隔单词。',
      '最后一段是 `.-- .-. .- .. - ....`。',
      '逐字查表：.--=W，.-.=R，.-=A，..=I，-=T，....=H → `WRAITH`。'
    ],
    data: { mode: 'morse', morse: H.morse('THE GHOST KEY IS WRAITH'), showMorse: false },
    answer: 'WRAITH'
  });

  L({
    id: 92, title: '蓝色通道', en: 'PIXEL LSB: BLUE', engine: 'pixel',
    brief: '第三张噪点图更宽，秘密藏在蓝色通道里，按行读取。绿色和红色通道只会给你漂亮的乱码。',
    task: '找到藏有文字的通道与读取顺序，还原口令并提交。',
    hints: [
      '逐个切换 R、G、B 通道，同时保持“横向”读取。',
      'B 通道的位平面会解码出一段可读文本。',
      '读数为 `KEY:ECLIPSE`，口令为 `ECLIPSE`。'
    ],
    data: H.pixelPack({ rows: 8, cols: 12, channel: 'b', order: 'row', message: 'KEY:ECLIPSE', seed: 92 }),
    answer: 'ECLIPSE'
  });

  L({
    id: 93, title: '幽灵的异或封印', en: 'CHECKSUM: XOR', engine: 'checksum',
    brief: '幽灵日志的封印使用逐字节异或校验。你只需要找到两个十六进制字符，让 `GHOST:KEY:` 的异或结果等于目标值。',
    task: '转动两个转轮，构造正确的后缀，使异或校验和目标一致，然后注入。',
    hints: [
      '固定第一位为 `D`，再上下拨动第二位，观察校验和的变化。',
      '异或每一位都会让校验和在某个位上翻转，找到让结果等于目标的组合。',
      '正确后缀是 `D3`。'
    ],
    data: H.checksumPack('GHOST:KEY:', 'D3', 'xor'),
    answer: 'D3'
  });

  L({
    id: 94, title: '边缘缓存投毒', en: 'NETWORK HEADERS', engine: 'source',
    brief: '缓存节点状态页一切正常，但控制台对象里有一个可疑的 `key`，网络响应头里也有一个同名的 `X-Cache-Key`。',
    task: '检查网络响应头和 Base64 值，提交解码后的口令。',
    hints: [
      '切到「网络」标签页，查看响应头 `X-Cache-Key`。',
      '值是 `Q0lOREVS`，这是一串 Base64；`Q0lO` 解码为 `CIN`。',
      '完整 Base64 解码结果是 `CINDER`。'
    ],
    data: {
      url: 'https://cache.zero/status',
      defaultTab: 'page',
      tabs: {
        page: '<div class="fake-cache"><div class="fake-cache__row"><span>CACHE NODE</span><b>edge-17</b></div><div class="fake-cache__row"><span>HIT RATIO</span><b>98.2%</b></div><div class="fake-cache__row"><span>POISONED</span><b class="ok">false</b></div><p>所有边缘节点运行正常。</p></div>',
        source: '<!doctype html>\n<html>\n<head><title>edge-17 · cache status</title></head>\n<body>\n  <!-- edge function injects X-Cache-Key into every response -->\n  <div id="cache-status">loading…</div>\n  <script src="/js/cache-status.js"></script>\n</body>\n</html>',
        console: ['> cache.inspect()', '{ node: "edge-17", poison: false, key: "Q0lOREVS" }', '// key is echoed in response header X-Cache-Key'],
        network: [['HTTP/1.1', '200 OK'], ['Server', 'zero-edge/2.4'], ['X-Cache-Key', 'Q0lOREVS'], ['X-Cache-Age', '42'], ['Content-Type', 'application/json']]
      }
    },
    answer: 'CINDER'
  });

  L({
    id: 95, title: '阴影中的警句', en: 'FREQUENCY IV', engine: 'freq',
    brief: '一段关于“信号”和“阴影”的密文。只给了五个字母的映射，你需要更多依赖单词长度与双字母模式。',
    task: '补全替换映射，读出电文，提交最后一个单词。',
    hints: [
      '`_ _ _ _ _` 是最后一个单词的 6 个字母，开头是已给出的 `S H`。',
      '整句是 `TRUST THE SIGNAL FROM THE SHADOW`；口令就是最后一个词。',
      '`SHADOW`：S、H 已知，补上 A、D、O、W 即可。'
    ],
    data: H.freqPack('TRUST THE SIGNAL FROM THE SHADOW', 404, ['T', 'H', 'E', 'S', 'R']),
    answer: 'SHADOW'
  });

  L({
    id: 96, title: '幽灵档案', en: 'CHAPTER 08 CHECKPOINT', engine: 'source',
    brief: '第八章结业考核。目标口令由四个分片按 1→2→3→4 拼成，每个分片藏在不同的开发者工具面板里：源码、元素属性、样式表、控制台。',
    task: '找齐四个分片并按顺序拼成 8 位口令，提交答案。',
    hints: [
      '源码注释写着：分片 2 被迁移到了 data 属性；元素面板里能同时看到分片 1 和 4。',
      '分片 1=`AB`（data-shard-1），分片 4=`9D`（data-shard-4）；分片 3 在样式表的 `content` 里，是 `7C`。',
      '分片 2 在源码注释里是 `F3`；拼接：AB + F3 + 7C + 9D = `ABF37C9D`。'
    ],
    data: {
      url: 'https://ghost.zero/archive/final',
      defaultTab: 'page',
      tabs: {
        page: '<div class="fake-archive"><div class="fake-archive__stamp">SEALED</div><h3>幽灵档案 · 最终卷</h3><p>四个分片被拆散保管。集齐后按 1 → 2 → 3 → 4 的顺序拼接。</p><ol><li>分片 1 · 源代码</li><li>分片 2 · 迁移记录</li><li>分片 3 · 样式注入</li><li>分片 4 · 元素属性</li></ol><small>只有完整的 8 位口令才能解封档案。</small></div>',
        source: '<!doctype html>\n<html>\n<head>\n  <link rel="stylesheet" href="css/archive.css">\n</head>\n<body>\n  <main class="archive" id="ghost-archive"\n        data-shard-1="AB"\n        data-shard-4="9D"\n        data-visible="false">\n    <h1>GHOST ARCHIVE</h1>\n  </main>\n  <!-- maintenance: shard 2 (F3) was moved into a data attribute -->\n</body>\n</html>',
        elements: [
          { label: '<main id="ghost-archive">', props: [['class', 'archive'], ['data-shard-1', 'AB'], ['data-shard-4', '9D'], ['data-visible', 'false']] }
        ],
        style: '/* css/archive.css */\n.archive { display: block; }\n.archive::after {\n  content: "shard-3 = 7C";\n}',
        console: ['> archive.inspect()', 'archive mode: ghost', 'shard order locked: 1 → 2 → 3 → 4', 'shard 2 source: data attribute migration log'],
        network: [['X-Archive-Index', 'shard-1,shard-2,shard-3,shard-4'], ['X-Archive-State', 'sealed'], ['Server', 'zero-ghost']]
      }
    },
    answer: 'ABF37C9D'
  });

})(typeof window !== 'undefined' ? window : globalThis);
