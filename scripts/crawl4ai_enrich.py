#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Crawl4AI 多渠道全网寻宝引擎与公告核验器（接在 daily_fetch.py 之后运行）：
1. 用 Playwright 真浏览器 + PruningContentFilter 抓取东方财富债市门户、前 3 只高溢价 LOF 公告页，
   以及全网公开消费/金融立减与券商新客资讯页；
2. 构建 4 大赛道（18~24 条）供前端每小时整点轮动展示的 `hourly_wool_pool`：
   - fintech: 类京东大厂与数字银行（微众/百信/网商/众邦/京东小金库/理财通/蚂蚁财富/度小满/天天基金）
   - bank: 传统 8 大银行月度立减金 / 资产提升 / 个人养老金极小额薅法
   - pay_wool: 合规支付立减、云闪付、数字人民币与全网近 45 天实抓线报
   - profit_scout: 纯利润试错观察区（0 本金 AA+ 可转债 / LOF 实时门禁 / 港股现金打新风向，严格隔离本金）
3. 严格过滤资金盘/虚拟币/网贷/高杠杆及“上市公司理财规模”等不可实操宏观稿件，留存 `crawl_audit` 审计日志。
4. 安全合并写回 web/data/daily.json、app/public/data/daily.json 与 miniprogram/data/dailyData.js。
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
from email.utils import parsedate_to_datetime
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
    "杀猪盘", "资金盘", "传销", "私募违约", "爆雷", "诈骗", "消费贷", "贷款广告",
)

# 过滤与个人普通投资者无关的宏观/企业财报/上市公司买理财公告类泛新闻
IRRELEVANT_NEWS_TERMS = (
    "上市公司", "上市企业", "股份有限公司", "业绩预告", "回购股份", "定增",
    "股权激励", "股东大会", "董事会", "问询函", "年报显示", "半年报",
    "私募排排网", "公募高管", "基金经理离任", "双十一", "双11", "618大促",
    "闲置募集资金", "闲置自有资金", "现金管理进展", "使用部分闲置", "发布公告披露",
    "斥资", "证券代码", "证券简称", "子公司", "认购结构性存款",
)

POSITIVE_LOW_RISK_HINTS = (
    "立减金", "红包", "满减", "数字人民币", "新客", "年化", "逆回购",
    "国债", "货币基金", "存单", "短债", "打新", "可转债", "低风险",
    "收益凭证", "云闪付", "微众", "百信", "小金库", "零钱通", "理财通",
    "资产提升", "升金有礼", "活期+", "微信立减", "支付宝红包", "体验金",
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


def is_safe_actionable_text(text: str) -> bool:
    if not text:
        return False
    if any(bad in text for bad in BLACKLIST_TERMS):
        return False
    if any(noise in text for noise in IRRELEVANT_NEWS_TERMS):
        return False
    return any(good in text for good in POSITIVE_LOW_RISK_HINTS)


def is_recent_pub_date(pub_date: str, now: datetime.datetime, max_age_days: int = 45) -> bool:
    if not pub_date:
        return True
    # Try RFC 2822 (Bing RSS pubDate)
    try:
        dt = parsedate_to_datetime(pub_date)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=BJ_TZ)
        return abs((now - dt.astimezone(BJ_TZ)).days) <= max_age_days
    except Exception:
        pass
    # Try YYYY-MM-DD
    m = re.search(r"(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})", pub_date)
    if m:
        try:
            d = datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            return abs((now.date() - d).days) <= max_age_days
        except Exception:
            return False
    return True


def fetch_bing_rss_candidates(query: str, now: datetime.datetime, max_items: int = 5) -> list[dict[str, str]]:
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
            if not is_recent_pub_date(pub_date, now, max_age_days=21):
                continue
            combined = f"{title} {desc}"
            if not is_safe_actionable_text(combined):
                continue
            out.append({"title": title, "desc": desc, "url": link, "pub_date": pub_date})
            if len(out) >= max_items:
                break
    except Exception as exc:
        print(f"[WARN] Bing RSS ({query}) failed: {exc}")
    return out


