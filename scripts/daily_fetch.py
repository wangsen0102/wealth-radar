#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
拾金晨报 · 每日 08:00 自动轮询与 AI 提炼引擎
功能：
1. 实时拉取深市/沪市国债逆回购行情，并结合中国交易日历精准计算占款天数与每万元净收益
2. 实时拉取主流货币基金（含用户持仓 003711 宏利京元宝A）、同业存单指数、短债基金真实收益
3. 实时拉取最新可转债发行/上市日历
4. 若配置了 GEMINI_API_KEY（Google AI Pro 免费额度），自动启用 Google Search Grounding
   联网检索全网银行（聚焦用户8行卡）、券商新客、互联网短锁红包、X/YouTube/公众号公开攻略，
   并自动按「10,000元基数」结构化提炼收益、折合年化与三步实操方法
5. 输出 web/data/daily.json 供静态网页与邮件引擎消费
"""

from __future__ import annotations

import datetime
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DATA_DIR = ROOT_DIR / "web" / "data"
OUTPUT_JSON = WEB_DATA_DIR / "daily.json"
APP_PUBLIC_DATA_DIR = ROOT_DIR / "app" / "public" / "data"
APP_OUTPUT_JSON = APP_PUBLIC_DATA_DIR / "daily.json"
MP_DATA_DIR = ROOT_DIR / "miniprogram" / "data"
MP_OUTPUT_JS = MP_DATA_DIR / "dailyData.js"

BJ_TZ = datetime.timezone(datetime.timedelta(hours=8))

# 常见中国法定节假日窗口提示（用于国债逆回购假期前高息提醒，可按年补充）
HOLIDAY_HINTS = [
    ("2026-12-30", "2027-01-01", "元旦跨年高息窗口", "元旦前倒数第2个交易日做1天期逆回购，可享跨年多天计息"),
    ("2027-02-04", "2027-02-12", "春节长假高息窗口", "春节前倒数第2个交易日做1天期逆回购，可白赚整个春节长假利息"),
    ("2027-04-02", "2027-04-05", "清明假期窗口", "清明前倒数第2个交易日布局1天期深市逆回购"),
    ("2027-04-29", "2027-05-05", "五一长假高息窗口", "五一前倒数第2个交易日可享多日连休利息"),
    ("2027-09-29", "2027-10-07", "国庆长假高息窗口", "国庆前倒数第2个交易日为全年核心高息窗口之一"),
]


def load_dotenv() -> None:
    """读取项目根目录 .env 文件（仅在本地运行时生效，GitHub Actions 直接使用 Secrets）。"""
    env_file = ROOT_DIR / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def http_get_text(url: str, headers: dict[str, str] | None = None, timeout: int = 10) -> str:
    req_headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    }
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_post_json(url: str, payload: dict[str, Any], headers: dict[str, str] | None = None, timeout: int = 45) -> dict[str, Any]:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req_headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "WealthRadar/1.0",
    }
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=body, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def calc_repo_occupy_days(today: datetime.date, term_days: int) -> int:
    """按交易所常规工作日近似计算资金实际占款计息天数（不含调休特殊调整）。"""
    wd = today.weekday()  # 0=Mon ... 6=Sun
    if term_days == 1:
        if wd == 3:  # 周四做1天期 -> 计周五、六、日 3 天息
            return 3
        if wd in (4, 5, 6):  # 周五/周末（下周一可做）
            return 1
        return 1
    if term_days == 2:
        if wd in (2, 3):  # 周三或周四做2天期跨越周末
            return 4
        return 2
    if term_days == 3:
        if wd in (1, 2, 3):
            return 5
        return 3
    if term_days == 4:
        if wd in (0, 1, 2, 3):
            return 6
        return 4
    return term_days


def fetch_reverse_repos(today: datetime.date) -> dict[str, Any]:
    """实时获取深市（1000元起）与沪市（10万元起风向标）国债逆回购行情。"""
    specs = [
        {"secid": "0.131810", "qq": "sz131810", "code": "131810", "name": "R-001", "market": "深市", "term_days": 1, "min_amount": 1000, "fee_rate": 0.00001},
        {"secid": "0.131811", "qq": "sz131811", "code": "131811", "name": "R-002", "market": "深市", "term_days": 2, "min_amount": 1000, "fee_rate": 0.00002},
        {"secid": "0.131800", "qq": "sz131800", "code": "131800", "name": "R-003", "market": "深市", "term_days": 3, "min_amount": 1000, "fee_rate": 0.00003},
        {"secid": "0.131809", "qq": "sz131809", "code": "131809", "name": "R-004", "market": "深市", "term_days": 4, "min_amount": 1000, "fee_rate": 0.00004},
        {"secid": "0.131801", "qq": "sz131801", "code": "131801", "name": "R-007", "market": "深市", "term_days": 7, "min_amount": 1000, "fee_rate": 0.00005},
        {"secid": "1.204001", "qq": "sh204001", "code": "204001", "name": "GC001", "market": "沪市(10万起参考)", "term_days": 1, "min_amount": 100000, "fee_rate": 0.00001},
    ]

    quotes: dict[str, dict[str, float]] = {}
    source = "东方财富实时行情"

    # 主源：东方财富 Push2
    try:
        secids = ",".join(s["secid"] for s in specs)
        url = (
            "https://push2.eastmoney.com/api/qt/ulist.np/get"
            f"?fltt=2&fields=f12,f14,f2,f3,f15,f16,f18&secids={secids}"
        )
        raw = json.loads(http_get_text(url))
        for item in raw.get("data", {}).get("diff", []) or []:
            code = str(item.get("f12", ""))
            price = item.get("f2")
            prev = item.get("f18")
            high = item.get("f15")
            low = item.get("f16")
            if isinstance(price, (int, float)) and price > 0:
                quotes[code] = {
                    "rate": round(float(price), 3),
                    "prev": round(float(prev), 3) if isinstance(prev, (int, float)) else 0.0,
                    "high": round(float(high), 3) if isinstance(high, (int, float)) else round(float(price), 3),
                    "low": round(float(low), 3) if isinstance(low, (int, float)) else round(float(price), 3),
                }
    except Exception as exc:
        print(f"[WARN] Eastmoney repo fetch failed: {exc}")

    # 备源：腾讯行情
    if len(quotes) < 4:
        try:
            qq_codes = ",".join(s["qq"] for s in specs)
            raw_txt = http_get_text(f"https://qt.gtimg.cn/q={qq_codes}")
            source = "腾讯财经实时行情"
            for line in raw_txt.splitlines():
                m = re.search(r'v_(?:sz|sh)(\d+)="([^"]+)"', line)
                if not m:
                    continue
                code, payload = m.group(1), m.group(2)
                parts = payload.split("~")
                if len(parts) > 35:
                    price = float(parts[3]) if parts[3] else 0.0
                    prev = float(parts[4]) if parts[4] else 0.0
                    high = float(parts[33]) if parts[33] else price
                    low = float(parts[34]) if parts[34] else price
                    if price > 0:
                        quotes[code] = {
                            "rate": round(price, 3),
                            "prev": round(prev, 3),
                            "high": round(high, 3),
                            "low": round(low, 3),
                        }
        except Exception as exc:
            print(f"[WARN] Tencent repo fetch failed: {exc}")

    items = []
    for s in specs:
        q = quotes.get(s["code"], {"rate": 0.0, "prev": 0.0, "high": 0.0, "low": 0.0})
        rate = q["rate"]
        occupy_days = calc_repo_occupy_days(today, s["term_days"])
        # 每10,000元净收益 = 10000 * rate% * occupy_days / 365 - 10000 * fee_rate
        gross_10k = 10000.0 * (rate / 100.0) * occupy_days / 365.0
        fee_10k = 10000.0 * s["fee_rate"]
        net_10k = max(0.0, round(gross_10k - fee_10k, 2))
        items.append({
            "code": s["code"],
            "name": s["name"],
            "market": s["market"],
            "term_days": s["term_days"],
            "occupy_days": occupy_days,
            "min_amount": s["min_amount"],
            "rate": rate,
            "prev_rate": q["prev"],
            "high": q["high"],
            "low": q["low"],
            "net_per_10k": net_10k,
            "fee_per_10k": round(fee_10k, 2),
            "suitable_for_30k": s["min_amount"] <= 30000,
        })

    # 判断今日逆回购窗口信号
    wd = today.weekday()
    is_thursday = wd == 3
    is_month_end = today.day >= 25
    is_year_end = today.month == 12 and today.day >= 15
    r001 = next((x for x in items if x["code"] == "131810"), None)
    r001_rate = r001["rate"] if r001 else 0.0

    holiday_alert = None
    for start_s, end_s, title, tip in HOLIDAY_HINTS:
        d_start = datetime.date.fromisoformat(start_s)
        d_end = datetime.date.fromisoformat(end_s)
        delta = (d_start - today).days
        if 0 <= delta <= 16:
            holiday_alert = {
                "title": title,
                "days_left": delta,
                "target_date": start_s,
                "tip": tip,
            }
            break
        elif d_start < today <= d_end:
            holiday_alert = {
                "title": title,
                "days_left": 0,
                "target_date": start_s,
                "tip": tip,
            }
            break

    if wd in (5, 6):
        signal_level = "rest"
        signal_title = "今日休市，待下一个交易日观察"
        signal_desc = "周末交易所休市；重点关注下周四 1 天期 R-001 享 3 天计息窗口。"
    elif is_thursday:
        signal_level = "high"
        signal_title = "周四黄金日：1天期 R-001 享 3 天计息"
        signal_desc = "今天 15:00 前卖出深市 131810（R-001），资金周五可用、周一可取，但白赚周五至周日 3 天利息。"
    elif r001_rate >= 2.2:
        signal_level = "high"
        signal_title = f"利率脉冲提醒：R-001 报 {r001_rate:.2f}%"
        signal_desc = "当前短期资金面偏紧，利率高于日常货基水平，有证券闲钱可逢高锁息。"
    elif is_year_end or is_month_end:
        signal_level = "watch"
        signal_title = "临近年末/月末资金敏感期，盯紧盘中冲高"
        signal_desc = "早 8:00 展示昨日收盘利率；9:30 开盘后及 14:30 前若 R-001 冲破 2.2%，适合顺手锁息。"
    else:
        signal_level = "normal"
        signal_title = "常规平淡日，优先看银行立减金与券商新客"
        signal_desc = "早 8:00 展示前收盘利率，当前资金面平稳，无需强追逆回购，等周四或月末再出手。"

    return {
        "source": source,
        "signal_level": signal_level,
        "signal_title": signal_title,
        "signal_desc": signal_desc,
        "is_thursday": is_thursday,
        "holiday_alert": holiday_alert,
        "items": items,
    }


def fetch_funds() -> list[dict[str, Any]]:
    """实时拉取货币基金、同业存单指数、纯债/短债代表产品最新数据。"""
    targets = [
        {"code": "003711", "alias": "宏利京元宝货币A", "channel": "京东小金库（你当前持仓）", "kind": "money", "risk": "R1"},
        {"code": "000198", "alias": "天弘余额宝货币", "channel": "支付宝余额宝", "kind": "money", "risk": "R1"},
        {"code": "000397", "alias": "汇添富全额宝货币A", "channel": "微信零钱通", "kind": "money", "risk": "R1"},
        {"code": "000569", "alias": "鹏华增值宝货币A", "channel": "京东小金库参考", "kind": "money", "risk": "R1"},
        {"code": "014427", "alias": "富国中证同业存单AAA指数7天持有C", "channel": "同业存单底仓参考（7天持有）", "kind": "bond", "risk": "R1-R2"},
        {"code": "006804", "alias": "富国短债债券A", "channel": "短债底仓参考", "kind": "bond", "risk": "R2"},
        {"code": "000015", "alias": "华夏纯债债券A", "channel": "中短纯债参考", "kind": "bond", "risk": "R2"},
    ]

    results = []
    for t in targets:
        code = t["code"]
        seven_day_rate = None
        wanfen = None
        nav_date = ""
        return_1y = None
        return_3m = None

        # 1) 最新净值/7日年化
        try:
            u = f"https://api.fund.eastmoney.com/f10/lsjz?fundCode={code}&pageIndex=1&pageSize=1"
            raw = json.loads(http_get_text(u, headers={"Referer": "https://fundf10.eastmoney.com/"}))
            lst = raw.get("Data", {}).get("LSJZList", []) or []
            if lst:
                row = lst[0]
                nav_date = row.get("FSRQ", "")
                if t["kind"] == "money":
                    wanfen = float(row["DWJZ"]) if row.get("DWJZ") else None
                    seven_day_rate = float(row["LJJZ"]) if row.get("LJJZ") else None
        except Exception as exc:
            print(f"[WARN] Fund lsjz failed for {code}: {exc}")

        # 2) 近1年 / 近3月真实收益
        try:
            txt = http_get_text(f"https://fund.eastmoney.com/pingzhongdata/{code}.js")
            m1y = re.search(r'syl_1n\s*=\s*"([^"]*)"', txt)
            m3m = re.search(r'syl_3y\s*=\s*"([^"]*)"', txt)
            if m1y and m1y.group(1):
                return_1y = round(float(m1y.group(1)), 2)
            if m3m and m3m.group(1):
                return_3m = round(float(m3m.group(1)), 2)
        except Exception as exc:
            print(f"[WARN] Fund pingzhongdata failed for {code}: {exc}")

        ref_annual = seven_day_rate if (t["kind"] == "money" and seven_day_rate is not None) else (return_1y or 0.0)
        est_year_10k = round(10000.0 * ref_annual / 100.0, 2)
        est_month_10k = round(est_year_10k / 12.0, 2)

        results.append({
            "code": code,
            "name": t["alias"],
            "channel": t["channel"],
            "kind": t["kind"],
            "risk": t["risk"],
            "nav_date": nav_date,
            "seven_day_rate": round(seven_day_rate, 3) if seven_day_rate is not None else None,
            "wanfen_profit": round(wanfen, 4) if wanfen is not None else None,
            "return_1y": return_1y,
            "return_3m": return_3m,
            "ref_annual": round(ref_annual, 2),
            "est_year_per_10k": est_year_10k,
            "est_month_per_10k": est_month_10k,
        })
    return results


def fetch_convertible_bonds() -> list[dict[str, Any]]:
    """实时拉取近期可转债发行与上市日历。"""
    url = (
        "https://datacenter-web.eastmoney.com/api/data/v1/get"
        "?sortColumns=PUBLIC_START_DATE&sortTypes=-1&pageSize=6&pageNumber=1"
        "&reportName=RPT_BOND_CB_LIST"
        "&columns=SECURITY_CODE,SECURITY_NAME_ABBR,PUBLIC_START_DATE,LISTING_DATE,RATING,ACTUAL_ISSUE_SCALE"
    )
    items = []
    try:
        raw = json.loads(http_get_text(url))
        rows = raw.get("result", {}).get("data", []) or []
        for r in rows:
            pub = (r.get("PUBLIC_START_DATE") or "")[:10]
            lst = (r.get("LISTING_DATE") or "")[:10]
            scale = r.get("ACTUAL_ISSUE_SCALE")
            items.append({
                "code": r.get("SECURITY_CODE", ""),
                "name": r.get("SECURITY_NAME_ABBR", ""),
                "subscribe_date": pub or "待公布",
                "listing_date": lst or "待上市",
                "rating": r.get("RATING") or "-",
                "scale_yi": round(float(scale), 2) if isinstance(scale, (int, float)) else None,
            })
    except Exception as exc:
        print(f"[WARN] CBond fetch failed: {exc}")
    return items


def get_user_8_banks_config(today: datetime.date) -> list[dict[str, Any]]:
    """预置用户已持有的 8 家银行卡专属月度资产提升与立减金雷达。"""
    month_label = f"{today.year}年{today.month}月"
    return [
        {
            "id": "icbc",
            "name": "工商银行",
            "tag": "月度主力",
            "priority": "高",
            "app_name": "中国工商银行 App",
            "search_keywords": ["升金有礼", "成长相伴", "任务中心"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 10,
            "est_per_10k_max": 30,
            "reward_form": "工银 i 豆（1000 i豆 ≈ 1元，换微信立减金/京东E卡）",
            "asset_scope": "存款、工银瑞信现金管理理财、货币基金均计入日均资产",
            "steps": [
                "每月 1–3 日打开工行 App，搜「升金有礼」并点击手动报名",
                "转入 1万～3万元购买工行 R1/R2 现金管理理财（兼拿利息与达标）",
                "保持月日均增量至月底，次月在「i豆商城」兑换微信立减金或京东E卡"
            ],
            "pitfall": "不点报名白存；按月日均计算，尽量月初 1 号转入，月中转入会摊薄日均。",
            "cycle_hint": f"{month_label} 建议检查上月基数，若上月为 0 则本月最易吃满档位"
        },
        {
            "id": "spdb",
            "name": "浦发银行",
            "tag": "你已在用主卡",
            "priority": "高",
            "app_name": "浦发银行 App",
            "search_keywords": ["升金有礼", "资产提升", "热门活动"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 10,
            "est_per_10k_max": 28,
            "reward_form": "微信立减金 / 支付宝红包 / 权益券",
            "asset_scope": "活期、定期、浦银理财现金管理类产品计入 AUM",
            "steps": [
                "打开浦发银行 App，底部「财富」或搜索「升金有礼 / 资产提升」查看你的 V0–V3 层级任务",
                "点击报名后，将闲钱放入浦发日开现金管理类理财（避免纯活期吃亏）",
                "达标后及时在「我的礼券」领取，注意立减金通常 7–30 天内有效"
            ],
            "pitfall": "你刚从浦发尾号4655转出2000元，月底核对一下浦发日均基数再决定下月放哪家。",
            "cycle_hint": "适合与工行/招行组成「隔月轮动」，单月集中达标一家"
        },
        {
            "id": "boc",
            "name": "中国银行",
            "tag": "立减金常客",
            "priority": "高",
            "app_name": "中国银行 App",
            "search_keywords": ["微信立减金", "资产提升", "福仔云游记"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 10,
            "est_per_10k_max": 25,
            "reward_form": "微信立减金（多为月月领/地区达标礼）",
            "asset_scope": "中行存款、中银活期宝、现金管理理财",
            "steps": [
                "打开中行 App，进入「生活 → 精选」或搜索「微信立减金月月领」",
                "同时搜「资产提升」查看所在省份分行是否开放 1万/3万 档专项立减金",
                "通过中银活期宝（货币基金）留存资金，到期领券后在微信消费抵扣"
            ],
            "pitfall": "中行很多高额立减金分省份分行（地区版），务必看清活动页是否限本省开户卡。",
            "cycle_hint": "月初 1 日起先刷一遍「生活-精选」领基础立减金"
        },
        {
            "id": "cmb",
            "name": "招商银行",
            "tag": "体验最佳/零套路",
            "priority": "中",
            "app_name": "招商银行 App",
            "search_keywords": ["资产提升享立减", "砸金蛋", "朝朝宝"],
            "min_threshold": 10000,
            "typical_lock_days": 15,
            "est_per_10k_min": 6,
            "est_per_10k_max": 20,
            "reward_form": "微信立减金 / 现金红包 / 黄金红包",
            "asset_scope": "朝朝宝（快赎现金管理）、存款、招银理财",
            "steps": [
                "打开招商银行 App，搜索「资产提升享立减」与「砸金蛋」",
                "查看受邀门槛（部分活动仅需留存至月底或达标 1万/3万），点击参与",
                "资金直接转入「朝朝宝」（R1 级，随时快赎且计入资产），达标立刻领券"
            ],
            "pitfall": "招行 1万–3万 档位立减金面额较克制，适合作为平时高流动零钱过渡站顺手拿。",
            "cycle_hint": "每周可顺手看一眼首页「热门活动」与朝朝宝弹窗"
        },
        {
            "id": "psbc",
            "name": "邮储银行",
            "tag": "开门红力度大",
            "priority": "中",
            "app_name": "邮储银行 App",
            "search_keywords": ["资产提升", "邮享礼", "小微/财富提升"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 8,
            "est_per_10k_max": 25,
            "reward_form": "微信立减金 / 支付宝红包 / 邮豆",
            "asset_scope": "储蓄存款、邮储现金管理类理财",
            "steps": [
                "打开邮储银行 App，首页搜「资产提升」或进「活动专区」",
                "确认 1万/3万 档位是否需报名及维持天数",
                "优先选 R1/R2 日开理财持有达标，次月按短信/页面提示兑换立减金"
            ],
            "pitfall": "年末至次年 1 月开门红补贴最好，避开邮储柜面推销的分红保险类长期锁定产品。",
            "cycle_hint": "12月下旬—次年1月重点蹲守开门红活动"
        },
        {
            "id": "pingan",
            "name": "平安银行",
            "tag": "绑卡+资产联动",
            "priority": "中",
            "app_name": "平安口袋银行 App",
            "search_keywords": ["资产提升", "微信立减金", "灵活宝"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 8,
            "est_per_10k_max": 24,
            "reward_form": "微信/支付宝立减金、还款券、万里通积分",
            "asset_scope": "活期、灵活宝、平安理财现金管理",
            "steps": [
                "打开平安口袋银行，搜索「资产达标」或进「福利中心」",
                "查看 1万/3万 档位是否叠加新绑卡支付立减金",
                "存入「灵活宝」类低风险现金管理产品并留意达标解锁日期"
            ],
            "pitfall": "留意产品说明书，只选 R1/R2 级现金管理或存款，不碰推销的保险/高波动基金。",
            "cycle_hint": "每月上旬查看口袋银行首页弹窗与专属福利"
        },
        {
            "id": "bocom",
            "name": "交通银行",
            "tag": "支付券+任务礼",
            "priority": "中低",
            "app_name": "交通银行 App",
            "search_keywords": ["资产提升", "贴金券", "沃德/交银福利"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 6,
            "est_per_10k_max": 20,
            "reward_form": "微信立减金 / 贴金券 / 支付满减券",
            "asset_scope": "交行存款、活期富、交银理财现金类",
            "steps": [
                "打开交通银行 App，搜索「资产提升」或「月月领立减金」",
                "顺手领取快捷支付绑卡/数字人民币小额任务红包",
                "资金优先放「活期富」（对接货基，随取随用）计入资产"
            ],
            "pitfall": "交行 1万–3万 纯资产档直接现金偏少，建议搭配其支付贴金券一起撸更划算。",
            "cycle_hint": "适合每月 1 日顺手领一轮贴金券"
        },
        {
            "id": "cgb",
            "name": "广发银行",
            "tag": "特色节点冲刺",
            "priority": "中低",
            "app_name": "广发银行 App",
            "search_keywords": ["资产提升", "精彩福利", "广发钱袋子"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 8,
            "est_per_10k_max": 22,
            "reward_form": "微信立减金 / 京东E卡 / 话费券",
            "asset_scope": "存款、广发钱袋子（货币基金）、现金管理理财",
            "steps": [
                "打开广发银行 App，进「热门活动」或搜「资产提升」",
                "查看季末/年末针对 1万、3万 增量的定向达标奖励",
                "转入广发钱袋子或低风险理财维持日均，达标后兑换立减金"
            ],
            "pitfall": "部分广发活动需保持至次月初考核截点，切勿在月末最后一天提前转走。",
            "cycle_hint": "季末（3/6/9/12月）与春节前重点巡检"
        },
    ]


def get_baseline_opportunities(today: datetime.date) -> list[dict[str, Any]]:
    """当尚未配置 Gemini API Key 或联网超时时的扎实保底活动清单（基于已核实的常规正规渠道）。"""
    return [
        {
            "id": "broker-new-01",
            "category": "券商新客",
            "institution": "头部持牌券商（如申万宏源 / 银河 / 国泰君安 / 华泰等）",
            "title": "A股新客专享收益凭证（你国内 3 个名额全空，富途不占额度）",
            "risk_level": "R1 本金保障型",
            "min_amount": 1000,
            "max_amount": 50000,
            "lock_days": 28,
            "annual_rate_pct": 6.8,
            "profit_per_10k": round(10000 * 0.068 * 28 / 365, 2),
            "profit_for_30k": round(30000 * 0.068 * 28 / 365, 2),
            "reward_type": "固定利息直接入账",
            "need_register": True,
            "urgency": "强烈推荐 · 首选第一站",
            "summary": "你名下尚未开过国内 A 股证券账户，一人可开 3 家不同券商轮流吃 3 轮 5%～8.18% 新客高息，3 万元连做 3 轮稳拿约 400～500 元。",
            "steps": [
                "在应用商店下载头部正规券商官方 App（或通过官方公众号确认当月新客利率与额度后再开户）",
                "用本人身份证 + 你手头任一主流借记卡（中/工/招/浦发等）完成线上三方存管绑定",
                "开户后进入「理财 → 新客专区」，认准「本金保障型收益凭证 / 报价回购」买入 28–30 天期，到期自动回款免费提现"
            ],
            "pitfall": "每家券商终身仅限 1 次新客资格；封闭期不可提前赎回；别点陌生人微信私发的不明链接。",
            "source_label": "持牌券商常规新客政策（开户前以官方App实时页面为准）"
        },
        {
            "id": "jd-xjk-01",
            "category": "互联网短锁",
            "institution": "京东金融 · 京东小金库",
            "title": "限时转入福利 / 攒钱计划（你已锁定 2000 元，12.17 解冻）",
            "risk_level": "R1 货币基金",
            "min_amount": 1000,
            "max_amount": 10000,
            "lock_days": 3,
            "annual_rate_pct": 122.4,
            "profit_per_10k": 100.65,
            "profit_for_30k": 20.13,
            "reward_type": "直接现金红包（限额补贴）",
            "need_register": True,
            "urgency": "进行中 · 12月17日解冻",
            "summary": "你刚参与的 2000 元锁 3 天拿 20.13 元折合年化超 120%（因有金额上限，属于平台拉新补贴）。后续在元旦、春节、618、双11 仍会不定期弹出同类阶梯任务。",
            "steps": [
                "当前 2000 元耐心等到 12 月 17 日自动解冻，切勿中途强行解冻以免扣回 20.13 元红包",
                "解冻后可将 2000 元快速转出至浦发银行卡（单日 1 万元内免费实时到账）",
                "平时每周打开京东金融「小金库 → 福利中心」巡检是否有新一轮定向短锁红包"
            ],
            "pitfall": "属于定向/限额营销补贴，并非长期可持续年化；提前退出会按规则收回红包。",
            "source_label": "用户已验证实测 · 宏利京元宝货币A (003711)"
        },
        {
            "id": "bank-rotation-01",
            "category": "银行立减金",
            "institution": "工商 / 浦发 / 中国银行（你已持卡）",
            "title": "跨年开门红「月月资产提升」双卡隔月轮动策略",
            "risk_level": "R1–R2 存款/现金管理",
            "min_amount": 10000,
            "max_amount": 30000,
            "lock_days": 30,
            "annual_rate_pct": 3.4,
            "profit_per_10k": 28.0,
            "profit_for_30k": 84.0,
            "reward_type": "理财基础利息 + 微信立减金/京东E卡",
            "need_register": True,
            "urgency": "元旦开门红核心窗口",
            "summary": "你手里有 8 家银行卡，最适合「单月集中达标 1 家、次月全额搬家到下 1 家」。例如 1 月 1 日将 3 万元放工行 R1/R2 现金理财并报名升金有礼，2 月转去浦发/中行，做到利息 + 立减金一鱼两吃。",
            "steps": [
                "先在银行 App 查看上月日均资产，挑一家「上月余额接近 0」的银行",
                "每月 1 号第一时间在 App 内搜索「升金有礼 / 资产提升」并点击立即报名",
                "转入 1万～3 万元购买该行 R1/R2 现金管理理财（别躺纯活期），月末达标后领取微信立减金"
            ],
            "pitfall": "必须先手动报名；切勿把 3 万元错转进「个人养老金账户」（那要锁到退休才能取！）。",
            "source_label": "各大行公开零售 AUM 活动规律（以各行当月App活动页为准）"
        },
        {
            "id": "alipay-wechat-01",
            "category": "互联网短锁",
            "institution": "支付宝余额宝 / 余利宝 & 微信理财通",
            "title": "年末攒钱节 / 体验金 / 定向转入微信立减金",
            "risk_level": "R1 货币基金",
            "min_amount": 2000,
            "max_amount": 10000,
            "lock_days": 7,
            "annual_rate_pct": 8.5,
            "profit_per_10k": 16.3,
            "profit_for_30k": 16.3,
            "reward_type": "消费红包 / 微信立减金 / 体验金收益",
            "need_register": True,
            "urgency": "随时可刷 · 留 2000-5000 活钱蹲守",
            "summary": "支付宝搜「余额宝攒钱节」「余利宝」、微信进「服务 → 理财通」福利页，年底常不定期发定向转入红包，金额几元到二三十元不等，锁 3–7 天即可取出。",
            "steps": [
                "在支付宝顶部搜「余额宝攒钱节」「攒钱小目标」查看是否有受邀转入红包",
                "打开微信「我 → 服务 → 理财通」看首页弹窗是否有立减金任务",
                "确认底层是货币基金（R1）且锁定天数 <= 7 天后再转入，到期设好台账提醒取出"
            ],
            "pitfall": "活动多为千人千面定向邀约，没弹出大红包就别硬存（当前余额宝常规年化仅约 0.74%）。",
            "source_label": "官方App公开常态活动入口"
        },
        {
            "id": "repo-window-01",
            "category": "国债逆回购",
            "institution": "深交所 · 国债逆回购 R-001 (131810)",
            "title": "周四 1 天赚 3 天息 + 12月底元旦跨年高息窗口",
            "risk_level": "R1 交易所国债质押",
            "min_amount": 1000,
            "max_amount": 30000,
            "lock_days": 3,
            "annual_rate_pct": 2.8,
            "profit_per_10k": 2.2,
            "profit_for_30k": 6.6,
            "reward_type": "到期自动还本付息",
            "need_register": False,
            "urgency": "开完券商户即可无缝衔接",
            "summary": "开完第 1 家国内券商薅新客理财后，平时闲钱放在账户里，逢每周四或 12 月 30 日元旦前倒数第 2 个交易日，点「卖出 131810」即可几乎零风险锁住假期多天利息。",
            "steps": [
                "交易日 9:30–15:00 打开券商 App，进入「国债逆回购」专区",
                "选择深市 1000 元起的 131810（R-001），看准利率冲高时点「卖出」（不是买入！）",
                "输入 1000 元整数倍金额下单，到期次日早间本息自动回账可用"
            ],
            "pitfall": "必须 15:00 前下单（尾盘常跳水）；3 万元做深市 131810 即可，沪市 GC001 要 10 万起。",
            "source_label": "深交所公开交易规则 + 每日行情联动"
        },
        {
            "id": "futu-hk-01",
            "category": "全球/海外视野",
            "institution": "富途牛牛（你已开户）· 现金宝与港股打新",
            "title": "美元/港币货币基金与港股现金打新（注意汇率与中签波动）",
            "risk_level": "R1 货基（含汇率风险）",
            "min_amount": 1000,
            "max_amount": 30000,
            "lock_days": 1,
            "annual_rate_pct": 0.0,
            "profit_per_10k": 0.0,
            "profit_for_30k": 0.0,
            "reward_type": "以富途 App 实时展示为准",
            "need_register": False,
            "urgency": "进阶了解，注意汇率与换汇成本",
            "summary": "你已开通过富途，若有合规境外闲置资金，可关注现金宝与港股现金打新；但人民币换汇需考虑汇率波动与换汇成本，以富途 App 实时展示为准。",
            "steps": [
                "仅用合规境外闲置资金参与，在富途 App 核实当日货币基金7日年化与申赎规则",
                "港股现金打新只用闲钱且不融资，重点看认购倍数、基石投资者与保荐人",
                "人民币若全在境内，优先完成国内 3 家券商新客与 8 家银行立减金"
            ],
            "pitfall": "汇率波动可能抵消利息差，新股也有破发风险，切勿轻信私下换汇渠道。",
            "source_label": "以富途 App 为准"
        },
    ]


def get_baseline_cross_platform_digest() -> list[dict[str, Any]]:
    """全网公开平台（公众号攻略汇总 / X / YouTube 中文精华）保底提炼卡片。"""
    return [
        {
            "platform": "公众号/社区精选",
            "title": "银行 1万～3万 档「双卡隔月归零」怎么玩才不白忙活",
            "takeaway": "多数银行按「当月日均较上月日均增量」发立减金。3 万元分成两份容易两边都不达标，集中全额放进 A 银行 1 个月、次月整笔搬去 B 银行，让 A 银行次月日均归零，隔月就能反复触发增量奖励。",
            "action_hint": "结合你的 8 张卡：1月主攻工行，2月切浦发，3月切中行/工行循环",
            "url": "https://search.bilibili.com/all?keyword=银行资产提升立减金攻略"
        },
        {
            "platform": "YouTube 华人理财提炼",
            "title": "低息时代普通人的「核心—卫星」复投法则（3 万元起步版）",
            "takeaway": "海外华语财经创作者普遍强调：本金小的阶段，最大的敌人不是赚得慢，而是为了追高息踩坑亏本金。先把 100% 本金锁在安全底仓与无风险补贴里，只用「白赚的利息和羊毛利润」定投红利/宽基指数，心理零压力才能拿得住真正的复利。",
            "action_hint": "在下方「三层复投沙盘」直接试算：每月薅 150 元补贴 + 复投 5 年的效果",
            "url": "https://search.bilibili.com/all?keyword=低风险理财复投滚雪球"
        },
        {
            "platform": "X (Twitter) 理财雷达提炼",
            "title": "年末资金面与券商新客 3 户接力实测要点",
            "takeaway": "社区实测反馈：12 月下旬至次年 1 月是全年补贴密度最高时段——券商冲年末开户数常放出 6%～8.18% 新客收益凭证，银行冲开门红发最高档微信立减金。开券商户前先核实官方当期年化与资金募集期天数，避开募集期过长的产品。",
            "action_hint": "先挑 1 家头部券商（如银河/申万宏源/国泰君安）吃满第 1 轮 28 天新客",
            "url": "https://search.bilibili.com/all?keyword=券商新客理财攻略"
        },
    ]


def get_bilibili_tutorials() -> list[dict[str, Any]]:
    """国内秒开的 B站实操视频教程专题卡片（绝不嵌入国内打不开的 YouTube iframe）。"""
    return [
        {
            "id": "bili-repo",
            "title": "国债逆回购保姆级实操：1000元如何周四赚3天息",
            "duration": "3–6 分钟实操",
            "creator_hint": "B站热门投教（小甲虫Li / 三句话逻辑 / 芦苇丛中的小虾米等）",
            "key_points": [
                "深市 R-001 (131810) 1000 元起，记住要点「卖出」不是买入",
                "周四 15:00 前下单享周五至周日 3 天计息，周五钱即可用",
                "节假日前倒数第 2 个交易日是白赚长假利息的黄金点"
            ],
            "bvid": "",
            "search_url": "https://search.bilibili.com/all?keyword=国债逆回购保姆级实操教程"
        },
        {
            "id": "bili-broker",
            "title": "券商新客理财 5%～8% 怎么买？一人三户避坑全流程",
            "duration": "5–8 分钟实操",
            "creator_hint": "B站精选低风险理财实操专题",
            "key_points": [
                "认准「本金保障型收益凭证 / 报价回购」R1 级产品",
                "富途不占国内 A 股名额，国内 3 家头部券商可依次接力薅完",
                "注意看清起息日与到期自动回款时间，拒绝陌生私链"
            ],
            "bvid": "",
            "search_url": "https://search.bilibili.com/all?keyword=券商新客理财怎么买避坑"
        },
        {
            "id": "bili-bank",
            "title": "工行/中行/浦发/招行：本月最新资产提升与微信立减金合集",
            "duration": "月度更新合集",
            "creator_hint": "B站羊毛月报专题（按最新发布排序观看最准）",
            "key_points": [
                "先在手机银行点「立即报名」再转钱，否则不计增量",
                "用银行 R1/R2 活期现金理财替代纯活期，利息+立减金双收",
                "看清是否限地区分行，领到的微信立减金 7–30 天内及时花掉"
            ],
            "bvid": "",
            "search_url": "https://search.bilibili.com/all?keyword=银行资产提升微信立减金攻略&order=pubdate"
        },
        {
            "id": "bili-compound",
            "title": "3 万元闲钱怎么建「复投雪球」？短债 + 同业存单 + 红利 ETF 入门",
            "duration": "8–12 分钟进阶",
            "creator_hint": "B站稳健资产配置与复投科普",
            "key_points": [
                "同业存单 AAA 指数基金（7天持有）与超短债如何筛选",
                "为什么「本金守底仓、利润投红利/宽基 ETF」最不容易拿不住",
                "避开高申赎费：C 类免申购费适合短期，A 类适合长拿"
            ],
            "bvid": "",
            "search_url": "https://search.bilibili.com/all?keyword=短债基金同业存单红利ETF复投入门"
        },
    ]


def get_compounding_blueprint() -> dict[str, Any]:
    """回答用户最核心问题：复投到底复投什么？三层稳健滚雪球引擎。"""
    return {
        "core_answer": "复投不是去找某个神秘高息神盘，而是建立「三层资金漏斗」：第 1 层用 8 张银行卡和 3 家券商把无风险营销补贴赚出来；第 2 层把 3 万本金稳在生息底仓里每日自动滚利；第 3 层只把前两层白赚的纯利润持续定投到长期复利资产里——本金稳如泰山，利润放胆滚雪球。",
        "tiers": [
            {
                "tier": "第一层 · 燃料加速池",
                "role": "赚取高性价比「无风险补贴」，给复投提供源源不断的免费弹药",
                "allocation_pct": 65,
                "allocation_30k": 20000,
                "target_annual_hint": "综合折合 4%～8%（含立减金与新客贴息，有额度上限）",
                "risk": "R1 极低风险",
                "what_to_reinvest": [
                    "国内 3 家头部持牌券商「新客理财」接力（28–30天，5%～8.18%）",
                    "8 张银行卡（工/中/浦发/招/邮储/平安/交/广发）隔月轮动「资产提升领微信立减金」",
                    "京东小金库 / 支付宝余额宝 / 微信理财通不定期短锁大红包"
                ],
                "rule": "拿到立减金后，每在微信/京东省下 20 元日常消费，就立刻把银行卡里对应省下的 20 元现金转入「第三层利润复投池」——这才是把羊毛真正变成资产的关键动作！"
            },
            {
                "tier": "第二层 · 本金稳健底仓",
                "role": "活动空窗期与应急备用金停靠港，每天自动复利不躺活期",
                "allocation_pct": 35,
                "allocation_30k": 10000,
                "target_annual_hint": "参考年化 1.2%～2.3%（随市场利率浮动）",
                "risk": "R1–R2 中低风险",
                "what_to_reinvest": [
                    "周四/月末/节前：深市国债逆回购 R-001 (131810)，1000元起几乎零风险",
                    "平时 7 天以上不动：AAA 同业存单指数基金（如 014427）或银行 R1/R2 现金管理理财",
                    "1～3 个月以上不动：大公司纯短债基金（如 006804，选分红再投资自动复利）"
                ],
                "rule": "只选「纯债、无股票仓位、7天/30天免赎回费」的大基金公司产品，绝不让 3 万本金裸奔在 0.1% 活期里。"
            },
            {
                "tier": "第三层 · 利润长期复利池",
                "role": "真正拉长 3～10 年变成一笔不菲收入的「复利放大器」",
                "allocation_pct": 0,
                "allocation_30k": 0,
                "target_annual_hint": "历史长期参考 5%～9%（短期有涨跌波动，绝非保本）",
                "risk": "R3–R4（但只用纯利润投入，零本金亏损焦虑）",
                "what_to_reinvest": [
                    "高股息红利低波 ETF / 联接基金（自带每年现金分红，设置「红利再投资」真正实现股息复投）",
                    "宽基指数 ETF（如沪深300 / 中证A500，费率极低，省心跟随经济长期增长）",
                    "黄金 ETF 联接（配置 10%～20% 利润作为避险压舱石，对抗货币贬值）"
                ],
                "rule": "铁律：3 万元原始本金一分不进股市波动区！只把第 1 层薅到的立减金/红包/新客息 + 第 2 层的债基利息，每月固定一天自动定投进来。因为全是白赚的钱，跌了敢拿、涨了复利，长期滚出惊人雪球。"
            }
        ]
    }


def fetch_lof_arbitrage() -> list[dict[str, Any]]:
    """实时监控主流 LOF 基金场内价格、场外净值、申购状态与一拖六溢价套利空间。"""
    candidates = [
        ("161226", "国投白银LOF", False),
        ("161125", "标普500LOF", True),
        ("161128", "标普信息科技LOF", True),
        ("161130", "纳斯达克100LOF", True),
        ("160719", "嘉实黄金LOF", True),
        ("501018", "南方原油LOF", True),
        ("162411", "华宝油气LOF", True),
        ("164824", "印度基金LOF", True),
        ("160416", "石油基金LOF", True),
        ("161129", "原油基金LOF", True),
        ("160140", "美国REITLOF", True),
        ("164906", "中概互联LOF", True),
    ]
    secid_list = [f"{'1' if code.startswith('5') else '0'}.{code}" for code, _, _ in candidates]
    mkt_map: dict[str, dict[str, Any]] = {}
    try:
        url = (
            "https://push2.eastmoney.com/api/qt/ulist.np/get"
            f"?fltt=2&fields=f12,f14,f2,f6&secids={','.join(secid_list)}"
        )
        raw = json.loads(http_get_text(url))
        for row in raw.get("data", {}).get("diff", []) or []:
            c = str(row.get("f12", ""))
            price = row.get("f2")
            turnover = row.get("f6")
            if isinstance(price, (int, float)) and price > 0:
                mkt_map[c] = {
                    "name": row.get("f14") or c,
                    "price": float(price),
                    "turnover": float(turnover) if isinstance(turnover, (int, float)) else 0.0,
                }
    except Exception as exc:
        print(f"[WARN] LOF market quote fetch failed: {exc}")

    # 备源：腾讯行情（避免 push2 超时导致 LOF 为空）
    if len(mkt_map) < 6:
        try:
            qq_list = [f"{'sh' if c.startswith('5') else 'sz'}{c}" for c, _, _ in candidates]
            req = urllib.request.Request(
                f"https://qt.gtimg.cn/q={','.join(qq_list)}",
                headers={"User-Agent": "Mozilla/5.0"},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw_txt = resp.read().decode("gbk", errors="ignore")
            for line in raw_txt.splitlines():
                m = re.search(r'v_(?:sz|sh)(\d+)="([^"]+)"', line)
                if not m:
                    continue
                c, payload = m.group(1), m.group(2)
                parts = payload.split("~")
                if len(parts) > 37:
                    price = float(parts[3]) if parts[3] else 0.0
                    turnover_wan = float(parts[37]) if parts[37] else 0.0
                    if price > 0 and c not in mkt_map:
                        mkt_map[c] = {
                            "name": parts[1] or c,
                            "price": price,
                            "turnover": turnover_wan * 10000.0,
                        }
        except Exception as exc:
            print(f"[WARN] Tencent LOF quote fallback failed: {exc}")

    results: list[dict[str, Any]] = []
    for code, fallback_name, is_qdii in candidates:
        mkt = mkt_map.get(code)
        if not mkt:
            continue
        try:
            fu = f"https://api.fund.eastmoney.com/f10/lsjz?fundCode={code}&pageIndex=1&pageSize=1"
            fd = json.loads(http_get_text(fu, headers={"Referer": "https://fundf10.eastmoney.com/"}))
            lst = fd.get("Data", {}).get("LSJZList", []) or []
            if not lst:
                continue
            row = lst[0]
            nav = float(row["DWJZ"]) if row.get("DWJZ") else 0.0
            if nav <= 0:
                continue
            nav_date = row.get("FSRQ", "")
            sgzt = (row.get("SGZT") or "").strip() or "未知"
        except Exception as exc:
            print(f"[WARN] LOF lsjz failed for {code}: {exc}")
            continue

        price = mkt["price"]
        turnover = mkt["turnover"]
        prem_pct = round((price - nav) / nav * 100.0, 2)
        # 每投 1000 元净赚 = 1000*溢价% - 1000*1.2%*0.1(一折申购) - 1000*0.00005(卖出佣金)
        net_per_1k = round(1000.0 * (prem_pct / 100.0) - 1000.0 * 0.012 * 0.1 - 1000.0 * 0.00005, 2)
        open_status = sgzt in ("开放申购", "限制大额申购")

        if open_status and prem_pct >= 3.5 and turnover >= 5_000_000:
            light = "green"
            reason = "溢价达标且开放申购，成交充足"
        elif open_status and (1.5 <= prem_pct < 3.5 or (prem_pct >= 3.5 and turnover < 5_000_000)):
            light = "yellow"
            reason = "溢价偏薄或成交额不足500万" if prem_pct >= 3.5 else "溢价在1.5%至3.5%观察区"
        else:
            light = "red"
            reason = f"当前{sgzt}，看得到吃不到" if sgzt == "暂停申购" else "溢价不足或已折价"

        results.append({
            "code": code,
            "name": mkt["name"] or fallback_name,
            "market": "沪市" if code.startswith("5") else "深市(可一拖六)",
            "is_qdii": is_qdii,
            "market_price": round(price, 4),
            "nav": round(nav, 4),
            "nav_date": nav_date,
            "premium_pct": prem_pct,
            "sgzt": sgzt,
            "turnover_wan": round(turnover / 10000.0, 1),
            "net_per_1k": net_per_1k,
            "light": light,
            "reason": reason,
        })

    order_map = {"green": 0, "yellow": 1, "red": 2}
    results.sort(key=lambda x: (order_map.get(x["light"], 2), -x["premium_pct"]))
    return results


def fetch_cash_etfs() -> list[dict[str, Any]]:
    """实时拉取场内低费率现金/短债替代 ETF（511880 / 511360 / 511990 / 511520）近月真实年化。"""
    specs = [
        {
            "code": "511360",
            "name": "短融ETF海富通",
            "fee_rate": 0.20,
            "fee_note": "综合费率 0.20%",
            "is_long_bond": False,
            "role": "场内 T+0 现金替代，综合费率仅 0.20%",
        },
        {
            "code": "511880",
            "name": "银华日利ETF",
            "fee_rate": 0.39,
            "fee_note": "原 0.39%，2026-12 公告销售服务费降为 0（以公告为准）",
            "is_long_bond": False,
            "role": "场内 T+0 货币 ETF，成交额大流动性高",
        },
        {
            "code": "511990",
            "name": "华宝添益ETF",
            "fee_rate": 0.39,
            "fee_note": "参考约 0.39%（以基金公告为准）",
            "is_long_bond": False,
            "role": "场内 T+0 货币 ETF",
        },
        {
            "code": "511520",
            "name": "政金债ETF富国",
            "fee_rate": 0.20,
            "fee_note": "综合费率 0.20%",
            "is_long_bond": True,
            "role": "7至10年久期，波动大，不当现金用",
        },
    ]

    secids = ",".join(f"1.{s['code']}" for s in specs)
    mkt_map: dict[str, dict[str, float]] = {}
    try:
        url = (
            "https://push2.eastmoney.com/api/qt/ulist.np/get"
            f"?fltt=2&fields=f12,f2,f6&secids={secids}"
        )
        raw = json.loads(http_get_text(url))
        for row in raw.get("data", {}).get("diff", []) or []:
            c = str(row.get("f12", ""))
            p = row.get("f2")
            t = row.get("f6")
            mkt_map[c] = {
                "price": float(p) if isinstance(p, (int, float)) else 0.0,
                "turnover_yi": round(float(t) / 100000000.0, 2) if isinstance(t, (int, float)) else 0.0,
            }
    except Exception as exc:
        print(f"[WARN] Cash ETF quote fetch failed: {exc}")

    # 备源：腾讯行情
    if len(mkt_map) < len(specs):
        try:
            qq_codes = ",".join(f"sh{s['code']}" for s in specs)
            req = urllib.request.Request(
                f"https://qt.gtimg.cn/q={qq_codes}",
                headers={"User-Agent": "Mozilla/5.0"},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw_txt = resp.read().decode("gbk", errors="ignore")
            for line in raw_txt.splitlines():
                m = re.search(r'v_sh(\d+)="([^"]+)"', line)
                if not m:
                    continue
                c, payload = m.group(1), m.group(2)
                parts = payload.split("~")
                if len(parts) > 37 and c not in mkt_map:
                    p = float(parts[3]) if parts[3] else 0.0
                    t_wan = float(parts[37]) if parts[37] else 0.0
                    mkt_map[c] = {"price": p, "turnover_yi": round(t_wan / 10000.0, 2)}
        except Exception as exc:
            print(f"[WARN] Tencent cash ETF fallback failed: {exc}")

    results: list[dict[str, Any]] = []
    for s in specs:
        code = s["code"]
        recent_annual = None
        latest_nav = None
        nav_date = ""
        try:
            u = f"https://api.fund.eastmoney.com/f10/lsjz?fundCode={code}&pageIndex=1&pageSize=30"
            raw = json.loads(http_get_text(u, headers={"Referer": "https://fundf10.eastmoney.com/"}))
            lst = raw.get("Data", {}).get("LSJZList", []) or []
            valid = [x for x in lst if x.get("DWJZ") and x.get("FSRQ")]
            if valid:
                newest = valid[0]
                nav_date = newest["FSRQ"]
                # 511990 华宝添益采用每日分红万份收益机制：DWJZ为万份收益，LJJZ为7日年化
                if code == "511990":
                    if newest.get("LJJZ"):
                        recent_annual = round(float(newest["LJJZ"]), 2)
                    latest_nav = 100.0
                elif len(valid) >= 2:
                    oldest = valid[-1]
                    latest_nav = float(newest["DWJZ"])
                    old_nav = float(oldest["DWJZ"])
                    d_new = datetime.date.fromisoformat(newest["FSRQ"][:10])
                    d_old = datetime.date.fromisoformat(oldest["FSRQ"][:10])
                    days = (d_new - d_old).days
                    if old_nav > 0 and days > 0:
                        recent_annual = round(((latest_nav / old_nav) - 1.0) * 365.0 / days * 100.0, 2)
        except Exception as exc:
            print(f"[WARN] Cash ETF lsjz failed for {code}: {exc}")

        mkt = mkt_map.get(code, {"price": 0.0, "turnover_yi": 0.0})
        est_year_10k = round(10000.0 * recent_annual / 100.0, 2) if recent_annual is not None else None
        results.append({
            "code": code,
            "name": s["name"],
            "market_price": round(mkt["price"], 3) if mkt["price"] > 0 else None,
            "latest_nav": round(latest_nav, 4) if latest_nav is not None else None,
            "nav_date": nav_date,
            "turnover_yi": mkt["turnover_yi"],
            "recent_annual_pct": recent_annual,
            "est_year_per_10k": est_year_10k,
            "fee_rate": s["fee_rate"],
            "fee_note": s["fee_note"],
            "is_long_bond": s["is_long_bond"],
            "role": s["role"],
        })
    return results


def next_workday(d: datetime.date) -> datetime.date:
    nxt = d + datetime.timedelta(days=1)
    while nxt.weekday() >= 5:
        nxt += datetime.timedelta(days=1)
    return nxt


def get_recommended_brokers() -> list[dict[str, Any]]:
    """为你定制的 3 万元「3 户黄金接力」实名券商路线（已核验费率与新客方案）。"""
    return [
        {
            "id": "cicc",
            "name": "中金财富",
            "app_name": "中金财富 App",
            "hotline": "95532",
            "slot_order": 1,
            "slot_badge": "第1棒 · 1万已锁单 132023360",
            "typical_rate": "6.80%（360天1万）+ 6.45%（10天2万企微）",
            "typical_term": "360天打底 + 10天短打",
            "typical_quota": "合计 3万元（预计 ¥702.30）",
            "why_for_you": "1万元已于2026-12-18买入深交所质押式报价回购「新客特享360天期（132023360）」，到期年化6.80%，预计总收益¥666.96（2027-12-13到期，支持0.35%提前购回）。剩余2万可买10天企微6.45%（赚¥35.34），务必关闭自动扫单。",
            "check_items": [
                "1万（132023360）已成交锁单，2027-12-13到期；剩余2万可联系企微经理买10天期6.45%",
                "在交易日15:00前关闭金汇利自动扫单，避免15:00至清算期间闲钱被自动买入1天期影响提现",
            ],
        },
        {
            "id": "huatai",
            "name": "华泰证券",
            "app_name": "涨乐财富通",
            "hotline": "95597",
            "slot_order": 2,
            "slot_badge": "第2棒接力 · 10天后2万再吃一轮",
            "typical_rate": "5.68%（63天2万）+ 6.08%（35天5千）",
            "typical_term": "35天～63天",
            "typical_quota": "合计 2.5万元（可再赚 ¥225.23）",
            "why_for_you": "等中金财富的2万元10天后到期提现，通过专属VIP通道开华泰：开户当日入金≥1.1万即可申请股票万1、ETF万0.5及逆回购1折（次日需2万）。",
            "check_items": [
                "务必通过客户经理专属渠道链接开户并当日转入≥1.1万元，锁定万1与逆回购1折",
                "新客三选一果断选「年化5.68%、63天、2万」(赚¥196.08)，若有余钱再叠加「6.08%、35天、5千」",
            ],
        },
        {
            "id": "galaxy",
            "name": "中国银河证券",
            "app_name": "中国银河证券",
            "hotline": "95551",
            "slot_order": 3,
            "slot_badge": "第3棒工具户 · 销东财后留位",
            "typical_rate": "约 4%～5.5%（以当期为准）",
            "typical_term": "14天～30天 + 长期工具权益",
            "typical_quota": "2万元门槛谈长期费率",
            "why_for_you": "正在线上注销2022年开通但从未交易的东方财富，腾出第3个A股名额留给银河！央企大券商适合用2万门槛谈场内ETF免五、深市一拖六与1折逆回购。",
            "check_items": [
                "先完成东方财富线上销户生效，再联系银河客户经理书面确认：2万入金能否给ETF免五、一拖六及1折逆回购",
                "若银河当期政策收紧，同档可对比申万宏源（95523）或国泰海通（95521）再定夺",
            ],
        },
        {
            "id": "sws",
            "name": "申万宏源证券",
            "app_name": "申万宏源大赢家",
            "hotline": "95523",
            "slot_order": 3,
            "slot_badge": "第3户备选 · 央企低门槛工具户",
            "typical_rate": "约 4.5%～6%（以当期为准）",
            "typical_term": "14天～28天",
            "typical_quota": "常见 1万～5万元",
            "why_for_you": "央企头部券商，如中国银河第3户费率谈不拢，申万宏源常可谈较低门槛的逆回购1折与场内基金低佣，可做第3席位平替。",
            "check_items": [
                "开户前书面核对逆回购是否1折、ETF与可转债费率及新客收益凭证实际额度",
            ],
        },
        {
            "id": "gtht",
            "name": "国泰海通证券",
            "app_name": "君弘 App",
            "hotline": "95521",
            "slot_order": 3,
            "slot_badge": "第3户备选 · 综合龙头",
            "typical_rate": "约 4.5%～6%（以当期为准）",
            "typical_term": "14天～28天",
            "typical_quota": "常见 1万～5万元",
            "why_for_you": "整合后的超大型头部券商，新客短期理财节奏稳定、资金通道稳健，可作银河/申万之外的第3户备选方案。",
            "check_items": [
                "核实当期新客理财真实额度、起购门槛与逆回购折扣后再决定是否启用第3个名额",
            ],
        },
    ]


def build_signals(
    now: datetime.datetime,
    lof_items: list[dict[str, Any]],
    cash_etfs: list[dict[str, Any]],
    repos: dict[str, Any],
    funds: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], str]:
    """生成红绿灯作战信号列表与一句话结论 hero_verdict。"""
    today = now.date()
    target_date = today if (now.hour < 15 and today.weekday() < 5) else next_workday(today)
    target_label = "今日" if target_date == today else f"下交易日({target_date.strftime('%m-%d')})"
    wd_names = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
    target_wd = wd_names[target_date.weekday()]

    signals: list[dict[str, Any]] = []

    # 1. 第 1 棒：中金财富 2 笔实单已满仓锁息（1万 360天6.80% + 2万 30天6.45%）
    signals.append({
        "id": "sig-newcomer-1",
        "light": "green",
        "category": "券商新客",
        "title": "第1棒：中金财富已满仓（¥3万 · 预计总赚¥772.99）",
        "code": "132023360 / 132023030",
        "venue": "中金财富 App",
        "amount_hint": "1万360天 + 2万30天",
        "timing": "2027-01-21到期2万 · 12-13到期1万",
        "net_per_10k": 257.66,
        "net_note": "1万360天6.80%拿¥666.96 + 2万30天6.45%拿¥106.03 = ¥772.99",
        "plain_line": "3万元已在中金全部成交锁息：1万132023360（2027-12-13到期赚¥666.96）+ 2万132023030（2027-01-21到期赚¥106.03），均支持0.35%提前购回",
        "analogy_id": "newcomer",
        "lock_days": 30,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "已成交持仓1：132023360（深）",
                "rows": ["新客特享360天期 · 132023360", "持仓本金 10,000.00 元 · 6.80%", "预计总收益 ¥666.96（2027-12-13到期）"],
                "tap": 0,
                "caption": "2026-12-18 成交锁单，提前购回收益率 0.35%"
            },
            {
                "screen": "已成交持仓2：132023030（深）",
                "rows": ["企微新客专享30天期 · 132023030", "持仓本金 20,000.00 元 · 6.45%", "预计总收益 ¥106.03（2027-01-21到期）"],
                "tap": 0,
                "caption": "2026-12-22 成交锁单，提前购回收益率 0.35%"
            },
            {
                "screen": "到期防续买：确认关闭自动扫单",
                "rows": ["理财/现金管理设置", "关闭「自动扫单 / 余额自动买」", "2027-01-21 提走2万接力华泰"],
                "tap": 1,
                "caption": "关闭自动扫单不影响已成交两笔持仓，保证 2027-01-21 到期本息顺畅回可用资金"
            }
        ],
        "scripts": [
            {
                "label": "复制360天产品代码",
                "text": "132023360"
            },
            {
                "label": "复制30天产品代码",
                "text": "132023030"
            },
            {
                "label": "复制给中金经理的确认话术",
                "text": "我这边1万的360天期132023360和2万的30天期132023030都已经买好了，麻烦帮我确认股票万1和逆回购1折已挂好，并确认已关闭金汇利自动扫单功能，避免2027年1月21日到期的2万被自动续买。"
            }
        ],
        "risk_boundary": "两笔均为深交所质押式报价回购（R1极低风险），合计锁定本金¥30,000、预计总收益¥772.99；均支持未到期提前购回（年化0.35%）。关闭自动扫单不影响现有份额。",
        "source": "中金财富持仓查询实单（2026-12-22更新）"
    })

    # 1B. 第 2 棒：华泰证券接力（等 2027-01-21 中金 30 天期 2 万到期提现再开）
    signals.append({
        "id": "sig-newcomer-2",
        "light": "yellow",
        "category": "券商新客",
        "title": "第2棒：华泰接力（63天5.68%+1折逆回购）",
        "code": "涨乐财富通VIP",
        "venue": "华泰证券官方渠道",
        "amount_hint": "2万(+可选5千)",
        "timing": "2027-01-21 中金2万到期后开",
        "net_per_10k": 98.04,
        "net_note": "2万×63天5.68%赚¥196.08(可叠5千赚¥29.15)",
        "plain_line": "等 2027-01-21 中金30天期2万一到期就转战华泰：开户当日入金≥1.1万享万1与逆回购1折，选63天5.68%吃满高息",
        "analogy_id": "newcomer",
        "lock_days": 63,
        "max_amount": 25000,
        "steps": [
            {
                "screen": "确认东方财富已销户 + 专属链接开户",
                "rows": ["2027-01-21 从中金提走2万到银行卡", "点华泰专属VIP通道完成开户", "开户当日立刻入金≥11,000元"],
                "tap": 2,
                "caption": "记住必须「开户当日」入金≥1.1万（次日再入就要2万门槛才能调万1和1折）"
            },
            {
                "screen": "涨乐财富通 → 新客专享",
                "rows": ["三选一：年化5.68% · 63天 · 2万", "叠加区：年化6.08% · 35天 · 5千", "49天4% / 35天4%（不划算）"],
                "tap": 0,
                "caption": "果断选63天5.68%吃¥196.08，若有额外5千闲钱可叠加35天6.08%"
            }
        ],
        "scripts": [
            {
                "label": "复制开户后费率核对短信",
                "text": "我今天通过专属链接开完华泰并已当天入金2万，麻烦帮我核对：股票万1、ETF万0.5、可转债十万分之4、国债逆回购1折是否已提交下调生效。"
            }
        ],
        "risk_boundary": "务必通过VIP渠道链接开户并在开户当日转入≥1.1万；第3个A股名额在东财销户完后留给中国银河证券（谈2万ETF免五+一拖六）。",
        "source": "华泰VIP渠道实测条件"
    })

    # 2. 131810 深市国债逆回购
    r001 = next((x for x in repos.get("items", []) if x.get("code") == "131810"), None)
    r001_rate = r001["rate"] if r001 and r001.get("rate") else 0.0
    occupy_days = calc_repo_occupy_days(target_date, 1)
    repo_net = max(0.0, round(10000.0 * (r001_rate / 100.0) * occupy_days / 365.0 - 0.10, 2))
    holiday_hit = False
    for start_s, _, _, _ in HOLIDAY_HINTS:
        d_h = datetime.date.fromisoformat(start_s)
        if 1 <= (d_h - target_date).days <= 3:
            holiday_hit = True
            break
    # Only light green when rate is genuinely attractive (>=2.0%, or >=1.5% on pre-holiday window).
    repo_green = (r001_rate >= 2.0) or (holiday_hit and r001_rate >= 1.5)
    if holiday_hit and r001_rate >= 1.5:
        repo_plain = f"长假前黄金窗口，今天14:30前借1天可收{occupy_days}天利息，场内闲钱必做"
    elif r001_rate >= 2.0:
        repo_plain = f"今日回购利率达{r001_rate:.2f}%够吃肉，14:30前借1天计{occupy_days}天息"
    elif target_date.weekday() == 3:
        repo_plain = (
            f"虽是周四计{occupy_days}天息，但昨收仅{r001_rate:.2f}%（1万扣1毛费只赚¥{repo_net:.2f}），"
            "仅顺手扫证券账户零钱，别特意从高息新客/银行挪钱来做"
        )
    else:
        repo_plain = f"当前利率仅{r001_rate:.2f}%（计{occupy_days}天息，收益仅几毛），仅适合证券账户零钱顺手过夜，等月末或节前冲高≥2%再重仓"
    signals.append({
        "id": "sig-repo-131810",
        "light": "green" if repo_green else "yellow",
        "category": "逆回购",
        "title": "国债逆回购1天期（借钱给机构）",
        "code": "131810",
        "venue": "证券 App",
        "amount_hint": "1000元整数倍",
        "timing": f"{target_label}({target_wd}) 14:30前",
        "net_per_10k": repo_net,
        "net_note": f"计{occupy_days}天息(昨收{r001_rate:.2f}%)" if r001_rate > 0 else "利率数据暂缺",
        "plain_line": repo_plain,
        "analogy_id": "repo",
        "lock_days": occupy_days,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "券商 App 首页",
                "rows": ["自选股", "交易", "理财", "资讯"],
                "tap": 1,
                "caption": "打开任意已开户证券 App，点底部「交易」"
            },
            {
                "screen": "交易菜单",
                "rows": ["买入 / 卖出", "国债逆回购", "新股申购", "银证转账"],
                "tap": 1,
                "caption": "找到「国债逆回购」入口"
            },
            {
                "screen": "逆回购列表 (1000元起)",
                "rows": ["深市 1天期 R-001 (131810)", "深市 2天期 R-002 (131811)", "沪市 1天期 (10万起)"],
                "tap": 0,
                "caption": "1万元本金选深市 131810（沪市要10万起，别点错）"
            },
            {
                "screen": "下单确认",
                "rows": ["借出方向：卖出 (融出资金)", "金额：10000元", "确认卖出借出"],
                "tap": 2,
                "caption": "记住要点「卖出」，次日早间本息自动回账"
            }
        ],
        "scripts": [
            {"label": "复制交易代码", "text": "131810"}
        ],
        "risk_boundary": "交易所担保几乎零信用风险；记住15:00前下单（14:45后常跳水），到期次日可用、再隔一天可提银行卡。",
        "source": repos.get("source", "东方财富实时行情")
    })

    # 3. 8 行卡月度轮动
    bank_green = 1 <= target_date.day <= 5
    bank_extra_tip = "月底请检查活动是按月末时点还是日均算" if target_date.day >= 25 else "每月1至5号先报名再集中存1家，次月轮换"
    signals.append({
        "id": "sig-bank-rotation",
        "light": "green" if bank_green else "yellow",
        "category": "8行立减金",
        "title": "8张银行卡轮流领立减金",
        "code": "升金有礼",
        "venue": "手机银行 App",
        "amount_hint": "1万至3万",
        "timing": "每月1至5日报名",
        "net_per_10k": None,
        "net_note": "¥10 至 30，以活动页为准",
        "plain_line": bank_extra_tip,
        "analogy_id": "avg",
        "lock_days": 30,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "手机银行 App 顶部",
                "rows": ["顶部搜索框：升金有礼 / 资产提升", "我的资产 (核对上月日均)"],
                "tap": 0,
                "caption": "先选上月余额接近0的卡，在App顶部搜活动名"
            },
            {
                "screen": "活动报名页",
                "rows": ["核对是「月日均」还是「月末时点」", "立即报名 (必点)"],
                "tap": 1,
                "caption": "不点「立即报名」直接转钱不算数"
            },
            {
                "screen": "购买稳健产品达标",
                "rows": ["R1/R2 现金管理理财", "个人养老金 (勿转入3万!)"],
                "tap": 0,
                "caption": "买R1/R2现金理财兼赚利息，达标后领微信立减金"
            }
        ],
        "scripts": [
            {"label": "复制工行/浦发搜索词", "text": "升金有礼"},
            {"label": "复制中行/邮储搜索词", "text": "资产提升"}
        ],
        "risk_boundary": "具体奖励与统计口径以各行当月App活动页原文为准；切勿把3万元存进个人养老金账户（需退休才可取）。",
        "source": "各大行App公开活动（以官方页面为准）"
    })

    # 4. LOF 一拖六套利
    green_lofs = [x for x in lof_items if x["light"] == "green"]
    if not green_lofs:
        top_lof = lof_items[0] if lof_items else None
        top_hint = f"最高{top_lof['name']}溢价{top_lof['premium_pct']}%" if top_lof else "暂无开放高溢价"
        signals.append({
            "id": "sig-lof-closed",
            "light": "red",
            "category": "LOF一拖六",
            "title": "LOF跨市赚差价（今日全关别买）",
            "code": top_lof["code"] if top_lof else "LOF雷达",
            "venue": "支持一拖六券商",
            "amount_hint": "暂不出手",
            "timing": "等待恢复申购",
            "net_per_10k": None,
            "net_note": "高溢价标的均暂停申购",
            "plain_line": f"基金公司已对{top_hint}暂停申购，无法低价拿货别在场内高价接盘",
            "analogy_id": "lof",
            "lock_days": 3,
            "max_amount": 3000,
            "steps": [
                {
                    "screen": "为什么今天亮红灯？",
                    "rows": ["场内虽然贵了7%至13%", "基金公司已「暂停申购」", "此刻千万别去场内高价接盘！"],
                    "tap": 1,
                    "caption": "只有开放申购(或限购100至500元)且溢价≥3.5%才亮绿灯"
                },
                {
                    "screen": "等绿灯时怎么做？",
                    "rows": ["场内基金申购", "勾选本人名下6个深市账户", "每户填单户限额下单"],
                    "tap": 2,
                    "caption": "申购金额填单户限额，6 户各自下单；T+2晚到账后T+3早盘卖出"
                }
            ],
            "scripts": [
                {
                    "label": "一拖六合规操作口诀",
                    "text": "一拖六仅限本人名下 3 个深市A股账户 + 3 个深市基金账户（严禁借用他人身份证）。申购金额填单户限额（如100元），6户各自下单合计600元。"
                }
            ],
            "risk_boundary": "QDII 基金净值滞后 1 至 2 个交易日，溢价仅为估算；T 到 T+3 期间若海外市场大跌或溢价消失，存在亏损本金风险。",
            "source": "东方财富实时场内报价与净值"
        })
    else:
        for lof in lof_items[:3]:
            net_10k_est = round(lof["net_per_1k"] * 10.0, 2)
            signals.append({
                "id": f"sig-lof-{lof['code']}",
                "light": lof["light"],
                "category": "LOF一拖六",
                "title": f"{lof['name'][:10]}",
                "code": lof["code"],
                "venue": "支持一拖六券商",
                "amount_hint": "单户限额x6户",
                "timing": "T日15点前申购 T+3卖",
                "net_per_10k": net_10k_est if lof["light"] == "green" else None,
                "net_note": f"估溢价{lof['premium_pct']}%({lof['sgzt']})",
                "plain_line": f"场内贵了{lof['premium_pct']}%且{lof['sgzt']}，6户分批申购" if lof["light"] == "green" else lof["reason"],
                "analogy_id": "lof",
                "lock_days": 3,
                "max_amount": 3000,
                "steps": [
                    {
                        "screen": "券商 App 场内基金",
                        "rows": ["交易", "场内基金申购", f"输入代码 {lof['code']}"],
                        "tap": 1,
                        "caption": "注意是「场内基金申购」，不是直接股票买入"
                    },
                    {
                        "screen": "勾选一拖六账户",
                        "rows": ["全选本人3深A+3深基共6户", "每户填单户限额 (勿填总额)", "确认申购"],
                        "tap": 2,
                        "caption": "申购金额填单户限额，6 户各自下单；T+2晚到账T+3早盘卖出"
                    }
                ],
                "scripts": [
                    {"label": "复制基金代码", "text": lof["code"]},
                    {"label": "一拖六合规提示", "text": "仅限本人名下3深A+3深基共6个账户，严禁借用他人身份证。"}
                ],
                "risk_boundary": "QDII 净值滞后 1 至 2 天，溢价仅为估算；等待 T+3 到账期间溢价可能大幅回落导致亏损。",
                "source": "东方财富实时场内报价与净值"
            })

    # 5. 场内现金停泊 511360 / 511880
    etf_511360 = next((e for e in cash_etfs if e["code"] == "511360"), None)
    etf_511880 = next((e for e in cash_etfs if e["code"] == "511880"), None)
    etf_annual = (etf_511360 and etf_511360.get("recent_annual_pct")) or (etf_511880 and etf_511880.get("recent_annual_pct"))
    etf_net_year = round(10000.0 * etf_annual / 100.0, 2) if etf_annual is not None else None
    signals.append({
        "id": "sig-cash-etf",
        "light": "yellow",
        "category": "场内现金",
        "title": "证券账户闲钱停泊（现金ETF）",
        "code": "511360 / 511880",
        "venue": "证券 App",
        "amount_hint": "约100元/手起",
        "timing": "交易时间买入 T+0可卖",
        "net_per_10k": etf_net_year,
        "net_note": f"近月年化{etf_annual:.2f}%折算每年" if etf_annual is not None else "以实时净值为准",
        "plain_line": "免五后买现金ETF替代活期，替代余额宝省一半管理费且T+0可卖",
        "analogy_id": "fee",
        "lock_days": 1,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "确认费率前提",
                "rows": ["已向客户经理确认 ETF 佣金免5", "未免5勿频繁小额买卖"],
                "tap": 0,
                "caption": "场内ETF免5是前提，否则每次5元最低佣金会吃光收益"
            },
            {
                "screen": "证券买入下单",
                "rows": ["输入 511360 (短融ETF 0.20%费率)", "或 511880 (银华日利 2026-12降费)", "以实时买一/卖一价买入"],
                "tap": 0,
                "caption": "日间随时可卖出，卖出资金立即可用（次日可提现）"
            }
        ],
        "scripts": [
            {"label": "复制短融ETF代码", "text": "511360"},
            {"label": "复制银华日利代码", "text": "511880"}
        ],
        "risk_boundary": "511360 属短融债券 ETF 净值有极微日常波动；切勿误买 511520 政金债（7至10年久期波动大，不当现金用）。",
        "source": "东方财富基金净值与行情"
    })

    # 6. 货基换仓（余额宝 0.63% -> 511360 0.20%）
    signals.append({
        "id": "sig-fee-swap",
        "light": "yellow",
        "category": "降费换仓",
        "title": "告别余额宝高管理费（现金ETF）",
        "code": "000198→511360",
        "venue": "证券 App",
        "amount_hint": "长期闲置底仓",
        "timing": "随时可替换",
        "net_per_10k": 43.0,
        "net_note": "费率差(0.63%减0.20%)每年省¥43",
        "plain_line": "余额宝每年隐形扣0.63%管理费，换成0.20%现金ETF替代余额宝省一半管理费",
        "analogy_id": "fee",
        "lock_days": 7,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "留足日常零花钱",
                "rows": ["支付宝/零钱通只留1000至2000", "其余长期底仓转入低费率池"],
                "tap": 1,
                "caption": "日常买菜钱继续放微信/支付宝，长期不动的底仓才需要搬家"
            },
            {
                "screen": "低费率替代品二选一",
                "rows": ["场内免5买 511360 (0.20%费率)", "场外银行/天天基金买同业存单014427"],
                "tap": 0,
                "caption": "有免5证券户选 511360，无证券户可对比场外同业存单指数基"
            }
        ],
        "scripts": [
            {"label": "复制低费率代码", "text": "511360"}
        ],
        "risk_boundary": "费率低不等于每天必定赚得多，511360 与同业存单在债市调整期会有微幅净值波动。",
        "source": "公开基金招募说明书费率数据"
    })

    # 7. 储蓄国债（电子式）
    bond_green = (3 <= target_date.month <= 11) and (8 <= target_date.day <= 12)
    signals.append({
        "id": "sig-treasury-bond",
        "light": "green" if bond_green else "red",
        "category": "储蓄国债",
        "title": "电子储蓄国债",
        "code": "手机银行国债",
        "venue": "工/中/建/交/邮/招",
        "amount_hint": "100元起(整数倍)",
        "timing": "3至11月10日8:30开抢" if bond_green else "本月无发行窗口",
        "net_per_10k": None,
        "net_note": "利率以财政部公告为准",
        "plain_line": "国家信用兜底按年付息可复投，今天3至11月10号抢" if bond_green else "通常3至11月10号左右发行，本月暂无开售窗口",
        "analogy_id": "newcomer",
        "lock_days": 1095,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "提前1天开通国债托管账户",
                "rows": ["打开工行/中行/邮储 App", "搜索「国债」", "点击开通电子式国债账户"],
                "tap": 2,
                "caption": "必须在发债前先在手机银行点开一次托管户"
            },
            {
                "screen": "发行日 08:30 准时抢购",
                "rows": ["选择3年期或5年期电子式", "确认财政部当期利率", "提交购买"],
                "tap": 0,
                "caption": "电子式每年付一次息（利息可拿去复投），凭证式要去柜台且到期一次付"
            }
        ],
        "scripts": [
            {"label": "复制手机银行搜索词", "text": "储蓄国债"}
        ],
        "risk_boundary": "锁定3至5年，提前支取会扣除部分利息并收千分之一手续费；仅用确认长期不动的闲钱买。",
        "source": "以财政部及承销银行官方公告为准"
    })

    # 8. 富途双卡（黄灯）
    signals.append({
        "id": "sig-futu-ipo",
        "light": "yellow",
        "category": "富途港股",
        "title": "富途港股现金打新",
        "code": "港股新股",
        "venue": "富途牛牛 App",
        "amount_hint": "仅用合规港币闲钱",
        "timing": "看认购倍数与基石",
        "net_per_10k": None,
        "net_note": "中签率与涨跌不保本，以App为准",
        "plain_line": "你已开富途，用现金一手打新看基石与倍数，不借融资",
        "analogy_id": "newcomer",
        "lock_days": 7,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "富途牛牛 新股中心",
                "rows": ["查看近期招股新股", "核对认购倍数与基石投资者", "选择「现金认购」一手"],
                "tap": 2,
                "caption": "新手严禁高倍融资打新，只用自有合规港币现金打一手"
            }
        ],
        "scripts": [
            {"label": "打新风控自查三问", "text": "1. 是否有知名基石锁仓？ 2. 公开认购倍数是否足够活跃？ 3. 现金认购手续费扣完是否合算？"}
        ],
        "risk_boundary": "港股新股存在上市首日破发亏损风险，且现金打新仍可能产生固定认购手续费；以富途 App 实时规则为准。",
        "source": "以富途 App 为准"
    })

    signals.append({
        "id": "sig-futu-cash",
        "light": "yellow",
        "category": "富途货基",
        "title": "富途美元港币货基",
        "code": "富途现金宝",
        "venue": "富途牛牛 App",
        "amount_hint": "仅用境外闲置外币",
        "timing": "每日计息 随买随卖",
        "net_per_10k": None,
        "net_note": "注意汇率与换汇成本，以App为准",
        "plain_line": "美元/港币货基利率常高于境内，但专门换汇会吃汇损",
        "analogy_id": "fee",
        "lock_days": 1,
        "max_amount": 30000,
        "steps": [
            {
                "screen": "富途牛牛 理财/现金宝",
                "rows": ["核对当前美元/港币7日年化", "若本就有港币闲钱可自动申购", "人民币勿盲目换汇过去"],
                "tap": 0,
                "caption": "外币跌2%就能吃掉整年利息，账户里原有外币才适合停泊"
            }
        ],
        "scripts": [],
        "risk_boundary": "存在汇率双向波动与银行购汇点差风险，切勿轻信任何非正规私下换汇渠道；以富途 App 为准。",
        "source": "以富途 App 为准"
    })

    # 按灯色排序：绿灯 -> 黄灯 -> 红灯
    light_rank = {"green": 0, "yellow": 1, "red": 2}
    signals.sort(key=lambda s: light_rank.get(s["light"], 2))

    green_names = [s["title"] for s in signals if s["light"] == "green"]
    green_sum = round(sum(s["net_per_10k"] for s in signals if s["light"] == "green" and isinstance(s.get("net_per_10k"), (int, float))), 2)
    lof_note = "LOF高溢价均暂停申购窗口关闭" if not green_lofs else f"LOF开放{len(green_lofs)}个绿灯套利"
    if green_names:
        hero_verdict = f"今天绿灯 {len(green_names)} 个（{'、'.join(green_names[:3])}），每万可搏约 ¥{green_sum:.0f}；{lof_note}"
    else:
        hero_verdict = f"今天暂无强绿灯机会，1万元先停泊低费率现金池待机；{lof_note}"

    return signals, hero_verdict


def extract_json_block(text: str) -> dict[str, Any] | None:
    """稳健提取 Gemini 返回文本中的 JSON 对象。"""
    text = text.strip()
    # 去掉 markdown 代码块围栏
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, flags=re.S)
    if fenced:
        try:
            return json.loads(fenced.group(1))
        except json.JSONDecodeError:
            pass
    # 直接定位最外层 {}
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        try:
            return json.loads(text[start : end + 1])
        except json.JSONDecodeError:
            pass
    return None


def fetch_gemini_intelligence(today: datetime.date) -> dict[str, Any] | None:
    """调用 Gemini API（开启 Google Search Grounding）全网检索最新低风险理财与羊毛活动。"""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("[INFO] GEMINI_API_KEY 未配置，跳过在线 AI 联网搜索，使用实时行情 + 精选保底情报。")
        return None

    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={urllib.parse.quote(api_key)}"

    date_str = today.strftime("%Y年%m月%d日")
    prompt = f"""你是专业的中国个人低风险财富管理与合规理财情报分析师。今天是 {date_str}。
