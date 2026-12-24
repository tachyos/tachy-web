# tachy-web — TachyOS 官网（tachyos.tech）

TachyOS 开源项目官方网站。站点采用 **Fastify + 多页面 HTML + 原生 CSS / JavaScript**，无需前端构建链；生产环境由 Nginx 提供反向代理、HTTPS 与安全策略，Certbot 自动申请和续期证书。

网站通过多机推理、智能体任务与具身智能训练介绍集群的部署、调度和恢复。读者可从八节点故障演练进入 Loom Orchestrator、Warp Runtime、TachyInfer 和 Tachy Console 四个开源组件，也可独立阅读 Tachy Data Layer 公开规范和标准系统介绍。

## 目录结构

```text
tachy-web/
├── server.js                  # Fastify 入口、健康检查与安全响应头
├── package.json               # Node.js 依赖与运行脚本
├── public/
│   ├── index.html             # 首页与三种执行路径的交互算例
│   ├── cell.html              # 八节点故障演练、分片就绪与任务核账
│   ├── vision.html            # 设计哲学
│   ├── ecosystem.html         # 五张生态动态图、平台映射、最新进展与标准系统
│   ├── loom-orchestrator.html # 编排与资源承诺
│   ├── warp-runtime.html      # 节点执行与隔离
│   ├── tachy-infer.html       # 推理契约与论文引用
│   ├── tachy-console.html     # 人机协同监督
│   ├── faq.html               # 采用场景、比较方法和适用边界
│   ├── data-layer-spec.html   # 数据层公开规范
│   ├── docs.html              # 阅读路线、生态关系与术语表
│   ├── roadmap.html           # 验证路线图
│   ├── community.html         # 社区
│   ├── brand.html             # 品牌与跃迁号
│   ├── en/                    # 各页面的独立英文版本
│   ├── papers/                # 站内渲染的生态技术论文全文
│   ├── robots.txt / sitemap.xml
│   └── assets/                # 设计系统、交互与品牌资源
├── tools/diagrams/            # 双语 SVG 源文件与生成脚本
├── test/site.test.js          # 路由、内容、安全与公共边界测试
└── deploy/
    ├── README.md              # 完整 HTTPS 部署方案
    ├── nginx/                 # 首次申请与正式 TLS 配置
    ├── letsencrypt/           # 续期成功后的 Nginx reload hook
    └── tachyos-web.service    # systemd 服务
```

## 本地运行

要求 Node.js 20 或更高版本。

```bash
npm ci
npm start
# http://127.0.0.1:3000
```

开发时可使用 `npm run dev` 自动重启服务。运行检查：

```bash
npm test
```

服务默认仅监听 `127.0.0.1:3000`。`PORT`、`HOST` 与 `TRUST_PROXY` 可通过环境变量设置；直接本地预览不需要修改默认值。

## 多语言

- 中文页面位于 `public/*.html`，英文页面位于 `public/en/*.html`，两者均为独立静态 HTML。
- 导航提供对应页面的中英文切换，不依赖浏览器端即时翻译，也不进行强制语言跳转。
- 每页包含 `hreflang="zh-CN"`、`hreflang="en"` 与 `x-default` 链接；`sitemap.xml` 同时收录中英文 URL。
- 双语章节沿用相同的 HTML ID，语言切换时保留当前锚点。数据层中文规范独有的编号章节切换到英文时回到概览。

## 维护多机推理演练

[多机推理](public/cell.html)与[英文版](public/en/cell.html)使用同一份 `public/assets/js/cell.js`。无脚本时页面保留默认条件、计算结果和异常说明。演练只解释设计，所有数值均为假设。

- 八台服务器每台八张卡。固定分组，分别计算两份四机副本与一份八机副本的可用数。只计成员齐全的已部署副本。切换一个节点代表在不同故障假设之间比较。
- `#handoff` 从入队起同时计算排队和取数。脚本读取各分片的 `data-ms`，以执行槽和最后一片必需数据都就绪的时刻作为最早开工时间。修改时同时更新静态条形图、默认结果和取消时序。
- `#outcomes` 分开核算任务历时、各次尝试的设备占用和去重后的合格产出。组件页的 `#multi-node`、规范页的 `#shard-handoff` 与生态页的 `#embodied-training` 各自说明对应的设计和验证范围。
- `npm test` 检查双语页面的站内引用和算例，枚举 256 种节点组合与全部滑块取值。
- 修改页面内容时应同步更新对应语言版本，英文资源通过 `../assets/` 复用同一设计系统。

## 维护愿景页

中英文 [愿景](public/vision.html) 的 `#native-stack` 展示目标架构。节点发行版计划基于 Ubuntu LTS，实际可用性以公开发布和硬件验证为准。用 `tools/diagrams/native-stack.mjs` 维护桌面与窄屏两种布局，使用下节同一条绘图命令生成四个静态 SVG。Loom 和 TachyAware 同层，TachyInfer 与 Warp 并列。图表示职责，避免画成每次请求的串行调用链。

`#capacity` 假设每台服务器可独立承担预填充或解码。把八台服务器分给两个阶段，取两组容量与共享链路上限的最小值。修改时同步中英文文字、无脚本默认值、`public/assets/js/capacity.js` 与全分组测试。分开陈述理论上界和实测有效产出。

