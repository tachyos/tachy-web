"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { buildServer } = require("../server");

let app;

before(async () => {
  app = buildServer({ logger: false });
  await app.ready();
});

after(async () => {
  await app.close();
});

test("健康检查返回服务状态且不缓存", async () => {
  const response = await app.inject({ method: "GET", url: "/healthz" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok", service: "tachy-web" });
  assert.equal(response.headers["cache-control"], "no-store");
});

test("首页与全部文档页面可访问", async () => {
  const pages = [
    "/", "/vision.html", "/cell.html", "/ecosystem.html", "/docs.html",
    "/faq.html", "/data-layer-spec.html",
    "/loom-orchestrator.html", "/warp-runtime.html", "/tachy-infer.html",
    "/tachy-console.html", "/roadmap.html", "/community.html", "/brand.html"
  ];
  for (const url of pages) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, url);
    assert.match(response.headers["content-type"], /text\/html/, url);
    assert.match(response.body, /TachyOS/, url);
    assert.doesNotMatch(response.body, /gitee/i, url);
  }
});

test("全部英文页面可访问并包含语言声明与双向链接", async () => {
  const pages = [
    "index.html", "vision.html", "cell.html", "ecosystem.html", "docs.html",
    "faq.html", "data-layer-spec.html",
    "loom-orchestrator.html", "warp-runtime.html", "tachy-infer.html",
    "tachy-console.html", "roadmap.html", "community.html", "brand.html"
  ];
  for (const page of pages) {
    const response = await app.inject({ method: "GET", url: `/en/${page}` });
    assert.equal(response.statusCode, 200, page);
    assert.match(response.body, /<html lang="en">/, page);
    assert.match(response.body, /hreflang="zh-CN"/, page);
    assert.match(response.body, /hreflang="en"/, page);
    assert.match(response.body, new RegExp(`href="../${page}"`), page);
    assert.doesNotMatch(response.body, /tachyos\.cn|tachos\.tech|gitee/i, page);
  }
});

test("四个组件均链接到已核验的 GitHub 公开镜像", async () => {
  for (const url of ["/", "/ecosystem.html", "/community.html", "/en/", "/en/ecosystem.html", "/en/community.html"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, url);
    for (const repo of ["tachy-infer", "tachy-console", "loom-orchestrator", "warp-runtime"]) {
      assert.match(response.body, new RegExp(`https://github\\.com/tachyos/${repo}`), `${url} ${repo}`);
    }
  }
});

test("社区页区分公开镜像、其余软件的开源目标和四项闭源软件", async () => {
  for (const url of ["/community.html", "/en/community.html"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, url);
    assert.match(response.body, /https:\/\/github\.com\/tachyos\/tachy-web/);
    assert.match(response.body, /闭源私有软件|proprietary, closed-source software/);
    assert.match(response.body, /逐步开源其余生态软件|aims to open-source the rest of the ecosystem/);
    assert.match(response.body, /href="ecosystem\.html#standard-systems"/);
  }
});

test("首页恢复吉祥物并移除组件版本标签", async () => {
  const response = await app.inject({ method: "GET", url: "/" });
  assert.equal(response.statusCode, 200);
  assert.match(response.body, /class="hero-mascot"/);
  assert.match(response.body, /width="1600" height="1200"/);
  assert.match(response.body, /我们解决的四个基础问题/);
  assert.doesNotMatch(response.body, /v0\.(9|10|2|4) · 本机参考实现/);
  assert.match(response.body, /https:\/\/tachyos\.tech\/en\/index\.html/);
  assert.match(response.body, /href="faq\.html"/);
  assert.match(response.body, /常见问题/);
});

test("首页突出数据与计算的位置，愿景页将安全复用问题链接到两个场景", async () => {
  for (const prefix of ["/", "/en/"]) {
    const home = (await app.inject(prefix)).body;
    const vision = (await app.inject(prefix + "vision.html")).body;
    assert.match(home, /<h1 class="hero-thesis">.*class="accent"/);
    assert.match(home, /class="hero-principles"/);
    assert.match(home, /class="hero-actions">.*href="ecosystem\.html"/);
    assert.match(vision, /href="ecosystem\.html#token-data"/);
    assert.match(vision, /href="ecosystem\.html#agent-data"/);
    if (prefix === "/") {
      const hero = home.match(/<header[^>]*>([\s\S]*?)<\/header>/)[1].replace(/<[^>]*>|\s/g, "");
      assert.ok(hero.includes("让计算靠近数据，让数据快速到达计算，让计算结果能够被验证，让已有计算尽可能被安全复用。"));
      assert.match(vision, /<h1>同样一组服务器，<span>怎样让更多任务按时完成？<\/span><\/h1>/);
      const question = vision.match(/id="reuse"[\s\S]*?<h2>(.*?)<\/h2>/)[1];
      assert.equal(question, "已经付出计算、存储、网络、能源和时间成本得到的结果，下一次还有多少可以安全地继续使用？");
      assert.match(vision, /数据安全、租户隔离和计算正确性/);
    } else {
      assert.match(vision, /How much can we safely reuse next time\?/);
    }
  }
});

