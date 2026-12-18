#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
拾金作战盘 · 智能异动告警与微信/Webhook 推送器
触发规则（防打扰）：
1. 每日早班（北京时间 07:00~10:59）发送 1 条精炼「今日理性投顾早报 + Top 3 全网羊毛」；
2. 午/盘后/晚班仅当命中以下重大高价值异动才触发即时提醒：
   - 任意深市 LOF 溢价 ≥ 3.5% 且状态为开放/限购（绿灯复活）；
   - 深市 1 天期国债逆回购 131810 年化 ≥ 2.20%；
   - 今明两天有 AA 及以上可转债开启 0 本金申购；
   - Crawl4AI 抓到当日全新高价值立减金/线报。
支持通道（配置任意一个环境变量即可，未配置自动静默跳过）：
- PUSHPLUS_TOKEN: PushPlus 微信推送（免费，wx.pushplus.plus）
- SERVERCHAN_KEY: Server酱 Turbo（sctapi.ftqq.com）
- WEBHOOK_URL: 企业微信 / 飞书 / 钉钉通用机器人 Webhook
"""

from __future__ import annotations

import argparse
import datetime
import json
import os
import sys
import urllib.request
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT_DIR = Path(__file__).resolve().parent.parent
APP_JSON = ROOT_DIR / "app" / "public" / "data" / "daily.json"
DEFAULT_SITE_URL = "https://wangsen0102.github.io/wealth-radar/"
BJ_TZ = datetime.timezone(datetime.timedelta(hours=8))


def detect_triggers(data: dict[str, Any], now: datetime.datetime) -> tuple[bool, list[str]]:
    reasons: list[str] = []

    # 1. LOF 绿灯复活
    for lof in data.get("lof_arbitrage") or []:
        prem = float(lof.get("premium_pct") or 0)
        sgzt = str(lof.get("sgzt") or "")
        if prem >= 3.5 and "暂停" not in sgzt:
            reasons.append(f"LOF绿灯：{lof.get('name')}({lof.get('code')}) 溢价 +{prem}% [{sgzt}]")

    # 2. 国债逆回购高息脉冲
    repos = (data.get("reverse_repos") or {}).get("items") or []
    r001 = next((x for x in repos if x.get("code") == "131810"), None)
    if r001 and float(r001.get("rate") or 0) >= 2.2:
        reasons.append(f"逆回购高息：131810 报 {r001['rate']}%（每万净赚 ¥{r001.get('net_per_10k')}）")

    # 3. 今明两天有 AA+ 可转债 0 本金申购
    today_d = now.date()
    tomorrow_d = today_d + datetime.timedelta(days=1)
    for cb in data.get("convertible_bonds") or []:
        sub_s = str(cb.get("subscribe_date") or "")
        rating = str(cb.get("rating") or "")
        if sub_s in (today_d.isoformat(), tomorrow_d.isoformat()) and rating.startswith("AA"):
            reasons.append(f"新债0本金申购：{cb.get('name')}({cb.get('code')}) 评级{rating} · {sub_s}")

    # 4. 盘中抓到当日最新值得买/公开立减线报
    pool_items = (data.get("hourly_wool_pool") or {}).get("items") or []
    fresh_smzdm = [x for x in pool_items if str(x.get("id", "")).startswith("wool-smzdm-")]
    if fresh_smzdm:
        reasons.append(f"全网新线报：{fresh_smzdm[0].get('title')}")

    is_morning_slot = 7 <= now.hour <= 10
    return (is_morning_slot or len(reasons) > 0), reasons


def format_message(data: dict[str, Any], reasons: list[str], site_url: str, now: datetime.datetime) -> tuple[str, str]:
    meta = data.get("meta") or {}
    edition = meta.get("edition") or f"{now.hour:02d}:00 班次"
    repos = (data.get("reverse_repos") or {}).get("items") or []
    r001 = next((x for x in repos if x.get("code") == "131810"), None)
    r001_str = f"{r001['rate']:.2f}%" if r001 else "-"
    pool_items = (data.get("hourly_wool_pool") or {}).get("items") or []
    top_wool = pool_items[:3]

    if reasons:
        title = f"【拾金雷达异动 {now.strftime('%m-%d %H:%M')}】{reasons[0][:28]}"
    else:
        title = f"【拾金早报 {now.strftime('%m-%d')}】{meta.get('morning_headline', '今日理性配置与全网羊毛')[:30]}"

    lines = [
        f"### {edition}（{now.strftime('%Y-%m-%d %H:%M')}）",
        f"- **核心主线**：{meta.get('hero_verdict') or meta.get('morning_headline')}",
        f"- **深市 R-001 (131810)**：{r001_str}",
        "",
    ]

    if reasons:
        lines.append("**触发提醒项：**")
        for r in reasons:
            lines.append(f"- {r}")
        lines.append("")

    if top_wool:
        lines.append("**本轮精选羊毛入口：**")
        for w in top_wool:
            lines.append(f"- [{w.get('platform')}] {w.get('title')}（{w.get('est_reward')}）")
        lines.append("")

    lines.append(f"打开拾金作战盘（每小时整点轮动）：{site_url}")
    return title, "\n".join(lines)


def post_json(url: str, payload: dict[str, Any], timeout: int = 12) -> tuple[int, str]:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.status, resp.read().decode("utf-8", errors="ignore")


def dispatch_notifications(title: str, md_body: str) -> int:
    sent = 0
    pushplus = os.environ.get("PUSHPLUS_TOKEN", "").strip()
    serverchan = os.environ.get("SERVERCHAN_KEY", "").strip()
    webhook = os.environ.get("WEBHOOK_URL", "").strip()

    if not (pushplus or serverchan or webhook):
        print("[INFO] 未配置 PUSHPLUS_TOKEN / SERVERCHAN_KEY / WEBHOOK_URL，跳过手机推送（网页数据已照常更新）。")
        return 0

    if pushplus:
        try:
            code, resp_txt = post_json(
                "https://www.pushplus.plus/send",
                {"token": pushplus, "title": title, "content": md_body, "template": "markdown"},
            )
            print(f"[OK] PushPlus 推送完成 ({code}): {resp_txt[:100]}")
            sent += 1
        except Exception as exc:
            print(f"[WARN] PushPlus 推送失败: {exc}")

    if serverchan:
        try:
            code, resp_txt = post_json(
                f"https://sctapi.ftqq.com/{serverchan}.send",
                {"title": title, "desp": md_body},
            )
            print(f"[OK] Server酱 推送完成 ({code}): {resp_txt[:100]}")
            sent += 1
        except Exception as exc:
            print(f"[WARN] Server酱 推送失败: {exc}")

    if webhook:
        try:
            if "feishu.cn" in webhook or "larksuite.com" in webhook:
                payload: dict[str, Any] = {"msg_type": "text", "content": {"text": f"{title}\n\n{md_body}"}}
            else:
                payload = {"msgtype": "markdown", "markdown": {"title": title, "content": md_body, "text": md_body}}
            code, resp_txt = post_json(webhook, payload)
            print(f"[OK] Webhook 推送完成 ({code}): {resp_txt[:100]}")
            sent += 1
        except Exception as exc:
            print(f"[WARN] Webhook 推送失败: {exc}")

    return sent


def main() -> int:
    parser = argparse.ArgumentParser(description="拾金作战盘智能推送器")
    parser.add_argument("--dry-run", action="store_true", help="仅打印判断结果与推送文案，不实际发信")
    args = parser.parse_args()

    if not APP_JSON.exists():
        print(f"[WARN] 未找到 {APP_JSON}，跳过告警检查。")
        return 0

    now = datetime.datetime.now(BJ_TZ)
    data = json.loads(APP_JSON.read_text(encoding="utf-8"))
    site_url = os.environ.get("SITE_URL", "").strip() or DEFAULT_SITE_URL

    should_notify, reasons = detect_triggers(data, now)
    title, body = format_message(data, reasons, site_url, now)

    print(f"[ALERT CHECK] should_notify={should_notify} | triggers={len(reasons)}")
    for r in reasons:
        print(f"  - {r}")

    if args.dry_run:
        print("--- DRY RUN TITLE ---")
        print(title)
        print("--- DRY RUN BODY ---")
        print(body)
        return 0

    if not should_notify:
        print("[INFO] 非早报时段且无高价值异动，静默完成。")
        return 0

    dispatch_notifications(title, body)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