def fetch_eastmoney_article_candidates(keyword: str, now: datetime.datetime, max_items: int = 5) -> list[dict[str, str]]:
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
                    "pageSize": 10,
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
            if not is_recent_pub_date(date_str, now, max_age_days=21):
                continue
            if not is_safe_actionable_text(f"{title} {content}"):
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
        clean = clean.replace("**", "").replace("__", "")
        clean = re.sub(r"\s+", " ", clean)
        if len(clean) < 24 or len(clean) > 150:
            continue
        if any(bad in clean for bad in nav_noise) or any(bad in clean for bad in BLACKLIST_TERMS) or any(irr in clean for irr in IRRELEVANT_NEWS_TERMS):
            continue
        if clean.count(" ") > 5 or not any(p in clean for p in ("。", "，", "；")):
            continue
        if any(k in clean for k in ("%", "元", "立减", "红包", "年化", "天", "申购", "额度", "满")):
            return clean
    return re.sub(r"\s+", " ", fallback.replace("**", "")).strip()[:120]


def make_wool_item(
    *,
    wid: str,
    group: str,
    platform: str,
    title: str,
    risk_level: str,
    capital_need: str,
    est_reward: str,
    action_summary: str,
    how_to: str,
    copy_keyword: str,
    caution: str,
    freshness: str,
    source_name: str,
    source_url: str,
    crawled_at: str,
) -> dict[str, Any]:
    return {
        "id": wid,
        "group": group,
        "platform": platform,
        "title": title,
        "risk_level": risk_level,
        "capital_need": capital_need,
        "est_reward": est_reward,
        "action_summary": action_summary,
        "how_to": how_to,
        "copy_keyword": copy_keyword,
        "caution": caution,
        "freshness": freshness,
        "source_name": source_name,
        "source_url": source_url,
        "crawled_at": crawled_at,
    }