请使用 Google 搜索，检索近期（近 30 天内至 {date_str}）真实、正规、面向中国内地普通投资者的低风险理财优惠与可复投情报：
1. 用户持有以下 8 家银行卡：中国银行、工商银行、平安银行、浦发银行、邮储银行、交通银行、招商银行、广发银行。重点搜索这些银行当月最新的「资产提升 / 升金有礼 / 开门红 / 微信立减金」活动（门槛 1万～3万元优先）。
2. 搜索国内正规持牌头部券商（银河、申万宏源、国泰君安、华泰、中信、广发、平安等）最新「新客理财」年化利率与限额。
3. 搜索京东小金库、支付宝余额宝/余利宝、微信理财通、微众银行、网商银行近期正规「限时转入/攒钱红包」活动。
4. 搜索 X (Twitter)、YouTube 及公开中文理财媒体近期关于低风险现金管理、红利/宽基利润复投、富途美元/港币货基对比的实用讨论。

严格遵守以下原则：
- 只收录正规持牌银行、券商、大型持牌互联网金融平台的公开活动，绝不收录任何非法集资、币圈高息、或来路不明的平台。
- 不要编造任何虚假数字；若某银行具体金额因地区或受邀而异，请如实写合理常见区间并标注“以官方App活动页为准”。
- 所有活动必须按 **10,000元本金基数** 计算大致预估到手金额（元）与折合年化（%）。

