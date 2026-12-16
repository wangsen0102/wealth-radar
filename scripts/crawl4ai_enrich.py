#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Crawl4AI 双引擎动态网页补强脚本（接在 daily_fetch.py 之后运行）：
1. 用 Playwright 真浏览器 + PruningContentFilter 抓取财政部储蓄国债公开公告页；
2. 抓取前 3 只高溢价 LOF 基金的东方财富公开公告页，提取限购/暂停申购最新公告与单户限额数字；
3. 安全合并写回 web/data/daily.json、app/public/data/daily.json 与 miniprogram/data/dailyData.js。
任何单页抓取失败都会优雅降级，绝不破坏主站已有数据。
"""

from __future__ import annotations

import asyncio
import datetime
import json
import os
import re
import sys
from pathlib import Path
from typing import Any

os.environ.setdefault("PYTHONUTF8", "1")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")
os.environ.setdefault("CRAWL4AI_NO_CLOUD_NOTICE", "1")
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_JSON = ROOT_DIR / "web" / "data" / "daily.json"
APP_JSON = ROOT_DIR / "app" / "public" / "data" / "daily.json"
MP_JS = ROOT_DIR / "miniprogram" / "data" / "dailyData.js"

BJ_TZ = datetime.timezone(datetime.timedelta(hours=8))
BOND_PORTAL_URL = "https://bond.eastmoney.com/"


def parse_bond_notices(md_text: str) -> list[dict[str, str]]:
    """从东方财富债券门户页面 Markdown 中提取最近 3 条国债/利率/债市公开资讯。"""
    notices: list[dict[str, str]] = []
    seen: set[str] = set()
    for raw_line in md_text.splitlines():
        line = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", raw_line).strip(" -*#\t|")
        if len(line) < 12:
            continue
        if any(k in line for k in ("国债", "储蓄国债", "货币政策", "逆回购", "债市", "LPR", "降息", "央行")):
            if "指数" in line and "|" in raw_line:
                continue
            date_m = re.search(r"(20\d{2}[-./年]\d{1,2}[-./月]\d{1,2})", line)
            date_str = date_m.group(1) if date_m else ""
            clean_title = re.sub(r"\s+", " ", line)
            if len(clean_title) > 68:
                clean_title = clean_title[:68] + "…"
            if clean_title not in seen:
                seen.add(clean_title)
                notices.append(
                    {
                        "title": clean_title,
                        "date": date_str,
                        "url": BOND_PORTAL_URL,
                    }
                )
        if len(notices) >= 3:
            break
    return notices


def parse_lof_notice(md_text: str) -> tuple[str, int | None]:
    """优先抽取基金公告页的真实「交易状态」与单日累计购买上限（元）。"""
    lines = [re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", raw).strip(" -*#\t|") for raw in md_text.splitlines()]
    prioritized = [ln for ln in lines if "交易状态" in ln or "上限" in ln or "限额" in ln]
    candidates = prioritized + [ln for ln in lines if len(ln) >= 6 and any(k in ln for k in ("申购", "暂停", "恢复", "赎回"))]
    for clean in candidates:
        clean = re.sub(r"\s+", " ", clean)
        if "天天基金" in clean or "基金交易" in clean or "产品导购" in clean:
            continue
        limit_yuan: int | None = None
        m_wan = re.search(r"(\d+(?:\.\d+)?)\s*万\s*元", clean)
        m_yuan = re.search(r"(\d+(?:\.\d+)?)\s*元", clean)
        if m_wan:
            limit_yuan = int(float(m_wan.group(1)) * 10000)
        elif m_yuan:
            limit_yuan = int(float(m_yuan.group(1)))
        if len(clean) > 68:
            clean = clean[:68] + "…"
        return clean, limit_yuan
    return "", None


async def enrich_with_crawl4ai(data: dict[str, Any]) -> dict[str, Any]:
    import crawl4ai  # type: ignore
    from crawl4ai import AsyncWebCrawler, BrowserConfig, CacheMode, CrawlerRunConfig  # type: ignore
    try:
        from crawl4ai.content_filter_strategy import PruningContentFilterLXML as ContentFilterCls  # type: ignore
    except ImportError:
        from crawl4ai.content_filter_strategy import PruningContentFilter as ContentFilterCls  # type: ignore
    from crawl4ai.markdown_generation_strategy import DefaultMarkdownGenerator  # type: ignore

    ver_obj = getattr(crawl4ai, "__version__", "0.9.6")
    ver = getattr(ver_obj, "__version__", str(ver_obj))
    md_gen = DefaultMarkdownGenerator(
        content_filter=ContentFilterCls(threshold=0.42, threshold_type="fixed")
    )
    browser_cfg = BrowserConfig(headless=True, verbose=False)
    sources_checked = 0
    treasury_notices: list[dict[str, str]] = []
    lof_notices: list[dict[str, Any]] = []

    async with AsyncWebCrawler(config=browser_cfg) as crawler:
        # 1. 东方财富债券/国债资讯门户
        try:
            sources_checked += 1
            res = await crawler.arun(
                url=BOND_PORTAL_URL,
                config=CrawlerRunConfig(
                    cache_mode=CacheMode.BYPASS,
                    markdown_generator=md_gen,
                    page_timeout=20000,
                    verbose=False,
                ),
            )
            if res and res.success and res.markdown:
                txt = getattr(res.markdown, "fit_markdown", None) or getattr(res.markdown, "raw_markdown", "") or ""
                treasury_notices = parse_bond_notices(txt)
                print(f"[Crawl4AI] 债市门户抓取 {len(txt)} chars，提取动态 {len(treasury_notices)} 条")
        except Exception as exc:
            print(f"[WARN] Crawl4AI 债市门户抓取降级: {exc}")

        # 2. 前 3 只 LOF 基金公告限额抓取
        top_lofs = (data.get("lof_arbitrage") or [])[:3]
        for lof in top_lofs:
            code = str(lof.get("code") or "").strip()
            if not code:
                continue
            gg_url = f"https://fundf10.eastmoney.com/jjgg_{code}.html"
            try:
                sources_checked += 1
                await asyncio.sleep(0.5)
                res = await crawler.arun(
                    url=gg_url,
                    config=CrawlerRunConfig(
                        cache_mode=CacheMode.BYPASS,
                        markdown_generator=md_gen,
                        page_timeout=20000,
                        verbose=False,
                    ),
                )
                if res and res.success and res.markdown:
                    txt = getattr(res.markdown, "fit_markdown", None) or getattr(res.markdown, "raw_markdown", "") or ""
                    notice, limit_yuan = parse_lof_notice(txt)
                    if notice:
                        lof["limit_note"] = notice
                        if limit_yuan is not None:
                            lof["daily_limit_yuan"] = limit_yuan
                        lof_notices.append(
                            {
                                "code": code,
                                "name": lof.get("name", code),
                                "notice": notice,
                                "limit_yuan": limit_yuan,
                                "url": gg_url,
                            }
                        )
                    print(f"[Crawl4AI] LOF {code} 公告页 {len(txt)} chars -> {notice[:40] if notice else '无匹配'}")
            except Exception as exc:
                print(f"[WARN] Crawl4AI LOF {code} 公告抓取降级: {exc}")

    # 把提取到的最新债市/国债动态合并进储蓄国债信号摘要
    if treasury_notices:
        latest = treasury_notices[0]
        for sig in data.get("signals") or []:
            if sig.get("id") == "sig-treasury-bond":
                sig["net_note"] = f"动态：{latest['title'][:28]}"
                sig["source"] = "东方财富债市(Crawl4AI实抓) · 以公告为准"
                break

    data["crawl4ai_intel"] = {
        "enabled": True,
        "engine": f"crawl4ai {ver}",
        "updated_at": datetime.datetime.now(BJ_TZ).strftime("%Y-%m-%d %H:%M:%S"),
        "sources_checked": sources_checked,
        "treasury_notices": treasury_notices,
        "lof_notices": lof_notices,
    }
    return data


def main() -> int:
    if not WEB_JSON.exists():
        print(f"[ERR] 未找到 {WEB_JSON}，请先运行 daily_fetch.py")
        return 1

    data = json.loads(WEB_JSON.read_text(encoding="utf-8"))
    try:
        enriched = asyncio.run(enrich_with_crawl4ai(data))
    except ImportError:
        print("[INFO] crawl4ai 未安装，保留 daily_fetch 基础数据。")
        return 0
    except Exception as exc:
        print(f"[WARN] crawl4ai_enrich 异常降级，保留原有 daily.json: {exc}")
        return 0

    serialized = json.dumps(enriched, ensure_ascii=False, indent=2)
    WEB_JSON.write_text(serialized, encoding="utf-8")
    APP_JSON.write_text(serialized, encoding="utf-8")
    if MP_JS.parent.exists():
        MP_JS.write_text(f"module.exports = {serialized}\n", encoding="utf-8")
    print(f"[OK] Crawl4AI 补强已写入 {APP_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