const diagramNames = ["architecture", "token-flow", "token-data", "agent-flow", "agent-data"];

test("中英文生态页包含相同的五张图、竖版资源和无需脚本的分步解说", async () => {
  for (const en of [false, true]) {
    const page = (await app.inject(en ? "/en/ecosystem.html" : "/ecosystem.html")).body;
    const figures = [...page.matchAll(/<figure class="eco-figure" id="([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)];
    assert.deepEqual(figures.map(match => match[1]), diagramNames);
    for (const [, name, contents] of figures) {
      const src = contents.match(/<img src="([^"#]+)(?:#en)?"/)[1];
      assert.equal(src.split("?")[0], `${en ? "../" : ""}assets/diagrams/${name}.svg`);
      const wide = src + (en ? "#en" : "");
      assert.ok(page.includes(`href="#${name}"`));
      assert.ok(contents.includes(`src="${wide}"`));
      assert.ok(contents.includes(`href="${wide}"`));
      assert.ok(contents.includes(`srcset="${src}#${en ? "en-" : ""}portrait"`));
      assert.match(contents, /<img [^>]*alt="[^"]+"/);
      assert.equal((contents.match(/<li><strong>/g) || []).length, name === "agent-data" ? 8 : 5, name);
    }
    assert.match(page, /assets\/js\/ecosystem\.js/);
    assert.match(page, /assets\/css\/ecosystem\.css/);
  }
});

test("中英文生态页发布平台映射表与 2026-12-24 最新进展", async () => {
  for (const url of ["/ecosystem.html", "/en/ecosystem.html"]) {
    const page = (await app.inject(url)).body;
    const mapping = page.match(/<section[^>]*id="platform-map"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    const progress = page.match(/<section[^>]*id="latest-progress"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(mapping, url);
    assert.ok(progress, url);
    assert.equal((mapping.match(/<tbody>[\s\S]*?<\/tbody>/) || [""])[0].match(/<tr>/g).length, 13, url);
    for (const term of ["Factory", "CapacityCell", "Loom", "TachyAware", "Warp NodeAgent", "InferPlan", "Runtime Image", "StateBinding", "ModelInstance", "RuntimeActivation", "DeepInfer"]) {
      assert.match(mapping, new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${url} ${term}`);
    }
    for (const term of ["InferenceCellBundle", "RouteView", "StateBinding", "DeepInfer", "M6", "Spark"]) {
      assert.match(progress, new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${url} ${term}`);
    }
  }
});

test("五张 SVG 均可单独播放，支持横竖版与减少动态效果，且与绘图源文件一致", async () => {
  execFileSync(process.execPath, [require.resolve("../tools/diagrams/render.mjs"), "--check"]);
  for (const name of diagramNames) {
    const response = await app.inject(`/assets/diagrams/${name}.svg`);
    assert.equal(response.statusCode, 200, name);
    assert.match(response.headers["content-type"], /image\/svg\+xml/);
    const svg = response.body;
    assert.match(svg, /<title id="ty-title">.+<\/title>/);
    assert.match(svg, /<desc id="ty-desc">.+<\/desc>/);
    assert.match(svg, /<view id="en-portrait"/);
    assert.match(svg, /prefers-reduced-motion/);
    assert.doesNotMatch(svg, /<script|<foreignObject|href="(?!#)/i);
    const steps = name === "agent-data" ? 8 : 5;
    const seconds = name === "agent-data" ? 16 : 7;
    assert.ok(svg.includes(`data-step-seconds="${seconds}"`), name);
    for (const [, duration] of svg.matchAll(/\bdur="([^"]+)"/g)) {
      assert.equal(duration, `${steps * seconds}s`, name);
    }
    const layouts = svg.split(/<g class="ty-(?:wide|portrait)">/).slice(1);
    assert.equal(layouts.length, 2, name);
    for (const layout of layouts) {
      assert.match(layout, /<animateMotion /);
      for (let phase = 1; phase <= steps; phase++) {
        assert.ok(layout.includes(`data-phase="${phase}"`), `${name}, step ${phase}`);
      }
    }
  }
});

test("Agent 数据流分别展示 A 的快照、前缀 KV 和工具回执，区分缓存淘汰与撤权", async () => {
  const svg = (await app.inject("/assets/diagrams/agent-data.svg")).body;
  for (const layout of svg.split(/<g class="ty-(?:wide|portrait)">/).slice(1)) {
    for (const label of ["快照 S1", "已读 S1", "K1", "K2", "回执 #42", "已读 #42", "限时只读", "原文可读", "拒绝读取"]) {
      assert.ok(layout.includes(label), label);
    }
    for (const outcome of ["hit", "miss", "revoked"]) {
      assert.ok(layout.includes(`data-case="${outcome}"`), outcome);
    }
  }
  for (const suffix of ["miss", "revoked"]) {
    for (const view of ["", "en-", "portrait-", "en-portrait-"]) {
      assert.ok(svg.includes(`id="${view}${suffix}"`), view + suffix);
    }
  }
  for (const prefix of ["/", "/en/"]) {
    const page = (await app.inject(prefix + "ecosystem.html")).body;
    const figure = page.match(/<figure [^>]*id="agent-data"[^>]*>([\s\S]*?)<\/figure>/)[1];
    assert.match(figure, /S1.*K1.*K2/s);
    assert.match(figure, /#42/);
    assert.match(figure, /Warp/);
    const permissions = figure.match(/<p class="eco-permissions">([\s\S]+?)<\/p>/)[1];
    assert.match(permissions, /Console.*data-layer-spec\.html.*Warp/s);
    assert.match(permissions, /href="faq\.html#faq-sharing"/);
    const choices = [...figure.matchAll(/type="radio" [^>]*value="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(choices, ["hit", "miss", "revoked"]);
    const notes = [...figure.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(match =>
      [...match[1].matchAll(/<p data-case="([^"]+)">/g)].map(choice => choice[1]));
    assert.deepEqual(notes, [[], [], [], [], [], [], choices, choices]);
  }
});

test("常见问题页解释对象边界并标明当前实现范围", async () => {
  for (const url of ["/faq.html", "/en/faq.html"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, url);
    assert.match(response.body, /Factory|Cell/, url);
    assert.match(response.body, /ExecutionQuantum|ExecutionEnvelope/, url);
    assert.match(response.body, /Docker|OCI/, url);
    assert.match(response.body, /RunEpoch|fencing/, url);
    assert.match(response.body, /current|当前/, url);
    assert.match(response.body, /TachyOS/, url);
  }
  const sitemap = await app.inject({ method: "GET", url: "/sitemap.xml" });
  assert.equal(sitemap.statusCode, 200);
  assert.match(sitemap.body, /https:\/\/tachyos\.tech\/faq\.html/);
  assert.match(sitemap.body, /https:\/\/tachyos\.tech\/en\/faq\.html/);
});

test("中英文常见问题的分类目录指向四个独立面板，所有答案直接可读", async () => {
  let questionIds;
  for (const url of ["/faq.html", "/en/faq.html"]) {
    const { body } = await app.inject(url);
    const main = body.match(/<main>([\s\S]*?)<\/main>/)[1];
    assert.doesNotMatch(main, /<(?:details|summary|button)\b|\s(?:hidden|aria-expanded)\b/i, url);
    const topics = main.match(/<nav class="faq-index"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const targets = [...topics.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    const panels = [...main.matchAll(/<section class="faq-group" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.deepEqual(targets, ["faq-objects", "faq-runtime", "faq-scheduling", "faq-security"], url);
    assert.deepEqual(panels.map(panel => panel[1]), targets, url);

    const ids = [];
    for (const [, topic, panel] of panels) {
      assert.ok(panel.includes('id="' + topic + '-title"'), topic);
      const items = [...panel.matchAll(/<article class="faq-item" id="([^"]+)">([\s\S]*?)<\/article>/g)];
      assert.ok(items.length >= 5, topic);
      for (const [, id, article] of items) {
        assert.match(article, /<h4>[^<]+<\/h4>\s*<div class="faq-answer">\s*<p>\S/, id);
        ids.push(id);
      }
    }
    assert.equal(new Set(ids).size, ids.length, url);
    if (questionIds) assert.deepEqual(ids, questionIds, url);
    questionIds = ids;
    for (const [, id] of body.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(body.includes('id="' + id + '"'), url + "#" + id);
    }
  }
});

test("常见问题可对照两个工厂的流程图、数据图和数据层规范阅读", async () => {
  for (const prefix of ["/", "/en/"]) {
    const faq = (await app.inject(prefix + "faq.html")).body;
    const ecosystem = (await app.inject(prefix + "ecosystem.html")).body;
    for (const id of ["architecture", "token-flow", "token-data", "agent-flow", "agent-data"]) {
      assert.ok(faq.includes('href="ecosystem.html#' + id + '"'), prefix + id);
      assert.ok(ecosystem.includes('id="' + id + '"'), prefix + id);
    }
    assert.match(faq, /href="data-layer-spec\.html"/);
    assert.match(faq, /id="implementation"/);
    assert.match(faq, /TachyAware/);
    assert.match(faq, /tachyctl/);
  }
});

test("数据层规范页面发布并在文档与首页提供入口", async () => {
  const zh = await app.inject({ method: "GET", url: "/data-layer-spec.html" });
  assert.equal(zh.statusCode, 200);
  assert.match(zh.body, /Tachy Data Layer SPEC/);
  assert.match(zh.body, /TransferBinding/);
  assert.match(zh.body, /CompletionEvidence/);
  assert.match(zh.body, /共同编码约定/);
  assert.match(zh.body, /ErrorEnvelope/);
  assert.match(zh.body, /最小可实现流程/);
  assert.match(zh.body, /规范版本 v0\.8/);
  assert.match(zh.body, /数据安全硬门/);
  const en = await app.inject({ method: "GET", url: "/en/data-layer-spec.html" });
  assert.equal(en.statusCode, 200);
  assert.match(en.body, /<html lang="en">/);
  assert.match(en.body, /Data Layer SPEC/);
  assert.match(en.body, /readiness evidence/i);
  for (const url of ["/", "/docs.html", "/en/", "/en/docs.html"]) {
    const page = await app.inject({ method: "GET", url });
    assert.equal(page.statusCode, 200, url);
    assert.match(page.body, /data-layer-spec\.html/, url);
  }
  assert.match((await app.inject({ method: "GET", url: "/docs.html" })).body, /Docs · Normative Specification/);
  assert.doesNotMatch((await app.inject({ method: "GET", url: "/" })).body, /<li><a href="data-layer-spec\.html">数据层规范<\/a><\/li>/);
  assert.doesNotMatch((await app.inject({ method: "GET", url: "/en/" })).body, /<li><a href="data-layer-spec\.html">Data Layer SPEC<\/a><\/li>/);
  const svg = await app.inject({ method: "GET", url: "/assets/img/tachy-data-layer-spec.svg" });
  assert.equal(svg.statusCode, 200);
  assert.match(svg.headers["content-type"], /image\/svg\+xml/);
});

test("技术宣言完整发布并在文档页提供相对链接", async () => {
  const article = await app.inject({ method: "GET", url: "/papers/tachy-inference-ecosystem.html" });
  assert.equal(article.statusCode, 200);
  assert.match(article.body, /Tachy 生态的推理操作系统/);
  assert.match(article.body, /18 章 · 45 节/);
  assert.match(article.body, /PartialHit/);
  assert.match(article.body, /arXiv:2612\.18018v1/);
  assert.doesNotMatch(article.body, /<script|cdn\.jsdelivr\.net|AI for Life Sciences/);
  for (const url of ["/docs.html", "/tachy-infer.html", "/en/docs.html", "/en/tachy-infer.html"]) {
    const page = await app.inject({ method: "GET", url });
    assert.equal(page.statusCode, 200, url);
    assert.match(page.body, /href="(?:\.\.\/)?papers\/tachy-inference-ecosystem\.html"/, url);
    assert.doesNotMatch(page.body, />https:\/\/tachyos\.tech\/papers\/tachy-inference-ecosystem\.html</, url);
  }
});

test("TachyInfer 页面包含可核验的 arXiv 引用", async () => {
  const response = await app.inject({ method: "GET", url: "/tachy-infer.html" });
  assert.equal(response.statusCode, 200);
  assert.match(response.body, /No More Engine Support Required/);
  assert.match(response.body, /https:\/\/arxiv\.org\/abs\/2612\.18018/);
  assert.match(response.body, /论文中的实验结果不属于 TachyInfer 的实测结果/);
});

test("静态资源具有缓存策略与安全响应头", async () => {
  const response = await app.inject({ method: "GET", url: "/assets/css/style.css" });
  assert.equal(response.statusCode, 200);
  assert.match(response.headers["content-type"], /text\/css/);
  assert.equal(response.headers["cache-control"], "public, max-age=86400");
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-frame-options"], "DENY");
});

test("应用与部署文件不会作为公共文件暴露", async () => {
  for (const url of ["/server.js", "/package.json", "/deploy/README.md", "/test/site.test.js"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 404, url);
  }
});

test("中英文页面按标准系统列出四款软件的用途与接口", async () => {
  const systems = [
    ["TachyKVBox", "TachyKV", /连接器|connector/i],
    ["TachyFlash / TachyNode", "TachyFS", /POSIX/],
    ["TachyMemBox", "TachyVec", /向量|vector/i],
    ["TachyArray", "Braid", /NVMe-oF/]
  ];
  for (const prefix of ["/", "/en/"]) {
    const ecosystem = (await app.inject(prefix + "ecosystem.html")).body;
    const products = ecosystem.match(/<section [^>]*id="standard-systems"[^>]*>([\s\S]+?)<\/section>/)[1];
    assert.match(products, /闭源私有软件|closed-source software/);
    const spec = (await app.inject(prefix + "data-layer-spec.html")).body;
    assert.match(spec, /v0\.8/);
    for (const page of [products, spec]) {
      const rows = page.match(/<tr>.*?<\/tr>/gs);
      for (const [system, software, api] of systems) {
        const row = rows.find(r => r.includes(system) && r.includes(">" + software + "<"));
        assert.ok(row, prefix + system);
        assert.match(row, api);
      }
    }
    for (const slug of ["index", "community", "faq", "docs", "roadmap", "data-layer-spec"]) {
      const page = (await app.inject(prefix + slug + ".html")).body;
      assert.ok(page.split("<footer")[0].includes('href="ecosystem.html#standard-systems"'), prefix + slug);
    }
  }
});

test("组件页交代场景、参照方案、本机验证与集群验证的区别", async () => {
  const questions = {
    "loom-orchestrator": "faq-loom",
    "warp-runtime": "faq-containers",
    "tachy-infer": "faq-infer",
    "tachy-console": "faq-console-purpose"
  };
  for (const prefix of ["/", "/en/"]) {
    const faq = (await app.inject(prefix + "faq.html")).body;
    for (const key of ["faq-performance", "faq-open", ...Object.values(questions)]) {
      assert.ok(faq.includes('id="' + key + '"'));
    }
    for (const [slug, question] of Object.entries(questions)) {
      const page = (await app.inject(prefix + slug + ".html")).body;
      assert.ok(page.includes('href="faq.html#' + question + '"'));
      assert.match(page, /如何验证收益|How to evaluate/);
      assert.match(page, /本机参考实现|Local reference implementation/);
      assert.match(page, /真实集群待验证|Cluster validation needed/);
    }
    const warp = faq.match(/<article [^>]*id="faq-containers"[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.match(warp, /显存|GPU memory/i);
    assert.match(warp, /恢复|resum|restor/i);
  }
});

test("公开网页和配图不引用私有仓库路径，标准系统名称只用于产品说明", async () => {
  const root = join(__dirname, "../public");
  for (const name of readdirSync(root, { recursive: true })) {
    if (!/\.(?:html|svg|css|js)$/.test(name)) continue;
    const page = readFileSync(root + "/" + name, "utf8");
    assert.doesNotMatch(page, /(?:\/|^|\b)(?:tachy-(?:kv|fs|vec)|braid)\/(?:src|docs|crates)\//i, name);
    assert.doesNotMatch(page, /github\.com\/tachyos\/(?:tachy-(?:kv|fs|vec)|braid)\b/i, name);
    if (/\b(?:TachyKV|TachyFS|TachyVec|Braid)\b/.test(page)) {
      assert.match(name.replaceAll("\\", "/"), /^(?:(?:en\/)?(?:community|data-layer-spec|ecosystem|faq)\.html|assets\/img\/tachy-data-layer-spec\.svg)$/);
    }
  }
});

test("首页算例与静态结果一致，排队、取回、重算和并列时均标出正确路径", async () => {
  const script = readFileSync(join(__dirname, "../public/assets/js/choice.js"), "utf8");
  for (const prefix of ["/", "/en/"]) {
    const html = (await app.inject(prefix)).body;
    assert.match(html, /假设算例，非实测|hypothetical inputs, not benchmarks/);
    assert.match(html, /assets\/js\/choice\.js/);
    const inputs = [...html.matchAll(/<input disabled type="range"[^>]*value="(\d+)"/g)].map(m => ({
      valueAsNumber: Number(m[1]), disabled: true, setAttribute(key, value) { this[key] = value; }
    }));
    assert.equal(inputs.length, 2);
    const outputs = [{}, {}];
    const paths = [0, 1, 2].map(() => ({
      dataset: {}, bar: { style: {} }, label: {},
      querySelector(selector) { return selector === "strong" ? this.label : this.bar; }
    }));
    const status = {};
    let update;
    const demo = {
      querySelectorAll(selector) { return { input: inputs, output: outputs, ".choice-path": paths }[selector]; },
      querySelector() { return status; },
      addEventListener(name, fn) { if (name === "input") update = fn; }
    };
    const lang = prefix === "/" ? "zh-CN" : "en";
    runInNewContext(script, { document: { querySelector: () => demo, documentElement: { lang } } });
    assert.equal(status.textContent, html.match(/<p role="status"[^>]*>(.*?)<\/p>/)[1]);
    assert.ok(inputs.every(input => !input.disabled));
    for (const [queue, fetch, fastest] of [
      [80, 35, [1]], [10, 35, [0]], [80, 90, [2]], [0, 0, [0, 1]], [60, 60, [0, 1, 2]]
    ]) {
      inputs[0].valueAsNumber = queue;
      inputs[1].valueAsNumber = fetch;
      update();
      assert.deepEqual(outputs.map(o => o.value), [queue + " ms", fetch + " ms"]);
      assert.deepEqual(paths.map(p => p.dataset.fastest), paths.map((_, i) => String(fastest.includes(i))));
      assert.equal(/并列|tie/.test(status.textContent), fastest.length > 1);
    }
  }
});

test("中英文组件对照有对应一手来源、算例和验证边界，并能从文档与 FAQ 定位", async () => {
  const sources = {
    "loom-orchestrator": ["kubernetes.io", "docs.nvidia.com", "usenix.org"],
    "warp-runtime": ["opencontainers/runtime-spec", "docs.vllm.ai", "arxiv.org"],
    "tachy-infer": ["hybrid_kv_cache_manager", "nixl", "arxiv.org/pdf/2612.18018"],
    "tachy-console": ["opentelemetry.io", "argo-rollouts.readthedocs.io"]
  };
  const urls = {};
  for (const prefix of ["/", "/en/"]) {
    const pages = await Promise.all(["index", "docs", "ecosystem", "faq", "roadmap"].map(async name =>
      (await app.inject(prefix + name + ".html")).body.split("<footer")[0]
    ));
    for (const [slug, expected] of Object.entries(sources)) {
      const html = (await app.inject(prefix + slug + ".html")).body;
      const section = html.match(/<section [^>]*id="comparison"[^>]*>([\s\S]*?)<\/section>/)[1];
      const links = [...section.matchAll(/href="(https:\/\/[^"]+)"/g)].map(x => x[1]).sort();
      for (const source of expected) assert.ok(links.some(link => link.includes(source)), slug + " " + source);
      if (urls[slug]) assert.deepEqual(links, urls[slug]);
      urls[slug] = links;
      assert.match(section, /<figcaption [^>]*>(假设算例|假设该块|Hypothetical|Assume all other)/);
      assert.match(section, /id="evaluation"/);
      assert.match(section, /当前证据|Evidence today/);
      for (const page of pages.slice(0, 4)) assert.ok(page.includes(slug + ".html#comparison"), slug);
      assert.ok(pages[4].includes(slug + ".html#evaluation"));
    }
  }
});

test("中英文算例一致，核算任务时限、共同恢复点和独立交付数", async () => {
  for (const prefix of ["/", "/en/"]) {
    async function values(slug) {
      const page = (await app.inject(prefix + slug + ".html")).body;
      const body = page.match(/<figure>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/)[1];
      return [...body.matchAll(/<tr>(.*?)<\/tr>/gs)].map(row =>
        [...row[1].matchAll(/<td>(.*?)<\/td>/gs)].map(cell => cell[1].match(/\d+/g)?.map(Number) ?? [])
      );
    }
    const times = await values("loom-orchestrator");
    for (const external of [0, 1]) {
      for (const first of [0, 1]) {
        const finish = [0, 1].map(i => (i === first ? 40 : 80) + (i === external ? 50 : 0));
        assert.deepEqual(times[external][first], finish);
        assert.equal(Math.max(...finish) <= 100, external === first);
      }
    }
    const resume = await values("tachy-infer");
    for (const [row, snapshots] of [[0, [6, 9, 12]], [1, [6, 12]]]) {
      const point = Math.max(...snapshots.filter(n => n <= 9));
      assert.deepEqual(resume[row][0], [point]);
      assert.deepEqual(resume[row][1], point === 9 ? [] : [point + 1, 9]);
    }
    const deliveries = await values("tachy-console");
    for (const [row, duplicates] of [[0, 0], [1, 20]]) {
      assert.deepEqual(deliveries[row], [[100, 120], [100 - duplicates, 100]]);
    }
  }
});

test("原生集群参考架构在中英文愿景中均有完整、可独立阅读的宽屏与窄屏 SVG", async () => {
  const layers = ["apps", "console", "routing", "infer", "engine", "data", "linux", "metal"];
  const roles = ["apps", "console", "loom", "aware", "infer", "warp", "engine", "data", "linux", "metal"];
  let sources;
  for (const en of [false, true]) {
    const prefix = en ? "/en/" : "/";
    const page = (await app.inject(prefix + "vision.html")).body;
    const base = (en ? "../" : "") + "assets/diagrams/native-stack" + (en ? "-en" : "");
    assert.ok(page.includes(`srcset="${base}-compact.svg"`));
    assert.ok(page.includes(`src="${base}.svg"`) && page.includes(`href="${base}.svg"`));
    assert.match(page, /目标架构|Design target/);
    assert.match(page, /Ubuntu LTS/);
    for (const id of ["native-stack", "capacity", "handoff", "deployment", "reuse", "evaluation"]) {
      assert.ok(page.includes(`id="${id}"`));
    }
    const links = [...page.split("<main")[1].split("</main>")[0].matchAll(/href="(https:\/\/[^"]+)"/g)].map(m => m[1]).sort();
    if (sources) assert.deepEqual(links, sources);
    sources = links;
    for (const domain of ["github.com/deepseek-ai", "docs.nvidia.com", "usenix.org", "docs.kernel.org", "docs.vllm.ai"]) {
      assert.ok(links.some(link => link.includes(domain)), domain);
    }
    for (const suffix of ["", "-compact"]) {
      const response = await app.inject("/" + base.replace("../", "") + suffix + ".svg");
      assert.equal(response.statusCode, 200);
      assert.match(response.headers["content-type"], /image\/svg\+xml/);
      const svg = response.body;
      assert.match(svg, /<title id="title">.+<\/title>\s*<desc id="desc">.+<\/desc>/);
      assert.doesNotMatch(svg, /<script|<foreignObject|href=/i);
      assert.deepEqual([...svg.matchAll(/data-layer="(\w+)"/g)].map(m => m[1]), layers);
      assert.deepEqual([...svg.matchAll(/data-role="(\w+)"/g)].map(m => m[1]), roles);
      const visible = svg.split("</desc>")[1];
      for (const term of ["Tachy Console", "Loom Orchestrator", "TachyAware", "TachyInfer", "Warp Runtime",
        "vLLM", "SGLang", "TensorRT-LLM", "Tachy Data Layer", "TachyOS Linux", "Ubuntu LTS", "NUMA", "cgroup",
        "RDMA", "CPU", "GPU", "HBM", "DRAM", "NIC", "NVMe"]) assert.ok(visible.includes(term), term);
      assert.match(visible, en ? /Ubuntu LTS \(planned\)/ : /Ubuntu LTS（计划）/);
    }
    for (const name of ["index", "ecosystem", "docs", "faq", "roadmap", "tachy-infer", "tachy-console", "warp-runtime", "loom-orchestrator"]) {
      const other = (await app.inject(prefix + name + ".html")).body;
      assert.match(other, /href="vision\.html#(?:native-stack|handoff|capacity)"/, name);
    }
  }
});

test("愿景页八节点假设算例的静态值与七种分组的容量、受限阶段均正确", async () => {
  const script = readFileSync(join(__dirname, "../public/assets/js/capacity.js"), "utf8");
  for (const lang of ["zh-CN", "en"]) {
    const html = (await app.inject(lang === "en" ? "/en/vision.html" : "/vision.html")).body;
    assert.match(html, /假设算例 · 非实测|Hypothetical example · No measurements/);
    assert.match(html, /assets\/js\/capacity\.js/);
    assert.ok(html.includes(`1 − 105/120 = ${100 * (1 - 105 / 120)}%`));
    assert.match(html, /<input disabled type="range" id="nodes" min="1" max="7" step="1" value="2"/);
    const bars = [...html.matchAll(/<meter .*?value="(\d+)".*?<strong>(\d+)<\/strong>/g)];
    assert.deepEqual(bars.map(m => m.slice(1).map(Number)), [[120, 120], [105, 105], [120, 120]]);
    let update;
    const input = {
      valueAsNumber: 2, disabled: true, setAttribute(key, value) { this[key] = value; },
      addEventListener(event, fn) { assert.equal(event, "input"); update = fn; }
    };
    const nodes = { input, output: {}, '[role="status"]': {} };
    const stages = bars.map(() => ({
      dataset: {}, meter: {}, strong: {}, querySelector(name) { return this[name]; }
    }));
    const demo = { querySelector: key => nodes[key], querySelectorAll: () => stages };
    runInNewContext(script, { document: { documentElement: { lang }, querySelector: () => demo } });
    assert.equal(input.disabled, false);
    assert.ok(html.includes(nodes.output.value));
    assert.ok(html.includes(nodes['[role="status"]'].textContent));
    for (let i = 1; i <= 7; i++) {
      input.valueAsNumber = i;
      update();
      const rates = [60 * i, 105, 20 * (8 - i)];
      const limit = Math.min(...rates);
      assert.deepEqual(stages.map(s => s.meter.value), rates);
      assert.deepEqual(stages.map(s => Number(s.strong.textContent)), rates);
      assert.deepEqual(stages.map(s => s.dataset.limiting), rates.map(x => String(x === limit)));
      assert.deepEqual(input["aria-valuetext"].match(/\d+/g).map(Number), [i, 8 - i]);
      assert.ok(nodes['[role="status"]'].textContent.includes(String(limit)));
    }
  }
});

test("站内页面及章节链接在各自语言版本中可达", () => {
  const root = join(__dirname, "../public");
  const files = new Set(readdirSync(root, { recursive: true }).map(file => file.replaceAll("\\", "/")));
  const pages = new Map([...files].filter(file => file.endsWith(".html")).map(file =>
    [file, readFileSync(join(root, file), "utf8")]
  ));
  for (const [file, html] of pages) {
    for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const url = new URL(ref, "https://tachyos.tech/" + file);
      if (url.origin !== "https://tachyos.tech") continue;
      const path = decodeURIComponent(url.pathname.slice(1)).replace(/(^|\/)$/, "$1index.html");
      assert.ok(files.has(path), file + " → " + ref);
      if (pages.has(path) && url.hash) {
        const id = decodeURIComponent(url.hash.slice(1));
        assert.ok(pages.get(path).includes('id="' + id + '"'), file + " → " + ref);
      }
    }
  }
});

test("双语多机演练连接各组件、分片交付和训练恢复示例", async () => {
  const sitemap = (await app.inject("/sitemap.xml")).body;
  for (const prefix of ["/", "/en/"]) {
    const page = async slug => (await app.inject(prefix + slug + ".html")).body;
    const cell = await page("cell");
    assert.ok(sitemap.includes("https://tachyos.tech" + prefix + "cell.html"));
    assert.match(cell, /假设算例，非实测|Hypothetical example/);
    assert.match(cell, /0\.44 \+ 1\.04 = 1\.48/);
    assert.match(cell, /96 tokens/);
    for (const slug of ["index", "docs", "faq", "vision", "roadmap", "ecosystem", "data-layer-spec"]) {
      assert.match(await page(slug), /href="cell\.html[#"]/, prefix + slug);
    }
    for (const slug of ["loom-orchestrator", "warp-runtime", "tachy-infer", "tachy-console"]) {
      assert.ok(cell.includes('href="' + slug + '.html#multi-node"'), slug);
      const section = (await page(slug)).match(/id="multi-node"[\s\S]*?<\/section>/)[0];
      assert.match(section, /设计目标|Design target/i);
      assert.match(section, /href="cell\.html[#"]/);
    }
    const spec = (await page("data-layer-spec")).split('id="shard-handoff"')[1];
    assert.match(spec, /0–15[\s\S]+16–31<\/th><td>[^<]+<\/td><td class="gap">[\s\S]+32–44[\s\S]+hit_prefix_blocks = 1/);
    const example = (await page("ecosystem")).match(/id="embodied-training"[\s\S]*?<\/section>/)[0];
    const [published, trained, read] = [...example.matchAll(/<td>(?:<strong>)?(\d+)/g)].map(m => Number(m[1]));
    assert.deepEqual([published, trained, read], [80, 88, 96]);
    assert.ok(example.match(/<h3>(.*?)<\/h3>/)[1].includes(String(published + 1)));
  }
});

test("双语八节点演练覆盖所有失联组合、恢复操作和数据准备等待", async () => {
  const script = readFileSync(join(__dirname, "../public/assets/js/cell.js"), "utf8");
  function control() {
    return {
      disabled: true,
      setAttribute(name, value) { this[name] = value; },
      getAttribute(name) { return this[name]; },
      addEventListener(event, fn) { this[event] = fn; }
    };
  }

  for (const en of [false, true]) {
    const html = (await app.inject(en ? "/en/cell.html" : "/cell.html")).body;
    const nodes = [...html.matchAll(/<button disabled [^>]+aria-pressed="(true|false)"/g)]
      .map(m => ({ ...control(), "aria-pressed": m[1] }));
    assert.equal(nodes.length, 8);
    const reset = control();
    const gpus = {};
    const counts = [{}, {}];
    const groups = [...html.matchAll(/data-ready="(true|false)">[^<]*<b>(.*?)<\/b>/g)]
      .map(m => ({ initial: m.slice(1), dataset: {}, label: {}, querySelector() { return this.label; } }));
    const board = {
      querySelector: key => ({ "[data-reset]": reset, "[data-gpus]": gpus })[key],
      querySelectorAll: key => ({ ".node-row button": nodes, "[data-count]": counts, "[data-ready]": groups })[key]
    };

    const shards = [...html.matchAll(/data-ms="(\d+)"/g)].map(m => ({ dataset: { ms: m[1] } }));
    assert.deepEqual(shards.map(s => Number(s.dataset.ms)), [30, 40, 60, 100]);
    const [, min, max, step, initial] = html.match(/<input disabled type="range" min="(\d+)" max="(\d+)" step="(\d+)" value="(\d+)" id="slot"/).map(Number);
    assert.deepEqual([min, max, step, initial], [0, 120, 5, 80]);
    const input = { ...control(), valueAsNumber: initial, max };
    const status = {};
    const elements = { input, output: {}, ".queue b": {}, ".queue i": { style: {} }, '[role="status"]': status };
    const timing = { querySelector: key => elements[key], querySelectorAll: () => shards };
    const document = {
      documentElement: { lang: en ? "en" : "zh-CN" },
      querySelector: key => ({ "[data-board]": board, "[data-timing]": timing })[key]
    };
    runInNewContext(script, { document });
    assert.ok([reset, input, ...nodes].every(c => !c.disabled));
    assert.ok(html.includes('<span data-gpus>' + gpus.textContent + '</span>'));
    assert.deepEqual([...html.matchAll(/<span data-count>(\d+)<\/span>/g)].map(m => Number(m[1])), counts.map(c => c.textContent));
    assert.deepEqual(groups.map(g => g.initial), groups.map(g => [g.dataset.ready, g.label.textContent]));
    assert.ok(html.includes('<p role="status">' + status.textContent + '</p>'));

    for (let mask = 0; mask < 256; mask++) {
      reset.click();
      nodes.forEach((node, i) => { if (mask & (1 << i)) node.click(); });
      const remaining = 8 - mask.toString(2).replaceAll("0", "").length;
      assert.equal(gpus.textContent, remaining * 8);
      const ready = [(mask & 15) === 0, (mask & 240) === 0, mask === 0];
      assert.deepEqual(groups.map(g => g.dataset.ready), ready.map(String));
      assert.deepEqual(counts.map(c => c.textContent), [Number(ready[0]) + Number(ready[1]), Number(ready[2])]);
    }
    for (let queue = min; queue <= max; queue += step) {
      input.valueAsNumber = queue;
      input.input();
      const wait = Math.max(100 - queue, 0);
      assert.deepEqual(status.textContent.match(/\d+/g).map(Number), [queue + wait, wait]);
      assert.equal(elements.output.value, queue + " ms");
      assert.equal(elements[".queue b"].textContent, queue + " ms");
      assert.equal(elements[".queue i"].style.width, (100 * queue / max) + "%");
    }
  }
});
