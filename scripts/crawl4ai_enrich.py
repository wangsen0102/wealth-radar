#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Crawl4AI 双引擎动态网页补强与全网随机奇遇发掘脚本（接在 daily_fetch.py 之后运行）：
1. 用 Playwright 真浏览器 + PruningContentFilter 抓取东方财富债券资讯门户与前 3 只高溢价 LOF 公告页；
2. 「每日全网随机低风险发掘引擎」：每班次（08:00/20:00）从 6 大全网数据源随机轮换抽取 3 个方向，
   检索最新合规低风险可行性操作（数字人民币红包、券商新客实测、银行立减金、互联网短锁、0本金AA+可转债、同业存单息差），
   过滤高风险与违规词汇，提炼大白话操作要点、防坑提示与可核实出处链接；
3. 安全合并写回 web/data/daily.json、app/public/data/daily.json 与 miniprogram/data/dailyData.js。
任何单页抓取失败都会优雅降级，绝不破坏主站已有数据。
"""

from __future__ import annotations

import asyncio
import datetime
import json
import os
import random
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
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

BLACKLIST_TERMS = (
    "比特币", "虚拟币", "加密货币", "USDT", "跑分", "刷单", "网贷", "P2P",
    "配资", "高杠杆", "荐股", "涨停板", "股票推荐", "期货", "期权", "博彩",
    "杀猪盘", "资金盘", "传销", "私募违约", "爆雷", "诈骗", "消费贷"
)

POSITIVE_LOW_RISK_HINTS = (
    "立减金", "红包", "满减", "数字人民币", "新客", "年化", "逆回购",
    "国债", "货币基金", "存单", "短债", "打新", "可转债", "低风险", "收益凭证"
)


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


def http_get_text(url: str, timeout: int = 10) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                          "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def resolve_final_url(url: str, timeout: int = 8) -> str:
    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.url or url
    except Exception:
        return url


def is_safe_low_risk_text(text: str) -> bool:
    if not text or any(bad in text for bad in BLACKLIST_TERMS):
        return False
    return any(good in text for good in POSITIVE_LOW_RISK_HINTS)


def fetch_bing_rss_candidates(query: str, max_items: int = 6) -> list[dict[str, str]]:
    url = f"https://www.bing.com/news/search?q={urllib.parse.quote(query)}&format=rss"
    out: list[dict[str, str]] = []
    try:
        xml_txt = http_get_text(url, timeout=10)
        root = ET.fromstring(xml_txt)
        for item in root.findall(".//item"):
            title = re.sub(r"\s+", " ", item.findtext("title", "")).strip()
            desc = re.sub(r"<[^>]+>", "", item.findtext("description", "")).strip()
            link = item.findtext("link", "").strip()
            pub_date = item.findtext("pubDate", "").strip()
            if not title or not link:
                continue
            combined = f"{title} {desc}"
            if not is_safe_low_risk_text(combined):
                continue
            # 过滤明显过老的年份
            if any(old_y in pub_date for old_y in ("2021", "2022", "2023", "2024")):
                continue
            out.append({"title": title, "desc": desc, "url": link, "pub_date": pub_date})
            if len(out) >= max_items:
                break
    except Exception as exc:
        print(f"[WARN] Bing RSS ({query}) failed: {exc}")
    return out


def fetch_eastmoney_article_candidates(keyword: str, max_items: int = 5) -> list[dict[str, str]]:
    param = json.dumps(
        {
            "uid": "",
            "keyword": keyword,
            "type": ["cmsArticleWebOld"],
            "client": "web",
            "clientType": "web",
            "clientVersion": "curr",
            "param": {
                "cmsArticleWebOld": {
                    "searchScope": "default",
                    "sort": "date",
                    "pageIndex": 1,
                    "pageSize": 8,
                }
            },
        },
        ensure_ascii=False,
    )
    url = f"https://search-api-web.eastmoney.com/search/jsonp?cb=jQuery&param={urllib.parse.quote(param)}"
    out: list[dict[str, str]] = []
    try:
        txt = http_get_text(url, timeout=10)
        m = re.search(r"jQuery\((.*)\)", txt, re.S)
        if not m:
            return out
        payload = json.loads(m.group(1))
        rows = payload.get("result", {}).get("cmsArticleWebOld") or []
        for row in rows:
            title = re.sub(r"<[^>]+>", "", str(row.get("title", ""))).strip()
            content = re.sub(r"<[^>]+>", "", str(row.get("content", ""))).strip()
            art_url = str(row.get("url", "")).strip()
            date_str = str(row.get("date", ""))[:10]
            if not title or not art_url:
                continue
            if "双十一" in title or "双11" in title:
                continue
            if not is_safe_low_risk_text(f"{title} {content}"):
                continue
            out.append({"title": title, "desc": content[:140], "url": art_url, "pub_date": date_str})
            if len(out) >= max_items:
                break
    except Exception as exc:
        print(f"[WARN] Eastmoney search ({keyword}) failed: {exc}")
    return out


def extract_key_sentence(md_text: str, fallback: str) -> str:
    nav_noise = (
        "免责声明", "版权所有", "ICP备", "下载客户端", "微信扫一扫",
        "资金流向", "主力排名", "板块资金", "龙虎榜", "限售解禁",
        "北交所申购", "大宗交易", "东方财富网", "股吧", "个股研报", "融资融券"
    )
    for raw in md_text.splitlines():
        clean = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", raw).strip(" -*#\t|>")
        clean = re.sub(r"\s+", " ", clean)
        if len(clean) < 26 or len(clean) > 150:
            continue
        if any(bad in clean for bad in nav_noise):
            continue
        # 正文句子通常含中文标点，且不会由大量空格分割导航词组成
        if clean.count(" ") > 5 or not any(p in clean for p in ("。", "，", "；")):
            continue
        if any(k in clean for k in ("%", "元", "立减", "红包", "年化", "天", "申购", "额度")):
            return clean
    return re.sub(r"\s+", " ", fallback).strip()[:120]


async def discover_wildcard_opportunities(
    crawler: Any,
    md_gen: Any,
    CrawlerRunConfig: Any,
    CacheMode: Any,
    data: dict[str, Any],
    now: datetime.datetime,
) -> dict[str, Any]:
    """每日早晚班次从全网 6 大探索方向随机抽取 3 个视角，抓取并提炼最新低风险可操作机会。"""
    seed_key = f"{now.strftime('%Y-%m-%d')}-{'PM' if now.hour >= 14 else 'AM'}"
    rng = random.Random(seed_key)

    angle_defs = [
        {
            "key": "ecny",
            "label": "数字人民币与满减红包",
            "rss_q": "数字人民币 红包 满减 银行 2026",
            "em_kw": "数字人民币 满减 立减金",
            "risk_tag": "R1 零本金/消费券",
            "capital_fit": "无需大额锁仓",
            "how_to": "打开银行 App「数字人民币」或微信/支付宝消费券活动页，核对所在城市与白名单钱包后领取满减。",
            "caution": "留意红包有效天数与使用门槛（如满50减10），消费后记得把省下的现金转入复利池。",
        },
        {
            "key": "broker_scan",
            "label": "券商新客与低佣实测动态",
            "rss_q": "券商 新客理财 年化 2026",
            "em_kw": "券商 新客理财 收益凭证",
            "risk_tag": "R1 券商收益凭证",
            "capital_fit": "1万至5万闲钱",
            "how_to": "开户前致电目标持牌券商官方热线核实当期利率、最低起购门槛与是否支持逆回购 1 折/免五。",
            "caution": "每人终身仅 3 个 A 股名额，千万别直接点默认链接裸开，确认书面条款再开户。",
        },
        {
            "key": "bank_aum",
            "label": "银行资产提升与立减金情报",
            "rss_q": "银行 资产提升 微信立减金 2026",
            "em_kw": "银行 立减金 资产提升",
            "risk_tag": "R1-R2 现金管理",
            "capital_fit": "1万至3万轮动",
            "how_to": "在手机银行搜「升金有礼 / 资产提升」，优先挑上月日均为 0 的卡片点报名后再转入现金管理产品。",
            "caution": "务必点「立即报名」再转钱，且不要误存成锁定至退休的个人养老金账户。",
        },
        {
            "key": "platform_promo",
            "label": "互联网攒钱与短锁红包",
            "rss_q": "京东小金库 OR 余利宝 OR 微众银行 红包 2026",
            "em_kw": "余额宝 零钱通 货币基金 收益",
            "risk_tag": "R1 货币基金",
            "capital_fit": "2千至1万活钱",
            "how_to": "在京东金融「小金库福利」、支付宝「攒钱节」、微众银行活动页查看定向短锁红包，解锁后即提走。",
            "caution": "仅参与标明 R1 货币基金且锁定期不超过 7 天的活动，到期前勿强行解冻。",
        },
        {
            "key": "cbond_zero",
            "label": "0本金可转债信用申购",
            "rss_q": "",
            "em_kw": "",
            "risk_tag": "0本金信用申购",
            "capital_fit": "中签才缴 ¥1,000",
            "how_to": "在券商 App「新债申购」点顶格申购（无需股票市值），中签再缴 1,000 元，上市首日卖出落袋。",
            "caution": "仅参与评级 AA 及以上新债；上市首日遇大盘极弱时仍有小幅破发可能。",
        },
        {
            "key": "cash_spread",
            "label": "同业存单与短债息差扫描",
            "rss_q": "",
            "em_kw": "",
            "risk_tag": "R1-R2 固收底仓",
            "capital_fit": "1万至3万稳健底仓",
            "how_to": "对比实时货币基金与同业存单/短债年化差，将长期不动的余额宝底仓换成低费率 R1/R2 品种。",
            "caution": "同业存单（如 014427）通常有 7 天最短持有期且净值会微幅波动，留足日常零花钱。",
        },
    ]

    chosen_angles = rng.sample(angle_defs, k=3)
    explored_labels = [a["label"] for a in chosen_angles]
    discovered: list[dict[str, Any]] = []
    web_crawled = 0

    for idx, ang in enumerate(chosen_angles):
        if ang["key"] == "cbond_zero":
            cbonds = data.get("convertible_bonds") or []
            good_cb = [
                c for c in cbonds
                if str(c.get("rating", "")).startswith("AA")
            ]
            pick = good_cb[0] if good_cb else (cbonds[0] if cbonds else None)
            if pick:
                discovered.append({
                    "id": f"disc-{seed_key}-{idx}",
                    "angle": ang["label"],
                    "title": f"可转债 0 本金申购追踪：{pick.get('name')} ({pick.get('code')})",
                    "risk_tag": ang["risk_tag"],
                    "capital_fit": ang["capital_fit"],
                    "benefit_hint": f"评级 {pick.get('rating', '-')} · 申购 {pick.get('subscribe_date', '待定')}",
                    "action_summary": f"近期新债「{pick.get('name')}」（信用评级 {pick.get('rating', '-')}，发行规模 {pick.get('scale_yi') or '-'} 亿）可关注申购窗口，无需买股票即可 0 本金盲盒申购。",
                    "how_to": ang["how_to"],
                    "caution": ang["caution"],
                    "source_name": "东方财富可转债实时数据中心",
                    "source_url": "https://data.eastmoney.com/kzz/",
                })
            continue

        if ang["key"] == "cash_spread":
            funds = data.get("funds") or []
            yeb = next((f for f in funds if f.get("code") == "000198"), None)
            yeb_rate = float(yeb.get("ref_annual") or 0.8) if yeb else 0.8
            best_bond = max(
                [f for f in funds if f.get("kind") == "bond" and f.get("ref_annual")],
                key=lambda x: float(x.get("ref_annual") or 0),
                default=None,
            )
            if best_bond:
                diff = round(float(best_bond["ref_annual"]) - yeb_rate, 2)
                discovered.append({
                    "id": f"disc-{seed_key}-{idx}",
                    "angle": ang["label"],
                    "title": f"低风险息差发现：{best_bond['name']} ({best_bond['code']})",
                    "risk_tag": ang["risk_tag"],
                    "capital_fit": ang["capital_fit"],
                    "benefit_hint": f"近1年约 {best_bond['ref_annual']}%（比余额宝高 +{max(0, diff)}%）",
                    "action_summary": f"实时监测显示「{best_bond['name']}」近 1 年参考收益 {best_bond['ref_annual']}%，每万元年息约 ¥{best_bond['est_year_per_10k']}，明显高于余额宝（{yeb_rate}%）。",
                    "how_to": ang["how_to"],
                    "caution": ang["caution"],
                    "source_name": "东方财富基金实时净值库",
                    "source_url": f"https://fund.eastmoney.com/{best_bond['code']}.html",
                })
            continue

        # 网络搜索角度：混合 Eastmoney Search + Bing News RSS
        cands: list[dict[str, str]] = []
        if ang["em_kw"]:
            cands.extend(fetch_eastmoney_article_candidates(ang["em_kw"], max_items=3))
        if ang["rss_q"]:
            cands.extend(fetch_bing_rss_candidates(ang["rss_q"], max_items=4))

        # 若随机到券商视角，额外顺手检查 zanqian.ihaosuan.com 最新榜
        if ang["key"] == "broker_scan":
            cands.append({
                "title": "2026 主流券商新客理财与低佣实时对比汇总",
                "desc": "中金财富/华泰/银河/国泰海通等新客收益凭证及 2 万元低门槛免五券商清单（请务必向官方热线二次核实）。",
                "url": "https://zanqian.ihaosuan.com/archives/3063.html",
                "pub_date": now.strftime("%Y-%m-%d"),
            })

        if cands:
            pick = cands[rng.randrange(min(len(cands), 3))]
            target_url = pick["url"]
            if "bing.com/news/apiclick" in target_url:
                target_url = resolve_final_url(target_url)

            summary_text = pick["desc"] or pick["title"]
            # 用 Crawl4AI 真浏览器最多精读 2 篇外部文章提炼核心数字句
            if web_crawled < 2 and target_url.startswith("http") and "bing.com" not in target_url:
                try:
                    web_crawled += 1
                    res = await crawler.arun(
                        url=target_url,
                        config=CrawlerRunConfig(
                            cache_mode=CacheMode.BYPASS,
                            markdown_generator=md_gen,
                            page_timeout=15000,
                            verbose=False,
                        ),
                    )
                    if res and res.success and res.markdown:
                        md_txt = getattr(res.markdown, "fit_markdown", None) or getattr(res.markdown, "raw_markdown", "") or ""
                        extracted = extract_key_sentence(md_txt, summary_text)
                        if extracted:
                            summary_text = extracted
                except Exception as exc:
                    print(f"[WARN] Discovery crawl fallback for {target_url}: {exc}")

            host = urllib.parse.urlparse(target_url).netloc or "公开资讯"
            discovered.append({
                "id": f"disc-{seed_key}-{idx}",
                "angle": ang["label"],
                "title": pick["title"][:46] + ("…" if len(pick["title"]) > 46 else ""),
                "risk_tag": ang["risk_tag"],
                "capital_fit": ang["capital_fit"],
                "benefit_hint": f"核实日期 {pick.get('pub_date') or now.strftime('%Y-%m-%d')}",
                "action_summary": summary_text,
                "how_to": ang["how_to"],
                "caution": ang["caution"],
                "source_name": host,
                "source_url": target_url,
            })

    # 若外部波动导致少于 2 条，补充一个实时货基+逆回购实测对比保底，保证始终饱满
    if len(discovered) < 2:
        repos = (data.get("reverse_repos") or {}).get("items") or []
        r001 = next((x for x in repos if x.get("code") == "131810"), None)
        if r001:
            discovered.append({
                "id": f"disc-{seed_key}-repo",
                "angle": "交易所闲钱利率雷达",
                "title": f"深市国债逆回购 R-001 实测报价 {r001.get('rate')}%",
                "risk_tag": "R1 交易所国债质押",
                "capital_fit": "1,000元整数倍",
                "benefit_hint": f"每万净赚约 ¥{r001.get('net_per_10k')}",
                "action_summary": f"131810 当前参考年化 {r001.get('rate')}%（计 {r001.get('occupy_days')} 天息），适合作为新客理财到期后的无缝现金过渡工具。",
                "how_to": "交易日 15:00 前在券商 App 点「卖出 131810」，次日早间本息自动回到资金账户。",
                "caution": "尽量争取逆回购 1 折券商手续费，且 14:45 后利率常会跳水。",
                "source_name": "东方财富实时行情",
                "source_url": "https://quote.eastmoney.com/sz131810.html",
            })

    return {
        "updated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "shift_label": "晚班全网奇遇" if now.hour >= 14 else "早班全网奇遇",
        "explored_angles": explored_labels,
        "items": discovered,
    }


async def enrich_with_crawl4ai(data: dict[str, Any]) -> dict[str, Any]:
    import crawl4ai  # type: ignore
    from crawl4ai import AsyncWebCrawler, BrowserConfig, CacheMode, CrawlerRunConfig  # type: ignore
    try:
        from crawl4ai.content_filter_strategy import PruningContentFilterLXML as ContentFilterCls  # type: ignore
    except ImportError:
        from crawl4ai.content_filter_strategy import PruningContentFilter as ContentFilterCls  # type: ignore
    from crawl4ai.markdown_generation_strategy import DefaultMarkdownGenerator  # type: ignore

    now = datetime.datetime.now(BJ_TZ)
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
                await asyncio.sleep(0.4)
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

        # 3. 每日全网随机低风险机会发掘引擎
        try:
            discovery_feed = await discover_wildcard_opportunities(
                crawler, md_gen, CrawlerRunConfig, CacheMode, data, now
            )
            data["discovery_feed"] = discovery_feed
            sources_checked += len(discovery_feed.get("items") or [])
            print(f"[Crawl4AI] 全网随机奇遇探索方向 {discovery_feed['explored_angles']} -> 收录 {len(discovery_feed['items'])} 条")
        except Exception as exc:
            print(f"[WARN] 全网随机奇遇引擎降级: {exc}")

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
        "updated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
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
    print(f"[OK] Crawl4AI 补强与全网随机发掘已写入 {APP_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
