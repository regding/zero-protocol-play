# 零界协议 · ZERO PROTOCOL（可玩发布包）

**在线游玩：** <https://regding.github.io/zero-protocol-play/>

1000 个节点、20 个章节、31 种交互引擎 + Boss 连战 + 街机模式的黑客主题闯关游戏，支持 **中文 / English 一键切换**。破解谜题 → 提取「下一关密钥」→ 在下一关闸门验证它 → 打开下一扇门。每关附一张真实计算机 / 网络 / 安全知识卡。

- **1000 关 · 20 章 × 50 关**：保留原版 108 关并扩展到 1000 关，新增比特与数制、古典/现代密码、网络侦察、路由与子网、数据库、数据隐写、逻辑电路、约束推理、访问控制、路径搜索、算法优化、幽灵协议、零日对抗与零号终局。
- **中英双语可切换**：点击右上角 **EN / 中文** 按钮即时切换，无需刷新；界面、20 章主题、1000 关的标题 / 简介 / 任务 / 3 条提示 / 知识卡、关卡内数据（SQL 表、来源面板、证词、逻辑网格线索等）、Boss 舞台、挑战修饰、Rush 与每日挑战全部提供英文版本。语言选择保存在本地，下次打开保持上次语言。
- **31 种交互引擎 + Boss 连战**：密码轮盘（含仿射密码）、海明码纠错、进制与补码寄存器、最长前缀匹配路由、DNS 解析链、防火墙、逻辑电路、SQL（含 GROUP BY / 聚合）、正则、数织、字母算式、逻辑网格、机器人迷宫等；每章末关是三阶段 Boss 连战。
- **多样玩法**：限时入侵、警报重置、盲解模式、Boss 三阶段连战；首页还有 **Rush 60 秒突袭** 与 **每日挑战**。
- 零依赖纯前端、无外部资源、支持手机触屏；进度、星级与街机记录保存在浏览器本地，旧版 108 关存档自动迁移。
- **本仓库是 GitHub Pages 的静态发布包**，只包含运行所需的 `index.html`、`css/`、`js/` 与 `LICENSE`。完整源码、测试、设计文档与截图位于私有仓库 `regding/zero-protocol`。
- 也可以下载本仓库后直接双击 `index.html` 离线游玩。

## 玩法

1. 点击「开始入侵」，用初始密钥 `ROOT-0000` 接入第一个节点。
2. 每关右侧有 3 条渐进提示（盲解关禁用）、本关知识卡、密钥链与会话统计；使用提示会影响星级。
3. 节点图顶部切换 20 个章节，每章 50 个节点；带 ⏱ / ⚠ / ◈ / ☠ 标签的节点有额外挑战规则。
4. 通关后弹窗显示下一关密钥（可复制）；点击「携带密钥 · 进入下一关」，在闸门验证后继续。
5. 想换语言？点右上角 `EN` / `中文` 即可在中英文之间即时切换。
6. 第 1000 关解开四把逻辑锁，获得最高权限密钥 `ZERO-ROOT-108` 与终局报告。

## English

ZERO PROTOCOL is a zero-dependency, offline-ready hacking puzzle game with **1000 nodes across 20 chapters**, **31 interactive puzzle engines + a 3-stage Boss gauntlet**, challenge modifiers (timed, alert-reset, blind), and two arcade modes (Rush 60s and Daily Challenge). The entire interface, all 1000 levels (briefs, tasks, hints, field notes and in-puzzle data) and the arcade are available in **Chinese and English** — click the **EN / 中文** button in the top bar to switch instantly. Your language choice is saved locally.

1. Click "Start Infiltration" and enter the bootstrap key `ROOT-0000` to open node 1.
2. Every node has 3 progressive hints, a field note, a keychain and session stats on the right; using hints lowers your star rating.
3. Use the 20 chapter tabs on the Node Map to browse 50 nodes per chapter; nodes tagged ⏱ / ⚠ / ◈ / ☠ add extra challenge rules.
4. After clearing a node, the success modal shows the next access key (copyable); click "Take key · Enter next node" and verify it at the next gate.
5. Click **EN / 中文** in the top bar to switch language at any time.
6. Solve the four locks at node 1000 to obtain the master key `ZERO-ROOT-108` and the final report.

## License

MIT · 详见 [LICENSE](LICENSE)