请严格只输出一个合法 JSON 对象（不要多余解释文字），结构如下：
{{
  "morning_headline": "一句话总结今天（{date_str}）3万元资金最值得关注的机会（不超过32字）",
  "morning_summary": "2句精炼晨报点评，直接告诉用户今天该做什么、别踩什么坑（不超过90字）",
  "opportunities": [
    {{
      "id": "ai-1",
      "category": "券商新客 | 银行立减金 | 互联网短锁 | 国债逆回购 | 全球/海外视野",
      "institution": "机构名称",
      "title": "活动名称（简明直观）",
      "risk_level": "R1 货币基金 / R1 本金保障型 / R1-R2 现金管理 / 存款 等",
      "min_amount": 10000,
      "max_amount": 30000,
      "lock_days": 30,
      "annual_rate_pct": 5.5,
      "profit_per_10k": 45.2,
      "profit_for_30k": 135.6,
      "reward_type": "微信立减金 / 现金红包 / 固定利息",
      "need_register": true,
      "urgency": "简短标签如 本月必看 / 限时窗口",
      "summary": "1-2句大白话解读：能赚多少、值不值得动钱",
      "steps": ["第1步具体去哪个App搜什么", "第2步怎么转入/报名", "第3步什么时候领奖/解冻提现"],
      "pitfall": "最关键的1条防坑提示",
      "source_label": "信息来源说明（如官方公开活动/社区汇总）"
    }}
  ],
  "ai_advisor_note": {{
    "headline": "结合当前持仓的一句话理性建议（用户已购1万中金360天6.80%，余2万闲置资金，厌恶股票亏损）",
    "actions": ["今日理性动作1", "今日理性动作2", "今日理性动作3"],
    "avoid": "今日明确劝退的1件事",
    "pure_profit_idea": "仅用已赚纯利润（绝不动本金）可留意的1个低成本高赔率方向"
  }},
  "cross_platform_digest": [
    {{
      "platform": "公众号/社区精选 | YouTube 华人理财提炼 | X (Twitter) 理财雷达提炼",
      "title": "观点或活动标题",
      "takeaway": "2句浓缩干货结论，省去用户自己研究半天",
      "action_hint": "一句话落地动作",
      "url": "若搜到真实公开链接则填，否则留空字符串"
    }}
  ],
  "bank_updates": {{
    "icbc": "工行本月最新一句话动态（无新变化可留空）",
    "spdb": "浦发本月最新一句话动态",
    "boc": "中行本月最新一句话动态",
    "cmb": "招行本月最新一句话动态",
    "psbc": "邮储本月最新一句话动态",
    "pingan": "平安本月最新一句话动态",
    "bocom": "交行本月最新一句话动态",
    "cgb": "广发本月最新一句话动态"
  }}
}}
请返回 5 到 7 条高质量 opportunities，以及 3 条 cross_platform_digest。"""

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "tools": [{"google_search": {}}],
        "generationConfig": {
            "temperature": 0.2,
        },
    }

    try:
        print(f"[INFO] 正在调用 Gemini ({model}) + Google Search Grounding 检索全网最新情报...")
        resp = http_post_json(endpoint, payload, timeout=60)
        candidates = resp.get("candidates", [])
        if not candidates:
            print("[WARN] Gemini 返回空 candidates")
            return None
        parts = candidates[0].get("content", {}).get("parts", [])
        full_text = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict))
        parsed = extract_json_block(full_text)
        if not parsed or not isinstance(parsed.get("opportunities"), list):
            print("[WARN] Gemini 输出未能解析为预期 JSON，将回退保底情报。")
            return None

        # 提取 grounding 来源引用链接（若有）
        grounding_chunks = (
            candidates[0]
            .get("groundingMetadata", {})
            .get("groundingChunks", [])
        )
        sources = []
        for ch in grounding_chunks[:8]:
            web = ch.get("web", {})
            if web.get("title") and web.get("uri"):
                sources.append({"title": web["title"], "url": web["uri"]})
        parsed["_grounding_sources"] = sources
        print(f"[OK] Gemini 成功提炼 {len(parsed['opportunities'])} 条最新情报，附带 {len(sources)} 条公开来源。")
        return parsed
    except Exception as exc:
        print(f"[WARN] Gemini 调用失败（将自动回退保底情报）: {exc}")
        return None


def get_digital_wealth_platforms(today: datetime.date) -> list[dict[str, Any]]:
    """类京东金融的 7 大正规互联网财富与数字银行巡检清单。"""
    month_tag = f"{today.month}月"
    return [
        {
            "id": "webank",
            "name": "微众银行",
            "tag": "腾讯系数字银行 · 优先查",
            "priority": "high",
            "app_name": "微众银行 App",
            "search_keywords": ["资产提升", "财富节节高", "活期+Plus"],
            "min_threshold": 10000,
            "typical_lock_days": 15,
            "est_per_10k_min": 15,
            "est_per_10k_max": 60,
            "reward_form": "微众积分（1万积分=100元兑微信立减金/E卡）",
            "asset_scope": "活期+ / 活期+Plus / 稳健存款及现金管理（受50万存款保险或低波货基）",
            "steps": [
                "打开微众银行 App 顶部搜索「资产提升」或「财富节节高」",
                "先点击活动页「立即报名」，确认新转入 1万–2万 需保持的天数",
                "买入「活期+ / 活期+Plus」达标，积分到账后 1:1 兑换微信立减金",
            ],
            "pitfall": "未点报名直接转钱不算增量；部分月度积分活动需要保持过指定考核日。",
            "cycle_hint": f"{month_tag}重点关注1万/2万活期+Plus资产提升与积分换微信立减金",
        },
        {
            "id": "aibank",
            "name": "百信银行",
            "tag": "中信+百度直销银行",
            "priority": "high",
            "app_name": "百信银行 App",
            "search_keywords": ["资产提升", "新客专享", "微信立减金"],
            "min_threshold": 10000,
            "typical_lock_days": 14,
            "est_per_10k_min": 12,
            "est_per_10k_max": 50,
            "reward_form": "微信立减金 / 加息券",
            "asset_scope": "银行普通存款（受50万国家存款保险保护）与稳健现金理财",
            "steps": [
                "在百信银行 App 搜「新客专享」或「资产提升」查看 1万/2万 档位",
                "务必认准标明「存款」或「R1现金管理」的产品，先报名再入金",
                "持有满活动要求天数后，在「我的卡券」领取微信立减金",
            ],
            "pitfall": "非存款类代销基金不享存款保险；提前支取定期会失去活动奖励且按活期计息。",
            "cycle_hint": f"{month_tag}可核对新客/年终资产达标1万-2万档立减金",
        },
        {
            "id": "mybank",
            "name": "网商银行",
            "tag": "蚂蚁系 · 支付宝生态",
            "priority": "medium",
            "app_name": "支付宝小程序「网商银行」/ App",
            "search_keywords": ["快捷支付红包", "余额升级", "余利宝"],
            "min_threshold": 1000,
            "typical_lock_days": 7,
            "est_per_10k_min": 5,
            "est_per_10k_max": 30,
            "reward_form": "支付宝支付红包 / 快捷立减",
            "asset_scope": "余利宝 / 网商银行活期余额升级服务",
            "steps": [
                "支付宝顶部搜「网商银行」进入官方小程序或专属页面",
                "查看「天天领红包 / 快捷支付红包 / 资产提升」当期入口",
                "消费付款时选网商银行卡自动抵扣红包，省下的钱转入复利池",
            ],
            "pitfall": "注意红包有效期（常为 3–7 天），别领完忘了核销过期。",
            "cycle_hint": f"{month_tag}常规可顺手薅快捷支付红包与余利宝活钱收益",
        },
        {
            "id": "zbank",
            "name": "众邦银行",
            "tag": "民营银行 · 50万存款保险",
            "priority": "medium",
            "app_name": "众邦银行 App / 微信小程序",
            "search_keywords": ["新客专享", "资产达标", "立减金"],
            "min_threshold": 10000,
            "typical_lock_days": 30,
            "est_per_10k_min": 15,
            "est_per_10k_max": 55,
            "reward_form": "微信立减金 / 现金奖励",
            "asset_scope": "人民币储蓄存款（50万以内全额存款保险赔付）",
            "steps": [
                "打开众邦银行 App 查看「新客福利」或「资产达标送立减金」",
                "核对起存金额、锁定期（常见 7天/15天/30天）及立减金库存",
                "到期本息自动回账后转出，再去下一家轮动",
            ],
            "pitfall": "需首次开户未绑定过电子账户才算新客；切勿买成高风险代销理财。",
            "cycle_hint": f"{month_tag}适合作为券商新客空窗期的1万-2万短期轮动站",
        },
        {
            "id": "lct",
            "name": "腾讯理财通",
            "tag": "微信内置 · 零钱通生态",
            "priority": "medium",
            "app_name": "微信 → 服务 → 理财通",
            "search_keywords": ["资产升级", "加仓有礼", "新客福利"],
            "min_threshold": 5000,
            "typical_lock_days": 14,
            "est_per_10k_min": 8,
            "est_per_10k_max": 35,
            "reward_form": "微信支付立减金 / 信用卡还款券",
            "asset_scope": "货币基金（零钱通）/ 稳健短债（R1-R2）",
            "steps": [
                "微信 → 我 → 服务 → 理财通，在首页焦点图找「加仓有礼 / 资产升级」",
                "优先选择标注「货币基金」或「R1-R2 7天短债」且 0 申购费产品",
                "先点击报名，达标后在「我的福利」提取微信立减金或还款券",
            ],
            "pitfall": "跳过要求购买中高风险偏股基金或锁定半年以上的加息券。",
            "cycle_hint": f"{month_tag}盯紧1万-2万零钱通升级及信用卡免费还款券",
        },
        {
            "id": "antwealth",
            "name": "蚂蚁财富",
            "tag": "支付宝 · 理财频道",
            "priority": "medium",
            "app_name": "支付宝 App → 理财",
            "search_keywords": ["新客理财", "理财红包", "稳健体验金"],
            "min_threshold": 1000,
            "typical_lock_days": 7,
            "est_per_10k_min": 5,
            "est_per_10k_max": 28,
            "reward_form": "基金抵扣红包 / 体验金收益",
            "asset_scope": "同业存单指数 / 货币基金 / 超短债",
            "steps": [
                "支付宝进「理财」频道，搜「新客理财」或「福利中心」领券",
                "仅将红包用于购买 R1 货币基金或同业存单（7天持有，注意赎回费率）",
                "核对体验金提现前置条件，确认无隐形长锁仓再参与",
            ],
            "pitfall": "部分体验金需要额外购买指定长锁产品才能提现，不划算直接放弃。",
            "cycle_hint": f"{month_tag}只用无门槛货基/同业存单红包，绝不碰高风险权益券",
        },
        {
            "id": "ttjj_dxm",
            "name": "天天基金 & 度小满",
            "tag": "公募财富号 & 新人礼",
            "priority": "low",
            "app_name": "天天基金 App / 度小满 App",
            "search_keywords": ["财富号红包", "新人三重礼", "现金券"],
            "min_threshold": 100,
            "typical_lock_days": 7,
            "est_per_10k_min": 5,
            "est_per_10k_max": 30,
            "reward_form": "现金红包 / 定投券 / 短期加息",
            "asset_scope": "货币基金 / 短债基金 / 持牌银行存款",
            "steps": [
                "天天基金 App 进「活动中心 / 财富号」参加年末答题/浏览小任务抽现金",
                "度小满新客可看「新人三重礼」，只选持牌银行存款或 R1 货币标的",
                "所有 0 元活动赚到的几元到几十元直接归集回稳健复投池",
            ],
            "pitfall": "度小满切勿误点信贷/借钱页面，只进理财与银行存款区。",
            "cycle_hint": f"{month_tag}天天基金年末财富号抽奖多，可零成本顺手刮奖",
        },
    ]


def build_today_actions(today: datetime.date, repos: dict[str, Any], funds: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """根据今日日期与实时行情，自动生成今日 3 条最明确的行动指令。"""
    actions = []

    # 1. 用户的京东小金库 2000元 2026-12-17 解冻自动提醒
    jd_unlock = datetime.date(2026, 12, 17)
    delta_jd = (jd_unlock - today).days
    if delta_jd > 0:
        actions.append({
            "badge": "资金锁定期提醒",
            "title": f"京东小金库 2,000 元还有 {delta_jd} 天解冻（12月17日）",
            "detail": "切勿提前强行退出，以免扣回已领的 20.13 元红包；到期日系统自动解冻后再免费快赎回浦发卡。",
            "priority": "urgent" if delta_jd <= 1 else "normal"
        })
    elif delta_jd == 0:
        actions.append({
            "badge": "今日到期解冻",
            "title": "京东小金库 2,000 元今日解冻！可提现回浦发卡",
            "detail": "打开京东金融 → 京东小金库确认状态变为可用，快赎 1 万元内免费实时到账。",
            "priority": "urgent"
        })

    # 2. 月初银行资产提升报名提醒 / 年末开门红提醒
    if 1 <= today.day <= 5:
        actions.append({
            "badge": "月初黄金报名日",
            "title": "本月 1–5 日：立即挑 1 家银行点「升金有礼」报名",
            "detail": "优先从你上月余额为 0 的银行（工行/浦发/中行/邮储等）挑 1 家集中放 3 万买 R1/R2 活期理财，吃满全月日均。",
            "priority": "urgent"
        })
    elif today.month == 12 and today.day >= 15:
        actions.append({
            "badge": "跨年开门红布局",
            "title": "规划 1 月 1 日银行开门红 + 启动第 1 家券商新客理财",
            "detail": "你国内 3 家 A 股券商名额全空，现在用 2.5万–3万元开第 1 家吃 28 天 6%～8% 新客息，预计稳拿 140～185 元。",
            "priority": "high"
        })

    # 3. 逆回购窗口提醒
    if repos.get("is_thursday"):
        actions.append({
            "badge": "周四逆回购红利",
            "title": "今日 15:00 前留意深市 R-001 (131810)，1 天赚 3 天息",
            "detail": "证券账户里有闲钱（1000元起）即可点「卖出 131810」，周五资金可用、白赚周末 3 天利息。",
            "priority": "high"
        })
    elif repos.get("holiday_alert"):
        ha = repos["holiday_alert"]
        actions.append({
            "badge": ha["title"],
            "title": f"距离 {ha['target_date']} 还有 {ha['days_left']} 天：提前准备好券商账户",
            "detail": ha["tip"],
            "priority": "normal"
        })

    # 4. 货基对比提醒
    jdy = next((f for f in funds if f["code"] == "003711"), None)
    yeb = next((f for f in funds if f["code"] == "000198"), None)
    if jdy and yeb and jdy.get("seven_day_rate") and yeb.get("seven_day_rate"):
        diff = round(jdy["seven_day_rate"] - yeb["seven_day_rate"], 2)
        if diff > 0:
            actions.append({
                "badge": "实时货基对比",
                "title": f"你持有的宏利京元宝A（{jdy['seven_day_rate']:.2f}%）比余额宝（{yeb['seven_day_rate']:.2f}%）高 {diff:.2f}%",
                "detail": "常规活期货基已普遍进入 1% 时代，闲钱不要长期白躺余额宝，按三层漏斗把补贴和稳健债基组合起来。",
                "priority": "normal"
            })

    return actions[:4]


def main() -> None:
    load_dotenv()
    now = datetime.datetime.now(BJ_TZ)
    today = now.date()

    print(f"=== 拾金晨报数据轮询启动 ({now.strftime('%Y-%m-%d %H:%M:%S')} CST) ===")

    repos = fetch_reverse_repos(today)
    funds = fetch_funds()
    cbonds = fetch_convertible_bonds()
    lof_arbitrage = fetch_lof_arbitrage()
    cash_etfs = fetch_cash_etfs()
    signals, hero_verdict = build_signals(now, lof_arbitrage, cash_etfs, repos, funds)
    banks = get_user_8_banks_config(today)
    digital_platforms = get_digital_wealth_platforms(today)
    brokers = get_recommended_brokers()
    tutorials = get_bilibili_tutorials()
    compounding = get_compounding_blueprint()

    ai_data = fetch_gemini_intelligence(today)
    ai_mode = "live_gemini" if ai_data else "baseline_curated"

    if ai_data:
        opportunities = ai_data.get("opportunities") or get_baseline_opportunities(today)
        cross_digest = ai_data.get("cross_platform_digest") or get_baseline_cross_platform_digest()
        morning_headline = ai_data.get("morning_headline") or "盯紧跨年开门红与 3 家券商新客，3 万元稳健起跑"
        morning_summary = ai_data.get("morning_summary") or "实时金融行情与全网 AI 情报均已更新，所有活动已按 10,000 元基数折算收益。"
        bank_updates = ai_data.get("bank_updates") or {}
        for b in banks:
            upd = bank_updates.get(b["id"], "")
            if isinstance(upd, str) and upd.strip():
                b["cycle_hint"] = upd.strip()
        grounding_sources = ai_data.get("_grounding_sources", [])
        ai_advisor_note = ai_data.get("ai_advisor_note")
    else:
        opportunities = get_baseline_opportunities(today)
        cross_digest = get_baseline_cross_platform_digest()
        morning_headline = "年末低息保卫战：用 8 张银行卡 + 3 家券商新客为 3 万元提速"
        morning_summary = (
            "今日深市国债逆回购、宏利京元宝A/余额宝/零钱通及短债基金真实行情已联网刷新；"
            "本地理性投顾与 4 班次全网 Crawl4AI 寻宝池已就绪。"
        )
        grounding_sources = []
        ai_advisor_note = None

    today_actions = build_today_actions(today, repos, funds)

    # 补充默认预置的个人台账种子（仅在用户浏览器 localStorage 为空时首次初始化使用）
    default_ledger_seed = [
        {
            "id": "seed-cicc-132023360",
            "platform": "中金财富 · 新客特享360天期 (132023360)",
            "category": "券商新客",
            "amount": 10000,
            "start_date": "2026-12-18",
            "unlock_date": "2027-12-13",
            "expected_reward": 666.96,
            "status": "locked",
            "note": "深交所质押式报价回购（6.80%到期年化，支持0.35%提前购回）；2026-12-18成交，预计总收益¥666.96",
        },
        {
            "id": "seed-cicc-132023030",
            "platform": "中金财富 · 企微新客专享30天期 (132023030)",
            "category": "券商新客",
            "amount": 20000,
            "start_date": "2026-12-22",
            "unlock_date": "2027-01-21",
            "expected_reward": 106.03,
            "status": "locked",
            "note": "深交所质押式报价回购（6.45%到期年化，支持0.35%提前购回）；2026-12-22成交，预计总收益¥106.03，到期接力华泰",
        },
    ]

    # 计算当前班次（08:00 / 12:00 / 16:00 / 20:00）及下次刷新时间
    if now.hour < 11:
        edition = "早报 · 08:00 班次"
    elif now.hour < 15:
        edition = "午报 · 12:00 班次"
    elif now.hour < 19:
        edition = "盘后 · 16:00 班次"
    else:
        edition = "晚报 · 20:00 班次"

    next_slot_hour = next((h for h in (8, 12, 16, 20) if h > now.hour), None)
    if next_slot_hour is not None:
        next_refresh = now.replace(hour=next_slot_hour, minute=0, second=0, microsecond=0)
    else:
        next_refresh = (now + datetime.timedelta(days=1)).replace(hour=8, minute=0, second=0, microsecond=0)

    output = {
        "meta": {
            "app_name": "拾金闯关",
            "updated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
            "updated_date": now.strftime("%Y-%m-%d"),
            "weekday_cn": ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"][now.weekday()],
            "edition": edition,
            "schedule_note": "每日 08:00/12:00/16:00/20:00 四次抓取 · 页面每小时整点轮动",
            "refresh_slots": ["08:00", "12:00", "16:00", "20:00"],
            "next_refresh_at": next_refresh.strftime("%Y-%m-%d %H:%M:%S"),
            "ai_mode": ai_mode,
            "base_calc_amount": 10000,
            "user_total_capital": 30000,
            "morning_headline": hero_verdict if ai_mode == "baseline_curated" else morning_headline,
            "morning_summary": morning_summary,
            "hero_verdict": hero_verdict,
            "grounding_sources": grounding_sources,
        },
        "hero_verdict": hero_verdict,
        "ai_advisor_note": ai_advisor_note,
        "signals": signals,
        "lof_arbitrage": lof_arbitrage,
        "cash_etfs": cash_etfs,
        "today_actions": today_actions,
        "opportunities": opportunities,
        "reverse_repos": repos,
        "funds": funds,
        "convertible_bonds": cbonds,
        "user_banks": banks,
        "digital_platforms": digital_platforms,
        "recommended_brokers": brokers,
        "compounding": compounding,
        "cross_platform_digest": cross_digest,
        "bilibili_tutorials": tutorials,
        "default_ledger_seed": default_ledger_seed,
    }

    serialized = json.dumps(output, ensure_ascii=False, indent=2)
    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(serialized, encoding="utf-8")
    APP_PUBLIC_DATA_DIR.mkdir(parents=True, exist_ok=True)
    APP_OUTPUT_JSON.write_text(serialized, encoding="utf-8")
    MP_DATA_DIR.mkdir(parents=True, exist_ok=True)
    MP_OUTPUT_JS.write_text(f"module.exports = {serialized}\n", encoding="utf-8")
    print(f"[OK] 已生成数据文件：{OUTPUT_JSON} & {APP_OUTPUT_JSON} & {MP_OUTPUT_JS} ({OUTPUT_JSON.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

