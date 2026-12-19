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
