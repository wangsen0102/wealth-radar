import { ANALOGY_LESSONS } from '@/lib/storage'
import type { Signal } from '@/types/radar'

interface Props {
  analogyId: Signal['analogy_id']
}

export function AnalogyArt({ analogyId }: Props) {
  const lesson = ANALOGY_LESSONS.find((x) => x.id === analogyId) || ANALOGY_LESSONS[0]

  return (
    <div className="rounded-2xl bg-surface-subtle p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-emerald-ink">{lesson.title}</span>
        <span className="text-xs font-semibold text-ink-muted">比喻动画图解</span>
      </div>

      <div className="overflow-hidden rounded-xl bg-surface-solid p-2">
        {analogyId === 'repo' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="国债逆回购线上当铺动画示意图"
          >
            {/* 左侧你的账户 */}
            <rect x="14" y="22" width="66" height="54" rx="12" fill="var(--app-emerald-tint)" stroke="var(--color-duo-green-deep)" strokeWidth="1.5" />
            <text x="47" y="45" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="700">你的闲钱</text>
            <text x="47" y="61" textAnchor="middle" fill="var(--app-emerald-ink)" fontSize="10" fontWeight="700">¥10,000</text>

            {/* 右侧机构当铺 */}
            <rect x="220" y="22" width="66" height="54" rx="12" fill="var(--app-sky-tint)" stroke="var(--color-duo-sky-deep)" strokeWidth="1.5" />
            <text x="253" y="45" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="700">缺钱机构</text>
            <text x="253" y="61" textAnchor="middle" fill="var(--app-sky-ink)" fontSize="10" fontWeight="700">付利息</text>

            {/* 钱币往返动画 */}
            <g className="anim-slide-right">
              <circle cx="102" cy="36" r="11" fill="var(--color-duo-gold)" />
              <text x="102" y="40" textAnchor="middle" fill="var(--app-ink)" fontSize="10" fontWeight="900">¥</text>
            </g>
            {/* 国债押金凭证返回 */}
            <g className="anim-slide-left">
              <rect x="176" y="54" width="32" height="18" rx="4" fill="var(--color-duo-green)" />
              <text x="192" y="66" textAnchor="middle" fill="var(--app-on-brand)" fontSize="9" fontWeight="700">国债</text>
            </g>

            {/* 中间连线 */}
            <line x1="86" y1="36" x2="214" y2="36" stroke="var(--app-line-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="86" y1="63" x2="214" y2="63" stroke="var(--app-line-strong)" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="150" y="94" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              钱借出收国债作抵押 到期连本带息自动归还
            </text>
          </svg>
        )}

        {analogyId === 'lof' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="LOF基金跨市场溢价套利动画示意图"
          >
            {/* 场外低价摊 */}
            <rect x="12" y="18" width="76" height="58" rx="12" fill="var(--app-emerald-tint)" stroke="var(--color-duo-green-deep)" strokeWidth="1.5" />
            <text x="50" y="38" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="700">场外申购</text>
            <text x="50" y="58" textAnchor="middle" fill="var(--app-emerald-ink)" fontSize="14" fontWeight="900">¥1.13</text>

            {/* 沙漏等待 */}
            <g className="anim-pulse-soft" style={{ transformOrigin: '150px 46px' }}>
              <rect x="122" y="28" width="56" height="36" rx="10" fill="var(--app-amber-tint)" />
              <text x="150" y="45" textAnchor="middle" fill="var(--app-amber-ink)" fontSize="10" fontWeight="800">等 3 天</text>
              <text x="150" y="58" textAnchor="middle" fill="var(--app-amber-ink)" fontSize="9">T+2到账</text>
            </g>

            {/* 场内高价摊 */}
            <rect x="212" y="18" width="76" height="58" rx="12" fill="var(--app-amber-tint)" stroke="var(--color-duo-gold-deep)" strokeWidth="1.5" />
            <text x="250" y="38" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="700">场内卖出</text>
            <text x="250" y="58" textAnchor="middle" fill="var(--app-amber-ink)" fontSize="14" fontWeight="900">¥1.28</text>

            <path d="M92 46 L116 46" stroke="var(--color-duo-green-deep)" strokeWidth="2" />
            <path d="M184 46 L208 46" stroke="var(--color-duo-gold-deep)" strokeWidth="2" />
            <text x="150" y="94" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              低价进货等三天到账 高价卖给场内抢货的人
            </text>
          </svg>
        )}

        {analogyId === 'six' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="本人一拖六账户合法批量申购示意图"
          >
            {/* 本人身份证 */}
            <rect x="14" y="26" width="66" height="48" rx="10" fill="var(--app-sky-tint)" stroke="var(--color-duo-sky-deep)" strokeWidth="1.5" />
            <text x="47" y="47" textAnchor="middle" fill="var(--app-ink)" fontSize="10" fontWeight="800">本人身份证</text>
            <text x="47" y="62" textAnchor="middle" fill="var(--app-sky-ink)" fontSize="9">仅限本人</text>

            {/* 6 个并排窗口 */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const col = i % 3
              const row = Math.floor(i / 3)
              const x = 112 + col * 58
              const y = 14 + row * 34
              const isA = i < 3
              return (
                <g key={i} className="anim-stagger-fade" style={{ animationDelay: `${i * 0.14}s` }}>
                  <rect
                    x={x}
                    y={y}
                    width="50"
                    height="26"
                    rx="7"
                    fill={isA ? 'var(--app-emerald-tint)' : 'var(--app-amber-tint)'}
                    stroke={isA ? 'var(--color-duo-green-deep)' : 'var(--color-duo-gold-deep)'}
                    strokeWidth="1.2"
                  />
                  <text x={x + 25} y={y + 17} textAnchor="middle" fill="var(--app-ink)" fontSize="9" fontWeight="700">
                    {isA ? `深A-${i + 1}` : `深基-${i - 2}`}
                  </text>
                </g>
              )
            })}

            <line x1="82" y1="50" x2="108" y2="50" stroke="var(--app-line-strong)" strokeWidth="2" />
            <text x="150" y="96" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              单户限购100元时 6个合法窗口可申购600元
            </text>
          </svg>
        )}

        {analogyId === 'fee' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="低费率水箱减少磨损对比示意图"
          >
            {/* 左水箱 0.63% */}
            <rect x="28" y="14" width="94" height="58" rx="10" fill="var(--app-amber-tint)" stroke="var(--color-duo-gold-deep)" strokeWidth="1.5" />
            <text x="75" y="34" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="800">传统货基</text>
            <text x="75" y="50" textAnchor="middle" fill="var(--app-amber-ink)" fontSize="12" fontWeight="900">费率 0.63%</text>
            <text x="75" y="64" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="9">每年扣约 ¥63/万</text>
            <circle cx="75" cy="79" r="4" fill="var(--color-duo-gold-deep)" className="anim-drop-fast" />

            {/* 右水箱 0.20% */}
            <rect x="178" y="14" width="94" height="58" rx="10" fill="var(--app-emerald-tint)" stroke="var(--color-duo-green-deep)" strokeWidth="1.5" />
            <text x="225" y="34" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="800">511360短融</text>
            <text x="225" y="50" textAnchor="middle" fill="var(--app-emerald-ink)" fontSize="12" fontWeight="900">费率 0.20%</text>
            <text x="225" y="64" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="9">每年扣约 ¥20/万</text>
            <circle cx="225" cy="79" r="3" fill="var(--color-duo-green-deep)" className="anim-drop-slow" />

            <text x="150" y="96" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              每年每万元少漏掉约 ¥43 管理磨损
            </text>
          </svg>
        )}

        {analogyId === 'avg' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="银行月日均考勤与月末时点合影对比示意图"
          >
            {/* 上排 30 天考勤 */}
            <text x="16" y="26" fill="var(--app-ink)" fontSize="10" fontWeight="800">月日均(每天点名)</text>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <rect
                key={i}
                x={124 + i * 16}
                y="15"
                width="12"
                height="16"
                rx="3"
                fill="var(--color-duo-green)"
                className="anim-stagger-fade"
                style={{ animationDelay: `${i * 0.1}s` }}
              />
            ))}

            {/* 下排 月末合影 */}
            <text x="16" y="62" fill="var(--app-ink)" fontSize="10" fontWeight="800">月末时点(只拍1天)</text>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <rect key={i} x={124 + i * 16} y="50" width="12" height="16" rx="3" fill="var(--app-line-strong)" />
            ))}
            <rect
              x={124 + 9 * 16}
              y="48"
              width="14"
              height="20"
              rx="4"
              fill="var(--color-duo-gold)"
              className="anim-pulse-soft"
              style={{ transformOrigin: '275px 58px' }}
            />

            <text x="150" y="94" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              月日均要1号放满整月 时点活动只看考核那一天
            </text>
          </svg>
        )}

        {analogyId === 'newcomer' && (
          <svg
            viewBox="0 0 300 104"
            className="block h-[104px] w-full"
            role="img"
            aria-label="国内三家券商新客试吃券接力示意图"
          >
            {[0, 1, 2].map((i) => {
              const x = 18 + i * 94
              return (
                <g key={i} className="anim-stagger-fade" style={{ animationDelay: `${i * 0.25}s` }}>
                  <rect
                    x={x}
                    y="16"
                    width="76"
                    height="56"
                    rx="12"
                    fill={i === 0 ? 'var(--app-emerald-tint)' : 'var(--app-amber-tint)'}
                    stroke={i === 0 ? 'var(--color-duo-green-deep)' : 'var(--color-duo-gold-deep)'}
                    strokeWidth="1.5"
                  />
                  <text x={x + 38} y="36" textAnchor="middle" fill="var(--app-ink)" fontSize="11" fontWeight="800">
                    第 {i + 1} 家券商
                  </text>
                  <text x={x + 38} y="54" textAnchor="middle" fill="var(--app-emerald-ink)" fontSize="11" fontWeight="900">
                    28天新客券
                  </text>
                </g>
              )
            })}
            <path d="M96 44 L110 44" stroke="var(--app-ink-muted)" strokeWidth="2" />
            <path d="M190 44 L204 44" stroke="var(--app-ink-muted)" strokeWidth="2" />
            <text x="150" y="94" textAnchor="middle" fill="var(--app-ink-muted)" fontSize="10">
              同一笔钱依次开满3家 富途不占用境内A股名额
            </text>
          </svg>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        <strong className="font-bold text-ink">理解：</strong>
        {lesson.metaphor}。{lesson.boundary}
      </p>
    </div>
  )
}
