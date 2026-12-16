# 拾金作战盘 · 国内直连免费云端部署 + 每日 08:00 / 20:00 自动刷新指南

本指南使用 **GitHub（免费定时拉取数据） + 腾讯云 EdgeOne Pages（免费、免备案、国内 iPhone 15 秒开）**，零服务器月费。

---

## 第一步：把本地仓库推到你的 GitHub（只需 1 分钟）

本地已经帮你执行好 `git init` 并提交了完整源码和 `.github/workflows/daily-radar.yml` 定时任务。

1. 登录 [GitHub](https://github.com/new) 新建一个仓库（例如命名为 `wealth-radar`，公开或私有都可以）。
2. 在本目录 `e:\反重力\工作区\日常对话\wealth-radar` 打开终端运行这两行（把用户名换成你的 GitHub 用户名）：

```bash
git remote add origin https://github.com/你的用户名/wealth-radar.git
git push -u origin main
```

---

## 第二步：开启每日 08:00 / 20:00 自动抓取最新行情与活动

1. 打开你的 GitHub 仓库页面，点顶部的 **Actions** 标签。
2. 如果看到提示启用工作流，点 **I understand my workflows, go ahead and enable them**。
3. 选中左侧的 **「拾金晨报 · 每日08:00与20:00双次轮询」**，点右侧 **Run workflow** 可立即手动跑一次测试。
4. 如需自动用 Gemini 提炼网络情报或发邮件，可到仓库 **Settings → Secrets and variables → Actions** 按需添加：
   - `GEMINI_API_KEY`（可选）
   - `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_TO`（可选）
   - 即使一个 Secret 也不填，每天北京时间 **08:00** 和 **20:00** 仍会自动抓取真实基金/逆回购/LOF 数据并更新 `app/public/data/daily.json`。

---

## 第三步：绑定腾讯云 EdgeOne Pages（国内秒开 HTTPS 网址）

1. 微信或手机号登录 [腾讯云 EdgeOne 控制台](https://console.cloud.tencent.com/edgeone)，进入 **Pages（静态站点托管）**。
2. 点击 **创建项目 → 导入 Git 仓库 → 授权连接你的 GitHub `wealth-radar` 仓库**（分支选 `main`）。
3. 构建参数按下面精确填写：
   - **框架预设 (Framework Preset)**：`Vite`
   - **根目录 (Root Directory)**：`app`
   - **构建命令 (Build Command)**：`npm run build`
   - **输出目录 (Output Directory)**：`dist`
   - **Node.js 版本**：`20.x`
4. 点击 **部署**：约 30 秒后会分配一个永久 `https://xxxx.edgeone.app` 域名（可在控制台绑定自定义域名）。
5. 以后每天 `08:00` 与 `20:00` GitHub Actions 自动提交最新 `daily.json` 后，腾讯云 EdgeOne Pages 会在 1 分钟内自动重新构建发布，你在 iPhone 15 Safari 打开并「添加到主屏幕」即可随时同步最新红绿灯！
