# 拾金晨报 · 3万元稳健增值与合规羊毛监控看板

> 每日北京时间 **08:00** 自动轮询国内正规银行、持牌券商、国债逆回购、主流货币/短债基金实时数据；配合你的 **Google AI Pro 附带免费 Gemini API 额度**自动联网提炼最新低风险活动，按 **10,000 元基数**算清收益与三步实操指南，并通过邮箱自动推送，同时通过 **腾讯云 EdgeOne Pages** 实现国内手机/电脑免备案秒开。

---

## 一、 本地立刻体验（0 配置，10 秒打开）

1. 直接双击项目根目录的 **`启动本地预览.bat`**，浏览器会自动打开 `http://127.0.0.1:8788`。
2. 如需手动刷新一次最新实时行情（深市逆回购、宏利京元宝A、余额宝、短债基金、可转债日历），在终端执行：
   ```bash
   python scripts/run_all.py
   ```

---

## 二、 5 分钟免费上线部署（国内秒开 + 每天 08:00 自动发邮件）

整套方案 **0 元服务器费用**，架构如下：
- **GitHub Actions（海外免费定时引擎）**：每天北京时间 08:00 准时跑 `scripts/run_all.py`，畅通调用 Gemini API 联网搜集 + 拉取国内实时行情 + 发送 HTML 晨报到你的邮箱，并自动把最新 `web/data/daily.json` 提交回仓库。
- **腾讯云 EdgeOne Pages（免费、免备案、国内直连秒开）**：绑定你的 GitHub 仓库，每天仓库数据一更新，网站自动在数秒内重新发布，国内手机和电脑随时流畅访问。

### 第 1 步：把本项目上传到你的 GitHub 仓库
1. 登录 [GitHub](https://github.com) 新建一个仓库（例如 `wealth-radar`，建议选 **Private 私有仓库**，更安心）。
2. 在本项目的 `wealth-radar` 文件夹中打开终端并推送：
   ```bash
   git init
   git add .
   git commit -m "feat: 初始化拾金晨报看板"
   git branch -M main
   git remote add origin https://github.com/你的用户名/wealth-radar.git
   git push -u origin main
   ```

### 第 2 步：领取 Google AI Pro 每月 $10 免费 Gemini API Key
1. 使用开通了 **Google AI Pro** 的谷歌账号打开 [Google AI Studio](https://aistudio.google.com/)。
2. 领取 Google Developer Program 每月 $10 免费 API 额度后，点击左侧 **Get API key** 创建一个新的 `GEMINI_API_KEY`。
   - *说明*：本脚本默认调用 `gemini-2.5-flash` 搭配 Google Search Grounding，每天只跑 1 次，每月费用极低，免费额度完全够用。

### 第 3 步：获取 QQ 邮箱或 163 邮箱 SMTP 授权码（用于 08:00 推送邮件）
- **QQ 邮箱**（推荐，微信里也能直接收到提醒）：
  1. 网页登录 [QQ 邮箱](https://mail.qq.com) → **设置** → **账户**；
  2. 向下找到 **POP3/IMAP/SMTP/Exchange/CardDAV/CalDAV服务** → 开启 **IMAP/SMTP服务**；
  3. 按提示发送验证短信后，复制生成的 **16 位授权码**（注意：这不是你的 QQ 密码！）。
- **163 邮箱**：登录网页版 → 设置 → POP3/SMTP/IMAP → 开启 IMAP/SMTP 获取授权码，SMTP 地址填 `smtp.163.com`。

### 第 4 步：在 GitHub 仓库填入加密密钥（Secrets）
打开你的 GitHub 仓库 → **Settings** → 左侧 **Secrets and variables** → **Actions** → 点击 **New repository secret**，依次添加以下项：

| Secret 名称 | 填写说明 | 示例 |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | 第 2 步获取的 Gemini API Key | `AIzaSy...` |
| `SMTP_HOST` | 发件邮箱 SMTP 服务器 | `smtp.qq.com`（或 `smtp.163.com`） |
| `SMTP_PORT` | SSL 端口 | `465` |
| `SMTP_USER` | 你的发件邮箱地址 | `123456@qq.com` |
| `SMTP_PASS` | 第 3 步获取的 16 位 SMTP 授权码 | `abcdxxxxefghxxxx` |
| `MAIL_TO` | 接收晨报的邮箱（可与发件邮箱相同） | `123456@qq.com` |
| `SITE_URL` | 第 5 步拿到的 EdgeOne 在线访问网址 | `https://xxx.edgeone.app` |

配置完成后，进入仓库顶部 **Actions** → 点击左侧 **「拾金晨报 · 每日08:00自动轮询与推送」** → 点击右侧 **Run workflow**，等约 30 秒即可收到第一封测试晨报邮件！

### 第 5 步：绑定腾讯云 EdgeOne Pages（国内免备案秒开）
1. 登录 [腾讯云 EdgeOne Pages](https://edgeone.ai/pages)（支持微信/QQ 一键登录腾讯云，个人免费套餐可用）。
2. 点击 **创建项目** → 授权连接你的 **GitHub 仓库 `wealth-radar`**。
3. 构建设置按下面填写（本项目是零构建纯静态网页，极速部署）：
   - **框架预设**：`None / Other`（无框架）
   - **构建命令**：留空（不需要 `npm run build`）
   - **输出目录 / 根目录**：`web`
4. 点击 **部署**，约 10 秒后即可获得专属免费 HTTPS 访问域名（国内手机/电脑直接秒开！）。把该网址填回第 4 步的 `SITE_URL` Secret 即可实现邮件一键直达网页。

---

## 三、 隐私与安全说明

1. **个人资金台账与 8 行打卡状态**：100% 仅保存在你当前设备的浏览器 `localStorage` 中，**绝不上传任何公网服务器**；支持在网页底部一键导出/导入 JSON 备份。
2. **绝不触碰自动登录**：引擎仅拉取交易所/基金公开行情与全网公开活动资讯，绝不请求或保存你的银行卡密码、支付密码或微信/支付宝登录态。
3. **风控提醒**：所有活动最终请务必在官方应用商店下载的银行、持牌券商、京东、支付宝或微信 App 内核实当期规则后操作。
