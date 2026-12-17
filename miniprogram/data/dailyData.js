module.exports = {
  "meta": {
    "app_name": "拾金闯关",
    "updated_at": "2026-12-17 11:55:41",
    "updated_date": "2026-12-17",
    "weekday_cn": "星期四",
    "edition": "早报 · 08:00 班次",
    "schedule_note": "每日 08:00 与 20:00 自动刷新资讯与行情",
    "refresh_slots": [
      "08:00",
      "20:00"
    ],
    "next_refresh_at": "2026-12-17 20:00:00",
    "ai_mode": "baseline_curated",
    "base_calc_amount": 10000,
    "user_total_capital": 30000,
    "morning_headline": "今天绿灯 1 个（第1棒：中金财富（1年¥685+10天6.45%）），每万可搏约 ¥240；LOF高溢价均暂停申购窗口关闭",
    "morning_summary": "今日深市国债逆回购、宏利京元宝A/余额宝/零钱通及短债基金真实行情已联网刷新；配置你 Google AI Pro 附带的免费 Gemini Key 后，每天 08:00 还将自动联网提炼全网最新限时活动。",
    "hero_verdict": "今天绿灯 1 个（第1棒：中金财富（1年¥685+10天6.45%）），每万可搏约 ¥240；LOF高溢价均暂停申购窗口关闭",
    "grounding_sources": []
  },
  "hero_verdict": "今天绿灯 1 个（第1棒：中金财富（1年¥685+10天6.45%）），每万可搏约 ¥240；LOF高溢价均暂停申购窗口关闭",
  "signals": [
    {
      "id": "sig-newcomer-1",
      "light": "green",
      "category": "券商新客",
      "title": "第1棒：中金财富（1年¥685+10天6.45%）",
      "code": "中金95532企微+新客",
      "venue": "中金财富 App",
      "amount_hint": "共3万(1万+2万)",
      "timing": "今日开户入金拆两笔买",
      "net_per_10k": 240.11,
      "net_note": "3万合计稳拿¥720.34(折合每万¥240.11)",
      "plain_line": "中金已确认无入金门槛给万1与逆回购1折！1万买1年6.85%拿¥685，2万买10天6.45%拿¥35.34，买完务必关掉自动扫单",
      "analogy_id": "newcomer",
      "lock_days": 10,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "扫码开户并转入3万元",
          "rows": [
            "找中金客户经理专属二维码开户",
            "绑定银行卡银证转账 30,000 元",
            "确认万1+逆回购1折无资金门槛"
          ],
          "tap": 0,
          "caption": "营业部经理已核实零门槛开户即给万1与逆回购1折，先转入3万备战"
        },
        {
          "screen": "中金财富 App → 我的",
          "rows": [
            "我的资产",
            "新客权益（1万1年6.85%）",
            "企微专属（2万10天6.45%）",
            "关闭自动扫单开关"
          ],
          "tap": 1,
          "caption": "1万在「我的-新客权益」买一年期稳拿¥685；2万找企微经理买10天6.45%"
        },
        {
          "screen": "重要防坑：关闭自动扫单",
          "rows": [
            "理财/现金管理设置",
            "关闭「自动扫单 / 余额自动买」",
            "等10天后提走2万去华泰"
          ],
          "tap": 1,
          "caption": "买完一定要关「自动扫单」，保证2万在10天后顺畅提现接力第2棒华泰"
        }
      ],
      "scripts": [
        {
          "label": "复制给中金经理的确认话术",
          "text": "我这边开户转3万，1万买一年685那款，2万买企微10天6.45%那款。麻烦帮我把股票万1和逆回购1折挂好，另外把「自动扫单」关闭入口截图发我一下，免得10天后2万被锁住。"
        }
      ],
      "risk_boundary": "1万元锁1年拿¥685期间不可提前支取；2万元企微理财锁10天到期即可提现接力第2棒。另请同时完成东方财富线上销户。",
      "source": "中金财富壹方中心营业部经理及95532核实"
    },
    {
      "id": "sig-newcomer-2",
      "light": "yellow",
      "category": "券商新客",
      "title": "第2棒：华泰接力（63天5.68%+1折逆回购）",
      "code": "涨乐财富通VIP",
      "venue": "华泰证券官方渠道",
      "amount_hint": "2万(+可选5千)",
      "timing": "等中金10天到期提现后开",
      "net_per_10k": 98.04,
      "net_note": "2万×63天5.68%赚¥196.08(可叠5千赚¥29.15)",
      "plain_line": "中金2万10天后一到期就转战华泰：开户当日入金≥1.1万享万1与逆回购1折，选63天5.68%吃满3个月高息",
      "analogy_id": "newcomer",
      "lock_days": 63,
      "max_amount": 25000,
      "steps": [
        {
          "screen": "确认东方财富已销户 + 专属链接开户",
          "rows": [
            "第10天从中金提走2万到银行卡",
            "点华泰专属VIP通道完成开户",
            "开户当日立刻入金≥11,000元"
          ],
          "tap": 2,
          "caption": "记住必须「开户当日」入金≥1.1万（次日再入就要2万门槛才能调万1和1折）"
        },
        {
          "screen": "涨乐财富通 → 新客专享",
          "rows": [
            "三选一：年化5.68% · 63天 · 2万",
            "叠加区：年化6.08% · 35天 · 5千",
            "49天4% / 35天4%（不划算）"
          ],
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
    },
    {
      "id": "sig-repo-131810",
      "light": "yellow",
      "category": "逆回购",
      "title": "国债逆回购1天期（借钱给机构）",
      "code": "131810",
      "venue": "证券 App",
      "amount_hint": "1000元整数倍",
      "timing": "今日(周四) 14:30前",
      "net_per_10k": 0.78,
      "net_note": "计3天息(昨收1.06%)",
      "plain_line": "虽是周四计3天息，但昨收仅1.06%（1万扣1毛费只赚¥0.78），仅顺手扫证券账户零钱，别特意从高息新客/银行挪钱来做",
      "analogy_id": "repo",
      "lock_days": 3,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "券商 App 首页",
          "rows": [
            "自选股",
            "交易",
            "理财",
            "资讯"
          ],
          "tap": 1,
          "caption": "打开任意已开户证券 App，点底部「交易」"
        },
        {
          "screen": "交易菜单",
          "rows": [
            "买入 / 卖出",
            "国债逆回购",
            "新股申购",
            "银证转账"
          ],
          "tap": 1,
          "caption": "找到「国债逆回购」入口"
        },
        {
          "screen": "逆回购列表 (1000元起)",
          "rows": [
            "深市 1天期 R-001 (131810)",
            "深市 2天期 R-002 (131811)",
            "沪市 1天期 (10万起)"
          ],
          "tap": 0,
          "caption": "1万元本金选深市 131810（沪市要10万起，别点错）"
        },
        {
          "screen": "下单确认",
          "rows": [
            "借出方向：卖出 (融出资金)",
            "金额：10000元",
            "确认卖出借出"
          ],
          "tap": 2,
          "caption": "记住要点「卖出」，次日早间本息自动回账"
        }
      ],
      "scripts": [
        {
          "label": "复制交易代码",
          "text": "131810"
        }
      ],
      "risk_boundary": "交易所担保几乎零信用风险；记住15:00前下单（14:45后常跳水），到期次日可用、再隔一天可提银行卡。",
      "source": "东方财富实时行情"
    },
    {
      "id": "sig-bank-rotation",
      "light": "yellow",
      "category": "8行立减金",
      "title": "8张银行卡轮流领立减金",
      "code": "升金有礼",
      "venue": "手机银行 App",
      "amount_hint": "1万至3万",
      "timing": "每月1至5日报名",
      "net_per_10k": null,
      "net_note": "¥10 至 30，以活动页为准",
      "plain_line": "每月1至5号先报名再集中存1家，次月轮换",
      "analogy_id": "avg",
      "lock_days": 30,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "手机银行 App 顶部",
          "rows": [
            "顶部搜索框：升金有礼 / 资产提升",
            "我的资产 (核对上月日均)"
          ],
          "tap": 0,
          "caption": "先选上月余额接近0的卡，在App顶部搜活动名"
        },
        {
          "screen": "活动报名页",
          "rows": [
            "核对是「月日均」还是「月末时点」",
            "立即报名 (必点)"
          ],
          "tap": 1,
          "caption": "不点「立即报名」直接转钱不算数"
        },
        {
          "screen": "购买稳健产品达标",
          "rows": [
            "R1/R2 现金管理理财",
            "个人养老金 (勿转入3万!)"
          ],
          "tap": 0,
          "caption": "买R1/R2现金理财兼赚利息，达标后领微信立减金"
        }
      ],
      "scripts": [
        {
          "label": "复制工行/浦发搜索词",
          "text": "升金有礼"
        },
        {
          "label": "复制中行/邮储搜索词",
          "text": "资产提升"
        }
      ],
      "risk_boundary": "具体奖励与统计口径以各行当月App活动页原文为准；切勿把3万元存进个人养老金账户（需退休才可取）。",
      "source": "各大行App公开活动（以官方页面为准）"
    },
    {
      "id": "sig-cash-etf",
      "light": "yellow",
      "category": "场内现金",
      "title": "证券账户闲钱停泊（现金ETF）",
      "code": "511360 / 511880",
      "venue": "证券 App",
      "amount_hint": "约100元/手起",
      "timing": "交易时间买入 T+0可卖",
      "net_per_10k": 135.0,
      "net_note": "近月年化1.35%折算每年",
      "plain_line": "免五后买现金ETF替代活期，替代余额宝省一半管理费且T+0可卖",
      "analogy_id": "fee",
      "lock_days": 1,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "确认费率前提",
          "rows": [
            "已向客户经理确认 ETF 佣金免5",
            "未免5勿频繁小额买卖"
          ],
          "tap": 0,
          "caption": "场内ETF免5是前提，否则每次5元最低佣金会吃光收益"
        },
        {
          "screen": "证券买入下单",
          "rows": [
            "输入 511360 (短融ETF 0.20%费率)",
            "或 511880 (银华日利 2026-12降费)",
            "以实时买一/卖一价买入"
          ],
          "tap": 0,
          "caption": "日间随时可卖出，卖出资金立即可用（次日可提现）"
        }
      ],
      "scripts": [
        {
          "label": "复制短融ETF代码",
          "text": "511360"
        },
        {
          "label": "复制银华日利代码",
          "text": "511880"
        }
      ],
      "risk_boundary": "511360 属短融债券 ETF 净值有极微日常波动；切勿误买 511520 政金债（7至10年久期波动大，不当现金用）。",
      "source": "东方财富基金净值与行情"
    },
    {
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
          "rows": [
            "支付宝/零钱通只留1000至2000",
            "其余长期底仓转入低费率池"
          ],
          "tap": 1,
          "caption": "日常买菜钱继续放微信/支付宝，长期不动的底仓才需要搬家"
        },
        {
          "screen": "低费率替代品二选一",
          "rows": [
            "场内免5买 511360 (0.20%费率)",
            "场外银行/天天基金买同业存单014427"
          ],
          "tap": 0,
          "caption": "有免5证券户选 511360，无证券户可对比场外同业存单指数基"
        }
      ],
      "scripts": [
        {
          "label": "复制低费率代码",
          "text": "511360"
        }
      ],
      "risk_boundary": "费率低不等于每天必定赚得多，511360 与同业存单在债市调整期会有微幅净值波动。",
      "source": "公开基金招募说明书费率数据"
    },
    {
      "id": "sig-futu-ipo",
      "light": "yellow",
      "category": "富途港股",
      "title": "富途港股现金打新",
      "code": "港股新股",
      "venue": "富途牛牛 App",
      "amount_hint": "仅用合规港币闲钱",
      "timing": "看认购倍数与基石",
      "net_per_10k": null,
      "net_note": "中签率与涨跌不保本，以App为准",
      "plain_line": "你已开富途，用现金一手打新看基石与倍数，不借融资",
      "analogy_id": "newcomer",
      "lock_days": 7,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "富途牛牛 新股中心",
          "rows": [
            "查看近期招股新股",
            "核对认购倍数与基石投资者",
            "选择「现金认购」一手"
          ],
          "tap": 2,
          "caption": "新手严禁高倍融资打新，只用自有合规港币现金打一手"
        }
      ],
      "scripts": [
        {
          "label": "打新风控自查三问",
          "text": "1. 是否有知名基石锁仓？ 2. 公开认购倍数是否足够活跃？ 3. 现金认购手续费扣完是否合算？"
        }
      ],
      "risk_boundary": "港股新股存在上市首日破发亏损风险，且现金打新仍可能产生固定认购手续费；以富途 App 实时规则为准。",
      "source": "以富途 App 为准"
    },
    {
      "id": "sig-futu-cash",
      "light": "yellow",
      "category": "富途货基",
      "title": "富途美元港币货基",
      "code": "富途现金宝",
      "venue": "富途牛牛 App",
      "amount_hint": "仅用境外闲置外币",
      "timing": "每日计息 随买随卖",
      "net_per_10k": null,
      "net_note": "注意汇率与换汇成本，以App为准",
      "plain_line": "美元/港币货基利率常高于境内，但专门换汇会吃汇损",
      "analogy_id": "fee",
      "lock_days": 1,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "富途牛牛 理财/现金宝",
          "rows": [
            "核对当前美元/港币7日年化",
            "若本就有港币闲钱可自动申购",
            "人民币勿盲目换汇过去"
          ],
          "tap": 0,
          "caption": "外币跌2%就能吃掉整年利息，账户里原有外币才适合停泊"
        }
      ],
      "scripts": [],
      "risk_boundary": "存在汇率双向波动与银行购汇点差风险，切勿轻信任何非正规私下换汇渠道；以富途 App 为准。",
      "source": "以富途 App 为准"
    },
    {
      "id": "sig-lof-closed",
      "light": "red",
      "category": "LOF一拖六",
      "title": "LOF跨市赚差价（今日全关别买）",
      "code": "161130",
      "venue": "支持一拖六券商",
      "amount_hint": "暂不出手",
      "timing": "等待恢复申购",
      "net_per_10k": null,
      "net_note": "高溢价标的均暂停申购",
      "plain_line": "基金公司已对最高纳斯达克100LOF溢价12.72%暂停申购，无法低价拿货别在场内高价接盘",
      "analogy_id": "lof",
      "lock_days": 3,
      "max_amount": 3000,
      "steps": [
        {
          "screen": "为什么今天亮红灯？",
          "rows": [
            "场内虽然贵了7%至13%",
            "基金公司已「暂停申购」",
            "此刻千万别去场内高价接盘！"
          ],
          "tap": 1,
          "caption": "只有开放申购(或限购100至500元)且溢价≥3.5%才亮绿灯"
        },
        {
          "screen": "等绿灯时怎么做？",
          "rows": [
            "场内基金申购",
            "勾选本人名下6个深市账户",
            "每户填单户限额下单"
          ],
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
    },
    {
      "id": "sig-treasury-bond",
      "light": "red",
      "category": "储蓄国债",
      "title": "电子储蓄国债",
      "code": "手机银行国债",
      "venue": "工/中/建/交/邮/招",
      "amount_hint": "100元起(整数倍)",
      "timing": "本月无发行窗口",
      "net_per_10k": null,
      "net_note": "动态：适度宽松货币政策延续 2027年债市关注结构性配置机会",
      "plain_line": "通常3至11月10号左右发行，本月暂无开售窗口",
      "analogy_id": "newcomer",
      "lock_days": 1095,
      "max_amount": 30000,
      "steps": [
        {
          "screen": "提前1天开通国债托管账户",
          "rows": [
            "打开工行/中行/邮储 App",
            "搜索「国债」",
            "点击开通电子式国债账户"
          ],
          "tap": 2,
          "caption": "必须在发债前先在手机银行点开一次托管户"
        },
        {
          "screen": "发行日 08:30 准时抢购",
          "rows": [
            "选择3年期或5年期电子式",
            "确认财政部当期利率",
            "提交购买"
          ],
          "tap": 0,
          "caption": "电子式每年付一次息（利息可拿去复投），凭证式要去柜台且到期一次付"
        }
      ],
      "scripts": [
        {
          "label": "复制手机银行搜索词",
          "text": "储蓄国债"
        }
      ],
      "risk_boundary": "锁定3至5年，提前支取会扣除部分利息并收千分之一手续费；仅用确认长期不动的闲钱买。",
      "source": "东方财富债市(Crawl4AI实抓) · 以公告为准"
    }
  ],
  "lof_arbitrage": [
    {
      "code": "161130",
      "name": "纳斯达克100LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 4.375,
      "nav": 3.8813,
      "nav_date": "2026-12-15",
      "premium_pct": 12.72,
      "sgzt": "暂停申购",
      "turnover_wan": 1835.3,
      "net_per_1k": 125.95,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到",
      "limit_note": "交易状态：暂停申购 （单日累计购买上限10元） 开放赎回",
      "daily_limit_yuan": 10
    },
    {
      "code": "161128",
      "name": "标普信息科技LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 6.184,
      "nav": 5.5065,
      "nav_date": "2026-12-15",
      "premium_pct": 12.3,
      "sgzt": "暂停申购",
      "turnover_wan": 6783.4,
      "net_per_1k": 121.75,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到",
      "limit_note": "交易状态：暂停申购 （单日累计购买上限10元） 开放赎回",
      "daily_limit_yuan": 10
    },
    {
      "code": "161226",
      "name": "国投白银LOF",
      "market": "深市(可一拖六)",
      "is_qdii": false,
      "market_price": 1.278,
      "nav": 1.1437,
      "nav_date": "2026-12-16",
      "premium_pct": 11.74,
      "sgzt": "暂停申购",
      "turnover_wan": 2486.3,
      "net_per_1k": 116.15,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到",
      "limit_note": "交易状态：暂停申购 （单日累计购买上限100元） 开放赎回",
      "daily_limit_yuan": 100
    },
    {
      "code": "161125",
      "name": "标普500LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 3.062,
      "nav": 2.8185,
      "nav_date": "2026-12-15",
      "premium_pct": 8.64,
      "sgzt": "暂停申购",
      "turnover_wan": 777.5,
      "net_per_1k": 85.15,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "161129",
      "name": "原油LOF易方达",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 1.77,
      "nav": 1.6886,
      "nav_date": "2026-12-15",
      "premium_pct": 4.82,
      "sgzt": "暂停申购",
      "turnover_wan": 10936.9,
      "net_per_1k": 46.95,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "501018",
      "name": "南方原油LOF",
      "market": "沪市",
      "is_qdii": true,
      "market_price": 1.877,
      "nav": 1.7975,
      "nav_date": "2026-12-15",
      "premium_pct": 4.42,
      "sgzt": "暂停申购",
      "turnover_wan": 18273.8,
      "net_per_1k": 42.95,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "162411",
      "name": "华宝油气LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 0.827,
      "nav": 0.7952,
      "nav_date": "2026-12-15",
      "premium_pct": 4.0,
      "sgzt": "暂停申购",
      "turnover_wan": 2632.5,
      "net_per_1k": 38.75,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "160416",
      "name": "石油基金LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 2.038,
      "nav": 2.0008,
      "nav_date": "2026-12-15",
      "premium_pct": 1.86,
      "sgzt": "暂停申购",
      "turnover_wan": 302.7,
      "net_per_1k": 17.35,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "160140",
      "name": "美国REIT精选LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 1.401,
      "nav": 1.4034,
      "nav_date": "2026-12-15",
      "premium_pct": -0.17,
      "sgzt": "开放申购",
      "turnover_wan": 44.7,
      "net_per_1k": -2.95,
      "light": "red",
      "reason": "溢价不足或已折价"
    },
    {
      "code": "160719",
      "name": "嘉实黄金LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 1.61,
      "nav": 1.631,
      "nav_date": "2026-12-15",
      "premium_pct": -1.29,
      "sgzt": "暂停申购",
      "turnover_wan": 257.8,
      "net_per_1k": -14.15,
      "light": "red",
      "reason": "当前暂停申购，看得到吃不到"
    },
    {
      "code": "164906",
      "name": "中概互联网LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 0.779,
      "nav": 0.7906,
      "nav_date": "2026-12-15",
      "premium_pct": -1.47,
      "sgzt": "开放申购",
      "turnover_wan": 147.7,
      "net_per_1k": -15.95,
      "light": "red",
      "reason": "溢价不足或已折价"
    },
    {
      "code": "164824",
      "name": "印度基金LOF",
      "market": "深市(可一拖六)",
      "is_qdii": true,
      "market_price": 1.345,
      "nav": 1.3772,
      "nav_date": "2026-12-15",
      "premium_pct": -2.34,
      "sgzt": "限制大额申购",
      "turnover_wan": 3365.0,
      "net_per_1k": -24.65,
      "light": "red",
      "reason": "溢价不足或已折价"
    }
  ],
  "cash_etfs": [
    {
      "code": "511360",
      "name": "短融ETF海富通",
      "market_price": 114.298,
      "latest_nav": 114.3024,
      "nav_date": "2026-12-16",
      "turnover_yi": 360.07,
      "recent_annual_pct": 1.35,
      "est_year_per_10k": 135.0,
      "fee_rate": 0.2,
      "fee_note": "综合费率 0.20%",
      "is_long_bond": false,
      "role": "场内 T+0 现金替代，综合费率仅 0.20%"
    },
    {
      "code": "511880",
      "name": "银华日利ETF",
      "market_price": 101.059,
      "latest_nav": 101.0586,
      "nav_date": "2026-12-16",
      "turnover_yi": 109.44,
      "recent_annual_pct": 1.04,
      "est_year_per_10k": 104.0,
      "fee_rate": 0.39,
      "fee_note": "原 0.39%，2026-12 公告销售服务费降为 0（以公告为准）",
      "is_long_bond": false,
      "role": "场内 T+0 货币 ETF，成交额大流动性高"
    },
    {
      "code": "511990",
      "name": "华宝添益ETF",
      "market_price": 99.997,
      "latest_nav": 100.0,
      "nav_date": "2026-12-16",
      "turnover_yi": 46.28,
      "recent_annual_pct": 1.0,
      "est_year_per_10k": 100.0,
      "fee_rate": 0.39,
      "fee_note": "参考约 0.39%（以基金公告为准）",
      "is_long_bond": false,
      "role": "场内 T+0 货币 ETF"
    },
    {
      "code": "511520",
      "name": "政金债ETF富国",
      "market_price": 119.795,
      "latest_nav": 120.191,
      "nav_date": "2026-12-16",
      "turnover_yi": 12.39,
      "recent_annual_pct": 7.96,
      "est_year_per_10k": 796.0,
      "fee_rate": 0.2,
      "fee_note": "综合费率 0.20%",
      "is_long_bond": true,
      "role": "7至10年久期，波动大，不当现金用"
    }
  ],
  "today_actions": [
    {
      "badge": "今日到期解冻",
      "title": "京东小金库 2,000 元今日解冻！可提现回浦发卡",
      "detail": "打开京东金融 → 京东小金库确认状态变为可用，快赎 1 万元内免费实时到账。",
      "priority": "urgent"
    },
    {
      "badge": "跨年开门红布局",
      "title": "规划 1 月 1 日银行开门红 + 启动第 1 家券商新客理财",
      "detail": "你国内 3 家 A 股券商名额全空，现在用 2.5万–3万元开第 1 家吃 28 天 6%～8% 新客息，预计稳拿 140～185 元。",
      "priority": "high"
    },
    {
      "badge": "周四逆回购红利",
      "title": "今日 15:00 前留意深市 R-001 (131810)，1 天赚 3 天息",
      "detail": "证券账户里有闲钱（1000元起）即可点「卖出 131810」，周五资金可用、白赚周末 3 天利息。",
      "priority": "high"
    },
    {
      "badge": "实时货基对比",
      "title": "你持有的宏利京元宝A（1.32%）比余额宝（0.74%）高 0.58%",
      "detail": "常规活期货基已普遍进入 1% 时代，闲钱不要长期白躺余额宝，按三层漏斗把补贴和稳健债基组合起来。",
      "priority": "normal"
    }
  ],
  "opportunities": [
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
      "profit_per_10k": 52.16,
      "profit_for_30k": 156.49,
      "reward_type": "固定利息直接入账",
      "need_register": true,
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
      "need_register": true,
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
      "need_register": true,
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
      "need_register": true,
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
      "need_register": false,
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
      "need_register": false,
      "urgency": "进阶了解，注意汇率与换汇成本",
      "summary": "你已开通过富途，若有合规境外闲置资金，可关注现金宝与港股现金打新；但人民币换汇需考虑汇率波动与换汇成本，以富途 App 实时展示为准。",
      "steps": [
        "仅用合规境外闲置资金参与，在富途 App 核实当日货币基金7日年化与申赎规则",
        "港股现金打新只用闲钱且不融资，重点看认购倍数、基石投资者与保荐人",
        "人民币若全在境内，优先完成国内 3 家券商新客与 8 家银行立减金"
      ],
      "pitfall": "汇率波动可能抵消利息差，新股也有破发风险，切勿轻信私下换汇渠道。",
      "source_label": "以富途 App 为准"
    }
  ],
  "reverse_repos": {
    "source": "东方财富实时行情",
    "signal_level": "high",
    "signal_title": "周四黄金日：1天期 R-001 享 3 天计息",
    "signal_desc": "今天 15:00 前卖出深市 131810（R-001），资金周五可用、周一可取，但白赚周五至周日 3 天利息。",
    "is_thursday": true,
    "holiday_alert": {
      "title": "元旦跨年高息窗口",
      "days_left": 13,
      "target_date": "2026-12-30",
      "tip": "元旦前倒数第2个交易日做1天期逆回购，可享跨年多天计息"
    },
    "items": [
      {
        "code": "131810",
        "name": "R-001",
        "market": "深市",
        "term_days": 1,
        "occupy_days": 3,
        "min_amount": 1000,
        "rate": 1.065,
        "prev_rate": 1.025,
        "high": 1.175,
        "low": 1.025,
        "net_per_10k": 0.78,
        "fee_per_10k": 0.1,
        "suitable_for_30k": true
      },
      {
        "code": "131811",
        "name": "R-002",
        "market": "深市",
        "term_days": 2,
        "occupy_days": 4,
        "min_amount": 1000,
        "rate": 1.075,
        "prev_rate": 1.035,
        "high": 1.165,
        "low": 1.01,
        "net_per_10k": 0.98,
        "fee_per_10k": 0.2,
        "suitable_for_30k": true
      },
      {
        "code": "131800",
        "name": "R-003",
        "market": "深市",
        "term_days": 3,
        "occupy_days": 5,
        "min_amount": 1000,
        "rate": 1.08,
        "prev_rate": 1.08,
        "high": 1.18,
        "low": 1.01,
        "net_per_10k": 1.18,
        "fee_per_10k": 0.3,
        "suitable_for_30k": true
      },
      {
        "code": "131809",
        "name": "R-004",
        "market": "深市",
        "term_days": 4,
        "occupy_days": 6,
        "min_amount": 1000,
        "rate": 1.085,
        "prev_rate": 1.085,
        "high": 1.15,
        "low": 1.03,
        "net_per_10k": 1.38,
        "fee_per_10k": 0.4,
        "suitable_for_30k": true
      },
      {
        "code": "131801",
        "name": "R-007",
        "market": "深市",
        "term_days": 7,
        "occupy_days": 7,
        "min_amount": 1000,
        "rate": 1.3,
        "prev_rate": 1.25,
        "high": 1.32,
        "low": 1.25,
        "net_per_10k": 1.99,
        "fee_per_10k": 0.5,
        "suitable_for_30k": true
      },
      {
        "code": "204001",
        "name": "GC001",
        "market": "沪市(10万起参考)",
        "term_days": 1,
        "occupy_days": 3,
        "min_amount": 100000,
        "rate": 1.085,
        "prev_rate": 1.04,
        "high": 1.195,
        "low": 1.05,
        "net_per_10k": 0.79,
        "fee_per_10k": 0.1,
        "suitable_for_30k": false
      }
    ]
  },
  "funds": [
    {
      "code": "003711",
      "name": "宏利京元宝货币A",
      "channel": "京东小金库（你当前持仓）",
      "kind": "money",
      "risk": "R1",
      "nav_date": "2026-12-16",
      "seven_day_rate": 1.319,
      "wanfen_profit": 0.3298,
      "return_1y": 1.05,
      "return_3m": 0.26,
      "ref_annual": 1.32,
      "est_year_per_10k": 131.9,
      "est_month_per_10k": 10.99
    },
    {
      "code": "000198",
      "name": "天弘余额宝货币",
      "channel": "支付宝余额宝",
      "kind": "money",
      "risk": "R1",
      "nav_date": "2026-12-16",
      "seven_day_rate": 0.741,
      "wanfen_profit": 0.2085,
      "return_1y": 0.9,
      "return_3m": 0.2,
      "ref_annual": 0.74,
      "est_year_per_10k": 74.1,
      "est_month_per_10k": 6.17
    },
    {
      "code": "000397",
      "name": "汇添富全额宝货币A",
      "channel": "微信零钱通",
      "kind": "money",
      "risk": "R1",
      "nav_date": "2026-12-16",
      "seven_day_rate": 0.841,
      "wanfen_profit": 0.2372,
      "return_1y": 0.97,
      "return_3m": 0.22,
      "ref_annual": 0.84,
      "est_year_per_10k": 84.1,
      "est_month_per_10k": 7.01
    },
    {
      "code": "000569",
      "name": "鹏华增值宝货币A",
      "channel": "京东小金库参考",
      "kind": "money",
      "risk": "R1",
      "nav_date": "2026-12-16",
      "seven_day_rate": 0.873,
      "wanfen_profit": 0.2359,
      "return_1y": 0.98,
      "return_3m": 0.22,
      "ref_annual": 0.87,
      "est_year_per_10k": 87.3,
      "est_month_per_10k": 7.27
    },
    {
      "code": "014427",
      "name": "富国中证同业存单AAA指数7天持有C",
      "channel": "同业存单底仓参考（7天持有）",
      "kind": "bond",
      "risk": "R1-R2",
      "nav_date": "2026-12-16",
      "seven_day_rate": null,
      "wanfen_profit": null,
      "return_1y": 1.25,
      "return_3m": 0.32,
      "ref_annual": 1.25,
      "est_year_per_10k": 125.0,
      "est_month_per_10k": 10.42
    },
    {
      "code": "006804",
      "name": "富国短债债券A",
      "channel": "短债底仓参考",
      "kind": "bond",
      "risk": "R2",
      "nav_date": "2026-12-16",
      "seven_day_rate": null,
      "wanfen_profit": null,
      "return_1y": 1.6,
      "return_3m": 0.25,
      "ref_annual": 1.6,
      "est_year_per_10k": 160.0,
      "est_month_per_10k": 13.33
    },
    {
      "code": "000015",
      "name": "华夏纯债债券A",
      "channel": "中短纯债参考",
      "kind": "bond",
      "risk": "R2",
      "nav_date": "2026-12-16",
      "seven_day_rate": null,
      "wanfen_profit": null,
      "return_1y": 3.17,
      "return_3m": 0.88,
      "ref_annual": 3.17,
      "est_year_per_10k": 317.0,
      "est_month_per_10k": 26.42
    }
  ],
  "convertible_bonds": [
    {
      "code": "113071",
      "name": "智领转债",
      "subscribe_date": "2026-12-21",
      "listing_date": "待上市",
      "rating": "AAA",
      "scale_yi": 40.52
    },
    {
      "code": "113713",
      "name": "广酒转债",
      "subscribe_date": "2026-12-21",
      "listing_date": "待上市",
      "rating": "AA+",
      "scale_yi": 7.74
    },
    {
      "code": "113712",
      "name": "圣晖转债",
      "subscribe_date": "2026-11-23",
      "listing_date": "2026-12-14",
      "rating": "AA-",
      "scale_yi": 5.5
    },
    {
      "code": "111027",
      "name": "百龙转债",
      "subscribe_date": "2026-11-16",
      "listing_date": "2026-12-03",
      "rating": "AA",
      "scale_yi": 7.48
    },
    {
      "code": "123291",
      "name": "佐力转债",
      "subscribe_date": "2026-10-29",
      "listing_date": "2026-11-13",
      "rating": "AA",
      "scale_yi": 13.71
    },
    {
      "code": "127120",
      "name": "千红转债",
      "subscribe_date": "2026-10-27",
      "listing_date": "2026-11-13",
      "rating": "AA",
      "scale_yi": 10.0
    }
  ],
  "user_banks": [
    {
      "id": "icbc",
      "name": "工商银行",
      "tag": "月度主力",
      "priority": "高",
      "app_name": "中国工商银行 App",
      "search_keywords": [
        "升金有礼",
        "成长相伴",
        "任务中心"
      ],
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
      "cycle_hint": "2026年12月 建议检查上月基数，若上月为 0 则本月最易吃满档位"
    },
    {
      "id": "spdb",
      "name": "浦发银行",
      "tag": "你已在用主卡",
      "priority": "高",
      "app_name": "浦发银行 App",
      "search_keywords": [
        "升金有礼",
        "资产提升",
        "热门活动"
      ],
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
      "search_keywords": [
        "微信立减金",
        "资产提升",
        "福仔云游记"
      ],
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
      "search_keywords": [
        "资产提升享立减",
        "砸金蛋",
        "朝朝宝"
      ],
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
      "search_keywords": [
        "资产提升",
        "邮享礼",
        "小微/财富提升"
      ],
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
      "search_keywords": [
        "资产提升",
        "微信立减金",
        "灵活宝"
      ],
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
      "search_keywords": [
        "资产提升",
        "贴金券",
        "沃德/交银福利"
      ],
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
      "search_keywords": [
        "资产提升",
        "精彩福利",
        "广发钱袋子"
      ],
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
    }
  ],
  "recommended_brokers": [
    {
      "id": "cicc",
      "name": "中金财富",
      "app_name": "中金财富 App",
      "hotline": "95532",
      "slot_order": 1,
      "slot_badge": "第1棒首选 · 已谈妥零门槛一折",
      "typical_rate": "6.85%（1年1万）+ 6.45%（10天2万企微）",
      "typical_term": "10天短打 + 365天打底",
      "typical_quota": "合计 3万元（稳赚 ¥720.34）",
      "why_for_you": "营业部经理已确认：无额外入金门槛即享股票万1与国债逆回购1折！1万买1年稳拿¥685，2万买10天企微理财6.45%拿¥35.34，买完记得关闭「自动扫单」方便10天后提现接力华泰。",
      "check_items": [
        "开户后先转入3万：App内「我的-新客权益」买1万一年期(¥685)，企业微信联系客户经理买2万10天期(6.45%)",
        "下单后在App关闭「自动扫单/余额理财」，避免2万到期后被自动锁定耽误接力华泰"
      ]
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
        "新客三选一果断选「年化5.68%、63天、2万」(赚¥196.08)，若有余钱再叠加「6.08%、35天、5千」"
      ]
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
        "若银河当期政策收紧，同档可对比申万宏源（95523）或国泰海通（95521）再定夺"
      ]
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
        "开户前书面核对逆回购是否1折、ETF与可转债费率及新客收益凭证实际额度"
      ]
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
        "核实当期新客理财真实额度、起购门槛与逆回购折扣后再决定是否启用第3个名额"
      ]
    }
  ],
  "compounding": {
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
  },
  "cross_platform_digest": [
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
    }
  ],
  "bilibili_tutorials": [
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
    }
  ],
  "default_ledger_seed": [
    {
      "id": "seed-jd-2000",
      "platform": "京东小金库（宏利京元宝货币A）",
      "category": "互联网短锁",
      "amount": 2000,
      "start_date": "2026-12-15",
      "unlock_date": "2026-12-17",
      "expected_reward": 20.13,
      "status": "locked",
      "note": "限时转入福利：已领 20.13 元红包，锁 3 天到期后免费提现回浦发尾号4655"
    },
    {
      "id": "seed-cash-28000",
      "platform": "浦发银行卡（待配置闲置资金）",
      "category": "待分配",
      "amount": 28000,
      "start_date": "2026-12-15",
      "unlock_date": "",
      "expected_reward": 0,
      "status": "idle",
      "note": "建议优先拿出 2.5万–2.8万元吃第 1 家国内券商 28 天新客理财，或备战 1 月 1 日银行开门红"
    }
  ],
  "discovery_feed": {
    "updated_at": "2026-12-17 11:56:19",
    "shift_label": "早班全网奇遇",
    "explored_angles": [
      "同业存单与短债息差扫描",
      "券商新客与低佣实测动态",
      "数字人民币与满减红包"
    ],
    "items": [
      {
        "id": "disc-2026-12-17-AM-0",
        "angle": "同业存单与短债息差扫描",
        "title": "低风险息差发现：华夏纯债债券A (000015)",
        "risk_tag": "R1-R2 固收底仓",
        "capital_fit": "1万至3万稳健底仓",
        "benefit_hint": "近1年约 3.17%（比余额宝高 +2.43%）",
        "action_summary": "实时监测显示「华夏纯债债券A」近 1 年参考收益 3.17%，每万元年息约 ¥317.0，明显高于余额宝（0.74%）。",
        "how_to": "对比实时货币基金与同业存单/短债年化差，将长期不动的余额宝底仓换成低费率 R1/R2 品种。",
        "caution": "同业存单（如 014427）通常有 7 天最短持有期且净值会微幅波动，留足日常零花钱。",
        "source_name": "东方财富基金实时净值库",
        "source_url": "https://fund.eastmoney.com/000015.html"
      },
      {
        "id": "disc-2026-12-17-AM-1",
        "angle": "券商新客与低佣实测动态",
        "title": "为吸引投资者新开股票账户 有券商新客理财约定年化收益率高达8.18%",
        "risk_tag": "R1 券商收益凭证",
        "capital_fit": "1万至5万闲钱",
        "benefit_hint": "核实日期 2026-06-27",
        "action_summary": "券商“抢客大战”持续升温。今年以来，A股市场交易投资活跃，带动券商经纪业务显著增收，不过，面对佣金费率水平逐步走低的趋势，行业对增量客户资源的争夺愈发激烈。近期，多家券商竞相推出高收益率的新客理财产品，以吸引投资者开户，最高约定年化收益率已“卷”到8.18%。",
        "how_to": "开户前致电目标持牌券商官方热线核实当期利率、最低起购门槛与是否支持逆回购 1 折/免五。",
        "caution": "每人终身仅 3 个 A 股名额，千万别直接点默认链接裸开，确认书面条款再开户。",
        "source_name": "stock.eastmoney.com",
        "source_url": "http://stock.eastmoney.com/a/202606273785191898.html"
      },
      {
        "id": "disc-2026-12-17-AM-2",
        "angle": "数字人民币与满减红包",
        "title": "加速落地！数字人民币，迎来新一轮应用高峰",
        "risk_tag": "R1 零本金/消费券",
        "capital_fit": "无需大额锁仓",
        "benefit_hint": "核实日期 2026-07-23",
        "action_summary": "7月21日，中国人民银行重庆市分行信息显示，该行合川分行试点推广数字人民币在绿色金融领域的应用取得新进展，近日成功推动邮储银行重庆合川分行落地重庆市首笔数字人民币生物多样性贷款300万元。据了解，该笔贷款精准支持合川区废旧塑料循环利用绿色项目。",
        "how_to": "打开银行 App「数字人民币」或微信/支付宝消费券活动页，核对所在城市与白名单钱包后领取满减。",
        "caution": "留意红包有效天数与使用门槛（如满50减10），消费后记得把省下的现金转入复利池。",
        "source_name": "finance.eastmoney.com",
        "source_url": "http://finance.eastmoney.com/a/202607233818848257.html"
      }
    ]
  },
  "crawl4ai_intel": {
    "enabled": true,
    "engine": "crawl4ai 0.9.6",
    "updated_at": "2026-12-17 11:56:19",
    "sources_checked": 7,
    "treasury_notices": [
      {
        "title": "适度宽松货币政策延续 2027年债市关注结构性配置机会",
        "date": "",
        "url": "https://bond.eastmoney.com/"
      },
      {
        "title": "债市公告精选 |“22万科MTN005”本金拟展期三年；凯迪生态收到多个债权确认纠纷案件书涉案金额合计3亿",
        "date": "",
        "url": "https://bond.eastmoney.com/"
      },
      {
        "title": "债市早参12月17日|信用债仍未企稳，“24珠海九洲MTN001”收益率高达106%；金科股份提前锁定退市",
        "date": "",
        "url": "https://bond.eastmoney.com/"
      }
    ],
    "lof_notices": [
      {
        "code": "161130",
        "name": "纳斯达克100LOF",
        "notice": "交易状态：暂停申购 （单日累计购买上限10元） 开放赎回",
        "limit_yuan": 10,
        "url": "https://fundf10.eastmoney.com/jjgg_161130.html"
      },
      {
        "code": "161128",
        "name": "标普信息科技LOF",
        "notice": "交易状态：暂停申购 （单日累计购买上限10元） 开放赎回",
        "limit_yuan": 10,
        "url": "https://fundf10.eastmoney.com/jjgg_161128.html"
      },
      {
        "code": "161226",
        "name": "国投白银LOF",
        "notice": "交易状态：暂停申购 （单日累计购买上限100元） 开放赎回",
        "limit_yuan": 100,
        "url": "https://fundf10.eastmoney.com/jjgg_161226.html"
      }
    ]
  }
}