## 维护生态动态图

`public/ecosystem.html` 和 `public/en/ecosystem.html` 各自保留五张图的文字说明。链接可直接定位到 `#architecture`、`#token-flow`、`#token-data`、`#agent-flow` 和 `#agent-data`。前四张图各有五步，每步 7 秒。Agent 数据流有八步，每步 16 秒。修改时请同步两种语言的说明和 SVG 动画顺序。

`public/assets/diagrams/` 下的 SVG 可以独立播放。默认使用中文横版，在文件名后加 `#en`、`#portrait` 或 `#en-portrait` 可以切换到英文横版、中文竖版或英文竖版。网页播放器直接读取 SVG 时钟，支持暂停、逐步查看和减少动态效果。禁用 JavaScript 时仍可阅读全部步骤。

Agent 数据流的前六步展示同一段任务历史。选择一种 KV 读取结果后，播放器从第七步开始比较。独立打开 `agent-data.svg` 默认展示成功复用，`#miss` 展示缓存淘汰后的授权重算，`#revoked` 展示撤权后拒绝交付。这两个标识可与语言、方向组合，例如 `#en-portrait-revoked`。网页中的“查看原图”会保留当前选择。

绘图源文件位于 `tools/diagrams/`。修改后运行以下命令，并将生成的 SVG 和源文件一起提交。部署时直接使用静态资源。

```bash
node tools/diagrams/render.mjs
npm test
```

## 部署与自动 HTTPS

完整步骤见 [`deploy/README.md`](deploy/README.md)。方案要点：

1. Fastify 仅监听本机地址，systemd 负责进程守护；
2. Nginx 对外提供 HTTP / HTTPS，并反向代理到 Fastify；
3. 首次使用 `tachyos.bootstrap.conf`，避免 Nginx 引用尚未签发的证书；
4. Certbot 通过 webroot 完成 HTTP-01 验证并申请证书；
5. 正式配置启用 TLS 1.2 / 1.3、HTTP 跳转、HSTS 与 CSP；
6. `certbot.timer` 自动续期，deploy hook 校验并重载 Nginx。

## 内容与设计约定

- **设计哲学**强调让计算靠近数据，让数据快速到达计算，让计算结果能够被验证，让已有计算尽可能被安全复用。
- **性能与计算效率**是评价竞争优势的依据。把数据安全、租户隔离、计算正确性和输出质量作为前提，固定硬件和负载，与启用原生优化的可用基线比较。检查按时完成的有效工作、尾延迟和单位结果的资源消耗。
- **组件对照**先引用可直接核对的一手文档或论文，说明已有系统能做什么。用两种观测相同而所需行动不同的情形，指出具体决策缺少哪项信息。区分指定版本的默认行为、扩展能力和研究方案，避免把接口缺省行为推及整个系统。
- **收益验证**分别说明提供额外信息、更换策略和引入独立组件的收益。让现有平台也获得相同信息，保留其原生优化。标明假设算例、来源和可推翻主张的条件，单列本机证据与待验证项。改动时同步 [文档中心的对照方法](public/docs.html#ecosystem-relationships)、组件页、FAQ 和两种语言的算例检查。
- **首页算例**使用假设时间展示排队、取回和重算的取舍。修改时同步中英文 HTML 的默认结果、无脚本展示、范围输入和 `public/assets/js/choice.js` 的计算。算例不代表产品性能。
- **公开范围**以社区页实际发布的代码和许可为准，开源目标与已发布项目分别陈述。四种标准系统的产品形态、功能和公开接口见 [生态页](public/ecosystem.html#standard-systems)。TachyKV、TachyFS、TachyVec、Braid 为闭源私有软件。公开规范、配图、网页及其源文件均按此范围维护。
- **生态关系**：Docker / OCI、Kubernetes、推理引擎与数据层的边界集中在 `docs.html#ecosystem-relationships`。
- **推理生态论文**：《Tachy 生态的推理操作系统》v0.1.2 已在站内完整发布：[https://tachyos.tech/papers/tachy-inference-ecosystem.html](https://tachyos.tech/papers/tachy-inference-ecosystem.html)。文档中心、TachyInfer、生态与路线图页面同步其核心口径。
- **TachyInfer 引用**：设计启发文献为 Sun 等，*No More Engine Support Required: Turning Any PyTorch Model into Fast LLM Inference*，[arXiv:2612.18018](https://arxiv.org/abs/2612.18018)。论文结果不作为本项目实测结果。
- **视觉系统**：深海军蓝 `#06131D`、青碧 `#54D6C9`、轨道蓝 `#72A7D8`，琥珀色仅用于状态提示。
- **吉祥物**：跃迁号使用青碧合金配色，集中在品牌页展示；所有图片保持原始宽高比。
- **成熟度**：性能与能力声明区分实测、推算与设计目标，未形成可复现基线不发布性能倍数。

发布前核对两种语言、公开代码、规范版本与配图。组件能力以对应公开项目的文档和可复现测试为准。

## 开源策略与许可

网站内容与代码依据 Apache License 2.0 开源，完整条款见 `LICENSE`。吉祥物插画版权归 TachyOS 项目所有。

我们保留调整、修改开源策略和许可条款的权利。调整后的策略和条款适用于其公布后的版本；既有版本仍以发布时附带的许可条款为准。
