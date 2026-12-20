# tachy-web — TachyOS 官网（tachyos.tech）

TachyOS 开源项目官方网站。站点采用 **Fastify + 多页面 HTML + 原生 CSS / JavaScript**，无需前端构建链；生产环境由 Nginx 提供反向代理、HTTPS 与安全策略，Certbot 自动申请和续期证书。

内容覆盖 TachyOS 设计哲学与四个开源组件：Loom Orchestrator、Warp Runtime、TachyInfer、Tachy Console。

## 目录结构

```text
tachy-web/
├── server.js                  # Fastify 入口、健康检查与安全响应头
├── package.json               # Node.js 依赖与运行脚本
├── public/
│   ├── index.html             # 首页：系统拓扑与核心命题
│   ├── vision.html            # 设计哲学
│   ├── ecosystem.html         # 组件职责与五张生态动态图
│   ├── loom-orchestrator.html # 编排与资源承诺
│   ├── warp-runtime.html      # 节点执行与隔离
│   ├── tachy-infer.html       # 推理契约与论文引用
│   ├── tachy-console.html     # 人机协同监督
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
- 修改页面内容时应同步更新对应语言版本，英文资源通过 `../assets/` 复用同一设计系统。

## 维护生态动态图

`public/ecosystem.html` 和 `public/en/ecosystem.html` 各自保留五张图的文字说明。链接可直接定位到 `#architecture`、`#token-flow`、`#token-data`、`#agent-flow` 和 `#agent-data`。每张图有五个步骤，修改时请同步两种语言的说明和 SVG 动画顺序。

`public/assets/diagrams/` 下的 SVG 可以独立播放。默认使用中文横版，在文件名后加 `#en`、`#portrait` 或 `#en-portrait` 可以切换到英文横版、中文竖版或英文竖版。网页播放器直接读取 SVG 时钟，支持暂停、逐步查看和减少动态效果。禁用 JavaScript 时仍可阅读全部步骤。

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
- **组件叙述**：说明问题、输入、机制与输出，不通过反复比较其他基础设施定义自身。
- **生态关系**：Docker / OCI、Kubernetes、推理引擎与数据层的边界集中在 `docs.html#ecosystem-relationships`。
- **推理生态论文**：《Tachy 生态的推理操作系统》v0.1.2 已在站内完整发布：[https://tachyos.tech/papers/tachy-inference-ecosystem.html](https://tachyos.tech/papers/tachy-inference-ecosystem.html)。文档中心、TachyInfer、生态与路线图页面同步其核心口径。
- **TachyInfer 引用**：设计启发文献为 Sun 等，*No More Engine Support Required: Turning Any PyTorch Model into Fast LLM Inference*，[arXiv:2612.18018](https://arxiv.org/abs/2612.18018)。论文结果不作为本项目实测结果。
- **视觉系统**：深海军蓝 `#06131D`、青碧 `#54D6C9`、轨道蓝 `#72A7D8`，琥珀色仅用于状态提示。
- **吉祥物**：跃迁号使用青碧合金配色，集中在品牌页展示；所有图片保持原始宽高比。
- **成熟度**：性能与能力声明区分实测、推算与设计目标，未形成可复现基线不发布性能倍数。

各组件页的版本号与“已实现 / 规划中”清单以对应仓库 README 为准，版本更新时同步维护。

## 开源策略与许可

网站内容与代码依据 Apache License 2.0 开源，完整条款见 `LICENSE`。吉祥物插画版权归 TachyOS 项目所有。

我们保留调整、修改开源策略和许可条款的权利。调整后的策略和条款适用于其公布后的版本；既有版本仍以发布时附带的许可条款为准。