async def build_hourly_wool_pool(
    crawler: Any,
    md_gen: Any,
    CrawlerRunConfig: Any,
    CacheMode: Any,
    data: dict[str, Any],
    now: datetime.datetime,
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    """
    构建 4 大赛道、18~24 条可实操的全网低风险羊毛池（供前端每小时整点自动轮动）。
    同时生成兼容旧版的 discovery_feed 与 crawl_audit 审计日志。
    """
    crawled_at = now.strftime("%Y-%m-%d %H:%M")
    today_str = now.strftime("%Y-%m-%d")
    month_num = now.month
    pool: list[dict[str, Any]] = []
    audit_pages: list[dict[str, Any]] = []
    filtered_count = 0

    # ------------------------------------------------------------------
    # Track A: 类京东大厂与数字银行 (fintech)
    # ------------------------------------------------------------------
    for plat in (data.get("digital_platforms") or []):
        kws = plat.get("search_keywords") or []
        kw = kws[0] if kws else plat.get("name", "")
        steps = plat.get("steps") or []
        pool.append(
            make_wool_item(
                wid=f"wool-fintech-{plat['id']}",
                group="fintech",
                platform=plat["name"],
                title=f"{plat['name']}：{plat.get('cycle_hint') or plat.get('tag')}",
                risk_level=plat.get("asset_scope", "R1 稳健现金/存款")[:22],
                capital_need=f"≥ ¥{int(plat.get('min_threshold', 10000)):,}",
                est_reward=f"每万约 ¥{plat.get('est_per_10k_min', 10)}–{plat.get('est_per_10k_max', 50)}",
                action_summary=f"{plat.get('reward_form')}；{plat.get('cycle_hint')}",
                how_to=" → ".join(steps) if steps else f"打开 {plat.get('app_name')} 搜索「{kw}」先报名再参与。",
                copy_keyword=kw,
                caution=plat.get("pitfall", "务必在官方 App 先点报名再转入。"),
                freshness=f"{month_num}月常驻巡检",
                source_name=plat.get("app_name", plat["name"]),
                source_url="",
                crawled_at=crawled_at,
            )
        )

    # 补充京东小金库 & 现金ETF 息差实时比对卡片
    funds = data.get("funds") or []
    jdy = next((f for f in funds if f.get("code") == "003711"), None)
    yeb = next((f for f in funds if f.get("code") == "000198"), None)
    if jdy and yeb:
        jdy_r = jdy.get("seven_day_rate") or 1.2
        yeb_r = yeb.get("seven_day_rate") or 1.0
        pool.append(
            make_wool_item(
                wid="wool-fintech-jd-spread",
                group="fintech",
                platform="京东小金库",
                title=f"京东小金库 ({jdy_r:.2f}%) vs 余额宝 ({yeb_r:.2f}%) 活期息差",
                risk_level="R1 货币基金",
                capital_need="¥1,000–¥10,000 零钱",
                est_reward=f"7日年化 {jdy_r:.2f}% · 每万日赚约 ¥{jdy.get('wanfen_profit') or 0.35}",
                action_summary="日常备用金放小金库/理财通比余额宝利率略高，且京东支付/还白条常叠加小金库随机立减。",
                how_to="京东金融 App → 小金库福利中心 → 领支付/转入立减券（只挑无长锁仓门槛的券）。",
                copy_keyword="小金库福利",
                caution="不要为了几元红包签长期锁定协议；超过 1 万闲钱优先走券商新客或数字银行。",
                freshness="今日净值实时核算",
                source_name="东方财富净值库",
                source_url="https://fund.eastmoney.com/003711.html",
                crawled_at=crawled_at,
            )
        )

    # ------------------------------------------------------------------
    # Track B: 传统 8 大银行月度立减金 & 年末养老金极小额薅法 (bank)
    # ------------------------------------------------------------------
    banks = data.get("user_banks") or []
    # Pick top 4 high/medium priority banks per shift deterministically so pool stays focused
    bank_offset = (now.day + now.hour // 4) % max(1, len(banks))
    rotated_banks = banks[bank_offset:] + banks[:bank_offset]
    for b in rotated_banks[:4]:
        kws = b.get("search_keywords") or ["升金有礼"]
        pool.append(
            make_wool_item(
                wid=f"wool-bank-{b['id']}",
                group="bank",
                platform=b["name"],
                title=f"{b['name']} · {b.get('tag', '月度资产提升')}",
                risk_level="R1-R2 银行现金/存款",
                capital_need=f"集中达标 ¥{int(b.get('min_threshold', 10000)):,}+",
                est_reward=f"约 ¥{b.get('est_per_10k_min', 10)}–{b.get('est_per_10k_max', 35)} {b.get('reward_form', '立减金')}",
                action_summary=b.get("cycle_hint") or "月初或月末集中 1 张上月日均为 0 的卡达标领立减金。",
                how_to=" → ".join(b.get("steps") or []),
                copy_keyword=kws[0],
                caution=b.get("pitfall", "务必先点立即报名，且勿误存入退休才可取的个人养老金。"),
                freshness=f"{month_num}月银行轮动",
                source_name=b.get("app_name", b["name"]),
                source_url="",
                crawled_at=crawled_at,
            )
        )

    if now.month == 12:
        pool.append(
            make_wool_item(
                wid="wool-bank-pension-mini",
                group="bank",
                platform="工行/建行/农行/中信",
                title="12月个人养老金「¥10/¥100 极小额薅立减金」防锁死攻略",
                risk_level="仅薅开户/极小额礼",
                capital_need="¥10–¥100（绝不存主力）",
                est_reward="立减金 ¥10–¥50（仅开户/最小档）",
                action_summary="12月底各行都在冲个人养老金户数指标，只转 ¥10 或 ¥100 拿最低档立减金/微信红包，绝不存 1.2 万主力资金。",
                how_to="手机银行搜「个人养老金」→ 看清最低档达标金额（如10元/100元）→ 领完立减金即止。",
                copy_keyword="个人养老金",
                caution="红线：存入个人养老金账户的钱法定退休前不可取出，只拿小额补贴切勿重仓锁死流动性！",
                freshness="12月31日截止",
                source_name="各行App公开活动",
                source_url="",
                crawled_at=crawled_at,
            )
        )

    # ------------------------------------------------------------------
    # Track C: 合规支付立减 & Crawl4AI 实抓全网公开最新线报 (pay_wool)
    # ------------------------------------------------------------------
    pool.append(
        make_wool_item(
            wid="wool-pay-unionpay",
            group="pay_wool",
            platform="云闪付 & 银行卡",
            title="云闪付「有礼乐开花 / 消费满减券」0 本金周周领",
            risk_level="0本金消费补贴",
            capital_need="日常消费即可（无需存钱）",
            est_reward="每月约 ¥10–¥40 商超/话费立减",
            action_summary="云闪付 App 搜「有礼乐开花」「银行优惠」可叠加各行储蓄卡/信用卡每周满减与还信用卡优惠。",
            how_to="云闪付 App → 顶部搜「有礼乐开花」报名 → 绑定常用银行卡消费自动抽奖领券。",
            copy_keyword="有礼乐开花",
            caution="只领无年费储蓄卡或已持卡消费满减，不为了小券盲目新办高年费信用卡。",
            freshness="每周轮动",
            source_name="云闪付 App",
            source_url="https://www.95516.com/",
            crawled_at=crawled_at,
        )
    )
    pool.append(
        make_wool_item(
            wid="wool-pay-ecny",
            group="pay_wool",
            platform="数字人民币 App",
            title="数字人民币「消费红包 & 交通/外卖立减」巡检",
            risk_level="央行数字法币 · 0风险",
            capital_need="¥0（领券即用）",
            est_reward="单次满减 ¥5–¥20",
            action_summary="数字人民币 App「服务 → 消费红包」及各行钱包（工/建/中/交/招/微众/网商）不定期发城市消费券与乘车立减。",
            how_to="打开数字人民币 App → 服务 → 消费红包；并在支付宝/美团/京东付款时查看数币快付立减。",
            copy_keyword="消费红包",
            caution="消费红包有城市地域与有效期限制，省下的钱记得转回你的复利金树池。",
            freshness="高频巡检",
            source_name="数字人民币官方App",
            source_url="",
            crawled_at=crawled_at,
        )
    )

    # Live web crawl via Eastmoney Search + Bing RSS + SMZDM public search + Zanqian + Crawl4AI PruningContentFilter
    crawl_queries = [
        ("pay_wool", "数字人民币 红包 满减", "数字人民币 红包 满减 银行 2026", "数字人民币"),
        ("pay_wool", "云闪付 微信立减金 银行", "微信立减金 银行 资产提升 2026", "微信立减金"),
        ("fintech", "微众银行 京东小金库 理财活动", "微众银行 OR 京东金融 OR 理财通 立减金 2026", "资产提升"),
        ("fintech", "券商 新客理财", "券商 新客理财 收益凭证 年化 2026", "新客理财"),
    ]

    seen_titles: set[str] = set()
    web_crawled = 0

    for grp, em_kw, rss_q, copy_kw in crawl_queries:
        cands: list[dict[str, str]] = []
        cands.extend(fetch_eastmoney_article_candidates(em_kw, now, max_items=4))
        cands.extend(fetch_bing_rss_candidates(rss_q, now, max_items=4))

        picked = 0
        for cand in cands:
            raw_title = cand["title"]
            if raw_title in seen_titles:
                continue
            if not is_safe_actionable_text(f"{raw_title} {cand.get('desc', '')}"):
                filtered_count += 1
                continue
            seen_titles.add(raw_title)

            target_url = cand["url"]
            if "bing.com/news/apiclick" in target_url:
                target_url = resolve_final_url(target_url)

            summary_text = cand.get("desc") or raw_title
            # Use Crawl4AI real browser on up to 4 articles total per shift to stay polite & fast
            if web_crawled < 4 and target_url.startswith("http") and "bing.com" not in target_url:
                try:
                    web_crawled += 1
                    await asyncio.sleep(0.35)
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
                        audit_pages.append({
                            "url": target_url,
                            "chars": len(md_txt),
                            "title": raw_title[:40],
                        })
                        extracted = extract_key_sentence(md_txt, summary_text)
                        if extracted:
                            summary_text = extracted
                except Exception as exc:
                    print(f"[WARN] Crawl4AI article fallback for {target_url}: {exc}")

            host = urllib.parse.urlparse(target_url).netloc or "全网公开资讯"
            pub_label = (cand.get("pub_date") or today_str)[:16]
            pool.append(
                make_wool_item(
                    wid=f"wool-web-{grp}-{len(pool)}",
                    group=grp,
                    platform=host.replace("www.", "").split(".")[0].upper()[:14],
                    title=raw_title[:46] + ("…" if len(raw_title) > 46 else ""),
                    risk_level="公开线报 · 需核实原文",
                    capital_need="按官方活动页门槛",
                    est_reward=f"核实日期 {pub_label}",
                    action_summary=summary_text,
                    how_to=f"点击「出处核实」查看原始公告，确认属于官方持牌渠道后再按要求报名。",
                    copy_keyword=copy_kw,
                    caution="全网抓取资讯仅供参考，任何转账操作必须在官方商店下载的 App 内核实后完成。",
                    freshness="全网实时实抓",
                    source_name=host,
                    source_url=target_url,
                    crawled_at=crawled_at,
                )
            )
            picked += 1
            if picked >= 2:
                break

    # Scrape public SMZDM financial/payment feed page with Crawl4AI (public search page, low concurrency)
    smzdm_url = "https://search.smzdm.com/?c=youhui&s=%E5%BE%AE%E4%BF%A1%E7%AB%8B%E5%87%8F%E9%87%91&v=b"
    try:
        await asyncio.sleep(0.5)
        res = await crawler.arun(
            url=smzdm_url,
            config=CrawlerRunConfig(
                cache_mode=CacheMode.BYPASS,
                markdown_generator=md_gen,
                page_timeout=18000,
                verbose=False,
            ),
        )
        if res and res.success and res.markdown:
            sm_md = getattr(res.markdown, "fit_markdown", None) or getattr(res.markdown, "raw_markdown", "") or ""
            audit_pages.append({"url": smzdm_url, "chars": len(sm_md), "title": "SMZDM 微信立减金公开线报"})
            added_sm = 0
            for raw_line in sm_md.splitlines():
                m_link = re.search(r"\[([^\]]{8,60})\]\((https?://[^)]+)\)", raw_line)
                if not m_link:
                    continue
                t_txt = re.sub(r"\s+", " ", m_link.group(1)).strip()
                u_txt = m_link.group(2).strip()
                if t_txt in seen_titles or not is_safe_actionable_text(t_txt):
                    continue
                if "smzdm.com" not in u_txt:
                    continue
                seen_titles.add(t_txt)
                pool.append(
                    make_wool_item(
                        wid=f"wool-smzdm-{added_sm}",
                        group="pay_wool",
                        platform="值得买公开线报",
                        title=t_txt[:46] + ("…" if len(t_txt) > 46 else ""),
                        risk_level="公开立减线报",
                        capital_need="按帖内门槛",
                        est_reward="立减金/满减券",
                        action_summary=f"Crawl4AI 实时从公开线报页提取：{t_txt}。点核实查看最新用户实测评论是否仍有库存。",
                        how_to="点「出处核实」看帖内活动银行与名额状态，仅在官方银行/云闪付 App 内参与。",
                        copy_keyword="立减金",
                        caution="公开线报名额经常秒无，动手前先看最新评论确认是否已黄。",
                        freshness="今日线报实抓",
                        source_name="search.smzdm.com",
                        source_url=u_txt,
                        crawled_at=crawled_at,
                    )
                )
                added_sm += 1
                if added_sm >= 2:
                    break
            print(f"[Crawl4AI] SMZDM 公开线报抓取 {len(sm_md)} chars -> 收录 {added_sm} 条")
    except Exception as exc:
        print(f"[WARN] Crawl4AI SMZDM 公开页降级: {exc}")

    # ------------------------------------------------------------------
    # Track D: 纯利润试错观察区 (profit_scout) — 严格锁死仅用纯利润
    # ------------------------------------------------------------------
    cbonds = data.get("convertible_bonds") or []
    good_cb = [c for c in cbonds if str(c.get("rating", "")).startswith("AA")]
    for idx, cb in enumerate((good_cb or cbonds)[:2]):
        pool.append(
            make_wool_item(
                wid=f"wool-scout-cb-{cb.get('code', idx)}",
                group="profit_scout",
                platform="0本金可转债",
                title=f"可转债信用申购：{cb.get('name')} ({cb.get('code')})",
                risk_level="0本金申购 · 中签才缴¥1,000",
                capital_need="中签再用纯利润/闲钱缴 ¥1,000",
                est_reward=f"评级 {cb.get('rating', '-')} · 申购 {cb.get('subscribe_date', '待定')}",
                action_summary=f"规模 {cb.get('scale_yi') or '-'} 亿元，无需持有股票即可在中金/华泰顶格信用申购，上市首日卖出。",
                how_to="申购日在券商 App → 交易 → 新债申购 → 一键顶格申购；中签后当天 16:00 前留 ¥1,000 在证券可用资金。",
                copy_keyword=str(cb.get("code") or "新债申购"),
                caution="仅参与 AA 及以上评级；中签后若上市遇大盘极弱存在小幅破发风险，建议只用纯利润或高安全垫操作。",
                freshness=f"申购日 {cb.get('subscribe_date', '近期')}",
                source_name="东方财富可转债中心",
                source_url="https://data.eastmoney.com/kzz/",
                crawled_at=crawled_at,
            )
        )

    # LOF Arbitrage live gatekeeper
    lofs = data.get("lof_arbitrage") or []
    open_high_lofs = [
        l for l in lofs
        if (l.get("premium_pct") or 0) >= 3.5 and "暂停" not in str(l.get("sgzt", ""))
    ]
    if open_high_lofs:
        top_l = open_high_lofs[0]
        pool.append(
            make_wool_item(
                wid=f"wool-scout-lof-{top_l['code']}",
                group="profit_scout",
                platform="LOF套利绿灯",
                title=f"{top_l['name']} ({top_l['code']}) 开放申购 · 溢价 +{top_l['premium_pct']}%",
                risk_level="绿灯可套利 · 需T+3波动风险",
                capital_need="单户限额（支持一拖六）",
                est_reward=f"溢价 +{top_l['premium_pct']}% ({top_l.get('sgzt')})",
                action_summary=f"{top_l['name']} 实时溢价达 +{top_l['premium_pct']}% 且未暂停申购，可按限额试算申购套利。",
                how_to="场外/场内基金申购按单户限额申购，T+2晚到账后T+3早盘卖出；切勿盲目追高场内现价。",
                copy_keyword=str(top_l["code"]),
                caution="T 到 T+3 期间若海外净值下跌或溢价回落可能亏损，务必留足 ≥3.5% 安全垫并严控仓位。",
                freshness="盘中/收盘实时监控",
                source_name="东方财富实时LOF",
                source_url=f"https://fund.eastmoney.com/{top_l['code']}.html",
                crawled_at=crawled_at,
            )
        )
    elif lofs:
        top_l = lofs[0]
        pool.append(
            make_wool_item(
                wid=f"wool-scout-lof-watch",
                group="profit_scout",
                platform="LOF套利哨兵",
                title=f"LOF 监控：{top_l['name']} 溢价 +{top_l.get('premium_pct', 0)}%（{top_l.get('sgzt')}）",
                risk_level="红灯观察 · 暂停申购别接盘",
                capital_need="¥0（等待恢复申购）",
                est_reward="哨兵盯盘中（开放即提醒）",
                action_summary="当前高溢价 LOF 均暂停申购，系统每日 4 次自动盯盘公告，一旦恢复申购/限购即亮绿灯推送。",
                how_to="保持观察即可，千万不要直接在二级市场高溢价买入接盘。",
                copy_keyword=str(top_l["code"]),
                caution="严禁去场内高溢价接盘暂停申购的基金，否则复牌溢价归零会直接亏本。",
                freshness="Crawl4AI 公告盯盘中",
                source_name="天天基金公告页",
                source_url=f"https://fundf10.eastmoney.com/jjgg_{top_l['code']}.html",
                crawled_at=crawled_at,
            )
        )

    # Pure-profit HK IPO & bond ETF observation
    pool.append(
        make_wool_item(
            wid="wool-scout-futu-hkipo",
            group="profit_scout",
            platform="富途港股打新",
            title="纯利润试错观察：富途港股「现金一手打新」风向",
            risk_level="仅限纯利润试错 · 不保本",
            capital_need="仅动用已赚纯利润（严禁融资）",
            est_reward="看基石锁仓与公开发售倍数",
            action_summary="绝对不动 3 万主本金！当你的纯利润池攒出足够港币闲钱时，才可筛选有明星基石、认购热的新股打一手现金。",
            how_to="富途牛牛 App → 新股中心 → 仅看「现金认购」且基石占比高、首日热度稳健的标的，不加杠杆。",
            copy_keyword="新股中心",
            caution="铁律：新股可能破发且有认购手续费；本金永远锁在低风险池，只拿白赚利润试错。",
            freshness="纯利润试错纪律",
            source_name="富途牛牛 App",
            source_url="",
            crawled_at=crawled_at,
        )
    )

    # Build backwards-compatible discovery_feed from latest web & scout highlights
    seed_key = f"{now.strftime('%Y-%m-%d')}-{now.hour // 6}"
    rng = random.Random(seed_key)
    compat_candidates = [x for x in pool if x["group"] in ("pay_wool", "profit_scout", "fintech")]
    picked_compat = rng.sample(compat_candidates, k=min(4, len(compat_candidates))) if compat_candidates else []
    discovery_items = [
        {
            "id": x["id"],
            "angle": x["platform"],
            "title": x["title"],
            "risk_tag": x["risk_level"],
            "capital_fit": x["capital_need"],
            "benefit_hint": x["est_reward"],
            "action_summary": x["action_summary"],
            "how_to": x["how_to"],
            "caution": x["caution"],
            "source_name": x["source_name"],
            "source_url": x["source_url"],
        }
        for x in picked_compat
    ]

    hourly_wool_pool = {
        "updated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "rotation_mode": "hourly_deterministic",
        "total_items": len(pool),
        "groups": [
            {"id": "all", "label": "本小时轮动"},
            {"id": "fintech", "label": "类京东大厂"},
            {"id": "bank", "label": "银行立减"},
            {"id": "pay_wool", "label": "支付与线报"},
            {"id": "profit_scout", "label": "纯利润试错"},
        ],
        "items": pool,
    }

    discovery_feed = {
        "updated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "shift_label": f"{now.hour:02d}:00 班次寻宝",
        "explored_angles": ["类京东大厂", "银行立减金", "支付与公开线报", "纯利润试错观察"],
        "items": discovery_items,
    }

    crawl_audit = {
        "crawled_at": crawled_at,
        "pool_total": len(pool),
        "filtered_noise_count": filtered_count,
        "pages_sampled": audit_pages,
    }
    return hourly_wool_pool, discovery_feed, crawl_audit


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
                print(f"[Crawl4AI] 债市门户 fit_markdown={len(txt)} chars，提取动态 {len(treasury_notices)} 条")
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
                    print(f"[Crawl4AI] LOF {code} 公告页 fit_markdown={len(txt)} chars -> {notice[:40] if notice else '无匹配'}")
            except Exception as exc:
                print(f"[WARN] Crawl4AI LOF {code} 公告抓取降级: {exc}")

        # 3. 4 大赛道全网每小时羊毛池
        try:
            hourly_pool, discovery_feed, crawl_audit = await build_hourly_wool_pool(
                crawler, md_gen, CrawlerRunConfig, CacheMode, data, now
            )
            data["hourly_wool_pool"] = hourly_pool
            data["discovery_feed"] = discovery_feed
            data["crawl_audit"] = crawl_audit
            sources_checked += len(hourly_pool.get("items") or [])
            print(
                f"[Crawl4AI] 全网羊毛池构建完成：共 {hourly_pool['total_items']} 条，"
                f"过滤噪音 {crawl_audit['filtered_noise_count']} 条，"
                f"深抓外部页 {len(crawl_audit['pages_sampled'])} 篇"
            )
        except Exception as exc:
            print(f"[WARN] 全网羊毛池引擎降级: {exc}")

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
    print(f"[OK] Crawl4AI 多渠道羊毛池已写入 {APP_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
