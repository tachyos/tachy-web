"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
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
