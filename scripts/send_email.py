#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
拾金晨报 · 每日 08:00 高颜值 HTML 邮件生成器与 SMTP 发送器
- 每次运行都会生成 web/data/preview_email.html，方便用户在网页端直接预览每日晨报样式
- 若配置了 SMTP_HOST / SMTP_USER / SMTP_PASS / MAIL_TO，则自动发送至收件邮箱（支持 QQ/163/Gmail）
"""

from __future__ import annotations

import html
import json
import os
import smtplib
import ssl
from email.header import Header
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DAILY_JSON = ROOT_DIR / "web" / "data" / "daily.json"
PREVIEW_HTML = ROOT_DIR / "web" / "data" / "preview_email.html"


def load_dotenv() -> None:
    env_file = ROOT_DIR / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def esc(v: Any) -> str:
    return html.escape(str(v if v is not None else ""))


def render_email_html(data: dict[str, Any], site_url: str) -> str:
    meta = data.get("meta", {})
    actions = data.get("today_actions", [])[:3]
    opps = data.get("opportunities", [])[:3]
    repos = data.get("reverse_repos", {})
    funds = data.get("funds", [])

    r001 = next((x for x in repos.get("items", []) if x.get("code") == "131810"), None)
    jdy = next((f for f in funds if f.get("code") == "003711"), None)
    yeb = next((f for f in funds if f.get("code") == "000198"), None)

    action_rows = ""
    for a in actions:
        border_col = "#b45309" if a.get("priority") == "urgent" else "#0f5c43"
        badge_bg = "#fef3c7" if a.get("priority") == "urgent" else "#e6f4ee"
        badge_fg = "#92400e" if a.get("priority") == "urgent" else "#0f5c43"
        action_rows += f"""
        <tr>
          <td style="padding:0 0 12px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e6e0d4;border-left:4px solid {border_col};border-radius:8px;">
              <tr>
                <td style="padding:14px 16px;">
                  <span style="display:inline-block;background:{badge_bg};color:{badge_fg};font-size:12px;font-weight:600;padding:2px 8px;border-radius:4px;margin-bottom:6px;">{esc(a.get("badge"))}</span>
                  <div style="font-size:15px;font-weight:700;color:#17211d;line-height:1.45;margin-top:4px;">{esc(a.get("title"))}</div>
                  <div style="font-size:13px;color:#52615b;line-height:1.6;margin-top:4px;">{esc(a.get("detail"))}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        """

    opp_rows = ""
    for idx, o in enumerate(opps, 1):
        steps = o.get("steps") or []
        first_step = steps[0] if steps else ""
        p10k = o.get("profit_per_10k", 0)
        rate = o.get("annual_rate_pct", 0)
        lock = o.get("lock_days", 0)
        opp_rows += f"""
        <tr>
          <td style="padding:0 0 12px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e6e0d4;border-radius:10px;">
              <tr>
                <td style="padding:16px 18px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="vertical-align:top;">
                        <span style="display:inline-block;background:#f3efe6;color:#4a5852;font-size:11px;font-weight:600;padding:2px 8px;border-radius:4px;">TOP {idx}</span>
                        <span style="display:inline-block;background:#e6f4ee;color:#0f5c43;font-size:11px;font-weight:600;padding:2px 8px;border-radius:4px;margin-left:6px;">{esc(o.get("category"))}</span>
                        <div style="font-size:16px;font-weight:700;color:#17211d;margin-top:8px;line-height:1.4;">{esc(o.get("institution"))} — {esc(o.get("title"))}</div>
                      </td>
                      <td align="right" style="vertical-align:top;white-space:nowrap;padding-left:12px;">
                        <div style="font-size:11px;color:#6b7a73;">每 10,000 元预计赚</div>
                        <div style="font-size:22px;font-weight:800;color:#0f5c43;font-family:Georgia,serif;">¥{p10k:.2f}</div>
                        <div style="font-size:11px;color:#8a6d3b;">折合年化 {rate:.1f}% / 锁 {lock} 天</div>
                      </td>
                    </tr>
                  </table>
                  <div style="font-size:13px;color:#45544e;line-height:1.6;margin-top:10px;">{esc(o.get("summary"))}</div>
                  <div style="margin-top:10px;padding:10px 12px;background:#faf7f1;border-radius:6px;font-size:12px;color:#394741;line-height:1.55;">
                    <strong style="color:#0f5c43;">第一步动作：</strong>{esc(first_step)}<br/>
                    <strong style="color:#9a3412;">避坑提醒：</strong>{esc(o.get("pitfall"))}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        """

    r001_str = f"{r001['rate']:.2f}%" if r001 else "-"
    r001_days = f"{r001['occupy_days']}天计息" if r001 else ""
    jdy_str = f"{jdy['seven_day_rate']:.2f}%" if (jdy and jdy.get("seven_day_rate")) else "-"
    yeb_str = f"{yeb['seven_day_rate']:.2f}%" if (yeb and yeb.get("seven_day_rate")) else "-"

    cta_block = ""
    if site_url and site_url.startswith("http"):
        cta_block = f"""
        <tr>
          <td align="center" style="padding:20px 0 8px 0;">
            <a href="{esc(site_url)}" style="display:inline-block;background:#0f5c43;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 30px;border-radius:8px;">打开「拾金晨报」完整交互看板</a>
          </td>
        </tr>
        """

    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>拾金晨报 · {esc(meta.get("updated_date"))}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f1e8;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#17211d;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f1e8;padding:24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#faf8f3;border:1px solid #e5dfd2;border-radius:14px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:#0f4c3a;padding:24px 26px;color:#faf8f3;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="font-size:12px;color:#b7d9cb;">每日 08:00 自动轮询 · 3万元稳健增值雷达</div>
                    <div style="font-size:24px;font-weight:700;margin-top:6px;letter-spacing:0.5px;font-family:Georgia,'Songti SC',serif;">拾金晨报</div>
                  </td>
                  <td align="right" style="vertical-align:bottom;">
                    <div style="font-size:14px;font-weight:600;color:#f3d285;">{esc(meta.get("updated_date"))}</div>
                    <div style="font-size:12px;color:#b7d9cb;">{esc(meta.get("weekday_cn"))}</div>
                  </td>
                </tr>
              </table>
              <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.16);font-size:15px;line-height:1.55;color:#ffffff;font-weight:600;">
                {esc(meta.get("morning_headline"))}
              </div>
              <div style="margin-top:6px;font-size:13px;line-height:1.6;color:#d6ebe2;">
                {esc(meta.get("morning_summary"))}
              </div>
            </td>
          </tr>

          <!-- Quick Market Strip -->
          <tr>
            <td style="padding:16px 22px 6px 22px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e6e0d4;border-radius:10px;">
                <tr>
                  <td width="33%" align="center" style="padding:12px 8px;border-right:1px solid #eee9df;">
                    <div style="font-size:11px;color:#66756f;">深市 R-001 逆回购</div>
                    <div style="font-size:18px;font-weight:800;color:#0f5c43;margin-top:4px;">{r001_str}</div>
                    <div style="font-size:11px;color:#8a6d3b;margin-top:2px;">{r001_days}</div>
                  </td>
                  <td width="33%" align="center" style="padding:12px 8px;border-right:1px solid #eee9df;">
                    <div style="font-size:11px;color:#66756f;">你持仓·宏利京元宝A</div>
                    <div style="font-size:18px;font-weight:800;color:#17211d;margin-top:4px;">{jdy_str}</div>
                    <div style="font-size:11px;color:#66756f;margin-top:2px;">最新7日年化</div>
                  </td>
                  <td width="34%" align="center" style="padding:12px 8px;">
                    <div style="font-size:11px;color:#66756f;">支付宝·余额宝基准</div>
                    <div style="font-size:18px;font-weight:800;color:#52615b;margin-top:4px;">{yeb_str}</div>
                    <div style="font-size:11px;color:#66756f;margin-top:2px;">最新7日年化</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Today Actions -->
          <tr>
            <td style="padding:18px 22px 6px 22px;">
              <div style="font-size:16px;font-weight:700;color:#17211d;margin-bottom:12px;">今日优先提醒</div>
              <table width="100%" cellpadding="0" cellspacing="0">
                {action_rows}
              </table>
            </td>
          </tr>

          <!-- Top 3 Opportunities -->
          <tr>
            <td style="padding:10px 22px 6px 22px;">
              <div style="font-size:16px;font-weight:700;color:#17211d;margin-bottom:12px;">今日精选 Top 3（已按 10,000 元基数测算）</div>
              <table width="100%" cellpadding="0" cellspacing="0">
                {opp_rows}
              </table>
            </td>
          </tr>

          <!-- Compounding Reminder -->
          <tr>
            <td style="padding:6px 22px 10px 22px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3ede0;border-radius:10px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <div style="font-size:13px;font-weight:700;color:#784d12;">每日复投纪律</div>
                    <div style="font-size:13px;color:#4a402e;line-height:1.6;margin-top:4px;">
                      每省下一笔银行立减金或到手一笔红包，把等额现金从银行卡划入你的稳健复投池（同业存单/短债或利润定投红利ETF）。守住 3 万元本金安全，让白赚的利润替你跑长期复利。
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          {cta_block}

          <!-- Footer -->
          <tr>
            <td style="padding:18px 24px 24px 24px;text-align:center;font-size:12px;color:#7a8680;line-height:1.6;">
              数据更新时间：{esc(meta.get("updated_at"))} (北京时间)<br/>
              所有活动请务必在官方应用商店下载的银行 / 持牌券商 / 京东 / 支付宝 / 微信 App 内核实规则后参与，切勿点击陌生私发链接。
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""


def send_smtp_email(subject: str, html_body: str) -> bool:
    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "465").strip() or "465")
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASS", "").strip()
    mail_to = os.environ.get("MAIL_TO", "").strip() or smtp_user

    if not (smtp_host and smtp_user and smtp_pass and mail_to):
        print("[INFO] 邮箱 SMTP 参数未配置，已完成本地 HTML 晨报生成，跳过实际发信。")
        return False

    recipients = [x.strip() for x in mail_to.split(",") if x.strip()]
    msg = MIMEMultipart("alternative")
    msg["From"] = f"拾金晨报 <{smtp_user}>"
    msg["To"] = ", ".join(recipients)
    msg["Subject"] = Header(subject, "utf-8")
    msg.attach(MIMEText("请使用支持 HTML 的邮箱客户端查看今日拾金晨报。", "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    context = ssl.create_default_context()
    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, context=context, timeout=20) as server:
                server.login(smtp_user, smtp_pass)
                server.sendmail(smtp_user, recipients, msg.as_string())
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
                server.starttls(context=context)
                server.login(smtp_user, smtp_pass)
                server.sendmail(smtp_user, recipients, msg.as_string())
        print(f"[OK] 每日晨报邮件已成功发送至：{', '.join(recipients)}")
        return True
    except Exception as exc:
        print(f"[ERR] 邮件发送失败：{exc}")
        return False


def main() -> None:
    load_dotenv()
    if not DAILY_JSON.exists():
        raise FileNotFoundError(f"未找到 {DAILY_JSON}，请先运行 scripts/daily_fetch.py")

    data = json.loads(DAILY_JSON.read_text(encoding="utf-8"))
    meta = data.get("meta", {})
    site_url = os.environ.get("SITE_URL", "").strip()

    html_body = render_email_html(data, site_url)
    PREVIEW_HTML.write_text(html_body, encoding="utf-8")
    print(f"[OK] 已生成晨报邮件预览文件：{PREVIEW_HTML}")

    subject = f"【拾金晨报 {meta.get('updated_date', '')}】{meta.get('morning_headline', '今日低风险理财与羊毛雷达')}"
    send_smtp_email(subject, html_body)


if __name__ == "__main__":
    main()
