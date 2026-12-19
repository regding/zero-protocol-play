/* Chapter 01 · 脚本小子 SCRIPT KIDDIES · nodes 001-012 */
(function (global) {
  'use strict';
  var ZP = global.ZP;
  var H = ZP.dh;
  var L = ZP.addLevel;

  L({
    id: 1, title: '偏移的问候', en: 'CAESAR SHIFT', engine: 'cipher',
    brief: '凌晨 00:13，你截获了第一段门禁广播。发送者只是把字母表向后推了几格，语气却很嚣张。',
    task: '拨动凯撒轮盘，把密文恢复成人话，提交里面的通关口令。',
    hints: [
      '密文里反复出现 `WKH`，哪个常见英文单词会被移位成它？',
      '把轮盘拨到 3：`WKH` 就会变成 `THE`。',
      '通关口令是 6 个字母，意思是“密码”：C _ _ _ _ R。'
    ],
    data: { mode: 'caesar', text: H.caesarEnc('WARNING THE PASSCODE IS CIPHER', 3) },
    answer: 'CIPHER'
  });

  L({
    id: 2, title: '乱码字节', en: 'BIT REPAIR', engine: 'bitlab',
    brief: '内存里躺着四个被噪声污染的字节。它们原本拼成进入内网的第一道口令。',
    task: '翻转被污染的比特，把四个字节恢复成 `ROOT` 的 ASCII 编码。',
    hints: [
      '每个字符占 8 个比特：亮格是 1，暗格是 0。点击格子即可翻转。',
      'R=0x52，O=0x4F，O=0x4F，T=0x54。把它们写成 8 位二进制再对照。',
      '每个字节只需改动 1 位：B→R、M→O、o→O、\\→T。'
    ],
    data: { mode: 'ascii', initial: [0x42, 0x4D, 0x6F, 0x5C], target: 'ROOT' },
    answer: 'ROOT'
  });

  L({
    id: 3, title: '镜像字母表', en: 'ATBASH MIRROR', engine: 'cipher',
    brief: '第二道门没有轮盘，只有一面镜子：A 与 Z 对调，B 与 Y 对调，依此类推。',
    task: '用镜像字母表翻译密文，提交隐藏口令。',
    hints: [
      '对照下方的镜像映射表逐字翻译即可：A↔Z，B↔Y，C↔X……',
      '`GSV` 翻译后是 `THE`，`TZGV` 是 `GATE`。',
      '最后一个单词 `VXSL` 就是口令。'
    ],
    data: { mode: 'atbash', text: H.atbashEnc('THE GATE KEY IS ECHO') },
    answer: 'ECHO'
  });

  L({
    id: 4, title: '滴答密码', en: 'MORSE SIGNAL', engine: 'signal',
    brief: '旧中继台还在工作。它不传输文字，只发送短促的滴答声。',
    task: '播放信号并对照摩斯码表，解出 4 个字母的口令。',
    hints: [
      '点 `.` 是短音，划 `-` 是长音，每 5 个符号组成一个字母。',
      '从左到右四组分别是 `...`、`.-`、`..-.`、`.`。',
      '它们分别对应 S、A、F、E。'
    ],
    data: { mode: 'morse', morse: H.morse('SAFE'), showMorse: true },
    answer: 'SAFE'
  });

  L({
    id: 5, title: '没人看的注释', en: 'VIEW SOURCE', engine: 'source',
    brief: '员工门户看起来平平无奇，但开发团队赶工上线时，把一句不该留下的话留在了页面里。',
    task: '检查页面源代码，找出管理员入口的默认口令。',
    hints: [
      '页面上的内容不一定是全部。切到「源代码」标签页看看。',
      'HTML 注释写作 `<!-- 内容 -->`，不会显示在页面上，却会随源码一起发送。',
      '找到 `default passcode` 后面跟着的那个 4 字母单词。'
    ],
    data: {
      url: 'https://portal.zero.local/login',
      answer: 'BYTE',
      tabs: {
        page: '<div class="fake-portal"><div class="fake-logo">ZERO//STAFF</div><h3>员工入口</h3><p>请使用工牌账号登录。忘记密码请联系 IT 服务台。</p><div class="fake-field">工号 <span>ZP-0917</span></div><div class="fake-field">密码 <span>••••••••</span></div><button class="fake-btn" disabled>登录（维护中）</button><small>© 2026 Zero Systems · 内部使用</small></div>',
        source: '<!doctype html>\n<html lang="zh-CN">\n<head>\n  <meta charset="utf-8">\n  <title>ZERO//STAFF · 员工入口</title>\n  <!-- TODO(dev): remove default passcode BYTE before launch -->\n</head>\n<body>\n  <div class="login-card">\n    <h1>员工入口</h1>\n    <form action="/auth" method="post">\n      <input name="staff_id" placeholder="工号">\n      <input name="password" type="password" placeholder="密码">\n      <button type="submit">登录</button>\n    </form>\n  </div>\n</body>\n</html>'
      }
    },
    answer: 'BYTE'
  });

  L({
    id: 6, title: '十六进制入口', en: 'HEX TERMINAL', engine: 'decode',
    brief: '终端只回显了一串十六进制数字。数据没有加密，只是换了一件二进制外套。',
    task: '用正确的解码器拆开载荷，读出并提交通关口令。',
    hints: [
      '两个十六进制数字表示一个字节：`4E` = 78 = 字母 N。',
      '先点 `HEX 解码`，载荷会变回普通文本。',
      '解码后是 `KEY=NEXUS`，等号后面的就是口令。'
    ],
    data: { encoded: H.encChain('KEY=NEXUS', ['hex']), steps: ['hex'] },
    answer: 'NEXUS'
  });

  L({
    id: 7, title: 'Base64 门禁', en: 'BASE64 GATE', engine: 'decode',
    brief: '这次是一串大小写字母、数字和末尾的等号。它看起来很神秘，其实只是 Base64。',
    task: '选择正确的解码器拆开载荷，提交里面的口令。',
    hints: [
      '末尾的 `=` 是填充符，这是 Base64 的典型特征。',
      '点 `B64 解码`，一整串字符会还原成短文本。',
      '解码结果是 `ACCESS=ROOT`。'
    ],
    data: { encoded: H.encChain('ACCESS=ROOT', ['b64']), steps: ['b64'] },
    answer: 'ROOT'
  });

  L({
    id: 8, title: '开放的门', en: 'PORT SCANNER', engine: 'ports',
    brief: '目标主机开放了不少端口。情报说，其中一个端口挂着 Tomcat 管理后台，而且只用了明文 HTTP。',
    task: '使用有限的扫描探针，找出提供明文 HTTP 管理后台 `/manager` 的端口并提交端口号。',
    hints: [
      '不要看到开放端口就提交。先扫描几个常见的 Web 端口，阅读返回的 Banner。',
      '80 是 nginx 欢迎页，443/8443 走 TLS，只有 8080 返回 Tomcat Manager 且为明文 HTTP。',
      '扫描 8080，提交端口号 `8080`。'
    ],
    data: {
      mode: 'scan', probes: 6,
      ports: [
        { port: 21, open: true, service: 'FTP', banner: 'vsftpd 3.0.5 · anonymous disabled' },
        { port: 22, open: true, service: 'SSH', banner: 'OpenSSH 9.3 · password auth' },
        { port: 25, open: false },
        { port: 53, open: false },
        { port: 80, open: true, service: 'HTTP', banner: 'nginx 1.24 · Welcome to nginx' },
        { port: 443, open: true, service: 'HTTPS', banner: 'nginx 1.24 · TLS 1.3 only' },
        { port: 3306, open: true, service: 'MySQL', banner: 'MySQL 8.0.36 · auth required' },
        { port: 3389, open: false },
        { port: 5432, open: false },
        { port: 6379, open: false },
        { port: 8080, open: true, service: 'HTTP-ALT', banner: 'Apache-Coyote/1.1 · Tomcat Manager (/manager/html) · plain HTTP' },
        { port: 8443, open: true, service: 'HTTPS-ALT', banner: 'Jetty · TLS 1.3 only' },
        { port: 9000, open: false }
      ]
    },
    answer: '8080'
  });

  L({
    id: 9, title: '重组数据包', en: 'PACKET REASSEMBLY', engine: 'sequence',
    brief: '一段消息被切成四片，乱序躺在抓包缓存里。每一片都标着它在原始流中的序号。',
    task: '按正确顺序拼回数据包，让完整消息重新出现。',
    hints: [
      '看每张卡片右上角的 `SEQ` 序号，而不是它们现在的排列顺序。',
      '顺序是 1 → 2 → 3 → 4：`THE GATE ` + `KEY IS ` + `DELTA` + `7`。',
      '依次点击 SEQ 1、SEQ 2、SEQ 3、SEQ 4，然后校验。'
    ],
    data: {
      kind: 'packets',
      items: [
        { id: 'p2', main: 'SEQ 2', text: 'KEY IS ', meta: '12 bytes' },
        { id: 'p4', main: 'SEQ 4', text: '7', meta: '1 byte' },
        { id: 'p1', main: 'SEQ 1', text: 'THE GATE ', meta: '9 bytes' },
        { id: 'p3', main: 'SEQ 3', text: 'DELTA', meta: '5 bytes' }
      ],
      solution: ['p1', 'p2', 'p3', 'p4']
    },
    answer: 'DELTA7'
  });

  L({
    id: 10, title: '第一张通行证', en: 'SSH ENTRY', engine: 'shell',
    brief: '运维在公告板贴了一条登录提示：管理员 `admin`，主机 `10.0.0.5`，SSH 端口 `2222`。现在把命令拼出来。',
    task: '用给定的命令片段拼出正确的 SSH 登录命令并执行。',
    hints: [
      '标准形式是 `ssh 用户@主机 -p 端口`。',
      '用户名和主机要连在一起：`admin@10.0.0.5`；`-p` 后面紧跟 `2222`。',
      '完整命令：`ssh admin@10.0.0.5 -p 2222`。'
    ],
    data: {
      prompt: 'student@zero:~$',
      tokens: ['-p', '2222', 'ssh', 'admin@10.0.0.5'],
      answer: 'ssh admin@10.0.0.5 -p 2222',
      accepts: ['ssh admin@10.0.0.5 -p 2222'],
      output: [
        "admin@10.0.0.5's password: ********",
        'Permission granted. Welcome token: WELCOME'
      ]
    },
    answer: 'WELCOME'
  });

  L({
    id: 11, title: '手滑的键盘', en: 'KEYBOARD SHIFT', engine: 'cipher',
    brief: '值班员打字时手向右偏了一格：想敲 G，结果敲成了它右边的 H。整段口令都这样被录入了。',
    task: '把每个字母向键盘左侧还原一格，读出口令。',
    hints: [
      '看标准 QWERTY 键盘：每个错误字母左边紧挨着的键才是原字母。',
      '密文是 `HJPDY`。H 的左边是 G，J 的左边是 H，P 的左边是 O……',
      '依次还原：H→G，J→H，P→O，D→S，Y→T。'
    ],
    data: { mode: 'keyboard', text: H.keyboardEnc('GHOST', 1), offset: 1 },
    answer: 'GHOST'
  });

  L({
    id: 12, title: '层层上锁', en: 'CHAPTER 01 CHECKPOINT', engine: 'decode',
    brief: '第一章的结业考核。对方把口令裹了三层：十六进制、Base64，最后还把整串字符倒着写了一遍。',
    task: '按正确顺序逐层拆解载荷，提交最终口令。',
    hints: [
      '观察首尾：末尾是 `=` 却被放在最前面，说明第一步要先反转整串字符。',
      '正确顺序是：反转 → Base64 解码 → 十六进制解码。顺序错了会被拒绝。',
      '最终明文是 `FINAL: SHADOW`。'
    ],
    data: { encoded: H.encChain('FINAL: SHADOW', ['reverse', 'b64', 'hex']), steps: ['reverse', 'b64', 'hex'] },
    answer: 'SHADOW'
  });

})(typeof window !== 'undefined' ? window : globalThis);
