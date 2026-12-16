export interface GlossaryTerm {
  id: string
  term: string
  aliases: string[]
  category: '基础概念' | '实操工具' | '费率规则'
  oneLiner: string
  analogy: string
  example10k: string
  actionTip: string
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'a-share',
    term: 'A股 / 深A / 沪A',
    aliases: ['A股账户', 'A股', '深A', '沪A'],
    category: '基础概念',
    oneLiner: '中国内地人民币股票市场；深A指深圳交易所账号，沪A指上海交易所账号。',
    analogy: '就像两座大超市：上海超市（沪A）门票门槛通常较高，深圳超市（深A）小额门槛友好，开户时券商一次性帮你把两张会员卡全办齐。',
    example10k: '1 万元闲钱在深A能做 1,000 元起投的逆回购和 LOF；而沪A逆回购要 10 万元起，新手基本用不上。',
    actionTip: '每人名下全市场最多只能开 3 个 A股账户！富途属于港美股，不占这 3 个名额，千万别随便点广告浪费掉。',
  },
  {
    id: 'broker',
    term: '券商（证券公司）',
    aliases: ['证券公司', '证券账户', '证券 App', '证券App', '券商'],
    category: '基础概念',
    oneLiner: '买卖国债逆回购、场内基金和A股的正规持牌“交易柜台”，钱由银行三方存管保护。',
    analogy: '银行卡像“存钱的钱包”，券商 App 像“买菜的菜市场”。菜市场只收点跑腿费（佣金），你的真金白银依然被银行锁在三方存管里。',
    example10k: '去正规持牌券商（华泰、银河、华宝等）新开 1 户，常能拿 1 万～5 万元的新客专享 28 天贴息理财，比银行高几倍。',
    actionTip: '一定要通过官方 App 或去中国证券业协会官网查过执业编号的持牌经理开户，不要点陌生群里的链接。',
  },
  {
    id: 'treasury',
    term: '国债',
    aliases: ['储蓄国债', '国债'],
    category: '基础概念',
    oneLiner: '中央政府向老百姓借钱写的官方借条，国家信用直接兜底还本付息。',
    analogy: '全中国最硬的“借条”——借款人就是国家财政部，只要国家在，到期连本带利一分不少还给你。',
    example10k: '手机银行常见的 3 年/5 年储蓄国债 100 元起买，每年或到期固定付息；1 万元买 3 年期锁定利率安心拿利息。',
    actionTip: '储蓄国债一锁 3～5 年，适合长期闲钱；只想借 1 天～几周的短钱，用下面的「国债逆回购」更灵活！',
  },
  {
    id: 'repo',
    term: '国债逆回购 (131810)',
    aliases: ['国债逆回购', '逆回购', 'R-001', '131810'],
    category: '实操工具',
    oneLiner: '你把闲钱通过证券交易所借给大机构 1 天或几天，对方必须拿国债押在交易所做担保。',
    analogy: '就像“有国家背书的线上当铺”：机构急用钱，把国债当金表押在柜台，借你 1 万元过一夜，明早自动把本金和利息一起还给你。',
    example10k: '每周四 14:30 前在券商 App 点「卖出」131810 借出 10,000 元，只占 1 天周四晚上的钱，却能赚周五、周六、周日共 3 天利息！',
    actionTip: '小白必背两点：动作一定是点「卖出」（不是买入）；1 万元选深市 131810（1,000 元起），不要选沪市（10 万起）。',
  },
  {
    id: 'lof',
    term: 'LOF（跨市基金）',
    aliases: ['LOF基金', 'LOF'],
    category: '实操工具',
    oneLiner: '既能在银行/支付宝按“出厂价”申购，又能在股市里像股票一样按“实时市价”卖出的特殊基金。',
    analogy: '同一双限量球鞋：在官网原价 100 元能抽签买（场外申购），而在二手交易摊有人炒到 112 元抢着收（场内市价）。',
    example10k: '平时官网（申购）和市场（卖出）价格几乎一样；只有市场暴涨、溢价超 3.5% 且还没暂停申购时，低买高卖才有差价可赚。',
    actionTip: '遇到基金公司挂出“暂停申购”红灯时，说明原价通道已经关门，千万别去股票盘里高价接盘！',
  },
  {
    id: 'premium',
    term: '溢价 / 溢价率',
    aliases: ['溢价率', '溢价'],
    category: '基础概念',
    oneLiner: '场内大家抢着买的价格，比基金真实净值贵出来的百分比。',
    analogy: '一瓶出厂净值 1.00 元的矿泉水，在演唱会门口被人抢到 1.13 元，多出来的这 13% 就叫溢价率。',
    example10k: '1 万元本金如果遇到 4% 真溢价且可申购，扣掉 1 折申购费和手续费，大约能留住 380 多元毛差价；但中途要等 2～3 天到账。',
    actionTip: '海外商品/美股类的 QDII LOF 净值晚更新 1～2 天，看到的“高溢价”可能是假象或已关门，务必看清信号灯。',
  },
  {
    id: 'six',
    term: '一拖六',
    aliases: ['一拖六'],
    category: '实操工具',
    oneLiner: '深圳交易所规则允许 1 张本人身份证开满 6 个深市账户，限购时合并申购放大 6 倍额度。',
    analogy: '景区限每人每次买 1 张特价票，但官方规则允许你凭本人名下 6 张不同会员卡同时排队，一次合法拿到 6 份。',
    example10k: '遇到单户限购 100 元的套利机会时，别人 1 个户只能下 100 元赚 5 元；你一拖六 6 个户同时各下 100 元，一共投 600 元赚 30 元。',
    actionTip: '绝对仅限本人名下的 3 个深A股 + 3 个深基金账户！借用亲友身份证属于违规，绝不能做。',
  },
  {
    id: 'newcomer',
    term: '券商新客理财',
    aliases: ['新客收益凭证', '新客专享', '新客理财'],
    category: '实操工具',
    oneLiner: '持牌券商给首次开户的新朋友准备的“短期贴息福利”，常见年化 4%～7%，期限 7～28 天。',
    analogy: '新商场开业给新会员发的一张“28 天专属高息体验券”，把本来只有 1.5% 的普通利息，用营销预算补贴到 5%～7%。',
    example10k: '按 6.8% 年化、28 天计算：投入 10,000 元到期约多赚 52.16 元（若投满 3 万元则约赚 156 元）。',
    actionTip: '每家券商一辈子只有 1 次资格！开户前一定先和官方确认“现在确实有在售高息新客额度”及佣金条款，别开完发现没活动。',
  },
  {
    id: 'cert',
    term: '收益凭证 / 报价回购',
    aliases: ['本金保障型', '收益凭证', '报价回购'],
    category: '实操工具',
    oneLiner: '券商新客理财最常见的两种底层正规产品，多为券商自身信用保障本金的短期债权工具。',
    analogy: '收益凭证像券商直接给你写的“28天本金保障借条”；报价回购像券商把国债等优质资产押给你，到期按约定利息回购。',
    example10k: '只要认准产品说明书上写明「本金保障型 / R1 低风险」，投 1 万元到期本息直接退回你绑定的证券资金账户。',
    actionTip: '切记不要把新客专享区里夹杂的“R3/R4 混合基金体验”误当成保本收益凭证购买！',
  },
  {
    id: 'exempt5',
    term: '免五 (万0.5免5)',
    aliases: ['万0.5', '免五', '免5'],
    category: '费率规则',
    oneLiner: '取消每笔交易“最低收 5 元手续费”的门槛，改成按实际金额万分之 0.5（几分钱）收取。',
    analogy: '打车不管坐 100 米还是 3 公里都要收起步价 10 元；“免五”就是取消起步价，坐多少距离付多少钱。',
    example10k: '买 1,000 元场内现金ETF，如果没免五，一买一卖扣 10 元手续费，白白赔掉半年利息！如果免五（万 0.5），买卖一共只扣 0.1 元。',
    actionTip: '在软件商店自己直接点开户往往默认“不免五”（有 5 元最低收费），开户前必须找客户经理书面谈好。',
  },
  {
    id: 'etf',
    term: '现金ETF (511360 / 511880)',
    aliases: ['现金ETF', '短融ETF', '银华日利', 'ETF'],
    category: '实操工具',
    oneLiner: '能在证券 App 里像股票一样买卖的“超低费率现金管理工具”，用来替代余额宝躺平。',
    analogy: '同样是装 1 万元的储水罐，余额宝每年渗漏 0.63%（63 元）管理费，短融ETF（511360）每年只漏 0.20%（20 元），省下一多半。',
    example10k: '1 万元长期放在 511360 等低费工具池，每年仅管理费差价就能多留约 43 元，且工作日上午/下午都能随时 T+0 卖出。',
    actionTip: '切记分清代码！511360、511880、511990 是现金替代；而 511520 属于 7～10 年长债 ETF 波动很大，千万别拿来当现金放！',
  },
  {
    id: 'tplus',
    term: 'T+0 / T+1 / T+2',
    aliases: ['T+0', 'T+1', 'T+2'],
    category: '基础概念',
    oneLiner: 'T 就是今天交易日，+几代表资金或份额要过几个“工作日”才能卖或提回银行卡。',
    analogy: 'T+0 是“当天买当天就能卖”；T+1 可取是“今天卖出后钱留在软件里，明天工作日才能提现回银行卡”。',
    example10k: '国债逆回购 131810：今天周四（T 日）借出，明天周五（T+1）早盘资金回证券户“可用”，后天下一个工作日可“提现”回银行卡。',
    actionTip: '急着明天付房租、还信用卡的钱，算好「可取日期」（周末节假日不计入工作日）再出手。',
  },
  {
    id: 'risk',
    term: 'R1 / R2 风险等级',
    aliases: ['R1', 'R2'],
    category: '基础概念',
    oneLiner: '国内正规金融机构把理财风险从 R1 到 R5 排 5 档，R1 极低风险、R2 中低风险。',
    analogy: 'R1 像在平地散步（货币基金、国债逆回购、本金保障收益凭证），R2 像走有缓坡的小路（超短债基金），R4/R5 像爬悬崖（炒股）。',
    example10k: '本作战盘的 1 万元基础配置只碰 R1 和少量 R2，追求夜里睡得踏实，不冒亏损大本金的险。',
    actionTip: '哪怕宣传再好听，只要风险提示页写着 R3 及以上，就不属于“低风险薅羊毛”范畴。',
  },
  {
    id: 'custody',
    term: '三方存管 / 银证转账',
    aliases: ['三方存管', '银证转账'],
    category: '基础概念',
    oneLiner: '你的银行卡、券商和交易所三方签约，钱只在你本人名下的银行卡和证券户之间封闭流转。',
    analogy: '就像在银行和交易所之间拉了一条“实名专用加密管道”，别人就算知道你的密码，也无法把钱转进他人的银行卡里。',
    example10k: '你在招商银行或浦发银行有卡，开户时直接绑定即可，工作时间（约 9:00–16:00）秒到账互转，0 手续费。',
    actionTip: '永远不要把钱转进任何“私人银行卡”或“非本人三方存管通道”，正规券商开户绝对不会让你私人转账。',
  },
]

