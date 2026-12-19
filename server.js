"use strict";

const path = require("node:path");
const Fastify = require("fastify");
const fastifyStatic = require("@fastify/static");

function buildServer(options = {}) {
  const app = Fastify({
    logger: options.logger ?? process.env.NODE_ENV !== "test",
    trustProxy: process.env.TRUST_PROXY === "true"
  });

  app.addHook("onSend", async (_request, reply) => {
    reply.headers({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cross-Origin-Opener-Policy": "same-origin"
    });
  });

  app.register(fastifyStatic, {
    root: path.join(__dirname, "public"),
    prefix: "/",
    index: ["index.html"],
    etag: true,
    lastModified: true,
    cacheControl: false,
    setHeaders(reply, filePath) {
      reply.header(
        "Cache-Control",
        filePath.endsWith(".html") ? "no-cache" : "public, max-age=86400"
      );
    }
  });

  app.get("/healthz", async (_request, reply) => {
    reply.header("Cache-Control", "no-store");
    return { status: "ok", service: "tachy-web" };
  });

  return app;
}

async function start() {
  const app = buildServer();
  const port = Number.parseInt(process.env.PORT || "3000", 10);
  const host = process.env.HOST || "127.0.0.1";

  const shutdown = async (signal) => {
    app.log.info({ signal }, "shutting down");
    await app.close();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  try {
    await app.listen({ port, host });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

if (require.main === module) {
  void start();
}

module.exports = { buildServer };
