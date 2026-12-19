# TachyOS 官网：Node.js、Nginx 与自动 HTTPS 部署方案

## 1. 架构与职责

```text
Internet
   │  HTTP :80 / HTTPS :443
   ▼
Nginx
   ├─ ACME HTTP-01：/var/www/tachyos-acme
   ├─ TLS 终止、HTTP → HTTPS、安全策略、gzip
   ▼  仅本机反向代理
Fastify 127.0.0.1:3000
   ├─ public/ 多页面与静态资源
   ├─ /healthz 健康检查
   └─ 缓存策略与基础安全响应头
```

选择 Fastify 是因为本站需要轻量的静态资源服务、明确的健康检查和后续路由扩展能力，不需要引入前端构建链或服务端渲染。Nginx 只承担边缘网络职责；Node.js 进程不直接暴露到公网。证书由 Certbot 申请与续期，续期成功后通过 deploy hook 校验并重载 Nginx。

以下示例以 Ubuntu / Debian、systemd、`/var/www/tachyos-web/current` 为部署路径。执行前将命令中的邮箱替换为证书到期通知邮箱，并确认：

- `tachyos.tech` 的 A / AAAA 记录已指向本服务器；
- 防火墙与云安全组放行 TCP 80、443；
- 服务器已安装 Node.js 20 或更高版本、Nginx、Certbot；
- `/usr/bin/node` 与实际 Node.js 路径一致，否则修改 service 文件。

## 2. 安装应用

将仓库完整发布到 `/var/www/tachyos-web/current`，然后执行：

```bash
cd /var/www/tachyos-web/current
npm ci --omit=dev
npm test
sudo useradd --system --home /nonexistent --shell /usr/sbin/nologin tachyos
sudo mkdir -p /var/www/tachyos-acme
sudo cp deploy/tachyos-web.service /etc/systemd/system/tachyos-web.service
sudo systemctl daemon-reload
sudo systemctl enable --now tachyos-web
curl http://127.0.0.1:3000/healthz
```

`useradd` 只需在专用用户不存在时执行。应用只读取 `public/`；`node_modules/`、测试和部署配置不在公共目录中。

## 3. 首次自动申请证书

先安装仅含 HTTP 的引导配置。此阶段不引用尚不存在的证书文件，因此 Nginx 可以正常启动：

```bash
sudo cp deploy/nginx/tachyos.bootstrap.conf /etc/nginx/sites-available/tachyos.conf
sudo ln -s /etc/nginx/sites-available/tachyos.conf /etc/nginx/sites-enabled/tachyos.conf
sudo nginx -t
sudo systemctl reload nginx
```

如果同名软链接已经存在，保留它并直接替换目标配置文件即可。随后由 Certbot 完成域名验证与证书签发：

```bash
sudo certbot certonly \
  --webroot -w /var/www/tachyos-acme \
  -d tachyos.tech \
  --email admin@example.com \
  --agree-tos --no-eff-email
```

Certbot 会在 webroot 中写入临时验证文件，Let's Encrypt 经 HTTP 读取该文件；验证完成后证书安装到 `/etc/letsencrypt/live/tachyos.tech/`。如需同时服务 `www.tachyos.tech`，须先配置其 DNS，并在两个 Nginx 配置的 `server_name` 和 Certbot 命令中共同加入该域名。

## 4. 启用 HTTPS 与自动续期

证书签发成功后，安装正式配置和续期钩子：

```bash
sudo cp deploy/nginx/tachyos.conf /etc/nginx/sites-available/tachyos.conf
sudo cp deploy/letsencrypt/renewal-hooks/deploy/reload-nginx.sh \
  /etc/letsencrypt/renewal-hooks/deploy/tachyos-reload-nginx.sh
sudo chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/tachyos-reload-nginx.sh
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl enable --now certbot.timer
sudo certbot renew --dry-run
```

发行版的 Certbot 包通常已提供 `certbot.timer`；它定期检查并在证书接近到期时续期。只有实际续期成功才执行 deploy hook，因此日常续期不会无谓重载 Nginx。可用以下命令检查状态：

```bash
systemctl status tachyos-web nginx certbot.timer
sudo certbot certificates
curl -I https://tachyos.tech/
curl https://tachyos.tech/healthz
```

## 5. 后续发布

新版本发布到同一目录后，安装锁定依赖、运行测试，再滚动重启应用：

```bash
cd /var/www/tachyos-web/current
npm ci --omit=dev
npm test
sudo systemctl restart tachyos-web
sudo nginx -t
sudo systemctl reload nginx
```

页面 HTML 使用 `no-cache`，静态资源默认缓存一天。当前资源文件名不带内容哈希，因此未设置长期 immutable 缓存；更新资源后浏览器最迟在一天内自然收敛。若后续引入内容哈希，可再延长指纹资源的缓存时间。

## 6. 安全说明

- 正式配置启用 TLS 1.2 / 1.3、HSTS 与内容安全策略；HSTS 未包含 `includeSubDomains` 和 `preload`，避免影响未审计的子域。
- 页面仍含少量维护便利用的内联样式，因此 CSP 的 `style-src` 保留 `'unsafe-inline'`；脚本仅允许本站同源文件。
- `TRUST_PROXY=true` 仅适用于 Node.js 被可信 Nginx 反向代理且端口不暴露公网的部署方式。
- 证书私钥只由系统 Certbot 与 Nginx 管理，不进入仓库，也不经过 Node.js 应用。
