"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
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
    "/", "/vision.html", "/ecosystem.html", "/docs.html",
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
    "index.html", "vision.html", "ecosystem.html", "docs.html",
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

test("社区页提供 tachy-web 镜像并标注生态仓暂不开源", async () => {
  for (const url of ["/community.html", "/en/community.html"]) {
    const response = await app.inject({ method: "GET", url });
    assert.equal(response.statusCode, 200, url);
    assert.match(response.body, /https:\/\/github\.com\/tachyos\/tachy-web/);
    assert.match(response.body, /暂不开源|Not currently open source/);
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
      const question = vision.match(/<h1>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]*>/g, "");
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
      const src = `${en ? "../" : ""}assets/diagrams/${name}.svg`;
      const wide = src + (en ? "#en" : "");
      assert.ok(page.includes(`href="#${name}"`));
      assert.ok(contents.includes(`src="${wide}"`));
      assert.ok(contents.includes(`href="${wide}"`));
      assert.ok(contents.includes(`srcset="${src}#${en ? "en-" : ""}portrait"`));
      assert.match(contents, /<img [^>]*alt="[^"]+"/);
      assert.equal((contents.match(/<li><strong>/g) || []).length, 5, name);
    }
    assert.match(page, /assets\/js\/ecosystem\.js/);
    assert.match(page, /assets\/css\/ecosystem\.css/);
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
    const layouts = svg.split(/<g class="ty-(?:wide|portrait)">/).slice(1);
    assert.equal(layouts.length, 2, name);
    for (const layout of layouts) {
      assert.match(layout, /<animateMotion /);
      for (let phase = 1; phase <= 5; phase++) {
        assert.ok(layout.includes(`data-phase="${phase}"`), `${name}, step ${phase}`);
      }
    }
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
  assert.match(zh.body, /规范版本 v0\.7/);
  assert.match(zh.body, /数据安全硬门/);
  const en = await app.inject({ method: "GET", url: "/en/data-layer-spec.html" });
  assert.equal(en.statusCode, 200);
  assert.match(en.body, /<html lang="en">/);
  assert.match(en.body, /Data Layer SPEC/);
  assert.match(en.body, /readiness evidence/);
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
