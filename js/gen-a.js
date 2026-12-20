/* ZERO PROTOCOL · generated level functions A: ciphers, bitlab, signal, decode, checksum, radix, hamming, mastermind */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var G = ZP.GEN = ZP.GEN || {};
  var pick = G.pick, sh = G.shuffle, gi = G.int;

  function L(title, en, brief, task, hints, data, answer, knowledge) {
    return { title: G.title(title), en: en, brief: brief, task: task, hints: hints, data: data, answer: answer, knowledge: knowledge };
  }

  /* ================================================================== *
   * cipher
   * ================================================================== */
  G.cipher = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var modes = ['caesar', 'atbash', 'affine', 'keyboard', 'railfence', 'bacon'];
    var mode = modes[seq % modes.length];
    var token, plain, text, data, brief, task, hints, knowledge, title, en;

    if (mode === 'caesar') {
      token = G.pass(rng);
      var tmpl = pick(rng, ['THE PASSCODE IS ', 'THE HIDDEN WORD IS ', 'ACCESS CODE IS ', 'THE GATE WORD IS ', 'SIGNAL REVEALS ']);
      plain = tmpl + token;
      var shift = gi(rng, 1, 25);
      text = ZP.caesar(plain, shift);
      data = { mode: 'caesar', text: text };
      title = pick(rng, ['偏移的余温', '轮盘上的雾', '错位的广播', '静默的旋转']);
      en = 'CAESAR SHIFT';
      brief = '一段被整体偏移的广播。字母表被旋转了 ' + shift + ' 格，明文的句子结构仍然藏在字母频率里。';
      task = '把凯撒轮盘拨到偏移 ' + shift + '（或等价的 −' + (26 - shift) + '），从解出的明文里读出通关口令。';
      hints = ['密文里反复出现的三字母组通常对应 `THE`；用它反推偏移量。', '把轮盘拨到 ' + shift + '，观察预览中出现的英文单词。', '通关口令是明文最后一个单词：' + token + '。'];
      knowledge = '凯撒密码的密钥空间只有 26 种偏移，只能当作教学玩具，不能保护真实数据。本题使用偏移 ' + shift + '，解密即把字母表回拨 ' + shift + ' 位。';
    } else if (mode === 'atbash') {
      token = G.pass(rng);
      plain = pick(rng, ['THE VAULT WORD IS ', 'THE SIGNAL SAYS ', 'THE MIRROR SHOWS ', 'THE ARCHIVE HOLDS ']) + token;
      text = ZP.atbash(plain);
      data = { mode: 'atbash', text: text };
      title = pick(rng, ['镜面回声', '倒映的密钥', '反向字母表', '镜像档案']);
      en = 'ATBASH MIRROR';
      brief = '这扇门只反射字母表：A 与 Z 互换、B 与 Y 互换。镜像不会改变字母的出现频率。';
      task = '用镜像映射逐字还原密文，提交其中的通关口令。';
      hints = ['对照镜像映射表：A↔Z，B↔Y，C↔X……', '单词 `GSV` 是 `THE`，`RHKIVG` 是 `SECRET`。', '最后一个单词 ' + token + ' 就是口令。'];
      knowledge = 'Atbash 是一种固定的单表替换，无法隐藏字母频率；知道它使用镜像规则后即可瞬间解密。本题口令为 ' + token + '。';
    } else if (mode === 'affine') {
      token = G.pass(rng);
      plain = pick(rng, ['THE CODE WORD IS ', 'THE SIGNAL REVEALS ', 'THE VAULT SAYS ', 'THE GATE TOKEN IS ']) + token;
      var aChoices = ZP.AFFINE_A.slice(1);
      var a = pick(rng, aChoices), b = gi(rng, 1, 25);
      text = ZP.affine(plain, a, b);
      data = { mode: 'affine', text: text };
      title = pick(rng, ['仿射之锁', '乘数与偏移', '线性迷宫', '模 26 的伪装']);
      en = 'AFFINE CIPHER';
      brief = '仿射密码对每个字母做一次模 26 的线性变换：E(x) = (a·x + b) mod 26。a 必须与 26 互质，否则无法还原。';
      task = '调整 a 与 b，让明文预览恢复成可读句子，再提交其中的通关口令。';
      hints = ['解密公式为 D(y) = a⁻¹·(y − b) mod 26；可以先用已知单词反推参数。', '当 a 与 b 取正确值时，预览中的 `WKH` 会变成 `THE`，整句也会变回英文。', '正确参数是 a=' + a + '、b=' + b + '；口令是最后一个单词 ' + token + '。'];
      knowledge = '仿射密码是凯撒密码的推广，密钥空间约为 φ(26)×26 = 312 种，依然经不起穷举。本题 a=' + a + '、b=' + b + '，解密口令为 ' + token + '。';
    } else if (mode === 'keyboard') {
      var off = gi(rng, 1, 3);
      token = G.kbPass(rng, off);
      var safePrefixes = ['CODE', 'LOCK', 'DATA', 'SAFE', 'KEY'].filter(function (w) { return G.kbRoundTrip(w, off); });
      plain = pick(rng, safePrefixes) + ' ' + token;
      text = H.keyboardEnc(plain, off);
      data = { mode: 'keyboard', text: text, offset: off };
      title = pick(rng, ['指间的偏移', '错位的键帽', '键盘幽灵', '滑动的指尖']);
      en = 'KEYBOARD SHIFT';
      brief = '值班员录入口令时，每根手指都向右偏了 ' + off + ' 格。空格不受影响，但字母都换成了右边第 ' + off + ' 个键。';
      task = '用键盘工具把每个字母向左还原 ' + off + ' 格，读出口令。';
      hints = ['看 QWERTY 键盘：每个密文字母左边第 ' + off + ' 个键才是原字母。', '先点击「向左还原 ' + off + ' 格」，观察预览是否恢复成英文短语。', '还原后的口令是 ' + token + '。'];
      knowledge = '键盘错位属于人为录入错误，不是密码学变换；使用密码管理器可以避免这类错误。本题向右偏移 ' + off + ' 格，正确还原为 ' + token + '。';
    } else if (mode === 'railfence') {
      token = G.pass(rng);
      var rails = gi(rng, 3, 6);
      plain = ('THEPASSCODEIS' + token).toUpperCase();
      text = ZP.railEncode(plain, rails);
      data = { mode: 'railfence', text: text, initialRails: 2, minRails: 2, maxRails: 7 };
      title = pick(rng, ['之字形的栅栏', '折叠的明文', '栅栏与回声', '换位迷踪']);
      en = 'RAIL FENCE';
      brief = '栅栏密码不替换字母，只改变顺序：明文按之字形写入 ' + rails + ' 行，再逐行读出。12 种以内的行数都可以穷举。';
      task = '调整栅栏行数，把无空格的密文展开成可读明文，提交其中的口令。';
      hints = ['行数越多，字母越分散；从 3 行开始逐步增加。', '正确行数是 ' + rails + '，展开后应能看到 `THEPASSCODEIS`。', '明文是 `THEPASSCODEIS' + token + '`。'];
      knowledge = '栅栏密码属于换位密码：字母频率不变，只改变位置；行数很少时可以穷举。本题行数 ' + rails + '，口令 ' + token + '。';
    } else {
      token = G.baconPass(rng);
      var wordPool = ['THE', 'KEY', 'IS', 'CODE', 'SIGNAL', 'SECRET', 'GHOST', 'VAULT', 'TOKEN'];
      var wp = sh(rng, wordPool).filter(function (w) { return !/[JV]/.test(w); });
      plain = wp.slice(0, 3).join(' ') + ' ' + token;
      text = H.baconEnc(plain);
      data = { mode: 'bacon', text: text };
      title = pick(rng, ['A 与 B 的密语', '五位的指纹', '培根的低语', '双字母织机']);
      en = 'BACON CIPHER';
      brief = '每个字母被写成 5 个 A/B 的组合，共 24 个有效码字（I/J、U/V 合并）。它既不是替换也不是换位，而是一套二进制式编码。';
      task = '对照 24 字母培根表逐组翻译，提交还原出的口令。';
      hints = ['每 5 组 A/B 对应一个字母；把 A 看作 0、B 看作 1 也可以。', '开头 `' + ZP.baconEncode(wp[0]).split(' ').slice(0, 1)[0] + '` 对应 ' + (ZP.baconDecode(ZP.baconEncode(wp[0]))[0]) + '，`' + ZP.baconEncode('THE').split(' ')[0] + '` 对应 T。', '最后一个单词是 ' + token + '。'];
      knowledge = '培根密码用 5 位二进制模式表示字母，早期常借助两种字体隐藏信息，本质是隐写/编码而非加密。本题编码的明文为 `' + plain + '`。';
    }
    return L(title, en, brief, task, hints, data, token, knowledge);
  };

  /* ================================================================== *
   * frequency analysis
   * ================================================================== */
  G.FREQ_PHRASES = [
    'TRUST BEGINS WITH VERIFICATION', 'PATCH THE SYSTEM BEFORE THE ATTACK', 'LOGS REMEMBER WHAT USERS FORGET',
    'THE FIREWALL IS NOT A FORTRESS', 'PRIVILEGE MUST BE EARNED AND REVIEWED', 'BACKUPS ARE USELESS UNTIL RESTORED',
    'THE PASSWORD DIES IN PLAINTEXT', 'A SIGNAL HIDDEN IN THE NOISE', 'THE GHOST WALKS THROUGH THE GATEWAY',
    'DEFENSE IN DEPTH STOPS THE INTRUDER', 'ALWAYS HASH THE SECRET WITH SALT', 'THE AUDIT TRAIL TELLS THE TRUTH',
    'ZERO TRUST MEANS VERIFY EVERYTHING', 'THE CACHE LEAKS PRIVATE DATA', 'QUARANTINE THE HOST AND ISOLATE THE SEGMENT',
    'PACKETS NEVER LIE ABOUT THEIR ORIGIN', 'ROTATE THE KEYS AFTER EVERY INCIDENT', 'THE SHADOW LEFT A TRACE IN THE PIXELS',
    'A STRONG KEY IS LONG AND RANDOM', 'THE GATEWAY WATCHES EVERY PACKET', 'NEVER CLICK THE LINK IN THE MESSAGE',
    'THE INSIDER KNOWS WHERE THE VAULT IS', 'EVERY OPEN PORT IS A POSSIBLE DOOR', 'THE ROOT CAUSE HIDES IN THE KERNEL',
    'BACKDOORS LOVE DEFAULT CREDENTIALS', 'THE HONEYPOT WAITS FOR THE CURIOUS', 'MONITOR THE TRAFFIC AND TRUST NOTHING',
    'THE HASH COLLIDED AND THE SEAL BROKE', 'ENCODING IS NOT ENCRYPTION', 'THE SECRET LIVES IN THE LOWEST BIT PLANE',
    'A GOOD NONCE IS NEVER REUSED', 'THE PROTOCOL SPEAKS IN SILENCE', 'THE CIPHER BOWS TO FREQUENCY',
    'ANALYSTS READ BETWEEN THE LOG LINES', 'KEEP THE PRIVATE KEY OFFLINE', 'THE LAST LINE OF DEFENSE IS PEOPLE',
    'SECURITY IS A JOURNEY NOT A DESTINATION', 'VERIFY THE SOURCE BEFORE YOU CLICK', 'KEYS BELONG IN A HARDWARE MODULE',
    'THE ALARM SOUNDED TOO LATE'
  ];
  G.freq = function (ctx) {
    var rng = ctx.rng;
    var phrase = G.FREQ_PHRASES[ctx.seq % G.FREQ_PHRASES.length];
    var words = phrase.split(' ');
    var answer = words[words.length - 1];
    var letters = phrase.replace(/[^A-Z]/g, '').split('');
    var distinct = letters.filter(function (v, i, a) { return a.indexOf(v) === i; });
    var nonAnswer = distinct.filter(function (c) { return answer.indexOf(c) === -1; });
    var ansLetters = answer.split('').filter(function (v, i, a) { return a.indexOf(v) === i; });
    var givenCount = Math.max(3, Math.min(8, 8 - Math.floor((ctx.seq % 9) / 2)));
    var given = sh(rng, nonAnswer).slice(0, Math.max(0, givenCount - Math.min(1, ansLetters.length)));
    // ensure at least one answer letter stays unknown for longer words
    if (given.length < givenCount) {
      var addable = sh(rng, ansLetters).slice(0, Math.max(0, ansLetters.length - 1));
      given = given.concat(addable).slice(0, givenCount);
    }
    if (!given.length) given = distinct.slice(0, 1);
    var seed = (ctx.id * 7919 + 31) >>> 0;
    var data = H.freqPack(phrase, seed, given);
    var first = answer.charAt(0), last = answer.charAt(answer.length - 1);
    var title = pick(rng, ['频率的指纹', '字母的呼吸', '无声的统计', '替换的裂痕', '重复的韵律']) + ' · ' + answer;
    return L(title, 'SUBSTITUTION CIPHER',
      '单表替换密码为每个明文字母固定映射一个密文字母。已知 ' + given.length + ' 个映射，剩下的要靠词长、重复模式和字母频率推断。',
      '补全密文字母到明文字母的映射，解出电文，并提交最后一个单词。',
      ['先翻译已知映射（琥珀色）。寻找只有一个或两个字母的短文，它们往往是 A、I、OF、IS、TO、THE。',
        '最后一个单词有 ' + answer.length + ' 个字母，以 ' + first + ' 开头、以 ' + last + ' 结尾；在密文中找到对应的字母模式。',
        '电文大意：`' + phrase + '`；口令为 ' + answer + '。'],
      data, answer,
      '单表替换保留字母频率与重复模式；英语中 E/T/A/O/I/N 最常见，双字母组合 TH、HE、IN、ER 是主要突破口。本题给了 ' + given.length + ' 个已知映射，口令 ' + answer + '。');
  };

  /* ================================================================== *
   * bitlab
   * ================================================================== */
  G.bitlab = function (ctx) {
    var rng = ctx.rng, mode = ctx.seq % 3 === 0 ? 'ascii' : 'xor';
    if (mode === 'ascii') {
      var target = pick(rng, G.PASSCODES.filter(function (t) { return t.length >= 4 && t.length <= 6; }));
      var tb = ZP.textToBytes(target);
      var initial = tb.slice();
      var flips = [];
      for (var i = 0; i < initial.length; i++) {
        if (G.chance(rng, 0.72)) {
          var bit = gi(rng, 0, 7);
          initial[i] ^= (1 << bit);
          flips.push('字节 ' + (i + 1) + ' 第 ' + bit + ' 位');
        }
      }
      if (!flips.length) { initial[0] ^= 1; flips.push('字节 1 第 0 位'); }
      // avoid flips that cancel out producing target
      if (initial.every(function (b, k) { return b === tb[k]; })) { initial[0] ^= 1; flips.push('字节 1 第 0 位'); }
      var title = pick(rng, ['被翻转的字节', '噪声中的口令', '位错误的修复', '二进制创可贴']) + ' · ' + target;
      return L(title, 'BIT REPAIR',
        '一组 ASCII 字节在传输中被打坏了。目标口令是 `' + target + '`，每个字节至多有一位被翻转。',
        '逐个翻转错误的比特，让字节序列恢复成 `' + target + '` 的 ASCII 编码。',
        ['1 字节 = 8 比特；A=65、a=97，数字和字母在 ASCII 表里连续排列。', '对照目标字符的 ASCII 二进制，找出每个字节中不同的那一位。', '需要翻转的位置：' + flips.join('、') + '。'],
        { mode: 'ascii', initial: initial, target: target }, target,
        'ASCII 用 7 位表示 128 个基础字符，现代计算机以 8 位字节存储；单比特翻转可用异或 1 修正。本题口令 `' + target + '` 的字节为 ' + tb.map(function (b) { return '0x' + G.hex(b); }).join(' ') + '。');
    }
    var keyPool = [
      { key: 'NODE', clue: '网络中的一个“节点”' }, { key: 'PORT', clue: '网络通信的“端口”' },
      { key: 'MASK', clue: '子网掩码的英文“掩码”' }, { key: 'LOCK', clue: '“锁”的英文' },
      { key: 'ECHO', clue: '“回声”的英文' }, { key: 'KEY', clue: '“密钥”的英文' },
      { key: 'ROOT', clue: 'Linux 超级用户的用户名' }, { key: 'PING', clue: '探测连通性的命令' },
      { key: 'BYTE', clue: '8 个比特组成的单位' }, { key: 'HOST', clue: '网络中的“主机”' }
    ];
    var kp = pick(rng, keyPool);
    var token = G.pass(rng);
    var plain = pick(rng, ['ACCESS CODE: ', 'THE CODE IS ', 'SECRET WORD: ', 'SIGNAL READS ']) + token;
    var data = { mode: 'xor', cipherHex: H.xorHex(plain, kp.key), keyHint: '密钥是“' + kp.clue + '”：' + kp.key.length + ' 个字母', key: kp.key };
    var title = pick(rng, ['异或的暗门', '重复密钥的破绽', 'XOR 回声', '加密字节走廊']) + ' · ' + token;
    return L(title, 'XOR TERMINAL',
      '一段明文用重复密钥逐字节异或加密。XOR 满足 a ⊕ a = 0，因此用同一密钥再异或一次就能还原。',
      '在 XOR 终端输入正确密钥，从解出的文本中读出通关口令。',
      ['密钥提示：' + kp.clue + '，共 ' + kp.key.length + ' 个字母。', '把密钥逐字节循环与密文字节异或；明文应出现 `ACCESS CODE` 或 `THE CODE IS`。', '正确密钥是 `' + kp.key + '`，解出的口令是 ' + token + '。'],
      data, token,
      'XOR 是最基础的流密码构件；若密钥短于明文且被重复使用，就会暴露统计规律。本题密钥 `' + kp.key + '`、口令 ' + token + '；现实中应使用一次一密或带随机数的认证加密。');
  };

  /* ================================================================== *
   * signal (Morse)
   * ================================================================== */
  G.SIGNAL_PHRASES = [
    'THE SIGNAL POINTS TO BEACON', 'THE LAST WORD IS SHADOW', 'GHOST KEY IS WRAITH', 'FOLLOW THE LIGHT TO HARBOR',
    'THE VAULT ANSWERS WITH ECHO', 'A HIDDEN MESSAGE SAYS ORBIT', 'LISTEN CLOSELY FOR VECTOR', 'THE CODE WORD IS PRISM',
    'CIPHER LEAVES NO TRACE', 'THE BEACON CALLS THE FALCON', 'NEBULA WAITS BEYOND THE GATE', 'SILENT SIGNAL SPELLS ONYX'
  ];
  G.signal = function (ctx) {
    var rng = ctx.rng;
    var plain = G.SIGNAL_PHRASES[ctx.seq % G.SIGNAL_PHRASES.length];
    var words = plain.split(' ');
    var answer = words[words.length - 1];
    var show = ctx.seq % 3 !== 2;
    var data = { mode: 'morse', morse: H.morse(plain), showMorse: show };
    return L(pick(rng, ['摩斯暗语', '滴答密钥', '长短之间', '无线电的低语']) + ' · ' + answer, 'MORSE SIGNAL',
      '旧中继台发送了一段摩斯信号。点与划的节奏对应字母，斜杠分隔单词；' + (show ? '点划码显示在播放条下方。' : '这一次点划码默认被隐藏，需要你主动显示或仔细听节奏。'),
      '播放或显示完整摩斯码，对照码表还原电文，提交最后一个单词。',
      [show ? '每 5 个以内的符号组成一个字母，`/` 分隔单词；先找最后一个 `/` 后面的部分。' : '点「显示点划码」或按播放按钮；`/` 表示单词间隔。',
        '最后一个单词的摩斯码是 `' + H.morse(answer) + '`。',
        '逐字查表，最后一个单词是 ' + answer + '。'],
      data, answer,
      '摩斯码是变长前缀编码：字母之间需要间隔，单词之间间隔更长；它没有加密，只是编码。本题明文为 `' + plain + '`，口令 ' + answer + '。');
  };

  /* ================================================================== *
   * decode
   * ================================================================== */
  G.decode = function (ctx) {
    var rng = ctx.rng;
    var token = G.pass(rng);
    var template = pick(rng, ['KEY={T}', 'CODE:{T}', 'VAULT/{T}', 'ACCESS-{T}', 'FINAL:{T}', 'TOKEN={T}']);
    var plain = template.replace('{T}', token);
    var count = ctx.seq < 8 ? 2 : ctx.seq < 22 ? 3 : 4;
    var all = ['hex', 'b64', 'url', 'reverse', 'rot13'];
    var steps = sh(rng, all).slice(0, count);
    // avoid a chain where rot13 hits digits-only content at the wrong layer: encodeChain always valid; decode order is always valid.
    var encoded = H.encChain(plain, steps);
    var data = { encoded: encoded, steps: steps };
    var titles = ['拆开信封', '层层上锁', '编码套娃', '数据剥壳', '载荷拆解'];
    var labels = steps.map(function (s) { return ZP.CODERS[s].title; });
    return L(pick(rng, titles) + ' · ' + count + ' 层', 'LAYERED DECODER',
      '载荷被 ' + count + ' 层经典编码依次包裹。它们只提供混淆，不提供密码学强度；从最外层特征开始剥。',
      '选择正确的解码器逐层拆解载荷，提交最终明文里的口令。',
      [ '先看当前载荷的外观：全十六进制、末尾 `=`、`%XX`、倒序或字母整体移位，各自对应一种解码器。',
        '第 1 层应使用「' + labels[0] + '」。',
        '正确顺序：' + labels.join(' → ') + '；最终口令为 ' + token + '。' ],
      data, token,
      'Hex 每字节 2 位、Base64 每 3 字节 4 字符、URL 百分号转义、反转与 ROT13 都属于编码/混淆，不是加密。本题共 ' + count + ' 层：' + labels.join(' → ') + '，口令 ' + token + '。');
  };

  /* ================================================================== *
   * checksum
   * ================================================================== */
  G.CHECK_PREFIXES = ['PKT:CORE:', 'LOG:ADMIN:', 'AUTH:ROOT:', 'GHOST:KEY:', 'TOKEN:VAULT:', 'SYNC:EDGE:', 'AUDIT:2026:', 'PORT:KNOCK:', 'NODE:RELAY:', 'TRACE:EDGE:'];
  G.checksum = function (ctx) {
    var rng = ctx.rng;
    var mode = ctx.seq % 2 === 0 ? 'sum' : 'xor';
    var prefix = pick(rng, G.CHECK_PREFIXES) + G.int(rng, 10, 999) + ':';
    var len = ctx.seq % 4 === 3 ? 3 : 2;
    var charset = '0123456789ABCDEF';
    var solution = '';
    for (var i = 0; i < len; i++) solution += pick(rng, charset.split(''));
    var initial = '0'.repeat(len);
    // ensure initial state is not already the target
    var guard = 0;
    while (ZP.checksum(mode, prefix + initial) === ZP.checksum(mode, prefix + solution) && guard++ < 30) {
      solution = solution.slice(0, -1) + pick(rng, charset.split(''));
    }
    var data = H.checksumPack(prefix, solution, mode);
    var label = mode === 'sum' ? '字节和' : '逐字节异或';
    return L(pick(rng, ['校验和伪造', '无密钥的封印', '线性校验裂口', '被重算的摘要']) + ' · ' + solution, mode === 'sum' ? 'CHECKSUM FORGE · SUM' : 'CHECKSUM FORGE · XOR',
      '网关只验证一个 ' + (mode === 'sum' ? '字节求和（mod 256）' : '逐字节异或') + ' 校验和，而不验证是谁算的。只要让伪造数据包的 ' + label + ' 等于目标值，网关就会放行。',
      '转动 ' + len + ' 个十六进制字符转轮，使 `' + prefix + '` + 后缀 的' + label + '等于目标校验和，然后注入数据包。',
      ['校验和是公开算法：目标 = ' + (mode === 'sum' ? '所有字节 ASCII 值之和模 256' : '所有字节按位异或的结果') + '。',
        mode === 'sum' ? '每拨动一个转轮，校验和会按该字符 ASCII 值变化；先固定前 ' + (len - 1) + ' 位，再调整最后一位。' : 'XOR 对顺序不敏感，a⊕a=0；固定前 ' + (len - 1) + ' 位后，最后一位可以唯一补齐目标。',
        '正确后缀是 `' + solution + '`（前 ' + (len - 1) + ' 位 ' + solution.slice(0, -1) + '，最后一位 ' + solution.slice(-1) + '）。'],
      data, solution,
      '无密钥校验和只能发现随机传输错误，无法抵抗恶意篡改：攻击者可以修改数据后重新计算校验和。本题用' + label + '演示这一缺陷，正确后缀 ' + solution + '。');
  };

  /* ================================================================== *
   * radix / two's complement
   * ================================================================== */
  var BASE_NAMES = { 2: '二进制', 8: '八进制', 10: '十进制', 16: '十六进制' };
  G.radix = function (ctx) {
    var rng = ctx.rng;
    var mode = ctx.seq % 2 === 0 ? 'convert' : 'twos';
    if (mode === 'convert') {
      // first generated radix levels are conversions, which makes the later two's-complement levels feel like a step up
      var pairs = [[10, 16], [16, 10], [2, 10], [10, 2], [2, 16], [16, 2], [8, 10], [10, 8], [16, 8], [8, 16]];
      var pair = pairs[ctx.seq % pairs.length];
      var from = pair[0], to = pair[1];
      var max = ctx.seq < 8 ? 255 : (ctx.seq < 22 ? 4095 : 65535);
      var minVal = from === 2 && to === 16 ? 16 : 9;
      var dec = gi(rng, minVal, max);
      var valueInFrom = ZP.radixConvert(String(dec), 10, from);
      var answer = ZP.radixConvert(valueInFrom, from, to);
      var data = { mode: 'convert', fromBase: from, toBase: to, value: valueInFrom };
      var title = pick(rng, ['进制转换室', '基数的语言', '跨越位权', '数字翻译器']) + ' · ' + BASE_NAMES[from].slice(0, 1) + '→' + BASE_NAMES[to].slice(0, 1);
      return L(title, 'BASE CONVERTER',
        '同一台机器内部只有二进制，而人类习惯十进制与十六进制。' + BASE_NAMES[from] + '与' + BASE_NAMES[to] + '之间的转换，本质是位权（' + from + ' 的幂）的重新组合。',
        '把 ' + from + ' 进制数 `' + valueInFrom + '` 转换为 ' + to + ' 进制，提交结果（十六进制使用大写字母）。',
        ['方法一：先按位权展开为十进制；方法二：不断除以 ' + to + ' 并倒取余数。', '每一位 ' + from + ' 进制数字的权重是 ' + from + ' 的幂，从右向左依次为 ' + from + '⁰、' + from + '¹、' + from + '²……', '转换结果为 `' + answer + '`（十进制值是 ' + dec + '）。'],
        data, answer,
        '进制转换基于位权展开与除基取余。' + BASE_NAMES[from] + ' `' + valueInFrom + '` = 十进制 ' + dec + ' = ' + BASE_NAMES[to] + ' `' + answer + '`；理解位权是读懂掩码、权限位与内存布局的基础。');
    }
    var width = ctx.seq < 8 ? 8 : (ctx.seq < 24 ? 12 : (ctx.seq % 3 === 0 ? 16 : 8));
    var min = -Math.pow(2, width - 1), max = Math.pow(2, width - 1) - 1;
    var value = 0, guard = 0;
    while (value === 0 && guard++ < 50) value = gi(rng, min, max);
    if (value === 0) value = -1;
    var bits = ZP.twosBits(value, width);
    var data = { mode: 'twos', width: width, value: value, bits: bits };
    var title = pick(rng, ['补码寄存器', '符号位的秘密', '负数如何表示', '二进制补码']) + ' · ' + value;
    return L(title, "TWO'S COMPLEMENT",
      '现代计算机用补码表示有符号整数：最高位是符号位，负数等于其绝对值的二进制“取反加一”。寄存器位宽为 ' + width + ' 位。',
      '点击比特开关，把寄存器设置为十进制有符号数 ' + value + ' 的 ' + width + ' 位补码表示。',
      ['正数的补码就是普通二进制；负数补码 = 2^' + width + ' + 数值（即无符号值）。', '范围是 ' + min + ' 到 ' + max + '；符号位（最左位）' + (value < 0 ? '应为 1' : '应为 0') + '。', '目标补码是 `' + bits + '`，十六进制为 0x' + parseInt(bits, 2).toString(16).toUpperCase() + '。'],
      data, bits,
      '补码让加减法共用同一套加法器：最高位权值为 −2^(' + (width - 1) + ')，其余位权值为正。' + width + ' 位补码 ' + value + ' = `' + bits + '`。');
  };

  /* ================================================================== *
   * hamming(7,4)
   * ================================================================== */
  G.hamming = function (ctx) {
    var rng = ctx.rng;
    var mode = (ctx.seq < 5 || ctx.seq % 5 === 0) ? 'decode' : 'repair';
    var nibble = gi(rng, 0, 15);
    var valid = ZP.hammingEncode(nibble);
    if (mode === 'decode') {
      var dataD = { mode: 'decode', received: valid, nibble: nibble };
      return L(pick(rng, ['海明码读数', '有效码字', '数据位在哪里', '校验通过']) + ' · ' + nibble.toString(16).toUpperCase(), 'HAMMING(7,4) · DECODE',
        '这是一个有效的海明(7,4)码字，没有发生比特错误。7 位依次是 P1、P2、D1、P4、D2、D3、D4。',
        '读出四个数据位 D1 D2 D3 D4，把它们按 8·4·2·1 的权重组成十六进制值。',
        ['海明(7,4)用 3 个校验位保护 4 个数据位；位序号 1、2、4 是校验位，3、5、6、7 是数据位。', '数据位 D1 在第 3 位、D2 在第 5 位、D3 在第 6 位、D4 在第 7 位；按 D1→D4 作为二进制高位到低位。', 'D1 D2 D3 D4 = ' + ((nibble >> 3) & 1) + ' ' + ((nibble >> 2) & 1) + ' ' + ((nibble >> 1) & 1) + ' ' + (nibble & 1) + '，即十六进制 ' + nibble.toString(16).toUpperCase() + '。'],
        dataD, nibble.toString(16).toUpperCase(),
        '海明(7,4)把 4 位数据编码为 7 位，最小汉明距离为 3，可以纠正任意单比特错误。本题码字 ' + valid.join('') + ' 解码为 0x' + nibble.toString(16).toUpperCase() + '。');
    }
    var errorPos = gi(rng, 1, 7);
    // for variety, sometimes force the error onto a data bit, sometimes a parity bit
    if (ctx.seq % 3 === 0) errorPos = pick(rng, [3, 5, 6, 7]);
    var received = ZP.hammingFlip(valid, errorPos);
    var dataR = { mode: 'repair', received: received, errorPos: errorPos, nibble: nibble };
    var s1 = errorPos & 1, s2 = (errorPos >> 1) & 1, s4 = (errorPos >> 2) & 1;
    return L(pick(rng, ['单比特幽灵', '翻转一位', '纠错七位码', '校验综合']) + ' · #' + errorPos, 'HAMMING(7,4) · REPAIR',
      '接收到的 7 位海明码中恰好有一位被翻转。三个校验组会告诉你“综合/校正子”，它的二进制值就是出错位的序号。',
      '点击你认为出错的那一位（1–7），然后校验翻转后的结果。',
      ['分别计算三组奇偶校验：P1 组 = 位 1·3·5·7，P2 组 = 位 2·3·6·7，P4 组 = 位 4·5·6·7。', '失败为 1、通过为 0：P4P2P1 组成一个 3 位二进制数，就是错误位的位置（000 表示无错）。', '本题校验结果 P4P2P1 = ' + s4 + s2 + s1 + '，出错的是第 ' + errorPos + ' 位。'],
      dataR, nibble.toString(16).toUpperCase(),
      '海明码是经典的纠错码（ECC）：校验矩阵给出校正子，直接指出错误位置。本题原始数据 0x' + nibble.toString(16).toUpperCase() + ' 的合法码字为 ' + valid.join('') + '，第 ' + errorPos + ' 位被翻转成 ' + received.join('') + '。');
  };

  /* ================================================================== *
   * mastermind with digits / letters / hex
   * ================================================================== */
  G.mastermind = function (ctx) {
    var rng = ctx.rng, seq = ctx.seq;
    var configs = [
      { length: 4, symbols: '0123456789', maxTries: 8, name: '数字四轮锁' },
      { length: 4, symbols: '0123456789ABCDEF', maxTries: 10, name: '十六进制四轮锁' },
      { length: 5, symbols: '0123456789', maxTries: 10, name: '数字五轮锁' },
      { length: 4, symbols: 'ABCDEFGH', maxTries: 9, name: '字母四轮锁' },
      { length: 5, symbols: 'ABCDEF', maxTries: 10, name: '字母五轮锁' }
    ];
    var cfg = configs[seq % configs.length];
    if (ctx.chapter <= 3) cfg = configs[0];
    else if (ctx.chapter <= 12) cfg = configs[seq % 3];
    var secret = '';
    for (var i = 0; i < cfg.length; i++) secret += pick(rng, cfg.symbols.split(''));
    // ensure repeated digits appear often enough to make feedback interesting
    if (!/(.).*\1/.test(secret) && G.chance(rng, 0.55)) secret = secret.slice(0, -1) + secret.charAt(0);
    var data = { length: cfg.length, secret: secret, maxTries: cfg.maxTries, symbols: cfg.symbols };
    var space = Math.pow(cfg.symbols.length, cfg.length);
    return L(pick(rng, ['密码锁芯', '黑箱拨号', '反馈与排除', '逐步逼近']) + ' · ' + secret, cfg.name,
      '锁芯有 ' + cfg.length + ' 位，每位取自 `' + cfg.symbols + '`，允许重复。每次猜测后：● 表示符号与位置都正确，○ 表示符号正确但位置不对。总可能组合有 ' + space + ' 种。',
      '在 ' + cfg.maxTries + ' 次尝试内推断出正确密码。',
      ['先用包含多种符号的猜测判断哪些符号存在；反馈总数（●+○）告诉你该符号出现了几次。', '确定符号集合后，再交换位置观察 ● 的数量；如果某次 ● 减少，说明交换方向相反。', '密码是 `' + secret + '`。'],
      data, secret,
      'Mastermind 利用每次猜测的精确/错位反馈排除候选。' + cfg.name + '的搜索空间为 ' + cfg.symbols.length + '^' + cfg.length + ' = ' + space + ' 种；本题密码 ' + secret + '，限 ' + cfg.maxTries + ' 次。');
  };

})(typeof window !== 'undefined' ? window : globalThis);