export const QUICK_BEGINNER_TERM_IDS = [
  'a-share',
  'broker',
  'treasury',
  'repo',
  'lof',
  'newcomer',
  'exempt5',
]

export function getTermById(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((item) => item.id === id)
}

export interface TextSegment {
  text: string
  termId?: string
}

// 预编译最长词条优先匹配正则，确保「国债逆回购」优先于「国债」和「逆回购」，「现金ETF」优先于「ETF」
const ALIAS_ENTRIES: Array<{ alias: string; termId: string }> = GLOSSARY_TERMS.flatMap((t) =>
  t.aliases.map((alias) => ({ alias, termId: t.id }))
).sort((a, b) => b.alias.length - a.alias.length)

const ALIAS_MAP = new Map<string, string>(ALIAS_ENTRIES.map((e) => [e.alias, e.termId]))

const ALIAS_PATTERN = new RegExp(
  `(${ALIAS_ENTRIES.map((e) => e.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g'
)

export function tokenizeGlossaryText(text: string): TextSegment[] {
  if (!text) return []
  const segments: TextSegment[] = []
  let lastIndex = 0
  ALIAS_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = ALIAS_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index) })
    }
    const matched = match[0]
    const termId = ALIAS_MAP.get(matched)
    segments.push({ text: matched, termId })
    lastIndex = match.index + matched.length
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) })
  }
  return segments
}
